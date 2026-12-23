// The watch, built from code. It faces +Z. Every part is its own group so the page can pull it apart.
import * as THREE from "three";

const TAU = Math.PI * 2;
const mesh = (g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; return o; };

/* Ring or disc from a [radius, z] outline. Corners are doubled up so edges stay crisp. */
function turned(pts, seg = 160) {
  const out = [], e = 0.012;
  // outlines must run counter-clockwise or the surface faces inwards
  if (pts.reduce((s, [r, z], i) => { const [r2, z2] = pts[(i + 1) % pts.length]; return s + r * z2 - r2 * z; }, 0) < 0) pts = [...pts].reverse();
  pts.forEach((p, i) => {
    for (const q of [pts[i - 1], pts[i + 1]]) {
      if (!q) { out.push(new THREE.Vector2(...p)); continue; }
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(0.3, e / d);
      out.push(new THREE.Vector2(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k));
    }
  });
  return new THREE.LatheGeometry(out, seg).rotateX(Math.PI / 2);
}

function gearGeometry(r, teeth, depth, spokes) {
  const s = new THREE.Shape(), h = 0.055, st = TAU / teeth;
  for (let i = 0; i < teeth; i++) [[0, r - h], [0.28, r - h], [0.42, r + h], [0.68, r + h], [0.82, r - h]].forEach(([f, rr], k) => {
    const a = (i + f) * st; s[i || k ? "lineTo" : "moveTo"](Math.cos(a) * rr, Math.sin(a) * rr);
  });
  s.closePath();
  const ro = r - 0.13, ri = r * 0.27;
  for (let i = 0; i < spokes; i++) {
    const a0 = (i / spokes) * TAU, a1 = ((i + 1) / spokes) * TAU, w = 0.045, h2 = new THREE.Path();
    h2.absarc(0, 0, ro, a0 + w / ro, a1 - w / ro, false); h2.absarc(0, 0, ri, a1 - w / ri, a0 + w / ri, true); h2.closePath(); s.holes.push(h2);
  }
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 10 });
}

function canvasTexture(size, draw) {
  const c = document.createElement("canvas"); c.width = c.height = size; draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function drawDial(x, n, look) {
  const c = n / 2, R = c * 0.985, g = x.createRadialGradient(c, c * 0.8, 0, c, c, R);
  g.addColorStop(0, look.dial); g.addColorStop(1, look.dialEdge); x.fillStyle = g; x.fillRect(0, 0, n, n);
  x.save(); x.translate(c, c); x.fillStyle = look.mark;
  for (let i = 0; i < 240; i++) { const big = i % 20 === 0, mid = i % 4 === 0; x.save(); x.rotate((i / 240) * TAU); x.globalAlpha = big ? 1 : mid ? 0.85 : 0.4; const w = big ? 9 : mid ? 5 : 2.5, l = big ? 46 : mid ? 34 : 20; x.fillRect(-w / 2, -R + 16, w, l); x.restore(); }
  x.textAlign = "center"; x.textBaseline = "middle"; x.font = `700 ${n * 0.125}px Archivo, sans-serif`;
  [[12, 0, -1], [3, 1, 0], [6, 0, 1], [9, -1, 0]].forEach(([t, a, b]) => x.fillText(t, a * R * 0.69, b * R * 0.69 + n * 0.008));
  x.font = `800 ${n * 0.036}px Archivo, sans-serif`; x.letterSpacing = "6px"; x.fillText("FERRIN", 0, -R * 0.36);
  x.font = `500 ${n * 0.02}px Archivo, sans-serif`; x.letterSpacing = "2px"; x.globalAlpha = 0.75; x.fillText("Automatic", 0, R * 0.36); x.restore();
}

export function buildWatch(look) {
  const steel = new THREE.MeshStandardMaterial({ color: "#d4d6d8", metalness: 1, roughness: 0.2 });
  const brushed = new THREE.MeshStandardMaterial({ color: "#b9bcbf", metalness: 1, roughness: 0.42 });
  const brass = new THREE.MeshStandardMaterial({ color: "#e3ae5b", metalness: 1, roughness: 0.28 });
  const dark = new THREE.MeshStandardMaterial({ color: "#5d6166", metalness: 1, roughness: 0.45 });
  const ruby = new THREE.MeshPhysicalMaterial({ color: "#c3114a", roughness: 0.08, clearcoat: 1, emissive: "#5a0420" });
  const blued = new THREE.MeshStandardMaterial({ color: "#2a56c9", metalness: 1, roughness: 0.25 });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.14, roughness: 0.02, clearcoat: 1, depthWrite: false });
  const strapM = new THREE.MeshStandardMaterial({ roughness: 0.72 }), accent = new THREE.MeshStandardMaterial({ roughness: 0.4 });
  const mark = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.1 }), dialM = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.15 });

  const root = new THREE.Group(), part = {};
  for (const n of ["crystal", "hands", "dial", "case", "movement", "rotor", "back", "strapA", "strapB"]) root.add((part[n] = new THREE.Group()));

  // crystal and bezel
  part.crystal.add(mesh(turned([[0, 0.56], [1.5, 0.53], [1.86, 0.47], [1.88, 0.36], [0, 0.36]]), glass, false));
  part.crystal.add(mesh(turned([[1.88, 0.3], [1.88, 0.5], [1.97, 0.54], [2.2, 0.4], [2.24, 0.3], [1.88, 0.3]]), steel));

  // case, lugs, crown
  part.case.add(mesh(turned([[1.9, -0.4], [1.9, 0.29], [2.26, 0.29], [2.34, 0.2], [2.34, -0.22], [2.2, -0.4], [1.9, -0.4]]), brushed));
  const lug = new THREE.Shape(); lug.moveTo(0, 0.24); lug.lineTo(0.5, 0.22); lug.quadraticCurveTo(1.0, 0.12, 1.14, -0.36); lug.lineTo(0.84, -0.4); lug.quadraticCurveTo(0.6, -0.2, 0, -0.24); lug.closePath();
  const lugG = new THREE.ExtrudeGeometry(lug, { depth: 0.24, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const l = mesh(lugG, steel); l.rotation.set(0, Math.PI / 2, Math.PI / 2 * sy, "ZXY"); const b = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, sy, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(sy, 0, 0)); l.quaternion.setFromRotationMatrix(b); l.position.set(sx * 1.2 - sy * 0.12, sy * 1.72, 0); part.case.add(l); }
  const crown = mesh(gearGeometry(0.27, 30, 0.3, 0), steel); crown.rotation.y = Math.PI / 2; crown.position.x = 2.4; part.case.add(crown);
  const stem = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 20).rotateZ(Math.PI / 2), brushed); stem.position.x = 2.32; part.case.add(stem);

  // dial with raised markers
  const dial = mesh(new THREE.CircleGeometry(1.88, 128), dialM); dial.position.z = 0.13; part.dial.add(dial, mesh(turned([[0, 0.08], [1.88, 0.08], [1.88, 0.129]]), brass));
  for (let i = 0; i < 12; i++) if (i % 3) { const b = mesh(new THREE.BoxGeometry(0.1, 0.36, 0.05), mark), a = (i / 12) * TAU; b.position.set(Math.sin(a) * 1.36, Math.cos(a) * 1.36, 0.155); b.rotation.z = -a; part.dial.add(b); }

  // hands
  const hand = (w, len, tail, z, m) => { const s = new THREE.Shape(); s.moveTo(-w, -tail); s.lineTo(w, -tail); s.lineTo(w * 0.8, len - w); s.lineTo(0, len); s.lineTo(-w * 0.8, len - w); s.closePath(); const o = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1 }), m); o.position.z = z; part.hands.add(o); return o; };
  const hour = hand(0.075, 0.98, 0.25, 0.2, mark), minute = hand(0.055, 1.5, 0.28, 0.25, mark), second = hand(0.016, 1.62, 0.5, 0.3, accent);
  const cap = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 32).rotateX(Math.PI / 2), accent); cap.position.z = 0.33; part.hands.add(cap);
  const bob = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 24).rotateX(Math.PI / 2), accent); bob.position.set(0, -0.42, 0.012); second.add(bob);

  // movement: plate, gear train, balance
  const grain = canvasTexture(1024, (x, n) => { x.fillStyle = "#b4b8bd"; x.fillRect(0, 0, n, n); for (let j = 0; j < 26; j++) for (let i = 0; i < 26; i++) { const a = i * 42, b = j * 42, g = x.createRadialGradient(a, b, 2, a, b, 30); g.addColorStop(0, "#d9dde1"); g.addColorStop(0.75, "#8d9298"); g.addColorStop(1, "#c4c8cc"); x.fillStyle = g; x.beginPath(); x.arc(a, b, 30, 0, 7); x.fill(); } });
  const plateM = new THREE.MeshStandardMaterial({ map: grain, color: "#6b7078", metalness: 0.95, roughness: 0.42 }), bridgeM = new THREE.MeshStandardMaterial({ color: "#8d9299", metalness: 1, roughness: 0.4 }), plate = new THREE.Group(); plate.position.z = -0.14; part.movement.add(plate);
  const face = mesh(new THREE.CircleGeometry(1.84, 96), plateM); face.position.z = -0.12; plate.add(face, mesh(turned([[0, -0.2], [1.84, -0.2], [1.86, -0.18], [1.86, -0.1], [1.8, -0.08], [1.78, -0.119]]), dark));
  const screw = (x, y, z, r = 0.075) => { const g = new THREE.Group(), h = mesh(new THREE.CylinderGeometry(r, r, 0.05, 24).rotateX(Math.PI / 2), blued), s = mesh(new THREE.BoxGeometry(r * 1.8, r * 0.28, 0.012), dark, false); s.position.z = 0.022; h.position.z = 0; g.add(h, s); g.rotation.z = x * 7; g.position.set(x, y, z); plate.add(g); };
  const jewel = (x, y, z, r = 0.075) => { const a = mesh(turned([[r * 0.3, 0], [r * 0.3, 0.04], [r, 0.04], [r, 0]], 40), ruby), b = mesh(turned([[r, -0.02], [r, 0.05], [r * 1.5, 0.05], [r * 1.5, -0.02]], 40), brass); a.position.set(x, y, z); b.position.set(x, y, z); plate.add(a, b); };
  // neighbours touch at their pitch radius, so each one turns at -r(previous)/r(this)
  const train = [], T = [[0.62, 0, 0], [0.45, -20, -0.035], [0.38, 35, 0.02], [0.3, -70, -0.035], [0.22, -110, 0.02]]; let px = -0.82, py = 0.68, pr = 0, speed = 1;
  T.forEach(([r, deg, z], i) => {
    if (i) { const a = (deg / 180) * Math.PI; px += Math.cos(a) * (pr + r); py += Math.sin(a) * (pr + r); speed *= -pr / r; }
    const teeth = Math.round(r * 62), g = mesh(gearGeometry(r, teeth, 0.045, i ? 5 : 6), i === 4 ? steel : brass), pin = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 20).rotateX(Math.PI / 2), steel);
    g.position.set(px, py, z - 0.05); pin.position.set(px, py, 0); plate.add(g, pin); jewel(px, py, 0.06, 0.06 + r * 0.05); train.push([g, speed]); pr = r;
  });
  const balance = new THREE.Group(); balance.position.set(-0.28, -0.92, 0); plate.add(balance);
  balance.add(mesh(turned([[0.5, -0.03], [0.5, 0.05], [0.6, 0.05], [0.6, -0.03], [0.5, -0.03]], 80), brass));
  for (const a of [0, Math.PI / 2]) { const b = mesh(new THREE.BoxGeometry(1.04, 0.05, 0.04), brass); b.rotation.z = a; balance.add(b); }
  for (let i = 0; i < 12; i++) { const b = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.06, 10), steel); const a = (i / 12) * TAU; b.position.set(Math.cos(a) * 0.63, Math.sin(a) * 0.63, 0.01); b.rotation.z = a - Math.PI / 2; balance.add(b); }
  const coil = []; for (let i = 0; i <= 220; i++) { const a = (i / 220) * TAU * 6, r = 0.07 + (i / 220) * 0.34; coil.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0.07)); }
  const spring = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 440, 0.008, 5), blued, false); balance.add(spring);
  const arm = new THREE.Shape(); arm.moveTo(-0.17, 0); arm.absarc(0, 0, 0.17, Math.PI, 0, true); arm.lineTo(0.28, -0.62); arm.lineTo(-0.28, -0.62); arm.closePath();
  const cock = mesh(new THREE.ExtrudeGeometry(arm, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), bridgeM); cock.position.set(-0.28, -0.92, 0.12); cock.rotation.z = -0.5; plate.add(cock); jewel(-0.28, -0.92, 0.2, 0.09);
  const bridge = new THREE.Shape(); bridge.moveTo(-1.62, -0.18); bridge.quadraticCurveTo(-0.9, 0.1, -0.5, -0.1); bridge.quadraticCurveTo(-0.75, -0.5, -1.2, -1.05); bridge.absarc(0, 0, 1.63, Math.PI * 1.23, Math.PI * 1.035, true);
  const br = mesh(new THREE.ExtrudeGeometry(bridge, { depth: 0.09, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), bridgeM); br.position.z = -0.1; plate.add(br);
  screw(-1.36, -0.35, 0.03); screw(-1.12, -0.82, 0.03); screw(-0.8, -0.15, 0.03); screw(1.35, 1.0, -0.08); screw(0.1, 1.5, -0.08); screw(0.55, -1.5, -0.08); screw(1.55, -0.55, -0.08); jewel(0.9, -1.1, -0.1, 0.08); jewel(-1.55, 0.45, -0.1, 0.07);

  // rotor
  const half = new THREE.Shape(); half.absarc(0, 0, 1.74, Math.PI, TAU, false); half.absarc(0, 0, 0.26, 0, Math.PI, false); half.closePath();
  for (const [a, b] of [[1.08, 1.46], [1.54, 1.92]]) { const o = new THREE.Path(); o.absarc(0, 0, 1.2, Math.PI * a, Math.PI * b, false); o.absarc(0, 0, 0.42, Math.PI * (b - 0.03), Math.PI * (a + 0.03), true); o.closePath(); half.holes.push(o); }
  const rotor = mesh(new THREE.ExtrudeGeometry(half, { depth: 0.07, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 60 }), accent); rotor.position.z = -0.42; part.rotor.add(rotor);
  const hub = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.13, 32).rotateX(Math.PI / 2), steel); hub.position.z = -0.37; part.rotor.add(hub);

  // case back
  part.back.add(mesh(turned([[1.45, -0.42], [1.45, -0.5], [1.6, -0.54], [2.1, -0.5], [2.18, -0.41], [1.45, -0.42]]), steel), mesh(turned([[0, -0.43], [1.45, -0.43], [1.45, -0.48], [0, -0.5]]), glass, false));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, b = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 6).rotateX(Math.PI / 2), dark); b.position.set(Math.cos(a) * 1.85, Math.sin(a) * 1.85, -0.52); part.back.add(b); }

  // strap: a flat band bent backwards, with stitching
  const BR = 2.5, bend = (y, off) => { const a = y / BR; return [1.98 + Math.sin(a) * (BR + off), -0.22 - (1 - Math.cos(a)) * BR + Math.cos(a) * off]; };
  const L = 3.5, band = new THREE.BoxGeometry(2, L, 0.3, 16, 60, 4).translate(0, L / 2, 0), bp = band.attributes.position;
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), u = y / L, edge = Math.pow(Math.abs(x), 10); const [yy, zz] = bend(y, z * (1 - 0.45 * edge) * (1 - 0.25 * u)); bp.setXYZ(i, x * (1.06 - 0.16 * u), yy, zz); }
  band.computeVertexNormals();
  const thread = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.018, 0.1, 3, 8), accent, 44), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (let i = 0; i < 44; i++) { const y = 0.3 + (i >> 1) * 0.145, u = y / L, [yy, zz] = bend(y, 0.15 * (1 - 0.25 * u) - 0.004); thread.setMatrixAt(i, M.compose(new THREE.Vector3((i % 2 ? 1 : -1) * 0.82 * (1.06 - 0.16 * u), yy, zz), Q.setFromEuler(E.set(-y / BR, 0, 0)), new THREE.Vector3(1, 1, 1))); }
  part.strapA.add(mesh(band, strapM), thread); const other = part.strapA.clone(); other.rotation.z = Math.PI; part.strapB.add(other);

  function setLook(l) {
    strapM.color.set(l.strap); accent.color.set(l.accent); mark.color.set(l.mark);
    dialM.map?.dispose(); dialM.map = canvasTexture(1536, (x, n) => drawDial(x, n, l)); dialM.needsUpdate = true;
  }
  setLook(look);

  return {
    root, part, setLook,
    run(gear, t) { // gear: how far the train has turned, t: seconds
      train.forEach(([g, v]) => (g.rotation.z = gear * v)); balance.rotation.z = Math.sin(t * 9) * 1.3; spring.scale.setScalar(1 + Math.sin(t * 9) * 0.05); rotor.rotation.z = -gear * 0.8;
      const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
      second.rotation.z = -(s / 60) * TAU; minute.rotation.z = -(m / 60) * TAU; hour.rotation.z = -(h / 12) * TAU;
    },
  };
}

/* A small photo studio of light panels: this is what the metal reflects. */
export function studioLight(renderer) {
  const s = new THREE.Scene(), p = new THREE.PMREMGenerator(renderer);
  s.add(new THREE.Mesh(new THREE.BoxGeometry(30, 30, 30), new THREE.MeshBasicMaterial({ color: "#2b2c2f", side: THREE.BackSide })));
  const panel = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel(12, 5, 0, 12, 5, 9); panel(3, 14, -12, 2, 5, 7); panel(2, 14, 12, 0, 3, 8); panel(8, 2, 3, -11, 8, 2.5); panel(5, 5, -5, 6, 12, 3); panel(10, 3, 0, 4, -13, 4);
  const t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
}

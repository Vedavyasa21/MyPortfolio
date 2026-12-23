// Kettlefold: scroll turns the pages, the paper tabs move what stands on them.
import { THREE, run, clamp, lerp, smooth, damp, setVar, pacer, warm } from "/samples/core.js";
import { soundButton, sound } from "./sound.js";
import { Book, Cut, Picture, U, C, W, D, T, DEG, paper, quality, move } from "./paper.js";
import * as pages from "./pages.js";

const small = innerWidth < 800, canvas = document.getElementById("gl"), tiny = new THREE.WebGLRenderTarget(1, 1);
quality(small);
const r = new THREE.WebGLRenderer({ canvas, powerPreference: "high-performance" }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.BasicShadowMap; r.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 6, 46), pic = new Picture(r), book = new Book(7), stage = new THREE.Group(); scene.add(stage); stage.add(book.g);

/* ---- light and colour of each page: table, text, button text, sun, sky, light thrown back by the page, sun direction ---- */
const SET = [
  { bg: "#ffb21c", ink: "#1f2168", key: "#fff1dc", k: 1.02, sky: "#fff3e4", a: .4, low: "#e8456f", b: .3, dir: [-.62, 1.05, .74] },
  { bg: "#ffa3b1", ink: "#1f2a66", key: "#ffe2c4", k: 1.05, sky: "#f3e9ff", a: .4, low: "#4f9a7c", b: .3, dir: [-1.1, .72, .6] },
  { bg: "#0a7a80", ink: "#fffdf3", key: "#fff6e2", k: 1.08, sky: "#e6f8ff", a: .42, low: "#3c8fd0", b: .3, dir: [-.4, 1.15, .7] },
  { bg: "#4f57c4", ink: "#fffdf8", key: "#e9edff", k: .82, sky: "#dfe4ff", a: .55, low: "#4a55b8", b: .36, dir: [-.45, 1.2, .8] },
  { bg: "#242a7a", ink: "#ffe9c4", key: "#c3ceff", k: .82, sky: "#b3bcff", a: .5, low: "#2c3690", b: .3, dir: [.7, 1.05, .6] },
  { bg: "#c53014", ink: "#fffaf2", key: "#fff0dc", k: 1.02, sky: "#fff0e6", a: .42, low: "#f07a6a", b: .3, dir: [-.62, 1, .74] },
  { bg: "#ffb21c", ink: "#1f2168", key: "#fff1dc", k: 1.02, sky: "#fff3e4", a: .42, low: "#ffb84a", b: .4, dir: [-.5, .8, 1.1] },
].map((s) => ({ ...s, bgc: C(s.bg), keyc: C(s.key).multiplyScalar(s.k), skyc: C(s.sky).multiplyScalar(s.a), lowc: C(s.low).multiplyScalar(s.b), d: new THREE.Vector3(...s.dir).normalize() }));
const light = new THREE.DirectionalLight(), sc = light.shadow.camera; light.castShadow = true; light.shadow.mapSize.setScalar(1536); Object.assign(sc, { left: -5.6, right: 5.6, top: 5.6, bottom: -5.6, near: 1, far: 21 }); sc.updateProjectionMatrix(); scene.add(light, light.target); light.target.position.set(0, 1, 0);
U.uSpan.value.set(11.2, 11.2, 20); U.uSM.value = light.shadow.matrix;

/* ---- table and boards ---- */
const flat = paper(), table = new Cut().add([[-60, -20], [60, -20], [60, 120], [-60, 120]], { t: 0, base: 0, vary: 0 }).mesh(paper({}, true)); Object.assign(table.material.uniforms, U); table.rotation.x = -Math.PI / 2; table.castShadow = false; scene.add(table);
const STOCK = ["#c4164f", "#0a4a3a", "#0d4a94", "#2b2f73", "#1d235f", "#ffc9cf"], CASE = "#d91f66";
function sheet(w, d, q = .09) { const p = [[0, -d], [w - q, -d]]; for (let i = 0; i <= 5; i++) p.push([w - q + Math.sin((i / 5) * 1.5708) * q, -d + q - Math.cos((i / 5) * 1.5708) * q]); for (let i = 0; i <= 5; i++) p.push([w - q + Math.cos((i / 5) * 1.5708) * q, d - q + Math.sin((i / 5) * 1.5708) * q]); p.push([0, d]); return p; }
book.boards.forEach((g, j) => {
  const hard = j === 0 || j === 6, p = hard ? sheet(W + .09, D + .09) : sheet(W, D), c = new Cut(), o = { base: 0, vary: 0 };
  c.add(p, { ...o, c: j === 6 ? CASE : STOCK[j], z: -T / 2, t: .016, edge: hard ? 0 : .5 }).add(hard ? p : move(p, { sx: .999, sy: .999 }), { ...o, c: hard ? CASE : "#f7f2ff", z: -T / 2 + .016, t: T - .032, edge: 0 }).add(p, { ...o, c: j ? STOCK[j - 1] : CASE, z: T / 2 - .016, t: .016, edge: hard ? 0 : .5 });
  const m = c.mesh(flat); m.rotation.x = -Math.PI / 2; g.add(m);
});
const back = new THREE.Group(); { const m = new Cut().add([[-.5, -D - .09], [.5, -D - .09], [.5, D + .09], [-.5, D + .09]], { c: CASE, z: -.02, t: .04, base: 0, edge: 0, vary: 0 }).mesh(flat); m.rotation.x = -Math.PI / 2; back.add(m); back.rotation.z = Math.PI / 2; book.g.add(back); }
const cover = pages.cover?.(flat); if (cover) { cover.g.rotation.x = -Math.PI / 2; cover.g.position.y = T / 2; book.boards[0].add(cover.g); }

/* ---- pages are cut one after another so the first one shows at once ---- */
const MAKE = [pages.title, pages.darjeeling, pages.assam, pages.monsoon, pages.nilgiri, pages.pour];
function make(i) { const s = MAKE[i]?.(); if (!s) return; book.spreads[i] = s; book.g.add(s.g); r.setRenderTarget(tiny); warm(r, scene, cam); r.setRenderTarget(null); }
make(0); let next = 1; const later = () => { if (next < 6) { make(next++); setTimeout(later, 60); } }; setTimeout(later, 120);

/* ---- tabs: they follow the scroll until someone pulls one ---- */
const tabs = [...document.querySelectorAll("section")].map((s) => s.querySelector("input[type=range]")), held = tabs.map(() => null), val = tabs.map(() => 0);
tabs.forEach((t, i) => t?.addEventListener("input", () => { held[i] = t.value / 100; }));

const pins = [...document.querySelectorAll(".pin")];
let box = [], at = -1, open = 0, look = { x: 0, y: 0, vx: 0 }, drag = null, dpr = 1, tick = 0, count = 0, was = -1, pace = null, then = 0;
canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, from: look.vx }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", (e) => { if (drag) look.vx = clamp(drag.from + (e.clientX - drag.x) / innerWidth * 1.7, -.8, .8); });
for (const n of ["pointerup", "pointercancel"]) canvas.addEventListener(n, () => { drag = null; look.vx = 0; });

function resize(S) {
  box = [...document.querySelectorAll("main > section")].map((e) => ({ top: e.offsetTop, len: e.offsetHeight }));
  const h = canvas.clientHeight; r.setPixelRatio(dpr); r.setSize(S.w, h, false); pic.size(Math.round(S.w * dpr), Math.round(h * dpr), small || pic.lite ? 2 : 4); cam.aspect = S.w / h;
}
const mix = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, -1).normalize(), Math.PI), show = new THREE.Quaternion(), col = C("#000"), ha = {}, hb = {};
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

function frame(S) {
  const h = canvas.clientHeight, narrow = S.narrow;
  const now = performance.now(); if (next > 5) (pace ||= pacer((q) => { dpr = q; pic.lite = q < .9; quality(small || pic.lite); resize(S); /* slow computers: no lens blur, simpler edges and shadows */ }, dpr, .7))(now - then); then = now;
  // scroll position to page position; a turn takes a screen and a half
  let turn = 0; box.forEach((b, i) => { if (i < 6) turn += clamp((S.y - (b.top + b.len - S.h * 1.5)) / (S.h * 1.5)); });
  open = S.still || scrollY > S.h * .4 ? 1 : Math.min(1, open + S.dt / 2.8);
  const near = Math.round(turn), s = S.still ? near : turn;
  book.pose(Array.from({ length: 7 }, (_, j) => (j ? ease(s - j + 1) : ease(open * 1.02))));
  tick += S.still ? 0 : S.dt;
  book.spreads.forEach((p, i) => { if (!p) return; const auto = i ? smooth((S.p[i] * box[i].len / S.h - .25) / (box[i].len / S.h - 1.9)) : open, goal = held[i] ?? (S.still && tabs[i] ? .85 : auto); val[i] = S.still ? goal : damp(val[i], goal, 6, S.dt); if (tabs[i] && held[i] === null) tabs[i].value = val[i] * 100; if (Math.abs(s - i) > 2) held[i] = null; if (p.g.visible) p.tick(val[i], tick, U); });

  // the closed book lies to one side of its spine, so slide it to the middle; at the end it gets up and shows its cover
  const shut = ease(open), end = ease((s - 5) * 1.7), rise = ease((s - 5.42) / .58); book.g.position.x = -W / 2 * (1 - shut) + W / 2 * end;
  const [h0, h6] = [book.h[0], book.h[6]]; back.scale.x = Math.abs(h0 - h6) + T; back.position.set(h0 > h6 ? -.02 : .02, (h0 + h6) / 2, 0); // spine: from cover to cover
  stage.quaternion.slerpQuaternions(qa, qb, rise); if (rise > 0) stage.quaternion.premultiply(show.setFromAxisAngle(mix.set(0, 1, 0), .42 * rise + Math.sin(tick * .5) * .05 * rise));
  stage.position.set(0, (D + .16) * rise + Math.sin(rise * Math.PI) * .5, 0);

  // colours
  const i = Math.min(5, Math.floor(s)), k = smooth((s - i - .1) / .8), a = SET[i], b = SET[i + 1] || a, u = U; { a.bgc.getHSL(ha); b.bgc.getHSL(hb); let dh = hb.h - ha.h; dh -= Math.round(dh); table.material.uniforms.uTint.value.setHSL((ha.h + dh * k + 1) % 1, lerp(ha.s, hb.s, k) * (1 - .5 * Math.sin(k * Math.PI)), lerp(ha.l, hb.l, k)); } // round the colour wheel, never through grey
  u.uKey.value.lerpColors(a.keyc, b.keyc, k); u.uSky.value.lerpColors(a.skyc, b.skyc, k); u.uBounce.value.lerpColors(a.lowc, b.lowc, k); mix.copy(a.d).lerp(b.d, k);
  const morning = clamp(1 - Math.abs(s - 1) * 1.6); if (morning > 0) { const v = 1 - val[1]; mix.y -= .3 * v * morning; mix.x -= .3 * v * morning; u.uKey.value.multiply(col.setRGB(1 - .12 * v * morning, 1 - .3 * v * morning, 1 - .36 * v * morning)); }
  u.uGlow.value = clamp(1 - Math.abs(s - 4) * 1.5) * val[4]; u.uKey.value.multiplyScalar(1 - .35 * u.uGlow.value);
  mix.normalize(); u.uL.value.copy(mix); light.position.copy(light.target.position).addScaledVector(mix, 11); light.updateMatrixWorld(); light.target.updateMatrixWorld();
  pins.forEach((e, i) => { const o = clamp(1.15 - Math.abs(s - i) * 3.6); if (e._o !== o) e.style.opacity = e._o = o; }); // words leave before the page is up
  if (at !== near) { at = near; const t = SET[near]; setVar("--ink", t.ink); setVar("--on", t.bg); }

  // camera: a long lens, a little above the table
  look.x = damp(look.x, look.vx + S.mouse.x * .09, 5, S.dt); look.y = damp(look.y, S.mouse.y * .05, 5, S.dt); const bend = Math.sin((s - Math.floor(s)) * Math.PI);
  const el = (narrow ? 27 : 23) * DEG + bend * .13 + look.y + (1 - shut) * .34, az = -.05 - look.x + (1 - shut) * .2, seen = Math.max(narrow ? 0 : 7.1, (narrow ? 4.9 : 12.9) / cam.aspect) * (1 + bend * .05) * (narrow ? 1 + .3 * rise : 1), dist = seen / 2 / Math.tan(cam.fov * DEG / 2), ty = lerp(1.05, 1.9, rise);
  cam.position.set(Math.sin(az) * Math.cos(el) * dist, ty + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist); cam.lookAt(0, ty, 0);
  cam.near = dist - 8; cam.far = dist + 110; cam.setViewOffset(S.w, h, narrow ? 0 : -S.w * .158, narrow ? -h * (.16 + .12 * rise) : -h * .04, S.w, h); cam.updateMatrixWorld();
  if (sc.matrixWorld) { u.uLX.value.setFromMatrixColumn(sc.matrixWorld, 0); u.uLY.value.setFromMatrixColumn(sc.matrixWorld, 1); }
  r.shadowMap.needsUpdate = s !== was || open < 1 || count++ % 2 === 0; was = s; // a page that lies still needs new shadows only every other frame
  pic.u.t.value = S.still ? 0 : tick * 61 % 97; pic.u.focus.value.set(0, 2.6, pic.lite ? 0 : .24); pic.render(scene, cam, dist - .4);
  sound(s, val[3], val[5] > .3 && val[5] < .84 ? 1 : 0);
  if (light.shadow.map) u.uShadow.value = light.shadow.map.texture;
}
dpr = Math.min(devicePixelRatio, small ? 1.5 : 1.6);
const S = run({ frame, resize, ownFade: true }); soundButton(document.getElementById("sound"));

/* ---- the order: a name on the cover, a number of books. Nothing is sent. ---- */
const who = document.getElementById("who"), many = document.getElementById("many"), buy = document.getElementById("buy"); let n = 1;
function tell() { many.textContent = `${n} ${n > 1 ? "books" : "book"}, ₹${(n * 1450).toLocaleString("en-IN")}`; const t = who.value.trim(); buy.href = `mailto:hello@kettlefold.example?subject=${encodeURIComponent(`${n} Kettlefold ${n > 1 ? "books" : "book"}`)}&body=${encodeURIComponent(t ? `Name on the cover: ${t}` : "No name on the cover")}`; cover?.name(t); }
who.addEventListener("input", tell); document.getElementById("more").onclick = () => { n = Math.min(12, n + 1); tell(); }; document.getElementById("less").onclick = () => { n = Math.max(1, n - 1); tell(); }; tell(); document.fonts?.load("40px Shrikhand").then(tell);

import { buildWatch } from '/watch.js';
export default function ({ THREE, pt, cam, envMap, bake, acc }) {
  const scene = new THREE.Scene(), w = buildWatch({ dial: '#26201d', dialEdge: '#0d0a09', mark: '#fff1e2', accent: '#ff5a1f', strap: '#2a1a14' }); pt.bounces = 4; pt.filterGlossyFactor = .6;
  w.root.traverse((o) => { if (o.isMesh && o.material.transparent) { o.material = new THREE.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: .04, roughness: .3, depthWrite: false }); } }); bake(w.root);
  scene.add(w.root); scene.environment = envMap([.14, .1, .085], [.04, .025, .02], [[60, 50, 70, 26, 17, 14.5, 12], [200, 25, 16, 80, 16, 8, 4], [330, 10, 10, 90, 7, 10, 15], [120, -40, 60, 14, 3, 2.4, 2], [20, 5, 50, 30, 3, 2.6, 2.4]]); scene.background = new THREE.Color('#1d100b');
  const P = w.part, lerp = (a, b, t) => a + (b - a) * t, E = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
  // time, camera xyz, target xyz, fov, lens blur (f-stop)
  const K = [[0, -1.7, -.2, 1.15, -.75, .55, -.1, 30, 1.1], [.3, .2, -.9, 1.3, .1, .05, -.1, 32, 1.2], [.55, .7, -2.4, 2.4, -.1, -.5, -.05, 32, 1.6], [1, .9, -2.2, 8.6, 0, 0, 0, 34, 5]];
const sun = (n) => { const l = new THREE.DirectionalLight('#fff', 1); l.castShadow = true; l.shadow.mapSize.setScalar(2048); Object.assign(l.shadow.camera, { left: -n, right: n, top: n, bottom: -n, near: .1, far: 30 }); l.shadow.bias = -.0006; l.shadow.normalBias = .012; scene.add(l, l.target); return l; };
  const key = sun(3.2), dome = sun(3.2); scene.environmentIntensity = .8; w.part.dial.children[0].material.envMapIntensity = .25;
  return { scene, get shift() { return [.17 * this.k, .0]; }, k: 0, exposure: 1, tone: THREE.ACESFilmicToneMapping, ready() { w.setLook({ dial: '#26201d', dialEdge: '#0d0a09', mark: '#fff1e2', accent: '#ff5a1f', strap: '#2a1a14' }); },
    light(a, b) { key.position.set(-5 + (a - .5) * 6, 5 + (b - .5) * 6, 9); key.color.set('#ffe9d2'); key.intensity = 1.5; const z = Math.sqrt(1 - a * .95), h = b * 6.283, r = Math.sqrt(1 - z * z); dome.position.set(Math.cos(h) * r * 12, Math.sin(h) * r * 12, z * 12); dome.color.set('#bcd3ff'); dome.intensity = .5; },
    pose(t) { this.k = E((t - .62) / .3); let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = (t - a[0]) / (b[0] - a[0]), pre = K[Math.max(0, i - 1)], nx = K[Math.min(K.length - 1, i + 2)];
    const v = a.map((x, n) => { const m0 = (b[n] - pre[n]) / 2, m1 = (nx[n] - x) / 2; return (2 * k ** 3 - 3 * k * k + 1) * x + (k ** 3 - 2 * k * k + k) * m0 + (-2 * k ** 3 + 3 * k * k) * b[n] + (k ** 3 - k * k) * m1; });
    cam.position.set(v[1], v[2], v[3]); cam.lookAt(v[4], v[5], v[6]); cam.fov = v[7]; cam.fStop = Math.max(.6, v[8]) * 1.0; cam.focusDistance = cam.position.distanceTo(new THREE.Vector3(v[4], v[5], v[6])); cam.updateProjectionMatrix();
    w.run(t * 5, t * 6); const T = 6.2832, [ho, mi, se] = P.hands.children; se.rotation.z = -(.42 + t * .25) * T; mi.rotation.z = -(9.6 / 60) * T; ho.rotation.z = -(10.16 / 12) * T; const D = [[P.dial, .42, 7], [P.hands, .56, 8], [P.crystal, .66, 9]]; D.forEach(([p, s, d]) => { const e = 1 - E((t - s) / .26); p.position.z = e * d; p.visible = e < .985; }); return true; } };
}

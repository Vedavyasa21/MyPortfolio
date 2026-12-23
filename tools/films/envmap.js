import * as THREE from 'three';
// studio or sky painted as a light map: list of [azimuth deg, height deg, width, height, r, g, b]
export function envMap(top, bottom, panels, w = 512, h = 256) {
  const d = new Float32Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const el = (y + .5) / h * 180 - 90, az = (x + .5) / w * 360, k = Math.min(1, Math.max(0, el / 90 * .5 + .5)), i = (y * w + x) * 4; let c = [0, 1, 2].map((n) => bottom[n] + (top[n] - bottom[n]) * k);
    for (const [a, e, pw, ph, r, g, b, soft = 2] of panels) { const dx = Math.abs(((az - a + 540) % 360) - 180), dy = Math.abs(el - e), s = Math.min(1, Math.max(0, (pw / 2 - dx) / soft)) * Math.min(1, Math.max(0, (ph / 2 - dy) / soft)); c = [c[0] + r * s, c[1] + g * s, c[2] + b * s]; } d.set([...c, 1], i); }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}

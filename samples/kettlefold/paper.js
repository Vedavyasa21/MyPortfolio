// Kettlefold: paper, folds and light. Everything on the page is cut from flat sheets and folded like a real pop-up book.
import { THREE, clamp, lerp, rng } from "/samples/core.js";

export const W = 3.4, D = 2.4, T = .07, TAU = Math.PI * 2, DEG = Math.PI / 180; // page width, half its depth, board thickness
export const C = (h) => new THREE.Color(h);
const R = rng(77), HALF = Math.PI / 2;

/* ---- shapes: lists of [x, y], y up ---- */
export const disc = (x, y, r, n = 40, ry = r, a = 0) => Array.from({ length: n }, (_, i) => { const t = a + (i / n) * TAU; return [x + Math.cos(t) * r, y + Math.sin(t) * ry]; });
export function strip(x0, x1, top, bot, n = 60) { // the sheet between two curves
  const p = [], f = (v) => (typeof v === "number" ? () => v : v), t = f(top), b = f(bot);
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); p.push([x, b(x)]); }
  for (let i = n; i >= 0; i--) { const x = lerp(x0, x1, i / n); p.push([x, t(x)]); }
  return p;
}
export const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const move = (p, { x = 0, y = 0, s = 1, sx = s, sy = s, r = 0 } = {}) => { const c = Math.cos(r), k = Math.sin(r); return p.map(([a, b]) => { a *= sx; b *= sy; return [a * c - b * k + x, a * k + b * c + y]; }); };
export function path(d, n = 10) { // M L C Q with absolute coordinates
  const out = []; let x = 0, y = 0;
  for (const [, c, a] of d.matchAll(/([MLCQ])([^MLCQZ]*)/g)) {
    const v = a.trim().split(/[\s,]+/).map(Number), step = { M: 2, L: 2, Q: 4, C: 6 }[c];
    for (let i = 0; i < v.length; i += step) {
      const q = v.slice(i, i + step), ex = q[step - 2], ey = q[step - 1];
      if (step === 2) out.push([ex, ey]);
      else for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; out.push(step === 4 ? [u * u * x + 2 * u * t * q[0] + t * t * ex, u * u * y + 2 * u * t * q[1] + t * t * ey] : [u ** 3 * x + 3 * u * u * t * q[0] + 3 * u * t * t * q[2] + t ** 3 * ex, u ** 3 * y + 3 * u * u * t * q[1] + 3 * u * t * t * q[3] + t ** 3 * ey]); }
      x = ex; y = ey;
    }
  }
  return out;
}
/* a line drawn with scissors: constant or tapering width */
export function line(pts, w0, w1 = w0) {
  const a = [], b = []; pts.forEach((p, i) => { const q = pts[Math.max(0, i - 1)], r = pts[Math.min(pts.length - 1, i + 1)], dx = r[0] - q[0], dy = r[1] - q[1], l = Math.hypot(dx, dy) || 1, w = lerp(w0, w1, i / (pts.length - 1)) / 2; a.push([p[0] + (dy / l) * w, p[1] - (dx / l) * w]); b.push([p[0] - (dy / l) * w, p[1] + (dx / l) * w]); });
  return [...a, ...b.reverse()];
}
export const leaf = (x, y, l, w, r = 0) => move(path("M0 0 Q.3 -.5 1 0 Q.3 .5 0 0", 8), { x, y, sx: l, sy: w * 2, r });
const area = (p) => p.reduce((s, [x, y], i) => { const q = p[(i + 1) % p.length]; return s + x * q[1] - q[0] * y; }, 0);
function clip(p, side, lap = 0) { // the part of a sheet on one side of the centre fold; raised sheets lap over it a little so no gap shows
  const e = -lap, out = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], u = a[0] * side - e, v = b[0] * side - e, ia = u >= 0, ib = v >= 0; if (ia) out.push(a); if (ia !== ib) { const t = u / (u - v); out.push([e * side, a[1] + (b[1] - a[1]) * t]); } }
  return out.length > 2 && Math.abs(area(out)) > 1e-5 ? out : null;
}

/* ---- cut sheets, glued into one geometry ---- */
const hsl = {}, tint = C("#000"), WHITE = C("#ffffff");
export class Cut {
  p = []; n = []; c = []; u = []; a = [];
  /* c colour, z height above the sheet below, t thickness, glow light coming through, base darkening near the fold */
  add(poly, { c = "#fff", z = 0, t = .028, holes = [], glow = 0, base = 1, vary = .02, edge = .42 } = {}) {
    if (!poly || poly.length < 3) return this;
    const o = (area(poly) < 0 ? [...poly].reverse() : poly).map(([x, y]) => new THREE.Vector2(x, y)), hs = holes.map((h) => (area(h) > 0 ? [...h].reverse() : h).map(([x, y]) => new THREE.Vector2(x, y)));
    const f = THREE.ShapeUtils.triangulateShape(o, hs), all = [o, ...hs].flat(); // after this call the lists have no doubled end point
    tint.set(c); if (vary) { tint.getHSL(hsl); tint.setHSL(hsl.h, hsl.s, clamp(hsl.l + (R() - .5) * vary * 2)); }
    const r = tint.r, g = tint.g, b = tint.b, put = (x, y, zz, nx, ny, nz, k) => { this.p.push(x, y, zz); this.n.push(nx, ny, nz); this.c.push(lerp(r, 1, k), lerp(g, 1, k), lerp(b, 1, k)); this.u.push(x, y); this.a.push(glow, base); };
    for (const [i, j, k] of f) { for (const v of [i, j, k]) put(all[v].x, all[v].y, z + t, 0, 0, 1, 0); if (t) for (const v of [k, j, i]) put(all[v].x, all[v].y, z, 0, 0, -1, .12); }
    if (t) for (const l of [o, ...hs]) l.forEach((q, i) => { const s = l[(i + 1) % l.length], dx = s.x - q.x, dy = s.y - q.y, d = Math.hypot(dx, dy); if (d < 1e-6) return; const nx = dy / d, ny = -dx / d; for (const [v, zz] of [[q, z], [s, z], [s, z + t], [q, z], [s, z + t], [q, z + t]]) put(v.x, v.y, zz, nx, ny, 0, edge); });
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry(); for (const [k, v, s] of [["position", this.p, 3], ["normal", this.n, 3], ["color", this.c, 3], ["uv", this.u, 2], ["aux", this.a, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s));
    this.p = this.n = this.c = this.u = this.a = null; return g;
  }
  mesh(mat) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = m.receiveShadow = true; return m; }
}

/* ---- paper: matte colour, fibres, soft shadows that sharpen where sheets touch, a little light through the sheet ---- */
function fibres() {
  const s = 512, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = c.height = s; g.fillStyle = "#808080"; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 5200; i++) { const x = R() * s, y = R() * s, a = R() * TAU, l = 5 + R() * 22, v = R() > .5 ? 255 : 0; g.strokeStyle = `rgba(${v},${v},${v},${.03 + R() * .09})`; g.lineWidth = .5 + R() * 1.1; for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { if (x + ox < -30 || x + ox > s + 30 || y + oy < -30 || y + oy > s + 30) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * .5 + (R() - .5) * 6, y + oy + Math.sin(a) * l * .5 + (R() - .5) * 6, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export const LAMPS = 6;
export const U = { // shared by every sheet
  uGrain: { value: null }, uShadow: { value: null }, uSM: { value: new THREE.Matrix4() }, uL: { value: new THREE.Vector3(0, 1, 0) }, uLX: { value: new THREE.Vector3() }, uLY: { value: new THREE.Vector3() }, uSpan: { value: new THREE.Vector3(1, 1, 1) },
  uKey: { value: C("#fff") }, uSky: { value: C("#fff") }, uBounce: { value: C("#fff") }, uSoft: { value: .1 }, uGlow: { value: 0 },
  uLamp: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, 0, 0, 0)) }, uLampC: { value: C("#ffb347") },
  uV: { value: Array.from({ length: 14 }, (_, i) => new THREE.Vector2(Math.cos(i * 2.3999632), Math.sin(i * 2.3999632)).multiplyScalar(Math.sqrt(i + .5))) }, // where the shadow is sampled, worked out once
};
const VERT = `attribute vec2 aux;varying vec3 vC,vN,vW;varying vec2 vUv,vA;
void main(){vC=color;vUv=uv;vA=aux;mat4 m=modelMatrix;
#ifdef USE_INSTANCING
m=modelMatrix*instanceMatrix;
#endif
vec4 w=m*vec4(position,1.);vW=w.xyz;vN=mat3(m)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FRAG = `#include <packing>
varying vec3 vC,vN,vW;varying vec2 vUv,vA;
uniform sampler2D uGrain,uShadow;uniform mat4 uSM;uniform vec3 uL,uLX,uLY,uSpan,uKey,uSky,uBounce,uLampC,uTint;uniform float uSoft,uGlow,uOpen;uniform vec2 uV[14];uniform ivec2 uTaps;uniform vec4 uLamp[${LAMPS}];
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float lit(vec3 p,vec3 n,float skip){
 vec3 s=(uSM*vec4(p,1.)).xyz;if(s.x<.002||s.x>.998||s.y<.002||s.y>.998||s.z>1.)return 1.;
 float a=ign(gl_FragCoord.xy)*6.2831853,nl=max(abs(dot(n,uL)),.18);vec2 slope=clamp(vec2(dot(n,uLX),dot(n,uLY))/nl,-3.5,3.5)*sign(dot(n,uL)); // how depth changes along this sheet
 float ca=cos(a),sa=sin(a),nA=float(uTaps.x),nB=float(uTaps.y);mat2 turn=mat2(ca,sa,-sa,ca);
 float z=s.z-(.007+skip)/uSpan.z,sum=0.,hit=0.;vec2 r=uSoft*1.9/uSpan.xy;
 mat2 ta=turn/sqrt(nA);for(int i=0;i<uTaps.x;i++){vec2 o=ta*uV[i];float d=unpackRGBAToDepth(textureLod(uShadow,s.xy+o*r,0.)),q=z+min(0.,dot(o*uSoft*1.9,slope)/uSpan.z);if(d<q){sum+=d;hit+=1.;}}
 if(hit<.5)return 1.;if(hit>nA-.5)return 0.; // fully in the light, fully in the shade
 float pen=clamp((z-sum/hit)*uSpan.z*uSoft,.006,uSoft*1.9),l=0.;
 mat2 tb=turn*(pen/sqrt(nB));for(int i=0;i<uTaps.y;i++){vec2 o=tb*uV[i];l+=step(z+dot(o,slope)/uSpan.z-pen*.05/uSpan.z,unpackRGBAToDepth(textureLod(uShadow,s.xy+o/uSpan.xy,0.)));}
 return l/nB;}
void main(){
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
 vec2 g=vUv*1.05;float h=texture2D(uGrain,g).r,hx=texture2D(uGrain,g+vec2(.004,0.)).r,hy=texture2D(uGrain,g+vec2(0.,.004)).r;
 vec3 alb=vC*uTint*(.93+.14*h);
 vec3 T0=normalize(abs(N.y)<.9?cross(vec3(0.,1.,0.),N):vec3(1.,0.,0.)),B0=cross(N,T0),Nb=normalize(N+(T0*(h-hx)+B0*(h-hy))*.55);
 float nl=dot(N,uL),front=step(0.,nl);
 float sh=nl>.0?lit(vW,N,0.):lit(vW,-N,.07);
 vec3 key=uKey*sh*(nl>0.?max(dot(Nb,uL),0.):-nl*.34)*mix(vec3(1.),alb,1.-front); // light that comes through the sheet takes its colour
 float up=Nb.y*.5+.5,low=1.-smoothstep(0.,1.1,vUv.y);
 float fold=mix(1.,mix(.62,1.,smoothstep(0.,.62,vUv.y)),vA.y);
 vec3 amb=mix(uBounce*(.75+.5*low*vA.y),uSky,smoothstep(.0,1.,up))*fold*uOpen;
 vec3 lamp=vec3(0.);
 if(uGlow>.001)for(int i=0;i<${LAMPS};i++){vec3 d=uLamp[i].xyz-vW;float q=dot(d,d);if(uLamp[i].w>0.)lamp+=uLampC*uLamp[i].w*(max(dot(Nb,normalize(d)),0.)*.8+.2)/(1.+q*7.);}
 vec3 col=alb*(key+amb+lamp*uGlow);
 col+=vC*vA.x*max(uGlow,.0)*2.4;
 gl_FragColor=vec4(col,1.);}`;
const FULL = { value: new THREE.Vector2(8, 14) }, FEW = { value: new THREE.Vector2(5, 9) };
export function paper(extra = {}, few = false) {
  U.uGrain.value ||= fibres();
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, vertexColors: true, uniforms: { ...U, uTaps: few ? FEW : FULL, uOpen: { value: 1 }, uTint: { value: C("#fff") } }, ...extra });
}
export const quality = (low) => { FULL.value.set(...(low ? [5, 8] : [8, 14])); FEW.value.set(...(low ? [4, 6] : [5, 9])); };

/* ---- pop-up mechanisms. phi is half the opening angle of the two pages, a right angle when the book lies flat ---- */
const bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3();
/* One sheet, creased in the middle, its foot glued to both pages. Its crease stands up as the pages open. */
export class Fold {
  constructor(spread, z, a = 75) {
    this.z = z; this.s = Math.sin(a * DEG); this.c = Math.cos(a * DEG); this.cl = new Cut(); this.cr = new Cut(); this.L = new THREE.Group(); this.R = new THREE.Group(); this.L.matrixAutoUpdate = this.R.matrixAutoUpdate = false; this.riders = [];
    spread.g.add(this.L, this.R); spread.parts.push(this);
  }
  add(p, o = {}) { for (const [cut, s] of [[this.cl, -1], [this.cr, 1]]) { const lap = ((o.z || 0) + (o.t ?? .028)) * (this.c / this.s), q = clip(p, s, lap); if (q) cut.add(q, { ...o, holes: (o.holes || []).map((h) => clip(h, s, lap)).filter(Boolean) }); } return this; }
  build(mat) { for (const [g, c] of [[this.L, this.cl], [this.R, this.cr]]) if (c.p.length) g.add(c.mesh(mat)); }
  set(phi) {
    const sp = Math.sin(phi), cp = Math.cos(phi), x = Math.atan2(this.s * cp, this.c); // crease: at right angles to both feet
    by.set(0, Math.cos(x), Math.sin(x));
    for (const [g, k] of [[this.L, -1], [this.R, 1]]) { bx.set(this.s * sp, k * this.s * cp, -k * this.c); bz.crossVectors(bx, by); g.matrix.makeBasis(bx, by, bz).setPosition(0, 0, this.z); g.matrixWorldNeedsUpdate = true; }
    for (const r of this.riders) this.place(r);
  }
  /* something that slides along the sheet and may cross the crease */
  ride(obj, half = .3) { obj.matrixAutoUpdate = false; const r = { obj, x: 0, y: 0, z: .1, r: 0, s: 1, half }; this.riders.push(r); this.L.parent.add(obj); return r; }
  place(r) {
    const w = clamp(r.x / r.half / 2 + .5), m = this.tmp ||= new THREE.Matrix4(), e = m.elements, a = this.L.matrix.elements, b = this.R.matrix.elements;
    const k = w * w * (3 - 2 * w); for (let i = 0; i < 16; i++) e[i] = lerp(a[i], b[i], k);
    bx.set(e[0], e[1], e[2]).normalize(); by.set(e[4], e[5], e[6]).normalize(); bz.crossVectors(bx, by); const px = e[0] * r.x + e[4] * r.y + bz.x * r.z + e[12], py = e[1] * r.x + e[5] * r.y + bz.y * r.z + e[13], pz = e[2] * r.x + e[6] * r.y + bz.z * r.z + e[14];
    const c = Math.cos(r.r) * r.s, s = Math.sin(r.r) * r.s, o = r.obj.matrix; bz.multiplyScalar(r.s);
    o.set(bx.x * c + by.x * s, by.x * c - bx.x * s, bz.x, px, bx.y * c + by.y * s, by.y * c - bx.y * s, bz.y, py, bx.z * c + by.z * s, by.z * c - bx.z * s, bz.z, pz, 0, 0, 0, 1); r.obj.matrixWorldNeedsUpdate = true;
  }
}
/* A small sheet hinged on one page; a hidden strap pulls it upright. It lies down towards the reader before the pages close. */
export class Stand {
  constructor(spread, x, z, h, turn = 0) { this.x = x; this.h = h; this.o = new THREE.Group(); this.o.position.set(x, 0, z); this.o.rotation.order = "YXZ"; this.o.rotation.y = turn; this.cut = new Cut(); (x < 0 ? spread.pl : spread.pr).add(this.o); spread.parts.push(this); }
  add(p, o) { this.cut.add(p, o); return this; }
  build(mat) { if (this.cut.p.length) this.o.add(this.cut.mesh(mat)); }
  set(phi) { const room = 2 * phi < HALF ? (Math.abs(this.x) * Math.tan(2 * phi) * .8) / this.h : 9, k = Math.min(1, room, Math.pow(Math.sin(phi), 1.6)); this.o.rotation.x = Math.acos(clamp(k)); }
}
/* A pleated fan glued to both pages: it opens like a peacock's tail. draw(i, s, r) lists the coloured shapes of pleat i. */
export class Fan {
  constructor(spread, { z = 0, n = 14, slack = 1.14, y = 0, bands }) {
    this.n = n; this.z = z; this.y = y; this.wa = (HALF / n) * slack; const P = [], c = [], u = [], a = [];
    for (let i = 0; i < 2 * n; i++) for (const b of bands(i)) { // b.p: points [s across the pleat 0-1, r distance], b.c colour, b.z lift
      const pts = b.p.map(([s, r]) => new THREE.Vector2(s, r)), o = area(b.p) < 0 ? pts.reverse() : pts, col = C(b.c);
      for (const t of THREE.ShapeUtils.triangulateShape(o, [])) for (const k of t) { P.push(i, o[k].x, o[k].y, b.z || 0); c.push(col.r, col.g, col.b); u.push(o[k].x * .3 + i * .37, o[k].y); a.push(b.glow || 0, 0); }
    }
    this.src = P; this.geo = new THREE.BufferGeometry(); const N = P.length / 4; for (const [k, v, s] of [["position", new Float32Array(N * 3), 3], ["normal", new Float32Array(N * 3), 3], ["color", c, 3], ["uv", u, 2], ["aux", a, 2]]) this.geo.setAttribute(k, new THREE.Float32BufferAttribute(v, s));
    this.holder = new THREE.Group(); spread.g.add(this.holder); spread.parts.push(this); this.spread = spread; this.last = -1;
  }
  build() { const m = new THREE.Mesh(this.geo, paper({ side: THREE.DoubleSide })); m.material.uniforms.uOpen = this.spread.mat.uniforms.uOpen; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.holder.add(m); this.m = m; }
  set(phi) {
    if (Math.abs(phi - this.last) < 1e-4) return; this.last = phi; const { n, src } = this, d = phi / n, amp = Math.sqrt(Math.max(0, this.wa ** 2 - d * d)) / 2, p = this.geo.attributes.position.array, q = this.geo.attributes.normal.array, A = [], B = [];
    for (let i = 0; i <= 2 * n; i++) { const t = -phi + i * d; A.push([-Math.sin(t), Math.cos(t), (i % 2 ? amp : -amp)]); }
    for (let i = 0; i < 2 * n; i++) { const a = A[i + 1], b = A[i], nx = b[1] * a[2] - b[2] * a[1], ny = b[2] * a[0] - b[0] * a[2], nz = b[0] * a[1] - b[1] * a[0], l = Math.hypot(nx, ny, nz) || 1; B.push([nx / l, ny / l, nz / l]); }
    for (let k = 0, j = 0; k < src.length; k += 4, j += 3) { const i = src[k], s = src[k + 1], r = src[k + 2], h = src[k + 3], a = A[i], b = A[i + 1], m = B[i]; p[j] = lerp(a[0], b[0], s) * r + m[0] * h; p[j + 1] = lerp(a[1], b[1], s) * r + m[1] * h + this.y; p[j + 2] = lerp(a[2], b[2], s) * r + m[2] * h + this.z; q[j] = m[0]; q[j + 1] = m[1]; q[j + 2] = m[2]; }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}
/* Two facing pages and everything that stands between them */
export class Spread {
  constructor() { this.g = new THREE.Group(); this.pl = new THREE.Group(); this.pr = new THREE.Group(); this.pl.matrixAutoUpdate = this.pr.matrixAutoUpdate = false; this.g.add(this.pl, this.pr); this.parts = []; this.mat = paper(); this.ground = new Cut(); this.groundR = new Cut(); }
  /* printed or glued flat on the pages: x across both pages, y from the front edge backwards */
  floor(p, o = {}) { const q = { base: 0, t: .012, ...o }, l = clip(p, -1), r = clip(p, 1); if (l) this.ground.add(l, q); if (r) this.groundR.add(r, q); return this; }
  build() { for (const [g, c] of [[this.pl, this.ground], [this.pr, this.groundR]]) if (c.p.length) { const m = c.mesh(this.mat); m.rotation.x = -HALF; g.add(m); } for (const p of this.parts) p.build(this.mat); return this; }
  pose(aL, aR, y) {
    const phi = (aL - aR) / 2; this.phi = phi; this.g.visible = phi > .035; if (!this.g.visible) return;
    this.g.rotation.z = (aL + aR) / 2 - HALF; const b = this.g.rotation.z; this.g.position.set(-Math.sin(b) * T * .5, y + Math.cos(b) * T * .5, 0);
    const s = Math.sin(phi), c = Math.cos(phi); this.pr.matrix.makeBasis(bx.set(s, c, 0), by.set(-c, s, 0), bz.set(0, 0, 1)); this.pl.matrix.makeBasis(bx.set(s, -c, 0), by.set(c, s, 0), bz.set(0, 0, 1)); this.pl.matrixWorldNeedsUpdate = this.pr.matrixWorldNeedsUpdate = true;
    this.mat.uniforms.uOpen.value = lerp(.3, 1, Math.pow(s, .8)); for (const p of this.parts) p.set(phi);
  }
}

/* ---- the book: boards that turn about the spine, stacked at their true thickness ---- */
export class Book {
  constructor(n) { this.g = new THREE.Group(); this.boards = Array.from({ length: n }, () => { const g = new THREE.Group(); this.g.add(g); return g; }); this.spreads = []; }
  pose(turned) { // turned: how far each board has gone over, 0 right to 1 left
    const n = turned.length, l = turned.reduce((s, v) => s + v, 0) * T, r = n * T - l, G = Math.max(l, r), sr = Math.atan((G - r) / W), sl = Math.atan((G - l) / W); let above = 0, below = l / T; this.a = []; this.h = [];
    for (let j = 0; j < n; j++) { const e = turned[j]; below -= e; const hr = G - T * above - T / 2, hl = G - T * below - T / 2; this.a[j] = lerp(-sr, Math.PI + sl, e); this.h[j] = lerp(hr, hl, e); above += 1 - e; const b = this.boards[j]; b.rotation.z = this.a[j]; b.position.y = this.h[j]; }
    this.spreads.forEach((s, i) => s?.pose(this.a[i], this.a[i + 1], (this.h[i] + this.h[i + 1]) / 2)); this.left = l / (n * T); this.high = G;
  }
}

/* ---- picture: soft contact shade, a shallow focus and a little print grain ---- */
export class Picture {
  constructor(renderer, { shade = true } = {}) {
    this.r = renderer; this.shade = shade; const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.quad = new THREE.Mesh(q); this.quad.frustumCulled = false; this.cam = new THREE.Camera(); this.scene = new THREE.Scene(); this.scene.add(this.quad);
    const vs = "varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}", common = `varying vec2 v;uniform sampler2D tC,tD,tA,tB;uniform vec2 px,off;uniform vec4 lens;uniform vec3 focus;
float dist(vec2 u){float d=textureLod(tD,u,0.).x*2.-1.;return 2.*lens.x*lens.y/(lens.y+lens.x-d*(lens.y-lens.x));}
vec3 at(vec2 u){float z=dist(u);return vec3((u*2.-1.+off)*lens.zw*z,-z);}
float coc(float z){return clamp((abs(z-focus.x)-focus.y)*focus.z,0.,1.);}`;
    const u = (this.u = { tC: { value: null }, tD: { value: null }, tA: { value: null }, tB: { value: null }, px: { value: new THREE.Vector2() }, lens: { value: new THREE.Vector4() }, off: { value: new THREE.Vector2() }, focus: { value: new THREE.Vector3(14, 2, .2) }, t: { value: 0 }, dim: { value: .3 } });
    const mk = (f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: common + f, depthTest: false, depthWrite: false });
    this.ao = mk(`void main(){vec3 p=at(v);vec3 a=at(v+vec2(px.x,0.))-p,b=p-at(v-vec2(px.x,0.)),c=at(v+vec2(0.,px.y))-p,d=p-at(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
vec2 k=mod(floor(gl_FragCoord.xy),4.);float r0=(k.x*4.+k.y)*.3926991+k.y*1.7,s=0.;float R0=.62;vec2 rr=R0/(-p.z)/lens.zw*.5;
for(int i=0;i<10;i++){float f=(float(i)+.5)/10.,t=float(i)*2.3999632+r0;vec2 e=v+vec2(cos(t),sin(t))*rr*f;if(e!=clamp(e,0.,1.))continue;vec3 q=at(e)-p;float l=dot(q,q);s+=max(0.,dot(n,q)-.012)/(l+.012)*clamp(1.-l/(R0*R0),0.,1.)*mix(.6,1.4,f);}
gl_FragColor=vec4(clamp(1.-s*.161,0.,1.));}`);
    this.blur = mk(`void main(){float z=dist(v),m=coc(z);vec3 c=textureLod(tC,v,0.).rgb;float w=1.;float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;
for(int i=0;i<16;i++){float f=sqrt((float(i)+.5)/16.),t=float(i)*2.3999632+a;vec2 u=v+vec2(cos(t),sin(t))*f*px*7.;float zs=dist(u),k=coc(zs);k=zs>z?min(k,m):k;float q=smoothstep(f-.12,f+.12,k);c+=textureLod(tC,u,0.).rgb*q;w+=q;}
gl_FragColor=vec4(c/w,m);}`);
    this.out = mk(`uniform float t,dim;void main(){vec4 b=textureLod(tB,v,0.);vec3 c=textureLod(tC,v,0.).rgb;float m=1.;for(int i=0;i<5;i++)m=min(m,coc(dist(v+px*1.5*(i==4?vec2(0.):vec2(i<2?-1.:1.,i==0||i==2?-1.:1.)))));c=mix(c,b.rgb,smoothstep(.04,.5,m)); // edges in focus stay sharp
c*=1.17;
#ifdef SHADE
float s=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++)s+=textureLod(tA,v+(vec2(float(x),float(y))*2.-1.)*px*2.,0.).x;s*=.25;c*=mix(vec3(1.),mix(c/(max(c.r,max(c.g,c.b))+.001),vec3(1.),.35),1.-s)*s;
#endif
vec2 q=v-.5;c*=1.-dim*dot(q,q)*1.5;c=min(c,vec3(8.));vec3 x=max(vec3(0.),c-.72);c=min(c,vec3(.72))+x/(1.+x/.3);
c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;gl_FragColor=vec4(c,1.);}`);
    if (shade) this.out.defines = { SHADE: 1 };
  }
  size(w, h, samples = 4) {
    for (const t of [this.main, this.half, this.ha]) t?.dispose(); const f = { type: THREE.HalfFloatType, generateMipmaps: false };
    this.main = new THREE.WebGLRenderTarget(w, h, { ...f, samples, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2);
    this.half = new THREE.WebGLRenderTarget(hw, hh, f); this.ha = this.shade ? new THREE.WebGLRenderTarget(hw, hh, { generateMipmaps: false }) : null; this.u.px.value.set(1 / w, 1 / h);
  }
  pass(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.scene, this.cam); }
  render(scene, cam, focus) {
    const u = this.u, r = this.r, e = cam.projectionMatrix.elements; r.setRenderTarget(this.main); r.render(scene, cam);
    u.tC.value = this.main.texture; u.tD.value = this.main.depthTexture; u.lens.value.set(cam.near, cam.far, 1 / e[0], 1 / e[5]); u.off.value.set(e[8], e[9]); u.focus.value.x = focus;
    const px = u.px.value.clone(); if (this.shade) { u.px.value.multiplyScalar(2); this.pass(this.ao, this.ha); u.px.value.copy(px); u.tA.value = this.ha.texture; } if (!this.lite) { u.px.value.multiplyScalar(2); this.pass(this.blur, this.half); u.px.value.copy(px); } u.tB.value = this.half.texture;
    this.pass(this.out, null);
  }
}

// Kettlefold: the drawings. Each function returns one spread of the book, cut and glued, with a tick(v, t) that moves it.
import { THREE, clamp, lerp, smooth, rng } from "/samples/core.js";
import { Cut, Fold, Stand, Fan, Spread, W, D, T, TAU, DEG, disc, strip, rect, move, path, line, leaf, paper } from "./paper.js";
import { WORDS } from "./letters.js";

const R = rng(21), frac = (x) => x - Math.floor(x), ring = (x, y, r, w, n = 48) => [disc(x, y, r, n), [disc(x, y, r - w, n)]];
/* a row of round bushes, awning scallops or cloud tops along a curve */
const humps = (f, w, h, o = 0) => (x) => f(x) + h * Math.sqrt(Math.max(0, 1 - (2 * frac(x / w + o) - 1) ** 2));
function word(into, text, { width, x = 0, y = 0, ...o }) { // the pop-up lettering
  const [w, list] = WORDS[text], s = width / w, un = (f) => { const p = []; for (let i = 0; i < f.length; i += 2) p.push([f[i] * s - width / 2 + x, f[i + 1] * s + y]); return p; };
  for (const [outer, ...holes] of list) into.add(un(outer), { ...o, holes: holes.map(un) });
}
function piece(mat, draw) { const c = new Cut(); draw(c); return c.mesh(mat); }

/* ---- small things that appear on several pages, always drawn differently ---- */
export function kettle(c, { x = 0, y = 0, s = 1, body, trim, dots, z = 0, t = .03 }) {
  const m = (p) => move(p, { x, y, s });
  const arch = path("M-.7 .95 C-.86 2.02 .86 2.02 .7 .95", 22);
  c.add(m(line(arch, .13)), { c: trim, z, t });
  c.add(m(path("M.8 .3 C1.2 .36 1.24 .78 1.5 1.1 L1.78 1 C1.56 .6 1.46 .12 .86 .06", 14)), { c: body, z, t });
  c.add(m(path("M1.42 1.12 L1.5 1.24 L1.88 1.1 L1.82 .96 Q1.6 1 1.42 1.12", 6)), { c: trim, z: z + t, t: t * .7 });
  c.add(m(path("M-.84 0 C-1.06 .1 -1.1 .45 -.96 .76 C-.82 1.06 -.5 1.2 0 1.2 C.5 1.2 .82 1.06 .96 .76 C1.1 .45 1.06 .1 .84 0", 16)), { c: body, z: z + t, t });
  c.add(m(strip(-.46, .46, (q) => 1.17 + .2 * Math.sqrt(Math.max(0, 1 - (q / .46) ** 2)), 1.13, 24)), { c: trim, z: z + t * 2, t });
  c.add(m(disc(0, 1.45, .1, 24)), { c: dots, z: z + t * 2, t });
  c.add(m(strip(-1.02, 1.02, (q) => .5 + .03 * Math.cos(q * 1.4), (q) => .4 + .03 * Math.cos(q * 1.4), 30)), { c: dots, z: z + t * 2, t: .012 });
  for (let i = -4; i <= 4; i++) { const q = i * .2; c.add(m(path(`M${q - .085} .54 Q${q} .86 ${q + .085} .54`, 8)), { c: trim, z: z + t * 2, t: .012 }); c.add(m(disc(q, .27, .05, 12)), { c: dots, z: z + t * 2, t: .012 }); if (i < 4) c.add(m(disc(q + .1, .88 - Math.abs(q + .1) * .12, .03, 10)), { c: dots, z: z + t * 2, t: .012 }); }
}
function cloud(x, y, w, h, n = 5, seed = 1) { // flat foot, round top
  const q = rng(seed * 977 + 13), b = Array.from({ length: n }, (_, i) => { const k = (i + .5) / n; return [(k - .5) * w * .86, (.45 + .55 * Math.sin(k * Math.PI)) * h * (.8 + q() * .35), w / n * (.78 + q() * .4)]; });
  return strip(-w / 2, w / 2, (a) => Math.max(.02, ...b.map(([cx, hh, r]) => { const d = (a - cx) / r; return d * d < 1 ? hh * (.45 + .55 * Math.sqrt(1 - d * d)) : 0; })), 0, 90).map(([a, c]) => [a + x, c + y]);
}
const bird = (x, y, s, r = 0) => move(path("M0 0 Q-.35 .42 -1 .38 Q-.5 .2 -.3 -.12 Q-.1 -.3 .06 -.26 Q.16 -.3 .3 -.1 Q.55 .2 1.05 .3 Q.4 .42 0 0", 7), { x, y, s, r });
function cedar(c, x, y, h, col, trim) { c.add(rect(x - h * .035, y - .03, h * .07, h * .3), { c: trim }); for (let i = 0; i < 4; i++) { const w = h * (.3 - i * .055), b = y + h * (.14 + i * .2), t = b + h * .34; c.add(strip(x - w, x + w, (q) => lerp(t, b, Math.abs(q - x) / w), humps(() => b - h * .03, w / 2.5, -h * .035), 40), { c: col[i % 2], z: .02 * i }); } }

/* ---- 0. title page: a pleated fan that opens like a peacock's tail ---- */
export function title() {
  const s = new Spread(), P = { rani: "#d91f66", blush: "#ffc3cf", red: "#f0452a", gold: "#ffb21c", teal: "#0b7f86", deep: "#075a66", ink: "#1f2168", white: "#fffdf8", orange: "#ff7d2e" };
  new Fan(s, { z: -1.45, y: .02, n: 13, bands: (i) => {
    const o = i % 2; return [
      { c: P.red, p: [[0, .3], [1, .3], [1, 1.45], [0, 1.45]] }, { c: o ? P.gold : P.orange, z: .006, p: [[0, .95], [.5, 1.3], [1, .95], [1, 1.5], [0, 1.5]] },
      { c: P.white, p: [[0, 1.45], [1, 1.45], [1, 1.56], [0, 1.56]] }, { c: o ? P.rani : "#e8357a", p: [[0, 1.56], [1, 1.56], [1, 2.5], [0, 2.5]] },
      { c: P.blush, z: .006, p: [[.5, 1.66], [.82, 2.02], [.5, 2.38], [.18, 2.02]] }, { c: P.rani, z: .012, p: [[.5, 1.86], [.66, 2.02], [.5, 2.18], [.34, 2.02]] },
      { c: P.white, p: [[0, 2.5], [1, 2.5], [1, 2.58], [0, 2.58]] }, { c: o ? P.teal : P.deep, p: [[0, 2.58], [1, 2.58], [1, 2.84], [.5, 3.2], [0, 2.84]] }, { c: P.gold, z: .006, p: [[.5, 2.66], [.7, 2.82], [.5, 2.98], [.3, 2.82]] }];
  } });
  const k = new Fold(s, -.35, 78); kettle(k, { s: 1.12, y: .16, x: -.12, body: P.teal, trim: P.ink, dots: P.gold });
  k.add(strip(-1.35, 1.35, (x) => .2 - .02 * x * x, -.03, 30), { c: P.ink, z: 0 });
  const g = new Fold(s, .45, 76); // tea leaves along the front of the kettle
  for (let i = 0; i < 26; i++) { const x = -2.9 + i * .232, a = 90 + (i % 2 ? 24 : -20) + x * -7, l = .4 + .16 * Math.sin(i * 1.9) + .1 * Math.abs(x) * .6; g.add(leaf(x, -.05, l, .075, a * DEG), { c: ["#2f9a56", "#14694c", "#8cc63f"][i % 3], z: .024 * (i % 3), t: .016 }); }
  g.add(strip(-3, 3, humps(() => .06, .2, .05), -.03, 180), { c: "#0e5a45", z: .075 });
  const w = new Fold(s, 1.35, 78); w.add(strip(-2.3, 2.3, .1, -.03, 2), { c: P.rani }); word(w, "Kettlefold", { width: 4.3, y: .06, c: P.white, z: .025, t: .05, vary: 0 });
  for (const [x, z, c1, c2] of [[-2.35, .55, P.white, P.red], [2.4, .3, P.white, P.teal]]) { const c = new Stand(s, x, z, .9); // two glasses of tea
    c.add(move([[-.24, 0], [.24, 0], [.31, .74], [-.31, .74]], {}), { c: c1 }).add(move([[-.255, .1], [.255, .1], [.29, .56], [-.29, .56]], {}), { c: "#c5661f", z: .03, t: .014 }).add(strip(-.3, .3, .7, .64, 2), { c: c2, z: .03, t: .014 }); for (let i = -1; i < 2; i++) c.add(rect(i * .15 - .02, .1, .04, .46), { c: "#df8a35", z: .045, t: .008 }); }
  s.floor(rect(-3.36, -2.36, 6.72, 4.72), { c: "#c4164f", t: .004 });
  for (let j = 0; j < 9; j++) for (let i = 0; i < 13; i++) { const x = -3 + i * .5 + (j % 2) * .25, y = -2.1 + j * .52; if (Math.abs(x) > 3.2) continue; for (let q = 0; q < 4; q++) s.floor(leaf(x, y, .13, .034, q * TAU / 4 + TAU / 8), { c: "#ef6d97", z: .004, t: .004 }); }
  s.build(); s.tick = () => {}; return s;
}

/* ---- 1. Darjeeling: ridges of tea, a sun on a swinging arm, a train along the hill ---- */
export function darjeeling() {
  const s = new Spread(), P = { snow: "#fbfcff", ice: "#a9baf0", shade: "#8ea3e6", rani: "#e3256b", sun: "#f8481f", gold: "#ffb928", white: "#fffdf8", ink: "#22306f" };
  const f2 = (x) => 1.28 + .33 * Math.sin(x * 1.1 + .7) + .15 * Math.sin(x * 2.3) - .058 * x * x, f3 = (x) => .93 + .25 * Math.sin(x * .9 - 1.5) + .1 * Math.sin(x * 2 + 1) - .03 * x * x, f4 = (x) => .4 + .068 * x * x + .05 * Math.sin(x * 2.2);
  const tea = (fold, f, n, cols, { w = .17, h = .055, from = .93, to = .12, dz = .02, x = 3.08 } = {}) => { for (let i = 0; i < n; i++) { const k = lerp(from, to, i / (n - 1)), g = ((from - to) / (n - 1)) * 1.5; fold.add(strip(-x, x, humps((q) => f(q) * k, w, h, i * .5), (q) => Math.max(-.02, f(q) * (k - g)), Math.round((2 * x) / w) * 7), { c: cols[i % cols.length], z: .03 + i * dz, t: .015, vary: .012 }); } };

  const m = new Fold(s, -1.4, 76);
  m.add([[-3.1, -.03], [3.1, -.03], [3.1, .5], [2.75, .95], [2.45, .85], [2, 1.5], [1.7, 1.35], [1.15, 2.2], [.85, 2.05], [.35, 2.75], [.12, 2.62], [-.25, 3.1], [-.7, 2.45], [-.95, 2.55], [-1.5, 1.75], [-1.75, 1.85], [-2.3, 1.15], [-2.55, 1.2], [-3.1, .5]], { c: P.shade });
  for (const p of [[[-.25, 3.1], [-.7, 2.45], [-.95, 2.55], [-1.5, 1.75], [-1.22, 1.62], [-.98, 1.98], [-.8, 1.62], [-.52, 2.1], [-.38, 1.7], [-.2, 2.36]], [[.35, 2.75], [.12, 2.62], [-.02, 2.35], [.06, 1.78], [.24, 2.22], [.4, 1.86]], [[1.15, 2.2], [.85, 2.05], [.66, 1.72], [.84, 1.32], [1, 1.72], [1.18, 1.3]], [[2, 1.5], [1.7, 1.35], [1.58, 1.05], [1.8, .85], [1.92, 1.12], [2.06, .86]], [[-1.75, 1.85], [-2.3, 1.15], [-2.55, 1.2], [-2.8, .86], [-2.44, .72], [-2.22, .98], [-2.02, .78], [-1.8, 1.24]]]) m.add(p, { c: P.snow, z: .03, t: .016, vary: 0 });
  for (const p of [[[-.25, 3.1], [-.2, 2.36], [.02, 2.02], [.12, 2.62]], [[.35, 2.75], [.4, 1.86], [.62, 2.02], [.85, 2.05]], [[1.15, 2.2], [1.18, 1.3], [1.44, 1.42], [1.7, 1.35]]]) m.add(p, { c: P.ice, z: .03, t: .012, vary: 0 });

  const sun = new THREE.Group(), arm = new THREE.Group(); sun.position.set(.2, .1, .2); sun.add(arm); // turns about a rivet low on the mountain
  arm.add(piece(s.mat, (c) => { c.add(rect(-.03, 0, .06, 2), { c: "#7d92da", t: .016 }); for (let i = 0; i < 28; i++) c.add(move([[-.052, .5], [.052, .5], [0, i % 2 ? .74 : .64]], { r: (i / 28) * TAU, y: 2.02 }), { c: i % 2 ? P.gold : "#ff8a1f", z: .02, t: .018 }); c.add(disc(0, 2.02, .5, 56), { c: P.sun, z: .045 }); const [o, h] = ring(0, 2.02, .4, .035); c.add(o, { c: P.gold, z: .073, t: .01, holes: h }); }));
  m.R.add(sun);

  const a = new Fold(s, -.82, 76); a.add(strip(-3.1, 3.1, f2, -.03, 90), { c: "#2f8f88" }); tea(a, f2, 8, ["#4db3a2", "#3a9f92"], { w: .13, h: .035, to: .3 });
  const mist = [[-1, "#ffe3e6", 2.2, .26, 3], [1, "#fff1ee", 2.5, .24, 5]].map(([k, c, w, h, seed]) => { const o = piece(s.mat, (q) => q.add(cloud(0, 0, w, h, 7, seed), { c, base: 0, vary: 0 })); (k < 0 ? a.L : a.R).add(o); return [o, k]; });
  const b = new Fold(s, -.2, 76); b.add(strip(-3.1, 3.1, f3, -.03, 90), { c: "#23774a" }); b.add(strip(-3.1, 3.1, (x) => f3(x) + .012, (x) => f3(x) - .035, 90), { c: "#ffd9a0", z: .028, t: .014 }); tea(b, f3, 6, ["#4faa4f", "#3a9549"], { from: .82, to: .1 });
  const cars = [0, 1, 2, 3].map((i) => b.ride(piece(s.mat, (c) => { // the toy train
    const col = i ? P.ink : P.rani; if (i) { c.add(rect(-.15, .05, .3, .15), { c: col }).add(rect(-.17, .19, .34, .03), { c: P.white, z: .01 }); for (let j = 0; j < 3; j++) c.add(rect(-.115 + j * .085, .11, .06, .06), { c: "#ffe28a", z: .028, t: .008, base: 0 }); }
    else c.add([[-.16, .05], [.17, .05], [.17, .17], [-.02, .17], [-.02, .24], [-.16, .24]], { c: col }).add(rect(.09, .17, .045, .09), { c: P.ink }).add(rect(-.185, .235, .19, .028), { c: P.ink, z: .01 }).add(rect(-.12, .14, .07, .06), { c: "#ffe28a", z: .028, t: .008, base: 0 });
    for (const x of i ? [-.09, .09] : [-.1, 0, .1]) c.add(disc(x, .045, .036, 14), { c: "#12183f", z: .028, t: .012 });
  }), .18));
  const puffs = [0, 1, 2, 3].map((i) => b.ride(piece(s.mat, (c) => c.add(cloud(0, -.03, .2, .13, 3, i + 7), { c: P.white, base: 0, vary: 0 })), .2));

  const c = new Fold(s, .52, 76); c.add(strip(-3.05, 3.05, f4, -.03, 90), { c: "#0c5140" }); tea(c, f4, 4, ["#1b7a4c", "#126444"], { w: .24, h: .085, from: .86, to: .16, dz: .026, x: 3.03 });
  for (const [x, k, col, sk] of [[-1.95, .95, P.rani, "#8a4b2a"], [-1.5, .86, P.gold, "#7a3f22"], [2.02, .95, "#f8481f", "#8a4b2a"]]) { const y = f4(x) - .02, q = (p) => move(p, { x, y, s: k }); // pickers with baskets
    c.add(q(path("M-.11 -.12 C-.13 .12 -.1 .2 0 .2 C.1 .2 .13 .12 .11 -.12", 6)), { c: col, z: -.02 }).add(q(disc(0, .265, .058, 18)), { c: sk, z: -.02 }).add(q(path("M-.075 .26 C-.08 .36 .08 .36 .075 .26 L.03 .3 L-.03 .3", 6)), { c: P.white, z: .008, t: .012 }).add(q(path("M.04 .2 L.2 .2 L.17 -.02 L.07 -.02", 2)), { c: "#e0a04a", z: .008, t: .016 }); }
  const w = new Fold(s, 1.4, 78); w.add(strip(-2.3, 2.3, .1, -.03, 2), { c: P.rani }); word(w, "Darjeeling", { width: 4.25, y: .2, c: P.white, z: .025, t: .05, vary: 0 });

  const h = new Stand(s, 2.42, 1.05, .8); h.add(rect(-.34, 0, .68, .34), { c: P.white }).add([[-.44, .32], [.44, .32], [.28, .56], [-.28, .56]], { c: P.sun, z: .015 }).add(rect(.12, .52, .09, .16), { c: "#c9361a" }); for (const x of [-.23, .13]) h.add(rect(x, .13, .1, .12), { c: P.ink, z: .028, t: .008 }); h.add(rect(-.06, 0, .12, .22), { c: "#0c5140", z: .028, t: .008 });
  for (const [x, z, k] of [[-2.55, 1.1, 1.05], [-2.95, .75, .8], [2.98, .72, 1.1]]) { const t = new Stand(s, x, z, k); cedar(t.cut, 0, 0, k, ["#0b5a48", "#107055"], "#6b3a26"); }
  s.floor(rect(-3.36, -2.36, 6.72, 4.72), { c: "#0a4a3a", t: .004 });
  for (let i = 0; i < 9; i++) { const y = -2.22 + i * .42; s.floor(strip(-3.3, 3.3, humps((x) => y + .1 * Math.sin(x * 1.3 + i * .4), .3, .1, i * .5), (x) => y - .1 + .1 * Math.sin(x * 1.3 + i * .4), 154), { c: i % 2 ? "#13694a" : "#0f5c43", z: .004, t: .01 }); }
  const birds = [[-1.55, 2.62, .15, .1], [-1.12, 2.82, .12, -.05], [-1.95, 2.42, .11, .12], [1.72, 2.36, .13, 0]].map(([x, y, k, r]) => { const o = piece(s.mat, (q) => q.add(bird(0, 0, k, r), { c: P.ink, base: 0, t: .014 })); o.position.set(x, y, .5); (x < 0 ? m.L : m.R).add(o); return [o, x, y]; });
  s.build();
  s.tick = (v, t) => { // v: the sun's height
    const e = smooth(v); sun.rotation.z = lerp(-74, -31, e) * DEG; arm.position.y = lerp(-.5, .52, e);
    mist.forEach(([o, k]) => o.position.set(k * lerp(1.25, 1.95, e) + Math.sin(t * .25 + k) * .05, lerp(.62, .5, e), .3));
    const lead = lerp(-1.9, 2.55, clamp(v * .9 + .05)) + t * .02 % .3; cars.forEach((c, i) => { const x = lead - i * .355; c.x = x; c.y = f3(x) + .012; c.z = .004; c.r = Math.atan((f3(x + .05) - f3(x - .05)) / .1); c.obj.visible = Math.abs(x) < 2.92; });
    puffs.forEach((c, i) => { const k = frac(t * .35 + i / 4), x = lead + .11 - k * .55; c.x = x; c.y = f3(lead) + .32 + k * .42; c.z = .03; c.s = .35 + k * 1.1; c.obj.visible = k < .92 && Math.abs(lead) < 2.8; });
    birds.forEach(([o, x, y], i) => { o.position.x = x + Math.sin(t * .5 + i * 1.7) * .06; o.position.y = y + Math.sin(t * .8 + i * 2.1) * .04; o.scale.y = 1 + .28 * Math.sin(t * 5 + i * 1.3); });
  };
  return s;
}

function palm(c, x, y, h, lean, cols, z = 0) {
  const tip = [x + lean, y + h]; c.add(line(path(`M${x} ${y} Q${x + lean * .1} ${y + h * .6} ${tip[0]} ${tip[1]}`, 10), h * .07, h * .035), { c: "#7a4a2c", z });
  [-28, 8, 42, 76, 112, 146, 180, 212].forEach((a, i) => c.add(leaf(tip[0], tip[1], h * (.46 - .05 * (i % 2)), h * .055, a * DEG + (a > 90 ? .16 : -.16)), { c: cols[i % cols.length], z: z + .02 + (i % 3) * .014, t: .014 }));
}

/* ---- 2. Assam: a boat that slides across the river ---- */
export function assam() {
  const s = new Spread(), P = { gold: "#ffb91f", red: "#ef4423", white: "#fffdf5", rani: "#e3256b", ink: "#122a5e", bank: ["#0e6b4f", "#168457", "#0a5244"] };
  const a = new Fold(s, -1.45, 78); // the sun, as wide as a village
  for (let i = 0; i < 40; i++) a.add(move([[-.075, 1.38], [.075, 1.38], [0, i % 2 ? 1.78 : 1.6]], { r: (i / 40) * TAU, y: 1.45 }), { c: i % 2 ? P.gold : "#ffd76a", t: .02, base: 0 });
  a.add(disc(0, 1.45, 1.34, 72), { c: P.gold, z: .022, base: 0 }); for (const [r, c] of [[1.08, "#ff9a1f"], [.8, "#ff7a22"], [.5, P.red]]) a.add(disc(0, 1.45, r, 60), { c, z: .05 + (1.1 - r) * .06, t: .02, base: 0 });
  const b = new Fold(s, -.95, 78), land = (x) => .52 + .16 * Math.cos(x * 1.5 + .4) + .05 * x * x * .5; b.add(strip(-3.1, 3.1, humps(land, .42, .16), -.03, 180), { c: P.bank[2] });
  for (const [x, h, l, z] of [[-2.55, 1.35, -.2, .03], [-2.05, 1.05, .16, .05], [2.15, 1.25, .2, .03], [2.62, .95, -.14, .05], [1.72, .8, -.1, .06]]) palm(b, x, .3, h, l, ["#1d9a58", "#0e6b4f", "#7cc142"], z);
  b.add(strip(-3.1, 3.1, humps((x) => land(x) * .62, .3, .1, .3), -.03, 210), { c: P.bank[1], z: .11 });
  for (const x of [-1.35, 1.2]) { b.add([[x - .2, .1], [x + .2, .1], [x + .2, .42], [x - .2, .42]], { c: "#f3c98b", z: .14 }).add([[x - .32, .38], [x + .32, .38], [x + .1, .68], [x - .1, .68]], { c: x < 0 ? P.red : P.rani, z: .165 }).add(rect(x - .05, .1, .1, .2), { c: P.ink, z: .168, t: .008 }); }
  const wave = (f, y, w, h, c, foam, o = 0) => { const top = (x) => { const k = frac(x / w + o); return y + h * (k < .7 ? Math.pow(k / .7, 1.7) : Math.pow(1 - (k - .7) / .3, .6)); }; f.add(strip(-3.1, 3.1, top, -.03, 260), { c }); f.add(strip(-3.1, 3.1, (x) => top(x) - .035, (x) => top(x) - .075, 260), { c: foam, z: .028, t: .012 }); f.add(strip(-3.1, 3.1, (x) => top(x) * .55, (x) => top(x) * .55 - .035, 260), { c: foam, z: .028, t: .01 }); };
  const w1 = new Fold(s, -.4, 79), w2 = new Fold(s, .1, 79), w3 = new Fold(s, .62, 79); wave(w1, .34, .62, .13, "#3f9be0", "#d8f1ff"); wave(w2, .26, .56, .13, "#1f73c8", "#9fd6f7", .4); wave(w3, .2, .5, .12, "#134f9f", "#6fb8ee", .15);
  const boat = w1.ride(piece(s.mat, (c) => {
    c.add(line([[.32, .3], [.3, 1.78]], .05), { c: "#7a4a2c" }); c.add(path("M.36 .5 L.36 1.7 Q.95 1.4 1.12 .62 Q.75 .46 .36 .5", 12), { c: P.white, z: .02, base: 0 });
    for (let i = 0; i < 3; i++) c.add(path(`M.36 ${.72 + i * .3} Q.8 ${.66 + i * .28} ${1.06 - i * .12} ${.8 + i * .24} L${1.02 - i * .14} ${.9 + i * .22} Q.8 ${.76 + i * .28} .36 ${.83 + i * .3}`, 8), { c: P.rani, z: .048, t: .01, base: 0 });
    c.add(path("M-.72 .3 C-.76 .86 .16 .86 .14 .3", 12), { c: "#e2a23c", z: .01, base: 0 }); for (let i = -3; i <= 3; i++) c.add(line(path(`M${-.29 + i * .115} .3 Q${-.29 + i * .11} .6 ${-.29 + i * .075} ${.7 - Math.abs(i) * .035}`, 6), .022), { c: "#a8661f", z: .04, t: .01, base: 0 });
    c.add(path("M-1.35 .56 Q-1.05 .06 -.3 .02 L.4 .02 Q1.05 .06 1.42 .66 Q1.05 .34 .4 .3 L-.4 .3 Q-1 .32 -1.35 .56", 12), { c: P.red, z: .04, base: 0 }); c.add(path("M-1.12 .36 Q-.8 .17 -.3 .15 L.4 .15 Q.9 .17 1.2 .42 L1.13 .34 Q.8 .1 .4 .09 L-.3 .09 Q-.8 .11 -1.05 .3", 8), { c: P.gold, z: .068, t: .012, base: 0 });
    c.add(path("M-1.03 .3 C-1.06 .62 -1 .72 -.9 .72 C-.8 .72 -.76 .6 -.78 .3", 8), { c: P.ink, z: .02, base: 0 }).add(disc(-.9, .82, .085, 20), { c: "#8a4b2a", z: .02, base: 0 }).add(path("M-1.06 .84 L-.9 1 L-.74 .84", 2), { c: "#ffe2a6", z: .048, t: .014, base: 0 }); c.add(line([[-1.3, .95], [-.62, -.12]], .035, .06), { c: "#7a4a2c", z: .09, t: .016, base: 0 });
  }), .5);
  const fish = w2.ride(piece(s.mat, (c) => c.add(path("M-.42 -.05 Q-.2 .26 .2 .16 Q.34 .13 .6 .1 Q.62 .05 .34 .02 Q.1 -.12 -.42 -.05", 9), { c: "#ff9fb4", base: 0 }).add([[-.4, -.04], [-.62, .12], [-.56, -.04], [-.64, -.16]], { c: "#ff9fb4", base: 0 }).add([[-.06, .17], [-.12, .3], [.08, .17]], { c: "#f27f99", base: 0 }).add(disc(.3, .09, .016, 8), { c: P.ink, z: .028, t: .004, base: 0 })), .3); // river dolphins are pink-grey
  const w = new Fold(s, 1.38, 79); w.add(strip(-1.9, 1.9, .1, -.03, 2), { c: P.ink }); word(w, "Assam", { width: 3.5, y: .08, c: P.gold, z: .025, t: .05, vary: 0 });
  const r = new Stand(s, 2.42, 1.15, .75), rh = (p) => move(p, { s: .58, y: 0, x: 0 }); // one-horned rhino
  r.add(rh(path("M.95 0 L.72 0 L.68 .36 Q.4 .28 -.08 .34 L-.14 0 L-.38 0 L-.42 .4 Q-.6 .4 -.72 .48 Q-.95 .4 -1.12 .5 Q-1.2 .58 -1.12 .7 L-1.2 1.04 L-1 .78 Q-.9 .86 -.8 .9 L-.76 1.06 L-.64 .95 Q-.5 1.05 -.3 .98 Q0 .96 .3 1.06 Q.75 1.1 .95 .85 Q1.05 .6 .98 .35", 8)), { c: "#8d97b8" });
  for (const p of ["M-.42 .98 Q-.3 .7 -.42 .42 L-.37 .42 Q-.24 .7 -.36 .99", "M.5 1.08 Q.62 .7 .5 .32 L.55 .33 Q.68 .7 .56 1.08"]) r.add(rh(path(p, 8)), { c: "#5f6a92", z: .028, t: .01 }); r.add(rh(disc(-.92, .7, .028, 10)), { c: P.ink, z: .028, t: .008 }).add(rh(path("M-1.12 .7 L-1.2 1.04 L-1 .78", 2)), { c: P.white, z: .028, t: .01 });
  for (let i = 0; i < 12; i++) r.add(leaf(-.72 + i * .13, -.02, .24 + .12 * (i % 3) / 2, .035, (90 + (i % 2 ? 14 : -12)) * DEG), { c: ["#7cc142", "#1d9a58"][i % 2], z: .05 + (i % 2) * .02, t: .012 });
  const t = new Stand(s, -2.5, 1.1, .9); for (let i = 0; i < 15; i++) t.add(leaf(-.6 + i * .085, -.02, .42 + .34 * Math.sin(i * 2.4) ** 2, .035, (90 + (i % 2 ? 11 : -10) - (i - 7) * 1.6) * DEG), { c: ["#1d9a58", "#7cc142", "#0e6b4f"][i % 3], z: (i % 3) * .02, t: .014 });
  s.floor(rect(-3.36, -2.36, 6.72, 4.72), { c: "#0d3f86", t: .004 }); for (let i = 0; i < 26; i++) { const x = -3 + frac(i * .618) * 5.6, y = -2.15 + i * .165; s.floor(strip(x, x + .7, (q) => y + .035 * Math.sin((q - x) * 9) + .018, (q) => y + .035 * Math.sin((q - x) * 9) - .018, 16), { c: i % 3 ? "#2b78c9" : "#8fd0f5", z: .004, t: .006 }); }
  s.build();
  s.tick = (v, q) => { boat.x = lerp(-1.75, 1.5, v); boat.y = .3 + .03 * Math.sin(q * 1.5); boat.r = .05 * Math.sin(q * 1.1 + 1) + .03; boat.z = -.18; boat.s = .98; const k = frac(q * .16), on = k < .42; fish.obj.visible = on && s.phi > 1.5; const u = k / .42; fish.x = lerp(1.95, .5, u); fish.y = .12 + Math.sin(u * Math.PI) * .5; fish.r = Math.PI - (u - .5) * -2.1; fish.s = .72; fish.z = -.1; fish.obj.scale.y = -1; };
  return s;
}

/* ---- 3. Monsoon: umbrellas that fan open, rain on threads ---- */
export function monsoon() {
  const s = new Spread(), P = { white: "#fbfbff", red: "#f04a2a", gold: "#ffb81f", rani: "#e3256b", ink: "#1c1f5a", glow: "#ffd98a" };
  const a = new Fold(s, -1.35, 78), H = [[-3.05, 1.02, 1.25, "#7f8be8"], [-2.03, 1.08, 1.75, "#f2a7b8"], [-.95, 1.0, 2.05, "#8fd3c8"], [.05, .98, 1.85, "#ffc98a"], [1.03, 1.02, 1.6, "#a9b4f7"], [2.05, 1, 1.15, "#ee8f9b"]];
  H.forEach(([x, w, h, c], i) => { a.add(rect(x, -.03, w, h + .03), { c, z: i % 2 * .03 }); const z = .03 + (i % 2) * .03; a.add(i % 2 ? rect(x - .04, h - .05, w + .08, .12) : [[x - .05, h - .02], [x + w + .05, h - .02], [x + w * .5, h + .34]], { c: ["#4b56bd", "#c43a63", "#2c8f8a", "#e06a35", "#4b56bd", "#b33a56"][i], z: z + .01 });
    const rows = Math.floor((h - .35) / .5); for (let r = 0; r < rows; r++) for (let k = 0; k < 2; k++) { const wx = x + w * (.27 + k * .46), y = .55 + r * .5, lit = (i * 3 + r * 2 + k) % 3 === 0; a.add([[wx - .1, y], [wx + .1, y], ...disc(wx, y + .24, .1, 14).filter((q) => q[1] >= y + .24)], { c: lit ? P.glow : P.ink, z, t: .008 }); for (const q of [-.17, .11]) a.add(rect(wx + q, y, .06, .28), { c: "#ffffff", z, t: .012 }); } });
  const sky = [[-1.7, 2.55, 2.4, .62, "#ffffff", 3], [1.5, 2.45, 2.5, .6, "#dfe3ff", 5], [-.75, 2.9, 1.9, .5, "#b9c1fb", 8], [2.35, 2.05, 1.5, .4, "#ffffff", 11]].map(([x, y, w, h, c, q], i) => { const o = piece(s.mat, (k) => k.add(cloud(0, 0, w, h, 7, q), { c, base: 0, vary: 0 })); o.position.set(x, y, .3 + i * .09); (x < 0 ? a.L : a.R).add(o); return [o, x, y]; });
  const b = new Fold(s, -.3, 78); // the tea stall
  b.add(rect(-2.75, -.03, 1.9, .55), { c: "#1e8a86" }); for (let i = 0; i < 9; i++) b.add(rect(-2.7 + i * .21, .03, .13, .4), { c: "#157370", z: .028, t: .01 }); b.add(rect(-2.82, .5, 2.04, .07), { c: P.gold, z: .01, t: .05 }); for (const x of [-2.7, -.94]) b.add(rect(x, .5, .06, .85), { c: "#7a4a2c" });
  for (let i = 0; i < 10; i++) { const x = -2.95 + i * .23; b.add([[x, 1.32], [x + .23, 1.32], [x + .22 * .86 + .02, 1.72], [x + .02, 1.72]].map(([p, q]) => [lerp(p, -1.8, (q - 1.32) * .22), q]), { c: i % 2 ? P.white : P.red, z: .05 }); b.add(strip(x, x + .23, 1.34, (q) => 1.34 - .13 * Math.sqrt(Math.max(0, 1 - ((q - x - .115) / .115) ** 2)), 12), { c: i % 2 ? P.white : P.red, z: .05 }); }
  kettle(b, { x: -2.2, y: .57, s: .3, body: "#c9d1ee", trim: P.ink, dots: P.red, z: .02, t: .014 }); for (let i = 0; i < 4; i++) b.add([[-1.62 + i * .16, .57], [-1.53 + i * .16, .57], [-1.51 + i * .16, .75], [-1.64 + i * .16, .75]], { c: "#c5661f", z: .03, t: .016 });
  b.add(path("M-1.98 .57 C-2.02 .95 -1.94 1.04 -1.84 1.04 C-1.74 1.04 -1.66 .95 -1.7 .57", 8), { c: P.rani, z: -.02 }).add(disc(-1.84, 1.14, .1, 20), { c: "#8a4b2a", z: -.02 }).add(path("M-1.95 1.15 C-1.95 1.3 -1.73 1.3 -1.73 1.15 L-1.84 1.19", 8), { c: P.ink, z: .009, t: .012 });
  const steam = piece(s.mat, (c) => c.add(line(path("M0 0 C.14 .1 -.12 .2 .02 .32 C.12 .4 -.02 .48 .05 .56", 10), .06, .02), { c: P.white, base: 0 })); steam.position.set(-1.72, .94, .05); b.L.add(steam);
  const g = new Fold(s, .32, 80); g.add(strip(-3.1, 3.1, .08, -.03, 2), { c: "#7c86e6" });
  const wedge = (c, i) => piece(s.mat, (k) => k.add([[0, 0], ...Array.from({ length: 9 }, (_, j) => { const t = (-14 + j * 3.5) * DEG, r = .5 - .045 * Math.sin((j / 8) * Math.PI); return [Math.sin(t) * r, Math.cos(t) * r]; })], { c, base: 0, t: .012, vary: .03 }));
  const folk = [[-.35, P.gold, "#ffcf57", "#0f6b72"], [.35, P.rani, "#f2578d", "#30378f"], [1.05, "#33b06a", "#62cc8a", "#a83a24"], [1.72, P.white, "#cfd6ff", P.rani], [2.4, "#ff7a2e", "#ffa35c", "#1e8a86"]].map(([x, c1, c2, coat], i) => {
    const o = new THREE.Group(), k = .92 + (i % 3) * .08, ribs = []; o.add(piece(s.mat, (c) => { c.add(rect(-.075, -.02, .05, .2), { c: "#6b3a26" }).add(rect(.025, -.02, .05, .2), { c: "#6b3a26" }).add(path("M-.15 .13 C-.17 .46 -.12 .56 0 .56 C.12 .56 .17 .46 .15 .13", 8), { c: coat, z: .01 }).add(disc(0, .65, .085, 20), { c: i % 2 ? "#8a4b2a" : "#a5683f", z: .01 }).add(path("M-.095 .66 C-.1 .8 .1 .8 .095 .66 L0 .7", 6), { c: P.ink, z: .038, t: .012 }).add(rect(.1, .3, .022, .66), { c: "#6b3a26", z: .04, t: .014 }); }));
    for (let j = 0; j < 7; j++) { const m = wedge(j % 2 ? c1 : c2, j); m.position.set(.11, .78, .06 + j * .005); o.add(m); ribs.push(m); } o.scale.setScalar(k); return { r: g.ride(o, .25), x, ribs, k, i };
  });
  const c = new Fold(s, .82, 80); c.add(strip(-3.05, 3.05, humps(() => .05, .5, .03), -.03, 80), { c: "#3a4199" });
  const auto = c.ride(piece(s.mat, (k) => { // the auto-rickshaw
    k.add(path("M-.62 .1 L-.66 .62 Q-.62 .8 -.4 .8 L.22 .8 Q.36 .78 .44 .55 L.6 .42 Q.7 .3 .66 .1", 8), { c: "#168a4f", base: 0 }).add(path("M-.7 .56 L-.68 .72 Q-.62 .9 -.4 .9 L.24 .9 Q.4 .88 .48 .58", 8), { c: P.gold, z: .02, base: 0 }).add(path("M-.3 .3 L-.3 .72 L.06 .72 L.06 .3", 2), { c: P.ink, z: .048, t: .01, base: 0 }).add([[.14, .5], [.14, .72], [.26, .72], [.38, .5]], { c: "#cfe6ff", z: .048, t: .01, base: 0 }).add(rect(-.64, .22, 1.28, .06), { c: P.gold, z: .048, t: .01, base: 0 }).add(disc(.6, .33, .05, 16), { c: P.glow, z: .05, t: .014, base: 0 });
    for (const x of [-.42, .46]) k.add(disc(x, .1, .13, 26), { c: P.ink, z: .05, base: 0 }).add(disc(x, .1, .055, 16), { c: "#cfd6ff", z: .078, t: .008, base: 0 }); }), .35);
  const w = new Fold(s, 1.42, 79); w.add(strip(-2.3, 2.3, .1, -.03, 2), { c: P.red }); word(w, "Monsoon", { width: 4.2, y: .07, c: P.white, z: .025, t: .05, vary: 0 });
  s.floor(rect(-3.36, -2.36, 6.72, 4.72), { c: "#2f3581", t: .004 }); for (const [x, y, rx] of [[-2.2, -1.9, .7], [1.6, -2, .85], [2.7, -.9, .45], [-2.75, -.7, .42], [-.3, -1.95, .4]]) s.floor(disc(x, y, rx, 36, rx * .3), { c: "#5d69d8", z: .004, t: .006 }).floor(disc(x + .05, y + .02, rx * .62, 30, rx * .16), { c: "#96a2f5", z: .01, t: .004 });
  s.build();
  const N = 150, rain = new THREE.InstancedMesh(new Cut().add(path("M0 0 Q.03 .03 0 .2 Q-.03 .03 0 0", 5), { c: "#ffffff", base: 0, t: .01, vary: 0 }).geometry(), s.mat, N), M = new THREE.Matrix4(), q = rng(5), D0 = Array.from({ length: N }, () => [q() * 5.8 - 2.9, q() * 2 - .85, q(), 1.1 + q() * .5]); rain.castShadow = rain.receiveShadow = true; rain.frustumCulled = false; s.g.add(rain);
  s.tick = (v, t) => {
    rain.visible = s.phi > 1.48 && v > .04; rain.count = Math.round(N * clamp(v * 1.3)); if (rain.visible) { D0.forEach(([x, z, o, sp], i) => { const k = frac(t * sp * .75 + o); M.makeTranslation(x, lerp(2.5, 0, k), z); M.elements[5] = Math.min(1, k * 6); rain.setMatrixAt(i, M); }); rain.instanceMatrix.needsUpdate = true; }
    sky.forEach(([o, x, y], i) => { o.position.y = y + lerp(.35, 0, smooth(v)); o.position.x = x + Math.sin(t * .3 + i * 2) * .06; });
    folk.forEach(({ r, x, ribs, i }) => { const e = smooth((v * 1.5 - i * .1) / .8); ribs.forEach((m, j) => { m.rotation.z = lerp(0, (3 - j) * 25.7, e) * DEG; }); r.x = x + v * .3 * (i % 2 ? -1 : 1); r.y = .02 + Math.abs(Math.sin(t * 2.6 + i)) * .018; r.z = .05 + i % 2 * .09; r.s = .92 + (i % 3) * .08; r.r = Math.sin(t * 2.6 + i) * .025; });
    auto.x = lerp(-3.4, .35, smooth(v * 1.1)) + Math.sin(t * .4) * .03; auto.y = .03 + Math.sin(t * 17) * .004; auto.z = .02; auto.s = .82; auto.obj.visible = auto.x > -2.55; steam.scale.set(1 + .2 * Math.sin(t * 1.4), 1 + .12 * Math.sin(t * 2), 1); };
  return s;
}

/* ---- 4. Nilgiri: a night sheet with holes, lit from behind ---- */
export function nilgiri() {
  const s = new Spread(), P = { frost: "#eef3ff", ink: "#12153f", glow: "#ffc35a", hot: "#ffdf9a" }, star = (x, y, r, n = 4) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / n) * Math.PI + Math.PI / 2, q = i % 2 ? r * .36 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
  const a = new Fold(s, -1.45, 78), top = (x) => 2.95 * Math.sqrt(Math.max(.05, 1 - (x / 3.12) ** 2)); a.add(strip(-3.05, 3.05, humps(top, .5085, .1), -.03, 200), { c: "#5063d6" }); a.add(strip(-2.75, 2.75, (x) => top(x) * .88, -.03, 90), { c: "#2b379c", z: .028 }); a.add(strip(-2.4, 2.4, (x) => top(x) * .74, -.03, 80), { c: "#1a2166", z: .056 });
  const q = rng(41); for (let i = 0; i < 44; i++) { const x = q() * 5.4 - 2.7, y = .95 + q() * 1.85; if (y > top(x) * .95 || Math.hypot(x - 1.05, y - 2.05) < .62 || Math.abs(x) < .1) continue; a.add(star(x, y, .04 + q() * .075), { c: P.hot, z: .086, t: .004, glow: .8, base: 0, vary: 0 }); }
  a.add(path("M1.2 2.5 C.62 2.42 .62 1.68 1.2 1.6 C.92 1.82 .92 2.28 1.2 2.5", 16), { c: P.hot, z: .09, t: .02, glow: .9, base: 0, vary: 0 });
  const f1 = (x) => 1.12 + .3 * Math.sin(x * 1.05 + 2.2) + .1 * Math.sin(x * 2.4) - .045 * x * x, f2 = (x) => .74 + .2 * Math.sin(x * 1.15 - .5) + .07 * Math.sin(x * 2.3 + 1) - .015 * x * x, f3 = (x) => .4 + .055 * x * x + .05 * Math.sin(x * 2 + 1);
  const rows = (f, g, n, cols, w, h, dz) => { for (let i = 0; i < n; i++) { const k = lerp(.92, .14, i / (n - 1)), top = humps((x) => g(x) * k, w, h, i * .5); f.add(strip(-3.05, 3.05, top, (x) => Math.max(-.02, g(x) * (k - 1.2 / n)), Math.round(6.1 / w) * 7), { c: cols[i % 2], z: .03 + i * dz, t: .014 }); f.add(strip(-3.05, 3.05, top, (x) => top(x) - .02, Math.round(6.1 / w) * 7), { c: P.frost, z: .044 + i * dz, t: .008 }); } };
  const b = new Fold(s, -.85, 78); b.add(strip(-3.1, 3.1, f1, -.03, 90), { c: "#7f93e8" }); b.add(strip(-3.1, 3.1, (x) => f1(x) + .01, (x) => f1(x) - .05 - .035 * Math.abs(Math.sin(x * 9)), 160), { c: P.frost, z: .028, t: .012 }); for (const [x, h] of [[-2.4, .5], [-2.05, .38], [-.7, .42], [.62, .46], [2.35, .5], [2.68, .36]]) cedar({ add: (p, o) => b.add(p, { ...o, z: (o.z || 0) + .04 }) }, x, f1(x) - .1, h, ["#4a5cc4", "#5b6ed6"], P.ink);
  const c = new Fold(s, -.2, 78); c.add(strip(-3.1, 3.1, f2, -.03, 90), { c: "#3f50b8" }); rows(c, f2, 4, ["#5165cf", "#475ac2"], .2, .05, .02);
  for (const [x, k] of [[-1.75, 1], [1.55, .9], [2.05, .7]]) { const y = f2(x) - .06, m = (p) => move(p, { x, y, s: k }); c.add(m(rect(-.24, 0, .48, .32)), { c: "#c8d2ff", z: -.01 }).add(m([[-.33, .3], [.33, .3], [.2, .54], [-.2, .54]]), { c: "#e3256b", z: .012 }).add(m(strip(-.33, .33, .33, .285, 2)), { c: P.frost, z: .04, t: .008 }); for (const q of [-.17, .05]) c.add(m(rect(q, .1, .12, .13)), { c: P.glow, z: .02, t: .008, glow: 1, base: 0, vary: 0 }); }
  const d = new Fold(s, .5, 78); d.add(strip(-3.05, 3.05, f3, -.03, 90), { c: "#25307f" }); rows(d, f3, 3, ["#33409c", "#2b3790"], .26, .08, .026);
  for (const [x, col] of [[-1.35, "#e3256b"], [.95, "#ff7a2e"], [2.35, "#e3256b"]]) { const y = f3(x) - .04, m = (p) => move(p, { x, y }); d.add(m(path("M-.13 -.1 C-.15 .2 -.11 .28 0 .28 C.11 .28 .15 .2 .13 -.1", 6)), { c: col, z: -.02 }).add(m(disc(0, .35, .068, 18)), { c: "#8a4b2a", z: -.02 }).add(m(path("M-.09 .34 C-.1 .47 .1 .47 .09 .34 L.13 .1 L.06 .26 L-.04 .38", 6)), { c: P.frost, z: .008, t: .012 }); }
  // lamps on a string from pole to pole
  const lampMats = [], lamps = [-2.2, -1.32, -.44, .44, 1.32, 2.2].map((x, i) => { const o = new THREE.Group(), y = 1.62 - .42 * Math.cos(x * .62) , mat = paper(); mat.uniforms.uGlow = { value: 0 }; mat.uniforms.uOpen = s.mat.uniforms.uOpen; lampMats.push(mat); const col = [P.glow, "#ff9a4a", P.glow, "#ffb04a", P.glow, "#ff9a4a"][i];
    o.add(piece(mat, (k) => { k.add(path("M-.09 -.36 C-.2 -.28 -.2 -.08 -.09 0 L.09 0 C.2 -.08 .2 -.28 .09 -.36", 8), { c: col, glow: .85, base: 0, t: .05, vary: 0 }); for (const q of [-.09, 0, .09]) k.add(line(path(`M${q * .8} -.35 Q${q * 1.7} -.18 ${q * .8} -.01`, 6), .012), { c: "#c9571e", z: .05, t: .006, glow: .3, base: 0 }); k.add(rect(-.1, -.01, .2, .035), { c: "#e3256b", z: .01, t: .05, base: 0 }).add(rect(-.1, -.385, .2, .035), { c: "#e3256b", z: .01, t: .05, base: 0 }).add(rect(-.008, .02, .016, .12), { c: P.frost, base: 0 }); }));
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), HALO.clone()); halo.position.set(0, -.18, .08); o.add(halo); return { o, x, y, halo, mat }; });
  const e = new Fold(s, .12, 84), wire = (x) => 1.76 - .42 * Math.cos(x * .62); e.add(strip(-2.9, 2.9, (x) => wire(x) + .008, (x) => wire(x) - .008, 60), { c: P.frost, base: 0, t: .012 }); for (const x of [-2.9, 2.86]) e.add(rect(x, -.03, .05, 2), { c: "#5165cf" }); for (const l of lamps) { l.r = e.ride(l.o, .2); }
  const w = new Fold(s, 1.42, 79); w.add(strip(-1.9, 1.9, .1, -.03, 2), { c: "#5165cf" }); word(w, "Nilgiri", { width: 3.3, y: .2, c: P.frost, z: .025, t: .05, vary: 0 });
  for (const [x, z, k] of [[-2.72, 1.15, 1], [2.6, 1.2, .9], [3, .8, .75]]) { const t = new Stand(s, x, z, k); cedar(t.cut, 0, 0, k, ["#3a4aae", "#4a5cc4"], P.ink); }
  s.floor(rect(-3.36, -2.36, 6.72, 4.72), { c: "#1b2160", t: .004 }); for (let i = 0; i < 9; i++) { const y = -2.22 + i * .42; s.floor(strip(-3.3, 3.3, humps((x) => y + .09 * Math.sin(x * 1.2 + i * .5), .34, .1, i * .5), (x) => y - .08 + .09 * Math.sin(x * 1.2 + i * .5), 136), { c: i % 2 ? "#2a3388" : "#232b78", z: .004, t: .01 }); }
  s.build(); const p = new THREE.Vector3();
  s.tick = (v, t, U) => lamps.forEach((l, i) => { const on = smooth((v * 1.25 - i * .13) / .3), f = on * (.93 + .07 * Math.sin(t * 6 + i * 2)); l.r.x = l.x; l.r.y = l.y + .12; l.r.z = .03; l.r.r = Math.sin(t * .9 + i) * .05; l.mat.uniforms.uGlow.value = f; l.halo.material.opacity = f * .5; l.o.updateWorldMatrix(true, false); p.set(0, -.18, .22).applyMatrix4(l.o.matrixWorld); U.uLamp.value[i].set(p.x, p.y, p.z, on * 1.5); });
  return s;
}
const HALO = (() => { const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = c.height = 128; const d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, "rgba(255,190,90,1)"); d.addColorStop(.35, "rgba(255,160,60,.32)"); d.addColorStop(1, "rgba(255,140,40,0)"); g.fillStyle = d; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }); })();

/* ---- 5. The last page: pull the tab and the kettle pours ---- */
export function pour() {
  const s = new Spread(), P = { white: "#fffdfa", teal: "#0b7f86", ink: "#1f2168", gold: "#ffb21c", rani: "#d91f66", tea: "#c4621a", sky: "#8fd6e8" };
  const a = new Fold(s, -1.45, 79); // the kitchen window
  a.add([[-2.15, -.03], [2.15, -.03], [2.15, 2.2], ...disc(0, 2.2, 2.15, 60, .72).slice(1, 30), [-2.15, 2.2]], { c: P.white }); a.add([[-1.95, .5], [1.95, .5], [1.95, 2.15], ...disc(0, 2.15, 1.95, 60, .6).slice(1, 30), [-1.95, 2.15]], { c: P.sky, z: .028, t: .01 });
  a.add(cloud(-.9, 1.95, 1.1, .3, 5, 4), { c: P.white, z: .038, t: .014, base: 0 }).add(cloud(1.05, 2.25, .9, .24, 5, 9), { c: P.white, z: .038, t: .014, base: 0 }); a.add(strip(-1.95, 1.95, (x) => .95 + .2 * Math.sin(x * 1.6), .5, 40), { c: "#2f9a56", z: .038, t: .014 }).add(strip(-1.95, 1.95, (x) => .75 + .14 * Math.sin(x * 2 + 2), .5, 40), { c: "#14694c", z: .052, t: .014 });
  a.add(rect(-.05, .5, .1, 2.24), { c: P.white, z: .07 }).add(rect(-1.95, 1.5, 3.9, .08), { c: P.white, z: .07 }).add(rect(-2.35, .38, 4.7, .14), { c: P.white, z: .08, t: .08 });
  for (const k of [-1, 1]) for (let i = 0; i < 5; i++) { const x = k * (2.4 - i * .16); a.add(path(`M${x} 2.95 Q${x - k * .1} 1.9 ${k * (2.42 - i * .07)} .3 L${k * (2.28 - i * .07)} .3 Q${x - k * .3} 1.9 ${x - k * .2} 2.95`, 12), { c: i % 2 ? P.rani : "#ee4a86", z: .17 + i * .012, t: .02, base: 0 }); } a.add(rect(-2.6, 2.9, 5.2, .07), { c: P.ink, z: .2, t: .05, base: 0 });
  const b = new Fold(s, -.35, 80), gx = -.62, G = (p) => move(p, { x: gx }); // a tall ribbed glass
  b.add(G(disc(0, .1, 1.05, 60, .13)), { c: P.teal, z: .0, t: .05 }).add(G([[-.52, .12], [.52, .12], [.66, 1.5], [-.66, 1.5]]), { c: "#ffe3dc", z: .05 }); const rib = []; for (let i = -2; i <= 2; i++) rib.push(G([[i * .2 - .055, .2], [i * .2 + .055, .2], [i * .245 + .065, 1.42], [i * .245 - .065, 1.42]]));
  const tea = piece(s.mat, (c) => c.add([[-.48, 0], [.48, 0], [.6, 1.15], [-.6, 1.15]], { c: P.tea, t: .02, base: 0, vary: 0 }).add(strip(-.6, .6, 1.15, 1.07, 2), { c: "#eeb06a", z: .02, t: .008, base: 0, vary: 0 })); // rises behind the rim
  const cup = new THREE.Group(); cup.add(tea); const gl = b.ride(cup, .01); for (const r of rib) b.add(r, { c: "#ffffff", z: .13, t: .012, base: 0, vary: 0 }); b.add(G([[-.68, 1.42], [.68, 1.42], [.69, 1.52], [-.69, 1.52]]), { c: P.white, z: .125, t: .03, base: 0 }).add(G([[-.54, .1], [.54, .1], [.55, .22], [-.55, .22]]), { c: P.white, z: .125, t: .03, base: 0 });
  const pot = new THREE.Group(), inner = piece(s.mat, (c) => kettle({ add: (q, o) => c.add(q.map(([x, y]) => [-x, y]), o) }, { s: .92, body: P.teal, trim: P.ink, dots: P.gold })); pot.add(inner); const pr = b.ride(pot, .4);
  const flow = piece(s.mat, (c) => c.add([[-.05, -1], [.05, -1], [.065, 0], [-.065, 0]], { c: P.tea, base: 0, t: .03, vary: 0 }).add([[-.016, -1], [.012, -1], [.018, 0], [-.02, 0]], { c: "#e79545", z: .03, t: .008, base: 0, vary: 0 })), fr = b.ride(flow, .01);
  const steam = [-.32, 0, .3].map((x, i) => { const o = piece(s.mat, (c) => c.add(line(path("M0 0 C.24 .16 -.22 .34 .04 .54 C.22 .68 -.14 .82 .05 1.02", 12), .1, .03), { c: P.white, base: 0, vary: 0 })); const r = b.ride(o, .01); return [r, x, i]; });
  const w = new Fold(s, 1.42, 79); w.add(strip(-1.6, 1.6, .1, -.03, 2), { c: P.gold }); word(w, "Pour", { width: 2.6, y: .07, c: P.ink, z: .025, t: .05, vary: 0 });
  const k = new Stand(s, -2.45, .75, .8); for (const [x, y, z] of [[-.2, .3, 0], [.22, .3, .04]]) { k.add(disc(x, y, .33, 40), { c: "#e0a04a", z }).add(disc(x, y, .27, 40), { c: "#edb869", z: z + .028, t: .01 }); for (let i = 0; i < 9; i++) k.add(disc(x + Math.cos(i * 2.4) * .06 * Math.sqrt(i) , y + Math.sin(i * 2.4) * .06 * Math.sqrt(i), .02, 10), { c: "#a8661f", z: z + .038, t: .004 }); }
  const j = new Stand(s, 2.35, .95, .8); j.add(rect(-.34, 0, .68, .62), { c: P.gold }).add(rect(-.38, .58, .76, .12), { c: P.rani, z: .01, t: .05 }).add(rect(-.26, .14, .52, .32), { c: P.white, z: .028, t: .01 }); for (let i = 0; i < 3; i++) j.add(leaf(-.02 + (i - 1) * .02, .2, .2, .045, (90 + (i - 1) * 42) * DEG), { c: "#14694c", z: .038 + i * .004, t: .008 });
  s.floor(rect(-3.36, -2.36, 6.72, 4.72), { c: "#fff1ee", t: .004 }); for (let i = -8; i < 8; i++) { s.floor(rect(i * .42 + .02, -2.36, .21, 4.72), { c: "#f7a3b8", z: .004, t: .002, vary: 0 }); } for (let i = 0; i < 11; i++) s.floor(rect(-3.36, -2.3 + i * .42, 6.72, .21), { c: "#ec6f93", z: .006, t: .002, vary: 0 }); for (let i = -8; i < 8; i++) for (let y = 0; y < 11; y++) s.floor(rect(i * .42 + .02, -2.3 + y * .42, .21, .21), { c: P.rani, z: .008, t: .002, vary: 0 });
  s.build();
  s.tick = (v, t) => {
    const tip = smooth(v / .3), fill = clamp((v - .3) / .5), down = smooth((v - .84) / .16), on = v > .3 && v < .84; pr.x = lerp(1.35, 1.02, tip) + down * .35; pr.y = lerp(1.35, 1.82, tip) - down * .5; pr.z = .26; pr.r = lerp(0, 52, tip * (1 - down)) * DEG; 
    const lx = 1.62 * .92, ly = 1.02 * .92, c = Math.cos(pr.r), k = Math.sin(pr.r), sx = pr.x - lx * c - ly * k, sy = pr.y - lx * k + ly * c, top = .2 + fill * 1.12; // where the spout is
    gl.x = gx; gl.y = .2; gl.z = .09; tea.scale.set(lerp(.86, 1, fill), Math.max(.001, fill), 1); tea.visible = fill > .01; flow.visible = on; fr.x = sx; fr.y = sy; fr.z = .2; flow.scale.set(1 + .08 * Math.sin(t * 9), Math.max(.01, sy - top), 1);
    steam.forEach(([r, x, i]) => { const e = smooth((fill * 1.4 - i * .15) / .8); r.x = gx + x; r.y = 1.56 + .03 * Math.sin(t + i); r.z = .02 + i * .03; r.r = .08 * Math.sin(t * .8 + i * 2); r.obj.visible = e > .02; r.s = Math.max(.01, e * (.72 + .12 * i)); });
  };
  return s;
}

/* ---- the cover ---- */
export function cover(mat) {
  const g = new THREE.Group(), P = { white: "#fffdf8", gold: "#ffb21c", ink: "#1f2168", teal: "#0b7f86", red: "#f0452a", blush: "#ffc3cf" }, cx = 1.76, c = new Cut(), o = { base: 0 };
  for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU, b = ((i + 1) / 30) * TAU, m = (a + b) / 2; c.add([[cx, -.28], [cx + Math.cos(a) * 1.2, -.28 + Math.sin(a) * 1.2], [cx + Math.cos(m) * 1.42, -.28 + Math.sin(m) * 1.42], [cx + Math.cos(b) * 1.2, -.28 + Math.sin(b) * 1.2]], { ...o, c: i % 2 ? P.gold : P.red, t: .014 }); }
  c.add(disc(cx, -.28, 1.05, 60), { ...o, c: P.blush, z: .014, t: .016 }); kettle({ add: (p, q) => c.add(p, { ...q, ...o, z: q.z + .03, t: q.t * .7 }) }, { x: cx - .16, y: -.92, s: .72, body: P.teal, trim: P.ink, dots: P.gold });
  word(c, "Kettlefold", { width: 2.95, x: cx, y: 1.52, c: P.white, z: 0, t: .035, base: 0, vary: 0 }); c.add(rect(cx - 1.25, -2.2, 2.5, .48), { ...o, c: P.white, z: 0, t: .014, vary: 0 });
  for (const k of [-1, 1]) for (let i = 0; i < 3; i++) c.add(leaf(cx + k * 1.02, 1.12 - i * .02, .34, .07, (k > 0 ? 200 + i * 34 : -20 - i * 34) * DEG), { ...o, c: ["#8cc63f", P.gold, "#8cc63f"][i], z: .002 * i, t: .012 });
  g.add(c.mesh(mat));
  const can = document.createElement("canvas"), q = can.getContext("2d"), t = new THREE.CanvasTexture(can); can.width = 1024; can.height = 196; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .46), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(cx, -1.96, .018); g.add(m);
  return { g, name(n) { q.clearRect(0, 0, 1024, 196); q.fillStyle = P.ink; q.textAlign = "center"; q.textBaseline = "middle"; const text = `For ${n || "you"}`; let s = 128; do q.font = `${s}px Shrikhand, serif`; while (q.measureText(text).width > 960 && (s -= 4)); q.fillText(text, 512, 106); t.needsUpdate = true; } };
}

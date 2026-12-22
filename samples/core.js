import * as THREE from "three";
export { THREE };

/* ---- helpers ---- */
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

/* ---- brand mark: polygons in a 950 x 900 box, y down ---- */
export function inMark(mark, x, y) {
  return mark.some((poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = (poly[i][0] - 475) / 900, yi = (450 - poly[i][1]) / 900, xj = (poly[j][0] - 475) / 900, yj = (450 - poly[j][1]) / 900;
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  });
}

/* ---- page ---- */
const words = (s) => s.split("\n").map((l) => `<span class="ln">${l.split(" ").map((w) => `<span class="w"><i>${w}</i></span>`).join(" ")}</span>`).join(" ");
const steps = (list) => `<ol class="steps">${list.map(([t, d, spec]) => `<li class="step"><h3>${t}</h3><p>${d}</p>${spec ? `<p class="spec">${spec}</p>` : ""}</li>`).join("")}</ol>`;

function build({ brand, mark, nav, cta, copy: c, services, process, tags, mail, foot }) {
  const svg = `<svg viewBox="0 0 950 900" aria-hidden="true"><path fill="currentColor" d="${mark.map((p) => "M" + p.map((q) => q.map(Math.round).join(" ")).join("L") + "Z").join("")}"/></svg>`;
  document.body.insertAdjacentHTML("afterbegin", `
  <canvas id="gl" aria-hidden="true"></canvas>
  <header class="top"><a class="brand" href="#s0">${svg}${brand}</a><nav aria-label="Main">${nav.map((t, i) => `<a href="#s${i + 1}">${t}</a>`).join("")}</nav>
    <a class="cta" href="#s5">${cta}</a></header>
  <main>
    <section id="s0" class="hero" style="--h:170"><div class="pin"><h1>${words(c.hero)}</h1><p class="lead">${c.lead}</p></div></section>
    <section id="s1" class="about" style="--h:230"><div class="pin"><h2>${words(c.about)}</h2><p class="lead">${c.aboutLead}</p></div></section>
    <section id="s2" class="services" style="--h:520"><div class="pin"><h2>${words(c.services)}</h2>${steps(services)}</div></section>
    <section id="s3" class="process" style="--h:420"><div class="pin"><h2>${words(c.process)}</h2>${steps(process)}</div></section>
    <section id="s4" class="work" style="--h:260"><div class="pin"><h2>${words(c.work)}</h2><ul class="ind">${tags.map((x) => `<li>${x}</li>`).join("")}</ul></div></section>
    <section id="s5" class="contact" style="--h:120"><div class="pin"><h2>${words(c.contact)}</h2><a class="mail" href="mailto:${mail}">${mail}</a><p class="foot">${foot}<br>${brand} is a made-up brand. <a href="/">Concept site by Veda Vyasa</a></p></div></section>
  </main>`);
}

/* ---- runtime ---- */
export function boot(opt) { build(opt); return run(opt); }
/* run the scroll stages on a page that has its own <main><section><div class="pin"> markup */
export function run(opt) {
  const S = {
    stage: 0, p: [], y: scrollY, t: 0, dt: 0.016, w: innerWidth, h: innerHeight, narrow: innerWidth < 800,
    still: matchMedia("(prefers-reduced-motion: reduce)").matches,
    mouse: new THREE.Vector2(), mouseT: new THREE.Vector2(), moved: false, canvas: document.getElementById("gl"),
  };
  const secs = [...document.querySelectorAll("main > section")];
  let box = [];
  function measure() {
    S.w = innerWidth; S.h = innerHeight; S.narrow = S.w < 800;
    box = secs.map((e) => ({ top: e.offsetTop, len: e.offsetHeight }));
    opt.resize?.(S);
  }
  addEventListener("resize", measure);
  addEventListener("pointermove", (e) => { S.mouseT.set((e.clientX / S.w) * 2 - 1, 1 - (e.clientY / S.h) * 2); S.moved = true; });
  secs.forEach((e) => e.querySelectorAll(".w i").forEach((w, i) => w.style.setProperty("--i", i)));

  let last = performance.now();
  function frame(now) { requestAnimationFrame(frame); step(now); }
  function step(now) {
    S.dt = Math.min(0.05, (now - last) / 1000); last = now; S.t += S.still ? 0 : S.dt;
    S.y = Math.abs(scrollY - S.y) < 0.2 ? scrollY : damp(S.y, scrollY, 7, S.dt);
    S.mouse.x = damp(S.mouse.x, S.mouseT.x, 5, S.dt); S.mouse.y = damp(S.mouse.y, S.mouseT.y, 5, S.dt);
    let stage = 0;
    box.forEach((b, i) => {
      const hold = b.len - S.h;
      S.p[i] = clamp((S.y - b.top) / Math.max(1, hold));
      if (i < box.length - 1 && S.y >= b.top) stage = i + clamp((S.y - b.top - hold) / S.h);
    });
    S.stage = Math.min(stage, box.length - 1);
    const at = Math.round(S.stage);
    secs.forEach((e, i) => {
      const d = Math.abs(S.stage - i);
      e.classList.toggle("on", i === at && d < 0.42);
      e.firstElementChild.style.opacity = clamp(1.25 - d * 2.6);
      e.firstElementChild.style.pointerEvents = i === at ? "auto" : "none";
      const li = e.querySelectorAll(".step");
      if (li.length) {
        const a = Math.min(li.length - 1, Math.floor(S.p[i] * li.length));
        if (e._a !== a) { e._a = a; li.forEach((x, k) => { x.classList.toggle("is", k === a); x.classList.toggle("was", k < a); }); }
      }
    });
    opt.frame(S);
  }
  measure();
  document.fonts?.ready.then(measure);
  requestAnimationFrame(frame);
  return S;
}

/* interpolate an array of numeric arrays by a float index */
export function at(list, f, ease = smooth) {
  const i = Math.min(list.length - 1, Math.floor(f)), j = Math.min(list.length - 1, i + 1), k = ease(f - i);
  return list[i].map((v, n) => lerp(v, list[j][n], k));
}
export function atColor(list, f, out) {
  const i = Math.min(list.length - 1, Math.floor(f)), j = Math.min(list.length - 1, i + 1);
  return out.copy(list[i]).lerp(list[j], smooth(f - i));
}
export function makeRenderer(canvas, opts = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", ...opts });
  r.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 800 ? 1.5 : 1.75));
  return r;
}
export const loadImage = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

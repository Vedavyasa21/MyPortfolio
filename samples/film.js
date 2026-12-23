/* Ties a video to the scroll. Markup:
   <div class="film" data-film="/samples/x/film" style="--h:480"><div class="frame"> <div class="cap" data-at="0 .3">…</div> … </div></div>
   Files next to each other: film.mp4, film.jpg and, for phones held upright, film-tall.mp4, film-tall.jpg */
const clamp = (v) => Math.min(1, Math.max(0, v)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, tall = matchMedia("(max-aspect-ratio: 4/5)"), root = document.documentElement;

const films = [...document.querySelectorAll("[data-film]")].map((el) => {
  const frame = el.querySelector(".frame"), base = el.dataset.film;
  frame.insertAdjacentHTML("afterbegin", `<picture><source media="${tall.media}" srcset="${base}-tall.jpg"><img src="${base}.jpg" alt="" decoding="async"></picture><video muted playsinline preload="none" aria-hidden="true" tabindex="-1"></video>`);
  const caps = [...frame.querySelectorAll(".cap")].map((e) => [e, ...e.dataset.at.split(" ").map(Number)]);
  return { el, frame, base, caps, video: frame.querySelector("video"), p: 0, want: 0, busy: false, src: "" };
});

// The whole clip is fetched first, so any moment can be shown at once.
async function load(f) {
  const src = `${f.base}${tall.matches ? "-tall" : ""}.mp4`; if (f.src === src) return; f.src = src; f.video.classList.remove("ready");
  try {
    const r = await fetch(src); if (!r.ok) throw new Error(`${src}: ${r.status}`);
    const url = URL.createObjectURL(await r.blob()); if (f.src !== src) return URL.revokeObjectURL(url);
    if (f.video.src) URL.revokeObjectURL(f.video.src);
    f.busy = false; f.video.src = url;
    await f.video.play().catch(() => {}); f.video.pause(); // iPhones draw nothing until a video has played once
    f.busy = false; f.shown = -1;
  } catch (e) { console.warn("Film not available, showing the still picture.", e); }
}
// Reduced motion: one matching picture per caption instead of a moving film.
const moment = (f) => { const [, a, b] = f.caps.findLast(([, a]) => f.p >= a - 0.02) ?? f.caps[0]; return b >= 1 ? 1 : (a + b) / 2; };
// Ask for the next moment only when the last one is on screen; otherwise fast scrolling freezes the picture.
function seek(f) {
  const v = f.video; if (f.busy || v.readyState < 1 || !v.duration) return;
  const t = (still ? moment(f) : f.p) * (v.duration - 0.05); if (Math.abs(t - (f.shown ?? -1)) < 0.012) return;
  f.busy = true; f.shown = t; v.currentTime = t;
}
for (const f of films) f.video.addEventListener("seeked", () => { f.busy = false; f.video.classList.add("ready"); });
tall.addEventListener("change", () => films.forEach((f) => f.src && load(f)));

// Places are measured only when the page changes size, so scrolling never waits for a layout.
function measure() { for (const f of films) { const r = f.el.getBoundingClientRect(); f.top = r.top + scrollY; f.len = r.height; } }
addEventListener("resize", measure); addEventListener("load", measure); document.fonts?.ready.then(measure); new ResizeObserver(measure).observe(document.body); measure();
let last = performance.now();
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; let over = false, covered = false; const H = innerHeight, Y = scrollY;
  for (const f of films) {
    const r = { top: f.top - Y, bottom: f.top + f.len - Y, height: f.len }; if (r.top > H * 3 || r.bottom < -H * 2) continue;
    load(f);
    const want = clamp(-r.top / Math.max(1, r.height - H)); f.p = still || Math.abs(want - f.p) < 0.0004 ? want : f.p + (want - f.p) * (1 - Math.exp(-14 * dt)); seek(f);
    const e = ease(1 - r.top / H), inset = still ? 0 : (1 - e) * 9; if (f.inset !== inset) { f.inset = inset; f.frame.style.clipPath = inset > 0.02 ? `inset(${inset}% round ${inset * 4}px)` : "none"; }
    f.caps.forEach((q) => { const [c, a, b] = q, o = Math.min(a <= 0 ? 1 : ease((f.p - a) / 0.05), b >= 1 ? 1 : ease((b - f.p) / 0.05)); if (q.o === o) return; q.o = o; c.style.opacity = o; c.style.visibility = o ? "visible" : "hidden"; if (!still) c.style.transform = `translateY(${((a > 0 && f.p < (a + b) / 2) ? 1 : -1) * (1 - o) * 28}px)`; });
    if (r.top < 40 && r.bottom > 40) over = true;
    if (r.top <= 0 && r.bottom >= H) covered = true;
  }
  if (root.hasAttribute("data-over-film") !== over) root.toggleAttribute("data-over-film", over); if (root.hasAttribute("data-covered") !== covered) root.toggleAttribute("data-covered", covered); // pages skip their 3D scene while it is hidden
}
if (films.length) requestAnimationFrame(tick);

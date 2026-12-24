import { light } from "./light.js";
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const root = document.documentElement, anim = root.classList.contains("anim"), mod = (a, n) => ((a % n) + n) % n;
gsap.registerPlugin(ScrollTrigger, SplitText); ScrollTrigger.config({ ignoreMobileResize: true });
const lenis = anim ? new Lenis({ lerp: .1, anchors: { offset: 0 } }) : null; window.lenis = lenis;
if (lenis) { lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }

/* ---------- the light: one smooth glow in the logo's pink, drifting slowly ---------- */
const lamps = $$(".light").map((c) => { let l = null; try { l = light(c); } catch (e) { console.warn("No light:", e.message); } if (!l) c.remove(); return l; });
const [heroLamp, talkLamp] = lamps;
if (anim) { gsap.ticker.add((t) => lamps.forEach((l) => l?.draw(t))); addEventListener("pointermove", (e) => lamps.forEach((l) => l?.look(e.clientX / innerWidth, 1 - e.clientY / innerHeight)), { passive: true }); }
else lamps.forEach((l) => { if (l) { l.s.p = 1; l.draw(3, true); } });

/* ---------- moving words: they drift, and lean into the scroll ---------- */
const bands = $$(".mq").map((el) => ({ el, w: 0, x: 0, dir: el.closest(".hero") ? -1 : 1, seen: false })), wide = () => bands.forEach((b) => { b.w = b.el.firstElementChild.offsetWidth; }); wide(); addEventListener("resize", wide);
if (anim) { const io = new IntersectionObserver((es) => es.forEach((e) => { bands.find((b) => b.el === e.target).seen = e.isIntersecting; })); bands.forEach((b) => io.observe(b.el));
  gsap.ticker.add((t, dt) => bands.forEach((b) => { if (!b.seen || !b.w) return; b.x += b.dir * dt * (.05 + Math.min(.5, Math.abs(lenis.velocity) * .012)); b.el.style.transform = `translate3d(${-mod(-b.x, b.w)}px,0,0)`; })); }

/* ---------- first screen ---------- */
const fonts = Promise.race([Promise.all([document.fonts.load("300 40px Switzer"), document.fonts.load("40px Italiana")]), new Promise((r) => setTimeout(r, 2500))]);
if (anim) { gsap.set("h1,.sub,.hero .mq", { opacity: 0 });
  fonts.then(() => { wide(); window.__t0 = performance.now(); gsap.set("h1", { opacity: 1 }); const w = SplitText.create("h1>span", { type: "words", mask: "words", wordsClass: "ln" }).words;
    const tl = gsap.timeline({ onComplete: () => { window.__ready = true; talkLamp?.draw(0, true); /* warm up now, so it does not stutter later */ } }); if (heroLamp) tl.to(heroLamp.s, { p: 1, duration: 2.6, ease: "power2.inOut" }, 0);
    tl.from(w, { yPercent: 135, duration: 1.2, stagger: .08, ease: "expo.out" }, .45).to(".hero .mq", { opacity: 1, duration: 1.2 }, 1.1).to(".sub", { opacity: 1, duration: .9 }, 1.3); });
} else window.__ready = true;
/* the page slides over the first screen, which sinks back a little */
if (anim) gsap.fromTo(".hero .box", { scale: 1, transformOrigin: "50% 0" }, { scale: () => innerWidth < 700 ? 1 : .95 /* on phones it fills the screen: shrinking it would show white lines at the sides */, ease: "none", scrollTrigger: { invalidateOnRefresh: true, trigger: ".hero", start: "top top", end: "bottom top", scrub: true, onUpdate: (s) => { if (heroLamp) heroLamp.s.lift = s.progress * .4; }, onLeave: () => { $(".hero").style.visibility = "hidden"; if (heroLamp) heroLamp.s.off = true; }, onEnterBack: () => { $(".hero").style.visibility = ""; if (heroLamp) heroLamp.s.off = false; } } });

/* ---------- menu ---------- */
const menu = $(".menu"), burger = $(".burger");
const toggle = (on) => { menu.classList.toggle("open", on); burger.setAttribute("aria-expanded", on); burger.textContent = on ? "Close" : "Menu"; $(".top").classList.toggle("menuon", on); on ? lenis?.stop() : lenis?.start(); };
burger.addEventListener("click", () => toggle(!menu.classList.contains("open"))); menu.addEventListener("click", (e) => e.target.closest("a") && toggle(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("open")) { toggle(false); burger.focus(); } }); matchMedia("(min-width:900px)").addEventListener("change", () => toggle(false));

/* ---------- the bar: white pill on the part you are in; hides on the way down, returns on the way up ---------- */
const bar = $(".top"), sheet = $(".page"), mark = $(".logo"), tabs = $$(".top nav a"), parts = tabs.map((a) => a.hash === "#top" ? null : $(a.hash)); let y0 = 0, turn = 0, down = true;
const where = () => {
  const y = scrollY, edge = sheet.getBoundingClientRect().top, lt = mark.offsetTop, past = edge <= 0; bar.classList.toggle("past", past); bar.classList.toggle("lit", edge < lt + mark.offsetHeight / 2);
  bar.style.setProperty("--e", Math.max(0, Math.min(99, edge - lt)) + "px"); // the logo turns dark exactly where the white page covers it
  if (y !== y0 && y > y0 !== down) { down = y > y0; turn = y0; } // measured from where you turned around, so slow scrolling counts too
  if (!past) bar.classList.remove("away"); else if (Math.abs(y - turn) > 8) bar.classList.toggle("away", down); y0 = y;
  let n = 0; parts.forEach((p, i) => { if (p && p.getBoundingClientRect().top < innerHeight * .45) n = i; }); // the links are in page order
  tabs.forEach((a, i) => { a.classList.toggle("on", i === n); i === n ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); });
};
addEventListener("scroll", where, { passive: true }); addEventListener("resize", where); where();

/* ---------- pictures: one more try if the connection drops ---------- */
$$("main img").forEach((i) => i.addEventListener("error", () => setTimeout(() => { i.src += "?again"; }, 700), { once: true }));

/* ---------- services: one picture, always on the row you are reading or pointing at ---------- */
const serv = $(".serv"), slist = $(".serv ol"), peek = $(".peek"), rows = $$(".serv ol>li");
if (anim) {
  let pics = null, cur = -1, over = -1; const o = { duration: .9, ease: "expo.out" }, y = gsap.quickTo(peek, "y", o), tilt = gsap.quickTo(peek, "rotation", o); gsap.set(peek, { yPercent: -50 });
  const make = () => { pics = rows.map((r) => { const i = new Image(); i.decoding = "async"; i.src = $("img", r).getAttribute("src").replace("/v-", "/k-"); i.alt = ""; peek.append(i); i.decode().catch(() => {}); return i; }); };
  const put = (n) => { if (n === cur) return; const mid = n < 0 ? 0 : rows[n].getBoundingClientRect().top - serv.getBoundingClientRect().top + rows[n].offsetHeight / 2, t = n % 2 ? 3 : -3;
    if (n >= 0) { if (cur < 0) { y(mid, mid); tilt(t, t); } else { y(mid); tilt(t); } }
    pics.forEach((p, k) => { p.classList.toggle("was", k === cur); p.classList.toggle("on", k === n); }); peek.classList.toggle("off", n < 0); rows.forEach((r, k) => r.classList.toggle("at", k === n)); cur = n; };
  const pick = () => { if (innerWidth < 900) return; const b = slist.getBoundingClientRect(); if (!pics && b.top < innerHeight * 2) make(); if (!pics) return;
    if (b.top > innerHeight * .74 || b.bottom < innerHeight * .24) return put(-1); if (over >= 0) return put(over);
    let best = 0, far = 1e9; rows.forEach((r, k) => { const c = r.getBoundingClientRect(), d = Math.abs(c.top + c.height / 2 - innerHeight * .5); if (d < far) { far = d; best = k; } }); put(best); };
  rows.forEach((r, k) => r.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") { over = k; pick(); } })); slist.addEventListener("pointerleave", () => { over = -1; pick(); });
  addEventListener("scroll", pick, { passive: true }); addEventListener("resize", () => { cur = -1; pick(); }); pick();
}

/* ---------- work: one brand open at a time ---------- */
const pans = $$(".pan"); pans.forEach((p, i) => p.style.setProperty("--i", i));
const open = (n) => pans.forEach((p, i) => { p.classList.toggle("on", i === n); p.classList.toggle("after", i > n); $("button", p).setAttribute("aria-expanded", i === n); const im = $(".in img", p); if (i === n || Math.abs(i - n) === 1) im.loading = "eager"; }); open(0);
pans.forEach((p, i) => $("button", p).addEventListener("click", () => open(i)));

/* ---------- viewer ---------- */
const view = $(".view"), pics = $$("[data-open]"); let at = 0;
const show = (i) => { at = mod(i, pics.length); const c = $("img", pics[at]), im = new Image(); im.src = c.src; im.alt = c.alt; $(".pic", view).replaceChildren(im); $(".vb b", view).textContent = pics[at].dataset.b; $(".vb span", view).textContent = pics[at].dataset.t; };
pics.forEach((b, i) => b.addEventListener("click", () => { show(i); view.showModal(); lenis?.stop(); }));
$$("[data-step]", view).forEach((b) => b.addEventListener("click", () => show(at + +b.dataset.step))); $(".shut", view).addEventListener("click", () => view.close()); view.addEventListener("close", () => lenis?.start());
view.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") show(at + 1); if (e.key === "ArrowLeft") show(at - 1); });

/* ---------- form ---------- */
const form = $("form"), val = (n) => $(`[data-f=${n}]`, form).value.trim();
form.addEventListener("submit", (e) => { e.preventDefault(); const need = $$(":checked", form).map((c) => c.value); const t = [`Hello Ondelle, I'm ${val("name")} from ${val("brand")}.`, need.length && `We would like: ${need.join(", ")}.`, val("note")].filter(Boolean).join("\n\n"); location.href = `${form.getAttribute("action")}?subject=${encodeURIComponent(val("brand"))}&body=${encodeURIComponent(t)}`; });

/* ---------- motion on the way down ---------- */
if (anim) fonts.then(() => {
  const words = SplitText.create(".fill", { type: "words" }).words; gsap.fromTo(words, { opacity: .16 }, { opacity: 1, ease: "none", stagger: .1, duration: .35, scrollTrigger: { trigger: ".fill", start: "top 82%", end: "bottom 48%", scrub: true } });
  $$("h2").forEach((el) => gsap.from(SplitText.create($$("span", el), { type: "words", mask: "words", wordsClass: "ln" }).words, { yPercent: 135, duration: 1.1, ease: "expo.out", stagger: .05, scrollTrigger: { trigger: el, start: "top 86%", once: true } }));
  gsap.fromTo(".work .box", { clipPath: "inset(0 7% 0 7% round 1.9rem)" }, { clipPath: "inset(0 0% 0 0% round 1.9rem)", ease: "none", scrollTrigger: { trigger: ".work .box", start: "top 95%", end: "top 30%", scrub: true } });
  gsap.fromTo(".bloom", { scale: 1.16 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ".work .box", start: "top bottom", end: "top top", scrub: true } });
  if (talkLamp) gsap.to(talkLamp.s, { p: 1, duration: 2.4, ease: "power2.inOut", scrollTrigger: { trigger: ".talk", start: "top 60%", once: true } });
  $(".ind ul").classList.add("wait"); $$(".ind li").forEach((l, k) => { l.style.transitionDelay = (k % 3) * .12 + "s"; ScrollTrigger.create({ trigger: l, start: "top 90%", once: true, onEnter: () => l.classList.add("on") }); });
  $$(".proc li").forEach((l) => ScrollTrigger.create({ trigger: l, start: "top 68%", onEnter: () => l.classList.add("on"), onLeaveBack: () => l.classList.remove("on") }));
  ScrollTrigger.refresh();
});

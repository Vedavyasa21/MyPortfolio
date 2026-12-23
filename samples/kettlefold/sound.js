// Sound is off until the reader asks for it: one background for each page, a rustle when a page turns, and the pour.
const DIR = "/samples/kettlefold/sound/", LOOPS = ["birds", "river", "rain", "night", "pour"], SHEETS = ["page_1", "page_2", "page_3"];
const LEVEL = { birds: 4, river: .7, rain: 1.7, night: 2.3, pour: .42 }, PAGE = { page_1: .5, page_2: .32, page_3: .63 }; // evens out how loud the files are
let ctx = null, on = false, bed = {}, sheet = [], turned = null, n = 0;

/* blend the end of a recording into its start, so it repeats without a gap or a click */
function seamless(b) {
  const f = b.sampleRate, skip = Math.round(f * .08), x = Math.round(f * Math.min(1.5, b.duration * .3)), len = b.length - skip * 2 - x, o = ctx.createBuffer(b.numberOfChannels, len, f);
  for (let c = 0; c < b.numberOfChannels; c++) { const s = b.getChannelData(c), d = o.getChannelData(c); for (let i = 0; i < len; i++) { const k = i / x; d[i] = i < x ? s[skip + i] * Math.sin(k * Math.PI / 2) + s[skip + len + i] * Math.cos(k * Math.PI / 2) : s[skip + i]; } }
  return o;
}
async function load() {
  ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); // iPhones allow this only straight after the tap
  const get = async (name) => { const r = await fetch(`${DIR}${name}.mp3`); if (!r.ok) throw new Error(`${name}: ${r.status}`); return ctx.decodeAudioData(await r.arrayBuffer()); };
  const [a, b] = await Promise.all([Promise.all(LOOPS.map(get)), Promise.all(SHEETS.map(get))]);
  a.forEach((buf, i) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = seamless(buf); s.loop = true; g.gain.value = 0; s.connect(g).connect(ctx.destination); s.start(); bed[LOOPS[i]] = g.gain; }); sheet = b;
}
export function soundButton(btn) {
  const say = (t) => { btn.textContent = t; };
  btn.addEventListener("click", async () => {
    if (on) { on = false; say("Turn sound on"); for (const k in bed) bed[k].setTargetAtTime(0, ctx.currentTime, .12); return; }
    on = true; say("Turn sound off"); try { if (!ctx) await load(); await ctx.resume(); } catch (e) { console.warn("Sound could not be loaded.", e); on = false; ctx = null; say("Turn sound on"); }
  });
  document.addEventListener("visibilitychange", () => ctx?.[document.hidden ? "suspend" : "resume"]());
}
/* s: page position, rain and flow: 0-1, how hard it rains and whether tea is running */
export function sound(s, rain, flow) {
  const at = Math.floor(s + .72), moved = turned !== null && at !== turned; turned = at; if (!on || !sheet.length) return;
  const near = (i) => Math.max(0, 1 - Math.abs(s - i) * 1.5), now = ctx.currentTime, set = (k, v) => bed[k].setTargetAtTime(v * LEVEL[k], now, .18);
  set("birds", Math.max(near(0) * .55, near(1), near(5) * .3, near(6) * .4)); set("river", near(2)); set("rain", near(3) * rain); set("night", near(4)); set("pour", near(5) * flow);
  if (moved) { const i = n++ % 3, b = ctx.createBufferSource(), g = ctx.createGain(); b.buffer = sheet[i]; g.gain.value = PAGE[SHEETS[i]]; b.connect(g).connect(ctx.destination); b.start(); }
}

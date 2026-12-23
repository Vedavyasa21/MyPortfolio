// Everything between the hero and the globe. Facts come from content.js, drawings from window.ART.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const $ = (id) => document.getElementById(id), C = window.CONTENT, { svg, covers, order } = window.ART;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, span = (p, a, b) => clamp((p - a) / (b - a));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, li = (a) => a.map((x) => `<li>${x}</li>`).join('');
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1; });
// progress through a tall section whose child is pinned, and whether it is on screen
const pinned = (el) => { const r = el.getBoundingClientRect(); return { p: clamp(-r.top / Math.max(1, r.height - innerHeight)), top: r.top, on: r.top < innerHeight && r.bottom > 0 }; };
const drawers = [];

document.querySelectorAll('.sec-t').forEach((h) => {
  h.setAttribute('aria-label', h.textContent); h.innerHTML = [...h.textContent].map((c, i) => `<span class="ch" aria-hidden="true"><i style="--i:${i}">${c}</i></span>`).join('');
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { h.classList.add('in'); o.disconnect(); } }, { threshold: .4 }).observe(h);
});

/* ---- portrait: printed in blue dots, then the photo grows out of them. The cursor turns it back into dots ---- */
{
  const img = $('portrait'), pic = img.parentNode;
  new THREE.TextureLoader().load(img.src, (map) => {
    const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
    const r = new THREE.WebGLRenderer({ canvas, antialias: false }); r.setPixelRatio(Math.min(devicePixelRatio, 2));
    map.colorSpace = THREE.NoColorSpace; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter;
    const U = { map: { value: map }, k: { value: 0 }, m: { value: new THREE.Vector2(.5, .5) }, hov: { value: 0 }, asp: { value: 1 }, ia: { value: map.image.width / map.image.height } };
    const scene = new THREE.Scene(), cam = new THREE.Camera();
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D map;uniform float k,hov,asp,ia;uniform vec2 m;varying vec2 v;
        vec2 fit(vec2 u){return asp>ia?vec2(u.x,1.-(1.-u.y)*ia/asp):vec2((u.x-.5)*asp/ia+.5,u.y);}
        void main(){vec2 g=vec2(52.,52./asp),q=v*g,c=(floor(q)+.5)/g;vec3 a=texture2D(map,fit(c),2.).rgb;float l=dot(a,vec3(.3,.59,.11));
        float d=length((c-m)*vec2(1.,1./asp)),lens=hov*(1.-smoothstep(.13,.27,d));
        float w=clamp(smoothstep(0.,1.,k*2.1-(1.-c.y)*1.1)-lens,0.,1.),rad=mix(sqrt(1.-l*.93)*.6,.8,w);
        float ins=1.-smoothstep(rad-.07,rad+.07,length(fract(q)-.5));
        vec3 ink=mix(vec3(.168,.231,1.),texture2D(map,fit(v)).rgb,smoothstep(.25,.9,w));
        gl_FragColor=vec4(mix(vec3(.93,.94,.965),ink,ins),1.);}` })));
    pic.append(canvas);
    const size = () => { r.setSize(pic.clientWidth, pic.clientHeight, false); U.asp.value = pic.clientWidth / pic.clientHeight; }; new ResizeObserver(size).observe(pic); size();
    let over = 0; pic.addEventListener('pointermove', (e) => { const b = pic.getBoundingClientRect(); U.m.value.set((e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height); over = 1; }); pic.addEventListener('pointerleave', () => over = 0);
    drawers.push(() => { const b = pic.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) return;
      U.k.value = still ? 1 : span(innerHeight * .8 - b.top, 0, innerHeight * .75); U.hov.value += (over - U.hov.value) * .12; r.render(scene, cam); });
    r.render(scene, cam); // prepared at load, so scrolling to it does not stall
  });
}

/* ---- Scout: one example task, played by the scroll ---- */
{
  const sec = $('scout'), ASK = 'Find my lab notes, summarise them and save a PDF.';
  const STEPS = [['Plan', 'Turns the request into concrete steps.'], ['Act', 'Drives apps, the browser and the screen.'], ['Verify', 'Checks that every step really worked, and tries again if it did not.'], ['Remember', 'Keeps useful facts in SQLite memory, with optional vector search.']];
  $('steps').innerHTML = STEPS.map(([a, b]) => `<li><b>${a}</b><p><span>${b}</span></p></li>`).join('');
  const file = '<svg viewBox="0 0 38 44"><path d="M5 2h19l9 9v31H5zM24 2v9h9M11 21h16M11 28h16M11 35h9"/></svg>', tick = (t) => `<li><i class="tk"></i>${t}</li>`;
  $('scWorld').innerHTML = `<div class="win w-bot ill">${svg('scout')}</div><div class="win w-ask"><span id="ask"></span></div>
    <div class="win w-plan"><h4>Plan</h4><ul>${['Open Documents', 'Read the lab notes', 'Write a summary', 'Save it as a PDF'].map(tick).join('')}</ul></div>
    <div class="win w-files"><h4>Documents</h4><div class="g">${['timetable', 'lab-notes', 'uart-test', 'project', 'exam-prep', 'readme'].map((f) => `<div>${file}${f}</div>`).join('')}</div></div>
    <div class="win w-doc"><h4>Lab notes summary</h4><div class="pg"><b>Summary</b>${[94, 88, 96, 60, 92, 97, 84, 90, 45].map((w) => `<i style="--w:${w}%"></i>`).join('')}</div><div class="scan"></div></div>
    <div class="win w-check"><h4>Checks</h4><ul>${tick('Summary matches the notes')}${tick('PDF was saved')}${tick('PDF opens')}</ul></div>
    <div class="win w-mem"><h4>Memory</h4><p>Lab notes are in Documents. Summaries get saved as PDFs.</p></div>
    <div class="win w-cur"><svg viewBox="0 0 24 24"><path d="M4 2v17l4.600-4.400 3 6.900 3-1.300-3-6.700h6.400z" fill="#fff" stroke="#0f1014" stroke-width="1.300" stroke-linejoin="round"/></svg></div>`;
  const q = (s) => $('scWorld').querySelector(s), all = (s) => [...$('scWorld').querySelectorAll(s)];
  // [progress, x, y, z, turn, scale, opacity]
  const KEYS = {
    '.w-bot': [[0, 300, 170, 60, 0, 1.900, 1], [.05, 300, 170, 60, 0, 1.900, 1], [.12, -14, 12, 0, 0, .8, 1], [.82, -14, 12, 0, 0, .8, 1], [.93, 290, 60, 60, 0, 1.500, 1]],
    '.w-ask': [[.03, 130, 120, -300, 0, .9, 0], [.09, 130, 24, 0, 0, 1, 1], [.8, 130, 24, 0, 0, 1, 1], [.88, 130, -60, -260, 0, .9, 0]],
    '.w-plan': [[.17, -60, 250, -260, 40, .9, 0], [.23, 0, 150, 30, 10, 1, 1], [.8, 0, 150, 30, 10, 1, 1], [.9, 230, 330, -200, 0, .5, 0]],
    '.w-files': [[.29, 420, 240, -400, -40, .9, 0], [.35, 340, 140, 0, -8, 1, 1], [.45, 340, 140, 0, -8, 1, 1], [.51, 385, 104, -170, -12, 1, .6], [.8, 385, 104, -170, -12, 1, .6], [.89, 230, 330, -300, 0, .5, 0]],
    '.w-doc': [[.44, 380, 330, -200, -30, .7, 0], [.51, 360, 190, 80, -10, 1, 1], [.8, 360, 190, 80, -10, 1, 1], [.91, 230, 330, -100, 0, .45, 0]],
    '.w-check': [[.61, 60, 520, 0, 30, .9, 0], [.67, 90, 410, 150, 8, 1, 1], [.82, 90, 410, 150, 8, 1, 1], [.91, 230, 380, -60, 0, .5, 0]],
    '.w-mem': [[.86, 150, 420, -300, 0, .6, 0], [.94, 150, 290, 60, 0, 1, 1]],
    '.w-cur': [[.3, 620, 560, 170, 0, 1, 0], [.34, 600, 480, 170, 0, 1, 1], [.4, 535, 245, 170, 0, 1, 1], [.45, 535, 245, 170, 0, 1, 1], [.52, 620, 330, 170, 0, 1, 1], [.6, 600, 500, 170, 0, 1, 1], [.66, 330, 480, 190, 0, 1, 1], [.8, 330, 520, 190, 0, 1, 1], [.84, 330, 560, 190, 0, 1, 0]],
  };
  // on a phone the view moves in on the window that matters: [progress, x, y, zoom]
  const VIEW = [[.17, 380, 300, 1], [.22, 190, 215, 1.6], [.28, 190, 215, 1.6], [.35, 520, 235, 1.65], [.51, 520, 345, 1.45], [.6, 520, 345, 1.45], [.67, 262, 470, 1.75], [.82, 262, 470, 1.75], [.92, 380, 270, 1.35]];
  const parts = Object.entries(KEYS).map(([s, k]) => [q(s), k]), items = [...$('steps').children], eyes = q('.w-bot .blink'), plan = all('.w-plan li'), checks = all('.w-check li'), lines = all('.w-doc .pg i'), pick = q('.w-files .g div:nth-child(2)'), ask = $('ask'), stage = $('scWorld').parentNode, world = $('scWorld'), pin = sec.firstElementChild;
  const pose = (k, p) => { let i = 0; while (i < k.length - 1 && p > k[i + 1][0]) i++; const a = k[i], b = k[Math.min(i + 1, k.length - 1)], t = ease(span(p, a[0], b[0] + 1e-6)); return a.map((v, n) => lerp(v, b[n], t)); };
  let sp = 0, typed = -1;
  drawers.push((dt) => {
    const s = pinned(sec); if (!s.on) return; sp = still ? s.p : lerp(sp, s.p, 1 - Math.exp(-9 * dt)); if (Math.abs(sp - s.p) > .3) sp = s.p;
    // the dark screen opens up from a card
    const o = 1 - ease(span(innerHeight - s.top, innerHeight * .1, innerHeight * .95)); pin.style.clipPath = `inset(${o * 9}% ${o * 14}% 0 round ${o * 44}px)`;
    const k = Math.min(stage.clientWidth / 760, stage.clientHeight / 620); const [, vx, vy, vz] = innerWidth <= 900 ? pose(VIEW, sp) : [0, 380, 310, 1]; world.style.transform = `scale(${k * vz}) translate(${380 - vx}px,${310 - vy}px) rotateX(${4 - mouse.y * 4}deg) rotateY(${-9 + sp * 12 + mouse.x * 6}deg)`;
    parts.forEach(([e, keys]) => { const [, x, y, z, ry, sc, op] = pose(keys, sp); e.style.transform = `translate3d(${x}px,${y}px,${z}px) rotateY(${ry}deg) scale(${sc})`; e.style.opacity = op; e.style.visibility = op < .01 ? 'hidden' : ''; });
    const n = Math.round(span(sp, .08, .17) * ASK.length); if (n !== typed) { typed = n; ask.innerHTML = ASK.slice(0, n) + (n < ASK.length ? '<u></u>' : ''); }
    const c = pose(KEYS['.w-cur'], sp); eyes.style.translate = `${clamp((c[1] - 100) / 90, -4, 5) * c[6]}px ${clamp((c[2] - 60) / 100, -3, 4) * c[6]}px`;
    q('.w-cur').style.setProperty('--c', span(sp, .405, .44)); pick.classList.toggle('pick', sp > .41);
    lines.forEach((l, i) => l.style.transform = `scaleX(${ease(span(sp, .5 + i * .009, .54 + i * .009))})`);
    const sc = q('.scan'), sv = span(sp, .62, .72); sc.style.opacity = sv > 0 && sv < 1 ? 1 : 0; sc.style.transform = `translateY(${sv * 300}px)`;
    plan.forEach((l, i) => { l.style.opacity = span(sp, .2 + i * .014, .225 + i * .014); l.classList.toggle('ok', sp > [.4, .47, .7, .775][i]); });
    // the PDF check fails first, then passes: Scout does not claim success without looking
    checks.forEach((l, i) => l.classList.toggle('ok', sp > [.7, .765, .785][i])); checks[1].classList.toggle('bad', sp > .715 && sp <= .765); checks[1].lastChild.textContent = sp > .715 && sp <= .765 ? 'PDF missing, trying again' : 'PDF was saved';
    const at = [.03, .27, .6, .84, 1]; items.forEach((e, i) => { e.style.setProperty('--k', span(sp, at[i], at[i + 1])); e.classList.toggle('on', sp >= at[i] && (sp < at[i + 1] || i === 3) || (i === 0 && sp < .03)); });
  });
}

/* ---- projects: eight cards on a wheel ---- */
{
  const sec = $('work'), ring = $('ring'), nav = $('wkNav'), N = order.length, list = order.map((id) => C.projects.find((p) => p.id === id));
  ring.innerHTML = list.map((p, i) => `<article class="pc" style="--c1:${covers[i][0]};--c2:${covers[i][1]};--c3:${covers[i][2]}"><div class="art ill">${svg(p.id)}</div><div class="tx"><span class="st">${p.status}</span><h3>${p.title}</h3><p class="sum">${p.summary}</p><ul>${li(p.points)}</ul>${p.points.length ? '<button class="btn2" type="button" aria-expanded="false">Details</button>' : ''}<p class="tech">${p.tech.join(', ')}</p></div></article>`).join('');
  nav.innerHTML = list.map((p) => `<button type="button" aria-label="${p.title}">${p.title}</button>`).join('');
  const cards = [...ring.children], tabs = [...nav.children]; let R = 0, f = 0;
  ring.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { const m = b.closest('.pc').classList.toggle('more'); b.setAttribute('aria-expanded', m); b.textContent = m ? 'Back' : 'Details'; } });
  tabs.forEach((b, i) => b.addEventListener('click', () => { const y = sec.offsetTop + (sec.offsetHeight - innerHeight) * (i + .5) / N; window.LENIS ? window.LENIS.scrollTo(y, { duration: 1.4 }) : scrollTo(0, y); }));
  const size = () => { const b = ring.parentNode, w = innerWidth <= 900 ? innerWidth * .86 : Math.min(1080, innerWidth * .72), h = Math.min(innerWidth <= 900 ? 620 : 590, b.clientHeight * .95); R = w / 2 / Math.tan(Math.PI / N) * 1.07; ring.style.setProperty('--cw', w + 'px'); ring.style.setProperty('--ch', h + 'px'); cards.forEach((c, i) => c.style.transform = `rotateY(${i * 360 / N}deg) translateZ(${R}px)`); };
  new ResizeObserver(size).observe(ring.parentNode); size();
  drawers.push((dt) => {
    const s = pinned(sec); if (!s.on) return; const raw = clamp(s.p * N - .5, 0, N - 1), i = Math.floor(raw), want = i + ease((raw - i - .22) / .56); // rest on each card, turn in between
    f = still || Math.abs(want - f) > 2 ? want : lerp(f, want, 1 - Math.exp(-10 * dt)); const move = Math.abs(f - Math.round(f)) * 2;
    ring.style.transform = `translateZ(${-R - move * 160}px) rotateX(${mouse.y * -2.5}deg) rotateY(${-f * 360 / N + mouse.x * 3}deg)`;
    const near = Math.round(f); cards.forEach((c, k) => { const d = Math.abs(f - k); c.style.visibility = d < 1.9 ? '' : 'hidden'; c.style.opacity = clamp(1.95 - d); c.inert = k !== near; }); tabs.forEach((b, k) => b.classList.toggle('on', k === near));
  });
}

/* ---- research: a toy 8 x 8 on-chip network. Click a router to block it ---- */
const ROUTE = { G: 8 };
{
  const G = ROUTE.G, id = (x, y) => y * G + x, nodes = Array.from({ length: G * G }, (_, i) => ({ x: i % G, y: Math.floor(i / G), q: [], cool: 0, jam: false, h: 0 })), start = id(3, 3); nodes[start].jam = true;
  const near = (i) => { const { x, y } = nodes[i], o = []; if (x) o.push(i - 1); if (x < G - 1) o.push(i + 1); if (y) o.push(i - G); if (y < G - 1) o.push(i + G); return o; };
  const fixed = (at, to) => { const a = nodes[at], b = nodes[to]; return a.x !== b.x ? at + Math.sign(b.x - a.x) : at + G * Math.sign(b.y - a.y); };
  function around(at, to) { // cheapest way to the target when waiting packets and blocked routers cost extra
    const dist = Array(G * G).fill(Infinity), done = []; dist[to] = 0;
    for (;;) { let u = -1; dist.forEach((d, i) => { if (!done[i] && d < Infinity && (u < 0 || d < dist[u])) u = i; }); if (u < 0 || u === at) break; done[u] = true; const cost = 1 + (u === to ? 0 : nodes[u].q.length * .7 + (nodes[u].jam ? 30 : 0)); near(u).forEach((v) => { dist[v] = Math.min(dist[v], dist[u] + cost); }); }
    return near(at).reduce((best, v) => { const c = dist[v] + (v === to ? 0 : nodes[v].q.length * .7 + (nodes[v].jam ? 30 : 0)); return c < best[1] ? [v, c] : best; }, [fixed(at, to), Infinity])[0];
  }
  Object.assign(ROUTE, { nodes, id, fixed, around });
  let packs = [], smart = false, chosen = false, spawn = 0, trips = []; const RND = (n) => Math.floor(Math.random() * n);
  function step(dt) {
    spawn += dt * 9; while (spawn > 1) { spawn--; let a, b; if (Math.random() < .38 && nodes[start].q.length < 13) { a = id(0, 3); b = id(4 + RND(4), RND(G)); } else { a = RND(64); b = RND(64); } if (a !== b && packs.length < 130) { const p = { at: a, to: b, next: -1, t: 0, age: 0 }; packs.push(p); nodes[a].q.push(p); } }
    nodes.forEach((n, i) => { n.cool -= dt; if (n.q.length && n.cool <= 0) { const p = n.q.shift(); p.next = (smart ? around : fixed)(i, p.to); p.t = 0; n.cool = n.jam ? .4 : .07; } });
    packs = packs.filter((p) => { p.age += dt; if (p.next < 0) return true; p.t += dt / .3; if (p.t < 1) return true; p.at = p.next; p.next = -1; if (p.at === p.to) { trips.push(p.age); if (trips.length > 30) trips.shift(); return false; } nodes[p.at].q.push(p); return true; });
  }
  const roll = (s) => { for (let i = 0; i < s * 60; i++) step(1 / 60); };

  const canvas = $('noc'), pin = canvas.parentNode, box = canvas.closest('.nc'), r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 80), sun = new THREE.DirectionalLight('#fff', 2.1); sun.position.set(-5, 11, 4); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); sun.shadow.normalBias = .03; sun.shadow.radius = 4;
  scene.add(sun, new THREE.HemisphereLight('#ffffff', '#8b96ff', 2));
  const lam = (color) => new THREE.MeshLambertMaterial({ color }), O = new THREE.Object3D(), col = new THREE.Color();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#0a1280', opacity: .4 })); floor.receiveShadow = true; scene.add(floor);
  const px = (i) => nodes[i].x - 3.5, pz = (i) => nodes[i].y - 3.5;
  const plates = new THREE.InstancedMesh(new RoundedBoxGeometry(.62, .2, .62, 4, .07), lam('#fff'), 64), links = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .035, .09), lam('#6d79ff'), 112), pucks = new THREE.InstancedMesh(new THREE.CylinderGeometry(.17, .17, .1, 24), lam('#fff'), 420), tails = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .05, .1), new THREE.MeshBasicMaterial({ color: '#cdd2ff' }), 160);
  [plates, links, pucks, tails].forEach((m) => { m.castShadow = m !== links && m !== tails; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }); plates.setColorAt(0, col);
  { let n = 0; nodes.forEach((_, i) => near(i).filter((j) => j > i).forEach((j) => { O.position.set((px(i) + px(j)) / 2, .03, (pz(i) + pz(j)) / 2); O.rotation.y = j - i === 1 ? 0 : Math.PI / 2; O.updateMatrix(); links.setMatrixAt(n++, O.matrix); })); O.rotation.set(0, 0, 0); }

  const btns = [...document.querySelectorAll('#ncMode button')], say = [...document.querySelectorAll('.nc-say>div')], live = $('ncLive');
  const setMode = (s) => { smart = s; btns.forEach((b, i) => { b.classList.toggle('on', !!i === s); b.setAttribute('aria-pressed', !!i === s); }); say.forEach((e, i) => { e.classList.toggle('on', !!i === s); e.setAttribute('aria-hidden', !!i !== s); }); if (still) roll(12); };
  btns.forEach((b, i) => b.addEventListener('click', () => { chosen = true; setMode(!!i); }));
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let hover = -1, downAt = [0, 0];
  const hit = (e) => { const b = canvas.getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(ndc, cam); plates.computeBoundingSphere(); return ray.intersectObject(plates)[0]?.instanceId ?? -1; };
  canvas.addEventListener('pointermove', (e) => { hover = hit(e); canvas.style.cursor = hover < 0 ? '' : 'pointer'; }); canvas.addEventListener('pointerleave', () => hover = -1);
  canvas.addEventListener('pointerdown', (e) => downAt = [e.clientX, e.clientY]);
  canvas.addEventListener('pointerup', (e) => { if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) return; const i = hit(e); if (i >= 0) { nodes[i].jam = !nodes[i].jam; if (still) roll(10); } });
  function size() { const w = pin.clientWidth, h = pin.clientHeight, phone = w <= 900; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = phone ? 50 : 26; cam.setViewOffset(w, h, phone ? 0 : -w * .17, phone ? h * .115 : -h * .02, w, h); cam.updateProjectionMatrix(); } new ResizeObserver(size).observe(pin); size();
  setMode(false); roll(9); let said = 0;
  drawers.push((dt, t) => {
    const s = pinned(box); if (!s.on) return;
    const o = 1 - ease(span(innerHeight - s.top, innerHeight * .1, innerHeight * .95)); pin.style.clipPath = `inset(${o * 9}% ${o * 14}% 0 round ${o * 44}px)`;
    if (!chosen && (s.p > .5) !== smart) setMode(s.p > .5); if (!still) step(dt);
    const a = .72 + (s.p - .5) * .5 + mouse.x * .1, e = 15.500; cam.position.set(Math.sin(a) * e, 11 - mouse.y * .8, Math.cos(a) * e); cam.lookAt(0, .3, 0);
    let n = 0, m = 0; const puck = (x, y, z) => { if (n < 420) { O.position.set(x, y, z); O.scale.set(1, 1, 1); O.updateMatrix(); pucks.setMatrixAt(n++, O.matrix); } };
    nodes.forEach((d, i) => { const busy = Math.min(1, d.q.length / 5); d.h += ((i === hover ? .16 : 0) - d.h) * .2; O.position.set(px(i), .1 + d.h, pz(i)); O.scale.set(1, 1, 1); O.updateMatrix(); plates.setMatrixAt(i, O.matrix); plates.setColorAt(i, d.jam ? col.set('#0b0d1c') : col.set('#5763ff').lerp(new THREE.Color('#aab2ff'), busy)); d.q.slice(0, 18).forEach((_, k) => puck(px(i) + Math.sin(i + k * 2.1) * .025, .26 + d.h + k * .118, pz(i))); });
    packs.forEach((p) => { if (p.next < 0) return; const x = lerp(px(p.at), px(p.next), p.t), z = lerp(pz(p.at), pz(p.next), p.t); puck(x, .26, z); const L = Math.min(p.t, .6); if (L > .05 && m < 160) { const dx = Math.sign(px(p.next) - px(p.at)), dz = Math.sign(pz(p.next) - pz(p.at)); O.position.set(x - dx * L / 2, .24, z - dz * L / 2); O.rotation.y = dx ? 0 : Math.PI / 2; O.scale.set(L, 1, 1); O.updateMatrix(); tails.setMatrixAt(m++, O.matrix); O.rotation.y = 0; } });
    pucks.count = n; tails.count = m; [plates, pucks, tails].forEach((x) => x.instanceMatrix.needsUpdate = true); plates.instanceColor.needsUpdate = true;
    if (t - said > .4) { said = t; const w = nodes.reduce((v, d) => v + (d.jam ? d.q.length : 0), 0); live.textContent = `Average trip ${(trips.reduce((x, y) => x + y, 0) / Math.max(1, trips.length)).toFixed(1)} s, ${w} waiting at blocked routers`; }
    r.render(scene, cam);
  });

  const soc = C.projects.find((p) => p.id === 'soc');
  $('rsText').innerHTML = `<h3>What I am studying</h3><p>${soc.summary}</p><ul>${li(soc.points)}</ul>`;
}

/* ---- skills: a pile you can throw around ---- */
{
  const pit = $('pit'), bar = $('skGroups');
  pit.innerHTML = C.skills.map((g, i) => `<section class="g${i}" aria-label="${g.group}"><h3>${g.group}</h3><ul>${li(g.items)}</ul></section>`).join('');
  bar.innerHTML = C.skills.map((g) => `<button class="btn2" type="button" aria-pressed="false">${g.group}</button>`).join('');
  const groups = [...pit.children].map((s) => [...s.querySelectorAll('li')]), M = window.Matter; let bodies = null;
  const pickG = (i) => { [...bar.children].forEach((b, k) => { const on = k === i && !b.classList.contains('on'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const on = bar.querySelector('.on'); pit.classList.toggle('sel', !!on); groups.forEach((g, k) => g.forEach((e) => e.classList.toggle('hot', !!on && k === i)));
    if (on && bodies) bodies.filter((b) => b.g === i).forEach((b) => { M.Sleeping.set(b, false); M.Body.setVelocity(b, { x: (Math.random() - .5) * 9, y: -10 - Math.random() * 6 }); M.Body.setAngularVelocity(b, (Math.random() - .5) * .16); }); };
  [...bar.children].forEach((b, i) => b.addEventListener('click', () => pickG(i)));
  if (M && !still) document.fonts.ready.then(() => { // without the physics library the pills stay as plain grouped lists
    pit.classList.add('live'); const eng = M.Engine.create({ enableSleeping: true }); eng.gravity.y = 1.150; let walls = [], drag = null, open = false, W = 0;
    const room = () => { W = pit.clientWidth; const H = pit.clientHeight, o = { isStatic: true, friction: .6 }; M.Composite.remove(eng.world, walls); walls = [M.Bodies.rectangle(W / 2, H + 50, W + 400, 100, o), M.Bodies.rectangle(-50, H / 2 - 1000, 100, H + 4000, o), M.Bodies.rectangle(W + 50, H / 2 - 1000, 100, H + 4000, o)]; M.Composite.add(eng.world, walls); };
    const make = () => { bodies = []; const flat = groups.flatMap((g, i) => g.map((el) => ({ el, i }))).sort((a, b) => (a.el.textContent.length * 7) % 11 - (b.el.textContent.length * 7) % 11);
      flat.forEach(({ el, i }, k) => { const w = el.offsetWidth, h = el.offsetHeight, b = M.Bodies.rectangle(clamp(((k * .382) % 1) * W, w / 2 + 6, W - w / 2 - 6), -60 - k * 58, w, h, { chamfer: { radius: h / 2 - 1 }, restitution: .28, friction: .35, frictionAir: .012, angle: Math.sin(k * 3) * .5 }); Object.assign(b, { el, w, h, g: i }); bodies.push(b); el.style.transform = 'translateY(-400px)'; }); M.Composite.add(eng.world, bodies); };
    room(); make();
    new ResizeObserver(() => { if (pit.clientWidth === W) return; room(); M.Composite.remove(eng.world, bodies); make(); }).observe(pit);
    const at = (e) => { const b = pit.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
    pit.addEventListener('pointerdown', (e) => { const b = bodies.find((x) => x.el === e.target); if (!b) return; const p = at(e); M.Sleeping.set(b, false); drag = M.Constraint.create({ pointA: p, bodyB: b, pointB: { x: p.x - b.position.x, y: p.y - b.position.y }, length: 0, stiffness: .12, damping: .12 }); M.Composite.add(eng.world, drag); e.target.setPointerCapture(e.pointerId); });
    pit.addEventListener('pointermove', (e) => { if (drag) { drag.pointA = at(e); M.Sleeping.set(drag.bodyB, false); } });
    const drop = () => { if (drag) M.Composite.remove(eng.world, drag); drag = null; }; ['pointerup', 'pointercancel'].forEach((n) => pit.addEventListener(n, drop));
    let left = 0; drawers.push((dt) => { const b = pit.getBoundingClientRect(); if (b.top > innerHeight || b.bottom < 0) return; if (!open && b.top < innerHeight * .75) open = true; if (!open) return;
      left += Math.min(dt, .034); while (left > 1 / 120) { M.Engine.update(eng, 1000 / 120); left -= 1 / 120; }
      bodies.forEach((x) => { if (x.position.y > b.height + 200 || x.position.x < -200 || x.position.x > W + 200) { M.Body.setPosition(x, { x: W / 2, y: -80 }); M.Body.setVelocity(x, { x: 0, y: 0 }); } x.el.style.transform = `translate(${x.position.x - x.w / 2}px,${x.position.y - x.h / 2}px) rotate(${x.angle}rad)`; }); });
  });
}

/* ---- education: 20 pull requests drawn as branches, 7 of them reach the main line ---- */
{
  const box = $('pr'), A = C.achievements; box.innerHTML = `<svg aria-hidden="true"></svg><div class="pr-t">${A.map((a) => `<div><b>${a.value}</b><span>${a.label}</span></div>`).join('')}</div>`;
  const s = box.firstChild, merged = [1, 4, 7, 9, 12, 15, 18]; let paths = [], W = 0;
  const build = () => { if (W === box.clientWidth) return; W = box.clientWidth; const H = W < 700 ? 230 : 320, y0 = 44, gap = W / 21.5; s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.style.height = H + 'px'; let h = `<path d="M0 ${y0}H${W}" stroke="#0f1014" stroke-width="3" data-a="0" data-b="1"/>`;
    for (let i = 0; i < 20; i++) { const ok = merged.includes(i), x = gap * (i + .35), y = y0 + 50 + (i * 53 % 7) / 6 * (H - y0 - 70), bend = Math.min(46, gap), len = gap * (ok ? 1.300 : .8 + i % 3 * .35), a = i / 20 * .8, c = ok ? '#2b3bff' : '#a9adb8', ex = x + bend + len;
      h += `<path d="M${x} ${y0}C${x + bend * .7} ${y0} ${x + bend * .3} ${y} ${x + bend} ${y}H${ex}${ok ? `C${ex + bend * .7} ${y} ${ex + bend * .3} ${y0} ${ex + bend} ${y0}` : ''}" stroke="${c}" stroke-width="${ok ? 3 : 2}" data-a="${a}" data-b="${a + .2}"/><circle cx="${ok ? ex + bend : ex}" cy="${ok ? y0 : y}" r="${ok ? 8 : 5}" fill="${ok ? c : '#eef0f3'}" stroke="${c}" stroke-width="2" data-a="${a + .18}" data-b="${a + .22}"/>`; }
    s.innerHTML = h; paths = [...s.children].map((e) => ({ e, a: +e.dataset.a, b: +e.dataset.b, dot: e.tagName === 'circle' })); paths.forEach((p) => { if (p.dot) { p.e.style.transformBox = 'fill-box'; p.e.style.transformOrigin = 'center'; } else { p.e.setAttribute('pathLength', 1); p.e.style.strokeDasharray = '1 1.1'; } }); };
  new ResizeObserver(build).observe(box); build();
  drawers.push(() => { const b = s.getBoundingClientRect(); if (b.top > innerHeight || b.bottom < 0) return; const k = still ? 1 : span(innerHeight * .92 - b.top, 0, innerHeight * .62); paths.forEach((p) => { const v = ease(span(k, p.a, p.b)); if (p.dot) p.e.style.transform = `scale(${v})`; else { p.e.style.strokeDashoffset = 1 - v; p.e.style.opacity = v ? 1 : 0; } }); });
}

window.ROUTE = ROUTE; // used by the routing check
let last = performance.now();
(function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; mouse.x += (mouse.tx - mouse.x) * .07; mouse.y += (mouse.ty - mouse.y) * .07; drawers.forEach((d) => d(dt, now / 1000)); })(last);

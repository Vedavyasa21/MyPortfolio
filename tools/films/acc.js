// Averages many slightly shifted passes per frame: real lens blur, soft shadows, smooth edges, no grain.
import * as THREE from 'three';
const Q = new URLSearchParams(location.search), W = +Q.get('w'), H = +Q.get('h');
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; document.body.append(renderer.domElement);
const cam = new THREE.PerspectiveCamera(35, W / H, .05, 100); cam.fStop = 1; cam.focusDistance = 1;
const mod = await import('/envmap.js'); const film = await (await import('/' + Q.get('s') + '.js')).default({ THREE, renderer, cam, pt: {}, envMap: mod.envMap, bake() {}, acc: true });
await document.fonts.load('700 40px Archivo'); await document.fonts.load('800 40px Archivo'); film.ready?.();
const opt = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, one = new THREE.WebGLRenderTarget(W, H, opt), sum = new THREE.WebGLRenderTarget(W, H, { ...opt, type: THREE.FloatType, depthBuffer: false });
const quad = (frag, o) => { const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: frag, depthTest: false, depthWrite: false, ...o }); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); s.children[0].frustumCulled = false; return [s, m]; }, oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const [as, am] = quad('uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(24.)),1.);}', { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, toneMapped: false });
const [os, om] = quad(`uniform sampler2D t;uniform float k;varying vec2 u;
void main(){vec3 c=texture2D(t,u).rgb*k;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`); renderer.toneMapping = THREE.NoToneMapping;
let fov; const pos = new THREE.Vector3(), r = new THREE.Vector3(), up = new THREE.Vector3(), f = new THREE.Vector3(), foc = new THREE.Vector3(), ac = renderer.autoClear;
window.shoot = async (t, spp, q = .95, span = 0) => { const t0 = performance.now(); renderer.setRenderTarget(sum); renderer.setClearColor(0, 1); renderer.clear();
  for (let i = 0; i < spp; i++) { const h = (b, n = i + 1) => { let x = 0, g = 1 / b; while (n) { x += (n % b) * g; n = Math.floor(n / b); g /= b; } return x; }, fresh = i === 0 || (span && i % Math.ceil(spp / 8) === 0);
    if (fresh) film.pose(t + (span ? (i / spp - .5) * span : 0)); cam.updateMatrixWorld(); if (fresh) { pos.copy(cam.position); cam.matrixWorld.extractBasis(r, up, f); f.negate(); foc.copy(pos).addScaledVector(f, cam.focusDistance); }
    const a = h(2) * 6.2832, d = Math.sqrt(h(3)) * .06 / cam.fStop; cam.position.copy(pos).addScaledVector(r, Math.cos(a) * d).addScaledVector(up, Math.sin(a) * d);
    // shear the lens so the focus plane stays put
    const [sx, sy] = W > H ? film.shift ?? [0, 0] : film.tall ?? [0, .1]; if (fresh) fov = cam.fov; cam.fov = W > H ? fov : 2 * Math.atan(Math.tan(fov * Math.PI / 360) * (film.zoom ?? 1.45)) * 180 / Math.PI; cam.setViewOffset(W, H, h(5) - .5 - sx * W, h(7) - .5 + sy * H, W, H); cam.updateProjectionMatrix(); const px = Math.cos(a) * d, py = Math.sin(a) * d, e = cam.projectionMatrix.elements; e[8] -= e[0] * px / cam.focusDistance; e[9] -= e[5] * py / cam.focusDistance; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
    film.light(h(11), h(13), i, spp); renderer.setRenderTarget(one); renderer.autoClear = true; renderer.render(film.scene, cam); cam.position.copy(pos); cam.clearViewOffset();
    renderer.setRenderTarget(sum); renderer.autoClear = false; am.uniforms.t.value = one.texture; renderer.render(as, oc);
    if (i % 32 === 31) { const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)); await new Promise((z) => setTimeout(z)); } }
  renderer.setRenderTarget(null); renderer.autoClear = true; renderer.toneMapping = film.tone ?? THREE.AgXToneMapping; renderer.toneMappingExposure = film.exposure ?? 1; om.uniforms.t.value = sum.texture; om.uniforms.k.value = 1 / spp; renderer.render(os, oc); renderer.toneMapping = THREE.NoToneMapping;
  const url = renderer.domElement.toDataURL('image/jpeg', q); return [url.slice(23), 0, Math.round(performance.now() - t0)]; };
window.READY = true;

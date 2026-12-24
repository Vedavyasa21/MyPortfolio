// One smooth glow: a dark bowl opening into wine, rose, pink and blush. Every colour is a soft blend of all its neighbours, so there are no edges, bands or texture.
const FRAG = `precision highp float;uniform vec2 r,m,c,k;uniform float t,p,lift;
float n(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
vec3 lin(float a,float b,float d){return pow(vec3(a,b,d)/255.,vec3(2.2));}
void main(){vec2 u=gl_FragCoord.xy/r;u.y=1.-u.y;
vec2 q=u-c;q.x+=.05*sin(t*.31)+(m.x-.5)*.09;q.y+=.025*sin(t*.23+1.)-(m.y-.5)*.05;
float f=length(q*k);
f+=.050*sin(u.x*3.1+t*.42)+.034*sin(u.x*5.3-t*.33+u.y*2.4)+.022*sin(u.y*4.1+t*.27);
f=clamp(f-(1.-p)*.85+lift,.10,1.40);
float warm=smoothstep(.75,-.05,u.x+.10*sin(t*.19));
vec3 sum=vec3(0.);float W=0.,w;
#define S(at,L,R) w=exp(-pow((f-(at))/.098,2.));sum+=w*mix(R,L,warm);W+=w;
S(.10,lin(15.,13.,15.),lin(15.,13.,15.)) S(.24,lin(15.,13.,15.),lin(15.,13.,15.)) S(.38,lin(15.,13.,15.),lin(15.,13.,15.)) S(.51,lin(22.,14.,17.),lin(22.,14.,17.))
S(.63,lin(62.,25.,30.),lin(58.,18.,31.)) S(.75,lin(134.,64.,68.),lin(126.,48.,66.)) S(.87,lin(193.,104.,106.),lin(188.,86.,106.)) S(.99,lin(211.,122.,122.),lin(209.,104.,125.)) S(1.12,lin(228.,150.,146.),lin(226.,130.,149.)) S(1.26,lin(243.,196.,189.),lin(241.,176.,188.)) S(1.40,lin(251.,226.,222.),lin(250.,216.,222.))
vec3 col=sum/W;
col=pow(col,vec3(1./2.2));col+=(n(gl_FragCoord.xy)+n(gl_FragCoord.xy+7.3)-1.)/255.;gl_FragColor=vec4(col,1.);}`;
export function light(cv) {
  const gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" }); if (!gl) return null;
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}")); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(["r", "t", "p", "m", "c", "k", "lift"].map((n) => [n, gl.getUniformLocation(pr, n)])), s = { p: 0, lift: 0, x: .5, y: .5, tx: .5, ty: .5, seen: false };
  // where the dark bowl sits and how wide it opens: "x y stretchX stretchY", one set for wide boxes and one for tall ones
  const shape = (n) => cv.dataset[n].split(" ").map(Number); let f = shape("wide");
  const draw = (t, force) => { s.last = t; if (!force && (!s.seen || s.off)) return; s.x += (s.tx - s.x) * .035; s.y += (s.ty - s.y) * .035; gl.uniform2f(U.r, cv.width, cv.height); gl.uniform1f(U.t, t); gl.uniform1f(U.p, s.p); gl.uniform1f(U.lift, s.lift); gl.uniform2f(U.m, s.x, s.y); gl.uniform2f(U.c, f[0], f[1]); gl.uniform2f(U.k, f[2], f[3]); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const size = () => { const k = Math.min(1, 1500 / cv.clientWidth); cv.width = cv.clientWidth * k; cv.height = cv.clientHeight * k; gl.viewport(0, 0, cv.width, cv.height); f = shape(cv.clientWidth / cv.clientHeight < .9 ? "tall" : "wide"); if (s.last !== undefined) draw(s.last, true); };
  new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; }).observe(cv); new ResizeObserver(size).observe(cv); size();
  cv.addEventListener("webglcontextlost", () => { cv.style.display = "none"; });
  return { s, draw, look(x, y) { s.tx = x; s.ty = y; } };
}

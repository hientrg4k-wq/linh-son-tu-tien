// ===== Bộ vẽ WebGL2: shader, lưới, vẽ theo lô (instancing), bóng đổ, bầu trời, mặt nước, hạt =====
const cv = document.getElementById('cv');
const gl = cv.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' });
const GFX = { lvl: +(localStorage.getItem('lst-gfx') || 2), sh: 2048, view: 760, dpr: 1 };
const GFX_NAMES = ['Thấp', 'Trung bình', 'Cao'];
function gfxApply() {
  const l = GFX.lvl; GFX.sh = l === 2 ? 2048 : l === 1 ? 1024 : 0; GFX.view = l === 2 ? 760 : l === 1 ? 560 : 400;
  GFX.dpr = Math.min(window.devicePixelRatio || 1, l === 2 ? 1.5 : l === 1 ? 1 : 0.75); localStorage.setItem('lst-gfx', l);
  if (R.ready) shadowAlloc();
}

function glShader(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s)); return s; }
function glProg(vs, fs) {
  const p = gl.createProgram(); gl.attachShader(p, glShader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, glShader(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}

const VS_MAIN = `
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC;
layout(location=3) in vec4 iA; layout(location=4) in vec4 iB; layout(location=5) in vec4 iC; layout(location=6) in vec4 iK;
layout(location=7) in vec2 aUV; layout(location=8) in vec4 aJ; layout(location=9) in vec4 aW;
uniform mat4 uVP, uLVP; uniform float uT, uSway, uSkin; uniform highp sampler2D uBT;
out vec3 vN; out vec3 vC; out vec3 vW; out vec4 vL; out float vE; out vec2 vUV; out float vA;
mat4 bone(float j){ int k=int(j+.5)*3; vec4 a=texelFetch(uBT,ivec2(k,0),0), b=texelFetch(uBT,ivec2(k+1,0),0), c=texelFetch(uBT,ivec2(k+2,0),0);
  return mat4(a.x,b.x,c.x,0., a.y,b.y,c.y,0., a.z,b.z,c.z,0., a.w,b.w,c.w,1.); }
void main(){
  vec4 p=vec4(aP,1.); vec3 n=aN;
  if(uSkin>.5){ mat4 S=bone(aJ.x)*aW.x+bone(aJ.y)*aW.y+bone(aJ.z)*aW.z+bone(aJ.w)*aW.w; float ws=max(aW.x+aW.y+aW.z+aW.w,1e-3); p=S*p; p=vec4(p.xyz/ws,1.); n=mat3(S)*n; }
  vec3 w=vec3(dot(iA,p),dot(iB,p),dot(iC,p));
  if(uSway>0.){ float sw=uSway*max(aP.y,0.)*.06, ph=dot(iA.ww+iC.ww,vec2(.05,.07)); w.x+=sin(uT*1.3+ph)*sw; w.z+=cos(uT*1.1+ph)*sw*.7; }
#ifdef DEPTH
  gl_Position = iK.a>1.5 ? vec4(2.,2.,2.,1.) : uLVP*vec4(w,1.);
#else
  vN=normalize(vec3(dot(iA.xyz,n),dot(iB.xyz,n),dot(iC.xyz,n)));
  vC=aC.rgb*iK.rgb; vA=aC.a; vE=iK.a; vW=w; vL=uLVP*vec4(w,1.); vUV=aUV;
  gl_Position=uVP*vec4(w,1.);
#endif
}`;
const VS_LIT = '#version 300 es\n' + VS_MAIN, VS_DEPTH = '#version 300 es\n#define DEPTH 1\n' + VS_MAIN;
const FS_LIT = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vN; in vec3 vC; in vec3 vW; in vec4 vL; in float vE; in vec2 vUV; in float vA;
uniform vec3 uSun, uSunCol, uSky, uGnd, uFog, uEye; uniform float uFogD, uShOn, uShTx, uUseTex, uCut, uTerr;
uniform sampler2DShadow uSh; uniform sampler2D uTex, uG0, uG1, uG2, uG3;
out vec4 o;
float sstep(float a,float b,float x){ float t=clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }
float shadow(){
  vec3 c=vL.xyz/vL.w*.5+.5;
  if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.) return 1.;
  c.z-=.0009; float s=0.;
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s+=texture(uSh,vec3(c.xy+vec2(i,j)*uShTx,c.z));
  float e=max(abs(c.x-.5),abs(c.y-.5))*2.; return mix(s/9.,1.,sstep(.82,1.,e));
}
void main(){
  vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n;
  vec3 base=vC; float al=1.;
  if(uUseTex>.5){ vec4 t=texture(uTex,vUV); if(t.a*vA<uCut) discard; base*=t.rgb; }
  if(uTerr>.5){ vec2 q=vW.xz*.11, q2=vW.xz*.023;
    vec3 g=texture(uG0,q).rgb*.6+texture(uG0,q2).rgb*.4, f=texture(uG3,q).rgb, r=texture(uG1,q*.7).rgb*.6+texture(uG1,q2).rgb*.4, s=texture(uG2,q).rgb;
    vec3 t=mix(g,f,vA); t=mix(t,r,clamp(vUV.x,0.,1.)); t=mix(t,s,clamp(vUV.y,0.,1.)); float lu=dot(base,vec3(.3,.59,.11)); base=mix(vec3(lu),base,.6)*t*2.1; }
  float d=max(dot(n,uSun),0.);
  float sh= uShOn>.5 ? shadow() : 1.;
  vec3 amb=mix(uGnd,uSky,n.y*.5+.5);
  vec3 lit=base*(amb+uSunCol*d*sh);
  vec3 col=mix(lit, base*(1.2+vE), clamp(vE*1.4,0.,1.));
  float dist=length(vW-uEye);
  float f=1.-exp(-pow(dist/uFogD,1.7));
  f*=clamp(1.15-(vW.y-30.)/380.,.25,1.);
  col=mix(col,uFog,clamp(f*(1.-vE*.6),0.,1.));
  o=vec4(col,1.);
}`;
const FS_DEPTH = `#version 300 es
precision mediump float; out vec4 o; void main(){ o=vec4(1.); }`;
const VS_FULL = `#version 300 es
out vec2 vU; void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); vU=p*2.-1.; gl_Position=vec4(vU,.9999,1.); }`;
const FS_SKY = `#version 300 es
precision highp float;
in vec2 vU; uniform mat4 uIVP; uniform vec3 uSun, uZen, uHor, uFog; uniform float uT, uNight;
out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float sstep(float a,float b,float x){ float t=clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }
float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n2(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
void main(){
  vec4 a=uIVP*vec4(vU,1.,1.), b=uIVP*vec4(vU,-1.,1.);
  vec3 d=normalize(a.xyz/a.w-b.xyz/b.w);
  float y=d.y;
  vec3 col=mix(uHor,uZen,pow(clamp(y,0.,1.),.45));
  float sd=max(dot(d,uSun),0.);
  col+=vec3(1.,.85,.6)*pow(sd,8.)*.35*(1.-uNight)+vec3(1.,.95,.85)*pow(sd,900.)*3.*(1.-uNight);
  vec3 moon=normalize(-uSun); float md=max(dot(d,moon),0.); col+=vec3(.8,.85,1.)*pow(md,1500.)*2.*uNight+vec3(.3,.35,.5)*pow(md,12.)*.3*uNight;
  if(y>0.){
    vec2 st=d.xz/(y+.05)*60.; float s=h(floor(st)); col+=vec3(1.)*step(.997,s)*uNight*clamp(y*3.,0.,1.);
    vec2 cp=d.xz/(y+.12)*1.6+vec2(uT*.006,uT*.002);
    float c=sstep(.48,.85,fb(cp)); vec3 cc=mix(vec3(1.,.98,.95),uHor*.9,.25)*(1.-uNight*.75)+vec3(1.,.7,.5)*pow(sd,4.)*.3;
    col=mix(col,cc,c*clamp(y*4.,0.,1.)*.85);
  }
  col=mix(col,uFog,clamp(1.-y*5.,0.,1.)*.85);
  if(y<0.) col=uFog;
  o=vec4(col,1.);
}`;
const VS_WATER = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; uniform mat4 uVP; out vec3 vW; void main(){ vW=aP; gl_Position=uVP*vec4(aP,1.); }`;
const FS_WATER = `#version 300 es
precision highp float; in vec3 vW; uniform vec3 uEye, uSun, uSky, uFog, uSunCol; uniform float uT, uFogD; uniform sampler2D uDepthH; out vec4 o;
float sstep(float a,float b,float x){ float t=clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }
void main(){
  vec2 p=vW.xz;
  float hx=cos(p.x*.21+uT*1.3)*.5+cos(p.x*.53-p.y*.31+uT*2.1)*.3+cos((p.x+p.y)*1.3+uT*3.)*.12;
  float hz=cos(p.y*.19+uT*1.1)*.5+cos(p.y*.61+p.x*.27+uT*1.7)*.3+cos((p.y-p.x)*1.2+uT*2.6)*.12;
  vec3 n=normalize(vec3(hx*.12,1.,hz*.12));
  vec3 v=normalize(uEye-vW);
  float fr=.08+.92*pow(1.-max(dot(n,v),0.),4.);
  vec2 tu=(p+1200.)/2400.; float g=texture(uDepthH,tu).r*40.-20.; float depth=clamp((2.-g)/12.,0.,1.);
  vec3 deep=vec3(.03,.16,.22), shal=vec3(.12,.42,.42);
  vec3 col=mix(shal,deep,depth);
  col=mix(col,uSky*1.05,fr);
  vec3 r=reflect(-uSun,n); col+=uSunCol*pow(max(dot(r,v),0.),180.)*1.6;
  float foam=sstep(.88,1.,1.-depth)*(.5+.5*sin(uT*2.+p.x*.4+p.y*.3)); col=mix(col,vec3(.9,.95,.95),foam*.35);
  float dist=length(vW-uEye); float f=1.-exp(-pow(dist/uFogD,1.7));
  col=mix(col,uFog,clamp(f,0.,1.));
  o=vec4(col,mix(.55,.92,max(depth,fr)));
}`;
const VS_PART = `#version 300 es
precision highp float;
layout(location=0) in vec2 aQ; layout(location=1) in vec4 iP; layout(location=2) in vec4 iC;
uniform mat4 uVP; uniform vec3 uR, uU; out vec2 vQ; out vec4 vC;
void main(){ vQ=aQ; vC=iC; vec3 w=iP.xyz+(uR*aQ.x+uU*aQ.y)*iP.w; gl_Position=uVP*vec4(w,1.); }`;
const FS_PART = `#version 300 es
precision highp float; in vec2 vQ; in vec4 vC; out vec4 o;
void main(){ float r=dot(vQ,vQ); if(r>1.) discard; float a=(1.-r); a*=a; o=vec4(vC.rgb*a*vC.a, a*vC.a); }`;

const R = { ready: false, vp: new Float32Array(16), view: new Float32Array(16), proj: new Float32Array(16), ivp: new Float32Array(16), lvp: new Float32Array(16), eye: [0, 0, 0], T: 0 };
let P_LIT, P_DEPTH, P_SKY, P_WATER, P_PART;

function glInit() {
  if (!gl) throw new Error('Trình duyệt không hỗ trợ WebGL2');
  P_LIT = glProg(VS_LIT, FS_LIT); P_DEPTH = glProg(VS_DEPTH, FS_DEPTH); P_SKY = glProg(VS_FULL, FS_SKY); P_WATER = glProg(VS_WATER, FS_WATER); P_PART = glProg(VS_PART, FS_PART);
  R.emptyVao = gl.createVertexArray();
  { const t = R.shDummy = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); }
  R.ready = true; shadowAlloc();
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
}
function shadowAlloc() {
  if (R.shTex) { gl.deleteTexture(R.shTex); gl.deleteFramebuffer(R.shFb); R.shTex = null; }
  if (!GFX.sh) return;
  const t = R.shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, GFX.sh, GFX.sh);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  R.shFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, R.shFb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

// ----- hình học: mảng đỉnh (vị trí, pháp tuyến, màu + độ lay) -----
function geo() { return { p: [], n: [], c: [], i: [] }; }
function gTri(g, a, b, c, col, sway) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  const k = g.p.length / 3; for (const v of [a, b, c]) { g.p.push(v[0], v[1], v[2]); g.n.push(nx, ny, nz); g.c.push(col[0], col[1], col[2], sway ? sway * Math.max(0, v[1]) / 10 : 0); }
  g.i.push(k, k + 1, k + 2);
}
function gTriA(g, a, b, c, col, rx, ry, rz) { // pháp tuyến quay ra xa điểm (rx,ry,rz)
  const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const mx = (a[0] + b[0] + c[0]) / 3 - rx, my = (a[1] + b[1] + c[1]) / 3 - ry, mz = (a[2] + b[2] + c[2]) / 3 - rz;
  if (nx * mx + ny * my + nz * mz < 0) gTri(g, a, c, b, col); else gTri(g, a, b, c, col);
}
function gQuad(g, a, b, c, d, col, sway) { gTri(g, a, b, c, col, sway); gTri(g, a, c, d, col, sway); }
function gBox(g, x, y, z, w, h, d, col, yaw, sway) {
  const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0), P = (px, py, pz) => [x + px * c + pz * s, y + py, z - px * s + pz * c];
  const W = w / 2, D = d / 2;
  const v = [P(-W, 0, -D), P(W, 0, -D), P(W, 0, D), P(-W, 0, D), P(-W, h, -D), P(W, h, -D), P(W, h, D), P(-W, h, D)];
  gQuad(g, v[4], v[7], v[6], v[5], col, sway); gQuad(g, v[0], v[1], v[2], v[3], col, sway);
  gQuad(g, v[3], v[2], v[6], v[7], col, sway); gQuad(g, v[1], v[0], v[4], v[5], col, sway);
  gQuad(g, v[2], v[1], v[5], v[6], col, sway); gQuad(g, v[0], v[3], v[7], v[4], col, sway);
}
function gCyl(g, x, y, z, r0, r1, h, seg, col, sway, jit) {
  const ring = (r, yy) => { const a = []; for (let i = 0; i < seg; i++) { const t = i / seg * TAU, j = jit ? 1 + (hash2(i * 7 + (x | 0), (yy * 3) | 0) - 0.5) * jit : 1; a.push([x + Math.cos(t) * r * j, y + yy, z + Math.sin(t) * r * j]); } return a; };
  const A = ring(r0, 0), B = ring(r1, h);
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; if (r1 > 0.001) gQuad(g, A[j], A[i], B[i], B[j], col, sway); else gTri(g, A[j], A[i], [x, y + h, z], col, sway); }
  if (r1 > 0.001) for (let i = 1; i < seg - 1; i++) gTri(g, B[0], B[i + 1], B[i], col, sway);
}
// khối cầu méo (tán cây, đá)
function gBlob(g, x, y, z, rx, ry, rz, col, sway, jit, seed) {
  const t = (1 + Math.sqrt(5)) / 2;
  let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; });
  let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const cache = {}; const mid = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (cache[k] != null) return cache[k]; const p = V[a], q = V[b]; let m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; const l = Math.hypot(...m); V.push([m[0] / l, m[1] / l, m[2] / l]); return cache[k] = V.length - 1; };
  const F2 = []; for (const f of F) { const a = mid(f[0], f[1]), b = mid(f[1], f[2]), c = mid(f[2], f[0]); F2.push([f[0], a, c], [f[1], b, a], [f[2], c, b], [a, b, c]); } F = F2;
  const s = seed || 0; const W = V.map((v, i) => { const j = 1 + (hash2(i * 13 + s, i * 7 + s * 3) - 0.5) * (jit || 0); return [x + v[0] * rx * j, y + v[1] * ry * j, z + v[2] * rz * j]; });
  for (const f of F) { const a = W[f[0]], b = W[f[1]], c = W[f[2]]; const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (nx * (a[0] - x) + ny * (a[1] - y) + nz * (a[2] - z) < 0) gTri(g, a, c, b, col, sway); else gTri(g, a, b, c, col, sway); }
}
// mái cong kiểu đình chùa: 4 mặt dốc, góc mái vểnh lên
function gRoof(g, x, y, z, w, d, h, col, curl, yaw) {
  const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0), P = (px, py, pz) => [x + px * c + pz * s, y + py, z - px * s + pz * c];
  const W = w / 2, D = d / 2, rw = Math.max(0.2, W - D * 0.9);
  const k = curl || 1;
  const e = [P(-W, k, -D), P(W, k, -D), P(W, k, D), P(-W, k, D)];        // góc mái vểnh
  const m = [P(0, 0, -D), P(W, 0, 0), P(0, 0, D), P(-W, 0, 0)];          // giữa cạnh thấp
  const r0 = P(-rw, h, 0), r1 = P(rw, h, 0);
  const dark = [col[0] * 0.8, col[1] * 0.8, col[2] * 0.8], up = (a, b, c, cl) => gTriA(g, a, b, c, cl, x, y - 30, z), dn = (a, b, c) => gTriA(g, a, b, c, dark, x, y + 30, z);
  up(e[0], m[0], r0, col); up(m[0], r1, r0, col); up(m[0], e[1], r1, col);
  up(e[2], m[2], r1, col); up(m[2], r0, r1, col); up(m[2], e[3], r0, col);
  up(e[1], m[1], r1, dark); up(m[1], e[2], r1, dark); up(e[3], m[3], r0, dark); up(m[3], e[0], r0, dark);
  dn(e[0], m[0], m[3]); dn(e[1], m[1], m[0]); dn(e[2], m[2], m[1]); dn(e[3], m[3], m[2]); dn(m[0], m[1], m[2]); dn(m[0], m[2], m[3]);
}

// ----- lưới trên GPU + bộ đệm instance -----
function mesh(g) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const vb = (loc, arr, n) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); };
  vb(0, g.p, 3); vb(1, g.n, 3); vb(2, g.c, 4); if (g.uv) vb(7, g.uv, 2);
  const big = g.p.length / 3 > 65535, ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(g.i) : new Uint16Array(g.i), gl.STATIC_DRAW);
  const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst);
  for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(3 + k); gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 64, k * 16); gl.vertexAttribDivisor(3 + k, 1); }
  gl.bindVertexArray(null);
  return { vao, n: g.i.length, it: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, inst, count: 0, chunks: null, data: null, parts: [{ o: 0, n: g.i.length, t: -1 }] };
}
// đặt sẵn danh sách instance tĩnh, chia ô để chỉ vẽ phần gần
const CHUNK = 200;
function meshSetStatic(m, list) { // list: [{x,z,data(16)}]
  const key = o => Math.floor(o.x / CHUNK) + ',' + Math.floor(o.z / CHUNK);
  list.sort((a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);
  const data = new Float32Array(list.length * 16); m.chunks = [];
  let cur = null;
  list.forEach((o, i) => { data.set(o.d, i * 16); const k = key(o); if (!cur || cur.k !== k) { cur = { k, x: (Math.floor(o.x / CHUNK) + 0.5) * CHUNK, z: (Math.floor(o.z / CHUNK) + 0.5) * CHUNK, s: i, n: 0 }; m.chunks.push(cur); } cur.n++; });
  gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); m.count = list.length;
}
function instMat(x, y, z, yaw, s, sy, r, g, b, e, pitch) {
  const c = Math.cos(yaw), si = Math.sin(yaw), d = new Float32Array(16); sy = sy || s;
  if (pitch) { const cp = Math.cos(pitch), sp2 = Math.sin(pitch); // Ry * Rx
    d.set([c * s, si * sp2 * sy, si * cp * s, x, 0, cp * sy, -sp2 * s, y, -si * s, c * sp2 * sy, c * cp * s, z, r, g, b, e]); }
  else d.set([c * s, 0, si * s, x, 0, sy, 0, y, -si * s, 0, c * s, z, r, g, b, e]);
  return d;
}
// bộ đệm động (người, quái, hiệu ứng): mỗi khung hình đổ lại
function dynBuf(m, max) { m.data = new Float32Array(max * 16); m.max = max; m.count = 0; return m; }
function dynPush(m, M, r, g, b, e) {
  if (m.count >= m.max) return; const d = m.data, o = m.count++ * 16;
  for (let i = 0; i < 12; i++) d[o + i] = M[i]; d[o + 12] = r; d[o + 13] = g; d[o + 14] = b; d[o + 15] = e || 0;
}
function dynUpload(m) { gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); gl.bufferData(gl.ARRAY_BUFFER, m.data.subarray(0, m.count * 16), gl.DYNAMIC_DRAW); }
function drawMesh(m, near, far, px, pz) {
  if (!m.count) return; gl.bindVertexArray(m.vao);
  if (!m.chunks) { gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.it, 0, m.count); return; }
  gl.bindBuffer(gl.ARRAY_BUFFER, m.inst);
  const fx = R.fwd[0], fz = R.fwd[2], lim = far + CHUNK * 0.75;
  for (const c of m.chunks) {
    const dx = c.x - px, dz = c.z - pz, dd = Math.hypot(dx, dz); if (dd > lim) continue;
    if (!near && dd > CHUNK * 1.2 && (dx * fx + dz * fz) / dd < R.cosCull) continue;
    for (let k = 0; k < 4; k++) gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 64, c.s * 64 + k * 16);
    gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.it, 0, c.n);
  }
  for (let k = 0; k < 4; k++) gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 64, k * 16);
}

// hạt sáng (khí, lửa, tia sét...)
const PART = { max: 6000, n: 0, list: [] };
function partInit() {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  PART.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, PART.buf);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(1, 1);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(2, 1);
  gl.bindVertexArray(null); PART.vao = vao; PART.data = new Float32Array(PART.max * 8);
}
// p: {x,y,z,vx,vy,vz,life,t,size,s1,r,g,b,a,grav,drag}
function spark(o) { if (PART.list.length >= PART.max) PART.list.shift(); o.t = 0; o.s1 = o.s1 == null ? o.size : o.s1; o.a = o.a == null ? 1 : o.a; PART.list.push(o); return o; }
function partUpdate(dt) {
  const L = PART.list; let w = 0;
  for (let i = 0; i < L.length; i++) {
    const p = L[i]; p.t += dt; if (p.t >= p.life) continue;
    if (p.tx != null) { const k = Math.min(1, dt * (p.pull || 3)); p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.z += (p.tz - p.z) * k; }
    p.vy -= (p.grav || 0) * dt; const dr = p.drag ? Math.exp(-p.drag * dt) : 1; p.vx *= dr; p.vy *= dr; p.vz *= dr;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; L[w++] = p;
  }
  L.length = w;
}
function partDraw() {
  const L = PART.list, d = PART.data; let n = 0;
  for (const p of L) { const k = p.t / p.life; const o = n * 8; d[o] = p.x; d[o + 1] = p.y; d[o + 2] = p.z; d[o + 3] = lerp(p.size, p.s1, k); d[o + 4] = p.r; d[o + 5] = p.g; d[o + 6] = p.b; d[o + 7] = p.a * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85); n++; }
  if (!n) return;
  gl.useProgram(P_PART.p); gl.uniformMatrix4fv(P_PART.u.uVP, false, R.vp); gl.uniform3fv(P_PART.u.uR, R.right); gl.uniform3fv(P_PART.u.uU, R.up);
  gl.bindVertexArray(PART.vao); gl.bindBuffer(gl.ARRAY_BUFFER, PART.buf); gl.bufferData(gl.ARRAY_BUFFER, d.subarray(0, n * 8), gl.DYNAMIC_DRAW);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n);
  gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
}

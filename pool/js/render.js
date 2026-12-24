// Drawing. Every surface shares one small lighting library: three disc lamps over the table, light from a
// photographed room, shadows computed from the balls' real positions (no shadow maps), and balls that
// trace their own reflections of the cloth, the lamps and each other.
import * as T from '../vendor/three.module.min.js';
import { R, HX, HZ, CUSHION, NOSE, POCKETS, CUSHIONS } from './physics.js';

const LAMP_Y = 0.95, LAMP_R = 0.17, LAMPS = [-0.76, 0, 0.76];
const RAIL_Y = 0.043, RAIL_W = 0.105, FLOOR = -0.8;
const OX = HX + CUSHION + RAIL_W, OZ = HZ + CUSHION + RAIL_W;
const f = x => x.toFixed(5);

export const CLOTHS = { green: [0.010, 0.082, 0.040], blue: [0.012, 0.066, 0.135], burgundy: [0.115, 0.012, 0.020] };
const COLORS = ['#f4eedc', '#f2b10c', '#123a9c', '#c8141b', '#46207a', '#e8590c', '#0b6237', '#6f1220', '#0c0c0d'];

const LIB = /* glsl */`
precision highp float; precision highp int;
#define PI 3.14159265
const float R=${f(R)}, HX=${f(HX)}, HZ=${f(HZ)}, LY=${f(LAMP_Y)}, LR=${f(LAMP_R)}, FLOOR=${f(FLOOR)}, OX=${f(OX)}, OZ=${f(OZ)};
uniform sampler2D uRoom, uSoft;
uniform vec4 uBalls[16];
uniform vec3 uCueA, uCueB, uCloth;
uniform float uCueOn; uniform vec2 uRes;
vec3 lampPos(int i){ return vec3(0., LY, ${f(LAMPS[2])}*float(i-1)); }
vec2 sky(vec3 d){ return vec2(atan(d.z,d.x)/(2.*PI)+.5, acos(clamp(d.y,-1.,1.))/PI); }
vec3 dec(vec3 c){ c=pow(c,vec3(2.2)); return c/(1.02-c); }
vec3 room(vec3 d,float lod){ return dec(textureLod(uRoom,sky(d),lod).rgb)*.30; }
vec3 soft(vec3 n){ return dec(textureLod(uSoft,sky(n),0.).rgb)*.30; }
const vec3 LAMP=vec3(62.,50.,36.);

// how much of a disc lamp a ball at c hides from p
float ballHides(vec3 p,vec3 c,vec3 L,float dl){
  vec3 b=c-p; float db=length(b), aB=asin(min(R/db,1.)), aL=LR*L.y/(dl*dl);
  float a=acos(clamp(dot(b,L)/(db*dl),-1.,1.));
  float k=aB/aL; return (1.-smoothstep(abs(aB-aL),aB+aL,a))*min(1.,k*k);
}
// the same for the cue, a thin tapered rod
float cueHides(vec3 p,vec3 L,float dl){
  vec3 d=L/dl, e=uCueB-uCueA; float len=length(e); e/=len;
  vec3 w=uCueA-p, c=cross(d,e); float cl=max(length(c),1e-4);
  float dist=abs(dot(w,c))/cl;
  float de=dot(d,e), dw=dot(d,w), ew=dot(e,w), q=max(1.-de*de,1e-4);
  float s=(de*dw-ew)/q, t=(dw-de*ew)/q;
  if(t<0.) return 0.;
  float rc=mix(.0062,.0145,clamp(s/len,0.,1.)), pen=LR*t/dl+.0008;
  float ends=smoothstep(-pen,pen,s)*smoothstep(-pen,pen,len-s);
  return (1.-smoothstep(max(rc-pen,0.),rc+pen,dist))*min(1.,rc/pen*1.3)*ends;
}
vec3 lampOne(vec3 p,vec3 n,int i,out vec3 L,out float dl){
  L=lampPos(i)-p; dl=length(L);
  return LAMP*(PI*LR*LR)*max(dot(n,L),0.)*max(L.y,0.)/(dl*dl*dl*dl);
}
vec3 lampLight(vec3 p,vec3 n){
  vec3 s=vec3(0.),L; float dl;
  for(int i=0;i<3;i++) s+=lampOne(p,n,i,L,dl);
  return s;
}
vec3 lampLightCue(vec3 p,vec3 n){
  vec3 s=vec3(0.),L; float dl;
  for(int i=0;i<3;i++){ vec3 e=lampOne(p,n,i,L,dl); if(uCueOn>.5) e*=1.-cueHides(p,L,dl); s+=e; }
  return s;
}
// lamps seen along a ray, blurred by the surface's roughness
vec3 lampSeen(vec3 p,vec3 r,float blur){
  if(r.y<=.02||p.y>LY) return vec3(0.);
  float t=(LY-p.y)/r.y; vec2 q=p.xz+r.xz*t; vec3 s=vec3(0.);
  float b=blur*t+.004, k=LR*LR/((LR+b)*(LR+b));
  for(int i=0;i<3;i++){ float d=distance(q,lampPos(i).xz); s+=LAMP*k*(1.-smoothstep(LR-min(b,LR),LR+b,d))*mix(1.5,.75,smoothstep(0.,LR,d)); }
  return s;
}
float fres(float c,float f0){ return f0+(1.-f0)*pow(1.-clamp(c,0.,1.),5.); }
vec3 finish(vec3 c){
  c*=1.18*(1.-.22*pow(length(gl_FragCoord.xy/uRes-.5)*1.35,2.4));
  c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;           // ACES filmic
  c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);
  c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;
  c=pow(clamp(c,0.,1.),vec3(1./2.2));
  return c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
}
`;

const VERT = /* glsl */`
varying vec3 vP, vN; varying vec2 vUv;
void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vN=normalize(mat3(modelMatrix)*normal); vUv=uv; gl_Position=projectionMatrix*viewMatrix*p; }`;

// ---- textures painted once at start ------------------------------------
function canvasTex(w, h, paint, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d', { willReadFrequently: true }), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
  return Object.assign(t, opts);
}
const wrapNoise = (w, h) => { const a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return a; };
function blurWrap(a, w, h, rx, ry) {
  const o = new Float32Array(a.length), t = new Float32Array(a.length);
  for (let y = 0; y < h; y++) { let s = 0; for (let k = -rx; k <= rx; k++) s += a[y * w + ((k + w) % w)];
    for (let x = 0; x < w; x++) { t[y * w + x] = s / (2 * rx + 1); s += a[y * w + ((x + rx + 1) % w)] - a[y * w + ((x - rx + w) % w)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let k = -ry; k <= ry; k++) s += t[((k + h) % h) * w + x];
    for (let y = 0; y < h; y++) { o[y * w + x] = s / (2 * ry + 1); s += t[((y + ry + 1) % h) * w + x] - t[((y - ry + h) % h) * w + x]; } }
  let m = 0, v = 0; for (const q of o) m += q; m /= o.length; for (const q of o) v += (q - m) ** 2; v = Math.sqrt(v / o.length) || 1;
  for (let i = 0; i < o.length; i++) o[i] = (o[i] - m) / v; return o;
}
function clothTex() { // r: fibres, g: weave slubs, b: broad wear
  return canvasTex(512, 512, (g, w, h) => {
    const a = blurWrap(wrapNoise(w, h), w, h, 5, 0), b = blurWrap(wrapNoise(w, h), w, h, 0, 5), c = blurWrap(wrapNoise(w, h), w, h, 1, 1), d = blurWrap(blurWrap(wrapNoise(w, h), w, h, 40, 40), w, h, 30, 30);
    const im = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { im.data[i * 4] = 128 + 26 * (a[i] + b[i]); im.data[i * 4 + 1] = 128 + 40 * c[i]; im.data[i * 4 + 2] = 128 + 45 * d[i]; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0);
  });
}
function woodTex() { // r: figure, g: pores
  return canvasTex(1024, 256, (g, w, h) => {
    const warp = blurWrap(blurWrap(wrapNoise(w, h), w, h, 90, 14), w, h, 60, 10), s = blurWrap(wrapNoise(w, h), w, h, 120, 1), p = blurWrap(wrapNoise(w, h), w, h, 14, 0);
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, ring = Math.sin((y / h * 7 * 2 * Math.PI) + warp[i] * 2.6);
      im.data[i * 4] = 128 + 45 * ring * 0.7 + 26 * s[i]; im.data[i * 4 + 1] = 255 * (p[i] > 1.25 ? 0.45 : 1); im.data[i * 4 + 2] = 0; im.data[i * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
}
const numberTex = () => canvasTex(1024, 1024, g => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  for (let i = 1; i < 16; i++) { const x = (i % 4) * 256 + 128, y = (i >> 2) * 256 + 128; g.font = `700 ${i > 9 ? 150 : 172}px "Barlow Semi Condensed", Arial, sans-serif`;
    const m = g.measureText(i); g.fillText(i, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    if (i === 6 || i === 9) g.fillRect(x - 38, y + 74, 76, 11); }
}, { flipY: false, wrapS: T.ClampToEdgeWrapping, wrapT: T.ClampToEdgeWrapping });

// ---- shapes --------------------------------------------------------------
const quad = (pos, a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
function soup(pos) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); return g; }

function cushionGeo() {
  // section from the bed, round the nose, to the wood: [depth behind the nose, height]
  const prof = [[0.016, 0.0], [0.004, 0.0275], [0.0011, 0.0315], [0, 0.0345], [0.0006, 0.0372], [0.0026, 0.0388], [0.007, 0.0397], [CUSHION, RAIL_Y - 0.0005]];
  const pos = [], nor = [];
  for (const c of CUSHIONS) {
    const at = (p, q, [d, y]) => { const k = d / CUSHION; return [p[0] + (q[0] - p[0]) * k, y, p[1] + (q[1] - p[1]) * k]; };
    const A = prof.map(s => at(c.a, c.a2, s)), B = prof.map(s => at(c.b, c.b2, s));
    // smooth normals along the section
    const seg = prof.slice(1).map((s, i) => { const d = s[0] - prof[i][0], y = s[1] - prof[i][1], l = Math.hypot(d, y); return [-y / l, d / l]; });
    const ns = prof.map((_, i) => { const p = seg[Math.max(0, i - 1)], q = seg[Math.min(seg.length - 1, i)], x = p[0] + q[0], y = p[1] + q[1], l = Math.hypot(x, y); return [c.n[0] * x / l, y / l, c.n[1] * x / l]; });
    const flip = (c.b[0] - c.a[0]) * c.n[1] - (c.b[1] - c.a[1]) * c.n[0] > 0;
    const tri = (p, q, r, a, b, d) => { if (flip) { pos.push(...p, ...q, ...r); nor.push(...a, ...b, ...d); } else { pos.push(...p, ...r, ...q); nor.push(...a, ...d, ...b); } };
    for (let i = 0; i < prof.length - 1; i++) { tri(A[i], B[i], B[i + 1], ns[i], ns[i], ns[i + 1]); tri(A[i], B[i + 1], A[i + 1], ns[i], ns[i + 1], ns[i + 1]); }
    for (const [E, p, q, w] of [[A, c.a, c.a2, 1], [B, c.b, c.b2, -1]]) {   // facings into the pocket
      const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); let n = [dz / l, 0, -dx / l];
      const mx = (c.a[0] + c.b[0]) / 2 - p[0], mz = (c.a[1] + c.b[1]) / 2 - p[1]; if (n[0] * mx + n[2] * mz > 0) n = [-n[0], 0, -n[2]];
      const foot = at(p, q, [CUSHION, 0]);
      for (let i = 0; i < E.length - 1; i++) { pos.push(...foot, ...E[i], ...E[i + 1]); nor.push(...n, ...n, ...n); }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); return g;
}

// Outline of a rectangle joined with the pocket circles, walked by angle from the table's centre
function outline(hx, hz, grow) {
  const angles = new Set();
  const add = (x, z) => angles.add(Math.atan2(z, x));
  for (let i = 0; i <= 60; i++) { const k = i / 30 - 1; add(hx * k, hz); add(hx * k, -hz); add(hx, hz * k); add(-hx, hz * k); }
  for (const p of POCKETS) for (let i = 0; i < 72; i++) { const a = i / 72 * 6.28319; add(p.x + (p.r + grow) * Math.cos(a), p.z + (p.r + grow) * Math.sin(a)); }
  return [...angles].sort((a, b) => a - b).map(a => {
    const dx = Math.cos(a), dz = Math.sin(a); let t = Math.min(hx / Math.max(1e-9, Math.abs(dx)), hz / Math.max(1e-9, Math.abs(dz)));
    for (const p of POCKETS) { const q = p.x * dx + p.z * dz, h = (p.r + grow) ** 2 - (p.x * p.x + p.z * p.z - q * q); if (q > 0 && h > 0) t = Math.max(t, q + Math.sqrt(h)); }
    return [dx * t, dz * t];
  });
}
function railGeo() {
  const inner = outline(HX + CUSHION, HZ + CUSHION, 0.004), pos = [], rad = 0.05, bev = 0.012;
  const rr = (inset, a) => { // rounded outer edge along angle a
    const hx = OX - inset, hz = OZ - inset, r = rad - inset * 0.5, dx = Math.cos(a), dz = Math.sin(a); let lo = 0, hi = 3;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2, x = Math.abs(dx * m), z = Math.abs(dz * m), qx = Math.max(0, x - hx + r), qz = Math.max(0, z - hz + r); (x > hx || z > hz || Math.hypot(qx, qz) > r) ? hi = m : lo = m; }
    return [dx * lo, dz * lo]; };
  const rows = [[bev, RAIL_Y], [bev * 0.45, RAIL_Y - bev * 0.12], [bev * 0.12, RAIL_Y - bev * 0.45], [0, RAIL_Y - bev], [0, -0.03], [0.012, -0.045], [0.02, -0.05], [0.02, -0.2]];
  const ring = inner.map(([x, z]) => Math.atan2(z, x)), n = inner.length, outer = rows.map(([i]) => ring.map(a => rr(i, a)));
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, P = (r, k) => [outer[r][k][0], rows[r][1], outer[r][k][1]], I = (k, y) => [inner[k][0], y, inner[k][1]];
    quad(pos, I(i, RAIL_Y), I(j, RAIL_Y), P(0, j), P(0, i));
    quad(pos, I(j, RAIL_Y), I(i, RAIL_Y), I(i, -0.03), I(j, -0.03));
    for (let r = 0; r < rows.length - 1; r++) quad(pos, P(r, i), P(r, j), P(r + 1, j), P(r + 1, i)); }
  return soup(pos);
}
function legsGeo() {
  const pos = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = sx * (OX - 0.13), cz = sz * (OZ - 0.2), ring = (y, r) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + a * r, y, cz + b * r]);
    const lv = [[-0.18, 0.075], [-0.24, 0.075], [-0.26, 0.06], [-0.7, 0.045], [-0.72, 0.06], [FLOOR, 0.06]].map(([y, r]) => ring(y, r));
    for (let i = 0; i < lv.length - 1; i++) for (let k = 0; k < 4; k++) quad(pos, lv[i][k], lv[i][(k + 1) % 4], lv[i + 1][(k + 1) % 4], lv[i + 1][k]);
  }
  return soup(pos);
}

// ---- the renderer ---------------------------------------------------------
export async function createView(canvas, base = '') {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
  gl.outputColorSpace = T.LinearSRGBColorSpace; gl.toneMapping = T.NoToneMapping; gl.setClearColor(0x050404); // shaders finish their own colour
  const load = (u, mip) => new T.TextureLoader().loadAsync(base + u).then(t => Object.assign(t, { flipY: false, wrapS: T.RepeatWrapping, generateMipmaps: mip, minFilter: mip ? T.LinearMipmapLinearFilter : T.LinearFilter }));
  const [uRoom, uSoft] = await Promise.all([load('assets/room.jpg', true), load('assets/room-diffuse.png', false)]);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(42, 1, 0.03, 40);
  const shared = {
    uRoom: { value: uRoom }, uSoft: { value: uSoft }, uBalls: { value: Array.from({ length: 16 }, () => new T.Vector4(0, -9, 0, 0)) },
    uCueA: { value: new T.Vector3() }, uCueB: { value: new T.Vector3(0, 0, 1) }, uCueOn: { value: 0 }, uCloth: { value: new T.Vector3(...CLOTHS.green) }, uRes: { value: new T.Vector2(1, 1) },
    uFabric: { value: clothTex() }, uWood: { value: woodTex() }, uNum: { value: numberTex() },
    uCol: { value: COLORS.map(c => { const k = new T.Color(c); return new T.Vector3(k.r, k.g, k.b); }) },
  };
  const mat = (frag, o = {}) => new T.ShaderMaterial({ uniforms: shared, vertexShader: o.vert || VERT, fragmentShader: LIB + 'varying vec3 vP, vN; varying vec2 vUv;\n' + frag, ...o.opts });
  const add = (g, m) => { const x = new T.Mesh(g, m); x.frustumCulled = false; x.matrixAutoUpdate = false; scene.add(x); return x; };

  // cloth: bed and cushions
  const clothMat = mat(/* glsl */`uniform sampler2D uFabric;
  void main(){
    vec3 n=normalize(vN), v=normalize(cameraPosition-vP);
    vec2 q=vP.xz+vP.y*vec2(.7,.9);
    vec3 a=texture2D(uFabric,q*8.).rgb-.5, b=texture2D(uFabric,mat2(.8,.6,-.6,.8)*q*2.9).rgb-.5, w=texture2D(uFabric,q*.42).rgb-.5;
    float bed=1.-smoothstep(.0005,.002,vP.y);
    float d=min(min(abs(HX-abs(vP.x)),abs(HZ-abs(vP.z))),1.);
    float ao=mix(1.,.42+.58*smoothstep(-.006,.05,d),bed), under=mix(smoothstep(-.004,.030,vP.y)*.75+.25,mix(.35,1.,smoothstep(-.012,.012,d)),bed);
    vec3 alb=uCloth*(1.+a.r*.55+a.g*.30+b.g*.28+w.b*.20);
    alb=mix(alb,alb*.86+.018,smoothstep(.1,.6,w.b+b.b*.5)*.22);                          // chalk and wear
    float spot=smoothstep(.0052,.0042,length(vP.xz-vec2(0.,HZ*.5)))*bed; alb=mix(alb,vec3(.012),spot*.85);
    n=normalize(n+vec3(a.r,0.,a.g)*.16);
    vec3 E=lampLightCue(vP,n)*under+PI*soft(n)*ao;
    float rim=pow(1.-max(dot(n,v),0.),3.);
    vec3 c=E/PI*(alb+(uCloth*.5+.02)*rim*.55);                                            // light caught in the nap
    gl_FragColor=vec4(finish(c),1.);
  }`);
  // the bed is a fine fan from the centre out to the pocket edges
  { const pts = bedOutline(), pos = []; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; pos.push(0, 0, 0, q[0], 0, q[1], p[0], 0, p[1]); }
    add(soup(pos), clothMat); }
  clothMat.side = T.DoubleSide;
  add(cushionGeo(), clothMat);

  // wood
  const woodFn = /* glsl */`uniform sampler2D uWood;
  vec3 wood(vec2 g,vec3 dark,vec3 lite){ vec2 t=texture2D(uWood,g).rg; float k=clamp(t.r,0.,1.); return mix(dark,lite,k*k*1.25)*(.55+.45*t.g); }
  vec3 varnish(vec3 alb,vec3 p,vec3 n,vec3 v,float ao,float blur){
    vec3 r=reflect(-v,n); float F=fres(dot(n,v),.045);
    return alb*(lampLightCue(p,n)*ao/PI+soft(n)*ao)+F*(lampSeen(p,r,blur)*.5+room(r,3.)*ao);
  }`;
  const railMat = mat(woodFn + /* glsl */`
  void main(){
    vec3 n=normalize(vN), v=normalize(cameraPosition-vP); vec2 a=abs(vP.xz);
    float m=(a.x-OX)-(a.y-OZ); bool side=m>0.;
    vec2 g=side?vec2(vP.z*.62+(vP.x>0.?.37:.11),(a.x+vP.y)*2.6):vec2(vP.x*.62+(vP.z>0.?.71:.52),(a.y+vP.y)*2.6);
    vec3 alb=wood(g,vec3(.030,.009,.004),vec3(.215,.075,.026));
    float top=smoothstep(.7,.95,n.y);
    alb*=mix(1.,.45+.55*smoothstep(.0003,.0013,abs(m)*.707),top);
    // inlaid pearl sights, eight to a long rail
    float mid=${f(CUSHION + RAIL_W * 0.52)}; vec2 s; if(side) s=vec2(a.x-HX-mid,(fract(a.y/(HZ*.25)+.5)-.5)*HZ*.25); else s=vec2(a.y-HZ-mid,(fract(a.x/(HX*.5)+.5)-.5)*HX*.5);
    float idx=side?floor(a.y/(HZ*.25)+.5):floor(a.x/(HX*.5)+.5), ok=side?step(.5,idx)*step(idx,3.5):step(idx,1.5);
    float e=abs(s.x)/.0085+abs(s.y)/.0042, aa=fwidth(e)+.02;
    alb=mix(alb,vec3(.62,.60,.54)*(.85+.3*sin(s.x*900.+s.y*500.+dot(v,vec3(9.,4.,7.)))),(1.-smoothstep(1.-aa,1.+aa,e))*top*ok);
    float ao=vP.y<.02?mix(.25,1.,smoothstep(-.2,.02,vP.y)):1.;
    gl_FragColor=vec4(finish(varnish(alb,vP,n,v,ao,.13)),1.);
  }`, { opts: { side: T.DoubleSide } });
  add(railGeo(), railMat); add(legsGeo(), railMat);

  // pocket liners and leather collars
  const leather = mat(/* glsl */`uniform sampler2D uFabric;
  void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vP); if(dot(n,v)<0.) n=-n; float k=texture2D(uFabric,(vP.xz+vP.yy*1.3)*7.).g-.5; n=normalize(n+k*.22);
    float dep=smoothstep(-.09,.03,vP.y); vec3 r=reflect(-v,n);
    vec3 c=vec3(.017,.014,.012)*(1.+k)*(lampLight(vP,n)/PI+soft(n))*dep*dep+fres(dot(n,v),.04)*dep*dep*(lampSeen(vP,r,.32)*.7+room(r,5.)*.6);
    gl_FragColor=vec4(finish(c),1.); }`, { opts: { side: T.DoubleSide } });
  for (const p of POCKETS) {
    const cyl = new T.CylinderGeometry(p.r, p.r * 0.86, 0.2, 48, 1, true).translate(p.x, -0.1, p.z), cap = new T.CircleGeometry(p.r, 32).rotateX(-Math.PI / 2).translate(p.x, -0.19, p.z);
    add(cyl, leather); add(cap, leather);
    // collar: a rounded lip on the wood side only
    const face = Math.atan2(p.corner ? Math.sign(p.z) : 0, Math.sign(p.x)), half = p.corner ? 2.18 : 1.62, pos = [], N = 44, S = 10, w = 0.0085;
    const at = (i, k) => { const a = face - half + 2 * half * i / N, b = Math.PI * 1.25 * k / S - 0.35, rr = p.r + w * 0.62 - Math.cos(b) * w; return [p.x + Math.cos(a) * rr, RAIL_Y + 0.0005 + Math.sin(b) * w * 0.62, p.z + Math.sin(a) * rr]; };
    const wall = i => { const a = face - half + 2 * half * i / N; return [p.x + Math.cos(a) * p.r, -0.01, p.z + Math.sin(a) * p.r]; };
    for (let i = 0; i < N; i++) { for (let k = 0; k < S; k++) quad(pos, at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)); quad(pos, wall(i), at(i, 0), at(i + 1, 0), wall(i + 1)); }
    add(soup(pos), leather);
  }

  // soft shadows and contact darkening, one small patch of cloth per ball
  const patch = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shadowMat = mat(/* glsl */`flat varying int vId;
  void main(){
    vec3 p=vec3(vP.x,0.,vP.z), n=vec3(0.,1.,0.), c=uBalls[vId].xyz, b=c-p, A=soft(n)*PI, sum=A, lit=vec3(0.), L; float dl;
    float d2=max(dot(b,b),R*R*.9);
    lit=A*(1.-clamp(b.y/sqrt(d2)*R*R/d2,0.,.97));
    for(int i=0;i<3;i++){ vec3 e=lampOne(p,n,i,L,dl); sum+=e; lit+=e*(1.-ballHides(p,c,L,dl)); }
    vec2 u=abs(vUv-.5)*2.; float edge=1.-smoothstep(.8,1.,max(u.x,u.y));
    gl_FragColor=vec4(pow(mix(vec3(1.),lit/sum,edge),vec3(.62)),1.);
  }`, { vert: /* glsl */`uniform vec4 uBalls[16]; varying vec3 vP,vN; varying vec2 vUv; flat varying int vId;
  void main(){ vec4 c=uBalls[gl_InstanceID]; vId=gl_InstanceID; vUv=uv; vN=vec3(0.,1.,0.); vP=vec3(c.x,.0009,c.z)+position*(.34*c.w); vP.y=.0009; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    opts: { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.ZeroFactor, blendEquation: T.AddEquation, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 } });
  const shadows = new T.InstancedMesh(patch, shadowMat, 16); shadows.frustumCulled = false; shadows.renderOrder = 2; scene.add(shadows);

  // balls
  const ballMat = mat(/* glsl */`uniform sampler2D uNum; uniform vec3 uCol[9]; flat varying int vId; varying vec3 vL;
  vec3 base(int id){ return uCol[id>8?id-8:id]; }
  vec3 paint(int id,vec3 o){
    vec3 ivory=uCol[0], c=base(id); if(id==0){ return ivory; }
    float w=fwidth(o.y)*.75+.002; if(id>8) c=mix(c,ivory,smoothstep(.53-w,.53+w,abs(o.y)));
    float side=o.x>0.?1.:-1.; vec2 q=vec2(-o.z*side,-o.y); float r=length(q), wr=fwidth(r)*.75+.002;
    float disc=(1.-smoothstep(.40-wr,.40+wr,r));
    vec2 g=(vec2(float(id%4),float(id/4))+.5+clamp(q/.40*.40,-.48,.48))/4.;
    float ink=texture2D(uNum,g).r;
    return mix(c,mix(vec3(.012),ivory,ink),disc);
  }
  void main(){
    vec3 C=uBalls[vId].xyz, n=normalize(vP-C), v=normalize(cameraPosition-vP); vec3 p=C+n*R, r=reflect(-v,n);
    vec3 alb=paint(vId,normalize(vL)); alb*=alb*.12+.88;
    // everything the ball's own surface can see: other balls first
    float best=1e9; int hit=-1; float open=1.; vec3 shade[3]; shade[0]=vec3(1.);shade[1]=vec3(1.);shade[2]=vec3(1.);
    vec3 L[3]; float dl[3]; vec3 e[3]; for(int i=0;i<3;i++) e[i]=lampOne(p,n,i,L[i],dl[i]);
    for(int i=0;i<16;i++){
      if(i==vId||uBalls[i].w<.5) continue;
      vec3 o=uBalls[i].xyz-p; float d2=dot(o,o); if(d2>.36) continue;
      open-=max(dot(n,o),0.)*R*R/(d2*sqrt(d2))*.8;
      for(int k=0;k<3;k++) if(dot(o,L[k])>0.&&d2<.03) shade[k]*=1.-ballHides(p,uBalls[i].xyz,L[k],dl[k]);
      float b=dot(o,r), h=R*R-d2+b*b; if(b>0.&&h>0.){ float t=b-sqrt(h); if(t<best){ best=t; hit=i; } }
    }
    vec3 E=vec3(0.); for(int k=0;k<3;k++) E+=e[k]*shade[k];
    if(uCueOn>.5&&vId==0) E*=1.-.5*cueHides(p,L[1],dl[1]);
    bool sunk=C.y<R-.002; float dark=sunk?smoothstep(-.10,R,p.y):1.;
    // light thrown up by the cloth, dimmed where the ball shades it
    float low=clamp(.5-.5*n.y,0.,1.), gap=clamp((p.y)/(2.*R),0.,1.);
    vec3 up=vec3(0.,1.,0.); vec3 Ec=(lampLight(vec3(p.x,0.,p.z),up)/PI+soft(up));
    vec3 col=alb*(E/PI+soft(n)*max(open,.2)*(1.-low*.85)+Ec*uCloth*1.5*low*(.12+.88*gap));
    // reflection
    vec3 S;
    if(hit>=0){ vec3 q=p+r*best, m=normalize(q-uBalls[hit].xyz); vec3 hc=hit>8&&abs(m.y)>.6?uCol[0]:base(hit); float lw=clamp(.5-.5*m.y,0.,1.);
      S=hc*(lampLight(q,m)/PI+soft(m)*(1.-lw*.8)+Ec*uCloth*lw*.8); S+=lampSeen(q,reflect(r,m),0.)*fres(dot(-r,m),.045); }
    else if(r.y<0.){
      float t=-p.y/r.y; vec3 q=p+r*t; vec2 o=abs(q.xz)-vec2(HX,HZ);
      if(max(o.x,o.y)<0.){ vec3 b=C-q; float d2=dot(b,b); S=(lampLight(q,up)/PI+soft(up))*uCloth*(1.-clamp(b.y*R*R/(d2*sqrt(d2)),0.,.95)*.9); }
      else if(max(o.x,o.y)<.30) S=uCloth*Ec*.45; else S=room(r,3.)*.4;
    } else {
      // rays that skim low meet a cushion before they meet the room
      vec2 k=(sign(r.xz)*vec2(HX,HZ)-p.xz)/r.xz; float t=min(k.x,k.y), y=p.y+r.y*t;
      S=y<.043?uCloth*Ec*.7:y<.052?vec3(.05,.02,.01):room(r,0.)*1.3+lampSeen(p,r,0.);
    }
    float F=fres(dot(n,v),.05);
    col=col*(1.-F)+S*F;
    col+=lampSeen(p,r,.10)*.0016*alb;
    gl_FragColor=vec4(finish(col*dark),1.);
  }`, { vert: /* glsl */`varying vec3 vP,vN,vL; varying vec2 vUv; flat varying int vId;
  void main(){ vId=gl_InstanceID; vL=position; vUv=uv; vec4 p=instanceMatrix*vec4(position*${f(R)},1.); vP=p.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*p; }` });
  const balls = new T.InstancedMesh(new T.SphereGeometry(1, 56, 36), ballMat, 16); balls.frustumCulled = false; balls.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(balls);

  // cue: z runs from tip (0) to butt (1.45)
  const cueMat = mat(woodFn + /* glsl */`varying float vZ;
  void main(){
    vec3 n=normalize(vN), v=normalize(cameraPosition-vP); vec3 alb; float gl=.05; float a=vUv.x;
    if(vZ<.007){ alb=vec3(.07,.22,.42); gl=.9; } else if(vZ<.030){ alb=vec3(.62,.60,.54); }
    else if(vZ<.74) alb=wood(vec2(vZ*.5,a*.55),vec3(.36,.22,.10),vec3(.60,.41,.21));
    else if(vZ<.752) alb=vec3(.55,.42,.18);
    else { float pt=abs(fract(a*4.)-.5)*2.; float reach=.80+.20*(1.-pt); alb=vZ<reach?wood(vec2(vZ*.5,a*.55),vec3(.30,.17,.08),vec3(.50,.32,.15)):wood(vec2(vZ*.8,a),vec3(.012,.006,.004),vec3(.10,.030,.016));
      if(abs(vZ-reach)<.0025) alb=vec3(.55,.52,.45); if(vZ>1.06&&vZ<1.34){ float w=sin(vZ*2600.); alb=vec3(.018)*(1.2+.5*w); gl=.3; } if(vZ>1.42) alb=vec3(.02); }
    gl_FragColor=vec4(finish(alb*(lampLight(vP,n)/PI+soft(n))+fres(dot(n,v),.045)*(lampSeen(vP,reflect(-v,n),gl)+room(reflect(-v,n),3.))*(gl>.5?.1:1.)),1.);
  }`, { vert: /* glsl */`varying vec3 vP,vN; varying vec2 vUv; varying float vZ; void main(){ vec4 p=modelMatrix*vec4(position,1.); vZ=position.z; vP=p.xyz; vN=normalize(mat3(modelMatrix)*normal); vUv=uv; gl_Position=projectionMatrix*viewMatrix*p; }` });
  const cueGeo = new T.LatheGeometry([[0, 0], [0.0045, 0.0006], [0.006, 0.003], [0.0062, 0.03], [0.0068, 0.3], [0.0105, 0.75], [0.0145, 1.42], [0.0135, 1.448], [0, 1.45]].map(p => new T.Vector2(...p)), 28).rotateX(Math.PI / 2);
  const cue = new T.Mesh(cueGeo, cueMat); cue.frustumCulled = false; scene.add(cue);

  // lamps on their bar
  const rig = new T.Group(); scene.add(rig);
  const lampMat = mat(/* glsl */`void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-vP); bool in_=dot(n,v)<0.; if(in_) n=-n; vec3 r=reflect(-v,n);
    vec3 c=in_?vec3(1.6,1.35,1.0):vec3(.008,.035,.022)*(soft(n)*3.+.4)+fres(dot(n,v),.05)*room(r,1.)*1.6; gl_FragColor=vec4(finish(c),1.); }`, { opts: { side: T.DoubleSide } });
  const glow = mat(`void main(){ gl_FragColor=vec4(finish(vec3(12.,10.,7.5)),1.); }`, { opts: { side: T.DoubleSide } });
  const brass = mat(/* glsl */`void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-vP),r=reflect(-v,n); gl_FragColor=vec4(finish(vec3(.8,.56,.24)*(room(r,2.)*1.4+.02)),1.); }`);
  for (const z of LAMPS) {
    rig.add(new T.Mesh(new T.LatheGeometry([[LAMP_R + 0.012, 0], [LAMP_R + 0.008, 0.02], [0.13, 0.075], [0.07, 0.12], [0.035, 0.14], [0.03, 0.17], [0, 0.175]].map(p => new T.Vector2(...p)), 48).translate(0, LAMP_Y - 0.01, z), lampMat));
    rig.add(new T.Mesh(new T.CircleGeometry(LAMP_R * 0.97, 40).rotateX(Math.PI / 2).translate(0, LAMP_Y + 0.004, z), glow));
    rig.add(new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.1, 12).translate(0, LAMP_Y + 0.21, z), brass));
  }
  rig.add(new T.Mesh(new T.CylinderGeometry(0.011, 0.011, 1.95, 16).rotateX(Math.PI / 2).translate(0, LAMP_Y + 0.26, 0), brass));
  for (const z of [-0.6, 0.6]) rig.add(new T.Mesh(new T.CylinderGeometry(0.004, 0.004, 2.2, 8).translate(0, LAMP_Y + 1.36, z), brass));

  // the room: the photograph, with its lower half laid flat as the floor the table stands on
  const roomMat = mat(/* glsl */`void main(){
    vec3 d=normalize(vP-cameraPosition), o=cameraPosition, eye=vec3(0.,FLOOR+1.6,0.); vec3 s; float dim=1.;
    float t=(FLOOR-o.y)/min(d.y,-1e-4); vec3 g=o+d*t; float r=length(g.xz);
    if(d.y<0.&&r<9.){ s=normalize(g-eye); vec2 q=max(abs(g.xz)-vec2(OX-.1,OZ-.1),0.); dim=.16+.84*smoothstep(0.,1.1,length(q)); }
    else { vec3 oc=o-eye; float b=dot(oc,d); s=normalize(oc+d*(-b+sqrt(b*b-dot(oc,oc)+81.))); }
    vec3 c=room(s,1.2)*dim; c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.1)*vec3(1.05,.95,.84)*.62;
    gl_FragColor=vec4(finish(c),1.); }`, { opts: { side: T.BackSide, depthWrite: false } });
  const dome = new T.Mesh(new T.SphereGeometry(20, 32, 20), roomMat); dome.frustumCulled = false; dome.renderOrder = -1; scene.add(dome);

  // aiming marks, drawn flat on the cloth
  const mark = (geo, op) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide })); m.renderOrder = 3; m.visible = false; scene.add(m); return m; };
  const strip = () => new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  const marks = { line: mark(strip(), 0.62), ghost: mark(new T.RingGeometry(R - 0.0017, R, 48).rotateX(-Math.PI / 2), 0.85), obj: mark(strip(), 0.8), tan: mark(strip(), 0.35), hand: mark(new T.RingGeometry(R * 1.45, R * 1.62, 56).rotateX(-Math.PI / 2), 0.7) };
  const lay = (m, x, z, dx, dz, len) => { m.visible = len > 0.002; m.position.set(x, 0.0022, z); m.rotation.y = Math.atan2(dx, dz); m.scale.set(0.0028, 1, Math.max(len, 0.002)); };

  const M4 = new T.Matrix4(), V = new T.Vector3(), Q = new T.Quaternion(), ONE = new T.Vector3(1, 1, 1), Z = new T.Vector3(0, 0, 1);
  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), -R);
  let W = 1, H = 1;

  return {
    camera, marks, lay,
    resize(w, h, dpr) { W = w; H = h; gl.setPixelRatio(dpr); gl.setSize(w, h, false); gl.getDrawingBufferSize(shared.uRes.value); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    setCloth(name) { shared.uCloth.value.set(...(CLOTHS[name] || CLOTHS.green)); },
    setBalls(bs) {
      for (let i = 0; i < 16; i++) {
        const b = bs.find(q => q.id === i), on = b && b.state !== 'gone', u = shared.uBalls.value[i];
        if (on) { u.set(b.x, b.y, b.z, b.state === 'on' ? 1 : 0); M4.compose(V.set(b.x, b.y, b.z), Q.set(...b.q), ONE); }
        else { u.set(0, -9, 0, 0); M4.makeTranslation(0, -9, 0); }
        balls.setMatrixAt(i, M4);
      }
      balls.instanceMatrix.needsUpdate = true;
    },
    // tip position and direction of the stroke; elev lifts the butt over the rail
    setCue(on, x, y, z, dx, dz, elev) {
      cue.visible = on; shared.uCueOn.value = on ? 1 : 0; if (!on) return;
      const c = Math.cos(elev), s = Math.sin(elev); V.set(-dx * c, s, -dz * c);
      cue.position.set(x, y, z); cue.quaternion.setFromUnitVectors(Z, V);
      shared.uCueA.value.set(x, y, z); shared.uCueB.value.set(x + V.x * 1.45, y + V.y * 1.45, z + V.z * 1.45);
    },
    pick(px, py) { ray.setFromCamera({ x: px / W * 2 - 1, y: 1 - py / H * 2 }, camera); return ray.ray.intersectPlane(plane, V) ? { x: V.x, z: V.z } : null; },
    render() { rig.visible = camera.position.y < LAMP_Y - 0.12; gl.render(scene, camera); },
    info: () => gl.info.render,
  };
}

function bedOutline() {
  // rectangle under the cushions, with bites taken out where the pockets are
  const hx = HX + 0.025, hz = HZ + 0.025, set = new Set(), add = (x, z) => set.add(Math.atan2(z, x));
  for (let i = 0; i <= 80; i++) { const k = i / 40 - 1; add(hx * k, hz); add(hx * k, -hz); add(hx, hz * k); add(-hx, hz * k); }
  for (const p of POCKETS) { const d = Math.hypot(p.x, p.z), a0 = Math.atan2(p.z, p.x), w = Math.asin(p.r / d); for (let i = 0; i <= 40; i++) { let a = a0 + w * Math.sin((i / 20 - 1) * Math.PI / 2) * 0.9999; if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; set.add(a); } }
  return [...set].sort((a, b) => a - b).map(a => {
    const dx = Math.cos(a), dz = Math.sin(a); let t = Math.min(hx / Math.max(1e-9, Math.abs(dx)), hz / Math.max(1e-9, Math.abs(dz)));
    for (const p of POCKETS) { const q = p.x * dx + p.z * dz, h = p.r * p.r - (p.x * p.x + p.z * p.z - q * q); if (q > 0 && h > 0) t = Math.min(t, q - Math.sqrt(h)); }
    return [dx * t, dz * t];
  });
}

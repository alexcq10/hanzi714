// Atmosphere, sun and moon, stars, and a time-sliced volumetric cloud panorama.
import { T, G, V3, screenMat, blit, rt } from './base.js';
import { SKYFN } from './glsl.js';

// ---------- scattering, mirrored in JS so lights and sky always agree ----------
const R0 = 6371, R1 = 6471, bR = [5.5e-3, 13.0e-3, 28.0e-3], bM = 6.0e-3, bO = [0.65e-3, 1.881e-3, 0.085e-3];
const hit = (y, dy, r) => { const b = y * dy, c = y * y - r * r, d = b * b - c; return d < 0 ? -1 : -b + Math.sqrt(d); };
function depth(y, dy, n = 8) { if (hit(y, dy, R0 - 2) > 0 && dy < 0 && y * y * (1 - dy * dy) < (R0 - 2) * (R0 - 2)) return [1e3, 1e3, 1e3]; const L = hit(y, dy, R1), s = L / n; let r = 0, m = 0, o = 0; for (let i = 0; i < n; i++) { const t = (i + 0.5) * s, h = Math.max(0, Math.sqrt(y * y + t * t + 2 * y * dy * t) - R0); r += Math.exp(-h / 8) * s; m += Math.exp(-h / 1.2) * s; o += Math.max(0, 1 - Math.abs(h - 25) / 15) * s; } return [r, m, o]; }
const trans = (d, o) => bR.map((b, i) => Math.exp(-(b * (d[0] + (o ? o[0] : 0)) + bM * 1.1 * (d[1] + (o ? o[1] : 0)) + bO[i] * (d[2] + (o ? o[2] : 0)))));
export function scatter(d, sun, I = 22) {
  const y = R0 + 0.2, L = hit(y, Math.max(d.y, 0.0), R1), n = 12, mu = d.x * sun.x + d.y * sun.y + d.z * sun.z, pr = 0.0597 * (1 + mu * mu), g = 0.76, pm = 0.1194 * (1 - g * g) * (1 + mu * mu) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * mu, 1.5)); const o = [0, 0, 0], c = [0, 0, 0];
  let pt = 0; for (let i = 0; i < n; i++) { const e = Math.pow((i + 1) / n, 1.8) * L, s = e - pt, t = pt + s * 0.5; pt = e; const r = Math.sqrt(y * y + t * t + 2 * y * d.y * t), h = r - R0, dr = Math.exp(-h / 8) * s, dm = Math.exp(-h / 1.2) * s; o[0] += dr; o[1] += dm; o[2] += Math.max(0, 1 - Math.abs(h - 25) / 15) * s; const sy = (y * sun.y + t * mu) / r, tr = trans(o, depth(r, sy, 5)); for (let k = 0; k < 3; k++) c[k] += tr[k] * (bR[k] * dr * (pr + 0.028) + bM * dm * (pm + 0.012)); }
  return c.map(v => v * I);
}
const ATMO = `
const vec3 bR = vec3(5.5e-3,13.0e-3,28.0e-3), bO = vec3(.65e-3,1.881e-3,.085e-3); const float bM = 6.0e-3;
float hitS(float y, float dy, float r){ float b = y*dy, d = b*b-(y*y-r*r); return d < 0. ? -1. : -b+sqrt(d); }
vec3 dep(float y, float dy){ float q = 6369.; if(dy < 0. && y*y*(1.-dy*dy) < q*q) return vec3(1e3); float L = hitS(y,dy,6471.), s = L/5.; vec3 o = vec3(0); for(int i=0;i<5;i++){ float t = (float(i)+.5)*s, h = max(0., sqrt(y*y+t*t+2.*y*dy*t)-6371.); o += vec3(exp(-h/8.), exp(-h/1.2), max(0.,1.-abs(h-25.)/15.))*s; } return o; }
vec3 atmo(vec3 d, vec3 sun, float I){ float y = 6371.2, L = hitS(y, max(d.y,0.), 6471.), mu = dot(d,sun), pr = .0597*(1.+mu*mu), g = .76, pm = .1194*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5)); vec3 o = vec3(0), c = vec3(0); float pt = 0.;
  for(int i=0;i<12;i++){ float e = pow(float(i+1)/12.,1.8)*L, s = e-pt, t = pt+s*.5; pt = e; float r = sqrt(y*y+t*t+2.*y*d.y*t), h = r-6371., dr = exp(-h/8.)*s, dm = exp(-h/1.2)*s; o += vec3(dr, dm, max(0.,1.-abs(h-25.)/15.)*s); vec3 q = o+dep(r,(y*sun.y+t*mu)/r); c += exp(-(bR*q.x+bM*1.1*q.y+bO*q.z))*(bR*dr*(pr+.028)+bM*dm*(pm+.012)); }
  return c*I; }`;

export class Sky {
  constructor(r, vol, q) {
    this.r = r; this.tod = 8.2; this.cover = 0.46; this.q = q; this.t = 0; this.slice = 0; this.fade = 1; this.exposure = 1; this.sunVis = 1;
    this.sun = V3(); this.moon = V3(); this.light = V3(); this.night = 0; this.lowAge = 1e9;
    this.low = rt(128, 64, { wrapS: T.RepeatWrapping }); G.uSky.value = this.low.texture;
    const U = this.U = { uSunD: { value: this.sun }, uMoonD: { value: this.moon }, uOver: { value: 0 }, uVol: { value: vol }, uCover: { value: this.cover }, uA: { value: null }, uB: { value: null }, uMix: { value: 1 }, uOff: { value: 0 }, uInvVP: { value: new T.Matrix4() }, uNight: { value: 0 }, uAurora: { value: 0 }, uLightD: { value: this.light }, uLightC: { value: V3() }, uSteps: { value: q.cloudSteps }, uBow: { value: 0 } };
    this.lowMat = screenMat(`uniform vec3 uSunD, uMoonD; uniform float uOver; void main(){ float az = (vUv.x-.5)*2.*PI, el = vUv.y*vUv.y*PI*.5; vec3 d = vec3(cos(az)*cos(el), sin(el), sin(az)*cos(el));
      vec3 c = atmo(d, uSunD, 22.) + atmo(d, uMoonD, .34)*vec3(.75,.9,1.25) + vec3(.0035,.0058,.0125)*(1.15-d.y*.5); float l = dot(c, vec3(.3,.5,.2)); c = mix(c, vec3(l)*vec3(.86,.93,1.)*.62, uOver); o = vec4(c, 1.); }`, U, { head: ATMO });
    const W = q.pano, H = W / 3 | 0; this.pano = [0, 1, 2].map(() => rt(W, H, { wrapS: T.RepeatWrapping })); this.W = W; this.H = H; this.cur = 2;
    this.cloudMat = screenMat(`uniform sampler3D uVol; uniform float uCover, uOff; uniform vec3 uLightD, uLightC; uniform vec3 uAmbUp, uAmbHz; uniform int uSteps;
      const float RI = 6371.+1.5, RO = 6371.+4.3;
      float den(vec3 p, float h, bool fine){ vec3 q = p+vec3(uOff, 0., uOff*.4); float w = textureLod(uVol, vec3(q.xz*.0135, .37), 0.).b*.62+textureLod(uVol, vec3(q.zx*.041, .71), 0.).b*.38; float cv = smoothstep(.80-uCover*.62, 1.02-uCover*.40, w+.10); if(cv <= 0.) return 0.;
        float top = mix(.35, 1., cv), g = smoothstep(0., .10, h)*smoothstep(top, top*.35, h); float s = textureLod(uVol, q*.105, 0.).r; float d = sat((s*g-(1.-cv)*.62)/max(.001, 1.-(1.-cv)*.62)); if(fine && d > 0.){ float e = textureLod(uVol, q*.47+vec3(0,uOff*.4,0), 0.).g; d = sat(d-e*.34*(1.-d)*mix(.6,1.,h)); } return d*1.55; }
      float hg(float m, float g){ return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*m, 1.5)); }
      void main(){ float az = (vUv.x-.5)*2.*PI, el = vUv.y*vUv.y*PI*.5+.004; vec3 d = vec3(cos(az)*cos(el), sin(el), sin(az)*cos(el)); float y = 6371.1, b = y*d.y, t0 = -b+sqrt(b*b-y*y+RI*RI), t1 = -b+sqrt(b*b-y*y+RO*RO);
        float far = 95.; vec3 c = vec3(0); float T = 1.; float mu = dot(d, uLightD), ph = mix(hg(mu,.62), hg(mu,-.18), .42)*1.15+.045; float dist = t0;
        // thin high cirrus
        { float tc = -b+sqrt(b*b-y*y+6379.5*6379.5); vec2 p = d.xz*tc; float k = fbm2(vec2(p.x*.05+uOff*.3, p.y*.16))*fbm2(p*.021+4.); float a = smoothstep(.24,.55,k)*.42*exp(-tc*.018); c += a*(uLightC*(ph*1.6+.05)+uAmbUp*.55); T *= 1.-a; }
        vec3 cc = vec3(0); float TT = 1.;
        if(t0 < far){ t1 = min(t1, t0+22.); float s = (t1-t0)/float(uSteps), t = t0+s*h21(gl_FragCoord.xy); float ws = 0., wd = 0.;
          for(int i=0;i<uSteps;i++){ vec3 p = vec3(d.x*t, y+d.y*t, d.z*t); float r = length(p), h = (r-RI)/(RO-RI); vec3 q = vec3(p.x, r-6371., p.z); float de = den(q, h, true);
            if(de > .003){ float od = 0.; float ls = .16; vec3 lp = q; for(int j=0;j<4;j++){ lp += uLightD*ls; float lh = (lp.y-1.5)/2.8; if(lh > 1.) break; od += den(lp, lh, false)*ls; ls *= 1.9; }
              float ext = de*2.6; float be = max(exp(-od*3.4), .34*exp(-od*.9)), pw = 1.-exp(-de*7.-.25); vec3 L = uLightC*be*pw*ph*9.5 + mix(uAmbHz, uAmbUp, .35+.65*h)*(.52+.60*h); float a = exp(-ext*s); cc += TT*(1.-a)*L; ws += TT*(1.-a); wd += TT*(1.-a)*t; TT *= a; if(TT < .015) break; }
            t += s; }
          dist = ws > 0. ? wd/ws : far; float k = exp(-max(dist-6., 0.)*.034)*smoothstep(far, far*.55, t0); cc *= k; TT = mix(1., TT, k); }
        o = vec4(cc+c*TT, T*TT); }`, U);
    this.dome = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new T.RawShaderMaterial({ glslVersion: T.GLSL3, depthWrite: false, uniforms: { ...G, ...U },
      vertexShader: `in vec3 position; out vec2 vN; void main(){ vN = position.xy; gl_Position = vec4(position.xy, 1., 1.); }`,
      fragmentShader: `precision highp float; precision highp sampler2D;\n#define PI 3.14159265\n#define sat(x) clamp(x,0.,1.)\nin vec2 vN; layout(location=0) out vec4 o; uniform mat4 uInvVP; uniform vec3 uCam, uSunD, uMoonD, uSunCol; uniform sampler2D uA, uB; uniform float uMix, uNight, uTime, uAurora, uFlash, uBow, uOver;
      float h21(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); } vec3 h33(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }` + SKYFN + `
      void main(){ vec4 w = uInvVP*vec4(vN, 1., 1.); vec3 d = normalize(w.xyz/w.w-uCam); vec2 uv = skyUV(d); vec3 c = skyLow(d); float hz = smoothstep(-.02,.09,d.y);
        vec4 cl = mix(textureLod(uA,uv,0.), textureLod(uB,uv,0.), uMix); cl = mix(vec4(0,0,0,1), cl, smoothstep(-.005,.03,d.y));
        if(uNight > .01 && cl.a > .02){ float ca = cos(uTime*.0009), sa = sin(uTime*.0009); vec3 q = vec3(d.x*ca-d.y*sa, d.x*sa+d.y*ca, d.z); vec3 st = vec3(0);
          for(int k=0;k<2;k++){ float s = k==0 ? 120. : 260.; vec3 p = q*s, i = floor(p), r = h33(i+float(k)*31.); vec3 g = fract(p)-.5-(r-.5)*.6; float m = step(k==0?.968:.955, r.z); st += m*exp(-dot(g,g)*(k==0?120.:110.))*(k==0?2.4:1.0)*mix(vec3(.65,.78,1.),vec3(1.,.82,.62),r.x)*(.7+.3*sin(uTime*(2.+r.y*4.)+r.x*40.)); }
          float mw = exp(-pow(dot(q, normalize(vec3(.35,.45,.82)))*3.1,2.)); float n = vn(q.xy*9.+q.z*7.)*.6+vn(q.yz*22.)*.4; st += mw*(.018+.075*n*n)*vec3(.72,.78,1.)*1.2; st *= 1.-.75*exp(-pow(dot(q,normalize(vec3(.35,.45,.82)))*11.,2.))*vn(q.xz*14.);
          if(uAurora > .01 && d.y > .04){ vec2 p = d.xz/(d.y+.28); float a = 0.; for(int k=0;k<3;k++){ float fk = float(k); float cx = p.y+.8+fk*.34+.42*sin(p.x*1.3+uTime*.05+fk)+.2*vn(p*2.+uTime*.06); a += exp(-abs(cx)*7.)*(.35+.65*vn(vec2(p.x*9.+fk*7., uTime*.35))); } st += uAurora*a*mix(vec3(.12,.95,.62), vec3(.55,.28,.95), sat(d.y*1.7-.25))*.17; }
          c += st*uNight*hz*cl.a; }
        float ms = dot(d,uSunD); c += (smoothstep(.99990,.99996,ms)*26. + pow(sat(ms),900.)*1.1 + pow(sat(ms),90.)*.10)*uSunCol*step(-.03,uSunD.y)*hz*cl.a*(1.-uNight);
        float mm = dot(d,uMoonD); if(mm > .9992 && uNight > .02){ vec3 X = normalize(cross(uMoonD, vec3(0,0,1))), Y = cross(X,uMoonD); vec2 p = vec2(dot(d,X),dot(d,Y))/.0325; float r = dot(p,p); if(r < 1.){ float z = sqrt(1.-r); float cr = .72+.28*vn(p*3.1+4.)-.22*smoothstep(.45,.75,vn(p*2.1+9.)); c = mix(c, vec3(1.,.96,.88)*cr*1.35*(.55+.45*z), smoothstep(1.,.93,r)*cl.a*uNight); } } c += pow(sat(mm),380.)*.13*uNight*cl.a*hz*vec3(.8,.9,1.);
        if(uBow > .01){ float an = acos(clamp(dot(d,-uSunD),-1.,1.))*57.2958, b = (an-40.5)/2.2; if(b > -0.2 && b < 1.2){ vec3 rb = sat(vec3(1.5-abs(b-1.)*4., 1.4-abs(b-.55)*4., 1.4-abs(b-.12)*4.)); c += rb*.16*uBow*smoothstep(0.,.1,d.y); } }
        c = c*cl.a + cl.rgb; c += uFlash*vec3(.5,.62,1.)*(.10+.9*(1.-cl.a)); o = vec4(max(c,0.), 1.); }` }));
    this.dome.frustumCulled = false; this.dome.renderOrder = 900;
    this.setTime(this.tod); this.complete();
  }
  setTime(tod) {
    this.tod = (tod + 24) % 24; const a = (this.tod - 6) / 12 * Math.PI, tilt = 0.5;
    this.sun.set(Math.cos(a), Math.sin(a) * Math.cos(tilt), Math.sin(a) * Math.sin(tilt)).normalize(); this.moon.set(-Math.cos(a), -Math.sin(a) * Math.cos(0.3), Math.abs(Math.sin(a)) * Math.sin(0.3) + 0.12).normalize();
    const s = this.sun, ov = this.over || 0; this.night = 1 - Math.min(1, Math.max(0, (s.y + 0.16) / 0.2)); const useSun = s.y > -0.035; this.light.copy(useSun ? s : this.moon); if (this.light.y < 0.03) { this.light.y = 0.03; this.light.normalize(); }
    const tr = trans(depth(R0 + 0.2, Math.max(s.y, -0.02), 12)), k = useSun ? 3.6 * Math.min(1, Math.max(0, (s.y + 0.035) / 0.07)) : 0.30 * Math.min(1, Math.max(0, (this.moon.y - 0.03) / 0.16));
    const col = useSun ? tr.map(v => Math.pow(v, 0.86) * k) : [0.62 * k, 0.8 * k, 1.15 * k]; const cv = 1 - ov * 0.86; G.uSunCol.value.set(col[0] * cv, col[1] * cv, col[2] * cv); G.uSun.value.copy(this.light);
    this.U.uLightC.value.set(col[0], col[1], col[2]).multiplyScalar(1 - ov * 0.55); this.U.uNight.value = this.night; this.U.uOver.value = ov;
    const amb = (x, y, z) => { const q = V3(x, y, z).normalize(), c = scatter(q, s), m = scatter(q, this.moon, 0.34), r = c.map((v, i) => v + m[i] * [0.75, 0.9, 1.25][i] + [0.0035, 0.0058, 0.0125][i]), l = r[0] * 0.3 + r[1] * 0.5 + r[2] * 0.2; return r.map((v, i) => v + (l * [0.86, 0.93, 1][i] * 0.62 - v) * ov); };
    const u = amb(0.1, 1, 0.1), h = [amb(1, 0.22, 0), amb(-1, 0.22, 0), amb(0, 0.22, 1), amb(0, 0.22, -1)].reduce((a, b) => a.map((v, i) => v + b[i] / 4), [0, 0, 0]);
    const low = 1 - Math.min(1, Math.max(0, s.y / 0.5)), lift = 1.55 + 0.9 * low * (1 - this.night); G.uAmbUp.value.set(u[0] * lift + 0.012, u[1] * lift + 0.018, u[2] * lift + 0.032); G.uAmbHz.value.set(h[0] * (1.2 + low * 0.3) + 0.01, h[1] * (1.15 + low * 0.3) + 0.014, h[2] * (1.1 + low * 0.3) + 0.024);
    const gb = 0.17; G.uAmbDn.value.set((col[0] * cv * Math.max(0.1, this.light.y) + h[0]) * gb + 0.008, (col[1] * cv * Math.max(0.1, this.light.y) + h[1]) * gb * 0.95 + 0.01, (col[2] * cv * Math.max(0.1, this.light.y) + h[2]) * gb * 0.7 + 0.014);
    // Eyes adapt: exposure follows how much light the scene holds.
    const lum = (G.uSunCol.value.y * Math.max(0.12, this.light.y) + G.uAmbUp.value.y); this.exposure = Math.min(2.6, Math.max(0.40, 0.60 * Math.pow(1.9 / (lum + 0.10), 0.50)));
    this.dirty = true;
  }
  drawSlice(i, n) { const t = this.pano[this.cur], w = this.W / n; t.scissorTest = true; t.scissor.set(Math.floor(i * w), 0, Math.ceil(w) + 1, this.H); blit(this.r, this.cloudMat, t); t.scissorTest = false; }
  swap() { this.U.uA.value = this.U.uB.value || this.pano[this.cur].texture; this.U.uB.value = this.pano[this.cur].texture; this.cur = (this.cur + 1) % 3; this.U.uMix.value = 0; this.fade = 0; }
  complete() { this.r.autoClear = false; blit(this.r, this.lowMat, this.low); this.U.uCover.value = this.cover; this.drawSlice(0, 1); this.swap(); this.U.uA.value = this.U.uB.value; this.U.uMix.value = 1; this.fade = 1; this.slice = 0; }
  update(dt, cam) {
    this.t += dt; if (this.dirty && ++this.lowAge > 2) { blit(this.r, this.lowMat, this.low); this.dirty = false; this.lowAge = 0; }
    const n = this.q.slices; if (this.slice === 0) { this.U.uCover.value = this.cover; this.U.uOff.value = this.t * 0.011; }
    if (this.slice < n) this.drawSlice(this.slice++, n);
    this.fade = Math.min(1, this.fade + 1 / n); this.U.uMix.value = this.fade; if (this.slice >= n && this.fade >= 1) { this.swap(); this.slice = 0; }
  }
  view(invVP) { this.U.uInvVP.value.copy(invVP); }
}

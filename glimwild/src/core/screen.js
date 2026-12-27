// The picture. Scenes draw flat pixel art on small canvases; the GPU adds light, water, weather and shadow,
// then snaps every pixel back to the game palette with an ordered dither.
import { canvas } from '../art/shape.js';
import { buildLUT } from '../art/pal.js';
import { normalOf, silOf, allow } from './lux.js';

const VS = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const NOISE = `
float h(vec2 q){ q=floor(q); vec3 a=fract(vec3(q.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D sc,li,mk,rf,nm,sh,lut; uniform vec2 res,cam; uniform float t,cloud,fog,heat,quant,iris,fade,flash,wet,mono,lux,sk,low,day; uniform vec3 amb,fogc,fadec,irisp,shade,warm; uniform vec2 wind,sdir;
${NOISE}
float by(vec2 q){ ivec2 p=ivec2(mod(q,4.)); int B[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(B[p.y*4+p.x])+.5)/16.-.5; }
vec3 pal(vec3 c){ c=clamp(c,0.,1.); vec3 q=floor(c*31.+.5); return texture(lut,vec2((q.b*32.+q.r+.5)/1024.,(q.g+.5)/32.)).rgb; }
float lu(vec2 p){ vec3 q=texture(li,p).rgb; return dot(q,vec3(.4)); }
void main(){
  vec2 px=floor(vec2(v.x,1.-v.y)*res), uv=(px+.5)/res, wp=px+cam; float B=by(wp);
  vec4 m=texture(mk,uv); vec2 off=vec2(0.);
  if(heat>0.) off.x=floor(sin(wp.y*.35+t*5.)*heat+.5);
  vec3 c=texture(sc,uv+off/res).rgb; float water=step(.5,m.r);
  if(water>.5){
    float row=floor(wp.y/3.), dr=t*(5.+3.*h(vec2(row,3.)))*(h(vec2(row,9.))>.5?1.:-1.);
    float g=n(vec2((wp.x+dr)/9.,row*.7+floor(t*1.3)*.13)); vec3 c0=c;
    vec4 r=texture(rf,uv+vec2(floor(sin(wp.y*.8+t*4.)*1.4+.5),0.)/res); if(r.a>.3) c=mix(c,r.rgb*.72+vec3(.02,.06,.16),.62);
    if(g>.80) c=mix(c,c0*1.25+vec3(.07,.14,.16),.85); if(g>.905) c=mix(vec3(.75,.93,1.),warm*vec3(.8),low*day*.8);
    float e=m.g; float wv=.10+.085*sin(t*1.5+n(wp/14.)*7.); if(e<wv+.02) c=vec3(.86,.96,1.); else if(e<wv+.12&&B>.0) c=vec3(.55,.83,.96);
    if(e>.28&&e<.34&&n(wp/8.+t*.3)>.52) c=mix(c,vec3(.55,.83,.96),.8);
    if(lux>.5){ c*=mix(vec3(.86,.93,1.03),vec3(1.05,1.03,.98),n(wp/vec2(60.,26.)+t*.05)); }
  }
  // ── form ──
  vec3 N=vec3(0.,0.,1.); float H=0.,s=0.,thing=0.; vec3 S3=vec3(0.);
  if(lux>.5){
    vec4 q=texture(nm,uv); S3=texture(sh,uv).rgb;
    if(q.a>.5){
      thing=1.; N.xy=(q.rg*255.-128.)/126.; N.z=sqrt(max(0.,1.-dot(N.xy,N.xy))); float b=floor(q.b*255.+.5), big=step(128.,b); H=b-128.*big;
      if(big<.5){ vec2 f=(px+.5+vec2(0.,H+1.)+sdir*H)/res; s=texture(sh,f).g; }
      vec3 L=normalize(vec3(-sdir.x,-.62,1.05)); float d=dot(N,L)-L.z, k=floor(d*7.+B*.7+.5)/7.;
      float lo=clamp(-k*1.55,0.,1.), hi=clamp(k*1.9,0.,1.)*(1.-s);
      vec3 M=mix(vec3(1.),shade,max(lo*.82,s)*sk); M*=mix(vec3(1.),warm,hi*sk);
      c*=M; float edge=smoothstep(.62,.9,length(N.xy))*step(.35,dot(normalize(N.xy+1e-4),normalize(vec2(-sdir.x,-.7)))); c+=warm*edge*hi*sk*(.05+.10*low);
      c*=1.-(.30*exp(-H/5.)+.10*exp(-H/22.))*(big>.5?1.:.75);
    } else {
      s=S3.r; float v1=n(wp/vec2(150.,110.)), v2=n(wp/vec2(38.,24.)+9.); if(water<.5) c*=mix(vec3(.90,.93,1.05),vec3(1.07,1.03,.93),clamp(v1*.75+v2*.25,0.,1.));
      c*=mix(vec3(1.),shade,s*sk*(water>.5?.7:1.));
      c*=mix(vec3(1.),warm,(1.-s)*sk*(.10+.30*low));
    }
    if(c.g>c.r*1.04&&c.g>c.b*1.12&&water<.5){ float w=n((wp-vec2(t*26.,t*-7.))/vec2(44.,17.)); c*=1.+(1.-s)*(.16*smoothstep(.56,.80,w)-.05*smoothstep(.45,.2,w)); }
  }
  if(cloud>0.){ float q=n((wp+wind*t)/86.)*.65+n((wp+wind*t*1.2)/34.)*.35; float k=lux>.5?smoothstep(.50,.62,q+B*.05):step(.56,q); c*=mix(vec3(1.),lux>.5?shade:vec3(0.),k*cloud*(lux>.5?2.2:1.)); }
  // ── lamplight ──
  vec3 L=texture(li,uv).rgb;
  if(lux>.5){ float nf=clamp(1.15-dot(amb,vec3(.40)),0.,1.); float mx=max(L.r,max(L.g,L.b))+.0001, q=pow(mx*(1.+.30*nf),1.+.45*nf); q=q/(1.+q*(.35+.95*nf)); L*=q/mx;
    if(thing>.5){ vec2 e=vec2(7.)/res, G=vec2(lu(uv+vec2(e.x,0.))-lu(uv-vec2(e.x,0.)),lu(uv+vec2(0.,e.y))-lu(uv-vec2(0.,e.y))); float gl=length(G); if(gl>.003) L*=1.+clamp(dot(N.xy,G/gl)*1.25,-.85,1.25)*smoothstep(.0,.07,gl); }
    else L*=1.-.62*S3.b;
  }
  vec3 lq=lux>.5?floor(L*18.+B*.8+.5)/18.:floor(L*10.+B*.35+.5)/10.; float lum=max(lq.r,max(lq.g,lq.b));
  vec3 D=max(amb,min(vec3(1.),amb+lq*1.25)); if(lux>.5) D=max(amb,amb+lq*1.18-max(vec3(0.),amb+lq*1.18-.96)*.66);
  if(lux>.5&&water>.5) c*=mix(vec3(1.),vec3(.82,.95,.74),clamp(1.15-dot(amb,vec3(.40)),0.,1.));
  c=c*D+lq*lq*(lux>.5?.10:.16)*(1.-min(1.,dot(amb,vec3(.34))*.8));
  if(lux>.5){ vec3 x=max(c-.74,0.); c=min(c,vec3(.74))+x/(1.+x*1.5); }
  if(wet>0.){ c=mix(c,c*vec3(.74,.84,1.02),wet); if(lux>.5&&thing<.5) c+=lq*wet*.22*step(.52,n(vec2(wp.x/5.,wp.y/26.))); }
  if(fog>0.){ float f=n((wp+vec2(t*9.,t*2.))/vec2(70.,26.))*.6+n((wp-vec2(t*6.,0.))/vec2(31.,13.))*.4; float a=smoothstep(.38,.78,f)*fog; a=floor(a*(lux>.5?9.:5.)+B+.5)/(lux>.5?9.:5.); c=mix(c,fogc*max(D,vec3(.35)),clamp(a,0.,.85)); }
  c=mix(c,vec3(1.),flash);
  if(mono>0.){ float l=dot(c,vec3(.3,.55,.15)); c=mix(c,vec3(l*.72,l*.70,l*.95)+.02,mono); }
  if(quant>.5){ vec3 q=pal(c+B*.012*step(.001,fog+flash+wet+mono+lum)); c=lux>.5?mix(c,q,.38):q; }
  if(iris<1.5){ float d=length((px-irisp.xy)); float R=iris*irisp.z; if(d>R) c=vec3(.043,.039,.086); else if(d>R-3.) c=vec3(1.,.89,.5); }
  c=mix(c,fadec,step(.001,fade)*step(B+.5,fade)); o=vec4(c,1.);
}`;
// Glow, and shafts of low sun, worked out small and spread soft.
const FSB = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D sc; uniform vec2 res,sz,cam,sdir; uniform float pass,cut,shaft,t; uniform vec3 tint;
${NOISE}
vec3 br(vec2 p){ vec2 e=1./res; vec3 a=(texture(sc,p+e*vec2(-1.,-1.)).rgb+texture(sc,p+e*vec2(1.,-1.)).rgb+texture(sc,p+e*vec2(-1.,1.)).rgb+texture(sc,p+e*vec2(1.,1.)).rgb)*.25; float l=max(a.r,max(a.g,a.b)), y=dot(a,vec3(.35,.5,.15)); return a*smoothstep(cut,cut+.32,mix(l,y,.55)); }
void main(){
  float W[4]=float[4](.227,.194,.121,.054); vec2 d=(pass<.5?vec2(1.,0.):vec2(0.,1.))/sz*1.25; vec3 c=vec3(0.);
  if(pass<.5){ c=br(v)*W[0]; for(int i=1;i<4;i++) c+=(br(v+d*float(i))+br(v-d*float(i)))*W[i]; }
  else { c=texture(sc,v).rgb*W[0]; for(int i=1;i<4;i++) c+=(texture(sc,v+d*float(i)).rgb+texture(sc,v-d*float(i)).rgb)*W[i];
    if(shaft>.01){ vec2 w=vec2(v.x,1.-v.y)*res+cam; float u=w.x-w.y*sdir.x*1.15, a=n(vec2(u/46.,t*.05))*.62+n(vec2(u/15.+7.,t*.09))*.38; c+=tint*smoothstep(.44,.72,a)*shaft*(.35+.65*v.y)*.40; } }
  o=vec4(c,1.); }`;
const FS2 = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D sc,ui,bl; uniform vec2 res; uniform float mode,sz,lux,glow,low,day; uniform vec3 tint;
vec3 T(vec2 uv){ vec2 q=(floor(uv*res)+.5)/res; vec3 c=texture(sc,q).rgb;
  if(lux>.5){ vec3 b=texture(bl,uv).rgb*glow; c=1.-(1.-clamp(c,0.,1.))*(1.-clamp(b,0.,1.)); vec3 k=c*c*(3.-2.*c); c=mix(c,k,.16); float l=dot(c,vec3(.3,.55,.15)); c=mix(vec3(l),c,1.07); c=mix(c,c*mix(vec3(.94,.95,1.10),vec3(1.05,1.,.92),smoothstep(.12,.75,l)),.75);
    vec2 e=uv*2.-1.; float g=smoothstep(.55,1.75,dot(e,e)); c*=mix(vec3(1.),vec3(.52,.47,.68),g*.62); }
  vec4 u=texture(ui,vec2(q.x,1.-q.y)); return c*(1.-u.a)+u.rgb; }
void main(){ vec2 uv=v; if(mode>1.5&&mode<2.5){ vec2 q=uv*2.-1.; q*=1.+.022*q.yx*q.yx*vec2(1.,1.4); uv=q*.5+.5; if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.)))){ o=vec4(0.,0.,0.,1.); return; } }
  vec3 c=T(uv);
  if(mode>.5&&mode<1.5&&sz>2.){ vec2 f=fract(uv*res); float g=step(f.x,1.01/sz)+step(1.-1.01/sz,f.y); c*=1.-.10*min(g,1.); }
  else if(mode>1.5&&mode<2.5){ vec3 b=(T(uv+vec2(1.,0.)/res)+T(uv-vec2(1.,0.)/res))*.5; c=mix(c,b,.28); float s=.5+.5*cos(6.2832*(uv.y*res.y)); c*=.80+.30*(1.-s); vec3 mask=vec3(1.); float k=mod(gl_FragCoord.x,3.); mask=k<1.?vec3(1.07,.95,.95):k<2.?vec3(.95,1.07,.95):vec3(.95,.95,1.07); c*=mask; vec2 q=v*2.-1.; c*=1.-.16*dot(q*q,q*q); }
  else if(mode>2.5){ float l=dot(c,vec3(.32,.56,.12)); vec2 f=fract(uv*res); float k=floor(l*3.6+.2); vec3 P[4]=vec3[4](vec3(.06,.20,.16),vec3(.19,.40,.25),vec3(.52,.68,.24),vec3(.80,.87,.42)); c=P[int(clamp(k,0.,3.))]; if(sz>2.) c*=1.-.07*step(f.x,1.01/sz)-.07*step(1.-1.01/sz,f.y); }
  o=vec4(c,1.); }`;

const LAYERS = ['sc', 'li', 'mk', 'rf', 'ui', 'nm', 'sh'];
export class Screen {
  constructor(el) {
    this.el = el; this.w = 320; this.h = 192; this.scale = 3; this.in = { l: 0, t: 0, r: 0, b: 0 }; this.hudR = 0; this.layers = {}; for (const k of LAYERS) { const c = canvas(8, 8); this.layers[k] = c; this[k] = c.getContext('2d', k === 'sc' ? { alpha: false } : undefined); }
    this.fx = this.defaults(); this.rich = 2; this.lux = 0; this.lamps = []; this.lampsWas = []; this.cam = [0, 0]; this.time = 0; this.filter = 0; this.init(); this.resize();
    el.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); el.addEventListener('webglcontextrestored', () => { this.lost = false; this.init(); this.resize(); });
  }
  defaults() { return { amb: [1, 1, 1], cloud: 0, fog: 0, fogc: [0.8, 0.85, 0.9], heat: 0, iris: 2, irisp: [160, 96, 240], fade: 0, fadec: [0.043, 0.039, 0.086], flash: 0, wet: 0, mono: 0, wind: [12, 5], quant: 1, sun: { dir: [0.5, 0.35], k: 0, low: 0, shade: [1, 1, 1], warm: [1, 1, 1], shaft: 0, tint: [1, 1, 1], day: 1 }, glow: 0.42, cut: 0.72 }; }
  init() {
    const g = this.gl = this.el.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' }); if (!g) { this.flat = this.el.getContext('2d'); return; }
    const mk = (fs) => { const pr = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, fs]]) { const sh = g.createShader(t); g.shaderSource(sh, s); g.compileShader(sh); if (!g.getShaderParameter(sh, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(sh)); g.attachShader(pr, sh); } g.bindAttribLocation(pr, 0, 'p'); g.linkProgram(pr); const u = {}, n = g.getProgramParameter(pr, g.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = g.getActiveUniform(pr, i); u[a.name] = g.getUniformLocation(pr, a.name); } return { pr, u }; };
    this.p1 = mk(FS); this.p2 = mk(FS2); this.pb = mk(FSB); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.tex = {}; for (const k of [...LAYERS, 'lut', 'out', 'b1', 'b2']) { const t = this.tex[k] = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); const f = k === 'li' || k === 'out' || k === 'b1' || k === 'b2' ? g.LINEAR : g.NEAREST; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, f); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, f); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); }
    g.bindTexture(g.TEXTURE_2D, this.tex.lut); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1024, 32, 0, g.RGBA, g.UNSIGNED_BYTE, this.lutData || (this.lutData = buildLUT())); this.fbo = g.createFramebuffer(); this.fb1 = g.createFramebuffer(); this.fb2 = g.createFramebuffer();
  }
  /** Fit the screen to its box: whole-number pixels, always. */
  resize() {
    const r = this.el.parentElement.getBoundingClientRect(), d = Math.min(4, window.devicePixelRatio || 1), W = Math.max(64, Math.round(r.width * d)), H = Math.max(64, Math.round(r.height * d));
    let s = Math.max(1, Math.round(H / 200)); while (s > 1 && (W / s < 184 || H / s < 168)) s--; while (W / (s) > 460 && H / (s + 1) >= 160) s++;
    this.scale = s; this.w = Math.max(160, Math.ceil(W / s)); this.h = Math.max(144, Math.ceil(H / s)); this.el.width = this.w * s; this.el.height = this.h * s; this.el.style.width = this.el.width / d + 'px'; this.el.style.height = this.el.height / d + 'px'; this.dpr = d;
    for (const k in this.layers) { const c = this.layers[k]; c.width = k === 'li' ? this.w >> 1 : this.w; c.height = k === 'li' ? this.h >> 1 : this.h; this[k].imageSmoothingEnabled = k === 'li'; }
    const g = this.gl; this.bw = Math.max(2, this.w >> 2); this.bh = Math.max(2, this.h >> 2); if (g) for (const [t, fb, w, h] of [['out', this.fbo, this.w, this.h], ['b1', this.fb1, this.bw, this.bh], ['b2', this.fb2, this.bw, this.bh]]) { g.bindTexture(g.TEXTURE_2D, this.tex[t]); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.tex[t], 0); }
  }
  begin() { this.sc.setTransform(1, 0, 0, 1, 0, 0); this.li.setTransform(0.5, 0, 0, 0.5, 0, 0); this.li.globalCompositeOperation = 'source-over'; this.li.fillStyle = '#000'; this.li.fillRect(0, 0, this.w, this.h); this.li.globalCompositeOperation = 'lighter'; this.ui.clearRect(0, 0, this.w, this.h); this.usesWater = false; this.lit = false; this.lux = 0; [this.lampsWas, this.lamps] = [this.lamps, this.lampsWas]; this.lamps.length = 0; this.fx = this.defaults(); }
  /** Wipe the water layers; call before drawing any water this frame. */
  water() { this.usesWater = true; this.mk.globalCompositeOperation = 'source-over'; this.mk.clearRect(0, 0, this.w, this.h); this.rf.clearRect(0, 0, this.w, this.h); }
  /** Turn the lighting on for this frame. Without it everything is drawn flat, as the arcade machines are. */
  shape(sun) { this.fx.sun = sun; if (!this.gl || !this.rich) return false; this.lux = this.rich; allow(5); const n = this.nm, h = this.sh; n.setTransform(1, 0, 0, 1, 0, 0); n.clearRect(0, 0, this.w, this.h); h.setTransform(1, 0, 0, 1, 0, 0); h.globalAlpha = 1; h.globalCompositeOperation = 'source-over'; h.fillStyle = '#000'; h.fillRect(0, 0, this.w, this.h); h.globalCompositeOperation = 'lighten'; return true; }
  /** Say what shape has just been drawn, so that it can be lit. oy is where its foot is. */
  form(c, X, Y, oy, big, w, h) { if (!this.lux || X > this.w || Y > this.h || X + c.width < 0 || Y + c.height < 0) return; const n = normalOf(c, oy, big); if (!n) return; if (w) this.nm.drawImage(n, X, Y, w, h); else this.nm.drawImage(n, X, Y); }
  /** Something that should not be lit at all, such as a speech mark. */
  plain(c, X, Y, w, h) { if (this.lux) { const n = silOf(c, '#8080fe'); if (w) this.nm.drawImage(n, X, Y, w, h); else this.nm.drawImage(n, X, Y); } }
  /** Lay a shadow on the ground. X is the left of the sprite, y its foot, up how far off the ground it is. */
  cast(c, X, y, oy, big, up = 0, dir = this.fx.sun.dir, col = big ? '#ff0' : '#f00', a = 1) { if (!this.lux) return; const g = this.sh, [sx, sy] = dir, x = X + (oy + up) * sx, f = y + (oy + up) * sy; if (Math.max(x, X) + c.width < 0 || Math.min(x, X) > this.w || Math.max(f, y) < 0 || Math.min(f, y) > this.h + 2) return; g.setTransform(1, 0, -sx, -sy, Math.round(x), Math.round(f)); g.globalAlpha = a; g.drawImage(silOf(c, col), 0, 0); g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0); }
  /** Round light in screen pixels. */
  light(x, y, r, col = '#ffc878', a = 1, own = 0) { if (!own && r > 40 && a > 0.25) this.lamps.push([x, y, r, a]); const g = this.li, k = col + r; const m = this.glows || (this.glows = new Map()); let c = m.get(k); if (!c) { if (m.size > 160) m.clear(); c = canvas(r, r); const q = c.getContext('2d'), gr = q.createRadialGradient(r / 2, r / 2, 0, r / 2, r / 2, r / 2); gr.addColorStop(0, col); gr.addColorStop(0.35, col + 'b0'); gr.addColorStop(0.7, col + '40'); gr.addColorStop(1, col + '00'); q.fillStyle = gr; q.fillRect(0, 0, r, r); m.set(k, c); } g.globalAlpha = Math.min(1, a * (this.gain ?? 1)); g.drawImage(c, Math.round(x - r), Math.round(y - r), r * 2, r * 2); g.globalAlpha = 1; this.lit = true; }
  present(dt) {
    this.time += dt; const g = this.gl, f = this.fx; if (!g) { const q = this.flat; q.imageSmoothingEnabled = false; q.drawImage(this.layers.sc, 0, 0, this.el.width, this.el.height); const a = f.amb; if (Math.min(...a) < 0.99) { q.globalCompositeOperation = 'multiply'; q.fillStyle = `rgb(${a.map(v => v * 255 | 0)})`; q.fillRect(0, 0, this.el.width, this.el.height); q.globalCompositeOperation = 'source-over'; } if (f.fade) { q.globalAlpha = f.fade; q.fillStyle = '#0b0a16'; q.fillRect(0, 0, this.el.width, this.el.height); q.globalAlpha = 1; } q.drawImage(this.layers.ui, 0, 0, this.el.width, this.el.height); return; }
    if (this.lost) return; const lux = this.lux, sn = f.sun, up = (k, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, this.tex[k]); const on = k === 'mk' || k === 'rf' ? this.usesWater : k === 'nm' || k === 'sh' ? lux : 1; if (on) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.layers[k]); else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); };
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const { pr, u } = this.p1; g.useProgram(pr); LAYERS.forEach((k, i) => { up(k, i); if (u[k]) g.uniform1i(u[k], i); });
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, this.tex.lut); g.uniform1i(u.lut, 7);
    g.uniform2f(u.res, this.w, this.h); g.uniform2f(u.cam, this.cam[0], this.cam[1]); g.uniform1f(u.t, this.time % 1000); for (const k of ['cloud', 'fog', 'heat', 'quant', 'iris', 'fade', 'flash', 'wet', 'mono']) g.uniform1f(u[k], f[k]); g.uniform3fv(u.amb, f.amb); g.uniform3fv(u.fogc, f.fogc); g.uniform3fv(u.fadec, f.fadec); g.uniform3fv(u.irisp, f.irisp); g.uniform2fv(u.wind, f.wind);
    g.uniform1f(u.lux, lux); g.uniform1f(u.sk, sn.k); g.uniform1f(u.low, sn.low); g.uniform1f(u.day, sn.day); g.uniform3fv(u.shade, sn.shade); g.uniform3fv(u.warm, sn.warm); g.uniform2fv(u.sdir, sn.dir);
    g.bindFramebuffer(g.FRAMEBUFFER, this.fbo); g.viewport(0, 0, this.w, this.h); g.drawArrays(g.TRIANGLES, 0, 3); const full = this.rich > 1; g.activeTexture(g.TEXTURE0);
    if (full) { const b = this.pb.u; g.useProgram(this.pb.pr); g.viewport(0, 0, this.bw, this.bh); g.uniform1i(b.sc, 0); g.uniform2f(b.res, this.w, this.h); g.uniform2f(b.sz, this.bw, this.bh); g.uniform2f(b.cam, this.cam[0], this.cam[1]); g.uniform2fv(b.sdir, sn.dir); g.uniform1f(b.cut, f.cut); g.uniform1f(b.shaft, sn.shaft); g.uniform1f(b.t, this.time % 1000); g.uniform3fv(b.tint, sn.tint); for (const [i, from, fb] of [[0, 'out', this.fb1], [1, 'b1', this.fb2]]) { g.bindTexture(g.TEXTURE_2D, this.tex[from]); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.uniform1f(b.pass, i); g.drawArrays(g.TRIANGLES, 0, 3); } }
    const { pr: p2, u: w } = this.p2; g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.el.width, this.el.height); g.useProgram(p2); g.bindTexture(g.TEXTURE_2D, this.tex.out); g.uniform1i(w.sc, 0); g.uniform1i(w.ui, LAYERS.indexOf('ui')); g.activeTexture(g.TEXTURE0 + 1); g.bindTexture(g.TEXTURE_2D, this.tex.b2); g.uniform1i(w.bl, 1); g.uniform2f(w.res, this.w, this.h); g.uniform1f(w.mode, this.filter); g.uniform1f(w.sz, this.scale); g.uniform1f(w.lux, full ? 1 : 0); g.uniform1f(w.glow, f.glow); g.drawArrays(g.TRIANGLES, 0, 3);
  }
}

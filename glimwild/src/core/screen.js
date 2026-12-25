// The picture. Scenes draw flat pixel art on small canvases; the GPU adds light, water, weather and shadow,
// then snaps every pixel back to the game palette with an ordered dither.
import { canvas } from '../art/shape.js';
import { buildLUT } from '../art/pal.js';

const VS = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D sc,li,mk,rf,ui,lut; uniform vec2 res,cam; uniform float t,cloud,fog,heat,quant,iris,fade,flash,wet,mono; uniform vec3 amb,fogc,fadec,irisp; uniform vec2 wind;
float h(vec2 q){ q=floor(q); vec3 a=fract(vec3(q.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float by(vec2 q){ ivec2 p=ivec2(mod(q,4.)); int B[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(B[p.y*4+p.x])+.5)/16.-.5; }
vec3 pal(vec3 c){ c=clamp(c,0.,1.); vec3 q=floor(c*31.+.5); return texture(lut,vec2((q.b*32.+q.r+.5)/1024.,(q.g+.5)/32.)).rgb; }
void main(){
  vec2 px=floor(vec2(v.x,1.-v.y)*res), uv=(px+.5)/res, wp=px+cam; float B=by(wp);
  vec4 m=texture(mk,uv); vec2 off=vec2(0.);
  if(heat>0.) off.x=floor(sin(wp.y*.35+t*5.)*heat+.5);
  vec3 c=texture(sc,uv+off/res).rgb; float out_=step(distance(c,vec3(.0431,.0392,.0863)),.008);
  if(m.r>.5){
    float row=floor(wp.y/3.), dr=t*(5.+3.*h(vec2(row,3.)))*(h(vec2(row,9.))>.5?1.:-1.);
    float g=n(vec2((wp.x+dr)/9.,row*.7+floor(t*1.3)*.13)); vec3 c0=c;
    vec4 r=texture(rf,uv+vec2(floor(sin(wp.y*.8+t*4.)*1.4+.5),0.)/res); if(r.a>.3) c=mix(c,r.rgb*.72+vec3(.02,.06,.16),.62);
    if(g>.80) c=mix(c,c0*1.25+vec3(.07,.14,.16),.85); if(g>.905) c=vec3(.75,.93,1.);
    float e=m.g; float wv=.10+.085*sin(t*1.5+n(wp/14.)*7.); if(e<wv+.02) c=vec3(.86,.96,1.); else if(e<wv+.12&&B>.0) c=vec3(.55,.83,.96);
    if(e>.28&&e<.34&&n(wp/8.+t*.3)>.52) c=mix(c,vec3(.55,.83,.96),.8);
  }
  if(cloud>0.){ float s=n((wp+wind*t)/86.)*.65+n((wp+wind*t*1.2)/34.)*.35; c*=1.-cloud*step(.54,s+B*.07); }
  vec3 L=texture(li,uv).rgb; vec3 lq=floor(L*9.+B*.9+.5)/9.; float lum=max(lq.r,max(lq.g,lq.b));
  vec3 day=max(amb,min(vec3(1.),amb+lq*1.25)); c=c*day+lq*lq*.16*(1.-min(1.,dot(amb,vec3(.34))*.8));
  if(fog>0.){ float f=n((wp+vec2(t*9.,t*2.))/vec2(70.,26.))*.6+n((wp-vec2(t*6.,0.))/vec2(31.,13.))*.4; float a=smoothstep(.38,.78,f)*fog; a=floor(a*5.+B+.5)/5.*(1.-out_); c=mix(c,fogc*max(day,vec3(.35)),clamp(a,0.,.85)); }
  if(wet>0.) c=mix(c,c*vec3(.74,.84,1.02),wet);
  c=mix(c,vec3(1.),flash);
  if(mono>0.){ float l=dot(c,vec3(.3,.55,.15)); c=mix(c,vec3(l*.72,l*.70,l*.95)+.02,mono); }
  if(quant>.5) c=pal(c+B*.03*(1.-step(.99,min(amb.r,min(amb.g,amb.b)))*step(cloud+fog+flash,.001)*step(lum,.01)*(1.-step(.01,wet+mono))));
  if(iris<1.5){ float d=length((px-irisp.xy)); float R=iris*irisp.z; if(d>R) c=vec3(.043,.039,.086); else if(d>R-3.) c=vec3(1.,.89,.5); }
  c=mix(c,fadec,step(.001,fade)*step(B+.5,fade));
  vec4 u=texture(ui,uv); c=c*(1.-u.a)+u.rgb; o=vec4(c,1.);
}`;
const FS2 = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D sc; uniform vec2 res; uniform float mode,sz;
void main(){ vec2 uv=v; if(mode>1.5&&mode<2.5){ vec2 q=uv*2.-1.; q*=1.+.022*q.yx*q.yx*vec2(1.,1.4); uv=q*.5+.5; if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.)))){ o=vec4(0.,0.,0.,1.); return; } }
  vec3 c=texture(sc,(floor(uv*res)+.5)/res).rgb;
  if(mode>.5&&mode<1.5&&sz>2.){ vec2 f=fract(uv*res); float g=step(f.x,1.01/sz)+step(1.-1.01/sz,f.y); c*=1.-.10*min(g,1.); }
  else if(mode>1.5&&mode<2.5){ vec3 b=(texture(sc,(floor(uv*res)+vec2(1.5,.5))/res).rgb+texture(sc,(floor(uv*res)+vec2(-.5,.5))/res).rgb)*.5; c=mix(c,b,.28); float s=.5+.5*cos(6.2832*(uv.y*res.y)); c*=.80+.30*(1.-s); vec3 mask=vec3(1.); float k=mod(gl_FragCoord.x,3.); mask=k<1.?vec3(1.07,.95,.95):k<2.?vec3(.95,1.07,.95):vec3(.95,.95,1.07); c*=mask; vec2 q=v*2.-1.; c*=1.-.16*dot(q*q,q*q); }
  else if(mode>2.5){ float l=dot(c,vec3(.32,.56,.12)); vec2 f=fract(uv*res); float k=floor(l*3.6+.2); vec3 P[4]=vec3[4](vec3(.06,.20,.16),vec3(.19,.40,.25),vec3(.52,.68,.24),vec3(.80,.87,.42)); c=P[int(clamp(k,0.,3.))]; if(sz>2.) c*=1.-.07*step(f.x,1.01/sz)-.07*step(1.-1.01/sz,f.y); }
  o=vec4(c,1.); }`;

export class Screen {
  constructor(el) {
    this.el = el; this.w = 320; this.h = 192; this.scale = 3; this.in = { l: 0, t: 0, r: 0, b: 0 }; this.hudR = 0; this.layers = {}; for (const k of ['sc', 'li', 'mk', 'rf', 'ui']) { const c = canvas(8, 8); this.layers[k] = c; this[k] = c.getContext('2d', k === 'sc' ? { alpha: false } : undefined); }
    this.fx = this.defaults(); this.cam = [0, 0]; this.time = 0; this.filter = 0; this.init(); this.resize();
    el.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); el.addEventListener('webglcontextrestored', () => { this.lost = false; this.init(); this.resize(); });
  }
  defaults() { return { amb: [1, 1, 1], cloud: 0, fog: 0, fogc: [0.8, 0.85, 0.9], heat: 0, iris: 2, irisp: [160, 96, 240], fade: 0, fadec: [0.043, 0.039, 0.086], flash: 0, wet: 0, mono: 0, wind: [12, 5], quant: 1 }; }
  init() {
    const g = this.gl = this.el.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' }); if (!g) { this.flat = this.el.getContext('2d'); return; }
    const mk = (fs) => { const pr = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, fs]]) { const sh = g.createShader(t); g.shaderSource(sh, s); g.compileShader(sh); if (!g.getShaderParameter(sh, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(sh)); g.attachShader(pr, sh); } g.bindAttribLocation(pr, 0, 'p'); g.linkProgram(pr); const u = {}, n = g.getProgramParameter(pr, g.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = g.getActiveUniform(pr, i); u[a.name] = g.getUniformLocation(pr, a.name); } return { pr, u }; };
    this.p1 = mk(FS); this.p2 = mk(FS2); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.tex = {}; for (const k of ['sc', 'li', 'mk', 'rf', 'ui', 'lut', 'out']) { const t = this.tex[k] = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); const f = k === 'li' ? g.LINEAR : g.NEAREST; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, f); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, f); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); }
    g.bindTexture(g.TEXTURE_2D, this.tex.lut); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1024, 32, 0, g.RGBA, g.UNSIGNED_BYTE, this.lutData || (this.lutData = buildLUT())); this.fbo = g.createFramebuffer();
  }
  /** Fit the screen to its box: whole-number pixels, always. */
  resize() {
    const r = this.el.parentElement.getBoundingClientRect(), d = Math.min(4, window.devicePixelRatio || 1), W = Math.max(64, Math.round(r.width * d)), H = Math.max(64, Math.round(r.height * d));
    let s = Math.max(1, Math.round(H / 200)); while (s > 1 && (W / s < 184 || H / s < 168)) s--; while (W / (s) > 460 && H / (s + 1) >= 160) s++;
    this.scale = s; this.w = Math.max(160, Math.ceil(W / s)); this.h = Math.max(144, Math.ceil(H / s)); this.el.width = this.w * s; this.el.height = this.h * s; this.el.style.width = this.el.width / d + 'px'; this.el.style.height = this.el.height / d + 'px'; this.dpr = d;
    for (const k in this.layers) { const c = this.layers[k]; c.width = k === 'li' ? this.w >> 1 : this.w; c.height = k === 'li' ? this.h >> 1 : this.h; this[k].imageSmoothingEnabled = k === 'li'; }
    const g = this.gl; if (g) { g.bindTexture(g.TEXTURE_2D, this.tex.out); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, this.w, this.h, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.bindFramebuffer(g.FRAMEBUFFER, this.fbo); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.tex.out, 0); }
  }
  begin() { this.sc.setTransform(1, 0, 0, 1, 0, 0); this.li.setTransform(0.5, 0, 0, 0.5, 0, 0); this.li.globalCompositeOperation = 'source-over'; this.li.fillStyle = '#000'; this.li.fillRect(0, 0, this.w, this.h); this.li.globalCompositeOperation = 'lighter'; this.ui.clearRect(0, 0, this.w, this.h); this.usesWater = false; this.lit = false; this.fx = this.defaults(); }
  /** Wipe the water layers; call before drawing any water this frame. */
  water() { this.usesWater = true; this.mk.globalCompositeOperation = 'source-over'; this.mk.clearRect(0, 0, this.w, this.h); this.rf.clearRect(0, 0, this.w, this.h); }
  /** Round light in screen pixels. */
  light(x, y, r, col = '#ffc878', a = 1) { const g = this.li, k = col + r; const m = this.glows || (this.glows = new Map()); let c = m.get(k); if (!c) { if (m.size > 160) m.clear(); c = canvas(r, r); const q = c.getContext('2d'), gr = q.createRadialGradient(r / 2, r / 2, 0, r / 2, r / 2, r / 2); gr.addColorStop(0, col); gr.addColorStop(0.35, col + 'b0'); gr.addColorStop(0.7, col + '40'); gr.addColorStop(1, col + '00'); q.fillStyle = gr; q.fillRect(0, 0, r, r); m.set(k, c); } g.globalAlpha = Math.min(1, a * (this.gain ?? 1)); g.drawImage(c, Math.round(x - r), Math.round(y - r), r * 2, r * 2); g.globalAlpha = 1; this.lit = true; }
  present(dt) {
    this.time += dt; const g = this.gl, f = this.fx; if (!g) { const q = this.flat; q.imageSmoothingEnabled = false; q.drawImage(this.layers.sc, 0, 0, this.el.width, this.el.height); const a = f.amb; if (Math.min(...a) < 0.99) { q.globalCompositeOperation = 'multiply'; q.fillStyle = `rgb(${a.map(v => v * 255 | 0)})`; q.fillRect(0, 0, this.el.width, this.el.height); q.globalCompositeOperation = 'source-over'; } if (f.fade) { q.globalAlpha = f.fade; q.fillStyle = '#0b0a16'; q.fillRect(0, 0, this.el.width, this.el.height); q.globalAlpha = 1; } q.drawImage(this.layers.ui, 0, 0, this.el.width, this.el.height); return; }
    if (this.lost) return; const names = ['sc', 'li', 'mk', 'rf', 'ui']; g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const { pr, u } = this.p1; g.useProgram(pr);
    names.forEach((k, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, this.tex[k]); if ((k === 'mk' || k === 'rf') && !this.usesWater) { if (this.dry !== k + this.w) { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); } } else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.layers[k]); if (u[k]) g.uniform1i(u[k], i); });
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, this.tex.lut); g.uniform1i(u.lut, 5);
    g.uniform2f(u.res, this.w, this.h); g.uniform2f(u.cam, this.cam[0], this.cam[1]); g.uniform1f(u.t, this.time % 1000); for (const k of ['cloud', 'fog', 'heat', 'quant', 'iris', 'fade', 'flash', 'wet', 'mono']) g.uniform1f(u[k], f[k]); g.uniform3fv(u.amb, f.amb); g.uniform3fv(u.fogc, f.fogc); g.uniform3fv(u.fadec, f.fadec); g.uniform3fv(u.irisp, f.irisp); g.uniform2fv(u.wind, f.wind);
    g.bindFramebuffer(g.FRAMEBUFFER, this.fbo); g.viewport(0, 0, this.w, this.h); g.drawArrays(g.TRIANGLES, 0, 3);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.el.width, this.el.height); g.useProgram(this.p2.pr); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tex.out); g.uniform1i(this.p2.u.sc, 0); g.uniform2f(this.p2.u.res, this.w, this.h); g.uniform1f(this.p2.u.mode, this.filter); g.uniform1f(this.p2.u.sz, this.scale); g.drawArrays(g.TRIANGLES, 0, 3);
  }
}

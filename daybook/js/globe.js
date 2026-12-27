// The world: a WebGL sphere of land dots lit by the real position of the sun, with a 2D layer of market bars on top.
import { D, A, corr, move, isOpen } from './data.js';
import { alpha, calm, clamp, css, lerp, chg, dir, mix } from './util.js';

const R2 = Math.PI / 180;
const xyz = (lat, lon) => { const a = lat * R2, b = lon * R2; return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)]; };
// Sun overhead point for a moment in time (accurate to about a degree).
export function sun(t) {
  const d = (t - Date.UTC(2000, 0, 1, 12)) / 864e5, g = (357.529 + 0.98560028 * d) * R2, q = 280.459 + 0.98564736 * d, L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R2, e = 23.439 * R2;
  const dec = Math.asin(Math.sin(e) * Math.sin(L)) / R2, ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / R2;
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24 * 15;
  return [dec, ((ra - gmst) % 360 + 540) % 360 - 180];
}

const BALL_V = `attribute vec2 p;varying vec2 v;uniform vec2 c,s;void main(){v=p*1.35;gl_Position=vec4(c+p*1.35*s,0.,1.);}`;
const BALL_F = `precision highp float;varying vec2 v;uniform mat3 m;uniform vec3 sun;
void main(){float r=length(v);vec3 S=m*sun;
 if(r>1.){float d=r-1.;float lit=.35+.65*smoothstep(-.6,.7,dot(normalize(v),S.xy)+.25*S.z);float a=exp(-d*15.)*.55*lit+exp(-d*5.)*.13*lit;vec3 g=mix(vec3(.56,.40,.72),vec3(1.,.62,.70),smoothstep(.0,1.,lit));gl_FragColor=vec4(g*a,a);return;}
 vec3 n=vec3(v,sqrt(max(0.,1.-r*r)));float l=dot(n,S);vec3 w=n*m;
 float day=smoothstep(-.18,.35,l);
 vec3 c=mix(vec3(.075,.040,.095),vec3(.265,.165,.330),day*(.55+.45*max(l,0.)));
 float tw=exp(-pow((l+.02)/.13,2.));c+=vec3(.36,.11,.17)*tw*.42;
 float lat=asin(clamp(w.y,-1.,1.))*57.2958,lon=atan(w.x,w.z)*57.2958;
 float gl=min(abs(fract(lat/15.+.5)-.5)*15.,abs(fract(lon/15.+.5)-.5)*15.*max(.15,cos(lat/57.2958)));
 c+=vec3(.30,.22,.36)*(1.-smoothstep(.0,.32,gl))*.16;
 float f=pow(1.-n.z,3.2);c+=mix(vec3(.20,.13,.27),vec3(.62,.36,.50),day)*f*.75;
 float e=smoothstep(1.,.994,r);gl_FragColor=vec4(c*e,e);}`;
const DOT_V = `attribute vec3 p;uniform mat3 m;uniform vec2 c,s;uniform vec3 sun;uniform float z;varying vec4 k;
void main(){vec3 q=m*p;float l=dot(p,sun);float day=smoothstep(-.12,.3,l),tw=exp(-pow((l+.02)/.12,2.));
 vec3 col=mix(vec3(.45,.35,.56),vec3(.97,.90,.98),day);col=mix(col,vec3(1.,.60,.66),tw*.75);
 float a=smoothstep(.02,.35,q.z)*mix(.42,.95,day);k=vec4(col*a,a);
 gl_Position=vec4(c+q.xy*s,q.z>0.?0.:2.,1.);gl_PointSize=z*mix(.55,1.,q.z);}`;
const DOT_F = `precision mediump float;varying vec4 k;void main(){float d=length(gl_PointCoord-.5);float a=1.-smoothstep(.34,.5,d);gl_FragColor=k*a;}`;

// Open on the side with the most markets that also has dawn or dusk in view.
function opening() {
  const s = sun(Date.now())[1], turn = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180); let best = 0, top = -1;
  for (let lon = -180; lon < 180; lon += 5) {
    const seen = D.markets.reduce((q, a) => q + Math.max(0, Math.cos(turn(a.mkt.lon, lon) * R2) - .3), 0), edge = Math.min(turn(s + 90, lon), turn(s - 90, lon)), v = seen * (edge < 40 ? 1 : .45);
    if (v > top) { top = v; best = lon; }
  }
  return best;
}
export class Globe {
  constructor(root, { pick, hover, avoid = () => [] }) {
    this.avoid = avoid;
    this.root = root; this.pick = pick; this.hover = hover;
    this.gl = document.createElement('canvas'); this.top = document.createElement('canvas');
    this.gl.className = 'globe-gl'; this.top.className = 'globe-top'; this.gl.setAttribute('aria-hidden', 'true'); this.top.setAttribute('aria-hidden', 'true');
    root.append(this.gl, this.top);
    this.lat = 18; this.lon = opening();
    this.zoom = 1; this.vx = 0; this.period = '1d'; this.day = null; this.time = null; this.sel = null; this.hot = null; this.size = new Map(); this.spin = !calm.matches;
    this.pts = D.markets.map(a => ({ a, v: xyz(a.mkt.lat, a.mkt.lon), h: 0 }));
    this.init(); this.input();
    this.ro = new ResizeObserver(() => { this.fit(); this.wake(); }); this.ro.observe(root);
    this.io = new IntersectionObserver(e => { this.seen = e.at(-1).isIntersecting; if (this.seen) this.wake(); }); this.io.observe(root);
    this.fit();
  }
  init() {
    const g = this.g = this.gl.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true }); if (!g) return;
    const prog = (v, f) => { const p = g.createProgram(); for (const [t, q] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const sh = g.createShader(t); g.shaderSource(sh, q); g.compileShader(sh); if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(sh)); g.attachShader(p, sh); } g.linkProgram(p); const u = {}; for (const n of ['m', 'c', 's', 'sun', 'z']) u[n] = g.getUniformLocation(p, n); return { p, u, a: g.getAttribLocation(p, 'p') }; };
    this.ball = prog(BALL_V, BALL_F); this.dots = prog(DOT_V, DOT_F);
    const buf = d => { const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW); return b; };
    this.quad = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    const raw = Uint8Array.from(atob(D.land.b64), c => c.charCodeAt(0)), ll = new Int16Array(raw.buffer), P = new Float32Array(ll.length / 2 * 3);
    for (let i = 0; i < ll.length / 2; i++) P.set(xyz(ll[i * 2] / 100, ll[i * 2 + 1] / 100), i * 3);
    this.n = ll.length / 2; this.land = buf(P);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    this.gl.addEventListener('webglcontextlost', e => e.preventDefault());
    this.gl.addEventListener('webglcontextrestored', () => { this.init(); this.wake(); });
  }
  fit() {
    const w = this.root.clientWidth, h = this.root.clientHeight, r = this.dpr = Math.min(devicePixelRatio || 1, 2);
    if (!w || !h) return;
    for (const c of [this.gl, this.top]) { c.width = w * r; c.height = h * r; }
    this.w = w; this.h = h; const wide = w > 900;
    // On wide screens the globe fills the gap between the headline and the ranking list; on phones it fills the width.
    const o = this.root.getBoundingClientRect(), box = wide ? this.avoid().map(e => { const b = e.getBoundingClientRect(); return [b.left - o.left, b.top - o.top, b.right - o.left, b.bottom - o.top]; }) : [];
    if (wide) { const from = box[0][2] - 30, to = box.at(-1)[0] - 34; this.R0 = Math.min(h * .365, w * .228, (to - from) / 2); this.cx = Math.min(w * .535, to - this.R0); this.cy = h * .47; }
    else { this.R0 = Math.min(w, h) * .4; this.cx = w / 2; this.cy = h * .5; }
    this.keep = box.map(b => [b[0] - 10, b[1] - 6, b[2] + 10, b[3] + 6]); // text on the stage that labels must not cover
  }
  get R() { return this.R0 * this.zoom; }
  matrix() { // columns-major for GLSL; world to view
    const a = this.lat * R2, b = -this.lon * R2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    return [cb, sa * sb, -ca * sb, 0, ca, sa, sb, -sa * cb, ca * cb];
  }
  view(v, m = this.m) { return [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]]; }
  px(q, k = 1) { return [this.cx + q[0] * this.R * k, this.cy - q[1] * this.R * k]; }
  set(o) { Object.assign(this, o); this.wake(); }
  fly(a) {
    const m = a.mkt; let d = ((m.lon - this.lon) % 360 + 540) % 360 - 180;
    this.anim = { t: performance.now(), ms: calm.matches ? 1 : 900, a: [this.lat, this.lon], b: [clamp(m.lat, -55, 55), this.lon + d] }; this.vx = 0; this.spin = false; this.wake();
  }
  wake() { this.dirty = performance.now() + 700; if (!this.raf && this.seen !== false) this.raf = requestAnimationFrame(t => this.frame(t)); }
  frame(t) {
    this.raf = 0; if (!this.root.isConnected) { this.stop(); return; }
    const dt = Math.min(50, t - (this.t0 || t)); this.t0 = t;
    if (this.anim) { const k = clamp((t - this.anim.t) / this.anim.ms, 0, 1), e = 1 - (1 - k) ** 3; this.lat = lerp(this.anim.a[0], this.anim.b[0], e); this.lon = lerp(this.anim.a[1], this.anim.b[1], e); if (k >= 1) this.anim = null; }
    else if (!this.drag) { if (Math.abs(this.vx) > .002) { this.lon += this.vx * dt; this.vx *= .95; } else if (this.spin && !this.hot) this.lon += dt * .0032; }
    this.draw(t);
    const busy = this.anim || Math.abs(this.vx) > .002 || (this.spin && !this.hot) || this.drag || (this.sel && !calm.matches) || t < this.dirty;
    if (busy && this.seen !== false && !document.hidden) this.raf = requestAnimationFrame(q => this.frame(q)); else this.t0 = 0;
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; this.ro.disconnect(); this.io.disconnect(); }
  draw(t) {
    if (!this.w) return;
    const m = this.m = this.matrix(), g = this.g, r = this.dpr, now = this.time ?? Date.now(), sp = sun(now), S = xyz(sp[0], sp[1]);
    if (g) {
      g.viewport(0, 0, this.w * r, this.h * r); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
      const c = [this.cx / this.w * 2 - 1, 1 - this.cy / this.h * 2], sc = [this.R / this.w * 2, this.R / this.h * 2];
      for (const [p, b, size, n, mode] of [[this.ball, this.quad, 2, 4, g.TRIANGLE_STRIP], [this.dots, this.land, 3, this.n, g.POINTS]]) {
        g.useProgram(p.p); g.bindBuffer(g.ARRAY_BUFFER, b); g.enableVertexAttribArray(p.a); g.vertexAttribPointer(p.a, size, g.FLOAT, false, 0, 0);
        g.uniformMatrix3fv(p.u.m, false, m); g.uniform2fv(p.u.c, c); g.uniform2fv(p.u.s, sc); g.uniform3fv(p.u.sun, S); if (p.u.z) g.uniform1f(p.u.z, Math.max(1.6, this.R / 118) * r); g.drawArrays(mode, 0, n);
      }
    }
    this.marks(t, now);
  }
  marks(t, now) {
    const x = this.top.getContext('2d'); x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); x.clearRect(0, 0, this.w, this.h);
    const up = css('--up-hi'), dn = css('--down-hi'), ink = css('--ink'), dusk = css('--dusk'), bg = css('--bg'), i = this.day ?? D.days.length - 1, span = { '1d': .03, '1w': .07, '1m': .13, ytd: .4, '1y': .45 }[this.period];
    x.lineCap = 'round';
    if (this.sel) this.arcs(x, t);
    const show = [];
    for (const p of this.pts) {
      const v = move(p.a, this.period, i), goal = .035 + clamp(Math.abs(v) / span, 0, 1) ** .7 * .24; p.h += (goal - p.h) * (calm.matches ? 1 : .16); p.mv = v;
      const q = this.view(p.v), k = 1 + p.h, tipIn = Math.hypot(q[0], q[1]) * k > 1; p.vis = q[2] > .02 || (q[2] > -.32 && tipIn); if (!p.vis) { p.sx = null; continue; }
      const [bx, by] = this.px(q), [tx, ty] = this.px(q, k), c = v >= 0 ? up : dn, shut = p.a.raw[i] == null && this.period === '1d' && i < D.days.length - 1, op = isOpen(p.a.mkt, now), on = this.sel === p.a.id || this.hot === p.a.id, f = q[2] > 0 ? 1 : .35;
      const lg = x.createLinearGradient(bx, by, tx, ty); lg.addColorStop(0, alpha(c, .15 * f)); lg.addColorStop(1, alpha(c, (shut ? .35 : 1) * f));
      x.strokeStyle = lg; x.lineWidth = on ? 5 : 3.2; x.beginPath(); x.moveTo(bx, by); x.lineTo(tx, ty); x.stroke();
      if (q[2] > 0) { x.fillStyle = alpha(c, .22); x.beginPath(); x.ellipse(bx, by, 7, 7 * Math.max(.25, q[2]), Math.atan2(-q[1], q[0]) + Math.PI / 2, 0, 7); x.fill(); }
      const rad = on ? 6 : 4.2; x.fillStyle = shut ? mix(css('--mid'), c, .3) : c; x.globalAlpha = f; x.beginPath(); x.arc(tx, ty, rad, 0, 7); x.fill();
      if (op || on) { x.strokeStyle = ink; x.lineWidth = 1.5; x.beginPath(); x.arc(tx, ty, rad + 3, 0, 7); x.stroke(); }
      x.globalAlpha = 1; p.sx = tx; p.sy = ty; p.z = q[2]; if (q[2] > .12) show.push(p);
    }
    // Labels go to the selected market first, then the biggest moves, wherever there is clear space.
    show.sort((a, b) => (b.a.id === this.sel) - (a.a.id === this.sel) || (b.a.id === this.hot) - (a.a.id === this.hot) || Math.abs(b.mv) - Math.abs(a.mv));
    const boxes = show.map(p => [p.sx - 7, p.sy - 7, p.sx + 7, p.sy + 7]), max = this.w > 900 ? 12 : 6; let n = 0;
    x.font = '500 13px Inter, system-ui, sans-serif'; x.textBaseline = 'middle';
    for (const p of show) {
      if (n >= max) break; const a = p.a.mkt.city, b = (dir(p.mv) === 'up' ? '▲ ' : dir(p.mv) === 'down' ? '▼ ' : '') + chg(p.a, p.mv), wa = x.measureText(a).width, w = wa + 7 + x.measureText(b).width;
      for (const lx of p.sx >= this.cx ? [p.sx + 13, p.sx - 13 - w] : [p.sx - 13 - w, p.sx + 13]) {
        const q = [lx - 4, p.sy - 10, lx + w + 4, p.sy + 10]; if (q[0] < 4 || q[2] > this.w - 4 || q[1] < 4 || this.keep.some(o => o[0] < q[2] && o[2] > q[0] && o[1] < q[3] && o[3] > q[1]) || boxes.some((o, k) => show[k] !== p && o[0] < q[2] && o[2] > q[0] && o[1] < q[3] && o[3] > q[1])) continue;
        x.lineWidth = 4; x.lineJoin = 'round'; x.strokeStyle = alpha(bg, .8); x.strokeText(a, lx, p.sy); x.strokeText(b, lx + wa + 7, p.sy);
        x.fillStyle = ink; x.fillText(a, lx, p.sy); x.fillStyle = p.mv >= 0 ? up : dn; x.fillText(b, lx + wa + 7, p.sy); boxes.push(q); n++; break;
      }
    }
    x.fillStyle = dusk;
  }
  peers(id) { const a = A(id); return this.pts.filter(p => p.a.id !== id).map(p => ({ p, c: corr(a, p.a) })).sort((u, v) => v.c - u.c).slice(0, 5); }
  arcs(x, t) {
    const from = this.pts.find(p => p.a.id === this.sel); if (!from) return;
    if (this.arcOf !== this.sel) { this.arcOf = this.sel; this.arcSet = this.peers(this.sel); this.arcT = t; }
    const grow = calm.matches ? 1 : clamp((t - this.arcT) / 900, 0, 1), ink = css('--ink');
    this.arcSet.forEach(({ p, c }, j) => {
      const a = from.v, b = p.v, om = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)), so = Math.sin(om) || 1, N = 48, lift = .05 + om * .13; let pen = false; x.beginPath();
      const pos = k => { const u = Math.sin((1 - k) * om) / so, w = Math.sin(k * om) / so, e = 1 + lift * Math.sin(Math.PI * k); return this.view([(a[0] * u + b[0] * w) * e, (a[1] * u + b[1] * w) * e, (a[2] * u + b[2] * w) * e]); };
      for (let k = 0; k <= N * grow; k++) { const q = pos(k / N), ok = q[2] > 0 || Math.hypot(q[0], q[1]) > 1, [X, Y] = this.px(q); if (ok) { pen ? x.lineTo(X, Y) : x.moveTo(X, Y); pen = true; } else pen = false; }
      x.strokeStyle = alpha(ink, .22 + clamp(c, 0, 1) * .5); x.lineWidth = .8 + clamp(c, 0, 1) * 2.6; x.stroke();
      if (!calm.matches && grow >= 1) { const q = pos((t / 2600 + j * .21) % 1); if (q[2] > 0 || Math.hypot(q[0], q[1]) > 1) { const [X, Y] = this.px(q); x.fillStyle = ink; x.beginPath(); x.arc(X, Y, 2.4, 0, 7); x.fill(); } }
    });
  }
  hit(x, y, r = 22) { let best = null, d = r; for (const p of this.pts) if (p.sx != null) { const q = Math.hypot(p.sx - x, p.sy - y); if (q < d) { d = q; best = p; } } return best; }
  input() {
    const c = this.top, ps = new Map(); let moved = 0, pinch = 0;
    const loc = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    c.addEventListener('pointerdown', e => { ps.set(e.pointerId, loc(e)); moved = 0; if (ps.size === 2) { const [a, b] = [...ps.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]) / this.zoom; } const [x, y] = loc(e); this.drag = Math.hypot(x - this.cx, y - this.cy) < this.R * 1.25; this.anim = null; this.vx = 0; if (this.drag) try { c.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } this.wake(); });
    c.addEventListener('pointermove', e => {
      const q = loc(e), o = ps.get(e.pointerId);
      if (!o) { const p = this.hit(...q); c.style.cursor = p ? 'pointer' : Math.hypot(q[0] - this.cx, q[1] - this.cy) < this.R ? 'grab' : ''; if (this.hot !== (p?.a.id ?? null)) { this.hot = p?.a.id ?? null; this.wake(); } this.hover(p, e); return; }
      ps.set(e.pointerId, q);
      if (ps.size === 2) { const [a, b] = [...ps.values()]; this.zoom = clamp(Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch, .8, 2.6); this.wake(); return; }
      if (!this.drag) return; const dx = q[0] - o[0], dy = q[1] - o[1], k = 57.3 / this.R; moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 4) { this.spin = false; this.lon -= dx * k; this.lat = clamp(this.lat + dy * k, -75, 75); this.vx = lerp(this.vx, -dx * k / 16, .5); this.hover(null); } this.wake();
    });
    const up = e => { if (!ps.delete(e.pointerId)) return; const was = this.drag; this.drag = ps.size > 0; if (moved <= 6 && e.type === 'pointerup') { this.vx = 0; const p = this.hit(...loc(e), e.pointerType === 'mouse' ? 22 : 30); if (p) this.pick(p.a); else if (was) this.pick(null); } this.wake(); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('pointerleave', () => { this.hover(null); if (this.hot) { this.hot = null; this.wake(); } });
    // Plain scrolling keeps moving the page; ctrl or a trackpad pinch zooms the globe.
    c.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); this.zoom = clamp(this.zoom * Math.exp(-e.deltaY * .006), .8, 2.6); this.wake(); }, { passive: false });
  }
}

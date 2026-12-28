// Canvas charts. PriceChart is the big one on an asset's page; lineChart is the small reusable one.
import { alpha, canvas2d, chg, clamp, compact, css, date, h, monthYear, num, onSize, pct, price, signed, tip, ticks, untip, ymd } from './util.js';
import { S } from './store.js';

const FONT = '12px Inter, system-ui, sans-serif';
export const SERIES = ['--s1', '--s2', '--s3', '--s4', '--s5'];

/* ---------- indicators ---------- */
const sma = (c, n) => { let q = 0; return c.map((v, i) => (q += v - (i >= n ? c[i - n] : 0), i >= n - 1 ? q / n : null)); };
const ema = (c, n) => { const k = 2 / (n + 1); let e; return c.map((v, i) => (e = i ? v * k + e * (1 - k) : v, i >= n - 1 ? e : null)); };
const boll = (c, n = 20) => { const m = sma(c, n); return [m, ...[2, -2].map(z => c.map((_, i) => { if (m[i] == null) return null; let q = 0; for (let k = i - n + 1; k <= i; k++) q += (c[k] - m[i]) ** 2; return m[i] + z * Math.sqrt(q / n); }))]; };
const rsi = (c, n = 14) => { let g = 0, l = 0; return c.map((v, i) => { if (!i) return null; const d = v - c[i - 1], u = Math.max(d, 0), w = Math.max(-d, 0); if (i <= n) { g += u / n; l += w / n; } else { g = (g * (n - 1) + u) / n; l = (l * (n - 1) + w) / n; } return i < n ? null : l ? 100 - 100 / (1 + g / l) : 100; }); };
export const STUDIES = [['sma50', 'Average 50'], ['sma200', 'Average 200'], ['ema20', 'Fast average 20'], ['boll', 'Bollinger bands'], ['vol', 'Volume'], ['rsi', 'RSI 14']];
export const RANGES = [['1d', '1D'], ['5d', '5D'], ['1m', '1M'], ['6m', '6M'], ['ytd', 'YTD'], ['1y', '1Y'], ['2y', '2Y'], ['5y', '5Y'], ['10y', '10Y']];

export class PriceChart {
  constructor(root, a, bars, o = {}) {
    Object.assign(this, { root, a, bars, type: 'area', range: '1y', log: false, studies: new Set(['vol']), measure: false, others: [], on: () => {} }, o);
    this.c = h('canvas', { tabindex: 0, role: 'img', 'aria-label': `${a.name} price chart. Left and right arrows read each point; plus and minus zoom.` });
    root.append(this.c); this.input();
    this.stop = onSize(root, w => { this.w = w; this.H = clamp(w * .52, 320, 520); this.fit(); this.draw(); });
  }
  // Pick the bar size that suits the range: 15-minute, daily or weekly.
  fit() {
    const r = this.range, B = this.bars, key = (r === '1d' || r === '5d') && B.i ? 'i' : r === '5y' || r === '10y' ? 'w' : 'd';
    this.key = key; this.b = B[key]; const t = this.b.t, n = t.length, end = t[n - 1];
    let from = 0;
    if (key === 'i') { if (r === '1d') { const day = q => Math.floor(q / 1440 - (this.a.cls === 'crypto' ? 0 : .17)); from = t.findIndex(q => this.a.cls === 'crypto' ? q > end - 1440 : day(q) === day(end)); } }
    else { const [y] = ymd(end), back = { '1m': 31, '6m': 183, '1y': 366, '2y': 731, '5y': 1827, '10y': 4000 }[r]; from = r === 'ytd' ? t.findLastIndex(q => ymd(q)[0] < y) : t.findIndex(q => q >= end - back); }
    this.i0 = Math.max(0, from); this.i1 = n - 1; this.x = null; this.m = null;
  }
  set(o) { const refit = o.range && o.range !== this.range; Object.assign(this, o); if (refit || o.range) this.fit(); this.draw(); }
  label(t, long) { if (this.key !== 'i') return date(t, long ? 'wy' : ''); const z = new Date(t * 6e4); return long ? z.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : z.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); }
  // Values a comparison had at each of this chart's dates.
  align(o) { if (o.key === this.key && o.vals) return o.vals; const B = o.bars[this.key] || o.bars.d; let k = 0; o.key = this.key; return o.vals = this.b.t.map(t => { while (k + 1 < B.t.length && B.t[k + 1] <= t) k++; return B.t[k] <= t ? B.c[k] : null; }); }
  draw() {
    const { w, H, b, a } = this; if (!w || !b) return;
    const x = canvas2d(this.c, w, H), ink = css('--ink'), dusk = css('--dusk'), line = css('--line'), up = css('--up'), dn = css('--down'), bg = css('--bg'), i0 = this.i0, i1 = this.i1;
    const cmp = this.others.length > 0, hasRsi = this.studies.has('rsi') && !cmp, hasVol = this.studies.has('vol') && b.v && !cmp, R = 68, L = 4, T = 14, ax = 26, rH = hasRsi ? 78 : 0, W = w - R - L, P = H - T - ax - rH;
    const a0 = Math.max(0, Math.floor(i0)), a1 = Math.min(b.t.length - 1, Math.ceil(i1)), base = b.c[a0];
    const X = i => L + (i - i0) / Math.max(1e-9, i1 - i0) * W, st = [];
    const vis = v => v.slice(a0, a1 + 1).filter(q => q != null);
    const f = cmp ? v => (a.cls === 'rate' ? v / base - 1 : v / base - 1) : v => v;
    let lo = Infinity, hi = -Infinity; const see = v => { for (const q of v) { if (q < lo) lo = q; if (q > hi) hi = q; } };
    if (this.type === 'candles' && !cmp) { see(vis(b.l)); see(vis(b.h)); } else see(vis(b.c).map(f));
    const lines = [];
    if (cmp) for (const o of this.others) { const v = this.align(o), z = v.slice(a0).find(q => q != null), q = v.map(p => p == null ? null : p / z - 1); see(vis(q)); lines.push({ v: q, c: css(o.color), a: o.a }); }
    else for (const [k, n, fn, c] of [['sma50', 50, sma, '--s2'], ['sma200', 200, sma, '--s1'], ['ema20', 20, ema, '--s3']]) if (this.studies.has(k)) { const v = fn(b.c, n); see(vis(v)); lines.push({ v, c: css(c), thin: 1, name: STUDIES.find(z => z[0] === k)[1] }); }
    let bb; if (this.studies.has('boll') && !cmp) { bb = boll(b.c); see(vis(bb[1])); see(vis(bb[2])); }
    const lg = this.log && !cmp && lo > 0, pad = (hi - lo || Math.abs(hi) * .01 || 1) * .07; if (!lg) { lo -= pad; hi += pad; } else { lo /= 1.03; hi *= 1.03; }
    const pH = hasVol ? P * .86 : P, Y = v => lg ? T + (Math.log(hi) - Math.log(v)) / (Math.log(hi) - Math.log(lo)) * pH : T + (hi - v) / (hi - lo) * pH;
    Object.assign(this, { X, Y, W, L, P, T, a0, a1, lines, inv: y => lg ? Math.exp(Math.log(hi) - (y - T) / pH * (Math.log(hi) - Math.log(lo))) : hi - (y - T) / pH * (hi - lo) });
    x.font = FONT; x.textBaseline = 'middle'; x.lineWidth = 1;
    const tk = ticks(lo, hi, lg ? 5 : Math.max(3, pH / 64)); if (lg) while (tk[0] <= 0) tk.shift();
    for (const v of tk) { const y = Math.round(Y(v)) + .5; x.strokeStyle = line; x.beginPath(); x.moveTo(L, y); x.lineTo(L + W, y); x.stroke(); if (!cmp && a1 === b.t.length - 1 && Math.abs(y - Y(b.c[a1])) < 17) continue; x.fillStyle = dusk; x.fillText(cmp ? pct(v, 0) : a.cls === 'rate' ? num(v, 2) + '%' : Math.abs(v) >= 1e4 ? num(v, 0) : num(v, tk.step >= 1 ? 0 : Math.min(6, Math.ceil(-Math.log10(tk.step)))), L + W + 8, y); }
    // Date labels, spaced so they never touch.
    x.fillStyle = dusk; x.textAlign = 'center'; const step = Math.max(1, Math.round((i1 - i0) / Math.max(2, Math.floor(W / 92)))), long = this.key !== 'i' && b.t[a1] - b.t[a0] > 400;
    for (let i = Math.ceil(i0 + step / 2); i < i1 - step / 4; i += step) { const u = X(i); if (u > 34 && u < L + W - 34) x.fillText(long ? monthYear(b.t[i]) : this.range === '5d' && this.key === 'i' ? new Date(b.t[i] * 6e4).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }) : this.label(b.t[i]), u, H - 10); }
    x.textAlign = 'left';
    x.save(); x.beginPath(); x.rect(L, 0, W, T + P + rH); x.clip();
    const bw = W / Math.max(1, i1 - i0);
    if (hasVol) { let mv = 0; for (let i = a0; i <= a1; i++) mv = Math.max(mv, b.v[i]); for (let i = a0; i <= a1; i++) { const q = b.v[i] / mv * P * .16; x.fillStyle = alpha(b.c[i] >= b.o[i] ? up : dn, .38); x.fillRect(X(i) - Math.max(.5, bw * .36), T + P - q, Math.max(1, bw * .72), q); } }
    const path = v => { let pen = false; x.beginPath(); for (let i = a0; i <= a1; i++) { if (v[i] == null) { pen = false; continue; } pen ? x.lineTo(X(i), Y(v[i])) : x.moveTo(X(i), Y(v[i])); pen = true; } };
    if (bb) { x.beginPath(); let pen = false; for (let i = a0; i <= a1; i++) if (bb[1][i] != null) { pen ? x.lineTo(X(i), Y(bb[1][i])) : x.moveTo(X(i), Y(bb[1][i])); pen = true; } for (let i = a1; i >= a0; i--) if (bb[2][i] != null) x.lineTo(X(i), Y(bb[2][i])); x.closePath(); x.fillStyle = alpha(css('--s3'), .1); x.fill(); }
    x.lineJoin = x.lineCap = 'round';
    if (this.type === 'candles' && !cmp) {
      for (let i = a0; i <= a1; i++) { const u = X(i), c = b.c[i] >= b.o[i] ? up : dn, y0 = Y(Math.max(b.o[i], b.c[i])), y1 = Y(Math.min(b.o[i], b.c[i])), cw = Math.max(1, Math.min(18, bw * .68)); x.strokeStyle = x.fillStyle = c; x.lineWidth = 1; x.beginPath(); x.moveTo(u, Y(b.h[i])); x.lineTo(u, Y(b.l[i])); x.stroke(); x.fillRect(u - cw / 2, y0, cw, Math.max(1, y1 - y0)); }
    } else {
      const v = b.c.map(f), c = css('--ink');
      if (!cmp) { path(v); x.lineTo(X(a1), T + P); x.lineTo(X(a0), T + P); x.closePath(); const g = x.createLinearGradient(0, T, 0, T + P), t = css(b.c[a1] >= base ? '--up' : '--down'); g.addColorStop(0, alpha(t, .3)); g.addColorStop(1, alpha(t, 0)); x.fillStyle = g; x.fill(); }
      path(v); x.strokeStyle = c; x.lineWidth = 2; x.stroke();
    }
    for (const q of lines) { path(q.v); x.strokeStyle = q.c; x.lineWidth = q.thin ? 1.5 : 2; x.stroke(); }
    // The person's own marks: what they paid, and any alerts.
    const mark = (v, txt, col) => { const y = Y(v); if (y < T || y > T + pH) return; x.setLineDash([6, 4]); x.strokeStyle = col; x.lineWidth = 1.5; x.beginPath(); x.moveTo(L, y); x.lineTo(L + W, y); x.stroke(); x.setLineDash([]); x.lineWidth = 4; x.strokeStyle = bg; x.strokeText(txt, L + 8, y - 9); x.fillStyle = ink; x.fillText(txt, L + 8, y - 9); };
    if (!cmp) { const hold = S.example ? null : S.holdings.find(q => q.asset === a.id && q.cost); if (hold) mark(hold.cost, 'Your cost ' + price(a, hold.cost), dusk); for (const q of S.alerts) if (q.asset === a.id && !q.hit) mark(q.at, 'Alert ' + price(a, q.at), dusk); }
    if (hasRsi) { const v = rsi(b.c), y0 = T + P + 14, hh = rH - 18, RY = q => y0 + (100 - q) / 100 * hh; x.strokeStyle = line; x.lineWidth = 1; for (const q of [30, 70]) { x.beginPath(); x.moveTo(L, RY(q)); x.lineTo(L + W, RY(q)); x.stroke(); } x.beginPath(); let pen = false; for (let i = a0; i <= a1; i++) if (v[i] != null) { pen ? x.lineTo(X(i), RY(v[i])) : x.moveTo(X(i), RY(v[i])); pen = true; } x.strokeStyle = css('--s1'); x.lineWidth = 1.5; x.stroke(); this.rsi = v; x.fillStyle = dusk; x.fillText('RSI', L + 6, y0 + 8); } else this.rsi = null;
    x.restore();
    if (hasRsi) { x.fillStyle = dusk; const y0 = T + P + 14, hh = rH - 18; for (const q of [30, 70]) x.fillText(q, L + W + 8, y0 + (100 - q) / 100 * hh); }
    // Last price tag
    if (a1 === b.t.length - 1 && !cmp) { const v = b.c[a1], y = clamp(Y(v), T, T + pH); x.fillStyle = ink; x.beginPath(); x.roundRect(L + W + 3, y - 10, R - 4, 20, 4); x.fill(); x.fillStyle = bg; x.font = '600 ' + FONT; x.fillText(v >= 1e5 ? num(v, 0) : price(a, v).replace('$', ''), L + W + 8, y + .5); x.font = FONT; }
    if (this.m) { const [p, q] = [Math.min(...this.m), Math.max(...this.m)], v0 = b.c[p], v1 = b.c[q], ch = a.cls === 'rate' ? v1 - v0 : v1 / v0 - 1, c = ch >= 0 ? up : dn, u0 = X(p), u1 = X(q); x.fillStyle = alpha(c, .16); x.fillRect(u0, T, u1 - u0, P); x.strokeStyle = c; x.lineWidth = 1; for (const u of [u0, u1]) { x.beginPath(); x.moveTo(u, T); x.lineTo(u, T + P); x.stroke(); } const d = this.key === 'i' ? null : b.t[q] - b.t[p], txt = `${chg(a, ch)}${d ? ` in ${d} days` : ''}`; x.font = '600 14px Inter, system-ui, sans-serif'; const tw = x.measureText(txt).width, tx = clamp((u0 + u1) / 2 - tw / 2, L + 6, L + W - tw - 6); x.fillStyle = ink; x.beginPath(); x.roundRect(tx - 9, T + 6, tw + 18, 28, 6); x.fill(); x.fillStyle = bg; x.fillText(txt, tx, T + 20.5); x.font = FONT; }
    const i = this.x; if (i != null && i >= a0 && i <= a1) { const u = X(i); x.strokeStyle = dusk; x.lineWidth = 1; x.beginPath(); x.moveTo(Math.round(u) + .5, T); x.lineTo(Math.round(u) + .5, T + P + rH); x.stroke(); for (const [v, c] of [[f(b.c[i]), ink], ...lines.filter(q => q.v[i] != null).map(q => [q.v[i], q.c])]) { x.fillStyle = bg; x.beginPath(); x.arc(u, Y(v), 6, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(u, Y(v), 4, 0, 7); x.fill(); } }
    const k = i ?? a1; this.on({ i: k, t: this.label(b.t[k], true), o: b.o?.[k], h: b.h?.[k], l: b.l?.[k], c: b.c[k], v: b.v?.[k], from: base, ch: a.cls === 'rate' ? b.c[k] - base : b.c[k] / base - 1, since: this.label(b.t[a0], true), lines, rsi: this.rsi?.[k], hover: i != null, a0, a1 });
  }
  input() {
    const c = this.c, ps = new Map(); let start = null, pinch = null;
    const loc = e => { const b = c.getBoundingClientRect(); return e.clientX - b.left; };
    const idx = u => clamp(Math.round(this.i0 + (u - this.L) / this.W * (this.i1 - this.i0)), this.a0, this.a1);
    const view = (p, q) => { const n = this.b.t.length - 1, len = clamp(q - p, 8, n); p = clamp(p, 0, n - len); this.i0 = p; this.i1 = p + len; this.draw(); };
    c.addEventListener('pointerdown', e => { ps.set(e.pointerId, loc(e)); const u = loc(e); if (ps.size === 2) { const [p, q] = [...ps.values()]; pinch = { d: Math.abs(p - q) || 1, i0: this.i0, i1: this.i1, mid: this.i0 + ((p + q) / 2 - this.L) / this.W * (this.i1 - this.i0) }; this.m = null; return; } start = { u, i0: this.i0, i1: this.i1, meas: this.measure || e.shiftKey, touch: e.pointerType === 'touch' }; if (start.meas) this.m = [idx(u), idx(u)]; else this.m = null; try { c.setPointerCapture(e.pointerId); } catch { /* synthetic */ } this.x = idx(u); this.draw(); });
    c.addEventListener('pointermove', e => {
      const u = loc(e); if (ps.has(e.pointerId)) ps.set(e.pointerId, u);
      if (ps.size === 2 && pinch) { const [p, q] = [...ps.values()], k = pinch.d / Math.max(20, Math.abs(p - q)), len = (pinch.i1 - pinch.i0) * k, r = (pinch.mid - pinch.i0) / (pinch.i1 - pinch.i0); view(pinch.mid - len * r, pinch.mid + len * (1 - r)); return; }
      if (start && ps.size) { if (start.meas) { this.m[1] = idx(u); this.x = null; this.draw(); return; } if (!start.touch && Math.abs(u - start.u) > 3) { const d = (u - start.u) / this.W * (start.i1 - start.i0); this.x = null; view(start.i0 - d, start.i1 - d); return; } }
      this.x = idx(u); this.draw();
    });
    const end = e => { ps.delete(e.pointerId); if (ps.size < 2) pinch = null; if (!ps.size) { start = null; if (this.m && this.m[0] === this.m[1]) { this.m = null; this.draw(); } if (e.pointerType === 'touch') { this.x = null; this.draw(); } } };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    c.addEventListener('pointerleave', () => { if (!ps.size) { this.x = null; this.draw(); } });
    const zoom = (k, r = .5) => { const len = this.i1 - this.i0, m = this.i0 + len * r; view(m - len * k * r, m + len * k * (1 - r)); };
    c.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); const d = e.deltaX / this.W * (this.i1 - this.i0); view(this.i0 + d, this.i1 + d); } else if (e.ctrlKey || e.metaKey || this.wheel) { e.preventDefault(); zoom(Math.exp(e.deltaY * .0016), clamp((loc(e) - this.L) / this.W, 0, 1)); } }, { passive: false });
    // The wheel zooms only once the chart has been clicked, so the page still scrolls past it.
    c.addEventListener('focus', () => { this.wheel = true; }); c.addEventListener('blur', () => { this.wheel = false; this.x = null; this.draw(); });
    c.addEventListener('dblclick', () => { this.fit(); this.draw(); });
    c.addEventListener('keydown', e => { const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (n) { this.x = clamp((this.x ?? this.a1) + n * (e.shiftKey ? 10 : 1), 0, this.b.t.length - 1); if (this.x < this.i0) view(this.x, this.x + this.i1 - this.i0); else if (this.x > this.i1) view(this.x - this.i1 + this.i0, this.x); else this.draw(); } else if (e.key === '+' || e.key === '=') zoom(.8); else if (e.key === '-') zoom(1.25); else if (e.key === 'Escape') { this.m = null; this.x = null; this.draw(); } else return; e.preventDefault(); e.stopPropagation(); });
  }
}

/* ---------- small line chart ----------
   series: [{name, vals, color, area, dash}], x labels from label(i, long), y format fmt(v) */
export function lineChart(root, get, o = {}) {
  const c = h('canvas', { tabindex: 0, role: 'img', 'aria-label': o.label || 'Line chart' }); root.append(c); let w = 0, hot = null, st = null;
  const draw = () => {
    if (!w) return; const d = get(), H = o.height?.(w) ?? clamp(w * .42, 220, 360), x = canvas2d(c, w, H), n = d.series[0].vals.length, ink = css('--ink'), dusk = css('--dusk'), bg = css(o.bg || '--bg');
    x.font = FONT; x.textBaseline = 'middle'; x.lineWidth = 1; const all = d.series.flatMap(q => q.vals).filter(v => v != null); let lo = Math.min(...all), hi = Math.max(...all); if (o.zero) lo = Math.min(0, lo); const pad = (hi - lo || 1) * .08; hi += pad; if (!(o.zero && lo === 0)) lo -= pad;
    const T = 12, B = 28, tk = ticks(lo, hi, 4), R = Math.max(...tk.map(v => x.measureText(d.fmt(v, true)).width)) + 14, W = w - R - 6, P = H - T - B, X = i => 6 + (d.at ? d.at(i) : i / Math.max(1, n - 1)) * (W - 8), Y = v => T + (hi - v) / (hi - lo) * P;
    for (const v of tk) { const y = Math.round(Y(v)) + .5; x.strokeStyle = v === 0 ? css('--line2') : css('--line'); x.beginPath(); x.moveTo(6, y); x.lineTo(6 + W, y); x.stroke(); x.fillStyle = dusk; x.fillText(d.fmt(v, true), w - R + 10, y); }
    x.textAlign = 'center'; let lastX = -99; const xs = d.ticks || Array.from({ length: Math.max(2, Math.floor(W / 100)) }, (_, k, q = Math.max(2, Math.floor(W / 100))) => Math.round((k + .5) * (n - 1) / q)); for (const i of xs) { const t = d.label(i), tw = x.measureText(t).width / 2, u = clamp(X(i), tw + 2, w - R - tw); if (u - tw > lastX + 10) { x.fillStyle = dusk; x.fillText(t, u, H - 10); lastX = u + tw; } } x.textAlign = 'left';
    x.lineJoin = x.lineCap = 'round';
    for (const q of d.series) { const p = q.vals.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean); if (!p.length) continue; const go = () => { x.beginPath(); p.forEach(([u, y], i) => i ? x.lineTo(u, y) : x.moveTo(u, y)); }; const col = css(q.color); if (q.area) { go(); x.lineTo(p.at(-1)[0], T + P); x.lineTo(p[0][0], T + P); x.closePath(); const g = x.createLinearGradient(0, T, 0, T + P), k = css(q.area); g.addColorStop(0, alpha(k, .28)); g.addColorStop(1, alpha(k, 0)); x.fillStyle = g; x.fill(); } go(); x.strokeStyle = col; x.lineWidth = q.dash ? 1.5 : 2; if (q.dash) x.setLineDash([5, 4]); x.stroke(); x.setLineDash([]); if (q.dots) for (const [u, y] of p) { x.fillStyle = bg; x.beginPath(); x.arc(u, y, 6, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(u, y, 4, 0, 7); x.fill(); } }
    if (d.mark != null) { const u = X(d.mark.i); x.setLineDash([6, 4]); x.strokeStyle = dusk; x.lineWidth = 1.5; x.beginPath(); x.moveTo(u, T); x.lineTo(u, T + P); x.stroke(); x.setLineDash([]); const tw = x.measureText(d.mark.text).width, tx = u + tw + 14 > 6 + W ? u - tw - 8 : u + 8; x.lineWidth = 4; x.strokeStyle = bg; x.strokeText(d.mark.text, tx, T + 10); x.fillStyle = ink; x.fillText(d.mark.text, tx, T + 10); }
    if (hot != null && hot < n) { const u = X(hot); x.strokeStyle = dusk; x.lineWidth = 1; x.beginPath(); x.moveTo(Math.round(u) + .5, T); x.lineTo(Math.round(u) + .5, T + P); x.stroke(); for (const q of d.series) if (q.vals[hot] != null) { x.fillStyle = bg; x.beginPath(); x.arc(u, Y(q.vals[hot]), 6, 0, 7); x.fill(); x.fillStyle = css(q.color); x.beginPath(); x.arc(u, Y(q.vals[hot]), 4, 0, 7); x.fill(); } }
    st = { X, n, d };
  };
  const show = (i, cx, cy) => { hot = i; draw(); const d = st.d; tip(cx, cy, d.label(i, true), d.series.filter(q => q.vals[i] != null).map(q => [css(q.color), d.fmt(q.vals[i]), q.name])); o.hover?.(i); };
  const near = u => { let b = 0, m = 1e9; for (let i = 0; i < st.n; i++) { const k = Math.abs(st.X(i) - u); if (k < m) { m = k; b = i; } } return b; };
  const off = () => { hot = null; untip(); draw(); o.hover?.(null); };
  c.addEventListener('pointermove', e => { if (st) { const b = c.getBoundingClientRect(); show(near(e.clientX - b.left), e.clientX, e.clientY); } });
  c.addEventListener('pointerleave', off); c.addEventListener('blur', off);
  c.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!k || !st) return; e.preventDefault(); e.stopPropagation(); const i = clamp((hot ?? st.n) + k, 0, st.n - 1), b = c.getBoundingClientRect(); show(i, b.left + st.X(i), b.top + 60); });
  if (o.pick) { c.style.cursor = 'pointer'; c.addEventListener('click', e => { if (st) o.pick(near(e.clientX - c.getBoundingClientRect().left)); }); }
  const stop = onSize(root, n => { w = n; draw(); });
  return { draw, stop, el: c };
}
export { compact, signed };

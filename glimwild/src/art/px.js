// A little pixel canvas for hand-built art. Colours are 32-bit values from the palette; a colour may also be a function of (x, y).
import { canvas } from './shape.js';
import { U32 } from './pal.js';
import { bits } from '../core/font.js';
import { hash, bayer } from '../core/util.js';
export const U = U32;
/** Pick a ramp level from a fractional value with an ordered dither. */
export const dz = (ramp, v, x, y) => { const r = U32[ramp], i = Math.floor(v + bayer(x, y)); return r[i < 0 ? 0 : i >= r.length ? r.length - 1 : i]; };
const DN = [[0, 1], [0, 2], [-1, 1], [1, 1], [-1, 0], [1, 0]], RT = [[1, 0], [2, 0], [1, 1], [1, -1], [0, 1], [0, -1]], LF = [[-1, 0], [-2, 0], [-1, -1], [-1, 1], [0, -1], [0, 1]], UPS = [[0, -1], [0, -2], [1, -1], [-1, -1], [1, 0], [-1, 0]];
/** For each colour, its ramp's outline shade and the one above. */
const TINT = new Map(); for (const k in U32) if (k !== 'ink' && k !== 'asph') U32[k].forEach(v => { if (!TINT.has(v)) TINT.set(v, [U32[k][0], k === 'cream' || k === 'sand' || k === 'way' || k === 'pav' || k === 'ter' || k === 'turf' || k === 'tar' || k === 'frost' ? U32.umber[1] : U32[k][1]]); });
export class Px {
  constructor(w, h) { this.w = w | 0; this.h = h | 0; this.d = new Uint32Array(this.w * this.h); }
  set(x, y, v) { if (v && x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = v; return this; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  clr(x, y, w = 1, h = 1) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (x + i >= 0 && x + i < this.w && y + j >= 0 && y + j < this.h) this.d[(y + j) * this.w + x + i] = 0; return this; }
  rect(x, y, w, h, v) { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); const f = typeof v === 'function'; for (let j = Math.max(0, -y); j < h && y + j < this.h; j++) for (let i = Math.max(0, -x); i < w && x + i < this.w; i++) { const c = f ? v(i, j, x + i, y + j) : v; if (c) this.d[(y + j) * this.w + x + i] = c; } return this; }
  box(x, y, w, h, v) { this.rect(x, y, w, 1, v); this.rect(x, y + h - 1, w, 1, v); this.rect(x, y, 1, h, v); this.rect(x + w - 1, y, 1, h, v); return this; }
  /** Filled box with an outline, a lit top edge and a shaded foot. */
  slab(x, y, w, h, ramp, l = 3, o = 0) { const r = U32[ramp]; this.rect(x, y, w, h, r[l]); this.rect(x + 1, y + 1, w - 2, 1, r[Math.min(5, l + 1)]); this.rect(x + 1, y + h - 2, w - 2, 1, r[Math.max(0, l - 1)]); this.box(x, y, w, h, r[o]); return this; }
  line(x0, y0, x1, y1, v, w = 1) { const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w, v); return this; }
  ell(cx, cy, rx, ry, v) { const f = typeof v === 'function'; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x - cx) / (rx + 0.25), w = (y - cy) / (ry + 0.25); if (u * u + w * w <= 1) { if (v === 0) this.clr(x, y); else this.set(x, y, f ? v(u, w, x, y) : v); } } return this; }
  /** Shaded ball. */
  ball(cx, cy, rx, ry, ramp, l = 3) { return this.ell(cx, cy, rx, ry, (u, w, x, y) => dz(ramp, l - 0.2 - u * 0.9 - w * 1.2, x, y)); }
  poly(pts, v) { const f = typeof v === 'function', ys = pts.map(p => p[1]), a = Math.floor(Math.min(...ys)), b = Math.ceil(Math.max(...ys)); for (let y = a; y <= b; y++) { const X = []; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [x0, y0] = pts[i], [x1, y1] = pts[j], q = y + 0.5; if (y0 > q !== y1 > q) X.push(x0 + (q - y0) * (x1 - x0) / (y1 - y0)); } X.sort((m, n) => m - n); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.round(X[i]); x < Math.round(X[i + 1]); x++) this.set(x, y, f ? v(x, y) : v); } return this; }
  text(s, x, y, v, sh = 0) { bits(s).forEach((r, j) => r.forEach((b, i) => { if (b) { if (sh) this.set(x + i, y + j + 1, sh); } })); bits(s).forEach((r, j) => r.forEach((b, i) => { if (b) this.set(x + i, y + j, v); })); return this; }
  /** Rows of characters; map gives each one a colour. '.' and space are clear. */
  art(x, y, rows, map) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = map[r[i]]; if (c) this.set(x + i, y + j, c); } }); return this; }
  blit(q, x, y, flip = 0) { for (let j = 0; j < q.h; j++) for (let i = 0; i < q.w; i++) { const c = q.d[j * q.w + (flip ? q.w - 1 - i : i)]; if (c) this.set(x + i, y + j, c); } return this; }
  /** Grow a one-pixel outline around everything drawn so far. */
  edge(v = U32.ink[0]) { const d = this.d.slice(), w = this.w, h = this.h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (d[i]) continue; if (x && d[i - 1] || x < w - 1 && d[i + 1] || y && d[i - w] || y < h - 1 && d[i + w]) this.d[i] = v; } return this; }
  /** Scatter flecks of a colour over what is already painted. */
  fleck(x, y, w, h, n, v, seed = 1) { for (let k = 0; k < n; k++) { const X = x + Math.floor(hash(k, seed, 1) * w), Y = y + Math.floor(hash(k, seed, 2) * h); if (this.get(X, Y)) this.set(X, Y, v); } return this; }
  canvas(hard) { if (!hard) this.soften(); const cv = canvas(this.w, this.h), g = cv.getContext('2d'), im = g.createImageData(this.w, this.h); new Uint32Array(im.data.buffer).set(this.d); g.putImageData(im, 0, 0); if (!hard) cv.px = this.d; return cv; }
  /** Outlines take a dark tint of whatever they go round, lighter where the light falls. */
  soften() {
    const d = this.d, w = this.w, h = this.h, K = U32.ink[0], out = []; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { if (d[i] !== K) continue; const l = x ? d[i - 1] : 0, r = x < w - 1 ? d[i + 1] : 0, u = y ? d[i - w] : 0, b = y < h - 1 ? d[i + w] : K; if (l && r && u && b) continue; let c = 0; for (const [X, Y] of !u ? DN : !l ? RT : !r ? LF : UPS) { const a = x + X, e = y + Y; if (a < 0 || e < 0 || a >= w || e >= h) continue; const v = d[e * w + a]; if (v && v !== K) { c = v; break; } } const t = c && TINT.get(c); if (t) out.push(i, !u || !l && b ? t[1] : t[0]); }
    for (let k = 0; k < out.length; k += 2) d[out[k]] = out[k + 1]; return this;
  }
  /** Sprite with its foot at (ox, oy). */
  sprite(ox = this.w >> 1, oy = this.h - 1, more) { return { c: this.canvas(), ox, oy, w: this.w, h: this.h, ...more }; }
}

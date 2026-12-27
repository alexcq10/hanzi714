// Window frames, buttons and lists. Everything can be tapped or driven with a pad.
import { P } from '../art/pal.js';
import { text, width, wrap, LH } from '../core/font.js';
export { text, width, wrap, LH };
export const C = { bg: P.teal[0], bg2: P.ink[2], line: P.gold[4], dim: P.ink[4], soft: P.ink[5], txt: P.cream[4], hi: P.gold[4], red: P.ember[3], ok: P.leaf[4], blue: P.tide[4], shade: P.ink[0] };
const INS = { 1: [1], 2: [2, 1], 3: [3, 1, 1], 4: [4, 2, 1, 1], 5: [5, 3, 2, 1, 1] };
/** A filled box with soft pixel corners. */
export function round(g, c, x, y, w, h, r = 3) { r = Math.min(r, h >> 1, 5); const N = INS[r] || []; g.fillStyle = c; for (let i = 0; i < N.length; i++) { g.fillRect(x + N[i], y + i, w - N[i] * 2, 1); g.fillRect(x + N[i], y + h - 1 - i, w - N[i] * 2, 1); } g.fillRect(x, y + N.length, w, h - N.length * 2); }
/** A framed panel. dark = night-blue sign | paper = a page of the Guide | plain = small dark bubble | candy = a bright prize card | ticket = punched card */
export function panel(g, x, y, w, h, style = 'dark') {
  x |= 0; y |= 0; w |= 0; h |= 0; const b = (c, i, r) => round(g, c, x + i, y + i, w - i * 2, h - i * 2, r), R = (c, a, d, u, v) => { g.fillStyle = c; g.fillRect(x + a, y + d, u, v); };
  if (style === 'plain') { round(g, 'rgba(11,10,34,.32)', x + 1, y + 2, w, h, 4); b(P.ink[0], 0, 4); round(g, P.teal[0], x + 1, y + 1, w - 2, h - 2, 4); R(P.teal[1], 5, 1, w - 10, 1); return; }
  if (style === 'ticket') { b(P.umber[1], 0, 2); b(P.cream[4], 1, 2); R(P.cream[5], 3, 1, w - 6, 1); R(P.cream[2], 3, h - 2, w - 6, 1); for (let j = 5; j < h - 6; j += 5) { R(P.umber[1], 0, j, 1, 3); R(P.umber[1], w - 1, j, 1, 3); g.clearRect(x, y + j, 1, 2); g.clearRect(x + w - 1, y + j, 1, 2); } return; }
  round(g, 'rgba(11,10,34,.16)', x + 3, y + 5, w, h, 5); round(g, 'rgba(11,10,34,.30)', x + 1, y + 3, w, h, 5);
  if (style === 'paper' || style === 'candy') { const c = style === 'candy'; b(P.umber[0], 0, 5); round(g, c ? P.gold[4] : P.tan[4], x + 1, y + 1, w - 2, h - 2, 5); if (c) { R(P.gold[5], 5, 1, w - 10, 1); R(P.gold[2], 5, h - 2, w - 10, 1); } round(g, c ? P.gold[2] : P.tan[3], x + 3, y + 3, w - 6, h - 6, 4); round(g, P.cream[5], x + 3, y + 4, w - 6, h - 7, 4); round(g, P.cream[4], x + 4, y + 4, w - 8, h - 8, 4); R(P.cream[5], 8, 4, w - 16, 1); return; }
  b(P.ink[0], 0, 5); round(g, P.cream[5], x + 1, y + 1, w - 2, h - 2, 5); R(P.tan[4], 5, h - 2, w - 10, 1); round(g, P.teal[1], x + 3, y + 3, w - 6, h - 6, 4); round(g, P.teal[0], x + 4, y + 4, w - 8, h - 8, 4); R(P.teal[1], 8, 4, w - 16, 1);
}
export function bar(g, x, y, w, v, max, ramp = 'leaf', h = 4) { const f = Math.max(0, Math.min(1, v / max)), n = Math.ceil((w - 2) * f - 1e-6); g.fillStyle = P.ink[0]; g.fillRect(x, y, w, h + 2); g.fillStyle = P.ink[2]; g.fillRect(x + 1, y + 1, w - 2, h); if (n > 0) { g.fillStyle = P[ramp][3]; g.fillRect(x + 1, y + 1, n, h); g.fillStyle = P[ramp][4]; g.fillRect(x + 1, y + 1, n, 1); if (h > 2) { g.fillStyle = P[ramp][2]; g.fillRect(x + 1, y + h, n, 1); } } }

/** Focusable things on screen this frame. Scenes call begin(), then btn() for each, then end(). */
export class Focus {
  constructor(game) { this.g = game; this.id = null; this.items = []; this.prev = []; this.t = 0; }
  begin() { this.prev = this.items; this.items = []; this.go = null; const I = this.g.input; if (this.locked) return; if (this.id === null || !this.prev.some(q => q.id === this.id)) { if (this.prev.length) this.id = (this.prev.find(q => q.first) || this.prev[0]).id; }
    const cur = this.prev.find(q => q.id === this.id); for (const [k, dx, dy] of [['mup', 0, -1], ['mdown', 0, 1], ['mleft', -1, 0], ['mright', 1, 0]]) if (cur && I.take(k)) { let b = null, bd = 1e9; const cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2; for (const q of this.prev) { if (q === cur || q.off) continue; const ax = q.x + q.w / 2 - cx, ay = q.y + q.h / 2 - cy, f = ax * dx + ay * dy, s = Math.abs(ax * dy) + Math.abs(ay * dx); if (f < 3) continue; const over = dx ? !(q.y + q.h <= cur.y + 1 || q.y >= cur.y + cur.h - 1) : !(q.x + q.w <= cur.x + 1 || q.x >= cur.x + cur.w - 1); const d = f + s * (over ? 0.4 : 2.4); if (d < bd) { bd = d; b = q; } } if (b) { this.id = b.id; this.g.audio.sfx('move'); } }
    if (I.take('a') && cur) this.go = this.id; }
  /** Registers a target; returns true on the frame it is chosen. */
  btn(id, x, y, w, h, o = {}) { this.items.push({ id, x, y, w, h, ...o }); if (this.locked) return false; let hit = false; const c = o.cy, ty = c ? Math.max(y, c[0]) : y, tb = c ? Math.min(y + h, c[1]) : y + h; if (tb > ty && this.g.input.tap(x, ty, w, tb - ty)) { this.id = id; hit = true; } if (this.go === id) { this.go = null; hit = true; } if (hit && !o.quiet) this.g.audio.sfx(o.off ? 'no' : o.snd || 'ok'); return hit && !o.off; }
  is(id) { return this.id === id && !this.locked; }
}
const now = () => performance.now() / 1000;
/** A chunky button: a coloured cap on a darker edge. The chosen one turns gold and will not sit still. */
export function button(F, g, id, x, y, w, h, label, o = {}) {
  const hit = F.btn(id, x, y, w, h, o), on = F.is(id), c = o.c || 'teal', R = P[c]; x |= 0; y |= 0; w |= 0; h |= 0; if (on && !F.locked) { const t = now(), k = F.id !== F.pid ? 0 : Math.min(1, (t - F.pt) * 6); if (F.id !== F.pid) { F.pid = F.id; F.pt = t; } const d = k < 1 ? Math.round(Math.sin(k * Math.PI) * 2) : Math.sin(t * 5) > 0.4 ? 1 : 0; x -= d; w += d * 2; if (k < 1) { y -= 1; } }
  const top = o.off ? P.ink[3] : on ? P.gold[4] : R[2], lit = o.off ? P.ink[3] : on ? P.gold[5] : R[3], low = o.off ? P.ink[1] : on ? P.gold[1] : R[0], r = h > 16 ? 4 : 3; round(g, P.ink[0], x, y, w, h, r + 1); round(g, low, x + 1, y + 1, w - 2, h - 2, r); round(g, top, x + 1, y + 1, w - 2, h - 5, r); g.fillStyle = lit; g.fillRect(x + r + 1, y + 1, w - r * 2 - 2, 1); g.fillRect(x + 3, y + 2, 2, 1);
  const col = o.off ? P.ink[4] : on ? P.umber[0] : P.cream[5], ty = y + ((h - 3) - 7 >> 1) + 1; if (label) { if (o.al === 'l') text(g, label, x + (o.pad || 6), ty, col); else text(g, label, x + (w >> 1), ty, col, { al: 'c' }); } return hit;
}
/** The little arrow beside a chosen row, bouncing. */
export function cursor(g, x, y, t) { const d = Math.round(Math.abs(Math.sin(t * 6)) * 2); g.fillStyle = P.ink[0]; for (let i = -1; i < 5; i++) g.fillRect(x + i + d, y + Math.max(i, 0) - 1, 1, 9 - Math.max(i, 0) * 2); g.fillStyle = P.ember[3]; for (let i = 0; i < 4; i++) g.fillRect(x + i + d, y + i, 1, 7 - i * 2); g.fillStyle = P.ember[4]; g.fillRect(x + d, y, 1, 3); }

/** A list that slides under your thumb and follows the cursor. */
export class Scroll {
  constructor() { this.y = 0; this.v = 0; this.max = 0; }
  begin(game, F, g, x, y, w, h, total) { this.box = [x, y, w, h]; this.max = Math.max(0, total - h); const I = game.input, p = I.pointer; if (p && p.x >= x && p.x < x + w && p.y >= y && p.y < y + h || this.grab && p) { this.grab = 1; this.y -= I.drag || 0; this.v = -(I.drag || 0) * 0.6 + this.v * 0.4; } else { this.grab = 0; this.y += this.v; this.v *= 0.88; if (Math.abs(this.v) < 0.1) this.v = 0; } const it = F.prev.find(q => q.id === F.id); if (it && it.cy && this.last !== F.id && !this.grab) { if (it.y < y) this.y -= y - it.y + 4; else if (it.y + it.h > y + h) this.y += it.y + it.h - y - h + 4; } this.last = F.id; this.y = Math.max(0, Math.min(this.max, this.y)); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); return Math.round(-this.y); }
  end(g) { g.restore(); if (this.max > 0) { const [x, y, w, h] = this.box, n = Math.max(10, Math.round(h * h / (h + this.max))); g.fillStyle = P.ink[0]; g.fillRect(x + w - 2, y, 2, h); g.fillStyle = P.gold[3]; g.fillRect(x + w - 2, y + Math.round((h - n) * this.y / this.max), 2, n); } }
  get cy() { return [this.box[1], this.box[1] + this.box[3]]; }
}

// Conversation: a paper box, a portrait, letters that type themselves, and choices.
import { P } from '../art/pal.js';
import { text, width, wrap, LH, panel, cursor, C } from './kit.js';
import { personSprite, LOOKS } from '../art/people.js';
import { glimSprite } from '../world/ents.js';
import { GLIM_ART } from '../art/glims.js';
import { clamp, ease } from '../core/util.js';
export const NAMES = { oriel: 'Oriel', gran: 'Gran Tansy', wren: 'Wren', tallow: 'Captain Tallow', cinder: 'Captain Cinder', brine: 'Captain Brine', rime: 'Captain Rime', vesper: 'Vesper', keeper: 'Lodgekeeper', shop: 'Shopkeeper', snuffer: 'Snuffer' };
export class Dialog {
  constructor(g, who, pages, o = {}) { this.g = g; this.who = who; this.o = o; this.t = 0; this.pages = (Array.isArray(pages) ? pages : [pages]).map(s => String(s).replace(/\{name\}/g, g.S?.name || 'you')); this.i = 0; this.n = 0; this.sel = 0; this.a = o.open ? 1 : 0; this.res = null; }
  lay() { const s = this.g.scr; this.w = Math.min(300, s.w - 10 - s.in.l - s.in.r); this.lines = wrap(this.pages[this.i], this.w - 22); this.h = 3 * LH + 15; this.x = (s.w - this.w) >> 1; this.y = s.h - this.h - 5 - s.in.b; }
  get last() { return this.i >= this.pages.length - 1; }
  update(dt) {
    this.t += dt; this.lay(); const I = this.g.input; this.a = Math.min(1, this.a + dt * 7); if (this.out) { return; } const sp = [38, 62, 1e4][this.g.S?.opts.text ?? 1], full = this.lines.join(' ').length, pg = Math.ceil(this.lines.length / 3); this.row ??= 0; const end = this.lines.slice(0, (this.row + 1) * 3).join('').length, was = Math.floor(this.n); if (this.a >= 1) this.n = Math.min(end, this.n + sp * dt); if (Math.floor(this.n) !== was && Math.floor(this.n) % 3 === 0 && !this.o.sign) this.g.audio.sfx('text', this.o.pitch || ({ gran: 0.8, oriel: 1.1, wren: 1.25, vesper: 0.7, tallow: 0.65, cinder: 1.05, brine: 0.75, rime: 1.15 }[this.who] || 1));
    const done = this.n >= end, more = this.row < pg - 1, ask = this.o.ask && this.last && !more && done; if (ask) { const O = this.o.ask, bw = Math.max(...O.map(s => width(s))) + 30, bh = O.length * 16 + 8, bx = this.x + this.w - bw - 2, by = this.y - bh - 3; this.box = [bx, by, bw, bh]; if (I.take('mup')) { this.sel = (this.sel + O.length - 1) % O.length; this.g.audio.sfx('move'); } if (I.take('mdown')) { this.sel = (this.sel + 1) % O.length; this.g.audio.sfx('move'); } for (let i = 0; i < O.length; i++) if (I.tap(bx, by + 4 + i * 16, bw, 16)) { this.sel = i; return this.close(i); } if (I.take('a')) return this.close(this.sel); if (I.take('b') || I.take('back')) { if (this.o.cancel !== false) return this.close(this.o.cancel ?? O.length - 1); } return; } this.box = null;
    if (I.take('a') || I.take('b') || I.taps.length) { I.taps.length = 0; if (!done) this.n = end; else if (more) this.row++; else if (!this.last) { this.i++; this.n = 0; this.row = 0; this.g.audio.sfx('move'); this.lay(); } else this.close(0); }
  }
  close(v) { this.g.audio.sfx('ok'); this.out = 1; this.g.pop(this); this.res(v); }
  draw(scr) {
    if (!this.lines) this.lay(); const g = scr.ui, { x, w, h } = this, y = this.y + Math.round((1 - ease.out(this.a)) * (h + 10)), nm = this.o.name || NAMES[this.who]; if (this.who && !this.o.noFace) { let s; if (GLIM_ART[this.who]) s = glimSprite(this.who, Math.floor(this.t * 4) & 3, 1, 0.8); else if (LOOKS[this.who]) s = personSprite(this.who, LOOKS[this.who], 'd', 0, '', 1.05); if (s) { g.save(); g.beginPath(); g.rect(0, 0, scr.w, y + 3); g.clip(); g.drawImage(s.c, x + 36 - s.ox, y + 24 - s.oy + (this.n < this.lines.join('').length && Math.sin(this.t * 22) > 0.2 ? -1 : 0)); g.restore(); } }
    panel(g, x, y, w, h, 'paper'); if (nm) { const nw = width(nm) + 14, nx = this.who && !this.o.noFace ? x + 72 : x + 8; g.fillStyle = P.umber[0]; g.fillRect(nx, y - 8, nw, 13); g.fillStyle = P.ember[2]; g.fillRect(nx + 1, y - 7, nw - 2, 11); g.fillStyle = P.ember[3]; g.fillRect(nx + 1, y - 7, nw - 2, 1); text(g, nm, nx + 7, y - 5, P.cream[5], { sh: P.ember[0] }); }
    let left = Math.floor(this.n) - this.lines.slice(0, this.row * 3).join('').length; for (let i = 0; i < 3; i++) { const L = this.lines[this.row * 3 + i]; if (L === undefined || left <= 0) break; text(g, L, x + 11, y + 9 + i * LH, P.umber[0], { n: left }); left -= L.length; }
    if (this.n >= this.lines.slice(0, (this.row + 1) * 3).join('').length && !this.box) { const b = Math.sin(this.t * 7) > 0 ? 1 : 0; g.fillStyle = P.ember[2]; for (let i = 0; i < 4; i++) g.fillRect(x + w - 15 + i, y + h - 11 + i + b, 7 - i * 2, 1); }
    if (this.box) { const [bx, by, bw, bh] = this.box; panel(g, bx, by, bw, bh); this.o.ask.forEach((s, i) => { const on = i === this.sel; if (on) { g.fillStyle = P.ink[3]; g.fillRect(bx + 4, by + 4 + i * 16, bw - 8, 15); cursor(g, bx + 9, by + 8 + i * 16, this.t); } text(g, s, bx + 19, by + 8 + i * 16, on ? P.gold[4] : P.ink[6]); }); }
  }
}

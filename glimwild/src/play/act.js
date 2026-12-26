// The stage every activity stands on: entering and leaving, score cards, and painted scenery.
import { P, RGB } from '../art/pal.js';
import { canvas } from '../art/shape.js';
import { panel, button, text, width, wrap, LH, round } from '../ui/kit.js';
import { icon } from '../ui/icons.js';
import { building } from '../art/build.js';
import { landmark } from '../art/land.js';
import { world, ambAt, lampK, isNight } from '../world/field.js';
import { hash, clamp, lerp, bayer, ease, TAU, fbm } from '../core/util.js';

/** Put an activity on screen behind a curtain and hand back its result once the curtain has closed. */
export async function show(g, a, kind = 'iris', d = 0.36) {
  let ok; const p = new Promise(r => { ok = r; });
  a.hush = 0; a.res = v => { if (a.out) return; a.out = 1; if (a.opaque) g.fade(() => g.pop(a), kind, d).then(() => ok(v)); else { g.field.hud.off = 0; g.pop(a); ok(v); } };
  if (a.opaque) await g.fade(() => { a.begin?.(); g.push(a); }, kind, d); else { g.field.hud.off = 1; a.begin?.(); g.push(a); }
  return p;
}

export class Act {
  constructor(g, o = {}) { this.g = g; this.f = g.field; this.t = 0; this.s = 0; this.st = 'ready'; this.opaque = true; this.pad = false; this.act = ''; this.js = []; Object.assign(this, o); }
  /** Three, two, one. Hold everything still until it is over. */
  count(dt) { if (this.cd === undefined) this.cd = 2.7; if (this.cd <= -0.7) return false; const o = Math.ceil(this.cd / 0.8); this.cd -= dt; const n = Math.ceil(this.cd / 0.8); if (n !== o && this.cd < 2.6) this.sfx(n > 0 ? 'count' : n === 0 ? 'count0' : 'x'); if (n > 0) { this.g.input.taps.length = 0; this.g.input.take('a'); return true; } return false; }
  /** Say how good that was, loudly, where it happened. */
  cheer(k, x, y) { this.js.push({ k, x, y, t: 0 }); }
  /** The countdown and the shouting, over everything else. */
  shout(u, scr) {
    if (this.cd !== undefined && this.cd > -0.6 && this.cd < 2.4) { const n = Math.ceil(this.cd / 0.8), s = n > 0 ? String(n) : 'GO!', f = n > 0 ? 1 - (this.cd / 0.8 - (n - 1)) : -this.cd / 0.6, z = Math.max(1, Math.round((n > 0 ? 5 : 4) * (f < 0.2 ? 0.6 + ease.back(f / 0.2) * 0.4 : 1) * 2) / 2); if (f < 0.94) big(u, s, scr.w >> 1, Math.round(scr.h * 0.42), z, n > 0 ? ['', 'ember', 'gold', 'leaf'][n] : 'gold'); }
    for (const j of this.js) { const [s, c, z] = SAY[j.k], k = j.t < 0.16 ? ease.back(j.t / 0.16) : 1; if (j.t < 0.7 || Math.floor(j.t * 20) & 1) big(u, s, Math.round(j.x), Math.round(j.y - Math.min(16, j.t * 40)), Math.max(1, Math.round(z * k * 2) / 2), c); }
  }
  get S() { return this.g.S; }
  sfx(id, p) { this.g.audio.sfx(id, p); }
  to(st) { this.st = st; this.s = 0; }
  update(dt) {
    this.t += dt; this.s += dt; for (const j of this.js) j.t += dt; if (this.js.length && this.js[0].t > 0.9) this.js.shift(); if (this.out) return; const I = this.g.input, q = this.qr;
    if (this.st !== 'end' && (I.take('b') || I.take('back') || I.take('m') || q && I.tap(...q))) return this.leave(); this.step(dt, I);
  }
  step() {}
  leave() { this.sfx('back'); this.res(null); }
  /** A was pressed, or the picture was touched (gives the point). */
  press() { const I = this.g.input, q = this.qr; if (I.take('a')) return { key: 1 }; for (const d of I.downs) if (!(q && d.x >= q[0] && d.y >= q[1] && d.x < q[0] + q[2] && d.y < q[1] + q[3])) { I.downs.length = 0; return d; } return null; }
  held() { return this.g.input.down('a') || !!this.g.input.pointer; }
  /** Hide the thumb pad so on-screen buttons can be touched. */
  plain() { this.pad = false; this.g.onScene?.(); this.g.input.end(); }
  // ── furniture ──
  /** Name plate top left, numbers top right, a way out. */
  top(u, scr, name, right) {
    const I = scr.in, x = 4 + I.l, y = 4 + I.t; panel(u, x, y, width(name) + 16, 17); text(u, name, x + 8, y + 5, P.cream[5]);
    const X = scr.w - 4 - I.r - 26; this.qr = [X, y, 26, 22]; panel(u, X, y, 26, 20, 'plain'); cross(u, X + 13, y + 10);
    if (right) { const w = width(right) + 14; panel(u, X - w - 3, y, w, 17, 'plain'); text(u, right, X - w + 4, y + 5, P.gold[4]); }
  }
  /** One line of help along the foot of the picture. */
  tip(u, scr, s, k = 1) { if (k <= 0) return; const L = wrap(s, scr.w - 30 - (this.pad ? scr.hudR * 2 : 0)), h = L.length * LH + 7, w = Math.max(...L.map(l => width(l))) + 16, x = (scr.w - w) >> 1, y = scr.h - h - 5 - scr.in.b; panel(u, x, y, w, h, 'plain'); L.forEach((l, i) => text(u, l, scr.w >> 1, y + 5 + i * LH, P.cream[5], { al: 'c' })); }
  /** The score card. Returns 'again' or 'done' when chosen. */
  card(u, scr, o) {
    const m = o.m && this.medal(o.m), F = this.g.focus, k = ease.back(clamp(this.s * 3)), w = Math.min(scr.w - 12, 196), L = o.lines.flatMap(l => typeof l === 'string' ? wrap(l, w - 24).map(s => ({ s })) : [l]), mh = m ? 42 : 0, h = 34 + L.length * 12 + 34 + mh, x = (scr.w - w) >> 1, y = Math.round((scr.h - h) / 2 + (1 - k) * scr.h * 0.5); F.begin(); panel(u, x, y, w, h, 'candy'); text(u, o.title, scr.w >> 1, y + 12, P.brick[1], { al: 'c', bold: 1 }); if (m) this.medals(u, scr.w >> 1, y + 25, m);
    L.forEach((l, i) => { const Y = y + 30 + mh + i * 12; if (l.a) { text(u, l.a, x + 16, Y, l.me ? P.ember[2] : P.umber[1]); text(u, l.b, x + w - 16 - width(l.b), Y, l.me ? P.ember[2] : P.umber[1]); } else text(u, l.s, scr.w >> 1, Y, P.umber[1], { al: 'c' }); });
    const by = y + h - 31, two = o.again !== undefined, bw = two ? (w - 26) >> 1 : w - 20; if (this.s < 0.35 || this.out) return null; if (two && button(F, u, 'again', x + 10, by, bw, 22, o.again || 'Again')) return 'again'; if (button(F, u, 'done', x + w - 10 - bw, by, bw, 22, 'Done', { c: 'ember', first: 1 })) return 'done'; if (this.g.input.take('b')) return 'done'; return null;
  }
}

const SAY = { perfect: ['Perfect!', 'gold', 2], great: ['Great!', 'leaf', 2], good: ['Good', 'tide', 1], ok: ['OK', 'teal', 1], miss: ['Miss', 'stone', 1], combo: ['Combo!', 'rose', 1] };
/** Fat outlined letters that can be any size. */
export function big(u, s, x, y, z, ramp) { const w = width(s, 1); u.save(); u.translate(x, y); u.scale(z, z); u.translate(-Math.round(w / 2), -4); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1], [0, 2], [1, 2], [-1, 2]]) text(u, s, a, b, P.ink[0], { bold: 1 }); text(u, s, 0, 1, P[ramp][2], { bold: 1 }); text(u, s, 0, 0, P[ramp][4], { bold: 1 }); u.restore(); }
const MED = [['stone', 'Bronze'], ['ember', 'Bronze'], ['frost', 'Silver'], ['gold', 'Gold']];
Object.assign(Act.prototype, {
  /** What this run earned, once. m = [game, score, bronze, silver, gold] */
  medal(m) { if (this.md) return this.md; const [id, v, ...T] = m, S = this.S, n = T.filter(q => v >= q).length, had = S.rec[id] || 0; this.md = { n, had, T, v, id }; if (n > had) { S.rec[id] = n; const pay = [0, 5, 10, 20].slice(had + 1, n + 1).reduce((a, b) => a + b, 0); this.md.pay = pay; S.coins += pay; S.stats.earned += pay; this.g.autosave(1); } return this.md; },
  medals(u, x, y, m) { for (let i = 0; i < 3; i++) { const on = m.n > i, at = 0.45 + i * 0.28, k = clamp((this.s - at) * 5), X = x + (i - 1) * 40, c = on && k > 0 ? [P.ember, P.frost, P.gold][i] : null, z = c ? ease.back(k) : 1; if (c && !this['mk' + i]) { this['mk' + i] = 1; this.sfx('medal', 0.84 + i * 0.12); } const r = Math.round(11 * z); if (c && k < 1) disc(u, X, y + 15, r + 5, P.cream[5]); u.fillStyle = c ? P.ember[2] : P.cream[2]; u.fillRect(X - 6, y, 4, 9); u.fillRect(X + 2, y, 4, 9); disc(u, X, y + 15, r, c ? P.umber[0] : P.tan[4]); disc(u, X, y + 15, r - 1, c ? c[i === 1 ? 3 : 3] : P.cream[3]); if (c) { disc(u, X - 1, y + 14, r - 4, c[4]); const q = Math.floor(this.t * 14 - i * 5) % 34; if (q < 14) { u.fillStyle = P.cream[5]; for (let j = -8; j < 8; j++) { const a = X - 8 + q + (j >> 1); if (Math.hypot(a - X, j) < r - 1) u.fillRect(a, y + 15 + j, 2, 1); } } } text(u, String(m.T[i]), X, y + 30, c ? P.umber[1] : P.umber[3], { al: 'c' }); } if (m.pay && this.s > 1.4) text(u, `+${m.pay}`, x + 74, y + 12, P.ember[2], { al: 'c', bold: 1 }); },
});
/** A way out you can see. */
export function cross(u, x, y, c = P.cream[4]) { u.fillStyle = c; for (let i = -3; i <= 3; i++) { u.fillRect(x + i, y + i, 2, 1); u.fillRect(x + i, y - i, 2, 1); } }

// ── sky ──
const SK = { night: [P.ink[0], P.ink[1], P.violet[0], P.violet[1], P.tide[1]], dawn: [P.violet[1], P.violet[2], P.rose[2], P.ember[4], P.gold[4]], day: [P.tide[2], P.tide[3], P.tide[4], P.frost[3], P.frost[4]], dusk: [P.violet[0], P.violet[1], P.rose[1], P.ember[3], P.gold[3]], rain: [P.slate[2], P.slate[3], P.stone[3], P.stone[4], P.stone[4]] };
export const skyKind = h => h < 5.2 || h >= 20.4 ? 'night' : h < 7.4 ? 'dawn' : h < 17.6 ? 'day' : 'dusk';
const skies = new Map(), hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
/** A banded, dithered sky with whatever is up in it. */
export function sky(scr, g, w, h, kind, t, o = {}) {
  const k = kind + w + '|' + h; let c = skies.get(k); if (!c) { if (skies.size > 8) skies.clear(); c = canvas(w, h); const q = c.getContext('2d'), im = q.createImageData(w, h), S = SK[kind].map(hex); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = y / h * (S.length - 1), i = Math.min(S.length - 1, Math.floor(v + bayer(x, y) * 0.9)), a = (y * w + x) * 4; im.data[a] = S[i][0]; im.data[a + 1] = S[i][1]; im.data[a + 2] = S[i][2]; im.data[a + 3] = 255; } q.putImageData(im, 0, 0); skies.set(k, c); }
  g.drawImage(c, 0, 0); const ox = o.x || 0, oy = o.y || 0; if (kind === 'night' || kind === 'dusk') { const n = kind === 'night' ? 90 : 20; for (let i = 0; i < n; i++) { const x = ((hash(i, 1) * w * 1.3 - ox * 0.04) % w + w) % w | 0, y = hash(i, 2) * h * 0.75 + oy * 0.1 | 0, tw = Math.sin(t * 1.6 + i * 2.3); g.fillStyle = tw > 0.1 ? P.cream[5] : P.violet[4]; g.fillRect(x, y, 1, 1); if (i % 17 === 0 && tw > 0.4) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } } }
  const X = Math.round(w * (o.sx ?? 0.76) - ox * 0.05), Y = Math.round(h * (o.sy ?? 0.24) + oy * 0.2); if (kind === 'night') { disc(g, X, Y, 11, P.cream[5]); disc(g, X + 4, Y - 2, 2, P.cream[3]); disc(g, X - 3, Y + 4, 3, P.cream[3]); disc(g, X - 5, Y - 4, 1, P.cream[3]); } else if (kind !== 'rain') { disc(g, X, Y + (kind === 'day' ? 0 : h * 0.3 | 0), 12, P.gold[4]); disc(g, X, Y + (kind === 'day' ? 0 : h * 0.3 | 0), 10, P.gold[5]); }
  const C = { night: [P.violet[1], P.ink[2]], dawn: [P.rose[4], P.rose[3]], day: [P.cream[5], P.frost[3]], dusk: [P.rose[3], P.rose[2]], rain: [P.stone[4], P.stone[3]] }[kind]; for (let i = 0; i < (o.clouds ?? 5); i++) cloud(g, ((hash(i, 5) * (w + 160) - t * (2 + hash(i, 6) * 3) - ox * (0.06 + i * 0.012)) % (w + 160) + w + 160) % (w + 160) - 80, h * (0.12 + hash(i, 7) * 0.45) + oy * 0.24, 0.7 + hash(i, 8) * 0.8, C, i);
}
export function disc(g, x, y, r, c) { g.fillStyle = c; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt((r + 0.3) ** 2 - j * j)); g.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2 + 1, 1); } }
function cloud(g, x, y, s, C, k) { for (const [c, d] of [[C[1], 2], [C[0], 0]]) { g.fillStyle = c; for (let i = 0; i < 6; i++) { const r = (5 + hash(k, i, 3) * 8) * s, X = x + (i - 2.5) * 11 * s, Y = y + d; for (let j = Math.round(-r); j <= 0; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); g.fillRect(Math.round(X - w), Math.round(Y + j), w * 2, 1); } } g.fillRect(Math.round(x - 32 * s), Math.round(y + d), Math.round(64 * s), 2); } }
/** Lay daylight over the sky, so lamplight only has to deal with what stands in front. */
export function skyLight(scr, h) { const li = scr.li; li.fillStyle = '#fff'; li.fillRect(0, 0, scr.w, h); scr.lit = true; }
/** Keep that light off something. */
export function mask(scr, c, x, y, w, h) { const li = scr.li; li.globalCompositeOperation = 'destination-out'; if (w) li.drawImage(c, x, y, w, h); else li.drawImage(c, x, y); li.globalCompositeOperation = 'lighter'; }
export function maskBox(scr, x, y, w, h) { const li = scr.li; li.globalCompositeOperation = 'destination-out'; li.fillStyle = '#000'; li.fillRect(x, y, w, h); li.globalCompositeOperation = 'lighter'; }
export const amb = (scr, hr, up = 0) => { const a = ambAt(hr); scr.fx.amb = a.map(v => Math.min(1, v + up)); scr.gain = 0.5; return lampK(hr); };

// ── hills ──
const hillC = new Map();
/** A strip of rolling land, w wide and seamless. */
export function hills(ramp, lv, amp, seed, trees = 0) {
  const k = ramp + lv + amp + seed + trees; let c = hillC.get(k); if (c) return c; const W = 512, H = amp + 60; c = canvas(W, H); const g = c.getContext('2d'), ht = x => { const a = x / W * TAU; return amp * (0.5 + 0.5 * (Math.sin(a * 2 + seed) * 0.5 + Math.sin(a * 5 + seed * 2.1) * 0.3 + Math.sin(a * 11 + seed * 3) * 0.12)); };
  for (let x = 0; x < W; x++) { const y = Math.round(amp - ht(x)) + 14; for (let j = y; j < H; j++) { const d = j - y, v = clamp(lv + (d < 2 ? 1 : 0) - d / 70 + (fbm(x / 14, j / 5, seed) - 0.5) * 1.3, 0, 5), i = Math.floor(v + bayer(x, j) * 0.9); g.fillStyle = P[ramp][Math.min(5, i)]; g.fillRect(x, j, 1, 1); } }
  if (trees) for (let i = 0; i < trees; i++) { const x = hash(i, seed, 1) * W | 0, y = Math.round(amp - ht(x)) + 14, r = 3 + hash(i, seed, 2) * 5; for (const q of [-W, 0, W]) { disc(g, x + q, y - r + 2, r, P[ramp][Math.max(0, lv - 1)]); disc(g, x + q - 1, y - r, Math.max(1, r - 2), P[ramp][lv]); } } hillC.set(k, c); return c;
}
export function tile(g, c, x, y, w) { const W = c.width; let X = -(((x % W) + W) % W); for (; X < w; X += W) g.drawImage(c, Math.round(X), Math.round(y)); }

// ── the whole city, seen from far enough away ──
let strip = null;
/** Every building in Glim at half size, back streets first. {c day, n lit, w, h} */
export function skyline() {
  if (strip) return strip; const B = world().blds.filter(b => b.y > 1000 && b.y < 2450 && b.x < 2300).sort((a, b) => a.y - b.y || a.x - b.x), Y0 = B[0].y, Y1 = B[B.length - 1].y, X0 = 340, K = 0.5, W = 1000, H = 190, c = canvas(W, H), n = canvas(W, H), l = canvas(W, H), g = c.getContext('2d'), q = n.getContext('2d'), z = l.getContext('2d');
  for (const x of [g, q, z]) x.imageSmoothingEnabled = true; for (const b of B) { const s = b.lm ? landmark(b.lm) : building(b.s), d = (b.y - Y0) / (Y1 - Y0), w = s.w * K, h = s.h * K, x = (b.x - X0) * K, y = 118 + d * 64 - h; g.drawImage(s.c, x, y, w, h); g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.34 * (1 - d); g.fillStyle = P.slate[4]; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.restore(); q.globalCompositeOperation = 'destination-out'; q.drawImage(s.c, x, y, w, h); q.globalCompositeOperation = 'source-over'; if (s.n) q.drawImage(s.n, x, y, w, h); }
  return strip = { c, n, w: W, h: H };
}
/** Draw that skyline with its foot at y. */
export function drawCity(scr, g, x, y, nk) { const s = skyline(), X = Math.round(x), Y = Math.round(y - s.h + 8); g.drawImage(s.c, X, Y); mask(scr, s.c, X, Y); if (nk > 0) { g.globalAlpha = nk; g.drawImage(s.n, X, Y); g.globalAlpha = 1; scr.li.globalAlpha = nk * 0.8; scr.li.drawImage(s.n, X, Y); scr.li.globalAlpha = 1; } }
/** Moving water from y to the bottom, with the sky's colour lying in it. */
export function sea(g, scr, y, kind, t, col) {
  const R0 = { night: [P.ink[1], P.tide[0], P.tide[1]], dawn: [P.violet[2], P.rose[2], P.ember[4]], day: [P.tide[2], P.tide[3], P.tide[4]], dusk: [P.violet[1], P.rose[1], P.ember[3]], rain: [P.slate[1], P.slate[2], P.slate[3]] }[kind], h = scr.h - y; g.fillStyle = R0[0]; g.fillRect(0, y, scr.w, h);
  for (let j = 0; j < h; j++) { const d = j / h, n = Math.round(4 + scr.w / 26); for (let i = 0; i < n; i++) { if (hash(i, j, 3) > 0.42 - d * 0.2) continue; const x = ((hash(i, j, 1) * scr.w + Math.sin(t * 0.9 + j * 0.7 + i) * (2 + d * 8)) % scr.w + scr.w) % scr.w, w = 2 + d * 10 * hash(i, j, 2) | 0; g.fillStyle = hash(i, j, 4) < 0.3 ? R0[2] : R0[1]; g.fillRect(x | 0, y + j, w, 1); } } g.fillStyle = col || R0[2]; g.fillRect(0, y, scr.w, 1);
}
/** Bits of paper, sparks and petals. */
export class Bits {
  constructor() { this.l = []; }
  add(x, y, o = {}) { if (this.l.length < 240) this.l.push({ x, y, vx: 0, vy: 0, g: 0, t: 0, d: 1, c: '#fff', s: 1, ...o }); }
  burst(x, y, ramp, n = 12, v = 60, g = 120) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (0.3 + Math.random() * 0.8); this.add(x, y, { vx: Math.cos(a) * q, vy: Math.sin(a) * q - v * 0.4, g, d: 0.4 + Math.random() * 0.5, c: P[ramp][3 + i % 3], s: 1 + (i & 1) }); } }
  tick(dt) { for (const q of this.l) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; } this.l = this.l.filter(q => q.t < q.d); }
  draw(g, ox = 0, oy = 0) { for (const q of this.l) { g.fillStyle = q.c; g.fillRect(Math.round(q.x - ox), Math.round(q.y - oy), q.s, q.s); } }
}
export { P, RGB, canvas, panel, button, text, width, wrap, LH, icon, hash, clamp, lerp, ease, TAU, isNight, lampK, landmark, building, world };

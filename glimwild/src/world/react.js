// A world that answers back. Brush past it, bump it, land on it, and it wobbles, rings, rustles or gives you a coin.
import { Ent, face } from './ents.js';
import { T } from './map.js';
import { P } from '../art/pal.js';
import { PROPS } from '../art/props.js';
import { TOPS } from './tops.js';
import { R, TAU, hash, clamp } from '../core/util.js';
import { Px, U } from '../art/px.js';

const TREES = new Set(['oak', 'oak2', 'maple', 'autumn', 'blossom', 'apple', 'pear', 'pine', 'birch', 'willow', 'street', 'cypress', 'dead']);
const LEAF = { autumn: 'gold', maple: 'ember', blossom: 'rose', pine: 'pine', willow: 'moss', cypress: 'pine', dead: 'umber', bush: 'leaf', hedge: 'leaf', topiary: 'leaf', gorse: 'gold', flowers: 'rose', bluebells: 'violet', heather: 'violet', wheat: 'gold', sunflower: 'gold', reeds: 'moss', leaves: 'ember', corn: 'gold', planter: 'rose', fern: 'leaf', tuft: 'turf' };
const POST = new Set(['lamp', 'lampm', 'plamp', 'sign', 'stop', 'hoop', 'bollard', 'phone', 'post', 'hydrant', 'column', 'churns', 'bin', 'skip', 'container', 'vend', 'railing', 'iron', 'statue']);
const RUSTLE = new Set(['tuft', 'flowers', 'fern', 'bluebells', 'heather', 'reeds', 'wheat', 'sunflower', 'leaves', 'mush', 'cabbage', 'carrots', 'castle']);

/** Something was done to the world. Small joys and shy Glints both listen in. */
export function tally(f, kind, v = 1) { f.joy?.on(kind, v); f.glints?.on(kind, v); }
/** Set a thing wobbling. */
export function wob(f, q, k = 1) { if (q) f.wobs.set(q, { t: 0, k: Math.max(k, f.wobs.get(q)?.k * 0.5 || 0) }); }
/** One small present a day from each thing, if it had one. */
export function loot(f, q, x, y, z = 14) {
  const S = f.S, H = S.hit; if (H.d !== S.day) { H.d = S.day; H.s = {}; } const id = (f.rid || '') + q.i; if (H.s[id]) return 0; H.s[id] = 1; const r = hash(q.i, S.day, 17), n = r < 0.42 ? 1 : r < 0.6 ? 2 : r < 0.68 ? 5 : 0; for (let i = 0; i < n; i++) f.ents.push(new Coin(f, x, y, z, 1, { vx: (R() - 0.5) * 70, vy: 14 + R() * 26, vz: 90 + R() * 40 })); return n;
}
const leaves = (f, q, n, z = 0) => { const c = P[LEAF[q.id] || 'leaf'], d = PROPS[q.id]; for (let i = 0; i < n; i++) f.part(q.x + (R() - 0.5) * d.w * 0.7, q.y - z - R() * 10, { vx: (R() - 0.5) * 46, vy: -10 - R() * 24, g: 46, d: 0.7 + R() * 0.8, c: c[2 + R.int(0, 2)], s: 2, s2: 1 + (i & 1) }); };
/** What is right in front, if you ran into it. */
function ahead(f, p, dx, dy) { let b = null, bd = 40; const see = q => { const d = PROPS[q.id]; if (!d?.s) return; const x = clamp(p.x, q.x + d.s[0], q.x + d.s[0] + d.s[2]), y = clamp(p.y, q.y + d.s[1], q.y + d.s[1] + d.s[3]), D = Math.hypot(x - p.x - dx * 6, y - p.y - dy * 6); if (D < bd && D < 13) { bd = D; b = q; } }; if (f.map.room) f.map.props.forEach(see); else f.map.near(f.map.bk, p.x - 60, p.y - 50, p.x + 60, p.y + 50, q => { if (!q.gone) see(q); }); return b; }
/** Head first into something solid. */
export function bonk(f, p, dx, dy) {
  const q = ahead(f, p, dx, dy); p.vx = -dx * 74; p.vy = -dy * 70; p.runT = p.dash = 0; p.skT = 0.16; p.vz = 74; p.z += 0.5; p.air = 0.001; p.cut = 1; p.feel('w', 0.6); p.squash(0.3); f.shake = 0.12; navigator.vibrate?.(22); f.stars(p.x + dx * 8, p.y - 16 + dy * 6); tally(f, 'bonk'); if (!q) { f.sfx('bonk'); return; } wob(f, q, 1.5); f.glints?.poke(q);
  if (TREES.has(q.id)) { f.sfx('bonk'); f.sfx('grass', 0.8); leaves(f, q, 16, 44); loot(f, q, q.x + (p.x > q.x ? 12 : -12), q.y + 3, 40); if (hash(q.i, f.S.day, 5) < 0.3 && !f.night) { for (let i = 0; i < 3; i++) f.flyBird(q.x + i * 5, q.y - 34); f.sfx('flap'); } tally(f, 'tree'); }
  else if (POST.has(q.id)) { f.sfx('clang', 0.8 + hash(q.i, 2) * 0.5); if (q.id === 'hydrant') jet(f, q); else loot(f, q, q.x + (p.x > q.x ? 10 : -10), q.y + 4, 26); if (/lamp/.test(q.id)) { q.flick = 1.2; tally(f, 'lamp'); } if (q.id === 'vend') f.sfx('clank'); }
  else { f.sfx('bonk'); if (LEAF[q.id]) leaves(f, q, 8, 10); loot(f, q, q.x + (p.x > q.x ? 12 : -12), q.y + 5, 12); }
}
/** Feet down on something, or near something that notices. */
export function landed(f, q, p, spring) {
  if (q) { wob(f, q, spring ? 1.6 : 0.8); f.glints?.poke(q); const id = q.id; if (spring) { f.sfx('boing', id === 'bush' || id === 'hedge' ? 1.2 : id === 'parasol' || id.startsWith('stall') ? 0.85 : 1); if (LEAF[id]) { leaves(f, q, 10, 8); f.sfx('grass'); } else if (id === 'hay') leaves(f, { ...q, id: 'wheat' }, 10, 14); f.ring(p.x, p.y - p.fl); loot(f, q, q.x, q.y + 4, 16); } else if (POST.has(id) || id === 'bin' || id === 'car') f.sfx('clang', 1.2); else if (id === 'barrel' || id === 'crates') f.sfx('knock1'); return; }
  if (f.rid) return; f.glints?.land(p); if (p.fl) return; const m = f.map; m.near(m.bk, p.x - 30, p.y - 24, p.x + 30, p.y + 24, o => { if (o.gone) return; const dx = Math.abs(o.x - p.x), dy = Math.abs(o.y - p.y); if (dx < 13 && dy < 9 && (RUSTLE.has(o.id) || o.id === 'puddle')) f.glints?.poke(o); if (o.id === 'puddle' && dx < 15 && dy < 9) { f.sfx('splash', 1.5); for (let i = 0; i < 12; i++) f.part(p.x, p.y, { vx: Math.cos(i / 12 * TAU) * 60, vy: Math.sin(i / 12 * TAU) * 26 - 46, g: 210, d: 0.5, c: P.frost[3 + (i % 3)], s: 1 + (i & 1) }); tally(f, 'puddle'); } else if (o.id === 'leaves' && dx < 14 && dy < 9) { f.sfx('grass', 0.7); leaves(f, o, 14); loot(f, o, o.x, o.y, 6); tally(f, 'leaves'); } else if (o.id === 'manhole' && dx < 9 && dy < 7) { f.sfx('clang', 0.6); wob(f, o); } else if (RUSTLE.has(o.id) && dx < 15 && dy < 10) { wob(f, o, 1.2); leaves(f, o, 5, 2); loot(f, o, o.x, o.y, 6); } else if (dx < 24 && dy < 18 && PROPS[o.id]?.h > 14) wob(f, o, 0.3); });
}
/** Walking through things that bend. Called a few times a second. */
export function brush(f, p) { if (f.rid || p.up > 6) return; const sp = Math.hypot(p.vx, p.vy); if (sp < 20) return; const m = f.map; m.near(m.bk, p.x - 14, p.y - 10, p.x + 14, p.y + 12, o => { if (o.gone || !RUSTLE.has(o.id) && o.id !== 'puddle' || Math.abs(o.x - p.x) > 9 || Math.abs(o.y - 2 - p.y) > 7) return; if (o.id === 'puddle') { if (R() < 0.6) { f.sfx('plop', 1.6); for (let i = 0; i < 4; i++) f.part(p.x, p.y, { vx: (R() - 0.5) * 50, vy: -30 - R() * 20, g: 200, d: 0.35, c: P.frost[4], s: 1 }); } return; } const w = f.wobs.get(o); if (w && w.t < 0.4) return; wob(f, o, 0.7); f.sfx('rustle', 0.9 + R() * 0.3); leaves(f, o, sp > 100 ? 4 : 2, 2); if (sp > 100 && hash(o.i, f.S.day, 3) < 0.4) loot(f, o, o.x, o.y, 5); }); }
/** A hydrant with its hat knocked off: water, a rainbow, and a lift for anyone standing in it. */
function jet(f, q) { if (f.jets.some(j => j.q === q)) return; f.jets.push({ q, t: 9 }); f.sfx('whoosh'); tally(f, 'jet'); }
export function jets(f, dt) { const p = f.pl; for (const j of f.jets) { j.t -= dt; const { x, y } = j.q; for (let i = 0; i < 3; i++) f.part(x + (R() - 0.5) * 4, y - 10, { vx: (R() - 0.5) * 34, vy: -130 - R() * 50, g: 260, d: 0.95, c: P.frost[3 + R.int(0, 2)], s: 1 + R.int(0, 1) }); if (Math.abs(p.x - x) < 11 && Math.abs(p.y - y) < 9 && p.z < 46 && !f.busy) { p.vz = Math.min(170, p.vz + 900 * dt); p.air ||= 0.001; p.cut = 1; p.on = null; } } if (f.jets.length) f.jets = f.jets.filter(j => j.t > 0); }

// ── coins ──
const CN = []; function coinArt(k) { if (CN[k]) return CN[k]; const q = new Px(11, 12), w = [4.4, 3.4, 1.2, 3.4][k]; q.ell(5, 5.5, w, 4.6, (u, v) => U.gold[u + v < -0.7 ? 5 : u > 0.5 || v > 0.7 ? 2 : 3]); if (k < 2 || k > 2) { q.rect(k ? 5 : 4, 3, k ? 1 : 3, 5, U.gold[4]); q.rect(k ? 5 : 5, 4, 1, 3, U.gold[2]); } q.edge(U.umber[1]); return CN[k] = q.sprite(5, 11); }
export class Coin extends Ent {
  constructor(f, x, y, z = 5, v = 1, o = {}) { super(f, x, y); this.z = z; this.v = v; this.vx = o.vx || 0; this.vy = o.vy || 0; this.vz = o.vz || 0; this.still = o.vz === undefined; this.key = o.key; this.age = this.still ? 1 : 0; this.coin = 1; this.sh = 4; this.ph = o.ph || 0; }
  tick(dt) {
    this.t += dt; this.age += dt; const f = this.f, p = f.pl; if (!this.still) { this.vz -= 420 * dt; this.z += this.vz * dt; if (this.z < 2) { this.z = 2; if (this.vz < -40) { this.vz *= -0.46; this.vx *= 0.6; this.vy *= 0.6; f.sfxNear('tink', this); } else { this.vz = 0; this.vx *= 0.8; this.vy *= 0.8; } } if (f.map.clear(this.x + this.vx * dt, this.y + this.vy * dt, 2)) { this.x += this.vx * dt; this.y += this.vy * dt; } }
    if (this.age > 14 && !this.still) this.dead = 1; if (this.age < 0.28 || f.busy) return; const dx = p.x - this.x, dy = p.y - this.y, dz = p.z + 8 - this.z, d = Math.hypot(dx, dy * 1.2); if (d < 34 && Math.abs(dz) < 26 && this.age > 0.4 && !this.still) { this.x += dx * dt * 7; this.y += dy * dt * 7; this.z += dz * dt * 6; this.vz = 0; } if (d < 13 && dz > -16 && dz < 22) this.take();
  }
  take() { const f = this.f, S = f.S; this.dead = 1; S.coins += this.v; S.stats.earned += this.v; const c = f.chain = f.t - (f.chT || -9) < 1.3 ? Math.min(14, (f.chain || 0) + 1) : 0; f.chT = f.t; f.sfx('coin', 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24][c] / 12)); f.sparkle(this.x, this.y - this.z, 5); if (this.key) f.took(this.key); tally(f, 'coin'); }
  sprite() { return coinArt(Math.floor(this.t * 9 + this.ph) & 3); }
}

// ── things to kick ──
const BALL = {}; function ballArt(k, r) { const id = k + r; if (BALL[id]) return BALL[id]; const q = new Px(13, 13); if (k === 'can') { q.rect(3, 4, 7, 8, (i, j) => j === 0 || j === 7 ? U.stone[4] : U.ember[i < 2 ? 4 : i > 4 ? 2 : 3]); q.rect(3 + (r % 3) * 2, 7, 2, 2, U.cream[5]); } else { const c = { ball: ['cream', 'ink'], beach: ['ember', 'cream'], melon: ['leaf', 'moss'] }[k]; q.ell(6, 6.5, 5, 5, (u, v, x, y) => { const a = Math.atan2(v, u) + r * 0.785, b = k === 'ball' ? Math.floor(a * 1.6 + 9) % 3 === 0 && Math.hypot(u, v) > 0.45 || Math.hypot(u, v) < 0.24 : Math.floor(a * 0.95 + 9) & 1; void x; void y; return (b ? U[c[1]][k === 'ball' ? 2 : 4] : U[c[0]][k === 'ball' ? 5 : 3]); }); q.set(4, 4, U.ink[7]); } q.edge(U.ink[0]); return BALL[id] = q.sprite(6, 12); }
export class Ball extends Ent {
  constructor(f, x, y, k = 'ball') { super(f, x, y); this.k = k; this.vx = this.vy = this.vz = 0; this.z = 0; this.rr = 0; this.sh = 5; this.ball = 1; this.hx = x; this.hy = y; }
  kick(dx, dy, v, up) { const d = Math.hypot(dx, dy) || 1; this.vx = dx / d * v; this.vy = dy / d * v; this.vz = up; this.f.sfxNear(this.k === 'can' ? 'clang' : 'kick', this, this.k === 'can' ? 1.8 : 1); tally(this.f, 'kick'); }
  tick(dt) {
    this.t += dt; const f = this.f, m = f.map, p = f.pl, dx = this.x - p.x, dy = this.y - p.y; this.kt = (this.kt || 0) - dt; if (!f.busy && !p.gone && this.kt < 0 && Math.hypot(dx, dy * 1.3) < 10 && Math.abs(this.z - p.z) < 14) { const sp = Math.hypot(p.vx, p.vy); if (sp > 12 || p.vz < -40) { this.kt = 0.22; this.kick(p.vx + dx * 2, p.vy + dy * 2, sp * 1.75 + 24, p.vz < -40 ? 130 : sp > 100 ? 105 : sp > 70 ? 46 : 14); } }
    this.nk = (this.nk || 0) - dt; if (this.nk < 0) for (const e of f.ents) if (e.kid && e.walk && !e.seated && Math.hypot(e.x - this.x, e.y - this.y) < 15) { this.nk = 1.5; e.dir = face(p.x - e.x, p.y - e.y); e.look = 0.8; e.hopT = 0.3; f.emote(e, 'note'); this.kick(p.x - this.x + (R() - 0.5) * 30, p.y - this.y, 120, 90); break; }
    this.vz -= 400 * dt; this.z += this.vz * dt; if (this.z < 0) { this.z = 0; if (this.vz < -40) { this.vz *= -0.58; f.sfxNear('tap', this); } else this.vz = 0; } const fr = this.z > 0.5 ? 0.2 : 1.5; this.vx *= 1 - Math.min(1, fr * dt); this.vy *= 1 - Math.min(1, fr * dt); const X = this.x + this.vx * dt, Y = this.y + this.vy * dt; if (m.clear(X, this.y, 3, this.z)) this.x = X; else { if (Math.abs(this.vx) > 40) f.sfxNear('tap', this); this.vx *= -0.7; } if (m.clear(this.x, Y, 3, this.z)) this.y = Y; else { if (Math.abs(this.vy) > 40) f.sfxNear('tap', this); this.vy *= -0.7; } this.rr += Math.hypot(this.vx, this.vy) * dt * 0.09 * Math.sign(this.vx || 1);
    if (this.z <= 0 && m.wetAt(this.x, this.y)) { f.sfxNear('splash', this, 1.4); this.x = this.hx; this.y = this.hy; this.vx = this.vy = 0; this.z = 60; }
  }
  sprite() { return ballArt(this.k, ((Math.floor(this.rr) % 8) + 8) % 8); }
}
export const BALLS = [['ball', 62.5, 95], ['beach', 13, 116], ['ball', 119, 76], ['ball', 183, 80], ['can', 101, 122], ['can', 77, 135], ['beach', 186, 163], ['melon', 158, 100], ['ball', 88, 135.5], ['can', 34, 119]];
void TOPS; void T;

// The lamplighter: walking, blade, roll, and the Arts lent by your Glims.
import { Ent, DV } from './ents.js';
import { personSprite, LOOKS } from '../art/people.js';
import { Px } from '../art/props.js';
import { P, U32 } from '../art/pal.js';
import { glimSprite } from './ents.js';
import { build } from '../art/build.js';
import { GLIMS } from '../data/dex.js';
import { R, clamp, sign, TAU } from '../core/util.js';
import { useArt } from './arts.js';

const arcC = {};
/** Crescent for a swing: direction, frame 0..3, full circle or not. */
export function arc(dir, f, full) {
  const k = dir + f + full; if (arcC[k]) return arcC[k]; const n = full ? 74 : 60, c = n / 2, q = new Px(n, n), a0 = { r: 0, d: Math.PI / 2, l: Math.PI, u: -Math.PI / 2 }[dir], sw = full ? TAU : 2.5, head = full ? a0 + TAU * (f + 1) / 4 : a0 - sw / 2 + sw * [0.42, 0.86, 1, 1][f], tail = full ? head - 3.6 : a0 - sw / 2 + sw * [0, 0.08, 0.42, 0.78][f], r1 = full ? 33 : 25;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = x - c + 0.5, dy = (y - c + 0.5) * 1.12, r = Math.hypot(dx, dy); if (r > r1 || r < r1 - 13) continue; let a = Math.atan2(dy, dx); while (a < tail) a += TAU; while (a > tail + TAU) a -= TAU; if (a > head) continue; const t = (a - tail) / (head - tail || 1), w = r1 - 1 - 11 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.5); if (r < w) continue; q.set(x, y, r > r1 - 2 ? U32.ink[7] : t > 0.6 ? U32.gold[5] : t > 0.28 ? U32.gold[4] : U32.gold[3]); }
  return arcC[k] = { c: q.canvas(), ox: c, oy: c, w: n, h: n };
}
export class Player extends Ent {
  constructor(f, x, y) { super(f, x, y, { bw: 9, bh: 7, state: 'walk', st: 0, inv: 0, push: 0, combo: 0, run: 0, glow: 4, ph: 0, hold: 0, kx: 0, ky: 0 }); this.safe = [x, y]; this.look = f.g.S.look; }
  get free() { return !this.f.busy && this.state !== 'fall' && this.state !== 'down'; }
  get veil() { return this.veilT > 0; }
  facingAway(e) { const d = DV[this.dir]; return (e.x - this.x) * d[0] + (e.y - this.y) * d[1] < -2; }
  set(s, t = 0) { this.state = s; this.st = t; }
  update(dt) {
    const f = this.f, I = f.g.input, S = f.g.S; this.t += dt; this.inv = Math.max(0, this.inv - dt); this.veilT = Math.max(0, (this.veilT || 0) - dt); this.glow = Math.min(4, this.glow + dt * (this.f.foesNear ? 0.62 : 0.9)); this.comboT = Math.max(0, (this.comboT || 0) - dt); this.rollCd = Math.max(0, (this.rollCd || 0) - dt); this.noA = Math.max(0, (this.noA || 0) - dt);
    if (this.kx || this.ky) { f.move(this, this.kx * dt, this.ky * dt); const k = Math.max(0, 1 - 9 * dt); this.kx *= k; this.ky *= k; if (Math.hypot(this.kx, this.ky) < 8) this.kx = this.ky = 0; }
    if (this.path) { const [x, y, sp] = this.path, dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy), s = sp * dt; if (d <= s) { this.x = x; this.y = y; this.path = null; this.mv = 0; this.done?.(); } else { this.x += dx / d * s; this.y += dy / d * s; this.face(dx, dy); this.mv = 1; this.ph += dt * 8; } return; }
    if (f.busy) { this.mv = 0; this.hold = 0; if (this.state === 'walk' || this.state === 'swing' || this.state === 'charge') this.state = 'walk'; else this.motion(dt); return; }
    if (this.motion(dt)) return;
    let { x: ix, y: iy } = I.dir; const L = Math.hypot(ix, iy); if (L < 0.18) ix = iy = 0;
    // sliding on ice: you go where you point until something stops you
    const un = f.map.under(this); if (un === 'i' && !this.ride) { if (this.sl) { const [dx, dy] = this.sl, ax = dx ? 'y' : 'x', c = Math.floor((this[ax] - (dx ? 3 : 0)) / 16) * 16 + (dx ? 11 : 8); this[ax] += clamp(c - this[ax], -40 * dt, 40 * dt); if (f.move(this, dx * 132 * dt, dy * 132 * dt)) { this.sl = null; f.sfx('land'); } if (R() < 0.4) f.part(this.x + R.range(-4, 4), this.y, 0, -8, 0.3, P.frost[5], 1); this.mv = 0; if (I.take('a')) this.swing(); I.take('b') && useArt(this); return; } if (L > 0.3) { const d = Math.abs(ix) > Math.abs(iy) ? [sign(ix), 0] : [0, sign(iy)]; this.face(d[0], d[1]); if (!f.blocked(this, this.x + d[0] * 2, this.y + d[1] * 2)) { this.sl = d; f.sfx('roll'); return; } } ix = iy = 0; } else this.sl = null;
    this.veer = 0; const fight = f.foesNear, base = this.ride ? 104 : 82; this.run = L > 0.8 && !fight && this.state === 'walk' ? Math.min(1, this.run + dt * 0.9) : fight ? Math.min(this.run, 0.25) : Math.max(0, this.run - dt * 5); let sp = base + this.run * (this.ride ? 34 : 34); if (this.state === 'charge') sp = 48; if (f.map.obj && f.map.obj(Math.floor(this.x / 16), Math.floor((this.y - 3) / 16)) === 1) sp *= 0.86;
    if (L >= 0.18) { const k = Math.min(1, L * 1.15) / L; if (this.state !== 'charge') { if (!(Math.abs(Math.abs(ix) - Math.abs(iy)) < 0.12)) this.face(ix, iy); } const bx = this.x, by = this.y, h = f.move(this, ix * k * sp * dt, iy * k * sp * dt, 1); this.mv = 1; this.ph += dt * (6 + sp / 24); const d = DV[this.dir], went = (this.x - bx) * d[0] + (this.y - by) * d[1]; if (h && went < sp * dt * 0.25) { this.push = this.push < 0 ? this.push + dt : this.push + dt; } else this.push = Math.min(this.push, 0); if (Math.floor(this.ph / 2) !== this.fs) { this.fs = Math.floor(this.ph / 2); if (this.ride) { f.part(this.x + R.range(-6, 6), this.y, R.range(-12, 12), -14, 0.4, P.tide[5], 1, 60); } else { f.sfx('step'); if (this.run > 0.7) f.part(this.x, this.y, -ix * 14, -8, 0.35, P.cream[3], 2, 20); } } if (this.push > 0.16) f.ledge(this, d); if (this.push > 0.05) f.doorway(this, d); } else { this.mv = 0; this.push = Math.min(this.push, 0); }
    this.safeT = (this.safeT || 0) - dt; if (this.safeT < 0 && !this.ride && f.map.under(this) === '.' && !f.nearHazard(this)) { this.safe = [this.x, this.y]; this.safeT = 0.25; }
    if (!this.ride && !this.air) { const u = f.map.under(this); if (u === '_' || u === 'L' || u === '~') { this.fallIn(u); return; } } if (this.ride && f.map.under(this) !== '~') this.ride = false;
    // buttons
    if (I.take('a') && !this.noA) { const u = !fight || !(this.comboT > 0) ? f.usable() : null; if (u && !(fight && u.label === 'Talk')) { this.state = 'walk'; this.hold = 0; u.use(this); return; } if (this.ride) { f.sfx('no'); } else this.swing(); }
    if (I.down('a') && !this.ride && S.flags.blade) { this.hold += dt; if (this.hold > 0.42 && this.state === 'walk') { this.set('charge'); f.sfx('charge'); this.full = 0; } if (this.state === 'charge') { if (!this.full && this.hold > 0.85) { this.full = 1; f.sfx('lantern'); f.ring(this.x, this.y - 10, 'gold'); } if (R() < 0.5) f.part(this.x + R.range(-12, 12), this.y - R.range(0, 24), 0, -20, 0.4, P.gold[this.full ? 5 : 3], 1); } } else { if (this.state === 'charge') { if (this.full) { this.set('spin', 0.34); this.hitN = new Set(); f.sfx('spin'); this.inv = Math.max(this.inv, 0.3); } else this.state = 'walk'; } this.hold = 0; }
    if (I.take('b')) useArt(this); if (I.take('r')) this.roll(ix, iy);
  }
  /** Moves that run on rails. Returns true while one is active. */
  motion(dt) {
    const f = this.f; this.st -= dt; switch (this.state) {
      case 'swing': { const k = 1 - this.st / 0.2, d = DV[this.dir]; if (k < 0.45) f.move(this, d[0] * 70 * dt, d[1] * 70 * dt); this.hits(d, 27, 0.1); if (f.g.input.take('a')) this.queue = 1; if (this.st <= 0) { this.state = 'walk'; this.comboT = 0.28; if (this.queue) { this.queue = 0; this.swing(); } } return true; }
      case 'spin': f.strike(this.x, this.y - 6, 35, f.power() * 2, this.hitN, { kb: 190, kind: 'spin' }); if (this.st <= 0) this.state = 'walk'; return true;
      case 'roll': { f.move(this, this.rx * 190 * dt, this.ry * 190 * dt); if (R() < 0.4) f.part(this.x, this.y, R.range(-12, 12), -10, 0.35, P.cream[3], 2, 20); if (this.st <= 0) this.state = 'walk'; return true; }
      case 'leap': { const k = 1 - this.st / this.dur, b = Math.min(1, k); this.air = true; this.z = Math.sin(b * Math.PI) * 20; const [x0, y0, x1, y1] = this.leap; this.x = x0 + (x1 - x0) * b; this.y = y0 + (y1 - y0) * b; if (this.st <= 0) { this.air = false; this.z = 0; this.state = 'walk'; f.sfx('land'); f.dust(this.x, this.y, 5); this.after?.(); this.after = null; } return true; }
      case 'pull': { const [x, y] = this.to, dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy), s = 270 * dt; this.air = true; if (d <= s) { this.x = x; this.y = y; this.air = false; this.state = 'walk'; this.vine = null; f.sfx('land'); f.dust(x, y, 5); } else { this.x += dx / d * s; this.y += dy / d * s; } return true; }
      case 'vine': { const v = this.vine; v.len += 420 * dt; const r = v.fn(v.len); if (r === 'pull' || this.state !== 'vine') return true; if (r || v.len > v.max) { this.state = 'walk'; this.vine = null; } return true; }
      case 'cast': case 'hurt': if (this.st <= 0) this.state = 'walk'; return true;
      case 'fall': if (this.st <= 0) { this.state = 'walk'; this.x = this.safe[0]; this.y = this.safe[1]; this.sl = null; this.z = 0; this.inv = 0; this.hurt(1, this.x, this.y, 1); this.inv = 1.2; } return true;
      case 'down': return true; }
    return false;
  }
  swing() { const f = this.f; if (!f.g.S.flags.blade) { f.sfx('move'); return; } this.combo = this.comboT > 0 ? (this.combo + 1) % 3 : 0; this.set('swing', 0.2); this.hitN = new Set(); this.queue = 0; f.sfx('swing', [1, 1.12, 0.86][this.combo]); }
  hits(d) { const f = this.f, third = this.combo === 2; f.strike(this.x + d[0] * 13, this.y - 7 + d[1] * 12, third ? 21 : 18, f.power() + (third ? 1 : 0), this.hitN, { kb: third ? 210 : 130, kind: 'blade' }); }
  roll(ix, iy) { if (this.rollCd || this.ride || this.state === 'charge') return; const L = Math.hypot(ix, iy); [this.rx, this.ry] = L > 0.2 ? [ix / L, iy / L] : DV[this.dir]; this.face(this.rx, this.ry); this.set('roll', 0.26); this.rollCd = 0.42; this.inv = Math.max(this.inv, 0.3); this.f.sfx('roll'); }
  hurt(n, x, y, soft) {
    const f = this.f, S = f.g.S; if (this.inv > 0 || (f.busy && !soft) || this.state === 'down') return; n = f.g.S.opts.easy ? Math.max(1, n >> 1) : n; S.hp = Math.max(0, S.hp - n); this.inv = 1; f.sfx('hurt'); f.shake(4); f.flash(0.18); f.hud.hurt = 0.4; this.ride && !soft && 0; const dx = this.x - x, dy = this.y - y, d = Math.hypot(dx, dy) || 1; if (!soft && !this.ride && !this.air) { this.kx = dx / d * 170; this.ky = dy / d * 170; if (this.state !== 'leap' && this.state !== 'pull') { this.set('hurt', 0.16); this.vine = null; } } if (S.hp <= 0) f.fainted();
  }
  fallIn(u) { this.set('fall', 0.55); this.fallK = u; this.f.sfx(u === '~' ? 'splash' : u === 'L' ? 'fire' : 'fall'); const c = u === '~' ? 'tide' : u === 'L' ? 'ember' : 'ink'; for (let i = 0; i < 8; i++) this.f.part(this.x + R.range(-5, 5), this.y - 2, R.range(-30, 30), R.range(-70, -30), 0.5, P[c][4], 2, 160); this.x = Math.floor(this.x / 16) * 16 + 8; this.y = Math.floor((this.y - 3) / 16) * 16 + 11; }
  draw() {
    const f = this.f, S = f.g.S, W = LOOKS[this.look], L = f.g.lead(); if (this.state === 'fall') { const k = clamp(this.st / 0.55), s = personSprite(this.look, W, 'd', 0, 'cheer'); f.put(s, this.x, this.y, { scale: Math.max(0.1, k), sy: this.y - 20 }); return; } if (this.inv > 0 && this.state !== 'roll' && this.state !== 'spin' && !f.busy && Math.sin(this.t * 40) > 0.2) { this.weapon(); return; }
    let ph = this.mv ? Math.floor(this.ph) & 3 : 0, act = ''; if (this.state === 'swing' || this.state === 'spin' || this.state === 'cast' || this.state === 'vine') act = 'swing'; else if (this.state === 'charge') act = 'hold'; else if (this.state === 'hurt') act = 'hurt'; else if (this.pose) act = this.pose; let dir = this.dir; if (this.state === 'spin') dir = ['d', 'l', 'u', 'r'][Math.floor(this.st * 24) & 3];
    let z = this.z; if (this.ride && L) { const b = Math.sin(this.t * 3) * 1; const id = this.rideId || L.id; f.put(glimSprite(id, Math.floor(this.t * 5) & 3, this.dir === 'r' || (this.dir !== 'l' && this.rr), 0.5), this.x, this.y + 3 - b, { sy: this.y - 1 }); z += 11 + b; if (this.dir === 'r') this.rr = 1; if (this.dir === 'l') this.rr = 0; ph = 0; }
    if (this.state === 'roll') { const k = Math.floor((0.26 - this.st) / 0.065) & 3; const s = personSprite(this.look, W, this.dir, 1, 'hold'); f.put(s, this.x, this.y - 1, { rot: k * Math.PI / 2 * (this.dir === 'l' ? -1 : 1), sh: 6 }); return; }
    f.put(personSprite(this.look, W, dir, ph, act), this.x, this.y, { z, sh: this.ride ? 0 : 6, a: this.veil ? 0.45 : 1 }); this.weapon(); const night = f.dark(); if (night > 0.05) f.glow(this.x, this.y - 8, 118, '#ffb860', night);
    if (this.holdUp) f.put(this.holdUp, this.x, this.y - 24, { sy: this.y + 1 }); if (this.vine) { const v = this.vine, d = DV[this.dir]; f.over(() => { const g = f.scr.sc, n = Math.floor(v.len / 4); for (let i = 1; i < n; i++) { const w = Math.round(Math.sin(i * 0.9 + this.t * 20) * 1.4 * (1 - i / n)), x = Math.round(this.x + d[0] * i * 4 + d[1] * w - f.cx), y = Math.round(this.y - 8 + d[1] * i * 4 + d[0] * w - f.cy); g.fillStyle = P.leaf[0]; g.fillRect(x - 1, y - 1, 4, 4); g.fillStyle = P.leaf[i % 3 ? 3 : 4]; g.fillRect(x, y, 2, 2); } }); }
  }
  weapon() { const f = this.f; if (this.state === 'swing') { const k = clamp(1 - this.st / 0.2), fr = Math.min(3, Math.floor(k * 4)), a = arc(this.dir, this.combo === 1 ? 3 - fr : fr, 0); f.put(a, this.x, this.y - 9, { sy: this.dir === 'u' ? this.y - 2 : this.y + 2 }); } else if (this.state === 'spin') f.put(arc(this.dir, Math.floor((0.34 - this.st) / 0.085) & 3, 1), this.x, this.y - 8, { sy: this.y + 2 }); }
}

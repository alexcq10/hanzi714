// You: on foot, on a bike, on a bench, and quite often in mid-air.
import { person } from '../art/people.js';
import { Ent, face, DV } from './ents.js';
import { T } from './map.js';
import { P } from '../art/pal.js';
import { bonk, landed, tally } from './react.js';
import { clamp, R } from '../core/util.js';
const G = 430, SOFT = new Set([T.GRASS, T.MEADOW, T.FOREST, T.LAWN, T.MOOR]);
export class Player extends Ent {
  constructor(f, x, y) { super(f, x, y); this.dir = 'd'; this.vx = this.vy = 0; this.fr = 0; this.sit = null; this.bike = false; this.me = 1; this.pep = 0; this.pose = ''; this.stepT = 0; this.z = 0; this.vz = 0; this.fl = 0; this.on = null; this.air = 0; this.sq = 0; this.sv = 0; this.runT = 0; this.dash = 0; this.skT = 0; this.coy = 0; this.buf = 0; this.safe = [x, y]; this.em = ''; this.emT = 0; this.bl = 3; this.pats = 0; }
  get up() { return this.z - this.fl; }
  /** A squeeze or a stretch that rings itself out. */
  squash(v) { this.sq = v; this.sv = 0; }
  feel(em, t = 0.7) { this.em = em; this.emT = t; }
  tick(dt) {
    const f = this.f, I = f.g.input, S = f.g.S; this.t += dt; this.sv += (-this.sq * 320 - this.sv * 17) * dt; this.sq += this.sv * dt; if (this.emT > 0 && (this.emT -= dt) <= 0) this.em = ''; if ((this.bl -= dt) < -0.12) this.bl = 1.6 + R() * 3.4; if (this.pep > 0) this.pep -= dt; if (this.gone) return;
    if (f.busy || f.g.top !== f) { this.vx *= 0.7; this.vy *= 0.7; this.dash = 0; this.runT = 0; if (this.auto) this.drive(dt); this.fly(dt, I); return; }
    let { x, y } = I.dir; const l = Math.hypot(x, y); if (this.sit) { if (I.take('b') || l > 0.4 && (this.sitT = (this.sitT || 0) + dt) > 0.12) f.stand(); return; } this.sitT = 0;
    // pace: a walk, a run, and after a good straight stretch, a dash
    const full = l > 0.92 || I.device === 'key', sp0 = Math.hypot(this.vx, this.vy), dot = sp0 > 1 && l > 0.1 ? (this.vx * x + this.vy * y) / (sp0 * l) : 1, wasDash = this.dash; if (!this.bike) {
      if (full && l > 0.5 && dot > 0.55 && sp0 > 60) this.runT += dt * (I.down('r') && !S.items.bike ? 3 : 1); else if (!(this.dash && l > 0.5 && dot > -0.2)) { this.runT = 0; }
      this.dash = this.runT > 0.85 ? 1 : 0; if (this.dash && !wasDash) { f.sfx('dash'); f.puff(this.x, this.y, 5); this.squash(-0.16); this.birds = 0; }
      if (sp0 > 104 && l > 0.3 && dot < -0.35 && !this.up && !(this.skT > 0)) { this.skT = 0.2; this.runT = 0; this.dash = 0; f.sfx('skid'); f.puff(this.x + this.vx * 0.05, this.y, 6); }
    } else { this.runT = this.dash = 0; if (sp0 > 110 && dot < -0.2 && !(this.skT > 0)) { this.skT = 0.28; f.sfx('skid'); f.puff(this.x, this.y, 6); f.trail?.(this); } }
    if (this.skT > 0) { this.skT -= dt; const k = 1 - Math.min(1, dt * 7); this.vx *= k; this.vy *= k; } else {
      const top = (this.bike ? 158 : this.dash ? 128 : full ? 86 : 58) * (this.pep > 0 ? 1.16 : 1), ac = (this.bike ? 3.2 : this.dash ? 7 : 14) * (this.up > 1 ? 0.55 : 1); this.vx += (x * top - this.vx) * clamp(ac * dt); this.vy += (y * top * 0.94 - this.vy) * clamp(ac * dt); if (l < 0.05 && sp0 < 4) this.vx = this.vy = 0;
      if (l > 0.12) { const d = face(x, y); if (!(Math.abs(Math.abs(x) - Math.abs(y)) < 0.12 && (d === this.dir || this.dir !== face(-x, -y)) && DV[this.dir][0] * x + DV[this.dir][1] * y > 0.3)) this.dir = d; }
    }
    // hopping, a little forgiving at both ends
    this.buf -= dt; if (I.take('b')) this.buf = 0.13; if (this.buf > 0) { if (this.up < 0.5 && this.vz <= 0 || this.coy > 0) this.hop(); else if (S.n.twice && !this.twice && this.air > 0.12 && !this.bike) { this.twice = 1; this.buf = 0; this.vz = 124; this.spin = 0.34; this.squash(-0.2); f.sfx('hop', 1.35); f.ring(this.x, this.y - this.z); tally(f, 'twice'); } } if (this.spin > 0) this.spin -= dt;
    this.move(this.vx * dt, this.vy * dt); this.fly(dt, I); const sp = Math.hypot(this.vx, this.vy); if (sp > 6 && this.up < 1) {
      this.fr += sp * dt / (this.bike ? 15 : this.dash ? 11 : 9); this.stepT -= sp * dt; if (this.stepT < 0) { this.stepT = this.bike ? 40 : this.dash ? 24 : 19; const k = this.ground(); if (!this.bike) { S.stats.steps++; f.sfx('step', this.on ? 0.5 : SOFT.has(k) ? 0.7 : k === T.DECK ? 0.5 : k === T.SAND ? 0.4 : 1 + (this.fr & 1) * 0.1); } if (this.dash || this.bike && sp > 120 && SOFT.has(k)) f.puff(this.x - this.vx * 0.05, this.y, 1, SOFT.has(k) ? 'turf' : k === T.SAND ? 'sand' : 'pav'); if (f.rainA > 0.4 && !f.rid) f.part(this.x, this.y, { vx: (R() - 0.5) * 40, vy: -30, g: 160, d: 0.3, c: P.frost[4], s: 1 }); }
    } else if (sp <= 6) this.fr = 0;
  }
  ground() { return this.f.map.room ? T.PAVE : this.f.map.type(this.x >> 4, this.y >> 4); }
  hop(v) { const f = this.f, S = f.g.S; this.buf = 0; this.coy = 0; this.vz = v || (this.bike ? 118 : S.n.laces ? 152 : 130); this.z += 0.6; this.air = 0.001; this.cut = 0; this.twice = 0; this.on = null; this.squash(-0.24); f.sfx('hop', this.bike ? 0.8 : S.n.laces ? 1.12 : 1); f.puff(this.x, this.y - this.fl, 3); S.stats.hops = (S.stats.hops || 0) + 1; tally(f, 'hop'); navigator.vibrate?.(6); }
  /** Up, over and down again: gravity, tops of things, and water. */
  fly(dt, I) {
    const f = this.f, m = f.map, S = f.g.S; let top = this.on?.e ? (Math.abs(this.x - this.on.e.x) < this.on.e.w + 3 && Math.abs(this.y - this.on.e.y + 5) < 10 && !this.on.e.dead ? this.on : null) : null; if (!top) { const s = m.topAt(this.x, this.y, this.z), e = f.lid(this.x, this.y, this.z); top = e && (!s || e.top >= s[4]) ? { e, h: e.top } : s ? { s, h: s[4] } : null; } this.fl = top?.h || 0; this.over = top;
    if (!this.air) { if (this.z > this.fl + 1.5) { this.air = 0.001; this.coy = 0.09; this.vz = 0; this.on = null; this.cut = 1; } else { this.z = this.fl; this.on = top; if (!top && !f.busy && m.clear(this.x, this.y, 5)) { if ((this.sfT = (this.sfT || 0) + dt) > 0.15) { this.safe = [this.x, this.y]; this.sfT = 0; } } return; } }
    this.air += dt; this.coy -= dt; if (!this.cut && this.air > 0.09 && !I.down('b') && this.vz > 66) { this.vz = 66; this.cut = 1; }
    this.gl = !f.busy && f.g.top === f && this.vz < 8 && this.air > 0.16 && S.items.brolly && !this.bike && I.down('b') ? (this.gl || 0) + dt : 0; this.vz -= G * (this.vz < 0 ? 1.12 : 1) * dt; if (this.gl) { if (this.vz < -26) this.vz = -26; if (this.gl <= dt * 1.5) f.sfx('fwip'); tally(f, 'glide', this.gl); } this.z += this.vz * dt;
    if (this.vz <= 0 && this.z <= this.fl) { const v = -this.vz; this.z = this.fl; this.vz = 0; this.gl = 0; const t = this.air; this.air = 0; this.on = top; this.land(v, top, t); }
  }
  land(v, top, t) {
    const f = this.f; if (!top && f.map.wetAt(this.x, this.y)) return this.dunk(); if (top?.s?.[5] === 'spring') { const p = top.s[6], hi = f.g.input.down('b'); this.pats++; this.vz = hi ? 212 : 158; this.air = 0.001; this.cut = 1; this.twice = 0; this.on = null; this.squash(-0.34); landed(f, p, this, 1); tally(f, 'boing', this.pats); navigator.vibrate?.(12); return; } this.pats = 0;
    this.squash(clamp(v / 700, 0.08, 0.3)); f.sfx('land', top ? 0.75 : SOFT.has(this.ground()) ? 0.8 : 1); f.puff(this.x, this.y - this.fl, v > 140 ? 6 : 3, top ? 'pav' : SOFT.has(this.ground()) ? 'turf' : 'pav'); if (top?.s) landed(f, top.s[6], this); if (top?.e) { tally(f, top.e.tram ? 'tramtop' : 'cartop', 0); this.feel('h', 1.2); } landed(f, null, this); void t;
  }
  /** Into the drink, and politely back out of it. */
  dunk() { const f = this.f, S = f.g.S; f.sfx('splash'); for (let i = 0; i < 22; i++) f.part(this.x + (R() - 0.5) * 10, this.y - 2, { vx: (R() - 0.5) * 90, vy: -60 - R() * 80, g: 260, d: 0.7, c: P.frost[3 + (i % 3)], s: 1 + (i & 1) }); this.gone = 1; this.vx = this.vy = 0; this.bike = false; this.dash = this.runT = 0; f.busy++; S.stats.dunks = (S.stats.dunks || 0) + 1; f.g.wait(0.75).then(() => { const q = f.free(...this.safe) || this.safe; this.x = q[0]; this.y = q[1]; this.z = 0; this.fl = 0; this.on = null; this.gone = 0; this.vz = 90; this.z = 0.5; this.air = 0.001; this.cut = 1; f.busy--; this.wetT = 2.4; this.feel('s', 1.2); f.sfx('plop'); tally(f, 'dunk'); if (!S.tip.dunk) { S.tip.dunk = 1; f.g.toast('Glim is not for swimming in. Not in that scarf.', 'drop', 3); } }); }
  /** Whatever you are standing on may be on its way somewhere. */
  carry(dt) { const e = this.on?.e; if (!e) { this.cx0 = null; return; } if (this.cx0 && this.cx0.e === e) { this.x += e.x - this.cx0.x; this.y += e.y - this.cx0.y; if (Math.abs(e.x - this.cx0.x) > 0.05) tally(this.f, e.tram ? 'tramtop' : 'cartop', dt); } this.cx0 = { e, x: e.x, y: e.y }; }
  drive(dt) { const a = this.auto, dx = a.x - this.x, dy = a.y - this.y, d = Math.hypot(dx, dy), s = (a.sp || 60) * dt; this.fr += s / 9.4; if (d <= s) { this.x = a.x; this.y = a.y; this.auto = null; this.fr = 0; a.ok(); } else { this.x += dx / d * s; this.y += dy / d * s; this.dir = face(dx, dy); } }
  move(dx, dy) {
    const m = this.f.map, w = this.bike ? 6 : 4, z = this.z, n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 3) || 1; let hit = 0; dx /= n; dy /= n; for (let i = 0; i < n; i++) {
      if (dx) { if (m.clear(this.x + dx, this.y, w, z)) this.x += dx; else { const k = Math.abs(dx) * 0.8; if (!dy || Math.abs(dy) < k) { if (m.clear(this.x + dx * 2, this.y - 6, w, z) && m.clear(this.x, this.y - k, w, z)) this.y -= k; else if (m.clear(this.x + dx * 2, this.y + 6, w, z) && m.clear(this.x, this.y + k, w, z)) this.y += k; else { hit |= 1; } } } }
      if (dy) { if (m.clear(this.x, this.y + dy, w, z)) this.y += dy; else { const k = Math.abs(dy) * 0.8; if (!dx || Math.abs(dx) < k) { if (m.clear(this.x - 7, this.y + dy * 2, w, z) && m.clear(this.x - k, this.y, w, z)) this.x -= k; else if (m.clear(this.x + 7, this.y + dy * 2, w, z) && m.clear(this.x + k, this.y, w, z)) this.x += k; else { hit |= 2; } } } } if (hit) break; }
    if (hit) { const sp = Math.hypot(this.vx, this.vy), on = hit & 1 ? Math.abs(this.vx) > sp * 0.8 : Math.abs(this.vy) > sp * 0.8; if (on && sp > 100 && (this.dash || this.bike) && !(this.bkT > this.t)) { this.bkT = this.t + 0.5; const s = Math.sign(hit & 1 ? this.vx : this.vy); bonk(this.f, this, hit & 1 ? s : 0, hit & 2 ? s : 0); } else { if (hit & 1) this.vx *= 0.6; if (hit & 2) this.vy *= 0.6; } }
    // never stay wedged
    if (!m.clear(this.x, this.y, w, z) && !this.f.busy && !(this.air && this.vz > 0)) { const p = this.f.free(this.x, this.y); if (p && z < 2) { this.x += (p[0] - this.x) * 0.3; this.y += (p[1] - this.y) * 0.3; } else if (p && this.vz < 0) { this.x += clamp(p[0] - this.x, -2, 2); this.y += clamp(p[1] - this.y, -2, 2); } }
  }
  sprite() {
    if (this.gone) return null; const S = this.f.g.S, o = S.look, moving = Math.hypot(this.vx, this.vy) > 6 || this.auto, em = this.em || (this.bl < 0 && !moving ? 'b' : ''); if (this.sit) return person(o, this.dir, 0, 'sit', this.f.swing ? 'h' : em); if (this.bike) return person(o, this.dir, Math.floor(this.fr) & 3, 'bike', em); if (this.pose) return person(o, this.dir, Math.floor(this.t * 5) & 3, this.pose, em);
    if (this.air && this.up > 0.5) { if (this.spin > 0) return person(o, 'drul'[Math.floor(this.t * 22) & 3], 0, 'hop', 'h'); return person(o, this.dir, 0, this.gl ? 'glide' : this.vz > 0 ? 'hop' : 'fall', em || (this.vz < -170 ? 'w' : '')); } if (this.skT > 0) return person(o, this.dir, 0, 'skid', 'w');
    return person(o, this.dir, moving ? Math.floor(this.fr) & 3 : 0, this.dash ? 'run' : this.wv > 0 ? 'wave' : this.f.rainA > 0.35 && S.items.brolly && !this.f.map.room ? 'umb' : '', this.wv > 0 ? 'h' : em);
  }
}

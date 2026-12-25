// Everything on the map that is not scenery: people, wild Glims, treasure, puzzle pieces.
import { raster, canvas } from '../art/shape.js';
import { GLIM_ART } from '../art/glims.js';
import { personSprite, LOOKS } from '../art/people.js';
import { prop, Px } from '../art/props.js';
import { build } from '../art/build.js';
import { flip } from '../art/foes.js';
import { P, U32 } from '../art/pal.js';
import { GLIMS, TYPE } from '../data/dex.js';
import { R, clamp, dist, hash, TAU } from '../core/util.js';
import { THEME } from './rooms.js';

const gc = new Map();
/** Field-size creature. dir: -1 faces left. */
export function glimSprite(id, f, right, S = 0.42) { const k = id + f + S; let r = gc.get(k); if (!r) gc.set(k, r = raster(GLIM_ART[id], S, f)); return right ? flip(r) : r; }

export class Ent {
  constructor(f, x, y, o = {}) { this.f = f; this.x = x; this.y = y; this.z = 0; this.t = R() * 9; this.bw = 10; this.bh = 8; this.dir = 'd'; Object.assign(this, o); }
  update() {} draw() {} get sy() { return this.y; }
  near(e, d) { return Math.hypot(e.x - this.x, (e.y - this.y) * 1.2) < d; }
  face(dx, dy) { this.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u'; }
}
export const DV = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };

export class Npc extends Ent {
  constructor(f, x, y, o) { super(f, x, y, { solid: [6, 9], home: [x, y], label: 'Talk', ...o }); this.wait = R() * 3; this.look = typeof this.look === 'string' ? this.look : 'man'; }
  update(dt) {
    this.t += dt; if (this.path) { const [x, y] = this.path, dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy), s = (this.spd || 60) * dt; if (d <= s) { this.x = x; this.y = y; this.path = null; this.mv = 0; this.done?.(); } else { this.x += dx / d * s; this.y += dy / d * s; this.face(dx, dy); this.mv = 1; } return; }
    if (this.f.busy) { this.mv = 0; return; } if (this.sight && !this.beat?.()) this.watch();
    if (!this.wander) return; this.wait -= dt; if (this.wait < 0) { if (this.vx || this.vy) { this.vx = this.vy = 0; this.wait = 1 + R() * 3; } else { const d = R.pick(['u', 'd', 'l', 'r']); this.dir = d; [this.vx, this.vy] = DV[d].map(v => v * 26); this.wait = 0.4 + R(); if (Math.hypot(this.x + this.vx - this.home[0], this.y + this.vy - this.home[1]) > this.wander) { this.vx = this.vy = 0; } } } if (this.vx || this.vy) { this.mv = this.f.move(this, this.vx * dt, this.vy * dt) ? 0 : 1; if (!this.mv) this.vx = this.vy = 0; } else this.mv = 0;
  }
  watch() { const p = this.f.pl, [dx, dy] = DV[this.dir], ax = p.x - this.x, ay = p.y - this.y, fw = ax * dx + ay * dy, sd = Math.abs(ax * dy) + Math.abs(ay * dx); if (fw > 6 && fw < this.sight && sd < 11 && p.free && !p.ride) this.spot?.(this); }
  walkTo(x, y, spd) { this.spd = spd || 70; return new Promise(ok => { this.path = [x, y]; this.done = ok; }); }
  draw() { const ph = this.mv ? Math.floor(this.t * 7) & 3 : 0; this.f.put(personSprite(this.look, LOOKS[this.look], this.dir, ph, this.act || ''), this.x, this.y, { z: this.z, sh: 6, a: this.alpha }); if (this.mark) this.f.bubble(this.x, this.y - 30, this.mark); }
}

/** A wild Glim going about its day. */
export class Wild extends Ent {
  constructor(f, x, y, id, lv, o) { const G = GLIMS[id]; super(f, x, y, { id, glim: id, lv, bw: 11, bh: 8, home: [x, y], mood: ['shy', 'bold', 'curious'][Math.floor(hash(G.n, 3) * 3)], ...o }); this.fly = !!GLIM_ART[id].fly && !['jellume', 'boglin'].includes(id); this.wait = R() * 2; this.vx = this.vy = 0; this.right = R() > 0.5; this.age = 0; this.hp = 2; }
  update(dt) {
    this.t += dt; this.age += dt; const p = this.f.pl, dx = p.x - this.x, dy = p.y - this.y, d = Math.hypot(dx, dy); if (this.stun > 0) { this.stun -= dt; return; } if (this.f.busy) return; const seen = d < (this.seen ? 88 : 62) && !p.veil && p.free;
    if (seen && !this.seen && this.mood !== 'calm') { this.seen = 1; this.pop = 0.6; this.f.sfxNear('alert', this, 0.8); } if (!seen && this.seen && d > 110) this.seen = 0; this.pop = Math.max(0, (this.pop || 0) - dt); let sp = 0;
    if (this.seen && !this.pop) { const k = this.mood === 'shy' ? -1 : 1; sp = this.mood === 'shy' ? 58 : this.mood === 'bold' ? 66 : 40; if (this.mood === 'curious' && d < 30) sp = 24; this.vx = dx / d * k; this.vy = dy / d * k; if (Math.hypot(this.x - this.home[0], this.y - this.home[1]) > 130) { this.seen = 0; this.home = [this.x, this.y]; this.wait = 2; sp = 0; } }
    else { this.wait -= dt; if (this.wait < 0) { this.wait = 0.8 + R() * 2.4; const a = R() * TAU; const go = R() > 0.45; const hx = this.home[0] - this.x, hy = this.home[1] - this.y, hd = Math.hypot(hx, hy); if (hd > 40) { this.vx = hx / hd; this.vy = hy / hd; this.w = 24; } else { this.vx = Math.cos(a); this.vy = Math.sin(a) * 0.8; this.w = go ? 22 : 0; } } sp = this.w || 0; }
    this.mv = sp > 0; if (sp) { if (Math.abs(this.vx) > 0.2) this.right = this.vx > 0; if (this.f.move(this, this.vx * sp * dt, this.vy * sp * dt) && !this.seen) this.wait = 0; } this.z = this.mv && !this.fly ? Math.abs(Math.sin(this.t * 11)) * 3 : 0;
    if (d < 13 && p.free && !p.inv && !p.air) this.f.meetWild(this, Math.abs(dx) > 0 && p.facingAway(this) ? 'foe' : 'even');
  }
  struck() { if (this.gone) return; this.f.meetWild(this, 'me'); }
  draw() { const f = this.stun > 0 ? 0 : Math.floor(this.t * (this.mv ? 9 : 4)) & 3; this.f.put(glimSprite(this.id, f, this.right, this.big ? 0.8 : 0.42), this.x, this.y, { z: this.z, sh: 7, tint: this.gleam && Math.sin(this.t * 6) > 0.93 ? '#fffbd0' : 0 }); if (this.gleam && R() < 0.12) this.f.spark(this.x + R.range(-9, 9), this.y - R.range(2, 20), 'gold'); if (this.pop) this.f.bubble(this.x, this.y - 24, this.mood === 'shy' ? '!' : this.mood === 'bold' ? '!!' : '?'); }
}

/** Your lead Glim, a few steps behind. */
export class Buddy extends Ent {
  constructor(f, p) { super(f, p.x, p.y, { bw: 6, bh: 6 }); this.trail = []; }
  update(dt) { const p = this.f.pl, L = this.f.g.lead(); this.t += dt; if (!L) return; const last = this.trail[this.trail.length - 1]; if (!last || Math.hypot(p.x - last[0], p.y - last[1]) > 3) this.trail.push([p.x, p.y]); const far = this.trail.length * 3; this.mv = 0; if (Math.hypot(p.x - this.x, p.y - this.y) > 150) { this.x = p.x; this.y = p.y; this.trail = []; this.out = 0; } if (far > 22 && this.trail.length) { const [x, y] = this.trail[0], dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy), s = (far > 40 ? 150 : 98) * dt; if (Math.abs(dx) > 1) this.right = dx > 0; if (d <= s) { this.x = x; this.y = y; this.trail.shift(); } else { this.x += dx / d * s; this.y += dy / d * s; } this.mv = 1; } this.z = this.mv ? Math.abs(Math.sin(this.t * 12)) * 3 : 0; this.act = Math.max(0, (this.act || 0) - dt); if (!this.out && (this.act || Math.hypot(p.x - this.x, p.y - this.y) > 13)) this.out = 1; }
  draw() { const p = this.f.pl, L = this.f.g.lead(); if (!L || !this.out || p.ride || p.state === 'pull') return; const id = this.act ? this.actId : L.id; const wet = this.f.map.under(this) === '~' || this.f.map.under(this) === '_'; this.f.put(glimSprite(id, Math.floor(this.t * (this.mv ? 9 : 4)) & 3, this.act ? this.actR : this.right, 0.38), this.x, this.y, { z: this.z + (wet ? 6 : 0) + (this.act ? 4 * Math.sin(this.act * 8) : 0), sh: 6 }); const T = GLIMS[id].types; if (T.includes('ember') || T.includes('spark')) this.f.glow(this.x, this.y - 8, 40, T.includes('ember') ? '#ff9a50' : '#ffe470', 0.7); }
}

export class Chest extends Ent {
  constructor(f, x, y, o) { super(f, x, y, { solid: [8, 10], label: 'Open', ...o }); }
  get hidden() { return this.when && !this.when(); }
  use() { if (this.open) return; this.open = true; this.f.openChest(this); }
  get canUse() { return !this.open && !this.hidden && this.f.pl.dir !== 'd'; }
  draw() { if (this.hidden) return; if (this.wasHidden === undefined) this.wasHidden = 0; this.f.put(prop((this.big ? 'bigchest' : 'chest') + (this.open ? 'o' : '')), this.x, this.y, { sh: 9 }); }
}
export class Pickup extends Ent {
  constructor(f, x, y, k, o = {}) { super(f, x, y, { k, vz: 90, z: 2, life: 14, ...o }); if (o.float) this.vz = 0; }
  update(dt) { this.t += dt; if (!this.float) { this.vz -= 330 * dt; this.z += this.vz * dt; if (this.z < 0) { this.z = 0; this.vz = Math.abs(this.vz) > 40 ? -this.vz * 0.45 : 0; } this.life -= dt; if (this.life < 0) this.dead = true; if (this.vx) { this.x += this.vx * dt; this.y += this.vy * dt; this.vx *= 1 - 4 * dt; this.vy *= 1 - 4 * dt; } } const p = this.f.pl, d = Math.hypot(p.x - this.x, p.y - 4 - this.y); if (this.t0 === undefined) this.t0 = 0; this.t0 += dt; if (d < 40 && !this.float && this.t0 > 0.35) { this.x += (p.x - this.x) * 6 * dt; this.y += (p.y - this.y) * 6 * dt; } if (d < 13 && this.t0 > 0.25) { this.dead = true; this.f.collect(this); } }
  draw() { if (!this.float && this.life < 3 && Math.sin(this.t * 24) > 0) return; const z = this.z + (this.float ? 5 + Math.sin(this.t * 2.6) * 2 : 0); if (this.k === 'gold') { const w = [6, 4, 2, 4][Math.floor(this.t * 9) & 3]; this.f.put(coin(w), this.x, this.y, { z, sh: 3 }); } else { this.f.put(build(this.k, this.k === 'mote' ? 0.34 : 0.22, Math.floor(this.t * 5) & 3), this.x, this.y, { z, sh: 4 }); if (this.k === 'mote') { this.f.glow(this.x, this.y - 10, 44, '#ffe470', 0.9); if (R() < 0.08) this.f.spark(this.x + R.range(-8, 8), this.y - R.range(4, 20), 'gold'); } } }
}
const coins = {}; function coin(w) { if (coins[w]) return coins[w]; const q = new Px(8, 9), x = 4 - (w >> 1); q.rect(x, 1, w, 7, U32.gold[0]); q.rect(x, 0, w, 9, (i, j) => (i === 0 || i === w - 1) && (j < 2 || j > 6) && w > 2 ? 0 : i === 0 || i === w - 1 || j === 0 || j === 8 ? U32.gold[0] : U32.gold[i < w / 2 ? 4 : 3]); return coins[w] = { c: q.canvas(), ox: 4, oy: 8, w: 8, h: 9 }; }
export { coin };

export class Sign extends Ent { constructor(f, x, y, text) { super(f, x, y, { text, solid: [6, 8], label: 'Read' }); } use() { this.f.g.say(null, this.text, { sign: 1 }); } draw() { this.f.put(prop('sign'), this.x, this.y, { sh: 6 }); } }
export class Waylamp extends Ent {
  constructor(f, x, y, id, name) { super(f, x, y, { lid: id, name, solid: [6, 8], label: 'Rest' }); }
  get lit() { return !!this.f.g.S.lamps[this.lid]; }
  update(dt) { this.t += dt; if (!this.lit && !this.f.busy && this.near(this.f.pl, 26)) this.f.lightLamp(this); }
  use() { this.f.useLamp(this); }
  draw() { const on = this.lit; this.f.put(build(on ? 'way' : 'wayoff', 0.52), this.x, this.y, { sh: 7 }); if (on) { this.f.glow(this.x, this.y - 18, 104 + Math.sin(this.t * 5) * 4, '#ffd070', 1); if (R() < 0.05) this.f.spark(this.x + R.range(-5, 5), this.y - 22, 'gold'); } }
}

// ── puzzle pieces ──
const barsC = {}; function doorArt(kind, axis, th) {
  const k = kind + axis + th; if (barsC[k]) return barsC[k]; const q = new Px(16, 22), T = THEME[th], U = U32, st = U[T.stone === 'stone' ? 'stone' : T.stone];
  if (kind === 'shut') { q.rect(0, 0, 16, 22, (i, j) => i % 4 === 0 ? U.ink[0] : i % 4 === 1 ? U.stone[4] : i % 4 === 2 ? U.stone[2] : j % 9 < 2 ? U.stone[3] : 0); } else if (kind === 'crack') { return barsC[k] = prop('crack'); } else { const r = kind === 'boss' ? 'violet' : 'umber'; q.rect(0, 0, 16, 22, (i, j) => i === 0 || i === 15 || j === 0 || j === 21 ? U.ink[0] : i % 5 === 0 ? U[r][1] : U[r][j < 3 ? 4 : 3]); q.rect(1, 5, 14, 2, U.stone[2]); q.rect(1, 16, 14, 2, U.stone[2]); q.rect(5, 8, 6, 7, U.gold[3]); q.box(5, 8, 6, 7, U.gold[1]); q.rect(7, 10, 2, 3, U.ink[0]); if (kind === 'boss') { q.rect(3, 1, 2, 3, U.gold[4]); q.rect(11, 1, 2, 3, U.gold[4]); } }
  return barsC[k] = { c: q.canvas(), ox: 8, oy: 21, w: 16, h: 22 };
}
export class Gate extends Ent {
  constructor(f, x, y, side, kind, link) { super(f, x, y, { side, kind, link, solid: [8, 16], label: 'Unlock', slide: 0 }); }
  get shut() { return !this.opened; }
  open(q) { if (this.opened) return; this.opened = true; this.solid = null; if (!q) { this.f.sfx(this.kind === 'key' || this.kind === 'boss' ? 'unlock' : 'door'); this.f.dust(this.x, this.y - 4, 6); } this.f.setLink(this.link, 1); }
  update(dt) { if (this.opened && this.slide < 1) this.slide = Math.min(1, this.slide + dt * 4); if (this.opened) return; const p = this.f.pl, d = DV[p.dir]; if (this.kind === 'key' && p.push > 0.12 && this.near(p, 22) && d[0] * (this.x - p.x) + d[1] * (this.y - 8 - p.y + 4) > 0) this.use(); }
  get canUse() { return this.shut && (this.kind === 'key' || this.kind === 'boss'); }
  use() { const T = this.f.temple; if (this.kind === 'key') { if (T.keys > 0) { T.keys--; this.open(); } else if (!this.f.busy) { this.f.sfx('no'); this.f.g.toast('Locked. It needs a small key.'); this.f.pl.push = -0.8; } } else if (this.kind === 'boss' && !this.f.busy) { this.f.g.toast('Sealed by the captain.'); this.f.sfx('no'); } }
  smash() { if (this.kind === 'crack' && !this.opened) { this.open(1); this.slide = 1; this.f.sfx('smash'); this.f.chunks(this.x, this.y - 6, 'stone', 12); return true; } }
  draw() { if (this.slide >= 1) return; const s = doorArt(this.kind, this.side, this.f.map.def.theme); this.f.put(s, this.x, this.y, { z: this.slide * 18, clip: this.slide }); }
}
export class Block extends Ent {
  constructor(f, x, y) { super(f, x, y, { solid: [8, 15], bw: 15, bh: 14, brave: 1 }); this.x0 = x; this.y0 = y; }
  update(dt) {
    if (this.sl) { const s = this.sl, k = Math.min(1, s.t += dt / 0.24); this.x = s.x + s.dx * 16 * k; this.y = s.y + s.dy * 16 * k; if (k >= 1) { this.sl = null; const u = this.f.map.kind(Math.floor(this.x / 16), Math.floor((this.y - 6) / 16)); if (u === '_' || u === '~' || u === 'L') { this.f.map.fill.add(this.f.map.key(Math.floor(this.x / 16), Math.floor((this.y - 6) / 16))); this.solid = null; this.sunk = 1; this.f.sfx(u === '_' ? 'smash' : 'splash'); this.f.dust(this.x, this.y - 6, 10); } this.f.checkRoom(); } return; }
    if (this.sunk) return; const p = this.f.pl, d = DV[p.dir]; if (p.push > 0.22 && p.state === 'walk') { const ax = this.x - p.x, ay = this.y - 7 - (p.y - 4), al = Math.abs(ax * d[1]) + Math.abs(ay * d[0]), fw = ax * d[0] + ay * d[1]; if (al < 8 && fw > 4 && fw < 17) this.shove(d[0], d[1]); }
  }
  shove(dx, dy) { if (this.sl || this.sunk) return; const tx = Math.floor(this.x / 16) + dx, ty = Math.floor((this.y - 6) / 16) + dy, m = this.f.map, k = m.kind(tx, ty); if (k === '#' || tx < 1 || ty < 1 || tx >= m.W - 1 || ty >= m.H - 1) return; if (this.f.ents.some(e => e !== this && e.solid && !e.hidden && Math.abs(e.x - (tx * 16 + 8)) < 12 && Math.abs(e.y - 7 - (ty * 16 + 8)) < 12)) return; this.sl = { x: this.x, y: this.y, dx, dy, t: 0 }; this.f.sfx('push'); this.f.pl.push = 0; }
  get sy() { return this.sunk ? -99 : this.y; }
  draw() { this.f.put(prop('block'), this.x, this.y + (this.sunk ? 7 : 0), { flat: this.sunk, sh: this.sunk ? 0 : 0, tint: 0 }); }
}
export class Torch extends Ent { constructor(f, x, y, lit) { super(f, x, y, { lit, solid: [6, 9] }); } light() { if (this.lit) return false; this.lit = 1; this.f.sfx('fire'); this.f.checkRoom(); return true; } update(dt) { this.t += dt; if (this.lit && R() < 0.1) this.f.part(this.x + R.range(-2, 2), this.y - 14, R.range(-4, 4), -22, 0.5, R() > 0.5 ? P.ember[4] : P.ember[3], 1, 0); } draw() { this.f.put(torchArt(this.lit ? 1 + (Math.floor(this.t * 8) & 1) : 0), this.x, this.y, { sh: 5 }); if (this.lit) this.f.glow(this.x, this.y - 14, 104 + Math.sin(this.t * 11) * 5, '#ffa050', 1); } }
const tq = {}; function torchArt(k) { if (tq[k]) return tq[k]; const q = new Px(12, 24), U = U32; q.rect(4, 14, 4, 9, (i, j) => U.stone[i === 0 ? 3 : i === 3 ? 1 : 2]); q.rect(2, 21, 8, 3, (i, j) => U.stone[j === 0 ? 4 : 2]); q.rect(1, 11, 10, 4, (i, j) => U.gold[j === 0 ? 4 : i > 7 ? 1 : 2]); q.box(1, 11, 10, 4, U.ink[0]); if (k) { const s = k === 2 ? 1 : 0; for (let y = 0; y < 11; y++) { const w = [1, 1, 2, 3, 3, 4, 4, 4, 3, 3, 2][y]; for (let x = -w; x < w; x++) q.set(6 + x + (y < 4 ? s : 0), y, U.ember[Math.abs(x) >= w - 1 ? 3 : y > 5 ? 5 : 4]); } } return tq[k] = { c: q.canvas(), ox: 6, oy: 23, w: 12, h: 24 }; }
export class Crystal extends Ent { constructor(f, x, y, o) { super(f, x, y, { solid: [6, 10], ...o }); } struck() { if (this.on && !this.timed) return; this.on = 1; this.left = this.timed || 0; this.f.sfx('switch'); this.f.ring(this.x, this.y - 8, 'gold'); this.f.checkRoom(); } update(dt) { this.t += dt; if (this.on && this.timed && !this.lock) { this.left -= dt; if (this.left <= 0) { this.on = 0; this.f.sfx('no'); } } } draw() { const blink = this.on && this.timed && !this.lock && this.left < 3 && Math.sin(this.t * 18) > 0; this.f.put(prop(this.on && !blink ? 'crystalon' : 'crystalsw'), this.x, this.y, { sh: 6 }); if (this.on) this.f.glow(this.x, this.y - 10, 60, '#ffe470', 0.9); } }
export class Peg extends Ent { constructor(f, x, y) { super(f, x, y, { solid: [4, 6], peg: 1 }); } draw() { this.f.put(prop('peg'), this.x, this.y, { sh: 5 }); } }
export class Plate extends Ent { constructor(f, x, y) { super(f, x, y); } get sy() { return -999; } update() { const b = this.f.ents.some(e => (e instanceof Block && !e.sunk || e === this.f.pl) && Math.abs(e.x - this.x) < 9 && Math.abs(e.y - this.y) < 9), h = this.f.ents.some(e => e instanceof Block && !e.sunk && Math.abs(e.x - this.x) < 5 && Math.abs(e.y - this.y) < 6); if (b !== this.down) { this.down = b; if (b) this.f.sfx('switch'); } if (h !== this.held) { this.held = h; this.f.checkRoom(); } } draw() { const c = this.f, x = Math.round(this.x - 7 - c.cx), y = Math.round(this.y - 13 - c.cy), g = c.scr.sc; g.fillStyle = P.ink[0]; g.fillRect(x, y, 14, 13); g.fillStyle = P.gold[this.down ? 1 : 2]; g.fillRect(x + 1, y + 1, 12, 11); g.fillStyle = P.gold[this.down ? 2 : 4]; g.fillRect(x + 2, y + (this.down ? 3 : 1), 10, this.down ? 8 : 9); g.fillStyle = P.gold[this.down ? 3 : 2]; g.fillRect(x + 5, y + 4, 4, 4); } }
export class Crate extends Ent { constructor(f, x, y, id) { super(f, x, y, { solid: [6, 9], id }); } struck() { this.dead = true; this.f.sfx(this.id === 'pot' ? 'weak' : 'smash'); this.f.chunks(this.x, this.y - 5, this.id === 'pot' ? 'ember' : 'umber', 8); this.f.drop(this.x, this.y); } draw() { this.f.put(prop(this.id), this.x, this.y, { sh: 7 }); } }
/** Things only an Art can clear: brambles, ice blocks, cracked rocks. */
export class Obstacle extends Ent { constructor(f, x, y, id) { super(f, x, y, { solid: [8, 15], id }); this.need = id === 'crack' ? 'stone' : 'ember'; } clear() { if (this.dead) return; this.dead = true; if (this.id === 'crack') { this.f.chunks(this.x, this.y - 6, 'stone', 10); this.f.sfx('smash'); } else { this.f.chunks(this.x, this.y - 6, this.id === 'iceblock' ? 'frost' : 'ember', 9); this.f.sfx(this.id === 'iceblock' ? 'freeze' : 'fire'); } } draw() { this.f.put(prop(this.id), this.x, this.y, { sh: 8 }); } }
export class Spikes extends Ent { constructor(f, x, y) { super(f, x, y); this.t = ((Math.round(x / 16) % 4) * 0.5); } get sy() { return -998; } get up() { return this.t % 2.6 > 1.5; } update(dt) { this.t += dt; const p = this.f.pl; if (this.up && Math.abs(p.x - this.x) < 9 && Math.abs(p.y - 4 - (this.y - 6)) < 9 && !p.air) p.hurt(1, this.x, this.y - 2); } draw() { const c = this.f, x = Math.round(this.x - 7 - c.cx), y = Math.round(this.y - 13 - c.cy), g = c.scr.sc, k = this.t % 2.6, h = this.up ? 7 : k > 1.2 ? 2 : 0; g.fillStyle = P.ink[0]; g.fillRect(x, y, 14, 13); g.fillStyle = P.stone[1]; g.fillRect(x + 1, y + 1, 12, 11); for (let i = 0; i < 6; i++) { const X = x + 2 + (i % 3) * 4, Y = y + 5 + (i > 2 ? 5 : 0); g.fillStyle = P.ink[0]; g.fillRect(X, Y, 3, 2); if (h) { g.fillStyle = P.stone[4]; g.fillRect(X, Y - h + 1, 2, h); g.fillStyle = P.stone[5]; g.fillRect(X, Y - h, 1, h); } } } }
export class Prop extends Ent { draw() { this.f.put(this.sp || build(this.b, this.S || 1, this.anim ? Math.floor(this.t * 4) & 3 : 0), this.x, this.y, { sh: this.sh }); if (this.light) this.f.glow(this.x, this.y - (this.lh || 10), this.light, this.lc || '#ffc060', 1); } update(dt) { this.t += dt; this.tick?.(dt); } }

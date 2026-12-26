// Everything that moves: named people, strangers, dogs and cats, birds, cars, trams and the train.
import { person, stranger } from '../art/people.js';
import { critter, tram, mirror } from '../art/land.js';
import { Px, U } from '../art/px.js';
import { carArt, PROPS } from '../art/props.js';
import { finish } from '../art/build.js';
import { T, isCity, areaAt, STREETS } from './map.js';
import { R, hash, clamp, rng } from '../core/util.js';
import { CAST } from '../data/cast.js';
export const DV = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }, OPP = { u: 'd', d: 'u', l: 'r', r: 'l' };
export const face = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd';
const PATH = new Set([T.PAVE, T.BRICK, T.COBBLE, T.QUAY, T.PLAZA, T.DIRT, T.DECK, T.ZEBRA, T.STEPS]);

export class Ent { constructor(f, x, y) { this.f = f; this.x = x; this.y = y; this.t = R() * 9; this.sh = 7; } tick() {} sprite() { return null; } get cam() { return this.f; } }

/** Someone with a name. */
export class Npc extends Ent {
  constructor(f, id, row, x, y) { super(f, x, y); this.id = id; this.c = CAST[id]; this.row = row; this.dir = row[5] || 'd'; this.d0 = this.dir; this.pose = row[6] || ''; this.look = 0; this.named = 1; this.fr = 0; this.wait = 2 + R() * 5; }
  tick(dt) { this.t += dt; if (this.look > 0) { this.look -= dt; if (this.look <= 0) this.dir = this.d0; } else if (!this.pose && !this.f.busy && (this.wait -= dt) < 0) { this.wait = 2 + R() * 6; this.dir = R() < 0.55 ? this.d0 : 'dlr'[R.int(0, 2)]; } }
  turn(p) { this.dir = face(p.x - this.x, p.y - this.y); this.look = 2.5; }
  sprite() { const p = this.pose, bl = (this.t * 0.9 + this.id.length) % 3.7 < 0.12 ? 'b' : this.emo?.k === 'heart' || this.emo?.k === 'note' || this.wv > 0 ? 'h' : this.emo?.k === 'bang' ? 'w' : '', fr = p === 'play' || p === 'fish' ? Math.floor(this.t * (p === 'play' ? 5 : 1.5)) & 3 : 0; return person(this.c.look, this.id === 'plum' ? 'u' : this.dir, fr, this.wv > 0 && !p ? 'wave' : p, bl); }
}
/** A passer-by, walking tile to tile and never into a wall. */
export class Walker extends Ent {
  constructor(f, x, y, seed, kind, o = {}) { super(f, x, y); this.seed = seed; this.kind = kind; this.o = stranger(seed, kind); this.kid = this.o.kid; this.dir = 'dlru'[R.int(0, 3)]; this.sp = (this.kid ? 40 : this.o.old ? 21 : 29) * (0.85 + hash(seed, 2) * 0.4); this.bike = o.bike; if (this.bike) { this.sp = 78; this.o.acc = this.o.acc.filter(a => a !== 'cane'); } this.tx = x >> 4; this.ty = y >> 4; this.off = [(hash(seed, 5) - 0.5) * 7, (hash(seed, 6) - 0.5) * 5]; this.aim(this.tx, this.ty); this.pause = 0; this.fr = 0; this.dog = !this.bike && !this.kid && hash(seed, 8) < 0.12 ? { v: ['brown', 'gold', 'black', 'white'][seed & 3], x: x - 14, y: y + 2, f: 0, fl: 0 } : null; this.walk = 1; this.idle = 3 + R() * 14; }
  aim(tx, ty) { this.gx = tx * 16 + 8 + this.off[0]; this.gy = ty * 16 + 11 + this.off[1]; }
  ok(tx, ty) { const m = this.f.map, k = m.type(tx, ty); if (!PATH.has(k)) return 0; if (!m.clear(tx * 16 + 8 + this.off[0], ty * 16 + 11 + this.off[1], 4)) return 0; return k === T.ZEBRA ? 0.8 : 1; }
  next() {
    const [a, b] = DV[this.dir], opts = []; let tot = 0; for (const d of 'udlr') { const [x, y] = DV[d], w = this.ok(this.tx + x, this.ty + y); if (!w) continue; let k = d === this.dir ? 9 : d === OPP[this.dir] ? 0.04 : 0.55; if (this.home2 && d === 'd') k *= 1; opts.push([d, k * w]); tot += k * w; } if (!opts.length) { this.pause = 1; this.dir = OPP[this.dir]; return; } let q = R() * tot, d = opts[0][0]; for (const o of opts) if ((q -= o[1]) <= 0) { d = o[0]; break; } this.dir = d; this.tx += DV[d][0]; this.ty += DV[d][1]; this.aim(this.tx, this.ty); void a; void b;
  }
  tick(dt) {
    this.t += dt; if (this.look > 0) { this.look -= dt; return; } if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0) this.next(); return; } if ((this.idle -= dt) < 0 && !this.bike) { this.idle = 9 + R() * 20; this.pause = 1 + R() * 2.5; this.dir = R() < 0.6 ? 'd' : this.dir; return; }
    const p = this.f.pl, near = Math.abs(p.x - this.x) < 13 && Math.abs(p.y - this.y) < 8, dx = this.gx - this.x, dy = this.gy - this.y, d = Math.hypot(dx, dy); if (near && !p.sit && (p.x - this.x) * dx + (p.y - this.y) * dy > 0) { this.stuck = (this.stuck || 0) + dt; if (this.stuck < 1.4) return; } else this.stuck = 0; const s = this.sp * dt; if (d <= s) { this.x = this.gx; this.y = this.gy; this.next(); } else { this.x += dx / d * s; this.y += dy / d * s; if (Math.abs(dx) + Math.abs(dy) > 2) this.dir = face(dx, dy); }
    this.fr += dt * this.sp / 5.4; const g = this.dog; if (g) { const [a, b] = DV[this.dir], X = this.x + a * 15 + (a ? 0 : 8), Y = this.y + b * 9 + 1, k = Math.min(1, dt * 4); if (Math.abs(X - g.x) > 0.4) g.fl = X < g.x; g.x += (X - g.x) * k; g.y += (Y - g.y) * k; g.f += dt * 7; }
  }
  turn(p) { this.dir = face(p.x - this.x, p.y - this.y); this.look = 2.2; }
  sprite() { const em = this.emo?.k === 'bang' ? 'w' : this.wv > 0 || this.emo?.k === 'note' || this.emo?.k === 'heart' ? 'h' : (this.t * 0.8 + (this.seed & 7)) % 3.9 < 0.12 ? 'b' : ''; if (this.bike) return person(this.o, this.dir, Math.floor(this.fr) & 3, 'bike', em); const idle = this.pause > 0 || this.look > 0 || this.stuck > 0, dry = this.f.rainA < 0.3; return person(this.o, this.dir, idle ? 0 : Math.floor(this.fr) & 3, this.hopT > 0 ? 'hop' : this.wv > 0 && idle ? 'wave' : !dry && !this.kid && (this.seed & 3) ? 'umb' : '', em); }
}
/** Cats, dogs, birds and everything on a farm. */
export class Beast extends Ent {
  constructor(f, x, y, k, v = '', o = {}) { super(f, x, y); this.k = k; this.v = v; Object.assign(this, o); this.hx = x; this.hy = y; this.fl = R() < 0.5 ? 1 : 0; this.wait = R() * 4; this.mode = 'sit'; this.sh = { cow: 13, sheep: 9, dog: 6, fox: 7, owl: 4 }[k] || 4; this.r = o.r ?? 26; this.z = 0; this.beast = 1; }
  roam(dt, sp) { if (this.mode === 'go') { const dx = this.gx - this.x, dy = this.gy - this.y, d = Math.hypot(dx, dy); if (d < 2 || (this.lim -= dt) < 0) { this.mode = 'sit'; this.wait = 1.5 + R() * 5; return; } const X = this.x + dx / d * sp * dt, Y = this.y + dy / d * sp * dt; if (this.fly || this.swim || this.f.map.clear(X, Y, 3)) { this.x = X; this.y = Y; this.fl = dx < 0 ? 1 : 0; } else { this.mode = 'sit'; this.wait = 0.5; } } else if ((this.wait -= dt) < 0) { const a = R() * 6.283, d = this.r * Math.sqrt(R()); this.gx = this.hx + Math.cos(a) * d; this.gy = this.hy + Math.sin(a) * d * 0.7; if (this.swim && !this.wetAt(this.gx, this.gy)) { this.wait = 0.2; return; } this.mode = 'go'; this.lim = 6; } }
  wetAt(x, y) { const k = this.f.map.type(x >> 4, y >> 4); return k === T.WATER || k === T.SEA; }
  tick(dt) {
    this.t += dt; const f = this.f, p = f.pl, pd = Math.hypot(p.x - this.x, (p.y - this.y) * 1.3), k = this.k; if (this.happy > 0) this.happy -= dt;
    if (this.catch) { if (this.caught) { return; } if (pd < 46) { const dx = this.x - p.x, dy = this.y - p.y, d = Math.hypot(dx, dy) || 1, X = this.x + dx / d * 58 * dt + Math.sin(this.t * 9) * 0.6, Y = this.y + dy / d * 50 * dt; if (f.map.clear(X, Y, 3)) { this.x = X; this.y = Y; } else if (f.map.clear(this.x + (dy > 0 ? 40 : -40) * dt, this.y, 3)) this.x += (dy > 0 ? 40 : -40) * dt; this.fl = dx < 0 ? 1 : 0; this.mode = 'go'; this.gx = this.x; this.gy = this.y; this.run = 1; return; } this.run = 0; }
    if (k === 'pigeon' || k === 'gull') { if (this.air) { this.air += dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += 46 * dt; if (this.air > 2.6) this.dead = 1; return; } if (pd < 30 && (Math.abs(p.vx || 0) + Math.abs(p.vy || 0) > 20)) { this.air = 0.01; this.vx = (this.x - p.x > 0 ? 1 : -1) * (50 + R() * 40); this.vy = -30 - R() * 30; this.fl = this.vx < 0 ? 1 : 0; f.sfxNear('flap', this); return; } return this.roam(dt, 14); }
    if (k === 'rabbit' || k === 'fox') { if (pd < (k === 'fox' ? 34 : 48) && !this.bolt) { this.bolt = 1; this.vx = this.x > p.x ? 110 : -110; this.vy = this.y > p.y ? 40 : -40; } if (this.bolt) { this.x += this.vx * dt; this.y += this.vy * dt; this.fl = this.vx < 0 ? 1 : 0; this.mode = 'go'; if ((this.bolt += dt) > 3.4) this.dead = 1; return; } return this.roam(dt, k === 'fox' ? 26 : 40); }
    if (k === 'cat') { if (this.name && pd < 40 && this.mode === 'sit') { this.wait = Math.max(this.wait, 1); this.fl = p.x < this.x ? 1 : 0; return; } return this.roam(dt, 24); } if (k === 'owl' || k === 'frog' && pd > 40) return; if (k === 'frog') return this.roam(dt, 34); this.roam(dt, { cow: 7, sheep: 9, duck: 12, hen: 16, dog: 30 }[k] || 14);
  }
  sprite() { const k = this.k, go = this.mode === 'go' || this.run || this.bolt, n = Math.floor(this.t * (this.run || this.bolt ? 14 : 7)); if (k === 'cat') return go ? critter('cat', n & 1, this.v, this.fl) : critter(this.loaf ? 'catloaf' : 'catsit', 0, this.v, this.fl); if (this.air) return critter(k, k === 'gull' ? 1 + (n & 1) : 2 + (n & 1), this.v, this.fl); if (k === 'pigeon') return critter(k, go ? n & 1 : (Math.floor(this.t * 2.2) + (this.x & 3)) % 5 === 0 ? 1 : 0, this.v, this.fl); if (k === 'gull') return critter(k, 0, this.v, this.fl); return critter(k, go ? n : 0, this.v, this.fl); }
}
const cars = new Map(), carS = (c, van, v) => { const k = c + van + v; let s = cars.get(k); if (!s) { const d = PROPS[van ? 'van' : 'car'], q = new Px(d.w, d.h), n = new Px(d.w, d.h); carArt(q, n, c, van, v); s = finish(q, n); s.ox = d.w >> 1; s.oy = d.h - 1; cars.set(k, s); } return s; };
/** A car keeping to its lane and stopping for people. */
export class Car extends Ent {
  constructor(f, street, dir, x, seed) { super(f, x, (street + (dir > 0 ? 3 : 2)) * 16 + 14); this.street = street; this.d = dir; this.sp = 0; this.max = 52 + (seed % 5) * 8; this.col = ['ember', 'teal', 'gold', 'tide', 'cream', 'rose', 'moss', 'slate'][seed % 8]; this.van = seed % 4 === 0; this.w = 27; this.top = this.van ? 28 : 19; this.car = 1; this.sh = 24; }
  tick(dt) { this.t += dt; const f = this.f, front = this.x + this.d * this.w; let stop = false; if (f.pl.on?.e === this) stop = false; const near = (x, y) => (x - front) * this.d > -8 && (x - front) * this.d < 26 && y > this.y - 16 && y < this.y + 8; if (near(f.pl.x, f.pl.y) && f.pl.z < 12) { stop = true; this.beep = (this.beep || 0) + dt; if (this.beep > 2.6) { this.beep = 0; f.sfxNear('horn', this); } } else for (const e of f.ents) if (e !== this && (e.walk || e.car && e.d === this.d && e.street === this.street) && near(e.car ? e.x - e.d * e.w : e.x, e.y)) { stop = true; break; } this.sp += clamp((stop ? 0 : this.max) - this.sp, -160 * dt, 60 * dt); this.x += this.sp * this.d * dt; const lo = this.street === 86 ? 82 * 16 : 23.5 * 16, hi = 141 * 16; if (this.d > 0 && this.x > hi || this.d < 0 && this.x < lo) { this.d = -this.d; this.y = (this.street + (this.d > 0 ? 3 : 2)) * 16 + 14; } }
  sprite() { const s = carS(this.col, this.van ? 1 : 0, 0); return this.d > 0 ? s : mirror(s); }
}
/** Trams run to the clock, seen or not: where one is depends only on the time. */
export const TRAMS = [{ no: '4', y: 72, col: 'teal', ph: 0 }, { no: '4', y: 72, col: 'teal', ph: 0.5 }, { no: '7', y: 117, col: 'ember', ph: 0.25 }, { no: '7', y: 117, col: 'ember', ph: 0.75 }];
const X0 = 26 * 16, X1 = 139 * 16, STOPS = [27, 56, 86, 116].map(a => (a + 5) * 16), VT = 66, DW = 7, LEG = (X1 - X0) / VT + STOPS.length * DW + 5;
export function tramAt(q, tm) { let t = ((tm / (LEG * 2) + q.ph) % 1) * LEG * 2; const back = t >= LEG; if (back) t -= LEG; let x = 0, at = 0; const L = X1 - X0, st = (back ? STOPS.map(s => X1 - s).reverse() : STOPS.map(s => s - X0)); for (const s of st) { const need = (s - x) / VT; if (t < need) { x += t * VT; t = -1; break; } t -= need; x = s; if (t < DW) { at = 1; t = -1; break; } t -= DW; } if (t >= 0) x = Math.min(L, x + t * VT); return { x: back ? X1 - x : X0 + x, d: back ? -1 : 1, at, y: (q.y + (back ? 2 : 3)) * 16 + 15 }; }
export class Tram extends Ent { constructor(f, q) { super(f, 0, 0); this.q = q; this.w = 62; this.top = 46; this.car = 1; this.tram = 1; this.street = q.y; this.sh = 60; this.place(); } place() { const a = tramAt(this.q, this.f.tt); this.at = a.at; this.d = a.d; this.x = a.x; this.y = a.y; } tick(dt) { const a0 = this.at; this.t += dt; this.place(); if (this.at && !a0) this.f.sfxNear('tram', this); } sprite() { const s = tram(this.q.col, this.q.no, this.at ? 1 : 0); return this.d > 0 ? s : mirror(s); } }
/** The express, straight across the top of town. */
export class Train extends Ent { constructor(f, d) { super(f, d > 0 ? f.cx - 300 : f.cx + f.w + 300, 59 * 16 + 14); this.d = d; this.train = 1; this.sh = 0; this.w = 300; } tick(dt) { this.t += dt; this.x += this.d * 170 * dt; if (Math.abs(this.x - this.f.pl.x) > 1500) this.dead = 1; if (this.d > 0 ? this.x > this.f.map.pw + 700 : this.x < -700) this.dead = 1; } }
void STREETS; void isCity; void areaAt; void rng; void U;

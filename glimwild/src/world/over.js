// The overworld as a playable map: collisions, scenery that can be cut or cleared, and where everything lives.
import { generate, POI, nearest } from './gen.js';
import { T, O, SOLID, REGIONS } from './tiles.js';
import { paintChunk, paintJob, CS } from './paint.js';
import { prop } from '../art/props.js';
import { grass } from '../art/build.js';
import { rng, hash } from '../core/util.js';

const TREES = ['oak', 'oak2', 'birch', 'maple', 'blossom', 'swampo', 'pine', 'snowpine', 'palm', 'dead', 'dusk', 'shroom', 'crystal'];
const OBJ = { [O.BUSH]: 'bush', [O.ROCK]: 'rock', [O.CRACK]: 'crack', [O.BRAMBLE]: 'bramble', [O.BERRY]: 'berry', [O.STUMP]: 'stump', [O.FENCE]: 'fence', [O.LAMP]: 'lamp', [O.POT]: 'pot', [O.CRATE]: 'crate', [O.BARREL]: 'barrel', [O.GRAVE]: 'grave', [O.CACTUS]: 'cactus' };
const LOW = new Set([O.BUSH, O.ROCK, O.BERRY, O.STUMP, O.FENCE, O.POT, O.CRATE, O.BARREL, O.GRAVE, O.BRAMBLE]);
const GRASS = ['leaf', 'leaf', 'moss', 'sand', 'leaf', 'frost', 'moss', 'violet'];
export const CUT = new Set([O.TALL, O.BUSH, O.BERRY, O.POT, O.CRATE, O.BARREL]);

export class Over {
  constructor() { this.w = generate(714); this.W = this.w.W; this.H = this.w.H; this.chunks = new Map(); this.jobs = new Map(); this.ice = new Map(); this.cool = new Map(); this.gone = new Map(); this.id = 'over'; this.things = populate(this.w); }
  get pw() { return this.W * 16; } get ph() { return this.H * 16; }
  region(x, y) { const tx = Math.floor(x / 16), ty = Math.floor(y / 16); return this.w.inb(tx, ty) ? REGIONS[this.w.reg[this.w.id(tx, ty)]] : 'coast'; }
  obj(tx, ty) { return this.w.inb(tx, ty) ? this.w.o[this.w.id(tx, ty)] : 0; }
  wetAt(tx, ty) { if (!this.w.inb(tx, ty)) return true; const i = this.w.id(tx, ty); return this.w.t[i] <= T.WATER && !this.ice.has(i); }
  lv(tx, ty) { return this.w.inb(tx, ty) ? this.w.h[this.w.id(tx, ty)] : 0; }
  sealed(tx, ty) { return this.shut && ty < POI.gate.y - 2 && this.w.inb(tx, ty) && this.w.reg[this.w.id(tx, ty)] === 7; }
  hits(a, x, y) {
    const w = this.w, x0 = x - a.bw / 2, x1 = x + a.bw / 2 - 0.01, y0 = y - a.bh, y1 = y - 0.01, cx = Math.floor(a.x / 16), cy = Math.floor((a.y - 3) / 16), ci = w.inb(cx, cy) ? w.id(cx, cy) : 0, L = w.h[ci], st = w.o[ci] === O.STAIRS;
    for (let ty = Math.floor(y0 / 16); ty <= Math.floor(y1 / 16); ty++) for (let tx = Math.floor(x0 / 16); tx <= Math.floor(x1 / 16); tx++) {
      if (tx < 1 || ty < 1 || tx >= this.W - 1 || ty >= this.H - 1) return true; if (this.shut && this.sealed(tx, ty)) return true; const i = w.id(tx, ty), o = w.o[i], r = SOLID[o]; if (r && !(a.fly && LOW.has(o)) && !(a.air && LOW.has(o)) && x1 > tx * 16 + r[0] && x0 < tx * 16 + r[2] && y1 > ty * 16 + r[1] && y0 < ty * 16 + r[3]) return true;
      if (a.fly) continue; const wet = w.t[i] <= T.WATER && !this.ice.has(i); if (!a.air) { if (wet !== !!a.ride) return true; } if (o !== O.STAIRS && w.face(tx, ty) && !a.air) return true; if (w.h[i] !== L && o !== O.STAIRS && !st && !a.air) return true; if (a.air && w.h[i] > L) return true;
    } return false;
  }
  under(a) { return this.wetAt(Math.floor(a.x / 16), Math.floor((a.y - 3) / 16)) ? '~' : '.'; }
  freeze(tx, ty, t) { if (!this.w.inb(tx, ty)) return false; const i = this.w.id(tx, ty); if (this.w.t[i] > T.WATER) return false; this.ice.set(i, t); return true; }
  /** Remove an object; it grows back unless it was cleared for good. */
  clear(tx, ty, forever) { const i = this.w.id(tx, ty), o = this.w.o[i]; if (!forever) this.gone.set(i, [o, 90]); this.w.o[i] = 0; return o; }
  update(dt, px, py) { for (const [k, t] of this.ice) if (t - dt <= 0) this.ice.delete(k); else this.ice.set(k, t - dt); for (const [i, g] of this.gone) { g[1] -= dt; if (g[1] <= 0 && Math.hypot(i % this.W * 16 - px, (i / this.W | 0) * 16 - py) > 300) { this.w.o[i] = g[0]; this.gone.delete(i); } } }
  chunk(i, j) { const k = i + ',' + j; let c = this.chunks.get(k); if (c) { c.use = this.tick; return c; } const q = this.jobs.get(k); if (q) { let r = q.next(); while (!r.done) r = q.next(); c = r.value; this.jobs.delete(k); } else c = paintChunk(this.w, i, j); c.use = this.tick; this.chunks.set(k, c); return c; }
  ground(scr, cx, cy) {
    this.tick = (this.tick || 0) + 1; const i0 = Math.floor(cx / CS), i1 = Math.floor((cx + scr.w - 1) / CS), j0 = Math.floor(cy / CS), j1 = Math.floor((cy + scr.h - 1) / CS); let wet = false; const v = [];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = this.chunk(i, j); scr.sc.drawImage(c.c, i * CS - cx, j * CS - cy); if (c.m) { wet = true; v.push([c.m, i * CS - cx, j * CS - cy]); } }
    if (wet) { scr.water(); for (const [m, x, y] of v) scr.mk.drawImage(m, x, y); }
    // get the next ring ready a little at a time
    const t0 = performance.now(); outer: for (let j = j0 - 1; j <= j1 + 1; j++) for (let i = i0 - 1; i <= i1 + 1; i++) { const k = i + ',' + j; if (this.chunks.has(k)) continue; let q = this.jobs.get(k); if (!q) this.jobs.set(k, q = paintJob(this.w, i, j)); for (;;) { const r = q.next(); if (r.done) { r.value.use = this.tick; this.chunks.set(k, r.value); this.jobs.delete(k); break; } if (performance.now() - t0 > 2.2) break outer; } if (performance.now() - t0 > 2.2) break; }
    if (this.chunks.size > 130) { const old = [...this.chunks].sort((a, b) => a[1].use - b[1].use).slice(0, 40); for (const [k] of old) this.chunks.delete(k); } if (this.jobs.size > 40) this.jobs.clear();
  }
  /** Adds scenery in view to the draw list. */
  scenery(f, cx, cy, vw, vh, t) {
    const w = this.w, x0 = Math.max(0, (cx >> 4) - 3), x1 = Math.min(this.W - 1, (cx + vw >> 4) + 3), y0 = Math.max(0, (cy >> 4) - 1), y1 = Math.min(this.H - 1, (cy + vh >> 4) + 5);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * this.W + x, o = w.o[i]; if (!o || o === O.FLOWER || o === O.STAIRS || o === O.SOLID) continue; if (o === O.TALL) { const near = f.rustle(x * 16 + 8, y * 16 + 14), fr = near ? 1 + Math.round(Math.sin(t * 14 + x) * 1) : 1 + Math.round(Math.sin(t * 1.7 + x * 0.6 + y * 0.35) * 0.8); f.put(grass(GRASS[w.reg[i]], (x * 7 + y * 3) & 3, fr), x * 16 + 8, y * 16 + 16, { sy: y * 16 + 13, nr: 1 }); continue; }
      if (o === O.TREE) { const s = prop(TREES[w.v[i]]); f.put(s, x * 16 + 8, y * 16 + 14, { tree: 1, sh: 11 }); if (w.v[i] === 12) f.glow(x * 16 + 8, y * 16 - 4, 34, '#7ed2f6', 0.6); } else { const reg = w.reg[i]; let id = OBJ[o]; if (!id) continue; if (o === O.BUSH) id = reg === 5 ? 'bushs' : reg === 7 ? 'bushd' : 'bush'; else if (o === O.ROCK) id = reg === 3 ? 'rockd' : reg === 7 ? 'rockn' : 'rock'; f.put(prop(id), x * 16 + 8, y * 16 + 14, { sh: o === O.LAMP ? 5 : 8 }); if (o === O.LAMP) f.glow(x * 16 + 8, y * 16 - 18, 74, '#ffc060', 1); } }
    if (this.ice.size) { for (const [i, tt] of this.ice) { const x = i % this.W, y = i / this.W | 0; f.iceTile(x * 16, y * 16, tt); } }
  }
}
/** Waylamps, chests, motes, signs: all from one seed so every game has the same map. */
function populate(w) {
  const r = rng(99), L = { lamps: [], chests: [], motes: [], signs: [], foot: null }, used = new Set(), free = (i, x, y) => w.foot[i] && !w.o[i] && !w.face(x, y) && !used.has(i), take = p => { if (!p) return p; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) used.add(w.id(p[0] + k, p[1] + j)); return p; };
  const at = (x, y, rad = 9, ok = free) => take(nearest(w, x, y, ok, rad)); const off = { wick: [3, 2], tide: [2, 2], dust: [2, -2], pine: [1, -1], oak: [3, 2], kiln: [-3, 2], bell: [3, 2], organ: [3, 2], spire: [3, 3], roost: [-3, 2], grave: [6, 1], lake: [-7, 8], gate: [-3, 6], light: [2, 2], camp: [3, 2], falls: [2, 1] };
  const land = (i, x, y) => !w.wet(i) && !w.o[i] && !w.face(x, y) && !used.has(i); for (const k in POI) { const p = POI[k], [dx, dy] = off[k], q = at(p.x + dx, p.y + dy, 9, k === 'bell' || k === 'light' || k === 'lake' ? (i, x, y) => land(i, x, y) && (k !== 'lake' || w.foot[i]) : (i, x, y) => free(i, x, y) && !w.road[i]); if (q) L.lamps.push({ id: k, name: p.name, x: q[0], y: q[1] }); }
  const loot = ['paper3', 'berry3', 'gold50', 'glass2', 'pie1', 'gold90', 'tonic2', 'mint2', 'wick1', 'gold70', 'glass1', 'honey1', 'soup2', 'gold120'];
  // sealed plateaus hold the good things
  w.sealed.forEach((cells, n) => { if (!cells.length) return; const c = cells[Math.floor(cells.length / 2)], x = c % w.W, y = c / w.W | 0; if (L.chests.some(k => Math.hypot(k.x - x, k.y - y) < 6)) return; take([x, y]); L.chests.push({ id: 's' + n, x, y, loot: n % 4 === 1 ? 'heart' : n % 2 ? 'star1' : 'gold200', big: 1 }); });
  const isl = [[226, 118, 'heart'], [228, 146, 'star1'], [12, 140, 'heart']]; for (const [x, y, l] of isl) { const p = nearest(w, x, y, land, 5); if (p) { take(p); L.chests.push({ id: 'i' + x, x: p[0], y: p[1], loot: l, big: 1 }); } }
  for (let a = 0, n = 0; a < 4000 && n < 40; a++) { const x = r.int(8, w.W - 9), y = r.int(8, w.H - 9), i = w.id(x, y); if (!free(i, x, y) || w.road[i]) continue; if (L.chests.some(c => Math.hypot(c.x - x, c.y - y) < 17)) continue; let near = 9; for (let q = -5; q <= 5; q++) for (let k = -5; k <= 5; k++) if (w.inb(x + k, y + q) && w.road[w.id(x + k, y + q)]) near = Math.min(near, Math.hypot(k, q)); if (near < 5) continue; take([x, y]); L.chests.push({ id: 'c' + n, x, y, loot: loot[n % loot.length] }); n++; }
  // 24 motes: tucked behind trees and up on ledges
  for (let a = 0; a < 9000 && L.motes.length < 24; a++) { const x = r.int(8, w.W - 9), y = r.int(8, w.H - 9), i = w.id(x, y); if (!free(i, x, y) || w.road[i]) continue; if (L.motes.some(c => Math.hypot(c.x - x, c.y - y) < 26) || L.chests.some(c => Math.hypot(c.x - x, c.y - y) < 7)) continue; if (w.o[w.id(x, y + 1)] !== O.TREE && a < 7000) continue; take([x, y]); L.motes.push({ id: L.motes.length, x, y }); }
  const sg = [['wick', -6, 4, 'WICKHOLLOW\nLamps lit nightly. Mind the geese.'], ['wick', 11, 9, 'East: Tidewick and the Amber Dunes.\nWest: Whisperwood.'], ['camp', -4, 3, 'West: the Hollow Oak.\nLeaf Glims nap in the deep wood.'], ['tide', -8, 2, 'TIDEWICK\nThe Drowned Bell lies across the water. Bring a friend who swims.'], ['dust', -7, 1, 'DUSTHOLLOW\nThe Sunken Kiln: south-east, past the oasis.'], ['pine', -6, 2, 'PINEFROST\nThe Frost Organ: north-west. Wear socks.'], ['falls', -2, 2, 'North: Storm Roost.\nDo not fly kites.'], ['gate', 3, 6, 'The Hush begins here.\nIt used to begin further north.'], ['grave', 6, -2, 'LULLABY GRAVES\nPlease hum.'], ['lake', -10, 11, 'HEARTHMERE LAKE\nNorth: Pinefrost and the Hush. South: Wickhollow.']];
  for (const [k, dx, dy, s] of sg) { const p = at(POI[k].x + dx, POI[k].y + dy, 8, (i, x, y) => free(i, x, y) && !w.road[i]); if (p) L.signs.push({ x: p[0], y: p[1], text: s }); }
  L.free = free; L.take = take; return L;
}

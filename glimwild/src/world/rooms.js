// Indoor maps: temple rooms and houses. Same contract as the overworld map, much smaller.
import { P, U32 } from '../art/pal.js';
import { Px, prop } from '../art/props.js';
import { hash, vnoise, bayer, clamp } from '../core/util.js';
import { canvas } from '../art/shape.js';

export const THEME = {
  oak: { wall: 'umber', cap: 'umber', floor: 'tan', trim: 'leaf', deep: 'umber', amb: [0.62, 0.66, 0.6], k: 'bark', stone: 'umber' }, kiln: { wall: 'ember', cap: 'umber', floor: 'earth', trim: 'gold', deep: 'umber', amb: [0.7, 0.52, 0.48], k: 'brick', stone: 'stone' },
  bell: { wall: 'teal', cap: 'tide', floor: 'stone', trim: 'gold', deep: 'tide', amb: [0.5, 0.66, 0.78], k: 'block', stone: 'teal' }, organ: { wall: 'frost', cap: 'tide', floor: 'frost', trim: 'gold', deep: 'tide', amb: [0.66, 0.74, 0.9], k: 'pipe', stone: 'frost' },
  spire: { wall: 'violet', cap: 'shade', floor: 'shade', trim: 'gold', deep: 'shade', amb: [0.46, 0.4, 0.62], k: 'block', stone: 'shade' }, house: { wall: 'cream', cap: 'umber', floor: 'tan', trim: 'umber', deep: 'umber', amb: [1, 1, 1], k: 'plaster', stone: 'umber' },
};
const TOP = 14; // extra wall drawn above the first row
export const DIRS = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };

/** Furniture drawn straight into the room. Returns true when the tile blocks. */
const SOLIDS = new Set('#xskumhvyjfgblz'.split(''));
export class Room {
  /** def: {m rows, theme}, doors: {n:'open'|...} */
  constructor(def, doors = {}, id = '') {
    this.def = def; this.id = id; this.m = def.m; this.W = def.m[0].length; this.H = def.m.length; this.doors = doors; this.th = THEME[def.theme] || THEME.oak; this.room = true; this.ice = new Map(); this.cool = new Map(); this.fill = new Set(); this.ground = null;
    for (const r of def.m) if (r.length !== this.W) throw new Error('room ' + id + ' row width ' + r); this.cx = this.W >> 1; this.cy = this.H >> 1;
  }
  ch(x, y) { return y < 0 || x < 0 || y >= this.H || x >= this.W ? (this.gapAt(x, y) ? '.' : '#') : this.gapAt(x, y) ? '.' : this.m[y][x]; }
  gapAt(x, y) { const d = this.doors; return (x === this.cx && (y <= 0 && d.n && d.n !== 'none' || y >= this.H - 1 && d.s && d.s !== 'none')) || (y === this.cy && (x <= 0 && d.w && d.w !== 'none' || x >= this.W - 1 && d.e && d.e !== 'none')); }
  key(x, y) { return y * this.W + x; }
  kind(x, y) { const c = this.ch(x, y), k = this.key(x, y); if (this.fill.has(k) || this.ice.has(k) || this.cool.has(k)) return '.'; return c === '_' || c === '~' || c === 'L' || c === 'i' || c === '^' ? c : SOLIDS.has(c) ? '#' : '.'; }
  /** Does a body with its feet at x,y bump into anything fixed? */
  hits(a, x, y) {
    const x0 = x - a.bw / 2, x1 = x + a.bw / 2 - 0.01, y0 = y - a.bh, y1 = y - 0.01;
    for (let ty = Math.floor(y0 / 16); ty <= Math.floor(y1 / 16); ty++) for (let tx = Math.floor(x0 / 16); tx <= Math.floor(x1 / 16); tx++) { const k = this.kind(tx, ty); if (k === '#') { if (a.ghost && tx > 0 && ty > 0 && tx < this.W - 1 && ty < this.H - 1) continue; if (ty === 0 && y0 >= 10 && !this.gapAt(tx, ty)) continue; return true; } if (a.fly || a.air) continue; if (k === '~') { if (!a.ride) return true; } else if (a.ride) return true; else if ((k === '_' || k === 'L') && !a.brave) return true; if (k === '^' && a.foe) return true; } return false;
  }
  under(a) { return this.kind(Math.floor(a.x / 16), Math.floor((a.y - 3) / 16)); }
  wetAt(tx, ty) { return this.kind(tx, ty) === '~'; }
  freeze(tx, ty, t) { const c = this.ch(tx, ty); if (c === '~') { this.ice.set(this.key(tx, ty), t); return true; } if (c === 'L') { this.cool.set(this.key(tx, ty), t); return true; } return false; }
  update(dt) { for (const m of [this.ice, this.cool]) for (const [k, t] of m) { if (t - dt <= 0) m.delete(k); else m.set(k, t - dt); } }
  get pw() { return this.W * 16; } get ph() { return this.H * 16; }

  paint() {
    const w = this.W * 16, h = this.H * 16, T = this.th, q = new Px(w, h + TOP), mk = new Uint32Array(w * (h + TOP)), sd = [...(this.id || 'h')].reduce((a, c) => a + c.charCodeAt(0), 0), U = (r, l) => U32[r][clamp(l, 0, 5)], house = T.k === 'plaster', wall = house ? (this.def.wall || 'cream') : T.wall; let wet = false;
    const isW = (x, y) => this.ch(x, y) === '#';
    for (let y = -TOP; y < h; y++) for (let x = 0; x < w; x++) {
      const tx = x >> 4, ty = Math.floor(y / 16), c = this.ch(tx, Math.max(0, ty)), ux = x & 15, uy = ((y % 16) + 16) % 16; let v;
      const Y = y + TOP;
      if (c === '#') {
        const face = ty === 0 && !isW(tx, 1) && tx > 0 && tx < this.W - 1 || ty > 0 && !isW(tx, ty + 1) && ty < this.H - 1;
        if (face || (ty < 0 && y >= -6 && tx > 0 && tx < this.W - 1)) {
          const fy = ty < 0 ? y + 6 : uy + 6; // 0..21 down the face
          if (house) { v = fy > 17 ? U('umber', fy === 18 ? 4 : 2) : fy < 2 ? U('umber', 1) : wall === 'cream' ? U('cream', x % 12 === 0 ? 3 : 4) : U(wall, (x >> 2) % 3 === 0 ? 3 : 4); }
          else if (T.k === 'bark') { const n = vnoise(x / 3, y / 13, sd); v = U('umber', fy < 2 ? 0 : fy > 19 ? 0 : 1 + Math.floor(n * 3.2) - (fy < 5 ? 1 : 0)); if (hash(tx, 3, sd) > 0.72 && Math.hypot(ux - 8, fy - 14) < 3) v = U('teal', 4 - (fy > 14 ? 1 : 0)); }
          else if (T.k === 'pipe') { const p = x % 8, l = p === 0 ? 0 : p < 3 ? 4 : p < 6 ? 3 : 2; v = U('frost', fy < 2 ? 1 : fy > 18 ? l - 2 : l - (hash(x >> 3, 1, sd) > 0.6 ? 1 : 0)); if (p > 1 && p < 6 && fy > 12 && fy < 16 && hash(x >> 3, 2, sd) > 0.4) v = U('tide', 0); }
          else { const bh = T.k === 'brick' ? 5 : 7, bw = T.k === 'brick' ? 10 : 14, r = Math.floor(fy / bh), xx = x + (r & 1) * (bw >> 1), e = fy % bh === 0 || xx % bw === 0, b = hash(xx / bw | 0, r + ty * 5, sd); v = U(wall, fy < 1 ? 0 : e ? 0 : (b > 0.7 ? 3 : b < 0.24 ? 1 : 2) + (fy % bh === 1 ? 1 : 0) - (fy > 17 ? 1 : 0)); }
          if (!house && (fy === 20 || fy === 21)) v = U('ink', 0);
        } else {
          // the top of the wall: dark, with a lit rim where it meets the room
          let rim = 9; for (let d = 1; d <= 4; d++) { if (!isW((x + d) >> 4, Math.max(0, ty)) || !isW((x - d) >> 4, Math.max(0, ty)) || !isW(tx, Math.max(0, Math.floor((y - d) / 16)))) { rim = d; break; } } if (ty < 0 && y >= -10) rim = -6 - y; if (ty === 0 && rim > 4) rim = 9;
          v = rim <= 1 ? U(T.cap, 0) : rim === 2 ? U(T.cap, 4) : rim <= 4 ? U(T.cap, 3) : U(T.cap, (x + y * 3) % 23 === 0 || hash(x >> 2, y >> 2, sd) > 0.93 ? 1 : 0);
          if (rim > 4 && !house && T.k !== 'bark' && ((x >> 3) + (y >> 3)) % 5 === 0) v = U(T.cap, 1);
        }
      } else if (c === '_') { const above = this.ch(tx, ty - 1) !== '_'; v = above && uy < 7 ? U(T.deep, uy === 0 ? 4 : uy < 3 ? 2 : 1) : U('ink', 0); if (!(above && uy < 7) && hash(x, y, 3) > 0.996) v = U('ink', 2); const lf = this.ch(tx - 1, ty) !== '_' && ux < 2, rt = this.ch(tx + 1, ty) !== '_' && ux > 13; if (lf || rt) v = U(T.deep, 0); }
      else if (c === 'L') { v = U('ember', 3); wet = true; const top = this.ch(tx, ty - 1) !== 'L' && uy < 4; if (top) v = U('ink', uy === 3 ? 0 : 1); }
      else if (c === '~') { const top = this.ch(tx, ty - 1) !== '~' && uy < 4; if (top) v = U(T.stone, uy === 0 ? 3 : 1); else { v = U('tide', vnoise(x / 9, y / 7, sd) > 0.6 ? 2 : 1); wet = true; let e = 1; for (let d = 1; d < 9; d++) if (this.ch((x + d) >> 4, ty) !== '~' || this.ch((x - d) >> 4, ty) !== '~' || this.ch(tx, (y + d) >> 4) !== '~' || this.ch(tx, Math.floor((y - d - 3) / 16)) !== '~') { e = d / 9; break; } mk[Y * w + x] = (255 << 24 | Math.round(e * 255) << 8 | 255) >>> 0; } }
      else if (c === 'i') { let l = 4; const s = (x + y * 2 + (hash(tx, ty, 2) * 9 | 0)) % 31; if (s < 2 || s === 5) l = 5; else if (vnoise(x / 11, y / 8, sd) > 0.62) l = 3; const ed = (ux === 0 && this.ch(tx - 1, ty) !== 'i') || (uy === 0 && this.ch(tx, ty - 1) !== 'i') || (ux === 15 && this.ch(tx + 1, ty) !== 'i') || (uy === 15 && this.ch(tx, ty + 1) !== 'i'); v = ed ? U('tide', 3) : U('frost', l); }
      else v = this.floorPix(x, y, tx, ty, c, T, sd, house);
      // shade where floor meets the north wall
      if (c !== '#' && c !== '_' && c !== '~' && c !== 'L' && isW(tx, ty - 1) && uy < 3 && !house) v = uy < 2 ? U(T.floor, 1) : v;
      q.set(x, Y, v);
    }
    const F = furnish(this, q); this.furn = F; const cv = q.canvas(); let m = null; if (wet) { m = canvas(w, h + TOP); const g = m.getContext('2d'), im = g.createImageData(w, h + TOP); new Uint32Array(im.data.buffer).set(mk); g.putImageData(im, 0, 0); }
    this.ground = { c: cv, m }; return this.ground;
  }
  floorPix(x, y, tx, ty, c, T, sd, house) {
    const ux = x & 15, uy = y & 15, U = (r, l) => U32[r][clamp(l, 0, 5)], H = hash(tx, ty, sd);
    if (house) { if (c === 'r') { const L = this.ch(tx - 1, ty) !== 'r' && ux < 3, R = this.ch(tx + 1, ty) !== 'r' && ux > 12, N = this.ch(tx, ty - 1) !== 'r' && uy < 3, S = this.ch(tx, ty + 1) !== 'r' && uy > 12, ed = L || R || N || S, rc = this.def.wall && this.def.wall !== 'cream' ? this.def.wall : 'ember'; if (ed) return U('gold', (x + y) % 4 < 2 ? 3 : 4); const d = Math.abs(ux - 8) + Math.abs(uy - 8); return U(rc, d < 3 ? 4 : d === 6 ? 3 : 2); } const pl = Math.floor(y / 5), px = x + hash(pl, 1, sd) * 40 | 0; return U('tan', y % 5 === 0 ? 1 : px % 34 === 0 ? 1 : hash(px / 34 | 0, pl, 4) > 0.6 ? 3 : vnoise(x / 9, y / 1.5, 3) > 0.7 ? 2 : 3); }
    if (c === ',') { const ed = this.ch(tx - 1, ty) !== ',' && ux < 2 || this.ch(tx + 1, ty) !== ',' && ux > 13; if (ed) return U(T.trim, ux === 0 || ux === 15 ? 1 : 3); const d = Math.abs(ux - 7.5) + Math.abs(uy - 7.5), ca = { oak: 'leaf', kiln: 'ember', bell: 'tide', organ: 'violet', spire: 'rose' }[this.def.theme] || 'ember'; return U(ca, d < 4 ? 3 : d > 7 && d < 8.6 ? 3 : 2 - (bayer(x, y) > 0.8 ? 1 : 0)); }
    if (T.k === 'bark') { const d = Math.hypot(x - this.W * 8, (y - this.H * 8) * 1.3) + vnoise(x / 14, y / 14, sd) * 9, r = Math.floor(d) % 9; return U('tan', r === 0 ? 1 : r === 1 || r === 5 ? 2 : 3); }
    const e = ux === 0 || uy === 0, hi = ux === 1 || uy === 1; if (T.k === 'pipe') return U('frost', e ? 1 : hi ? 3 : 2 + ((tx + ty) & 1 ? 0 : 0) + (H > 0.7 ? 1 : 0) - (vnoise(x / 7, y / 7, 5) > 0.75 ? 1 : 0));
    if (T.k === 'brick') { const cr = hash(tx, ty, sd + 2) > 0.8 && Math.abs(ux - 8 - Math.round(Math.sin(uy) * 2)) < 1; return cr ? U('ember', 3) : U('earth', e ? 0 : hi ? 3 : 2 - (H > 0.75 ? 1 : 0)); }
    if (this.def.theme === 'spire') return U((tx + ty) & 1 ? 'shade' : 'violet', e ? 0 : (tx + ty) & 1 ? (hi ? 3 : 2) : hi ? 2 : 1);
    return U(T.floor, e ? 1 : hi ? 4 : 3 - (H > 0.72 ? 1 : 0) - (vnoise(x / 8, y / 8, 5) > 0.76 ? 1 : 0));
  }
}
/** Paint furniture onto a house floor. Tall pieces come back as sprites so people can stand behind them. */
function furnish(rm, q) {
  const out = [], U = U32, W = U.umber, set = (sp, tx, ty, w = 1) => out.push({ sp, x: tx * 16, y: ty * 16 + 16, w });
  const mk = (w, h, fn) => { const p = new Px(w, h); fn(p); return { c: p.canvas(), h }; }, bx = (p, x, y, w, h, r, l = 3) => { p.rect(x, y, w, h, (i, j) => i === 0 || j === 0 || i === w - 1 || j === h - 1 ? U[r][0] : j === 1 ? U[r][Math.min(5, l + 1)] : i === w - 2 ? U[r][l - 1] : U[r][l]); };
  for (let y = 0; y < rm.H; y++) for (let x = 0; x < rm.W; x++) { const c = rm.m[y][x]; if (rm.def.theme !== 'house') { if (c === 'x' || c === 's') out.push({ id: c === 's' ? 'statue' : 'block', x: x * 16, y: y * 16 + 16, th: rm.def.theme }); continue; } const s = hash(x, y, 9);
    if (c === 'k') set(mk(16, 30, p => { bx(p, 0, 0, 16, 30, 'umber', 2); for (let r = 0; r < 3; r++) { p.rect(2, 3 + r * 8, 12, 7, U.umber[0]); let X = 2; while (X < 13) { const bw = 1 + (hash(X, r, x + y * 7) * 3 | 0), rr = ['ember', 'tide', 'leaf', 'gold', 'violet', 'cream'][hash(X, r, x * 3 + 1) * 6 | 0], bh = 5 + (hash(X, r, 5) * 2 | 0); p.rect(X, 10 + r * 8 - bh, Math.min(bw, 14 - X), bh, (i) => U[rr][i ? 2 : 3]); X += bw; } } }), x, y);
    else if (c === 'b' && rm.m[y - 1]?.[x] !== 'b') { const two = rm.m[y + 1]?.[x] === 'b'; set(mk(16, two ? 38 : 24, p => { const h = two ? 38 : 24; bx(p, 0, 0, 16, h, 'umber', 3); p.rect(2, 4, 12, 7, U.ink[7]); p.rect(2, 10, 12, 1, U.frost[2]); p.rect(2, 11, 12, h - 14, (i, j) => U.tide[j < 2 ? 5 : (i + j) % 6 === 0 ? 4 : 3]); }), x, y + (two ? 1 : 0)); }
    else if (c === 'm') set(mk(16, 18, p => { bx(p, 0, 0, 16, 14, 'umber', 4); p.rect(1, 14, 3, 4, W[1]); p.rect(12, 14, 3, 4, W[1]); if (s > 0.4) { p.rect(5, 4, 5, 4, U.cream[5]); p.rect(6, 5, 3, 2, U.ember[3]); } else { p.rect(6, 1, 4, 6, U.leaf[3]); p.rect(6, 6, 4, 3, U.ember[2]); } }), x, y);
    else if (c === 'h') set(mk(16, 12, p => { bx(p, 3, 2, 10, 7, 'ember', 3); p.rect(4, 9, 2, 3, W[1]); p.rect(10, 9, 2, 3, W[1]); }), x, y);
    else if (c === 'v') set({ c: prop('bushs', 0.5).c, h: prop('bushs', 0.5).h, pot: 1 }, x, y);
    else if (c === 'u') { const below = rm.m[y + 1]?.[x] === 'u'; set(mk(16, 20, p => { bx(p, 0, 0, 16, 10, 'tan', 4); if (!below) p.rect(0, 10, 16, 10, (i, j) => W[j === 9 ? 0 : i % 5 === 0 ? 1 : 2]); else p.rect(0, 10, 16, 10, (i, j) => i === 0 || i === 15 ? U.tan[0] : U.tan[4]); }), x, y); }
    else if (c === 'y') set(mk(16, 24, p => { bx(p, 0, 2, 16, 22, 'stone', 2); p.rect(3, 13, 10, 8, U.ink[0]); p.rect(4, 16, 8, 4, U.ember[3]); p.rect(5, 17, 6, 2, U.ember[5]); p.rect(2, 4, 5, 3, U.ink[1]); p.rect(9, 4, 5, 3, U.ink[1]); p.rect(9, 0, 5, 5, U.gold[3]); }), x, y);
    else if (c === 'f') set(mk(16, 28, p => { bx(p, 0, 0, 16, 28, 'stone', 3); p.rect(2, 8, 12, 18, U.ink[0]); p.rect(4, 17, 8, 8, U.ember[2]); p.rect(5, 19, 6, 6, U.ember[3]); p.rect(6, 21, 4, 4, U.ember[5]); }), x, y, 1), out[out.length - 1].glow = 1;
    else if (c === 'j') set({ c: prop('pot', 0.5).c, h: prop('pot', 0.5).h, pot: 1 }, x, y); else if (c === 'c') set({ c: prop('crate', 0.5).c, h: prop('crate', 0.5).h, pot: 1 }, x, y); else if (c === 'g') set(mk(16, 24, p => { p.rect(6, 17, 4, 5, W[2]); p.rect(3, 21, 10, 3, W[1]); for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) if (i * i + j * j < 52) p.set(8 + i, 9 + j, U[vnoise((i + 20) / 4, j / 4 + 9, 3) > 0.52 ? 'leaf' : 'tide'][i * i + j * j > 40 ? 1 : i + j < -3 ? 4 : 3]); }), x, y);
    else if (c === 'l') set(mk(16, 26, p => { bx(p, 2, 14, 12, 12, 'umber', 3); p.rect(5, 4, 6, 9, U.gold[4]); p.rect(6, 6, 4, 5, U.gold[5]); p.rect(4, 3, 8, 2, U.umber[1]); }), x, y), out[out.length - 1].glow = 1;
  }
  for (const f of out) if (f.sp?.pot) { f.dx = 8 - (f.sp.c.width >> 1); f.dy = 3; } return out;
}

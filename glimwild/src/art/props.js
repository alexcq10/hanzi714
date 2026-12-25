// Scenery: trees, rocks, furniture, houses. Everything is baked once and drawn as sprites.
import { e, c, p, dot, eye, raster, canvas } from './shape.js';
import { P, U32 } from './pal.js';
import { hash, bayer } from '../core/util.js';

const T = { tex: 'leaf' }, B = { tex: 'bark' }, K = { tex: 'rock' };
const trunk = (x, y, r, ramp = 'umber', x2 = x) => [c(x2 - 0, 57, r + 1.6, x2, 56, r + 1.4, ramp, B), c(x, y, r, x2, 57, r + 0.6, ramp, B)];
const oak = (R, d = 0) => ({ tall: 4, parts: [...trunk(32, 34, 3.4), c(25, 57, 2, 30, 53, 2, 'umber', B), c(39, 57.6, 2, 34, 53, 2, 'umber', B), e(18 - d, 31, 11.5, 9, R, T), e(46 + d, 30, 11.5, 9.4, R, T), e(32, 35, 15, 8, R, { ...T, l: -0.7 }), e(23, 19, 12, 10, R, T), e(42, 18.6, 11.6, 10, R, T), e(32, 13, 13, 10, R, { ...T, l: 0.3 }), e(31, 25, 14, 9.6, R, { ...T, ne: 1 })] });
const pine = (R, snow) => ({ tall: 14, parts: [...trunk(32, 46, 2.8), ...[[50, 19, 20], [39, 17, 19], [27, 14.4, 18], [15, 11, 17]].flatMap(([y, w, h], i) => [p(`${32 - w},${y} ${32 - w * 0.62},${y - h * 0.42} ${32 - w * 0.2},${y - h * 0.86} 32,${y - h} ${32 + w * 0.2},${y - h * 0.86} ${32 + w * 0.62},${y - h * 0.42} ${32 + w},${y} ${32 + w * 0.55},${y + 2.4} ${32 + w * 0.2},${y + 0.4} ${32 - w * 0.25},${y + 2.8} ${32 - w * 0.6},${y + 0.8}`, R, { ...T, l: i * 0.18 - 0.2 }), ...(snow ? [p(`${32 - w * 0.86},${y - 3} ${32 - w * 0.5},${y - h * 0.5} 32,${y - h - 0.6} ${32 + w * 0.42},${y - h * 0.5} ${32 + w * 0.2},${y - h * 0.4} ${32 - w * 0.1},${y - h * 0.55} ${32 - w * 0.4},${y - h * 0.18}`, 'frost', { l: 0.9, ne: 1 })] : [])])] });
const DEFS = {
  oak: oak('leaf'), oak2: oak('leaf', 3), birch: oak('gold'), maple: oak('ember'), blossom: oak('rose'), dusk: oak('violet'), swampo: { ...oak('moss'), parts: [...oak('moss').parts, ...[12, 18, 25, 38, 45, 51].map((x, i) => c(x, 34, 1.4, x - 1, 44 + (i * 7 % 6), 0.8, 'moss', { l: -0.6 }))] },
  pine: pine('pine'), snowpine: pine('pine', 1),
  palm: { tall: 6, wide: 4, parts: [c(36, 58, 3.4, 33, 40, 2.6, 'tan', B), c(33, 40, 2.6, 27, 22, 2.2, 'tan', B), ...[[-168, 21], [-205, 18], [-128, 17], [-60, 18], [-20, 21], [18, 18], [150, 15]].flatMap(([a, L]) => { const t = a * Math.PI / 180, x = 27 + Math.cos(t) * L * 0.55, y = 19 + Math.sin(t) * L * 0.5; return [e(x, y, L * 0.55, 3.4, 'leaf', { r: a, tex: 'leaf' }), e(27 + Math.cos(t) * L * 1.02, 19 + Math.sin(t) * L * 0.8 + 4.4, L * 0.26, 2.8, 'leaf', { r: a + (Math.cos(t) < 0 ? -48 : 48), tex: 'leaf' })]; }), e(25, 22, 2.6, 2.6, 'umber'), e(29.6, 22.6, 2.6, 2.6, 'umber')] },
  dead: { parts: [...trunk(32, 34, 3.2, 'umber', 33), c(32, 36, 2.6, 22, 22, 1.6, 'umber', B), c(22, 22, 1.6, 14, 18, 1, 'umber', B), c(24, 25, 1.4, 22, 12, 0.9, 'umber', B), c(32, 34, 2.4, 42, 20, 1.6, 'umber', B), c(42, 20, 1.6, 51, 17, 1, 'umber', B), c(41, 22, 1.4, 43, 9, 0.9, 'umber', B)] },
  shroom: { tall: 2, parts: [c(32, 32, 5, 32, 56, 6, 'cream'), e(32, 32, 20, 5, 'umber', { l: -0.4 }), p('11,32 14,20 23,11 32,8.4 41,11 50,20 53,32 32,36', 'violet'), e(32, 22.6, 20, 13.4, 'violet', { ne: 1 }), e(22, 21, 4.6, 3.8, 'teal', { in: 1, l: 1 }), e(37, 15, 5, 3.2, 'teal', { in: 1, l: 1 }), e(46, 26, 3.4, 3, 'teal', { in: 1, l: 1 })] },
  crystal: { parts: [p('24,58 20,40 26,24 32,38 33,58', 'violet', { l: 0.4 }), p('31,59 33,28 40,12 47,30 45,59', 'tide', { l: 0.5 }), p('40,12 42,30 41,59 45,59 47,30', 'tide', { flat: 1, ne: 1 }), p('44,59 47,44 52,38 55,48 52,59', 'violet')] },
  cactus: { parts: [c(32, 30, 6, 32, 56, 6.4, 'leaf'), c(38, 44, 3.6, 46, 42, 3.4, 'leaf'), c(46, 42, 3.4, 46, 33, 3.2, 'leaf'), c(26, 48, 3.4, 19, 46, 3.2, 'leaf'), c(19, 46, 3.2, 19, 38, 3, 'leaf'), ...[29, 33, 37].map(x => p(`${x},22 ${x + 1},22 ${x + 1},60 ${x},60`, 'leaf', { flat: 1, in: 1 })), e(32, 23.6, 4, 3, 'rose')] },
  bush: { parts: [e(23, 54, 6, 5.4, 'leaf', T), e(41, 54, 6, 5.4, 'leaf', T), e(32, 51, 9.6, 8.4, 'leaf', T), e(32, 56, 9, 4, 'leaf', { ...T, ne: 1, l: -0.6 })] },
  bushs: { parts: [e(23, 54, 6, 5.4, 'pine', T), e(41, 54, 6, 5.4, 'pine', T), e(32, 51, 9.6, 8.4, 'pine', T), e(30, 46, 7, 3.6, 'frost', { l: 1, ne: 1 })] },
  bushd: { parts: [e(23, 54, 6, 5, 'moss', T), e(41, 54, 6, 5, 'moss', T), e(32, 51, 9, 8, 'moss', T)] },
  berry: { parts: [e(23, 54, 6, 5.4, 'leaf', T), e(41, 54, 6, 5.4, 'leaf', T), e(32, 51, 9.6, 8.4, 'leaf', T), ...[[26, 50], [34, 47], [38, 53], [30, 55], [22, 55]].map(a => e(a[0], a[1], 2, 2, 'ember', { l: 0.6 }))] },
  rock: { parts: [p('22,59 21,52 25,46 33,44 41,47 44,53 43,59 33,61', 'stone', K), p('25,46 33,44 36,48 28,50', 'stone', { in: 1, flat: 4 })] },
  rockd: { parts: [p('22,59 21,52 25,46 33,44 41,47 44,53 43,59 33,61', 'tan', K), p('25,46 33,44 36,48 28,50', 'tan', { in: 1, flat: 4 })] },
  rockn: { parts: [p('22,59 21,52 25,46 33,44 41,47 44,53 43,59 33,61', 'frost', { ...K, l: -0.6 }), p('25,46 33,44 36,48 28,50', 'frost', { in: 1, flat: 4 })] },
  crack: { parts: [p('20,60 19,51 23,44 32,41 42,44 46,52 45,60 33,62', 'stone', K), p('23,44 32,41 36,46 27,48', 'stone', { in: 1, flat: 4 }), p('32,45 34,50 31,53 35,58 33,58 29,53 32,50', 'ink', { in: 1, flat: 0 }), p('34,51 40,49 41,50 35,53', 'ink', { in: 1, flat: 0 })] },
  bramble: { parts: [c(20, 58, 2, 30, 46, 1.8, 'moss', { l: -0.5 }), c(30, 46, 1.8, 44, 50, 1.8, 'moss', { l: -0.5 }), c(44, 50, 1.8, 42, 59, 1.8, 'moss', { l: -0.5 }), c(21, 48, 1.8, 34, 58, 1.8, 'moss', { l: -0.5 }), c(24, 44, 1.4, 38, 44, 1.4, 'moss', { l: -0.5 }), ...[[22, 51], [27, 44], [36, 46], [44, 54], [31, 53], [38, 58], [25, 59]].map(a => p(`${a[0] - 1.4},${a[1]} ${a[0]},${a[1] - 3.4} ${a[0] + 1.4},${a[1]}`, 'ember', { flat: 2 }))] },
  stump: { parts: [c(32, 52, 7, 32, 56.4, 7.4, 'umber', B), e(32, 50.4, 6.6, 3.4, 'cream'), e(32, 50.4, 3.6, 1.8, 'tan', { flat: 2, ne: 1 })] },
  sign: { parts: [c(32, 48, 1.6, 32, 58, 1.6, 'umber'), p('22,42 42,42 42,51 22,51', 'tan', B), p('25,45 39,45 39,46 25,46', 'umber', { flat: 1, in: 1 }), p('25,48 35,48 35,49 25,49', 'umber', { flat: 1, in: 1 })] },
  lamp: { tall: 2, parts: [e(32, 58, 4.4, 2.2, 'stone'), c(32, 30, 1.6, 32, 57, 1.8, 'ink', { l: 0.6 }), p('26,28 38,28 40,18 24,18', 'gold', { l: 0.9 }), p('23,18 41,18 32,11', 'ink', { l: 0.4 }), p('26,28 38,28 37,31 27,31', 'ink', { l: 0.4 })] },
  lampoff: { tall: 2, parts: [e(32, 58, 4.4, 2.2, 'stone'), c(32, 30, 1.6, 32, 57, 1.8, 'ink', { l: 0.6 }), p('26,28 38,28 40,18 24,18', 'stone', { l: -0.6 }), p('23,18 41,18 32,11', 'ink', { l: 0.4 }), p('26,28 38,28 37,31 27,31', 'ink', { l: 0.4 })] },
  pot: { parts: [e(32, 54, 6.4, 6, 'ember', { l: -0.4 }), e(32, 48.4, 4.6, 2, 'ember', { l: 0.6 }), e(32, 48.4, 3, 1, 'ink', { flat: 0, ne: 1 }), p('24,53 40,53 40,55 24,55', 'gold', { in: 1, flat: 3 })] },
  chest: { parts: [p('22,50 42,50 42,60 22,60', 'tan', B), p('22,50 23,45 27,43 37,43 41,45 42,50', 'tan', { l: 0.4 }), p('22,49.6 42,49.6 42,51.4 22,51.4', 'gold', { flat: 3 }), p('29.6,48 34.4,48 34.4,54 29.6,54', 'gold', { flat: 4 }), dot(32, 51.6, 'ink', 0, 1.6)] },
  chesto: { parts: [p('22,50 42,50 42,60 22,60', 'tan', B), p('23,41 41,41 42,49 22,49', 'umber', { l: -0.8 }), p('22,48 42,48 42,50 22,50', 'ink', { flat: 0 }), p('29.6,51 34.4,51 34.4,55 29.6,55', 'gold', { flat: 3 })] },
  bigchest: { parts: [p('17,48 47,48 47,60 17,60', 'violet', { l: 0.2 }), p('17,48 18,41 23,38 41,38 46,41 47,48', 'violet', { l: 0.6 }), p('17,47 47,47 47,49.4 17,49.4', 'gold', { flat: 4 }), p('21,38 24,38 24,60 21,60', 'gold', { flat: 3, in: 1 }), p('40,38 43,38 43,60 40,60', 'gold', { flat: 3, in: 1 }), p('28.6,45 35.4,45 35.4,53 28.6,53', 'gold', { flat: 4 }), dot(32, 49.6, 'ink', 0, 2)] },
  bigchesto: { parts: [p('17,48 47,48 47,60 17,60', 'violet', { l: 0.2 }), p('18,35 46,35 47,46 17,46', 'violet', { l: -0.9 }), p('17,45 47,45 47,48 17,48', 'ink', { flat: 0 }), p('21,48 24,48 24,60 21,60', 'gold', { flat: 3, in: 1 }), p('40,48 43,48 43,60 40,60', 'gold', { flat: 3, in: 1 })] },
  torch: { parts: [c(32, 46, 2.2, 32, 57, 2.6, 'stone'), e(32, 58, 5, 2.4, 'stone'), p('25,42 39,42 36,48 28,48', 'stone', { l: 0.4 }), e(32, 42, 6.4, 2, 'ink', { flat: 1 })] },
  block: { parts: [p('24,46 40,46 40,60 24,60', 'stone'), p('24,45 40,45 40,51 24,51', 'stone', { flat: 4 }), p('26,53 38,53 38,58 26,58', 'stone', { flat: 2, in: 1 }), p('30,54 34,54 34,57 30,57', 'stone', { flat: 3, in: 1 })] },
  iceblock: { parts: [p('24,44 40,44 40,60 24,60', 'frost', { l: -0.4 }), p('24,44 40,44 40,50 24,50', 'frost', { flat: 5 }), p('27,53 29,51 35,59 33,59', 'frost', { flat: 5, in: 1 })] },
  peg: { parts: [c(32, 58, 3.4, 32, 48, 2.8, 'umber', B), e(32, 46, 5, 4.4, 'leaf'), e(32, 45, 2.2, 2, 'rose', { l: 0.6 })] },
  crystalsw: { parts: [e(32, 58, 7, 3, 'stone'), p('26,56 25,46 32,38 39,46 38,56', 'tide', { l: 0.7 }), p('32,38 34,47 33,56 38,56 39,46', 'tide', { flat: 2, ne: 1 })] },
  crystalon: { parts: [e(32, 58, 7, 3, 'stone'), p('26,56 25,46 32,38 39,46 38,56', 'gold', { l: 0.9 }), p('32,38 34,47 33,56 38,56 39,46', 'gold', { flat: 3, ne: 1 })] },
  statue: { parts: [p('22,54 42,54 43,60 21,60', 'stone'), c(32, 40, 6.6, 32, 50, 7.4, 'stone', K), e(32, 32, 8, 7.4, 'stone', K), p('25,28 27,20 31,26', 'stone'), p('33,26 37,20 39,28', 'stone'), dot(29, 33, 'ink', 0, 2), dot(35, 33, 'ink', 0, 2)] },
  grave: { parts: [p('24,60 24,48 27,43 32,41 37,43 40,48 40,60', 'stone', K), p('28,49 36,49 36,50.4 28,50.4', 'ink', { flat: 1, in: 1 }), p('31.2,46 32.8,46 32.8,55 31.2,55', 'ink', { flat: 1, in: 1 })] },
  barrel: { parts: [c(32, 48, 6.4, 32, 55, 6.6, 'tan', B), p('24,49 40,49 40,50.6 24,50.6', 'stone', { in: 1, flat: 2 }), p('24,56 40,56 40,57.6 24,57.6', 'stone', { in: 1, flat: 2 }), e(32, 45.4, 5.4, 2.4, 'umber')] },
  crate: { parts: [p('24,46 40,46 40,60 24,60', 'tan', B), p('26,48 38,48 38,58 26,58', 'umber', { in: 1, flat: 2 }), p('26,48 28,48 38,58 36,58', 'tan', { in: 1, flat: 4 })] },
  fence: { parts: [p('23,50 41,50 41,52 23,52', 'tan', { ne: 1 }), p('23,55 41,55 41,57 23,57', 'tan', { ne: 1 }), c(32, 47, 1.6, 32, 59, 1.6, 'umber')] },
  well: { tall: 0, parts: [c(23, 34, 1.4, 23, 54, 1.4, 'umber'), c(41, 34, 1.4, 41, 54, 1.4, 'umber'), p('17,36 23,25 41,25 47,36', 'ember'), e(32, 54, 12, 5.4, 'stone', K), e(32, 51, 11, 4.4, 'stone', { l: 0.6 }), e(32, 51, 8, 2.8, 'tide', { flat: 1 })] },
  bell: { tall: 4, parts: [p('16,60 20,60 22,24 42,24 44,60 48,60 46,20 18,20', 'umber'), p('14,20 50,20 32,8', 'ember'), p('24,44 26,32 32,27 38,32 40,44', 'gold'), e(32, 45, 2, 2, 'umber')] },
  shrine: { tall: 10, wide: 4, parts: [e(32, 57, 18, 5, 'stone'), e(32, 53, 14, 4, 'stone', { l: 0.4 }), p('26,53 28,22 36,22 38,53', 'stone', K), p('22,24 42,24 45,14 19,14', 'stone', { l: 0.4 }), e(32, 14, 11, 3.6, 'ink', { flat: 1 }), dot(32, 36, 'gold', 4, 4)] },
  boat: { wide: 6, parts: [p('6,48 58,48 50,59 14,59', 'umber', B), p('6,48 58,48 57,50.4 7,50.4', 'tan', { flat: 4 }), c(32, 18, 1.4, 32, 48, 1.4, 'umber'), p('34,20 52,43 34,43', 'cream'), p('30,24 16,43 30,43', 'ember')] },
  bigrock: { wide: 6, parts: [p('8,60 7,44 14,30 28,24 44,27 56,38 58,52 54,60', 'stone', K), p('14,30 28,24 40,29 26,36', 'stone', { in: 1, flat: 4 }), e(24, 26, 8, 3, 'leaf', T)] },
  scare: { parts: [c(32, 34, 1.4, 32, 59, 1.4, 'umber'), c(20, 40, 1.6, 44, 40, 1.6, 'umber'), p('25,37 39,37 41,51 23,51', 'ember'), e(32, 30, 6.6, 6, 'sand'), e(32, 25.6, 10, 2.8, 'umber'), e(32, 22, 5.4, 3.8, 'umber'), eye(29, 30.4, 1), eye(35, 30.4, 1)] },
};
const cache = new Map();
/** Baked prop: {c, ox, oy}; ox,oy is the spot that stands on the ground. */
export function prop(id, S = 1, f = 0) { const k = id + S + f; let r = cache.get(k); if (!r) cache.set(k, r = raster(DEFS[id], S, f)); return r; }
export const hasProp = id => id in DEFS;

/** Small pixel painter for buildings and tiles. */
export class Px {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  set(x, y, v) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = v; }
  rect(x, y, w, h, v) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, typeof v === 'function' ? v(i, j) : v); return this; }
  box(x, y, w, h, v) { this.rect(x, y, w, 1, v); this.rect(x, y + h - 1, w, 1, v); this.rect(x, y, 1, h, v); this.rect(x + w - 1, y, 1, h, v); return this; }
  canvas() { const cv = canvas(this.w, this.h), g = cv.getContext('2d'), im = g.createImageData(this.w, this.h); new Uint32Array(im.data.buffer).set(this.d); g.putImageData(im, 0, 0); return cv; }
}

/** A house seen from the front. w in tiles. Returns {c, ox, oy, w, door:[tile offset], windows:[[x,y]...]} with the origin at the bottom-left tile corner. */
export function house({ w = 5, roof = 'ember', wall = 'cream', kind = '', seed = 1, tall = 0 }) {
  const key = `h${w}${roof}${wall}${kind}${seed}${tall}`; if (cache.has(key)) return cache.get(key);
  const W = w * 16 + 8, wallH = 25 + tall, roofH = 30, top = kind === 'tower' ? 30 : 14, H = wallH + roofH + top, q = new Px(W, H), R2 = U32[roof], A = U32[wall], I = U32.ink, U = U32.umber, base = H - 1, wy = base - wallH + 1, x0 = 6, x1 = W - 7, win = [];
  q.rect(x0, wy, x1 - x0 + 1, wallH, (i, j) => { const h = hash(i >> 2, j >> 1, seed); let l = j < 5 ? 2 : h > 0.86 ? 2 : 4 - (i > (x1 - x0) * 0.8 ? 1 : 0); if (j > wallH - 7) return U32.stone[(j % 3 === 0 || (i + (j > wallH - 4 ? 4 : 0)) % 8 === 0) ? 2 : 3 + (hash(i >> 3, j >> 2, 3) > 0.6 ? 1 : 0)]; return A[l]; });
  for (const x of [x0, x1 - 2]) q.rect(x, wy, 3, wallH, (i) => U[i === 0 ? 4 : i === 1 ? 3 : 1]);
  q.rect(x0, wy + 5, x1 - x0 + 1, 2, (i, j) => U[j ? 1 : 3]);
  // roof
  const ry = wy - roofH + 5; for (let j = 0; j < roofH; j++) { const t = j / roofH, inset = Math.round((1 - t) * 7), a = 1 + inset, b = W - 2 - inset; for (let x = a; x <= b; x++) { const row = Math.floor(j / 5), sj = j % 5, si = (x + (row & 1) * 4) % 8; let l = 3 + (t < 0.35 ? 1 : 0) - (x > W * 0.78 ? 1 : 0); if (sj === 4 || si === 0 && sj > 0) l = 1; else if (sj === 0) l = Math.min(5, l + 1); if (hash(x + row * 3 >> 3, row, seed) > 0.8 && sj < 4 && si) l = Math.max(2, l - 1); q.set(x, ry + j, R2[l]); } q.set(a - 1, ry + j, I[0]); q.set(b + 1, ry + j, I[0]); if (j < 2) q.rect(a, ry + j, b - a + 1, 1, R2[j ? 2 : 5]); }
  q.rect(8, ry - 1, W - 16, 1, I[0]); q.rect(0, ry + roofH, W, 1, I[0]); q.rect(1, ry + roofH - 1, W - 2, 1, R2[0]); q.rect(x0, ry + roofH + 1, x1 - x0 + 1, 2, A[1]);
  // chimney
  if (kind !== 'tower' && kind !== 'lodge') { const cx = 14 + (seed % 3) * 5; q.rect(cx, ry - 7, 9, 13, (i, j) => U32.stone[i > 6 ? 2 : (j % 4 === 3 || (i + (j >> 2) * 3) % 5 === 0) ? 2 : 4]); q.box(cx - 1, ry - 9, 11, 3, I[0]); q.rect(cx, ry - 8, 9, 1, U32.stone[5]); q.rect(cx - 1, ry - 6, 1, 11, I[0]); q.rect(cx + 9, ry - 6, 1, 11, I[0]); }
  if (kind === 'tower') { const cx = (W >> 1) - 9; q.rect(cx, ry - 18, 18, 22, (i, j) => A[i > 13 ? 3 : 4]); q.box(cx, ry - 18, 18, 22, I[0]); for (let j = 0; j < 11; j++) q.rect(cx - 2 + j, ry - 18 - j, 22 - j * 2, 1, (i) => R2[i > 14 - j ? 2 : j % 3 === 0 ? 2 : 4]); q.rect(cx + 6, ry - 13, 6, 9, U32.gold[4]); q.box(cx + 5, ry - 14, 8, 11, I[0]); win.push([cx + 9, ry - 9]); }
  // door in the middle, windows either side
  const dt = Math.floor(w / 2), dx = 4 + dt * 16; q.rect(dx + 1, base - 17, 14, 18, (i, j) => { const ed = i === 0 || i === 13 || j === 0; return ed ? U[1] : (i % 4 === 0 ? U[2] : U32.tan[j < 3 ? 2 : 3]); }); q.box(dx, base - 18, 16, 19, I[0]); q.rect(dx + 11, base - 8, 2, 2, U32.gold[4]); q.rect(dx - 1, base, 18, 1, U32.stone[4]);
  for (let t = 0; t < w; t++) { if (t === dt) continue; const cx = 4 + t * 16 + 2, cy = base - 17; if (w > 5 && (t === dt - 1 || t === dt + 1) && kind) { } if (cx < x0 + 2 || cx + 12 > x1 - 1) { continue; } q.rect(cx + 1, cy + 1, 10, 9, (i, j) => U32.gold[(i + j) % 7 < 2 ? 5 : j < 3 ? 4 : 3]); q.box(cx, cy, 12, 11, U[1]); q.rect(cx + 5, cy, 2, 11, U[1]); q.rect(cx, cy + 5, 12, 1, U[1]); q.rect(cx - 1, cy + 11, 14, 2, (i, j) => U[j ? 1 : 4]); for (let i = 0; i < 6; i++) q.rect(cx + i * 2, cy + 9 + (i & 1), 2, 2, U32[i % 3 ? 'leaf' : ['rose', 'gold', 'ember'][seed % 3]][i % 3 ? 3 : 4]); win.push([cx + 6, cy + 5]); }
  // hanging sign
  if (kind && kind !== 'tower') { const sx = dx + 20 > W - 16 ? dx - 14 : dx + 18, sy = base - 23; q.rect(sx, sy, 12, 11, U32.tan[4]); q.box(sx - 1, sy - 1, 14, 13, I[0]); const G = { shop: ['..##..', '.####.', '#.##.#', '..##..', '.####.', '.####.'], lodge: ['.#..#.', '######', '######', '.####.', '..##..', '......'], smith: ['####..', '#####.', '####..', '..##..', '..##..', '..##..'], lab: ['..##..', '..##..', '..##..', '.####.', '######', '######'] }[kind]; const col = { shop: U32.gold[2], lodge: U32.rose[2], smith: U32.stone[1], lab: U32.teal[2] }[kind]; G?.forEach((r, j) => [...r].forEach((v, i) => v === '#' && q.set(sx + 3 + i, sy + 3 + j, col))); }
  const out = { c: q.canvas(), ox: 4, oy: H, w: W, h: H, door: dt, win }; cache.set(key, out); return out;
}

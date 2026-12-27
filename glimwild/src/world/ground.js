// The ground, painted a pixel at a time in 128-pixel squares: paving, tram rails, furrows, tide lines.
import { U32 as U } from '../art/pal.js';
import { canvas } from '../art/shape.js';
import { hash, vnoise, fbm, bayer, clamp } from '../core/util.js';
import { T, URBAN, STREETS, W, H, isCity } from './map.js';
const lv = (r, l) => U[r][l < 0 ? 0 : l > 5 ? 5 : l | 0], dz = (r, v, x, y) => lv(r, Math.floor(v + bayer(x, y)));
const railRows = new Map(); for (const [y, , line] of STREETS) { railRows.set(y + 2, [y, line]); railRows.set(y + 3, [y, line]); }
export const CS = 128;
/** Little marks set down once per cell: a tuft, a pebble, a daisy. Returns 0 where there is nothing. */
function mark(x, y, cw, ch, sd, odds, L, C) { const ox = (Math.floor(y / ch) & 1) * (cw >> 1), X = x + ox, cx = Math.floor(X / cw), cy = Math.floor(y / ch); if (hash(cx, cy, sd) > odds) return 0; const m = L[Math.floor(hash(cx, cy, sd + 1) * L.length)], w = m[0].length, h = m.length, px = X - cx * cw - Math.floor(hash(cx, cy, sd + 2) * (cw - w)), py = y - cy * ch - Math.floor(hash(cx, cy, sd + 3) * (ch - h)); if (px < 0 || py < 0 || px >= w || py >= h) return 0; const k = m[py][px]; return k === '.' ? 0 : C[k]; }
const TUFT = [['l...l', '.l.l.', '.d.d.'], ['.l..', 'l.l.', 'd.dl', '..d.'], ['l.l', 'ddd'], ['..l..l.', 'l.l.l..', '.d.d.d.']], DAISY = [['.w.', 'wyw', '.w.', '.g.'], ['.p.', 'pyp', '.p.', '.g.'], ['b.b', '.b.', '.g.'], ['w..', '..y', '.w.']], PEBBLE = [['.ll.', 'lmmd', '.dd.'], ['lm', 'dd'], ['lmd']];
const gC = { l: lv('turf', 5), d: lv('turf', 2), w: lv('cream', 5), y: lv('gold', 3), p: lv('rose', 4), g: lv('turf', 1), b: lv('violet', 4) }, pC = { l: lv('way', 5), m: lv('way', 1), d: lv('way', 1) }, fC = { l: lv('turf', 3), d: lv('turf', 0), w: lv('ember', 4), y: lv('gold', 3), p: lv('ember', 3), g: lv('turf', 0), b: lv('gold', 4) }, hC = { l: lv('moss', 5), d: lv('moss', 2), w: lv('violet', 4), y: lv('rose', 4), p: lv('lav', 3), g: lv('violet', 2), b: lv('violet', 3) };
/** Two close tones in big soft shapes. */
const two = (r, l, x, y, k = 26, sd = 4, th = 0.56) => lv(r, vnoise(x / k, y / (k * 0.7), sd) > th ? l + 1 : l);
/** Colour for each kind of ground. x, y are world pixels; tx, ty tiles; i, j inside the tile. */
const F = {
  [T.SEA]: (x, y, d) => lv('tide', d < 0.25 ? 4 : d < 0.7 || vnoise(x / 34, y / 15, 2) > 0.64 ? 3 : 2), [T.WATER]: (x, y, d) => { const c = isCity(x >> 4, y >> 4), q = d < 0.25 ? 4 : d < 0.7 || vnoise(x / 22, y / 9, 2) > 0.66 ? 3 : 2; return c && q === 2 ? lv('teal', 2) : c && q === 3 ? lv('tide', 3) : lv('tide', q); },
  [T.SAND]: (x, y) => { const rp = (y + vnoise(x / 17, y / 12, 6) * 16) % 11; return mark(x, y, 26, 18, 41, 0.16, PEBBLE, { l: lv('cream', 5), m: lv('rose', 4), d: lv('sand', 2) }) || lv('sand', rp < 1 && vnoise(x / 9, y / 30, 3) > 0.42 ? 3 : 4); },
  [T.GRASS]: (x, y) => mark(x, y, 20, 14, 3, 0.4, TUFT, gC) || mark(x, y, 38, 26, 23, 0.16, DAISY, gC) || two('turf', 3, x, y), [T.MEADOW]: (x, y) => mark(x, y, 18, 12, 3, 0.44, TUFT, gC) || mark(x, y, 17, 13, 23, 0.4, DAISY, gC) || two('turf', 3, x, y, 26, 4, 0.44), [T.LAWN]: (x, y) => mark(x, y, 34, 22, 3, 0.2, TUFT, gC) || lv('turf', 3 + ((((x >> 4) + (y >> 4)) & 1))),
  [T.FOREST]: (x, y) => mark(x, y, 18, 13, 3, 0.42, TUFT, fC) || mark(x, y, 19, 15, 29, 0.32, [['wp', '.p'], ['y.', '.y'], ['bb'], ['p']], fC) || two('turf', 1, x, y, 20, 4, 0.5),
  [T.DIRT]: (x, y) => mark(x, y, 22, 15, 6, 0.36, PEBBLE, pC) || two('way', 3, x, y, 18, 5, 0.6),
  [T.SOIL]: (x, y) => { const k = (y + Math.round(vnoise(x / 16, y / 16, 3) * 2)) & 7; return lv('earth', [1, 1, 2, 3, 3, 3, 2, 2][k]); },
  [T.ROAD]: (x, y) => road(x, y, 0), [T.ZEBRA]: (x, y) => road(x, y, 1),
  [T.PAVE]: (x, y) => { const a = x & 15, b = y & 15, id = hash(x >> 4, y >> 4, 3); if (a === 15 || b === 15) return lv('pav', 2); if (id > 0.95 && Math.abs(a - 7 - (b >> 2)) < 1) return lv('pav', 2); return lv('pav', (a === 0 || b === 0) && a < 14 && b < 14 ? 4 : id > 0.84 ? 4 : 3); },
  [T.COBBLE]: (x, y) => { const k = Math.floor(y / 7), X = x + (k & 1) * 5, a = X % 10, b = y % 7, id = hash(Math.floor(X / 10), k, 4); if (a === 9 || b === 6 || (a === 0 || a === 8) && (b === 0 || b === 5)) return lv('way', 2); return lv(id > 0.8 ? 'pav' : 'way', (id > 0.8 ? 3 : id > 0.4 ? 4 : 3) + (b === 0 ? 1 : 0)); },
  [T.BRICK]: (x, y) => { const u = x & 15, v = y & 15, c = ((u >> 3) + (v >> 3)) & 1, a = c ? u & 7 : u & 3, b = c ? v & 3 : v & 7, id = c ? hash(x >> 3, y >> 2, 3) : hash(x >> 2, y >> 3, 3); return a === 0 || b === 0 ? lv('ter', 2) : lv('ter', id > 0.72 ? 4 : 3); },
  [T.DECK]: (x, y) => { const k = Math.floor(y / 6), o = (hash(k, 5, 2) * 40) | 0, a = (x + o) % 44, b = y % 6; return b === 5 || a === 0 ? lv('umber', 2) : (a === 2 || a === 42) && b === 2 ? lv('umber', 2) : lv('way', (hash(k, ((x + o) / 44) | 0, 6) > 0.5 ? 3 : 2) + (b === 0 ? 1 : 0)); },
  [T.QUAY]: (x, y) => { const k = Math.floor(y / 11), X = x + (k & 1) * 12, a = X % 24, b = y % 11, id = hash((X / 24) | 0, k, 5); return a === 23 || b === 10 ? lv('pav', 1) : lv('pav', (id > 0.7 ? 3 : 2) + (b === 0 || a === 0 ? 1 : 0)); },
  [T.PLAZA]: (x, y) => { const u = x & 31, v = y & 31, d = Math.abs(u - 16) + Math.abs(v - 16); if (d === 16 || (u === 0 || v === 0) && d > 16) return lv('way', 2); return d < 6 ? lv('ter', 3) : d < 16 ? lv('way', 5) : lv('way', 4); },
  [T.MOOR]: (x, y) => { const n = vnoise(x / 18, y / 12, 4); return mark(x, y, 18, 12, 3, 0.44, TUFT, hC) || mark(x, y, 15, 11, 23, n > 0.52 ? 0.62 : 0.1, DAISY, hC) || lv('moss', n > 0.52 ? 3 : 4); },
  [T.ROCK]: (x, y) => { const n = vnoise(x / 15, y / 11, 4); return Math.abs(vnoise(x / 13, y / 11, 9) - 0.5) < 0.012 ? lv('pav', 1) : lv('pav', n > 0.6 ? 3 : 2); },
  [T.CLIFF]: (x, y, d, tx, ty, w) => { const top = w.type(tx, ty - 1) !== T.CLIFF, j = top ? y & 15 : 16 + (y & 15), e = 4 + Math.round(vnoise(x / 5, 2, 5) * 5); if (j < e) return lv('turf', j === e - 1 ? 1 : j === 0 ? 4 : 3); if (j === e) return lv('pav', 0); const k = Math.floor((j - 1) / 9), X = x + k * 7 + ((hash(k, ty, 3) * 5) | 0), a = X % 15, b = (j - 1) % 9; return a === 14 || b === 8 ? lv('pav', 0) : lv('pav', (b === 0 || a === 0 ? 3 : 2) - (j > 24 && b > 4 ? 1 : 0)); },
  [T.STEPS]: (x, y) => { const b = y & 3; return lv('pav', b === 0 ? 5 : b === 3 ? 1 : 3); },
  [T.YARD]: (x, y) => (x & 31) === 0 || (y & 31) === 0 ? lv('tar', 2) : mark(x, y, 30, 22, 7, 0.2, PEBBLE, { l: lv('tar', 5), m: lv('tar', 4), d: lv('tar', 2) }) || two('tar', 3, x, y, 20, 4, 0.62),
  [T.RAIL]: (x, y) => { const j = (y - 58 * 16), s = x % 10; if (j === 8 || j === 22) return lv('stone', 5); if (j === 9 || j === 23) return lv('ink', 2); if (s < 5 && j > 3 && j < 28) return lv('umber', s === 0 ? 3 : 2); return mark(x, y, 9, 7, 4, 0.6, PEBBLE, { l: lv('pav', 3), m: lv('pav', 2), d: lv('pav', 0) }) || lv('pav', 1); },
};
function road(x, y, z) {
  const ty = y >> 4, q = railRows.get(ty), y0 = q ? q[0] * 16 + 32 : 0, j = y - y0; if (z) { if (((j / 4) | 0) % 2 === 0 && j > 1 && j < 31) return lv('cream', 5); } else if ((j === 15 || j === 16) && x % 28 < 15) return lv('cream', 4);
  if (q && q[1]) { const k = j & 15; if (k === 4 || k === 12) return lv('stone', 5); if (k === 5 || k === 13) return lv('ink', 2); if (k === 3 || k === 11) return lv('tar', 1); } return lv('tar', hash(x >> 5, y >> 4, 11) > 0.88 && (x & 31) > 4 && (x & 31) < 28 && (y & 15) > 2 && (y & 15) < 13 ? 2 : 3);
}

/** Which ground owns this pixel, with the edges of soft things broken up. */
export function typeAt(w, x, y) { const a = w.type(x >> 4, y >> 4); if (URBAN.has(a)) return a; const X = x + ((vnoise(x / 13, y / 13, 31) - 0.5) * 16 + (vnoise(x / 5, y / 5, 33) - 0.5) * 3) | 0, Y = y + ((vnoise(x / 13 + 50, y / 13, 32) - 0.5) * 16 + (vnoise(x / 5 + 9, y / 5, 35) - 0.5) * 3) | 0, b = w.type(X >> 4, Y >> 4); return URBAN.has(b) ? a : b; }
const wet = k => k === T.WATER || k === T.SEA, soft = k => k === T.GRASS || k === T.MEADOW || k === T.LAWN || k === T.FOREST || k === T.MOOR;
/** Turf has thickness: a light rim on top, a dark lip where it hangs over a path. */
function lip(w, x, y, c) { const b = (i, j) => !soft(typeAt(w, x + i, y + j)); if (b(0, 1)) return lv('turf', 0); if (b(0, 2)) return lv('turf', 1); if (b(-1, 0) || b(1, 0)) return lv('turf', 1); if (b(0, -1)) return lv('turf', 5); return c; }
export function paint(w, cx, cy) {
  const cv = canvas(CS, CS), g = cv.getContext('2d'), im = g.createImageData(CS, CS), out = new Uint32Array(im.data.buffer), mk = new Uint32Array(CS * CS); let any = false; const t0x = cx * (CS >> 4), t0y = cy * (CS >> 4);
  // fast lookup of which tiles are uniform
  const N = CS >> 4, uni = new Uint8Array(N * N), hasW = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = w.type(t0x + i, t0y + j); let u = 1, wn = 0; for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const k = w.type(t0x + i + c, t0y + j + b); if (k !== a) u = 0; if (wet(k) !== wet(a)) wn = 1; } uni[j * N + i] = u || URBAN.has(a) ? 1 : 0; hasW[j * N + i] = wn; }
  for (let j = 0; j < CS; j++) for (let i = 0; i < CS; i++) {
    const x = cx * CS + i, y = cy * CS + j, ti = (j >> 4) * N + (i >> 4), tx = x >> 4, ty = y >> 4, k = uni[ti] ? w.type(tx, ty) : typeAt(w, x, y); let c;
    if (wet(k)) {
      let d = 1; if (hasW[ti]) { for (const [r, v] of [[3, 0.1], [6, 0.2], [10, 0.34], [16, 0.55], [24, 0.8]]) { let hit = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) if (!wet(typeAt(w, x + (a * r) | 0, y + (b * r) | 0))) { hit = 1; break; } if (hit) { d = v; break; } } }
      // a wall or a bank above the water line
      const up = w.type(tx, ty - 1), urb = URBAN.has(up); if (urb && !wet(up) && (y & 15) < 10) { const q = y & 15; c = up === T.DECK ? ((x % 12) < 3 ? lv('umber', q < 2 ? 3 : 2) : lv('tide', q < 7 ? 0 : 1)) : up === T.CLIFF ? lv('pav', 1) : q === 0 ? lv('stone', 5) : q === 9 ? lv('moss', 1) : (q % 5 === 0 || (x + ((q / 5) | 0) * 7) % 14 === 0) ? lv('pav', 0) : lv('pav', q > 5 ? 1 : 2); out[j * CS + i] = c; continue; }
      c = F[k](x, y, d); any = true; mk[j * CS + i] = (255 << 24 | Math.round(clamp(d) * 255) << 8 | 255) >>> 0;
    } else {
      c = F[k](x, y, 1, tx, ty, w); const q = y & 15, p = x & 15;
      if (k === T.PAVE || k === T.BRICK || k === T.COBBLE || k === T.QUAY || k === T.PLAZA) { const dn = w.type(tx, ty + 1), up = w.type(tx, ty - 1); if (dn === T.ROAD && k !== T.ROAD) { if (q === 13) c = lv('stone', 5); else if (q === 14) c = lv('stone', 4); else if (q === 15) c = lv('stone', 1); } if (up === T.ROAD) { if (q === 0) c = lv('ink', 2); else if (q === 1) c = lv('stone', 5); else if (q === 2) c = lv('stone', 4); } if (wet(dn)) { if (q > 11) c = lv('stone', q === 12 ? 2 : q === 15 ? 5 : 4); } if (wet(up)) { if (q < 4) c = lv('stone', q === 0 ? 5 : q === 3 ? 1 : 4); } }
      else if (k === T.LAWN || k === T.GRASS || k === T.MEADOW) { const up = w.type(tx, ty - 1), lf = w.type(tx - 1, ty), rt = w.type(tx + 1, ty), dn = w.type(tx, ty + 1); if (isCity(tx, ty)) { if (URBAN.has(up) && q < 2 || URBAN.has(dn) && q > 13 || URBAN.has(lf) && p < 2 || URBAN.has(rt) && p > 13) c = lv('pav', q === 15 || p === 15 ? 2 : 4); else if (URBAN.has(up) && q === 2) c = lv('turf', 1); } }
      if (soft(k) && !uni[ti]) c = lip(w, x, y, c);
      // contact shade under anything tall, and in alleys
      const ti2 = ty * W + tx; if (!w.so[ti2]) { let s = w.sd[ti2] ? 0.35 : 0; if (ty && w.so[ti2 - W] && !wet(w.type(tx, ty - 1)) && w.type(tx, ty - 1) !== T.CLIFF && q < 7) s = Math.max(s, 0.6 - q * 0.08); if (w.type(tx, ty - 1) === T.CLIFF && q < 9) s = Math.max(s, 0.6 - q * 0.06); if (w.so[ti2 - 1] && !wet(w.type(tx - 1, ty)) && w.type(tx - 1, ty) !== T.CLIFF && p < 7 && !w.sd[ti2]) s = Math.max(s, 0.5 - p * 0.06); if (s > 0.28) c = dim(c); }
      if (k === T.SAND && !uni[ti]) { if (wet(typeAt(w, x, y + 7)) || wet(typeAt(w, x + 7, y)) || wet(typeAt(w, x - 7, y)) || wet(typeAt(w, x, y - 7))) c = lv('sand', 3); }
    }
    out[j * CS + i] = c;
  }
  g.putImageData(im, 0, 0); let m = null; if (any) { m = canvas(CS, CS); const g2 = m.getContext('2d'), m2 = g2.createImageData(CS, CS); new Uint32Array(m2.data.buffer).set(mk); g2.putImageData(m2, 0, 0); } return { c: cv, m };
}
const dimC = new Map(), dim = c => { let d = dimC.get(c); if (d !== undefined) return d; for (const r in U) { const i = U[r].indexOf(c); if (i > 0) { d = U[r][i - 1]; break; } } d ??= c; dimC.set(c, d); return d; };
/** Paper map: one pixel per tile. */
export function miniMap(w) {
  const C = { [T.SEA]: ['tide', 3], [T.WATER]: ['tide', 4], [T.SAND]: ['sand', 4], [T.GRASS]: ['leaf', 4], [T.MEADOW]: ['leaf', 4], [T.FOREST]: ['leaf', 2], [T.DIRT]: ['tan', 5], [T.SOIL]: ['gold', 3], [T.ROAD]: ['asph', 3], [T.ZEBRA]: ['asph', 4], [T.PAVE]: ['cream', 3], [T.COBBLE]: ['tan', 4], [T.BRICK]: ['cream', 4], [T.DECK]: ['tan', 3], [T.QUAY]: ['stone', 4], [T.PLAZA]: ['cream', 5], [T.MOOR]: ['moss', 3], [T.ROCK]: ['stone', 3], [T.CLIFF]: ['stone', 2], [T.YARD]: ['stone', 3], [T.RAIL]: ['umber', 2], [T.LAWN]: ['leaf', 5], [T.STEPS]: ['stone', 5] };
  const cv = canvas(W, H), g = cv.getContext('2d'), im = g.createImageData(W, H), o = new Uint32Array(im.data.buffer); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [r, l] = C[w.t[y * W + x]] || ['stone', 3]; o[y * W + x] = U[r][l]; } for (const b of w.blds) { const x = b.x >> 4, y = (b.y >> 4) - b.d, c = b.id ? ['ember', 3] : ['brick', 3]; for (let j = 0; j < b.d; j++) for (let i = 0; i < b.w; i++) if (y + j >= 0) o[(y + j) * W + x + i] = U[c[0]][j < b.d - 2 ? c[1] : 1]; } for (const p of w.props) if (/oak|pine|birch|maple|autumn|blossom|apple|pear|willow/.test(p.id)) { const i = ((p.y - 6) >> 4) * W + (p.x >> 4); if (o[i]) o[i] = U.leaf[1 + ((p.x >> 4) & 1)]; } g.putImageData(im, 0, 0); return cv;
}

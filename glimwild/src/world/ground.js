// The ground, painted a pixel at a time in 128-pixel squares: paving, tram rails, furrows, tide lines.
import { U32 as U } from '../art/pal.js';
import { canvas } from '../art/shape.js';
import { hash, vnoise, fbm, bayer, clamp } from '../core/util.js';
import { T, URBAN, STREETS, W, H, isCity } from './map.js';
const lv = (r, l) => U[r][l < 0 ? 0 : l > 5 ? 5 : l | 0], dz = (r, v, x, y) => lv(r, Math.floor(v + bayer(x, y)));
const railRows = new Map(); for (const [y, , line] of STREETS) { railRows.set(y + 2, [y, line]); railRows.set(y + 3, [y, line]); }
export const CS = 128;
/** Colour for each kind of ground. x, y are world pixels; tx, ty tiles; i, j inside the tile. */
const F = {
  [T.SEA]: (x, y, d) => dz('tide', 1.2 + Math.max(0, 1 - d) * 1.6 + (vnoise(x / 30, y / 16, 2) - 0.5) * 0.7, x, y), [T.WATER]: (x, y, d) => dz(isCity(x >> 4, y >> 4) ? 'teal' : 'tide', 1.3 + Math.max(0, 1 - d) * 1.4 + (vnoise(x / 18, y / 9, 2) - 0.5) * 0.8, x, y),
  [T.SAND]: (x, y) => { const n = vnoise(x / 20, y / 12, 4), rp = Math.sin((y + vnoise(x / 13, y / 9, 6) * 14) * 0.9); return hash(x, y, 2) > 0.992 ? lv('cream', 5) : dz('sand', 3.5 + (n - 0.5) * 1.1 + (rp > 0.86 ? -0.7 : 0), x, y); },
  [T.GRASS]: (x, y) => grass(x, y, 'leaf', 2.6, 0.985), [T.MEADOW]: (x, y) => grass(x, y, 'leaf', 2.95, 0.955), [T.LAWN]: (x, y) => { const s = ((x + y) >> 4) & 1; return dz('leaf', 2.7 + s * 0.5 + (hash(x, y, 4) - 0.5) * 0.7, x, y); },
  [T.FOREST]: (x, y) => { const n = vnoise(x / 11, y / 9, 4), h = hash(x >> 1, y, 9); if (h > 0.965) return lv(['gold', 'ember', 'tan'][(hash(x >> 1, y, 3) * 3) | 0], 2); if (h < 0.03) return lv('moss', 3); return n > 0.62 ? dz('leaf', 1.6 + (n - 0.6) * 3, x, y) : dz(n < 0.3 ? 'earth' : 'moss', 1.5 + (vnoise(x / 4, y / 3, 6) - 0.5) * 1.4 + (n < 0.3 ? 0.4 : 0), x, y); },
  [T.DIRT]: (x, y) => { const h = hash(x >> 1, y >> 1, 6); if (h > 0.975) return lv('stone', 3 + (x & 1)); return dz('earth', 3.3 + (vnoise(x / 9, y / 6, 4) - 0.5) * 1.3 - (h < 0.03 ? 1 : 0), x, y); },
  [T.SOIL]: (x, y) => { const k = (y + Math.round(vnoise(x / 16, y / 16, 3) * 2)) & 7; return dz('earth', [1, 1.2, 2, 2.6, 2.8, 2.4, 1.8, 1.2][k] + (hash(x, y, 4) - 0.5) * 0.9, x, y); },
  [T.ROAD]: (x, y) => road(x, y, 0), [T.ZEBRA]: (x, y) => road(x, y, 1),
  [T.PAVE]: (x, y) => { const k = Math.floor(y / 12), X = x + (k & 1) * 8, a = X % 16, b = y % 12, id = hash(Math.floor(X / 16), k, 3); if (a === 0 || b === 0) return hash(x >> 2, y >> 2, 8) > 0.9 ? lv('moss', 2) : lv('asph', 3); if (id > 0.93 && Math.abs(a - 8 - ((b * 7) % 5)) < 1) return lv('asph', 3); return hash(x, y, 5) > 0.994 ? lv('asph', 3) : dz('stone', 3 + (id - 0.5) * 0.9 + (b === 1 || a === 1 ? 0.5 : 0), x, y); },
  [T.COBBLE]: (x, y) => { const k = Math.floor(y / 6), X = x + (k & 1) * 4 + ((hash(k, 3, 1) * 3) | 0), a = X & 7, b = y % 6, id = hash(X >> 3, k, 4); if (a === 0 || b === 0 || ((a === 1 || a === 7) && (b === 1 || b === 5))) return lv(hash(x >> 1, y >> 1, 9) > 0.93 ? 'moss' : 'stone', 2); return lv(id > 0.86 ? 'tan' : id > 0.5 ? 'sand' : 'stone', (id > 0.86 ? 3.2 : id > 0.5 ? 2.6 : 3.2) + (hash(X >> 3, k, 7) - 0.5) * 0.9 + (b === 1 ? 0.5 : 0)); },
  [T.BRICK]: (x, y) => { const u = x & 15, v = y & 15, c = ((u >> 3) + (v >> 3)) & 1, a = c ? u & 7 : u & 3, b = c ? v & 3 : v & 7; const id = c ? hash(x >> 3, y >> 2, 3) : hash(x >> 2, y >> 3, 3); return a === 0 || b === 0 ? lv('tan', 2) : lv(id > 0.8 ? 'brick' : 'tan', (id > 0.8 ? 3.6 : 3.2) + (hash(c ? x >> 3 : x >> 2, c ? y >> 2 : y >> 3, 9) - 0.5) * 0.7 + (b === 1 ? 0.4 : 0)); },
  [T.DECK]: (x, y) => { const k = Math.floor(y / 5), a = (x + ((hash(k, 5, 2) * 40) | 0)) % 44, b = y % 5; return b === 4 ? lv('umber', 1) : a === 0 ? lv('umber', 1) : (a === 2 || a === 42) && b === 2 ? lv('umber', 1) : lv('tan', 2.5 + (hash(k, ((x + ((hash(k, 5, 2) * 40) | 0)) / 44) | 0, 6) - 0.5) * 1.6 + (b === 0 ? 0.7 : 0) - (hash(x >> 2, y, 7) > 0.92 ? 0.8 : 0)); },
  [T.QUAY]: (x, y) => { const k = Math.floor(y / 10), X = x + (k & 1) * 12, a = X % 24, b = y % 10, id = hash((X / 24) | 0, k, 5); return a === 0 || b === 0 ? lv('stone', 1) : dz('stone', 2.9 + (id - 0.5) * 1.2 + (b === 1 ? 0.6 : 0) - (hash(x >> 1, y >> 1, 4) > 0.95 ? 0.8 : 0), x, y); },
  [T.PLAZA]: (x, y) => { const u = x & 31, v = y & 31, d = Math.abs(u - 16) + Math.abs(v - 16), g = (x & 15) === 0 || (y & 15) === 0; if (d === 16) return lv('brick', 2); return g ? lv('stone', 2) : dz(d < 9 ? 'brick' : d < 16 ? 'sand' : 'stone', (d < 9 ? 2.6 : d < 16 ? 3.6 : 3.4) + (hash(x >> 4, y >> 4, 4) - 0.5) * 0.6, x, y); },
  [T.MOOR]: (x, y) => { const n = vnoise(x / 14, y / 10, 4), m = vnoise(x / 5, y / 4, 8), h = hash(x, y >> 1, 2); return n + m * 0.3 > 0.82 ? dz('violet', 1.6 + m * 1.2 + (h > 0.8 ? 0.9 : 0), x, y) : dz('moss', 1.9 + (m - 0.5) * 1.8 + (h > 0.93 ? 1 : 0), x, y); },
  [T.ROCK]: (x, y) => dz('stone', 3 + (vnoise(x / 9, y / 7, 4) - 0.5) * 2.4 - (Math.abs(vnoise(x / 13, y / 11, 9) - 0.5) < 0.02 ? 1.6 : 0), x, y),
  [T.CLIFF]: (x, y, d, tx, ty, w) => { const top = w.type(tx, ty - 1) !== T.CLIFF, j = top ? y & 15 : 16 + (y & 15); if (j < 3 + vnoise(x / 3, 2, 5) * 5) return dz('moss', 2.6 - j * 0.1 + (hash(x, y, 4) - 0.5), x, y); return dz('stone', 3.4 - j * 0.07 + (vnoise(x / 5, y / 14, 6) - 0.5) * 2.2 - ((x + ((y / 9) | 0) * 5) % 13 === 0 ? 1 : 0) - (j % 9 === 8 ? 0.8 : 0), x, y); },
  [T.STEPS]: (x, y) => { const b = y & 3; return lv('stone', b === 0 ? 5 : b === 3 ? 1 : 3 + (hash(x >> 3, y >> 2, 4) > 0.7 ? 1 : 0)); },
  [T.YARD]: (x, y) => { const n = vnoise(x / 10, y / 8, 4); return hash(x, y, 7) > 0.985 ? lv('stone', 4) : (x % 32 === 0 || y % 32 === 0) ? lv('asph', 1) : dz('asph', 2.6 + (n - 0.5) * 1.5 + (hash(x >> 1, y >> 1, 3) - 0.5) * 0.5, x, y); },
  [T.RAIL]: (x, y) => { const j = (y - 58 * 16), s = x % 10; if (j === 8 || j === 22) return lv('stone', 5); if (j === 9 || j === 23) return lv('ink', 2); if (s < 5 && j > 3 && j < 28) return lv('umber', s === 0 ? 3 : 2); return dz('stone', 2 + (hash(x >> 1, y >> 1, 4) - 0.5) * 2.2, x, y); },
};
function grass(x, y, r, b, fl) { const n = vnoise(x / 22, y / 16, 4), m = vnoise(x / 6, y / 5, 7), h = hash(x, y, 3); if (hash(x >> 1, y >> 1, 12) > fl && ((x ^ y) & 1) === 0) return lv(['gold', 'rose', 'cream', 'violet'][(hash(x >> 1, y >> 1, 13) * 4) | 0], 4); const bl = hash(x, y >> 2, 5) > 0.93 ? 0.9 : hash(x + 1, y >> 2, 5) > 0.93 ? -0.7 : 0; return dz(r, b + (n - 0.5) * 1.5 + (m - 0.5) * 0.8 + bl + (h - 0.5) * 0.25, x, y); }
function road(x, y, z) {
  const ty = y >> 4, q = railRows.get(ty), y0 = q ? q[0] * 16 + 32 : 0, j = y - y0; if (z) { if (((j / 4) | 0) % 2 === 0 && j > 1 && j < 31 && hash(x >> 1, y >> 1, 3) > 0.08) return lv('cream', 4 + (hash(x, y, 2) > 0.8 ? -1 : 0)); } else if ((j === 15 || j === 16) && x % 26 < 14 && hash(x >> 1, y, 3) > 0.1) return lv('cream', 4);
  if (q && q[1]) { const k = j & 15; if (k === 4 || k === 12) return lv('stone', 4); if (k === 5 || k === 13) return lv('ink', 1); if (k === 3 || k === 11) return lv('asph', 1); } const patch = hash(x >> 5, y >> 4, 11) > 0.86 && (x & 31) > 4 && (x & 31) < 28 ? -0.7 : 0; if (Math.abs(vnoise(x / 17, y / 7, 14) - 0.5) < 0.008) return lv('asph', 1); return dz('asph', 2.5 + patch + (hash(x, y, 4) - 0.5) * 0.9 + (vnoise(x / 26, y / 9, 3) - 0.5) * 0.8, x, y);
}

/** Which ground owns this pixel, with the edges of soft things broken up. */
export function typeAt(w, x, y) { const a = w.type(x >> 4, y >> 4); if (URBAN.has(a)) return a; const X = x + ((vnoise(x / 6, y / 6, 31) - 0.5) * 13 + (vnoise(x / 2.5, y / 2.5, 33) - 0.5) * 3) | 0, Y = y + ((vnoise(x / 6 + 50, y / 6, 32) - 0.5) * 13) | 0, b = w.type(X >> 4, Y >> 4); return URBAN.has(b) ? a : b; }
const wet = k => k === T.WATER || k === T.SEA;
export function paint(w, cx, cy) {
  const cv = canvas(CS, CS), g = cv.getContext('2d'), im = g.createImageData(CS, CS), out = new Uint32Array(im.data.buffer), mk = new Uint32Array(CS * CS); let any = false; const t0x = cx * (CS >> 4), t0y = cy * (CS >> 4);
  // fast lookup of which tiles are uniform
  const N = CS >> 4, uni = new Uint8Array(N * N), hasW = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = w.type(t0x + i, t0y + j); let u = 1, wn = 0; for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const k = w.type(t0x + i + c, t0y + j + b); if (k !== a) u = 0; if (wet(k) !== wet(a)) wn = 1; } uni[j * N + i] = u || URBAN.has(a) ? 1 : 0; hasW[j * N + i] = wn; }
  for (let j = 0; j < CS; j++) for (let i = 0; i < CS; i++) {
    const x = cx * CS + i, y = cy * CS + j, ti = (j >> 4) * N + (i >> 4), tx = x >> 4, ty = y >> 4, k = uni[ti] ? w.type(tx, ty) : typeAt(w, x, y); let c;
    if (wet(k)) {
      let d = 1; if (hasW[ti]) { for (const [r, v] of [[3, 0.1], [6, 0.2], [10, 0.34], [16, 0.55], [24, 0.8]]) { let hit = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) if (!wet(typeAt(w, x + (a * r) | 0, y + (b * r) | 0))) { hit = 1; break; } if (hit) { d = v; break; } } }
      // a wall or a bank above the water line
      const up = w.type(tx, ty - 1), urb = URBAN.has(up); if (urb && !wet(up) && (y & 15) < 10) { const q = y & 15; c = up === T.DECK ? ((x % 22) < 4 ? lv('umber', q < 2 ? 3 : 2) : lv('ink', 1)) : up === T.CLIFF ? dz('stone', 1.6, x, y) : q === 0 ? lv('stone', 5) : q === 9 ? lv('moss', 1) : (q % 5 === 0 || (x + ((q / 5) | 0) * 7) % 14 === 0) ? lv('stone', 1) : dz('stone', 2.4 - q * 0.09 + (hash((x + ((q / 5) | 0) * 7) / 14 | 0, q / 5 | 0, 5) - 0.5), x, y); out[j * CS + i] = c; continue; }
      c = F[k](x, y, d); any = true; mk[j * CS + i] = (255 << 24 | Math.round(clamp(d) * 255) << 8 | 255) >>> 0;
    } else {
      c = F[k](x, y, 1, tx, ty, w); const q = y & 15, p = x & 15;
      if (k === T.PAVE || k === T.BRICK || k === T.COBBLE || k === T.QUAY || k === T.PLAZA) { const dn = w.type(tx, ty + 1), up = w.type(tx, ty - 1); if (dn === T.ROAD && k !== T.ROAD) { if (q === 13) c = lv('stone', 5); else if (q === 14) c = lv('stone', 4); else if (q === 15) c = lv('stone', 1); } if (up === T.ROAD) { if (q === 0) c = lv('ink', 2); else if (q === 1) c = lv('stone', 5); else if (q === 2) c = lv('stone', 4); } if (wet(dn)) { if (q > 11) c = lv('stone', q === 12 ? 2 : q === 15 ? 5 : 4); } if (wet(up)) { if (q < 4) c = lv('stone', q === 0 ? 5 : q === 3 ? 1 : 4); } }
      else if (k === T.LAWN || k === T.GRASS || k === T.MEADOW) { const up = w.type(tx, ty - 1), lf = w.type(tx - 1, ty), rt = w.type(tx + 1, ty), dn = w.type(tx, ty + 1); if (isCity(tx, ty)) { if (URBAN.has(up) && q === 0 || URBAN.has(dn) && q === 15 || URBAN.has(lf) && p === 0 || URBAN.has(rt) && p === 15) c = lv('stone', 4); else if (URBAN.has(up) && q === 1) c = lv('leaf', 1); } }
      // contact shade under anything tall, and in alleys
      const ti2 = ty * W + tx; if (!w.so[ti2]) { let s = w.sd[ti2] ? 0.35 : 0; if (ty && w.so[ti2 - W] && !wet(w.type(tx, ty - 1)) && w.type(tx, ty - 1) !== T.CLIFF && q < 7) s = Math.max(s, 0.6 - q * 0.08); if (w.type(tx, ty - 1) === T.CLIFF && q < 9) s = Math.max(s, 0.6 - q * 0.06); if (w.so[ti2 - 1] && !wet(w.type(tx - 1, ty)) && w.type(tx - 1, ty) !== T.CLIFF && p < 7 && !w.sd[ti2]) s = Math.max(s, 0.5 - p * 0.06); if (s && bayer(x, y) < s * 1.4) c = dim(c); }
      if (k === T.SAND && !uni[ti]) { if (wet(typeAt(w, x, y + 7)) || wet(typeAt(w, x + 7, y)) || wet(typeAt(w, x - 7, y)) || wet(typeAt(w, x, y - 7))) c = dz('sand', 2.1 + (hash(x, y, 3) - 0.5) * 0.5, x, y); }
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

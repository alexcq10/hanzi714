// Paints the ground one chunk at a time. Every pixel blends its neighbours, so shores, paths and cliffs round off by themselves.
import { U32, RGB } from '../art/pal.js';
import { T, O } from './tiles.js';
import { hash, vnoise, fbm, bayer, clamp } from '../core/util.js';
import { canvas } from '../art/shape.js';

export const CS = 128; // chunk size in pixels
const FACE = 16;
const TUFT = [[[0, 0], [2, 0], [1, 1]], [[0, 0], [1, 1], [3, 0], [2, 1]], [[1, 0], [1, 1], [0, 1]], [[0, 1], [1, 0], [2, 1]]];
const tuft = (x, y, k, dens) => { const cx = Math.floor(x / 9), cy = Math.floor(y / 8), q = hash(cx, cy, k); if (q > dens) return 0; const ox = Math.floor(hash(cx, cy, k + 1) * 5), oy = Math.floor(hash(cx, cy, k + 2) * 5), lx = x - cx * 9 - ox, ly = y - cy * 8 - oy, s = TUFT[Math.floor(hash(cx, cy, k + 3) * 4)]; for (const a of s) if (a[0] === lx && a[1] === ly) return 1; return 0; };
const spk = (x, y, k, d) => hash(x, y, k) < d;

/** Colour of flat ground: [ramp, level]. */
export function ground(id, x, y, sh = 0) {
  const n = vnoise(x / 26, y / 26, id), b = bayer(x, y) - 0.5;
  switch (id) {
    case T.GRASS: { let l = n + b * 0.12 > 0.62 ? 4 : 3; if (tuft(x, y, 11, 0.42)) l--; else if (tuft(x, y, 21, 0.16)) l = Math.min(5, l + 1); return ['leaf', l]; }
    case T.WOODS: { let l = n + b * 0.14 > 0.56 ? 3 : 2; if (tuft(x, y, 12, 0.5)) l--; else if (tuft(x, y, 22, 0.14)) l++; if (spk(x >> 1, y >> 1, 41, 0.006)) return ['gold', 2]; return [l < 3 ? 'leaf' : 'leaf', l]; }
    case T.MUD: { let l = n + b * 0.2 > 0.55 ? 2 : 1; if (vnoise(x / 9, y / 5, 71) > 0.78) return ['teal', 1]; if (tuft(x, y, 13, 0.4)) l++; return ['moss', l]; }
    case T.SAND: { let l = n + b * 0.14 > 0.6 ? 4 : 3; if (spk(x, y, 42, 0.02)) l--; if (spk(x >> 1, y >> 1, 43, 0.002)) return ['rose', 4]; return ['sand', l]; }
    case T.DUNE: { const rip = Math.sin((y + Math.sin(x / 17) * 5 + vnoise(x / 20, y / 20, 5) * 14) * 0.62); let l = rip > 0.86 ? 4 : rip < -0.9 ? 2 : 3; if (n > 0.66 && l === 3) l = b > 0 ? 4 : 3; if (spk(x, y, 44, 0.006)) l = 2; return ['sand', l]; }
    case T.SNOW: { let l = n + b * 0.14 > 0.6 ? 4 : 4; if (vnoise(x / 13, y / 8, 73) + b * 0.1 > 0.72) l = 3; if (spk(x, y, 45, 0.005)) l = 5; if (tuft(x, y, 15, 0.1)) l = 2; return ['frost', l]; }
    case T.HIGH: { let l = n + b * 0.14 > 0.58 ? 3 : 2; if (tuft(x, y, 16, 0.4)) l--; else if (tuft(x, y, 26, 0.2)) l++; if (spk(x >> 1, y >> 1, 46, 0.008)) return ['stone', 3]; return ['moss', l]; }
    case T.NIGHT: { let l = n + b * 0.16 > 0.56 ? 2 : 1; if (tuft(x, y, 17, 0.36)) l++; if (spk(x, y, 47, 0.0025)) return ['teal', 4]; return ['violet', l]; }
    case T.PATH: { let l = n + b * 0.16 > 0.62 ? 4 : 3; if (spk(x >> 1, y, 48, 0.035)) l--; if (spk(x, y, 49, 0.012)) l = 5; return ['tan', l]; }
    case T.COBBLE: { const row = Math.floor(y / 6), xx = x + (row & 1) * 4 + (hash(row, 0, 2) * 3 | 0), cx = Math.floor(xx / 9), lx = xx - cx * 9, ly = y - row * 6; if (lx === 0 || ly === 0) return ['stone', 2]; let l = 3 + (hash(cx, row, 3) > 0.55 ? 1 : 0); if (ly === 1 || lx === 1) l = Math.min(5, l + 1); if (hash(cx, row, 4) > 0.9) return ['tan', l]; return ['stone', l]; }
    case T.BRIDGE: { const q = y % 5; if (q === 0) return ['umber', 0]; return ['umber', q === 1 ? 4 : hash(Math.floor(x / 11), Math.floor(y / 5), 7) > 0.7 ? 2 : 3]; }
    case T.ICE: { let l = 4; const s = (x + y * 2 + Math.floor(vnoise(x / 30, y / 30, 8) * 30)) % 37; if (s < 2 || s === 5) l = 5; else if (n + b * 0.2 > 0.6) l = 3; return ['frost', l]; }
    case T.DEEP: return ['tide', n + b * 0.2 > 0.6 ? 2 : 1];
    default: return ['tide', n + b * 0.2 > 0.34 ? 2 : 3];
  }
}
const ROCKY = ['earth', 'earth', 'moss', 'tan', 'tan', 'stone', 'stone', 'shade'];
const LIP = { [T.GRASS]: 'leaf', [T.WOODS]: 'leaf', [T.SNOW]: 'frost', [T.HIGH]: 'moss', [T.NIGHT]: 'violet', [T.MUD]: 'moss' };
const rank = [0, 1, 3, 9, 6, 8, 5, 4, 10, 8, 9, 7, 12, 2];

/** Finish a chunk in one go. */
export function paintChunk(w, cx, cy) { const j = paintJob(w, cx, cy); let r = j.next(); while (!r.done) r = j.next(); return r.value; }
/** Paint a chunk a few rows at a time, so walking never stutters. */
export function* paintJob(w, cx, cy) {
  const X0 = cx * CS, Y0 = cy * CS, cv = canvas(CS, CS), g = cv.getContext('2d'), im = g.createImageData(CS, CS), out = new Uint32Array(im.data.buffer);
  const mk = new Uint32Array(CS * CS); let anyWater = false;
  const tw = w.W, th = w.H, tid = (x, y) => w.t[clamp(y, 0, th - 1) * tw + clamp(x, 0, tw - 1)], hid = (x, y) => w.h[clamp(y, 0, th - 1) * tw + clamp(x, 0, tw - 1)];
  // height level per pixel with a margin above for cliff faces and beside for rims
  const M = FACE + 6, LW = CS + 4, LH = CS + M + 2, lv = new Uint8Array(LW * LH);
  for (let j = 0; j < LH; j++) { const py = Y0 + j - M, fy = (py + 0.5) / 16 - 0.5, iy = Math.floor(fy), wy = fy - iy; for (let i = 0; i < LW; i++) { const px = X0 + i - 2, fx = (px + 0.5) / 16 - 0.5, ix = Math.floor(fx), wx = fx - ix, a = hid(ix, iy), b = hid(ix + 1, iy), c = hid(ix, iy + 1), d = hid(ix + 1, iy + 1); if (a === b && b === c && c === d) { lv[j * LW + i] = a; continue; } const jit = (hash(px >> 1, py >> 1, 9) - 0.5) * 0.08; let L = 0; for (let k = 3; k > 0; k--) { const s = (a >= k ? (1 - wx) * (1 - wy) : 0) + (b >= k ? wx * (1 - wy) : 0) + (c >= k ? (1 - wx) * wy : 0) + (d >= k ? wx * wy : 0); if (s + jit > 0.5) { L = k; break; } } lv[j * LW + i] = L; } }
  let lo = 9, hi = 0; for (const q of lv) { if (q < lo) lo = q; if (q > hi) hi = q; } const flat = lo === hi; yield;
  const W4 = [0, 0, 0, 0], I4 = [0, 0, 0, 0];
  for (let j = 0; j < CS; j++) {
    if (j && !(j & 15)) yield;
    const py = Y0 + j, ty = py >> 4, fy = (py + 0.5) / 16 - 0.5, iy = Math.floor(fy), wy = fy - iy;
    for (let i = 0; i < CS; i++) {
      const px = X0 + i, tx = px >> 4, fx = (px + 0.5) / 16 - 0.5, ix = Math.floor(fx), wx = fx - ix;
      const li = (j + M) * LW + i + 2, L = lv[li]; let ramp, l, water = false, foam = 0;
      const oid = tx < tw && ty < th && tx >= 0 && ty >= 0 ? w.o[ty * tw + tx] : 0;
      // cliff face?
      let fd = 0; if (!flat) for (let d = 1; d <= FACE + 4; d++) if (lv[li - d * LW] > L) { fd = d; break; }
      if (oid === O.STAIRS) {
        const sy = py & 3, ux = px & 15, lft = w.o[ty * tw + tx - 1] !== O.STAIRS && ux < 2, rgt = w.o[ty * tw + tx + 1] !== O.STAIRS && ux > 13, R = 'stone';
        ramp = R; l = lft || rgt ? (py & 7 ? 3 : 2) : sy === 0 ? 5 : sy === 3 ? 1 : 3 + (hash(px >> 2, py >> 2, 5) > 0.7 ? 1 : 0); out[j * CS + i] = U32[ramp][l]; continue;
      }
      if (fd && fd <= FACE) {
        const rk = ROCKY[w.reg[clamp(ty, 0, th - 1) * tw + clamp(tx, 0, tw - 1)]], top = tid(tx, (py - fd) >> 4), lr = LIP[top], hang = lr ? 2 + Math.floor(hash(px >> 1, 0, 6) * 4) : 1;
        if (fd <= hang && lr) { ramp = lr; l = fd === hang ? 0 : fd === 1 ? 3 : 2; if (lr === 'frost') l += 1; } else {
          ramp = rk; const col = Math.floor((px + vnoise(px / 9, py / 14, 3) * 7) / 6), cl = hash(col, tx >> 2, 4), edgeC = Math.floor((px + 1 + vnoise((px + 1) / 9, py / 14, 3) * 7) / 6) !== col; l = 3 + (cl > 0.6 ? 1 : cl < 0.25 ? -1 : 0); const seam = (py + Math.floor(cl * 9)) % 8 === 0; if (edgeC) l = 1; else if (seam) l = Math.max(1, l - 1); if (fd <= hang + 1) l = Math.max(0, l - 2); if (fd > FACE - 3) l = Math.max(1, l - 1); if (fd === FACE) l = 0;
        }
        out[j * CS + i] = U32[ramp][clamp(l, 0, 5)]; continue;
      }
      // ground: strongest neighbour wins, higher rank creeps over lower
      const a = tid(ix, iy), b = tid(ix + 1, iy), c = tid(ix, iy + 1), d = tid(ix + 1, iy + 1); let id = a, edge = 0, other = a;
      if (a !== b || a !== c || a !== d) {
        I4[0] = a; I4[1] = b; I4[2] = c; I4[3] = d; W4[0] = (1 - wx) * (1 - wy); W4[1] = wx * (1 - wy); W4[2] = (1 - wx) * wy; W4[3] = wx * wy; let bw = -1, sw = -1, land = 0; const jit = (vnoise(px / 5, py / 5, 14) - 0.5) * 0.24;
        for (let k = 0; k < 4; k++) { let s = 0, dup = false; for (let m = 0; m < 4; m++) if (I4[m] === I4[k]) { if (m < k) dup = true; s += W4[m]; } if (dup) continue; if (I4[k] > 1) land += s; s += rank[I4[k]] * 0.004 + (I4[k] & 1 ? jit : -jit) * (I4[k] === T.BRIDGE || I4[k] === T.COBBLE ? 0 : 1); if (s > bw) { sw = bw; other = id; bw = s; id = I4[k]; } else if (s > sw) { sw = s; other = I4[k]; } }
        edge = bw - sw < 0.13 ? 1 : 0; if (id <= 1) foam = clamp(1 - land * 2);
      } else if (id <= 1) foam = 1;
      if (id <= 1) { water = true; [ramp, l] = ground(id, px, py); if (id === 1 && foam < 0.42) l = 3; let bank = 0; for (let q = 1; q <= 4 && !bank; q++) { const yy = py - q, f2 = (yy + 0.5) / 16 - 0.5, i2 = Math.floor(f2), w2 = f2 - i2, s = (tid(ix, i2) > 1 ? (1 - wx) * (1 - w2) : 0) + (tid(ix + 1, i2) > 1 ? wx * (1 - w2) : 0) + (tid(ix, i2 + 1) > 1 ? (1 - wx) * w2 : 0) + (tid(ix + 1, i2 + 1) > 1 ? wx * w2 : 0); if (s > 0.5) bank = q; } if (bank) { const tt = tid(tx, ty - 1); ramp = tt === T.BRIDGE ? 'umber' : tt === T.SNOW || tt === T.ICE ? 'frost' : tt === T.SAND || tt === T.DUNE ? 'sand' : 'earth'; l = bank === 4 ? 0 : bank === 1 ? 2 : 1; water = false; } }
      else { [ramp, l] = ground(id, px, py); if (edge && other > 1 && id !== T.BRIDGE) { if (rank[id] < rank[other]) l = Math.max(1, l - 1); else if (hash(px, py, 8) > 0.45 && (ramp === 'leaf' || ramp === 'moss')) l = Math.max(1, l - 1); } else if (edge && other <= 1 && id === T.SAND) l = 2; }
      // light on rims, shade beside and below the cliffs
      if (fd > FACE) l = Math.max(ramp === 'tide' ? 1 : 1, l - 1);
      else if (L && (lv[li - LW] < L || lv[li - 1] < L)) l = Math.min(5, l + 1); else if (L && (lv[li + 1] < L)) l = Math.max(1, l - 1);
      else if (lv[li - 1] > L || lv[li - 2] > L) l = Math.max(1, l - 1); else if (lv[li + 1] > L) l = 1;
      if (oid === O.FLOWER) { const v = w.v[ty * tw + tx], cols = ['rose', 'gold', 'frost', 'violet']; for (let q = 0; q < 3; q++) { const ox = 3 + Math.floor(hash(tx, ty, 30 + q) * 10), oy = 3 + Math.floor(hash(tx, ty, 33 + q) * 10), dx = (px & 15) - ox, dy = (py & 15) - oy; if (dx === 0 && dy === 0) { ramp = 'gold'; l = 4; } else if (Math.abs(dx) + Math.abs(dy) === 1) { ramp = cols[(v + q) & 3]; l = dy < 0 || dx < 0 ? 4 : 3; } else if (dx === 0 && dy === 2) { ramp = 'leaf'; l = 1; } } }
      out[j * CS + i] = U32[ramp][l];
      if (water) { anyWater = true; mk[j * CS + i] = (255 << 24 | 0 << 16 | Math.round(clamp(foam) * 255) << 8 | 255) >>> 0; }
    }
  }
  g.putImageData(im, 0, 0); let mask = null; if (anyWater) { mask = canvas(CS, CS); const g2 = mask.getContext('2d'), m2 = g2.createImageData(CS, CS); new Uint32Array(m2.data.buffer).set(mk); g2.putImageData(m2, 0, 0); }
  return { c: cv, m: mask };
}

/** Small map picture, one pixel per tile. */
export function paintMini(w, seen) {
  const cv = canvas(w.W, w.H), g = cv.getContext('2d'), im = g.createImageData(w.W, w.H), out = new Uint32Array(im.data.buffer);
  const C = [['tide', 1], ['tide', 2], ['sand', 3], ['leaf', 3], ['tan', 4], ['leaf', 2], ['moss', 1], ['sand', 3], ['frost', 4], ['moss', 2], ['violet', 2], ['stone', 4], ['umber', 3], ['frost', 3]];
  for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) { const i = y * w.W + x, o = w.o[i]; let [r, l] = C[w.t[i]]; if (o === O.TREE) { l = Math.max(0, l - 1); if (r === 'frost') { r = 'pine'; l = 2; } } else if (o === O.SOLID) { r = 'ember'; l = 2; } else if (w.t[i] > 1) l = clamp(l + (w.h[i] > 1 ? 1 : 0), 0, 5); if (y && w.h[i - w.W] > w.h[i]) { r = 'earth'; l = 1; } if (seen && !seen(x, y)) { const f = fbm(x / 7, y / 7, 3) + bayer(x, y) * 0.16 > 0.58; r = 'ink'; l = f ? 2 : 1; } out[i] = U32[r][l]; }
  g.putImageData(im, 0, 0); return cv;
}

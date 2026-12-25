// Pixel sprites from shapes. Creatures are described as ellipses, limbs and polygons in a 64x64 space;
// this turns them into shaded, outlined pixel art at whatever size a scene needs.
import { U32, RAMPS } from './pal.js';
import { bayer, clamp, hash } from '../core/util.js';

export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
const D2R = Math.PI / 180, skins = ['skin', 'tan', 'umber', 'frost'].map(k => RAMPS.indexOf(k));

/** Shape builders. Options: g group, r rotation in degrees, l level offset, in clip to what is below, flat fixed level, ne no edge. */
export const e = (x, y, rx, ry, ramp, o = {}) => ({ k: 'e', x, y, rx, ry, ramp, ...o });
export const c = (x, y, r1, x2, y2, r2, ramp, o = {}) => ({ k: 'c', x, y, r1, x2, y2, r2, ramp, ...o });
export const p = (s, ramp, o = {}) => ({ k: 'p', pts: s.split(' ').map(q => q.split(',').map(Number)), ramp, ...o });
export const eye = (x, y, s = 2, o = {}) => ({ k: 'eye', x, y, s, ...o });
export const mouth = (x, y, m = 'smile', o = {}) => ({ k: 'mouth', x, y, m, ...o });
export const dot = (x, y, ramp, l = 3, s = 1, o = {}) => ({ k: 'dot', x, y, ramp, lv: l, s, ...o });

function pose(q, f, def) {
  const g = q.g || 'b', br = [0, 0.5, 1, 0.5][f & 3], sw = [0, 1, 0, -1][f & 3];
  let rot = 0, dx = 0, dy = 0, sy = 1; const pv = (def.pv && def.pv[g]) || [32, 60];
  if (def.fly) dy -= [0, 1, 2, 1][f & 3];
  if (g === 'b' || g === 'h') { sy = 1 - 0.022 * br; if (g === 'h') dy += br * 0.9; }
  else if (g === 'w') rot = (def.flap || 16) * sw; else if (g === 'v') rot = -(def.flap || 16) * sw;
  else if (g === 't') rot = 7 * sw; else if (g === 'u') rot = -7 * sw; else if (g === 'f') { dx = sw * 0.9; dy = -br * 1.4; }
  const cs = Math.cos(rot * D2R), sn = Math.sin(rot * D2R);
  const T = (x, y) => { const a = x - pv[0], b = (y - pv[1]) * (g === 'b' || g === 'h' ? sy : 1); return [pv[0] + a * cs - b * sn + dx, pv[1] + a * sn + b * cs + dy]; };
  const o = { ...q };
  if (q.k === 'p') o.pts = q.pts.map(a => T(a[0], a[1])); else { [o.x, o.y] = T(q.x, q.y); if (q.k === 'c') [o.x2, o.y2] = T(q.x2, q.y2); if (q.k === 'e') { o.r = (q.r || 0) + rot; } }
  return o;
}

/** Rasterise one frame. S = pixels per design unit. Returns {canvas, ox, oy}: ox,oy = where design point (32,60) landed. */
export function raster(def, S = 1, f = 0, opt = {}) {
  const pad = 3, W = Math.ceil(64 * S) + pad * 2 + (def.wide || 0) * S * 2 | 0, H = Math.ceil(64 * S) + pad * 2 + (def.tall || 0) * S | 0, n = W * H;
  const X0 = pad + (def.wide || 0) * S, Y0 = pad + (def.tall || 0) * S;
  const ramp = new Int8Array(n).fill(-1), lev = new Uint8Array(n), mask = new Uint8Array(n);
  const stamps = [];
  for (const q0 of def.parts) {
    const q = pose(q0, f, def); if (q.k === 'eye' || q.k === 'mouth' || q.k === 'dot') { if (q.big && S < 0.7) continue; stamps.push(q); continue; }
    const ri = RAMPS.indexOf(q.ramp); let x0, x1, y0, y1, test;
    if (q.k === 'e') {
      const a = (q.r || 0) * D2R, ca = Math.cos(a), sa = Math.sin(a), m = Math.max(q.rx, q.ry); x0 = q.x - m; x1 = q.x + m; y0 = q.y - m; y1 = q.y + m;
      test = (x, y) => { const dx = x - q.x, dy = y - q.y, u = (dx * ca + dy * sa) / q.rx, v = (-dx * sa + dy * ca) / q.ry, d = u * u + v * v; if (d > 1) return null; const nx = u * ca - v * sa, ny = u * sa + v * ca; return [nx, ny, Math.sqrt(1 - d)]; };
    } else if (q.k === 'c') {
      const m = Math.max(q.r1, q.r2); x0 = Math.min(q.x, q.x2) - m; x1 = Math.max(q.x, q.x2) + m; y0 = Math.min(q.y, q.y2) - m; y1 = Math.max(q.y, q.y2) + m; const vx = q.x2 - q.x, vy = q.y2 - q.y, L = vx * vx + vy * vy || 1;
      test = (x, y) => { const t = clamp(((x - q.x) * vx + (y - q.y) * vy) / L), r = q.r1 + (q.r2 - q.r1) * t, dx = (x - q.x - vx * t) / r, dy = (y - q.y - vy * t) / r, d = dx * dx + dy * dy; return d > 1 ? null : [dx, dy, Math.sqrt(1 - d)]; };
    } else {
      const pt = q.pts; x0 = Math.min(...pt.map(a => a[0])); x1 = Math.max(...pt.map(a => a[0])); y0 = Math.min(...pt.map(a => a[1])); y1 = Math.max(...pt.map(a => a[1])); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2 || 1, hh = (y1 - y0) / 2 || 1;
      test = (x, y) => { let c2 = false; for (let i = 0, j = pt.length - 1; i < pt.length; j = i++) { const a = pt[i], b = pt[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c2 = !c2; } if (!c2) return null; const u = (x - cx) / hw * 0.75, v = (y - cy) / hh * 0.75; return [u, v, Math.sqrt(Math.max(0.1, 1 - u * u - v * v))]; };
    }
    const ax = clamp(Math.floor(x0 * S + X0) - 1, 1, W - 2), bx = clamp(Math.ceil(x1 * S + X0) + 1, 1, W - 2), ay = clamp(Math.floor(y0 * S + Y0) - 1, 1, H - 2), by = clamp(Math.ceil(y1 * S + Y0) + 1, 1, H - 2);
    mask.fill(0);
    for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) {
      const i = y * W + x; if (q.in && ramp[i] < 0) continue; if (q.on && ramp[i] !== RAMPS.indexOf(q.on)) continue; if (def.clip && (y - Y0) / S > def.clip) continue; const N = test((x + 0.5 - X0) / S, (y + 0.5 - Y0) / S); if (!N) continue; mask[i] = 1; let v;
      if (q.flat !== undefined) v = q.flat; else { const d = -0.48 * N[0] - 0.68 * N[1] + 0.55 * N[2]; v = 2.05 + d * 1.75 + (q.l || 0); if (q.tex === 'leaf') { const ry = Math.floor(y / 3), h = hash(Math.floor((x + (ry & 1) * 2) / 4), ry, q.x | 0); v += (h - 0.5) * 1.7; } else if (q.tex === 'bark') v += (hash(x >> 1, y >> 3) - 0.5) * 1.3; else if (q.tex === 'rock') v += (hash(x >> 2, y >> 2) - 0.5) * 0.9; v = Math.floor(v + (bayer(x, y) - 0.5) * 0.55 + 0.5); v = clamp(v, 1, 5); if (N[2] < 0.32 && N[0] + N[1] > 0.2) v = Math.min(v, 1 + (q.l > 0 ? 1 : 0)); }
      ramp[i] = ri; lev[i] = clamp(v, 0, 5);
    }
    if (!q.in && !q.ne) for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) { const i = y * W + x; if (mask[i] || ramp[i] < 0) continue; if (mask[i - 1] || mask[i + 1] || mask[i - W] || mask[i + W]) lev[i] = Math.min(lev[i], def.soft && skins.includes(ramp[i]) ? 2 : 1); }
  }
  const cv = canvas(W, H), g = cv.getContext('2d'), im = g.createImageData(W, H), d = new Uint32Array(im.data.buffer), U = RAMPS.map(k => U32[k]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (ramp[i] >= 0) { d[i] = U[ramp[i]][lev[i]]; continue; } if (opt.noOutline) continue; let r = -1;
    if (y > 0 && ramp[i - W] >= 0) r = ramp[i - W]; else if (x > 0 && ramp[i - 1] >= 0) r = ramp[i - 1]; else if (x < W - 1 && ramp[i + 1] >= 0) r = ramp[i + 1]; else if (y < H - 1 && ramp[i + W] >= 0) r = ramp[i + W]; if (r >= 0) d[i] = U[r][0];
  }
  const put = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) d[y * W + x] = v; };
  for (const q of stamps) {
    const x = Math.round(q.x * S + X0), y = Math.round(q.y * S + Y0), I = U32.ink;
    if (q.k === 'dot') { const w = Math.max(1, Math.round(q.s * S)), h = Math.max(1, Math.round((q.h || q.s) * S)); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i - (w >> 1), y + j - (h >> 1), U32[q.ramp][q.lv]); }
    else if (q.k === 'eye') {
      const w = Math.max(1, Math.round((q.s + 1) * S * (q.w || 1))), h = Math.max(S < 0.6 ? 2 : 2, Math.round((q.s + 2.2) * S * (q.h || 1))), L = x - (w >> 1), T = y - (h >> 1);
      if (opt.blink || q.shut) { for (let i = 0; i < w; i++) put(L + i, T + h - 2 + (i === 0 || i === w - 1 ? 0 : 1), I[0]); continue; }
      const gl = q.glow; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (w > 2 && h > 3 && (i === 0 || i === w - 1) && (j === 0 || j === h - 1)) continue; put(L + i, T + j, gl ? U32[gl][j < h / 2 ? 4 : 5] : j >= h - Math.max(1, h * 0.34 | 0) && w > 2 && i > 0 && i < w - 1 ? U32[q.c || 'tide'][2] : I[0]); }
      if (gl) { if (w > 2) for (let j = 1; j < h - 1; j++) put(L + (w >> 1), T + j, I[0]); } else if (w > 2) { const s = Math.max(1, Math.round(w * 0.4)); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) put(L + 1 - (w < 4 ? 1 : 0) + i, T + 1 - (h < 5 ? 1 : 0) + j, I[7]); }
      if (q.mad) for (let i = -1; i < w + 1; i++) put(L + i, T - 1 + Math.round((q.mad > 0 ? i : w - i) * 0.45 * Math.abs(q.mad)) - 1, I[0]);
    } else { const s = Math.max(1, Math.round(S)), M = { smile: [[-2, 0], [-1, 1], [0, 1], [1, 1], [2, 0]], cat: [[-2, 0], [-1, 1], [0, 0], [1, 1], [2, 0]], flat: [[-1, 0], [0, 0], [1, 0]], frown: [[-2, 1], [-1, 0], [0, 0], [1, 0], [2, 1]], o: [[0, 0], [1, 0], [0, 1], [1, 1]] }[q.m]; for (const [a, b] of M) for (let j = 0; j < 1; j++) for (let i = 0; i < s; i++) put(x + a * s + i, y + b * (s > 1 ? 1 : 1) + j, I[0]); if (q.fang) { put(x - s, y + 2, I[7]); put(x + 2 * s, y + 2, I[7]); } if (q.tongue) for (let i = 0; i < 2 * s; i++) { put(x + i, y + 2, U32.rose[3]); put(x + i, y + 3, U32.rose[2]); } }
  }
  g.putImageData(im, 0, 0);
  return { c: cv, ox: Math.round(32 * S + X0), oy: Math.round(60 * S + Y0), w: W, h: H };
}

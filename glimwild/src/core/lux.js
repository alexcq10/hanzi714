// Form and shadow. Every sprite gets a hidden twin that says which way each of its pixels faces and how far
// off the ground it is, and a flat silhouette that can be laid along the ground. The screen shader does the rest.
import { canvas } from '../art/shape.js';

const NM = new WeakMap(), SIL = new WeakMap();
let left = 0;
/** Working a shape out takes a moment, so only so much of it is done in one frame. */
export const allow = ms => { left = ms; };

let D = new Float32Array(0), Z = D, L = D, T = D;
/** Red and green: which way a pixel faces. Blue: height above the foot, with the top bit set on things too big to be shaded by their neighbours. */
export function normalOf(c, oy, big) {
  let n = NM.get(c); if (n !== undefined) return n; if (left <= 0) return null; const t0 = performance.now(), w = c.width, h = c.height, N = w * h;
  const px = c.px || new Uint32Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer); c.px = null;
  if (D.length < N) { D = new Float32Array(N); Z = new Float32Array(N); L = new Float32Array(N); T = new Float32Array(N); } let full = 0;
  for (let i = 0; i < N; i++) { const p = px[i], on = p >>> 24 > 90; D[i] = on ? 99 : 0; if (on) { full++; const l = ((p & 255) * 0.3 + (p >> 8 & 255) * 0.55 + (p >> 16 & 255) * 0.15) / 255; L[i] = l < 0.13 ? 0.36 : l; } else L[i] = 0; }
  // pixel dithering is texture, not form, so smooth it away before reading any relief from it
  for (let y = 0, i = 0; y < h; y++) { let a = 0; for (let x = 0; x < w; x++, i++) { const v = L[i], r = x < w - 1 ? L[i + 1] : 0; T[i] = D[i] ? (v * 2 + (a || v) + (r || v)) / 4 : 0; a = v; } } for (let i = 0; i < N; i++) if (D[i]) { const v = T[i], u = i >= w ? T[i - w] : 0, b = i + w < N ? T[i + w] : 0; L[i] = (v * 2 + (u || v) + (b || v)) / 4; }
  // distance to the nearest edge, there and back
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (D[i]) { const a = x ? D[i - 1] + 1 : 1, b = y ? D[i - w] + 1 : 1, e = x && y ? D[i - w - 1] + 1.4 : 1, f = y && x < w - 1 ? D[i - w + 1] + 1.4 : 1.4; D[i] = Math.min(D[i], a, b, e, f); }
  for (let y = h - 1, i = N - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--, i--) if (D[i]) { const a = x < w - 1 ? D[i + 1] + 1 : 1, b = y < h - 1 ? D[i + w] + 1 : 99, e = y < h - 1 && x < w - 1 ? D[i + w + 1] + 1.4 : 99, f = y < h - 1 && x ? D[i + w - 1] + 1.4 : 99; D[i] = Math.min(D[i], a, b, e, f); }
  const block = w > 60 && full / N > 0.78, R = block ? 3 : Math.max(3, Math.min(11, Math.min(w, h) * 0.34)), rel = block ? 1.5 : 2.6;
  for (let i = 0; i < N; i++) if (D[i]) { const k = 1 - Math.min(D[i], R) / R; Z[i] = Math.sqrt(1 - k * k) * R * (block ? 0.7 : 0.9) + L[i] * rel; } else Z[i] = 0;
  n = canvas(w, h); const g = n.getContext('2d'), im = g.createImageData(w, h), o = new Uint32Array(im.data.buffer), foot = Math.min(oy ?? h - 1, h - 1), at = (x, y) => { const i = y * w + x; return D[i] ? Z[i] : 0; };
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (D[i]) {
    const xa = x ? x - 1 : x, xb = x < w - 1 ? x + 1 : x, ya = y ? y - 1 : y, yb = y < h - 1 ? y + 1 : y; let nx = -(at(xb, y) * 2 + at(xb, ya) + at(xb, yb) - at(xa, y) * 2 - at(xa, ya) - at(xa, yb)) / 8, ny = -(at(x, yb) * 2 + at(xa, yb) + at(xb, yb) - at(x, ya) * 2 - at(xa, ya) - at(xb, ya)) / 8; if (y >= h - 2) ny = 0; const q = 0.92 / Math.sqrt(nx * nx + ny * ny + 0.85); nx *= q; ny *= q;
    const up = Math.max(0, Math.min(126, foot - y)); o[i] = (255 << 24 | (big ? 128 + up : up) << 16 | Math.round(128 + ny * 126) << 8 | Math.round(128 + nx * 126)) >>> 0;
  }
  g.putImageData(im, 0, 0); NM.set(c, n); left -= performance.now() - t0; return n;
}
/** The outline of a sprite, filled in one colour. */
export function silOf(c, col) {
  let m = SIL.get(c); if (!m) SIL.set(c, m = {}); if (m[col]) return m[col]; const s = canvas(c.width, c.height), g = s.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, s.width, s.height); return m[col] = s;
}

// ── the sun ──
const lerp = (a, b, k) => a + (b - a) * k, mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
const UP = 5.5, DOWN = 20;
/** Where the light comes from at a given hour, what colour it is, and what colour it leaves behind. */
export function sunAt(h, dull = 0) {
  if (h > UP && h < DOWN) {
    const t = (h - UP) / (DOWN - UP), e = Math.sin(t * Math.PI), low = 1 - cl((e - 0.2) / 0.5), k = cl((h - UP) / 1.1) * cl((DOWN - h) / 0.9) * (1 - dull), sx = lerp(-1.02, 1.02, t), sy = lerp(0.5, 0.3, e);
    return { dir: [sx, sy], k, low, shade: mix([0.60, 0.61, 0.86], h > 12 ? [0.60, 0.47, 0.76] : [0.58, 0.57, 0.84], low), warm: mix([1.13, 1.09, 0.96], h > 12 ? [1.36, 1.10, 0.74] : [1.28, 1.13, 0.86], low), shaft: low * k, tint: h > 12 ? [1, 0.68, 0.34] : [1, 0.86, 0.6], day: 1 };
  }
  const k = cl(h > 12 ? (h - DOWN) / 1 : (UP - h) / 0.8) * (1 - dull * 0.7);
  return { dir: [0.62, 0.36], k: k * 0.72, low: 0, shade: [0.55, 0.60, 0.84], warm: [1.12, 1.26, 1.42], shaft: 0, tint: [0.5, 0.6, 1], day: 0 };
}

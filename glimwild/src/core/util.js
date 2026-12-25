// Small maths and random helpers shared by everything.
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const sign = v => v > 0 ? 1 : v < 0 ? -1 : 0;
export const TAU = Math.PI * 2;
export const smooth = t => t * t * (3 - 2 * t);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Seeded generator. Call it for 0..1; helpers hang off it. */
export function rng(seed) {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.int = (a, b) => a + Math.floor(f() * (b - a + 1));
  f.pick = a => a[Math.floor(f() * a.length)];
  f.range = (a, b) => a + f() * (b - a);
  f.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return f;
}
export const R = rng((Date.now() ^ 0x5bd1e995) >>> 0);

/** Integer hash to 0..1, stable for a position. */
export const hash = (x, y, k = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(k | 0, 2147483647 ^ 0x2545f491); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function vnoise(x, y, k = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi);
  return lerp(lerp(hash(xi, yi, k), hash(xi + 1, yi, k), u), lerp(hash(xi, yi + 1, k), hash(xi + 1, yi + 1, k), u), v);
}
export const fbm = (x, y, k = 0, o = 4) => { let a = 0.5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x, y, k + i * 17); n += a; a *= 0.5; x = x * 2.03 + 11.3; y = y * 2.03 + 7.1; } return s / n; };

/** 4x4 ordered dither threshold, 0..1. */
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
export const ease = { out: t => 1 - (1 - t) ** 3, in: t => t * t * t, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, inout: smooth, bounce: t => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + 0.75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + 0.9375 : n * (t -= 2.625 / d) * t + 0.984375; } };

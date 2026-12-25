// Small, seedable, dependency-free noise used by the baker and the game.
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function hash2(x, y, s = 0) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const G2 = []; for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2; G2.push(Math.cos(a), Math.sin(a)); }
function g(ix, iy, fx, fy, s) { let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); const k = ((h ^ (h >>> 16)) & 63) << 1; return G2[k] * fx + G2[k + 1] * fy; }
export function noise(x, y, s = 0) { // gradient noise, about -1..1
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = g(ix, iy, fx, fy, s), b = g(ix + 1, iy, fx - 1, fy, s), c = g(ix, iy + 1, fx, fy - 1, s), d = g(ix + 1, iy + 1, fx - 1, fy - 1, s);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 1.5;
}
export function fbm(x, y, o = 5, s = 0, l = 2.02, gn = 0.5) { let a = 1, t = 0, n = 0; for (let i = 0; i < o; i++) { t += a * noise(x, y, s + i); n += a; a *= gn; const nx = x * l * 0.8 - y * l * 0.6; y = x * l * 0.6 + y * l * 0.8; x = nx; } return t / n; }
export function ridged(x, y, o = 5, s = 0) { let a = 1, t = 0, n = 0, w = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(noise(x, y, s + i)); r *= r; t += a * r * w; n += a; w = Math.min(1, r * 1.6); a *= 0.5; const nx = x * 1.62 - y * 1.2; y = x * 1.2 + y * 1.62; x = nx; } return t / n; }

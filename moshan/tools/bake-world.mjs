// Offline world baker. Run with: node tools/bake-world.mjs
// Sculpts the terrain, runs hydraulic erosion, bakes occlusion and sun-horizon maps,
// and writes the PNGs the game streams at start-up.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { WORLD, HALF, HRES, HMIN, HMAX, REGIONS, POI, RIVERS, LAKE, PATHS, clamp, lerp, smooth, regionWeight } from '../src/world/layout.js';
import { noise, fbm, ridged, hash2, rng } from '../src/core/noise.js';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../assets');
const N = HRES, S = WORLD / N, t0 = Date.now();
const log = m => isMainThread && console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', m);
const M = N / 2, MS = S * 2;
const shared = isMainThread ? { H: new SharedArrayBuffer(N * N * 4), h1: new SharedArrayBuffer(M * M * 4), ao: new SharedArrayBuffer(M * M * 4) } : workerData.shared;
const H = new Float32Array(shared.H), h1 = new Float32Array(shared.h1), m1 = new Uint8Array(shared.ao);
// Runs one row-parallel stage across all cores.
const parallel = (stage, rows) => { const n = Math.min(8, availableParallelism()); return Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok, bad) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { shared, stage, from: i, step: n, rows } }); w.on('error', bad); w.on('exit', c => c ? bad(new Error('worker exit ' + c)) : ok()); }))); };
const X = i => (i + 0.5) * S - HALF;

// ---------- helpers ----------
function curve(pts, step = 4) { // Catmull-Rom resample; carries every component
  const out = [], n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    const L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), k = Math.max(2, Math.round(L / step));
    for (let j = 0; j < k; j++) { const t = j / k; out.push(p1.map((_, c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t))); }
  }
  out.push(pts[n - 1].slice()); return out;
}
function stampLine(pts, R, fn) { // calls fn(index, distance, interpolated point) once per texel with the nearest point on the line
  const D = new Float32Array(N * N).fill(1e9), P = new Float32Array(N * N);
  for (let s = 0; s < pts.length - 1; s++) {
    const a = pts[s], b = pts[s + 1], dx = b[0] - a[0], dz = b[1] - a[1], LL = dx * dx + dz * dz || 1;
    const x0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - R + HALF) / S)), x1 = Math.min(N - 1, Math.ceil((Math.max(a[0], b[0]) + R + HALF) / S));
    const z0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - R + HALF) / S)), z1 = Math.min(N - 1, Math.ceil((Math.max(a[1], b[1]) + R + HALF) / S));
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
      const px = X(i), pz = X(j), t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / LL, 0, 1), d = Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t), k = j * N + i;
      if (d < D[k]) { D[k] = d; P[k] = s + t; }
    }
  }
  for (let k = 0; k < N * N; k++) if (D[k] < R) { const s = Math.min(pts.length - 2, Math.floor(P[k])), t = P[k] - s; fn(k, D[k], c => lerp(pts[s][c], pts[s + 1][c], t)); }
}
const smax = (a, b, k) => { const h = clamp(0.5 + 0.5 * (a - b) / k, 0, 1); return lerp(b, a, h) + k * h * (1 - h); };

// ---------- towers: karst columns and sugarloaf hills ----------
function towers(x, z, cell, seed, dens, prof) {
  let best = -1e9; const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const a = cx + i, b = cz + j, px = (a + 0.5 + (hash2(a, b, seed) - 0.5) * 0.72) * cell, pz = (b + 0.5 + (hash2(a, b, seed + 1) - 0.5) * 0.72) * cell;
    const q = dens(px, pz); if (hash2(a, b, seed + 2) > q) continue;
    best = Math.max(best, prof(Math.hypot(x - px, z - pz), hash2(a, b, seed + 3), hash2(a, b, seed + 4), px, pz, q));
  }
  return best;
}
const nearPOI = (x, z, pad) => { for (const k in POI) { const p = POI[k]; if (Math.hypot(x - p.x, z - p.z) < p.r + p.f * 0.6 + pad) return true; } return false; };
const pathPts = PATHS.map(p => curve(p, 12)).flat();
const nearPath = (x, z, d) => { for (const p of pathPts) if (Math.abs(p[0] - x) < d && Math.abs(p[1] - z) < d && Math.hypot(p[0] - x, p[1] - z) < d) return true; return false; };
const riverPts = RIVERS.map(p => curve(p, 12)).flat();
const nearRiver = (x, z, d) => { for (const p of riverPts) if (Math.hypot(p[0] - x, p[1] - z) < d + p[2]) return true; return Math.hypot((x - LAKE.x) / (LAKE.rx + d), (z - LAKE.z) / (LAKE.rz + d)) < 1; };
const densMemo = new Map();
const memo = (tag, x, z, f) => { const k = tag + Math.round(x * 4) + ',' + Math.round(z * 4); let v = densMemo.get(k); if (v === undefined) densMemo.set(k, v = f()); return v; };

const sculptRow = j => { for (let i = 0; i < N; i++) {
  const x0 = X(i), z0 = X(j);
  const wx = fbm(x0 / 210, z0 / 210, 3, 11) * 46, wz = fbm(x0 / 210, z0 / 210, 3, 23) * 46, x = x0 + wx, z = z0 + wz;
  const w = REGIONS.map((_, k) => regionWeight(k, x, z)), [vale, , bam, map, pil, sto, spi] = w;
  let h = 17 + 15 * fbm(x / 360, z / 360, 4, 1) + 6 * fbm(x / 95, z / 95, 4, 5);
  h += bam * (26 + 34 * (0.5 + 0.5 * fbm(x / 170, z / 170, 4, 31)));
  h += map * (48 + 118 * Math.pow(ridged(x / 420, z / 420, 5, 41), 1.4));
  h += sto * (56 + 150 * Math.pow(ridged(x / 300 + 3, z / 300, 6, 51), 1.7));
  if (sto > 0) { const st = 19, q = h / st, f = Math.floor(q), fr = q - f; h = lerp(h, (f + smooth(0.32, 0.86, fr)) * st, sto * 0.62); } // storm crags break into ledges
  h = lerp(h, 6 + 9 * fbm(x / 120, z / 120, 4, 61), pil);
  h = lerp(h, 13 + 7 * fbm(x / 150, z / 150, 3, 71), vale * 0.72);
  // the northern range that carries the skyline
  const north = smooth(-430, -900, z) * (1 - smooth(480, 980, Math.abs(x - 40)));
  h += north * (60 + 210 * Math.pow(ridged(x / 460 + 9, z / 460, 6, 81), 1.5));
  const ds = Math.hypot(x0 - 50, (z0 + 905) * 1.05), pk = Math.exp(-Math.pow(ds / 205, 1.55));
  h += pk * (250 + 60 * ridged(x / 150, z / 150, 5, 91));
  const horns = [[-70, -1010, 545, 74], [170, -1025, 560, 82], [40, -1070, 598, 96], [235, -905, 470, 66], [-130, -900, 486, 66]];
  for (const [hx, hz, hh, hr] of horns) { const d = Math.hypot(x0 + wx * 0.5 - hx, z0 + wz * 0.5 - hz) / hr; h = smax(h, hh * Math.exp(-Math.pow(d, 1.35) * 0.52) + 22 * ridged(x / 70, z / 70, 4, 97) - 14, 26); }
  // columns
  if (pil > 0.02) {
    const c = towers(x0 + fbm(x0 / 26, z0 / 26, 3, 101) * 7, z0 + fbm(x0 / 26, z0 / 26, 3, 107) * 7, 82, 201, (px, pz) => memo('p', px, pz, () => regionWeight(4, px, pz) * (nearPath(px, pz, 20) || Math.hypot(px - POI.pillar.x, pz - POI.pillar.z) < 64 ? 0 : 0.86)),
      (d, a, b, px, pz, q) => { const R = 15 + 21 * a * a + 5, T = (96 + 190 * b) * (0.55 + 0.45 * q); const s = smooth(R * 1.42, R * 0.78, d); return T * Math.pow(s, 0.62) - 6 + 7 * s * fbm(px + d / 9, pz, 2, 7); });
    h = smax(h, c, 5);
  }
  const loaf = towers(x0 + fbm(x0 / 40, z0 / 40, 3, 111) * 10, z0 + fbm(x0 / 40, z0 / 40, 3, 117) * 10, 172, 301, (px, pz) => memo('l', px, pz, () => {
      if (nearPOI(px, pz, 62) || nearPath(px, pz, 58) || nearRiver(px, pz, 40)) return 0;
      if (Math.max(Math.abs(px), Math.abs(pz)) > 1150) return 0;
      const r = Math.hypot(px, pz); if (regionWeight(4, px, pz) > 0.3 || regionWeight(6, px, pz) > 0.2 || regionWeight(5, px, pz) > 0.4) return 0;
      return r > 1010 ? 0.5 : 0.5 + 0.2 * regionWeight(1, px, pz); }),
    (d, a, b, px, pz) => { const an = a * 6.283, ex = (x0 - px) * Math.cos(an) + (z0 - pz) * Math.sin(an), R = (30 + 34 * a) * (1 + 0.5 * b * Math.abs(ex) / (d + 1)), T = 62 + 120 * b * b + 40 * a, q = d / R; return q > 1.35 ? -1e9 : T * Math.pow(Math.max(0, 1 - Math.pow(q / 1.35, 2.6)), 0.72) - 4; });
  // coastline
  const e = Math.max(Math.abs(x0), Math.abs(z0)) * 0.3 + Math.hypot(x0, z0) * 0.7 + 118 * fbm(x0 / 330, z0 / 330, 5, 121);
  const sea = smooth(1040, 1190, e); h = lerp(h, -26, sea);
  const rim = smooth(1255, 1205, Math.max(Math.abs(x0), Math.abs(z0))); if (loaf > 0) h = smax(h, lerp(-26, loaf, rim), 9);
  H[j * N + i] = h;
} };

const at = (i, j) => h1[clamp(j, 0, M - 1) * M + clamp(i, 0, M - 1)], atF = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; return at(i, j) * (1 - a) * (1 - b) + at(i + 1, j) * a * (1 - b) + at(i, j + 1) * (1 - a) * b + at(i + 1, j + 1) * a * b; };
const dirs = []; for (let a = 0; a < 12; a++) dirs.push([Math.cos(a / 12 * 6.2832), Math.sin(a / 12 * 6.2832)]);
const lightRow = j => { for (let i = 0; i < M; i++) {
  const k = j * M + i, h = h1[k]; let ao = 0;
  for (const [dx, dz] of dirs) { let m = 0; for (let s = 1.5; s < 70; s *= 1.6) m = Math.max(m, (atF(i + dx * s, j + dz * s) - h) / (s * MS)); ao += 1 - m / Math.sqrt(1 + m * m); }
  let he = 0, hw = 0; for (let s = 1.5; s < 420; s += Math.max(1, s * 0.045)) { he = Math.max(he, (atF(i + s, j) - h - 0.4) / (s * MS)); hw = Math.max(hw, (atF(i - s, j) - h - 0.4) / (s * MS)); }
  m1[k * 4] = clamp(ao / 12, 0, 1) * 255; m1[k * 4 + 1] = Math.atan(he) / (Math.PI / 2) * 255; m1[k * 4 + 2] = Math.atan(hw) / (Math.PI / 2) * 255;
} };

if (!isMainThread) { const f = { sculpt: sculptRow, light: lightRow }[workerData.stage]; for (let j = workerData.from; j < workerData.rows; j += workerData.step) f(j); process.exit(0); }
log('sculpting');
await parallel('sculpt', N);

// ---------- hydraulic erosion ----------
log('eroding');
{
  const R = rng(777), inertia = 0.06, cap = 5.5, minS = 0.012, ero = 0.32, dep = 0.28, evap = 0.018, grav = 5, brush = [];
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const w = Math.max(0, 3.2 - Math.hypot(i, j)); if (w) brush.push([j * N + i, w]); }
  const bs = brush.reduce((a, b) => a + b[1], 0); brush.forEach(b => b[1] /= bs);
  for (let n = 0; n < 1150000; n++) {
    let x = 4 + R() * (N - 9), y = 4 + R() * (N - 9), dx = 0, dy = 0, sp = 1, wa = 1, sed = 0;
    for (let s = 0; s < 54; s++) {
      const ix = x | 0, iy = y | 0, fx = x - ix, fy = y - iy, k = iy * N + ix, a = H[k], b = H[k + 1], c = H[k + N], d = H[k + N + 1];
      const gx = (b - a) * (1 - fy) + (d - c) * fy, gy = (c - a) * (1 - fx) + (d - b) * fx, h = a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy;
      if (h < -2) break;
      dx = dx * inertia - gx * (1 - inertia); dy = dy * inertia - gy * (1 - inertia); const L = Math.hypot(dx, dy); if (L < 1e-6) break; dx /= L; dy /= L;
      const nx = x + dx, ny = y + dy; if (nx < 4 || ny < 4 || nx > N - 6 || ny > N - 6) break;
      const jx = nx | 0, jy = ny | 0, gx2 = nx - jx, gy2 = ny - jy, q = jy * N + jx;
      const h2 = H[q] * (1 - gx2) * (1 - gy2) + H[q + 1] * gx2 * (1 - gy2) + H[q + N] * (1 - gx2) * gy2 + H[q + N + 1] * gx2 * gy2, dh = h2 - h;
      const C = Math.max(-dh, minS) * sp * wa * cap;
      if (sed > C || dh > 0) { const am = dh > 0 ? Math.min(dh, sed) : (sed - C) * dep; sed -= am; H[k] += am * (1 - fx) * (1 - fy); H[k + 1] += am * fx * (1 - fy); H[k + N] += am * (1 - fx) * fy; H[k + N + 1] += am * fx * fy; }
      else { const am = Math.min((C - sed) * ero, -dh) * (-dh > 2.2 ? 0.25 : 1); for (let b2 = 0; b2 < brush.length; b2++) H[k + brush[b2][0]] -= am * brush[b2][1]; sed += am; }
      sp = Math.sqrt(Math.max(0, sp * sp - dh * grav)); if (sp > 12) sp = 12; wa *= 1 - evap; x = nx; y = ny;
    }
  }
}

// ---------- water bodies, roads, places ----------
log('water');
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = X(i), z = X(j), k = j * N + i, n = 74 * fbm(x / 150, z / 150, 4, 131);
  const e = Math.hypot((x - LAKE.x) / (LAKE.rx + n), (z - LAKE.z) / (LAKE.rz + n));
  if (e < 2) { const d = (e - 1) * 210; const bowl = d < 0 ? Math.max(-11, d * 0.13) : 0.2 + d * 0.16 + d * d * 0.0016; if (H[k] > bowl) H[k] = lerp(bowl, H[k], smooth(0, 190, d)); else if (d < 0) H[k] = Math.min(H[k], bowl); }
  const isl = Math.hypot(x - 0, z - 60); if (isl < 90) H[k] = smax(H[k], 9 - Math.pow(isl / 44, 3.2) * 9 + 2 * fbm(x / 18, z / 18, 3, 141), 2);
}
for (const r of RIVERS) stampLine(curve(r, 6), 130, (k, d, g) => {
  const w = g(2) * (1 + 0.22 * noise((k % N) * S / 22, ((k / N) | 0) * S / 22, 151)), e = d - w;
  const t = e < 0 ? -4.2 * (1 - (d / w) * (d / w)) - 0.15 : 0.12 + e * 0.17 + e * e * 0.006;
  if (e < 0) H[k] = Math.min(H[k], t); else if (H[k] > t) H[k] = lerp(t, H[k], smooth(4, 92, e));
});
const place = () => { for (const key in POI) { const p = POI[key], R = p.r + p.f, i0 = Math.max(0, Math.floor((p.x - R + HALF) / S)), i1 = Math.min(N - 1, Math.ceil((p.x + R + HALF) / S)), j0 = Math.max(0, Math.floor((p.z - R + HALF) / S)), j1 = Math.min(N - 1, Math.ceil((p.z + R + HALF) / S));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X(i), z = X(j), k = j * N + i, d = Math.hypot(x - p.x, z - p.z) + (p.f > 10 ? 4 : 1.5) * noise(x / 14, z / 14, 161), w = 1 - smooth(p.r, R, d); if (key === 'village' && H[k] < 0.4) continue; H[k] = lerp(H[k], p.y, w); } } };
place();
log('roads');
const road = new Float32Array(N * N);
for (const p of PATHS) {
  const c = curve(p, 5).map(q => [q[0], q[1], 0]);
  for (const q of c) { const i = clamp(Math.floor((q[0] + HALF) / S), 1, N - 2), j = clamp(Math.floor((q[1] + HALF) / S), 1, N - 2); q[2] = Math.max(0.8, H[j * N + i]); }
  const a = c[0][2], b = c[c.length - 1][2];
  for (let it = 0; it < 60; it++) { for (let i = 1; i < c.length - 1; i++) c[i][2] = (c[i - 1][2] + c[i][2] * 2 + c[i + 1][2]) / 4; c[0][2] = a; c[c.length - 1][2] = b; }
  for (const q of c) q[2] = Math.max(0.8, q[2]);
  stampLine(c, 34, (k, d, g) => {
    const x = X(k % N), z = X((k / N) | 0), dd = d + 1.1 * noise(x / 6, z / 6, 171);
    road[k] = Math.max(road[k], 1 - smooth(1.5, 3.4, dd));
    if (H[k] < 0) return; H[k] = lerp(H[k], g(2), 1 - smooth(3.2, 30, d));
  });
}
place();
// one light relaxation pass so no texel is a spike
{ const C = H.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; H[k] = C[k] * 0.5 + (C[k - 1] + C[k + 1] + C[k - N] + C[k + N]) * 0.125; } }
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (i < 2 || j < 2 || i > N - 3 || j > N - 3) H[j * N + i] = -26;

// ---------- 1k maps ----------
log('occlusion and horizons');
for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) h1[j * M + i] = (H[2 * j * N + 2 * i] + H[2 * j * N + 2 * i + 1] + H[(2 * j + 1) * N + 2 * i] + H[(2 * j + 1) * N + 2 * i + 1]) / 4;
const m2 = new Uint8Array(M * M * 4), X1 = i => (i + 0.5) * MS - HALF;
const slopeOf = (i, j) => Math.hypot(at(i + 1, j) - at(i - 1, j), at(i, j + 1) - at(i, j - 1)) / (2 * MS);
await parallel('light', M);
// flow accumulation for wet gullies
const flow = new Float32Array(M * M).fill(1); { const idx = new Uint32Array(M * M).map((_, i) => i).sort((a, b) => h1[b] - h1[a]); for (const k of idx) { const i = k % M, j = (k / M) | 0; let b = -1, bh = h1[k]; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= M || jj >= M) continue; if (h1[jj * M + ii] < bh) { bh = h1[jj * M + ii]; b = jj * M + ii; } } if (b >= 0) flow[b] += flow[k]; } }
for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
  const k = j * M + i, h = h1[k], x = X1(i), z = X1(j); m1[k * 4 + 3] = clamp(Math.log2(flow[k]) / 14, 0, 1) * 255;
  const sl = slopeOf(i, j), rd = Math.max(road[2 * j * N + 2 * i], road[(2 * j + 1) * N + 2 * i + 1]);
  let poi = 0; for (const q in POI) { const p = POI[q]; if (/^b[A-Z]/.test(q) || p.f < 10) continue; poi = Math.max(poi, 1 - smooth(p.r * (q === 'village' ? 0.5 : 0.62), p.r * 1.05, Math.hypot(x - p.x, z - p.z) + 3 * noise(x / 7, z / 7, 181))); }
  const wS = regionWeight(5, x, z), wK = regionWeight(6, x, z), wP = regionWeight(4, x, z);
  let grass = (1 - smooth(0.55, 0.95, sl)) * smooth(0.5, 2.2, h) * (1 - smooth(300, 390, h)) * (1 - rd) * (1 - poi * 0.9) * (1 - 0.72 * wS) * (0.55 + 0.45 * smooth(-0.35, 0.2, fbm(x / 38, z / 38, 3, 191)));
  let trees = (1 - smooth(0.6, 1.0, sl)) * smooth(1.6, 4, h) * (1 - smooth(330, 430, h)) * smooth(-0.12, 0.38, fbm(x / 120, z / 120, 4, 201) + 0.42 * regionWeight(2, x, z) + 0.3 * regionWeight(3, x, z) + 0.2 * wP - 0.2 * wS - 0.24 * regionWeight(0, x, z)) * (1 - smooth(0, 0.3, rd));
  for (const q in POI) { const p = POI[q]; trees *= smooth(p.r * 0.9, p.r * 1.25 + 4, Math.hypot(x - p.x, z - p.z)); }
  m2[k * 4] = clamp(Math.max(rd, poi * 0.85), 0, 1) * 255; m2[k * 4 + 1] = clamp(grass, 0, 1) * 255; m2[k * 4 + 2] = clamp(trees, 0, 1) * 255; m2[k * 4 + 3] = 255;
}
// ground tint, 512 square: an authored palette per region
log('tint');
const T = 512, tint = new Uint8Array(T * T * 4), pal = { base: [112, 126, 66], vale: [122, 138, 70], lake: [98, 128, 78], bamboo: [92, 122, 62], maple: [164, 112, 56], pillar: [88, 112, 72], storm: [98, 101, 84], spine: [114, 118, 94] };
for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const x = (i + 0.5) * WORLD / T - HALF, z = (j + 0.5) * WORLD / T - HALF, xx = x + 40 * fbm(x / 90, z / 90, 3, 211), zz = z + 40 * fbm(x / 90, z / 90, 3, 217); let c = pal.base.slice(); REGIONS.forEach((r, q) => { const w = regionWeight(q, xx, zz); c = c.map((v, n) => lerp(v, pal[r.id][n], w)); }); const v = 1 + 0.2 * fbm(x / 60, z / 60, 4, 221), y = 0.5 + 0.5 * fbm(x / 34, z / 34, 3, 231); const k = (j * T + i) * 4; tint[k] = clamp(c[0] * v * (0.9 + 0.24 * y), 0, 255); tint[k + 1] = clamp(c[1] * v, 0, 255); tint[k + 2] = clamp(c[2] * v * (1.08 - 0.16 * y), 0, 255); tint[k + 3] = 255; }

// ---------- PNG output ----------
function png(name, w, h, bpp, ct, depth, raw) {
  const crcT = png.t || (png.t = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }));
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); let c = 0xFFFFFFFF; for (let i = 4; i < 8 + d.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); b.writeUInt32BE((c ^ 0xFFFFFFFF) >>> 0, 8 + d.length); return b; };
  const st = w * bpp, out = Buffer.alloc((st + 1) * h), cand = [0, 1, 2, 3, 4].map(() => Buffer.alloc(st));
  for (let y = 0; y < h; y++) { let bs = Infinity, bf = 0; for (let f = 0; f < 5; f++) { let sum = 0; for (let x = 0; x < st; x++) { const a = x >= bpp ? raw[y * st + x - bpp] : 0, b = y ? raw[(y - 1) * st + x] : 0, c = x >= bpp && y ? raw[(y - 1) * st + x - bpp] : 0; let p = 0; if (f === 1) p = a; else if (f === 2) p = b; else if (f === 3) p = (a + b) >> 1; else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; } const v = (raw[y * st + x] - p) & 255; cand[f][x] = v; sum += v < 128 ? v : 256 - v; } if (sum < bs) { bs = sum; bf = f; } } out[y * (st + 1)] = bf; cand[bf].copy(out, y * (st + 1) + 1); }
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = depth; hd[9] = ct;
  const f = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', deflateSync(out, { level: 9 })), chunk('IEND', Buffer.alloc(0))]); writeFileSync(join(OUT, name), f); log(name + ' ' + (f.length / 1048576).toFixed(2) + ' MB');
}
const hb = Buffer.alloc(N * N * 2); let mn = 1e9, mx = -1e9; for (let k = 0; k < N * N; k++) { mn = Math.min(mn, H[k]); mx = Math.max(mx, H[k]); hb.writeUInt16BE(clamp(Math.round((H[k] - HMIN) / (HMAX - HMIN) * 65535 / 4) * 4, 0, 65532), k * 2); }
log('height range ' + mn.toFixed(1) + ' to ' + mx.toFixed(1));
png('height.png', N, N, 2, 0, 16, hb); png('light.png', M, M, 4, 6, 8, m1); png('mask.png', M, M, 4, 6, 8, m2); png('tint.png', T, T, 4, 6, 8, tint);
if (process.argv[2]) writeFileSync(process.argv[2], Buffer.from(H.buffer));

// Builds the overworld from a fixed seed: regions, heights, rivers, roads, towns and everything that grows on them.
import { rng, fbm, vnoise, hash, clamp } from '../core/util.js';
import { T, O, REGIONS } from './tiles.js';

export const W = 240, H = 200;
export const POI = {
  wick: { x: 118, y: 130, name: 'Wickhollow' }, tide: { x: 191, y: 108, name: 'Tidewick' }, dust: { x: 168, y: 156, name: 'Dusthollow' }, pine: { x: 74, y: 50, name: 'Pinefrost' },
  oak: { x: 28, y: 100, name: 'The Hollow Oak' }, kiln: { x: 208, y: 172, name: 'The Sunken Kiln' }, bell: { x: 226, y: 90, name: 'The Drowned Bell' }, organ: { x: 40, y: 24, name: 'The Frost Organ' }, spire: { x: 122, y: 20, name: 'Nightspire' },
  roost: { x: 206, y: 32, name: 'Storm Roost' }, grave: { x: 46, y: 168, name: 'Lullaby Graves' }, lake: { x: 124, y: 98, name: 'Hearthmere' }, gate: { x: 122, y: 44, name: 'The Hush Gate' }, light: { x: 214, y: 128, name: 'Gullrest Light' }, camp: { x: 88, y: 116, name: "Tinker's Camp" }, falls: { x: 152, y: 70, name: 'Crag Foot' },
};
const SEEDS = [[118, 118, 0.86], [42, 104, 1], [50, 162, 1], [186, 162, 1], [204, 106, 1.08], [58, 32, 0.95], [186, 44, 0.95], [122, 20, 1.25]];
export const BASE = [T.GRASS, T.WOODS, T.MUD, T.DUNE, T.GRASS, T.SNOW, T.HIGH, T.NIGHT];

export function generate(seed = 714) {
  const r = rng(seed), N = W * H, id = (x, y) => y * W + x, inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const t = new Uint8Array(N), h = new Uint8Array(N), o = new Uint8Array(N), v = new Uint8Array(N), reg = new Uint8Array(N), road = new Uint8Array(N), keep = new Uint8Array(N);
  const ents = [];
  // regions, warped so borders wander
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wx = x + (fbm(x / 24, y / 24, 1) - 0.5) * 74, wy = y + (fbm(x / 24, y / 24, 2) - 0.5) * 74; let b = 0, bd = 1e9;
    SEEDS.forEach((s, i) => { const d = Math.hypot(wx - s[0], (wy - s[1]) * 1.12) * s[2]; if (d < bd) { bd = d; b = i; } }); reg[id(x, y)] = b;
  }
  // land and sea
  const sea = new Uint8Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = fbm(x / 18, y / 18, 5), ed = Math.min(x, W - 1 - x + (y > 74 && y < 146 ? -16 : 0), y, H - 1 - y); let s = ed < Math.max(5, 7 + (n - 0.35) * 14 + (fbm(x / 30, y / 30, 6, 2) - 0.42) * 52);
    const isl = (cx, cy, rr) => Math.hypot(x - cx, (y - cy) * 1.1) < rr + (n - 0.5) * 4; if (isl(226, 91, 9) || isl(226, 118, 4.5) || isl(228, 146, 5) || isl(12, 140, 4.5) || isl(214, 128, 6)) s = false; else if (x > 215 && y > 80 && y < 140) s = true;
    // the lake, two ponds and the river from the crags to the coast
    const lk = Math.hypot((x - 132) / 13, (y - 97) / 7.4) + (n - 0.5) * 0.7; if (lk < 1) s = true; if (Math.hypot(x - 60, (y - 128) * 1.3) < 5 + n * 3) s = true; if (Math.hypot(x - 178, (y - 172) * 1.4) < 4.4 + n) s = true; if (reg[id(x, y)] === 2 && fbm(x / 7, y / 7, 9, 3) > 0.6) s = true;
    const ry = 86 + Math.sin(x / 13) * 6 + (n - 0.5) * 9; if (x > 143 && x < 206 && Math.abs(y - ry) < 1.7) s = true; const rx = 98 + Math.sin(y / 11) * 7; if (y > 103 && y < 190 && Math.abs(x - rx + (y - 103) * 0.12) < 1.5) s = true; if (x > 97 && x < 122 && Math.abs(y - (101 + Math.sin(x / 5) * 1.6)) < 1.5) s = true;
    sea[id(x, y)] = s ? 1 : 0;
  }
  const smoothMask = (m, k) => { for (let p = 0; p < k; p++) { const q = m.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { let c = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) c += q[id(x + i, y + j)]; m[id(x, y)] = c > 4 ? 1 : 0; } } };
  smoothMask(sea, 2);
  const flat = [['wick', 15, 1], ['tide', 13, 0], ['dust', 12, 0], ['pine', 12, 1], ['oak', 8, 0], ['kiln', 8, 0], ['bell', 8, 0], ['organ', 8, 2], ['spire', 11, 2], ['roost', 7, 3], ['grave', 9, 0], ['camp', 6, 0], ['light', 5, 0], ['gate', 6, 1], ['falls', 5, 1]];
  for (const [k, rad] of flat) { const p = POI[k]; for (let y = p.y - rad; y <= p.y + rad; y++) for (let x = p.x - rad; x <= p.x + rad; x++) if (inb(x, y) && Math.hypot(x - p.x, y - p.y) < rad - 1 && !(k === 'tide' && x > p.x + 9) && !(k === 'light' && 0)) sea[id(x, y)] = 0; }
  // heights in three steps
  const amp = [2.0, 1.9, 0.6, 2.3, 1.2, 3.7, 4.2, 2.8], hf = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let q = (fbm(x / 21, y / 21, 21, 3) - 0.34) * 1.75 * amp[reg[id(x, y)]]; for (const [k, rad, lv] of flat) { const p = POI[k], d = Math.hypot(x - p.x, y - p.y); if (d < rad + 5) { const w = clamp((rad + 5 - d) / 5); q = q * (1 - w) + (lv + 0.5) * w; } } hf[id(x, y)] = q; }
  for (let k = 1; k <= 3; k++) { const m = new Uint8Array(N); for (let i = 0; i < N; i++) m[i] = hf[i] >= k && !sea[i] ? 1 : 0; smoothMask(m, 3); for (let i = 0; i < N; i++) if (m[i] && h[i] === k - 1) h[i] = k; }
  for (let p = 0, ch = true; ch && p < 40; p++) { ch = false; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = id(x, y); if (!h[i]) continue; let mn = 9; for (let j = -2; j <= 3; j++) for (let k = -2; k <= 2; k++) if (inb(x + k, y + j)) { const z = id(x + k, y + j); mn = Math.min(mn, sea[z] ? (j <= 1 && j >= -1 && Math.abs(k) < 2 ? -1 : 0) : h[z]); } if (h[i] > mn + 1) { h[i] = mn + 1; ch = true; } } }
  for (let p = 0; p < 2; p++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = id(x, y); if (h[i] && ((h[i - 1] < h[i] && h[i + 1] < h[i]) || (h[i - W] < h[i] && h[i + W] < h[i]))) h[i]--; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = id(x, y), R = reg[i]; if (sea[i]) { t[i] = T.WATER; continue; } let near = 0; for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) if (inb(x + k, y + j) && sea[id(x + k, y + j)]) near++;
    t[i] = BASE[R]; if (h[i] === 0 && (R === 4 || R === 0 || R === 3) && near > (R === 4 ? 0 : 7)) t[i] = T.SAND; if (R === 4 && h[i] === 0 && fbm(x / 9, y / 9, 31, 2) > 0.56) t[i] = T.SAND; if (R === 5 && h[i] < 1 && fbm(x / 10, y / 10, 33, 2) > 0.6) t[i] = T.HIGH; if (R === 0 && fbm(x / 12, y / 12, 35, 2) > 0.66) t[i] = T.WOODS;
  }
  // deep water away from land; frozen ponds up north
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = id(x, y); if (t[i] !== T.WATER) continue; let land = 0; for (let j = -3; j <= 3 && !land; j++) for (let k = -3; k <= 3; k++) if (inb(x + k, y + j) && !sea[id(x + k, y + j)]) { land = 1; break; } if (!land) t[i] = T.DEEP; else if (reg[i] === 5 && fbm(x / 9, y / 9, 71, 2) > 0.42) t[i] = T.ICE; }

  const wet = i => t[i] <= T.WATER, face = (x, y) => y > 0 && h[id(x, y - 1)] > h[id(x, y)];
  // roads: cheapest route over the land, laying stairs and bridges as they go
  const heapPush = (a, n) => { a.push(n); let i = a.length - 1; while (i) { const p = i - 1 >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }, heapPop = a => { const o0 = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[i], a[c]] = [a[c], a[i]]; i = c; } } return o0; };
  const step = (x, y, nx, ny) => { // cost of walking one tile, or Infinity
    if (!inb(nx, ny) || nx < 3 || ny < 3 || nx > W - 4 || ny > H - 4) return Infinity; const a = id(x, y), b = id(nx, ny), dx = nx - x; const fa = face(x, y), fb = face(nx, ny); if (keep[b] === 2) return Infinity; let cst = road[b] ? 0.35 : 1 + vnoise(nx / 6, ny / 6, 40) * 1.6 + (o[b] === O.TREE ? 1 : 0);
    if (dx) { if (fa || fb || h[a] !== h[b]) return Infinity; } else { const up = ny < y ? b : a, dn = ny < y ? a : b; if (h[up] !== h[dn]) { if (h[up] !== h[dn] + 1) return Infinity; if (!(face(dn % W, dn / W | 0))) return Infinity; cst += 3; if (h[id(x, Math.max(y, ny) + 1)] !== h[dn] || wet(id(x, Math.max(y, ny) + 1)) || wet(up)) return Infinity; } }
    if (wet(b)) cst += t[b] === T.DEEP ? 60 : 9; if (h[b] !== 0 && wet(a)) return Infinity; return cst;
  };
  const route = (A, B) => {
    const S = id(A[0], A[1]), G = id(B[0], B[1]), g = new Float64Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), q = [[0, S]]; g[S] = 0;
    while (q.length) { const [, i] = heapPop(q); if (i === G) break; const x = i % W, y = i / W | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = step(x, y, x + dx, y + dy); if (c === Infinity) continue; const j = id(x + dx, y + dy), n = g[i] + c; if (n < g[j]) { g[j] = n; from[j] = i; heapPush(q, [n + (Math.abs(x + dx - B[0]) + Math.abs(y + dy - B[1])) * 0.34, j]); } } }
    if (g[G] === Infinity) return false; const path = []; for (let i = G; i >= 0; i = from[i]) path.push(i);
    const lay = i => { road[i] = 1; if (face(i % W, i / W | 0)) o[i] = O.STAIRS; else if (wet(i)) t[i] = T.BRIDGE; else if (t[i] === T.ICE) t[i] = T.SNOW; else if (t[i] !== T.COBBLE && t[i] !== T.BRIDGE) t[i] = T.PATH; };
    for (let k = 0; k < path.length; k++) { const i = path[k]; lay(i); const pv = path[k + 1] ?? path[k - 1], horiz = pv !== undefined && Math.abs(pv - i) === 1, j = horiz ? i + W : i + 1; if (j < N && h[j] === h[i] && keep[j] !== 2 && face(j % W, j / W | 0) === face(i % W, i / W | 0) && !(face(i % W, i / W | 0) && (h[j + W] !== h[j] || h[j - W] !== h[i - W] || wet(j + W)))) lay(j); }
    return true;
  };
  // temples and houses claim ground before the roads arrive
  const claim = (x0, y0, w, hh, k = 2) => { for (let y = y0; y < y0 + hh; y++) for (let x = x0; x < x0 + w; x++) if (inb(x, y)) keep[id(x, y)] = k; };
  const place = (k, dx, dy) => [POI[k].x + dx, POI[k].y + dy];
  const TOWNS = {
    wick: { houses: [[-11, -4, 5, 'ember', 'cream', '', 'home', 1], [-3, -6, 6, 'teal', 'cream', 'lab', 'lab', 5], [6, -5, 6, 'rose', 'cream', 'lodge', 'lodge', 2], [-12, 5, 5, 'gold', 'sand', '', 'baker', 4], [7, 4, 5, 'tide', 'cream', 'shop', 'shop', 3], [-3, 9, 5, 'leaf', 'cream', '', 'farm', 7]], well: [0, 1], lamps: [[-4, -2], [4, -2], [-4, 5], [4, 5]] },
    tide: { houses: [[-11, -5, 6, 'rose', 'frost', 'lodge', 'lodge', 2], [-3, -6, 5, 'tide', 'frost', 'shop', 'shop', 3], [-11, 4, 5, 'teal', 'cream', '', 'captain', 6], [-3, 6, 5, 'tide', 'cream', '', 'nets', 8]], well: null, lamps: [[-5, -2], [3, -2], [-5, 4], [4, 3]] },
    dust: { houses: [[-10, -4, 6, 'rose', 'sand', 'lodge', 'lodge', 2], [4, -4, 5, 'gold', 'sand', 'shop', 'shop', 3], [-9, 5, 5, 'ember', 'tan', 'smith', 'smith', 5], [4, 5, 5, 'violet', 'sand', '', 'dancer', 6]], well: [0, 0], lamps: [[-3, -3], [3, -3], [-3, 4], [3, 4]] },
    pine: { houses: [[-10, -4, 6, 'rose', 'frost', 'lodge', 'lodge', 2], [4, -5, 5, 'pine', 'tan', 'shop', 'shop', 3], [-9, 5, 5, 'pine', 'tan', '', 'monk', 7], [3, 5, 6, 'violet', 'frost', 'tower', 'observatory', 1]], well: null, lamps: [[-3, -3], [2, -3], [-3, 4], [1, 4]] },
  };
  for (const k in TOWNS) { const P = POI[k], R = 9; for (let y = -7; y <= 9; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x * 0.8, y - 0.5); if (d < 5.4 + hash(x, y, 3) * 1.2 && !wet(id(P.x + x, P.y + y))) t[id(P.x + x, P.y + y)] = k === 'dust' ? T.PATH : T.COBBLE; } for (const q of TOWNS[k].houses) claim(P.x + q[0], P.y + q[1] - 2, q[2], 3); if (TOWNS[k].well) claim(P.x + TOWNS[k].well[0] - 1, P.y + TOWNS[k].well[1] - 1, 2, 2); }
  for (const k of ['oak', 'kiln', 'bell', 'organ', 'spire']) claim(POI[k].x - 4, POI[k].y - 5, 9, 5); claim(POI.light.x - 1, POI.light.y - 3, 3, 3); claim(POI.camp.x - 2, POI.camp.y - 3, 5, 2); claim(POI.roost.x - 2, POI.roost.y - 3, 5, 3);
  // doorsteps meet the plaza
  const links = []; for (const k in TOWNS) for (const q of TOWNS[k].houses) links.push([[POI[k].x + q[0] + Math.floor(q[2] / 2), POI[k].y + q[1] + 1], place(k, 1, 3)]);
  const bad = [];
  const L = [[place('wick', 1, 3), place('lake', -8, 9)], [place('wick', 1, 3), place('camp', 0, 1)], [place('camp', 0, 1), place('oak', 0, 1)], [place('wick', 1, 3), place('grave', 4, 0)], [place('wick', 1, 3), place('dust', 1, 3)], [place('dust', 1, 3), place('kiln', 0, 1)], [place('wick', 1, 3), place('tide', 1, 3)], [place('tide', 1, 3), place('falls', 0, 0)], [place('falls', 0, 0), place('roost', 0, 1)], [place('lake', -8, 9), place('gate', 0, 3)], [place('gate', 0, 3), place('spire', 0, 1)], [place('gate', 0, 3), place('pine', 1, 3)], [place('pine', 1, 3), place('organ', 0, 1)], [place('falls', 0, 0), place('gate', 0, 3)], [place('pine', 1, 3), place('oak', 3, 1)], [place('grave', 4, 0), place('oak', 0, 1)], [place('dust', 1, 3), place('tide', 1, 3)], ...links];
  for (const [a, b] of L) if (!route(a, b)) bad.push([a, b]);
  // town furniture
  for (const k in TOWNS) {
    const P = POI[k]; for (const [dx, dy, w, roof, wall, kind, name, sd] of TOWNS[k].houses) { const x = P.x + dx, y = P.y + dy; ents.push({ k: 'house', x, y, w, roof, wall, kind, seed: sd, to: k + ':' + name, tall: kind === 'tower' ? 4 : 0 }); for (let j = 0; j < 3; j++) for (let i = 0; i < w; i++) { o[id(x + i, y - j)] = O.SOLID; } }
    for (const [dx, dy] of TOWNS[k].lamps) { const i = id(P.x + dx, P.y + dy); if (o[i] === 0) o[i] = O.LAMP; } if (TOWNS[k].well) { const [dx, dy] = TOWNS[k].well; ents.push({ k: 'well', x: P.x + dx, y: P.y + dy }); o[id(P.x + dx, P.y + dy)] = O.SOLID; o[id(P.x + dx - 1, P.y + dy)] = O.SOLID; }
    for (let a = 0; a < 26; a++) { const x = P.x + r.int(-13, 13), y = P.y + r.int(-9, 12), i = id(x, y); if (inb(x, y) && !o[i] && !road[i] && !keep[i] && t[i] > T.WATER && t[i] !== T.COBBLE && t[i] !== T.BRIDGE && !face(x, y)) o[i] = r.pick([O.FLOWER, O.FLOWER, O.FLOWER, O.BUSH, O.CRATE, O.BARREL, O.POT]); }
  }
  for (const k of ['oak', 'kiln', 'bell', 'organ', 'spire']) { const P = POI[k]; ents.push({ k: 'temple', id: k, x: P.x, y: P.y }); for (let y = -5; y < 0; y++) for (let x = -4; x <= 4; x++) { if (x === 0 && y === -1) continue; o[id(P.x + x, P.y + y)] = O.SOLID; } }
  ents.push({ k: 'lighthouse', x: POI.light.x, y: POI.light.y }); for (let y = -2; y <= 0; y++) for (let x = -1; x <= 1; x++) o[id(POI.light.x + x, POI.light.y + y - 1)] = O.SOLID;
  // plants
  const townD = (x, y) => Math.min(...['wick', 'tide', 'dust', 'pine'].map(k => Math.hypot(x - POI[k].x, y - POI[k].y))), siteD = (x, y) => Math.min(...['oak', 'kiln', 'bell', 'organ', 'spire', 'roost', 'grave', 'light', 'camp', 'gate'].map(k => Math.hypot(x - POI[k].x, y - POI[k].y)));
  const nearRoad = (x, y, d) => { for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) if (inb(x + i, y + j) && road[id(x + i, y + j)]) return true; return false; };
  const dens = [0.05, 0.34, 0.13, 0.03, 0.09, 0.17, 0.06, 0.1];
  for (let y = 3; y < H - 2; y++) for (let x = 3; x < W - 3; x++) {
    const i = id(x, y), R = reg[i]; if (o[i] || road[i] || keep[i] || wet(i) || t[i] === T.ICE || t[i] === T.COBBLE || t[i] === T.BRIDGE || t[i] === T.PATH || face(x, y)) continue; const td = townD(x, y), sd = siteD(x, y); if (td < 9 || sd < 4) continue;
    const q = r(), grove = fbm(x / 8, y / 8, 50, 2), patch = fbm(x / 6.5, y / 6.5, 60, 2), nr = nearRoad(x, y, 1);
    const edge = h[id(x - 1, y)] !== h[i] || h[id(x + 1, y)] !== h[i] || h[id(x, y - 1)] !== h[i];
    const treeOK = !nr && !edge && o[id(x - 1, y)] !== O.TREE && o[id(x, y - 1)] !== O.TREE && o[id(x + 1, y - 1)] !== O.TREE && o[id(x - 1, y - 1)] !== O.TREE;
    let dn = dens[R] * (grove > 0.52 ? 3 : grove > 0.44 ? 1 : 0.25); if (t[i] === T.WOODS && R === 0) dn = 0.3; if (t[i] === T.SAND) dn = R === 4 ? 0.05 : 0.02;
    if (treeOK && q < dn) { o[i] = R === 3 ? (q < dn * 0.4 ? O.ROCK : O.CACTUS) : O.TREE; v[i] = R === 0 ? (hash(x >> 4, y >> 4, 4) > 0.72 ? 4 : hash(x >> 4, y >> 4, 4) > 0.5 ? 2 : q < dn * 0.5 ? 0 : 1) : R === 1 ? (grove > 0.6 ? 11 : q < dn * 0.42 ? 0 : q < dn * 0.75 ? 6 : 1) : R === 2 ? (q < dn * 0.6 ? 5 : 9) : R === 4 ? (t[i] === T.SAND || q < dn * 0.5 ? 8 : 0) : R === 5 ? 7 : R === 6 ? (q < dn * 0.5 ? 6 : 3) : q < dn * 0.4 ? 12 : 10; continue; }
    if (patch > 0.625 && !edge && t[i] !== T.SAND && R !== 7 || patch > 0.66 && R === 7) { o[i] = O.TALL; continue; }
    const q2 = r(); if (q2 < 0.012 && !nr) o[i] = R === 2 || R === 1 || R === 0 ? O.BUSH : O.ROCK; else if (q2 < 0.02 && !nr && (R < 2 || R === 4)) o[i] = O.BUSH; else if (q2 < 0.024 && !nr && R !== 3) o[i] = O.BERRY; else if (q2 < 0.029 && !nr) o[i] = O.ROCK; else if (q2 < 0.032 && !nr && R === 1) o[i] = O.STUMP; else if (q2 < 0.10 && (R < 2 || R === 4 || R === 6 || R === 7)) o[i] = O.FLOWER; v[i] = (r() * 4) | 0;
  }
  for (let a = 0; a < 16; a++) { const P = POI.grave, x = P.x - 6 + (a % 4) * 3, y = P.y - 6 + (a >> 2) * 3; if (!road[id(x, y)] && t[id(x, y)] > 1) o[id(x, y)] = O.GRAVE; }

  // which tiles can be reached on foot, and which need a Tide friend or a smashed rock
  const walk = (start, swim) => { const seen = new Uint8Array(N), q = [id(...start)]; seen[q[0]] = 1; const free = i => { const k = o[i]; return !(k === O.SOLID || k === O.TREE || k === O.ROCK || k === O.CRACK || k === O.BRAMBLE || k === O.BUSH || k === O.BERRY || k === O.STUMP || k === O.LAMP || k === O.FENCE || k === O.POT || k === O.CRATE || k === O.BARREL || k === O.GRAVE || k === O.CACTUS) && (!(wet(i)) || (swim && 1)); };
    while (q.length) { const i = q.pop(), x = i % W, y = i / W | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const j = id(nx, ny); if (seen[j] || !free(j)) continue; const sa = o[i] === O.STAIRS, sb = o[j] === O.STAIRS; if (h[i] !== h[j] && !(dx === 0 && (sa || sb))) continue; if (face(nx, ny) && !sb) { continue; } if (sb && dx) continue; if (sa && dx) continue; seen[j] = 1; q.push(j); } } return seen; };
  // plateaus nobody can climb get stairs; every third one is sealed behind something a Glim has to clear
  let foot = walk(place('wick', 1, 3), 0); const done = new Uint8Array(N); let nth = 0; const sealed = [];
  for (let pass = 0; pass < 3; pass++) { for (let i = 0; i < N; i++) { if (done[i] || foot[i] || wet(i) || !h[i] || o[i] === O.SOLID) continue; const cells = [i], hh = h[i]; done[i] = 1; for (let q = 0; q < cells.length; q++) { const c = cells[q]; for (const d of [1, -1, W, -W]) { const j = c + d; if (j >= 0 && j < N && !done[j] && !foot[j] && h[j] === hh && !wet(j)) { done[j] = 1; cells.push(j); } } } if (cells.length < 14) continue;
      const C = r.shuffle(cells.filter(c => { const f = c + W, b = f + W; return !face(c % W, c / W | 0) && h[f] === hh - 1 && h[b] === hh - 1 && !wet(f) && !wet(b) && foot[b] && !face(b % W, b / W | 0) && !keep[f] && h[c - W] === hh; })); if (!C.length) continue; const c = C[0], gate = nth++ % 3 === 2; o[c + W] = O.STAIRS; t[c + W] = t[c]; o[c + 2 * W] = 0; o[c - W] = 0; o[c] = gate ? (reg[c] === 1 || reg[c] === 0 ? O.BRAMBLE : O.CRACK) : 0; if (gate) { sealed.push(cells.filter(q => !o[q] && q !== c && !face(q % W, q / W | 0))); } }
    foot = walk(place('wick', 1, 3), 0); done.fill(0); }
  const swim = walk(place('wick', 1, 3), 1);
  return { W, H, t, h, o, v, reg, road, ents, foot, swim, bad, sealed, face, id, inb, wet, TOWNS };
}
/** Nearest tile to (x,y) that passes a test. */
export function nearest(w, x, y, ok, rad = 30) { let b = null, bd = 1e9; for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) { const X = x + i, Y = y + j; if (!w.inb(X, Y)) continue; const d = i * i + j * j; if (d < bd && ok(w.id(X, Y), X, Y)) { bd = d; b = [X, Y]; } } return b; }

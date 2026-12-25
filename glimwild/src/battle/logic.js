// Battle rules with no pictures in them, so they can be tested on their own.
import { GLIMS, MOVES, matchup } from '../data/dex.js';
import { R, clamp } from '../core/util.js';

export const xpFor = lv => Math.floor(6 * lv ** 2.35);
export const statAt = (base, lv, iv, hp) => hp ? Math.floor(base * 1.5 * lv / 50 + lv + 12 + iv) : Math.floor(base * 1.45 * lv / 50 + 6 + iv * 0.6);
/** Make one creature. */
export function makeGlim(id, lv, o = {}) {
  const s = GLIMS[id], g = { id, lv, xp: xpFor(lv), iv: o.iv ?? Math.floor(R() * 7), gleam: o.gleam ?? R() < 1 / 90, moves: o.moves || movesAt(id, lv), st: null, uid: Math.floor(R() * 1e9).toString(36), nick: o.nick }; Object.assign(g, stats(g)); g.hp = g.max; if (!s) throw new Error('no glim ' + id); return g;
}
export function movesAt(id, lv) { const L = []; for (const [l, m] of GLIMS[id].learn) if (l <= lv && !L.includes(m)) L.push(m); while (L.length > 4) { const zero = L.filter(m => MOVES[m].cost === 0 && MOVES[m].pow); const i = L.findIndex(m => MOVES[m].cost > 0 || zero.length > 1 || m === 'bump'); L.splice(i, 1); } return L; }
export function stats(g) { const b = GLIMS[g.id].base; return { max: statAt(b[0], g.lv, g.iv, 1), atk: statAt(b[1], g.lv, g.iv), def: statAt(b[2], g.lv, g.iv), spd: statAt(b[3], g.lv, g.iv) }; }
export const nameOf = g => g.nick || GLIMS[g.id].name;
export const typesOf = g => GLIMS[g.id].types;

/** Battle-only state for a creature on the field. */
export const enter = g => ({ g, stage: { atk: 0, def: 0, spd: 0 }, glow: 2, slept: 0 });
const mul = s => s >= 0 ? 1 + s * 0.35 : 1 / (1 - s * 0.35);
export const speed = b => b.g.spd * mul(b.stage.spd) * (b.g.st === 'chill' ? 0.6 : 1);
export function damage(A, B, mv, o = {}) {
  const m = MOVES[mv]; if (!m.pow) return { dmg: 0, eff: 1, crit: false }; const eff = matchup(m.type, typesOf(B.g)), stab = typesOf(A.g).includes(m.type) ? 1.25 : 1, crit = o.crit ?? R() * 100 < (m.crit || 6);
  const a = A.g.atk * mul(A.stage.atk) * (A.g.st === 'burn' ? 0.8 : A.g.st === 'chill' ? 0.8 : 1), d = B.g.def * mul(crit ? Math.min(0, B.stage.def) : B.stage.def); let v = ((A.g.lv * 0.4 + 3) * m.pow * a / d / 34 + 2) * eff * stab * (crit ? 1.5 : 1) * (0.92 + (o.roll ?? R()) * 0.16) * (o.timing || 1) * (o.guard || 1);
  return { dmg: Math.max(1, Math.round(v)), eff, crit };
}
/** Everything a move does, as a list of happenings for the screen to act out. */
export function resolve(A, B, mv, o = {}) {
  const m = MOVES[mv], ev = []; A.glow = clamp(A.glow - m.cost, 0, 5);
  if (m.pow) { const r = damage(A, B, mv, o); r.dmg = Math.min(B.g.hp, r.dmg); B.g.hp -= r.dmg; ev.push({ k: 'hit', ...r }); if (m.drain && r.dmg) { const h = Math.min(A.g.max - A.g.hp, Math.ceil(r.dmg * m.drain)); if (h > 0) { A.g.hp += h; ev.push({ k: 'heal', who: 'A', n: h }); } } }
  if (m.heal) { const h = Math.min(A.g.max - A.g.hp, Math.ceil(A.g.max * m.heal)); A.g.hp += h; ev.push({ k: 'heal', who: 'A', n: h }); } if (m.cure && A.g.st) { A.g.st = null; ev.push({ k: 'cure', who: 'A' }); } if (m.glow) { A.glow = clamp(A.glow + m.glow, 0, 5); ev.push({ k: 'glow', who: 'A', n: m.glow }); }
  if (m.up) for (const s in m.up) { const b = A.stage[s]; A.stage[s] = clamp(b + m.up[s], -3, 3); ev.push({ k: 'stage', who: 'A', s, n: A.stage[s] - b }); } if (m.dn && B.g.hp > 0) for (const s in m.dn) { const b = B.stage[s]; B.stage[s] = clamp(b - m.dn[s], -3, 3); ev.push({ k: 'stage', who: 'B', s, n: B.stage[s] - b }); }
  if (m.self) { A.g.st = m.self; A.slept = 1; ev.push({ k: 'status', who: 'A', st: m.self }); }
  if (m.st && B.g.hp > 0) { if (R() * 100 < m.st[1]) { if (!B.g.st && !immune(B.g, m.st[0])) { B.g.st = m.st[0]; B.slept = 1 + Math.floor(R() * 2); ev.push({ k: 'status', who: 'B', st: m.st[0] }); } else if (!m.pow) ev.push({ k: 'fail' }); } else if (!m.pow) ev.push({ k: 'fail' }); }
  return ev;
}
const immune = (g, st) => { const t = typesOf(g); return st === 'burn' && t.includes('ember') || st === 'chill' && t.includes('frost') || st === 'shock' && t.includes('spark'); };
/** Before acting: asleep or too shocked to move? */
export function canAct(A) { if (A.g.st === 'sleep') { if (A.slept-- <= 0) { A.g.st = null; return { ok: true, woke: true }; } return { ok: false, why: 'sleep' }; } if (A.g.st === 'shock' && R() < 0.25) return { ok: false, why: 'shock' }; return { ok: true }; }
/** End of a creature's turn: burns, and one glow back. */
export function upkeep(A) { const ev = []; A.glow = clamp(A.glow + 1, 0, 5); if (A.g.hp > 0 && A.g.st === 'burn') { const n = Math.min(A.g.hp, Math.max(1, Math.floor(A.g.max / 14))); A.g.hp -= n; ev.push({ k: 'burn', n }); } return ev; }
/** What the other side does. smart 0..1. */
export function choose(A, B, smart = 0.5) {
  const can = A.g.moves.filter(m => MOVES[m].cost <= A.glow); let best = can[0] || 'bump', bs = -1;
  for (const m of can) { const q = MOVES[m]; let s; if (q.pow) { const d = damage(A, B, m, { crit: false, roll: 0.5 }).dmg; s = Math.min(d, B.g.hp) / B.g.max * 100 * (1 - q.cost * 0.04); if (d >= B.g.hp) s += 60; } else if (q.heal) s = A.g.hp < A.g.max * 0.45 ? 55 : 0; else if (q.st) s = B.g.st ? 0 : 24; else if (q.up) s = Object.keys(q.up).some(k => A.stage[k] >= 2) ? 0 : A.g.hp > A.g.max * 0.6 ? 20 : 4; else if (q.dn) s = B.stage.atk <= -2 ? 0 : 18; else if (q.glow) s = A.glow < 3 && A.g.moves.some(k => MOVES[k].cost > 2) ? 22 : 0; else s = 5; s = s * smart + R() * 40 * (1.15 - smart); if (s > bs) { bs = s; best = m; } } return best;
}
/** Chance that a lantern works, before the player's timing helps. */
export function catchChance(g, item) { const s = GLIMS[g.id], hp = 1 - 0.7 * g.hp / g.max, st = g.st === 'sleep' ? 1.5 : g.st ? 1.25 : 1, lv = clamp(1.12 - g.lv * 0.008, 0.7, 1.1); return clamp(s.rate * 1.25 * hp * st * item * lv, 0.02, 0.98); }
export const xpGain = (foe, trainer) => Math.max(6, Math.round((GLIMS[foe.id].base.reduce((a, b) => a + b) / 200) * foe.lv ** 1.32 * (trainer ? 3.6 : 2.6) + 6));
/** Adds experience. Returns levels gained, moves on offer and whether it is ready to change. */
export function gain(g, n) { const out = { ups: 0, learn: [], evo: null }; if (g.lv >= 50) return out; g.xp += n; while (g.lv < 50 && g.xp >= xpFor(g.lv + 1)) { g.lv++; out.ups++; const o = g.max; Object.assign(g, stats(g)); if (g.hp > 0) g.hp += g.max - o; for (const [l, m] of GLIMS[g.id].learn) if (l === g.lv && !g.moves.includes(m)) out.learn.push(m); } const e = GLIMS[g.id].evo; if (e && g.lv >= e[1]) out.evo = e[0]; return out; }
export function evolve(g, to) { const f = g.hp / g.max; g.id = to; Object.assign(g, stats(g)); g.hp = Math.max(g.hp > 0 ? 1 : 0, Math.round(g.max * f)); return GLIMS[to].learn.filter(([l, m]) => l <= g.lv && l > 1 && !g.moves.includes(m)).slice(-1).map(q => q[1]); }

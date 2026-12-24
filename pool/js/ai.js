// Computer player: lists pots by geometry, then plays each one in the real physics engine and keeps the best.
import { R, HX, HZ, POCKETS, step, strike, cast, cloneBalls, settled, isFree } from './physics.js';
import { judge, legal } from './rules.js';

const STEP = 1 / 1000;

export function simulate(balls, game, shot) {
  const bs = cloneBalls(balls), cue = bs.find(b => b.id === 0);
  const info = { first: null, potted: [], railAfter: false, legal: legal(game, balls) };
  strike(cue, shot.dx, shot.dz, shot.speed, shot.side, shot.top);
  const on = (type, a, b) => {
    if (type === 'ball' && info.first === null && (a.id === 0 || b.id === 0)) info.first = a.id || b.id;
    if (type === 'rail' && info.first !== null) info.railAfter = true;
    if (type === 'pocket') info.potted.push(a.id);
  };
  for (let i = 0; i < 14000 && !settled(bs); i++) step(bs, STEP, on);
  return { balls: bs, info };
}

const clear = (bs, x, z, tx, tz, skip) => {
  const l = Math.hypot(tx - x, tz - z), dx = (tx - x) / l, dz = (tz - z) / l;
  return !bs.some(b => {
    if (b.state !== 'on' || skip.includes(b.id)) return false;
    const p = (b.x - x) * dx + (b.z - z) * dz;
    if (p <= 0 || p > l) return false;
    return Math.hypot(b.x - x - dx * p, b.z - z - dz * p) < 2 * R;
  });
};

export function pots(balls, ids, cx, cz) {
  const out = [];
  for (const id of ids) {
    const b = balls.find(q => q.id === id);
    if (!b || b.state !== 'on') continue;
    for (const p of POCKETS) {
      // aim inside the jaws, not at the hole's centre
      const ax = p.corner ? Math.sign(p.x) * (HX - 0.012) : p.x, az = p.corner ? Math.sign(p.z) * (HZ - 0.012) : 0;
      const l = Math.hypot(ax - b.x, az - b.z); if (l < 1e-3) continue;
      const ox = (ax - b.x) / l, oz = (az - b.z) / l;
      if (!p.corner && Math.abs(ox) < 0.62) continue;
      const gx = b.x - ox * 2 * R, gz = b.z - oz * 2 * R, d = Math.hypot(gx - cx, gz - cz);
      if (Math.abs(gx) > HX - R || Math.abs(gz) > HZ - R) continue;
      const dx = d > 1e-4 ? (gx - cx) / d : ox, dz = d > 1e-4 ? (gz - cz) / d : oz, cut = dx * ox + dz * oz;
      if (cut < 0.25) continue;
      if (!clear(balls, cx, cz, gx, gz, [0, id]) || !clear(balls, b.x, b.z, ax, az, [0, id])) continue;
      out.push({ dx, dz, d, l, cut, ease: cut * cut / (0.35 + d * 0.5 + l) * (p.corner ? 1 : 0.8) });
    }
  }
  return out.sort((a, b) => b.ease - a.ease);
}

const LEVELS = { easy: { err: 0.017, tries: 5, spins: [[0, 0]] }, steady: { err: 0.0065, tries: 9, spins: [[0, 0], [0, -0.3]] },
  sharp: { err: 0.0018, tries: 14, spins: [[0, 0], [0, -0.35], [0, 0.35]] } };

function value(balls, game, shot) {
  const r = simulate(balls, game, shot), j = judge(game, r.info);
  if (j.game.winner !== null) return j.game.winner === game.turn ? 1000 : -1000;
  let v = j.foul ? -60 : 0;
  const cue = r.balls.find(b => b.id === 0);
  if (j.again) v += 50;
  if (!j.foul && cue.state === 'on') {
    const next = pots(r.balls, legal(j.game, r.balls), cue.x, cue.z)[0];
    v += (j.again ? 12 : -12) * Math.min(2, next ? next.ease : 0);
  }
  return v;
}

export function choose(balls, game, level = 'steady', rnd = Math.random) {
  const L = LEVELS[level] || LEVELS.steady, bs = cloneBalls(balls), cue = bs.find(b => b.id === 0);
  let spot = null;
  if (game.breaking) {
    cue.x = (rnd() - 0.5) * 0.3; cue.z = -HZ / 2 - 0.05; spot = [cue.x, cue.z];
    const apex = bs.filter(b => b.id).reduce((a, b) => b.z < a.z ? b : a);
    const l = Math.hypot(apex.x - cue.x, apex.z - cue.z), e = (rnd() - 0.5) * L.err;
    const a = Math.atan2(apex.x - cue.x, apex.z - cue.z) + e;
    return { spot, dx: Math.sin(a), dz: Math.cos(a), speed: 7.4 + rnd(), side: 0, top: 0, l };
  }
  const ids = legal(game, bs);
  if (game.inHand) {
    let best = -1;
    for (let i = 0; i < 160; i++) {
      const x = (rnd() * 2 - 1) * (HX - 0.08), z = (rnd() * 2 - 1) * (HZ - 0.08);
      if (!isFree(bs, x, z)) continue;
      const p = pots(bs, ids, x, z)[0], e = p && p.d > 0.12 ? p.ease : 0;
      if (e > best) { best = e; spot = [x, z]; }
    }
    if (spot) { [cue.x, cue.z] = spot; cue.state = 'on'; cue.y = R; }
  }
  let best = { v: -Infinity };
  const consider = s => { const v = value(bs, game, s); if (v > best.v) best = { v, s }; };
  for (const p of pots(bs, ids, cue.x, cue.z).slice(0, L.tries)) {
    // enough pace to reach the pocket through the cut, plus some to spare
    const need = Math.sqrt(2 * 0.011 * 9.81 * (p.l + p.d)) / Math.max(0.35, p.cut) * 1.5 + 0.45;
    for (const k of [1, 1.7]) for (const [side, top] of L.spins)
      consider({ dx: p.dx, dz: p.dz, speed: Math.min(6, need * k), side, top });
  }
  if (best.v < 20) {                                  // no good pot: look for any legal contact
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * Math.PI * 2 + rnd() * 0.1;
      const hit = cast(bs, cue.x, cue.z, Math.sin(a), Math.cos(a));
      if (hit.ball && !ids.includes(hit.ball.id)) continue;
      consider({ dx: Math.sin(a), dz: Math.cos(a), speed: 1.2 + rnd() * 2, side: 0, top: 0 });
    }
    for (const id of ids) {
      const b = bs.find(q => q.id === id), l = Math.hypot(b.x - cue.x, b.z - cue.z);
      consider({ dx: (b.x - cue.x) / l, dz: (b.z - cue.z) / l, speed: 1.8, side: 0, top: 0 });
    }
  }
  const s = best.s, g = Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283 * rnd());
  const a = Math.atan2(s.dx, s.dz) + g * L.err;
  return { ...s, dx: Math.sin(a), dz: Math.cos(a), speed: s.speed * (1 + (rnd() - 0.5) * L.err * 6), spot, v: best.v };
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope)
  self.onmessage = e => self.postMessage({ id: e.data.id, shot: choose(e.data.balls, e.data.game, e.data.level) });

import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/physics.js';
import { judge, newGame } from '../js/rules.js';
import { choose, simulate } from '../js/ai.js';
import { near, seeded, run, energy } from './helpers.js';
const { R, makeBall, strike, step, DT, settled } = P;

test('the computer finishes games, and better levels win in fewer shots', () => {
  const play = (level, seed) => { const rnd = seeded(seed); let bs = P.rack(rnd), g = newGame('two'), ms = 0;
    while (g.winner === null && g.shots < 150) {
      const t = performance.now(), s = choose(bs, g, level, rnd); ms = Math.max(ms, performance.now() - t);
      if (s.spot) { const c = bs[0]; Object.assign(c, { x: s.spot[0], z: s.spot[1], y: R, state: 'on' }); }
      const r = simulate(bs, g, s), j = judge(g, r.info); bs = r.balls; g = j.game;
      if (j.respot8) P.place(bs, 8, 0, P.HZ / 2);
      if (bs[0].state !== 'on') P.place(bs, 0, 0, -P.HZ / 2);
    }
    assert.notEqual(g.winner, null, `${level} finished`); return [g.shots, ms]; };
  const avg = {};
  for (const l of ['easy', 'steady', 'sharp']) { const r = [11, 22, 33, 44, 55, 66].map(s => play(l, s)); avg[l] = r.reduce((a, b) => a + b[0], 0) / r.length; console.log(l, 'shots per game', avg[l].toFixed(1), 'slowest think', Math.max(...r.map(x => x[1])).toFixed(0), 'ms'); }
  assert.ok(avg.sharp < avg.easy);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/physics.js';
import { judge, newGame } from '../js/rules.js';
import { near, seeded, run, energy } from './helpers.js';
const { R, makeBall, strike, step, DT, settled } = P;

test('a stunned ball slides, then rolls at 5/7 of its speed after 2v/(7 mu g)', () => {
  const b = makeBall(0, 0, -1); strike(b, 0, 1, 2); let t = 0;
  while (Math.abs(b.vz - R * b.wx) > 1e-3) { step([b]); t += DT; }
  near(b.vz, 2 * 5 / 7, 0.01, 'rolling speed'); near(t, 2 * 2 / (7 * 0.2 * 9.81), 0.005, 'time to roll');
});
test('a tip offset of 2/5 R starts the ball in pure roll', () => {
  const b = makeBall(0, 0, -1); strike(b, 0, 1, 2, 0, 0.4); near(b.vz - R * b.wx, 0, 1e-9, 'slip');
});
test('rolling distance follows v^2 / (2 mu g)', () => {
  const b = makeBall(0, 0, -1); b.vz = 0.5; b.wx = 0.5 / R; run([b]); near(b.z + 1, 0.25 / (2 * 0.011 * 9.81), 0.01, 'distance');
});
test('stop, follow and draw', () => {
  const shot = top => { const c = makeBall(0, 0, -0.3), o = makeBall(1, 0, 0); strike(c, 0, 1, 2.5, 0, top); const bs = [c, o];
    run(bs, (ev) => ev.some(e => e[0] === 'rail')); return c.z + 2 * R; };
  assert.ok(shot(0.4) > 0.15, 'follow runs forward'); assert.ok(shot(-0.45) < -0.1, 'draw comes back');
  assert.ok(Math.abs(shot(-0.05)) < 0.1, 'near-stun stays close');
});
test('30 degree rule: a rolling cue ball leaves a half-ball hit about 34 degrees off line', () => {
  const c = makeBall(0, -R, -0.4), o = makeBall(1, 0, 0); c.vz = 1.5; c.wx = 1.5 / R; const bs = [c, o];
  run(bs, ev => ev.length); for (let i = 0; i < 700; i++) step(bs);
  near(Math.abs(Math.atan2(c.vx, c.vz)) * 180 / Math.PI, 33.7, 3, 'deflection');
});
test('cut angle is exact at break speed', () => {
  for (const v of [1, 9]) { const c = makeBall(0, -R, -0.5), o = makeBall(1, 0, 0); c.vz = v; run([c, o], ev => ev.length);
    near(Math.atan2(o.vx, o.vz) * 180 / Math.PI, 30, 3.5, `object ball at ${v} m/s (throw allowed)`); }
});
test('right english turns off the far cushion to the right', () => {
  const c = makeBall(0, 0, 0.6); strike(c, 0, 1, 2, 0.5, 0); run([c], ev => ev.length);
  // facing +z with y up, the player's right is -x
  assert.ok(c.vx < -0.1 && c.vz < 0);
});
test('balls drop in every pocket', () => {
  P.POCKETS.forEach((p, i) => { const b = makeBall(1, 0, p.corner ? Math.sign(p.z) * 0.5 : 0), tx = p.corner ? Math.sign(p.x) * (P.HX - .012) : p.x, tz = p.corner ? Math.sign(p.z) * (P.HZ - .012) : 0;
    const l = Math.hypot(tx - b.x, tz - b.z); strike(b, (tx - b.x) / l, (tz - b.z) / l, 1.5); run([b]); assert.equal(b.state, 'gone'); assert.equal(b.pocket, i); });
});
test('rules: groups, fouls and the 8', () => {
  const g = { ...newGame('two'), breaking: false }, all = [1, 2, 9];
  let j = judge(g, { first: 1, potted: [1], railAfter: false, legal: all }); assert.deepEqual(j.game.groups, ['solids', 'stripes']); assert.ok(j.again);
  j = judge(j.game, { first: 9, potted: [], railAfter: true, legal: [2] }); assert.ok(j.foul && j.game.inHand && j.game.turn === 1);
  j = judge({ ...j.game, turn: 0 }, { first: 2, potted: [8], railAfter: true, legal: [2] }); assert.equal(j.game.winner, 1);
  j = judge({ ...g, groups: ['solids', 'stripes'] }, { first: 8, potted: [8], railAfter: true, legal: [8] }); assert.equal(j.game.winner, 0);
  j = judge({ ...g, groups: ['solids', 'stripes'] }, { first: 8, potted: [8, 0], railAfter: true, legal: [8] }); assert.equal(j.game.winner, 1);
  assert.ok(judge(newGame('two'), { first: 1, potted: [8], railAfter: true, legal: all }).respot8);
});

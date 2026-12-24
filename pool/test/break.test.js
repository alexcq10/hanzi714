import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/physics.js';
import { judge, newGame } from '../js/rules.js';
import { near, seeded, run, energy } from './helpers.js';
const { R, makeBall, strike, step, DT, settled } = P;

test('energy never rises during a break, and nothing overlaps or escapes', () => {
  for (let s = 1; s < 25; s++) {
    const bs = P.rack(seeded(s * 991)); strike(bs[0], 0, 1, 9); let e = energy(bs), i = 0;
    for (; i < 60000 && !settled(bs); i++) { step(bs); const n = energy(bs); assert.ok(n <= e * (1 + 1e-6) + 1e-9, `energy ${e} -> ${n} at ${i * DT}`); e = n; }
    assert.ok(settled(bs), 'comes to rest');
    const on = bs.filter(b => b.state === 'on');
    for (const a of on) { assert.ok(Math.abs(a.x) < P.HX + 0.05 && Math.abs(a.z) < P.HZ + 0.05); for (const b of on) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2 * R - 2e-4); }
  }
});

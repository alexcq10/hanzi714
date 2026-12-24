import assert from 'node:assert/strict';
import * as P from '../js/physics.js';
const { R, makeBall, strike, step, DT, settled } = P;
export const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m}: got ${a}, expected ${b} ± ${tol}`);
export const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const run = (bs, until = () => false, max = 60000) => { const ev = []; let i = 0;
  for (; i < max && !settled(bs) && !until(ev, i); i++) step(bs, DT, (t, a, b, v) => ev.push([t, a.id, b?.id ?? b, v])); return { ev, t: i * DT }; };
export const energy = bs => bs.reduce((e, b) => e + (b.state === 'on' ? b.vx ** 2 + b.vz ** 2 + 0.4 * R * R * (b.wx ** 2 + b.wy ** 2 + b.wz ** 2) : 0), 0);


// Pool physics in SI units (metres, kilograms, seconds, radians).
// Axes: x across the table, z along it, y up. Balls stay on the cloth until they drop in a pocket.

export const R = 0.028575;          // ball radius (57.15 mm balls)
export const M = 0.170;             // ball mass
export const G = 9.81;
export const HX = 0.56, HZ = 1.12;  // half of an 8 ft table's 1.12 x 2.24 m playing surface
export const CUSHION = 0.05;        // nose to wood
export const NOSE = 0.0365;         // height of the cushion nose, above the ball's centre
export const DT = 1 / 2000;

const MU_SLIDE = 0.2, MU_ROLL = 0.011, SPIN_DECAY = 10.9;
const E_BALL = 0.95, MU_RAIL = 0.17;
const SIN = (NOSE - R) / R, COS = Math.sqrt(1 - SIN * SIN);
const K = 2.5 / R;                  // r x J / I for a solid sphere, per unit of J/m

// ---- table shape -------------------------------------------------------
const CORNER = 0.088, SIDE = 0.066;
const cA = 38 * Math.PI / 180, sA = 76 * Math.PI / 180;
const cRun = CUSHION / Math.tan(cA), sRun = CUSHION / Math.tan(sA);

export const POCKETS = [];
for (const z of [-1, 0, 1]) for (const x of [-1, 1])
  POCKETS.push(z ? { x: x * (HX + 0.018), z: z * (HZ + 0.018), r: 0.062, corner: true }
                 : { x: x * (HX + 0.048), z: 0, r: 0.058, corner: false });

// Each cushion: nose from a to b, back edge from a2 to b2 (against the wood), outward normal n.
export const CUSHIONS = [];
for (const s of [-1, 1]) {
  CUSHIONS.push({ a: [-(HX - CORNER), s * HZ], b: [HX - CORNER, s * HZ],
    a2: [-(HX - CORNER + cRun), s * (HZ + CUSHION)], b2: [HX - CORNER + cRun, s * (HZ + CUSHION)], n: [0, s] });
  for (const e of [-1, 1])
    CUSHIONS.push({ a: [s * HX, e * SIDE], b: [s * HX, e * (HZ - CORNER)],
      a2: [s * (HX + CUSHION), e * (SIDE - sRun)], b2: [s * (HX + CUSHION), e * (HZ - CORNER + cRun)], n: [s, 0] });
}
const SEGS = [];
for (const c of CUSHIONS) for (const [p, q] of [[c.a, c.b], [c.a, c.a2], [c.b, c.b2]]) {
  const dx = q[0] - p[0], dz = q[1] - p[1];
  SEGS.push({ x: p[0], z: p[1], dx, dz, l2: dx * dx + dz * dz });
}

// ---- balls -------------------------------------------------------------
export const makeBall = (id, x, z) => ({ id, x, y: R, z, vx: 0, vz: 0, vy: 0, wx: 0, wy: 0, wz: 0, state: 'on', pocket: -1, q: [0, 0, 0, 1] });
export const cloneBalls = bs => bs.map(b => ({ ...b, q: [...b.q] }));

export function rack(rnd = Math.random) {
  const balls = [makeBall(0, 0, -HZ / 2)];
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // 8 in the middle, one solid and one stripe in the back corners, the rest at random
  const solids = mix([1, 2, 3, 4, 5, 6, 7]), stripes = mix([9, 10, 11, 12, 13, 14, 15]);
  const slots = Array(15).fill(0); slots[4] = 8;
  const flip = rnd() < 0.5; slots[10] = (flip ? solids : stripes).pop(); slots[14] = (flip ? stripes : solids).pop();
  const rest = mix([...solids, ...stripes]);
  for (let i = 0; i < 15; i++) if (!slots[i]) slots[i] = rest.pop();
  const s = 2 * R + 0.00015; let i = 0;
  for (let row = 0; row < 5; row++) for (let k = 0; k <= row; k++) {
    const j = () => (rnd() - 0.5) * 0.0001;
    const b = makeBall(slots[i++], (k - row / 2) * s + j(), HZ / 2 + row * s * Math.sqrt(3) / 2 + j());
    const a = rnd() * 6.28, u = Math.acos(2 * rnd() - 1), h = rnd() * 3.14;
    b.q = [Math.sin(u) * Math.cos(a) * Math.sin(h), Math.cos(u) * Math.sin(h), Math.sin(u) * Math.sin(a) * Math.sin(h), Math.cos(h)];
    balls.push(b);
  }
  return balls.sort((a, b) => a.id - b.id);
}

// Cue strike. (dx,dz) is the unit aim, side/top are the tip offset as a fraction of R (at most 0.5).
export function strike(b, dx, dz, speed, side = 0, top = 0) {
  const off = side * side + top * top;
  const v = speed * 1.315 / (1.315 + 2.5 * off);   // an off-centre hit puts energy into spin
  b.vx = dx * v; b.vz = dz * v;
  b.wx = K * v * top * dz; b.wz = -K * v * top * dx; b.wy = K * v * side;
}

export const moving = b => b.state === 'drop' || (b.state === 'on' && (b.vx !== 0 || b.vz !== 0 || b.wx !== 0 || b.wz !== 0));
export const settled = bs => !bs.some(moving);

// Advance by dt. `on(type, a, b, strength)` hears 'ball', 'rail' and 'pocket' events.
export function step(bs, dt = DT, on) {
  const n = bs.length;
  for (let i = 0; i < n; i++) {
    const b = bs[i];
    if (b.state === 'on') { if (moving(b) || b.wy) cloth(b, dt); }
    else if (b.state === 'drop') drop(b, dt);
  }
  for (let i = 0; i < n; i++) {
    const a = bs[i]; if (a.state !== 'on') continue;
    const am = a.vx !== 0 || a.vz !== 0;
    for (let j = i + 1; j < n; j++) {
      const b = bs[j]; if (b.state !== 'on' || !(am || b.vx !== 0 || b.vz !== 0)) continue;
      const dx = b.x - a.x, dz = b.z - a.z;
      if (dx * dx + dz * dz < 4 * R * R) hitBall(a, b, dx, dz, dt, on);
    }
  }
  for (let i = 0; i < n; i++) {
    const b = bs[i]; if (b.state !== 'on' || (b.vx === 0 && b.vz === 0)) continue;
    for (let k = 0; k < 6; k++) {
      const p = POCKETS[k], dx = b.x - p.x, dz = b.z - p.z;
      if (dx * dx + dz * dz < p.r * p.r) { b.state = 'drop'; b.pocket = k; b.vy = 0; on && on('pocket', b, k, Math.hypot(b.vx, b.vz)); break; }
    }
    if (b.state === 'on' && (Math.abs(b.x) > HX - R - 0.001 || Math.abs(b.z) > HZ - R - 0.001)) rails(b, on);
  }
}

function cloth(b, dt) {
  // slip of the contact point: v + w x (0,-R,0)
  const ux = b.vx + R * b.wz, uz = b.vz - R * b.wx, u = Math.hypot(ux, uz);
  if (u > 3.5 * MU_SLIDE * G * dt) {                 // sliding: friction at the contact point changes v and w
    const f = MU_SLIDE * G * dt / u;
    b.vx -= f * ux; b.vz -= f * uz;
    b.wx += K * f * uz; b.wz -= K * f * ux;
  } else {                                           // the last of the slip goes, then the ball rolls
    b.vx -= ux * 2 / 7; b.vz -= uz * 2 / 7;
    const s = Math.hypot(b.vx, b.vz), d = MU_ROLL * G * dt;
    if (s <= d) { b.vx = b.vz = b.wx = b.wz = 0; }
    else { const k = 1 - d / s; b.vx *= k; b.vz *= k; b.wx = b.vz / R; b.wz = -b.vx / R; }
  }
  const sd = SPIN_DECAY * dt;
  b.wy = Math.abs(b.wy) <= sd ? 0 : b.wy - Math.sign(b.wy) * sd;
  b.x += b.vx * dt; b.z += b.vz * dt;
  turn(b, dt);
}

function turn(b, dt) {
  const q = b.q, x = b.wx * dt / 2, y = b.wy * dt / 2, z = b.wz * dt / 2, [a, c, d, w] = q;
  q[0] = a + w * x + y * d - z * c; q[1] = c + w * y + z * a - x * d;
  q[2] = d + w * z + x * c - y * a; q[3] = w - x * a - y * c - z * d;
  const l = 1 / Math.hypot(q[0], q[1], q[2], q[3]); q[0] *= l; q[1] *= l; q[2] *= l; q[3] *= l;
}

function hitBall(a, b, dx, dz, dt, on) {
  // Step back to the instant of first touch so the line of centres is exact at any speed.
  const rx = b.vx - a.vx, rz = b.vz - a.vz, vv = rx * rx + rz * rz, dv = dx * rx + dz * rz;
  if (dv >= 0) return;
  const c = dx * dx + dz * dz - 4 * R * R;
  const t = Math.min((dv + Math.sqrt(dv * dv - vv * c)) / vv, 2 * dt);
  const back = Math.max(0, t);
  a.x -= a.vx * back; a.z -= a.vz * back; b.x -= b.vx * back; b.z -= b.vz * back;
  let nx = b.x - a.x, nz = b.z - a.z; const l = Math.hypot(nx, nz); nx /= l; nz /= l;
  const vn = -(rx * nx + rz * nz);
  if (vn > 0) {
    const jn = (1 + E_BALL) * vn / 2;                // impulse / mass
    // slip at the contact, from cut and from spin; W = (wa + wb) x n * R
    const sx = a.wx + b.wx, sy = a.wy + b.wy, sz = a.wz + b.wz;
    const tx = -nz, tz = nx;
    const st = -(rx * tx + rz * tz) + R * ((sy * nz) * tx + (-sy * nx) * tz);
    const su = R * (sz * nx - sx * nz);
    const s = Math.hypot(st, su);
    a.vx -= jn * nx; a.vz -= jn * nz; b.vx += jn * nx; b.vz += jn * nz;
    if (s > 1e-9) {
      const mu = 0.01 + 0.108 * Math.exp(-1.088 * s); // measured ball-ball friction falls with speed
      const j = Math.min(mu * jn, s / 7), jt = j * st / s, ju = j * su / s;
      a.vx -= jt * tx; a.vz -= jt * tz; b.vx += jt * tx; b.vz += jt * tz;
      // n x (jt t + ju y): the same turn for both balls
      const wx = -nz * ju, wy = nz * jt * tx - nx * jt * tz, wz = nx * ju;
      a.wx -= K * wx; a.wy -= K * wy; a.wz -= K * wz;
      b.wx -= K * wx; b.wy -= K * wy; b.wz -= K * wz;
    }
    on && on('ball', a, b, vn);
  }
  a.x += a.vx * back; a.z += a.vz * back; b.x += b.vx * back; b.z += b.vz * back;
  // clear any overlap left in a cluster
  const ex = b.x - a.x, ez = b.z - a.z, e = Math.hypot(ex, ez), o = (2 * R - e) / 2;
  if (o > 0) { a.x -= ex / e * o; a.z -= ez / e * o; b.x += ex / e * o; b.z += ez / e * o; }
}

function rails(b, on) {
  for (const s of SEGS) {
    const px = b.x - s.x, pz = b.z - s.z;
    const t = Math.max(0, Math.min(1, (px * s.dx + pz * s.dz) / s.l2));
    let nx = s.dx * t - px, nz = s.dz * t - pz;       // from ball towards the rubber
    const d = Math.hypot(nx, nz), reach = R * COS;
    if (d >= reach || d === 0) continue;
    nx /= d; nz /= d;
    b.x -= nx * (reach - d); b.z -= nz * (reach - d);
    const vn = b.vx * nx + b.vz * nz;
    if (vn <= 0) continue;
    // contact point r = R(cos n + sin y): the nose touches above centre
    const tx = -nz, tz = nx, ax = R * COS * nx, ay = R * SIN, az = R * COS * nz;
    const cx = b.wy * az - b.wz * ay, cy = b.wz * ax - b.wx * az, cz = b.wx * ay - b.wy * ax;
    const st = (b.vx + cx) * tx + (b.vz + cz) * tz, su = cy, sl = Math.hypot(st, su);
    const e = Math.max(0.55, 0.86 - 0.035 * vn), jn = (1 + e) * vn;
    b.vx -= jn * nx; b.vz -= jn * nz;
    if (sl > 1e-9) {
      const j = Math.min(MU_RAIL * jn, sl * 2 / 7), fx = -j * st / sl * tx, fy = -j * su / sl, fz = -j * st / sl * tz;
      b.vx += fx; b.vz += fz;
      const k = K / R;
      b.wx += k * (ay * fz - az * fy); b.wy += k * (az * fx - ax * fz); b.wz += k * (ax * fy - ay * fx);
    }
    on && on('rail', b, null, vn);
  }
  // never let a ball leave the table
  const lx = HX + 0.09, lz = HZ + 0.09;
  if (Math.abs(b.x) > lx || Math.abs(b.z) > lz) { b.x = Math.max(-lx, Math.min(lx, b.x)); b.z = Math.max(-lz, Math.min(lz, b.z)); b.vx *= -0.3; b.vz *= -0.3; }
}

function drop(b, dt) {
  const p = POCKETS[b.pocket];
  b.vy -= G * dt; b.y += b.vy * dt; b.x += b.vx * dt; b.z += b.vz * dt;
  const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz);
  if (d > p.r - R) {
    const nx = dx / d, nz = dz / d, vn = b.vx * nx + b.vz * nz;
    if (vn > 0) { b.vx -= 1.35 * vn * nx; b.vz -= 1.35 * vn * nz; }
    if (d > p.r) { b.x = p.x + nx * p.r; b.z = p.z + nz * p.r; }
  }
  turn(b, dt);
  if (b.y < -0.16) { b.state = 'gone'; b.vx = b.vz = b.vy = b.wx = b.wy = b.wz = 0; }
}

// First thing a ball sent from (x,z) along (dx,dz) would touch: used by the guide line and the computer player.
export function cast(bs, x, z, dx, dz, skip = 0) {
  let best = { t: Infinity, ball: null };
  for (const b of bs) {
    if (b.state !== 'on' || b.id === skip) continue;
    const ox = b.x - x, oz = b.z - z, p = ox * dx + oz * dz; if (p <= 0) continue;
    const h = 4 * R * R - (ox * ox + oz * oz - p * p); if (h <= 0) continue;
    const t = p - Math.sqrt(h); if (t < best.t && t > -1e-4) best = { t: Math.max(0, t), ball: b };
  }
  const inX = HX - R * COS, inZ = HZ - R * COS;
  const tx = dx ? ((dx > 0 ? inX : -inX) - x) / dx : Infinity, tz = dz ? ((dz > 0 ? inZ : -inZ) - z) / dz : Infinity;
  const tr = Math.max(0, Math.min(tx, tz));
  if (tr < best.t) best = { t: tr, ball: null };
  best.x = x + dx * best.t; best.z = z + dz * best.t;
  return best;
}

export function isFree(bs, x, z, skip = 0) {
  if (Math.abs(x) > HX - R || Math.abs(z) > HZ - R) return false;
  return !bs.some(b => b.id !== skip && b.state === 'on' && Math.hypot(b.x - x, b.z - z) < 2 * R + 0.0005);
}

// Put a ball back on the table at (x,z), or the nearest free place up the centre line.
export function place(bs, id, x, z) {
  const b = bs.find(q => q.id === id); b.state = 'gone';
  for (let i = 0; i < 400; i++) {
    const zz = z + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.005;
    if (isFree(bs, x, zz, id)) { z = zz; break; }
  }
  Object.assign(b, { x, y: R, z, vx: 0, vz: 0, vy: 0, wx: 0, wy: 0, wz: 0, state: 'on', pocket: -1 });
}

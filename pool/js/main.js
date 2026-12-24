import { Matrix4, Quaternion, Vector3 } from '../vendor/three.module.min.js';
import { createView } from './render.js';
import { R, HX, HZ, DT, rack, step, strike, settled, cast, isFree, place, cloneBalls } from './physics.js';
import { newGame, legal, judge, groupOf } from './rules.js';
import { choose } from './ai.js';
import { play, unlock, setSound } from './sound.js';

const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('threelamps.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('threelamps.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const opts = { level: 'steady', cloth: 'green', guide: 'full', sound: true, buzz: true, fps: false, ...store.get('options', {}) };
const HEX = ['', '#f2b10c', '#1d4fc4', '#d3222b', '#6a35a8', '#ee6a1c', '#13884f', '#8e1f30', '#151515'];

// phase: menu | aim | swing | roll | think
let phase = 'menu', balls = rack(), game = newGame('practice'), shot = null;
let yaw = 0, height = 0.32, power = 0, spin = [0, 0], overhead = false, placing = false, swing = 0, struck = -9, shotSpeed = 0, cpuPlan = null, clock = 0, fast = 1, used = store.get('played', false);
const cueBall = () => balls[0], dir = () => [Math.sin(yaw), Math.cos(yaw)];
const cpuTurn = () => game.mode === 'cpu' && game.turn === 1;
const speedFor = p => 0.25 + 8.6 * Math.pow(p, 1.7);

let view;
try { await Promise.race([document.fonts.load('700 150px "Barlow Semi Condensed"', '0123456789').catch(() => {}), new Promise(r => setTimeout(r, 2500))]); view = await createView($('table')); }
catch (e) { console.error(e); $('result').textContent = 'This phone or browser could not start 3D graphics (WebGL 2).'; throw e; }

// ---- screen size and frame rate ---------------------------------------------
let W = 1, H = 1, scale = Math.min(devicePixelRatio || 1, 2), top = scale, floorScale = Math.min(0.8, scale), awake = 60;
const wake = (n = 40) => { awake = Math.max(awake, n); };
function resize() { W = innerWidth; H = innerHeight; view.resize(W, H, scale); const a = W / H; view.camera.fov = clamp(2 * Math.atan(Math.tan(0.31) / a) * 57.3, 36, 58); view.camera.updateProjectionMatrix(); wake(); }
addEventListener('resize', resize);
// Resolution follows the frame rate: drop pixels before dropping frames, win them back when there is room.
const gov = { sum: 0, n: 0, good: 0, ceiling: top, locked: false };
function govern(ms) {
  if (ms > 120) return;
  gov.sum += ms; if (++gov.n < 45) return;
  const avg = gov.sum / gov.n; gov.sum = gov.n = 0;
  if (opts.fps) $('meter').textContent = `${Math.round(1000 / avg)} fps, ${Math.round(W * scale)} x ${Math.round(H * scale)}`;
  if (gov.locked) return;
  if (avg > 18.2) {
    gov.good = 0; gov.ceiling = Math.max(floorScale, scale * 0.95);
    if (scale > floorScale + 0.01) { scale = Math.max(floorScale, scale * clamp(Math.sqrt(16.7 / avg), 0.7, 0.93)); resize(); }
    else if (Math.abs(avg - 33.3) < 1.5) { gov.locked = true; scale = Math.min(top, 1.3); resize(); } // battery saver holds the screen at 30
  } else if (scale < gov.ceiling - 0.02 && ++gov.good > 6) { gov.good = 0; scale = Math.min(gov.ceiling, scale * 1.08); resize(); }
}

// ---- words on screen -----------------------------------------------------------
let sayTimer;
function say(t, ms = 2600) { const e = $('say'); clearTimeout(sayTimer); if (!t) { e.classList.remove('on'); return; } e.textContent = t; e.classList.add('on'); if (ms) sayTimer = setTimeout(() => e.classList.remove('on'), ms); }
const names = () => game.mode === 'cpu' ? ['You', 'Computer'] : ['Player 1', 'Player 2'];
function hud() {
  const alive = balls.filter(b => b.id && b.state !== 'gone' && b.state !== 'drop').map(b => b.id);
  const chip = i => { const e = document.createElement('i'); e.style.setProperty('--c', HEX[i > 8 ? i - 8 : i]); if (i > 8) e.className = 's'; return e; };
  for (const p of [0, 1]) {
    const el = $('p' + p), c = el.querySelector('.chips'); el.classList.toggle('on', game.mode === 'practice' || game.turn === p);
    if (game.mode === 'practice') { el.querySelector('b').textContent = p ? `${game.shots} ${game.shots === 1 ? 'shot' : 'shots'}` : 'Practice'; c.textContent = p ? '' : `${alive.length} balls left`; continue; }
    el.querySelector('b').textContent = names()[p]; const g = game.groups[p];
    if (!g) c.textContent = 'Open table'; else { const mine = alive.filter(i => groupOf(i) === g); c.replaceChildren(...(mine.length ? mine : [8]).map(chip)); }
  }
  const mine = phase === 'aim' && !cpuTurn(); $('controls').classList.toggle('wait', !mine);
  $('view').textContent = overhead ? 'Behind cue' : 'Overhead';
  const s = $('spin').firstElementChild.style, b = $('bigBall').firstElementChild.style; s.left = b.left = 50 + spin[0] * 100 / 2 + '%'; s.top = b.top = 50 - spin[1] * 100 / 2 + '%';
  const w = [spin[1] > 0.06 ? 'follow' : spin[1] < -0.06 ? 'draw' : '', spin[0] > 0.06 ? 'right side' : spin[0] < -0.06 ? 'left side' : ''].filter(Boolean).join(', ');
  $('spinName').textContent = w ? w[0].toUpperCase() + w.slice(1) : 'Centre'; wake();
}

// ---- turns ------------------------------------------------------------------------
const save = () => store.set('game', game.winner === null ? { balls, game, yaw } : null);
function start(mode) { balls = rack(); game = newGame(mode); yaw = 0; spin = [0, 0]; overhead = false; if (Math.random() < 0.5 && mode === 'cpu') game.turn = 1; begin(); }
function begin() { $('menu').hidden = true; $('top').hidden = $('controls').hidden = false; $('result').textContent = 'Eight-ball in the back hall'; nextTurn(true); }
function nextTurn(fresh) {
  phase = 'aim'; power = 0; setPower(0); spin = [0, 0]; shot = null; fast = 1;
  const c = cueBall(); if (c.state !== 'on') place(balls, 0, 0, -HZ / 2);
  if (!fresh || !game.breaking) faceNearest();
  save(); hud();
  if (cpuTurn()) { think(); return; }
  if (fresh) say(game.breaking ? (used ? 'Your break' : 'Drag to aim. Pull the cue to shoot.') : game.mode === 'two' ? `${names()[game.turn]} to play` : 'Your shot', used ? 2200 : 6000);
}
function faceNearest() { // look towards the easiest legal ball
  const ids = legal(game, balls), c = cueBall(); let best = null, bd = 9;
  for (const b of balls) if (ids.includes(b.id) && b.state === 'on') { const d = Math.hypot(b.x - c.x, b.z - c.z), h = cast(balls, c.x, c.z, (b.x - c.x) / d, (b.z - c.z) / d), s = d + (h.ball === b ? 0 : 3); if (s < bd) { bd = s; best = b; } }
  if (best) yaw = near(Math.atan2(best.x - c.x, best.z - c.z));
}
const near = a => yaw + Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw));

let worker, ask = 0;
try { worker = new Worker(new URL('./ai.js', import.meta.url), { type: 'module' }); worker.onmessage = e => { if (e.data.id === ask) gotShot(e.data.shot); }; worker.onerror = () => { worker = null; if (phase === 'think') local(); }; } catch { worker = null; }
const local = () => { const id = ask; setTimeout(() => { if (id === ask) gotShot(choose(balls, game, opts.level)); }, 60); };
function think() { phase = 'think'; cpuPlan = null; ask++; hud(); say('Computer is lining up', 0); if (worker) worker.postMessage({ id: ask, balls: cloneBalls(balls), game, level: opts.level }); else local(); }
function gotShot(s) {
  if (phase !== 'think') return; if (s.spot) place(balls, 0, s.spot[0], s.spot[1]);
  cpuPlan = { s, from: yaw, to: near(Math.atan2(s.dx, s.dz)), t: 0 }; spin = [s.side, s.top]; hud();
}
function shoot(speed) {
  if (phase !== 'aim' && phase !== 'think') return;
  const [dx, dz] = dir(); shotSpeed = speed; swing = 0; phase = 'swing'; if (!used && !cpuTurn()) { used = true; store.set('played', true); }
  shot = { dx, dz, pull: power, side: spin[0], top: spin[1], first: null, potted: [], railAfter: false, legal: legal(game, balls), high: height }; say(''); hud();
}
function heard(type, a, b, v) {
  if (type === 'ball') { if (shot.first === null && (a.id === 0 || b.id === 0)) shot.first = a.id || b.id; play('ball', v); if (v > 2.5) buzz(8); }
  else if (type === 'rail') { if (shot.first !== null) shot.railAfter = true; play('rail', v); }
  else { shot.potted.push(a.id); play('pocket', v); buzz(25); hud(); }
}
const buzz = ms => { if (opts.buzz && navigator.vibrate) try { navigator.vibrate(ms); } catch { /* not allowed */ } };
function endShot() {
  const r = judge(game, shot), was = game.turn; game = r.game;
  if (r.respot8) place(balls, 8, 0, HZ / 2);
  if (game.winner !== null) return finish(`${names()[game.winner]} ${names()[game.winner] === 'You' ? 'win' : 'wins'}. ${game.reason}.`);
  if (game.mode === 'practice' && !balls.some(b => b.id && b.state === 'on')) return finish(`Table cleared in ${game.shots} shots.`);
  nextTurn(false);
  if (!cpuTurn() || r.message) say(r.message || (game.mode === 'two' && was !== game.turn ? `${names()[game.turn]} to play` : r.again && shot === null && game.mode !== 'practice' ? 'Still your shot' : was !== game.turn ? 'Your shot' : ''), r.foul ? 4000 : 2400);
}
function finish(text) { save(); $('result').textContent = text; openMenu(); }
function openMenu() {
  const live = phase !== 'menu' && game.winner === null && !(game.mode === 'practice' && !balls.some(b => b.id && b.state === 'on'));
  paused = phase; phase = 'menu'; $('menu').hidden = false; $('resume').hidden = !(live || store.get('game', null)); $('top').hidden = $('controls').hidden = true; $('spinPad').hidden = true; say(''); wake();
}
let paused = null;
function resume() {
  $('menu').hidden = true; $('top').hidden = $('controls').hidden = false;
  if (paused === 'roll' || paused === 'swing') { phase = paused; paused = null; hud(); return; }
  if (paused === 'menu' || paused === null) { const g = store.get('game', null); if (!g) return start('cpu'); balls = g.balls; game = g.game; yaw = g.yaw; }
  paused = null; const a = yaw; nextTurn(true); if (!cpuTurn()) yaw = a;
}

// ---- hands --------------------------------------------------------------------------
const pointers = new Map(); let gesture = null;
const canvas = $('table');
canvas.addEventListener('pointerdown', e => {
  unlock(); canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, [e.clientX, e.clientY]); wake();
  if (phase === 'roll') { fast = 3; return; }
  if (phase !== 'aim') return;
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; gesture = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), h: height }; placing = false; return; }
  const p = view.pick(e.clientX, e.clientY), c = cueBall();
  placing = !!(game.inHand && p && Math.hypot(p.x - c.x, p.z - c.z) < (overhead ? 0.13 : 0.075));
  gesture = { moved: 0, off: placing ? [c.x - p.x, c.z - p.z] : null };
});
canvas.addEventListener('pointermove', e => {
  const last = pointers.get(e.pointerId); if (!last) return; const now = [e.clientX, e.clientY]; pointers.set(e.pointerId, now);
  if (phase !== 'aim' || !gesture) return; wake();
  if (pointers.size === 2 && gesture.pinch) { const [a, b] = [...pointers.values()]; height = clamp(gesture.h - (Math.hypot(a[0] - b[0], a[1] - b[1]) - gesture.pinch) / 300, 0, 1); return; }
  if (gesture.pinch) return;
  const dx = now[0] - last[0], dy = now[1] - last[1]; gesture.moved += Math.hypot(dx, dy); if (gesture.moved < 5) return;
  const c = cueBall();
  if (placing) {
    const p = view.pick(...now); if (!p) return;
    const x = clamp(p.x + gesture.off[0], -HX + R + 0.002, HX - R - 0.002), z = clamp(p.z + gesture.off[1], -HZ + R + 0.002, game.kitchen ? -HZ / 2 : HZ - R - 0.002);
    if (isFree(balls, x, z)) { c.x = x; c.z = z; }
  } else if (overhead) {
    const p = view.pick(...last), q = view.pick(...now); if (!p || !q) return;
    const a = Math.atan2(p.x - c.x, p.z - c.z), b = Math.atan2(q.x - c.x, q.z - c.z); yaw += clamp(Math.atan2(Math.sin(b - a), Math.cos(b - a)), -0.3, 0.3);
  } else { // slow drags are fine, quick ones swing round the table
    yaw -= dx * clamp(0.0005 + Math.abs(dx) * 0.00022, 0.0005, 0.0042); height = clamp(height + dy * 0.0022, 0, 1);
  }
});
const lift = e => {
  if (!pointers.delete(e.pointerId)) return; fast = 1;
  if (phase === 'aim' && gesture && !gesture.pinch && gesture.moved < 5 && e.type === 'pointerup' && !placing) { // tap: aim there
    const p = view.pick(e.clientX, e.clientY), c = cueBall();
    if (p && Math.hypot(p.x - c.x, p.z - c.z) > 0.08 && Math.abs(p.x) < HX + 0.1 && Math.abs(p.z) < HZ + 0.1) { const b = balls.find(q => q.id && q.state === 'on' && Math.hypot(q.x - p.x, q.z - p.z) < 0.045) || p; yaw = near(Math.atan2(b.x - c.x, b.z - c.z)); }
  }
  if (!pointers.size) { gesture = null; placing = false; } wake();
};
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, lift);

const pw = $('power'); let pull = null;
function setPower(p) { power = p; $('fill').style.transform = `scaleY(${p})`; $('stick').style.transform = `translateY(${p * 62}%)`; pw.setAttribute('aria-valuenow', Math.round(p * 100)); pw.lastElementChild.textContent = p > 0.03 ? Math.round(p * 100) + '%' : 'Pull'; wake(); }
pw.addEventListener('pointerdown', e => { unlock(); if (phase !== 'aim') return; pw.setPointerCapture(e.pointerId); pull = e.clientY; });
pw.addEventListener('pointermove', e => { if (pull !== null && phase === 'aim') setPower(clamp((e.clientY - pull) / (pw.clientHeight * 0.72), 0, 1)); });
pw.addEventListener('pointerup', () => { if (pull === null) return; pull = null; if (phase !== 'aim') return; if (power > 0.03) shoot(speedFor(power)); else setPower(0); });
pw.addEventListener('pointercancel', () => { pull = null; if (phase === 'aim') setPower(0); });

const big = $('bigBall');
const setSpin = e => { const r = big.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2; const l = Math.hypot(x, y); if (l > 0.5) { x *= 0.5 / l; y *= 0.5 / l; } spin = [x, y]; hud(); };
big.addEventListener('pointerdown', e => { big.setPointerCapture(e.pointerId); setSpin(e); });
big.addEventListener('pointermove', e => { if (big.hasPointerCapture(e.pointerId)) setSpin(e); });
$('spin').onclick = () => { if (phase === 'aim') { $('spinPad').hidden = false; $('spinDone').focus({ preventScroll: true }); } };
$('spinZero').onclick = () => { spin = [0, 0]; hud(); };
$('spinDone').onclick = () => { $('spinPad').hidden = true; };
$('spinPad').onclick = e => { if (e.target === $('spinPad')) $('spinPad').hidden = true; };
$('view').onclick = () => { overhead = !overhead; hud(); };
$('menuBtn').onclick = openMenu;
for (const [id, fn] of [['goCpu', () => start('cpu')], ['goTwo', () => start('two')], ['goSolo', () => start('practice')], ['resume', resume]]) $(id).onclick = () => { unlock(); fn(); };

const applyOpts = () => { store.set('options', opts); view.setCloth(opts.cloth); setSound(opts.sound); $('meter').hidden = !opts.fps; wake(); };
for (const k of ['level', 'cloth', 'guide']) for (const i of document.querySelectorAll(`input[name=${k}]`)) { i.checked = i.value === opts[k]; i.onchange = () => { opts[k] = i.value; applyOpts(); }; }
for (const k of ['sound', 'buzz', 'fps']) { $(k).checked = opts[k]; $(k).onchange = () => { opts[k] = $(k).checked; applyOpts(); }; }

const keys = new Set();
addEventListener('keydown', e => {
  if (phase !== 'aim' || !$('spinPad').hidden) { if (e.key === 'Escape') $('spinPad').hidden = true; return; }
  if (e.key.startsWith('Arrow')) { keys.add(e.key); e.preventDefault(); wake(); }
  if (e.key === 'v') $('view').click();
  if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); unlock(); keys.add(' '); }
});
addEventListener('keyup', e => { keys.delete(e.key); if (e.key === ' ' && phase === 'aim' && power > 0.03) shoot(speedFor(power)); });
addEventListener('blur', () => { keys.clear(); });
addEventListener('contextmenu', e => e.preventDefault());

// ---- camera and cue -------------------------------------------------------------------
const pos = new Vector3(0, 1.2, -2.4), quat = new Quaternion(), wantPos = new Vector3(), wantQ = new Quaternion(), look = new Vector3(), UP = new Vector3(), m4 = new Matrix4();
let snap = true;
function camera(dt) {
  const c = cueBall(), [dx, dz] = dir(), a = W / H, tan = Math.tan(view.camera.fov / 114.6); let rate = 7;
  UP.set(0, 1, 0);
  if (phase === 'menu') {
    const t = calm ? 0.55 : 0.55 + Math.sin(clock * 0.09) * 0.35, d = a < 0.8 ? 1.75 : 1.5; look.set(0, a < 0.8 ? -0.16 : -0.05, 0.62); wantPos.set(Math.sin(t) * d * 0.72, 0.5, 0.62 - Math.cos(t) * d * 0.72); rate = 2;
  } else if (overhead) {
    const wide = a > 1, along = 2.62 / 2, across = 1.5 / 2, h = Math.max((wide ? across : along) / tan * H / (H - (wide ? 90 : 170)), (wide ? along : across) / (tan * a) * W / (W - (wide ? 160 : 70)));
    look.set(0, 0, 0); wantPos.set(0, h, 0); if (wide) { UP.set(-1, 0, 0); } else UP.set(0, 0, 1);
    const px = 2 * h * tan / H; wantPos.x += wide ? 0 : -24 * px; look.x = wantPos.x; wantPos.z += wide ? 0 : 0; look.z = wantPos.z;
  } else if (phase === 'roll') {
    const d = clamp(1.35 / (tan * Math.max(a, 0.42)) * 0.5, 1.9, 2.7), p = 0.92; look.set(dx * 0.12, 0, dz * 0.12);
    wantPos.set(look.x - dx * Math.cos(p) * d, Math.sin(p) * d, look.z - dz * Math.cos(p) * d); rate = 2.2;
  } else {
    const p = Math.min(1.25, Math.max(lerp(0.17, 1.05, height), cueLift(c.x, c.z, dx, dz, spin[1]).elev + 0.11)), d = lerp(0.92, 1.75, height) * (a < 0.8 ? 1 : 0.85), f = lerp(0.30, 0.42, height);
    look.set(c.x + dx * f, R, c.z + dz * f); wantPos.set(look.x - dx * Math.cos(p) * d, R + Math.sin(p) * d, look.z - dz * Math.cos(p) * d); rate = gesture ? 18 : 6;
  }
  m4.lookAt(wantPos, look, UP); wantQ.setFromRotationMatrix(m4);
  const k = snap ? 1 : 1 - Math.exp(-rate * dt); snap = false; pos.lerp(wantPos, k); quat.slerp(wantQ, k);
  view.camera.position.copy(pos); view.camera.quaternion.copy(quat); view.camera.updateMatrixWorld();
  return pos.distanceTo(wantPos) > 0.0004 || quat.angleTo(wantQ) > 0.0004;
}
// how far the butt must lift to clear the rail and any ball behind the cue ball
function cueLift(bx, bz, dx, dz, top) {
  const back = Math.min((HX + bx * Math.sign(dx)) / Math.max(Math.abs(dx), 1e-9), (HZ + bz * Math.sign(dz)) / Math.max(Math.abs(dz), 1e-9));
  const y = back < 0.2 ? Math.max(R + top * R, 0.047) : R + top * R;      // tight to a cushion the tip strikes high
  let elev = Math.max(0.045, Math.atan2(0.058 - y, Math.max(back, 0.2)));
  for (const b of balls) if (b.id && b.state === 'on') {
    const p = -((b.x - bx) * dx + (b.z - bz) * dz);
    if (p > 0.03 && p < 1.4 && Math.abs((b.x - bx) * dz - (b.z - bz) * dx) < R + 0.014) elev = Math.max(elev, Math.atan2(2 * R + 0.016 - y, Math.max(p - R * 0.4, 0.03)));
  }
  return { y, elev: Math.min(elev, 0.7) };
}
function drawCue() {
  const c = cueBall(), since = clock - struck, following = phase === 'roll' && since < 0.45;
  if (!(phase === 'aim' || phase === 'swing' || (phase === 'think' && cpuPlan) || following)) return view.setCue(false);
  if (following && !shot.lift) shot.lift = { y: R + shot.top * R, elev: 0.06 };
  const s = shot || { side: spin[0], top: spin[1] }, [dx, dz] = shot ? [shot.dx, shot.dz] : dir(), pulled = shot ? shot.pull : power;
  const bx = following ? shot.x : c.x, bz = following ? shot.z : c.z, lift = following ? shot.lift : cueLift(bx, bz, dx, dz, s.top);
  if (phase === 'swing') shot.lift = lift;
  let gap = 0.014 + pulled * 0.2, rise = 0;
  if (phase === 'swing') gap = lerp(gap, 0, swing ** 2);
  if (following) { const k = since / 0.45; gap = -0.05 * Math.sin(Math.min(1, k * 2.2) * 1.57) + 0.1 * Math.max(0, k - 0.4); rise = Math.max(0, k - 0.45) * 0.3; }
  const face = Math.sqrt(Math.max(0.05, 1 - s.side ** 2 - (lift.y / R - 1) ** 2)) * R + gap * Math.cos(lift.elev);
  view.setCue(true, bx - dx * face - dz * s.side * R, lift.y + gap * Math.sin(lift.elev) + rise, bz - dz * face + dx * s.side * R, dx, dz, lift.elev);
}
function drawMarks() {
  const m = view.marks; for (const k in m) m[k].visible = false;
  if (phase !== 'aim') return; const c = cueBall(), [dx, dz] = dir();
  if (game.inHand) { m.hand.visible = true; m.hand.position.set(c.x, 0.0024, c.z); }
  if (opts.guide === 'off') return;
  const h = cast(balls, c.x, c.z, dx, dz); view.lay(m.line, c.x + dx * R * 1.25, c.z + dz * R * 1.25, dx, dz, h.t - R * 2.25);
  m.ghost.visible = true; m.ghost.position.set(h.x, 0.0024, h.z);
  const ok = !h.ball || legal(game, balls).includes(h.ball.id); m.ghost.material.color.set(ok ? 0xffffff : 0xff5040);
  if (h.ball && opts.guide === 'full') {
    const nx = (h.ball.x - h.x) / (2 * R), nz = (h.ball.z - h.z) / (2 * R), cut = clamp(nx * dx + nz * dz, 0, 1); view.lay(m.obj, h.ball.x + nx * R * 1.1, h.ball.z + nz * R * 1.1, nx, nz, 0.05 + 0.3 * cut);
    const tx = dx - nx * cut, tz = dz - nz * cut, l = Math.hypot(tx, tz); if (l > 0.02) view.lay(m.tan, h.x + tx / l * R * 1.1, h.z + tz / l * R * 1.1, tx / l, tz / l, 0.2 * l);
  }
}

// ---- the loop ----------------------------------------------------------------------------
let last = performance.now(), debt = 0, drew = false;
function frame(now) {
  requestAnimationFrame(frame);
  const ms = now - last, dt = Math.min(ms / 1000, 0.1); last = now; clock += dt; if (drew) govern(ms);
  if (phase === 'aim' && keys.size) {
    const s = dt * 0.35; if (keys.has('ArrowLeft')) yaw += s; if (keys.has('ArrowRight')) yaw -= s; if (keys.has('ArrowUp')) height = clamp(height - dt * 0.7, 0, 1); if (keys.has('ArrowDown')) height = clamp(height + dt * 0.7, 0, 1);
    if (keys.has(' ')) setPower(clamp(power + dt * 0.7, 0, 1)); wake();
  }
  if (phase === 'think' && cpuPlan) {
    const c = cpuPlan; c.t += dt; const k = clamp((c.t - 0.3) / 0.9, 0, 1), e = k * k * (3 - 2 * k); yaw = lerp(c.from, c.to, e);
    const want = clamp(((c.s.speed - 0.25) / 8.6) ** (1 / 1.7), 0, 1); setPower(want * clamp((c.t - 1.35) / 0.5, 0, 1)); if (c.t > 2) { yaw = c.to; shoot(c.s.speed); }
  }
  if (phase === 'swing') {
    swing += dt / 0.11;
    if (swing >= 1) { const c = cueBall(); shot.x = c.x; shot.z = c.z; strike(c, shot.dx, shot.dz, shotSpeed, shot.side, shot.top); play('cue', shotSpeed); buzz(12); struck = clock; setPower(0); phase = 'roll'; debt = 0; }
  }
  if (phase === 'roll') { debt += Math.min(dt, 0.05) * fast; while (debt >= DT) { step(balls, DT, heard); debt -= DT; } if (settled(balls) && clock - struck > 0.5) endShot(); }
  const busy = phase === 'roll' || phase === 'swing' || phase === 'think' || (phase === 'menu' && !calm);
  const moving = camera(dt); if (busy || moving) awake = Math.max(awake, 2);
  drew = awake > 0; if (!drew) return; awake--;                       // nothing changing: rest the GPU and the battery
  view.setBalls(balls); drawCue(); drawMarks(); view.render();
}
document.addEventListener('visibilitychange', () => { last = performance.now(); gov.sum = gov.n = 0; wake(); });
applyOpts(); resize(); $('resume').hidden = !store.get('game', null); requestAnimationFrame(frame);

// Handles for automated checks
window.threeLamps = { get state() { return { phase, balls, game, yaw, power, spin, scale, overhead, height }; }, set yaw(v) { yaw = v; wake(); }, set height(v) { height = v; wake(); }, set balls(b) { balls = b; wake(); }, set game(g) { game = g; hud(); }, info: () => view.info(), lock(s) { gov.locked = true; scale = s; resize(); }, skip() { snap = true; wake(); } };
if ('serviceWorker' in navigator && window.top === window && location.protocol === 'https:' && /github\.io$|^localhost$/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});

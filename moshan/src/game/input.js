// One intent from many devices: touch stick and buttons, keyboard and mouse, or a gamepad.
export class Input {
  constructor(el, settings) {
    this.el = el; this.s = settings; this.move = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; this.held = new Set(); this.hit = new Set(); this.keys = new Set(); this.stick = null; this.lookId = null; this.enabled = false; this.sprintLock = false; this.device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'; this.pinch = new Map(); this.zoom = 0;
    const KM = { Space: 'jump', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyE: 'use', KeyF: 'use', KeyQ: 'lock', Tab: 'lock', KeyR: 'draw', ControlLeft: 'dodge', KeyC: 'dodge', KeyJ: 'attack', KeyM: 'map', Escape: 'menu', KeyP: 'photo', KeyV: 'sense', Digit1: 'g0', Digit2: 'g1', Digit3: 'g2', Digit4: 'g3', Digit5: 'g4' };
    addEventListener('keydown', e => { if (e.target.closest?.('input,select')) return; this.keys.add(e.code); this.setDevice('keys'); const a = KM[e.code]; if (a) { if (!e.repeat) this.press(a); if (a !== 'menu') e.preventDefault(); } }); addEventListener('keyup', e => { this.keys.delete(e.code); const a = KM[e.code]; if (a) this.release(a); }); addEventListener('blur', () => { this.keys.clear(); this.held.clear(); this.stick = null; this.lookId = null; this.move.x = this.move.y = 0; });
    el.addEventListener('pointerdown', e => this.down(e)); addEventListener('pointermove', e => this.moveP(e)); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => this.up(e)); el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('wheel', e => { this.zoom += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('mousemove', e => { if (document.pointerLockElement === el) { this.look.x += e.movementX * 0.0026 * this.s.sens; this.look.y += e.movementY * 0.0024 * this.s.sens; } }); this.pad = {};
  }
  setDevice(d) { if (this.device !== d) { this.device = d; this.onDevice?.(d); } }
  press(a) { if (!this.enabled && !['menu', 'map', 'photo'].includes(a)) { this.onBlocked?.(a); return; } this.held.add(a); this.hit.add(a); }
  release(a) { this.held.delete(a); }
  take(a) { const h = this.hit.has(a); this.hit.delete(a); return h; }
  down(e) {
    if (!this.enabled) return; if (e.pointerType === 'mouse') { this.setDevice('keys'); if (document.pointerLockElement !== this.el) { try { const p = this.el.requestPointerLock?.(); p?.catch?.(() => {}); } catch { /* not allowed here */ } } if (e.button === 0) this.press('attack'); if (e.button === 2) this.press('draw'); this.mouse = { x: e.clientX, y: e.clientY }; return; }
    this.setDevice('touch'); const left = this.s.lefty ? e.clientX > innerWidth * 0.55 : e.clientX < innerWidth * 0.45; if (left && !this.stick) { this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY }; this.onStick?.(this.stick); } else if (this.lookId === null) { this.lookId = e.pointerId; this.lx = e.clientX; this.ly = e.clientY; }
  }
  lookFrom(e) { if (this.lookId === null) { this.lookId = e.pointerId; this.lx = e.clientX; this.ly = e.clientY; } }
  moveP(e) {
    if (this.stick?.id === e.pointerId) { const s = this.stick, R = 52; let dx = e.clientX - s.x, dy = e.clientY - s.y, d = Math.hypot(dx, dy); if (d > R * 1.5) { s.x += dx * (1 - R * 1.5 / d); s.y += dy * (1 - R * 1.5 / d); dx = e.clientX - s.x; dy = e.clientY - s.y; d = Math.hypot(dx, dy); } s.cx = e.clientX; s.cy = e.clientY; const k = Math.min(1, Math.max(0, d - 6) / (R - 6)) / (d || 1); this.move.x = dx * k; this.move.y = -dy * k; this.sprintLock = d > R * 1.28 && dy < 0; this.onStick?.(s); }
    else if (this.lookId === e.pointerId) { const g = 0.0052 * this.s.sens; this.look.x += (e.clientX - this.lx) * g; this.look.y += (e.clientY - this.ly) * g * 0.85; this.lx = e.clientX; this.ly = e.clientY; }
    else if (e.pointerType === 'mouse' && this.enabled && document.pointerLockElement !== this.el && e.buttons) { const m = this.mouse || { x: e.clientX, y: e.clientY }; this.look.x += (e.clientX - m.x) * 0.004 * this.s.sens; this.look.y += (e.clientY - m.y) * 0.0035 * this.s.sens; this.mouse = { x: e.clientX, y: e.clientY }; }
  }
  up(e) { if (this.stick?.id === e.pointerId) { this.stick = null; this.move.x = this.move.y = 0; this.sprintLock = false; this.onStick?.(null); } if (this.lookId === e.pointerId) this.lookId = null; if (e.pointerType === 'mouse') { this.release('attack'); this.release('draw'); } }
  poll(dt) {
    const k = this.keys; if (this.device === 'keys' && !this.stick) { const x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), l = Math.hypot(x, y) || 1; this.move.x = x / l; this.move.y = y / l; }
    let gp = null; try { gp = [...(navigator.getGamepads?.() || [])].find(Boolean); } catch { /* blocked by policy */ } if (gp) { const dz = v => Math.abs(v) < 0.16 ? 0 : v, a = gp.axes.map(dz); if (a.some(v => v)) this.setDevice('pad'); if (this.device === 'pad') { this.move.x = a[0] || 0; this.move.y = -(a[1] || 0); this.look.x += (a[2] || 0) * dt * 2.9 * this.s.sens; this.look.y += (a[3] || 0) * dt * 2.1 * this.s.sens; } const B = { 0: 'jump', 1: 'dodge', 2: 'attack', 3: 'use', 4: 'g0', 5: 'draw', 6: 'sense', 7: 'attack', 8: 'map', 9: 'menu', 10: 'sprint', 11: 'lock', 12: 'g1', 13: 'g2', 14: 'g3', 15: 'g4' }; for (const i in B) { const d = gp.buttons[i]?.pressed; if (d && !this.pad[i]) { this.setDevice('pad'); this.press(B[i]); } if (!d && this.pad[i]) this.release(B[i]); this.pad[i] = d; } }
  }
  get sprint() { return this.held.has('sprint') || this.sprintLock; }
  endFrame() { this.hit.clear(); this.look.x = this.look.y = 0; this.zoom = 0; }
  reset() { this.hit.clear(); this.held.clear(); this.stick = null; this.lookId = null; this.move.x = this.move.y = 0; this.sprintLock = false; this.onStick?.(null); }
}

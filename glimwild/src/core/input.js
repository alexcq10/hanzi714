// Keyboard, gamepad and touch, boiled down to a direction, a few buttons and taps on the screen.
import { clamp } from './util.js';
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', KeyJ: 'a', KeyZ: 'a', Enter: 'a', Space: 'sp', KeyF: 'cam', KeyV: 'cam', KeyK: 'b', KeyX: 'b', KeyL: 'r', ShiftLeft: 'r', ShiftRight: 'r', KeyC: 'r', KeyI: 'm', Escape: 'm', Tab: 'm', KeyM: 'map', KeyQ: 'q', KeyE: 'q', Backspace: 'back' };
const PAD = { 0: 'a', 1: 'b', 2: 'r', 3: 'cam', 4: 'q', 5: 'q', 6: 'r', 7: 'r', 8: 'map', 9: 'm', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
export class Input {
  constructor(scr) {
    this.scr = scr; this.held = new Set(); this.hit = new Set(); this.taps = []; this.downs = []; this.stick = { x: 0, y: 0, on: false }; this.dir = { x: 0, y: 0 }; this.device = matchMedia('(pointer:coarse)').matches ? 'touch' : 'key'; this.rep = {}; this.padOld = {}; this.onAny = null; this.pointer = null;
    addEventListener('keydown', e => { const k = KEYS[e.code]; if (!k || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); if (e.repeat) return; this.set('key'); this.press(k); });
    addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) this.release(k); }); addEventListener('blur', () => { this.held.clear(); this.stick.x = this.stick.y = 0; });
    const pt = e => { const r = scr.el.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * scr.w, y: (e.clientY - r.top) / r.height * scr.h }; };
    scr.el.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') this.set('touch'); this.downs.push(pt(e)); this.pointer = { ...pt(e), sy: pt(e).y, id: e.pointerId, moved: 0 }; this.onAny?.(); });
    scr.el.addEventListener('pointermove', e => { const q = this.pointer; if (!q || q.id !== e.pointerId) return; const n = pt(e); q.moved += Math.hypot(n.x - q.x, n.y - q.y); this.drag = (this.drag || 0) + n.y - q.y; this.dragX = (this.dragX || 0) + n.x - q.x; q.x = n.x; q.y = n.y; });
    const up = e => { const q = this.pointer; if (!q || q.id !== e.pointerId) return; if (e.type === 'pointerup' && q.moved < 9) this.taps.push({ x: q.x, y: q.y }); this.pointer = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  set(d) { if (this.device !== d) { this.device = d; this.onDevice?.(d); } }
  /** The space bar hops out in the world and chooses everywhere else. */
  press(k) { if (k === 'sp') k = this.spk = this.world?.() ? 'b' : 'a'; this.held.add(k); this.hit.add(k); this.onAny?.(); }
  release(k) { if (k === 'sp') k = this.spk; this.held.delete(k); }
  poll(dt) {
    let gp = null; try { gp = [...navigator.getGamepads()].find(Boolean); } catch { /* blocked */ } let ax = 0, ay = 0;
    if (gp) { ax = Math.abs(gp.axes[0]) > 0.25 ? gp.axes[0] : 0; ay = Math.abs(gp.axes[1]) > 0.25 ? gp.axes[1] : 0; if (ax || ay) this.set('pad'); for (const i in PAD) { const d = gp.buttons[i]?.pressed; if (d && !this.padOld[i]) { this.set('pad'); this.press(PAD[i]); } if (!d && this.padOld[i]) this.release(PAD[i]); this.padOld[i] = d; } }
    const H = this.held; let x = (H.has('right') ? 1 : 0) - (H.has('left') ? 1 : 0) + ax + this.stick.x, y = (H.has('down') ? 1 : 0) - (H.has('up') ? 1 : 0) + ay + this.stick.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.dir.x = clamp(x, -1, 1); this.dir.y = clamp(y, -1, 1);
    // menu steps repeat when held
    for (const [k, on] of [['up', y < -0.5], ['down', y > 0.5], ['left', x < -0.5], ['right', x > 0.5]]) { const n = 'm' + k; if (on) { const t = this.rep[k] = (this.rep[k] ?? 0) + dt; if (t === dt || t > 0.36) { this.hit.add(n); if (t > 0.36) this.rep[k] = 0.27; } } else this.rep[k] = undefined; }
  }
  take(k) { return this.hit.delete(k); }
  down(k) { return this.held.has(k); }
  tap(x, y, w, h) { const i = this.taps.findIndex(t => t.x >= x && t.y >= y && t.x < x + w && t.y < y + h); if (i < 0) return false; this.taps.splice(i, 1); return true; }
  end() { this.hit.clear(); this.taps.length = 0; this.downs.length = 0; this.drag = 0; this.dragX = 0; }
}

// You: on foot, on a bike, on a bench.
import { person } from '../art/people.js';
import { Ent, face, DV } from './ents.js';
import { T } from './map.js';
import { clamp } from '../core/util.js';
export class Player extends Ent {
  constructor(f, x, y) { super(f, x, y); this.dir = 'd'; this.vx = this.vy = 0; this.fr = 0; this.sit = null; this.bike = false; this.me = 1; this.pep = 0; this.pose = ''; this.stepT = 0; }
  tick(dt) {
    const f = this.f, I = f.g.input, S = f.g.S; this.t += dt; if (this.pep > 0) this.pep -= dt; if (f.busy) { this.vx *= 0.7; this.vy *= 0.7; if (this.auto) this.drive(dt); return; }
    let { x, y } = I.dir; const l = Math.hypot(x, y); if (this.sit) { if (l > 0.4 && (this.sitT = (this.sitT || 0) + dt) > 0.12) f.stand(); return; } this.sitT = 0;
    const run = I.down('r') && !S.items.bike, top = this.bike ? 158 : (l > 0.92 || I.device === 'key' ? 84 : 58) * (run ? 1.2 : 1) * (this.pep > 0 ? 1.16 : 1), ac = this.bike ? 3.2 : 14; this.vx += (x * top - this.vx) * clamp(ac * dt); this.vy += (y * top * 0.94 - this.vy) * clamp(ac * dt); if (l < 0.05 && Math.hypot(this.vx, this.vy) < 4) this.vx = this.vy = 0; if (l > 0.12) { const d = face(x, y); if (!(Math.abs(Math.abs(x) - Math.abs(y)) < 0.12 && (d === this.dir || this.dir !== face(-x, -y)) && DV[this.dir][0] * x + DV[this.dir][1] * y > 0.3)) this.dir = d; }
    this.move(this.vx * dt, this.vy * dt); const sp = Math.hypot(this.vx, this.vy); if (sp > 6) { this.fr += sp * dt / (this.bike ? 15 : 9.4); this.stepT -= sp * dt; if (this.stepT < 0 && !this.bike) { this.stepT = 19; S.stats.steps++; const k = f.map.room ? T.PAVE : f.map.type(this.x >> 4, this.y >> 4); f.sfx('step', k === T.GRASS || k === T.MEADOW || k === T.FOREST || k === T.LAWN || k === T.MOOR ? 0.7 : k === T.DECK ? 0.5 : k === T.SAND ? 0.4 : 1); } } else this.fr = 0;
  }
  drive(dt) { const a = this.auto, dx = a.x - this.x, dy = a.y - this.y, d = Math.hypot(dx, dy), s = (a.sp || 60) * dt; this.fr += s / 9.4; if (d <= s) { this.x = a.x; this.y = a.y; this.auto = null; this.fr = 0; a.ok(); } else { this.x += dx / d * s; this.y += dy / d * s; this.dir = face(dx, dy); } }
  move(dx, dy) {
    const m = this.f.map, w = this.bike ? 6 : 4, n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 3) || 1; dx /= n; dy /= n; for (let i = 0; i < n; i++) {
      if (dx) { if (m.clear(this.x + dx, this.y, w)) this.x += dx; else { const k = Math.abs(dx) * 0.8; if (!dy || Math.abs(dy) < k) { if (m.clear(this.x + dx * 2, this.y - 6, w) && m.clear(this.x, this.y - k, w)) this.y -= k; else if (m.clear(this.x + dx * 2, this.y + 6, w) && m.clear(this.x, this.y + k, w)) this.y += k; else this.vx *= 0.6; } } }
      if (dy) { if (m.clear(this.x, this.y + dy, w)) this.y += dy; else { const k = Math.abs(dy) * 0.8; if (!dx || Math.abs(dx) < k) { if (m.clear(this.x - 7, this.y + dy * 2, w) && m.clear(this.x - k, this.y, w)) this.x -= k; else if (m.clear(this.x + 7, this.y + dy * 2, w) && m.clear(this.x + k, this.y, w)) this.x += k; else this.vy *= 0.6; } } } }
    // never stay wedged
    if (!m.clear(this.x, this.y, w) && !this.f.busy) { const p = this.f.free(this.x, this.y); if (p) { this.x += (p[0] - this.x) * 0.3; this.y += (p[1] - this.y) * 0.3; } }
  }
  sprite() { const S = this.f.g.S, o = S.look; if (this.sit) return person(o, this.dir, 0, 'sit'); if (this.bike) return person(o, this.dir, Math.floor(this.fr) & 3, 'bike'); if (this.pose) return person(o, this.dir, Math.floor(this.t * 5) & 3, this.pose); return person(o, this.dir, Math.hypot(this.vx, this.vy) > 6 || this.auto ? Math.floor(this.fr) & 3 : 0, this.f.rainA > 0.35 && S.items.brolly && !this.f.map.room ? 'umb' : ''); }
}

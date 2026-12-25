// Ink bolts, fireballs, raised stone and chained lightning.
import { T, V3 } from '../render/base.js';
import { Kit, C, M } from '../render/kit.js';
import { heightAt } from '../world/data.js';
const { hypot, random: R, min, max, sin, cos, PI } = Math;
export class Shots {
  constructor(g) { this.g = g; this.l = []; this.st = []; const k = new Kit(); k.rock(0, 0, 0, 1, 5, C.slate, 1.9); this.geo = k.geo(); this.pool = Array.from({ length: 9 }, () => { const m = new T.Mesh(this.geo, g.prop.m); m.visible = false; m.renderOrder = 205; g.R.opaque.add(m); g.R.addCaster(m, g.prop.depth, false); return m; }); }
  add(o) { this.l.push({ t: 0, k: 0, ...o }); }
  stones(x, z, r, n, life) { for (let i = 0; i < n; i++) { const m = this.pool.find(q => !q.visible); if (!m) return; const cy = this.g.cam.yaw, a = PI / 2 - cy + 0.95 + (i + 0.5) / n * 4.38 + (R() - 0.5) * 0.4, px = x + cos(a) * r, pz = z + sin(a) * r, s = 0.6 + R() * 0.5; m.visible = true; m.position.set(px, heightAt(px, pz) - 4, pz); m.rotation.set((R() - 0.5) * 0.3 + sin(a) * 0.2, a, -cos(a) * 0.2); m.scale.set(s, s * 1.5, s); this.st.push({ m, y: heightAt(px, pz) + 0.5, t: -i * 0.02, life }); } }
  update(dt) {
    const g = this.g, P = g.player; for (const s of this.st) { s.t += dt; const u = min(1, max(0, s.t / 0.16)), o = max(0, s.t - s.life); s.m.position.y = s.y - 4 * (1 - u) - o * o * 9; if (o > 0.8) { s.m.visible = false; s.end = true; } } this.st = this.st.filter(s => !s.end);
    this.l = this.l.filter(q => {
      q.t += dt; if (q.home && !q.home.dead && q.home.state !== 'die') { const to = V3(q.home.pos.x, q.home.aimY ?? q.home.pos.y + 1, q.home.pos.z).sub(q.p), sp = q.v.length(); q.v.lerp(to.normalize().multiplyScalar(sp), min(1, dt * (3 + q.t * 14))).setLength(sp + dt * 16); } if (q.g) q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); const p = q.p;
      if (q.foe) { for (let i = 0; i < 2; i++) g.fx.add({ k: 1, x: p.x - q.v.x * dt * i * 0.5 + (R() - 0.5) * 0.1, y: p.y + (R() - 0.5) * 0.1, z: p.z - q.v.z * dt * i * 0.5, life: 0.26, s0: q.r * 0.8, s1: 0.04, c: [0.012, 0.01, 0.02], a: 0.95 }); g.fx.add({ k: 0, add: 1, x: p.x, y: p.y, z: p.z, life: 0.05, s0: q.r * 2.2, s1: q.r * 2, c: [0.8, 0.25, 1.4], a: 0.9 }); if (P.state !== 'dead' && hypot(p.x - P.pos.x, p.z - P.pos.z) < q.r + 0.34 && p.y > P.pos.y - 0.2 && p.y < P.pos.y + 1.8) { const h = P.hurt(q.dmg, V3(p.x - q.v.x, p.y, p.z - q.v.z)); if (h || P.state !== 'roll') { g.fx.ink(p, 14, 0.8); return false; } } }
      else { for (let i = 0; i < 3; i++) g.fx.add({ k: i ? 0 : 4, add: i ? 1 : 0, x: p.x + (R() - 0.5) * 0.2, y: p.y + (R() - 0.5) * 0.2, z: p.z + (R() - 0.5) * 0.2, vy: 0.8, life: i ? 0.3 : 0.6, s0: q.r * (i ? 1.0 : 0.6), s1: i ? 0.05 : 0.9, c: i ? [3.4, 1.1, 0.22] : [0.10, 0.08, 0.07], a: i ? 0.8 : 0.35 }); g.fx.add({ k: 0, add: 1, x: p.x, y: p.y, z: p.z, life: 0.05, s0: q.r * 2.4, s1: q.r * 2.2, c: [5, 1.9, 0.5], a: 0.9 }); for (const f of g.targets()) if (hypot(p.x - f.pos.x, p.z - f.pos.z) < q.r + f.r + 0.3 && Math.abs(p.y - (f.aimY ?? f.pos.y + 1)) < (f.hy || 1.6)) return this.boom(q); }
      if (p.y < heightAt(p.x, p.z) + 0.08 || p.y < 0 || g.built.blocked(p.x, p.y, p.z)) { if (!q.foe) return this.boom(q); g.fx.ink(p, 10, 0.6); return false; } return q.t < q.life;
    });
  }
  boom(q) { const g = this.g, p = q.p; g.audio.play('fire', 0.8); g.cam.kick(0.25); g.fx.sparks(p, 22, [5, 2, 0.5], 11); for (let i = 0; i < 9; i++) { g.fx.add({ k: 0, add: 1, x: p.x + (R() - 0.5), y: p.y + (R() - 0.5) * 0.7, z: p.z + (R() - 0.5), vy: 1.5, life: 0.4, s0: 0.5, s1: 1.4 * q.pow, c: [4, 1.4, 0.3], a: 0.8 }); g.fx.add({ k: 4, x: p.x + (R() - 0.5), y: p.y, z: p.z + (R() - 0.5), vy: 2, life: 1.3, s0: 0.5, s1: 1.8, c: [0.09, 0.075, 0.07], a: 0.5, drag: 0.95 }); } g.fx.seal(1, p.x, p.z, 3.4 * q.pow, 0.4, [1, 0.5, 0.15], { y: p.y - 1 }); for (const f of g.targets()) if (hypot(p.x - f.pos.x, p.z - f.pos.z) < 3.0 * q.pow + f.r && Math.abs(p.y - (f.aimY ?? f.pos.y)) < 4) f.hit(q.dmg, p, { push: 5, heavy: true, col: [4, 1.6, 0.4] }); return false; }
  clear() { this.l.length = 0; }
}

// Today in Glim: three small things worth doing, new every morning.
import { hash } from '../core/util.js';
export const JOYS = [
  ['hop', 40, 'Hop 40 times'], ['coin', 15, 'Pick up 15 coins from the ground'], ['puddle', 3, 'Stamp in 3 puddles'], ['tramtop', 5, 'Ride on the roof of a tram', 's'], ['waved', 8, 'Wave at 8 people'], ['boing', 10, 'Bounce on things 10 times'], ['kick', 10, 'Kick a ball 10 times'], ['tree', 3, 'Run into 3 trees'], ['lamp', 2, 'Run into 2 lamp posts'], ['jet', 1, 'Set off a hydrant'], ['leaves', 2, 'Jump in 2 piles of leaves'],
  ['note', 3, 'Add 3 things to the Guide'], ['glint', 1, 'Find a Glint', 0, S => Object.keys(S.gl).length < 55], ['kidhop', 3, 'Get 3 children hopping'], ['glide', 5, 'Glide for 5 seconds in all', 's', S => S.items.brolly], ['snap', 2, 'Take 2 photographs', 0, S => S.items.camera], ['toy', 1, 'Get a capsule toy'], ['eat', 2, 'Eat 2 things'], ['play', 1, 'Play a game, any game'], ['cartop', 4, 'Stand on a moving car', 's'], ['startle', 3, 'Dash past 3 people, close'], ['pet', 3, 'Pet 3 animals'], ['chat', 4, 'Chat with 4 people'],
];
const J = Object.fromEntries(JOYS.map(j => [j[0], j]));
export class Joy {
  constructor(f) { this.f = f; }
  get S() { return this.f.S; }
  list() { const j = this.S.joy; return j ? j.l.map(([k, v]) => ({ k, v, n: J[k][1], t: J[k][2], sec: J[k][3], done: v >= J[k][1] })) : []; }
  /** A fresh three each day, once you have settled in. */
  pulse() { const S = this.S; if ((S.flags.intro || 0) < 2 || S.joy?.d === S.day && S.joy.l.every(q => J[q[0]])) return; const pool = JOYS.filter(j => !j[4] || j[4](S)), l = []; for (let i = 0; l.length < 3; i++) { const j = pool[Math.floor(hash(S.day, i, 23) * pool.length)]; if (!l.some(q => q[0] === j[0]) && !S.joy?.l.some(q => q[0] === j[0])) l.push([j[0], 0]); if (i > 60) break; } const first = !S.joy; S.joy = { d: S.day, l }; this.f.hud.joyT = 7; if (first) this.f.g.wait(9).then(() => this.f.g.toast('Three small things for today. See Stories.', 'star', 3.5, 1)); }
  on(k, v) {
    const S = this.S, j = S.joy, q = j?.l.find(a => a[0] === k); if (!q || q[1] >= J[k][1]) return; const o = Math.floor(q[1]); q[1] = Math.min(J[k][1], q[1] + v); if (Math.floor(q[1]) !== o) { this.f.hud.joyK = k; this.f.hud.joyT = Math.max(this.f.hud.joyT || 0, 2.4); } if (q[1] < J[k][1]) return; const all = j.l.every(a => a[1] >= J[a[0]][1]), g = this.f.g; S.coins += 10; S.stats.earned += 10; S.stats.joys = (S.stats.joys || 0) + 1; this.f.hud.joyT = 4; g.wait(0.3).then(() => { g.audio.sfx('quest'); g.toast(`${J[k][2]}. Done!  +10`, 'star', 2.8); }); if (all) g.wait(2.6).then(() => { S.n.free = (S.n.free || 0) + 1; S.coins += 20; S.stats.earned += 20; g.audio.jingle('win'); g.toast('All three! +20, and a free go on a capsule machine', 'capsule', 4, 1); });
  }
}

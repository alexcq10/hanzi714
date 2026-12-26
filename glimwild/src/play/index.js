// The front desk for everything you can do: works out which activity, runs it, and writes down how it went.
import { show } from './act.js';
import { Cab, Tower, Claw } from './arcade.js';
import { Skim, Hoops, Darts, Rowing } from './sport.js';
import { Busk, Piano } from './music.js';
import { Shift } from './kitchen.js';
import { Stars, Film, Wheel, Horses } from './sights.js';
import { Ride } from './ride.js';
import { Fishing } from './fish.js';
import { isNight, world } from '../world/field.js';

const COST = { cab: 1, tower: 1, claw: 2 };
/** Play again for as long as they like (and can pay). */
async function rounds(g, id, make, seen) { for (;;) { const a = make(), r = await show(g, a); if (!r) { if (a.t > 20) seen({ score: 0 }); return null; } seen(r); if (!r.again) return r; const c = COST[id] || 0; if (c && g.S.coins < c) { g.toast('Not enough coins', 'gold', 1.6); return r; } if (c) g.story.pay(-c); } }
export async function play(g, id, a, f = g.field) {
  const S = g.S, note = k => g.note('fun', k); let r; if (f) f.busy++; if (!['tram', 'train', 'nine', 'arrive', 'film'].includes(id)) f?.joy.on('play', 1); try { switch (id) {
    case 'fish': return await g.run(new Fishing(g, a));
    case 'cab': return await rounds(g, id, () => new Cab(g), q => { note('cab'); if (q.score > 420) { if (S.flags.old) g.story.token('arcade'); } });
    case 'tower': return await rounds(g, id, () => new Tower(g), () => note('tower'));
    case 'claw': return await rounds(g, id, () => new Claw(g), () => note('claw'));
    case 'skim': return await rounds(g, id, () => new Skim(g), () => note('skim'));
    case 'hoops': return await rounds(g, id, () => new Hoops(g), () => note('hoops'));
    case 'darts': return await rounds(g, id, () => new Darts(g), q => { note('darts'); if (q.win && !S.n.dartwin) { S.n.dartwin = 1; g.story.pay(15, 'Maud pays up'); } });
    case 'shift': r = await show(g, new Shift(g)); if (r) { g.story.pay(r.pay, 'Shift done'); note('shift'); S.time = (S.time + 1) % 24; } return r;
    case 'busk': { let song = 'folk', name = 'The Long Way Round'; if (S.songs.fig2) { const k = await g.ask('fig', 'What\'ll it be?', ['The Long Way Round', 'Glimwild']); if (k === 1) { song = 'title'; name = 'Glimwild'; } } const b = new Busk(g, { song, name }); r = await show(g, b); b.clean(); if (r) { g.story.pay(r.pay, 'From the case'); note('busk'); } return r; }
    case 'piano': { const b = new Piano(g); r = await show(g, b); b.clean(); return r; }
    case 'stars': { note('stars'); g.note('dark', 'star'); const sky = S.n.sky ||= [], all = ['kettle', 'cat', 'light', 'tram']; let k = S.flags.old && !S.tok.stars ? 'tram' : all.slice(0, S.flags.old ? 4 : 3).find(q => !sky.includes(q)) || all[S.day % (S.flags.old ? 4 : 3)]; r = await show(g, new Stars(g, k)); if (r) { if (!sky.includes(r)) sky.push(r); if (r === 'tram' && S.flags.old) g.story.token('stars'); } return r; }
    case 'film': { const own = S.songs.reel4 ? [0, 1, 2, 3] : [0, 1, 2], next = S.songs.reel4 && !S.n.saw4 ? 3 : own[(S.n.film || 0) % own.length]; r = await show(g, new Film(g, next)); if (r) { if (next === 3) S.n.saw4 = 1; else S.n.film = (S.n.film || 0) + 1; S.time = (S.time + 1.4) % 24; note('film'); } return r; }
    case 'wheel': r = await show(g, new Wheel(g)); if (r) { note('wheel'); if (isNight(S.time)) g.note('dark', 'pier'); } return r;
    case 'horses': r = await show(g, new Horses(g)); if (r) { note('horses'); if (r.score > 9) g.story.pay(3, 'Hobb slips you'); } return r;
    case 'boat': { const b = new Rowing(g); await g.fade(() => { const J = world().spots.jetty; if (f.rid) f.enter('', J.x, J.y - 10, 'u'); b.place(); }, 'iris', 0.4); r = await show(g, b); await g.fade(() => b.clean(), 'iris', 0.35); note('boat'); return 1; }
    case 'tram': return await show(g, new Ride(g, 'tram', a));
    case 'train': { const home = a?.home; await show(g, new Ride(g, 'train', { home, d: home ? -1 : 1 })); note('train'); S.time = (S.time + 0.4) % 24; await g.fade(() => { if (home) f.enter('station', undefined); else f.enter('', world().spots.halt.x, world().spots.halt.y + 8, 'd'); }, 'fade', 0.3); return 1; }
    case 'nine': return await show(g, new Ride(g, 'nine', { ...a, d: a?.back ? -1 : 1 }), 'fade', 0.5);
    case 'arrive': return await show(g, new Ride(g, 'arrive', a), 'fade', 0.5);
    default: g.toast('Closed today'); return null;
  } } finally { if (f) f.busy--; if (g.field) { g.field.over = null; g.field.music(); } }
}

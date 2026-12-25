// Who lives where, what they say, and what roams outside.
import { GLIMS } from './dex.js';
import { POI, nearest } from '../world/gen.js';
import { R } from '../core/util.js';
import { Torch, Wild } from '../world/ents.js';

const NIGHT = h => h >= 19.8 || h < 5.2;
/** Grown-up form for a level. */
export const grown = (id, lv) => { while (GLIMS[id].evo && lv >= GLIMS[id].evo[1]) id = GLIMS[id].evo[0]; return id; };
const WILD = {
  meadow: [['flufflet', 5], ['fizzbit', 4], ['buzzlet', 3]], woods: [['sporelin', 5], ['buzzlet', 3], ['flufflet', 1]], coast: [['crabble', 6], ['flufflet', 1], ['fizzbit', 1]], dunes: [['cactot', 5], ['baskid', 5]], mire: [['boglin', 5], ['sporelin', 3], ['shellume', 1]], frost: [['snowlet', 6], ['pebblet', 2], ['shellume', 2]], crags: [['pebblet', 5], ['fizzbit', 3], ['buzzlet', 2]], night: [['duskit', 4], ['noctermaw', 2], ['boglin', 2], ['shellume', 1]],
  sea: [['crabble', 5], ['boglin', 1], ['jellume', 1]],
};
const AFTER = { meadow: [['duskit', 3]], woods: [['duskit', 4]], coast: [['jellume', 5], ['duskit', 1]], dunes: [['duskit', 3]], mire: [['duskit', 2]], frost: [['duskit', 2], ['shellume', 2]], crags: [['duskit', 4]], night: [], sea: [['jellume', 8]] };
export function wildTable(reg, night, S) { const L = [...(WILD[reg] || WILD.meadow), ...(night ? AFTER[reg] || [] : [])]; let n = R() * L.reduce((a, q) => a + q[1], 0); for (const [id, w] of L) if ((n -= w) < 0) return id; return L[0][0]; }
export const levelAt = (g, reg) => { const n = g.tier(); return reg === 'night' ? 29 + R.int(0, 3) + (g.S.flags.ended ? 5 : 0) : ({ meadow: 3, woods: 6, coast: 7, dunes: 8, mire: 9, frost: 9, crags: 10 }[reg] || 5) + n * 5 + R.int(0, 2) + (g.S.flags.ended ? 6 : 0); };

export const TRAINERS = [
  { id: 'pip', look: 'kid', name: 'Pip', at: [103, 124], team: [['flufflet', 0]], base: 4, gold: 40, intro: 'My Flufflet can beat your anything!', lose: 'Aw. He says he slipped.', after: 'We are training. He is mostly napping.' },
  { id: 'nell', look: 'girl', name: 'Nell', at: [150, 121], team: [['fizzbit', 0], ['buzzlet', 0]], base: 6, gold: 70, intro: 'No running on the road! Unless it is after me!', lose: 'You run well.', after: 'Hold the sprint until your feet catch. Glims like the wind.' },
  { id: 'moss', look: 'scout', name: 'Scout Moss', at: [66, 109], team: [['sporelin', 0], ['buzzlet', 1]], base: 7, gold: 90, intro: 'Nobody walks the Whisperwood unlit. Show me your light.', lose: 'Bright enough.', after: 'Leaf Glims hide in the tall grass here. The Oak will want one.' },
  { id: 'snuf1', look: 'snuffer', name: 'Snuffer Wat', at: [40, 101], team: [['duskit', 0], ['sporelin', 0]], base: 8, gold: 110, intro: 'Temple is closed. Forever, ideally.', lose: 'My shift ends at six anyway.', after: 'Vesper says the dark is only shy. I believe it. Mostly in daytime.' },
  { id: 'barley', look: 'farmer', name: 'Barley', at: [140, 143], team: [['pebblet', 0], ['flufflet', 1]], base: 7, gold: 90, intro: 'Mind the turnips. Mind them with your life.', lose: 'The turnips are impressed.', after: 'East is sand. I tried turnips there. We do not talk about it.' },
  { id: 'sefa', look: 'nomad', name: 'Sefa', at: [187, 165], team: [['cactot', 0], ['baskid', 1]], base: 9, gold: 120, intro: 'The dunes test everyone. Today, I am the dunes.', lose: 'The dunes yield.', after: 'Ember Glims sun themselves near the road until noon.' },
  { id: 'snuf2', look: 'snuffer', name: 'Snuffer Ives', at: [201, 170], team: [['boglin', 0], ['duskit', 1]], base: 11, gold: 140, intro: 'Cinder put the kiln out with a teacup. You had to be there.', lose: 'I wish I had not been here.', after: 'Hot in there still. That is grief, Cinder says.' },
  { id: 'dory', look: 'sailor', name: 'Dory', at: [178, 111], team: [['crabble', 0], ['crabble', 1]], base: 8, gold: 110, intro: 'Two crabs. No waiting.', lose: 'Two very tired crabs.', after: 'A Tide friend will carry you over any water. Hold on to the ears.' },
  { id: 'mar', look: 'sailor', name: 'Marlo', at: [176, 86], team: [['jellume', 0], ['crabble', 0]], base: 11, gold: 140, intro: 'I have rowed past the Drowned Bell. It used to answer.', lose: 'Rowed right past me.', after: 'No bell, no way home in fog. Please light it.' },
  { id: 'hale', look: 'climber', name: 'Hale', at: [153, 78], team: [['pebblet', 1], ['fizzbit', 0]], base: 11, gold: 140, intro: 'The way up is through me. Sorry. It is a narrow path.', lose: 'After you, then.', after: 'Cracked boulders break for a Stone friend. I just climb over.' },
  { id: 'brun', look: 'climber', name: 'Brun', at: [182, 48], team: [['fizzbit', 0], ['buzzlet', 0], ['pebblet', 1]], base: 13, gold: 190, intro: 'You smell that? That is the sky about to do something.', lose: 'The sky did something.', after: 'Something nests at the top. I heard it change its mind once.' },
  { id: 'oona', look: 'scout', name: 'Scout Oona', at: [98, 78], team: [['flufflet', 1], ['snowlet', 0]], base: 10, gold: 130, intro: 'Halt! Sorry. I always wanted to say that.', lose: 'You may proceed. Oh, I wanted to say that too.', after: 'It gets cold from here. So do the Glims.' },
  { id: 'anso', look: 'monk', name: 'Brother Anso', at: [58, 38], team: [['snowlet', 0], ['shellume', 1]], base: 12, gold: 150, intro: '. . .', lose: '. . . !', after: 'I have taken a vow of silence. It is going poorly.' },
  { id: 'snuf3', look: 'snuffer', name: 'Snuffer Odd', at: [47, 27], team: [['duskit', 0], ['snowlet', 0], ['boglin', 1]], base: 13, gold: 180, intro: 'Captain Rime said to stop you. Rime also said to wear a hat. I forgot one of those.', lose: 'It was the hat.', after: 'When the organ stopped, I heard something under it. Breathing.' },
  { id: 'wick', look: 'elder', name: 'Old Hob', at: [78, 151], team: [['boglin', 0], ['sporelin', 1]], base: 10, gold: 130, intro: 'I have lived in this mire sixty years. Fight me. Nobody visits.', lose: 'Best Tuesday in ages.', after: 'South-west are the Lullaby Graves. Go at night. Bring fire. Hum.' },
  { id: 'snuf4', look: 'snuffer', name: 'Snuffer Quill', at: [222, 95], team: [['crabble', 0], ['boglin', 0]], base: 12, gold: 160, intro: 'I swam here. In this coat. You are not getting in.', lose: 'I am still wet.', after: 'Brine cries when nobody is looking. Everybody is looking.' },
  { id: 'snuf5', look: 'snuffer', name: 'Snuffer Vane', at: [121, 35], team: [['noctermaw', 0], ['mirefen', 0]], base: 30, flat: 1, gold: 400, intro: 'You lit all four. Do you know what you have done?', lose: 'Then go and see.', after: 'Go up. Vesper is not a monster. Neither is the other one.' },
];
/** A standing spot beside the road, and which way to face it. */
function roadside(w, L, x, y) { const ok = (i, X, Y) => L.free(i, X, Y) && !w.road[i] && [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => w.road[w.id(X + a, Y + b)] || w.road[w.id(X + a * 2, Y + b * 2)]); const p = L.take(nearest(w, x, y, ok, 16) || nearest(w, x, y, L.free, 16)); if (!p) return null; let dir = 'd'; for (const [d, a, b] of [['d', 0, 1], ['u', 0, -1], ['r', 1, 0], ['l', -1, 0]]) if (w.road[w.id(p[0] + a, p[1] + b)] || w.road[w.id(p[0] + a * 2, p[1] + b * 2)]) { dir = d; break; } return [p[0], p[1], dir]; }

let spots = null;
/** People outdoors. Same places every time. */
function outdoors(g, m) {
  const w = m.w, L = m.things; if (!spots) { spots = { tr: TRAINERS.map(t => roadside(w, L, ...t.at)) }; const near = (k, dx, dy, rad = 5) => L.take(nearest(w, POI[k].x + dx, POI[k].y + dy, (i, x, y) => !w.wet(i) && !w.o[i] && !w.face(x, y), rad)); spots.t = {}; for (const [id, k, dx, dy] of FOLK) spots.t[id] = near(k, dx, dy); spots.flock = [[96, 137], [131, 116], [126, 146]].map(([x, y]) => L.take(nearest(w, x, y, L.free, 12))); spots.graves = [[-3, -2], [3, -2], [-3, 3], [3, 3]].map(([x, y]) => L.take(nearest(w, POI.grave.x + x, POI.grave.y + y, (i, X, Y) => !w.wet(i) && !w.o[i] && !w.face(X, Y), 5))); }
  const out = [], st = g.story; TRAINERS.forEach((t, i) => { const s = spots.tr[i]; if (s) out.push({ ...t, x: s[0] * 16 + 8, y: s[1] * 16 + 13, dir: s[2], sight: 74, beat: () => !!g.S.beat[t.id], spot: n => st.trainer(n.f, n, t), use() { st.trainer(this.f, this, t, 1); } }); });
  for (const [id, , , , o] of FOLK) { const p = spots.t[id]; if (!p) continue; out.push({ id, x: p[0] * 16 + 8, y: p[1] * 16 + 13, dir: 'd', ...o, use: st.talk((q, f, n) => (o.run || chat(o.lines))(g, f, n)) }); }
  return out;
}
export const extras = () => spots;
const pick = (S, a) => { S.lineN = (S.lineN || 0) + 1; return a[S.lineN % a.length]; };
const chat = lines => async (g, f, n) => { const v = lines(g.S, g); await g.say(n.look, pick(g.S, v), { name: n.name }); };
const lit = S => Object.keys(S.beacons).length;
const FOLK = [
  ['gran', 'wick', -8, -1, { look: 'gran', when: S => S.flags.starter && !S.flags.blade, run: (g, f, n) => g.story.granBlade(f, n) }],
  ['bram', 'wick', 3, 1, { look: 'man', name: 'Bram', wander: 26, lines: S => S.flags.ended ? ['Stars! Actual ones! I counted nine before I cried.', 'Best harvest moon in years.'] : lit(S) ? ['One more light on the hill at night. We all saw it.', 'They say you just walked in and lit it. As if it were a candle.'] : ['The Hollow Oak went out on Tuesday. You could hear the birds stop.', 'Heading out? Hold your ground until the ring closes, then tap. That is the whole trick of a Glim fight.'] }],
  ['june', 'wick', -5, 3, { look: 'woman', name: 'June', wander: 26, lines: S => S.flags.ended ? ['My girl sleeps with the window open now.'] : ['If grass moves and there is no wind, that is a Glim. Say hello.', 'Swing first and you get the first move. Get jumped from behind and they do.', 'Berry bushes come back in a minute or two. So do the geese.'] }],
  ['tim', 'wick', 5, 7, { look: 'kid', name: 'Tim', wander: 34, lines: () => ['I am going to be a lamplighter. I have the hat ordered.', 'If you hold the sword button you go FWOOSH.', 'My cousin saw a gold Fizzbit. She says it sparkled on purpose.'] }],
  ['harbor', 'tide', 1, 4, { look: 'sailor', name: 'Coxswain', wander: 22, lines: S => S.beacons.bell ? ['Hear that? Every hour, on the hour. Beautiful.'] : ['No bell, no boats. The Drowned Bell is north-east, past the last pier.', 'Crabbles hide in the shore grass. Any of them will ferry you, if you ask nicely.'] }],
  ['lena', 'tide', -5, 1, { look: 'woman', name: 'Lena', wander: 22, lines: () => ['Jellumes come in at night to look at our windows. We leave one lamp on for them.', 'There is a lighthouse south of here. The keeper writes, but nobody can row the letters.'] }],
  ['bazaar', 'dust', -2, 2, { look: 'nomad', name: 'Izzet', wander: 22, lines: S => S.beacons.kiln ? ['Bread again! Pots again! Complaints again! Everything is normal.'] : ['No kiln, no pots. No pots, no soup. It is a crisis.', 'The Sunken Kiln is south-east, past the oasis. Bring something that burns.'] }],
  ['yaz', 'dust', 2, 3, { look: 'girl', name: 'Yaz', wander: 30, lines: () => ['Smash the cracked rocks! There is ore in them sometimes. The smith pays in swords.', 'Baskids are lazy till ten. Then WHOOM.'] }],
  ['ede', 'pine', -2, 2, { look: 'climber', name: 'Ede', wander: 20, lines: S => S.beacons.organ ? ['The whole mountain hums again. My knees approve.'] : ['The Frost Organ used to play itself. Every storm, a different hymn.', 'It is all ice in there. You slide until you hit something. Choose what.'] }],
  ['tov', 'pine', 1, 2, { look: 'kid', name: 'Tov', wander: 26, lines: () => ['I licked the lamp post. Do not.', 'The observatory lady collects motes. The floaty gold ones. She gives good stuff.'] }],
  ['tink', 'camp', 0, 1, { look: 'nomad', name: 'Tinker Rook', run: (g, f, n) => g.story.cup(f, n) }],
];

const at = (x, y) => ({ x: x * 16 + 8, y: y * 16 + 14 });
/** People indoors. */
function indoors(g, id) {
  const st = g.story, S = g.S, [town, home] = id.split(':'), T = (o, run) => ({ dir: 'd', ...o, use: st.talk((q, f, n) => run(g, f, n)) }); switch (home) {
    case 'home': return [T({ ...at(6, 3), look: 'gran', id: 'gran', when: () => !S.flags.starter || S.flags.blade }, (g, f, n) => st.gran(f, n))];
    case 'lab': return [T({ ...at(7, 4), look: 'oriel', id: 'oriel' }, (g, f, n) => st.oriel(f, n)), T({ ...at(4, 5), look: 'wren', id: 'wren', dir: 'r', when: () => S.flags.labOpen && !S.flags.starter }, g => g.say('wren', 'Go on, pick. Oriel said you go first. Oriel is very fair and very slow.'))];
    case 'lodge': return [T({ ...at(6, 2), look: 'keeper', id: 'keeper', far: 1 }, (g, f, n) => st.lodge(f, n))]; case 'shop': return [T({ ...at(5, 1), look: 'shop', id: 'shop' }, (g, f, n) => st.shop(f, town))];
    case 'baker': return [T({ ...at(4, 2), look: 'woman', name: 'Marta', id: 'baker' }, (g, f, n) => st.baker(n))]; case 'farm': return [T({ ...at(6, 2), look: 'farmer', name: 'Farmer Odo', id: 'odo', wander: 12 }, (g, f, n) => st.farm(n))];
    case 'captain': return [T({ ...at(5, 3), look: 'sailor', name: 'Captain Isbel', id: 'isbel' }, (g, f, n) => st.letter(n))]; case 'nets': return [T({ ...at(5, 3), look: 'elder', name: 'Netty', id: 'netty' }, (g, f, n) => st.nets(n))];
    case 'smith': return [T({ ...at(4, 2), look: 'smith', name: 'Hessa', id: 'hessa' }, (g, f, n) => st.smith(n))]; case 'dancer': return [T({ ...at(5, 3), look: 'girl', name: 'Sil', id: 'sil' }, (g, f, n) => st.dancer(n))];
    case 'monk': return [T({ ...at(5, 2), look: 'monk', name: 'Sister Vell', id: 'vell' }, (g, f, n) => st.monk(f, n))]; case 'observatory': return [T({ ...at(6, 2), look: 'elder', name: 'Doctor Auric', id: 'auric' }, (g, f, n) => st.observatory(n))];
    case 'lighthouse': return [T({ ...at(4, 2), look: 'elder', name: 'Keeper Tam', id: 'tam' }, (g, f, n) => st.keeper(n))];
  } return [];
}
export const npcsFor = (g, id, m) => id === 'over' ? outdoors(g, m) : indoors(g, id);
/** Things placed outdoors that are part of a story: the lost flock, the grave torches, the roost. */
export function statics(g, f, add) {
  const S = g.S, q = extras(); if (!q) return; q.flock.forEach((p, i) => { if (p) add(p[0], p[1], () => S.quests.flock === 1 && !S.flags['fl' + i] ? new Wild(f, p[0] * 16 + 8, p[1] * 16 + 12, 'flufflet', 4, { quest: 'flock', idx: i, mood: 'calm', keep: 1 }) : null); }); q.graves.forEach((p, i) => { if (p) add(p[0], p[1], () => { const t = new Torch(f, p[0] * 16 + 8, p[1] * 16 + 13, S.flags.graves ? 1 : 0); t.grave = 1; const l = t.light.bind(t); t.light = () => { const r = l(); if (r) g.story.graveLit(f); return r; }; return t; }); });
  add(POI.roost.x, POI.roost.y + 2, () => S.dex.tempestrel === 2 || S.flags.stormGone ? null : new Wild(f, POI.roost.x * 16 + 8, POI.roost.y * 16 + 42, 'tempestrel', 36, { quest: 'storm', mood: 'calm', keep: 1, big: 1 }));
}
export function onEnter(g, f, id) { g.story.entered(f, id); }

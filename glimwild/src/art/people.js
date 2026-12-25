// People are built from the same shapes as Glims, so one description gives walking sprites, battle poses and portraits.
import { e, c, p, eye, mouth, dot, raster } from './shape.js';

const HAIR = {
  short: { d: (h, H) => [e(32, 15, 14.6, 9.6, h, H), p('18,16 18,25 22,19 26,23 30,17 35,22 39,17 43,22 46,18 46,14', h, { ...H, ne: 1 })], u: (h, H) => [e(32, 19, 15, 13, h, H)], s: (h, H) => [e(34, 16, 14, 10.6, h, H), e(41, 21, 7, 8, h, { ...H, ne: 1 }), p('20,16 19,23 24,18 27,22 31,15', h, { ...H, ne: 1 })] },
  spiky: { d: (h, H) => [p('16,24 12,14 19,14 16,4 25,8 28,-1 34,7 42,0 43,9 51,6 47,14 53,16 47,24 44,18 40,23 36,17 31,23 27,17 22,23 20,18', h, H)], u: (h, H) => [p('15,26 11,14 19,14 16,4 25,8 28,-1 34,7 42,0 43,9 51,6 47,14 53,16 48,28 40,33 32,31 24,33', h, H)], s: (h, H) => [p('19,20 15,12 23,11 24,2 32,7 39,-1 41,8 50,5 48,13 55,16 48,22 50,29 41,29 36,19 30,22 26,17', h, H)] },
  long: { d: (h, H) => [p('16,16 15,40 22,38 21,20 43,20 42,38 49,40 48,16', h, { ...H, ne: 1 }), e(32, 14.6, 15.4, 9.6, h, H), p('19,15 19,24 26,17 32,15 39,17 45,24 45,14', h, { ...H, ne: 1 })], u: (h, H) => [e(32, 18, 15.4, 13, h, H), p('17,18 15,42 24,44 32,42 40,44 49,42 47,18', h, { ...H, ne: 1 })], s: (h, H) => [e(34, 16, 14.4, 11, h, H), p('33,16 48,16 51,40 43,43 36,38 38,24', h, { ...H, ne: 1 }), p('20,16 19,23 25,17', h, { ...H, ne: 1 })] },
  bun: { d: (h, H) => [e(32, 3.4, 6.6, 5.6, h, H), e(32, 14.4, 14.6, 9, h, H), p('18,15 18,23 24,16 40,16 46,23 46,14', h, { ...H, ne: 1 })], u: (h, H) => [e(32, 18, 15, 12.6, h, H), e(32, 7, 7, 6, h, H)], s: (h, H) => [e(34, 15.6, 14, 10.6, h, H), e(41, 20, 7, 8, h, { ...H, ne: 1 }), e(45, 6.6, 6, 5.6, h, H)] },
  tails: { d: (h, H) => [e(13, 24, 5, 8, h, H), e(51, 24, 5, 8, h, H), e(32, 14.6, 15, 9.4, h, H), p('18,15 18,23 27,16 32,20 37,16 46,23 46,14', h, { ...H, ne: 1 })], u: (h, H) => [e(13, 24, 5, 8, h, H), e(51, 24, 5, 8, h, H), e(32, 18, 15, 12.6, h, H)], s: (h, H) => [e(34, 15.6, 14, 10.6, h, H), e(41, 20, 6, 7, h, { ...H, ne: 1 }), e(47, 25, 5, 8.6, h, H)] },
  bald: { d: () => [], u: () => [], s: () => [] },
};
const HAT = {
  cap: { d: (h, H) => [e(32, 11, 15.4, 8.6, h, H), p('17,12 47,12 49,17 32,19.4 15,17', h, { ...H, l: -0.8 })], u: (h, H) => [e(32, 13, 15.6, 10.6, h, H)], s: (h, H) => [e(33, 11.4, 14.6, 8.8, h, H), p('26,12 12,17 11,20 30,18.4', h, { ...H, l: -0.8 })] },
  hood: { d: (h, H) => [p('15,30 13,14 22,4 32,1 42,4 51,14 49,30 44,33 45,20 39,13 25,13 19,20 20,33', h, H)], u: (h, H) => [e(32, 18, 17, 16, h, H), p('26,4 32,-3 38,4', h, { ...H, ne: 1 })], s: (h, H) => [p('24,32 25,18 21,10 28,3 38,1 48,8 51,20 48,33', h, H)] },
  snuff: { d: (h, H) => [p('22,13 27,-3 37,-3 42,13', h, H), p('14,12 50,12 51,17 32,20 13,17', h, H), dot(32, -5, 'ember', 3, 3, H), p('23,8 41,8 42,11 22,11', 'ember', { ...H, flat: 2, ne: 1 })], u: (h, H) => [p('22,14 27,-3 37,-3 42,14', h, H), p('14,13 50,13 51,18 32,21 13,18', h, H)], s: (h, H) => [p('24,13 29,-3 39,-3 44,13', h, H), p('12,14 50,11 51,16 32,19 12,19', h, H), p('25,8 43,8 44,11 24,11', 'ember', { ...H, flat: 2, ne: 1 })] },
  straw: { d: (h, H) => [e(32, 13.4, 22, 5, h, { ...H, l: -0.4 }), e(32, 8, 12, 7.6, h, H), p('20,9 44,9 44,12 20,12', 'ember', { ...H, flat: 3, ne: 1 })], u: (h, H) => [e(32, 15, 22, 5.4, h, { ...H, l: -0.4 }), e(32, 9, 12, 8, h, H), p('20,10 44,10 44,13 20,13', 'ember', { ...H, flat: 3, ne: 1 })], s: (h, H) => [e(32, 13.4, 22, 5, h, { ...H, l: -0.4 }), e(33, 8, 12, 7.6, h, H), p('21,9 45,9 45,12 21,12', 'ember', { ...H, flat: 3, ne: 1 })] },
  crown: { d: (h, H) => [p('20,12 18,-1 25,5 32,-4 39,5 46,-1 44,12', h, H), dot(32, 6, 'rose', 3, 3, H)], u: (h, H) => [p('20,14 18,0 25,6 32,-3 39,6 46,0 44,14', h, H)], s: (h, H) => [p('22,12 20,-1 27,5 34,-4 41,5 47,-1 45,12', h, H)] },
  beanie: { d: (h, H) => [e(32, 10.4, 15, 9.6, h, H), p('16,11 48,11 48,17 16,17', h, { ...H, l: 0.8 }), e(32, -0.4, 4, 3.6, 'frost', H)], u: (h, H) => [e(32, 12, 15.4, 11, h, H), p('16,16 48,16 48,22 16,22', h, { ...H, l: 0.8 }), e(32, 0.6, 4, 3.6, 'frost', H)], s: (h, H) => [e(33, 10.6, 14.6, 9.6, h, H), p('18,11 48,11 48,17 18,17', h, { ...H, l: 0.8 }), e(35, -0.4, 4, 3.6, 'frost', H)] },
};

/** look: {skin,hair,style,hat,hatC,top,coat,legs,boots,cape,beard,apron,scarf,eye,size,glasses}; dir d|u|s; ph walk phase 0..3; act idle|swing|hold|cheer|hurt */
export function personDef(k, dir = 'd', ph = 0, act = '') {
  const H = { g: 'n' }, sk = k.skin || 'skin', top = k.top || 'tide', lg = k.legs || 'umber', bt = k.boots || 'umber', st = [0, 1, 0, -1][ph], bob = st ? -1.6 : 0, P = [], y = v => v + bob;
  const N = { g: 'n' }, side = dir === 's', up = dir === 'u';
  const foot = (x, s, o = {}) => { const lift = s > 0 ? -3.4 : 0; if (side) { const dx = -s * 6; P.push(c(x, 47, 4, x + dx, 55 + (s < 0 ? -1.6 : 0), 3.6, lg, { ...N, ...o }), e(x + dx - 1, 57.4 + (s < 0 ? -1.6 : 0), 5, 2.9, bt, { ...N, ...o })); } else P.push(c(x, 47, 4.4, x, 54 + lift * 0.7, 3.8, lg, { ...N, ...o }), e(x, 57 + lift, 4.6, 3, bt, { ...N, ...o })); };
  const cape = () => k.cape && P.push(p(up ? `${20 - st},${y(33)} ${44 - st},${y(33)} ${49 + st},55 40,57 32,55.4 24,57 ${15 + st},55` : side ? `36,${y(33)} 46,${y(35)} ${54 + Math.abs(st) * 3},54 44,56 36,52` : `20,${y(34)} 44,${y(34)} 49,53 15,53`, k.cape, N));
  const arm = (x, s, o = {}) => { let x2, y2; if (act === 'cheer') { x2 = x + (x < 32 ? -6 : 6); y2 = 20; } else if (act === 'swing' && !o.off) { x2 = side ? x - 13 : x + (x < 32 ? 2 : 0); y2 = up ? 26 : side ? 38 : 49; } else if (act === 'hold' && !o.off) { x2 = side ? x - 10 : x + 4; y2 = side ? 36 : 42; } else { x2 = side ? x + s * 6 : x + (x < 32 ? -2.4 : 2.4); y2 = side ? 46 : 45.4 - Math.abs(s) * (s > 0 ? 3 : 0); } P.push(c(x, y(37.4), 3.6, x2, y(y2), 3.2, k.coat || top, { ...N, l: o.off ? -0.8 : 0 }), e(x2, y(y2 + (act === 'cheer' ? -2.4 : 2)), 3.1, 2.9, sk, { ...N, l: o.off ? -0.6 : 0 })); };
  if (k.robe) P.push(p(`${side ? 25 : 22},${y(38)} ${side ? 41 : 42},${y(38)} ${46 + st},58.6 ${18 + st},58.6`, k.robe, N), e(32 + st * 2, 56, 13.6, 4, k.robe, { ...N, ne: 1 }));
  if (!up) cape();
  if (!k.robe) { if (side) { foot(33, -st, { l: -0.9 }); foot(31, st); } else { foot(26.6, st); foot(37.4, -st); } }
  if (side) arm(35, st, { off: 1 });
  if (!side && up && act === 'swing') arm(43, 0);
  P.push(c(32, y(37.6), side ? 7 : 8.8, 32, y(45), side ? 7.4 : 9, k.coat || top, N));
  if (k.coat && !up) P.push(p(side ? `23,${y(31)} 29,${y(31)} 28,${y(55)} 22,${y(55)}` : `28,${y(30)} 36,${y(30)} 36.6,${y(55)} 27.4,${y(55)}`, top, { ...N, in: 1, flat: 3 }));
  if (k.apron && !up) P.push(p(side ? `22,${y(38)} 30,${y(38)} 31,${y(54)} 22,${y(54)}` : `25,${y(37)} 39,${y(37)} 41,${y(54)} 23,${y(54)}`, k.apron, { ...N, flat: 4 }));
  P.push(p(`20,${y(46.6)} 44,${y(46.6)} 44,${y(48.8)} 20,${y(48.8)}`, 'umber', { ...N, in: 1, flat: 1 }));
  if (k.pack && up) P.push(e(32, y(41), 7.6, 7.4, 'umber', N), p(`25,${y(37)} 39,${y(37)} 39,${y(41)} 25,${y(41)}`, 'umber', { ...N, l: 0.8 }), dot(32, y(42), 'gold', 4, 2.4, N)); if (k.pack && side) P.push(e(41.6, y(41), 5, 7, 'umber', N));
  if (side) arm(33, -st); else if (up && act === 'swing') arm(21, 0, { off: 1 }); else { arm(21, st, act === 'swing' ? { off: 1 } : {}); arm(43, -st); }
  if (up) cape();
  // head
  const hx = side ? 31 : 32, hy = y(21.4);
  P.push(e(hx, hy, 13.8, 12.8, sk, { ...N, l: 0.7 })); if (side && k.style === 'bald') P.push(e(38, y(23), 2.4, 3.2, sk, { ...N, l: -0.6 }));
  const E = k.eye || 'umber', yy = y(25.6);
  if (!up) { const X = side ? [22.6] : [26.4, 37.6]; X.forEach(x => P.push(eye(x, yy, 2, { g: 'n', c: E, shut: act === 'hurt' }))); if (!side) P.push(mouth(31.4, y(31), act === 'cheer' ? 'o' : k.mood || 'smile', { ...N, big: 1 })); P.push(dot(side ? 25 : 22, y(30), 'rose', 4, 2.2, { ...N, big: 1 })); if (!side) P.push(dot(42, y(30), 'rose', 4, 2.2, { ...N, big: 1 })); if (k.glasses) X.forEach(x => P.push(e(x, yy, 4.4, 4.4, 'frost', { ...N, flat: 4, l: 0 }), eye(x, yy, 1.4, N))); if (k.beard) P.push(side ? p(`17,${y(27)} 34,${y(26)} 33,${y(34)} 25,${y(41)} 18,${y(35)}`, k.beard, N) : p(`19,${y(26)} 25,${y(29)} 39,${y(29)} 45,${y(26)} 43,${y(35)} 32,${y(42)} 21,${y(35)}`, k.beard, N)); if (k.brow) X.forEach(x => P.push(dot(x, yy - 5, k.brow, 4, 5, { ...N, h: 1.6 }))); }
  const sh = a => a.map(q => { const o = { ...q }; if (o.pts) o.pts = o.pts.map(v => [v[0], v[1] + bob - 1.6]); else { o.y += bob - 1.6; if (o.y2 !== undefined) o.y2 += bob - 1.6; } return o; });
  if (k.style !== 'none') P.push(...sh((HAIR[k.style || 'short'][dir])(k.hair || 'umber', N)));
  if (k.hat) P.push(...sh(HAT[k.hat][dir](k.hatC || 'ember', N)));
  if (k.scarf) { P.push(e(32, y(34.4), side ? 8 : 10, 3.6, k.scarf, N)); if (side || up) P.push(c(side ? 39 : 38, y(35), 2.8, side ? 49 + Math.abs(st) * 3 : 41 + st * 2, y(side ? 38 - Math.abs(st) * 2 : 46), 2.4, k.scarf, N)); else P.push(c(37, y(35), 2.8, 38 + st, y(43), 2.4, k.scarf, N)); }
  if (k.lantern && act !== 'swing') { const lx = side ? 26 : up ? 20 : 45, ly = 50; P.push(e(lx, y(ly), 3.8, 4.4, 'gold', { ...N, l: 0.8 }), dot(lx, y(ly - 5), 'umber', 1, 4, { ...N, h: 1.4 })); }
  return { soft: 1, tall: 8, wide: 8, parts: P };
}

const cache = new Map();
export const FIELD = 0.42;
/** Baked field sprite. dir may be 'l' or 'r'. */
export function personSprite(id, look, dir, ph, act = '', S = FIELD) {
  const key = id + dir + ph + act + S; let r = cache.get(key); if (r) return r;
  if (dir === 'r') { const l = personSprite(id, look, 'l', ph, act, S), cv = document.createElement('canvas'); cv.width = l.w; cv.height = l.h; const g = cv.getContext('2d'); g.translate(l.w, 0); g.scale(-1, 1); g.drawImage(l.c, 0, 0); r = { ...l, c: cv, ox: l.w - l.ox }; }
  else r = raster(personDef(look, dir === 'l' ? 's' : dir, ph, act), S * (look.size || 1), 0);
  cache.set(key, r); return r;
}

export const LOOKS = {
  hero: { skin: 'skin', hair: 'umber', style: 'short', hat: 'cap', hatC: 'ember', top: 'cream', coat: 'tide', legs: 'umber', boots: 'earth', scarf: 'ember', pack: 1, lantern: 1 },
  hero2: { skin: 'skin', hair: 'ember', style: 'tails', hat: 'cap', hatC: 'teal', top: 'cream', coat: 'violet', legs: 'umber', boots: 'earth', scarf: 'gold', pack: 1, lantern: 1 },
  hero3: { skin: 'umber', hair: 'shade', style: 'spiky', top: 'cream', coat: 'ember', legs: 'stone', boots: 'earth', scarf: 'teal', pack: 1, lantern: 1 },
  wren: { skin: 'tan', hair: 'frost', style: 'spiky', top: 'violet', coat: 'shade', legs: 'stone', scarf: 'gold', eye: 'violet', lantern: 1 },
  oriel: { skin: 'skin', hair: 'frost', style: 'bun', robe: 'teal', top: 'teal', glasses: 1, scarf: 'cream' },
  gran: { skin: 'skin', hair: 'frost', style: 'bun', robe: 'rose', top: 'rose', apron: 'cream', size: 0.94 },
  keeper: { skin: 'tan', hair: 'rose', style: 'long', top: 'cream', coat: 'rose', apron: 'cream', legs: 'stone' },
  shop: { skin: 'umber', hair: 'shade', style: 'short', top: 'cream', coat: 'gold', apron: 'leaf', beard: 'shade' },
  man: { skin: 'tan', hair: 'earth', top: 'leaf', legs: 'stone' }, woman: { skin: 'skin', hair: 'gold', style: 'long', top: 'rose', robe: 'rose' },
  farmer: { skin: 'tan', hair: 'umber', hat: 'straw', hatC: 'sand', top: 'cream', coat: 'tide', legs: 'tide' }, kid: { skin: 'skin', hair: 'umber', style: 'spiky', top: 'gold', legs: 'tide', size: 0.82 }, girl: { skin: 'umber', hair: 'shade', style: 'tails', top: 'teal', robe: 'teal', size: 0.82 },
  elder: { skin: 'tan', hair: 'frost', style: 'bald', beard: 'frost', brow: 'frost', robe: 'violet', top: 'violet' }, sailor: { skin: 'tan', hair: 'umber', beard: 'umber', hat: 'beanie', hatC: 'tide', top: 'frost', legs: 'tide' },
  nomad: { skin: 'umber', hair: 'shade', hat: 'hood', hatC: 'sand', robe: 'sand', top: 'sand' }, climber: { skin: 'skin', hair: 'ember', hat: 'beanie', hatC: 'ember', top: 'gold', coat: 'pine', legs: 'stone', scarf: 'gold' }, monk: { skin: 'tan', style: 'bald', robe: 'gold', top: 'ember', coat: 'gold' },
  smith: { skin: 'umber', hair: 'earth', style: 'bald', beard: 'ember', top: 'stone', apron: 'umber', legs: 'stone', size: 1.08 }, scout: { skin: 'tan', hair: 'leaf', hat: 'hood', hatC: 'pine', top: 'leaf', coat: 'pine', legs: 'umber', cape: 'pine' }, dancer: { skin: 'umber', hair: 'violet', style: 'long', top: 'gold', robe: 'ember' },
  snuffer: { skin: 'skin', hair: 'earth', hat: 'snuff', hatC: 'shade', top: 'stone', coat: 'shade', legs: 'shade', boots: 'ink', mood: 'flat', eye: 'violet' }, tallow: { skin: 'tan', hair: 'gold', style: 'long', hat: 'snuff', hatC: 'violet', top: 'cream', coat: 'violet', legs: 'shade', cape: 'shade', mood: 'flat' },
  cinder: { skin: 'umber', hair: 'ember', style: 'spiky', top: 'ember', coat: 'shade', legs: 'shade', cape: 'ember', mood: 'flat', size: 1.08 }, brine: { skin: 'skin', hair: 'teal', style: 'bun', hat: 'snuff', hatC: 'tide', top: 'frost', coat: 'tide', legs: 'shade', cape: 'tide', mood: 'flat' }, rime: { skin: 'frost', hair: 'frost', style: 'long', top: 'frost', coat: 'stone', robe: 'stone', cape: 'frost', mood: 'flat' },
  vesper: { skin: 'skin', hair: 'shade', style: 'long', hat: 'crown', hatC: 'stone', top: 'violet', robe: 'shade', coat: 'shade', cape: 'violet', mood: 'flat', eye: 'violet', size: 1.1 },
};

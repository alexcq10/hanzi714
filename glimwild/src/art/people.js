// Townspeople. One small description gives walking sprites in four directions, a seated pose and a portrait.
import { Px, U, dz } from './px.js';
import { e, c, p, eye, mouth, dot, raster } from './shape.js';
import { rng, hash } from '../core/util.js';

const lv = (r, l) => U[r][l < 0 ? 0 : l > 5 ? 5 : l];
const CX = 14, FY = 38, W = 28, H = 41;
const LONG = ['coat', 'dress', 'robe', 'raincoat', 'labcoat'];

/** o: sk hair hc top tc t2 bot bc sh hat ha acc[] kid old wide. dir d|u|l|r, f 0..3 walk, pose ''|sit|wave|play|fish|umb|bike */
function draw(o, dir, f, pose) {
  const q = new Px(W, H), kid = o.kid ? 1 : 0, legH = kid ? 6 : 9, torH = kid ? 7 : 9, sit = pose === 'sit' || pose === 'bike', walk = !sit && (f & 1), bob = walk ? 1 : 0;
  const foot = FY, hip = foot - legH - (sit ? -3 : 0), ty = hip - torH + 1 + bob, hy = ty - 10, sk = o.sk || 'skin', skl = sk === 'deep' ? 1 : 3, skr = sk === 'deep' ? 'umber' : sk, S = l => lv(skr, skl + l), T = l => lv(o.tc, 3 + l), T2 = l => lv(o.t2 || 'cream', 3 + l), B = l => lv(o.bc, 2 + l), HH = l => lv(o.hc, (o.hl ?? 2) + l), SH = o.sh || 'umber';
  const side = dir === 'l' || dir === 'r', back = dir === 'u', R = (x, y, w, h, v) => q.rect(CX + x, y, w, h, v), long = LONG.includes(o.top), wd = o.wide ? 1 : 0;
  // legs
  const skirt = o.bot === 'skirt' || o.top === 'dress' || o.top === 'robe', bare = o.bot === 'shorts' || skirt, legc = (l) => bare ? (o.tights ? lv(o.tights, 1 + l) : S(l)) : B(l);
  if (sit) { if (side) { R(-1, hip - 1, 7, 4, (i, j) => B(j ? 0 : 1)); R(4, hip + 2, 3, 5, (i) => legc(i ? 0 : 1)); R(4, hip + 6, 4, 2, U[SH][1]); } else { R(-4, hip - 1, 4, 4, (i, j) => B(j ? 0 : 1)); R(1, hip - 1, 4, 4, (i, j) => B(j ? 0 : 1)); R(-4, hip + 3, 3, 4, legc(0)); R(1, hip + 3, 3, 4, legc(-1)); R(-4, hip + 6, 3, 2, U[SH][1]); R(1, hip + 6, 3, 2, U[SH][1]); } }
  else if (side) {
    const st = f === 1 ? 3 : f === 3 ? -3 : 0, leg = (dx, sh, far) => { for (let j = 0; j < legH; j++) { const x = Math.round(dx * j / legH); R(-1 + x + (far ? 0 : 0), hip + j, 3, 1, (i) => legc((far ? -1 : 0) + (i === 0 ? 1 : i === 2 ? -1 : 0))); } R(-1 + dx, foot - 1, 5, 2, (i, j) => lv(SH, far ? 1 : j ? 1 : 3)); if (bare && !skirt) R(-1, hip, 4, 3, B(0)); };
    leg(-st, 0, 1); leg(st, 0, 0);
  } else for (const s of [-1, 1]) { const up = f === 1 && s === 1 || f === 3 && s === -1 ? 2 : 0, x = s < 0 ? -4 : 1; R(x, hip, 3 + wd, legH - up, (i, j) => j < 3 && o.bot === 'shorts' ? B(i ? 0 : 1) : legc((i === 0 ? 1 : i === 2 ? -1 : 0) - (up ? 1 : 0))); R(x - (s < 0 ? 0 : 0), foot - 1 - up, 3 + wd, 2, (i, j) => lv(SH, (j ? 1 : 3) - (up ? 1 : 0))); }
  // arms behind
  const swing = walk ? (f === 1 ? 2 : -2) : 0, slv = ['tee', 'dress', 'overalls', 'vest'].includes(o.top) ? 3 : 9, arm = (x, y, dy, dx = 0, far = 0, n = torH - 1) => { for (let j = 0; j < n; j++) { const X = x + Math.round(dx * j / n); R(X, y + j, 2, 1, (i) => j >= n - 2 ? S(far ? -1 : 0) : j < slv ? T((i ? -1 : 0) - far) : S((i ? -1 : 0) - far)); } };
  if (side) arm(-1, ty + 1, 0, -swing * 1.6, 1);
  // torso
  const tw = (side ? 6 : 9) + wd * 2, tx = -(tw >> 1) + (side ? 0 : 0), hem = long ? (o.top === 'coat' || o.top === 'labcoat' || o.top === 'raincoat' ? 5 : 6) : 0;
  if (hem && !sit) for (let j = 0; j < Math.min(hem, legH - 2); j++) { const fl = skirt ? (j >> 1) : (j > 2 ? 1 : 0); R(tx - fl, hip + j, tw + fl * 2, 1, (i) => T((i < 2 ? 1 : i > tw + fl * 2 - 3 ? -1 : 0) - (o.top === 'dress' && (i + j) % 4 === 0 ? 1 : 0))); if (o.top !== 'dress' && !back && !side) R(0, hip + j, 1, 1, T(-2)); }
  if (o.bot === 'skirt' && !long && !sit) for (let j = 0; j < 5; j++) R(tx - (j >> 1), hip + j, tw + (j >> 1) * 2, 1, (i) => B((i % 3 === 0 ? -1 : i < 3 ? 1 : 0) + (o.plaid && j % 3 === 1 ? 1 : 0)));
  R(tx, ty, tw, torH, (i, j) => { let l = i === 0 ? 1 : i >= tw - 2 ? -1 : 0; if (j === torH - 1) l--; if (o.top === 'stripe' && j % 3 === 1) return T2(l); if (o.top === 'check' && (i % 3 === 1 || j % 3 === 1)) return T2(l - 1); if (o.top === 'overalls' && j > 3) return lv(o.t2 || 'tide', 2 + l); return T(l); });
  if (!sit && !long) R(tx, hip, tw, 1, (o.bot === 'skirt' ? B(0) : B(-1)));
  if (!back) {
    const m = side ? 1 : 0; switch (o.top) {
      case 'coat': case 'labcoat': R(m, ty, side ? 1 : 1, torH, T(-2)); R(m - 1, ty, 3, 3, T2(1)); R(m - 2, ty, 1, 4, T(1)); R(m + 2, ty, 1, 4, T(-1)); if (!side) { R(2, ty + 5, 1, 1, U.gold[4]); R(2, ty + 7, 1, 1, U.gold[4]); } break;
      case 'suit': R(m - 1, ty, 3, 5, U.stone[5]); R(m, ty + 1, 1, 5, lv(o.t2 || 'ember', 2)); R(m - 2, ty, 1, 5, T(1)); R(m + 2, ty, 1, 5, T(-1)); break;
      case 'hoodie': R(m - 2, ty, 5, 2, T(-1)); R(m - 1, ty + 2, 1, 3, U.cream[4]); R(m + 1, ty + 2, 1, 2, U.cream[4]); if (!side) R(-2, ty + 6, 5, 2, T(-1)); break;
      case 'overalls': R(tx + 1, ty, 1, 5, lv(o.t2 || 'tide', 3)); R(tx + tw - 2, ty, 1, 5, lv(o.t2 || 'tide', 1)); R(m - 1, ty + 4, 3, 2, lv(o.t2 || 'tide', 3)); R(tx + 1, ty + 4, 1, 1, U.gold[4]); break;
      case 'apron': R(tx + 1, ty + 2, tw - 2, torH - 2, (i, j) => T2(i === 0 ? 1 : 0)); R(tx + 2, ty, 1, 3, T2(0)); R(tx + tw - 3, ty, 1, 3, T2(-1)); if (!sit) R(tx + 1, hip, tw - 2, 4, (i, j) => T2(j === 3 ? -1 : 0)); break;
      case 'uniform': R(m, ty, 1, torH, T(-1)); for (const j of [1, 3, 5]) { R(m - 1, ty + j, 1, 1, U.gold[4]); if (!side) R(m + 2, ty + j, 1, 1, U.gold[4]); } R(tx, ty + torH - 2, tw, 1, U.ink[1]); R(tx, ty, 2, 1, U.gold[3]); if (!side) R(tx + tw - 2, ty, 2, 1, U.gold[3]); break;
      case 'vest': R(tx, ty, 2, torH, T2(1)); R(tx + tw - 2, ty, 2, torH, T2(-1)); R(m, ty + 2, 1, torH - 2, T(-2)); break;
      case 'raincoat': R(m, ty, 1, torH + hem - 1, T(-2)); R(tx, ty, tw, 1, T(2)); break;
      case 'robe': R(m - 1, ty, 1, 4, T2(1)); R(m, ty + 1, 1, 3, T2(0)); R(m + 1, ty, 1, 2, T2(1)); R(tx, ty + 5, tw, 2, T2(-1)); break;
      case 'tee': if (o.logo) R(m - 1, ty + 3, 3, 2, T2(0)); break;
      default: R(m - 1, ty, 3, 1, T(-1));
    }
  } else if (o.top === 'overalls') { R(-3, ty, 1, 5, lv(o.t2 || 'tide', 3)); R(2, ty, 1, 5, lv(o.t2 || 'tide', 1)); } else if (o.top === 'hoodie') R(-3, ty, 6, 3, T(-1)); else if (o.top === 'apron') R(-3, ty + 5, 7, 1, T2(0));
  const A = o.acc || [], has = k => A.includes(k);
  // arms in front
  if (pose === 'wave' && !side) { R(5 + wd, ty - 5, 2, 7, (i, j) => j < 2 ? S(1) : T(0)); arm(-7 + (wd ? -1 : 1), ty + 1, 0); }
  else if (pose === 'play') { arm(-6 - wd, ty + 1, 0, 3); arm(5 + wd, ty + 1, 0, -3); }
  else if (pose === 'umb') { arm(-6 - wd, ty + 1, 0); R(5, ty, 2, 4, T(0)); R(5, ty - 2, 2, 3, S(0)); }
  else if (side) { if (pose === 'fish' || pose === 'bike') { R(1, ty + 3, 6, 2, (i) => i > 4 ? S(0) : T(i ? 0 : 1)); } else arm(-1, ty + 1, 0, swing * 1.6); }
  else { arm(-6 - wd, ty + 1 + (f === 1 ? 1 : 0), 0); arm(5 + wd, ty + 1 + (f === 3 ? 1 : 0), 0, 0, 1); }
  // head
  const hx = side ? 0 : 0; R(-1, ty - 1, 3, 2, S(-1)); R(-4 + hx, hy + 1, 9, 9, (i, j) => (i === 0 || i === 8) && (j === 0 || j > 6) ? 0 : S(i === 0 ? 1 : i > 6 || j > 7 ? -1 : 0));
  if (!back) {
    const I = U.ink[0], ey = hy + 6; if (side) { R(3, ey - 1, 1, 2, I); R(5, ey + 1, 1, 1, S(0)); R(2, ey + 2, 1, 1, S(-1)); R(4, ey + 3, 1, 1, S(-2)); } else { if (o.shut) { R(-3, ey, 2, 1, I); R(2, ey, 2, 1, I); } else { R(-2, ey - 1, 1, 2, I); R(2, ey - 1, 1, 2, I); } R(-3, ey + 2, 1, 1, U.rose[3]); R(3, ey + 2, 1, 1, U.rose[3]); R(0, ey + 2, 1, 1, S(-2)); }
    if (has('glasses')) { if (side) { R(2, ey - 2, 3, 1, I); R(2, ey + 1, 3, 1, I); R(4, ey - 2, 1, 4, I); R(-2, ey - 1, 4, 1, I); } else { for (const x of [-4, 1]) { R(x, ey - 2, 4, 1, I); R(x, ey + 1, 4, 1, I); R(x, ey - 1, 1, 2, I); R(x + 3, ey - 1, 1, 2, I); } } }
    if (has('shades')) R(side ? 1 : -4, ey - 2, side ? 4 : 9, 3, (i, j) => j === 2 && i === 4 ? 0 : I);
    if (has('beard')) { R(side ? 0 : -4, ey + 1, side ? 6 : 9, 4, (i, j) => j === 0 && i > 1 && i < 7 && !side ? 0 : HH(j > 2 ? -1 : 0)); if (!side) R(-1, ey + 2, 3, 1, S(-2)); } if (has('tache')) R(side ? 2 : -2, ey + 2, side ? 3 : 5, 1, HH(-1));
  }
  // hair
  const h = o.hair, cap = (n, x0 = -4, w0 = 9) => R(x0, hy, w0, n, (i, j) => (j === 0 && (i === 0 || i === w0 - 1)) ? 0 : HH(j === 0 ? 1 : i < 3 ? 1 : i > 6 ? -1 : 0));
  if (h && h !== 'bald') {
    if (back) { cap(h === 'crop' ? 6 : 8); if (['bob', 'long', 'wavy'].includes(h)) R(-5, hy + 2, 11, h === 'bob' ? 8 : 13, (i, j) => HH((i < 3 ? 1 : i > 8 ? -1 : 0) - (h === 'wavy' && (i + j) % 4 === 0 ? 1 : 0))); if (h === 'pony' || h === 'braid') R(-1, hy + 5, 3, 11, (i, j) => HH(h === 'braid' && j % 3 === 2 ? -1 : 1 - i)); if (h === 'bun') q.ball(CX, hy - 1, 3, 2.6, o.hc, (o.hl ?? 2) + 1); }
    else if (side) { cap(3); R(-4, hy + 2, 4, h === 'crop' ? 3 : 5, (i) => HH(i ? 0 : 1)); if (h !== 'crop' && h !== 'part') R(2, hy + 2, 3, 2, HH(0)); if (['bob', 'long', 'wavy'].includes(h)) R(-5, hy + 3, 4, h === 'bob' ? 7 : 12, (i, j) => HH((i ? 0 : 1) - (h === 'wavy' && (i + j) % 3 === 0 ? 1 : 0))); if (h === 'pony' || h === 'braid') { R(-6, hy + 3, 2, 9, (i, j) => HH(h === 'braid' && j % 3 === 2 ? -1 : 1)); } if (h === 'bun') q.ball(CX - 3, hy - 1, 2.6, 2.4, o.hc, (o.hl ?? 2) + 1); }
    else { cap(3); R(-4, hy + 2, 2, h === 'crop' ? 2 : 4, HH(1)); R(3, hy + 2, 2, h === 'crop' ? 2 : 4, HH(-1)); if (h === 'part') R(-3, hy + 3, 4, 1, HH(0)); if (h === 'short' || h === 'bob' || h === 'fringe') R(-3, hy + 3, 7, 1, (i) => i % 3 === 2 ? 0 : HH(0)); if (['bob', 'long', 'wavy'].includes(h)) for (const [x, l] of [[-5, 1], [4, -1]]) R(x, hy + 3, 2, h === 'bob' ? 7 : 12, (i, j) => HH(l - (h === 'wavy' && (i + j) % 3 === 0 ? 1 : 0))); if (h === 'bun') q.ball(CX, hy - 2, 3, 2.4, o.hc, (o.hl ?? 2) + 1); if (h === 'pony') R(4, hy + 1, 2, 5, HH(-1)); if (h === 'braid') R(4, ty - 1, 2, 7, (i, j) => HH(j % 3 === 2 ? -1 : 0)); }
    if (h === 'afro' || h === 'curly') { const r = h === 'afro' ? 7 : 5.6; q.ell(CX, hy + (h === 'afro' ? 2 : 1.6), r, h === 'afro' ? 5.4 : 3.6, (u, w, x, y) => back || w < 0.34 || Math.abs(u) > 0.74 ? HH((hash(x >> 1, y >> 1, 7) > 0.6 ? 1 : 0) - (u > 0.4 ? 1 : 0)) : 0); if (back) R(-5, hy + 2, 11, 6, (i, j) => HH(hash(i >> 1, j >> 1, 3) > 0.6 ? 1 : 0)); }
    if (h === 'spiky') for (const [x, y] of [[-4, -1], [-2, -2], [0, -2], [2, -2], [4, -1]]) R(x - (x > 3 ? 1 : 0), hy + y, 2, 3, HH(x < 0 ? 1 : 0));
    if (h === 'mohawk') R(-1, hy - 3, 3, back ? 9 : 5, (i) => HH(1 - i));
  }
  // hats
  const K = l => lv(o.ha || 'slate', 2 + l), top = (x, y, w, hh) => R(x, y, w, hh, (i, j) => (j === 0 && (i === 0 || i === w - 1)) ? 0 : K(j === 0 ? 1 : i < 2 ? 1 : i > w - 3 ? -1 : 0)); const fx = side ? 1 : 0;
  switch (o.hat) {
    case 'beanie': top(-5, hy - 1, 11, 4); R(-5, hy + 2, 11, 2, (i) => K(i % 2 ? 0 : 1)); R(0, hy - 3, 2, 2, K(2)); break;
    case 'cap': top(-5, hy - 1, 11, 4); if (side) R(4, hy + 2, 5, 1, K(-1)); else if (!back) R(-5, hy + 3, 11, 1, K(-1)); break;
    case 'bowler': top(-4, hy - 3, 9, 5); R(-4, hy + 1, 9, 1, K(-2)); R(-6, hy + 2, 13, 1, K(0)); break;
    case 'fedora': top(-4, hy - 3, 9, 5); R(-4, hy + 1, 9, 1, U.ink[1]); R(-7, hy + 2, 15, 1, K(0)); break;
    case 'straw': top(-4, hy - 2, 9, 4); R(-4, hy + 1, 9, 1, U.ember[2]); R(-7, hy + 2, 15, 2, (i, j) => K((i + j) % 2 ? 1 : 0)); break;
    case 'bucket': top(-5, hy - 2, 11, 4); R(-6, hy + 2, 13, 2, (i, j) => K(j ? -1 : 0)); break;
    case 'beret': R(-6, hy - 1, 11, 3, (i, j) => (j === 0 && (i < 2 || i > 8)) ? 0 : K(j ? 0 : 1)); R(-1, hy - 2, 1, 1, K(0)); break;
    case 'hard': top(-5, hy - 2, 11, 4); R(-1, hy - 3, 3, 4, K(2)); R(-6, hy + 2, 13, 1, K(0)); break;
    case 'peak': top(-5, hy - 2, 11, 3); R(-5, hy + 1, 11, 1, U.gold[3]); R(side ? 1 : -4, hy + 2, side ? 6 : 9, 1, back ? K(-1) : U.ink[0]); if (!back) R(fx * 3, hy - 1, 1, 2, U.gold[4]); break;
    case 'chef': R(-5, hy - 5, 11, 5, (i, j) => (j === 0 && (i === 0 || i === 10 || i === 5)) ? 0 : U.stone[i % 4 === 3 ? 4 : 5]); R(-4, hy, 9, 2, U.stone[4]); break;
    case 'scarf': top(-5, hy - 1, 11, 4); R(-5, hy + 2, 2, 6, K(0)); R(4, hy + 2, 2, 6, K(-1)); if (back) R(-5, hy, 11, 9, (i, j) => K((i + j) % 4 === 0 ? 1 : 0)); break;
    case 'phones': R(-5, hy - 1, 11, 1, U.ink[1]); if (!side) { R(-6, hy + 3, 2, 4, K(1)); R(5, hy + 3, 2, 4, K(0)); } else R(-2, hy + 3, 3, 4, K(1)); break;
    case 'hood': R(-5, hy - 1, 11, back ? 11 : 4, (i, j) => (j === 0 && (i === 0 || i === 10)) ? 0 : T(i < 2 ? 1 : i > 8 ? -1 : 0)); if (!back) { R(-5, hy + 2, 2, 8, T(0)); if (!side) R(4, hy + 2, 2, 8, T(-1)); } break;
    case 'flower': R(side ? -1 : 3, hy, 3, 3, (i, j) => i === 1 && j === 1 ? U.gold[4] : (i + j) % 2 ? K(2) : K(1)); break;
  }
  if (has('scarf')) { const z = l => lv(o.sc || 'ember', 3 + l); R(-4 + (side ? 1 : 0), ty - 1, side ? 7 : 9, 3, (i, j) => z(j ? 0 : 1)); if (back) R(1, ty + 1, 3, 6, (i) => z(i ? -1 : 0)); else R(side ? -4 : 2, ty + 1, 2, 6, (i, j) => z(j === 5 ? -1 : 0)); }
  if (has('pack')) { if (back) { R(-4, ty + 1, 9, 8, (i, j) => lv(o.pk || 'moss', j === 0 ? 4 : i > 6 ? 1 : 2)); R(-2, ty + 4, 5, 3, lv(o.pk || 'moss', 3)); } else if (side) R(-7, ty + 1, 4, 8, (i, j) => lv(o.pk || 'moss', i ? 2 : 3)); else { R(-4, ty, 1, 6, lv(o.pk || 'moss', 1)); R(4, ty, 1, 6, lv(o.pk || 'moss', 1)); } }
  if (has('satchel')) { const z = l => lv(o.pk || 'tan', l); if (!side) { q.line(CX - 4, ty, CX + 4, ty + 7, z(1)); R(back ? -7 : 4, ty + 6, 5, 5, (i, j) => z(j ? 2 : 3)); } else { q.line(CX + 1, ty, CX - 2, ty + 6, z(1)); R(-4, ty + 6, 6, 5, (i, j) => z(j < 2 ? 3 : 2)); } }
  if (has('camera') && !back) { R(side ? 1 : -2, ty + 3, side ? 3 : 5, 3, U.ink[1]); R(side ? 3 : 0, ty + 4, 1, 1, U.tide[4]); }
  if (has('tote') && !side) { R(-8, ty + 8, 4, 6, (i, j) => U.cream[j === 0 ? 2 : 4]); }
  if (has('cane') && !sit) { const x = side ? 6 : -7; R(x, ty + 8, 1, foot - ty - 7, U.tan[2]); R(x - 1, ty + 7, 2, 1, U.tan[3]); }
  if (has('guitar')) { if (pose === 'play') { q.ball(CX - 3, ty + 7, 4, 3.2, 'ember', 3); q.line(CX, ty + 6, CX + 8, ty + 2, U.umber[1], 2); q.set(CX - 3, ty + 7, U.ink[0]); } else if (back) { q.ball(CX, ty + 7, 4, 4, 'ember', 2); R(0, ty - 7, 2, 10, U.umber[1]); } }
  if (has('broom') && !sit) { R(7, ty - 3, 1, foot - ty + 1, U.tan[3]); R(5, foot - 4, 5, 4, (i, j) => U.sand[j === 3 ? 1 : i % 2 ? 2 : 3]); }
  if (has('bun')) q.ball(CX, hy - 1, 3, 2, o.hc, 3);
  // outline, then face the right way
  q.edge(U.ink[0]); if (dir !== 'l') return q; const m = new Px(W, H); m.blit(q, 0, 0, 1); return m;
}
const cache = new Map(), key = o => o.key || (o.key = JSON.stringify(o));
export function person(o, dir = 'd', f = 0, pose = '') { const k = key(o) + dir + f + pose; let s = cache.get(k); if (!s) { if (cache.size > 2600) cache.clear(); s = draw(o, dir, f, pose).sprite(dir === 'l' ? W - 1 - CX : CX, FY + 1); cache.set(k, s); } return s; }

// ── portraits ──
const faces = new Map();
/** A bust, 58 pixels wide. mood: '' | happy | sad | wow | shut */
export function portrait(o, mood = '', blink = 0) {
  const k = key(o) + mood + blink; if (faces.has(k)) return faces.get(k); const L = [], deep = o.sk === 'deep', sk = deep ? 'umber' : o.sk || 'skin', so = { l: deep ? -0.9 : 0.35, ne: 1 }, h = o.hc, HL = { l: (o.hl ?? 2) - 2.3 }, tex = { ...HL, tex: 'leaf' }, st = o.hair, t = o.tc, A = o.acc || [], kid = o.kid, y0 = kid ? 3 : 0, wd = o.wide ? 3 : 0;
  if (o.hat === 'hood') L.push(e(32, 25 + y0, 17, 19, t)); if (st === 'long' || st === 'wavy') L.push(p(`17,${20 + y0} 47,${20 + y0} 51,50 43,56 21,56 13,50`, h, st === 'wavy' ? tex : HL)); if (st === 'bob') L.push(e(32, 27 + y0, 17, 15, h, HL)); if (st === 'afro') L.push(e(32, 19 + y0, 21, 18, h, tex)); if (st === 'pony') L.push(e(47, 20 + y0, 6, 9, h, HL), c(48, 24 + y0, 4, 51, 40, 2, h, HL)); if (st === 'bun') L.push(e(32, 5 + y0, 7, 6, h, HL)); if (st === 'curly') L.push(e(32, 18 + y0, 17, 14, h, tex));
  // shoulders
  const sw = 21 + wd; L.push(p(`${32 - sw},64 ${32 - sw + 3},50 ${32 - 9},44 ${32 + 9},44 ${32 + sw - 3},50 ${32 + sw},64`, t, o.top === 'check' ? { tex: 'rock' } : {})); L.push(c(32, 38 + y0, 5.4, 32, 46, 6, sk, { l: deep ? -1.6 : -0.5 }));
  const t2 = o.t2 || 'cream'; switch (o.top) {
    case 'coat': case 'labcoat': L.push(p('24,44 32,58 40,44 36,48 28,48', t2, { ne: 1 }), p('21,44 26,42 32,60 26,60', t, { l: 0.8 }), p('43,44 38,42 32,60 38,60', t, { l: -0.4 })); break; case 'suit': L.push(p('25,44 39,44 32,62', 'stone', { l: 1, ne: 1 }), p('30,47 34,47 35,62 29,62', t2, { l: -0.3 }), p('20,45 25,43 31,62 24,62', t, { l: 0.7 }), p('44,45 39,43 33,62 40,62', t)); break;
    case 'hoodie': L.push(c(21, 46, 4, 31, 51, 4, t, { l: 0.5 }), c(43, 46, 4, 33, 51, 4, t), c(28, 52, 0.8, 28, 60, 0.8, 'cream'), c(36, 52, 0.8, 36, 59, 0.8, 'cream')); break; case 'stripe': for (const y of [51, 57]) L.push(p(`10,${y} 54,${y} 54,${y + 3} 10,${y + 3}`, t2, { in: 1, ne: 1 })); L.push(c(26, 45, 1.6, 38, 45, 1.6, t, { l: -0.6 })); break;
    case 'overalls': L.push(p('20,46 24,45 26,64 21,64', t2), p('44,46 40,45 38,64 43,64', t2), p('24,56 40,56 40,64 24,64', t2), dot(24, 57, 'gold', 4, 2), dot(40, 57, 'gold', 4, 2)); break; case 'apron': L.push(p('22,45 25,44 27,53 37,53 39,44 42,45 43,64 21,64', t2, { l: 0.5 })); break;
    case 'uniform': L.push(p('31,45 33,45 33,64 31,64', t, { l: -1.2, ne: 1 }), dot(27, 52, 'gold', 4, 2), dot(37, 52, 'gold', 4, 2), dot(27, 59, 'gold', 4, 2), dot(37, 59, 'gold', 4, 2), p('12,50 20,46 22,49 13,53', 'gold', { ne: 1 }), p('52,50 44,46 42,49 51,53', 'gold', { ne: 1, l: -0.6 })); break; case 'vest': L.push(p('24,45 40,45 36,64 28,64', t2, { l: 0.6 }), p('31,52 33,52 33,64 31,64', t, { l: -1 })); break;
    case 'robe': L.push(p('24,43 28,43 36,62 31,62', t2, { l: 0.6 }), p('40,43 36,43 26,62 31,62', t2)); break; case 'dress': L.push(e(32, 46, 9, 4, t2, { l: 0.4 })); break; case 'raincoat': L.push(c(22, 46, 3, 32, 50, 3, t, { l: 0.8 }), c(42, 46, 3, 32, 50, 3, t), dot(32, 57, 'ink', 1, 2)); break; default: L.push(c(26, 45, 1.8, 38, 45, 1.8, t, { l: -0.5 }));
  }
  if (A.includes('scarf')) L.push(e(32, 44, 13, 5.4, o.sc || 'ember', { l: 0.4 }), c(40, 46, 4, 43, 60, 3.6, o.sc || 'ember')); if (A.includes('camera')) L.push(p('25,54 39,54 39,63 25,63', 'ink', { l: -0.4 }), e(32, 58.5, 3.4, 3.4, 'tide')); if (A.includes('satchel')) L.push(c(15, 50, 1.4, 42, 64, 1.4, o.pk || 'tan', { l: -0.6 })); if (A.includes('pack')) for (const x of [21, 43]) L.push(c(x, 47, 1.8, x, 64, 1.8, o.pk || 'moss'));
  // head
  L.push(e(19.4, 28 + y0, 2.8, 4, sk, so), e(44.6, 28 + y0, 2.8, 4, sk, { ...so, l: so.l - 0.6 })); L.push(e(32, 26 + y0, 12.8, kid ? 13 : 14.2, sk, so), e(32, 33 + y0, 9.4 + wd * 0.6, 7.4, sk, { ...so }));
  if (A.includes('beard')) L.push(p(`20,${29 + y0} 23,${33 + y0} 41,${33 + y0} 44,${29 + y0} 43,${39 + y0} 37,${45 + y0} 27,${45 + y0} 21,${39 + y0}`, h, tex), e(32, 35.6 + y0, 4.4, 1.9, sk, { l: -0.8, ne: 1 }));
  const Y = 27 + y0, mo = mood || o.mood || ''; if (!(o.shut || blink || mo === 'shut')) { L.push(eye(26.4, Y, 2, { c: o.ec || 'umber' }), eye(37.6, Y, 2, { c: o.ec || 'umber' })); } else L.push(eye(26.4, Y, 2, { shut: 1 }), eye(37.6, Y, 2, { shut: 1 }));
  const bl = o.hl > 3 || o.old ? 3 : 1, bd = mo === 'sad' ? 1 : mo === 'wow' ? -2 : 0; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) L.push(dot(32 + s * (4 + i), Y - 5 + (mo === 'sad' ? (i > 2 ? 1 : 0) : mo === 'cross' ? (i < 2 ? 1 : 0) : i > 3 ? 1 : 0) + (bd < 0 ? -1 : 0), h && st !== 'bald' ? h : 'umber', bl, 1));
  L.push(dot(32, Y + 4, sk, deep ? 1 : 2, 2, { h: 1 })); if (o.old) L.push(dot(23, Y + 5, sk, deep ? 1 : 2, 1), dot(41, Y + 5, sk, deep ? 1 : 2, 1), dot(24, Y + 6, sk, deep ? 1 : 2, 1), dot(40, Y + 6, sk, deep ? 1 : 2, 1)); L.push(dot(23.6, Y + 5, 'rose', deep ? 2 : 4, 2, { h: 1 }), dot(40.6, Y + 5, 'rose', deep ? 2 : 4, 2, { h: 1 }));
  L.push(mouth(32, Y + 8, mo === 'sad' || mo === 'cross' ? 'frown' : mo === 'wow' ? 'o' : mo === 'flat' || o.flat ? 'flat' : 'smile')); if (A.includes('tache')) L.push(c(26, Y + 6.4, 1.2, 32, Y + 5.4, 2.2, h, HL), c(38, Y + 6.4, 1.2, 32, Y + 5.4, 2.2, h, HL));
  // hair in front
  const tp = 11 + y0; if (st && st !== 'bald' && o.hat !== 'hood') {
    if (['short', 'bob', 'fringe', 'long', 'wavy', 'pony', 'bun', 'braid'].includes(st)) L.push(p(`18,${25 + y0} 17,${17 + y0} 22,${tp - 1} 32,${tp - 4} 42,${tp - 1} 47,${17 + y0} 46,${25 + y0} 43,${19 + y0} 38,${20 + y0} 35,${16 + y0} 29,${21 + y0} 24,${19 + y0} 21,${20 + y0}`, h, HL)); if (st === 'part') L.push(p(`18,${24 + y0} 17,${16 + y0} 23,${tp - 1} 33,${tp - 4} 43,${tp} 47,${18 + y0} 45,${24 + y0} 42,${17 + y0} 30,${14 + y0} 22,${20 + y0}`, h, HL)); if (st === 'crop') L.push(p(`18,${22 + y0} 18,${16 + y0} 23,${tp} 32,${tp - 2} 41,${tp} 46,${16 + y0} 46,${22 + y0} 42,${17 + y0} 22,${17 + y0}`, h, HL));
    if (st === 'spiky') L.push(p(`17,${24 + y0} 15,${14 + y0} 20,${15 + y0} 20,${7 + y0} 26,${11 + y0} 30,${3 + y0} 34,${10 + y0} 41,${5 + y0} 41,${12 + y0} 48,${12 + y0} 46,${24 + y0} 41,${18 + y0} 35,${20 + y0} 30,${17 + y0} 23,${20 + y0}`, h, HL)); if (st === 'curly' || st === 'afro') L.push(e(23, 16 + y0, 6.4, 5, h, tex), e(32, 13.6 + y0, 7, 5, h, tex), e(41, 16 + y0, 6.4, 5, h, tex)); if (st === 'mohawk') L.push(p(`27,${18 + y0} 27,${2 + y0} 37,${2 + y0} 37,${18 + y0}`, h, HL)); if (st === 'braid') L.push(c(45, 36, 3.4, 47, 56, 2.4, h, tex));
  } else if (o.hat === 'hood') L.push(p(`20,${20 + y0} 26,${13 + y0} 38,${13 + y0} 44,${20 + y0} 38,${17 + y0} 30,${19 + y0}`, h || 'umber', HL));
  if (A.includes('glasses')) for (const x of [26.2, 37.8]) L.push({ k: 'ring', x, y: Y });
  const a = o.ha || 'slate', dl = { l: 0 }; switch (o.hat) {
    case 'beanie': L.push(e(32, 12 + y0, 15, 10, a), c(19, 17 + y0, 3.4, 45, 17 + y0, 3.4, a, { l: 0.6 }), e(32, 1 + y0, 3.4, 3.2, a, { l: 1 })); break; case 'cap': L.push(e(32, 12 + y0, 15, 9.6, a), p(`20,${16 + y0} 44,${16 + y0} 48,${20 + y0} 16,${20 + y0}`, a, { l: -0.6 })); break; case 'bowler': L.push(e(32, 9 + y0, 12.4, 9.6, a), c(17, 16 + y0, 1.9, 47, 16 + y0, 1.9, a, { l: 0.5 })); break; case 'fedora': L.push(p(`21,${15 + y0} 22,${2 + y0} 32,${4 + y0} 42,${2 + y0} 43,${15 + y0}`, a), p(`21,${12 + y0} 43,${12 + y0} 43,${15 + y0} 21,${15 + y0}`, 'ink', { l: -1 }), c(13, 17 + y0, 2, 51, 17 + y0, 2, a, { l: 0.4 })); break;
    case 'straw': L.push(e(32, 10 + y0, 12.6, 8, a, { l: 0.5 }), p(`20,${12 + y0} 44,${12 + y0} 45,${15 + y0} 19,${15 + y0}`, 'ember', { ne: 1 }), e(32, 17 + y0, 24, 3.6, a, { l: 0.3 })); break; case 'bucket': L.push(p(`20,${15 + y0} 23,${3 + y0} 41,${3 + y0} 44,${15 + y0}`, a), p(`15,${20 + y0} 20,${14 + y0} 44,${14 + y0} 49,${20 + y0}`, a, { l: -0.3 })); break; case 'beret': L.push(e(30, 10 + y0, 18, 6.4, a, { r: -8 }), c(31, 4 + y0, 1, 32, 2 + y0, 1, a)); break; case 'hard': L.push(e(32, 12 + y0, 15.4, 11, a, { l: 0.6 }), c(32, 2 + y0, 2, 32, 12 + y0, 2, a, { l: 1.4 }), c(15, 18 + y0, 1.8, 49, 18 + y0, 1.8, a)); break;
    case 'peak': L.push(p(`16,${8 + y0} 24,${3 + y0} 40,${3 + y0} 48,${8 + y0} 46,${14 + y0} 18,${14 + y0}`, a), p(`18,${13 + y0} 46,${13 + y0} 46,${16 + y0} 18,${16 + y0}`, 'gold', { l: -0.4, ne: 1 }), p(`19,${16 + y0} 45,${16 + y0} 42,${20 + y0} 22,${20 + y0}`, 'ink', { l: -2 }), e(32, 9 + y0, 2.6, 2.6, 'gold')); break; case 'chef': L.push(e(24, 5 + y0, 8, 7, 'stone', { l: 1.4 }), e(40, 5 + y0, 8, 7, 'stone', { l: 1 }), e(32, 3 + y0, 9, 7, 'stone', { l: 1.6 }), p(`20,${9 + y0} 44,${9 + y0} 44,${16 + y0} 20,${16 + y0}`, 'stone', { l: 1 })); break;
    case 'scarf': L.push(p(`17,${26 + y0} 16,${14 + y0} 24,${6 + y0} 40,${6 + y0} 48,${14 + y0} 47,${26 + y0} 42,${17 + y0} 22,${17 + y0}`, a, { tex: 'rock' })); break; case 'phones': L.push(p(`16,${22 + y0} 17,${10 + y0} 32,${4 + y0} 47,${10 + y0} 48,${22 + y0} 45,${12 + y0} 32,${7 + y0} 19,${12 + y0}`, 'ink', { l: -0.4 }), e(18, 27 + y0, 4, 6, a, { l: 0.5 }), e(46, 27 + y0, 4, 6, a)); break; case 'flower': for (let i = 0; i < 5; i++) L.push(e(43 + Math.cos(i * 1.257) * 3, 14 + y0 + Math.sin(i * 1.257) * 3, 2.6, 2.6, a, { l: 0.8 })); L.push(e(43, 14 + y0, 1.8, 1.8, 'gold')); break;
  }
  const rings = L.filter(q => q.k === 'ring'), r = raster({ parts: L.filter(q => q.k !== 'ring'), clip: 63 }, 1, 0); if (rings.length || A.includes('shades')) { const g = r.c.getContext('2d'); g.fillStyle = '#0b0a16'; if (A.includes('shades')) { g.fillRect(3 + 20, Y + 0, 11, 7); g.fillRect(3 + 33, Y, 11, 7); g.fillRect(3 + 20, Y, 24, 2); g.fillStyle = '#4b4673'; g.fillRect(3 + 22, Y + 2, 3, 1); g.fillRect(3 + 35, Y + 2, 3, 1); } for (const q of rings) { const x = Math.round(q.x) + 3, y = Math.round(q.y) + 3; g.fillRect(x - 3, y - 4, 7, 1); g.fillRect(x - 3, y + 4, 7, 1); g.fillRect(x - 4, y - 3, 1, 7); g.fillRect(x + 4, y - 3, 1, 7); } if (rings.length) g.fillRect(3 + 31, Y + 2, 2, 1); }
  if (faces.size > 260) faces.clear(); faces.set(k, r); return r;
}

/** Somebody new, dressed for where they live. kind: town old neon up dock farm */
const pal = { hair: ['umber', 'umber', 'ink', 'gold', 'brick', 'ember', 'stone', 'tan'], neonhair: ['neon', 'cyan', 'violet', 'teal', 'ink', 'gold', 'ember'] };
export function stranger(seed, kind = 'town') {
  const r = rng(seed * 7919 + 13), neon = kind === 'neon' && r() < 0.6, old = r() < 0.18, kid = !old && kind !== 'neon' && r() < 0.13, o = { sk: r.pick(['skin', 'skin', 'tan', 'tan', 'umber', 'deep']), hair: r.pick(old ? ['short', 'bun', 'bald', 'part', 'curly', 'crop'] : ['short', 'bob', 'long', 'bun', 'curly', 'afro', 'spiky', 'pony', 'part', 'crop', 'wavy', 'braid', 'fringe']), acc: [], kid, old };
  o.hc = old ? 'stone' : r.pick(neon ? pal.neonhair : pal.hair); o.hl = old ? 4 : o.hc === 'ink' ? 1 : o.hc === 'gold' ? 3 : 2; if (o.hc === 'stone' && !old) { o.hc = 'umber'; o.hl = 1; }
  const T = { town: ['coat', 'stripe', 'hoodie', 'dress', 'tee', 'check', 'suit', 'vest'], old: ['coat', 'stripe', 'check', 'dress', 'vest', 'sweater', 'apron'], neon: ['hoodie', 'tee', 'coat', 'dress', 'raincoat', 'stripe'], up: ['suit', 'coat', 'dress', 'suit', 'coat', 'vest'], dock: ['overalls', 'stripe', 'raincoat', 'vest', 'sweater', 'check'], farm: ['overalls', 'check', 'apron', 'vest', 'dress', 'sweater'] }[kind] || ['tee'];
  o.top = r.pick(kid ? ['hoodie', 'tee', 'stripe', 'overalls', 'raincoat'] : T); o.tc = r.pick({ neon: ['ink', 'violet', 'neon', 'cyan', 'asph', 'ember', 'teal'], up: ['slate', 'asph', 'umber', 'cream', 'moss', 'rose', 'tide'], dock: ['tide', 'slate', 'gold', 'ember', 'moss', 'stone'], farm: ['ember', 'moss', 'tide', 'gold', 'tan', 'leaf'] }[kind] || ['ember', 'gold', 'teal', 'tide', 'rose', 'violet', 'moss', 'slate', 'cream', 'leaf', 'brick', 'lav']); o.t2 = r.pick(['cream', 'stone', 'ember', 'tide', 'gold', 'slate', 'teal']); if (o.top === 'overalls') o.t2 = r.pick(['tide', 'slate', 'umber']); if (o.t2 === o.tc) o.t2 = 'cream';
  o.bot = o.top === 'dress' ? 'skirt' : r() < 0.2 ? 'skirt' : r() < (kid ? 0.6 : 0.1) ? 'shorts' : 'trousers'; o.bc = r.pick(['ink', 'slate', 'umber', 'asph', 'moss', 'tan', 'violet']); if (o.bot === 'skirt' && r() < 0.6) o.tights = r.pick(['ink', 'asph', 'umber', 'violet']); o.plaid = r() < 0.4; o.sh = r.pick(['umber', 'ink', 'ember', 'stone', 'earth']); o.logo = r() < 0.6; o.wide = r() < 0.22;
  if (r() < 0.34) { o.hat = r.pick({ up: ['fedora', 'bowler', 'beret'], dock: ['beanie', 'bucket', 'cap'], farm: ['straw', 'straw', 'cap', 'scarf'], neon: ['phones', 'beanie', 'cap', 'hood'], old: ['beret', 'scarf', 'beanie', 'flower'] }[kind] || ['beanie', 'cap', 'beret', 'phones', 'bucket']); o.ha = r.pick(['ember', 'tide', 'moss', 'slate', 'gold', 'rose', 'violet', 'ink']); if (o.hat === 'straw') o.ha = 'sand'; if (o.hat === 'hood' && o.top !== 'hoodie') o.hat = 'beanie'; }
  for (const [a, n] of [['glasses', 0.2], ['scarf', 0.2], ['satchel', 0.16], ['tote', 0.14], ['pack', kid ? 0.5 : 0.1]]) if (r() < n) o.acc.push(a); if (!kid && r() < 0.13 && !['long', 'bob', 'pony', 'bun', 'braid', 'wavy'].includes(o.hair)) o.acc.push('beard'); if (old && r() < 0.4) o.acc.push('cane'); o.sc = r.pick(['ember', 'gold', 'teal', 'rose', 'tide', 'moss']); o.pk = r.pick(['moss', 'ember', 'tide', 'tan']); return o;
}

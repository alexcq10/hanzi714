import { $, $$, canvas2d, chg, clamp, compact, css, debounce, delta, dir, fill, h, heat, icon, num, onSize, pct, price, seg, spark, ticks, tip, untip } from '../util.js';
import { CLASSES, D, PERIODS, PERIOD_TEXT, last, move, on, vol } from '../data.js';
import { V, openAsset } from '../state.js';
import { S, watching } from '../store.js';
import { starBtn } from './world.js';

const pool = () => D.list.filter(a => V.cls === 'watch' ? watching(a.id) : V.cls === 'all' ? true : V.cls === 'rate' ? a.cls === 'rate' : a.cls === V.cls);
const SPAN = { '1d': .04, '1w': .08, '1m': .15, ytd: .5, '1y': .6 };
// Treemaps need a size: market value where there is one, otherwise every tile is equal.
const sized = l => l.filter(a => a.cap).length > l.length * .6;

/* squarified treemap */
function squarify(items, x, y, w, H) {
  const out = [], sum = items.reduce((q, i) => q + i.v, 0); if (!sum || w <= 0 || H <= 0) return out;
  const k = w * H / sum; let r = items.map(i => ({ ...i, s: i.v * k })).sort((a, b) => b.s - a.s);
  while (r.length) {
    const side = Math.min(w, H); let row = [], s = 0, best = Infinity;
    for (const i of r) { const t = s + i.s, hi = Math.max(i.s, row[0]?.s ?? 0), lo = Math.min(i.s, row.at(-1)?.s ?? Infinity), q = Math.max(side * side * hi / (t * t), t * t / (side * side * lo)); if (q > best) break; best = q; row.push(i); s = t; }
    const d = s / side; let o = 0; for (const i of row) { const l = i.s / d; out.push(w >= H ? { ...i, x, y: y + o, w: d, h: l } : { ...i, x: x + o, y, w: l, h: d }); o += l; }
    if (w >= H) { x += d; w -= d; } else { y += d; H -= d; } r = r.slice(row.length);
  }
  return out;
}

export function markets(root) {
  const offs = [], body = h('div.mbody'), title = h('h1'), lede = h('p.lede2'), find = h('input', { type: 'search', id: 'm-find', placeholder: 'Filter by name', value: V.q, 'aria-label': 'Filter by name', oninput: debounce(() => { V.q = find.value; paint(); }, 120) });
  let stopBody = () => {};
  const cls = h('div.chips', { role: 'group', 'aria-label': 'Asset class' }, [['watch', 'Watchlist'], ['all', 'Everything'], ...Object.entries(CLASSES).filter(([k]) => k !== 'gauge')].map(([k, l]) => h('button', { type: 'button', 'data-v': k, 'aria-pressed': String(V.cls === k), onclick() { V.cls = k; $$('button', cls).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === k))); paint(); } }, l)));
  root.append(h('section.band.first', h('div.head', title, lede), cls,
    h('div.tools', seg('View', [['map', 'Map'], ['table', 'Table'], ['risk', 'Risk and return']], V.view, v => { V.view = v; paint(); }), seg('Period', PERIODS, V.period, v => { V.period = v; paint(); }), find), body));

  const items = () => { const q = V.q.trim().toLowerCase(); return pool().filter(a => !q || (a.name + ' ' + a.sym + ' ' + (a.sec || '')).toLowerCase().includes(q)); };
  const info = (a, e) => tip(e.clientX, e.clientY, a.name, [[null, chg(a, move(a, V.period)), PERIOD_TEXT[V.period]], [null, price(a), 'latest'], ...(a.cap ? [[null, '$' + compact(a.cap), a.capEst ? 'about, market value' : 'market value']] : [])]);
  function paint() {
    stopBody(); stopBody = () => {}; untip();
    const l = items(), p = V.period, ups = l.filter(a => move(a, p) > 0).length, name = V.cls === 'watch' ? 'Your watchlist' : V.cls === 'all' ? 'Everything' : CLASSES[V.cls];
    title.textContent = name; const best = (V.cls === 'rate' ? l : l.filter(a => a.cls !== 'rate')).sort((a, b) => move(b, p) - move(a, p)); // yields move in points, not percent
    lede.textContent = l.length ? `${ups} of ${l.length} are up ${PERIOD_TEXT[p]}.${best.length > 2 ? ` ${best[0].name} leads at ${chg(best[0], move(best[0], p), 1)}; ${best.at(-1).name} trails at ${chg(best.at(-1), move(best.at(-1), p), 1)}.` : ''}` : '';
    if (!l.length) { fill(body, h('div.empty', h('p', V.q ? `Nothing here matches “${V.q}”.` : 'Nothing on your watchlist yet. Tap a star beside any market to add it.'))); return; }
    stopBody = V.view === 'map' ? map(l) : V.view === 'risk' ? risk(l) : table(l);
  }

  function map(l) {
    const box = h('div.tree'), bySize = sized(l), sp = l.every(a => a.cls === 'rate') ? .4 : { fx: .25, index: .6 }[V.cls] ? SPAN[V.period] * { fx: .25, index: .6 }[V.cls] : SPAN[V.period], tiles = new Map();
    const scale = h('div.scale', h('span', V.cls === 'rate' ? '−' + num(sp * 100, 0) + ' bp' : pct(-sp, 0)), h('i', { style: { background: `linear-gradient(90deg,${[-1, -.5, 0, .5, 1].map(t => heat(t * sp, sp)).join(',')})` } }), h('span', V.cls === 'rate' ? '+' + num(sp * 100, 0) + ' bp' : pct(sp, 0)), h('small', bySize ? `Tile size follows market value${l.some(a => a.capEst) ? ' (stocks: price times approximate share count)' : ''}, softened so smaller names stay readable.${l.some(a => !a.cap) ? ' Funds are drawn at the smallest size.' : ''} Colour is the move ${PERIOD_TEXT[V.period]}.` : `Colour is the move ${PERIOD_TEXT[V.period]}.`));
    fill(body, box, scale);
    const lay = w => {
      const H = clamp(w * (w < 700 ? 1.5 : .56), 420, 760), groups = new Map(); box.style.height = H + 'px';
      for (const a of l) { const g = V.cls === 'all' || V.cls === 'watch' ? CLASSES[a.cls] : a.sec || CLASSES[a.cls]; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(a); }
      const soft = a => a.cap ** .75, least = bySize ? Math.min(...l.filter(a => a.cap).map(soft)) : 1, v = a => bySize ? a.cap ? soft(a) : least : 1; // softened so mid-size names stay readable; funds have no market value and take the smallest size
      const G = squarify([...groups].map(([g, m]) => ({ g, m, v: m.reduce((q, a) => q + v(a), 0) })), 0, 0, w, H), many = G.length > 1; box.replaceChildren();
      for (const g of G) {
        const hd = many && g.h > 60 && g.w > 70 ? 22 : 0; if (hd) box.append(h('div.tree-g', { style: { left: g.x + 'px', top: g.y + 'px', width: g.w + 'px' } }, g.g));
        for (const t of squarify(g.m.map(a => ({ a, v: v(a) })), g.x, g.y + hd, g.w - (many ? 4 : 0), g.h - hd - (many ? 4 : 0))) {
          const m = move(t.a, V.period), c = heat(m, sp), big = t.w > 54 && t.h > 40, el = h('button.cell', { type: 'button', style: { left: t.x + 'px', top: t.y + 'px', width: Math.max(0, t.w - 2) + 'px', height: Math.max(0, t.h - 2) + 'px', background: c, '--fs': clamp(Math.min(t.w / 5.2, t.h / 3.2), 13, 34) + 'px' }, 'aria-label': `${t.a.name}, ${chg(t.a, m)}`, onclick: () => openAsset(t.a), onpointermove: e => info(t.a, e), onpointerleave: untip }, t.w > 34 && t.h > 20 && h('b', t.a.cls === 'index' && t.a.mkt.city && t.w > 80 ? t.a.mkt.city : t.a.cls === 'commodity' ? t.a.name : t.a.sym), big && h('span', chg(t.a, m, 1)));
          tiles.set(t.a.id, el); box.append(el);
        }
      }
    };
    return onSize(box, lay);
  }

  function table(l) {
    const cols = [['name', 'Name', a => a.name.toLowerCase()], ['price', 'Price', a => a.price], ['chg', PERIOD_TEXT[V.period][0].toUpperCase() + PERIOD_TEXT[V.period].slice(1), a => move(a, V.period)], ['spark', 'Past year', null], ['range', 'Between 52-week low and high', a => (a.price - a.lo) / (a.hi - a.lo || 1)], ['vol', 'Volatility', a => vol(a)], ['cap', 'Market value', a => a.cap ?? -1]];
    let [key, sgn] = V.sort; if (key === 'cap' && !sized(l)) [key, sgn] = ['chg', -1]; const f = cols.find(c => c[0] === key)[2], rows = [...l].sort((a, b) => { const x = f(a), y = f(b); return (x < y ? -1 : x > y ? 1 : 0) * sgn; });
    fill(body, h('div.scroll', h('table.grid', h('thead', h('tr', cols.map(([k, t, g]) => h('th', { class: 'c-' + k, 'aria-sort': k === key ? (sgn > 0 ? 'ascending' : 'descending') : null }, g ? h('button', { type: 'button', onclick() { V.sort = [k, k === key ? -sgn : k === 'name' ? 1 : -1]; paint(); } }, t, k === key && icon(sgn > 0 ? 'up' : 'down')) : t)))),
      h('tbody', rows.map(a => h('tr', { onclick: () => openAsset(a) }, h('td.c-name', starBtn(a), h('a', { href: '#asset-' + a.id.replace(/[^a-z0-9-]/g, '-') }, a.name), h('small', a.sym)), h('td.c-price', price(a)), h('td.c-chg', delta(a, move(a, V.period))), h('td.c-spark', spark(a.d.filter((_, i) => i % 4 === 0 || i === last()), 110, 30)), h('td.c-range', h('div.range', { title: `${price(a, a.lo)} to ${price(a, a.hi)}` }, h('i', { style: { left: clamp((a.price - a.lo) / (a.hi - a.lo || 1), 0, 1) * 100 + '%' } }))), h('td.c-vol', a.cls === 'rate' ? num(vol(a) * 100, 0) + ' bp' : num(vol(a) * 100, 0) + '%'), h('td.c-cap', a.cap ? (a.capEst ? '~' : '') + '$' + compact(a.cap) : '')))))), h('p.fine', 'Volatility is the annualised swing of daily moves over the past year.'));
    return () => {};
  }

  function risk(l) {
    l = l.filter(a => a.cls !== 'rate' && a.cls !== 'gauge'); if (!l.length) { fill(body, h('div.empty', h('p', 'Yields have no return to plot. Try another class.'))); return () => {}; }
    const c = h('canvas', { role: 'img', 'aria-label': 'Volatility against return; the table view lists the same numbers' }), box = h('div.riskbox', c); let hot = null, P = [], W = 0; fill(body, box, h('p.fine', `Each dot is one market. Further right swung more over the past year; higher returned more ${PERIOD_TEXT[V.period]}.`));
    const pts = l.map(a => ({ a, x: vol(a), y: move(a, V.period) }));
    const draw = () => {
      const w = W, H = clamp(w * .55, 400, 640), x = canvas2d(c, w, H), L = 52, R = 16, T = 16, B = 40, xs = pts.map(p => p.x), ys = pts.map(p => p.y), x0 = Math.max(0, Math.min(...xs) * .85), x1 = Math.max(...xs) * 1.06 + .01, y0 = Math.min(0, ...ys), y1 = Math.max(0, ...ys), pd = (y1 - y0 || .01) * .08, X = v => L + (v - x0) / (x1 - x0) * (w - L - R), Y = v => T + (y1 + pd - v) / (y1 - y0 + 2 * pd) * (H - T - B), ink = css('--ink'), dusk = css('--dusk'), bg = css('--bg');
      x.font = '12px Inter, system-ui, sans-serif'; x.textBaseline = 'middle';
      for (const v of ticks(y0 - pd, y1 + pd, 6)) { x.strokeStyle = v === 0 ? css('--line2') : css('--line'); x.beginPath(); x.moveTo(L, Y(v)); x.lineTo(w - R, Y(v)); x.stroke(); x.fillStyle = dusk; x.textAlign = 'right'; x.fillText(pct(v, Math.abs(y1 - y0) < .06 ? 1 : 0), L - 8, Y(v)); }
      x.textAlign = 'center'; for (const v of ticks(x0, x1, 6)) x.fillText(num(v * 100, 0) + '%', X(v), H - 26); x.fillText('Volatility a year', (L + w) / 2, H - 9); x.textAlign = 'left';
      P = pts.map(p => ({ ...p, X: X(p.x), Y: Y(p.y), r: p.a.cap ? clamp(Math.sqrt(p.a.cap / 4e12) * 26, 5, 30) : 6 })).sort((a, b) => b.r - a.r);
      for (const p of P) { const on = hot === p.a.id; x.fillStyle = p.y >= 0 ? css('--up') : css('--down'); x.globalAlpha = hot && !on ? .35 : .82; x.beginPath(); x.arc(p.X, p.Y, p.r, 0, 7); x.fill(); x.globalAlpha = 1; x.strokeStyle = on ? ink : bg; x.lineWidth = 2; x.stroke(); }
      const boxes = P.map(p => [p.X - p.r, p.Y - p.r, p.X + p.r, p.Y + p.r]); x.font = '500 12px Inter, system-ui, sans-serif'; const far = [...P].sort((a, b) => (b.a.id === hot) - (a.a.id === hot) || Math.abs(b.y) / (y1 - y0) + b.x / x1 + b.r / 30 - Math.abs(a.y) / (y1 - y0) - a.x / x1 - a.r / 30);
      for (const p of far) { const t = p.a.cls === 'stock' || p.a.cls === 'crypto' ? p.a.sym : p.a.name, tw = x.measureText(t).width; for (const lx of [p.X + p.r + 5, p.X - p.r - 5 - tw]) { const q = [lx, p.Y - 8, lx + tw, p.Y + 8]; if (q[0] < L || q[2] > w - 2 || boxes.some((o, k) => P[k] !== p && o[0] < q[2] && o[2] > q[0] && o[1] < q[3] && o[3] > q[1])) continue; x.fillStyle = ink; x.fillText(t, lx, p.Y); boxes.push(q); break; } }
    };
    const near = e => { const b = c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let m = 30, r = null; for (const p of P) { const d = Math.max(0, Math.hypot(p.X - x, p.Y - y) - p.r); if (d < m) { m = d; r = p; } } return r; };
    c.addEventListener('pointermove', e => { const p = near(e); if ((p?.a.id ?? null) !== hot) { hot = p?.a.id ?? null; draw(); } c.style.cursor = p ? 'pointer' : ''; p ? tip(e.clientX, e.clientY, p.a.name, [[null, pct(p.y), PERIOD_TEXT[V.period]], [null, num(p.x * 100, 0) + '%', 'volatility']]) : untip(); });
    c.addEventListener('pointerleave', () => { hot = null; untip(); draw(); }); c.addEventListener('click', e => { const p = near(e); if (p) openAsset(p.a); });
    return onSize(box, w => { W = w; draw(); });
  }
  paint(); offs.push(on('store', p => { if (p === 'all' || (p === 'watch' && V.cls === 'watch')) paint(); }));
  let t; offs.push(on('tick', () => { clearTimeout(t); t = setTimeout(() => { if (V.view !== 'table' || !$('.scroll:hover', root)) paint(); }, 400); }), () => clearTimeout(t));
  return () => { stopBody(); offs.forEach(f => f()); };
}
export { S, dir };

import { $, chg, clamp, compact, date, delta, dir, fill, h, icon, num, pct, price, seg, spark, toast } from '../util.js';
import { A, CLASSES, D, PERIODS, asOf, bars, corr, last, move, on, vol } from '../data.js';
import { S, edit, uid } from '../store.js';
import { V, go, openAsset } from '../state.js';
import { PriceChart, RANGES, STUDIES } from '../chart.js';
import { starBtn } from './world.js';
import { pickAsset } from '../palette.js';

const prefs = { type: 'area', range: '1y', log: false, studies: new Set(['vol']) }; // carries over between assets during a visit
export function asset(root, id) {
  const a = D.list.find(x => x.id.replace(/[^a-z0-9-]/g, '-') === id);
  if (!a) { root.append(h('section.band.first', h('h1', 'That market is not tracked here'), h('p.lede2', h('a', { href: '#markets' }, 'See everything that is')))); return () => {}; }
  const offs = []; let chart, others = [], dead = false;
  const now = h('div.quote'), read = h('div.readout'), box = h('div.chartbox', h('p.muted.load', 'Loading price history…')), cmp = h('div.legend'), stats = h('div.facts'), side = h('div.asides');
  const quote = () => fill(now, h('strong', price(a)), delta(a, move(a, '1d')), h('span.muted', D.live.has(a.id) ? (a.cls === 'crypto' ? 'over 24 hours, live from ' : 'latest from ') + D.live.get(a.id).src : a.cls === 'crypto' ? 'on the day' : 'on ' + date(asOf(a), 'w')));
  const upd = o => { Object.assign(prefs, o); chart?.set(o); };

  const alertIn = h('input', { type: 'number', id: 'a-alert', step: 'any', min: 0, placeholder: price(a).replace(/[^0-9.]/g, ''), 'aria-label': 'Alert price' });
  const alerts = () => { const l = S.alerts.filter(q => q.asset === a.id); return h('ul.plain', l.map(q => h('li', h('span', `${q.dir === 'up' ? 'Rises to' : 'Falls to'} ${price(a, q.at)}`, q.hit && h('b', ' reached')), h('button.icon', { type: 'button', 'aria-label': 'Remove alert', onclick() { edit('alerts', w => w.splice(w.findIndex(x => x.id === q.id), 1)); } }, icon('x'))))); };
  const alertBox = h('div'); const drawAlerts = () => { fill(alertBox, alerts()); chart?.draw(); };

  const studyBtns = h('div.chips.sm', { role: 'group', 'aria-label': 'Indicators' }, STUDIES.map(([k, l]) => { const b = h('button', { type: 'button', 'aria-pressed': String(prefs.studies.has(k)), onclick() { const t = new Set(prefs.studies); t.has(k) ? t.delete(k) : t.add(k); b.setAttribute('aria-pressed', String(t.has(k))); upd({ studies: t }); } }, l); return b; }));
  const logBtn = h('button', { type: 'button', 'aria-pressed': String(prefs.log), onclick() { upd({ log: !prefs.log }); logBtn.setAttribute('aria-pressed', String(prefs.log)); } }, 'Log scale');
  const measBtn = h('button', { type: 'button', 'aria-pressed': 'false', title: 'Then drag across the chart. Holding Shift does the same.', onclick() { chart && (chart.measure = !chart.measure); measBtn.setAttribute('aria-pressed', String(!!chart?.measure)); if (!chart?.measure) chart?.set({ m: null }); } }, icon('ruler'), 'Measure');
  studyBtns.append(logBtn, measBtn);
  const range = seg('Range', RANGES, prefs.range, v => upd({ range: v }));

  root.append(h('section.band.first.asset',
    h('div.asset-h', h('button.icon', { type: 'button', 'aria-label': 'Back', onclick: () => history.length > 1 ? history.back() : go('markets') }, icon('back')), h('div', h('h1', a.name), h('p.muted', [a.sym, CLASSES[a.cls], a.sec !== CLASSES[a.cls] && a.sec, a.unit && 'per ' + a.unit, a.cls === 'index' && a.ccy].filter(Boolean).join(' · '))), now, starBtn(a, true)),
    h('div.tools', range, seg('Chart type', [['area', 'Line'], ['candles', 'Candles']], prefs.type, v => upd({ type: v })), h('button.btn.ghost', { type: 'button', onclick: () => pickAsset('Compare with…', addCompare) }, icon('plus'), 'Compare')),
    cmp, read, box, studyBtns, a.cls === 'commodity' && h('p.fine', 'Nearest futures contract. The history joins one contract to the next, so it can jump when the month changes.'),
    h('details.tbl', { ontoggle(e) { if (e.target.open) table(); } }, h('summary', 'Show the numbers'), h('div.scroll')),
    stats, side));

  function table() { const c = chart, b = c?.b; if (!b) return; const f = Math.max(c.a0, c.a1 - 59), rows = []; for (let i = c.a1; i >= f; i--) rows.push(i); fill($('.tbl .scroll', root), h('table.grid', h('thead', h('tr', ['Date', 'Open', 'High', 'Low', 'Close', ...(b.v ? ['Volume'] : [])].map(t => h('th', t)))), h('tbody', rows.map(i => h('tr', h('td', c.label(b.t[i], true)), ...(b.o ? [b.o, b.h, b.l] : [b.c, b.c, b.c]).map(v => h('td', price(a, v[i]))), h('td', price(a, b.c[i])), b.v && h('td', compact(b.v[i] * 1000)))))), h('p.fine', 'The latest 60 bars in view.')); }
  async function addCompare(b) { if (b.id === a.id || others.some(o => o.a.id === b.id)) return; if (others.length >= 4) return toast('Four comparisons is the most that stays readable.'); const used = new Set(others.map(o => o.color)), color = ['--s1', '--s2', '--s3', '--s4'].find(c => !used.has(c)); try { others = [...others, { a: b, bars: await bars(b), color }]; chart?.set({ others }); legend(); } catch { toast(`${b.name} did not load. Try again.`); } }
  function legend() {
    studyBtns.classList.toggle('dim', others.length > 0);
    fill(cmp, others.length ? [h('span', h('i', { style: { background: 'var(--ink)' } }), a.name), others.map(o => h('span', h('i', { style: { background: `var(${o.color})` } }), o.a.name, h('button.icon', { type: 'button', 'aria-label': `Remove ${o.a.name}`, onclick() { others = others.filter(q => q !== o); chart.set({ others }); legend(); } }, icon('x'))))] : null);
  }
  function readout(r) {
    const part = (l, v) => v == null ? null : h('span', l + ' ', h('b', v));
    fill(read, h('span.when', r.hover ? r.t : `${r.since} to ${r.t}`), others.length ? [part(a.name, pct(r.c / r.from - 1)), r.lines.map(q => part(q.a.name, q.v[r.i] == null ? 'n/a' : pct(q.v[r.i])))]
      : r.hover ? [r.o != null && [part('Open', price(a, r.o)), part('High', price(a, r.h)), part('Low', price(a, r.l))], part('Close', price(a, r.c)), r.v ? part('Volume', compact(r.v * 1000)) : null, r.lines.filter(q => q.name && q.v[r.i] != null).map(q => part(q.name, price(a, q.v[r.i]))), r.rsi != null && part('RSI', num(r.rsi, 0))] : null, h('span.delta.' + dir(r.ch), dir(r.ch) !== 'flat' && icon(dir(r.ch)), chg(a, r.ch)));
  }
  bars(a).then(b => { if (dead) return; box.replaceChildren(); chart = new PriceChart(box, a, b, { ...prefs, others, on: readout }); if (V.pair?.[0] === a.id) { const b2 = A(V.pair[1]); V.pair = null; addCompare(b2); } }).catch(() => fill(box, h('p.load', 'The price history did not load. Reload the page to try again.')));

  const facts = () => {
    const peers = D.list.filter(x => x.id !== a.id && x.cls !== 'gauge' && !(x.cls === 'index' && ['ndx', 'dji', 'rut'].includes(x.id))).map(x => [x, corr(a, x)]), near = [...peers].sort((x, y) => y[1] - x[1]).slice(0, 5), far = [...peers].sort((x, y) => x[1] - y[1]).slice(0, 3);
    const pos = clamp((a.price - a.lo) / (a.hi - a.lo || 1), 0, 1), dd = a.price / a.hi - 1;
    fill(stats,
      h('div', h('h2', 'How it has moved'), h('dl.stat', PERIODS.map(([p, l]) => h('div', h('dt', l), h('dd', delta(a, move(a, p), 1)))))),
      h('div', h('h2', a.cls === 'rate' ? 'Its year' : `${num(Math.abs(dd * 100), 1)}% below its 52-week high`), h('div.range.big', h('i', { style: { left: pos * 100 + '%' } })), h('p.ends', h('span', 'Low ' + price(a, a.lo)), h('span', 'High ' + price(a, a.hi))), h('dl.stat', h('div', h('dt', 'Volatility a year'), h('dd', a.cls === 'rate' ? num(vol(a) * 100, 0) + ' bp' : num(vol(a) * 100, 0) + '%')), a.cap && h('div', h('dt', 'Market value' + (a.capEst ? ', about' : '')), h('dd', '$' + compact(a.cap, 2))), a.cls === 'crypto' && h('div', h('dt', 'Share of tracked coins'), h('dd', num(a.cap / D.list.filter(x => x.cls === 'crypto').reduce((q, x) => q + (x.cap || 0), 0) * 100, 1) + '%')))));
    const rel = ([x, c]) => h('li', h('button', { type: 'button', onclick: () => openAsset(x) }, h('span', x.name), h('i.' + (c >= 0 ? 'up' : 'down'), { style: { '--w': Math.abs(c) * 100 + '%' } }), h('em', c.toFixed(2).replace('-', '−'))));
    fill(side,
      h('div', h('h2', 'Moves with'), h('ul.bars.lg', near.map(rel)), h('h3', 'Moves against, or least with'), h('ul.bars.lg', far.map(rel)), h('p.fine', 'Correlation of daily moves over the past year.')),
      h('div', a.cls !== 'rate' && a.cls !== 'index' && a.cls !== 'gauge' && a.id !== 'dxy' && [h('h2', 'Hold some?'), h('form.inline', { onsubmit(e) { e.preventDefault(); const q = +e.target.q.value, c = +e.target.c.value || a.price; if (!(q > 0)) return; edit('holdings', (w, ex) => { if (ex) w.length = 0; w.push({ id: uid(), kind: 'asset', asset: a.id, qty: q, cost: c }); }, 'add'); toast(`Added ${num(q, q % 1 ? 4 : 0)} ${a.sym} to your portfolio.`, { label: 'View', run: () => go('portfolio') }); e.target.reset(); chart?.draw(); } }, h('label', 'Quantity', h('input', { name: 'q', id: 'a-qty', type: 'number', min: 0, step: 'any', required: true })), h('label', 'Paid each, $', h('input', { name: 'c', id: 'a-cost', type: 'number', min: 0, step: 'any', placeholder: num(a.price, a.price < 1 ? 4 : 2, { useGrouping: false }) })), h('button.btn', 'Add'))],
        h('h2', 'Price alert'), h('form.inline', { onsubmit(e) { e.preventDefault(); const v = +alertIn.value; if (!(v > 0)) return; edit('alerts', w => w.push({ id: uid(), asset: a.id, at: v, dir: v >= a.price ? 'up' : 'down' })); alertIn.value = ''; toast(`Alert set for ${price(a, v)}.`); } }, h('label', 'Tell me at', alertIn), h('button.btn', 'Set alert')), alertBox, h('p.fine', 'Checked while this page is open.')));
    drawAlerts();
  };
  quote(); facts();
  offs.push(on('tick', ids => { if (!ids || ids.has(a.id)) { quote(); if (chart && !$('input:focus', side)) facts(); } }), on('store', p => { if (p === 'alerts') drawAlerts(); if (p === 'all') facts(); }));
  return () => { dead = true; chart?.stop(); offs.forEach(f => f()); };
}
export { A, date, last, spark };

import { chg, clamp, css, date, delta, dir, fill, h, heat, icon, money as cash, num, pct, price, s, seg, signed, tip, untip } from '../util.js';
import { A, CURRENCIES, D, PERIODS, PERIOD_TEXT, back, corr, last, move, on, perUSD } from '../data.js';
import { V, go, openAsset } from '../state.js';
import { lineChart } from '../chart.js';

export function moneyView(root) {
  const offs = [], C = D.list.filter(a => a.cls === 'rate').sort((a, b) => a.yr - b.yr), n = last(); let ci = V.curve ?? Math.max(0, n - 63);
  const at = i => C.map(a => i >= n ? a.price : a.d[i]), gap = i => { const v = at(i), t = C.findIndex(a => a.yr === 10), z = C.findIndex(a => a.yr === 2), y = z < 0 ? 0 : z; return v[t] - v[y]; }, shortName = C.some(a => a.yr === 2) ? 'two-year' : 'three-month';
  const h1 = h('h1'), lede = h('p.lede2'), lab = h('output'), inp = h('input', { type: 'range', id: 'y-day', min: 0, max: n - 1, value: ci, 'aria-label': 'Compare the curve with this day', oninput() { ci = V.curve = +inp.value; curve(); } }), lc = h('div.lc'), leg = h('div.legend');
  const yr = v => v < 1 ? v * 12 + ' mo' : v + ' yr', pos = a => Math.sqrt(a.yr) / Math.sqrt(30);
  root.append(
    h('section.band.first', h('div.head', h1, lede), h('div.curve', h('div', leg, lc), h('div.curve-s', h('dl.stat.col')))),
    h('section.band.alt', h('div.head', h('h2', 'What central banks charge'), h('p.bankp')), h('div.banks')),
    h('section.band', h('div.head', h('h2', 'Currencies'), h('p', 'Convert, then read across a row to see what that currency has gained or lost against each of the others.')), h('div.conv'), h('div.tools', seg('Period', PERIODS, V.period, v => { V.period = v; fx(); })), h('div.scroll.fxm', { tabindex: 0, role: 'region', 'aria-label': 'Currency changes against each other' })),
    h('section.band.alt', h('div.head', h('h2', 'What moves together'), h('p', 'Daily moves over the past year, from 1 (in step) through 0 (unrelated) to −1 (opposite). Pick a pair to chart it.')), h('div.scroll.cor')));
  const q = c => root.querySelector(c);
  const chart = lineChart(lc, () => ({ series: [{ name: date(D.days[ci], 'y'), vals: at(ci), color: '--dusk', dash: 1 }, { name: 'Latest', vals: at(n), color: '--ink', dots: 1, area: '--dusk' }], at: i => pos(C[i]), ticks: C.map((_, i) => i), label: (i, l) => l ? C[i].name : yr(C[i].yr), fmt: v => num(v, 2) + '%' }), { label: 'US Treasury yields by maturity', height: w => clamp(w * .46, 260, 420) }); offs.push(chart.stop);
  function curve() {
    const g = gap(n), g0 = gap(ci), v = at(n), w = at(ci);
    h1.textContent = g > 0 ? (g > g0 ? 'The yield curve is steepening' : 'The yield curve is flattening') : 'The yield curve is upside down';
    lede.textContent = `The US pays ${num(v.at(-1), 2)}% to borrow for thirty years. Ten-year debt yields ${num(Math.abs(g), 2)} points ${g >= 0 ? 'more' : 'less'} than ${shortName}, against ${num(Math.abs(g0), 2)} ${g0 >= 0 ? 'more' : 'less'} on ${date(D.days[ci], 'y')}.`;
    lab.textContent = date(D.days[ci], 'wy'); inp.setAttribute('aria-valuetext', lab.textContent);
    fill(leg, h('span', h('i', { style: { background: 'var(--ink)' } }), 'Latest'), h('span', h('i.dash'), date(D.days[ci], 'y')));
    fill(q('.curve-s'), h('div.scrub-h', h('label', { for: 'y-day' }, 'Compare with'), lab), inp, h('dl.stat.col', C.map((a, i) => h('div', { onclick: () => openAsset(a) }, h('dt', yr(a.yr)), h('dd', price(a)), h('dd.small', delta(a, v[i] - w[i])))))); chart.draw();
  }
  curve();

  const B = D.rates.banks, up = B.filter(b => b.move > 0).length, dn = B.filter(b => b.move < 0).length, top = Math.max(...B.map(b => b.rate));
  q('.bankp').textContent = `The last move was up at ${up} of these ${B.length} central banks and down at ${dn}. The rest have been on hold.`;
  fill(q('.banks'), h('ul.bank', B.map(b => h('li', h('span', b.place, h('small', b.note || b.bank)), h('div', h('i', { style: { '--w': b.rate / top * 100 + '%' } })), h('strong', b.low != null ? `${num(b.low, 2)}–${num(b.rate, 2)}%` : num(b.rate, 2) + '%'), h('em', b.move ? [h('span.delta.' + dir(b.move), icon(dir(b.move)), signed(b.move * 100, 0) + ' bp'), ' '] : null, h('a', { href: b.url, target: '_blank', rel: 'noopener' }, b.when))))), h('p.fine', `Policy rates gathered from news and central-bank pages, as at ${D.rates.asOf}. Each date links to its source.`));

  /* converter and cross-rate grid */
  const cs = CURRENCIES(), from = V.fx || (V.fx = { a: 1000, f: 'USD', t: 'EUR' }), opt = v => cs.map(c => h('option', { value: c, selected: c === v }, c)), out = h('strong'), rate = h('p.muted');
  const amt = h('input', { type: 'number', id: 'fx-a', min: 0, step: 'any', value: from.a, 'aria-label': 'Amount', oninput() { from.a = +amt.value; conv(); } }), f1 = h('select', { id: 'fx-f', 'aria-label': 'From', onchange() { from.f = f1.value; conv(); } }, opt(from.f)), t1 = h('select', { id: 'fx-t', 'aria-label': 'To', onchange() { from.t = t1.value; conv(); } }, opt(from.t));
  const swap = h('button.round', { type: 'button', 'aria-label': 'Swap currencies', onclick() { [from.f, from.t] = [from.t, from.f]; f1.value = from.f; t1.value = from.t; conv(); } }, s('svg', { viewBox: '0 0 16 16', class: 'ic', 'aria-hidden': 'true' }, s('path', { d: 'M2 5.5h11M10 2.5l3 3-3 3M14 10.5H3M6 7.5l-3 3 3 3', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })));
  fill(q('.conv'), amt, f1, swap, t1, out, rate);
  const cross = (f, t, i) => perUSD(t, i) / perUSD(f, i);
  function conv() { const x = cross(from.f, from.t); out.textContent = cash((from.a || 0) * x, from.t, from.t === 'JPY' || from.t === 'KRW' ? 0 : 2); rate.textContent = `1 ${from.f} buys ${num(x, x >= 20 ? 2 : 4)} ${from.t}`; }
  function fx() {
    const i0 = clamp(back(V.period, n), 0, n), sp = { '1d': .01, '1w': .02, '1m': .04, ytd: .12, '1y': .15 }[V.period], ch = (r, c) => cross(r, c, n) / cross(r, c, i0) - 1;
    fill(q('.fxm'), h('table.matrix', h('thead', h('tr', h('td'), cs.map(c => h('th', { scope: 'col' }, c)))), h('tbody', cs.map(r => h('tr', h('th', { scope: 'row' }, r), cs.map(c => { if (r === c) return h('td.self'); const v = ch(r, c); return h('td', { style: { background: heat(v, sp) }, onpointermove: e => tip(e.clientX, e.clientY, `${r} against ${c}`, [[null, pct(v), PERIOD_TEXT[V.period]], [null, num(cross(r, c), cross(r, c) >= 20 ? 2 : 4), `${c} for 1 ${r}`]]), onpointerleave: untip }, signed(v * 100, 1)); }))))), h('p.fine', `Percent change ${PERIOD_TEXT[V.period]}.`));
  }
  conv(); fx();

  const ids = ['spx', 'ndx', 'ftse', 'nikkei', 'hsi', 'btc-usd', 'eth-usd', 'vnq', 'gold', 'brent', 'us10y', 'dxy', 'vix'].map(A).filter(Boolean), nm = a => ({ spx: 'S&P 500', ndx: 'Nasdaq', nikkei: 'Nikkei', hsi: 'Hang Seng', vnq: 'US REITs', brent: 'Oil', us10y: '10-yr yield', dxy: 'Dollar', vix: 'VIX', ftse: 'FTSE' })[a.id] || a.name;
  fill(q('.cor'), h('table.matrix.tri', h('tbody', ids.map((r, i) => h('tr', h('th', { scope: 'row' }, nm(r)), ids.slice(0, i).map(c => { const v = corr(r, c); return h('td', { style: { background: heat(v, .9) } }, h('button', { type: 'button', 'aria-label': `${nm(r)} with ${nm(c)}: ${v.toFixed(1)}`, onclick: () => { V.pair = [r.id, c.id]; go('asset-' + r.id); }, onpointermove: e => tip(e.clientX, e.clientY, `${nm(r)} with ${nm(c)}`, [[null, v.toFixed(2).replace('-', '−'), v > .6 ? 'move closely together' : v > .25 ? 'lean the same way' : v > -.25 ? 'little connection' : 'tend to move opposite']]), onpointerleave: untip }, v.toFixed(1).replace('-', '−').replace('−0.0', '0.0'))); }), h('td.diag', nm(r)))))));
  let t; offs.push(on('tick', () => { clearTimeout(t); t = setTimeout(() => { conv(); if (!root.querySelector('.fxm:hover')) fx(); }, 500); }));
  return () => { clearTimeout(t); offs.forEach(f => f()); };
}
export { chg, css };

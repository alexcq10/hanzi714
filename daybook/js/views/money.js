import { chg, clamp, css, date, delta, dir, fill, h, heat, icon, money as cash, num, pct, price, s, seg, signed, tip, untip } from '../util.js';
import { A, CURRENCIES, D, PERIODS, PERIOD_TEXT, back, corr, last, move, on, perUSD } from '../data.js';
import { V, go, openAsset } from '../state.js';
import { lineChart } from '../chart.js';

export function moneyView(root) {
  const offs = [], U = D.curve, n = U.days.length - 1, k2 = U.yr.indexOf(2), k10 = U.yr.indexOf(10); let ci = V.curve ?? Math.max(0, n - 63), playing = 0;
  const at = i => U.y.map(v => v[i] == null ? null : v[i] / 100), gaps = U.days.map((_, i) => (U.y[k10][i] - U.y[k2][i]) / 100), gap = i => gaps[i];
  const h1 = h('h1'), lede = h('p.lede2'), lab = h('output'), inp = h('input', { type: 'range', id: 'y-day', min: 0, max: n - 1, value: ci, 'aria-label': 'Compare the curve with this day', oninput() { stop(); set(+inp.value); } }), gc = h('div.lc'), play = h('button.round', { type: 'button', 'aria-label': 'Play the curve back', onclick() { playing ? stop() : start(); } }, icon('play')), lc = h('div.lc'), leg = h('div.legend');
  const yr = v => v < 1 ? +(v * 12).toFixed(1) + ' mo' : v + ' yr', pos = v => Math.sqrt(v) / Math.sqrt(30);
  const set = i => { ci = V.curve = i; curve(); }, stop = () => { cancelAnimationFrame(playing); playing = 0; fill(play, icon('play')); play.setAttribute('aria-label', 'Play the curve back'); };
  // Runs the comparison from the first day to the latest in about nine seconds.
  const start = () => { const from = ci >= n - 2 ? 0 : ci, t0 = performance.now(), step = t => { const i = from + Math.floor((t - t0) / 9000 * n); if (i >= n - 1) { set(n - 1); stop(); return; } if (i !== ci) set(i); playing = requestAnimationFrame(step); }; playing = requestAnimationFrame(step); fill(play, icon('pause')); play.setAttribute('aria-label', 'Pause'); }; offs.push(stop);
  root.append(
    h('section.band.first', h('div.head', h1, lede), h('div.curve', h('div', leg, lc), h('div.curve-s')), h('div.gap', h('h2', 'What ten-year debt pays over two-year'), h('p.gapp'), gc, h('p.fine', 'Source: ', h('a', { href: U.url, target: '_blank', rel: 'noopener' }, U.source), '.'))),
    h('section.band.alt', h('div.head', h('h2', 'What central banks charge'), h('p.bankp')), h('div.banks')),
    h('section.band', h('div.head', h('h2', 'Currencies'), h('p', 'Convert, then read across a row to see what that currency has gained or lost against each of the others.')), h('div.conv'), h('div.tools', seg('Period', PERIODS, V.period, v => { V.period = v; fx(); })), h('div.scroll.fxm', { tabindex: 0, role: 'region', 'aria-label': 'Currency changes against each other' })),
    h('section.band.alt', h('div.head', h('h2', 'What moves together'), h('p', 'Daily moves over the past year, from 1 (in step) through 0 (unrelated) to −1 (opposite). Pick a pair to chart it.')), h('div.scroll.cor')));
  const q = c => root.querySelector(c);
  const chart = lineChart(lc, () => ({ series: [{ name: date(U.days[ci], 'y'), vals: at(ci), color: '--dusk', dash: 1 }, { name: 'Latest', vals: at(n), color: '--ink', dots: 1, area: '--dusk' }], at: i => pos(U.yr[i]), ticks: U.yr.map((v, i) => [i, [30, 10, 2, .25, 5, 20, 7, 3, 1].indexOf(v)]).filter(q => q[1] >= 0 && (U.yr[q[0]] !== 7 || lc.clientWidth > 520)).map(q => q[0]), label: (i, l) => l ? yr(U.yr[i]).replace('yr', 'year').replace('mo', 'month') + ' yield' : yr(U.yr[i]), fmt: v => num(v, 2) + '%' }), { label: 'US Treasury yields by maturity', height: w => clamp(w * .46, 260, 420) }); offs.push(chart.stop);
  const gapChart = lineChart(gc, () => ({ series: [{ name: 'gap', vals: gaps, color: '--ink', area: '--dusk' }], label: (i, l) => date(U.days[i], l ? 'wy' : 'y'), fmt: (v, ax) => ax ? num(v, 1) : signed(v, 2) + ' points', mark: { i: ci, text: date(U.days[ci], 'y') } }), { label: 'Ten-year yield minus two-year yield, by day', height: () => 200, zero: true, pick: i => { stop(); set(Math.min(i, n - 1)); } }); offs.push(gapChart.stop);
  function curve() {
    const g = gap(n), g0 = gap(ci), v = at(n), w = at(ci);
    h1.textContent = g > 0 ? (g > g0 ? 'The yield curve is steepening' : 'The yield curve is flattening') : 'The yield curve is upside down';
    lede.textContent = `The US pays ${num(v.at(-1), 2)}% to borrow for thirty years. Ten-year debt yields ${num(Math.abs(g), 2)} points ${g >= 0 ? 'more' : 'less'} than two-year, against ${num(Math.abs(g0), 2)} ${g0 >= 0 ? 'more' : 'less'} on ${date(U.days[ci], 'y')}.`;
    lab.textContent = date(U.days[ci], 'y'); inp.value = ci; inp.setAttribute('aria-valuetext', lab.textContent);
    fill(leg, h('span', h('i', { style: { background: 'var(--ink)' } }), date(U.days[n], 'y')), h('span', h('i.dash'), date(U.days[ci], 'y')));
    fill(sums, [.25, 1, 2, 5, 10, 30].map(y => { const i = U.yr.indexOf(y); return h('div', h('dt', yr(y)), h('dd', num(v[i], 2) + '%'), h('dd.small', delta({ cls: 'rate' }, v[i] - w[i]))); }));
    const hi = gaps.indexOf(Math.max(...gaps)), lo = gaps.indexOf(Math.min(...gaps)); q('.gapp').textContent = `In points, since ${date(U.days[0], 'y')}. Widest on ${date(U.days[hi], 'y')} at ${signed(gaps[hi], 2)}, narrowest on ${date(U.days[lo], 'y')} at ${signed(gaps[lo], 2)}. Pick a day to compare its curve above.`;
    chart.draw(); gapChart.draw();
  }
  const sums = h('dl.stat.col'); fill(q('.curve-s'), h('div.scrub', play, h('div.scrub-in', h('div.scrub-h', h('label', { for: 'y-day' }, 'Compare with'), lab), inp)), sums);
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
    const end = last(), i0 = clamp(back(V.period, end), 0, end), sp = { '1d': .01, '1w': .02, '1m': .04, ytd: .12, '1y': .15 }[V.period], ch = (r, c) => cross(r, c, end) / cross(r, c, i0) - 1;
    fill(q('.fxm'), h('table.matrix', h('thead', h('tr', h('td'), cs.map(c => h('th', { scope: 'col' }, c)))), h('tbody', cs.map(r => h('tr', h('th', { scope: 'row' }, r), cs.map(c => { if (r === c) return h('td.self'); const v = ch(r, c); return h('td', { style: { background: heat(v, sp) }, onpointermove: e => tip(e.clientX, e.clientY, `${r} against ${c}`, [[null, pct(v), PERIOD_TEXT[V.period]], [null, num(cross(r, c), cross(r, c) >= 20 ? 2 : 4), `${c} for 1 ${r}`]]), onpointerleave: untip }, signed(v * 100, 1)); }))))), h('p.fine', `Percent change ${PERIOD_TEXT[V.period]}.`));
  }
  conv(); fx();

  const ids = ['spx', 'ndx', 'ftse', 'nikkei', 'hsi', 'btc-usd', 'eth-usd', 'vnq', 'gold', 'brent', 'us10y', 'dxy', 'vix'].map(A).filter(Boolean), nm = a => ({ spx: 'S&P 500', ndx: 'Nasdaq', nikkei: 'Nikkei', hsi: 'Hang Seng', vnq: 'US REITs', brent: 'Oil', us10y: '10-yr yield', dxy: 'Dollar', vix: 'VIX', ftse: 'FTSE' })[a.id] || a.name;
  fill(q('.cor'), h('table.matrix.tri', h('tbody', ids.map((r, i) => h('tr', h('th', { scope: 'row' }, nm(r)), ids.slice(0, i).map(c => { const v = corr(r, c); return h('td', { style: { background: heat(v, .9) } }, h('button', { type: 'button', 'aria-label': `${nm(r)} with ${nm(c)}: ${v.toFixed(1)}`, onclick: () => { V.pair = [r.id, c.id]; go('asset-' + r.id); }, onpointermove: e => tip(e.clientX, e.clientY, `${nm(r)} with ${nm(c)}`, [[null, v.toFixed(2).replace('-', '−'), v > .6 ? 'move closely together' : v > .25 ? 'lean the same way' : v > -.25 ? 'little connection' : 'tend to move opposite']]), onpointerleave: untip }, v.toFixed(1).replace('-', '−').replace('−0.0', '0.0'))); }), h('td.diag', nm(r)))))));
  let t; offs.push(on('tick', () => { clearTimeout(t); t = setTimeout(() => { conv(); if (!root.querySelector('.fxm:hover')) fx(); }, 500); }));
  return () => { clearTimeout(t); offs.forEach(f => f()); };
}
export { chg, css };

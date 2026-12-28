import { chg, clamp, css, delta, fill, h, icon, money, monthYear, num, onSize, pct, price, s, seg, signed, spark, tip, untip } from '../util.js';
import { D, PERIODS, PERIOD_TEXT, move, on } from '../data.js';
import { V, openAsset } from '../state.js';
import { lineChart } from '../chart.js';

const src = (t, u) => h('p.fine', 'Source: ', h('a', { href: u, target: '_blank', rel: 'noopener' }, t), '.');
export function property(root) {
  const offs = [], P = D.property, Z = P.zillow, M = P.mortgage, sky = h('div.sky'), info = h('div.metro'), hist = h('div.lc'), calc = {};
  const pickM = h('select', { id: 'metro', onchange() { V.metro = pickM.value; drawSky(sky.clientWidth); paintMetro(true); } }, [...Z.metros].sort((a, b) => a.name.localeCompare(b.name)).map(m => h('option', { value: m.name }, `${m.name}, ${m.st}`)));
  const yieldOf = m => m.rent * 12 / m.value;

  /* The skyline: tower height is the typical home value, each lit window is $100 of monthly rent, the beacon is the year's change. */
  const GROUPS = { big: ['Largest', (a, b) => all.indexOf(a) - all.indexOf(b)], dear: ['Dearest', (a, b) => b.value - a.value], cheap: ['Cheapest', (a, b) => a.value - b.value], up: ['Rising fastest', (a, b) => b.yoy - a.yoy], down: ['Falling fastest', (a, b) => a.yoy - b.yoy] }, all = Z.metros;
  // Ten metros from the chosen group, plus the one picked below if it is not among them.
  const shown = () => { const l = [...all].sort(GROUPS[V.group][1]).slice(0, 10), m = all.find(x => x.name === V.metro); return l.includes(m) ? l : [...l, m]; };
  const key = { value: m => m.value, yield: yieldOf, yoy: m => m.yoy }, stars = Array.from({ length: 70 }, (_, i) => [(Math.sin(i * 91.7) * 4375.5 % 1 + 1) % 1 * 100, ((Math.sin(i * 47.3 + 2) * 2143.7 % 1 + 1) % 1) ** 1.4 * 62, i % 7 ? .8 : 1.5]);
  const drawSky = w => {
    const now = shown(), N = now.length, narrow = w < 700, H = narrow ? 420 : clamp(w * .42, 400, 560), base = H - 44, W = narrow ? Math.max(w, N * 84) : w, slot = W / N, top = Math.max(...now.map(m => m.value)), ms = now.sort((a, b) => key[V.skyline](b) - key[V.skyline](a)), hs = v => v / top * (base - 92);
    const g = s('svg', { width: W, height: H, role: 'group', 'aria-label': `Skyline of ${N} US metros` },
      s('defs', {}, s('linearGradient', { id: 'dusk', x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': '#1a0f1f' }), s('stop', { offset: .62, 'stop-color': '#4a2347' }), s('stop', { offset: 1, 'stop-color': '#c25f78' })), s('linearGradient', { id: 'face', x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': '#3a2440' }), s('stop', { offset: 1, 'stop-color': '#24152a' }))),
      s('rect', { width: W, height: base, fill: 'url(#dusk)' }), stars.map(([x, y, r]) => s('circle', { cx: x + '%', cy: y / 100 * base, r, fill: '#fff', opacity: .1 + (r > 1 ? .45 : .2) })),
      s('path', { d: 'M0 ' + base + Array.from({ length: 40 }, (_, i) => { const u = i / 39 * W, y = base - 26 - ((i * 37) % 11) * 7 - (i % 5 === 2 ? 34 : 0); return `L${u.toFixed(0)} ${y}L${((i + 1) / 39 * W).toFixed(0)} ${y}`; }).join('') + `L${W} ${base}Z`, fill: '#6d3553', opacity: .55 }));
    ms.forEach((m, i) => {
      const bw = Math.min(slot * .6, 96), d = bw * .2, x = i * slot + (slot - bw - d) / 2, hh = hs(m.value), y = base - hh, sel = V.metro === m.name, lit = Math.round(m.rent / 100), cols = 5, gw = (bw - 14) / cols, rows = Math.max(Math.ceil(lit / cols), Math.floor((hh - 16) / 15)), gh = Math.min(15, (hh - 14) / rows), c = m.yoy > 0 ? 'var(--up-hi)' : 'var(--down-hi)', win = [];
      // Lit windows scatter through the tower in a fixed order, so the count reads as life rather than a gauge.
      const cells = rows * cols, order = Array.from({ length: cells }, (_, k) => k).sort((a, b) => ((a * 2654435761 + i * 97) >>> 0) % 1009 - ((b * 2654435761 + i * 97) >>> 0) % 1009), on = new Set(order.slice(0, lit));
      for (let k = 0; k < cells; k++) win.push(s('rect', { x: x + 7 + (k % cols) * gw + gw * .16, y: y + 10 + Math.floor(k / cols) * gh, width: gw * .68, height: gh * .6, rx: 1, fill: on.has(k) ? '#ffd9b8' : '#1a0f1f', opacity: on.has(k) ? .95 : .55 }));
      const show = e => tip(e.clientX ?? x, e.clientY ?? 200, m.name, [[null, money(m.value), 'typical home'], [null, money(m.rent), 'typical rent a month'], [null, signed(m.yoy, 1) + '%', 'home value, past year']]);
      const pick = () => { V.metro = m.name; drawSky(sky.clientWidth); paintMetro(true); };
      const tag = V.skyline === 'yield' ? num(yieldOf(m) * 100, 1) + '%' : V.skyline === 'yoy' ? signed(m.yoy, 1) + '%' : '$' + num(m.value / 1000, 0) + 'K';
      g.append(s('g', { class: 'tower' + (sel ? ' sel' : ''), tabindex: 0, role: 'button', 'aria-pressed': String(sel), 'aria-label': `${tag} ${m.name}: typical home ${money(m.value)}, rent ${money(m.rent)} a month, value ${signed(m.yoy, 1)}% in a year`, onclick: pick, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } }, onpointermove: show, onpointerleave: untip },
        s('rect', { x: i * slot, y: 0, width: slot, height: H, fill: 'transparent' }),
        s('path', { d: `M${x + bw} ${y}l${d} ${-d * .6}V${base - d * .6}L${x + bw} ${base}Z`, fill: '#150b19' }), s('path', { d: `M${x} ${y}l${d} ${-d * .6}h${bw}l${-d} ${d * .6}Z`, fill: '#5a3a5e' }), s('rect', { x, y, width: bw, height: hh, fill: 'url(#face)' }), win,
        s('line', { x1: x + bw / 2 + d / 2, x2: x + bw / 2 + d / 2, y1: y - d * .3, y2: y - d * .3 - 22, stroke: '#8f7aa8', 'stroke-width': 1.5 }), s('circle', { cx: x + bw / 2 + d / 2, cy: y - d * .3 - 24, r: 9, fill: c, opacity: .22 }), s('circle', { cx: x + bw / 2 + d / 2, cy: y - d * .3 - 24, r: 4, fill: c }),
        s('text', { x: x + bw / 2 + d / 2, y: y - d * .3 - 42, class: 'tv' }, tag + ' '), s('text', { x: x + bw / 2 + d / 2, y: base + 27, class: 'tn' }, m.name)));
    });
    g.append(s('rect', { y: base, width: W, height: 2, fill: '#8f7aa8' })); fill(sky, g);
  };

  if (!all.some(m => m.name === V.metro)) V.metro = all[0].name;
  const years = (len, at, step) => Array.from({ length: len }, (_, i) => i).filter(i => at(i) % step === 0 && at(i) !== at(i - 1));
  const byV = [...all].sort((a, b) => b.value - a.value), dear = byV[0], cheap = byV.at(-1), gain = all.filter(m => m.yoy > 0).length;
  const qdate = (i, l) => { const t = Z.end - (Z.us.h.length - 1 - i) * 3, d = Date.UTC(Math.floor(t / 12), t % 12, 1) / 864e5; return l ? monthYear(d) : String(Math.floor(t / 12)); }, mdate = (i, l) => { const t = M.from + i; return l ? monthYear(Date.UTC(Math.floor(t / 12), t % 12, 1) / 864e5) : String(Math.floor(t / 12)); };
  root.append(
    h('section.band.first', h('div.head', h('h1', `One ${dear.name} home buys ${num(dear.value / cheap.value, 1)} in ${cheap.name}`), h('p.lede2', `Homes gained value over the past year in ${gain} of ${all.length} large US metros. The typical US home is worth ${money(Z.us.value)} and rents for ${money(Z.us.rent)} a month.`)),
      h('div.tools', seg('Metros', Object.entries(GROUPS).map(([k, g]) => [k, g[0]]), V.group, v => { V.group = v; drawSky(sky.clientWidth); sky.parentNode.scrollLeft = 0; }), seg('Order by', [['value', 'By value'], ['yield', 'By rent yield'], ['yoy', 'By change']], V.skyline, v => { V.skyline = v; drawSky(sky.clientWidth); }))),
    h('div.skywrap', sky),
    h('section.band.under', h('p.key', 'Height is the typical home value. Each lit window is $100 of monthly rent. The beacon is ', h('b.up', 'teal'), ' where values rose over the year and ', h('b.down', 'rose'), ' where they fell. Pick a tower to load it below.'), h('div.pickm', h('label', { for: 'metro' }, 'Metro'), pickM), info, h('div.legend.hl'), hist),
    h('section.band.alt', h('div.head', h('h2', 'Buy or rent?'), h('p', { id: 'verdict' })), h('div.calc', h('div.knobs'), h('div.calc-r', h('div.legend', h('span', h('i', { style: { background: 'var(--s2)' } }), 'Buy'), h('span', h('i', { style: { background: 'var(--s3)' } }), 'Rent and invest the difference')), h('div.lc'), h('p.fine', 'Net worth in future dollars. Buying counts the deposit, 2% buying costs, tax, upkeep and 6% selling costs. Renting invests the deposit and whatever is left each month. Tax breaks are not included.'))),
    ),
    h('section.band', h('div.calc.mg', h('div.mort'), h('div', h('div.lc.ml'), h('p.fine', 'Average 30-year fixed rate in the last week of each month.')))),
    h('section.band.alt', h('div.cols.two', h('div.case'), h('div.prime'))),
    h('section.band', h('div.head', h('h2', 'Property you can trade'), h('p.reitp')), h('div.reits')));
  const q = c => root.querySelector(c);

  /* calculator */
  const K = [['price', 'Home price', 80000, 2000000, 5000, v => money(v)], ['down', 'Deposit', 3, 60, 1, v => v + '%'], ['rate', 'Mortgage rate', 2, 12, .01, v => num(v, 2) + '%'], ['rent', 'Rent a month', 500, 8000, 25, v => money(v)], ['grow', 'Home values grow', -3, 8, .1, v => num(v, 1) + '% a year'], ['rgrow', 'Rent grows', 0, 8, .1, v => num(v, 1) + '% a year'], ['inv', 'Investments return', 0, 12, .1, v => num(v, 1) + '% a year'], ['cost', 'Tax, insurance, upkeep', 0, 5, .1, v => num(v, 1) + '% of value']];
  Object.assign(calc, { down: 20, rate: M.y30, grow: 3, rgrow: 3, inv: 6, cost: 2.4 }, V.calc || {});
  const sim = () => {
    const c = calc, L = c.price * (1 - c.down / 100), r = c.rate / 1200, pay = r ? L * r / (1 - (1 + r) ** -360) : L / 360; let bal = L, val = c.price, rent = c.rent, pot = c.price * (c.down / 100 + .02), side = 0; const buy = [], ren = [], g = (1 + c.grow / 100) ** (1 / 12), i = (1 + c.inv / 100) ** (1 / 12);
    buy.push(val * .94 - bal); ren.push(pot);
    for (let m = 1; m <= 360; m++) { const own = pay + val * c.cost / 1200, spend = Math.max(own, rent); pot = pot * i + spend - rent; side = side * i + spend - own; bal = Math.max(0, bal * (1 + r) - pay); val *= g; if (m % 12 === 0) { rent *= 1 + c.rgrow / 100; buy.push(val * .94 - bal + side); ren.push(pot); } }
    return { buy, ren, pay, own: pay + c.price * c.cost / 1200, even: buy.findIndex((b, y) => y && b >= ren[y]) };
  };
  let R; const outs = {};
  const lc = lineChart(q('.calc-r .lc'), () => ({ series: [{ name: 'Buy', vals: R.buy, color: '--s2' }, { name: 'Rent and invest', vals: R.ren, color: '--s3' }], label: (i, l) => l ? `After ${i} year${i === 1 ? '' : 's'}` : i ? i + ' yr' : 'Now', ticks: [0, 5, 10, 15, 20, 25, 30], fmt: (v, ax) => ax ? '$' + num(v, 0, { notation: 'compact', maximumFractionDigits: 1 }) : money(v), mark: R.even > 0 ? { i: R.even, text: `Buying ahead from year ${R.even}` } : null }), { label: 'Net worth from buying against renting, by year', bg: '--panel', height: w => clamp(w * .5, 260, 380) });
  offs.push(lc.stop);
  const recalc = () => { V.calc = { ...calc }; R = sim(); lc.draw(); for (const [k, , , , , f] of K) if (outs[k]) outs[k].textContent = f(calc[k]); q('#verdict').textContent = `Owning this home costs about ${money(R.own, 'USD', 0)} a month at first, against ${money(calc.rent)} in rent. ${R.even > 0 ? `Buying pulls ahead after ${R.even} year${R.even > 1 ? 's' : ''}.` : 'Over 30 years, renting and investing the difference stays ahead.'}`; };
  const knobs = () => fill(q('.knobs'), K.map(([k, l, a, b, st]) => { const f = h('input', { type: 'range', id: 'k-' + k, min: a, max: b, step: st, value: calc[k], oninput() { calc[k] = +f.value; recalc(); } }); return h('div.knob-r', h('label', { for: 'k-' + k }, l), outs[k] = h('output', { for: 'k-' + k }), f); }));
  const homes = lineChart(hist, () => ({ series: [{ name: 'United States', vals: Z.us.h, color: '--dusk', dash: 1 }, { name: V.metro, vals: all.find(x => x.name === V.metro).h, color: '--ink', area: '--dusk' }], ticks: years(Z.us.h.length, qdate, hist.clientWidth < 600 ? 10 : 5), label: qdate, fmt: (v, ax) => ax ? '$' + num(v * 1000, 0, { notation: 'compact', maximumFractionDigits: 1 }) : money(v * 1000) }), { label: 'Typical home value, every third month', zero: true, height: w => clamp(w * .3, 240, 340) }); offs.push(homes.stop);
  function paintMetro(load) {
    const m = Z.metros.find(x => x.name === V.metro), y = yieldOf(m), pti = m.value / (m.rent * 12);
    if (load || !calc.price) { calc.price = Math.round(m.value / 5000) * 5000; calc.rent = Math.round(m.rent / 25) * 25; }
    pickM.value = m.name; const first = m.h.findIndex(v => v != null), peak = m.h.lastIndexOf(Math.max(...m.h)), off = m.value / (m.h[peak] * 1000) - 1;
    fill(info, h('h2', m.name), h('p.lede2', `A typical home here is worth ${num(m.value / (m.h[first] * 1000), 1)} times what it was in ${qdate(first, 1)}. ${off < -.02 ? `It is ${num(-off * 100, 0)}% below its peak in ${qdate(peak, 1)}.` : 'It is at or close to its highest ever.'}`), h('dl.stat.wide', [['Typical home', money(m.value), m.yoy], ['Typical rent a month', money(m.rent), m.rentYoy], ['Rent yield before costs', num(y * 100, 1) + '%'], ['Price against yearly rent', num(pti, 1) + ' times']].map(([t, v, d]) => h('div', h('dt', t), h('dd', v), d != null && h('dd.small', delta({}, d / 100, 1), ' in a year')))), src(Z.source + ', ' + Z.period, Z.url));
    fill(root.querySelector('.hl'), h('span', h('i', { style: { background: 'var(--ink)' } }), m.name), h('span', h('i.dash'), 'United States')); homes.draw();
    knobs(); recalc();
  }
  paintMetro(!V.calc); offs.push(onSize(sky, drawSky));

  /* published figures */
  const diverge = (rows, fmt, max) => h('ul.div', rows.map(([n, v, b]) => h('li', { class: b ? 'ref' : '' }, h('span', n), h('div', h('i.' + (v >= 0 ? 'up' : 'down'), { style: { '--w': Math.abs(v) / max * 50 + '%' } })), h('em', fmt(v)))));
  const step = (t, now, was, yr) => h('div.mrow', h('strong', num(now, 2) + '%'), h('span', t), h('small', `${signed(now - was, 2)} on the week, ${signed(now - yr, 2)} on the year`));
  const pmt = r => 300000 * (r / 1200) / (1 - (1 + r / 1200) ** -360);
  fill(q('.mort'), h('h2', 'US mortgages'), step('30-year fixed', M.y30, M.y30prev, M.y30year), step('15-year fixed', M.y15, M.y15prev, M.y15year), h('p', `The 30-year rate has been lower than this in ${M.below}% of weeks since ${mdate(0)}. It peaked at ${num(M.peak[0], 2)}% in ${mdate(M.peak[1] - M.from, 1)}. A $300,000 loan over 30 years now costs ${money(pmt(M.y30), 'USD', 0)} a month, ${money(pmt(M.y30) - pmt(M.y30year), 'USD', 0)} more than a year ago.`), src(M.source + ', ' + M.date, M.url));
  offs.push(lineChart(q('.ml'), () => ({ series: [{ name: '30-year fixed', vals: M.hist, color: '--ink', area: '--dusk' }], ticks: years(M.hist.length, mdate, 10), label: mdate, fmt: (v, ax) => num(v, ax ? 0 : 2) + '%' }), { label: 'US 30-year mortgage rate since 1971', zero: true, height: w => clamp(w * .46, 260, 380) }).stop);
  const C = P.caseShiller; fill(q('.case'), h('h2', 'US home prices'), diverge([...C.metros.slice(0, 3), ['20-city average', C.twenty, 1], ...C.metros.slice(3)], v => signed(v, 1) + '%', 8), h('p.fine', `Change in the year to ${C.period}. Nine of the index's 20 metros; the rest could not be confirmed.`), src(C.source, C.url));
  const G = P.prime; fill(q('.prime'), h('h2', 'Prime homes worldwide'), diverge([...G.cities.slice(0, 6), [`${G.count}-city average`, G.average, 1], ...G.cities.slice(6)], v => signed(v, 1) + '%', 18), h('p.fine', `${G.period}. ${G.rising} of ${G.count} cities rose. Seven cities shown.`), src(G.source, G.url));
  const reits = () => { const l = D.list.filter(a => a.cls === 'property'), p = V.period, up = l.filter(a => move(a, p) > 0).length; q('.reitp').textContent = `Landlords, warehouses, towers and homebuilders: ${up} of ${l.length} are up ${PERIOD_TEXT[p]}.`; fill(q('.reits'), l.map(a => h('button.tile', { type: 'button', onclick: () => openAsset(a) }, h('span', a.name), h('strong', price(a)), delta(a, move(a, p)), spark(a.d.slice(-120), 120, 34, 'fit')))); };
  reits(); offs.push(on('tick', reits));
  return () => offs.forEach(f => f());
}
export { PERIODS, chg, css, icon, pct };

import { $, clamp, cursym, date, delta, dir, fill, h, icon, money, num, pct, price, signed, spark, tip, toast, untip } from '../util.js';
import { A, CURRENCIES, D, last, on, perUSD } from '../data.js';
import { S, edit, uid, undoLast } from '../store.js';
import { openAsset } from '../state.js';
import { lineChart } from '../chart.js';
import { pickAsset } from '../palette.js';

const KIND = [['stock', 'Stocks', '--s1'], ['crypto', 'Crypto', '--s2'], ['property', 'Real estate', '--s3'], ['commodity', 'Commodities', '--s4'], ['cash', 'Cash', '--s5']];
const kindOf = x => x.kind === 'cash' ? 'cash' : x.kind === 'home' ? 'property' : { crypto: 'crypto', property: 'property', commodity: 'commodity', fx: 'cash' }[A(x.asset)?.cls] || 'stock';
// All sums are kept in US dollars and shown in the chosen currency.
const usd = (x, i = last()) => { if (x.kind === 'cash') return x.value / (perUSD(x.ccy, i) || 1); if (x.kind === 'home') return x.value - (x.debt || 0); const a = A(x.asset); return a ? x.qty * (i >= last() ? a.price : a.d[i]) : 0; };
const costOf = x => x.kind === 'asset' && x.cost ? x.qty * x.cost : null;
// What past shocks did, peak to trough, rounded: S&P 500, bitcoin, US home prices, gold.
const SHOCKS = [['2008 crash', { stock: -57, crypto: 0, property: -27, commodity: -29 }, 'October 2007 to March 2009 for stocks. Bitcoin did not exist.'], ['2020 pandemic', { stock: -34, crypto: -52, property: 0, commodity: -12 }, 'February to March 2020.'], ['2022 rate shock', { stock: -25, crypto: -77, property: -5, commodity: -21 }, 'Peaks in late 2021 and 2022 to the lows of late 2022.'], ['No shock', { stock: 0, crypto: 0, property: 0, commodity: 0 }, '']];

export function portfolio(root) {
  const offs = [], shock = { ...SHOCKS[2][1] }; let note = SHOCKS[2][2], editing = null;
  const h1 = h('h1.net'), lede = h('p.lede2'), lc = h('div.lc'), alloc = h('div.alloc'), hold = h('div.hold'), stress = h('div.stress'), alerts = h('div'), banner = h('div');
  const cSel = h('select', { id: 'p-ccy', 'aria-label': 'Show in', onchange() { edit('prefs', p => { p.ccy = cSel.value; }); } }, CURRENCIES().map(c => h('option', { value: c, selected: c === S.prefs.ccy }, c)));
  root.append(h('section.band.first', banner, h('div.net-h', h('div', h('p.muted', 'Net worth'), h1, lede), h('label.ccy', 'Show in', cSel)), lc, h('p.fine', 'Today’s holdings, priced on each day of the past year. Homes and cash are held at today’s value.'), alloc),
    h('section.band.alt', h('div.head', h('h2', 'Holdings'), h('div.row-b', h('button.btn', { type: 'button', onclick: () => pickAsset('Add to your portfolio', a => { if (a.cls === 'index' || a.cls === 'rate' || a.cls === 'gauge') return toast(`${a.name} can’t be held directly. Pick a stock, fund, coin or commodity.`); form({ kind: 'asset', asset: a.id, qty: '', cost: '' }); }) }, icon('plus'), 'Asset'), h('button.btn.ghost', { type: 'button', onclick: () => form({ kind: 'home', name: '', value: '', debt: '', rate: '' }) }, icon('home'), 'Home'), h('button.btn.ghost', { type: 'button', onclick: () => form({ kind: 'cash', name: 'Savings', ccy: S.prefs.ccy, value: '' }) }, 'Cash'))), hold, bulk()),
    h('section.band', h('div.head', h('h2', 'What if it all went wrong?'), h('p', 'Replay a past shock, or drag each market yourself.')), stress),
    h('section.band.alt', h('h2', 'Price alerts'), alerts));

  const cur = () => S.prefs.ccy, conv = v => v * perUSD(cur()), m = (v, d) => money(conv(v), cur(), d);
  const total = i => S.holdings.reduce((q, x) => q + usd(x, i), 0);
  let shown = null, anim = 0;
  function setNet(v) { cancelAnimationFrame(anim); const from = shown ?? v, t0 = performance.now(); shown = v; const step = t => { const k = clamp((t - t0) / 500, 0, 1), q = from + (v - from) * (1 - (1 - k) ** 3); h1.textContent = money(conv(q), cur(), Math.abs(conv(v)) >= 1e7 ? undefined : 0); if (k < 1) anim = requestAnimationFrame(step); }; matchMedia('(prefers-reduced-motion: reduce)').matches || from === v ? h1.textContent = money(conv(v), cur(), Math.abs(conv(v)) >= 1e7 ? undefined : 0) : anim = requestAnimationFrame(step); }
  const hist = () => D.days.map((_, i) => total(i) * perUSD(cur(), i));
  const chart = lineChart(lc, () => ({ series: [{ name: 'Net worth', vals: S.holdings.length ? hist() : D.days.map(() => 0), color: '--ink', area: '--dusk' }], label: (i, l) => date(D.days[i], l ? 'wy' : ''), fmt: (v, ax) => ax ? cursym(cur()) + num(v, 0, { notation: 'compact', maximumFractionDigits: 1 }) : money(v, cur(), 0) }), { label: 'Value of today’s holdings over the past year', height: w => clamp(w * .28, 200, 320) }); offs.push(chart.stop);

  function form(x) { editing = x; draw(); const f = $('.edit input', hold); f?.focus(); f?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  function editor(x) {
    const isNew = !x.id, a = x.asset && A(x.asset), fld = (n, l, v, o = {}) => h('label', l, h('input', { name: n, id: 'h-' + n, value: v ?? '', type: o.text ? 'text' : 'number', step: 'any', ...(o.text ? { maxlength: 60 } : { min: 0 }), required: o.req }));
    const body = x.kind === 'asset' ? [h('b.edit-t', a.name), fld('qty', 'Quantity', x.qty, { req: true }), fld('cost', 'Paid each, $', x.cost)] : x.kind === 'home' ? [fld('name', 'Name', x.name, { text: 1, req: true }), fld('value', 'Worth, $', x.value, { req: true }), fld('debt', 'Mortgage left, $', x.debt), fld('rate', 'Mortgage rate, %', x.rate)] : [fld('name', 'Name', x.name, { text: 1, req: true }), fld('value', 'Amount', x.value, { req: true }), h('label', 'Currency', h('select', { name: 'ccy', id: 'h-ccy' }, CURRENCIES().map(c => h('option', { value: c, selected: c === x.ccy }, c))))];
    return h('form.edit', { onsubmit(e) {
      e.preventDefault(); const f = new FormData(e.target), v = { id: x.id || uid(), kind: x.kind };
      if (x.kind === 'asset') v.asset = x.asset; for (const [k, q] of f) v[k] = k === 'name' ? q.trim() : k === 'ccy' ? q : q === '' ? 0 : +q;
      if (x.kind === 'asset' ? !(v.qty > 0) : !(v.value > 0)) return toast('Enter an amount above zero.');
      editing = null; edit('holdings', (w, ex) => { if (ex && isNew) w.length = 0; const i = w.findIndex(q => q.id === v.id); i < 0 ? w.push(v) : w[i] = v; }, 'edit'); toast(isNew ? 'Added.' : 'Saved.', { label: 'Undo', run: undoLast });
    } }, body, h('div.edit-b', h('button.btn', isNew ? 'Add' : 'Save'), h('button.btn.ghost', { type: 'button', onclick() { editing = null; draw(); } }, 'Cancel'), !isNew && h('button.btn.ghost', { type: 'button', onclick() { editing = null; edit('holdings', w => w.splice(w.findIndex(q => q.id === x.id), 1), 'remove'); toast('Removed.', { label: 'Undo', run: undoLast }); } }, 'Remove')));
  }

  function draw() {
    const H = S.holdings, now = total(last()), n = H.length; setNet(now);
    const dayMove = H.reduce((q, x) => { const a = x.asset && A(x.asset); return q + (a ? x.qty * (a.price - a.prev) : 0); }, 0), cost = H.reduce((q, x) => { const c = costOf(x); return c ? [q[0] + c, q[1] + usd(x)] : q; }, [0, 0]);
    fill(lede, n ? [delta({}, dayMove / (now - dayMove || 1)), ` ${m(Math.abs(dayMove), 0)} on the day. `, cost[0] > 0 && `${cost[1] >= cost[0] ? 'Up' : 'Down'} ${m(Math.abs(cost[1] - cost[0]), 0)} on what you paid.`] : 'Add something you own to see it here.');
    fill(banner, S.loading ? h('p.banner', 'Loading your saved portfolio…') : S.example ? h('p.banner', 'This is an example portfolio. Add your first holding and it clears; what you enter is saved in ', S.where, '.') : null);
    cSel.value = cur(); chart.draw();

    const by = KIND.map(([k, l, c]) => ({ k, l, c, v: H.filter(x => kindOf(x) === k).reduce((q, x) => q + Math.max(0, usd(x)), 0) })).filter(q => q.v > 0), sum = by.reduce((q, x) => q + x.v, 0) || 1;
    fill(alloc, n ? [h('div.segbar', { role: 'img', 'aria-label': by.map(q => `${q.l} ${num(q.v / sum * 100, 0)}%`).join(', ') }, by.map(q => h('div', { style: { 'flex-grow': q.v / sum, background: `var(${q.c})` }, onpointermove: e => tip(e.clientX, e.clientY, q.l, [[null, m(q.v), num(q.v / sum * 100, 1) + '%']]), onpointerleave: untip }, q.v / sum > .07 && num(q.v / sum * 100, 0) + '%'))), h('div.legend', by.map(q => h('span', h('i', { style: { background: `var(${q.c})` } }), q.l)))] : null);

    const rows = [...H].sort((a, b) => usd(b) - usd(a)).map(x => {
      if (editing?.id === x.id) return h('div.hrow.ed', editor(editing));
      const a = x.asset && A(x.asset), v = usd(x), c = costOf(x), missing = x.kind === 'asset' && !a;
      return h('div.hrow', h('div.hn', a ? h('button.link', { type: 'button', onclick: () => openAsset(a) }, a.name) : h('b', x.name || 'Not tracked any more'), h('small', a ? `${num(x.qty, 0, { maximumFractionDigits: 6 })} at ${price(a)}` : x.kind === 'home' ? `${money(x.value)}${x.debt ? `, less ${money(x.debt)} mortgage${x.rate ? ` at ${num(x.rate, 2)}%` : ''}` : ''}` : missing ? '' : x.ccy)),
        h('div.hs', a ? spark(a.d.slice(-120), 110, 30) : null), h('div.hv', h('strong', m(v)), h('small', num(v / (now || 1) * 100, 1) + '%')), h('div.hg', c ? [delta({}, v / c - 1, 1), h('small', `${v >= c ? '+' : '−'}${m(Math.abs(v - c))} in all`)] : h('small', a ? 'No cost entered' : '')),
        h('button.btn.ghost.sm', { type: 'button', 'aria-label': `Edit ${a?.name || x.name}`, disabled: S.loading, onclick: () => form({ ...x }) }, 'Edit'));
    });
    fill(hold, editing && !editing.id ? h('div.hrow.ed', editor(editing)) : null, rows.length ? rows : !editing && h('div.empty', h('p', 'Nothing here yet. Add an asset, a home or some cash.')));
    drawStress(); drawAlerts();
  }
  function drawStress() {
    const now = total(last()), out = h('div.after');
    const res = () => { const t = S.holdings.reduce((q, x) => { const z = 1 + (shock[kindOf(x)] || 0) / 100; return q + (x.kind === 'home' ? x.value * z - (x.debt || 0) : usd(x) * z); }, 0); fill(out, h('p.muted', 'You would have'), h('div.big', m(t, 0)), Math.abs(t - now) < 1 ? h('span.muted', 'Nothing changes. Drag a slider to test one.') : [delta({}, now ? t / now - 1 : 0, 1), h('span.muted', ` ${m(Math.abs(t - now), 0)} ${t < now ? 'less' : 'more'} than today`)], h('div.drain', h('i', { style: { '--w': clamp(t / (Math.max(now, t) || 1), 0, 1) * 100 + '%' } }), h('b', { style: { left: clamp(now / (Math.max(now, t) || 1), 0, 1) * 100 + '%' } })), note && h('p.fine', note, ' Rounded peak-to-trough falls in the S&P 500, bitcoin, US home prices and gold.')); };
    fill(stress, h('div.chips', SHOCKS.map(([l, v, t]) => h('button', { type: 'button', 'aria-pressed': String(Object.keys(shock).every(k => shock[k] === v[k])), onclick() { Object.assign(shock, v); note = t; drawStress(); } }, l))),
      h('div.stress-g', h('div.knobs', KIND.slice(0, 4).map(([k, l]) => { const o = h('output', { for: 's-' + k }, signed(shock[k], 0) + '%'), f = h('input', { type: 'range', id: 's-' + k, min: -90, max: 50, step: 1, value: shock[k], oninput() { shock[k] = +f.value; note = ''; o.textContent = signed(shock[k], 0) + '%'; res(); } }); return h('div.knob-r', h('label', { for: 's-' + k }, l), o, f); })), out)); res();
  }
  function drawAlerts() {
    fill(alerts, S.alerts.length ? h('ul.plain.wide', S.alerts.map(q => { const a = A(q.asset); return a && h('li', h('button.link', { type: 'button', onclick: () => openAsset(a) }, a.name), h('span', `${q.dir === 'up' ? 'rises to' : 'falls to'} ${price(a, q.at)}`), h('span.muted', q.hit ? 'Reached' : `${pct(q.at / a.price - 1, 1)} away`), h('button.icon', { type: 'button', 'aria-label': 'Remove alert', onclick: () => edit('alerts', w => w.splice(w.findIndex(z => z.id === q.id), 1)) }, icon('x'))); })) : h('p.muted', 'None set. Open any market and choose a price to be told about.'));
  }
  /* moving data in and out as text */
  function bulk() {
    const ta = h('textarea', { id: 'p-csv', rows: 7, spellcheck: 'false', 'aria-label': 'Holdings as text' }), toText = () => S.holdings.map(x => x.kind === 'asset' ? [A(x.asset)?.sym || x.asset, x.qty, x.cost || ''].join(', ') : x.kind === 'home' ? ['HOME', x.name.replace(/,/g, ' '), x.value, x.debt || 0, x.rate || ''].join(', ') : ['CASH', x.name.replace(/,/g, ' '), x.value, x.ccy].join(', ')).join('\n');
    return h('details.tbl', { ontoggle(e) { if (e.target.open) ta.value = toText(); } }, h('summary', 'Paste or copy as text'), h('p.fine', 'One per line: symbol, quantity, price paid. Homes: HOME, name, value, mortgage, rate. Cash: CASH, name, amount, currency.'), ta, h('div.row-b', h('button.btn', { type: 'button', onclick() {
      const bad = [], out = []; for (const line of ta.value.split('\n')) { const p = line.split(/[,\t]/).map(q => q.trim()); if (!p[0]) continue; const k = p[0].toUpperCase(), n = q => +String(p[q] || 0).replace(/[$\s]/g, ''); if (k === 'HOME' && n(2) > 0) out.push({ id: uid(), kind: 'home', name: p[1] || 'Home', value: n(2), debt: n(3) || 0, rate: n(4) || 0 }); else if (k === 'CASH' && n(2) > 0) out.push({ id: uid(), kind: 'cash', name: p[1] || 'Cash', value: n(2), ccy: CURRENCIES().includes((p[3] || 'USD').toUpperCase()) ? (p[3] || 'USD').toUpperCase() : 'USD' }); else { const a = D.list.find(z => z.sym.toUpperCase() === k || z.id === p[0].toLowerCase()); a && n(1) > 0 && !['index', 'rate', 'gauge'].includes(a.cls) ? out.push({ id: uid(), kind: 'asset', asset: a.id, qty: n(1), cost: n(2) || 0 }) : bad.push(p[0]); } }
      if (!out.length) return toast('No line could be read. Check the format above.'); edit('holdings', w => { w.length = 0; w.push(...out); }, 'paste'); toast(`Loaded ${out.length} holding${out.length === 1 ? '' : 's'}.${bad.length ? ` Skipped: ${bad.slice(0, 4).join(', ')}.` : ''}`, { label: 'Undo', run: undoLast });
    } }, 'Replace holdings with this'), h('button.btn.ghost', { type: 'button', async onclick() { try { await navigator.clipboard.writeText(ta.value); toast('Copied.'); } catch { ta.select(); toast('Select the text and copy it.'); } } }, 'Copy')));
  }
  draw();
  offs.push(on('store', p => { if (p === 'watch' || (p === 'all' && editing)) return; draw(); }), on('tick', () => { if (editing || root.querySelector('input:focus')) { setNet(total(last())); return; } draw(); }));
  return () => { cancelAnimationFrame(anim); offs.forEach(f => f()); };
}
export { dir };

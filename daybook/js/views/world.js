import { $, calm, chg, clamp, css, date, delta, dir, fill, h, icon, lerp, onSize, pct, price, s, seg, spark, tip, untip } from '../util.js';
import { A, D, PERIODS, PERIOD_TEXT, at, periodText, corr, holiday, isOpen, last, move, nextFlip, on, sessionsOn, span, zoned } from '../data.js';
import { V, openAsset } from '../state.js';
import { toggleWatch, watching } from '../store.js';
import { Globe, sun } from '../globe.js';

const LOCAL = Intl.DateTimeFormat().resolvedOptions().timeZone;
const words = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const day = () => V.day ?? last();
const list = p => p.length < 2 ? p.join('') : p.slice(0, -1).join(', ') + ' and ' + p.at(-1);

export const starBtn = (a, big) => { const b = h('button.star', { type: 'button', 'aria-pressed': String(watching(a.id)), 'aria-label': `Watch ${a.name}`, title: 'Watch', onclick(e) { e.stopPropagation(); toggleWatch(a.id); b.setAttribute('aria-pressed', String(watching(a.id))); } }, icon('star'), big && h('span', 'Watch')); return b; };

/* ---------- opening hours ---------- */
// Each exchange's regular hours, moved to the viewer's clock and split where they pass midnight.
function sessions() {
  const now = Date.now(), l = zoned(LOCAL, now);
  return D.markets.map(a => {
    const z = zoned(a.mkt.tz, now); let off = z.day * 24 + z.h - l.day * 24 - l.h; off = ((off + 84) % 168 + 168) % 168 - 84;
    const parts = a.mkt.hours.flatMap(([p, q]) => { const x = ((p - off) % 24 + 24) % 24, y = x + q - p; return y > 24 ? [[x, 24], [0, y - 24]] : [[x, y]]; });
    const lead = ((a.mkt.hours[0][0] - off) % 24 + 24) % 24;
    return { a, parts, lead, end: lead + a.mkt.hours.at(-1)[1] - a.mkt.hours[0][0] };
  }).sort((a, b) => a.lead - b.lead);
}
function lanes(S) {
  const rows = [];
  for (const q of S) { const spans = q.end > 24 ? [[q.lead, 24], [0, q.end - 24]] : [[q.lead, q.end]]; let k = rows.findIndex(r => spans.every(([a, b]) => r.every(([c, d]) => b <= c - .15 || a >= d + .15))); if (k < 0) k = rows.push([]) - 1; rows[k].push(...spans); q.lane = k; q.spans = spans; }
  return rows.length;
}
const hh = t => String(Math.floor(t % 24)).padStart(2, '0') + ':' + String(Math.floor(t % 1 * 60 + 1e-6)).padStart(2, '0');
const forHoliday = (m, t) => { const n = holiday(m, t); return n ? ' for ' + n : ''; };
const hourNow = () => { const d = new Date(V.time ?? Date.now()); return d.getHours() + d.getMinutes() / 60; };
// Dragging the hour on a weekend looks at the next trading day, when there is something to see.
function setHour(v) { const d = new Date(); if (d.getDay() % 6 === 0) d.setDate(d.getDate() + (d.getDay() === 6 ? 2 : 1)); d.setHours(0, Math.round(v * 60), 0, 0); V.time = d.getTime(); }

export function world(root) {
  const offs = []; let globe, playing = 0;
  const composite = [1]; for (let i = 1; i < D.days.length; i++) composite.push(composite[i - 1] * (1 + D.markets.reduce((q, a) => q + a.d[i] / a.d[i - 1] - 1, 0) / D.markets.length));
  const SES = sessions(), LANES = lanes(SES);

  const h1 = h('h1'), sub = h('p.lede'), side = h('div.side'), gl = h('div.globe'), strip = h('div.strip'), movers = h('div.movers'), openText = h('p.lede2'), shutText = h('p.fine');
  const per = seg('Period', PERIODS, V.period, v => { V.period = v; paint(true); });

  /* day scrubber */
  const dayIn = h('input', { type: 'range', id: 'w-day', min: 21, max: last(), value: day(), 'aria-label': 'Day', oninput() { const v = +dayIn.value; if (playing) stop(); V.day = v >= last() ? null : v; paint(true); } });
  const dayLab = h('output'), dayBox = h('div.track'), playBtn = h('button.round', { type: 'button', 'aria-label': 'Play the past year', onclick: () => playing ? stop() : play() }, icon('play'));
  const hourIn = h('input', { type: 'range', id: 'w-hour', min: 0, max: 23.98, step: 1 / 12, value: hourNow(), 'aria-label': 'Hour of the day', oninput() { setHour(+hourIn.value); paintHour(); } });
  const hourLab = h('output'), hourBox = h('div.track'), nowBtn = h('button.text', { type: 'button', hidden: true, onclick() { V.time = null; paintHour(); } }, 'Back to now');
  function play() { let i = V.day == null || V.day >= last() ? 21 : V.day, t0 = performance.now(), f = i; fill(playBtn, icon('pause')); playBtn.setAttribute('aria-label', 'Pause'); const tick = t => { f += (t - t0) / 1000 * 11; t0 = t; if (Math.floor(f) !== i) { i = Math.floor(f); V.day = i >= last() ? null : i; paint(); } if (V.day == null || !root.isConnected) return stop(); playing = requestAnimationFrame(tick); }; V.day = i; playing = requestAnimationFrame(tick); }
  function stop() { cancelAnimationFrame(playing); playing = 0; fill(playBtn, icon('play')); playBtn.setAttribute('aria-label', 'Play the past year'); if (V.day == null) paint(true); }

  let sessLine;
  const sess = h('div.sess'), sessIn = h('input', { type: 'range', id: 'w-hour2', min: 0, max: 23.98, step: 1 / 12, value: hourNow(), 'aria-label': 'Hour of the day', oninput() { setHour(+sessIn.value); paintHour(); } });

  root.append(
    h('section.stage',
      gl,
      h('div.copy', h1, sub, per),
      side,
      h('div.dock',
        h('div.scrub', playBtn, h('div.scrub-in', h('div.scrub-h', h('label', { for: 'w-day' }, 'Replay the year'), dayLab), h('div.rail', dayBox, dayIn))),
        h('div.scrub', h('div.scrub-in', h('div.scrub-h', h('label', { for: 'w-hour' }, 'Turn the clock'), nowBtn, hourLab), h('div.rail', hourBox, hourIn))))),
    h('section.band', h('h2.sr', 'Across the markets'), strip),
    h('section.band.alt', h('div.head', h('h2', 'Biggest moves'), h('p', 'Stocks, crypto, listed property and commodities.')), movers),
    h('section.band', h('div.head', h('h2', 'The trading day never quite ends'), openText), h('div.sessbox', sess, sessIn), shutText));

  globe = new Globe(gl, { pick: a => { V.sel = a?.id ?? null; globe.set({ sel: V.sel }); if (a) globe.fly(a); paintSide(); }, hover: (p, e) => p ? tip(e.clientX, e.clientY, p.a.mkt.city, [[null, chg(p.a, p.mv), periodText(V.period, day())], [null, price(p.a, at(p.a, day())), p.a.name]], isOpen(p.a.mkt, V.time ?? Date.now()) ? 'Trading' : 'Closed' + forHoliday(p.a.mkt, V.time ?? Date.now())) : untip(), avoid: () => [h1, sub, per, side] });
  globe.set({ sel: V.sel, period: V.period, day: V.day, time: V.time });
  const zoom = k => globe.set({ zoom: clamp(globe.zoom * k, .8, 2.6) });
  $('.stage', root).append(h('div.zoom', h('button.round', { type: 'button', 'aria-label': 'Zoom in', onclick: () => zoom(1.25) }, icon('plus')), h('button.round', { type: 'button', 'aria-label': 'Zoom out', onclick: () => zoom(.8) }, icon('minus'))));

  offs.push(onSize(dayBox, w => { const H = 34, lo = Math.min(...composite.slice(21)), hi = Math.max(...composite), n = composite.length - 1, X = i => (i - 21) / (n - 21) * w, Y = v => H - 3 - (v - lo) / (hi - lo) * (H - 8), p = composite.slice(21).map((v, i) => (i ? 'L' : 'M') + X(i + 21).toFixed(1) + ' ' + Y(v).toFixed(1)).join('');
    fill(dayBox, s('svg', { width: w, height: H, 'aria-hidden': 'true' }, s('path', { d: p + `L${w} ${H}L0 ${H}Z`, fill: 'var(--dusk)', opacity: .16 }), s('path', { d: p, fill: 'none', stroke: 'var(--dusk)', 'stroke-width': 1.5 }), s('g', { class: 'knob' }, s('line', { y1: 0, y2: H, stroke: 'var(--ink)', 'stroke-width': 2 }), s('circle', { r: 5, fill: 'var(--ink)' })))); dayBox.pos = i => { const g = $('.knob', dayBox); g.setAttribute('transform', `translate(${clamp(X(i), 1, w - 1)},0)`); $('circle', g).setAttribute('cy', Y(composite[i])); }; dayBox.pos(day()); }));
  offs.push(onSize(hourBox, w => { const H = 34, q = H / LANES; fill(hourBox, s('svg', { width: w, height: H, 'aria-hidden': 'true' }, SES.flatMap(z => z.parts.map(([a, b]) => s('rect', { x: a / 24 * w, y: z.lane * q, width: Math.max(1, (b - a) / 24 * w), height: Math.max(1, q - .8), rx: 1, fill: 'var(--dusk)', opacity: .55 }))), s('g', { class: 'knob' }, s('line', { y1: 0, y2: H, stroke: 'var(--ink)', 'stroke-width': 2 })))); hourBox.pos = v => $('.knob', hourBox).setAttribute('transform', `translate(${clamp(v / 24 * w, 1, w - 1)},0)`); hourBox.pos(hourNow()); }));
  offs.push(onSize(sess, w => {
    const rh = 27, H = LANES * rh + 26, every = w < 560 ? 6 : 3;
    fill(sess, s('svg', { width: w, height: H, 'aria-hidden': 'true' },
      Array.from({ length: 24 / every + 1 }, (_, k) => k * every).map(t => [s('line', { x1: clamp(t / 24 * w, .5, w - .5), x2: clamp(t / 24 * w, .5, w - .5), y1: 22, y2: H, stroke: 'var(--line)' }), s('text', { x: clamp(t / 24 * w, 0, w), y: 12, 'text-anchor': t === 0 ? 'start' : t === 24 ? 'end' : 'middle', class: 'ax' }, hh(t === 24 ? 0 : t))]),
      SES.map(z => { const y = 26 + z.lane * rh, g = s('g', { class: 'ses', 'data-id': z.a.id }, z.parts.map(([a, b]) => s('rect', { x: a / 24 * w + 1, y, width: Math.max(2, (b - a) / 24 * w - 2), height: rh - 5, rx: 4, 'data-a': a, 'data-b': b }))); const [a, b] = [...z.spans].sort((p, q) => q[1] - q[0] - p[1] + p[0])[0], room = (b - a) / 24 * w, name = z.a.mkt.city; if (room > name.length * 7.2 + 14) g.append(s('text', { x: a / 24 * w + 9, y: y + rh / 2 + 2 }, name)); return g; }),
      sessLine = s('g', {}, s('line', { y1: 18, y2: H, stroke: 'var(--ink)', 'stroke-width': 2 }))));
    shown = ''; paintHour();
  }));

  // The bars show one day: the one picked with the slider, today, or at a weekend the next weekday. Holidays fade out and half days shrink.
  let shown;
  function paintDay() {
    const d = new Date(V.time ?? Date.now()); if (d.getDay() % 6 === 0) d.setDate(d.getDate() + (d.getDay() === 6 ? 2 : 1)); d.setHours(0, 0, 0, 0);
    if (shown === d.getTime()) return; shown = d.getTime(); const w = sess.clientWidth, off = [], short = [], late = [];
    for (const g of sess.querySelectorAll('.ses')) {
      const a = A(g.dataset.id), m = a.mkt; let any = 0;
      for (const r of g.querySelectorAll('rect')) {
        const p = +r.dataset.a, q = +r.dataset.b, z = zoned(m.tz, shown + (p + q) / 2 * 36e5), S = sessionsOn(m, z), shift = z.h - (p + q) / 2, x = Math.max(p, (S[0]?.[0] ?? 0) - shift), y = Math.min(q, (S.at(-1)?.[1] ?? 0) - shift), on = y > x + .01;
        r.classList.toggle('off', !on); r.setAttribute('x', (on ? x : p) / 24 * w + 1); r.setAttribute('width', Math.max(2, ((on ? y : q) - (on ? x : p)) / 24 * w - 2)); any ||= on;
        const cut = m.cal?.part[z.on]; if (!on && holiday(m, shown + (p + q) / 2 * 36e5) && !off.includes(a)) off.push(a); if (cut && on) { if (cut[1] < m.hours.at(-1)[1] - .1 && !short.includes(a)) short.push(a); if (cut[0] > m.hours[0][0] + .1 && !late.includes(a)) late.push(a); }
      }
      g.classList.toggle('off', !any);
    }
    const names = l => list(l.map(a => a.mkt.city)), on = words[d.getDay()] + ' ' + date(Math.round((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5));
    const say = [off.length && `Closed for a holiday: ${names(off)}.`, short.length && `Closing early: ${names(short)}.`, late.length && `Opening late: ${names(late)}.`].filter(Boolean);
    shutText.textContent = `${on}, in your time zone. ` + (say.join(' ') || 'No public holidays or half days.');
  }
  function paintHour() {
    paintDay();
    const v = hourNow(), t = V.time ?? Date.now(), d = new Date(t), open = D.markets.filter(a => isOpen(a.mkt, t));
    hourIn.value = sessIn.value = v; hourBox.pos?.(v); nowBtn.hidden = V.time == null; hourLab.textContent = words[d.getDay()].slice(0, 3) + ' ' + hh(v); hourIn.setAttribute('aria-valuetext', hourLab.textContent + ', ' + open.length + ' exchanges open');
    globe?.set({ time: V.time }); const w = sess.clientWidth; if (sessLine && w) sessLine.setAttribute('transform', `translate(${clamp(v / 24 * w, 1, w - 1)},0)`);
    const ids = new Set(open.map(a => a.id)); for (const g of sess.querySelectorAll('.ses')) g.classList.toggle('open', ids.has(g.dataset.id));
    const next = D.markets.map(a => [nextFlip(a.mkt, t), a]).filter(([q]) => q).sort((a, b) => a[0] - b[0])[0], when = V.time == null ? 'Right now' : `At ${hh(v)} on ${words[d.getDay()]}`;
    openText.textContent = open.length ? `${when}, ${open.length} of ${D.markets.length} exchanges ${open.length === 1 ? 'is' : 'are'} open: ${list(open.slice(0, 5).map(a => a.mkt.city))}${open.length > 5 ? ` and ${open.length - 5} more` : ''}.` : `${when}, every exchange here is closed. ${next[1].mkt.city} opens next, in ${span(next[0])}. Crypto trades on.`;
    if (V.sel) paintSide();
  }
  function paintSide() {
    const i = day(), p = V.period, a = V.sel && A(V.sel);
    if (a) {
      const t = V.time ?? Date.now(), o = isOpen(a.mkt, t), nx = nextFlip(a.mkt, t), peers = D.markets.filter(b => b !== a).map(b => [b, corr(a, b)]).sort((x, y) => y[1] - x[1]).slice(0, 5);
      fill(side, h('div.panel',
        h('div.panel-h', h('button.icon', { type: 'button', 'aria-label': 'Back to all markets', onclick() { V.sel = null; globe.set({ sel: null, spin: !calm.matches }); paintSide(); } }, icon('back')), h('h2', a.mkt.city), starBtn(a)),
        h('p.muted', a.name), h('div.big', price(a, at(a, i))), delta(a, move(a, p, i)), h('span.muted', ' ' + periodText(p, i)),
        spark(a.d.slice(0, i + 1), 236, 46, 'wide'),
        h('p', h('b', o ? 'Trading' : 'Closed' + forHoliday(a.mkt, t)), ` at ${zoned(a.mkt.tz, t).text} local time`, nx ? `. ${o ? 'Closes' : 'Opens'} in ${span(nx)}.` : '.'),
        h('h3', 'Moves most with'), h('ul.bars', peers.map(([b, c]) => h('li', h('button', { type: 'button', onclick: () => { V.sel = b.id; globe.set({ sel: b.id }); globe.fly(b); paintSide(); } }, h('span', b.mkt.city), h('i', { style: { '--w': clamp(c, 0, 1) * 100 + '%' } }), h('em', c.toFixed(2)))))),
        h('p.fine', 'Correlation of daily returns over the past year. 1 means in step.'),
        h('button.btn', { type: 'button', onclick: () => openAsset(a) }, 'Open the chart')));
      return;
    }
    const r = D.markets.map(b => [b, move(b, p, i)]).sort((x, y) => y[1] - x[1]), max = Math.max(Math.abs(r[0][1]), Math.abs(r.at(-1)[1])) || 1, row = ([b, v]) => h('li', h('button', { type: 'button', onclick() { V.sel = b.id; globe.set({ sel: b.id }); globe.fly(b); paintSide(); }, onpointerenter() { globe.set({ hot: b.id }); }, onpointerleave() { globe.set({ hot: null }); } }, h('span', b.mkt.city), h('i.' + dir(v), { style: { '--w': Math.abs(v) / max * 100 + '%' } }), h('em', chg(b, v, 1))));
    fill(side, h('div.panel', h('h2', 'Strongest'), h('ul.bars', r.slice(0, 5).map(row)), h('h2', 'Weakest'), h('ul.bars', r.slice(-5).reverse().map(row)), h('p.fine', 'Pick a market, or tap one on the globe, to see what it moves with.')));
  }
  const TILES = ['spx', 'ndx', 'btc-usd', 'eth-usd', 'gold', 'brent', 'us10y', 'fx-eur', 'vnq', 'vix'];
  function paint(full) {
    const i = day(), p = V.period, r = D.markets.map(a => [a, move(a, p, i)]).filter(([a]) => p !== '1d' || i >= last() || a.raw[i] != null), rose = r.filter(q => q[1] > 0).length, avg = r.reduce((q, x) => q + x[1], 0) / (r.length || 1), so = [...r].sort((x, y) => y[1] - x[1]);
    h1.textContent = `${rose} of ${r.length} markets rose`;
    const when = i >= last() ? (p === '1d' ? 'at the latest close' : PERIOD_TEXT[p]) : p === '1d' ? 'on ' + date(D.days[i], 'wy') : periodText(p, i) + ' to ' + date(D.days[i], 'y');
    fill(sub, `Weighted equally, world stocks ${avg >= 0 ? 'gained' : 'lost'} ${pct(Math.abs(avg)).replace('+', '')} ${when}. `, so.length > 1 && [h('b', so[0][0].mkt.city), ' led at ' + pct(so[0][1], 1) + '; ', h('b', so.at(-1)[0].mkt.city), ' was weakest at ' + pct(so.at(-1)[1], 1) + '.']);
    globe.set({ period: p, day: V.day }); dayIn.value = i; dayBox.pos?.(i); dayLab.textContent = i >= last() ? 'Latest, ' + date(D.days[i], 'wy') : date(D.days[i], 'wy'); dayIn.setAttribute('aria-valuetext', dayLab.textContent); per.set(p);
    if (!full && i % 3) return; paintSide();
    fill(strip, TILES.map(A).filter(Boolean).map(a => h('button.tile', { type: 'button', onclick: () => openAsset(a) }, h('span', a.cls === 'fx' || a.cls === 'rate' ? a.sym.replace('US10Y', 'US 10-year yield') : a.id === 'vnq' ? 'US real estate fund' : a.name), h('strong', price(a, at(a, i))), delta(a, move(a, p, i)), spark(a.d.slice(Math.max(0, i - 60), i + 1), 120, 30, 'fit'))));
    if (!full) return;
    const pool = D.list.filter(a => ['stock', 'crypto', 'property', 'commodity'].includes(a.cls)).map(a => [a, move(a, p, i)]).sort((x, y) => y[1] - x[1]), top = Math.max(pool[0][1], -pool.at(-1)[1]);
    const col = (t, rows) => h('div', h('h3', t), h('ul.bars.lg', rows.map(([a, v]) => h('li', h('button', { type: 'button', onclick: () => openAsset(a) }, h('span', a.name), h('i.' + dir(v), { style: { '--w': Math.abs(v) / top * 100 + '%' } }), h('em', pct(v, 1)))))));
    fill(movers, col((pool[0][1] > 0 ? 'Up most ' : 'Down least ') + (i >= last() ? PERIOD_TEXT[p] : when), pool.slice(0, 8)), col(pool.at(-1)[1] < 0 ? 'Down most' : 'Up least', pool.slice(-8).reverse()));
  }
  paint(true); paintHour();
  const clock = setInterval(() => { if (V.time == null) paintHour(); }, 30000); offs.push(() => clearInterval(clock), on('tick', () => { if (V.day == null && !playing) paint(true); }));
  return () => { cancelAnimationFrame(playing); globe.stop(); offs.forEach(f => f()); };
}
export { sun, lerp, css };

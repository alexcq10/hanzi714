// Loads the snapshot, keeps current prices, and answers "how much did X move over period P as of day i?"
import { date, ymd } from './util.js';

export const D = { list: [], by: new Map(), days: [], weeks: [], meta: {}, property: null, rates: null, live: new Map() };
const bus = new EventTarget();
export const on = (t, f) => { const g = e => f(e.detail); bus.addEventListener(t, g); return () => bus.removeEventListener(t, g); };
export const emit = (t, d) => bus.dispatchEvent(new CustomEvent(t, { detail: d }));

export const CLASSES = { index: 'Indices', stock: 'Stocks', crypto: 'Crypto', property: 'Real estate', commodity: 'Commodities', fx: 'Currencies', rate: 'Bonds', gauge: 'Gauges' };
export const PERIODS = [['1d', '1D'], ['1w', '1W'], ['1m', '1M'], ['ytd', 'YTD'], ['1y', '1Y']];
export const PERIOD_TEXT = { '1d': 'on the day', '1w': 'over a week', '1m': 'over a month', ytd: 'this year', '1y': 'over a year' };
// History starts a year back, so a replayed day cannot look back a full year.
export const periodText = (p, i = last()) => p === '1y' && i < last() ? 'since ' + date(D.days[0], 'y') : PERIOD_TEXT[p];

const get = async f => { const r = await fetch('data/' + f); if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); };
export async function load(step) {
  let n = 0; const names = ['meta.json', 'assets.json', 'property.json', 'rates.json', 'land.json'];
  const [meta, list, property, rates, land] = await Promise.all(names.map(f => get(f).then(v => (step(++n / names.length), v))));
  Object.assign(D, { meta, days: meta.days, weeks: meta.weeks, list, property, rates, land });
  for (const a of list) {
    a.raw = a.d; // null means that market did not trade that day
    let last = a.d.find(v => v != null); a.d = a.d.map(v => (last = v ?? last));
    last = a.w.find(v => v != null); a.w = a.w.map(v => (last = v ?? last));
    a.snap = { price: a.price, prev: a.prev };
    D.by.set(a.id, a);
  }
  D.markets = list.filter(a => a.mkt?.city);
}
export const A = id => D.by.get(id);
export const last = () => D.days.length - 1;

// Index of the comparison day for a period ending on day i.
export function back(p, i) {
  if (p === '1d') return i - 1;
  if (p === '1w') return i - 5;
  if (p === '1m') return i - 21;
  if (p === '1y') return 0;
  const y = ymd(D.days[i])[0]; let k = i; while (k > 0 && ymd(D.days[k])[0] === y) k--; return k;
}
const diff = (a, now, was) => a.cls === 'rate' ? now - was : now / was - 1;
export function move(a, p = '1d', i = last()) {
  if (i >= last()) return diff(a, a.price, p === '1d' ? a.prev : a.ref?.[p] ?? a.d[Math.max(0, back(p, last()))]);
  return diff(a, a.d[i], a.d[Math.max(0, back(p, i))]);
}
export const at = (a, i) => i >= last() ? a.price : a.d[i];
export const returns = a => { const r = []; for (let i = 1; i < a.d.length; i++) r.push(a.cls === 'rate' ? a.d[i] - a.d[i - 1] : Math.log(a.d[i] / a.d[i - 1])); return r; };
const cache = new Map();
const rets = a => { if (!cache.has(a.id)) cache.set(a.id, returns(a)); return cache.get(a.id); };
export const vol = a => { const r = rets(a), m = r.reduce((x, y) => x + y, 0) / r.length; return Math.sqrt(r.reduce((x, y) => x + (y - m) ** 2, 0) / (r.length - 1) * 252); };
export function corr(a, b) {
  const k = a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id;
  if (!cache.has(k)) {
    const x = rets(a), y = rets(b), n = x.length, mx = x.reduce((p, q) => p + q, 0) / n, my = y.reduce((p, q) => p + q, 0) / n;
    let sxy = 0, sx = 0, sy = 0; for (let i = 0; i < n; i++) { const u = x[i] - mx, v = y[i] - my; sxy += u * v; sx += u * u; sy += v * v; }
    cache.set(k, sxy / Math.sqrt(sx * sy || 1));
  }
  return cache.get(k);
}

/* full bars, loaded when a chart needs them */
const shards = new Map();
export async function bars(a) {
  if (!shards.has(a.shard)) shards.set(a.shard, get(`ohlc-${a.shard}.json`).catch(e => { shards.delete(a.shard); throw e; }));
  return (await shards.get(a.shard))[a.id];
}

/* currency: how many units of c one US dollar buys */
export function perUSD(c, i = last()) {
  if (c === 'USD') return 1;
  const f = A('fx-' + c.toLowerCase()); if (!f) return null;
  const v = at(f, i); return f.inv ? v : 1 / v;
}
export const CURRENCIES = () => ['USD', ...D.list.filter(a => a.cur).map(a => a.cur)];

export function setPrice(id, p, prev, src) {
  const a = A(id); if (!a || !isFinite(p) || p <= 0) return false;
  const was = a.price; a.price = p; if (prev) a.prev = prev;
  D.live.set(id, { at: Date.now(), src });
  return was !== p;
}

/* exchange clocks */
const fmts = new Map();
export function zoned(tz, t) {
  if (!fmts.has(tz)) fmts.set(tz, new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }));
  const o = {}; for (const p of fmts.get(tz).formatToParts(t)) o[p.type] = p.value;
  return { day: 'Sun Mon Tue Wed Thu Fri Sat'.split(' ').indexOf(o.weekday), h: +o.hour + o.minute / 60, text: o.hour.padStart(2, '0') + ':' + o.minute };
}
export function isOpen(m, t = Date.now()) { const z = zoned(m.tz, t); return m.days.includes(z.day) && m.hours.some(([a, b]) => z.h >= a && z.h < b); }
export function nextFlip(m, t = Date.now()) { const o = isOpen(m, t); for (let k = 1; k < 7 * 96; k++) if (isOpen(m, t + k * 9e5) !== o) { let q = t + (k - 1) * 9e5; while (isOpen(m, q) === o) q += 6e4; return q - t; } return null; }
export const span = ms => { const m = Math.round(ms / 6e4), d = Math.floor(m / 1440), H = Math.floor(m % 1440 / 60); return d ? `${d}d ${H}h` : H ? `${H}h ${m % 60}m` : `${m}m`; };

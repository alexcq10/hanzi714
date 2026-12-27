#!/usr/bin/env node
// Rebuilds daybook/data from public feeds:  node daybook/tools/refresh.mjs [folder to write] [folder with the last set]
// Prices: Yahoo Finance chart API. Crypto market caps: CoinGecko. No keys needed.
// Safe to run unattended: a market that fails, or comes back looking wrong, keeps what was saved last time, and
// if fewer than 80% load nothing is written at all.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { universe } from './universe.mjs';
import { assemble } from './assemble.mjs';
import { fileURLToPath } from 'node:url';

const home = fileURLToPath(new URL('../data', import.meta.url)), out = process.argv[2] || home, saved = process.argv[3] || home;
const wait = ms => new Promise(r => setTimeout(r, ms));
async function json(url, tries = 4) {
  for (let k = 0; ; k++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; market-data-refresh)' }, signal: AbortSignal.timeout(20000) });
      if (r.ok) return await r.json();
      if (r.status === 404 || k >= tries) throw new Error('HTTP ' + r.status);
    } catch (e) { if (k >= tries || /404/.test(e.message)) throw e; }
    await wait(1500 * 2 ** k);
  }
}
// Some feeds stamp a day at local midnight using today's clock offset, which reads as 23:00 the evening before across a daylight-saving change.
const day = (ts, off) => Math.floor((ts + off) / 86400) + ((ts + off) % 86400 === 82800 ? 1 : 0);

async function chart(sym, range, interval) {
  const u = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=${interval}&events=split&`, now = Math.floor(Date.now() / 1000);
  let r = (await json(u + 'range=' + range)).chart.result?.[0];
  // A few symbols answer a range with one point, yet have everything when asked by date.
  if (range.endsWith('y') && !(r?.timestamp?.length > 5)) r = (await json(`${u}period1=${now - parseInt(range) * 31557600}&period2=${now}`)).chart.result?.[0];
  if (!r?.timestamp) throw new Error('no data');
  return { m: r.meta, t: r.timestamp, q: r.indicators.quote[0], splits: Object.values(r.events?.splits || {}) };
}
function bars(r, unit) {
  const o = { t: [], o: [], h: [], l: [], c: [], v: [] }, cents = r.m.currency === 'USX' ? 100 : 1; // grains and coffee are quoted in US cents
  if (cents > 1) for (const k of ['open', 'high', 'low', 'close']) r.q[k] = r.q[k].map(v => v == null ? v : v / cents);
  r.t.forEach((ts, i) => {
    const c = r.q.close[i]; if (c == null) return;
    const t = unit === 'min' ? Math.floor(ts / 60) : day(ts, r.m.gmtoffset);
    const k = o.t.at(-1) === t ? o.t.length - 1 : o.t.length; // a live bar can repeat the last date
    o.t[k] = t; o.c[k] = c; o.o[k] = r.q.open[i] ?? c; o.h[k] = Math.max(r.q.high[i] ?? c, c); o.l[k] = Math.min(r.q.low[i] ?? c, c); o.v[k] = r.q.volume?.[i] ?? 0;
  });
  if (!o.v.some(v => v > 0)) delete o.v;
  return o;
}

// The day a futures feed moves to the next month's contract, its change mixes two contracts. Ask the current contract for its own last close.
const MONTHS = Object.fromEntries('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').map((m, i) => [m, 'FGHJKMNQUVXZ'[i]]));
async function ownClose(sym, m, today) {
  const names = Object.keys(MONTHS), now = new Date(), code = k => MONTHS[names[k % 12]] + String(now.getFullYear() + Math.floor(k / 12)).slice(2);
  const named = names.indexOf(/\b([A-Z][a-z]{2})[ -](?:20)?\d/.exec(m.shortName || '')?.[1]), from = now.getMonth();
  // When the feed does not name the month, the right contract is the one with the same latest price.
  for (const k of named >= 0 ? [named < from ? named + 12 : named] : [1, 2, 3].map(q => from + q)) {
    const r = await chart(`${sym.replace('=F', '')}${code(k)}.${m.exchangeName}`, '5d', '1d').catch(() => null); if (!r) continue;
    const b = bars(r); if (Math.abs(r.m.regularMarketPrice / m.regularMarketPrice - 1) < 1e-4) return b.t.at(-1) >= today ? b.c.at(-2) : b.c.at(-1);
  }
  return null;
}

// What was saved last time, in the same shape a fresh download has.
function previous() {
  if (!existsSync(join(saved, 'assets.json'))) return {};
  const read = f => JSON.parse(readFileSync(join(saved, f), 'utf8')), shards = {}, was = {};
  for (const a of read('assets.json')) {
    const o = (shards[a.shard] ??= read(`ohlc-${a.shard}.json`))[a.id]; if (!o?.d) continue;
    const copy = structuredClone(o); for (const x of Object.values(copy)) if (x.v) x.v = x.v.map(v => v * 1000);
    was[a.id] = { ...copy, price: a.price, prev: a.prev, at: a.at, cap: a.cap, capEst: a.capEst, ref: a.ref };
  }
  return was;
}
// Catches a broken answer from the feed. A real jump passes the next day, once it is in the feed's own history.
function wrong(r, was) {
  const { c, t } = r.d;
  if (!(r.price > 0) && r.price !== 0) return 'no price';
  if (c.length < 30 || c.some(v => !isFinite(v))) return 'gaps in the history';
  if (was && c.length < was.d.c.length * .6) return `history shrank from ${was.d.c.length} to ${c.length} days`;
  if (was && t.at(-1) < was.d.t.at(-1)) return 'older than what is saved';
  const jump = Math.abs(r.price) / Math.abs(r.prev || r.price); if (jump > 3 || jump < 1 / 3) return `price went from ${r.prev} to ${r.price} in a day`;
}

const raw = {}, failed = [], was = previous();
const queue = [...universe];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let a; (a = queue.shift());) {
    try {
      const d = await chart(a.y, '2y', '1d'), w = await chart(a.y, '10y', '1wk'), i = await chart(a.y, '5d', '15m').catch(() => null);
      const D = bars(d), I = i && bars(i, 'min');
      const split = w.splits.filter(s => s.date > 1767225600).reduce((p, s) => p * s.numerator / s.denominator, 1);
      const price = d.m.regularMarketPrice != null ? d.m.regularMarketPrice / (d.m.currency === 'USX' ? 100 : 1) : D.c.at(-1), today = day(d.m.regularMarketTime, d.m.gmtoffset);
      const own = a.cls === 'commodity' ? await ownClose(a.y, d.m, today) : null;
      raw[a.id] = { d: D, w: bars(w), i: I && { t: I.t, c: I.c }, price, prev: own ?? (D.t.at(-1) >= today ? D.c.at(-2) : D.c.at(-1)), at: d.m.regularMarketTime, split };
      const bad = wrong(raw[a.id], was[a.id]); if (bad) { delete raw[a.id]; throw new Error(bad); }
      process.stdout.write('.');
    } catch (e) { failed.push(`${a.y}: ${e.message}`); process.stdout.write('x'); }
    await wait(150);
  }
}));
try {
  const ids = universe.filter(a => a.cg);
  const list = await json('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=' + ids.map(a => a.cg).join(','));
  for (const c of list) { const a = ids.find(x => x.cg === c.id); if (raw[a.id] && c.market_cap > 0) raw[a.id].cap = c.market_cap; }
} catch (e) { failed.push('CoinGecko: ' + e.message); }
for (const a of universe) if (a.cg && raw[a.id] && !raw[a.id].cap && was[a.id]) raw[a.id].cap = was[a.id].cap * raw[a.id].price / was[a.id].price;

if (Object.keys(raw).length < universe.length * 0.8) { console.error('\nToo few series came back; data left as it was.\n' + failed.join('\n')); process.exit(1); }
// A market that failed keeps its last price for up to three weeks, then it goes.
const now = Math.floor(Date.now() / 864e5), held = universe.filter(a => !raw[a.id] && was[a.id]?.d.t.at(-1) > now - 21);
for (const a of held) raw[a.id] = was[a.id];
const recs = assemble(raw, universe, out, { source: 'Yahoo Finance, CoinGecko', made: Math.floor(Date.now() / 1000), held: held.map(a => a.name) });
console.log(`\n${recs.length} series written to ${out}`);
if (held.length) console.log('Kept from last time: ' + held.map(a => a.name).join(', '));
if (failed.length) console.log('Failed:\n' + failed.join('\n'));

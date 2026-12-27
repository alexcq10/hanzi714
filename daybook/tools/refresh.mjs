#!/usr/bin/env node
// Rebuilds daybook/data from public feeds:  node daybook/tools/refresh.mjs
// Prices: Yahoo Finance chart API. Crypto market caps: CoinGecko. No keys needed.
import { universe } from './universe.mjs';
import { assemble } from './assemble.mjs';
import { fileURLToPath } from 'node:url';

const out = process.argv[2] || fileURLToPath(new URL('../data', import.meta.url));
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
const day = (ts, off) => Math.floor((ts + off) / 86400);

async function chart(sym, range, interval) {
  const u = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=${range}&interval=${interval}&events=split`;
  const r = (await json(u)).chart.result?.[0];
  if (!r?.timestamp) throw new Error('no data');
  return { m: r.meta, t: r.timestamp, q: r.indicators.quote[0], splits: Object.values(r.events?.splits || {}) };
}
function bars(r, unit) {
  const o = { t: [], o: [], h: [], l: [], c: [], v: [] };
  r.t.forEach((ts, i) => {
    const c = r.q.close[i]; if (c == null) return;
    const t = unit === 'min' ? Math.floor(ts / 60) : day(ts, r.m.gmtoffset);
    const k = o.t.at(-1) === t ? o.t.length - 1 : o.t.length; // a live bar can repeat the last date
    o.t[k] = t; o.c[k] = c; o.o[k] = r.q.open[i] ?? c; o.h[k] = Math.max(r.q.high[i] ?? c, c); o.l[k] = Math.min(r.q.low[i] ?? c, c); o.v[k] = r.q.volume?.[i] ?? 0;
  });
  if (!o.v.some(v => v > 0)) delete o.v;
  return o;
}

const raw = {}, failed = [];
const queue = [...universe];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let a; (a = queue.shift());) {
    try {
      const d = await chart(a.y, '2y', '1d'), w = await chart(a.y, '10y', '1wk'), i = await chart(a.y, '5d', '15m').catch(() => null);
      const D = bars(d), I = i && bars(i, 'min');
      const split = w.splits.filter(s => s.date > 1767225600).reduce((p, s) => p * s.numerator / s.denominator, 1);
      const price = d.m.regularMarketPrice ?? D.c.at(-1), today = day(d.m.regularMarketTime, d.m.gmtoffset);
      raw[a.id] = { d: D, w: bars(w), i: I && { t: I.t, c: I.c }, price, prev: D.t.at(-1) >= today ? D.c.at(-2) : D.c.at(-1), at: d.m.regularMarketTime, split };
      process.stdout.write('.');
    } catch (e) { failed.push(`${a.y}: ${e.message}`); process.stdout.write('x'); }
    await wait(150);
  }
}));
try {
  const ids = universe.filter(a => a.cg);
  const list = await json('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=' + ids.map(a => a.cg).join(','));
  for (const c of list) { const a = ids.find(x => x.cg === c.id); if (raw[a.id]) raw[a.id].cap = c.market_cap; }
} catch (e) { failed.push('CoinGecko: ' + e.message); }

if (Object.keys(raw).length < universe.length * 0.8) { console.error('\nToo few series came back; data left as it was.\n' + failed.join('\n')); process.exit(1); }
const recs = assemble(raw, universe, out, { source: 'Yahoo Finance, CoinGecko', made: Math.floor(Date.now() / 1000) });
console.log(`\n${recs.length} series written to ${out}`);
if (failed.length) console.log('Failed:\n' + failed.join('\n'));

// Fresher prices where the page is allowed to ask for them. The claude.ai copy cannot reach other sites, so it stays on its snapshot.
import { A, D, emit, setPrice } from './data.js';
import { S } from './store.js';

export const live = { on: false, text: '' };
const j = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error(r.status); return r.json(); };
const coins = () => D.list.filter(a => a.cls === 'crypto');
let binance = true, fails = 0;

async function crypto() {
  const changed = new Set(), take = (a, p, prev, src) => { if (a && setPrice(a.id, +p, prev && +prev, src)) changed.add(a.id); };
  if (binance) {
    try {
      const l = await j('https://api.binance.com/api/v3/ticker/24hr?type=MINI&symbols=' + encodeURIComponent(JSON.stringify(coins().filter(a => a.bn && !D.noBn?.has(a.bn)).map(a => a.bn))));
      const by = new Map(l.map(q => [q.symbol, q])); for (const a of coins()) { const q = by.get(a.bn); if (q) take(a, q.lastPrice, q.openPrice, 'Binance'); } live.src = 'Binance'; return changed;
    } catch { binance = false; } // blocked in some countries; CoinGecko covers those
  }
  const l = await j('https://api.coingecko.com/api/v3/simple/price?vs_currencies=usd&include_24hr_change=true&ids=' + coins().map(a => a.cg).join(',')); for (const a of coins()) { const q = l[a.cg]; if (q?.usd) take(a, q.usd, q.usd_24h_change != null ? q.usd / (1 + q.usd_24h_change / 100) : null, 'CoinGecko'); } live.src = 'CoinGecko'; return changed;
}
async function euro() { // European Central Bank reference rates, once a working day
  const l = await j('https://api.frankfurter.dev/v1/' + new Date(Date.now() - 10 * 864e5).toISOString().slice(0, 10) + '..?base=USD'), [now, was] = Object.keys(l.rates).sort().reverse(), ch = new Set();
  if (!was || Date.parse(now) / 1000 + 86400 < D.meta.made) return ch; // the snapshot is newer
  for (const a of D.list) { const v = d => a.inv ? l.rates[d][a.cur] : 1 / l.rates[d][a.cur]; if (a.cur && l.rates[now][a.cur] && setPrice(a.id, v(now), v(was) || null, 'European Central Bank')) ch.add(a.id); }
  return ch;
}
// With a free Finnhub key, US-listed names refresh one at a time to stay inside its limit.
let turn = 0;
async function stock() {
  if (!S.prefs.key) return; const l = D.list.filter(a => a.cls === 'stock' || a.cls === 'property'), seen = l.find(a => location.hash === '#asset-' + a.id), a = seen && turn % 3 === 0 ? seen : l[turn % l.length]; turn++;
  const q = await j(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(a.sym)}&token=${encodeURIComponent(S.prefs.key)}`); if (q.c > 0 && setPrice(a.id, q.c, q.pc, 'Finnhub')) return new Set([a.id]);
}
export function start() {
  if (globalThis.claude?.use || location.protocol === 'file:') return;
  const run = (f, ms, onOk) => { const go = async () => { if (!document.hidden) try { const ch = await f(); onOk?.(); if (ch?.size) { emit('tick', ch); alerts(); } } catch { fails++; } setTimeout(go, typeof ms === 'function' ? ms() : ms); }; go(); };
  run(crypto, () => binance ? 5000 : 60000, () => { live.on = true; live.at = Date.now(); emit('live'); });
  run(euro, 36e5); run(stock, 1300);
}
export function alerts() { for (const q of S.alerts) { const a = A(q.asset); if (a && !q.hit && (q.dir === 'up' ? a.price >= q.at : a.price <= q.at)) emit('alert', { q, a }); } }

// Stands in for Yahoo and CoinGecko:  node --import ./feed.mjs refresh.mjs …   FEED says what goes wrong, as symbol=fault pairs.
const faults = Object.fromEntries((process.env.FEED || '').split(',').filter(Boolean).map(x => x.split('='))), today = Math.floor(Date.now() / 864e5), wd = d => (d + 4) % 7 % 6 !== 0;
const hash = s => [...s].reduce((q, c) => (q * 31 + c.charCodeAt(0)) >>> 0, 7), soon = setTimeout;
globalThis.setTimeout = (f, ms, ...a) => soon(f, 0, ...a);
globalThis.fetch = async u => {
  u = new URL(u); const J = (b, s = 200) => new Response(JSON.stringify(b), { status: s });
  if (faults.all === 'down') throw new Error('offline');
  if (u.hostname.includes('coingecko')) return faults.coins ? J({}, 429) : J(u.searchParams.get('ids').split(',').map(id => ({ id, market_cap: 5e9 })));
  const sym = decodeURIComponent(u.pathname.split('/').pop()), fault = faults[sym], iv = u.searchParams.get('interval'), base = 50 + hash(sym) % 200, old = +(process.env.FEED_AGE || 0);
  if (fault === '404') return J({}, 404); if (/[FGHJKMNQUVXZ]\d\d\.NYM$/.test(sym)) return J({}, 404);
  let days = []; for (let d = today - (iv === '1wk' ? 3650 : 730) - old; d <= today - old; d += iv === '1wk' ? 7 : 1) if (iv === '1wk' || wd(d)) days.push(d); if (fault === 'short') days = days.slice(-60); if (iv === '15m') days = days.slice(-80);
  const step = iv === '15m' ? 900 : 86400, t0 = iv === '15m' ? (today - old) * 86400 - 80 * 900 : 0, ts = days.map((d, i) => iv === '15m' ? t0 + i * step : d * 86400 + 50400), c = days.map(d => +(base * (1 + Math.sin(d / 9 + base) * .05)).toFixed(2)), last = c.at(-1);
  if (fault === 'hole') c[5] = null;
  return J({ chart: { result: [{ meta: { currency: 'USD', gmtoffset: 0, regularMarketTime: ts.at(-1), regularMarketPrice: fault === 'jump' ? last * 100 : fault === 'zero' ? null : last, exchangeName: 'NYM', shortName: '' }, timestamp: fault === 'none' ? undefined : ts, indicators: { quote: [{ open: c, high: c, low: c, close: c, volume: c.map(() => 1000) }] } }] } });
};

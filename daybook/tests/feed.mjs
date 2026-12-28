// Stands in for Yahoo, CoinGecko, the US Treasury, Freddie Mac and Zillow:  node --import ./feed.mjs refresh.mjs …
// FEED says what goes wrong, as symbol=fault pairs.
const faults = Object.fromEntries((process.env.FEED || '').split(',').filter(Boolean).map(x => x.split('=')));
if (faults.treasury === 'newyear') { const R = Date, t = R.UTC(new R().getUTCFullYear() + 1, 0, 3, 22); globalThis.Date = class extends R { constructor(...a) { a.length ? super(...a) : super(t); } static now() { return t; } }; }
const today = Math.floor(Date.now() / 864e5), wd = d => (d + 4) % 7 % 6 !== 0;
const hash = s => [...s].reduce((q, c) => (q * 31 + c.charCodeAt(0)) >>> 0, 7), soon = setTimeout;
globalThis.setTimeout = (f, ms, ...a) => soon(f, 0, ...a);
const T = (s, status = 200) => new Response(s, { status }), odd = f => f === 'down' ? T('', 503) : f === 'page' ? T('<html><p>Sorry, this page has moved</p></html>') : null, us = d => { const t = new Date(d * 864e5); return `${t.getUTCMonth() + 1}/${t.getUTCDate()}/${t.getUTCFullYear()}`; };
function treasury(u, fault) {
  const y = +u.pathname.split('/').at(-2), now = new Date().getUTCFullYear(), rows = [];
  if (odd(fault)) return odd(fault); if (fault === 'newyear' && y === now) return T('');
  for (let d = Date.UTC(y, 0, 1) / 864e5; d < Math.min(Date.UTC(y + 1, 0, 1) / 864e5, today - (fault === 'stale' ? 40 : 0)); d++) if (wd(d)) rows.unshift([us(d), ...[4, 4.1, 4.2, 4.4, 4.5, 4.6, 4.9].map((v, i) => i === 1 && y < now ? '' : (v + Math.sin(d / 40) / 4).toFixed(2))].join(','));
  return T(['Date,"1 Mo","1.5 Month","3 Mo","1 Yr","2 Yr","5 Yr","10 Yr","30 Yr"', ...rows.map(r => r + ',5.10')].join('\n'));
}
function freddie(u, fault) {
  if (odd(fault)) return odd(fault); const rows = []; for (let d = today - 2 - 7 * 2900; d <= today - 2; d += 7) rows.push(`${us(d)},${(d > today - 9 && fault === 'jump' ? 70 : 6 + Math.sin(d / 900)).toFixed(2)},,${(5 + Math.sin(d / 900)).toFixed(2)},,,,,`);
  return T('date,pmms30,pmms30p,pmms15,pmms15p,pmms51,pmms51p,pmms51m,pmms51spread\n' + rows.join('\n'));
}
function zillow(u, fault) {
  if (odd(fault)) return odd(fault); const rent = u.pathname.includes('zori'), t = new Date(), months = Array.from({ length: rent ? 120 : 320 }, (_, i) => new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - i, 0)).toISOString().slice(0, 10)).reverse(), n = months.length;
  const row = (id, name, type, base) => [id, id, `"${name}"`, type, type === 'msa' ? 'TX' : '', ...months.map((_, i) => type === 'msa' && id === 7 && i < 40 ? '' : (rent ? base / 200 : base) * (1 + i / n) * (fault === 'jump' && id === 3 && i === n - 1 ? 2 : 1))].join(',');
  return T([`RegionID,SizeRank,RegionName,RegionType,StateName,${months}`, row(0, 'United States', 'country', 180000), ...Array.from({ length: 110 }, (_, i) => row(i + 1, i ? `Town ${i}, TX` : 'New York, NY', 'msa', 150000 + i * 4000))].join('\n'));
}
globalThis.fetch = async u => {
  u = new URL(u); const J = (b, s = 200) => new Response(JSON.stringify(b), { status: s });
  if (faults.all === 'down') throw new Error('offline');
  if (u.hostname.includes('coingecko')) return faults.coins ? J({}, 429) : J(u.searchParams.get('ids').split(',').map(id => ({ id, market_cap: 5e9 })));
  const official = { 'home.treasury.gov': treasury, 'www.freddiemac.com': freddie, 'files.zillowstatic.com': zillow }[u.hostname]; if (official) return official(u, faults[u.hostname.split('.')[1]]);
  const sym = decodeURIComponent(u.pathname.split('/').pop()), fault = faults[sym], iv = u.searchParams.get('interval'), base = 50 + hash(sym) % 200, old = +(process.env.FEED_AGE || 0);
  if (fault === '404') return J({}, 404); if (/[FGHJKMNQUVXZ]\d\d\.NYM$/.test(sym)) return J({}, 404);
  let days = []; for (let d = today - (iv === '1wk' ? 3650 : 730) - old; d <= today - old; d += iv === '1wk' ? 7 : 1) if (iv === '1wk' || wd(d)) days.push(d); if (fault === 'short') days = days.slice(-60); if (iv === '15m') days = days.slice(-80);
  const step = iv === '15m' ? 900 : 86400, t0 = iv === '15m' ? (today - old) * 86400 - 80 * 900 : 0, ts = days.map((d, i) => iv === '15m' ? t0 + i * step : d * 86400 + 50400), c = days.map(d => +(base * (1 + Math.sin(d / 9 + base) * .05)).toFixed(2)), last = c.at(-1);
  if (fault === 'hole') c[5] = null;
  return J({ chart: { result: [{ meta: { currency: 'USD', gmtoffset: 0, regularMarketTime: ts.at(-1), regularMarketPrice: fault === 'jump' ? last * 100 : fault === 'zero' ? null : last, exchangeName: 'NYM', shortName: '' }, timestamp: fault === 'none' ? undefined : ts, indicators: { quote: [{ open: c, high: c, low: c, close: c, volume: c.map(() => 1000) }] } }] } });
};

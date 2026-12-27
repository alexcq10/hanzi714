import { suite } from './lib.mjs';
const ago = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
const H = { 'access-control-allow-origin': '*' }, js = b => ({ status: 200, headers: H, contentType: 'application/json', body: JSON.stringify(b) });
suite('live', async ({ p, cx, t, go, eq, has, txt }) => {
  let n = 0, cg = 0, fh = [], block = false;
  await cx.route(/api\.binance\.com/, r => { n++; if (block) return r.fulfill({ status: 451, headers: H, body: '{}' }); const s = JSON.parse(new URL(r.request().url()).searchParams.get('symbols')); return r.fulfill(js(s.map(x => ({ symbol: x, lastPrice: x === 'BTCUSDT' ? String(60000 + n) : '10', openPrice: x === 'BTCUSDT' ? '50000' : '8' })))); });
  await cx.route(/api\.coingecko\.com/, r => { cg++; return r.fulfill(js({ bitcoin: { usd: 44000, usd_24h_change: 10 } })); });
  await cx.route(/api\.frankfurter\.dev/, r => r.fulfill(js({ base: 'USD', rates: { [ago(1)]: { EUR: .625, JPY: 190 }, [ago(0)]: { EUR: .5, JPY: 200 } } })));
  await cx.route(/finnhub\.io/, r => { const s = new URL(r.request().url()).searchParams; fh.push(s.get('symbol') + s.get('token')); return r.fulfill(js({ c: 500, pc: 400 })); });
  await go('asset-btc-usd'); await p.waitForTimeout(400);
  await t('Binance price and 24h change', async () => { const q = await txt('.quote'); has(q, 'live from Binance'); has(q, '+20.0'); has(await txt('#fresh'), 'Crypto live'); return q.replace(/\n/g, ' '); });
  await t('keeps updating', async () => { const a = await txt('.quote strong'); await p.waitForTimeout(5400); if (a === await txt('.quote strong')) return false; });
  await t('euro from ECB', async () => { await go('asset-fx-eur'); const q = await txt('.quote'); has(q, '2.0000'); has(q, '+25.0'); return q.replace(/\n/g, ' '); });
  await t('Finnhub key', async () => { await p.click('#set'); await p.fill('#s-key', 'abc'); await p.press('#s-key', 'Tab'); await p.keyboard.press('Escape'); await go('asset-aapl'); await p.waitForTimeout(3200); has(fh.join(), 'AAPLabc'); const q = await txt('.quote'); has(q, 'Finnhub'); has(q, '+25.0'); return q.replace(/\n/g, ' '); });
  await t('falls back to CoinGecko', async () => { block = true; await go('asset-btc-usd'); await p.reload(); await p.waitForTimeout(900); const q = await txt('.quote'); has(q, 'CoinGecko'); has(q, '$44,000'); has(q, '+10.0'); return q.replace(/\n/g, ' '); });
}, { live: true });

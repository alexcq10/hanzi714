// With no connection, and beside the Hanzi app, whose own offline worker covers this folder too.
import { suite } from './lib.mjs';
suite('offline', async ({ p, cx, swap, site, base, t, go, eq, has, txt }) => {
  const mine = () => p.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/daybook/sw.js'), null, { timeout: 15000 });
  await t('takes over from the Hanzi worker', async () => { await p.goto(site + '?sw'); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 }); await go('world'); await mine(); });
  await t('new prices show on the next visit', async () => { swap.set('data/assets.json', x => { const l = JSON.parse(x); l.find(a => a.id === 'aapl').price = 1234.5; return JSON.stringify(l); }); await go('asset-aapl'); await p.reload(); await p.waitForSelector('.quote strong'); eq(await txt('.quote strong'), '$1,234.50'); await p.waitForSelector('.chartbox canvas'); });
  await t('one copy of each file', async () => { await p.evaluate(() => Promise.all([1, 2, 3].map(i => fetch('data/meta.json?x=' + i)))); const n = await p.evaluate(async () => (await (await caches.open('daybook-2')).keys()).map(r => r.url)); eq(n.filter(u => u.includes('meta.json')).length, 1); if (n.some(u => !u.includes('/daybook/'))) throw new Error('cached outside its folder'); return n.length + ' files'; });
  await cx.setOffline(true);
  await t('opens with no connection', async () => { for (const v of ['world', 'markets', 'property', 'money', 'portfolio']) { await p.goto('about:blank'); await go(v); const h = await txt('h1'); if (/did not/.test(h + await txt('#app'))) throw new Error(v + ': ' + h); } });
  await t('a chart seen before still draws', async () => { await go('asset-aapl'); await p.waitForSelector('.chartbox canvas'); });
  await t('a chart never seen says so', async () => { const id = await p.evaluate(async () => { const { D, A } = await import('./js/data.js'); return D.list.find(a => a.shard !== A('aapl').shard && a.cls === 'stock').id; }); await go('asset-' + id); await p.waitForSelector('.chartbox .load:has-text("did not load")'); });
  await cx.setOffline(false);
  await t('Hanzi keeps its own copy', async () => { const k = await p.evaluate(() => caches.keys()); if (!k.some(x => x.startsWith('hanzi714'))) throw new Error(k.join()); await p.goto(site); has(await p.title(), 'Hanzi'); return k.join(', '); });
}, { worker: true });

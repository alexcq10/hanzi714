import { suite } from './lib.mjs';
suite('saved', async ({ p, cx, t, go, soon, eq, has, txt }) => {
  await cx.addInitScript(() => {
    localStorage.removeItem('daybook-v1'); const read = () => JSON.parse(sessionStorage.fake || '{}'), fetches = globalThis.__out = []; const f0 = fetch; globalThis.fetch = (u, o) => { if (/^https/.test(u)) fetches.push(u); return f0(u, o); };
    const col = path => ({ async get() { if (!sessionStorage.opened) await new Promise(r => { globalThis.__answer = () => { sessionStorage.opened = 1; r(); }; }); const s = read(), docs = Object.entries(s).filter(([k]) => k.startsWith(path + '/')).map(([k, v]) => ({ id: k.split('/').pop(), data: () => v })); return { docs, empty: !docs.length, metadata: { fromCache: false } }; }, doc: id => ({ async set(v) { const s = read(); s[path + '/' + id] = JSON.parse(JSON.stringify(v)); sessionStorage.fake = JSON.stringify(s); } }), onSnapshot(f) { globalThis.__push = f; } });
    globalThis.claude = { hot: { snapshot(f) { globalThis.__snap = f; }, ready(f) { f({ period: '1m', cls: 'crypto' }); } }, use: async n => n === 'db' ? { collection: col } : n === 'user' ? { id: async () => 'u1' } : null };
  });
  await go('portfolio');
  await t('edits wait for saved data', async () => { has(await txt('.banner'), 'Loading'); eq(await p.locator('.hrow button').first().isDisabled(), true); });
  await p.evaluate(() => __answer());
  await t('example then add', async () => { await soon(async () => has(await txt('.banner'), 'private space')); await p.click('.row-b button:has-text("Asset")'); await p.keyboard.type('gold'); await p.keyboard.press('Enter'); await p.fill('#h-qty', '3'); await p.keyboard.press('Enter'); eq(await p.locator('.hold .hrow').count(), 1); await p.waitForTimeout(700); const s = await p.evaluate(() => sessionStorage.fake); has(s, 'data/users/u1/holdings'); return s.slice(0, 160); });
  await t('comes back after reload', async () => { await p.reload(); await p.waitForTimeout(1500); eq(await p.locator('.hold .hrow').count(), 1); has(await txt('.hold'), 'Gold'); });
  await t('another device saves', async () => { await p.evaluate(() => __push({ metadata: { fromCache: false }, docs: [{ id: 'holdings', data: () => ({ v: [{ id: 'z', kind: 'cash', name: 'Tin', ccy: 'USD', value: 5 }], example: false }) }] })); has(await txt('.hold'), 'Tin'); });
  await t('view restored after an update', async () => { eq(await p.evaluate(() => __snap().cls), 'crypto'); });
  await t('no outside requests, no key field', async () => { eq((await p.evaluate(() => __out)).length, 0); await p.click('#set'); eq(await p.locator('#s-key').count(), 0); has(await txt('#fresh'), 'Closes to'); });
});

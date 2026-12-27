import { suite } from './lib.mjs';
suite('markets', async ({ p, t, go, soon, eq, has, set, txt }) => {
  await go('markets');
  for (const c of ['watch', 'all', 'index', 'crypto', 'property', 'commodity', 'fx', 'rate', 'stock']) await t('class ' + c, async () => { await p.click(`.chips [data-v=${c}]`); await p.waitForSelector('.cell'); const n = await p.locator('.cell').count(), over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (!n || over > 0) throw new Error(`cells ${n} over ${over}`); return n + ' ' + (await txt('.lede2')).slice(0, 110); });
  await t('period on map', async () => { const a = await p.locator('.cell').first().getAttribute('aria-label'); await p.click('.seg button:has-text("1M")'); await p.waitForTimeout(80); if (a === await p.locator('.cell').first().getAttribute('aria-label')) return false; });
  await t('hover tip', async () => { await p.locator('.cell').first().hover(); return (await txt('#tip')).replace(/\n/g, ' | '); });
  await t('filter', async () => { await p.fill('#m-find', 'semi'); await p.waitForTimeout(250); const n = await p.locator('.cell').count(); await p.fill('#m-find', 'zzz'); await p.waitForTimeout(250); has(await txt('.empty'), 'matches'); await p.fill('#m-find', ''); await p.waitForTimeout(250); return n + ' for semi'; });
  await t('table sort', async () => { await p.click('.seg button:has-text("Table")'); const v = () => p.locator('td.c-name a').allInnerTexts(); await p.click('th.c-name button'); const a = await v(); const s = [...a].sort((x, y) => x.toLowerCase() < y.toLowerCase() ? -1 : 1); eq(a.join(), s.join()); await p.click('th.c-name button'); eq((await v()).join(), s.reverse().join()); await p.click('th.c-vol button'); eq(await p.getAttribute('th.c-vol', 'aria-sort'), 'descending'); return a.length + ' rows'; });
  await t('star in table', async () => { const s = p.locator('td .star').first(), a = await s.getAttribute('aria-pressed'); await s.click(); if (a === await s.getAttribute('aria-pressed') || p.url().includes('asset')) return false; });
  await t('row opens', async () => { await p.locator('tbody tr').nth(2).click(); await p.waitForTimeout(200); has(p.url(), 'asset'); await p.goBack(); await p.waitForTimeout(300); eq(await p.locator('table.grid').count(), 1); });
  await t('risk view', async () => {
    await p.click('.seg button:has-text("Risk")'); await p.waitForSelector('.riskbox canvas'); const b = await p.locator('.riskbox canvas').boundingBox();
    const hit = await soon(async () => { for (let y = .1; y < .9; y += .06) for (let x = .1; x < .95; x += .04) { await p.mouse.move(b.x + b.width * x, b.y + b.height * y); if (await p.locator('#tip').evaluate(e => !e.hidden && e.textContent.length > 3)) return await txt('#tip'); } return false; });
    await p.mouse.down(); await p.mouse.up(); await soon(() => has(p.url(), 'asset')); return hit.replace(/\n/g, ' | ');
  });
  await t('risk for rates explains', async () => { await go('markets'); await p.click('.chips [data-v=rate]'); has(await txt('.empty'), 'Yields'); });
  await t('settings: tones, reload keeps', async () => { await p.click('#set'); for (const v of ['rose', 'green', 'teal', 'rose']) { await p.click(`label:has(#t-${v})`); eq(await p.evaluate(() => document.documentElement.dataset.tone), v); } await p.click('dialog.set [aria-label=Close]'); await p.reload(); await p.waitForSelector('#app > *'); eq(await p.evaluate(() => document.documentElement.dataset.tone), 'rose'); });
});

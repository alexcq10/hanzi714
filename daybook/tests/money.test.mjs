import { suite } from './lib.mjs';
suite('money', async ({ p, t, go, eq, has, set, txt }) => {
  await go('money');
  await t('curve compare', async () => { const a = await txt('.lede2'); await set('#y-day', 20); if (a === await txt('.lede2')) return false; return await txt('.lede2'); });
  await t('converter', async () => { await p.fill('#fx-a', '250'); const a = await txt('.conv strong'); await p.selectOption('#fx-t', 'JPY'); const b = await txt('.conv strong'); await p.click('[aria-label="Swap currencies"]'); const c = await txt('.conv strong'); return [a, b, c].join(' / '); });
  await t('converter blank', async () => { await p.fill('#fx-a', ''); has(await txt('.conv strong'), '0.00'); });
  await t('matrix period', async () => { const a = await txt('.fxm'); await p.click('.tools .seg button:has-text("1Y")'); if (a === await txt('.fxm')) return false; });
  await t('matrix hover', async () => { await p.locator('.fxm td:not(.self)').nth(8).hover(); return (await txt('#tip')).replace(/\n/g, ' | '); });
  await t('pair opens comparison', async () => { await p.locator('.cor td button').nth(12).click(); await p.waitForTimeout(400); eq(await p.locator('.legend > span').count(), 2); return p.url().split('#')[1]; });
  await go('property');
  await t('skyline orders', async () => { const n = () => p.locator('.sky .tn').allTextContents(); const a = (await n()).join(); await p.click('.seg button:has-text("rent yield")'); const b = (await n()).join(); await p.click('.seg button:has-text("change")'); const c = (await n()).join(); if (a === b || b === c) return false; return b; });
  await t('pick a tower', async () => { await p.locator('.tower').nth(3).click(); await p.waitForTimeout(100); const n = await txt('.metro h2'); eq(await p.locator('.tower.sel .tn').textContent(), n); return n + ' ' + await txt('#verdict'); });
  await t('keyboard tower', async () => { await p.locator('.tower').nth(0).focus(); await p.keyboard.press('Enter'); eq(await p.locator('.tower.sel .tn').textContent(), await p.locator('.tower .tn').first().textContent()); });
  await t('calculator', async () => { await set('#k-rate', 3); await set('#k-grow', 5); await set('#k-inv', 4); const v = await txt('#verdict'); has(v, 'pulls ahead'); await p.locator('.calc').scrollIntoViewIfNeeded(); return v; });
  await t('extremes', async () => { await set('#k-down', 60); await set('#k-rate', 2); await set('#k-rent', 8000); await set('#k-price', 80000); await set('#k-cost', 0); const v = await txt('#verdict'); if (/NaN|Infinity/.test(v + await txt('.calc'))) return false; return v; });
  await t('calc kept on return', async () => { await go('world'); await go('property'); eq(await p.inputValue('#k-price'), '80000'); });
});

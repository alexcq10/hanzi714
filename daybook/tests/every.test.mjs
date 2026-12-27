// Every page at three widths, and every market's chart. The daily refresh runs this on new prices before saving them.
import { suite } from './lib.mjs';
const views = ['world', 'markets', 'property', 'money', 'portfolio', 'asset-spx'];
for (const [name, w, h, touch] of [['pages-phone', 390, 844, true], ['pages-tablet', 820, 1180, true], ['pages-desktop', 1440, 900, false]]) suite(name, async ({ p, t, go, txt }) => {
  for (const v of views) await t(v, async () => { await go(v); await p.waitForTimeout(300); const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), s = await txt('#app'); if (over > 0) throw new Error(`${over}px wider than the screen`); const m = /.{0,30}(NaN|undefined|Infinity|did not load|null%).{0,20}/.exec(s); if (m) throw new Error('shows ' + m[0]); return await txt('h1'); });
}, { w, h, touch });
suite('every-chart', async ({ p, t, go }) => {
  await go('markets'); const ids = await p.evaluate(async () => (await import('./js/data.js')).D.list.map(a => a.id));
  await t(`${ids.length} markets`, async () => {
    const bad = []; for (const id of ids) { await p.evaluate(id => { location.hash = 'asset-' + id.replace(/[^a-z0-9-]/g, '-'); }, id); try { await p.waitForFunction(id => { const e = document.querySelector('.chartbox canvas'), q = document.querySelector('#app').innerText; return e?.width > 100 && /\d/.test(document.querySelector('.quote strong')?.textContent) && document.querySelector('.readout')?.innerText.trim() && !/NaN|undefined|n\/a%/.test(q); }, id, { timeout: 4000 }); } catch { bad.push(id); } }
    if (ids.length < 120) throw new Error('only ' + ids.length); if (bad.length) throw new Error('did not draw: ' + bad.join(', '));
  });
});

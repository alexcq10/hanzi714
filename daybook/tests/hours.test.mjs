// Holidays and half days, on a made-up calendar with the clock set to 10:30 on Monday 28 December 2026 in London.
import { suite } from './lib.mjs';
suite('hours', async ({ p, cx, swap, t, go, eq, has, txt, set }) => {
  const day = (shut, part = {}) => ({ until: '2027-12-31', shut, part });
  swap.set('data/hours.json', x => { const h = Object.fromEntries(Object.keys(JSON.parse(x)).map(k => [k, day({})])); h.ftse = day({ '2026-12-28': 'Boxing Day' }); h.asx = day({ '2026-12-28': '', '2026-12-29': '' }); h.cac = day({}, { '2026-12-28': [9, 10] }); return JSON.stringify(h); });
  await cx.clock.setFixedTime('2026-12-28T10:30:00Z'); await go('world');
  const last = 'section.band:last-of-type ', bar = id => p.locator(`.ses[data-id=${id}]`), pick = async c => { await p.keyboard.press('/'); await p.keyboard.type(c); await p.keyboard.press('Escape'); await p.evaluate(async id => { (await import('./js/state.js')).V.sel = id; }, c); await go('markets'); await go('world'); };
  await t('lists who is shut and who closes early', async () => { const s = await txt(last + 'p.fine'); has(s, 'Monday 28 Dec'); has(s, 'Closed for a holiday: '); has(s, 'London'); has(s, 'Sydney'); has(s, 'Closing early: Paris'); return s; });
  await t('bars fade and shrink', async () => { eq(await bar('ftse').evaluate(e => e.classList.contains('off')), true); eq(await bar('ftse').evaluate(e => e.classList.contains('open')), false); eq(await bar('dax').evaluate(e => e.classList.contains('open')), true); eq(await bar('cac').evaluate(e => e.classList.contains('open')), false); const w = id => bar(id).locator('rect').first().evaluate(e => +e.getAttribute('width')); if (await w('cac') > await w('dax') / 4) return false; });
  await t('city panel names the holiday', async () => { await pick('ftse'); const s = await txt('.side .panel'); has(s, 'Closed for Boxing Day at 10:30'); has(s, 'Opens in 21h 30m'); });
  await t('unnamed holiday, two days long', async () => { await pick('asx'); const s = await txt('.side .panel'); has(s, 'Closed for a public holiday'); has(s, 'Opens in 1d 12h'); });
  await t('open exchange is unchanged', async () => { await pick('dax'); const s = await txt('.side .panel'); has(s, 'Trading at 11:30'); has(s, 'Closes in 6h 0m'); });
  await t('clock slider keeps the day', async () => { await set('#w-hour2', 8.5); has(await txt(last + 'p.lede2'), 'At 08:30 on Monday'); has(await txt(last + 'p.fine'), 'London'); });
}, { tz: 'Europe/London' });

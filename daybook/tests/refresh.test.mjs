// The daily refresh against a made-up feed that misbehaves.
import { execFile } from 'node:child_process'; import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url';
import { suite } from './lib.mjs';
const at = f => fileURLToPath(new URL(f, import.meta.url)), tmp = mkdtempSync(join(tmpdir(), 'daybook-')); process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
const refresh = (out, saved, FEED = '', age = 0) => new Promise(f => execFile(process.execPath, ['--import', at('feed.mjs'), at('../tools/refresh.mjs'), join(tmp, out), join(tmp, saved)], { env: { ...process.env, FEED, FEED_AGE: String(age) } }, (e, so, se) => f({ code: e?.code ?? 0, text: so + se })));
const read = (d, f) => JSON.parse(readFileSync(join(tmp, d, f), 'utf8')), one = (d, id) => read(d, 'assets.json').find(a => a.id === id);
suite('refresh', async ({ t, eq }) => {
  await t('first run, nothing saved yet', async () => { const r = await refresh('a', 'none'); eq(r.code, 0); eq(read('a', 'meta.json').missing.length, 0); eq(read('a', 'meta.json').held.length, 0); return `${read('a', 'assets.json').length} markets`; });
  await t('feed down: fails, writes nothing', async () => { const r = await refresh('b', 'a', 'all=down'); eq(r.code, 1); eq(existsSync(join(tmp, 'b')), false); });
  await t('broken answers keep the last price', async () => {
    const r = await refresh('c', 'a', 'AAPL=404,^FTSE=jump,MSFT=short,NVDA=none,coins=busy'); eq(r.code, 0); eq(read('c', 'meta.json').held.length, 4); eq(read('c', 'assets.json').length, read('a', 'assets.json').length);
    for (const id of ['aapl', 'ftse', 'msft', 'nvda']) { eq(JSON.stringify(one('c', id)), JSON.stringify(one('a', id))); const s = `ohlc-${one('c', id).shard}.json`; eq(JSON.stringify(read('c', s)[id]), JSON.stringify(read('a', s)[id])); }
    eq(one('c', 'btc-usd').cap > 0, true); return r.text.split('\n').filter(l => /Kept|jump|went|shrank/.test(l)).join(' / ');
  });
  await t('small gaps are fine', async () => { const r = await refresh('d', 'a', 'TSLA=hole'); eq(r.code, 0); eq(read('d', 'meta.json').held.length, 0); });
  await t('a held price expires', async () => { await refresh('e', 'none', '', 30); const r = await refresh('f', 'e', 'AAPL=404'); eq(r.code, 0); eq(one('f', 'aapl'), undefined); eq(read('f', 'meta.json').missing.join(), 'Apple'); });
  await t('an older answer is not taken', async () => { const r = await refresh('g', 'a', '', 4); eq(r.code, 1); });
}, { plain: true });

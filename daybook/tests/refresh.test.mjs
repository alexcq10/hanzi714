// The daily refresh against a made-up feed that misbehaves.
import { execFile } from 'node:child_process'; import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url';
import { suite } from './lib.mjs';
const at = f => fileURLToPath(new URL(f, import.meta.url)), tmp = mkdtempSync(join(tmpdir(), 'daybook-')); process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
const tool = file => (out, saved, FEED = '', age = 0) => new Promise(f => execFile(process.execPath, ['--import', at('feed.mjs'), at('../tools/' + file), join(tmp, out), join(tmp, saved)], { env: { ...process.env, FEED, FEED_AGE: String(age) } }, (e, so, se) => f({ code: e?.code ?? 0, text: so + se })));
const refresh = tool('refresh.mjs'), official = tool('official.mjs'), save = (from, to) => new Promise(f => execFile(process.execPath, [at('../tools/save.mjs'), join(tmp, from), join(tmp, to)], (e, so, se) => f({ code: e?.code ?? 0, text: so + se })));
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
suite('official', async ({ t, eq }) => {
  const copy = (a, b) => cpSync(a, join(tmp, b), { recursive: true }), same = (a, b, f, k) => eq(JSON.stringify(k ? read(a, f)[k] : read(a, f)), JSON.stringify(k ? read(b, f)[k] : read(b, f)));
  copy(at('../data'), 'real'); { const p = read('real', 'property.json'); delete p.zillow.end; delete p.mortgage.t; p.zillow.metros = []; p.zillow.us.value = 360000; writeFileSync(join(tmp, 'real', 'property.json'), JSON.stringify(p)); rmSync(join(tmp, 'real', 'curve.json'), { force: true }); }
  await t('all three', async () => { const r = await official('o', 'real'); eq(r.code, 0); eq(/did not/.test(r.text), false); const p = read('o', 'property.json'), c = read('o', 'curve.json'); eq(p.zillow.metros.length, 100); eq(p.zillow.metros[0].name, 'New York'); eq(p.mortgage.hist.length > 600, true); eq(c.y.length, c.yr.length); eq(c.y.every(v => v.length === c.days.length), true); eq(c.y[1][0], null); eq(JSON.stringify(p.prime), JSON.stringify(read('real', 'property.json').prime)); return r.text.trim().replace(/\n/g, ' | '); });
  await t('nothing answers: nothing changes', async () => { const r = await official('p', 'o', 'all=down'); eq(r.code, 0); eq(existsSync(join(tmp, 'p')), false); eq(r.text.match(/did not refresh/g).length, 3); });
  await t('one bad source leaves the others', async () => {
    for (const [fault, kept] of [['zillowstatic=page', 'zillow'], ['zillowstatic=jump', 'zillow'], ['freddiemac=jump', 'mortgage'], ['freddiemac=down', 'mortgage']]) { const d = 'q-' + fault, r = await official(d, 'o', fault); eq(r.text.match(/did not refresh/g).length, 1); same(d, 'o', 'property.json', kept); eq(existsSync(join(tmp, d, 'curve.json')), true); }
    for (const fault of ['treasury=stale', 'treasury=page']) { const d = 'q-' + fault, r = await official(d, 'o', fault); eq(existsSync(join(tmp, d, 'curve.json')), false); eq(/Treasury yields did not/.test(r.text), true); }
  });
  await t('first days of January', async () => { const r = await official('n', 'real', 'treasury=newyear'), c = read('n', 'curve.json'), y = new Date().getUTCFullYear(); eq(r.code, 0); eq(r.text.includes(`Treasury yields: to 31 December ${y}`), true); eq(new Date(c.days[0] * 864e5).getUTCFullYear(), y - 1); return r.text.match(/Treasury.*/)[0]; });
}, { plain: true });
suite('save', async ({ t, eq }) => {
  const put = (d, f, x) => writeFileSync(join(tmp, d, f), x), fresh = async () => { rmSync(join(tmp, 's'), { recursive: true, force: true }); cpSync(join(tmp, 's0'), join(tmp, 's'), { recursive: true }); };
  await refresh('was', 'none', '', 1); await refresh('s0', 'was'); const m = read('s0', 'meta.json'); m.made += 60; put('s0', 'meta.json', JSON.stringify(m));
  const refuse = (name, why, spoil) => t('refuses ' + name, async () => { await fresh(); await spoil(); const r = await save('s', 'was'); eq(r.code, 1); eq(r.text.includes(why), true); });
  await refuse('a stray file', 'unexpected', () => put('s', 'evil.js', 'x')); await refuse('broken JSON', 'curve.json', () => put('s', 'curve.json', '{')); await refuse('a missing part', 'missing', () => rmSync(join(tmp, 's', 'ohlc-3.json')));
  await refuse('older prices', 'older', () => put('s', 'meta.json', JSON.stringify({ ...m, made: 1 }))); await refuse('too few markets', 'too few', () => put('s', 'assets.json', JSON.stringify(read('s0', 'assets.json').slice(0, 20))));
  await t('takes a good set, once', async () => { await fresh(); eq((await save('s', 'was')).code, 0); eq(read('was', 'meta.json').made, m.made); eq((await save('s', 'was')).code, 1); });
}, { plain: true });

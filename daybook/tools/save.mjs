#!/usr/bin/env node
// Checks a freshly gathered set and copies it into daybook/data:  node daybook/tools/save.mjs <folder>
// Only the files named here, only well-formed JSON, and only if the prices are newer than what is saved.
import { copyFileSync, existsSync, readFileSync, readdirSync, statSync } from 'node:fs'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url';
const from = process.argv[2], to = process.argv[3] || fileURLToPath(new URL('../data', import.meta.url)), stop = m => { console.error('Not saved: ' + m); process.exit(1); };
const must = ['assets.json', 'meta.json', ...Array.from({ length: 10 }, (_, i) => `ohlc-${i}.json`)], may = ['hours.json', 'property.json', 'rates.json', 'curve.json'];
const files = readdirSync(from), read = (d, f) => { try { return JSON.parse(readFileSync(join(d, f), 'utf8')); } catch (e) { stop(`${f}: ${e.message}`); } };
for (const f of must) if (!files.includes(f)) stop(f + ' is missing'); for (const f of files) { if (!must.includes(f) && !may.includes(f)) stop('unexpected file ' + f); if (statSync(join(from, f)).size > 4e6) stop(f + ' is too large'); }
const D = Object.fromEntries(files.map(f => [f, read(from, f)])), A = D['assets.json'], M = D['meta.json'];
if (!Array.isArray(A) || A.length < 100) stop('too few markets');
if (!(M.made > 0) || M.days.length < 200) stop('meta.json is incomplete');
for (const a of A) { if (typeof a.price !== 'number' || typeof a.prev !== 'number' || a.d?.length !== M.days.length) stop(a.id + ' is incomplete'); if (!D[`ohlc-${a.shard}.json`][a.id]?.d?.c?.length) stop(a.id + ' has no history'); }
if (existsSync(join(to, 'meta.json'))) { const old = read(to, 'meta.json'); if (M.made <= old.made || M.days.at(-1) < old.days.at(-1)) stop('older than what is saved'); }
for (const f of files) copyFileSync(join(from, f), join(to, f)); console.log(`Saved ${files.length} files, ${A.length} markets, closes to ${new Date(M.days.at(-1) * 864e5).toISOString().slice(0, 10)}`);

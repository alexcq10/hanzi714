// node daybook/tests/run.mjs [-v] [suite ...]     Needs Playwright, with a browser it can start.
import { readdirSync } from 'node:fs'; import { availableParallelism } from 'node:os'; import { run, suites } from './lib.mjs';
for (const f of readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.test.mjs')).sort()) await import('./' + f);
const args = process.argv.slice(2), want = args.filter(a => a !== '-v'), queue = suites.filter(s => !want.length || want.includes(s.name)); let bad = queue.length ? 0 : 1;
if (bad) console.log('No such suite. There are: ' + suites.map(s => s.name).join(', '));
await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, async () => { for (let s; (s = queue.shift());) { const n = await run(s, args.includes('-v')); bad += n; } }));
console.log(bad ? `\n${bad} failed` : '\nAll passed'); process.exit(bad ? 1 : 0);

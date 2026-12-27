// A tiny test bench: each suite gets its own browser and its own server, laid out like the live site (/hanzi714/daybook/).
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = fileURLToPath(new URL('../../', import.meta.url)), DATA = process.env.DAYBOOK_DATA; // test a new set of data before it is saved
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png', webmanifest: 'application/manifest+json' };
export const suites = []; export const suite = (name, fn, o = {}) => suites.push({ name, fn, o });

async function serve() {
  const swap = new Map(); // path under daybook/ → function that changes the file on its way out
  swap.set('data/meta.json', t => { const m = JSON.parse(t); m.made = Math.floor(Date.now() / 1000) - 3600; return JSON.stringify(m); });
  const s = createServer(async (q, r) => {
    let f = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^\/hanzi714\//, ''); if (f.endsWith('/') || !f) f += 'index.html';
    try {
      const inside = f.startsWith('daybook/') ? f.slice(8) : null, from = DATA && inside?.startsWith('data/') ? join(DATA, inside.slice(5)) : null;
      let b = await readFile(from ?? join(ROOT, f)).catch(e => from ? readFile(join(ROOT, f)) : Promise.reject(e)); const g = swap.get(inside); if (g) b = await g(b.toString());
      r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'max-age=0', ...(s.headers || {}) }); r.end(b);
    } catch { r.writeHead(404); r.end(); }
  });
  await new Promise(f => s.listen(0, '127.0.0.1', f)); return { s, swap, site: `http://localhost:${s.address().port}/hanzi714/` };
}

// A suite with no browser.
async function plain(name, fn, chatty) {
  let ok = 0, bad = 0; const out = [], t = async (n, f) => { try { const r = await f(); ok++; if (chatty && r) out.push(`    ${n}: ${r}`); } catch (e) { bad++; out.push(`  FAIL ${n}: ${e.message.slice(0, 400)}`); } };
  await fn({ t, eq: (a, c) => { if (a !== c) throw new Error(`got ${JSON.stringify(a)}, want ${JSON.stringify(c)}`); } }); console.log([`${bad ? 'FAILED' : 'ok    '} ${name}: ${ok} passed${bad ? `, ${bad} failed` : ''}`, ...out].join('\n')); return bad;
}

export async function run({ name, fn, o }, chatty) {
  const began = Date.now(); if (o.plain) return plain(name, fn, chatty);
  const web = await serve(), base = web.site + 'daybook/', out = [], errs = []; let ok = 0, bad = 0;
  const b = await chromium.launch({ channel: process.env.BROWSER_CHANNEL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const cx = await b.newContext({ viewport: { width: o.w || 1440, height: o.h || 900 }, permissions: ['clipboard-read', 'clipboard-write'], hasTouch: !!o.touch, isMobile: !!o.touch, serviceWorkers: o.worker ? 'allow' : 'block', timezoneId: o.tz, locale: 'en-US' });
  if (!o.live) await cx.route(u => !['localhost', ''].includes(u.hostname), r => r.abort());
  const p = await cx.newPage(); p.setDefaultTimeout(process.env.CI ? 20000 : 8000);
  if (process.env.CI) { const w = p.waitForTimeout.bind(p); p.waitForTimeout = ms => w(ms * 3); } // shared machines are slower
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); }); p.on('pageerror', e => errs.push(e.stack.slice(0, 400)));
  const t = async (n, f) => { try { const r = await f(); if (r === false) throw new Error('nothing changed'); ok++; if (chatty && typeof r === 'string') out.push(`    ${n}: ${r.replace(/\n/g, ' ')}`); } catch (e) { bad++; out.push(`  FAIL ${n}: ${String(e.message).slice(0, 400)}`); if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, `${name}-${bad}.png`) }).catch(() => {}); } };
  // Tries again for a few seconds, so a slow machine is not mistaken for a broken page.
  const soon = async f => { const t0 = Date.now(); for (let k = 0; ; k++) try { const r = await f(); if (r === false) throw new Error('nothing changed'); return r; } catch (e) { if (k > 12 || Date.now() - t0 > 12000) throw e; await p.waitForTimeout(200); } };
  const go = async h => { await p.goto(base + '#' + h); await p.waitForSelector('#app > *'); await p.waitForTimeout(350); };
  const eq = (a, c) => { if (a !== c) throw new Error(`got ${JSON.stringify(a)}, want ${JSON.stringify(c)}`); }, has = (a, c) => { if (!String(a).includes(c)) throw new Error(`${JSON.stringify(a)} lacks ${JSON.stringify(c)}`); };
  const set = (sel, v) => p.$eval(sel, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, String(v));
  try { await fn({ p, t, go, soon, eq, has, set, cx, base, ...web, txt: s => p.locator(s).first().innerText() }); } catch (e) { bad++; out.push(`  CRASH ${e.message.slice(0, 400)}`); }
  if (errs.length) { bad++; out.push('  FAIL browser errors:\n    ' + [...new Set(errs)].slice(0, 6).join('\n    ')); }
  await b.close(); web.s.close(); web.s.closeAllConnections?.(); console.log([`${bad ? 'FAILED' : 'ok    '} ${name}: ${ok} passed${bad ? `, ${bad} failed` : ''} (${Math.round((Date.now() - began) / 1000)}s)`, ...out].join('\n')); return bad;
}

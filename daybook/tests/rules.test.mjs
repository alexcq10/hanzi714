// The page inside a strict host such as claude.ai: no outside requests and no browser storage.
import { suite } from './lib.mjs';
suite('rules', async ({ p, cx, s, t, go, txt }) => {
  s.headers = { 'content-security-policy': "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; manifest-src 'self'; sandbox allow-scripts allow-same-origin allow-forms allow-popups" };
  await cx.addInitScript(() => { globalThis.claude = { use: async () => null }; Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('blocked'); } }); });
  for (const v of ['world', 'markets', 'asset-tsla', 'property', 'money', 'portfolio']) await t(v, async () => { await go(v); await p.waitForTimeout(500); const h = await txt('h1'); if (/did not load/.test(await txt('#app'))) return false; return h; });
});

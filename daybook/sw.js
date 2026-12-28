/* Daybook offline copy. Asks the network first, so refreshed prices show at once, and falls back to the last copy seen.
   Hanzi 714 lives on the same site with its own worker and cache; this one never touches either. */
const V = 'daybook-2', HERE = new URL('./', self.location).href;
const CORE = ['./', 'css/daybook.css', 'fonts/inter-latin.woff2', 'fonts/inter-tight-latin.woff2', 'icon.svg', 'manifest.webmanifest',
  ...['chart', 'data', 'globe', 'live', 'main', 'palette', 'state', 'store', 'util', 'views/asset', 'views/markets', 'views/money', 'views/portfolio', 'views/property', 'views/world'].map(f => `js/${f}.js`),
  ...['meta', 'assets', 'property', 'rates', 'land', 'hours', 'curve'].map(f => `data/${f}.json`)];
const key = u => { const k = new URL(u); k.search = k.hash = ''; return k.href; }; // one entry per file, so the copy cannot grow
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => Promise.allSettled(CORE.map(async f => { const u = new URL(f, HERE).href, r = await fetch(u, { cache: 'no-cache' }); if (r.ok) await c.put(key(u), r); })))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('daybook-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(HERE)) return;
  e.respondWith((async () => {
    const c = await caches.open(V), old = await c.match(key(r.url));
    const net = fetch(r).then(res => { if (res.ok) e.waitUntil(c.put(key(r.url), res.clone())); return res; });
    if (!old) return net;
    net.catch(() => {}); // on a connection that hangs, the saved copy steps in after six seconds
    return Promise.race([net.catch(() => old), new Promise(f => setTimeout(f, 6000, old))]);
  })());
});

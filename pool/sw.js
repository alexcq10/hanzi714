// Offline play: fresh files when there is a connection, the last good copy when there is not.
const CACHE = 'three-lamps';
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'js/main.js', 'js/render.js', 'js/physics.js', 'js/rules.js', 'js/ai.js', 'js/sound.js', 'vendor/three.module.min.js',
  'assets/room.jpg', 'assets/room-diffuse.png', 'assets/icon-192.png', 'assets/barlow-semi-condensed-latin-500-normal.woff2', 'assets/barlow-semi-condensed-latin-700-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r; })
    .catch(() => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || Response.error())));
});

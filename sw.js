// Offline-Speicher. Bei jeder neuen Fassung die Nummer erhöhen.
const V = 'berlin-4';
const DATEIEN = ['./', 'index.html', 'style.css', 'plan.js', 'bilder.js', 'strava.js', 'app.js', 'manifest.webmanifest', 'fonts/jakarta.woff2', 'fonts/kanji.woff', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('berlin-') && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});

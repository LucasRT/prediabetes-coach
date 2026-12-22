// Offline support: network first so updates show right away, cache as the fallback when offline.
const CACHE = 'pdc-v21';
const FILES = ['./', 'index.html', 'styles.css', 'data.js', 'figures.js', 'home.js', 'app.js', 'manifest.webmanifest', 'icons/apple-touch-icon.png', 'icons/icon-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.mp4')) return; // let Safari stream videos directly
  e.respondWith(caches.open(CACHE).then((c) =>
    fetch(e.request, { cache: 'no-cache' }).then((res) => { if (res.ok) c.put(e.request, res.clone()); return res; })
      .catch(() => c.match(e.request).then((hit) => hit || c.match('index.html')))));
});

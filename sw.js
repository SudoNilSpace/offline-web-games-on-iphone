// The ?2 makes phones on the first release fetch the new list instead of a cached one.
// Later updates only need VERSION raised in files.js.
importScripts('files.js?2');
// Save every file up front. If any one fails, the install fails and is retried next visit.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
// Other sites on the same github.io address share this storage, so only remove our own old copies.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('roadtrip-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c =>
    await c.match(e.request, { ignoreSearch: true }) ||
    (e.request.mode === 'navigate' && await c.match('index.html')) ||
    fetch(e.request)));
});

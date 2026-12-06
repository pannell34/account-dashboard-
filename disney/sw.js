// Magic Trip is not meant to work offline: every open loads the newest app and data from the web.
// This worker exists only so the Net Worth app's offline cache (one folder up) never serves an old
// copy of Magic Trip. It stores nothing and asks the server for fresh files every time.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('magictrip-')).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }));
});

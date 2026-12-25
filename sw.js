const APP_CACHE = 'thonny-mini-v23-15';
const LIBS_CACHE = 'thonny-libs-v1';

const MUXER_URL = 'https://' + 'cdn.' + 'jsdelivr.net/npm/mp4-muxer@5.1.3/build/mp4-muxer.min.js';

const APP_ASSETS = [
  './',
  './thonny-offline-v23.html'
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(Promise.all([
    caches.open(APP_CACHE).then((c) => c.addAll(APP_ASSETS)),
    caches.open(LIBS_CACHE).then((c) => c.add(MUXER_URL).catch(() => {}))
  ]));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== APP_CACHE && k !== LIBS_CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const isLib = e.request.url.includes('jsdelivr.net') || e.request.url.includes('unpkg.com');
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      if (e.request.mode === 'navigate') {
        return fetch(e.request).catch(() => caches.match('./thonny-offline-v23.html'));
      }
      return fetch(e.request).then((resp) => {
        if (resp && (resp.status === 200 || resp.type === 'opaque')) {
          const clone = resp.clone();
          caches.open(isLib ? LIBS_CACHE : APP_CACHE).then((c) => c.put(e.request, clone));
        }
        return resp;
      }).catch(() => new Response('', { status: 408 }));
    })
  );
});


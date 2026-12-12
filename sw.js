const CACHE_NAME = 'thonny-mini-offline-v12';
const CORE_ASSETS = [
  './',
  './thonny-offline-v12.html',
  './sw.js'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CORE_ASSETS).catch(() => {});
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = event.request.url;

  const isPyodideOrApp =
    url.includes('pyodide') ||
    url.includes('thonny-offline') ||
    url.includes('veddimka-collab.github.io/Pitonny');

  if (!isPyodideOrApp) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Сначала ищем в локальном кэше iPhone (работает в авиарежиме / без интернета)
      const cached = await cache.match(event.request, { ignoreSearch: true });
      if (cached) {
        return cached;
      }

      // Если в кэше ещё нет — скачиваем из сети и сохраняем в кэш на будущее
      try {
        const networkResponse = await fetch(event.request);
        if (networkResponse && networkResponse.ok) {
          cache.put(event.request, networkResponse.clone());
        }
        return networkResponse;
      } catch (err) {
        return new Response('Offline: resource not cached yet', {
          status: 503,
          statusText: 'Offline'
        });
      }
    })
  );
});

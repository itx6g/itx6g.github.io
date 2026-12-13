/* ALL ABOUT SHIVAM — update-aware, network-first service worker. */
const SW_VERSION = 'all-about-shivam-1.0.1';
const CORE_FILES = [
  './', './index.html', './manifest.webmanifest', './version.json',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './shivam-logo.png', './shivam-logo-crop.png', './crowned-s-logo.png',
  './freefire-main-account.jpg', './freefire-second-account.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SW_VERSION);
    await Promise.all(CORE_FILES.map(async path => {
      try { await cache.add(new Request(path, { cache: 'reload' })); } catch (_) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('all-about-shivam-') && key !== SW_VERSION).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Always check the network for the version file so update notices stay current.
  if (url.pathname.endsWith('/version.json')) {
    event.respondWith(fetch(request, { cache: 'no-store' }).catch(() => caches.match(request)));
    return;
  }

  // Pages use network-first so visitors receive the latest deployment; cached page is offline fallback.
  if (request.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request, { cache: 'no-store' });
        if (fresh && fresh.ok) {
          const cache = await caches.open(SW_VERSION);
          cache.put('./index.html', fresh.clone()).catch(() => {});
        }
        return fresh;
      } catch (_) {
        return (await caches.match(request)) || (await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  // Local static assets are cache-first, with network fallback and cache refresh.
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const fresh = await fetch(request);
      if (fresh && fresh.ok) {
        const cache = await caches.open(SW_VERSION);
        cache.put(request, fresh.clone()).catch(() => {});
      }
      return fresh;
    } catch (_) {
      return Response.error();
    }
  })());
});

const CACHE_NAME = 'tekfikir-iot-v162';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/css/tokens.css',
  '/css/base.css',
  '/css/components.css',
  '/css/carousel.css',
  '/js/app.js',
  '/js/cameraPlayer.js',
  '/js/camerasView.js',
  '/js/carousel.js',
  '/js/components.js',
  '/js/deckView.js',
  '/js/devicePrefs.js',
  '/js/icons.js',
  '/js/serverStatusView.js',
  '/js/state.js',
  '/js/widgets.js',
  '/img/bg-wallpaper.svg',
  '/img/favicon.svg',
  '/img/logo-mini.svg',
  '/img/icon-192.png',
  '/img/icon-512.png',
  '/fonts/plus-jakarta-sans-latin.woff2',
  '/fonts/plus-jakarta-sans-latin-ext.woff2',
  '/fonts/space-grotesk-latin.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          STATIC_ASSETS.map((assetUrl) =>
            fetch(assetUrl, { cache: 'reload', credentials: 'same-origin' })
              .then((res) => {
                if (res && res.ok) return cache.put(assetUrl, res);
              })
              .catch(() => {})
          )
        )
      )
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // API, WebSocket, /admin ve sw.js isteklerini her zaman doğrudan ağdan geçir
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/ws/') ||
    url.pathname.includes('/admin') ||
    url.pathname === '/sw.js'
  ) {
    return;
  }

  // HTML, JS ve CSS dosyaları için güvenli Network-First:
  // Not: new Request(request, { cache: 'no-cache' }) navigate modunda TypeError fırlatır;
  // bu nedenle her zaman url üzerinden fetch yapılır.
  const isCodeOrDoc =
    request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css');

  if (isCodeOrDoc) {
    event.respondWith(
      (async () => {
        try {
          const networkResponse = await fetch(url.href, {
            cache: 'no-cache',
            credentials: 'same-origin',
          });
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(url.href, copy)).catch(() => {});
          }
          return networkResponse;
        } catch {
          const cached =
            (await caches.match(url.href)) ||
            (await caches.match(request)) ||
            (request.mode === 'navigate' ? await caches.match('/index.html') : null);
          if (cached) return cached;
          return new Response('Sunucuya ulaşılamadı.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          });
        }
      })()
    );
    return;
  }

  // Font ve görseller için Stale-While-Revalidate
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(url.href).then((cachedResponse) => {
        const fetchPromise = fetch(url.href, { credentials: 'same-origin' })
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
              cache.put(url.href, networkResponse.clone()).catch(() => {});
            }
            return networkResponse;
          })
          .catch(() => cachedResponse);

        return cachedResponse || fetchPromise;
      })
    )
  );
});

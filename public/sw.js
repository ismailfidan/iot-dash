const CACHE_NAME = 'tekfikir-iot-v115';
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
      .then((cache) => cache.addAll(STATIC_ASSETS))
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

  // API, WebSocket ve /admin (admin.html, admin.js, admin.css) isteklerini her zaman doğrudan ağdan geçir
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/ws/') ||
    url.pathname.includes('/admin')
  ) {
    return;
  }

  // Stale-While-Revalidate: Statik dosyaları telefondaki önbellekten 0ms'de anında aç, arka planda sessizce güncelle
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(request).then((cachedResponse) => {
        const fetchPromise = fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
              cache.put(request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => cachedResponse);

        return cachedResponse || fetchPromise;
      })
    )
  );
});

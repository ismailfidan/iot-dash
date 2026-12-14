const CACHE_NAME = 'tekfikir-iot-v134';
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

  // HTML, JS ve CSS dosyaları için Network-First: tablette her yenilemede güncel sürüm gelir,
  // yalnızca ağ ulaşılamazsa önbellekten açılır (eski sürüm / gizli sekme sıkışmasını önler).
  const isCodeOrDoc =
    request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css');

  if (isCodeOrDoc) {
    event.respondWith(
      fetch(new Request(request, { cache: 'no-cache' }))
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return networkResponse;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Font ve görseller için Stale-While-Revalidate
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

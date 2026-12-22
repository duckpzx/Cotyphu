// Service Worker - Cache game static assets ONLY (NEVER cache API/JSON endpoints!)
const CACHE_NAME = 'cotyphu-v8';
const urlsToCache = [
  '/',
  '/index.html',
  '/dist/phaser.min.js',
  '/dist/game.bundle.js',
  '/assets/branding/app_icon.png',
  '/assets/scenes/bg_splash.png'
];

const STATIC_EXT_RE = /\.(png|jpe?g|webp|gif|svg|ico|mp3|wav|ogg|m4a|woff2?|ttf|css)$/i;

// Install - cache resources
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(urlsToCache).catch(() => {}))
  );
  self.skipWaiting();
});

// Activate - cleanup old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(cacheNames.map((name) => (name !== CACHE_NAME ? caches.delete(name) : null)))
    )
  );
  self.clients.claim();
});

// Fetch - ONLY cache static media & JS/HTML; NEVER cache dynamic API endpoints (/rooms, /shop, /users, /api, ...)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // Skip cross-origin, socket.io, and ALL API/dynamic endpoints
  if (url.origin !== location.origin ||
      url.pathname.startsWith('/socket.io/') ||
      url.pathname.startsWith('/api/') ||
      url.hostname.includes('cloudflare')) {
    return;
  }

  // Network-first for HTML & JS bundles so updates apply immediately
  if (url.pathname.endsWith('.js') || url.pathname.endsWith('.html') || url.pathname === '/') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type !== 'error') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request).then((cached) => cached || caches.match('/index.html')))
    );
    return;
  }

  // Only cache static files under /assets/ or /dist/ with known static extensions!
  // Everything else (/rooms, /shop/*, /users/*, /tarots, /characters, /ranking, /auth/*) goes straight to network!
  const isCacheableStatic =
    (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/dist/')) &&
    STATIC_EXT_RE.test(url.pathname);
  if (!isCacheableStatic) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type === 'error') return response;
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      });
    })
  );
});

/* Use the network first so returning visitors get the latest portal. */
const CACHE_PREFIX = 'parsio-portal-';
const CACHE = CACHE_PREFIX + 'v2';
const SHELL = [
  './',
  './index.html',
  './login.html',
  './manifest.webmanifest',
  './fonts/inter.woff2',
  './fonts/inter-naira.woff2',
  './fonts/manrope.woff2',
  './parsio-mark.png',
  './credit-officer.webp',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // Only handle same-origin requests; never intercept the app or fonts/CDN.
  if (new URL(req.url).origin !== location.origin) return;
  const response = fetch(req);
  e.waitUntil(response.then((res) => {
    if (res.ok && res.type === 'basic') {
      const copy = res.clone();
      return caches.open(CACHE).then((cache) => cache.put(req, copy));
    }
  }).catch(() => {}));
  e.respondWith(response.catch(async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req);
    if (cached) return cached;
    if (req.mode === 'navigate') {
      return (await cache.match(req, { ignoreSearch: true }))
        || (await cache.match('./index.html'))
        || Response.error();
    }
    return Response.error();
  }));
});

const CACHE = 'vetted-resupply-shell-2.19.1';
const PREFIX = 'vetted-resupply-shell-';
const CORE = ['/', '/manifest.webmanifest', '/assets/vetted-resupply-icon.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE.map(path => new Request(path, {cache:'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.search || request.headers.has('Authorization')) return;
  const shell = request.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html');
  if (!shell && !CORE.includes(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = shell ? '/' : url.pathname;
    try {
      const response = await fetch(request, {cache:'no-cache'});
      if (response.ok && !response.redirected && (!shell || (response.headers.get('Content-Type') || '').includes('text/html'))) {
        try { await cache.put(key, response.clone()); } catch (_) { /* network response remains usable */ }
      }
      return response;
    } catch (error) {
      const cached = await cache.match(key);
      if (cached) return cached;
      throw error;
    }
  })());
});

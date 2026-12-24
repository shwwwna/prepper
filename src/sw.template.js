// Generated into dist/sw.js by the service-worker integration in astro.config.mjs.
const CACHE = 'prepper-__VERSION__';
const URLS = __URLS__;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(URLS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('prepper-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// The page: network first, but only for 3 seconds. After a storm the signal is often there and
// useless, and waiting on it would be worse than opening the saved copy. Other files: cache first.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Alerts always come from the network. The page keeps its own copy and says how old it is.
  if (new URL(req.url).pathname.startsWith('/api/')) return;
  if (req.mode === 'navigate') {
    const saved = () => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('/'));
    event.respondWith((async () => {
      const network = fetch(req);
      network.catch(() => {});
      try {
        const res = await Promise.race([network, new Promise((_, no) => setTimeout(no, 3000, new Error('slow')))]);
        if (res.ok) return res;
        return (await saved()) || res;
      } catch {
        return (await saved()) || network;
      }
    })());
    return;
  }
  event.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});

// Generated into dist/sw.js by the service-worker integration in astro.config.mjs.
const CACHE = 'prepper-__VERSION__';
const URLS = __URLS__;
const PARTS = __PARTS__; // the script and styles this version of the page asks for

const get = (url) => fetch(url, { cache: 'no-cache' }).then((res) => { if (!res.ok) throw new Error(`${res.status} ${url}`); return res; });

// Save one whole version, or nothing. For a minute after a release some servers still answer with
// the old page. Saved beside the new files, it would never open without a signal.
async function save() {
  const files = await Promise.all(URLS.map(async (url) => [url, await get(url)]));
  const page = await files.find(([url]) => url === '/')[1].clone().text();
  if (!PARTS.every((part) => page.includes(part))) throw new Error('The page is from another version');
  const cache = await caches.open(CACHE);
  await Promise.all(files.map(([url, res]) => cache.put(url, res)));
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    for (let left = 4; ; left--) {
      try { await save(); break; } catch (e) { if (!left) throw e; await new Promise((ok) => setTimeout(ok, 5000)); }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('prepper-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// The saved copy opens first, always. After a storm the signal is often there and useless: a new page
// could arrive and its script never would. A new version is saved in the background for the next visit.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Alerts always come from the network. The page keeps its own copy and says how old it is.
  if (new URL(req.url).pathname.startsWith('/api/')) return;
  const page = req.mode === 'navigate';
  event.respondWith(caches.match(req, { ignoreSearch: page }).then((hit) => hit || fetch(req).catch(async (e) => {
    const home = page && await caches.match('/');
    if (home) return home;
    throw e;
  })));
});

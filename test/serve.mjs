// Serves dist/ for the browser checks and the image script.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2', webmanifest: 'application/manifest+json', png: 'image/png' };
export async function serve() {
  // What /api/now answers. A check can replace it, or set it to null for a server error.
  // `page` replaces the page itself: a function given whether the offline worker is the one asking.
  const api = { now: null, page: null };
  const server = createServer(async (req, res) => {
    let path = new URL(req.url, 'http://x').pathname;
    if (path === '/api/now') return api.now ? res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(api.now)) : res.writeHead(500).end();
    const other = path === '/' && api.page?.(req.headers['sec-fetch-dest'] !== 'document');
    if (other) return res.writeHead(200, { 'content-type': types.html }).end(other);
    if (path.endsWith('/')) path += 'index.html';
    try {
      const body = await readFile(new URL(`../dist${path}`, import.meta.url));
      res.writeHead(200, { 'content-type': types[path.split('.').pop()] || 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((ok) => server.listen(0, ok));
  // 127.0.0.1, not localhost: the page does not register its service worker on localhost.
  return { url: `http://127.0.0.1:${server.address().port}/`, api, close: () => { server.closeAllConnections(); server.close(); } };
}
export async function browser() {
  const { createRequire } = await import('node:module');
  let chromium;
  try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.error('These scripts need Playwright: npm install --no-save playwright && npx playwright install chromium'); process.exit(1); }
  return chromium.launch();
}

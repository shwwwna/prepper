// Serves /api/now: PAGASA alerts in force and recent earthquakes, in one small reply for weak signal.
// Everything else is a static file from dist/. Nothing about the visitor is sent to PAGASA or USGS.
import { PAGASA_FEED, parseFeed, parseCap, inForce, recent, quakeUrl, parseQuakes } from '../src/lib/feeds.js';

const MOST = 40; // files opened for one answer. Cloudflare's free plan allows 50 requests in all.

const get = async (url, seconds) => {
  const res = await fetch(url, {
    headers: { 'user-agent': 'public-safety-planner/1.0' },
    signal: AbortSignal.timeout(8000),
    cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': seconds, '300-599': 0 } },
  });
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).hostname}`);
  return res;
};

async function pagasa(now) {
  const feed = parseFeed(await (await get(PAGASA_FEED, 300)).text());
  const wanted = recent(feed.entries, now);
  const files = await Promise.allSettled(wanted.slice(0, MOST).map(async (e) => {
    if (!e.url) throw new Error('not a link to PAGASA');
    return parseCap(await (await get(e.url, 86400)).text());
  }));
  const read = files.filter((f) => f.status === 'fulfilled').map((f) => f.value);
  const alerts = inForce(read, now).map(({ id, event, region, severity, sent, expires, areas, instruction, detail }) => ({ id, event, region, severity, sent, expires, areas, instruction, detail }));
  // `missing` alerts were not opened, or could not be, so the page must not say that nothing is in force.
  return { ok: true, updated: feed.updated, missing: wanted.length - read.length, alerts };
}

const usgs = async (now) => ({ ok: true, quakes: parseQuakes(await (await get(quakeUrl(now), 300)).json()) });

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/now') return env.ASSETS.fetch(request);
    if (request.method !== 'GET') return new Response(null, { status: 405, headers: { allow: 'GET' } });
    const now = Date.now();
    const [p, u] = await Promise.allSettled([pagasa(now), usgs(now)]);
    for (const r of [p, u]) if (r.status === 'rejected') console.error(String(r.reason));
    return Response.json(
      { at: new Date(now).toISOString(), pagasa: p.value ?? { ok: false }, usgs: u.value ?? { ok: false } },
      { headers: { 'cache-control': 'public, max-age=60', 'x-content-type-options': 'nosniff' } },
    );
  },
};

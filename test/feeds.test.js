// The samples are real files from PAGASA and USGS, December 2026.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseFeed, parseCap, inForce, recent, quakeUrl, parseQuakes, PAGASA_FEED } from '../src/lib/feeds.js';
import worker from '../worker/index.js';

const sample = (f) => readFileSync(new URL(`./samples/${f}`, import.meta.url), 'utf8');
const feed = sample('feed.xml');
const first = parseCap(sample('gfa1.cap'));
const final = parseCap(sample('gfa3.cap'));
const at = (s) => Date.parse(s);

test('reads the PAGASA index', () => {
  const f = parseFeed(feed);
  assert.equal(f.updated, '2026-12-13T17:24:39+08:00');
  assert.equal(f.entries.length, 8);
  assert.equal(f.entries[0].title, 'GFA #3 (Final) - Region 13 (Caraga)');
  assert.match(f.entries[0].url, /^https:\/\/src\.panahon\.gov\.ph\/.+\.cap$/);
  assert.throws(() => parseFeed('<html>Down for maintenance</html>'));
});

test('only follows links to PAGASA', () => {
  const bad = feed.replace(/https:\/\/src\.panahon\.gov\.ph/g, 'https://panahon.gov.ph.example.com');
  for (const xml of [bad, feed.replace(/https:\/\/src/g, 'http://src')]) {
    const { entries } = parseFeed(xml);
    assert.equal(entries.length, 8);
    assert.ok(entries.every((e) => e.url === ''));
  }
});

test('reads one alert', () => {
  assert.equal(first.event, 'General Flood Advisory (Moderate)');
  assert.equal(first.region, 'Region 13 (Caraga)');
  assert.deepEqual(first.areas, ['Agusan Del Norte', 'Agusan Del Sur', 'Dinagat Islands', 'Surigao Del Norte', 'Surigao Del Sur']);
  assert.match(first.instruction, /^People living near the mountain slopes/);
  assert.ok(first.detail.some((l) => l.startsWith('Agusan Del Norte - Rivers')));
  assert.ok(!JSON.stringify(first).includes('**'));
  assert.deepEqual(final.refs, ['b5790300-623f-4b7e-b6d8-9562b7132104']);
  assert.throws(() => parseCap('<html></html>'));
});

test('an alert counts until it expires', () => {
  assert.equal(inForce([first], at('2026-12-12T20:00:00+08:00')).length, 1);
  assert.equal(inForce([first], at('2026-12-13T05:33:28+08:00')).length, 1);
  assert.equal(inForce([first], at('2026-12-13T05:33:30+08:00')).length, 0);
});

test('a final advisory, a cancellation, a replacement and a drill all stop an alert showing', () => {
  const now = at('2026-12-13T00:00:00+08:00');
  const later = (o) => ({ ...first, id: 'later', sent: '2026-12-12T18:00:00+08:00', ...o });
  assert.deepEqual(inForce([first, later({ response: 'AllClear' })], now), []);
  assert.deepEqual(inForce([first, later({ type: 'Cancel', refs: [first.id] })], now), []);
  assert.deepEqual(inForce([first, later({ refs: [first.id] })], now).map((a) => a.id), ['later']);
  assert.deepEqual(inForce([first, later({})], now).map((a) => a.id), ['later'], 'newest for the region wins');
  assert.deepEqual(inForce([{ ...first, status: 'Exercise' }], now), []);
  assert.equal(inForce([first, later({ region: 'Region 5 (Bicol Region)' })], now).length, 2);
  assert.equal(inForce([{ ...first, region: '' }, later({ region: '' })], now).length, 2, 'no region named: keep both');
  assert.equal(inForce([{ ...first, expires: '' }], now).length, 1, 'no end time: keep for a day');
});

test('opens only recent files, newest first, and never skips one with an unreadable date', () => {
  const now = at('2026-12-13T18:00:00+08:00');
  const e = (h) => ({ url: `${h}`, updated: new Date(now - h * 3600e3).toISOString() });
  assert.deepEqual(recent([e(35), e(37), e(1)], now).map((x) => x.url), ['1', '35']);
  assert.equal(recent([{ url: 'x', updated: '' }], now).length, 1);
});

test('reads the USGS list', () => {
  const q = parseQuakes(JSON.parse(sample('usgs.json')));
  assert.deepEqual(q[0], { mag: 4.9, place: '27 km E of Marihatag, Philippines', time: '2026-12-16T11:51:36.872Z', depth: 10, url: 'https://earthquake.usgs.gov/earthquakes/eventpage/us7000u6iq' });
  assert.match(quakeUrl(at('2026-12-24T12:00:00Z')), /starttime=2026-11-24$/);
  assert.throws(() => parseQuakes({ error: 1 }));
});

// The Worker itself, with the network replaced.
const ask = async (answer, path = '/api/now', init) => {
  const real = globalThis.fetch;
  const log = console.error;
  globalThis.fetch = async (url) => answer(String(url));
  console.error = () => {};
  try { return await worker.fetch(new Request(`https://x.test${path}`, init), { ASSETS: { fetch: () => new Response('page') } }); }
  finally { globalThis.fetch = real; console.error = log; }
};
const fresh = (xml) => { const now = Date.now(); const iso = (h) => new Date(now + h * 3600e3).toISOString(); return xml.replace(/<sent>[^<]+/, `<sent>${iso(-1)}`).replace(/<expires>[^<]+/, `<expires>${iso(11)}`); };
const oneEntry = () => `<feed xmlns='http://www.w3.org/2005/Atom'><updated>2026-12-13T17:24:39+08:00</updated><entry><title>GFA #1</title><updated>${new Date().toISOString()}</updated><link href="https://src.panahon.gov.ph/a.cap"/></entry></feed>`;
const normal = (url) => new Response(url === PAGASA_FEED ? oneEntry() : url.includes('usgs') ? sample('usgs.json') : fresh(sample('gfa1.cap')));

test('the Worker answers with both lists', async () => {
  const res = await ask(normal);
  assert.equal(res.headers.get('content-type'), 'application/json');
  const j = await res.json();
  assert.equal(j.pagasa.alerts.length, 1);
  assert.equal(j.pagasa.missing, 0);
  assert.equal(j.usgs.quakes.length, 10);
});

test('one source down does not take the other with it, and unread alerts are counted', async () => {
  const noPagasa = await (await ask((u) => (u === PAGASA_FEED ? new Response('no', { status: 503 }) : normal(u)))).json();
  assert.deepEqual(noPagasa.pagasa, { ok: false });
  assert.ok(noPagasa.usgs.ok);
  const lost = await (await ask((u) => (u.endsWith('.cap') ? new Response('no', { status: 404 }) : normal(u)))).json();
  assert.equal(lost.pagasa.missing, 1);
  assert.deepEqual(lost.pagasa.alerts, []);
  const moved = await (await ask((u) => (u === PAGASA_FEED ? new Response(oneEntry().replace('src.panahon.gov.ph', 'example.com')) : (assert.ok(!u.includes('example')), normal(u))))).json();
  assert.equal(moved.pagasa.missing, 1, 'a link we will not follow is reported, not hidden');
  const none = await (await ask(() => { throw new Error('offline'); })).json();
  assert.ok(!none.pagasa.ok && !none.usgs.ok && none.at);
});

test('a flood of alerts is capped, and the rest are reported as not opened', async () => {
  let opened = 0;
  const many = oneEntry().replace(/<entry>.*<\/entry>/s, (entry) => Array.from({ length: 60 }, (_, i) => entry.replace('a.cap', `${i}.cap`)).join(''));
  const j = await (await ask((u) => { if (u.endsWith('.cap')) opened += 1; return u === PAGASA_FEED ? new Response(many) : normal(u); })).json();
  assert.equal(opened, 40);
  assert.equal(j.pagasa.missing, 20);
});

test('other paths go to the static files, and only GET is answered', async () => {
  assert.equal(await (await ask(normal, '/')).text(), 'page');
  assert.equal((await ask(normal, '/api/now', { method: 'POST' })).status, 405);
});

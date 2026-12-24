// Reads PAGASA's public alert feed and the USGS earthquake list. Used by worker/index.js, and
// checked by test/feeds.test.js against real files saved from both.

export const PAGASA_FEED = 'https://publicalert.pagasa.dost.gov.ph/feeds/';
const HOUR = 3600e3;

const decode = (s) => s.replace(/&(#x[\da-f]+|#\d+|lt|gt|quot|apos|amp);/gi, (all, c) => {
  const named = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[c.toLowerCase()];
  if (named) return named;
  const n = /^#x/i.test(c) ? parseInt(c.slice(2), 16) : Number(c.slice(1));
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
});
// Kept between calls: a storm day means 40 files in one answer, and the Worker has 10 ms to read them.
const made = {};
const pattern = (tag) => (made[tag] ??= new RegExp(`<(?:\\w+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${tag}>`, 'g'));
const all = (xml, tag) => [...xml.matchAll(pattern(tag))].map((m) => m[1]);
const first = (xml, tag) => { const re = pattern(tag); re.lastIndex = 0; return re.exec(xml)?.[1]; };
const text = (raw = '') => { const c = raw.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/); return (c ? c[1] : decode(raw)).trim(); };
const one = (xml, tag) => text(first(xml, tag));
// PAGASA types some names with double spaces or odd line breaks.
const tidy = (s) => s.replace(/\*\*/g, '').replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim();
const official = (url) => { try { const u = new URL(url); return u.protocol === 'https:' && /(^|\.)(pagasa\.dost|panahon)\.gov\.ph$/.test(u.hostname); } catch { return false; } };

/** The feed's index. A link that is not to PAGASA becomes '', so it is never opened but still counts as unread. */
export function parseFeed(xml) {
  if (!/<(?:\w+:)?feed[\s>]/.test(xml)) throw new Error('not a feed');
  const entries = all(xml, 'entry').map((e) => {
    const url = decode((e.match(/<(?:\w+:)?link\b[^>]*\bhref=["']([^"']+)["']/) || [])[1] || '');
    return { title: tidy(one(e, 'title')), updated: one(e, 'updated'), url: official(url) ? url : '' };
  });
  return { updated: one(xml.replace(/<(?:\w+:)?entry[\s>][\s\S]*/, ''), 'updated'), entries };
}

/** One alert file, in the CAP 1.2 format. */
export function parseCap(xml) {
  const id = one(xml, 'identifier');
  const sent = one(xml, 'sent');
  if (!id || Number.isNaN(Date.parse(sent))) throw new Error('not an alert');
  const info = first(xml, 'info') || '';
  const region = all(info, 'parameter').map((p) => [one(p, 'valueName'), one(p, 'value')]).find(([n]) => /region/i.test(n));
  return {
    id, sent,
    status: one(xml, 'status'),
    type: one(xml, 'msgType'),
    // "sender,id,time sender,id,time"
    refs: one(xml, 'references').split(/\s+/).map((r) => r.split(',')[1]).filter(Boolean),
    event: tidy(one(info, 'event')),
    response: one(info, 'responseType'),
    urgency: one(info, 'urgency'),
    severity: one(info, 'severity'),
    expires: one(info, 'expires'),
    region: region ? tidy(region[1]) : '',
    areas: all(info, 'area').map((a) => tidy(one(a, 'areaDesc'))).filter(Boolean),
    instruction: tidy(one(info, 'instruction')),
    detail: one(info, 'description').split('\n').map(tidy).filter((l) => l && l !== '+').map((l) => l.replace(/^\+ /, '')),
  };
}

/** Which alerts still count at `now`: not replaced, not cancelled, not an all-clear, not expired. */
export function inForce(alerts, now = Date.now()) {
  const actual = alerts.filter((a) => a.status === 'Actual').sort((a, b) => Date.parse(b.sent) - Date.parse(a.sent));
  const replaced = new Set(actual.flatMap((a) => a.refs));
  const seen = new Set();
  return actual.filter((a) => {
    if (a.type === 'Cancel' || replaced.has(a.id)) return false;
    // Only the newest of each kind for a region. With no region named, keep them all.
    const key = a.region ? `${a.event.replace(/\s*\(.*\)$/, '')}|${a.region}` : a.id;
    if (seen.has(key)) return false;
    seen.add(key);
    if (a.response === 'AllClear' || a.urgency === 'Past') return false;
    const end = Date.parse(a.expires);
    return (Number.isNaN(end) ? Date.parse(a.sent) + 24 * HOUR : end) > now;
  });
}

/** Entries worth opening, newest first: the last 36 hours. Every advisory we have seen lasts 12. An unreadable date counts. */
export const recent = (entries, now = Date.now()) => entries
  .filter((e) => !(now - Date.parse(e.updated) >= 36 * HOUR))
  .sort((a, b) => (Date.parse(b.updated) || now) - (Date.parse(a.updated) || now));

/** The Philippines and the seas around it, the last 30 days, magnitude 4.5 and up. */
export const quakeUrl = (now = Date.now()) => 'https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&eventtype=earthquake&orderby=time&limit=6&minmagnitude=4.5'
  + `&minlatitude=4&maxlatitude=21.5&minlongitude=116&maxlongitude=128&starttime=${new Date(now - 30 * 24 * HOUR).toISOString().slice(0, 10)}`;

export function parseQuakes(json) {
  if (!Array.isArray(json?.features)) throw new Error('not a list of earthquakes');
  return json.features.map((f) => ({
    mag: Math.round(f.properties.mag * 10) / 10,
    place: String(f.properties.place || 'Place not named'),
    time: new Date(f.properties.time).toISOString(),
    depth: Math.round(f.geometry.coordinates[2]),
    url: String(f.properties.url).startsWith('https://earthquake.usgs.gov/') ? f.properties.url : '',
  }));
}

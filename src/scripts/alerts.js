// Alerts and official pages. The live part comes from /api/now (worker/index.js). The last good answer
// is kept on the device, and the page always says when it was checked.
import { esc, away } from './html.js';

const KEY = 'prepper-now';
const FRESH = 30 * 60e3;
const PH = { timeZone: 'Asia/Manila' };
const when = (iso) => new Date(iso).toLocaleString('en-US', { ...PH, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const day = (iso) => new Date(iso).toLocaleDateString('en-US', { ...PH, month: 'long', day: 'numeric', year: 'numeric' });

let now = null; // last good answer
let busy = false;
let failed = false;
try { const saved = JSON.parse(localStorage.getItem(KEY)); if (saved?.at && saved.pagasa && saved.usgs) now = saved; } catch {}

export async function loadNow(redraw) {
  if (busy) return;
  busy = true;
  redraw();
  try {
    const res = await fetch('/api/now', { signal: AbortSignal.timeout(15000), cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    const got = await res.json();
    if (!got?.at || !got.pagasa || !got.usgs) throw new Error('unexpected reply');
    now = got;
    failed = false;
    try { localStorage.setItem(KEY, JSON.stringify(now)); } catch {}
  } catch { failed = true; }
  busy = false;
  redraw();
}
export const isStale = () => !now || Date.now() - Date.parse(now.at) > 5 * 60e3;

const OFFICIAL = [
  ['Weather, from PAGASA', [
    ['Typhoon bulletin and wind signals', 'https://bagong.pagasa.dost.gov.ph/tropical-cyclone/severe-weather-bulletin'],
    ['Storm surge forecast', 'https://bagong.pagasa.dost.gov.ph/tropical-cyclone/forecast-storm-surge'],
    ['Flood information', 'https://bagong.pagasa.dost.gov.ph/flood'],
    ['Today’s weather', 'https://bagong.pagasa.dost.gov.ph/weather'],
    ['Heat index', 'https://bagong.pagasa.dost.gov.ph/weather/heat-index'],
    ['El Niño and La Niña', 'https://bagong.pagasa.dost.gov.ph/climate/el-nino-la-nina/monitoring'],
  ]],
  ['Earthquakes, tsunami and volcanoes, from PHIVOLCS', [
    ['Latest earthquakes', 'https://earthquake.phivolcs.dost.gov.ph/'],
    ['Tsunami information', 'https://tsunami.phivolcs.dost.gov.ph/'],
    ['Volcano bulletins', 'https://wovodat.phivolcs.dost.gov.ph/bulletin/list-of-bulletin'],
  ]],
  ['Your address, and the whole country', [
    ['HazardHunterPH: what can happen at your address', 'https://hazardhunter.georisk.gov.ph/'],
    ['NDRRMC: national disaster updates', 'https://ndrrmc.gov.ph/'],
  ]],
];

function alertsPart() {
  const age = now ? Date.now() - Date.parse(now.at) : Infinity;
  const fresh = age < FRESH;
  const p = now?.pagasa;
  if (!now) return busy ? '<p class="intro">Checking PAGASA now.</p>' : '<p class="note">Could not check. You may have no signal, or the service is down. Listen to the radio, or ask your barangay.</p>';
  const live = p.ok ? p.alerts.filter((a) => !(Date.parse(a.expires) < Date.now())) : [];
  const old = !fresh ? `<p class="note">${failed ? 'Could not check for newer alerts. ' : ''}This is from ${when(now.at)}, so there may be new alerts it does not show. Listen to the radio, or ask your barangay.</p>` : '';
  const down = !p.ok ? '<p class="note">PAGASA’s alert feed did not answer. Open its own pages below.</p>' : '';
  const missing = p.ok && p.missing ? `<p class="note">${p.missing === 1 ? 'One alert' : `${p.missing} alerts`} could not be opened, so this list may not be complete. Check PAGASA’s own pages below.</p>` : '';
  const none = fresh && p.ok && !p.missing && !live.length ? '<p class="intro"><b>No flood advisory in force in this feed.</b> It does not carry every warning, so check the typhoon bulletin below too.</p>' : '';
  return `${old}${down}${missing}${none}
    ${live.length ? `<ul>${live.map((a) => `<li class="tip"><h3>${esc(a.event)}${a.region ? `: ${esc(a.region)}` : ''}</h3>
      ${a.areas.length ? `<p>${esc(a.areas.join(', '))}</p>` : ''}${a.instruction ? `<p>${esc(a.instruction)}</p>` : ''}
      <p class="cite">Issued ${when(a.sent)}${Number.isNaN(Date.parse(a.expires)) ? '' : `, until ${when(a.expires)}`}</p>
      ${a.detail.length ? `<details><summary>Full advisory</summary><div class="more">${a.detail.map((d) => `<p>${esc(d)}</p>`).join('')}</div></details>` : ''}</li>`).join('')}</ul>` : ''}
    <p class="src">${busy ? 'Checking now.' : `Checked ${when(now.at)}, Philippine time.`}${p.ok && p.updated ? ` PAGASA last added to this feed on ${day(p.updated)}.` : ''}</p>`;
}

function quakesPart() {
  const u = now?.usgs;
  if (!u) return '';
  if (!u.ok) return '<p class="intro">The earthquake list did not load. Open the PHIVOLCS page above.</p>';
  return `<ul>${u.quakes.map((q) => `<li class="tip quake"><b class="mag">${q.mag.toFixed(1)}</b><div><h3>${esc(q.place)}</h3><p>${when(q.time)}, ${q.depth} km deep</p></div></li>`).join('') || '<li class="tip">None in the last 30 days.</li>'}</ul>
    <p class="src">Magnitude 4.5 and up in and around the Philippines, last 30 days, from the ${away('https://earthquake.usgs.gov/earthquakes/map/', 'US Geological Survey')}. Its numbers can differ a little from PHIVOLCS, which is the official source here. This list never tells you if a tsunami is coming. After a strong shake on the coast, go to high ground.</p>`;
}

export const viewAlerts = () => `<section><h2>PAGASA flood advisories</h2>${alertsPart()}
      <button type="button" class="btn btn--quiet" id="again" data-act="again">${busy ? 'Checking' : 'Check again'}</button></section>
    <section class="group"><h2>Official pages</h2><p class="intro">For evacuation, your barangay and city decide. These pages need a signal.</p>
      ${OFFICIAL.map(([name, links]) => `<h3 class="sub">${name}</h3><ul class="menu menu--links">${links.map(([t, url]) => `<li>${away(url, t)}</li>`).join('')}</ul>`).join('')}</section>
    <section class="group"><h2>Recent earthquakes</h2>${quakesPart() || '<p class="intro">Not loaded yet.</p>'}</section>`;

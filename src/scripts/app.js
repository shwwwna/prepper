// Draws the planner and saves every change to this device. The sums are in ../lib/plan.js.
import { GROUPS, BAG_GROUPS, RISKS, SOURCES } from '../lib/items.js';
import { KEY, blank, normalize, stock, bag, cover, shopping, bought, expiring, calendar, ymd, toDate, addDays, addMonths } from '../lib/plan.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// The same, but never splits a size such as "155 g" over two lines.
const label = (s) => esc(s).replace(/(\d) (g|kg|mL|L|m)\b/g, '$1&nbsp;$2');
const peso = (n) => `₱${Math.round(n).toLocaleString('en-PH')}`;
const qty = (n) => (Math.round(n * 100) / 100).toLocaleString('en-PH');
const plural = (n, one, many = `${one}s`) => `${qty(n)} ${n === 1 ? one : many}`;
const long = (s) => toDate(s).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const short = (s) => toDate(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const units = { L: 'L', kg: 'kg', pc: 'pc' };
const amount = (n, unit) => (!unit ? qty(n) : units[unit] ? `${qty(n)} ${unit}` : plural(n, unit, unit === 'box' ? 'boxes' : `${unit}s`));

let state;
let saveFailed = false;
try { state = normalize(JSON.parse(localStorage.getItem(KEY))); } catch { state = blank(); }
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch { saveFailed = true; }
};

const TABS = ['stock', 'bag', 'buy', 'home'];
const open = new Set(); // rows whose details are showing
let today = ymd(new Date());
const tab = () => (!state.started ? 'home' : TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'stock');

// ---------- the calendar leaf ----------
function drawLeaf() {
  const c = cover(state);
  const n = c.days;
  $('ask').textContent = state.started ? 'If shops, power and water stopped today, your home would last' : 'If shops, power and water stopped today, how many days would your home last?';
  $('days').textContent = state.started ? n : '?';
  $('unit').textContent = state.started ? (n === 1 ? 'day' : 'days') : '';
  const least = c.parts.find((p) => p.id === c.least);
  const none = c.parts.filter((p) => p.days === 0).map((p) => (p.id === 'meds' ? 'medicine' : p.name.toLowerCase()));
  $('until').textContent = !state.started ? 'Start with who lives with you.'
    : n > 0 ? `Until ${long(addDays(today, n - 1))}. ${least.id === 'meds' ? 'Medicine' : least.name} runs out first.`
    : none.length ? `You have not added any ${none.join(' or ')} yet.`
    : `${least.id === 'meds' ? 'Medicine' : least.name} would run out before the day ends.`;
  const days = calendar(today, state.started ? n : 0);
  const el = $('cal');
  if (!el.children.length) el.innerHTML = days.map((_, i) => `<span style="--i:${i}"></span>`).join('');
  days.forEach((d, i) => {
    const s = el.children[i];
    s.textContent = d.n;
    s.className = [d.sunday && 'sun', d.past && 'past', d.today && 'today', d.on && 'on', d.on && (i === 0 || !days[i - 1].on) && 'first', d.on && (i === 20 || !days[i + 1].on) && 'last'].filter(Boolean).join(' ');
  });
  $('parts').innerHTML = !state.started ? '' : c.parts.map((p) => `<li><span>${esc(p.name)}</span> <b>${p.whole > 0 || p.days === 0 ? plural(p.whole, 'day') : 'Under 1 day'}</b></li>`).join('');
  $('leaf').classList.toggle('leaf--small', state.started && tab() !== 'stock');
}

// ---------- shared pieces ----------
const mark = (text, on) => `<span class="mk${on ? ' mk--on' : ''}">${label(text)}</span>`;
const stepper = (id, value, name, unit, act) => `<div class="step">
  <button type="button" id="${id}-dn" data-act="${act}" data-by="-1" aria-label="Less ${esc(name)}"${value <= 0 ? ' disabled' : ''}>−</button>
  <input id="${id}-in" data-set="${act}" inputmode="decimal" autocomplete="off" value="${value}" aria-label="${esc(name)}${unit ? `, ${unit}` : ''}">
  <button type="button" id="${id}-up" data-act="${act}" data-by="1" aria-label="More ${esc(name)}">+</button></div>`;
const priceField = (r, per) => `<label class="field">Price ${per}<span class="peso"><input id="p-${r.id}" data-set="price" inputmode="decimal" autocomplete="off" value="${r.price}"></span></label>
  <p class="src">${r.own ? 'Your price. Clear the box to go back to ours.' : `${SOURCES[r.src]}.`}</p>`;
const leftOut = (rows) => (rows.length ? `<section class="group"><h2>Left out</h2><ul class="out">${rows.map((r) => `<li data-id="${r.id}"><span>${esc(r.name)}</span><button type="button" class="btn btn--quiet" id="back-${r.id}" data-act="back">Put back</button></li>`).join('')}</ul></section>` : '');

// ---------- stock ----------
function stockRow(r) {
  const lasts = r.perDay ? r.have / r.perDay : 0;
  const status = r.done ? `${amount(r.have, r.unit)}, enough` : `${qty(r.have)} of ${amount(r.need, r.unit)}`;
  const per = r.packName ? `for a ${r.packName}` : r.unit ? `per ${r.unit}` : 'each';
  return `<li class="row" data-id="${r.id}">
    <div class="row__top"><div><h3>${mark(r.name, r.done)}</h3><p class="row__need">${status}${r.kcal || !r.perDay || r.done || lasts < 1 ? '' : `, lasts ${plural(Math.floor(lasts + 1e-9), 'day')}`}${r.exp ? `, expires ${short(r.exp)}` : ''}</p></div>
    ${stepper(`h-${r.id}`, r.have, `${r.name} you have`, r.unit, 'have')}</div>
    <details${open.has(r.id) ? ' open' : ''}><summary id="s-${r.id}">${r.expires ? 'Expiry, price and tips' : r.free ? 'Tips' : 'Price and tips'}</summary>
      <div class="more"><p>${esc(r.why)}</p>
      ${r.expires ? `<label class="field">Earliest expiry date<input type="date" id="e-${r.id}" data-set="exp" value="${r.exp}"></label>` : ''}
      ${r.id === 'water' ? '<button type="button" class="btn btn--quiet" id="filled" data-act="filled">I filled it myself today</button>' : ''}
      ${r.free ? '' : priceField(r, per)}
      ${r.id === 'water' ? '' : `<button type="button" class="btn btn--quiet" id="off-${r.id}" data-act="off">We don’t need this</button>`}</div></details></li>`;
}

function viewStock() {
  const rows = stock(state);
  const warn = expiring(state, today);
  return `${warn.length ? `<section class="warn"><h2>Use and replace</h2><ul>${warn.map((w) => `<li><b>${label(w.name)}</b> ${w.past ? 'expired' : 'expires'} ${short(w.exp)}</li>`).join('')}</ul></section>` : ''}
    <p class="intro">Enter what is already at home. The amounts are for ${plural(state.days, 'day')} and the people you entered.</p>
    ${GROUPS.map(([g, name]) => {
      const list = rows.filter((r) => r.group === g && !r.off);
      return list.length ? `<section class="group"><h2>${name}</h2><ul>${list.map(stockRow).join('')}</ul></section>` : '';
    }).join('')}
    ${leftOut(rows.filter((r) => r.off))}`;
}

// ---------- go bag ----------
function viewBag() {
  const rows = bag(state);
  const list = rows.filter((r) => !r.off);
  const kg = (a) => (a.reduce((t, r) => t + r.weight, 0) / 1000).toFixed(1);
  const done = list.filter((r) => r.done);
  const { adults } = state.home;
  const each = (kg(list) / adults).toFixed(1);
  return `<p class="intro">What to grab if you have to leave in five minutes. Keep it by the door, where anyone can reach it.</p>
    <p class="tally"><b>${done.length} of ${list.length} packed.</b> Full, it weighs about ${kg(list)} kg${adults > 1 ? `, or ${each} kg for each adult` : ''}. ${each > 10 ? 'That is heavy to walk with. Give older children their own clothes and water to carry, or pack less.' : ''}</p>
    ${BAG_GROUPS.map(([g, name]) => {
      const part = list.filter((r) => r.group === g);
      return part.length ? `<section class="group"><h2>${name}</h2><ul>${part.map((r) => `<li class="row" data-id="${r.id}">
        <label class="check"><input type="checkbox" id="k-${r.id}" data-set="packed"${r.done ? ' checked' : ''}><span>${mark(r.name, r.done)}${r.n > 1 ? ` <span class="times">× ${r.n}</span>` : ''}</span></label>
        <details${open.has(r.id) ? ' open' : ''}><summary id="s-${r.id}">${r.src ? 'Price and tips' : 'Tips'}</summary><div class="more"><p>${esc(r.why)}</p>${r.src ? priceField(r, 'each') : ''}
        <button type="button" class="btn btn--quiet" id="off-${r.id}" data-act="off">We don’t need this</button></div></details></li>`).join('')}</ul></section>` : '';
    }).join('')}
    ${leftOut(rows.filter((r) => r.off))}`;
}

// ---------- shopping ----------
const buyText = (r) => {
  if (r.kind === 'bag') return `${r.name}${r.n > 1 ? ` × ${r.n}` : ''}, for the go bag`;
  if (r.kind === 'med') return `${r.name} × ${r.packs}`;
  return r.pack > 1 || r.unit === 'kg' ? `${r.name}: ${plural(r.packs, r.packName, r.packName === 'pack of 10' ? 'packs of 10' : `${r.packName}s`)}` : `${r.name}${r.packs > 1 ? ` × ${r.packs}` : ''}`;
};
const cost = (r) => (r.each ? peso(r.cost) : 'No price');
let lastList = null;

function viewBuy() {
  const s = shopping(state);
  lastList = s;
  const all = !s.now.length && !s.later.length;
  const after = structuredClone(state);
  for (const r of s.now) bought(after, r);
  const was = cover(state).days;
  const will = cover(after).days;
  const row = (r, now) => `<li data-id="${r.id}"><span>${label(buyText(r))}</span><b>${cost(r)}</b>${now ? `<button type="button" class="btn" id="got-${r.id}" data-act="got" aria-label="Got it: ${esc(r.name)}">Got it</button>` : ''}</li>`;
  return `<div class="budget"><label class="field">What you can spend this payday<span class="peso peso--big"><input id="budget" data-set="budget" inputmode="decimal" autocomplete="off" value="${state.budget}"></span></label>
      ${state.spent ? `<p>${peso(state.spent)} spent, ${peso(s.left + s.nowCost)} left. <button type="button" class="link" id="payday" data-act="payday">Start a new payday</button></p>` : ''}</div>
    ${all ? '<p class="intro">You have everything on your list. Check the dates on food and water every few months, and replace what you use.</p>' : ''}
    ${s.now.length ? `<section class="group"><h2>Buy now, ${peso(s.nowCost)}</h2>${will > was ? `<p class="intro">Your home would go from ${plural(was, 'day')} to ${plural(will, 'day')}.</p>` : ''}<ul class="buy">${s.now.map((r) => row(r, true)).join('')}</ul>
      <button type="button" class="btn btn--main" id="copy" data-act="copy">${navigator.share ? 'Share this list' : 'Copy this list'}</button></section>`
    : all ? '' : `<p class="intro">Nothing on the list fits ${peso(s.left)}. The next thing to save for is ${esc(s.later[0].name.toLowerCase())}, ${peso(s.later[0].each)}.</p>`}
    ${s.later.length ? `<section class="group"><h2>Next time, ${peso(s.laterCost)}</h2><p class="intro">In the order it helps most.</p><ul class="buy">${s.later.map((r) => row(r, false)).join('')}</ul></section>` : ''}
    <p class="src">Prices are a guide. Change any of them under the item in Stock or Go bag.</p>`;
}

// ---------- household ----------
const WHO = [['adults', 'Adults and teens'], ['children', 'Children, 1 to 12'], ['babies', 'Babies under 1'], ['dogs', 'Dogs'], ['cats', 'Cats']];

function viewHome() {
  const med = (m) => `<li class="row" data-id="${m.id}"><div class="row__top"><div><h3>${mark(m.name, m.have / m.perDay >= state.days)}</h3><p class="row__need">${qty(m.perDay)} a day, lasts ${plural(Math.floor(m.have / m.perDay + 1e-9), 'day')}${m.exp ? `, expires ${short(m.exp)}` : ''}</p></div>
    ${stepper(`m-${m.id}`, m.have, `${m.name} you have`, 'pieces', 'med')}</div><button type="button" class="link" id="del-${m.id}" data-act="delmed" aria-label="Remove ${esc(m.name)}">Remove</button></li>`;
  return `<section class="group"><h2>Who lives with you?</h2><ul>${WHO.map(([k, name]) => `<li class="row" data-id="${k}"><div class="row__top"><h3>${name}</h3>${stepper(`w-${k}`, state.home[k], name, '', 'who')}</div></li>`).join('')}</ul></section>
    <fieldset class="group"><legend>How many days do you want to be ready for?</legend><div class="seg">${[3, 7, 14].map((d) => `<label><input type="radio" name="days" id="d-${d}" data-set="days" value="${d}"${state.days === d ? ' checked' : ''}><span>${d} days</span></label>`).join('')}</div>
      <p class="src">Three days is the least to aim for, and two weeks is best. A week is a good middle.</p></fieldset>
    <fieldset class="group"><legend>What can happen where you live?</legend><ul>${RISKS.map((r) => `<li class="row"><label class="check"><input type="checkbox" id="r-${r.id}" data-set="risk" value="${r.id}"${state.risks.includes(r.id) ? ' checked' : ''}><span>${r.name}</span></label></li>`).join('')}</ul></fieldset>
    ${state.started ? '' : '<button type="button" class="btn btn--main" id="begin" data-act="begin">Make my list</button>'}
    ${!state.started ? '' : `<section class="group"><h2>Medicines someone takes every day</h2>
      ${state.meds.length ? `<ul>${state.meds.map(med).join('')}</ul>` : ''}
      <form id="medform" class="medform" novalidate>
        <label class="field field--wide">Medicine<input id="med-name" autocomplete="off" maxlength="60" placeholder="Losartan 50 mg"></label>
        <label class="field">Pieces a day<input id="med-day" inputmode="decimal" autocomplete="off" value="1"></label>
        <label class="field">Pieces you have<input id="med-have" inputmode="decimal" autocomplete="off" value="0"></label>
        <label class="field">Price each, if you know it<span class="peso"><input id="med-price" inputmode="decimal" autocomplete="off"></span></label>
        <label class="field">Expiry date<input type="date" id="med-exp"></label>
        <p class="err" id="med-err" role="alert"></p>
        <button class="btn">Add medicine</button>
      </form>
      <p class="src">Ask your doctor or pharmacist how to keep a spare supply.</p></section>
    <section class="group"><h2>Keep a copy</h2><p class="intro">Your list is saved only in this browser. Save a copy before you change phones or clear your browser.</p>
      <div class="btns"><button type="button" class="btn" id="export" data-act="export">Save a copy</button><button type="button" class="btn" id="import" data-act="import">Restore a copy</button><button type="button" class="btn btn--quiet" id="reset" data-act="reset">Erase everything</button></div>
      <input type="file" id="file" accept="application/json,.json" hidden></section>`}
    <section class="group about"><h2>Where the numbers come from</h2>
      <ul>
        <li><b>Drinking water:</b> 4 litres a person each day. The <a href="https://www.cdc.gov/water-emergency/about/how-to-create-and-store-an-emergency-water-supply.html">US CDC</a> says at least a gallon (3.8 litres), for at least 3 days and 2 weeks if you can. Store more if someone is pregnant or sick, or in very hot weather.</li>
        <li><b>Washing water:</b> 11 litres a person each day, which with the drinking water makes the 15 litres in the <a href="https://spherestandards.org/wp-content/uploads/Sphere-Handbook-2018-EN.pdf">Sphere Handbook</a> that aid agencies use.</li>
        <li><b>Food:</b> 2,100 calories a person each day, the Sphere average for a whole group, children included. Calories per item are typical values, so check your labels.</li>
        <li><b>Pets:</b> 1 litre a day each is our estimate. Large dogs need more.</li>
        <li><b>Prices:</b> <a href="https://www.dti.gov.ph/dti-consumer-space/dti-latest-srps-basic-necessities-prime-commodities">DTI suggested retail prices</a> from May 2026, and the <a href="https://eagri.e.gov.ph/prices">Department of Agriculture</a> for rice in December 2026. Prices marked “our estimate” were not checked against an official list.</li>
      </ul></section>`;
}

// ---------- drawing ----------
const VIEWS = { stock: viewStock, bag: viewBag, buy: viewBuy, home: viewHome };
function draw() {
  const t = tab();
  const active = document.activeElement?.id;
  const typed = ['med-name', 'med-day', 'med-have', 'med-price', 'med-exp'].map((id) => [$(id), id]).filter(([el]) => el).map(([el, id]) => [id, el.value]);
  drawLeaf();
  $('tabs').hidden = !state.started;
  document.body.classList.toggle('started', state.started);
  for (const a of $('tabs').children) { if (a.dataset.tab === t) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  $('main').innerHTML = (saveFailed ? '<p class="note" role="alert">This browser is not letting the page save. Your list will be gone when you close it. Private browsing or full storage is the usual cause.</p>' : '') + VIEWS[t]();
  for (const [id, v] of typed) if ($(id)) $(id).value = v;
  if (active && active !== 'main') {
    const el = $(active);
    if (el && !el.disabled) el.focus({ preventScroll: true });
    else if (/-dn$/.test(active)) $(active.replace(/-dn$/, '-up'))?.focus({ preventScroll: true });
    else if (/^(got|off|back|del)-/.test(active)) $('main').focus({ preventScroll: true });
  }
}
const commit = () => { save(); draw(); };

let undo = null;
let timer;
function toast(text, before) {
  undo = before || null;
  $('toast').innerHTML = `<span>${esc(text)}</span>${undo ? '<button type="button" id="undo">Undo</button>' : ''}`;
  $('toast').classList.add('toast--on');
  clearTimeout(timer);
  timer = setTimeout(() => $('toast').classList.remove('toast--on'), undo ? 8000 : 4000);
}

// ---------- changes ----------
const clean = (v) => Number(String(v).replace(/[₱,\s]/g, ''));
const typedNumber = (v, max = 99999) => { const n = clean(v); return Number.isFinite(n) ? Math.min(max, Math.max(0, Math.round(n * 100) / 100)) : null; };
const idOf = (el) => el.closest('[data-id]')?.dataset.id;

function setAmount(kind, id, fn) {
  if (kind === 'have') { const n = fn(state.have[id] || 0); if (n > 0) state.have[id] = n; else delete state.have[id]; }
  if (kind === 'med') { const m = state.meds.find((x) => x.id === id); if (m) m.have = fn(m.have); }
  if (kind === 'who') state.home[id] = Math.round(Math.min(30, Math.max(id === 'adults' ? 1 : 0, fn(state.home[id]))));
}

const actions = {
  begin() { state.started = true; history.replaceState(null, '', '#stock'); commit(); scrollTo(0, 0); $('main').focus({ preventScroll: true }); },
  off(id) { const before = JSON.stringify(state); state.off[id] = true; open.delete(id); commit(); toast('Left out. It is at the bottom of this list.', before); },
  back(id) { delete state.off[id]; commit(); },
  filled() { state.exp.water = addMonths(today, 6); commit(); toast(`Replace it by ${short(state.exp.water)}.`); },
  got(id) {
    const row = lastList.now.find((r) => r.id === id);
    if (!row) return;
    const before = JSON.stringify(state);
    bought(state, row);
    commit();
    toast(row.kind === 'bag' ? `${row.name}: marked as packed.` : `${row.name}: added to your stock.`, before);
  },
  payday() { state.spent = 0; commit(); $('budget').focus(); },
  async copy() {
    const text = [`To buy, ${peso(lastList.nowCost)}`, ...lastList.now.map((r) => `- ${buyText(r)}${r.each ? `, ${peso(r.cost)}` : ''}`)].join('\n');
    if (navigator.share) {
      try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(text); toast('List copied.'); } catch { toast('This browser blocked copying. Take a screenshot instead.'); }
  },
  delmed(id) { const before = JSON.stringify(state); state.meds = state.meds.filter((m) => m.id !== id); commit(); toast('Medicine removed.', before); },
  export() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' }));
    a.download = `prepper-${today}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  },
  import() { $('file').click(); },
  reset() { const before = JSON.stringify(state); state = blank(); open.clear(); commit(); scrollTo(0, 0); toast('Everything erased.', before); },
};

document.addEventListener('click', (e) => {
  if (e.target.id === 'undo' && undo) {
    state = normalize(JSON.parse(undo));
    commit();
    toast('Undone.');
    return;
  }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const { act, by } = b.dataset;
  const id = idOf(b);
  if (by) {
    const step = act === 'have' ? stock(state).find((r) => r.id === id).step : 1;
    setAmount(act, id, (n) => Math.max(0, Math.round((n + by * step) * 100) / 100));
    commit();
  } else actions[act](id);
});

document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'file') return restore(el);
  const kind = el.dataset.set;
  if (!kind) return;
  const id = idOf(el);
  if (['have', 'med', 'who'].includes(kind)) { const n = typedNumber(el.value); if (n !== null) setAmount(kind, id, () => n); }
  if (kind === 'price') { const n = typedNumber(el.value); if (el.value.trim() === '') delete state.price[id]; else if (n !== null) state.price[id] = n; }
  if (kind === 'exp') { if (el.value) state.exp[id] = el.value; else delete state.exp[id]; }
  if (kind === 'budget') { const n = typedNumber(el.value, 999999); if (n !== null) state.budget = n; }
  if (kind === 'packed') { if (el.checked) state.bag[id] = true; else delete state.bag[id]; }
  if (kind === 'days') state.days = Number(el.value);
  if (kind === 'risk') state.risks = RISKS.map((r) => r.id).filter((r) => (r === el.value ? el.checked : state.risks.includes(r)));
  commit();
});

document.addEventListener('focusin', (e) => { if (e.target.matches('.step input, .peso input')) e.target.select(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input[data-set]:not([type])')) e.target.blur(); });
document.addEventListener('toggle', (e) => {
  const id = e.target.tagName === 'DETAILS' && idOf(e.target);
  if (id && e.target.isConnected) e.target.open ? open.add(id) : open.delete(id);
}, true);

document.addEventListener('submit', (e) => {
  if (e.target.id !== 'medform') return;
  e.preventDefault();
  const name = $('med-name').value.trim();
  const perDay = typedNumber($('med-day').value, 50);
  const fail = (text, field) => { $('med-err').textContent = text; $(field).focus(); };
  if (!name) return fail('Enter the name of the medicine.', 'med-name');
  if (!perDay) return fail('Enter how many pieces a day, such as 1 or 0.5.', 'med-day');
  if (state.meds.length >= 40) return fail('The list holds 40 medicines. Remove one first.', 'med-name');
  state.meds.push({ id: `m-${Date.now().toString(36)}`, name, perDay: Math.max(0.1, perDay), have: typedNumber($('med-have').value) || 0, price: typedNumber($('med-price').value) || 0, exp: $('med-exp').value });
  e.target.reset();
  commit();
  $('med-name').focus();
  toast(`${name} added.`);
});

async function restore(input) {
  const file = input.files[0];
  input.value = '';
  if (!file) return;
  try {
    const raw = JSON.parse(await file.text());
    if (raw?.v !== 1 || !raw.home) throw new Error('not ours');
    const before = JSON.stringify(state);
    state = normalize(raw);
    commit();
    toast('Copy restored.', before);
  } catch { toast('That file is not a Prepper copy. Look for one named prepper-, a date, and .json.'); }
}

addEventListener('hashchange', () => { if (location.hash === '#main') return; draw(); scrollTo(0, 0); $('main').focus({ preventScroll: true }); });
// Another tab changed the list, or the page was left open past midnight.
addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { try { state = normalize(JSON.parse(e.newValue)); draw(); } catch {} } });
document.addEventListener('visibilitychange', () => { const now = ymd(new Date()); if (!document.hidden && now !== today) { today = now; draw(); } });
draw();

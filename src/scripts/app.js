// Draws the screens and saves every change to this device. The sums are in ../lib/plan.js.
// The guide, family plan and alerts screens are in their own files beside this one.
import { GROUPS, BAG_GROUPS, RISKS, SOURCES } from '../lib/items.js';
import { KEY, blank, normalize, stock, money, MOST, bag, cover, shopping, bought, onceList, tickOnce, expiring, calendar, familyText, isDate, ymd, toDate, addDays, addMonths } from '../lib/plan.js';
import { t, setTaglish, isTaglish } from '../lib/lang.js';
import { $, esc, label, short, away } from './html.js';
import { viewGuide, pageName } from './guide.js';
import { viewPlan, printPlan } from './family.js';
import { viewAlerts, loadNow, isStale } from './alerts.js';

const peso = (n) => `₱${Math.round(n).toLocaleString('en-PH')}`;
const qty = (n) => (Math.round(n * 100) / 100).toLocaleString('en-PH');
const inDays = (n) => (n === 1 ? t('{n} day', { n }) : t('{n} days', { n: qty(n) }));
const counted = (n, one, many = `${one}s`) => `${qty(n)} ${t(n === 1 ? one : many)}`;
const long = (s) => toDate(s).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const units = { L: 'L', kg: 'kg', pc: 'pc' }; // the same in both languages
const amount = (n, unit) => (!unit ? qty(n) : units[unit] ? `${qty(n)} ${unit}` : counted(n, unit, unit === 'box' ? 'boxes' : `${unit}s`));

const LANG = 'prepper-lang';
try { setTaglish(localStorage.getItem(LANG) === 'tl'); } catch {}

let state;
let saveFailed = false;
try { state = normalize(JSON.parse(localStorage.getItem(KEY))); } catch { state = blank(); }
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch { saveFailed = true; }
};

const SUPPLIES = ['stock', 'bag', 'buy', 'once'];
const TABS = [...SUPPLIES, 'plan', 'guide', 'alerts', 'home'];
const open = new Set(); // rows whose details are showing
let today = ymd(new Date());
const route = () => location.hash.slice(1).split('/'); // "guide/quake" is one page of the guide
// Supplies need to know who lives at home first. The guide, alerts and family plan always open.
const tab = () => { const at = TABS.includes(route()[0]) ? route()[0] : 'stock'; return !state.started && SUPPLIES.includes(at) ? 'home' : at; };

// ---------- the calendar leaf ----------
function drawLeaf() {
  const c = cover(state);
  const n = c.days;
  $('ask').textContent = state.started ? t('If shops, power and water stopped today, your home would last') : t('If shops, power and water stopped today, how many days would your home last?');
  $('days').textContent = state.started ? n : '?';
  $('unit').textContent = !state.started ? '' : n === 1 ? t('day') : t('days');
  const least = c.parts.find((p) => p.id === c.least);
  const name = least.id === 'meds' ? t('Medicine') : least.name;
  const none = c.parts.filter((p) => p.days === 0).map((p) => (p.id === 'meds' ? t('Medicine') : p.name).toLowerCase());
  $('until').textContent = !state.started ? t('Start with who lives with you.')
    : n > 0 ? t('Until {date}. {name} runs out first.', { date: long(addDays(today, n - 1)), name })
    : none.length ? t('You have not added any {list} yet.', { list: none.join(` ${t('or')} `) })
    : t('{name} would run out before the day ends.', { name });
  const days = calendar(today, state.started ? n : 0);
  const el = $('cal');
  if (!el.children.length) el.innerHTML = days.map((_, i) => `<span style="--i:${i}"></span>`).join('');
  days.forEach((d, i) => {
    const s = el.children[i];
    s.textContent = d.n;
    s.className = [d.sunday && 'sun', d.past && 'past', d.today && 'today', d.on && 'on', d.on && (i === 0 || !days[i - 1].on) && 'first', d.on && (i === 20 || !days[i + 1].on) && 'last'].filter(Boolean).join(' ');
  });
  $('parts').innerHTML = !state.started ? '' : c.parts.map((p) => `<li><span>${esc(p.name)}</span> <b>${p.whole > 0 || p.days === 0 ? inDays(p.whole) : t('Under 1 day')}</b></li>`).join('');
  $('leaf').classList.toggle('leaf--small', state.started && tab() !== 'stock');
  $('leaf').classList.toggle('leaf--off', ['plan', 'guide', 'alerts'].includes(tab()));
}

// ---------- shared pieces ----------
const mark = (text, on) => `<span class="mk${on ? ' mk--on' : ''}">${label(text)}</span>`;
// `name` is plain text and is escaped here.
const stepper = (id, value, name, unit, act) => `<div class="step">
  <button type="button" id="${id}-dn" data-act="${act}" data-by="-1" aria-label="${t('Less {name}', { name: esc(name) })}"${value <= 0 ? ' disabled' : ''}>−</button>
  <input id="${id}-in" data-set="${act}" inputmode="decimal" autocomplete="off" value="${value}" aria-label="${esc(name)}${unit ? `, ${unit}` : ''}">
  <button type="button" id="${id}-up" data-act="${act}" data-by="1" aria-label="${t('More {name}', { name: esc(name) })}">+</button></div>`;
const priceField = (r, name) => `<label class="field">${name}<span class="peso"><input id="p-${r.id}" data-set="price" inputmode="decimal" autocomplete="off" value="${r.price}"></span></label>
  <p class="src">${r.own ? t('Your price. Clear the box to go back to ours.') : `${t(SOURCES[r.src])}.`}</p>`;
const leftOut = (rows) => (rows.length ? `<section class="group"><h2>${t('Left out')}</h2><ul class="out">${rows.map((r) => `<li data-id="${r.id}"><span>${esc(t(r.name))}</span><button type="button" class="btn btn--quiet" id="back-${r.id}" data-act="back">${t('Put back')}</button></li>`).join('')}</ul></section>` : '');
const notNeeded = (id) => `<button type="button" class="btn btn--quiet" id="off-${id}" data-act="off">${t('We don’t need this')}</button>`;

// ---------- stock ----------
function stockRow(r) {
  const lasts = r.perDay ? r.have / r.perDay : 0;
  const status = [
    r.done ? t('{amount}, enough', { amount: amount(r.have, r.unit) }) : t('{have} of {need}', { have: qty(r.have), need: amount(r.need, r.unit) }),
    !r.kcal && r.perDay && !r.done && lasts >= 1 && t('lasts {days}', { days: inDays(Math.floor(lasts + 1e-9)) }),
    r.exp && t('expires {date}', { date: short(r.exp) }),
  ].filter(Boolean).join(', ');
  const per = r.packName ? t('Price for 1 {pack}', { pack: t(r.packName) }) : r.unit ? t('Price per {unit}', { unit: units[r.unit] || t(r.unit) }) : t('Price each');
  return `<li class="row" data-id="${r.id}">
    <div class="row__top"><div><h3>${mark(t(r.name), r.done)}</h3><p class="row__need">${status}</p></div>
    ${stepper(`h-${r.id}`, r.have, t('{name} you have', { name: t(r.name) }), units[r.unit] || (r.unit && t(r.unit)), 'have')}</div>
    <details${open.has(r.id) ? ' open' : ''}><summary id="s-${r.id}">${r.expires ? t('Expiry, price and tips') : r.free ? t('Tips') : t('Price and tips')}</summary>
      <div class="more"><p>${esc(t(r.why))}</p>
      ${r.expires ? `<label class="field">${t('Earliest expiry date')}<input type="date" id="e-${r.id}" data-set="exp" value="${r.exp}"></label>` : ''}
      ${r.id === 'water' ? `<button type="button" class="btn btn--quiet" id="filled" data-act="filled">${t('I filled it myself today')}</button>` : ''}
      ${r.free ? '' : priceField(r, per)}
      ${r.id === 'water' ? '' : notNeeded(r.id)}</div></details></li>`;
}

const MONEY = {
  cash: () => [t('Cash at home'), t('In small bills, somewhere safe and dry. Count the cash in your go bag too. ATMs, GCash and card machines stop when power and signal do.')],
  bank: () => [t('Money in the bank'), t('For repairs, hospital bills or lost income afterwards. Count e-wallets here too.')],
};
function moneyGroup() {
  const box = (id, value, name, spoken = name) => `<label class="field">${name}<span class="peso"><input id="money-${id}" data-set="money" inputmode="decimal" autocomplete="off" placeholder="0" value="${value || ''}" aria-label="${spoken}"></span></label>`;
  const row = (r) => {
    const [name, why] = MONEY[r.id]();
    const status = !r.need ? '' : r.done ? t('{amount}, enough', { amount: peso(r.have) }) : t('{have} of {need}', { have: peso(r.have), need: peso(r.need) });
    return `<li class="row money" data-id="${r.id}"><h3>${mark(name, r.done)}</h3>${status ? `<p class="row__need">${status}</p>` : ''}${box(r.id, r.have, t('How much you have'), `${name}: ${t('How much you have')}`)}<p class="src">${why}</p></li>`;
  };
  return `<section class="group" id="money"><h2>${t('Money')}</h2>
    <p class="intro">${t('This does not change your day count, which assumes the shops are closed.')}</p>
    <ul><li class="row money" data-id="month">${box('month', state.money.month, t('What your home spends in a month'))}${state.money.month ? '' : `<p class="src">${t('Enter this to see how much to keep.')}</p>`}</li>${money(state).map(row).join('')}</ul>
    <p class="src">${t('The goals are {days} of spending in cash and 3 months in the bank. Start small and add a little each payday. These amounts stay in this browser and in any copy you save.', { days: inDays(state.days) })}</p></section>`;
}

function viewStock() {
  const rows = stock(state);
  const warn = expiring(state, today);
  const mine = new Set(state.meds.map((m) => m.id));
  return `${warn.length ? `<section class="warn"><h2>${t('Use and replace')}</h2><ul>${warn.map((w) => { const v = { name: `<b>${label(mine.has(w.id) ? w.name : t(w.name))}</b>`, date: short(w.exp) }; return `<li>${w.past ? t('{name} expired {date}', v) : t('{name} expires {date}', v)}</li>`; }).join('')}</ul></section>` : ''}
    <p class="intro">${t('Enter what is already at home. The amounts are for {days} and the people you entered.', { days: inDays(state.days) })}</p>
    ${GROUPS.map(([g, name]) => {
      const list = rows.filter((r) => r.group === g && !r.off);
      return list.length ? `<section class="group"><h2>${t(name)}</h2><ul>${list.map(stockRow).join('')}</ul></section>` : '';
    }).join('')}
    ${moneyGroup()}
    ${leftOut(rows.filter((r) => r.off))}`;
}

// ---------- go bag ----------
const times = (n) => (n > 1 ? ` <span class="times">× ${n}</span>` : '');
function viewBag() {
  const rows = bag(state);
  const list = rows.filter((r) => !r.off);
  const kg = (list.reduce((sum, r) => sum + r.weight, 0) / 1000).toFixed(1);
  const { adults } = state.home;
  const each = (kg / adults).toFixed(1);
  return `<p class="intro">${t('What to grab if you have to leave in five minutes. Keep it by the door, where anyone can reach it.')}</p>
    <p class="tally"><b>${t('{done} of {total} packed.', { done: list.filter((r) => r.done).length, total: list.length })}</b>
      ${adults > 1 ? t('Full, it weighs about {kg} kg, or {each} kg for each adult.', { kg, each }) : t('Full, it weighs about {kg} kg.', { kg })}
      ${each > 10 ? t('That is heavy to walk with. Give older children their own clothes and water to carry, or pack less.') : ''}</p>
    ${BAG_GROUPS.map(([g, name]) => {
      const part = list.filter((r) => r.group === g);
      return part.length ? `<section class="group"><h2>${t(name)}</h2><ul>${part.map((r) => `<li class="row" data-id="${r.id}">
        <label class="check"><input type="checkbox" id="k-${r.id}" data-set="packed"${r.done ? ' checked' : ''}><span>${mark(t(r.name), r.done)}${times(r.n)}</span></label>
        <details${open.has(r.id) ? ' open' : ''}><summary id="s-${r.id}">${r.src ? t('Price and tips') : t('Tips')}</summary><div class="more"><p>${esc(t(r.why))}</p>${r.src ? priceField(r, t('Price each')) : ''}
        ${notNeeded(r.id)}</div></details></li>`).join('')}</ul></section>` : '';
    }).join('')}
    ${leftOut(rows.filter((r) => r.off))}`;
}

// ---------- shopping ----------
// Medicines and things people added keep the name they typed. The rest is translated.
const nameOf = (r) => (['med', 'own'].includes(r.kind) ? r.name : t(r.name));
const buyText = (r) => {
  const name = nameOf(r);
  if (r.kind === 'bag') return t('{name}, for the go bag', { name: `${name}${r.n > 1 ? ` × ${r.n}` : ''}` });
  if (r.kind !== 'stock') return `${name}${r.packs > 1 ? ` × ${r.packs}` : ''}`;
  return r.pack > 1 || r.unit === 'kg' ? `${name}: ${counted(r.packs, r.packName, r.packName === 'pack of 10' ? 'packs of 10' : `${r.packName}s`)}` : `${name}${r.packs > 1 ? ` × ${r.packs}` : ''}`;
};
const cost = (r) => (r.each ? peso(r.cost) : t('No price'));
let lastList = null;

function viewBuy() {
  const s = shopping(state);
  lastList = s;
  const all = !s.now.length && !s.later.length;
  const after = structuredClone(state);
  for (const r of s.now) bought(after, r);
  const was = cover(state).days;
  const will = cover(after).days;
  const row = (r, now) => `<li data-id="${r.id}"><span>${label(buyText(r))}</span><b>${cost(r)}</b>${now ? `<button type="button" class="btn" id="got-${r.id}" data-act="got" aria-label="${t('Got it: {name}', { name: esc(nameOf(r)) })}">${t('Got it')}</button>` : ''}</li>`;
  return `<div class="budget"><label class="field">${t('What you can spend this payday')}<span class="peso peso--big"><input id="budget" data-set="budget" inputmode="decimal" autocomplete="off" value="${state.budget}"></span></label>
      ${state.spent ? `<p>${t('{spent} spent, {left} left.', { spent: peso(state.spent), left: peso(s.left + s.nowCost) })} <button type="button" class="link" id="payday" data-act="payday">${t('Start a new payday')}</button></p>` : ''}</div>
    ${all ? `<p class="intro">${t('You have everything on your list. Check the dates on food and water every few months, and replace what you use.')}</p>` : ''}
    ${s.now.length ? `<section class="group"><h2>${t('Buy now, {cost}', { cost: peso(s.nowCost) })}</h2>${will > was ? `<p class="intro">${t('Your home would go from {was} to {will}.', { was: inDays(was), will: inDays(will) })}</p>` : ''}<ul class="buy">${s.now.map((r) => row(r, true)).join('')}</ul>
      <button type="button" class="btn btn--main" id="copy" data-act="copy">${navigator.share ? t('Share this list') : t('Copy this list')}</button></section>`
    : all ? '' : `<p class="intro">${t('Nothing on the list fits {left}. The next thing to save for is {name}, {cost}.', { left: peso(s.left), name: esc(nameOf(s.later[0]).toLowerCase()), cost: peso(s.later[0].each) })}</p>`}
    ${s.later.length ? `<section class="group"><h2>${t('Next time, {cost}', { cost: peso(s.laterCost) })}</h2><p class="intro">${t('In the order it helps most.')}</p><ul class="buy">${s.later.map((r) => row(r, false)).join('')}</ul></section>` : ''}
    <p class="src">${t('Prices are a guide. Change any of them under the item in Stock or Go bag.')}</p>`;
}

// ---------- buy once ----------
const WHERE = [['house', 'For the house'], ['bag', 'For the go bag'], ['own', 'Added by you']];
const onceName = (r) => (r.where === 'own' ? r.name : t(r.name));

function viewOnce() {
  const { rows, done, cost: total } = onceList(state);
  const row = (r) => `<li class="once" data-id="${r.id}"><label class="check"><input type="checkbox" id="o-${r.id}" data-set="once"${r.done ? ' checked' : ''}><span>${mark(onceName(r), r.done)}${times(r.n)}</span></label>
    <b>${r.done ? '' : cost(r)}</b>${r.where === 'own' ? `<button type="button" class="link" id="delo-${r.id}" data-act="delown" aria-label="${t('Remove {name}', { name: esc(r.name) })}">${t('Remove')}</button>` : ''}</li>`;
  return `<p class="intro">${t('Things you buy one time and keep. Tick what you already have.')}</p>
    <p class="tally"><b>${t('{done} of {total} ticked.', { done, total: rows.length })}</b> ${total ? t('The rest costs about {cost}.', { cost: peso(total) }) : ''}</p>
    ${WHERE.map(([w, name]) => {
      const part = rows.filter((r) => r.where === w);
      return part.length ? `<section class="group"><h2>${t(name)}</h2>${w === 'bag' ? `<p class="intro">${t('Ticking one also marks it as packed.')}</p>` : ''}<ul>${part.map(row).join('')}</ul></section>` : '';
    }).join('')}
    <section class="group"><h2>${t('Add something')}</h2><form id="ownform" class="medform" novalidate>
      <label class="field">${t('What to buy')}<input id="own-name" autocomplete="off" maxlength="60" placeholder="${t('Water filter')}"></label>
      <label class="field">${t('Price, if you know it')}<span class="peso"><input id="own-price" inputmode="decimal" autocomplete="off"></span></label>
      <p class="err" id="own-err" role="alert"></p>
      <button class="btn">${t('Add to the list')}</button></form></section>
    ${done < rows.length ? `<button type="button" class="btn btn--main" id="copyonce" data-act="copyOnce">${navigator.share ? t('Share what is left') : t('Copy what is left')}</button>` : ''}
    <p class="src">${t('These are also in To buy, where they are fitted into each payday. Change prices under the item in Stock or Go bag.')}</p>`;
}

// ---------- household ----------
const WHO = [['adults', 'Adults and teens'], ['children', 'Children, 1 to 12'], ['babies', 'Babies under 1'], ['dogs', 'Dogs'], ['cats', 'Cats']];

function viewHome() {
  const med = (m) => `<li class="row" data-id="${m.id}"><div class="row__top"><div><h3>${mark(m.name, m.have / m.perDay >= state.days)}</h3><p class="row__need">${[t('{n} a day', { n: qty(m.perDay) }), t('lasts {days}', { days: inDays(Math.floor(m.have / m.perDay + 1e-9)) }), m.exp && t('expires {date}', { date: short(m.exp) })].filter(Boolean).join(', ')}</p></div>
    ${stepper(`m-${m.id}`, m.have, t('{name} you have', { name: m.name }), t('pieces'), 'med')}</div><button type="button" class="link" id="del-${m.id}" data-act="delmed" aria-label="${t('Remove {name}', { name: esc(m.name) })}">${t('Remove')}</button></li>`;
  return `<section class="group"><h2>${t('Who lives with you?')}</h2><ul>${WHO.map(([k, name]) => `<li class="row" data-id="${k}"><div class="row__top"><h3>${t(name)}</h3>${stepper(`w-${k}`, state.home[k], t(name), '', 'who')}</div></li>`).join('')}</ul></section>
    <fieldset class="group"><legend>${t('How many days do you want to be ready for?')}</legend><div class="seg">${[3, 7, 14].map((d) => `<label><input type="radio" name="days" id="d-${d}" data-set="days" value="${d}"${state.days === d ? ' checked' : ''}><span>${inDays(d)}</span></label>`).join('')}</div>
      <p class="src">${t('Three days is the least to aim for, and two weeks is best. A week is a good middle.')}</p></fieldset>
    <fieldset class="group"><legend>${t('What can happen where you live?')}</legend><ul>${RISKS.map((r) => `<li class="row"><label class="check"><input type="checkbox" id="r-${r.id}" data-set="risk" value="${r.id}"${state.risks.includes(r.id) ? ' checked' : ''}><span>${t(r.name)}</span></label></li>`).join('')}</ul></fieldset>
    ${state.started ? '' : `<button type="button" class="btn btn--main" id="begin" data-act="begin">${t('Make my list')}</button>`}
    ${!state.started ? '' : `<section class="group"><h2>${t('Medicines someone takes every day')}</h2>
      ${state.meds.length ? `<ul>${state.meds.map(med).join('')}</ul>` : ''}
      <form id="medform" class="medform" novalidate>
        <label class="field field--wide">${t('Medicine')}<input id="med-name" autocomplete="off" maxlength="60" placeholder="Losartan 50 mg"></label>
        <label class="field">${t('Pieces a day')}<input id="med-day" inputmode="decimal" autocomplete="off" value="1"></label>
        <label class="field">${t('Pieces you have')}<input id="med-have" inputmode="decimal" autocomplete="off" value="0"></label>
        <label class="field">${t('Price each, if you know it')}<span class="peso"><input id="med-price" inputmode="decimal" autocomplete="off"></span></label>
        <label class="field">${t('Expiry date')}<input type="date" id="med-exp"></label>
        <p class="err" id="med-err" role="alert"></p>
        <button class="btn">${t('Add medicine')}</button>
      </form>
      <p class="src">${t('Ask your doctor or pharmacist how to keep a spare supply.')}</p></section>
    <section class="group"><h2>${t('Keep a copy')}</h2><p class="intro">${t('Your list is saved only in this browser. Save a copy before you change phones or clear your browser.')}</p>
      <div class="btns"><button type="button" class="btn" id="export" data-act="export">${t('Save a copy')}</button><button type="button" class="btn" id="import" data-act="import">${t('Restore a copy')}</button><button type="button" class="btn btn--quiet" id="reset" data-act="reset">${t('Erase everything')}</button></div>
      <input type="file" id="file" accept="application/json,.json" hidden></section>`}
    <section class="group about"><h2>${t('Where the numbers come from')}</h2>
      <ul>
        <li>${t('<b>Drinking water:</b> 4 litres a person each day. The {cdc} says at least a gallon (3.8 litres), for at least 3 days and 2 weeks if you can. Store more if someone is pregnant or sick, or in very hot weather.', { cdc: away('https://www.cdc.gov/water-emergency/about/how-to-create-and-store-an-emergency-water-supply.html', 'US CDC') })}</li>
        <li>${t('<b>Washing water:</b> 11 litres a person each day, which with the drinking water makes the 15 litres in the {sphere} that aid agencies use.', { sphere: away('https://spherestandards.org/wp-content/uploads/Sphere-Handbook-2018-EN.pdf', 'Sphere Handbook') })}</li>
        <li>${t('<b>Food:</b> 2,100 calories a person each day, the Sphere average for a whole group, children included. Calories per item are typical values, so check your labels.')}</li>
        <li>${t('<b>Pets:</b> 1 litre a day each is our estimate. Large dogs need more.')}</li>
        <li>${t('<b>Money:</b> {ready} says to keep some cash at home, enough for several days. 3 months in the bank is the low end of the usual advice to save 3 to 6 months of expenses. We found no official Philippine figure.', { ready: away('https://www.ready.gov/financial-preparedness', 'Ready.gov') })}</li>
        <li>${t('<b>Prices:</b> {dti} suggested retail prices from May 2026, and the {da} for rice in December 2026. Prices marked “our estimate” were not checked against an official list.', { dti: away('https://www.dti.gov.ph/dti-consumer-space/dti-latest-srps-basic-necessities-prime-commodities', 'DTI'), da: away('https://eagri.e.gov.ph/prices', 'Department of Agriculture') })}</li>
      </ul></section>`;
}

// ---------- drawing ----------
const VIEWS = { stock: viewStock, bag: viewBag, buy: viewBuy, once: viewOnce, home: viewHome, plan: () => viewPlan(state), guide: () => viewGuide(state, route()[1]), alerts: viewAlerts };
const NAMES = { stock: 'Stock', bag: 'Go bag', buy: 'To buy', once: 'Buy once', home: 'Household', plan: 'Family plan', guide: 'Guide', alerts: 'Alerts' };
const KEEP = ['med-name', 'med-day', 'med-have', 'med-price', 'med-exp', 'con-name', 'con-phone', 'own-name', 'own-price']; // half-typed forms
let waiting = false;
function draw() {
  const at = tab();
  waiting = false;
  // The browser reports an opened item a moment late, so read what is open now or a redraw would close it.
  for (const d of $('main').querySelectorAll('[data-id] > details')) if (d.open) open.add(idOf(d)); else open.delete(idOf(d));
  const active = document.activeElement?.id;
  const typed = KEEP.map((id) => [$(id), id]).filter(([el]) => el).map(([el, id]) => [id, el.value]);
  drawLeaf();
  $('sub').hidden = !SUPPLIES.includes(at);
  document.body.dataset.view = at;
  document.title = at === 'stock' || (at === 'home' && !state.started) ? t('Prepper: how many days could your home last?') : `${(at === 'guide' && pageName(route()[1])) || t(NAMES[at])}, Prepper`;
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const a of document.querySelectorAll('#tabs a, #sub a')) { if (a.dataset.tab === at || (a.dataset.tab === 'supplies' && SUPPLIES.includes(at))) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  $('main').innerHTML = (saveFailed ? `<p class="note" role="alert">${t('This browser is not letting the page save. Your list will be gone when you close it. Private browsing or full storage is the usual cause.')}</p>` : '') + VIEWS[at]();
  for (const [id, v] of typed) if ($(id)) $(id).value = v;
  if (active && active !== 'main') {
    const el = $(active);
    if (el && !el.disabled) el.focus({ preventScroll: true });
    else if (/-dn$/.test(active)) $(active.replace(/-dn$/, '-up'))?.focus({ preventScroll: true });
    else if (/^(got|off|back|del|delc|delo)-/.test(active)) $('main').focus({ preventScroll: true });
  }
}
const commit = () => { save(); draw(); };

// Typing in a box and then tapping a button sends "change" before the tap lands. Drawing at once
// would replace the button under the finger and the tap would be lost, so wait until it is over.
// A date typed by hand sends "change" on every digit of the year, so that waits until the box is left.
let pressing = false;
let typingDate = false;
const flush = () => setTimeout(() => { if (waiting && !pressing && !typingDate) draw(); });
const commitSoon = () => { save(); waiting = true; flush(); };
addEventListener('pointerdown', () => { pressing = true; }, true);
for (const type of ['pointerup', 'pointercancel', 'keydown']) addEventListener(type, (e) => { pressing = false; if (type === 'keydown') typingDate = e.target.type === 'date'; flush(); }, true);
addEventListener('focusout', () => { typingDate = false; flush(); }, true);

const refresh = () => { if (tab() === 'alerts' && isStale()) loadNow(() => tab() === 'alerts' && draw()); };

let undo = null;
let timer;
function toast(text, before) {
  undo = before || null;
  $('toast').innerHTML = `<span>${esc(text)}</span>${undo ? `<button type="button" id="undo">${t('Undo')}</button>` : ''}`;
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

async function send(text, done) {
  if (navigator.share) {
    try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(text); toast(done); } catch { toast(t('This browser blocked copying. Take a screenshot instead.')); }
}
const fillPrint = () => { $('print-area').innerHTML = tab() === 'plan' ? printPlan(state, today) : ''; };
addEventListener('beforeprint', fillPrint);

const actions = {
  begin() { state.started = true; history.replaceState(null, '', '#stock'); commit(); scrollTo(0, 0); $('main').focus({ preventScroll: true }); },
  off(id) { const before = JSON.stringify(state); state.off[id] = true; document.querySelector(`[data-id="${id}"] > details`).open = false; commit(); toast(t('Left out. It is at the bottom of this list.'), before); },
  back(id) { delete state.off[id]; commit(); },
  filled() { state.exp.water = addMonths(today, 6); commit(); toast(t('Replace it by {date}.', { date: short(state.exp.water) })); },
  got(id) {
    const row = lastList.now.find((r) => r.id === id);
    if (!row) return;
    const before = JSON.stringify(state);
    bought(state, row);
    commit();
    const name = nameOf(row);
    toast(row.kind === 'bag' ? t('{name}: marked as packed.', { name }) : row.kind === 'own' ? t('{name}: ticked.', { name }) : t('{name}: added to your stock.', { name }), before);
  },
  payday() { state.spent = 0; commit(); $('budget').focus(); },
  copy() {
    send([t('To buy, {cost}', { cost: peso(lastList.nowCost) }), ...lastList.now.map((r) => `- ${buyText(r)}${r.each ? `, ${peso(r.cost)}` : ''}`)].join('\n'), t('List copied.'));
  },
  copyOnce() {
    const { rows, cost: total } = onceList(state);
    send([t('To buy once, {cost}', { cost: peso(total) }), ...rows.filter((r) => !r.done).map((r) => `- ${onceName(r)}${r.left > 1 ? ` × ${r.left}` : ''}${r.each ? `, ${peso(r.cost)}` : ''}`)].join('\n'), t('List copied.'));
  },
  delown(id) { const before = JSON.stringify(state); state.own = state.own.filter((o) => o.id !== id); commit(); toast(t('Removed.'), before); },
  sharePlan() { send(familyText(state), t('Plan copied. Paste it in your family group chat.')); },
  print() { fillPrint(); window.print(); },
  delcontact(id) { const before = JSON.stringify(state); state.family.others = state.family.others.filter((o) => o.id !== id); commit(); toast(t('Number removed.'), before); },
  jump(id, b) { const h = $(b.dataset.to); h.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); h.focus({ preventScroll: true }); },
  again() { loadNow(() => tab() === 'alerts' && draw()); },
  delmed(id) { const before = JSON.stringify(state); state.meds = state.meds.filter((m) => m.id !== id); commit(); toast(t('Medicine removed.'), before); },
  export() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' }));
    a.download = `prepper-${today}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  },
  import() { $('file').click(); },
  reset() { const before = JSON.stringify(state); state = blank(); open.clear(); commit(); scrollTo(0, 0); toast(t('Everything erased.'), before); },
};

document.addEventListener('click', (e) => {
  if (e.target.id === 'undo' && undo) {
    state = normalize(JSON.parse(undo));
    commit();
    toast(t('Undone.'));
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
  } else actions[act](id, b);
});

document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'file') return restore(el);
  const kind = el.dataset.set;
  if (!kind) return;
  const id = idOf(el);
  if (['have', 'med', 'who'].includes(kind)) { const n = typedNumber(el.value); if (n !== null) setAmount(kind, id, () => n); }
  if (kind === 'price') { const n = typedNumber(el.value); if (el.value.trim() === '') delete state.price[id]; else if (n !== null) state.price[id] = n; }
  if (kind === 'exp') { if (isDate(el.value)) state.exp[id] = el.value; else delete state.exp[id]; }
  if (kind === 'money') { const n = typedNumber(el.value, MOST); if (n !== null) state.money[id] = n; }
  if (kind === 'budget') { const n = typedNumber(el.value, 999999); if (n !== null) state.budget = n; }
  if (kind === 'packed') { if (el.checked) state.bag[id] = true; else delete state.bag[id]; }
  if (kind === 'once') tickOnce(state, id, el.checked);
  if (kind === 'days') state.days = Number(el.value);
  if (kind === 'risk') state.risks = RISKS.map((r) => r.id).filter((r) => (r === el.value ? el.checked : state.risks.includes(r)));
  commitSoon();
});

// The family plan saves on every letter and never redraws while someone is typing.
document.addEventListener('input', (e) => {
  if (!e.target.dataset.fam) return;
  const [field, id] = e.target.dataset.fam.split('.');
  const { value } = e.target;
  if (!id) state.family[field] = value;
  else if (value.trim()) state.family[field][id] = value;
  else delete state.family[field][id];
  state.family.at = today;
  const before = saveFailed;
  save();
  if (saveFailed && !before) toast(t('This browser is not letting the page save.'));
});

document.addEventListener('focusin', (e) => { if (e.target.matches('.step input, .peso input')) e.target.select(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input[data-set]:not([type])')) e.target.blur(); });

document.addEventListener('submit', (e) => {
  if (e.target.id === 'conform') return addContact(e);
  if (e.target.id === 'ownform') return addOwn(e);
  if (e.target.id !== 'medform') return;
  e.preventDefault();
  const name = $('med-name').value.trim();
  const perDay = typedNumber($('med-day').value, 50);
  const fail = (text, field) => { $('med-err').textContent = text; $(field).focus(); };
  if (!name) return fail(t('Enter the name of the medicine.'), 'med-name');
  if (!perDay) return fail(t('Enter how many pieces a day, such as 1 or 0.5.'), 'med-day');
  if (state.meds.length >= 40) return fail(t('The list holds 40 medicines. Remove one first.'), 'med-name');
  state.meds.push({ id: `m-${Date.now().toString(36)}`, name, perDay: Math.max(0.1, perDay), have: typedNumber($('med-have').value) || 0, price: typedNumber($('med-price').value) || 0, exp: $('med-exp').value });
  e.target.reset();
  commit();
  $('med-name').focus();
  toast(t('{name} added.', { name }));
});

function addContact(e) {
  e.preventDefault();
  const [name, phone] = [$('con-name').value.trim(), $('con-phone').value.trim()];
  const fail = (text, field) => { $('con-err').textContent = text; $(field).focus(); };
  if (!name) return fail(t('Enter a name.'), 'con-name');
  if (!phone) return fail(t('Enter a number.'), 'con-phone');
  if (state.family.others.length >= 20) return fail(t('The list holds 20 numbers. Remove one first.'), 'con-name');
  state.family.others.push({ id: `c-${Date.now().toString(36)}`, name, phone });
  state.family.at = today;
  e.target.reset();
  commit();
  $('con-name').focus();
  toast(t('{name} added.', { name }));
}

function addOwn(e) {
  e.preventDefault();
  const name = $('own-name').value.trim();
  const fail = (text) => { $('own-err').textContent = text; $('own-name').focus(); };
  if (!name) return fail(t('Enter what to buy.'));
  if (state.own.length >= 60) return fail(t('The list holds 60 things. Remove one first.'));
  state.own.push({ id: `o-${Date.now().toString(36)}`, name, price: typedNumber($('own-price').value) || 0, done: false });
  e.target.reset();
  commit();
  $('own-name').focus();
  toast(t('{name} added.', { name }));
}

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
    toast(t('Copy restored.'), before);
  } catch { toast(t('That file is not a Prepper copy. Look for one named prepper-, a date, and .json.')); }
}

addEventListener('hashchange', () => { if (location.hash === '#main') return; draw(); scrollTo(0, 0); $('main').focus({ preventScroll: true }); refresh(); });
// Another tab changed the list, or the page was left open past midnight.
addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { try { state = normalize(JSON.parse(e.newValue)); draw(); } catch {} } });
document.addEventListener('visibilitychange', () => { const now = ymd(new Date()); if (document.hidden) return; if (now !== today) { today = now; draw(); } refresh(); });

// The language button names the language it switches to.
const lang = $('lang');
const drawLang = () => {
  lang.textContent = isTaglish() ? 'English' : 'Taglish';
  lang.lang = isTaglish() ? 'en' : 'fil';
  document.documentElement.lang = isTaglish() ? 'fil' : 'en-PH';
};
lang.addEventListener('click', () => {
  setTaglish(!isTaglish());
  try { localStorage.setItem(LANG, isTaglish() ? 'tl' : 'en'); } catch {}
  $('toast').classList.remove('toast--on');
  $('toast').textContent = '';
  drawLang();
  draw();
  $('print-area').textContent = ''; // filled again, in this language, when someone prints
});
drawLang();
draw();
refresh();

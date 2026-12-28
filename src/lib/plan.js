// The sums behind the planner: how much a home needs, how long its stock lasts, what to buy next.
// No page code here, so test/plan.test.js can check it directly.
import { ITEMS, BAG, RISKS, KCAL, eaters, people, pets } from './items.js';
import { t } from './lang.js';

export const KEY = 'prepper-v1';
const EPS = 1e-9;
export const MOST = 99999999; // the largest peso amount someone can enter under Money
export const BANK_MONTHS = 3; // the low end of the usual 3 to 6 months of expenses

export const blank = () => ({
  v: 1,
  started: false,
  home: { adults: 2, children: 2, babies: 0, dogs: 0, cats: 0 },
  days: 7,
  risks: ['typhoon', 'quake', 'outage'],
  have: {}, exp: {}, price: {}, off: {}, bag: {},
  meds: [],
  own: [], // things the person added to the Buy once list
  budget: 500,
  spent: 0,
  money: { month: 0, cash: 0, bank: 0 }, // what the home spends in a month, cash at home, money in the bank
  family: { near: '', far: '', evac: '', route: '', kin: '', notes: '', numbers: {}, jobs: {}, others: [], at: '' },
});

// The family plan. `id` is what people's answers are saved under, so never rename one.
export const PLACES = [
  { id: 'near', name: 'Right outside the home', hint: 'For a fire or after an earthquake.', eg: 'The gate of the basketball court' },
  { id: 'far', name: 'If you cannot get home', hint: 'A place away from your street that everyone can walk to.', eg: 'Lola’s house, 12 Mabini St' },
  { id: 'evac', name: 'Your evacuation center', hint: 'Ask your barangay which one is yours, and if it takes pets.', eg: 'San Roque Elementary School' },
  { id: 'route', name: 'The way there, and a second way', hint: 'In case the first is flooded or blocked.', eg: 'Mabini St, or the back road past the chapel' },
];
export const NUMBERS = [
  { id: 'kin', name: 'Relative who lives far away' },
  { id: 'barangay', name: 'Barangay hall' },
  { id: 'rescue', name: 'City or town rescue office' },
  { id: 'health', name: 'Nearest hospital or health center' },
  { id: 'school', name: 'School or daycare', needs: 'children' },
  { id: 'electric', name: 'Electric company' },
  { id: 'water', name: 'Water company' },
];
export const JOBS = [
  { id: 'bag', name: 'Carry the go bag' },
  { id: 'kids', name: 'Take care of the children', needs: 'children' },
  { id: 'fetch', name: 'Fetch the children from school', needs: 'children' },
  { id: 'help', name: 'Help whoever cannot move alone' },
  { id: 'power', name: 'Turn off the main switch' },
  { id: 'gas', name: 'Close the gas tank' },
  { id: 'pets', name: 'Take the pets', needs: 'pets' },
  { id: 'last', name: 'Count everyone and lock the door' },
];
const wanted = (h) => (x) => !x.needs || (x.needs === 'pets' ? pets(h) : h.children + h.babies) > 0;
export const numbersFor = (s) => NUMBERS.filter(wanted(s.home));
export const jobsFor = (s) => JOBS.filter(wanted(s.home));

/** The plan as a message for the family group chat. Leaves out anything not filled in. */
export function familyText(s) {
  const f = s.family;
  const part = (title, lines) => (lines.length ? [title, ...lines, ''] : []);
  return [t('Our family emergency plan'), '',
    ...part(t('Where to meet'), PLACES.filter((p) => f[p.id]).map((p) => `- ${t(p.name)}: ${f[p.id]}`)),
    ...part(t('Numbers'), [`- ${t('Police, fire, ambulance, rescue')}: 911`, `- ${t('Red Cross')}: 143`,
      ...numbersFor(s).filter((n) => f.numbers[n.id] || (n.id === 'kin' && f.kin)).map((n) => `- ${n.id === 'kin' && f.kin ? t('{name}, our contact far away', { name: f.kin }) : t(n.name)}: ${f.numbers[n.id] || t('number not added')}`),
      ...f.others.map((o) => `- ${o.name}: ${o.phone}`)]),
    ...part(t('Who does what'), jobsFor(s).filter((j) => f.jobs[j.id]).map((j) => `- ${t(j.name)}: ${f.jobs[j.id]}`)),
    ...part(t('Health notes'), f.notes ? [f.notes] : []),
  ].join('\n').trim();
}

const num = (v, min, max, fallback) => {
  const n = typeof v === 'string' && v.trim() === '' ? NaN : Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
// A year such as 0002 is a date someone was still typing.
export const isDate = (s) => typeof s === 'string' && /^2\d{3}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const words = (v, max = 120) => (typeof v === 'string' ? v.slice(0, max) : '');
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

/** Turn anything (a saved copy, a restored file, junk) into a state that is safe to use. */
export function normalize(raw) {
  const b = blank();
  const r = obj(raw);
  const home = obj(r.home);
  for (const k of Object.keys(b.home)) b.home[k] = Math.round(num(home[k], k === 'adults' ? 1 : 0, 30, b.home[k]));
  b.started = r.started === true;
  if ([3, 7, 14].includes(r.days)) b.days = r.days;
  if (Array.isArray(r.risks)) b.risks = RISKS.map((x) => x.id).filter((id) => r.risks.includes(id));
  const ids = new Set([...ITEMS, ...BAG].map((i) => i.id));
  b.meds = (Array.isArray(r.meds) ? r.meds : []).slice(0, 40).filter((m) => m && typeof m.name === 'string' && m.name.trim()).map((m, i) => {
    const id = /^m-[a-z0-9]{1,20}$/.test(m.id) ? m.id : `m-${i}`;
    return { id, name: m.name.trim().slice(0, 60), perDay: num(m.perDay, 0.1, 50, 1), have: num(m.have, 0, 9999, 0), price: num(m.price, 0, 99999, 0), exp: isDate(m.exp) ? m.exp : '' };
  });
  b.own = (Array.isArray(r.own) ? r.own : []).slice(0, 60).map((o, i) => ({ id: /^o-[a-z0-9]{1,20}$/.test(o?.id) ? o.id : `o-${i}`, name: words(o?.name, 60).trim(), price: num(o?.price, 0, 99999, 0), done: o?.done === true })).filter((o, i, all) => o.name && all.findIndex((x) => x.id === o.id) === i);
  for (const id of ids) {
    const have = num(obj(r.have)[id], 0, 99999, 0);
    if (have) b.have[id] = have;
    const price = num(obj(r.price)[id], 0, 99999, null);
    if (price !== null) b.price[id] = price;
    if (isDate(obj(r.exp)[id])) b.exp[id] = r.exp[id];
    if (obj(r.off)[id]) b.off[id] = true;
    if (obj(r.bag)[id]) b.bag[id] = true;
  }
  b.budget = num(r.budget, 0, 999999, b.budget);
  b.spent = num(r.spent, 0, 999999, 0);
  for (const k of Object.keys(b.money)) b.money[k] = num(obj(r.money)[k], 0, MOST, 0);
  const f = obj(r.family);
  for (const k of ['near', 'far', 'evac', 'route', 'kin']) b.family[k] = words(f[k]);
  b.family.notes = words(f.notes, 400);
  for (const [k, list] of [['numbers', NUMBERS], ['jobs', JOBS]]) for (const { id } of list) { const v = words(obj(f[k])[id]); if (v) b.family[k][id] = v; }
  b.family.others = (Array.isArray(f.others) ? f.others : []).slice(0, 20).map((o, i) => ({ id: /^c-[a-z0-9]{1,20}$/.test(o?.id) ? o.id : `c-${i}`, name: words(o?.name, 60), phone: words(o?.phone, 40) })).filter((o) => o.name && o.phone);
  b.family.at = isDate(f.at) ? f.at : '';
  return b;
}

const applies = (item, s) => !item.risks || item.risks.some((r) => s.risks.includes(r));
const round = (n) => Math.round(n * 100) / 100;
const upTo = (n) => Math.ceil(n - EPS);

/** The home stock, one row per item this household needs. Rows left out by the person have `off`. */
export function stock(s) {
  return ITEMS.filter((i) => applies(i, s)).map((i) => {
    const perDay = i.daily ? i.daily(s.home) : 0;
    const need = i.daily ? upTo(perDay * s.days) : i.fixed(s.home, s.risks);
    const have = s.have[i.id] || 0;
    return { ...i, perDay, need, have, step: i.step || 1, pack: i.pack || 1, price: s.price[i.id] ?? i.price, own: i.id in s.price, exp: s.exp[i.id] || '', off: !!s.off[i.id], done: have >= need };
  }).filter((r) => r.need > 0);
}

export function bag(s) {
  return BAG.filter((i) => applies(i, s)).map((i) => {
    const n = i.qty(s.home);
    return { ...i, n, weight: n * i.grams, price: s.price[i.id] ?? i.price ?? 0, own: i.id in s.price, off: !!s.off[i.id], done: !!s.bag[i.id] };
  }).filter((r) => r.n > 0);
}

/**
 * Cash at home and money in the bank, each with how much to aim for. Cash covers the days the home
 * wants to be ready for, rounded up to ₱100. With no monthly spending entered there is no goal.
 * Money never adds to the days covered, because those assume the shops are shut.
 */
export function money(s) {
  const { month, cash, bank } = s.money;
  const row = (id, have, need) => ({ id, have, need, done: need > 0 && have >= need });
  return [row('cash', cash, month ? upTo(month / 30 * s.days / 100) * 100 : 0), row('bank', bank, month * BANK_MONTHS)];
}

/** Days each essential lasts. The home lasts only as long as the one that runs out first. */
export function cover(s) {
  const rows = stock(s);
  const water = rows.find((r) => r.id === 'water');
  const kcal = rows.reduce((t, r) => t + (r.kcal || 0) * r.have, 0);
  const parts = [
    { id: 'water', name: t('Drinking water'), days: water.have / water.perDay },
    { id: 'food', name: t('Food'), days: kcal / (KCAL * eaters(s.home)) },
  ];
  const formula = rows.find((r) => r.id === 'formula');
  if (formula && !formula.off) parts.push({ id: 'formula', name: t('Infant formula'), days: formula.have / formula.perDay });
  if (s.meds.length) {
    const first = s.meds.reduce((a, m) => (m.have / m.perDay < a.have / a.perDay ? m : a));
    parts.push({ id: 'meds', name: s.meds.length > 1 ? t('Medicine ({name} first)', { name: first.name }) : first.name, days: first.have / first.perDay });
  }
  for (const p of parts) p.whole = Math.floor(p.days + EPS);
  const least = parts.reduce((a, p) => (p.days < a.days - EPS ? p : a));
  return { parts, days: least.whole, least: least.id };
}

/**
 * What to buy, most useful first, split into what the budget covers now and what can wait.
 * Water, food, formula and medicine go one day at a time, so any amount of money adds whole
 * days before it buys gear: days 1 to 3, then core gear, the go bag, the remaining days, the rest.
 */
export function shopping(s) {
  const rows = stock(s).filter((r) => !r.off && !r.free);
  const food = cover(s).parts.find((p) => p.id === 'food').days;
  const queue = [];
  const add = (stage, r, packs, extra = {}) => { if (packs > 0) queue.push({ stage, id: r.id, kind: 'stock', name: r.name, unit: r.unit, pack: r.pack, packName: r.packName, each: r.price, packs, ...extra }); };
  const dayStage = (d) => (d <= 3 ? d : 20 + d);
  const byDay = (r, target, late) => {
    let bought = 0;
    for (let d = 1; d <= target; d++) {
      const packs = upTo(Math.max(0, (d === target && r.need ? r.need : r.perDay * d) - r.have) / r.pack);
      add(late && late >= d ? 50 : dayStage(d), r, packs - bought, r.extra);
      bought = Math.max(bought, packs);
    }
  };
  const gear = { core: 10, gear: 12, late: 40 };

  byDay(rows.find((r) => r.id === 'water') || { perDay: 0, have: 0, pack: 1 }, s.days);
  for (const m of s.meds) byDay({ id: m.id, name: m.name, unit: 'pc', pack: 1, perDay: m.perDay, need: upTo(m.perDay * s.days), have: m.have, price: m.price, extra: { kind: 'med' } }, s.days);
  for (const r of rows) {
    if (r.id === 'water') continue;
    if (r.kcal) byDay(r, s.days, food); // once the food already lasts a day, more variety for it can wait
    else if (r.stage === 'day') byDay(r, s.days);
    else add(gear[r.stage], r, upTo(Math.max(0, r.need - r.have) / r.pack));
  }
  for (const b of bag(s)) {
    if (b.off || b.done || !b.price) continue;
    queue.push({ stage: gear[b.stage] + 1, id: b.id, kind: 'bag', name: b.name, n: b.n, each: b.price * b.n, packs: 1 });
  }
  for (const o of s.own) if (!o.done) queue.push({ stage: gear.gear, id: o.id, kind: 'own', name: o.name, each: o.price, packs: 1 });
  queue.sort((a, b) => a.stage - b.stage); // stable, so the order above holds within a stage

  let left = Math.max(0, s.budget - s.spent);
  const now = new Map();
  const later = new Map();
  const put = (map, q, packs) => {
    const row = map.get(q.id) || { ...q, packs: 0, cost: 0 };
    row.packs += packs;
    row.cost = round(row.packs * q.each);
    map.set(q.id, row);
  };
  for (const q of queue) {
    const can = q.each > 0 ? Math.min(q.packs, Math.floor(left / q.each + EPS)) : q.packs;
    if (can) { put(now, q, can); left -= can * q.each; }
    if (q.packs > can) put(later, q, q.packs - can);
  }
  const sum = (m) => round([...m.values()].reduce((t, r) => t + r.cost, 0));
  return { now: [...now.values()], later: [...later.values()], nowCost: sum(now), laterCost: sum(later), left: round(Math.max(0, left)) };
}

/** Record a bought row from the shopping list. */
export function bought(s, row) {
  if (row.kind === 'bag') s.bag[row.id] = true;
  else if (row.kind === 'own') { const o = s.own.find((x) => x.id === row.id); if (o) o.done = true; }
  else if (row.kind === 'med') { const m = s.meds.find((x) => x.id === row.id); if (m) m.have = round(m.have + row.packs * row.pack); }
  else s.have[row.id] = round((s.have[row.id] || 0) + row.packs * row.pack);
  s.spent = round(s.spent + row.cost);
}

/** Things bought once and kept: gear for the house and the go bag, and what the person added. */
export function onceList(s) {
  const early = { core: 0, gear: 1, late: 2 };
  const row = (r, where, n, left) => ({ id: r.id, where, name: r.name, n, left, each: r.price, cost: round(left * r.price), done: !left, order: early[r.stage] ?? 0 });
  const rows = [
    ...stock(s).filter((r) => r.once && !r.off).map((r) => row(r, 'house', r.need, upTo(Math.max(0, r.need - r.have)))),
    ...bag(s).filter((r) => r.once && !r.off).map((r) => row(r, 'bag', r.n, r.done ? 0 : r.n)),
    ...s.own.map((o) => row(o, 'own', 1, o.done ? 0 : 1)),
  ].sort((a, b) => a.order - b.order);
  return { rows, done: rows.filter((r) => r.done).length, cost: round(rows.reduce((sum, r) => sum + r.cost, 0)) };
}

/** Tick or untick one row of that list. It changes the same stock and go bag as the other screens, but not the budget. */
export function tickOnce(s, id, on) {
  const row = onceList(s).rows.find((r) => r.id === id);
  if (!row) return;
  if (row.where === 'own') s.own.find((o) => o.id === id).done = on;
  else if (row.where === 'bag') { if (on) s.bag[id] = true; else delete s.bag[id]; }
  else if (on) s.have[id] = Math.max(row.n, s.have[id] || 0);
  else delete s.have[id];
}

// Dates are plain YYYY-MM-DD strings in the person's own time zone.
export const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const toDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return ymd(d); };
export const addMonths = (s, n) => {
  const d = toDate(s);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return ymd(d);
};

/** Stock and medicines that expired or will within `within` days, soonest first. */
export function expiring(s, today, within = 60) {
  const limit = addDays(today, within);
  const rows = [
    ...stock(s).filter((r) => !r.off && r.exp && r.have > 0).map((r) => ({ id: r.id, name: r.name, exp: r.exp })),
    ...s.meds.filter((m) => m.exp && m.have > 0).map((m) => ({ id: m.id, name: m.name, exp: m.exp })),
  ];
  return rows.filter((r) => r.exp <= limit).map((r) => ({ ...r, past: r.exp < today })).sort((a, b) => (a.exp < b.exp ? -1 : 1));
}

/** Three calendar weeks, Sunday first, starting with this one. */
export function calendar(today, days) {
  const start = addDays(today, -toDate(today).getDay());
  const last = addDays(today, days - 1);
  return Array.from({ length: 21 }, (_, i) => {
    const date = addDays(start, i);
    return { date, n: toDate(date).getDate(), sunday: i % 7 === 0, past: date < today, today: date === today, on: days > 0 && date >= today && date <= last };
  });
}

export { people, eaters, pets };

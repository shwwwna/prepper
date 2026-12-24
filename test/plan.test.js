import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, BAG, RISKS, GROUPS, BAG_GROUPS } from '../src/lib/items.js';
import { blank, normalize, stock, bag, cover, shopping, bought, expiring, calendar, addDays, addMonths, familyText, numbersFor, jobsFor, NUMBERS, JOBS } from '../src/lib/plan.js';

const homes = [
  { adults: 1, children: 0, babies: 0, dogs: 0, cats: 0 },
  { adults: 2, children: 2, babies: 0, dogs: 0, cats: 0 },
  { adults: 3, children: 1, babies: 1, dogs: 2, cats: 1 },
  { adults: 7, children: 5, babies: 2, dogs: 0, cats: 4 },
];
const every = (fn) => { for (const home of homes) for (const days of [3, 7, 14]) for (const risks of [[], RISKS.map((r) => r.id)]) fn({ ...blank(), home: { ...home }, days, risks }); };

test('item ids are unique and every item belongs to a real group and risk', () => {
  const ids = [...ITEMS, ...BAG].map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const i of ITEMS) assert.ok(GROUPS.some(([g]) => g === i.group), i.id);
  for (const i of BAG) assert.ok(BAG_GROUPS.some(([g]) => g === i.group), i.id);
  for (const i of [...ITEMS, ...BAG]) for (const r of i.risks || []) assert.ok(RISKS.some((x) => x.id === r), i.id);
});

test('a family of four needs 112 L of drinking water for a week', () => {
  assert.equal(stock(blank()).find((r) => r.id === 'water').need, 112);
});

test('having everything on the list lasts at least the days asked for', () => every((s) => {
  for (const r of stock(s)) s.have[r.id] = r.need;
  assert.ok(cover(s).days >= s.days, JSON.stringify([s.home, s.days, cover(s)]));
}));

test('the home lasts only as long as what runs out first', () => {
  const s = blank();
  s.have = { water: 48, rice: 50 };
  assert.equal(cover(s).days, 3);
  assert.equal(cover(s).least, 'water');
  s.meds = [{ id: 'm-a', name: 'Losartan', perDay: 1, have: 2, price: 0, exp: '' }];
  assert.equal(cover(s).days, 2);
  assert.equal(cover(s).least, 'meds');
});

test('buying the whole list finishes it, from any budget', () => every((s) => {
  s.budget = 1e6;
  const { now, later } = shopping(s);
  assert.equal(later.length, 0);
  for (const row of now) bought(s, row);
  s.spent = 0;
  assert.deepEqual(shopping(s).now, []);
  assert.ok(cover(s).days >= s.days);
}));

test('the list never goes over budget, and now + later is always the same total', () => every((s) => {
  s.budget = 1e6;
  const all = shopping(s).nowCost;
  for (const b of [0, 50, 500, 1234, 5000]) {
    s.budget = b;
    const r = shopping(s);
    assert.ok(r.nowCost <= b + 0.01);
    assert.ok(Math.abs(r.nowCost + r.laterCost - all) < 0.05);
  }
}));

test('a small budget buys a whole day of water and food before gear', () => {
  const s = blank();
  s.budget = 600;
  const { now } = shopping(s);
  for (const r of now) bought(s, r);
  assert.ok(cover(s).days >= 1, JSON.stringify(now));
});

test('money already spent is not offered again', () => {
  const s = blank();
  const row = shopping(s).now[0];
  bought(s, row);
  assert.ok(shopping(s).nowCost <= s.budget - row.cost + 0.01);
});

test('leaving an item out removes it from the shopping list', () => {
  const s = blank();
  s.budget = 1e6;
  s.off = { stove: true, 'b-radio': true };
  assert.ok(!shopping(s).now.some((r) => r.id === 'stove' || r.id === 'b-radio'));
});

test('risks change the list', () => {
  const ids = (risks) => [...stock({ ...blank(), risks }), ...bag({ ...blank(), risks })].map((r) => r.id);
  assert.ok(ids(['volcano']).includes('b-n95'));
  assert.ok(!ids(['typhoon']).includes('b-n95'));
  assert.ok(ids(['lanina']).includes('boots'));
});

test('damaged or hostile saved data becomes a safe state', () => {
  assert.deepEqual(normalize(null), blank());
  assert.deepEqual(normalize('x'), blank());
  const s = normalize({ home: { adults: 0, children: 'a', dogs: 1e9 }, days: 5, have: { water: -4, nope: 3, rice: '2' }, exp: { rice: 'soon' }, risks: ['volcano', 'aliens'], meds: [{ name: 'A', perDay: 0, id: '"><img>' }, null, { name: ' ' }] });
  assert.equal(s.home.adults, 1);
  assert.equal(s.home.children, 2);
  assert.equal(s.home.dogs, 30);
  assert.equal(s.days, 7);
  assert.deepEqual(s.have, { rice: 2 });
  assert.deepEqual(s.exp, {});
  assert.deepEqual(s.risks, ['volcano']);
  assert.equal(s.meds.length, 1);
  assert.equal(s.meds[0].id, 'm-0');
  assert.ok(s.meds[0].perDay > 0);
  assert.deepEqual(normalize(JSON.parse(JSON.stringify(s))), s);
});

test('expiry warnings cover the next 60 days and anything past, soonest first', () => {
  const s = blank();
  s.have = { rice: 1, sardines: 1, meat: 1 };
  s.exp = { rice: '2027-01-10', sardines: '2026-12-01', meat: '2027-06-01', noodles: '2026-12-01' };
  const r = expiring(s, '2026-12-24');
  assert.deepEqual(r.map((x) => [x.id, x.past]), [['sardines', true], ['rice', false]]);
});

test('dates cross months and years', () => {
  assert.equal(addDays('2026-12-24', 10), '2027-01-03');
  assert.equal(addMonths('2026-08-31', 6), '2027-02-28');
  const cal = calendar('2026-12-24', 3);
  assert.equal(cal[0].date, '2026-12-20');
  assert.deepEqual(cal.filter((c) => c.on).map((c) => c.n), [24, 25, 26]);
  assert.equal(calendar('2026-12-24', 0).filter((c) => c.on).length, 0);
});

test('the family plan survives being saved, and junk does not', () => {
  const s = blank();
  Object.assign(s.family, { near: 'Gate', kin: 'Tita Baby', notes: 'Asthma\nO+', at: '2026-12-24' });
  s.family.numbers.kin = '0917 555 0100';
  s.family.jobs.gas = 'Jun';
  s.family.others = [{ id: 'c-a1', name: 'Kuya Rey', phone: '0918 555 0101' }];
  assert.deepEqual(normalize(JSON.parse(JSON.stringify(s))), s);
  const junk = normalize({ family: { near: 5, notes: 'x'.repeat(999), numbers: { kin: {}, evil: '1' }, jobs: 'no', others: [null, { name: 'No number' }, { id: '"><b>', name: 'A', phone: '1' }], at: 'soon' } }).family;
  assert.equal(junk.near, '');
  assert.equal(junk.notes.length, 400);
  assert.deepEqual([junk.numbers, junk.jobs, junk.at], [{}, {}, '']);
  assert.deepEqual(junk.others, [{ id: 'c-2', name: 'A', phone: '1' }]);
});

test('the family plan asks only what fits the home', () => {
  const s = blank();
  s.home = { adults: 1, children: 0, babies: 0, dogs: 0, cats: 0 };
  const ids = [...numbersFor(s), ...jobsFor(s)].map((x) => x.id);
  for (const id of ['school', 'kids', 'fetch', 'pets']) assert.ok(!ids.includes(id), id);
  s.home = { adults: 1, children: 0, babies: 1, dogs: 0, cats: 2 };
  assert.equal(numbersFor(s).length + jobsFor(s).length, NUMBERS.length + JOBS.length);
});

test('the message for the group chat leaves out what is empty', () => {
  const s = blank();
  assert.equal(familyText(s), 'Our family emergency plan\n\nNumbers\n- Police, fire, ambulance, rescue: 911\n- Red Cross: 143');
  s.family.near = 'Gate'; s.family.kin = 'Tita Baby'; s.family.numbers.kin = '0917'; s.family.jobs.gas = 'Jun';
  const t = familyText(s);
  assert.match(t, /- Right outside the home: Gate/);
  assert.match(t, /- Tita Baby, our contact far away: 0917/);
  assert.match(t, /- Close the gas tank: Jun/);
  assert.ok(!t.includes('Health notes'));
});

test('a half-typed year is not kept as an expiry date', () => {
  const s = normalize({ exp: { rice: '0002-05-17', eggs: '2027-05-17' } });
  assert.equal(s.exp.rice, undefined);
});

// Uses the built app the way a person would, in a real browser. Run with `npm run check`.
import assert from 'node:assert/strict';
import { serve, browser } from './serve.mjs';
import { strings } from './strings.mjs';
import { TAGLISH } from '../src/lib/taglish.js';
import { AID } from '../src/lib/aid.js';
import { GUIDE } from '../src/lib/guide.js';

const site = await serve();
const b = await browser();
let failed = 0;
const errors = [];
const step = async (name, fn) => { try { await fn(); console.log(`ok    ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message.split('\n').slice(0, 6).join('\n      ')}`); } };

const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Manila', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
ctx.setDefaultTimeout(5000);
const p = await ctx.newPage();
p.on('pageerror', (e) => errors.push(String(e)));
p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
// The page redraws just after a tap ends, so give it a moment before reading it.
const settle = (page = p) => page.evaluate(() => new Promise((ok) => setTimeout(ok, 30)));
const text = async (sel) => { await settle(); return p.locator(sel).innerText(); };
const days = () => text('#days');
const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('prepper-v1')));
const go = async (name) => {
  if (['Stock', 'Go bag', 'To buy', 'Buy once'].includes(name)) { await p.locator('#tabs a', { hasText: 'Supplies' }).click(); await p.locator('#sub a', { hasText: name }).click(); } else await p.locator('#tabs a', { hasText: name }).click();
  await settle();
};
const hours = (h) => new Date(Date.now() + h * 3600e3).toISOString();
const answer = (more = {}) => ({ at: hours(0), pagasa: { ok: true, updated: hours(-2), missing: 0, alerts: [], ...more }, usgs: { ok: true, quakes: [{ mag: 5, place: '9 km SSE of Bukid, Philippines', time: hours(-30), depth: 204, url: '' }] } });

// Runs beside the other steps, because the offline worker waits 5 seconds before it tries again.
const release = (async () => {
  const at = await serve();
  const c = await b.newContext(); c.setDefaultTimeout(5000);
  const q = await c.newPage();
  const files = () => q.evaluate(async () => (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).length))).join());
  const old = '<!doctype html><title>Old</title><script type="module" src="/_astro/old.js"></script>';
  at.api.page = (worker) => worker && old; // the page is new, but the server the worker reaches is not
  await q.goto(at.url); await q.waitForTimeout(1500);
  const during = await files();
  at.api.page = null;
  await q.evaluate(() => navigator.serviceWorker.ready); // it tries again by itself
  const after = await files();
  at.api.page = () => old; // a newer page arrives, and its script never does
  await q.reload(); const title = await q.title(); const tabs = await q.locator('#tabs a').count();
  await c.close(); at.close();
  return { during, after, title, tabs };
})().catch((e) => ({ error: e.message }));

await p.goto(site.url);
await step('a first visit asks who lives at home', async () => {
  assert.equal(await days(), '?');
  assert.ok(await p.locator('#sub').isHidden());
  await p.click('#w-babies-up');
  await p.click('#w-babies-dn');
  await p.click('#begin');
  assert.equal(await days(), '0');
  assert.match(await text('#until'), /not added any drinking water or food/);
});
await step('typing a number and then tapping a button does both', async () => {
  await p.fill('#h-rice-in', '3'); await p.click('#h-sardines-up');
  assert.deepEqual((await saved()).have, { rice: 3, sardines: 1 });
  await p.fill('#h-rice-in', '4'); await p.press('#h-rice-in', 'Tab');
  await p.waitForFunction(() => document.activeElement.id === 'h-rice-up');
  await p.fill('#h-rice-in', '0'); await p.fill('#h-sardines-in', '0'); await p.locator('#h-sardines-in').blur();
  assert.deepEqual((await saved()).have, {});
});
await step('adding stock moves the day count and the calendar', async () => {
  await p.fill('#h-water-in', '48'); await p.press('#h-water-in', 'Enter');
  await p.fill('#h-rice-in', '10'); await p.press('#h-rice-in', 'Enter');
  assert.equal(await days(), '3');
  assert.equal(await p.locator('.cal__days .on').count(), 3);
  await p.click('#h-water-up');
  assert.equal(await p.inputValue('#h-water-in'), '54');
});
await step('the keyboard keeps its place after a change', async () => {
  await p.focus('#h-opener-up');
  await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'h-opener-up');
  await p.focus('#h-opener-dn');
  await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'h-opener-up');
});
await step('typing nonsense changes nothing', async () => {
  await p.fill('#h-water-in', 'abc'); await p.press('#h-water-in', 'Enter');
  await settle();
  assert.equal(await p.inputValue('#h-water-in'), '54');
});
await step('an item opened right after typing a number stays open', async () => {
  for (let i = 1; i <= 15; i++) {
    await p.fill('#h-soap-in', String(i)); await p.click('#s-soap'); await settle();
    assert.ok(await p.locator('[data-id=soap] details').evaluate((d) => d.open), `closed by itself on try ${i}`);
    await p.click('#s-soap'); await settle();
  }
  await p.fill('#h-soap-in', '0'); await p.locator('#h-soap-in').blur();
});
await step('an expiry date and your own price are kept', async () => {
  await p.click('#s-rice');
  await p.fill('#e-rice', '2020-01-01'); await p.locator('#e-rice').blur();
  assert.match(await text('.warn'), /Rice expired Jan 1, 2020/);
  await p.fill('#p-rice', '₱52'); await p.press('#p-rice', 'Enter');
  assert.equal((await saved()).price.rice, 52);
  assert.ok(await p.locator('#e-rice').isVisible(), 'details closed by itself');
});
await step('an expiry date can be typed by hand', async () => {
  await p.focus('#e-rice'); await p.keyboard.type('05172031', { delay: 20 }); await p.locator('#e-rice').blur();
  assert.equal((await saved()).exp.rice, '2031-05-17');
  assert.equal(await p.locator('.warn').count(), 0);
});
await step('leaving an item out can be undone', async () => {
  await p.click('#s-stove'); await p.click('#off-stove');
  assert.ok((await saved()).off.stove);
  await p.click('#undo');
  assert.ok(!(await saved()).off.stove);
});
await step('money at home and in the bank is saved, with a goal for each', async () => {
  const before = await days();
  assert.doesNotMatch(await text('#money'), /₱[\d,]+ of/);
  await p.fill('#money-month', '₱20,000'); await p.press('#money-month', 'Tab');
  await p.waitForFunction(() => document.activeElement.id === 'money-cash');
  await p.fill('#money-cash', '5000'); await p.press('#money-cash', 'Tab');
  await p.fill('#money-bank', '12,500.50'); await p.press('#money-bank', 'Enter'); await settle();
  assert.deepEqual((await saved()).money, { month: 20000, cash: 5000, bank: 12500.5 });
  const shown = await text('#money');
  assert.match(shown, /₱5,000, enough/); assert.match(shown, /of ₱60,000/);
  assert.equal(await days(), before);
  await p.fill('#money-bank', ''); await p.press('#money-bank', 'Enter'); await settle();
  assert.equal((await saved()).money.bank, 0);
});
await step('packing the go bag', async () => {
  await go('Go bag');
  await p.check('#k-b-cash');
  assert.match(await text('.tally'), /^1 of \d+ packed/);
});
await step('buying from the list adds to stock and uses the budget, and undo reverses it', async () => {
  await go('To buy');
  await p.fill('#budget', '2000'); await p.press('#budget', 'Enter');
  const before = await saved();
  const first = p.locator('.buy').first().locator('[data-act=got]').first();
  await first.click();
  assert.ok((await saved()).spent > 0);
  assert.match(await text('.budget'), /spent, ₱[\d,]+ left/);
  await p.click('#undo');
  assert.deepEqual(await saved(), before);
  await p.click('#copy');
  assert.match(await p.evaluate(() => navigator.clipboard.readText()), /^To buy, ₱[\d,]+\n- /);
});
await step('a medicine that runs out first sets the day count, and its name is shown as plain text', async () => {
  await go('Household');
  await p.click('#medform .btn');
  assert.match(await text('#med-err'), /Enter the name/);
  await p.fill('#med-name', '<img src=x onerror=alert(1)>');
  await p.fill('#med-have', '2');
  await p.click('#medform .btn');
  assert.equal(await p.locator('main img').count(), 0);
  assert.equal(await days(), '2');
  assert.match(await text('#until'), /Medicine runs out first/);
});
await step('the family plan saves as you type, and Tab moves on', async () => {
  await go('Plan');
  await p.click('#f-near');
  await p.keyboard.type('Gate of the court');
  assert.equal((await saved()).family.near, 'Gate of the court');
  await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'f-far');
  await p.fill('#f-kin', 'Tita Baby'); await p.fill('#f-n-kin', '0917 555 0100'); await p.fill('#f-j-gas', '<b>Jun</b>');
  await p.fill('#con-name', 'Kuya Rey'); await p.click('#conform .btn');
  assert.match(await text('#con-err'), /Enter a number/);
  await p.fill('#con-phone', '0918 555 0101'); await p.click('#conform .btn');
  assert.equal(await p.locator('a[href="tel:09185550101"]').count(), 1);
  await p.click('#share-plan');
  assert.match(await p.evaluate(() => navigator.clipboard.readText()), /Tita Baby, our contact far away: 0917 555 0100/);
});
await step('the plan prints with what was typed and lines for the rest', async () => {
  await p.evaluate(() => { window.print = () => { window.printed = true; }; });
  await p.click('#print');
  assert.ok(await p.evaluate(() => window.printed));
  const sheet = await p.locator('#print-area').evaluate((e) => e.textContent);
  assert.match(sheet, /Gate of the court/);
  assert.match(sheet, /<b>Jun<\/b>/);
  assert.ok(await p.locator('#print-area .fill').count() > 5);
  await p.emulateMedia({ media: 'print' });
  assert.ok(await p.locator('#print-area').isVisible() && await p.locator('.page').isHidden());
  for (const format of ['A4', 'Letter']) assert.equal((await p.pdf({ format })).toString('latin1').match(/\/Type\s*\/Page\b/g).length, 2, `${format} pages`);
  await p.emulateMedia({ media: 'screen' });
});
await step('the guide opens every hazard, and each step has a source link', async () => {
  await go('Guide');
  assert.equal(await p.locator('.menu a').count(), 6);
  assert.equal(await p.locator('.grid a').count(), AID.length);
  for (const id of ['typhoon', 'quake', 'volcano', 'outage', 'elnino', 'lanina']) {
    await p.click(`a[href="#guide/${id}"]`); await p.locator('#before').waitFor();
    const tips = await p.locator('.tip').count();
    assert.ok(tips > 8);
    assert.equal(await p.locator('.tip:has(.cite a[href^="https://"])').count(), tips);
    await p.click('.back'); await p.locator('.menu').first().waitFor();
  }
  await p.click('a[href="#guide/quake"]');
  await p.click('#to-during');
  await settle();
  assert.equal(await p.evaluate(() => document.activeElement.id), 'during');
  assert.equal(await p.title(), 'Earthquake and tsunami, Prepper');
});
await step('first aid: numbered steps, a 911 button where it counts, and sources', async () => {
  for (const a of AID) {
    await go('Guide'); await p.click(`.grid a[href="#guide/${a.id}"]`);
    await p.locator('h2.title', { hasText: a.name }).waitFor();
    assert.equal(await p.locator('.aid li').count(), a.parts.reduce((n, [, , lines]) => n + lines.length, 0));
    assert.equal(await p.locator('.call a[href="tel:911"]').count(), a.call ? 1 : 0);
    assert.ok(await p.locator('.about a[href^="https://"]').count() > 0);
  }
  await go('Guide'); await p.click('a[href="#guide/choking"]'); await p.click('.menu--links a');
  assert.equal(await text('h2.title'), 'Not breathing');
});
await step('buy once: tick, add your own, copy what is left', async () => {
  await go('Buy once');
  const before = await saved();
  await p.locator('label:has(#o-tarp)').click();
  await p.locator('label:has(#o-b-whistle)').click(); await settle();
  let s = await saved();
  assert.equal(s.have.tarp, 1); assert.equal(s.bag['b-whistle'], true); assert.equal(s.spent, before.spent);
  await p.click('#ownform .btn');
  assert.equal(await text('#own-err'), 'Enter what to buy.');
  await p.fill('#own-name', '<i>Water</i> filter'); await p.fill('#own-price', '1,250'); await p.click('#ownform .btn'); await settle();
  s = await saved();
  assert.deepEqual({ ...s.own[0], id: '' }, { id: '', name: '<i>Water</i> filter', price: 1250, done: false });
  assert.match(await text('main'), /<i>Water<\/i> filter\n₱1,250/);
  assert.match(await text('.tally'), /^2 of \d+ ticked/);
  await p.click('#copyonce'); await p.locator('#toast', { hasText: 'List copied' }).waitFor();
  const list = await p.evaluate(() => navigator.clipboard.readText());
  assert.match(list, /^To buy once, ₱[\d,]+\n/); assert.match(list, /- <i>Water<\/i> filter, ₱1,250/); assert.doesNotMatch(list, /Tarpaulin|Whistle/);
  await go('To buy'); assert.match(await text('main'), /<i>Water<\/i> filter/);
  await go('Go bag'); assert.ok(await p.isChecked('#k-b-whistle'));
  await go('Buy once');
  await p.click(`#delo-${s.own[0].id}`); await p.click('#undo'); await settle();
  assert.equal((await saved()).own.length, 1);
  await p.locator('label:has(#o-tarp)').click(); await p.locator('label:has(#o-b-whistle)').click(); await p.click(`#delo-${s.own[0].id}`); await settle();
  assert.deepEqual(await saved(), before);
});
await step('Taglish reaches every screen, and stays after a reload', async () => {
  // Sources keep their own titles. Any other English sentence that should have changed, as a pattern: {values} can be anything.
  const english = strings().filter((s) => TAGLISH[s] !== s && s.replace(/\{\w+\}/g, '').length > 6 && !/^\{[^}]+\}\W*$/.test(s)).map((s) => `^${s.replace(/<[^>]+>/g, '').replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\w+\}/g, '.+')}$`);
  const left = (where) => p.evaluate(([list, at]) => {
    const all = list.map((s) => new RegExp(s));
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, (n) => (n.parentElement.closest('script, style, noscript, .about a, .cite a') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
    const seen = [document.title.replace(/, Prepper$/, '')];
    while (walk.nextNode()) seen.push(walk.currentNode.data.trim());
    for (const e of document.querySelectorAll('[aria-label], [placeholder]')) seen.push(e.getAttribute('aria-label') || '', e.placeholder || '');
    return seen.filter((s) => s && all.some((re) => re.test(s))).map((s) => `${at}: ${s}`);
  }, [english, where]);
  site.api.now = answer();
  await go('Stock');
  assert.ok((await left('Stock')).length > 40, 'the check itself finds English');
  await p.click('#lang'); await settle();
  try {
  const found = [];
  const pages = ['stock', 'bag', 'buy', 'once', 'plan', 'guide', 'alerts', 'home', ...[...AID, ...GUIDE].map((x) => `guide/${x.id}`)];
  await p.setViewportSize({ width: 320, height: 640 });
  for (const at of pages) {
    await p.evaluate((h) => { location.hash = h; }, at); await settle();
    if (at === 'plan') await p.click('#print');
    if (at === 'alerts') await p.locator('#again', { hasText: 'I-check ulit' }).waitFor();
    found.push(...await left(at));
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${at} scrolls sideways`);
  }
  assert.deepEqual(found, []);
  assert.equal(await p.evaluate(() => document.documentElement.lang), 'fil');
  await p.reload(); await settle();
  assert.equal(await text('#lang'), 'English');
  } finally { await p.setViewportSize({ width: 390, height: 844 }); await p.click('#lang'); await settle(); }
  assert.equal(await text('#tabs a[data-tab=guide]'), 'Guide');
  assert.equal(await text('#tabs a[data-tab=home]'), 'Household');
});
await step('alerts: nothing in force, one in force, one unread, feed down, server down, old copy', async () => {
  const main = async (re) => { await p.locator('main', { hasText: re }).waitFor(); return text('main'); };
  const again = async (now) => { site.api.now = now; await p.click('#again'); await p.locator('#again', { hasText: 'Check again' }).waitFor(); };
  site.api.now = answer();
  await go('Alerts');
  assert.match(await main(/No flood advisory in force/), /5\.0\n9 km SSE of Bukid/);
  const flood = { id: 'x', event: 'General Flood Advisory (Moderate)', region: 'Region 13 (Caraga)', severity: 'Moderate', sent: hours(-1), expires: hours(11), areas: ['Surigao Del Sur', '<i>x</i>'], instruction: 'Take care.', detail: ['Rivers'] };
  await again(answer({ alerts: [flood] }));
  let t = await main(/General Flood Advisory/);
  assert.match(t, /Surigao Del Sur, <i>x<\/i>/);
  assert.doesNotMatch(t, /No flood advisory in force/);
  await again(answer({ missing: 2 }));
  t = await main(/2 alerts could not be opened/);
  assert.doesNotMatch(t, /No flood advisory in force/);
  await again({ ...answer(), pagasa: { ok: false } });
  t = await main(/feed did not answer/);
  assert.doesNotMatch(t, /No flood advisory in force/);
  // The last answer is two hours old and holds an alert that has since ended.
  await p.evaluate((n) => localStorage.setItem('prepper-now', JSON.stringify(n)), { ...answer({ alerts: [{ ...flood, expires: hours(-0.5) }] }), at: hours(-2) });
  site.api.now = null;
  errors.length = 0;
  await p.reload();
  t = await main(/Could not check for newer alerts/);
  assert.doesNotMatch(t, /General Flood Advisory|No flood advisory in force/);
  assert.ok(errors.every((e) => /500/.test(e))); errors.length = 0;
});
let file;
await step('save a copy, erase, restore', async () => {
  await go('Household');
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#export')]);
  file = await d.path();
  const before = await saved();
  await p.click('#reset');
  assert.equal(await days(), '?');
  await p.click('#undo');
  assert.deepEqual(await saved(), before);
  await p.click('#reset');
  await p.click('#begin'); await go('Household');
  await p.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  await p.locator('#toast', { hasText: 'not a Prepper copy' }).waitFor();
  await p.setInputFiles('#file', file);
  await p.locator('#toast', { hasText: 'Copy restored' }).waitFor();
  assert.deepEqual(await saved(), before);
});
await step('everything is still there after a reload, and with no signal', async () => {
  const before = await saved();
  await p.evaluate(() => navigator.serviceWorker.ready);
  await ctx.setOffline(true);
  site.close();
  await p.reload();
  assert.equal(await days(), '2');
  assert.deepEqual(await saved(), before);
  await go('Guide'); await p.click('a[href="#guide/typhoon"]');
  assert.match(await text('main'), /What the wind signals mean/);
  await go('Alerts');
  await p.locator('main', { hasText: 'Could not check for newer alerts' }).waitFor();
  assert.ok(errors.every((e) => /ERR_INTERNET_DISCONNECTED/.test(e)), errors.join()); errors.length = 0;
  await go('Household');
  assert.ok(await p.evaluate(() => document.fonts.ready.then(() => document.fonts.check('16px Archivo'))));
});
await step('nothing is wider than a small phone, and every control is big enough to tap', async () => {
  await p.setViewportSize({ width: 320, height: 640 });
  for (const t of ['Stock', 'Go bag', 'To buy', 'Buy once', 'Plan', 'Guide', 'Alerts', 'Household']) {
    await go(t);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${t} scrolls sideways`);
    const small = await p.evaluate(() => [...document.querySelectorAll('button, summary, .check, .tabs a')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().height < 31).map((e) => e.id || e.textContent));
    assert.deepEqual(small, []);
  }
});
await step('a first visit can open the guide without setting anything up', async () => {
  const other = await b.newContext({ viewport: { width: 390, height: 844 } });
  const q = await other.newPage();
  const again = await serve();
  await q.goto(`${again.url}#guide/quake`);
  assert.match(await q.locator('main').innerText(), /Duck, cover and hold/);
  await q.locator('#tabs a', { hasText: 'Supplies' }).click(); await settle(q);
  assert.ok(await q.locator('#begin').isVisible());
  await q.fill('#w-adults-in', '5'); await q.click('#begin'); await settle(q);
  assert.equal(await q.evaluate(() => JSON.parse(localStorage.getItem('prepper-v1')).home.adults), 5);
  assert.ok(await q.locator('#sub').isVisible());
  await other.close(); again.close();
});
await step('a release in progress never leaves a broken offline copy or a blank page', async () => {
  const { during, after, title, tabs, error } = await release;
  assert.equal(error, undefined);
  assert.equal(during, '', 'saved files from two versions');
  assert.match(after, /^1\d$/);
  assert.match(title, /Prepper/); assert.equal(tabs, 5);
});
await step('no errors in the console', async () => assert.deepEqual(errors.filter((e) => !/ERR_INTERNET_DISCONNECTED/.test(e)), []));
await b.close();
site.close();
process.exit(failed ? 1 : 0);

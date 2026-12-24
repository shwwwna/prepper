// Uses the built app the way a person would, in a real browser. Run with `npm run check`.
import assert from 'node:assert/strict';
import { serve, browser } from './serve.mjs';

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
const text = (sel) => p.locator(sel).innerText();
const days = () => text('#days');
const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('prepper-v1')));
const go = (name) => p.locator('#tabs a', { hasText: name }).click();

await p.goto(site.url);
await step('a first visit asks who lives at home', async () => {
  assert.equal(await days(), '?');
  assert.ok(await p.locator('#tabs').isHidden());
  await p.click('#w-babies-up');
  await p.click('#w-babies-dn');
  await p.click('#begin');
  assert.equal(await days(), '0');
  assert.match(await text('#until'), /not added any drinking water or food/);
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
  assert.equal(await p.inputValue('#h-water-in'), '54');
});
await step('an expiry date and your own price are kept', async () => {
  await p.click('#s-rice');
  await p.fill('#e-rice', '2020-01-01'); await p.locator('#e-rice').blur();
  assert.match(await text('.warn'), /Rice expired Jan 1, 2020/);
  await p.fill('#p-rice', '₱52'); await p.press('#p-rice', 'Enter');
  assert.equal((await saved()).price.rice, 52);
  assert.ok(await p.locator('#e-rice').isVisible(), 'details closed by itself');
});
await step('leaving an item out can be undone', async () => {
  await p.click('#s-stove'); await p.click('#off-stove');
  assert.ok((await saved()).off.stove);
  await p.click('#undo');
  assert.ok(!(await saved()).off.stove);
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
let file;
await step('save a copy, erase, restore', async () => {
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
  assert.ok(await p.evaluate(() => document.fonts.ready.then(() => document.fonts.check('16px Archivo'))));
});
await step('nothing is wider than a small phone, and every control is big enough to tap', async () => {
  await p.setViewportSize({ width: 320, height: 640 });
  for (const t of ['Stock', 'Go bag', 'To buy', 'Household']) {
    await go(t);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${t} scrolls sideways`);
    const small = await p.evaluate(() => [...document.querySelectorAll('button, summary, .check, .tabs a')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().height < 31).map((e) => e.id || e.textContent));
    assert.deepEqual(small, []);
  }
});
await step('no errors in the console', async () => assert.deepEqual(errors, []));
await b.close();
site.close();
process.exit(failed ? 1 : 0);

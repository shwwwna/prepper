import test from 'node:test';
import assert from 'node:assert/strict';
import { TAGLISH } from '../src/lib/taglish.js';
import { t, setTaglish } from '../src/lib/lang.js';
import { strings } from './strings.mjs';

const all = strings();
const sorted = (s, re) => (s.match(re) || []).sort().join(' ');

test('every sentence in the app has its Taglish, and none is left over', () => {
  assert.deepEqual(all.filter((s) => !TAGLISH[s]), [], 'not translated');
  const known = new Set(all);
  assert.deepEqual(Object.keys(TAGLISH).filter((s) => !known.has(s)), [], 'not used any more');
});

test('numbers and filled-in values are the same in both languages', () => {
  for (const [en, tl] of Object.entries(TAGLISH)) {
    assert.equal(sorted(tl, /\d+(?:[.,]\d+)*/g), sorted(en, /\d+(?:[.,]\d+)*/g), en);
    assert.equal(sorted(tl, /\{\w+\}/g), sorted(en, /\{\w+\}/g), en);
    assert.equal(sorted(tl, /<[^>]+>/g), sorted(en, /<[^>]+>/g), en);
  }
});

test('the Taglish keeps the words that matter most', () => {
  // kutsarita is a teaspoon and kutsara is a tablespoon: mixing them up makes the drink dangerous.
  const mix = Object.entries(TAGLISH).find(([en]) => en.startsWith('No sachet?'))[1];
  assert.match(mix, /6 na pantay na kutsaritang asukal at kalahating pantay na kutsaritang asin/);
  assert.doesNotMatch(JSON.stringify(TAGLISH), /kutsarang/);
  for (const [en, tl] of Object.entries(TAGLISH)) if (/^(Do not|Never)\b/.test(en)) assert.match(tl, /^Huwag/, en);
});

test('the Taglish uses only letters the font has', () => {
  assert.equal(Object.values(TAGLISH).join('').match(/[^\x20-\x7eÑñé₱×±½−–—’‘“”…\u00a0]/g), null);
});

test('t() switches language, fills in values and falls back to English', () => {
  assert.equal(t('{have} of {need}', { have: 0, need: '3 kg' }), '0 of 3 kg');
  setTaglish(true);
  assert.equal(t('{have} of {need}', { have: 0, need: '3 kg' }), '0 sa 3 kg');
  assert.equal(t('Something new {x}', { x: '$&' }), 'Something new $&');
  setTaglish(false);
  assert.equal(t('Remove'), 'Remove');
});

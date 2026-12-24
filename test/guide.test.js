import test from 'node:test';
import assert from 'node:assert/strict';
import { GUIDE, PHASES, SOURCES } from '../src/lib/guide.js';
import { AID, AID_SOURCES } from '../src/lib/aid.js';
import { RISKS } from '../src/lib/items.js';

test('there is a guide for every hazard people can pick, under the same name', () => {
  assert.deepEqual(GUIDE.map((g) => g.id).sort(), RISKS.map((r) => r.id).sort());
  for (const g of GUIDE) assert.equal(g.name, RISKS.find((r) => r.id === g.id).name);
});

test('every step has words and at least one real source', () => {
  const used = new Set();
  for (const g of GUIDE) {
    for (const [p] of PHASES) {
      assert.ok(g[p].length >= 2, `${g.id} ${p}`);
      for (const [what, detail, src, ...rest] of g[p]) {
        assert.ok(what && detail && src && !rest.length, `${g.id}: ${what}`);
        for (const k of src.split(' ')) { assert.ok(SOURCES[k], `${g.id}: ${what}: ${k}`); used.add(k); }
      }
    }
    if (g.table) { assert.ok(SOURCES[g.table.src]); used.add(g.table.src); for (const r of g.table.rows) assert.equal(r.length, g.table.head.length); }
  }
  assert.deepEqual(Object.keys(SOURCES).filter((k) => !used.has(k)), [], 'sources nobody uses');
  for (const [k, s] of Object.entries(SOURCES)) assert.ok(s.name && s.title && s.url.startsWith('https://'), k);
});

test('the guide uses only letters the font has', () => {
  const bad = JSON.stringify([GUIDE, AID, AID_SOURCES]).match(/[^\x20-\x7eÑñé₱×±½−–—’‘“”…\u00a0]/g);
  assert.equal(bad, null);
});

test('every line of first aid has at least one real source', () => {
  const used = new Set();
  const ids = [...AID, ...GUIDE].map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length, 'two pages with one address');
  for (const a of AID) {
    for (const [title, kind, lines] of a.parts) {
      assert.ok(title && ['steps', 'list'].includes(kind) && lines.length, `${a.id}: ${title}`);
      for (const [text, src, ...rest] of lines) {
        assert.ok(text && src && !rest.length, `${a.id}: ${text}`);
        for (const k of src.split(' ')) { assert.ok(AID_SOURCES[k], `${a.id}: ${text}: ${k}`); used.add(k); }
      }
    }
    for (const id of a.see || []) assert.ok(AID.some((x) => x.id === id), `${a.id} points to ${id}`);
  }
  assert.deepEqual(Object.keys(AID_SOURCES).filter((k) => !used.has(k)), [], 'sources nobody uses');
  for (const [k, s] of Object.entries(AID_SOURCES)) assert.ok(s.name && s.title && s.url.startsWith('https://'), k);
});

test('the mistakes found in older first aid material stay out', () => {
  const all = JSON.stringify(AID);
  assert.match(all, /1 litre of clean water, 6 level teaspoons of sugar and half a level teaspoon of salt/);
  assert.doesNotMatch(all, /tablespoon/i);
  assert.match(all, /For a baby, use the heel of one hand/);
});

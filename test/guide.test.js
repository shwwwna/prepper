import test from 'node:test';
import assert from 'node:assert/strict';
import { GUIDE, PHASES, SOURCES } from '../src/lib/guide.js';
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
  const bad = JSON.stringify(GUIDE).match(/[^\x20-\x7eÑñé₱×±½−–—’‘“”…\u00a0]/g);
  assert.equal(bad, null);
});

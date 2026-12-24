// Every English sentence the app can show, collected from the code and the data.
import { readFileSync, readdirSync } from 'node:fs';
import { ITEMS, BAG, GROUPS, BAG_GROUPS, RISKS, SOURCES } from '../src/lib/items.js';
import { PLACES, NUMBERS, JOBS } from '../src/lib/plan.js';
import { GUIDE, PHASES } from '../src/lib/guide.js';
import { AID } from '../src/lib/aid.js';
import { OFFICIAL } from '../src/scripts/alerts.js';

const root = new URL('../src/', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8');
export function strings() {
  const out = new Set();
  const add = (...all) => all.forEach((s) => s && out.add(s));
  const code = [...readdirSync(new URL('scripts/', root)).map((f) => `scripts/${f}`), 'lib/plan.js'].map(read);
  for (const file of code) for (const m of file.matchAll(/(?<![\w$.])t\('((?:[^'\\]|\\.)*)'/g)) add(m[1]);
  // Lists of names in app.js and index.astro that are translated when drawn.
  const app = read('scripts/app.js');
  for (const name of ['WHO', 'WHERE']) for (const m of app.match(new RegExp(`const ${name} = (.*);`))[1].matchAll(/\['\w+', '([^']+)'\]/g)) add(m[1]);
  for (const m of app.match(/const NAMES = \{(.*)\};/)[1].matchAll(/: '([^']+)'/g)) add(m[1]);
  const page = read('pages/index.astro');
  for (const m of page.matchAll(/data-t="([^"]+)"/g)) add(m[1]);
  for (const m of page.matchAll(/\['(\w+)', '([^']+)'/g)) add(m[2]);

  for (const [, name] of [...GROUPS, ...BAG_GROUPS, ...PHASES]) add(name);
  for (const i of [...ITEMS, ...BAG]) {
    add(i.name, i.why);
    if (i.unit && !['L', 'kg', 'pc'].includes(i.unit)) add(i.unit, i.unit === 'box' ? 'boxes' : `${i.unit}s`);
    if (i.packName) add(i.packName);
    if (i.pack > 1 || i.unit === 'kg') add(i.packName, i.packName === 'pack of 10' ? 'packs of 10' : `${i.packName}s`);
  }
  add(...RISKS.map((r) => r.name), ...Object.values(SOURCES));
  for (const p of PLACES) add(p.name, p.hint, p.eg);
  add(...NUMBERS.map((n) => n.name), ...JOBS.map((j) => j.name));
  for (const g of GUIDE) {
    add(g.name, g.about);
    for (const [p] of PHASES) for (const [what, detail] of g[p]) add(what, detail);
    if (g.table) add(g.table.title, g.table.intro, ...g.table.head, ...g.table.rows.flatMap((r) => r.slice(1)));
  }
  for (const a of AID) { add(a.name); for (const [title, , lines] of a.parts) add(title, ...lines.map((l) => l[0])); }
  for (const [title, links] of OFFICIAL) add(title, ...links.map((l) => l[0]));
  return [...out];
}

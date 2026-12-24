// The offline guide: a list of hazards, and one page for each.
import { GUIDE, PHASES, SOURCES } from '../lib/guide.js';
import { esc, label, away } from './html.js';

const cite = (keys) => keys.split(' ').map((k) => away(SOURCES[k].url, SOURCES[k].name)).join(', ');
const step = ([what, detail, src]) => `<li class="tip"><h3>${label(what)}</h3><p>${label(detail)}</p><p class="cite">${cite(src)}</p></li>`;

export function viewGuide(state, id) {
  const g = GUIDE.find((x) => x.id === id);
  if (!g) {
    const mine = GUIDE.filter((x) => state.risks.includes(x.id));
    const rest = GUIDE.filter((x) => !state.risks.includes(x.id));
    const list = (rows) => `<ul class="menu">${rows.map((x) => `<li><a href="#guide/${x.id}"><b>${x.name}</b><span>${x.about}</span></a></li>`).join('')}</ul>`;
    return `<div class="call"><a class="btn btn--main" href="tel:911">Call 911</a><p>Police, fire, ambulance and rescue. The Red Cross is <a href="tel:143">143</a>.</p></div>
      <p class="intro">What to do before, during and after. This guide opens with no signal, and every step names its source.</p>
      ${mine.length ? `<section class="group"><h2>${rest.length ? 'Where you live' : 'All hazards'}</h2>${list(mine)}</section>` : ''}
      ${rest.length ? `<section class="group"><h2>${mine.length ? 'Other hazards' : 'All hazards'}</h2>${list(rest)}</section>` : ''}`;
  }
  const used = [...new Set([...PHASES.flatMap(([p]) => g[p].flatMap((s) => s[2].split(' '))), ...(g.table ? [g.table.src] : [])])];
  const line = (k) => `<li>${esc(SOURCES[k].name)}: ${away(SOURCES[k].url, SOURCES[k].title)}</li>`;
  const [seen, unseen] = [used.filter((k) => SOURCES[k].seen !== false), used.filter((k) => SOURCES[k].seen === false)];
  return `<p><a class="back" href="#guide">All hazards</a></p>
    <h2 class="title">${g.name}</h2>
    <div class="jump">${PHASES.map(([p, name]) => `<button type="button" id="to-${p}" data-act="jump" data-to="${p}">${name}</button>`).join('')}</div>
    ${PHASES.map(([p, name]) => `<section class="group"><h2 id="${p}" tabindex="-1">${name}</h2><ul>${g[p].map(step).join('')}</ul></section>`).join('')}
    ${g.table ? `<section class="group"><h2>${g.table.title}</h2><p class="intro">${g.table.intro}</p>
      <table class="scale"><thead><tr>${g.table.head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${g.table.rows.map(([a, ...rest]) => `<tr><th scope="row">${a}</th>${rest.map((c) => `<td>${label(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <p class="cite">${cite(g.table.src)}</p></section>` : ''}
    <section class="group about"><h2>Sources</h2><p class="intro">Put into plain words from these pages, read in December 2026. If your barangay tells you something different, follow your barangay.</p>
      <ul>${seen.map(line).join('')}</ul>
      ${unseen.length ? `<p class="intro">We could not open these pages ourselves, so we read their words in search results:</p><ul>${unseen.map(line).join('')}</ul>` : ''}</section>`;
}

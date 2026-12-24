// The offline guide: first aid, the hazards, and one page for each.
import { GUIDE, PHASES, SOURCES } from '../lib/guide.js';
import { AID, AID_SOURCES } from '../lib/aid.js';
import { t, isTaglish } from '../lib/lang.js';
import { esc, label, away } from './html.js';

const cite = (keys) => keys.split(' ').map((k) => away(SOURCES[k].url, SOURCES[k].name)).join(', ');
const step = ([what, detail, src]) => `<li class="tip"><h3>${label(t(what))}</h3><p>${label(t(detail))}</p><p class="cite">${cite(src)}</p></li>`;
const back = () => `<p><a class="back" href="#guide">${t('Back to the guide')}</a></p>`;

function sources(all, keys) {
  const used = [...new Set(keys.flatMap((k) => k.split(' ')))];
  const line = (k) => `<li>${esc(all[k].name)}: ${away(all[k].url, all[k].title)}</li>`;
  const [seen, unseen] = [used.filter((k) => all[k].seen !== false), used.filter((k) => all[k].seen === false)];
  return `<section class="group about"><h2>${t('Sources')}</h2>${isTaglish() ? `<p class="intro">${t('The Taglish is our own translation. If something is unclear, switch to English.')}</p>` : ''}
      ${seen.length ? `<p class="intro">${t('Put into plain words from these pages, read in December 2026. If your barangay tells you something different, follow your barangay.')}</p><ul>${seen.map(line).join('')}</ul>` : ''}
      ${unseen.length ? `<p class="intro">${t('We could not open these pages ourselves, so we read their words in search results:')}</p><ul>${unseen.map(line).join('')}</ul>` : ''}</section>`;
}

function index(state) {
  const mine = GUIDE.filter((x) => state.risks.includes(x.id));
  const rest = GUIDE.filter((x) => !state.risks.includes(x.id));
  const list = (rows) => `<ul class="menu">${rows.map((x) => `<li><a href="#guide/${x.id}"><b>${t(x.name)}</b><span>${t(x.about)}</span></a></li>`).join('')}</ul>`;
  return `<div class="call"><a class="btn btn--main" href="tel:911">${t('Call 911')}</a><p>${t('Police, fire, ambulance and rescue. The Red Cross is {number}.', { number: '<a href="tel:143">143</a>' })}</p></div>
    <p class="intro">${t('This guide opens with no signal, and every step comes from a named source.')}</p>
    <section class="group"><h2>${t('First aid')}</h2><ul class="grid">${AID.map((a) => `<li><a href="#guide/${a.id}">${t(a.name)}</a></li>`).join('')}</ul>
      <p class="src">${t('This reminds you what to do. It does not replace a first aid course. Ask your Red Cross chapter about one.')}</p></section>
    ${mine.length ? `<section class="group"><h2>${rest.length ? t('Where you live') : t('All hazards')}</h2>${list(mine)}</section>` : ''}
    ${rest.length ? `<section class="group"><h2>${mine.length ? t('Other hazards') : t('All hazards')}</h2>${list(rest)}</section>` : ''}`;
}

function hazard(g) {
  const { table } = g;
  return `${back()}<h2 class="title">${t(g.name)}</h2>
    <div class="jump">${PHASES.map(([p, name]) => `<button type="button" id="to-${p}" data-act="jump" data-to="${p}">${t(name)}</button>`).join('')}</div>
    ${PHASES.map(([p, name]) => `<section class="group"><h2 id="${p}" tabindex="-1">${t(name)}</h2><ul>${g[p].map(step).join('')}</ul></section>`).join('')}
    ${table ? `<section class="group"><h2>${t(table.title)}</h2><p class="intro">${t(table.intro)}</p>
      <table class="scale"><thead><tr>${table.head.map((h) => `<th scope="col">${t(h)}</th>`).join('')}</tr></thead><tbody>${table.rows.map(([a, ...rest]) => `<tr><th scope="row">${a}</th>${rest.map((c) => `<td>${label(t(c))}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <p class="cite">${cite(table.src)}</p></section>` : ''}
    ${sources(SOURCES, [...PHASES.flatMap(([p]) => g[p].map((s) => s[2])), ...(table ? [table.src] : [])])}`;
}

function aid(a) {
  const part = ([title, kind, lines]) => {
    const tag = kind === 'steps' ? 'ol' : 'ul';
    return `<section class="group"><h2>${t(title)}</h2><${tag} class="aid aid--${kind}">${lines.map(([text]) => `<li><p>${label(t(text))}</p></li>`).join('')}</${tag}></section>`;
  };
  return `${back()}<h2 class="title">${t(a.name)}</h2>
    ${a.call ? `<div class="call"><a class="btn btn--main" href="tel:911">${t('Call 911')}</a></div>` : ''}
    ${a.parts.map(part).join('')}
    ${a.see ? `<section class="group"><h2>${t('See also')}</h2><ul class="menu menu--links">${a.see.map((id) => `<li><a href="#guide/${id}">${t(AID.find((x) => x.id === id).name)}</a></li>`).join('')}</ul></section>` : ''}
    ${sources(AID_SOURCES, a.parts.flatMap(([, , lines]) => lines.map((l) => l[1])))}`;
}

/** The name of one guide page, for the browser tab. */
export const pageName = (id) => { const x = [...AID, ...GUIDE].find((p) => p.id === id); return x && t(x.name); };

export function viewGuide(state, id) {
  const [a, g] = [AID.find((x) => x.id === id), GUIDE.find((x) => x.id === id)];
  return a ? aid(a) : g ? hazard(g) : index(state);
}

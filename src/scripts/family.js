// The family plan: where to meet, who to call, who does what, and the cards to print.
import { PLACES, numbersFor, jobsFor } from '../lib/plan.js';
import { eaters } from '../lib/items.js';
import { t } from '../lib/lang.js';
import { esc, label, short, tel } from './html.js';

const input = (id, path, value, more = '') => `<input id="${id}" data-fam="${path}" value="${esc(value)}" maxlength="120" autocomplete="off"${more}>`;
const phone = (id, path, value, name) => input(id, path, value, ` type="tel" inputmode="tel" placeholder="${t('Number')}" aria-label="${t('Number: {name}', { name: esc(name) })}"`);

export function viewPlan(state) {
  const f = state.family;
  return `<p class="intro">${t('Fill this in together, then print it so everyone has a copy. Phones may have no signal or power when you need it.')}</p>
    <section class="group"><h2>${t('Where to meet')}</h2>${PLACES.map((p) => `<label class="field field--plan">${t(p.name)}<span class="hint">${t(p.hint)}</span>${input(`f-${p.id}`, p.id, f[p.id], ` placeholder="${t(p.eg)}"`)}</label>`).join('')}</section>
    <section class="group"><h2>${t('Who to call')}</h2>
      <ul><li class="row line"><h3>${t('Police, fire, ambulance, rescue')}</h3><a class="btn" href="tel:911">911</a></li>
      <li class="row line"><h3>${t('Red Cross')}</h3><a class="btn" href="tel:143">143</a></li>
      ${numbersFor(state).map((n) => `<li class="row line"><h3>${t(n.name)}</h3>${n.id === 'kin' ? `<p class="hint">${t('Everyone texts this person, who tells the rest of the family you are safe.')}</p>${input('f-kin', 'kin', f.kin, ` placeholder="${t('Name')}" aria-label="${t('Name of the relative who lives far away')}"`)}` : ''}${phone(`f-n-${n.id}`, `numbers.${n.id}`, f.numbers[n.id] || '', t(n.name))}</li>`).join('')}
      ${f.others.map((o) => `<li class="row line" data-id="${o.id}"><h3>${esc(o.name)}</h3><span class="pair">${tel(o.phone) ? `<a class="btn" href="${esc(tel(o.phone))}">${esc(o.phone)}</a>` : `<b>${esc(o.phone)}</b>`}<button type="button" class="link" id="delc-${o.id}" data-act="delcontact" aria-label="${t('Remove {name}', { name: esc(o.name) })}">${t('Remove')}</button></span></li>`).join('')}</ul>
      <form id="conform" class="medform" novalidate>
        <label class="field">${t('Someone else')}<input id="con-name" autocomplete="off" maxlength="60" placeholder="${t('Name')}"></label>
        <label class="field">${t('Number')}<input id="con-phone" type="tel" inputmode="tel" autocomplete="off" maxlength="40"></label>
        <p class="err" id="con-err" role="alert"></p>
        <button class="btn">${t('Add number')}</button>
      </form></section>
    <section class="group"><h2>${t('Who does what')}</h2><p class="intro">${t('Write a name beside each job.')}</p><ul>${jobsFor(state).map((j) => `<li class="row"><label class="line"><span class="name">${t(j.name)}</span>${input(`f-j-${j.id}`, `jobs.${j.id}`, f.jobs[j.id] || '', ` placeholder="${t('Name')}"`)}</label></li>`).join('')}</ul></section>
    <section class="group"><h2>${t('Health notes')}</h2><label class="field field--plan"><span class="hint">${t('Allergies, conditions, blood types, who needs help walking. A rescuer may read this.')}</span><textarea id="f-notes" data-fam="notes" maxlength="400" rows="4" aria-label="${t('Health notes')}">${esc(f.notes)}</textarea></label></section>
    <button type="button" class="btn btn--main" id="print" data-act="print">${t('Print the plan and pocket cards')}</button>
    <div class="btns"><button type="button" class="btn" id="share-plan" data-act="sharePlan">${navigator.share ? t('Send to the family') : t('Copy for the group chat')}</button></div>
    <p class="src">${t('Print two pages: one for the refrigerator door, one to cut into cards. Anything left empty prints as a line to write on.')}</p>`;
}

const line = '<span class="fill"></span>';
/** What goes on paper: one sheet for the wall, then pocket cards. */
export function printPlan(state, today) {
  const f = state.family;
  const or = (v) => (v ? esc(v) : line);
  const nums = numbersFor(state);
  const name = (n) => (n.id === 'kin' && f.kin ? t('{name}, far away', { name: esc(f.kin) }) : t(n.name));
  const row = (a, b) => `<tr><th>${a}</th><td>${b}</td></tr>`;
  const cards = Math.min(8, Math.max(2, eaters(state.home)));
  const card = `<div class="pocket"><b>${t('Our family plan')}</b><table>${PLACES.slice(0, 3).map((p) => row(t(p.name), or(f[p.id]))).join('')}${row(t('Emergency'), t('911, Red Cross 143'))}${nums.slice(0, 3).map((n) => row(name(n), or(f.numbers[n.id]))).join('')}${row(t('My name'), line)}</table></div>`;
  return `<section class="sheet"><h1>${t('Our family emergency plan')}</h1><p>${f.at ? `${t('Last changed {date}.', { date: short(f.at) })} ` : ''}${t('Printed {date}. Check every number again in six months.', { date: short(today) })}</p>
      <h2>${t('Where to meet')}</h2><table>${PLACES.map((p) => row(t(p.name), or(f[p.id]))).join('')}</table>
      <h2>${t('Who to call')}</h2><table>${row(t('Police, fire, ambulance, rescue'), '<b>911</b>')}${row(t('Red Cross'), '<b>143</b>')}${nums.map((n) => row(name(n), or(f.numbers[n.id]))).join('')}${f.others.map((o) => row(esc(o.name), esc(o.phone))).join('')}</table>
      <h2>${t('Who does what')}</h2><table>${jobsFor(state).map((j) => row(t(j.name), or(f.jobs[j.id]))).join('')}</table>
      <h2>${t('Health notes')}</h2><p class="notes">${f.notes ? esc(f.notes) : `${line}${line}`}</p>
      ${state.meds.length ? `<p><b>${t('Daily medicines:')}</b> ${state.meds.map((m) => t('{name}, {n} a day', { name: label(m.name), n: m.perDay })).join('; ')}</p>` : ''}</section>
    <section class="sheet pockets">${card.repeat(cards)}</section>`;
}

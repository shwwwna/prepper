// Small helpers every screen uses. Anything a person or a feed wrote must go through esc() or label().
import { toDate } from '../lib/plan.js';

export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// The same, but never splits a size such as "155 g" over two lines.
export const label = (s) => esc(s).replace(/(\d) (g|kg|mL|L|m)\b/g, '$1&nbsp;$2');
export const short = (s) => toDate(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
export const tel = (n) => { const d = String(n).replace(/[^\d+]/g, ''); return d.length >= 3 ? `tel:${d}` : ''; };
export const away = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>`;

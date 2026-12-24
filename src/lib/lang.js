// English or Taglish. Every sentence people see goes through t(), written in English in the code and
// looked up in taglish.js. Values go in as {name}. Escape anything a person typed before passing it.
import { TAGLISH } from './taglish.js';

let taglish = false;
export const setTaglish = (on) => { taglish = on; };
export const isTaglish = () => taglish;
export const t = (english, values = {}) => ((taglish && TAGLISH[english]) || english).replace(/\{(\w+)\}/g, (all, k) => values[k] ?? all);

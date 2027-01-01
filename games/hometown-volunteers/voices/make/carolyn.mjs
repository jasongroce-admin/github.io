// Every line Carolyn can say: all of js/wisdom.js, and the short answers written into js/carolyn.js.
import fs from 'fs'; import * as W from '../../js/wisdom.js';
export const carolyn = () => {
  const L = [], all = o => typeof o === 'string' ? L.push(o) : Object.values(o).forEach(all); for (const t of W.TREES) { L.push(t.hi); for (const q of t.quiz || []) L.push(q[0], q[2]); for (const k of t.kids || []) for (const [s, ...f] of k.L) { L.push(s); for (const [, r] of f) L.push(r); } } [W.HELLO, W.TODAY, W.PRAISE, W.ALL, W.COURT].forEach(all);
  const src = fs.readFileSync(new URL('../../js/carolyn.js', import.meta.url), 'utf8'), from = src.indexOf('// ---------- talking'); for (const m of src.slice(from).matchAll(/(?:hub|say|tree|[?:])\s*\(?(?:t, |P \? |n \? any\(PRAISE\) : )?'([^']{6,}[.!?])'/g)) L.push(m[1]); return [...new Set(L)];
};

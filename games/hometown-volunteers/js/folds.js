// Menus that fold: a subject shows its name and how far you are, and opens with a tap, a click, Enter or the space bar.
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const open = new Set(); // what the player opened stays open while the page is up, also after a call
/** One subject. count: how far you are. more: a second line that shows while it is closed. */
export function fold(name, count, inside, { more, key = name } = {}) {
  const d = el('details', 'fold'), s = el('summary'), t = el('span', 'fn'); t.append(el('b', '', name)); if (more) t.append(el('small', '', more)); s.append(t); if (count) s.append(el('span', 'fc', count)); const body = el('div', 'fb'); body.append(...inside); d.append(s, body);
  d.open = open.has(key); d.ontoggle = () => { d.open ? open.add(key) : open.delete(key); }; return d;
}
/** A subject with a single thing in it starts right away instead of opening. */
export function row(name, more, go) { const b = el('button', 'fold go'), t = el('span', 'fn'); t.append(el('b', '', name), el('small', '', more)); b.append(t, el('span', 'fc', 'Start')); b.onclick = go; return b; }
// The training notes are sorted into subjects the same way.
const SUBJECTS = [['Fire', /grass fire|smoky|every side|water early|openings|thermal|propane|smoke alarm|driving the engine|car apart|oxygen and flame/i], ['Police', /taser|traffic stop|sobriety|gun safety|slow it down|stopped car|chase|speed limit|range|talking people|grandma/i], ['About the game', /game changes|street names|model credits/i], ['Medical', /./]], ORDER = ['Fire', 'Police', 'Medical', 'About the game'];
export function sortNotes(box) {
  const L = [...box.querySelectorAll('article')]; if (!L.length || box.querySelector('.fold')) return; const mark = document.createComment(''); L[0].before(mark);
  const by = {}; for (const a of L) (by[SUBJECTS.find(s => s[1].test(a.querySelector('h3').textContent))[0]] ||= []).push(a);
  mark.replaceWith(...ORDER.filter(n => by[n]).map(n => fold(n, `${by[n].length} ${by[n].length === 1 ? 'note' : 'notes'}`, by[n], { key: 'notes ' + n })));
}

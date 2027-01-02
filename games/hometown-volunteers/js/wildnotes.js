// The animals on the walking trail, as they stand in the notebook and on the office computer. One goes in when the player
// stops to look at it with E. The pictures were taken on the trail itself.
export const NOTES = {
  deer: ['White-tailed doe', 'She flips up that white tail to tell the others to run.'], fawn: ['Fawn', 'The spots fade by the first winter.'], buck: ['White-tailed buck', 'Ten points. The antlers drop every winter and grow back.'],
  rabbit: ['Cottontail rabbits', 'They freeze first and run second.'], squirrel: ['Gray squirrels', 'They forget where they put some of their acorns. Those turn into oaks.'], fox: ['Red fox', 'Can hear a mouse under the leaves.'], raccoon: ['Raccoon', 'Its front paws feel things better than its eyes see them.'],
  turkey: ['Wild turkeys', 'They walk all day and fly up into trees to sleep.'], heron: ['Great blue heron', 'Four feet tall, and about five pounds.'], owl: ['Barred owl', 'It sounds like: who cooks for you, who cooks for you all.'],
  cardinal: ['Northern cardinal', 'Indiana’s state bird. She sings, too.'], jay: ['Blue jay', 'The loudest one out here.'], goldfinch: ['American goldfinch', 'Loves thistle and sunflower seed.'], chickadee: ['Chickadee', 'It says its own name.'], bluebird: ['Eastern bluebird', 'Likes an open spot and a fence post.'],
  turtle: ['Eastern box turtle', 'Can shut its shell all the way. Leave it where it is, it lives here.'], woolly: ['Woolly bear caterpillar', 'The trail is named for it. It turns into a tiger moth.'], monarch: ['Monarch butterflies', 'On their way to Mexico.']
};
export const KINDS = Object.keys(NOTES).length;
// The first list, hv-trail, also holds animals that were only walked past, so the count starts again under a new name.
const KEY = 'hv-wild', el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
export const wild = {
  get() { try { const L = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(L) ? L.filter(q => NOTES[q]) : []; } catch { return []; } },
  /** Puts one in the notebook. True when it is new. */
  add(id) { const L = this.get(); if (!NOTES[id] || L.includes(id)) return false; L.push(id); try { localStorage.setItem(KEY, JSON.stringify(L)); } catch { } return true; }
};
let styled = 0; const style = () => { if (styled) return; styled = 1; const s = document.createElement('style'); s.textContent = '.wn{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}.wn .wn-c{margin:0;padding:10px;border:0;border-radius:12px;background:rgba(127,140,120,.14);display:flex;flex-direction:column;gap:8px}.wn .wn-p{border-radius:8px;overflow:hidden;aspect-ratio:8/5;background:rgba(127,140,120,.2);display:grid;place-items:center;font-size:40px;font-weight:700;opacity:.9}.wn img{width:100%;height:100%;object-fit:cover;display:block}.wn h3{margin:0;font-size:1.08em}.wn p{margin:3px 0 0;font-size:.9em;line-height:1.4}.wn .off{opacity:.7}'; document.head.append(s); };
export function wildPage(box) {
  style(); const got = wild.get(), g = el('div', 'wn'); for (const [id, [n, t]] of Object.entries(NOTES)) { const on = got.includes(id), a = el('article', 'wn-c' + (on ? '' : ' off')), p = el('div', 'wn-p'), w = el('div'); if (on) { const i = el('img'); i.loading = 'lazy'; i.alt = ''; i.src = `wild/${id}.webp`; p.append(i); } else p.textContent = '?'; w.append(el('h3', '', on ? n : 'Not seen yet'), el('p', '', on ? t : 'Somewhere along the trail')); a.append(p, w); g.append(a); }
  box.replaceChildren(g); return [got.length, KINDS];
}

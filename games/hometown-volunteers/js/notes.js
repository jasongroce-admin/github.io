// The people half of the town notebook: everyone the player talks with, where, and what was said. It fills itself in
// from the talk box, so every call and every chat on the street lands here. Saved on this device only.
import { street } from './steps.js';

const KEY = 'hv-people', MAX = 80, LINES = 16;
// Voices that are not a person standing in front of you.
const SKIP = /^(Your?\b|Fire Chief|Police Chief|Paramedic|Nurse line|Poison Help|Medicine bag|The letter|In the freezer|What you see|Through the window|Dispatch|Key board)/;
// Last names nobody forgets. The rest of the town still calls them by the first one.
const FULL = { Pearl: 'Pearl Wobbleton', Lou: 'Cigar Lou Puffington', 'Cigar Lou': 'Cigar Lou Puffington', Skip: 'Skip Saltybritches', Dot: 'Dot Dashwell', 'Reverend Bob': 'Reverend Bob Hallelujah', Dale: 'Dale Tumbleweed', 'Trixie, ghost hunter': 'Trixie Boogaloo, ghost hunter', Trixie: 'Trixie Boogaloo, ghost hunter', Earl: 'Earl Snorington', Walt: 'Walt Wafflebottom', Walter: 'Walter Snoozewell', Hank: 'Hank Hogwash', 'Marlene, front desk': 'Marlene Dingaling, front desk' };
const PATIENT = ['Pat Pendergoose', 'Robin Wobblechair', 'Jo Jitterbug', 'Sam Sniffleton', 'Lee Lumbago', 'Terry Tumblewick', 'Kelly Creakbones', 'Chris Crumbcake'], KIN = ['Casey Worrywell', 'Jamie Fusspot', 'Frankie Flapjack', 'Dana Dithers', 'Jess Panicpants', 'Alex Hollerback'];
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } }, save = a => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { } };

// The name to show for whoever is talking. Patients and family keep the same name for the whole call.
export function named(G, who) {
  if (FULL[who]) return FULL[who]; if (!['Patient', 'Family', 'Roommate'].includes(who)) return who;
  if (G.namesFor !== G.call) { G.namesFor = G.call; G.names = [PATIENT[Math.floor(Math.random() * PATIENT.length)], KIN[Math.floor(Math.random() * KIN.length)]]; }
  return who === 'Patient' ? G.names[0] : `${G.names[1]}, ${who.toLowerCase()}`;
}
function entry(G, who) {
  const all = read(), i = all.findIndex(p => p.n === who), p = i >= 0 ? all.splice(i, 1)[0] : { n: who, l: [] }; if (i < 0) { const m = G.me, r = m && G.town?.roadAt(m.x, m.z, 60, true)?.r.name; p.w = r ? street(r) : ''; }
  all.unshift(p); while (all.length > MAX) { let k = all.length - 1; while (k > 0 && all[k].my) k--; all.splice(k, 1); } return [all, p];
}
export function jot(G, who, text) { if (SKIP.test(who) || !text) return; const [all, p] = entry(G, who); p.c = !G.aside && G.call?.def?.name || ''; if (!p.l.some(q => q[0] === text)) p.l.push([text]); if (p.l.length > LINES) p.l.splice(0, p.l.length - LINES); save(all); }
export function said(who, pick) { if (SKIP.test(who)) return; const all = read(), p = all.find(q => q.n === who), l = p?.l.at(-1); if (l) { l[1] = pick; save(all); } }

const el = (t, text, cls) => { const e = document.createElement(t); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
export const count = () => read().length;
export function people(box) {
  const all = read(); if (!all.length) { box.replaceChildren(el('p', 'Nobody yet. Walk up to anyone in town and talk with them. Their name and what they told you will be kept here.')); return; }
  box.replaceChildren(...all.map(p => {
    const a = el('article'), d = el('details'), s = el('summary'); s.append(el('b', p.n), el('span', [p.w && 'Met on ' + p.w, p.c].filter(Boolean).join('. '))); d.append(s);
    for (const [t, pick] of p.l) { d.append(el('p', t)); if (pick) d.append(el('p', 'You: ' + pick, 'me')); }
    const t = el('textarea'); t.rows = 2; t.maxLength = 300; t.placeholder = 'Your own note'; t.value = p.my || ''; t.setAttribute('aria-label', 'Your own note about ' + p.n); t.onkeydown = e => e.stopPropagation(); t.onchange = () => { const L = read(), q = L.find(o => o.n === p.n); if (q) { q.my = t.value.trim(); save(L); } }; d.append(t); a.append(d); return a;
  }));
}

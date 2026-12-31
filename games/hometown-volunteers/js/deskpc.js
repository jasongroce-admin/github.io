// The computer on the desk in the police office. A made-up desktop with real files in it: everything is read from what
// the player has really done, each time a file is opened, so nothing in here can go out of date.
// The runners file only ever shows what has already happened. What comes next stays a mystery.
import * as BB from './badbatch.js';
import { gnomePage } from './fun.js';
import { petPage } from './pets.js';
import { count as metCount, people } from './notes.js';
import { book, oldPage } from './folk.js';
import { LEVELS } from './calls.js';
import { count, totals } from './record.js';
import { street } from './steps.js';

const el = (t, cls, text) => { const e = document.createElement(t); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
const KEY = 'hv-desk', mine = () => ({ seen: {}, note: '', ...get(KEY, {}) }), keep = o => put(KEY, { ...mine(), ...o }), num = n => Math.round(n || 0).toLocaleString('en-US');
const SERVICE = { police: 'Police', fire: 'Fire', ems: 'EMS' };

// ---------- pictures for the icons, drawn here ----------
const PIC = {
  record: '<path fill="#fff" d="M10 4h20l10 10v30H10z"/><path fill="#c9d6e4" d="M30 4l10 10H30z"/><path fill="#2563a8" d="M14 19h22v4H14zM14 27h22v2.5H14zM14 33h22v2.5H14zM14 39h13v2.5H14z"/>',
  notebook: '<rect x="9" y="4" width="31" height="40" rx="3" fill="#8a4b2a"/><rect x="15" y="4" width="25" height="40" rx="3" fill="#c98a4b"/><rect x="20" y="11" width="15" height="9" rx="1" fill="#fff3d6"/><path fill="#5d2f18" d="M6 10h7v3H6zM6 19h7v3H6zM6 28h7v3H6zM6 37h7v3H6z"/>',
  gnomes: '<path fill="#d9342b" d="M24 2l12 22H12z"/><circle cx="24" cy="25" r="8" fill="#f1bf97"/><path fill="#fff" d="M14 26c1 13 5 19 10 19s9-6 10-19c-4 5-16 5-20 0z"/><circle cx="24" cy="26" r="2.4" fill="#e08f6a"/><circle cx="20.500" cy="22.500" r="1.200" fill="#222"/><circle cx="27.500" cy="22.500" r="1.200" fill="#222"/>',
  animals: '<g fill="#f4c152"><ellipse cx="24" cy="32" rx="11" ry="9.500"/><ellipse cx="10" cy="22" rx="4.500" ry="6"/><ellipse cx="19" cy="13" rx="4.500" ry="6.500"/><ellipse cx="29" cy="13" rx="4.500" ry="6.500"/><ellipse cx="38" cy="22" rx="4.500" ry="6"/></g>',
  runners: '<path fill="#d8a441" d="M4 11h15l4 5h21v26H4z"/><path fill="#f0c463" d="M4 20h40v22H4z"/><circle cx="27" cy="25" r="2.800" fill="#5a3b10"/><path fill="none" stroke="#5a3b10" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" d="M25 29l-3 4 4 2-1 5M22 33l-5 2M25 30l5 1 2-2M25 29l-5-1-2 3"/>',
  games: '<rect x="3" y="13" width="42" height="24" rx="12" fill="#4b3fa7"/><path fill="#fff" d="M12 20h4v4h4v4h-4v4h-4v-4H8v-4h4z"/><circle cx="33" cy="22" r="3" fill="#ffd34d"/><circle cx="38" cy="28" r="3" fill="#ff6b5e"/><circle cx="31" cy="29" r="2.200" fill="#6fe08a"/>',
  off: '<path fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" d="M24 6v17M14.500 12a16 16 0 1019 0"/>'
};
const pic = id => { const i = el('i', 'dp-pic'); i.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${PIC[id]}</svg>`; return i; };

// ---------- the other games on the site. Each opens in a window of its own. ----------
const GAMES = [['Army vs Aliens', 'army-vs-aliens/', 'army'], ['Tanks: Broken Ground', 'tanks-broken-ground/', 'tanks'], ['Skyward Vector', 'skyward-vector/', 'skyward'], ['JR’s Plumbing', 'jrs-plumbing/', 'plumbing'], ['VFDDefender', 'vfddefender/', 'vfd'], ['Witness Recall', 'pd-witness-recall/', 'witness'], ['Snake', 'snake/', 'snake'], ['Monsters Unlimited', 'MonstersUnlimited/', 'monsters'], ['Tanks II: Warfront', 'tanks-and-more-tank-v2/', 'warfront'], ['Space Buggy V2', 'tibertrons-space-buggy-v2/', 'buggy'], ['Board games', 'old-school-board-games/', '♞'], ['Coloring Book', 'coloring-book/', '✿'], ['All the games', 'index.html', '…']];

// ---------- what each file has in it ----------
const table = rows => { const t = el('table'); for (const [a, b] of rows) { const r = el('tr'); r.append(el('th', '', a), el('td', '', b)); t.append(r); } return t; };
const bar = (n, of) => { const b = el('div', 'dp-bar'), i = el('i'); i.style.width = (of ? Math.min(100, n / of * 100) : 0) + '%'; b.append(i); return b; };
const done = () => get('vfd-kennard', []);
/** Calls finished and calls there are, for each service. The one on duty is counted fresh, the others as last seen. */
function services(G) {
  const T = totals(G).svc, d = done(), out = {};
  for (const r of ['police', 'fire', 'ems']) { const h = get('hometown-' + r, null); out[r] = T[r] || (Array.isArray(h) && h.length === 2 && h[1] > 9 && h[0] <= h[1] ? h : null); }
  const L = LEVELS.filter(l => (!l.role || l.role === G.role) && !l.href); if (L.length) { out[G.role] = [L.filter(l => d.includes(l.id)).length, L.length]; count(G.role, ...out[G.role]); } return out;
}
const goose = () => +get('hv-goose', 0) || 0, medal = n => n >= 170 ? 'Gold' : n >= 135 ? 'Silver' : n >= 95 ? 'Bronze' : 'Not yet';
/** Which services have a part of the runners' story waiting, and nothing about what it is. */
const waiting = () => { const S = new Set(); for (const l of BB.BB_LEVELS) { let shut = 1; try { shut = BB.locked(l); } catch { } if (!shut && !l.href && !BB.did(l.id)) S.add(l.role); } return [...S]; };
/** One number for a file. When it goes up, the icon says there is something new. */
const MARK = {
  notebook: () => metCount() * 100 + book.all.length, gnomes: G => (G.fun?.gnomes || []).filter(g => g.got).length, animals: () => get('hv-pets', []).length + goose(),
  runners: () => { const s = BB.story; return s.met.length + s.clues.length + s.parts.length + (s.last ? 1 : 0); }
};

const FILES = {
  record: { t: 'My record', app: 'Hometown Writer', doc: 1, fill(G, box) {
    const T = totals(G), S = services(G), st = G.stats || {}, sh = G.pd?.shift || { stops: [], calls: 0 }, n = sh.stops.length, hoop = get('hv-hoops', {}), range = +get('hv-range', 0) || 0, tales = Object.values(get('vfd-kennard-tales', {}) || {}), pets = get('hv-pets', []).length, [ga, gb] = [(G.fun?.gnomes || []).filter(g => g.got).length, G.fun?.gnomes?.length || 12], today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const page = el('div', 'dp-page'), tools = el('div', 'dp-tools'), size = { v: mine().size || 1 }, set = () => { page.style.fontSize = size.v * 16 + 'px'; };
    for (const [label, name, d] of [['A−', 'Smaller letters', -.15], ['A+', 'Bigger letters', .15]]) { const b = el('button', '', label); b.setAttribute('aria-label', name); b.onclick = () => { size.v = Math.max(.85, Math.min(1.6, size.v + d)); keep({ size: size.v }); set(); }; tools.append(b); } tools.append(el('span', '', 'Saves itself. You can type at the bottom of the page.')); set();
    page.append(el('h1', '', 'Volunteer service record'), el('p', 'dp-sub', `Kennard, Indiana. ${today}`), el('h2', '', 'Calls and training finished'));
    for (const r of ['police', 'fire', 'ems']) { const q = S[r]; page.append(table([[SERVICE[r], q ? `${q[0]} of ${q[1]}` : 'No calls yet']]), bar(q?.[0], q?.[1])); }
    page.append(el('h2', '', 'This shift'), table([['Traffic stops', num(n)], ...n ? [['Right decisions', `${sh.stops.filter(s => s.ok).length} of ${n}`]] : [], ['Calls taken from dispatch', num(sh.calls)], ['People helped', num(st.helped)], ['Dents in the vehicle', num(st.crashes)]]));
    page.append(el('h2', '', 'All time'), table([['Shifts and calls finished', num(T.calls)], ['People met', num(metCount())], ['People helped', num(T.helped)], ['Traffic stops', num(T.stops)], ...T.stops ? [['Right decisions', `${num(T.right)} of ${num(T.stops)}`]] : [], ['Water sprayed', num(T.water) + ' gallons'], ['Dents', num(T.crashes)], ['Endings seen in the story calls', num(tales.reduce((a, q) => a + (q?.ends?.length || 0), 0))]]));
    page.append(el('h2', '', 'Around town'), table([['Garden gnomes', `${ga} of ${gb}`], ['Dogs and cats met', `${pets}${G.pets?.list?.length ? ' of ' + G.pets.list.length : ''}`], ['Times the goose was walked home', num(goose())], ['Old Kennard stories', num(book.all.length)], ['Pistol range, best score', range ? `${range} of 200, ${medal(range)}` : 'Not shot yet'], ['Basketball', hoop.made ? `${num(hoop.made)} made, best streak ${num(hoop.best)}` : 'No baskets yet']]));
    const note = el('textarea'); note.rows = 4; note.maxLength = 2000; note.placeholder = 'Your own notes for the file'; note.setAttribute('aria-label', 'Your own notes for the file'); note.value = mine().note || ''; note.oninput = () => keep({ note: note.value }); page.append(el('h2', '', 'Notes'), note, el('p', 'dp-sub', n || sh.calls ? 'The goose is still at large.' : 'Six open reports. Five are about the goose.'));
    box.append(tools, page);
  } },
  notebook: { t: 'Town notebook', app: 'What you learned around town', fill(G, box) {
    const tabs = el('div', 'dp-tabs'), say = el('p', 'dp-lead'), list = el('div', 'dp-list'), go = k => {
      for (const b of tabs.children) b.setAttribute('aria-pressed', b.dataset.k === k); if (k === 'people') { const n = metCount(); people(list); say.textContent = `${n} ${n === 1 ? 'person' : 'people'} so far. Pick a name to read what they said, and add a note of your own.`; } else oldPage(list).then(([a, b]) => { say.textContent = `${a} of ${b} stories found. Ask people around town for the rest.`; });
    }; for (const [k, t] of [['people', 'People you met'], ['old', 'Old Kennard']]) { const b = el('button', '', t); b.dataset.k = k; b.onclick = () => { go(k); box.scrollTop = 0; }; tabs.append(b); } box.append(tabs, say, list); go('people');
  } },
  gnomes: { t: 'Gnome tracker', app: 'Case of the missing gnomes', fill(G, box) {
    const list = el('div', 'dp-list dp-two'), [a, b] = gnomePage(list, G); box.append(el('p', 'dp-big', `${a} of ${b} found`), bar(a, b), el('p', 'dp-lead', a >= b ? 'Every gnome is accounted for. Gus Gnomebody cried a little.' : `Reported by Gus Gnomebody. ${b - a} still out there. The missing ones say where to start looking.${a < 4 ? ' Find four and one rides on the back of your vehicle.' : ''}`), list);
  } },
  animals: { t: 'Loose animals', app: 'Animal tracker', fill(G, box) {
    const g = G.fun?.goose, n = goose(), r = g && !g.done && G.town?.roadAt(g.x, g.z, 90, true)?.r.name, card = el('div', 'dp-goose'), list = el('div', 'dp-list dp-two'), [a, b] = petPage(list, G);
    card.append(el('h2', '', 'The goose'), table([['Status', g?.done ? 'Home at the pond, for now' : 'At large'], ...r ? [['Last seen', 'Near ' + street(r)]] : [], ['Walked home by you', n === 1 ? '1 time' : `${n} times`], ['Bites', 'Do not ask']]), el('p', '', 'Stay behind it and walk slowly. It goes where you are not.'));
    box.append(card, el('h2', '', 'Dogs and cats'), el('p', 'dp-lead', `${a} of ${b} met. Walk up and pet them while you are on duty.`), bar(a, b), list);
  } },
  runners: { t: 'The runners', app: 'Open case', fill(G, box) {
    const s = BB.story, W = waiting().map(r => SERVICE[r]), any = MARK.runners(), sec = (t, L, none) => { box.append(el('h2', '', t)); if (!L.length) box.append(el('p', 'dp-lead', none)); else { const u = el('ul'); for (const q of L) u.append(el('li', '', q)); box.append(u); } };
    box.append(el('p', 'dp-stamp', s.last ? 'Case closed' : any ? 'Open case' : 'Nothing filed yet')); if (!any) { box.append(el('p', 'dp-lead', 'People keep calling about runners on the road by the park. They never stop. Nobody has talked to one yet. This file fills itself in when somebody does.')); }
    else {
      const P = (BB.PAGES || []).filter(p => { try { return p.on(); } catch { return 0; } }); if (P.length) for (const p of P) { const a = el('article', 'dp-entry'); a.append(el('h3', '', p.t)); for (const t of typeof p.d === 'function' ? p.d() : p.d) a.append(el('p', '', t)); box.append(a); }
      else sec('Finished so far', BB.BB_LEVELS.filter(l => s.parts.includes(l.id)).map(l => `${SERVICE[l.role]}: ${l.name}`), 'No part of this is finished yet.');
      sec('Runners you talked with', s.met, 'None yet.'); sec('What we know', s.clues.map(c => { try { return BB.clueText(c)[0] + '.'; } catch { return ''; } }).filter(Boolean), 'No clues yet. Talk to them, and look closely.');
    }
    if (!s.last) box.append(el('h2', '', 'Next'), el('p', 'dp-lead', W.length ? `Something is waiting on the calls list for ${W.length > 1 ? W.slice(0, -1).join(', ') + ' and ' + W.at(-1) : W[0]}. What it is, nobody knows.` : 'No new leads right now. Keep your ears open around town.')); else if (BB.NOTE) box.append(el('p', 'dp-lead', BB.NOTE));
  } },
  games: { t: 'Games', app: 'Break room', fill(G, box, D) {
    box.append(el('p', 'dp-lead', 'Each one opens in a new window. Your shift waits right here until you come back.')); const g = el('div', 'dp-games');
    for (const [t, href, art] of GAMES) { const a = el('a', 'dp-game'); a.href = '../' + href; a.target = '_blank'; a.rel = 'noopener'; const i = art.length < 3 ? el('b', '', art) : new Image(); if (i.src !== undefined) { i.src = `desk/${art}.webp`; i.alt = ''; } a.append(i, el('span', '', t)); a.onclick = () => setTimeout(() => D.wait(t), 60); g.append(a); } box.append(g);
  } }
};
const ORDER = ['record', 'notebook', 'gnomes', 'animals', 'runners', 'games'];

// ---------- the desktop ----------
/** Puts the desktop over the game. up() runs when the player logs off or stands up. */
export function desktop(G, up) {
  const E = document.getElementById('board'), was = G.state, snd = (f, v = .05, d = .04) => G.sound.tone(f, d, 0, v, 'triangle'), root = el('div', 'dp'), desk = el('div', 'dp-desk'), icons = el('div', 'dp-icons'), task = el('div', 'dp-task'), open = new Map(), W = {}; let z = 1, clockT;
  G.state = 'card'; document.exitPointerLock?.(); const small = () => innerWidth < 760 || innerHeight < 480;
  const off = () => { removeEventListener('keydown', key, true); clearInterval(clockT); E.hidden = true; E.classList.remove('pc'); E.replaceChildren(); G.board = null; G.state = was; }, stand = () => { snd(520); off(); up(); };
  // Nothing typed here may reach the game. Escape closes the front file first, and stands you up when nothing is open.
  const key = e => { e.stopPropagation(); if (e.code !== 'Escape') return; e.preventDefault(); if (root.querySelector('.dp-wait')) return D.back(); const top = front(); top ? shut(top) : stand(); };
  const front = () => [...open].filter(([, w]) => !w.hidden).sort((a, b) => b[1].style.zIndex - a[1].style.zIndex)[0]?.[0];
  const badge = () => { const seen = mine().seen; for (const id of Object.keys(MARK)) { let n = 0; try { n = MARK[id](G); } catch { } W[id].classList.toggle('new', n > (seen[id] || 0)); } };
  const bars = () => { const f = front(); for (const b of task.querySelectorAll('[data-w]')) b.remove(); for (const [id] of open) { const b = el('button', '', FILES[id].t); b.dataset.w = id; b.setAttribute('aria-pressed', id === f); b.onclick = () => { if (id === front()) { open.get(id).hidden = true; bars(); } else raise(id); }; task.insertBefore(b, task.lastChild); } };
  const raise = id => { const w = open.get(id); w.hidden = false; w.style.zIndex = ++z; bars(); }, shut = id => { open.get(id)?.remove(); open.delete(id); snd(440); bars(); };
  const launch = id => {
    snd(720); if (open.has(id)) return raise(id); const F = FILES[id], w = el('article', 'dp-win' + (F.doc ? ' doc' : '')), head = el('header'), body = el('div', 'dp-body'), b = (t, name, f) => { const q = el('button', '', t); q.setAttribute('aria-label', name); q.onclick = f; return q; }; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', F.t);
    head.append(pic(id), el('b', '', F.t), el('span', '', F.app), b('–', 'Put away for now', () => { w.hidden = true; bars(); }), b('□', 'Full size', () => w.classList.toggle('full')), b('✕', 'Close', () => shut(id))); w.append(head, body); const k = open.size; w.style.left = `${Math.min(24 + k * 4, 40)}%`; w.style.top = `${4 + k * 4}%`; desk.append(w); open.set(id, w);
    try { F.fill(G, body, D); } catch (e) { console.warn(e); body.replaceChildren(el('p', 'dp-lead', 'This file will not open right now.')); } if (MARK[id]) { const s = mine().seen; s[id] = MARK[id](G); keep({ seen: s }); badge(); }
    w.addEventListener('pointerdown', () => { if (+w.style.zIndex !== z) raise(id); }); head.addEventListener('pointerdown', e => { if (e.target.closest('button') || small() || w.classList.contains('full')) return; const r = w.getBoundingClientRect(), d = desk.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top; head.setPointerCapture(e.pointerId); head.onpointermove = m => { w.style.left = Math.max(80 - r.width, Math.min(d.width - 80, m.clientX - d.left - ox)) + 'px'; w.style.top = Math.max(0, Math.min(d.height - 44, m.clientY - d.top - oy)) + 'px'; }; head.onpointerup = head.onpointercancel = () => { head.onpointermove = null; }; }); raise(id); body.tabIndex = -1; body.focus({ preventScroll: true });
  };
  const D = { back() { root.querySelector('.dp-wait')?.remove(); snd(720); badge(); }, wait(t) { D.wake(); const w = el('div', 'dp-wait'), box = el('div'), a = el('button', 'main', 'Return to desktop'), b = el('button', '', 'Stand up'); a.onclick = D.back; b.onclick = stand; box.append(el('h2', '', 'Welcome back'), el('p', '', `${t} opened in its own window. Your shift is right where you left it.`), a, b); w.append(box); root.append(w); a.focus({ preventScroll: true }); }, wake() { root.querySelector('.dp-wait')?.remove(); } };
  for (const id of ORDER) { const b = W[id] = el('button', 'dp-icon'); b.append(pic(id), el('span', '', FILES[id].t)); b.onclick = () => launch(id); icons.append(b); }
  const out = el('button', 'dp-icon dp-off'); out.append(pic('off'), el('span', '', 'Log Off')); out.onclick = stand; const sh = G.pd?.shift, st = el('aside', 'dp-sticky'); st.append(el('b', '', 'Do not forget'), el('p', '', sh?.stops?.length || sh?.calls ? `${sh.stops.length} ${sh.stops.length === 1 ? 'stop' : 'stops'} and ${sh.calls} ${sh.calls === 1 ? 'call' : 'calls'} so far this shift. Goose: still at large.` : 'Six open reports. Five are about the goose.'));
  const clock = el('time'), tell = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }; tell(); clockT = setInterval(tell, 5000);
  desk.append(el('div', 'dp-mark', 'Kennard Police'), icons, st, out); task.append(el('b', '', 'Kennard PD'), clock); root.append(desk, task); E.replaceChildren(root); E.classList.add('pc'); E.hidden = false; badge(); addEventListener('keydown', key, true); G.board = { close: off }; [523, 659, 784].forEach((f, i) => G.sound.tone(f, .12, i * .09, .05, 'triangle'));
}

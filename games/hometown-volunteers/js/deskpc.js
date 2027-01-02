// The computer on the desk in the police office. A made-up desktop with real files in it: everything is read from what
// the player has really done, each time a file is opened, so nothing in here can go out of date.
// The runners file only ever shows what has already happened. What comes next stays a mystery.
import * as BB from './badbatch.js';
import { gnomePage } from './fun.js';
import { petPage } from './pets.js';
import { KINDS, wild, wildPage } from './wildnotes.js';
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
  fishing: '<path fill="#7fb0a6" d="M6 24c6-9 16-12 24-7 3 2 5 4 7 6l7-7v16l-7-7c-2 3-4 5-7 7-8 4-18 1-24-8z"/><circle cx="14" cy="22" r="2.200" fill="#12202a"/><path d="M22 17c2 4 2 10 0 14" fill="none" stroke="#12202a" stroke-width="2"/>',
  animals: '<g fill="#f4c152"><ellipse cx="24" cy="32" rx="11" ry="9.500"/><ellipse cx="10" cy="22" rx="4.500" ry="6"/><ellipse cx="19" cy="13" rx="4.500" ry="6.500"/><ellipse cx="29" cy="13" rx="4.500" ry="6.500"/><ellipse cx="38" cy="22" rx="4.500" ry="6"/></g>',
  wildlife: '<path fill="#3f6b35" d="M4 8h40v34H4z"/><path fill="#2c4d26" d="M4 30c10-5 30-5 40 0v12H4z"/><path fill="#c98a4b" d="M18 38V26l-5-3 3-5 6 2h10l3 4v14h-3v-9h-9v9z"/><path fill="none" stroke="#f0e2c0" stroke-width="2" stroke-linecap="round" d="M16 18l-4-7M17 18l1-8M12 14l-3-1M18 13l3-2"/>',
  runners: '<path fill="#d8a441" d="M4 11h15l4 5h21v26H4z"/><path fill="#f0c463" d="M4 20h40v22H4z"/><circle cx="27" cy="25" r="2.800" fill="#5a3b10"/><path fill="none" stroke="#5a3b10" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" d="M25 29l-3 4 4 2-1 5M22 33l-5 2M25 30l5 1 2-2M25 29l-5-1-2 3"/>',
  games: '<rect x="3" y="13" width="42" height="24" rx="12" fill="#4b3fa7"/><path fill="#fff" d="M12 20h4v4h4v4h-4v4h-4v-4H8v-4h4z"/><circle cx="33" cy="22" r="3" fill="#ffd34d"/><circle cx="38" cy="28" r="3" fill="#ff6b5e"/><circle cx="31" cy="29" r="2.200" fill="#6fe08a"/>',
  tools: '<rect x="4" y="17" width="40" height="25" rx="4" fill="#1c6fd1"/><path fill="none" stroke="#8cc4ff" stroke-width="4" d="M16 17v-4a4 4 0 014-4h8a4 4 0 014 4v4"/><path fill="#124c93" d="M4 26h40v4H4z"/><rect x="20" y="23" width="8" height="10" rx="2" fill="#ffd34d"/>',
  off: '<path fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" d="M24 6v17M14.500 12a16 16 0 1019 0"/>'
};
const pic = id => { const i = el('i', 'dp-pic'); i.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${PIC[id]}</svg>`; return i; };

// ---------- the other games and tools on the site. Each opens in a window of its own. ----------
const SITE = 'https://jasongroce.com/', BOX = SITE + 'utilities/toolbox', svg = (bg, art) => `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" fill="${bg}"/>${art}</svg>`;
const sheet = '<path fill="#fff" d="M14 8h14l8 8v24H14z"/><path fill="#c9d6e4" d="M28 8l8 8h-8z"/>', dots = '<g fill="#fff"><circle cx="13" cy="24" r="3.5"/><circle cx="24" cy="24" r="3.5"/><circle cx="35" cy="24" r="3.5"/></g>';
const board = [0, 1, 2, 3].map(y => [0, 1, 2, 3].map(x => (x + y) % 2 ? `<rect x="${x * 12}" y="${y * 12}" width="12" height="12" fill="#7a4526"/>` : '').join('')).join('');
const GAMES = [['Army vs Aliens', SITE + 'games/army-vs-aliens/index.html', 'army'], ['Tanks: Broken Ground', SITE + 'games/tanks-broken-ground/index.html', 'tanks'], ['Coloring Book', SITE + 'games/coloring-book', 'coloring'], ['VFDDefender', SITE + 'games/vfddefender/index.html', 'vfd'], ['Witness Recall', SITE + 'games/pd-witness-recall/index.html', 'witness'],
  // a checkerboard with a black knight, two red checkers, and an X and an O
  ['Old School Board Games', SITE + 'games/old-school-board-games/index.html', svg('#e9c896', board + '<path fill="none" stroke="#1f5fa8" stroke-width="2.6" stroke-linecap="round" d="M3.500 3.500l5.500 5.500M9 3.500L3.500 9"/><circle cx="42" cy="6" r="3.200" fill="none" stroke="#1f7a46" stroke-width="2.600"/><g stroke="#8e1712" stroke-width="1"><ellipse cx="40" cy="42" rx="6" ry="3.400" fill="#a81f18"/><ellipse cx="40" cy="39" rx="6" ry="3.400" fill="#d9342b"/></g><path fill="#17181a" stroke="#f7ead2" stroke-width="1.300" stroke-linejoin="round" d="M11 43h21v-4l-3-2c1-7 3-10 2-17-1-6-5-9-10-10l-2-4-3 5c-4 3-6 7-8 13l3 4 5-2 4-1c0 4-5 6-6 12l-3 2z"/><circle cx="18" cy="17" r="1.500" fill="#f7ead2"/>')],
  ['See more games', SITE + 'games/index.html', svg('#4b3fa7', dots)]];
const TOOLS = [['Shrink a picture', 'image-compress', svg('#1f7a8c', '<rect x="9" y="12" width="30" height="24" rx="2" fill="#fff"/><circle cx="17" cy="19" r="3" fill="#f4c152"/><path fill="#2e8b57" d="M11 34l9-10 6 6 5-5 6 9z"/>')], ['Join PDFs', 'pdf-merge', svg('#b3261e', '<path fill="#f3c9c5" d="M9 7h17v24H9z"/><path fill="#fff" d="M20 15h19v26H20z"/><path fill="none" stroke="#b3261e" stroke-width="3.400" stroke-linecap="round" d="M29.500 22v12M23.500 28h12"/>')],
  ['Split a PDF', 'pdf-split', svg('#8c3a1f', sheet + '<path stroke="#8c3a1f" stroke-width="2.600" stroke-dasharray="4 3" d="M9 27h30"/>')], ['Make a QR code', 'qr-generator', svg('#17181a', '<g fill="none" stroke="#fff" stroke-width="3.400"><path d="M10 10h9v9h-9zM29 10h9v9h-9zM10 29h9v9h-9z"/></g><path fill="#fff" d="M27 27h5v5h-5zM35 27h5v5h-5zM31 32h5v4h-5zM27 36h5v4h-5zM36 36h4v4h-4zM22 9h3v8h-3zM22 21h3v4h-3zM9 22h7v3H9z"/>')],
  ['Count words', 'word-counter', svg('#2563a8', sheet + '<path fill="none" stroke="#2563a8" stroke-width="2.200" d="M18 21h14M18 26h14M18 31h9"/>')], ['Convert units', 'unit-converter', svg('#5b4a9c', '<path fill="none" stroke="#fff" stroke-width="3.800" stroke-linecap="round" stroke-linejoin="round" d="M11 18h25l-6-6M37 30H12l6 6"/>')],
  ['Open a data table', 'csv-studio', svg('#1f7a46', '<path fill="#fff" d="M9 11h30v26H9z"/><path fill="#bfe3cd" d="M9 11h30v7H9z"/><path fill="none" stroke="#1f7a46" stroke-width="1.800" d="M9 18h30M9 24.500h30M9 31h30M19 11v26M29 11v26"/>')], ['Zip up files', 'zip-create', svg('#a8741a', '<path fill="#f7d98a" d="M8 13h12l4 4h16v21H8z"/><path stroke="#6b4710" stroke-width="3" stroke-dasharray="2.500 2.500" d="M24 17v14"/><rect x="21" y="30" width="6" height="6" rx="1" fill="#6b4710"/>')]].map(([t, id, art]) => [t, `${BOX}/#tool=${id}`, art]).concat([['More tools', BOX, 'toolbox']]);
/** A folder of links. Picking one leaves the waiting screen up for when the player comes back. */
const links = (box, L, D, say) => { box.append(el('p', 'dp-lead', say)); const g = el('div', 'dp-games'); for (const [t, href, art] of L) { const a = el('a', 'dp-game'), i = art[0] === '<' ? el('b') : new Image(); a.href = href; a.target = '_blank'; a.rel = 'noopener'; if (art[0] === '<') i.innerHTML = art; else { i.src = `desk/${art}.webp`; i.alt = ''; } a.append(i, el('span', '', t)); a.onclick = () => setTimeout(() => D.wait(t), 60); g.append(a); } box.append(g); };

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
  notebook: () => metCount() * 100 + book.all.length, gnomes: G => (G.fun?.gnomes || []).filter(g => g.got).length, animals: () => get('hv-pets', []).length + goose(), fishing: () => get('hv-fish', {})?.pics || 0, wildlife: () => wild.get().length,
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
    page.append(el('h2', '', 'Around town'), table([['Garden gnomes', `${ga} of ${gb}`], ['Dogs and cats met', `${pets}${G.pets?.list?.length ? ' of ' + G.pets.list.length : ''}`], ['Animals seen on the walking trail', `${wild.get().length} of ${KINDS}`], ['Times the goose was walked home', num(goose())], ['Old Kennard stories', num(book.all.length)], ['Pistol range, best score', range ? `${range} of 200, ${medal(range)}` : 'Not shot yet'], ['Basketball', hoop.made ? `${num(hoop.made)} made, best streak ${num(hoop.best)}` : 'No baskets yet']]));
    const note = el('textarea'); note.rows = 4; note.maxLength = 2000; note.placeholder = 'Your own notes for the file'; note.setAttribute('aria-label', 'Your own notes for the file'); note.value = mine().note || ''; note.oninput = () => keep({ note: note.value }); page.append(el('h2', '', 'Notes'), note, el('p', 'dp-sub', n || sh.calls ? 'The goose is still at large.' : 'Six open reports. Five are about the goose.'));
    box.append(tools, page);
  } },
  notebook: { t: 'Town notebook', app: 'What you learned around town', fill(G, box) {
    const tabs = el('div', 'dp-tabs'), say = el('p', 'dp-lead'), list = el('div', 'dp-list'), go = k => {
      for (const b of tabs.children) b.setAttribute('aria-pressed', b.dataset.k === k); if (k === 'people') { const n = metCount(); people(list); say.textContent = `${n} ${n === 1 ? 'person' : 'people'} so far. Pick a name to read what they said, and add a note of your own.`; } else oldPage(list).then(([a, b]) => { say.textContent = `${a} of ${b} stories found. Ask people around town for the rest.`; });
    }; for (const [k, t] of [['people', 'People you met'], ['old', 'Old Kennard']]) { const b = el('button', '', t); b.dataset.k = k; b.onclick = () => { go(k); box.scrollTop = 0; }; tabs.append(b); } box.append(tabs, say, list); go('people');
  } },
  gnomes: { t: 'Gnome tracker', app: 'Case of the missing gnomes', fill(G, box) {
    const list = el('div', 'dp-list dp-two'), [a, b] = gnomePage(list, G); box.append(el('p', 'dp-big', `${a} of ${b} found`), bar(a, b), el('p', 'dp-lead', a >= b ? 'Every gnome is accounted for. Gus Gnomebody cried a little.' : `Reported by Gus Gnomebody. ${b - a} still out there.${a < 4 ? ' Find four and one rides on the back of your vehicle.' : ''}`), list);
  } },
  animals: { t: 'Loose animals', app: 'Animal tracker', fill(G, box) {
    const g = G.fun?.goose, n = goose(), card = el('div', 'dp-goose'), list = el('div', 'dp-list dp-two'), [a, b] = petPage(list, G);
    card.append(el('h2', '', 'The goose'), table([['Status', g?.done ? 'Home at the pond, for now' : 'At large'], ['Walked home by you', n === 1 ? '1 time' : `${n} times`], ['Bites', 'Do not ask']]), el('p', '', 'Stay behind it and walk slowly. It goes where you are not.'));
    box.append(card, el('h2', '', 'Dogs and cats'), el('p', 'dp-lead', `${a} of ${b} met. Walk up and pet them while you are on duty.`), bar(a, b), list);
  } },
  wildlife: { t: 'Trail wildlife', app: 'Woollybear Parkway Trail', fill(G, box) {
    const list = el('div'), [a, b] = wildPage(list); box.append(el('p', 'dp-big', `${a} of ${b} seen`), bar(a, b), el('p', 'dp-lead', a >= b ? 'Every animal on the trail is on file.' : 'Walk the trail west of town, look closely at an animal, and it shows up here.'), list);
  } },
  fishing: { t: 'Fishing log', app: 'Kennard Lake Estates', fill(G, box) {
    const list = el('div'), say = el('p', 'dp-lead', 'Opening the log'); box.append(say, list); import('./fishlog.js').then(m => { const [a, b, c] = m.fishPage(list), n = m.log.biggest().length; box.insertBefore(bar(a, b), list); say.textContent = c ? `Your largest fish of each kind, as photographed. ${a} of ${b} kinds so far${n ? '' : ', none with a picture yet'}. Every one of them went back in the pond.` : 'Nothing on file. The poles lean on the picnic table at the corner of Brandon Drive. Take one on your next quiet shift.'; }).catch(() => { say.textContent = 'The log would not open. Try again in a minute.'; });
  } },
  runners: { t: 'The runners', app: 'Open case', fill(G, box) {
    const s = BB.story, W = waiting().map(r => SERVICE[r]), any = MARK.runners(), sec = (t, L, none) => { box.append(el('h2', '', t)); if (!L.length) box.append(el('p', 'dp-lead', none)); else { const u = el('ul'); for (const q of L) u.append(el('li', '', q)); box.append(u); } };
    box.append(el('p', 'dp-stamp', s.last ? 'Case closed' : any ? 'Open case' : 'Nothing filed yet')); if (!any) { box.append(el('p', 'dp-lead', 'People keep calling about runners on the road by the park. They never stop. Nobody has talked to one yet. This file fills itself in when somebody does.')); }
    else {
      const P = (BB.PAGES || []).filter(p => { try { return p.on(); } catch { return 0; } }); if (P.length) for (const p of P) { const a = el('article', 'dp-entry'); a.append(el('h3', '', p.t)); for (const t of typeof p.d === 'function' ? p.d() : p.d) a.append(el('p', '', t)); box.append(a); }
      else sec('Finished so far', BB.BB_LEVELS.filter(l => s.parts.includes(l.id)).map(l => `${SERVICE[l.role]}: ${l.name}`), 'No part of this is finished yet.');
      sec('Runners you talked with', s.met, 'None yet.'); sec('What we know', s.clues.map(c => { try { return BB.clueText(c)[0] + '.'; } catch { return ''; } }).filter(Boolean), 'No clues yet. Talk to them, and look closely.');
    }
    if (!s.last) box.append(el('h2', '', 'Next'), el('p', 'dp-lead', W.length ? `Something is waiting on the calls list for ${W.length > 1 ? W.slice(0, -1).join(', ') + ' and ' + W.at(-1) : W[0]}. What it is, nobody knows.` : BB.nextLead().text)); else if (BB.NOTE) box.append(el('p', 'dp-lead', BB.NOTE));
  } },
  games: { t: 'Games', app: 'Break room', fill(G, box, D) { links(box, GAMES, D, 'Each one opens in a new window. Your shift waits right here until you come back.'); } },
  tools: { t: 'Utilities', app: 'Browser Toolbox', fill(G, box, D) { links(box, TOOLS, D, 'Real tools you can use. They open in a new window, and your shift waits right here.'); } }
};
const ORDER = ['record', 'notebook', 'fishing', 'gnomes', 'animals', 'wildlife', 'runners', 'games', 'tools'];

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
  const D = { back() { root.querySelector('.dp-wait')?.remove(); snd(720); badge(); }, wait(t) { D.wake(); const w = el('div', 'dp-wait'), box = el('div'), a = el('button', 'main', 'Return to desktop'), b = el('button', '', 'Stand up'); a.onclick = D.back; b.onclick = stand; box.append(el('h2', '', 'Welcome back'), el('p', '', `${t.replace("See more", "More")} opened in a new window. Your shift is right where you left it.`), a, b); w.append(box); root.append(w); a.focus({ preventScroll: true }); }, wake() { root.querySelector('.dp-wait')?.remove(); } };
  for (const id of ORDER) { const b = W[id] = el('button', 'dp-icon'); b.append(pic(id), el('span', '', FILES[id].t)); b.onclick = () => launch(id); icons.append(b); }
  const out = el('button', 'dp-icon dp-off'); out.append(pic('off'), el('span', '', 'Log Off')); out.onclick = stand; const sh = G.pd?.shift, st = el('aside', 'dp-sticky'); st.append(el('b', '', 'Do not forget'), el('p', '', sh?.stops?.length || sh?.calls ? `${sh.stops.length} ${sh.stops.length === 1 ? 'stop' : 'stops'} and ${sh.calls} ${sh.calls === 1 ? 'call' : 'calls'} so far this shift. Goose: still at large.` : 'Six open reports. Five are about the goose.'));
  const clock = el('time'), tell = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }; tell(); clockT = setInterval(tell, 5000);
  desk.append(el('div', 'dp-mark', 'Kennard Police'), icons, st, out); task.append(el('b', '', 'Kennard PD'), clock); root.append(desk, task); E.replaceChildren(root); E.classList.add('pc'); E.hidden = false; badge(); addEventListener('keydown', key, true); G.board = { close: off }; [523, 659, 784].forEach((f, i) => G.sound.tone(f, .12, i * .09, .05, 'triangle'));
}

// The Everlap: a running club, a very small bottle, and somebody called the Refill.
// This file holds what the police and medic parts share: who the runners are, what they say, the clues, which part is
// open, and the pages pinned up on the board at the fire station. Every person, club and product here is made up.
import * as THREE from 'three';
import { Person } from './person.js';
import { look } from './folk.js';
import { canvasTex, wrapAngle, damp } from './util.js';
import { mixed } from './steps.js';
import { hang } from './wardrobe.js';
import { H } from './human.js';

// ---------- what is remembered between calls, for all three services ----------
const KEY = 'hometown-everlap', blank = () => ({ met: [], clues: [], parts: [], seller: Math.random() < .5 ? 'rex' : 'sunny', last: 0 });
let st; try { st = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { st = blank(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { } };
save();
export const story = st, did = (...ids) => ids.some(i => st.parts.includes(i));
export const finished = id => { const i = CHAIN.findIndex(c => c.includes(id)), first = i >= 0 && !over(i); if (!st.parts.includes(id)) st.parts.push(id); if (first && !ALL && CHAIN.some((_, n) => !over(n))) st.rest = 1; save(); };
/** A regular call or a training was finished: the next piece may turn up now. True when the story was waiting for that. */
export const rested = () => { if (!st.rest) return false; st.rest = 0; save(); return true; };
export const closeCase = how => { st.last = { who: st.seller, how }; finished('bb4'); };
/** Played again after an arrest, the Refill may be the other one this time. */
export const fresh = () => { if (!st.last) return; st.seller = Math.random() < .5 ? 'rex' : 'sunny'; save(); };
const ALL = new URLSearchParams(location.search).get('everlap') === 'all';

// ---------- which parts are open ----------
export const BB_LEVELS = [
  { id: 'bb1p', role: 'police', kind: 'Mystery 1', wx: 'clear', name: 'One more lap', does: 'Runners all over the road by the park. None of them want to stop and talk.' },
  { id: 'bb2p', role: 'police', kind: 'Mystery 2', wx: 'clear', name: 'Not drunk, not right', does: 'A driver is all over the road. Find out what is really wrong.' },
  { id: 'bb3p', role: 'police', kind: 'Mystery 3', wx: 'clear', name: 'Three down at the park', does: 'The whole club is sick at once. Keep order, and keep your eyes open.' },
  { id: 'bb4', role: 'police', kind: 'Mystery 4', wx: 'clear', name: 'The Refill', does: 'Somebody is meeting runners in the park on South Vine Street.' },
  { id: 'bb1e', role: 'ems', kind: 'Mystery 1', wx: 'clear', name: 'Free checkups', does: 'A table by the running path. Two runners, and one very green drink.' },
  { id: 'bb2e', role: 'ems', kind: 'Mystery 2', wx: 'clear', name: 'Runner down', does: 'She was on her last lap. It was not supposed to be her last lap.' },
  { id: 'bb3e', role: 'ems', kind: 'Mystery 3', wx: 'clear', name: 'Sick at the water table', does: 'Three sick runners and one of you. Who comes first?' },
  { id: 'bb5f', role: 'fire', kind: 'Mystery 3', wx: 'clear', name: 'Nobody at the wheel', does: 'A box truck in the ditch, and no driver.' },
  { id: 'bb5p', role: 'police', kind: 'Mystery 3', wx: 'clear', name: 'The jogger on the trail', does: 'Footprints, a wrapper, and a truck full of trouble.' }
];
// One chain of scenes, whoever plays them. Each one opens the next. The sick morning at the park can be played as either crew.
const CHAIN = [['bb1p'], ['bb2p'], ['bb1e'], ['bb2e'], ['bb3e', 'bb3p'], ['bb5f'], ['bb5p'], ['bb4']];
export const STEPS = [[0, 1], [2, 3, 4], [5, 6], [7]];
const CREW = { police: 'the police', ems: 'the medics', fire: 'the fire department' }, roleOf = id => BB_LEVELS.find(l => l.id === id).role, over = i => did(...CHAIN[i]);
// Anybody who got further before keeps it: everything up to one past the furthest finished scene is open.
const reach = i => { let f = -1; CHAIN.forEach((_, n) => { if (over(n)) f = n; }); return i <= f + 1; };
// After each new scene the story rests until one regular call or training is done (st.rest). Finished scenes stay open.
const open = i => ALL || over(i) || !st.rest && reach(i), REST = 'The trail is quiet for now. Take one regular call or training, look around town, and the next piece of the mystery turns up on a menu.';
/** Nothing when a part can be played, on any service. */
export function locked(l) { const i = CHAIN.findIndex(c => c.includes(l.id)); return i < 0 || open(i) ? '' : 'Locked'; }
/** Where the story goes next, in words that give nothing away. */
export function nextLead() { const i = CHAIN.findIndex((_, n) => !over(n) && open(n)); if (i < 0) return st.rest && !ALL ? { role: null, rest: 1, text: REST } : { role: null, text: 'The mystery is solved.' }; const role = roleOf(CHAIN[i][0]); return { role, text: `The next piece of the mystery is with ${CREW[role]}.` }; }
export const nextNote = role => { const n = nextLead(); return n.rest ? n.text : !n.role ? '' : n.role === role ? 'The next piece of the mystery is waiting on your menu.' : n.text + ' The mystery box on your menu takes you there.'; };
const turn = {};
/** The four boxes on every menu. They never say what is inside. */
export function boxes(role) {
  return STEPS.map((S, n) => {
    const kind = 'Mystery ' + (n + 1), k = S.filter(over).length, mine = i => CHAIN[i].find(id => roleOf(id) === role), done = k === S.length, base = { box: 1, id: 'bbox' + n, kind, name: '?', done, part: !done && k && S.length > 1 ? `${k} of ${S.length} found` : '' };
    if (done) { const L = S.map(mine).filter(Boolean); return { ...base, text: L.length ? 'Solved. Play it again any time.' : 'Solved by another crew.', play: L.length ? () => L[(turn[n] = (turn[n] ?? -1) + 1) % L.length] : null }; }
    const go = S.find(i => !over(i) && open(i) && mine(i)); if (go !== undefined) return { ...base, text: 'Something is waiting for you.', play: () => mine(go), lit: n === 3 };
    const far = S.find(i => !over(i) && open(i)); if (far !== undefined) { const r = roleOf(CHAIN[far][0]); return { ...base, text: `This piece is with ${CREW[r]}. Go there.`, href: r + '.html' }; }
    return { ...base, text: S.some(i => !over(i) && reach(i)) ? 'Quiet for now. Finish one regular call or training, then look here again.' : 'Locked', shut: 1 };
  });
}
/** The story moves to another crew by itself: the page changes and their call starts at their station. */
export const callUrl = (role, id) => `${role}.html?call=${id}${ALL ? '&everlap=all' : ''}`;
/** What the report offers next: the same crew's next piece, or a switch to the crew that has it. */
export function handOver(id, role) {
  const n = CHAIN.findIndex(c => c.includes(id)); if (n < 0) return null; const i = CHAIN.findIndex((_, q) => !over(q) && open(q)); if (i !== n + 1) return null;
  const next = CHAIN[i].find(q => roleOf(q) === role) || CHAIN[i][0], r = roleOf(next); return r === role ? { text: 'Next piece of the mystery', id: next } : { text: `Switch to ${CREW[r]}`, url: callUrl(r, next), auto: id === 'bb5f' };
}

// ---------- the runners ----------
const wearing = (seed, f, top, legs, shoe, o = {}) => look(seed, f, { hairStyle: f ? 'bun' : 'short', beard: 0, topKind: 'plain', top, sleeve: .62, legKind: 'plain', legs, shoe, glasses: 0, hat: 0, jacket: 0, collar: 0, ...o });
const BLUE = '#2f7fe0', ORANGE = '#f07018';
export const RUNNERS = {
  rex: { n: 'Rex Fillmore', shoes: 'blue', tint: BLUE, look: wearing(611, 0, '#3f4650', '#202226', BLUE, { run: { size: .2, fit: .5, seed: 51, wear: { shorts: 1, legs: { a: '#202226', b: '#6d7986', c: '#6d7986', style: 'side' }, top: { cut: 'tee', a: '#3f4650' }, shoe: '#2f7fe0', lace: '#6d7986' } }, hair: '#3b2a1c', shape: { slim: .45, heavy: 0, old: .15, squareFace: .5 } }) },
  sunny: { n: 'Sunny Fillmore', shoes: 'orange', tint: ORANGE, look: wearing(617, 1, '#e8c14a', '#24262c', ORANGE, { run: { size: .22, fit: .5, seed: 3, freckles: .6, wear: { shorts: 0, legs: { a: '#24262c', b: '#e8c14a', c: '#e8c14a', style: 'side' }, top: { a: '#e8c14a', b: '#24262c', c: '#24262c', style: 'side' }, shoe: '#f07018', lace: '#e8c14a', ribbon: '#e8c14a' } }, hair: '#b98a45', shape: { female: 1, slim: .4, heavy: 0, old: .15 } }) },
  dale: { n: 'Dale Dashwell', look: wearing(623, 0, '#2f7d5b', '#23262b', '', { run: { size: .95, seed: 83, freckles: .2, wear: { shorts: 1, legs: { a: '#23262b', b: '#2f7d5b', c: '#2f7d5b', style: 'side' }, top: { cut: 'tee', a: '#2f7d5b' }, shoe: '#f4f4f2', lace: '#2f7d5b' } }, beard: 'short', shape: { heavy: .95, slim: 0, old: .3, roundFace: .6 } }) },
  penny: { n: 'Penny Pacer', look: wearing(629, 1, '#7a3fa0', '#1f2024', '', { run: { size: .5, seed: 35, wear: { shorts: 0, legs: { a: '#2b2140', b: '#7a3fa0', c: '#7a3fa0', style: 'side' }, top: { a: '#7a3fa0', b: '#2b2140', c: '#2b2140', style: 'side' }, shoe: '#ffffff', lace: '#7a3fa0', ribbon: '#b58ad6' } }, shape: { female: 1, heavy: .3, slim: 0, old: .3 } }) },
  bea: { n: 'Bea Breathless', look: wearing(631, 1, '#1f8f9a', '#26272d', '', { run: { size: .85, seed: 27, moles: 12, wear: { shorts: 1, legs: { a: '#1d3b4a', b: '#1f8f9a', c: '#1f8f9a', style: 'side' }, top: { a: '#1f8f9a', b: '#1d3b4a', c: '#1d3b4a', style: 'side' }, shoe: '#f4fbfb', lace: '#1f8f9a', ribbon: '#7fd0d6' } }, shape: { female: 1, heavy: .95, slim: 0, old: .25, roundFace: .6 } }) },
  walt: { n: 'Walt Windsprint', look: wearing(641, 0, '#c23b30', '#2b2e35', '', { run: { size: .14, seed: 91, moles: 14, freckles: .3, wear: { shorts: 1, legs: { a: '#2b2e35', b: '#c23b30', c: '#c23b30', style: 'side' }, top: { cut: 'tank', a: '#c23b30' }, shoe: '#f4f4f2', lace: '#c23b30' } }, hairStyle: 'bald', shape: { slim: .8, heavy: 0, old: .35 } }) },
  marv: { n: 'Marv Mileage' },
  tess: { n: 'Tess Treadlight', look: wearing(647, 1, '#d8577c', '#202126', '', { run: { size: .3, fit: .6, seed: 11, freckles: .8, wear: { shorts: 1, legs: { a: '#7d2f49', b: '#f0a6b8', c: '#f0a6b8', style: 'side' }, top: { a: '#d8577c', b: '#7d2f49', c: '#7d2f49', style: 'side' }, shoe: '#fff1f4', lace: '#f0a6b8', ribbon: '#f0a6b8' } }, shape: { female: 1, heavy: .15, slim: .2, old: .1 } }) }
};
export const seller = () => RUNNERS[st.seller], other = () => RUNNERS[st.seller === 'rex' ? 'sunny' : 'rex'], sellerId = () => st.seller, otherId = () => st.seller === 'rex' ? 'sunny' : 'rex';
// Shoes are shared by everyone in town, so a colored pair needs its own cloth.
export const shoes = (p, c) => { const b = p.part?.boot; if (!b || !c || p.runner && !p.runner.plain) return p; const m = b.material = b.material.clone(); m.color = new THREE.Color(c); return p; };
const dark = p => { const J = p.S.J[H.id.head], g = hang(p, 'head', new THREE.Vector3(0, J.y - .013, J.z + .0655)), m = new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: .12, metalness: .3 }); for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.SphereGeometry(.0225, 20, 12).scale(1.1, .85, .22), m); q.position.set(s * .031, 0, 0); q.rotation.y = s * .16; g.add(q); } };
export function runner(G, id, o = {}) {
  const R = RUNNERS[id], p = shoes(new Person(G.scene, 'civilian', { look: { ...R.look, ...o.look } }), R.tint); p.name = R.n; p.club = id; p.vx ||= 0; p.vz ||= 0; if (o.look?.glasses) dark(p); if (o.x !== undefined) p.place(o.x, o.z, o.yaw || 0); (G.cast ||= []).push(p); return p;
}
/** Shade and shadow: the same runner, dressed so nobody would know them. Except the shoes. */
export const SHADY = { hat: '#1c1f24', glasses: 1, jacket: '#2a2d33', topKind: 'plain', top: '#2a2d33', sleeve: 1.9, legs: '#1d1f23' };

// ---------- things on the grass that nobody walks through ----------
// G.solid: boxes { x, z, yaw, w, d } with half sizes. Moves p out of every one of them.
export function clearOf(G, p, r) { for (const b of G.solid || []) { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = p.x - b.x, dz = p.z - b.z, a = dx * c - dz * s, f = dx * s + dz * c, u = b.w + r - Math.abs(a), v = b.d + r - Math.abs(f); if (u <= 0 || v <= 0) continue; const m = u < v ? u * (a < 0 ? -1 : 1) : 0, n = u < v ? 0 : v * (f < 0 ? -1 : 1); p.x += m * c + n * s; p.z += -m * s + n * c; } }
// Runners keep an arm's length apart, whether they run or stand.
const APART = .95;
function spread(G, p) { for (const q of G.cast || []) { if (q === p || q.down) continue; let dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d >= APART) continue; if (d < .01) { dx = Math.cos(p.lap.a + G.cast.indexOf(p)); dz = Math.sin(p.lap.a + G.cast.indexOf(p)); d = 1; } const k = (APART - Math.min(d, APART)) * (q.lap && !q.still && !q.hop ? .5 : 1) || APART; p.x += dx / d * k; p.z += dz / d * k; } }

// ---------- laps. They run until you walk up, stand still while you talk, and are gone again. ----------
export const PARK = { x: -106, z: 283 };
export function laps(G, p, o) {
  p.own = 1; p.lap = { a: 0, pace: 2.6, cx: PARK.x, cz: PARK.z, rx: 12, rz: 16, side: 0, ...o }; const L = p.lap, step = p.update, at = a => [L.cx + Math.cos(a) * (L.rx + L.side), L.cz + Math.sin(a) * (L.rz + L.side)]; [p.x, p.z] = at(L.a);
  p.update = function (dt) {
    const m = G.state === 'foot' ? G.me : null, d = m ? Math.hypot(m.x - this.x, m.z - this.z) : 99; this.hop = this.talking || d < 5 && !this.met && !this.gone;
    if (this.still) { this.vx = this.vz = 0; } else if (this.hop) {
      this.vx = damp(this.vx, 0, 6, dt); this.vz = damp(this.vz, 0, 6, dt); this.yaw += wrapAngle(Math.atan2(m.x - this.x, m.z - this.z) - this.yaw) * (1 - Math.exp(-dt * 6)); this.watch = m;
    } else {
      L.rx = damp(L.rx, L.rx1 ?? L.rx, .8, dt); L.rz = damp(L.rz, L.rz1 ?? L.rz, .8, dt); L.cx = damp(L.cx, L.cx1 ?? L.cx, .8, dt); L.cz = damp(L.cz, L.cz1 ?? L.cz, .8, dt); this.watch = null; const r = Math.max(1.2, Math.hypot((L.rx + L.side) * Math.sin(L.a), (L.rz + L.side) * Math.cos(L.a))), t = at(L.a), dx = t[0] - this.x, dz = t[1] - this.z, D = Math.hypot(dx, dz), v = Math.min(3.6, L.pace + D * .5); if (D < 2.6) L.a += L.pace / r * dt; const q = at(L.a + Math.min(.6, 1.3 / r)), ex = q[0] - this.x, ez = q[1] - this.z, e = Math.hypot(ex, ez) || 1;
      this.vx = damp(this.vx, ex / e * v, 4, dt); this.vz = damp(this.vz, ez / e * v, 4, dt); if (d < 1) { this.vx += (this.x - m.x) * 2 * dt * 10; this.vz += (this.z - m.z) * 2 * dt * 10; } this.x += this.vx * dt; this.z += this.vz * dt; const c = G.eng?.inside?.(this.x, this.z, .5); if (c) { const w = (c.l < 0 ? -1 : 1) * L.pace * 1.2 * dt; this.x += Math.cos(G.eng.yaw) * w; this.z -= Math.sin(G.eng.yaw) * w; } this.yaw += wrapAngle(Math.atan2(this.vx, this.vz) - this.yaw) * (1 - Math.exp(-dt * 8));
    }
    if (!this.still) { spread(G, this); clearOf(G, this, .35); G.eng?.pushOut?.(this, .33); } step.call(this, dt); this.root.position.y = 0;
  }; return p;
}

// ---------- talking ----------
// nodes: name -> { t, who, o: [[what you say, where it goes, { clue, kind, need, say }]] }. A place of null ends it.
export function talk(G, who, nodes, start = 'hi', done, p) {
  const D = G.pd; if (p) { p.talking = true; G.facing = p; G.yaw = Math.atan2(p.x - G.me.x, p.z - G.me.z); G.pitch = -.04; } G.radioQ = []; G.talked = 1; const end = () => { D.close(); G.facing = null; if (p) { p.talking = false; p.met = 1; } done?.(); };
  const show = key => { if (typeof key === 'function') { D.close(); G.facing = null; if (p) p.talking = false; return key(); } if (!key) return end(); const q = nodes[key], L = q.o.filter(o => !o[2]?.need || o[2].need()); D.show({ who: q.who || who, text: typeof q.t === 'function' ? q.t() : q.t, opts: (q.keep ? L : mixed(L)).map(([label, next, e = {}]) => [label, () => { e.do?.(); if (e.clue) clue(G, e.clue); show(next); }]) }); }; show(start);
}
export const meet = n => { if (!st.met.includes(n)) { st.met.push(n); save(); } };

// What each runner has to say. ask: a question, their answer, and 1 when it was the kind thing to ask.
const HEAR = {
  penny: ['Can we make this quick? If I stop too long, the lap does not count.', [['What is the little bottle everyone has?', 'It is a peptide. I do not know what that means, but it comes in a very small bottle, so it must be strong.'], ['Would you show that bottle to your pharmacist?', 'My pharmacist? Huh. Nobody in the club ever said that out loud. I might.', 1], ['Who is Coach Janet?', 'Nobody has met Coach Janet. She texts at sunup. She says rest is just running lying down.', 0, 'sunup']]],
  dale: ['Hey! Lap nineteen! Have you tried Jan Juice? It is green. All the way down.', [['How does it taste?', 'Like a lawn that is mad at you. I have two a day.'], ['How are you feeling, though?', 'I feel amazing. I have not felt my left foot since Tuesday, but amazing.', 1], ['Where do the small bottles come from?', 'The Refill comes to the park. I have said too much.', 0, 'refill']]],
  bea: ['I started this to feel better. Now I start to feel better when it is over.', [['What do they have you taking?', 'Something for the pounds. It came in a bag with no name on it. Everybody else took theirs, so I took mine.'], ['Did you ask your own doctor?', 'My doctor? No. The website had a doctor. Well, a man in a coat. You are right. I will call mine.', 1], ['Who brings it?', 'We call them the Refill. They wear a hat. It is all very exciting for a Tuesday.', 0, 'refill']]],
  walt: ['We are not a cult. Cults have a building.', [['Nobody said cult', 'Good. Because the vests are optional. The first week.'], ['Can you stop whenever you want?', 'Of course I can. (He looks back at the road.) I am choosing not to.', 1], ['When does the club meet?', 'Sunup, by the ball field. That is when the Refill... that is when we stretch.', 0, 'sunup']]],
  rex: ['I just hand out water. Anybody would.', [['Nice blue shoes', 'Thanks. They are fast. I mean, they are comfortable.'], ['Do you take the bottles too?', 'Me? No. I am more of a banana person.'], ['Is everybody in the club all right?', 'They signed up for this. Well, they nodded at it.', 1]]],
  sunny: ['Hydrate! That is all I do here. I am basically a fountain.', [['Nice orange shoes', 'You can see them from the moon. I should think about that.'], ['Do you take the bottles too?', 'Oh, I never touch the stuff. I mean, what stuff?'], ['Is everybody in the club all right?', 'They look happy to me. Sweaty is a kind of happy.', 1]]],
  miles: ['Morning! Or whatever it is by now. I am between laps. There is no between laps.', [['Is this the club I keep hearing about?', 'The Everlap. We say “one more lap” when we leave. It saves time, because nobody ever leaves.'], ['Did a doctor give you those little bottles?', 'The website had a doctor. Well, a man in a coat. You think I should ask a real one? Fair.', 1], ['Where do you get them?', 'The Refill comes to the park. I have said too much. One more lap!', 0, 'refill']]],
  jolene: ['The Everlap? They asked me to join. I said no. They do not stop for pie.', [['Did anything else bother you?', 'They hand out a little bottle and nobody can say what is in it. I like to know what is in things. It is why I like pie.', 1, 'refill'], ['Where do they meet?', 'The park on South Vine Street, at sunup. They run in a circle and call it progress.', 0, 'sunup'], ['You run a lot too, though', 'I run to the pie. It is a system. I eat, I rest, I feel good. Ask them the last time they rested.']]]
};
const LEAVE = ['One more lap!', 'My heart rate is getting lonely. One more lap!', 'I have to go. I can feel my shoes cooling. One more lap!', 'Coach Janet can tell when we stand still. One more lap!'];
/** One runner, two questions, and then they really have to go. */
export function hear(G, id, name, done, p) {
  const [hi, ask] = HEAR[id], nodes = { hi: { t: hi, o: [] } }, bye = id === 'jolene' ? 'Thirty-eight! Tell them to try the cherry.' : LEAVE[Math.floor(Math.random() * LEAVE.length)], put = (key, used) => ask.filter((_, i) => i !== used).map(([q, a, kind, c]) => { const i = ask.findIndex(z => z[0] === q), k = key + i, last = used !== undefined; nodes[k] = { t: a, keep: 1, o: last ? [['Take care of yourself out there', 'bye']] : [] }; if (!last) nodes[k].o = [...put('b', i), ['I will let you go', 'bye']]; return [q, k, { clue: c, do: () => { if (kind) G.stats.helped = (G.stats.helped || 0) + 1; } }]; });
  nodes.hi.o = put('a'); nodes.bye = { t: bye, o: [['See you around', null]] }; meet(name); talk(G, name, nodes, 'hi', done, p);
}
/** Free roam: the first talk with a runner is about the club. After that they are ordinary neighbors again. */
export function clubTalk(G, p) {
  if (!p.jog || p.club1) return false; const id = /Jolene/.test(p.folk.n) ? 'jolene' : /Miles/.test(p.folk.n) ? 'miles' : ['penny', 'dale', 'bea', 'walt'][p.i % 4], before = st.met.length; p.club1 = 1; p.busy = true; p.said = G.time + 1e4; G.stats.met = (G.stats.met || 0) + 1;
  hear(G, id, p.folk.n, () => { p.busy = false; p.said = G.time + 2.5; if (before < 2 && st.met.length >= 2 && !st.parts.length) G.hint('Something is going on with that running club. The police menu has a mystery waiting.', 9); }, p); return true;
}

// ---------- clues ----------
export const CLUES = {
  refill: ['The runners get their bottles from somebody they call the Refill', 'A name'], sunup: ['The club meets in the park on South Vine Street at sunup', 'A place and a time'],
  cup: ['The driver’s small bottle came from the internet, not from a pharmacy', 'The cup holder'], belt: ['The liquid in the runner’s bottle is cloudy. It should be clear', 'The running belt'],
  bird: ['The bird on the label faces left. On a real Skylark bottle it faces right', 'The wrong bird'], batch: ['All three sick runners had bottles with the same batch number', 'Three the same'],
  shoes: () => [`The person who brings the bottles wears a hat, dark glasses and ${seller().shoes} running shoes`, 'The shoes'],
  truck: ['A box truck full of spoiled health tonic crashed. There was no delivery address, and the driver jogged away', 'No address'],
  snack: ['The driver left a Jan Juice and a sports candy bar on the trail out of town', 'The trail'],
  dates: ['The supplements in the truck expired years ago. Somebody stuck new dates over the old ones', 'The dates']
};
export const CLUE_COUNT = Object.keys(CLUES).length;
export const clueText = id => (f => typeof f === 'function' ? f() : f)(CLUES[id]), has = id => st.clues.includes(id);
export function clue(G, id) { if (has(id)) return; st.clues.push(id); save(); G.after(.4, () => { G.sayNow('Evidence', clueText(id)[0] + '.'); G.sound.tone(880, .09, 0, .06, 'triangle'); G.sound.tone(1320, .16, .09, .06, 'triangle'); G.hint(`Clue ${st.clues.length} of ${CLUE_COUNT}. It is on the board at the fire station too.`, 6); }); }
export const NOTE = 'The people, the club and Skylark are made up. The danger is real: medicine from a website with no pharmacy behind it can be old, spoiled, mixed wrong or not what the label says. Ask a doctor or a pharmacist first. If somebody feels sick after taking something, call 911, or Poison Help at 1-800-222-1222.';

// ---------- the board at the fire station ----------
export const PAGES = [
  { t: 'The Everlap', on: () => 1, d: ['There is a running club in Kennard, and it does not stop. They go round the park on South Vine Street. They hate to stand still. When they leave, which is always, they say “one more lap.”', 'They drink something green called Jan Juice. They get orders by text at sunup from a Coach Janet nobody has met. And every one of them carries a very small bottle.', 'Pinned by Wanda: “I asked one to hold a wrench. She held it for a mile.”'], no: '' },
  { t: 'Not drunk', on: () => did('bb2p'), d: ['A driver was all over the road. He was gray, shaking and soaked in sweat. He had not had a drop to drink.', 'There was a small bottle in his cup holder. It was called Skylark. He bought it through the club, and the club bought it off a website. No doctor ever saw him.'], no: 'Nobody has pinned this one up yet.' },
  { t: 'Runner down', on: () => did('bb2e'), d: ['Tess Treadlight went down on the path with a bottle in her running belt. The liquid inside was cloudy.', 'She is all right. She asked if lying down counts as a rest day. Rescue 17 said yes, and to take several.'], no: 'Nobody has pinned this one up yet.' },
  { t: 'Three at once', on: () => did('bb3p', 'bb3e'), d: ['Three runners got sick at the same water table on the same morning. They all took a bottle from the same box.', 'Look at the label, somebody wrote. A real Skylark bird faces right. This one faces left. It is a copy.', 'So the question is not what is wrong with the runners. It is who is filling the box.'], no: 'Nobody has pinned this one up yet.' },
  { t: 'The box truck', on: () => did('bb5f', 'bb5p'), d: () => ['A box truck went into the ditch on West State Road 234, full of Jan Juice and health supplements. No delivery address. No driver, either. A neighbor says they jogged away, with good form.', did('bb5p') ? 'Police followed the trail out of town as far as anybody could. They found a Jan Juice and half a sports candy bar. Then the footprints ran out.' : 'The police are looking on the trail by the basketball court.', ...(did('bb5p') ? ['Every box in that truck had a new date stuck over an old one. It all went to the county as evidence.'] : [])], no: 'Nobody has pinned this one up yet.' },
  { t: 'The Refill', on: () => st.last, d: () => [`${RUNNERS[st.last.who].n} was the Refill. One of the club all along, in ${RUNNERS[st.last.who].shoes} shoes.`, 'The real order never came, so a cheap generic batch did. It came from a website and sat in a hot garage for weeks. It had a copied label and no FDA approval, and nobody ever tested it. It had spoiled.', st.last.how === 'full' ? 'They told the truth in the end, and showed police where the rest of the box was. Every bottle is accounted for.' : 'Police found the last box in the garage two days later. Every bottle is accounted for.', 'Everybody who got sick got better. And Coach Janet? A scheduled text somebody set up two years ago. Nobody ever turned it off.'], no: 'Nobody has pinned this one up yet.' }
];
export function readBoard(G) {
  const el = document.getElementById('board'), was = G.state, mk = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; }; G.state = 'card'; document.exitPointerLock?.();
  const box = mk('div', 'evl'), head = mk('header'), list = mk('div', 'pins'), close = () => { removeEventListener('keydown', key, true); el.hidden = true; el.replaceChildren(); G.state = was; G.board = null; }, key = e => { if (['Escape', 'KeyE', 'Enter'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); close(); } }, n = PAGES.filter(p => p.on()).length;
  head.append(mk('h2', '', 'What is going on with the Everlap?'), mk('p', '', n === PAGES.length ? 'The whole story, pinned up by the crew.' : `${n} of ${PAGES.length} pages so far. The crew pins up a new one when a part of the story is finished.`));
  for (const p of PAGES) { const on = p.on(), a = mk('article', on ? '' : 'off'); a.append(mk('h3', '', on ? p.t : '?')); for (const t of on ? typeof p.d === 'function' ? p.d() : p.d : [p.no]) a.append(mk('p', '', t)); list.append(a); }
  const a = mk('article', 'clues'); a.append(mk('h3', '', `Clues, ${st.clues.length} of ${CLUE_COUNT}`)); if (!st.clues.length) a.append(mk('p', '', 'None yet. Talk to the runners.')); else { const u = mk('ul'); for (const c of st.clues) u.append(mk('li', '', clueText(c)[0] + '.')); a.append(u); } list.append(a);
  if (st.last) { const b = mk('article', 'note'); b.append(mk('h3', '', 'From Rescue 17'), mk('p', '', NOTE)); list.append(b); }
  const go = mk('button', 'main', 'Back to the station'); go.onclick = close; box.append(head, list, go); el.replaceChildren(box); el.hidden = false; box.scrollTop = 0; addEventListener('keydown', key, true); G.board = { close };
}
/** The cork board itself, for the station's own room builder. Pages show up on it as the parts get finished. */
export const BOARD_AT = { x: 7.3, y: 1.52, w: 1.3, h: .9 };
export function corkBoard(k, use) {
  const tex = canvasTex(1024, 708, (g, w, h) => {
    h ||= 708; g.fillStyle = '#b98a55'; g.fillRect(0, 0, 1024, 708); for (let i = 0; i < 5200; i++) { g.fillStyle = ['#a87741', '#c99c66', '#8f6335', '#d3aa76'][i % 4]; g.globalAlpha = .55; g.fillRect(Math.random() * 1024, Math.random() * 708, 2 + Math.random() * 4, 2 + Math.random() * 3); } g.globalAlpha = 1;
    const spots = [[40, 120, 270, 260, -.03], [350, 96, 250, 235, .025], [640, 118, 250, 235, -.02], [110, 410, 270, 250, .03], [424, 392, 250, 270, -.02], [700, 380, 290, 280, .02]];
    g.fillStyle = '#f7f1df'; g.fillRect(250, 18, 520, 62); g.fillStyle = '#8f1f1a'; g.font = '700 46px "Barlow Condensed","Arial Narrow",sans-serif'; g.textAlign = 'center'; g.fillText('WHO IS THE REFILL?', 510, 65);
    const mid = spots.map(([x, y, w, h]) => [x + w / 2, y + 12]); g.strokeStyle = '#b3201c'; g.lineWidth = 4;
    PAGES.forEach((p, i) => { const [x, y, w, h, r] = spots[i], on = p.on(); g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(r); g.fillStyle = '#0003'; g.fillRect(-w / 2 + 6, -h / 2 + 8, w, h); g.fillStyle = on ? '#fbf8ee' : '#d9cba9'; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = '#23262a'; g.font = `700 ${on ? 34 : 120}px "Barlow Condensed","Arial Narrow",sans-serif`; if (on) { g.fillText(p.t, 0, -h / 2 + 58); g.fillStyle = '#6b7074'; for (let l = 0; l < 7; l++) g.fillRect(-w / 2 + 24, -h / 2 + 84 + l * 21, (w - 48) * (l === 6 ? .5 : .82 + (l * 37 % 17) / 100), 6); } else { g.fillStyle = '#8a7a56'; g.fillText('?', 0, 44); } g.restore(); });
    g.beginPath(); mid.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); for (const [x, y] of mid) { g.fillStyle = '#d2261f'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); }
  }, { repeat: false }), { w, h } = BOARD_AT; use('evw', new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: .6 })); use('evp', new THREE.MeshStandardMaterial({ map: tex, roughness: .9 }));
  k.box('evw', w + .08, h + .08, .03, 0, 0, .0, .006); k.put('evp', new THREE.PlaneGeometry(w, h), 0, 0, .018);
}
/** For the pictures and the tests. */
export const reset = o => { Object.assign(st, blank(), { last: 0 }, o); save(); };

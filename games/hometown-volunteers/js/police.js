// The Kennard patrol officer: radar, traffic stops, calls on the radio, evidence and scenes.
// The rules follow the older Patrol game on jasongroce.com: see it yourself, say why, check the papers,
// then pick the answer that fits what you know. Every person and every plate here is made up.
import * as THREE from 'three';
import { clamp, wrapAngle } from './util.js';
import { Kit } from './models.js';
import { Person, stranger } from './person.js';
import { Drone, Engine } from './vehicles.js';
import { Cones } from './course.js';
import { jot, named, said } from './notes.js';

const V3 = THREE.Vector3, MPH = 2.237, FT = 3.281, $ = id => document.getElementById(id);
const touch = () => document.documentElement.classList.contains('touch'), key = (pc, tap) => touch() ? tap : pc;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), ft = m => Math.round(m * FT), cap = s => s[0].toUpperCase() + s.slice(1);
const street = r => (r?.name || 'a side street').replace(/^S /, 'South ').replace(/^N /, 'North ').replace(/^W /, 'West ').replace(/^E /, 'East ').replace(/^(North|South|East|West) (County Road \d+) S$/, '$2 South').replace(/ St$/, ' Street').replace(/ Dr$/, ' Drive').replace(/ Ct$/, ' Court').replace(/ Rd$/, ' Road');
const heading = yaw => ['north', 'west', 'south', 'east'][Math.round((wrapAngle(yaw - Math.PI) + Math.PI * 2) / (Math.PI / 2)) % 4];
const KINDS = { sedan: 'car', suv: 'SUV', pickup: 'pickup', van: 'van' }, SEAT = { sedan: .30, suv: .48, pickup: .66, van: .5 };

// Names carried over from the older game.
const NAMES = { m: ['Freddy Fatfoot', 'Darel Dragster', 'Leonard Lanes', 'Calvin Cross', 'Bobby Broadstreet'], f: ['Martha Maple', 'Tina Turnwell', 'Nina Northbound', 'Paula Parkway', 'Wanda Wideturn'] };
const MOOD = {
  calm: { hello: 'Good evening, officer.', why: 'You are right. I was not paying attention.', docs: 'Sure. License is in my wallet, registration is in the glove box.', where: 'Home from work. Just a few more blocks.', bye: 'Thank you. Have a safe night.' },
  nervous: { hello: 'Hi. Oh boy. Hi. What did I do?', why: 'I am so sorry. I have never been pulled over before.', docs: 'Yes, okay. My hands are shaking. Here.', where: 'To my sister’s. I was supposed to be there an hour ago.', bye: 'Thank you. I will slow down, I promise.' },
  cranky: { hello: 'What is the problem now?', why: 'Everybody drives like that on this road.', docs: 'Fine. Here. Can we make this quick?', where: 'That is my business. To the hardware store, if you have to know.', bye: 'Yeah. All right.' },
  chatty: { hello: 'Well hey there! You are out late.', why: 'Is that right? I was singing along with the radio and lost track.', docs: 'You bet. Do not laugh at the picture.', where: 'Choir practice! We are doing three songs Sunday.', bye: 'You stay safe out here, hon. We appreciate you.' }
};
const SAW = { speed: s => `going ${s.max} in a ${s.limit}`, stop: () => 'rolling through the stop sign', weave: () => 'drifting over the center line' };


export class Patrol {
  constructor(G, full = true) { // the people on police calls are only made for the police page
    this.G = G; this.dep = new Engine(G.scene, { patrol: true, sheriff: true }); this.dep.o.visible = false; this.dep.place(0, 1520, 0);
    this.folk = (full ? [303, 318, 327, 341] : []).map(n => { const p = new Person(G.scene, 'civilian', { look: stranger(n) }); p.root.visible = false; p.name = null; p.female = !!p.look.shape?.female; return p; });
    if (full) for (const n of [51, 64]) { const p = new Person(G.scene, 'medic', { seed: n }); p.root.visible = false; p.female = !!p.look.shape?.female; this.folk.push(p); } this.cab = null; this.shift = { stops: [], calls: 0 }; this.turnBy = 0; this.reset();
  }
  get warm() { return [this.dep.o, ...this.folk.map(p => p.root)]; }
  reset() {
    this.close(); this.S = this.last = this.offer = this.fire = this.ride = this.radar = this.near = null; this.custody = false; this.offerT = 45; this.said = {}; this.dep.o.visible = false; this.dep.siren = this.dep.lights = false; this.dep.place(0, 1520, 0);
    for (const p of this.folk) this.away(p); for (const c of this.G.traffic?.cars || []) { this.window(c, false); c.hold = c.parked = c.pull = c.run = c.keep = false; c.case = null; c.flat = 0; c.o.visible = false; c.dead = true; }
    $('fade').classList.remove('on');
  }
  away(p) { p.on = p.inCar = false; p.root.visible = false; p.sit = 0; p.act = null; p.wave = false; p.watch = null; p.vx = p.vz = 0; p.route = null; p.root.position.y = 0; }
  stand(i, x, z, yaw, act = 'talk') { const p = this.folk[i]; this.away(p); p.on = true; p.place(x, z, yaw); p.act = act; p.root.visible = true; this.turnBy++; const L = NAMES[p.female ? 'f' : 'm']; p.name = L[(this.turnBy + i) % L.length]; return p; }
  // Walks someone along a list of points, then turns them to face something.
  walk(p, pts, then) { p.route = pts.map(q => [...q]); p.after = then; p.act = null; }
  stepAlong(p, dt) { const q = p.route?.[0]; if (!q) return; const dx = q[0] - p.x, dz = q[1] - p.z, l = Math.hypot(dx, dz), v = 1.35; if (l < .12 || l < v * dt) { p.route.shift(); if (!p.route.length) { p.route = null; p.vx = p.vz = 0; p.after?.(p); } return; } p.vx = dx / l * v; p.vz = dz / l * v; p.x += p.vx * dt; p.z += p.vz * dt; p.yaw += wrapAngle(Math.atan2(dx, dz) - p.yaw) * (1 - Math.exp(-dt * 7)); }
  fade(f) { const e = $('fade').classList; e.add('on'); this.G.after(.42, () => { f(); e.remove('on'); }); }

  // ---------- every frame ----------
  update(dt, rest) {
    const G = this.G, P = G.role === 'police'; G.cones?.update(dt); if (rest || G.role === 'fire') { $('cop').hidden = true; return; }
    if (P) { if (G.state === 'drive') this.scan(dt); else this.radar = null; this.stops(dt); } if (this.fire && !this.fire.done) { this.fire.update(dt, this.fire.to); if (this.fire.done) G.truck.siren = false; } if (this.ride) this.ride.update(dt, this.ride.to);
    for (const p of this.folk) if (p.on && p.route) { this.stepAlong(p, dt); p.update(dt); } else if (p.on) { const m = G.state === 'foot' ? G.me : null, d = m ? dist(p, m) : 99; if (!p.inCar) { p.watch = d < 7 ? m : null; if (d < 5 && p.act !== 'hands') p.yaw += wrapAngle(Math.atan2(m.x - p.x, m.z - p.z) - p.yaw) * (1 - Math.exp(-dt * 4)); } else p.watch = d < 6 ? m : null; p.update(dt); if (p.inCar) p.root.position.y = 0; }
    const m = G.me; m.shot = Math.max(0, (m.shot || 0) - dt); const e = G.eng; if (Math.abs(e.v) < .3 && Math.hypot(e.x - 40, e.z + 3) < 16) e.hp = Math.min(100, e.hp + dt * 12);
    if (P && e.hp < 35 && !this.said.hp) { this.said.hp = 1; G.radio('Dispatch', 'P-1, your car sounds rough. Bring it by the station when you can.'); }
    if (G.call?.id === 'patrol') this.beat(dt);
  }
  // Radar reads the car most directly ahead. A violation only counts once you have seen it yourself.
  scan(dt) {
    const G = this.G, e = G.eng, T = G.traffic; let b = null, bs = 1e9, lead = null, ls = 1e9; for (const c of T.cars) {
      if (c.dead || c.parked) continue; const dx = c.x - e.x, dz = c.z - e.z, d = Math.hypot(dx, dz); if (d > 115) continue; const a = Math.abs(wrapAngle(Math.atan2(dx, dz) - e.yaw)), front = a < .15 + 1.6 / Math.max(4, d); if (front && d + a * 140 < bs) { bs = d + a * 140; b = c; }
      if (a < .5 && d < 34 && d < ls && Math.abs(wrapAngle(c.yaw - e.yaw)) < 1) { ls = d; lead = c; }
      if (c.seen || c.done || c.run) continue; if (front) { const over = c.v * MPH - T.limit(c); if (over > 8) { c.rad = (c.rad || 0) + dt; c.top = Math.max(c.top || 0, Math.round(c.v * MPH)); if (c.rad > .9) this.saw(c, 'speed'); } }
      if (c.bad === 'stop' && c.rolled && T.t - c.rolled < 1.2 && d < 80 && a < 1) this.saw(c, 'stop'); if (c.bad === 'weave' && d < 48 && a < .5 && c.v > 3) { c.wv = (c.wv || 0) + dt; if (c.wv > 3.2) this.saw(c, 'weave'); } }
    this.radT = (this.radT || 0) - dt; if (this.radT < 0 || this.radar?.c !== b) { this.radT = .22; this.radar = b && { c: b, v: Math.round(b.v * MPH), lim: T.limit(b), d: Math.hypot(b.x - e.x, b.z - e.z) }; } if (b?.seen && this.radar) b.seen.max = Math.max(b.seen.max || 0, b.pull || b.run ? 0 : this.radar.v); this.near = lead;
  }
  saw(c, t) { const G = this.G; c.seen = { t, max: Math.max(c.top || 0, Math.round(c.v * MPH)), limit: G.traffic.limit(c) }; G.sound.tone(1250, .07, 0, .08); G.sound.tone(1560, .09, .09, .08); this.flash = { t: G.time, text: `${cap(c.color)} ${KINDS[c.type]}, ${SAW[t](c.seen)}` }; }

  // ---------- a traffic stop, start to finish ----------
  stops(dt) {
    const G = this.G, e = G.eng, S = this.S; if (!S) { const c = this.near; if (G.state === 'drive' && G.call?.stops && e.lights && c && !c.pull && !c.done && (Math.abs(e.v) > 1.5 || c.v < 1 && c === G.call.only) && (!G.call.only || c === G.call.only)) { c.behind = (c.behind || 0) + dt; if (c.behind > (c.seen ? .8 : 2)) this.light(c); } else for (const c of G.traffic.cars) c.behind = 0; return; }
    const c = S.c; if (c.dead) { this.S = null; return; } if (S.run) return this.pursue(dt, S, c);
    if (c.stopped && !S.at) { S.at = G.time; this.seatDriver(S); } if (S.at && G.state === 'foot' && S.gap === undefined) S.gap = this.gap(c);
    if (S.outcome && G.state === 'drive' && !S.gone && !this.talk) this.finishStop(S);
  }
  corner(c) { const u = c.o.userData; return new V3(u.W / 2 - .02, 0, -u.L / 2 + .42).applyMatrix4(c.o.matrixWorld); }
  gap(c) { const e = this.G.eng; return Math.hypot(c.x - e.x, c.z - e.z) - (c.L + e.L) / 2; }
  light(c) { const G = this.G, S = this.S = { c, seen: c.seen, t: G.time, plate: c.plate }; c.keep = true; Object.assign(S, c.case || this.story(c)); c.behind = 0; if (S.flee && S.level < 5 && S.kind === 'plain') { c.run = true; c.o.userData.brake.value = .3; S.run = G.time; S.far = 0; G.radio('You', `Dispatch, P-1. ${cap(c.color)} ${KINDS[c.type]} is not stopping, ${street(c.r)}, heading ${heading(c.yaw)}.`); } else if (S.flee) this.flee(S); else c.pull = true; }
  // They run for the edge of town. Sometimes a deputy is close enough to help, sometimes it is only you.
  flee(S) { const G = this.G, c = S.c, L = G.graph.out || []; c.pull = c.stopped = false; c.run = c.keep = true; c.bad = false; c.o.userData.brake.value = .3; S.hard = true; S.run = G.time; S.radio = S.runRadio = false; let b = null, bs = -1e9; for (const q of L) { const d = Math.hypot(q.x - c.x, q.z - c.z), f = ((q.x - c.x) * Math.sin(c.yaw) + (q.z - c.z) * Math.cos(c.yaw)) / d, s = f * 1.6 + G.rnd() * .7 - d / 4000; if (s > bs) { bs = s; b = q; } } c.exit = b; S.exit = b; S.help = G.call?.id === 'chase' && !G.call.chaseLoose || G.rnd() < .5; S.stickAt = 26 + G.rnd() * 10; }
  story(c) { // what this driver is really dealing with
    const G = this.G, r = G.rnd(), seen = c.seen, over = seen?.t === 'speed' ? seen.max - seen.limit : 0; let q = { kind: 'plain', level: !seen ? 0 : over >= 20 ? 2 : 1 };
    if (seen?.t === 'weave' && r < .7) q = { kind: 'impaired', level: 4 }; else if (seen && r < .12) q = { kind: 'suspended', level: 3 }; else if (seen && r < .22) q = { kind: 'noins', level: 3 }; else if (seen && r < .30) q = { kind: 'stolen', level: 4 }; else if (over >= 14 && r > .9) q = { kind: 'plain', level: 2, flee: true }; if (seen?.t === 'weave' && q.kind === 'plain') q.phone = true; return q;
  }
  seatDriver(S) {
    const c = S.c, p = this.folk[this.turnBy++ % 2], U = c.o.userData.S, L = NAMES[p.female ? 'f' : 'm']; this.away(p); S.p = p; p.name = S.name = L[this.turnBy % L.length]; S.mood = MOOD[S.kind === 'impaired' ? 'chatty' : S.kind === 'stolen' ? 'nervous' : ['calm', 'nervous', 'cranky', 'chatty'][Math.floor(this.G.rnd() * 4)]];
    c.o.updateMatrixWorld(true); const z = S.z = U.doors[1] + .22, v = new V3(.40, 0, z - .04).applyMatrix4(c.o.matrixWorld); p.on = p.inCar = true; p.place(v.x, v.z, c.yaw); p.sit = SEAT[c.type]; p.root.visible = true; S.win = new V3(c.o.userData.W / 2 + .62, 0, z + .12).applyMatrix4(c.o.matrixWorld); this.window(c, true);
  }
  // Driver-side window down, with a dark cabin behind it instead of daylight.
  window(c, on) {
    const u = c.o.userData, U = u.S, w = u.open.value; if (!on) { w.set(0, 0); if (u.room) u.room.visible = false; return; } w.set(U.doors[1] + .06, U.doors[0] - .02); if (!u.room) { const at = z => { const P = U.roof; for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const a = P[i - 1], b = P[i]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); } return P.at(-1)[1]; }, z0 = Math.max(U.roof[1][0], U.doors[1] - 1), z1 = U.doors[0] - .06, h = U.W / 2 - .09, belt = U.deck[Math.floor(U.deck.length / 2)][1] - .02, V = [], P = (x, y, z) => V.push(x, y, z), ring = z => [[-h, U.low + .14, z], [h, U.low + .14, z], [h, belt, z], [h * .74, at(z) - .1, z], [-h * .74, at(z) - .1, z], [-h, belt, z]], steps = [z0, (z0 + z1) / 2, z1].map(ring); for (let i = 1; i < 3; i++) for (let j = 0; j < 6; j++) { const a = steps[i - 1][j], b = steps[i - 1][(j + 1) % 6], d = steps[i][j], f = steps[i][(j + 1) % 6]; if (j === 1 || j === 2) continue; for (const q of [a, b, d, b, f, d]) P(...q); } for (const R of [steps[0], steps[2]]) for (let j = 1; j < 5; j++) for (const q of [R[0], R[j], R[j + 1]]) P(...q);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.computeVertexNormals(); const room = u.room = new THREE.Group(), inner = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 1, side: THREE.DoubleSide })); room.add(inner); const k = new Kit(), s = SEAT[c.type], z = U.doors[1] + .22; for (const x of [.40, -.40]) { k.box('black', .5, .14, .5, x, s - .02, z + .05, .05); k.box('black', .48, .62, .13, x, s + .33, z - .26, .05, -.16); k.box('black', .24, .16, .09, x, s + .72, z - .33, .04, -.1); } k.put('black', new THREE.TorusGeometry(.18, .017, 10, 30), .40, s + .37, z + .53, -.42); k.box('black', h * 1.7, .16, .26, 0, s + .30, z1 - .12, .05); room.add(k.build()); c.o.add(room); } u.room.visible = true;
  }
  driverOut(S) { if (S.p) this.away(S.p); if (S.c) { const p = S.c; p.o.userData.room && this.window(p, true); } }

  // ---------- talking ----------
  show(d) { d.who = named(this.G, d.who); jot(this.G, d.who, d.text); this.talk = d; document.body.dataset.talk = '1'; document.exitPointerLock?.(); $('talkWho').textContent = d.who; $('talkText').textContent = d.text; $('talkOpts').replaceChildren(...d.opts.map(([t], i) => { const b = document.createElement('button'), n = document.createElement('kbd'); n.textContent = i + 1; b.append(n, t); b.onclick = () => this.pickOpt(i); return b; })); $('talk').hidden = false; }
  pickOpt(i) { const o = this.talk?.opts[i]; if (!o || this.G.state === 'pause') return; this.G.sound.tone(520, .05, 0, .06, 'triangle'); said(this.talk.who, o[0]); o[1](); }
  close() { this.talk = null; delete document.body.dataset.talk; if ($('talk')) $('talk').hidden = true; }
  talkKeys(I) { if (!this.talk) return false; for (let i = 0; i < 8; i++) if (I.hit('tool' + i)) { this.pickOpt(i); break; } return true; }
  ask(S, text) {
    const o = [], M = S.mood, say = (t, f) => () => { f?.(); this.ask(S, t); }, unexplained = () => { if (!S.why) { S.cold = (S.cold || 0) + 1; return true; } }, first = 'First, why did you stop me?';
    if (!S.why) o.push(['Say why you stopped them', say(S.seen ? S.phone ? 'I looked down at my phone. That was dumb.' : S.kind === 'impaired' ? 'Was I? I feel fine. Totally fine.' : M.why : 'I did not do anything though, did I?', () => { S.why = true; })]);
    if (!S.docs) o.push(['Ask for license and registration', () => { if (unexplained()) return this.ask(S, first); S.docs = true; this.ask(S, `${M.docs} ${S.kind === 'suspended' ? '(Dispatch: that license is suspended.)' : '(The license is valid.)'}`); }]); else if (!S.ins) o.push(['Ask for proof of insurance', say(S.kind === 'noins' ? 'It ran out in October. I have been meaning to fix that.' : 'Right here on my phone. It is current.', () => { S.ins = true; })]);
    if (S.why && !S.off) o.push(['Ask them to shut the car off', say(S.level >= 4 ? '(They look at the road ahead, then turn the key.) Fine.' : 'Sure thing.', () => { S.off = true; })]);
    if (!S.where) o.push(['Ask where they are headed', () => { if (unexplained()) return this.ask(S, first); S.where = true; this.ask(S, S.kind === 'impaired' ? 'Home. From, uh. Home, I think.' : S.kind === 'stolen' ? 'Just driving. Around. No place really.' : M.where); }]);
    if (!S.look) o.push(['Look and listen for warning signs', say(S.kind === 'impaired' ? '(Slurred words, red eyes, and a strong smell of alcohol.)' : S.kind === 'stolen' ? '(A chainsaw and a toolbox on the back seat, with somebody else’s name painted on them.)' : S.phone ? '(Clear eyes, clear speech. A phone face up on the seat.)' : '(Clear eyes, clear speech. Nothing out of place.)', () => { S.look = true; })]);
    if (S.look && !S.proof && S.kind === 'impaired') o.push(['Ask for a sobriety test', say('(They miss the line twice and lose their balance on the turn.)', () => { S.proof = true; })]); if (S.look && !S.proof && S.kind === 'stolen') o.push(['Ask about the tools', say('Those? They are... a friend’s. (Dispatch: that name reported them stolen this morning.)', () => { S.proof = true; })]);
    o.push(['Decide what to do', () => this.decide(S)]); this.show({ who: S.name, text, opts: o.slice(0, 6), S });
  }
  decide(S) { this.show({ who: 'Your call', text: 'What fits what you saw and what you found out?', S, opts: [['Let them go', 'release'], ['Give a warning', 'warn'], ['Write a ticket', 'ticket'], ['Tow the car', 'tow'], ['Arrest the driver', 'arrest']].map(([t, id]) => [t, () => this.outcome(S, id)]).concat([['Keep talking', () => this.ask(S, 'Anything else, officer?')]]) }); }
  right(S) { return !S.seen ? ['release'] : S.level >= 4 ? ['arrest'] : S.level === 3 ? ['ticket', 'tow'] : S.level === 2 ? ['ticket'] : ['warn', 'ticket']; }
  // Somebody with a lot to lose may run. A car that is shut off, and a radio call already made, make it far less likely.
  outcome(S, id) { if ((id === 'arrest' || id === 'tow') && S.level >= 3 && !S.bolted && this.G.call?.id !== 'stop' && this.G.rnd() < (S.off ? .12 : S.level >= 4 ? .62 : .3)) return this.bolt(S, id); this.settle(S, id); }
  settle(S, id) {
    const G = this.G, ok = this.right(S).includes(id), known = S.level < 3 || (S.kind === 'suspended' ? S.docs : S.kind === 'noins' ? S.ins : S.proof); S.outcome = id; S.ok = ok && !!known; const gone = id === 'tow' || id === 'arrest', papers = S.docs || id === 'release' || id === 'warn' || id === 'arrest';
    S.note = !S.seen ? ok ? 'You did not see a violation, so letting them go was right.' : 'You never saw a violation yourself. That stop had to end with letting them go.' : ok && !known ? 'Right answer, but you had not found the reason for it yet.' : ok && !papers ? 'Right answer. Check the license before you write it, though.' : ok ? { release: '', warn: 'A warning fits. They got the message.', ticket: S.level > 1 ? 'A ticket fits what you found.' : 'A ticket fits. A warning would have been fine too.', tow: 'That car should not be on the road. Good call.', arrest: 'Good arrest. You had the facts first.' }[id] : S.level >= 4 ? S.look ? 'That driver should not have been let back on the road.' : 'You missed something. Look and listen before you decide.' : S.level === 3 ? S.kind === 'suspended' ? 'Their license was suspended. That needed a ticket or a tow.' : 'They had no insurance. That needed a ticket or a tow.' : id === 'release' || id === 'warn' ? 'That was too fast for just a warning.' : 'That was more than the facts called for.';
    if (gone) { this.close(); this.fade(() => { this.driverOut(S); S.c.empty = true; if (id === 'arrest') this.custody = true; }); G.radio('You', id === 'arrest' ? 'Dispatch, P-1. One in custody. Send a tow for the car.' : 'Dispatch, P-1. Send me a tow truck.'); } else { this.show({ who: S.name, text: S.mood.bye, S, opts: [['Head back to your car', () => this.close()]] }); }
  }
  points(S) { const g = S.gap ?? 0; return [['You saw the violation', !!S.seen], ['Radioed before getting out', !!S.radio], ['Good space between the cars', g > 3.2 && g < 12], ['Touched the back corner', !!S.touched], ['Said why first', !!S.why && !S.cold], ['Right decision', !!S.ok]]; }
  finishStop(S) { const c = S.c; S.gone = true; this.last = S; this.S = null; c.done = true; c.seen = null; if (!c.empty) { this.window(c, false); if (S.p) this.away(S.p); c.pull = false; c.bad = false; c.pace = .85; c.keep = false; } S.score = this.points(S).filter(p => p[1]).length; this.shift.stops.push(S); this.G.eng.lights = false; if (this.G.call?.id === 'patrol') { this.G.radio('Police Chief', `${S.score} of 6 on that stop. ${S.note}`); if (this.custody) this.G.radio('Dispatch', 'P-1, bring your passenger to the station. A deputy will take them from there.'); } }

  // ---------- a driver who will not stop ----------
  pursue(dt, S, c) {
    const G = this.G, e = G.eng, d = dist(c, e), t = G.time - S.run; if (S.hard) { S.max = Math.max(S.max || 0, Math.abs(e.v) * MPH); if (d < 130) S.with = (S.with || 0) + dt; else S.lost = (S.lost || 0) + dt; S.close = d < 14 ? (S.close || 0) + dt : S.close || 0; if (!S.radio && t > 16 && !this.said.radio) { this.said.radio = 1; G.radio('Dispatch', `P-1, talk to me. Where are you? ${key('Press R.', 'Tap Radio.')}`); }
      if (S.exit && !S.sticks) { const q = Math.hypot(c.x - S.exit.x, c.z - S.exit.z), near = S.with / (S.with + (S.lost || 0) + .1); if (q < 420 && !S.edge) { S.edge = 1; G.radio('Dispatch', `P-1, that road is closed ahead. ${d < 110 ? 'Stay with them, they have nowhere to go.' : 'If you can not see them, you may lose them there.'}`); } if (q < 26) { if (near > .6 && d < 120) { S.sticks = 3; S.halt = G.time; S.corner = true; c.v = Math.min(c.v, 6); c.run = false; c.pull = true; this.seatDriver(S); this.deputy(c); G.radio('You', 'They are stopped at the road closed signs.'); } else return this.escaped(S, 'They got past the signs before you could see them.'); } } if ((S.gap2 = d > 240 ? (S.gap2 || 0) + dt : 0) > 11 && !S.sticks) return this.escaped(S, 'You lost sight of them.');
      if (S.radio && S.help && !S.sticks && (S.with || 0) > S.stickAt) { S.sticks = 1; G.radio('Deputy C-4', 'I have stop sticks down ahead of you. Back way off and give me room.'); } if (S.sticks === 1) { S.room = d > 26 && d < 190 ? (S.room || 0) + dt : Math.max(0, (S.room || 0) - dt); if (S.room > 3.5) { S.sticks = 2; c.flat = 9; G.sound.boom(.25); G.sound.boom(.2); G.radio('Deputy C-4', 'Got them! Tires are going flat. Stay behind them, do not pass.'); } }
      if (S.sticks === 2 && c.v < .4) { S.sticks = 3; S.halt = G.time; c.run = false; c.pull = true; this.seatDriver(S); this.deputy(c); } if (S.sticks === 3 && G.time - S.halt > 7 && !S.ready) { S.ready = true; G.radio('Deputy C-4', 'I am right here with you. Call them out.'); } if (S.out && G.time - S.out > 8 && G.call?.id !== 'chase') this.caught(S); return; }
    // an ordinary violation is not worth a chase through town
    if (t > 28 && !S.told) { S.told = true; G.radio('Police Chief', 'P-1, that is a traffic violation in a neighborhood. Shut it down. We have the plate.'); } if (d > 260 || t > 45) this.callOff(false); }
  callOff(good) { const S = this.S, c = S.c, G = this.G; c.keep = false; c.done = true; c.pace = 1.4; c.run = false; c.seen = null; c.bad = false; Object.assign(S, { outcome: 'called off', ok: good, gone: true, off: true, note: good ? 'Right call. Nobody gets hurt over a ticket. We have the plate.' : 'That chase went on too long for a traffic ticket. Take the plate and let it go.', score: good ? 5 : 2 }); this.last = S; this.S = null; G.eng.siren = G.eng.lights = false; this.shift.stops.push(S); G.radio('Police Chief', S.note); }
  // The driver changes their mind in the middle of the stop. You are on foot and your car is behind them.
  bolt(S, why) {
    const G = this.G, c = S.c; S.bolted = true; S.bad = why; this.show({ who: S.name, text: S.kind === 'stolen' ? 'No. No way. I am not going back.' : 'I am not doing this. I am going home!', S, opts: [['Step back from the car', () => this.close()], ['Reach in for the keys', () => { this.close(); S.reached = true; G.me.hp = Math.max(30, G.me.hp - 35); G.shake = 1; G.sayNow('Police Chief', 'Never reach into a car! It will drag you. Let it go and get back to your own.'); }]] });
    G.after(1.3, () => { if (!this.S || this.S !== S) return; if (S.p) { S.p.inCar = false; this.away(S.p); } this.window(c, false); c.hit = 0; this.flee(S); c.slowT = 9; G.sound.tone(180, .5, 0, .08, 'sawtooth'); G.sayNow('Dispatch', 'P-1, say again? Are they running?'); });
  }
  caught(S) { const G = this.G, c = S.c; this.fade(() => { this.away(S.p); }); G.eng.siren = G.eng.lights = this.dep.siren = false; c.empty = true; c.exit = null; c.done = true; c.keep = false; Object.assign(S, { outcome: 'arrest', ok: true, gone: true, score: S.radio ? 5 : 4, note: 'You stayed with them, called for help, and let the deputy come up with you. That is how it is done.' }); this.last = S; this.S = null; this.shift.stops.push(S); G.radio('Deputy C-4', 'One in custody. I will take them in for you.'); G.after(14, () => { this.dep.o.visible = false; this.dep.place(0, 1520, 0); this.ride = null; c.dead = true; c.o.visible = false; }); }
  escaped(S, how) { const G = this.G, c = S.c; c.run = c.keep = false; c.exit = null; c.dead = true; c.o.visible = false; c.done = true; G.eng.siren = G.eng.lights = false; Object.assign(S, { outcome: 'got away', ok: false, gone: true, off: true, lostThem: true, score: S.radio ? 3 : 1, note: `${how} ${S.radio ? 'You radioed the car and the direction, so the county is looking for them too.' : 'Nobody else knew to look for them, because it was never radioed in.'}` }); this.last = S; this.S = null; this.shift.stops.push(S); G.sayNow('Dispatch', S.radio ? 'Copy, P-1. We lost them. Every deputy in the county has that plate now.' : 'P-1, where did they go? We never got a car or a direction.'); }
  deputy(c) { const G = this.G, R = G.graph.route(G.eng.x - Math.sin(G.eng.yaw) * 140, G.eng.z - Math.cos(G.eng.yaw) * 140, G.eng.x, G.eng.z); this.dep.o.visible = true; this.ride = new Drone(this.dep, R.length > 1 ? R : [[G.eng.x - 60, G.eng.z], [G.eng.x, G.eng.z]], 1.8); const y = G.eng.yaw; this.ride.to = { x: G.eng.x + Math.sin(y) * 6, z: G.eng.z + Math.cos(y) * 6 }; this.dep.siren = true; void c; }
  comeOut(S) { const G = this.G, c = S.c; S.out = G.time; G.radio('You', 'Driver! Turn off the car. Hands where I can see them. Step out slowly.'); this.fade(() => { const v = new V3(c.o.userData.W / 2 + 1.1, 0, -.6).applyMatrix4(c.o.matrixWorld), q = { x: v.x, z: v.z }; G.town.pushOut(q, .3); const p = S.p; p.inCar = false; p.sit = 0; p.root.position.y = 0; p.place(q.x, q.z, c.yaw + Math.PI); p.act = null; p.wave = true; this.window(c, false); }); }

  // ---------- radio, keys and the one prompt that matters ----------
  prompt() {
    const G = this.G, S = this.S, e = G.eng, C = G.call; if (this.talk || G.state !== 'drive' || !C) return null; const say = C.s?.press?.(G); if (say) return ['R', say, 'psi+']; if (S?.run) { if (S.ready && !S.out) return ['R', 'Order the driver out', 'psi+']; if (S.hard ? !S.radio : !S.told || G.time - S.run > 4) return ['R', S.hard ? 'Radio the chase' : 'Take the plate, call it off', 'psi+']; return null; }
    if (S && S.at && !S.radio && Math.abs(e.v) < 1) return ['R', 'Radio the stop', 'psi+']; if (this.offer) return ['Y', 'Take the call', 'yes']; if (!S && C.stops && this.near?.seen && !e.lights && !this.near.pull) return ['L', 'Lights on', 'siren']; if (this.canEnd()) return ['R', 'End your shift', 'psi+']; return null;
  }
  canEnd() { const G = this.G, e = G.eng; return G.call?.id === 'patrol' && !this.S && !this.custody && Math.abs(e.v) < .5 && Math.hypot(e.x - 40, e.z + 3) < 15 && this.shift.stops.length + this.shift.calls > 0; }
  keys(I) { if (this.G.role !== 'police') return false; if (I.hit('psi+')) { this.call(); return true; } if (this.offer) { if (I.hit('yes')) { this.G.nextCall = this.offer.id; this.shift.calls++; this.offer = null; return true; } if (I.hit('no')) this.turnDown(); } return false; }
  turnDown() { this.offer = null; this.offerT = 70; this.G.sayNow('Dispatch', 'Copy, P-1. I will send a deputy.'); }
  call() {
    const G = this.G, S = this.S, C = G.call, c = S?.c; if (G.time - (this.callT || -9) < .8) return; this.callT = G.time; if (C?.s?.press?.(G)) return C.s.radio(G, C.c); if (C?.s?.radio && G.state === 'foot') return C.s.radio(G, C.c);
    if (S?.run) { if (S.ready && !S.out) return this.comeOut(S); if (S.hard) { if (!S.radio) { S.radio = true; G.sayNow('You', `P-1, in pursuit. ${cap(c.color)} ${KINDS[c.type]}, ${street(c.r)}, heading ${heading(c.yaw)}, ${Math.round(c.v * MPH / 5) * 5} miles an hour, light traffic.`); G.radio('Dispatch', S.help === false ? 'Copy, P-1. Nobody else is close. Stay with them if you can do it safely.' : 'Copy, P-1. Deputy C-4 is setting up stop sticks. Keep your distance.'); } return; } return this.callOff(G.time - S.run < 34); }
    if (S && S.at && !S.radio) { S.radio = true; G.sayNow('You', `Dispatch, P-1. Traffic stop, ${street(c.r)}. ${cap(c.color)} ${KINDS[c.type]}, plate ${c.plate}.`); G.radio('Dispatch', S.kind === 'suspended' ? 'Copy, P-1. Heads up, the owner of that plate has a suspended license.' : 'Copy, P-1. Plate matches the car. No reports on it.'); return; }
    if (this.canEnd()) { C.i = C.S.length; C.over = true; return; } G.sayNow('Dispatch', this.custody ? 'Bring your passenger to the station, P-1.' : 'Loud and clear, P-1.');
  }
  face() { return this.S?.at ? this.S.win : this.G.call?.s?.look?.() || null; }
  action(m) {
    const S = this.S, G = this.G; if (this.talk) return [null, '']; if (S?.at && !S.outcome && S.win && dist(S.win, m) < 1.25) return [() => { if (S.greeted) return this.ask(S, 'Anything else, officer?'); S.greeted = true; this.ask(S, S.mood.hello); }, 'Talk to the driver']; if (S?.at && !S.touched && !S.greeted && !S.outcome && S.c && G.state === 'foot') { const p = this.corner(S.c); if (Math.hypot(p.x - m.x, p.z - m.z) < 1.15) return [() => { S.touched = true; G.touchAt = { p: new V3(p.x, .98, p.z), t: G.time + .8 }; G.sound.boom(.07); G.sound.tone(140, .05, .02, .08); G.hint('Hand on the back corner: the trunk is latched, and your prints are on the car if anything goes wrong.'); }, 'Touch the back corner']; } let b = null, bd = 9; for (const a of G.call?.s?.acts?.(G, G.call.c) || []) { const d = Math.hypot(a[0] - m.x, a[1] - m.z); if (d < a[2] && d < bd) { bd = d; b = a; } } return b ? [b[4], b[3]] : [null, ''];
  }
  push(q) { for (const p of this.folk) if (p.on && !p.inCar) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < .6 && d > .001) { q.x = p.x + dx / d * .6; q.z = p.z + dz / d * .6; } } if (this.dep.o.visible) this.dep.pushOut(q, .33); }
  blocks() { const L = []; for (const c of this.G.cones?.list || []) if (!c.down) L.push({ x: c.x, z: c.z, h: .2, pad: 3, w: 1.5, still: true }); if (this.G.role === 'police') for (const c of this.G.traffic.cars) if (c.parked && !c.dead) L.push({ x: c.x, z: c.z, h: 2.6, pad: 3, w: 2.2, still: true }); if (this.dep.o.visible) L.push({ x: this.dep.x, z: this.dep.z, h: 2.5, pad: 3, still: true }); for (const p of this.folk) if (p.on && !p.inCar) L.push({ x: p.x, z: p.z, w: 1.3 }); return L; }
  bumped(v, kind) { const S = this.S; if (S) S.bumps = (S.bumps || 0) + 1; if (kind === 'car' && v > 3 && this.G.role === 'police' && !this.said.bump) { this.said.bump = 1; this.G.radio('Police Chief', 'P-1, watch your distance. We fix those cars with bake sales.'); } }
  zone() { const e = this.G.eng; return this.G.traffic.limit({ x: e.x, z: e.z, r: this.G.town.roadAt(e.x, e.z, 14)?.r || { kind: 'street' } }); }

  // ---------- tools ----------
  use(tool, d, o) {
    const G = this.G, m = G.me; if (G.call?.onUse?.(tool, d, o)) return; if (tool === 10) { if (m.shot > .15) return; m.shot = .7; G.sound.tone(2400, .03, 0, .05, 'square'); G.sound.tone(1500, .04, .05, .04, 'square'); $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on'); let b = null, bs = .9; for (const s of G.call?.shots || []) { if (s.done || s.off) continue; const v = new V3(s.x, s.y, s.z), far = Math.hypot(s.x - m.x, s.z - m.z); if (far > (s.far || 4.5)) continue; const a = v.sub(o).normalize().dot(d); if (a > bs) { bs = a; b = s; } } if (b) { b.done = true; G.sayNow('Evidence', b.text); G.sound.tone(990, .08, .1); } return; }
    if (tool === 11) { G.cones ||= new Cones(G); const x = m.x + Math.sin(G.yaw) * 1.15, z = m.z + Math.cos(G.yaw) * 1.15; const old = G.cones.list.find(c => Math.hypot(c.x - x, c.z - z) < .7); if (old) { old.o.removeFromParent(); G.cones.list.splice(G.cones.list.indexOf(old), 1); return; } if (G.cones.list.length >= 8) return; G.cones.add(x, z); G.sound.boom(.05); }
  }

  // ---------- free patrol ----------
  beat(dt) {
    const G = this.G, e = G.eng; if (this.custody && !this.S) { G.dest = this.home ||= { x: 40, z: 1.6, name: 'the station', r: 14, stop: true }; if (Math.hypot(e.x - 40, e.z - 1) < 15 && Math.abs(e.v) < .4 && G.state === 'drive') { this.custody = false; G.dest = G.route = null; G.radio('Deputy C-4', 'I will take them from here. Good work.'); } return; } if (G.dest === this.home) { G.dest = G.route = null; }
    if (this.offer) { this.offer.t -= dt; if (this.offer.t < 0) this.turnDown(); return; } if (this.S || G.state !== 'drive') return; this.offerT -= dt; if (this.offerT < 0) { const L = ['reckless', 'bolo', 'chase', 'crash', 'breakin', 'welfare'].filter(q => q !== G.lastCall), id = L[Math.floor(G.rnd() * L.length)]; this.offer = { id, t: 16 }; this.offerT = 80 + G.rnd() * 50; G.sound.tone(880, .12); G.sound.tone(660, .16, .14); G.sayNow('Dispatch', `P-1, can you take one? ${ { reckless: 'Caller says a car is all over the road.', chase: 'Robbery car, last seen heading for town.', bolo: 'Callers say a car is flying through town.', crash: 'Two-car crash on West Broad.', breakin: 'Somebody got into a shed overnight.', welfare: 'Nobody is answering the door at a house. Family is worried.' }[id]}`); }
  }
  // ---------- what the driver's panel shows ----------
  hud(set) {
    const G = this.G, on = G.role === 'police' && G.call?.stops && (G.state === 'drive' || this.S?.at); $('cop').hidden = !on; if (!on) return; const S = this.S, R = this.radar, c = S?.c || R?.c; set('copV', S ? S.run ? String(Math.round(S.c.v * MPH)) : S.at ? '--' : String(Math.round(S.c.v * MPH)) : R ? String(R.v) : '--'); set('copL', c ? `limit ${G.traffic.limit(c)}` : 'radar'); $('copV').classList.toggle('over', !!R && !S && R.v > R.lim + 8);
    set('copWho', c ? cap(c.color) + ' ' + KINDS[c.type] : 'No car ahead'); const plate = c && (S || R.d < 30); set('copPlate', plate ? c.plate : c ? 'Get closer for the plate' : ''); const s = c?.seen || S?.seen; set('copSaw', S?.run ? 'Not stopping' : s ? 'Seen ' + SAW[s.t](s) : c && S ? 'You saw no violation' : ''); $('cop').classList.toggle('hot', !!s || !!S?.run);
    if (S?.at && G.state === 'drive' && Math.abs(G.eng.v) > .3) set('copSaw', `${Math.max(0, ft(this.gap(S.c)))} ft behind them`);
  }
  // Put a certain car on a street this far away, driving away from you.
  send(o, near, far, away = true) {
    const G = this.G, e = G.eng, T = G.traffic, c = T.cars.find(q => (!o.type || o.type.includes(q.type)) && (!o.color || o.color.includes(q.color))) || T.cars.find(q => !o.type || o.type.includes(q.type)) || T.cars[0], L = []; for (const n of G.graph.list) for (const q of n.e) { if (q.l < 25 || q.r.kind === 'alley') continue; const dx = (q.to.x - n.x) / q.l, dz = (q.to.z - n.z) / q.l; for (let s = 5; s < q.l - 12; s += 8) { const x = n.x + dx * s, z = n.z + dz * s, d = Math.hypot(x - e.x, z - e.z); if (d < near || d > far || Math.hypot(x + 60, z - 60) > 430) continue; const out = ((x - e.x) * dx + (z - e.z) * dz) / d, ahead = ((x - e.x) * Math.sin(e.yaw) + (z - e.z) * Math.cos(e.yaw)) / d; if (away && (out < .75 || ahead < .75)) continue; L.push([n, q, s, out + ahead + (q.r.kind === 'highway' ? .6 : 0)]); } }
    L.sort((a, b) => b[3] - a[3]); const p = L[away ? 0 : Math.floor(G.rnd() * L.length)]; if (!p) return away ? this.send(o, near, far + 120, false) : null; T.put(c, p[0], p[1], p[2]); c.keep = true; c.bad = false; c.pace = 1; c.top = c.rad = c.wv = 0; for (const q of T.cars) if (q !== c && !q.dead && dist(q, c) < 16) { q.dead = true; q.o.visible = false; } Object.assign(c, o.set || {}); T.pose(c, 0); return c;
  }
}

// The same engine you drive as a firefighter comes when the police call for it.
Patrol.prototype.sendFire = function (x, z) { const G = this.G, e = G.truck; e.place(46, 1.6, -Math.PI / 2); e.lights = e.siren = true; const R = G.graph.route(46, 1.6, x, z); this.fire = new Drone(e, R, 1.8, true); this.fire.to = { x, z }; };
export { $, key, dist, ft, cap, street, heading, KINDS, NAMES };

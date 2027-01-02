// Carolyn, who keeps the flower beds at the farm on West 100 South. She waters, weeds, tells you every old saying there is,
// and shoots baskets with you at the barn if you ask. You can trade places out there: you play as her, and the game plays you.
import * as THREE from 'three';
import { Person } from './person.js';
import { closeup } from './closeup.js';
import { gentle, petite, soften } from './gentle.js';
import { finish } from './carolynlook.js';
import { head, wear } from './newface.js';
import { Kit } from './models.js';
import { Regular } from './regular.js';
import { loadMoves, hasMoves } from './baller.js';
import { H } from './human.js';
import { atEase } from './pets.js';
import { WX } from './wx.js';
import { clamp, damp, wrapAngle } from './util.js';
import { TREES, COUNT, HELLO, TODAY, PRAISE, ALL, COURT } from './wisdom.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), KEY = 'hv-carolyn', NAME = 'Carolyn', any = L => L[Math.floor(Math.random() * L.length)];
// Two places in the flowers, the way between them around the shed, and the way out to the barn.
export const SPOTS = [[-920.7, -1188.5, 2.6], [-908.2, -1181.25, 1.2]];
const ROUND = [[-920.7, -1185.4], [-919.3, -1181.6], [-911.6, -1179.3], [-908.2, -1179.9]], RIM = [-935.82, -1130.95], TIP = [[-930.6, -1133.2], [-930.6, -1128.7]];
const FACE = { lips: .0044, up: .0034, thinLip: .0010, curl: -.0003, narrow: .27, noseUp: .0010, wing: .02, ridge: .002, cheek: .0030, chin: .0025, eyes: .82 }; // small changes only: more than this stops looking like a person
const LOOK = { wear: 'street', shape: { female: 1, old: .5, slim: .95, heavy: 0, strong: 0, african: 0, jaw: 0, nose: 0, roundFace: 0, squareFace: 0, brow: 0 }, tall: .92, skin: '#cf9872', hair: '#543828', hairStyle: 'long', beard: 0, eyes: '#50301c', glasses: 0, hat: 0, topKind: 'plain', top: '#4a2a68', collar: 0, jacket: 0, sleeve: .62, legKind: 'jean', legs: '#4a6a94', shoe: '#6a7f4a' };
const heard = { all: null, load() { if (!this.all) try { this.all = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { this.all = new Set(); } return this.all; }, add(id) { const a = this.load(); if (a.has(id)) return false; a.add(id); try { localStorage.setItem(KEY, JSON.stringify([...a])); } catch { } return true; } };

export class Carolyn {
  constructor(G, hoops) { this.G = G; this.hoops = hoops; this.mode = 'tend'; this.at = 0; this.t = 0; this.does = 'water'; this.path = null; }
  get x() { return this.p?.x; } get z() { return this.p?.z; }
  make() {
    const G = this.G, p = this.p = new Person(G.scene, 'civilian', { look: petite(soften(LOOK, 1, .0046, 1.25, FACE)) }); p.name = NAME; p.female = true; p.gait = 'lady'; closeup(p); this.face = p.moving = gentle(p, { brow: '#3d2c22', thin: .5, hair: .65, lines: .5, calm: .35 }); p.hp = 100; p.sure = 1; const [x, z, a] = SPOTS[0]; p.place(x, z, a);
    this.fall = finish(p, this.face, { hair: LOOK.hair });
    if (!/[?&]oldface/.test(location.search)) head('carolyn').then(a => { const g = wear(p, this.face, a, { eyes: '#3a2617' }); this.fall.comb({ on: g.attributes.position.array.filter((v, i, P) => P[i - i % 3 + 1] > 1.28) }); }).catch(e => console.warn('face', e)); // her lifelike face; until it is here, and if it never comes, the one above
    const mat = { tin: new THREE.MeshStandardMaterial({ color: 0x5f8f86, metalness: .35, roughness: .45, side: THREE.DoubleSide }), wet: new THREE.MeshBasicMaterial({ color: 0xcfe6f2, transparent: true, opacity: .55, depthWrite: false }) };
    const c = new Kit(); c.put('tin', new THREE.CylinderGeometry(.082, .092, .17, 28, 1, false), 0, -.2, 0); c.put('tin', new THREE.CylinderGeometry(.011, .016, .29, 12).rotateX(.95), 0, -.17, .185); c.put('tin', new THREE.CylinderGeometry(.034, .012, .035, 18).rotateX(.95), 0, -.082, .312); c.put('tin', new THREE.TorusGeometry(.1, .008, 8, 28, Math.PI).rotateY(Math.PI / 2), 0, -.11, 0); this.can = c.build(mat); this.can.visible = false; p.root.add(this.can);
    const n = this.n = 46, g = new THREE.SphereGeometry(.0042, 5, 4); this.rain = new THREE.InstancedMesh(g, mat.wet, n); this.rain.frustumCulled = false; this.rain.visible = false; this.drops = Array.from({ length: n }, (_, i) => i / n); G.scene.add(this.rain);
    this.hold = (g, fw, rt) => this.carry(g, fw, rt); this.ready = true;
  }
  // The can hangs from the right hand and tips toward the flowers.
  carry(g, fw, rt) {
    const k = this.pour = damp(this.pour || 0, this.wet ? 1 : 0, 4, this.dt || .016), q = g.p('hips').clone().addScaledVector(fw, .2 + .17 * k).addScaledVector(rt, .2 - .04 * k); q.y += -.02 + .13 * k + Math.sin(this.t * 1.1) * .012; const ax = fw.clone().addScaledVector(UP, -.25 * k).normalize(); g.grips.R = 'bar'; g.grab('R', q, ax, rt.clone().multiplyScalar(-.9).addScaledVector(UP, .45).normalize(), 1); const y = this.p.root.position.y; const wr = g.p('handR').clone(); this.can.position.copy(wr).addScaledVector(wr.clone().sub(g.p('farmR')).normalize(), .085); this.can.position.y += .002; this.can.rotation.set(.62 * k, this.p.yaw, 0, 'YXZ'); this.can.updateMatrix(); this.nose = new V3(0, -.07, .33).applyMatrix4(this.can.matrix); this.nose.y += y;
  }
  sprinkle(dt) {
    const on = this.rain.visible = !!(this.wet && this.nose && this.pour > .8 && this.p.prop === this.hold); if (!on) return; const M = new THREE.Matrix4(), f = this.p.yaw, n = this.nose; for (let i = 0; i < this.n; i++) { const s = this.drops[i] = (this.drops[i] + dt * 2.1) % 1, a = i * 2.4, t = s * .42, w = .25 + (i % 7) * .02, sx = Math.cos(a) * .11 * (i % 5) / 4; M.makeTranslation(n.x + (Math.sin(f) * .62 + Math.cos(f) * sx) * t * w * 4, Math.max(.03, n.y + .25 * t - 4.9 * t * t), n.z + (Math.cos(f) * .62 - Math.sin(f) * sx) * t * w * 4); this.rain.setMatrixAt(i, M); } this.rain.instanceMatrix.needsUpdate = true;
  }

  // ---------- every frame ----------
  tick(dt) {
    if (this.mode === 'pond') return; // she is out fishing, and you are her
    const G = this.G, c = G.cam.position, far = Math.min(...SPOTS.map(s => Math.hypot(c.x - s[0], c.z - s[1])), this.p ? Math.hypot(c.x - this.p.x, c.z - this.p.z) : 999); if (!this.ready) { if (far < 150) this.make(); return; } const p = this.p, m = G.me, foot = G.state === 'foot' && !G.room; this.dt = dt; this.t += dt; const see = far < 130; if (!see) { if (this.mode === 'hoops') this.stop(); p.root.visible = this.rain.visible = false; return; }
    const d = foot && m !== p ? Math.hypot(m.x - p.x, m.z - p.z) : 99, talk = this.talking = G.facing === p && !!G.pd.talk, near = far < 30; p.meet = talk; p.watch = talk ? { x: c.x, z: c.z } : d < 7 ? { x: m.x, z: m.z } : null;
    if (this.mode === 'hoops') this.court(talk);
    else {
      p.root.visible = true; if (this.path) this.walk(dt, d, talk); else this.tend(dt, d, talk); const q = { x: p.x, z: p.z }; G.eng?.pushOut?.(q, .35); p.x = q.x; p.z = q.z; p.update(dt); if (dt) p.rig.bones[H.id.head].rotateX(.09); } // she looks at you, not over you
    if (near && dt) { this.face.mood.smile = talk ? .4 : .5; this.face.mood.frown = -.15; this.face.mood.lids = -.04; this.face.update(dt); this.fall.update(dt); } this.sprinkle(dt);
  }
  turn(to, dt, k = 4) { const p = this.p; p.yaw += wrapAngle(to - p.yaw) * (1 - Math.exp(-dt * k)); }
  tend(dt, d, talk) {
    const p = this.p, S = SPOTS[this.at], m = this.G.me; p.vx = damp(p.vx, 0, 8, dt); p.vz = damp(p.vz, 0, 8, dt); if (Math.hypot(p.vx, p.vz) < .05) p.vx = p.vz = 0; this.left = (this.left ?? 9) - dt; const stop = talk || d < 3.4; if (stop && !this.met && d < 3.4) { this.met = 1; this.hi = 1.7; } if (d > 15) this.met = 0; this.hi = Math.max(0, (this.hi || 0) - dt);
    if (this.left < 0 && !stop) { const was = this.does; this.does = was === 'water' ? 'weed' : was === 'weed' ? 'look' : 'water'; this.left = { water: 13, weed: 15, look: 6 }[this.does] + Math.random() * 5; if (was === 'look' && Math.random() < .45 && d > 9) { const L = this.at ? [...ROUND].reverse() : ROUND; this.at = 1 - this.at; this.go([...L, SPOTS[this.at]], () => { }); return; } }
    const down = !stop && this.does === 'weed', water = this.does === 'water'; p.kneel = damp(p.kneel, down ? 1 : 0, 3.2, dt); if (p.kneel < .01) p.kneel = 0; const hand = water && this.hi <= 0; if (this.can.visible !== water) this.can.visible = water; p.prop = hand ? this.hold : water && p.prop === this.hold ? null : p.prop === this.hold ? null : p.prop; if (water && !hand) this.can.visible = false; this.wet = water && !stop; p.wave = this.hi > 0 && p.kneel < .05;
    if (p.kneel > .6 && down) { const f = [Math.sin(p.yaw), Math.cos(p.yaw)], s = (e, o) => { const a = this.t * 1.7 + o, r = .5 + Math.sin(a * .6) * .06; return new V3(p.x + f[0] * r - f[1] * e * (.13 + Math.sin(a) * .035), .2 + Math.max(0, Math.sin(a)) * .13, p.z + f[1] * r + f[0] * e * (.13 + Math.sin(a) * .035)); }; p.reach = [s(-1, 0), s(1, 2.2)]; p.reachLean = .5; } else p.reach = null;
    this.turn(stop ? Math.atan2(m.x - p.x, m.z - p.z) : S[2] + (water ? Math.sin(this.t * .33) * .35 : 0), dt); if (this.does === 'look' && !stop) p.watch = { x: p.x - 30, z: p.z + 12 };
  }
  go(path, then, fast) { const p = this.p; this.path = path.slice(); this.then = then; this.fast = fast; this.wet = false; this.can.visible = false; p.prop = null; p.wave = false; p.reach = null; }
  walk(dt, d, talk) {
    const p = this.p, m = this.G.me; p.kneel = damp(p.kneel, 0, 6, dt); if (p.kneel < .02) p.kneel = 0; const [x, z] = this.path[0], dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1, last = this.path.length === 1, v = talk || p.kneel > .2 ? 0 : Math.min(this.fast ? 2.35 : 1.05, last ? .35 + l * 1.4 : 9); p.vx = damp(p.vx, dx / l * v, 5, dt); p.vz = damp(p.vz, dz / l * v, 5, dt); const a = { x: p.x + p.vx * dt, z: p.z + p.vz * dt }; if (d < .7 && !talk) { const ux = (p.x - m.x) / (d || 1), uz = (p.z - m.z) / (d || 1); a.x += uz * dt * .9 + ux * dt * .5; a.z += -ux * dt * .9 + uz * dt * .5; } p.x = a.x; p.z = a.z;
    this.turn(talk ? Math.atan2(m.x - p.x, m.z - p.z) : Math.atan2(dx, dz), dt, 5); if (l < (last ? .22 : .7)) { this.path.shift(); if (!this.path.length) { this.path = null; const f = this.then; this.then = null; f?.(); } }
  }
  push(q) { const p = this.as || this.p; if (!p?.root.visible || this.mode === 'pond') return; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < .58 && d > .001) { q.x = p.x + dx / d * .58; q.z = p.z + dz / d * .58; } }

  // ---------- basketball ----------
  // The screen goes dark for a moment, and the two of you stand in front of the goal with a ball each.
  play() {
    if (this.mode !== 'tend') return; const G = this.G; loadMoves(); G.fade(() => { const p = this.p, m = G.me; this.path = this.then = null; p.reach = p.prop = null; p.kneel = 0; p.wave = this.wet = this.can.visible = false; p.watch = null; G.tool = 5; this.stand(m, 0); this.stand(p, 1); this.hoops.drop(); for (const [i, b] of this.hoops.balls.entries()) { Object.assign(b, { live: false, by: null, R: null, R2: null, rest: 0, t: 0 }); b.v.set(0, 0, 0); b.p.set(TIP[i][0] - .6, .121, TIP[i][1]); } this.mode = 'hoops'; this.tipped = false; this.court(false); G.hint(G.touch ? 'You have a ball each. Tap the button up top to trade places with Carolyn' : 'You have a ball each. Press [R] to trade places and play as Carolyn', 8); });
  }
  stand(q, i) { const [x, z] = TIP[i], a = Math.atan2(RIM[0] - x, RIM[1] - z); q.place(x, z, a); q.vx = q.vz = 0; if (q === this.G.me) { this.G.yaw = a; this.G.pitch = -.02; } }
  /** Whoever you are not. They get a ball and a mind of their own. */
  deal(mine) {
    const G = this.G, h = this.hoops, her = this.as ? null : this.p, m = her || this.as, free = h.balls.find(b => b !== mine && b !== h.you?.ball) || h.balls[1]; m.watch = null; m.gait = null;
    h.pal = this.game = new Regular(h, her ? { m, n: NAME, cheer: COURT.made, yours: COURT.yours, moves: ['dunk', 'dunk', 'dunk', 'jump', 'jump', 'back', 'fade', 'hook', 'euro', 'lay'], err: .03, ball: free } : { m, n: NAME, cheer: COURT.yours, yours: COURT.made, moves: ['dunk', 'dunk', 'jump', 'jump', 'set', 'hook', 'euro', 'lay'], err: .1, ball: free });
  }
  court(talk) {
    const G = this.G, m = G.me; if (this.as && m !== this.p) return this.quit(); // a new shift started in the middle of it
    if (!this.tipped) { if (!hasMoves()) return; this.tipped = true; this.deal(this.hoops.balls[0]); if (!this.hoops.has && G.state === 'foot') this.hoops.take(this.hoops.balls[0]); } this.game.hush = talk || G.fading; if (this.as) G.view3 = true; this.button(true);
    if (G.state === 'drive' || G.state === 'foot' && (G.room || Math.hypot(m.x + 931, m.z + 1131) > 26) && !G.fading) { if (this.as) G.fade(() => this.stop()); else this.stop(); }
  }
  // You become her and the game plays you, or the other way around. Everybody keeps the place they stand in.
  trade() {
    const G = this.G, h = this.hoops; if (this.mode !== 'hoops' || !this.tipped || G.fading || G.pd.talk || G.state !== 'foot') return; G.sound.tone(520, .06, 0, .05, 'triangle'); G.sound.tone(780, .08, .07, .05, 'triangle'); G.fade(() => { if (this.mode !== 'hoops') return; this.swap(); this.deal(h.balls[0]); h.take(h.balls[0]); G.hint(this.as ? 'You are Carolyn. She does not miss much. Run at the hoop and shoot to dunk' : 'You are yourself again, and Carolyn is back to dunking on her own', 6); });
  }
  swap() {
    const G = this.G, p = this.p, h = this.hoops; h.drop(); this.letGo(); for (const q of h.balls) { q.by = null; q.live = false; q.R = q.R2 = null; } h.you = null; const was = G.me; if (this.as) { G.me = this.as; this.as = null; G.view3 = this.v3; } else { this.as = was; this.v3 = h.seen ? h.seen.v3 : G.view3; G.me = p; G.view3 = true; } h.seen = null; G.tool = 5;
    for (const q of [was, G.me]) { q.solo = null; q.prop = null; q.tumble = q.tuck = 0; q.watch = null; q.meet = false; q.firstPerson(false); q.root.visible = true; q.root.position.y = 0; q.vx = q.vz = 0; q.stowed = true; } G.me.up = 0; G.yaw = Math.atan2(RIM[0] - G.me.x, RIM[1] - G.me.z); G.pitch = -.02;
  }
  letGo() { const u = this.game, h = this.hoops; if (!u) return; const y = u.y, b = y.lose(); y.stop(); y.done(); if (b) { b.live = true; b.R = b.R2 = null; b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.t = 0; } for (const q of h.balls) if (q.by === y) q.by = null; if (h.pal === u) h.pal = null; this.game = null; u.m.root.position.y = 0; u.m.upper = null; }
  button(on) { let e = this.btn; if (!e) { if (!on) return; e = this.btn = document.createElement('button'); e.id = 'duo'; e.onclick = () => this.trade(); document.getElementById('act').after(e); } const t = (this.as ? 'Play as yourself' : 'Play as Carolyn') + (this.G.touch ? '' : ' [R]'), hide = !on || this.G.state !== 'foot' || !!this.G.pd.talk; if (e.textContent !== t) e.textContent = t; if (e.hidden !== hide) e.hidden = hide; }
  keys(I) { if (this.mode === 'hoops' && I.hit('psi+')) this.trade(); }
  stop() { if (this.mode !== 'hoops') return; if (this.as) this.swap(); else this.letGo(); this.button(false); this.home(); }
  quit() { const o = this.as; this.letGo(); this.as = null; if (o !== this.G.me) o.root.visible = false; o.solo = null; this.hoops.seen = null; this.p.firstPerson(false); this.button(false); this.home(); }
  // Nobody is looking: she is simply back in her flowers.
  home() { this.mode = 'tend'; this.path = this.then = null; this.at = 0; this.left = 9; this.does = 'water'; const [x, z, a] = SPOTS[0], p = this.p; p.vx = p.vz = 0; p.kneel = 0; p.reach = p.prop = p.solo = p.upper = null; p.tumble = 0; p.gait = 'lady'; p.root.position.y = 0; p.root.visible = false; p.place(x, z, a); }

  // ---------- talking ----------
  near(m) {
    const G = this.G, p = this.p; if (!p?.root.visible || this.mode === 'pond' || G.pd.talk || G.room || G.state !== 'foot' || !atEase(G) || this.hoops.has || this.as || this.game?.y.mo && this.mode === 'hoops') return null; const d = Math.hypot(p.x - m.x, p.z - m.z); return d < (this.mode === 'hoops' ? 1.7 : 2.7) ? [() => this.talk(), 'Talk to Carolyn'] : null;
  }
  marks() { const G = this.G, p = this.p; if (!p?.root.visible || this.as || this.mode === 'pond' || G.state !== 'foot' || G.room || !atEase(G) || G.pd.talk) return []; const d = Math.hypot(p.x - G.me.x, p.z - G.me.z); return d > 2.5 && d < 24 ? [{ x: p.x, z: p.z, y: p.kneel > .5 ? 1.5 : 1.95, t: NAME }] : []; }
  say(text, opts) { this.face.talk(text); this.G.pd.show({ who: NAME, text, opts }); }
  end() { const G = this.G; G.pd.close(); G.facing = null; G.talked = 1; this.talking = false; }
  talk() {
    const G = this.G, p = this.p; loadMoves(); G.facing = p; G.yaw = Math.atan2(p.x - G.me.x, p.z - G.me.z); G.pitch = -.04; G.radioQ = []; if (this.mode === 'hoops') return this.say(any(COURT.rest), [['Keep playing', () => this.end()], ['Trade places with me', () => { this.end(); this.trade(); }], ['Tell me something while we rest', () => this.hub('Ask me anything. I have all day and most of tomorrow.')], ['Good game. Back to the flowers', () => { this.say(any(COURT.done), [['Thank you, Carolyn', () => { this.end(); this.G.fade(() => this.stop()); }]]); }]]);
    const w = WX.kind !== 'clear' && Math.random() < .6 && HELLO[WX.kind], own = HELLO[G.role]; this.n0 = (this.n0 || 0) + 1; if (this.n0 === 1 && !heard.load().size) G.stats.met = (G.stats.met || 0) + 1; this.hub(any(w || (this.n0 > 1 ? HELLO.again : Math.random() < .5 && own || HELLO.any)));
  }
  hub(text) {
    const o = TREES.map(t => [t.q, () => t.quiz ? this.quiz(t, t.hi) : this.tree(t, t.hi)]), N = Math.ceil(o.length / 3), P = this.page = (this.page || 0) % N, two = o.slice(P * 3, P * 3 + 3), end = P === N - 1; const play = this.mode === 'tend' ? ['Want to shoot some hoops?', () => this.say(any(COURT.ask), [['Let us play', () => { this.end(); this.play(); }], ['Maybe later', () => this.hub('I’ll be here. So will my jump shot.')]])] : null;
    this.say(text, [...two, end ? ['What will it do today?', () => this.hub(any(TODAY[WX.kind] || TODAY.clear))] : P ? null : play, [end ? 'Go back to the first things' : 'What else do you know?', () => { this.page = (P + 1) % N; this.hub(end ? 'Round we go again. What will it be?' : 'Oh, we’re only getting started. Pick one.'); }], ['Take care, Carolyn', () => this.bye()]].filter(Boolean));
  }
  bye() { const n = heard.load().size; this.say(n ? any(PRAISE) : 'You take care now. And look up once in a while.', [['I will. Thank you', () => this.end()]]); }
  tree(t, text) { this.say(text, [...t.kids.map((k, i) => [this.left0(t, i) ? k.q : k.q + ' again', () => this.branch(t, i)]), ['Let us talk about something else', () => this.hub('All right. I have plenty more.')]]); }
  left0(t, i) { const a = heard.load(); return t.kids[i].L.filter((_, j) => !a.has(`${t.id}${i}.${j}`)).length; }
  // The ones you have not heard come first.
  branch(t, i, last = -1) {
    const k = t.kids[i], a = heard.load(), id = j => `${t.id}${i}.${j}`, fresh = k.L.map((_, j) => j).filter(j => j !== last && !a.has(id(j))), j = fresh.length ? fresh[0] : (last + 1) % k.L.length, [text, ...f] = k.L[j]; this.learn(id(j)); const on = () => [['Tell me another one', () => this.branch(t, i, j)], ['Something else', () => this.tree(t, 'Of course. What would you like?')], ['Take care, Carolyn', () => this.bye()]];
    this.say(text, [...f.map(([q, r]) => [q, () => this.say(r, on())]), ...on()]);
  }
  quiz(t, intro) {
    const a = heard.load(), L = t.quiz.map((_, j) => j), fresh = L.filter(j => !a.has('true' + j)), j = fresh.length ? any(fresh) : any(L.filter(j => j !== this.lastQ)), [text, yes, why] = t.quiz[j]; this.lastQ = j; const ans = v => () => { const ok = v === yes, s = this.run = ok ? (this.run || 0) + 1 : 0; this.learn('true' + j); this.G.sound.tone(ok ? 990 : 330, .1, 0, .06, 'triangle'); this.say(`${ok ? s > 2 ? 'Right again! Listen to you.' : 'Right you are!' : yes ? 'That one is true, honey.' : 'No, that one is a tale, honey.'} ${why}`, [['Give me another one', () => this.quiz(t)], ['Let us talk about something else', () => this.hub('All right. I have plenty more.')], ['Take care, Carolyn', () => this.bye()]]); };
    const q = () => this.say(text, [['That’s true', ans(1)], ['That’s an old wives’ tale', ans(0)]]); intro ? this.say(intro, [['I’m ready', q]]) : q();
  }
  learn(id) { if (!heard.add(id)) return; const G = this.G, n = heard.load().size; if (n === COUNT) { G.sound.page(); G.after(6, () => G.sayNow(NAME, ALL)); G.hint(`You have heard all ${COUNT} of Carolyn’s old sayings`, 8); } else if (n === 1 || n % 5 === 0) { G.sound.tone(880, .09, 0, .05, 'triangle'); G.hint(`Carolyn’s old sayings: ${n} of ${COUNT} heard`, 4); } }
}

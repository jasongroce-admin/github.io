// Keys to the other services' vehicles. Everybody starts a shift with their own. The rest hang on a board by the service
// door of the fire station, and Skillet or Wrenchy Wanda will tell you so. A borrowed vehicle drives like it always does,
// but not every service can light it up: police leave the fire and EMS lights alone, and nobody but police lights the patrol car.
import * as THREE from 'three';
import { kit, sign } from './rooms.js';
import { MECHANIC } from './mend.js';

export const UNIT = { engine: { n: 'Engine 17-1', a: 'the fire engine', of: 'fire' }, rescue: { n: 'Rescue 17', a: 'the EMS truck', of: 'ems' }, patrol: { n: 'P-1', a: 'the patrol car', of: 'police' } };
const { flat, oak, chrome } = kit, KINDS = ['engine', 'rescue', 'patrol'], TAG = { engine: 0xb3221c, rescue: 0x1f5fae, patrol: 0x23262a }, SHOP = 'Wrenchy Wanda', pick = a => a[Math.floor(Math.random() * a.length)];
// Where the board hangs, in the plan of the station: on the east wall, just left of the service door as you face it.
export const BOARD = { x: 12.5, z: 10.22, y: 1.44, n: [-1, 0], turn: -Math.PI / 2 };
// The second set: inside the police office, on the wall beside its door. n: the way the board faces. own: a spare for your own hangs here too.
export const PDBOARD = { x: 1.62, z: 3.96, y: 1.44, n: [0, -1], turn: Math.PI, own: true };

const WANDA = {
  where: 'On the key board, on the wall just left of the service door. There is a second set in the police office, on the wall by the door. Hang them back up when you are done.',
  first: { police: 'Officer, one thing before you go. The Chief wants every service able to move any unit, in case a bay has to be cleared in a hurry. The spare keys hang on the wall by the service door. There is a second set in the police office, on the wall by the door.', other: 'Station rule, so you have heard it from me. The Chief wants every service able to move any unit, in case a bay has to be cleared in a hurry. The spare keys hang on the wall by the service door. There is a second set in the police office, on the wall by the door.' },
  told: 'I had a feeling about that light bar. Bring it back here, park it out front, and leave it with me.',
  here: 'I had a feeling about that light bar. It is parked out front already, so leave it with me.',
  call: ['This is Wanda in the garage. I can see somebody is still trying those lights. Bring that unit back to the station so I can fix them.', 'Wanda here, in the garage. That light switch is not going to fix itself. Bring that unit back to the station and I will take care of it.'],
  thanks: 'I have it from here. Leave it parked and give me half a minute with that light bar.',
  done: 'Light bar is back together. If it quits on you again, you let me know.'
};
const SKILLET = { where: 'Key board, on the wall by the service door, just left of it. There is a second set in the police office, on the wall by the door. Wanda gets grumpy if they do not come back.' };
const DARK = n => [`The lights on ${n} are out of commission. Somebody needs to tell the repair shop.`, `Click. Nothing. The light bar on ${n} is out of commission until Wanda can look at it.`, `Still dark. Let Wrenchy Wanda know. She works at the back of the station garage.`, `The switch moves. The lights do not. ${n} needs a repair ticket for its light bar.`, `No lights on ${n}. Wanda has to be notified before anybody can use them.`];

export class Ring {
  constructor(G) { this.G = G; this.fresh(); }
  // A new shift: your own keys on your belt, everybody else's on the board.
  fresh() { this.has = new Map(); this.told = this.ruled = false; this.back(); }
  // Every vehicle is home again, and you are in your own.
  back() { this.cur = this.recall = this.fix = null; this.tries = this.n = 0; }
  list() { const G = this.G; return [G.truck, G.amb, G.car]; }
  own() { const G = this.G; return G.role === 'police' ? G.car : G.role === 'ems' ? G.amb : G.truck; }
  name(e) { return e === this.own() ? 'your own ' + { engine: 'engine', rescue: 'truck', patrol: 'patrol car' }[e.kind] : UNIT[e.kind].n; }
  // Between calls only. In the middle of one, or of a stop, everybody stays with their own.
  free() { const G = this.G, D = G.pd; return !!(G.call?.roam || G.call?.id === 'patrol' && !D.S && !D.custody); }

  // ---------- at the door of a vehicle ----------
  near(m) {
    const G = this.G, T = G.locker.trunk(m); if (T) return T; if (G.room || G.pd.talk || m.carry || !(this.free() || G.aside)) return null; let b = null, bd = 9; for (const e of this.list()) { if (e === G.eng || !e.o.visible) continue; const h = e.inside(m.x, m.z, 1.2); if (!h || Math.abs(h.f - (e.kind === 'engine' ? 1.6 : .3)) > 1.8) continue; const d = Math.abs(h.l) - e.W / 2; if (d < bd) { bd = d; b = e; } } if (!b) return null;
    return [() => this.open(b), `Get in ${this.name(b)}`];
  }
  open(e) {
    const G = this.G, n = UNIT[e.kind].n; if (G.aside || !this.free()) return G.hint('You are on a call. Take your own vehicle for this one.'); if (G.mend.job) return G.hint(`Let ${MECHANIC} finish first.`);
    if (e === this.fix?.e) return G.hint('Wanda is working on that light bar. Give her half a minute.');
    if (e !== this.own() && !this.has.has(e.kind)) { G.sound.tone(180, .07, 0, .08, 'square'); G.sound.tone(150, .07, .11, .08, 'square'); return G.hint(this.told ? `Locked. You need the key to ${n}. It hangs on the wall by the service door, inside the station, and by the door in the police office.` : `Locked. You need the key to ${n}. Go in the station and ask Skillet where the keys are, or ask Wrenchy Wanda at the back of the garage.`, 9); }
    this.sit(e); G.climbIn(); G.sound.tone(1900, .03, 0, .05, 'triangle'); G.sound.tone(1500, .04, .07, .05, 'triangle');
  }
  // From now on this is the vehicle you drive.
  sit(e) { const G = this.G, was = G.eng; was.v = 0; was.lights = was.siren = false; was.fixed = true; was.sync(0); G.eng = e; e.fixed = false; e.v = 0; G.others = this.list().filter(q => q !== e); this.cur = e === this.own() ? null : e; this.tries = 0; G.pd.offer = null; G.pd.near = G.pd.radar = null; }

  // ---------- the board ----------
  // Which hook is empty changes while you stand there, so the keys are their own small models.
  hang(R, B = BOARD) {
    this.b = B; this.sets = {}; KINDS.forEach((k, i) => { const s = (i - 1) * .2, p = R.at(B.x + B.n[0] * .115 + Math.cos(B.turn) * s, B.z + B.n[1] * .115 - Math.sin(B.turn) * s), g = new THREE.Group(), add = (q, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(q, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); }, C = chrome();
      add(new THREE.TorusGeometry(.017, .0022, 8, 26), C, 0, -.017, 0); add(new THREE.BoxGeometry(.032, .052, .006), flat(TAG[k], { roughness: .4 }), -.012, -.062, .006, 0, 0, -.12); add(new THREE.CylinderGeometry(.013, .013, .004, 20), C, .012, -.045, -.004, Math.PI / 2); add(new THREE.BoxGeometry(.007, .042, .0028), C, .014, -.076, -.004, 0, 0, .1); for (let j = 0; j < 3; j++) add(new THREE.BoxGeometry(.004, .004, .0028), C, .0195 - j * .0009, -.071 - j * .009, -.004); g.position.set(p.x - R.x, B.y - .01, p.z - R.z); g.rotation.y = B.turn; g.scale.setScalar(1.25); R.o.add(g); this.sets[k] = g; }); this.show();
  }
  show() { for (const k of KINDS) if (this.sets?.[k]) this.sets[k].visible = (this.b.own || UNIT[k].of !== this.G.role) && this.has.get(k) !== this.b; }
  // Close enough to reach it, and closer to it than to the door beside it.
  at(m, R, door) { const B = this.b, d = Math.hypot(m.x - R.x - B.x, m.z - R.z - B.z); return d < 1.3 && d < door ? [() => this.board(m, R), 'Collect keys'] : null; }
  board(m, R) {
    const G = this.G, D = G.pd, B = this.b, jingle = () => { for (let i = 0; i < 4; i++) G.sound.tone(2100 + (i * 370) % 900, .04, i * .05, .045, 'triangle'); }, p = R.at(B.x, B.z); this.told = true; G.yaw = Math.atan2(p.x - m.x, p.z - m.z); const V = THREE.Vector3, shut = () => { D.close(); G.focus = null; }; G.focus = { pos: new V(p.x + B.n[0] * .95, 1.5, p.z + B.n[1] * .95), look: new V(p.x, B.y - .2, p.z), fov: 52 }; // a close look, so you can see which hooks are empty
    const L = KINDS.filter(k => UNIT[k].of !== G.role).map(k => { const u = UNIT[k], e = this.list().find(q => q.kind === k); return this.has.has(k) ? [`Hang the ${u.n} key back up`, () => { shut(); if (this.cur === e) this.sit(this.own()); this.has.delete(k); this.show(); jingle(); G.hint(`${u.n} key is back on its hook.`); }] : [`${u.n}, ${u.a}`, () => { shut(); this.has.set(k, B); this.show(); jingle(); G.touchAt = { p: new THREE.Vector3(p.x, B.y, p.z), t: G.time + .5, soft: 1 }; G.hint(this.G.others.includes(e) ? `You have the key to ${u.n}. It works any time you are not on a call.` : `You have the key to ${u.n}.`, 7); }]; });
    D.show({ who: 'Key board', text: `Collect keys? Pick a vehicle. The key to ${this.name(this.own())} is already on your belt.`, opts: [...L, ['Leave them', () => shut()]] });
  }
  marks(R) { return this.told && !this.G.focus ? [{ x: R.x + this.b.x + this.b.n[0] * .1, z: R.z + this.b.z + this.b.n[1] * .1, y: this.b.own ? 1.78 : 2.1, t: 'Keys', c: '#ffd21f' }] : []; }

  // ---------- people who know ----------
  // Wanda opens with it the first time, because the Chief told her to.
  greet(f) { if (!f.n.startsWith(SHOP) || this.ruled) return null; this.ruled = this.told = true; return this.G.role === 'police' ? WANDA.first.police : WANDA.first.other; }
  asks(f, hub) {
    const w = f.n.startsWith(SHOP), L = []; if (!w && !f.n.startsWith('Skillet')) return L; const e = w && !this.fix && this.G.ring.cur; if (e && this.n && this.dark(e)) L.push([`The lights on ${UNIT[e.kind].n} are out`, () => { const here = this.home(e); this.recall = here ? null : e; if (here) this.mend(e); hub(here ? WANDA.here : WANDA.told); }]);
    L.push(['Where are the vehicle keys kept?', () => { this.told = true; hub(w ? WANDA.where : SKILLET.where); }]); return L;
  }

  // ---------- lights ----------
  dark(e) { return e === this.cur && (this.G.role === 'police' || e.kind === 'patrol'); }
  // True when the switch does nothing. Keep trying it and Wanda gets on the radio.
  dead() {
    const G = this.G, e = G.eng; if (!this.dark(e)) return false; e.lights = e.siren = false; const L = DARK(UNIT[e.kind].n); G.hint(L[this.n++ % L.length], 6); G.sound.tone(240, .03, 0, .08, 'square'); G.sound.tone(170, .03, .05, .06, 'square');
    if (++this.tries >= 5 && this.recall !== e && !this.fix) { this.tries = 0; this.recall = e; G.after(1.5, () => { if (this.recall === e) G.radio(SHOP, pick(WANDA.call)); }); } return true;
  }
  home(e) { return Math.hypot(e.x - 49, e.z + 1) < 17; }
  mend(e) { this.recall = null; this.tries = 0; this.fix = { e, t: this.G.time + 30 }; }
  tick() {
    const G = this.G, e = this.recall, F = this.fix; if (e && G.state === 'foot' && this.home(e) && Math.abs(e.v) < .3) { this.mend(e); G.radio(SHOP, WANDA.thanks); }
    if (F && G.time > F.t) { this.fix = null; G.radio(SHOP, WANDA.done); }
  }

  // ---------- what the screen says while you have somebody else's vehicle ----------
  text() {
    const G = this.G, e = this.cur; if (!e || G.aside || !this.free()) return null; const n = UNIT[e.kind].n, out = G.state === 'drive'; if (G.call.s?.pager) return ['You have a call. Get back to your own ' + (G.role === 'ems' ? 'truck' : 'engine'), out ? `Park ${n} out of the way, then get out` : 'Your own key is on your belt'];
    if (this.recall === e) return [`Bring ${n} back to the station`, out ? 'Wanda wants to fix the lights. Park out front and get out' : 'Wanda wants to fix the lights']; if (this.fix?.e === e) return ['Wanda is fixing the lights', 'Take your own vehicle, or give her half a minute'];
    return out ? [`You are driving ${n}`, 'Stop and get out to switch back to your own'] : null;
  }
  target() { return [...this.G.locker.trunkMark(), ...this.lost()]; }
  lost() { return this.recall && this.recall === this.G.eng && !this.home(this.recall) ? [{ x: 49, z: 1, y: 4, t: 'Station', c: '#ffd21f' }] : []; }
}
// Drawn into the station with the rest of the wall: a wooden board, a painted sign, and a hook and a label for each vehicle.
export const keyBoard = (k, u) => {
  u('w', oak('#8a5f35')); u('e', oak('#5e3f22')); u('m', chrome()); k.box('w', .68, .40, .022, 0, 0, .011, .006); for (const s of [-1, 1]) { k.box('e', .71, .03, .034, 0, s * .20, .017, .005); k.box('e', .03, .43, .034, s * .345, 0, .017, .005); } u('s', sign('VEHICLE KEYS', '#f4efe0', '#a5191f', 512, 96, 74)); k.put('s', new THREE.PlaneGeometry(.46, .086), 0, .125, .0235);
  KINDS.forEach((q, i) => { const x = (i - 1) * .2, n = ['ENGINE 17-1', 'RESCUE 17', 'P-1'][i]; k.cyl('m', .0035, .0035, .034, x, .008, .036, Math.PI / 2, 0, 10); k.cyl('m', .0035, .0035, .012, x, .013, .052, 0, 0, 10); u('l' + i, sign(n, '#f2f1ec', '#17181a', 256, 64, 46)); k.put('l' + i, new THREE.PlaneGeometry(.15, .036), x, .052, .0235); });
};

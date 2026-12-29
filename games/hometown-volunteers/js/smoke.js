// People who smoke, vape, or have a drink in their hand. Mostly it is just how they are. Next to oxygen or spilled fuel
// it is the most dangerous thing on the scene, and any service can stop it. Let it go and it may, or may not, flash.
// Oxygen facts: NFPA and the U.S. Fire Administration on smoking and home oxygen (sources in Training notes).
import * as THREE from 'three';
import { smooth, damp, wrapAngle } from './util.js';
import { asSex, Person, stranger } from './person.js';
const V3 = THREE.Vector3, UP = new V3(0, 1, 0);
let M; const mats = () => M ||= { paper: new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: .9 }), tan: new THREE.MeshStandardMaterial({ color: 0xc98d4e, roughness: .9 }), ember: new THREE.MeshStandardMaterial({ color: 0x3a1408, emissive: 0xff4a12, emissiveIntensity: 2.2 }), pen: new THREE.MeshStandardMaterial({ color: 0x23272e, metalness: .6, roughness: .3 }), led: new THREE.MeshStandardMaterial({ color: 0x0a2230, emissive: 0x39b8ff, emissiveIntensity: 1.6 }), cola: new THREE.MeshStandardMaterial({ color: 0xa81d1d, metalness: .75, roughness: .3 }), beer: new THREE.MeshStandardMaterial({ color: 0xc9b26a, metalness: .8, roughness: .3 }), top: new THREE.MeshStandardMaterial({ color: 0xb9bdc0, metalness: .9, roughness: .3 }) };
// Each one points along +z, held at the origin.
function item(kind) {
  const g = new THREE.Group(), m = mats(), add = (q, t, x, y, z, rx = 0) => { const o = new THREE.Mesh(q, t); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; g.add(o); return o; }, H = Math.PI / 2;
  if (kind === 'cig') { add(new THREE.CylinderGeometry(.0042, .0042, .022, 10), m.tan, 0, 0, -.006, H); add(new THREE.CylinderGeometry(.0042, .0042, .052, 10), m.paper, 0, 0, .031, H); g.tip = add(new THREE.SphereGeometry(.0048, 10, 8), m.ember, 0, 0, .058); }
  else if (kind === 'vape') { const b = add(new THREE.CapsuleGeometry(.0095, .07, 6, 14), m.pen, 0, 0, .03, H); b.scale.x = .8; add(new THREE.CylinderGeometry(.004, .006, .016, 10), m.pen, 0, 0, -.018, H); g.tip = add(new THREE.SphereGeometry(.004, 8, 6), m.led, 0, .009, .05); }
  else { const c = kind === 'beer' ? m.beer : m.cola; add(new THREE.CylinderGeometry(.031, .031, .1, 28), c, 0, 0, 0); add(new THREE.CylinderGeometry(.026, .031, .012, 28), m.top, 0, .056, 0); add(new THREE.CylinderGeometry(.031, .026, .012, 28), m.top, 0, -.056, 0); }
  return g;
}
// Put one in somebody's right hand. They lift it now and then, and the smoke comes out after.
export function habit(G, p, kind) {
  drop(p); const o = item(kind), can = kind === 'beer' || kind === 'cola', h = p.habit = { kind, o, t: 2 + Math.random() * 5, up: 0, was: p.prop }, W = new V3(); p.root.add(o);
  p.prop = (g, fw, rt, dt) => {
    h.was?.(g, fw, rt, dt); const T = p.t + h.t, c = T % (can ? 13 : 8.5), up = h.up = p.meet && G.pd?.talk && !h.force ? 0 : smooth(0, .8, c) * (1 - smooth(2.1, 3, c)), head = g.p('head'), ch = g.p('chest'), low = p.sit ? .02 : -.2;
    const a = ch.clone().addScaledVector(fw, p.sit ? .3 : .27).addScaledVector(UP, low).addScaledVector(rt, .17), b = head.clone().addScaledVector(fw, can ? .15 : .135).addScaledVector(UP, can ? -.075 : -.045).addScaledVector(rt, can ? .02 : .045), q = a.lerp(b, up);
    g.grips.R = can ? 'thick' : 'box'; g.grab('R', q, can ? UP.clone().addScaledVector(fw, -up * .55).normalize() : UP.clone().addScaledVector(rt, -.5).normalize(), can ? rt.clone().negate() : fw.clone().negate().addScaledVector(rt, -.6).normalize(), 1);
    if (can) { o.position.copy(q); o.rotation.set(0, p.yaw, 0); o.rotateX(-up * .95); } else { const m = head.clone().addScaledVector(fw, .108).addScaledVector(UP, -.052); o.position.copy(q).lerp(m, up); o.rotation.set(0, p.yaw + (1 - up) * .5, 0); o.rotateX(up * .1 - .15); }
    if (kind === 'cig' && o.tip) { M.ember.emissiveIntensity = 1.6 + 2.4 * up; if (Math.random() < .07) { o.tip.getWorldPosition(W); G.puffs.add(1, W.x, W.y, W.z, (Math.random() - .5) * .04, .22, (Math.random() - .5) * .04, .006, .07, 1.6, .75, .76, .78, .22); } }
    if (!can && c > 2.9 && c < 3.9 && Math.random() < (kind === 'vape' ? .8 : .45)) { const v = kind === 'vape'; G.puffs.add(1, head.x + fw.x * .13, head.y + p.root.position.y - .05, head.z + fw.z * .13, fw.x * .7 + (Math.random() - .5) * .1, .12, fw.z * .7 + (Math.random() - .5) * .1, .03, v ? .45 : .28, v ? 1.7 : 1.3, .88, .89, .9, v ? .3 : .2); }
  };
  return h;
}
export function drop(p) { const h = p.habit; if (!h) return; h.o.removeFromParent(); p.prop = h.was || null; p.habit = null; }

// A flash: quick, bright, loud, over in a second. Nobody is badly hurt, and nobody forgets it.
export function flash(G, x, y, z, k = 1) {
  const R = Math.random; for (let i = 0; i < 46 * k; i++) { const a = R() * 6.28, s = R() * 1.5 * k; G.puffs.add(0, x + Math.cos(a) * .12, y + R() * .2, z + Math.sin(a) * .12, Math.cos(a) * s, .7 + R() * 2, Math.sin(a) * s, .12, .7 * k, .3 + R() * .5, 1, 1, 1, .95, .95); }
  for (let i = 0; i < 14 * k; i++) G.puffs.add(1, x, y + .4, z, (R() - .5) * 1.2, 1 + R(), (R() - .5) * 1.2, .25, 1.2 * k, 2.2, .14, .13, .12, .45); G.sound.boom(.8); G.sound.noise?.(.6); G.shake = Math.max(G.shake || 0, .5);
}

// Somebody near the danger lights up. what: 'oxygen' or 'fuel'. at: { x, z } of the danger.
const WHO = [['Smokey Joe Puffinbarger', 0, 'cig'], ['Vickie Vapor', 1, 'vape'], ['Cloudy Claudette', 1, 'vape'], ['Ashton Tray', 0, 'cig']];
const SAID = { cig: ['I smoke when I am nervous. I am VERY nervous.', 'It is one cigarette. We are outside, aren’t we?'], vape: ['It is not smoke, it is mango.', 'It is only a battery. What is the harm?'] };
export class Smoker {
  constructor(G, what, at, from) {
    const [name, f, kind] = WHO[Math.floor(G.rnd() * WHO.length)], b = asSex(stranger(Math.floor(G.rnd() * 400)), f); Object.assign(this, { G, what, at, name, kind, state: 'walk', t: 0, asked: 0 });
    const p = this.p = new Person(G.scene, 'civilian', { look: { ...b, hat: 0, beard: f ? 0 : b.beard, hairStyle: f ? 'long' : 'short', shape: { ...b.shape, female: f } } }); p.name = name; p.root.position.y = from.y || 0; p.place(from.x, from.z, Math.atan2(at.x - from.x, at.z - from.z)); G.cast.push(p); this.first = name.split(' ')[0] === 'Smokey' ? 'Smokey Joe' : name.split(' ')[0];
  }
  get near() { return Math.hypot(this.p.x - this.at.x, this.p.z - this.at.z); }
  get live() { return this.state === 'walk' || this.state === 'lit'; }
  tick(dt) {
    const G = this.G, p = this.p; this.t += dt; if (G.pd.talk && this.mine) return; p.vx = damp(p.vx || 0, 0, 6, dt); p.vz = damp(p.vz || 0, 0, 6, dt); const go = (x, z, v, stop) => { const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz); if (l > stop) { p.vx = damp(p.vx, dx / l * v, 6, dt); p.vz = damp(p.vz, dz / l * v, 6, dt); p.yaw += wrapAngle(Math.atan2(dx, dz) - p.yaw) * (1 - Math.exp(-dt * 6)); return false; } return true; };
    if (this.state === 'walk' && (go(this.at.x, this.at.z, 1.3, 3.1) || this.t > 9)) { this.state = 'lit'; this.t = 0; habit(G, p, this.kind).force = 1; p.act = 'talk'; G.sound.tone(2100, .03); G.sayNow(G.role === 'police' ? 'You' : 'Your partner', this.what === 'oxygen' ? `Heads up. ${this.first} is ${this.kind === 'vape' ? 'vaping' : 'lighting up'} right next to the oxygen.` : `Heads up. ${this.first} is ${this.kind === 'vape' ? 'vaping' : 'lighting up'} next to a wrecked car. There could be fuel.`); }
    else if (this.state === 'lit') { p.yaw += wrapAngle(Math.atan2(this.at.x - p.x, this.at.z - p.z) - p.yaw) * (1 - Math.exp(-dt * 4)); if (this.t > 16 && !this.warned) { this.warned = 1; G.sayNow({ police: 'Police Chief' }[G.role] || 'Fire Chief', 'Somebody deal with that cigarette. Now, please.'.replace('cigarette', this.kind === 'vape' ? 'vape' : 'cigarette')); } if (this.t > 34) this.end(); }
    else if (this.state === 'away') { const a = this.at, l = this.near || 1; go(a.x + (p.x - a.x) / l * 12, a.z + (p.z - a.z) / l * 12, 1.3, .6); }
    p.home = p.yaw; p.x += p.vx * dt; p.z += p.vz * dt; if (!G.room) { const q = { x: p.x, z: p.z }; G.town.pushOut(q, .3); G.eng.pushOut(q, .5); p.x = q.x; p.z = q.z; }
  }
  // Ignored. It may flash. It may not. Either way you hear about it.
  end() { const G = this.G, p = this.p; if (G.rnd() < .55) { this.state = 'burnt'; { const a = this.at, l = this.near || 1; flash(G, a.x + (p.x - a.x) / l * 1.5, .75, a.z + (p.z - a.z) / l * 1.5, 1.1); } drop(p); p.act = null; G.stats.flash = 1; G.sayNow('Your partner', 'FLASH! Back, back! ... Okay. It is out. I have it out. Everybody all right?'); G.after(5, () => G.radio(G.role === 'police' ? 'Police Chief' : 'Fire Chief', this.what === 'oxygen' ? 'Oxygen does not burn by itself. It makes everything else burn like a torch. When you see a flame near it, you stop everything and fix that first.' : 'Fuel vapor runs along the ground and finds a flame. When you see one, you stop everything and fix that first.')); G.chart?.bad(`Stop anyone who lights up near ${this.what}. This time it flashed`); this.how = 'Not stopped. It flashed'; } else { this.state = 'away'; drop(p); G.sayNow(this.name, 'Fine, I am done anyway.'); G.chart?.bad(`Stop anyone who lights up near ${this.what}. You got lucky this time`); this.how = 'Not stopped. You got lucky'; } }
  stopIt(how) { this.state = 'away'; this.how = how; drop(this.p); this.p.act = null; this.G.sound.tone(990, .08); this.G.chart?.ok(`Stopped a smoker next to the ${this.what}`); this.G.stats.smoke = 1; }
  talk() {
    const G = this.G, D = G.pd, who = this.name, thing = this.kind === 'vape' ? 'vape' : 'cigarette', why = this.what === 'oxygen' ? 'That is oxygen right there. One spark and it all goes up' : 'There may be fuel on the ground. One spark and it all goes up'; this.mine = 1; const bye = () => { D.close(); this.mine = 0; };
    const last = text => D.show({ who, text, opts: [[`Then I will hold on to the ${thing} for you`, () => { this.stopIt('Took it, and explained why'); D.show({ who, text: 'Hey! ... All right. All right. I get it back, though.', opts: [['When we are all done here', bye]] }); }], ['Fine, whatever', () => { G.hint(`It is still lit. Do not walk away from it`); bye(); }]] });
    D.show({ who, text: SAID[this.kind][Math.floor(G.rnd() * 2)], opts: [
      [`${why}. Please put it out and step back with me`, () => { if (G.rnd() < .7) { this.stopIt('Asked, and explained why'); D.show({ who, text: 'Oh! Oh no. I did not even think. Putting it out.', opts: [['Thank you. Stand over there for us', bye]] }); } else last('I heard you. I am almost done with it.'); }],
      ['Put that out, you idiot', () => { G.chart?.meh('Say it firmly, but do not insult people. They dig in'); last('Well, now I do not feel like it.'); }],
      ['Just keep it over there', () => D.show({ who: G.role === 'police' ? 'Police Chief' : 'Fire Chief', text: this.what === 'oxygen' ? 'A few feet is not enough. Oxygen soaks into clothes and hair, and it hangs in the air. Out means out.' : 'Vapor travels. You can not see it. Out means out, and well back.', opts: [['Right. Putting it out', () => this.talk()]] })]] });
  }
  acts() { return this.state === 'lit' && !this.G.pd.talk ? [[this.p.x, this.p.z, 2.6, `Stop ${this.first}`, () => this.talk()]] : []; }
  marks() { return this.state === 'lit' ? [{ x: this.p.x, z: this.p.z, y: 2.15, t: this.kind === 'vape' ? 'Vaping!' : 'Smoking!', c: '#ff5a30', ring: 1 }] : []; }
}
// Call once when the danger is there. Not every time: a scene where it always happens is not a surprise.
export function maybe(G, what, at, from, odds = .6) { if (G.flame || G.rnd() > odds) return; G.flame = new Smoker(G, what, at, from); }

// The officer's gun and Taser: the two models, where each one rides on the belt, and how the hands move them.
// The gun is black and rides on the strong side. The Taser is yellow and rides on the other side, butt forward, so nobody grabs the wrong one.
// Every move is a list of keys on a clock. Between keys the weapon follows a smooth path, and the hands follow the weapon.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, damp, lerp } from './util.js';
import { H } from './human.js';
import { once, put } from './wardrobe.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), Q = Math.PI / 2, RAKE = .24; // how far the grip leans back
const mat = o => new THREE.MeshStandardMaterial(o), box = (a, b, c, r = .003) => new RoundedBoxGeometry(a, b, c, 3, Math.min(r, a / 2.1, b / 2.1, c / 2.1)), cyl = (a, b, l, n = 18) => new THREE.CylinderGeometry(a, b, l, n), G3 = p => { const g = new THREE.Group(); p.add(g); return g; };
const ease = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const STUN = 13, PISTOL = 14, isArm = t => t === STUN || t === PISTOL;

// ---------- the models: muzzle toward +z, sights up, the hand goes at GRIP ----------
const GRIP = [0, -.047, .026];
export function pistol() {
  const o = new THREE.Group(), poly = once('spoly', () => mat({ color: 0x17181a, roughness: .72 })), steel = once('sslide', () => mat({ color: 0x25282c, metalness: .55, roughness: .42 })), bar = once('sbar', () => mat({ color: 0x8d9296, metalness: .9, roughness: .28 })), dark = once('sdark', () => mat({ color: 0x050505, roughness: .9 })), dot = once('sdot', () => mat({ color: 0xf2f4ee, emissive: 0xdfe8d8, emissiveIntensity: .5 })), brass = once('sbrass', () => mat({ color: 0xc9a13b, metalness: .9, roughness: .3 }));
  put(o, box(.026, .021, .158, .005), poly, 0, .004, .098); put(o, box(.022, .008, .055, .002), poly, 0, -.009, .152); // frame and the rail under it
  const g = G3(o); g.position.set(0, -.002, .034); g.rotation.x = RAKE; put(g, box(.029, .108, .047, .011), poly, 0, -.052, 0); put(g, box(.031, .012, .052, .005), poly, 0, -.105, .001); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) put(g, box(.0012, .0022, .034, .0004), dark, s * .0148, -.025 - i * .008, 0);
  put(o, new THREE.TorusGeometry(.0205, .0032, 10, 26, Math.PI), poly, 0, -.008, .083, 0, Q, Math.PI); const trigger = G3(o); trigger.position.set(0, -.006, .083); put(trigger, box(.0055, .023, .006, .002), poly, 0, -.011, 0, -.18);
  put(o, cyl(.0062, .0062, .15), bar, 0, .025, .118, Q); // barrel, seen when the slide is back
  const slide = G3(o); put(slide, box(.0258, .026, .186, .004), steel, 0, .028, .102); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) put(slide, box(.0012, .018, .0022, .0004), dark, s * .0132, .028, .02 + i * .0052); put(slide, box(.0012, .012, .032, .0005), dark, -.0127, .034, .098); put(slide, cyl(.0072, .0072, .002), dark, 0, .025, .1955, Q); put(slide, cyl(.0052, .0052, .0024), once('sbore', () => mat({ color: 0x000000 })), 0, .025, .1962, Q);
  put(slide, box(.0038, .0065, .006, .001), steel, 0, .0435, .186); put(slide, new THREE.SphereGeometry(.0014, 10, 8), dot, 0, .0445, .1827); for (const s of [-1, 1]) { put(slide, box(.0072, .0072, .006, .001), steel, s * .0062, .0436, .016); put(slide, new THREE.SphereGeometry(.0013, 10, 8), dot, s * .0062, .0445, .0128); }
  put(slide, box(.0186, .0016, .034, .0006), dark, -.0032, .0406, .098); const hood = put(slide, box(.0166, .0022, .0315, .0008), bar, -.0032, .0406, .0985); // the opening on top: shut it shows the barrel, open it is a dark hole
  const mag = G3(o); put(mag, box(.0205, .112, .032, .003), once('smag', () => mat({ color: 0x3a3e43, metalness: .6, roughness: .4 })), 0, 0, 0); put(mag, box(.027, .009, .044, .003), poly, 0, -.058, .002); const round = put(mag, cyl(.0045, .0045, .024), brass, 0, .058, .002, Q); put(mag, new THREE.SphereGeometry(.0045, 12, 8), once('scop', () => mat({ color: 0xb06a3c, metalness: .8, roughness: .35 })), 0, .058, .015);
  const flash = put(o, new THREE.ConeGeometry(.032, .13, 12, 1, true), once('muzz', () => new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })), 0, .025, .27, Q); flash.visible = false; flash.castShadow = false;
  return { o, slide, hood, trigger, mag, round, flash, magHome: new V3(0, -.002, .034).add(new V3(0, -.05, 0).applyAxisAngle(new V3(1, 0, 0), RAKE)) };
}
export function taser() {
  const o = new THREE.Group(), yel = once('tyel2', () => mat({ color: 0xe8c410, roughness: .46 })), blk = once('spoly', () => mat({ color: 0x17181a, roughness: .72 })), dark = once('sdark', () => mat({ color: 0x050505, roughness: .9 }));
  put(o, box(.040, .050, .128, .011), yel, 0, .022, .072); put(o, box(.034, .012, .10, .005), yel, 0, .050, .068); put(o, box(.0408, .010, .070, .003), blk, 0, .016, .070); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) put(o, box(.0016, .003, .026, .0006), dark, s * .0204, .034 + i * .006, .03);
  const g = G3(o); g.position.set(0, -.002, .034); g.rotation.x = RAKE; put(g, box(.032, .100, .047, .012), yel, 0, -.050, 0); put(g, box(.0335, .062, .030, .009), blk, 0, -.050, -.006); put(g, box(.034, .016, .054, .005), blk, 0, -.105, .001);
  put(o, new THREE.TorusGeometry(.0215, .004, 10, 26, Math.PI), yel, 0, -.004, .086, 0, Q, Math.PI); const trigger = G3(o); trigger.position.set(0, -.002, .086); put(trigger, box(.007, .022, .007, .002), blk, 0, -.011, 0, -.18);
  const cart = G3(o); for (const y of [.010, .034]) { put(cart, box(.037, .0225, .040, .004), blk, 0, y, .152); put(cart, box(.031, .017, .003, .001), once('tdoor', () => mat({ color: 0x2c2f33, roughness: .5 })), 0, y, .1725); }
  const safe = G3(o); safe.position.set(0, .012, .024); for (const s of [-1, 1]) put(safe, box(.004, .007, .022, .002), blk, s * .0215, 0, .008); // safety switch: up is ready
  const lamp = put(o, box(.018, .011, .002, .001), once('tlamp', () => mat({ color: 0x060807, emissive: 0x46ff7a, emissiveIntensity: 0 })), 0, .036, .0076), beam = put(o, new THREE.CylinderGeometry(.0011, .0011, 1, 6, 1, true).rotateX(Q).translate(0, 0, .5), once('tbeam', () => new THREE.MeshBasicMaterial({ color: 0xff2a1c, transparent: true, opacity: .34, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })), 0, -.004, .172); beam.castShadow = beam.receiveShadow = beam.visible = false;
  const arc = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(48), 3)), once('tarc', () => new THREE.LineBasicMaterial({ color: 0xbfe0ff, toneMapped: false }))); arc.frustumCulled = false; arc.visible = false; o.add(arc);
  return { o, trigger, safe, lamp, beam, arc, cart };
}

// ---------- the two holsters, made with the duty belt ----------
// at(a, out): a place on the belt, a counted from the buckle toward the left hip. o: where the belt hangs. T.hol keeps where each one rides.
export function holsters(belt, at, o, T) {
  const shell = once('hshell', () => mat({ color: 0x101113, roughness: .58 })), n = a => new V3(Math.sin(a), 0, Math.cos(a)), t = a => new V3(Math.cos(a), 0, -Math.sin(a)), hol = T.hol = {};
  { const a = -1.5, [x, z] = at(a, .036), c = new V3(x, -.012, z), f = new V3(-.05, -1, .05).normalize(), u = t(a); u.addScaledVector(f, -u.dot(f)).normalize(); hol.gun = { p: c.clone().addScaledVector(u, -.028).add(o), f, u, n: n(a) }; const g = G3(belt); g.position.copy(c); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3().crossVectors(u, f), u, f)); put(g, box(.040, .044, .150, .009), shell, 0, 0, .128); put(g, box(.036, .030, .035, .006), shell, 0, .012, .042); put(g, box(.010, .062, .072, .004), shell, .026, 0, .024); hol.gun.hood = put(g, box(.042, .010, .026, .004), shell, 0, .021, .014); }
  { const a = .98, [x, z] = at(a, .034), c = new V3(x, -.004, z), f = new V3(0, -1, 0), u = t(a); hol.stun = { p: c.clone().addScaledVector(u, -.022).add(o), f, u, n: n(a) }; const g = G3(belt); g.position.copy(c); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3().crossVectors(u, f), u, f)); put(g, box(.050, .060, .098, .010), shell, 0, 0, .126); put(g, box(.044, .044, .040, .008), shell, 0, .008, .066); put(g, box(.010, .062, .072, .004), shell, .027, 0, .024); }
  { const [x, z] = at(-.55, .02); hol.pouch = { p: new V3(x, .03, z).add(o), f: new V3(0, -1, 0), u: n(-.55), n: n(-.55) }; }
  // A plain copy of each, for officers whose hands never leave their sides.
  const still = hol.still = G3(belt); for (const [k, m] of [['gun', pistol()], ['stun', taser()]]) { const h = hol[k]; m.o.position.copy(h.p).sub(o); m.o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3().crossVectors(h.u, h.f), h.u, h.f)); still.add(m.o); }
}

// ---------- keys on a clock ----------
// gun, stun: where each weapon is. R, L: what each hand is on. The rest are numbers.
export const REST = { t: 0, gun: 'hol', stun: 'hol', R: 'rest', L: 'rest', trig: 0, pull: 0, cr: 0, tw: 0, ly: 0, lp: 0, slide: 0, mag: 0, held: 0, safe: 0, laser: 0, arc: 0 };
export const keysOf = (start, list) => { const K = [{ ...REST, ...start, t: 0 }]; for (const [dt, o] of list) { const a = K.at(-1); K.push({ ...a, ...o, t: a.t + dt }); } return K; };
const NUM = ['pull', 'cr', 'tw', 'ly', 'lp', 'slide', 'mag', 'safe', 'laser', 'arc'], W = ['gun', 'stun'];
// A curve that never swings past the places it goes through, and rests wherever two keys are the same.
const slope = (a, b, c, h0, h1) => { const p = (b - a) / h0, q = (c - b) / h1; return p * q <= 0 ? 0 : Math.sign(p) * Math.min(Math.abs((p * h1 + q * h0) / (h0 + h1)), 2.4 * Math.min(Math.abs(p), Math.abs(q))); };
const curve = (K, i, u, f) => { const a = K[i], b = K[i + 1], z = K[i - 1], y = K[i + 2], h = b.t - a.t || 1e-4, p = f(a), q = f(b), m = z && z.t < a.t ? slope(f(z), p, q, a.t - z.t, h) * h : 0, n = y && y.t > b.t ? slope(p, q, f(y), h, y.t - b.t) * h : 0, u2 = u * u, u3 = u2 * u; return p * (2 * u3 - 3 * u2 + 1) + m * (u3 - 2 * u2 + u) + q * (3 * u2 - 2 * u3) + n * (u3 - u2); };

const LOOK = { gun: { lp: .55, ly: -.42 }, stun: { lp: .6, ly: .42 } }; // eyes on the holster when something goes back in
// Drawing, putting away and switching, at the speed of a practiced hand.
const drawing = (w, end) => w === 'gun' ? [[.24, { R: 'gun', L: 'chest', cr: .16 }], [.17, { gun: 'up' }], [.16, { gun: 'rib' }], [.17, { gun: 'join', L: 'gun2' }], [.26, { gun: end }]] : [[.27, { R: 'stun', L: 'chest', tw: .22, cr: .16 }], [.17, { stun: 'up' }], [.15, { stun: 'roll', tw: .08 }], [.18, { stun: 'join', L: 'stun2', tw: 0 }], [.26, { stun: end, safe: 1 }]];
const stowing = w => w === 'gun' ? [[.24, { gun: 'join', trig: 0 }], [.18, { gun: 'rib', L: 'chest' }], [.22, { gun: 'up', ...LOOK.gun }], [.22, { gun: 'hol' }]] : [[.24, { stun: 'join', safe: 0, trig: 0 }], [.18, { stun: 'roll', L: 'chest', tw: .1 }], [.22, { stun: 'up', tw: .22, ...LOOK.stun }], [.22, { stun: 'hol' }]];
const HAND = [.3, { R: 'rest', L: 'rest', cr: 0, tw: 0, lp: 0, ly: 0 }];

const v1 = new V3(), v2 = new V3(), M = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ONE = new THREE.Quaternion(), ZYX = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(0, 0, -1), new V3(0, 1, 0), new V3(1, 0, 0)));
// ---------- fingers that touch what they hold ----------
// Each finger bone is swung toward a real point on the thing in the hand, so a finger lies on the outside and never goes through.
const far = (x, y, a, b, c) => { const p = Math.abs(x) - a + c, q = Math.abs(y) - b + c; return Math.hypot(Math.max(p, 0), Math.max(q, 0)) + Math.min(Math.max(p, q), 0) - c; }; // how far outside a rounded box
const swing = (g, s, f, i, to, w) => { const id = H.id[`f${f}${i}${s}`], J = g.S.J, l = v1.copy(J[i < 3 ? H.id[`f${f}${i + 1}${s}`] : id]).sub(J[i < 3 ? id : H.id[`f${f}2${s}`]]).applyQuaternion(g.W[id]).normalize(); qa.setFromUnitVectors(l, v2.copy(to).sub(g.X[id]).normalize()); if (w < 1) qa.slerp(ONE, 1 - w); g.W[id].premultiply(qa); g.keep(id); g.redo(id); };
const boneLen = (g, s, f, i) => { const J = g.S.J, a = H.id[`f${f}${i}${s}`], b = H.id[`f${f}${i < 3 ? i + 1 : 2}${s}`]; return J[a].distanceTo(J[b]) * (i < 3 ? 1 : .95); };
const FLESH = [.0095, .0085, .007];
// Fingers go round a bar. m: the bar's own space, long way along y. a, b: half its width and depth. way: +1 or -1 round it.
const wrap = (g, s, list, m, a, b, way, w, fat = 0) => { if (w < .01) return; const inv = m.clone().invert(); for (const f of list) for (let i = 1; i <= 3; i++) { const id = H.id[`f${f}${i}${s}`], j = g.X[id].clone().applyMatrix4(inv), L = boneLen(g, s, f, i), r = FLESH[i - 1] + fat; let th = Math.atan2(j.z, j.x), x = 0, z = 0; for (let n = 0; n < 60; n++) { const c = Math.cos(th), d = Math.sin(th); let k = .15; for (let q = 0; q < 9; q++) k -= far(c * k, d * k, a, b, .008) - r; x = c * k; z = d * k; if (Math.hypot(x - j.x, z - j.z) >= L) break; th += way * .07; } swing(g, s, f, i, new V3(x, j.y, z).applyMatrix4(m), w); } };
const soft = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// Turns a hand's two directions into one turn, so it can roll smoothly from one place to the next.
const turnOf = (ax, pl, q) => { const x = ax.clone().normalize(), y = pl.clone().addScaledVector(x, -pl.dot(x)).normalize(); return q.setFromRotationMatrix(M.makeBasis(x, y, v1.crossVectors(x, y))); };
export class Sidearms {
  constructor(p) { this.p = p; this.gun = pistol(); this.stun = taser(); p.root.add(this.gun.o, this.stun.o, this.gun.mag); this.K = [REST]; this.t = 0; this.cur = null; this.ready = 0; this.kick = 0; this.now = {}; this.end = 'low'; p.flashM = this.gun.flash; }
  get busy() { return this.film || this.cur || this.t < this.K.at(-1).t; }
  // Called every frame with what the officer should have in hand. Changing it plays the whole move.
  live(want, end) {
    if (this.film) return; const L = this.K.at(-1), done = this.t >= L.t; if (want !== this.cur && done) { const a = this.cur, b = want; this.K = keysOf({ ...L }, [...(a ? stowing(a) : []), ...(b ? drawing(b, end) : [HAND])]); if (b) { const n = this.K.length; for (let i = n - 1; i > n - 6; i--) if (i > 0) this.K[i].lp = this.K[i].ly = 0; } this.t = 0; this.cur = b; this.end = end; }
    else if (done && this.cur && end !== this.end) { this.K = keysOf({ ...L }, [[.32, { [this.cur]: end }]]); this.t = 0; this.end = end; } this.ready = this.cur && this.cur === want && this.t >= this.K.at(-1).t ? 1 : 0;
  }
  // Straight into the hand, without the draw: picked up from a bench.
  take(w, end) { this.K = [{ ...REST, [w]: end, R: w, L: w + '2', cr: .16, safe: w === 'stun' ? 1 : 0 }]; this.t = 0; this.cur = w; this.end = end; }
  drop() { this.K = [REST]; this.t = 0; this.cur = null; this.ready = 0; }
  // Where a weapon is at a named place, right now, on this body.
  spot(w, name) {
    const g = this.g, { C, fw, rt, p } = this, k = w + name; let d = this.d; if (this.memo[k]) return this.memo[k]; const at = (a, b, c) => C.clone().addScaledVector(fw, a).addScaledVector(UP, b).addScaledVector(rt, c), dir = (a, b, c) => fw.clone().multiplyScalar(a).addScaledVector(UP, b).addScaledVector(rt, c).normalize(); let r;
    if (name === 'hol' || name === 'up') { const h = p.part.hol[w], i = H.id.hips, q = g.W[i]; r = { p: h.p.clone().sub(p.S.J[i]).applyQuaternion(q).add(g.X[i]), f: h.f.clone().applyQuaternion(q), u: h.u.clone().applyQuaternion(q) }; if (name === 'up') { r.p.addScaledVector(r.f, w === 'gun' ? -.185 : -.17).addScaledVector(h.n.clone().applyQuaternion(q), .02); if (w === 'stun') r.p.addScaledVector(rt, .02); } }
    else if (name === 'rib') r = { p: at(.13, -.13, .185), f: dir(1, -.10, 0), u: dir(.1, 1, .12) };
    else if (name === 'roll') r = { p: at(.25, -.17, -.02), f: dir(.9, -1, -.1), u: rt.clone().negate() };
    else if (name === 'join') r = { p: at(.205, .02, .02), f: dir(1, -.16, 0), u: UP.clone() };
    else if (name === 'low') r = p.fp && !this.film ? { p: new V3(lerp(p.x, p.eye.x, .5), p.eye.y, lerp(p.z, p.eye.z, .5)).addScaledVector(fw, .50).addScaledVector(UP, -.21).addScaledVector(rt, .03), f: dir(1, -.55, -.12), u: dir(.55, 1, 0) } : { p: at(.37, -.01, .05), f: dir(1, -.75, 0), u: dir(.75, 1, 0) };
    else if (name === 'work') r = { p: at(.29, .13, .03), f: dir(1, .06, -.62), u: dir(-.22, 1, -.18) };
    else if (name === 'show') r = { p: at(.29, .15, .03), f: dir(1, .05, -.8), u: dir(-.05, 1, .5) };
    else { if (name === 'aim' && this.aimAt) d = this.aimAt.clone().sub(C).setY(this.aimAt.y - C.y - this.eyeUp + .06).normalize(); const r2 = new V3(-d.z, 0, d.x).normalize(), u = new V3().crossVectors(r2, d).normalize(), kk = p.kick || 0; r = p.fp ? { p: p.eye.clone().addScaledVector(d, .43 - kk * .05).addScaledVector(u, -.056 + kk * .02), f: d.clone(), u } : { p: at(0, 0, .008).addScaledVector(d, .415 - kk * .05).addScaledVector(UP, this.eyeUp + kk * .02), f: d.clone().addScaledVector(u, kk * .12).normalize(), u }; }
    r.u.addScaledVector(r.f, -r.u.dot(r.f)).normalize(); return this.memo[k] = r;
  }
  // Where a hand goes for what it holds. ax runs from the little finger to the first finger, pl is the way the palm faces.
  hand(s, name) {
    const { C, fw, rt } = this, at = (a, b, c) => C.clone().addScaledVector(fw, a).addScaledVector(UP, b).addScaledVector(rt, c), mix = (a, x, b, y, c, z) => { const r = a.clone().multiplyScalar(x).addScaledVector(b, y); if (c) r.addScaledVector(c, z); return r.normalize(); }; if (name === 'rest') return { w: 0, grip: 'rest' };
    if (name === 'chest') return { w: 1, grip: 'flat', p: at(.155, -.05, -.05), ax: mix(UP, 1, rt, -.35), pl: fw.clone().negate(), pole: rt.clone().negate().addScaledVector(UP, -1.3) };
    if (name === 'stop') return { w: 1, grip: 'flat', p: at(.50, .14, -.17), ax: mix(rt, 1, UP, .08), pl: mix(fw, 1, UP, .1), pole: mix(UP, -1, rt, -.35) };
    if (name === 'pouch') { const r = this.spot('pouch', 'hol'); return { w: 1, grip: 'box', p: r.p.clone().addScaledVector(UP, .012), ax: mix(UP, .62, rt, .72), pl: mix(fw, -1, UP, -.25), pole: mix(rt, -1, UP, -.3, fw, .5) }; }
    const w = name.startsWith('stun') ? 'stun' : 'gun', T = this.at[w], F = T.f, U = T.u, S = new V3().crossVectors(F, U), on = (x, y, z) => T.p.clone().addScaledVector(S, -x).addScaledVector(U, y).addScaledVector(F, z), wide = w === 'stun' ? .003 : 0;
    if (name === 'gun' || name === 'stun') { const cross = w === 'stun' && F.y < -.35; return { w: 1, grip: this.trig ? 'trigger' : 'index', p: on(-wide, GRIP[1], GRIP[2]), ax: mix(U, 1, F, RAKE), pl: mix(S, -1, F, -.10), pole: cross ? mix(fw, .5, UP, -.5, rt, .8) : F.y < -.35 ? mix(fw, -1, rt, .45, UP, .15) : mix(UP, -1, rt, .55, fw, -.25) }; }
    if (name === 'gun2' || name === 'stun2') return { w: 1, grip: 'thick', p: on(.024 + wide, -.058, .046), ax: mix(U, .86, F, .42), pl: mix(S, .80, F, -.66), pole: mix(UP, -.8, rt, -1, fw, -.2) };
    if (name === 'rack') return { w: 1, grip: 'thick', p: on(.020, .037, .036 - (this.now.slide || 0) * .042), ax: mix(F, -1, S, -.12), pl: mix(U, -1, S, .45), pole: mix(rt, -1, UP, -.15, fw, .1) };
    { const m = this.gun.magHome, e = (this.now.mag || 0) * .15; return { w: 1, grip: 'box', p: on(m.x, m.y - .045 * Math.cos(RAKE) - e * Math.cos(RAKE), m.z - .045 * Math.sin(RAKE) - e * Math.sin(RAKE)), ax: mix(U, .4, F, .9), pl: mix(U, 1, S, .35), pole: mix(UP, -1, rt, -.7) }; }
  }
  tick(dt, g, fw, rt) {
    const p = this.p; if (!p.part.hol) return; p.part.hol.still.visible = false; if (!this.busy) { this.now.slide = 0; return; } const K = this.K, last = K.at(-1); if (!this.film) this.t = Math.min(last.t, this.t + dt); const t = clamp(this.t, 0, last.t); let i = 0; while (i < K.length - 2 && K[i + 1].t <= t) i++;
    const a = K[i], b = K[i + 1] || a, u = b === a ? 0 : clamp((t - a.t) / Math.max(1e-4, b.t - a.t)), e = ease(u), n = this.now; this.g = g; this.fw = fw; this.rt = rt; this.memo = {}; const val = f => b === a ? f(a) : curve(K, i, u, f); for (const k of NUM) n[k] = val(q => q[k]); if (!p.fp) n.tw -= .24 * val(q => q.L === 'pouch' ? 1 : 0); // the shoulder comes round so the other hand can reach its pouch
    p.crouch = this.film || this.cur ? n.cr : p.crouch;
    if (Math.abs(n.tw) > .003) for (const q of ['spine2', 'chest']) g.turn(q, UP, n.tw * .5); if (Math.abs(n.ly) + Math.abs(n.lp) > .004) { const ax = rt.clone().negate(); for (const q of ['neck', 'head']) { g.turn(q, UP, n.ly * .5); g.turn(q, ax, n.lp * .5); } }
    this.C = g.p('chest').clone(); this.d = !this.film && p.aim ? p.aim.clone().normalize() : fw.clone(); this.eyeUp = g.p('head').y + .045 - this.C.y - .045; this.carry = a.held === 1 && b.held === 1; this.trig = (u > .5 ? b : a).trig > .5; this.at = {};
    for (const w of W) { const P = new V3(), f = new V3(), y = new V3(); for (const [k, o] of [['p', P], ['f', f], ['u', y]]) for (const c of 'xyz') o[c] = val(q => this.spot(w, q[w])[k][c]); f.normalize(); y.addScaledVector(f, -y.dot(f)).normalize(); this.at[w] = { p: P, f, u: y }; }
    // both hands, twice: if an arm is a little short, the weapon comes back to meet it
    const w = [a.R, b.R].includes('stun') && this.at.stun ? 'stun' : 'gun', held = a.R === w && b.R === w, on2 = q => q === w + '2' || q === 'mag' || q === 'rack' ? 1 : 0; for (let k = 0; k < 3; k++) { g.short = held ? (g.short || new V3()).set(0, 0, 0) : null; this.reach(g, 'R', a.R, b.R, e, u); if (held) v2.copy(g.short); this.reach(g, 'L', a.L, b.L, e, u); if (held) g.short.sub(v2).multiplyScalar(lerp(on2(a.L), on2(b.L), e)).add(v2); if (!held || g.short.lengthSq() < 1e-5 || k === 2) break; this.at[w].p.add(g.short.clampLength(0, .12)); } g.short = null;
    this.free = { gun: a.gun === 'hol' && b.gun === 'hol', stun: a.stun === 'hol' && b.stun === 'hol' }; this.magHand = this.carry && (a.L === 'mag' || b.L === 'mag') && this.lp ? this.lp.clone() : null; this.span = [a, b, e]; this.magOn = u > .5 ? b.held !== 2 : a.held !== 2; const m = this.at[w]; p.muzzle.copy(m.p).addScaledVector(m.f, .19).addScaledVector(m.u, .024); p.coupling.copy(p.muzzle);
  }
  reach(g, s, A, B, e, u) {
    const a = this.hand(s, A), b = this.hand(s, B); let r; if (!a.w && !b.w) return; if (!a.w) { r = b; r.w = e; r.grip = u < .72 ? 'flat' : b.grip; } else if (!b.w) { r = a; r.w = 1 - e; r.grip = u > .2 ? 'rest' : a.grip; } else if (A === B) r = a; else { const m = (x, y) => x.clone().lerp(y, e); turnOf(a.ax, a.pl, qa).slerp(turnOf(b.ax, b.pl, qb), e); r = { w: 1, p: m(a.p, b.p), ax: new V3(1, 0, 0).applyQuaternion(qa), pl: new V3(0, 1, 0).applyQuaternion(qa), grip: u < .25 ? a.grip : u < .8 ? 'flat' : b.grip }; if (a.pole && b.pole) r.pole = m(a.pole, b.pole); const q = Math.sin(Math.PI * e); if (s === 'L' && [A, B].includes('rack')) r.p.addScaledVector(this.rt, -.13 * q * (2 - q)); else r.p.addScaledVector(this.fw, .05 * q); }
    if (s === 'L') { this.lp = r.p; if (this.carry) r.grip = 'box'; } g.grips[s] = r.grip; if (r.w > .002) g.grab(s, r.p, r.ax, r.pl, r.w > .999 ? 1 : r.w, r.pole);
  }
  // After the body has its final shape for this frame, the weapons go where they belong.
  settle(g) {
    const p = this.p, H0 = p.part.hol; for (const w of W) this[w].o.visible = !!H0; this.gun.mag.visible = !!H0; if (!H0) return; H0.still.visible = false; const on = this.busy && this.at; this.g = g; this.memo = {}; const n = this.now;
    for (const w of W) { const r = on && !this.free?.[w] ? this.at[w] : this.spot(w, 'hol'), o = this[w].o; o.position.copy(r.p); o.quaternion.setFromRotationMatrix(M.makeBasis(v1.crossVectors(r.u, r.f).clone(), r.u, r.f)); }
    const G = this.gun, T = this.stun, k = on ? n : REST; G.slide.position.z = -.042 * Math.max(k.slide || 0, clamp((p.kick || 0) * 1.4 - .5)); G.hood.visible = G.slide.position.z > -.012; G.trigger.rotation.x = (k.pull || 0) * .42; T.trigger.rotation.x = (k.pull || 0) * .42; T.safe.rotation.x = -(k.safe || 0) * .6; T.lamp.material.emissiveIntensity = (k.safe || 0) * 2.2; T.beam.visible = k.laser > .3;
    const mag = G.mag; mag.quaternion.copy(G.o.quaternion).multiply(this.rq ||= new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), RAKE)); if (on && this.magHand) { this.carryMag(mag); mag.visible = this.magOn; } else { mag.position.copy(G.magHome).applyQuaternion(G.o.quaternion).add(G.o.position); mag.visible = !(on && this.K[0].held !== undefined && (this.keyNow()?.held === 2)); }
    if (on) this.hold(g); T.arc.visible = k.arc > .5; if (T.arc.visible) { const A = T.arc.geometry.attributes.position; for (let i = 0; i < 16; i++) { const s = i >> 3, j = i & 7, q = j + 1 >> 1, y = -.002 + q / 4 * .048, r = j === 0 || j === 7 ? 0 : 1; if (i % 2 === 0 && j) A.setXYZ(i, A.getX(i - 1), A.getY(i - 1), A.getZ(i - 1)); else A.setXYZ(i, (s ? .006 : -.006) + (Math.random() - .5) * .016 * r, y, .176 + Math.random() * .010 * r); } A.needsUpdate = true; }
  }
  // The magazine stays in the hand that carries it: point down in the pouch, point up at the gun, and it turns over with the wrist on the way.
  carryMag(mag) {
    const [a, b, e] = this.span, g = this.g, h = H.id.handL, up = mag.quaternion.clone(), rel = (n, q) => { const r = this.hand('L', n); return turnOf(r.ax, r.pl, new THREE.Quaternion()).invert().multiply(q); }, R = g.rest.L, now = turnOf(R.across.clone().negate().applyQuaternion(g.W[h]), R.palm.clone().applyQuaternion(g.W[h]), new THREE.Quaternion());
    const m = lerp(a.L === 'pouch' ? 0 : 1, b.L === 'pouch' ? 0 : 1, e), down = turnOf(this.fw.clone().negate(), UP.clone().negate(), new THREE.Quaternion()).multiply(ZYX); mag.quaternion.copy(now).multiply(rel('pouch', down).slerp(rel('mag', up), m)).slerp(up, a.L === 'mag' && b.L === 'mag' ? 1 : 0); mag.position.copy(this.lp).add(v1.set(0, .045, 0).applyQuaternion(mag.quaternion));
  }
  // Every finger on the outside of what it holds. The trigger finger lies along the frame until it is time, then comes in from the side.
  hold(g) {
    const [a, b, e] = this.span, k = (s, n) => soft(lerp(a[s] === n ? 1 : 0, b[s] === n ? 1 : 0, e), .55, 1), n = this.now; for (const w of W) {
      const o = this[w].o, wR = k('R', w), wL = k('L', w + '2'); if (wR + wL < .01) continue; o.updateMatrix(); const stun = w === 'stun', bar = new THREE.Matrix4().makeRotationX(RAKE).setPosition(0, -.002, .034).premultiply(o.matrix), hx = stun ? .0168 : .0145, hz = .0235, P = (x, y, z) => new V3(-x, y, z).applyMatrix4(o.matrix);
      if (wR > .01) { wrap(g, 'R', [3, 4, 5], bar, hx, hz, -1, wR); const t = ease(lerp(a.trig, b.trig, e)), x0 = stun ? .031 : .0235, z = (stun ? .003 : 0) - (n.pull || 0) * .004, y = stun ? .003 : 0; for (const [i, p, q] of [[1, [x0 + .001, .002 + y, .082], [x0 + .010, -.013 + y, .076 + z]], [2, [x0 + .002, .004 + y, .112], [.021, -.017 + y, .097 + z]], [3, [x0, .005 + y, .142], [-.012, -.018 + y, .094 + z]]]) swing(g, 'R', 2, i, P(...p).lerp(P(...q), t), wR); }
      if (wL > .01) wrap(g, 'L', [2, 3, 4, 5], bar, hx, hz, 1, wL, .015);
    }
    const wK = k('L', 'rack'); if (wK > .01) { const o = this.gun.o; o.updateMatrix(); wrap(g, 'L', [2, 3, 4, 5], new THREE.Matrix4().makeRotationX(Q).setPosition(0, .021, 0).premultiply(o.matrix), .0135, .020, -1, wK); }
  }
  keyNow() { const K = this.K; let i = 0; while (i < K.length - 1 && K[i + 1].t <= this.t) i++; return K[i]; }
}

// The ambulance crew that comes for a resident you brought out: they drive in, walk up with the cot, check the person,
// lift them on, roll them back and drive off. It all runs by itself once you set the person down.
import * as THREE from 'three';
import { Person, Kit } from './models.js';
import { stranger } from './person.js';
import { Drone } from './vehicles.js';
import { Ground } from './aid.js';
import { damp, clamp, lerp, wrapAngle, smooth } from './util.js';
import { Work, cradle, held } from './workmoves.js';
const V3 = THREE.Vector3, UP = new V3(0, 1, 0), HIGH = .60, LIE = HIGH + .04;

function cot() {
  const k = new Kit(); k.box('black', .56, .09, 1.86, 0, HIGH, 0, .035); k.box('yellow', .05, .05, 1.92, .29, HIGH - .06, 0, .015); k.box('yellow', .05, .05, 1.92, -.29, HIGH - .06, 0, .015);
  for (const s of [-1, 1]) { k.box('chrome', .035, .62, .035, s * .24, .32, .62, .01, .16); k.box('chrome', .035, .62, .035, s * .24, .32, -.62, .01, -.16); k.box('chrome', .03, .03, 1.1, s * .24, .2, 0, .01); k.cyl('chrome', .013, .013, .5, s * .31, HIGH + .16, .1, Math.PI / 2); for (const z of [-.12, .32]) k.cyl('chrome', .01, .01, .16, s * .31, HIGH + .08, z); for (const z of [-.72, .72]) k.cyl('black', .075, .075, .05, s * .25, .075, z, 0, Math.PI / 2, 18); }
  for (const z of [-1.02, 1.02]) k.cyl('black', .017, .017, .5, 0, HIGH + .02, z, 0, Math.PI / 2); for (const z of [-.25, .4]) k.box('red', .6, .02, .06, 0, HIGH + .05, z, .006); const o = k.build(), w = new Kit(); w.box('white', .5, .05, .34, 0, HIGH + .06, 0, .024); o.pillow = w.build(); o.pillow.position.z = -.7; o.add(o.pillow); return o;
}
// Both medics on one side, arms all the way under: one has the knees and the hips, the other the back and the shoulders. Their hands are
// worked out from the body itself, so they stay on it from the ground to the cot. near: how close they stand.
const UNDER = [[['shinL', 'shinR', .09], ['hips', 'hips', .075]], [['spine2', 'spine2', .10], ['neck', 'neck', .115]]];
function raise(m, v, i, { near, went, slide, w, dx, dz }) {
  const W = m.work || new Work(m), S = m.S.tall || 1, s = Math.sin(v.yaw), c = Math.cos(v.yaw), side = Math.sign((m.x - v.x) * c - (m.z - v.z) * s) || 1, g = v.rig, up = v.root.position.y - m.root.position.y, out = new V3(-c * side, 0, s * side);
  const P = UNDER[i].map(([a, b, drop]) => g.p(a).clone().add(g.p(b)).multiplyScalar(.5).add(new V3(dx, up - drop, dz)).addScaledVector(out, lerp(-.16, .06, slide))), mid = P[0].clone().add(P[1]).multiplyScalar(.5), k = m.fit ? .25 : 1; m.fit = 1;
  const tx = mid.x - out.x * (near + lerp(-.16, .06, slide)), tz = mid.z - out.z * (near + lerp(-.16, .06, slide)); m.x += (tx - m.x) * k * .6; m.z += (tz - m.z) * k * .6; m.yaw = Math.atan2(out.x, out.z);
  const rt = new V3(-out.z, 0, out.x), [L, R] = P[0].clone().sub(P[1]).dot(rt) > 0 ? [P[1], P[0]] : P; const h = (P[0].y + P[1].y) / 2 / S; W.cr = { h, L, R, ax: rt, went: went / S, w }; W.play('lift', () => cradle(W.cr)(), .3);
}
export class Pickup {
  constructor(G) {
    this.G = G; const S = G.scene; this.men = [61, 74].map((seed, i) => { const m = new Person(S, 'medic', { look: { ...stranger(seed), wear: 'street', topKind: 'plain', top: '#dce3e8', top2: '#2a62a0', collar: 1, jacket: 0, legKind: 'plain', legs: '#1b2233', nitrile: 1, boots: 1, hat: 0, glasses: 0 } }); m.root.visible = false; return m; }); this.cot = cot(); this.cot.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.cot.visible = false; S.add(this.cot); this.reset();
  }
  get warm() { return [this.cot, ...this.men.map(m => m.root)]; }
  get busy() { return !!this.v && this.st !== 'gone'; }
  get out() { return this.st !== 'off'; }
  reset() { this.st = 'off'; this.t = 0; this.v = null; this.on = false; this.t0 = 0; this.cot.visible = false; for (const m of this.men) { m.work?.stop(); m.root.visible = false; m.kneel = m.vx = m.vz = 0; m.prop = null; } if (this.d) { this.G.medEng.o.visible = false; if (this.G.medic === this.d) this.G.medic = null; } this.d = null; }
  go(st) { this.st = st; this.t = 0; }
  // On the way as soon as you have hold of the person, so they are close when you set them down.
  call() {
    if (this.st !== 'off') return false; const G = this.G, e = G.eng; let best = null, bs = 1e9; for (const n of G.graph.list) { const d = Math.hypot(n.x - e.x, n.z - e.z); if (d < 170 || d > 420) continue; const R = G.graph.route(n.x, n.z, e.x, e.z); if (R.length < 2) continue; let l = 0; for (let i = 1; i < R.length; i++) l += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); const s = Math.abs(l - 230) + (G.aid.path && Math.hypot(R[0][0] - G.aid.path[0][0], R[0][1] - G.aid.path[0][1]) < 60 ? 120 : 0); if (s < bs) { bs = s; best = R; } }
    if (!best) return false; this.home = best[0]; G.medEng.o.visible = true; this.d = G.medic = new Drone(G.medEng, best); G.medEng.siren = true; this.go('drive'); this.t0 = G.time; return true;
  }
  take(v) { this.call(); this.v = v; const G = this.G; G.radio('Command', this.st === 'ready' ? 'Good work. The medics have them from here. Go finish the fire.' : 'Good work. The ambulance is pulling up and will take them from here. Go finish the fire.'); }
  ahead(e) { const G = this.G; let s = G.eng, sd = 1e9; for (const q of [G.eng, G.tanker?.e, ...G.aid.units.map(u => u.e)]) { if (!q?.o.visible) continue; const x = q.x - e.x, z = q.z - e.z, f = x * Math.sin(e.yaw) + z * Math.cos(e.yaw), d = Math.hypot(x, z); if (f > 0 && d < sd && Math.abs(x * Math.cos(e.yaw) - z * Math.sin(e.yaw)) < 5) { sd = d; s = q; } } return s; }
  path(ax, az, bx, bz) { this.ground ||= new Ground(this.G, this.G.inc.B.c); const p = this.ground.path(ax, az, bx, bz) || [[bx, bz]]; return [[ax, az], ...p]; }
  // Roll the cot along a path. One medic pushes from the head end, the other walks beside it with a hand on the rail.
  roll(dt, sp) {
    const c = this.c, p = this.p; if (!p.length) return true; let [x, z] = p[0], d = Math.hypot(x - c.x, z - c.z); if (d < .25 || p.length > 1 && d < .7) { p.shift(); return !p.length; } const y = Math.atan2(x - c.x, z - c.z), k = wrapAngle(y - c.yaw); if (d > .6) c.yaw += clamp(k, -1.7 * dt, 1.7 * dt); const v = sp * clamp(1.15 - Math.abs(k), .12, 1) * clamp(d * 1.4, .25, 1) ** (p.length > 1 ? 0 : 1); c.x += (x - c.x) / d * v * dt; c.z += (z - c.z) / d * v * dt; this.sp = v; return false;
  }
  crew(dt, hold = true) {
    const c = this.c, s = Math.sin(c.yaw), k = Math.cos(c.yaw), at = (r, f) => [c.x - k * r + s * f, c.z + s * r + k * f], [A, B] = this.men; // r: to the right, f: forward
    this.step(A, ...at(0, -1.52), c.yaw, dt); this.step(B, ...at(.72, .35), c.yaw, dt); A.prop = B.prop = null; if (!hold) return; const h = (r, f, y) => { const q = at(r, f); return new V3(q[0], y, q[1]); };
    if (Math.hypot(A.x - at(0, -1.52)[0], A.z - at(0, -1.52)[1]) < .5) A.prop = (g, fw) => { const rt = new V3(-fw.z, 0, fw.x); for (const [q, r] of [['L', -.17], ['R', .17]]) g.grab(q, h(r, -1.02, HIGH + .05), rt, UP.clone().addScaledVector(fw, -.5).normalize(), 1); };
    if (Math.hypot(B.x - at(.72, .35)[0], B.z - at(.72, .35)[1]) < .5) B.prop = (g, fw) => { g.grab('L', h(.31, .32, HIGH + .19), fw, UP, 1); };
  }
  step(m, x, z, yaw, dt) { const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz), v = d < .06 ? 0 : Math.min(2.9, d * 3 + (this.sp || 0) * .6); m.vx = damp(m.vx, d ? dx / d * v : 0, 9, dt); m.vz = damp(m.vz, d ? dz / d * v : 0, 9, dt); m.x += m.vx * dt; m.z += m.vz * dt; m.yaw += wrapAngle((d > .9 ? Math.atan2(dx, dz) : yaw) - m.yaw) * (1 - Math.exp(-dt * 7)); return d < .3; }
  // Turn around in the road the way a driver does: forward to one edge, back to the other, until it points home.
  turn(dt) {
    const e = this.G.medEng, T = this.G.town, w = Math.atan2(this.d2[1][0] - this.d2[0][0], this.d2[1][1] - this.d2[0][1]), k = wrapAngle(w - e.yaw); if (Math.abs(k) < .35 || this.t > 24) return true; this.dir ||= 1; const f = e.L * .5 + 1.2, x = e.x + Math.sin(e.yaw) * f * this.dir, z = e.z + Math.cos(e.yaw) * f * this.dir, r = T.roadAt(x, z, 14), off = !r || r.edge > 1.2, wall = T.pushOut({ x, z }, 1.2); this.leg = (this.leg || 0) + dt;
    if ((off || wall || this.near(x, z)) && this.leg > .9 || this.leg > 5) { this.dir *= -1; this.leg = 0; e.v = 0; } e.v = damp(e.v, 2.6 * this.dir, 2.2, dt); e.steer = damp(e.steer, clamp(-k * 2, -.62, .62) * this.dir, 6, dt); e.yaw -= e.v * Math.tan(e.steer) / 4.2 * dt; e.x += Math.sin(e.yaw) * e.v * dt; e.z += Math.cos(e.yaw) * e.v * dt; e.sync(dt); return false;
  }
  near(x, z) { const G = this.G; return [G.eng, G.tanker?.e, ...G.aid.units.map(u => u.e)].some(q => q?.o.visible && q.inside(x, z, .6)); }
  update(dt) {
    if (this.st === 'off' || this.st === 'gone') return; const G = this.G, e = G.medEng, v = this.v, [A, B] = this.men; this.t += dt; const c = this.c;
    if (this.st === 'drive') { this.d.update(dt, this.ahead(e)); if (this.d.done || this.t > 45) { this.d.done = true; e.v = 0; e.siren = false; e.sync(dt); this.go('ready'); } return; }
    if (this.st === 'ready') { e.v = 0; e.sync(dt); if (!v || this.t < 1.2) return; e.o.updateMatrixWorld(true); const L = e.L * .5, b = e.local(0, 0, -L - 1.5), y = e.yaw + Math.PI; this.back = [b.x, b.z]; this.c = { x: b.x, z: b.z, yaw: y }; this.cot.visible = true; [[1.1, -L - .6], [-1.1, -L - .6]].forEach(([r, f], i) => { const p = e.local(r, 0, f); this.men[i].place(p.x, p.z, y); this.men[i].root.visible = true; });
      // beside the person, on whichever side is open, lined up with how they lie
      const s = Math.sin(v.yaw), k = Math.cos(v.yaw), side = [1, -1].map(q => [v.x + k * q * .95, v.z - s * q * .95]).sort((p, q) => Math.hypot(p[0] - b.x, p[1] - b.z) - Math.hypot(q[0] - b.x, q[1] - b.z)).find(p => !G.town.pushOut({ x: p[0], z: p[1] }, .5)) || [v.x + k * .95, v.z - s * .95]; this.p = this.path(b.x, b.z, ...side); this.go('come'); return; }
    if (this.st === 'come') { e.sync(dt); const done = this.roll(dt, 2.3); this.crew(dt); if (done || this.t > 45) { if (!done) Object.assign(this.c, { x: this.p.at(-1)[0], z: this.p.at(-1)[1] }); this.sp = 0; const a = v.yaw, b = v.yaw + Math.PI; this.lie = Math.abs(wrapAngle(c.yaw - a)) < Math.abs(wrapAngle(c.yaw - b)) ? a : b; this.flip = this.lie === b; this.cot.pillow.position.z = this.flip ? .7 : -.7; this.go('check'); } }
    else if (this.st === 'check') { c.yaw += wrapAngle(this.lie - c.yaw) * (1 - Math.exp(-dt * 3)); A.prop = B.prop = null; const s = Math.sin(v.yaw), k = Math.cos(v.yaw), q = Math.sign((c.x - v.x) * k - (c.z - v.z) * s) || 1; [[A, .35], [B, -.45]].forEach(([m, f]) => { const x = v.x - k * q * .68 + s * f, z = v.z + s * q * .68 + k * f, at = this.step(m, x, z, Math.atan2(v.x - x, v.z - z), dt); m.kneel = damp(m.kneel, at && this.t < 5.4 ? 1 : 0, 4, dt); if (at && m.kneel > .7) m.prop = (g, fw) => { const rt = new V3(-fw.z, 0, fw.x), o = f > 0 ? 'thighL' : 'chest', p = v.rig.p(o).clone().setY(.3); for (const [w, r] of [['L', -.12], ['R', .12]]) g.grab(w, p.clone().addScaledVector(rt, r), rt.clone().multiplyScalar(-1), UP.clone().negate(), .8); }; });
      if (this.t > 6.4) { for (const m of this.men) { m.kneel = 0; m.prop = null; } this.from = { x: v.x, z: v.z }; v.wave = v.cough = false; v.ghost?.(false); const o = this, sd = Math.sign((A.x - v.x) * Math.cos(v.yaw) - (A.z - v.z) * Math.sin(v.yaw)) || 1; this.sag = 0; for (const m of this.men) m.fit = 0; (v.work || new Work(v)).play('held', () => held({ sag: o.sag, side: sd })(), .5); this.go('lift'); } }
    else if (this.st === 'lift') {
      const k = clamp(this.t / 5.2), a = .8 * smooth(.46, .70, k) + .2 * smooth(.72, .90, k), ox = v.x, oz = v.z, rise = smooth(.12, .46, k), set = smooth(.72, .93, k); const h = this.flip ? .10 : -.10, ex = c.x + Math.sin(c.yaw) * h, ez = c.z + Math.cos(c.yaw) * h; v.x = this.from.x + (ex - this.from.x) * a; v.z = this.from.z + (ez - this.from.z) * a; v.yaw += wrapAngle(c.yaw + (this.flip ? Math.PI : 0) - v.yaw) * a; v.root.position.y = lerp(1.06 * rise, LIE, set); this.sag = smooth(.12, .30, k) * (1 - smooth(.80, .93, k));
      const far = Math.hypot(c.x - this.from.x, c.z - this.from.z), slide = smooth(.02, .11, k) * (1 - smooth(.93, 1, k)); for (const [i, m] of this.men.entries()) { m.vx = m.vz = 0; raise(m, v, i, { near: lerp(lerp(.44, .36, rise), .50, set), went: a * far * (1 - set), slide, w: 1, dx: v.x - ox, dz: v.z - oz }); }
      if (k >= 1) { this.sag = 0; for (const m of this.men) { m.fit = 0; m.work?.stop('lift', .4); } G.radio('Paramedic', 'Breathing well and talking to us. We’ll take them in to get checked. Thanks, Engine 17-1.'); this.ground = null; this.p = this.path(c.x, c.z, ...this.back); this.go('roll'); } }
    else if (this.st === 'roll') { const done = this.t > .8 && this.roll(dt, 1.9); this.crew(dt); if (done || this.t > 45) { if (!done) Object.assign(c, { x: this.back[0], z: this.back[1] }); this.sp = 0; this.go('load'); } this.ride(); }
    else if (this.st === 'load') { c.yaw += wrapAngle(e.yaw - c.yaw) * (1 - Math.exp(-dt * 4)); const k = smooth(0, 1, clamp((this.t - 1.1) / 1.6)); this.off = k * 2.6; this.ride(k * .28); this.crew(dt, this.t < 1.1); if (this.t > 2.8) { this.cot.visible = false; v.root.visible = false; v.gone = true; for (const m of this.men) { m.prop = null; m.root.visible = false; } G.sound.boom?.(.12); this.d2 = G.graph.route(e.x, e.z, ...this.home); this.dir = 0; this.go(this.d2.length > 1 ? 'turn' : 'away'); } }
    else if (this.st === 'turn') { if (this.t < 1.5) return e.sync(dt); if (this.turn(dt)) { this.d = G.medic = new Drone(e, this.d2, 1.8, true); this.go('away'); } }
    else if (this.st === 'away') { this.d.update(dt, { x: 1e5, z: 1e5 }); if (this.d.done || this.t > 28 || Math.hypot(e.x - G.me.x, e.z - G.me.z) > 170) { e.o.visible = false; if (G.medic === this.d) G.medic = null; this.go('gone'); } return; }
    if (this.cot.visible && c) { this.cot.position.set(c.x + Math.sin(e.yaw) * (this.st === 'load' ? this.off : 0), this.st === 'load' ? this.off * .11 : 0, c.z + Math.cos(e.yaw) * (this.st === 'load' ? this.off : 0)); this.cot.rotation.y = c.yaw; } for (const m of this.men) if (m.root.visible) m.update(dt);
  }
  ride(up = 0) { const c = this.c, v = this.v, e = this.G.medEng, o = this.st === 'load' ? this.off : 0; const h = .10 * (this.flip ? 1 : -1); v.x = c.x + Math.sin(e.yaw) * o + Math.sin(c.yaw) * h; v.z = c.z + Math.cos(e.yaw) * o + Math.cos(c.yaw) * h; v.yaw = c.yaw + (this.flip ? Math.PI : 0); v.root.position.y = LIE + up; }
}

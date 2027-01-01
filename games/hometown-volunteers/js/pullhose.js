// Taking a hose line somewhere else. Nobody backs up with a hose for long: you turn around, put it over your shoulder, lean
// and pull, and it trails along behind you. Small steps back with the water on, or braced, still face the fire.
// Pull decides when that is. shoulder() draws it: the nozzle on the chest, both hands on the hose, and the rest over the right
// shoulder and down to the ground.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth, wrapAngle } from './util.js';
const V3 = THREE.Vector3, UP = new V3(0, 1, 0), N = 40, R = 12, RAD = .0285;

export class Pull {
  constructor(G) { this.G = G; this.on = false; this.t = this.rest = 0; this.back = false; }
  drop(m) { this.on = this.back = false; this.t = 0; if (m) m.haul = 0; }
  // Once a frame, before the walking. mx, mz: where the keys want to go. ok: a hose in hand, seen from outside, and nothing else going on.
  tick(dt, m, mx, mz, ok, run, spray) {
    const G = this.G, go = Math.hypot(mx, mz) > .05; this.held = ok; if (!ok) { if (this.on) this.back = true; this.on = false; this.t = 0; } else {
      const a = go ? Math.abs(wrapAngle(Math.atan2(mx, mz) - G.yaw)) : 0;
      if (spray) { if (this.on) this.back = true; this.on = false; this.t = 0; }
      else if (!this.on) { this.t = go && a > (run ? 1 : 1.9) ? this.t + dt : 0; if (this.t > .1) { this.on = true; this.rest = 0; this.back = false; } }
      else if (go) { this.rest = 0; this.dir = Math.atan2(mx, mz); if (a < (run ? .8 : 1.35)) { this.on = false; this.back = true; this.t = 0; } }
      else if ((this.rest += dt) > .45) { this.on = false; this.back = true; this.t = 0; }
      if (this.on && go) this.dir = Math.atan2(mx, mz);
    }
    if (m.fp) m.haul = 0; m.haul = damp(m.haul || 0, this.on ? 1 : 0, this.on ? 7 : 9, dt); if (m.haul < .004) m.haul = 0;
    if (this.back && !this.on && (m.fp || m.haul < .12 && Math.abs(wrapAngle(G.yaw - m.yaw)) < .35)) this.back = false;
  }
  // Water waits until he has come all the way around, so it only leaves the nozzle where the nozzle points.
  get ready() { return !this.on && !this.back; }
  /** The new way he faces. A half turn goes over the right, the side the hose is on, so he never winds himself up in it. */
  turn(dt, m) { let d = wrapAngle((this.on ? this.dir : this.G.yaw) - m.yaw); if (this.on && d > 2.5) d -= Math.PI * 2; if (this.back && d < -2.5) d += Math.PI * 2; const s = d * (1 - Math.exp(-dt * 10)), cap = 8 * dt; return m.yaw + clamp(s, -cap, cap); }
  // Running well off to the side or back with the hose is never half a turn: it is either facing the fire or pulling.
  wide(m) { return this.held && Math.abs(wrapAngle(Math.atan2(m.vx, m.vz) - this.G.yaw)) > .8; }
  // Slower while he comes around.
  pace(m) { return this.on || this.back ? 1 - .6 * smooth(.5, 2.2, Math.abs(wrapAngle((this.on ? this.dir : this.G.yaw) - m.yaw))) : 1; }
}

const tube = mat => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * R * 3), 3).setUsage(THREE.DynamicDrawUsage)); const I = []; for (let i = 0; i < N - 1; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; I.push(a, b, a + R, b, b + R, a + R); } g.setIndex(I); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.frustumCulled = false; return m; };
function draw(m, L) {
  const P = m.geometry.attributes.position, Q = m.geometry.attributes.normal, t = new V3(), s = new V3(), u = new V3(); let k = 0; s.set(1, 0, 0);
  for (let i = 0; i < N; i++) { t.copy(L[Math.min(N - 1, i + 1)]).sub(L[Math.max(0, i - 1)]).normalize(); s.addScaledVector(t, -s.dot(t)); if (s.lengthSq() < 1e-5) s.set(0, 0, 1).addScaledVector(t, -t.z); s.normalize(); u.crossVectors(t, s); for (let j = 0; j < R; j++) { const a = j / R * 6.2832, c = Math.cos(a), e = Math.sin(a), x = s.x * c + u.x * e, y = s.y * c + u.y * e, z = s.z * c + u.z * e; P.setXYZ(k, L[i].x + x * RAD, L[i].y + y * RAD, L[i].z + z * RAD); Q.setXYZ(k++, x, y, z); } } P.needsUpdate = Q.needsUpdate = true;
}
/** Puts the nozzle away from the body's own turn: how far the aim may be off the chest before the arms would have to go through it. */
export function within(d, yaw, lim) { const a = wrapAngle(Math.atan2(d.x, d.z) - yaw); if (Math.abs(a) <= lim) return d; const h = Math.hypot(d.x, d.z), y = yaw + Math.sign(a) * lim; return new V3(Math.sin(y) * h, d.y, Math.cos(y) * h); }
/** The hose over the shoulder. base: nozzle place and turn when it is held ready. Gives the blended ones, and where each hand goes. */
export function shoulder(p, g, fw, rt, dt, o, q) {
  const k = smooth(0, 1, p.haul), S = p.S.tall || 1, T = p.pullT ||= { f: 0, yaw: p.yaw }, at = (c, a, b, r) => c.clone().addScaledVector(fw, a * S).addScaledVector(UP, b * S).addScaledVector(rt, r * S);
  // the end on the ground stays where it was while he turns, then comes around behind him
  if (p.haul < .05 && !T.was) { T.f = 0; } T.was = p.haul > .02; T.f = clamp(T.f - wrapAngle(p.yaw - T.yaw), -.5, 2.7); T.yaw = p.yaw; T.f = damp(T.f, 0, 5, dt);
  const C = g.p('chest').clone(), sh = g.p('uarmR').clone().lerp(g.p('neck'), .42), bob = Math.sin(p.phase * 12.566) * .008, top = at(sh, -.01, .115 + bob, 0), O = at(C, .255, -.17 + bob, .0), nd = UP.clone().multiplyScalar(-1).addScaledVector(fw, .30).addScaledVector(rt, -.34).normalize();
  const side = new V3().crossVectors(fw, nd).normalize(), Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, new V3().crossVectors(nd, side), nd));
  const c = Math.cos(T.f), s = Math.sin(T.f), far = lerp(.62, 1.22, smooth(-.2, .9, c)) * S, dir = fw.clone().multiplyScalar(-c).addScaledVector(rt, s + .12).normalize(), root = new V3(p.x, .045, p.z).addScaledVector(rt, .16 * S), end = root.addScaledVector(dir, far), back = at(top, 0, -.07, 0).addScaledVector(dir, .17 * S).addScaledVector(rt, .02);
  // on the ground it bends around in a loop toward wherever the rest of the line lies, never in a sharp corner
  const h = T.h ||= dir.clone(); if (p.pullTo) { const w = new V3(p.pullTo.x - end.x, 0, p.pullTo.z - end.z); if (w.lengthSq() > .04) { w.normalize(); const a = Math.atan2(h.x, h.z), b = a + wrapAngle(Math.atan2(w.x, w.z) - a) * (1 - Math.exp(-dt * 6)); h.set(Math.sin(b), 0, Math.cos(b)); } }
  const out = new V3(-dir.z, 0, dir.x), w = (1 - h.dot(dir)) / 2, sg = T.sg = Math.abs(h.dot(out)) > .25 || !T.sg ? Math.sign(h.dot(out)) || 1 : T.sg, l1 = end.clone().addScaledVector(dir, .24 * S).addScaledVector(out, sg * .10 * w * S), l2 = end.clone().addScaledVector(dir, lerp(.5, .16, w) * S).addScaledVector(out, sg * .44 * w * S), l3 = l2.clone().addScaledVector(h, .26 * S);
  const mid = back.clone().lerp(end, .55); mid.y -= .13 * S; const A = new THREE.CatmullRomCurve3(p.stubPts.map(v => v.clone().applyQuaternion(q).add(o))), B = new THREE.CatmullRomCurve3([O.clone().addScaledVector(nd, -.03), O.clone().addScaledVector(nd, -.16), at(top, .135, -.115, -.035), top, back, mid, end, l1, l2, l3], false, 'centripetal');
  const bow = Math.sin(k * Math.PI) * .10, L = T.L ||= Array.from({ length: N }, () => new V3()); for (let i = 0; i < N; i++) { const u = i / (N - 1); L[i].copy(A.getPointAt(u)).lerp(B.getPointAt(u), k).addScaledVector(rt, bow * Math.sin(u * Math.PI)); }
  const P = o.clone().lerp(O, k), W = q.clone().slerp(Q, k); const len = B.getLength(), hand = d => ({ p: B.getPointAt(d / len), t: B.getTangentAt(d / len) });
  if (!p.pullM) { p.pullM = tube(p.nozzle.getObjectByName('stub').material); p.root.add(p.pullM); } draw(p.pullM, L);
  return { k, o: P, q: W, L: hand(.13 * S), R: hand(.37 * S), end: L[N - 1].clone() };
}

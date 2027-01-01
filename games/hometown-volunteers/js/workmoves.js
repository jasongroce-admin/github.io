// Hard work with the whole body: chopping, crawling, climbing. Each move is a few key poses drawn for this game and worked out
// live, so a blade lands on the real spot, a hand closes on the real handle and a knee stays where it was put down.
// Places are in meters for the person doing it: [right, up, forward] from the ground between the feet.
// How each is done follows the San Diego Fire-Rescue drill manual (chapter 21) and Fire Engineering's articles on search,
// wall breaching and roof cutting with an axe.
import * as THREE from 'three';
import { H } from './human.js';
import { clamp, damp, lerp } from './util.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, UP = new V3(0, 1, 0), D = Math.PI / 180;
const EASE = { io: u => u * u * (3 - 2 * u), in: u => u * u, hard: u => u * u * u * .5 + u * u * .5, out: u => 1 - (1 - u) * (1 - u), lin: u => u };
const mixin = (a, b, u) => typeof a === 'number' ? a + (b - a) * u : a.map((x, i) => x + (b[i] - x) * u);
/** keys: [[time, pose, ease into it]]. Every pose names the same things, or leaves one out to keep the last. */
export function track(keys) { const full = []; let last = {}; for (const [t, p, e] of keys) { last = { ...last, ...p }; full.push([t, last, EASE[e || 'io']]); } return t => { if (t <= full[0][0]) return full[0][1]; for (let i = 1; i < full.length; i++) if (t < full[i][0]) { const [a, p] = full[i - 1], [b, q, e] = full[i], u = e((t - a) / (b - a)), o = {}; for (const k in q) o[k] = p[k] === undefined ? q[k] : mixin(p[k], q[k], u); return o; } return full.at(-1)[1]; }; }

// ---------- the axe ----------
export const AXE = { len: .84, head: .775, edge: .128, poll: .062 }; // along the handle from the butt, and how far the edge and the flat stand off it
let kitM; const mats = () => kitM ||= { wood: new THREE.MeshStandardMaterial({ color: 0xb98a4c, roughness: .48 }), red: new THREE.MeshStandardMaterial({ color: 0xa3161a, roughness: .38, metalness: .15 }), steel: new THREE.MeshStandardMaterial({ color: 0xc4c9cd, metalness: .9, roughness: .24 }), grip: new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: .85 }) };
/** A flat-head fire axe. It runs up its own z from the butt, and the edge faces -y. */
export function axe() {
  const M = mats(), g = new THREE.Group(), add = (q, m) => { const o = new THREE.Mesh(q, m); o.castShadow = true; g.add(o); return o; };
  { const P = [], I = [], n = 30, k = 14; for (let i = 0; i <= n; i++) { const t = i / n, z = t * AXE.len, bend = Math.sin(t * 5.1 + .5) * .007 * (1 - t * .5) + (t < .08 ? (.08 - t) * .16 : 0), a = .0125 + (t < .1 ? (.1 - t) * .05 : 0) + (t > .8 ? .0015 : 0), b = a * (t > .1 ? 1.55 : 1.45); for (let j = 0; j < k; j++) { const w = j / k * 6.2832; P.push(Math.cos(w) * a, Math.sin(w) * b - bend, z); } } for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * k + j, b = i * k + (j + 1) % k; I.push(a, b, a + k, b, b + k, a + k); } for (const [r, f] of [[0, 1], [n, 0]]) { const c = P.length / 3; P.push(0, r ? 0 : -.016, r / n * AXE.len); for (let j = 0; j < k; j++) { const a = r * k + j, b = r * k + (j + 1) % k; f ? I.push(c, b, a) : I.push(c, a, b); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); add(q, M.wood); }
  { // head: cheek plates that thin out to the edge, a square poll behind
    const z = AXE.head, L = [[.062, .027, .0165], [.03, .028, .0165], [.018, .026, .018], [-.018, .026, .018], [-.045, .030, .012], [-.085, .043, .0065], [-.108, .054, .0035]], ring = ([y, h, t]) => [[t, y, z - h], [t, y, z + h * .86], [-t, y, z + h * .86], [-t, y, z - h]], P = [], I = [], quad = (a, b, c, d) => { const n = P.length / 3; P.push(...a, ...b, ...c, ...d); I.push(n, n + 1, n + 2, n, n + 2, n + 3); }, R = L.map(ring); for (let i = 1; i < R.length; i++) for (let j = 0; j < 4; j++) quad(R[i - 1][j], R[i - 1][(j + 1) % 4], R[i][(j + 1) % 4], R[i][j]); quad(...R[0].toReversed()); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); const m = M.red.clone(); m.side = THREE.DoubleSide; add(q, m);
    const E = [], J = [], a = R.at(-1), zs = 8; for (let i = 0; i <= zs; i++) { const u = i / zs, zz = lerp(a[0][2], a[1][2], u), c = -AXE.edge + (u - .5) ** 2 * .024, w = (u - .5) * .008; E.push(.0035, -.108, zz, 0, c, zz + w, -.0035, -.108, zz); if (i) { const n = (i - 1) * 3; J.push(n, n + 3, n + 1, n + 1, n + 3, n + 4, n + 1, n + 4, n + 2, n + 2, n + 4, n + 5); } } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(E, 3)); e.setIndex(J); e.computeVertexNormals(); const s = M.steel.clone(); s.side = THREE.DoubleSide; add(e, s); const f = new THREE.BoxGeometry(.034, .004, .05); f.translate(0, .0625, z - .002); add(f, M.steel); }
  g.visible = false; return g;
}

// ---------- working out one pose ----------
const L0 = [], a1 = new V3(), a2 = new V3(), q0 = new Q4(), q1 = new Q4(), m0 = new M4();
export class Work {
  constructor(p) { this.p = p; this.k = 0; this.name = ''; this.gv = { L: [.2, .25, .3, .35, .4], R: [.2, .25, .3, .35, .4] }; this.t = 0; p.work = this; this.lay = this.lay.bind(this); }
  /** name: for asking what is going on. f(t, dt, work) gives the pose, or null when it is over. fade: seconds to get into it and out of it. */
  play(name, f, fade = .22) { if (this.name === name) { this.f = f; return; } if (this.k > .05 && this.last) { this.old = this.last; this.last = null; this.mt = this.mT = fade; } this.name = name; this.f = f; this.fade = fade; this.t = 0; }
  stop(name, fade) { if (name && this.name !== name) return; this.name = ''; if (fade) this.fade = fade; }
  // Body place to world place.
  at(v, o) { const S = this.p.S.tall || 1, y = this.yaw, s = Math.sin(y), c = Math.cos(y), r = v[0] * S, f = v[2] * S; return (o || new V3()).set(this.p.x - c * r + s * f, v[1] * S, this.p.z + s * r + c * f); }
  dir(v, o) { const y = this.yaw, s = Math.sin(y), c = Math.cos(y); return (o || new V3()).set(-c * v[0] + s * v[2], v[1], s * v[0] + c * v[2]); }
  // World place to body place.
  from(x, y, z) { const S = this.p.S.tall || 1, a = this.p.yaw, s = Math.sin(a), c = Math.cos(a), dx = x - this.p.x, dz = z - this.p.z; return [(-c * dx + s * dz) / S, y / S, (s * dx + c * dz) / S]; }
  run(dt) {
    const p = this.p, on = this.name ? 1 : 0; this.t += dt; if (on) { const q = this.f(this.t, dt, this); if (q) this.q = q; else this.name = ''; } this.k = clamp(this.k + (this.name ? dt : -dt) / (this.fade || .2)); if (!this.name) this.k0 = 1; else if (this.k >= 1) this.k0 = 0;
    if (this.k <= 0 || !this.q) { if (this.tool) this.tool.visible = false; return; } this.lay(this.q, dt, this.k * this.k * (3 - 2 * this.k));
  }
  lay(q, dt, k) {
    const p = this.p, g = p.rig, S = p.S.tall || 1, arms = q.arms; this.yaw = p.yaw + (q.turn || 0); g.face = this.yaw; const fw = this.dir([0, 0, 1]), rt = this.dir([1, 0, 0]), lf = this.dir([-1, 0, 0]);
    for (let i = 0; i < g.L.length; i++) (L0[i] ||= new Q4()).copy(g.L[i]); const X0 = a1.copy(g.X[0]).clone(), W0 = q0.copy(g.W[0]).clone(), own = g.gv, hold = { L: g.grips.L, R: g.grips.R }; g.gv = this.gv;
    if (!arms) { // the whole body
      for (const e of g.L) e.identity(); const [pi, ya, ro] = q.hipA || [0, 0, 0], e = new THREE.Euler(pi * D, ya * D, ro * D, 'YXZ'); g.L[0].setFromEuler(e); if (q.twist) g.L[0].multiply(q1.setFromAxisAngle(UP, q.twist * D)); g.off.set(-q.hip[0] * S, q.hip[1] * S - g.hip.y, q.hip[2] * S); g.solve(p.x, p.z, this.yaw, 0);
      const [sp, sy, sr] = q.spine || [0, 0, 0]; for (const [b, w] of [['spine1', .3], ['spine2', .35], ['chest', .35]]) { const B = g.w('hips'); if (sy) g.turn(b, a2.set(0, 1, 0).applyQuaternion(B).clone(), sy * D * w); if (sp) g.turn(b, a2.set(1, 0, 0).applyQuaternion(B).clone(), sp * D * w); if (sr) g.turn(b, a2.set(0, 0, 1).applyQuaternion(B).clone(), sr * D * w); }
      if (q.tool && !q.tool.one) for (let n = 0; n < 1; n++) { const d = this.tight(q, S); if (d < .002) break; g.X[0].addScaledVector(fw, -d); this.chain(); }
      if (q.tool) this.settle(q, S);
      for (const s of 'LR') this.leg(s, q['leg' + s], S);
      for (const s of 'LR') { const e1 = s === 'L' ? 1 : -1; g.turn('clav' + s, a2.set(0, 0, 1).applyQuaternion(g.w('chest')).clone(), -e1 * .15); }
    } else if (q.spine) { const [sp, sy, sr] = q.spine; for (const [b, w] of [['spine1', .3], ['spine2', .35], ['chest', .35]]) { if (sy) g.turn(b, UP, sy * D * w * k); if (sp) g.turn(b, lf, sp * D * w * k); if (sr) g.turn(b, fw, sr * D * w * k); } }
    if (q.look) this.face(q.look, S, arms ? k : 1, q.chin);
    if (arms && q.tool && !q.tool.one) { const d = this.tight(q, S); if (d > .002) q = { ...q, tool: { ...q.tool, c: [q.tool.c[0], q.tool.c[1], q.tool.c[2] + d / S] } }; }
    if (q.tool) this.swing(q, S, dt, fw, rt); else if (this.tool) this.tool.visible = false;
    for (const s of 'LR') { const h = q['hand' + s]; if (h) this.palm(s, h, S); }
    if (this.mt > 0) { // from one of these moves into the next
      const u = EASE.io(1 - this.mt / this.mT), O = this.old; this.mt -= dt; for (let i = 1; i < g.L.length; i++) g.L[i].copy(q1.copy(O.L[i]).slerp(g.L[i], u)); if (!arms && O.full) { g.X[0].sub(a1.set(p.x, 0, p.z)); g.X[0].lerp(O.X, 1 - u).add(a1); g.W[0].copy(q1.copy(O.W).slerp(g.W[0], u)); } this.chain(); if (q.tool && this.tool) this.follow(q, S); }
    { const l = this.last ||= { L: g.L.map(() => new Q4()), X: new V3(), W: new Q4() }; l.full = !arms; l.L.forEach((e, i) => e.copy(g.L[i])); l.X.copy(g.X[0]).sub(a1.set(p.x, 0, p.z)); l.W.copy(g.W[0]); }
    g.fingers(dt || 1); g.gv = own; Object.assign(g.grips, hold);
    if (k < 1) { // on the way in or out: between this and whatever the person would be doing
      const X = g.X[0].clone(), W = g.W[0].clone(); for (let i = 1; i < g.L.length; i++) { q1.copy(L0[i]).slerp(g.L[i], k); g.L[i].copy(q1); } X0.lerp(X, k); W0.slerp(W, k); g.X[0].copy(X0); g.W[0].copy(W0); this.chain(); if (q.tool && this.tool) this.follow(q, S); }
    g.write(); if (!arms) p.side?.settle(g); const h = g.p('head'); p.eye.set(0, .04, .1).applyQuaternion(g.w('head')).add(h); p.ball.center.set(p.x, h.y * .5, p.z); p.hipY = g.p('hips').y; if (!arms) { g.lock.L = g.lock.R = null; g.slip.L.set(0, 0, 0); g.slip.R.set(0, 0, 0); }
  }
  // Low enough that both boots reach the floor they stand on.
  settle(q, S) { const g = this.p.rig; let m = 0; for (const s of 'LR') { const th = g.p('thigh' + s), J = g.S.J, L = (J[H.id['thigh' + s]].distanceTo(J[H.id['shin' + s]]) + J[H.id['shin' + s]].distanceTo(J[H.id['foot' + s]])) * .985, to = this.at(q['leg' + s].p); to.y += this.slope?.(to.x, to.z) || 0; const h = Math.hypot(to.x - th.x, to.z - th.z), y = Math.sqrt(Math.max(0, L * L - h * h)); m = Math.max(m, th.y - to.y - y); } if (m > .001) { g.X[0].y -= Math.min(m, .16); this.chain(); } }
  // How far the chest has to give way so that neither hand on the tool ends up inside the coat.
  tight(q, S) { const g = this.p.rig, t = q.tool, { d } = this.frame(t), dw = this.dir(d).normalize(), o = this.at(t.c), h = g.p('hips'), c = g.p('chest'), up = a2.copy(c).sub(h).normalize().clone(), C = g.w('chest'), F = new V3(0, 0, 1).applyQuaternion(C), X = new V3(1, 0, 0).applyQuaternion(C), fw = this.dir([0, 0, 1]); let m = 0; for (const k of q.arms ? [0, t.hi - t.lo] : [0]) { const p = o.clone().addScaledVector(dw, k).sub(h), a = clamp(p.dot(up), -.02, .62 * S); if (p.dot(up) > .70 * S) continue; p.addScaledVector(up, -a); const x = Math.abs(p.dot(X)), need = .20 * S * (1 - clamp((x - .17) / .12)); m = Math.max(m, (need - p.dot(F)) / Math.max(.55, F.dot(fw))); } return Math.min(m, .11 * S); }
  chain() { const g = this.p.rig; for (let i = 1; i < g.W.length; i++) { const r = H.parent[i]; g.W[i].multiplyQuaternions(g.W[r], g.L[i]); g.X[i].copy(g.S.J[i]).sub(g.S.J[r]).applyQuaternion(g.W[r]).add(g.X[r]); } }
  // A leg: where the ankle is, which way the toes point (a), how far the heel is up (tip), and which way the knee goes.
  leg(s, l, S) {
    const g = this.p.rig, e = s === 'L' ? -1 : 1, to = this.at(l.p), fl = this.slope?.(to.x, to.z) || 0; to.y += fl; const a = this.yaw - (l.a || 0) * D, rot = new Q4().setFromAxisAngle(UP, a), side = new V3(Math.cos(a), 0, -Math.sin(a)); rot.premultiply(new Q4().setFromAxisAngle(side, (l.tip || 0) * D)); if (l.roll) rot.premultiply(new Q4().setFromAxisAngle(new V3(Math.sin(a), 0, Math.cos(a)), l.roll * D));
    g.foot(s, to, rot, this.dir(l.knee || [e * .25, 0, 1])); const t = l.toe ?? clamp(l.tip || 0, 0, 62), i = H.id['toe' + s]; if (t) { g.W[i].copy(rot).premultiply(q1.setFromAxisAngle(side, -t * D)); g.keep(i); }
  }
  // Turns the face toward a place, as far as a neck goes.
  face(v, S, k = 1, chin = 0) {
    const g = this.p.rig, to = v.isVector3 ? v : this.at(v); for (const [n, w] of [['neck', .45], ['head', 1]]) { const h = g.p('head'), f = new V3(0, -.05 + chin * .01, 1).normalize().applyQuaternion(g.w('head')), d = a2.copy(to).sub(h).normalize(), ax = new V3().crossVectors(f, d), l = ax.length(); if (l < 1e-4) return; g.turn(n, ax.divideScalar(l), clamp(Math.atan2(l, f.dot(d)), 0, .95) * w * k); }
    // and keeps the eyes level as far as the neck lets it
    const h = g.w('head'), f = new V3(0, 0, 1).applyQuaternion(h), u = new V3(0, 1, 0).applyQuaternion(h), want = UP.clone().addScaledVector(f, -f.y); if (want.lengthSq() > .05) { want.normalize(); const a = Math.atan2(f.dot(new V3().crossVectors(u, want)), u.dot(want)); g.turn('head', f, clamp(a, -.5, .5) * .8 * k); }
  }
  lift(s, to) { // the collarbone goes along with the arm
    const g = this.p.rig, C = g.w('chest'), sh = g.p('uarm' + s), d = a2.copy(to).sub(sh), l = d.length() || 1, u = d.dot(a1.set(0, 1, 0).applyQuaternion(C)) / l, f = d.dot(a1.set(0, 0, 1).applyQuaternion(C)) / l, e = s === 'L' ? 1 : -1, far = clamp((l - .42) * 5); g.turn('clav' + s, a1.set(0, 0, 1).applyQuaternion(C).clone(), e * clamp(u * .5 + .05, -.05, .5)); g.turn('clav' + s, a1.set(0, 1, 0).applyQuaternion(C).clone(), -e * clamp(f, 0, 1) * .32 * far);
  }
  // A hand by itself: at, the way the fingers run across (axis, little finger to first), the way the palm faces, and how it is shaped.
  palm(s, h, S) { const g = this.p.rig, e = s === 'L' ? -1 : 1, p = h.world ? h.world.clone() : this.at(h.at); if (!h.world) p.y += this.slope?.(p.x, p.z) || 0; g.grips[s] = h.grip || 'rest'; this.lift(s, p); g.grab(s, p, (h.axisW || this.dir(h.axis)).clone().normalize(), (h.palmW || this.dir(h.palm)).clone().normalize(), h.w ?? 1, this.dir(h.elbow || [e * .8, -.6, -.5])); }
  // Both hands and the tool. tool: { c: where the lower hand is, th: angle of the handle (0 ahead, 90 straight up), tilt: how far
  // the swing leans over to the right, side: the swing turned to the left, lo, hi: where the hands are along the handle }.
  frame(t) { const th = t.th * D, ti = t.tilt * D, si = (t.side || 0) * D, F = [-Math.sin(si), 0, Math.cos(si)], R = [Math.cos(si), 0, Math.sin(si)], U = [Math.sin(ti) * R[0], Math.cos(ti), Math.sin(ti) * R[2]], d = [0, 1, 2].map(i => Math.cos(th) * F[i] + Math.sin(th) * U[i]), b = [0, 1, 2].map(i => Math.sin(th) * F[i] - Math.cos(th) * U[i]); return { d, b }; }
  swing(q, S, dt, fw, rt) {
    if (q.tool.one) return this.single(q, S); const g = this.p.rig, t = q.tool, { d, b } = this.frame(t), dw = this.dir(d).normalize(), bw = this.dir(b).normalize(), o = this.at(t.c).addScaledVector(dw, -t.lo); this.tool ||= this.make(); if (t.flat) bw.negate();
    g.short = (g.short || new V3()).set(0, 0, 0); for (const s of 'LR') this.lift(s, a2.copy(o).addScaledVector(dw, s === 'L' ? t.lo : t.hi).clone()); const miss = new V3();
    for (let n = 0; n < 4; n++) { if (n) { o.add(miss.clampLength(0, .2)); } g.short.set(0, 0, 0); for (const s of 'LR') { const at = a1.copy(o).addScaledVector(dw, s === 'L' ? t.lo : t.hi).clone(), sh = g.p('uarm' + s), e = s === 'L' ? -1 : 1, po = (q['elbow' + s] ? this.dir(q['elbow' + s]) : UP.clone().negate()).normalize(), fa = at.clone().sub(sh).addScaledVector(po, -.22 * S).addScaledVector(UP, .08 * S); fa.addScaledVector(dw, -fa.dot(dw)); if (fa.lengthSq() < 1e-4) fa.copy(rt).multiplyScalar(-e).addScaledVector(dw, rt.dot(dw) * e); const pl = new V3().crossVectors(fa.normalize(), dw).multiplyScalar(-e); /* the wrist stays straight: the hand carries on the way the forearm points */ g.grips[s] = 'bar'; const el = q['elbow' + s]; g.grab(s, at, dw.clone(), pl, 1, el && this.dir(el)); } miss.copy(g.short); if (miss.lengthSq() < 1e-5) break; }
    this.miss = miss.length(); this.place(o, dw, bw);
  }
  // One hand on it, just under the head, and the handle trailing behind.
  single(q, S) { const g = this.p.rig, t = q.tool, dw = this.dir(t.d).normalize(), bw = this.dir(t.b), at = this.at(t.c); bw.addScaledVector(dw, -bw.dot(dw)).normalize(); this.tool ||= this.make(); this.lift('R', at); g.grips.R = 'bar'; g.short = (g.short || new V3()).set(0, 0, 0); g.grab('R', at, dw.clone(), this.dir([-1, 0, 0]).addScaledVector(dw, -this.dir([-1, 0, 0]).dot(dw)).normalize(), 1, this.dir([1, -.2, -.6])); at.add(g.short); this.place(at.addScaledVector(dw, -t.hi), dw, bw); }
  place(o, d, b) { const T = this.tool; T.visible = true; const y = a1.copy(b).negate(), x = a2.crossVectors(y, d); T.quaternion.setFromRotationMatrix(m0.makeBasis(x, y, d)); T.position.copy(o); }
  // While a move fades, the tool stays in the hands rather than on the path.
  follow(q, S) { const g = this.p.rig, P = s => g.rest[s].grip.clone().applyQuaternion(g.w('hand' + s)).add(g.p('hand' + s)), t = q.tool; const a = P('L'), b = P('R'), d = b.clone().sub(a), l = d.length(); const X = a1.set(0, -1, 0).applyQuaternion(this.tool.quaternion).clone(), dir = a2.set(0, 0, 1).applyQuaternion(this.tool.quaternion).clone(); if (!t.one && l > .1 && d.dot(dir) > 0) dir.lerp(d.divideScalar(l), .7).normalize(); const o = t.one ? b.addScaledVector(dir, -t.hi) : a.add(b).multiplyScalar(.5).addScaledVector(dir, -(t.lo + t.hi) / 2); X.addScaledVector(dir, -X.dot(dir)).normalize(); this.place(o, dir.clone(), X); }
  make() { const a = axe(); this.p.root.add(a); return a; }
}

// ---------- chopping ----------
// Right handed: left hand stays at the butt, right hand starts up by the head and slides down to meet it. Short strokes, from the
// shoulder and not from behind the back, so the axe never comes near the air bottle, the helmet or a partner.
const BUTT = .075, MEET = .33;
export const CHOP = { hit: .62, end: 1.12 };
/** Where to stand for a blow at height y on an upright face: how far back from it, and how far to the left of the spot. */
export function stance(y) { const low = y < .78, tilt = low ? 72 : lerp(72, 40, clamp((y - .8) / .7)), th = low ? 46 : 50; return { low, tilt, th, back: low ? 1.04 : lerp(1.04, 1.14, clamp((y - .8) / .7)), left: Math.sin(th * D) * Math.sin(tilt * D) * (AXE.head - BUTT) * .92 }; }
const lg = (r, u, f, a = 0, tip = 0, knee) => ({ p: [r, u, f], a, tip, knee });
const pose = (o, L, R) => ({ ...o, lp: L.p, la: L.a, lt: L.tip, lk: L.knee || [-.3, 0, 1], rp: R.p, ra: R.a, rt: R.tip, rk: R.knee || [.35, 0, 1] });
const open = q => ({ hip: q.hip, hipA: q.hipA, spine: q.spine, legL: { p: q.lp, a: q.la, tip: q.lt, knee: q.lk }, legR: { p: q.rp, a: q.ra, tip: q.rt, knee: q.rk }, look: q.look });
/** One blow. at: the spot in body places. wind: 0 to 1, how big a swing. */
export function blow(at, { wind = 1, roof = false } = {}) {
  const s = stance(at[1]), low = s.low && !roof, th = roof ? -28 : s.th, tilt = roof ? 8 : s.tilt, W = Work.prototype.frame({ th, tilt }), reach = AXE.head - BUTT, c = [0, 1, 2].map(i => at[i] - W.d[i] * reach - W.b[i] * AXE.edge * .8), deep = c.map((v, i) => v + W.b[i] * .03), look = at;
  const A = low ? [lg(-.15, .075, .30, -8), lg(.16, .15, -.36, 4, 62, [.25, -.5, 1])] : roof ? [lg(-.20, .075, .10, -12), lg(.20, .075, -.06, 14)] : [lg(-.15, .075, .24, -6), lg(.18, .085, -.24, 26, 10)];
  const H0 = low ? .46 : .90, up = c => low ? [c[0], c[1] - .42, c[2] - .02] : c, T = (c, th, hi, ti) => ({ c, th, hi, ti: ti ?? tilt });
  const k = (hip, hipA, spine, t) => pose({ hip, hipA, spine, look, tc: t.c, th: t.th, hi: t.hi, ti: t.ti }, ...A);
  const ready = k([.02, H0 - .01, -.02], [6, -14, 0], [8, -10, 0], T(up([-.14, 1.0, .47]), 60, .50, 40)), top = k([.05, H0, -.07], [-2, -20, 2], [-7, -16, 3], roof ? T([.0, 1.46, .44], lerp(96, 118, wind), .52, 16) : T(up([-.02, 1.24 + .08 * wind, .45]), lerp(96, 120, wind), .56, 54)); if (roof) top.look = [at[0], .7, at[2] + 1.2];
  const hit = roof ? k([.0, .78, -.26], [44, 0, 0], [30, 0, 0], T(c, th, MEET)) : low ? k([-.01, .45, .03], [14, 4, 0], [22, 12, 0], T(c, th, MEET)) : k([-.02, .84, .05], [14, 6, 0], [lerp(30, 8, clamp((at[1] - .8) / .7)), 14, -3], T(c, th, MEET)), sunk = { ...hit, tc: deep, hip: [hit.hip[0], hit.hip[1] - .012, hit.hip[2] + .012] }, pull = k(hit.hip.map((v, i) => i === 2 ? v - .05 : v), hit.hipA.map(v => v * .8), hit.spine.map(v => v * .7), T([c[0], c[1] + (roof ? .10 : low ? .07 : .03), c[2] - (roof ? .02 : low ? .02 : .07)], th + 9, .38));
  const f = track([[0, ready], [.34, top, 'io'], [.44, { ...top, th: top.th + 5 }, 'out'], [CHOP.hit, hit, 'hard'], [CHOP.hit + .05, sunk, 'out'], [CHOP.hit + .17, sunk], [CHOP.hit + .30, pull], [CHOP.end, ready]]);
  return t => { const q = f(Math.min(t, CHOP.end)), o = open(q); o.tool = { c: q.tc, th: q.th, tilt: q.ti, lo: BUTT, hi: q.hi }; o.elbowL = [-1, -.42, .05]; o.elbowR = [1, t > .1 && t < CHOP.hit - .1 ? -.25 : -.95, -.1]; return o; };
}
/** Axe up across the chest, both hands on it, while the legs do what they were doing. */
export const port = (fp) => (t, dt, w) => ({ arms: 1, elbowL: [-1, -.45, 0], elbowR: fp ? [.55, -1, -.1] : [1, -.6, 0], tool: fp ? { c: [-.17, 1.17, .50], th: 50, tilt: 52, side: -6, lo: BUTT, hi: .44, inn: .2 } : { c: [-.20, .98, .40], th: 74, tilt: 46, side: 12, lo: BUTT, hi: .52, inn: .2 } });
/** One hand just under the head, blade down and away from the leg, the way an axe is carried. */
export const carried = (t, dt, w) => { const p = w.p, sp = Math.hypot(p.vx, p.vz), a = Math.sin(p.phase * 6.2832) * clamp(sp / 2) * .09; return { arms: 1, tool: { one: 1, c: [.48, .81 + Math.abs(a) * .12, .07 + a], d: [.04, -.10 + a, 1], b: [.18, -1, 0], lo: BUTT, hi: .66 } }; };

// ---------- crawling ----------
// A hand, knee or foot that is down moves back under the body exactly as fast as the body goes forward, so it does not slide.
// ph: place in the cycle, duty: share of it spent on the ground, front: where it comes down, S: meters in one cycle, up: how high it is carried.
const step = (ph, duty, front, S, up) => { ph -= Math.floor(ph); if (ph < duty) return [front - ph * S, 0]; const u = (ph - duty) / (1 - duty), e = u * u * (3 - 2 * u); return [front - duty * S + duty * S * e, Math.sin(u * Math.PI) * up]; };
export const PACE = { search: .62, belly: .34, squeeze: .2, climb: .5 };
/** Search crawl. One foot out flat in front feels the floor, the weight stays back on the other knee, the eyes stay up and the
 *  free hand is on the wall or sweeping. side 1: the wall is on the right. wall: world place for that hand, or null to sweep. */
export function search(o) {
  return (t, dt, w) => {
    const S = .62, ph = o.ph, e = o.side, [ff, fu] = step(ph, .60, .47, S, .07), [hf, hu] = step(ph + .48, .60, .40, S, .07), [kf, ku] = step(ph + .55, .52, -.02, S * .96, .015), go = Math.sin(ph * 6.2832), bob = Math.cos(ph * 12.566) * .008, mir = v => [v[0] * e, v[1], v[2]];
    const hip = mir([-.03, .455 + bob, -.10]), knee = kf; const legF = { p: mir([.15, .078 + fu, ff]), a: 8 * e, tip: -6 * fu / .07, knee: mir([.28, .5, 1]) }, legK = { p: mir([-.13, .155 + ku, knee - .42]), a: -4 * e, tip: 70, knee: mir([-.12, -.85, .6]) };
    const down = { at: mir([-.34, .045 + hu, hf + .02]), axis: [e, 0, .15], palm: [0, -1, .05], grip: 'flat', elbow: mir([-1, .25, -.35]) }; if (e > 0) down.axis = [1, 0, .15]; else down.axis = [-1, 0, .15];
    let free; const hi = o.tool ? null : o.wall; if (hi) free = { world: hi, axis: [0, 1, .25], palm: mir([1, 0, .12]), grip: 'flat', elbow: mir([.3, -1, -.1]) }; else { const sw = Math.sin(ph * 6.2832 + .6); free = { at: mir([.42 + sw * .10, .54 + Math.cos(ph * 6.2832) * .03, .56]), axis: [-e * .9, .25, 0], palm: [0, -.75, .65], grip: 'rest', elbow: mir([1, -.35, -.1]) }; free.axis = [-e, .15, .1]; }
    const q = { hip, hipA: [30, 7 * e, 3 * e], spine: [26, -8 * e + go * 2, -4 * e], look: o.look || [0, .78, 3], chin: 4 }; q['leg' + (e > 0 ? 'R' : 'L')] = legF; q['leg' + (e > 0 ? 'L' : 'R')] = legK; q['hand' + (e > 0 ? 'L' : 'R')] = down; q['hand' + (e > 0 ? 'R' : 'L')] = free; return q;
  };
}
/** On the belly: forearm and the other knee, turn about. roll: how far onto the left side, for getting an air bottle through a narrow gap. */
export function belly(o) {
  return (t, dt, w) => {
    const S = .56, ph = o.ph, r = o.roll || 0, k = clamp(r / 60), c = Math.sin(ph * 6.2832), [lf, lu] = step(ph, .62, .78, S, .045), [rf, ru] = step(ph + .5, .62, .78, S, .045), leg = (e, p) => { const u = p - Math.floor(p), d = u < .5 ? .5 - .5 * Math.cos(u * 6.2832) : .5 - .5 * Math.cos(u * 6.2832); return { p: [e * lerp(.17 + .17 * d, .12 + .05 * d, k), .15 + .01 * d, lerp(-.95, -.68, d)], a: e * lerp(20 + 45 * d, 8, k), tip: 88, roll: 0, toe: 20, knee: [e, -.12, .35] }; };
    const q = { hip: [c * .012, .185 + .03 * k, -.22], hipA: [79, c * 6, 0], twist: r, spine: [-7, c * 5, 0], look: [0, .34, 2.4], chin: 6 }; q.legL = leg(-1, ph + .5); q.legR = leg(1, ph);
    const fore = (e, f, u) => ({ at: [e * lerp(.25, .12, k), .05 + u, f + .07], axis: [-e * .35, 0, 1].map((v, i) => i === 2 ? .25 : i ? v : -e), palm: [0, -1, 0], grip: 'flat', elbow: [e, .15 + u * 2, -.05] }); q.handL = fore(-1, lf, lu); q.handR = fore(1, rf, ru);
    if (k > .01) { q.handR.at = mixin(q.handR.at, [.20, .15 + .02 * c, .92 + c * .05], k); q.handL.at = mixin(q.handL.at, [-.10, .05, .80 + c * .07], k); } return q;
  };
}
/** Up a ladder that leans away from you. y: how high the feet are, lean: meters forward for each meter up, gap: between rungs. */
export function climb(o) {
  return (t, dt, w) => {
    const gap = o.gap || .30, n = o.y / gap, f = n - Math.floor(n), odd = Math.floor(n) % 2, e = EASE.io(f), ln = o.lean || .28, at = (y, off = 0) => ln * (y - o.y) + off, base = .30, rung = (first, mine) => mine ? first + 2 * gap * e : first; // one side moves while the other carries
    const y0 = Math.floor(n) * gap - o.y, L = odd === 0, foot = (s, mv) => { const y = y0 + (mv ? -gap + 2 * gap * e : 0) + (mv ? 0 : 0), u = mv ? Math.sin(f * Math.PI) * .05 : 0; return { p: [s * .11, Math.max(y, -o.y) + .11, at(y + o.y, base) - .05 - u], a: s * 6, tip: 8, knee: [s * .5, .2, 1] }; }, hand = (s, mv) => { const y = y0 + 5 * gap - .06 + (mv ? -gap + 2 * gap * e : 0), u = mv ? Math.sin(f * Math.PI) * .07 : 0; return { at: [s * .13, y, at(y + o.y, base) - u], axis: [-s, 0, 0], palm: [0, -.1, 1], grip: 'bar', elbow: [s * .7, -.9, -.2] }; };
    void rung; const hip = [(L ? .035 : -.035) * Math.sin(f * Math.PI), .84 + gap * e + y0, base - .36 + ln * (.84 + gap * e + y0 + o.y) * .55]; return { hip, hipA: [12, 0, 0], spine: [2, 0, 0], look: [0, 1.9, 1.1], legL: foot(-1, L), legR: foot(1, !L), handL: hand(-1, !L), handR: hand(1, L) };
  };
}

/** Hands and knees, for a tunnel you can not stand in. low: 0 a roomy one, 1 elbows bent and chin down so the bottle clears the lid. */
export function four(o) {
  return () => {
    const S = .56, ph = o.ph, k = o.low ?? 0, c = Math.sin(ph * 6.2832), hh = lerp(.52, .40, k), arm = (e, p) => { const [f, u] = step(p, .6, .62, S, .06); return { at: [e * .27, .045 + u, f + .06], axis: [-e, 0, .15], palm: [0, -1, .05], grip: 'flat', elbow: [e, .05, -.35] }; }, leg = (e, p) => { const [f, u] = step(p, .6, -.02 - .05 * k, S, .025), z = f - .14; return { p: [e * .13, .155 + u, z - .41], a: e * 2, tip: 82, toe: 30, knee: [e * .12, -1, .55] }; };
    return { hip: [c * .014, hh, -.20], hipA: [lerp(78, 86, k), c * 4, 0], spine: [lerp(4, -2, k), -c * 3, 0], look: [0, lerp(.55, .36, k), 2.2], chin: 6, legL: leg(-1, ph + .55), legR: leg(1, ph + .05), handL: arm(-1, ph), handR: arm(1, ph + .5) };
  };
}

// ---------- lifting, knocking, and talking to cars ----------
/** Down on one knee beside somebody, arms under them, then up with the legs: back straight, load close, chin up. k: 0 down, 1 standing. at: how far out they lie, how high. */
export function lift(o) {
  return () => {
    const k = o.k ?? 0, u = EASE.io(clamp(k)), y = o.y ?? .2, z = o.z ?? .56, w = o.w ?? .30, L = lg(-.16, .075, lerp(.16, .05, u), -10), R = lg(.17, lerp(.15, .075, EASE.io(clamp(k * 1.6))), lerp(-.34, -.04, EASE.io(clamp(k * 1.6))), 10, lerp(58, 0, EASE.io(clamp(k * 1.6))), [.25, -.3 + u, 1]);
    if (o.went > .01) { const g = clamp(o.went * 8); for (const [l, p] of [[L, 0], [R, .5]]) { const [f, up] = step(o.went / .56 + p, .6, .20, .56, .06); l.p = [l.p[0], lerp(l.p[1], .075 + up, g), lerp(l.p[2], f, g)]; l.tip = lerp(l.tip, 0, g); } }
    const h = e => ({ at: [e * w, y, z], axis: [e * .15, .1, 1], palm: [0, 1, .1], grip: 'rest', elbow: [e, -.45, -.1] }); L.knee = [-.25, .2, 1];
    return { hip: [0, lerp(.42, .90, u), lerp(-.16, -.05, u)], hipA: [lerp(30, 4, u), 0, 0], spine: [lerp(14, -2, u), 0, 0], look: [0, lerp(.9, 1.5, u), 2], legL: L, legR: R, handL: h(-1), handR: h(1) };
  };
}
/** Two people carry a third between their arms, both on one side: down on a knee with the arms under, up with the legs while the
 *  load comes in against the chest, a few steps, then bending at hips and knees to set it down. o.h: how high the hands are, o.L and o.R:
 *  world places for the hands, under the body, o.went: meters walked with it. */
const BEND = track([[.05, { h: .43, f: -.14, a: 54, s: 28, k: 1 }], [.42, { h: .60, f: -.20, a: 40, s: 18, k: .35 }, 'lin'], [.66, { h: .74, f: -.17, a: 46, s: 20, k: 0 }, 'lin'], [1.04, { h: .895, f: .01, a: -3, s: -5, k: 0 }, 'lin']]);
export function cradle(o) {
  return () => {
    const b = BEND(o.h), k = b.k, L = lg(-.17, .075, .17, -12), R = lg(.18, lerp(.075, .15, k), lerp(-.06, -.34, k), 12, 58 * k, [.25, 1 - 1.3 * k, 1]); L.knee = [-.35, .2, 1];
    if (o.went > .01) { const g = clamp(o.went * 8) * (1 - k); for (const [l, p] of [[L, 0], [R, .5]]) { const [f, up] = step(o.went / .56 + p, .6, .20, .56, .06); l.p = [l.p[0], lerp(l.p[1], .075 + up, g), lerp(l.p[2], f, g)]; } }
    const hand = (e, w) => ({ world: w, axisW: o.ax.clone().multiplyScalar(-e), palm: [0, 1, -.35], grip: 'rest', elbow: [e * .55, -1, -.15], w: o.w ?? 1 });
    return { hip: [0, b.h, b.f], hipA: [b.a, 0, 0], spine: [b.s, 0, 0], look: o.look || [0, Math.max(.5, o.h + .35), 1.2], chin: 4, legL: L, legR: R, handL: hand(-1, o.L), handR: hand(1, o.R) };
  };
}
/** Somebody in those arms, face up. o.sag 1: hips low between the arms, shins hanging over the one under the knees, turned a little toward
 *  the two who carry (o.side). 0: lying on something flat. */
export function held(o) {
  return () => { const k = o.sag ?? 1, r = (o.side || 0) * 16 * k, leg = e => ({ p: [e * lerp(.11, .08, k), lerp(.07, -.22, k), lerp(.90, .70, k)], a: e * 10, tip: lerp(-76, -30, k), toe: 0, knee: [e * .12, 1, .15 + .2 * k] }), hand = e => ({ at: [e * .09, .255 + .06 * k, -.10 - e * .04], axis: [0, .1, -e], palm: [0, -1, 0], grip: 'rest', elbow: [e, -.15, -.1] });
    return { hip: [0, .055 - .03 * k, 0], hipA: [-88 + 15 * k, 0, 0], twist: r, spine: [3 * k, 0, 0], legL: leg(-1), legR: leg(1), handL: hand(-1), handR: hand(1) }; };
}
/** Standing off to the side of the door and reaching across to knock with the knuckles. at: world place of the knock. n: way out of the door. */
export function knock(o) {
  const beat = [.55, .83, 1.11]; return t => { let d = .09; for (const b of beat) { const u = Math.abs(t - b); if (u < .12) d = Math.min(d, u / .12 * .09); } const at = o.at.clone().addScaledVector(o.n, .045 + d); return t > 1.6 ? null : { arms: 1, spine: [3, 0, 0], handR: { world: at, axisW: new V3(0, -1, 0).addScaledVector(o.n, .1), palmW: o.n.clone().multiplyScalar(.15).add(new V3(0, -1, 0)).normalize(), grip: 'fist', elbow: [.6, -.8, 0], w: 1 } }; };
}
/** Traffic hands. go 0: arm straight out at the car, palm to the driver. go 1: point, then sweep the forearm over and past. */
export function direct(o) {
  return t => {
    const go = o.go, c = t * 1.15, u = .5 - .5 * Math.cos(c * 6.2832 * .5 % 6.2832), k = go ? u : 0, stop = { at: [.26, 1.42, .62], axis: [-1, .05, 0], palm: [0, 0, 1], grip: 'flat', elbow: [.7, -.7, 0] };
    const wave = { at: [lerp(.58, .30, k), lerp(1.16, 1.40, k), lerp(.46, .32, k)], axis: [lerp(-.2, -.7, k), lerp(.9, .2, k), lerp(.1, -.6, k)], palm: [-1, 0, .1], grip: 'flat', elbow: [1, -.45, .1] };
    return { arms: 1, spine: [0, go ? -4 : 3, 0], handR: go ? wave : stop };
  };
}

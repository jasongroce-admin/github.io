// How a person plays basketball. Works for every body in the game: firefighter, officer, EMT or anybody in town.
// The moves are recorded and hand-checked ones from Booca All Sports (booca.org, CC BY 4.0), turned to this game's skeleton.
// A move carries its own steps, turns and ball, so feet stay put and the ball stays in the hands.
import * as THREE from 'three';
import { H } from './human.js';
import { clamp, damp, lerp, wrapAngle } from './util.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, UP = new V3(0, 1, 0), TAU = Math.PI * 2;
export const BALL = .121, RIM = .23, HIGH = 3.05;
export const ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
let moves; // one download, the first time anybody is near a court
export const loadMoves = () => moves ||= fetch('people/hoops.json').then(r => { if (!r.ok) throw new Error('hoops ' + r.status); return r.json(); }).then(J => {
  const b = Uint8Array.from(atob(J.data), c => c.charCodeAt(0)).buffer, nb = H.mb.length; for (const [k, a] of Object.entries(J.clips)) H.clips[k] = { name: k, n: a.n, v: 0, loop: a.loop, T: a.n / J.fps, q: new Int16Array(b, a.o, a.n * nb * 4), r: new Int16Array(b, a.o + a.n * nb * 8, a.n * 3), x: a }; return true; }).catch(e => { moves = null; console.warn(e); return false; });
export const hasMoves = () => !!H.clips?.hpJump;

// tk: when the feet leave the floor. quick: how much faster the part before the jump runs.
export const MOVES = { jump: { k: 'hpJump' }, set: { k: 'hpSet', quick: 1.25 }, back: { k: 'hpBack', quick: 1.25 }, fade: { k: 'hpFade' }, hook: { k: 'hpHook', quick: 1.1 }, lay: { k: 'hpLay', tk: .8, in: 1 }, euro: { k: 'hpEuro', tk: .8, in: 1 }, drop: { k: 'hpDrop', tk: 1.13, in: 1, quick: 1.1 }, dunk: { k: 'hpDunk', tk: .5, in: 1 } };
const row = (a, f, n, loop) => { const N = a.length / n; let i, j, u; if (loop) { f = ((f % N) + N) % N; i = Math.floor(f) % N; j = (i + 1) % N; u = f - Math.floor(f); } else { f = clamp(f, 0, N - 1); i = Math.floor(f); j = Math.min(N - 1, i + 1); u = f - i; } return Array.from({ length: n }, (_, q) => a[i * n + q] * (1 - u) + a[j * n + q] * u); };
/** Where a move has the body and the ball at a moment: p and h are travel and turn, L and R the ball seen from each hand, B seen from the body, and how much each hand holds it. */
export function look(k, t, flip) {
  const c = H.clips[k], x = c.x, f = t * 30, e = flip ? -1 : 1, [h] = row(x.h, f, 1, c.loop), p = row(x.p, f, 2, c.loop), b = row(x.ball, f, 11, c.loop), v = i => new V3(b[i] * e, b[i + 1], b[i + 2]);
  return { h: h * e, x: p[0] * e, z: p[1], L: v(flip ? 3 : 0), R: v(flip ? 0 : 3), B: v(6), l: b[flip ? 10 : 9], r: b[flip ? 9 : 10] };
}
const mixed = (a, b, u) => ({ L: a.L.lerp(b.L, u), R: a.R.lerp(b.R, u), B: a.B.lerp(b.B, u), l: lerp(a.l, b.l, u), r: lerp(a.r, b.r, u) });
const m_flip = o => !!DUNKS[o.style]?.flip;
const CROSS = [.8, 1.27];
// How each dunk flies. big: meters above what the rim needs, slow: how long it hangs, turns: full spins, flip: full somersaults. two: both hands on the ball.
export const DUNKS = { one: { big: .45, slow: .84 }, two: { big: .5, slow: .84, two: 1 }, mill: { big: .6, slow: .76 }, spin: { big: .55, slow: .78, turns: 1 }, rev: { big: .4, slow: .84, back: 1 },
  flip: { big: 1.0, slow: .56, flip: 1, two: 1, sig: 1 }, twister: { big: .95, slow: .56, turns: 2, two: 1, sig: 1 }, clear: { big: 1.15, slow: .58, two: 1, behind: 1, sig: 1 }, glide: { big: .5, slow: .6, prone: 1, sig: 1 } };

const JOY = ['joyBow', 'joySky', 'joyArms', 'joySamba', 'joyRock', 'joyFist'];
export class Baller {
  constructor(court, m) { this.court = court; this.m = m; this.ball = null; this.left = false; this.beat = 0; this.mo = null; this.lift = 0; this.at = new V3(); this.turn = null; this.got = 0; this.go = 0; }
  get tall() { return this.m.S.tall || 1; }
  get speed() { return Math.hypot(this.m.vx, this.m.vz); }
  // ---------- getting and losing the ball ----------
  take(b) { const m = this.m; this.ball = b; b.by = this; b.live = false; b.R = b.R2 = null; b.rest = 0; this.was = { st: m.stowed }; m.stowed = true; this.beat = .45; this.from = b.p.clone(); this.got = 0; this.trick = null; this.mine ||= (g, fw, rt) => { this.hands(g, fw, rt); this.duck(g); }; m.prop = this.mine; }
  lose() { const b = this.ball; this.ball = null; return b; }
  done() { const m = this.m; if (m.prop === this.mine) m.prop = null; if (m.solo?.pure) m.solo = null; m.upper = null; if (this.was) m.stowed = this.was.st; this.was = null; this.mo = null; this.lift = 0; this.turn = null; this.trick = null; }
  // ---------- dribbling ----------
  cross() { if (this.mo || !this.ball || this.trick) return false; this.trick = { k: 'hpCross', t: CROSS[0], end: CROSS[1], swap: 1, legs: 1 }; const m = this.m, e = this.left ? 1 : -1, c = Math.cos(m.yaw), s = Math.sin(m.yaw); if (this.speed > 1) { m.vx += c * e * 1.3; m.vz -= s * e * 1.3; } return true; }
  eight() { if (this.mo || !this.ball || this.trick || this.speed > .8) return false; this.trick = { k: 'hpEight', t: 0, end: H.clips.hpEight.T * 2 - .05, legs: 1, hold: 1 }; return true; }
  dribble(dt) {
    const m = this.m, sp = this.speed, go = this.go = damp(this.go, clamp((sp - .25) / 1.7), 8, dt); this.lift = 0; this.got = Math.min(1, this.got + dt / .32); const T = this.trick, b0 = this.beat;
    if (T) { T.t += dt; if (T.hold && sp > .8) T.end = Math.min(T.end, T.t); if (T.t >= T.end) { if (T.swap) { this.left = !this.left; this.beat = .02; } else { this.beat = 0; this.from = this.at.clone(); this.got = .35; } this.trick = null; } }
    else { this.beat += dt * lerp(1.9, 1.42, go); if (b0 < .42 && this.beat >= .42) this.court.thump(this); this.beat %= 1; }
    const t = this.trick, legs = 1 - go; m.upper = t ? [{ k: t.k, t: t.t, w: 1, legs, flip: this.left }] : [{ k: 'hpDrib', t: this.beat * .5, w: 1, legs, flip: this.left }, { k: 'hpRun', t: ((this.beat + .055) % 1) * .733, w: go, legs: 0, flip: this.left }];
  }
  // ---------- a move that takes over the whole body ----------
  // R: the rim. o.near: how close to start a layup or dunk from, so the steps come out right.
  start(name, R, o = {}) {
    const M = MOVES[name], c = H.clips[M.k], x = c.x, m = this.m, T = this.tall, flip = this.left, e = flip ? -1 : 1, rx = x.rim ? x.rim[0] * e : 0, rz = x.rim ? x.rim[1] : 4, d = Math.hypot(R.x - m.x, R.z - m.z); let t0 = 0;
    const left = t => { const q = look(M.k, t, flip); return [rx - q.x, rz - q.z]; }; if (M.in) { let best = 9; for (let t = 0; t <= M.tk - .18; t += .033) { const q = Math.abs(Math.hypot(...left(t)) * T - d); if (q < best - .02) { best = q; t0 = t; } } }
    const q0 = look(M.k, t0, flip), [lx, lz] = left(t0), way = Math.atan2(R.x - m.x, R.z - m.z), th = way - Math.atan2(lx, lz), mo = this.mo = { name, k: M.k, M, c, x, R, flip, t: t0, t0, th, hit: x.hit, lx: q0.x, lz: q0.z, lw: 0, d, yaw0: m.yaw, v: [m.vx, m.vz], rate: 1, style: o.style, in: M.in, end: c.T - .04, on: 0 };
    mo.D = M.in ? [R.x - m.x - (lx * Math.cos(th) + lz * Math.sin(th)) * T, R.z - m.z - (-lx * Math.sin(th) + lz * Math.cos(th)) * T] : [0, 0]; if (M.in) mo.v = [0, 0]; this.trick = null; m.upper = null; m.tumble = 0; m.solo = { k: M.k, t: t0, flip, pure: 1 }; this.handed = { at: this.at.clone(), t: 0 };
    if (name === 'dunk') { const g = m.rig; g.begin(); g.add(M.k, mo.hit, 1, flip); g.end(); g.solve(0, 0, 0, 0); mo.up = Math.max(.1, HIGH + .10 - g.p(flip ? 'handL' : 'handR').y); } return mo;
  }
  get land() { const o = this.mo; return o ? (o.x.air?.[1] ?? o.hit + .3) : 0; }
  // Moves the body along. Answers 'hit' in the frame the ball leaves the hand, and 'end' when the move is over.
  step(dt, hold) {
    const o = this.mo, m = this.m, T = this.tall; let say = null, r = o.M.quick && o.t < (o.M.tk || o.x.air?.[0] || o.hit) - .1 ? o.M.quick : 1; o.on += dt;
    if (o.name === 'dunk' && o.shot) { o.hang = (o.hang || 0) + dt; const stay = DUNKS[o.style].back ? .1 : hold ? 1.2 : .4; if (!o.fell && o.hang < stay) r = .05; else { o.fell = 1; r = .62; } } else if (o.name === 'dunk' && o.t > o.M.tk) r = DUNKS[o.style || 'one'].slow;
    if (o.wait && o.t + dt * r > o.hit - .03) { r = Math.min(r, .22); } // the ball is held too long: the arm waits, the body already comes down
    o.t += dt * r; const t = o.t, q = look(o.k, t, o.flip), dx = (q.x - o.lx) * T, dz = (q.z - o.lz) * T, c = Math.cos(o.th), s = Math.sin(o.th), w = o.name === 'dunk' ? ease(Math.max(o.t0, o.M.tk - .12), o.hit - .04, t) : ease(o.t0, o.hit, t), dw = w - o.lw; o.lx = q.x; o.lz = q.z; o.lw = w; const k = Math.exp(-o.on * 5.5), ex = m.x, ez = m.z; m.x += dx * c + dz * s + o.D[0] * dw + o.v[0] * k * dt; m.z += -dx * s + dz * c + o.D[1] * dw + o.v[1] * k * dt; if (dt) o.out = [(m.x - ex) / dt, (m.z - ez) / dt];
    if (o.pull && !o.shot) { const e = 1 - Math.exp(-dt * 22); m.x -= o.pull.x * e; m.z -= o.pull.z * e; o.up -= clamp(o.pull.y, -.3, .3) * e; } let spin = 0; const D = DUNKS[o.style]; if (D?.turns) spin = TAU * D.turns * ease(o.M.tk - .12, o.hit - .1, t) * (o.flip ? -1 : 1); m.tumble = D?.flip ? TAU * D.flip * ease(o.M.tk + .04, o.hit - .1, t) : D?.prone ? .95 * ease(o.M.tk, o.M.tk + .3, t) * (1 - ease(o.hit - .22, o.hit, t)) : 0; if (m.tumble && D.flip) m.tuck = Math.sin(clamp((t - o.M.tk) / (o.hit - .06 - o.M.tk)) * Math.PI); else m.tuck = 0; if (D?.back) spin = Math.PI * ease(o.M.tk - .1, o.hit - .22, t) * (o.flip ? -1 : 1); if (D?.two && o.square) spin += o.sq = o.square * ease(o.hit - .36, o.hit - .14, t); const a = o.th + q.h + spin, off = o.off ??= wrapAngle(o.yaw0 - o.th - look(o.k, o.t0, o.flip).h); this.turn = a + off * (1 - ease(0, .2 + Math.max(0, Math.abs(off) - 1) * .1, o.on)); this.lift = 0;
    if (o.name === 'dunk') { const u = clamp((t - o.M.tk) / (o.hit - o.M.tk)), u2 = clamp((t - o.M.tk) / (o.hit - .09 - o.M.tk)), f = clamp((t - o.hit - .01) / (this.land - o.hit - .01)), up = o.up + (D.back ? .06 : 0); this.lift = t < o.hit ? up * (1 - (1 - u) ** 2) + D.big * 4 * u2 ** 1.25 * (1 - u2 ** 1.25) : up * (1 - f * f); if (o.shot && o.low !== undefined) { if (!o.fell) { o.sag = damp(o.sag ?? up, o.low, 7, dt); this.lift = o.sag; } else this.lift = (o.sag ?? up) * (1 - f * f); } }
    m.solo.t = t; m.vx = m.vz = 0; if (!o.shot && t >= o.hit && !o.wait) { o.shot = 1; say = 'hit'; } if (t >= o.end) say = 'end'; return say;
  }
  // A little dance for the town. Any step you take ends it.
  cheer(k) { const c = H.clips[k ||= JOY[Math.floor(Math.random() * JOY.length)]], m = this.m; if (!c || this.ball || this.mo || m.solo) return false; this.joy = { t: 0, end: c.loop ? c.T * 2 : c.T - .05 }; m.vx = m.vz = 0; m.solo = this.joy.s = { k, t: 0, pure: 1 }; return true; }
  party(dt, out) { const j = this.joy; if (!j) return false; if (out || this.ball || this.m.solo !== j.s || (j.t += dt) > j.end) { if (this.m.solo === j.s) this.m.solo = null; this.joy = null; return false; } j.s.t = j.t; const c = H.clips[j.s.k], m = this.m, P = c.x?.p; if (P) { const f = Math.min(c.n - 1.01, j.t % c.T * (c.fps || H.fps)), i = f | 0, u = f - i, x = lerp(P[i * 2], P[i * 2 + 2], u) * this.tall, z = lerp(P[i * 2 + 1], P[i * 2 + 3], u) * this.tall, a = m.yaw; if (j.x !== undefined && f >= j.f) { const dx = x - j.x, dz = z - j.z; m.x += dx * Math.cos(a) + dz * Math.sin(a); m.z += dz * Math.cos(a) - dx * Math.sin(a); } j.x = x; j.z = z; j.f = f; } return true; }
  stop() { const o = this.mo, m = this.m; if (o?.out) { const l = Math.hypot(...o.out), k = l > 3 ? 3 / l : 1; m.vx = o.out[0] * k; m.vz = o.out[1] * k; } this.mo = null; this.lift = 0; m.tumble = m.tuck = 0; if (m.solo?.pure) m.solo = null; }
  // ---------- hands and ball, once the body is posed ----------
  hands(g, fw, rt) {
    const m = this.m, T = this.tall, o = this.mo, yq = new Q4().setFromAxisAngle(UP, m.yaw), body = v => new V3(v.x * T, v.y * T, v.z * T).applyQuaternion(yq).add(new V3(m.x, 0, m.z)), good = this.left ? 'L' : 'R', other = this.left ? 'R' : 'L';
    if (!this.ball) { if (o?.name === 'dunk' && o.shot && !o.fell) this.hang(g, fw, rt, o); return; }
    let q, p; if (o) { q = look(o.k, o.t, o.flip); p = new V3().addScaledVector(q.L.clone().applyQuaternion(g.w('handL')).add(g.p('handL')), q.l).addScaledVector(q.R.clone().applyQuaternion(g.w('handR')).add(g.p('handR')), q.r).addScaledVector(body(q.B), Math.max(0, 1 - q.l - q.r)); if (o.name === 'dunk') p = this.jam(g, fw, rt, o, q, p); }
    else { const t = this.trick, L = this.left; if (t) q = look(t.k, t.t, L); else { q = mixed(look('hpDrib', this.beat * .5, L), look('hpRun', (this.beat + .055) % 1 * .733, L), this.go); const out = Math.sin(clamp(this.beat / .84) * Math.PI) ** 2; q.out = out * clamp((this.speed - 1) / 4); q.B.z += out * clamp((this.speed - 1) / 4) * .42; q.B.x *= 1 + out * .08; }
      if (this.m.ff || m.look.wear === 'turnout') q.B.x += (L ? .05 : -.05) * (1 - q[L ? 'r' : 'l']); p = body(q.B); p.y = Math.max(p.y, BALL); if (this.got < 1) { const u = this.got, e = u * u * (3 - 2 * u), a = this.from.clone(); a.y += Math.sin(u * Math.PI) * .25; p.lerpVectors(a, p, e); } }
    if (this.handed) { const h = this.handed; h.t += this.court.dt || .016; const u = ease(0, .2, h.t); if (u >= 1) this.handed = null; else p.lerpVectors(h.at, p, u); }
    this.clear(g, p, BALL + .006); let first = true; for (const s of [good, other]) { const w0 = s === 'L' ? q.l : q.r, w = clamp(w0 * 1.3) * (o || this.got > .6 ? 1 : this.got) * (o || this.trick ? 1 : 1 - clamp(q.out || 0) * .9); g.grips[s] = w > .5 ? 'box' : 'rest'; if (w < .03) continue; const miss = this.hold(g, s, p, w); if (!miss) continue;
      if (first && w > .95) { const slam = o?.name === 'dunk' && o.t > o.hit - .15; if (slam) { const a = o.pull ||= new V3(); a.copy(miss); } else p.add(miss); } if (w > .95) first = false; } // arms are only so long: the ball comes along with the hand, and for a slam the body flies closer
    this.at.copy(p);
  }
  // Keeps a point out of the chest, the belly and the head, whatever this person is wearing.
  clear(g, p, r) {
    const T = this.tall, L = this.m.look, coat = (L.wear === 'turnout' ? .034 : .014) + (L.shape?.heavy || 0) * .05, c = g.p('spine2'), q = g.w('spine2'), iq = q.clone().invert(), a = .160 * T + coat + r, b = .118 * T + coat + r, loc = v => v.clone().sub(c).applyQuaternion(iq), y0 = loc(g.p('hips')).y - .04, y1 = loc(g.p('neck')).y - .04, hd = g.p('head').clone().add(new V3(0, .07, .02).multiplyScalar(T).applyQuaternion(g.w('head'))), hr = .108 * T + (this.m.ff || L.helmet && L.wear === 'turnout' ? .03 : L.hat ? .012 : 0) + r;
    for (let n = 0; n < 2; n++) { const d = loc(p); if (d.y > y0 - r * .6 && d.y < y1 + r * .6) { const z = d.z - .01, e = Math.hypot(d.x / a, z / b), cap = Math.sqrt(clamp(1 - Math.max(0, d.y - y1, y0 - d.y) ** 2 / (r * r * .36 + 1e-6))); if (e < cap) { if (e < .05) d.z = .01 + b * cap; else { d.x *= cap / e; d.z = .01 + z * cap / e; } p.copy(d.applyQuaternion(q).add(c)); } } const h = p.clone().sub(hd), l = h.length(); if (l < hr) { if (l < .01) h.set(0, 0, 1).applyQuaternion(q); p.copy(hd).addScaledVector(h.normalize(), hr); } } return p;
  }
  // A palm on the ball: where the recording had it, turned to the ball and touching its skin. Answers how far the arm was too short.
  hold(g, s, p, w) {
    const R = g.rest[s], rot = g.w('hand' + s).clone(), wr = g.p('hand' + s), n = wr.clone().add(R.grip.clone().applyQuaternion(rot)).sub(p); if (n.length() < .03) n.copy(R.palm).applyQuaternion(rot).negate(); n.normalize(); const turn = new Q4().setFromUnitVectors(R.palm.clone().applyQuaternion(rot), n.clone().negate()), q = new Q4().slerp(turn, .75 * w).multiply(rot);
    const to = p.clone().addScaledVector(n, BALL).sub(R.grip.clone().applyQuaternion(q)); this.clear(g, to, .03); this.reach(g, s, to, w, q); return w > .95 ? g.p('hand' + s).clone().sub(to) : new V3(); }
  // The wrist goes to a place and the hand keeps the way it was turned.
  // The head tips out of the way of an arm that comes past it.
  duck(g) {
    const T = this.tall, L = this.m.look, N = g.p('neck').clone(), c = g.p('head').clone().add(new V3(0, .07, .02).multiplyScalar(T).applyQuaternion(g.w('head'))), r = .105 * T + (this.m.ff || L.helmet && L.wear === 'turnout' ? .03 : .01) + .045, h = c.clone(), a = new V3();
    if (g.grips.L !== 'rest' && g.grips.R !== 'rest') { const up = g.p('handL').clone().add(g.p('handR')).multiplyScalar(.5).sub(N).normalize(), side = g.p('uarmL').clone().sub(g.p('uarmR')).normalize(), back = side.cross(up).normalize(); if (back.dot(a.copy(c).sub(N)) < (back.dot(a.set(0, 0, 1).applyQuaternion(g.w('spine2'))) > 0 ? -.02 : .02)) back.negate(); const in2 = Math.min(1, Math.max(0, up.dot(a.copy(c).sub(N).normalize()) * 2 - .8)), d = a.copy(c).sub(N).dot(back); h.addScaledVector(back, Math.max(0, .115 * T - d) * in2).sub(N).setLength(c.distanceTo(N)).add(N); } // both arms up: the head goes to the side of them where it already is
    for (let n = 0; n < 5; n++) { let hit = false; for (const s of 'LR') { const P = [g.p('farm' + s), g.p('hand' + s), g.p('hand' + s).clone().add(g.rest[s].fwd.clone().multiplyScalar(.1).applyQuaternion(g.w('hand' + s)))]; for (let i = 0; i < 2; i++) { const d = P[i + 1].clone().sub(P[i]), u = clamp(a.copy(h).sub(P[i]).dot(d) / (d.lengthSq() || 1)); a.copy(P[i]).addScaledVector(d, u).sub(h).negate(); const l = a.length(); if (l < r && l > 1e-4) { h.addScaledVector(a, (r - l) / l); hit = true; } } } if (!hit) break; h.sub(N).setLength(c.distanceTo(N)).add(N); }
    const nod = this.nod ||= new V3(), x = c.clone().sub(N).normalize().cross(h.sub(N).normalize()), k = x.length(), t = k > 1e-4 ? x.multiplyScalar(Math.min(.6, Math.asin(Math.min(1, k))) / k) : x.set(0, 0, 0); nod.lerp(t, 1 - Math.exp(-(this.court.dt || .016) * 30)); const w = nod.length(); if (w > .004) g.turn('neck', nod.clone().divideScalar(w), w);
  }
  reach(g, s, to, w = 1, rot) {
    const r = (rot || g.w('hand' + s)).clone(), R = g.rest[s], el = g.p('farm' + s).clone().sub(g.p('uarm' + s)).addScaledVector(UP, -.05); g.limb('uarm' + s, 'farm' + s, 'hand' + s, R.ua, R.fa, to, el, w);
    if (w > .5) { const out = new V3(s === 'L' ? 1 : -1, 0, .35).applyQuaternion(g.w('spine2')).normalize(), L = el.length(); for (let n = 1; n < 7; n++) { const e = g.p('farm' + s).clone(), h = g.p('hand' + s).clone(); let bad = 0; for (const u of [.35, .7, 1]) { const a = e.clone().lerp(h, u); bad = Math.max(bad, this.clear(g, a.clone(), .034).distanceTo(a)); } if (bad < .006) break; el.normalize().lerp(out, .45).multiplyScalar(L); g.limb('uarm' + s, 'farm' + s, 'hand' + s, R.ua, R.fa, to, el, w); } } // the elbow swings wide before an arm may cut through the head or the chest
    g.hand(s, r, 1);
  }
  // Dunks: the recorded run, jump and slam, with the ball's own way to the rim on top.
  jam(g, fw, rt, o, q, p) {
    const t = o.t, T = this.tall, e = o.flip ? -1 : 1, tk = o.M.tk, good = o.flip ? 'L' : 'R', bad = o.flip ? 'R' : 'L', R = o.R, y = this.lift + (this.m.up || 0);
    if (o.style === 'mill') { const u = ease(tk - .08, o.hit - .22, t), w = ease(tk - .14, tk + .02, t) * (1 - ease(o.hit - .26, o.hit - .1, t)); if (w > 0) { const a = -.35 - u * 4.6, S = g.p('uarm' + good).clone(), r = .6 * T; const c = S.addScaledVector(fw, Math.cos(a) * r * .92 + .06).addScaledVector(UP, Math.sin(a) * r).addScaledVector(rt, e * .16); p.lerp(c, w); q.l = o.flip ? lerp(q.l, 1, w) : q.l * (1 - w); q.r = o.flip ? q.r * (1 - w) : lerp(q.r, 1, w); } }
    if (DUNKS[o.style]?.two) { const w = ease(tk - .1, tk + .1, t), H2 = g.p('head'); p.lerp(new V3(H2.x, p.y, H2.z).addScaledVector(fw, p.clone().sub(H2).dot(fw)), w * .6); const G = q[good], m = new V3(-G.x, G.y, G.z); q[bad].lerp(m, w); const b = bad === 'L' ? 'l' : 'r'; q[b] = Math.max(q[b], w); const a = good === 'L' ? 'l' : 'r'; q[a] = Math.max(q[a], w); }
    if (DUNKS[o.style] && !DUNKS[o.style].two && o.style !== 'mill') { const b = bad === 'L' ? 'l' : 'r', a = good === 'L' ? 'l' : 'r', w = ease(tk, tk + .25, t); q[b] *= 1 - w; q[a] = Math.max(q[a], w); }
    const D = DUNKS[o.style] || {}, H1 = g.p('head'), mid = ease(tk + .05, tk + .2, t) * (1 - ease(o.hit - .24, o.hit - .08, t)), up1 = H1.clone().sub(g.p('chest')).normalize(), f1 = new V3().crossVectors(rt, up1).multiplyScalar(-1); if (f1.dot(fw) < 0 && !m_flip(o)) f1.negate(); // the body's own up and front, also upside down
    if (mid > 0) { if (D.behind) p.lerp(H1.clone().addScaledVector(up1, .27 * T).addScaledVector(f1, -.25 * T), mid); else if (D.flip) p.lerp(g.p('chest').clone().addScaledVector(f1, .36 * T).addScaledVector(up1, -.02), mid); else if (D.turns === 2) p.lerp(H1.clone().addScaledVector(up1, .36 * T).addScaledVector(f1, .1), mid); else if (D.prone) p.lerp(H1.clone().addScaledVector(up1, .42 * T).addScaledVector(f1, .2).addScaledVector(rt, e * .12), mid); }
    if (D.two && t > o.hit - .36) this.square(g, o);
    const u = ease(o.hit - .15, o.hit - .015, t); if (u) p.lerp(new V3(R.x, HIGH + .13 - y, R.z), u); return p;
  }
  // Two hands on the ball: the chest turns square to the rim, so no arm has to cross the face.
  square(g, o) { const R = o.R, c = new V3(0, 0, 1).applyQuaternion(g.w('spine2')), C = g.p('chest'), raw = clamp((o.sq || 0) + wrapAngle(Math.atan2(R.x - C.x, R.z - C.z) - Math.atan2(c.x, c.z)), -1.3, 1.3); o.square = o.square === undefined ? raw : lerp(o.square, raw, .35); }
  hang(g, fw, rt, o) { if (DUNKS[o.style]?.two) this.square(g, o); const R = o.R, reach = g.rest.R.ua.length() + g.rest.R.fa.length() + .07; const m = this.m, a = Math.atan2(m.x - R.x, m.z - R.z), L = DUNKS[o.style].two ? ['L', 'R'] : [o.flip ? 'L' : 'R']; const at = s => a + (L.length > 1 ? (s === 'L' ? -1 : 1) * .85 : 0); o.low = Math.max(0, ...L.map(s => { const u = g.p('uarm' + s), k = at(s); return HIGH - u.y - Math.sqrt(Math.max(.04, (reach * .965) ** 2 - Math.min(.2, (u.x - R.x - Math.sin(k) * RIM) ** 2 + (u.z - R.z - Math.cos(k) * RIM) ** 2))); })); const y = this.lift + (m.up || 0); for (const s of L) { const k = L.length > 1 ? (s === 'L' ? -1 : 1) * .85 : 0; g.grips[s] = 'bar'; const x = R.x + Math.sin(a + k) * RIM, z = R.z + Math.cos(a + k) * RIM; const ax = new V3(Math.cos(a + k), 0, -Math.sin(a + k)).multiplyScalar(fw.x * Math.cos(a) * 0 + (rt.x * Math.cos(a + k) - rt.z * Math.sin(a + k) > 0 ? -1 : 1) * (s === 'R' ? 1 : -1)); g.grab(s, new V3(x, HIGH - y, z), ax, new V3(-Math.sin(a + k) * .35, -1, -Math.cos(a + k) * .35).normalize(), 1); } }
}

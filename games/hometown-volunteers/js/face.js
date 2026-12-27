// A face that moves: eyes that turn, blink and follow a pen, a jaw that opens while talking, brows that frown.
// Only people seen close up get one. The shapes are worked out from the head itself, so any made-up person can have it.
import * as THREE from 'three';
import { clamp, damp, smooth } from './util.js';
import { H } from './human.js';

const V3 = THREE.Vector3, JAW = 0, LIDS = 1, FROWN = 2, SMILE = 3;

// Where the features sit on this head.
function marks(S, eyeGeo) {
  const P = eyeGeo.attributes.position, c = { L: new V3(), R: new V3() }, lo = { L: new V3(9, 9, 9), R: new V3(9, 9, 9) }, hi = { L: new V3(-9, -9, -9), R: new V3(-9, -9, -9) }, v = new V3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const s = v.x > 0 ? 'L' : 'R'; lo[s].min(v); hi[s].max(v); }
  for (const s of 'LR') c[s].addVectors(lo[s], hi[s]).multiplyScalar(.5);
  let y = 0, n = 0, wide = 0, z = 0; H.first.forEach((q, i) => { if (H.A.lips[q] > 150) { y += S.P[i * 3 + 1]; z = Math.max(z, S.P[i * 3 + 2]); wide = Math.max(wide, Math.abs(S.P[i * 3])); n++; } });
  return { eye: c, r: (hi.L.x - lo.L.x) / 2, lip: y / (n || 1), lipZ: z, wide, k: S.tall };
}
const bell = (d, w) => Math.exp(-((d / w) ** 2));
const SHAPES = [
  // the lower lip and chin swing down and a little back
  (p, m, o) => { const y = (p.y - m.lip) / m.k, z = (p.z - m.lipZ) / m.k, x = Math.abs(p.x) / m.k; if (y > .0004 || z < -.085) return; const w = smooth(.0004, -.004, y) * smooth(-.085, -.03, z) * (1 - smooth(.028, .062, x)) * (1 - smooth(-.055, -.095, y)); o.y = -.0125 * w * m.k; o.z = -.0045 * w * m.k; },
  // the upper lid rolls down over the eye, the lower one comes up a touch
  (p, m, o) => { const c = p.x > 0 ? m.eye.L : m.eye.R, x = p.x - c.x, y = p.y - c.y, z = p.z - c.z; if (z < 0 || Math.hypot(x, y) > m.r * 1.4) return; const a = Math.atan2(y, z), side = 1 - smooth(m.r * .75, m.r * 1.15, Math.abs(x)), up = a > -.02 ? smooth(.82, .25, a) * .6 : -smooth(-.95, -.35, a) * .13 * smooth(0, -.12, a), t = up * side, cs = Math.cos(t), sn = Math.sin(t); const y2 = y * cs - z * sn, z2 = z * cs + y * sn, l = Math.hypot(x, y2, z2), g = l < m.r * 1.045 ? m.r * 1.045 / l : 1; o.x = x * (g - 1) * side; o.y = y2 * g - y; o.z = z2 * g - z; if (Math.abs(t) < .002) o.set(0, 0, 0); },
  // inner brows down and together, mouth corners down
  (p, m, o) => { const x = Math.abs(p.x) / m.k, s = Math.sign(p.x), y = (p.y - m.eye.L.y) / m.k, b = bell(x - .017, .016) * bell(y - .021, .013), c = bell(x - m.wide / m.k, .012) * bell((p.y - m.lip) / m.k, .013); if (p.z < m.eye.L.z - .01) return; o.x = -s * .0035 * b * m.k; o.y = (-.0062 * b + .0022 * bell(x - .05, .014) * bell(y - .024, .012) - .0045 * c) * m.k; o.z = .0016 * b * m.k; },
  (p, m, o) => { const X = Math.abs(p.x) / m.k, s = Math.sign(p.x), y = (p.y - m.lip) / m.k, w = m.wide / m.k; if (p.z < m.lipZ - .06) return; const a = bell(X - w, .013) * bell(y, .013), ck = bell(X - w - .016, .016) * bell(y - .027, .016); o.x = s * a * .0045 * m.k; o.y = (a * .0052 + ck * .0045) * m.k; o.z = (ck * .0045 - a * .003) * m.k; }
];
function morphs(g, m, use) {
  if (g.morphAttributes.position) return; const P = g.attributes.position, v = new V3(), o = new V3(); g.morphTargetsRelative = true;
  g.morphAttributes.position = SHAPES.map((f, j) => { const A = new Float32Array(P.count * 3); if (use.includes(j)) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); o.set(0, 0, 0); f(v, m, o); o.toArray(A, i * 3); } return new THREE.BufferAttribute(A, 3); });
}

export class Face {
  constructor(p) {
    this.p = p; const T = p.part, m = this.m = marks(p.S, T.eyes.geometry); this.t = Math.random() * 5; this.look = { x: 0, y: 0 }; this.now = { x: 0, y: 0 }; this.mood = { frown: 0, smile: 0, lids: 0 }; this.v = [0, 0, 0, 0]; this.say = 0; this.next = 2;
    const g = this.g = T.eyes.geometry.clone(); this.P = g.attributes.position.array.slice(); this.N = g.attributes.normal.array.slice(); T.eyes.geometry = g; this.base = T.eyes.material; this.mat = T.eyes.material = this.base.clone(); this.tint = this.mat.color.clone();
    this.shown = []; for (const [k, use] of [['face', [0, 1, 2, 3]], ['lash', [1]], ['brow', [2]], ['beard', [0]]]) { const q = T[k]; if (!q) continue; morphs(q.geometry, m, use); q.updateMorphTargets(); this.shown.push(q); }
  }
  // 0 white and clear, 1 bloodshot
  red(k) { this.mat.color.copy(this.tint); this.mat.color.g *= 1 - .36 * k; this.mat.color.b *= 1 - .42 * k; return this; }
  talk(text) { this.say = Math.min(6, .6 + (text || '').replace(/\([^)]*\)/g, '').length * .048); }
  // Eyes in radians: x toward the person's left, y up.
  turnEyes(ax, ay) {
    const a = this.g.attributes.position.array, n = this.g.attributes.normal.array, P = this.P, N = this.N, cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
    const spin = (I, O, i, c) => { const x = I[i] - (c?.x || 0), y = I[i + 1] - (c?.y || 0), z = I[i + 2] - (c?.z || 0), y1 = y * cy + z * sy, z1 = z * cy - y * sy; O[i] = x * cx + z1 * sx + (c?.x || 0); O[i + 1] = y1 + (c?.y || 0); O[i + 2] = z1 * cx - x * sx + (c?.z || 0); };
    for (let i = 0; i < P.length; i += 3) { spin(P, a, i, P[i] > 0 ? this.m.eye.L : this.m.eye.R); spin(N, n, i); } this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
  update(dt) {
    this.t += dt; const v = this.v, M = this.mood; this.say = Math.max(0, this.say - dt); const s = this.say > 0 ? clamp(.42 + .5 * Math.sin(this.t * 17) * Math.sin(this.t * 7.3 + 1) + .28 * Math.sin(this.t * 11.1)) : 0; v[JAW] = damp(v[JAW], s * .8, 20, dt);
    if (this.t > this.next) { this.next = this.t + 2 + Math.random() * 3.5; this.shut = .15; } this.shut = Math.max(0, (this.shut || 0) - dt); if (this.stare) this.shut = 0; const lid = this.shut > 0 ? 1 : M.lids; v[LIDS] = damp(v[LIDS], lid, this.shut > 0 ? 45 : 22, dt); v[FROWN] = damp(v[FROWN], M.frown, 5, dt); v[SMILE] = damp(v[SMILE], M.smile * (1 - v[FROWN]), 5, dt);
    for (const q of this.shown) for (let i = 0; i < 4; i++) q.morphTargetInfluences[i] = v[i];
    if (this.exact) { this.now.x = this.look.x; this.now.y = this.look.y; } else { this.now.x = damp(this.now.x, this.look.x, 16, dt); this.now.y = damp(this.now.y, this.look.y, 16, dt); } if (Math.abs(this.now.x - (this.sx ?? 9)) + Math.abs(this.now.y - (this.sy ?? 9)) > .002) { this.turnEyes(this.sx = this.now.x, this.sy = this.now.y); }
  }
  dispose() { this.g.dispose(); this.mat.dispose(); }
}

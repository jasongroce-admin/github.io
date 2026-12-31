// Joggers: neighbors out for a run round the block, dressed for it. They use the same recorded jog everyone else does.
// The ponytail and the loose hem of the shirt ride on springs, so they lag behind each step and swing back.
import * as THREE from 'three';
import { H } from './human.js';
import { hang } from './wardrobe.js';
import { Springs } from './softbody.js';
import { bend, swaying } from './sway.js';
import { clamp, smooth } from './util.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, a = new V3(), q = new Q4(), HEAD = 'attribute float aSoft;uniform vec3 uTug;\n';
// Copies one garment or head of hair with a note for every corner: 0 is held fast, 1 swings freely.
function loose(mesh, key, how) {
  const g0 = mesh.geometry, g = new THREE.BufferGeometry(), P = g0.attributes.position, A = new Float32Array(P.count); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index); for (const u of g0.groups) g.addGroup(u.start, u.count, u.materialIndex); let top = 0;
  for (let i = 0; i < P.count; i++) top = Math.max(top, A[i] = how(P.getX(i), P.getY(i), P.getZ(i), i)); if (top < .05) return null; g.setAttribute('aSoft', new THREE.BufferAttribute(A, 1)); mesh.geometry = g; const m = mesh.material.clone(), tug = { value: new V3() }; m.onBeforeCompile = mesh.material.onBeforeCompile; const k0 = mesh.material.customProgramCacheKey(); m.customProgramCacheKey = () => k0;
  m.userData = { ...m.userData, soft: { uTug: tug }, softHead: HEAD }; mesh.material = bend(m, key, 'transformed+=uTug*aSoft;'); return tug.value;
}
/** Gives one person a ponytail and a shirt hem that move. */
export function soften(p) {
  if (p.runner) return; // hair, hem and all: a runner brings its own
  const T = p.part, J = p.S.J, k = p.S.tall || 1, hd = J[H.id.head], hip = J[H.id.hips].y, L = p.soft = [];
  const add = (bone, tug, o) => { if (tug) L.push({ bone, tug, s: new Springs(o), at: null, v: new V3(), n: 0, gain: o.gain }); };
  if (T.hair && p.look.hairStyle === 'bun') { const back = hd.z - .055 * k, from = hd.y + .07 * k; add('head', loose(T.hair, 'jhair', (x, y, z) => z > back ? 0 : smooth(0, .24 * k, Math.hypot(from - y, back - z) - .03)), { gain: 1.5, hz: 2.1, zeta: .13, limit: .11, step: 1 / 120 }); }
  if (T.shirt && !p.look.jacket) { const W = T.shirt.geometry.attributes.skinWeight, I = T.shirt.geometry.attributes.skinIndex, arm = i => { let s = 0; for (let j = 0; j < 4; j++) if (/arm|hand|clav/.test(H.names[I.getComponent(i, j)])) s += W.getComponent(i, j); return s; }; add('hips', loose(T.shirt, 'jhem', (x, y, z, i) => arm(i) > .2 ? 0 : smooth(hip + .17 * k, hip - .03 * k, y) ** 2), { gain: 1.2, hz: 3.1, zeta: .2, limit: .024, step: 1 / 120 }); }
}
/** Each step moves the head and the hips. What hangs from them follows late. */
export function lag(p, dt) {
  if (!p.soft || !(dt > 0)) return; const g = p.rig, on = swaying(); for (const o of p.soft) {
    if (!on) { o.tug.set(0, 0, 0); o.at = null; continue; } a.copy(g.p(o.bone)); if (!o.at) { o.at = a.clone(); o.n = 0; continue; } const vx = (a.x - o.at.x) / dt, vy = (a.y - o.at.y) / dt, vz = (a.z - o.at.z) / dt, d = [o.v.x - vx, o.v.y - vy, o.v.z - vz];
    if (o.n++ > 1 && Math.hypot(...d) < 6) o.s.poke([0, 0, 0], d.map((e, i) => e * o.gain * [.55, .7, .55][i])); o.v.set(vx, vy, vz); o.at.copy(a); const w = -.5; // running into the air pushes it back a little
    o.s.poke([0, 0, 0], [vx * w * dt, 0, vz * w * dt]); o.s.advance(dt); o.tug.fromArray(o.s.out).applyQuaternion(q.copy(g.w(o.bone)).invert()); }
}
/** A sweatband, so nobody takes them for a commuter. */
export function band(p, color) { const J = p.S.J[H.id.head], k = p.S.tall || 1, g = hang(p, 'head', new V3(0, J.y + .100 * k, J.z + .031 * k)), m = new THREE.Mesh(new THREE.CylinderGeometry(.0850, .0895, .026, 40, 1, true), new THREE.MeshStandardMaterial({ color, roughness: .95, side: THREE.DoubleSide })); m.scale.set(k, k, 1.25 * k); m.rotation.x = -.07; g.add(m); return g; }
/** Out for a run: about ten minutes to the mile. */
export const PACE = 2.72;
export const running = p => clamp(Math.hypot(p.vx, p.vz) / PACE);

// The inside of a stopped car, seen through the driver's open window: headliner, door cards, seats, dash and wheel.
// It follows the same roof curve as the painted body, just inside it, so nothing cuts through the driver.
import * as THREE from 'three';
import { Kit } from './models.js';
import { polar } from './bodies.js';

let mats; const SEATS = [0x3a3c40, 0x8a7a63, 0x24262a, 0x5b5d61];
function set(i) { mats ||= { head: new THREE.MeshStandardMaterial({ color: 0x8b8a84, roughness: 1, side: THREE.DoubleSide }), card: new THREE.MeshStandardMaterial({ color: 0x25272a, roughness: .9, side: THREE.DoubleSide }), day: new THREE.MeshBasicMaterial({ color: 0x66747d, side: THREE.DoubleSide }), dash: new THREE.MeshStandardMaterial({ color: 0x1d1f21, roughness: .75 }), trim: new THREE.MeshStandardMaterial({ color: 0xa3a7aa, roughness: .35, metalness: .7 }), screen: new THREE.MeshBasicMaterial({ color: 0x20445c }), belt: new THREE.MeshStandardMaterial({ color: 0x101113, roughness: .9 }), seats: SEATS.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .95 })) }; return { ...mats, seat: mats.seats[i % SEATS.length] }; }

export function cockpit(S, open, sit, n = 0) {
  const { half, base, top, lean, round, z0, z1 } = S.cab, room = new THREE.Group(), [d0, d1, d2] = S.doors, a = z0 + (z1 - z0) * .06, b = z1 - .16, M = 14, N = 34, bins = { head: [], card: [], day: [] }, floor = S.low + .16;
  const ring = z => { const g = half(z) - .03, y0 = base(z) + .05, H = Math.max(.02, top(z) - .035 - y0), P = [[g, floor, z]]; for (let j = 0; j <= M; j++) { const [c, s] = polar(j / M * Math.PI / 2, round), y = y0 + H * s; P.push([(g - lean * (y - y0)) * c, y, z]); } return P; };
  const add = (bin, ...q) => { for (const p of q) bins[bin].push(...p); }, R = []; for (let i = 0; i <= N; i++) { const z = a + (b - a) * i / N; R.push([z, ring(z), top(z)]); }
  const peak = Math.max(...R.map(r => r[2])); for (let i = 1; i <= N; i++) { const [z, P, t] = R[i - 1], [zz, Q, tt] = R[i], mid = (z + zz) / 2, steep = Math.abs(tt - t) / (zz - z) > .42; for (let j = 1; j < P.length; j++) for (const s of [1, -1]) {
    const y = (P[j][1] + P[j - 1][1]) / 2, f = (y - base(mid)) / (top(mid) - base(mid)), wall = j <= 1, up = !wall && f > .9; if (s > 0 && !wall && f < .8 && mid > open.x - .05 && mid < open.y + .05) continue;
    const post = Math.abs(mid - d1) < .05 || mid < d2 + .02 && mid > d2 - .1, bin = wall ? 'card' : steep && Math.abs(P[j][0]) < half(mid) * .8 ? 'day' : up || f > .82 ? 'head' : f > .12 && !post && mid < d0 && mid > z0 + .3 ? 'day' : 'card', m = p => [p[0] * s, p[1], p[2]]; add(bin, m(P[j - 1]), m(P[j]), m(Q[j - 1]), m(P[j]), m(Q[j]), m(Q[j - 1]));
  } } void peak;
  for (const [i, bin] of [[0, 'card'], [N, 'day']]) { const P = R[i][1]; for (let j = 1; j < P.length; j++) { const m = p => [-p[0], p[1], p[2]]; add(bin, P[j - 1], P[j], m(P[j - 1]), P[j], m(P[j]), m(P[j - 1])); } }
  const M0 = set(n); for (const k in bins) if (bins[k].length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(bins[k], 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, M0[k]); m.receiveShadow = true; room.add(m); }
  const k = new Kit(), z = d1 + .22, w = half(z), belt = base(z) + .07, truck = !!S.bed, tall = Math.min(top(z) - .10, sit + .92), dz = d0 - .08;
  k.box('card', w * 2 - .06, .03, b - a, 0, floor, (a + b) / 2, 0);
  for (const x of truck ? [.42, -.42] : [.40, -.40]) seat(k, x, sit, z + .12, tall); if (!truck || d1 - d2 > .7) for (const x of [.36, -.36]) seat(k, x, sit + .02, Math.max(z - .92, a + .34), tall - .02);
  // seat belt from the door post, over the shoulder, to the buckle
  k.box('belt', .05, .62, .012, .43, sit + .34, z + .10, .004, -.30, 0, .52); k.box('belt', .05, .30, .012, w - .12, belt + .16, d1 + .04, .004);
  k.box('dash', w * 2 - .14, .22, .34, 0, belt - .10, dz + .12, .07); k.box('dash', w * 2 - .16, .20, .20, 0, belt - .28, dz + .10, .05); k.box('dash', .40, .07, .20, .40, belt + .035, dz + .10, .03); k.box('screen', .30, .15, .012, .02, belt + .03, dz - .05, .004, -.12); k.box('screen', .22, .055, .01, .40, belt + .035, dz - .005, .003, -.2); k.box('dash', .32, .17, .02, .02, belt + .03, dz - .042, .012, -.12);
  for (const x of [-.55, -.2, .2, .62]) k.box('trim', .11, .02, .01, x, belt - .11, dz - .055, .004); k.box('dash', .24, .22, .9, 0, sit - .02, z + .28, .05); k.box('trim', .05, .10, .05, 0, sit + .14, dz - .22, .02);
  k.put('dash', new THREE.TorusGeometry(.185, .017, 10, 36), .40, sit + .33, z + .47, -.42); k.put('dash', new THREE.CylinderGeometry(.06, .07, .05, 18), .40, sit + .325, z + .475, Math.PI / 2 - .42); for (const r of [0, Math.PI]) k.box('dash', .15, .035, .02, .40 + Math.cos(r) * .10, sit + .33, z + .47, .008, -.42); k.box('dash', .035, .13, .02, .40, sit + .24, z + .51, .008, -.42); k.cyl('dash', .035, .035, .3, .40, sit + .27, z + .62, Math.PI / 2 - .42);
  k.box('card', .035, .055, b - a - .3, w - .035, belt - .005, (a + b) / 2, .012); k.box('dash', .24, .06, .02, 0, top(d0 - .28) - .12, d0 - .30, .015);
  const o = k.build(M0); o.traverse(m => { m.castShadow = false; }); room.add(o); return room;
}
function seat(k, x, y, z, tall) { const top = Math.max(y + .5, tall - .17); k.box('seat', .50, .15, .52, x, y - .05, z + .04, .06); for (const s of [-1, 1]) k.box('seat', .07, .13, .46, x + s * .215, y + .02, z + .03, .035); const h = top - y - .02; k.box('seat', .46, h, .13, x, y + h / 2, z - .27, .055, -.14); for (const s of [-1, 1]) k.box('seat', .075, h * .72, .11, x + s * .205, y + h * .42, z - .215, .04, -.14); k.box('seat', .25, .16, .09, x, top + .07, z - .345, .04, -.1); for (const s of [-1, 1]) k.cyl('trim', .007, .007, .12, x + s * .06, top - .02, z - .335, 0, 0, 6); }

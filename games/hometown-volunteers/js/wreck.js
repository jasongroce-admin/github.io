// A junk car that comes apart the way crews take one apart: door, posts, roof. Every panel is cut from the same body the
// traffic uses, along straight planes, so the pieces fit until somebody cuts them.
import * as THREE from 'three';
import { Kit, buildCar, mats } from './models.js';

const mat = o => new THREE.MeshStandardMaterial(o);
const soup = g => { const s = g.index ? g.toNonIndexed() : g, n = Object.keys(s.attributes), T = []; const c = s.attributes.position.count; for (let i = 0; i < c; i += 3) T.push([0, 1, 2].map(j => Object.fromEntries(n.map(k => { const a = s.attributes[k]; return [k, Array.from({ length: a.itemSize }, (_, q) => a.array[(i + j) * a.itemSize + q])]; })))); return { n, T, size: Object.fromEntries(n.map(k => [k, s.attributes[k].itemSize])) }; };
const mix = (a, b, t) => { const o = {}; for (const k in a) o[k] = a[k].map((v, i) => v + (b[k][i] - v) * t); return o; };
// Splits triangles at position[axis] = v into [below, above].
function cut(T, axis, v) { const L = [], H = []; for (const t of T) { const d = t.map(p => p.position[axis] - v); if (d.every(q => q <= 0)) { L.push(t); continue; } if (d.every(q => q >= 0)) { H.push(t); continue; } const lo = [], hi = []; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, a = t[i], b = t[j]; (d[i] <= 0 ? lo : hi).push(a); if (d[i] * d[j] < 0) { const m = mix(a, b, d[i] / (d[i] - d[j])); lo.push(m); hi.push(m); } } for (const [P, O] of [[lo, L], [hi, H]]) for (let i = 2; i < P.length; i++) O.push([P[0], P[i - 1], P[i]]); } return [L, H]; }
// Everything inside the box comes out; the rest stays.
function take(T, B) { let inn = T; const rest = []; for (const [axis, lo, hi] of B) { let [a, b] = cut(inn, axis, lo); rest.push(...a); [a, b] = cut(b, axis, hi); rest.push(...b); inn = a; } return [inn, rest]; }
function geo(T, S) { const g = new THREE.BufferGeometry(); for (const k of S.n) { const A = new Float32Array(T.length * 3 * S.size[k]); let i = 0; for (const t of T) for (const p of t) for (const q of p[k]) A[i++] = q; g.setAttribute(k, new THREE.BufferAttribute(A, S.size[k])); } return g; }

export const AX = { hinge: .98, latch: -.03, belt: .97, roof: 1.2 };
export function wreck(color = '#7a2a24') {
  const src = buildCar('sedan', color), o = new THREE.Group(), P = {}, part = n => P[n] ||= (() => { const g = new THREE.Group(); o.add(g); return g; })(), add = (n, T, S, m) => { if (!T.length) return; const q = new THREE.Mesh(geo(T, S), m); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; part(n).add(q); };
  // Damage first: the nose is pushed in and up, hardest on the driver's side.
  const bend = T => { for (const t of T) for (const p of t) { const q = p.position, k = Math.max(0, q[2] - 1.35); if (k > 0) { const s = .75 + q[0] * .28, w = Math.sin(q[0] * 7 + q[1] * 5) * .035 + Math.sin(q[1] * 13 + q[0] * 3) * .02; q[2] -= k * k * .42 * s + w * Math.min(1, k * 2); q[1] += k * .12 * Math.sin(k * 5) * (q[1] > .6 ? 1 : .2) + w * .8 * Math.min(1, k * 2); q[0] *= 1 + .05 * k * Math.sin(q[2] * 9); } } };
  o.updateMatrixWorld(); for (const c of [...src.children]) {
    if (!c.isMesh) { o.add(c); continue; } const S = soup(c.geometry); let T = S.T, x; if (c.material === mats().black) [, T] = take(T, [[0, -.72, .72], [1, .40, 2], [2, -1.55, 1.02]]);
    [x, T] = take(T, [[0, .5, 2], [1, .31, 1.345], [2, AX.latch, AX.hinge]]); add('door', x, S, c.material); // driver's door with its window frame
    [x, T] = take(T, [[0, -2, -.42], [1, .985, 1.33], [2, -1.2, -.12]]); add('glass', x, S, c.material); // the window farthest from the driver
    [x, T] = take(T, [[0, -2, 2], [1, AX.roof, 3], [2, -3, 3]]); add('roof', x, S, c.material); bend(T); add('shell', T, S, c.material);
  }
  // what you see once it is open
  const set = { ...mats(), seat: mat({ color: 0x4d4a45, roughness: 1 }), trim: mat({ color: 0x25272a, roughness: .85, side: THREE.DoubleSide }), bare: mat({ color: 0x8e9496, metalness: .8, roughness: .4 }), liner: mat({ color: 0x9a968c, roughness: 1, side: THREE.DoubleSide }) }, k = new Kit();
  k.box('trim', 1.5, .04, 2.7, 0, .32, -.28, .01); k.box('trim', .2, .2, 1.4, 0, .43, .1, .05); for (const x of [-.4, .4]) { k.box('seat', .52, .17, .52, x, .47, -.16, .07); k.box('seat', .5, .64, .15, x, .80, -.46, .07, -.2); k.box('seat', .26, .17, .1, x, 1.17, -.55, .05, -.15); } k.box('seat', 1.36, .18, .5, 0, .46, -1.05, .07); k.box('seat', 1.36, .56, .15, 0, .76, -1.36, .07, -.3);
  k.box('trim', 1.52, .27, .36, 0, .83, .86, .08); k.box('trim', .34, .1, .12, .4, .98, .72, .04); const wh = new THREE.TorusGeometry(.185, .016, 12, 34); k.put('black', wh, .4, .86, .5, -.42); k.put('black', new THREE.SphereGeometry(.062, 16, 10), .4, .86, .505); k.box('black', .3, .035, .02, .4, .86, .5, .008, -.42); k.cyl('black', .02, .02, .3, .4, .8, .62, 1.1); part('shell').add(k.build(set));
  const d = new Kit(); d.box('trim', .035, .5, .92, .80, .70, .475, .012); d.box('seat', .05, .1, .5, .775, .74, .45, .02); d.box('bare', .02, .09, .05, .86, .66, AX.latch + .02, .004); part('door').add(d.build(set)); // the latch the spreader has to beat
  const f = new Kit(); f.box('liner', 1.05, .015, 1.1, 0, 1.36, -.42, .004); part('roof').add(f.build(set));
  // bare metal shows where a post has been cut
  const posts = { AL: [.70, 1.2, .74], AR: [-.70, 1.2, .74], BL: [.70, 1.2, -.1], BR: [-.70, 1.2, -.1], CL: [.66, 1.2, -1.42], CR: [-.66, 1.2, -1.42] }, ends = {}; for (const n in posts) { const q = new Kit(); q.box('bare', .075, .03, .10, ...posts[n], .006); const e = q.build(set); e.visible = false; o.add(e); ends[n] = e; }
  const lamps = mat({ color: 0xff9a1f, emissive: 0xff7a00, emissiveIntensity: 0 }), l = new Kit(); for (const x of [-.78, .78]) { l.box('lamp', .16, .07, .05, x, .66, 1.83, .01); l.box('lamp', .16, .07, .04, x, .86, -2.4, .01); } o.add(l.build({ lamp: lamps }));
  return { o, P, posts, ends, lamps, L: 4.6, W: 1.85 };
}

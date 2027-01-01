// The build a player picks in the locker: weight, belly, arms and legs, on top of the shapes the body model comes with.
// Weight goes where bodies carry it: belly and sides first, then hips, thighs, back and upper arms, a little at the calves.
// The same places move a little with each step, more on a bigger body. Clothes hold it in. Neck, hands, ankles and feet stay still.
import * as THREE from 'three';
import { H, armShare, normals } from './human.js';
import { Springs, pinMask, soften as wobble } from './softbody.js';
import { swaying } from './sway.js';
import { clamp, lerp, smooth } from './util.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, a = new V3(), b = new V3(), q = new Q4();

/** One slider from slim to heavy, told as the shapes underneath: -1 slim, 0 average, .5 heavy, 1 heaviest. */
export const sizeShape = z => ({ slim: +clamp(-z).toFixed(3), heavy: +clamp(z * 2).toFixed(3), full: +clamp(z * 2 - 1).toFixed(3) });
export const sizeOf = s => (s.full || 0) > 0 ? .5 + s.full / 2 : (s.heavy || 0) > 0 ? s.heavy / 2 : -(s.slim || 0);

/** The body's own form. The shapes it comes with are close to flat: a man's chest ended in a shelf, a woman had little bust or seat, and a strong man had thin arms. */
export function mold(S, s = {}) {
  const J = q => S.J[H.id[q]], k = S.tall, P = S.P, N = S.N, n = H.wn, w = clamp(s.female || 0), m = 1 - w, st = clamp(s.strong || 0), hv = clamp(s.heavy || 0), fu = clamp(s.full || 0), sl = clamp(s.slim || 0), fat = hv * .5 + fu * .5, D = new Float32Array(n * 3), e = (d, r) => Math.exp(-(d * d) / (r * r * k * k)), power = st * (1 - .5 * w);
  const by = lerp(J('chest').y, J('uarmL').y, .5), hip = J('thighL').y, gy = hip + .005 * k, my = J('spine1').y + .11 * k, top = J('uarmL').y;
  for (let i = 0; i < n; i++) {
    if (!H.near[i].length) continue; const x = P[i * 3], X = Math.abs(x), y = P[i * 3 + 1], nx = N[i * 3], nz = N[i * 3 + 2], arm = armShare(H.first[i]), body = 1 - smooth(.15, .6, arm), front = smooth(-.15, .55, nz), back = smooth(.15, -.55, nz), side = Math.abs(nx); let ox = 0, oy = 0, oz = 0, along = 0;
    // chest. A man's lies flat into the ribs. A woman's is round, fuller with weight.
    oz += m * body * front * e(X, .15) * (-.011 * (1 - .6 * st) * e(y - by - .005 * k, .040) + .024 * e(y - by + .062 * k, .034) + .013 * e(y - by + .118 * k, .045) + .008 * st * e(y - by - .045 * k, .05));
    { const q = w * body * front * e(X - .076 * k, .060) * e(y - by + .006 * k, .056) * (.017 + .017 * fat - .004 * sl); oz += q; ox += Math.sign(x) * q * .12; oz += w * body * front * e(X, .09) * e(y - by + .088 * k, .040) * (.014 + .018 * fat); }
    // seat, hips and the small of the back
    { const q = body * back * e(X - .068 * k, .066) * e(y - gy, .078) * (w * .027 + m * .011 + .017 * fat + .008 * power - .004 * sl); oz -= q; oy += q * .15; }
    along += body * side * e(y - hip - .005 * k, .10) * (w * .012 + .010 * fat) - body * w * (1 - hv) * .005 * side * e(y - my, .06); oz += w * body * back * e(X, .10) * e(y - my + .01 * k, .05) * .005 * (1 - fat);
    const u = x > 0 ? 'L' : 'R', t = J('thigh' + u), c = J('shin' + u), f = J('foot' + u), v = (t.y - y) / (t.y - c.y); if (v > -.15 && v < 1) along += (1 - arm) * smooth(-.15, .15, v) * smooth(1, .45, v) * (w * .007 + power * .009); const g = (c.y - y) / (c.y - f.y); if (g > 0 && g < 1) along += e((g - .28) * k, .20) * smooth(0, .15, g) * back * (power * .008 + w * .003);
    // strength: arms and shoulders first, then the back and chest
    if (power) { along += body * power * (.012 * smooth(my, my + .12 * k, y) * smooth(top + .02 * k, top - .05 * k, y) * (back * .8 + side * .7) + .008 * e(y - top - .035 * k, .035) * smooth(.02 * k, .06 * k, X)); }
    if (arm > .1) { a.set(x, y, P[i * 3 + 2]).sub(J('uarm' + u)); b.copy(J('farm' + u)).sub(J('uarm' + u)); const q = a.dot(b) / b.lengthSq(); along += arm * (power * (.025 * smooth(-.15, .30, q) * smooth(1.0, .62, q) + .007 * e((q - .1) * k, .22) + .013 * smooth(.92, 1.15, q) * smooth(1.75, 1.3, q)) + m * .003 * smooth(0, .3, q) * smooth(1, .7, q)); }
    D[i * 3] = ox + nx * along; D[i * 3 + 1] = oy + N[i * 3 + 1] * along; D[i * 3 + 2] = oz + nz * along;
  }
  for (let r = 0; r < 3; r++) { const E = Float32Array.from(D); for (let i = 0; i < n; i++) { const M = H.near[i]; if (!M.length) continue; for (let c = 0; c < 3; c++) { let t = 0; for (const j of M) t += E[j * 3 + c]; D[i * 3 + c] = E[i * 3 + c] * .4 + t / M.length * .6; } } }
  for (let i = 0; i < D.length; i++) P[i] += D[i] * k; S.N = normals(P, H.skin); return S;
}

/** Adds weight, or takes some off, along the body's own surface. Weight in one place always brings some everywhere else. */
export function bulk(S, s = {}) {
  mold(S, s); const part = v => v < 0 ? v * .45 : v, over = v => Math.max(0, v || 0), hv = s.heavy || 0, fu = s.full || 0, n = fu + .45 * hv * (1 - .6 * fu) + .20 * over(s.belly) + .13 * over(s.arms) + .15 * over(s.legs), bl = part(s.belly || 0), ar = part(s.arms || 0) - .35 * (s.slim || 0), lg = part(s.legs || 0); if (!n && !bl && !ar && !lg) return S;
  const J = q => S.J[H.id[q]], k = S.tall, P = S.P, N = S.N, w = J('spine1').y + .085 * k, D = new Float32Array(H.wn), g = (d, r) => Math.exp(-(d * d) / (r * r * k * k));
  for (let i = 0; i < D.length; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], e = x > 0 ? 'L' : 'R', arm = armShare(H.first[i]), nz = N[i * 3 + 2], nx = Math.abs(N[i * 3]), t = J('thigh' + e), c = J('shin' + e), f = J('foot' + e), u = J('uarm' + e), l = J('farm' + e), h = J('head'); let d = 0;
    const trunk = (1 - smooth(.15, .6, arm)) * smooth(t.y - .10 * k, t.y + .02 * k, y), front = g(y - w + .035 * k, .13) * smooth(-.1, .8, nz), side = g(y - w + .03 * k, .13) * nx;
    d += trunk * (n * (.052 * front + .026 * side + .020 * g(y - w - .04 * k, .16) * smooth(.1, -.6, nz) + (.030 + .016 * nx) * smooth(w, w + .09 * k, y) * smooth(u.y + .05 * k, u.y - .05 * k, y)) + bl * (.050 * front + .022 * side));
    d += n * ((1 - arm) * .012 * smooth(.2, -.5, nz) * g(y - u.y, .07) + .014 * (1 - arm) * g(y - t.y, .12) * nx);
    const m = (t.y - y) / (t.y - c.y); if (m > -.1 && m < 1.1) d += (.024 * n + .020 * lg) * smooth(-.1, .2, m) * smooth(1.05, .6, m); const o = (c.y - y) / (c.y - f.y); if (o > 0 && o < 1) d += (.010 * n + .012 * lg) * smooth(0, .25, o) * smooth(.85, .4, o);
    if (arm > .1) { a.set(x, y, z).sub(u); b.copy(l).sub(u); const v = a.dot(b) / b.lengthSq(); d += arm * ((.015 * n + .017 * ar) * smooth(-.1, .25, v) * smooth(1.05, .6, v) + (.010 * n + .008 * ar) * smooth(.9, 1.2, v) * smooth(1.75, 1.3, v)); }
    D[i] = (d + n * .005 * g(y - h.y - .015 * k, .035) * smooth(-.02, .05, z - h.z)) * k;
  }
  for (let r = 0; r < 3; r++) { const E = Float32Array.from(D); for (let i = 0; i < D.length; i++) { const M = H.near[i]; if (!M.length) continue; let t = 0; for (const j of M) t += E[j]; D[i] = E[i] * .4 + t / M.length * .6; } }
  for (let i = 0; i < D.length; i++) for (let c = 0; c < 3; c++) P[i * 3 + c] += N[i * 3 + c] * D[i]; S.N = normals(P, H.skin); return S;
}

// How much one part gives: nearly nothing on a lean body, and it climbs faster than the size does.
const give = z => .06 + .94 * clamp(z) ** 1.25;
/** Lets one person's body and clothes move a little late with every step. hold: how firmly the clothes keep it, 0 to 1. */
export function flesh(p, hold = .5, still = null) {
  const inside = p.fp; if (inside) p.firstPerson(false); // the whole skin, not the one without a head
  const S = p.S, k = S.tall, s = p.look.shape || {}, J = n => S.J[H.id[n]], z = .16 + (s.heavy || 0) * .3 + (s.full || 0) * .54 - (s.slim || 0) * .16 - (s.strong || 0) * .08, w = J('spine1').y + .085 * k, A = [];
  const on = (bone, x, y, zz, rel, extra = 0) => { let n = 0, bd = 9; for (let i = 0; i < H.wn; i++) { const e = (S.P[i * 3] - x) ** 2 + (S.P[i * 3 + 1] - y) ** 2 + (S.P[i * 3 + 2] - zz) ** 2; if (e < bd) { bd = e; n = i; } } A.push({ bone, at: new V3(S.P[n * 3], S.P[n * 3 + 1], S.P[n * 3 + 2]), rel: rel * give(z + extra * .3), last: new V3(), v: new V3() }); };
  on('spine1', 0, w - .02 * k, 1, 1, s.belly || 0); for (const [n, e] of [['L', 1], ['R', -1]]) { const t = J('thigh' + n), c = J('shin' + n), u = J('uarm' + n), f = J('farm' + n), h = J('foot' + n); on('spine1', e, w + .01 * k, J('hips').z, .7, s.belly || 0); on('hips', e, t.y + .02 * k, t.z, .5, s.legs || 0); on('thigh' + n, lerp(t.x, c.x, .42) + e * .3, lerp(t.y, c.y, .42), t.z + .1, .62, s.legs || 0); on('uarm' + n, lerp(u.x, f.x, .45), lerp(u.y, f.y, .45) - .1, u.z - .06, .55, s.arms || 0); on('shin' + n, lerp(c.x, h.x, .3), lerp(c.y, h.y, .3), c.z - .1, .22, s.legs || 0); }
  const sp = new Springs({ at: A.map(o => o.at.toArray()), links: [], reach: .13 * k, hz: 2.9 * (1.25 - .35 * clamp(z)), zeta: .19, limit: .026 * k, step: 1 / 120 }), foot = J('footL').y, neck = J('neck').y, hand = J('handL'), T = p.part, own = [];
  // the head, neck, hands and feet are held; so is any height the outfit straps down
  const free = c => (x, y, zz) => { const out = Math.abs(x) > Math.abs(J('uarmL').x) + .02 * k ? smooth(0, .10 * k, Math.hypot(Math.abs(x) - hand.x, y - hand.y) - .05 * k) : 1; return out * smooth(foot + .06 * k, foot + .17 * k, y) * smooth(neck + .0, neck - .13 * k, y) * (still ? still(x, y, zz) : 1) * c; };
  for (const [n, c] of [['face', hold], ['shirt', hold], ['pants', hold]]) { const m = T[n]; if (!m) continue; const g0 = m.geometry, g = new THREE.BufferGeometry(); for (const e in g0.attributes) g.setAttribute(e, g0.attributes[e]); g.setIndex(g0.index); g.boundingSphere = g0.boundingSphere; g.setAttribute('aPin', new THREE.BufferAttribute(pinMask(g0.attributes.position.array, free(c)), 4)); m.geometry = g;
    const o = m.material, M = o.clone(); M.onBeforeCompile = o.onBeforeCompile; const was = o.customProgramCacheKey(); M.customProgramCacheKey = () => was; M.userData = { copy: 1, base: o }; own.push(g); m.material = wobble(M, sp); }
  p.flesh = { A, sp, own, n: 0 }; if (inside) p.firstPerson(true); return p.flesh;
}
/** Once a frame, after the skeleton has moved. */
export function settle(p, dt) {
  const F = p.flesh; if (!F || !(dt > 0)) return; if (!swaying()) { if (F.n) { F.sp.reset(); F.n = 0; } return; } const g = p.rig;
  F.A.forEach((o, i) => { b.copy(o.at).sub(p.S.J[H.id[o.bone]]).applyQuaternion(q.copy(g.w(o.bone))).add(g.p(o.bone)); if (!F.n || b.distanceTo(o.last) > .4 + 10 * dt) { o.last.copy(b); o.v.set(0, 0, 0); return; } a.copy(b).sub(o.last).divideScalar(dt); o.last.copy(b); b.copy(o.v).sub(a); o.v.copy(a); if (F.n < 3 || b.length() > 6) return; b.applyQuaternion(q.invert()).multiplyScalar(.42 * o.rel); const v = F.sp.v; v[i * 3] += b.x * .6; v[i * 3 + 1] += b.y; v[i * 3 + 2] += b.z * .7; });
  F.n++; F.sp.advance(dt);
}

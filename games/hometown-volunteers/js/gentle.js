// A kind, older face for somebody you meet up close: thin brows, even skin, light smile lines and a smile that is the same on both sides.
import * as THREE from 'three';
import { Face } from './face.js';
import { clamp, lerp, smooth } from './util.js';
import { shape } from './wardrobe.js';
import { fit } from './fitted.js';
import { H, normals, armShare } from './human.js';
import { womanly } from './figure.js';

const bell = (d, w) => Math.exp(-((d / w) ** 2)), JAW = 0, SMILE = 3;
// Brows: each slice is pulled toward its own middle, so the arch stays and the brow gets thinner.
function brows(q, color, thin = .6, opacity = .78) {
  const g = q.geometry = q.geometry.clone(), A = g.attributes.position, S = new Map(), at = i => Math.round(A.getX(i) / .004);
  for (let i = 0; i < A.count; i++) { const k = at(i), y = A.getY(i), s = S.get(k); if (!s) S.set(k, [y, y]); else { s[0] = Math.min(s[0], y); s[1] = Math.max(s[1], y); } }
  const mid = k => { let t = 0, n = 0; for (let j = -1; j < 2; j++) { const s = S.get(k + j); if (s) { t += (s[0] + s[1]) / 2; n++; } } return t / n; };
  let all = 0; for (let i = 0; i < A.count; i++) all += A.getY(i) / A.count;
  for (let i = 0; i < A.count; i++) { const c = mid(at(i)); A.setY(i, lerp(c, all, .06) + (A.getY(i) - c) * thin + .0004); }
  const m = q.material = q.material.clone(); m.opacity = opacity; m.color.set(color);
}
// Skin: fewer blotches, and fine lines beside the eyes and around the smile. They are drawn from where the features sit on this head.
function skin(q, U) {
  const m0 = q.material, m = m0.clone(), prev = m0.onBeforeCompile, k0 = m0.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = position;');
    s.fragmentShader = s.fragmentShader.replace('* blot * 1.7', '* blot * uCalm.x').replace('#include <common>', '#include <common>\nvarying vec3 vKind; uniform vec4 uKEye, uKLip; uniform vec3 uCalm;').replace('#include <color_fragment>', `#include <color_fragment>
 { vec3 q = vKind; q.x = abs(q.x); float k = uKLip.w, front = smoothstep(uKEye.z - .05 * k, uKEye.z - .02 * k, q.z), line = 0.; vec2 d = (q.xy - uKEye.xy) / k - vec2(uKEye.w / k * 1.32, -.001);
  for (int i = 0; i < 3; i++) { float a = .42 - float(i) * .40; vec2 u = vec2(cos(a), sin(a)); float l = dot(d, u), c = dot(d, vec2(-u.y, u.x)) + l * l * 9. * (float(i) - 1.); line += exp(-c * c / 3.2e-7) * smoothstep(.0, .004, l) * smoothstep(.017 - .003 * abs(float(i) - 1.), .006, l) * .8; }
  float t = (q.y - uKLip.y) / k, x = q.x / k, fold = mix(uKLip.x / k + .0125, .0175, pow(clamp(t / .030, 0., 1.), .8)); line += exp(-pow((x - fold) / .0016, 2.)) * smoothstep(-.006, .004, t) * smoothstep(.034, .024, t) * .34;
  vec2 cr = vec2(x - uKLip.x / k, t + .0005); line += exp(-pow((cr.y + cr.x * .75) / .0011, 2.)) * smoothstep(-.002, .001, cr.x) * smoothstep(.0085, .003, cr.x) * .7; line += exp(-pow((length(vec2(x - uKEye.x / k, (q.y - uKEye.y) / k * 1.25)) - .0165) / .0013, 2.)) * smoothstep(-.006, -.012, (q.y - uKEye.y) / k) * .35;
  float rise = x / (uKLip.x / k), lt = t - .0035 * rise * rise, rose = (lt > 0. ? smoothstep(.0085 - .005 * rise, .0045 - .004 * rise, lt) : smoothstep(-.0092, -.0055, lt)) * smoothstep(1.06, .88, rise) * smoothstep(uKLip.z - .03 * k, uKLip.z - .012 * k, q.z);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.94, .68, .67), rose * .8);
  diffuseColor.rgb *= 1. - vec3(.55, .80, .85) * line * front * uCalm.y; }`);
  }; m.customProgramCacheKey = () => 'kind' + k0; q.material = m;
}
// Smile: the whole cheek lifts with the corners, so nothing pinches beside the mouth.
function smile(g, m) {
  const P = g.attributes.position, A = g.morphAttributes.position[SMILE], w = m.wide / m.k;
  for (let i = 0; i < P.count; i++) {
    const X = Math.abs(P.getX(i)) / m.k, s = Math.sign(P.getX(i)), y = (P.getY(i) - m.lip) / m.k, z = P.getZ(i); if (z < m.lipZ - .07) { A.setXYZ(i, 0, 0, 0); continue; }
    const back = smooth(m.lipZ - .07, m.lipZ - .045, z), corner = (X < w ? (X / w) ** 1.8 : bell(X - w, .023)) * bell(y, y > 0 ? .022 : .016), cheek = bell(X - w - .014, .019) * bell(y - .030, .019), lid = bell(X - m.eye.L.x / m.k, .015) * bell(P.getY(i) / m.k - m.eye.L.y / m.k + .0135, .0055);
    A.setXYZ(i, s * corner * .0048 * m.k * back, (corner * .0044 + cheek * .0054 + lid * .0021) * m.k * back, (cheek * .0046 - corner * .0024) * m.k * back);
  }
  A.needsUpdate = true; const J = g.morphAttributes.position[JAW], low = lower(P.array, g.index.array, m.lip, m.lipZ); // talking: the lower lip parts from the upper one in the middle and stays with it at the corners, and the chin follows
  for (let i = 0; i < P.count; i++) { const X = Math.abs(P.getX(i)), u = P.getY(i) - m.lip, open = Math.max(0, 1 - (X / (m.wide * 1.04)) ** 2) ** .7, q = low[i] * lerp(open, 1, smooth(-.006, -.026, u)) * smooth(-.085, -.03, P.getZ(i) - m.lipZ) * (1 - smooth(.030, .064, X)) * (1 - smooth(-.055, -.095, u)); J.setXYZ(i, 0, -.0095 * q, -.0028 * q); } J.needsUpdate = true;
}
const done = new WeakSet();
// The features: lips that meet (the lower one comes forward), a shorter nose with a round tip, fuller cheeks beside the smile. Lengths in meters on this head.
// Where the lips touch, a point's place doesn't say which one it belongs to. Walking over the skin does: from the middle of the upper lip and from the middle of the lower one, the nearer start wins.
// Returns, for every point, 0 on the upper side to 1 on the lower side.
export function lower(P, I, ly, lz) {
  const n = P.length / 3, id = new Int32Array(n).fill(-1), seen = new Map(), pts = [], near = []; for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (Math.abs(x) > .07 || Math.abs(y - ly) > .07 || z < lz - .09) continue; const q = Math.round(x * 2e5) + ',' + Math.round(y * 2e5) + ',' + Math.round(z * 2e5); let k = seen.get(q); if (k === undefined) { seen.set(q, k = pts.length); pts.push([x, y, z]); near.push([]); } id[i] = k; }
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = id[I[t + e]], b = id[I[t + (e + 1) % 3]]; if (a < 0 || b < 0 || a === b) continue; const d = Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1], pts[a][2] - pts[b][2]); near[a].push(b, d); near[b].push(a, d); }
  const walk = (y, z) => { let s = 0, m = 9; pts.forEach((q, i) => { const d = Math.hypot(q[0], q[1] - ly - y, q[2] - lz - z); if (d < m && near[i].length) { m = d; s = i; } }); const D = new Float32Array(pts.length).fill(9); D[s] = 0; let go = [s]; while (go.length) { const next = new Set(); for (const a of go) for (let j = 0; j < near[a].length; j += 2) { const b = near[a][j], d = D[a] + near[a][j + 1]; if (d < D[b] - 1e-7) { D[b] = d; next.add(b); } } go = [...next]; } return D; };
  const U = walk(.003, -.001), L = walk(-.0075, -.008), out = new Float32Array(n); for (let i = 0; i < n; i++) if (id[i] >= 0) out[i] = smooth(-.0025, .0025, U[id[i]] - L[id[i]]); return out;
}
// Smaller eyes: the skin around each eye draws in toward its middle, lids, corners and all. The eye itself is fitted to that skin, so the iris shrinks with it.
function eyesSmaller(S, f) {
  const q = fit(S, 'eye', { head: 1 }).attributes.position, lo = new THREE.Vector3(9, 9, 9), hi = lo.clone().negate(), v = new THREE.Vector3(); for (let i = 0; i < q.count; i++) if (q.getX(i) > 0) { v.fromBufferAttribute(q, i); lo.min(v); hi.max(v); }
  const c = lo.clone().add(hi).multiplyScalar(.5), r = (hi.x - lo.x) / 2, P = S.P; for (let j = 0; j < P.length; j += 3) { const s = P[j] < 0 ? -1 : 1, x = P[j] * s - c.x, y = P[j + 1] - c.y, z = P[j + 2] - c.z; if (z < -r * 1.6 || z > r * 2.5) continue; const d = Math.hypot(x, y * 1.15), w = (1 - f) * smooth(r * 2.5, r * 1.15, d); if (w <= 0) continue; P[j] -= s * x * w; P[j + 1] -= y * w; P[j + 2] -= z * w; }
}
function feature(S, { lips = .0054, up = .0030, thinLip = .0016, curl = .0022, narrow = .08, noseUp = .0016, wing = -.05, cheek = .0026, half = .0232, chin = 0, ridge = 0, eyes = 1 } = {}) {
  if (eyes < 1) eyesSmaller(S, eyes);
  const P = S.P, e = S.J[H.id.head], L = []; H.first.forEach((v, i) => { if (H.A.lips[v] > 150) L.push(i * 3); }); const ly = L.reduce((t, j) => t + P[j + 1], 0) / L.length, lz = Math.max(...L.map(j => P[j + 2])), ids = [H.id.head, H.id.jaw], low = lower(P, Array.from(H.A.tri_head, v => H.weld[v]), ly, lz);
  H.first.forEach((v, i) => { let w = 0; for (let j = 0; j < 4; j++) if (ids.includes(H.A.bone[v * 4 + j])) w += H.A.weight[v * 4 + j] / 255; const j = i * 3; if (w < .5 || P[j + 2] < e.z + .02) return; const X = Math.abs(P[j]), u = P[j + 1] - ly, z = P[j + 2], front = smooth(e.z + .03, e.z + .06, z), q = low[i], mid = Math.max(0, 1 - (X / half) ** 2) ** .45; let dx = 1, dy = 0, dz = 0; // mid: 1 at the middle of the mouth, 0 at its corners
    const top = smooth(-.018, -.007, u); dz += q * lips * smooth(-.036, -.012, u) * smooth(.038, .018, X) * lerp(1, mid, top); dy += q * mid * (up * top + .0014 * bell(u + .0100, .0032));
    dy -= (1 - q) * mid * (thinLip * bell(u - .0045, .0038) + .0007 * smooth(.003, -.001, u)) * front; dz -= (1 - q) * mid * .0012 * smooth(.014, .004, u) * front;
    dy += curl * Math.min(1.3, X / .0183) ** 1.6 * smooth(.046, .022, X) * bell(u, .013) * front; dx -= narrow * bell(u, .016) * smooth(.046, .020, X) * front;
    const nose = smooth(.007, .018, u) * smooth(.052, .034, u) * smooth(.024, .012, X) * front; dy += noseUp * nose; dx += wing * nose; dz -= .0014 * nose * bell(X, .008);
    { const c = smooth(-.016, -.046, u) * front; dy += chin * c; dx *= 1 - 8 * c * chin * bell(X - .030, .018); } // a shorter, finer chin
    dz -= ridge * bell(X, .0055) * smooth(.024, .034, u) * smooth(.066, .050, u) * front; // the bridge of the nose, lower and softer
    dz += cheek * bell(X - .038, .015) * bell(u - .022, .018) * front;
    P[j] *= dx; P[j + 1] += dy; P[j + 2] += dz; });
}
/** Call before the person is made: a softer jaw and a finer nose. Everything worn on the head is then cut to fit. rest: how far the mouth corners settle back, so the smile comes from the face and not from the bones. thin: a longer, narrower head with a slim jaw, 0 to 1. */
export function soften(look, n = 1, rest = .005, thin = 0, o) {
  const S = shape(look); if (done.has(S)) return look; done.add(S); womanly(S, n); const [ly, lw, k] = S.mouth, P = S.P, E = S.J[H.id.head].z;
  H.first.forEach((v, i) => { const j = i * 3, X = Math.abs(P[j]), up = (P[j + 1] - ly) / k; if (P[j + 2] < E || Math.abs(up) > .05) return; P[j + 1] -= rest * k * smooth(.10, 1.25, X / lw) * smooth(.050, .030, X / k) * bell(up, .015); });
  if (thin) { const ids = ['head', 'jaw'].map(b => H.id[b]); H.first.forEach((v, i) => { let w = 0; for (let j = 0; j < 4; j++) if (ids.includes(H.A.bone[v * 4 + j])) w += H.A.weight[v * 4 + j] / 255; if (w < .02) return; const j = i * 3, X = Math.abs(P[j]) / k, up = (P[j + 1] - ly) / k, f = thin * w;
    const low = smooth(.060, -.020, up), chin = smooth(-.008, -.045, up) * smooth(E, E + .05 * k, P[j + 2]);
    P[j] *= 1 - f * (.085 * smooth(.022, .065, X) + .125 * low * smooth(.018, .050, X) + .06 * chin); // narrower everywhere but the eyes and mouth, most of all at the jaw
    P[j + 1] -= f * .0036 * chin * k; P[j + 1] += f * .006 * smooth(.09, .17, up) * k; }); } // and a little longer
  feature(S, o); S.N = normals(P, H.skin); return look;
}
/** Call after soften() and before the person is made: a smaller frame under the same head. w: width of the shoulders and chest, d: depth of the body, hip: width of the pelvis, arm, leg: thickness of the arms and the thighs, hand: size of the hands. The bones move with the skin: the thigh bones sit closer together, and knees and ankles follow them in one line, so the feet stand under the hips and not outside them. Clothes are cut to the new body by themselves. */
export function petite(look, { w = .80, d = .88, hip = .77, arm = .72, leg = .76, hand = .88 } = {}) {
  const S = shape(look); if (S.petite) return look; S.petite = 1; S.narrow = hip; const P = S.P, J = S.J, V3 = THREE.Vector3, id = H.id, nk = J[id.neck].clone(), head = new Set([id.head, id.jaw]), low = new Set(['thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'toeL', 'toeR'].map(b => id[b])), waist = J[id.spine1].y, was = {}, old = {}, now = {}, q = new V3(), c = new V3(), e = new V3();
  for (const s of 'LR') { was[s] = ['uarm', 'farm', 'hand'].map(b => J[id[b + s]].clone()); old[s] = ['thigh', 'shin', 'foot'].map(b => J[id[b + s]].clone()); const t = old[s][0].x; now[s] = old[s].map((v, i) => v.clone().setX(t * hip + (v.x - t) * [1, 1.0, 1.10][i])); }
  const wide = y => lerp(hip, w, smooth(waist - .02, waist + .16, y)), zc = y => lerp(J[id.hips].z + .05, nk.z + .012, smooth(waist, nk.y, y)); // across, and the middle from front to back
  const body = (x, y, z) => { const t = smooth(nk.y - .004, nk.y - .075, y); return [x * lerp(1, wide(y), t), y, lerp(z, zc(y) + (z - zc(y)) * d, t * smooth(.14, .30, y))]; }; // the neck keeps its size
  const along = (B, x, y, z) => { q.set(x, y, z); let best = 9, at = null; for (let i = 0; i < 2; i++) { e.copy(B[i + 1]).sub(B[i]); const t = clamp(c.copy(q).sub(B[i]).dot(e) / e.lengthSq()); c.copy(B[i]).addScaledVector(e, t); const r = c.distanceTo(q); if (r < best) { best = r; at = [c.x, c.y, c.z, i + t, i, t]; } } return at; };
  const limb = (x, y, z) => { const s = x > 0 ? 'L' : 'R', B = was[s], dx = B[0].x * (1 - w), at = along(B, x, y, z), k = at[3] > 1.9 ? lerp(arm, hand, clamp((at[3] - 1.9) * 10)) : arm; return [at[0] + (x - at[0]) * k - dx, at[1] + (y - at[1]) * k, at[2] + (z - at[2]) * k]; };
  const shank = (x, y, z, s) => { const at = along(old[s], x, y, z), N = now[s], c0 = N[at[4]], c1 = N[at[4] + 1], k = lerp(leg, .84, smooth(.3, 1.9, at[3])); return [lerp(c0.x, c1.x, at[5]) + (x - at[0]) * k, y, at[2] + (z - at[2]) * lerp(k, .94, smooth(1.7, 2, at[3]))]; }; // the feet keep their size
  const put = (x, y, z, a) => { const A = a < 1 ? body(x, y, z) : null, B = a > 0 ? limb(x, y, z) : null; return !A ? B : !B ? A : A.map((v, i) => lerp(v, B[i], a)); };
  H.first.forEach((v, i) => { let h = 0, L = 0, R = 0; for (let j = 0; j < 4; j++) { const b = H.A.bone[v * 4 + j], g = H.A.weight[v * 4 + j] / 255; if (head.has(b)) h += g; else if (low.has(b)) H.names[b].endsWith('L') ? L += g : R += g; } const j = i * 3, [x, y, z] = [P[j], P[j + 1], P[j + 2]], n = put(x, y, z, armShare(v)); if (L + R > .01) { const l = L ? shank(x, y, z, 'L') : null, r = R ? shank(x, y, z, 'R') : null, t = Math.min(1, L + R); for (let k = 0; k < 3; k++) n[k] = lerp(n[k], ((l ? l[k] * L : 0) + (r ? r[k] * R : 0)) / (L + R), t); } for (let k = 0; k < 3; k++) P[j + k] = lerp(n[k], P[j + k], h); });
  for (const b in id) { const o = J[id[b]]; if (!o || head.has(id[b]) || b === 'neck') continue; if (low.has(id[b])) { const s = b.slice(-1), i = ['thigh', 'shin', 'foot'].indexOf(b.slice(0, -1)); o.x = i < 0 ? o.x - old[s][2].x + now[s][2].x : now[s][i].x; continue; } const a = /^(uarm|farm|hand|f\d)/.test(b) ? 1 : 0; o.set(...put(o.x, o.y, o.z, a)); }
  S.N = normals(P, H.skin); return look;
}
/** Call after closeup(p). Returns the moving face. */
export function gentle(p, { brow = '#4a3526', thin, hair, calm = .5, lines = .3 } = {}) {
  const T = p.part, eye = { value: new THREE.Vector4() }, lip = { value: new THREE.Vector4() }; if (T.brow) brows(T.brow, brow, thin, hair);
  skin(T.face, { uKEye: eye, uKLip: lip, uCalm: { value: new THREE.Vector3(calm, clamp(lines), 0) } });
  if (T.lash) { T.lash.material = T.lash.material.clone(); T.lash.material.opacity = .55; }
  const f = new Face(p), m = f.m; eye.value.set(m.eye.L.x, m.eye.L.y, m.eye.L.z, m.r); lip.value.set(m.wide, m.lip, m.lipZ, m.k); smile(T.face.geometry, m); return f;
}

// What Carolyn wears and how her hair falls: long brown hair with a part and light bangs, a knit jacket with a fleece collar, and a thin chain.
// Everything is cut to fit her own head and shoulders and moves with her bones. The ends of her hair trail a little when she turns or stops.
import * as THREE from 'three';
import { H, geo, armShare } from './human.js';
import { fit, fabric } from './fitted.js';
import { skinned } from './wardrobe.js';
import { canvasTex, clamp, lerp, smooth } from './util.js';
import { Springs, calm } from './softbody.js';
import { oneHair } from './onehair.js';

const bell = (d, w) => Math.exp(-((d / w) ** 2)), V3 = THREE.Vector3, rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// How far out the head or the body reaches, looked up from the points of this person.
function surface(S) {
  const P = S.P, k = S.tall, hd = S.J[H.id.head], nk = S.J[H.id.neck], ids = new Set([H.id.head, H.id.jaw]), head = [], body = [], cz = hd.z + .012 * k;
  H.first.forEach((v, i) => { let w = 0; for (let j = 0; j < 4; j++) if (ids.has(H.A.bone[v * 4 + j])) w += H.A.weight[v * 4 + j] / 255; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (w > .5) head.push([Math.atan2(x, z - cz), y, Math.hypot(x, z - cz)]); else if (armShare(v) < .5 && y > nk.y - .5 * k && z > nk.z - .03) body.push([x, y, z]); });
  return { cz,
    skull(a, y) { let s = 0, r = 0; for (const [A, Y, R] of head) { const d = ((A - a) / .12) ** 2 + ((Y - y) / (.010 * k)) ** 2; if (d > 9) continue; const w = Math.exp(-d); s += w; r += w * R; } return s > 1e-4 ? r / s : .085 * k; },
    chest(x, y) { let b = -9; for (const [X, Y, Z] of body) { const d = Math.hypot(X - x, Y - y); if (d < .032 * k && Z > b) b = Z; } return b < -8 ? nk.z : b; } };
}
// Thin, tapering cords in one mesh. Each is { p: points, r: thickness, c: shade }. hold(y) says how much of a point belongs to the head.
function strands(L, sides, hold) {
  const p = [], n = [], u = [], si = [], sw = [], ix = [], col = [], t = new V3(), a = new V3(), b = new V3(), q = new V3(), hb = H.id.head, cb = H.id.chest;
  for (const s of L) { const N = s.p.length, base = p.length / 3; a.set(0, 0, 1);
    for (let i = 0; i < N; i++) { t.copy(s.p[Math.min(N - 1, i + 1)]).sub(s.p[Math.max(0, i - 1)]).normalize(); b.crossVectors(t, a).normalize(); a.crossVectors(b, t).normalize(); const f = i / (N - 1), r = s.r * (f < .12 ? .5 + f * 4.2 : 1 - .8 * ((f - .12) / .88) ** 2), h = hold(s.p[i].y);
      for (let j = 0; j < sides; j++) { const g = j / sides * Math.PI * 2; q.copy(a).multiplyScalar(Math.cos(g)).addScaledVector(b, Math.sin(g)); n.push(q.x, q.y, q.z); p.push(s.p[i].x + q.x * r, s.p[i].y + q.y * r, s.p[i].z + q.z * r); u.push(j / sides, f); col.push(s.c, s.c, s.c); si.push(hb, cb, 0, 0); sw.push(h, 1 - h, 0, 0); if (i) { const A = base + (i - 1) * sides + j, B = base + (i - 1) * sides + (j + 1) % sides; ix.push(A, B, A + sides, B, B + sides, A + sides); } } } }
  const g = geo(p, n, u, si, sw, ix); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
// A knit design of her own: diamonds, zigzags and small stars in white on red.
const knit = () => canvasTex(512, 512, (g, w) => {
  const n = 64, c = w / n, white = (x, y) => { const X = ((x % 32) + 32) % 32, d = Math.abs(X - 15.5), Y = y % 64; if (Y < 30) { const e = d + Math.abs(Y - 14.5); return e < 3 || e > 5 && e < 8 || e > 11 && e < 14; } if (Y < 33) return false; if (Y < 41) return Math.abs((X % 8) - 4) + 33 === Y || Math.abs((X % 8) - 4) + 35 === Y; if (Y < 44) return false; if (Y < 46) return true; if (Y < 58) { const q = X % 16 - 7.5, r = Y - 51.5; return Math.abs(q) < 1 && Math.abs(r) < 5 || Math.abs(r) < 1 && Math.abs(q) < 5 || Math.abs(Math.abs(q) - Math.abs(r)) < 1 && Math.abs(q) < 4; } return Y > 60 && Y < 63; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = white(x, y); g.fillStyle = o ? '#efe8dc' : '#b3202b'; g.fillRect(x * c, y * c, c + 1, c + 1); g.strokeStyle = o ? 'rgba(120,90,80,.28)' : 'rgba(50,0,5,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x * c, y * c); g.lineTo((x + .5) * c, (y + .9) * c); g.lineTo((x + 1) * c, y * c); g.stroke(); }
});
const fleece = () => canvasTex(256, 256, (g, w) => { const r = rng(7); g.fillStyle = '#eee9de'; g.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { const v = r() < .5; g.strokeStyle = v ? 'rgba(255,255,255,.5)' : 'rgba(150,138,120,.30)'; g.lineWidth = 1 + r() * 2; g.beginPath(); g.arc(r() * w, r() * w, 2 + r() * 5, r() * 6, r() * 6 + 2.4); g.stroke(); } });

/** Call after closeup(p) and the face. Returns { update(dt) } for the hair that trails. */
export function finish(p, face, { hair = '#4b3225' } = {}) {
  const S = p.S, k = S.tall, T = p.part, E = face.m.eye, ey = E.L.y, F = surface(S), nk = S.J[H.id.neck], sh = S.J[H.id.uarmL].y;
  const sp = trailing(k, sh);
  // ---------- straight jeans: the cloth is taken in at the knee and the calf, around the bone. The skin that clothes cover all the way round is left out, so it never shows through ----------
  { const g = T.pants.geometry = T.pants.geometry.clone(), A = g.attributes.position, K = S.J[H.id.shinL], B = S.J[H.id.footL], U = S.J[H.id.thighL]; for (let i = 0; i < A.count; i++) { const y = A.getY(i), x = A.getX(i); if (y > U.y - .06 * k) continue; const e = x < 0 ? -1 : 1, t = y > K.y ? clamp((U.y - y) / (U.y - K.y)) : 1 + clamp((K.y - y) / (K.y - B.y)), a = t < 1 ? U : K, b = t < 1 ? K : B, f = t < 1 ? t : t - 1, cx = e * lerp(a.x, b.x, f), cz = lerp(a.z, b.z, f), w = 1 - .20 * smooth(.25, .95, t) * smooth(1.7, 1.25, t); A.setX(i, cx + (x - cx) * w); A.setZ(i, cz + (A.getZ(i) - cz) * lerp(1, w, .7)); } g.computeBoundingSphere();
    const q = T.face.geometry = T.face.geometry.clone(), P = q.attributes.position, I = q.index.array, sk = q.attributes.skinIndex, sw = q.attributes.skinWeight, limb = new Set(H.names.map((n, i) => /^(uarm|farm|fartw|hand|f\d)/.test(n) ? i : -1)), hid = i => { let a = 0; for (let j = 0; j < 4; j++) if (limb.has(sk.getComponent(i, j))) a += sw.getComponent(i, j); return a < .02 && P.getY(i) < nk.y - .16 * k && P.getY(i) > B.y + .02; }, keep = []; for (let t = 0; t < I.length; t += 3) if (!(hid(I[t]) && hid(I[t + 1]) && hid(I[t + 2]))) keep.push(I[t], I[t + 1], I[t + 2]); q.setIndex(keep); }
  // ---------- jacket ----------
  const open = y => (.046 + .026 * smooth(sh - .05 * k, sh - .5 * k, y)) * k, neck = q => q[1] > nk.y - .07 * k ? Math.hypot(q[0], (q[2] - nk.z - .01 * k) * .9) - .064 * k : 1, front = q => q[2] > nk.z - .005 * k, arm = (q, e) => { const s = q[0] > 0 ? 'L' : 'R', a = S.J[H.id['uarm' + s]], b = S.J[H.id['hand' + s]], d = b.clone().sub(a), l = d.length(), v = new V3(...q).sub(a), t = v.dot(d) / l; return [(q[2] - a.z) * 3.4 + e, t * 3.4]; };
  const uv = (w, q) => w[0] === 's' ? arm(q, .5) : [(w === 'b' ? .5 : 0) + q[0] * 3.4, q[1] * 3.4], tex = knit(), wool = fleece(); tex.wrapS = tex.wrapT = wool.wrapS = wool.wrapT = THREE.RepeatWrapping;
  T.knit = skinned(p, fit(S, 'jacket', { push: .004, uv, cut: (q, v) => Math.min(nk.y + .004 * k - q[1], neck(q), front(q) && armShare(v) < .5 ? Math.abs(q[0]) - open(q[1]) : 1) }), fabric({ map: tex }, null, 'n_jacket', .7));
  T.fleece = skinned(p, fit(S, 'jacket', { push: q => .012 + .003 * Math.sin(q[0] * 310) * Math.sin(q[1] * 290 + q[2] * 330), uv: (w, q) => [q[0] * 9 + q[2] * 6, q[1] * 9], cut: (q, v) => { if (armShare(v) > .6) return -1; const e = front(q) ? .027 * k - Math.abs(Math.abs(q[0]) - open(q[1]) - .023 * k) : -1, n = -1, cutout = front(q) ? Math.abs(q[0]) - open(q[1]) + .004 * k : 1; return Math.min(Math.max(e, n), cutout, nk.y - .045 * k - q[1]); } }), new THREE.MeshStandardMaterial({ map: wool, roughness: 1, side: THREE.DoubleSide }));
  { const pts = [], low = nk.y - .095 * k, x0 = open(low) + .020 * k; for (const s of [-1, 1]) pts.push([new V3(s * x0, low, F.chest(x0, low) + .002 * k), new V3(s * .070 * k, nk.y - .030 * k, F.chest(.07 * k, nk.y - .030 * k) + .008 * k)]); const ring = [-2.0, -2.5, Math.PI, 2.5, 2.0].map(a => new V3(Math.sin(a) * .086 * k, nk.y + (.038 + .018 * -Math.cos(a)) * k, nk.z + (.004 + Math.cos(a) * .078) * k)); // the collar lies around the neck and runs down into both edges
    const c = new THREE.CatmullRomCurve3([...pts[0], new V3(-.100 * k, nk.y + .016 * k, nk.z + .030 * k), ...ring, new V3(.100 * k, nk.y + .016 * k, nk.z + .030 * k), ...pts[1].reverse()]), g = new THREE.TubeGeometry(c, 90, .021 * k, 14), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, W = new Float32Array(P.count * 4), I = new Uint16Array(P.count * 4);
    for (let i = 0; i < P.count; i++) { const b = .0026 * k * Math.sin(P.getX(i) * 330) * Math.sin(P.getY(i) * 310 + P.getZ(i) * 290); P.setXYZ(i, P.getX(i) + N.getX(i) * b, P.getY(i) + N.getY(i) * b, P.getZ(i) + N.getZ(i) * b); U.setXY(i, U.getX(i) * 6, U.getY(i) * 1.4); W[i * 4] = 1; I[i * 4] = H.id.chest; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); g.computeVertexNormals(); T.collar = skinned(p, g, T.fleece.material); }
  // ---------- a thin chain ----------
  { const pts = [], n = 28; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, x = t * .050 * k, y = nk.y + .012 * k - (1 - Math.abs(t) ** 1.25) * .115 * k; pts.push(new V3(x, y, F.chest(x, y) + .0045 * k)); } const c = new THREE.CatmullRomCurve3(pts).getPoints(60), g = strands([{ p: c, r: .0011 * k, c: 1 }], 5, () => 0); T.chain = skinned(p, g, new THREE.MeshStandardMaterial({ color: 0xd8b25a, metalness: .9, roughness: .28 })); T.chain.castShadow = false; }
  const comb = o => oneHair(p, { color: hair, ey, cz: F.cz, over: [T.knit, T.fleece, T.collar], sp, sh, ...o }); comb(); // last, so it lies on the coat and the collar
  let was = null; const v = new V3(), old = new V3(); sp.still = calm();
  return { comb, update(dt) { const o = p.root.position, a = p.yaw; if (!dt) return; if (was) { v.set(p.x - was[0], o.y - was[1], p.z - was[2]).divideScalar(dt); if (v.length() < 12) { const dx = old.x - v.x, dz = old.z - v.z, c = Math.cos(a), s = Math.sin(a), w = clamp(Math.atan2(Math.sin(was[3] - a), Math.cos(was[3] - a)) / dt, -6, 6); sp.shove([(dx * c - dz * s) * .25 + w * .010, (old.y - v.y) * .12, (dx * s + dz * c) * .25]); old.copy(v); } else old.set(0, 0, 0); } was = [p.x, o.y, p.z, a]; sp.advance(dt); } };
}
const trailing = (k, sh) => new Springs({ at: [[-.09, .02], [-.09, -.14], [.09, .02], [.09, -.14]].map(([x, y]) => [x * k, sh + y * k, .1 * k]), reach: .12 * k, links: [[0, 1], [2, 3]], hz: 1.5, zeta: .28, couple: .5, limit: .028 * k, step: 1 / 120, wind: { push: [0, 0, 0], flutter: [.003, 0, .003], rate: 2.2, lag: [1, 1, 0] } });

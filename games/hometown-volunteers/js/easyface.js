// How a face sits when nobody asks anything of it. The body model's own resting face is stern: low inner brows and mouth corners that sag.
// Here the brows rest, the corners come up a touch, and a child gets a child's head. Brows, lashes, beard and hair follow, since they are fitted to this shape.
import * as THREE from 'three';
import { H, normals } from './human.js';
import { smooth } from './util.js';
import { womanly } from './figure.js';
const bell = (d, w) => Math.exp(-((d / w) ** 2));
export function easy(S, look) {
  if (look.tall < .85) return child(S); const woman = (look.shape?.female || 0) > .5; if (woman) womanly(S, .6, .25 + .5 * (look.shape.heavy || 0), .05, .8); // the body model's women have a man's brow and jaw
  const P = S.P, k = S.tall, hd = S.J[H.id.head], A = H.A; let ly = 0, n = 0, wide = 0, lz = -9, by = 0, bn = 0;
  H.first.forEach((v, i) => { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (A.lips[v] > 150) { ly += y; n++; wide = Math.max(wide, Math.abs(x)); lz = Math.max(lz, z); } if (A.brow[v] > 150) { by += y; bn++; } }); if (!n || !bn) return S; ly /= n; by /= bn; const w = wide / k;
  for (let i = 0; i < P.length; i += 3) { const x = P[i], X = Math.abs(x) / k, s = Math.sign(x), z = P[i + 2]; if (z < hd.z || P[i + 1] < ly - .08 * k || P[i + 1] > by + .06 * k) continue; const front = smooth(hd.z + .01 * k, hd.z + .05 * k, z), up = (P[i + 1] - ly) / k, b = (P[i + 1] - by) / k;
    const inner = bell(X - .015, .017) * bell(b, .015), ridge = bell(X - .026, .03) * bell(b + .002, .011), corner = (X < w ? (X / w) ** 2.3 : bell(X - w, .014)) * bell(up, .014), cheek = bell(X - w - .016, .016) * bell(up - .027, .016);
    P[i] += s * k * front * (.0022 * inner + .0010 * corner); P[i + 1] += k * front * (.0042 * inner + .0012 * ridge + (woman ? -.0016 : .0027) * corner + .0016 * cheek); P[i + 2] += k * front * (-.0022 * ridge - .0007 * corner + .0016 * cheek); }
  S.N = normals(P, H.skin); return S;
}
// Ten years old: the head is nearly grown while the body is not, the jaw is small, the neck and shoulders narrow.
function child(S) {
  womanly(S, .85, .6, .16, 1.1); const P = S.P, k = S.tall, hd = S.J[H.id.head], ids = new Set(['head', 'jaw'].map(b => H.id[b])), share = v => { let s = 0; for (let j = 0; j < 4; j++) if (ids.has(H.A.bone[v * 4 + j])) s += H.A.weight[v * 4 + j]; return s / 255; }, y0 = hd.y - .03 * k, z0 = hd.z - .01 * k;
  let ly = 0, n = 0, wide = 0, lz = -9; H.first.forEach((v, i) => { if (H.A.lips[v] > 150) { ly += P[i * 3 + 1]; n++; wide = Math.max(wide, Math.abs(P[i * 3])); lz = Math.max(lz, P[i * 3 + 2]); } }); ly /= n || 1; for (let i = 0; i < P.length; i += 3) { const X = Math.abs(P[i]) / k, W = wide / k; if (P[i + 2] > lz - .05 * k) P[i + 1] -= k * .0042 * (X < W ? (X / W) ** 2 : bell(X - W, .014)) * bell((P[i + 1] - ly) / k, .013); } // the softer face above smiles more than a resting one does
  H.first.forEach((v, i) => { const w = share(v), j = i * 3; if (w > .001) { const g = 1 + .12 * w; P[j] *= g; P[j + 1] = y0 + (P[j + 1] - y0) * g; P[j + 2] = z0 + (P[j + 2] - z0) * g; } });
  S.J[H.id.jaw].sub(new THREE.Vector3(0, y0, z0)).multiplyScalar(1.12).add(new THREE.Vector3(0, y0, z0)); S.N = normals(P, H.skin); return S;
}

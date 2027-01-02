// The frame under the player's body, built from the bones out: hips no wider than the shoulders, thigh bones under the hips, and knees and
// feet in one line below them. The body model came with its legs set wide, so people stood with their feet apart and a woman's hips were
// wider than her shoulders. Bones and skin move together, so clothes, walking and kneeling follow by themselves.
import * as THREE from 'three';
import { H, normals, armShare } from './human.js';
import { clamp, lerp, smooth } from './util.js';
const V3 = THREE.Vector3, LOW = ['thigh', 'shin', 'foot', 'toe'];
/** How wide this body is, across the shoulders with the arms down and across the hips, in meters. */
export function widths(S) {
  const J = q => S.J[H.id[q]], k = S.tall, a = J('uarmL'), d = J('farmL').clone().sub(a).normalize(), p = new V3(); let arm = 0, hips = 0; for (let i = 0; i < H.wn; i++) { if (!H.near[i].length) continue; const x = S.P[i * 3], y = S.P[i * 3 + 1], s = armShare(H.first[i]); if (s < .1 && Math.abs(y - J('thighL').y) < .07 * k) hips = Math.max(hips, Math.abs(x)); if (s > .6 && x > 0) { p.set(x, y, S.P[i * 3 + 2]).sub(a); const t = p.dot(d); if (t > .04 * k && t < .10 * k) arm = Math.max(arm, p.addScaledVector(d, -t).length()); } }
  return { shoulders: 2 * (a.x + arm * .86), hips: 2 * hips };
}
export function frame(S, L) {
  const s = L.shape || {}, woman = clamp(s.female || 0), fat = clamp((s.heavy || 0) * .5 + (s.full || 0) * .5), P = S.P, J = S.J, id = H.id, k = S.tall, w = widths(S), most = w.shoulders * lerp(.90, .98, Math.max(woman, fat)), skin = clamp(most / w.hips, .80, 1), bone = Math.min(skin, lerp(.85, .95, fat)), waist = J[id.spine1].y, low = new Map(); for (const b of LOW) for (const e of 'LR') low.set(id[b + e], e);
  const old = {}, now = {}, q = new V3(), c = new V3(), e = new V3(); for (const u of 'LR') { old[u] = LOW.slice(0, 3).map(b => J[id[b + u]].clone()); const t = old[u][0].x; now[u] = old[u].map((v, i) => v.clone().setX(t * bone + (v.x - t) * [0, 1, 1][i])); }
  const along = (B, x, y, z) => { q.set(x, y, z); let best = 9, at = null; for (let i = 0; i < 2; i++) { e.copy(B[i + 1]).sub(B[i]); const t = clamp(c.copy(q).sub(B[i]).dot(e) / e.lengthSq()); c.copy(B[i]).addScaledVector(e, t); const r = c.distanceTo(q); if (r < best) { best = r; at = [c.x, i, t]; } } return at; };
  const room = .003 * k, leg = (x, y, z, u) => { const [cx, i, t] = along(old[u], x, y, z), N = now[u], nx = lerp(N[i].x, N[i + 1].x, t), f = lerp(Math.min(lerp(.90, .96, fat), skin), 1, smooth(.25, 1.1, i + t)), e = u === 'L' ? 1 : -1, v = (nx + (x - cx) * f) * e; return (v < room * 2 ? room * (1 + Math.tanh((v - room * 2) / (room * 4))) + Math.max(0, v - room) * .5 : v) * e; }; // the insides of the thighs may touch, never cross
  H.first.forEach((v, i) => { let l = 0, r = 0; for (let j = 0; j < 4; j++) { const u = low.get(H.A.bone[v * 4 + j]), g = H.A.weight[v * 4 + j] / 255; if (u === 'L') l += g; else if (u) r += g; } const j = i * 3, x = P[j], y = P[j + 1], z = P[j + 2]; if (armShare(v) > .5) return; const t = l + r, trunk = x * lerp(skin, 1, smooth(waist - .03 * k, waist + .13 * k, y)); P[j] = t > .01 ? lerp(trunk, ((l ? leg(x, y, z, 'L') * l : 0) + (r ? leg(x, y, z, 'R') * r : 0)) / t, Math.min(1, t)) : lerp(trunk, x, armShare(v) * 2); });
  for (const u of 'LR') { const dx = now[u][2].x - old[u][2].x; LOW.slice(0, 3).forEach((b, i) => { J[id[b + u]].x = now[u][i].x; }); J[id['toe' + u]].x += dx; } S.narrow = bone; S.N = normals(P, H.skin); return S;
}

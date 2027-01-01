// A kind, older face for somebody you meet up close: thin brows, even skin, light smile lines and a smile that is the same on both sides.
import * as THREE from 'three';
import { Face } from './face.js';
import { clamp, smooth } from './util.js';
import { shape } from './wardrobe.js';
import { H, normals } from './human.js';
import { womanly } from './figure.js';

const bell = (d, w) => Math.exp(-((d / w) ** 2)), JAW = 0, SMILE = 3;
// Brows: each slice is pulled toward its own middle, so the arch stays and the brow gets thinner.
function brows(q, color, thin = .6, opacity = .78) {
  const g = q.geometry = q.geometry.clone(), A = g.attributes.position, S = new Map(), at = i => Math.round(A.getX(i) / .004);
  for (let i = 0; i < A.count; i++) { const k = at(i), y = A.getY(i), s = S.get(k); if (!s) S.set(k, [y, y]); else { s[0] = Math.min(s[0], y); s[1] = Math.max(s[1], y); } }
  const mid = k => { let t = 0, n = 0; for (let j = -1; j < 2; j++) { const s = S.get(k + j); if (s) { t += (s[0] + s[1]) / 2; n++; } } return t / n; };
  for (let i = 0; i < A.count; i++) { const c = mid(at(i)); A.setY(i, c + (A.getY(i) - c) * thin + .0015); }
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
  float t = (q.y - uKLip.y) / k, x = q.x / k, fold = mix(uKLip.x / k + .0125, .0175, pow(clamp(t / .030, 0., 1.), .8)); line += exp(-pow((x - fold) / .0016, 2.)) * smoothstep(-.006, .004, t) * smoothstep(.034, .024, t) * .55;
  float rise = x / (uKLip.x / k), lt = t - .0035 * rise * rise, rose = (lt > 0. ? smoothstep(.0085 - .005 * rise, .0045 - .004 * rise, lt) : smoothstep(-.0105, -.0065, lt)) * smoothstep(1.06, .88, rise) * smoothstep(uKLip.z - .03 * k, uKLip.z - .012 * k, q.z);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.94, .68, .67), rose * .8);
  diffuseColor.rgb *= 1. - vec3(.55, .80, .85) * line * front * uCalm.y; }`);
  }; m.customProgramCacheKey = () => 'kind' + k0; q.material = m;
}
// Smile: the whole cheek lifts with the corners, so nothing pinches beside the mouth.
function smile(g, m) {
  const P = g.attributes.position, A = g.morphAttributes.position[SMILE], w = m.wide / m.k;
  for (let i = 0; i < P.count; i++) {
    const X = Math.abs(P.getX(i)) / m.k, s = Math.sign(P.getX(i)), y = (P.getY(i) - m.lip) / m.k, z = P.getZ(i); if (z < m.lipZ - .07) { A.setXYZ(i, 0, 0, 0); continue; }
    const back = smooth(m.lipZ - .07, m.lipZ - .045, z), corner = (X < w ? smooth(0, 1, X / w) ** 1.5 : bell(X - w, .021)) * bell(y, y > 0 ? .022 : .016), cheek = bell(X - w - .014, .019) * bell(y - .030, .019), lid = bell(X - m.eye.L.x / m.k, .015) * bell(P.getY(i) / m.k - m.eye.L.y / m.k + .0135, .0055);
    A.setXYZ(i, s * corner * .0042 * m.k * back, (corner * .0046 + cheek * .0032 + lid * .0008) * m.k * back, (cheek * .0036 - corner * .0022) * m.k * back);
  }
  A.needsUpdate = true; const J = g.morphAttributes.position[JAW]; for (let i = 0; i < J.array.length; i++) J.array[i] *= .72; J.needsUpdate = true; // she talks softly
}
const done = new WeakSet();
/** Call before the person is made: a softer jaw and a finer nose. Everything worn on the head is then cut to fit. rest: how far the mouth corners settle back, so the smile comes from the face and not from the bones. thin: a longer, narrower head with a slim jaw, 0 to 1. */
export function soften(look, n = 1, rest = .005, thin = 0) {
  const S = shape(look); if (done.has(S)) return look; done.add(S); womanly(S, n); const [ly, lw, k] = S.mouth, P = S.P, E = S.J[H.id.head].z;
  H.first.forEach((v, i) => { const j = i * 3, X = Math.abs(P[j]), up = (P[j + 1] - ly) / k; if (P[j + 2] < E || Math.abs(up) > .05) return; P[j + 1] -= rest * k * smooth(.10, 1.25, X / lw) * smooth(.050, .030, X / k) * bell(up, .015); });
  if (thin) { const ids = ['head', 'jaw'].map(b => H.id[b]); H.first.forEach((v, i) => { let w = 0; for (let j = 0; j < 4; j++) if (ids.includes(H.A.bone[v * 4 + j])) w += H.A.weight[v * 4 + j] / 255; if (w < .02) return; const j = i * 3, X = Math.abs(P[j]) / k, up = (P[j + 1] - ly) / k, f = thin * w;
    const low = smooth(.060, -.020, up), chin = smooth(-.008, -.045, up) * smooth(E, E + .05 * k, P[j + 2]);
    P[j] *= 1 - f * (.085 * smooth(.022, .065, X) + .125 * low * smooth(.018, .050, X) + .06 * chin); // narrower everywhere but the eyes and mouth, most of all at the jaw
    P[j + 1] -= f * .0075 * chin * k; P[j + 1] += f * .006 * smooth(.09, .17, up) * k; }); } // and a little longer
  S.N = normals(P, H.skin); return look;
}
/** Call after closeup(p). Returns the moving face. */
export function gentle(p, { brow = '#4a3526', thin, hair, calm = .5, lines = .3 } = {}) {
  const T = p.part, eye = { value: new THREE.Vector4() }, lip = { value: new THREE.Vector4() }; if (T.brow) brows(T.brow, brow, thin, hair);
  skin(T.face, { uKEye: eye, uKLip: lip, uCalm: { value: new THREE.Vector3(calm, clamp(lines), 0) } });
  const f = new Face(p), m = f.m; eye.value.set(m.eye.L.x, m.eye.L.y, m.eye.L.z, m.r); lip.value.set(m.wide, m.lip, m.lipZ, m.k); smile(T.face.geometry, m); return f;
}

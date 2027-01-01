// Modeled hair, clothes, shoes and eyes that fit any body. Every point is tied to the closest spot on the skin, so the
// same shirt follows a tall, heavy or old person. Models and skin photos: MakeHuman bundled assets (CC0). Built by tools/wear.py.
import * as THREE from 'three';
import { clamp, LITE, smooth } from './util.js';
import { H, geo, armShare } from './human.js';
const V3 = THREE.Vector3, W = {}, pics = new Map(), wait = [];
export async function loadWear(base) {
  const get = async (u, k) => { const r = await fetch(base + u); if (!r.ok) throw new Error('Could not load ' + u); return r.json(); }, [M, [t]] = await Promise.all([get('wear.json'), get('wear.data.json')]), b = Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer, T = { int16: Int16Array, uint16: Uint16Array, uint8: Uint8Array };
  for (const [k, a] of Object.entries(M.arrays)) W[k] = new T[a.t](b, a.o, a.n); W.items = M.items; W.base = base;
}
// Pictures load once and are shared. pictures() waits for the ones already asked for.
const BIG = /^(skin_|hair_(bob02|long01|ponytail01|short02|short04)$|n_(ftee|jacket|plaid|shirt|tee)$|s_(ftee|jacket|over|shirt|tee)$)/; // these also come in half size
export function pic(n, color = true, channel = 0) { const k = n + channel; if (!pics.has(k)) { let done; wait.push(new Promise(r => { done = r; })); const t = new THREE.TextureLoader().load(`${W.base}tex/${LITE && BIG.test(n) ? 's/' : ''}${n}.webp`, done, undefined, done); t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.channel = channel; t.anisotropy = 8; pics.set(k, t); } return pics.get(k); }
export const pictures = () => Promise.all(wait);

// Skin points that a set of clothes covers. keep(p) can uncover some again, such as forearms under short sleeves.
export function covered(S, names, keep) { const out = new Uint8Array(H.n); for (const n of names) { const h = W[n + '_h']; if (!h) continue; for (let i = 0; i < H.n; i++) if (h[i >> 3] & (128 >> (i & 7))) out[i] = 1; } if (keep) for (let i = 0; i < H.n; i++) if (out[i]) { const a = H.weld[i] * 3; if (keep([S.P[a], S.P[a + 1], S.P[a + 2]], i)) out[i] = 0; } return out; }

// o.push: how far to stand off the body, number or function of the point. o.uv(role, point, normal): paint placement; role is f, b, sL or sR.
// o.cut(point, skinVertex): trims where it goes below zero. o.shape(point): last say on where a point sits. o.head: rides the head alone.
export function fit(S, name, o = {}) {
  const P0 = W[name + '_p'], T = W[name + '_t'], B = W[name + '_w'], V = W[name + '_v'], U = W[name + '_u'], I = W[name + '_i'], n = P0.length / 3, k = 1 / H.B.scale, P = new Float32Array(P0.length), q = [0, 0, 0], w = [0, 0, 0], A = H.A, own = new Uint16Array(n);
  for (let i = 0; i < n; i++) { w[0] = B[i * 2] / 255; w[1] = B[i * 2 + 1] / 255; w[2] = Math.max(0, 1 - w[0] - w[1]); own[i] = T[i * 3 + (w[0] >= w[1] && w[0] >= w[2] ? 0 : w[1] >= w[2] ? 1 : 2)]; for (let a = 0; a < 3; a++) { let d = 0; for (let j = 0; j < 3; j++) { const v = T[i * 3 + j]; d += w[j] * (S.P[H.weld[v] * 3 + a] - A.pos[v * 3 + a] * k * S.tall); } P[i * 3 + a] = P0[i * 3 + a] * k * S.tall + d; } }
  const norm = () => { const N = new Float32Array(P.length); for (let i = 0; i < I.length; i += 3) { const a = V[I[i]] * 3, b = V[I[i + 1]] * 3, c = V[I[i + 2]] * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], X = P[c] - P[a], Y = P[c + 1] - P[a + 1], Z = P[c + 2] - P[a + 2], nx = y * Z - z * Y, ny = z * X - x * Z, nz = x * Y - y * X; for (const v of [a, b, c]) { N[v] += nx; N[v + 1] += ny; N[v + 2] += nz; } } for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; };
  let N = norm(); const flat = Float32Array.from(P); if (o.push) { for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) q[a] = P[i * 3 + a]; const d = typeof o.push === 'function' ? o.push(q, own[i]) : o.push; for (let a = 0; a < 3; a++) P[i * 3 + a] += N[i * 3 + a] * d; } } if (o.shape) for (let i = 0; i < n; i++) { const r = o.shape([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); for (let a = 0; a < 3; a++) P[i * 3 + a] = r[a]; } if (o.push || o.shape) N = norm();
  const p = [], nn = [], uv = [], uv1 = [], si = [], sw = [], ix = [], seen = new Map(), hb = H.id.head;
  const bones = i => { if (o.head) return [[hb, 1]]; const m = {}; for (let j = 0; j < 3; j++) { const v = T[i * 3 + j], x = j === 0 ? B[i * 2] / 255 : j === 1 ? B[i * 2 + 1] / 255 : Math.max(0, 1 - (B[i * 2] + B[i * 2 + 1]) / 255); for (let b = 0; b < 4; b++) { const g = A.weight[v * 4 + b]; if (g) m[A.bone[v * 4 + b]] = (m[A.bone[v * 4 + b]] || 0) + g / 255 * x; } } const L = Object.entries(m).map(([b, x]) => [+b, x]).sort((a, b) => b[1] - a[1]).slice(0, 4), s = L.reduce((a, b) => a + b[1], 0) || 1; return L.map(([b, x]) => [b, x / s]); };
  const corner = v => { const i = V[v]; return { k: v + '', i, f: [flat[i * 3], flat[i * 3 + 1], flat[i * 3 + 2]], p: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], n: [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], u: [U[v * 2] / 65535, U[v * 2 + 1] / 65535], b: bones(i) }; };
  const between = (x, y, t) => { const m = (f, g) => f.map((e, i) => e + (g[i] - e) * t), c = {}; for (const [i, g] of x.b) c[i] = (c[i] || 0) + g * (1 - t); for (const [i, g] of y.b) c[i] = (c[i] || 0) + g * t; const b = Object.entries(c).map(([i, g]) => [+i, g]).sort((a, d) => d[1] - a[1]).slice(0, 4), s = b.reduce((a, d) => a + d[1], 0); return { k: x.k < y.k ? x.k + '/' + y.k : y.k + '/' + x.k, i: x.i, f: m(x.f, y.f), p: m(x.p, y.p), n: m(x.n, y.n), u: m(x.u, y.u), b: b.map(([i, g]) => [i, g / s]) }; };
  const add = (r, c) => { const id = r + c.k; let j = seen.get(id); if (j === undefined) { j = p.length / 3; seen.set(id, j); p.push(...c.p); nn.push(...c.n); uv1.push(...c.u); uv.push(...(o.uv ? o.uv(r, c.f, c.n) : c.u)); for (let b = 0; b < 4; b++) { si.push(c.b[b]?.[0] || 0); sw.push(c.b[b]?.[1] || 0); } } ix.push(j); };
  const arm = i => armShare(own[i]), memo = new Map(), corn = v => { let c = memo.get(v); if (!c) memo.set(v, c = corner(v)); return c; };
  for (let i = 0; i < I.length; i += 3) { const C = [corn(I[i]), corn(I[i + 1]), corn(I[i + 2])]; let r = ''; if (o.uv) { const a = arm(C[0].i) + arm(C[1].i) + arm(C[2].i); r = a > 1.6 ? 's' + (C[0].p[0] > 0 ? 'L' : 'R') : C[0].n[2] + C[1].n[2] + C[2].n[2] >= 0 ? 'f' : 'b'; }
    if (!o.cut) { for (const c of C) add(r, c); continue; } const f = C.map(c => c.cut ??= o.cut(c.f, own[c.i])), up = f.filter(e => e >= 0).length; if (!up) continue; if (up === 3) { for (const c of C) add(r, c); continue; }
    const L = []; for (let e = 0; e < 3; e++) { const g = (e + 1) % 3; if (f[e] >= 0) L.push(C[e]); if (f[e] >= 0 !== f[g] >= 0) L.push(C[e].k < C[g].k ? between(C[e], C[g], f[e] / (f[e] - f[g])) : between(C[g], C[e], f[g] / (f[g] - f[e]))); } for (let e = 1; e < L.length - 1; e++) { add(r, L[0]); add(r, L[e]); add(r, L[e + 1]); } }
  const g = geo(p, nn, uv, si, sw, ix); g.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2)); return g;
}

// ---------- materials ----------
// Cloth: painted design on uv, the real garment's seams, folds and wear on uv1.
export function fabric(o, shade, normal, k = 1) {
  const m = new THREE.MeshStandardMaterial({ roughness: .93, side: THREE.DoubleSide, ...o }); if (shade) { m.aoMap = pic(shade, false, 1); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef USE_AOMAP\n diffuseColor.rgb *= pow( texture2D( aoMap, vAoMapUv ).rgb, vec3( 2.2 ) ) * 1.28;\n#endif').replace('#include <aomap_fragment>', ''); }; m.customProgramCacheKey = () => 'fabric'; } if (normal) { m.normalMap = pic(normal, false, 1); m.normalScale = new THREE.Vector2(k, k); } return m;
}
// Skin: light bleeds a little past the shadow edge and turns red there, which is what keeps a face from looking like plastic.
const WRAP = 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );';
export function skinMat(o) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: .52, specularIntensity: .62, sheen: .22, sheenRoughness: .45, sheenColor: new THREE.Color(0xffd9c4), ...o });
  m.onBeforeCompile = s => { const c = THREE.ShaderChunk.lights_physical_pars_fragment; s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', c.replace(WRAP, WRAP + '\n float skinNL = dot( geometryNormal, directLight.direction );').replace('reflectedLight.directDiffuse += irradiance *', 'vec3 bleed = clamp( ( vec3( skinNL ) + vec3( .34, .13, .07 ) ) / vec3( 1.34, 1.13, 1.07 ), 0., 1. ); bleed *= bleed * .35 + .65;\n reflectedLight.directDiffuse += bleed * directLight.color *')); }; m.customProgramCacheKey = () => 'skin'; return m;
}
// Eyes sit in the shade of the lid and lashes, and even a light iris is darker than the white around it.
export const eyeMat = map => { const m = new THREE.MeshPhysicalMaterial({ map, vertexColors: true, color: new THREE.Color(1.42, 1.42, 1.42), roughness: .12, clearcoat: 1, clearcoatRoughness: .03 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
 { vec3 e = diffuseColor.rgb; float hi = max( e.r, max( e.g, e.b ) ), lo = min( e.r, min( e.g, e.b ) ), cool = smoothstep( -.06, .10, ( e.b * .6 + e.g * .4 - e.r ) / max( hi, .01 ) ); diffuseColor.rgb = mix( e, mix( vec3( dot( e, vec3( .3, .5, .2 ) ) ), e, .72 ) * .52, cool ); }`); }; m.customProgramCacheKey = () => 'eye'; return m; };
export function lidded(g) { const P = g.attributes.position, lo = { 1: [9, 9], 0: [9, 9] }, hi = { 1: [-9, -9], 0: [-9, -9] }, C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const s = +(P.getX(i) > 0), p = [P.getX(i), P.getY(i)]; p.forEach((v, a) => { lo[s][a] = Math.min(lo[s][a], v); hi[s][a] = Math.max(hi[s][a], v); }); } for (let i = 0; i < P.count; i++) { const s = +(P.getX(i) > 0), r = (hi[s][1] - lo[s][1]) / 2, y = (P.getY(i) - (hi[s][1] + lo[s][1]) / 2) / r, x = Math.abs(P.getX(i) - (hi[s][0] + lo[s][0]) / 2) / r, v = 1 - .58 * smooth(.02, .46, y) - .18 * smooth(.3, .6, -y) - .25 * smooth(.55, .95, x); C.set([v, v * .985, v * .97], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; }
export const hairMat = (n, color) => { const t = pic('hair_' + n); return new THREE.MeshStandardMaterial({ map: t, color: new THREE.Color(color).multiplyScalar(1.9), alphaTest: .45, roughness: .58, side: THREE.DoubleSide }); };
const EYES = { eye_brown: [80, 45, 25], eye_brownlight: [130, 90, 50], eye_green: [80, 105, 75], eye_grey: [110, 120, 125], eye_lightblue: [90, 125, 145] };
export const eyePic = hex => { const c = [1, 3, 5].map(i => parseInt((hex || '#5b4630').slice(i, i + 2), 16)); return Object.entries(EYES).sort((a, b) => a[1].reduce((s, v, i) => s + (v - c[i]) ** 2, 0) - b[1].reduce((s, v, i) => s + (v - c[i]) ** 2, 0))[0][0]; };
const TONE = { l: [203, 154, 124], d: [118, 85, 66] };
// One of ten photographed skins, nudged toward the wanted tone.
export function skinOf(L) { const s = L.shape || {}, d = L.deep ?? (s.african || 0) > .4, f = (s.female || 0) > .5, o = s.old || 0, n = d ? (f ? (o > .55 ? 'ofd' : 'yfd') : o > .4 ? 'omd' : 'ymd') : (o > .6 ? 'o' : o > .28 ? 'm' : 'y') + (f ? 'f' : 'm'), want = new THREE.Color(L.skin || '#c99274'), have = new THREE.Color(...TONE[d ? 'd' : 'l'].map(v => v / 255)).convertSRGBToLinear(), c = new THREE.Color(...['r', 'g', 'b'].map(q => clamp(want[q] / have[q], .55, 1.5))); return { n: 'skin_' + n, c }; }
export { W as WEAR, smooth, V3 };

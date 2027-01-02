// Workout clothes for a jog round town: tops, bottoms, socks and shoes in any color, cut to the wearer's own body.
import * as THREE from 'three';
import { H, drape, sew, armShare, normals } from './human.js';
import { fit, covered, fabric, pic, skinOf } from './fitted.js';
import { once, folds, skinned } from './wardrobe.js';
import { covers } from './hero.js';
import { clamp, lerp, smooth } from './util.js';
const V3 = THREE.Vector3, col = c => new THREE.Color(c), val = value => ({ value });
const LEG = { skin_yf: [1.18, 1.38, 1.36], skin_mf: [1.12, 1.24, 1.22], skin_ym: [1.40, 1.62, 1.52], skin_mm: [1.2, 1.3, 1.26], skin_of: [1.07, 1.1, 1.1], skin_om: [1.08, 1.12, 1.09] };
export const WORKOUT = { on: 1, top: 'tee', topColor: '#2f7d5b', trim: '#f2f2ea', bottom: 'shorts', bottomColor: '#20242c', shoe: '#f2f2ea', sock: '#f2f2ea', head: 'none', headColor: '#e8604f' };

const smin = (a, b, r) => { const h = clamp(.5 + .5 * (b - a) / r); return b * (1 - h) + a * h - r * h * (1 - h); }, smax = (a, b, r) => -smin(-a, -b, r);
// Each piece is one signed number a point: above zero is cloth, below is skin. The same number trims the skin under it.
function pattern(S, W) {
  const J = n => S.J[H.id[n]], k = S.tall, sh = J('uarmL'), hip = J('thighL').y, knee = J('shinL').y, foot = J('footL').y, waist = J('spine1').y + .072 * k, hem = J('hips').y - .015 * k, neck = J('neck').y;
  const along = (p, m, n) => { const s = p[0] > 0 ? 'L' : 'R', a = J(m + s), d = new V3().subVectors(J(n + s), a); return ((p[0] - a.x) * d.x + (p[1] - a.y) * d.y + (p[2] - a.z) * d.z) / d.lengthSq(); };
  const lo = { shorts: lerp(hip, knee, .62), tights: foot + .135 * k }[W.bottom], sock = foot + { shorts: .125, tights: .139, pants: .10 }[W.bottom] * k, F = {};
  if (W.top === 'tank') F.top = (p, v, open) => { const x = Math.abs(p[0]) / k, y = (p[1] - sh.y) / k, z = (p[2] - sh.z) / k, f = smooth(-.03, .035, z), A = sh.x / k, nk = lerp(.030, -.052 + .055 * clamp(x / .075) ** 2, f), si = lerp(.060, .066, f), so = lerp(A - .024, A - .020, f), pit = lerp(-.085, -.062, smooth(-.03, .09, z)); return Math.min((.62 - armShare(v)) * .14 * k, smin(open ? 1 : (p[1] - hem) / k, smin(Math.min(smax(x - si, nk - y, .03), .10 - y), smax(so - x, pit - y, .04), .012), .008) * k); };
  // sleeves end part way down the upper arm on a T-shirt and at the wrist on the others; a jacket has a stand-up collar
  else { const tee = W.top === 'tee', up = (W.top === 'jacket' ? .040 : .012) * k; F.top = (p, v, open) => { const body = Math.min(open ? 1 : p[1] - hem, neck + .07 * k - p[1], smax(neck + up - Math.max(0, p[2] - .01) * (W.top === 'jacket' ? .1 : .55) - p[1], Math.abs(p[0]) - .070 * k, .01 * k)); return armShare(v) > .5 ? Math.min(body, tee ? (.74 - along(p, 'uarm', 'farm')) * .27 * k : (.95 - along(p, 'farm', 'hand')) * .26 * k) : body; }; }
  if (lo) F.legs = (p, v) => armShare(v) > .4 ? -.05 : Math.min(waist - p[1], p[1] - lo); F.sock = p => sock - p[1];
  // the light skin pictures are more tanned below the hip than on the arms; in shorts that shows, so the legs are brought back to match
  const tan = (p, L) => { const t = LEG[skinOf(L).n] || [1, 1, 1], u = smooth(hip + .02 * k, hip - .06 * k, p[1]) * .85; const s = p[0] > 0 ? 'L' : 'R', f = smooth(-.02, .03, p[2] - lerp(J('foot' + s).z, J('thigh' + s).z, clamp((p[1] - foot) / (hip - foot)))) * u; return t.map((c, i) => (1 + (c - 1) * u) * (1 + [0, .13, .2][i] * f)); };
  return { k, J, F, tan, waist, hem, lo, hip, knee, foot, sh, sock };
}
// Cloth that is cut here: the edges get a sewn band in the trim color, and the sides can carry a stripe.
function knit(base, trim, o = {}) {
  const key = 'wk' + base + trim + JSON.stringify(o); return once(key, () => { const m = new THREE.MeshStandardMaterial({ color: col(base), roughness: .82, side: THREE.DoubleSide, normalMap: folds('soft'), normalScale: new THREE.Vector2(o.fold ?? .25, o.fold ?? .25) }); m.userData.own = key;
    m.onBeforeCompile = s => { s.uniforms.uTrim = val(col(trim)); s.uniforms.uW = val(new THREE.Vector2(o.edge ?? .009, o.stripe ?? 0)); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aE;varying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=aE;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;uniform vec3 uTrim;uniform vec2 uW;').replace('#include <color_fragment>', `#include <color_fragment>
{float f=fwidth(vE.x)+1e-6,e=1.-smoothstep(uW.x-f,uW.x+f,vE.x),g=fwidth(vE.y)+1e-6;float st=uW.y>0.?1.-smoothstep(uW.y-g,uW.y+g,abs(vE.y)):0.;diffuseColor.rgb=mix(diffuseColor.rgb,uTrim,max(e,st*step(vE.z,.5)));float l=1.-smoothstep(.0006,.0006+f*1.5,abs(vE.x-uW.x-.0012));diffuseColor.rgb*=1.-.28*l*smoothstep(.003,.0004,f);}`); }; m.customProgramCacheKey = () => 'knit'; return m; });
}
// The sneaker's own picture, in the colors the runner picked.
const trainers = W => { const key = 'wkshoe' + W.shoe + W.sock + W.trim + W.bottomColor; return once(key, () => { const m = new THREE.MeshStandardMaterial({ map: pic('sneaker'), roughness: .66, side: THREE.DoubleSide }); m.userData.own = key; m.userData.plain = W.shoe; m.onBeforeCompile = s => { Object.assign(s.uniforms, { sA: val(col(W.shoe)), sB: val(col(W.bottomColor).lerp(col('#20242c'), .4)), sC: val(col(W.trim)), sS: val(col(W.sock)) });
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 sA,sB,sC,sS;').replace('#include <map_fragment>', `#include <map_fragment>
{vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.6,.1));if(vMapUv.x>.765&&vMapUv.y<.15)c=sS*(.62+1.25*l);else{float g=smoothstep(.02,.08,c.g-max(c.r,c.b)),d=1.-smoothstep(.03,.16,l);c=mix(mix(sA*l*1.45,sB*(.55+l*9.),d),sC*(.35+1.8*l),g);}diffuseColor.rgb=c;}`); }; m.customProgramCacheKey = () => 'trainer'; return m; }); };

// Evens out draped cloth on the trunk. The surface is read as a map of how far it stands off the spine, by height and by
// direction, the map is blurred, and the cloth goes where the map says. The skin under it is not there, so it may sit deeper.
function even(D, on, y0, y1, rounds = 14) {
  const n = 40, h = .014, rows = Math.ceil((y1 - y0) / h) + 7, lo = y0 - 3 * h, P = Float32Array.from(D.P), R = new Float32Array(rows * n), C = new Float32Array(rows * n), Z = new Float32Array(rows), at = [], m = new Float32Array(H.wn);
  { const a = new Float32Array(rows).fill(9), b = new Float32Array(rows).fill(-9); for (let i = 0; i < H.wn; i++) { if (armShare(H.first[i]) > .5) continue; const r = Math.round((P[i * 3 + 1] - lo) / h); if (r >= 0 && r < rows) { a[r] = Math.min(a[r], P[i * 3 + 2]); b[r] = Math.max(b[r], P[i * 3 + 2]); } } for (let r = 0; r < rows; r++) Z[r] = a[r] < 9 ? (a[r] + b[r]) / 2 : NaN; for (let r = 1; r < rows; r++) if (isNaN(Z[r])) Z[r] = Z[r - 1]; for (let r = rows - 2; r >= 0; r--) if (isNaN(Z[r])) Z[r] = Z[r + 1]; for (let t = 0; t < 12; t++) for (let r = 1; r < rows - 1; r++) Z[r] = (Z[r - 1] + Z[r] * 2 + Z[r + 1]) / 4; }
  for (let i = 0; i < H.wn; i++) { const x = P[i * 3], y = P[i * 3 + 1], f = (y - lo) / h; if (f < 0 || f >= rows - 1 || armShare(H.first[i]) > .5) continue; const r = Math.floor(f), u = f - r, z = P[i * 3 + 2] - Z[r] * (1 - u) - Z[r + 1] * u, a = (Math.atan2(x, z) / 6.28319 + 1) % 1 * n, c = Math.floor(a), t = a - c, q = Math.hypot(x, z); for (const [p, w] of [[r * n + c % n, (1 - u) * (1 - t)], [r * n + (c + 1) % n, (1 - u) * t], [(r + 1) * n + c % n, u * (1 - t)], [(r + 1) * n + (c + 1) % n, u * t]]) { R[p] += q * w; C[p] += w; } at[i] = [r, u, c, t, q, x, z]; }
  for (let p = 0; p < R.length; p++) if (C[p] > .02) R[p] /= C[p], C[p] = 1; else R[p] = C[p] = 0; const blur = () => { const Q = R.slice(), K = C.slice(); for (let r = 0; r < rows; r++) for (let c = 0; c < n; c++) { let s = 0, w = 0; for (const [e, d, g] of [[0, 0, 2], [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1]]) { const y = r + e; if (y < 0 || y >= rows) continue; const p = y * n + (c + d + n) % n; s += Q[p] * K[p] * g; w += K[p] * g; } const p = r * n + c; if (w) R[p] = s / w, C[p] = 1; } }; for (let t = 0; t < rounds; t++) blur();
  at.forEach((o, i) => { const k = on([D.S.P[i * 3], D.S.P[i * 3 + 1], D.S.P[i * 3 + 2]], H.first[i]); if (k < .01) return; const [r, u, c, t, q, x, z] = o, v = (a, b) => R[a * n + b % n], w = (v(r, c) * (1 - t) + v(r, c + 1) * t) * (1 - u) + (v(r + 1, c) * (1 - t) + v(r + 1, c + 1) * t) * u, g = 1 + ((w + .003) / (q || 1) - 1) * k; P[i * 3] = x * g; P[i * 3 + 1] += (D.S.P[i * 3 + 1] - P[i * 3 + 1]) * k; P[i * 3 + 2] = (Z[r] * (1 - u) + Z[r + 1] * u) + z * g; });
  return { P, N: normals(P, H.skin), S: D.S };
}

/** What an outfit covers, and the skin that is left. G caches a shape for this body. */
export function workout(P, S, L, G) {
  const W = { ...WORKOUT, ...L.workout }, B = pattern(S, W), { k, J, F } = B, neckZof = J('spine2').z, pants = W.bottom === 'pants', id = 'wk' + W.top + W.bottom;
  // aE: how far to the sewn edge, how far off the side line (or the zip), and how much of a sleeve this is
  const zip = W.top === 'jacket', tail = (D, keys, f, legs) => { const g = sew(D, keys, (c, n) => n[2] >= 0 ? 'f' : 'b', (r, p) => [p[0] * 2.6, p[1] * 1.7], (p, v) => { const y = p[1], s = p[0] > 0 ? 'L' : 'R', t = J('thigh' + s), c = J('shin' + s), h = J('foot' + s), u = y > c.y ? clamp((y - c.y) / (t.y - c.y)) : clamp((y - h.y) / (c.y - h.y)), a = y > c.y ? c : h, b = y > c.y ? t : c; if (!legs) return [f(p, v), p[0], zip && p[2] > neckZof ? smooth(.3, .6, armShare(v)) : 1];
    return [legs === 'sock' ? 1 : f(p, v) + (y > B.hip ? 1 : 0), p[2] - lerp(a.z, b.z, u), Math.abs(p[0]) > Math.abs(lerp(a.x, b.x, u)) + .01 * k ? 0 : 1]; }, f); if (zip && !legs) { const a = g.attributes; for (let i = 0; i < a.color.count; i++) a.color.setY(i, a.position.getX(i)); } g.setAttribute('aE', g.attributes.color); g.deleteAttribute('color'); return g; };
  const lady = (L.shape?.female || 0) > .5; // follows her waist and chest instead of hanging straight from the high spots
  const T = {}, hide = once('hide' + id + JSON.stringify([L.shape, L.tall]), () => covered(S, ['shoe', ...(pants ? ['slacks'] : [])]));
  T.skin = { key: id, part: keys => sew({ P: S.P, N: S.N, S }, keys, (p, n, v) => v.every(q => hide[q]) || S.hero && covers(v) ? null : 'h', 'own', p => B.tan(p, L), (p, v) => (W.top === 'tank' && p[1] > B.waist ? .012 : .022) * k - Math.max(F.top?.(p, v) ?? -1, F.legs?.(p, v) ?? -1, F.sock(p))) };
  T.wear = () => { const T2 = {}, tuck = y => smooth(B.hem - .002 * k, B.hem + .022 * k, y),  loose = { tee: .0075, tank: .0060, long: .0070, jacket: .0135 }[W.top], shorts = W.bottom === 'shorts';
    // cloth hangs from the high spots: it is evened out over the whole trunk, and only its edges follow the skin
    T2.shirt = skinned(P, G(id + 'top', () => tail(even(drape(S, p => (loose + (pants ? .018 : .006) * smooth(B.waist + .03 * k, B.waist - .03 * k, p[1])) * k, lady ? 4 : 6, lady ? .25 : .8, B.hem, B.sh.y - .02 * k), (p, v) => (1 - smooth(.2, .55, armShare(v))) * smooth(.010 * k, .032 * k, F.top(p, v, 1)) * smooth(B.sh.y - .02 * k, B.sh.y - .07 * k, p[1]), B.hem - .02 * k, B.sh.y, lady ? 4 : 14), ['body', 'uparms', 'forearms', 'head'], F.top)), knit(W.topColor, W.trim, zip ? { edge: .010, stripe: .003, fold: .3 } : { edge: W.top === 'tee' ? .007 : .009 }));
    if (pants) T2.pants = skinned(P, G(id + 'legs', () => fit(S, 'slacks', { push: p => .003 + .004 * smooth(.5, .2, p[1]) - .040 * tuck(p[1]), cut: p => B.waist - .012 * k - p[1] })), solid(W.bottomColor, 's_shirt', 'n_shirt'));
    else { const D = G(id + 'legs', () => tail((drape(S, p => (shorts ? .0055 + .022 * smooth(B.hip + .06 * k, B.lo, p[1]) : .0030) * clamp((Math.abs(p[0]) + .015 * k) * 24, .3, 1) * k - .034 * k * tuck(p[1]), shorts ? 9 : 5, shorts ? .9 : .6, shorts ? B.hip - .03 * k : B.hip + .02 * k, B.waist + .02 * k)), ['body', 'shins', 'feet'], F.legs, 'legs')); T2.pants = skinned(P, D, knit(W.bottomColor, W.trim, shorts ? { edge: .010, stripe: .011, fold: .55 } : { edge: .004, stripe: .006, fold: .12 })); }
    T2.sock = skinned(P, G(id + 'sock', () => tail(drape(S, p => lerp(.0022, -.004, smooth(B.foot, B.foot - .03 * k, p[1])) * k, 3), ['shins', 'feet'], F.sock, 'sock')), knit(W.sock, W.trim, { edge: 0, fold: .1 }));
    T2.boot = skinned(P, G('shoesneaker', () => fit(S, 'sneaker')), trainers(W)); if (W.head === 'band') T2.hat = sweatband(P, S, G, W.headColor); return T2; };
  return T;
}
// A sweatband: a strip of the head itself, stood off over the hair, so it sits right on every head.
function sweatband(P, S, G, c) {
  const h = S.J[H.id.head], k = S.tall, y0 = h.y + .045 * k, z0 = h.z + .045 * k, at = p => (p[1] - y0) / k - .047 - .16 * (p[2] - z0) / k;
  const g = G('sweat', () => { const D = drape(S, p => (.0045 + .0135 * smooth(.085, .045, (p[2] - z0) / k)) * k * smooth(.022, .004, Math.abs(at(p))) + .001, 4); return sew(D, ['head'], () => 'h', (r, p) => [Math.atan2(p[0], p[2] - z0) * 3, p[1] * 12], null, p => Math.min(.0135 - at(p), at(p) + .0135) * k); });
  return skinned(P, g, once('sweat' + c, () => { const m = new THREE.MeshStandardMaterial({ color: col(c), roughness: .95, side: THREE.DoubleSide, normalMap: folds('soft'), normalScale: new THREE.Vector2(.3, .3) }); m.userData.own = 'sweat' + c; return m; }));
}
const solid = (c, shade, nrm) => { const key = 'wks' + c + shade + nrm; return once(key, () => { const m = fabric({ color: col(c) }, shade, nrm, 1.1); m.userData.own = key; return m; }); };

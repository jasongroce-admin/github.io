// Extra care for people who are looked at from arm's length: rounder shapes, skin with pores and fine lines, hair made of strands.
// Everyone in town is built from the same models. Only the ones you talk with get this, because it costs four times the points.
import * as THREE from 'three';
import { canvasTex, clamp, LITE } from './util.js';

const store = new Map(), once = (k, f) => { if (!store.has(k)) store.set(k, f()); return store.get(k); };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// Cuts every triangle in four and pulls the new points onto the curve that the normals describe, so outlines stop looking like polygons.
export function rounder(g, k = .75) {
  const src = g.attributes, I = g.index.array, n0 = src.position.count, edges = new Map(), pairs = [], out = [];
  const mid = (a, b) => { const id = a < b ? a * 4194304 + b : b * 4194304 + a; let m = edges.get(id); if (m === undefined) { m = n0 + pairs.length; edges.set(id, m); pairs.push(a < b ? [a, b] : [b, a]); } return m; };
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], x = mid(a, b), y = mid(b, c), z = mid(c, a); out.push(a, x, z, x, b, y, z, y, c, x, y, z); }
  const n = n0 + pairs.length, r = new THREE.BufferGeometry(), P = src.position.array, N = src.normal.array;
  for (const name of Object.keys(src)) {
    const A = src[name], s = A.itemSize, F = name === 'skinIndex' ? new Uint16Array(n * s) : new Float32Array(n * s); F.set(A.array.subarray(0, n0 * s)); r.setAttribute(name, new THREE.BufferAttribute(F, s)); if (name === 'skinIndex' || name === 'skinWeight') continue;
    pairs.forEach(([a, b], i) => { const o = (n0 + i) * s; for (let j = 0; j < s; j++) F[o + j] = (A.array[a * s + j] + A.array[b * s + j]) / 2; });
  }
  const Q = r.attributes.position.array, M = r.attributes.normal.array, SI = r.attributes.skinIndex.array, SW = r.attributes.skinWeight.array;
  pairs.forEach(([a, b], i) => {
    const o = (n0 + i) * 3, d = [0, 1, 2].map(j => (P[b * 3 + j] - P[a * 3 + j]) / 2); let da = 0, db = 0; for (let j = 0; j < 3; j++) { da += d[j] * N[a * 3 + j]; db -= d[j] * N[b * 3 + j]; } for (let j = 0; j < 3; j++) Q[o + j] -= k * (da * N[a * 3 + j] + db * N[b * 3 + j]) / 2; const l = Math.hypot(M[o], M[o + 1], M[o + 2]) || 1; for (let j = 0; j < 3; j++) M[o + j] /= l;
    const W = new Map(); for (const v of [a, b]) for (let j = 0; j < 4; j++) { const w = SW[v * 4 + j]; if (w) W.set(SI[v * 4 + j], (W.get(SI[v * 4 + j]) || 0) + w); } const L = [...W].sort((x, y) => y[1] - x[1]).slice(0, 4), t = L.reduce((q, e) => q + e[1], 0) || 1; L.forEach(([b2, w], j) => { SI[(n0 + i) * 4 + j] = b2; SW[(n0 + i) * 4 + j] = w / t; });
  });
  r.setIndex(out); return r;
}

// Pores and fine crossing lines, as a height picture turned into slopes. Repeats across the skin without a visible seam.
const pores = () => once('pores', () => {
  const n = 512, h = new Float32Array(n * n).fill(1), r = rng(91), dab = (x, y, R, d) => { for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const q = Math.hypot(i, j) / R; if (q < 1) h[((y + j + n) % n) * n + (x + i + n) % n] -= d * (1 - q * q); } };
  for (let i = 0; i < 5200; i++) dab(r() * n | 0, r() * n | 0, 2 + (r() * 2.4 | 0), .25 + r() * .4);
  for (let i = 0; i < 900; i++) { let x = r() * n, y = r() * n; const a = (r() < .5 ? .7 : 2.3) + (r() - .5) * .7, len = 8 + r() * 22; for (let t = 0; t < len; t++) { dab((x + n) % n | 0, (y + n) % n | 0, 1, .12); h[((y | 0) + n) % n * n + ((x | 0) + n) % n] -= .10; x += Math.cos(a); y += Math.sin(a); } }
  const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const at = (i, j) => h[((y + j + n) % n) * n + (x + i + n) % n], o = (y * n + x) * 4; d[o] = clamp(.5 + (at(1, 0) - at(-1, 0)) * .55) * 255; d[o + 1] = clamp(.5 + (at(0, 1) - at(0, -1)) * .55) * 255; d[o + 2] = clamp(at(0, 0) * .5 + .5) * 255; d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
});
// Slow blotches: blood under the skin is never even.
const blotch = () => once('blotch', () => canvasTex(256, 256, (g, w) => { const r = rng(17); g.fillStyle = '#808080'; g.fillRect(0, 0, w, w); for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * w, R = 5 + r() * 24, v = r() < .5 ? 0 : 255; for (const dx of [-w, 0, w]) for (const dy of [-w, 0, w]) { const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, R); q.addColorStop(0, `rgba(${v},${v},${v},.10)`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(x + dx - R, y + dy - R, R * 2, R * 2); } } }, { srgb: false }));
function skin(m0) {
  const m = m0.clone(), prev = m0.onBeforeCompile; m.normalScale = new THREE.Vector2(.05, .05); m.roughness = .56; m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('vec3( .34, .13, .07 ) ) / vec3( 1.34, 1.13, 1.07 )', 'vec3( .22, .13, .09 ) ) / vec3( 1.22, 1.13, 1.09 )'); s.uniforms.uPore = { value: pores() }; s.uniforms.uBlot = { value: blotch() };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uPore, uBlot; vec3 gPore = vec3( .5 );')
      .replace('#include <map_fragment>', `#include <map_fragment>
 gPore = mix( texture2D( uPore, vMapUv * 30. ).rgb, texture2D( uPore, vMapUv.yx * 47. + .37 ).rgb, .4 ); float blot = texture2D( uBlot, vMapUv * 11. ).r - .5, fine = texture2D( uBlot, vMapUv.yx * 37. ).r - .5;
 diffuseColor.rgb *= ( .90 + .13 * gPore.b ) * ( 1. + vec3( .10, -.16, -.13 ) * blot * 1.7 + fine * .10 );`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp( roughnessFactor + ( .75 - gPore.b ) * .35 + fine * .18, .3, .9 );')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { vec3 px = dFdx( vViewPosition ), py = dFdy( vViewPosition ); vec2 ux = dFdx( vMapUv ), uy = dFdy( vMapUv ); vec3 T = normalize( px * uy.y - py * ux.y + 1e-9 ), B = normalize( py * ux.x - px * uy.x + 1e-9 ); normal = normalize( normal + ( T * ( gPore.r - .5 ) + B * ( gPore.g - .5 ) ) * .42 ); }`);
  }; m.customProgramCacheKey = () => 'skinclose'; return m;
}
// Strands: light and dark hairs running root to tip, a dull root, and a sheen that breaks up from strand to strand.
const strands = () => once('strands', () => canvasTex(1024, 256, (g, w, h) => { const r = rng(5); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const x = r() * w, v = r() < .55 ? 20 : 235; g.strokeStyle = `rgba(${v},${v},${v},${.10 + r() * .3})`; g.lineWidth = .6 + r() * 1.7; const y = r() * h, l = h * (.3 + r() * .7), d = (r() - .5) * 7; for (const o of [-h, 0]) { g.beginPath(); g.moveTo(x, y + o); g.bezierCurveTo(x + d, y + o + l * .3, x - d, y + o + l * .7, x + d * .4, y + o + l); g.stroke(); } } }, { srgb: false }));
function hair(m0) {
  const m = m0.clone(); m.color.multiplyScalar(.70); m.roughness = .66; m.alphaTest = .34; m.onBeforeCompile = s => {
    s.uniforms.uStr = { value: strands() }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uStr; float gStr = .5;')
      .replace('#include <map_fragment>', `vec3 tint = diffuseColor.rgb;
#include <map_fragment>
 gStr = texture2D( uStr, vMapUv * vec2( 3.6, 1.3 ) ).r * .6 + texture2D( uStr, vMapUv * vec2( 8.3, 2.1 ) + .31 ).r * .4; float lum = dot( diffuseColor.rgb, vec3( .3, .6, .1 ) ) / max( .001, dot( tint, vec3( .3, .6, .1 ) ) );
 diffuseColor.rgb = tint * ( .30 + .62 * smoothstep( .0, 1., lum ) ) * ( .48 + 1.04 * gStr ); diffuseColor.a -= ( .5 - gStr ) * .5 * ( 1. - smoothstep( .5, .95, diffuseColor.a ) );`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp( roughnessFactor + ( .5 - gStr ) * .55, .35, 1. );')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { vec3 px = dFdx( vViewPosition ), py = dFdy( vViewPosition ); vec2 ux = dFdx( vMapUv ), uy = dFdy( vMapUv ); vec3 T = normalize( px * uy.y - py * ux.y + 1e-9 ); normal = normalize( normal + T * ( gStr - .5 ) * .75 ); }`);
  }; m.customProgramCacheKey = () => 'hairclose'; return m;
}
// A beard in thin layers: each one farther out keeps fewer hairs, so the edge is soft and the skin shows between them.
const SHELLS = LITE ? 4 : 9, fuzz = () => once('fuzz', () => { const n = 256, r = rng(29), d = new Uint8Array(n * n * 4), v = new Float32Array(n * n).map(() => r()); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let q = 0; for (let j = 0; j < 4; j++) q += v[((y + j) % n) * n + x]; const o = (y * n + x) * 4; d[o] = d[o + 1] = d[o + 2] = clamp((q / 4 - .5) * 1.9 + .5) * 255; d[o + 3] = 255; } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; });
function layers(g) {
  const n = g.attributes.position.count, r = new THREE.BufferGeometry(), I = g.index.array, ix = []; for (const k of Object.keys(g.attributes)) { const A = g.attributes[k], C = A.array.constructor, F = new C(A.array.length * SHELLS); for (let i = 0; i < SHELLS; i++) F.set(A.array, A.array.length * i); r.setAttribute(k, new THREE.BufferAttribute(F, A.itemSize)); }
  const P = r.attributes.position.array, N = r.attributes.normal.array, T = new Float32Array(n * SHELLS); for (let i = 0; i < SHELLS; i++) { const t = i / (SHELLS - 1); for (let v = 0; v < n; v++) { const o = (i * n + v) * 3; for (let j = 0; j < 3; j++) P[o + j] += N[o + j] * (.0052 * t - .0022) - (j === 1 ? .0030 * t * t : 0); T[i * n + v] = t; } for (const q of I) ix.push(q + i * n); } r.setAttribute('shell', new THREE.BufferAttribute(T, 1)); r.setIndex(ix); return r;
}
function beard(m0) { const m = m0.clone(); m.onBeforeCompile = s => { s.uniforms.uFuzz = { value: fuzz() }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float shell; varying float vShell;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vShell = shell;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFuzz; varying float vShell;').replace('#include <map_fragment>', '#include <map_fragment>\n float hr = texture2D( uFuzz, vMapUv * vec2( 1.1, .8 ) ).r; if ( hr < .22 + .52 * vShell ) discard; diffuseColor.rgb *= ( .45 + .75 * vShell ) * ( .75 + .5 * hr );'); }; m.customProgramCacheKey = () => 'beardclose'; return m; }
const swap = (q, f) => { q.material = once(q.material.uuid, () => f(q.material)); }, shape = (q, n) => { q.geometry = once(q.geometry.uuid + n, () => { let g = q.geometry; for (let i = 0; i < n; i++) g = rounder(g); return g; }); };
// Call before the face is given its moving parts, so the lids, jaw and brows move the finer shape too.
// rough: only the finer skin and hair, not the finer shapes. Someone dressed as a runner has all of it already.
export function closeup(p, rough) {
  const T = p.part; if (p.runner && !p.runner.plain) return p; if (!rough) for (const k of ['face', 'shirt', 'pants', 'boot', 'hands']) if (T[k]?.geometry?.index && T[k].isSkinnedMesh) shape(T[k], 1); if (!rough && T.hair?.isSkinnedMesh && !T.hero && T.hair.geometry.index) shape(T.hair, LITE ? 1 : 2);
  if (T.face) swap(T.face, skin); if (T.hands && T.hands.material.map === T.face?.material.map) T.hands.material = T.face.material; if (T.hair?.material.map && T.hair.material.alphaTest) swap(T.hair, hair);
  if (T.beard?.geometry.index) { T.beard.geometry = once(T.beard.geometry.uuid + 'layers', () => layers(rounder(T.beard.geometry))); swap(T.beard, beard); T.beard.castShadow = false; } return p;
}

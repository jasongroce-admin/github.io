// A lifelike head for somebody you meet up close. Its shape, its skin and the way it moves were worked out beforehand with Human Lab
// and wait in one small file (people/NAME-face.glb), already in the pose and the place of this person's own head. It takes over the
// moving Face that is there, so talking, blinking, looking and moods go on as before. If the file never comes, the old face stays.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { H } from './human.js';
import { Eyes } from './eyes.js';
import { skinMat } from './fitted.js';

const have = {}, loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), LIDS = 1;
export const head = name => have[name] ||= loader.loadAsync(`people/${name}-face.glb`).then(g => { g.scene.updateMatrixWorld(true); const o = {}; g.scene.traverse(m => { if (m.isMesh) o[m.name] = plain(m); }); return { ...o, about: g.scene.userData }; });
// The file stores small whole numbers. Here they become meters in the person's own rest pose.
function plain(m) {
  const g = m.geometry, M = m.matrixWorld, k = new THREE.Vector3().setFromMatrixScale(M), v = new THREE.Vector3(), o = new THREE.BufferGeometry(), A = g.attributes, n = A.position.count; o.setIndex(g.index); const P = new Float32Array(n * 3); for (let i = 0; i < n; i++) v.fromBufferAttribute(A.position, i).applyMatrix4(M).toArray(P, i * 3); o.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const list = (a, s) => { const q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { v.fromBufferAttribute(a, i); if (s) v.multiply(k); v.toArray(q, i * 3); } return new THREE.BufferAttribute(q, 3); }; o.setAttribute('normal', list(A.normal)); for (const a of ['uv', 'color', 'skinIndex', 'skinWeight']) if (A[a]) o.setAttribute(a, A[a]);
  if (!A.skinIndex) { const I = new Uint16Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { I[i * 4] = H.id.head; W[i * 4] = 1; } o.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); o.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); }
  const T = g.morphAttributes; o.morphTargetsRelative = true; o.morphAttributes.position = T.position.map(a => list(a, true)); if (T.normal) o.morphAttributes.normal = T.normal.map(a => list(a)); return { g: o, m: m.material };
}
/** p: the person. f: their moving face, made before. a: what head() gave. tone: a tint for the skin. */
export function wear(p, f, a, { tone = '#fff0dc', lash = '#20140e', eyes = p.look?.eyes } = {}) {
  const T = p.part, old = T.face, E = a.about, V = s => new THREE.Vector3(...E.eye[s]), on = (g, m, order) => { const q = new THREE.SkinnedMesh(g, m); q.frustumCulled = false; q.castShadow = q.receiveShadow = true; q.bind(old.skeleton, new THREE.Matrix4()); q.renderOrder = order || 0; old.add(q); return q; }; // under the old skin in the tree, so they are shown and hidden with it
  // the person's own skin ends where the new neck covers it
  { const g = old.geometry, P = g.attributes.position, n = P.count, off = new Uint8Array(n), C = E.cut, top = Math.max(...C.map(c => c[1])); for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (y > top + .03) { off[i] = +(Math.hypot(x, z) < .17); continue; } if (Math.abs(x) > .13) continue; let d = 9, b = null; for (const c of C) { const e = (c[0] - x) ** 2 + (c[1] - y) ** 2 + (c[2] - z) ** 2; if (e < d) { d = e; b = c; } } off[i] = +(y > b[1] && d > .024 ** 2); }
    const q = old.geometry = g.clone(), I = g.index.array, keep = []; for (let t = 0; t < I.length; t += 3) if (!(off[I[t]] && off[I[t + 1]] && off[I[t + 2]])) keep.push(I[t], I[t + 1], I[t + 2]); q.setIndex(keep); q.morphAttributes = {}; old.updateMorphTargets(); }
  for (const k of ['lash', 'brow', 'eyes']) T[k]?.geometry.setDrawRange(0, 0);
  f.plain(); f.plain = () => { }; f.eyes.dispose();
  const s = a.skin, G = s.g, I = G.index.array, C = G.attributes.color, firm = [], thin = []; for (let t = 0; t < I.length; t += 3) (C.getW(I[t]) > .99 && C.getW(I[t + 1]) > .99 && C.getW(I[t + 2]) > .99 ? firm : thin).push(I[t], I[t + 1], I[t + 2]);
  const side = ix => { const g = new THREE.BufferGeometry(); Object.assign(g.attributes, G.attributes); Object.assign(g.morphAttributes, G.morphAttributes); g.morphTargetsRelative = true; g.setIndex(ix); return g; }, look = { map: s.m.map, normalMap: s.m.normalMap, normalScale: new THREE.Vector2(1.25, 1.25), roughnessMap: s.m.roughnessMap, roughness: 1, vertexColors: true, color: new THREE.Color(tone).multiplyScalar(1.16) };
  const face = on(side(firm), skinMat(look)), neck = on(side(thin), skinMat({ ...look, transparent: true, depthWrite: false }), 1); neck.castShadow = false; if (s.m.map) s.m.map.anisotropy = 8;
  const mouth = on(a.mouth.g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, side: THREE.DoubleSide, envMapIntensity: .25 })); mouth.castShadow = false;
  const hair = on(a.lash.g, new THREE.MeshStandardMaterial({ color: lash, roughness: .6 }), 1); hair.castShadow = false;
  f.m = { eye: { L: V('L'), R: V('R') }, front: { L: E.eye.L[2] + E.r * 1.075, R: E.eye.R[2] + E.r * 1.075 }, r: E.r, lip: E.lip, lipZ: E.lipZ, wide: E.wide, k: E.tall };
  f.shown = [face, neck, mouth, hair]; f.eyes = new Eyes(f, eyes); f.sx = 1e9;
  const go = f.update; f.update = dt => { go.call(f, dt); const w = E.lids + (1 - E.lids) * f.v[LIDS], h = 4 * w * (1 - w); for (const q of f.shown) { const m = q.morphTargetInfluences; m[LIDS] = w; m[2] = Math.max(0, m[2]); m[3] -= E.smiles; m[4] = h; } }; // the lid goes round the eye, not straight through it
  f.update(0); return G;
}

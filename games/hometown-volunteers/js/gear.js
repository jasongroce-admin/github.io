// Ready-made models: furniture, kitchen things, and what the crews carry. Each is fetched the first time a call needs it.
// Where they come from and who made them is on the Training notes page.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), have = {};
export const get = n => have[n] ||= loader.loadAsync(`gear/${n}.glb`).then(g => { g.scene.traverse(m => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; for (const q of [m.material].flat()) { if (q.map) q.map.anisotropy = 4; if (q.transmission) { q.transmission = 0; q.transparent = true; q.opacity = Math.min(q.opacity, .6); } } }); // see-through glass would draw the whole town twice
  return g.scene; });
// An empty holder right away; the model appears in it when it arrives. If it never does, draw() fills in with the plain one.
export function gear(name, { s = 1, turn = 0, draw, then } = {}) {
  const o = new THREE.Group(); o.name = name; o.userData.gear = 1; get(name).then(src => { const m = src.clone(true); m.scale.multiply(Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)); m.rotation.y += turn; o.add(m); o.updateMatrixWorld(true); then?.(o, m); }).catch(() => { const f = draw?.(); if (f) o.add(f); }); return o;
}

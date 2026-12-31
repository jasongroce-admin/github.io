// Plain clothes and plain skin for the moments a person's own shaders are not there. The skin that moves with each step is
// a big shader, made when somebody changes clothes or a runner comes by, and some graphics cards take long over it or turn
// it down. Without these the person was drawn without arms, legs and face. The plain ones are built behind the loading
// screen, so they are always ready. See 'standIn' in three.module.js.
import * as THREE from 'three';
const made = new WeakMap(); let white = null;
const blank = () => { if (!white) { white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.colorSpace = THREE.SRGBColorSpace; white.needsUpdate = true; } return white; };
// Skin that lies under a runner's clothes is cut away by the runner's own shader, or it pokes through the shorts. The plain
// skin has to do the same: 'cv' says how deep a point of skin lies under cloth, and is 0 for everybody who has none.
const trim = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float cv;varying float vCv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCv=cv;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCv;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vCv>.0045)discard;');
};
const fresh = (colors, cut) => { const m = new THREE.MeshStandardMaterial({ map: blank(), vertexColors: colors, alphaTest: cut ? .4 : 0, roughness: .75, side: THREE.DoubleSide }); m.defines.DRY = 1; m.onBeforeCompile = trim; m.customProgramCacheKey = () => 'plain'; return m; };
/** The plain material for one that is not ready, or null where a gap does no harm: lashes, glass and other thin layers. */
export function standIn(m) {
  if (!m.isMeshStandardMaterial || m.transparent || m.visible === false) return null;
  let q = made.get(m); if (!q) { made.set(m, q = fresh(!!m.vertexColors, m.alphaTest > 0)); const own = q, end = () => { m.removeEventListener('dispose', end); made.delete(m); own.dispose(); }; m.addEventListener('dispose', end); }
  q.map = m.map?.image ? m.map : blank(); m.userData.plain ? q.color.set(m.userData.plain) : q.color.copy(m.color); q.emissive.copy(m.emissive).multiplyScalar(m.emissiveMap ? 0 : m.emissiveIntensity); if (m.alphaTest > 0) q.alphaTest = m.alphaTest; return q;
}
/** One small triangle in each kind, so their shaders are made while the game loads. Show it until the menu is up, then hide it: the shaders stay. */
export function plains(scene) {
  const o = new THREE.Group(), b = new THREE.Bone(), s = new THREE.Skeleton([b]); o.add(b);
  for (const colors of [false, true]) for (const cut of [false, true]) for (const skin of [true, false]) {
    if (cut && colors) continue; const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F('position', [0, 0, 0, .01, 0, 0, 0, .01, 0], 3); F('normal', [0, 0, 1, 0, 0, 1, 0, 0, 1], 3); F('uv', [0, 0, 1, 0, 0, 1], 2); if (colors) F('color', new Array(9).fill(1), 3);
    if (skin) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Array(12).fill(0), 4)); F('skinWeight', [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4); }
    const m = skin ? new THREE.SkinnedMesh(g, fresh(colors, cut)) : new THREE.Mesh(g, fresh(colors, cut)); if (skin) m.bind(s, new THREE.Matrix4()); m.frustumCulled = false; m.receiveShadow = true; o.add(m);
  }
  o.position.y = -30; scene.add(o); return o;
}

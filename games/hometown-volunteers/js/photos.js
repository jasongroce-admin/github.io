// Photographed surfaces (CC0, Poly Haven and ambientCG) in place of the drawn ones. period = metres one tile covers.
import * as THREE from 'three';
import { LITE } from './util.js';
export const PERIOD = { siding: 1.5, brick: .95, block: .8, metal: 1.5, shingle: 3.2 };
export const PHOTOS = ['siding', 'shingle', 'brick', 'block', 'metal', 'asphalt', 'gravel', 'grass', 'bark', 'concrete'];
export async function photoSurfaces(S) {
  const L = new THREE.TextureLoader(), get = async (n, srgb) => { const t = await L.loadAsync('surfaces/' + (LITE && /^(brick|shingle)/.test(n) ? 's/' : '') + n + '.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  await Promise.all(PHOTOS.map(async n => { try { const [map, normalMap] = await Promise.all([get(n, true), get(n + '_n', false)]); S[n] = { map, normalMap }; } catch { /* the drawn surface stays */ } })); try { S.leaf = await get('leaf', true); S.leaf.wrapS = S.leaf.wrapT = THREE.ClampToEdgeWrapping; } catch { /* drawn leaves */ }
  try { S.twig = await get('twig', true); S.twig.wrapS = S.twig.wrapT = THREE.ClampToEdgeWrapping; } catch { /* drawn twigs */ } return S;
}

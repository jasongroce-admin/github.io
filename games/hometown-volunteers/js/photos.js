// Photographed surfaces (CC0, Poly Haven and ambientCG) in place of the drawn ones. period = metres one tile covers.
import * as THREE from 'three';
import { LITE } from './util.js';
export const PERIOD = { siding: 1.5, brick: .95, block: .8, metal: 1.5, shingle: 3.2 };
export const PHOTOS = ['siding', 'shingle', 'brick', 'block', 'metal', 'asphalt', 'gravel', 'grass', 'bark', 'concrete'];
export async function photoSurfaces(S) {
  const L = new THREE.TextureLoader(), get = async (n, srgb) => { const t = await L.loadAsync('surfaces/' + (LITE && /^(brick|shingle)/.test(n) ? 's/' : '') + n + '.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = (globalThis.hvTier === 'low' ? 4 : 8); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; };
  const tier = globalThis.hvTier || 'medium';
  const scans = tier === 'high' || tier === 'ultra';
  if (!scans) await Promise.all(PHOTOS.map(async n => { try { const [map, normalMap] = await Promise.all([get(n, true), get(n + '_n', false)]); if (n === 'asphalt') for (const t of [map, normalMap]) t.repeat.set(2.3, 2.3); S[n] = { map, normalMap }; } catch { /* the drawn surface stays */ } })); try { S.leaf = await get('leaf', true); S.leaf.wrapS = S.leaf.wrapT = THREE.ClampToEdgeWrapping; } catch { /* drawn leaves */ }
  try { S.twig = await get('twig', true); S.twig.wrapS = S.twig.wrapT = THREE.ClampToEdgeWrapping; } catch { /* drawn twigs */ } return S;
}
// The sky, from a free photographed one (CC0, Poly Haven, "Kloofendal 48d Partly Cloudy" by Greg Zaal), turned so its sun is
// ours. Bright parts are squeezed into a normal picture and stretched back out in the shader.
export async function skyPhoto() { try { const t = await new THREE.TextureLoader().loadAsync('surfaces/' + (LITE ? 's/' : '') + 'sky.webp'); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; } catch { return null; } }

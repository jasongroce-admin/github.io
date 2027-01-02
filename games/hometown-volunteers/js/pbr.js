// Town-wide scanned materials for High and Ultra. Low and Medium never load these files.
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { PERIOD } from './photos.js';
import { usesScans } from './graphics.js';

const SETS = {
  siding: { parallax: 0.016, anti: 0, micro: 1 },
  shingle: { parallax: 0.02, anti: 0, micro: 1 },
  brick: { parallax: 0.026, anti: 0, micro: 1 },
  block: { parallax: 0.018, anti: 0, micro: 1 },
  metal: { parallax: 0.01, anti: 0, micro: 1 },
  asphalt: { parallax: 0.014, anti: 1, micro: 1 },
  gravel: { parallax: 0.028, anti: 1, micro: 1 },
  grass: { parallax: 0, anti: 0, micro: 1 },
  bark: { parallax: 0.02, anti: 0, micro: 1 },
  concrete: { parallax: 0.012, anti: 1, micro: 1 }
};
const HERO = new Set(['asphalt', 'concrete', 'gravel', 'grass', 'siding', 'brick', 'block']);
const REPEAT = { asphalt: 5 / 3, grass: 2.6 / 2, gravel: 3 / 1.6, concrete: 3 / 3 };
const NAMES = Object.keys(SETS);

function sizeFor(tier, name) {
  if (tier === 'ultra') return '1k';
  return HERO.has(name) ? '1k' : '512';
}

function maxAniso(renderer, tier) {
  const want = tier === 'ultra' ? 16 : tier === 'high' ? 8 : tier === 'medium' ? 8 : 4;
  return Math.min(want, renderer.capabilities.getMaxAnisotropy());
}

async function loadSet(ktx, renderer, tier, name) {
  const size = sizeFor(tier, name);
  const base = `surfaces/pbr/${size}/${name}/`;
  const info = await fetch(base + 'material.json').then(r => { if (!r.ok) throw new Error(name); return r.json(); });
  const entries = await Promise.all(Object.entries(info.maps).map(async ([key, value]) => {
    const url = base + value.file;
    const probe = await fetch(url);
    if (!probe.ok) throw new Error(name);
    const texture = await Promise.race([
      ktx.loadAsync(url),
      new Promise((_, reject) => setTimeout(() => reject(new Error(name + ' ktx2')), 25000))
    ]);
    texture.colorSpace = key === 'basecolor' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = maxAniso(renderer, tier);
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    if (REPEAT[name]) texture.repeat.set(REPEAT[name], REPEAT[name]);
    return [key, texture];
  }));
  return { textures: Object.fromEntries(entries), spec: SETS[name] };
}

function cloneMaps(set, repeat) {
  const out = {};
  for (const [k, t] of Object.entries(set.textures)) {
    const c = t.clone();
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    c.anisotropy = t.anisotropy;
    c.colorSpace = t.colorSpace;
    c.minFilter = t.minFilter;
    c.magFilter = t.magFilter;
    if (repeat) c.repeat.set(repeat, repeat);
    c.needsUpdate = true;
    out[k] = c;
  }
  return out;
}

function applyMaps(mat, maps) {
  if (!mat || !maps) return;
  if (maps.basecolor) mat.map = maps.basecolor;
  if (maps.normal) mat.normalMap = maps.normal;
  if (maps.orm) {
    mat.aoMap = maps.orm;
    mat.roughnessMap = maps.orm;
    mat.metalnessMap = maps.orm;
    mat.roughness = 1;
    mat.metalness = 1;
    mat.aoMapIntensity = 0.75;
  }
  mat.needsUpdate = true;
}

const PBR_PARS = `
#ifdef PBRX
uniform sampler2D uHeight;
uniform float uParallax;
uniform float uAnti;
uniform float uMicro;
vec2 pbrHash(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
#endif
`;

function patchMaterial(mat, height, spec, tier) {
  if (!mat) return;
  mat.userData.pbrx = 1;
  mat.defines = Object.assign(mat.defines || {}, { PBRX: 1 });
  const prev = mat.userData.pbrPrev || mat.onBeforeCompile;
  mat.userData.pbrPrev = prev;
  const prevKey = mat.customProgramCacheKey.bind(mat);
  const parallax = tier === 'ultra' ? spec.parallax : 0;
  const anti = tier === 'high' || tier === 'ultra' ? spec.anti : 0;
  const micro = tier === 'high' || tier === 'ultra' ? spec.micro : 0;
  mat.onBeforeCompile = (sh, renderer) => {
    prev?.(sh, renderer);
    sh.uniforms.uHeight = { value: height };
    sh.uniforms.uParallax = { value: parallax };
    sh.uniforms.uAnti = { value: anti };
    sh.uniforms.uMicro = { value: micro };
    if (!sh.fragmentShader.includes('uniform sampler2D uHeight')) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PBR_PARS);
    }
    if (sh.fragmentShader.includes('#include <map_fragment>')) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
#ifdef USE_MAP
  vec2 pbrUv = vMapUv;
  #ifdef PBRX
    if (uParallax > 0.0001) {
      float pbrH = texture2D(uHeight, pbrUv).r;
      vec3 pbrV = normalize(vViewPosition);
      pbrUv -= pbrV.xy / max(pbrV.z, 0.28) * ((pbrH - 0.5) * uParallax);
    }
    vec4 pbrC = texture2D(map, pbrUv);
    if (uAnti > 0.5) {
      vec2 o = pbrHash(floor(pbrUv * 0.37));
      pbrC.rgb = mix(pbrC.rgb, texture2D(map, pbrUv + o).rgb, 0.32);
    }
    diffuseColor *= pbrC;
  #else
    diffuseColor *= texture2D(map, vMapUv);
  #endif
#endif
`);
    }
    if (sh.fragmentShader.includes('#include <aomap_fragment>')) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', `
#ifdef USE_AOMAP
  float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
  reflectedLight.indirectDiffuse *= ambientOcclusion;
  #if defined( USE_ENVMAP ) && defined( STANDARD )
    float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
    reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
  #endif
  #ifdef PBRX
    if (uMicro > 0.5) {
      float aperture = inversesqrt( max(1.0 - min(ambientOcclusion, 0.9999), 1e-4) );
      reflectedLight.directDiffuse *= clamp( aperture * 0.78, 0.5, 1.0 );
    }
  #endif
#endif
`);
    }
  };
  mat.customProgramCacheKey = () => 'pbrx' + tier + prevKey();
  mat.needsUpdate = true;
}

export async function applyPbrWorld(G, S, renderer, tier) {
  if (!usesScans(tier)) return S;
  const ktx = new KTX2Loader()
    .setTranscoderPath(new URL('../three/addons/libs/basis/', import.meta.url).href)
    .detectSupport(renderer);
  const loaded = {};
  try {
    await Promise.all(NAMES.map(async n => { loaded[n] = await loadSet(ktx, renderer, tier, n); }));
  } catch (e) {
    console.warn('KTX2 failed, staying on the original textures', e);
    G.pbrFailed = true;
    return S;
  }
  G.pbr = loaded;
  G.pbrTier = tier;
  for (const n of NAMES) {
    const maps = cloneMaps(loaded[n], REPEAT[n]);
    S[n] = { map: maps.basecolor, normalMap: maps.normal, aoMap: maps.orm, roughnessMap: maps.orm, metalnessMap: maps.orm, roughness: 1, metalness: 1 };
  }
  PERIOD.siding = 2; PERIOD.brick = 3; PERIOD.block = 1.1; PERIOD.metal = 1.5; PERIOD.shingle = 2.9;
  return S;
}

function bindNamed(mat, name, G, tier) {
  const pack = G.pbr?.[name];
  if (!mat?.isMeshStandardMaterial || !pack) return;
  const maps = cloneMaps(pack, REPEAT[name]);
  if (mat.map?.repeat) for (const t of Object.values(maps)) t.repeat.copy(mat.map.repeat);
  applyMaps(mat, maps);
  mat.userData.surf = name;
  if (mat.userData.pbrPrev) mat.onBeforeCompile = mat.userData.pbrPrev;
  patchMaterial(mat, maps.height, pack.spec, tier);
}

export async function finishPbr(G, tier = G.pbrTier) {
  if (!G.pbr || G.pbrFailed) return;
  const bags = [G.town.S, G.town.S0];
  const nameOf = mat => {
    if (mat?.userData?.surf) return mat.userData.surf;
    for (const S of bags) for (const [n, s] of Object.entries(S || {})) if (s?.map && mat.map === s.map) return n;
    return null;
  };
  for (const k of Object.values(G.town.reg.kinds)) {
    const n = nameOf(k.mat);
    if (n) bindNamed(k.mat, n, G, tier);
  }
  const roadName = { paved: 'asphalt', band: 'asphalt', conc: 'concrete', gravel: 'gravel', berm: 'gravel' };
  for (const [key, mat] of Object.entries(G.town.mats || {})) if (roadName[key]) bindNamed(mat, roadName[key], G, tier);
  G.scene.traverse(o => {
    for (const mat of [].concat(o.material || [])) {
      const n = nameOf(mat);
      if (n) bindNamed(mat, n, G, tier);
    }
  });
  G.pbrDressRoom = room => {
    if (!room?.o || !G.pbr) return;
    room.o.traverse(o => {
      for (const mat of [].concat(o.material || [])) {
        if (!mat?.isMeshStandardMaterial) continue;
        if (mat.bumpMap && G.pbr.block) {
          const maps = cloneMaps(G.pbr.block, 1.6);
          applyMaps(mat, maps);
          mat.bumpMap = null;
          patchMaterial(mat, maps.height, G.pbr.block.spec, tier);
        } else if (mat.map && !mat.normalMap && mat.roughness >= 0.55 && mat.roughness <= 0.7 && G.pbr.concrete) {
          const maps = cloneMaps(G.pbr.concrete, 4.2);
          mat.normalMap = maps.normal;
          mat.aoMap = mat.roughnessMap = mat.metalnessMap = maps.orm;
          mat.roughness = 1; mat.metalness = 1; mat.aoMapIntensity = 0.6;
          patchMaterial(mat, maps.height, G.pbr.concrete.spec, tier);
          mat.needsUpdate = true;
        }
      }
    });
  };
}

export async function swapPbr(G, tier) {
  if (!G.renderer || !G.town) return false;
  if (!usesScans(tier)) return false;
  G.pbrFailed = false;
  G.town.S0 = G.town.S;
  const S = {};
  await applyPbrWorld(G, S, G.renderer, tier);
  if (G.pbrFailed) return false;
  G.town.S = Object.assign({}, G.town.S0, S);
  await finishPbr(G, tier);
  return true;
}

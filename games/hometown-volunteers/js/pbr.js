// PBR realism pass for Hometown Volunteers. Active only with ?pbr=1.
// Original materials stay the default so the two looks can be compared.
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { PERIOD } from './photos.js';

const Q0 = new URLSearchParams(location.search);
export const pbrOn = () => Q0.get('pbr') === '1';

const SETS = {
  siding: { folder: 'siding', size: 2.0, parallax: 0.016, anti: 0, micro: 1 },
  shingle: { folder: 'shingle', size: 2.9, parallax: 0.02, anti: 0, micro: 1 },
  brick: { folder: 'brick', size: 3.0, parallax: 0.026, anti: 0, micro: 1 },
  block: { folder: 'block', size: 1.1, parallax: 0.018, anti: 0, micro: 1 },
  metal: { folder: 'metal', size: 1.5, parallax: 0.01, anti: 0, micro: 1 },
  asphalt: { folder: 'asphalt', size: 3.0, parallax: 0.014, anti: 1, micro: 1 },
  gravel: { folder: 'gravel', size: 1.6, parallax: 0.028, anti: 1, micro: 1 },
  grass: { folder: 'grass', size: 2.0, parallax: 0, anti: 0, micro: 1 },
  bark: { folder: 'bark', size: 1.0, parallax: 0.02, anti: 0, micro: 1 },
  concrete: { folder: 'concrete', size: 3.0, parallax: 0.012, anti: 1, micro: 1 },
  plaster: { folder: 'plaster', size: 2.0, parallax: 0.008, anti: 0, micro: 1 },
  snow: { folder: 'snow', size: 2.0, parallax: 0.016, anti: 1, micro: 1 }
};

const ANISO = 8;
const REPEAT = { asphalt: 5 / 3, grass: 2.6 / 2, gravel: 3 / 1.6, concrete: 3 / 3 };

function maxAniso(renderer) {
  return Math.min(ANISO, renderer.capabilities.getMaxAnisotropy());
}

async function loadSet(ktx, renderer, name) {
  const spec = SETS[name];
  const base = `surfaces/pbr/${spec.folder}/`;
  const info = await fetch(base + 'material.json').then(r => { if (!r.ok) throw new Error(name); return r.json(); });
  const entries = await Promise.all(Object.entries(info.maps).map(async ([key, value]) => {
    const texture = await ktx.loadAsync(base + value.file);
    texture.colorSpace = (key === 'basecolor' || key === 'emissive') ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = maxAniso(renderer);
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    if (REPEAT[name]) texture.repeat.set(REPEAT[name], REPEAT[name]);
    return [key, texture];
  }));
  return { textures: Object.fromEntries(entries), info, spec };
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
    mat.aoMapIntensity = 0.8;
  }
  mat.envMapIntensity = 1;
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

function patchMaterial(mat, height, spec) {
  if (!mat || mat.userData.pbrx) return;
  mat.userData.pbrx = 1;
  mat.defines = Object.assign(mat.defines || {}, { PBRX: 1 });
  const prev = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile = (sh, renderer) => {
    prev?.(sh, renderer);
    sh.uniforms.uHeight = { value: height };
    sh.uniforms.uParallax = { value: spec.parallax };
    sh.uniforms.uAnti = { value: spec.anti };
    sh.uniforms.uMicro = { value: spec.micro };
    if (!sh.fragmentShader.includes('uniform sampler2D uHeight')) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PBR_PARS);
    }
    // Keep custom map sampling (grass, fire, leaves). Only rewrite the stock include.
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
      pbrC.rgb = mix(pbrC.rgb, texture2D(map, pbrUv + o).rgb, 0.38);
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
      reflectedLight.directDiffuse *= clamp( aperture * 0.72, 0.42, 1.0 );
    }
  #endif
#endif
`);
    }
  };
  mat.customProgramCacheKey = () => 'pbrx' + prevKey();
  mat.needsUpdate = true;
}

async function applyHdri(G, renderer) {
  try {
    const hdr = await new HDRLoader().loadAsync('surfaces/pbr/sky.hdr');
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(renderer);
    const env = pm.fromEquirectangular(hdr);
    G.scene.environment = env.texture;
    G.scene.environmentIntensity = 0.82;
    hdr.dispose();
    pm.dispose();
  } catch (e) {
    console.warn('PBR HDRI skipped', e);
  }
}

export async function applyPbrWorld(G, S, renderer) {
  if (!pbrOn()) return S;
  const ktx = new KTX2Loader()
    .setTranscoderPath(new URL('../three/addons/libs/basis/', import.meta.url).href)
    .detectSupport(renderer);
  const loaded = {};
  await Promise.all(Object.keys(SETS).map(async n => {
    try { loaded[n] = await loadSet(ktx, renderer, n); }
    catch (e) { console.warn('PBR material missing', n, e); }
  }));
  G.pbr = loaded;
  for (const n of ['siding', 'shingle', 'brick', 'block', 'metal', 'asphalt', 'gravel', 'grass', 'bark', 'concrete']) {
    const pack = loaded[n];
    if (!pack) continue;
    const maps = cloneMaps(pack, REPEAT[n]);
    S[n] = {
      map: maps.basecolor,
      normalMap: maps.normal,
      aoMap: maps.orm,
      roughnessMap: maps.orm,
      metalnessMap: maps.orm,
      roughness: 1,
      metalness: 1
    };
  }
  PERIOD.siding = SETS.siding.size;
  PERIOD.brick = SETS.brick.size;
  PERIOD.block = SETS.block.size;
  PERIOD.metal = SETS.metal.size;
  PERIOD.shingle = SETS.shingle.size;
  G.pbrReady = applyHdri(G, renderer);
  return S;
}

function bindNamed(mat, name, G) {
  const pack = G.pbr?.[name];
  if (!mat?.isMeshStandardMaterial || !pack) return;
  applyMaps(mat, {
    basecolor: mat.map || pack.textures.basecolor,
    normal: mat.normalMap || pack.textures.normal,
    orm: pack.textures.orm
  });
  patchMaterial(mat, pack.textures.height, pack.spec);
}

export async function finishPbr(G) {
  if (!pbrOn() || !G.pbr) return;
  await G.pbrReady;
  const S = G.town.S;
  const nameOf = mat => {
    for (const [n, s] of Object.entries(S)) if (s?.map && mat.map === s.map) return n;
    return null;
  };
  for (const k of Object.values(G.town.reg.kinds)) {
    const n = nameOf(k.mat);
    if (n) bindNamed(k.mat, n, G);
  }
  const roadName = { paved: 'asphalt', band: 'asphalt', conc: 'concrete', gravel: 'gravel', berm: 'gravel' };
  for (const [key, mat] of Object.entries(G.town.mats || {})) {
    if (roadName[key]) bindNamed(mat, roadName[key], G);
  }
  G.scene.traverse(o => {
    for (const mat of [].concat(o.material || [])) {
      const n = nameOf(mat);
      if (n) bindNamed(mat, n, G);
    }
  });
  // Painted metal siding stays dielectric; bare roof metal uses the scan's metallic map.
  for (const [name, k] of Object.entries(G.town.reg.kinds)) {
    if ((name === 'siding' || name.startsWith('siding')) && k.mat) {
      k.mat.metalness = 1;
      k.mat.needsUpdate = true;
    }
  }
  G.pbrDressRoom = room => {
    if (!room?.o || !G.pbr) return;
    room.o.traverse(o => {
      for (const mat of [].concat(o.material || [])) {
        if (!mat?.isMeshStandardMaterial) continue;
        if (mat.bumpMap && G.pbr.block) {
          const maps = cloneMaps(G.pbr.block, 1.6);
          applyMaps(mat, maps);
          mat.bumpMap = null;
          patchMaterial(mat, maps.height, G.pbr.block.spec);
        } else if (mat.map && !mat.normalMap && mat.roughness >= 0.55 && mat.roughness <= 0.7 && G.pbr.concrete) {
          const maps = cloneMaps(G.pbr.concrete, 4.2);
          mat.normalMap = maps.normal;
          mat.aoMap = mat.roughnessMap = mat.metalnessMap = maps.orm;
          mat.roughness = 1;
          mat.metalness = 1;
          mat.aoMapIntensity = 0.65;
          patchMaterial(mat, maps.height, G.pbr.concrete.spec);
          mat.needsUpdate = true;
        }
      }
    });
  };
}

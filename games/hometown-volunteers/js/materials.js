// Every flammable surface shares one shader patch, so char, embers, wetness,
// melting vinyl and burn-through look the same on walls, roofs, cars and trees.
import * as THREE from 'three';
export const shared = { uTime: { value: 0 } };
export function fxPatch(mat, { period = 0, instanced = true, fx = null } = {}) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = shared.uTime; sh.uniforms.uPeriod = { value: period || 1 };
    if (!instanced) sh.uniforms.uFx = { value: fx };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        ${instanced ? 'attribute vec4 aFx; attribute vec3 aOff;' : 'uniform vec4 uFx;'} uniform float uPeriod;
        varying vec4 vFx; varying vec3 vFxW; varying vec3 vFxL;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${instanced ? `vFx=aFx; vFxW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz; vFxL=vec3(uv,aOff.z);
          ${period ? `vec2 mUv=(aOff.xy+uv*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz)))/uPeriod;
          #ifdef USE_MAP
          vMapUv=mUv;
          #endif
          #ifdef USE_NORMALMAP
          vNormalMapUv=mUv;
          #endif` : ''}` : 'vFx=uFx; vFxW=(modelMatrix*vec4(transformed,1.)).xyz; vFxL=vec3(0.);'}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec4 vFx; varying vec3 vFxW; varying vec3 vFxL; uniform float uTime; float fxGlow=0.;
        float fxH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
        float fxN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
          return mix(mix(mix(fxH(i),fxH(i+vec3(1,0,0)),f.x),mix(fxH(i+vec3(0,1,0)),fxH(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(fxH(i+vec3(0,0,1)),fxH(i+vec3(1,0,1)),f.x),mix(fxH(i+vec3(0,1,1)),fxH(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <map_fragment>', `
        #ifdef USE_MAP
          vec2 fuv=vMapUv;
          if(vFxL.z>.01){ fuv.y+=vFxL.z*.22*sin(vMapUv.x*5.+vFxW.y*2.)*(.4+vFxL.y); if(vFxL.y>1.-vFxL.z*.55*fxN(vFxW*2.3)) discard; }
          diffuseColor*=texture2D(map,fuv);
        #endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if(vFx.x+vFx.y+vFx.w>.002){
          float n=fxN(vFxW*1.6)*.58+fxN(vFxW*6.3)*.42; n=clamp((n-.18)*1.55,0.,1.);
          if(vFx.w>.001&&n<vFx.w*1.04) discard;
          float edge=vFx.w>.001?1.-smoothstep(0.,.10,n-vFx.w*1.04):0.;
          float brown=smoothstep(n*.75-.12,n*.75+.2,vFx.x*1.1), ch=max(smoothstep(n*.8+.05,n*.8+.3,vFx.x*1.2),edge);
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.27,.17),brown);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.020,.017,.015)*(.5+n*1.6),ch);
          diffuseColor.rgb*=1.-.42*vFx.y;
          float em=fxN(vFxW*vec3(13.,8.,13.)+vec3(0.,uTime*.3,0.))*.6+fxN(vFxW*31.)*.4;
          fxGlow=vFx.z*(edge*edge*1.1+ch*smoothstep(.60,.88,em)*.34*(.7+.3*sin(uTime*4.+n*30.)));
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.16,vFx.y*.85);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(2.1,.42,.045)*fxGlow;');
  };
  mat.customProgramCacheKey = () => `fx${period ? 1 : 0}${instanced ? 1 : 0}${mat.map ? 1 : 0}`;
  return mat;
}
// Instanced surfaces, one mesh per surface kind and map square, so the graphics
// card skips every square that is out of view or outside the shadow's reach.
const M = new THREE.Matrix4(), C = new THREE.Color(), SQ = 96;
export class Registry {
  constructor(scene) { this.scene = scene; this.kinds = {}; this.all = []; }
  // lod: [a simpler shape, the distance where it takes over].
  // far: past this many metres the pieces are too small to see. extra: room for pieces added during play.
  kind(name, geo, mat, { extra = 0, cast = true, receive = true, far = 1e9, lod = null, sq = lod ? SQ : SQ * 2 } = {}) { this.kinds[name] = { name, geo, mat, extra, cast, receive, far, lod, sq, squares: new Map(), late: null }; }
  add(name, c, u, v, n, su, sv, sn, color = 0xffffff, ox = 0, oy = 0) {
    const k = this.kinds[name];
    M.set(u[0] * su, v[0] * sv, n[0] * sn, c[0], u[1] * su, v[1] * sv, n[1] * sn, c[1], u[2] * su, v[2] * sv, n[2] * sn, c[2], 0, 0, 0, 1);
    if (this.built) { // late addition: studs, rafters, debris
      const q = k.late; if (!q || q.count >= q.cap) return null;
      const i = q.count++; q.mesh.count = q.count; q.mesh.visible = true; q.mesh.setMatrixAt(i, M); q.mesh.setColorAt(i, C.set(color)); q.off.setXYZ(i, ox, oy, 0);
      q.mesh.instanceMatrix.needsUpdate = q.mesh.instanceColor.needsUpdate = q.off.needsUpdate = q.fx.needsUpdate = true; return { k: q, i };
    }
    const key = Math.floor(c[0] / k.sq) * 9973 + Math.floor(c[2] / k.sq); let q = k.squares.get(key); if (!q) k.squares.set(key, q = { rec: [] });
    q.rec.push([M.clone(), color, ox, oy]); return { k: q, i: q.rec.length - 1 };
  }
  make(k, q, cap) {
    const g = new THREE.BufferGeometry(); for (const a in k.geo.attributes) g.setAttribute(a, k.geo.attributes[a]); if (k.geo.index) g.setIndex(k.geo.index); // squares share the shape, not the per-piece data
    q.cap = cap; q.count = q.rec.length; q.lo = q.mlo = 1e9; q.hi = q.mhi = -1; const m = q.mesh = new THREE.InstancedMesh(g, k.mat, cap); m.name = k.name; m.count = q.count; m.castShadow = k.cast; m.receiveShadow = k.receive; m.matrixAutoUpdate = false;
    q.fx = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); q.off = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); for (const h of [g, k.lod && (q.lo2 = new THREE.BufferGeometry())]) if (h) { if (h !== g) { for (const a in k.lod[0].attributes) h.setAttribute(a, k.lod[0].attributes[a]); h.setIndex(k.lod[0].index); q.hi2 = g; q.lodAt = k.lod[1]; } h.setAttribute('aFx', q.fx); h.setAttribute('aOff', q.off); } m.setColorAt(0, C.set(0xffffff));
    q.rec.forEach((r, i) => { m.setMatrixAt(i, r[0]); m.setColorAt(i, C.set(r[1])); q.off.setXYZ(i, r[2], r[3], 0); }); q.rec = null; this.scene.add(m); this.all.push(q); q.far = k.far;
  }
  build() {
    this.built = true; for (const k of Object.values(this.kinds)) {
      for (const q of k.squares.values()) { this.make(k, q, q.rec.length); q.mesh.computeBoundingSphere(); q.mesh.boundingSphere.radius += 4; }
      if (k.extra) { k.late = { rec: [] }; this.make(k, k.late, k.extra); k.late.far = 1e9; k.late.mesh.frustumCulled = k.late.mesh.visible = false; }
    }
  }
  cull(x, z, near = 1) { for (const q of this.all) if (q.far < 1e8 || q.lo2 && q.mesh.boundingSphere) { const s = q.mesh.boundingSphere, d = Math.hypot(s.center.x - x, s.center.z - z) - s.radius; if (q.far < 1e8) q.mesh.visible = d < q.far * near; if (q.lo2) { const far = q.mesh.geometry === q.lo2; q.mesh.geometry = d > q.lodAt - (far ? 8 : 0) ? q.lo2 : q.hi2; } } }
  fx(h, a, b, c, d, melt) {
    if (!h) return; const { k, i } = h; k.fx.setXYZW(i, a, b, c, d); k.lo = Math.min(k.lo, i); k.hi = Math.max(k.hi, i);
    if (melt !== undefined) { k.off.setZ(i, melt); k.offDirty = true; }
  }
  matrix(h, m) { h.k.mesh.setMatrixAt(h.i, m); h.k.mlo = Math.min(h.k.mlo, h.i); h.k.mhi = Math.max(h.k.mhi, h.i); }
  // Paint one piece another color; returns the old one so it can be put back.
  tint(h, c) { const a = h.k.mesh.instanceColor, old = [a.getX(h.i), a.getY(h.i), a.getZ(h.i)]; if (Array.isArray(c)) a.setXYZ(h.i, ...c); else { C.set(c); a.setXYZ(h.i, C.r, C.g, C.b); } a.needsUpdate = true; return old; }
  getMatrix(h, m) { h.k.mesh.getMatrixAt(h.i, m); return m; }
  flush() { // upload only the rows that changed
    for (const k of this.all) {
      if (k.hi >= k.lo) { k.fx.clearUpdateRanges(); k.fx.addUpdateRange(k.lo * 4, (k.hi - k.lo + 1) * 4); k.fx.needsUpdate = true; if (k.offDirty) { k.off.clearUpdateRanges(); k.off.addUpdateRange(k.lo * 3, (k.hi - k.lo + 1) * 3); k.off.needsUpdate = true; k.offDirty = false; } k.lo = 1e9; k.hi = -1; }
      if (k.mhi >= k.mlo) { const a = k.mesh.instanceMatrix; a.clearUpdateRanges(); a.addUpdateRange(k.mlo * 16, (k.mhi - k.mlo + 1) * 16); a.needsUpdate = true; k.mlo = 1e9; k.mhi = -1; }
    }
  }
}

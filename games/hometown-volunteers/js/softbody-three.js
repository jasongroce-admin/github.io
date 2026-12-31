// 3D adapter for three.js skinned or plain meshes. Soft offsets are added in the vertex shader, before the skeleton moves the point,
// so nothing is rebuilt and the soft part turns with the body. One SoftBody per character, any number of its meshes.
import * as THREE from 'three';
import { SoftSim } from './softbody-core.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, a = new V3(), b = new V3(), m = new M4(), q = [0, 0, 0];
// a direction, not a place: leaves the movement part of the matrix out
const turn = (o, M) => { const e = M.elements; return b.set(e[0] * o[0] + e[4] * o[1] + e[8] * o[2], e[1] * o[0] + e[5] * o[1] + e[9] * o[2], e[2] * o[0] + e[6] * o[1] + e[10] * o[2]); };
const HEAD = n => `
attribute float soft;uniform vec4 sbAt[${n}];uniform vec3 sbOff[${n}];uniform float sbTurn[${n}];
vec3 sbSwing(vec3 r,vec3 o,float L){float l=length(o);if(l<1e-5)return r;vec3 k=normalize(cross(vec3(0.,-1.,0.),o)+vec3(1e-7));float t=min(l/L,1.4),c=cos(t),s=sin(t);return r*c+cross(k,r)*s+k*dot(k,r)*(1.-c);}
vec3 sbPos(vec3 p,inout vec3 n){if(soft<=0.)return p;vec3 d=vec3(0.),g=vec3(0.),p0=p,n0=n;float sum=0.;mat3 J=mat3(0.);
for(int i=0;i<${n};i++){vec3 r=p0-sbAt[i].xyz;float R=sbAt[i].w;
if(sbTurn[i]>0.){if(soft>float(i)+1.5&&soft<float(i)+2.5){float s=fract(soft);vec3 o=sbOff[i]*s*2.;p=sbAt[i].xyz+sbSwing(r,o,sbTurn[i]);n=sbSwing(n0,o,sbTurn[i]);return p;}continue;}
if(soft>1.)continue;float s=max(0.,1.-dot(r,r)/(R*R)),w=s*s;d+=w*sbOff[i];sum+=w;vec3 e=-4.*s*r/(R*R);g+=e*dot(sbOff[i],n0);}
if(soft>1.)return p;float k=soft/max(1.,sum);n=normalize(n0-g*k);return p+d*k;}`;
/*  soft, one number a vertex: 0 is pinned, up to 1 moves with the nearby "push" anchors.
    2 + i + s means it hangs from "swing" anchor i, s (0 to .49) of the way down, and turns about that anchor without stretching. */

/** Adds the bend to a material, on top of whatever that material's own shader changes are. Returns a copy: share it only within one character. */
export function soften(mat, U, n) {
  const M = mat.clone(), was = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat); M.userData = { ...mat.userData }; M.onBeforeCompile = (s, r) => {
    was?.call(M, s, r); Object.assign(s.uniforms, U); let v = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD(n)); v = v.replace('void main() {', 'void main() {\nvec3 sbN=normal;vec3 sbP=sbPos(position,sbN);').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=sbN;'); s.vertexShader = v.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=sbP;');
  }; M.customProgramCacheKey = () => 'soft' + n + (key ? key() : was?.toString() || ''); return M;
}

/**
 * anchors: [{ bone, at: [x, y, z], radius, freq, zeta, mass, max, inertia, swing }]
 *   at is in the model's rest pose. bone is the THREE.Bone (or any Object3D) it rides on. inertia 0..1 is how much of the body's movement it feels.
 *   swing: length in metres of something that hangs from the anchor (a ponytail, a strap). Leave it out for cloth and soft areas.
 */
export class SoftBody {
  constructor({ anchors, links, rest, step = 1 / 240 }) {
    this.A = anchors.map(o => ({ inertia: 1, radius: .15, ...o, at: new V3(...o.at), p: new V3(), v: new V3(), local: new V3(), inv: new M4() })); this.sim = new SoftSim({ anchors: this.A.map(o => ({ mass: o.mass, freq: o.freq, zeta: o.zeta, max: o.max })), links, step }); this.fresh = true; this.weight = 1; this.meshes = [];
    for (const o of this.A) { if (rest) o.inv.copy(rest(o.bone)); else { o.bone.updateWorldMatrix(true, false); o.inv.copy(o.bone.matrixWorld).invert(); } o.local.copy(o.at).applyMatrix4(o.inv); } const n = this.n = this.A.length;
    this.U = { sbAt: { value: this.A.map(o => new THREE.Vector4(o.at.x, o.at.y, o.at.z, o.radius)) }, sbOff: { value: this.A.map(() => new V3()) }, sbTurn: { value: this.A.map(o => o.swing || 0) } };
  }
  /** weight(x, y, z, i) gives the "soft" number for each rest-pose vertex. A geometry shared with other characters is copied first. */
  add(mesh, weight, { shadow = true } = {}) {
    const g0 = mesh.geometry, g = new THREE.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index); for (const e of g0.groups) g.addGroup(e.start, e.count, e.materialIndex); g.userData = g0.userData; g.boundingSphere = g0.boundingSphere;
    const P = g.attributes.position, W = new Float32Array(P.count); for (let i = 0; i < P.count; i++) W[i] = weight(P.getX(i), P.getY(i), P.getZ(i), i); g.setAttribute('soft', new THREE.BufferAttribute(W, 1)); mesh.geometry = g; const hard = mesh.material; mesh.material = Array.isArray(hard) ? hard.map(e => soften(e, this.U, this.n)) : soften(hard, this.U, this.n);
    if (shadow) { const h = Array.isArray(hard) ? hard[0] : hard, d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: h.side, map: h.alphaTest ? h.map : null, alphaTest: h.alphaTest || 0 }); mesh.customDepthMaterial = soften(d, this.U, this.n); }
    this.meshes.push({ mesh, g0, hard, soft: mesh.material, g }); return this;
  }
  /** Call once a frame, after the skeleton has moved. weight 0 costs nothing: use it for characters far from the camera. */
  update(dt, weight = 1) {
    if (weight <= 0 || !(dt > 0)) { if (this.weight > 0) { this.weight = 0; this.sim.reset(); for (const o of this.U.sbOff.value) o.set(0, 0, 0); } this.fresh = true; return; } this.weight = weight;
    this.A.forEach((o, i) => { o.bone.updateWorldMatrix(true, false); a.copy(o.local).applyMatrix4(o.bone.matrixWorld); if (this.fresh || a.distanceTo(o.p) > .5 + 14 * dt) { o.v.set(0, 0, 0); o.p.copy(a); this.skip = true; } b.copy(a).sub(o.p).divideScalar(dt); if (this.skip) b.set(0, 0, 0); // a jump across town is not a movement
      const k = -o.inertia / Math.min(dt, this.sim.maxCatchUp), L = 60, c = e => Math.max(-L, Math.min(L, e)); if (this.fresh || this.skip) this.sim.accel(i, 0); else this.sim.accel(i, c((b.x - o.v.x) * k), c((b.y - o.v.y) * k), c((b.z - o.v.z) * k)); o.v.copy(b); o.p.copy(a); this.skip = false; }); this.fresh = false;
    this.sim.advance(dt); this.A.forEach((o, i) => { this.sim.get(i, q); m.multiplyMatrices(o.bone.matrixWorld, o.inv).invert(); this.U.sbOff.value[i].copy(turn(q, m)).multiplyScalar(weight); });
  }
  /** Puts the original geometry and materials back. */
  remove() { for (const e of this.meshes) { e.mesh.geometry = e.g0; e.mesh.material = e.hard; e.mesh.customDepthMaterial?.dispose(); e.mesh.customDepthMaterial = undefined; e.g.deleteAttribute('soft'); for (const x of [e.soft].flat()) x.dispose(); } this.meshes.length = 0; }
}

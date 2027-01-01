// Wild animals of east-central Indiana, for the trail. Shapes come from data/wildlife.json: bodies blended from round
// muscles, with the fur, markings and bones worked out with them. Four-legged animals walk with the same feet-first
// gait as the town's dogs (pets.js). Everything here is loaded only when somebody takes the trail, and let go after.
import * as THREE from 'three';
import { Pet } from './pets.js';
import { clamp, damp, LITE, wrapAngle } from './util.js';
const V3 = THREE.Vector3, raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
let DATA, wait; export const loadWild = () => wait ||= fetch('data/wildlife.json').then(r => r.json()).then(d => { for (const k of Object.values(d)) { k.P = new Uint16Array(raw(k.pos)); k.N = new Int8Array(raw(k.nor)); k.B = new Uint8Array(raw(k.bone)); k.W = new Uint8Array(raw(k.w)); k.C = new Uint8Array(raw(k.col)); k.F = new Uint8Array(raw(k.fur)); k.I = new Uint16Array(raw(k.ix)); for (const q of ['pos', 'nor', 'bone', 'w', 'col', 'fur', 'ix']) delete k[q]; } return DATA = d; }).catch(e => { wait = null; throw e; });
export const wild = k => DATA?.[k];

// Everything made for one visit is kept in a bin, so leaving can hand all of it back.
export class Bin {
  constructor() { this.L = new Set(); this.geo = new Map(); }
  add(...o) { for (const q of o) this.L.add(q); return o[0]; }
  empty() { for (const q of this.L) q.dispose?.(); this.L.clear(); this.geo.clear(); }
}
const lin = new Float32Array(256).map((_, i) => { const c = i / 255; return c < .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
function shape(bin, kind, shells) {
  const id = kind + shells; if (bin.geo.has(id)) return bin.geo.get(id); const k = DATA[kind], n = k.n, p = new Float32Array(n * 3), c = new Float32Array(n * 3), f = new Float32Array(n); for (let i = 0; i < n * 3; i++) { p[i] = k.lo[i % 3] + k.P[i] / 65535 * k.q; c[i] = lin[k.C[i]]; } for (let i = 0; i < n; i++) f[i] = k.F[i] / 255 * k.fm;
  const A = { position: new THREE.BufferAttribute(p, 3), normal: new THREE.BufferAttribute(k.N, 3, true), color: new THREE.BufferAttribute(c, 3), aL: new THREE.BufferAttribute(f, 1), skinIndex: new THREE.BufferAttribute(k.B, 4), skinWeight: new THREE.BufferAttribute(k.W, 4, true) }, ix = new THREE.BufferAttribute(k.I, 1), set = (g, s) => { g.setIndex(ix); for (const a in A) g.setAttribute(a, A[a]); if (s) { g.setAttribute('aS', new THREE.InstancedBufferAttribute(Float32Array.from({ length: s }, (_, i) => (i + 1) / s), 1)); g.instanceCount = s; } g.boundingSphere = new THREE.Sphere(new V3(0, k.q / 2, 0), k.q * 1.2); return bin.add(g); }, r = [set(new THREE.BufferGeometry()), shells ? set(new THREE.InstancedBufferGeometry(), shells) : null]; bin.geo.set(id, r); return r;
}
// Fur is a few thin layers over the skin, each with fewer hairs than the one below it.
function coat(bin, cell, shell, rough = .9) {
  const id = `m${cell}${shell}${rough}`; if (bin.geo.has(id)) return bin.geo.get(id); const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, envMapIntensity: .8 }); m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float aL; varying vec3 vF; varying float vS,vL; ${shell ? 'attribute float aS;' : ''}`).replace('#include <begin_vertex>', `vec3 transformed=position; vF=position; vL=aL; ${shell ? 'vS=aS; transformed+=normalize(normal)*aL*aS*.62+vec3(0.,-.42,-.62)*aL*aS*aS;' : 'vS=0.; transformed+=normal*aL*.10;'}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vF; varying float vS,vL; float hF(vec3 p){ p=fract(p*vec3(.1031,.1137,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }`).replace('#include <color_fragment>', `#include <color_fragment>\n float rF=hF(floor(vF*${cell}.+400.)); ${shell ? 'if(vL<.0012||rF<vS*.96) discard; diffuseColor.rgb*=mix(.72,1.12,vS)*(.90+.20*rF);' : 'diffuseColor.rgb*=(vL<.0012?.94:.70)+.14*rF;'}`).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n { float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.); reflectedLight.directDiffuse*=1.+rim*.5; }'); }; m.customProgramCacheKey = () => 'wild' + shell + cell; bin.geo.set(id, m); return bin.add(m);
}
const plain = (bin, c, r = .1, o = {}) => { const id = 'p' + c + r; return bin.geo.get(id) || (bin.geo.set(id, bin.add(new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o }))), bin.geo.get(id)); };
const PAR = { spine: 'pelvis', chest: 'spine', neck: 'chest', head: 'neck', earL: 'head', earR: 'head', tail1: 'pelvis', tail2: 'tail1', tail3: 'tail2', body: null, wingL: 'body', wingR: 'body', tail: 'body', legL: 'body', legR: 'body', shinL: 'legL', shinR: 'legR' }; for (const s of 'LR') for (const q of 'fh') Object.assign(PAR, { [q + s + 1]: q === 'f' ? 'chest' : 'pelvis', [q + s + 2]: q + s + 1, [q + s + 3]: q + s + 2 });
const CELL = { deer: 300, buck: 300, fawn: 380, rabbit: 620, squirrel: 760, fox: 420, raccoon: 440, turkey: 260, heron: 260, owl: 420 };

/** One animal. Its bones, body, fur, eyes and nose. */
export class Beast {
  constructor(G, bin, parent, kind, o = {}) {
    const k = this.k = DATA[kind], J = this.J = k.J, shells = o.shells ?? (k.fm > .0015 ? LITE ? 5 : 10 : 0), [g, f] = shape(bin, kind, shells), cell = CELL[kind] || 500; this.G = G; this.bin = bin; this.kind = kind; this.root = new THREE.Group(); this.b = {}; const list = k.bones.map(n => { const b = this.b[n] = new THREE.Bone(); b.name = n; if (/h.1/.test(n)) b.rotation.order = 'ZXY'; return b; }), up = n => { if (k.par) return k.par[n]; let p = n === 'neck' && !J.chest ? 'body' : n === 'neck2' ? 'neck' : n === 'head' && J.neck2 ? 'neck2' : n === 'head' && !J.neck ? 'body' : PAR[n]; return p; };
    for (const n of k.bones) { const p = up(n), j = J[n], q = p ? J[p] : [0, 0, 0]; this.b[n].position.set(j[0] - q[0], j[1] - q[1], j[2] - q[2]); this.b[n].rest = this.b[n].position.clone(); (p ? this.b[p] : this.root).add(this.b[n]); }
    const sk = new THREE.Skeleton(list, k.bones.map(n => new THREE.Matrix4().makeTranslation(-J[n][0], -J[n][1], -J[n][2]))); bin.add(sk); this.body = new THREE.SkinnedMesh(g, coat(bin, cell, 0, o.rough)); this.fur = f ? new THREE.SkinnedMesh(f, coat(bin, cell, 1, o.rough)) : null; for (const q of [this.body, this.fur]) if (q) { q.bind(sk, new THREE.Matrix4()); q.frustumCulled = false; q.receiveShadow = true; this.root.add(q); } this.body.castShadow = true;
    const H = this.b.head, at = (geo, mat, v) => { const e = new THREE.Mesh(bin.add(geo), mat); e.position.set(v[0] - J.head[0], v[1] - J.head[1], v[2] - J.head[2]); H.add(e); return e; }; if (k.eye) for (const s of [1, -1]) { const e = at(new THREE.SphereGeometry(k.eyer, 16, 12), plain(bin, k.iris || 0x120a06, .04), [k.eye[0] * s, k.eye[1], k.eye[2]]); if (k.iris) { const p = new THREE.Mesh(bin.add(new THREE.SphereGeometry(k.eyer * .8, 14, 10)), plain(bin, 0x040404, .03)); p.position.set(s * k.eyer * (k.ahead ? .05 : .42), 0, k.eyer * (k.ahead ? .42 : .12)); e.add(p); } } if (k.nose) at(new THREE.SphereGeometry(k.noser, 14, 10).scale(1.15, .8, .7), plain(bin, 0x0d0b0b, .28), k.nose);
    if (kind === 'buck') this.antlers(); parent.add(this.root); this.s = o.s || 1; this.root.scale.setScalar(this.s); this.h = (J.fL1?.[1] || .3) * 1.12; this.x = this.z = this.y = this.yaw = this.v = this.ph = 0; this.cat = false; for (const n of ['sit', 'lie', 'wag', 'look', 'nod', 'tilt', 'up']) this[n] = 0; this.want = { sit: 0, lie: 0, wag: 0, look: 0, nod: 0, tilt: 0, up: 0 }; this.t = Math.random() * 9; this.flag = 0; this.wantFlag = 0;
  }
  // Ten points: a main beam that sweeps out and forward, brow tines and three more on each side.
  antlers() {
    const J = this.J.head, bin = this.bin, m = plain(bin, 0xb79b74, .55), tip = plain(bin, 0xe6d9bf, .45), tube = (P, r0, r1) => { const c = new THREE.CatmullRomCurve3(P.map(p => new V3(...p))), g = new THREE.TubeGeometry(c, 18, 1, 9), a = g.attributes.position, v = new V3(), q = new V3(); for (let i = 0; i <= 18; i++) { c.getPointAt(i / 18, q); const r = r0 + (r1 - r0) * (i / 18) ** .8; for (let j = 0; j <= 9; j++) { const n = i * 10 + j; v.fromBufferAttribute(a, n).sub(q).multiplyScalar(r * (1 + .09 * Math.sin(j * 2.4 + i))).add(q); a.setXYZ(n, v.x, v.y, v.z); } } g.computeVertexNormals(); return bin.add(g); };
    for (const s of [1, -1]) { const o = new THREE.Group(), X = L => L.map(([x, y, z]) => [x * s, y, z]), add = (P, a, b) => { const q = new THREE.Mesh(tube(X(P), a, b), m); q.castShadow = true; o.add(q); const e = P.at(-1), t = new THREE.Mesh(bin.add(new THREE.SphereGeometry(b * 1.05, 8, 6)), tip); t.position.set(e[0] * s, e[1], e[2]); o.add(t); }; add([[.032, .052, .015], [.075, .13, -.05], [.165, .22, -.065], [.225, .285, .03], [.215, .315, .15], [.165, .325, .235]], .0165, .006); add([[.045, .08, -.005], [.05, .13, .035], [.048, .175, .055]], .0085, .003); add([[.15, .215, -.06], [.165, .30, -.035], [.16, .385, -.01]], .011, .0035); add([[.222, .28, .02], [.228, .365, .045], [.215, .44, .06]], .010, .0035); add([[.218, .313, .135], [.215, .375, .15], [.205, .42, .155]], .0085, .003); const r = new THREE.Mesh(bin.add(new THREE.TorusGeometry(.018, .006, 7, 14)), m); r.position.set(.034 * s, .057, .013); r.rotation.set(1.2, .4 * s, 0); o.add(r); o.position.set(0, .01, -.02 + .02); this.b.head.add(o); } void J;
  }
  place(x, z, yaw) { this.x = x; this.z = z; this.yaw = yaw; return this; }
  // The town dogs' gait, scaled to this body, then what only this animal does: a raised white tail, ears that turn.
  gait(dt, y = 0) {
    const s = this.s, v = this.v; this.v = v / s; Pet.prototype.pose.call(this, dt); this.v = v; this.root.position.set(this.x, y, this.z); this.flag = damp(this.flag, this.wantFlag, 9, dt); const b = this.b, t = this.t;
    if (/deer|buck|fawn/.test(this.kind)) { b.tail1.rotation.x += this.flag * 2.5; b.tail2.rotation.x += this.flag * .25; b.tail1.rotation.z = this.flag * Math.sin(t * 11) * .35 + (Math.sin(t * .9 + this.ph) > .93 ? Math.sin(t * 26) * .4 : 0); const e = Math.sin(t * .43 + this.h * 9), a = Math.sin(t * .31 + 2); b.earL.rotation.y = e > .5 ? (e - .5) * 1.5 : 0; b.earR.rotation.y = a > .4 ? -(a - .4) * 1.5 : 0; }
    else if (this.kind === 'fox') { b.tail1.rotation.x += .12; b.tail2.rotation.y += Math.sin(t * 1.3) * .12; b.tail3.rotation.y += Math.sin(t * 1.3 - .6) * .16; } else if (this.kind === 'squirrel') { const f = Math.max(0, Math.sin(t * .8)) ** 6; b.tail1.rotation.x += f * Math.sin(t * 19) * .22 + .05; b.tail2.rotation.x += f * Math.sin(t * 19 - .9) * .25; } else if (this.kind === 'rabbit') b.head.rotation.x += Math.sin(t * 15) * .012 * (this.v < .1 ? 1 : 0);
    this.after?.(dt);
  }
  // Toward a point, turning like something with weight.
  go(dt, to, sp, near = .25) { let v = 0; if (to) { const dx = to[0] - this.x, dz = to[1] - this.z, d = Math.hypot(dx, dz); if (d > near) { const a = wrapAngle(Math.atan2(dx, dz) - this.yaw); this.yaw += clamp(a, -1, 1) * Math.min(1, dt * (2.2 + sp * .7)); v = Math.abs(a) > 1.3 ? Math.min(sp, .6 * this.h * this.s * 1.6) : Math.min(sp, .25 + (d - near) * 2); } } this.v = damp(this.v, v, v > this.v ? 2.6 : 5, dt); if (this.v < .015) this.v = 0; this.x += Math.sin(this.yaw) * this.v * dt; this.z += Math.cos(this.yaw) * this.v * dt; return v > 0; }
  face(x, z, dt, k = 2.5) { this.yaw += wrapAngle(Math.atan2(x - this.x, z - this.z) - this.yaw) * (1 - Math.exp(-dt * k)); }
  lookAt(x, z) { return clamp(wrapAngle(Math.atan2(x - this.x, z - this.z) - this.yaw), -1.25, 1.25); }
}

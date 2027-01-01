// Builds Kennard from data/kennard.json: roads, every building as burnable
// panels, trees, poles, signs and ground. x is east, z is south, 1 unit = 1 m.
import { prepare as pondMap } from './pond.js';
import { prepare as lotMap, draw as drawLot, slabs as lotSlabs, holes } from './lot.js';
import { prepare as home, flatten, solids as homeSolids, farOut as homeFar, YARD } from './homestead.js';
import { prepare as north, LAWNS, pads, awnings, church } from './north.js';
import { PERIOD as P0 } from './photos.js';
import { facade, wallOn, extras } from './facade.js';
import { blockStyle } from './blocks.js';
import { yard, courtSign, inYard } from './yard.js';
import * as THREE from 'three';
import { townHall } from './townhall.js';
import { mirrorUniforms } from './look.js';
import { SWAY, softU } from './sway.js';
import { LITE, rng, hashStr, pick, clamp, inPoly, segDist, leafTexture, windowTexture, canvasTex } from './util.js';
import { fxPatch, Registry, shared } from './materials.js';
import { makeCell, makeObject } from './sim.js';
import { Terrain, slopes } from './terrain.js';
import { park, court } from './places.js';

const UP = [0, 1, 0], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const HOUSE_COL = [0xf3f1ea, 0xe9e2cf, 0xcfd4d3, 0xb9c4b4, 0xaebdca, 0xd7c6a8, 0xe8dcae, 0xf5f3ee, 0xa9b0b3, 0x9a4a3c, 0xc9b79c];
const ROOF_COL = [0x6a6a6c, 0x5b4f46, 0x44474b, 0x6d5d50, 0x565f58, 0x7b7470];
const LEAF_COL = [0x6d8a37, 0x7f9340, 0xc08a2c, 0xc4622a, 0x5c7a30, 0xa8913a, 0x8c9a45, 0xb3472a];

export async function loadTown() { const [a, b] = await Promise.all(['data/kennard.json', 'data/terrain.json'].map(async u => { const r = await fetch(u); if (!r.ok) throw new Error('Town map did not load'); return r.json(); })); a.terrain = b; return pondMap(lotMap(north(home(a)))); }

function triGeo(mirror) {
  const g = new THREE.BufferGeometry(), s = mirror ? -1 : 1, p = [[-.5 * s, -.5], [.5 * s, -.5], [-.5 * s, .5]]; if (mirror) p.reverse();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p.flatMap(a => [a[0], a[1], 0]), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(p.flatMap(a => [a[0] + .5, a[1] + .5]), 2)); return g;
}

const SIDEWALKS = new Set(['1011918912', '1011918913', '1011918916']);
// Leaves lean with the wind and with a truck's wake: more the higher they hang, and each trembles a little on its own.
const LEAFSWAY = `if(uLeaf>.5&&uLeaf<1.5){vec3 at=instanceMatrix[3].xyz,w=give(at.xz)*(.02+.035*clamp(at.y*.3,0.,2.));w.y=-dot(w.xz,w.xz)*.8;mat3 im=mat3(instanceMatrix);transformed+=(w*im)/max(vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])),vec3(1e-4));}
#include <project_vertex>`;
export class Town {
  constructor(scene, data, S, noise, { quality = 1 } = {}) {
    this.scene = scene; this.data = data; this.S = S; this.noise = noise; this.q = quality;
    this.reg = new Registry(scene); this.stone = []; this.buildings = []; this.trees = []; this.circles = []; this.slabs = []; this.covers = []; this.parkSpots = [{ x: 14.7, z: -4.6, yaw: Math.PI }, { x: 28.7, z: -4.4, yaw: 0 }, { x: -174, z: -30, yaw: Math.PI / 2 }, { x: -174, z: -18, yaw: -Math.PI / 2 }]; this.grid = new Map();
    this.roads = data.roads.filter(r => r.pts.length > 1); for (const r of this.roads) if (SIDEWALKS.has(r.osm)) { r.width = 1.4; r.walk = true; } // the map calls these footpaths; in town they are concrete sidewalks
    this.core = data.meta.townCore || [-300, -300, 300, 300];
    this.areas = (data.meta.renderAreas || [this.core]).map(a => a.bounds || a.box || a); this.kinds(); this.roadIndex(); { const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], T = this.terrain = new Terrain(data.terrain); data.terrain = null; T.level([...data.buildings.flatMap(b => [b.poly, ...(b.parts || []).map(p => p.poly)]), box(-53, 476, -40, 496), box(-52, 452, -41, 467), box(106, -62, 118, -53), box(-8, 440, 4, 451)]); T.level((data.water || []).map(w => w.poly), 0); flatten(T); T.upload(); } this.makeGround(); this.makeRoads();
    for (const b of data.buildings) this.building(b); this.raised = true; lotSlabs(this);
    this.trainingGround(); this.farm(); homeSolids(this); pads(this);
    this.makeSlabs(); park(this); court(this); yard(this); { const c = this.data.features?.courts?.[0]; if (c?.name) courtSign(this, c.name); } this.makeTrees(); this.makePoles(); this.makeSigns(); this.makeHydrants(); this.reg.build(); homeFar(this.reg);
  }
  kinds() {
    const S = this.S, D = THREE.DoubleSide, plane = () => new THREE.PlaneGeometry(1, 1), box = () => new THREE.BoxGeometry(1, 1, 1);
    const std = (o) => new THREE.MeshStandardMaterial({ roughness: .85, ...o });
    const K = (n, g, m, period, opt) => this.reg.kind(n, g, fxPatch(m, { period }), opt);
    for (const [n, s, p] of [['siding', S.siding, P0.siding], ['brick', S.brick, P0.brick], ['metal', S.metal, P0.metal], ['wood', S.wood, 1.2]])
      K(n, plane(), std({ ...s, side: D, metalness: n === 'metal' ? .35 : 0, roughness: n === 'metal' ? .5 : .82 }), p, { extra: 60 });
    for (const [n, s, p] of [['siding', S.siding, P0.siding], ['brick', S.brick, P0.brick], ['metal', S.metal, P0.metal], ['shingle', S.shingle, P0.shingle], ['metalRoof', S.metal, P0.metal]]) for (const m of [0, 1]) K(n + 'Tri' + m, triGeo(m), std({ ...s, side: D }), p);
    K('flat', plane(), std({ ...S.gravel, color: 0xffffff, side: D, roughness: .95 }), 1.6);
    K('block', plane(), std({ ...S.block, side: D }), .8);
    K('shingle', plane(), std({ ...S.shingle, side: D, roughness: .93 }), P0.shingle); K('metalRoof', plane(), std({ ...S.metal, side: D, metalness: .5, roughness: .42 }), P0.metal);
    const glass = lit => new THREE.MeshPhysicalMaterial({ map: windowTexture(lit), roughness: .04, metalness: 0, ior: 2.1, envMapIntensity: 1.5, side: D, ...(lit ? { emissive: 0xffb460, emissiveIntensity: .32, emissiveMap: windowTexture(true) } : {}) });
    K('glass', plane(), glass(false), 0, { cast: false, far: 620 }); K('glassLit', plane(), glass(true), 0, { cast: false, far: 620 }); K('glassDark', plane(), new THREE.MeshPhysicalMaterial({ color: 0x0c1115, roughness: .06, metalness: 0, ior: 1.7, envMapIntensity: .9, side: D }), 0, { cast: false, far: 620 });
    // Window casing: four boards, a middle rail and a sill, proud of the wall.
    const parts = [[-.5, 0, .09, 1.06], [.5, 0, .09, 1.06], [0, .5, 1.06, .1], [0, 0, 1, .045], [0, -.5, 1.16, .1]].map(([x, y, w, h], i) => new THREE.BoxGeometry(w, h, i === 4 ? .17 : .1).translate(x, y, i === 4 ? .05 : .02));
    K('frame', mergeSimple(parts), std({ roughness: .6 }), 0, { cast: false, far: 260 });
    const door = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (const [x, y, a, b] of [[16, 18, 42, 70], [70, 18, 42, 70], [16, 104, 42, 130], [70, 104, 42, 130]]) { g.fillStyle = 'rgba(0,0,0,.30)'; g.fillRect(x, y, a, b); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x + 4, y + 5, a - 6, b - 7); } g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(116, 140, 5, 0, 7); g.fill(); }, { repeat: false });
    K('door', plane(), std({ map: door, roughness: .5, side: D }), 0, { far: 420 });
    const gd = canvasTex(256, 256, (g, w) => { g.fillStyle = '#f2f2ef'; g.fillRect(0, 0, w, w); for (let r = 0; r < 4; r++) { g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(0, r * 64, w, 3); for (let c = 0; c < 4; c++) { g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 3; g.strokeRect(c * 64 + 9, r * 64 + 14, 46, 38); if (r === 1) { g.fillStyle = '#1c252c'; g.fillRect(c * 64 + 11, r * 64 + 16, 42, 34); } } } }, { repeat: false });
    K('gdoor', plane(), std({ map: gd, roughness: .5, side: D }), 0);
    K('box', box(), std({ roughness: .75 }), 0, { extra: 500, far: 420 });
    { // roots flare at the foot, the stem wanders a little and runs out to a twig inside the crown
      const limb = (sides, rows) => { const g = new THREE.CylinderGeometry(1, 1, 1, sides, rows, true), p = g.attributes.position, R = [[0, .74], [.03, .60], [.09, .50], [.3, .42], [.55, .33], [.75, .22], [.9, .12], [1, .03]], rad = t => { for (let i = 1; i < R.length; i++) if (t <= R[i][0]) { const [a, x] = R[i - 1], [b, y] = R[i]; return x + (y - x) * (t - a) / (b - a); } return .03; }; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + .5, a = Math.atan2(p.getZ(i), p.getX(i)), foot = Math.max(0, 1 - t / .07), q = rad(t) * (1 + .05 * Math.sin(a * 3 + t * 9) + foot * .20 * Math.sin(a * 5)); p.setXYZ(i, Math.cos(a) * q + Math.sin(t * 7) * .10 * t, p.getY(i), Math.sin(a) * q + Math.sin(t * 5 + 1) * .10 * t); } g.computeVertexNormals(); return g; }; const map = S.bark.map.clone(), nm = S.bark.normalMap.clone(); for (const m of [map, nm]) { m.repeat.set(2, 9); m.needsUpdate = true; } const bark = std({ map, normalMap: nm, normalScale: new THREE.Vector2(1.5, 1.5), roughness: 1 }); K('trunk', limb(13, 14), bark, 0, { lod: [limb(7, 5), 40] }); K('branch', limb(7, 5), bark.clone(), 0, { lod: [limb(4, 2), 30], far: 380 }); }
    const lt = S.leaf || leafTexture(); K('leaf', plane(), std({ map: lt, alphaTest: .4, side: D, roughness: 1 }), 0); const lm = this.reg.kinds.leaf.mat, ob = lm.onBeforeCompile; lm.defines.LEAF = 1;
    lm.onBeforeCompile = sh => { ob(sh); if (S.twig) { sh.uniforms.uTwig = { value: S.twig }; sh.fragmentShader = 'uniform sampler2D uTwig; float isTwig=0.;\n' + sh.fragmentShader; } Object.assign(sh.uniforms, softU); sh.vertexShader = SWAY + sh.vertexShader.replace('#include <project_vertex>', LEAFSWAY).replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=normalMatrix*vec3(cos(aOff.x)*cos(aOff.y),sin(aOff.y),sin(aOff.x)*cos(aOff.y));'); // leaves glow a little with light from behind, and never flip dark
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef BARE\n' + (S.twig ? ' isTwig=0.; vec2 tx=vMapUv*512.; float twigL=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx))))); vec4 twigC=texture2D(uTwig,vMapUv);\n' : '') + ' if(vColor.g<vColor.r*1.25||vColor.b<vColor.r*.72) ' + (S.twig ? '{ float dn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(twigC.a*1.35<mix(.45,.12+.88*dn,clamp(twigL,0.,1.))) discard; diffuseColor=vec4(twigC.rgb*.85,1.); isTwig=1.; }' : '{ vec2 q=vMapUv-vec2(.5,0.); float bx=abs(q.x), w=.013*(1.15-vMapUv.y), sd=fract(vMapUv.y*4.5-bx*3.6+step(0.,q.x)*.5), t2=fract((vMapUv.y+bx)*9.+step(0.,q.x)*.3); if(!(bx<w||(sd<.075*(1.-bx*1.7)&&bx<.46)||(t2<.07&&bx>.12&&bx<.40&&sd<.45))) discard; diffuseColor=vec4(.17,.145,.125,1.); }') + '\n#endif\n').replace('#include <normal_fragment_begin>', '{ vec3 gn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))); if(abs(dot(gn,normalize(vViewPosition)))<.24) discard; } float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;' + (S.twig ? '\n nonPerturbedNormal-=isTwig*.5*viewMatrix[1].xyz*dot(normal,viewMatrix[1].xyz);' : '')).replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor*=.1; material.specularF90=.08;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.36,.34,.22);'); }; lm.customProgramCacheKey = () => 'leaf'; { const fm = std({ map: lt, alphaTest: .4, side: D, roughness: 1 }); K('leafFar', plane(), fm, 0, { cast: false, receive: false }); fm.onBeforeCompile = lm.onBeforeCompile; fm.customProgramCacheKey = lm.customProgramCacheKey; K('trunkFar', new THREE.CylinderGeometry(.2, .55, 1, 5, 1, true), std({ roughness: 1 }), 0, { cast: false, receive: false, far: 500 }); }
    K('osb', plane(), std({ ...S.wood, side: D }), 1.2, { extra: 2600, cast: false }); K('stud', box(), std({ ...S.wood }), .5, { extra: 6500 });
  }
  // ---- roads ----
  inArea(p) { return this.areas.some(a => p[0] > a[0] && p[0] < a[2] && p[1] > a[1] && p[1] < a[3]); }
  roadIndex() {
    this.segs = []; for (const r of this.roads) for (let i = 1; i < r.pts.length; i++) this.segs.push({ r, a: r.pts[i - 1], b: r.pts[i] });
    this.segGrid = new Map(); const g = 40;
    for (const s of this.segs) {
      const x0 = Math.floor((Math.min(s.a[0], s.b[0]) - 14) / g), x1 = Math.floor((Math.max(s.a[0], s.b[0]) + 14) / g), z0 = Math.floor((Math.min(s.a[1], s.b[1]) - 14) / g), z1 = Math.floor((Math.max(s.a[1], s.b[1]) + 14) / g);
      for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 9973 + j; (this.segGrid.get(k) || this.segGrid.set(k, []).get(k)).push(s); }
    }
  }
  nearSegs(x, z, rad = 0) { const g = 40; if (!rad) return this.segGrid.get(Math.floor(x / g) * 9973 + Math.floor(z / g)) || []; const o = new Set(); for (let i = Math.floor((x - rad) / g); i <= Math.floor((x + rad) / g); i++) for (let j = Math.floor((z - rad) / g); j <= Math.floor((z + rad) / g); j++) for (const s of this.segGrid.get(i * 9973 + j) || []) o.add(s); return [...o]; }
  // Edge distance to the closest drivable surface; negative means on it.
  roadAt(x, z, rad = 0, paved = false) { let best = null, d = 1e9; for (const s of this.nearSegs(x, z, rad)) { if (s.r.kind === 'trail' || s.r.kind === 'rail' || s.r.lot && !this.raised || (paved && s.r.kind !== 'street' && s.r.kind !== 'highway')) continue; const q = segDist(x, z, s.a, s.b), e = q.d - s.r.width / 2; if (e < d) { d = e; best = { ...q, seg: s, r: s.r, edge: e }; } } return best; }
  makeRoads() {
    const S = this.S, mats = this.mats = { conc: new THREE.MeshStandardMaterial({ ...S.concrete, roughness: .9 }), white: new THREE.MeshStandardMaterial({ color: 0xd8d8d0, roughness: .8 }), band: new THREE.MeshStandardMaterial({ ...S.asphalt, color: 0xfffaf0, roughness: .95 }), paved: new THREE.MeshStandardMaterial({ ...S.asphalt, color: 0xdedbd4, roughness: .93 }), gravel: new THREE.MeshStandardMaterial({ ...S.gravel, roughness: 1 }), line: new THREE.MeshStandardMaterial({ color: 0xd9a92c, roughness: .8 }), edge: new THREE.MeshStandardMaterial({ color: 0xd2d2ca, roughness: .8 }), berm: new THREE.MeshStandardMaterial({ ...S.gravel, color: 0xb9b09a, roughness: 1 }) };
    for (const k in mats) slopes(['berm', 'gravel', 'paved'].includes(k) ? frayed(mats[k], this.noise, k) : mats[k]); this.ribbon = null;
    const geo = { berm: [], gravel: [], paved: [], band: [], conc: [], line: [], edge: [], white: [] };
    const ribbon = (pts, off, w, y, tile) => {
      const P = [], U = [], I = [], X = []; let len = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (i) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        for (const s of [-1, 1]) { P.push(pts[i][0] + nx * (off + s * w / 2), y, pts[i][1] + nz * (off + s * w / 2)); U.push((off + s * w / 2) / tile, len / tile); X.push(s * w / 2, 1, w / 2); }
        if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(X, 3)); g.setIndex(I); return g;
    };
    this.ribbon = ribbon; this.roads.forEach((r, i) => {
      if (r.lot) return drawLot(ribbon, geo);
      const y = .012 + (i % 11) * .0012;
      if (r.kind === 'highway' || r.kind === 'street') {
        geo.berm.push(ribbon(r.pts, 0, r.width + 2.6, y - .006, 3)); geo.paved.push(ribbon(r.pts, 0, r.width, y + .02, 5));
        if (r.kind === 'highway') { geo.line.push(ribbon(r.pts, -.12, .11, .055, 1), ribbon(r.pts, .12, .11, .055, 1)); for (const s of [-1, 1]) geo.edge.push(ribbon(r.pts, s * Math.min(3.7, r.width / 2 - .2), .11, .055, 1)); }
        if (r.kerbParking && r.kind === 'highway' || r.width > 10 && r.kind === 'highway') { const w = r.width / 2 - 3.95; for (const s of [-1, 1]) geo.band.push(ribbon(r.pts, s * (3.95 + w / 2), w, y + .028, 7)); this.kerbStalls(r, geo.white); }
      } else if (r.kind === 'alley') { geo.berm.push(ribbon(r.pts, 0, r.width + 1.1, y - .006, 3)); geo.paved.push(ribbon(r.pts, 0, r.width + .2, y + .016, 5)); } else if (!r.walk) geo.gravel.push(ribbon(r.pts, 0, r.width + .9, y, 3));
    });
    const flat = (poly, y, tile) => { const g = new THREE.ShapeGeometry(new THREE.Shape(poly.map(q => new THREE.Vector2(q[0], -q[1])))).rotateX(-Math.PI / 2).translate(0, y, 0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / tile, u.getY(i) / tile); return g; }, bar = (x, z, l, a, w = .1) => new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2).rotateY(a).translate(x, .056, z);
    // Broad Street is paved right up to the station and town hall, with stalls along the north side.
    geo.paved.push(flat([[6.5, -7.4], [60.5, -7.4], [60.5, 0], [6.5, 0]], .036, 5)); for (let x = 10.5; x < 37; x += 2.8) geo.white.push(bar(x, -4.7, 5, 0));
    // Rounded kerb returns where Broad and Madison meet Main.
    for (const [x, z, R, qx, qz] of [[-10.2, -3.2, 4, -1, -1], [-10.6, 5, 4, -1, 1], [6.2, 7, 4, 1, 1], [-7.2, 204, 6, -1, -1], [2.8, 204, 6, 1, -1], [-6, 212.2, 5, -1, 1], [.8, 212.2, 5, 1, 1]]) { const q = [[x, z]]; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; q.push([x + qx * R * (1 - Math.sin(a)), z + qz * R * (1 - Math.cos(a))]); } geo.paved.push(flat(q, .03, 5)); }
    this.walks = [...(this.data.features?.sidewalks || []), ...this.roads.filter(r => r.walk)]; for (const w of this.walks) for (let i = 1; i < w.pts.length; i++) this.walkway(w.pts[i - 1], w.pts[i], w.width, ribbon, geo.conc);
    for (const w of [[[7.8, -14.6], [21.3, -14.6]], [[18, -14.6], [18, -7.4]], [[8, 11.2], [58, 11.2]]]) geo.conc.push(ribbon(w, 0, 1.3, .05, 3));
    for (let z = -43; z < -9; z += 3) geo.white.push(bar(-133.2, z, 5.4, Math.PI / 2 - .5));
    for (const p of this.data.features?.parking || []) { const s = holes(new THREE.Shape(p.poly.map(q => new THREE.Vector2(q[0], -q[1]))), p), g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, .01, 0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 5, u.getY(i) / 5); geo.paved.push(g); }
    for (const k in geo) if (geo[k].length) { const m = new THREE.Mesh(this.terrain.drape(mergeSimple(geo[k])), mats[k]); m.receiveShadow = m.userData.flat = true; m.material.side = THREE.DoubleSide; Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: -.12 * (1 + Object.keys(geo).indexOf(k)), polygonOffsetUnits: -4 - 2 * Object.keys(geo).indexOf(k) }); this.scene.add(m); }
  }
  // Sidewalk slabs with a kerb face, broken where a road or alley crosses.
  // The porch roof over a spot, if there is one, and whether a porch post is right there. Used by the camera.
  under(x, z, L = this.covers) { for (const c of L) { const a = x - c.x, b = z - c.z; if (Math.abs(a * c.u[0] + b * c.u[2]) < c.w && Math.abs(a * c.n[0] + b * c.n[2]) < c.d) return c; } return null; }
  post(x, z, L, r = .3) { return L.some(c => c.posts.some(q => Math.hypot(q[0] - x, q[1] - z) < r)); }
  // How far a person has to move to be off the pavement and onto the verge. Alleys and driveways are fine to stand in.
  offRoad(p, pad = .5) { const r = this.roadAt(p.x, p.z, pad, true); if (!r || r.edge >= pad) return false; const dx = p.x - r.px, dz = p.z - r.pz, d = Math.hypot(dx, dz), a = r.seg.a, b = r.seg.b, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = r.r.width / 2 + pad; p.x = r.px + (d > .05 ? dx / d : -(b[1] - a[1]) / l) * w; p.z = r.pz + (d > .05 ? dz / d : (b[0] - a[0]) / l) * w; return true; }
  walkway(a, b, w, ribbon, out) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; let s = null; for (let t = 0; t <= l; t += 1) { const x = a[0] + d[0] * t, z = a[1] + d[1] * t, q = this.nearSegs(x, z).some(k => k.r.kind !== 'trail' && k.r.id !== 'rscene' && Math.abs((k.b[0] - k.a[0]) * d[0] + (k.b[1] - k.a[1]) * d[1]) < .7 * Math.hypot(k.b[0] - k.a[0], k.b[1] - k.a[1]) && segDist(x, z, k.a, k.b).d < k.r.width / 2 + .4); if (!q && s === null) s = t; if (s !== null && (q || t + 1 > l)) { if (t - s > 1) { const p = [a[0] + d[0] * s, a[1] + d[1] * s], e = [a[0] + d[0] * t, a[1] + d[1] * t]; const top = ribbon([p, e], 0, w, .11, 3), u = top.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) + .5); out.push(top); const g = new THREE.BoxGeometry(w, .1, t - s).rotateY(Math.atan2(d[0], d[1])).translate((p[0] + e[0]) / 2, .055, (p[1] + e[1]) / 2); out.push(g); } s = null; } } }
  // Parallel stalls marked on the wide shoulders of Main Street, some of them taken.
  kerbStalls(r, out) { const R = rng(hashStr(r.name + r.pts[0])), off = r.width / 2 - 1.35; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let t = 4; t < l - 4; t += 6.6) for (const s of [-1, 1]) { const x = a[0] + d[0] * t - d[1] * s * off, z = a[1] + d[1] * t + d[0] * s * off; if (this.nearSegs(x, z).some(k => k.r !== r && k.r.name !== r.name && segDist(x, z, k.a, k.b).d < k.r.width / 2 + 7)) continue; out.push(new THREE.PlaneGeometry(2.3, .1).rotateX(-Math.PI / 2).rotateY(Math.atan2(d[0], d[1])).translate(x, .058, z)); if (R() < .3) this.parkSpots.push({ x: x + d[0] * 3.3, z: z + d[1] * 3.3, yaw: Math.atan2(d[0], d[1]) + (s < 0 ? Math.PI : 0) }); } } }
  makeGround() {
    const m = new THREE.MeshStandardMaterial({ ...this.S.grass, roughness: 1, color: 0xffffff }), c = this.core;
    m.onBeforeCompile = sh => {
      sh.uniforms.uYard = { value: YARD.map(q => new THREE.Vector4(...q)) }; sh.uniforms.uLawn = { value: LAWNS.map(q => new THREE.Vector4(...q)) }; sh.uniforms.uN = { value: this.noise }; sh.uniforms.uCore = { value: new THREE.Vector4(c[0], c[1], c[2], c[3]) };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <uv_vertex>', '#include <uv_vertex>\n vW=(modelMatrix*vec4(position,1.)).xz; vMapUv=vNormalMapUv=vW/2.6;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vW; uniform sampler2D uN; uniform vec4 uCore, uYard[3], uLawn[${LAWNS.length}];`)
        .replace('#include <map_fragment>', `
          vec3 g1=texture2D(map,vMapUv).rgb, g2=texture2D(map,vMapUv*.173).rgb; vec4 n=texture2D(uN,vW/61.); float big=texture2D(uN,vW/430.).g;
          vec3 g=mix(g1,g2,.45)*mix(vec3(.86,1.,.8),vec3(1.38,1.18,.78),smoothstep(.35,.75,n.r)); g*=.78+n.g*.5;
          vec2 q=max(uCore.xy-vW,vW-uCore.zw); float out_=smoothstep(-6.,30.,max(q.x,q.y)+n.b*22.-10.)*smoothstep(24.,40.,distance(vW,vec2(-443.,259.))+n.b*14.);
          for(int i=0;i<3;i++){ vec2 y=max(uYard[i].xy-vW,vW-uYard[i].zw); out_*=smoothstep(-1.2,1.6,max(y.x,y.y)+n.b*5.-2.5); }
          if(vW.y<-735.) for(int i=0;i<${LAWNS.length};i++){ vec2 y=max(uLawn[i].xy-vW,vW-uLawn[i].zw); out_*=smoothstep(-1.2,1.6,max(y.x,y.y)+n.b*5.-2.5); }
          { vec2 y=max(vec2(-800.,-150.)-vW,vW-vec2(-592.,206.)); out_*=smoothstep(-2.,4.,max(y.x,y.y)+n.b*6.-3.); y=max(vec2(-600.,74.)-vW,vW-vec2(-524.,206.)); out_*=smoothstep(-2.,4.,max(y.x,y.y)+n.b*6.-3.); } // Kennard Lake Estates is lawn
          vec2 id=floor((vW+vec2(37.,91.))/vec2(402.,265.)); float h=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5);
          vec3 crop=h<.4?vec3(.36,.27,.14):h<.62?vec3(.13,.20,.055):h<.85?vec3(.21,.15,.09):vec3(.29,.25,.11);
          float dist=length(vViewPosition), row=h<.4?.75+.5*smoothstep(.2,.7,abs(fract(vW.x/.76)-.5)*2.):1.; crop*=mix(row,1.,smoothstep(20.,70.,dist))*(.75+n.r*.5)*(.8+big*.4);
          diffuseColor.rgb*=mix(g,crop,out_);`);
    };
    this.ground = this.terrain.ground(slopes(m), this.scene);
    for (const w of this.data.water || []) { if (w.up) continue; /* pond.js draws that one */ const s = new THREE.ShapeGeometry(new THREE.Shape(w.poly.map(q => new THREE.Vector2(q[0], -q[1])))).rotateX(-Math.PI / 2).translate(0, .02, 0); const o = new THREE.Mesh(this.terrain.drape(s), this.pondMat ||= pondWater(this.noise)); o.userData.flat = true; this.scene.add(o); }
  }
  // ---- buildings ----
  // A building is one or more rectangular masses, each with its own eave and roof.
  mass(P, o) {
    let k = 0, best = 0; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - P[i][0], q[1] - P[i][1]); if (l > best) { best = l; k = i; } }
    const q = P[(k + 1) % P.length], d = [(q[0] - P[k][0]) / best, (q[1] - P[k][1]) / best], L = P.map(p => [p[0] * d[0] + p[1] * d[1], -p[0] * d[1] + p[1] * d[0]]), U = L.map(p => p[0]), V = L.map(p => p[1]), u0 = Math.min(...U), u1 = Math.max(...U), v0 = Math.min(...V), v1 = Math.max(...V), W = (u, v) => [u * d[0] - v * d[1], u * d[1] + v * d[0]];
    let along = u1 - u0 >= v1 - v0; if (o.ridge !== undefined && o.ridge !== null) { const a = o.ridge * Math.PI / 180; along = Math.abs(Math.sin(a) * d[0] - Math.cos(a) * d[1]) > .7; }
    if (o.roof === 'hip') along = u1 - u0 >= v1 - v0;
    // Measured roofs: how far the ridge rises, and how far it sits off centre. A shed roof is a gable with its ridge on one edge.
    const half = (along ? v1 - v0 : u1 - u0) / 2, p = along ? [d[1], -d[0]] : [d[0], d[1]], toward = a => Math.sign(Math.sin(a * Math.PI / 180) * p[0] - Math.cos(a * Math.PI / 180) * p[1]) || 1;
    if (o.rise) o.pitch = o.rise / half; o.off = o.roof === 'shed' ? half * toward(o.high) : o.ridgeOffset ? clamp(o.ridgeOffset * toward(o.ridge + 90), .4 - half, half - .4) : 0;
    return { u0, u1, v0, v1, d, W, along, poly: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(p => W(...p)), ...o };
  }
  // Machine-traced outlines are lumpy. Fit a square-cornered box or L to each one.
  fit(b) {
    const P = b.poly; let best = 0, dir = [1, 0];
    for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - P[i][0], q[1] - P[i][1]); if (l > best) { best = l; dir = [(q[0] - P[i][0]) / l, (q[1] - P[i][1]) / l]; } }
    const L = P.map(p => [p[0] * dir[0] + p[1] * dir[1], -p[0] * dir[1] + p[1] * dir[0]]), W = (u, v) => [u * dir[0] - v * dir[1], u * dir[1] + v * dir[0]];
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [u, v] of L) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    let A = 0; L.forEach((p, i) => { const q = L[(i + 1) % L.length]; A += p[0] * q[1] - q[0] * p[1]; }); A = Math.abs(A) / 2;
    const w = u1 - u0, h = v1 - v0, fill = A / (w * h), rects = []; let poly;
    const rect = (a, b2, c, d) => ({ u0: a, u1: b2, v0: c, v1: d });
    if (fill > .8 || w * h < 90) {
      const k = Math.sqrt(clamp(fill, .6, 1)), cu = (u0 + u1) / 2, cv = (v0 + v1) / 2; u0 = cu - w * k / 2; u1 = cu + w * k / 2; v0 = cv - h * k / 2; v1 = cv + h * k / 2;
      rects.push(rect(u0, u1, v0, v1)); poly = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    } else {
      let bs = -1, bc = null; // notch the emptiest corner
      for (const su of [0, 1]) for (const sv of [0, 1]) for (const fu of [.3, .42, .55]) for (const fv of [.3, .42, .55]) {
        let s = 0; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const a = (i + .5) / 12, c = (j + .5) / 12, cut = (su ? 1 - a : a) < fu && (sv ? 1 - c : c) < fv; if (inPoly(L, u0 + a * w, v0 + c * h) !== cut) s++; }
        if (s > bs) { bs = s; bc = { su, sv, fu, fv }; }
      }
      const nu = bc.su ? u1 - w * bc.fu : u0 + w * bc.fu, nv = bc.sv ? v1 - h * bc.fv : v0 + h * bc.fv, U = bc.su ? u1 : u0, u_ = bc.su ? u0 : u1, V = bc.sv ? v1 : v0, v_ = bc.sv ? v0 : v1;
      poly = [[u_, v_], [U, v_], [U, nv], [nu, nv], [nu, V], [u_, V]];
      const mk = (a, b2, c, d) => rect(Math.min(a, b2), Math.max(a, b2), Math.min(c, d), Math.max(c, d));
      const r1 = mk(u0, u1, v_, nv), depth = Math.abs(v_ - nv); rects.push(r1); // wing runs into the middle of the main roof
      rects.push({ ...mk(u_, nu, V, nv + Math.sign(v_ - nv) * depth / 2), wing: 1 });
    }
    return { poly: poly.map(p => W(...p)), rects, W, dir };
  }
  building(b) {
    if (b.parts?.some(p => p.porch)) b = { ...b, porches: b.parts.filter(p => p.porch), parts: b.parts.filter(p => !p.porch) }; if (b.porch && b.storyHome && !b.porches) b = { ...b, porches: [{ poly: b.porch, roof: 'shed', height: 2.4, top: 2.8 }] }; if (b.leanTo) b = { ...b, porches: [{ poly: b.leanTo, roof: 'shed', height: 2.1, top: 2.5, lean: 1 }] };
    if (b.parts?.length > 1) { // a part that stands clear of the rest is its own building
      const box = p => [Math.min(...p.poly.map(q => q[0])), Math.min(...p.poly.map(q => q[1])), Math.max(...p.poly.map(q => q[0])), Math.max(...p.poly.map(q => q[1]))], X = b.parts.map(box), mid = p => [p.poly.reduce((s, q) => s + q[0], 0) / 4, p.poly.reduce((s, q) => s + q[1], 0) / 4], off = b.parts.filter((p, i) => !inPoly(b.poly, ...mid(p)) && X.every((q, j) => j === i || q[0] > X[i][2] + 1 || q[2] < X[i][0] - 1 || q[1] > X[i][3] + 1 || q[3] < X[i][1] - 1));
      if (off.length) { off.forEach((p, i) => this.building({ id: b.id + 'x' + i, poly: p.poly, area: (box(p)[2] - box(p)[0]) * (box(p)[3] - box(p)[1]), height: p.height, use: 'garage', wallColor: b.wallColor, wall: b.wallColor ? 'siding' : undefined, parts: [p] })); b = { ...b, parts: b.parts.filter(p => !off.includes(p)) }; }
    }
    if (b.use === 'fire_station') b = { ...b, wallColor: '#d2c4a2', trim: '#f3f2ed', parts: b.parts?.map(p => ({ ...p, roofColor: '#74777a' })) }; // tan block, white trim, gray shingles
    const r = rng(hashStr(b.id)), area = b.area || 100, big = !b.parts && (area > 650 || b.use === 'school'), use = b.use || (area > 170 ? 'commercial' : 'garage'), house = use === 'house', shop = use === 'commercial', mid = [b.poly.reduce((s, p) => s + p[0], 0) / b.poly.length, b.poly.reduce((s, p) => s + p[1], 0) / b.poly.length], era = house && !b.facade && !b.scene ? blockStyle(this.roadAt(...mid, 70, true)?.r.name, mid[1]) : null;
    if (b.facade && !b.wall) b = { ...b, wall: b.use === 'school' ? 'brick' : 'siding' }; let wall = b.wall, col = b.wallColor; if (!wall) wall = b.scene ? (house ? 'siding' : 'wood') : house ? (!col && r() < era?.brick ? 'brick' : 'siding') : use === 'garage' || use === 'shed' ? 'siding' : use === 'barn' ? (r() < .7 ? 'metal' : 'wood') : use === 'fire_station' ? 'metal' : 'brick'; 
    const painted = shop && col && !b.wall, kd = painted ? 'block' : wall; // painted masonry
    const mat = { siding: r() < .72 ? 'vinyl' : 'wood', brick: 'brick', block: 'brick', metal: 'metal', wood: 'wood' }[wall];
    const wc = wall === 'brick' && b.facade && !b.north ? 0xc9a79a : col || (b.scene && house ? 0xe6e2d6 : wall === 'block' ? 0xd8d2c4 : wall === 'brick' ? pick(r, [0xffffff, 0xe8d8cc, 0xd9b9a5, 0xfff0e0]) : use === 'fire_station' ? 0xe2ddcf : wall === 'metal' ? pick(r, [0xe8e6dd, 0x9aa7a8, 0xb23b2e, 0xcfc5ab, 0x7e8f7c]) : wall === 'wood' ? pick(r, [0xb5473a, 0xd6cbb8]) : pick(r, era?.colors || HOUSE_COL));
    const base = house ? era?.base || .42 : .12, rc0 = b.roofColor || (use === 'barn' ? pick(r, [0xb9bdbb, 0x8d3a30, 0x8f9a95]) : pick(r, ROOF_COL)), trim = b.trim ? new THREE.Color(b.trim).getHex() : r() < .85 ? 0xf4f2ec : pick(r, [0x4a3a30, 0x3c4a44]);
    const two = b.levels === 2 || (!b.parts && house && (b.height > 5 || (r() < .3 && area < 190)));
    let MS; if (b.parts) MS = b.parts.map(p => this.mass(p.poly, { roof: p.roof, ridge: p.ridge, high: p.high, ridgeOffset: p.ridgeOffset, rise: p.top ? Math.max(.15, p.top - p.height) : 0, H: Math.max(p.height, b.facade ? 2.2 : house ? 2.75 : 2.4), rc: p.roofColor || rc0, levels: p.levels || (house ? (p.height > 4.6 ? 2 : 1) : p.height > 5.4 && shop ? 2 : 1) }));
    else if (big) MS = [];
    else { const F = this.fit(b), H = house ? (two ? 5.6 : 3.2 + r() * .5) : clamp(b.height || 3, 2.6, 6); MS = F.rects.map((q, i) => { const a = q.u1 - q.u0, c = q.v1 - q.v0; return this.mass([[q.u0, q.v0], [q.u1, q.v0], [q.u1, q.v1], [q.u0, q.v1]].map(p => F.W(...p)), { roof: house && !i && r() < (two && Math.max(a, c) / Math.min(a, c) < 1.4 ? .75 : .16) ? 'hip' : 'gable', H: H - (i && r() < .4 ? .4 : 0), rc: rc0, levels: two ? 2 : 1 }); }); this.outline = F.poly; }
    const P = b.parts || big ? b.poly : this.outline, cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length, B = { id: b.id, scene: b.scene, data: b, use, poly: P, panels: [], obj: null, name: b.name, c: [cx, cz], r: Math.max(...P.map(p => Math.hypot(p[0] - cx, p[1] - cz))), base, house, masses: MS };
    B.levels = MS.reduce((s, m) => Math.max(s, m.levels), 1); B.top = big ? Math.max(3.6, clamp(b.height || 4, 3, 7)) : Math.max(...MS.map(m => m.H)); B.roofTop = B.top;
    const panel = (kind, mt, c, u, v, n, su, sv, color, ox, oy, role, ex) => { const h = this.reg.add(kind, c, u, v, n, su, sv, 1, color, ox, oy), q = { h, c, u, v, n, su, sv, mat: mt, role, area: su * sv * (role === 'tri' ? .5 : 1), ...ex }; B.panels.push(q); return q; };
    const box = (c, u, v, n, a, b2, c2, color) => { const h = this.reg.add('box', c, u, v, n, a, b2, c2, color); (B.boxes ||= []).push({ h, c }); return h; };
    const within = (m, x, z, pad = 0) => { const u = x * m.d[0] + z * m.d[1], v = -x * m.d[1] + z * m.d[0]; return u > m.u0 - pad && u < m.u1 + pad && v > m.v0 - pad && v < m.v1 + pad; };
    const joined = (m, x, z, y) => MS.some(k => k !== m && k.H > y && within(k, x, z));
    // Where along a wall another part of the building starts or ends. A wall is cut exactly there: a panel that lay half
    // behind the next part used to be left out whole, which left the inside corner of an L-shaped house open.
    const spans = e => { const at = s => !!e.k && joined(e.k, e.a[0] + e.u[0] * s + e.n[0] * .25, e.a[1] + e.u[2] * s + e.n[2] * .25, 1), n = Math.max(2, Math.ceil(e.l / .05)), out = []; let s0 = 0, was = at(.02); for (let i = 1; i <= n; i++) { const s = e.l * i / n, j = i < n ? at(s) : !was; if (j !== was) { out.push({ a: s0, b: s, shut: was }); s0 = s; was = j; } } return out; };
    // Outside edges, and the one that faces the street.
    const edges = (Q, m) => Q.map((a, i) => { let q = Q[(i + 1) % Q.length]; const l = Math.hypot(q[0] - a[0], q[1] - a[1]); if (l < .25) return null; let n = [(q[1] - a[1]) / l, 0, -(q[0] - a[0]) / l]; const c = [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2]; if (inPoly(Q, c[0] + n[0] * .15, c[1] + n[2] * .15)) n = [-n[0], 0, -n[2]]; const u = [n[2], 0, -n[0]]; if ((q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[2] < 0) [a, q] = [q, a]; return { a, l, n, u, m: c, k: m, open: !m || !joined(m, c[0] + n[0] * .25, c[1] + n[2] * .25, 2) }; }).filter(Boolean);
    const E = big ? edges(P, null) : MS.filter((m, i) => !MS.some((k, j) => j < i && k.poly.every((p, n) => m.poly.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < .1)))).flatMap(m => edges(m.poly, m)), rd = this.roadAt(cx, cz, 70, true), face = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0], southeast: [.7, .7], northeast: [.7, -.7], southwest: [-.7, .7], northwest: [-.7, -.7] }[b.front || b.porchSide || (use === 'fire_station' ? 'south' : '')];
    let front = E[0], fs = -1e9; for (const e of E) { if (!e.open || e.l < 3) continue; const f = face || (rd ? [(rd.px - cx) / Math.max(1, rd.d), (rd.pz - cz) / Math.max(1, rd.d)] : [e.l * .1 * e.n[0], e.l * .1 * e.n[2]]), s = (f[0] * e.n[0] + f[1] * e.n[2]) * 14 + Math.min(e.l, 9) * .5 + ((e.m[0] - cx) * e.n[0] + (e.m[1] - cz) * e.n[2]) * .25; if (s > fs) { fs = s; front = e; } }
    if (use === 'fire_station') front = E.find(e => e.n[2] > .8 && e.m[0] > 43) || front;
    if (b.porch && !b.front) { const q = [b.porch.reduce((a, p) => a + p[0], 0) / b.porch.length, b.porch.reduce((a, p) => a + p[1], 0) / b.porch.length]; front = E.filter(e => e.l > 3 && e.open).sort((a, c) => Math.hypot(a.m[0] - q[0], a.m[1] - q[1]) - Math.hypot(c.m[0] - q[0], c.m[1] - q[1]))[0]; }
    B.front = front; B.road = rd; const shut = house && r() < (era?.shut ?? 0) ? pick(r, [0x23303a, 0x2f4034, 0x5a2620, 0x3a3a3a]) : 0;
    const rowsFor = m => { const H = m ? m.H : B.top, R = []; let y = base; const put = (h, o) => { if (h > .04) { R.push({ y, h, ...o }); y += h; } };
      if (house) { const n = m.levels, h = (H - base) / n; for (let l = 0; l < n; l++) { const wn = Math.min(1.4, h * .5), sl = Math.min(.95, h * .34); put(sl, { l }); put(wn, { l, mid: 1 }); put(h - sl - wn, { l }); } }
      else if (shop) { put(.5, { l: 0, bulk: 1 }); put(2.1, { l: 0, shop: 1 }); if (H > 5.2) { put(.95, { l: 0, sign: 1 }); put(.6, { l: 1 }); put(Math.min(1.6, H - y - .3), { l: 1, mid: 1 }); } const left = H - y, k = Math.max(1, Math.round(left / 1.2)); for (let i = 0; i < k; i++) put(left / k, { l: H > 5.2 ? 1 : 0, sign: H <= 5.2 && !i }); }
      else { const n = Math.max(2, Math.round((H - base) / 1.25)), h = (H - base) / n; for (let i = 0; i < n; i++) put(h, { l: 0, mid: i === 1 }); } return R; };
    let edgeOff = 0; for (const e of E) {
      const seg = [], parted = spans(e), isF = e === front, at = s => [e.a[0] + e.u[0] * s, e.a[1] + e.u[2] * s], rows = rowsFor(e.k), top = e.k ? e.k.H : B.top;
      if (use === 'fire_station' && isF) { const bays = (this.data.landmarks.find(l => l.id === 'fire_station')?.fireDoors?.bays || [[45.7], [50.2], [54.7]]).map(q => (q.center || q.pos || q)[0] ?? q.x), w = 3.6; let s = 0; const go = to => { const l = to - s; if (l < .1) return; const k = Math.max(1, Math.round(l / 1.5)); for (let i = 0; i < k; i++) seg.push({ w: l / k, t: l > 6 ? (i === k - 2 ? 'door' : i % 3 === 1 && i < k - 3 ? 'win' : 0) : 0 }); s = to; }; for (const x of (e.u[0] > 0 ? bays : [...bays].reverse())) { go((x - e.a[0]) * e.u[0] - w / 2); seg.push({ w, t: 'gd', h: 2.85 }); s += w; } go(e.l); }
      else if (use === 'fire_station' && e.n[2] > .8 && e.m[0] < 43) { for (const [w, t, n] of [[1.9, 0, 2], [1.25, 'win', 1], [4.55, 0, 3], [1.1, 0, 1], [3.1, 0, 2], [1.0, 'win', 1], [e.l - 12.9, 0, 6]]) for (let i = 0; i < n; i++) seg.push({ w: w / n, t, c: 0xf1efe8 }); } // town hall, south side: two small windows and no side door. The only door here is the police office door at the top of the ramp, in townhall.js
      else if (use === 'fire_station' && e.n[0] > .8 && e.m[0] > 43) { r(); const l = e.l - 1.467; seg.push({ w: .533 }, { w: .934, t: 'door', c: 0xd9d6cb }); for (let i = 0; i < 6; i++) seg.push({ w: (l - 3.65) / 6 }); seg.push({ w: 2.6, t: 'gd', h: 2.5 }, { w: 1.05 }); const z = e.a[1] - 1; box([e.a[0] + .6, .06, z], e.u, UP, e.n, 1.5, .12, 1.2, 0xb5b0a6); box([e.a[0] + .1, 2.5, z], e.u, UP, e.n, .22, .16, .2, 0x2b2e31); box([e.a[0] + .12, 2.4, z], e.u, UP, e.n, .16, .05, .16, 0xfff6dc); } // the 36-inch service door on the southeast corner, and the old overhead door at the north end
      else if (shop && isF) { const n = Math.max(3, Math.round((e.l - .7) / 2)) | 1, dw = 1.25, w = (e.l - .7 - dw) / (n - 1); seg.push({ w: .35 }); for (let i = 0; i < n; i++) seg.push(i === n >> 1 ? { w: dw, t: 'door' } : { w, t: 'shop' }); seg.push({ w: .35 }); }
      else if ((use === 'garage' || use === 'barn' || use === 'shed') && isF && e.l > 2) { const w = use === 'shed' ? Math.min(1.4, e.l - .8) : e.l > 6.6 ? 4.9 : Math.min(2.7, e.l - .8), s = (e.l - w) / 2, k = Math.max(1, Math.round(s / 1.3)); for (let i = 0; i < k; i++) seg.push({ w: s / k }); seg.push({ w, t: 'gd', h: 2.1 }); for (let i = 0; i < k; i++) seg.push({ w: s / k }); }
      else if (parted.length > 1 && !isF) { let i = Math.floor(r() * 2); for (const q of parted) { const l = q.b - q.a, n = Math.max(1, Math.round(l / 1.28)); for (let k = 0; k < n; k++, i++) seg.push({ w: l / n, t: house && !q.shut && n > 1 && i % 3 === 1 ? 'win' : 0 }); } }
      else { const n = Math.max(1, Math.round(e.l / (big || use === 'school' ? 2.2 : 1.28))), w = e.l / n, mid = isF && b.door ? clamp(Math.floor(((b.door[0] - e.a[0]) * e.u[0] + (b.door[1] - e.a[1]) * e.u[2]) / w), 0, n - 1) : Math.floor(n / 2), sh = Math.floor(r() * 2); for (let i = 0; i < n; i++) seg.push({ w, t: isF && i === mid && use !== 'barn' ? 'door' : (house || big || use === 'school' || use === 'church' || shop || use === 'fire_station') && n > 1 && (i + sh) % (n < 5 ? 2 : use === 'fire_station' ? 4 : 3) === 1 && !(isF && i === mid) ? 'win' : 0 }); if (use === 'fire_station' && e.n[0] < -.8) { seg.forEach((q, i) => { const d = Math.abs(i - (n >> 1)); q.t = !d ? 'door' : d === 3 ? 'win' : 0; if (!d) q.c = 0xf1efe8; }); } }
      const fw = wallOn(b, e); if (fw) { facade(this, B, e, fw, { panel, box, joined, kd, mat, wc, trim, base, top, off: edgeOff, cuts: parted.map(q => q.b) }); seg.length = 0; }
      let s = 0; for (const g of seg) {
        const [x, z] = at(s + g.w / 2), dh = g.t === 'gd' ? g.h : 2.1; s += g.w;
        for (const w of rows) {
          let y = w.y, h = w.h; const c = [x, y + h / 2, z]; if (e.k && joined(e.k, x + e.n[0] * .25, z + e.n[2] * .25, shop ? y + h * .92 : c[1])) continue; // shared wall between two parts
          if (g.t === 'shop' && w.shop || (g.t === 'win' || g.t === 'shop' || g.t === 'door' && shop) && w.mid) {
            const lit = r() < .16, up = !w.shop && shop, gw = up ? Math.min(1.1, g.w * .7) : g.w * (w.shop ? .93 : .84); panel(lit ? 'glassLit' : 'glass', 'glass', [x - e.n[0] * .05, c[1], z - e.n[2] * .05], e.u, UP, e.n, gw, h * .94, 0xffffff, 0, 0, 'win', { l: w.l, frame: this.reg.add('frame', c, e.u, UP, e.n, gw * 1.02, h * .9, 1, trim) });
            const sw = (g.w - gw) / 2 + .02; for (const k of [-1, 1]) { panel(kd, mat, [x + e.u[0] * k * (g.w - sw) / 2, c[1], z + e.u[2] * k * (g.w - sw) / 2], e.u, UP, e.n, sw, h, wc, edgeOff + s, y, 'strip', { l: w.l }); if (shut && g.w > .9) box([x + e.u[0] * k * (gw / 2 + .2) + e.n[0] * .03, c[1], z + e.u[2] * k * (gw / 2 + .2) + e.n[2] * .03], e.u, UP, e.n, .27, h * 1.02, .05, shut); } continue;
          }
          if ((g.t === 'door' || g.t === 'gd') && w.y < base + dh - .1 && w.l === 0) {
            if (w === rows[0]) { const dw = Math.min(g.w * .98, g.t === 'gd' ? 9 : 1.05); panel(g.t === 'gd' ? 'gdoor' : 'door', g.t === 'gd' && use !== 'garage' ? 'metal' : 'wood', [x + e.n[0] * .02, base + dh / 2, z + e.n[2] * .02], e.u, UP, e.n, dw, dh, g.t === 'gd' ? (use === 'barn' ? 0xe8e4da : 0xffffff) : g.c || pick(r, [0x8b2f27, 0x2f4a3a, 0x33424f, 0x6b4a2f, 0xf2efe8]), 0, 0, 'door', { l: 0 }); box([x, base + dh + .05, z], e.u, UP, e.n, dw + .22, .12, .12, trim); for (const k of [-1, 1]) box([x + e.u[0] * k * (dw / 2 + .05), base + dh / 2, z + e.u[2] * k * (dw / 2 + .05)], e.u, UP, e.n, .11, dh, .12, trim); if (g.w - dw > .1) for (const k of [-1, 1]) panel(kd, mat, [x + e.u[0] * k * (g.w + dw) / 4, base + dh / 2, z + e.u[2] * k * (g.w + dw) / 4], e.u, UP, e.n, (g.w - dw) / 2, dh, wc, edgeOff + s, base, 'strip', { l: 0 }); if (house) { box([x + e.n[0] * .5, .1, z + e.n[2] * .5], e.u, UP, e.n, 1.6, .2, 1.4, 0xb5b0a6); this.deck(x + e.n[0] * .5, z + e.n[2] * .5, e.u, e.n, 1.6, 1.4, .2); this.deck(x + e.n[0] * .3, z + e.n[2] * .3, e.u, e.n, 1.5, .8, .41); box([x + e.n[0] * .3, .3, z + e.n[2] * .3], e.u, UP, e.n, 1.5, .22, .8, 0xb5b0a6); } if (isF || !B.door) B.door = [x, z, e.n]; }
            const topY = y + h; if (topY <= base + dh + .02) continue; y = Math.max(y, base + dh); h = topY - y; c[1] = y + h / 2; if (h < .05) continue;
          }
          panel(kd, mat, c, e.u, UP, e.n, g.w, h, isF && shop && w.bulk ? trim : wc, edgeOff + s - g.w, y, 'wall', { l: w.l });
        }
      }
      for (const q of parted) if (!q.shut && q.b - q.a > .06) { const [x, z] = at((q.a + q.b) / 2); this.reg.add('block', [x + e.n[0] * .02, base / 2, z + e.n[2] * .02], e.u, UP, e.n, q.b - q.a + .04, base, 1, use === 'fire_station' ? wc : 0xb9b6ae, edgeOff + q.a, 0); } edgeOff += e.l;
      if (!big && wall !== 'brick' && wall !== 'block') for (const [x, z] of [e.a]) if (!joined(e.k, x + e.n[0] * .2 - e.u[0] * .2, z + e.n[2] * .2 - e.u[2] * .2, 2)) box([x, (base + top) / 2, z], e.u, UP, e.n, .15, top - base, .15, trim);
      if (shop && isF && !b.facade) { const M = [e.m[0] + e.n[0] * .12, 0, e.m[1] + e.n[2] * .12], sg = rows.find(w => w.sign), dark = pick(r, [0x2e3b36, 0x54302a, 0x2c3850, 0x3d3a36]); if (sg) box([M[0], sg.y + sg.h * .48, M[2]], e.u, UP, e.n, e.l - .5, sg.h * .7, .14, dark); for (const [y, h, d] of [[top + .32, .16, .5], [top + .18, .14, .34], [top - .1, .5, .16]]) box([M[0], y, M[2]], e.u, UP, e.n, e.l + .1, h, d, trim); B.signY = sg ? sg.y + sg.h * .83 : top; }
    }
    if (big) { // large flat or low roof as one piece
      const g = new THREE.ShapeGeometry(new THREE.Shape(P.map(q => new THREE.Vector2(q[0], -q[1])))).rotateX(-Math.PI / 2).translate(0, B.top, 0), m = new THREE.Mesh(g, this.flat ||= new THREE.MeshStandardMaterial({ color: 0x8b8a85, roughness: .95 })); m.castShadow = true; this.scene.add(m); for (const e of E) box([e.m[0], B.top + .2, e.m[1]], e.u, UP, e.n, e.l + .3, .5, .3, 0xd8d4c8);
    } else for (const m of MS) this.roof(B, m, { r, wall, wc, mat, trim, panel, box, within, use, house, shop, era });
    if (b.id === 'be6c6790d') church(this, B, box); else if (use === 'church') { const m = MS[0] || { poly: [B.c, B.c, B.c, B.c], H: B.top }, c = [m.poly.reduce((s, p) => s + p[0], 0) / 4, m.H + 2.2, m.poly.reduce((s, p) => s + p[1], 0) / 4], X = [1, 0, 0], Z = [0, 0, 1]; box(c, X, UP, Z, 1.7, 2.6, 1.7, 0xf4f2ec); for (const s of [1.5, 1.1, .7, .3]) box([c[0], c[1] + 1.3 + (1.7 - s) * 1.1, c[2]], X, UP, Z, s, .5, s, 0x55585e); box([c[0], c[1] + 3.7, c[2]], X, UP, Z, .1, 1.3, .1, 0xe8e6de); box([c[0], c[1] + 3.9, c[2]], X, UP, Z, .7, .1, .1, 0xe8e6de); }
    if (b.awnings) awnings(this, b, box, trim); if (b.porches) for (const q of b.porches) this.cover(B, q, box, trim); if (house && !b.storyHome && !b.scene && B.door && (b.porch && !b.front || b.porchSide || r() < (era?.porch ?? .65)) && front.l > 3.6 && !(b.porch && b.front)) this.porch(B, front, MS[0].rc, trim, panel, box, r, base, era);
    if (b.patio) { this.patio(b.patio.poly); if (b.patio.round) this.patio(b.patio.round.poly); for (const k of ['path', 'path2']) if (b.patio[k]) this.patio(b.patio[k], b.patio.pathWidth); const R = b.patio.round; if (R) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; box([R.center[0] + Math.cos(a) * R.ring * .62, .14, R.center[1] + Math.sin(a) * R.ring * .62], [Math.cos(a), 0, Math.sin(a)], UP, [-Math.sin(a), 0, Math.cos(a)], .16, .26, .27, [0xb8957a, 0xa98468, 0xc3a184][i % 3]); } }
    if (b.street) { for (const p of [b.street.gravelPad, b.street.southDrive]) if (p) this.slabs.push({ kind: 'gravel', poly: p }); if (b.street.frontWalk) { const [[ax, z], [bx]] = b.street.frontWalk; this.slabs.push({ kind: 'conc', poly: [[ax - .9, z - .55], [bx + .1, z - .55], [bx + .1, z + .55], [ax - .9, z + .55]] }); } } if (b.drive) this.slabs.push({ kind: 'gravel', poly: b.drive });
    if (b.chimney) box([b.chimney[0], (B.roofTop + .9) / 2, b.chimney[1]], [1, 0, 0], UP, [0, 0, 1], .62, B.roofTop + .9, .62, 0x8a4b3c);
    if (b.porch && b.front && !b.porches) { const q = b.porch, x0 = Math.min(...q.map(p => p[0])), x1 = Math.max(...q.map(p => p[0])), z0 = Math.min(...q.map(p => p[1])), z1 = Math.max(...q.map(p => p[1])), n = Math.round((x1 - x0) / .16); for (let i = 0; i < n; i++) box([x0 + (i + .5) * (x1 - x0) / n, base - .05, (z0 + z1) / 2], [1, 0, 0], UP, [0, 0, 1], (x1 - x0) / n - .012, .05, z1 - z0, 0x9a8468); this.deck((x0 + x1) / 2, (z0 + z1) / 2, [1, 0, 0], [0, 0, 1], x1 - x0, z1 - z0, base - .025); for (const z of [z0, z1]) box([(x0 + x1) / 2, base - .2, z], [1, 0, 0], UP, [0, 0, 1], x1 - x0, .24, .06, 0x8a765c); } // open wood deck
    this.yard(B, front, r, box);
    if (use === 'fire_station') { this.stationSign(front, front.k.H - .05, 'KENNARD VOLUNTEER FIRE DEPT', '#8f1d18', 7, 0); const w = E.find(e => e.n[0] < -.8); if (w) townHall(this); }
    if (b.facade) extras(this, B, b, { box, trim, kd, wc });
    this.buildings.push(B); const g = 24; for (let i = Math.floor((cx - B.r - 2) / g); i <= Math.floor((cx + B.r + 2) / g); i++) for (let j = Math.floor((cz - B.r - 2) / g); j <= Math.floor((cz + B.r + 2) / g); j++) { const k = i * 9973 + j; (this.grid.get(k) || this.grid.set(k, []).get(k)).push(B); } return B;
  }
  roof(B, m, { r, wall, wc, mat, trim, panel, box, within, use, house, shop, era }) {
    const du = m.u1 - m.u0, dv = m.v1 - m.v0, L = m.along ? du : dv, W = m.along ? dv : du, o = m.W((m.u0 + m.u1) / 2, (m.v0 + m.v1) / 2), a = m.along ? [m.d[0], 0, m.d[1]] : [-m.d[1], 0, m.d[0]], p = [a[2], 0, -a[0]], top = m.H, rc = m.rc, l = m.levels - 1, half = W / 2;
    const rk = use === 'barn' || B.scene && use === 'shed' ? 'metalRoof' : 'shingle', rm = rk === 'shingle' ? 'shingle' : 'metal', others = B.masses.filter(k => k !== m);
    if (m.roof === 'flat') { const n = Math.max(1, Math.round(L / 1.6)), k = Math.max(1, Math.round(W / 1.6)); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const s = ((i + .5) / n - .5) * L, t = ((j + .5) / k - .5) * W; panel('flat', 'shingle', [o[0] + a[0] * s + p[0] * t, top + .02, o[1] + a[2] * s + p[2] * t], a, [-p[0], 0, -p[2]], UP, L / n + .01, W / k + .01, rc, s, t, 'roof', { l }); } const h = shop ? .42 : .16; for (const s of [-1, 1]) { box([o[0] + p[0] * s * half, top + h / 2 - .04, o[1] + p[2] * s * half], a, UP, cross(a, UP), L + .2, h, .2, trim); box([o[0] + a[0] * s * L / 2, top + h / 2 - .04, o[1] + a[2] * s * L / 2], p, UP, cross(p, UP), W + .2, h, .2, trim); } B.roofTop = Math.max(B.roofTop, top + h); return; }
    const old = house && (m.levels > 1 || W < 7.5), pitch = m.pitch ??= m.roof === 'hip' ? (old ? .52 : .4) : house ? (L / W > 1.9 && m.levels < 2 ? .36 : old ? .7 : .5) : use === 'barn' ? .34 : use === 'church' ? .62 : use === 'fire_station' ? .2 : shop ? .3 : .45;
    const ov = shop ? .12 : .38, rise = half * pitch, y1 = top + rise + .06, off = m.off || 0, C = [o[0] + p[0] * off, o[1] + p[2] * off], hs = s => half - s * off, drop = t => y1 - Math.abs(t - off) * rise / Math.max(.05, hs(Math.sign(t - off) || 1)); B.roofTop = Math.max(B.roofTop, top + rise);
    // A wing's ridge runs on until it dies into the main roof.
    const ends = [-1, 1].map(e => { const x = C[0] + a[0] * e * (L / 2 + .3) - p[0] * Math.sign(off) * .3, z = C[1] + a[2] * e * (L / 2 + .3) - p[2] * Math.sign(off) * .3, k = others.find(q => q.roof !== 'flat' && q.H > top - .5 && within(q, x, z)); if (!k) return ov; const w = Math.min(k.u1 - k.u0, k.v1 - k.v0) / 2, kr = w * (k.pitch || .5), ka = k.along ? k.d : [-k.d[1], k.d[0]]; if (m.roof === 'shed' || k.roof === 'shed' || Math.abs(ka[0] * a[0] + ka[1] * a[2]) > .5) return k.H >= top + rise - .1 ? .05 : ov; if (top + rise > k.H + kr + .15) return ov; return clamp((rise + top - k.H) / (k.pitch || .5), .05, w); });
    const slope = (s, dir, sd, x0, x1, cut, o0 = o, hf = half) => { // one roof plane. dir: which way it falls. cut: trimmed 45 degrees at both ends for a hip
      const pt = rise / hf, len = Math.hypot(hf + ov, (hf + ov) * pt), cs = 1 / Math.hypot(1, pt), sn = pt * cs, v = [-sd[0] * s * cs, sn, -sd[2] * s * cs], n = [sd[0] * s * sn, cs, sd[2] * s * sn], u = cross(v, n), ns = Math.max(1, Math.round(len / 1.4)), D = hf + ov, sg = Math.sign(u[0] * dir[0] + u[2] * dir[2]);
      for (let j = 0; j < ns; j++) { const d = (j + .5) / ns * D, y = y1 - d * pt, w = D / ns, lo = x0 + (cut ? D - d + w / 2 : 0), hi = x1 - (cut ? D - d + w / 2 : 0), P0 = q => [o0[0] + dir[0] * q + sd[0] * s * d, y, o0[1] + dir[2] * q + sd[2] * s * d]; if (hi - lo > .05) { const nl = Math.max(1, Math.round((hi - lo) / 1.4)), pw = (hi - lo) / nl; for (let i = 0; i < nl; i++) { const q = lo + (i + .5) * pw; panel(rk, rm, P0(q), u, v, n, pw + .01, len / ns + .01, rc, q * sg, -d / cs, 'roof', { l }); } }
        if (cut) for (const e of [-1, 1]) { const q = (e < 0 ? lo - w / 2 : hi + w / 2); panel(rk + 'Tri' + (e * sg < 0 ? 1 : 0), rm, P0(q), u, v, n, w, len / ns, rc, q * sg, -d / cs, 'tri', { l }); } }
    };
    if (m.roof === 'hip') { const k = L / 2 + ov; for (const s of [-1, 1]) slope(s, a, p, -k, k, true);
      for (const e of [-1, 1]) { const oo = o.slice(), sh = L / 2 - half; o[0] += a[0] * e * sh; o[1] += a[2] * e * sh; slope(e, p, a, -half - ov, half + ov, true); o[0] = oo[0]; o[1] = oo[1]; box([o[0] + a[0] * e * k, y1 - (half + ov) * pitch - .08, o[1] + a[2] * e * k], p, UP, cross(p, UP), W + ov * 2, .17, .06, trim); }
      for (const s of [-1, 1]) box([o[0] + p[0] * s * (half + ov), y1 - (half + ov) * pitch - .08, o[1] + p[2] * s * (half + ov)], a, UP, cross(a, UP), L + ov * 2, .17, .06, trim);
    } else { const x0 = -L / 2 - ends[0], x1 = L / 2 + ends[1], mid = (x0 + x1) / 2, Lo = x1 - x0;
      for (const s of [-1, 1]) { const hf = hs(s), e0 = -L / 2 - (ends[0] === ov ? ov : 0), e1 = L / 2 + (ends[1] === ov ? ov : 0), em = (e0 + e1) / 2; if (hf > .1) { slope(s, a, p, x0, x1, false, C, hf); const D = hf + ov; box([C[0] + p[0] * s * D + a[0] * em, y1 - D * rise / hf - .08, C[1] + p[2] * s * D + a[2] * em], a, UP, cross(a, UP), e1 - e0, .17, .06, trim); continue; }
        const n = [p[0] * s, 0, p[2] * s], u = cross(UP, n), k = Math.max(1, Math.round(L / 1.5)), tk = wall === 'metal' ? 'metal' : 'siding', tm = wall === 'metal' ? 'metal' : mat === 'brick' ? 'vinyl' : mat; for (let i = 0; i < k; i++) { const q = ((i + .5) / k - .5) * L; panel(tk, tm, [C[0] + u[0] * q, top + rise / 2, C[1] + u[2] * q], u, UP, n, L / k, rise, wall === 'brick' || wall === 'block' ? 0xf0ece2 : wc, q, top, 'wall', { l }); } box([C[0] + n[0] * .05 + a[0] * em, y1 - .06, C[1] + n[2] * .05 + a[2] * em], a, UP, cross(a, UP), e1 - e0, .17, .1, trim); }
      if (m.roof !== 'shed') box([C[0] + a[0] * mid, y1 + .01, C[1] + a[2] * mid], a, UP, cross(a, UP), Lo, .05, .26, rc);
      for (const e of [-1, 1]) {
        if (ends[(e + 1) / 2] !== ov) continue; const x = C[0] + a[0] * e * L / 2, z = C[1] + a[2] * e * L / 2, n = [a[0] * e, 0, a[2] * e], u = cross(UP, n), pu = p[0] * u[0] + p[2] * u[2] > 0 ? 1 : -1, bg = B.data.brickGable, tk = wall === 'metal' ? 'metal' : bg ? 'brick' : 'siding', tm = wall === 'metal' ? 'metal' : mat === 'brick' ? bg ? 'brick' : 'vinyl' : mat, tc = (wall === 'brick' || wall === 'block') && !bg ? 0xf0ece2 : wc;
        for (const q of [0, 1]) { const k = q ? -1 : 1, w = hs(k * pu); if (w > .1) panel(tk + 'Tri' + q, tm, [x + u[0] * k * w / 2, top + rise / 2, z + u[2] * k * w / 2], u, UP, n, w, rise, tc, 0, top, 'tri', { l }); }
        if (m.roof !== 'shed') { if (rise > (era?.half ? 1.55 : 2) && house && (!B.data.facade || B.data.attic)) panel('glass', 'glass', [x + n[0] * .05, top + rise * .36, z + n[2] * .05], u, UP, n, .8, 1.15, 0xffffff, 0, 0, 'win', { l, frame: this.reg.add('frame', [x + n[0] * .04, top + rise * .36, z + n[2] * .04], u, UP, n, .82, 1.12, 1, trim) }); else if (rise > .9 && !bg) for (let i = 0; i < 4; i++) box([x + n[0] * .03, top + rise * .55 + i * .11, z + n[2] * .03], u, UP, n, .5, .06, .07, trim); }
        for (const s of [-1, 1]) { const hf = hs(s); if (hf < .1) continue; const pt = rise / hf, cs = 1 / Math.hypot(1, pt), D = hf + ov, v = [-p[0] * s * cs, pt * cs, -p[2] * s * cs]; box([x + n[0] * ov + p[0] * s * D / 2, y1 - D / 2 * pt - .07, z + n[2] * ov + p[2] * s * D / 2], v, cross(n, v), n, D / cs, .17, .05, trim); }
      } }
    if (house && m === B.masses[0] && !B.data.storyHome && !B.data.scene && r() < (era?.chimney ?? .55)) box([o[0] + a[0] * L * .22 + p[0] * .6, drop(.6) + .3, o[1] + a[2] * L * .22 + p[2] * .6], a, UP, cross(a, UP), .62, 1.7, .5, 0x8a4b3c); if (house) box([o[0] + a[0] * L * .1 - p[0] * half * .5, drop(-half * .5) + .2, o[1] + a[2] * L * .1 - p[2] * half * .5], a, UP, cross(a, UP), .09, .55, .09, 0xd8d8d4);
  }
  // Walk to the street, gravel drive, shrubs by the wall, meter and air conditioner.
  yard(B, f, r, box) {
    B.face = f;     if (B.data.street) return;
    if (!this.inArea(B.c) || !f) return; const free = (x, z) => !this.near(x, z).some(q => inPoly(q.poly, x, z)), n = f.n, u = f.u, strip = (x, z, w, kind, max) => { let d = .3; for (; d < max; d += .5) { const X = x + n[0] * d, Z = z + n[2] * d; if (!free(X, Z)) return; const q = this.roadAt(X, Z, 4); if (q && q.edge < .15) break; } if (d >= max) return; const h = w / 2; this.slabs.push({ kind, strip: kind === 'gravel' && [[x, z], [x + n[0] * d, z + n[2] * d], w + .7], poly: [[x - u[0] * h, z - u[2] * h], [x + u[0] * h, z + u[2] * h], [x + u[0] * h + n[0] * d, z + u[2] * h + n[2] * d], [x - u[0] * h + n[0] * d, z - u[2] * h + n[2] * d]] }); };
    if (B.house && B.door) { strip(B.door[0], B.door[1], 1.1, 'conc', 26); const [dx, dz] = B.door; for (let s = .7; s < f.l - .4; s += 1.15 + r() * .5) { const x = f.a[0] + u[0] * s + n[0] * .55, z = f.a[1] + u[2] * s + n[2] * .55; if (Math.hypot(x - dx, z - dz) < 1.5 || r() < .35 || B.data.scene) continue; this.shrub(x + (B.porch ? n[0] * 2.1 : 0), z + (B.porch ? n[2] * 2.1 : 0), .38 + r() * .3, r, B); }
      if (f.k) { const [x, z] = [f.a[0] - n[0] * 1.6, f.a[1] - n[2] * 1.6], q = [-u[0], 0, -u[2]]; box([x + q[0] * .55, .45, z + q[2] * .55], n, UP, q, .78, .74, .74, 0x9aa09b); for (let i = 0; i < 9; i++) box([x + q[0] * .55, .16 + i * .075, z + q[2] * .55], n, UP, q, .815, .022, .775, 0x6d7470); box([x + q[0] * .55, .835, z + q[2] * .55], n, UP, q, .80, .03, .76, 0xb4bab4); for (let i = -3; i <= 3; i++) { box([x + q[0] * .55 + n[0] * i * .08, .856, z + q[2] * .55 + n[2] * i * .08], n, UP, q, .018, .014, .56, 0x30342f); box([x + q[0] * .55 + q[0] * i * .08, .858, z + q[2] * .55 + q[2] * i * .08], n, UP, q, .56, .012, .018, 0x30342f); } box([x + q[0] * .1 + n[0] * .3, .5, z + q[2] * .1 + n[2] * .3], n, UP, q, .035, .9, .035, 0x25282a); box([x + q[0] * .07, 1.5, z + q[2] * .07], n, UP, q, .28, .42, .16, 0x8f9496); } }
    else if ((B.use === 'garage' || B.use === 'barn') && B.r < 9) strip(f.m[0], f.m[1], Math.min(4.6, f.l * .7), r() < .6 ? 'gravel' : 'conc', 30);
  }
  shrub(x, z, s, r, B) { const c = pick(r, [0x3c5a2a, 0x4a6b30, 0x55702f, 0x6b3a30]); for (let i = 0; i < 13; i++) { const a = i * 2.4 + r(), y = (i + r()) / 13, d = [Math.cos(a) * (1 - y * .6) * s * .6, .12 + y * s * 1.1, Math.sin(a) * (1 - y * .6) * s * .6], n = [Math.cos(a), .35, Math.sin(a)], U = [-Math.sin(a), 0, Math.cos(a)], p = [x + d[0], d[1], z + d[2]], h = this.reg.add('leaf', p, U, UP, n, s * 1.35, s * 1.35, 1, c, a, .5); (B.boxes ||= []).push({ h, c: p }); } }
  // Open ground at the east end of Broad Street, set up for drills. The shed is a prop, not a real Kennard building.
  trainingGround() { const [x, z] = this.drill = [112, -58]; this.building({ id: 'drill', use: 'shed', scene: 'drill', wall: 'wood', wallColor: '#c9b48c', front: 'south', area: 40, height: 2.9, poly: [[x - 3.6, z - 2.8], [x + 3.6, z - 2.8], [x + 3.6, z + 2.8], [x - 3.6, z + 2.8]], parts: [{ poly: [[x - 3.6, z - 2.8], [x + 3.6, z - 2.8], [x + 3.6, z + 2.8], [x - 3.6, z + 2.8]], roof: 'gable', ridge: 90, height: 2.9, roofColor: '#8f9a95' }] }); this.slabs.push({ kind: 'paved', poly: [[x - 15, z + 3.2], [x + 14, z + 3.2], [x + 14, z + 23], [x - 15, z + 23]] }); }
  // A made-up farm in the open field south of town, for the barn fire. Not a real Kennard property.
  farm() { const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], barn = box(-53, 476, -40, 496), shed = box(-52, 452, -41, 467); this.building({ id: 'farmbarn', use: 'barn', scene: 'farm', wall: 'wood', wallColor: '#ea5a44', front: 'east', area: 260, height: 4.7, poly: barn, parts: [{ poly: barn, roof: 'gable', ridge: 0, height: 4.7, roofColor: '#8f9a95' }] }); this.building({ id: 'farmshed', use: 'barn', scene: 'farmshed', wall: 'siding', wallColor: '#e2ddcf', front: 'east', area: 165, height: 3.6, poly: shed, parts: [{ poly: shed, roof: 'gable', ridge: 0, height: 3.6, roofColor: '#8d3a30' }] }); const home = box(-34, 440, -22, 449); this.building({ id: 'farmhouse', use: 'house', scene: 'farmhome', wall: 'siding', wallColor: '#dfe3dc', front: 'south', area: 108, height: 3.1, levels: 1, poly: home, parts: [{ poly: home, roof: 'gable', ridge: 90, height: 3.1, top: 5.4, roofColor: '#5b5f63' }], door: [-27, 449], porches: [{ poly: box(-30, 449, -24, 451.2), roof: 'shed', height: 2.4, top: 2.9, high: 0 }] }); this.slabs.push({ kind: 'gravel', poly: box(-39, 455, -31, 495) }, { kind: 'gravel', poly: box(-31, 471, -8, 476) }, { kind: 'gravel', poly: box(-31, 455, -22, 471) }); }
  makeSlabs() {
    const by = {}; for (const s of this.slabs) { const y = s.kind === 'conc' ? .035 : .02; if (s.strip) { (by[s.kind] ||= []).push(this.ribbon([s.strip[0], s.strip[1]], 0, s.strip[2], y, 3)); continue; } const g = new THREE.ShapeGeometry(new THREE.Shape(s.poly.map(q => new THREE.Vector2(q[0], -q[1])))).rotateX(-Math.PI / 2).translate(0, y, 0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 3, u.getY(i) / 3); (by[s.kind] ||= []).push(g); }
    for (const k in by) { const m = new THREE.Mesh(this.terrain.drape(mergeSimple(by[k])), this.mats[k]); m.receiveShadow = true; this.scene.add(m); }
  }
  // Floors you can stand on: porches, decks and steps. w runs along u, d along n, y is the top.
  deck(x, z, u, n, w, d, y) { (this.decks ||= []).push({ x, z, u, n, w: w / 2 + .06, d: d / 2 + .06, y }); }
  deckAt(x, z) { const f = this.homeFloor?.(x, z); if (f) return f; let y = 0; for (const q of this.decks || []) { const dx = x - q.x, dz = z - q.z; if (q.y > y && Math.abs(dx * q.u[0] + dz * q.u[2]) < q.w && Math.abs(dx * q.n[0] + dz * q.n[2]) < q.d) y = q.y; } return y; }
  // A porch or lean-to: posts, a beam and its own roof, open to walk under.
  cover(B, p, box, trim) {
    if (p.postStyle?.includes('brick')) { // the school canopy is built with its facade, and stands at an angle. The camera still has to know its ceiling
      const P = p.poly, a = P[0], b = P[1], c = P[2], w = Math.hypot(b[0] - a[0], b[1] - a[1]), d = Math.hypot(c[0] - b[0], c[1] - b[1]), h = B.data.facade?.canopy?.underside || p.height;
      this.covers.push({ x: P.reduce((s, q) => s + q[0], 0) / 4, z: P.reduce((s, q) => s + q[1], 0) / 4, u: [(b[0] - a[0]) / w, 0, (b[1] - a[1]) / w], n: [(c[0] - b[0]) / d, 0, (c[1] - b[1]) / d], w: w / 2 + .15, d: d / 2 + .15, lo: h - .14, hi: (p.top || h + 1.4) + .15, posts: [] }); return; }
    const xs = p.poly.map(q => q[0]), zs = p.poly.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, X = [1, 0, 0], Z = [0, 0, 1], h = Math.max(2.25, p.height), rise = Math.max(.12, Math.min(1.2, (p.top || h) - p.height)), col = p.roofColor ? new THREE.Color(p.roofColor).getHex() : new THREE.Color(B.data.roofColor || '#6d6d71').getHex();
    this.covers.push({ x: cx, z: cz, u: X, n: Z, w: w / 2 + .15, d: d / 2 + .15, lo: h - .17, hi: h + rise + .15, posts: [...(p.posts || [])] });
    if (p.posts) for (const [x, z] of p.posts) { box([x, h / 2, z], X, UP, Z, .11, h, .11, /brown/.test(p.postStyle) ? 0x6b4a34 : trim); this.circles.push({ x, z, r: .1 }); } if (!p.lean && !p.brackets) { box([cx, .13, cz], X, UP, Z, w, .26, d, 0xa9a499); this.deck(cx, cz, X, Z, w, d, .26); } for (const [ax, L, S] of [[0, w, d], [1, d, w]]) { void S; const n = Math.max(1, Math.round(L / 2.6)); for (let i = 0; i <= n; i++) if (!p.posts) for (const s of [0, 1]) { const x = ax ? (s ? x1 - .09 : x0 + .09) : x0 + .09 + (w - .18) * i / n, z = ax ? z0 + .09 + (d - .18) * i / n : (s ? z1 - .09 : z0 + .09); if (inPoly(B.poly, x, z) || this.near(x, z).some(q => inPoly(q.poly, x, z) && q.masses.some(m => inPoly(m.poly, x, z)))) continue; if (B.masses.some(m => inPoly(m.poly, x + Math.sign(B.c[0] - x) * .4, z) && inPoly(m.poly, x, z))) continue; box([x, h / 2, z], X, UP, Z, .11, h, .11, p.lean ? 0x8a765c : trim); this.covers.at(-1).posts.push([x, z]); this.circles.push({ x, z, r: .08 }); } }
    for (const s of [0, 1]) { box([cx, h - .08, s ? z1 - .06 : z0 + .06], X, UP, Z, w, .17, .08, trim); box([s ? x1 - .06 : x0 + .06, h - .08, cz], X, UP, Z, .08, .17, d, trim); }
    const slab = (c, u, v, a, b) => box(c, u, v, cross(u, v), a, b, .07, col); if (p.roof === 'gable') { const along = Math.abs((p.ridge || 0) % 180 - 90) < 45, W = along ? d : w, L = along ? w : d; for (const s of [-1, 1]) { const len = Math.hypot(W / 2 + .2, rise), v = along ? [0, rise / len, -s * (W / 2 + .2) / len] : [-s * (W / 2 + .2) / len, rise / len, 0], c = along ? [cx, h + rise / 2, cz + s * (W / 4 + .05)] : [cx + s * (W / 4 + .05), h + rise / 2, cz]; slab(c, along ? X : Z, v, L + .3, len); } return; }
    const a = p.high === undefined ? Math.atan2(B.c[0] - cx, -(B.c[1] - cz)) : p.high * Math.PI / 180, k = [Math.round(Math.sin(a)), -Math.round(Math.cos(a))]; if (Math.abs(k[0]) === Math.abs(k[1])) { k[0] = Math.sign(k[0]) || 1; k[1] = 0; } const D = (k[0] ? w : d) + .3, len = Math.hypot(D, rise); slab([cx, h + rise / 2 + .02, cz], k[0] ? Z : X, [k[0] * D / len, rise / len, k[1] * D / len], (k[0] ? d : w) + .3, len);
  }
  // Flagstones laid flush with the grass, the outside stones left ragged.
  patio(P, wide) {
    if (!wide) this.stone.push(P);
    if (wide) { const [a, b] = P, l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[1] - a[1]) / l * wide / 2, z = -(b[0] - a[0]) / l * wide / 2; P = [[a[0] + x, a[1] + z], [b[0] + x, b[1] + z], [b[0] - x, b[1] - z], [a[0] - x, a[1] - z]]; }
    const S = this.S.flag, cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length, r = rng(77), O = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .35)); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, l = Math.hypot(x - cx, z - cz), j = (r() - .45) * .22; O.push([x + (x - cx) / l * j, z + (z - cz) / l * j]); } }
    const g = new THREE.ShapeGeometry(new THREE.Shape(O.map(q => new THREE.Vector2(q[0], -q[1])))).rotateX(-Math.PI / 2).translate(0, .035, 0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 2.7, u.getY(i) / 2.7); const m = new THREE.Mesh(this.terrain.drape(g), new THREE.MeshStandardMaterial({ ...S, normalScale: new THREE.Vector2(1.3, 1.3), roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -.4, polygonOffsetUnits: -8 })); m.receiveShadow = true; this.scene.add(m); this.courts = [...(this.courts || []), O];
  }
  porch(B, f, rc, trim, panel, box, r, base, era) {
    const w = r() < (era?.wide ?? .5) ? Math.min(f.l - .3, 11) : Math.min(f.l - .6, era && !era.wide ? 2 + r() : 3 + r() * 3.5), d = 2.1, old = era?.half, [dx, dz] = B.door, n = f.n, u = f.u, y = 2.62, sl = .16; const along = clamp((dx - f.a[0]) * u[0] + (dz - f.a[1]) * u[2], w / 2, f.l - w / 2), X = f.a[0] + u[0] * along, Z = f.a[1] + u[2] * along, P = (s, o, h) => [X + u[0] * s + n[0] * o, h, Z + u[2] * s + n[2] * o];
    box(P(0, d / 2, (base - .01) / 2), u, UP, n, w, base - .01, d, 0x9b938a); { const c = P(0, d / 2, 0), s = clamp((dx - X) * u[0] + (dz - Z) * u[2], -w / 2 + .65, w / 2 - .65), top = base - .01, q = P(s, d + .14, top / 4); this.deck(c[0], c[2], u, n, w, d, top); if (top > .25) { box(q, u, UP, n, 1.3, top / 2, .36, 0xa9a499); this.deck(q[0], q[2], u, n, 1.3, .36, top / 2); } } const cs = 1 / Math.hypot(1, sl), v = [-n[0] * cs, sl * cs, -n[2] * cs], nn = [n[0] * sl * cs, cs, n[2] * sl * cs], k = Math.max(2, Math.round(w / 1.4));
    for (let i = 0; i < k; i++) panel('shingle', 'shingle', P((i + .5) / k * w - w / 2, d / 2 + .1, base + y - .05), u, v, nn, w / k + .01, d + .35, rc, i * w / k, 0, 'porch', { l: 0 });
    box(P(0, d, base + y - .32), u, UP, n, w, .22, .12, trim); const posts = Math.max(2, Math.round(w / 2.2) + 1), way = clamp((dx - X) * u[0] + (dz - Z) * u[2], -w / 2 + .65, w / 2 - .65), HALF = .78, ends = w / 2 - .1; // way: where the steps are
    // Posts stand clear of the steps, and the rail stops on both sides of them.
    const at = Array.from({ length: posts }, (_, i) => { const s = -ends + i / (posts - 1) * ends * 2, o = s - way; if (Math.abs(o) >= HALF || !i || i === posts - 1) return s; return clamp(way + (o < 0 ? -HALF : HALF), -ends, ends); }), hard = (s, q) => { const [x, , z] = P(s, d - .05, 0); this.circles.push({ x, z, r: q }); };
    for (const s of at) { hard(s, old && w > 4 ? .2 : .08); if (old && w > 4) { box(P(s, d - .08, base + .42), u, UP, n, .42, .86, .42, 0x8d5546); box(P(s, d - .08, base + .88), u, UP, n, .48, .07, .48, 0xcfcabd); box(P(s, d - .08, base + y / 2 + .24), u, UP, n, .22, y - 1.18, .22, trim); } else box(P(s, d - .05, base + y / 2 - .2), u, UP, n, .13, y - .3, .13, trim); }
    const rail = (a, b) => { const l = b - a; if (l < .3) return; for (const h of [.85, .16]) box(P((a + b) / 2, d - .05, base + h), u, UP, n, l, .07, .07, trim); const m = Math.round(l / .24); for (let i = 1; i < m; i++) hard(a + l * i / m, .06); }, newel = s => { box(P(s, d - .05, base + .46), u, UP, n, .10, .92, .10, trim); hard(s, .06); };
    for (let i = 1; i < posts; i++) { const a = at[i - 1], b = at[i], L = way - HALF, R = way + HALF; if (b <= L + .01 || a >= R - .01) { rail(a, b); continue; } if (L - a > .3) { rail(a, L); newel(L); } if (b - R > .3) { rail(R, b); newel(R); } }
    B.porch = { c: P(0, d / 2, base), w, d, n, u }; this.covers.push({ x: X + n[0] * d / 2, z: Z + n[2] * d / 2, u, n, w: w / 2 + .15, d: d / 2 + .25, lo: base + y - .43, hi: base + y + .4, posts: at.map(s => { const q = P(s, d - .06, 0); return [q[0], q[2]]; }) });
  }
  stationSign(f, top, text, color, w = 11, off = 0) {
    const t = canvasTex(1024, 96, (g, W, H) => { g.fillStyle = color; g.fillRect(0, 0, W, H); g.strokeStyle = '#e9d9a8'; g.lineWidth = 5; g.strokeRect(6, 6, W - 12, H - 12); g.fillStyle = '#fff'; g.font = '700 56px "Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 3, W - 40); }, { repeat: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .094), new THREE.MeshStandardMaterial({ map: t, roughness: .5 })); m.position.set(f.m[0] + f.n[0] * .2 + f.u[0] * off, top - w * .05 - .02, f.m[1] + f.n[2] * .2 + f.u[2] * off); m.rotation.y = Math.atan2(f.n[0], f.n[2]); this.scene.add(m);
  }
  near(x, z) { return this.grid.get(Math.floor(x / 24) * 9973 + Math.floor(z / 24)) || []; }
  // Turn a building into live fire cells: outer panels, sheathing, studs and room contents.
  activate(B) {
    if (B.obj) return B.obj; const cells = [], r = rng(hashStr(B.id) + 9);
    for (const p of B.panels) {
      const c = makeCell(p.c, p.n, p.area, p.mat, { panel: p, role: p.role }); p.cell = c; cells.push(c); c.vis = [p.h]; c.under = []; c.studs = [];
      if (p.role === 'win' || p.role === 'strip' || !c.m.fuel && p.mat !== 'metal') continue;
      if (p.role !== 'tri' && p.role !== 'porch' && p.role !== 'door') { // sheathing and framing hidden behind the skin
        const o = [p.c[0] - p.n[0] * .035, p.c[1] - p.n[1] * .035, p.c[2] - p.n[2] * .035]; c.under.push(this.reg.add('osb', o, p.u, p.v, p.n, p.su * .995, p.sv * .995, 1, 0xdcc39a));
        const k = p.role === 'roof' ? 2 : Math.max(1, Math.round(p.su / .62)); for (let i = 0; i < k; i++) { const s = ((i + .5) / k - .5) * p.su; c.studs.push(this.reg.add('stud', [p.c[0] + p.u[0] * s - p.n[0] * .11, p.c[1] + p.u[1] * s - p.n[1] * .11, p.c[2] + p.u[2] * s - p.n[2] * .11], p.u, p.v, p.n, .05, p.sv, .12, 0xd9bd8c)); }
      }
    }
    const P = B.poly, step = 2.1; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    for (let l = 0; l < B.levels; l++) for (let x = x0 + step / 2; x < x1; x += step) for (let z = z0 + step / 2; z < z1; z += step) if (inPoly(P, x, z)) cells.push(makeCell([x + r() * .4, B.base + .6 + l * 2.95, z + r() * .4], null, 2.1, 'contents', { inner: true, l }));
    B.obj = makeObject('building', cells, { enclosed: true, B, reach: 1.9 }); if (!B.house) { B.obj.leak = 3; for (const c of cells) c.lining = .35; } return B.obj;
  }
  // ---- trees, poles, signs ----
  onWalk(x, z, pad = 0) { const d = this.drill; if (inYard(x, z, pad)) return true; if (d && Math.abs(x - d[0]) < 16 + pad && z > d[1] - 4 && z < d[1] + 24) return true; return (this.walks || []).some(w => Math.abs(x - w.pts[0][0]) < 9 && segDist(x, z, w.pts[0], w.pts.at(-1)).d < w.width / 2 + pad + .4) || (this.data.features?.parking || []).some(p => inPoly(p.poly, x, z)) || (x > 6 && x < 61 && z > -7.6 - pad && z < 0); }
  clear(x, z, pad = 1.2) { if (this.onWalk(x, z, pad)) return false; const rd = this.roadAt(x, z, pad + 8); if (rd && rd.edge < pad) return false; for (const B of this.near(x, z)) { if (inPoly(B.poly, x, z)) return false; for (let i = 0; i < B.poly.length; i++) if (segDist(x, z, B.poly[i], B.poly[(i + 1) % B.poly.length]).d < pad + .8) return false; } return true; }
  close(x, z) { if (x > -970 && x < -864 && z > -1252 && z < -1096) return true; return this.areas.some(a => x > a[0] - 45 && x < a[2] + 45 && z > a[1] - 45 && z < a[3] + 45) || Math.hypot(x + 46, z - 480) < 60; }
  makeTrees() {
    const r = rng(47351), put = [], add = (x, z, h) => { for (const p of put) if (Math.hypot(p[0] - x, p[1] - z) < 4.5) return; put.push([x, z, h]); };
    for (const t of this.data.trees || []) if (this.clear(t[0], t[1], .5) && !this.stone.some(P => inPoly(P, t[0], t[1]))) put.push(t); const real = put.length > 50;
    if (!real) for (const B of this.buildings) if (B.house) for (let i = 0; i < 3; i++) { if (r() < .35) continue; const a = r() * 6.28, d = B.r + 2.5 + r() * 9, x = B.c[0] + Math.cos(a) * d, z = B.c[1] + Math.sin(a) * d; if (this.clear(x, z, 1.6)) add(x, z, 6 + r() * 8); }
    if (!real) for (const w of this.data.features?.woods || []) { const P = w.poly, xs = P.map(p => p[0]), zs = P.map(p => p[1]); for (let i = 0; i < 130 * this.q; i++) { const x = Math.min(...xs) + r() * (Math.max(...xs) - Math.min(...xs)), z = Math.min(...zs) + r() * (Math.max(...zs) - Math.min(...zs)); if (inPoly(P, x, z)) add(x, z, 9 + r() * 7); } }
    for (const [x, z, h, cr, ev] of put) this.close(x, z) ? this.tree(x, z, h, r, cr, this.inArea([x, z]), ev) : this.farTree(x, z, h, r, cr, ev);
  }
  // Woods and tree lines out to the edge of the map: a plain stem and a few big sprays of leaves, seen from far off.
  farTree(x, z, h, r, cr, ever) {
    const col = ever ? pick(r, [0x2f4a2c, 0x38523a, 0x2a4430]) : pick(r, LEAF_COL), w = cr ? clamp(cr, h * .16, h * .5) : h * .3, cy = h * (ever ? .5 : .62), ry = h * (ever ? .46 : .36), c = new THREE.Color(), n = this.q > .7 ? 7 : 5; this.reg.add('trunkFar', [x, h * .4, z], [1, 0, 0], UP, [0, 0, 1], h * .04, h * .8, h * .04, 0x6e6256);
    for (let i = 0; i < n; i++) { const a = i / n * 6.28 + r(), t = (i + .5) / n, y = 1 - 2 * t, q = Math.sqrt(1 - y * y) * .5, tp = ever ? .25 + t * .9 : 1, f = a + 1.57 + (r() - .5), nn = [Math.cos(f), .12, Math.sin(f)], uu = [-Math.sin(f), 0, Math.cos(f)], s = (w * 1.15 + h * .12) * (.85 + r() * .3) * (ever ? .4 + tp * .6 : 1); c.set(col).multiplyScalar(.6 + r() * .35 + y * .16); this.reg.add('leafFar', [x + Math.cos(a) * w * q * tp, cy + y * ry * .8, z + Math.sin(a) * w * q * tp], uu, UP, nn, s, s * (ever ? 1.25 : 1), 1, c.getHex(), a, .3 + y * .4); }
    this.circles.push({ x, z, r: h * .035 + .08 });
  }
  tree(x, z, h, r, cr, near, ever) {
    const T = { x, z, h, clusters: [], trunk: [], obj: null }, col = ever ? pick(r, [0x2f4a2c, 0x38523a, 0x2a4430]) : pick(r, LEAF_COL), w = cr ? clamp(cr, h * .16, h * .55) : h * (.27 + r() * .1), cy = h * (ever ? .54 : .62), ry = h * (ever ? .47 : .38), lean = (r() - .5) * .08;
    const X = [1, 0, 0], Z = [0, 0, 1], bark = pick(r, [0x9a8b7a, 0xa79c8d, 0x857767, 0x8f8a80]); T.trunk.push(this.reg.add('trunk', [x, h * .43, z], X, [lean, 1, 0], Z, h * .046, h * .90, h * .046, bark));
    for (let i = 0; i < (near && !ever ? 7 : 0); i++) { const a = i * 2.4 + r(), up = .55 + r() * .3, d = [Math.cos(a) * Math.sqrt(1 - up * up), up, Math.sin(a) * Math.sqrt(1 - up * up)], at = .28 + i * .05, u = cross(d, [0, 0, 1]), l = Math.hypot(...u), U = u.map(q => q / l), L = h * (.44 - i * .025); T.trunk.push(this.reg.add('branch', [x + d[0] * L / 2, h * at + d[1] * L / 2, z + d[2] * L / 2], U, d, cross(U, d), h * .021, L, h * .021, bark)); }
    const n = near ? (this.q > .7 ? 128 : 60) : this.q > .7 ? 22 : 14, big = near ? (this.q > .7 ? .84 : 1.1) : 1.7, c = new THREE.Color();
    for (let i = 0; i < n; i++) { const a = r() * 6.28, e = Math.acos(1 - 2 * r()), k = (.5 + r() * .5) * (1 + .22 * Math.sin(a * 3 + x) * Math.sin(e * 4 + z)), d = [Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)], tp = ever ? 1.25 * (1 - (d[1] * k + 1) / 2) + .06 : 1, p = [x + d[0] * w * k * tp, cy + d[1] * ry * k, z + d[2] * w * k * tp];
      const N = [r() - .5, (r() - .5) * .8, r() - .5], nl = Math.hypot(...N), nn = N.map(q => q / nl), U = cross([.3, .9, .2], nn), ul = Math.hypot(...U), uu = U.map(q => q / ul), s = (h * .09 + w * .3) * (.8 + r() * .45) * big * (ever ? .5 + tp * .4 : 1); c.set(col).multiplyScalar(.62 + r() * .42 + d[1] * .16);
      const hnd = this.reg.add('leaf', p, uu, cross(nn, uu), nn, s, s, 1, c.getHex(), Math.atan2(d[2], d[0]), Math.asin(clamp(d[1] * .7 + .25, -1, 1))); T.clusters.push({ h: hnd, p }); }
    this.trees.push(T); this.circles.push({ x, z, r: h * .035 + .08, tree: T });
  }
  activateTree(T) {
    if (T.obj) return T.obj; const w = T.h * .22, cells = [], tr = makeCell([T.x, T.h * .25, T.z], null, 2.5, 'wood', { role: 'trunk' }); tr.fuel *= 1.6; tr.vis = T.trunk; cells.push(tr);
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -.7, 0]]) cells.push(makeCell([T.x + dx * w, T.h * .6 + dy * T.h * .2, T.z + dz * w], null, 5, 'foliage', { vis: [], role: 'leaf' }));
    for (const c of T.clusters) { let b = null, bd = 1e9; for (const k of cells) if (k.mat === 'foliage') { const d = Math.hypot(k.p[0] - c.p[0], k.p[1] - c.p[1], k.p[2] - c.p[2]); if (d < bd) { bd = d; b = k; } } b.vis.push(c.h); }
    return T.obj = makeObject('tree', cells, { T, reach: T.h * .42 });
  }
  makePoles() {
    const pole = new THREE.CylinderGeometry(.11, .16, 9.5, 7).translate(0, 4.75, 0), arm = new THREE.BoxGeometry(2.3, .11, .1).translate(0, 8.9, 0), can = new THREE.CylinderGeometry(.24, .24, .8, 10).translate(.36, 7.9, 0), geo = mergeSimple([pole, arm, can]), list = [], W = [];
    // Poles stand where the laser scan and the state photos show them. Wires join each pole to its neighbors along the line.
    for (const q of this.data.features?.poles || []) { const rd = this.roadAt(q[0], q[1], 12); let [x, z] = q; if (rd && rd.edge < .5) { const d = Math.hypot(x - rd.px, z - rd.pz) || 1, k = (rd.r.width / 2 + .8) / d; x = rd.px + (x - rd.px) * k; z = rd.pz + (z - rd.pz) * k; } if (Math.abs(x) < 1500 && Math.abs(z) < 1500) list.push({ x, z, a: 0, h: clamp(q[2] || 9.4, 7, 13), n: [] }); }
    const pairs = []; for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const d = Math.hypot(list[i].x - list[j].x, list[i].z - list[j].z); if (d < 78 && d > 6) pairs.push([d, list[i], list[j]]); } pairs.sort((a, b) => a[0] - b[0]);
    const over = (a, b) => { for (let t = .1; t < 1; t += .1) { const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; if (this.near(x, z).some(B => inPoly(B.poly, x, z))) return true; } return false; }, fits = (p, q) => { const a = Math.atan2(q.x - p.x, q.z - p.z); return p.n.length < 3 && p.n.every(o => Math.cos(a - Math.atan2(o.x - p.x, o.z - p.z)) < .3); }, W2 = []; for (const [, a, b] of pairs) if (fits(a, b) && fits(b, a) && !over(a, b)) { a.n.push(b); b.n.push(a); W2.push([a, b]); }
    for (const p of list) if (p.n.length) { const q = p.n[0], o = p.n[1] || p; p.a = Math.atan2(q.x - o.x, q.z - o.z); } const H = (x, z) => this.terrain.h(x, z);
    this.strung = { pairs: W2 }; for (let i = 0; i < W2.length; i++) W.push(...this.span(i));
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x5d5046, roughness: 1 }), list.length), M = new THREE.Matrix4(); list.forEach((p, i) => { m.setMatrixAt(i, M.makeRotationY(p.a).scale(new THREE.Vector3(1, p.h / 9.5, 1)).setPosition(p.x, 0, p.z)); this.circles.push({ x: p.x, z: p.z, r: .2, pole: p }); }); m.castShadow = true; m.frustumCulled = false; this.scene.add(m); this.poles = list; this.poleMesh = m;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); this.strung.g = g; this.scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x1d1f22 })));
    for (const s of this.data.features?.silos || []) { const k = new THREE.Mesh(new THREE.CylinderGeometry(s.r, s.r, 15, 24).translate(0, 7.5, 0), new THREE.MeshStandardMaterial({ ...this.S.metal, metalness: .6, roughness: .4 })), d = new THREE.Mesh(new THREE.ConeGeometry(s.r * 1.02, 2.6, 24), k.material); d.position.y = 16.3; k.add(d); k.position.set(s.pos[0], 0, s.pos[1]); k.castShadow = true; this.scene.add(k); }
    const ct = this.data.features?.commTower?.[0]; if (ct) { const k = new THREE.Mesh(new THREE.CylinderGeometry(.35, .9, 55, 4, 14, true).translate(0, 27.5, 0), new THREE.MeshBasicMaterial({ color: 0x9a4640, wireframe: true })); k.position.set(ct[0], 0, ct[1]); this.scene.add(k); }
  }
  // The three wires between a pair of poles. A pole that has been knocked over takes its end down with it.
  span(i) {
    const [a, b] = this.strung.pairs[i], H = (x, z) => this.terrain.h(x, z), W = [], l = Math.atan2(b.x - a.x, b.z - a.z), end = p => { const f = p.fall, L = p.h - .5; if (!f) return [p.x, H(p.x, p.z) + L, p.z]; const q = L - f.y, x = p.x + f.dx * Math.sin(f.a) * q, z = p.z + f.dz * Math.sin(f.a) * q; return [x, H(x, z) + f.y + Math.cos(f.a) * q, z]; }, A = end(a), B = end(b), sag = .75 + (a.fall || b.fall ? .6 : 0);
    for (const o of [-1, 0, 1]) { let p = null; for (let i = 0; i <= 8; i++) { const t = i / 8, x = A[0] + (B[0] - A[0]) * t + Math.cos(l) * o, z = A[2] + (B[2] - A[2]) * t - Math.sin(l) * o, y = Math.max(.04, A[1] + (B[1] - A[1]) * t - Math.sin(t * Math.PI) * sag - H(x, z)); if (p) W.push(...p, x, y, z); p = [x, y, z]; } } return W;
  }
  rewire(p) { const S = this.strung, P = S.g.attributes.position, n = 144; S.pairs.forEach(([a, b], i) => { if (a === p || b === p) P.array.set(this.span(i), i * n); }); P.needsUpdate = true; }
  makeHydrants() { for (const [x, z] of this.data.hydrants || []) { const g = new THREE.Group(), y = new THREE.MeshStandardMaterial({ color: 0xc9241c, roughness: .45 }), w = new THREE.MeshStandardMaterial({ color: 0xe8e6dd, roughness: .4 }), add = (q, m, a, b, c, rz = 0, rx = 0) => { const o = new THREE.Mesh(q, m); o.position.set(a, b, c); o.rotation.set(rx, 0, rz); o.castShadow = true; g.add(o); }; add(new THREE.CylinderGeometry(.19, .2, .06, 16), y, 0, .05, 0); add(new THREE.CylinderGeometry(.12, .13, .55, 16), y, 0, .32, 0); add(new THREE.CylinderGeometry(.17, .17, .05, 16), y, 0, .6, 0); add(new THREE.SphereGeometry(.14, 16, 10, 0, 7, 0, 1.6), w, 0, .62, 0); add(new THREE.CylinderGeometry(.03, .03, .08, 5), w, 0, .79, 0); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.055, .055, .12, 12), w, s * .16, .46, 0, Math.PI / 2); add(new THREE.CylinderGeometry(.075, .075, .13, 12), w, 0, .42, .16, 0, Math.PI / 2); g.position.set(x, 0, z); this.scene.add(g); this.circles.push({ x, z, r: .2 }); this.hydrant = { x, z }; } }
  makeSigns() {
    const at = new Map(); for (const r of this.roads) if (r.name && r.kind !== 'trail') for (const p of r.pts) { const k = p.join(); (at.get(k) || at.set(k, { p, n: new Map() }).get(k)).n.set(r.name, r); }
    const tex = {}, mk = n => tex[n] ||= new THREE.MeshStandardMaterial({ roughness: .45, map: canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#0c6b3d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#fff'; g.font = '600 58px "Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, w / 2, h / 2 + 3, w - 30); }, { repeat: false }) });
    const post = new THREE.CylinderGeometry(.03, .03, 2.8, 6).translate(0, 1.4, 0), pm = new THREE.MeshStandardMaterial({ color: 0x8d9296, metalness: .6, roughness: .4 }), blade = () => new THREE.PlaneGeometry(1.15, .216).translate(0, 0, .034), pl = mergeSimple([blade(), blade().rotateY(Math.PI)]); this.junctions = [];
    for (const { p, n } of at.values()) { if (n.size < 2) continue; this.junctions.push({ p, names: [...n.keys()] }); if (Math.abs(p[0]) > 700 || Math.abs(p[1]) > 700) continue; const g = new THREE.Group(); g.add(new THREE.Mesh(post, pm)); let y = 2.72; for (const [name, r] of n) { let i = r.pts.findIndex(q => q[0] === p[0] && q[1] === p[1]); const q = r.pts[i ? i - 1 : 1], s = new THREE.Mesh(pl, mk(name)); s.position.y = y; y -= .24; s.rotation.y = Math.atan2(q[0] - p[0], q[1] - p[1]) + Math.PI / 2; g.add(s); } g.names = [...n.keys()]; g.position.set(p[0] + 5.2, 0, p[1] + 5.2); this.scene.add(g); (this.nameposts ||= []).push(g); }
  }
  // ---- collision ----
  pushOut(p, rad, slim) { // p {x,z}; keeps walkers and trucks out of walls, trees and poles
    let hit = null;
    for (const B of this.near(p.x, p.z)) { const P = B.poly, inside = inPoly(P, p.x, p.z); let bd = 1e9, q = null; for (let i = 0; i < P.length; i++) { const s = segDist(p.x, p.z, P[i], P[(i + 1) % P.length]); if (s.d < bd) { bd = s.d; q = s; } } if (inside || bd < rad) { const k = (inside ? -1 : 1), d = Math.max(bd, 1e-4), m = inside ? bd + rad : rad - bd; p.x += (p.x - q.px) / d * k * m; p.z += (p.z - q.pz) / d * k * m; hit = B; } }
    if (!slim) for (const c of this.nearCircles(p.x, p.z)) { if (c.pool && p.wet) continue; const d = Math.hypot(p.x - c.x, p.z - c.z), m = c.r + rad; if (d < m && d > 1e-4) { p.x = c.x + (p.x - c.x) / d * m; p.z = c.z + (p.z - c.z) / d * m; hit = c; } }
    return hit;
  }
  nearCircles(x, z) { if (!this.cg) { this.cg = new Map(); for (const c of this.circles) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = (Math.floor(c.x / 10) + i) * 9973 + Math.floor(c.z / 10) + j; (this.cg.get(k) || this.cg.set(k, []).get(k)).push(c); } } return this.cg.get(Math.floor(x / 10) * 9973 + Math.floor(z / 10)) || []; }
}

// Pond water: small moving ripples, and the far bank mirrored in it on computers that can spare the second look.
function pondWater(noise) {
  const m = new THREE.MeshStandardMaterial({ color: 0x1d3036, roughness: .06, metalness: .4 }); if (!LITE) m.defines.MIRROR = 1;
  m.onBeforeCompile = s => { s.uniforms.uN = { value: noise }; s.uniforms.uTime = shared.uTime; mirrorUniforms(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uN; uniform float uTime;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 pw=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition; vec2 r=texture2D(uN,pw.xz/3.1+uTime*vec2(.021,.013)).rg+texture2D(uN,pw.zx/1.3-uTime*vec2(.03,.017)).gb-1.; normal=normalize(normal+(viewMatrix*vec4(r.x*.10,0.,r.y*.10,0.)).xyz);\n#ifdef MIRROR\n gMir=uGfx.z; gMirP=pw;\n#endif\n }'); }; return m;
}
export function mergeSimple(gs) { // concatenates position, normal and uv
  let n = 0, ni = 0; for (const g of gs) { n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), I = new Uint32Array(ni); let o = 0, k = 0;
  for (const g of gs) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); const c = g.attributes.position.count; if (g.index) for (let i = 0; i < g.index.count; i++) I[k++] = g.index.getX(i) + o; else for (let i = 0; i < c; i++) I[k++] = i + o; o += c; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('uv', new THREE.BufferAttribute(U, 2)); r.setIndex(new THREE.BufferAttribute(I, 1)); return r;
}

// Road edges break up into the grass the way real ones do. A ribbon's normal carries its cross position: x is metres from
// the middle, z is half the width. Alleys keep a strip of grass between the wheel tracks.
function frayed(m, noise, kind) {
  m.alphaTest = .5; m.alphaToCoverage = true; m.side = THREE.DoubleSide; m.name = kind; m.defines.ROAD = 1; m.onBeforeCompile = s => {
    s.uniforms.uEd = { value: noise }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vEd,vEw;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vEd=normal.z>.01?normal.xz:vec2(0.,99.); vEw=(modelMatrix*vec4(position,1.)).xz;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vEd,vEw; uniform sampler2D uEd;').replace('#include <alphatest_fragment>', `{ float d=vEd.y-abs(vEd.x); vec4 a=texture2D(uEd,vEw/7.3), b=texture2D(uEd,vEw/1.9); float n=(a.r-.5)*1.1+(b.g-.5)*.75;
      ${kind === 'paved' ? 'float e=d+n*.24-.10; diffuseColor.rgb*=mix(.74,1.,smoothstep(0.,.5,e));' : kind === 'berm' ? 'float e=d-.72+n*1.35; diffuseColor.rgb*=mix(vec3(.62,.60,.42),vec3(1.),smoothstep(0.,.9,e));' : 'float e=d-.42+n*.95; if(vEd.y<90.){ float mid=smoothstep(.52,.12,abs(vEd.x)); e=min(e,.55-mid*(.75+n*1.1)); diffuseColor.rgb*=mix(vec3(.66,.63,.46),vec3(1.),smoothstep(0.,.5,e)); }'}
      diffuseColor.a=vEd.y>90.?1.:clamp(.5+e*${kind === 'paved' ? '9.' : '2.6'},0.,1.); }\n#include <alphatest_fragment>`); }; return m;
}

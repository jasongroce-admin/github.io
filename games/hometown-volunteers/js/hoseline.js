// Your own attack line. The hose is in your hands or it is on the ground, never both. Take another tool or grab a person
// and it is laid down right there, with the nozzle, a glowing ring and a marker. Walk back over it and you have it again.
// The radio is the one exception: the nozzle stays tucked under your arm while you talk.
import * as THREE from 'three';
import { clamp } from './util.js';
import { Kit, mats } from './models.js';
const V3 = THREE.Vector3, STUB = [.05, -.15, -.88], HOSE = '#ffd21f', SAFE = '#7dff9a';

export class HoseLine {
  constructor(G) { this.G = G; this.laid = null; this.ref = null; this.rings = [0, 1, 2].map(() => ring(G.scene)); this.tarp = null; this.told = -99; }
  get nozzle() { if (this.tip) return this.tip; const t = this.tip = this.G.fireMe.nozzle.clone(true); t.position.set(0, 0, 0); t.rotation.set(0, 0, 0, 'YXZ'); t.scale.set(1, 1, 1); t.visible = false; t.traverse(o => { if (o.isMesh) o.castShadow = true; if (o.name === 'stub') o.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, -.03], [0, 0, -.2], [.012, -.01, -.42], [.04, -.05, -.66], STUB].map(p => new V3(...p))), 26, .0285, 14); }); this.G.scene.add(t); return t; }
  // Once a frame on foot. Gives back where the hose ends, or null when it lies still and nothing has to move.
  tick() {
    const G = this.G, H = G.hose, m = G.me; if (H.n !== this.ref) { this.ref = H.n; this.laid = null; }
    if (!H.n.length) { this.hide(); return null; }
    if (!this.laid && (m.carry || G.tool && G.tool !== 4)) { if (this.spare) { this.spare = false; H.stop(); this.hide(); return null; } this.lay(); }
    const L = this.laid; if (L) {
      const d = Math.hypot(L.x - m.x, L.z - m.z); if (d > 1.9) L.left = true; if (!m.carry && (G.tool === 0 || L.left && d < 1.15)) { if (d < 2.6) this.take(); else { G.tool = L.tool || 5; this.far(); } }
    }
    if (this.laid) { this.pose(L.x, .06, L.z, L.yaw, true); return G.time - L.t < 2.5 ? this.end : null; }
    if (G.tool === 4) { const s = Math.sin(m.yaw), c = Math.cos(m.yaw), y = (m.root.position.y || 0) + 1.06 - .3 * clamp(m.crouch); this.pose(m.x + c * .27 + s * .1, y, m.z - s * .27 + c * .1, m.yaw, false); return this.end; }
    this.hide(); return m.coupling || new V3(m.x, 1, m.z);
  }
  pose(x, y, z, yaw, flat) { const n = this.nozzle; n.visible = this.G.me.root.visible || flat; n.position.set(x, y, z); n.rotation.set(flat ? 0 : .3, yaw, flat ? Math.PI / 2 : 0, 'YXZ'); n.updateMatrixWorld(true); this.end = n.localToWorld(new V3(...STUB)); this.end.y = Math.max(.045, this.end.y); }
  hide() { if (this.tip) this.tip.visible = false; }
  lay() {
    const G = this.G, m = G.me, s = Math.sin(m.yaw), c = Math.cos(m.yaw), p = { x: m.x + s * .3 - c * .42, z: m.z + c * .3 + s * .42 }; G.town.pushOut(p, .2); this.laid = { x: p.x, z: p.z, yaw: m.yaw, t: G.time, left: false, tool: G.tool || 5 }; if (!G.tool) G.tool = 5; G.sound.boom(.06);
    if (G.time - this.told > 45) { this.told = G.time; G.hint('Your hose is on the ground, inside the yellow ring. Walk over it to pick it up again.', 7); }
  }
  take() { const G = this.G; this.laid = null; if (G.time - this.told < 7 || G.time - (this.farT ?? -9) < 6) G.hint('You have your hose again.', 1.6); if (G.tool === 4) G.before = 0; else if (G.tool) { G.tool = 0; G.tagT = G.time; } G.sound.tone(520, .05, 0, .06, 'triangle'); G.sound.boom(.05); }
  // Away from a fire nobody has pulled a hose. Picking it takes one off the engine, if the engine is close, and another tool puts it back.
  pull() { const G = this.G, m = G.me, e = G.eng, q = e.inside(m.x, m.z, 6); if (!q) { G.hint('Your hose is on the engine. Get closer to pull it off.', 4); return false; } const l = e.local(1.9, 0, .26), r = e.local(-1.9, 0, .26); G.side = Math.hypot(l.x - m.x, l.z - m.z) < Math.hypot(r.x - m.x, r.z - m.z) ? 1 : -1; G.hose.start(e.local(G.side * 1.3, 1.35, .26)); this.spare = true; return true; }
  far() { const G = this.G; if (G.time - (this.farT ?? -9) < 2) return; this.farT = G.time; G.hint('Your hose is on the ground where you left it. Walk back to the yellow ring to pick it up.', 6); }
  // Picking the hose from the wheel: true when it really is within reach.
  reach() { const L = this.laid, m = this.G.me; if (!L) return true; if (Math.hypot(L.x - m.x, L.z - m.z) < 2.6) { this.take(); return false; } this.far(); return false; }
  marks() { const L = this.laid; return L && this.G.state === 'foot' ? [{ x: L.x, z: L.z, y: .85, t: 'Your hose', c: HOSE, ring: .75 }] : []; }
  // Every marker that points at a place on the ground gets a ring there. The place to lay a person down also gets a tarp.
  ground(list) {
    const G = this.G, L = list.filter(q => q.ring); this.rings.forEach((r, i) => { const q = L[i]; r.visible = !!q; if (!q) return; r.position.set(q.x, .05, q.z); r.scale.setScalar(q.ring * (1 + .05 * Math.sin(G.time * 4))); for (const [k, o] of [[0, .85], [1, .2]]) { r.children[k].material.color.set(q.c); r.children[k].material.opacity = o * (.8 + .2 * Math.sin(G.time * 4)); } });
    const pad = G.state === 'foot' && G.inc?.pad?.(); if (pad && !this.tarp) this.tarp = tarp(G.scene); if (this.tarp) { this.tarp.visible = !!pad; if (pad) { this.tarp.position.set(pad.x, 0, pad.z); this.tarp.rotation.y = pad.yaw || 0; } }
  }
  get tied() { return !!this.G.hose.n.length && !this.laid; }
}
function ring(scene) {
  const g = new THREE.Group(), M = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -60 });
  for (const geo of [new THREE.RingGeometry(.88, 1, 56), new THREE.CircleGeometry(.88, 48)]) { geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, M()); m.renderOrder = 6; g.add(m); } g.visible = false; scene.add(g); return g;
}
// Green ground tarp with a white cross and a cone at each corner.
function tarp(scene) {
  const k = new Kit(); k.box('green', 1.7, .02, 2.5, 0, .025, 0, .008); k.box('white', .22, .012, .8, 0, .04, 0, .003); k.box('white', .8, .012, .22, 0, .04, 0, .003);
  for (const x of [-1.05, 1.05]) for (const z of [-1.45, 1.45]) { k.cyl('amber', .025, .12, .42, x, .23, z, 0, 0, 18); k.box('amber', .3, .03, .3, x, .02, z, .01); k.cyl('white', .062, .084, .09, x, .26, z, 0, 0, 18); }
  const o = k.build({ ...mats(), green: new THREE.MeshStandardMaterial({ color: 0x1f7a45, roughness: .75 }) }); o.traverse(q => { if (q.isMesh) q.receiveShadow = true; }); scene.add(o); return o;
}
export const SAFE_COLOR = SAFE;

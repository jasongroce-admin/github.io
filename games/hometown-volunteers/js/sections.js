// The town in sections. Only what is near you, or big enough to notice, is handed to the graphics card.
// The rest stays out of the picture until you come closer, a little before it would show. Roads, traffic, collisions and
// the running call are not touched: pieces are left out only while a picture is drawn, so nothing in the game ever sees it.
import * as THREE from 'three';

const S = new THREE.Sphere(), V = new THREE.Vector3(), B = new THREE.Box3(), SMALL = 105, AHEAD = 60, STAY = /^(Training|Free roam)/;
export class Sections {
  constructor(G) { this.G = G; this.cut = []; this.t = 0; this.i = 0; this.info = new WeakMap(); this.shown = this.total = 0; }
  // How big a thing is and where its middle sits, worked out once. People move inside their group, and a patient is made
  // before being put in the room, so theirs is followed by a bone instead. New clothes come with new bones: when the one
  // followed is no longer in the picture, the size is worked out again.
  size(o) {
    let q = this.info.get(o); if (q && !(q.man && !q.man.parent)) return q; q = { x: 0, z: 0, r: 0, keep: false }; B.makeEmpty(); o.updateWorldMatrix(true, true);
    o.traverse(m => { if (m.isLight || m.isCamera || m.isPoints || m.isSprite || m.isInstancedMesh || m.frustumCulled === false && !m.isSkinnedMesh) q.keep = true; if (!m.isMesh || m.isSkinnedMesh) { if (m.isSkinnedMesh) q.man ||= m.skeleton?.bones[0] || m; return; } const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); S.copy(g.boundingSphere).applyMatrix4(m.matrixWorld); if (Number.isFinite(S.radius) && S.radius > 0) B.union(new THREE.Box3().setFromCenterAndSize(S.center, V.setScalar(S.radius * 2))); });
    if (B.isEmpty()) { if (q.man) q.r = 1.2; else q.keep = true; } else { B.getBoundingSphere(S); q.x = S.center.x - o.position.x; q.z = S.center.z - o.position.z; q.r = Math.max(q.man ? 1.2 : 0, S.radius); if (q.man) { const e = q.man.matrixWorld.elements; q.r += Math.hypot(S.center.x - e[12], S.center.z - e[14]); } } this.info.set(o, q); return q;
  }
  // A few times a second: which things are too far to matter. vx, vz: where you are heading, so the road ahead comes in early.
  pick(dt, cam, vx, vz) {
    this.t -= dt; const L = this.G.scene.children; if (this.t > 0) return; this.t = .2; this.cut.length = 0; this.total = L.length; const x = cam.x + vx, z = cam.z + vz, near = this.G.state === 'foot' ? 48 : SMALL; let fresh = 0;
    for (const o of L) { if (!o.visible || o === this.G.me?.root) continue; if (!this.info.has(o) && ++fresh > 700) continue; const q = this.size(o); if (q.keep) continue; q.man?.updateWorldMatrix(true, false); const e = q.man?.matrixWorld.elements, X = e ? e[12] : o.position.x + q.x, Z = e ? e[14] : o.position.z + q.z, d = Math.min(Math.hypot(X - cam.x, Z - cam.z), Math.hypot(X - x, Z - z)); if (d - q.r > Math.max(AHEAD, q.r * near)) this.cut.push(o); }
  }
  // On a fire or medical call, the scene is where you work: walking or driving off gets a friendly word and stops at the edge.
  // Not for police work, where a stop can turn into a chase, nor for calls that send you somewhere else.
  hold(dt) {
    const G = this.G, C = G.call; this.word = (this.word || 0) - dt; if (!C || C.roam || C.over || G.room || G.aside || G.role === 'police' || STAY.test(C.def?.kind || '')) { this.at = null; return; }
    if (this.of !== C) { this.of = C; this.at = null; } if (G.state === 'foot' && !this.at && C.i) { const b = G.inc?.B?.c; this.at = b && Math.hypot(b[0] - G.eng.x, b[1] - G.eng.z) < 90 ? { x: b[0], z: b[1] } : { x: G.eng.x, z: G.eng.z }; } const a = this.at; if (!a || C.s?.dest && G.state === 'drive') return;
    const R = C.id === 'grass' || C.id === 'barn' ? 210 : 105, o = G.state === 'drive' ? G.eng : G.state === 'foot' ? G.me : null; if (!o) return; const dx = o.x - a.x, dz = o.z - a.z, d = Math.hypot(dx, dz); if (d <= R) return;
    o.x -= dx / d * (d - R); o.z -= dz / d * (d - R); if (o.v) o.v *= Math.max(0, 1 - dt * 6); if (this.word < 0) { this.word = 9; G.sayNow(G.role === 'fire' ? 'Fire Chief' : 'Your partner', 'Stay on scene. We need you right here.'); }
  }
  // Left out only for the length of one picture.
  hide() { const C = this.cut; let n = 0; for (const o of C) if (o.visible) { o.visible = false; C[n++] = o; } C.length = n; }
  show() { for (const o of this.cut) o.visible = true; }
}

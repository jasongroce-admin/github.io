// Ear muffs and safety glasses for the pistol range: one pair that is either on the cabinet or on the officer, never both.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { H } from './human.js';
import { hang, once, put } from './wardrobe.js';

const V3 = THREE.Vector3, Q = Math.PI / 2, mat = o => new THREE.MeshStandardMaterial(o), cyl = (a, b, l, n = 28) => new THREE.CylinderGeometry(a, b, l, n), box = (a, b, c, r = .002) => new RoundedBoxGeometry(a, b, c, 3, r);
const red = () => once('rwred', () => mat({ color: 0xb3201c, roughness: .38 })), blk = () => once('rwblk', () => mat({ color: 0x17181a, roughness: .75 })), steel = () => once('rwstl', () => mat({ color: 0xaab0b6, metalness: .85, roughness: .3 }));
const lens = () => once('rwlens', () => mat({ color: 0xe6d27a, transparent: true, opacity: .42, roughness: .06, metalness: .1, side: THREE.DoubleSide, depthWrite: false }));

// Cups at x = -w and w, headband over the top at height h. The middle of the cups is the zero point.
// Over a cap the band stands wider and squarer.
function muffs(w, h, cap = 0) {
  const o = new THREE.Group(), r = w + .019;
  for (const s of [-1, 1]) {
    const c = new THREE.Group(); c.position.x = s * w; o.add(c); const cup = (inner, outer, l, m, x) => put(c, cyl(s > 0 ? outer : inner, s > 0 ? inner : outer, l), m, s * x, 0, 0, 0, 0, -Q).scale.set(1.12, 1, .86); // taller than wide
    cup(.036, .036, .014, blk(), .003); cup(.037, .030, .020, red(), .020);
    put(c, box(.004, .034, .012), steel(), s * .019, .040, 0);
  }
  const g = new THREE.TorusGeometry(1, .05, 10, 44, Math.PI).scale(r, h - .040, .2); if (cap) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / (h - .040), d = Math.hypot(x, y), q = 1 + .16 * (2 * x * y / d / d) ** 2; p.setXY(i, p.getX(i) * q, p.getY(i) * q); } g.computeVertexNormals(); }
  put(o, g, blk(), 0, .040, 0); return o;
}
// Wraparound glasses. The bridge is the zero point, the temples run back along -z.
function glasses(w, back) {
  const o = new THREE.Group(), R = .066, a = 1.02, half = R * Math.sin(a), k = (w - .004) / half; // one curved lens
  const L = put(o, new THREE.CylinderGeometry(R, R * .97, .036, 36, 1, true, -a, a * 2), lens(), 0, -.004, -R * .62); L.scale.set(k, 1, .62); L.castShadow = false;
  const brow = put(o, new THREE.TorusGeometry(R, .0024, 8, 40, a * 2), blk(), 0, .014, -R * .62); brow.geometry.rotateZ(Q - a).rotateX(Q); brow.scale.set(k, 1, .62);
  const z0 = -R * .62 * (1 - Math.cos(a)); for (const s of [-1, 1]) { const l = back + z0; put(o, box(.003, .008, l, .0012), blk(), s * (w - .002), .011, z0 - l / 2); } return o;
}
// Where this head's ears, crown and brow are, measured on the body itself, so it fits any face from the locker room.
function measure(P) {
  const S = P.S, h = S.J[H.id.head], k = S.tall, cy = h.y + .045 * k, cz = h.z + .045 * k; let ear = 0, top = 0, side = 0, front = 0, ey = 0, ez = 0, n = 0; const p = S.P;
  for (let i = 0; i < p.length; i += 3) { const x = Math.abs(p[i]), y = p[i + 1], z = p[i + 2]; if (y < cy - .06 * k || x > .12) continue; top = Math.max(top, y); if (y < cy + .045 * k && z < cz + .03) ear = Math.max(ear, x); if (Math.abs(y - cy) < .02 && z > cz + .02 && z < cz + .045) side = Math.max(side, x); if (Math.abs(y - cy) < .02 && x < .035) front = Math.max(front, z); }
  for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i]) > ear - .008 && p[i + 1] > cy - .06 * k && Math.abs(p[i]) < .12) { ey += p[i + 1]; ez += p[i + 2]; n++; }
  return { ear, top, side, front, ey: ey / n, ez: ez / n, cy, cz };
}

export class RangeWear {
  // P: who wears it. With a spot, the pair waits there until it is worn. Without one, it is simply worn (the chief).
  constructor(G, P, x, y, z, yaw) {
    this.P = P; G.built.push({ dispose: () => this.off() }); if (x === undefined) { this.on(); return; } const t = this.table = new THREE.Group(); t.position.set(x, y, z); t.rotation.y = yaw; const m = muffs(.076, .125); m.rotation.x = -Q; m.position.set(-.22, .037, .05); t.add(m); const g = glasses(.066, .1); g.position.set(.16, .023, .1); t.add(g); G.prop(t);
  }
  on() {
    if (this.worn) return; const P = this.P, q = measure(P), T = P.part, hat = T.hat ? .043 : T.hair || T.hair2 ? .014 : .005, g = this.worn = [hang(P, 'head', new V3(0, q.ey, q.ez)), hang(P, 'head', new V3(0, q.cy - .012, q.front + .003))];
    g[0].add(muffs(q.ear - .017, q.top - q.ey + hat - .004, !!T.hat)); g[1].add(glasses(q.side + .003, q.front - q.ez)); T.rangeEars = g[0]; T.rangeEyes = g[1]; if (this.table) this.table.visible = false; for (const q of g) q.visible = !P.fp;
  }
  off() { if (!this.worn) return; for (const g of this.worn) { g.removeFromParent(); g.traverse(m => m.geometry?.dispose()); } delete this.P.part.rangeEars; delete this.P.part.rangeEyes; this.worn = null; if (this.table) this.table.visible = true; }
}

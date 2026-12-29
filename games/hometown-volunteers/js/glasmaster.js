// The Glas-Master windshield saw, drawn from Jason's photo of the real one.
// Points are pixels in that photo. The blade points along +z, the black grip along +y.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from './util.js';
import { once } from './wardrobe.js';

const S = .00052, Z = x => (x - 900) * S, Y = y => (675 - y) * S, Q = Math.PI / 2;
const slab = (P, w, b = .003) => { const s = new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(Z(x), Y(y)))), g = new THREE.ExtrudeGeometry(s, { depth: w - b * 2, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2 }); g.translate(0, 0, -(w - b * 2) / 2); g.rotateY(-Q); return toCreasedNormals(g, .6); };
const rod = (x0, y0, x1, y1, r0, r1, n = 24) => { const a = new THREE.Vector3(0, Y(y0), Z(x0)), b = new THREE.Vector3(0, Y(y1), Z(x1)), d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...a.add(b).multiplyScalar(.5).toArray()); return g; };
const std = (k, o) => once('gm' + k, () => new THREE.MeshStandardMaterial(typeof o === 'function' ? o() : o));

const MATS = () => ({
  yellow: std('yellow', { color: 0xf2b200, roughness: .34 }), black: std('black', { color: 0x141516, roughness: .8 }), red: std('red', { color: 0xb8200f, roughness: .55 }), bolt: std('bolt', { color: 0x23262a, metalness: .7, roughness: .35 }),
  punch: std('punch', { color: 0xc9ccce, metalness: .9, roughness: .32 }),
  steel: std('steel', () => ({ metalness: .8, roughness: .36, map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b9bdc0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { g.strokeStyle = `rgba(${Math.random() < .6 ? '255,255,255' : '70,74,78'},${.12 + Math.random() * .3})`; g.lineWidth = .6 + Math.random(); const x = Math.random() * w, y = Math.random() * h, a = -.9 + Math.random() * .7, l = 14 + Math.random() * 46; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }) })),
  label: std('label', () => ({ roughness: .36, map: canvasTex(1024, 180, (g, w, h) => {
    g.fillStyle = '#f2b200'; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#15130c'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineWidth = 7; for (const y of [40, 138]) { g.beginPath(); g.moveTo(10, y); g.lineTo(500, y); g.stroke(); } g.beginPath(); g.arc(250, 89, 72, 0, 7); g.fill(); g.fillStyle = '#f2b200'; g.beginPath(); g.arc(250, 89, 58, 0, 7); g.fill();
    g.lineWidth = 11; g.beginPath(); g.moveTo(222, 118); g.lineTo(276, 64); g.moveTo(258, 50); g.lineTo(292, 80); g.moveTo(232, 82); g.lineTo(256, 96); g.stroke(); g.fillStyle = '#15130c'; g.font = 'italic 900 50px Arial'; g.fillText('GLAS', 100, 91, 150); g.fillText('MASTER', 404, 91, 164);
    g.font = '800 27px Arial'; g.fillText('CAUTION', 665, 30); g.font = '600 25px Arial'; ['Wear Eye and', 'Hand Protection', 'When in Use'].forEach((t, i) => g.fillText(t, 665, 68 + i * 34)); g.save(); g.translate(890, 88); g.rotate(-.75); g.font = '700 23px Arial'; g.fillText('ALLEN', 0, -18); g.fillText('WRENCH', 0, 8); g.lineWidth = 5; g.beginPath(); g.moveTo(-40, 34); g.lineTo(42, 34); g.lineTo(28, 24); g.moveTo(42, 34); g.lineTo(28, 44); g.stroke(); g.restore(); }, { repeat: false }) })),
  flag: std('flag', () => ({ roughness: .45, map: canvasTex(256, 280, (g, w, h) => { g.fillStyle = '#eceae6'; g.fillRect(0, 0, w, h); g.fillStyle = '#27408b'; g.font = '700 42px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MADE IN', w / 2, 28, 220); g.fillText('U. S. A.', w / 2, 252, 200); for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#fff' : '#b5202c'; g.fillRect(14, 54 + i * 13, 228, 13); } g.fillStyle = '#27408b'; g.fillRect(14, 54, 104, 91); g.fillStyle = '#fff'; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) g.fillRect(21 + c * 14, 60 + r * 14, 5, 5); }, { repeat: false }) }))
});

// Every piece as [material, geometry].
function pieces() {
  const L = [], add = (m, g) => L.push([m, g]);
  // the head: a notch at the top for folding glass back, finger grooves, and the pick at the bottom
  const grip = []; for (let i = 0; i <= 20; i++) { const t = i / 20; grip.push([640 - t * 16 + Math.sin(t * Math.PI * 7) * 5, 742 + t * 152]); }
  add('yellow', slab([[598, 418], [630, 419], [630, 437], [647, 437], [647, 421], [683, 422], [667, 640], [655, 725], ...grip, [614, 930], [630, 1012], [549, 934], [560, 800], [577, 680]], .026, .004));
  add('red', slab([[555, 884], [603, 893], [612, 935], [622, 990], [552, 930]], .0266, .001));
  // the arm, flared where it is welded to the head
  add('yellow', slab([[655, 598], [676, 616], [712, 632], [760, 638], [1356, 635], [1360, 717], [742, 717], [700, 726], [664, 738], [640, 760]], .025, .004));
  // blade: rounded nose, set teeth along the bottom
  const a = [1296, 727], b = [1733, 902], T = [], n = 34; for (let i = n; i >= 0; i--) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; T.push([x, y]); if (i) T.push([x - 10, y - 12]); }
  add('steel', slab([[1366, 640], [1420, 654], [1560, 702], [1685, 757], [1716, 786], [1738, 822], [1746, 862], ...T, [1300, 690]], .0022, 0));
  // front guard, blade bolt, foam grip on its stub, and the spring-loaded glass punch that stores in the grip
  add('yellow', slab([[1330, 640], [1348, 610], [1380, 556], [1392, 424], [1409, 424], [1399, 564], [1372, 628], [1364, 650]], .022, .003)); for (const s of [-1, 1]) for (const [m, r, h, o] of [['yellow', .0125, .004, .0135], ['bolt', .0065, .004, .0165]]) { const g = new THREE.CylinderGeometry(r, r, h, 22); g.rotateZ(Q); g.translate(s * o, Y(667), Z(1326)); add(m, g); }
  add('yellow', rod(1141, 645, 1144, 612, .018, .015)); add('black', rod(1144, 622, 1176, 384, .0168, .0192, 28)); { const g = new THREE.SphereGeometry(.0192, 28, 10, 0, 6.2832, 0, Q); g.scale(1, .75, 1); g.rotateX(.13); g.translate(0, Y(384), Z(1176)); add('black', g); }
  add('punch', rod(1183, 368, 1186, 340, .0098, .0098)); add('punch', rod(1186, 338, 1192, 286, .0106, .0106)); for (let i = 0; i < 7; i++) { const g = new THREE.TorusGeometry(.0106, .0006, 6, 26); g.rotateX(Q + .1); g.translate(0, Y(334 - i * 5), Z(1187 + i * .6)); add('punch', g); }
  // stickers, readable from both sides
  for (const s of [-1, 1]) { const f = (m, w, h, x, y, off) => { const g = new THREE.PlaneGeometry(w * S, h * S); g.rotateY(-Q * s); g.translate(-s * off, Y(y), Z(x)); add(m, g); }; f('label', 345, 61, 925, 676, .01275); f('flag', 66, 72, 611, 668, .01325); }
  return L;
}
export const saw = (k, u, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const M = MATS(); for (const [m, g] of pieces()) k.put(u('gm' + m, M[m]), g, x, y, z, rx, ry, rz); };
export function sawGroup(o = new THREE.Group()) { const M = MATS(); for (const [m, g] of pieces()) { const q = new THREE.Mesh(g, M[m]); q.castShadow = q.receiveShadow = m !== 'label'; o.add(q); } return o; }

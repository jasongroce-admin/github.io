// Rakes, brooms and snow shovels that are really used: the tool follows the path it had when the move was made, and both hands
// stay closed on the same places of its handle. Between strokes it stands upright in the right hand.
// Moves: made with Ajian Motion 6.5 (MIT), github.com/Ajian-Motion/ajian-motion, and fitted to these bodies.
import * as THREE from 'three';
import { H } from './human.js';
import { clamp } from './util.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, UP = new V3(0, 1, 0), HALF = Math.PI / 2;
let M; const mats = () => M ||= { wood: new THREE.MeshStandardMaterial({ color: 0xb98b52, roughness: .6 }), green: new THREE.MeshStandardMaterial({ color: 0x2f6b3a, roughness: .5 }), straw: new THREE.MeshStandardMaterial({ color: 0xc9a64e, roughness: .95 }), thread: new THREE.MeshStandardMaterial({ color: 0x8a2b20, roughness: .8 }), red: new THREE.MeshStandardMaterial({ color: 0xa3231c, roughness: .45, side: THREE.DoubleSide }), steel: new THREE.MeshStandardMaterial({ color: 0x8a9196, metalness: .7, roughness: .4 }), black: new THREE.MeshStandardMaterial({ color: 0x24272a, roughness: .6 }), snow: new THREE.MeshStandardMaterial({ color: 0xf3f7fb, roughness: .9 }) };
// Every tool runs up its own y from the working end at 0. foot: how far the working end reaches below that.
const TOOL = { rake: { foot: .05, hold: 1.13 }, sweep: { foot: .115, hold: 1.1 }, shovel: { foot: .235, hold: .95 } };
/** One of the long tools, or null when this is not one of them or its move is not loaded. */
export function longTool(kind) {
  if (!TOOL[kind] || !H.clips[kind]?.gear) return null; const m = mats(), g = new THREE.Group(), put = (q, t, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(q, t); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; }, cyl = (a, b, l, n = 12) => new THREE.CylinderGeometry(a, b, l, n);
  if (kind === 'rake') { // a leaf rake: springy tines that fan out and bend down at the tips
    put(cyl(.0125, .014, .94, 12), m.wood, 0, .67); put(cyl(.019, .016, .10), m.green, 0, .27); const P = [], I = [], n = 17; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 1.25, s = Math.sin(a), c = Math.cos(a), w = .0042, L = [[.0, .002], [.20, .001], [.30, -.004], [.322, -.022], [.326, -.046]]; L.forEach(([d, z], j) => { const b = P.length / 3; for (const e of [-1, 1]) P.push(s * d + c * w * e, .262 - c * d, z); if (j) I.push(b - 2, b - 1, b, b - 1, b + 1, b); }); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); const t = m.tine ||= Object.assign(m.green.clone(), { side: THREE.DoubleSide }); put(q, t); put(new THREE.TorusGeometry(.17, .0045, 6, 24, 1.25), m.green, 0, .262, 0, 0, 0, -HALF - .625);
  }
  if (kind === 'sweep') { // a corn broom: stitched, flat and a little worn
    put(cyl(.0125, .0135, 1.16, 12), m.wood, 0, .62); put(cyl(.021, .034, .09, 16), m.straw, 0, .045).scale.z = .62; const q = new THREE.CylinderGeometry(.034, .1, .165, 26, 3); { const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, p.getZ(i) * (y < -.05 ? .36 : .5)); if (y < -.08) p.setY(i, y + Math.sin(p.getX(i) * 90) * .004); } q.computeVertexNormals(); } put(q, m.straw, 0, -.035); for (const [y, r] of [[.012, .046], [-.018, .060]]) put(new THREE.TorusGeometry(r, .0026, 6, 26), m.thread, 0, y, 0, HALF).scale.y = .5;
  }
  if (kind === 'shovel') { // a snow shovel: curved blade, steel edge, D grip
    put(cyl(.014, .015, .95, 12), m.wood, 0, .475); const nx = 10, ny = 8, P = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, v = j / ny; P.push(u * (.185 + v * .012), .03 - v * .262, .008 + Math.sin(v * 1.5) * .012 + v * v * .026 + Math.abs(u) ** 3 * .036 * (1 - v * .55)); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1; I.push(a, c, b, b, c, c + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); put(q, m.red); put(new THREE.BoxGeometry(.39, .018, .005), m.steel, 0, -.232, .047); put(cyl(.019, .019, .12), m.black, 0, .05, .002);
    for (const s of [-1, 1]) put(cyl(.0085, .0085, .125, 8), m.black, s * .030, .995, 0, 0, 0, -s * .5); put(cyl(.0125, .0125, .135, 12), m.black, 0, 1.053, 0, 0, 0, HALF); put(cyl(.018, .018, .05), m.black, 0, .935);
    const pile = g.pile = put(new THREE.SphereGeometry(.125, 18, 12), m.snow, 0, -.10, .075); { const p = pile.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (Math.sin(p.getX(i) * 31 + p.getY(i) * 47) + Math.sin(p.getZ(i) * 43 - p.getY(i) * 29)) * .09; p.setXYZ(i, p.getX(i) * k * 1.15, p.getY(i) * k * .85, p.getZ(i) * k * .55); } pile.geometry.computeVertexNormals(); } pile.visible = false;
  }
  g.visible = false; g.kind = kind; return g;
}
// Where the tool is in this moment of its move, seen from the body.
const pA = new V3(), pB = new V3(), qA = new Q4(), qB = new Q4();
function path(c, t, p, q) { const n = c.n, f = ((t * c.fps % n) + n) % n, i = Math.floor(f) % n, j = (i + 1) % n, u = f - Math.floor(f), G = c.gear, a = i * 7, b = j * 7; p.set(G[a], G[a + 1], G[a + 2]).lerp(pB.set(G[b], G[b + 1], G[b + 2]), u).divideScalar(8000); q.set(G[a + 3], G[a + 4], G[a + 5], G[a + 6]).normalize().slerp(qB.set(G[b + 3], G[b + 4], G[b + 5], G[b + 6]).normalize(), u); }
// When a shovel full of snow is picked up, lifted and thrown, in seconds.
const LOADS = [[1.5, 3.56], [5.5, 7.66]];
const pos = new V3(), rot = new Q4(), yq = new Q4(), up = new Q4(), ax = new V3(), pal = new V3(), at = new V3(), at2 = new V3();
/** Both hands and the tool, once the body is posed. */
export function wield(o, g, p, fw, rt) {
  const k = o.kind, c = H.clips[k], T = p.S.tall || 1, w = clamp(p.mix[k] || 0), R = TOOL[k]; path(c, p.t, pA, qA);
  yq.setFromAxisAngle(UP, p.hipYaw ?? p.yaw); pA.multiplyScalar(T).applyQuaternion(yq); qA.premultiply(yq); pA.x += p.x; pA.z += p.z;
  if (w < .999) { // resting: upright beside the right foot, working end on the ground
    pos.set(p.x, R.foot * T, p.z).addScaledVector(rt, .34 * T).addScaledVector(fw, .17 * T); rot.setFromUnitVectors(UP, ax.copy(UP).addScaledVector(rt, -.05).addScaledVector(fw, -.03).normalize()).multiply(up.setFromAxisAngle(UP, p.yaw + (k === 'shovel' ? Math.PI : 0))); const e = w * w * (3 - 2 * w); pA.lerp(pos, 1 - e); qA.slerp(rot, 1 - e); }
  o.position.copy(pA); o.quaternion.copy(qA); o.scale.setScalar(T); ax.copy(UP).applyQuaternion(qA); const go = w * w * (3 - 2 * w), hand = (s, d, f) => { const e = s === 'L' ? 1 : -1; if (f < .02) return; g.grips[s] = 'bar'; at.copy(pA).addScaledVector(ax, d); // at rest the palm comes at the handle from its own side, at work the way the move has it
    const W = g.w('hand' + s), B = g.rest[s], along = at2.copy(B.across).applyQuaternion(W).dot(ax) > 0 && go > .5 ? -1 : 1; pal.copy(rt).multiplyScalar(e).addScaledVector(fw, .55).normalize().lerp(at2.copy(B.palm).applyQuaternion(W), go); pal.addScaledVector(ax, -pal.dot(ax)).normalize(); g.grab(s, at, at2.copy(ax).multiplyScalar(along).clone(), pal, f); };
 
  hand('R', R.hold * T * (1 - go) + c.x.gr * T * go, 1); hand('L', c.x.gl * T, clamp(go * 2 - 1)); if (k === 'shovel' && o.pile) snow(o, p, c, go);
}
function snow(o, p, c, w) {
  const t = ((p.t % c.T) + c.T) % c.T, q = o.pile, L = LOADS.find(([a, b]) => t > a && t < b + .7); if (!L || w < .9) { q.visible = false; if (q.parent !== o) o.add(q); return; } const [a, b] = L; q.visible = true;
  if (t < b) { if (q.parent !== o) o.add(q); q.position.set(0, -.10, .065); q.scale.setScalar(clamp((t - a) / .7) * .95 + .05); q.rotation.set(0, 0, 0); q.updateWorldMatrix(true, false); q.was = (q.now || new V3()).clone(); q.now = q.getWorldPosition(q.now || new V3()); q.tt = p.t; q.fly = null; return; }
  // it leaves the blade with the speed the blade had
  const s = t - b; if (!q.fly) { const r = o.parent, y = p.yaw; q.fly = { x: q.now ? q.now.clone().sub(new V3(r.position.x, r.position.y, r.position.z)) : pA.clone(), v: new V3(Math.cos(y) * 1.5 + Math.sin(y) * .9, 1.5, -Math.sin(y) * 1.5 + Math.cos(y) * .9) }; r.add(q); }
  const F = q.fly; q.position.copy(F.x).addScaledVector(F.v, s); q.position.y += -4.9 * s * s; if (q.position.y < .03) q.visible = false; q.rotation.set(s * 3, 0, s * 2); q.scale.setScalar(.95 - s * .25);
}

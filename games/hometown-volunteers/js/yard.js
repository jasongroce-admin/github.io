// The fire department's training yard beside Copenhaver Courts: shipping containers stacked into something like a house,
// a junk car to cut up, and whatever else a small department could get for free.
import * as THREE from 'three';
import { Kit, mats, buildCar } from './models.js';
import { canvasTex, rng } from './util.js';
import { sign } from './rooms.js';

const Q = Math.PI / 2, mat = o => new THREE.MeshStandardMaterial(o);
export const YARD = { x: -412.5, z: 257, a: .2547 };
const ca = Math.cos(YARD.a), sa = Math.sin(YARD.a);
// Yard plan (x along the court, z away from the state road) to town coordinates, and back.
export const at = (x, z) => [YARD.x + x * ca + z * sa, YARD.z - x * sa + z * ca];
export const inYard = (x, z, pad = 0) => { const a = x - YARD.x, b = z - YARD.z; return Math.abs(a * ca - b * sa) < 14.6 + pad && Math.abs(a * sa + b * ca) < 11 + pad; };
export const CAR_AT = [-6.2, 4.4, .55], DOOR_AT = [-1.6, -2.55];

// ---------- containers ----------
const rusty = (c, seed, id) => mat({ roughness: .72, metalness: .25, side: THREE.DoubleSide, map: canvasTex(1024, 512, (g, w, h) => {
  const r = rng(seed); g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { g.fillStyle = r() < .5 ? 'rgba(0,0,0,.04)' : 'rgba(255,255,255,.04)'; g.fillRect(r() * w, r() * h, 2, 2); }
  g.fillStyle = 'rgba(240,238,230,.75)'; g.font = '800 58px "Arial Narrow",Arial'; g.fillText(id, w * .70, 92); g.font = '700 22px "Arial Narrow",Arial'; g.fillText('22G1', w * .70, 122); g.fillText('MAX GROSS 30,480 KG', w * .70, 150);
  for (let i = 0; i < 46; i++) { const x = r() * w, y = r() < .5 ? 0 : r() * h, l = 40 + r() * 240, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(${92 + r() * 40},${44 + r() * 20},18,${.35 + r() * .4})`); q.addColorStop(1, 'rgba(90,45,18,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + r() * 10, l); }
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() < .6 ? h - r() * 70 : r() * h; for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(${80 + r() * 50},${38 + r() * 24},16,.35)`; g.beginPath(); g.arc(x + (r() - .5) * 34, y + (r() - .5) * 22, 2 + r() * 9, 0, 7); g.fill(); } }
}, { repeat: true }) });
// Pressed steel sheet from x0 to x1 and y0 to y1, ribs standing 36 mm proud. The ribs line up from piece to piece.
function ribs(x0, x1, y0, y1, L) {
  const P = [], U = [], I = [], p = .278, prof = [[0, 0], [.072, 0], [.14, .036], [.211, .036]], X = [x0]; for (let i = Math.floor(x0 / p); i * p < x1; i++) for (const [a] of prof) { const x = i * p + a; if (x > x0 + 1e-4 && x < x1 - 1e-4) X.push(x); } X.push(x1);
  const depth = x => { const t = ((x % p) + p) % p; return t < .072 ? 0 : t < .14 ? (t - .072) / .068 * .036 : t < .211 ? .036 : (p - t) / .067 * .036; };
  for (let i = 1; i < X.length; i++) { const a = X[i - 1], b = X[i], n = P.length / 3; for (const [x, y] of [[a, y0], [b, y0], [b, y1], [a, y1]]) { P.push(x, y, depth(x === b ? b - 1e-5 : a + 1e-5)); U.push(x / L + .5, y / 2.6); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// holes: { side: 1 front or -1 back, x0, x1, y0, y1 } in the container's own meters
export function container(k, m, L, x, y, z, turn = 0, tilt = 0, holes = []) {
  const W = 2.438, H = 2.59, T = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, tilt)), new THREE.Vector3(1, 1, 1)), put = (n, g, X = 0, Y = 0, Z = 0, ry = 0, rx = 0) => { g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')).setPosition(X, Y, Z)); g.applyMatrix4(T); (k.g[n] ||= []).push(g); }, bar = (w, h, d, X, Y, Z) => { const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .06 + .2, u.getY(i) * .06 + .3); put(m, g, X, Y, Z); };
  for (const s of [-1, 1]) { for (const e of [-1, 1]) { bar(.16, H, .14, e * (L / 2 - .08), H / 2, s * (W / 2 - .07)); for (const q of [.06, H - .06]) put('dark', new THREE.BoxGeometry(.18, .12, .165), e * (L / 2 - .088), q, s * (W / 2 - .08)); } bar(L, .12, .07, 0, H - .06, s * (W / 2 - .035)); bar(L, .16, .07, 0, .1, s * (W / 2 - .035));
    const hs = holes.filter(h => h.side === s).sort((a, b) => a.x0 - b.x0), a = -L / 2 + .15, b = L / 2 - .15, y0 = .17, y1 = H - .11, side = (p, q, r, t) => q - p > .01 && t - r > .01 && put(m, ribs(s > 0 ? p : -q, s > 0 ? q : -p, r, t, L), 0, 0, s * (W / 2 - .062), s > 0 ? 0 : Math.PI); let p = a; for (const h of hs) { side(p, h.x0, y0, y1); side(h.x0, h.x1, y0, h.y0); side(h.x0, h.x1, h.y1, y1); p = h.x1; } side(p, b, y0, y1); }
  put(m, ribs(-L / 2 + .02, L / 2 - .02, -W / 2 + .03, W / 2 - .03, L), 0, H - .05, 0, 0, -Q); put('ply', new THREE.BoxGeometry(L - .1, .03, W - .1), 0, .16, 0);
  put(m, ribs(-W / 2 + .1, W / 2 - .1, .17, H - .11, L), -L / 2 + .06, 0, 0, -Q); for (const s of [-1, 1]) { bar(.05, H - .3, W / 2 - .1, L / 2 - .04, H / 2 + .02, s * (W / 4 - .03)); for (const q of [.3, .85]) { const g = new THREE.CylinderGeometry(.017, .017, H - .2, 10); put('alu', g, L / 2 + .02, H / 2, s * q * (W / 2 - .1)); put('alu', new THREE.BoxGeometry(.03, .03, .3), L / 2 + .035, 1.1, s * (q * (W / 2 - .1) - .12)); } }
}
const spray = (t, c = '#e8e4da', f = 110, w = 1024, h = 256) => mat({ transparent: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, map: canvasTex(w, h, g => { g.clearRect(0, 0, w, h); g.fillStyle = c; g.strokeStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${f}px "Comic Sans MS","Marker Felt","Arial Narrow",Arial`; g.shadowColor = c; g.shadowBlur = 9; const L = t.split('|'); L.forEach((q, i) => { g.save(); g.translate(w / 2 + (i % 2 ? 12 : -8), h / 2 + (i - (L.length - 1) / 2) * f * 1.02); g.rotate((i % 2 ? .015 : -.022)); g.fillText(q, 0, 0, w - 40); g.restore(); }); g.shadowBlur = 0; g.globalAlpha = .7; for (let i = 0; i < 9; i++) g.fillRect(w * (.12 + i * .095), h * .62, 4, 18 + (i * 37) % 60); }, { repeat: false }) });

const wheel = (k, x, y, z, rx = Q, ry = 0) => { k.put('rubber', new THREE.TorusGeometry(.225, .098, 12, 26), x, y, z, rx, ry); };
export function pallet(k, x, y, z, a = 0, tilt = 0) { const T = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, a, 0)), new THREE.Vector3(1, 1, 1)), b = (w, h, d, X, Y, Z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(X, Y, Z); g.applyMatrix4(T); (k.g.wood ||= []).push(g); }; for (let i = 0; i < 7; i++) b(.095, .018, 1.0, -.52 + i * .173, .131, 0); for (const z2 of [-.46, 0, .46]) { b(1.2, .09, .04, 0, .076, z2); } for (const X of [-.5, 0, .5]) b(.095, .018, 1.0, X, .02, 0); }
const drumAt = (k, m, x, y, z, rx = 0, rz = 0) => { k.cyl(m, .29, .29, .88, x, y + .44, z, rx, rz, 28); if (!rx && !rz) for (const q of [.02, .3, .6, .87]) k.cyl(m, .302, .302, .028, x, y + q, z, 0, 0, 28); };
const PLY = () => mat({ roughness: .9, map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b98f5c'; g.fillRect(0, 0, w, h); const r = rng(12); for (let i = 0; i < 900; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 3.2); g.fillStyle = ['rgba(120,82,40,.3)', 'rgba(222,184,124,.3)', 'rgba(150,106,58,.3)'][i % 3]; g.fillRect(0, 0, 8 + r() * 20, 3 + r() * 5); g.restore(); } }) });
let own; const set = () => own ||= { ...mats(), rust: rusty('#8d2f22', 3, 'KVFU 170 234 7'), blue: rusty('#2f5674', 8, 'HNRY 473 510 2'), sand: rusty('#a3772f', 15, 'INDU 765 018 9'), green: rusty('#4c6048', 23, 'FREE 000 001 0'), ply: PLY(), olive: mat({ color: 0x3f5a3c, roughness: .8 }), wood: mat({ color: 0xa98b63, roughness: .95 }), gray: mat({ color: 0x8b8f90, roughness: .9 }), hay: mat({ color: 0xc2a04e, roughness: 1 }), tarp: mat({ color: 0x2f62a8, roughness: .6, side: THREE.DoubleSide }), black: mats().black };

export function yard(T) {
  const S = T.scene, k = new Kit(), o = new THREE.Group(), circle = (x, z, r) => { const p = at(x, z); T.circles.push({ x: p[0], z: p[1], r }); }, rim = (x0, x1, z0, z1, r = .34) => { const n = Math.ceil((x1 - x0) / .55), m = Math.ceil((z1 - z0) / .55); for (let i = 0; i <= n; i++) for (const z of [z0 + r, z1 - r]) circle(x0 + r + (x1 - x0 - 2 * r) * i / n, z, r); for (let i = 1; i < m; i++) for (const x of [x0 + r, x1 - r]) circle(x, z0 + r + (z1 - z0 - 2 * r) * i / m, r); };
  // gravel, with a ragged edge
  { const tex = canvasTex(2048, 1536, (g, w, h) => { g.clearRect(0, 0, w, h); const r = rng(77), P = []; for (let i = 0; i < 220; i++) { const a = i / 220 * 6.283, q = .93 + .035 * Math.sin(a * 5) + .025 * Math.sin(a * 13 + 2) + r() * .03, f = v => Math.sign(v) * Math.abs(v) ** .5; P.push([w / 2 + f(Math.cos(a)) * q * w * .47, h / 2 + f(Math.sin(a)) * q * h * .47]); } for (const [n, c] of [[16, .25], [8, .5], [0, .95]]) { g.fillStyle = `rgba(136,128,114,${c})`; g.beginPath(); P.forEach(([x, y], i) => { const t = 1 + n * .0022, X = w / 2 + (x - w / 2) * t, Y = h / 2 + (y - h / 2) * t; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.fill(); } g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${r() < .5 ? '84,74,58' : '176,170,156'},.07)`; g.beginPath(); g.ellipse(r() * w, r() * h, 40 + r() * 170, 20 + r() * 70, r() * 3, 0, 7); g.fill(); } for (let i = 0; i < 90000; i++) { const v = 84 + r() * 120; g.fillStyle = `rgba(${v + 6},${v},${v - 10},.6)`; g.fillRect(r() * w, r() * h, 1 + r() * 2.4, 1 + r() * 2.2); } }, { repeat: false }); const g = new THREE.PlaneGeometry(33, 25, 1, 1).rotateX(-Q).rotateY(YARD.a).translate(YARD.x, .015, YARD.z), m = new THREE.Mesh(T.terrain.drape(g), mat({ map: tex, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -.4, polygonOffsetUnits: -8 })); m.receiveShadow = true; S.add(m); }
  // ground floor: two forty-foot boxes side by side, a doorway and windows torched out of the front one
  const front = [{ side: 1, x0: -5.15, x1: -4.15, y0: .17, y1: 2.1 }, { side: 1, x0: -2.7, x1: -1.5, y0: .95, y1: 1.95 }, { side: 1, x0: 1.6, x1: 2.8, y0: .95, y1: 1.95 }];
  container(k, 'rust', 12.19, 3, 0, -4.0, 0, 0, front); container(k, 'blue', 12.19, 3.12, 0, -6.46, Math.PI, 0, []); k.box('black', 11.9, 2.2, .04, 3, 1.25, -5.1, 0); rim(-3.1, 9.25, -7.75, -2.76);
  // upstairs: a twenty-footer hanging over one end, shimmed with whatever was lying around
  container(k, 'sand', 6.06, 6.9, 2.68, -5.0, 0, .012, [{ side: 1, x0: -1.9, x1: -.8, y0: .8, y1: 1.9 }, { side: 1, x0: .8, x1: 1.9, y0: .8, y1: 1.9 }]); for (const x of [4.3, 6.4, 8.6]) k.box('wood', .3, .1, 2.3, x, 2.64, -5, .01); k.box('black', 5.8, 2.2, .04, 6.9, 3.95, -5.4, 0);
  k.cyl('alu', .06, .06, 2.66, 9.7, 1.33, -4.0); k.cyl('alu', .06, .06, 2.66, 9.7, 1.33, -6.0); for (const z of [-4, -6]) { k.box('gray', .42, .2, .42, 9.7, .1, z, .01); circle(9.7, z, .24); }
  // the roof: two bent sheets and a plywood gable, because a house needs a roof
  for (const s of [-1, 1]) { const g = ribs(-3.3, 3.3, 0, 1.75, 6.6); g.applyMatrix4(new THREE.Matrix4().makeRotationX(s > 0 ? -.94 : .94 + Math.PI * 0)); if (s < 0) g.scale(1, 1, 1); k.put(s > 0 ? 'green' : 'blue', g, 6.9, 5.28, -5 + s * 1.42); }
  { const sh = new THREE.Shape([[-1.3, 0], [1.3, 0], [0, 1.0]].map(q => new THREE.Vector2(...q))), g = () => new THREE.ExtrudeGeometry(sh, { depth: .02, bevelEnabled: false }); k.put('ply', g(), 9.95, 5.29, -5, 0, Q); k.put('ply', g(), 3.86, 5.29, -5, 0, Q); }
  for (let i = 0; i < 3; i++) drumAt(k, ['red', 'black', 'gray'][i], 1.2 + i * .05, 2.6 + i * .88, -6.4 - i * .04);
  // door frame, shutters, a porch made of pallets and a mailbox nobody uses
  for (const x of [DOOR_AT[0] - .56, DOOR_AT[0] + .5]) k.box('white', .1, 2.02, .06, x, 1.15, -2.74, .008, 0, 0, .012); k.box('white', 1.3, .12, .07, DOOR_AT[0], 2.18, -2.73, .008, 0, 0, -.02); k.box('ply', .92, 1.92, .03, DOOR_AT[0] - 1.02, 1.13, -2.45, .004, 0, .55);
  for (const x of [.9, 5.2]) for (const s of [-1, 1]) k.box('olive', .34, 1.06, .03, x + s * .8, 1.45, -2.73, .004, 0, 0, s * .03); for (const x of [5.55, 8.25]) k.box('red', 1.3, .1, .05, x, 3.42, -3.75, .006, 0, 0, .02);
  pallet(k, DOOR_AT[0], 0, -2.0, 0); pallet(k, DOOR_AT[0] + 1.25, 0, -2.02, .05); for (const x of [DOOR_AT[0] - .75, DOOR_AT[0] + 1.9]) k.box('wood', .09, 2.4, .09, x, 1.2, -1.5, .006); k.put('tarp', new THREE.PlaneGeometry(3.1, 1.6, 14, 4).rotateX(-Q), DOOR_AT[0] + .55, 2.43, -2.12, .12); circle(DOOR_AT[0] - .75, -1.5, .08); circle(DOOR_AT[0] + 1.9, -1.5, .08);
  k.box('wood', .09, 1.05, .09, -4.3, .52, -1.2, .004); k.box('white', .2, .22, .46, -4.3, 1.15, -1.2, .05); k.box('red', .015, .16, .05, -4.19, 1.28, -1.1, .003); circle(-4.3, -1.2, .1);
  // steps up the end wall: spools, pallets and hope
  for (let i = 0; i < 6; i++) for (let j = 0; j <= i; j++) pallet(k, 1.9 + i * .03 + 0, j * .145, -8.7 + 0 * i, 0); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { if (i < 8) k.cyl('alu', .014, .014, .42, 10.3, .3 + i * .3, -5 + 0, Q, 0, 10); k.box('alu', .03, 2.9, .06, 10.3 - 0, 1.45, -5 + s * .22, .004); }
  // junk
  const r = rng(41); for (const [x, z, n] of [[-9.5, -6.8, 4], [-8.8, -6.6, 3], [-9.2, -6.1, 2], [11.4, .4, 3]]) { for (let i = 0; i < n; i++) wheel(k, x + (r() - .5) * .08, .1 + i * .19, z + (r() - .5) * .08); circle(x, z, .36); } wheel(k, 10.75, .33, .5, .15, .9);
  for (const [m, x, z] of [['blue', 8.6, 1.5], ['red', 9.25, 1.35], ['gray', 8.95, 2.0]]) { drumAt(k, m, x, 0, z); circle(x, z, .32); } drumAt(k, 'blue', 7.5, -.15, 2.1, Q, .5); circle(7.5, 2.1, .4);
  for (let i = 0; i < 5; i++) pallet(k, 10.6 + (r() - .5) * .1, i * .145, -1.8 + (r() - .5) * .1, (r() - .5) * .2); pallet(k, 9.95, .06, -1.75, Q, -1.2); circle(10.6, -1.8, .62);
  for (const [x, y, z, a] of [[4.6, 0, 7.6, .1], [5.7, 0, 7.5, -.05], [5.1, .42, 7.55, 0]]) k.box('hay', 1.02, .42, .5, x, y + .21, z, .05, 0, a); circle(4.8, 7.55, .5); circle(5.6, 7.55, .5);
  for (const y of [.03, .68]) k.cyl('wood', .52, .52, .05, 2.6, y + .02, 5.2, 0, 0, 30); k.cyl('wood', .24, .24, .6, 2.6, .36, 5.2, 0, 0, 20); circle(2.6, 5.2, .52); for (const [x, z] of [[1.75, 5.5], [3.4, 4.8]]) { k.box('gray', .4, .38, .4, x, .19, z, .02); circle(x, z, .25); }
  k.box('white', .74, 1.62, .68, -4.6, .81, -5.9, .05, 0, .3); k.box('dark', .03, .5, .03, -4.85, 1.2, -5.48, .008, 0, .3); circle(-4.6, -5.9, .45);
  // the sign, on two posts that do not agree
  for (const [x, t] of [[-13.2, .03], [-10.9, -.04]]) { k.box('wood', .1, 2.5, .1, x, 1.25, -8.6, .008, 0, 0, t); circle(x, -8.6, .12); } k.box('ply', 2.9, 1.22, .03, -12.05, 1.72, -8.67, .004, 0, 0, -.03);
  // lights on poles for the night drills
  const P = [[-12.6, 8.6], [-1.5, 9.6], [11.8, 8.2], [12.1, -8.8]]; for (const [x, z] of P) { k.cyl('wood', .055, .07, 4.2, x, 2.1, z, 0, 0, 12); k.cyl('gray', .3, .3, .36, x, .18, z, 0, 0, 24); circle(x, z, .32); }
  const wire = (a, b, y0, y1) => { const C = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a[0], y0, a[1]), new THREE.Vector3((a[0] + b[0]) / 2, Math.min(y0, y1) - .9, (a[1] + b[1]) / 2), new THREE.Vector3(b[0], y1, b[1])); k.put('black', new THREE.TubeGeometry(C, 20, .008, 5)); for (let i = 1; i < 10; i++) { const p = C.getPoint(i / 10); k.put('head', new THREE.SphereGeometry(.035, 10, 8), p.x, p.y - .05, p.z); } }; wire(P[0], P[1], 4.1, 4.1); wire(P[1], P[2], 4.1, 4.1); wire(P[2], P[3], 4.1, 4.1); wire(P[1], [4.0, -3.75], 4.1, 5.1);
  const body = k.build(set()); o.add(body); const face = (m, w, h, x, y, z, ry = 0, rz = 0) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.set(0, ry, rz); o.add(q); };
  const s1 = spray('KENNARD VFD|TRAINING YARD', '#a3221a', 104); face(s1, 2.7, .72, -12.05, 1.84, -8.69, Math.PI, .03); face(s1, 2.7, .72, -12.05, 1.84, -8.65, 0, -.03); face(spray('built with what we had', '#2a2a2a', 60, 1024, 128), 2.3, .29, -12.05, 1.32, -8.69, Math.PI, .03);
  face(spray('FIRE HOUSE', '#f0ead8', 150), 3.2, .8, 3.0, 2.24, -2.72); face(spray('DO NOT STACK|ANY HIGHER', '#f3efe4', 96), 1.8, .5, 6.9, 5.0, -3.74); face(spray('WIPE YOUR BOOTS', '#2a2622', 100, 1024, 160), .8, .13, DOOR_AT[0], .16, -1.75); face(spray('NO COLD FOOD.|NO FOOD.', '#23262a', 120), .56, .15, -4.49, 1.25, -5.56, .3);
  o.position.set(YARD.x, 0, YARD.z); o.rotation.y = YARD.a; o.traverse(m => { m.castShadow = m.isMesh && !m.material?.transparent; m.receiveShadow = true; }); S.add(o); T.yard = o;
  rolled(T, S, circle);
}
// The sign at the court itself.
export function courtSign(T, name) {
  const k = new Kit(), s = { ...mats(), wood: mat({ color: 0x6b5237, roughness: .9 }), green: mat({ color: 0x1f4a34, roughness: .5 }) }, m = sign(name.toUpperCase(), '#1f4a34', '#f4f1e6', 1024, 200, 118); for (const x of [-1.25, 1.25]) k.box('wood', .14, 1.75, .14, x, .87, 0, .012); k.box('green', 2.36, .56, .06, 0, 1.3, 0, .015); k.box('wood', 2.8, .1, .2, 0, 1.72, 0, .012); const o = k.build(s); for (const r of [0, Math.PI]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(2.24, .44), m); q.position.set(0, 1.3, r ? -.032 : .032); q.rotation.y = r; o.add(q); }
  const x = -446.5, z = 245.2; o.position.set(x, 0, z); o.rotation.y = .2547 + Math.PI; T.scene.add(o); for (const d of [-1.25, 1.25]) T.circles.push({ x: x + d * .968, z: z - d * .252, r: .12 });
}
// One on its side, propped with tires. It has taught a lot of people about cribbing.
function rolled(T, S, circle) { const c = buildCar('sedan', '#6f7f83'), p = at(-9.6, -2.6); c.rotation.set(0, YARD.a + 2.7, Q * .96, 'YXZ'); c.position.set(p[0], .92, p[1]); S.add(c); for (let i = -3; i <= 3; i++) circle(-9.6 + Math.cos(2.7 + Q) * i * .62, -2.6 - Math.sin(2.7 + Q) * i * .62, .55); }

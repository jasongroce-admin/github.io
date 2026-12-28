// Vehicles and people, built from shaped parts at real size. Models face +z.
import * as THREE from 'three';
import { AUTO, autoParts, autoTrim, decal, touch } from './autos.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeSimple } from './town.js';
import { canvasTex, clamp, lerp, LITE, wrapAngle, shield } from './util.js';
import { fxPatch } from './materials.js';
import { buildSilverado } from './silverado.js';
import { buildTaurus } from './taurus.js';
import { buildEngine17 } from './engine17.js';
import { carParts, cabParts, skin, hull, cabin, artwork, curve } from './bodies.js';

const mat = o => new THREE.MeshStandardMaterial(o);
let M; export function mats() {
  if (M) return M; return M = {
    red: new THREE.MeshPhysicalMaterial({ color: 0xa80f12, roughness: .28, metalness: .1, clearcoat: 1, clearcoatRoughness: .06 }), white: new THREE.MeshPhysicalMaterial({ color: 0xf1f0ec, roughness: .3, clearcoat: .8, clearcoatRoughness: .1 }),
    chrome: mat({ color: 0xdfe3e6, roughness: .13, metalness: 1 }), alu: mat({ color: 0xb4b8bb, roughness: .4, metalness: .85 }), black: mat({ color: 0x17181a, roughness: .7 }), rubber: mat({ color: 0x141416, roughness: .92 }), glass: new THREE.MeshPhysicalMaterial({ color: 0x0c1318, roughness: .05, metalness: .3, clearcoat: 1 }),
    dark: mat({ color: 0x2a2c2f, roughness: .8 }), hose: mat({ color: 0xcfc4a2, roughness: .95 }), ldh: mat({ color: 0xc9a92b, roughness: .85 }), yellow: mat({ color: 0xd9d21c, roughness: .5, emissive: 0x4a4600, emissiveIntensity: .35 }), head: mat({ color: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 1.6 }), tail: mat({ color: 0x5c0b0b, emissive: 0xff1a10, emissiveIntensity: .5 }), amber: mat({ color: 0xff9a1f, emissive: 0xff7a00, emissiveIntensity: .4 })
  };
}
class Kit { // collects parts per material, then makes one mesh each
  constructor() { this.g = {}; }
  put(m, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { g = g.index ? g : g; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); (this.g[m] ||= []).push(g); return this; }
  box(m, w, h, d, x, y, z, r = .03, rx = 0, ry = 0, rz = 0) { return this.put(m, r > (LITE ? .009 : 0) ? new RoundedBoxGeometry(w, h, d, r > .016 && !LITE ? 2 : 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }
  cyl(m, r1, r2, h, x, y, z, rx = 0, rz = 0, seg = 16) { return this.put(m, new THREE.CylinderGeometry(r1, r2, h, seg), x, y, z, rx, 0, rz); }
  // side outline (z,y) pushed out across the width, with rounded edges
  side(m, pts, w, bevel = .05, x = 0) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 }); g.translate(0, 0, -(w - bevel * 2) / 2); g.rotateY(-Math.PI / 2); g.translate(x, 0, 0); return this.put(m, toCreasedNormals(g, .7)); }
  build(set = mats()) { const o = new THREE.Group(); for (const k in this.g) { const m = new THREE.Mesh(mergeSimple(this.g[k]), set[k]); m.castShadow = m.receiveShadow = true; m.name = k; o.add(m); } return o; }
}
function wheel(r, w, dual) { const k = new Kit(); const t = new THREE.LatheGeometry([[r * .6, -w / 2], [r * .9, -w / 2], [r, -w * .38], [r, w * .38], [r * .9, w / 2], [r * .6, w / 2]].map(p => new THREE.Vector2(...p)), 26); k.put('rubber', t, 0, 0, 0, 0, 0, Math.PI / 2); k.cyl('chrome', r * .6, r * .6, w * .7, 0, 0, 0, 0, Math.PI / 2, 20); k.cyl('alu', r * .22, r * .26, w * 1.04, 0, 0, 0, 0, Math.PI / 2, 12); for (let i = 0; i < 8; i++) k.cyl('dark', r * .045, r * .045, w * .8, 0, Math.cos(i * .785) * r * .42, Math.sin(i * .785) * r * .42, 0, Math.PI / 2, 6); return k.build(); }
const label = (text, bg, fg, w = 512, h = 128, font = 82) => mat({ roughness: .4, transparent: !bg, map: canvasTex(w, h, (g) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.font = `800 ${font}px "Arial Narrow",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 4; if (!bg) g.strokeText(text, w / 2, h / 2 + 3, w - 20); g.fillText(text, w / 2, h / 2 + 3, w - 20); }, { repeat: false }) });

// Conventional-cab pumper sized like Engine 17-1 (Freightliner chassis, 1,000 gal).
export function buildEngine({ tanker = false, name = '17-1', dept = 'KENNARD', full = 'KENNARD VOL. FIRE DEPT', cab } = {}) {
  if (name === '17-1' && !tanker) return buildEngine17({ Kit, mats });
  const k = new Kit(), W = 2.44, L = tanker ? 8.9 : 8.7, z0 = -L / 2;
  k.box('dark', 1, .28, L - .6, 0, .78, 0, .02); // frame
  const cb = 1.15; // rear of cab
  const C = cabParts(cb, touchy() ? 1 : 2), red = cab ?? 0xb40f14, cabPaint = skin(C.art, red, { wheels: [cb + 2.72], wr: .52, cut: .085 }); cabPaint.metalness = .08; cabPaint.roughness = .3;
  k.put('chrome', hull({ z0: cb + 3.2, z1: cb + 3.84, half: () => 1.2, low: () => .50, deck: () => .83, round: 5, corner: 6, crease: 0, N: 40 })); k.box('dark', 1.5, .02, .3, 0, .835, cb + 3.62, .008); k.cyl('chrome', .13, .17, .16, -.62, .95, cb + 3.62, Math.PI / 2); k.cyl('dark', .125, .125, .02, -.62, .95, cb + 3.705, Math.PI / 2); // bumper and siren
  k.cyl('black', .60, .60, 2.1, 0, .52, cb + 2.72, 0, Math.PI / 2, 26); k.box('black', 1.9, .9, 2.0, 0, 1.15, cb + 1.0, .1);
  for (const s of [-1, 1]) { for (const z of [cb + .52, cb + 1.62]) { k.box('alu', .26, .06, .74, s * 1.06, .50, z, .02); k.box('alu', .2, .05, .74, s * 1.09, .74, z, .015); }
    for (const z of [cb + 1.06, cb + .05]) { k.cyl('chrome', .016, .016, .95, s * 1.215, 1.95, z, 0, 0, 8); for (const y of [1.5, 2.4]) k.box('chrome', .06, .03, .03, s * 1.19, y, z, .01); }
    k.box('black', .34, .035, .035, s * 1.30, 2.42, cb + 2.02, .015); k.box('black', .34, .035, .035, s * 1.30, 1.98, cb + 2.02, .015); k.box('black', .13, .56, .2, s * 1.46, 2.2, cb + 2.0, .06); k.box('chrome', .17, .34, .01, s * 1.46, 2.27, cb + 1.895, .004); k.box('chrome', .17, .15, .01, s * 1.46, 2.0, cb + 1.895, .004); k.cyl('chrome', .075, .075, .9, s * .98, 2.3, cb - .16, 0, 0, 14); }
  if (tanker) { const tg = new THREE.CapsuleGeometry(1, 4.1, 10, 28); tg.scale(1.18, 1, .92); k.put('alu', tg, 0, 1.92, -1.6, Math.PI / 2); for (const q of [-3.1, -1.6, -.1]) { const h = new THREE.TorusGeometry(1.02, .035, 6, 36); h.scale(1.18, .92, 1); k.put('chrome', h, 0, 1.92, q); } k.box('red', 2.44, .4, 5.4, 0, 1.0, -1.65, .05); k.cyl('chrome', .3, .3, .16, 0, 2.88, -1.6); k.box('yellow', 2.46, .1, 5.3, 0, 1.06, -1.65, .01); }
  else {
    k.box('alu', 2.36, 1.78, .95, 0, 1.6, .55, .03); // pump panel
    for (const s of [-1, 1]) { for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) k.cyl('chrome', .075, .075, .05, s * 1.19, 1.9 + r * .22, .24 + c * .2, 0, Math.PI / 2, 14), k.cyl('white', .058, .058, .055, s * 1.193, 1.9 + r * .22, .24 + c * .2, 0, Math.PI / 2, 14); k.cyl('chrome', .15, .15, .22, s * 1.25, 1.12, .52, 0, Math.PI / 2, 18); for (const q of [.26, .8]) { k.cyl('chrome', .07, .07, .2, s * 1.25, 1.35, q, 0, Math.PI / 2, 12); k.cyl('red', .055, .055, .04, s * 1.37, 1.35, q, 0, Math.PI / 2, 12); } for (let c = 0; c < 5; c++) k.box('black', .05, .05, .05, s * 1.2, 1.62, .22 + c * .16, .01); }
    k.box('red', W, 1.62, 3.85, 0, 1.72, -1.92, .10); k.box('red', W, .5, .85, 0, .85, -.42, .04); k.box('red', W, .5, .9, 0, .85, -3.35, .04); k.box('black', 1.5, .3, 3.5, 0, 2.52, -1.9, .02);
    for (const s of [-1, 1]) { for (const [z, l, y, h] of [[-.52, .98, 1.55, 1.75], [-1.92, 1.5, 2.0, .86], [-3.32, .98, 1.55, 1.75]]) { k.box('alu', .04, h, l, s * 1.215, y, z, .01); for (let i = 1; i < h / .09; i++) k.box('dark', .008, .008, l - .06, s * 1.238, y - h / 2 + i * .09, z, 0); k.box('chrome', .03, .04, l * .7, s * 1.245, y - h / 2 + .1, z, .01); } k.box('yellow', .012, .16, 3.82, s * 1.24, 1.32, -1.92, 0); k.box('chrome', .06, .06, 3.7, s * 1.1, 2.62, -1.92, .02); k.box('red', .1, .2, 3.8, s * 1.17, 2.56, -1.92, .03); }
    // hose bed: supply line on one side, attack line on the other, folded back and forth
    for (let i = 0; i < 15; i++) { const big = i < 7, x = -.70 + i * .1, y = 2.70 + ((i * 7) % 3) * .012, m = big ? 'ldh' : 'hose', r = .043; for (const q of [0, 1]) { const g = new THREE.CapsuleGeometry(r, 3.1, 4, 10); g.scale(1, 1, 1.25); k.put(m, g, x, y - q * .1, -1.92 + (i % 2) * .05, Math.PI / 2); } if (i % 2) { const g = new THREE.TorusGeometry(.05, r * .9, 8, 12, Math.PI); k.put(m, g, x + .05, y, -3.53, -Math.PI / 2, 0, 0); } }
    for (const s of [-1, 1]) { k.cyl('black', .08, .08, 3, s * .93, 2.75, -1.95, Math.PI / 2); k.cyl('chrome', .02, .02, 3.6, s * 1.17, 2.80, -1.92, Math.PI / 2, 0, 8); for (const z of [-3.6, -2.4, -1.2, -.2]) k.cyl('chrome', .014, .014, .16, s * 1.17, 2.73, z, 0, 0, 6); k.cyl('chrome', .02, .02, 1.5, s * 1.13, 1.6, -4.0, 0, 0, 8); }
    for (const x of [-1.31, -1.40]) { for (const y of [2.12, 2.52]) k.box('alu', .035, .06, 3.7, x, y, -1.95, .012); for (let i = 0; i < 11; i++) k.cyl('alu', .014, .014, .4, x, 2.32, -3.65 + i * .34, 0, 0, 6); } for (const z of [-3.2, -.8]) k.box('dark', .24, .05, .05, -1.3, 2.32, z, .01); // ground ladders
    k.cyl('dark', .09, .12, .3, 0, 2.62, .55); k.cyl('chrome', .045, .07, .75, 0, 2.95, .8, Math.PI / 2 - .25); k.cyl('red', .11, .11, .05, .16, 2.86, .5, 0, Math.PI / 2, 16); // deck gun
    for (let i = 0; i < 5; i++) k.box(i % 2 ? 'hose' : 'ldh', .95, .08, .1, 0, 2.53, .3 + i * .11, .035); // crosslay
  }
  if (!tanker) { for (const x of [-1.03, 1.03]) k.side('red', [[-3.85, .62], [-2.66, .62], [-2.62, .85], [-2.42, 1.08], [-2.12, 1.2], [-1.78, 1.2], [-1.48, 1.08], [-1.28, .85], [-1.24, .62], [0, .62], [0, 1.25], [-3.85, 1.25]], .36, .03, x); k.cyl('black', .64, .64, 2.0, 0, .56, -1.95, 0, Math.PI / 2, 24); k.box('red', 2.36, .75, .3, 0, 1.0, -3.96, .05); }
  k.box('alu', 2.4, .1, .72, 0, .62, z0 + .02, .02); k.box('alu', 2.3, 1.5, .03, 0, 1.6, z0 + .24, 0); for (const s of [-1, 1]) { k.box('tail', .17, .17, .05, s * 1.04, 1.18, z0 + .2, .02); k.box('amber', .17, .17, .05, s * 1.04, 1.4, z0 + .2, .02); }
  const o = k.build(); o.name = 'engine'; for (const q of C.g) o.add(new THREE.Mesh(q, cabPaint)); { // rear chevrons, sloping down and out from the middle
    const cv = canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#b3121a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e3e02a'; for (const s of [-1, 1]) for (let i = -2; i < 8; i++) { const y = i * 92; g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 + s * w / 2, y + 190); g.lineTo(w / 2 + s * w / 2, y + 236); g.lineTo(w / 2, y + 46); g.fill(); } }, { repeat: false }), m = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.2), mat({ map: cv, roughness: .35 })); m.position.set(0, tanker ? 1.45 : 1.6, z0 + .215); m.rotation.y = Math.PI; o.add(m); }
  const wh = wheel(.52, .3), W2 = [[1.02, cb + 2.72, 1], [-1.02, cb + 2.72, 1], [1.0, -1.95, 0], [-1.0, -1.95, 0]]; if (tanker) W2.push([1, -3.2, 0], [-1, -3.2, 0]); o.userData.wheels = W2.map(([x, z, st]) => { const s = new THREE.Group(), w = wh.clone(); s.position.set(x, .52, z); if (!st) w.scale.x = 1.7; s.add(w); o.add(s); return { s, w, st }; });
  const bar = []; const mk = (c, x, y, z, w = .3, h = .12, d = .22) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, .03), mat({ color: c, emissive: c, emissiveIntensity: 0, roughness: .2 })); m.position.set(x, y, z); o.add(m); bar.push(m); }; for (let i = 0; i < 6; i++) mk(i % 2 ? 0xffffff : 0xff1010, -.75 + i * .3, 2.90, cb + 1.35); for (const s of [-1, 1]) { mk(0xff1010, s * 1.05, 2.45, z0 + .2, .22, .16, .06); mk(0xff1010, s * .4, .67, cb + 3.86, .16, .09, .05); } o.userData.bar = bar;
  const dl = (t, x, y, z, ry, w, h, c = '#f4e6b0') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), label(t, null, c)); m.position.set(x, y, z); m.rotation.y = ry; o.add(m); }; for (const s of [-1, 1]) { dl(dept + ' FIRE', s * 1.21, 1.47, cb + .55, s * Math.PI / 2, .86, .2, cab ? '#8f1216' : undefined); dl(name, s * 1.205, 1.47, cb + 1.6, s * Math.PI / 2, .6, .2, cab ? '#8f1216' : '#fff'); if (!tanker) dl(full, s * 1.243, 2.32, -1.92, s * Math.PI / 2, 1.45, .2, '#1a1a1a'); } dl(name, 0, tanker ? 2.2 : 2.2, z0 + .2, Math.PI, .8, .2, '#fff');
  o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o;
}
const PAINT = [0xb9bec2, 0x23272b, 0xeceae4, 0x7d1a1d, 0x24446b, 0x5d6266, 0x8f8a78, 0x2f4538, 0x9aa7b5];
function alloy(r, w, spokes = 5) { // rounded tire, dished rim and spokes
  const k = new Kit(), R = r * .69, h = w / 2, L = (m, P, seg = 40) => k.put(m, new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), seg), 0, 0, 0, 0, 0, Math.PI / 2);
  L('rubber', [[R, -h * .8], [R * 1.05, -h * .96], [r * .9, -h], [r * .97, -h * .86], [r, -h * .6], [r, h * .6], [r * .97, h * .86], [r * .9, h], [R * 1.05, h * .96], [R, h * .8]]); for (const s of [-1, 1]) L('alu', [[R * .93, s * h * .55], [R * .99, s * h * .84], [R * 1.02, s * h * .86], [R * 1.02, s * h * .7]].sort((a, b) => a[1] - b[1]));
  k.cyl('dark', R * .95, R * .95, w * .55, 0, 0, 0, 0, Math.PI / 2, 28); for (const s of [-1, 1]) { for (let i = 0; i < spokes; i++) for (const d of [-.13, .13]) { const a = i / spokes * 6.283 + d, g = new RoundedBoxGeometry(w * .16, R * .84, r * .085, 1, .012); g.translate(0, R * .52, 0); g.rotateX(a); g.translate(s * h * .74, 0, 0); k.put('alu', g); } k.cyl('alu', r * .15, r * .17, .03, s * h * .8, 0, 0, 0, Math.PI / 2, 16); } return k.build();
}
const wheelOf = {};
export function buildCar(name = 'sedan', color, fx) {
  const auto = AUTO[name], A = auto ? autoParts(name, touchy() ? 1 : 2) : carParts(name, touchy() ? 1 : 2), { S, g, art, half, deck, roof } = A, type = S.like || name, o = new THREE.Group(), m = mats(), brake = { value: .25 }; color ??= PAINT[Math.floor(Math.random() * PAINT.length)];
  const paint = skin(art, color, { wheels: S.wz, wr: S.wr, fx, brake }), add = (q, mt) => { const e = new THREE.Mesh(q, mt); e.castShadow = e.receiveShadow = true; o.add(e); return e; }; for (const q of g) add(q, paint);
  if (auto && !S.trim) { const k = new Kit(); autoTrim(A, k); S.trim = Object.fromEntries(Object.entries(k.g).map(([n, q]) => [n, mergeSimple(q)])); }
  if (!S.trim) { const k = new Kit(), belt = deck(S.wing) + .03, w = half(S.wing), b = q => q; if (S.flat) k.box('black', S.W - .5, .5, S.L / 2 - S.flat - .4, 0, S.low + .33, (S.L / 2 + S.flat) / 2, .1); else k.box('black', S.W - .5, .5, S.L - .9, 0, S.low + .33, 0, .1); // underbody and wheel liners
    for (const z of S.flat ? S.wz.slice(0, 1) : S.wz) k.cyl('black', S.wr + .055, S.wr + .055, S.W - .22, 0, S.wr, z, 0, Math.PI / 2, 26); for (const s of [-1, 1]) { const e = new THREE.SphereGeometry(1, 18, 12); e.scale(.105, .075, .062); const big = type === 'pickup' ? 1.5 : 1.1; e.scale(big, big, big); k.put('paint', e, s * (w + .02), belt + .085, S.wing - .03); k.box('black', .1, .03, .05, s * (w - .05), belt + .035, S.wing, .012); const gl = new THREE.CircleGeometry(.055 * big, 18); gl.scale(1.5, 1, 1); k.put('chrome', gl, s * (w + .03), belt + .085, S.wing - .105 * big * .62 - .03, 0, Math.PI); }
    for (const z of [S.doors[1] + .17, S.doors[2] + .16]) for (const s of [-1, 1]) k.box('paint', .025, .028, .19, s * (half(z) + .018), deck(z) - .135, z, .011);
    if (type === 'pickup' && !S.flat) { k.box('chrome', S.W - .16, .13, .12, 0, .53, -S.L / 2 - .05, .045); k.box('black', S.W - .5, .05, .1, 0, .60, -S.L / 2 - .05, .02); k.box('chrome', S.W - .22, .13, .09, 0, .5, S.L / 2 + .0, .045); }
    if (type === 'suv' || type === 'van') for (const s of [-1, 1]) { k.box('black', .03, .025, 1.7, s * .57, roof(-.6) + .015, -.65, .012); } k.cyl('chrome', .028, .028, .12, -.5, S.low + .05, -S.L / 2 + .02, Math.PI / 2); S.trim = Object.fromEntries(Object.entries(k.g).map(([n, q]) => [n, mergeSimple(q)])); void b; }
  const flat = new THREE.MeshPhysicalMaterial({ color, roughness: .36, metalness: .28, clearcoat: 1, clearcoatRoughness: .05 }); for (const n in S.trim) { const q = n === 'paint' ? flat : m[n]; add(S.trim[n], fx ? fxPatch(q.clone(), { instanced: false, fx }) : q).castShadow = n === 'black'; }
  const wh = wheelOf[name] ||= alloy(S.wr, .235, S.spokes || (type === 'pickup' ? 6 : 5)); o.userData = { L: S.L, W: S.W, brake, S, open: paint.userData.open, wheels: [[1, 0], [-1, 0], [1, 1], [-1, 1]].map(([s, zi], i) => { const st = new THREE.Group(), w = wh.clone(); st.position.set(s * (S.W / 2 - .135), S.wr, S.wz[zi]); st.add(w); o.add(st); return { s: st, w, st: i < 2 }; }) }; for (const w of o.userData.wheels) w.w.traverse(q => { if (q.isMesh) q.castShadow = q.name === 'rubber'; }); return o;
}
const touchy = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

// The county ambulance: a high-roof van with stripe and light bar.
export function buildMedic() {
  const o = buildCar('ambulance', 0xf4f3ee), m = mats(), bar = [], { L } = o.userData, stripe = mat({ color: 0xd9541e, roughness: .4 }), word = label('AMBULANCE', '', '#c8201c', 512, 112, 92); for (const s of [-1, 1]) { decal(o, stripe, 3.1, .2, [1.02, -.3], s, [40, 3]); decal(o, word, 2.3, .50, [1.80, -1.2], s); } void m;
  const lamp = (red, x, y, z, w, h, d, ry = 0) => { const q = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, .02), mat({ color: red ? 0xd01c1c : 0xffffff, emissive: red ? 0xff2018 : 0xffffff, emissiveIntensity: 0, roughness: .2 })); q.position.set(x, y, z); q.rotation.y = ry; o.add(q); bar.push(q); };
  const k = new Kit(); k.box('black', 1.5, .05, .34, 0, 2.555, .15, .02); const base = k.build(); o.add(base); for (let i = 0; i < 7; i++) lamp(i % 2 === 0, -.63 + i * .21, 2.61, .15, .19, .1, .28); for (const s of [-1, 1]) { for (const z of [-2.15, -.3]) lamp(true, touch(o, s * 3, 2.24, z, -s, 0, 0).x, 2.24, z, .05, .13, .26); lamp(s > 0, s * .62, 2.24, touch(o, s * .62, 2.24, -5, 0, 0, 1).z, .24, .13, .05); } void L;
  o.userData.bar = bar; return o;
}

// The Kennard patrol car, a 2013 Taurus police sedan. The county deputy drives the same car in brown.
export const buildPatrol = sheriff => buildTaurus({ Kit, mats, label, sheriff, lite: touchy() });

// Polished one-ton wheels: two in front, four in back.
function dually(o, S, hw) {
  // polished one-ton wheels: the front hub stands proud, the back pair is dished
  const R = S.wr, tire = (() => { const q = new Kit(), h = .125; q.put('rubber', new THREE.LatheGeometry([[R * .56, -h * .8], [R * .62, -h * .98], [R * .9, -h], [R * .98, -h * .8], [R, -h * .5], [R, h * .5], [R * .98, h * .8], [R * .9, h], [R * .62, h * .98], [R * .56, h * .8]].map(p => new THREE.Vector2(...p)), 40), 0, 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 30; i++) for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(h * .92, .02, .05); g.rotateY(s * .35); g.translate(s * h * .5, R + .004, 0); g.rotateX((i + (s > 0 ? .5 : 0)) / 30 * 6.283); q.put('rubber', g); } return q; })(), face = (s, out) => { const q = new Kit(), P = out ? [[0, .13], [.075, .13], [.085, .10], [.095, .05], [R * .36, .035], [R * .50, .075], [R * .57, .10]] : [[0, .03], [.08, .03], [.09, -.03], [R * .34, -.06], [R * .48, .02], [R * .57, .10]]; q.put('chrome', new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), 36), 0, 0, 0, 0, 0, -s * Math.PI / 2); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, g = new THREE.SphereGeometry(1, 12, 8); g.scale(.03, R * .075, R * .065); g.translate(s * (out ? .052 : -.025), Math.cos(a) * R * .435, Math.sin(a) * R * .435); q.put('dark', g); } for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.283; q.cyl('chrome', .013, .013, .03, s * (out ? .05 : -.04), Math.cos(a) * .125, Math.sin(a) * .125, 0, Math.PI / 2, 8); } q.cyl('dark', R * .55, R * .55, .04, -s * .06, 0, 0, 0, Math.PI / 2, 28); return q.build(); };
  for (const m of mats().chrome ? [mats().chrome] : []) m.side = THREE.DoubleSide; o.userData.wheels.forEach((w, i) => { const s = Math.sign(w.s.position.x), spin = new THREE.Group(); w.s.remove(w.w); spin.add(face(s, i < 2)); if (i < 2) { spin.add(tire.build()); w.s.position.x = s * (hw - .10); } else { w.s.position.x = s * (hw - .02); const a = tire.build(), b = tire.build(); a.position.x = 0; b.position.x = -s * .28; spin.add(a, b); } w.s.add(spin); w.w = spin; });
}
// Rescue 17, the department's 2009 Silverado 3500 HD.
export const buildRescue = () => buildSilverado({ Kit, mats, label, lite: touchy() });

// The truck stop's road service truck: a yellow one-ton with four back tires, a steel service body with work boxes down both
// sides, a ladder rack, a small crane, and an amber light bar. The business is made up.
export const TRUCKSTOP = 'Lug Nut Truck Stop';
export function buildMechanic() {
  const color = 0xf2b80c, o = buildCar('ram', color), k = new Kit(), S = o.userData.S, L2 = S.L / 2, hw = S.W / 2, wz = S.wz[1]; for (const q of [...o.children]) if (q.geometry && q.geometry === S.trim?.paint) q.removeFromParent(); const paint = new THREE.MeshPhysicalMaterial({ color, roughness: .34, metalness: .2, clearcoat: 1, clearcoatRoughness: .06 }), set = { ...mats(), paint, seam: mat({ color: 0x5d4705, roughness: .8 }), reel: mat({ color: 0xb01516, roughness: .35 }), line: mat({ color: 0x1d2022, roughness: .7 }) }, z0 = -L2 - .02, z1 = -1.02, zc = (z0 + z1) / 2, dl = z1 - z0, Y = .92, bar = [];
  for (const s of [-1, 1]) { k.box('black', .1, .2, 3, s * .42, .72, -1.55, .01); k.box('black', .34, .34, .02, s * .86, .42, wz - .62, .004); }
  k.box('black', 1.25, .06, dl, 0, Y, zc, .01);
  // work boxes: a tall one ahead of the wheels, a low one over them, a tall one behind, each with doors and paddle latches
  for (const s of [-1, 1]) { const x = s * .86, box = (h, d, z, y, doors) => { k.box('paint', .52, h, d, x, y + h / 2, z, .025); for (let i = 0; i < doors; i++) { const w = d / doors, c = z - d / 2 + w * (i + .5); for (const e of [-1, 1]) k.box('seam', .006, h - .09, .012, s * 1.121, y + h / 2, c + e * (w / 2 - .035), 0); for (const e of [-1, 1]) k.box('seam', .006, .012, w - .07, s * 1.121, y + h / 2 + e * (h / 2 - .05), c, 0); k.box('chrome', .02, .07, .13, s * 1.126, y + h * .55, c, .008); k.box('dark', .024, .03, .07, s * 1.13, y + h * .55, c, .004); } };
    const r = S.wr + .13; box(1.12, z1 - .02 - (wz + r), (z1 - .02 + wz + r) / 2, .62, 1); box(.62, r * 2, wz, 1.12, 2); box(1.12, wz - r - z0, (wz - r + z0) / 2, .62, 1); k.box('alu', .5, .014, dl, x, 1.748, zc, .004);
    const f = new THREE.TorusGeometry(S.wr + .115, .035, 10, 30, Math.PI); k.put('black', f, s * 1.10, .49, wz, 0, Math.PI / 2); k.box('tail', .13, .22, .03, s * .86, 1.0, z0 - .008, .02); k.box('white', .13, .09, .03, s * .86, .82, z0 - .008, .02);
    // rack: posts and rails down each side
    for (const z of [z1 - .1, zc, z0 + .1]) k.cyl('black', .024, .024, .62, s * .98, 2.05, z); k.cyl('black', .026, .026, dl - .1, s * .98, 2.36, zc, Math.PI / 2); k.box('chrome', .08, .36, .24, s * (hw + .30), 1.56, 1.36, .045); k.box('dark', .17, .3, .012, s * (hw + .30), 1.56, 1.235, .02); for (const z of [.6, -.45]) k.box('chrome', .03, .035, .19, s * (hw + .02), 1.285, z, .012); k.box('black', .16, .05, 2, s * (hw + .04), .46, .35, .02); }
  for (const z of [z1 - .1, zc, z0 + .1]) k.cyl('black', .02, .02, 1.96, 0, 2.36, z, 0, Math.PI / 2);
  // ladder on the rack, compressor and hose reel in the bed, a parts crane at the back corner, a vise on the bumper
  for (const s of [-1, 1]) k.box('alu', .03, .08, 2.6, .55 + s * .2, 2.42, zc - .05, .008); for (let i = 0; i < 9; i++) k.cyl('alu', .014, .014, .4, .55, 2.42, zc - 1.2 + i * .29, 0, Math.PI / 2, 8);
  k.cyl('reel', .2, .2, .8, -.1, 1.25, z1 - .6, 0, Math.PI / 2, 24); k.box('dark', .5, .3, .34, -.1, 1.58, z1 - .6, .04); k.cyl('chrome', .06, .06, .1, .2, 1.76, z1 - .6); for (let i = 0; i < 6; i++) k.put('line', new THREE.TorusGeometry(.2 + (i % 2) * .02, .022, 8, 26), -.2 + i * .05, 1.32, zc - .3, 0, Math.PI / 2);
  k.cyl('dark', .07, .09, 1.0, -.42, 1.45, z0 + .32); k.box('paint', .12, .13, 1.35, -.42, 1.98, z0 + .8, .03, -.10); k.cyl('chrome', .03, .03, .8, -.42, 1.72, z0 + .6, .75); k.cyl('dark', .012, .012, .4, -.42, 1.87, z0 + 1.42); k.box('amber', .06, .08, .06, -.42, 1.64, z0 + 1.42, .02);
  k.box('black', 2.2, .16, .28, 0, .62, z0 - .1, .03); k.box('dark', .16, .16, .24, .7, .80, z0 - .12, .02); k.box('chrome', .13, .06, .1, .7, .89, z0 - .2, .01); k.box('paint', 1.2, .5, .05, 0, 1.18, z0 + .02, .02);
  k.box('chrome', S.W - .1, .2, .14, 0, .56, L2 + .05, .06); k.box('black', 1.2, .05, .28, 0, 2.13, .35, .015); o.add(k.build(set));
  for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new RoundedBoxGeometry(.13, .10, .22, 2, .03), mat({ color: 0xffa21a, emissive: 0xff8a00, emissiveIntensity: 0, roughness: .2 })); m.position.set(-.525 + i * .15, 2.20, .35); o.add(m); bar.push(m); } o.userData.bar = bar;
  const put = (m, x, y, z, ry, w, h) => { m.polygonOffset = true; m.polygonOffsetFactor = -2; const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.y = ry; o.add(q); }, name = label('LUG NUT', null, '#16181a', 512, 128, 112), sub = label('TRUCK STOP', null, '#16181a', 512, 96, 74), job = label('MOBILE REPAIR', null, '#b01516', 768, 96, 80); for (const m of [name, sub, job]) m.map.userData = {};
  for (const s of [-1, 1]) { const a = s * Math.PI / 2; put(name, s * (hw + .014), 1.13, .72, a, .82, .2); put(sub, s * (hw + .014), .96, .72, a, .66, .12); put(job, s * 1.124, 1.62, wz, a, .95, .115); } put(job, 0, 1.18, z0 - .008, Math.PI, 1.1, .14);
  dually(o, S, hw); return o;
}

// ---------- people ----------
export { Person } from './person.js';
export { Kit };

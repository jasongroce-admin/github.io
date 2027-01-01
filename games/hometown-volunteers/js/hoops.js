// Basketball. One set of rules for every court in town: a ball that spins, rims that bounce it, nets that move, and dunks that are easy.
import * as THREE from 'three';
import { Kit } from './models.js';
import { clamp, damp, wrapAngle } from './util.js';
import { k } from './steps.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), BALL = .121, RIM = .23, TUBE = .013, HIGH = 3.05, LINE = 6.05, DRAG = .012, TAU = Math.PI * 2;
const store = { get() { try { return { best: 0, made: 0, clock: 0, ...JSON.parse(localStorage.getItem('hv-hoops')) }; } catch { return { best: 0, made: 0, clock: 0 }; } }, set(v) { try { localStorage.setItem('hv-hoops', JSON.stringify(v)); } catch { } } };
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// How hard to throw so the ball comes down through rim height at that distance, air drag included.
const land = (v, a, h) => { let x = 0, y = 0, vx = v * Math.cos(a), vy = v * Math.sin(a); for (let i = 0; i < 1500; i++) { const y0 = y, dt = .004; vy -= 9.8 * dt; const q = 1 - DRAG * dt * Math.hypot(vx, vy); vx *= q; vy *= q; x += vx * dt; y += vy * dt; if (vy < 0 && y0 >= h && y < h) return x; if (vy < 0 && y < h - .5) return x * .5; } return x; };
const speed = (T, a, h) => { let lo = 2, hi = 22; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (land(m, a, h) < T) lo = m; else hi = m; } return hi; };
const say = L => L[Math.floor(Math.random() * L.length)];

// Red, white and blue panels with black seams and a pebbled skin.
let ballMat; function skin() {
  if (ballMat) return ballMat; const W = 1024, H = 512, c = document.createElement('canvas'), b = document.createElement('canvas'); c.width = b.width = W; c.height = b.height = H; const g = c.getContext('2d'), q = b.getContext('2d'), P = g.createImageData(W, H), B = q.createImageData(W, H), COL = [[196, 28, 40], [240, 238, 230], [28, 62, 158]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const th = (y + .5) / H * Math.PI, ph = (x + .5) / W * TAU, X = Math.sin(th) * Math.cos(ph), Y = Math.cos(th), Z = Math.sin(th) * Math.sin(ph); // seams: two full circles and the pair of curved ones
    const curve = Math.abs(X) - (.56 + .34 * Y * Y), s = Math.min(Math.abs(Y), Math.abs(Z), Math.abs(curve) * .8), sect = (Y > 0 ? 1 : 0) + (Z > 0 ? 2 : 0) + (curve > 0 ? X > 0 ? 4 : 8 : 0), col = COL[[0, 1, 1, 0, 2, 0, 0, 2, 1, 2, 2, 1][sect] ?? 0], seam = smooth(.012, .022, s), peb = Math.sin(x * .9 * Math.sin(th) + y) * Math.sin(y * .9), i = (y * W + x) * 4;
    for (let j = 0; j < 3; j++) P.data[i + j] = 16 + (col[j] - 16) * seam; P.data[i + 3] = 255; const h = 90 + seam * (110 + peb * 40); B.data[i] = B.data[i + 1] = B.data[i + 2] = h; B.data[i + 3] = 255;
  }
  g.putImageData(P, 0, 0); q.putImageData(B, 0, 0); const map = new THREE.CanvasTexture(c), bump = new THREE.CanvasTexture(b); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return ballMat = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.2, roughness: .62 });
}
// A net made of real strands. It hangs still until a ball goes through it.
function net(color, metal) {
  const q = new Kit(), N = 12, R = [.226, .2, .168, .142, .128, .124], y = i => -.012 - i * .082, tube = (a, b) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(metal ? .0042 : .0036, metal ? .0042 : .0036, d.length(), 5, 3); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())); g.translate(...a.clone().add(b).multiplyScalar(.5)); q.put('n', g, 0, 0, 0); };
  const at = (i, j) => { const a = (j + (i % 2) * .5) / N * TAU; return new V3(Math.cos(a) * R[i], y(i), Math.sin(a) * R[i]); }; for (let i = 0; i < 5; i++) for (let j = 0; j < N; j++) { tube(at(i, j), at(i + 1, j)); tube(at(i, j), at(i + 1, j + (i % 2 ? 1 : -1))); }
  const o = q.build({ n: new THREE.MeshStandardMaterial({ color, roughness: metal ? .35 : .9, metalness: metal ? .8 : 0 }) }), m = []; o.traverse(c => { if (c.isMesh) { c.castShadow = false; m.push([c.geometry.attributes.position, c.geometry.attributes.position.array.slice()]); } }); o.userData.v = { m, x: 0, z: 0, vx: 0, vz: 0, up: 0, vu: 0, ball: null, on: 1 }; return o;
}
function sway(o, dt) {
  const v = o.userData.v; if (!v.on) return; v.vx += (-v.x * 130 - v.vx * 5) * dt; v.vz += (-v.z * 130 - v.vz * 5) * dt; v.x += v.vx * dt; v.z += v.vz * dt; v.vu += (-v.up * 190 - v.vu * 8) * dt; v.up += v.vu * dt; const b = v.ball;
  for (const [A, h] of v.m) { for (let i = 0; i < h.length; i += 3) { const t = -h[i + 1] / .42, r = Math.hypot(h[i], h[i + 2]) || 1, w = b ? Math.exp(-(((h[i + 1] - b.y) / .1) ** 2)) : 0, want = w * Math.max(0, .128 - r) + (v.up < 0 ? 0 : v.up * .25 * t), f = (r + want) / r; A.array[i] = h[i] * f + v.x * t * t + (b ? b.x * w : 0); A.array[i + 1] = h[i + 1] * (1 - v.up * .5 * t); A.array[i + 2] = h[i + 2] * f + v.z * t * t + (b ? b.z * w : 0); } A.needsUpdate = true; }
  if (!b && Math.abs(v.x) + Math.abs(v.z) + Math.abs(v.vx) * .1 + Math.abs(v.vz) * .1 + Math.abs(v.up) + Math.abs(v.vu) * .05 < .002) v.on = 0;
}

// A scoreboard clock on a post: walk up to it to play against the minute.
export function clockPost([x, z], yaw) {
  const q = new Kit(), c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#12161a'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#ff5a3c'; g.font = '700 84px monospace'; g.textAlign = 'center'; g.fillText('1:00', 128, 84); g.fillStyle = '#e8e6df'; g.font = '700 20px sans-serif'; g.fillText('ONE-MINUTE GAME', 128, 114); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  q.cyl('steel', .035, .035, 1.35, 0, .68, 0); q.cyl('steel', .2, .23, .04, 0, .02, 0); q.box('case', .66, .36, .1, 0, 1.45, 0, .02); q.put('face', new THREE.PlaneGeometry(.6, .3), 0, 1.45, .052); const o = q.build({ steel: new THREE.MeshStandardMaterial({ color: 0x7d858c, metalness: .7, roughness: .4 }), case: new THREE.MeshStandardMaterial({ color: 0x1c2126, roughness: .6 }), face: new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .5 }) }); o.position.set(x, 0, z); o.rotation.y = yaw; return o;
}

export class Hoops {
  // rims: [{x, z, d: [toward the middle]}] at rim height; poly or box: where the court is; balls: how many.
  constructor(G, { rims, mid, inside, balls = 1, reach = 21, chain = true, clock, on = () => true }) {
    this.G = G; this.rims = rims; this.mid = mid; this.inside = inside; this.far = reach; this.chain = chain; this.on = on; this.clock = clock; this.o = new THREE.Group(); G.scene.add(this.o); const geo = new THREE.SphereGeometry(BALL, 40, 28);
    this.balls = Array.from({ length: balls }, (_, i) => { const m = new THREE.Mesh(geo, skin()), a = i * 2.4; m.castShadow = true; m.position.set(mid[0] + (i ? Math.cos(a) * (1 + i * .5) : 0), BALL, mid[1] + (i ? Math.sin(a) * (1 + i * .5) : 0)); m.rotation.set(1 + i, 2 * i, .4); this.o.add(m); return { m, p: m.position, v: new V3(), w: new V3(), live: false, rest: 0 }; });
    for (const R of rims) { R.net = net(chain ? 0xb9bec2 : 0xf2f1ea, chain); R.net.position.set(R.x, HIGH, R.z); this.o.add(R.net); R.r = new V3(-R.d[1], 0, R.d[0]); }
    this.n = { shots: 0, made: 0, run: 0, threes: 0, dunks: 0 }; this.held = null; this.beat = 0; this.fires = [];
  }
  dispose() { this.seen = null; this.drop(); this.o.removeFromParent(); this.bar?.remove(); this.board?.remove(); }
  get me() { return this.G.me; }
  rim() { const m = this.me; return this.rims.map(r => [Math.hypot(r.x - m.x, r.z - m.z), r]).sort((a, b) => a[0] - b[0])[0]; }
  // Close enough to dunk: anywhere in front from a walk, farther out with a run at it.
  canDunk() { const m = this.me, [d, R] = this.rim(), f = ((m.x - R.x) * R.d[0] + (m.z - R.z) * R.d[1]) / (d || 1), sp = Math.hypot(m.vx, m.vz), to = -(m.vx * (m.x - R.x) + m.vz * (m.z - R.z)) / ((d || 1) * (sp || 1)); return (f > .12 || d < .7) && (d < 3.1 || d < 6.4 && sp > 2.6 && to > .55); }
  window() { const d = this.rim()[0]; return [.74, clamp(.13 - d * .0065, .055, .12) * (this.hot ? 1.5 : 1)]; }

  // ---------- picking up, dribbling ----------
  take(b) {
    const G = this.G, m = this.me; this.held = b; b.live = false; b.R = null; b.rest = 0; this.was = { st: m.stowed }; if (!this.seen) this.seen = { v3: G.view3 }; G.view3 = true; this.seen.id = G.views?.now.foot; m.stowed = true; this.beat = 0; m.prop = (g, fw, rt) => this.hands(g, fw, rt);
    if (!this.told) { this.told = 1; G.hint(k('Press [E] to start a shot, and [E] again in the green. Run at the hoop and press [E] to dunk', 'Tap Shoot, then Let it fly in the green. Run at the hoop for a dunk')(), 8); }
  }
  free() { const m = this.me; m.prop = null; m.solo = null; m.stowed = this.was?.st; this.was = null; this.held = null; this.shot = this.jam = null; if (this.G.focus?.hoop) this.G.focus = null; if (this.bar) this.bar.hidden = true; }
  // You see yourself for as long as you are on the court, between shots too. Your own view comes back when you walk off,
  // unless you picked another one while you played.
  walkOff() { const s = this.seen, G = this.G; if (!s || this.held || this.shot || this.jam || this.inside(this.me.x, this.me.z, 1.5)) return; this.seen = null; if (G.views?.now.foot === s.id) G.view3 = s.v3; }
  drop() { const b = this.held; if (!b) return; this.free(); b.live = true; b.v.set(0, 0, 0); b.w.set(0, 0, 0); }
  hands(g, fw, rt) {
    const b = this.held, m = this.me; if (!b) return; const side = rt.clone(), mid = () => { const a = g.p('handL'), c = g.p('handR'); return a.clone().add(c).multiplyScalar(.5); };
    if (this.jam) { this.jamHands(g, fw, rt); return; }
    if (this.shot) { const R = g.p('handR'), up = clamp((R.y - 1.1) / .7), c = mid().addScaledVector(fw, .085 * (1 - up * .5)).addScaledVector(UP, .03 + up * .13); if (R.y < 1.72) { g.grips.L = g.grips.R = 'box'; g.grab('L', c.clone().addScaledVector(side, -BALL), UP.clone().addScaledVector(fw, .5).normalize(), side.clone()); g.grab('R', c.clone().addScaledVector(side, BALL), UP.clone().addScaledVector(fw, .5).normalize(), side.clone().negate()); } this.set(c); return; }
    // the right hand pushes, the ball drops, comes back and lifts the hand
    const go = clamp(Math.hypot(m.vx, m.vz) / 3), at = new V3(m.x, 0, m.z).addScaledVector(rt, .30).addScaledVector(fw, .24 + go * .2), q = this.beat, C = .44, hi = 1.0 + go * .1, lo = .74; let y, h; if (q < C) { const t = q / C; y = t < .55 ? lo + (hi - lo) * Math.sin(t / .55 * Math.PI / 2) : hi - (hi - lo) * ((t - .55) / .45) ** 2; h = y; } else { const t = (q - C) / (1 - C), f = Math.abs(t * 2 - 1); y = BALL + (lo - BALL) * (t < .5 ? f ** 1.25 : 1 - (1 - f) ** 1.7); h = lo + .05 * Math.sin(t * Math.PI); }
    this.set(at.clone().setY(y)); g.grips.R = 'flat'; g.grab('R', at.clone().setY(h + BALL + .012).addScaledVector(fw, -.03), rt.clone().negate().addScaledVector(fw, .25).normalize(), new V3(0, -1, 0).addScaledVector(fw, .12).normalize()); if (this.low !== q >= C + (1 - C) / 2) { this.low = q >= C + (1 - C) / 2; if (this.low) this.G.sound.boom(.035); }
  }
  set(p) { const b = this.held; b.v.copy(p).sub(b.p).multiplyScalar(1 / Math.max(.004, this.dt || .016)); b.p.copy(p); }

  // ---------- jump shot ----------
  press() { if (this.canDunk()) return this.dunk(); const G = this.G, m = this.me, [d, R] = this.rim(); this.shot = { t: 0, R, d, sp: Math.hypot(m.vx, m.vz) }; m.solo = { k: 'jumper', t: 0 }; }
  release(auto) { const s = this.shot; if (!s || s.go) return; const [c, w] = this.window(); s.miss = auto ? .3 : s.t / 1 - c; s.ok = Math.abs(s.miss) < w; s.near = Math.abs(s.miss) < w * 1.9; s.go = 1; s.t0 = this.me.solo.t; }
  loose() {
    const G = this.G, m = this.me, s = this.shot, b = this.held, R = s.R, from = b.p.clone(), ux = R.x - from.x, uz = R.z - from.z, D = Math.hypot(ux, uz), e = Math.sign(s.miss) || 1, r = () => (Math.random() + Math.random() - 1), over = s.ok ? .015 + r() * .035 : s.near ? e * (.10 + Math.random() * .1) : e * (.2 + Math.min(.75, Math.abs(s.miss) * 1.7)) + r() * .08, lat = r() * (s.ok ? .03 : .09 + D * .012) * (1 + s.sp * .15), T = D + over, a = clamp(.98 - D * .012, .8, 1.0), h = HIGH - from.y, v = speed(T, a, h), yaw = Math.atan2(ux, uz) + lat / Math.max(1, D);
    b.v.set(Math.sin(yaw) * Math.cos(a) * v, Math.sin(a) * v, Math.cos(yaw) * Math.cos(a) * v); b.w.copy(new V3(-Math.cos(yaw), 0, Math.sin(yaw))).multiplyScalar(15); this.go(b, R, s.d); this.held = null; m.prop = null; s.gone = 1; G.sound.swish(.02, 1800, .12);
  }
  go(b, R, d) { Object.assign(b, { live: true, t: 0, R, far: d, in: false, clean: true, down: 0, back: 0, rest: 0, counted: false, dunk: false }); this.n.shots++; }

  // ---------- dunks ----------
  dunk() {
    const G = this.G, m = this.me, [d, R] = this.rim(), a = Math.atan2(m.x - R.x, m.z - R.z), q = Math.atan2(R.d[0], R.d[1]), off = clamp(wrapAngle(a - q), -1.15, 1.15), A = [Math.sin(q + off), Math.cos(q + off)], style = say(d > 4 ? ['one', 'mill', 'two', 'spin', 'one'] : ['one', 'two', 'spin', 'mill']), from = Math.max(1.75, Math.min(2.6, d));
    this.jam = { R, A, style, d, run: d > from + .3, at: [R.x + A[0] * from, R.z + A[1] * from], t: -1, side: off > 0 ? 1 : -1, yaw: Math.atan2(-A[0], -A[1]) }; const s = this.jam.side, W = Math.atan2(R.d[0], R.d[1]) + s * 1.05; G.focus = { hoop: 1, me: 1, pos: new V3(R.x + Math.sin(W) * 4.3, 1.15, R.z + Math.cos(W) * 4.3), look: new V3(R.x + A[0] * .7, 2.2, R.z + A[1] * .7), fov: G.portrait ? 74 : 58 }; if (this.blocked?.(G.focus.pos)) G.focus = { hoop: 1, me: 1, pos: new V3(R.x + R.d[0] * 4.6 + R.r.x * s * 1.4, 1.3, R.z + R.d[1] * 4.6 + R.r.z * s * 1.4), look: G.focus.look, fov: G.focus.fov };
  }
  steer(I) {
    const m = this.me, G = this.G, j = this.jam; if (this.shot || j && !j.run) { I.moveX = I.moveY = 0; if (this.shot) { const R = this.shot.R, a = Math.atan2(R.x - m.x, R.z - m.z); G.yaw += wrapAngle(a - G.yaw) * .2; G.pitch = damp(G.pitch, clamp(.30 - this.shot.d * .016, .08, .3), 5, .016); } return; }
    if (j) { const dx = j.at[0] - m.x, dz = j.at[1] - m.z, l = Math.hypot(dx, dz) || 1, s = Math.sin(G.yaw), c = Math.cos(G.yaw), x = dx / l, z = dz / l; I.moveX = -c * x + s * z; I.moveY = s * x + c * z; I.run = true; G.yaw = Math.atan2(x, z); if (l < .4 || (j.wait = (j.wait || 0) + (G.dt || .016)) > 2.6) j.run = false; }
  }
  jamHands(g, fw, rt) {
    const j = this.jam, R = j.R, m = this.me; if (j.t < 0) { const c = g.p('chest').clone().addScaledVector(fw, .34).addScaledVector(UP, -.1); this.both(g, c, fw, rt); this.set(c); return; } const y = m.root.position.y, C = g.p('chest').clone(), H = g.p('head').clone(), t = j.t, hold = new V3(R.x + j.A[0] * .02, HIGH + .1 - y, R.z + j.A[1] * .02); let c; const cock = H.clone().addScaledVector(UP, .52).addScaledVector(rt, j.style === 'two' ? 0 : .2).addScaledVector(fw, -.1), gather = C.clone().addScaledVector(fw, .34).addScaledVector(UP, -.1);
    if (j.style === 'mill') { const a = smooth(.12, .5, t) * TAU * .92 - .5, o = g.p('uarmR').clone(); c = o.addScaledVector(fw, Math.cos(a) * .6 * smooth(.05, .2, t) + .1).addScaledVector(UP, -Math.sin(a) * .62 * smooth(.05, .2, t)).addScaledVector(rt, .1); c.lerp(cock.clone().addScaledVector(fw, .1), smooth(.42, .52, t)); if (t < .12) c.lerp(gather, 1 - t / .12); } else c = gather.clone().lerp(cock, smooth(.05, .36, t));
    c.lerp(hold.clone().addScaledVector(UP, .08), smooth(.46, .6, t)); if (j.done) c = hold.clone().addScaledVector(UP, -.05); const two = j.style === 'two' || t < .1; if (two && !j.done) this.both(g, c, fw, rt); else if (j.done) { g.grips.R = 'bar'; if (j.style === 'two') { g.grips.L = 'bar'; for (const [s, e] of [['L', -1], ['R', 1]]) g.grab(s, new V3(R.x + j.A[0] * RIM * .9 + rt.x * e * .13, HIGH - y + .02, R.z + j.A[1] * RIM * .9 + rt.z * e * .13), rt.clone().negate(), new V3(0, -1, 0).addScaledVector(fw, .2).normalize()); } else g.grab('R', new V3(R.x + j.A[0] * RIM, HIGH - y + .02, R.z + j.A[1] * RIM), rt.clone().negate(), new V3(0, -1, 0).addScaledVector(fw, .2).normalize()); } else { g.grips.R = 'flat'; g.grab('R', c.clone().addScaledVector(fw, -BALL * .5).addScaledVector(UP, t > .46 ? BALL * .8 : -BALL * .5), rt.clone().negate(), fw.clone().addScaledVector(UP, t > .46 ? -1.2 : .7).normalize()); }
    if (!j.done) this.set(c.clone().setY(c.y + y));
  }
  both(g, c, fw, rt) { g.grips.L = g.grips.R = 'box'; const ax = UP.clone().addScaledVector(fw, .5).normalize(); g.grab('L', c.clone().addScaledVector(rt, -BALL), ax, rt.clone()); g.grab('R', c.clone().addScaledVector(rt, BALL), ax, rt.clone().negate()); }
  jamTick(dt) {
    const G = this.G, m = this.me, j = this.jam, R = j.R; if (j.run) return; if (j.t < 0) { j.t = 0; j.from = [m.x, m.z]; m.solo = { k: 'leap', t: .2 }; G.sound.boom(.05); } j.t += dt; const S = .6, t = j.t, u = clamp(t / S), end = [R.x + j.A[0] * .62, R.z + j.A[1] * .62]; const u2 = u * u * (3 - 2 * u) * .4 + u * .6; m.x = j.from[0] + (end[0] - j.from[0]) * u2; m.z = j.from[1] + (end[1] - j.from[1]) * u2; m.vx = m.vz = 0;
    const hang = j.style === 'two' ? .42 : .14, top = 1.06 / m.S.tall ** 2, y = t < S ? top * Math.sin(clamp(t / S * 1.12) * Math.PI / 2) : t < S + hang ? top * (1 - .1 * smooth(S, S + hang, t)) : Math.max(0, top * .9 * (1 - ((t - S - hang) / .36) ** 2)); this.y = y; m.solo.t = t < S ? .2 + smooth(0, S, t) * .5 : t < S + hang ? .7 : .7 + clamp((t - S - hang) / .36) * .5; const spin = j.style === 'spin' ? TAU * smooth(.04, .5, t) * j.side : 0; G.yaw = m.yaw = j.yaw + spin; 
    if (t > S && !j.done) { j.done = 1; const b = this.held; b.p.set(R.x, HIGH - .02, R.z); this.go(b, R, 1); b.v.set(-j.A[0] * .15, -6.4, -j.A[1] * .15); b.w.set(4, 0, 2); b.dunk = j.style; b.in = true; this.score(b); this.held = null; R.net.userData.v.vu = 4; R.net.userData.v.on = 1; G.sound.boom(.32); G.sound.tone(190, .18, 0, .09, 'square'); G.shake = .28; R.shake = 1; }
    if (t > S + hang + .36) { G.sound.boom(.08); this.y = 0; this.free(); }
  }

  // ---------- counting ----------
  score(b) {
    if (b.counted) return; b.counted = true; const G = this.G, n = this.n, H = store.get(), three = b.far > LINE, pts = three ? 3 : 2; n.made++; n.run++; H.made++; if (three) n.threes++; if (b.dunk) n.dunks++; const top = n.run > H.best; if (top) H.best = n.run; if (this.time) this.pts = (this.pts || 0) + pts; store.set(H); G.sound.swish(this.chain ? .16 : .13, this.chain ? 3600 : 5600); if (this.chain) for (let i = 0; i < 4; i++) G.sound.tone(2200 + Math.random() * 1500, .05, i * .035, .012, 'triangle'); if (!b.dunk && b.clean) G.sound.tone(1320, .07, .05, .03, 'triangle');
    const what = b.dunk ? { one: 'One-hand dunk!', two: 'Two-hand jam!', spin: 'Full spin dunk!', mill: 'Windmill!' }[b.dunk] : three ? b.clean ? 'Swish! From way out!' : 'Three! It rolled in!' : b.clean ? say(['Swish!', 'All net!', 'Nothing but net!']) : say(['Off the rim and in!', 'Lucky bounce!', 'It fell!']); G.hint(`${what} ${n.made} of ${n.shots}. In a row: ${n.run}${top && n.run > 2 ? ', your best yet' : ''}`, 3);
    if (n.run === 3) { this.hot = true; G.after(.9, () => G.radio(say(['Fire Chief', 'Police Chief']), 'You are on fire. The basketball kind. Keep shooting, the green just got bigger.')); [440, 660, 880].forEach((f, i) => G.sound.tone(f, .12, i * .08, .06, 'sawtooth')); } if (n.run === 5) G.after(1.6, () => G.radio('Somebody’s grandma', 'I had a jump shot like that once. Then I had four boys.')); if (n.run === 10) G.after(1.6, () => G.radio('Fire Chief', 'I can see you from the road, you know. ...Do that again.'));
  }
  start() { this.time = 60; this.pts = 0; this.n.run = 0; this.hot = false; this.G.sound.page(); this.G.hint('One minute. Threes count three, everything else counts two. Go!', 4); }
  tickClock(dt) { if (!this.time) return; const was = this.time; this.time = Math.max(0, this.time - dt); if (!this.board) { const e = this.board = document.createElement('div'); e.id = 'hoopClock'; e.append(document.createElement('b'), document.createElement('span')); document.body.append(e); } this.board.hidden = !this.time; this.board.firstChild.textContent = Math.ceil(this.time); this.board.lastChild.textContent = `${this.pts} points`; if (this.time < 5 && Math.ceil(was) !== Math.ceil(this.time)) this.G.sound.tone(880, .08, 0, .05); if (!this.time) { const H = store.get(), top = this.pts > H.clock; if (top) { H.clock = this.pts; store.set(H); } this.G.sound.page(); this.G.hint(`Time! ${this.pts} points.${top ? ' That is your best minute yet.' : ` Your best minute is ${H.clock}.`}`, 8); } }

  // ---------- the ball in the air ----------
  hit(b, n, bounce, grip) { // n points from the thing that was hit to the ball. Spin and slide trade places, which is what makes a ball roll around the rim.
    const vn = b.v.dot(n); if (vn >= 0) return 0; const r = n.clone().multiplyScalar(-BALL), s = b.v.clone().addScaledVector(n, -vn).add(new V3().crossVectors(b.w, r)), l = s.length(), J = Math.min(.4 * l, grip * (1 + bounce) * -vn); b.v.addScaledVector(n, -(1 + bounce) * vn); if (l > 1e-4) { s.multiplyScalar(-J / l); b.v.add(s); b.w.add(new V3().crossVectors(r, s).multiplyScalar(1.5 / (BALL * BALL))); } return -vn;
  }
  fly(b, dt) {
    const G = this.G, p = b.p, n = Math.max(1, Math.ceil(dt * 420)), h = dt / n; if (this.hot && b.t < 3 && b.R) this.flame(p); b.t = (b.t || 0) + dt;
    for (let i = 0; i < n; i++) {
      const y0 = p.y; b.v.y -= 9.8 * h; b.v.multiplyScalar(1 - DRAG * h * b.v.length()); p.addScaledVector(b.v, h);
      for (const R of this.rims) { const dx = p.x - R.x, dz = p.z - R.z, e = Math.hypot(dx, dz); if (e > 1.4 || p.y < 2.4 || p.y > 4.4) continue;
        const out = dx * R.d[0] + dz * R.d[1], side = dx * R.r.x + dz * R.r.z, bx = clamp(side, -.9, .9), by = clamp(p.y, 2.85, 4.05), bz = clamp(out, -.36, -.32), N = new V3().addScaledVector(new V3(R.d[0], 0, R.d[1]), out - bz).addScaledVector(R.r, side - bx).addScaledVector(UP, p.y - by), l = N.length(); if (l < BALL && l > 1e-6) { N.multiplyScalar(1 / l); p.addScaledVector(N, BALL - l); const v = this.hit(b, N, .62, .3); if (v > .4) { b.clean = false; G.sound.boom(clamp(v * .02, .02, .12)); } }
        const f = e || 1e-5, q = new V3(dx - dx / f * RIM, p.y - HIGH, dz - dz / f * RIM), m = q.length(); if (m < BALL + TUBE && !(b.dunk && b.t < .2)) { q.multiplyScalar(1 / (m || 1)); p.addScaledVector(q, BALL + TUBE - m); const v = this.hit(b, q, .5, .45); if (v > .25) { b.clean = false; R.shake = Math.min(1, v * .15); const s = R.net.userData.v; s.vx += (Math.random() - .5) * v * .1; s.vz += (Math.random() - .5) * v * .1; s.on = 1; if (G.time - (b.clk || 0) > .06) { b.clk = G.time; G.sound.tone(330 + Math.random() * 40, .16, 0, clamp(v * .02, .015, .07), 'square'); G.sound.tone(1180, .09, 0, clamp(v * .008, .006, .03), 'triangle'); } } }
        const s = R.net.userData.v; if (e < RIM - .02 && y0 >= HIGH && p.y < HIGH && b.v.y < 0) { b.in = true; s.vu = Math.min(5, -b.v.y); s.on = 1; if (b.R || b.far) this.score(b); }
        if (b.in && e < RIM && p.y < HIGH && p.y > HIGH - .5) { const k0 = Math.exp(-h * (b.dunk ? 3 : 9)); b.v.x = b.v.x * k0 - dx * 30 * h; b.v.z = b.v.z * k0 - dz * 30 * h; if (b.v.y < -3 && !b.dunk) b.v.y *= Math.exp(-h * 5); s.ball = { x: dx * .7, y: p.y - HIGH, z: dz * .7 }; b.netted = s; s.vx += b.v.x * h * 6; s.vz += b.v.z * h * 6; } else if (b.netted === s) { s.ball = null; b.netted = null; } }
      if (p.y < BALL) { p.y = BALL; const v = this.hit(b, UP, b.v.y < -.5 ? .74 : 0, .5); if (v > .7) G.sound.boom(clamp(v * .012, .01, .07)); if (!b.down) { b.down = 1; if (b.R && !b.counted) { this.n.run = 0; if (this.hot) { this.hot = false; } } b.R2 = b.R; } if (v < .5) { b.v.x *= Math.exp(-h * .55); b.v.z *= Math.exp(-h * .55); b.w.set(b.v.z / BALL, 0, -b.v.x / BALL); } }
      if (this.wall) this.wall(b);
    }
    const w = b.w.length(); if (w > .01) b.m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(b.w.clone().multiplyScalar(1 / w), w * dt)); const m = this.me, d = Math.hypot(m.x - p.x, m.z - p.z);
    // practice partner: a shot that has bounced twice or so comes back to you
    if (b.R2 && b.t > 1.6 && p.y < .5 && G.state === 'foot' && !this.held && this.inside(m.x, m.z, 3)) { if (d > 1.1 && d < 16 && b.back < 4) { b.back += dt; const v = clamp(d * 1.1, 1.6, 5.2), e = 1 - Math.exp(-dt * 3); b.v.x += ((m.x - p.x) / d * v - b.v.x) * e; b.v.z += ((m.z - p.z) / d * v - b.v.z) * e; } else if (d <= 1.1) { b.v.x *= Math.exp(-dt * 8); b.v.z *= Math.exp(-dt * 8); } }
    if (Math.hypot(b.v.x, b.v.z) < .05 && p.y < BALL + .01 && Math.abs(b.v.y) < .2) { b.rest += dt; if (b.rest > .3) { b.live = false; b.R2 = null; } } else b.rest = 0; if (Math.hypot(p.x - this.mid[0], p.z - this.mid[1]) > this.far || !Number.isFinite(p.x + p.y + p.z)) { b.live = false; b.R2 = null; b.v.set(0, 0, 0); p.set(this.mid[0], BALL, this.mid[1]); }
  }
  flame(p) { let f = this.fires.find(q => q.t <= 0); if (!f) { if (this.fires.length > 26) return; if (!this.fmat) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,235,170,.9)'); r.addColorStop(.35, 'rgba(255,140,30,.55)'); r.addColorStop(1, 'rgba(200,30,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); this.fmat = new THREE.CanvasTexture(c); } const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.fmat, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); this.o.add(o); f = { o, t: 0 }; this.fires.push(f); } f.t = .42; f.o.position.copy(p).add(new V3((Math.random() - .5) * .08, 0, (Math.random() - .5) * .08)); }

  // ---------- every frame ----------
  // What E does right now, or nothing.
  near(m) {
    if (this.jam) return null; if (this.shot) return this.shot.go ? null : [() => this.release(), 'Let it fly']; if (this.held) return this.inside(m.x, m.z, 1.5) || this.rim()[0] < 11 ? [() => this.press(), this.canDunk() ? 'Dunk' : this.rim()[0] > LINE ? 'Shoot a three' : 'Shoot'] : [() => this.drop(), 'Drop the ball'];
    const b = this.balls.filter(q => q.p.y < 1.7 && !(q.live && q.t < .7)).map(q => [Math.hypot(q.p.x - m.x, q.p.z - m.z), q]).sort((a, c) => a[0] - c[0])[0]; if (b && b[0] < 1.9) return [() => this.take(b[1]), 'Pick up the ball']; if (this.clock && !this.time && Math.hypot(this.clock[0] - m.x, this.clock[1] - m.z) < 1.5) return [() => this.start(), 'Start the one-minute game']; return null;
  }
  get busy() { return !!this.held || this.balls.some(b => b.live && b.R2) || !!this.shot; }
  marks() { const m = this.me; if (this.held) return []; const b = this.balls.map(q => [Math.hypot(q.p.x - m.x, q.p.z - m.z), q]).sort((a, c) => a[0] - c[0])[0]; return b && b[0] < 30 ? [{ x: b[1].p.x, z: b[1].p.z, y: b[1].p.y + .6, t: 'Ball' }] : []; }
  update(dt, ok) {
    const G = this.G, m = this.me, c = G.cam.position; this.dt = dt; this.o.visible = this.on() && Math.hypot(this.mid[0] - c.x, this.mid[1] - c.z) < 150; if ((this.held || this.shot || this.jam) && !ok) this.held ? this.drop() : this.free(); if (ok) this.walkOff(); if (!this.o.visible) return; this.y = 0;
    if (this.held && !this.shot && !this.jam) this.beat = (this.beat + dt * (1.45 + clamp(Math.hypot(m.vx, m.vz) / 4) * .45)) % 1; if (this.jam) this.jamTick(dt);
    if (this.shot) { const s = this.shot; if (!s.go) { s.t += dt / 1.05; m.solo.t = .1 + clamp(s.t / .74) * .72 + Math.max(0, s.t - .74) * .25; if (s.t > 1) this.release(true); } else if (!s.gone) { m.solo.t = Math.min(.82, m.solo.t + dt * 3.4); if (s.t0 > .82) m.solo.t = s.t0; if (m.solo.t >= .8) this.loose(); } else { m.solo.t += dt; if (m.solo.t > 1.3) this.free(); } }
    if (this.y) m.root.position.y += this.y; for (const b of this.balls) if (b.live) this.fly(b, dt); for (const R of this.rims) sway(R.net, Math.min(dt, .03)); for (const f of this.fires) { f.t -= dt; f.o.visible = f.t > 0; if (f.t > 0) { f.o.position.y += dt * .5; f.o.scale.setScalar(.34 * (f.t / .42) + .05); } } this.tickClock(dt); this.meter();
  }
  meter() { const on = this.shot && !this.shot.go; let e = this.bar; if (!e) { if (!on) return; e = this.bar = document.createElement('div'); e.id = 'meter'; e.append(document.createElement('i'), document.createElement('b')); document.body.append(e); } e.hidden = !on; if (!on) return; const [g, w] = this.window(); e.firstChild.style.cssText = `left:${(g - w) * 100}%;width:${w * 200}%`; e.lastChild.style.left = clamp(this.shot.t) * 100 + '%'; }
}

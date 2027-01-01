// Basketball. One set of rules for every court in town: a ball that spins, rims that bounce it, nets that move, and dunks that are easy.
import * as THREE from 'three';
import { Kit } from './models.js';
import { clamp, damp, wrapAngle } from './util.js';
import { k } from './steps.js';
import { H } from './human.js';
import { Baller, MOVES, DUNKS, loadMoves, hasMoves } from './baller.js';
import { Regular } from './regular.js';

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
  constructor(G, { rims, mid, inside, balls = 1, reach = 21, chain = true, clock, alone = false, on = () => true }) {
    this.alone = alone;
    this.G = G; this.rims = rims; this.mid = mid; this.inside = inside; this.far = reach; this.chain = chain; this.on = on; this.clock = clock; this.o = new THREE.Group(); G.scene.add(this.o); const geo = new THREE.SphereGeometry(BALL, 40, 28);
    this.balls = Array.from({ length: balls }, (_, i) => { const m = new THREE.Mesh(geo, skin()), a = i * 2.4; m.castShadow = true; m.position.set(mid[0] + (i ? Math.cos(a) * (1 + i * .5) : 0), BALL, mid[1] + (i ? Math.sin(a) * (1 + i * .5) : 0)); m.rotation.set(1 + i, 2 * i, .4); this.o.add(m); return { m, p: m.position, v: new V3(), w: new V3(), live: false, rest: 0 }; });
    for (const R of rims) { R.net = net(chain ? 0xb9bec2 : 0xf2f1ea, chain); R.net.position.set(R.x, HIGH, R.z); this.o.add(R.net); R.r = new V3(-R.d[1], 0, R.d[0]); }
    this.n = { shots: 0, made: 0, run: 0, threes: 0, dunks: 0 }; this.you = null; this.fires = [];
  }
  dispose() { this.seen = null; this.drop(); this.o.removeFromParent(); this.bar?.remove(); this.pal?.dispose(); this.board?.remove(); }
  get me() { return this.G.me; }
  rim(m = this.me) { return this.rims.map(r => [Math.hypot(r.x - m.x, r.z - m.z), r]).sort((a, b) => a[0] - b[0])[0]; }
  get has() { return !!(this.you?.ball || this.you?.mo); }
  get held() { return this.you?.ball || null; }
  get shot() { const o = this.you?.mo; return o && !o.shot ? o : null; }
  get jam() { const o = this.you?.mo; return o?.name === 'dunk' ? o : null; }
  thump(who) { const c = this.G.cam.position, d = Math.hypot(who.m.x - c.x, who.m.z - c.z); this.G.sound.boom(.05 / (1 + d * .12)); }

  // ---------- you with the ball ----------
  take(b) {
    this.glad = false; this.cheerAt = 0;
    const G = this.G, m = this.me; if (this.you?.m !== m) this.you = new Baller(this, m); this.you.take(b); if (!this.seen) this.seen = { v3: G.view3 }; G.view3 = true; this.seen.id = G.views?.now.foot; this.wait = true; this.aimT = 0; document.body.dataset.ball = 1;
    if (!this.told) { this.told = 1; G.hint(k('Hold [E] or the mouse to shoot. Let go in the green', 'Hold Shoot. Let go in the green')(), 7); } else if (this.told === 1 && this.n.shots > 1) { this.told = 2; G.hint(k('Run at the hoop with [Shift] and shoot: that is a dunk', 'Push the stick all the way at the hoop and shoot: that is a dunk')(), 7); } else if (this.told === 2 && this.n.shots > 3) { this.told = 3; G.hint(k('[Q] switches hands. [F] does a trick', 'Tap Switch to change hands')(), 7); } else if (this.told === 3 && this.n.dunks) { this.told = 4; G.hint(k('Press [F] on the way up for your own signature dunk', 'Tap Trick on the way up for your own signature dunk')(), 7); }
  }
  free() { const y = this.you, o = y?.mo; if (!y) return; y.stop(); y.done(); if (this.glad && o?.shot) this.cheerAt = this.G.time + .12; else this.glad = false; this.run = null; delete document.body.dataset.ball; if (this.G.focus?.hoop) this.G.focus = null; if (this.bar) this.bar.hidden = true; }
  // You see yourself for as long as you are on the court, between shots too. Your own view comes back when you walk off,
  // unless you picked another one while you played.
  walkOff() { const s = this.seen, G = this.G; if (!s || this.has || this.inside(this.me.x, this.me.z, 1.5)) return; this.seen = null; if (G.views?.now.foot === s.id) G.view3 = s.v3; }
  drop() { const b = this.you?.lose(); this.free(); if (!b) return; b.live = true; b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.t = 0; }
  // A player who has to turn around plants first and then runs, so nobody glides backward.
  pace(I) { const a = this.go2 ? Math.abs(wrapAngle(this.go2.a - this.me.yaw)) : 0; return this.you.mo ? 0 : (I.run || this.run ? 4.7 : 2.9) * (1 - .8 * smooth(.9, 2.2, a)); }
  get wide() { return this.has ? this.G.room ? 1.5 : 1.3 : 0; }
  // Which way you face: always where you are headed, also toward the camera. The basket when you stand still.
  facing(dt) {
    const y = this.you, m = this.me; if (y?.joy) { const c = this.G.cam.position; return m.yaw + wrapAngle(Math.atan2(c.x - m.x, c.z - m.z) - m.yaw) * (1 - Math.exp(-dt * 5)); } if (!y || !this.has) return null; if (y.turn !== null && y.mo) return y.turn; const R = this.rim()[1], to = Math.atan2(R.x - m.x, R.z - m.z), sp = Math.hypot(m.vx, m.vz), g = this.go2; if (g) this.went = { a: g.a, t: .3 }; else if (this.went && (this.went.t -= dt) <= 0) this.went = null;
    const f = g ? g.a : this.went ? this.went.a : sp > .9 ? Math.atan2(m.vx, m.vz) : to; let d = wrapAngle(f - m.yaw); if (Math.abs(d) > 2.5 && this.spin) d = this.spin * (this.spin * d < 0 ? TAU - Math.abs(d) : Math.abs(d)); else this.spin = Math.sign(d); // a half turn keeps going the way it began
    return m.yaw + clamp(d * (1 - Math.exp(-dt * 11)), -9.5 * dt, 9.5 * dt);
  }
  // What the body does when you shoot depends on where you are and where you are going, like the real game.
  pick(wx, wz, run, m = this.me) {
    const [d, R] = this.rim(m), ux = (R.x - m.x) / (d || 1), uz = (R.z - m.z) / (d || 1), f = wx * ux + wz * uz, s = Math.abs(wx * uz - wz * ux), v = m.vx * ux + m.vz * uz, sp = Math.hypot(m.vx, m.vz), out = (m.x - R.x) * R.d[0] + (m.z - R.z) * R.d[1], front = out > d * .25 || d < 1, go = v > 1.9 && v > sp * .5;
    if (d < 7.2 && (go || d < 2.6 && run && f > -.3)) return run ? 'dunk' : s > .55 && front ? 'euro' : 'lay'; if (!front && d < 4) return 'lay';
    if (f < -.35) return d > 4.8 && sp > .8 ? 'back' : 'fade'; if (s > .6 && d > 1.5 && d < 4.8) return 'hook'; if (d < 2.1) return sp < 1 && Math.hypot(wx, wz) < .3 ? 'drop' : 'lay'; if (sp < .5 && d > 4 && d < 4.9 && out > d * .96) return 'set'; return 'jump';
  }
  window(o) { return clamp(.105 - o.d * .004, .05, .095) * (this.hot ? 1.5 : 1) * (this.me.sure ? 1.6 : 1); }
  steer(I) {
    const y = this.you, m = this.me, G = this.G, dt = G.dt || .016; if (y && !this.has) { const go = Math.hypot(I.moveX, I.moveY) > .2; if (this.cheerAt && G.time > this.cheerAt) { this.cheerAt = 0; if (this.glad && !go) y.cheer(); this.glad = false; } if (y.party(dt, go)) m.vx = m.vz = 0; } if (!y || !this.has) return; const down = !!(I.k.KeyE || I.k.Enter || I.mouse || I.btn.shoot || I.btn.spray), hit = down && !this.was; this.was = down; I.spray = I.sprayHit = false; if (!down) this.wait = false;
    const c = Math.cos(G.yaw), s = Math.sin(G.yaw); let wx = -c * I.moveX + s * I.moveY, wz = s * I.moveX + c * I.moveY; const l = Math.hypot(wx, wz); if (l > 1) { wx /= l; wz /= l; } this.fast = I.run || !!this.run; this.go2 = l > .15 && !y.mo ? { a: Math.atan2(wx, wz) } : null; const [d, R] = this.rim(), to = Math.atan2(R.x - m.x, R.z - m.z);
    if (Math.abs(I.lookX) + Math.abs(I.lookY) > .003) this.aimT = G.time; if (G.time - (this.aimT || 0) > 1.1 && d > .6 && this.inside(m.x, m.z, 2)) { G.yaw += wrapAngle(to - G.yaw) * (1 - Math.exp(-dt * (y.mo ? 3 : 1.5) * clamp(d / 3))); G.pitch = damp(G.pitch, clamp(.2 - d * .016, -.02, .17), 2.2, dt); }
    if ((this.run || y.mo?.name === 'dunk' && !y.mo.chosen) && I.hit('psi-')) this.sig = true;
    if (y.mo) { I.moveX = I.moveY = 0; this.play(y, dt, { down, hit, wx, wz, l, R }); return; }
    if (this.run) { this.chase(I, dt); return; }
    if (I.hit('pat+') || I.hit('pat-')) { if (y.cross()) G.sound.boom(.04); } if (I.hit('psi-')) y.eight() || y.cross();
    if (hit && !this.wait && y.got >= 1) { const name = this.pick(wx, wz, I.run); this.pressT = 0; if (MOVES[name].in) this.goIn(name, d, R); else this.begin(name, R); if (y.mo) { I.moveX = I.moveY = 0; } return; } y.dribble(dt);
  }
  begin(name, R) { const y = this.you, o = y.start(name, R); o.far = o.d; o.tap = 0; o.held = 0; if (name === 'dunk') { o.style = 'one'; this.side(o); } return o; }
  // Layups and dunks begin a few steps out. From farther away you keep running until the steps fit.
  goIn(name, d, R) {
    const m = this.me, a = Math.atan2(m.x - R.x, m.z - R.z), q = Math.atan2(R.d[0], R.d[1]), w = wrapAngle(a - q), off = clamp(w, -1.2, 1.2), L = (H.clips[MOVES[name].k].x.rim[1] + (name === 'dunk' ? 1.5 : .25)) * this.you.tall; if (Math.abs(w) < 1.3 && d < L) { this.begin(name, R); return; } const r = Math.abs(w) < 1.3 ? L - .2 : 2.4; this.run = { name, R, t: 0, r, x: R.x + Math.sin(q + off) * r, z: R.z + Math.cos(q + off) * r };
  }
  chase(I, dt) { const r = this.run, m = this.me, G = this.G, dx = r.x - m.x, dz = r.z - m.z, l = Math.hypot(dx, dz) || 1, c = Math.cos(G.yaw), s = Math.sin(G.yaw), x = dx / l, z = dz / l; I.moveX = -c * x + s * z; I.moveY = s * x + c * z; I.run = r.name === 'dunk' || l > 2; this.go2 = { a: Math.atan2(x, z) }; this.you.dribble(dt); r.t += dt; if (l < .35 || Math.hypot(r.R.x - m.x, r.R.z - m.z) < r.r && r.r > 2.5 || r.t > 2.5) { this.run = null; this.begin(r.name, r.R); } }
  // The camera steps to the side for a dunk.
  side(o) {
    const G = this.G, R = o.R, m = this.me, a = Math.atan2(m.x - R.x, m.z - R.z), q = Math.atan2(R.d[0], R.d[1]), e = wrapAngle(a - q) > 0 ? -1 : 1, W = q + e * 1.02, r = G.portrait ? 5.4 : 4.7; G.focus = { hoop: 1, me: 1, pos: new V3(R.x + Math.sin(W) * r, 1.25, R.z + Math.cos(W) * r), look: new V3(R.x + R.d[0] * .7, 2.05, R.z + R.d[1] * .7), fov: G.portrait ? 74 : 56 }; if (this.blocked?.(G.focus.pos)) G.focus = { hoop: 1, me: 1, pos: new V3(R.x + R.d[0] * 4.8 + R.r.x * e * 1.6, 1.3, R.z + R.d[1] * 4.8 + R.r.z * e * 1.6), look: G.focus.look, fov: G.focus.fov };
  }
  play(y, dt, I) {
    const o = y.mo, G = this.G; if (o.name === 'dunk' && !o.chosen && o.t > o.M.tk - .16) { o.chosen = 1; o.style = this.flair(o, I.wx, I.wz); }
    const timed = !o.M.in; if (timed && !o.shot) { const now = o.t - o.hit, w = this.window(o); o.held += dt; // hold and let go, or tap twice
      if (o.err === undefined) { if (o.tap ? I.hit : !I.down) { if (!o.tap && o.held < .2) o.tap = 1; else { o.err = o.late ? now + o.late : now; } } else if (now > -.035) { o.wait = 1; o.late = (o.late || 0) + dt; if (o.late > .26) o.err = .3; } }
      if (o.err !== undefined) { o.wait = 0; if (!o.told) { o.told = 1; const a = Math.abs(o.err); this.word(a < w * .45 ? 'Perfect' : a < w ? 'Good' : o.err < 0 ? a < w * 2 ? 'A little early' : 'Too early' : a < w * 2 ? 'A little late' : 'Too late', a < w); } } }
    const say = y.step(dt, I.down); if (o.shot && !o.down2 && o.name === 'dunk' && o.fell && o.t > y.land) { o.down2 = 1; G.sound.boom(.09); G.shake = Math.max(G.shake || 0, .08); if (G.focus?.hoop) G.focus = null; } if (say === 'hit') this.out = o; else if (say === 'end' || o.shot && o.t > y.land + (this.glad ? .4 : .22) && (I.l > .3 || this.glad && o.name === 'dunk')) this.free();
  }
  // Everybody has a dunk of their own. Ask for it with the trick key on the way up, or get on fire.
  get own() { const m = this.me; if (m.sure) return say(['clear', 'twister', 'flip', 'glide']); return m.kind === 'firefighter' ? 'flip' : m === this.G.cop ? 'twister' : this.G.role === 'fire' ? 'flip' : 'clear'; }
  flair(o, wx, wz) { if (this.sig || this.hot) { const mine = this.sig; this.sig = false; return this.last = mine ? this.own : say(['flip', 'twister', 'clear', 'glide'].filter(q => q !== this.last)); } const ux = Math.sin(o.th), uz = Math.cos(o.th), f = wx * ux + wz * uz, s = Math.abs(wx * uz - wz * ux), L = f < -.4 ? ['rev'] : s > .65 ? ['spin'] : ['two', 'one', 'mill'].filter(q => q !== this.last); return this.last = say(L); }
  // The ball leaves the hand. Everybody's shots go through here.
  launch(y, o) {
    const G = this.G, b = y.lose(), R = o.R, mine = y === this.you; if (!b) return; b.p.copy(y.at).setY(y.at.y + y.m.root.position.y); this.go(b, R, o.d, y); if (o.name === 'dunk') { b.p.set(R.x, HIGH - .02, R.z); b.v.set(-R.d[0] * .1, -6.2, -R.d[1] * .1); b.w.set(4, 0, 2); b.dunk = o.style || 'one'; b.in = true; if (mine) this.score(b); else { b.counted = true; y.brain?.made(b); } R.net.userData.v.vu = 4; R.net.userData.v.on = 1; const q = mine ? 1 : .35; G.sound.boom(.32 * q); G.sound.tone(190, .18, 0, .09 * q, 'square'); if (mine) G.shake = .3; R.shake = 1; return; }
    const r = () => Math.random() + Math.random() - 1, w = this.window(o), e = o.err ?? 0, a0 = Math.abs(e), ok = o.M.in ? Math.random() < .95 : a0 < w, near = o.M.in || a0 < w * 2, sg = Math.sign(e) || 1, from = b.p, ux = R.x - from.x, uz = R.z - from.z, D = Math.hypot(ux, uz) || .01; b.shot = o.name; b.perfect = !o.M.in && a0 < w * .45;
    const over = ok ? .015 + r() * (b.perfect ? .012 : .035) : near ? sg * (.13 + Math.random() * .08) : sg * (.2 + Math.min(.75, a0 * 1.9)) + r() * .08, lat = r() * (ok ? .025 : .08 + D * .012), T = Math.max(.02, D + over), yaw = Math.atan2(ux, uz) + lat / Math.max(1, D); let vx, vy;
    if (D < 2.4) { const g = 9.8, edge = RIM + BALL + .02; for (let add = .24 + D * .14; add < 1.5; add += .06) { const top = Math.max(HIGH, from.y) + add; vy = Math.sqrt(2 * g * (top - from.y)); vx = T / (vy / g + Math.sqrt(2 * (top - HIGH) / g)); const t = (D - edge) / vx; if (D <= edge || from.y + vy * t - g / 2 * t * t > HIGH + BALL + .03) break; } b.soft = ok && D < .75 ? 1 : 0; } // up over the front of the rim, then down through it
     else { const a = clamp(1.0 - D * .012, .82, 1.0), v = speed(T, a, HIGH - from.y); vx = Math.cos(a) * v; vy = Math.sin(a) * v; }
    b.v.set(Math.sin(yaw) * vx, vy, Math.cos(yaw) * vx); b.w.copy(new V3(-Math.cos(yaw), 0, Math.sin(yaw))).multiplyScalar(o.M.in ? 4 : 14); if (mine) G.sound.swish(.02, 1800, .12);
  }
  go(b, R, d, by) { Object.assign(b, { live: true, t: 0, R, far: d, in: false, clean: true, down: 0, back: 0, rest: 0, counted: false, dunk: false, perfect: false, soft: 0, by }); if (by === this.you) this.n.shots++; }

  // ---------- counting ----------
  score(b) {
    if (b.counted) return; b.counted = true; if (b.by && b.by !== this.you) { b.by.brain?.made(b); this.G.sound.swish(.05, this.chain ? 3600 : 5600); return; } const G = this.G, n = this.n, H = store.get(), three = b.far > LINE, pts = three ? 3 : 2; n.made++; n.run++; H.made++; if (three) n.threes++; this.pal?.saw(); if (b.dunk) n.dunks++; const top = n.run > H.best; if (top) H.best = n.run; this.glad = n.run % 3 === 0 || ['flip', 'twister', 'clear', 'glide'].includes(b.dunk) || three && b.perfect; if (this.time) this.pts = (this.pts || 0) + pts; store.set(H); G.sound.swish(this.chain ? .16 : .13, this.chain ? 3600 : 5600); if (this.chain) for (let i = 0; i < 4; i++) G.sound.tone(2200 + Math.random() * 1500, .05, i * .035, .012, 'triangle'); if (!b.dunk && b.clean) G.sound.tone(1320, .07, .05, .03, 'triangle');
    const what = b.dunk ? { one: 'One-hand dunk!', two: 'Two-hand jam!', spin: 'Full spin dunk!', mill: 'Windmill!', rev: 'Reverse jam!', flip: 'BACKDRAFT! Front flip!', twister: 'CODE THREE! Spins for days!', clear: 'CLEAR! What a shock!', glide: 'Free flight! Who cleared that for takeoff?' }[b.dunk] : b.shot === 'euro' ? 'Smooth two-step!' : b.shot === 'lay' ? 'Layup, good!' : b.shot === 'drop' ? 'Spun past nobody, and in!' : b.shot === 'hook' ? 'Sky hook!' : !three && b.shot === 'fade' ? 'Fadeaway, good!' : three ? b.clean ? 'Swish! From way out!' : 'Three! It rolled in!' : b.clean ? say(['Swish!', 'All net!', 'Nothing but net!']) : say(['Off the rim and in!', 'Lucky bounce!', 'It fell!']); G.hint(`${what} ${n.made} of ${n.shots}. In a row: ${n.run}${top && n.run > 2 ? ', your best yet' : ''}`, 3);
    if (n.run === 3) { this.hot = true; G.after(.9, () => G.radio(say(['Fire Chief', 'Police Chief']), 'You are on fire. The basketball kind. Keep shooting, the green just got bigger.')); [440, 660, 880].forEach((f, i) => G.sound.tone(f, .12, i * .08, .06, 'sawtooth')); } if (n.run === 5) G.after(1.6, () => G.radio('Somebody’s grandma', 'I had a jump shot like that once. Then I had four boys.')); if (n.run === 10) G.after(1.6, () => G.radio('Fire Chief', 'I can see you from the road, you know. ...Do that again.'));
  }
  start() { this.time = 60; this.pts = 0; this.n.run = 0; this.hot = false; this.G.sound.page(); this.G.hint('One minute. Threes count three, everything else counts two. Go!', 4); }
  tickClock(dt) { if (!this.time) return; const was = this.time; this.time = Math.max(0, this.time - dt); if (!this.board) { const e = this.board = document.createElement('div'); e.id = 'hoopClock'; e.append(document.createElement('b'), document.createElement('span')); document.body.append(e); } this.board.hidden = !this.time; this.board.firstChild.textContent = Math.ceil(this.time); this.board.lastChild.textContent = `${this.pts} points`; if (this.time < 5 && Math.ceil(was) !== Math.ceil(this.time)) this.G.sound.tone(880, .08, 0, .05); if (!this.time) { const H = store.get(), top = this.pts > H.clock; if (top) { H.clock = this.pts; store.set(H); } this.G.sound.page(); this.G.hint(`Time! ${this.pts} points.${top ? ' That is your best minute yet.' : ` Your best minute is ${H.clock}.`}`, 8); } }

  // ---------- the ball in the air ----------
  hit(b, n, bounce, grip) { // n points from the thing that was hit to the ball. Spin and slide trade places, which is what makes a ball roll around the rim.
    const vn = b.v.dot(n); if (vn >= 0) return 0; const r = n.clone().multiplyScalar(-BALL), s = b.v.clone().addScaledVector(n, -vn).add(new V3().crossVectors(b.w, r)), l = s.length(), J = Math.min(.4 * l, grip * (1 + bounce) * -vn); b.v.addScaledVector(n, -(1 + bounce) * vn); if (l > 1e-4) { s.multiplyScalar(-J / l); b.v.add(s); b.w.add(new V3().crossVectors(r, s).multiplyScalar(1.5 / (BALL * BALL))); } return -vn;
  }
  fly(b, dt) {
    const G = this.G, p = b.p, n = Math.max(1, Math.ceil(dt * 420)), h = dt / n; if (this.hot && b.t < 3 && b.R && !b.dunk) this.flame(p); b.t = (b.t || 0) + dt;
    for (let i = 0; i < n; i++) {
      const y0 = p.y; b.v.y -= 9.8 * h; b.v.multiplyScalar(1 - DRAG * h * b.v.length()); p.addScaledVector(b.v, h);
      for (const R of this.rims) { const dx = p.x - R.x, dz = p.z - R.z, e = Math.hypot(dx, dz); if (e > 1.4 || p.y < 2.4 || p.y > 4.4) continue;
        const out = dx * R.d[0] + dz * R.d[1], side = dx * R.r.x + dz * R.r.z, bx = clamp(side, -.9, .9), by = clamp(p.y, 2.85, 4.05), bz = clamp(out, -.36, -.32), N = new V3().addScaledVector(new V3(R.d[0], 0, R.d[1]), out - bz).addScaledVector(R.r, side - bx).addScaledVector(UP, p.y - by), l = N.length(); if (l < BALL && l > 1e-6) { N.multiplyScalar(1 / l); p.addScaledVector(N, BALL - l); const v = this.hit(b, N, .62, .3); if (v > .4) { b.clean = false; G.sound.boom(clamp(v * .02, .02, .12)); } }
        const f = e || 1e-5, q = new V3(dx - dx / f * RIM, p.y - HIGH, dz - dz / f * RIM), m = q.length(); if (m < BALL + TUBE && !(b.dunk && b.t < .2) && !(b.soft && b.v.y > 0)) { q.multiplyScalar(1 / (m || 1)); p.addScaledVector(q, BALL + TUBE - m); const v = this.hit(b, q, .5, .45); if (v > .25) { b.clean = false; R.shake = Math.min(1, v * .15); const s = R.net.userData.v; s.vx += (Math.random() - .5) * v * .1; s.vz += (Math.random() - .5) * v * .1; s.on = 1; if (G.time - (b.clk || 0) > .06) { b.clk = G.time; G.sound.tone(330 + Math.random() * 40, .16, 0, clamp(v * .02, .015, .07), 'square'); G.sound.tone(1180, .09, 0, clamp(v * .008, .006, .03), 'triangle'); } } }
        const s = R.net.userData.v; if (e < RIM - .02 && y0 >= HIGH && p.y < HIGH && b.v.y < 0) { b.in = true; s.vu = Math.min(5, -b.v.y); s.on = 1; if (b.R || b.far) this.score(b); }
        if (b.in && e < RIM && p.y < HIGH && p.y > HIGH - .5) { const k0 = Math.exp(-h * (b.dunk ? 3 : 9)); b.v.x = b.v.x * k0 - dx * 30 * h; b.v.z = b.v.z * k0 - dz * 30 * h; if (b.v.y < -3 && !b.dunk) b.v.y *= Math.exp(-h * 5); s.ball = { x: dx * .7, y: p.y - HIGH, z: dz * .7 }; b.netted = s; s.vx += b.v.x * h * 6; s.vz += b.v.z * h * 6; } else if (b.netted === s) { s.ball = null; b.netted = null; } }
      if (p.y < BALL) { p.y = BALL; const v = this.hit(b, UP, b.v.y < -.5 ? .74 : 0, .5); if (v > .7) G.sound.boom(clamp(v * .012, .01, .07)); if (!b.down) { b.down = 1; if (b.R && !b.counted && b.by === this.you) { this.n.run = 0; if (this.hot) { this.hot = false; } } b.R2 = b.R; } if (v < .5) { b.v.x *= Math.exp(-h * .55); b.v.z *= Math.exp(-h * .55); b.w.set(b.v.z / BALL, 0, -b.v.x / BALL); } }
      if (this.wall) this.wall(b);
    }
    const w = b.w.length(); if (w > .01) b.m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(b.w.clone().multiplyScalar(1 / w), w * dt)); const pal = b.by && b.by !== this.you, m = pal ? b.by.m : this.me, d = Math.hypot(m.x - p.x, m.z - p.z);
    // practice partner: a shot that has bounced twice or so comes back to you
    if (b.R2 && b.t > 1.6 && p.y < .5 && (pal ? !b.by.ball : G.state === 'foot' && !this.held) && this.inside(m.x, m.z, 3)) { if (d > 1.1 && d < 16 && b.back < 4) { b.back += dt; const v = clamp(d * 1.1, 1.6, 5.2), e = 1 - Math.exp(-dt * 3); b.v.x += ((m.x - p.x) / d * v - b.v.x) * e; b.v.z += ((m.z - p.z) / d * v - b.v.z) * e; } else if (d <= 1.1) { b.v.x *= Math.exp(-dt * 8); b.v.z *= Math.exp(-dt * 8); } }
    if (Math.hypot(b.v.x, b.v.z) < .05 && p.y < BALL + .01 && Math.abs(b.v.y) < .2) { b.rest += dt; if (b.rest > .3) { b.live = false; b.R2 = null; } } else b.rest = 0; if (Math.hypot(p.x - this.mid[0], p.z - this.mid[1]) > this.far || !Number.isFinite(p.x + p.y + p.z)) { b.live = false; b.R2 = null; b.v.set(0, 0, 0); p.set(this.mid[0], BALL, this.mid[1]); }
  }
  flame(p) { let f = this.fires.find(q => q.t <= 0); if (!f) { if (this.fires.length > 26) return; if (!this.fmat) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,235,170,.9)'); r.addColorStop(.35, 'rgba(255,140,30,.55)'); r.addColorStop(1, 'rgba(200,30,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); this.fmat = new THREE.CanvasTexture(c); } const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.fmat, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); this.o.add(o); f = { o, t: 0 }; this.fires.push(f); } f.t = .42; f.o.position.copy(p).add(new V3((Math.random() - .5) * .08, 0, (Math.random() - .5) * .08)); }

  // ---------- every frame ----------
  // What E does right now, or nothing.
  near(m) {
    if (this.has) { const o = this.you.mo, no = () => { }; if (!this.held) return null; if (o) return o.M.in ? null : [no, 'Let go in the green']; if (this.run) return null; if (!this.inside(m.x, m.z, 1.5) && this.rim()[0] > 11) return [() => this.drop(), 'Drop the ball']; const n = this.pick(Math.sin(m.yaw) * (this.fast ? 1 : 0), Math.cos(m.yaw) * (this.fast ? 1 : 0), this.fast); return [no, n === 'dunk' ? 'Dunk' : n === 'lay' || n === 'euro' ? 'Lay it up' : this.rim()[0] > LINE ? 'Hold to shoot a three' : 'Hold to shoot']; } if (!hasMoves()) return null;
    const b = this.balls.filter(q => q.p.y < 1.7 && !(q.live && q.t < .7) && !(q.by && q.by !== this.you)).map(q => [Math.hypot(q.p.x - m.x, q.p.z - m.z), q]).sort((a, c) => a[0] - c[0])[0]; if (b && b[0] < 1.9 && !m.solo) return [() => this.take(b[1]), 'Pick up the ball']; if (this.clock && !this.time && Math.hypot(this.clock[0] - m.x, this.clock[1] - m.z) < 1.5) return [() => this.start(), 'Start the one-minute game']; return null;
  }
  get busy() { return this.has || this.balls.some(b => b.live && b.R2 && b.by === this.you); }
  marks() { const m = this.me; if (this.held) return []; const b = this.balls.filter(q => !(q.by && q.by !== this.you)).map(q => [Math.hypot(q.p.x - m.x, q.p.z - m.z), q]).sort((a, c) => a[0] - c[0])[0]; const L = b && b[0] < 30 ? [{ x: b[1].p.x, z: b[1].p.z, y: b[1].p.y + .6, t: 'Ball' }] : []; if (this.clock && !this.time && Math.hypot(this.clock[0] - m.x, this.clock[1] - m.z) < 14) L.push({ x: this.clock[0], z: this.clock[1], y: 1.9, t: 'One-minute game' }); return L; }
  update(dt, ok) {
    const G = this.G, m = this.me, c = G.cam.position, far = Math.hypot(this.mid[0] - c.x, this.mid[1] - c.z); this.dt = dt; this.o.visible = this.on() && far < 150; if (this.has && !ok) this.drop(); if (ok) this.walkOff(); if (this.pal) this.pal.show(this.o.visible && far < 90); if (!this.o.visible) return; if (far < 90) loadMoves();
    const y = this.you; if (y && this.has) { if (y.lift) m.root.position.y += y.lift; if (this.out) { const o = this.out; this.out = null; this.launch(y, o); } else if (y.ball) this.carry(y, dt); } else this.out = null;
    if (hasMoves() && dt && (this.pal || !G.mobile && !this.alone)) { this.pal ||= new Regular(this); this.pal.update(dt); } if (ok && !this.has && this.seen && !m.solo && !this.cheerAt) { const b = this.balls.find(q => q.by === this.you && q.live && q.t > .9 && q.down && q.p.y < 1.3 && Math.hypot(q.p.x - m.x, q.p.z - m.z) < 1.05); if (b) this.take(b); } // your own ball comes back to your hands
    for (const b of this.balls) if (b.live) this.fly(b, dt); for (const R of this.rims) sway(R.net, Math.min(dt, .03)); for (const f of this.fires) { f.t -= dt; f.o.visible = f.t > 0; if (f.t > 0) { f.o.position.y += dt * .5; f.o.scale.setScalar(.34 * (f.t / .42) + .05); } } this.tickClock(dt); this.meter(dt);
  }
  // The ball is where the hands left it, and turns the way it moves.
  carry(y, dt) { const b = y.ball, p = b.p, x = p.x, z = p.z; p.copy(y.at); p.y += y.m.root.position.y; if (!dt) return; b.v.set((p.x - x) / dt, 0, (p.z - z) / dt); if (!y.mo && !y.trick) { const w = 3 * dt; b.m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new V3(Math.cos(y.m.yaw), 0, -Math.sin(y.m.yaw)), w)); } }
  // The shot meter stands next to you and fills from the bottom. The green part is where the ball should go.
  word(t, ok) { this.meter(0, true); this.said = .9; this.bar.lastChild.textContent = t; this.bar.classList.toggle('ok', !!ok); }
  meter(dt, make) {
    const o = this.you?.mo, on = o && !o.M.in && !o.shot; let e = this.bar; if (!e) { if (!on && !make) return; e = this.bar = document.createElement('div'); e.id = 'meter'; e.append(document.createElement('i'), document.createElement('b'), document.createElement('span')); document.body.append(e); } this.said = Math.max(0, (this.said || 0) - (dt || 0)); if (!this.said && !make) { e.lastChild.textContent = ''; e.classList.remove('ok'); } e.hidden = !on && !this.said && !make; if (e.hidden) return;
    const m = this.me, v = new V3(m.x, 1.5 + (m.up || 0), m.z).project(this.G.cam); e.style.left = clamp((v.x + 1) / 2 + Math.max(.055, 62 / innerWidth), .1, .86) * 100 + '%'; e.style.top = clamp((1 - v.y) / 2, .25, .68) * 100 + '%'; if (!on) return; const full = o.hit * 1.22, w = this.window(o); e.firstChild.style.cssText = `bottom:${(o.hit - w) / full * 100}%;height:${w * 2 / full * 100}%`; if (o.err === undefined) e.children[1].style.height = clamp((o.t + (o.late || 0)) / full) * 100 + '%';
  }
}

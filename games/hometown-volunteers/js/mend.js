// What a crash costs and who fixes it. Poles snap, signs fold over, sheet metal caves in where it was hit, and a yellow
// service truck from the (made up) truck stop puts the vehicle right in under ten seconds.
import * as THREE from 'three';
import { clamp, damp, inPoly, segDist, wrapAngle } from './util.js';
import { Engine } from './vehicles.js';
import { Person, stranger } from './person.js';
import { TRUCKSTOP } from './models.js';
import { LINES, pick } from './crashsay.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, UP = new V3(0, 1, 0), ONE = new V3(1, 1, 1), $ = id => document.getElementById(id), R = Math.random;
// Room to stand: no wall, tree or pole within r.
const room = (T, x, z, r) => !T.near(x, z).some(B => inPoly(B.poly, x, z) || B.poly.some((p, i) => segDist(x, z, p, B.poly[(i + 1) % B.poly.length]).d < r)) && !T.nearCircles(x, z).some(c => Math.hypot(c.x - x, c.z - z) < c.r + r);
const MEDIUM = 72, HEAVY = 42, NAME = 'Lug Nut Repair', RIDE = { fire: 'engine', ems: 'rescue truck', police: 'patrol car' };
// How fast a vehicle must go to snap a pole, and how much of its speed it keeps.
const SNAP = { engine: [3, .74], rescue: [4.2, .5], patrol: [5.2, .34] };

// Faster than this and a sign post shears off at the ground instead of folding over.
const SHEAR = 7.5, FLAT = 1.52, STUB = new THREE.CylinderGeometry(.03, .036, .2, 7).translate(0, .1, 0), turn = new Q4(), tilt = new Q4(), ZERO = new V3();

export class Mend {
  constructor(G) {
    this.G = G; this.down = []; this.bent = []; this.hurt = new Set(); this.job = null; this.told = -99; const T = G.town; this.signs = []; const S = G.stopSigns, N = G.nameSigns, m = new M4();
    // Three kinds of sign, one handle each: set(turn, moved) puts the sign there. yaw is the way its face looks.
    if (S) S.L.forEach((s, i) => this.signs.push({ x: s.x, z: s.z, yaw: s.yaw, set: (q, o = ZERO) => { for (const [I, y] of S.parts) { m.compose(new V3(0, y, 0).applyQuaternion(q).add(o).add(new V3(s.x, 0, s.z)), q.clone().multiply(new Q4().setFromAxisAngle(UP, s.yaw)), ONE); I.setMatrixAt(i, m); I.instanceMatrix.needsUpdate = true; } } }));
    if (N) { const P = N.g.attributes.position, O = P.array.slice(), v = new V3(); N.posts.forEach(([x, z], i) => { const mine = N.blades.map((b, k) => b.x === x && b.z === z ? k : -1).filter(k => k >= 0); this.signs.push({ x, z, yaw: N.blades[mine[0]]?.yaw || 0, set: (q, o = ZERO) => { N.pm.setMatrixAt(i, m.compose(new V3(x, 0, z).add(o), q, ONE)); N.pm.instanceMatrix.needsUpdate = true; for (const k of mine) for (let j = k * 8; j < k * 8 + 8; j++) { v.fromArray(O, j * 3); v.x -= x; v.z -= z; v.applyQuaternion(q).add(o); P.setXYZ(j, v.x + x, v.y, v.z + z); } P.needsUpdate = true; } }); }); }
    for (const g of T.nameposts || []) { const x = g.position.x, z = g.position.z; this.signs.push({ x, z, yaw: g.children[1]?.rotation.y || 0, set: (q, o = ZERO) => { g.position.set(x + o.x, o.y, z + o.z); g.quaternion.copy(q); g.updateMatrix(); } }); }
    this.steel = new THREE.MeshStandardMaterial({ color: 0x8d9296, metalness: .6, roughness: .45 }); this.said = {};
    this.poles = T.circles.filter(c => c.pole); this.wood = new THREE.MeshStandardMaterial({ color: 0x5d5046, roughness: 1 }); this.raw = new THREE.MeshStandardMaterial({ color: 0xc79a62, roughness: .95 });
  }
  reset() {
    const T = this.G.town; for (const p of this.down) this.raise(p); this.down.length = 0; this.said = {}; this.wire = 0; this.crewT = 0; void T;
    for (const s of this.bent) this.stand(s); this.bent.length = 0; for (const o of [...this.hurt]) this.whole(o); this.endJob(); this.shown = null;
  }

  stand(s) { s.a = s.to = 0; s.off = null; s.rest = false; s.stub?.removeFromParent(); s.stub = null; s.set(new Q4()); }
  raise(p) { const T = this.G.town; p.group.removeFromParent(); p.group.traverse(o => o.geometry?.dispose()); p.c.r = .2; p.c.pole.fall = null; T.poleMesh.setMatrixAt(p.i, p.m); T.poleMesh.instanceMatrix.needsUpdate = true; T.rewire(p.c.pole); }

  // ---------- who has something to say about it ----------
  tell(id, who) { const G = this.G, w = LINES[id].who; G.radio(who || (w === 'chief' ? G.role === 'police' ? 'Police Chief' : 'Fire Chief' : w), pick(id)); }
  // The chief hears about it now and then, not every time. Big crashes always get through. Nobody lectures in a chase.
  scold(id, fix, odds, gap) {
    const G = this.G, S = this.said; if (G.pd.S?.run || G.state !== 'drive') return; const n = S[id] = (S[id] || 0) + 1; if (G.time - (S.t ?? -99) < gap || (G.radioQ?.length || 0) > 2 || n > 1 && R() > odds) return;
    S.t = G.time; this.tell(id); if (fix && (id === 'chief_major' || (S.fix = (S.fix || 0) + 1) % 2)) this.tell(fix);
  }
  neighbor(x, z) { let b = null, bd = 45; for (const p of this.G.life?.cast || []) { if (!p.on) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } const n = b && (b.folk?.n || b.name); if (b) this.tell('neighbor_pole', n ? n.split(/,? /)[0] : 'Neighbor'); }
  // Crews do their work once you have moved on, so nothing pops up in front of you.
  crews() {
    const G = this.G, e = G.state === 'foot' ? G.me : G.eng, away = (x, z, t) => { if (G.time - t < 45) return false; const c = G.cam.position, d = Math.hypot(x - c.x, z - c.z), y = G.cam.rotation.y; return Math.hypot(x - e.x, z - e.z) > 45 && (d > 220 || (x - c.x) * -Math.sin(y) + (z - c.z) * -Math.cos(y) < -8); };
    const P = this.down.filter(p => away(p.c.x, p.c.z, p.t0)), S = this.bent.filter(s => s.a >= s.to && away(s.x, s.z, s.t)), quiet = !G.pd.S?.run && !G.radioQ?.length && !$('radio').classList.contains('on');
    if (P.length) { for (const p of P) this.raise(p); this.down = this.down.filter(p => !P.includes(p)); if (quiet) this.tell('power_done'); }
    else if (S.length) { for (const s of S) this.stand(s); this.bent = this.bent.filter(s => !S.includes(s)); if (quiet && G.time - (this.said.crew ?? -99) > 90) { this.said.crew = G.time; this.tell('sign_done'); } }
  }

  // ---------- things by the road ----------
  sweep() {
    const G = this.G, e = G.eng, sp = Math.abs(e.v); if (sp < .8) return; const s = Math.sin(e.yaw), c = Math.cos(e.yaw), dir = Math.sign(e.v), W = e.W / 2, L = e.L / 2, touch = (x, z, pad, ahead = pad) => { const dx = x - e.x, dz = z - e.z, f = dx * s + dz * c, l = dx * c - dz * s; return Math.abs(l) < W + pad && Math.abs(f) < L + ahead ? { f, l } : null; };
    for (const q of this.signs) { if (Math.abs(q.x - e.x) > 9 || Math.abs(q.z - e.z) > 9) continue; const h = touch(q.x, q.z, .06); if (!h || q.off) continue; const held = G.time - (q.last ?? -9) < .5; q.last = q.t = G.time; if (held) continue; const again = q.to > 1; if (!q.to) { this.bent.push(q); q.ax = new V3(c * dir, 0, -s * dir); q.a = 0; } if (sp > SHEAR || again && sp > 2) this.shear(q, s * dir, c * dir, sp, h.l); else { q.v = 2 + sp * .5; q.to = Math.min(1.35, Math.max(q.to || 0, .35 + sp * .16)); } e.v *= .93; if (sp > 2) { this.dent(e.o, new V3(q.x, .7, q.z), new V3(-s * dir, 0, -c * dir), .07, .42, e); this.cost(2 + sp * .5, h); } G.sound.boom(.18); G.sound.tone(310, .22, 0, .07, 'triangle'); G.shake = Math.max(G.shake, .2); G.pd.bumped(sp, 'sign'); this.scold('chief_sign', 'fix_sign', .4, 35); }
    const [need, keep] = SNAP[e.kind] || SNAP.rescue; if (sp > need) for (const p of this.poles) { if (p.r < 0 || Math.abs(p.x - e.x) > 9 || Math.abs(p.z - e.z) > 9) continue; const h = touch(p.x, p.z, .2, .3 + sp * .05); /* reaches past one step of travel, so the pole breaks before it can stop the truck like a wall */ if (!h || h.f * dir < 0) continue; this.snap(p, s * dir, c * dir, sp); const at = [p.x - s * dir * .2, p.z - c * dir * .2]; e.v *= keep; G.hit(sp * .8, 'pole', ...at); }
  }
  // The post breaks at the ground. Its foot is kicked ahead, the top comes back over the hood, and it lands flat, face to the sky.
  shear(q, dx, dz, sp, side) {
    const G = this.G, k = Math.min(sp, 18), o = q.stub = new THREE.Mesh(STUB, this.steel), out = Math.sign(side || 1) * (1.6 + k * .12); o.position.set(q.x, 0, q.z); o.rotation.set(dz * .5, 0, -dx * .5); o.castShadow = true; G.scene.add(o);
    q.off = new V3(0, .2, 0); q.vel = new V3(dx * k * .85 + dz * out, 2.4 + k * .12, dz * k * .85 - dx * out); q.a0 = q.a; q.to = FLAT; q.a = 0; q.air = 0; q.fly = (q.vel.y + Math.sqrt(q.vel.y ** 2 + 4)) / 9.8; q.ax = new V3(-dz, 0, dx); let y = Math.atan2(dx, dz) - q.yaw; y = wrapAngle(y * 2) / 2; q.spin = y; G.sound.tone(520, .3, .03, .07, 'triangle'); G.sound.tone(1310, .12, 0, .04, 'triangle'); this.sparks(q.x, .3, q.z, 14);
  }
  tumble(s, dt) {
    if (s.rest) return; s.air += dt; const u = clamp(s.air / s.fly); s.off.addScaledVector(s.vel, dt); s.vel.y -= 9.8 * dt; if (s.off.y < .05) { s.off.y = .05; if (s.vel.y < -1) { this.G.sound.tone(430, .16, 0, .05, 'triangle'); this.G.sound.boom(.1); } s.vel.y = 0; const f = Math.exp(-dt * 4); s.vel.x *= f; s.vel.z *= f; }
    s.a = -s.a0 * (1 - u) + FLAT * u; s.set(tilt.setFromAxisAngle(s.ax, s.a).multiply(turn.setFromAxisAngle(UP, s.spin * u)), s.off); if (u >= 1 && s.off.y <= .05 && Math.hypot(s.vel.x, s.vel.z) < .1) s.rest = true;
  }
  snap(c, dx, dz, sp) {
    const G = this.G, T = G.town, p = c.pole, i = T.poles.indexOf(p), m = new M4(); T.poleMesh.getMatrixAt(i, m); T.poleMesh.setMatrixAt(i, new M4().makeScale(0, 0, 0).setPosition(p.x, -50, p.z)); T.poleMesh.instanceMatrix.needsUpdate = true; c.r = -99; const y = .55, g = new THREE.Group(), top = new THREE.Group(), k = p.h / 9.5, add = (o, q, mt, x = 0, Y = 0, z = 0) => { const e = new THREE.Mesh(q, mt); e.position.set(x, Y, z); e.castShadow = e.receiveShadow = true; o.add(e); return e; };
    add(g, new THREE.CylinderGeometry(.155, .165, y, 12), this.wood, 0, y / 2); const tear = (o, Y, up) => { for (let j = 0; j < 9; j++) { const a = j * 2.4, r = .02 + .11 * ((j * 7 % 9) / 9), h = .10 + .22 * ((j * 5 % 7) / 7), q = add(o, new THREE.ConeGeometry(.034, h, 4), this.raw, Math.cos(a) * r, Y + up * h * .45, Math.sin(a) * r); if (up < 0) q.rotation.x = Math.PI; } }; tear(g, y, 1);
    const H = p.h - y; add(top, new THREE.CylinderGeometry(.11, .155, H, 12, 10), this.wood, 0, H / 2); tear(top, 0, -1); const arms = new THREE.Group(); arms.rotation.y = p.a; top.add(arms); add(arms, new THREE.BoxGeometry(2.3, .11, .1), this.wood, 0, 8.9 * k - y); add(arms, new THREE.CylinderGeometry(.24, .24, .8, 14), new THREE.MeshStandardMaterial({ color: 0x8b9092, roughness: .5, metalness: .4 }), .36, 7.9 * k - y); top.position.y = y; g.add(top); g.position.set(p.x, 0, p.z); G.scene.add(g);
    let to = 1.5; for (let d = 2.5; d < H; d += .8) if (!room(T, p.x + dx * d, p.z + dz * d, .3)) { to = Math.min(to, .42 + (H - d) * .02); break; } // a house or a tree in the way: the wires hold it, leaning
    p.fall = { a: 0, y, dx, dz }; this.down.push({ c, i, m, t0: G.time, group: g, top, w: .35 + sp * .05, to, ax: new V3(dz, 0, -dx) }); G.sound.boom(.8); G.sound.tone(90, .3, 0, .2, 'sawtooth'); this.sparks(p.x + dx, p.h * .8, p.z + dz, 26);
    if (!this.wire || G.time - this.wire > 25) { this.tell('pole_call'); this.tell('power_reply'); } this.wire = G.time; this.scold('chief_pole', 'fix_pole', .6, 25); if (!G.pd.S?.run && G.radioQ.length < 4) this.neighbor(p.x, p.z);
  }
  sparks(x, y, z, n) { for (let i = 0; i < n; i++) this.G.streaks.add({ spark: 1, x, y, z, vx: (R() - .5) * 5, vy: R() * 3, vz: (R() - .5) * 5, r: 3, g: 4, b: 7, w: .02, len: .04, life: .5 + R() * .5, k: 0 }); }

  // ---------- sheet metal ----------
  // Pushes the skin in around a point. The shape is copied first, because every car of a kind shares one.
  dent(o, at, dir, depth, rad, e) {
    if (depth < .02) return; o.updateMatrixWorld(true); const wheels = new Set((o.userData.wheels || []).map(w => w.s)), a = new V3(), d = new V3(), I = new M4(), v = new V3(), list = []; (function walk(q) { if (wheels.has(q) || q.isSkinnedMesh || q.userData.person) return; if (q.isMesh && !q.isInstancedMesh && q.geometry.attributes.position?.array?.length) list.push(q); for (const c of q.children) walk(c); })(o);
    for (const m of list) { I.copy(m.matrixWorld).invert(); a.copy(at).applyMatrix4(I); d.copy(dir).transformDirection(I); const g0 = m.geometry; if (!g0.boundingSphere) g0.computeBoundingSphere(); if (a.distanceTo(g0.boundingSphere.center) > g0.boundingSphere.radius + rad) continue; let P = g0.attributes.position, any = -1; for (let i = 0; i < P.count; i++) if (Math.hypot(P.getX(i) - a.x, (P.getY(i) - a.y) * .75, P.getZ(i) - a.z) < rad) { any = i; break; } if (any < 0) continue;
      if (!m.userData.sound0) { m.userData.sound0 = g0; m.geometry = g0.clone(); m.geometry.userData = {}; P = m.geometry.attributes.position; } const N = m.geometry.attributes.normal; if (!N) continue;
      for (let i = any; i < P.count; i++) { v.fromBufferAttribute(P, i); const r = Math.hypot(v.x - a.x, (v.y - a.y) * .75, v.z - a.z) / rad; if (r >= 1) continue; const n = Math.sin(v.x * 7.3 + Math.sin(v.y * 6.1 + 1) * 2.1 + v.z * 3) * .7 + Math.sin(v.y * 13.7 + Math.sin(v.x * 4.7) * 2.6) * .3, n2 = Math.sin(v.y * 8.3 + Math.sin(v.x * 5.9 + 2) * 1.8 + v.z * 2), k = (1 - r * r) ** 1.4, s = depth * k * (.84 + .32 * n); P.setXYZ(i, v.x + d.x * s, v.y + d.y * s + k * depth * (v.y > a.y + .02 ? .16 * (.7 + n2) : -.10), v.z + d.z * s); const w = Math.min(.95, k * depth * 4.2); v.fromBufferAttribute(N, i); v.x += n * w; v.y += n2 * w; v.z += (n2 - n) * w * .6; v.normalize(); N.setXYZ(i, v.x, v.y, v.z); }
      P.needsUpdate = N.needsUpdate = true; this.hurt.add(o); }
    void e;
  }
  whole(o) { o.traverse(m => { const g = m.userData.sound0; if (g) { m.geometry.dispose(); m.geometry = g; delete m.userData.sound0; } }); this.hurt.delete(o); }
  // Called for every hard knock. at: where it touched. c: the other car, when there is one.
  crash(v, kind, x, z, c) {
    const e = this.G.eng, s = Math.sin(e.yaw), k = Math.cos(e.yaw), dx = x - e.x, dz = z - e.z; let f = dx * s + dz * k, l = dx * k - dz * s; const F = clamp(f, -e.L / 2, e.L / 2), l2 = clamp(l, -e.W / 2, e.W / 2), nose = e.L / 2 - Math.abs(F) < e.W / 2 - Math.abs(l2) + .15; f = nose ? Math.sign(F) * e.L / 2 : F; l = nose ? l2 : Math.sign(l2) * e.W / 2; const P = new V3(e.x + s * f + k * l, .85, e.z + k * f - s * l), D = nose ? new V3(-s * Math.sign(f), -.1, -k * Math.sign(f)) : new V3(-k * Math.sign(l), 0, s * Math.sign(l)), deep = clamp((v - .5) * .055, 0, .44) * (e.kind === 'engine' ? .7 : 1);
    this.dent(e.o, P, D, deep, kind === 'pole' ? .85 : 1.15, e); if (c?.o && v > 1.8) { this.dent(c.o, P, D.clone().negate(), clamp((v - .5) * .06, 0, .42), 1.15); } const hp0 = e.hp; this.cost(Math.max(0, v - 1.5) * (e.kind === 'engine' ? 2.8 : 3.5) + (kind === 'pole' ? 14 : 0), { f, l }); if (kind !== 'pole' && (v > 7 || hp0 >= HEAVY && e.hp < HEAVY)) this.scold('chief_major', e.hp < MEDIUM && 'fix_vehicle', 1, 20);
  }
  cost(n, at) { const G = this.G, e = G.eng, was = e.hp; e.hp = Math.max(10, e.hp - n); if (n > 1) e.sore = at; if (e.hp < MEDIUM && !this.job && (was >= MEDIUM || was >= HEAVY && e.hp < HEAVY || G.time - this.told > 40)) { this.told = G.time; G.hint(`That did some damage. Come to a stop, then ${G.touch ? 'tap Fix it' : 'press [R]'}. A mechanic from the truck stop will have you rolling again in seconds.`, 8); } }
  // A badly hurt vehicle still gets there, just not fast. In a chase it holds together long enough to stay in it.
  limp(pace) { const h = this.G.eng.hp; if (this.G.pd.S?.run) { if (h < 28) pace.cap = 21; } else if (h < 28) pace.cap = Math.min(pace.cap ?? 99, 9.5); else if (h < HEAVY) pace.cap = Math.min(pace.cap ?? 99, 14); return pace; }

  // ---------- the yellow truck ----------
  can() { const G = this.G; return G.eng.hp < 97 && !this.job && !G.room && !G.pd.S?.run; }
  // The pop-up. It waits while R already means something else, such as calling in a stop.
  offer() { const G = this.G, e = G.eng; return G.state === 'drive' && e.hp < MEDIUM && this.can() && !G.pd.talk && G.pd.prompt()?.[2] !== 'psi+'; }
  hud() { const G = this.G, e = G.eng, on = this.offer(), el = $('fix'); const moving = Math.abs(e.v) > .6, key = on ? (e.hp < HEAVY ? 'Heavy' : 'Medium') + moving : ''; if (key === this.shown) return; this.shown = key; el.hidden = !on; document.body.toggleAttribute('data-fix', on); if (on) { el.classList.toggle('bad', e.hp < HEAVY); el.innerHTML = `<b>${e.hp < HEAVY ? 'Heavy' : 'Medium'} damage</b><span>${moving ? 'Stop first, then' : ''} ${G.touch ? '' : '<kbd>R</kbd>'} ${G.touch ? moving ? 'tap to fix it' : 'Fix it: call the mechanic' : moving ? 'for the mechanic' : 'Call the mechanic'}</span>`; } }
  key(I) { if (this.job) return true; if (!this.offer() || !I.hit('psi+')) return false; this.call(); return true; }
  call() {
    const G = this.G, e = G.eng; if (this.job || G.room) return; if (e.hp >= 97) return G.sayNow(NAME, 'Nothing wrong with that one from here. Call us when you find a pole.'); if (Math.abs(e.v) > .6) return G.hint(`Come to a complete stop first. The mechanic can’t work on a moving ${RIDE[G.role]}.`);
    e.v = 0; $('hint').classList.remove('on'); if (!this.truck) { this.truck = new Engine(G.scene, { mechanic: true }); this.man = new Person(G.scene, 'civilian', { look: { ...stranger(612), shape: { strong: .5, heavy: .3, jaw: .2 }, tall: 1, skin: '#c08a66', topKind: 'plain', top: '#2c3646', top2: '#f2b80c', jacket: 0, collar: 1, legKind: 'plain', legs: '#2c3646', hat: '#f2b80c', hairStyle: 'short', beard: 'full', glasses: 0, boots: 1 } }); }
    const J = this.plan(); this.job = { ...J, t: 0, hp: e.hp, next: 0, foot: G.state === 'foot' }; const t = this.truck; t.o.visible = true; t.lights = true; this.man.root.visible = false; this.ride(0); G.sayNow('You', `${NAME}, this is ${G.role === 'fire' ? 'Engine 17-1' : G.role === 'ems' ? 'Rescue 17' : 'P-1'}. We bent something.`); G.radio(NAME, 'Already rolling. Leave it in park.'); G.sound.tone(210, .25, .2, .06, 'square');
  }
  // Points along the streets, going the straightest way at each corner.
  along(dx, dz, far) { const G = this.G, e = G.eng, s = G.graph.nearest(e.x, e.z), out = [[s.px, s.pz]]; let n = Math.hypot(s.px - s.a.x, s.pz - s.a.z) < .1 || (s.b.x - s.px) * dx + (s.b.z - s.pz) * dz > (s.a.x - s.px) * dx + (s.a.z - s.pz) * dz ? s.b : s.a, p = n === s.b ? s.a : s.b, x = s.px, z = s.pz, left = far; for (let i = 0; i < 12 && left > 0; i++) { const l = Math.hypot(n.x - x, n.z - z), u = Math.min(1, left / (l || 1)); const X = x + (n.x - x) * u, Z = z + (n.z - z) * u; if (l > .5) { dx = (n.x - x) / l; dz = (n.z - z) / l; out.push([X, Z]); } left -= l; x = n.x; z = n.z; let b = null, bs = -2; for (const q of n.e) if (q.to !== p) { const c = ((q.to.x - n.x) * dx + (q.to.z - n.z) * dz) / q.l; if (c > bs) { bs = c; b = q.to; } } if (!b) break; p = n; n = b; } return out; }
  plan() {
    const G = this.G, e = G.eng, s = Math.sin(e.yaw), c = Math.cos(e.yaw), T = this.truck, at = (f, l) => [e.x + s * f + c * l, e.z + c * f - s * l], cars = [...G.others.filter(q => q.o.visible), ...G.parked, ...G.traffic.cars.filter(q => !q.dead)], free = (f, l) => { let n = 0; for (const d of [-3, -1.5, 0, 1.5, 3]) { const [x, z] = at(f + d, l); if (!room(G.town, x, z, 1.2)) n += 3; if (!G.town.roadAt(x, z, 1)) n += .3; if (cars.some(q => Math.hypot(q.x - x, q.z - z) < 2.6)) n += 2; } return n; }, W = e.W / 2 + T.W / 2 + 1.5;
    let best = null; for (const [f, l, k] of [[.6, W, 0], [.6, -W, .1], [e.L / 2 + T.L / 2 + 2.4, 0, .4], [-e.L / 2 - T.L / 2 - 2.4, 0, .5]]) { const n = free(f, l) + k; if (!best || n < best.n) best = { f, l, n }; }
    const lane = P => P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * 1.6, p[1] + (b[0] - a[0]) / l * 1.6]; }), back = lane(this.along(-s, -c, 62).reverse()), out = lane(this.along(s, c, 75)), clear = (P, d) => P.filter(p => Math.hypot(p[0] - e.x, p[1] - e.z) > d), v = L => new THREE.CatmullRomCurve3(L.map(p => new V3(p[0], 0, p[1])), false, 'centripetal'), I = clear(back, 13), O = clear(out, 13); if (!I.length) I.push(at(best.f - 40, best.l)); if (!O.length) O.push(at(best.f + 40, best.l));
    return { in: v([...I, at(best.f - 5, best.l), at(best.f, best.l)]), out: v([at(best.f, best.l), at(best.f + 5, best.l), ...O]), side: Math.sign(best.l) || 1, spot: best, yaw: e.yaw };
  }
  ride(u, out) { const J = this.job, t = this.truck, P = out ? J.out : J.in, a = P.getPointAt(clamp(u)), b = P.getTangentAt(clamp(u)); t.v = Math.hypot(a.x - t.x, a.z - t.z) / Math.max(.004, this.dt || .016); if (t.v > 45) t.v = 0; t.x = a.x; t.z = a.z; if (Math.hypot(b.x, b.z) > .01) t.yaw = Math.atan2(b.x, b.z); t.sync(this.dt || 0); }
  tick(dt) {
    const G = this.G, e = G.eng; this.dt = dt;
    for (const p of this.down) { const f = p.c.pole.fall; if (f.a >= p.to) continue; p.w += (Math.sin(f.a) * 1.7 + .12) * dt; f.a = Math.min(p.to, f.a + p.w * dt); if (f.a >= p.to) { G.sound.boom(p.to > 1 ? .7 : .3); if (Math.hypot(e.x - p.c.x, e.z - p.c.z) < 30) G.shake = Math.max(G.shake, .35); this.sparks(p.c.x + f.dx * 7, 1, p.c.z + f.dz * 7, 30); } p.top.quaternion.setFromAxisAngle(p.ax, f.a); G.town.rewire(p.c.pole); }
    if ((this.crewT = (this.crewT || 0) - dt) < 0) { this.crewT = 2; if (G.state === 'drive' || G.state === 'foot') this.crews(); }
    for (const s of this.bent) if (s.off) this.tumble(s, dt); else if (s.a < s.to) { s.a = Math.min(s.to, s.a + s.v * dt); s.set(new Q4().setFromAxisAngle(s.ax, s.a)); }
    if ((this.ct = (this.ct || 0) - dt) < 0) { this.ct = 1.5; for (const c of G.traffic.cars) if (c.o && this.hurt.has(c.o) && (c.dead || !c.dent && !c.hit)) this.whole(c.o); }
    // steam from under the hood, darker when it is bad
    if (e.hp < HEAVY && G.state !== 'menu' && !G.room && (this.st = (this.st || 0) - dt) < 0) { this.st = e.hp < 25 ? .09 : .17; const p = e.local((R() - .5) * .8, e.kind === 'patrol' ? .95 : 1.35, e.L / 2 - .5), g = e.hp < 25 ? .32 : .8; G.puffs.add(1, p.x, p.y, p.z, Math.sin(e.yaw) * e.v * .5 + (R() - .5) * .3, .9 + R() * .5, Math.cos(e.yaw) * e.v * .5 + (R() - .5) * .3, .22, 1.1, 1.3 + R() * .6, g, g, g * 1.02, .4, 0); }
    const J = this.job; if (!J) return; const t0 = J.t; J.t += dt; const t = J.t, m = this.man, past = q => t0 < q && t >= q;
    if (t < 3) { const u = t / 3; this.ride(1 - (1 - u) ** 2.1); } else if (t < 7.7) { this.truck.v = 0; this.truck.sync(dt); }
    if (t < 7.6) { e.v = 0; if (G.state === 'drive') { G.look = damp(G.look || 0, J.side * .85, 3, dt); G.lookT = G.time; } }
    if (past(3)) { const T = this.truck; T.o.updateMatrixWorld(true); e.o.updateMatrixWorld(true); const d = T.local(J.side * -(T.W / 2 + .4), 0, 1), q = e.sore || { f: e.L / 2, l: 0 }, end = Math.abs(q.f) > e.L / 2 - .3, f = end ? Math.sign(q.f) * (e.L / 2 + .55) : q.f, l = end ? clamp(q.l, -e.W / 2 + .2, e.W / 2 - .2) : J.side * (e.W / 2 + .55); m.place(d.x, d.z, e.yaw); const g = e.local(l, 0, f), h = e.local(end ? l : l - J.side * .55, .8, end ? f - Math.sign(q.f) * .5 : f); J.go = { x: g.x, z: g.z }; J.at = { x: h.x, y: .82, z: h.z }; const c = e.local(J.side * (e.W / 2 + .6), 0, Math.sign(f) * (e.L / 2 + .6)); J.via = end && Math.abs(T.x - e.x) + Math.abs(T.z - e.z) < e.L ? { x: c.x, z: c.z } : null; m.root.visible = true; G.sound.boom(.12); }
    if (t > 3 && t < 7.7) { const g = J.via || J.go, dx = g.x - m.x, dz = g.z - m.z, d = Math.hypot(dx, dz); if (d > .12 && !J.on) { const v = Math.min(6, d / dt * .5); m.vx = dx / d * v; m.vz = dz / d * v; m.x += m.vx * dt; m.z += m.vz * dt; m.yaw += wrapAngle(Math.atan2(dx, dz) - m.yaw) * (1 - Math.exp(-dt * 12)); if (J.via && d < .5) J.via = null; } else { J.on = 1; m.vx = m.vz = 0; m.yaw += wrapAngle(Math.atan2(J.at.x - m.x, J.at.z - m.z) - m.yaw) * (1 - Math.exp(-dt * 12)); const w = Math.sin(t * 9) * .09, r = new V3(-Math.cos(m.yaw), 0, Math.sin(m.yaw)); m.reach = [new V3(J.at.x, J.at.y - w * .6, J.at.z).addScaledVector(r, -.18), new V3(J.at.x, J.at.y + .08 + w, J.at.z).addScaledVector(r, .16)]; m.reachLean = .3; }
      if (t > 4 && t > J.next) { J.next = t + .34 + R() * .2; for (let i = 0; i < 6; i++) G.sound.tone(170 + i % 2 * 40, .03, i * .035, .045, 'square'); if (R() < .6) for (let i = 0; i < 8; i++) G.streaks.add({ spark: 1, x: J.at.x, y: J.at.y, z: J.at.z, vx: (R() - .5) * 3, vy: 1 + R() * 2, vz: (R() - .5) * 3, r: 5, g: 2.4, b: .6, w: .012, len: .03, life: .3, k: 0 }); e.hp = Math.min(96, e.hp + (100 - J.hp) * .13); } }
    if (past(6.4)) { this.whole(e.o); G.sound.boom(.45); G.shake = Math.max(G.shake, .12); } if (past(7)) { e.hp = 100; e.sore = null; G.stats.fixed = (G.stats.fixed || 0) + 1; G.sayNow(NAME, 'Good as new. No charge for volunteers. Try the pancakes some time.'); G.sound.tone(660, .09, 0, .1); G.sound.tone(990, .14, .1, .1); }
    if (past(7.6)) { m.reach = null; m.root.visible = false; } if (t > 3 && t < 7.6) m.update(dt); if (t > 7.7) { const u = (t - 7.7) / 4.2; this.ride(u * u, true); if (u >= 1) this.endJob(); }
  }
  // While the mechanic has it, the vehicle stays put.
  get busy() { return !!this.job && this.job.t < 7.4; }
  get block() { const t = this.truck; return this.job ? [{ x: t.x, z: t.z, h: 2.6, pad: 3, w: 2.3, still: true }] : []; }
  endJob() { this.job = null; if (this.truck) { this.truck.o.visible = false; this.man.root.visible = false; this.man.reach = null; this.truck.place(0, 1560, 0); } }
}
export const MECHANIC = NAME, STOP = TRUCKSTOP;

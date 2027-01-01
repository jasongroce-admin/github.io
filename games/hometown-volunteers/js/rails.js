// Low split rail fences beside the training yard, put there to hop. Run at one and you plant a hand and swing over it.
// The move: Parkour speed vault, Booca All Sports (booca.org, CC BY 4.0).
import * as THREE from 'three';
import { H } from './human.js';
import { at, YARD } from './yard.js';
import { k } from './steps.js';
import { clamp, segDist, wrapAngle } from './util.js';
const V3 = THREE.Vector3, TOP = .74, HALF = 1.7, REACH = 2.72, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/** Lays out the fences where the grass is free. A fence is {x, z, a}: its middle, and the way you run over it. */
export function layRails(G) {
  const T = G.town, L = [], ways = T.roads.filter(r => r.pts.some(p => Math.hypot(p[0] - YARD.x, p[1] - YARD.z) < 120)), free = (x, z) => { for (let t = -5; t <= 5; t += 1) { const q = at(x + t, z), o = { x: q[0], z: q[1] }; T.pushOut(o, 1.5); if (Math.hypot(o.x - q[0], o.z - q[1]) > .01 || (T.roadAt(q[0], q[1], 9)?.edge ?? 9) < 1.5 || ways.some(r => r.pts.some((p, i) => i && segDist(q[0], q[1], r.pts[i - 1], p).d < (r.width || 3) / 2 + 2))) return false; } return true; };
  for (const z of [20, 22, 24, 26, 28, -14, -16, -18, -21]) { for (const X of [0, -10, 10, -20, 20]) if (!L.length && [-9, 0, 9].every(x => free(X + x, z))) for (const x of [-9, 0, 9]) { const p = at(X + x, z); L.push({ x: p[0], z: p[1], a: Math.PI / 2 + YARD.a }); } if (L.length) break; }
  const wood = new THREE.MeshStandardMaterial({ color: 0x8f7a5c, roughness: .95 }), post = new THREE.CylinderGeometry(.06, .07, .92, 9), bar = new THREE.CylinderGeometry(.042, .05, HALF * 2 + .2, 8).rotateZ(Math.PI / 2), n = L.length; if (!n) return new Rails(G, L);
  const P = new THREE.InstancedMesh(post, wood, n * 2), B = new THREE.InstancedMesh(bar, wood, n * 2), m = new THREE.Object3D(); L.forEach((f, i) => { [-1, 1].forEach((e, j) => { m.position.set(f.x + Math.cos(f.a) * e * HALF, .4, f.z - Math.sin(f.a) * e * HALF); m.rotation.set(0, e, 0); m.updateMatrix(); P.setMatrixAt(i * 2 + j, m.matrix); m.position.set(f.x, j ? TOP - .045 : .38, f.z); m.rotation.set(0, f.a, .008 * e); m.updateMatrix(); B.setMatrixAt(i * 2 + j, m.matrix); }); }); for (const o of [P, B]) { o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); G.scene.add(o); } return new Rails(G, L);
}
export class Rails {
  constructor(G, L) { this.G = G; this.L = L; }
  // How far a person is from the fence line, and along it.
  see(m) { let b = null; for (const f of this.L) { const dx = m.x - f.x, dz = m.z - f.z, s = Math.sin(f.a), c = Math.cos(f.a), d = dx * s + dz * c, u = dx * c - dz * s; if (Math.abs(u) < HALF + .2 && Math.abs(d) < 5 && (!b || Math.abs(d) < Math.abs(b.d))) b = { f, d, u }; } return b; }
  ready(m) { return H.clips.hop && !m.carry && !m.solo && !m.prop && !m.crawl && m.kneel < .1 && this.G.tool !== 0 && !this.G.room; }
  start(m, q, t0) { const f = q.f, e = q.d < 0 ? 1 : -1, u = clamp(q.u, -HALF + .5, HALF - .5), x = H.clips.hop.x; this.go = { m, f, t: t0, on: 0, a: f.a + (e < 0 ? Math.PI : 0), D: Math.abs(q.d) - (REACH - x.p[Math.round(t0 * 30) * 2 + 1]) * m.S.tall, du: u - q.u, lz: x.p[Math.round(t0 * 30) * 2 + 1], lw: 0, t0, yaw: m.yaw, u, st: m.stowed }; m.solo = { k: 'hop', t: t0, pure: 1 }; m.stowed = true; m.prop = (g, fw, rt) => this.hand(g, fw, rt); this.G.sound.swish?.(.02, 900, .15); }
  steer(I, dt) {
    const G = this.G, m = G.me, g = this.go; if (!g) { const q = this.see(m), sp = Math.hypot(m.vx, m.vz); if (!q) return; if (I.run && sp > 2.9 && this.ready(m)) { const to = -(m.vx * Math.sin(q.f.a) + m.vz * Math.cos(q.f.a)) * Math.sign(q.d) / sp, d = Math.abs(q.d) / m.S.tall; if (to > .72 && d < REACH - .3 && d > 1.1 && Math.abs(q.u) < HALF - .1) this.start(m, q, this.fit(d)); } return; }
    if (g.m !== m) { this.end(); return; } const x = H.clips.hop.x, T = m.S.tall; g.t += dt; g.on += dt; const f = Math.min(x.h.length - 1.001, g.t * 30), i = f | 0, z = x.p[i * 2 + 1] + (x.p[i * 2 + 3] - x.p[i * 2 + 1]) * (f - i), w = smooth(g.t0, .72, g.t), s = Math.sin(g.a), c = Math.cos(g.a), step = (z - g.lz) * T + g.D * (w - g.lw), side = g.du * (w - g.lw); g.lz = z; g.lw = w; m.x += s * step + Math.cos(g.f.a) * side; m.z += c * step - Math.sin(g.f.a) * side; m.solo.t = g.t; const out = step / Math.max(dt, .004); m.vx = m.vz = 0; if (g.t > 1.25 && !g.down) { g.down = 1; G.sound.boom(.06); } if (g.t > 1.72 || g.t > 1.36 && (I.moveX || I.moveY)) { const v = clamp(out, 1.5, I.run ? 4 : 2.4); this.end(); m.vx = s * v; m.vz = c * v; } else I.moveX = I.moveY = 0;
  }
  fit(d) { const p = H.clips.hop.x.p; let i = 0; while (i < 12 && REACH - p[i * 2 + 1] > d) i++; return i / 30; }
  end() { const g = this.go; this.go = null; if (!g) return; g.m.solo = null; g.m.prop = null; g.m.stowed = g.st; }
  facing() { const g = this.go; return g ? g.a + wrapAngle(g.yaw - g.a) * (1 - smooth(0, .2, g.on)) : null; }
  // The hand that takes the weight stays on the rail.
  hand(g) { const o = this.go; if (!o) return; const w = smooth(.5, .68, o.t) * (1 - smooth(.88, 1.0, o.t)); if (w < .02) return; const m = o.m, c = Math.cos(o.f.a), s = Math.sin(o.f.a), h = g.p('handR'), u = (h.x - o.f.x) * c - (h.z - o.f.z) * s, r = g.w('handR').clone(), R = g.rest.R; g.grips.R = 'thick'; g.limb('uarmR', 'farmR', 'handR', R.ua, R.fa, new V3(o.f.x + c * u, TOP + .085 - (m.up || 0), o.f.z - s * u), g.p('farmR').clone().sub(g.p('uarmR')), w); g.hand('R', r, 1); }
  near(m) { const q = this.see(m), d = q && Math.abs(q.d); return q && !this.go && this.ready(m) && d < 1.7 && Math.abs(q.u) < HALF ? [() => this.start(m, q, this.fit(d / m.S.tall)), k('Hop over. Or run at it with [Shift]', 'Hop over')()] : null; }
  // Nobody walks through a fence.
  push(p, r) { if (this.go) return; for (const f of this.L) { const dx = p.x - f.x, dz = p.z - f.z, s = Math.sin(f.a), c = Math.cos(f.a), d = dx * s + dz * c, u = dx * c - dz * s, l = Math.max(0, Math.abs(u) - HALF), D = Math.hypot(d, l); if (D < r && D > 1e-4) { const k = (r - D) / D, e = d * k, v = l * k * Math.sign(u); p.x += s * e + c * v; p.z += c * e - s * v; } } }
}

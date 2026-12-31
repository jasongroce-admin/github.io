// Stop signs on the real corners, knockable traffic cones, and the driving course on County Road 200 South.
import { gear } from './gear.js';
import * as THREE from 'three';
import { clamp, canvasTex } from './util.js';
import { Kit } from './models.js';

const V3 = THREE.Vector3;

// ---------- stop signs ----------
// The corners are real. Which of them has a sign was not surveyed, so the smaller street gets it.
export function signs(G) {
  const L = G.traffic.stops.filter(s => !G.town.near(s.x, s.z).some(B => Math.hypot(B.c[0] - s.x, B.c[1] - s.z) < 2)), n = L.length;
  const face = canvasTex(256, 256, g => { const oct = (r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill(); }; oct(134, '#f4f2ee'); oct(122, '#b3161b'); g.fillStyle = '#f4f2ee'; g.font = '800 92px "Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 128, 134, 208); }, { repeat: false });
  const oct = new THREE.CircleGeometry(.4, 8, Math.PI / 8), back = oct.clone().rotateY(Math.PI), post = new THREE.BoxGeometry(.05, 2.75, .035).translate(0, 1.37, -.022), q = new THREE.Object3D();
  const parts = []; for (const [g, m, y] of [[oct, new THREE.MeshStandardMaterial({ map: face, roughness: .45 }), 2.4], [back, new THREE.MeshStandardMaterial({ color: 0x9da1a3, metalness: .6, roughness: .5 }), 2.4], [post, new THREE.MeshStandardMaterial({ color: 0x5f6b5c, metalness: .5, roughness: .6 }), 0]]) {
    const I = new THREE.InstancedMesh(g, m, n); I.castShadow = I.receiveShadow = true; I.frustumCulled = false;
    L.forEach((s, i) => { q.position.set(s.x, y, s.z); q.rotation.y = s.yaw; q.updateMatrix(); I.setMatrixAt(i, q.matrix); }); G.scene.add(I); parts.push([I, y]);
  }
  G.stopSigns = { L, parts };
  // Main and Broad: the street names stand on the north side of Broad, right beside the stop sign there.
  const g = (G.town.nameposts || []).find(o => ['W Broad St', 'E Broad St', 'N Main St'].every(q => o.names.includes(q))); if (g) { const { x, z } = g.position, s = L.filter(q => q.z < z - 5.2 && Math.hypot(q.x - x, q.z - z) < 22).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (s) { g.position.set(s.x + Math.cos(s.yaw) * .9, 0, s.z - Math.sin(s.yaw) * .9); g.updateMatrix(); } }
}

// ---------- cones ----------
let shape; const coneMesh = () => { if (!shape) { const k = new Kit(); k.cyl('amber', .028, .15, .66, 0, .36, 0, 0, 0, 22); k.box('amber', .4, .04, .4, 0, .02, 0, .012); k.cyl('white', .071, .094, .13, 0, .44, 0, 0, 0, 22); k.cyl('white', .108, .121, .08, 0, .27, 0, 0, 0, 22); shape = k.build(); } return shape.clone(); };
export class Cones {
  constructor(G) { this.G = G; this.list = []; this.hit = 0; }
  add(x, z) { const o = gear('traffic_cone', { draw: coneMesh }); o.position.set(x, 0, z); this.G.prop(o); const c = { x, z, y: 0, o, h: .3 }; this.list.push(c); return c; }
  update(dt) {
    const e = this.G.eng, v = Math.abs(e.v), sp = v > .2;
    for (const c of this.list) {
      if (!c.down) { const h = sp && e.inside(c.x, c.z, .12); if (!h) continue; c.down = true; this.hit++; this.G.stats.cones = this.hit; const s = Math.sign(h.l || 1), k = Math.min(1, .45 + v * .03); c.vx = Math.sin(e.yaw) * e.v * k + Math.cos(e.yaw) * s * (1 + v * .12); c.vz = Math.cos(e.yaw) * e.v * k - Math.sin(e.yaw) * s * (1 + v * .12); c.vy = 1.2 + v * .13; c.s = new V3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(3 + v * .4); this.G.sound.boom(.07); }
      if (c.rest) continue; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt; c.vy -= 9.8 * dt; const a = c.s.length() * dt; if (a > 0) c.o.rotateOnWorldAxis(c.s.clone().normalize(), a);
      if (c.y < .1) { c.y = .1; c.vy = Math.abs(c.vy) > 1 ? -c.vy * .35 : 0; const f = Math.exp(-dt * 3.4); c.vx *= f; c.vz *= f; c.s.multiplyScalar(f); if (Math.hypot(c.vx, c.vz) < .15 && !c.vy) { c.rest = true; const up = new V3(0, 1, 0).applyQuaternion(c.o.quaternion), want = up.clone().setY(0).normalize(); if (want.lengthSq() < .5) want.set(1, 0, 0); c.o.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(up, want)); c.y = .15; } }
      c.o.position.set(c.x, c.y - (c.rest ? 0 : .1), c.z);
    }
  }
}

// ---------- the driving course ----------
// Straight, open county road east of town, closed to traffic for the drill. Heading east, right is +z.
const T = () => document.documentElement.classList.contains('touch'), k = (pc, touch) => () => T() ? touch : pc;
export function course(G) {
  const P = G.role === 'police', e = G.eng, seg = G.town.roads.filter(r => r.name === 'W County Road 200 S').flatMap(r => r.pts.slice(1).map((p, i) => r.pts[i][0] < p[0] ? [r.pts[i], p] : [p, r.pts[i]])), mid = x => { for (const [a, b] of seg) if (x >= a[0] && x <= b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); return 206; };
  for (const c of G.traffic.cars) { c.hold = c.dead = true; c.o.visible = false; }
  const C = G.cones = new Cones(G), cone = (x, off) => C.add(x, mid(x) + off), who = P ? 'Training officer' : 'Fire Chief', mph = P ? 35 : 30;
  const gate = 400, box = [gate + (P ? 11 : 10), gate + (P ? 27 : 30)], gap = P ? 20 : 27, slalom = [0, 1, 2, 3, 4].map(i => 480 + i * gap), sEnd = slalom[4], lane = [sEnd + 45, sEnd + 45 + (P ? 38 : 48), sEnd + 45 + (P ? 76 : 96)], far = lane[2] + 50, park = [far - (P ? 22 : 30), P ? 5.6 : 8.6];
  for (const s of [-3.3, 3.3]) { cone(gate, s); for (const x of [box[0], box[0] + 4, box[1] - 4, box[1]]) cone(x, s); }
  for (const x of slalom) cone(x, 0);
  lane.forEach((x, i) => { const c = i % 2 ? -1.75 : 1.75; for (const d of [0, 3.5, 7]) for (const s of [-1, 1]) cone(x + d, c + s * (P ? 1.75 : 1.95)); });
  for (const d of [-park[1] / 2 - .6, 0, park[1] / 2 + .6]) for (const s of [-1, 1]) cone(park[0] + d, 1.6 + s * (P ? 1.75 : 1.95)); cone(park[0] - park[1] / 2 - .8, 1.6);
  e.place(300, mid(300) + 1.7, Math.PI / 2); e.lights = true; e.siren = false; G.route = null; const best = G.stats; best.missed = 0; let last = e.x;
  const at = (x, off, t) => () => ({ x, z: mid(x) + off, y: 1.3, t }), over = x => G => G.eng.x > x, rowOf = () => slalom.findIndex(x => last <= x && e.x > x);
  const S = [
    { goal: k(`Hold [W] and get up to ${mph}`, `Hold Gas and get up to ${mph}`), tip: 'Look far down the road, not at the hood', at: at(gate, 0, 'Brake here'), say: [who, `Road is closed, it is all yours. Get to ${mph}, then brake hard at the first cones.`], prog: G => clamp(G.eng.v * 2.237 / mph), tick: G => G.eng.x > gate - 3 },
    { goal: k('Hold [S] and stop inside the box', 'Hold Brake and stop inside the box'), tip: P ? 'Press hard and hold it. The brakes pulse, that is normal' : 'Eight tons of water wants to keep going. Brake hard and straight', at: at((box[0] + box[1]) / 2, 0, 'Stop box'), enter: (G, c) => { c.v = G.eng.v; c.x = G.eng.x; best.from = Math.round(c.v * 2.237); }, tick: (G, dt, c) => { if (G.eng.gas === undefined && G.input.gas < 0 && c.b === undefined) { c.b = G.eng.x; best.from = Math.round(G.eng.v * 2.237); } if (Math.abs(G.eng.v) > .25) return false; best.stop = Math.max(0, Math.round((G.eng.x - (c.b ?? c.x)) * 3.281)); best.box = G.eng.x > box[0] && G.eng.x < box[1]; G.radio(who, best.box ? `Good. ${best.stop} feet from ${best.from} miles an hour.` : best.from < mph - 8 ? 'Slow and safe, but a little short on speed.' : 'Missed the box. Brake sooner, and brake straight.'); return true; } },
    { goal: 'Weave through the cones', tip: P ? 'Go left of the first one. Slow hands, steady gas' : 'Go left of the first one. The back wheels cut the corner, so go wide', at: () => { const x = slalom.find(x => x > e.x - 1) ?? sEnd, i = slalom.indexOf(x); return { x, z: mid(x) + (i % 2 ? 1.9 : -1.9), y: 1, t: i % 2 ? 'Right side' : 'Left side' }; }, enter: () => { last = e.x; }, tick: () => { const i = rowOf(); if (i >= 0) { const off = e.z - mid(e.x); if (off < 0 !== (i % 2 === 0)) best.missed++; } last = e.x; return e.x > sEnd + 8; } },
    { goal: 'Change lanes fast, then change back', tip: k('Turn, straighten, turn back. Stay off the brake [S] while you turn', 'Turn, straighten, turn back. Stay off the brake while you turn'), at: () => { const i = lane.findIndex(x => x + 7 > e.x); return { x: lane[i < 0 ? 2 : i] + 3, z: mid(e.x) + (i === 1 ? -1.75 : 1.75), y: 1, t: 'Through here' }; }, tick: over(lane[2] + 11), say: [who, 'Something runs out in front of you. Go around it, then get back in your lane.'] },
    { goal: 'Drive past the last box and stop', tip: 'Stop just past the cones, in line with them', at: at(far + 4, 1.6, 'Stop'), tick: G => G.eng.x > far - 6 && Math.abs(G.eng.v) < .3 },
    { goal: k('Hold [S] to back into the box', 'Hold Brake to back into the box'), tip: k('Let go of [S] first, then hold it. [C] looks behind you. Go slow', 'Let go of Brake first, then hold it. Go slow, small turns of the wheel'), at: () => ({ x: park[0], z: mid(park[0]) + 1.6, y: 1, t: 'Back in here' }), tick: G => Math.abs(G.eng.x - park[0]) < 1.4 && Math.abs(G.eng.z - mid(park[0]) - 1.6) < 1.1 && Math.abs(G.eng.v) < .25, say: [who, P ? 'Now back it in. Most dents happen in reverse.' : 'Now back it in. On a real call you would have a spotter behind you.'] },
    { goal: 'Good driving', tip: '', enter: (G, c) => { c.w = 0; }, tick: (G, dt, c) => (c.w += dt) > 1.6 }];
  return { mode: 'drive', S, placed: true, stay: true, quiet: true, report: G => { const n = C.hit; return { title: !n && !best.missed && best.box ? 'Perfect run. Not one cone.' : n < 4 ? 'Solid driving.' : 'You finished. The cones need a break.', rows: [['Cones knocked over', String(n)], ['Wrong side of a cone', String(best.missed)], [`Stop from ${best.from ?? 0} mph`, `${best.stop ?? 0} ft${best.box ? '' : ', outside the box'}`]], note: P ? null : 'A real engine needs even more room on wet or cold pavement.' }; } };
}

// Things to do in town that nobody has to do: find the stolen garden gnomes, shoot hoops at Copenhaver Courts,
// and walk a goose back to its pond. All of it waits until the player wanders into it.
import * as THREE from 'three';
import { gear } from './gear.js';
import { Kit } from './models.js';
import { clamp, damp, inPoly, rng, segDist, wrapAngle } from './util.js';
import { Hoops, clockPost } from './hoops.js';
import { hall, HALL } from './school.js';
import { Office } from './pdoffice.js';
import { Station } from './station.js';
import { doorsOf, openDoor } from './rig.js';
import { cast as who, chat } from './folk.js';
import { Person } from './person.js';
import { street } from './steps.js';
import { atEase } from './pets.js';

const V3 = THREE.Vector3, el = (t, text, cls) => { const e = document.createElement(t); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const store = (key, d) => ({ get() { try { return JSON.parse(localStorage.getItem(key)) ?? d; } catch { return d; } }, set(v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { } } }), GN = store('hv-gnomes', []), GS = store('hv-goose', 0);
const GNOMES = [['Sir Digsby Beardsworth', 'He says he was not stolen. He was on assignment.'], ['Gnorman', 'The G is silent. Gnorman is not.'], ['Big Tony', 'Six inches tall. Nobody has ever said so to his face.'], ['Grandpa Mossy', 'Has moss in places a gnome should not discuss.'], ['Twinkletoes', 'Was facing the wall when you found him. Would not say why.'], ['Captain Hatrick', 'Lost his boat. Never had a boat.'], ['Gnancy Drew', 'Was already working on the case of the missing gnomes. No leads.'], ['Lanternjaw Larry', 'The light has not worked since 1994. He carries it anyway.'], ['Professor Pebblepants', 'Knows eleven facts. All of them are about gravel.'], ['Gned', 'Just Gned.'], ['Sheriff Shortstop', 'Deputized himself. Please do not salute him, it only helps.'], ['The Duke of Mulch', 'Asks to be put back exactly where he was, but with a better view.']];
const roaming = G => atEase(G) && G.state === 'foot' && !G.room && !G.pd.talk;

export class Fun {
  constructor(G) { this.G = G; this.place(); this.court(); this.bird(); this.school = new Visit(G); this.station = new Station(G); this.office = new Office(G); }
  // ---------- gnomes ----------
  place() {
    const G = this.G, T = G.town, r = rng(1883), L = [], open = (x, z) => !T.near(x, z).some(B => inPoly(B.poly, x, z) || B.poly.some((p, i) => segDist(x, z, p, B.poly[(i + 1) % B.poly.length]).d < .32)) && !T.circles.some(c => Math.hypot(c.x - x, c.z - z) < c.r + .3) && !((T.roadAt(x, z, 6, true)?.edge ?? 9) < 1.6);
    const B = T.buildings.filter(b => T.inArea(b.c) && b.scene !== 'drill' && Math.hypot(b.c[0] + 140, b.c[1] - 250) > 60).map(b => [r(), b]).sort((a, b) => a[0] - b[0]);
    for (const [, b] of B) { if (L.length >= GNOMES.length) break; if (L.some(q => Math.hypot(q.x - b.c[0], q.z - b.c[1]) < 85)) continue; const p = b.poly[Math.floor(r() * b.poly.length)], l = Math.hypot(p[0] - b.c[0], p[1] - b.c[1]) || 1, x = p[0] + (p[0] - b.c[0]) / l * .55, z = p[1] + (p[1] - b.c[1]) / l * .55, q = T.roadAt(x, z, 60, true); if (!q || !q.r.name || !open(x, z)) continue; L.push({ x, z, yaw: Math.atan2(q.px - x, q.pz - z), at: `By the corner of a ${b.house ? 'house' : b.use === 'garage' ? 'garage' : b.use === 'shed' ? 'shed' : 'building'} near ${street(q.r.name)}` }); }
    const got = GN.get(); this.gnomes = L.map((q, i) => { const o = gear('garden_gnome', { s: .8 }); o.position.set(q.x, 0, q.z); o.rotation.y = q.yaw; o.visible = false; G.scene.add(o); return { ...q, i, o, got: got.includes(i) }; }); this.mascot();
  }
  find(g) {
    const G = this.G; g.got = true; g.o.visible = false; const L = GN.get(); if (!L.includes(g.i)) L.push(g.i); GN.set(L); [660, 880, 1100, 1320].forEach((f, i) => G.sound.tone(f, .1, i * .08, .06, 'triangle')); const [n, t] = GNOMES[g.i], c = this.gnomes.filter(q => q.got).length, all = this.gnomes.length;
    G.hint(`You found ${n}! ${t} ${c} of ${all}`); if (c === 4) G.after(5, () => G.radio('Dispatch', 'We are getting calls about a gnome on the back of your vehicle. Dispatch has no objection.')); if (c === all) G.after(5, () => G.radio('Gus Gnomebody', 'All twelve! I take back everything I said about everybody. Keep one. Keep Gnorman. He is a lot.')); this.mascot();
  }
  // Four or more found, and one rides along on the back.
  mascot() { const G = this.G; if (this.gnomes.filter(q => q.got).length < 4 || this.rides) return; this.rides = [G.truck, G.car, G.amb].map((e, i) => { const o = gear('garden_gnome', { s: .8 }); o.position.set(-.5, [.67, 1.1, 1.04][i], [.18, .4, .22][i] - e.L / 2); o.rotation.y = Math.PI; e.o.add(o); return o; }); }
  // ---------- hoops ----------
  court() {
    const G = this.G, c = G.town.data.features?.courts?.[0]; if (!c) return; const P = c.poly, mid = [0, 1].map(i => P.reduce((s, p) => s + p[i], 0) / P.length), rims = c.hoops.map(h => { const d = [mid[0] - h[0], mid[1] - h[1]], l = Math.hypot(...d); return { x: h[0] + d[0] / l * .32, z: h[1] + d[1] / l * .32, d: [d[0] / l, d[1] / l] }; });
    const a = [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2], n = [a[0] - mid[0], a[1] - mid[1]], l = Math.hypot(...n), clock = [a[0] + n[0] / l * .7, a[1] + n[1] / l * .7]; G.scene.add(clockPost(clock, Math.atan2(-n[0], -n[1]))); G.town.circles.push({ x: clock[0], z: clock[1], r: .16 });
    this.hoops = new Hoops(G, { rims, mid, balls: 3, clock, inside: (x, z, pad = 0) => inPoly(P, x, z) || P.some((p, i) => segDist(x, z, p, P[(i + 1) % P.length]).d < pad), on: () => !G.room }); G.hoops = this.town = this.hoops;
  }
  // ---------- the goose ----------
  bird() {
    const T = this.G.town, W = (T.data.water || []).find(w => /Lake Estates/.test(w.name || '')); if (!W) return; const c = [0, 1].map(i => W.poly.reduce((s, p) => s + p[i], 0) / W.poly.length); let best = null; for (const r of T.roads) { if (r.kind === 'trail' || r.kind === 'drive') continue; for (let i = 1; i < r.pts.length; i++) for (let t = 0; t <= 1; t += .2) { const x = r.pts[i - 1][0] + (r.pts[i][0] - r.pts[i - 1][0]) * t, z = r.pts[i - 1][1] + (r.pts[i][1] - r.pts[i - 1][1]) * t, d = Math.min(...W.poly.map((p, j) => segDist(x, z, p, W.poly[(j + 1) % W.poly.length]).d)); if (!inPoly(W.poly, x, z) && d > 14 && (!best || Math.abs(d - 26) < Math.abs(best[2] - 26))) best = [x, z, d]; } } if (!best) return;
    const set = { brown: new THREE.MeshStandardMaterial({ color: 0x7d6a55, roughness: 1 }), pale: new THREE.MeshStandardMaterial({ color: 0xc9bda9, roughness: 1 }), blk: new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: .8 }), wht: new THREE.MeshStandardMaterial({ color: 0xf1efe8, roughness: 1 }) }, S = (q, m, x, y, z, a, b, d, rx = 0) => q.put(m, new THREE.SphereGeometry(1, 22, 16).scale(a, b, d).rotateX(rx), x, y, z), o = new THREE.Group(), body = new Kit(), neck = new Kit();
    S(body, 'brown', 0, .40, 0, .15, .145, .29, -.12); S(body, 'pale', 0, .37, .13, .135, .125, .19); S(body, 'wht', 0, .36, -.22, .1, .09, .13); body.put('blk', new THREE.ConeGeometry(.075, .2, 12).scale(1, 1, .4).rotateX(-Math.PI / 2), 0, .42, -.36); for (const s of [-1, 1]) S(body, 'brown', s * .125, .43, -.05, .045, .10, .27, -.1);
    neck.put('blk', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0, 0, 0), new V3(0, .12, .06), new V3(0, .27, .05), new V3(0, .38, .08)]), 20, .034, 12), 0, 0, 0); S(neck, 'blk', 0, .40, .10, .042, .042, .062); S(neck, 'wht', 0, .375, .085, .045, .03, .03); neck.put('blk', new THREE.ConeGeometry(.02, .085, 12).scale(1, 1, .7).rotateX(Math.PI / 2), 0, .39, .185); o.add(body.build(set)); const nk = neck.build(set); nk.position.set(0, .44, .2); o.add(nk); const legs = [-1, 1].map(s => { const q = new Kit(); q.cyl('blk', .010, .012, .27, 0, -.13, 0); q.put('blk', new THREE.CylinderGeometry(.055, .055, .012, 3), 0, -.265, .03, 0, 0); const g = q.build(set); g.position.set(s * .065, .28, .02); o.add(g); return g; });
    o.position.set(best[0], 0, best[1]); this.G.scene.add(o); this.goose = { o, nk, legs, x: best[0], z: best[1], home: c, poly: W.poly, start: best, yaw: Math.random() * 6, v: 0, ph: 0, mad: 0, say: 0 };
  }
  waddle(dt) {
    const g = this.goose, G = this.G, m = G.me; if (!g) return; const foot = G.state === 'foot' && !G.room, d = foot ? Math.hypot(m.x - g.x, m.z - g.z) : 99, far = Math.hypot(G.cam.position.x - g.x, G.cam.position.z - g.z); g.o.visible = far < 130; if (!g.o.visible) return; const honk = v => { G.sound.tone(430, .13, 0, v, 'sawtooth'); G.sound.tone(330, .2, .1, v, 'sawtooth'); g.open = .4; };
    g.say -= dt; g.mad = Math.max(0, g.mad - dt); let want = 0, to = g.yaw; if (g.done) { const x = g.home[0] - g.x, z = g.home[1] - g.z; if (Math.hypot(x, z) > 9) { want = .55; to = Math.atan2(x, z); } } else if (d < 7) {
      const run = Math.hypot(m.vx, m.vz); if (d < 4.2 && run > 3 && !g.mad) { g.mad = 3.4; honk(.09); G.hint('You ran at it. It did not like that. Walk, and stay behind it'); }
      if (g.mad > .3) { want = 2.3; to = Math.atan2(m.x - g.x, m.z - g.z); if (d < .9 && !g.bit) { g.bit = 1; G.shake = .5; G.me.hp = Math.max(40, G.me.hp - 4); m.vx += Math.sin(to) * 5; m.vz += Math.cos(to) * 5; honk(.1); G.after(3, () => { g.bit = 0; }); G.sayNow('You', 'OW! Dispatch, disregard that.'); } } else if (d < 4.6) { want = clamp(2.3 - d * .3, .7, 1.9); to = Math.atan2(g.x - m.x, g.z - m.z); if (g.say < 0) { g.say = 3 + Math.random() * 3; honk(.05); } } else { to = Math.atan2(m.x - g.x, m.z - g.z); if (g.say < 0) { g.say = 5; honk(.035); } } if (!this.told) { this.told = 1; G.hint('This goose is blocking the road. Walk behind it and steer it back to the pond'); } }
    g.yaw += wrapAngle(to - g.yaw) * (1 - Math.exp(-dt * 5)); g.v = damp(g.v, want, 6, dt); g.x += Math.sin(g.yaw) * g.v * dt; g.z += Math.cos(g.yaw) * g.v * dt; const wet = inPoly(g.poly, g.x, g.z); if (wet && !g.done) { g.done = 1; GS.set(GS.get() + 1); honk(.06); [660, 880, 1320].forEach((f, i) => G.sound.tone(f, .1, i * .09, .06, 'triangle')); G.hint(`The goose is home. Trips so far: ${GS.get()}. It did not say thank you.`); G.after(4, () => G.radio('Vern Honkford', 'You walked it? You just WALKED it? Did it say anything about me?')); }
    if (g.done && far > 110) { g.done = 0; g.mad = 0; [g.x, g.z] = g.start; } g.ph += g.v * dt * 11; const w = Math.min(1, g.v * 2); g.o.position.set(g.x, wet ? -.24 : 0, g.z); g.o.rotation.set(0, g.yaw, Math.sin(g.ph) * .07 * w); g.legs.forEach((l, i) => { l.rotation.x = Math.sin(g.ph + i * Math.PI) * .6 * w; }); g.open = Math.max(0, (g.open || 0) - dt); g.nk.rotation.x = damp(g.nk.rotation.x, g.mad > .3 ? 1.0 : g.open ? .25 : Math.sin(G.time * .9) * .06 - Math.sin(g.ph * 2) * .06 * w, 9, dt);
  }
  // ---------- every frame ----------
  near(m) {
    const G = this.G; if (G.pd.talk) return null; if (G.room) return this.school?.near(m) || this.station.near(m) || this.office.near(m) || G.room.hoops?.near(m) || null; { const v = (roaming(G) || this.station.open()) && this.school?.door(m) || this.office.door(m) || this.station.door(m); if (v) return v; } for (const g of this.gnomes) if (!g.got && Math.hypot(g.x - m.x, g.z - m.z) < 1.7) return [() => this.find(g), 'Pick up the gnome']; const h = this.hoops && (roaming(G) || this.hoops.time) ? this.hoops.near(m) : null; return h || (G.role === 'fire' && G.eng.kind === 'engine' && !G.call?.s?.acts ? openDoor(G, m) : null);
  }
  get busy() { const G = this.G, m = G.me; return this.hoops?.busy || G.pond?.busy || this.goose && !this.goose.done && Math.hypot(this.goose.x - m.x, this.goose.z - m.z) < 12; }
  marks() { const G = this.G, m = G.me, L = []; if (G.room) { const h = G.room.hoops; if (h && h.inside(m.x, m.z, 0)) L.push(...h.marks()); if (this.school?.R === G.room) L.push(...this.school.marks()); if (this.station.R === G.room) L.push(...this.station.marks()); if (this.office.R === G.room) L.push(...this.office.marks()); return L; } L.push(...this.station.signs(m), ...this.office.signs(m)); if (!roaming(G)) return L; if (this.hoops) L.push(...this.hoops.marks()); const g = this.goose; if (g && !g.done) { const d = Math.hypot(g.x - m.x, g.z - m.z); if (d < 14) L.push({ x: g.x, z: g.z, y: 1.25, t: 'Goose' }); if (d < 9) L.push({ x: g.home[0], z: g.home[1], y: 1, t: 'Pond', c: '#5ab8ff' }); } return L; }
  update(dt) {
    const G = this.G, c = G.cam.position; for (const g of this.gnomes) g.o.visible = !g.got && Math.hypot(g.x - c.x, g.z - c.z) < 90; const R = G.room?.hoops, foot = G.state === 'foot' && !G.pd.talk; if (G.home?.hoops && !this.hoops?.has && !this.hoops?.time && (!this.hoops?.busy || this.hoops.rim()[0] > 90)) this.hoops = G.home.hoops.rim(G.state === 'drive' ? G.eng : G.me)[0] < 90 ? G.home.hoops : this.town; G.hoops = R || this.hoops; R?.update(dt, foot); this.hoops?.update(dt, roaming(G)); this.school?.tick(dt); this.station.tick(dt); this.office.tick(dt); if (G.eng?.bins) G.eng.bins.tick(dt); this.waddle(dt);
  }
}
// The school apartments are open to visitors on free duty: walk in, look around, talk with whoever is home, and use the gym.
class Visit {
  constructor(G) { this.G = G; const b = G.town.buildings.find(q => q.id === 'bc84db418' || q.data?.landmark === 'old_school'), d = b && (b.door || [b.front.m[0], b.front.m[1]]), n = b && (b.door?.[2] || b.front.n); if (b) this.at = (b.doors || [[d[0], d[1], n]]).map(q => ({ x: q[0] + q[2][0] * 1.3, z: q[1] + q[2][2] * 1.3 })); this.T = b; }
  door(m) { return this.at?.some(a => Math.hypot(a.x - m.x, a.z - m.z) < 1.8) ? [() => this.enter(), 'Go in the old school'] : null; }
  enter() {
    const G = this.G; const R = this.R = hall(G, {}); this.L = who(6, 1 + Math.floor(G.time)).map((f, i) => { const s = HALL[['lobby', 't1b', 'tv2x', 'cue', 'books', 'fish'][i]], w = R.at(s[0], s[1]), p = new Person(G.scene, 'civilian', { look: f.look }); p.place(w.x, w.z, s[2]); p.folk = f; p.name = f.n; p.act = i % 2 ? 'wait' : 'talk'; p.root.position.y = R.floor(w.x, w.z); return p; }); G.built.push({ dispose: () => this.gone() }, R);
    G.enter(R, HALL.entry[0], HALL.entry[1], Math.PI, () => { G.hint('The old Kennard Elementary School. The gym is behind the orange doors at the end, on the right. The library is around to the left.', 9); });
  }
  gone() { for (const p of this.L || []) p.dispose(); this.L = this.R = null; }
  leave() { const G = this.G, R = this.R; G.leave(() => { G.built = G.built.filter(q => q !== R); this.gone(); R.dispose(); }); }
  near(m) { const R = this.R; if (!R || this.G.room !== R || R.hoops.held) return null; const e = R.at(...R.exit); if (Math.hypot(e.x - m.x, e.z - m.z) < 1.5) return [() => this.leave(), 'Go back outside']; const p = this.L.map(q => [Math.hypot(q.x - m.x, q.z - m.z), q]).sort((a, b) => a[0] - b[0])[0]; return p && p[0] < 1.9 ? [() => chat(this.G, p[1]), `Talk with ${p[1].name.split(',')[0]}`] : null; }
  marks() { const e = this.R.at(...this.R.exit), m = this.G.me; return Math.hypot(e.x - m.x, e.z - m.z) < 9 ? [{ x: e.x, z: e.z, y: 1.7, t: 'Way out', c: '#ffffff' }] : []; }
  tick(dt) { if (!this.L || this.G.room !== this.R) return; const m = this.G.me; for (const p of this.L) { p.watch = Math.hypot(p.x - m.x, p.z - m.z) < 5 ? m : null; p.update(dt); p.root.position.y = this.R.floor(p.x, p.z); } }
}
export function gnomePage(box, G) { const L = G.fun?.gnomes || []; box.replaceChildren(...L.map(g => { const a = el('article', '', g.got ? '' : 'off'); a.append(el('h3', g.got ? GNOMES[g.i][0] : 'Still missing'), el('p', g.got ? `${GNOMES[g.i][1]} Found ${g.at[0].toLowerCase() + g.at.slice(1)}` : 'Not found yet')); return a; })); return [L.filter(g => g.got).length, L.length]; }

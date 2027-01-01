// Nobody stands in the road. People wait on the sidewalk, or on the grass beside the road where there is no sidewalk, and
// they jump clear when something with wheels comes at them. Whatever you drive, nobody in this game ever gets hit.
import { clamp, damp, segDist, smooth, wrapAngle } from './util.js';

const STRIPS = [[[7.8, -14.6], [21.3, -14.6]], [[8, 11.2], [58, 11.2]]]; // concrete walks by the station that are not on the map
const SAY = ['Whoa! Watch it!', 'Hey! Sidewalk! This is the SIDEWALK!', 'Yikes! I felt the breeze off that one!', 'Easy! I just had these shoes cleaned!', 'My whole life went by. It was mostly potlucks.', 'Slow down! I am walking here!'];
// How far a spot is from the pavement. Below zero is in the road. The concrete in front of the station bays is not road.
export function edge(T, x, z) { if (x > 42 && x < 56 && z > -8.7 && z < -1.2) return 1; let e = 9; for (const s of T.nearSegs(x, z, 3)) { const k = s.r.kind; if (k === 'street' || k === 'highway' || k === 'alley') e = Math.min(e, segDist(x, z, s.a, s.b).d - s.r.width / 2); } return e; }
// The same for streets and highways only. People may walk past the mouth of an alley, but never along a street.
export function street(T, x, z) { if (x > 42 && x < 56 && z > -8.7 && z < -1.2) return 1; let e = 9; for (const s of T.nearSegs(x, z, 3)) { const k = s.r.kind; if (k === 'street' || k === 'highway') e = Math.min(e, segDist(x, z, s.a, s.b).d - s.r.width / 2); } return e; }
export function free(T, x, z, r = .35, pad = .4) { if (edge(T, x, z) < pad) return false; const q = { x, z }; T.pushOut(q, r); return Math.hypot(q.x - x, q.z - z) < .01; }
// Does the straight way from a to b run over a road?
export function crosses(T, ax, az, bx, bz) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .8); for (let i = 1; i < n; i++) if (edge(T, ax + (bx - ax) * i / n, az + (bz - az) * i / n) < 0) return true; return false; }
// The nearest good place to stand: sidewalk first, then the grass past the shoulder.
export function curb(T, x, z, o = {}) {
  const pad = o.pad ?? 1, far = o.far ?? 7, ok = o.ok || (() => true); let best = null, bs = 1e9; const put = (X, Z, cost) => { const s = Math.hypot(X - x, Z - z) + cost; if (s < bs && free(T, X, Z, .35, .3) && ok(X, Z)) { bs = s; best = { x: X, z: Z }; } };
  if (edge(T, x, z) >= pad) put(x, z, o.walk ? 3 : 0); if (best && !o.walk) return best;
  for (const P of [...(T.walks || []).map(w => w.pts), ...STRIPS]) for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], s = segDist(x, z, a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (s.d < far) for (const u of [0, 1.2, -1.2, 2.4, -2.4]) put(s.px + (b[0] - a[0]) / l * u, s.pz + (b[1] - a[1]) / l * u, Math.abs(u) - 1.5); }
  const r = T.roadAt(x, z, 4, true); if (r) { const a = r.seg.a, b = r.seg.b, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; for (const s of [1, -1]) for (const w of [pad, pad + .8, pad + 1.8]) for (const u of [0, 1.5, -1.5, 3, -3, 5, -5]) { const k = (r.r.width / 2 + w) * s; put(r.px - dz * k + dx * u, r.pz + dx * k + dz * u, w - pad); } }
  if (!best) for (let d = 1; d < 12 && !best; d += 1) for (let a = 0; a < 6.28; a += .52) put(x + Math.sin(a) * d, z + Math.cos(a) * d, 0);
  return best || { x, z };
}

// The sidewalks along Main Street are raised a little. Feet go on top of them, not through them.
export function floor(T, x, z) { const deck = T.deckAt(x, z); if (deck) return deck; for (const w of T.walks || []) for (let i = 1; i < w.pts.length; i++) if (segDist(x, z, w.pts[i - 1], w.pts[i]).d < w.width / 2 + .1) return edge(T, x, z) > .3 ? .11 : 0; return 0; }

export class Safe {
  constructor(G) { this.G = G; this.last = new Map(); this.sayT = -99; this.hintT = -99; }
  // Everybody on foot who is not in the middle of something with you.
  *people() { const G = this.G; for (const p of G.life?.cast || []) if (p.on) yield p; for (const p of G.cast || []) yield p; for (const p of G.pd?.folk || []) if (p.on && !p.inCar && !p.free) yield p; const n = G.inc?.neighbor; if (n?.root?.visible) yield n; }
  wheels(dt) { // everything that moves, and how fast it is turning
    const G = this.G, L = [], add = (o, l, w, v, mine) => { const y = this.last.get(o), r = y === undefined || !dt ? 0 : clamp(wrapAngle(o.yaw - y) / dt, -1.5, 1.5); this.last.set(o, o.yaw); if (Math.abs(v) > .7) L.push({ o, x: o.x, z: o.z, yaw: o.yaw, v, r, L: l, W: w, mine }); };
    for (const e of new Set([G.eng, G.tankEng, G.medEng, G.pd?.dep, G.pd?.van, G.truck, ...(G.aid?.units || []).map(u => u.e)])) if (e?.o?.visible && !(e.fixed && e !== G.eng)) add(e, e.L || 5.5, e.W || 2.1, e.v || 0, e === G.eng && G.state === 'drive'); for (const c of G.traffic?.cars || []) if (!c.dead) add(c, c.L || 4.8, 1.9, c.v); return L;
  }
  // Seconds until this vehicle reaches a spot, or null if it will miss.
  when(c, x, z, T, m = .5) { const d = Math.sign(c.v); for (let t = 0; t <= T; t += .1) { const y = c.yaw + c.r * t * .5, X = c.x + Math.sin(y) * c.v * t, Z = c.z + Math.cos(y) * c.v * t, Y = c.yaw + c.r * t, dx = x - X, dz = z - Z, f = dx * Math.sin(Y) + dz * Math.cos(Y), s = dx * Math.cos(Y) - dz * Math.sin(Y); if (Math.abs(s) < c.W / 2 + m && f * d > -c.L / 2 - .1 && f * d < c.L / 2 + m) return t; } return null; }
  jump(p, c, t) {
    const T = this.G.town, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), side = Math.sign((p.x - c.x) * fz - (p.z - c.z) * fx) || 1; let b = null, bs = 1e9;
    for (const s of [side, -side]) for (const d of [1.7, 2.3, 3, 3.8]) for (const a of [0, .45, -.45, .9]) { const g = Math.sign(c.v), X = p.x + (fz * s * Math.cos(a) + fx * g * Math.sin(a)) * d, Z = p.z + (-fx * s * Math.cos(a) + fz * g * Math.sin(a)) * d; if (this.when(c, X, Z, 2, .9) !== null) continue; const q = { x: X, z: Z }; T.pushOut(q, .35); if (Math.hypot(q.x - X, q.z - Z) > .01) continue; const k = d + (s === side ? 0 : 1.6) + Math.abs(a) * .5 + (edge(T, X, Z) < .2 ? 5 : 0); if (k < bs) { bs = k; b = { x: X, z: Z }; } }
    if (!b) b = { x: p.x + fz * side * 3, z: p.z - fx * side * 3 }; const l = Math.hypot(b.x - p.x, b.z - p.z);
    if (!p.leap && !p.home0) p.home0 = [p.x, p.z, p.yaw]; const slow = Math.abs(c.v) < 3; if (p.item) p.item.visible = false;
    p.leap = { t: 0, a: [p.x, p.z], b: [b.x, b.z], T: slow ? .62 : clamp(l / 5.2, .42, .62), y: slow ? .05 : .30, c: c.o, base: p.leap?.base ?? p.root.position.y, prop: p.leap ? p.leap.prop : p.prop, dir: Math.atan2(b.x - p.x, b.z - p.z) }; p.prop = arms(p); p.wave = p.beckon = false; p.meet = false;
    const G = this.G; if (c.mine) { G.stats.close = (G.stats.close || 0) + 1; if (G.time - this.hintT > 25) { this.hintT = G.time; G.hint('Too close! Slow down and give people room.', 4); } } if (Math.hypot(p.x - G.eng.x, p.z - G.eng.z) < 30 && G.time - this.sayT > 7 && !G.radioQ?.length && !document.getElementById('radio')?.classList.contains('on')) { this.sayT = G.time; const who = p.folk?.n || p.name; G.sayNow(who ? who.split(/,? /)[0] : 'Neighbor', SAY[Math.floor(Math.random() * SAY.length)]); }
  }
  // Anybody who ends up on the pavement, for whatever reason, walks straight off it to the nearest good place and only then
  // goes on with their day. Left alone: people a story or a traffic stop is using, and anyone you are talking with.
  clear(p, dt) {
    const G = this.G, mine = G.life.cast.includes(p); if (p.leap || p.home0 || p.crowd || p.gave || p.route || p.own || p.busy || G.facing === p) return; if (!mine && (!(G.call?.roam || G.call?.id === 'patrol') || G.pd.S || p.free)) return;
    if (street(G.town, p.x, p.z) > -.05) { p.onRoad = 0; return; } p.onRoad = (p.onRoad || 0) + dt; if (p.onRoad > (mine ? .1 : 1)) { p.onRoad = 0; this.leave(p); }
  }
  leave(p, V = []) { const q = curb(this.G.town, p.x, p.z, { ok: (x, z) => !this.hot(x, z, V) }); p.home0 = [q.x, q.z, p.yaw]; p.home0t = 0; }
  hot(x, z, V) { return [this.G.eng, ...V.map(c => c.o)].some(c => { const X = x - c.x, Z = z - c.z, f = X * Math.sin(c.yaw) + Z * Math.cos(c.yaw), s = X * Math.cos(c.yaw) - Z * Math.sin(c.yaw); return Math.abs(s) < (c.W || 2) / 2 + .8 && Math.abs(f) < (c.L || 5) / 2 + .8 + Math.abs(c.v || 0) * 1.5; }); }
  update(dt) {
    if (this.G.room) return; const V = this.wheels(dt);
    for (const p of this.people()) {
      if (!p.root.visible || p.down || p.sit || p.x < -2000) continue; if (p.leap && !p.on && this.G.life.cast.includes(p)) { p.leap = null; continue; }
      if (!p.settled0 && !p.leap && !p.walk && !p.route && !(p.root.position.y > .12)) { p.settled0 = 1; if (edge(this.G.town, p.x, p.z) < .4) { const q = curb(this.G.town, p.x, p.z); p.x = q.x; p.z = q.z; } } // somebody a story put in the road
      const k = p.leap; let c0 = null, t0 = 9; if (V.length && !(k && k.t < k.T)) for (const c of V) { if (Math.abs(c.x - p.x) > 30 || Math.abs(c.z - p.z) > 30) continue; const t = this.when(c, p.x, p.z, 1); if (t !== null && t < t0) { t0 = t; c0 = c; } }
      if (c0) this.jump(p, c0, t0); this.clear(p, dt); if (p.leap) this.fly(p, dt); else if (p.home0) this.back(p, dt, V);
      if (p.leap) for (const c of V) out(c, p, .28);
      if (!p.leap && !p.spot?.y) { p.up = damp(p.up || 0, floor(this.G.town, p.x, p.z), 14, dt); if (p.up > .002 || p.upped) { p.root.position.y = p.up; p.upped = p.up > .002; } }
    }
  }
  fly(p, dt) { // off the feet, land running, turn round and stare
    const k = p.leap; k.t += dt; const u = clamp(k.t / k.T), e = u * (1.35 - .35 * u); if (u < 1) { const x = k.a[0] + (k.b[0] - k.a[0]) * e, z = k.a[1] + (k.b[1] - k.a[1]) * e; p.vx = dt ? (x - p.x) / dt : 0; p.vz = dt ? (z - p.z) / dt : 0; p.x = x; p.z = z; p.root.position.y = k.base * (1 - u) + k.y * 4 * u * (1 - u); p.yaw += wrapAngle(k.dir - p.yaw) * (1 - Math.exp(-dt * 16)); p.crouch = 0; p.watch = k.c; return; }
    p.root.position.y = 0; p.up = 0; p.vx = damp(p.vx, 0, 9, dt); p.vz = damp(p.vz, 0, 9, dt); const q = { x: p.x + p.vx * dt * .35, z: p.z + p.vz * dt * .35 }; this.G.town.pushOut(q, .3); p.x = q.x; p.z = q.z; const s = k.t - k.T; p.crouch = .7 * (1 - smooth(.05, .5, s)); p.watch = k.c; if (s > .25) p.yaw += wrapAngle(Math.atan2(k.c.x - p.x, k.c.z - p.z) - p.yaw) * (1 - Math.exp(-dt * 6));
    if (s > 2) { p.crouch = 0; p.prop = k.prop; if (p.item) p.item.visible = true; p.leap = null; p.watch = null; if (p.walk || p.crowd || p.route || p.gave) { p.home0 = null; if (p.crowd) p.crowd.back = true; else if (p.walk && street(this.G.town, p.x, p.z) < .2) this.leave(p); } else p.home0t = 0; }
  }
  back(p, dt, V) { // walk back to where they were, once it is clear
    const h = p.home0, dx = h[0] - p.x, dz = h[1] - p.z, l = Math.hypot(dx, dz); p.home0t += dt; if (l < .12 || p.home0t > 14) { p.vx = p.vz = 0; p.yaw += wrapAngle(h[2] - p.yaw) * (1 - Math.exp(-dt * 5)); if (Math.abs(wrapAngle(h[2] - p.yaw)) < .05 || p.home0t > 14) p.home0 = null; return; }
    const G = this.G, hot = this.hot(h[0], h[1], V), on = street(G.town, p.x, p.z) < 0; if (hot && on && !p.home0w) { p.home0w = 1; const y = h[2]; this.leave(p, V); p.home0[2] = y; return; } if (!hot || !on) p.home0w = 0; if (hot && !on) { // never wait for a parked car while standing in the road
      p.vx = p.vz = 0; p.home0t = Math.min(p.home0t, 1); return; }
    const v = Math.min(on ? 1.7 : 1.1, l * 2.5); p.vx = damp(p.vx, dx / l * v, 5, dt); p.vz = damp(p.vz, dz / l * v, 5, dt); const q = { x: p.x + p.vx * dt, z: p.z + p.vz * dt }; G.town.pushOut(q, .3); p.x = q.x; p.z = q.z; p.yaw += wrapAngle(Math.atan2(dx, dz) - p.yaw) * (1 - Math.exp(-dt * 5));
  }
  reset() { this.last.clear(); }
}
// Out from under the bodywork, whatever happens.
function out(c, p, r) { const dx = p.x - c.x, dz = p.z - c.z, s = Math.sin(c.yaw), k = Math.cos(c.yaw), f = dx * s + dz * k, l = dx * k - dz * s, ex = c.W / 2 + r - Math.abs(l); if (Math.abs(f) > c.L / 2 + r || ex <= 0) return; const m = Math.sign(l || 1) * ex; p.x += k * m; p.z -= s * m; }
// Arms fly up and out, then come down as they catch their balance.
const arms = p => (g, fw, rt) => { const k = p.leap; if (!k) return; const s = k.t - k.T, w = k.y < .1 ? .55 * (1 - smooth(.1, .7, s)) : smooth(0, .14, k.t) * (1 - smooth(.15, .8, s)); if (w < .02) return; const C = g.p('chest').clone(), flap = Math.sin(k.t * 15) * .06; for (const h of 'LR') { const e = h === 'L' ? -1 : 1; g.grips[h] = 'flat'; g.grab(h, C.clone().addScaledVector(rt, e * .5).addScaledVector(fw, .24).add({ x: 0, y: .3 + flap * e, z: 0 }), rt.clone().multiplyScalar(e * .5).add({ x: 0, y: 1, z: 0 }).normalize(), fw.clone(), w); } };

// Structural collapse. Roof planes and walls are split into sections. Long, hot burning weakens a section,
// it sags as a warning, then the whole piece swings down and lands. Water that cools it in time saves it.
import * as THREE from 'three';
import { clamp } from './util.js';

const M = new THREE.Matrix4(), R = new THREE.Matrix4(), T = new THREE.Matrix4(), AX = new THREE.Vector3(), V = new THREE.Vector3();
const SPAN = 3.8, CHIEF = 'Command';
const parts = c => [...(c.vis || []), ...(c.under || []), ...(c.studs || []), ...(c.extra || []), c.panel?.frame].filter(Boolean);
const avg = (L, f) => L.reduce((s, c) => s + f(c), 0) / (L.length || 1);

// Cut one burning building into sections that can fail on their own.
function sections(o) {
  const by = new Map(), out = [];
  for (const c of o.cells) {
    const p = c.panel; if (c.inner || !p || c.role === 'porch') continue;
    const n = p.n, roof = n[1] > .25, l = Math.hypot(n[0], n[2]), u = l > .05 ? [n[2] / l, 0, -n[0] / l] : [1, 0, 0];
    const flat = n[1] > .97, along = c.p[0] * u[0] + c.p[2] * u[2], off = flat ? Math.round(c.p[2] / SPAN) : Math.round((n[0] * c.p[0] + n[1] * c.p[1] + n[2] * c.p[2]) / .3);
    const key = [roof ? 'r' : 'w', Math.round(n[0] * 8), Math.round(n[1] * 8), Math.round(n[2] * 8), off, Math.floor(along / SPAN)].join();
    let s = by.get(key); if (!s) by.set(key, s = { o, roof, flat, n, u, cells: [], cook: 0, a: 0, w: 0, state: 'ok' });
    s.cells.push(c);
  }
  for (const s of by.values()) {
    const C = s.cells; s.c = [0, 1, 2].map(i => avg(C, c => c.p[i])); let low = null, y0 = 1e9, y1 = -1e9;
    for (const c of C) { const h = c.panel.sv / 2 * Math.abs(c.panel.v[1]); if (c.p[1] - h < y0) { y0 = c.p[1] - h; low = c; } y1 = Math.max(y1, c.p[1] + h); }
    s.y0 = y0; s.y1 = y1;
    if (s.roof && !s.flat) { // hinge along the eave, the ridge side drops in
      const p = low.panel, d = p.sv / 2; s.pivot = [low.p[0] - p.v[0] * d * Math.sign(p.v[1]), y0, low.p[2] - p.v[2] * d * Math.sign(p.v[1])]; s.h = [-s.n[0], 0, -s.n[2]]; const k = Math.hypot(s.h[0], s.h[2]) || 1; s.h = s.h.map(v => v / k);
      const run = Math.max(...C.map(c => (c.p[0] - s.pivot[0]) * s.h[0] + (c.p[2] - s.pivot[2]) * s.h[2] + c.panel.sv * .4)), len = Math.hypot(run, y1 - y0); s.lie = Math.atan2(y1 - y0, run) + .06; s.end = Math.atan2(y1 - y0, run) + Math.asin(clamp((y0 - .5) / len, .1, .97));
    } else if (s.flat) { // a flat roof lets go on the side farthest from the wall
      const d = [s.c[0] - o.c[0], 0, s.c[2] - o.c[2]], k = Math.hypot(d[0], d[2]) || 1; s.h = [-d[0] / k, 0, -d[2] / k]; s.pivot = [s.c[0] - s.h[0] * SPAN / 2, y0, s.c[2] - s.h[2] * SPAN / 2]; s.lie = .06; s.end = Math.asin(clamp((y0 - .4) / SPAN, .1, .95));
    } else { s.pivot = [s.c[0], y0, s.c[2]]; s.h = [-s.n[0], 0, -s.n[2]]; s.end = 1.32; } // walls hinge at the bottom and usually fall in
    s.fuel = C.filter(c => c.m.fuel); out.push(s);
  }
  return out;
}

export class Collapse {
  constructor(inc) { this.inc = inc; this.G = inc.G; this.live = []; this.told = {}; this.count = 0; this.t = 0; }
  say(k, text) { if (this.told[k]) return; this.told[k] = 1; this.G.radio(CHIEF, text); }
  // Weaken each section. Runs with the fire model, five times a second.
  tick(dt, quiet) {
    this.t += dt; if (this.t < 1) return; dt = this.t; this.t = 0;
    for (const o of this.inc.objs) {
      if (o.type !== 'building' || !o.enclosed) continue; if (!o.sections) { if (o.gasT < 420) continue; o.sections = sections(o); }
      for (const s of o.sections) {
        if (s.state === 'fall' || s.state === 'down') continue; if (s.cells.every(c => c.fallen)) { s.state = 'down'; continue; }
        const hot = clamp((o.gasT - 480) / 400), near = avg(s.cells, c => Math.max(0, ...(c.room || []).map(i => i.on ? i.I : 0)));
        s.cook += dt * hot * near; const dmg = avg(s.fuel, c => c.fallen ? 1 : 1 - c.fuel / c.m.fuel);
        if (s.roof) s.score = dmg * 1.25 + s.cook / 330;
        else { const over = o.sections.filter(q => q.roof && Math.hypot(q.c[0] - s.c[0], q.c[2] - s.c[2]) < 5.5), open = over.length ? over.filter(q => q.state === 'down').length / over.length : 1; s.score = open < .5 ? 0 : s.cells.every(c => c.mat === 'glass') ? 1.2 : s.fuel.length ? dmg * 1.15 + s.cook / 520 : s.cook / 1600; }
        if (s.state === 'ok' && s.score > .82) { s.state = 'sag'; if (!s.roof && !quiet && Math.random() < .2 && s.y1 - s.y0 > 2) s.outward = 1; if (!quiet) { if (s.outward) this.say('lean', 'That wall is leaning out. Everybody back, one and a half times as far as the wall is tall.'); else if (s.roof) this.say('sag', 'The roof is sagging. That is your warning. Nobody goes in or stands under it. Water on the fire below might still save it.'); } }
        if (s.state === 'sag') { s.to = clamp((s.score - .82) / .18) * (s.roof ? .11 : .07); if (s.score < 1) s.wait = 0; else if ((s.wait = (s.wait || 0) + dt) > (s.outward ? 3 : 1) && this.live.filter(q => q.state === 'fall').length < 2) this.drop(s, quiet); if (!this.live.includes(s)) this.live.push(s); }
      }
    }
    // One line of teaching after the noise stops.
    if (this.count && !this.told.why && this.G.time - this.at > 6 && !quiet) this.say('why', 'That is why we fight a heavy fire from outside. Keep your stream on the part that is still burning. It is open now, so the water can reach it.');
  }
  leaning() { return this.live.filter(s => s.outward && s.state === 'sag').map(s => ({ x: s.c[0], z: s.c[2], y: s.y1 + .3, t: 'Wall leaning', c: '#ff5a30' })); }
  drop(s, quiet) {
    s.state = 'fall'; s.w = .1; if (!quiet) this.G.sound.boom(.25);
    for (const c of s.cells) { if (c.fallen) continue; c.fallen = c.open = true; if (c.mat === 'glass') c.gone = c.broken = true; c.core = Math.min(c.core, 420); if (c.obj === this.inc.main) this.inc.lost++; }
    if (quiet) { s.a = s.end; this.pose(s); this.land(s, true); }
  }
  pose(s) {
    const reg = this.G.town.reg, a = s.state === 'sag' ? s.a : Math.min(s.a, s.end); AX.set(s.h[2], 0, -s.h[0]); if (s.outward) AX.negate();
    R.makeRotationAxis(AX, a); T.makeTranslation(s.pivot[0], s.pivot[1] - (s.sink || 0), s.pivot[2]).multiply(R).multiply(M.makeTranslation(-s.pivot[0], -s.pivot[1], -s.pivot[2]));
    s.parts ||= s.cells.flatMap(parts).filter(h => h.k.mesh && !h.dead);
    for (const h of s.parts) { if (h.loose) continue; if (!h.home) { h.k.mesh.getMatrixAt(h.i, M); h.home = M.clone(); } M.copy(h.home).premultiply(T); reg.matrix(h, M); }
  }
  // A roof edge that was still leaning on this wall comes down with it.
  rest(s, quiet) { for (const q of s.o.sections) if (q.roof && q.state === 'down' && !q.sink && q.parts && Math.abs((q.pivot[0] - s.c[0]) * s.n[0] + (q.pivot[2] - s.c[2]) * s.n[2]) < 1 && Math.abs((q.pivot[0] - s.c[0]) * s.u[0] + (q.pivot[2] - s.c[2]) * s.u[2]) < SPAN) { q.sink = .001; q.v = 0; q.state = 'settle'; if (quiet) { q.sink = Math.max(.001, q.pivot[1] - .55); q.a = q.lie; q.state = 'down'; this.pose(q); } else this.live.push(q); } }
  land(s, quiet) {
    s.state = 'down'; if (!s.roof) this.rest(s, quiet); this.count++; this.at = this.G.time; for (const h of s.parts || []) h.dead = true; if (quiet) return; const G = this.G, f = Math.sin(s.end), wide = Math.min(3, s.cells.length / 3);
    G.sound.boom(s.roof ? .75 : .6); const d = Math.hypot(s.c[0] - G.cam.position.x, s.c[2] - G.cam.position.z); G.shake = Math.max(G.shake || 0, clamp(1.2 - d / 40));
    const at = [s.pivot[0] + (s.outward ? -1 : 1) * s.h[0] * (s.y1 - s.y0) * f * .6, .5, s.pivot[2] + (s.outward ? -1 : 1) * s.h[2] * (s.y1 - s.y0) * f * .6], n = G.mobile ? 8 : 16;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 1.5 + Math.random() * 3, k = .16 + Math.random() * .1; G.puffs.add(1, at[0] + Math.cos(a) * wide * Math.random(), .3 + Math.random() * 1.4, at[2] + Math.sin(a) * wide * Math.random(), Math.cos(a) * v, .8 + Math.random() * 1.6, Math.sin(a) * v, 1.1, 1.5, 4 + Math.random() * 3, k, k * .9, k * .8, .55); }
    for (let i = 0; i < n * 5; i++) { const a = Math.random() * 6.28, v = Math.random() * 3.5; G.streaks.add({ spark: 1, x: at[0] + Math.cos(a) * v * .4, y: .6 + Math.random(), z: at[2] + Math.sin(a) * v * .4, vx: Math.cos(a) * v, vy: 3 + Math.random() * 7, vz: Math.sin(a) * v, grav: .5, drag: .35, r: 5, g: 1.6, b: .3, w: .035, len: .04, life: 1.5 + Math.random() * 2.5, k: 0 }); }
    const m = G.me; if (s.outward && G.state === 'foot') { const a = -((m.x - s.pivot[0]) * s.h[0] + (m.z - s.pivot[2]) * s.h[2]), b = Math.abs((m.x - s.pivot[0]) * s.u[0] + (m.z - s.pivot[2]) * s.u[2]); if (a > -.5 && a < (s.y1 - s.y0) + 1 && b < SPAN * .7) { m.hp = Math.max(8, m.hp - 40); G.stats.wall = 1; G.radio(CHIEF, 'You were standing where that wall came down. The safe distance is one and a half times its height. Corners are safer than the middle.'); } }
  }
  frame(dt) {
    for (let i = this.live.length - 1; i >= 0; i--) { const s = this.live[i];
      if (s.state === 'sag') { const a = s.a; s.a += clamp(s.to - s.a, -.02 * dt, .035 * dt); if (Math.abs(s.a - a) > 1e-5) this.pose(s); continue; }
      if (s.state === 'settle') { const far = Math.max(.001, s.pivot[1] - .55); s.v += 9.8 * dt; s.sink = Math.min(far, s.sink + s.v * dt); s.a = s.end + (s.lie - s.end) * s.sink / far; this.pose(s); if (s.sink >= far) { s.state = 'down'; this.live.splice(i, 1); this.G.sound.boom(.3); } continue; }
      if (s.state !== 'fall') { this.live.splice(i, 1); continue; }
      const len = Math.max(1.5, V.set(s.c[0] - s.pivot[0], s.c[1] - s.pivot[1], s.c[2] - s.pivot[2]).length() * 1.6); // free swing of a hinged plate
      s.w += 1.5 * 9.8 / len * dt * (s.roof ? Math.max(.35, Math.cos(s.a * .8)) : Math.max(.08, Math.sin(s.a + .05))); s.a += s.w * dt; this.pose(s); if (s.a >= s.end) { this.land(s); this.live.splice(i, 1); }
    }
  }
}

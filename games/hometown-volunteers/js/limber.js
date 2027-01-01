// Looser people: a lean into every start, stop and bend, hips that follow a beat behind the eyes, feet that step around in a turn,
// and a stretch now and then. It works on every Person, in any clothes. Moves: Booca All Sports (booca.org, CC BY 4.0).
import { H } from './human.js';
import { clamp, damp, wrapAngle } from './util.js';
const rnd = (a, b) => a + Math.random() * (b - a), G = () => window.G;
const NECK = ['neck', 'shoulder'], ALL = ['neck', 'shoulder', 'sidebend', 'chest', 'armcircle'];
const geared = p => p.ff || p.look.wear === 'turnout';
// Nobody stretches with work in their hands, in a talk, on a bad call or right next to somebody.
function idle(p) {
  if (p.down || p.sit || p.carry || p.reach || p.prop || p.hold || p.cough || p.wave || p.act || p.solo || p.talking || p.touch || p.kneel > .05 || p.crouch > .1 || p.stance || p.side?.busy || p.runner?.moves?.now) return false; const g = G(), m = g?.me; if (!m) return false;
  if (p === m) return g.state === 'foot' && !g.pd?.talk && !g.fading && !!(g.call?.roam || g.aside) && !g.focus && !(p.aim && !p.stowed && p.byTool?.[p.tool || 0]); return !!(p.folk || p.easy) && Math.hypot(m.x - p.x, m.z - p.z) > 2.6;
}
export class Limber {
  constructor(p) { this.p = p; this.yaw = null; this.lx = this.lz = this.vx = this.vz = 0; this.lag = 0; this.turnW = 0; this.a = 0; this.dir = 1; this.still = 0; this.wait = rnd(6, 30); this.w = 0; this.turn = null; this.now = null; }
  tick(dt, sp, loose) {
    const p = this.p; if (this.yaw === null || Math.abs(wrapAngle(p.yaw - this.yaw)) > 2.9 && !dt) this.yaw = p.yaw; if (!(dt > 0)) { this.yaw = p.yaw; this.vx = p.vx; this.vz = p.vz; return; } if (dt > .12) dt = .12;
    // the lean: into a start, back on a stop, into the inside of a bend
    const ax = clamp((p.vx - this.vx) / dt, -14, 14), az = clamp((p.vz - this.vz) / dt, -14, 14); this.vx = p.vx; this.vz = p.vz; const k = loose ? .019 : 0; let x = ax * k, z = az * k; const l = Math.hypot(x, z), top = p.carry ? .05 : .17; if (l > top) { x *= top / l; z *= top / l; } this.lx = damp(this.lx, x, 7, dt); this.lz = damp(this.lz, z, 7, dt);
    // hips and feet come around after the head and chest
    const was = this.yaw, d = wrapAngle(p.yaw - was), fast = sp > .4 ? 14 : 5.5; let s = d * (1 - Math.exp(-dt * fast)); const cap = (sp > .4 ? 12 : 4.6) * dt; s = clamp(s, -cap, cap); if (Math.abs(d - s) > .75) s = d - Math.sign(d) * .75; if (!loose || Math.abs(d) > 2.6) s = d; this.yaw = wrapAngle(was + s); this.lag = wrapAngle(this.yaw - p.yaw);
    const C = H.clips.turnL, on = loose && C && sp < .35; if (on && Math.abs(s) / dt > .5) { const e = Math.sign(s); if (this.turnW < .1 || e !== this.dir) { if (this.turnW < .25) { this.dir = e; this.a = 0; } } this.still = 0; } else this.still += dt; if (on && Math.sign(s) === this.dir) this.a += Math.abs(s);
    this.turnW = damp(this.turnW, on && this.still < .12 ? 1 : 0, this.still < .12 ? 14 : 7, dt); if (this.turnW > .02 && C) { const h = C.x.h, n = h.length, all = h[n - 1]; if (this.a >= all) this.a -= all; let i = 0; while (i < n - 2 && h[i + 1] < this.a) i++; const u = clamp((this.a - h[i]) / Math.max(1e-3, h[i + 1] - h[i])); this.turn = { k: 'turnL', t: (i + u) / 30, flip: this.dir < 0 }; } else this.turn = null;
    // a stretch
    const n = this.now; if (n) { n.t += dt; if (n.t > n.T || sp > .2 || !idle(p)) this.now = null; } else if (loose && sp < .05 && H.clips.neck && (this.wait -= dt) <= 0) { this.wait = rnd(18, 50); if (p.root.visible && idle(p)) { const L = geared(p) ? NECK : ALL, k = L[Math.floor(Math.random() * L.length)], c = H.clips[k]; this.last = { k, flip: Math.random() < .5 }; this.now = { t: 0, T: k === 'armcircle' ? c.T * 4 : c.T - .2 }; this.last.n = this.now; } } this.w = damp(this.w, this.now ? 1 : 0, 3.2, dt);
  }
  // Laid over the blended clips, before the body is placed.
  lay(g, room) { const T = this.turn; if (T && this.turnW > .02) g.layer(T.k, T.t, .16 * this.turnW * room, this.turnW * room, T.flip); if (this.w > .01 && this.last) { const L = this.last, e = ['neck'].includes(L.k); g.layer(L.k, L.n.t, this.w * room, 0, L.flip, 0, e ? .0 : 1); } }
}

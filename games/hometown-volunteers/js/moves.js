// Jumping, leaping and rolling over for the runners. Real recorded moves, started now and then when somebody is near enough to see them.
// Only people out for a run do this by themselves (p.lap: laps in the park, p.jog: out around town). Nobody hurt, seated, talking or being questioned.
import { H } from './human.js';
import { damp } from './util.js';

const rnd = (a, b) => a + Math.random() * (b - a), G = () => window.G;
const calm = p => !(p.down || p.sit || p.carry || p.reach || p.prop || p.hold || p.cough || p.wave || p.aim || p.act || p.solo || p.crowd || p.gone || p.talking || p.busy || p.kneel > .05 || p.side?.busy);
/** Grass with room to lie down: no road, walk, wall, tree, bench or person within reach. */
export function lawn(x, z, r = 2, me) {
  const T = G()?.town, q = { x, z }; if (!T || !T.clear(x, z, r)) return false; T.pushOut(q, r); if (Math.hypot(q.x - x, q.z - z) > .01) return false;
  for (const p of [...(G().cast || []), ...(G().life?.people || [])]) if (p !== me && p.root?.visible && Math.hypot(p.x - x, p.z - z) < r + .8) return false; return true;
}
export class Moves {
  constructor(run) { this.run = run; this.now = null; this.stand = 0; this.next = { leap: rnd(3, 9), jumper: rnd(.6, 2), rollover: rnd(4, 14) }; }
  start(k) { this.now = { k, t: 0, T: H.clips[k].T }; return this.now; }
  stop() { const p = this.run.host; if (this.held) { if (p.still === true) p.still = false; this.held = false; } this.now = null; } // a story that has since stopped them (still = 1) keeps them
  /** The arms' way through the roll is worked out ahead, a small step a frame. True once it is ready. */
  ready() { const c = this.run.clear; if (c.path) return true; (this.plan ||= this.run.planRoll()).next(); return !!c.path; }
  /** Once a frame, before the pose. Answers with the move under way, if there is one. */
  tick(dt) {
    const p = this.run.host, n = this.now, N = this.next; if (n) { n.t += dt; if (n.t >= n.T || p.down || p.sit || p.act || p.gone || n.k === 'rollover' && (p.talking || this.held && p.still !== true)) this.stop(); return this.now; }
    if (!(dt > 0) || !(p.lap || p.jog) || !p.root.visible || this.run.far > 45 || !calm(p)) return null; const sp = Math.hypot(p.vx || 0, p.vz || 0); this.stand = sp < .25 ? this.stand + dt : 0;
    if (sp > 2.1 && sp < 3.4 && !p.mat && this.run.far < 32 && (N.leap -= dt) <= 0) { N.leap = rnd(8, 16); return this.start('leap'); }
    if (p.lap && p.hop && !p.still && this.stand > .3 && (N.jumper -= dt) <= 0) { N.jumper = rnd(3.5, 7); return this.start('jumper'); }
    if (p.lap && sp > 1 && !p.still) { const m = G()?.state === 'foot' ? G().me : null, d = m ? Math.hypot(m.x - p.x, m.z - p.z) : 99; if (d > 7 && d < 34 && (N.rollover -= dt) <= 0 && this.ready() && lawn(p.x, p.z, 1.7, p)) { N.rollover = rnd(35, 70); p.still = this.held = true; return this.start('rollover'); } }
    return null;
  }
}
/** Out around town: now and then a runner steps onto the grass beside the street, warms up, rolls over, gets up and runs on. True while this has hold of them. */
export function mat(life, p, dt, stop) {
  const M = p.runner?.moves, g = life.G; if (!M || !(dt > 0)) return false; const m = p.mat, me = g.state === 'foot' ? g.me : g.eng, d = Math.hypot(me.x - p.x, me.z - p.z);
  if (!m) {
    if (stop || !p.walk || p.walk.road || !calm(p) || g.state !== 'foot' && g.state !== 'drive' || d < 8 || d > 38 || (M.next.rollover -= dt) > 0 || !M.ready()) return false;
    const L = life.lane(p.walk, 0); for (const o of [3, 4.5, -3, -4.5, 6]) { const x = p.x + L[2] * 5 - L[3] * o * p.walk.side, z = p.z + L[3] * 5 + L[2] * o * p.walk.side; if (lawn(x, z, 1.7, p) && lawn((x + p.x) / 2, (z + p.z) / 2, .4, p)) { p.mat = { x, z, t: 0 }; return true; } } M.next.rollover = 2; return false;
  }
  m.t += dt; const dx = m.x - p.x, dz = m.z - p.z, l = Math.hypot(dx, dz) || 1, end = () => { p.mat = null; M.next.rollover = rnd(45, 90); return false; };
  p.waved = 1; if (!m.k) { if (stop || m.t > 9) return end(); if (l > .45) { const v = Math.min(p.pace, .7 + l * 1.1); p.vx = damp(p.vx, dx / l * v, 5, dt); p.vz = damp(p.vz, dz / l * v, 5, dt); p.x += p.vx * dt; p.z += p.vz * dt; const y = Math.atan2(dx, dz) - p.yaw; p.yaw += Math.atan2(Math.sin(y), Math.cos(y)) * (1 - Math.exp(-dt * 6)); return true; } m.k = 1; m.t = 0; }
  p.vx = damp(p.vx, 0, 9, dt); p.vz = damp(p.vz, 0, 9, dt); if (Math.hypot(p.vx, p.vz) < .05) p.vx = p.vz = 0; if (M.now) return true;
  if (stop && m.k < 4) return end(); if (m.t > .8 && m.k < 3) { m.k++; m.t = -1.4; M.start('jumper'); } else if (m.t > .8 && m.k === 3) { m.k = 4; m.t = 0; M.start('rollover'); } else if (m.t > .5 && m.k === 4) return end(); return true;
}

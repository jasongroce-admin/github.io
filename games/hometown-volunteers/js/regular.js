// The regular at the court: a townsperson who shoots around by themself. Same body, same moves as you.
import { Baller, MOVES } from './baller.js';
import { H } from './human.js';
import { Person, stranger } from './person.js';
import { clamp, damp, wrapAngle } from './util.js';
const pick = L => L[Math.floor(Math.random() * L.length)], rnd = (a, b) => a + Math.random() * (b - a);
// Two regulars, one for each court, so nobody is in two places.
const WHO = [{ seed: 311, f: 0, n: 'Dribbles McGurk', top: '#b5452c', legs: '#23262b' }, { seed: 128, f: 1, n: 'Swishy Trubblefield', top: '#2f5b8f', legs: '#2b2f36' }]; let used = 0;
const CHEER = ['That one was for my knees.', 'You saw that. Tell everybody.', 'Still got it. Most of it.', 'Nothing but net. And a little rim.'];
export class Regular {
  // as: somebody who is already there and plays in their own way: { m, n, cheer, yours, moves, slow, ball }
  constructor(court, as) {
    if (as) { this.as = as; this.court = court; this.who = { n: as.n }; this.m = as.m; this.m.tool = 5; this.R = court.rims[0]; this.y = new Baller(court, this.m); this.y.brain = this; this.back(as.ball); return; }
    const G = court.G, w = this.who = WHO[used++ % WHO.length], s = stranger(w.seed), f = w.f, look = { ...s, tall: f ? .97 : 1.05, shape: { ...s.shape, female: f, old: 0, heavy: 0, slim: .4, strong: .3, squareFace: f ? 0 : .3 }, hairStyle: f ? 'bun' : 'buzz', beard: 0, topKind: 'plain', top: w.top, legKind: 'plain', legs: w.legs, sleeve: .55, jacket: 0, collar: 0, hat: 0, glasses: 0, shoe: '#e6e4de' };
    this.court = court; const m = this.m = new Person(G.scene, 'civilian', { look }); m.tool = 5; m.name = w.n; const R = court.rims[court.rims.length - 1]; m.place(R.x + R.d[0] * 5, R.z + R.d[1] * 5, Math.atan2(-R.d[0], -R.d[1])); this.R = R; this.y = new Baller(court, m); this.y.brain = this; this.t = 0; this.ball = court.balls[court.balls.length - 1]; this.ball.by = this.y; this.y.take(this.ball); this.plan();
  }
  back(b) { this.t = 0; this.in = false; this.ball = b; b.by = this.y; this.y.take(b); this.plan(); }
  show(on) { this.m.root.visible = on; this.on = on; }
  dispose() { this.m.dispose(); }
  made() { const G = this.court.G, me = G.me; if (G.state === 'foot' && Math.hypot(me.x - this.m.x, me.z - this.m.z) < 9 && Math.random() < (this.as ? .22 : .16)) G.radio(this.who.n, pick(this.as?.cheer || CHEER)); }
  // Somebody else's shot went in.
  saw() { const G = this.court.G; if (this.as?.yours && Math.random() < .25) G.radio(this.who.n, pick(this.as.yours)); }
  // Where to go and what to throw up from there.
  plan() {
    const me = this.court.G.me; this.R = this.court.rims.map(r => [Math.hypot(r.x - me.x, r.z - me.z), r]).sort((p, q) => q[0] - p[0])[0][1]; const R = this.R, L = (this.as?.moves || ['jump', 'jump', 'jump', 'set', 'back', 'fade', 'hook', 'lay', 'lay', 'euro', 'drop', 'dunk']).filter(q => this.as || q !== this.last), k = this.last = pick(L), r = { jump: rnd(3.6, 6.6), set: 4.4, back: rnd(5, 6), fade: rnd(3, 4.4), hook: rnd(2.4, 3.4), lay: 5.6, euro: 5.8, drop: 1.8, dunk: 6 }[k], a = Math.atan2(R.d[0], R.d[1]) + (k === 'set' ? 0 : rnd(-.95, .95)); this.k = k; this.to = [R.x + Math.sin(a) * r, R.z + Math.cos(a) * r]; this.near = .5; this.t = 0; this.hold = rnd(.4, 1.5);
  }
  walk(dt, x, z, top, near) { const m = this.m, dx = x - m.x, dz = z - m.z, l = Math.hypot(dx, dz) || 1, v = l < near ? 0 : Math.min(top * (this.as?.slow || 1), .5 + l * 1.3); m.vx = damp(m.vx, dx / l * v, 6, dt); m.vz = damp(m.vz, dz / l * v, 6, dt); if (!v && Math.hypot(m.vx, m.vz) < .06) m.vx = m.vz = 0; m.x += m.vx * dt; m.z += m.vz * dt; return l; }
  face(dt, a) { const m = this.m; m.yaw += wrapAngle(a - m.yaw) * (1 - Math.exp(-dt * 7)); }
  update(dt) {
    if (!this.on) return; const { m, y, R, court, ball: b } = this, me = court.G.me; this.t += dt; const rim = Math.atan2(R.x - m.x, R.z - m.z), sp = Math.hypot(m.vx, m.vz); let out = null;
    if (this.hush && !y.mo) { this.t = 0; m.vx = damp(m.vx, 0, 8, dt); m.vz = damp(m.vz, 0, 8, dt); this.face(dt, Math.atan2(me.x - m.x, me.z - m.z)); if (y.ball) y.dribble(dt); m.update(dt); m.root.position.y = y.lift; if (y.ball) court.carry(y, dt); return; }
    if (y.mo) { const say = y.step(dt, false); m.yaw = y.turn ?? m.yaw; if (say === 'hit') out = y.mo; else if (say === 'end' || y.mo.shot && y.mo.t > y.land + .3) { const big = y.mo.name === 'dunk'; y.stop(); y.done(); this.t = 0; if (big && Math.random() < (this.as ? .25 : .6)) y.cheer(); } }
    else if (y.party(dt)) this.face(dt, Math.atan2(me.x - m.x, me.z - m.z));
    else if (y.ball) {
      if (this.in) { const d = Math.hypot(R.x - m.x, R.z - m.z); this.walk(dt, R.x, R.z, this.k === 'dunk' ? 4.3 : 3.4, 0); this.face(dt, rim); y.dribble(dt); if (d < (H.clips[MOVES[this.k].k].x.rim[1] + (this.k === 'dunk' ? 1.2 : .15)) * y.tall) { this.in = false; this.shoot(); } }
      else { const l = this.walk(dt, ...this.to, 2.6, .35); this.face(dt, sp > .6 && Math.abs(wrapAngle(Math.atan2(m.vx, m.vz) - rim)) < 1.2 ? Math.atan2(m.vx, m.vz) : rim); y.dribble(dt); if (l > .6) { this.stay = 0; if (this.t > 9) this.plan(); } else { this.stay = (this.stay || 0) + dt; if (!this.did && this.stay > .25 && Math.random() < .5) y.cross(); this.did = 1; if (this.stay > this.hold && !y.trick && Math.abs(wrapAngle(rim - m.yaw)) < .25) { this.did = 0; if (/lay|euro|dunk/.test(this.k)) this.in = true; else this.shoot(); } } }
    } else { const d = this.walk(dt, b.p.x, b.p.z, b.t < 1.2 ? 1 : 3.2, .75); this.face(dt, Math.atan2(b.p.x - m.x, b.p.z - m.z)); if (d < 1 && b.p.y < 1.4 && (b.down || !b.live)) { y.take(b); this.plan(); } }
    const dx = m.x - me.x, dz = m.z - me.z, l = Math.hypot(dx, dz); if (l < .75 && l > .01 && !y.mo) { m.x += dx / l * (.75 - l); m.z += dz / l * (.75 - l); } m.up = 0; m.update(dt); m.root.position.y = y.lift; m.root.position.x = 0; if (out) court.launch(y, out); else if (y.ball) court.carry(y, dt);
  }
  shoot() { const o = this.y.start(this.k, this.R); if (this.k === 'dunk') o.style = pick(['one', 'two', 'mill', 'spin', 'glide', 'twister']); if (this.as && this.k === 'dunk') o.style = pick(['one', 'two', 'mill', 'spin', 'rev', 'flip', 'twister', 'clear', 'glide'].filter(q => q !== this.was)); this.was = o.style; o.err = (Math.random() + Math.random() - 1) * (this.as?.err ?? .16); }
}

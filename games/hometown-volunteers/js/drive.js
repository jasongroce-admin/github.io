// How a vehicle drives. Four tires with real grip limits, weight that shifts when you brake and turn,
// an automatic gearbox, and brakes and stability control that work the way they do on the road.
// On pavement the tires keep the vehicle on the line you steer; rain, snow and wet grass loosen that a little at a time. Yards are rough and slow, but every vehicle can always drive out of one.
// Distances are meters, speeds meters a second. Forward is (sin yaw, cos yaw); right turns are positive.
import { paved } from './lot.js';
import { WX } from './wx.js';
import { clamp, damp, lerp, smooth, wrapAngle } from './util.js';

// a, b: front and rear axle from the middle. red: road speed at redline in each gear. F: push at the wheels in first gear.
// calm: a heavy truck in steady hands. The wheel is fed in, the pedals and shifts are eased, and the body leans once and settles instead of rocking.
export const SPECS = {
  engine: { m: 14500, easy: .9, a: 2.94, b: 1.95, h: 1.35, mu: .80, B: 9, F: 52000, red: [6.2, 10.4, 15.6, 22, 30], shift: .34, brake: 0.68, bias: .48, lat: 3.6, lock: .68, turn: 1.5, back: 1.9, esc: 7, rear: 1, calm: 1, roll: .020, pitch: .0095, k: 26, c: 9.6, drag: 4.2, r: .52, top: 25, idle: 620, max: 2500, up: 1.5 },
  patrol: { m: 2080, easy: .56, a: 1.42, b: 1.45, h: .60, mu: 1.02, B: 11.5, F: 11800, red: [14, 22, 32, 45, 62], shift: .15, brake: 0.86, lat: 5.2, lock: .60, turn: 2.0, back: 2.6, esc: 7, rear: .56, roll: .0068, pitch: .0052, k: 78, c: 9.5, drag: .52, r: .3635, top: 40, idle: 700, max: 6500, up: 1.9 },
  rescue: { m: 3950, a: 2.10, b: 2.14, h: .92, mu: .92, B: 10.5, F: 15500, red: [11, 18, 27, 38, 50], shift: .2, brake: 0.78, lat: 4.2, lock: .64, turn: 1.8, back: 2.3, esc: 7, rear: 1, calm: 1, roll: .0105, pitch: .0065, k: 48, c: 12.8, drag: .95, r: .42, top: 31, idle: 650, max: 3400, up: 1.7 },
  medic: { m: 4600, a: 1.9, b: 1.7, h: 1, mu: .88, B: 10, F: 16500, red: [10, 17, 26, 38], shift: .22, brake: 0.75, lat: 3.8, lock: .6, turn: 1.7, back: 2.2, esc: 7, rear: 1, roll: .012, pitch: .008, k: 48, c: 8, drag: 1.2, r: .35, top: 31, idle: 650, max: 4500, up: 1.6 }
};
const G0 = 9.81, tire = (a, B) => Math.sin(1.38 * Math.atan(B * a)); // grip builds, peaks, then lets go a little

export class Chassis {
  constructor(spec) { this.k = spec; this.reset(); }
  reset() { Object.assign(this, { vx: 0, vy: 0, r: 0, gas: 0, brk: 0, gear: 0, shiftT: 0, rev: 0, revT: 0, ax: 0, ay: 0, slipF: 0, slipR: 0, spin: 0, grass: 0, rpm: .1, wheel: 0, abs: 0, squeal: 0, bend: 0, wv: 0, cut: 0, lift: 0, held: 0, stay: 0 }); }
  // e: the vehicle (x, z, yaw, steer). In: gas -1..1, steer -1..1 (right is +), hand: hard stop.
  step(dt, e, gas, steer, hand, road) {
    const k = this.k, sp = Math.abs(this.vx), L = k.a + k.b; this.grass = road.grass; const mu = k.mu * lerp(1, .64, road.grass) * (road.loose ? .74 : 1) * lerp(1, road.grass > .5 ? .74 : .82, WX.wet) * lerp(1, .56, WX.snow);
    // pedals: a key goes down fast but not instantly, which is what makes a smooth start possible
    let go = Math.max(0, gas), stop = Math.max(0, -gas); if (this.rev) { const t = go; go = stop; stop = t; }
    if (gas > -.02) this.held = 0; else if (!this.rev && sp > .6) this.held = 1; // a brake pressed while rolling only ever stops you. Let go and press again to back up
    this.stay = this.held && sp < .35 ? this.stay + dt : 0; this.lift = damp(this.lift, Math.abs(gas) < .05 ? 1 : 0, 5, dt); // seconds held at a stop; foot off both pedals
    if (!this.rev && gas < -.02 && sp < .35 && !this.held) { this.revT += dt; if (this.revT > .12) { this.rev = 1; this.gear = 0; } } else if (this.rev && gas > .02 && sp < .5) { this.rev = 0; this.revT = 0; } else if (gas > -.02) this.revT = 0;
    { const cap = road.cap ?? k.top; if (!this.rev) go *= clamp((cap - sp) / 1.8) * (road.push ? 1 : k.easy || .72); go *= 1 - (road.push ? .5 : .85) * this.bend; } if (hand) { stop = Math.max(stop, 1); go = 0; }
    this.gas = damp(this.gas, go, go > this.gas ? k.up : k.calm ? 5 : 14, dt); this.brk = damp(this.brk, stop, stop > this.brk ? hand ? 12 : 7 : k.calm ? 9 : 16, dt);
    // steering: how far the wheels can usefully turn shrinks with speed. The driver feeds the wheel in and it runs back by itself
    const top = Math.min(k.lock, Math.atan(L * k.lat * (mu / k.mu) / Math.max(9, this.vx * this.vx)) + .008); let want = steer * top;
    const drift = sp > 6 ? Math.atan2(this.vy, sp) : 0; if (Math.abs(drift) > .06 && !this.rev) want = clamp(want + drift * .75, -k.lock, k.lock); // catch a slide
    if (!steer && road.hold !== undefined && !this.rev) want += clamp(road.hold, -.35, .35) * top * .55 * smooth(3, 9, sp);
    const toward = Math.abs(want) > Math.abs(this.wheel) && want * this.wheel >= 0, rate = (toward ? k.turn : k.back) * lerp(1, .42, smooth(5, 17, sp));
    if (k.calm) { const most = toward ? Math.min(rate, top / .2) : k.back; this.wv = damp(this.wv, clamp((want - this.wheel) * 11, -most, most), 45, dt); this.wheel += this.wv * dt; } else this.wheel += clamp((want - this.wheel) * 9, -rate, rate) * dt;
    const lean = steer ? clamp(Math.abs(this.wheel) / top) * smooth(5, 10, sp) : 0; this.bend = k.calm ? damp(this.bend, clamp((lean - .2) / .8), 4, dt) : lean; // a held turn eases off the gas and scrubs speed, so corners stay tight
    e.steer = this.wheel; this.hard = hand; // a normal stop eases off at the very end, so the truck does not nod
    const n = Math.max(1, Math.ceil(dt / .007)), h = dt / n; for (let i = 0; i < n; i++) this.sub(h, e, mu, road);
    this.squeal = damp(this.squeal, clamp((Math.max(Math.abs(this.slipF), Math.abs(this.slipR)) - .10) * 7 + this.abs * .3) * smooth(2, 6, sp) * (1 - road.grass), 12, dt);
  }
  sub(h, e, mu, road) {
    const k = this.k, L = k.a + k.b, d = this.wheel, vx = this.vx, sp = Math.abs(vx), W = k.m * G0;
    // weight moves to the nose under braking and to the back wheels under power
    const shift = clamp(this.ax * k.h * k.m / L, -W * .32, W * .32), Nf = W * k.b / L - shift, Nr = W * k.a / L + shift;
    // engine and gearbox
    const red = k.red[this.gear], full = this.gas; let u = sp / red; if (this.shiftT > 0) this.shiftT -= h; else if (!this.rev) { if (u > lerp(.52, .95, full) && this.gear < k.red.length - 1) { this.gear++; this.shiftT = k.shift; } else if (this.gear && sp < k.red[this.gear - 1] * lerp(.34, .74, full)) { this.gear--; this.shiftT = k.shift * .7; } }
    u = sp / k.red[this.gear]; const conv = Math.max(u, .16 + .34 * this.gas * (1 - smooth(.2, .6, u))), curve = .62 + .55 * Math.sin(Math.min(1, conv) * 2.35) - (u > 1 ? (u - 1) * 6 : 0), F0 = k.F * k.red[0] / k.red[this.gear] * Math.max(0, curve) * this.gas * (k.calm ? 1 - this.cut : this.shiftT > 0 ? .25 : 1) * (1 + road.grass * 1.1 * smooth(8, 3, sp)) * (this.rev ? .62 * clamp(1 - sp / 6.5) : clamp((k.top - sp) / 1.5));
    if (k.calm) this.cut = damp(this.cut, this.shiftT > 0 ? .4 : 0, 9, h);
    this.rpm = damp(this.rpm, clamp(conv, .1, 1.04), this.shiftT > 0 ? 18 : 9, h); let drive = F0 * (this.rev ? -1 : 1);
    // brakes: near the limit the anti-lock pulses instead of letting the wheels slide
    const s = Math.sign(vx) || 1, need = this.brk * k.brake * W * (k.calm && !this.hard ? lerp(.6, 1, smooth(0, 1.6, sp)) : 1), f0 = k.bias || .62; let bf = Math.min(need * f0, mu * Nf * .96), br = Math.min(need * (1 - f0), mu * Nr * .93); this.abs = need * f0 > mu * Nf * .96 && sp > 3 ? 1 : 0;
    const coast = this.lift * k.m * 1.15 * smooth(0, 2, sp) + this.bend * k.m * 1.9 + (1 - this.gas) * k.m * (.42 + .25 / (this.gear + 1)) * (sp > .3 ? 1 : 0), rollR = W * (.011 + road.grass * (.045 + WX.mud * .02) + (road.loose ? .012 : 0)) + road.grass * k.m * sp * (.10 + WX.mud * .045);
    // lugged tires always find something to bite in a yard, however slick it is sideways
    let Ff = drive * (1 - k.rear), Fr = drive * k.rear; const dig = Math.max(mu, k.mu * .56 * road.grass), tf = dig * Nf * .97, tr = dig * Nr * .97; this.spin = Math.max(0, Math.abs(Fr) - tr) / tr; Ff = clamp(Ff, -tf, tf); Fr = clamp(Fr, -tr, tr); // traction control
    const xf = Ff - s * bf, xr = Fr - s * br, resist = s * (coast + rollR + k.drag * vx * vx);
    // sideways grip is whatever braking and power leave over
    const den = Math.max(sp, 2.6), af = Math.atan2(this.vy + k.a * this.r, den) - d * s, ar = Math.atan2(this.vy - k.b * this.r, den); this.slipF = af; this.slipR = ar;
    const left = (x, N) => Math.sqrt(Math.max(.05, 1 - (x / (mu * N)) ** 2)), yf = -mu * Nf * left(xf, Nf) * tire(af, k.B), yr = -mu * Nr * left(xr, Nr) * tire(ar, k.B * 1.12);
    // stability control brakes one side to line the nose up with the wheel.
    const goal = clamp(vx * Math.tan(d) / L, -mu * G0 / den * .95, mu * G0 / den * .95), I = k.m * k.a * k.b * 1.05, Mz = (goal - this.r) * I * k.esc * smooth(4, 9, sp);
    const cd = Math.cos(d), sd = Math.sin(d), Fx = xr + xf * cd - yf * sd * smooth(1.6, 5.5, sp) - (sp > .3 || this.gas ? k.m * G0 * (road.slope || 0) : 0), Fy = yr + yf * cd + xf * sd; let nx = vx + (Fx / k.m + this.vy * this.r) * h, ny = this.vy + (Fy / k.m - vx * this.r) * h, nr = this.r + ((k.a * (yf * cd + xf * sd) - k.b * yr + Mz) / I) * h;
    const rs = Math.min(Math.abs(nx), Math.abs(resist) / k.m * h); nx -= Math.sign(nx) * rs; if (vx * nx < 0 && this.brk > .05 && !this.gas) nx = 0; if (this.brk > .3 && this.gas < .02 && Math.abs(nx) < .12) nx = 0; if (sp < .25 && !this.gas) nx *= 1 - Math.min(1, 9 * h);
    // at a crawl the wheels simply roll where they point, and with good grip they very nearly do at any speed
    const hold = clamp((mu / k.mu - .34) / .6), w = smooth(1.6, 5.5, sp) * (1 - .92 * hold), kr = nx * Math.tan(d) / L; nr = lerp(damp(nr, kr, 30, h), nr, w); ny = lerp(damp(ny, kr * k.b, 30, h), ny, w);
    this.ax = damp(this.ax, (nx - vx) / h, 16, h); this.ay = damp(this.ay, nx * nr, 16, h); this.vx = nx; this.vy = ny; this.r = nr;
    e.yaw -= nr * h; const s1 = Math.sin(e.yaw), c1 = Math.cos(e.yaw); e.x += (s1 * nx - c1 * ny) * h; e.z += (c1 * nx + s1 * ny) * h;
  }
  // Something solid at a point (forward f, right l of the middle), pushing along world normal nx, nz. mass: what was hit. Returns the bump speed.
  bump(e, f, l, nx, nz, mass = Infinity, ox = 0, oz = 0, soft = .12) {
    const s = Math.sin(e.yaw), c = Math.cos(e.yaw), nf = nx * s + nz * c, nr = -nx * c + nz * s, vf = this.vx - this.r * l, vr = this.vy + this.r * f, of = ox * s + oz * c, or = -ox * c + oz * s, vn = (vf - of) * nf + (vr - or) * nr; if (vn >= 0) return 0;
    const k = this.k, I = k.m * k.a * k.b * 1.4, arm = f * nr - l * nf, inv = 1 / k.m + arm * arm / I + 1 / mass, j = -(1 + soft) * vn / inv; this.vx += j * nf / k.m; this.vy += j * nr / k.m; this.r += j * arm / I; const tf = -nr, tr = nf, vt = (vf - of) * tf + (vr - or) * tr, jt = -clamp(vt / inv, -j * .22, j * .22); this.vx += jt * tf / k.m; this.vy += jt * tr / k.m; this.r += jt * (f * tr - l * tf) / I * .5; this.r = clamp(this.r, -2.5, 2.5); this.j = j; return -vn;
  }
}
// Body on its springs. Wheels stay on the road, the body leans, dips and squats above them.
export class Springs {
  constructor(k) { this.k = k; this.roll = this.rv = this.pitch = this.pv = this.y = this.yv = this.ax = this.ay = 0; this.way = 0; }
  step(dt, ch) {
    const k = this.k, n = Math.max(1, Math.ceil(dt / .012)), h = dt / n, sp = Math.abs(ch.vx); for (let i = 0; i < n; i++) {
      this.way += sp * h; this.ax = k.calm ? damp(this.ax, ch.ax, 7, h) : ch.ax; this.ay = k.calm ? damp(this.ay, ch.ay, 9, h) : ch.ay; const g = ch.grass, w = this.way, rough = (g * (k.calm ? .016 : .030) + (k.calm ? .0012 : .0022)) * Math.min(1, sp / 6), q = (Math.sin(w * 1.9) + Math.sin(w * 3.7 + 1) * .6 + Math.sin(w * .77) * .8) * rough, t = (Math.sin(w * 1.3 + 2) + Math.sin(w * 2.9)) * rough * .7;
      this.rv += (-(this.roll - this.ay * k.roll / 1.6 * .62 - t * .5) * k.k - this.rv * k.c) * h; this.pv += (-(this.pitch + this.ax * k.pitch * .8 - q * .3) * k.k - this.pv * k.c) * h; this.yv += (-(this.y - q) * k.k * 1.4 - this.yv * k.c) * h; this.roll += this.rv * h; this.pitch += this.pv * h; this.y += this.yv * h; }
  }
}
// What is under the wheels, and which way the lane runs, for easing the wheel straight with no keys held. It fades in, so it never tugs.
export function ground(town, e, v) {
  const slope = town.terrain ? town.terrain.slope(e.x, e.z, Math.sin(e.yaw), Math.cos(e.yaw)) : 0, rd = town.roadAt(e.x, e.z, 9), firm = paved(e.x, e.z); if (!rd) return { grass: firm ? 0 : 1, loose: false, slope }; const alley = rd.r.kind !== 'street' && rd.r.kind !== 'highway'; let hold; if (rd.edge < 0 && v > 3) { const d = Math.atan2(rd.seg.b[0] - rd.seg.a[0], rd.seg.b[1] - rd.seg.a[1]); let q = wrapAngle(e.yaw - d); if (Math.abs(q) > Math.PI / 2) q = wrapAngle(q + Math.PI); if (Math.abs(q) < .3) hold = clamp(q * 5, -.35, .35) * smooth(.3, .18, Math.abs(q)); }
  return { grass: firm ? 0 : smooth(.15, 1.5, rd.edge), loose: alley && rd.r.kind !== 'alley', hold, rd, slope };
}

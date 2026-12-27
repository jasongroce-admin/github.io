// Fire, heat and water model. No rendering in here, so it can be tested alone.
// Units: metres, seconds, deg C, kg, kW, MJ. A "cell" is one burnable patch
// (about 1.2 m square) of a wall, roof, tree, car, fence or piece of furniture.
// Values are tuned for play. This is a game, not a fire-engineering tool.
export const AMBIENT = 18;
const SB = 5.67e-11, LV = 2600; // kW/m2K4, kJ/kg to turn water to steam
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ign: ignition temp. C: surface heat capacity kJ/m2K. fuel: MJ/m2.
// hrr: heat release kW/m2 when fully burning. melt: vinyl starts to sag.
export const MATS = {
  vinyl:    { ign: 385, C: 3.4, fuel: 42, hrr: 210, melt: 155, smoke: 1.5 },
  wood:     { ign: 330, C: 5.0, fuel: 70, hrr: 190, smoke: .8 },
  shingle:  { ign: 370, C: 6.5, fuel: 72, hrr: 190, smoke: 1.4 },
  brick:    { ign: 1e9, C: 40, fuel: 0, hrr: 0, smoke: 0 },
  metal:    { ign: 1e9, C: 9, fuel: 0, hrr: 0, smoke: 0 },
  glass:    { ign: 1e9, C: 7, fuel: 0, hrr: 0, smoke: 0, crack: 210 },
  contents: { ign: 320, C: 5.0, fuel: 230, hrr: 430, smoke: 1.3 },
  foliage:  { ign: 300, C: 4.5, fuel: 9, hrr: 260, smoke: .6, damp: .5 },
  car:      { ign: 370, C: 8, fuel: 190, hrr: 330, smoke: 2.0 },
  tank:     { ign: 1e9, C: 14, fuel: 0, hrr: 0, smoke: 0 }
};

let nextId = 1;
export function makeCell(p, n, area, mat, extra) {
  const m = MATS[mat];
  return { id: nextId++, p, n, a: area, mat, m, T: AMBIENT, core: AMBIENT, fuel: m.fuel,
    wet: m.damp || 0, I: 0, on: false, open: false, pulled: false, broken: false, fallen: false,
    lining: 1, inner: false, brand: 0, q: 0, steam: 0, melt: 0, char: 0,
    up: [], side: [], down: [], obj: null, ...extra };
}

// One thing that burns: a building, tree, car, fence panel or tank.
export function makeObject(type, cells, extra) {
  const o = { type, cells, gasT: AMBIENT, enclosed: false, shell: 0, smoke: 0, Q: 0, vent: 0, ...extra };
  let x = 0, y = 0, z = 0;
  for (const c of cells) { c.obj = o; x += c.p[0]; y += c.p[1]; z += c.p[2]; o.shell += c.inner ? 0 : c.a; }
  const k = cells.length || 1;
  o.c = [x / k, y / k, z / k]; o.r = 0;
  for (const c of cells) o.r = Math.max(o.r, Math.hypot(c.p[0] - o.c[0], c.p[1] - o.c[1], c.p[2] - o.c[2]));
  // Link touching cells. Fire climbs quickly, runs sideways slowly and barely goes down.
  const reach = o.reach || 1.85;
  for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) {
    const a = cells[i], b = cells[j];
    if (a.inner !== b.inner) continue;
    const dx = a.p[0] - b.p[0], dy = a.p[1] - b.p[1], dz = a.p[2] - b.p[2];
    const lim = a.inner ? 3 : reach;
    if (dx * dx + dy * dy + dz * dz > lim * lim) continue;
    if (Math.abs(dy) < .35) { a.side.push(b); b.side.push(a); }
    else if (dy < 0) { a.up.push(b); b.down.push(a); }
    else { a.down.push(b); b.up.push(a); }
  }
  // Each patch remembers the nearest furniture, so heat follows the fire from room to room.
  const inn = cells.filter(c => c.inner);
  if (inn.length) for (const c of cells) c.room = inn.map(i => [Math.hypot(i.p[0] - c.p[0], (i.p[1] - c.p[1]) * .5, i.p[2] - c.p[2]), i]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(q => q[1]);
  return o;
}

export class FireSim {
  constructor({ wind = [2, 0], random = Math.random } = {}) {
    this.objects = []; this.wind = wind; this.random = random; this.t = 0;
    this.emitters = []; this.events = []; this.sources = []; // objects that could be woken up
    this.burning = 0; this.hot = 0; this.waterUsed = 0;
    this.grip = 0; // 0..1, how far the hose crews have the upper hand. Slows growth, spread and relighting.
  }
  add(o) { this.objects.push(o); return o; }
  emit(type, data) { this.events.push({ type, ...data }); }

  gather() {
    // Group burning cells into 2.4 m blocks so radiation stays cheap on phones.
    const map = new Map(), g = 2.4;
    this.burning = 0;
    const [wx, wz] = this.wind;
    for (const o of this.objects) for (const c of o.cells) {
      if (!c.on || c.I < .02) continue;
      this.burning++;
      const kw = c.a * c.I * (c.mat === 'glass' ? 420 : c.m.hrr) * .48 * (c.inner ? .12 : 1);
      const nx = c.n ? c.n[0] : 0, nz = c.n ? c.n[2] : 0;
      const x = c.p[0] + nx * .5 + wx * .14, y = c.p[1] + .6, z = c.p[2] + nz * .5 + wz * .14;
      const key = Math.floor(x / g) * 73856093 ^ Math.floor(y / g) * 19349663 ^ Math.floor(z / g) * 83492791;
      let e = map.get(key);
      if (!e) map.set(key, e = { x: 0, y: 0, z: 0, kw: 0, lit: 0 });
      e.x += x * kw; e.y += y * kw; e.z += z * kw; e.kw += kw; if (!c.inner) e.lit += kw;
    }
    this.emitters = [...map.values()];
    for (const e of this.emitters) { e.x /= e.kw; e.y /= e.kw; e.z /= e.kw; }
  }

  // Radiant heat (kW/m2) arriving at a point, optionally on a surface facing n.
  fluxAt(x, y, z, n) {
    let q = 0;
    for (const e of this.emitters) {
      const dx = e.x - x, dy = e.y - y, dz = e.z - z, d2 = Math.max(.9, dx * dx + dy * dy + dz * dz);
      if (d2 > 2500) continue;
      let cos = .5;
      if (n) { cos = (dx * n[0] + dy * n[1] + dz * n[2]) / Math.sqrt(d2); if (cos <= .02) continue; }
      q += e.kw * cos / (12.57 * d2);
    }
    return q;
  }

  step(dt) {
    this.t += dt; this.gather(); this.hot = 0;
    for (const o of this.objects) this.stepObject(o, dt);
  }

  stepObject(o, dt) {
    // Fire room: burning furniture heats trapped gas, open windows feed and vent it.
    let gasFlux = 0;
    if (o.enclosed) {
      let Q = 0, vent = o.leak ?? .5;
      for (const c of o.cells) {
        if (c.inner) { if (c.on) Q += c.a * c.I * c.m.hrr; }
        else if (c.open) vent += c.a;
      }
      o.vent = vent; o.Q = Math.min(Q, 900 + vent * 620);
      o.starved = Q > 1 ? o.Q / Q : 1;
      const loss = (o.gasT - AMBIENT) * (Math.min(o.shell, 130) * .007 + Math.min(vent, 26) * .5);
      o.gasT = clamp(o.gasT + (o.Q * .62 - loss) * dt / 120, AMBIENT, 980);
      gasFlux = SB * .9 * ((o.gasT + 273) ** 4 - 291 ** 4);
    }
    o.smoke = o.enclosed ? o.Q / 1000 : 0; if (o.steamed) o.steamed = Math.max(0, o.steamed - dt * (.022 - .013 * this.grip));
    const [wx, wz] = this.wind;
    for (const c of o.cells) {
      const m = c.m;
      if (c.fallen) { c.on = false; c.I = 0; c.T += (AMBIENT - c.T) * dt * .02; continue; }
      let room = 0; if (gasFlux > .5 && c.room) { for (const i of c.room) room = Math.max(room, i.I); room = .10 + .90 * room; }
      let q = c.inner ? gasFlux * Math.max(.22, room) * .8 : this.fluxAt(c.p[0], c.p[1], c.p[2], c.n);
      c.q = q; // outside heat only, used for warnings
      // Direct flame contact from neighbours, stronger upward and downwind.
      for (const b of c.down) if (b.on) q += 42 * b.I * (b.mat === 'glass' ? 1.3 : 1) / Math.max(1, c.down.length * .6);
      for (const b of c.side) if (b.on) {
        const w = (c.p[0] - b.p[0]) * wx + (c.p[2] - b.p[2]) * wz;
        q += (c.inner ? 21 : 7.5 + clamp(w, -2, 6) * 1.1) * b.I;
      }
      for (const b of c.up) if (b.on) q += 3.2 * b.I;
      if (c.brand > 0) { c.brand -= dt; q += 26; }
      if (o.enclosed && !c.inner && gasFlux > .5) {
        if (c.mat === 'glass') q += gasFlux * room * .75;
        else if (c.lining > 0) c.lining -= gasFlux * room * dt / 5600;
        else q += gasFlux * room * .55;
      }
      if (this.grip && !c.on) q *= 1 - .45 * this.grip; // a fire that has been hit hard has trouble taking new ground
      if (c.on) q += 26 * c.I;
      // Heat stored behind the surface feeds back and can relight it.
      if (c.core > c.T) q += (c.core - c.T) * .03;

      let E = q * dt; c.steam = 0;
      if (c.wet > 0 && (c.T > 92 || E > .5)) {
        const use = Math.min(c.wet * LV, Math.max(0, c.T - 92) * m.C + E * .9);
        const fromHeat = Math.min(use, Math.max(0, c.T - 92) * m.C);
        c.T -= fromHeat / m.C; E -= use - fromHeat; c.wet -= use / LV; c.steam = use / LV * c.a;
      }
      const loss = .012 * (c.T - AMBIENT) + SB * .9 * ((c.T + 273) ** 4 - 291 ** 4);
      c.T = clamp(c.T + (E - loss * dt) / m.C, AMBIENT, 1000);
      if (c.wet > 0) c.wet = Math.max(0, c.wet - dt * .0012);

      if (c.mat === 'glass') {
        if (!c.broken && c.T > m.crack) { c.broken = c.open = true; this.emit('glass', { cell: c }); }
        const v = c.broken && o.enclosed ? clamp((o.gasT - 330) / 330, 0, 1) * clamp(room * 1.4 - .2, 0, 1) : 0;
        c.I += (v - c.I) * Math.min(1, dt * 1.5); c.on = c.I > .03;
        continue;
      }
      if (m.melt && c.T > m.melt) c.melt = Math.min(1, c.melt + dt * (c.T - m.melt) / 2600);
      if (c.T > 230) c.char = Math.min(1, c.char + dt * (c.T - 230) / 4200);

      if (!c.on) {
        if (c.hold > 0) { c.hold -= dt; if (c.T > 200) c.T -= (c.T - 200) * dt * .3; if (c.core > 180) c.core -= (c.core - 180) * dt * .04 * (1 + this.grip); } // knocked down stays down for a while
        else if (c.fuel > 0 && c.T > m.ign && c.wet < .06) { c.on = true; c.I = Math.max(c.I, .08); this.emit('ignite', { cell: c }); }
        c.I = Math.max(0, c.I - dt * 1.2);
        // A sealed wall hides its heat from the hose. Pull it open to cool it.
        const tau = c.wet > .08 ? (c.open || c.inner || !o.enclosed ? 5 : 60 - 25 * this.grip) : 130 - 60 * this.grip;
        c.core += (Math.min(c.T, c.core) - c.core) * dt / tau;
      } else {
        const starve = c.inner ? (.35 + .65 * (o.starved ?? 1)) * clamp(1.15 - (o.steamed || 0) * 1.5, 0, 1) : 1;
        const want = clamp(1 - c.wet / .35, 0, 1) * starve * clamp(c.fuel / (m.fuel * .18), .15, 1);
        c.I += (want - c.I) * Math.min(1, dt * (want < c.I ? 2.4 : .07 * (1 - .6 * this.grip)));
        c.fuel = Math.max(0, c.fuel - m.hrr * c.I * dt / 1000 * (o.fast || 1));
        c.char = Math.min(1, c.char + dt * c.I / 22);
        c.core += (Math.min(720, c.T + 120) - c.core) * dt / 45;
        if (!o.enclosed) o.smoke += c.I * c.a * m.hrr * m.smoke / 2500;
        if (c.T < 170 && c.wet > .1 || c.inner && o.steamed > .6 && c.I < .1) { if (c.inner) { c.T = Math.min(c.T, 240); c.core = Math.min(c.core, 330); } c.on = false; c.hold = 30 + 90 * this.grip; this.emit('knock', { cell: c }); }
        else if (c.fuel <= 0) { c.on = false; c.core = Math.min(c.core, 260); }
        if (c.p[1] > 2 && this.random() < dt * .006 * c.I * Math.hypot(wx, wz)) this.emit('brand', { cell: c });
      }
      const f = m.fuel ? c.fuel / m.fuel : 1;
      if (!c.open && f < .5) { c.open = true; this.emit('open', { cell: c }); }
      if (!c.inner && m.fuel && f < .05 && o.enclosed) { c.fallen = c.open = true; this.emit('fall', { cell: c }); }
      if (c.on || c.core > 190) this.hot++;
    }
  }

  // An ember lands. Dry fuel within reach may take; wet fuel will not.
  landBrand(x, z) {
    let best = null, bd = 9;
    for (const o of this.objects) {
      if (Math.hypot(o.c[0] - x, o.c[2] - z) > o.r + 3) continue;
      for (const c of o.cells) {
        if (c.on || c.inner || !c.m.fuel || c.fallen) continue;
        const d = (c.p[0] - x) ** 2 + (c.p[2] - z) ** 2 - c.p[1] * .2;
        if (d < bd) { bd = d; best = c; }
      }
    }
    if (best) best.brand = 34;
    return best;
  }

  // kg of water arriving on one cell. fog 0..1 wets wider and steams better.
  wetCell(c, kg, fog = 0) {
    if (!c) return;
    const near = c.side.concat(c.up, c.down), share = .35 + fog * .25;
    c.wet = Math.min(1.6, c.wet + kg * (1 - share) / c.a);
    let W = 0; for (const b of near) W += b.on ? 3 : 1; // spatter finds the flames next to it
    for (const b of near) b.wet = Math.min(1.6, b.wet + kg * share * (b.on ? 3 : 1) / W / b.a);
    for (const b of c.down) b.wet = Math.min(1.6, b.wet + kg * .1 / b.a);
  }
  coolRoom(o, kg, fog = 0) {
    o.gasT = Math.max(AMBIENT + 30, o.gasT - Math.max(0, o.gasT - 100) * kg * (.035 + fog * .05));
    // Water flashing to steam in a hot room starves the parts the stream cannot reach.
    if (o.gasT > 110) o.steamed = Math.min(1, (o.steamed || 0) + kg * (.02 + fog * .012) * 160 / Math.max(80, o.shell));
    const inner = o.cells.filter(c => c.inner), A = inner.reduce((s, c) => s + c.a, 0) || 1; for (const c of inner) c.wet = Math.min(1.6, c.wet + kg * .5 / A);
  }
  pull(c) { if (!c || c.fallen || c.pulled) return false; c.pulled = c.open = true; c.lining = 0; return true; }
}

// Straight stream, narrow fog, wide fog. drag shortens reach, spread is radians.
export const PATTERNS = [
  { name: 'Straight', v: 1, drag: .011, spread: .010, fog: 0, push: 1.35 },
  { name: 'Narrow fog', v: .86, drag: .045, spread: .085, fog: .45, push: 1 },
  { name: 'Wide fog', v: .72, drag: .13, spread: .30, fog: 1, push: .4 }
];
// gpm and nozzle speed for a 1 3/4 inch line.
export const PRESSURES = [
  { name: 'Low', gpm: 95, v: 21 }, { name: 'Medium', gpm: 150, v: 27 }, { name: 'High', gpm: 185, v: 32 }
];
export const GAL = 3.785; // kg per US gallon

// Follow one packet of water until hit(ax,ay,az,bx,by,bz) returns something.
export function traceWater(p, d, speed, drag, wind, hit, maxT = 4) {
  let [x, y, z] = p, vx = d[0] * speed, vy = d[1] * speed, vz = d[2] * speed, t = 0;
  const dt = .03;
  while (t < maxT) {
    const rx = vx - wind[0] * .5, rz = vz - wind[1] * .5, s = Math.hypot(rx, vy, rz), k = drag * s * dt;
    vx -= rx * k; vy -= vy * k + 9.81 * dt; vz -= rz * k;
    const X = x + vx * dt, Y = y + vy * dt, Z = z + vz * dt, h = hit(x, y, z, X, Y, Z);
    t += dt;
    if (h) return { t, ...h };
    if (Y <= 0) { const u = y / (y - Y || 1); return { t, p: [x + (X - x) * u, 0, z + (Z - z) * u], ground: true }; }
    x = X; y = Y; z = Z;
  }
  return { t, p: [x, y, z], lost: true };
}

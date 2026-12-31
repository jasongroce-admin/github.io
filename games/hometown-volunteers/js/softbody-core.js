// Lightweight Soft-Body Animation: the core. Damped, coupled springs with fixed steps. No graphics, no dependencies.
// Offsets are measured from each anchor's rest place, in whatever unit the caller uses (metres, or fractions of a picture).

/** Spring numbers from things you can picture: mass, swings per second, and how fast it dies out (1 = no overshoot). */
export function spring({ mass = 1, freq = 2, zeta = .2 }) { const w = 2 * Math.PI * freq; return { m: mass, k: mass * w * w, c: 2 * zeta * mass * w }; }

/**
 * anchors: [{ mass, freq, zeta, max }]   max: furthest it may move, a number or [x, y, z]
 * links:   [{ a, b, freq, zeta }]        pulls two neighbours toward the same offset
 */
export class SoftSim {
  constructor({ anchors, links = [], step = 1 / 500, maxCatchUp = .1 }) {
    this.n = anchors.length; this.h = step; this.maxCatchUp = maxCatchUp; this.anchors = anchors.map(a => ({ ...a })); this.links = links.map(l => ({ ...l }));
    const A = () => new Float64Array(this.n * 3); this.x = A(); this.v = A(); this.old = A(); this.f = A(); this.push = A(); this.goal = A(); this.max = A(); this.held = new Float64Array(this.n);
    this.time = 0; this.left = 0; this.ticks = 0; this.gain = 1; this.tune();
  }
  /** Works the spring numbers out again. Scale everything at once, or change this.anchors[i] first. */
  tune({ freq = 1, zeta = 1, amount = this.gain } = {}) {
    this.gain = amount; this.S = this.anchors.map(a => spring({ mass: a.mass ?? 1, freq: (a.freq ?? 2) * freq, zeta: (a.zeta ?? .2) * zeta }));
    this.L = this.links.map(l => { const m = Math.min(this.S[l.a].m, this.S[l.b].m); return { a: l.a, b: l.b, ...spring({ mass: m, freq: (l.freq ?? 1) * freq, zeta: l.zeta ?? .2 }) }; });
    this.anchors.forEach((a, i) => { const q = a.max ?? 1; for (let d = 0; d < 3; d++) this.max[i * 3 + d] = Math.max(1e-9, (Array.isArray(q) ? q[d] ?? q[0] : q) * amount); });
    const K = this.S.map(s => s.k / s.m), C = this.S.map(s => s.c / s.m); for (const l of this.L) for (const i of [l.a, l.b]) { K[i] += 2 * l.k / this.S[i].m; C[i] += 2 * l.c / this.S[i].m; }
    K.forEach((k, i) => { if (this.h * this.h * k + 2 * this.h * C[i] >= 4) throw new Error(`Anchor ${i} is too stiff for a ${this.h * 1000} ms step. Use a smaller step or a lower freq.`); }); return this;
  }
  /** A tap: changes the speed at once. */
  kick(i, x, y = 0, z = 0) { const v = this.v, g = this.gain; v[i * 3] += x * g; v[i * 3 + 1] += y * g; v[i * 3 + 2] += z * g; }
  /** Steady acceleration until changed. Give a moving body part's own acceleration, reversed, and the soft part lags behind it. */
  accel(i, x, y = 0, z = 0) { const p = this.push, g = this.gain; p[i * 3] = x * g; p[i * 3 + 1] = y * g; p[i * 3 + 2] = z * g; }
  /** A drag: a strong, smooth pull toward a point until release(). */
  hold(i, x, y = 0, z = 0, strength = 1) { this.goal.set([x, y, z], i * 3); this.held[i] = strength; }
  release(i) { if (i === undefined) this.held.fill(0); else this.held[i] = 0; }
  reset() { for (const a of [this.x, this.v, this.old, this.push]) a.fill(0); this.held.fill(0); this.left = 0; }
  /** Moves time on by dt seconds, in equal steps. drive(t, i, out) may add an acceleration that depends on simulated time. */
  advance(dt, drive) {
    if (!(dt > 0)) return 0; this.left += Math.min(dt, this.maxCatchUp); let n = Math.floor(this.left / this.h + 1e-6); this.left = Math.max(0, this.left - n * this.h); const did = n; while (n-- > 0) this.tick(drive); return did;
  }
  tick(drive) {
    const { x, v, f, S, h, push, goal, held, max } = this, out = this.out ||= [0, 0, 0]; this.old.set(x);
    for (let i = 0; i < this.n; i++) {
      const s = S[i], j = i * 3; out[0] = out[1] = out[2] = 0; drive?.(this.time, i, out); const hk = held[i] ? s.m * 3600 * held[i] : 0, hc = held[i] ? s.m * 90 * held[i] : 0;
      for (let d = j; d < j + 3; d++) f[d] = -s.k * x[d] - s.c * v[d] + s.m * (push[d] + out[d - j] * this.gain) + (hk ? hk * (goal[d] - x[d]) - hc * v[d] : 0);
    }
    for (const l of this.L) for (let d = 0; d < 3; d++) { const a = l.a * 3 + d, b = l.b * 3 + d, q = l.k * (x[b] - x[a]) + l.c * (v[b] - v[a]); f[a] += q; f[b] -= q; }
    for (let i = 0; i < this.n; i++) {
      const j = i * 3; let r = 0; for (let d = j; d < j + 3; d++) { v[d] += f[d] / S[i].m * h; x[d] += v[d] * h; r += (x[d] / max[d]) ** 2; }   // speed first, then place
      if (!(r <= 1)) { if (!Number.isFinite(r)) { for (let d = j; d < j + 3; d++) x[d] = v[d] = 0; continue; } // stays inside its limit, and loses the speed that points outward
        r = 1 / Math.sqrt(r); let nn = 0, vn = 0; for (let d = j; d < j + 3; d++) { x[d] *= r; const q = x[d] / (max[d] * max[d]); nn += q * q; vn += q * v[d]; } if (vn > 0) for (let d = j; d < j + 3; d++) v[d] -= vn / nn * x[d] / (max[d] * max[d]); }
    }
    this.time = ++this.ticks * h;
  }
  /** Where anchor i is now, smoothed between steps. */
  get(i, out = [0, 0, 0]) { const u = this.left / this.h, j = i * 3; for (let d = 0; d < 3; d++) out[d] = this.old[j + d] + (this.x[j + d] - this.old[j + d]) * u; return out; }
  /** Kinetic plus spring energy: falls to nothing as things settle. */
  energy() { let e = 0; for (let i = 0; i < this.n * 3; i++) { const s = this.S[i / 3 | 0]; e += .5 * s.m * this.v[i] ** 2 + .5 * s.k * this.x[i] ** 2; } return e; }
}

/** Smooth falloff: 1 at the anchor, 0 at its edge and beyond, with no crease. r2 is the squared distance over the squared radius. */
export const falloff = r2 => r2 >= 1 ? 0 : (1 - r2) * (1 - r2);

/**
 * One animation loop that survives pauses, hidden tabs and stalls. frame(dt, ms) gets dt in seconds.
 * After a pause or a hidden tab the first dt is one ordinary frame, so nothing jumps.
 */
export function createLoop(frame, { doc = globalThis.document, raf = f => requestAnimationFrame(f), caf = i => cancelAnimationFrame(i) } = {}) {
  let id = 0, last = null, on = false; const hidden = () => !!doc?.hidden;
  const go = now => { id = raf(go); const dt = last === null ? 1 / 60 : Math.max(0, (now - last) / 1000); last = now; frame(dt, now); };
  const sync = () => { const run = on && !hidden(); if (run && !id) { last = null; id = raf(go); } else if (!run && id) { caf(id); id = 0; last = null; } }; doc?.addEventListener('visibilitychange', sync);
  return { start() { on = true; sync(); }, stop() { on = false; sync(); }, get running() { return !!id; }, dispose() { on = false; sync(); doc?.removeEventListener('visibilitychange', sync); } };
}

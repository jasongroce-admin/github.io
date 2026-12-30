// Nobody drives through a parked truck. Every service vehicle, wreck and parked car is a solid box here. Traffic looks ahead,
// picks a side with room and goes around; with no room it waits, then turns back. Whatever happens, the boxes never overlap.
import { clamp, damp, wrapAngle } from './util.js';

const len = q => q.L || 4.8, wide = q => q.W || q.o?.userData?.W || 1.9;
// How far a box (x, z, yaw, L by W) reaches into vehicle q. Zero when they are clear of each other.
export function deep(x, z, yaw, L, W, q) {
  const dx = q.x - x, dz = q.z - z, l = len(q), w = wide(q); if (dx * dx + dz * dz > (L + l + W + w) ** 2 / 4) return 0;
  const s = Math.sin(yaw), c = Math.cos(yaw), S = Math.sin(q.yaw || 0), C = Math.cos(q.yaw || 0), k = Math.abs(s * S + c * C), n = Math.abs(s * C - c * S);
  return Math.max(0, Math.min(L / 2 + k * l / 2 + n * w / 2 - Math.abs(dx * s + dz * c), W / 2 + n * l / 2 + k * w / 2 - Math.abs(dx * c - dz * s), l / 2 + k * L / 2 + n * W / 2 - Math.abs(dx * S + dz * C), w / 2 + n * L / 2 + k * W / 2 - Math.abs(dx * C - dz * S)));
}
const still = q => Math.abs(q.v || 0) < .6;
// A line down the street, off meters right of the middle, that clears everything standing in it. a: start of this piece of street,
// (dx, dz): its direction, s: how far along. Gives null when the usual line is clear, otherwise { side, near } with side null when nothing fits.
export function around(c, L, ax, az, dx, dz, s, left, half, base, town) {
  const W = wide(c), B = []; let near = 60; for (const q of L) { if (!still(q)) continue; const rx = q.x - ax, rz = q.z - az, f = rx * dx + rz * dz - s, o = rz * dx - rx * dz, k = Math.abs(Math.sin(q.yaw || 0) * dx + Math.cos(q.yaw || 0) * dz), n = Math.sqrt(Math.max(0, 1 - k * k)), hf = k * len(q) / 2 + n * wide(q) / 2, ho = n * len(q) / 2 + k * wide(q) / 2; if (f + hf < -c.L / 2 - 1 || f - hf > Math.min(45, left + 10) || Math.abs(o) - ho > half + 3) continue; B.push({ f, hf, a: o - ho, b: o + ho }); }
  if (!B.length) return null; const hits = (o, m) => B.filter(q => o + W / 2 + m > q.a && o - W / 2 - m < q.b), H = hits(base, .3); if (!H.length) return null; for (const q of H) near = Math.min(near, q.f - q.hf - c.L / 2);
  const grass = o => { if (Math.abs(o) < half - .9 || !town) return true; for (const q of B) for (let f = q.f - q.hf - 5; f <= q.f + q.hf + 5; f += 1.5) { const p = { x: ax + dx * (s + f) - dz * o, z: az + dz * (s + f) + dx * o }, x = p.x, z = p.z; town.pushOut(p, W / 2 + .1); if (Math.hypot(p.x - x, p.z - z) > .01) return false; } return true; };
  let best = null, bs = 1e9; for (const m of [.5, .32]) { for (let o = -half - .5; o <= half + 1.3; o += .2) { const v = Math.abs(o - base) + (o < .6 ? 1.5 : 0) + Math.max(0, Math.abs(o) - half + .9) * 3; if (v < bs && !hits(o, m).length && grass(o)) { bs = v; best = o; } } if (best !== null) break; }
  return { side: best, near };
}
// Drive the next few meters in the head, the same way the car really steers, and say how far it gets before it would touch something.
export function reach(c, L, side, far) {
  let { x, z, yaw, off, a, b } = c; const W = wide(c), v = Math.max(2.5, c.v), ds = .8; for (let d = 0; d < far; d += ds) {
    let l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l, s = (x - a.x) * dx + (z - a.z) * dz; if (s > l - 3.5) { if (b.e.length !== 2) return 60; const n = b.e.find(q => q.to !== a); if (!n) return 60; a = b; b = n.to; l = n.l; dx = (b.x - a.x) / l; dz = (b.z - a.z) / l; s = (x - a.x) * dx + (z - a.z) * dz; }
    off = damp(off, side, 1.7, ds / v); const t = Math.min(l, Math.max(0, s) + 5 + v * .35), e = wrapAngle(Math.atan2(a.x + dx * t - dz * off - x, a.z + dz * t + dx * off - z) - yaw); yaw += clamp(e * 2.6 / v, -.34, .34) * ds; x += Math.sin(yaw) * ds; z += Math.cos(yaw) * ds;
    for (const q of L) if (still(q) && deep(x, z, yaw, c.L + .2, W + .2, q) > deep(c.x, c.z, c.yaw, c.L + .2, W + .2, q) + .01) return d; } return 60;
}
// Is a move into the metal of something? Backing out of an overlap is always allowed, so nobody is ever trapped.
export function blocked(c, L, x, z, yaw) { const W = wide(c); for (const q of L) { const d = deep(x, z, yaw, c.L, W, q); if (d > .01 && d > deep(c.x, c.z, c.yaw, c.L, W, q) + 1e-4) return q; } return null; }
// Everything on wheels that traffic has to respect.
export function solids(G) { return [...new Set([G.eng, ...G.others, G.tanker?.e, G.medic?.e, G.medEng, ...(G.aid?.units || []).map(u => u.e), G.pd?.dep, G.pd?.van, ...(G.parked || []), ...(G.inc?.cars || [])])].filter(q => q && (!q.o || q.o.visible)); }
// The same vehicles as things you can run into. They hold their ground.
export function crews(G, near) { return [...new Set([G.tanker?.e, G.medic?.e, ...(G.aid?.units || []).map(u => u.e), G.pd?.dep, G.pd?.van])].filter(q => q && q !== G.eng && q.o.visible && !G.others.includes(q) && near(q)).map(q => ({ x: q.x, z: q.z, yaw: q.yaw, v: q.v, L: q.L, o: q.o, fixed: true })); }

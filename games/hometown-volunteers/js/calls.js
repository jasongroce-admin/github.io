// The running call, plus the list of calls for the service you picked. Every call is a short list of steps; each step says
// what to do, which key does it, where it is, and when it counts as done. Each service keeps its own calls in its own file
// (pack-fire.js, pack-police.js, pack-ems.js) and only that file is downloaded.

import { Brief } from './brief.js';
import { maybe } from './smoke.js';

export const LEVELS = [], RANDOM = {}, BUILD = {};
export async function loadService(role) {
  const p = await import(`./pack-${role}.js`); LEVELS.push(...p.levels); RANDOM[role] = p.random; Object.assign(BUILD, p.build); return p;
}

// ---------- the running call ----------
export class Call {
  constructor(G, id) { this.G = G; this.id = id; this.def = LEVELS.find(l => l.id === id); Object.assign(this, BUILD[id](G)); this.brief = new Brief(id, this.def?.role || G.role); this.i = -1; this.next(); }
  get s() { return this.S[this.i]; }
  next() { const G = this.G; this.s?.out?.(G); this.i++; this.c = {}; this.at = G.time; G.doing = null; const s = this.s; if (!s) { this.over = true; return; } if (s.dest) { G.dest = s.dest; G.routeT = -1; } else if (G.state !== 'drive' || s.free) { G.dest = null; G.route = null; } s.enter?.(G, this.c); if (s.say) G.radio(...s.say); }
  update(dt) { const s = this.s; if (!s || this.over || this.G.aside) return; s.on?.(this.G, this.c); if (this.G.state === 'drive') { if (this.i < 2) this.brief.tick(this.G, s.dest, dt); } else if (this.i) this.brief.land(this.G); this.hazard(dt); if (s.tick(this.G, dt, this.c)) { this.G.sound.tone(880, .08, 0, .07); this.G.sound.tone(1175, .14, .08, .07); this.G.ping = this.G.time; this.next(); } }
  // Some scenes have fuel or oxygen, and somebody who picks that moment to light up. risk: { what, at(), on() }
  hazard(dt) { const G = this.G, r = this.risk; if (G.flame) return G.flame.tick(dt); if (!r || G.state !== 'foot' || G.room || r.off) return; const a = r.on(); if (!a) return; r.t = (r.t || 0) + dt; if (r.t < 14 || G.pd.talk) return; r.off = 1; for (let i = 0; i < 16; i++) { const q = G.rnd() * 6.28, x = a.x + Math.cos(q) * 10, z = a.z + Math.sin(q) * 10; if (G.town.clear(x, z, .6) && G.town.clear(a.x + Math.cos(q) * 5, a.z + Math.sin(q) * 5, .5)) return maybe(G, r.what, a, { x, z }, +(new URLSearchParams(location.search).get('smoke') ?? .55)); } }
  text() { const s = this.s; if (!s) return ['', '']; if (this.G.aside && !s.roam) return ['Talk with whoever you like', 'Your call waits. Get back in when you are ready']; { const t = this.G.ring.text(); if (t) return t; } if (s.live) return s.live(this.G); const f = q => typeof q === 'function' ? q(this.G) : q || ''; return [f(s.goal), f(s.tip)]; }
  marks() { const s = this.s, G = this.G; if (G.aside) { const p = G.role === 'fire' ? G.eng.local(1.9, 0, 2) : G.eng.local(1.6, 0, .4); return [{ x: p.x, z: p.z, y: 2.4, t: 'Get in', c: '#ffd21f' }]; } const L = s?.marks ? s.marks(G) : []; const a = typeof s?.at === 'function' ? s.at(G) : s?.at; if (a) L.push(a); if (G.flame) L.push(...G.flame.marks()); if (G.state === 'drive' && G.dest) L.push({ x: G.dest.x, z: G.dest.z, y: 4, t: G.dest.name?.replace(/^the /, ''), c: G.dest.c || '#ffd21f' }); return L; }
  prog() { return this.s?.prog?.(this.G, this.c); }
}

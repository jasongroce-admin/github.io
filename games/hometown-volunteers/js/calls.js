// The running call, plus the list of calls for the service you picked. Every call is a short list of steps; each step says
// what to do, which key does it, where it is, and when it counts as done. Each service keeps its own calls in its own file
// (pack-fire.js, pack-police.js, pack-ems.js) and only that file is downloaded.

export const LEVELS = [], RANDOM = {}, BUILD = {};
export async function loadService(role) {
  const p = await import(`./pack-${role}.js`); LEVELS.push(...p.levels); RANDOM[role] = p.random; Object.assign(BUILD, p.build); return p;
}

// ---------- the running call ----------
export class Call {
  constructor(G, id) { this.G = G; this.id = id; this.def = LEVELS.find(l => l.id === id); Object.assign(this, BUILD[id](G)); this.i = -1; this.next(); }
  get s() { return this.S[this.i]; }
  next() { const G = this.G; this.s?.out?.(G); this.i++; this.c = {}; this.at = G.time; G.doing = null; const s = this.s; if (!s) { this.over = true; return; } if (s.dest) { G.dest = s.dest; G.routeT = -1; } else if (G.state !== 'drive' || s.free) { G.dest = null; G.route = null; } s.enter?.(G, this.c); if (s.say) G.radio(...s.say); }
  update(dt) { const s = this.s; if (!s || this.over || this.G.aside) return; s.on?.(this.G, this.c); if (s.tick(this.G, dt, this.c)) { this.G.sound.tone(880, .08, 0, .07); this.G.sound.tone(1175, .14, .08, .07); this.G.ping = this.G.time; this.next(); } }
  text() { const s = this.s; if (!s) return ['', '']; if (this.G.aside) return ['Talk with whoever you like', 'Your call waits. Get back in when you are ready']; if (s.live) return s.live(this.G); const f = q => typeof q === 'function' ? q(this.G) : q || ''; return [f(s.goal), f(s.tip)]; }
  marks() { const s = this.s, G = this.G; if (G.aside) { const p = G.role === 'fire' ? G.eng.local(1.9, 0, 2) : G.eng.local(1.6, 0, .4); return [{ x: p.x, z: p.z, y: 2.4, t: 'Get in', c: '#ffd21f' }]; } const L = s?.marks ? s.marks(G) : []; const a = typeof s?.at === 'function' ? s.at(G) : s?.at; if (a) L.push(a); if (G.state === 'drive' && G.dest) L.push({ x: G.dest.x, z: G.dest.z, y: 4, t: G.dest.name?.replace(/^the /, ''), c: G.dest.c || '#ffd21f' }); return L; }
  prog() { return this.s?.prog?.(this.G, this.c); }
}

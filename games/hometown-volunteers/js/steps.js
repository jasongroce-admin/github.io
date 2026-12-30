// The building blocks every call is made of: one thing to do, which key does it, where it is, when it counts as done.
import { again, waited } from './habits.js';
const T = () => document.documentElement.classList.contains('touch');
export const dist = (a, x, z) => Math.hypot(a.x - x, a.z - z), k = (pc, touch) => () => T() ? touch : pc;
// ---------- step helpers ----------
export const wait = (s, o) => ({ ...o, enter(G, c) { c.w = 0; o.enter?.(G, c); }, tick(G, dt, c) { c.w += dt; return c.w > s; } });
export const to = (x, z, name, r, o = {}) => ({ dest: { x, z, name, r, ...o.dest }, goal: o.goal || `Drive to ${name}`, tip: o.tip, enter: o.enter, tick: (G, dt, c) => dist(G.eng, x, z) < r && (!o.stop || Math.abs(G.eng.v) < .6) && (!o.also || o.also(G, c)), say: o.say, on: o.on });
// You are there when you reach the marked spot on the street or the building itself, from whatever side you came.
export const nearby = (G, D) => { const B = G.inc?.B?.c, d = dist(G.eng, D.x, D.z); return B && Math.hypot(B[0] - D.x, B[1] - D.z) < 60 ? Math.min(d, dist(G.eng, B[0], B[1])) : d; };
export const pick = (id, name, tip) => ({ goal: `Pick the ${name}`, tip: tip || k(`Hold [Right mouse] or [Tab], point at the ${name}, let go`, 'Tap Tool, then tap the ' + name), tick: G => G.tool === id, ...(id ? {} : { live: G => G.line.laid ? ['Go back and get your hose', 'It is on the ground where you put it down. Walk over the yellow ring and it is in your hands'] : [`Pick the ${name}`, tip || k(`Hold [Right mouse] or [Tab], point at the ${name}, let go`, 'Tap Tool, then tap the ' + name)()], at: G => G.line.laid ? { ...G.line.marks()[0], ring: 0 } : null }) });
export const out = (o = {}) => ({ goal: k('Press [E] to get out', 'Tap Get out'), tip: 'The pump operator stays with the engine', tick: G => G.state === 'foot', ...o });


// ---------- working on a patient ----------
export const near = (P, r = 2.4) => G => dist(G.me, P.x, P.z) < r;
// Hold the use button while next to the patient. tool: which tool index does it.
// The right answer should not always sit in the same place. Tests ask for the written order.
const STILL = new URLSearchParams(location.search).has('still');
export const mixed = L => STILL ? L : L.map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
export const treat = (P, tool, act, sec, o) => ({ ...o, use: { tool, act, sec }, at: G => dist(G.me, P.x, P.z) > 3 ? { x: P.x, z: P.z, y: 1.9, t: 'Patient', c: '#ffffff' } : null, enter(G, c) { c.h = 0; o.enter?.(G, c); }, prog: (G, c) => c.h / sec, tick(G, dt, c) { const on = G.tool === tool && G.input.spray && dist(G.me, P.x, P.z) < 2.7; G.doing = on ? act : null; if (on) c.h += dt; else c.h = Math.max(0, c.h - dt * .5); if (c.h < sec) return false; if (tool === 5) G.care?.learn(act === 'foot' ? 'test2' : act === 'wrist' || act === 'thigh' ? 'test' : ''); o.found?.(P, G); G.sound.tone(990, .09); G.sound.tone(1320, .12, .09); return true; } });
export const reach = P => ({ goal: 'Go to the patient', tip: 'Look around for danger first. You are no help if you get hurt', at: () => ({ x: P.x, z: P.z, y: 1.9, t: 'Patient', c: '#ffffff' }), tick: near(P) });
export const H = (pc, touch) => k(`Hold [Left mouse] ${pc}`, `Hold Use ${touch || pc}`);
export const choose = (id, name) => ({ ...pick(id, name), use: null });
export function cpr(P, n, o = {}) { return { goal: k('Keep the beat: click each time the ring closes', 'Keep the beat: tap Use each time the ring closes'), tip: 'Thirty pushes, about two every second. Push hard, then let the chest come all the way up', cpr: true, use: { tool: 5, act: 'cpr' }, ...o, enter(G, c) { P.n = 0; P.beats = []; c.first = true; G.stats.cpr ??= G.time; }, prog: () => P.n / n, tick(G, dt, c) { const on = G.tool === 5 && dist(G.me, P.x, P.z) < 2.7; G.doing = on ? 'cpr' : null; const p = G.time * 110 / 60; if (Math.floor(p) !== c.p) { c.p = Math.floor(p); G.sound.tone(720, .045, 0, .07); } if (on && G.input.sprayHit) { const r = P.beat(G.time); G.sound.boom(.05); G.rateNote = !r ? 'Keep going' : r < 95 ? 'A little faster' : r > 125 ? 'A little slower' : 'Good rhythm'; } return P.n >= n; } }; }
export function breaths(P) { return { goal: k('Hold [Left mouse] for two breaths', 'Hold Use for two breaths'), tip: 'Tilt the head, one second each, watch the chest rise. Then right back to pushing', use: { tool: 5, act: 'breath' }, enter: (G, c) => { c.h = 0; }, prog: (G, c) => c.h / 2.2, tick: (G, dt, c) => { const on = G.input.spray && G.tool === 5 && dist(G.me, P.x, P.z) < 2.7; G.doing = on ? 'breath' : null; if (on) { c.h += dt; P.push = Math.max(P.push || 0, -.5 * Math.max(0, Math.sin(c.h / 1.1 * Math.PI))); } return c.h > 2.2; } }; }
export function handover(P, drill) { return drill ? [wait(2, { goal: 'Good work' })] : [{ goal: 'Stay with them until the medics get here', tip: 'Keep an eye on the numbers', acts: G => again(P, G.call.c)(G), out: G => waited(G, G.call.c), enter: G => { G.medicSoon(); }, at: G => G.medic ? { x: G.medic.e.x, z: G.medic.e.z, y: 3.2, t: 'Medics' } : null, tick: G => G.medic?.done }, wait(4, { goal: 'Tell the medics what you found', enter: G => G.radio('Medic', 'Thanks, Kennard. Good report. We have them from here.') })]; }

// An ordinary house in town with a clear walk up to the front door. Nobody real lives in any of the stories.
// EMS home calls never go to West Plum Street: not a house on it, and not one facing it.
const offLimits = (T, b, x, z) => [[x, z], b.c].some(p => /^W Plum/.test(T.roadAt(...p, 80, true)?.r.name || ''));
export function pickHome(G, want) {
  const T = G.town, clear = (x, z) => T.clear(x, z, .35) && !T.trees.some(t => Math.hypot(t.x - x, t.z - z) < 1.2);
  const L = T.buildings.filter(b => { if (!b.house || want && !want(b) || b.scene || !b.front || !T.inArea(b.c) || b.r >= 12 || Math.hypot(b.c[0] - 40, b.c[1]) < 110 || Math.hypot(b.c[0] + 131, b.c[1] - 250) < 60) return false; const d = b.door || b.front.m, n = b.front.n; return clear(d[0] + n[0] * 3, d[1] + n[2] * 3) && clear(d[0] + n[0] * 7, d[1] + n[2] * 7) && !(G.role === 'ems' && offLimits(T, b, d[0] + n[0] * 8, d[1] + n[2] * 8)); });
  if (want && !L.length) return pickHome(G);
  const B = L[Math.floor(G.rnd() * L.length)], n = B.front.n, u = B.front.u, d = B.door || B.front.m, at = (f, s) => [d[0] + n[0] * f + u[0] * s, d[1] + n[2] * f + u[2] * s], rd = T.roadAt(...at(8, 0), 80, true);
  return { B, at, clear, yaw: Math.atan2(n[0], n[2]), door: at(1.2, 0), road: { x: rd.px, z: rd.pz, name: street(rd.r.name), r: 34, stop: true, road: rd } };
}
export const street = n => (n || 'a side street').replace(/^S /, 'South ').replace(/^N /, 'North ').replace(/^W /, 'West ').replace(/^E /, 'East ').replace(/^(North|South|East|West) (County Road \d+) S$/, '$2 South').replace(/ St$/, ' Street').replace(/ Dr$/, ' Drive').replace(/ Ct$/, ' Court').replace(/ Rd$/, ' Road');

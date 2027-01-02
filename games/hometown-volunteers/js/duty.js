// An ordinary shift. Nothing to win until the pager goes off, then you go from wherever you are.
import { Quiet } from './incident.js';
import { LEVELS, RANDOM } from './calls.js';
import { k } from './steps.js';

// The call that comes in fits the weather that is already out there.
export function duty(G, first) {
  const E = G.role === 'ems', ride = E ? 'truck' : 'engine', wait0 = 150 + G.rnd() * 120, L = RANDOM[E ? 'ems' : 'fire'].filter(q => { const w = LEVELS.find(l => l.id === q)?.wx; return q !== G.lastCall && (!w || w === G.wx.now); }), id = L[Math.floor(G.rnd() * L.length)], fire = !E; if (!G.roamKeep) { E ? G.eng.place(58.6, -3.6, 0) : G.eng.place(49, -3.7, 0); } G.eng.lights = G.eng.siren = false; G.setIncident(new Quiet(G, 50, -10)); G.stats.met = G.stats.alarms = G.stats.helped = 0;
  return { mode: G.roamKeep ? 'drive' : 'foot', roam: true, S: [
    ...(E && G.roamKeep ? [first(G)] : []),
    { live: G => { const m = G.life.met.size, a = G.stats.alarms; return [G.state === 'drive' ? 'You are on duty. Drive around town' : 'You are on duty. Look around and meet people', m || a ? `Neighbors met: ${m}${G.stats.helped ? `, helped: ${G.stats.helped}` : ''}${a ? `. Smoke alarms tested: ${a}` : ''}` : G.state === 'drive' ? k('Stop and press [E] to get out', 'Stop and tap Get out')() : k(`Walk up to someone and press [E], or take the ${ride} out`, `Walk up to someone and tap Talk, or take the ${ride} out`)()]; }, tick: (G, dt, c) => { if (!G.fun.busy) c.w = (c.w || 0) + dt; return c.w > wait0; } },
    { pager: 1, live: G => G.locker.sporty() ? ['You have a call. Change into uniform first', G.state === 'drive' ? `Get out, then go to the back of your ${ride}` : G.room ? 'It hangs at the coat racks in the garage, and at the back of your ' + ride : k(`Press [E] at the back of your ${ride}`, `Tap the button at the back of your ${ride}`)()] : [`You have a call. Get to the ${ride}`, k('Press [E] at the driver door', 'Tap the button at the driver door')()], enter: G => { G.sound.page(); G.radio('Dispatch', fire ? 'Kennard Fire, stand by for a fire call.' : 'Kennard EMS, stand by for a medical call.'); }, at: G => { const e = G.ring.own(); if (G.locker.sporty()) { const b = e.local(0, 0, -e.L / 2 - .3); return { x: b.x, z: b.z, y: 2.4, t: 'Uniform', c: '#ffd21f' }; } const p = E ? e.local(1.5, 0, .4) : e.local(1.9, 0, 2); return { x: p.x, z: p.z, y: 2.4, t: E ? 'Truck' : 'Engine', c: '#ffd21f' }; }, tick: G => { if (G.state !== 'drive' || G.ring.cur || G.locker.sporty()) return false; G.nextCall = id; return false; } }] };
}

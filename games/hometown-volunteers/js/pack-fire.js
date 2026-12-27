// Fire department: training, fire calls and free roam.
import * as THREE from 'three';
import { clamp } from './util.js';
import { Incident, Quiet } from './incident.js';
import { Kit } from './models.js';
import { course } from './course.js';
import { STREET_LEVELS, tour, find } from './streets.js';
import { atDrill, cone } from './drill.js';
import { duty } from './duty.js';
import { YARD_LEVELS, jaws, maze } from './yardwork.js';
import { WINTER_LEVELS, coalarm, kero, chimney } from './winter.js';
import { WRECK_LEVELS, pinned } from './crash.js';
import { GRASS_LEVEL, grass } from './grass.js';
import { HOME_LEVELS, homeFires } from './homes.js';
import { dist, k, wait, to, pick, out, treat, reach, H, choose, cpr, breaths, handover } from './steps.js';

export const levels = [
  { id: 'drive', role: 'fire', kind: 'Training 1', name: 'Know your streets', does: 'Drive the engine around Kennard. Steering, siren, map and parking.' },
  { id: 'course', role: 'fire', kind: 'Training 2', name: 'Cone course', does: 'Hard stops, tight turns and backing up, in a truck full of water.' },
  { id: 'hose', role: 'fire', kind: 'Training 3', name: 'Water on the fire', does: 'Tool wheel, hose line, stream patterns, pressure, first fire.' },
  { id: 'tools', role: 'fire', kind: 'Training 4', name: 'Find it and open it up', does: 'Thermal camera, pike pole, halligan bar and radio.' },
  ...YARD_LEVELS,
  ...STREET_LEVELS('fire'),
  { id: 'duty', role: 'fire', kind: 'Free roam', name: 'On duty in Kennard', does: 'Walk or drive the town and meet people. Fire calls come when they come.' },
  { id: 'shed', role: 'fire', kind: 'Fire call', name: 'Shed fire on South Vine', does: 'Keep it out of the house.' },
  { id: 'house', role: 'fire', kind: 'Fire call', name: 'House fire on South Vine', does: 'One person is not out yet.' },
  ...HOME_LEVELS,
  WRECK_LEVELS.fire,
  GRASS_LEVEL,
  { id: 'barn', role: 'fire', kind: 'Fire call', name: 'Barn fire south of town', does: 'Too big for one crew. Call in mutual aid.' },
  ...WINTER_LEVELS,
];
export const random = ['shed', 'house', ...HOME_LEVELS.map(l => l.id), 'pinned', 'grass', 'barn', 'coalarm', 'kero', 'chimney'];

// ---------- drills ----------
function drum(G, x, z, need, fog) { const q = new Kit(); q.cyl(fog ? 'yellow' : 'red', .29, .29, .88, 0, .46, 0, 0, 0, 28); for (const y of [.04, .32, .6, .89]) q.cyl('alu', .302, .302, .03, 0, y, 0, 0, 0, 28); const o = q.build(); o.position.set(x, 0, z); G.prop(o); const t = { x, y: .5, z, r: .62, need, got: 0, fog, o }; G.targets.push(t); return t; }
const drumStep = (i, o) => ({ ...o, at: G => ({ x: G.targets[i].x, z: G.targets[i].z, y: 1.5, t: 'Drum' }), prog: G => G.targets[i].got / G.targets[i].need, tick: (G, dt, c) => G.targets[i].got >= G.targets[i].need && (!o.also || o.also(G, dt, c)) });

export const build = { ...homeFires, pinned, grass, coalarm, kero, chimney, jaws, maze, course, ftour: tour, ffind: find,
  drive(G) {
    const S = [
      { goal: k('Hold [W] to pull out', 'Hold Gas to pull out'), tip: k('[A] and [D] steer. Let go of [W] to slow down', 'The left thumb stick steers'), tick: G => G.eng.v > 3 || dist(G.eng, 49, -3.7) > 6, dest: { x: 20, z: 3, name: 'Broad Street', r: 9 } },
      to(18, 1.6, 'the corner of Main', 13, { goal: 'Turn right on Broad Street', tip: k('Press [S] to brake before a corner', 'Hold Brake before a corner'), say: ['Fire Chief', 'That is the town hall and our station on your right. The only hydrant in town is around the corner, on the Main Street side.'] }),
      to(-66, 0, 'West Broad', 13, { goal: 'Follow the yellow line on the map', tip: k('The map is at the bottom left. Press [M] for the whole town', 'The map is at the top left. The yellow line is your route'), say: ['Fire Chief', 'Straight across Main Street. Look both ways first.'] }),
      { goal: k('Press [L] to turn on the siren', 'Tap Siren'), tip: 'Cars pull over for lights and siren', tick: G => G.eng.siren, dest: { x: -119, z: 3, name: 'Vine Street', r: 12 } },
      to(-128, 60, 'South Vine', 14, { goal: 'Turn left on South Vine', tip: 'Slow in, then gas on the way out', say: ['Fire Chief', 'Church on the corner. Vine runs all the way down the west side.'] }),
      { goal: k('Press [V] to look from the cab', 'Tap View to look from the cab'), tip: k('Move the mouse to look around while you drive', 'Drag the right side to look around'), tick: G => G.viewed, enter: G => { G.viewed = false; }, dest: { x: -128.4, z: 180, name: 'State Road 234', r: 14 } },
      to(-128.5, 183, 'State Road 234', 15, { goal: 'Go south to State Road 234', say: ['Fire Chief', 'The park and the old rail trail are just past this corner.'] }),
      to(-12, 159, 'South Main', 15, { goal: 'Turn left on State Road 234', tip: 'Keep right of the yellow lines' }),
      to(-1, 60, 'Main Street', 14, { goal: 'Turn left on Main Street', say: ['Fire Chief', "That is the old candy shop at the bend. Bring us home up Main."] }),
      to(3, 8, 'Broad Street', 13, { goal: 'Keep going north to Broad' }),
      { ...to(2.6, -23, 'the hydrant', 11, { stop: true, goal: 'Go through Broad and stop at the hydrant', tip: k('Hold [Space] for a hard stop', 'Hold Brake to stop') }) },
      { goal: 'Stay put while the tank fills', tip: 'Any time you are low, stop here to refill', enter: G => { G.eng.tank = Math.min(G.eng.tank, 780); }, prog: G => (G.eng.tank - 780) / 220, tick: G => G.eng.tank > 998, dest: { x: 2.6, z: -23, r: 11, name: 'the hydrant' } },
      to(49, -1, 'the station', 9, { stop: true, goal: 'Back up past Broad, then park at the bays', tip: k('Hold [S] once you are stopped to back up. Go slow and look behind you', 'Hold Brake once you are stopped to back up') }), out()];
    G.setIncident(new Quiet(G, 50, -10)); G.eng.place(49, -3.7, 0); G.eng.lights = true; return { mode: 'drive', S, title: 'You know your way around', rows: G => [['Bumps', String(G.stats.crashes)]] };
  },
  hose(G) {
    const [x, z] = atDrill(G); G.tool = 3; drum(G, x + 2.6, z + 5.6, 24); drum(G, x - 3.4, z + 7, 14, true); drum(G, x + 11.4, z + 5.6, 60); cone(G, x + 1, z + 11.5);
    return { S: [
      { goal: k('Move the mouse to look around', 'Drag the right side to look around'), tip: k('Click once if the mouse is not captured', ''), enter: (G, c) => { c.y = G.yaw; c.sum = 0; }, prog: (G, c) => c.sum / 2, tick: (G, dt, c) => { c.sum += Math.abs(G.yaw - c.y); c.y = G.yaw; return c.sum > 2; } },
      { goal: 'Walk to the cone', tip: k('[W] [A] [S] [D] walk, [Shift] runs', 'Left thumb walks. Push far to run'), at: () => ({ x: x + 1, z: z + 11.5, y: 1.2, t: 'Cone' }), tick: G => dist(G.me, x + 1, z + 11.5) < 1.8 },
      pick(0, 'Hose line'),
      drumStep(0, { goal: k('Hold [Left mouse] on the red drum', 'Hold Spray and aim at the red drum'), tip: 'Water drops over distance, so aim a little high from far away' }),
      { goal: k('Press [Q] until it says Wide fog', 'Tap Pattern until it says Wide fog'), tip: 'Fog soaks up heat and shields you. A straight stream reaches farther', tick: G => G.pattern === 2 },
      drumStep(1, { goal: 'Hit the yellow drum with fog', tip: 'Fog falls short, so walk in close' }),
      { goal: k('Press [R] for high pressure', 'Tap Pressure until it says 185 gpm'), tip: 'More water, more push back', tick: G => G.pressure === 2 },
      drumStep(2, { goal: k('Hold [Space] to brace, then hit the far drum', 'Hold Brace, then hit the far drum'), tip: k('Go back to a straight stream with [Q] for reach', 'Tap Pattern for a straight stream'), also: G => true }),
      { goal: 'Put out the practice fire', tip: 'Hit what is burning, keep moving, and stay back if the edges glow red', enter: G => { G.inc.light(); G.inc.warm(58); G.sound.page(); }, at: G => ({ x, z, y: 3.8, t: 'Fire', c: '#ff5a30' }), prog: (G, c) => { c.max = Math.max(c.max || 1, G.inc.burning); return 1 - G.inc.burning / c.max; }, tick: (G, dt, c) => { c.q = G.inc.burning ? 0 : (c.q || 0) + dt; return c.q > 2.5; }, say: ['Fire Chief', 'Shed is lit. This one is yours.'] }],
      title: 'You can run a line', rows: G => [['Water used', Math.round(G.stats.water) + ' gal']] };
  },
  tools(G) {
    const [x, z, B] = atDrill(G); G.tool = 0; const cells = B.obj.cells.filter(c => c.role === 'wall' && c.p[1] > .7 && c.p[1] < 1.9), nearTo = (px, pz) => cells.filter(c => c.n[2] > .8).sort((a, b) => Math.hypot(a.p[0] - px, a.p[2] - pz) - Math.hypot(b.p[0] - px, b.p[2] - pz))[0], hot = nearTo(x + 2.7, z + 2.8), door = B.obj.cells.find(c => c.role === 'door'); const aim = (G, c) => { const d = new THREE.Vector3(0, 0, -1).applyQuaternion(G.cam.quaternion), v = new THREE.Vector3(...c.p).sub(G.cam.position); return v.length() < 11 && d.dot(v.normalize()) > .985; }, keep = () => { hot.core = Math.max(hot.core, 330); hot.on = false; for (const b of hot.side.concat(hot.up, hot.down)) b.core = Math.max(b.core, 130); }; const at = c => () => ({ x: c.p[0] + c.n[0] * .3, z: c.p[2] + c.n[2] * .3, y: c.p[1] + .5, t: c === door ? 'Door' : 'Hot spot' });
    return { S: [
      pick(2, 'Thermal camera'),
      { goal: 'Find the hot wall', tip: 'Walk toward the shed and look through the screen. Bright means hot', prog: (G, c) => (c.h || 0) / 1.2, tick: (G, dt, c) => { keep(); c.h = aim(G, hot) ? (c.h || 0) + dt : 0; return c.h > 1.2; } },
      { ...pick(1, 'Pike pole'), tip: k('Hold [Right mouse], or press [2]', 'Tap Tool, then Pike pole'), on: keep },
      { goal: k('Click on the hot wall to pull it open', 'Tap Use on the hot wall'), tip: 'Fire hides in walls. Open it before it finds a way out', at: at(hot), tick: () => { keep(); return hot.pulled; } },
      { ...pick(0, 'Hose line'), tip: 'Heat inside. Get water on it', on: keep },
      { goal: 'Spray the opening', tip: 'Cool it until the camera would show it dark', at: at(hot), prog: () => clamp((330 - hot.core) / 210), tick: () => hot.core < 120, enter: () => { hot.core = 330; } },
      { ...pick(3, 'Halligan bar') },
      { goal: k('Click on the door to force it', 'Tap Use on the door'), tip: 'It also breaks windows', at: at(door), tick: () => door.pulled },
      { ...pick(4, 'Radio') },
      { goal: k('Click to talk to Command', 'Tap Use to talk to Command'), tip: 'Use it when you are stuck, or to have the utility cut the power', enter: G => { G.talked = 0; }, tick: G => G.talked }, wait(3.5, { goal: 'Listen for the reply' })],
      title: 'You know the tools', rows: () => [] };
  },
  shed: G => fire(G, 'shed'), house: G => fire(G, 'house'), barn: G => barn(G), duty: G => duty(G)
};

// ---------- fire calls ----------
function fire(G, from) {
  const set = G.town.buildings.filter(b => b.scene === 'south_vine' || b.scene && b.scene !== 'drill' && !b.scene.startsWith('farm')), B = set.find(b => b.house), shed = set.find(b => b.use === 'shed'), a = G.rnd() * 6.28, w = 1.2 + G.rnd() * 3.2; B.road = G.town.roadAt(-131, 249.6, 12, true); G.setIncident(new Incident(G, B, { seed: Math.floor(G.rnd() * 1e9), from: from === 'shed' ? shed : B, wind: [Math.cos(a) * w, Math.sin(a) * w] })); G.inc.warm(300); const D = { x: B.road.px, z: B.road.pz, name: 'South Vine', r: 60, stop: true };
  const intro = from === 'house' ? 'Heavy smoke from the back of the house. The resident made it to the front step and can not go any farther. Get them first.' : 'Shed is burning hard. Get between it and the house and keep that wall wet.';
  return { mode: 'drive', park: [D.x + 1.4, D.z + 1, Math.PI], fire: true, S: [
    { dest: D, goal: 'Drive to the fire on South Vine', tip: k('Follow the yellow line. [L] turns the siren on and off', 'Follow the yellow line on the map'), tick: G => dist(G.eng, D.x, D.z) < 34 || G.state === 'foot', enter: G => G.radio('Dispatch', `Kennard Fire, ${from === 'house' ? 'house fire on South Vine. Smoke showing, one person is not out yet' : 'shed fire on South Vine. It is close to the house'}. Engine 17-1, respond.`) },
    { dest: D, goal: k('Stop, then press [E] to get out', 'Stop, then tap Get out'), tip: 'Leave room between the engine and the fire. The hose is 200 feet long', tick: G => G.state === 'foot', out: () => G.radio('Command', intro) },
    { live: fireGoal, marks: fireMarks, tick: (G, dt, c) => { const i = G.inc, clear = i.burning === 0 && i.sim.hot <= 1 && !['down', 'carried'].includes(i.victim.state); c.q = clear ? (c.q || 0) + dt : 0; return c.q > 5 || i.burning === 0 && i.lost > i.total * .85; } }], report: fireReport };
}
// A big timber barn, a machine shed next to it and a farm propane tank. One crew can't win this one alone.
function barn(G) {
  const B = G.town.buildings.find(b => b.scene === 'farm'); B.road = G.town.roadAt(-12, 482, 60, true); G.setIncident(new Incident(G, B, { seed: Math.floor(G.rnd() * 1e9), farm: true, people: false, power: false, start: 4, wind: [(G.rnd() - .5) * 1.6, -2.6 - G.rnd() * 1.4] })); G.inc.warm(200); const D = { x: B.road.px, z: B.road.pz, name: 'the farm', r: 60, stop: true };
  return { mode: 'drive', fire: true, S: [
    { dest: D, goal: 'Drive to the barn fire on South Main', tip: k('Follow the yellow line. [L] turns the siren on and off', 'Follow the yellow line on the map'), tick: G => dist(G.eng, D.x, D.z) < 26 || G.state === 'foot', enter: G => G.radio('Dispatch', 'Kennard Fire, barn fire south of town on Main. Flames showing. Everyone and all the animals are out. Engine 17-1, respond.') },
    { dest: D, goal: k('Stop, then press [E] to get out', 'Stop, then tap Get out'), tip: 'You can pull up the gravel drive. Leave room for other engines', tick: G => G.state === 'foot', out: () => G.radio('Command', 'That barn is going to take more water than we carry. Call for mutual aid, then keep the machine shed wet.') },
    { live: fireGoal, marks: fireMarks, tick: (G, dt, c) => { const i = G.inc; c.q = i.burning === 0 && i.sim.hot <= 1 ? (c.q || 0) + dt : 0; return c.q > 5 || i.burning === 0 && i.lost > i.total * .85; } }], report: barnReport };
}
function barnReport(G) { const s = G.stats, i = G.inc, t = Math.round(G.time - (s.scene || G.time)), S = i.objs.find(o => o.B?.scene === 'farmshed').cells.filter(c => !c.inner && c.m.fuel), pct = Math.round(S.reduce((a, c) => a + (c.fallen ? 0 : clamp(c.fuel / c.m.fuel) * (1 - c.char * .5)), 0) / S.length * 100), r = i.report(); return { title: pct > 80 ? 'Fire is out. The machine shed is still standing.' : 'Fire is out, but it took the shed too.', rows: [['Machine shed saved', Math.min(pct, S.some(c => c.char > .2) ? 99 : 100) + '%'], ['Barn saved', Math.round(r.saved * 100) + '%'], ['Propane tank', s.blast ? 'Let go' : 'Held'], ...aidRow(G), ['Your water', Math.round(s.water).toLocaleString() + ' gal'], ['Time on scene', `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`]], note: 'This farm is made up. It is not a real Kennard property.' }; }
const aidRow = G => G.aid.asked ? [['Mutual aid', `2 departments, ${(Math.round(G.aid.used / 10) * 10).toLocaleString()} gal`]] : [];
const radioTip = t => G => G.tool === 4 ? k(`[Click] ${t}`, `Tap Use ${t}`)() : k('Pick the [5] Radio, then click', 'Tap Tool, then Radio')();
export function fireGoal(G) { const i = G.inc, v = i.victim.state, p = i.power?.state, near = v === 'down' && dist(G.me, i.victim.x, i.victim.z) < 3;
  if (v === 'down') return near ? [k('Press [E] to grab them', 'Tap Grab')(), 'Hands under the arms, then walk backward to the engine'] : ['Get the resident by the front door', 'They are sitting on the front step, waving. Look for the white marker'];
  if (v === 'carried') return ['Drag them back to the engine', k('Press [E] at the engine to hand them to medics', 'Tap Set down at the engine')()]; if (p === 'live') return ['Live wire down. Call the utility', G.tool === 4 ? k('[Click] to talk', 'Tap Use to talk')() : k('Pick the [5] Radio, then click', 'Tap Tool, then Radio')()]; if (i.tank?.state === 'vent') return dist(G.me, i.tank.x, i.tank.z) < (i.tank.big ? 38 : 16) ? ['Back away from the propane tank now', 'A rising sound from the valve means it may burst. Put distance between you and it'] : ['Stay back from the propane tank', 'Let the valve do its work. Do not go near it until it is quiet'];
  if (!G.aid.asked && i.burning > (i.farm ? 20 : i.from !== i.B ? 85 : 46)) return ['Too big for one crew. Call mutual aid', radioTip('to call Shirley and Knightstown')(G)]; if (i.farm && i.burning > 3) return [G.aid.here ? 'Hold the shed and knock down the barn' : 'Keep the machine shed wet', G.aid.asked && !G.aid.here ? 'Help is on the road. Protect what has not burned yet' : G.aid.here && G.time - (G.aidHint || 0) < 25 ? radioTip('to move the other crews')(G) : 'A shed wall that steams is hot. Keep water moving over it'];
  if (i.burning > 3) return i.from !== i.B && !i.main.alarm ? ['Protect the house, then the shed', 'Wet the house wall first. It is about to catch'] : ['Knock down the fire', G.eng.tank < 250 ? 'Low water. Use short bursts until the tanker is hooked up' : G.pattern === 2 && G.aimDist > 9 ? k('Fog will not reach. Press [Q] for a straight stream', 'Fog will not reach. Tap Pattern')() : 'Aim at the flames through windows and openings']; if (i.burning) return ['Put water through the marked opening', 'The last of it is deep in that room. A straight stream breaks hot glass. Bounce it off the ceiling']; if (i.sim.hot > 0) return ['Find the last hot spots', k('Thermal camera is [3]. Open hot walls with the pike, [2]', 'Look with the thermal camera, open hot walls with the pike')()]; return ['Hold for the all clear', 'Good work'];
}
export function fireMarks(G) { const i = G.inc, L = [], v = i.victim; if (v.state === 'down') L.push({ x: v.x, z: v.z, y: 1.7, t: 'Resident', c: '#ffffff', ring: 1 }); if (v.state === 'carried') L.push({ x: G.eng.x, z: G.eng.z, y: 3.4, t: 'Engine' }); const p = i.power; if (p && (p.state === 'live' || p.state === 'called')) L.push({ x: p.x, z: p.z, y: 1, t: 'Live wire', c: '#5ab8ff' }); if (i.tank && (i.tank.state === 'warn' || i.tank.state === 'vent')) L.push({ x: i.tank.x, z: i.tank.z, y: 1.6, t: 'Propane', c: '#ff8a2e' }); L.push(...(i.fell?.leaning() || [])); if (!L.length && i.burning > 3) { const o = i.from.obj; if (dist(G.me, o.c[0], o.c[2]) > 16) L.push({ x: o.c[0], z: o.c[2], y: 5, t: 'Fire', c: '#ff5a30' }); } if (G.aid.here && G.tool === 4) for (const c of G.aid.crews) if (c.on) L.push({ x: c.a.x, z: c.a.z, y: 2.3, t: c.u.name, c: '#8fd0ff' }); { const w = i.burning > 0 && i.burning < 26 && v.state !== 'down' && v.state !== 'carried' && i.entry?.(); if (w && dist(G.me, w.p[0], w.p[2]) < 60) L.push({ x: w.p[0], z: w.p[2], y: w.p[1] + .9, t: 'Water in here', c: '#5ab8ff' }); } if (!i.burning && i.sim.hot > 1 && G.hotAt) L.push({ ...G.hotAt, t: 'Smoke', c: '#d8d8d8' }); return L; }
export function fireReport(G) { const r = G.inc.report(), s = G.stats, t = Math.round(G.time - (s.scene || G.time)), pct = Math.min(r.saved < 1 ? 99 : 100, Math.round(r.saved * 100)); return { title: pct > 70 ? 'Fire is out. House is saved.' : pct > 30 ? 'Fire is out. The house took a beating.' : 'Fire is out. The house is gone.', rows: [['House saved', pct + '%'], ['Nearby homes damaged', `${r.burned} of ${r.exposures}`], ['Resident', { none: 'Out safe', safe: 'Out safe', lost: 'At the hospital, breathing smoke', down: 'Still inside', carried: 'Rescued' }[r.victim]], ...(s.wall ? [['Collapse zone', 'You stood in it']] : []), ...(G.inc.fell?.count ? [['Sections that fell in', String(G.inc.fell.count)]] : []), ['Water used', Math.round(s.water).toLocaleString() + ' gal'], ...aidRow(G), ['Time on scene', `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`], ['Engine bumps', String(s.crashes)]] }; }

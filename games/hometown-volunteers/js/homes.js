// House fires all over town. Each call picks a home on a real Kennard street, paints it another color for the call, and
// tells a different story: where it started, who saw it, and what they know that helps you. Nobody in them is real.
import { Incident } from './incident.js';
import { asSex, Person, stranger } from './person.js';
import { fireGoal, fireMarks, waiting, fireReport } from './pack-fire.js';
import { nearby, dist, k, street } from './steps.js';

export const HOME_LEVELS = [
  { id: 'stove', role: 'fire', kind: 'House fire', name: 'Supper got away', does: 'A grease fire that climbed into the cabinets. A different home every time.' },
  { id: 'wires', role: 'fire', kind: 'House fire', name: 'Fire in the walls', does: 'Hardly any flame showing. Find it with the thermal camera.' },
  { id: 'carport', role: 'fire', kind: 'House fire', name: 'Car fire by the house', does: 'The car is burning and the house is next.' },
  { id: 'ashes', role: 'fire', kind: 'House fire', name: 'Ashes on the porch', does: 'Somebody emptied the stove into a paper bag.' },
  { id: 'nextdoor', role: 'fire', kind: 'House fire', name: 'It is spreading next door', does: 'Burning hard and windy. Save the neighbors.' }];

const WALLS = ['#d8d3c4', '#8fa3ad', '#a9b59a', '#c9b48a', '#e4e0d6', '#9c8f86', '#b8c4c9', '#c4a58c', '#7f8f86', '#d2c0a0'], ROOFS = ['#4a4c50', '#5b4a40', '#6b6a66', '#3f4440', '#6d5148'];
const lum = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
// Any one-family home inside town that is not in another story and has room to work out front.
function pickBurn(G, want) {
  const T = G.town, near = B => T.buildings.filter(b => b !== B && b.house && Math.hypot(b.c[0] - B.c[0], b.c[1] - B.c[1]) - b.r - B.r < 13).length, ok = b => {
    if (!b.house || b.scene || b.data?.facade || !b.front || !T.inArea(b.c) || b.r > 13 || Math.hypot(b.c[0] - 40, b.c[1]) < 90 || Math.hypot(b.c[0] + 131, b.c[1] - 250) < 60 || !b.panels.some(p => p.role === 'wall')) return false;
    const n = b.front.n, d = b.door || b.front.m, x = d[0] + n[0] * 8, z = d[1] + n[2] * 8, q = T.roadAt(x, z, 45, true); return T.clear(d[0] + n[0] * 3, d[1] + n[2] * 3, .3) && q && q.r.kind !== 'alley' && Math.hypot(q.px - b.c[0], q.pz - b.c[1]) < 42; };
  const L = T.buildings.filter(b => ok(b) && b !== G.lastBurn), W = want === 'close' ? L.filter(b => near(b) > 0) : L, A = W.length ? W : L; return G.lastBurn = A[Math.floor(G.rnd() * A.length)];
}
const pickPaint = (G, B) => { const a = B.panels.find(p => p.role === 'wall').h, m = a.k.mesh.instanceColor, now = [m.getX(a.i), m.getY(a.i), m.getZ(a.i)].map(v => Math.pow(v, 1 / 2.2) * 255), far = WALLS.filter(c => { const q = lum(c); return Math.hypot(q[0] - now[0], q[1] - now[1], q[2] - now[2]) > 55; }); return [far[Math.floor(G.rnd() * far.length)] || WALLS[1], ROOFS[Math.floor(G.rnd() * ROOFS.length)]]; };
const cellNear = (o, f, no) => o.cells.filter(c => (f ? f(c) : true) && c !== no);
const low = (B, L, side = 0) => { const f = B.front; return L.sort((a, b) => (a.p[1] - b.p[1]) * 2 - ((a.p[0] - b.p[0]) * f.n[0] + (a.p[2] - b.p[2]) * f.n[2]) * (side || 1)); };

// who: the person who knows. ask: [question, answer, what the crew learns (shows on screen)]. cause: [right, wrong, wrong], why.
const FIRES = {
  stove: { warm: 170, people: false, say: 'kitchen fire', more: 'Caller says the stove caught and everyone is outside', tip: 'Fire is in the kitchen at the back. Go in with water from the unburned side, and keep the front of the house dry.',
    who: 'Gail Griddlebury, who was cooking', seed: 81, look: { shape: { female: 1, old: .35 }, hairStyle: 'bun', topKind: 'print', top: '#8a4a5a', top2: '#efe6d2' }, hi: 'I only turned around for a minute. The pan was on fire, and then the curtains were on fire.',
    ask: [['Is everybody out?', 'Me, my husband and the dog. I counted twice. The dog counted once.', 'Everyone is out'], ['What did you try?', 'I threw a glass of water on it. It went up like a torch! Then I ran.', 'Water on hot grease made it bigger'], ['How far had it gone?', 'Up the cabinets and into the ceiling, right over the stove.', 'Check the ceiling over the kitchen']],
    cause: ['Water thrown on a grease fire', 'A bad light switch', 'A candle in the bedroom'], why: 'Slide a lid on it and turn off the heat. Never water, and never carry the pan outside.' },
  wires: { warm: 120, people: false, power: true, say: 'smell of smoke in a house', more: 'Lights flickered, then a hot smell. No flames seen', tip: 'Not much showing. Put the thermal camera on the walls before you open anything.', hidden: 1,
    who: 'Curtis Fuzzyslipper, in his slippers', seed: 86, look: { shape: { female: 0, old: .5, heavy: .4 }, topKind: 'plaid', top: '#33507a', top2: '#c8c0a8', beard: 'mustache' }, hi: 'It smells like a hot hair dryer in there. My wife says it is me. It is not me.',
    ask: [['Which room smells worst?', 'The back bedroom. The wall is warm. I put my hand on it and it was like a stove.', 'Warm wall at the back of the house'], ['Anything plugged in there?', 'A space heater, a window unit, two lamps and a waterbed, all on one cord. It has been fine since 1988.', 'Everything ran on one extension cord'], ['Is everybody out?', 'Just us two. And the waterbed, but it can fend for itself.', 'Everyone is out']],
    cause: ['An overloaded extension cord', 'Lightning', 'The furnace'], why: 'Heaters plug straight into the wall, one to an outlet. A warm outlet or a flickering light means call an electrician.' },
  carport: { warm: 80, people: true, src: 'car', say: 'car fire against a house', more: 'One person is on the front step and will not leave', tip: 'Wet the side of the house first, then the car. Tires and fuel can let go, so stay out from in front of the bumpers.',
    who: 'Randy Wrenchley, holding a wrench', seed: 90, look: { shape: { female: 0, old: .2 }, topKind: 'plain', top: '#5a6470', legKind: 'jean', hat: '#22262c' }, hi: 'I just fixed that car. I want you to know that. It was fixed.',
    ask: [['What were you working on?', 'Fuel line. I started her up to see if it leaked. It leaked.', 'Fuel leak under the hood'], ['How much gas is in it?', 'I filled it this morning. I was so proud of it.', 'Full tank. Keep your distance from the back'], ['Who is on the step?', 'My dad. He says he has seen bigger. Please go get him.', 'Get the man on the front step']],
    cause: ['A leaking fuel line', 'A cigarette', 'The battery charger in the house'], why: 'Work on fuel outdoors, away from the house, with the engine cold and an extinguisher in reach.' },
  ashes: { warm: 150, people: true, src: 'porch', say: 'porch fire', more: 'Fire on the front of the house, one person still at the door', tip: 'It is on the outside and climbing. Knock down the porch, then look for fire that got under the eaves.',
    who: 'Doris Peekaboo, from across the street', seed: 95, look: { shape: { female: 1, old: .9 }, hairStyle: 'bun', hair: '#d9d6cf', glasses: 1, topKind: 'print', top: '#6b4a78', top2: '#efe6d2' }, hi: 'I saw the whole thing. I see everything. I have a very good chair.',
    ask: [['What did you see?', 'He carried out a paper sack at breakfast and set it by the door. It smoked for three hours. I thought it was a pie.', 'A paper sack of stove ashes by the door'], ['Is anyone inside?', 'He went back in for his shoes. He is on the step there, waving at everybody.', 'One person on the front step'], ['Did it get in the house?', 'It ran right up the post to the roof edge.', 'Check the eaves and the attic over the porch']],
    cause: ['Hot ashes in a paper bag', 'A string of lights', 'Fireworks'], why: 'Ashes stay hot for days. Metal can, tight lid, ten feet from the house.' },
  nextdoor: { warm: 330, people: true, start: 4, wind: 6.2, want: 'close', say: 'house fire, going good', more: 'Wind is pushing it at the house next door', tip: 'We may lose this one. Put water on the house next door, then call for mutual aid.',
    who: 'Tina Geckoson, from next door', seed: 99, look: { shape: { female: 1, old: .2 }, hairStyle: 'long', hair: '#5b4029', topKind: 'plain', top: '#a3423a', legKind: 'jean' }, hi: 'My siding is melting. Can you please do my siding?',
    ask: [['Is your house empty?', 'Everybody is out, even the gecko. I have the gecko right here in my pocket.', 'The house next door is empty'], ['Where did it start?', 'The dryer. She said it had been squeaking and getting hot, and it quit shutting off.', 'Started at the clothes dryer'], ['Is anybody in there?', 'She made it to the front step and sat down. She can not breathe very well.', 'One person on the front step']],
    cause: ['Lint in the clothes dryer', 'A kerosene heater', 'A toaster'], why: 'Clean the lint screen every load and the vent pipe every year.' }
};

// Talking with the one person who knows, and the question about the cause afterward. Every fire with a witness uses these.
export function witness(G, F, st) {
  const talk = (text = F.hi) => { st.met = 1; const left = F.ask.filter(q => !st.asked.has(q)); G.pd.show({ who: F.who, text, opts: [...left.map(q => [q[0], () => { st.asked.add(q); st.know.push(q[2]); G.sound.tone(1180, .07, 0, .05); talk(q[1]); G.hint(q[2]); }]), [left.length ? 'Stay back here for me' : 'Thank you. That helps', () => G.pd.close()]] }); };
  return talk;
}
export const causeStep = (G, F, st) => ({ goal: 'What started it?', get tip() { return st.met ? 'Think about what you were told' : 'Nobody asked the witness. Take your best guess'; }, enter(G, c) { const opts = F.cause.map((t, i) => [t, i]).sort(() => G.rnd() - .5); G.after(.4, () => G.pd.show({ who: 'Fire Chief', text: 'Good work. Before we roll up the hose, what do you think started it?', opts: opts.map(([t, i]) => [t, () => { st.right = i === 0; G.pd.close(); G.sayNow('Fire Chief', `${i ? 'I do not think so. It was this: ' + F.cause[0].toLowerCase() + '. ' : 'That is what I think too. '}${F.why}`); c.t = G.time; }]) })); }, tick: (G, dt, c) => c.t && G.time - c.t > 4.5 });

function homeFire(G, id) {
  const F = FIRES[id], B = pickBurn(G, F.want), n = B.front.n, u = B.front.u, d = B.door || B.front.m, at = (f, s) => [d[0] + n[0] * f + u[0] * s, d[1] + n[2] * f + u[2] * s], T = G.town; B.road = T.roadAt(...at(8, 0), 50, true); const where = street(B.road.r.name);
  let a = G.rnd() * 6.28, w = F.wind || 1 + G.rnd() * 2.6; if (F.want === 'close') { const o = T.buildings.filter(b => b !== B && b.house).sort((p, q) => Math.hypot(p.c[0] - B.c[0], p.c[1] - B.c[1]) - Math.hypot(q.c[0] - B.c[0], q.c[1] - B.c[1]))[0]; a = Math.atan2(o.c[1] - B.c[1], o.c[0] - B.c[0]); }
  G.setIncident(new Incident(G, B, { seed: Math.floor(G.rnd() * 1e9), people: F.people, start: F.start || 1, lit: !F.src, paint: pickPaint(G, B), wind: [Math.cos(a) * w, Math.sin(a) * w] })); const I = G.inc;
  if (F.src === 'car') { const c = I.cars[0]; if (c) for (const q of c.cells.slice(0, 7)) I.light(q, 700); else I.light(); }
  if (F.src === 'porch') { const L = low(B, cellNear(B.obj, c => !c.inner && c.m.fuel && c.panel && (c.role === 'wall' || c.role === 'porch') && (c.p[0] - d[0]) ** 2 + (c.p[2] - d[1]) ** 2 < 9)); for (const c of L.slice(0, 2)) I.light(c, 620); if (!L.length) I.light(); }
  I.warm(F.warm);
  // the person who knows, on the lawn, out of the way of the hose
  const st = { met: 0, know: [], asked: new Set() }, spots = [[13, 7], [13, -7], [15, 10], [15, -10], [11, 5], [17, 0]].map(q => at(...q)), P0 = spots.find(q => T.clear(q[0], q[1], .5) && !T.trees.some(t => Math.hypot(t.x - q[0], t.z - q[1]) < 1.4)) || spots[0], base = asSex(stranger(F.seed), F.look?.shape?.female), p = new Person(G.scene, 'civilian', { look: { ...base, hat: 0, jacket: 0, glasses: 0, ...F.look, shape: { ...base.shape, ...F.look.shape } } });
  p.place(P0[0], P0[1], Math.atan2(B.c[0] - P0[0], B.c[1] - P0[1])); p.home = p.yaw; p.act = 'talk'; G.cast.push(p); I.neighbor.root.visible = false;
  const talk = witness(G, F, st);
  const D = { x: B.road.px, z: B.road.pz, name: where, r: 40, stop: true }, first = F.who.split(' ')[0], calm = () => I.burning === 0 && I.sim.hot <= 1;
  const S = [
    { dest: D, goal: `Drive to the fire on ${where}`, tip: k('Take any route you like. The yellow line on the map is one way. [L] turns the siren on and off', 'Take any route you like. The yellow line on the map is one way'), tick: G => nearby(G, D) < 21 || G.state === 'foot', enter: G => G.radio('Dispatch', `Kennard Fire, ${F.say} on ${where}. ${F.more}. Engine 17-1, respond.`) },
    { dest: D, goal: k('Stop, then press [E] to get out', 'Stop, then tap Get out'), tip: 'Leave room between the engine and the fire. The hose is 200 feet long', tick: G => G.state === 'foot', out: () => G.radio('Command', F.tip) },
    { live: G => { if (F.hidden && I.burning > 0 && I.burning < 9 && !G.inc.sim.shown) { const t = fireGoal(G); return /Knock/.test(t[0]) ? ['Find the fire in the walls', k('Thermal camera is [3]. Bright means hot. Open it with the pike, [2]', 'Look with the thermal camera, then open the wall with the pike')()] : t; } return fireGoal(G); },
      marks: G => [...fireMarks(G), ...(st.met || G.pd.talk ? [] : [{ x: p.x, z: p.z, y: 2.05, t: first, c: '#ffd21f' }])], acts: G => G.pd.talk || ['carried'].includes(I.victim.state) ? [] : [[p.x, p.z, 2.3, `Talk to ${first}`, () => talk()]],
      tick: (G, dt, c) => { const clear = calm() && !['down', 'carried'].includes(I.victim.state) && !waiting(G); c.q = clear ? (c.q || 0) + dt : 0; return c.q > 4 || I.burning === 0 && I.lost > I.total * .85 && !['down', 'carried'].includes(I.victim.state); } },
    causeStep(G, F, st)];
  return { mode: 'drive', fire: true, S, report: G => { const r = fireReport(G); return { ...r, rows: [...r.rows.slice(0, 4), ['Talked to the witness', st.know.length ? `Learned ${st.know.length} of ${F.ask.length}` : 'No'], ['Found the cause', st.right ? 'Yes' : 'No'], ...r.rows.slice(4)], note: `${F.why} The streets are real. This home’s colors, the people and the fire are made up.` }; } };
}
export const homeFires = Object.fromEntries(Object.keys(FIRES).map(id => [id, G => homeFire(G, id)]));

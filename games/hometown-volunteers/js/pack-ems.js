// EMS: training, home calls, Kennard School Apartments and free roam.
import { EMS_BB, EMS_PARTS } from './badbatch-ems.js';
import { aedPads, breatheWith, countPulse, steady } from './hands.js';
import { clamp } from './util.js';
import { Quiet } from './incident.js';
import { Patient, CASES } from './ems.js';
import { byHand, MEDIC, MEDIC_LEVELS, MEDIC_RANDOM, person } from './medic.js';
import { Person } from './person.js';
import { MEDIC2, MORE_LEVELS } from './medic2.js';
import { CARE_LEVELS, MEDIC3 } from './medic3.js';
import { stories } from './tales.js';
import { TALES } from './tales-ems.js';
import { STOCK_LEVEL, truck, refill } from './stock.js';
import { STREET_LEVELS, tour, find } from './streets.js';
import { atDrill } from './drill.js';
import { duty } from './duty.js';
import { WRECK_LEVELS, wreckcare } from './crash.js';
import { nearby, dist, k, wait, to, pick, out, treat, reach, H, choose, cpr, breaths, handover } from './steps.js';
export { Care, CARE, careHud, rating } from './report.js';
export { Chart, hospital, hospHTML } from './habits.js';
import { hello, before } from './habits.js';

const T = stories(TALES);
export const levels = [...MEDIC_LEVELS.slice(0, 1), ...STREET_LEVELS('ems'), STOCK_LEVEL, ...MEDIC_LEVELS.slice(1, 2), ...MORE_LEVELS, ...CARE_LEVELS, ...EMS_BB, ...T.levels, WRECK_LEVELS.ems, ...MEDIC_LEVELS.slice(2)];
export const random = [...MEDIC_RANDOM, ...MORE_LEVELS.map(l => l.id), 'birth', 'wreckcare', ...Object.keys(TALES)];
export const build = { ...EMS_PARTS, ...MEDIC, ...MEDIC2, ...MEDIC3, ...T.build, truck, wreckcare, etour: tour, efind: find,
  medic(G) { const [x, z] = atDrill(G); G.tool = 5; const P = new Patient(G, 'arrest', { x: x + 5, z: z + 13, yaw: .6, look: person(131, { shape: { old: .1, female: 0, heavy: 0, slim: 0 }, tall: 1, topKind: 'plain', top: '#5a6b78', skin: '#b9a48f', hair: '#4b4b4b', hairStyle: 'short', beard: 0, glasses: 0 }) }); return { ...arrest(G, P, true), foot: 1 }; },
  eduty: G => duty(G, refill), arrest: G => ems(G, 'arrest'), fall: G => ems(G, 'fall'), breath: G => ems(G, 'breath')
};

// Outdoors there is no door, so you stop at the truck instead.
const LOOKS = { arrest: 'Open grass, no wires down, nothing burning. One person kneeling next to him.', fall: 'Traffic on Main. You parked so the truck covers the sidewalk.', breath: 'Dry court, a ball rolling away. Nobody is shouting.' };

// Who each street patient is, and the person who called it in.
const WHO = {
  arrest: [person(131, { shape: { old: .6, female: 0, heavy: .35 }, tall: 1, hair: '#8a8580', hairStyle: 'short', beard: 0, glasses: 0, topKind: 'plain', top: '#7a3030' }), person(303, { shape: { old: .1, female: 1 }, hairStyle: 'bun', beard: 0, topKind: 'plain', top: '#3f6f73' })],
  fall: [person(303, { shape: { old: .9, female: 1, heavy: .2 }, hair: '#d8d5cd', hairStyle: 'bun', beard: 0, topKind: 'plain', top: '#5d7a55' }), person(341, { shape: { old: .2, female: 0 }, tall: 1, hairStyle: 'short', topKind: 'plaid', top: '#33507a', top2: '#c8c0a8' })],
  breath: [person(341, { shape: { old: 0, female: 0, slim: .3 }, tall: 1, hair: '#3a2a1e', hairStyle: 'short', beard: 0, topKind: 'plain', top: '#3f5f8c' }), person(212, { shape: { old: 0, female: 0, slim: .2 }, tall: 1.02, hairStyle: 'buzz', beard: 0, topKind: 'plain', top: '#8c2f2a' })]
};
// They stay beside the patient until you get there, then step back and give you room.
function bystander(G, P, id) {
  const p = new Person(G.scene, 'civilian', { look: WHO[id][1] }), s = Math.sin(P.yaw), c = Math.cos(P.yaw), at = (r, f) => [P.x + c * r + s * f, P.z - s * r + c * f], by = id === 'arrest' ? at(-.75, .1) : id === 'fall' ? at(0, -1.5) : at(-1.7, .2), off = id === 'arrest' ? at(-3.1, -.9) : id === 'fall' ? at(0, -2.7) : at(-2.8, -.4);
  p.name = 'Bystander'; p.place(...by, Math.atan2(P.x - by[0], P.z - by[1])); p.home = p.yaw; p.kneel = id === 'arrest' ? 1 : 0; p.act = 'talk'; p.settled0 = 1; G.cast.push(p); return () => { if (p.gone || dist(G.me, P.x, P.z) > 2.6 || G.state !== 'foot') return; p.gone = 1; p.kneel = 0; p.home = Math.atan2(P.x - off[0], P.z - off[1]); p.route = [off]; };
}
// ---------- medical calls ----------
function arrest(G, P, drill) {
  G.patient = P; const S = [{ ...reach(P), ...(drill ? { goal: 'Go to the practice manikin', tip: 'This is a drill. Same steps as the real thing' } : {}) },
    treat(P, 5, 'talk', 1.4, { goal: H('and ask, are you OK?'), tip: 'Tap their shoulder and talk loudly', found: (P, G) => { P.see('Awake'); G.radio('You', 'Hey! Can you hear me? No answer.'); } }),
    treat(P, 5, 'pulse', 3.6, { goal: H('to check breathing and pulse'), tip: 'Take no more than ten seconds', found: (P, G) => { P.see('Breathing', 'Pulse'); G.radio('Partner', 'No pulse, not breathing. I will call the medics and open the bag. Start CPR.'); G.callMedic(drill ? 1e9 : 95); } }),
    cpr(P, 30), breaths(P), { ...choose(9, 'AED'), tip: k('Hold [Right mouse] or [Tab] and pick the AED', 'Tap Tool, then AED') },
    aedPads(P, { found: P => { P.pads = 1; } }),
    { goal: 'Stand clear. Let go and step back', tip: 'The AED is checking the heart. Nobody touches the patient', at: null, tick: (G, dt, c) => { if (c.h === undefined) { c.h = 0; G.radio('AED', 'Analyzing heart rhythm. Do not touch the patient.'); } c.h = dist(G.me, P.x, P.z) > 1.25 && !G.input.spray ? c.h + dt : 0; return c.h > 2.6; }, prog: (G, c) => (c.h || 0) / 2.6 },
    { goal: k('Click to give the shock', 'Tap Use to give the shock'), tip: 'Shock advised. Look around, call clear, press the button', enter: G => G.radio('AED', 'Shock advised. Stand clear. Press the orange button.'), tick: G => { if (!(G.tool === 9 && G.input.sprayHit)) return false; P.push = 1.2; G.sound.boom(.5); G.stats.shocks = (G.stats.shocks || 0) + 1; return true; } },
    { ...choose(5, 'Hands'), goal: 'Back to your Hands. Start CPR again', tip: k('Press [1], or use the wheel', 'Tap Tool, then Hands') }, cpr(P, 30, { goal: k('Keep the beat again: click when the ring closes', 'Keep the beat again: tap when the ring closes') }), breaths(P), wait(4, { goal: 'Trade places. Your partner takes a turn', tip: 'Tired arms push too soft. Trade every two minutes', enter: G => G.radio('Partner', 'My turn. You did great. Shake your arms out.'), on: () => { P.off = 0; } }),
    treat(P, 5, 'pulse', 3, { goal: H('to check for a pulse'), tip: 'Watch the chest too', found: (P, G) => { const ok = P.flow > 18; P.back = ok; P.s.pulse = ok ? 74 : 0; P.s.breathing = ok ? 9 : 0; P.s.bp = ok ? '104 / 62' : 'None'; P.see('Pulse', 'Breathing'); G.radio('Partner', ok ? 'We have a pulse! Get them on oxygen.' : 'Still nothing. Medics are pulling up, keep the bag going.'); } }),
    { ...choose(7, 'Oxygen') }, treat(P, 7, 'head', 2.6, { goal: H('to put the mask on'), tip: 'Oxygen helps the heart and brain recover', found: P => { P.mask = 1; P.see('Oxygen'); } }), ...handover(P, drill)];
  return { S, ems: true, title: drill ? 'You are ready for a medical run' : null, report: G => { const n = P.total || 0, r = Math.round((P.good || 0) / Math.max(1, n - 4) * 100); return { title: drill ? 'You are ready for a medical run' : P.back ? 'They are breathing again because of you.' : 'You gave them the best chance they had.', rows: [['Pulse back', P.back ? 'Yes' : 'No'], ['CPR on the beat', Math.min(100, r) + '%'], ['Time without CPR', Math.round(P.wait || 0) + ' seconds'], ['Compressions', String(n)]], note: 'This is a game, not a CPR class. Ask the department where to take a real one.' }; } };
}
function ems(G, id) {
  const c = CASES[id], P = new Patient(G, id, { look: WHO[id][0], y: id === 'fall' ? .1 : 0 }); G.setIncident(new Quiet(G, c.x, c.z)); const rd = G.town.roadAt(c.x, c.z, 60, true), D = { x: rd.px, z: rd.pz, name: rd.r.name, r: 45, stop: true, c: '#3f8fe8', i: '+' }; G.patient = P;
  const drive = [{ dest: D, goal: `Drive to ${rd.r.name.replace(/^S /, 'South ').replace(/^W /, 'West ')}`, tip: 'This is an EMS run. Get there quick, get there safe', enter: G => G.radio('Dispatch', `Kennard EMS, medical call. ${c.dispatch} Rescue 17, respond.`), tick: G => nearby(G, D) < 26 || G.state === 'foot' }, { dest: D, goal: k('Stop, then press [E] to get out', 'Stop, then tap Get out'), tip: 'Park to shield the patient from traffic', tick: G => G.state === 'foot' }];
  let R; if (id === 'arrest') R = arrest(G, P); else if (id === 'fall') R = { S: [reach(P),
    treat(P, 5, 'talk', 2, { goal: H('and ask what happened'), tip: 'Kneel down, say who you are, keep them still', found: (P, G) => { P.see('Awake', 'Wound'); G.radio('Patient', 'I tripped on the walk. My head is bleeding and this wrist is killing me.'); G.callMedic(70); } }), choose(8, 'Bandage and splint'),
    steady(P, 8, 'head', { sec: 6, title: 'Firm and steady', step: { tip: 'Firm, steady pressure. Do not let go to peek' }, found: P => { P.wrap = 1; } }),
    treat(P, 8, 'wrist', 3.5, { goal: H('to splint the wrist'), tip: 'Hold it how you found it, then wrap it to the splint', found: (P, G) => { P.splint = 1; G.radio('Patient', 'Oh, that is better. Thank you.'); } }), choose(6, 'Vitals monitor'),
    ...byHand(P), choose(5, 'Hands'), countPulse(P),
    treat(P, 5, 'talk', 3, { goal: H('and ask their name and what day it is'), tip: 'A wrong answer after a head injury is a warning sign', found: (P, G) => G.radio('Patient', 'It is Saturday, and I am late for dinner.') }), ...handover(P)], report: () => ({ title: 'Patched up and in good spirits.', rows: [['Bleeding', 'Stopped'], ['Wrist', 'Splinted'], ['Awake and making sense', 'Yes']] }) };
  else R = { S: [reach(P),
    treat(P, 5, 'talk', 2, { goal: H('and ask how they feel'), tip: 'Short answers mean they are working hard to breathe', found: (P, G) => { P.see('Awake'); G.radio('Patient', 'Can not. Catch. My breath.'); G.callMedic(75); } }), choose(6, 'Vitals monitor'),
    treat(P, 6, 'wrist', 3, { goal: H('to take vitals'), tip: 'Healthy oxygen is about 95 percent or better', found: (P, G) => { P.see('Pulse', 'Breathing', 'Oxygen', 'Blood pressure'); G.radio('Partner', 'Oxygen is only 86. Get a mask on them.'); } }), choose(7, 'Oxygen'),
    treat(P, 7, 'head', 3, { goal: H('to put the mask on'), tip: 'Keep them sitting up. It is easier to breathe', found: P => { P.mask = 1; } }), choose(5, 'Hands'),
    breatheWith(P, { rounds: 4, end: { b: 21, p: 100 }, lines: [['You', 'Look at me. In through your nose. Now blow it out slow.'], ['Patient', 'Okay... okay.'], ['You', 'Shoulders down. That is it.']], found: (P, G) => G.radio('Patient', 'That is helping. Thank you.') }),
    { goal: 'Watch the oxygen climb to 94%', tip: 'It takes a little while', prog: () => (P.s.spo2 - 86) / 8, tick: () => P.s.spo2 >= 94 }, ...handover(P)], report: () => ({ title: 'Breathing easier.', rows: [['Oxygen', Math.round(P.s.spo2) + '%'], ['Pulse', Math.round(P.s.pulse) + ' a minute']] }) };
  const i = R.S.findIndex(s => s.goal === 'Go to the patient'); if (id !== 'arrest') R.S.splice(i + 1, 0, hello(P, { whoelse: 'Bystander', count: id === 'fall' ? 'Only them. I saw it happen. Nobody else was near.' : 'No, we are fine. We were just shooting around.', hi: id === 'fall' ? 'Yes. Please. I feel so silly.' : '(They nod, hard.)' })); R.S.splice(i, 0, before(LOOKS[id]));
  const room = bystander(G, P, id); for (const s of R.S) { const t = s.tick; s.tick = function (...a) { room(); return t?.apply(this, a); }; }
  return { ...R, mode: 'drive', park: null, ems: true, S: [...drive, ...R.S], near: D, note: true, risk: { what: 'oxygen', on: () => P.mask && P } };
}

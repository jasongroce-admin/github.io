// The Everlap, the box truck: the fire department finds nobody at the wheel, then the police follow the jogger and take the evidence in.
import * as THREE from 'three';
import { buildCar, buildMechanic, Kit } from './models.js';
import { Quiet } from './incident.js';
import { Person } from './person.js';
import { look } from './folk.js';
import { canvasTex } from './util.js';
import { nearby, dist, k as K, wait } from './steps.js';
import { BB_LEVELS, clue, CLUE_COUNT, finished, nextNote, NOTE, story } from './badbatch.js';

export const FIRE_BB = BB_LEVELS.filter(l => l.role === 'fire');
const mark = (x, z, y, t, c = '#ffffff') => ({ x, z, y, t, c }), rows = () => ['Clues so far', `${story.clues.length} of ${CLUE_COUNT}`];
// It was going west on 234, took the curve like a sprinter, and stopped with its nose in the grass.
const T = { x: -338, z: 224.4, yaw: Math.atan2(-.95, .32) }, F = [Math.sin(T.yaw), Math.cos(T.yaw)], S = [F[1], -F[0]];
const at = (s, f) => [T.x + S[0] * s + F[0] * f, T.z + S[1] * s + F[1] * f];
const flat = (c, r = .75) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const print = (w, h, draw) => new THREE.MeshStandardMaterial({ roughness: .55, map: canvasTex(w, h, draw, { repeat: false }) });
const say = (g, t, x, y, f, c) => { g.font = f; g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
let ART; const art = () => ART ||= {
  side: print(1024, 512, (g, w, h) => { g.fillStyle = '#f3f1e9'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f8f3a'; g.beginPath(); g.moveTo(0, h * .78); g.quadraticCurveTo(w * .4, h * .6, w, h * .84); g.lineTo(w, h); g.lineTo(0, h); g.fill(); say(g, 'JAN JUICE', w / 2, h * .34, 'italic 900 170px "Arial Narrow",Arial,sans-serif', '#2c6e2f'); say(g, 'Go. Go. Go some more.', w / 2, h * .58, '700 52px Arial,sans-serif', '#d8691c'); }),
  carton: print(256, 192, (g, w, h) => { g.fillStyle = '#b98d5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9b48c'; g.fillRect(0, h * .44, w, h * .12); g.fillStyle = '#f2efe4'; g.fillRect(18, 16, 150, 62); say(g, 'JAN JUICE', 93, 38, '900 27px Arial,sans-serif', '#2c6e2f'); say(g, 'SHIP TO:', 72, 63, '700 15px Arial,sans-serif', '#333'); g.fillStyle = '#7a5730'; g.fillRect(190, 20, 6, 40); g.fillRect(204, 20, 6, 40); g.fillRect(218, 20, 6, 40); }),
  pack: print(256, 256, (g, w, h) => { g.fillStyle = '#e9ecf2'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a3f9c'; g.fillRect(0, 0, w, 96); say(g, 'PEP UP', w / 2, 40, '900 52px Arial,sans-serif', '#fff'); say(g, 'super supplement', w / 2, 78, '700 22px Arial,sans-serif', '#fff'); g.fillStyle = '#c9ccd2'; for (const y of [120, 138, 156]) g.fillRect(24, y, 208, 8); g.save(); g.translate(150, 208); g.rotate(-.09); g.fillStyle = '#fff'; g.fillRect(-88, -24, 176, 48); g.strokeStyle = '#b5b5b5'; g.strokeRect(-88, -24, 176, 48); say(g, 'STILL FRESH', 0, 1, '900 25px Arial,sans-serif', '#c22f1f'); g.restore(); }),
  bar: print(128, 64, (g, w, h) => { g.fillStyle = '#e0641b'; g.fillRect(0, 0, w, h); g.fillStyle = '#f7d23c'; g.fillRect(0, 44, w, 8); say(g, 'ZOOMBAR', w / 2, 25, '900 25px Arial,sans-serif', '#fff'); }),
  juice: print(128, 128, (g, w, h) => { g.fillStyle = '#f3f1e9'; g.fillRect(0, 0, w, h); say(g, 'JAN', w / 2, 40, '900 44px Arial,sans-serif', '#2c6e2f'); say(g, 'JUICE', w / 2, 86, '900 38px Arial,sans-serif', '#d8691c'); })
};
const boxOf = (m, w, h, d) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), shade = g => { g.traverse(m => { m.castShadow = m.receiveShadow = true; }); return g; };
const carton = (w = .5, h = .38, d = .4) => boxOf(art().carton, w, h, d);
/** The truck in the ditch, back door open, cartons everywhere. */
function boxTruck(G) {
  const o = buildCar('ram', 0xe9e7df), L2 = o.userData.S.L / 2, k = new Kit(), M = { shell: flat(0xf0eee7, .5), rib: flat(0xb9bcbf, .45), floor: flat(0x6b5238, .9), black: flat(0x17191b, .8), red: flat(0xb01516, .35), amber: flat(0xe08a14, .4), inside: flat(0xcfcac0, .9) };
  const z1 = -.62, z0 = -L2 - .55, len = z1 - z0, zc = (z0 + z1) / 2, y0 = .92, y1 = 3.0, W = 2.2, h = y1 - y0, yc = (y0 + y1) / 2;
  k.box('floor', W, .08, len, 0, y0, zc, .01); k.box('shell', W, .06, len, 0, y1, zc, .01); k.box('shell', W, h, .06, 0, yc, z1, .01); for (const s of [-1, 1]) { k.box('shell', .06, h, len, s * (W / 2 - .03), yc, zc, .01); k.box('rib', .07, .09, len + .04, s * (W / 2 - .02), y0, zc, .01); k.box('rib', .07, .07, len + .04, s * (W / 2 - .02), y1, zc, .01); k.box('rib', .09, h, .07, s * (W / 2 - .03), yc, z0, .01); k.box('red', .12, .12, .03, s * .92, y0 - .02, z0 - .05, .01); k.box('amber', .1, .05, .03, s * .8, y1 + .01, z0 - .03, .01); }
  k.box('inside', W - .14, .02, len - .1, 0, y1 - .05, zc, 0); k.box('rib', W, .3, .05, 0, y1 - .18, z0 + .02, .01); k.box('black', W - .1, .1, .1, 0, .52, z0 + .04, .02); for (const s of [-1, 1]) k.box('black', .08, .42, .06, s * .7, .72, z0 + .06, .01);
  o.add(shade(k.build(M))); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(len - .25, h - .3), art().side); p.position.set(s * (W / 2 + .006), yc, zc); p.rotation.y = s * Math.PI / 2; o.add(p); }
  // What did not fall out.
  for (let i = 0; i < 13; i++) { const c = carton(), r = Math.floor(i / 5); c.position.set(-.78 + (i % 5) * .39 * 1 + (r % 2) * .05, y0 + .23 + (r === 2 ? .38 : 0), z1 - .45 - (r === 1 ? .55 : r === 2 ? .1 : 0)); c.rotation.y = (i % 3 - 1) * .12; o.add(shade(c)); }
  o.position.set(T.x, .02, T.z); o.rotation.set(.045, T.yaw, -.035, 'YXZ'); G.prop(o); o.userData.back = z0; return o;
}
/** Everything on the grass around it. Three of the cartons can be taken as evidence. */
function mess(G, back) {
  const g = new THREE.Group(), put = (m, s, f, y, yaw = 0, tilt = 0) => { const [x, z] = at(s, f); m.position.set(x, y, z); m.rotation.set(0, yaw, tilt); g.add(shade(m)); return m; }, take = [];
  for (const [s, f, yaw] of [[-1.1, -1.2, .4], [.5, -2.0, -.7], [1.7, -.8, 1.1]]) { const m = put(carton(), s, back + f, .19, T.yaw + yaw); take.push({ m, x: m.position.x, z: m.position.z }); }
  put(carton(), -.2, back - .7, .19, T.yaw + .1); put(carton(), -.15, back - .72, .57, T.yaw - .25); put(carton(), 2.3, back - 1.9, .25, 1, .5);
  const packs = []; for (let i = 0; i < 9; i++) packs.push(put(boxOf(art().pack, .15, .15, .15), -.4 + Math.sin(i * 2.4) * .8 - 1.2, back - 1.9 - (i % 4) * .28, .075, i * 1.3));
  const J = new THREE.CylinderGeometry(.034, .036, .17, 14); for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(J, art().juice); put(m, 1 + Math.cos(i * 2.1) * 1.3, back - 1.5 + Math.sin(i * 1.7) * 1.1, .036); m.rotation.set(Math.PI / 2, 0, i * 1.9); }
  G.prop(g); return { take, pack: packs[4].position };
}
const cars = back => [-1, 1].map(i => { const [x, z] = at(0, (back * .5 + 1.4) + i * 1.5 - .3); return { x, z, yaw: T.yaw, v: 0 }; });
function setup(G) { G.setIncident(new Quiet(G, T.x, T.z)); const o = boxTruck(G), back = o.userData.back, M = mess(G, back); G.inc.cars = cars(back); const steam = () => { if (Math.random() < .25) { const [x, z] = at((Math.random() - .5) * .9, 2.7); G.puffs?.add(1, x, 1.05, z, .1, .7, .1, .3, 1.6, 1.5, .85, .86, .88, .10); } }; return { o, back, ...M, steam }; }
const road = (G, x, z) => { const q = G.town.roadAt(x, z, 80, true); return { x: q.px, z: q.pz }; };

// ---------- the fire department ----------
export function truckFire(G) {
  const X = setup(G), D = { ...road(G, -318, 214), name: 'West State Road 234', r: 34, stop: true }, st = {}, P = G.pd;
  const [wx, wz] = [-327, 224.5], w = new Person(G.scene, 'civilian', { look: look(5, 1, { shape: { old: .5 } }) }); w.name = 'Fern Overfence'; w.first = 'Fern'; w.place(wx, wz, Math.atan2(T.x - wx, T.z - wz)); G.cast.push(w);
  const [dx, dz] = at(1.75, .55), [px, pz] = at(-1.75, .55), [bx, bz] = at(-.2, X.back - 1.6);
  const you = (text, reply, then) => P.show({ who: 'You', text, opts: [[reply, () => { P.close(); then?.(); }]] });
  const spots = [['door', dx, dz, 'Look in the driver’s door', 'Nobody in the seat. The belt was never on, the engine is still running, and the radio is playing workout music.', 'Turn the key off'], ['pass', px, pz, 'Look in the other door', 'Nobody here either. No blood, no broken glass. There are nine empty Jan Juice bottles on the floor.', 'Nobody in the cab']];
  const saw = () => P.show({ who: w.name, text: 'It came round the curve, went off the road and stopped in the grass. Then the driver got out and stretched. Stretched! Both legs.', opts: [
    ['Which way did they go?', () => P.show({ who: w.name, text: 'They jogged off. Between those buildings, then up the walking trail by the basketball court, the one that goes out of town.', opts: [['What did they look like?', () => P.show({ who: w.name, text: 'Hat pulled down, dark glasses, running shoes. Very good form, if I am honest.', opts: [['Thank you. That helps the police a lot', () => { P.close(); st.told = 1; }]] })]] })],
    ['Were they drunk?', () => { st.lead = 1; P.show({ who: w.name, text: 'I could not say. Drunk people do not usually warm up first. Do you want to know where they went?', opts: [['Yes, please. Which way?', () => P.show({ who: w.name, text: 'They jogged off between those buildings and up the walking trail by the basketball court. Hat, dark glasses, running shoes.', opts: [['Thank you. That helps', () => { P.close(); st.told = 1; }]] })]] }); }]] });
  const seen = () => spots.filter(s => st[s[0]]).length;
  return { mode: 'drive', park: null, near: D, quiet: true, note: true, S: [
    { dest: D, goal: 'Drive to West State Road 234', tip: K('Lights and siren on. Somebody could be stuck in there', 'Lights and siren on. Somebody could be stuck in there'), enter: G => G.radio('Dispatch', 'Engine 17-1, box truck off the road on West State Road 234, past the curve. A neighbor says it is still running. Nobody knows if anyone is inside.'), tick: G => nearby(G, D) < 30 || G.state === 'foot' },
    { dest: D, goal: K('Stop, then press [E] to get out', 'Stop, then tap Get out'), tip: 'Put the engine between the traffic and the truck', tick: G => G.state === 'foot' },
    { live: () => [`Is anybody inside? ${seen()} of 2 doors checked`, 'People first. The boxes can wait'], marks: () => spots.filter(s => !st[s[0]]).map(s => mark(s[1], s[2], 1.7, 'Look')), acts: G => P.talk ? [] : spots.filter(s => !st[s[0]]).map(([id, x, z, l, t, r]) => [x, z, 1.7, l, () => you(t, r, () => { st[id] = 1; if (id === 'door') G.sound.tone?.(220, .09, 0, .05); })]), tick: () => { if (!st.door) X.steam(); return seen() > 1 && !P.talk; } },
    { goal: 'Check the back of the truck', tip: 'Somebody could be under all that', at: () => mark(bx, bz, 1.9, 'Back of the truck'), acts: () => P.talk || st.back ? [] : [[bx, bz, 2.1, 'Look in the back', () => you('No people. Just boxes and boxes of health tonic, and it smells like it went bad a long time ago. The line that says "Ship to" is empty on every one.', 'No address. That is strange', () => { st.back = 1; clue(G, 'truck'); })]], tick: () => st.back },
    { goal: 'Talk to the neighbor who saw it', tip: 'Somebody was driving. Where are they now?', at: () => mark(w.x, w.z, 2.1, 'Fern'), acts: () => P.talk || st.told ? [] : [[w.x, w.z, 2.4, 'Talk to Fern', saw]], tick: () => st.told && !P.talk },
    { goal: K('Radio the police about the jogger', 'Radio the police about the jogger'), tip: K('Pick the [5] Radio, then click', 'Tap Tool, then Radio'), radioTo: 'police', radio: G => { st.pd = 1; G.sayNow('You', 'Kennard Police, Engine 17-1. Nobody in the truck. The driver jogged off, up the walking trail by the basketball court. We could use a hand.'); G.radio('Police', 'Did you say jogged?'); }, tick: () => st.pd },
    wait(4.5, { goal: 'Stay with the truck until the police come', tip: 'Nobody touches the boxes' })],
    report: G => { finished('bb5f'); return { title: 'Nobody inside, and nobody hurt.', rows: [['Checked every seat', 'Yes'], ['Engine turned off', 'Yes'], ['Let the neighbor tell it', st.lead ? 'You guessed first' : 'Yes'], rows()], note: 'The police take it from here. ' + NOTE }; } };
}

// ---------- the police ----------
// The trail out of town runs straight, so a point on it is just how far west you are.
const trail = x => 213.4 + .2347 * (-158.2 - x), D1 = [-.9736, .2285], D2 = [.2285, .9736], on = (x, o = 0) => [x + D2[0] * o, trail(x) + D2[1] * o], YAW = Math.atan2(D1[0], D1[1]);
const PRINTS = [{ x: -458, n: 8, o: 0, a: .8 }, { x: -492, n: 5, o: .05, a: .5 }, { x: -522, n: 5, o: 0, a: .45 }], JUICE = on(-548, 1.7), BAR = on(-561, -1.5);
function footprints(G) {
  const g = new THREE.Group(), sole = new THREE.CircleGeometry(.06, 14), m = a => new THREE.MeshStandardMaterial({ color: 0x1f1711, roughness: 1, transparent: true, opacity: a, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const step = (M, x, z, yaw) => { const s = new THREE.Group(); for (const [f, l, w] of [[.07, 1.55, .85], [-.1, 1, .7]]) { const c = new THREE.Mesh(sole, M); c.rotation.x = -Math.PI / 2; c.scale.set(w, l, 1); c.position.z = f; c.receiveShadow = true; s.add(c); } s.position.set(x, .055, z); s.rotation.y = yaw; g.add(s); };
  for (const P of PRINTS) for (let i = 0; i < P.n; i++) { const [x, z] = on(P.x - i * 1.15, P.o + (i % 2 ? .1 : -.1)); step(m(P.a * (1 - i / P.n * .5)), x, z, YAW + (i % 2 ? .08 : -.08)); }
  const M = m(.6); for (let i = 0; i < 7; i++) { const [x, z] = on(-520 - i * .5, .1 + i * .5 + (i % 2) * .12); step(M, x, z, YAW + .85); } // somebody else, with a dog
  G.prop(g);
}
export function truckPolice(G, H) {
  const X = setup(G), D = G.pd, st = { got: 0 }, court = { ...road(G, -425, 215), name: 'the basketball court', r: 34, stop: true, road: G.town.roadAt(-425, 215, 80, true) }, home = { ...road(G, -322, 214), name: 'the box truck', r: 34, stop: true, road: G.town.roadAt(-322, 214, 80, true) }; footprints(G);
  const things = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CylinderGeometry(.045, .048, .23, 16), art().juice), c = new THREE.Mesh(new THREE.CylinderGeometry(.018, .02, .05, 12), flat(0xd8691c, .4)), w = boxOf(art().bar, .19, .03, .08); b.position.set(JUICE[0], .07, JUICE[1]); b.rotation.set(Math.PI / 2, 0, .9); c.position.set(JUICE[0] + .11, .06, JUICE[1] + .09); w.position.set(BAR[0], .045, BAR[1]); w.rotation.y = .7; things.add(b, c, w); things.userData = { juice: [b, c], bar: [w] }; shade(things); G.prop(things); }
  const F1 = X.pack, [cx, cz] = at(1.75, .55), [bx, bz] = at(-.2, X.back - 1.6), found = [{ id: 'juice', x: JUICE[0], z: JUICE[1], y: .08, n: 'Bottle', text: 'A Jan Juice. Still cold.' }, { id: 'bar', x: BAR[0], z: BAR[1], y: .06, n: 'Wrapper', text: 'A sports candy bar, one bite gone. Even they could not finish it.' }];
  const shots = [...found, { x: F1.x, y: .1, z: F1.z, n: 'Supplements', at: 1, text: 'Boxes of health supplements. The date stickers are crooked.' }, { x: at(-.2, X.back)[0], y: 1.5, z: at(-.2, X.back)[1], n: 'Back of the truck', at: 1, text: 'Cartons with no delivery address.' }, { x: at(1, .7)[0], y: 1.25, z: at(1, .7)[1], n: 'Empty seat', at: 1, text: 'The driver’s seat. Nobody home.' }];
  for (const s of shots) s.off = !!s.at; const pics = a => shots.filter(s => !!s.at === !!a), done = L => L.filter(s => s.done).length;
  const near = (x, z, r) => dist(G.me, x, z) < r, slow = s => G.time - G.call.at > s, tell = (text, reply, then) => D.show({ who: 'You', text, opts: [[reply, () => { D.close(); then?.(); }]] });
  const look1 = (i, text, then) => { const P = PRINTS[i], [x, z] = on(P.x - 1.5, P.o); return { goal: i ? 'Find where the footprints pick up again' : 'Head down the trail and look for footprints', tip: i ? 'They come and go. Look low, on the path ahead' : 'Running shoes, going out of town', foot: true, marks: () => near(x, z, 11) || slow(24) ? [mark(x, z, .9, 'Prints')] : [], acts: () => D.talk || st['p' + i] ? [] : [[x, z, 2.6, 'Look at the prints', () => tell(text, 'Keep going', () => { st['p' + i] = 1; then?.(); })]], tick: () => st['p' + i] && !D.talk }; };
  const [tx, tz] = on(-446), [fx, fz] = on(-522.5, .3), bag = L => L.every(f => st[f.id]);
  const trunk = () => { const e = G.eng, s = -3.0; return [e.x + Math.sin(e.yaw) * s, e.z + Math.cos(e.yaw) * s]; };
  let tow = null;
  return { mode: 'drive', shots, near: home, quiet: true, note: true, S: [
    { ...H.drive(court, 'Drive to the basketball court', 'It is off West State Road 234. The jogger has a head start'), enter: G => G.radio('Engine 17-1', 'P-1, the driver jogged off between the buildings and up the walking trail by the basketball court. Hat, dark glasses, running shoes. Nobody is in the truck.') },
    H.out(court, K('Stop, then press [E] to get out', 'Stop, then tap Get out'), 'The trail is on foot from here'),
    { goal: 'Walk past the court to the trail', tip: K('Run with [Shift]', 'Push the stick all the way to run'), foot: true, at: () => mark(tx, tz, 1.9, 'Trail'), tick: () => near(tx, tz, 5) || G.me.x < -450 && near(...on(G.me.x), 8) },
    look1(0, 'Long steps, up on the toes. Somebody was running, and running well. They are heading out of town.'), look1(1, 'Only the toes show here. The path is too hard to hold a print. Same shoe, I think.'),
    { goal: 'Two sets of prints. Which one is the runner?', tip: 'Look at both, then choose', foot: true, marks: () => near(fx, fz, 12) || slow(24) ? [mark(fx, fz, .9, 'Two sets')] : [], acts: () => D.talk || st.fork ? [] : [[fx, fz, 3.2, 'Look at both sets', () => D.show({ who: 'You', text: 'One set turns off into the field, short steps, flat feet. One goes straight on, faint, with long gaps between.', opts: [['Follow the long steps, straight on', () => { st.fork = st.fork1 = 1; D.close(); }], ['Follow the short steps into the field', () => D.show({ who: 'You', text: 'Short steps, and paw prints beside them. That is somebody walking a dog. The runner went straight on.', opts: [['Back to the trail', () => { st.fork = 1; D.close(); }]] })]] })]], tick: () => st.fork && !D.talk },
    { goal: 'The prints run out. Look along both sides of the trail', tip: K('Pick the [2] Camera and photograph anything they dropped', 'Tap Tool, then Camera. Photograph anything they dropped'), foot: true, marks: () => found.filter(f => !f.done && (near(f.x, f.z, 7) || slow(30))).map(f => mark(f.x, f.z, .8, f.n, '#ffd21f')), prog: () => done(found) / 2, tick: () => found.every(f => f.done) },
    { live: () => ['Bag what you found', 'Now that it is photographed, it can be picked up'], foot: true, marks: () => found.filter(f => !st[f.id]).map(f => mark(f.x, f.z, .8, f.n, '#ffd21f')), acts: G => found.filter(f => !st[f.id]).map(f => [f.x, f.z, 2.2, f.id === 'juice' ? 'Bag the bottle' : 'Bag the candy bar', () => { st[f.id] = 1; for (const m of things.userData[f.id]) m.visible = false; if (bag(found)) clue(G, 'snack'); }]), tick: () => bag(found) },
    wait(6, { goal: 'No more prints. They are gone, for now', tip: 'Listen to the radio', foot: true, enter: G => G.after(1.5, () => G.radio('Engine 17-1', 'P-1, come on back to the truck. You will want to see these boxes. And bring gloves, it smells like a gym bag.')) }),
    { goal: 'Go back to your car', tip: K('Run with [Shift], then press [E] to get in', 'Run back and tap Get in'), at: G => mark(G.eng.x, G.eng.z, 2, 'Your car'), acts: G => dist(G.me, G.eng.x, G.eng.z) > 30 && !G.fading ? [[G.me.x, G.me.z, 9, 'Jog back to the car', () => G.fade(() => { const e = G.eng; G.me.place(e.x + Math.cos(e.yaw) * 2.3, e.z - Math.sin(e.yaw) * 2.3, e.yaw); })]] : [], tick: G => G.state !== 'foot' },
    H.drive(home, 'Drive to the box truck', 'It is just up the road, on the same side'), H.out(home, K('Stop, then press [E] to get out', 'Stop, then tap Get out'), 'Lights on, so nobody runs into you'),
    { goal: 'Photograph the evidence at the truck', tip: K('Pick the [2] Camera, get close, and click', 'Tap Tool, then Camera, get close, tap Use'), enter: () => { for (const s of shots) if (s.at) s.off = false; }, marks: () => pics(1).filter(s => !s.done).map(s => mark(s.x, s.z, s.y + .8, s.n)), prog: () => done(pics(1)) / 3, tick: () => pics(1).every(s => s.done) },
    { goal: 'Take a close look at a supplement box', tip: 'Why are the stickers crooked?', at: () => mark(F1.x, F1.z, .9, 'Supplements', '#ffd21f'), acts: () => D.talk || st.date ? [] : [[F1.x, F1.z, 2.2, 'Peel the sticker', () => tell('The top sticker says it is good for two more years. Under it is another sticker. Under that, the real date. It ran out three years ago.', 'Bag it. All of it', () => { st.date = 1; clue(G, 'dates'); })]], tick: () => st.date },
    { live: () => [`Collect the boxes for evidence, ${st.got} of 3`, st.carry ? 'Put it in your trunk' : 'One at a time. Lift with your legs'], marks: () => st.carry ? [mark(...trunk(), 1.6, 'Trunk', '#ffd21f')] : X.take.filter(t => !t.gone).map(t => mark(t.x, t.z, .9, 'Box')), acts: G => st.carry ? [[...trunk(), 2.4, 'Put it in the trunk', () => { st.carry = 0; st.got++; G.sound.boom?.(.12); }]] : X.take.filter(t => !t.gone).map(t => [t.x, t.z, 2.1, 'Pick up the box', () => { t.gone = 1; t.m.visible = false; st.carry = 1; }]), tick: () => st.got > 2 },
    { goal: 'Radio for a tow to the county', tip: K('Pick the [5] Radio, then click', 'Tap Tool, then Radio'), radioTo: 'police', radio: G => { st.tow = 1; G.sayNow('You', 'Dispatch, P-1. I need a tow for a box truck on West State Road 234. It goes to the county, for evidence. Nobody opens it on the way.'); G.radio('Lug Nut Truck Stop', 'On our way. Is it going to smell like that the whole trip?'); G.after(4.5, () => G.fade(() => { const [x, z] = at(0, 7.4); tow = buildMechanic(); tow.position.set(x, .02, z); tow.rotation.y = T.yaw; G.prop(tow); G.inc.cars = [...cars(X.back), { x, z, yaw: T.yaw, v: 0 }]; st.here = G.time; })); }, tick: () => st.tow },
    { goal: 'Wait for the tow truck', tip: 'Stay with the evidence until it is hooked up', tick: () => st.here && G.time - st.here > 4 },
    wait(6, { goal: 'The county will take it from here', tip: 'Every box in it is evidence now', enter: G => { G.radio('Police Chief', 'Good work. Somebody is putting new dates on old bottles, and they jog. We are close.'); G.after(1, () => G.fade(() => { X.o.visible = tow.visible = false; G.inc.cars = []; })); } })],
    report: () => { finished('bb5p'); return { title: 'The driver got away. The truck did not.', rows: [['Photographs', `${done(shots)} of ${shots.length}`], ['Followed the right prints', st.fork1 ? 'Yes' : 'Took the dog walker’s first'], ['Boxes in evidence', `${st.got} of 3`], ['The truck', 'Towed to the county'], rows()], note: nextNote('police') + ' ' + NOTE }; } };
}

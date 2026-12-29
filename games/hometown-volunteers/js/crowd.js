// People at an emergency. Some freeze, some film, some run in circles, one tries to go back in, and one is truly useful.
import * as THREE from 'three';
import { damp, wrapAngle } from './util.js';
import { drop } from './smoke.js';
import { crosses, curb, edge, free } from './safe.js';
const V3 = THREE.Vector3, UP = new V3(0, 1, 0), pick = L => L[Math.floor(Math.random() * L.length)];
const SAY = {
  fret: ['Oh no oh no oh no. Is everybody out? Who do I call? I called you. You are HERE. Okay. Okay.', 'I left one candle in one window in 1998 and I have not relaxed since!', 'My hands will not stop shaking. Tell me what to do. Give me a job!'],
  calm: ['Okay. In through the nose. I am all right now. You go do your thing.', 'Better. Thank you. I will stand right here and not touch anything.'],
  film: ['I am live right now. Say hi to eleven people. One of them is my mom.', 'I got the whole thing on video. Well, my thumb did.', 'Is it all right if I stand here? I am not in the way? Good. This is my good side.'],
  point: ['Over there! I saw the whole thing!', 'I called 911. They told me to stay back and wave you in, so that is what I am doing.'],
  help: ['I have got the road. I will hold the cars back until you say so.', 'I counted heads. Everybody I know about is standing right here.', 'I will keep these folks across the way. You worry about that.'],
  odd: ['I knew this would happen. The birds have been facing north all week.', 'I am not saying it was a ghost. I am saying ask the ghost.', 'My knee told me about this at breakfast. Nobody listens to my knee.'],
  back: ['Okay, backing up.', 'Sorry! Moving back.', 'You got it. Do your thing.', 'Yes, of course. I am out of your way.'],
  later: ['Oh! Sorry. I will get out of your way.', 'Right. You are busy. I will stand back here.', 'No problem. Go, go.'],
  bolt: ['My wallet is in my truck and my truck is RIGHT there!', 'I just need one thing! It will take two seconds!', 'My casserole is over there! It is a family dish!']
};
const ROLES = ['point', 'fret', 'film', 'help', 'bolt', 'odd']; let phone;
const props = {
  fret: p => (g, fw, rt) => { const h = g.p('head'); for (const s of 'LR') { const e = s === 'L' ? 1 : -1; g.grips[s] = 'flat'; g.grab(s, h.clone().addScaledVector(rt, -e * .105).addScaledVector(UP, .07 + Math.sin(p.t * 6 + e) * .008), fw.clone().negate().addScaledVector(UP, .35).normalize(), rt.clone().multiplyScalar(e), 1, rt.clone().multiplyScalar(-e).addScaledVector(UP, -.2)); } },
  film: p => (g, fw, rt) => { const q = g.p('head').clone().addScaledVector(fw, .36).addScaledVector(UP, -.05).addScaledVector(rt, .05); g.grips.R = 'box'; g.grab('R', q.clone().addScaledVector(UP, -.05), UP.clone(), rt.clone().negate().addScaledVector(fw, .3).normalize(), 1); p.phone.position.copy(q); p.phone.rotation.set(0, p.yaw, 0); },
  help: p => (g, fw, rt) => { const s = Math.sin(p.t * 1.6); for (const k of 'LR') { const e = k === 'L' ? 1 : -1, c = g.p('chest').clone().addScaledVector(UP, .12 + s * .05 * e).addScaledVector(rt, -e * .46).addScaledVector(fw, .28); g.grips[k] = 'flat'; g.grab(k, c, rt.clone().multiplyScalar(e).addScaledVector(UP, .3).normalize(), fw.clone(), 1); } }
};
// Someone who might run back in starts on the lawn on the same side as the house, so they never run across the road.
function lawn(G) { const T = G.town, B = G.inc.B, n = B.front?.n; if (!n || !B.r) return null; const a0 = Math.atan2(n[0], n[2]); for (const R of [B.r + 14, B.r + 12.5]) for (const a of [.3, -.3, .6, -.6, .9, -.9, 1.2, -1.2, 1.6, -1.6]) { const s = Math.sin(a0 + a), c = Math.cos(a0 + a), x = B.c[0] + s * R, z = B.c[1] + c * R; if (free(T, x, z, .4, .8) && !crosses(T, x, z, B.c[0] + s * (B.r + 8), B.c[1] + c * (B.r + 8)) && !G.life.cast.some(o => o.on && Math.hypot(o.x - x, o.z - z) < 1)) return [x, z]; } return null; }
export function join(G, p, k) { // someone steps into the crowd
  let r = p.folk?.kid ? 'point' : ROLES[k % ROLES.length]; const L = r === 'bolt' ? lawn(G) : null; if (r === 'bolt') { if (L) p.place(...L, p.yaw); else r = 'film'; } const hq = curb(G.town, p.x, p.z), home = [hq.x, hq.z]; p.crowd = { r, home, k, t: 2 + Math.random() * 3, till: 14 + Math.random() * 8, n: Math.random() * 2 | 0 }; p.beckon = p.wave = r === 'point'; drop(p); if (r === 'film') { if (!p.phone) { phone ||= [new THREE.BoxGeometry(.074, .152, .009), new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: .25, metalness: .4 })]; p.phone = new THREE.Mesh(...phone); p.phone.castShadow = true; G.scene.add(p.phone); } } p.prop = props[r]?.(p) || null; if (p.phone) p.phone.visible = r === 'film';
}
export function leave(p) { if (!p.crowd) return; p.crowd = null; drop(p); p.prop = null; p.wave = p.beckon = false; if (p.phone) p.phone.visible = false; }
export function busy(p) { return p.crowd?.r === 'bolt' && p.crowd.out; }
export function act(G, p, dt, me) { // one bystander, one frame; answers where they face
  const c = p.crowd, I = G.inc.B, dx = I.c[0] - p.x, dz = I.c[1] - p.z, D = Math.hypot(dx, dz) || 1, face = Math.atan2(dx, dz), md = me ? Math.hypot(me.x - p.x, me.z - p.z) : 99; c.t -= dt; let to = null, sp = 0, yaw = face; const talk = p.said > G.time;
  if (c.r === 'fret' && !c.calm && !talk) { if (c.t < 0) { c.t = 1.2 + Math.random() * 1.6; const s = c.s = -(c.s || 1), nx = -dz / D, nz = dx / D; c.to = [c.home[0] + nx * s * (1.8 + Math.random() * 1.6), c.home[1] + nz * s * (1.8 + Math.random())]; if (!free(G.town, ...c.to) || crosses(G.town, ...c.home, ...c.to)) c.to = c.home; } to = c.to; sp = 2.6; }
  if (c.r === 'bolt' && !c.calm) { c.till -= dt; if (!c.out && c.till < 0 && me && !G.call?.over) { c.out = true; const R = I.r + 9; c.to = [I.c[0] - dx / D * R, I.c[1] - dz / D * R]; G.sayNow(p.folk.n, SAY.bolt[c.n % 3]); if (!G.boltTold) { G.boltTold = 1; G.after(1.5, () => G.hint('Someone is walking into danger. Go to them and send them back')); } } if (c.out) { to = c.to; sp = 1.5; } }
  if (c.back) { to = c.home; sp = 1.9; if (Math.hypot(c.home[0] - p.x, c.home[1] - p.z) < .5) { c.back = false; } }
  if (c.r === 'point') { const w = !talk && md > 6 && !c.calm; if (w !== !!p.wave) p.wave = p.beckon = w; if (me && md > 4) yaw = md > 6 ? Math.atan2(me.x - p.x, me.z - p.z) : face; }
  if (c.r === 'help') yaw = face + Math.PI; if (talk && me) yaw = Math.atan2(me.x - p.x, me.z - p.z);
  let v = 0; if (to) { const tx = to[0] - p.x, tz = to[1] - p.z, l = Math.hypot(tx, tz); if (l > .35) { v = Math.min(sp, l * 2); p.vx = damp(p.vx, tx / l * v, 5, dt); p.vz = damp(p.vz, tz / l * v, 5, dt); yaw = Math.atan2(tx, tz); } } if (!v) { p.vx = damp(p.vx, 0, 8, dt); p.vz = damp(p.vz, 0, 8, dt); } const q = { x: p.x + p.vx * dt, z: p.z + p.vz * dt }; if (!c.out && !c.back) G.town.offRoad(q, .5); G.town.pushOut(q, .3); G.eng.pushOut(q, .45); p.x = q.x; p.z = q.z; p.yaw += wrapAngle(yaw - p.yaw) * (1 - Math.exp(-dt * 6)); p.watch = talk && me ? { x: me.x, z: me.z } : { x: I.c[0], z: I.c[1] };
}
export const label = p => busy(p) ? 'Send them back' : p.crowd.r === 'fret' && !p.crowd.calm ? 'Calm them down' : 'Talk to ' + p.folk.n.split(/,? /)[0];
export function talk(G, p) { const c = p.crowd; let t; p.said = G.time + 5; if (busy(p)) { c.out = false; c.calm = c.back = true; p.said = G.time + 1; G.stats.kept = (G.stats.kept || 0) + 1; t = pick(['You are right. You are right! I am going.', 'Fine! But if it melts, I am telling everyone.']); G.hint('Good. Nobody goes back in for things. Give people one clear job, like watching the road'); } else if (c.r === 'fret' && !c.calm) { if (c.asked) { c.calm = true; p.prop = null; G.stats.kept = (G.stats.kept || 0) + 1; t = pick(SAY.calm); G.hint('Slow voice, simple words, one small job. That is how you settle a scared person'); } else { c.asked = 1; t = SAY.fret[c.n++ % 3]; } } else t = SAY[c.calm ? 'calm' : c.r][c.n++ % SAY[c.calm ? 'calm' : c.r].length]; G.radioQ = []; G.sayNow(p.folk.n, t); }
export const marks = cast => cast.filter(p => p.on && p.crowd && busy(p)).map(p => ({ x: p.x, z: p.z, y: 2.1, t: 'Keep back', c: '#ffb020' }));

// ---------- "Back up, please" and "I can't talk now" ----------
// Only for people who are just standing around, and the bystander on a medical call once they have stepped aside for you.
// Anybody a story needs you to talk to is not in these lists, so they never get sent off.
const YOU = { many: ['Folks, please back up and give us room to work.', 'Everybody back, please. We need this space clear.'], one: ['I need you to back up, please.', 'Back up for me, please. A little farther. Thank you.'], busy: ['I can not talk right now. Please step back.', 'Not now, please. We are working. Step back for me.'] };
// Are you working a scene? On an ordinary shift or patrol that is only while you have a car stopped.
export const scene = G => !!G.call && !G.call.over && !G.aside && (G.call.roam || G.call.id === 'patrol' ? !!G.pd.S?.at : true);
// What everybody should be kept away from: the patient, the stopped car, or the building.
function heart(G) { const m = G.me, L = [G.patient, G.pd.S?.win, { x: G.inc.B.c[0], z: G.inc.B.c[1] }]; return L.find(q => q && Math.hypot(q.x - m.x, q.z - m.z) < 60) || m; }
export function listeners(G, cast) { // who would hear you: right beside you, or a little way off in front
  if (!scene(G) || G.state !== 'foot' || G.room || G.pd.talk || G.fading) return { all: [], one: null }; const m = G.me, L = [...cast.filter(p => p.on), ...(G.cast || []).filter(p => p.name === 'Bystander' && p.gone && !p.route)].filter(p => !p.gave && !p.leap && !p.busy).map(p => [Math.hypot(p.x - m.x, p.z - m.z), p]).filter(([d, p]) => d < 3.2 || d < 8 && Math.abs(wrapAngle(Math.atan2(p.x - m.x, p.z - m.z) - G.yaw)) < 1).sort((a, b) => a[0] - b[0]); return { all: L.map(q => q[1]), one: L[0]?.[0] < 3.6 ? L[0][1] : null };
}
// A good place farther from you and from the work, on the same side of the road, with a clear way to it.
function spot(G, p, far) {
  const T = G.town, m = G.me, F = heart(G), d0 = Math.hypot(p.x - m.x, p.z - m.z), f0 = Math.hypot(p.x - F.x, p.z - F.z), ux = (p.x - m.x) / (d0 || 1) + (p.x - F.x) / (f0 || 1), uz = (p.z - m.z) / (d0 || 1) + (p.z - F.z) / (f0 || 1), a0 = Math.atan2(ux, uz), V = [G.eng, ...G.others, ...G.aid.units.map(u => u.e)].filter(e => e?.o?.visible), hit = (x, z, r) => V.some(e => e.inside(x, z, r)); let best = null, bs = 1e9;
  for (const d of far) for (const a of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.5, -1.5]) {
    const q = curb(T, p.x + Math.sin(a0 + a) * d, p.z + Math.cos(a0 + a) * d, { far: 3 }), l = Math.hypot(q.x - p.x, q.z - p.z), k = Math.abs(l - far[0]) + Math.abs(a) * 1.5; if (k >= bs || l < 2 || l > far[0] + 3 || edge(T, q.x, q.z) < .3 || !free(T, q.x, q.z) || hit(q.x, q.z, .6) || Math.hypot(q.x - m.x, q.z - m.z) < d0 + 1.8 || Math.hypot(q.x - F.x, q.z - F.z) < f0 + .5 || crosses(T, p.x, p.z, q.x, q.z)) continue;
    if (G.life.cast.some(o => o !== p && o.on && Math.hypot((o.gave?.to[0] ?? o.x) - q.x, (o.gave?.to[1] ?? o.z) - q.z) < 1.1)) continue; let ok = true; const n = Math.ceil(l / .6); for (let i = 1; i < n && ok; i++) { const x = p.x + (q.x - p.x) * i / n, z = p.z + (q.z - p.z) * i / n; ok = free(T, x, z, .3, 0) && !hit(x, z, .3); } if (ok) { bs = k; best = [q.x, q.z]; }
  }
  return best;
}
// Hands come up, palms out, then go back down.
const okay = p => (g, fw, rt) => { const t = p.gave?.t ?? 9, w = Math.min(1, Math.max(0, t * 5)) * Math.min(1, Math.max(0, (1.7 - t) * 3)); if (w < .02) return; for (const k of 'LR') { const e = k === 'L' ? 1 : -1; g.grips[k] = 'flat'; g.grab(k, g.p('chest').clone().addScaledVector(UP, .02).addScaledVector(rt, -e * .26).addScaledVector(fw, .3), UP.clone().addScaledVector(fw, .25).normalize(), fw.clone(), w); } };
export function sendBack(G, L, busyNow) {
  if (!L.length || G.time - (G.shooT ?? -9) < .8) return; G.shooT = G.time; const run = L.find(busy);
  L.forEach((p, i) => { const to = spot(G, p, busyNow ? [4.5, 3.6, 6, 2.8] : [8, 6.5, 5, 3.8, 2.8]) || [p.x, p.z]; G.stats.kept = (G.stats.kept || 0) + 1; if (!p.folk) { // the one from the story walks there the way story people do
      p.gave = { to }; p.act = 'talk'; p.route = [to]; const F = heart(G); p.home = Math.atan2(F.x - to[0], F.z - to[1]); return; } leave(p); G.life.give(p, 'gawk'); p.walk = null; p.act = p.rest = null; p.ask = 0; p.hi = 0; p.said = 0; p.home0 = null; p.gave = { t: -i * .22, to, from: [p.x, p.z] }; p.prop = okay(p); });
  // Words only when the air is clear, so a warning on the radio is never cut off.
  if (G.radioQ?.length || document.getElementById('radio').classList.contains('on')) return G.hint(L.length > 1 ? 'They heard you. They are backing up' : 'They heard you and are backing up', 3); G.sayNow('You', pick(YOU[busyNow ? 'busy' : L.length > 1 ? 'many' : 'one'])); G.radio((run || L[0]).folk?.n || 'Bystander', pick(run ? ['You are right. You are right! I am going.', 'Fine! But if it melts, I am telling everyone.'] : SAY[busyNow ? 'later' : 'back']));
}
export function giveRoom(G, p, dt, me) { // a few steps backward facing you, then they turn, walk off, and watch from there
  const c = p.gave, F = heart(G), dx = c.to[0] - p.x, dz = c.to[1] - p.z, l = Math.hypot(dx, dz); c.t += dt; p.wave = false; let v = 0, yaw = Math.atan2(F.x - p.x, F.z - p.z); p.watch = c.t < 2.2 && me ? { x: me.x, z: me.z } : { x: F.x, z: F.z };
  if (!c.done && c.t > .35) { if (l < .3 || c.t > 16) { c.done = true; p.prop = null; p.spot = { id: 'aside' + p.i, x: p.x, z: p.z, yaw, act: 'gawk' }; } else { const back = c.t < 1.7; v = Math.min(back ? .85 : 1.45, l * 2); yaw = Math.atan2(dx, dz) + (back ? Math.PI : 0); } } else if (!c.done && me) yaw = Math.atan2(me.x - p.x, me.z - p.z);
  p.vx = damp(p.vx, v ? dx / l * v : 0, 6, dt); p.vz = damp(p.vz, v ? dz / l * v : 0, 6, dt); if (v || Math.hypot(p.vx, p.vz) > .02) { const q = { x: p.x + p.vx * dt, z: p.z + p.vz * dt }; G.town.offRoad(q, .3); G.town.pushOut(q, .3); G.eng.pushOut(q, .45); p.x = q.x; p.z = q.z; } p.yaw += wrapAngle(yaw - p.yaw) * (1 - Math.exp(-dt * 5));
}

// Whoever is talking in front of you gets a living face: the mouth follows the words, the eyes blink and meet yours, and skin and hair get their close-up finish.
// Only one person at a time is moving, and the last three are kept, because each face costs pictures and points.
import * as THREE from 'three';
import { Face } from './face.js';
import { closeup } from './closeup.js';
import { clamp, wrapAngle } from './util.js';
const kept = [], f = new THREE.Vector3(), MAX = 3; let now = null, text = '';
const PARTS = ['face', 'lash', 'brow', 'beard'];

function wake(p) {
  let k = kept.find(q => q.p === p); if (k && k.part === p.part) { kept.splice(kept.indexOf(k), 1); kept.push(k); return k; } if (k) kept.splice(kept.indexOf(k), 1); // new clothes, new face
  const T = p.part; if (!T?.eyes || !T.face?.isSkinnedMesh || !T.face.visible) return null; const young = p.S.tall < .85; if (!young) closeup(p, true); k = { p, part: T, was: Object.fromEntries(PARTS.filter(n => T[n]).map(n => [n, T[n].geometry])), skin: T.face.material, eye: [T.eyes.geometry, T.eyes.material] }; k.face = new Face(p); if (young) T.face.material = k.skin; kept.push(k); // a child has no lines or pores to show
  while (kept.length > MAX) sleep(kept.shift(), true); return k;
}
function sleep(k, gone) {
  const T = k.part, F = k.face; F.v.fill(0); F.say = 0; for (const q of F.shown) q.morphTargetInfluences.fill(0); if (!gone) { if (k.p.part === T) { F.eyes.show(false); T.eyes.visible = !k.p.fp; } return; }
  F.dispose(); [T.eyes.geometry, T.eyes.material] = k.eye; T.eyes.visible = !k.p.fp; T.face.material = k.skin; for (const n in k.was) { T[n].geometry = k.was[n]; T[n].updateMorphTargets(); }
}
/** Call once a frame. */
export function speaking(G, dt) {
  const T = G.pd?.talk, c = G.cam?.position; let p = null;
  if (T && c && !/Chief|Dispatch|^You\b/.test(T.who || '') && G.state === 'foot') { p = G.voice?.body?.(T.who) || null; if (!p && G.facing && (T.who === G.facing.name || T.who === G.facing.folk?.n)) p = G.facing; if (p && (p.moving || p.runner || p === G.home?.carolyn?.p || !p.root?.visible || !p.rig || Math.hypot(p.x - c.x, p.z - c.z) > 5)) p = null; }
  if (now && now.p !== p) { sleep(now); now = null; text = ''; } if (!p) return;
  if (!now || now.part !== p.part) { now = wake(p); if (!now) return; now.face.eyes.show(true); now.part.eyes.visible = false; text = ''; }
  const F = now.face, sick = p === G.patient?.p; if (T.text !== text) { text = T.text; F.talk(text); } F.mood.frown = sick ? .35 : 0; F.mood.smile = sick ? 0 : p.S.tall < .85 ? 0 : p.folk ? .18 : 0;
  const h = p.eye, a = wrapAngle(Math.atan2(c.x - h.x, c.z - h.z) - (f.set(0, 0, 1).applyQuaternion(p.rig.w('head')), Math.atan2(f.x, f.z))); F.look.x = clamp(a, -.5, .5); F.look.y = clamp((c.y - h.y) / 1.4, -.3, .3) * .6; F.update(dt);
}

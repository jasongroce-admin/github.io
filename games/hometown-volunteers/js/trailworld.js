// The trail as a place of its own. Built when you walk in, thrown away when you walk out. Loaded on the first visit only.
import * as THREE from 'three';
import { shared } from './materials.js';
import { clamp, damp, LITE } from './util.js';
import { dry } from './weather.js';
import { WX } from './wx.js';
import { CREEK, floorAt, ground, LEN, makeGrass, makeGround, onDeck, SPAN, toS, X0 } from './trailground.js';
import { buildWood, makeAir } from './trailwood.js';
import { Bin } from './wildlife.js';
import { KINDS, NOTES, Scenes } from './trailscenes.js';
import { Ear } from './trailear.js';
export { KINDS, LEN, NOTES, toS, X0 };
// Lifted a little, so the creek bed stays above the flat floor that the rest of the game stands on.
export const LIFT = 1.6;
export const BENCHES = [[17, -3.4, 0], [108, 3.5, Math.PI], [268, 3.5, Math.PI], [LEN - 3, -3.3, 0]];

export async function makeTrail(G, say) {
  const snow = !!WX.snow, bin = new Bin(), o = new THREE.Group(), breathe = () => new Promise(r => setTimeout(r, 0)), tick = async k => { say(k); await breathe(); }; o.position.set(X0, LIFT, 0); o.visible = false; G.scene.add(o); const W = { o, bin }, S = G.town.S;
  try {
    await tick(.05); o.add(makeGround(bin, S, G.noise)); await tick(.1); W.grass = snow ? null : makeGrass(bin, shared.uTime); if (W.grass) o.add(W.grass); const wood = await buildWood(bin, o, S, shared.uTime, tick, { snow }); W.solid = wood.solid; W.far = wood.far; W.air = makeAir(bin, shared.uTime, S); if (snow) W.air = []; for (const a of W.air) o.add(a); W.scenes = new Scenes(G, bin, o); await W.scenes.build(tick, snow); for (const q of W.scenes.L) for (const b of q.bs) dry(b.root);
  } catch (e) { o.removeFromParent(); bin.empty(); throw e; }
  const cells = new Map(); for (const q of W.solid) for (let i = -1; i <= 1; i++) { const k = Math.floor(q.s / 8) + i; (cells.get(k) || cells.set(k, []).get(k)).push(q); } const near = s => cells.get(Math.floor(s / 8)) || [];
  W.ear = new Ear(G); W.floor = (x, z) => LIFT + floorAt(toS(x), z);
  // Keeps you on the trail and out of trunks, benches and the creek. The bridge has rails.
  W.push = (p, r) => {
    let s = toS(p.x), a = p.z; for (const q of near(s)) { const ds = s - q.s, da = a - q.a, d = Math.hypot(ds, da), m = q.r + r; if (d < m && d > 1e-4) { s = q.s + ds / d * m; a = q.a + da / d * m; } }
    const e = Math.abs(s - CREEK) - SPAN; if (e < .1) { if (Math.abs(a) < 1.9) a = clamp(a, -1.08, 1.08); else s = CREEK + Math.sign(s - CREEK || 1) * (SPAN + .1); } a = clamp(a, -7.4, 7.4); s = clamp(s, -3, LEN + 3.4); p.x = X0 - s; p.z = a;
  };
  W.blocked = (x, z, y) => { const s = toS(x); y -= LIFT; if (Math.abs(z) > 11.5 || y < ground(s, z) + .12) return true; for (const q of near(s)) if (y < (q.low ?? 9) && (q.s - s) ** 2 + (q.a - z) ** 2 < (q.r + .16) ** 2) return true; return false; };
  W.update = (dt, P) => {
    W.scenes.update(dt, P); W.ear.update(dt, P); W.grass?.userData.at(P.s, P.a, P.s, P.a, !P.seat); for (const q of W.far) q.visible = Math.abs(P.s - q.userData.mid) < q.userData.far; const c = G.cam.position; for (const q of W.air) { q.userData.u.uO.value.set(c.x, c.y, c.z); q.visible = P.s > 20 && P.s < LEN + 8; q.userData.u.uOn.value = damp(q.userData.u.uOn.value, WX.rain ? .25 : clamp((P.s - 24) / 20), 2, dt); }
  };
  W.end = () => { W.ear.stop(); o.removeFromParent(); bin.empty(); };
  return W;
}
void onDeck; void LITE;

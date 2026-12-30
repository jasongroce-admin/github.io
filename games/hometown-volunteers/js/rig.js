// Know your engine: the pump panel up close, then fetch gear from the right compartment. Also the roll-up doors on any call.
import * as THREE from 'three';
import { Quiet } from './incident.js';
import { BINS, PANEL, PARTS } from './engine17.js';
import { dist, k, wait } from './steps.js';
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };

export const RIG_LEVEL = { id: 'rig', role: 'fire', kind: 'Training 9', name: 'Know your engine', does: 'Find the gauges and hose connections on Engine 17-1, then fetch tools from the right door.' };

// What is behind each door, in a few words. s: 1 driver side, -1 passenger side.
const HOLDS = { 'front1': 'Nozzles, adapters and rolled hose', 'mid1': 'Air packs', 'rear1': 'Saw, fuel and cones', 'front-1': 'Medical bags and the AED', 'mid-1': 'Pike poles, axes, bars and shovels', 'rear-1': 'Fan, lights and cord' };
const WANT = [['pike pole', 'mid', -1, 'I need to open a ceiling.'], ['medical bag', 'front', -1, 'Somebody twisted an ankle.'], ['air pack', 'mid', 1, 'You are going in smoke.'], ['fan', 'rear', -1, 'Let us clear this smoke out.'], ['nozzle', 'front', 1, 'This one is dripping.'], ['saw', 'rear', 1, 'There is a tree across the road.']];

// The six doors on the truck. They roll up when you ask and drop shut when it drives off.
export class Doors {
  constructor(e) { this.e = e; this.on = {}; this.t = {}; this.all = BINS.flatMap(b => [1, -1].map(s => ({ id: b.id, s, key: b.id + s, z: (b.z[0] + b.z[1]) / 2 }))); }
  at(b, out = 1.95) { return this.e.local(b.s * out, 0, b.z); }
  near(m) { let r = null, d = 1.05; for (const b of this.all) { const p = this.at(b), q = Math.hypot(p.x - m.x, p.z - m.z); if (q < d) { d = q; r = b; } } return r; }
  flip(G, b) { this.on[b.key] = !this.on[b.key]; G.sound.tone(190, .22, 0, .05, 'sawtooth'); G.sound.tone(130, .2, .16, .04, 'sawtooth'); return this.on[b.key]; }
  shut() { for (const b of this.all) { this.on[b.key] = false; if (this.t[b.key]) { this.t[b.key] = 0; this.e.o.userData.doors(0, b.s, b.id); } } }
  tick(dt) { if (Math.abs(this.e.v) > .8) return this.shut(); for (const b of this.all) { const t = this.t[b.key] || 0, w = this.on[b.key] ? 1 : 0; if (t === w) continue; const n = t < w ? Math.min(w, t + dt / .8) : Math.max(w, t - dt / .8); this.t[b.key] = n; this.e.o.userData.doors(n, b.s, b.id); } }
}
export const doorsOf = e => e?.o.userData.doors && e.o.userData.bins ? e.bins ||= new Doors(e) : null;
export function openDoor(G, m) { const D = doorsOf(G.eng), b = D?.near(m); if (!b) return null; return [() => { if (D.flip(G, b)) G.hint(HOLDS[b.key]); }, D.on[b.key] ? 'Shut this door' : 'Open this door']; }

// ---------- the pump panel, one thing at a time ----------
const ORDER = ['tank', 'suction', 'master', 'cross1', 'out3', 'intake'];
function panel(G, done) {
  const e = G.eng, L = ORDER.map(id => PANEL.find(q => q.id === id)), root = document.getElementById('board'), box = el('div', 'bd bay'), h = el('h2'), p = el('p'), row = el('div', 'picks'), tag = el('div', 'part'), ring = el('i', 'ring'), was = G.state, C = G.cam, fov = C.fov, me = G.me.root.visible, R = G.renderer, V = a => e.body.localToWorld(new THREE.Vector3(...a));
  G.state = 'card'; document.exitPointerLock?.(); G.me.root.visible = false; document.body.dataset.bay = 1; let raf, i = 0, ok = 0, miss = 0, mode = 'find', T = 0, zoom = 0, last = performance.now(), over = false; const from = C.position.clone(), look0 = new THREE.Vector3(0, 0, -1).applyQuaternion(C.quaternion).add(from), eye = new THREE.Vector3(), aim = new THREE.Vector3(), Q = () => L[Math.min(i, L.length - 1)];
  const spot = a => { const v = V(a).project(C); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, btn = (t, f, c = '') => { const b = el('button', c, t); b.onclick = f; row.append(b); };
  const find = () => { mode = 'find'; miss = 0; tag.hidden = ring.hidden = true; h.textContent = 'Tap the ' + Q().name.toLowerCase(); p.textContent = Q().find; row.replaceChildren(); btn('Show me', () => { miss = 9; ring.hidden = false; }); };
  const close = () => { if (over) return; over = true; cancelAnimationFrame(raf); root.classList.remove('see'); delete document.body.dataset.bay; root.onclick = null; root.hidden = true; root.replaceChildren(); G.me.root.visible = me; C.fov = fov; C.updateProjectionMatrix(); G.state = was; G.board = null; };
  const next = () => { if (++i < L.length) return find(); close(); done(ok, L.length); };
  const found = first => { if (mode !== 'find') return; mode = 'told'; ring.hidden = tag.hidden = true; if (first) ok++; G.sound.tone(990, .1); G.sound.tone(1320, .12, .08, .05); h.textContent = Q().name; p.textContent = Q().why; row.replaceChildren(); btn(i + 1 < L.length ? 'Next' : 'Done', next, 'main'); };
  const tap = (x, y) => { if (mode !== 'find') return; let b = null, bd = Math.max(46, Math.min(innerWidth, innerHeight) * .11); for (const q of [...L.map(q => [q.name, q.at, q === Q()]), ...PARTS.map(q => [q[0], q[1], false])]) { const [X, Y] = spot(q[1]), d = Math.hypot(X - x, Y - y) * (q[2] ? .75 : 1); if (d < bd) { bd = d; b = q; } } if (!b) return; if (b[2]) return found(!miss); miss++; const [X, Y] = spot(b[1]); tag.textContent = b[0].replace(/\.?$/, '.'); tag.hidden = false; tag.style.left = Math.max(120, Math.min(innerWidth - 120, X)) + 'px'; tag.style.top = Math.max(90, Y) + 'px'; G.sound.tone(330, .08, 0, .06); if (miss > 1) ring.hidden = false; };
  const step = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt; zoom += ((mode === 'told' ? 1 : 0) - zoom) * (1 - Math.exp(-dt * 5)); const tall = innerHeight > innerWidth, s = Math.min(1, T / 1.1), g = s * s * (3 - 2 * s), a = Q().at; eye.copy(V(tall ? [4.05, 1.75, .70] : [3.15, 1.62, .80])).lerp(V([a[0] + 1.05, a[1] + .18, a[2] + .14]), zoom); aim.copy(V(tall ? [1.2, 1.62, .70] : [1.2, 1.40, .80])).lerp(V(a), zoom); C.position.copy(from).lerp(eye, g); C.fov = tall ? 52 : 46; C.updateProjectionMatrix(); C.lookAt(look0.clone().lerp(aim, g)); C.updateMatrixWorld(); e.o.updateMatrixWorld(true); R.waiting = 0; R.firstUses = 6; G.picture(); if (!ring.hidden && mode === 'find') { const [X, Y] = spot(a); ring.style.left = X + 'px'; ring.style.top = Y + 'px'; } }, draw = () => { raf = requestAnimationFrame(draw); step(performance.now()); };
  box.append(h, p, row); root.classList.add('see'); root.replaceChildren(box, tag, ring); root.hidden = false; root.onclick = ev => { if (ev.target === root) tap(ev.clientX, ev.clientY); }; find(); if (new URLSearchParams(location.search).has('still')) T = 9; else draw();
  G.board = { opts: [['Next', true]], tap, step, spot, at: () => Q().at, get mode() { return mode; }, pick() { mode === 'find' ? found(true) : row.children[0].click(); }, next() { }, close };
}

export function rig(G) {
  const e = G.eng, st = { ok: 0, n: 0 }; G.setIncident(new Quiet(G, 50, -10)); e.place(49, 1.6, 0); e.sync(0); e.o.updateMatrixWorld(true); e.lights = e.siren = false; const D = doorsOf(e), pole = WANT[0], L = [pole, ...WANT.slice(1).map(q => [G.rnd(), q]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(q => q[1])], here = () => e.local(2.1, 0, .7);
  const fetch = (w, n) => ({ foot: 1, goal: `Bring the ${w[0]}`, tip: k('Walk around the truck, read the doors, press [E]', 'Walk around the truck, read the doors, tap Open'), enter: (G, c) => { D.shut(); c.miss = 0; c.t = 0; G.radio('Fire Chief', w[3]); }, prog: () => n / L.length,
    acts: (G, c) => c.ok ? [] : D.all.map(b => { const p = D.at(b); return [p.x, p.z, .95, 'Open this door', () => { if (D.on[b.key]) return; D.flip(G, b); if (b.id === w[1] && b.s === w[2]) { c.ok = 1; st.n++; if (!c.miss) st.ok++; G.sound.tone(990, .1); G.sound.tone(1320, .14, .09, .06); G.hint(`Got the ${w[0]}. ${HOLDS[b.key]} live here.`, 4); } else { c.miss++; G.sound.tone(330, .1, 0, .06); G.hint(`${HOLDS[b.key]}. Not here`, 3); } }]; }).filter((_, i) => !D.on[D.all[i].key]),
    tick: (G, dt, c) => { if (!c.ok && c.miss > 2 && !c.told) { c.told = 1; G.hint(`Try the ${w[2] > 0 ? 'driver' : 'passenger'} side`, 5); } if (c.ok) c.t += dt; return c.t > 2; } });
  const S = [{ foot: 1, goal: 'Go to the pump panel', tip: k('Behind the driver door. Press [E]', 'Behind the driver door. Tap the button'), enter: G => G.radio('Fire Chief', 'Learn this truck now, not at a fire.'), at: () => { const p = here(); return { x: p.x, z: p.z, y: 1.9, t: 'Pump panel', c: '#ffd21f' }; }, acts: (G, c) => { const p = here(); return c.on ? [] : [[p.x, p.z, 1.3, 'Look at the panel', () => { c.on = 1; panel(G, (ok, n) => { st.panel = [ok, n]; }); }]]; }, tick: () => !!st.panel }, ...L.map(fetch), wait(2, { foot: 1, goal: 'You know your engine', tip: '' })];
  return { mode: 'foot', foot: 1, S, start: e.local(3.6, 0, 5.4), report: () => { const [a, b] = st.panel || [0, 6], p = Math.round((a + st.ok) / (b + L.length) * 100); return { title: p > 90 ? 'You could run that panel in the dark.' : p > 60 ? 'Good start. Walk around it again tomorrow.' : 'Do that one again. It gets easy fast.', rows: [['Found on the panel', `${a} of ${b}`], ['Right door first try', `${st.ok} of ${L.length}`], ['Score', p + '%']], note: 'Every engine is laid out a little differently. Learn the one you will really ride.' }; } };
}

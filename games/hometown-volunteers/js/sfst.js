// The three roadside sobriety tests, up close, and the paper that goes with the prisoner.
// Setup, wording, clues and decision points follow the NHTSA student manual and the CHP test sheet.
// Clues are only counted when the player marks them. The tests are never "passed" or "failed".
import * as THREE from 'three';
import { clamp, damp, lerp, wrapAngle } from './util.js';
import { H } from './human.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), $ = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; }, box = () => document.getElementById('sfst'), ANKLE = .072;
const touch = () => document.documentElement.classList.contains('touch');

export const WALK = [['w1', 'Lost balance while listening'], ['w2', 'Started too soon'], ['w3', 'Stopped walking'], ['w4', 'Missed heel to toe'], ['w5', 'Stepped off the line'], ['w6', 'Raised arms'], ['w7', 'Bad turn'], ['w8', 'Wrong number of steps']];
export const LEG = [['o1', 'Swayed'], ['o2', 'Raised arms'], ['o3', 'Hopped'], ['o4', 'Put foot down']];

function panel(G, title, sub) {
  const el = box(), b = $('div', 'pn'), h = $('header'); h.append($('b', '', title), $('p', '', sub)); b.append(h); el.replaceChildren(b); el.hidden = false; document.exitPointerLock?.(); document.body.dataset.talk = document.body.dataset.sfst = '1'; document.getElementById('talk').hidden = true; G.pd.talk = { who: title, text: sub, opts: [], quiet: 1 };
  return { el, b, say: t => { h.lastChild.textContent = t; }, end() { el.hidden = true; el.replaceChildren(); G.focus = null; delete document.body.dataset.sfst; G.pd.close(); } };
}
// ---------- the body, posed by hand ----------
// f: {L:{x,z,y,yaw},R:{…}} in world space, plus lean and arms. Everything else keeps breathing on its own.
export function poser(p) {
  const st = { L: { x: 0, z: 0, y: 0, yaw: 0 }, R: { x: 0, z: 0, y: 0, yaw: 0 }, roll: 0, arms: 0, drop: 0, raise: 0 }, q = new THREE.Quaternion();
  p.stance = (g, fw, rt) => { if (st.roll) { g.turn('spine1', fw, st.roll * .6); g.turn('chest', fw, st.roll * .5); g.turn('head', fw, -st.roll * .5); } for (const s of 'LR') { const f = st[s]; q.setFromAxisAngle(UP, f.yaw); if (f.tip) q.premultiply(new THREE.Quaternion().setFromAxisAngle(rt, f.tip)); g.foot(s, new V3(f.x, ANKLE * p.S.tall + f.y, f.z), q.clone(), fw.clone().addScaledVector(rt, s === 'L' ? -.12 : .12)); const i = H.id['toe' + s]; g.W[i].copy(q); g.keep(i); } };
  p.prop = (g, fw, rt) => { const a = clamp(st.arms), C = g.p('chest'); if (st.cuffed) { for (const s of 'LR') { const e = s === 'L' ? -1 : 1; g.grips[s] = 'rest'; g.grab(s, g.p('hips').clone().addScaledVector(fw, -.17).addScaledVector(UP, .05).addScaledVector(rt, e * .045), UP.clone().addScaledVector(fw, .25).normalize(), rt.clone().multiplyScalar(e), 1); } return; } if (a > .02) for (const s of 'LR') { const e = s === 'L' ? -1 : 1, k = clamp(a * (1 + e * .15 * Math.sin(p.t * 5))); g.grips[s] = 'flat'; g.grab(s, C.clone().addScaledVector(rt, e * .58).addScaledVector(UP, -.16 + .06 * Math.sin(p.t * 6 + e)).addScaledVector(fw, .08), fw.clone(), new V3(0, -1, 0), k); } };
  return st;
}
export function unpose(p) { p.stance = p.prop = null; }
// Low screens put the panel on the right, so the person goes on the left. Everywhere else they go above it.
const low = () => innerHeight < 480 && innerWidth > innerHeight;
// What the panel leaves open, as shares of the screen, with its middle counted from the center of the picture.
// A browser can drop the first tap that comes right after a slide. A finger that went down and up on the same button counts as a press.
{ let down = null, got = 0, made = 0; const at = e => e.target.closest?.('#sfst button'), on = (n, f) => document.addEventListener(n, f, true);
  on('pointerdown', e => { down = e.pointerType === 'touch' ? at(e) : null; }); on('pointercancel', () => { down = null; });
  on('pointerup', e => { const b = down; down = null; if (!b || at(e) !== b) return; const t = got; setTimeout(() => { if (got === t && b.isConnected && !b.disabled) { made = performance.now(); b.click(); } }, 90); });
  on('click', e => { if (!e.isTrusted) return; got++; if (at(e) && performance.now() - made < 500) { e.stopPropagation(); e.preventDefault(); } }); }
// Every point is drawn lifted by the ground under it, measured from the ground under the camera. On a slope that moves a face
// by several inches, so anything that has to line up on the screen adds this.
const lift = (G, v) => { const T = G.town.terrain, c = G.focus?.pos || G.cam.position; return T ? T.h(v.x, v.z) - T.h(c.x, c.z) : 0; };
function open(ui) { const r = ui.b.getBoundingClientRect(), W = innerWidth, H = innerHeight, side = low() || ui.b.classList.contains('watch') && W > 860 && W >= H * 1.2, w = side ? Math.max(W * .3, r.left) : W, h = side ? H : Math.max(H * .3, r.top); return { w: w / W * .94, h: h / H * .92, x: w / W - 1, y: 1 - h / H }; }
// Aims the camera so a box always fits in the open part. l, r, b, t are how far it reaches from straight ahead, per meter of distance.
function fit(G, ui, f, fwd, right, [l, r, b, t], dt) {
  const o = open(ui), asp = innerWidth / innerHeight, v = Math.max((t - b) / 2 / o.h, (r - l) / 2 / (asp * o.w)), x = (l + r) / 2 - o.x * v * asp, y = (t + b) / 2 - o.y * v; f.fov = Math.atan(v) * 360 / Math.PI; f.ox = f.ox === undefined ? x : damp(f.ox, x, 5, dt); f.oy = f.oy === undefined ? y : damp(f.oy, y, 5, dt); f.look.copy(f.pos).add(fwd).addScaledVector(right, f.ox).addScaledVector(UP, f.oy);
}
// A camera that looks along the ground at a person this tall and this far to each side.
function stage(G, ui, x, z, dir, far, y, wide) { const pos = new V3(x + dir.x * far, y, z + dir.z * far), fwd = new V3(-dir.x, 0, -dir.z), right = new V3(-fwd.z, 0, fwd.x), f = G.focus = { pos, look: new V3(), fov: 45 }, d = far; const aim = dt => { pos.y = y + lift(G, { x: pos.x - dir.x * far, z: pos.z - dir.z * far }); fit(G, ui, f, fwd, right, [-wide / d, wide / d, (-.12 - y) / d, (1.95 - y) / d], dt); }; aim(0); return { f, aim, slide(nx, nz) { pos.x = nx + dir.x * far; pos.z = nz + dir.z * far; } }; }

// ---------- 1. the eyes ----------
// You hold the pen, and it goes where the mouse or finger goes. Once it is all the way out your arm stays there by itself,
// so the mouse is free to tap an eye that jerks.
// x runs from -1 to 1. Full out is about 57 degrees, as far as eyes go, so 45 degrees is a little short of it.
let taught = false; // the jerk is explained once, and again whenever it is asked for
const FULL = 1, D45 = Math.PI / 4 / FULL, HOLD = 4, FAR = .95, RISE = .028;
export function eyeTest(G, S, done) {
  const p = S.p, F = S.face, m = G.me, Q = S.d.sfst || {}, n = Q.hgn || 0, one = Q.one, odd = !!Q.pupils, bad = { L: n > 0 && one !== 'R', R: n > 0 && one !== 'L' }, any = n > 0, early = n > 5, up4 = !!Q.vgn, truth = [any, any, early], marks = [], ui = panel(G, 'Eye test', ''), pace = $('p', 'pace', ''), row = $('div', 'row'); ui.b.append(pace, row); ui.b.classList.add('slim');
  const was = { x: m.x, z: m.z, yaw: m.yaw, v3: G.view3 }, stop = new AbortController(), on = { L: 0, R: 0 }, saw = { L: 0, R: 0 };
  let step = -1, X = 0, Y = 0, x = 0, y = 0, dy = -.10, DY = 0, px = 0, v = 0, hold = 0, sides = {}, eye = 0, fast = 0, t = 0, over = false, keys = 0, held = 0, wrong = 0, rushed = false, edge = 0, parked = false, missed = false, ready = false, clickAt = 0, wait = 0, demo = null;
  const pen = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(.0048, .0048, .12, 18), new THREE.MeshPhysicalMaterial({ color: 0x1c2f6b, roughness: .25, clearcoat: 1 })), tip = new THREE.Mesh(new THREE.SphereGeometry(.0062, 18, 12), new THREE.MeshStandardMaterial({ color: 0xe9eef0, metalness: .35, roughness: .3 })), clip = new THREE.Mesh(new THREE.BoxGeometry(.002, .036, .003), tip.material); body.position.y = -.06; clip.position.set(0, -.028, -.0062); pen.add(body, tip, clip); G.scene.add(pen);
  const fw = new V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), lf = new V3(fw.z, 0, -fw.x), back = fw.clone().negate(), lids0 = F.mood.lids; F.mood.lids = lids0 * .35; F.eyes.pupils(odd && one !== 'R' ? .64 : .34, odd && one === 'R' ? .64 : .34); p.watch = null; p.pitch = 0; p.act = 'idle'; F.exact = F.stare = true; const off = ['glasses', 'hat'].map(k => p.part[k]).filter(q => q?.visible); for (const q of off) q.visible = false;
  m.place(p.x + fw.x * .74 - lf.x * .2, p.z + fw.z * .74 - lf.z * .2, p.yaw + Math.PI); G.yaw = m.yaw; G.pitch = 0; G.view3 = false; m.firstPerson(true); m.root.visible = true;
  const hb = p.S.J[H.id.head], world = s => F.eyes.c[s].clone().sub(hb).applyQuaternion(p.rig.w('head')).add(p.rig.p('head')).add(new V3(0, p.root.position.y, 0)), head = world('L').add(world('R')).multiplyScalar(.5);
  // "Keep your head still and follow the pen with your eyes only." The body may sway under it, but the head stays in one spot,
  // because an eye that jerks can only be seen on a head that does not move.
  const level = new THREE.Quaternion().setFromAxisAngle(UP, p.yaw), neck = F.eyes.c.L.clone().add(F.eyes.c.R).multiplyScalar(.5).sub(hb).applyQuaternion(level).negate().add(head);
  p.prop = g => { const i = H.id.head, k = clamp(t / .7), e = k * k * (3 - 2 * k); g.W[i].slerp(level, e); g.keep(i); g.redo(i); const d = neck.clone().sub(g.X[i]); d.y -= p.root.position.y; d.multiplyScalar(e); for (const q of g.X) q.add(d); };
  // Where the tip is: about 13 inches from the face and a touch above the eyes, swinging on an arc around them.
  const at = (a, b, d = 0) => head.clone().addScaledVector(fw, .33 * Math.cos(a) * Math.cos(b) - .02).addScaledVector(lf, .33 * Math.sin(a)).addScaledVector(UP, RISE + d + .264 * Math.sin(b)), level0 = q => { q.y -= lift(G, q) - lift(G, head); return q; }, spot = () => level0(at(x * FULL, y * .75, dy));
  m.prop = (g, f, r) => { const k = clamp(y * 1.6), q = spot(); g.grips.R = 'box'; g.grab('R', q.addScaledVector(UP, .24 + .10 * k).addScaledVector(r, .024 + .164 * k), new V3(0, 1 - k, 0).addScaledVector(r, -.15 - .85 * k).normalize(), f.clone().addScaledVector(r, -.75).normalize(), 1); };
  const f = G.focus = { pos: head.clone().addScaledVector(fw, FAR).addScaledVector(UP, .02), look: head.clone(), fov: 25, me: 1 };
  // how much of the scene each part needs: the pen's whole swing while it moves, the eyes and the pen while it is held
  const E = .075, W = .42, box4 = () => { if (step <= 0 || step > 4) return [-.08, .08, -.06, .06]; if (parked && step !== 3) return [-.068, .068, -.046, .046]; if (step === 4) return [-.17, .17, -.09, .33]; if (step === 3) return [-E, .31, -.08, .07]; return [-W, W, -.11, .09]; };
  // a ring over each eye; tapping it is the mark
  const rings = {}; for (const s of ['R', 'L']) { const b = rings[s] = $('button', 'eye'); b.setAttribute('aria-label', `The ${s === 'R' ? 'eye on your left' : 'eye on your right'} is jerking`); b.append($('span', '', '')); b.onclick = () => tap(s); ui.el.append(b); }
  const btn = (text, f, o = {}) => { const b = $('button', 'big', text); b.onclick = f; if (o.ok) b.dataset.ok = 1; b.disabled = !!o.off; return b; }, ask = (text, opts) => { if (text) ui.say(text); row.replaceChildren(...opts.map(([t, f, ok]) => btn(t, f, { ok }))); }, how = touch() ? 'Slide your finger across their face. The pen follows it' : 'Move the mouse up over their face. The pen follows it';
  const tap = s => { if (!parked || step === 3) return; on[s] = on[s] ? 0 : 1; rings[s].classList.toggle('on', !!on[s]); rings[s].firstChild.textContent = on[s] ? 'Jerking' : ''; G.sound?.tone(on[s] ? 880 : 520, .05, 0, .06, 'triangle'); word(); };
  const clear = () => { for (const s of 'LR') { on[s] = 0; rings[s].classList.remove('on'); rings[s].firstChild.textContent = ''; } };
  // the arm stays where it is until the mark is made
  let seen; const word = () => { if (!seen) return; const ok = hold >= HOLD; seen.disabled = !ok; const w = !ok ? `Hold it there. ${Math.min(HOLD, Math.floor(hold) + 1)} of ${HOLD}` : on.L || on.R ? 'That’s what I saw' : 'Neither eye jerked'; if (seen.textContent !== w) seen.textContent = w; };
  const park = () => { parked = true; hold = wait = 0; clear(); seen = btn('', mark); row.replaceChildren(seen, btn('What is a jerk?', () => teach(() => { row.replaceChildren(seen, again); word(); say4(); })));  const again = row.lastChild; again.classList.add('alt'); word(); say4(); };
  const say4 = () => ui.say(step === 4 ? 'Your arm stays up. Watch for four seconds. If an eye keeps drifting and snapping up and down, tap it.' : 'Your arm stays there. Watch for four seconds. Tap each eye that keeps drifting off and snapping back.');
  // Shows the thing to look for before asking anyone to find it: one pair of eyes that holds still and one that jerks.
  const teach = then => {
    taught = true; const c = document.createElement('canvas'), g = c.getContext('2d'), fig = $('div', 'jerkdemo'), names = $('div', 'names'); c.width = 1240; c.height = 260; names.append($('span', '', 'Steady eyes hold still'), $('span', 'bad', 'Jerking eyes drift off, then snap back')); fig.append(c, names); ui.b.insertBefore(fig, pace); demo = { g };
    ui.say('This is what you are looking for. When the eyes look far to the side, alcohol can make them jerk. They slowly drift off the pen, then snap back to it, over and over.'); row.replaceChildren(btn(step < 0 ? 'I see it. Start the test' : 'I see it. Back to the eyes', () => { fig.remove(); demo = null; then(); }, { ok: 1 }));
  };
  const drawDemo = () => { const g = demo.g, w = 620; g.clearRect(0, 0, 1240, 260); for (const k of [0, 1]) for (const e of [0, 1]) { const cx = k * w + 170 + e * 280, cy = 130, X = 52 - (k ? 34 * flick(0) : 0); g.save(); g.beginPath(); g.moveTo(cx - 118, cy + 6); g.quadraticCurveTo(cx - 10, cy - 104, cx + 118, cy); g.quadraticCurveTo(cx + 6, cy + 88, cx - 118, cy + 6); g.closePath(); g.fillStyle = '#f1ece4'; g.fill(); g.lineWidth = 7; g.strokeStyle = '#c98f6e'; g.stroke(); g.clip(); g.fillStyle = '#5a7f98'; g.beginPath(); g.arc(cx + X, cy - 4, 46, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#2b4354'; g.stroke(); g.fillStyle = '#0a0a0a'; g.beginPath(); g.arc(cx + X, cy - 4, 19, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(cx + X + 14, cy - 22, 7, 0, 7); g.fill(); g.restore(); } };
  const unpark = () => { parked = ready = false; seen = null; hold = 0; row.replaceChildren(); };
  const mark = () => {
    if (hold < HOLD) return; if (step === 4) { S.vgn = { saw: !!(on.L || on.R), was: up4 }; unpark(); return next(); }
    for (const s of 'LR') { if (!!on[s] !== bad[s]) missed = true; saw[s] ||= on[s]; } sides[x > 0] = 1; const go = x > 0 ? 'left' : 'right'; unpark(); clear(); if (sides[true] && sides[false]) { marks[1] = !!(saw.L || saw.R); if (missed) wrong++; return next(); } X = 0; ui.say(`Good. Now all the way out to the ${go}, just as long.`);
  };
  // the moment it starts
  const began = () => { if (step !== 3 || parked || over) return; if (Math.abs(x) < .15) return ui.say('Start in the middle and move out slowly first.'); parked = true; X = x; const deg = Math.round(Math.abs(x) * FULL * 180 / Math.PI); ask(`You stopped at about ${deg} degrees. Hold it there and look again. Are the eyes still jerking?`, [['Yes, it starts here', () => { S.onset = deg; marks[2] = Math.abs(x) < D45; unpark(); next(); }, 1], ['No, keep going', () => { parked = false; onset(); }]]); };
  const onset = () => { ui.say(`Back to the middle, then very slowly to the right. ${touch() ? 'Tap the button' : 'Click, or press the space bar,'} the moment the eyes start to jerk.`); row.replaceChildren(btn('It started. Stop here', began)); };
  const next = () => {
    step++; sides = {}; hold = held = edge = 0; rushed = parked = ready = false; seen = null; clear(); row.replaceChildren(); X = Y = DY = 0;
    if (step === 0) ask(`${off.length ? (p.part.hat ? 'Hat' : 'Glasses') + ' off. ' : ''}Before the pen moves, look at both pupils, the black dots in the middle.`, [['Both the same size', () => { S.pupils = odd ? 'missed' : 'ok'; next(); }, !odd], ['One is bigger', () => { S.pupils = odd ? 'saw' : 'wrong'; if (odd) return hurt(); next(); }, odd]]);
    else if (step === 1) ui.say(`${how}. Go all the way out to each side, about two seconds each way, and watch how the eyes follow.`);
    else if (step === 2) ui.say('Now take the pen all the way out to one side and keep it there.');
    else if (step === 3) onset();
    else if (step === 4) ui.say('Last one. Raise the pen up high and keep it there.'); else finish();
  };
  const hurt = () => { S.head = 1; ask('Good catch. Pupils that do not match can mean a head injury or a stroke. This is not a sobriety test any more.', [['Stop the test', () => finish(1), 1]]); };
  const tidy = () => { over = true; stop.abort(); S.abort = null; delete document.body.dataset.pen; for (const s of 'LR') rings[s].remove(); pen.removeFromParent(); for (const q of [body, tip, clip]) q.geometry.dispose(); body.material.dispose(); tip.material.dispose(); m.prop = null; m.root.position.y = 0; p.prop = null; F.exact = F.stare = false; F.mood.lids = lids0; F.look.x = F.look.y = F.jerk.L = F.jerk.R = 0; for (const q of off) q.visible = true; m.firstPerson(false); G.view3 = was.v3; m.place(was.x, was.z, was.yaw); G.yaw = was.yaw; S.tick = null; };
  const finish = early2 => { if (over) return; tidy(); ui.end(); const right = early2 ? 3 : marks.filter((q, i) => !!q === truth[i]).length; done({ id: 'hgn', marked: marks.filter(Boolean).length * 2, max: 6, need: 4, right, of: 3, fast, wrong, stop: early2, truth: early2 ? [] : ['hgn1', 'hgn2', 'hgn3'].filter((_, i) => truth[i]) }); }; S.abort = tidy;
  // The tip goes right under the pointer: the pointer's line of sight is followed out to the arc the pen swings on.
  const ray = new V3(), go = e => {
    if (over || parked || e.target.closest?.('.pn')) return; ray.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, .5).unproject(G.cam).sub(G.cam.position); const d = -ray.dot(fw); if (d < 1e-4) return; const o = G.cam.position.clone().sub(head), u = ray.dot(lf) / d, w = ray.y / d, far = o.dot(fw), side = o.dot(lf); o.y -= lift(G, head); let a = -FULL, b = FULL;
    for (let i = 0; i < 16; i++) { const c = (a + b) / 2; .33 * Math.sin(c) - side < u * (far - .33 * Math.cos(c) + .02) ? a = c : b = c; } X = clamp((a + b) / 2 / FULL * (e.pointerType === 'touch' ? 1.3 : 1), -1, 1); const hgt = o.y + w * (far - .31) - RISE; if (step === 4) Y = Math.asin(clamp(hgt / .264, 0, .6816)) / .75; else DY = e.pointerType === 'touch' ? 0 : clamp(hgt, -.018, .03);
  }, opt = { signal: stop.signal, passive: true };
  addEventListener('pointermove', go, opt); addEventListener('pointerdown', e => { go(e); if (e.pointerType !== 'touch' && e.button === 0 && !e.target.closest?.('#sfst') && step === 3) began(); }, opt); const K = { ArrowLeft: 1, KeyA: 1, ArrowRight: 2, KeyD: 2, ArrowUp: 4, KeyW: 4, ArrowDown: 8, KeyS: 8 }; for (const [e, d] of [['keydown', 1], ['keyup', 0]]) addEventListener(e, q => { const k = K[q.code]; if (k) keys = d ? keys | k : keys & ~k; else if (d && !q.repeat && q.code === 'Space' && q.target.tagName !== 'BUTTON') began(); }, opt); addEventListener('blur', () => { keys = 0; }, opt);
  const P1 = new V3(), flick = q => { const f = (t * 2.3 + q) % 1; return f < .76 ? f / .76 : (1 - f) / .24; }, reach = (a, b, max, dt) => { const d = damp(a, b, 16, dt) - a; return a + clamp(d, -max * dt, max * dt); };
  S.tick = dt => {
    t += dt; if (demo) drawDemo(); if (keys && !parked) { X = clamp(X + ((keys & 2 ? 1 : 0) - (keys & 1 ? 1 : 0)) * dt * (step === 3 ? .2 : .6), -1, 1); Y = clamp(Y + ((keys & 4 ? 1 : 0) - (keys & 8 ? 1 : 0)) * dt * .7, 0, 1); } m.root.position.y = -.34; document.body.toggleAttribute('data-pen', step > 0 && step < 5 && !parked);
    // an arm has a top speed, and it is slow and steady while you look for the start
    const gx = step < 1 || step > 3 ? 0 : step === 3 ? Math.max(0, X) : X; x = reach(x, gx, step === 3 && gx > x && x >= 0 ? .34 : 2.4, dt); y = reach(y, step === 4 ? Y : 0, 2, dt); dy = damp(dy, step < 1 ? -.10 : step < 4 ? DY : 0, 12, dt); v = damp(v, (x - px) / Math.max(dt, .001), 8, dt); px = x; pen.position.copy(spot()); pen.rotation.set(0, p.yaw, .06 + clamp(y * 1.6) * 1.51);
    const quick = Math.abs(v) > 1.6, side = Math.sign(x); let note = '';
    if (step === 1 && !row.firstChild) {
      if (quick && !rushed) { rushed = true; fast++; } if (Math.abs(x) > .84 && edge !== side) { edge = side; if (!rushed) sides[side > 0] = 1; else if (!(sides[true] && sides[false])) held = 1.6; rushed = false; } held = Math.max(0, held - dt); const tick = q => sides[q] ? 'done' : 'not yet';
      note = rushed || held ? 'Too quick to see how they follow. Go slower.' : `Left side: ${tick(false)}. Right side: ${tick(true)}.`;
      if (sides[true] && sides[false]) ask('Did the eyes glide along with the pen, or did they catch and skip? You can keep moving it.', [['They glided, like a marble on glass', () => { marks[0] = false; next(); }, !truth[0]], ['They caught and skipped', () => { marks[0] = true; next(); }, truth[0]]]);
    }
    if (Math.abs(x) < .5) ready = true; if (step === 2 && !parked && ready && Math.abs(x) > .86 && !sides[x > 0]) { X = side; park(); } if (step === 4 && !parked && y > .84) { Y = 1; park(); }
    if (parked && seen && !demo) { wait += dt; if (wait > .8) hold += dt; word(); } if (step === 3 && !parked && x > .95 && row.children.length < 2) row.append(btn('No jerking until it was all the way out', () => { marks[2] = false; next(); }, { ok: !truth[2] }));
    if (step === 3 && !parked && x > .15) note = `About ${Math.round(x * FULL * 180 / Math.PI)} degrees`;
    if (pace.textContent !== note) pace.textContent = note; pace.classList.toggle('bad', note.startsWith('Too'));
    // how the eyes behave: a smooth glide, or little catches; and a slow drift with a fast snap back toward the pen when held far out
    const goal = x * FULL * .64, far = Math.abs(x), from = early ? .55 : .84, wide = G.portrait ? 1.5 : 1; if (any) { if (Math.abs(goal - eye) > .1 + .02 * Math.sin(t * 9)) eye = goal; else eye += (goal - eye) * dt * .6; } else eye = damp(eye, goal, quick ? 8 : 30, dt);
    const amp = .19 * wide * clamp((far - from + .02) / .1), aim = .075 * Math.cos(x), jump = s => bad[s] && far > from ? -side * amp * flick(s === 'R' ? .04 : 0) : !any && far > .97 && t % 9 < .7 ? -side * .03 * flick(0) : 0; F.jerk.L = jump('L') - aim; F.jerk.R = jump('R') + aim; F.look.x = any && one ? damp(F.look.x, goal, 20, dt) : eye;
    F.mood.lids = step < 1 ? -.27 : (lids0 * .3 - (parked ? .3 : .2)) * (1 - y) - .3 * y; F.look.y = (step > 0 ? RISE / .33 + dy * 2.4 : -.10) + y * .3 + (up4 && y > .75 ? -.10 * wide * flick(.02) : 0);
    f.pos.copy(head).addScaledVector(fw, FAR); f.pos.y += .02 + lift(G, head); fit(G, ui, f, back, lf, box4(), dt);
  };
  // The rings go on once the camera has settled for this picture, right where the eyes are drawn.
  f.after = cam => { cam.updateMatrixWorld(); for (const s of 'LR') { P1.copy(world(s)); P1.y += lift(G, P1); P1.project(cam); const b = rings[s], d = clamp(.052 / (Math.tan(cam.fov * Math.PI / 360) * FAR * 2) * innerHeight, 46, 420); b.style.cssText = `left:${(P1.x * .5 + .5) * innerWidth}px;top:${(.5 - P1.y * .5) * innerHeight}px;width:${d}px;height:${d * .72}px`; b.classList.toggle('live', !!seen && parked); } };
  taught ? next() : teach(next); void clickAt; S.auto = () => ({ eye: 1, step: () => step, x: () => x, hold: () => hold, parked: () => parked, row, rings, tip: () => pen.position.clone(), play: wild => { // the test player
    const b = [...row.children].filter(q => !q.disabled); if (step <= 0 || step === 1 && b.length) return (wild ? b[Math.floor(Math.random() * b.length)] : b.find(q => q.dataset.ok) || b[0]).click(); held += 0; clickAt += .05;
    if (step === 1) X = clamp(Math.sin(clickAt * .7) * 1.1, -1, 1); else if (step === 2 || step === 4) { if (!parked) { X = sides[true] ? -1 : 1; Y = 1; } else { if (hold > 1.5) for (const s of 'LR') if ((step === 2 ? bad[s] : up4) && !on[s]) tap(s); if (b.length) b[0].click(); } } else if (step === 3) { if (parked) return b[0].click(); X = clamp(X + .01, 0, 1); if (early && x > .62) began(); else if (b.length > 1) b[1].click(); } } });
}

// ---------- 2 and 3: clue buttons that are tapped while it happens ----------
function clues(ui, list, S) { const g = $('div', 'clues'), on = new Set(); for (const [id, t] of list) { const b = $('button', '', t); b.dataset.id = id; b.onclick = () => { on.has(id) ? on.delete(id) : on.add(id); b.classList.toggle('on', on.has(id)); }; g.append(b); } ui.b.append(g); void S; return on; }
// One button in one place: say start, wait, then stop. Nothing on the panel jumps around under the mouse.
function boss(ui, last, stop) { const cnt = $('p', 'count', ''), b = $('button', 'big', 'Say “Begin”'); b.disabled = true; let mode = 0, go = false; b.onclick = () => { if (mode === 1) { mode = 2; go = true; b.disabled = true; b.textContent = 'Watching'; } else if (mode === 3) stop(); }; const bar = $('div', 'bossbar'); bar.append(cnt, b); ui.b.append(bar); return { cnt, b, get go() { return go; }, ready() { if (!mode) { mode = 1; b.disabled = false; } }, early() { if (mode < 2) { mode = 2; b.disabled = true; b.textContent = 'Watching'; } }, over() { if (mode !== 3) { mode = 3; b.disabled = false; b.textContent = last; } } }; }
const grade = (id, on, truth, need, max) => { const hit = truth.filter(q => on.has(q)).length, extra = [...on].filter(q => !truth.includes(q)).length; return { id, marked: on.size, max, need, right: hit, extra, miss: truth.length - hit, of: truth.length, truth }; };

// Heel to toe means one shoe length per step, measured on the shoes they have on.
function shoeLength(p) { const P = p.part.boot.geometry.attributes.position; let a = 9, b = -9; for (let i = 0; i < P.count; i++) if (P.getX(i) > 0 && P.getY(i) < .09) { const z = P.getZ(i); a = Math.min(a, z); b = Math.max(b, z); } return clamp(b - a, .2, .36); }
export function walkTest(G, S, line, done) {
  const p = S.p, truth = S.d.sfst?.w || [], T = q => truth.includes(q), ui = panel(G, 'Walk and turn', 'Watch the feet. Tap a clue when you see it.'), on = (ui.b.classList.add('watch'), clues(ui, WALK, S)), B = boss(ui, 'That’s all I need', () => fin()), cnt = B.cnt, end = B.b; S.p.watch = null;
  const st = poser(p), D = line.d, R = { x: -D.z, z: D.x }, step = shoeLength(p) + .004, half = .035, at = (u, l) => ({ x: line.x + D.x * u + R.x * l, z: line.z + D.z * u + R.z * l }), y0 = Math.atan2(D.x, D.z);
  // the whole walk is planned first: every footfall with its time
  const F = [], seq = (t0, u0, dir, n, first, back) => { let t = t0, u = u0, s = first; for (let i = 1; i <= n; i++) { let gap = 0, lat = 0, d = .5, wait = .2; if (T('w4') && (back ? i === 3 || i === 6 : i === 4 || i === 7)) gap = .15; if (T('w5') && (back ? i === 5 : i === 6)) lat = s === 'R' ? .2 : -.2; if (T('w3') && !back && i === 8) wait = 2.6; t += wait; u += dir * (step + gap); F.push({ t, d, s, u, lat: lat * dir, yaw: dir > 0 ? y0 : y0 + Math.PI, n: i, arms: T('w6') && (back ? i > 3 && i < 7 : i > 4 && i < 8) }); t += d; s = s === 'L' ? 'R' : 'L'; } return [t, u, s]; };
  const listen = 4, nOut = 9, nBack = T('w8') ? 7 : 9; let [t1, u1] = seq(listen, 0, 1, nOut, 'L', 0); const turnAt = t1 + .3, turnFor = T('w7') ? 1.5 : 2.4; const [t2] = seq(turnAt + turnFor, u1, -1, nBack, 'L', 1); const total = t2 + .8;
  const foot = { L: { u: -step, lat: -half, yaw: y0 }, R: { u: 0, lat: half, yaw: y0 } }; foot.L.u = -0; foot.R.u = step * .98; foot.L.u = 0; F.filter(f => f.n && f.t < turnAt).forEach(f => f.u += step * .98 - 0); F.filter(f => f.t > turnAt).forEach(f => f.u += step * .98); u1 += step * .98;
  let t = 0, arms = 0, wob = 0, hx = foot.L.u + step / 2, hl = 0, yaw = y0, turned = false; const cur = { L: { ...foot.L }, R: { ...foot.R } }, from = {};
  const mid = at((9.5 * step) / 2, 0), side = line.side, dir = { x: R.x * side * .98 - D.x * .2, z: R.z * side * .98 - D.z * .2 }, tallPhone = G.portrait, V = stage(G, ui, mid.x, mid.z, dir, tallPhone ? 4.6 : 4.2, 1.15, .8); p.act = 'idle'; if (S.face) S.face.look.y = -.35; p.pitch = -.95; let lt = 0;
  S.tick = dt => {
    lt += dt; const wait = t < listen, soon = T('w2') && !B.go; if (!wait || B.go || soon && lt > 4.4) { if (wait) t = listen; t += dt; if (soon) B.early(); } let want = 0, w = .008; cnt.textContent = t < listen ? '(They hold heel to toe while you explain.)' : ''; if (lt > 3.6 && !soon) B.ready();
    if (t < listen && T('w1')) { const k = clamp(Math.sin((lt - .6) * 1.5)); w = .012 + .05 * k; want = k * .5; cur.L.lat = -half * .4 - .17 * k; cur.L.y = .03 * Math.sin(k * Math.PI); } else if (t < listen) { cur.L.lat = -half * .4; cur.L.y = 0; }
    for (const f of F) { const k = (t - f.t) / f.d; if (k < 0 || k > 1.0001 + dt / f.d) continue; from[f.s + f.t] ||= { ...cur[f.s] }; const a = from[f.s + f.t], e = clamp(k), s = e * e * (3 - 2 * e); cur[f.s] = { u: lerp(a.u, f.u, s), lat: lerp(a.lat, (f.s === 'L' ? -half : half) * (f.yaw === y0 ? 1 : -1) * .4 + f.lat, s), y: Math.sin(e * Math.PI) * .065, tip: e < .45 ? -.30 * Math.sin(e / .45 * Math.PI) : .26 * Math.sin((e - .45) / .55 * Math.PI), yaw: f.yaw }; if (e >= 1) cur[f.s].y = cur[f.s].tip = 0; if (f.arms) want = 1; cnt.textContent = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven'][f.n]; if (soon && !B.go && t < listen + 1.8) cnt.textContent += ' (You have not said “Begin” yet.)'; if (Math.abs(f.lat) > .1) w = .09; }
    for (const f of F) if (f.arms && t > f.t - .2 && t < f.t + .75) want = 1; if (t > turnAt && t < turnAt + turnFor) { const k = clamp((t - turnAt) / turnFor), bad = T('w7'); cnt.textContent = '(Turning)'; const steps = bad ? 2 : 5, q = bad ? k * k * (3 - 2 * k) : (Math.floor(k * steps) + clamp((k * steps % 1) * 1.8)) / steps; yaw = y0 + Math.PI * clamp(q); const c = u1, pv = bad ? .16 : .1; const piv = cur.R.u > cur.L.u ? 'R' : 'L', o = piv === 'R' ? 'L' : 'R'; turned ||= { piv, u: c }; cur[turned.piv].yaw = yaw; const oo = turned.piv === 'R' ? 'L' : 'R'; cur[oo] = { u: c - Math.cos(Math.PI * q) * step * .62, lat: (bad ? .34 : .14) * Math.sin(Math.PI * q) * (oo === 'L' ? -1 : 1), y: bad ? Math.sin(k * Math.PI) * .09 : Math.abs(Math.sin(k * steps * Math.PI)) * .035, yaw }; if (bad) { w = .13; want = .7; } void o; void pv; } else if (t >= turnAt + turnFor) yaw = y0 + Math.PI;
    if (t > t2 + .3) { cnt.textContent = '(They look up.)'; if (S.face) S.face.look.y = 0; p.pitch = 0; } arms = damp(arms, want, 7, dt); wob = damp(wob, w + arms * .05, 5, dt); hx = damp(hx, (cur.L.u + cur.R.u) / 2, 12, dt); hl = damp(hl, (cur.L.lat + cur.R.lat) / 2, 10, dt); const h = at(hx, hl + Math.sin(t * 2.7) * wob * .35); p.x = h.x; p.z = h.z; p.yaw = p.bodyYaw = yaw; p.vx = p.vz = 0; st.roll = Math.sin(t * 2.7) * wob * 1.6; st.arms = arms; for (const s of 'LR') { const q = at(cur[s].u, cur[s].lat); Object.assign(st[s], { x: q.x, z: q.z, y: cur[s].y || 0, tip: cur[s].tip || 0, yaw: cur[s].yaw }); } V.slide(h.x, h.z); V.aim(dt); if (t > total) B.over();
  };
  const fin = () => { S.tick = null; unpose(p); p.pitch = 0; if (S.face) S.face.look.y = 0; ui.end(); done(grade('walk', on, truth, 2, 8)); }; S.auto = () => ({ on, end, ui, truth });
}

export function legTest(G, S, line, done) {
  const p = S.p, truth = S.d.sfst?.o || [], T = q => truth.includes(q), ui = panel(G, 'One-leg stand', 'Thirty seconds. Tap a clue when you see it.'), on = (ui.b.classList.add('watch'), clues(ui, LEG, S)), B = boss(ui, 'Thank you, you can stop', () => fin()), cnt = B.cnt, end = B.b; S.p.watch = null;
  const st = poser(p), D = line.d, R = { x: -D.z, z: D.x }, y0 = Math.atan2(R.x * line.side, R.z * line.side), f = { x: Math.sin(y0), z: Math.cos(y0) }, r = { x: -f.z, z: f.x }, c = { x: line.x + D.x * 1.3, z: line.z + D.z * 1.3 }; p.place(c.x, c.z, y0); p.pitch = -.95; if (S.face) S.face.look.y = -.4;
  const V = stage(G, ui, c.x, c.z, { x: f.x * .8 + r.x * .6, z: f.z * .8 + r.z * .6 }, G.portrait ? 4.2 : 3.6, 1.15, .85); let lt = 0; p.act = 'idle'; let t = 0, up = 0, arms = 0, sway = 0, sx = 0; const ev = (q, L) => T(q) && L.some(([a, b]) => t > a && t < b);
  S.tick = dt => {
    lt += dt; if (lt > 1.6) B.ready(); if (B.go) t += dt; const s0 = 1.6, n = Math.floor(t - s0); cnt.textContent = !B.go ? '(Feet together, arms down. They listen.)' : t < s0 ? '(They lift a foot.)' : n < 30 ? `One thousand ${['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four', 'twenty-five', 'twenty-six', 'twenty-seven', 'twenty-eight', 'twenty-nine', 'thirty'][clamp(n, 0, 29)]}` : 'Thirty seconds.';
    const down = ev('o4', [[11, 12.1], [23, 24.3]]) || t > 32, hop = ev('o3', [[15, 16.3]]), sw = ev('o1', [[5, 10], [17, 22], [25, 29]]), ar = ev('o2', [[8, 11], [20, 23]]); up = damp(up, down || t < .8 ? 0 : 1, 6, dt); arms = damp(arms, ar ? 1 : 0, 6, dt); sway = damp(sway, sw ? .15 : ar ? .07 : .012, 3, dt); const roll = Math.sin(t * 2.1) * sway, jump = hop ? Math.abs(Math.sin((t - 15) * 4.8)) * .07 : 0; if (hop) sx = Math.sin((t - 15) * 2.4) * .07;
    const hip = .085 * up; p.x = c.x - r.x * (hip - roll * .4) * -1 + r.x * sx; p.z = c.z - r.z * (hip - roll * .4) * -1 + r.z * sx; p.yaw = p.bodyYaw = y0; p.vx = p.vz = 0; st.roll = roll; st.arms = arms;
    const R0 = { x: c.x + r.x * (.1 + sx), z: c.z + r.z * (.1 + sx) }, L0 = { x: c.x - r.x * .09 + f.x * .46 * up, z: c.z - r.z * .09 + f.z * .46 * up }; Object.assign(st.R, { x: R0.x, z: R0.z, y: jump, yaw: y0 }); Object.assign(st.L, { x: L0.x, z: L0.z, y: .152 * up, yaw: y0 }); V.aim(dt); if (t > 32.5) { B.over(); if (S.face) S.face.look.y = 0; p.pitch = 0; }
  };
  const fin = () => { S.tick = null; unpose(p); p.pitch = 0; if (S.face) S.face.look.y = 0; ui.end(); done(grade('leg', on, truth, 2, 4)); }; S.auto = () => ({ on, end, ui, truth });
}

// ---------- the transfer report ----------
// rows: [id, words, true or false]. A false mark costs more than a missed one.
export function transfer(G, S, rows, done, o = {}) {
  S.sent = 0;
  const el = box(), b = $('div', 'pn paper'), on = new Set(), h = $('header'); h.append($('b', '', o.title || 'Prisoner transfer report'), $('p', '', o.sub || `${S.name}. ${S.why2}. Mark only what you saw, heard or smelled yourself. A wrong mark hurts more than a missing one.`)); const list = $('div', 'rows'); let head = ''; for (const [id, t, , grp] of rows) { if (grp && grp !== head) list.append($('b', 'grp', head = grp)); const q = $('label', 'ck'), i = document.createElement('input'); i.type = 'checkbox'; i.dataset.id = id; i.onchange = () => { i.checked ? on.add(id) : on.delete(id); }; q.append(i, $('span', '', t)); list.append(q); }
  const go = $('button', 'big', o.go || 'Sign it and hand it over'); b.append(h, list, go); el.replaceChildren(b); el.hidden = false; document.exitPointerLock?.(); document.body.dataset.talk = document.body.dataset.sfst = '1'; G.pd.talk = { who: 'Report', text: '', opts: [], quiet: 1 }; document.getElementById('talk').hidden = true; let sent = false;
  go.onclick = () => { if (!sent) { sent = true; let ok = 0, miss = 0, bad = 0; for (const [id, , yes] of rows) { const q = list.querySelector(`[data-id="${id}"]`), l = q.parentNode; q.disabled = true; if (yes && on.has(id)) { ok++; l.classList.add('ok'); } else if (yes) { miss++; l.classList.add('miss'); } else if (on.has(id)) { bad++; l.classList.add('bad'); } } const n = ok + miss, score = clamp((ok - bad * 2) / n); S.rep = { ok, miss, bad, n, score }; h.lastChild.textContent = `${ok} of ${n} marked. ${bad ? `${bad} you marked did not happen. A false statement can lose the whole case.` : miss ? 'Nothing false on it. The dashed ones happened too.' : o.ok || 'Complete, and every word of it is true.'}`; go.textContent = o.next || 'Hand it over'; list.scrollTop = 0; return; } el.hidden = true; el.replaceChildren(); delete document.body.dataset.sfst; S.auto = null; G.pd.close(); done(S.rep); }; S.auto = () => ({ rows, list, go });
}

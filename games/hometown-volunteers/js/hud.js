// Everything drawn over the world: map, task card, key prompts, markers and the tool wheel.
import * as THREE from 'three';
import { clamp, inPoly, LITE } from './util.js';
const $ = id => document.getElementById(id), V = new THREE.Vector3();

// ---------- tools ----------
const I = p => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
export const TOOLS = [
  { id: 'hose', name: 'Hose line', does: 'Spray water', icon: I('<path d="M6 34c10 0 8-14 18-14h6"/><path d="M30 14h6v12h-6zM36 16l5-3v14l-5-3"/><path d="M27 26l-3 7"/>') },
  { id: 'pike', name: 'Pike pole', does: 'Pull open walls and roof', icon: I('<path d="M8 40L36 12"/><path d="M36 12l5-5M36 12c4 3 7 1 7-3"/>') },
  { id: 'thermal', name: 'Thermal camera', does: 'See heat through smoke. It reads surfaces, not inside walls', icon: I('<rect x="8" y="10" width="32" height="22" rx="4"/><circle cx="24" cy="21" r="6"/><path d="M21 32v8h6v-8"/>') },
  { id: 'bar', name: 'Halligan bar', does: 'Force doors, break glass', icon: I('<path d="M12 40L34 14"/><path d="M28 8l12 10M34 14l5-7M12 40l-5-2M12 40l2 4"/>') },
  { id: 'radio', name: 'Radio', does: 'Opens a list of who to call. Official needs only', icon: I('<rect x="14" y="16" width="18" height="26" rx="3"/><path d="M28 16V5M19 23h8M19 28h8M23 35h.1"/>') },
  { id: 'hands', name: 'Hands', does: 'Hands free: lift, talk, check a pulse, hold pressure, CPR', icon: I('<path d="M15 26V12a3 3 0 016 0v10M21 20V9a3 3 0 016 0v12M27 21v-9a3 3 0 016 0v16c0 9-5 13-11 13-7 0-9-5-13-12-2-4 2-6 6-2"/>') },
  { id: 'monitor', name: 'Vitals monitor', does: 'Pulse, blood pressure, oxygen level', icon: I('<rect x="6" y="9" width="36" height="24" rx="3"/><path d="M11 22h7l3-7 5 13 3-6h8M18 40h12"/>') },
  { id: 'oxygen', name: 'Oxygen', does: 'Mask and bottle', icon: I('<rect x="8" y="16" width="12" height="25" rx="5"/><path d="M14 16v-6M10 10h8M20 24c8 0 6-8 10-8"/><path d="M30 12c8-2 12 3 11 10-1 5-8 5-10 1z"/>') },
  { id: 'bandage', name: 'Bandage and splint', does: 'Cover wounds, hold limbs still', icon: I('<rect x="3" y="17" width="42" height="15" rx="7" transform="rotate(-30 24 24)"/><path d="M21 21h.1M26 20h.1M23 27h.1M28 26h.1"/>') },
  { id: 'aed', name: 'AED', does: 'Checks the heart, shocks if needed', icon: I('<path d="M24 41S7 30 7 18c0-9 12-12 17-3 5-9 17-6 17 3 0 12-17 23-17 23z"/><path d="M26 14l-6 10h8l-5 9"/>') },
  { id: 'camera', name: 'Camera', does: 'Photograph evidence and damage', icon: I('<rect x="5" y="14" width="38" height="25" rx="4"/><circle cx="24" cy="26" r="8"/><path d="M16 14l3-5h10l3 5M37 20h.1"/>') },
  { id: 'cone', name: 'Traffic cones', does: 'Warn traffic and close a lane', icon: I('<path d="M24 6l11 32H13zM18 24h12M20.500 16h7M7 39h34"/>') },
  { id: 'cuffs', name: 'Handcuffs', does: 'Behind the back, then check they are not too tight', icon: I('<circle cx="14" cy="28" r="9"/><circle cx="34" cy="28" r="9"/><path d="M21 22c2-4 4-4 6 0M14 19v-5M34 19v-5"/>') },
  { id: 'stun', name: 'Taser', does: 'Yellow, on the other side from the gun. Warn them first', icon: I('<path d="M6 14h30v9H22l-3 18H9l3-18H6z"/><path d="M42 10l-4 7h6l-4 7"/>') },
  { id: 'pistol', name: 'Gun', does: 'Muzzle somewhere safe. Finger straight until you mean it', icon: I('<path d="M5 13h37v9H24l-3 4h-5l-3 15H5l4-19H5z"/><path d="M24 22v5h-6"/>') },
  { id: 'sugar', name: 'Blood sugar meter', does: 'One drop from a fingertip', icon: I('<rect x="13" y="5" width="22" height="30" rx="5"/><path d="M18 12h12v8H18zM21 35v8h6v-8M24 27h.1"/>') },
  { id: 'meds', name: 'Medicine bag', does: 'Glucose gel. The ambulance brings the rest', icon: I('<rect x="5" y="15" width="38" height="25" rx="4"/><path d="M17 15V9h14v6M24 21v13M17.5 27.5h13"/>') },
  { id: 'spread', name: 'Spreader', does: 'The jaws of life. Pushes a jammed door off its latch', icon: I('<path d="M4 24h13v-6l9 2 15-12-9 14 9 0-9 2 9 14-15-12-9 2v-4"/>') },
  { id: 'cutter', name: 'Cutter', does: 'Shears hinges and roof posts', icon: I('<path d="M4 24h14M18 18v12l6-2 6 7c5 3 9 1 11-2l-13-9M24 20l6-7c5-3 9-1 11 2l-13 9"/>') },
  { id: 'gas', name: 'Gas meter', does: 'Reads carbon monoxide in parts per million', icon: I('<rect x="12" y="8" width="24" height="34" rx="5"/><rect x="17" y="13" width="14" height="10" rx="2"/><path d="M18 30h.1M24 30h.1M30 30h.1M20 8V4h8v4M20 36h8"/>') },
  { id: 'ext', name: 'Extinguisher', does: 'Dry chemical. Aim at the bottom of the fire and sweep', icon: I('<rect x="15" y="17" width="16" height="26" rx="5"/><path d="M23 17v-6M17 11h12l5-4M29 11c6 2 8 8 7 16M15 27h16"/>') },
  { id: 'blocks', name: 'Step blocks', does: 'Wooden steps that wedge under a car so it can not rock', icon: I('<path d="M5 40h38V30H32V20H21V10H5z"/><path d="M5 30h27M5 20h16"/>') },
  { id: 'nalox', name: 'Naloxone nose spray', does: 'For a suspected opioid overdose. One spray, one nostril, then back to breaths', icon: I('<path d="M24 5v14M20 19h8l2 9H18zM12 28h24M21 28v13h6V28"/><path d="M15 9h.1M33 9h.1M12 15h.1M36 15h.1"/>') },
  { id: 'glas', name: 'Windshield saw', does: 'The Glas-Master. Punches side windows, saws out a windshield', icon: I('<path d="M9 8v20l-3 12 6-4 1-8M9 22h22M24 22V9M31 18l13 9-1 5-13-7zM31 22v-9"/>') },
  { id: 'axe', name: 'Fire axe', does: 'Chop doors, walls and roofs. Short swings', icon: I('<path d="M11 43L30 13"/><path d="M26 9l12 8c-1 5-4 9-9 10l-3-7-5-3c0-4 2-7 5-8zM26 9l3-4 5 3"/>') },
  { id: 'pole', name: 'Fishing pole', does: 'For the pond at Kennard Lake Estates. Pick Hands to tuck it away', icon: I('<path d="M6 42L36 6"/><path d="M36 6c6 6 6 14 4 22"/><circle cx="15" cy="33" r="4"/><path d="M40 28v7a3.500 3.500 0 01-6 2"/>') }];
export const POLE = TOOLS.length - 1;
// The axe rides with every fire crew, whatever else the call needs.
export const KITS = { chop: [5, 4, 24], tight: [5, 4, 24], bedroom: [5, 2, 3, 1, 4, 24], coalarm: [5, 19, 4, 24], kero: [5, 20, 4, 24], chimney: [5, 2, 1, 4, 24], fire: [0, 1, 2, 3, 4, 5, 24], ems: [5, 6, 7, 8, 4, 9, 15, 16, 22], police: [5, 10, 11, 13, 4, 14], force: [5], range: [14], jaws: [5, 21, 3, 17, 18, 23, 24], pinned: [5, 21, 3, 17, 4, 18, 23, 24], maze: [5, 4, 24], rooms: [5, 13, 12, 4], bb5f: [5, 4, 24] };

// The radio is on key 5 in every service, even where fewer tools come before it. The rest are numbered in order.
export const keyOf = (kit, t) => t === 4 ? 5 : kit.indexOf(t) + 1, onKey = (kit, n) => kit.find(t => keyOf(kit, t) === n);

export class Wheel { // hold to open, point, let go. The world slows while it is up.
  constructor(G) { this.G = G; this.el = $('wheel'); this.open = false; this.x = this.y = 0; this.sel = -1; this.kit = null; this.menu = this.tools; }
  // What the wheel is choosing from. Tools unless somebody passes in something else, like the views.
  tools = { item: t => TOOLS[t], num: keyOf, now: () => this.G.tool, pick: t => this.G.choose(t) };
  set(kit) { if (this.kit === kit) return; this.kit = kit; const n = kit.length, R = 190, r = 82, P = (a, q) => `${200 + Math.sin(a) * q} ${200 - Math.cos(a) * q}`; let s = '', h = '';
    kit.forEach((t, i) => { const a = (i - .5) / n * 6.283 + .015, b = (i + .5) / n * 6.283 - .015, m = i / n * 6.283; const f = n < 2 ? 1 : 0; s += `<path data-i="${i}" d="M${P(a, r)}L${P(a, R)}A${R} ${R} 0 ${f} 1 ${P(b, R)}L${P(b, r)}A${r} ${r} 0 ${f} 0 ${P(a, r)}Z"/>`; h += `<span class="wi" data-i="${i}" style="left:${50 + Math.sin(m) * 34}%;top:${50 - Math.cos(m) * 34}%">${this.menu.item(t).icon}${this.menu.item(t).tag ? `<small>${this.menu.item(t).tag}</small>` : ''}<em>${this.menu.num(kit, t)}</em></span>`; });
    this.el.innerHTML = `<div class="ring"><svg viewBox="0 0 400 400">${s}</svg>${h}<div class="mid"><b></b><small></small></div></div>`; for (const p of this.el.querySelectorAll('path')) { p.addEventListener('pointerdown', e => { e.preventDefault(); this.point(+p.dataset.i); this.close(true); }); } }
  point(i) { if (i === this.sel) return; this.sel = i; for (const e of this.el.querySelectorAll('[data-i]')) e.classList.toggle('on', +e.dataset.i === i); const t = this.menu.item(this.kit[i]); this.el.querySelector('.mid b').textContent = t?.name || ''; this.el.querySelector('.mid small').textContent = t?.does || ''; }
  show(kit, menu = this.tools) { this.menu = menu; this.set(kit); this.open = true; this.x = this.y = 0; this.sel = -1; this.point(Math.max(0, kit.indexOf(menu.now()))); this.el.hidden = false; }
  move(dx, dy) { this.x += dx; this.y += dy; const l = Math.hypot(this.x, this.y), m = .16; if (l > m) { this.x *= m / l; this.y *= m / l; } if (l > .05) { const n = this.kit.length; this.point(Math.round((Math.atan2(this.x, -this.y) + 6.283) / 6.283 * n) % n); } }
  close(pick) { if (!this.open) return; this.open = false; this.el.hidden = true; if (pick) this.menu.pick(this.kit[this.sel]); }
}

// ---------- key prompts ----------
const esc = s => s.replace(/[<&]/g, c => c === '<' ? '&lt;' : '&amp;');
export const keys = s => esc(s).replace(/\[([^\]]+)\]/g, (_, k) => `<kbd>${k}</kbd>`); // "[E] Step off" shows a key cap
let last = {}; const put = (id, h) => { if (last[id] !== h) { last[id] = h; $(id).innerHTML = h; } };
export function prompts(list) { put('keys', list.map(([k, t]) => `<p>${k.split(' ').map(q => `<kbd>${q}</kbd>`).join('')}<span>${esc(t)}</span></p>`).join('')); }
export function task(T) { put('kind', esc(T.kind || '')); put('goal', keys(T.goal || '')); put('tip', keys(T.tip || '')); $('tip').hidden = !T.tip; $('prog').hidden = T.prog === undefined; if (T.prog !== undefined) $('progBar').style.width = clamp(T.prog) * 100 + '%'; put('steps', T.n > 1 ? Array.from({ length: T.n }, (_, i) => `<i class="${i < T.i ? 'done' : i === T.i ? 'now' : ''}"></i>`).join('') : ''); }
// The tools in number order, so nobody has to hunt for the radio. The one this step asks for is outlined.
export function strip(kit, now, want) { put('strip', !kit || kit.length < 6 ? '' : [...kit].sort((a, b) => keyOf(kit, a) - keyOf(kit, b)).map(t => `<button data-t="${t}" class="${t === now ? 'on' : t === want ? 'want' : ''}" title="${TOOLS[t].name}">${TOOLS[t].icon}<em>${keyOf(kit, t)}</em></button>`).join('')); }
export function toolTag(t, note) { put('toolTag', t === null ? '' : `${TOOLS[t].icon}<div><b>${TOOLS[t].name}</b><small>${esc(note || TOOLS[t].does)}</small></div>`); }

// ---------- markers that sit in the world and slide along the screen edge when off view ----------
export function markers(G, list) {
  const box = $('marks'); while (box.children.length < list.length) { const d = document.createElement('div'); d.className = 'mark'; d.innerHTML = '<i></i><b></b><small></small>'; box.append(d); }
  const W = innerWidth, H = innerHeight, side = []; [...box.children].forEach((d, i) => { const m = list[i]; d.hidden = !m; if (!m) return; V.set(m.x, (m.y ?? 2.4) + G.town.terrain.h(m.x, m.z) - G.town.terrain.h(G.cam.position.x, G.cam.position.z), m.z); const dist = Math.hypot(m.x - G.cam.position.x, m.z - G.cam.position.z); V.applyMatrix4(G.cam.matrixWorldInverse); const back = V.z > 0; V.applyMatrix4(G.cam.projectionMatrix); let x = V.x, y = V.y; if (back) { x = -x; y = -Math.abs(y) - .4; } const over = Math.max(Math.abs(x) / .88, Math.abs(y) / .74); const off = back || over > 1; if (off && m.soft) { d.hidden = true; return; } if (off) { x /= over; y /= over; }
    const px = Math.min(W - 58, Math.max(58, (x + 1) / 2 * W)), T = document.documentElement.classList.contains('touch'); let py = (1 - y) / 2 * H; if (!T && px < 350 && py > H - 385) py = H - 385; if (T && py < 190 && px < W * .86) py = 190; // keep clear of the map and the task card
    if (side.some(q => Math.abs(q[0] - px) < 130 && Math.abs(q[1] - py) < 62)) { d.hidden = true; return; } side.push([px, py]); d.style.transform = `translate(${px}px,${py}px)`; d.classList.toggle('off', off); d.style.setProperty('--c', m.c || '#e4ec3a'); d.children[0].style.transform = off ? `rotate(${Math.atan2(x * W, y * H)}rad)` : ''; const t = m.t || '', u = dist > 6 ? Math.round(dist * 3.28 / 5) * 5 + ' ft' : ''; if (d.children[1].textContent !== t) d.children[1].textContent = t; if (d.children[2].textContent !== u) d.children[2].textContent = u; });
}

// ---------- map ----------
// The town is drawn once onto a large sheet; each frame only turns and slides it.
export class TownMap {
  constructor(town) { this.town = town; this.plain = null; this.paper(); this.plain = this.sheet; this.sheet = null; this.paper(true); }
  paper(names) { const town = this.town; const A = this.box = [-860, -720, 420, 640], k = this.k = LITE ? .9 : 1.6, c = this.sheet = document.createElement('canvas'); c.width = (A[2] - A[0]) * k; c.height = (A[3] - A[1]) * k; const g = c.getContext('2d'), T = p => [(p[0] - A[0]) * k, (p[1] - A[1]) * k], path = P => { g.beginPath(); P.forEach((p, i) => { const q = T(p); i ? g.lineTo(...q) : g.moveTo(...q); }); };
    g.fillStyle = '#39443a'; g.fillRect(0, 0, c.width, c.height); g.lineCap = g.lineJoin = 'round'; for (const w of town.data.water || []) { path(w.poly); g.fillStyle = '#3f6f8f'; g.fill(); } for (const q of town.data.features?.parking || []) { path(q.poly); g.fillStyle = '#5d625f'; g.fill(); }
    const roads = [...town.roads].sort((a, b) => (a.kind === 'highway') - (b.kind === 'highway')); for (const pass of [0, 1]) for (const r of roads) { const main = r.kind === 'highway' || r.kind === 'street', al = r.kind === 'alley'; if (r.kind === 'trail' || !main && !al && pass) continue; path(r.pts); g.strokeStyle = pass ? r.kind === 'highway' ? '#d9dcd6' : al ? '#7f8a80' : '#aab0ab' : main || al ? '#1d231e' : '#5a645a'; g.lineWidth = (main ? Math.max(6.5, Math.min(r.width, 11)) : al ? 3.4 : 3) * k + (pass || !main ? 0 : 4); g.stroke(); }
    for (const B of town.buildings) { path(B.poly); g.closePath(); g.fillStyle = B.use === 'fire_station' ? '#d8443a' : B.house ? '#6b766c' : '#7d857d'; g.fill(); }
    if (!names) return; g.fillStyle = '#10140f'; g.font = `700 ${9 * k}px "Barlow Condensed",Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; const seen = {}; for (const r of roads) { if (!r.name || r.kind === 'trail') continue; for (let i = 1; i < r.pts.length; i++) { const a = T(r.pts[i - 1]), b = T(r.pts[i]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 60 * k) continue; const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if ((seen[r.name] ||= []).some(q => Math.hypot(q[0] - x, q[1] - y) < 230 * k)) continue; seen[r.name].push([x, y]); let t = Math.atan2(b[1] - a[1], b[0] - a[0]); if (Math.abs(t) > Math.PI / 2) t += Math.PI; g.save(); g.translate(x, y); g.rotate(t); g.fillText(r.name.replace(/^[NSEW] /, ''), 0, .5 * k); g.restore(); } }
  }
  draw(cv, G, big) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, me = G.state === 'foot' ? G.me : G.eng, foot = G.state === 'foot', yaw = big ? Math.PI : foot ? G.yaw : G.eng.yaw, sp = Math.abs(G.eng.v), z = this.z = big ? Math.min(W, H) / 640 : (this.z || 1) + ((foot ? 2.3 : 1.35 - Math.min(.45, sp * .025)) * (W / 260) - (this.z || 1)) * .08, k = this.k, A = this.box, cx = W / 2, cy = big ? H / 2 : H * .66, fx = big ? (G.eng.x + (G.dest?.x ?? G.eng.x)) / 2 : me.x, fz = big ? (G.eng.z + (G.dest?.z ?? G.eng.z)) / 2 : me.z, s = Math.sin(yaw), c = Math.cos(yaw), T = (x, y) => { const dx = x - fx, dz = y - fz; return [cx - (dx * c - dz * s) * z, cy - (dx * s + dz * c) * z]; };
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#39443a'; g.fillRect(0, 0, W, H); g.save(); g.translate(cx, cy); g.rotate(yaw + Math.PI); g.scale(z / k, z / k); g.drawImage(G.quizMap ? this.plain : this.sheet, (A[0] - fx) * k, (A[1] - fz) * k); g.restore();
    if (G.route?.length > 1 && G.dest) { g.lineJoin = g.lineCap = 'round'; for (const [w, q] of [[Math.max(5, 7 * z), '#5a4a00'], [Math.max(3, 5 * z), '#ffd21f']]) { g.strokeStyle = q; g.lineWidth = w; g.beginPath(); if (!foot) g.moveTo(...T(G.eng.x, G.eng.z)); G.route.slice(foot ? 0 : 1).forEach((p, i) => g[foot && !i ? 'moveTo' : 'lineTo'](...T(...p))); g.stroke(); } }
    const u = W / 260, dot = (x, y, col, r, txt) => { let [X, Y] = T(x, y); const m = 13 * u; X = clamp(X, m, W - m); Y = clamp(Y, m, H - m); g.fillStyle = '#000a'; g.beginPath(); g.arc(X, Y, (r + 2) * u, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(X, Y, r * u, 0, 7); g.fill(); if (txt) { g.fillStyle = '#fff'; g.font = `800 ${r * 1.5 * u}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, X, Y + .5 * u); } };
    for (const q of G.traffic.cars) if (!q.dead) { const p = T(q.x, q.z); if (p[0] > 0 && p[0] < W && p[1] > 0 && p[1] < H) { g.fillStyle = '#eef3ff'; g.fillRect(p[0] - 2 * u, p[1] - 2 * u, 4 * u, 4 * u); } } const h = G.town.hydrant; if (h) dot(h.x, h.z, '#2f7fe0', 6, 'H'); if (G.tanker) dot(G.tanker.e.x, G.tanker.e.z, '#e88a1a', 6, 'T'); for (const q of G.aid.units) if (q.e.o.visible) dot(q.e.x, q.e.z, '#c9a227', 6, q.name[0]); if (G.medic) dot(G.medic.e.x, G.medic.e.z, '#e88a1a', 6, 'A');
    if (foot) dot(G.eng.x, G.eng.z, '#d8302a', 7, 'E'); for (const q of G.trail?.dots() || []) dot(q.x, q.z, '#5c9a4a', 6, 'W'); for (const m of G.blips?.() || []) dot(m.x, m.z, m.c || '#ffd21f', 7, m.i); if (G.dest) { const p = .5 + .5 * Math.sin(G.time * 5); dot(G.dest.x, G.dest.z, G.dest.c || '#ff4a2e', 7.5 + p * 1.5, G.dest.i || '!'); }
    { const [X, Y] = T(me.x, me.z); g.save(); g.translate(X, Y); if (big) g.rotate(Math.PI - (foot ? G.yaw : G.eng.yaw)); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(0, -10 * u); g.lineTo(7.5 * u, 8 * u); g.lineTo(0, 4 * u); g.lineTo(-7.5 * u, 8 * u); g.closePath(); g.stroke(); g.fill(); g.restore(); }
    if (!big) { const a = yaw + Math.PI, R = [Math.sin(a), -Math.cos(a)], m = Math.min((W / 2 - 11 * u) / Math.max(.001, Math.abs(R[0])), (R[1] < 0 ? cy - 11 * u : H - cy - 11 * u) / Math.max(.001, Math.abs(R[1]))); g.fillStyle = '#000b'; g.beginPath(); g.arc(cx + R[0] * m, cy + R[1] * m, 8.5 * u, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `700 ${12 * u}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', cx + R[0] * m, cy + R[1] * m + .5 * u); }
  }
}

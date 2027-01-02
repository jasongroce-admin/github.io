// The gear locker: who you are, what you wear on a fire, what you wear on a medical run.
import { PD_DOOR } from './townhall.js';
import { HAIRS, PLAYER } from './person.js';
import { retire, forget, bodyKey } from './wardrobe.js';
import { pic, skinOf } from './fitted.js';
import { sizeShape, sizeOf, flesh } from './build.js';
import { WORKOUT } from './workout.js';
import { HERO, hairFile } from './hero.js';
const $ = id => document.getElementById(id), KEY = 'vfd-kennard-look';
const DUTY = { topKind: 'crew', top: '#1f2b45', top2: '#e9ecee', collar: 1, jacket: 0, sleeve: 1.96, legKind: 'plain', legs: '#1b2233', hat: '#1a2338', nitrile: 1, boots: 1, glasses: 0 };
const COP = { topKind: 'police', top: '#1c2436', top2: '#e9ecee', jacket: 0, sleeve: .62, legKind: 'plain', legs: '#1a2030', hat: 0, nitrile: 0, boots: 1, glasses: 0, collar: 1, shoe: '#141415' };
const START = { person: { shape: { female: 0, heavy: 0, slim: 0, strong: .5, old: 0, african: 0, asian: 0, jaw: .3, squareFace: .3, roundFace: 0, nose: 0, noseLong: 0, brow: 0, full: 0, belly: 0, arms: 0, legs: 0 }, tall: 1.02, skin: PLAYER.skin, hair: PLAYER.hair, hairStyle: 'short', beard: 0, eyes: '#5b4630' }, police: { ...COP }, gear: { coat: '#b0915a', trim: 'lime', trimStyle: 'triple', helmet: '#a51518', num: '17', name: 'KENNARD', gloves: '#8d6c42', rank: 'Engine' }, duty: { ...DUTY }, workout: { ...WORKOUT } };
// Skin runs from light to deep in small steps. A row that ends in 'any' takes any color at all.
const TONES = ['#e6b898', '#dba888', '#cf9b77', '#c08a66', '#ad7c58', '#9a7156', '#86614a', '#745542', '#634a3a', '#543f32', '#453228'], bright = c => parseInt(c.slice(1, 3), 16) * .3 + parseInt(c.slice(3, 5), 16) * .59 + parseInt(c.slice(5, 7), 16) * .11;
const sw = l => l.map(c => [c, c]), RANGE = { size: [-1, 1, .05, 'Slim', 'Heavy'], strong: [0, 1, .05, 'Soft', 'Strong'], belly: [-1, 1, .1, 'Less', 'More'], arms: [-1, 1, .1, 'Less', 'More'], legs: [-1, 1, .1, 'Less', 'More'], tall: [.9, 1.1, .01, 'Short', 'Tall'] };
const CLOTHES = ['#20242c', '#5d6370', '#f2f2ea', '#2f7d5b', '#2f62b5', '#1f3f78', '#7a3f8f', '#c23b3b', '#e8604f', '#e0a020', '#c9dc1c', '#d96a94'];
const ROWS = {
  person: [
    ['Body', 'mix', [['Woman', { female: 1 }], ['Man', { female: 0 }]]], ['Build', 'mix', [['Slim', { slim: .8, heavy: 0, full: 0, strong: 0 }], ['Average', { slim: 0, heavy: 0, full: 0, strong: .15 }], ['Strong', { slim: 0, heavy: 0, full: 0, strong: .9 }], ['Heavy', { slim: 0, heavy: .85, full: 0, strong: .3 }], ['Heaviest', { slim: 0, heavy: 1, full: 1, strong: .3 }]]],
    ['Size', 'size', 'range'], ['Muscle', 'strong', 'range'], ['Height', 'tall', 'range'], ['Middle', 'belly', 'range'], ['Arms', 'arms', 'range'], ['Legs', 'legs', 'range'], ['Age', 'mix', [['Young', { old: 0 }], ['Middle', { old: .45 }], ['Older', { old: .9 }]]],
    ['Face', 'mix', [['Even', { jaw: 0, squareFace: .1, roundFace: 0, nose: 0, noseLong: 0, brow: 0, african: 0, asian: 0 }], ['Square', { jaw: .6, squareFace: .9, roundFace: 0, nose: .2, noseLong: 0, brow: .5, african: 0, asian: 0 }], ['Round', { jaw: -.2, squareFace: 0, roundFace: .9, nose: .3, noseLong: 0, brow: 0, african: 0, asian: 0 }], ['Sharp', { jaw: -.4, squareFace: 0, roundFace: 0, nose: -.2, noseLong: .7, brow: .3, african: 0, asian: 0 }], ['Broad', { african: .8, asian: 0, jaw: .1, squareFace: 0, roundFace: 0, noseLong: 0 }], ['Soft', { asian: .8, african: 0, jaw: 0, squareFace: 0, roundFace: 0, noseLong: 0 }]]],
    ['Skin', 'skin', sw(TONES)], ['Hair', 'hairStyle', [['Short', 'short'], ['Side part', 'side'], ['Buzz', 'buzz'], ['Tied back', 'bun'], ['Long', 'long'], ['None', 'bald']]], ['Hair color', 'hair', sw(HAIRS), 'any'], ['Beard', 'beard', [['None', 0], ['Mustache', 'mustache'], ['Full', 'full']]], ['Eyes', 'eyes', ['#5b4630', '#3a2a1e', '#4f6b4a', '#5b7a8c', '#6d7378'].map(c => [c, c])]],
  gear: [
    ['Coat and pants', 'coat', ['#b0915a', '#c9b077', '#8a6b3c', '#2b2c2e', '#3e4a3a', '#6b2320'].map(c => [c, c]), 'any'], ['Trim', 'trim', [['Lime', 'lime'], ['Orange', 'orange'], ['Silver', 'silver'], ['Red', 'red']]], ['Trim cut', 'trimStyle', [['Triple', 'triple'], ['Two tone', 'two']]],
    ['Helmet', 'helmet', ['#a51518', '#e9e6dc', '#17181a', '#e0b818', '#1f4fa0', '#c9541b'].map(c => [c, c]), 'any'], ['Shield', 'rank', [['Engine', 'Engine'], ['Rescue', 'Rescue'], ['Captain', 'Captain'], ['Chief', 'Chief']]], ['Gloves', 'gloves', ['#8d6c42', '#c9a86a', '#2a2a2a'].map(c => [c, c])], ['Helmet number', 'num', 'text', 3], ['Name on the coat', 'name', 'text', 12]],
  police: [
    ['Sleeves', 'sleeve', [['Short', .62], ['Long', 1.96]]], ['Shirt', 'top', ['#1c2436', '#17181a', '#6b6a52', '#8d8568', '#dfe2e4', '#3c4048'].map(c => [c, c]), 'any'], ['Lettering', 'top2', ['#e9ecee', '#d6b445', '#c9dc1c'].map(c => [c, c])], ['Pants', 'legs', ['#1a2030', '#17181a', '#5d584c', '#6b6a52'].map(c => [c, c]), 'any'], ['Cap', 'hat', [['None', 0], ['Navy', '#1a2338'], ['Black', '#17181a'], ['Tan', '#8d8568']]], ['Glasses', 'glasses', [['None', 0], ['Wear', 1]]]],
  duty: [
    ['Shirt or jacket', 'jacket', [['Uniform shirt', 0], ['Field jacket', 1]]], ['Color', 'top', ['#1f2b45', '#17181a', '#7a1f1f', '#6d7378', '#d8d6cf', '#3d4a2f'].map(c => [c, c]), 'any'], ['Lettering', 'top2', ['#e9ecee', '#d6b445', '#c9dc1c', '#17181a'].map(c => [c, c])], ['Pants', 'legs', ['#1b2233', '#17181a', '#5d584c', '#33466b'].map(c => [c, c]), 'any'], ['Cap', 'hat', [['None', 0], ['Navy', '#1a2338'], ['Red', '#7a1f1f'], ['Black', '#17181a']]], ['Glasses', 'glasses', [['None', 0], ['Wear', 1]]]],
  workout: [
    ['Wear it in free roam', 'on', [['Yes', 1], ['No', 0]]], ['Top', 'top', [['T-shirt', 'tee'], ['Tank', 'tank'], ['Long sleeve', 'long'], ['Jacket', 'jacket']]], ['Top color', 'topColor', sw(CLOTHES), 'any'], ['Bottoms', 'bottom', [['Shorts', 'shorts'], ['Tights', 'tights'], ['Track pants', 'pants']]], ['Bottoms color', 'bottomColor', sw(CLOTHES), 'any'],
    ['Trim', 'trim', sw(CLOTHES), 'any'], ['Shoes', 'shoe', sw(CLOTHES), 'any'], ['Socks', 'sock', sw(['#f2f2ea', '#20242c', '#5d6370', '#c9dc1c']), 'any'], ['Head', 'head', [['Nothing', 'none'], ['Sweatband', 'band'], ['Cap', 'cap']]], ['Head color', 'headColor', sw(CLOTHES), 'any']]
};
/** The hair that was picked last, so its file can come with the first ones. */
export const savedHair = () => { try { const p = JSON.parse(localStorage.getItem(KEY) || '{}').person || {}; return p.hairStyle === 'short' && p.shape?.female > .5 ? 'bun' : p.hairStyle || 'short'; } catch { return 'short'; } };
const clone = o => JSON.parse(JSON.stringify(o)), HEX = /^#[0-9a-f]{6}$/i;
export class Locker {
  constructor(G) { this.G = G; this.d = clone(START); this.tab = 'gear'; try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) this.take(s); } catch { } }
  take(s) { // a save is only trusted value by value: a listed choice, a number inside its range, or a plain color
    for (const g of ['person', 'gear', 'duty', 'police', 'workout']) for (const [, k, opts, any] of ROWS[g]) { const v = s[g]?.[k]; if (k === 'mix' || v === undefined) continue;
      if (opts === 'range') { if (k === 'tall' && +v >= RANGE.tall[0] && +v <= RANGE.tall[1]) this.d[g][k] = +v; } else if (opts === 'text') this.d[g][k] = String(v).replace(/[^A-Za-z0-9 .'-]/g, '').slice(0, 12); else if (opts.some(o => o[1] === v) || any === 'any' && HEX.test(v)) this.d[g][k] = v; }
    for (const k of Object.keys(START.person.shape)) { const v = +s.person?.shape?.[k]; if (v >= -1 && v <= 1) this.d.person.shape[k] = v; } }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { } }
  who() { const p = this.d.person; return { ...p, shape: { ...p.shape, ...HERO.ready && { hero: 1 } }, deep: p.shape.african > .4 || bright(p.skin) < 100 }; }
  fire() { return { ...this.who(), ...this.d.gear, wear: 'turnout', hairStyle: this.d.person.hairStyle }; }
  duty() { const u = this.d.duty; return { ...this.who(), ...DUTY, ...u, wear: 'street', sleeve: u.jacket ? 1.96 : .62, bareTo: u.jacket ? 1.96 : .62, ...this.face && { hat: 0 } }; }
  police() { const u = this.d.police; return { ...this.who(), ...COP, ...u, wear: 'street', bareTo: u.sleeve, ...this.face && { hat: 0 } }; }
  // While you look at your own face and hair there is no cap in the way. It goes back on with the uniform.
  caps(face) { this.face = face; const G = this.G; if (this.on !== 'workout' && (G.doc.look.hat || 0) !== (this.duty().hat || 0)) this.dress('duty'); if (G.cop.look.wear !== 'workout' && (G.cop.look.hat || 0) !== (this.police().hat || 0)) this.dress('police'); for (const p of [G.doc, G.cop]) p.eyesOn = null; }
  workout() { const u = this.d.workout; return { ...this.who(), wear: 'workout', workout: { ...u }, hat: u.head === 'cap' ? u.headColor : 0 }; }
  // One person wears both the medical uniform and the workout clothes, so ask for one or the other.
  suit(which) { if (this.on !== which) this.dress(which); }
  roam() { this.suit(this.d.workout.on ? 'workout' : 'duty'); }
  // ---------- places to change in free roam ----------
  // Police change at the trunk of the patrol car or by the vests in the police office. Fire and EMS change at the coat racks in
  // the garage, or at the back of their own truck.
  sporty() { return this.G.me?.look?.wear === 'workout'; }
  swap() { // what the E key offers at one of those places
    const G = this.G, r = G.role; if (G.state !== 'foot' || G.fading || G.pd.talk || G.me.carry || !(r === 'police' ? G.call?.id === 'patrol' && !G.pd.S && !G.pd.custody : G.call?.roam)) return null; const gear = r === 'fire' && G.me !== G.fireMe && (this.sporty() || G.call.s?.pager);
    return gear ? [() => this.change2('fire'), 'Change into turnout gear'] : this.sporty() ? [() => this.change2(r === 'police' ? 'police' : 'duty'), 'Change into uniform'] : r !== 'police' && G.call.s?.pager ? null : [() => this.change2('workout'), 'Change into workout clothes']; }
  change2(which) {
    const G = this.G; G.sound.tone(320, .05, 0, .05, 'triangle'); G.sound.tone(260, .06, .09, .05, 'triangle'); G.fade(() => { const a = G.me, b = which === 'fire' ? G.fireMe : G.role === 'police' ? G.cop : G.doc; if (which !== 'fire') this.dress(which, b); else b.setMask(false);
      if (b !== a) { b.place(a.x, a.z, a.yaw); b.vx = b.vz = 0; b.hp = a.hp; b.stowed = false; b.tool = 5; b.root.visible = true; a.root.visible = false; a.firstPerson(false); G.me = b; } const C = G.pd.held; if (C && which === 'police') { G.pd.held = null; G.hint('In uniform. Rolling to the call.', 5); G.after(1.4, () => { G.nextCall = C; }); } else G.hint(which === 'workout' ? 'Dressed for a run. If a call comes in, change back first.' : G.call?.s?.pager ? 'You are dressed. Get to your truck.' : 'You are ready for a call.', 5); }); }
  // Parked by the ramp at the town hall, the trunk is an arm's length from people going up to the door. There the uniform is
  // inside the police office only.
  byHall() { const c = this.G.car; return Math.hypot(c.x - 37.5, c.z + 4.05) < 7; }
  ride() { const G = this.G; return G.role === 'police' ? G.car : G.role === 'ems' ? G.amb : G.truck; }
  trunk(m) { const G = this.G, e = this.ride(), h = !(G.role === 'police' && this.byHall()) && !G.room && e.o.visible && Math.abs(e.v || 0) < .3 && e.inside(m.x, m.z, 1.2); return h && h.f < -e.L / 2 && Math.abs(h.l) < 1.4 ? this.swap() : null; }
  trunkMark() { const G = this.G, e = this.ride(); if (G.room || !this.sporty() || !this.swap()) return []; const hall = G.role === 'police' && this.byHall(), p = hall ? { x: PD_DOOR.x, z: PD_DOOR.z + .6 } : e.local(0, 0, -e.L / 2 - .3); return Math.hypot(p.x - G.me.x, p.z - G.me.z) < 40 || G.pd.held ? [{ x: p.x, z: p.z, y: hall ? PD_DOOR.y + 1.8 : 1.7, t: hall ? 'Uniform inside' : 'Uniform', c: '#ffd21f' }] : []; }
  dress(which, to) {
    const G = this.G, P = to || which === 'police' ? to || G.cop : which === 'fire' ? G.fireMe : G.doc, old = P.skins?.map(m => m.material) || [], was = P.look, soft = P.flesh; if (P === G.doc) this.on = which;
    P.wearLook(this[which]()); if (which === 'workout') flesh(P, .75); if (which === 'fire') P.setMask(false);
    for (const g of soft?.own || []) g.dispose(); for (const m of old) for (const q of [m, m.userData.base]) if (q && !this.used(q)) retire(q);
    if (was && ![G.doc, G.fireMe, G.cop, G.op, ...(G.people || [])].some(p => p?.look && bodyKey(p.look) === bodyKey(was))) forget(was); }
  used(m) { const G = this.G; return [G.doc, G.fireMe, G.cop, G.op, ...(G.people || [])].some(p => p?.skins.some(q => q.material === m || q.material.userData.base === m)); }
  open() { const G = this.G; this.spin = .35; this.want = .35; G.state = 'locker'; this.whole = false; this.show(this.tab === 'person' ? 'person' : G.role === 'police' ? 'police' : this.tab === 'police' ? 'gear' : this.tab); }
  show(tab) {
    if (tab === 'person') for (const deep of [0, 1]) for (const female of [0, 1]) pic(skinOf({ deep, shape: { ...this.d.person.shape, female } }).n); // ready before they are picked
    this.flush(); this.caps(tab === 'person'); if (tab === 'person') for (const [, s] of ROWS.person.find(r => r[1] === 'hairStyle')[2]) hairFile(s); if (this.stale && tab === 'gear') { this.dress('fire'); this.stale = 0; } if (tab === 'workout') this.suit('workout'); else if (tab !== 'gear') this.suit('duty'); this.tab = tab; const G = this.G, me = tab === 'gear' ? G.fireMe : tab === 'police' || tab === 'person' && G.role === 'police' ? G.cop : G.doc; for (const p of [G.doc, G.fireMe, G.cop]) p.root.visible = p === me; G.op.root.visible = false; G.me = me; me.stowed = true; me.place(53.2, 2.4, 0); me.setMask?.(false); this.bare = tab === 'person' && !this.whole; for (const p of [G.doc, G.cop]) if (p.part.hat) p.part.hat.visible = tab !== 'person';
    for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', b.dataset.tab === tab); const box = $('rows'), d = this.d[tab]; box.replaceChildren(...ROWS[tab].map(([name, key, opts, max]) => { if (opts === 'range') return this.slide(name, key); const f = document.createElement('fieldset'), l = document.createElement('legend'); l.textContent = name; f.append(l);
      if (opts === 'text') { const i = document.createElement('input'); i.type = 'text'; i.maxLength = max; i.value = d[key]; i.setAttribute('aria-label', name); i.autocomplete = 'off'; i.oninput = () => { i.value = i.value.replace(/[^A-Za-z0-9 .'-]/g, ''); clearTimeout(this.t); this.t = setTimeout(() => { d[key] = i.value.trim() || START[tab][key]; this.change(); }, 350); }; i.onkeydown = e => e.stopPropagation(); f.append(i); return f; }
      for (const [t, v] of opts) { const b = document.createElement('button'), sw = HEX.test(t), on = key === 'mix' ? Object.entries(v).every(([k, q]) => Math.abs((d.shape[k] || 0) - q) < .01) : d[key] === v; if (sw) { b.className = 'sw'; b.style.setProperty('--c', t); b.setAttribute('aria-label', `${name} ${opts.findIndex(o => o[1] === v) + 1}`); } else b.textContent = t; b.setAttribute('aria-pressed', on); b.onclick = () => { if (key === 'mix') Object.assign(d.shape, v); else d[key] = v; if (this.tab === 'person') this.whole = name === 'Build' || name === 'Body'; this.change(); this.show(this.tab); }; f.append(b); }
      if (max === 'any') { const i = document.createElement('input'), own = !opts.some(o => o[1] === d[key]); i.type = 'color'; i.value = HEX.test(d[key]) ? d[key] : '#888888'; i.title = 'Any color'; i.setAttribute('aria-label', `${name}: any color`); if (own) i.className = 'on'; i.oninput = () => this.soon(() => { d[key] = i.value; for (const b of f.querySelectorAll('button')) b.setAttribute('aria-pressed', 'false'); i.className = 'on'; }); f.append(i); }
      return f; }));
  }
  // A slider. The body is cut again shortly after the hand stops, so it never fights the drag.
  slide(name, key) {
    const d = this.d.person, [lo, hi, step, a, b] = RANGE[key], f = document.createElement('fieldset'), l = document.createElement('legend'), i = document.createElement('input'), o = document.createElement('output'), get = () => key === 'tall' ? d.tall : key === 'size' ? sizeOf(d.shape) : d.shape[key] || 0;
    const say = () => { if (key !== 'tall') { const v = +i.value, t = lo < 0 ? 0 : .15; return Math.abs(v - t) < step * .6 ? 'Average' : v < t ? a : b; } const n = Math.round(this.heightOf() * +i.value * 39.37); return `${n / 12 | 0} ft ${n % 12} in`; };
    f.className = 'slide'; l.textContent = name + ' '; l.append(o); i.type = 'range'; i.min = lo; i.max = hi; i.step = step; i.value = get(); i.setAttribute('aria-label', name); o.textContent = say(); i.setAttribute('aria-valuetext', say());
    i.onkeydown = e => e.stopPropagation(); i.oninput = () => { o.textContent = say(); i.setAttribute('aria-valuetext', say()); const v = +i.value; if (key === 'tall') d.tall = v; else if (key === 'size') Object.assign(d.shape, sizeShape(v)); else d.shape[key] = v; this.whole = key !== 'tall'; for (const b of $('rows').children[1].querySelectorAll('button')) b.setAttribute('aria-pressed', 'false'); this.soon(() => { }); }; f.append(l, i); return f; }
  heightOf() { const S = this.G.me.S; let y = 0; for (let i = 1; i < S.P.length; i += 3) if (S.P[i] > y) y = S.P[i]; return y / S.tall; }
  soon(f) { const w = this.wait; this.wait = () => { w?.(); f(); }; clearTimeout(this.t2); this.t2 = setTimeout(() => this.flush(), 130); }
  flush() { clearTimeout(this.t2); const w = this.wait; if (!w) return; this.wait = null; w(); this.change(); this.G.me.stowed = true; this.bare = this.tab === 'person' && !this.whole; if (this.G.me.part.hat && this.tab === 'person') this.G.me.part.hat.visible = false; }
  change() { this.save(); this.dress(this.tab === 'gear' ? 'fire' : this.tab === 'police' ? 'police' : this.tab === 'workout' ? 'workout' : 'duty'); if (this.tab === 'person') { this.stale = 1; this.dress('police'); } }
  close() { this.flush(); this.caps(false); if (this.stale) this.dress('fire'); this.stale = 0; for (const p of [this.G.doc, this.G.cop]) if (p.part.hat) p.part.hat.visible = true; this.G.op.root.visible = true; }
  reset() { clearTimeout(this.t2); this.wait = null; this.d = clone(START); this.save(); this.dress('fire'); this.dress(this.tab === 'workout' ? 'workout' : 'duty'); this.dress('police'); this.show(this.tab); }
}

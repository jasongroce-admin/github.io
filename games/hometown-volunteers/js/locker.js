// The gear locker: who you are, what you wear on a fire, what you wear on a medical run.
import { SKINS, HAIRS, PLAYER } from './person.js';
import { retire } from './wardrobe.js';
const $ = id => document.getElementById(id), KEY = 'vfd-kennard-look';
const DUTY = { topKind: 'crew', top: '#1f2b45', top2: '#e9ecee', collar: 1, jacket: 0, sleeve: 1.96, legKind: 'plain', legs: '#1b2233', hat: '#1a2338', nitrile: 1, boots: 1, glasses: 0 };
const COP = { topKind: 'police', top: '#1c2436', top2: '#e9ecee', jacket: 0, sleeve: .62, legKind: 'plain', legs: '#1a2030', hat: 0, nitrile: 0, boots: 1, glasses: 0, collar: 1, shoe: '#141415' };
const START = { person: { shape: { female: 0, heavy: 0, slim: 0, strong: .5, old: 0, african: 0, asian: 0, jaw: .3, squareFace: .3, roundFace: 0, nose: 0, noseLong: 0, brow: 0 }, tall: 1.02, skin: PLAYER.skin, hair: PLAYER.hair, hairStyle: 'short', beard: 0, eyes: '#5b4630' }, police: { ...COP }, gear: { coat: '#b0915a', trim: 'lime', trimStyle: 'triple', helmet: '#a51518', num: '17', name: 'KENNARD', gloves: '#8d6c42', rank: 'Engine' }, duty: { ...DUTY } };
const ROWS = {
  person: [
    ['Body', 'mix', [['Woman', { female: 1 }], ['Man', { female: 0 }]]], ['Build', 'mix', [['Slim', { slim: .8, heavy: 0, strong: 0 }], ['Average', { slim: 0, heavy: 0, strong: .15 }], ['Strong', { slim: 0, heavy: 0, strong: .9 }], ['Heavy', { slim: 0, heavy: .85, strong: .3 }]]],
    ['Height', 'tall', [['Short', .94], ['Medium', 1], ['Tall', 1.05]]], ['Age', 'mix', [['Young', { old: 0 }], ['Middle', { old: .45 }], ['Older', { old: .9 }]]],
    ['Face', 'mix', [['Even', { jaw: 0, squareFace: .1, roundFace: 0, nose: 0, noseLong: 0, brow: 0 }], ['Square', { jaw: .6, squareFace: .9, roundFace: 0, nose: .2, noseLong: 0, brow: .5 }], ['Round', { jaw: -.2, squareFace: 0, roundFace: .9, nose: .3, noseLong: 0, brow: 0 }], ['Sharp', { jaw: -.4, squareFace: 0, roundFace: 0, nose: -.2, noseLong: .7, brow: .3 }], ['Broad', { african: .8, asian: 0, jaw: .1 }], ['Soft', { asian: .8, african: 0, jaw: 0 }]]],
    ['Skin', 'skin', SKINS.map(c => [c, c])], ['Hair', 'hairStyle', [['Short', 'short'], ['Side part', 'side'], ['Buzz', 'buzz'], ['Tied back', 'bun'], ['Long', 'long'], ['None', 'bald']]], ['Hair color', 'hair', HAIRS.map(c => [c, c])], ['Beard', 'beard', [['None', 0], ['Mustache', 'mustache'], ['Full', 'full']]], ['Eyes', 'eyes', ['#5b4630', '#3a2a1e', '#4f6b4a', '#5b7a8c', '#6d7378'].map(c => [c, c])]],
  gear: [
    ['Coat and pants', 'coat', ['#b0915a', '#c9b077', '#8a6b3c', '#2b2c2e', '#3e4a3a', '#6b2320'].map(c => [c, c])], ['Trim', 'trim', [['Lime', 'lime'], ['Orange', 'orange'], ['Silver', 'silver'], ['Red', 'red']]], ['Trim cut', 'trimStyle', [['Triple', 'triple'], ['Two tone', 'two']]],
    ['Helmet', 'helmet', ['#a51518', '#e9e6dc', '#17181a', '#e0b818', '#1f4fa0', '#c9541b'].map(c => [c, c])], ['Shield', 'rank', [['Engine', 'Engine'], ['Rescue', 'Rescue'], ['Captain', 'Captain'], ['Chief', 'Chief']]], ['Gloves', 'gloves', ['#8d6c42', '#c9a86a', '#2a2a2a'].map(c => [c, c])], ['Helmet number', 'num', 'text', 3], ['Name on the coat', 'name', 'text', 12]],
  police: [
    ['Sleeves', 'sleeve', [['Short', .62], ['Long', 1.96]]], ['Shirt', 'top', ['#1c2436', '#17181a', '#6b6a52', '#8d8568', '#dfe2e4', '#3c4048'].map(c => [c, c])], ['Lettering', 'top2', ['#e9ecee', '#d6b445', '#c9dc1c'].map(c => [c, c])], ['Pants', 'legs', ['#1a2030', '#17181a', '#5d584c', '#6b6a52'].map(c => [c, c])], ['Cap', 'hat', [['None', 0], ['Navy', '#1a2338'], ['Black', '#17181a'], ['Tan', '#8d8568']]], ['Glasses', 'glasses', [['None', 0], ['Wear', 1]]]],
  duty: [
    ['Shirt or jacket', 'jacket', [['Uniform shirt', 0], ['Field jacket', 1]]], ['Color', 'top', ['#1f2b45', '#17181a', '#7a1f1f', '#6d7378', '#d8d6cf', '#3d4a2f'].map(c => [c, c])], ['Lettering', 'top2', ['#e9ecee', '#d6b445', '#c9dc1c', '#17181a'].map(c => [c, c])], ['Pants', 'legs', ['#1b2233', '#17181a', '#5d584c', '#33466b'].map(c => [c, c])], ['Cap', 'hat', [['None', 0], ['Navy', '#1a2338'], ['Red', '#7a1f1f'], ['Black', '#17181a']]], ['Glasses', 'glasses', [['None', 0], ['Wear', 1]]]]
};
const clone = o => JSON.parse(JSON.stringify(o)), HEX = /^#[0-9a-f]{6}$/i;
export class Locker {
  constructor(G) { this.G = G; this.d = clone(START); this.tab = 'gear'; try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) this.take(s); } catch { } }
  take(s) { for (const g of ['person', 'gear', 'duty', 'police']) for (const [, k, opts] of ROWS[g]) { const v = s[g]?.[k]; if (k === 'mix' || v === undefined) continue; if (opts === 'text') this.d[g][k] = String(v).replace(/[^A-Za-z0-9 .'-]/g, '').slice(0, 12); else if (opts.some(o => o[1] === v)) this.d[g][k] = v; } for (const k of Object.keys(START.person.shape)) { const v = +s.person?.shape?.[k]; if (v >= -1 && v <= 1) this.d.person.shape[k] = v; } }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { } }
  fire() { return { ...this.d.person, ...this.d.gear, wear: 'turnout', hairStyle: this.d.person.hairStyle }; }
  duty() { const u = this.d.duty; return { ...this.d.person, ...DUTY, ...u, wear: 'street', sleeve: u.jacket ? 1.96 : .62, bareTo: u.jacket ? 1.96 : .62 }; }
  police() { const u = this.d.police; return { ...this.d.person, ...COP, ...u, wear: 'street', bareTo: u.sleeve }; }
  dress(which) { const G = this.G, P = which === 'police' ? G.cop : which === 'duty' ? G.doc : G.fireMe, old = P.skins?.map(m => m.material) || []; P.wearLook(which === 'police' ? this.police() : which === 'duty' ? this.duty() : this.fire()); if (which === 'fire') P.setMask(false); for (const m of old) if (!this.used(m)) retire(m); }
  used(m) { const G = this.G; return [G.doc, G.fireMe, G.cop, G.op, ...(G.people || [])].some(p => p?.skins.some(q => q.material === m)); }
  open() { const G = this.G; this.spin = .35; this.want = .35; G.state = 'locker'; this.show(this.tab === 'person' ? 'person' : G.role === 'police' ? 'police' : this.tab === 'police' ? 'gear' : this.tab); }
  show(tab) {
    if (this.stale && tab === 'gear') { this.dress('fire'); this.stale = 0; } this.tab = tab; const G = this.G, me = tab === 'gear' ? G.fireMe : tab === 'police' || tab === 'person' && G.role === 'police' ? G.cop : G.doc; for (const p of [G.doc, G.fireMe, G.cop]) p.root.visible = p === me; G.op.root.visible = false; G.me = me; me.stowed = true; me.place(53.2, 2.4, 0); me.setMask?.(false); this.bare = tab === 'person'; for (const p of [G.doc, G.cop]) if (p.part.hat) p.part.hat.visible = !this.bare;
    for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', b.dataset.tab === tab); const box = $('rows'), d = this.d[tab]; box.replaceChildren(...ROWS[tab].map(([name, key, opts, max]) => { const f = document.createElement('fieldset'), l = document.createElement('legend'); l.textContent = name; f.append(l);
      if (opts === 'text') { const i = document.createElement('input'); i.type = 'text'; i.maxLength = max; i.value = d[key]; i.setAttribute('aria-label', name); i.autocomplete = 'off'; i.oninput = () => { i.value = i.value.replace(/[^A-Za-z0-9 .'-]/g, ''); clearTimeout(this.t); this.t = setTimeout(() => { d[key] = i.value.trim() || START[tab][key]; this.change(); }, 350); }; i.onkeydown = e => e.stopPropagation(); f.append(i); return f; }
      for (const [t, v] of opts) { const b = document.createElement('button'), sw = HEX.test(t), on = key === 'mix' ? Object.entries(v).every(([k, q]) => Math.abs((d.shape[k] || 0) - q) < .01) : d[key] === v; if (sw) { b.className = 'sw'; b.style.setProperty('--c', t); b.setAttribute('aria-label', `${name} ${opts.findIndex(o => o[1] === v) + 1}`); } else b.textContent = t; b.setAttribute('aria-pressed', on); b.onclick = () => { if (key === 'mix') Object.assign(d.shape, v); else d[key] = v; this.change(); this.show(this.tab); }; f.append(b); } return f; }));
  }
  change() { this.save(); this.dress(this.tab === 'gear' ? 'fire' : this.tab === 'police' ? 'police' : 'duty'); if (this.tab === 'person') { this.stale = 1; this.dress('police'); } }
  close() { if (this.stale) this.dress('fire'); this.stale = 0; for (const p of [this.G.doc, this.G.cop]) if (p.part.hat) p.part.hat.visible = true; this.G.op.root.visible = true; }
  reset() { this.d = clone(START); this.save(); this.dress('fire'); this.dress('duty'); this.dress('police'); this.show(this.tab); }
}

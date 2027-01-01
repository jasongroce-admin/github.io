// Everybody talks out loud. Each line was recorded ahead of time, one sentence at a time, with Kokoro, a free speech model
// (Apache 2.0; see voices/make). This file picks the voice that belongs to the person, plays the sentences, and tells the
// mouths when to move. The voice always follows the body you can see: a woman's body gets a woman's voice.
import { pieces, sentences } from './words.js';
import { VOLUME } from './audio.js';
import { named } from './notes.js';
const HOME = new URL('../voices/', import.meta.url), TOWN = { m: ['m1', 'm2', 'm3', 'm4'], f: ['f1', 'f2', 'f3', 'f4'] }, SILENT = /^(Your report|The battery|Radio|Report|Evidence|What you see|At the piano|In the freezer|The letter|The scarecrow|Your meter|Key board|Medicine bag|Both|Through the window|Everybody)/;
const HIS = /\b(david|mark|guy|alex|daniel|fred|george|james|eric|aaron|arthur|gordon|ryan|christopher|roger|steffan|andrew|brian|tom|male)\b/i, HERS = /\b(samantha|zira|karen|moira|tessa|victoria|allison|ava|susan|aria|jenny|michelle|emma|ana|sonia|libby|hazel|nicky|serena|kate|catherine|joanna|female)\b/i;
// Names that say which sex they are
const ROLE = { Mom: 'f', Daughter: 'f', 'His wife': 'f', 'Somebody’s grandma': 'f', Dad: 'm', Grandpa: 'm', 'Brother-in-law': 'm', 'Stubborn Stan': 'm', 'Wheezy Walt Huffington': 'm', Kevin: 'm' };
const num = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }, base = n => (n || '').split(',')[0].trim(), KEEP = 160;

// A face up close asks here whether its own line is playing, and how loud it is right now.
export const mouth = { face: null, text: '', v: null, claim(f, t) { this.face = f; this.text = t; }, of(f) { return f === this.face && this.v?.now && this.v.now.text === this.text ? this.v.now.over ? null : this.v.level() : null; } };

export class Voice {
  constructor(G) { this.G = G; this.now = null; this.buf = new Map(); this.kept = new Map(); this.missed = []; this.muted = false; try { this.muted = localStorage.getItem('hv-voices') === 'off'; } catch { } mouth.v = this; this.ready = fetch(new URL('index.json', HOME)).then(r => r.json()).then(d => { this.d = d; this.has = Object.fromEntries(Object.entries(d.has).map(([k, s]) => [k, new Set(s.match(/.{12}/g))])); }).catch(() => { this.d = null; }); }
  // Made on the click that starts a call, because a browser only allows sound after one.
  start() { if (this.c) { if (!this.held) this.c.resume?.(); return; } try {
    const C = this.c = new (window.AudioContext || window.webkitAudioContext)(), out = this.out = C.createGain(), soft = C.createDynamicsCompressor(); this.ear = C.createAnalyser(); this.ear.fftSize = 512; this.wave = new Uint8Array(512); soft.threshold.value = -16; soft.ratio.value = 3; out.connect(soft).connect(C.destination);
    this.near = C.createGain(); this.near.connect(this.ear); this.ear.connect(out);
    const lo = C.createBiquadFilter(), hi = C.createBiquadFilter(), g = C.createGain(); lo.type = 'highpass'; lo.frequency.value = 320; hi.type = 'lowpass'; hi.frequency.value = 3600; g.gain.value = 1.25; this.air = lo; lo.connect(hi).connect(g).connect(this.ear);
    this.clock = setInterval(() => this.tick(), 90); } catch { this.c = null; } }
  toggle() { this.muted = !this.muted; try { localStorage.setItem('hv-voices', this.muted ? 'off' : 'on'); } catch { } if (this.muted) this.stop(); return this.label(); }
  label() { return this.muted ? 'Voices: off' : 'Voices: on'; }
  get loud() { return this.muted ? 0 : [1, .5, 0][this.G.sound.level] ?? VOLUME[this.G.sound.level][1]; }
  // Pausing the game stops the talking in the middle of a word, and picks it up again after.
  tick() { const G = this.G, hold = G.state === 'pause' || document.hidden; if (hold !== !!this.held) { this.held = hold; hold ? this.c.suspend?.() : this.c.resume?.(); if (this.now?.own) hold ? speechSynthesis.pause() : speechSynthesis.resume(); } if (this.now && /^(menu|report|locker)$/.test(G.state)) this.stop(); const n = this.now; if (n && !hold) { this.out.gain.setTargetAtTime(this.loud, this.c.currentTime, .05); if (!this.loud) this.stop(); else if (n.end && this.c.currentTime > n.end) n.over = true; else if (!n.end && !n.own && performance.now() - n.t0 > 9000) n.over = true; } const d = n && !n.over && n.end ? .5 : 1; if (d !== this.dim && G.sound.on) { this.dim = d; G.sound.duck?.(d); } }

  // ---------- who ----------
  // The person on screen with this name, if there is one.
  body(who) {
    const G = this.G, n = base(who), P = G.patient, one = !n.includes(' '), is = q => !!q && (base(q) === n || one && base(q).split(' ')[0] === n), same = p => p && (is(p.name) || is(p.folk?.n)); if (G.names && G.namesFor === G.call) { if (n === G.names[0]) return P?.p; if (n === base(G.names[1])) return this.kin(who); } if (P?.p && (same(P.p) || P.name && base(P.name) === n)) return P.p;
    for (const L of [G.home?.carolyn?.p ? [G.home.carolyn.p] : null, G.cast, G.pd?.folk, G.pd?.S?.p ? [G.pd.S.p] : null, G.life?.cast]) for (const p of L || []) if (same(p) && (p.on !== false)) return p;
    if (/^(Dad|Mom|Grandpa|Daughter|His wife|Brother-in-law|Family|Roommate|Neighbor|Caller)$/.test(n)) { const p = [this.kin(), P?.p].find((q, i) => q && (!ROLE[n] ? !i : this.female(q) === (ROLE[n] === 'f'))) || (ROLE[n] ? null : this.kin()); if (p || n !== 'Neighbor') return p; } if (n === 'Bystander' || n === 'Neighbor') { const m = G.me; let b = null, bd = 1e9; for (const p of [...(G.life?.cast || []), ...(G.cast || []), ...(G.pd?.folk || [])]) if (p.on !== false && p.root?.visible && m) { const d = Math.hypot(p.x - m.x, p.z - m.z) - (p.said > G.time ? 50 : 0); if (d < bd) { bd = d; b = p; } } return b; } return null;
  }
  kin() { const G = this.G; return (G.pd?.folk || []).find(p => p.on && p.root.visible && p !== G.patient?.p && p.kind !== 'medic') || null; }
  female(p) { const f = p?.look?.shape?.female; return f === undefined ? !!p?.female : f > .5; }
  // [voices to try in order, how much to shift them]
  pick(who) {
    if (!this.d || !who || SILENT.test(who)) return null; const G = this.G, n = base(who); if (n === 'You') return [[(G.me?.look?.shape?.female ?? wornFemale()) > .5 ? 'you_f' : 'you_m'], 1];
    const b = this.body(who), known = this.d.people[n] || b && (/^(Neighbor|Bystander)$/.test(n) || !n.includes(' ')) && !/^(Patient|Family|Roommate|Dad|Mom|Grandpa|Daughter)$/.test(n) && this.d.people[base(b.folk?.n || b.name)]; let sex = b ? this.female(b) ? 'f' : 'm' : known ? this.d.sex[known[0]] : ROLE[n]; if (!sex) { if (!/^(Patient|Family|Roommate|Neighbor|Bystander|Caller)$/.test(n) && n !== base(G.names?.[0]) && n !== base(G.names?.[1])) return null; sex = num(n) % 2 ? 'f' : 'm'; }
    if (known && this.d.sex[known[0]] === sex) return [TOWN[sex].includes(known[0]) ? [known[0], ...TOWN[sex].filter(v => v !== known[0])] : [known[0]], known[1] || 1];
    const old = (b?.look?.shape?.old || 0) > .6, L = TOWN[sex], h = num(n), kin = n in ROLE && !/^(Stubborn|Wheezy)/.test(n) || n === base(G.names?.[1]) || /^(Family|Roommate)$/.test(n) || n === 'Neighbor' && G.role === 'ems', sick = b && b === G.patient?.p || n === base(G.names?.[0]) || n in ROLE, one = kin ? L[1] : sick ? L[0] : old ? L[2] : L[[0, 1, 3][h % 3]]; return [[one, ...L.filter(v => v !== one)], (old ? .95 : .97) + (h >> 4) % 8 * .01];
  }

  // ---------- what ----------
  plan(who, text) { const P = this.pick(who), S = sentences(text); if (!P || !S.length) return null; for (const v of P[0]) { const H = this.has[v]; if (!H) continue; const Q = S.map(s => pieces(s, m => H.has(m))); if (Q.every(Boolean)) return { v, rate: P[1], Q }; } return P[0].some(v => this.has[v]) ? { v: null, sex: this.d.sex[P[0][0]], S } : null; }
  load(v, m) { const k = v + '/' + m; let p = this.buf.get(k); if (p) { this.buf.delete(k); this.buf.set(k, p); return p; } p = fetch(new URL(k + '.mp3' + (this.d.take?.[v] ? '?' + this.d.take[v] : ''), HOME)).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => new Promise((ok, no) => this.c.decodeAudioData(a, ok, no))); p.catch(() => this.buf.delete(k)); this.buf.set(k, p); if (this.buf.size > KEEP) this.buf.delete(this.buf.keys().next().value); return p; }
  // Fetches a line that is waiting its turn, so it starts on time.
  soon(who, text) { if (!this.c || !this.d || !this.loud) return; who = named(this.G, who); const p = this.plan(who, text); if (p?.v) for (const q of p.Q.flat()) this.load(p.v, q).catch(() => { }); }
  // from: 'radio' for the line at the top, 'panel' for somebody in front of you. air: it comes through a radio speaker.
  say(who, text, from, air) {
    this.stop(); who = named(this.G, who); if (!this.c || !this.loud) return false; const p = this.plan(who, text); if (!p) return false; if (!p.v) { this.missed.push([who, text]); return this.device(p, text, from, who); }
    const n = this.now = { who, text, from, v: p.v, src: [], t0: performance.now(), end: 0, over: false }, C = this.c; Promise.all(p.Q.flat().map(q => this.load(p.v, q))).then(B => {
      if (this.now !== n || n.over) return; let t = C.currentTime + .04, i = 0; for (const s of p.Q) { s.forEach((_, j) => { const b = B[i++], a = C.createBufferSource(); a.buffer = b; a.playbackRate.value = p.rate; a.connect(air ? this.air : this.near); a.start(t); n.src.push(a); t += b.duration / p.rate - (j < s.length - 1 ? .05 : 0); }); t += .16; } n.end = t - .1;
    }).catch(() => { if (this.now === n) n.over = true; }); return true;
  }
  // A line nobody recorded: the computer's own voice reads it, if it has one of the right sex. Your partner keeps the first one
  // and everybody else gets another one, or another pitch, so two people never sound alike. Otherwise it stays quiet.
  device(p, text, from, who) { const T = window.speechSynthesis; if (!T || !p.S) return false; const L = T.getVoices().filter(v => /^en/i.test(v.lang)), F = L.filter(v => p.sex === 'f' ? HERS.test(v.name) : HIS.test(v.name) && !/female/i.test(v.name)), n0 = base(who), mate = /^(Your partner|Partner|Rescue 17)$/.test(n0), h = num(n0); if (!F.length) return false; const v = mate || F.length < 2 ? F[0] : F[1 + h % (F.length - 1)], u = new SpeechSynthesisUtterance(p.S.join(' ')); u.voice = v; u.pitch = mate ? .85 : 1.02 + h % 5 * .06; u.rate = mate ? 1.05 : .92 + (h >> 3) % 4 * .04; u.volume = this.loud; const n = this.now = { who, text, from, own: u, src: [], t0: performance.now(), end: 0, over: false }; u.onend = u.onerror = () => { n.over = true; }; T.speak(u); return true; }
  stop(from) { const n = this.now; if (!n || from && n.from !== from) return; this.now = null; for (const a of n.src) try { a.stop(); } catch { } if (n.own) speechSynthesis.cancel(); }
  // Is somebody talking there right now?
  busy(from) { const n = this.now; return !!n && !n.over && n.from === from; }
  level() { const n = this.now; if (!n || n.over || this.held) return 0; if (n.own) return .5 + .4 * Math.sin(performance.now() / 60); if (!n.end) return 0; this.ear.getByteTimeDomainData(this.wave); let s = 0; for (const q of this.wave) s += (q - 128) ** 2; return Math.min(1, Math.sqrt(s / 512) / 128 * 4.5); }
}
const wornFemale = () => { try { const o = JSON.parse(localStorage.getItem('vfd-kennard-look') || '{}'); return o.person?.shape?.female || 0; } catch { return 0; } };

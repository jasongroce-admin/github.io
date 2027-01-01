// What you hear on the trail: air in the leaves, the creek when you come near it, your own steps, and birds that answer
// each other. All of it is made here with the game's own sound, so there is nothing to download.
import { clamp } from './util.js';
import { CREEK } from './trailground.js';
const R = Math.random;
// Each bird: [start pitch, end pitch, seconds] for every note, and the gaps between them.
const SONGS = {
  cardinal: () => { const n = 3 + Math.floor(R() * 4), L = []; for (let i = 0; i < n; i++) L.push([3900, 2100, .26, .07]); for (let i = 0; i < 5; i++) L.push([2300, 3000, .09, .05]); return L; },
  chickadee: () => R() < .5 ? [[3950, 3900, .36, .1], [3350, 3300, .42, .2]] : [[6200, 5200, .07, .02], [5600, 4600, .07, .04], ...Array.from({ length: 4 }, () => [3500, 3300, .12, .04])],
  robin: () => Array.from({ length: 7 }, (_, i) => [2100 + R() * 900, 2100 + R() * 1100, .16, i % 3 === 2 ? .28 : .05]),
  bluebird: () => [[2500, 2100, .17, .06], [2200, 2700, .13, .05], [2400, 1800, .22, .2]],
  goldfinch: () => Array.from({ length: 4 }, (_, i) => [4200 - i * 220, 3500 - i * 160, .08, .06]),
  pewee: () => [[3600, 2900, .34, .03], [2900, 3900, .42, .1]]
};
export class Ear {
  constructor(G) {
    this.G = G; const S = G.sound; this.t = 1.5; this.hoot = 22; this.L = []; if (!S.on) return; const C = S.c; this.C = C; this.out = C.createGain(); this.out.gain.value = 0; this.out.gain.setTargetAtTime(1, C.currentTime, .9); this.out.connect(S.out);
    const n = C.sampleRate * 4, b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0); let p = 0, q = 0; for (let i = 0; i < n; i++) { const w = R() * 2 - 1; p = p * .985 + w * .05; q = q * .7 + w * .3; d[i] = p * .7 + q * .28; } for (let i = 0; i < 2000; i++) d[i] = d[i] * i / 2000 + d[n - 2000 + i] * (1 - i / 2000);
    const loop = (type, f, Q, r) => { const s = C.createBufferSource(), k = C.createBiquadFilter(), g = C.createGain(); s.buffer = b; s.loop = true; s.loopEnd = (n - 2000) / C.sampleRate; s.playbackRate.value = r; k.type = type; k.frequency.value = f; k.Q.value = Q; g.gain.value = 0; s.connect(k).connect(g).connect(this.out); s.start(0, R() * 3); this.L.push(s); return { k, g, s }; };
    this.leaves = loop('bandpass', 2600, .5, 1); this.air = loop('lowpass', 420, .5, .6); this.brook = loop('bandpass', 900, .8, 1); this.trickle = loop('bandpass', 2100, 2.2, 1.35);
  }
  // A whistled note: a clean tone that slides, with soft edges. far takes the edge off.
  song(kind, vol, pan) {
    if (!this.C || !this.G.sound.on) return; const C = this.C, g = C.createGain(), P = C.createStereoPanner?.(), k = C.createBiquadFilter(); g.gain.value = vol; k.type = 'lowpass'; k.frequency.value = 2600 + vol * 60000; g.connect(k); if (P) { P.pan.value = pan; k.connect(P).connect(this.out); } else k.connect(this.out); let t = C.currentTime + .05; for (const [a, b, l, gap] of SONGS[kind]()) { const o = C.createOscillator(), e = C.createGain(); o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + l); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + Math.min(.03, l * .3)); e.gain.setValueAtTime(1, t + l * .65); e.gain.linearRampToValueAtTime(0, t + l); o.connect(e).connect(g); o.start(t); o.stop(t + l + .02); t += l + gap; }
  }
  update(dt, P) {
    if (!this.C) return; const t = this.G.time, now = this.C.currentTime, set = (q, v) => q.g.gain.setTargetAtTime(v, now, .35), gust = .5 + .3 * Math.sin(t * .31) + .2 * Math.sin(t * .83 + 1), d = Math.abs(P.s - CREEK), c = clamp(1 - d / 42) ** 2; set(this.leaves, .035 + .07 * gust * gust); set(this.air, .10 + .10 * gust); set(this.brook, c * .55); set(this.trickle, c * .30 * (1 + .3 * Math.sin(t * 3.1) * Math.sin(t * 5.3)));
    if (this.G.voice?.busy?.('radio')) { this.out.gain.setTargetAtTime(.45, now, .2); } else this.out.gain.setTargetAtTime(1, now, .6);
    this.t -= dt; if (this.t < 0) { const open = P.s < 45, L = open ? ['goldfinch', 'bluebird', 'robin'] : ['cardinal', 'chickadee', 'robin', 'pewee', 'bluebird'], k = L[Math.floor(R() * L.length)], far = R(); this.song(k, .05 * (1 - far * .8), R() * 1.6 - .8); if (R() < .4) this.G.after(2.2 + R(), () => this.G.trail?.ear === this && this.song(k, .014, R() * 1.6 - .8)); this.t = 2.4 + R() * 5.5; }
    this.hoot -= dt; if (this.hoot < 0 && P.s > 320) { this.hoot = 45 + R() * 40; const S = this.G.sound; [0, .32, .62, .98, 1.75, 2.05, 2.35, 2.72].forEach((a, i) => S.cry(i % 4 === 3 ? [330, 360, 240] : [300, 340, 320], i % 4 === 3 ? .5 : .16, .05, 'sine', 700, a)); }
    // steps: soft on grass, hollow on the planks
    this.walk = (this.walk || 0) + P.v * dt; if (this.walk > .74 && P.v > .4) { this.walk = 0; const S = this.G.sound; if (P.deck) { S.tone(92 + R() * 18, .09, 0, .11, 'sine'); S.swish(.02, 900, .07); } else { S.swish(.016 + R() * .01, P.s > 45 ? 3400 : 1900, .16); if (R() < .4) S.swish(.012, 5200, .07); } }
  }
  snort() { this.G.sound.swish(.10, 1500, .32); } croak() { this.G.sound.cry([210, 180, 130], .42, .10, 'sawtooth', 900); } plop() { this.G.sound.swish(.05, 1200, .14); this.G.sound.tone(420, .07, .02, .03); }
  chime() { this.G.sound.tone(988, .28, 0, .035); this.G.sound.tone(1319, .5, .12, .03); }
  bell() { this.G.sound.tone(660, .5, 0, .06); this.G.sound.tone(880, .8, .35, .05); }
  stop() { if (!this.C) return; const o = this.out, L = this.L; o.gain.cancelScheduledValues(0); o.gain.setTargetAtTime(0, this.C.currentTime, .12); setTimeout(() => { for (const s of L) try { s.stop(); } catch { } o.disconnect(); }, 900); this.C = null; }
}

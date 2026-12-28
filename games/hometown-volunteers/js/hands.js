// Short hands-on games for EMS skills. Each one is a step of a call: a small picture of what your hands are doing,
// a right way to do it, and a patient who reacts. A miss never ends a call. After two misses the game gets easier.
// Timing follows the public guidance listed in Training notes.
import { dist, k, mixed } from './steps.js';
import { clamp, damp } from './util.js';

const INK = '#f6f4ee', LIME = '#e4ec3a', RED = '#ff6a4d', GREEN = '#8fdc74', DIM = '#ffffff3a', W = 330, HT = 160;
let cv = null, cx = null;
const text = (t, x, y, s = 17, c = INK, a = 'center', w = 700) => { cx.font = `${w} ${s}px "Barlow Condensed","Arial Narrow",sans-serif`; cx.textAlign = a; cx.fillStyle = c; cx.fillText(t, x, y); };
const arc = (x, y, r, a, b, c, w = 6) => { cx.beginPath(); cx.arc(x, y, Math.max(0, r), a, b); cx.strokeStyle = c; cx.lineWidth = w; cx.stroke(); };
const line = (x0, y0, x1, y1, c, w = 4) => { cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.strokeStyle = c; cx.lineWidth = w; cx.lineCap = 'round'; cx.stroke(); };
const slab = (x, y, w, h, c, r = 6) => { cx.beginPath(); cx.roundRect(x, y, w, h, r); cx.fillStyle = c; cx.fill(); };

// The picture sits under the middle of the screen, and hides by itself when no game draws it.
function paint(G, title, f) {
  G.handsT = G.time; if (!cv) { cv = document.createElement('canvas'); cv.id = 'hands'; cv.setAttribute('aria-hidden', 'true'); document.getElementById('hud').append(cv); cx = cv.getContext('2d'); }
  const d = Math.min(2, devicePixelRatio || 1); if (cv.width !== W * d) { cv.width = W * d; cv.height = HT * d; }
  cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, W, HT); text(title, W / 2, 21, 18); f();
}
export function handsHud(G) { if (cv) cv.hidden = G.time - (G.handsT ?? -9) > .12 || !!G.pd.talk || G.state !== 'foot'; }

// Shared shape of a game: close enough and holding the right tool, it runs; otherwise it waits.
function game(P, tool, act, o, play) {
  return { ...o, hands: true, use: { tool, act }, at: G => dist(G.me, P.x, P.z) > 3 ? { x: P.x, z: P.z, y: 1.9, t: 'Patient', c: '#ffffff' } : null,
    enter(G, c) { c.miss = 0; c.done = 0; c.t = 0; o.enter?.(G, c); }, prog: (G, c) => c.done,
    tick(G, dt, c) {
      const on = G.tool === tool && dist(G.me, P.x, P.z) < 2.7 && !G.pd.talk; G.doing = on ? act : null; if (!on) return false;
      c.t += dt; const I = G.input; c.dx = clamp((G.handDx || 0) * 2.2, -.5, .5); G.handDx = 0; G.handLook = G.time;
      const r = play(G, dt, c, I.spray, I.sprayHit); if (r) { G.sound.tone(990, .09); G.sound.tone(1320, .12, .09); G.handLook = -9; } return r;
    } };
}
const miss = (G, c, who, t) => { c.miss++; G.sayNow(who, t); G.sound.tone(210, .16, 0, .12); };
const nice = (G, i = 0) => G.sound.tone(660 + i * 60, .1, 0, .09);

// ---------- breathing together ----------
// Two seconds in, four seconds out. It slows a scared patient down and helps COPD breathing. It is not a cure for anything else.
export function breatheWith(P, o = {}) {
  const N = o.rounds || 4, IN = 2, OUT = 4, from = { b: 0, p: 0, s: 0 }, end = { b: 18, p: 96, s: 0, ...o.end };
  return game(P, 5, 'talk', { goal: k('Hold [Left mouse] as the circle grows. Let go as it shrinks', 'Hold Use as the circle grows. Let go as it shrinks'), tip: 'In through the nose for 2. Out through tight lips for 4. They copy you', bot: (G, c) => ({ spray: c.p === undefined || c.p < IN - .05 }),
    enter() { from.b = P.s.breathing; from.p = P.s.pulse; from.s = P.s.spo2; }, ...o.step }, (G, dt, c, held, hit) => {
    if (c.p === undefined) { paint(G, 'Breathe with them', () => { arc(W / 2, 90, 34, 0, 6.3, INK, 4); text('Hold to breathe in', W / 2, 150, 17); }); if (!hit) return false; c.p = 0; c.ok = 0; c.n = 0; }
    c.p += dt; const inn = c.p < IN, g = inn ? c.p / IN : 1 - (c.p - IN) / OUT, right = held === inn; if (right) c.ok += dt; P.push = -.45 * Math.max(0, Math.sin(g * Math.PI / 2)); if (inn !== c.was) { c.was = inn; G.sound.noise?.(inn ? .12 : .2); }
    paint(G, `Breathe with them  ${c.n} of ${N}`, () => { const r = 16 + g * 38; cx.beginPath(); cx.arc(W / 2, 86, r, 0, 6.3); cx.fillStyle = right ? '#8fdc7455' : '#ff6a4d44'; cx.fill(); arc(W / 2, 86, r, 0, 6.3, right ? GREEN : RED, 5); arc(W / 2, 86, 58, 0, 6.3, DIM, 2); text(inn ? 'Hold' : 'Let go', W / 2, 92, 20); text(inn ? 'In through the nose' : 'Out through tight lips', W / 2, 154, 16, INK, 'center', 600); });
    if (c.p >= IN + OUT) { const good = c.ok / (IN + OUT) > (c.miss >= 2 ? .5 : .68); c.p = 0; c.ok = 0; c.was = undefined; if (good) { c.n++; nice(G, c.n); const f = c.n / N, l = o.lines?.[c.n - 1]; P.s.breathing = from.b + (end.b - from.b) * f; if (P.s.pulse) P.s.pulse = from.p + (end.p - from.p) * f; if (end.s) P.s.spo2 = from.s + (end.s - from.s) * f; if (l) G.sayNow(...l); } else miss(G, c, 'Your partner', c.miss ? 'Small breath, long blow. Watch the circle, not me.' : 'They lost the rhythm. Slow down and start that one again.'); c.done = c.n / N; }
    if (c.n < N) return false; P.push = 0; o.found?.(P, G); return true;
  });
}

// ---------- counting a pulse ----------
export function countPulse(P, o = {}) {
  const S = 15; return game(P, 5, 'pulse', { goal: k('Click once for every beat you feel', 'Tap Use once for every beat you feel'), tip: 'Two fingers on the wrist, below the thumb. Never your own thumb, it has a pulse too', bot: (G, c) => ({ hit: c.beat && !c.bt && (c.bt = 1) }), ...o.step }, (G, dt, c, held, hit) => {
    if (c.ask) return c.ok; const per = 60 / P.s.pulse; if (c.q === undefined) { c.q = -.9; c.n = 0; c.last = -1; c.real = 0; }
    c.q += dt; const i = Math.floor(c.q / per); if (c.q >= 0 && i !== c.last && c.q < S) { c.last = i; c.real++; c.beat = 1; c.bt = 0; c.f = 1; G.sound.tone(74, .1, 0, .3); G.sound.tone(58, .12, .09, .2); } c.f = Math.max(0, (c.f || 0) - dt * 4.5); c.h = Math.max(0, (c.h || 0) - dt * 5);
    if (hit && c.q > -.2) { c.n++; c.h = 1; } (c.w ||= []).push(c.f); if (c.w.length > 120) c.w.shift();
    paint(G, 'Count the beats for 15 seconds', () => { cx.beginPath(); c.w.forEach((v, j) => { const x = 22 + j * 1.55, y = 92 - Math.sin(Math.min(1, v) * Math.PI) * 34; j ? cx.lineTo(x, y) : cx.moveTo(x, y); }); cx.strokeStyle = LIME; cx.lineWidth = 4; cx.lineJoin = 'round'; cx.stroke(); arc(262, 82, 40, -1.57, 4.71, DIM, 6); arc(262, 82, 40, -1.57, -1.57 + 6.283 * clamp(c.q / S, 0, 1), INK, 6); text(String(c.n), 262, 96, 42 + c.h * 8, c.h > .2 ? LIME : INK); text(c.q < 0 ? 'Feel for it...' : `${Math.max(0, Math.ceil(S - c.q))} seconds left`, W / 2, 152, 16, INK, 'center', 600); });
    c.done = clamp(c.q / S, 0, 1); if (c.q < S + .3) return false;
    if (Math.abs(c.n - c.real) > (c.miss ? 4 : 2) && c.miss < 2) { miss(G, c, 'Your partner', c.n > c.real ? 'You counted more than I did. One tap for each thump. Start again.' : 'You lost a few. Do not look at the clock, just feel. Start again.'); c.q = undefined; c.w = []; return false; }
    const n = Math.abs(c.n - c.real) > 4 ? c.real : c.n, D = G.pd, ask = () => D.show({ who: 'Your partner', text: `${n} beats in 15 seconds. What do I write down?`, opts: mixed([[n * 4, 1], [n * 2, 0], [n + 15, 0]]).map(([v, ok]) => [`${v} a minute`, () => { if (ok) { P.see('Pulse'); D.close(); c.ok = 1; G.chart?.ok('Counted the pulse by hand'); if (o.then) o.then(P, G, v); else G.radio('Your partner', `${v}. Got it.`); } else D.show({ who: 'Your partner', text: 'There are four 15s in a minute. So count times four.', opts: [['Let me do that again', ask]] }); }]) }); c.ask = 1; ask(); return false;
  });
}

// ---------- blood pressure ----------
// Pump past the top number, let it fall, tap at the first thump and again when it goes quiet.
export function cuff(P, o = {}) {
  return game(P, 6, 'cuff', { goal: (G) => { const c = G.call.c; return !c.st ? k('Hold [Left mouse] to pump up the cuff', 'Hold Use to pump up the cuff')() : c.st === 1 ? k('Click when you hear the FIRST thump', 'Tap Use when you hear the FIRST thump')() : k('Click when the thumps go QUIET', 'Tap Use when the thumps go QUIET')(); }, tip: 'First thump is the top number. Silence is the bottom number. Sped up a little', bot: (G, c) => ({ spray: !c.st && !(c.full), hit: c.st === 1 ? c.heard > 0 : c.st === 2 ? c.p < c.lo - 4 : 0 }), ...o.step }, (G, dt, c, held, hit) => {
    if (c.p === undefined) { const [a, b] = P.s.bp.split('/').map(Number); c.hi = a || 120; c.lo = b || 80; c.p = 0; c.st = 0; c.per = 0; c.top = Math.min(255, c.hi + 34); } const ease = c.miss >= 2 ? 22 : 13;
    if (!c.st) { if (held) { c.p = Math.min(270, c.p + dt * 62); c.pf = (c.pf || 0) + dt; if (c.pf > .32) { c.pf = 0; G.sound.noise?.(.08); } } c.full = c.p >= c.top; if (!held && c.p > 20) { if (c.full) { c.st = 1; c.heard = 0; G.sound.noise?.(.3); } else c.p = Math.max(0, c.p - dt * 5); } }
    else { c.p -= dt * 8.5; c.per -= dt; if (c.p < c.hi && c.p > c.lo && c.per <= 0) { c.per = 60 / Math.max(40, P.s.pulse); c.heard = (c.heard || 0) + 1; c.f = 1; G.sound.tone(82, .11, 0, .42); } }
    c.f = Math.max(0, (c.f || 0) - dt * 4);
    if (c.st === 1) { if (hit) { if (!c.heard) miss(G, c, 'Your partner', 'Nothing yet. Wait for the first thump.'); else { c.a = c.p; c.st = 2; nice(G, 1); } } else if (c.p < c.hi - ease - 12) { miss(G, c, 'Your partner', 'That was the first thump, back there. Give the arm a second and pump it up again.'); c.st = 0; c.p = 21; } }
    else if (c.st === 2) { if (hit && c.p > c.lo + ease * .6) miss(G, c, 'Your partner', 'Still thumping. Wait until you hear nothing.'); else if (hit && c.p <= c.lo + ease * .6 || c.p < c.lo - ease - 10) { P.see('Blood pressure'); nice(G, 3); G.chart?.ok('Took a blood pressure by hand'); if (o.then) o.then(P, G); else G.radio('Your partner', `${c.hi} over ${c.lo}. I heard the same.`); return true; } }
    c.done = c.st ? .4 + .6 * clamp((c.top - c.p) / (c.top - c.lo), 0, 1) : .4 * clamp(c.p / c.top, 0, 1);
    paint(G, !c.st ? c.full ? 'Far enough. Let go' : 'Pump past where the pulse stops' : c.st === 1 ? 'Listen for the first thump' : `Top number ${c.hi}. Now listen for quiet`, () => { const X = 96, Y = 96, an = p => 2.5 + p / 280 * 4.4; arc(X, Y, 50, 2.5, 6.9, DIM, 5); for (let p = 0; p <= 280; p += 20) { const a = an(p), l = p % 40 ? 5 : 9; line(X + Math.cos(a) * 50, Y + Math.sin(a) * 50, X + Math.cos(a) * (50 - l), Y + Math.sin(a) * (50 - l), INK, 2); } if (!c.st) arc(X, Y, 50, an(c.top), an(Math.min(270, c.top + 30)), GREEN, 7); const a = an(c.p + (c.f > .1 ? c.f * 3 : 0)); line(X, Y, X + Math.cos(a) * 42, Y + Math.sin(a) * 42, LIME, 4); cx.beginPath(); cx.arc(X, Y, 6, 0, 6.3); cx.fillStyle = INK; cx.fill(); text(String(Math.round(c.p)), X, Y + 42, 22); const e = 1 + c.f * .28; cx.beginPath(); cx.arc(240, 88, 26 * e, 0, 6.3); cx.fillStyle = c.f > .05 ? RED : '#ffffff22'; cx.fill(); text(c.f > .3 ? 'Thump' : c.st ? '...' : '', 240, 94, 19); text(c.st ? 'What you hear' : held ? 'Pumping' : '', 240, 140, 15, INK, 'center', 600); });
    return false;
  });
}

// ---------- bag breaths: squeeze for a second, let go, wait ----------
export function bagPicture(G, c, n, N, sq) { paint(G, `Breaths  ${n} of ${N}`, () => { const wait = c.t > 0; arc(94, 88, 42, -1.57, 4.71, DIM, 7); if (wait) arc(94, 88, 42, -1.57, -1.57 + 6.283 * (1 - c.t / 6), INK, 7); else arc(94, 88, 42 + Math.sin(G.time * 9) * 3, 0, 6.3, GREEN, 8); text(wait ? String(Math.ceil(c.t)) : 'Now', 94, 98, 30); text(wait ? 'Wait' : 'Hold for one second', 94, 153, 15, INK, 'center', 600); const s = Math.min(1, sq), y = 62 + s * 14, h = 48 - s * 28; cx.beginPath(); cx.ellipse(236, 86, 44, Math.max(9, h / 2 + 2), 0, 0, 6.3); cx.fillStyle = '#5f9fd0'; cx.fill(); slab(186, 78, 14, 16, INK, 3); void y; slab(188, 126, 98, 9, DIM, 4); slab(188, 126, 98 * Math.min(1, sq / 1.7), 9, sq > 1.5 ? RED : sq > .6 ? GREEN : INK, 4); line(188 + 98 * .6 / 1.7, 122, 188 + 98 * .6 / 1.7, 139, INK, 2); line(188 + 98 * 1.5 / 1.7, 122, 188 + 98 * 1.5 / 1.7, 139, INK, 2); text('Squeeze', 237, 154, 15, INK, 'center', 600); }); }

// ---------- tourniquet ----------
export function tourniquet(P, o = {}) {
  return game(P, 8, 'cuff', { goal: G => G.call.c.st ? k('Hold [Left mouse] to turn the stick. Let go when the blood stops', 'Hold Use to turn the stick. Let go when the blood stops')() : k('Click when the strap is 2 to 3 inches above the cut', 'Tap Use when the strap is 2 to 3 inches above the cut')(), tip: 'Above the wound, never on the elbow. Turn until the bleeding stops, not just until it hurts', bot: (G, c) => ({ hit: !c.st && Math.abs(c.pos - .52) < .05, spray: c.st && c.tw < 1.03 }), ...o.step }, (G, dt, c, held, hit) => {
    const z = c.miss >= 2 ? .11 : .075; c.st ??= 0; c.tw ??= 0;
    if (!c.st) { c.pos = .5 + .42 * Math.sin(c.t * 1.25); if (hit) { if (Math.abs(c.pos - .52) < z) { c.st = 1; nice(G); G.sayNow('You', 'Strap is on and pulled tight. Now the stick.'); } else miss(G, c, 'Fire Chief', c.pos > .74 ? 'That is on the wound. Come up two or three inches.' : c.pos > .52 ? 'Too close to the wound. A little higher.' : c.pos > .25 ? 'Not on the elbow. It can not squeeze there.' : 'That is higher than you need. Two to three inches above the cut.'); } }
    else { if (held) { c.tw += dt / 3.4; c.cl = (c.cl || 0) + dt; if (c.cl > .3) { c.cl = 0; G.sound.tone(150, .03, 0, .12); } if (c.tw > .45 && !c.ow) { c.ow = 1; G.sayNow('Patient', 'OW! Ow. That is worse than the saw!'); } } else if (c.tw >= 1) { P.tq = 1; P.cut = 0; o.found?.(P, G); return true; } else { if (c.was && c.tw > .15) miss(G, c, 'Fire Chief', 'Still bleeding. Keep turning until it stops.'); c.tw = Math.max(0, c.tw - dt * .12); } c.was = held; c.tw = Math.min(1.25, c.tw); }
    c.done = c.st ? .3 + .7 * Math.min(1, c.tw) : 0; const drip = 1 - Math.min(1, c.tw);
    paint(G, c.st ? c.tw >= 1 ? 'It stopped. Let go and lock it' : 'Turn until the blood stops' : 'Where does it go?', () => { slab(18, 58, 294, 44, '#c99271', 20); slab(292, 52, 26, 56, '#c99271', 12); const X = p => 24 + p * 262; cx.beginPath(); cx.arc(X(.16), 80, 21, 0, 6.3); cx.fillStyle = '#b47c5c'; cx.fill(); text('Elbow', X(.16), 122, 15); slab(X(.8) - 5, 66, 28, 28, '#7c1712', 8); text('Cut', X(.84), 122, 15); for (let i = 0; i < 4; i++) { const f = (G.time * .9 + i / 4) % 1; if (drip > .05) { cx.globalAlpha = drip * (1 - f); cx.beginPath(); cx.arc(X(.8) + 9 + (i - 1.5) * 5, 92 + f * 52, 4, 0, 6.3); cx.fillStyle = '#b3201a'; cx.fill(); cx.globalAlpha = 1; } }
      if (!c.st) { slab(X(.52 - z), 50, 262 * z * 2, 60, '#8fdc7433', 4); slab(X(c.pos) - 9, 48, 18, 64, '#1c1f24', 4); } else { slab(X(.52) - 9, 48 + c.tw * 5, 18, 64 - c.tw * 10, '#1c1f24', 4); cx.save(); cx.translate(X(.52), 80); cx.rotate(c.tw * 14); slab(-32, -4, 64, 8, '#d8d8d2', 4); cx.restore(); slab(90, 140, 150, 9, DIM, 4); slab(90, 140, 150 * Math.min(1, c.tw), 9, c.tw >= 1 ? GREEN : LIME, 4); } });
    return false;
  });
}

// ---------- hold still: pressure on a wound, or both hands beside the ears ----------
export function steady(P, tool, act, o = {}) {
  const need = o.sec || 7; return game(P, tool, act, { goal: k('Hold [Left mouse], and keep the mark in the middle with the mouse or [A] [D]', 'Hold Use, and drag to keep the mark in the middle'), tip: 'Small moves. Do not let go to look', bot: (G, c) => ({ spray: true, dx: -(c.x || 0) * .12 }), ...o.step }, (G, dt, c, held) => {
    c.x ??= 0; c.v ??= 0; c.h ??= 0; const z = c.miss >= 2 ? .45 : .3; c.push = (c.push ?? 1.6) - dt; if (c.push < 0) { c.push = 1.5 + G.rnd() * 1.4; c.v += (G.rnd() < .5 ? -1 : 1) * (.45 + G.rnd() * .35); const l = o.talk?.[c.ln = ((c.ln ?? -1) + 1) % (o.talk?.length || 1)]; if (l && c.h > .5 && !(c.said?.has(l))) { (c.said ||= new Set()).add(l); G.sayNow(...l); } }
    c.v += Math.sin(c.t * 1.7) * dt * .25; c.v = damp(c.v, 0, 1.6, dt); if (held) c.x = clamp(c.x + c.v * dt + c.dx * 1.1, -1, 1); const inz = held && Math.abs(c.x) < z; if (inz) { c.h += dt; c.off = 0; } else { c.off = (c.off || 0) + dt; if (c.h > .3) c.h = Math.max(0, c.h - dt * (held ? .35 : .9)); if (c.off > 1.6) { c.off = 0; miss(G, c, o.who || 'Your partner', held ? o.drift || 'You are sliding off. Back to the middle.' : o.peek || 'Do not let go. Do not peek. It starts all over again.'); } }
    c.done = clamp(c.h / need, 0, 1); paint(G, o.title || 'Steady hands', () => { slab(25, 66, 280, 26, DIM, 13); slab(165 - 140 * z, 66, 280 * z, 26, inz ? '#8fdc7499' : '#8fdc7444', 13); const x = 165 + c.x * 128; cx.beginPath(); cx.arc(x, 79, 17, 0, 6.3); cx.fillStyle = inz ? INK : RED; cx.fill(); slab(25, 118, 280, 9, DIM, 4); slab(25, 118, 280 * c.done, 9, LIME, 4); text(held ? inz ? 'Good. Hold it there' : 'Back to the middle' : 'Hold on', 165, 152, 16, INK, 'center', 600); });
    if (c.h < need) return false; o.found?.(P, G); return true;
  });
}

// ---------- oxygen for COPD: enough, and not more ----------
export function dial(P, o = {}) {
  const LO = 88, HI = 92; return game(P, 7, 'dial', { goal: k('Turn the dial with the mouse or [A] [D]', 'Drag left or right to turn the dial'), tip: 'With COPD, aim for 88 to 92 and hold it there. Give the number time to catch up', bot: (G, c) => ({ dx: ((c.l ?? 2) < 4 ? .1 : (c.l > 4.4 ? -.1 : 0)) }), ...o.step }, (G, dt, c) => {
    c.l ??= 2; c.h ??= 0; c.a ??= 82; c.b = P.s.spo2; c.l = clamp(c.l + c.dx * 5, 0, 10); const want = Math.min(99, 78 + c.l * 2.9); P.s.spo2 += clamp(want - P.s.spo2, -1.3 * dt, 1.3 * dt); const v = P.s.spo2, ok = v >= LO && v <= HI + .4; if (ok) c.h += dt; else c.h = Math.max(0, c.h - dt * .5); if (v > HI + 1.5) { c.hot = (c.hot || 0) + dt; if (c.hot > 2.2) { c.hot = -3; miss(G, c, 'Your partner', 'That is more than he needs, and he is getting sleepy. Turn it down.'); } }
    c.done = clamp(c.h / 4, 0, 1); paint(G, `Oxygen dial  ${c.l.toFixed(1)} liters`, () => { const a = -2.2 + c.l / 10 * 4.4 - 1.57; arc(90, 90, 44, -3.77, .63, DIM, 7); arc(90, 90, 44, -3.77, a, LIME, 7); cx.beginPath(); cx.arc(90, 90, 31, 0, 6.3); cx.fillStyle = '#2f6d3c'; cx.fill(); line(90, 90, 90 + Math.cos(a) * 27, 90 + Math.sin(a) * 27, INK, 6); const y = q => 142 - (q - 78) / 22 * 104; slab(214, 38, 24, 104, DIM, 6); slab(214, y(HI), 24, y(LO) - y(HI), '#8fdc7477', 0); line(208, y(clamp(v, 78, 100)), 244, y(clamp(v, 78, 100)), ok ? GREEN : RED, 5); text(`${Math.round(v)}%`, 284, y(clamp(v, 80, 98)) + 8, 26, ok ? GREEN : INK); text('Mouse or A D', 90, 154, 14, INK, 'center', 600); });
    P.see('Oxygen'); if (c.h < 4) return false; o.found?.(P, G); return true;
  });
}

// ---------- find the right place: pads, a pen, the parts you move before a roll ----------
// Points are named as you pass over them. o.need lists the right ones in order; a wrong one says why.
const dot = (x, y, r, c) => { cx.beginPath(); cx.arc(x, y, r, 0, 6.3); cx.fillStyle = c; cx.fill(); };
function spots(P, tool, act, o) {
  const N = o.need.length, cur = G => o.need[Math.min(N - 1, G.call.c.s || 0)];
  return game(P, tool, act, { goal: G => (G.call.c.s || 0) >= N ? o.after.goal() : k(`${cur(G).do}: move with the mouse or [A] [D], then click`, `${cur(G).do}: drag to the spot, then tap Use`)(), tip: o.tip, enter: o.enter,
    bot: (G, c) => { if ((c.s || 0) >= N) return o.after.bot(G, c); const i = o.pts.findIndex(q => q.id === o.need[c.s || 0].id), w = i - (c.u ?? 0); return { dx: Math.abs(w) > .2 ? Math.sign(w) * .1 : 0, hit: Math.abs(w) < .3 }; }, ...o.step }, (G, dt, c, held, hit) => {
    c.s ??= 0; c.u ??= (o.pts.length - 1) / 2; if (c.s >= N) return o.after.play(G, dt, c, held, hit);
    c.u = clamp(c.u + c.dx * 3.2, 0, o.pts.length - 1); const i = Math.round(c.u), q = o.pts[i], n = o.need[c.s];
    if (hit) { if (q.id === n.id) { nice(G, c.s); (c.put ||= []).push(q.id); c.s++; n.then?.(G, c); if (c.s >= N && !o.after) { o.found?.(P, G); return true; } } else miss(G, c, o.who || 'Your partner', q.why || n.hint || 'Not there. Try again.'); }
    c.done = c.s / N * (o.after ? .5 : 1); paint(G, `${n.do}  ${Math.min(N, c.s + 1)} of ${N}`, () => { o.draw(c); o.pts.forEach((p, j) => { if (!c.put?.includes(p.id)) dot(p.x, p.y, 5, '#ffffff99'); }); if (c.miss >= 2) { const g = o.pts.find(p => p.id === n.id); arc(g.x, g.y, 17 + Math.sin(G.time * 6) * 2, 0, 6.3, GREEN, 3); } arc(q.x, q.y, 12, 0, 6.3, LIME, 4); text(q.n, W / 2, 155, 17, LIME); });
    return false;
  });
}
const SKIN = '#c99271', SHADE = '#a8755a', CLOTH = '#4d6078', pill = (x0, y0, x1, y1, w, c) => line(x0, y0, x1, y1, c, w);

// ---------- AED pads: bare dry skin, heart between them ----------
export function aedPads(P, o = {}) {
  const chest = c => { slab(152, 29, 26, 20, SHADE, 5); slab(112, 38, 106, 100, SKIN, 26); pill(112, 58, 98, 126, 22, SKIN); pill(218, 58, 232, 126, 22, SKIN); line(132, 52, 160, 57, SHADE, 3); line(198, 52, 170, 57, SHADE, 3); line(165, 66, 165, 104, SHADE, 2); dot(165, 126, 2.5, SHADE); text('Their right', 48, 74, 14, INK, 'center', 600); text('Their left', 284, 74, 14, INK, 'center', 600); for (const id of c.put || []) { const g = PTS.find(p => p.id === id); cx.save(); cx.translate(g.x, g.y); cx.rotate(id === 'side' ? .35 : -.2); slab(-15, -11, 30, 22, '#f4f1e8', 5); slab(-9, -5, 18, 10, '#d8b21c', 3); cx.restore(); } };
  const PTS = [{ id: 'arm', n: 'Upper arm', x: 104, y: 92, why: 'That is an arm. The shock has to go through the heart.' }, { id: 'right', n: 'Under the right collarbone', x: 138, y: 68 }, { id: 'mid', n: 'Middle of the chest', x: 165, y: 86, why: 'That is where your hands go. The heart has to sit between the two pads.' }, { id: 'belly', n: 'Stomach', x: 165, y: 116, why: 'Too low. The heart is up behind the breastbone.' }, { id: 'left', n: 'Under the left collarbone', x: 192, y: 68, why: 'That would miss most of the heart. One pad high on their right, one low on their left side.' }, { id: 'side', n: 'Left side, below the armpit', x: 204, y: 104 }];
  return spots(P, 9, 'pads', { pts: PTS, draw: chest, need: [{ id: 'right', do: 'First pad, high on their right' }, { id: 'side', do: 'Second pad, low on their left side', then: G => G.radio('AED', 'Pads connected.') }], tip: 'Bare skin, wiped dry. The picture is on every pad', ...o });
}

// ---------- roll onto the side ----------
export function rollOver(P, o = {}) {
  const PTS = [{ id: 'mouth', n: 'Mouth', x: 66, y: 86, why: 'Nothing goes in the mouth, and no fingers either.' }, { id: 'near', n: 'Arm nearest you', x: 124, y: 122 }, { id: 'farhand', n: 'Far hand', x: 172, y: 46 }, { id: 'nearknee', n: 'Knee nearest you', x: 236, y: 100, why: 'The other knee. The far one is your handle, it pulls the hips over.' }, { id: 'farknee', n: 'Far knee', x: 236, y: 66 }];
  const body = c => { const p = c.put || [], r = c.r || 0; cx.save(); cx.translate(0, r * 10); pill(112, 64, p.includes('farhand') ? 88 : 172, p.includes('farhand') ? 70 : 46, 14, SKIN); if (p.includes('farknee')) { pill(196, 72, 232, 40 + r * 44, 20, CLOTH); pill(232, 40 + r * 44, 226, 74 + r * 40, 17, CLOTH); } else pill(196, 72, 300, 66, 20, CLOTH); pill(196, 94, 300, 100, 20, CLOTH); slab(92, 58 + r * 12, 112, 50 - r * 14, '#5f7f6a', 18); dot(66, 82, 20, SKIN); p.includes('near') ? pill(112, 104, 112, 134, 14, SKIN) : pill(112, 104, 176, 118, 14, SKIN); cx.restore(); };
  return spots(P, 5, 'wrist', { pts: PTS, draw: body, need: [{ id: 'near', do: 'Nearest arm, straight out', hint: 'Start with the arm nearest you. Get it out of the way.' }, { id: 'farhand', do: 'Far hand, to their cheek', hint: 'Now the far hand. It goes against the cheek and holds the head.' }, { id: 'farknee', do: 'Far knee, bent up' }], tip: 'You kneel on the near side. They roll toward you', ...o,
    after: { goal: k('Hold [Left mouse] to roll them toward you, slow and all together', 'Hold Use to roll them toward you, slow and all together'), bot: () => ({ spray: true }), play(G, dt, c, held) { c.r = clamp((c.r || 0) + (held ? dt / 2.4 : -dt * .4), 0, 1); P.roll = c.r; c.done = .5 + c.r / 2; if (!held && c.was && c.r < .9) miss(G, c, 'Your partner', 'Keep hold of them. All the way over, then let go.'); c.was = held; paint(G, 'Knee and shoulder, toward you', () => { body(c); slab(90, 146, 150, 9, DIM, 4); slab(90, 146, 150 * c.r, 9, LIME, 4); }); if (c.r < 1) return false; P.roll = 1; G.sound.noise?.(.15); o.found?.(P, G); return true; } } });
}

// ---------- coaching somebody through their own epinephrine pen ----------
export function penCoach(P, o = {}) {
  const PTS = [{ id: 'arm', n: 'Upper arm', x: 126, y: 70, why: 'Not the arm. The outside of the thigh works fastest.' }, { id: 'belly', n: 'Belly', x: 160, y: 82, why: 'Not the belly. It needs a big muscle. Outside of the thigh.' }, { id: 'hip', n: 'Backside', x: 146, y: 100, why: 'Never the backside. Outside of the thigh, halfway down.' }, { id: 'thigh', n: 'Outside of the thigh', x: 212, y: 95 }, { id: 'knee', n: 'Knee', x: 252, y: 98, why: 'That is bone. Come up to the middle of the thigh.' }];
  const sit = c => { slab(112, 108, 80, 32, '#5a4a3c', 8); slab(104, 48, 20, 92, '#5a4a3c', 8); dot(148, 40, 15, SKIN); slab(134, 56, 36, 52, '#7a3b46', 12); pill(152, 102, 250, 100, 24, CLOTH); pill(250, 100, 252, 142, 20, CLOTH); pill(144, 66, 172, 88, 11, SKIN); if (c.put) { const y = 89 - (c.in ? 0 : 9); slab(206, y - 44, 13, 40, '#f0d23c', 4); slab(207, y - 6, 11, 10, '#ef7d1a', 3); dot(212, y - 26, 12, SKIN); } };
  return spots(P, 5, 'thigh', { who: 'You', pts: PTS, draw: sit, need: [{ id: 'thigh', do: 'Point to where the pen goes', then: G => G.sayNow('You', 'Right here, through the jeans. Orange end down. Push until it clicks.') }], tip: 'Blue to the sky, orange to the thigh. They hold the pen, you steady the leg', ...o,
    after: { goal: k('Hold [Left mouse] to steady the leg, and count three out loud', 'Hold Use to steady the leg, and count three out loud'), bot: () => ({ spray: true }), play(G, dt, c, held) { c.q ??= 0; if (held) { if (!c.in) { c.in = 1; G.sound.tone(1500, .03); G.sound.tone(700, .05, .03); } c.q += dt; const n = Math.floor(c.q / 1); if (n > (c.said || 0) && n <= 3) { c.said = n; G.sayNow('You', ['One.', 'Two.', 'Three. Now straight out.'][n - 1]); } } else if (c.was) { miss(G, c, 'You', 'Do not pull it yet! Stay on it. Keep counting.'); } c.was = held; c.done = .5 + clamp(c.q / 3.2, 0, 1) / 2; paint(G, 'Hold it there for three', () => { sit(c); text(String(clamp(Math.floor(c.q), 0, 3) || ''), 290, 78, 44, LIME); slab(90, 146, 150, 9, DIM, 4); slab(90, 146, 150 * clamp(c.q / 3, 0, 1), 9, LIME, 4); }); if (c.q < 3.2) return false; o.found?.(P, G); return true; } } });
}

// ---------- cooling a burn: cool, not cold, and long enough ----------
export function coolWater(P, o = {}) {
  const LO = .3, HI = .56, MIN = 15; return game(P, 5, 'wrist', { goal: k('Keep the water cool with the mouse or [A] [D]', 'Drag left or right to keep the water cool'), tip: 'Cool, not icy. Ten to twenty minutes, sped up. Keep the rest of them warm', bot: (G, c) => ({ dx: clamp((.43 - (c.x ?? .8)) * .3, -.1, .1) }), ...o.step }, (G, dt, c) => {
    c.x ??= .86; c.m ??= 0; c.v = (c.v || 0) + (G.rnd() - .5) * dt * 1.1; c.v = damp(c.v, 0, 1.2, dt); c.x = clamp(c.x + c.dx * .9 + (c.v * (c.miss >= 2 ? .4 : 1) + Math.sin(c.t * .9) * .05) * dt, 0, 1); const ok = c.x > LO && c.x < HI; if (ok) { c.m += dt * 1.9; c.off = 0; } else { c.off = (c.off || 0) + dt; if (c.off > 2.2) { c.off = 0; miss(G, c, 'Patient', c.x < .5 ? 'Ow, that is freezing! It stings worse!' : 'That is warm. It is burning all over again!'); } }
    c.n = (c.n || 0) + dt; if (c.n > .4) { c.n = 0; G.sound.noise?.(.05); } const five = Math.floor(c.m / 5); if (five > (c.f || 0)) { c.f = five; nice(G, five); if (five === 1) G.sayNow('Patient', 'Oh. Oh, that is better.'); if (five === 2) G.sayNow('You', 'We are not done. It is still hot inside. Keep it there.'); }
    c.done = clamp(c.m / MIN, 0, 1); paint(G, ok ? 'Cool. Keep it there' : c.x < LO ? 'Too cold' : 'Too warm', () => { const w = c.x < LO ? '#bfe6ff' : c.x > HI ? '#ffc6a8' : '#8ed0ec'; line(36, 44, 82, 44, '#c8ccd0', 12); line(82, 44, 82, 60, '#c8ccd0', 12); for (let i = 0; i < 5; i++) { const f = (G.time * 2.4 + i / 5) % 1; line(78 + i * 2, 66 + f * 40, 78 + i * 2, 74 + f * 40, w, 3); } line(82, 66, 82, 112, w, 7); pill(20, 118, 140, 118, 22, SKIN); pill(66, 114, 112, 114, 13, c.m > 10 ? '#cf7f66' : '#d1543f'); slab(178, 62, 132, 18, DIM, 9); slab(178 + 132 * LO, 62, 132 * (HI - LO), 18, '#8fdc7477', 4); slab(178 + 132 * c.x - 4, 56, 8, 30, INK, 4); text('Icy', 188, 104, 14, INK, 'center', 600); text('Hot', 300, 104, 14, INK, 'center', 600); text(`${Math.min(MIN, Math.floor(c.m))} of ${MIN} minutes`, 244, 134, 19, LIME); });
    if (c.m < MIN) return false; o.found?.(P, G); return true;
  });
}

// ---------- choking: five separate back blows, five separate thrusts ----------
export function backBlows(P, n = 5, o = {}) {
  return game(P, 5, 'blow', { goal: k('Click each time your hand is all the way back', 'Tap Use each time your hand is all the way back'), tip: 'Heel of your hand, between the shoulder blades. Hard', bot: (G, c) => ({ hit: (c.r || 0) >= 1 }), ...o.step }, (G, dt, c, held, hit) => {
    c.n ??= 0; c.r = Math.min(1, (c.r || 0) + dt * 1.35); if (hit) { if (c.r > (c.miss >= 2 ? .7 : .92)) { c.n++; c.r = 0; P.push = 1; G.sound.boom(.24); o.each?.(G, c.n); } else { c.r = Math.max(0, c.r - .3); miss(G, c, 'Your partner', 'Too quick, too soft. Hand all the way back, one hard one at a time.'); } } c.done = c.n / n;
    paint(G, `Back blows  ${c.n} of ${n}`, () => { cx.save(); cx.translate(88, 146); cx.rotate(.7); slab(-24, -90, 48, 90, '#5f7f6a', 18); dot(2, -105, 16, SKIN); cx.restore(); const g = c.r, x = 92 - g * 58, y = 78 - g * 34; dot(108, 82, 5, '#ffffff99'); pill(x - 20, y + 24 * (1 - g), x, y, 15, SHADE); dot(x + 4, y, 11, SKIN); arc(236, 86, 40, -1.57, 4.71, DIM, 8); arc(236, 86, 40, -1.57, -1.57 + 6.283 * g, g >= .92 ? GREEN : INK, 8); text(g >= .92 ? 'Now' : 'Back', 236, 92, 18); });
    if (c.n < n || c.r < .45) return false; o.found?.(P, G); return true;
  });
}
export function bellyThrusts(P, n = 5, o = {}) {
  return game(P, 5, 'thrust', { goal: k('Hold [Left mouse] to pull in, let go in the green', 'Hold Use to pull in, let go in the green'), tip: 'Fist just above the belly button, other hand over it. In and up', bot: (G, c) => ({ spray: (c.b || 0) < .86 && !(c.w > 0) }), ...o.step }, (G, dt, c, held) => {
    c.n ??= 0; c.b ??= 0; c.w = Math.max(0, (c.w || 0) - dt); const lo = c.miss >= 2 ? .6 : .76; if (held && !c.w) { c.b = Math.min(1.25, c.b + dt * 1.5); c.on = 1; } else if (c.on) { c.on = 0; c.w = .28; if (c.b >= lo && c.b <= 1.1) { c.n++; P.push = 1; G.sound.boom(.15); o.each?.(G, c.n); } else miss(G, c, 'Your partner', c.b < lo ? 'Harder. It has to push the air out from under it.' : 'Do not squeeze and hang on. In, up, and let go. Each one by itself.'); } if (!c.on) c.b = Math.max(0, c.b - dt * 5); c.done = c.n / n;
    paint(G, `Belly thrusts  ${c.n} of ${n}`, () => { const g = Math.min(1, c.b); slab(76, 62, 54, 84, '#5f7f6a', 18); dot(103, 48, 15, SKIN); slab(32, 66, 40, 80, '#2f3b4a', 14); dot(54, 53, 14, SHADE); const x = 138 - g * 12, y = 112 - g * 15; pill(60, 88, x, y, 13, SHADE); dot(x, y, 11, SKIN); dot(130, 122, 2.5, INK); line(156, 128, 156 - g * 10, 128 - g * 34, LIME, 4); slab(222, 38, 26, 104, DIM, 7); slab(222, 142 - 104 * 1.1 / 1.25, 26, 104 * (1.1 - lo) / 1.25, '#8fdc7477', 0); const h = 104 * Math.min(1.25, c.b) / 1.25; slab(222, 142 - h, 26, h, c.b >= lo && c.b <= 1.1 ? GREEN : c.b > 1.1 ? RED : INK, 5); text('In and up', 290, 94, 15, INK, 'center', 600); });
    if (c.n < n) return false; o.found?.(P, G); return true;
  });
}

// ---------- drying a newborn: quick strokes back and forth with a warm towel ----------
export function rubDry(P, o = {}) {
  const N = 16; return game(P, 5, 'thigh', { goal: k('Rub back and forth: move the mouse side to side, or tap [A] and [D]', 'Rub back and forth: drag side to side'), tip: 'Dry the back and the head, change to a dry towel, keep going. That is what starts most babies breathing', bot: (G, c) => ({ dx: c.side > 0 ? -.12 : .12 }), ...o.step }, (G, dt, c) => {
    c.n ??= 0; c.x ??= 0; c.side ??= 1; c.idle = (c.idle || 0) + dt; c.x = clamp(c.x + c.dx * 2.6, -1, 1); if (c.x * c.side < -.55) { c.side = -c.side; c.n++; c.idle = 0; G.sound.noise?.(.06); if (c.n === 6) G.sayNow('Your partner', 'Little cough. Keep rubbing.'); if (c.n === 11) G.sayNow('Your partner', 'Pinking up!'); } if (c.idle > 3.5) { c.idle = 0; miss(G, c, 'Your partner', 'Do not stop. Back and forth, firm but gentle.'); }
    c.done = clamp(c.n / N, 0, 1); paint(G, 'Dry, warm, rub', () => { const f = c.done, mix = (a, b) => Math.round(a + (b - a) * f), skin = `rgb(${mix(150, 226)},${mix(128, 158)},${mix(150, 138)})`; slab(60, 62, 210, 70, '#efe9da', 34); cx.beginPath(); cx.ellipse(190, 94, 58, 27, 0, 0, 6.3); cx.fillStyle = skin; cx.fill(); cx.beginPath(); cx.arc(112, 90, 25, 0, 6.3); cx.fillStyle = skin; cx.fill(); line(99, 92, 107, 92, '#5a3b34', 2.5); line(115, 92, 123, 92, '#5a3b34', 2.5); if (f > .65) { cx.beginPath(); cx.ellipse(111, 103, 5, 4, 0, 0, 6.3); cx.fillStyle = '#7a2f33'; cx.fill(); } else line(107, 103, 115, 103, '#5a3b34', 2.5); const x = 190 + c.x * 42; slab(x - 30, 72, 60, 42, '#8fb6d6', 12); dot(x - 8, 92, 12, SHADE); slab(90, 146, 150, 9, DIM, 4); slab(90, 146, 150 * f, 9, LIME, 4); });
    if (c.n < N) return false; [520, 610, 540, 640, 560].forEach((f, i) => G.sound.tone(f, .22, i * .3, .07, 'sawtooth')); o.found?.(P, G); return true;
  });
}

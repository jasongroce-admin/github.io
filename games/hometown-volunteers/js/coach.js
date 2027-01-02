// Short lessons at the moment they help: what a tool does the first time you hold it, a nudge when a step drags on,
// and a walk around the menu the first time you open it. Each is shown once and remembered on this device.
import { TOOLS } from './hud.js';
const $ = id => document.getElementById(id), KEY = 'hv-tips', touch = () => document.documentElement.classList.contains('touch');
let seen; const load = () => { if (seen) return seen; try { seen = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { seen = new Set(); } return seen; }, save = () => { try { localStorage.setItem(KEY, JSON.stringify([...seen])); } catch { } };
// tool number: [with a mouse, on a phone]
const TIPS = {
  0: ['Hold [Left mouse] to spray. [Q] changes the stream, [R] and [F] change the pressure, [Space] braces you', 'Hold Use to spray. Pattern changes the stream. Hold Brace if it pushes you'],
  1: ['Step up to a wall and click [Left mouse] to pull it open. Look for heat first, so you open the right one', 'Step up to a wall and tap Use to pull it open. Look for heat first'],
  2: ['Look through the thermal camera. Bright means hot. Sweep the walls and the ceiling slowly', 'Look through the thermal camera. Bright means hot. Sweep slowly'],
  3: ['Click [Left mouse] at a locked door to force it, or at a window to break it. Stand to the side', 'Tap Use at a locked door or a window. Stand to the side'],
  4: ['Click [Left mouse] to talk on the radio. The words at the bottom right say who will answer', 'Tap Use to talk on the radio'],
  5: ['Hold [Left mouse] next to somebody to check them. For CPR, click on the beat', 'Hold Use next to somebody to check them. For CPR, tap on the beat'],
  6: ['Hold [Left mouse] next to the patient for pulse, pressure and oxygen. The numbers stay at the side', 'Hold Use next to the patient. The numbers stay at the side'],
  7: ['Hold [Left mouse] at their head to put the oxygen mask on. Oxygen under 94 is low', 'Hold Use at their head to put the mask on. Under 94 is low'],
  8: ['Hold [Left mouse] on the wound and do not let go early. It splints arms and legs too', 'Hold Use on the wound and do not let go early'],
  9: ['Hold [Left mouse] to stick on the pads. Then step back and let the AED do the thinking', 'Hold Use to stick on the pads, then step back'],
  10: ['Center it in the ring and click [Left mouse] to take the photo. Get close, but do not step on anything', 'Center it and tap Use to take the photo'],
  11: ['Click [Left mouse] to set a cone at your feet. Start far back so drivers have time to slow down', 'Tap Use to set a cone at your feet. Start far back'],
  12: ['Stand behind them and hold [Left mouse]. Check that the cuffs are not too tight', 'Stand behind them and hold Use'],
  13: ['Warn them out loud first. It works from about 7 to 15 feet', 'Warn them first. It works from about 7 to 15 feet'],
  14: ['Keep it pointed downrange. Line up the sights, then press [Left mouse] gently', 'Keep it pointed downrange. Line up the sights, then tap Use'],
  15: ['Hold [Left mouse] at their hand for one drop of blood. Under 70 is low', 'Hold Use at their hand. Under 70 is low'],
  16: ['Hold [Left mouse] next to the patient to give the medicine. Ask about allergies first', 'Hold Use next to the patient. Ask about allergies first'],
  17: ['Put the tips in the gap and hold [Left mouse]. It is slow and very strong. Stay out of the way of the door', 'Put the tips in the gap and hold Use. Slow and very strong'],
  18: ['Get the jaws all the way around the post, then hold [Left mouse] until it snaps', 'Get the jaws around the post, then hold Use until it snaps'],
  19: ['Walk slowly and watch the number. Over 35 is trouble. Over 100, everybody goes outside', 'Walk slowly and watch the number. Over 35 is trouble'],
  20: ['Aim at the bottom of the fire, hold [Left mouse] and sweep side to side. It only lasts a few seconds', 'Aim at the bottom, hold Use and sweep. It only lasts a few seconds'],
  22: ['Tip all the way into one nostril, then hold [Left mouse]. One spray only. Then right back to breaths', 'Tip into one nostril, then hold Use. One spray. Then right back to breaths'],
  23: ['Aim at the windshield and hold [Left mouse] to saw it out. On a side window, one push with the punch does it', 'Aim at the windshield and hold Use to saw it out. One push breaks a side window'],
  21: ['Walk up to a number by the car and click [Left mouse] to wedge a block under it', 'Walk up to a number by the car and tap Use to wedge a block under it']
};
// Bare hands do different things in each service. The CPR tip is for when somebody is there to treat.
const HANDS = {
  police: ['Walk up to somebody and press [E] to talk. Hold [Right mouse] for the camera, cones and radio', 'Walk up to somebody and tap the button to talk. Tap Tool for the camera, cones and radio'],
  fire: ['Press [E] to talk with people, open doors and get in. Hold [Right mouse] for your tools', 'Tap the button in the middle to talk, open doors and get in. Tap Tool for your tools']
};
export const howTo = (t, G) => ((t === 5 && G && !G.patient && HANDS[G.role]) || TIPS[t])?.[touch() ? 1 : 0] || '';

export class Coach {
  constructor(G) { this.G = G; this.t = 0; this.held = 0; this.quiet = 0; }
  say(text, sec = 9) { this.G.hint(text, sec); this.quiet = sec + 5; }
  tick(dt) {
    const G = this.G, C = G.call, s = C?.s; this.quiet -= dt; if (!s || G.trail?.on || G.pd.talk || G.fading || G.state !== 'foot' && G.state !== 'drive') return; if (G.tool !== this.tool) { this.tool = G.tool; this.held = 0; } this.held += dt;
    const learn = C.def.kind.startsWith('Train'), S = load(); if (!learn && G.state === 'foot' && !G.aside && !C.roam && this.held > 1.4 && this.quiet < 0 && TIPS[G.tool] && G.kit.includes(G.tool)) { const bare = G.tool === 5 && !G.patient, key = bare ? 'hands-' + G.role : G.tool; if (!S.has(key) && !(bare && !HANDS[G.role])) { S.add(key); save(); this.say(howTo(G.tool, G)); return; } }
    const id = C.id + C.i + C.text()[0]; if (id !== this.step) { this.step = id; this.t = 0; this.n = 0; } this.t += dt; if (C.roam || C.def.kind === 'Free roam' || G.aside || this.quiet > 0 || this.n > 2 || this.t < 50 + this.n * 45) return; this.n++; this.nudge(C);
  }
  // Nothing new for a while: point at the closest thing that still matters.
  nudge(C) {
    const G = this.G, m = G.me; if (G.state === 'drive') { const D = G.dest; if (D && Math.hypot(G.eng.x - D.x, G.eng.z - D.z) > 60) this.say(touch() ? 'The small map shows one way there in yellow. Take any route you like. Tap Map to see the whole town.' : 'The small map shows one way there in yellow. Take any route you like. Press [M] to see the whole town.'); return; }
    const L = C.marks().map(q => [Math.hypot(q.x - m.x, q.z - m.z), q]).sort((a, b) => a[0] - b[0]), q = L.find(e => e[0] > 3) || L[0]; if (!q) return this.say(touch() ? 'Need a hand? Read the card at the top left. The buttons you can use are on the right.' : 'Need a hand? Read the card at the top left. The keys you can use are at the bottom right.');
    const a = Math.atan2(q[1].x - m.x, q[1].z - m.z) - G.yaw, w = Math.atan2(Math.sin(a), Math.cos(a)), side = Math.abs(w) < .6 ? 'ahead of you' : Math.abs(w) > 2.4 ? 'behind you' : w > 0 ? 'to your left' : 'to your right', ft = Math.round(q[0] * 3.28 / 5) * 5; this.say(ft > 8 ? `Need a hand? Look for “${q[1].t}”, about ${ft} feet ${side}.` : `Need a hand? You are right by “${q[1].t}”. ${touch() ? 'Turn toward it and tap the button in the middle.' : 'Turn toward it and look for the [E] in the middle of the screen.'}`);
  }
  // The pause screen lists the tools you are carrying and how each one works.
  list() { const G = this.G, box = $('myTools'); if (!box) return; const K = G.state === 'menu' ? [] : G.kit; box.replaceChildren(...K.flatMap(t => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = TOOLS[t].name; b.innerHTML = howTo(t, G).replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>'); return [a, b]; })); $('myToolsH').hidden = !K.length; }
  reset() { seen = new Set(); save(); this.tool = null; }
  // First visit: a few stops around the menu.
  tour(force) {
    const S = load(); if (!force && (S.has('menu') || new URLSearchParams(location.search).has('still'))) return; S.add('menu'); save(); if (this.box) return;
    const stops = [['go', 'Start here. Training teaches one thing at a time, and it always picks up where you left off.'], ['roam', 'Free roam lets you just walk or drive around town. There is a pond to fish, a trail to hike and a ball court.'], ['levels', 'These are the subjects. Open one to see its calls, and take any you like, in any order.'], ['bookGo', 'People you meet, old Kennard stories, the missing gnomes and the animals you see all go in the notebook.'], ['gearGo', 'Change your face, hair, gloves, helmet and clothes here.'], ['notesGo', 'What the game teaches and where it comes from. You are ready. Have fun out there.']]; let i = -1;
    const box = this.box = document.createElement('div'), p = document.createElement('p'), n = document.createElement('small'), row = document.createElement('div'), go = document.createElement('button'), no = document.createElement('button'); box.id = 'tour'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-live', 'polite'); go.className = 'main'; no.textContent = 'Skip'; row.className = 'row'; row.append(go, no); box.append(n, p, row); $('menu').append(box); let on = null;
    const end = () => { on?.classList.remove('lit'); box.remove(); this.box = null; }, next = () => { on?.classList.remove('lit'); if (++i >= stops.length) return end(); on = $(stops[i][0]); if (!on) return next(); { const f = on.closest('details'); if (f) f.open = true; } on.classList.add('lit'); on.scrollIntoView({ block: 'nearest' }); p.textContent = stops[i][1]; n.textContent = `${i + 1} of ${stops.length}`; go.textContent = i === stops.length - 1 ? 'Got it' : 'Next'; }; go.onclick = next; no.onclick = end; this.end = end; next();
  }
}

// Free roam belongs to the player. Nothing comes over the radio until they ask for it: one call, or a whole shift.
// On duty the calls come by themselves, the way duty.js and police.js send them.
import { k } from './steps.js';

const FREE = { fire: 'duty', ems: 'eduty', police: 'patrol' }, UNIT = { fire: 'Engine 17-1', ems: 'Rescue 17', police: 'P-1' };
export const roams = G => !!G.call && !G.call.over && G.call.id === FREE[G.role];
// Between calls, with nothing else going on that the radio would talk over.
const open = G => { if (!roams(G) || G.askCall) return false; const D = G.pd; return G.role === 'police' ? !D.S && !D.custody && !D.offer && !D.held && !D.want : !!G.call.s?.roam; };
export const canRadio = G => open(G) && !G.pd.talk && !G.fading && !G.mend.busy && !G.trail?.on && !G.fun.busy && !G.me.carry && !G.pond?.game?.on && !(G.role === 'police' && G.state === 'drive' && G.pd.canEnd());
export const ready = open;
/** A new free roam starts off duty. Coming back from a call keeps whatever the player had picked. */
export function fresh(G) { G.shift = false; G.told = 0; G.cruise = 0; }

export function radioIn(G) {
  const D = G.pd, me = UNIT[G.role]; G.told = 2; // they know how now, so no more reminders
  const say = (mine, back) => { D.close(); G.radioT = G.time; G.sayNow('You', mine); if (back) G.radio('Dispatch', back); };
  const one = ['Do you have a call for me?', () => { say(`Dispatch, ${me}. Do you have a call for me?`); G.askCall = G.time + 3; }];
  const on = ['Put me on duty', () => { G.shift = true; if (G.call.c) G.call.c.w = 0; D.offerT = 50 + G.rnd() * 40; say(`Dispatch, ${me}. Put me on duty.`, `Copy, ${me}. You are on duty. We will call you.`); }];
  const off = ['Take me off duty', () => { G.shift = false; say(`Dispatch, ${me}. I am going off duty.`, `Copy, ${me}. Enjoy the quiet.`); }];
  D.show({ who: 'Dispatch', text: G.shift ? `Go ahead, ${me}. You are on duty.` : `Go ahead, ${me}.`, opts: [one, G.shift ? off : on, ['Never mind', () => D.close()]] });
}

// While driving off duty, one short line says that the radio is there. Twice at most, minutes apart, and never on foot.
const WAIT = [150, 300];
export function tick(G, dt) {
  if (!roams(G)) { G.askCall = 0; return; }
  if (G.askCall) { if (G.time < G.askCall || G.pd.talk) return; G.askCall = 0; if (G.role === 'police') { G.pd.want = true; if (G.state !== 'drive') G.radio('Dispatch', 'I have one for you, P-1. Get to your car.'); } else if (G.call.s?.roam) G.call.next(); return; }
  if (G.shift || G.state !== 'drive' || G.told > 1 || !canRadio(G) || Math.abs(G.eng.v) < 2) return;
  G.cruise += dt; if (G.cruise < WAIT[G.told]) return; G.cruise = 0; G.told++; G.hint(k('Want a call? Press [R] to radio in, or to go on duty.', 'Want a call? Tap Radio to ask for one, or to go on duty.')(), 8);
}

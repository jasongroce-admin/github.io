// Picking up the radio. When the call needs something said, it is said for you. Otherwise you choose who to call and what to say.
import { MECHANIC } from './mend.js';

const UNIT = { fire: 'Engine 17-1', ems: 'Rescue 17', police: 'P-1' };
// Is there one message that plainly has to go out right now?
export function needed(G) {
  const C = G.call, s = C?.s; if (s?.radio) return true;
  if (G.role === 'police') { const S = G.pd.S; return !!(s?.press?.(G) || S?.run || S?.at && !S.radio || G.pd.canEnd()); }
  return !!(G.care && !G.care.called && G.care.on || G.inc.power?.state === 'live' || C?.fire && !G.aid.asked && G.inc.burning > 14);
}
export function radioUp(G, send) {
  if (G.pd.talk || G.fading || G.time - (G.radioT ?? -9) < 1.2) return; G.radioT = G.time; if (needed(G)) return send(); menu(G, send);
}
function menu(G) {
  const D = G.pd, me = UNIT[G.role], C = G.call, S = D.S, o = [], end = () => D.close(), ask = (who, text, opts) => D.show({ who, text, opts: [...opts, ['Never mind', end]] }), send = (mine, who, back) => { D.close(); G.radioT = G.time; G.sayNow('You', mine); if (who) G.radio(who, back); };
  const goal = () => { const [a] = C?.text() || []; return a ? a.replace(/\[|\]/g, '').replace(/\.?$/, '.') : 'Stay ready. The next one always comes.'; }, chief = G.role === 'police' ? 'Police Chief' : 'Fire Chief', burning = Math.round(G.inc.burning || 0), P = G.patient;
  o.push(['Dispatch', () => ask('Dispatch', `Go ahead, ${me}.`, [
    ['On scene, one crew, starting work', () => send(`Dispatch, ${me} is on scene and starting work.`, 'Dispatch', `Copy, ${me} on scene.`)],
    ['We are all okay here', () => send(`Dispatch, ${me}. Everybody here is okay.`, 'Dispatch', `Copy, everybody okay, ${me}.`)],
    ...(P ? [['Where are the medics?', () => send(`Dispatch, ${me}. How far out are the medics?`, 'Dispatch', G.medic ? 'They are almost to you.' : 'They are on the way. Keep doing what you are doing.')]] : []),
    ...(G.inc.power?.state === 'called' ? [['Is the power off yet?', () => send(`Dispatch, ${me}. Is that wire dead yet?`, 'Dispatch', 'Not yet. The power company is still on the way. Stay back.')]] : []),
    ['Hey, what’s for lunch?', () => send('Dispatch, what’s for lunch?', 'Dispatch', 'Keep the air clear for calls, please. Also, chili.')]])]);
  if (S?.at && !S.outcome && !S.run) o.push(['Backup or a drug dog', () => { D.close(); D.radioMenu(S); }]);
  if (C?.fire) o.push(['Neighboring departments', () => G.aid.here ? ask('Shirley Engine', 'We’re here. Where do you want us?', [['All crews, hit the fire', () => order(G, 'both')], ['All crews, protect the other buildings', () => order(G, 'attack')], ['Split up and do both', () => order(G, 'protect')]]) : G.aid.asked ? send('Shirley, Knightstown, how far out?', 'Shirley Engine', 'Still on the road. Hold what you have.') : ask('Dispatch', burning > 14 ? 'Do you need more help out there?' : 'Is it more than your crew can handle?', [['Yes, send mutual aid', () => { D.close(); G.radioT = G.time; G.aid.request(); }], ['No, we have this one', () => send(`Negative, ${me} can handle it.`, 'Dispatch', 'Copy. Say the word if that changes.')]])]);
  o.push([chief, () => ask(chief, 'Go ahead. What do you need?', [['What should I do next?', () => send(`Chief, ${me}. What’s next?`, chief, goal())], ['How are we doing?', () => send(`Chief, ${me}. How does it look?`, chief, C?.fire ? burning > 14 ? 'It’s still growing. More water, or more help.' : burning ? 'You’re winning. Chase the last hot spots.' : 'Fire’s knocked down. Check for heat in the walls.' : 'One step at a time. You’re doing it right.')]])]);
  if (!G.room) o.push([MECHANIC, () => { D.close(); G.radioT = G.time; G.mend.call(); }]);
  D.show({ who: 'Radio', text: 'Who do you want to call?', opts: [...o, ['Put the radio down', end]] });
}
function order(G, was) { G.pd.close(); G.radioT = G.time; G.aid.order = was; G.aid.command(); }

// Picking up the radio on foot always opens the list of who can be called. Nothing is called for you: picking the right one
// is part of the job, and the chief has a word with you when a call was not needed.
import { MECHANIC } from './mend.js';
import { radioIn, ready } from './shift.js';

const UNIT = { fire: 'Engine 17-1', ems: 'Rescue 17', police: 'P-1' }, CHIEF = { fire: 'Fire Chief', ems: 'Fire Chief', police: 'Police Chief' };
const LEARN = ['Keep the radio for official traffic.', 'Make the right call, not every call.', 'Somebody else may need that air right now.', 'Look first, then key up.'];
const lit = G => Math.round(G.inc.burning || 0), big = G => G.call?.fire && (G.inc.farm || lit(G) > 14);
// What has to go out right now: 'power', 'aid', 'medic', 'step' (this step of the call wants a report) or nothing.
export function needed(G) {
  const s = G.call?.s; if (G.inc.power?.state === 'live') return 'power'; if (s?.radio) return 'step'; if (G.care && !G.care.called && G.care.on) return 'medic';
  if (G.role === 'police') { const S = G.pd.S; if (s?.press?.(G) || S?.at && !S.radio && !S.outcome || G.pd.canEnd()) return 'step'; }
  return big(G) && !G.aid.asked ? 'aid' : '';
}
export function radioUp(G, send) {
  if (G.pd.talk || G.fading || G.time - (G.radioT ?? -9) < 1.2) return; G.radioT = G.time; if (G.role === 'police' && G.pd.S?.run) return send(); // no time for a list in the middle of a chase
  menu(G, send);
}
function menu(G, step) {
  const D = G.pd, me = UNIT[G.role], C = G.call, S = D.S, chief = CHIEF[G.role], P = G.patient, now = needed(G), wire = G.inc.power?.state, o = [], end = () => D.close();
  const add = (t, right, fn) => o.push([t, fn, right ? 1 : 0]), say = (mine, who, back) => { D.close(); G.talked = 1; G.radioT = G.time; G.sayNow('You', mine); if (who) G.radio(who, back); }, ask = (who, text, opts) => D.show({ who, text, opts: [...opts, ['Never mind', end, 0]] }), go = fn => { D.close(); G.talked = 1; G.radioT = G.time; fn(); };
  // The chief hears everything that goes out.
  const wrong = (mine, why) => { G.stats.calls = (G.stats.calls || 0) + 1; say(mine, chief, `${why} ${LEARN[(G.stats.calls - 1) % LEARN.length]}`); };
  const goal = () => { const [a] = C?.text() || []; return a ? a.replace(/\[|\]/g, '').replace(/\.?$/, '.') : 'Stay ready. The next one always comes.'; };

  add('Dispatch', now === 'step', () => now === 'step' ? go(step) : ready(G) ? radioIn(G) : ask('Dispatch', `Go ahead, ${me}.`, [
    ['On scene, one crew, starting work', () => say(`Dispatch, ${me} is on scene and starting work.`, 'Dispatch', `Copy, ${me} on scene.`)],
    ['We are all okay here', () => say(`Dispatch, ${me}. Everybody here is okay.`, 'Dispatch', `Copy, everybody okay, ${me}.`)],
    ...(wire === 'called' ? [['Is the power off yet?', () => say(`Dispatch, ${me}. Is that wire dead yet?`, 'Dispatch', 'Not yet. The power company is still on the way. Stay back.')]] : []),
    ['Hey, what’s for lunch?', () => wrong('Dispatch, what’s for lunch?', 'Dispatch is not a menu, and it’s chili.')]]));
  if (G.role !== 'police' && now === 'step' && C.s.radioTo === 'police') add('Kennard Police', true, () => go(step));
  add('Power company', now === 'power', () => { const t = `Dispatch, ${me}. We need the power company here.`; if (wire === 'live') return go(G.callUtility); if (wire === 'called') return say(t, 'Dispatch', 'They are already on the way. Stay back from that wire.'); if (G.mend.down.length) return say(t, 'Power company', 'We already have your pole on the list. Keep everybody 35 feet from the wires.'); if (wire) return wrong(t, 'They already came and killed the power. That wire is dead.'); wrong(t, 'No wire is down and nothing is arcing. There’s no need for the power company.'); });
  add(now === 'step' && C.s.radioTo === 'fire' ? 'Fire department' : 'Neighboring fire departments', now === 'aid' || now === 'step' && C.s.radioTo === 'fire', () => {
    const t = `Dispatch, ${me}. Send us Shirley and Knightstown.`; if (now === 'step' && C.s.radioTo === 'fire') return go(step);
    if (G.aid.here && lit(G)) return ask('Shirley Engine', 'We’re here. Where do you want us?', [['All crews, hit the fire', () => order(G, 'both')], ['All crews, protect the other buildings', () => order(G, 'attack')], ['Split up and do both', () => order(G, 'protect')]]); if (G.aid.asked) return say('Shirley, Knightstown, how far out?', 'Shirley Engine', G.aid.here ? 'We’re right here with you.' : 'Still on the road. Hold what you have.');
    if (big(G)) return go(() => G.aid.request()); wrong(t, C?.fire && lit(G) ? 'This one is small enough for your crew. Get water on it, and call them if it grows.' : 'Nothing here needs another engine. Let them stay home and rest.'); });
  add('Ambulance', now === 'medic' || now === 'step' && C.s.radioTo !== 'fire', () => {
    const t = `Dispatch, ${me}. Send an ambulance.`, v = G.inc.victim?.state; if (now === 'medic') return go(step); if (now === 'step' && C.s.radio && C.s.radioTo !== 'fire') return go(step);
    if (G.care && !G.care.called && G.care.on) return go(() => G.care.call());
    if (P) return say(`Dispatch, ${me}. How far out are the medics?`, 'Dispatch', G.medic ? 'They are almost to you.' : 'They are on the way. Keep doing what you are doing.');
    if (v === 'down' || v === 'carried') { const new_ = G.pickup?.call(); return say(`Dispatch, ${me}. One person hurt by the smoke. We need an ambulance.`, 'Dispatch', new_ ? 'Copy, an ambulance is rolling.' : 'The ambulance is already on the way to you.'); } if (G.pickup?.busy) return say(t, 'Dispatch', 'They are already there with you.');
    wrong(t, 'Nobody here is hurt. Leave the ambulance for someone who needs it.'); });
  if (G.role === 'police') add('Sheriff’s deputy or drug dog', S?.at && !S.outcome && D.wantsBackup(S), () => S?.at && !S.outcome && S.radio ? go(() => D.radioMenu(S)) : wrong(`Dispatch, ${me}. Can you send me a deputy?`, S?.at && !S.outcome ? 'Call in the stop first, so we know where you are. Then ask for a deputy.' : 'You don’t have a scene that needs a second car.'));
  add(chief, 0, () => ask(chief, 'Go ahead. What do you need?', [['What should I do next?', () => say(`Chief, ${me}. What’s next?`, chief, goal())], ['How are we doing?', () => say(`Chief, ${me}. How does it look?`, chief, C?.fire ? lit(G) > 14 ? 'It’s still growing. More water, or more help.' : lit(G) ? 'You’re winning. Chase the last hot spots.' : 'Fire’s knocked down. Check for heat in the walls.' : 'One step at a time. You’re doing it right.')]]));
  if (!G.room) add(MECHANIC, 0, () => G.eng.hp < 97 ? go(() => G.mend.call()) : wrong(`${MECHANIC}, can you come out here?`, 'There isn’t a scratch on that truck.'));
  D.show({ who: 'Radio', text: 'Who do you want to call?', opts: [...o.slice(0, 7), ['Put the radio down', end, 0]] });
}
function order(G, was) { G.pd.close(); G.radioT = G.time; G.aid.order = was; G.aid.command(); }

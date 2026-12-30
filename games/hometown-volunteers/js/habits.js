// The things good responders do on every single call, in the same order, until it is habit. The game never forces them:
// skip one and somebody notices, and it goes on the report that comes back from the hospital.
// Order and reasons follow the public skill sheets for emergency medical responders (sources in Training notes).

// What you did, what could be better, what you should have done.
export class Chart {
  constructor() { this.did = []; this.better = []; this.should = []; }
  put(L, t) { t = t.replace(/\.$/, ''); if (!this[L].includes(t)) this[L].push(t); }
  ok(t) { this.put('did', t); }
  meh(t) { this.put('better', t); }
  bad(t) { this.put('should', t); }
  // best, fair or poor. Nobody dies in this game. A poor day means a longer stay.
  grade(C) { const s = this.should.length, b = this.better.length, n = C?.called ? C.score : 70; return s >= 3 || n < 30 ? 2 : !s && b <= 2 && n >= 60 ? 0 : 1; }
}
const LOOK = ['Porch light on, a car in the drive, nobody shouting. No smoke, no odd smell.', 'A dog is barking, but behind a gate. The walk is clear. Nothing smells wrong.', 'Door is open a crack and somebody is waving you in. No smoke, no wires, no weapons you can see.', 'Quiet. One light in the back. The steps are loose, so watch your feet on the way out.'];

// When the gloves go on depends on the call. A glove that has touched a door, a knob or a railing is not clean any more,
// so most calls wait until you are beside the patient. at: 'door' (there will be no time inside, or there is blood already),
// 'truck' (outdoors, nothing to touch on the way) or 'patient'. why: said the first time you play the call, and any time you slip.
const GLOVES = {
  overdose: { at: 'door', why: 'Somebody may not be breathing in there, and there could be vomit or a needle. Your hands will be busy the second you get inside.' },
  choke: { at: 'door', why: 'A choking person has minutes. You will have your arms around them right away, so there is no time for gloves inside.' },
  saw: { at: 'door', why: 'There is blood on the step already. You could get it on your hands before you even see him.' },
  birth: { at: 'door', why: 'A baby brings a lot of blood and fluid, and it can come fast. We will change to a fresh pair before we help with the baby.' },
  co: { at: 'door', why: 'They have been throwing up, and we may have to help them right back out the door. There will be no time inside.' },
  sugar: { at: 'patient', why: 'We are going to poke a finger to check the sugar. Germs from a doorknob do not belong near that little hole.' },
  chest: { at: 'patient', why: 'Nobody said anything about blood. Gloves that touched the front door would carry those germs right to him.' },
  stroke: { at: 'patient', why: 'A stroke can make a person drool, so we want gloves. We want them clean, not fresh off the doorknob.' },
  allergy: { at: 'patient', why: 'There may be a shot in the leg on this one. Germs from the door do not belong anywhere near a needle.' },
  hip: { at: 'patient', why: 'Older skin tears easily in a fall. If she has a scrape, we want clean gloves on it, not what was on the railing.' },
  copd: { at: 'patient', why: 'We will be handling the oxygen on his face, and his lungs are sick enough. Nothing from the doorknob goes near his nose and mouth.' },
  seizure: { at: 'patient', why: 'There may be spit or blood around her mouth, so we do want gloves. They go on right before we touch her, so they are still clean.' },
  burn: { at: 'patient', why: 'Skin keeps germs out, and a burn takes that away. Of all the calls, this one needs gloves that have touched nothing else.' },
  heat: { at: 'patient', why: 'He is sweating, and he may throw up, so we want gloves. The door comes first and he comes second, so wait and keep them clean.' },
  refuse: { at: 'patient', why: 'He came off a ladder, so he may have a cut he is not telling us about. Clean gloves go on when he lets us look.' },
  skip: { at: 'patient', why: 'He says he is not hurt, but a fall can leave a scrape. Gloves that opened two doors on the way in are not clean.' },
  pearl: { at: 'patient', why: 'This one starts with talking, and nobody needs gloves for that. Put clean ones on when we have to touch her.' },
  lou: { at: 'patient', why: 'We will be handling the oxygen on his face. Keep the germs from the front door away from his nose and mouth.' },
  dale: { at: 'patient', why: 'He is scared, and talking comes first. Clean gloves go on when we have to touch him.' },
  button: { at: 'patient', why: 'We do not even know who is hurt yet. Save the clean gloves until there is somebody to touch.' },
  ghost: { at: 'patient', why: 'She went down shaking, so there may be spit or blood by her mouth. We want gloves for that, and we want them clean.' },
  arrest: { at: 'truck', why: 'If he is not breathing, we start pushing on his chest right away. There is no door out here to get them dirty.' },
  fall: { at: 'truck', why: 'The caller said she is bleeding from the head. There is no door between us and her, so the gloves stay clean.' },
  breath: { at: 'truck', why: 'We may be putting a mask on his face. There is no door between us and him, so the gloves stay clean.' },
  wreckcare: { at: 'truck', why: 'A wreck means blood until we know it does not. Put them on now, because both hands will be busy down there.' },
  rake: { at: 'truck', why: 'He is cut badly, and pressing on it is the first thing we do. There is no door out here to get them dirty.' }
};
const TOLD = 'hv-gloves', callId = G => G.call?.id || G.care?.id, plan = (G, out) => GLOVES[callId(G)] || { at: out ? 'truck' : 'patient', why: 'Gloves that touched the door are not clean any more. Clean ones go on right before we touch the patient.' };
const told = id => { try { return JSON.parse(localStorage.getItem(TOLD) || '[]').includes(id); } catch { return false; } }, tell = id => { try { const L = JSON.parse(localStorage.getItem(TOLD) || '[]'); if (!L.includes(id)) localStorage.setItem(TOLD, JSON.stringify([...L, id])); } catch { } };
// The reason, if this player has not heard it on this call yet. slip: they got it wrong, so they hear it again.
const reason = (G, g, slip) => { const id = callId(G); if (!slip && told(id)) return ''; tell(id); return ' ' + g.why; };

// Before the door opens. done() runs when you go in.
export function doorway(G, o, done) {
  const D = G.pd, C = G.chart, st = {}, out = o.out, g = plan(G, out), now = g.at !== 'patient'; let say = out ? 'You are on scene. What do you do before you walk up?' : 'You are at the door. What do you do first?';
  const leave = () => { D.close(); done(); }, go = () => {
    if (!st.l) C?.bad(out ? 'Look for traffic, wires and other danger before you walk up' : 'Stop at the door and look for danger');
    if (now && !st.g) { C?.bad(out ? 'Put gloves on before you walk up' : 'Put gloves on before you go in'); D.show({ who: 'Your partner', text: 'Hey. Gloves. Here, take mine.' + reason(G, g, 1), opts: [[out ? 'Put them on and walk up' : 'Put them on and go in', leave]] }); return; }
    if (!st.l) G.sayNow('Your partner', 'Slow down a second. We did not even look around.'); leave(); };
  const show = () => D.show({ who: 'Your partner', text: say, opts: [
    ...(st.g || st.wait ? [] : [['Put my gloves on', () => { G.sound.tone(520, .05); if (now) { st.g = 1; C?.ok('Gloves on at the right time'); say = 'Gloves on.' + reason(G, g) + (st.l ? ' Ready when you are.' : ' What else?'); } else { st.wait = 1; C?.meh('Save clean gloves until you are beside the patient, after the door'); say = 'Not yet. Take those off and wait until we are beside the patient.' + reason(G, g, 1); } show(); }]]),
    ...(st.l ? [] : [['Stop, look and listen for danger', () => { st.l = 1; C?.ok('Checked that the scene was safe'); say = (typeof o.look === 'string' ? o.look : LOOK[Math.floor(G.rnd() * LOOK.length)]) + (st.g ? ' We are good.' : ''); show(); }]]),
    [out ? 'Walk up to them' : 'Knock and go in', go]] });
  show();
}
// Indoors on most calls: clean gloves, right before the first touch. Returns what to say. slip: they were about to touch without.
export const glovesNow = (G, slip) => { const g = plan(G), C = G.chart; G.sound.tone(520, .05); if (slip) C?.bad('Put clean gloves on before you touch the patient'); else C?.ok('Clean gloves on right before touching the patient'); return (slip ? 'Hold on. Clean gloves first.' : 'Clean gloves on.') + reason(G, g, slip); };
export const glovesLate = G => plan(G).at === 'patient';
// For the stories, where you may talk as long as you like: it only comes up when you are about to touch somebody.
export function beforeTouch(G, done) {
  const D = G.pd, end = () => { D.close(); done(); }, after = slip => D.show({ who: 'Your partner', text: glovesNow(G, slip), opts: [[slip ? 'Put them on and go ahead' : 'Go ahead', end]] });
  D.show({ who: 'Your partner', text: 'You are about to put your hands on the patient. What first?', opts: [['Put clean gloves on', () => after(0)], ['Nothing. Go ahead', () => after(1)]] });
}
// Outdoors there is no door, so you stop at the truck instead.
export const before = look => ({ goal: 'Get ready at the truck', tip: 'Ten seconds here saves trouble later', enter: (G, c) => G.after(.3, () => G.chart ? doorway(G, { out: 1, look }, () => { c.ok = 1; }) : c.ok = 1), tick: (G, dt, c) => c.ok && !G.pd.talk });
// The first words, and the question everybody forgets.
export const hello = (P, o = {}) => ({ goal: 'Your first minute', tip: 'The same way every time. That is how it gets to be habit', enter(G, c) {
  const D = G.pd, C = G.chart, st = {}, up = P.s.awake, late = glovesLate(G); let who = 'Your partner', say = up ? 'They are looking right at you. What first?' : 'No answer when you call to them. What first?';
  const show = () => D.show({ who, text: say, opts: [
    ...(st.n ? [] : [[up ? 'Hi, I am with the Kennard volunteers. May I help you?' : 'Say who you are out loud, and start helping', () => { st.n = 1; C.ok(up ? 'Said who you are and asked to help' : 'Told them who you are, even with no answer'); who = up ? o.who || 'Patient' : 'Fire Chief'; say = up ? o.hi || 'Yes. Please. I am so glad you are here.' : 'Right. When a person can not answer, the law figures they would want help.'; show(); }]]),
    ...(st.m ? [] : [['Is anybody else hurt or sick?', () => { st.m = 1; C.ok('Asked if anyone else was hurt or sick'); who = o.whoelse || 'Family'; say = o.count || 'No, just the one. The rest of us are fine.'; show(); }]]),
    ...(late && !st.g ? [['Put clean gloves on', () => { st.g = 1; who = 'Your partner'; say = glovesNow(G, 0); show(); }]] : []),
    ['Get to work', () => { if (late && !st.g) { st.g = 1; who = 'Your partner'; say = glovesNow(G, 1); show(); return; } if (!st.n && up) C.meh('Say who you are and ask before you touch someone'); if (!st.m) C.meh('Ask if anybody else is hurt or sick'); c.ok = 1; D.close(); }]] });
  G.gaze = G.time + 2.5; G.after(.35, show);
}, tick: (G, dt, c) => c.ok && !G.pd.talk });
// While you wait: check them again. People change.
export const again = (P, c) => G => { const C = G.chart; if (!C || c.again || !G.care?.called) return []; return [[P.x, P.z, 2.4, 'Check them again', () => { c.again = 1; C.ok('Checked them again while you waited'); P.see('Pulse', 'Breathing', 'Oxygen', 'Blood pressure', 'Awake'); const s = P.s; G.sayNow('You', s.pulse ? `Second check. Pulse ${Math.round(s.pulse)}, breathing ${Math.round(s.breathing)}, oxygen ${Math.round(s.spo2)}. Writing down the time.` : 'Still no pulse. We keep going.'); }]]; };
export const waited = (G, c) => { if (G.chart && !c.again && !c.told) { c.told = 1; G.chart.meh('Check them again while you wait. One set of numbers is a snapshot, two show which way they are going'); } };

// What the hospital called back to say. [best, fair, poor]. Everybody lives.
const HOSP = {
  sugar: ['Sugar held steady. A good meal, a talk about lunch, and home before dark.', 'Sugar dipped once more on the way in. Kept until morning, then home.', 'It took a while to get the sugar back up. Two nights in, and home with a plan.'],
  chest: ['It was a heart attack, a small one. They opened the blocked artery fast and he is already complaining about the food.', 'The artery is open. It took longer than it should have, so he will be in for most of the week.', 'The heart took some damage. He is going to need rehab, and he will be home in two weeks.'],
  stroke: ['She got the clot medicine in time because you had the time she was last normal. Her smile is coming back.', 'She got treated, close to the limit. Speech therapy starts Monday.', 'Too late for the clot medicine. She is working hard on her right hand and getting better each day.'],
  allergy: ['Breathing easy. Watched for a few hours in case it came back, and home with two new pens.', 'A second round of medicine at the hospital. One night in, then home.', 'They needed a breathing tube for a day. It is out now, and they are doing well.'],
  overdose: ['Awake and talking to a counselor, by choice. They asked who was breathing for them.', 'Needed one more dose on the way in. Awake now, with some help lined up.', 'They went too long without air. A week in the hospital, and a lot of people pulling for them.'],
  co: ['All of them got oxygen for a few hours and went to stay at Grandma’s. The furnace is red-tagged.', 'Headaches hung on until the next day. All of them are home, with a new alarm.', 'They were in that air longer than they had to be. Two nights in the hospital, all doing well now.'],
  hip: ['Broken hip, set the same night. Because nobody stood her up, it was a clean fix.', 'Broken hip, fixed in the morning. She is walking the hall with a nurse.', 'The break shifted before surgery. It is fixed, but it will be a slow winter.'],
  arrest: ['Heart is beating on its own. The doctor said the first five minutes made the difference. That was you.', 'Heart is beating. Still sleepy, and a few ribs are sore, which means somebody pushed hard enough.', 'It took the hospital a long time to steady the heart. It is steady now, and the family is with him.'],
  fall: ['Six stitches, a splint, and a clean head scan. Home for supper.', 'They kept them overnight because of the blood thinner. Scan is clean.', 'A slow bleed showed up on the second scan. They caught it. A few days in, then home.'],
  breath: ['Three breathing treatments and a new inhaler. Home the same night.', 'Kept overnight on treatments. Breathing easy by breakfast.', 'They were worn out by the time they got here. Two days in, and a stern talk about inhalers.'],
  wreckcare: ['A bruised chest and a sore neck, nothing broken. You picked the right one first.', 'A cracked rib. One night in, then home with a pillow to cough into.', 'There was bleeding inside that took a while to find. Fixed, and doing well.'],
  copd: ['Two days on treatments and home again. The lighter is still in your truck. Keep it.', 'Rough first night. Four days in, breathing better, and thinking about quitting.', 'A week in the hospital. He says to tell you that he is done smoking this time.'],
  birth: ['Eight pounds even, loud, and warm as toast. Mom is having the other half of that pizza.', 'He got a little cold on the way in. An hour under the warmer, and he is fine.', 'Mom lost more blood than we like. She got what she needed, and they both go home Thursday.'],
  seizure: ['No injuries at all. Medicine changed, and home the next day.', 'Kept overnight to watch. No more seizures.', 'Sore shoulder and a chipped tooth on top of it all. Seen, treated and home.'],
  choke: ['Checked over, a little sore in the ribs, and home. Supper will be soup.', 'Throat is scraped up. One night in to be safe.', 'They went a long time without air. Three days in, and doing fine now.'],
  saw: ['Tendon repaired, twenty stitches, full use of the hand expected.', 'He lost a good bit of blood. Two nights in, and the hand works.', 'He needed blood when he got here. The grip will take months, but the hand is staying.'],
  burn: ['It should heal without much of a scar. The cool water did that.', 'Deeper than it had to be. Skin clinic once a week for a while.', 'The throat swelled on the way in and they had to help her breathe. She is through it now.'],
  heat: ['Temperature was already coming down when they got here. One night in. Kidneys look fine.', 'It took an hour to cool them off. Two days in the hospital.', 'Hot too long. The kidneys are sulking, but they are turning around.'],
  refuse: ['He came in, grumbling. There was a small crack in one bone of the neck. If he had gone to bed, that could have ended badly.', 'His wife drove him in at midnight with a worse headache. He should be all right.', 'He passed out at breakfast and his wife called again. He is here now and he is going to be fine.'],
  tale: ['Seen, sorted out, and back home. The nurses want to hear more of the stories.', 'They got what they needed. It took a little longer than it could have.', 'It took longer to sort out than it should have, but they are all right.']
};
export function hospital(G, id) {
  const C = G.chart, Q = G.care; if (!C || !Q) return null; const q = Q.called;
  if (q && !C.closed) { C.closed = 1; if (q.late) C.bad('Call the ambulance sooner. They can always turn around'); else C.ok('Called the ambulance in good time'); if (q.bad) C.bad('Only report what you saw or were told'); if (q.ok >= q.n * .8) C.ok(`Gave a full report, ${Math.floor(q.ok)} of ${q.n}`); else C.meh(`Find out more before you call. You had ${Math.floor(q.ok)} of ${q.n} things to report`); }
  const g = C.grade(Q); return { g, text: (HOSP[id] || HOSP.tale)[g], lists: [['What you did right', C.did.slice(0, 8)], ['What could be better', C.better.slice(0, 5)], ['What you should have done', C.should.slice(0, 5)]] };
}
// The card on the report screen.
export function hospHTML(h) { const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;'); return `<h2>Word from the hospital</h2><p class="g${h.g}">${esc(h.text)}</p>` + h.lists.filter(l => l[1].length).map(([t, L], i) => `<h3 class="l${h.lists.findIndex(q => q[0] === t)}">${t}</h3><ul>${L.map(q => `<li>${esc(q)}</li>`).join('')}</ul>`).join(''); }

// What people say when the roadside loses. Every line is fixed text, so a recording can be matched to it by its id.
// who: the name on the radio. 'chief' is the Fire Chief for fire and EMS, and the Police Chief for police.
export const LINES = {
  // your own automatic call after a pole comes down
  pole_call: { who: 'You', say: [
    'Dispatch, we just took down a telephone pole. Send the utility company.',
    'Dispatch, we have a pole down and wires in the road. That one was us.',
    'Dispatch, call the utility company. We need one new pole, please.',
    'Dispatch, we hit a pole. Everybody is okay. The pole is not.',
    'Dispatch, pole down, wires down. We are staying clear. Send the utility crew.',
    'Dispatch, this is embarrassing. We need the utility company again.'] },
  power_reply: { who: 'Power company', say: [
    'Copy, pole down. A line crew is on the way. Treat every wire as live, and stay back 35 feet.',
    'We see the outage. Keep everybody 35 feet from those wires until we get there.',
    'Crew is rolling with a new pole. Do not touch anything that wire is touching.',
    'Got it. We are shutting that line off now. Until we say so, it is live.',
    'Another one? All right, we will load a pole. Keep people back 35 feet.',
    'Line crew is on the way. If a wire is on your truck, stay inside the truck.',
    'We have you on the board. Block the road and wait for our crew.',
    'We are starting to order these poles by the dozen. Crew is on the way.'] },
  power_done: { who: 'Power company', say: [
    'New pole is up and the lights are back on. Please be nice to this one.',
    'All fixed. That pole has been standing since breakfast. Let us try for supper.',
    'Power is restored. The wires are up and the road is clear.',
    'Repair is done. We left you some extra room this time.',
    'The pole is set and the line is hot. Drive around it, not through it.',
    'All finished here. The crew says hello, and slow down.'] },
  sign_done: { who: 'Street department', say: [
    'That sign is standing up again. It would like to stay that way.',
    'New post is in the ground. We are running low on posts.',
    'Your signs are fixed. The paint is still wet, so no hugging.',
    'Signs are back up. We used the good bolts this time.',
    'All straightened out. If you see the sign, that means it is working.'] },
  // the chief, now and then
  chief_sign: { who: 'chief', say: [
    'That sign said STOP or it said a street name. Either way, it did not say hit me.',
    'I heard a clang. Tell me that was not another sign.',
    'Signs are for reading, not for running over.',
    'That sign was there first. Slow down and give your corners more room.',
    'The street department just called me. They used your name.',
    'You are cutting your corners too tight. Swing wide and watch your mirrors.',
    'Somebody is going to get lost because of you. Put your eyes farther down the road.',
    'That is coming out of the pancake breakfast money.',
    'Easy on the wheel. The road is plenty wide.',
    'I can follow your whole route by the bent signs.',
    'We are supposed to help this town, not take it apart one sign at a time.',
    'Slow is smooth, and smooth is fast. Signs like it better too.',
    'One more sign and you are painting the new ones yourself.',
    'If you are close enough to hit the sign, you are off the road.',
    'Next time, brake before the turn, not in the middle of it.',
    'That sign never did a thing to you.'] },
  chief_pole: { who: 'chief', say: [
    'You hit a telephone pole. They do not move. You have to.',
    'Half the street just lost power. Slow it down.',
    'My lights just flickered. Was that you?',
    'That pole stood there for forty years. It lasted four seconds with you.',
    'We do not get to the call any faster by going through a pole.',
    'Stay in your seat until you know where every wire is.',
    'I do not want to write this report again. Watch your speed.',
    'The utility company knows my phone number by heart now.',
    'You had a whole road, and you picked the pole.',
    'That could have been a person standing there. Bring your speed down.',
    'Nobody gets help if we crash on the way. Drive like it matters.',
    'There goes the phone, the power, and my good mood.',
    'I just bought a new coffee maker, and now it has no power. Think about that.',
    'Look where you want to go, not at the pole.',
    'Poles are winning in the real world. Do not test it.',
    'You and I are going back to the cone course.'] },
  chief_major: { who: 'chief', say: [
    'That was a big hit. Is everybody all right in there?',
    'Stop right there and check your crew. That was too fast.',
    'I heard that one from my desk. Park it and look it over.',
    'That is a serious crash. We will talk about it back at the station.',
    'Arriving late is fine. Not arriving is not. Slow down.',
    'You are here to answer the emergency, not to be one.',
    'Lights and siren ask for the road. They do not give it to you.',
    'If you cannot stop in time, you are going too fast. It is that simple.',
    'That vehicle has to last us ten more years. Ease up.',
    'Take a breath. Check for injuries first, and then check the damage.',
    'That is the kind of crash that takes us off the street. Drive smarter.',
    'We have one of those, and you just folded it. Slow down.',
    'I need you in one piece. Leave more room and brake sooner.',
    'Hard lesson. Speed takes away your time to think.',
    'The whole town heard that. Get it together out there.',
    'I am not mad. Yes, I am. Slow down.'] },
  // what to do about it
  fix_vehicle: { who: 'chief', say: [
    'Come to a full stop, then call Lug Nut Repair. They will come to you.',
    'If it is smoking, stop and call the mechanic. Do not nurse it home.',
    'Remember, stop first. Lug Nut Repair cannot fix you while you are moving.',
    'Pull over and call Lug Nut Repair. It takes them about ten seconds.',
    'A bent vehicle is a slow vehicle. Stop and get it fixed before you go on.',
    'You know the drill. Stop, call the mechanic, and stay put until they are done.'] },
  fix_pole: { who: 'chief', say: [
    'The utility company fixes the pole. Your job is to stay clear of the wires.',
    'Your call is in to the utility company. Let their crew do the repair.',
    'Never move a wire yourself. Stay back 35 feet and wait for the crew.',
    'The crew will set a new pole. You just keep people away until then.'] },
  fix_sign: { who: 'chief', say: [
    'I called the street department. They will put that sign back up.',
    'The street crew will fix the sign. Until then, treat that corner like a stop.',
    'Leave the sign where it is. The street department has a new post coming.'] },
  // a neighbor standing close by. The name on the radio is theirs, and the voice must match the person.
  neighbor_pole: { who: 'neighbor', say: [
    'There goes my show! It was just getting good!',
    'Hey! My lights just went out!',
    'I have a roast in the oven! An electric oven!',
    'Is that the third one this week?',
    'Well, I guess it is candles tonight.',
    'I am all right! The pole is not!',
    'Stay back, everybody! Those wires could be live!',
    'My cake was in there! It is flat now! Flat!'] }
};
// Goes through a whole list in mixed order before anything is said twice, and never the same line twice in a row.
const left = {}, last = {};
export function pick(id) {
  const n = LINES[id].say.length; if (!left[id]?.length) { const L = left[id] = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } if (n > 1 && L[n - 1] === last[id]) L.reverse(); }
  return LINES[id].say[last[id] = left[id].pop()];
}

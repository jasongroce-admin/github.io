// What 911 finds out while you are still driving, and what the chief wants you to think about on the way.
// Each call: [what the caller said next, ...]. A line starting with '>' is the chief. They come in by how far you have left.
const FIRST = { ems: 'Fire Chief', fire: 'Fire Chief', police: 'Police Chief' };
const NEWS = {
  // ---------- medical ----------
  sugar: ['Rescue 17, patient is in the kitchen, awake but not making sense. Sweating a lot.', '>Sweaty and confused with diabetes. What are you going to check first?', 'Caller says they took insulin this morning. Not sure about lunch.'],
  chest: ['Rescue 17, he is in the living room chair, awake, gray and sweating.', '>Keep him still when you get there. Ask about allergies and pass it on. We do not give aspirin on this crew.', 'Caller says it started about half an hour ago and it goes up to his jaw.'],
  stroke: ['Rescue 17, patient is on the couch. Her words are coming out wrong.', '>Face, arms, speech, time. The most important question is when she was last normal.', 'Caller says one side of her face looks different.'],
  allergy: ['Rescue 17, patient is in the living room, hives all over, hard time breathing.', '>That can close a throat in minutes. Ask if they have their own pen, and talk them through it.', 'Caller says there were nuts in something they ate.'],
  overdose: ['Rescue 17, bathroom at the back. The roommate heard a fall. Not waking up.', '>Look before you kneel. Air comes first. The nose spray is in your bag.', 'Roommate says the lips look blue and the breathing is very slow.'],
  co: ['Rescue 17, now they say three people in the house feel sick. Headaches, one throwing up.', '>Everybody sick at once? Think about the air in there, not the food.', 'Caller says they feel a little better when they step out on the porch.'],
  hip: ['Rescue 17, she is on the living room floor, awake. Tripped on a rug.', '>Do not let anybody stand her up before you get there.', 'Caller says one foot is pointing the wrong way.'],
  arrest: ['Rescue 17, caller says he is not breathing. We are telling them how to do chest compressions.', '>Bring the AED with you on the first trip. Hands on the chest as soon as you get there.', 'Second caller says he grabbed his chest and dropped, two minutes ago.'],
  fall: ['Rescue 17, patient is sitting on the sidewalk, bleeding from the forehead. Awake and talking.', '>Ask about blood thinners. A small cut can be a big deal.', 'Caller is holding a clean towel on it.'],
  breath: ['Rescue 17, patient is on the bench at the court. Can only say two or three words.', '>Short words mean they are working hard. Sit them up, and get your oxygen ready.', 'A friend says it is asthma, and the inhaler is empty.'],
  copd: ['Rescue 17, living room chair. Seventies, on home oxygen, can not catch his breath.', 'Caller says he will not put the cigarettes down.', '>Oxygen and a flame do not mix. The cigarette goes before anything else.'],
  birth: ['Rescue 17, living room floor. Pains are right on top of each other, and she wants to push.', '>Clean towels, warm room, and your hands to support. You never pull. Mom does the work.', 'Caller is the dad. He is on speaker, and he is also in the closet looking for a bag.'],
  crisis: ['Rescue 17, no lights at the house, please. Police are there now, making sure it is safe.', '>One of you talks, and sits down to do it. Ask straight out about suicide. It does not put the idea there.', 'The friend who called is still with them.'],
  seizure: ['Rescue 17, living room floor. Shaking has been going about two minutes.', '>Note the time when you walk in. Nothing goes in the mouth, and nobody holds them down.', 'Caller says there is a coffee table right next to their head.'],
  choke: ['Rescue 17, kitchen table. Choking on supper. Can not talk, can not cough.', '>Five back blows, five belly thrusts, and keep going. Leave the bags, go straight in.', 'Caller says the face is turning color.'],
  saw: ['Rescue 17, saw cut to the forearm. He made it into the kitchen. A lot of blood.', '>Gloves, then hard pressure. If it does not stop, you know what is in your bag.', 'Caller says two dish towels are already soaked.'],
  burn: ['Rescue 17, burned hand and arm at the stove. Caller says the fire is out.', '>Make sure it really is out. Then listen to the voice. Hoarse means trouble.', 'Caller is asking if butter is okay. We said no.'],
  heat: ['Rescue 17, patient is on the couch after mowing all afternoon. Very hot, talking nonsense.', '>Hot and confused is heat stroke. Cooling is the treatment, and it starts before the ambulance.', 'Caller says the air conditioner is broken.'],
  refuse: ['Rescue 17, this is a man who fell off a ladder. His wife called. He says he is fine.', '>Check him over anyway. Then make sure he can decide with a clear head.', 'Wife says he hit his head and does not remember the ladder.'],
  wreckcare: ['Rescue 17, two people. One is walking around yelling, the other is still in the car.', '>The loud one is breathing fine. Go look at the quiet one first.', 'Caller says there is steam. No fire, no wires down.'],
  skip: ['Rescue 17, he is in the community room on the floor. Says he needs a tugboat.', '>Third time this week. This time find out why.'],
  pearl: ['Rescue 17, she is at a table in the community room. Took her pills twice, maybe.', '>Find the bottles. The bottles do not forget.'],
  lou: ['Rescue 17, room four. The oxygen machine is on and he still can not breathe.', '>Lou smokes cigars. Look for a lit one before you do anything else.', 'The desk says he moved his furniture this morning.'],
  dale: ['Rescue 17, room five. Fast breathing, numb hands, and he says there is a beam.', '>Take him seriously. Panic feels like dying. Rule out the bad things first.'],
  button: ['Rescue 17, the button came from the community room. Now it has gone off a second time.', '>Probably nothing. Go in like it is something.'],
  ghost: ['Rescue 17, she fell by the fish tank and shook all over. She is waking up now.', '>Somebody saw the whole thing. Ask how long it lasted.'],
  rake: ['Rescue 17, he is by the rake on the ground, holding his leg. Heavy bleeding.', '>Make sure the machine is off before you kneel next to it.', 'Caller says the machine is shut off now. He also says there is a goat.'],
  // ---------- fire ----------
  shed: ['Engine 17-1, caller says the red shed out back is fully involved and the paint is bubbling on the dark shed beside it.', '>First water goes on what has not burned yet, then the red shed. The big doorway is open, so put your stream right through it.', 'Everybody is out of the house. Repeat, everybody is out.'],
  house: ['Engine 17-1, fire is at the back of the house. Smoke is pushing out of the front now.', '>One person not out yet. Somebody has to be the first one to the front door. That is you.', 'Caller says the resident is on the front step and can not walk any farther.'],
  stove: ['Engine 17-1, it started on the kitchen stove, at the back of the house.', '>Kitchen fires climb. Check the cabinets and the ceiling over the stove.', 'Caller says everyone is on the lawn, and somebody threw water on it.'],
  wires: ['Engine 17-1, caller says a wall in the back bedroom is hot to touch.', '>Hot wall, no flames. Take the camera with you, and do not open anything until you have looked.', 'Lights went out in half the house. Everyone is outside.'],
  carport: ['Engine 17-1, the car is burning under the hood and it is only a few feet from the siding.', '>Stay out from in front of the bumpers. Come at it from the side.', 'Caller says the gas tank is full.'],
  ashes: ['Engine 17-1, fire is on the front porch and climbing the post.', '>Knock down the porch, then look up under the roof edge.', 'One person went back in for his shoes. He is at the front door now.'],
  nextdoor: ['Engine 17-1, flames through a back window. Wind is pushing it toward the next house.', '>Cool the house next door first. And think about calling for help early.', 'The neighbors are out. One person from the burning house is on the front step.'],
  barn: ['Engine 17-1, second caller says flames are through the barn roof.', '>That is more than one truck can carry. Get on the radio for mutual aid as soon as you see it.', 'The farmer says there is a big propane tank close to the barn.'],
  grass: ['Rescue 17, the fire is about the size of a basketball court and moving toward the barn.', '>Start at the back where it has already burned, and work up the sides. Never stand in front of it.', 'Wind is steady. The farmer is moving a tractor out of the way.'],
  pinned: ['Engine 17-1, one person in the driver seat, awake. The door will not open.', '>Steady the car first. Then kill the power. Then we cut.', 'Caller says there is steam from the front, no flames, no wires down.'],
  coalarm: ['Engine 17-1, the family is in the yard. All of them have headaches.', '>You can not see or smell it. Masks on before you go through that door.', 'Caller is not sure everybody came out.'],
  kero: ['Engine 17-1, it is a kerosene heater in the living room. A curtain has caught.', '>Keep the door behind you. If one extinguisher will not do it, you leave.', 'Caller says he is outside and nobody else lives there.'],
  chimney: ['Engine 17-1, sparks coming out of the top, and the stove pipe is glowing.', '>Do not put water down a hot chimney. Shut the air off first.', 'The kids are in a neighbor’s car. Everybody is out.'],
  // ---------- police ----------
  breakin: ['P-1, the shed door was pried open some time last night.', '>Do not touch anything until you have looked at all of it.', 'The neighbor saw a truck and will meet you outside.'],
  welfare: ['P-1, the last anybody heard from her was last night, about eight.', '>Knock, listen, and walk around the house. Look through the windows before you think about the door.', 'She lives alone and she takes heart medicine.'],
  crash: ['P-1, two cars in the lane, both drivers out. One is holding their neck.', '>Park so your car protects them. Lights stay on.', 'Caller says other drivers are squeezing past on the shoulder.'],
  wreckpd: ['P-1, driver is awake and still in the seat. Steam from the front, no fire.', '>Your car goes between them and the traffic. Then look at the road before anybody drives over it.', 'One person says they saw the whole thing.'],
  teeth: ['P-1, victim is hard to understand. We think it is teeth.', '>Ask before you accuse. They all have to eat supper together tomorrow.'],
  vents: ['P-1, caller says it is preaching, it is coming out of the vents, and it knows his name.', '>Everybody in there has a point. Find out what each one needs.'],
  hens: ['P-1, now the caller says one of the noises laid an egg.', '>You can not just walk into somebody’s home. Know your reason, or get a yes.'],
  scam: ['P-1, the desk says he is asking for a ride to buy gift cards.', '>Do not laugh at him. These people are good at it. Get him off the phone, then listen.'],
  fence: ['P-1, now there is a goat in it.', '>Split them up before you ask anything. Two stories, one at a time.'],
  crow: ['P-1, caller says the man has not moved in three days. Not even at night.', '>Take it seriously until you know better. Walk up from the side.']
};
export const briefed = id => !!NEWS[id];

// One of these rides along with every call. It counts down the distance to the call, not the clock.
export class Brief {
  constructor(id, role) { this.L = NEWS[id] || []; this.who = FIRST[role]; this.n = 0; this.t = 0; this.far = 0; this.heard = []; }
  tick(G, dest, dt) {
    if (this.n >= this.L.length || !dest) return; const d = Math.hypot(G.eng.x - dest.x, G.eng.z - dest.z); this.far = Math.max(this.far, d, 60); this.t += dt; this.gap = (this.gap || 0) - dt;
    if (this.gap > 0 || this.t < 7 || G.radioQ?.length || d > this.far * (1 - (this.n + 1) / (this.L.length + 1)) && this.t < 22 + this.n * 16) return;
    this.say(G);
  }
  say(G) { const q = this.L[this.n++], chief = q[0] === '>'; G.radio(chief ? this.who : 'Dispatch', chief ? q.slice(1) : q); this.heard.push(q); this.gap = 9; }
  // Got there first? Then you hear the last thing 911 knew as you climb out.
  land(G) { const L = this.L.slice(this.n).filter(q => q[0] !== '>'); this.n = this.L.length; if (L.length) G.radio('Dispatch', L.at(-1)); }
}

// Everything Carolyn knows. Each tree has branches, each branch has sayings. A saying is [what she says, [you ask, she answers], ...].
// The sayings are old and belong to everybody. Where a saying is wrong, she says so.
export const TREES = [
  { id: 'sky', q: 'How do you tell the weather?', hi: 'You look up, dear. Folks told the weather for a thousand years before anybody had a radio. Where do you want to start?', kids: [
    { q: 'Read the sky', L: [
      ['Red sky at night, sailor’s delight. Red sky in morning, sailors take warning.', ['Does it work out here, with no sailors?', 'It does. Our weather mostly comes from the west. A red sunset means the air over there is clear and dry, and it is headed this way. A red sunrise means the good air already went by.']],
      ['Ring around the moon, rain or snow soon.', ['What makes the ring?', 'Ice, way up high, in clouds so thin you hardly see them. Those thin clouds often run a day ahead of a storm. Pretty, and a little bossy.']],
      ['Mackerel sky and mares’ tails make tall ships carry low sails.', ['What is a mackerel sky?', 'Little rows of clouds, like scales on a fish. Mares’ tails are the long wispy ones. See both together and a change is coming, so bring the wash in.']],
      ['Rainbow in the morning gives you fair warning.', ['Why only in the morning?', 'The sun is in the east then, so the rainbow is in the west, and so is the rain. And it is coming to see you.']],
      ['Clear moon, frost soon.', ['I always thought clouds were cold', 'Clouds are a quilt, dear. Take the quilt off at night and all the heat goes right up. That is when I cover my tomatoes.']],
      ['When clouds look like towers and steeples, there will be showers for the peoples.', ['You made that one up', 'I did not! I may have dusted it off a little. Tall clouds by noon, thunder by supper. Watch them grow.']]] },
    { q: 'Watch the animals', L: [
      ['When the swallows fly low, rain is on the way.', ['How do they know?', 'They do not. They are chasing supper. The bugs stay low when the air gets heavy, and the birds go where the bugs are.']],
      ['Count a cricket’s chirps for fourteen seconds, then add forty. That is how warm it is.', ['That can not be right', 'Try it some summer night. Cold crickets are slow crickets. It gets you close, and a cricket never needs a battery.']],
      ['If the woolly worm has a wide brown band, the winter will be mild. If he is mostly black, buy more firewood.', ['Is he ever right?', 'About as often as I am at cards. Nobody has ever proved it. But he is very sure of himself, and I like that in a worm.']],
      ['When the cows lie down in the field, it is fixing to rain.', ['Is that true?', 'Or they are tired. I give a cow the benefit of the doubt. If they all crowd in one corner, though, look behind you.']],
      ['A cat that washes behind her ears is washing for rain.', ['What does Savannah say?', 'That white cat out by the barn? She washes every day, so by her it rains all year. She is only right in April.']],
      ['When spiders take down their webs, a storm is coming. When they spin in the morning, it will be a fine day.', ['You leave them up?', 'In the garden I do. A spider works all night for no pay. I say good morning to every one.']]] },
    { q: 'Ask the plants', L: [
      ['When the leaves show their undersides, be sure that rain betides.', ['What turns them over?', 'The wind comes around from a new side, and damp air makes the stems go soft. Watch the maples. They go all silver just before it hits.']],
      ['Split a persimmon seed. If you see a spoon, you will shovel snow. A knife, and the wind will cut you. A fork, and winter will be easy.', ['What is it most years?', 'A spoon. It is Indiana, dear. It is nearly always a spoon.']],
      ['Onion skins very thin, mild winter coming in. Onion skins thick and tough, winter will be cold and rough.', ['Do you believe it?', 'I believe in onions. I check the skins, I say hmm, and then I make soup either way.']],
      ['When the dandelions close up in the daytime, get your umbrella.', ['They can do that?', 'They fold up when the light goes gray and the air gets damp. The smartest weed there is. You can eat the leaves, too.']],
      ['The more acorns on the ground, the harder the winter.', ['Does the tree know?', 'The tree is only telling you about last spring. Good weather then makes a lot of acorns now. The squirrels do not care why.']]] },
    { q: 'Go by the calendar', L: [
      ['If March comes in like a lion, it goes out like a lamb.', ['And if it comes in like a lamb?', 'Then hide the patio chairs. March always pays you back.']],
      ['For every fog in August, there will be a snow in winter.', ['Who counts them?', 'You put a bean in a jar for every foggy morning. Then you forget where you put the jar. I have found beans in April.']],
      ['Rain before seven, clear by eleven.', ['Why would that be?', 'Most rain only lasts a few hours before it moves along. So if it starts early, it is done early. It gives you time for a second cup.']],
      ['Thunder in February, frost in May.', ['That is a long wait', 'It is. Write it on the calendar anyway. Half of knowing the weather is writing things down.']],
      ['April showers bring May flowers.', ['Everybody knows that one', 'Everybody knows it, and they still grumble in April. I say thank you for every drop. So do these.']],
      ['Onion snow, that is the last little snow in spring, right after the onions go in.', ['Does it hurt them?', 'Not one bit. An onion has manners. It waits. Do not put your coat away until you have seen it.']]] },
    { q: 'Storms', L: [
      ['See the lightning, count until you hear the thunder. Every five seconds is a mile.', ['How close is too close?', 'If you can hear it at all, you are close enough to get hit. Go inside, and wait half an hour after the last rumble. The flowers will keep.']],
      ['They used to say open the windows when a tornado comes. Do not do that!', ['What should I do?', 'Lowest floor, middle of the house, away from the glass, and something over your head. Leave the windows alone. They never helped anybody.']],
      ['They say lightning never strikes twice in the same place.', ['Does it?', 'It does, and it has favorites. Tall things. So never stand under the one big tree, no matter how wet you get.']],
      ['The smell of rain is real, you know.', ['What is it?', 'The damp wakes up the ground, and the wind carries it out ahead of the storm. Close your eyes sometime. You can smell it before you can see it.']]] }] },
  { id: 'garden', q: 'Teach me about the garden', hi: 'Now you are talking. Get down here where you can smell the dirt. What do you want to know?', kids: [
    { q: 'When to plant', L: [
      ['Plant your corn when the oak leaves are as big as a squirrel’s ear.', ['How do I measure a squirrel?', 'You do not, dear. You guess, and you let the squirrel keep his dignity. The trees wait for warm ground, and so should you.']],
      ['Potatoes go in on Good Friday. Peas by Saint Patrick’s Day.', ['What if it is still cold?', 'Peas do not mind the cold, they like it. Potatoes only mind wet feet. If the dirt sticks to your shovel, go back in and have a cookie.']],
      ['Plant what grows up when the moon is getting bigger. Plant what grows down when the moon is getting smaller.', ['Does the moon really help?', 'Nobody has proved it. But it makes you go outside and look at the moon, and that has never hurt a garden.']],
      ['Corn should be knee-high by the Fourth of July.', ['It is usually taller than me', 'It is now! The seed got better. My knees did not. These days if it is only knee-high in July, somebody is in trouble.']],
      ['Tomatoes go out after Mother’s Day, and not one day before.', ['You are sure?', 'I have watched a lot of folks plant in April to show off. Then I have watched them plant again in May, very quietly.']]] },
    { q: 'Good neighbors for plants', L: [
      ['Put marigolds by your tomatoes.', ['What do they do?', 'They keep some of the little pests in the soil away, and they look cheerful doing it. I know people who could learn from a marigold.']],
      ['Corn, beans and squash. They call them the three sisters.', ['Why sisters?', 'The corn holds the beans up. The beans feed the soil. The squash shades the ground and keeps the weeds down. Native people worked that out long before any of us.']],
      ['Never plant mint in the ground. Put it in a pot.', ['What happens?', 'You will have mint. Then your neighbor will have mint. Then the county will have mint. It is delicious, and it has no manners.']],
      ['Plant a little extra for the birds and the bees.', ['How much?', 'One for the blackbird, one for the crow, one for the cutworm, and one to grow. That is how many seeds go in the hole.']]] },
    { q: 'Keeping it alive', L: [
      ['Water early, water deep, and water the dirt, not the leaves.', ['Why early?', 'The sun will not steal it, and the leaves are dry by dark. A good long drink twice a week beats a little sip every day. That goes for people, too.']],
      ['The best thing for a garden is the gardener’s shadow.', ['What does that mean?', 'It means go out there. Every day, even for a minute. You see the trouble while it is still small. It works on children as well.']],
      ['Coffee grounds and eggshells go in the pile, not in the trash.', ['Do they help right away?', 'Nothing in a garden helps right away. Let them rot down with the leaves, and next year you have black dirt you could nearly eat.']],
      ['One year’s seeding makes seven years’ weeding.', ['So pull them early?', 'Pull them before they bloom, and after a rain when the roots let go. It is the best thinking I do all week.']],
      ['Pinch the old blooms off and you will get new ones.', ['It looks mean', 'It does! But a flower that is done takes strength from the ones that are not. There. Feel better already, do you not, honey? I was talking to the flower.']]] }] },
  { id: 'true', q: 'Old wives’ tale, or true?', hi: 'Ha! I love this game. I say one, you tell me if it is true. And do not mind the old wives. They were right more than they got credit for.', quiz: [
    ['You can catch a cold from going out with wet hair.', 0, 'A cold comes from a germ, not from a hairdo. You will be chilly, though. Wear the hat anyway, for me.'],
    ['Honey helps a cough.', 1, 'A spoon before bed really does help. But never for a baby under one year old. Honey can make them very sick.'],
    ['Put butter on a burn.', 0, 'No! Butter is for toast. Cool running water, and plenty of it, for twenty minutes.'],
    ['If you touch a baby bird, its mother will not take it back.', 0, 'Most birds can hardly smell you. If a tiny one fell, you can tuck it back in the nest. If it has feathers and hops, leave it be. It is learning.'],
    ['Cracking your knuckles gives you arthritis.', 0, 'One doctor cracked only his left hand for sixty years to find out. Both hands came out the same. It is still rude in church.'],
    ['Chicken soup is good for a cold.', 1, 'It will not cure it, but it is warm, it is salty, it gets you drinking, and somebody made it for you. That last part does the most.'],
    ['You will get warts from a toad.', 0, 'You will not. He is a good toad, and he eats the bugs off my beans. Wash your hands after, though. He has been places.'],
    ['Feed a cold and starve a fever.', 0, 'Half right. Eat if you can with either one, and drink a lot with both. Nobody ever got well on an empty cup.'],
    ['You have to wait an hour to swim after you eat.', 0, 'I made a lot of children sit by a lot of water for nothing. You may feel slow, that is all. I still say let the sandwich settle.'],
    ['Goldenrod makes you sneeze.', 0, 'Poor goldenrod. It blooms the same time as ragweed, and ragweed does the dirty work and lets her take the blame. I have known families like that.'],
    ['Carrots are good for your eyes.', 1, 'They are. There is something in them your eyes need. They will not let you see in the dark, though. I have walked into a door with a belly full of carrots.'],
    ['Moss only grows on the north side of a tree.', 0, 'It grows where it is damp and shady. Around here that is often the north, and sometimes it is all the way around. Take a map.'],
    ['You can tell the age of a tree by its rings.', 1, 'One ring a year. Fat ones for the wet years and thin ones for the dry ones. A tree writes everything down. It never brags about it.']] },
  { id: 'life', q: 'Tell me some old sayings', hi: 'I have a saying for everything, and two for Mondays. Which kind do you need today?', kids: [
    { q: 'About work', L: [
      ['A stitch in time saves nine.', ['I do not sew', 'It is not about sewing, dear. Fix the little thing today, or you will be fixing the big thing in January. You of all people know that.']],
      ['Measure twice, cut once.', ['And if I already cut?', 'Then it is a shorter shelf. We do not cry over it. We find something short to put on it.']],
      ['Many hands make light work.', ['And too many cooks spoil the broth', 'Oh, you are quick! They are both true. Dishes need hands. Soup needs one boss.']],
      ['If a job is worth doing, it is worth doing well.', ['Even the small ones?', 'The small ones most of all. Nobody claps for a swept porch. Everybody remembers who swept it.']],
      ['The early bird gets the worm.', ['The second mouse gets the cheese', 'Ha! I am keeping that one. You see? You are getting good at this.']]] },
    { q: 'About people', L: [
      ['You catch more flies with honey than with vinegar.', ['Who wants flies?', 'Nobody! That is what I always said. But try being sweet first. You can always get louder. It is hard to get quieter.']],
      ['If you can not say something nice, do not say anything at all.', ['That makes for quiet suppers', 'Some of the best ones. You can hear the corn.']],
      ['Pretty is as pretty does.', ['What does that mean?', 'It means I have seen plain people get very beautiful, one kindness at a time. I have also seen it go the other way.']],
      ['Do not count your chickens before they hatch.', ['You have a coop right here', 'I do, and I have counted wrong many times. Now I count eggs, and I only count them at night.']],
      ['A friend in need is a friend indeed.', ['That is about half my job', 'That is all of your job. You come when it is the worst day somebody ever had. I hope somebody bakes you something.']]] },
    { q: 'About hard days', L: [
      ['This too shall pass.', ['How long does it take?', 'Longer than you want, and shorter than it feels. In the meantime, eat something and go to bed. Things look different after eggs.']],
      ['It is always darkest before the dawn.', ['Is that one true?', 'Not by the clock, no. But I have never seen a night that did not quit. Not one, and I have been counting.']],
      ['Do not borrow trouble.', ['Easy to say', 'It is! And hard to do. Most of what I lost sleep over never came. I would like those hours back. I would have planted something.']],
      ['When life gives you lemons, make lemonade.', ['What if I do not like lemonade?', 'Then make a pie, and bring it to somebody who is having a worse day. That is the real recipe.']]] }] },
  { id: 'home', q: 'Any tricks for around the house?', hi: 'More than you have drawers for. Most of it is vinegar. What do you need?', kids: [
    { q: 'In the kitchen', L: [
      ['Cold butter, cold water, warm heart. That is pie crust.', ['What ruins it?', 'Fussing. You touch it as little as you can and you leave it alone. I have raised whole pies that way.']],
      ['A cast iron pan is never done, it is only getting better.', ['How do you clean it?', 'Wash it quick, dry it right away on the stove, and rub in a little oil while it is warm. Treat it right and it will outlive both of us.']],
      ['A watched pot never boils.', ['So I can walk away?', 'You can not! I have known a pot that waited for somebody to leave the room, and then it met the curtains. Stay with your pot, dear.']],
      ['To tell if an egg is fresh, put it in a glass of water.', ['What am I looking for?', 'A fresh one lies down flat. An older one stands up. If it floats, take it outside, and do not run.']],
      ['Too much salt in the soup? Put in a potato, they say.', ['Does it work?', 'Not much. It mostly gives you a salty potato. Add more water and more soup. Then you have to invite somebody, and that fixes the evening, too.']]] },
    { q: 'Cleaning up', L: [
      ['Vinegar and newspaper for the windows.', ['No streaks?', 'Not one. Half vinegar, half water. And never, ever mix vinegar with bleach. That makes a gas that can kill you. I want you to remember that one.']],
      ['Hang your sheets outside.', ['Is it worth it?', 'The first night on a sheet that dried in the sun is the best sleep there is. No soap ever smelled like that, and a lot of them have lied about it.']],
      ['Baking soda in an open box keeps the icebox sweet.', ['And for a grease fire?', 'Lid first, and turn the burner off. Soda will do on a little one. Never water. You tell people that all day long, I expect.']],
      ['A place for everything, and everything in its place.', ['Where are your glasses?', 'On my head. That is their place.']]] }] },
  { id: 'luck', q: 'Do you believe in luck?', hi: 'I do not believe in it, but I am polite to it. Just in case.', kids: [
    { q: 'Good luck', L: [
      ['Hang a horseshoe with the ends up, so the luck does not run out.', ['Some people hang it down', 'They do! They say it pours the luck on whoever walks under. I say hang two.']],
      ['Find a penny, pick it up, and all day long you will have good luck.', ['It is only a penny', 'It is a penny and a reason to look down at the flowers. That is a bargain.']],
      ['A ladybug on your sleeve is good luck. Do not shake her off.', ['Do you get many?', 'I get plenty, because I do not spray. They eat the bugs that eat my roses. So that luck is real, you see.']],
      ['A cricket on the hearth brings luck to the house.', ['And no sleep', 'That is the price. I had one behind a stove that sang for three weeks. I missed him when he quit.']]] },
    { q: 'Signs and omens', L: [
      ['If your nose itches, company is coming.', ['Mine itches now', 'Then sweep the porch! If it is your right palm, money is coming. If it is your left, money is going. Mine is always the left.']],
      ['Drop a fork and a man is coming to visit. Drop a spoon and it will be a lady.', ['What about a knife?', 'They argue about the knife. I just set an extra plate. That way I am never wrong.']],
      ['Spill the salt, toss a pinch over your left shoulder.', ['What is behind the left one?', 'Trouble, they used to say. Mostly it was my sofa.']],
      ['When a cardinal comes to your window, somebody you love is thinking of you.', ['I like that one', 'I do, too. I do not ask if it is true. I just say good morning, and I think of them right back.']]] }] }
];
export const COUNT = TREES.reduce((s, t) => s + (t.quiz ? t.quiz.length : t.kids.reduce((n, k) => n + k.L.length, 0)), 0);
export const HELLO = {
  any: ['Well, hello there, dear. Mind the blooms, they bruise.', 'There you are! I was just telling these flowers somebody nice was coming.', 'Come on over. I can talk and pull weeds at the same time.'],
  fire: ['A firefighter in my flower bed! Nothing is on fire, is it? Good. Then you can stay.'], police: ['Well, officer, I did it. I talked to the petunias. Come and sit a minute.'], ems: ['You look like you have had a long shift. Stand here by the flowers a minute. That is an order.'],
  again: ['Back for more? Good. I was not near done.', 'I thought of three more while you were gone.', 'You have good manners, coming back to an old lady.'],
  rain: ['Oh, do not fuss, it is only water. The flowers have been asking for it all week.'], snow: ['Snow is the poor man’s fertilizer, they used to say. I am just tucking everybody in.'], after: ['Smell that! Nothing smells as good as dirt after a rain.']
};
/** What she makes of the sky right now. */
export const TODAY = {
  clear: ['Blue sky, small clouds, and the swallows are up high. No rain today. You could hang a wash out.', 'The smoke is going straight up and the cat is asleep. It will hold. Take your jacket anyway.'],
  rain: ['Well, it is raining. I hardly needed a cow for that one. Watch those roads, dear, they are slick.', 'Big drops with bubbles in the puddles, they say that means it will go on a while. Drive slow for me.'],
  after: ['It just quit, and the birds are singing again. When the birds start up, it is done. Look for a rainbow, away from the sun.'],
  snow: ['Big soft flakes do not last. Little ones mean business, they say. Little snow, big snow. Go slow out there.', 'The air is quiet and the sky is the color of a nickel. There is more in it. Keep a blanket in your truck.']
};
export const PRAISE = ['You are a good listener. That is rarer than a four-leaf clover.', 'Now pass that one on. That is how they stay alive.', 'Write that down, or better, tell it to somebody young.'];
export const ALL = 'Well, I will be. That is every last thing I know, and you sat through all of it. I am so proud of you, I could burst. Now you are the one who has to remember it.';
export const COURT = {
  ask: ['Me? I thought nobody would ever ask! I have a shot that would make you cry, and I still dunk on Sundays. There are two balls out by the barn, so nobody has to wait.'],
  made: ['Ha! Old, not rusty.', 'They do not teach that one at garden club.', 'That one was for the garden club.', 'You saw that. I want you to tell people.', 'Like dropping a biscuit in gravy.', 'I have been saving that one up.'],
  yours: ['Oh, very nice, dear!', 'Look at you go! Keep that elbow in.', 'Well, somebody taught you right.', 'I am clapping on the inside. My hands are full.'],
  rest: ['Whew. I am not tired, I am just letting you catch up. What is on your mind?'], done: ['Good game! The flowers will wonder where I got to. Come and find me there.']
};

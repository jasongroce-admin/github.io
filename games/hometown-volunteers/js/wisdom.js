// Everything Carolyn knows, in the way she talks: she is from Kentucky. Each tree has branches, each branch has sayings. A saying is [what she says, [you ask, she answers], ...].
// The sayings are old and belong to everybody. Where a saying is wrong, she says so. What she tells about the 1974 tornado is on record (discoverindianahistory.org, National Weather Service).
export const TREES = [
  { id: 'kennard', q: 'Tell me about old Kennard', hi: 'Well, pull up a bucket and sit, honey. I was here for a good bit of it. What do you want to hear about?', kids: [
    { q: 'The 1974 tornado', L: [
      ['April the third, 1974. I was here for that one. It was an F4, and it tore up better than two thirds of this town.', ['What do you do after that?', 'You look for your neighbor first and your roof second. That’s the order, honey, and it’s still the order.']],
      ['The storm wrecked the grade school that afternoon, and not one child in it was hurt.', ['How did they manage that?', 'They’d had a tornado drill the day before. Just the one! Then the principal went room to room, and he ran out in the rain and got the children off the buses. So if anybody tells you a drill is silly, you send them to me.']],
      ['Folks say a tornado won’t bother with a little town.', ['Is that so?', 'Honey, a tornado can’t read the sign. Twenty of them came through Indiana that same day, and it didn’t skip us for being small.']],
      ['The Friends Church got torn up, and the welcome sign out front didn’t have a mark on it.', ['Just the sign?', 'Just the sign! So folks put a message of hope right up on it, and then they built the church back. A sign isn’t much, but it’s a place to start.']],
      ['Back then there wasn’t a telephone in your pocket to holler at you when a storm was coming.', ['So how did you know?', 'You watched and you listened. Green sky, big hail, and then a roar like a freight train where there isn’t any track. If you ever hear that, don’t you go out on the porch to look. I know that’s the first thing everybody wants to do.']]] },
    { q: 'The farm and the school', L: [
      ['My family owned the farm where they built Kennard Elementary.', ['Your farm turned into a school?', 'It did. I reckon it’s the best crop that ground ever raised, and it never once needed rain.']],
      ['A bean field and a school aren’t so different.', ['How do you figure?', 'You plant in the fall or the spring, you fret all season, and you don’t find out how you did for years.']],
      ['People ask me which is harder to raise, corn or children.', ['Which is it?', 'Children. Corn stays where you put it.']]] },
    { q: 'Your Kentucky people', L: [
      ['I’m from Kentucky. That’s where I get this way of talkin’.', ['I like how you talk', 'Well, I like how you listen! Folks up here say I’ve got an accent. I say they do, and there’s more of them, so they’re winnin’.']],
      ['In Kentucky talk a holler is a valley, a poke is a sack, and a mess is enough for supper.', ['Use them all at once', 'Run up the holler and fetch me a mess of beans in that poke. There! Now you can get by anywhere south of the river.']],
      ['Soup beans and cornbread. That’s a supper.', ['Sugar in the cornbread?', 'Sugar? Honey, that’s a cake, and I don’t care for cake. If you want something sweet, go get a cookie.']],
      ['Bless your heart.', ['Thank you, Carolyn!', 'Well, it all depends on how I said it, honey. That time I meant it.']]] },
    { q: 'Cookies and RC Cola', L: [
      ['I don’t like cake. Give me a cookie.', ['What’s wrong with cake?', 'You need a plate, a fork, and somebody’s birthday. All a cookie needs is you.']],
      ['I used to drink RC Cola. Then one day I quit, cold turkey.', ['Just like that?', 'Just like that! I believe the RC Cola took it harder than I did.']],
      ['Now, cookies I like.', ['What kind is the best?', 'The closest one, honey.']]] }] },
  { id: 'sky', q: 'How do you tell the weather?', hi: 'You look up, honey. Folks told the weather for a thousand years before anybody had a radio. Where do you want to start?', kids: [
    { q: 'Read the sky', L: [
      ['Red sky at night, sailor’s delight. Red sky in morning, sailors take warning.', ['Does it work out here, with no sailors?', 'It does. Our weather mostly comes from the west. A red sunset means the air over there is clear and dry, and it’s headed this way. A red sunrise means the good air already went by.']],
      ['Ring around the moon, rain or snow soon.', ['What makes the ring?', 'Ice, way up high, in clouds so thin you hardly see them. Those thin clouds often run a day ahead of a storm. Pretty, and a little bossy.']],
      ['Mackerel sky and mares’ tails make tall ships carry low sails.', ['What’s a mackerel sky?', 'Little rows of clouds, like scales on a fish. Mares’ tails are the long wispy ones. See both together and a change is coming, so y’all bring the wash in.']],
      ['Rainbow in the morning gives you fair warning.', ['Why only in the morning?', 'The sun is in the east then, so the rainbow is in the west, and so is the rain. And it’s coming to see you.']],
      ['Clear moon, frost soon.', ['I always thought clouds were cold', 'Clouds are a quilt, honey. Take the quilt off at night and all the heat goes right up. That’s when I go cover my tomatoes up.']],
      ['When clouds look like towers and steeples, there will be showers for the peoples.', ['You made that one up', 'I did not! I may have dusted it off a little. Tall clouds by noon, thunder by supper. Watch them grow.']]] },
    { q: 'Watch the animals', L: [
      ['When the swallows fly low, rain is on the way.', ['How do they know?', 'They don’t. They’re chasing supper. The bugs stay low when the air gets heavy, and the birds go where the bugs are.']],
      ['Count a cricket’s chirps for fourteen seconds, then add forty. That’s how warm it is.', ['That can’t be right', 'Try it some summer night. Cold crickets are slow crickets. It gets you close, and a cricket never needs a battery.']],
      ['If the woolly worm has a wide brown band, the winter will be mild. If he’s mostly black, buy more firewood.', ['Is he ever right?', 'About as often as I am at cards. Nobody has ever proved it. But he’s very sure of himself, and I like that in a worm.']],
      ['When the cows lie down in the field, it’s fixin’ to rain.', ['Is that true?', 'Or they’re tired. I give a cow the benefit of the doubt. If they all crowd in one corner, though, look behind you.']],
      ['A cat that washes behind her ears is washing for rain.', ['What does Savannah say?', 'That white cat out by the barn? She washes every day, so by her it rains all year. She’s only right in April.']],
      ['When spiders take down their webs, a storm is coming. When they spin in the morning, it will be a fine day.', ['You leave them up?', 'In the garden I do. A spider works all night for no pay. I say good morning to every one.']]] },
    { q: 'Ask the plants', L: [
      ['When the leaves show their undersides, be sure that rain betides.', ['What turns them over?', 'The wind comes around from a new side, and damp air makes the stems go soft. Watch the maples. They go all silver just before it hits.']],
      ['Split a persimmon seed. If you see a spoon, you’ll shovel snow. A knife, and the wind will cut you. A fork, and winter will be easy.', ['What is it most years?', 'A spoon. It’s Indiana, hon. It’s nearly always a spoon.']],
      ['Onion skins very thin, mild winter coming in. Onion skins thick and tough, winter will be cold and rough.', ['Do you believe it?', 'Honey, I believe in onions. I check the skins, I say hmm, and then I make soup either way.']],
      ['When the dandelions close up in the daytime, get your umbrella.', ['They can do that?', 'They fold up when the light goes gray and the air gets damp. The smartest weed there is. You can eat the leaves, too.']],
      ['The more acorns on the ground, the harder the winter.', ['Does the tree know?', 'The tree is only telling you about last spring. Good weather then makes a lot of acorns now. The squirrels don’t care why.']]] },
    { q: 'Go by the calendar', L: [
      ['If March comes in like a lion, it goes out like a lamb.', ['And if it comes in like a lamb?', 'Then hide the patio chairs. March always pays you back.']],
      ['For every fog in August, there will be a snow in winter.', ['Who counts them?', 'You put a bean in a jar for every foggy morning. Then you forget where you put the jar. I’ve found beans in April.']],
      ['Rain before seven, clear by eleven.', ['Why would that be?', 'Most rain only lasts a few hours before it moves along. So if it starts early, it’s done early. It gives you time for a second cup.']],
      ['Thunder in February, frost in May.', ['That’s a long wait', 'It is. Write it on the calendar anyway. Half of knowing the weather is writing things down.']],
      ['April showers bring May flowers.', ['Everybody knows that one', 'Everybody knows it, and they still grumble in April. I say thank you for every drop. So do these.']],
      ['Onion snow, that’s the last little snow in spring, right after the onions go in.', ['Does it hurt them?', 'Not one bit. An onion has manners. It waits. Don’t put your coat away until you’ve seen it.']]] },
    { q: 'Storms', L: [
      ['See the lightning, count until you hear the thunder. Every five seconds is a mile.', ['How close is too close?', 'Honey, if you can hear it at all, you’re close enough to get hit. Go inside, and wait half an hour after the last rumble. The flowers will keep.']],
      ['They used to say open the windows when a tornado comes. Don’t do that!', ['What should I do?', 'Lowest floor, middle of the house, away from the glass, and something over your head. Leave the windows alone. They never did help anybody.']],
      ['They say lightning never strikes twice in the same place.', ['Does it?', 'It does, and it has favorites. Tall things. So never stand under the one big tree, no matter how wet you get.']],
      ['The smell of rain is real, you know.', ['What is it?', 'The damp wakes up the ground, and the wind carries it out ahead of the storm. Close your eyes sometime. You can smell it before you can see it.']]] }] },
  { id: 'garden', q: 'Teach me about the garden', hi: 'Now you’re talkin’. Get on down here where you can smell the dirt. What do you want to know?', kids: [
    { q: 'When to plant', L: [
      ['Plant your corn when the oak leaves are as big as a squirrel’s ear.', ['How do I measure a squirrel?', 'You don’t, honey. You reckon, and you let the squirrel keep his dignity. The trees wait for warm ground, and so should you.']],
      ['Potatoes go in on Good Friday. Peas by Saint Patrick’s Day.', ['What if it’s still cold?', 'Peas don’t mind the cold, they like it. Potatoes only mind wet feet. If the dirt sticks to your shovel, go back in and have a cookie.']],
      ['Plant what grows up when the moon is getting bigger. Plant what grows down when the moon is getting smaller.', ['Does the moon really help?', 'Nobody has proved it. But it makes you go outside and look at the moon, and that has never hurt a garden.']],
      ['Corn should be knee-high by the Fourth of July.', ['It’s usually taller than me', 'It is now! The seed got better. My knees didn’t. These days if it’s only knee-high in July, somebody is in trouble.']],
      ['Tomatoes go out after Mother’s Day, and not one day before.', ['You’re sure?', 'I’ve watched a lot of folks plant in April to show off. Then I’ve watched them plant again in May, very quietly.']]] },
    { q: 'Good neighbors for plants', L: [
      ['Put marigolds by your tomatoes.', ['What do they do?', 'They keep some of the little pests in the soil away, and they look cheerful doing it. I know people who could learn from a marigold.']],
      ['Corn, beans and squash. They call them the three sisters.', ['Why sisters?', 'The corn holds the beans up. The beans feed the soil. The squash shades the ground and keeps the weeds down. Native people worked that out long before any of us.']],
      ['Never plant mint in the ground. Put it in a pot.', ['What happens?', 'You’ll have mint. Then your neighbor will have mint. Then the county will have mint. It’s delicious, and it has no manners.']],
      ['Plant a little extra for the birds and the bees.', ['How much?', 'One for the blackbird, one for the crow, one for the cutworm, and one to grow. That’s how many seeds go in the hole.']]] },
    { q: 'Keeping it alive', L: [
      ['Water early, water deep, and water the dirt, not the leaves.', ['Why early?', 'The sun won’t steal it, and the leaves are dry by dark. A good long drink twice a week beats a little sip every day. That goes for people, too.']],
      ['The best thing for a garden is the gardener’s shadow.', ['What does that mean?', 'It means go out there. Every day, even for a minute. You see the trouble while it’s still small. It works on children as well.']],
      ['Coffee grounds and eggshells go in the pile, not in the trash.', ['Do they help right away?', 'Nothing in a garden helps right away. Let them rot down with the leaves, and next year you have black dirt you could nearly eat.']],
      ['One year’s seeding makes seven years’ weeding.', ['So pull them early?', 'Pull them before they bloom, and after a rain when the roots let go. It’s the best thinking I do all week.']],
      ['Pinch the old blooms off and you’ll get new ones.', ['It looks mean', 'It does! But a flower that’s done takes strength from the ones that aren’t. There. Feel better already, don’t you, honey? I was talking to the flower.']]] }] },
  { id: 'true', q: 'Old wives’ tale, or true?', hi: 'Ha! I love this game. I say one, you tell me if it’s true. And don’t mind the old wives. They were right more than they got credit for.', quiz: [
    ['You can catch a cold from going out with wet hair.', 0, 'A cold comes from a germ, not from a hairdo. You’ll be chilly, though. Wear the hat anyway, for me.'],
    ['Honey helps a cough.', 1, 'A spoon before bed really does help. But never for a baby under one year old. Honey can make them very sick.'],
    ['Put butter on a burn.', 0, 'No! Butter is for toast. Cool running water, and plenty of it, for twenty minutes.'],
    ['If you touch a baby bird, its mother won’t take it back.', 0, 'Most birds can hardly smell you. If a tiny one fell, you can tuck it back in the nest. If it has feathers and hops, leave it be. It’s learning.'],
    ['Cracking your knuckles gives you arthritis.', 0, 'One doctor cracked only his left hand for sixty years to find out. Both hands came out the same. It’s still rude in church.'],
    ['Chicken soup is good for a cold.', 1, 'It won’t cure it, but it’s warm, it’s salty, it gets you drinking, and somebody made it for you. That last part does the most.'],
    ['You’ll get warts from a toad.', 0, 'You won’t. He’s a good toad, and he eats the bugs off my beans. Wash your hands after, though. He has been places.'],
    ['Feed a cold and starve a fever.', 0, 'Half right. Eat if you can with either one, and drink a lot with both. Nobody ever got well on an empty cup.'],
    ['You have to wait an hour to swim after you eat.', 0, 'I made a lot of children sit by a lot of water for nothing. You may feel slow, that’s all. I still say let the sandwich settle.'],
    ['Goldenrod makes you sneeze.', 0, 'Poor goldenrod. It blooms the same time as ragweed, and ragweed does the dirty work and lets her take the blame. I’ve known families like that.'],
    ['Carrots are good for your eyes.', 1, 'They are. There’s something in them your eyes need. They won’t let you see in the dark, though. I’ve walked into a door with a belly full of carrots.'],
    ['Moss only grows on the north side of a tree.', 0, 'It grows where it’s damp and shady. Around here that’s often the north, and sometimes it’s all the way around. Take a map.'],
    ['You can tell the age of a tree by its rings.', 1, 'One ring a year. Fat ones for the wet years and thin ones for the dry ones. A tree writes everything down. It never brags about it.']] },
  { id: 'life', q: 'Tell me some old sayings', hi: 'I’ve got a saying for everything, and two for Mondays. Which kind do you need today?', kids: [
    { q: 'About work', L: [
      ['A stitch in time saves nine.', ['I don’t sew', 'It isn’t about sewing, darlin’. Fix the little thing today, or you’ll be fixing the big thing in January. You of all people know that.']],
      ['Measure twice, cut once.', ['And if I already cut?', 'Then it’s a shorter shelf. We don’t cry over it. We find something short to put on it.']],
      ['Many hands make light work.', ['And too many cooks spoil the broth', 'Oh, you’re quick! They’re both true. Dishes need hands. Soup needs one boss.']],
      ['If a job is worth doing, it’s worth doing well.', ['Even the small ones?', 'The small ones most of all. Nobody claps for a swept porch. Everybody remembers who swept it.']],
      ['The early bird gets the worm.', ['The second mouse gets the cheese', 'Ha! I’m keeping that one. You see? You’re getting good at this.']]] },
    { q: 'About people', L: [
      ['You catch more flies with honey than with vinegar.', ['Who wants flies?', 'Nobody! That’s what I always said. But try being sweet first. You can always get louder. It’s hard to get quieter.']],
      ['If you can’t say something nice, don’t say anything at all.', ['That makes for quiet suppers', 'Some of the best ones. You can hear the corn.']],
      ['Pretty is as pretty does.', ['What does that mean?', 'It means I’ve seen plain people get very beautiful, one kindness at a time. I’ve seen it go the other way, too.']],
      ['Don’t count your chickens before they hatch.', ['You have a coop right here', 'I do, and I’ve counted wrong many times. Now I count eggs, and I only count them at night.']],
      ['A friend in need is a friend indeed.', ['That’s about half my job', 'That’s all of your job. You come when it’s the worst day somebody ever had. I hope somebody bakes you something.']]] },
    { q: 'About hard days', L: [
      ['This too shall pass.', ['How long does it take?', 'Longer than you want, and shorter than it feels. In the meantime, eat something and go to bed. Things look different after eggs.']],
      ['It’s always darkest before the dawn.', ['Is that one true?', 'Not by the clock, no. But I’ve never seen a night that didn’t quit. Not one, and I’ve been counting.']],
      ['Don’t borrow trouble.', ['Easy to say', 'It is! And hard to do. Most of what I lost sleep over never came. I’d like those hours back. I’d have planted something.']],
      ['When life gives you lemons, make lemonade.', ['What if I don’t like lemonade?', 'Then make a pie, and bring it to somebody who is having a worse day. That’s the real recipe.']]] }] },
  { id: 'home', q: 'Any tricks for around the house?', hi: 'Lord, more than you have drawers for. Most of it’s vinegar. What do you need?', kids: [
    { q: 'In the kitchen', L: [
      ['Cold butter, cold water, warm heart. That’s pie crust.', ['What ruins it?', 'Fussing. You touch it as little as you can and you leave it alone. I’ve raised whole pies that way.']],
      ['A cast iron pan is never done, it’s only getting better.', ['How do you clean it?', 'Wash it quick, dry it right away on the stove, and rub in a little oil while it’s warm. Treat it right and it will outlive both of us.']],
      ['A watched pot never boils.', ['So I can walk away?', 'You can not! I’ve known a pot that waited for somebody to leave the room, and then it met the curtains. Stay with your pot, honey.']],
      ['To tell if an egg is fresh, put it in a glass of water.', ['What am I looking for?', 'A fresh one lies down flat. An older one stands up. If it floats, take it outside, and don’t run.']],
      ['Too much salt in the soup? Put in a potato, they say.', ['Does it work?', 'Not much. It mostly gives you a salty potato. Add more water and more soup. Then you have to invite somebody, and that fixes the evening, too.']]] },
    { q: 'Cleaning up', L: [
      ['Vinegar and newspaper for the windows.', ['No streaks?', 'Not one. Half vinegar, half water. And never, ever mix vinegar with bleach. That makes a gas that can kill you. Y’all remember that one.']],
      ['Hang your sheets outside.', ['Is it worth it?', 'The first night on a sheet that dried in the sun is the best sleep there is. No soap ever smelled like that, and a lot of them have lied about it.']],
      ['Baking soda in an open box keeps the icebox sweet.', ['And for a grease fire?', 'Lid first, and turn the burner off. Soda will do on a little one. Never water. You tell people that all day long, I expect.']],
      ['A place for everything, and everything in its place.', ['Where are your glasses?', 'On my head. That’s their place.']]] }] },
  { id: 'how', q: 'How do things work?', hi: 'Oh, I like you. Most folks quit askin’ that about the third grade. What are you curious about?', kids: [
    { q: 'Out in nature', L: [
      ['Lightning bugs are talkin’ to each other. Every kind has its own blink.', ['What are they saying?', 'He says, I’m over here. She says, prove it. It hasn’t changed a bit with people, either.']],
      ['The yellow in a fall leaf was there all summer long.', ['Where was it?', 'Hid under the green. The days get short, the tree quits makin’ green, and there’s the gold, sittin’ there the whole time. I know some quiet people just like that.']],
      ['When a bee finds good flowers, she goes home and dances the directions.', ['She dances?', 'She wiggles in a line. Which way she points is which way to go, and how long she wiggles is how far. I’ve had worse directions from grown men with a map.']],
      ['Geese take turns up at the front of the V.', ['Why take turns?', 'The one in front breaks the wind for everybody, and it wears her out. When she’s tired, she drops back and another one goes up. No meetin’, no committee, and not one of them asks for a plaque.']],
      ['Some owls have one ear higher than the other.', ['What is that good for?', 'The sound gets to one ear a hair sooner, so he knows right where that mouse is, in the pitch dark, under the snow. My mother hen ears work about the same.']],
      ['You can hear corn grow on a hot, still night. That’s what they say.', ['Can you?', 'It does crackle a little. Corn can put on a couple of inches in a day when it’s hot and wet. I wouldn’t buy a ticket, but I’ve sat through worse.']]] },
    { q: 'Around the farm', L: [
      ['A well pump doesn’t pull the water up. The air pushes it up.', ['The air does?', 'The pump takes the air out of the pipe, and all the air outside leans on the water and shoves it up in there. That’s only good for about twenty five feet. Any deeper, and you put the pump down the hole.']],
      ['Do you know why barns are red?', ['To look nice?', 'They’re red because it was cheap! Rust and linseed oil. It kept the wood from rottin’, and it came out red. The pretty was free.']],
      ['Wet hay can set a barn on fire all by itself. No match, no lightning.', ['How can it do that?', 'It heats up in the middle, same as a compost pile, and it can take weeks. So if the hay smells like hot caramel, you don’t go diggin’ in it. You call the fire department first. But I expect you knew that one.']],
      ['A cannin’ jar goes pop when it seals.', ['What goes pop?', 'The lid. The jar cools down, what’s inside shrinks up, and the air outside pushes that lid down tight. If one doesn’t pop, put it in the icebox and eat it first. That’s not a failure, honey, that’s a snack.']],
      ['A rooster doesn’t crow because the sun came up.', ['Then why does he?', 'He’s got a clock in him, and he starts in before there’s any sun at all. Then the sun comes up, and he takes the credit. I’ve worked with him.']]] }] },
  { id: 'luck', q: 'Do you believe in luck?', hi: 'I don’t believe in it, but I’m polite to it. Just in case.', kids: [
    { q: 'Good luck', L: [
      ['Hang a horseshoe with the ends up, so the luck doesn’t run out.', ['Some people hang it down', 'They do! They say it pours the luck on whoever walks under. I say hang two.']],
      ['Find a penny, pick it up, and all day long you’ll have good luck.', ['It’s only a penny', 'It’s a penny and a reason to look down at the flowers. That’s a bargain.']],
      ['A ladybug on your sleeve is good luck. Don’t shake her off.', ['Do you get many?', 'I get plenty, because I don’t spray. They eat the bugs that eat my roses. So that luck is real, you see.']],
      ['A cricket on the hearth brings luck to the house.', ['And no sleep', 'That’s the price. I had one behind a stove that sang for three weeks. I missed him when he quit.']]] },
    { q: 'Signs and omens', L: [
      ['If your nose itches, company is coming.', ['Mine itches now', 'Then sweep the porch! If it’s your right palm, money is coming. If it’s your left, money is going. Mine is always the left.']],
      ['Drop a fork and a man is coming to visit. Drop a spoon and it will be a lady.', ['What about a knife?', 'They argue about the knife. I just set an extra plate. That way I’m never wrong.']],
      ['Spill the salt, toss a pinch over your left shoulder.', ['What’s behind the left one?', 'Trouble, they used to say. Mostly it was my sofa.']],
      ['When a cardinal comes to your window, somebody you love is thinking of you.', ['I like that one', 'I do, too. I don’t ask if it’s true. I just say good morning, and I think of them right back.']]] }] }
];
export const COUNT = TREES.reduce((s, t) => s + (t.quiz ? t.quiz.length : t.kids.reduce((n, k) => n + k.L.length, 0)), 0);
export const HELLO = {
  any: ['Well, hey there, honey. Y’all come on over. Mind the blooms, they bruise.', 'There you are! I was just telling these flowers somebody nice was coming.', 'Come on over here. I can talk and pull weeds at the same time, and I’m fixin’ to do both.', 'You caught me thinking about cookies, honey. I’m from Kentucky. We can do that and garden, too.', 'I’d offer you an RC Cola, but I quit those cold turkey. How about a cookie?'],
  fire: ['A firefighter in my flower bed! Nothing is on fire, is it? Good. Then you can stay.'], police: ['Well, officer, I did it. I talked to the petunias. Come and sit a minute.'], ems: ['You look like you’ve had a long shift. Stand here by the flowers a minute. That’s an order.'],
  again: ['Back for more? Good. I wasn’t near done.', 'I thought of three more while you were gone.', 'You have good manners, coming back to an old lady.'],
  rain: ['Oh, don’t fuss, it’s only water. The flowers have been asking for it all week.'], snow: ['Snow is the poor man’s fertilizer, they used to say. I’m just tucking everybody in.'], after: ['Smell that! Nothing smells as good as dirt after a rain.']
};
/** What she makes of the sky right now. */
export const TODAY = {
  clear: ['Blue sky, small clouds, and the swallows are up high. No rain today. I reckon you could hang a wash out.', 'The smoke is going straight up and the cat is asleep. It will hold. Take your jacket anyway.'],
  rain: ['Well, it’s raining. I hardly needed a cow for that one. Watch those roads, honey, they’re slick.', 'Big drops with bubbles in the puddles, they say that means it will go on a while. Drive slow for me.'],
  after: ['It just quit, and the birds are singing again. When the birds start up, it’s done. Look for a rainbow, away from the sun.'],
  snow: ['Big soft flakes don’t last. Little ones mean business, they say. Little snow, big snow. Go slow out there.', 'The air is quiet and the sky is the color of a nickel. There’s a mess more in it. Keep a blanket in your truck.']
};
export const PRAISE = ['You’re a good listener. That’s rarer than a four-leaf clover.', 'Now pass that one on. That’s how they stay alive.', 'Write that down, or better, tell it to somebody young.'];
export const ALL = 'Well, I’ll be. That’s every last thing I know, and you sat through all of it. I’m so proud of you, I could burst. Now you’re the one who has to remember it.';
export const COURT = {
  ask: ['Me? I thought y’all would never ask! I have a shot that would make you cry, and I still dunk on Sundays. There are two balls out by the barn, so nobody has to wait.'],
  made: ['Ha! Old, not rusty.', 'They don’t teach that one at garden club.', 'That one was for the garden club.', 'You saw that. I want you to tell people.', 'Like droppin’ a biscuit in gravy.', 'I’ve been saving that one up.'],
  yours: ['Oh, that was pretty, honey!', 'Look at you go! Keep that elbow in.', 'Well, somebody taught you right.', 'I’m clapping on the inside. My hands are full.'],
  rest: ['Whew. I’m not tired, I’m just letting you catch up. What’s on your mind?'], done: ['Good game! The flowers will wonder where I got to. Come and find me there.']
};

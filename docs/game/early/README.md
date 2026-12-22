# The early game

Two people walk into an empty valley. By the time this part of the game is over,
six of their people have walked out of it to start a second town.

It goes slowly, one thing at a time. First there is a winter to get through.
Then the ground at home is full, and the good grass is across the river, so you
find a way over. Across the river there are sheep, and sheep bring foxes. Then a
deep snow falls, and no sack or cart can get from one side to the other. Then,
in a hard winter, wolves come, and for the first time one or two people are not
enough. After that there is a marsh to cross, a rock face to climb for iron, and
one morning somebody stands at the end of the road and wants to go.

You always see a thing long before it matters. The river, the sheep and the red
streak in the rock are all there on the first morning. Geese and howling come a
season ahead. Nothing arrives because a date came round. It arrives because you
built something worth coming for.

The ground round your first fire is safe, and you can see where it ends. The
grass is short and full of flowers as far as the smoke drifts, and long and dark
beyond it. Nothing with teeth comes onto the short grass. You could stay there
for ever, and you would be a small place. Everything past it has to be looked
after, with a fence, a dog, a barn, or stakes and a gate.

The valley goes on a little while you are away. If you have built what a place
needs, you come back to a bit more than you left. If you have not, you can lose
sheep, and sometimes a person. The game tells you before you go what could
happen, and it never takes somebody you were not warned about.

For ten minutes a day, the second town stands on its own after about three
weeks. For an hour a day, it takes four or five days. Something is growing every
day.

There are three questions for you [at the end](#questions).

![A cottage, a field and a family on short pale grass, with long dark grass all round and a fox looking in](1-safe-ground.png)

---

Everything below is detail.

**Measured** means a script counted it. **Playable** means the number is already
in `src/seasons.ts` on `claude/genesis-valley`. **Guess** means a simulation ran
with it and no person has played it. The scripted players show whether the
choices add up. They cannot show whether it is fun.

The pictures were made with the project's own renderer and drawings, laid out by
hand. The wolf, the stakes, the cliff, the rope, the drifts and the edge of the
safe ground were drawn for this document and are not in the project.

## What this assumes

The time and the towns belong to the design of the whole game. If it settles
them another way, only the first table changes, because every rule here counts
in seasons.

| Assumed about time | From |
| --- | --- |
| The season is the unit, with one big choice in each | playable |
| A season you are there for takes about five minutes. You can end it sooner. | guess; the playable version uses a minute and a half |
| So ten minutes is two seasons and an hour is twelve | guess |
| The first eight hours away pass one season, each full day after that one more, and never more than four | guess |
| A page that is hidden, or left alone for one season, counts as away | guess |
| Seasons lived while away are written in the log like any others, so the same log always gives the same valley | follows from the project's rules |
| So ten minutes a day is three seasons a day, and an hour is thirteen | follows |
| While you are away nothing new is begun. People finish what you began, do what they have learned, and find food. | guess |

**One season a night, and not two.** The first try passed two played seasons and
two away. A year is four seasons, so somebody who came every day was there every
spring and summer and never once saw an autumn or a winter (**measured**).

**No season is missed two years running.** One a night is not enough by itself.
Two visits of five minutes a day, or one of fifteen, would miss the same seasons
every year. So if the season about to pass is one you also missed last year, the
valley stops and waits for you. With that rule, seven different habits were
tried, and in every one of 300 worlds the player was there for at least half of
every season of the year (**measured**).

**If the whole game picks another clock.** A draft of it has a season take 24
minutes with the page open, or 8 when hurried, and one real day with it closed.
The rules here would still hold. The pace would not: at ten minutes a day the
second town would stand after about 26 days when hurried and 42 when not, which
is worked out and not simulated. To keep three weeks on that clock, the
challenges would each have to ask for less.

| Assumed about people and towns | From |
| --- | --- |
| You can be any grown person, and change whenever you like | settled |
| Whoever you are does half a person's extra work, in the town you are in | guess |
| Anybody can die, whoever you are being | settled |
| If the person you are being dies, you go on as their grown child, or else the nearest grown person | guess |
| Each town has its own choice each season, and a town you do not choose for looks after itself | settled; how it does so is a guess |
| Every town follows the same rules on its own ground | guess |

## The pace

Seasons are counted from the start. Each cell gives the middle world, with the
quickest tenth and the slowest tenth in brackets. All **measured** over 1,000
worlds, for a careful player who builds things to last. Somebody who plays for
an hour gets there in fewer seasons, because less of it happens without them.

| Stretch | What is new | Ten minutes a day: season | Day | An hour a day: season | Day |
| --- | --- | --- | --- | --- | --- |
| The safe ground | First winter, first child, first stranger, second house, first child grown | 0–12 | 1–5 | 0–12 | 1 |
| The river | First crossing, then a field over there | 16 (14–19) | 6 (5–7) | 15 | 2 |
| The flock | Sheep, foxes, a fence | 25 (22–48) | 9 (8–17) | 20 | 2 |
| The hard winters | Far houses, deep snow, the first full pack | 35 (31–51) | 12 (11–18) | 31 | 3 |
| The marsh | The way through, peat | 42 (33–60) | 15 (12–21) | 33 | 3 |
| The climb | Iron, then a smithy | 45 (41–65) | 16 (14–22) | 37 | 3 |
| Leaving | Six people go | 52 (45–69) | 18 (16–24) | 44 | 4 |
| The second town stands | Two years on its own feet | 59 (52–76) | 20 (18–26) | 51 | 4 |

Poor ground is slower. On thin soil with middling woods the slowest tenth do not
leave until day 34 (**measured**).

**What gets quieter.** Each thing is asked of you once or twice and then never
again.

| After | People do this unasked |
| --- | --- |
| The first winter | Sow, cut, mend, gather, and have children when there is room and food |
| The river | Mend the bridge, carry across it |
| Foxes | Mend the fence; or sit up at night, if you built none |
| Snow | Split the stores; or carry everything home each autumn |
| Wolves | Mend the stakes. They do not stand together without you. |
| The marsh | Cut the year's peat |
| The climb | Go up the path for iron each summer |
| Leaving | Everything above, in the new place, faster |

**What there is to look forward to.** At any moment there should be one thing
nearly ready, one thing growing and one thing in sight.

- *Nearly ready:* a house half framed, a bridge without rails, corn in summer.
- *Growing:* a child, who helps after five seasons and is grown after eight.
  That is two days, or three, at ten minutes a day. Lambs. A person's skill.
- *In sight:* the sheep across the water, the pale rock past the marsh.

Nothing makes you wait. No job has a timer, and there is no limit on how much
you can play in a day. **Measured**, at ten minutes a day: the longest stretch
with nothing being built or born is one day in the middle world, and two in the
worst tenth. The longest without something never seen before is 2.7 days, and
five in the worst tenth. The second of those is too long. The emptiest parts are
the wait for the new town to stand, and the time between the first far field and
the first sheep. They are the first thing to fix when people play it.

## The challenges

| | Challenge | What stands in the way | It grows out of |
| --- | --- | --- | --- |
| 1 | [The first winter](1-first-winter.md) | Hunger and cold | Arriving |
| 2 | [The river](2-river.md) | Water, and thick wood if you stay | The home ground is full |
| 3 | [Foxes, and the flock](3-foxes.md) | A simple predator | Sheep on the far bank |
| 4 | [The far bank in snow](4-snow.md) | Snow that stops every load | Houses on the far bank |
| 5 | [Wolves in a hard winter](5-wolves.md) | A pack, stronger near thick wood | A bigger flock |
| 6 | [The marsh](6-marsh.md) | Marsh | Six people who can work as one |
| 7 | [The climb for iron](7-climb.md) | A cliff and loose rock | A way over the marsh |
| 8 | [Leaving](8-second-town.md) | No safe ground | Iron, and too many people for the fields |

The weather decides whether 4 or 5 comes first. Somebody who builds the barn
early may never be caught by the snow at all.

**What changed from the first sketch of this order,** which was winter, a
bridge, foxes at the stores, wolves, and a climb for iron:

- **Foxes come for sheep, not stores.** The stores stand on the safe ground, and
  the safe ground has to mean something. Sheep also give the river something to
  be crossed for and the wolves something to come for.
- **Snow is new.** It is the only one that teaches a place to live cut off,
  which is what a second town has to do.
- **The marsh is new.** The climb needed something before it that asks for six
  people working as one.
- **Wolves come before the marsh.** A pack needs about as many people as the
  marsh, but wolves come to you and the marsh waits. The one that waits is
  kinder second.
- **Leaving is a challenge and not a reward.** It is the first place with no
  safe ground at all.

Bigger things can come after this. Nothing here gets in their way.

## The safe start

**Where it is.** The safe ground is your own side of the river, as far as the
smoke of the first fire drifts: about fourteen tiles (**guess**). Smoke does not
cross water. Twelve is too few: in 40 of 200 valleys the farthest of the four
fields lies beyond it (**measured**). There is no room for sheep, because the
houses and fields fill it. The marsh and the rock are not part of it.

**How you can tell by looking.** Short pale grass with flowers inside. Long dark
grass and bushes outside. In snow, tracks run up to the edge and turn away. At
dusk the fox walks along it and never over it.

**What it means.** No animal ever comes onto it, at any time in the game. Hunger
and cold still do.

**While the game is closed** there is one more promise, for as long as you own
nothing outside. If the next season would kill somebody, the valley stops the
evening before and waits. You come back to the same trouble with time to answer
it, so closing the page is never a way out. The promise ends when you gather
sheep, or break a field or build a house across the river.

**Where it ends.** It never shrinks and never runs out. You leave it by building
past it. A player who never does has nothing to fear but hunger, and stops at
ten or eleven people (**measured**).

**A second town has none.**

**One difference to settle.** A draft of the whole game has a fox take food from
the store at home. Here nothing with teeth ever comes onto the safe ground. My
pick is to keep the promise whole, because it is what makes the edge worth
seeing. The fox can take from stores in a second town.

### What protected means

A place is protected when it can hold with only the people who turn out unasked.
That is one grown person in three, or one in two with a dog. Everything is
counted in people, and two people can face one wolf.

| You see | It counts for | It works while you are away |
| --- | --- | --- |
| A fence all the way round | 2 people, and every fox | Yes |
| A dog by the door | 1 person, three foxes in four, and more people turn out | Yes |
| Stakes and a shut gate | 8 people, and every fox | Yes |
| A peat fire burning all night | 2 people | Yes |
| People standing together | 1 each, or 2 with an iron tool | No |

**How you can tell by looking.** A place that would hold has its gate shut and
smoke going straight up. A place that would not has a gap in the fence, or an
open gate, or tracks in the snow inside it.

**It depends on where you built.** Deep woods, a big flock and high ground bring
more wolves. Water on one side brings fewer. That last has to be read off the
map; the simulation rolled for it. **Measured**, for a second town after five
years: 10 people with walls, and fewer than 7 without.

### What you are told when you leave

When you go to close the game, it says one plain line for each town, worked out
from what is really coming: *The stores will last the winter. If wolves come,
you are four people short. The fence has a gap.* It says nothing when nothing
can go wrong.

| While the game is closed | What can be lost |
| --- | --- |
| Before you own anything outside the safe ground | Nobody. The valley waits instead. |
| Something outside, protected | Next to nothing |
| Something outside, not protected | Sheep and sacks. Wolves can kill, but only within two seasons of your leaving. |
| Something outside, and the store too small | Somebody can die of hunger, one a season at most once you are more than eight |
| Away for a month | One year goes by, never more |

"No death without a warning" has to be written as a rule and tested. The line is
not only a notice on leaving. A phone can close a page with no warning, so the
same line has to be showing on the page all the time.

**Measured**, at ten minutes a day, in 3,000 worlds for each careful style:
somebody was killed in 4.6% of them for the player who builds to last, and in
22% to 31% for the other three. About half of those deaths came while the game
was closed. In every one of those the line would have been showing. None came
before the player owned something outside.

## What exists, what changes, what is new

Checked in the source of `claude/genesis-valley` (*valley*), `sketch/frontier`
(*frontier*) and main at `b5987c5`.

### Used as it is

- **The season rules.** `liveSeason`, `strangerAt`, `handsOf`, `roll` and the
  numbers in valley's `src/seasons.ts`. The simulation is an extension of them.
  With the new rules unused it gave the same valley in 25,399 seasons out of
  25,399 (**measured**).
- **Chance tied to a place and a season.** `roll(seed, place, n)` already lets a
  new danger be added without moving any old one.
- **The land.** `generateMap` puts the river about 7 tiles from home and rock
  inside the drawn area in 199 of 200 valleys. Wet ground is there in all 200
  (**measured**).
- **Drawings.** `buildStructure`, `buildFence`, `buildFox`, `buildDog`,
  `buildGrazingSheep`, `buildCampfire`, `buildLumber`, `buildReeds`,
  `buildCart`, `buildSignpost` in `src/art.ts`; `drawBridge`, `drawFord`,
  `bakeRiver`, `skyAt` in `src/scene.ts`; the children, sacks, cairns and bushes
  on valley.
- **A way to put them on the screen.** `SceneExtra`, the last argument of
  valley's `renderGenesis`, draws anything at any place in the right order.

### Has to change

| What | Why |
| --- | --- |
| `YEARS`, `SEASONS`, `landOf`, `decodeLog` in `src/seasons.ts` | Everything stops at three years. The log also reads a season as two digits at most, so it ends at season 99. The slowest tenth on thin soil need more than that. |
| The log's letters | One letter a choice, six used. Sixteen more choices need letters, plus which town and who chose. It needs a version number before anybody keeps a valley. |
| `liveSeason` | It stops at twelve seasons and has one place. Fields and houses need to say which side of the river they are on. |
| `homesteadOf` in `src/homestead.ts` | Three house plots, four fields, one bank, and it takes every sheep off the map. It needs the far bank with its sheep, a crossing, the marsh edge and the foot of the rock. |
| The walking area in `homesteadOf` | 181 of 200 valleys have 80 or more tiles of far bank inside it. The other 19 need a wider area. |
| The woods roll in `landOf` | It is not read from the map. Valleys that roll sparse and full woods have the same number of trees near home, about 230 (**measured**). You cannot judge by looking at something that is not drawn, so it has to come from the trees, or the trees from it. |
| Water that guards a side | The simulation rolls for it. It has to be read off the map. |
| `NAME_POOL` | Sixteen names for everybody who ever lives there. `founderNames` can give 60 different ones (**measured**). |
| `wayThrough` and `wentWrong` | They look for five people after three years. There is no such ending now. They should answer what would have saved a person. |
| The page, `src/TheValley.tsx` | One place to be, one town, no way to be somebody else |

### Has to be made

- **Rules:** the river, flock, snow, wolves, marsh, climb, leaving, and time
  away.
- **Drawings:** a wolf, stakes and a gate, tracks, lambs, deep snow, the edge of
  the safe ground, a cliff with a rope, a ditch, a peat stack. Each goes on the
  `/catalog` page in the same change.
- **Brought over from frontier:** `bakeBog`, `bakeScree`, `buildFaggots`,
  `buildScreeBlock`, `buildSpoil`. They are not on main.

On an ordinary day `stepFox` in `src/scene.ts` only runs between ten and half
past eleven at night, and a valley season ends at about half past eight. That
fox never shows there, so the game places its own.

## The order to build it

Each step ends in a real game that is larger than the last.

| Step | What you can play afterwards | Needs |
| --- | --- | --- |
| A | A valley that goes on past three years: longer log, version number, being anybody, old age, the safe edge, time away | – |
| B | The river | A |
| C | The flock and foxes | B |
| D | Snow and the barn | B |
| E | Wolves and stakes | C |
| F | The marsh | B |
| G | The climb and iron | F |
| H | Leaving, and two towns at once | E and G |

**Side by side:** C, D and F touch different rules and different ground, so they
can be built at the same time. E can start as soon as C has a flock. All of the
drawing can start today, because the pictures here show what is wanted. The
ground for a second town, and the line that says what a spot is like, need only
the map and can start with B.

**One after another:** A before everything, because it changes the save. H last.

**Stop after any step** and it is still a whole game. After C it is a gentle
one.

Every step keeps the project's promises: the homepage and past days the same to
the byte, a world made only from its seed and its log, no clock and no loose
randomness in the rules, history only ever added to, a smaller pace the start of
a larger one, and nothing touching the page when a file is loaded.

## How agents test it

### Scripted players, thousands of worlds

Each step gets a script like `npm run check:valley`, with 3,000 worlds, two
paces and at least four careful styles, one careless and one that never protects
anything. A step fails if any of these is true.

| It fails if | Now (**measured**) |
| --- | --- |
| A careful player dies out in more than 1 world in 1,000 | 0 in 12,000 plays at ten minutes a day, 0 in 4,000 at an hour |
| Anybody is killed while the game is closed, before the player owns something outside | 0 |
| Anybody is killed while the game is closed with no warning shown | 0 |
| A careful town loses more than half its people within a year | 0 in 16,000 plays |
| One answer is best in more than 75% of worlds | **Fails.** 83% for the rock path. The others are 74% or less. |
| Fewer than two answers are good in at least half of worlds | 72% at least, for the river |
| Doing nothing about wolves is good in more than 40% of worlds | 35% |
| One style is ahead on people, on deaths and on speed all at once | Close. Building to last is ahead on the first two, and level with two others on speed. |
| Protecting nothing gets to a second town less than a year later than care does | A year and a quarter later |
| A walled town left alone in a hard winter loses somebody in more than 2% of worlds | 1% |
| The same town without walls loses somebody in fewer than 50% | 77% |
| A second town on near ground that is never steered is lost in more than 6% of worlds | 5.1% |
| The second town stands before day 14 or after day 30, middle world, ten minutes a day | Day 20 |
| Nothing is under way for more than two days, middle world | 1.0 days |
| Nothing new for more than three days, middle world | 2.7 days |
| Under any of seven habits of play, some season is seen in fewer than half of years | 55% at worst |
| Play with the new rules unused differs from the playable version | 0 of 25,399 seasons |
| Lowering one number by a third, or raising it by half, makes a careful player die out | 0 in 22 runs of 150 worlds |

### Agents who play in a browser

Scripts cannot see. For each step, five agents who have not read the design play
the real page, on a phone-sized and a laptop-sized window. Each plays ten
minutes a day for ten pretend days, with the time away made up by the test. They
write down what they thought was happening. The step fails if:

- fewer than four of five saw the warning before the thing it warned of;
- fewer than four of five can point to the edge of the safe ground;
- fewer than three different answers are chosen among them, where there are
  three;
- any of them cannot say, after a loss, what caused it;
- any of them asks why sheep cannot be kept at home, and cannot find the answer
  by looking;
- any of them is ever stuck for a full minute with nothing to do;
- a page closed and opened again shows a different valley from the one its log
  describes.

## What the simulation showed

The rules of `src/seasons.ts` were extended in a scratch folder and every
challenge was played in order. Four careful styles ran over 3,000 worlds each at
ten minutes a day and 1,000 each at an hour. All **measured**.

| Style, ten minutes a day | Died out | Somebody killed | People after 20 years | Second town in 27 years |
| --- | --- | --- | --- | --- |
| Builds to last: bridge, fence, barn, stakes, drain, path | 0% | 4.6% | 21.2 | 97.7% |
| Travels light: stones then a bridge, dog, home for winter, stand, ropes | 0% | 26.2% | 19.1 | 95.5% |
| Fells the woods: bridge, dog, cut back, ropes | 0% | 31.2% | 19.9 | 97.2% |
| Keeps no sheep, crosses on ice | 0% | 22.0% | 16.9 | 92.8% |
| Protects nothing | 0.5% | 34.4% | 17.8 | 91.3% |
| Chooses at random three times in ten | 12.0% | 38.4% | 14.9 | 85.3% |

The last two ran over 1,000 worlds each. *Somebody killed* counts worlds where
anybody at home died of hunger or wolves. Old age is not counted.

**Does each one change how people play?** A careful builder makes about 44
choices before the second town stands. The river takes 1.7 of them, foxes 2.1,
snow 1.0, wolves 2.1, the marsh 2.2 and the climb 3.0. That is 12. Another 9 go
on houses and gathering, 10 on fields, 7 or 8 on children, and 5 on nothing but
getting by. So the challenges are about a quarter of play, and most of the rest
is the first winter's game carried on. If that feels samey, fewer and larger
fields is the first thing to try.

**Is there more than one good answer?** Yes. Two or more answers came within one
person of the best in 72% of worlds for the river, 80% for the climb, and 84% or
more for the others.

**Does bad luck end a careful player?** Not in the 16,000 plays above.

**Does the pace hold up?** Yes at ten minutes a day. At an hour a day it is four
or five days, which some will find quick.

**Which guesses matter?** Eleven of the numbers were lowered by a third and
raised by half, one at a time, over 150 worlds. The second town moved by less
than two days for a careful player, and nobody careful died out.

**Does a town look after itself?** Mostly. One that is never steered is lost in
5% of worlds on near ground and 12.5% on high ground.

### What failed on the way, and what changed

| What went wrong | What changed |
| --- | --- |
| Somebody who played daily never saw a winter | One season away each night, not two |
| The style that protected nothing reached a second town first | Three wolves inside kill, and fear stops a town growing for a year |
| One famine killed nine of twenty people | Sheep are eaten first; no families after a lean year; one death a season at most |
| The first pack killed people before any answer could be built | The first visit is never more than two |
| A big town held off wolves by itself, so walls were pointless | Standing together needs you there |
| Unwalled new towns grew faster than walled ones | No families on open ground, and walls come half made |
| Your half a person's work was counted in both towns at once | It counts where you are |
| Towns nobody steered built walls before a roof, and 12% were lost | Food first, then a roof, then walls |
| Somebody who came twice a day for five minutes never saw a summer or a winter | No season is missed two years running |
| Snow made almost no difference | The first deep snow takes sheep and locks food away |

### What is still weak

- **Building to last is nearly always the best plan.** Each lasting thing now
  costs work every spring, and it is still ahead. One careful habit answers most
  of the game.
- **It may be too safe.** Nobody careful ever loses the town, though the three
  looser styles lose somebody in a quarter of worlds. Whether that is tense
  enough can only be found by playing.
- **The climb fails its own test,** as above. Snow is thin too: its two answers
  are 0.6 of a person apart.
- **Big towns go hungry.** At an hour a day, three of the four careful styles
  have somebody die of hunger in 32% to 66% of worlds. Nearly all of it comes
  after year fifteen, once the second town has gone, when more than twenty
  people live on ground for fewer. It may be a good reason to send people out
  again. It may only be sad.
- **The choices about leaving are lopsided.** Near ground, with people who know
  the work, is best in 65% of worlds.
- **Five minutes a season has never been timed.** Every real-time number above
  rests on it.
- **The scripted players know the rules.** People will have to find them out.

## Questions

1. **Is three weeks about right for getting to a second town, for somebody who
   plays ten minutes a day?** Somebody who plays an hour a day gets there in
   four or five days. *My pick: yes, and no limit on how much you can play in a
   day.* If you want it slower, each step can need a bigger town.
2. **When the game is closed, can somebody really be killed?** It could only
   happen once you have built past the safe ground. The game would have warned
   you before you left. *My pick: yes.* If not, you would only lose sheep and
   food, and walls would matter a lot less.
3. **Is it all right that you can stay on the safe ground for ever?** No animal
   would ever trouble you, and you would stay a small village of about eleven.
   *My pick: yes.* The other way is that danger comes in the end wherever you
   are, which pushes everybody outward and takes away the one place that is
   always safe.

# What it changes

These files go on top of the joined design in `docs/game/`: the foundation, the core, the places and a brief for each of its parts. Line numbers
are those of commit 06a3a9f. Nothing there was edited here.

**Three of these have to be settled before the floor is built,** because its log and its save depend on them: the trait of a person, where the first
two begin, and what food costs. The rest can wait for its own part.

## 1. What fits as it is

- **The clock.** 20 ticks a second, 14,400 a day, 7,800 of them light. That is the 390 seconds the model used, at the same pace of walking.
- **Near and far.** The same plan is lived a tick or an hour at a time. So the list needs no second version for days nobody watches.
- **Promises.** `work` counts who has which job and what is on its way to each store. That is the first habit in [the list](alone.md).
- **Being home by dusk, and a light before setting out** are in `night`. Beds, being worn and sleeping in after a watch are in `homes`.
- **The marks** are `work/keep`. Food for 3 days is there already, for a town nobody has told anything.
- **Learning** is looked at once an hour in `trades`, near and far, with more beside somebody better. What a town loses with its last master is told as news.
- **Children** help from two, are grown at five, and learn from whoever they go along with. **Newcomers** wait until the player says yes.
- **Leaders** are asked about at reputation 3 and agreed to by the player.
- **While the game is closed** nobody dies, so no master is ever lost that way. People go on learning.
- **Hunger 3 is leaving**, not hurt. Whoever is never fed goes away, unless only two are left. They do not die of it, as they could in the model.

## 2. The types

Added to `src/game/types.ts` and `core.ts`. Both were compiled with `strict` after these changes, with the joined code around them. **They have not been run.**

```ts
export const GOODS = ['wood', 'food', 'withies', 'stone', 'peat', 'oil', 'iron', 'water', 'hide'] as const; // the last two are new
export const JOBS = ['forager', 'hunter', 'fisher', 'builder'] as const; // add at the end only
export type JobName = (typeof JOBS)[number]; // `Job` is already a piece of work a town could use
export const TRAITS = ['adventurous', 'hardy', 'charismatic'] as const;
export type Trait = (typeof TRAITS)[number];

export interface Person { // everything there now stays
  trait: Trait; // new. For life
  points: number; // new. Of the trait, 0 to 100: level 2 from 24, 3 from 60
  hand: 'axe' | 'spear' | 'torch' | 'bow' | null;
  wear: 'hide' | 'pelt' | 'coat' | null; back: 'frame' | 'yoke' | null;
}
// effects: `person` may also set 'points'. `join` also takes `trait: Trait`

export interface Trades { // the offers of `trades`. The plain answers: 0, null, 2
  skill(w: World, who: PersonId, kind: string): 0 | 1 | 2; // beginner, good, master at this kind of work
  jobOf(w: World, who: PersonId): JobName | null; // the most practice
  grade(w: World, key: string, who: PersonId): 1 | 2 | 3; // rough, sound, fine: how well the work under this key was done
}
// the slice of `trades`: `at` holds four whole numbers a person, 0 to 384, and `aim: Record<PersonId, JobName>` is new
```

Practice stays in the slice of `trades`, where the joined design has it. The trait is on the person because the core's own pace has to read it.
The grade of a thing is kept in `Thing.n.grade`, and who made it in `n.by`. A rough house is a house with two `beds`.

### Who owns what

| Field | Part | Everybody else |
| --- | --- | --- |
| `trait` | Set once by `join` | Nobody changes it |
| `points`, practice, `aim`, grades | `trades`. `points` is a new line in `OWNERS` | The entries `trades/aim` and `trades/knows` |
| Bow, coat | `trades` makes them as things, and is added to `hand` and `wear` | |
| Yoke | `work`, like the frame | |
| Water, and `worn` for going without | `homes` has the act `homes/draw`: at any bank, empty arms, 60 ticks, 1 water, 2 with a yoke. Its job is of rank 1 under one day of water and 4 under the mark. At 19 each store on each bank gives one water a person, and whoever got none wakes worn | |
| Which line of the list comes next | `NEXT`, as it is | |

**The list and `NEXT`.** Line 0 and cold are `night`. Hungry and somebody down are `life`. Tired is `homes`. Asked is `lead`. The town, their own job and anything left are
`work`, which reads `trades.jobOf`. Sitting by the fire is `hands`. So a person fetches somebody who is down before going to bed, and that is right.

### Five changes in the core

| Line | Change |
| --- | --- |
| `paceOf`, 171 | The adventurous walk at 110, 115 or 120. The hardy are not slowed by hunger |
| `helped`, 326 | **An answer of 0 means "cannot"** and is not lifted to 50. That is how a top thing waits for its master |
| `advance`, 353 | When it is 0, the person lets go and thinks again |
| `hurt`, 230 | One more for the adventurous |
| `join` and `person`, 246 and 279 | The trait |

## 3. The brief for trades

This is the part that changes most. It moves **from wave 5 to wave 2, beside `work`**. The trait and its mark come with the floor, because the player picks
one on the first screen.

| Line | Now | Needed |
| --- | --- | --- |
| 16 to 27 | Six trades: wood, build, field, stone, water, iron | **Four jobs.** Wood, build and stone are the builder. Field is the forager until there are fields enough for a farmer. Water is the fisher. The hunter is new: `boar/strike`, `wolves/hunt`, `wolves/block`, and a new `trades/snare`. The smith is the first job to add after these four, when there is iron |
| 52 | One point an hour with the act in the plan, three beside somebody better within 6 cells | A beginner: one, and two beside. A good hand: one every third hour, and one an hour beside a master. Within 8 cells |
| 53 | Steps at 30, 120, 480 | Good at 48, master at 288, which then becomes 384. No third step |
| new | Nothing fades | A day with none of a job takes 3 off it. It stops at 48 |
| 54 | A child learns one point an hour, up to 30 | One every second hour, up to 48 |
| new | Everything teaches to the top | `hands/fell` and picking up sticks teach only up to good |
| 55 | `trades/show`: 12 points a day for a minute of two people | Stays. It counts as teaching for the charismatic |
| 56 | 100, 115, 130, 150 for every act | Simple acts 100, 120, 140. Middle acts 67, 100, 125, and the grade. Top acts 0 but for a master, or beside one at work. The tools stay as they are, on top of that |
| 57 | The first ones begin with 30 points in some trade | They begin with none. Everybody finds out |
| 58 | `trades/knows` | Stays. The stranger 100 as a fisher, the traveller 384 as a builder, a newcomer who knows something 100, one in six of all 384 |
| 59, 60 | News when the last good one is gone; a deed for teaching | Stays, for the last master |
| 66 | The card: the best two trades, who taught them, the tool | And the trait. One line, no numbers |
| 74 to 87 | Checks | Those in [the model](model.md#tests) beside them |

A piece of shared work calls `done` for one person only. So at each hour `trades` also notes who is at which shared work, by `doneKey`. That is how `grade` knows whether good hands did a quarter
of it. Something quicker than an hour takes the level of whoever finished it. Trait points and fading are settled at `dawn`.

The model counted walking to the work as practice, as the hour does for people nobody steers. Whoever is steered learns only at the work itself. Both ways were run and gave the same towns
([numbers](model.md)).

## 4. Lines in the other files

### Before the floor

| File and line | Now | Needed |
| --- | --- | --- |
| README 5 to 12, 51 | One house, a cart and two people. Somebody across the river with a fire | One of the two on each bank. The cart is across. The river is behind them when both have sat at one fire |
| README 78 | No thirst | No bar for thirst. Water is a good, in a barrel |
| foundation 84, 110 to 117, 202, 207, 217 | Goods, `Person`, `person`, `join`, `OWNERS` | As in section 2 |
| foundation 322, 325 | Hunger slows everybody. `helps` between 50 and 250 | Not the hardy. Or 0, for "cannot" |
| foundation 458, 468 | `eats`: one for each person. `skill` 0 to 3 | One more for each hardy person every fourth day. `skill` 0 to 2, and `jobOf`, `grade` |
| build 16, 43 | `trades` in wave 5 | Wave 2 |
| build 19, 28; places 7, 25 to 33 | Crossed to bring somebody home | Crossed to bring the two together. [The first minute](start.md#the-first-minute) |
| floor 10, 43, 108 | Nobody is over there yet. The world begins at once, and the view travels from the far fire home | The other one is. The page asks for the pick first, and only then sends `life/begin`. The view holds both fires and settles on the one that was tapped |
| floor 46, 59 | `life/begin` takes a town and two names. Control goes to one of them by chance | And `trait` and `whose`, 0 or 1. Control goes to that one. The other trait by `pickOf` |
| floor, the table in 3 | Store with 10 food and 4 wood. Cart beside it with 4 and 4. Both people at `home` | Store: 4 food, 4 wood, 4 water. At `over` a second `life/store` with 2 water, the cart with 6 food, 2 wood and `beds: 1`, and a `hands/fire`. The cart is full, so that bank needs somewhere to put things down. One person at each, each with an axe |
| floor 69 | One meal at dawn, from the town's store | From the nearest store or cart of their town **on their own bank**, or the one across goes hungry beside a full cart. Whoever is hungry eats later in the day too, from their arms or from what they gather. The hardy take 2 every fourth day |
| floor 71, 73 | Whoever cannot be reached lies there | They crawl to the nearest fire, once, when nobody can get to them |
| floor 75, 76 | Somebody joins; two new people begin again together | Both need a trait: rolled for a newcomer, picked and rolled for a new pair. A new pair begins together, at what still stands |
| floor 83 | `hands/forage`: 480 ticks for 2 food, on any wooded cell, for ever | **3,600 ticks for 2, and a patch runs out**: 8 loads, full again after 6 days, slower in winter. See below |
| floor 93 | Sleep by a house or a fire | Or anything with `beds` |
| floor 103 | Loads go to the town's store, food and wood are counted for the whole town, and somebody whose store is on the other bank goes home first | **All of it by bank:** the nearest store, bed and fire of their town on the bank they stand on. They go home first only if there is nothing of their town on this bank. Otherwise the one across wades home in the first minute and the start is gone |
| floor 129 | Two people nobody touches, 10 days | One on each bank, and 48 days, so that a winter is in it |
| river 9 to 11, 17, 18, 24, 25, 32, 46 | The stranger at `over`, with smoke | Gone. The one across walks along the bank. The stranger moves to the `water` part |
| river 34, 42 | A raft is tied at `landing` | At `landing` or `over`, so that the one with the cart can do it |
| river 43 | It carries three people, or the cart with two | Sound: the same. Rough: two people, or the cart with one |
| river 44 | A bridge: 18 stone, "no other condition" | The 18 stone stay. Only with a master builder there |
| river 45, 48 | High water puts whoever is wading on their town's side. Nobody unsteered begins anything over the water | On the nearest bank. The same, but they may wade over for somebody who is down |
| river 47 | Over when a fire of ours burns there and the stranger joins | When the two have been within 6 cells of one burning fire. A deed for both. Nobody joins |
| river 67, 73, 75 | Each way brings the stranger home | Each way brings the two together, from either side. Left alone for 30 days, nobody is worse off |

### Food is the one number that decides whether any of this matters

At the floor's 12 seconds a load, from woods that never run out, a town of thirty does nothing through **72%** of the daylight, hardly anybody's hardy
trait ever grows, and half the town are builders (**measured**). At 90 seconds a load it is 48%. That is still too much, but there are four trades. With 12 seconds nobody needs a fisher or a hunter.

Fields have to follow. A field gives 12 loads for about 100 seconds of work now. Beside 90 seconds a load that would end foraging on the day the first field is ripe. **Break, sow and cut should cost about four
times as much**, so that a field stays about twice as good as the wood, as `food` 42 wants it. That was not tried.

### With their own parts

| File and line | Now | Needed |
| --- | --- | --- |
| work 21, 24, 37 | A town that was told nothing keeps 3 days of food and 12 wood. Any number up to 500 | And 2 days of water. Wood for 2 nights, not 12. The panel stops at 16 days of food, 4 of water and 16 nights |
| work 29, 48; homes 59 | Nobody is given work in the dark. Jobs end by 18. Then to bed | The hardy have 1, 1½ or 2 hours of the world more, in a light |
| work 35 to 45 | Lowest rank first, then what lacks most. Food under 2 days: forage | Within rank 1 and 4: [seconds for each load](alone.md#how-somebody-chooses-what-to-fetch), doubled when it is not their job. Food also by snare and by line. After rank 4 comes their own job, then 5 to 8 |
| work 49 | Nobody works on the other bank from the store | From **their nearest** store |
| work 105 | No trades | It reads `trades.jobOf` and `skill` |
| homes 20, 39 | A house: 12 pieces of 800 ticks, 3 beds | Beginners work a piece at 67 of 100. With under 3 pieces by good hands it has 2 beds, and good hands can mend that later with 4 more pieces |
| homes 56, 61; night 50, 56 | Beds and lights are the town's, wherever they are within 30 seconds. Coming home means one of its houses or a fire | **On their own bank first,** and anything with `beds` counts. Otherwise the one across wades home on the first evening |
| night 62 | One of the sleepers keeps a fire away from town, and is worn | Not when everybody there has a bed. This is the start that failed in [the trial](start.md#is-the-one-alone-safe) |
| homes 47 to 55 | A house costs nothing at night | A load of wood in the cold half of the year, or its people wake worn. The model had it all year |
| night 33, 46 | A post burns 43,200 ticks on oil | Rough: 28,800 |
| homes 52, 55 | Outside costs health. Who sits up is worn | Not the hardy at level 3. Not one night in four from level 2 |
| lead 57, 65, 79 | An order stands for one companion too when the player goes | Only for a leader. Others go back to the list |
| boar 58; wolves 67 | Everybody in the group with a spear joins in | Only in a leader's group |
| lead, new | Only who was asked helps | The nearest [friend](alone.md#when-the-player-steps-in-and-out) comes for a thing that takes two, once, without being asked |
| lead 31 | One companion, or 5 for a leader | 2, 3 or 4 for the charismatic, and 8 for one who leads at level 3 |
| water 35 | A line at one stone, 1,200 ticks a load | From any bank, 2,200 ticks |
| water 36, 40, 54 | Trap 6 food; two on the raft, 12 food and 6 oil | Rough: 4; 8 and 3. A good fisher can go out alone |
| water, new | Nobody lives there | The stranger, a good fisher, by a light. They come along when somebody has struck or rowed there at night and says yes. A thing until then, as in the river's brief |
| boar 40, 52, 55 | Four hits. He hurts 1, or 2 when worn | With a good hunter there, one less. With a bow he can be hit from 6 cells, and never charges |
| wolves 66 | Three or more. The price is 6 health for three | Two are enough with a bow in a master's hands. One less with a good hunter there |
| wolves, new | A pelt is worn | A master hunter makes a `coat` of two |
| crag 31 | The hoist gives 24 stone | Rough: 16 |
| bog 56 | Bright tussocks hold one load | Two for a good forager |
| tower 35, 46 | A roof with 4 beds. The traveller knows stone, 120 points | Rough: 3 beds. The traveller is a master builder |
| carts 34 | A cart holds 8 | Rough: 6 |
| food 28 | Seed is any load of food | The first field takes 4 loads, or 1 that a master forager kept for seed |
| family 47, 61 | A child, a newcomer | Both have a trait: three in eight for each parent's, two in eight for any. A newcomer's is rolled |
| family 23 | From 24 years on, work at 85 | The same. It is the time to teach |

**Every number measured in the joined design with three or four people** has to be measured again: the third person comes later, and a beginner's things hold less.

## 5. In the source

Checked at the head of this branch. The towns of the homepage valley have trades (`Profession`, `src/types.ts:197`) and hand out crew tasks (`siteTasks`, `src/scene.ts:2843`). No single person there has a job, so nothing has to be undone.

- `drawBot` (`src/art.ts:2340`) is about 14 pixels tall. The joined design draws with `drawPerson` and a plain `look` that says nothing
  about anybody. The trait's mark is drawn over that. A feather, a sash and a tool fit. Three sizes of feather may not be told apart, and the tests ask.
- `offerAt` (`src/play.ts:912`) offers one thing, felling. In the game that is `offersOf`, and it already takes the person who is standing there.
- Every new picture goes on the part's sheet in `/catalog` in the change that adds it: the three marks at three sizes, the barrel full, half and dry, yoke, line, mallet, bow, coat, boat, net, long
  house, well.

# What it changes

These files go on top of the joined design: `docs/game/README.md`, `foundation.md`, `core.md`, `parts/floor.md` and `parts/river.md`, as they were on
the day this was written. Line numbers are from then. Nothing there was edited here.

**Three of these have to be settled before the floor is built,** because the floor's log and save depend on them: the fields of a person, where the first
two begin, and what food costs. The rest can wait for its own part.

## 1. What fits as it is

- **The clock.** 20 ticks a second, 14,400 a day, 7,800 of them light. That is the 390 seconds the model used, and the same pace of walking.
- **Plans.** A person's plan already says where they go, for what, and which job it came from. That is the promise in [the list](alone.md). Nothing new is needed for it.
- **Near and far.** The same plan is lived a tick or an hour at a time. So the list needs no second version for days nobody watches.
- **"Keep this much here"** is the mark on the woodpile.
- **Health, hunger, being down, worn, wet, reputation, deeds, the three places for gear, who steers whom** are all there. `hunger` 3 is *leaving*, not hurt, and that is
  kept: whoever is never fed goes away, unless only two are left. They do not die of it, as they could in the model.
- **While the game is closed** nobody dies, so no master is ever lost that way. Work goes on, so people go on learning.
- **A year is 48 days.** Children help from two and are grown at five. [Children](person.md#children) uses that.

## 2. The types

Added to `src/game/types.ts` and `core.ts`. Both were compiled with `strict` after these changes, with the joined code around them. **They have not been run.**

```ts
export const GOODS = ['wood', 'food', 'withies', 'stone', 'peat', 'oil', 'iron', 'water', 'hide'] as const; // the last two are new
export const JOBS = ['forager', 'hunter', 'fisher', 'builder'] as const; // add at the end only
export type JobName = (typeof JOBS)[number]; // `Job` is already a piece of work a town could use
export const TRAITS = ['adventurous', 'hardy', 'charismatic'] as const;
export type Trait = (typeof TRAITS)[number];

export interface Person { // new fields; everything there now stays
  trait: Trait; // for life
  points: number; // of the trait, 0 to 100: level 2 from 24, 3 from 60
  practice: Record<JobName, number>; // 0 to 384: good from 48, master from 288. The job is the highest
  aim: JobName | null; // what they were asked to take up
  came: number; // the day they came to live here; three nights make a friend
  hand: 'axe' | 'spear' | 'torch' | 'basket' | 'line' | 'mallet' | 'bow' | null;
  wear: 'hide' | 'pelt' | 'coat' | null; back: 'frame' | 'yoke' | null;
}
export interface Keep { what: Good; n: number; days?: 1 } // days: n is not loads but days, for everybody who lives on that bank.
// For wood it is nights: 1 load for each house with people in it and 3 for each fire somebody sits up by

// effects: `person` may also set 'points', 'practice' and 'aim'; `join` also takes these two
{ do: 'join'; /* as it is */ trait: Trait; practice?: Partial<Record<JobName, number>> }

export interface Trades { // the offers of `trades`. The plain answers: 0, null, 2
  skill(w: World, who: PersonId, kind: string): 0 | 1 | 2; // beginner, good, master at this kind of work
  jobOf(p: Person): JobName | null; // the most practice
  grade(w: World, key: string, who: PersonId): 1 | 2 | 3; // rough, sound, fine: how well the work under this key was done
}
```

The grade of a thing is kept in `Thing.n.grade`, and who made it in `n.by`. A rough house is a house with two `beds`.

### Who owns what

| Field | Part | Everybody else |
| --- | --- | --- |
| `trait`, `came` | Set once by `join` | Nobody changes them |
| `points`, `practice`, `aim` | `trades`. New lines in `OWNERS` | The entry `trades/aim` |
| `hand`, `wear`, `back` | As now, and `trades` for the new tools | `ask` |
| `worn` | `homes`, as now. The evening drink is `homes` too: at 19 each store on each bank gives one water a person, and whoever went without wakes worn | |
| Marks | `work`, in `Town.keeps`. Three from the first day: food 3, water 2, wood 2, all `days: 1` | `work`'s own entry |
| Which line of the list comes next | `NEXT`, as it is | |

**The list and `NEXT`.** Line 0 and cold are `night`. Hungry and somebody down are `life`. Tired is `homes`. Asked is `lead`. The town, their own job and anything left are
`work`, which reads `trades.jobOf`. Sitting by the fire is `hands`. So a person fetches somebody who is down before going to bed, and that is right.

### Five changes in the core

| Where | Change |
| --- | --- |
| `paceOf`, line 171 | The adventurous walk at 110, 115 or 120. The hardy are not slowed by hunger |
| `helped`, line 326 | **An answer of 0 means "cannot"** and is not lifted to 50. That is how a top thing waits for its master |
| `advance`, line 353 | When it is 0, the person lets go and thinks again |
| `hurt`, line 230 | One more for the adventurous |
| `person` and `join`, lines 246 and 279 | The new fields |

### How learning is counted

A piece of shared work calls `done` for one person only, so practice cannot hang on that. Instead `trades` looks once an hour, which is 30 seconds. **Whoever is at
an `act` of a job gets practice in it.** One point for a beginner, two beside somebody better. For a good hand one point every third hour, and one every hour beside a master.
Walking, carrying and waiting teach nothing. It is the same near and far. The model was run again with this rule and gave the same towns ([numbers](model.md)).

At the same look, `trades` notes who is at which shared work, by `doneKey`. That is how `grade` knows whether good hands did a quarter of it. Something quicker than an hour
takes the level of whoever finished it.

Fading, trait points and levels are settled at `dawn`.

## 3. Lines that have to change in the joined files

| File and line | Now | Needed |
| --- | --- | --- |
| README 5 to 12 | One house, a cart and two people. Somebody across the river with a fire | One of the two on each bank. The cart is across. The river is behind them when both have sat at one fire |
| README 51 | Two equal people | The same, one on each bank |
| build 19, 28 | A river crossed to bring somebody home | Crossed to bring the two together |
| README 78 | No thirst | No bar for thirst. Water is a good, in a barrel |
| foundation 83 | Seven goods | `water` and `hide` at the end |
| foundation 109 to 123 | `Person` | The fields above |
| foundation 155 | `Keep` in loads | `days`, so a mark grows with the town |
| foundation 200, 205, 215 | `person`, `join`, `OWNERS` | As above |
| foundation 320 | Hunger slows everybody | Not the hardy |
| foundation 323 | `helps` between 50 and 250 | Or 0, for "cannot" |
| foundation 466 | `skill` 0 to 3, plain answer 0 | 0 to 2, and `jobOf`, `grade` |
| build, wave 5 | `trades` last, reading `family` | **Wave 2, beside `work`.** The trait and its mark come with the floor, because the player picks one on the first screen. `family` stays in wave 5 |
| build, `water` | Fish and oil in wave 3 | A line from any bank comes with `trades`. The lake, the trap and the oil stay in wave 3 |
| floor 10 | Nobody is over there yet | The other one of the two is |
| floor 42, 105 | The world begins at once, and the view travels from the far fire home | The page shows the two and asks for the pick first. The view holds both fires and settles on the one that was tapped. Only then `life/begin` |
| floor 45 | `life/begin` takes a town and two names | And `trait` and `whose`, 0 or 1: the pick, and which of the two it is for. The other trait by `pickOf` |
| floor, the table in 3 | Store with 10 food and 4 wood. Cart beside it with 4 and 4. Both people at `home` | Store 4 food, 4 wood and 4 water. At `over` a second `life/store` with 2 water, the cart with 6 food, 2 wood and `beds: 1`, and a `hands/fire`. The cart is full from the start, so the far bank needs somewhere to put things down. One person at each, each with an axe in the hand |
| floor 58 | Control goes to one of the two by chance | To the one the player picked for |
| floor 68 | One meal at dawn, from the town's store | From the nearest store or cart of their town **on their own bank**, or the one across goes hungry beside a full cart. Whoever is hungry eats later in the day too, from their arms or from what they gather. The hardy take 2 every fourth day |
| foundation 456 | `eats`: one for each person | And one more for each hardy person every fourth day |
| floor 70, 72 | Whoever cannot be reached lies there | They crawl to the nearest fire, once, when nobody can get to them |
| floor 74, 75 | Somebody joins; two new people begin again together | Both need a trait: rolled for a newcomer, picked and rolled for a new pair. A new pair begins together, at what still stands |
| floor 82 | `hands/forage`: 480 ticks for 2 food, on any wooded cell, for ever | **3,600 ticks for 2, and a patch runs out**: 8 loads, full again after 6 days, slower in winter. See below |
| floor 92 | Sleep by a house or a fire | Or anything with `beds` |
| floor 100 | Loads go to the town's store, food and wood are counted for the whole town, sleep is at the house, and somebody whose store is on the other bank goes home first | **All of it by bank:** the nearest store, bed and fire of their town on the bank they stand on, and only what is there is counted. They go home first only if there is nothing of their town on this bank. Otherwise the one across wades home in the first minute and the start is gone |
| floor 122 | Two people nobody touches, 10 days | The same with one on each bank, and 48 days, so that a winter is in it |
| river 9 to 11, 17, 18, 24, 25, 32, 46 | The stranger at `over`, with smoke | Gone. The one across walks along the bank, by `life` or `river`. The stranger moves to the `water` part |
| river 34, 42 | A raft is tied at `landing` | At `landing` or `over`, so that the one with the cart can do it |
| river 43 | It carries three people, or the cart with two | Sound: the same. Rough: two people, or the cart with one |
| river 45 | High water puts whoever is wading on their town's side | On the nearest bank |
| river 48 | Nobody unsteered wanders over | The same, but for somebody who is down |
| river 47 | Over when a fire of ours burns there and the stranger joins | When the two have been within 6 cells of one burning fire. A deed for both. Nobody joins |
| river 44 | A bridge: "no other condition" | Only with a master builder there. The 18 stone stay |
| river 67, 73, 75 | Each way brings the stranger home | Each way brings the two together, from either side. Left alone for 30 days, nobody is worse off |

### Food is the one number that decides whether any of this matters

At the floor's 12 seconds a load, from woods that never run out, a town of thirty does nothing through **72%** of the daylight, hardly anybody's hardy
trait ever grows, and half the town are builders (**measured**). At 90 seconds a load it is 48%. That is still too much, but there are four trades. With 12 seconds nobody needs a fisher or a hunter.

Felling is as cheap: 6 seconds for two to four loads. People can live with that. It only means nobody picks up sticks.

## 4. The early files

`docs/game/early/`. They describe the places in detail until each has a brief of its own. A brief that is written from them should take these with it.

| File and line | Now | Needed |
| --- | --- | --- |
| README 127, 150, 151 | The river, the start, who joins | As above. The stranger is at the black water, the traveller in the tower |
| people-and-carrying 34, 35 | Anybody asks one, a leader five | The charismatic ask 2, 3 or 4, and lead 8 at level 3 |
| people-and-carrying 38 | A wolf hunt needs three, so a leader | Two with a master hunter and a bow, and one of them a leader |
| people-and-carrying 71 | Pack frame: 3 loads | The same, and a yoke for two loads of water. Water by hand: 1 load |
| people-and-carrying 73, 84 | The big cart holds 14 | 10 if rough, 14 if sound |
| people-and-carrying 75 | The raft takes the cart and 3 people | Rough: the cart and 1 |
| night 17 | A lamp post lasts 3 nights | Rough: 2 |
| night 38, 39, 41 | Who feeds the fire wakes worn. Outside costs 1 health | Not for the hardy from level 2, and level 3 |
| README 18; night 49, 53 to 56 | A house sleeps three, takes 480 hand-seconds and pays for itself in two and a half nights | By beginners: two, 720, and nearer three and a half nights |
| 2-boar 20 | Health lost: 4, 3, 2, 1 | One less with a good hunter there, none with a master and a bow |
| 3-wolves 17, 34 | Three or more | Two, with a master and a bow |
| 4-crag 19 | The hoist gives 24 loads | Rough: 16 |
| 5-bog 18, 25, 57 | Bright tussocks hold one load | Two for a good forager |
| 6-black-water 18, 20 | Two people. 6 food; 10 food and 4 oil | A good fisher alone. Rough: 4; 6 and 2 |
| 6-black-water 56 | One small fish a minute | About one in two minutes |
| 6-black-water, new | Nobody lives there | The stranger does |
| 7-old-tower 18, 21, 34, 39, 50 | A traveller. Beds for four under the roof | A master builder. Rough: three beds |
| 8-far-meadow 19, 58 | A house: 480 hand-seconds, sleeps 3 | By beginners: 720, and 2 |

**Every number measured with three or four people** has to be measured again: the third person comes later, and a beginner's things hold less.

## 5. In the source

Checked at the head of this branch. The towns of the homepage valley have trades (`Profession`, `src/types.ts:197`) and hand out crew tasks (`siteTasks`, `src/scene.ts:2843`). No single person there has a job, so nothing has to be undone.

- `drawBot` (`src/art.ts:2340`) is about 14 pixels tall and has walk, idle, work, carry and fish. The joined design draws with `drawPerson` and a plain `look` that says nothing
  about anybody. The trait's mark is drawn over that. A feather, a sash and a tool fit. Three sizes of feather may not be told apart, and the tests ask.
- `offerAt` (`src/play.ts:912`) offers one thing, felling. In the game that is `offersOf`, and it already takes the person who is standing there.
- Every new picture goes on the part's sheet in `/catalog` in the change that adds it: the three marks at three sizes, the barrel full, half and dry, basket, yoke, line, mallet, bow, coat, boat, net, long
  house, well.

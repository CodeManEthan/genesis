# What it changes

## 1. The foundation

On `claude/genesis-game-design`, `docs/game/foundation.md`. Nothing there is built yet, so these go straight into its
`types.ts`. This block was compiled with `strict`. Whole numbers everywhere.

```ts
export const JOBS = ['forager', 'hunter', 'fisher', 'builder'] as const; // later ones go at the end: farm, craft, guard, care
export type Job = (typeof JOBS)[number];
export const TRAITS = ['adventurous', 'hardy', 'charismatic'] as const;
export type Trait = (typeof TRAITS)[number];
export type Level = 0 | 1 | 2; // beginner, good, master; for a trait, levels 1, 2, 3
export type Grade = 'rough' | 'sound' | 'fine'; // fine: only a master makes these
export interface Gear {
  hand: 'axe' | 'spear' | 'torch' | 'basket' | 'line' | 'mallet' | 'bow' | null;
  worn: 'hide' | 'coat' | null; back: 'frame' | 'yoke' | null;
}
/** What changes in `Person`. Out: knack, job, carries, health as a word. Everything else there stays. */
export interface PersonNow {
  trait: Trait; // for life
  traitPoints: number; // 0 to 100; level 2 from 24, 3 from 60
  practice: Record<Job, number>; // 0 to 384; good from 48, master from 288. The job is the highest of these
  aim: Job | null; // what the player or a leader asked them to take up
  health: number; // 0 to 10; 2 or less is down
  downSince: number | null; // the tick they went down; a whole day later they die
  hunger: 0 | 1 | 2; // fed, hungry, starving
  worn: boolean;
  reputation: number; // from 4 they may be asked to lead
  leads: boolean; // agreed by the player
  gear: Gear;
  joined: DayNo; // when they came to live here: three nights make a friend
}
/** In the work part's slice: one for each person who is doing something. This is also the promise. */
export interface Doing {
  who: PersonId; rule: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7; // which line of the list
  from: string | null; good: string | null; loads: number; to: string | null; // a source or store, what, how much, where to
}
/** In the towns part's slice, one a town: how much to keep. Food and water in days, wood in nights. */
export interface Marks { food: number; water: number; wood: number }
/** In the building part's slice: anything that stands. */
export interface Standing { id: string; kind: string; grade: Grade; by: PersonId | null }
export type NewEffect =
  | { do: 'practise'; who: PersonId; job: Job; n: number } // as before; n may be below zero
  | { do: 'deed'; who: PersonId; n: number } // trait points, up or down
  | { do: 'hurt'; who: PersonId; n: number; how: string } // below zero heals. Takes the place of 'health'
  | { do: 'body'; who: PersonId; set: Partial<Pick<PersonNow, 'hunger' | 'worn' | 'gear'>> }
  | { do: 'renown'; who: PersonId; n: number };
export type NewOrder =
  | { kind: 'people/trait'; data: { who: PersonId; trait: Trait } } // the first two, before the first day only
  | { kind: 'work/be'; data: { who: PersonId | null } } // from now on this player is them
  | { kind: 'work/aim'; data: { who: PersonId; job: Job | null } } // takes the place of work/learn and work/stay
  | { kind: 'work/ask'; data: { by: PersonId; who: PersonId } } // come along
  | { kind: 'towns/mark'; data: { town: TownId; what: keyof Marks; n: number } }
  | { kind: 'towns/lead'; data: { who: PersonId; yes: boolean } };
export interface NewOffers {
  level(p: PersonNow, job: Job): Level; // work: takes the place of skill
  jobOf(p: PersonNow): Job | null; // work
  traitLevel(p: PersonNow): Level; // people
  makes(p: PersonNow, kind: string): Grade | null; // building: null is "cannot"
  next(who: PersonId): Doing; // work: the list, pure
  friend(p: PersonNow, today: DayNo): boolean; // people
  marks(town: TownId): Marks; // towns
  by(player: PlayerId): PersonId | null; // work: who this player is being
}
```

### Who owns what

| Field or list | Part | Everybody else |
| --- | --- | --- |
| `trait`, `traitPoints`, `hunger`, `worn`, `health`, `downSince`, `joined` | people | `deed`, `hurt`, `body` |
| `practice`, `aim`, `gear`, `Doing`, who the player is being | work | `practise`, the orders |
| `reputation`, `leads`, `Marks` | towns | `renown`, the orders |
| `Standing` and its grade, the water by the door, wells | building | `building.makes` |
| The sources, how much is on each, what is known | land | an `ask` |

**The list lives in one file**, `src/game/parts/work/next.ts`, a pure function of the world and a person. People, towns and building give it
what it reads. No other part decides what somebody does next.

### Lines there that have to change

| Line | Now | Needed |
| --- | --- | --- |
| 52 | Six stocks | Add `wood`, `hide`, `oil`, `peat`, `water` at the end |
| 54 | `farm, woods, build, craft, guard, care` | The four jobs, the others after them when they come. `woods` becomes forager and hunter, `build` becomes builder, fisher is new |
| 56, 65 | Health is a word | 0 to 10. *Sick* stays a separate mark, for when sickness is built |
| 64 | `knack`, `job`, `practice` in days | `trait`, `traitPoints`, `practice` in points, `aim`. The job is read off |
| 65 | `carries: tools or arms` | `gear` |
| 66 | `held` | Goes. `aim` says what they were asked to do, `by(player)` who is being controlled |
| 80 | `water: boolean` | `water: number` in the stock. A well is a `Standing` |
| 85 | A newcomer has a `knack` | `trait` and `practice` |
| 124, 129 | `health` to a word; `job`, `carries`, `held` can be set | `hurt`, `body`, `deed`, `renown`. `aim` can be set |
| 139 | Owners of `job`, `carries`, `held` | The table above |
| 303 | `be(who)` is the page's own | It sends `work/be`, which is in the log. The one being controlled leaves the list, so the world depends on it |
| 393, 395 | people: no trait at birth | Rolls it: three in eight, three in eight, two in eight |
| 406 | work: jobs each season | `next`, whenever somebody is free |
| 409 | `skill` 0 to 3 | `level` 0 to 2 |
| 419 | A master with the knack and a tool does two and a half times the work | A master does 1.4 times. What is worth having in a master is what nobody else can make |
| 421, 423 | building: what stands has no grade | `grade`, and `makes` is asked before a work begins |
| 434 | hands: walking is never in the world | Where somebody is left standing is. How they got there is not |

In `people-and-towns.md`, lines 94 and 95 (knack, skill in six jobs) and 97 (health in words). In `work-food-tools.md`, section 2 and lines 38 to 40. The crown's
rule that a guard makes a better muster and a farmer a fuller granary should read jobs, never traits.

**One load in the early game is one person's food for a day. There, a grown person eats 2 sacks in 8 days**, so a load is a quarter of a sack: two
eighths. A house costs 480 hand-seconds in one and 32 days' work in the other, about 26 times as much. Somebody has to pick one. The people need the choice made once and do not mind which.

### What the people need from the clock

1. Each thing somebody does has to end at a moment, so that the next one can be chosen. A tenth of a second is fine enough.
2. A day with nobody watching has to give the same as a watched one, within a tenth. See the eight turns in [the list](alone.md).
3. Practice, traits and hunger are settled once a day, at dawn, so both kinds of day do it alike.

## 2. The early files

On this branch, `docs/game/early/`, line numbers as they are now. Nothing in them was edited.

| File and line | Now | Needed |
| --- | --- | --- |
| README 5, 6 | Two people, one house and a loaded cart. Somebody across the water | One on each bank, house here, cart there |
| README 9 to 11 | Bring the cart and all. Behind you when a fire of yours burns on the far side | The cart comes from the far side. Over when the two have sat at one fire |
| README 55 to 63 | The first ten minutes with a companion and a stranger | [The first minute](start.md), and nobody new comes home |
| README 72, 75 | The other person knows the river. A companion walks to the nearest reach | Both are the one on the other bank |
| README 127 | River: over by your fire on the far bank | The same fire for both |
| README 150 | Two people, one house, a cart and food for ten days | Split: 4 loads at the house, 6 of food and 2 of goods on the cart |
| README 151 | Two people are added, by the river and in the tower | At the black water and in the tower |
| people-and-carrying 7, 8 | The one you left carries on with what they were doing | Finishes the piece of work, then the list |
| people-and-carrying 15 to 20 | Four things a person has | Add trait and practice, which are not stats. Gear: basket, line, mallet, bow, yoke and coat |
| people-and-carrying 26 | Somebody down has to be carried | Or a master forager's draught, brought to them |
| people-and-carrying 34, 35 | Anybody asks one, a leader five | The charismatic ask 2, 3 or 4, and lead 8 at level 3 |
| people-and-carrying 38 | A wolf hunt needs three | Two, with a master hunter and a bow |
| people-and-carrying 56 to 58 | After the last order they go to the nearest roof or fire | Then the list |
| people-and-carrying 71 | Pack frame: 3 loads | The same, and a yoke for water. Water by hand: 1 load |
| people-and-carrying 73, 84 | The big cart holds 14, and anybody with the timber can make it | Anybody can: 10 if rough, 14 if sound |
| people-and-carrying 75 | The raft takes the cart and 3 people | Rough: the cart and 1 |
| night 17 | A lamp post lasts 3 nights | Rough: 2 |
| night 38, 39, 41 | Who feeds the fire wakes worn. Outside costs 1 health | Not for the hardy from level 2, and level 3 |
| night 49, 52, 53 | A house sleeps three | Rough: two |
| night 72, 90, 91 | The stranger across the river, who takes the second watch | The stranger at the black water. Across the river it is the other of the first two |
| 1-river 21, 23 | Somebody beside a fire. The cart on this side | One of ours. The cart on that side |
| 1-river 43 | A bridge, with stone | Only a master builder |
| 1-river 63, 64 | When it is over, and the person comes home | The same fire for both |
| 1-river 68 | The stranger fishes and gets by | The one across does, by the list |
| 1-river 74 | A third person afterwards | A cart, or a roof, for whoever lacked it |
| 1-river 95 | A raft holds the cart and 3 people | Rough: the cart and 1 |
| 2-boar 20 | Health lost: 4, 3, 2, 1 | One less with a good hunter there, none with a master and a bow |
| 2-boar 23 | A third person joined at the river | They do not |
| 3-wolves 17, 38 | Three or more | Two, with a master and a bow |
| 4-crag 19 | The hoist gives 24 loads | Rough: 16 |
| 5-bog 59 | Bright tussocks hold one load | Two for a good forager |
| 6-black-water 18 | On the water: two people | A good fisher can alone |
| 6-black-water 20 | 6 food; 10 food, 4 oil | Rough: 4; 6 and 2 |
| 6-black-water 56 | One small fish a minute | About one in two minutes |
| 6-black-water, new | Nobody lives there | The stranger does |
| 7-old-tower 34, 39, 50 | A traveller. Beds for four under the roof | A master builder. Rough: three beds |
| 8-far-meadow 58 | A house sleeps 3 | Rough: 2 |
| safe-start 20 | Two people and a third who joined | The model again, without the third |
| source 13 | `drawBot` as it is | It needs the marks for trait, trade, hunger and tiredness |
| source 43 | The log's entries | Add trait, aim and mark |
| source 45, 46 | The art to make | Add the barrel in three states, the pegs, basket, yoke, line, bow, coat, boat, net, long house, well |
| build-and-test 9, 10 | Step 0 has two people. Step 1 brings a third home | Step 0: one on each bank, both going by the list. Step 1: they meet |
| build-and-test 12 | A fourth person | A third |

**Everywhere:** *you* in the rules means whoever is being controlled.

**Every number measured with three or four people** has to be measured again: the third person comes later, and a beginner's things hold less.

## 3. In the source

Checked at the head of this branch. Nothing in `src/` knows about people's jobs, so nothing has to be undone.

- `drawBot` (`src/art.ts:2340`) has walk, idle, work, carry and fish, and one colour. A figure is about 14 pixels tall. A feather, a sash and a tool fit. Three sizes
  of feather may not be told apart, and the tests below ask.
- `PlayerInput` (`src/types.ts:629`) has a verb and a target, and no person. The game's log is the foundation's `Order`, so this one stays as it is for `/play`.
- `offerAt` (`src/play.ts:912`) offers one thing, felling. What is offered will depend on who is standing there.
- Every new picture goes on `/catalog` in the change that adds it.

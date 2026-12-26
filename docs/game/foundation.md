# The foundation

What every part of the game stands on: the clock, the types, the log and the save. The code itself, whole, is in [the core](core.md)
and [the survey](survey.md): it was compiled with `strict` and run on real valleys, and is meant to be copied. What was found is in [what was tried](tried.md). Numbers are guesses unless marked **measured**.

It is made for **5,000 people in 50 towns** from the first day. In one spot, **500 people in squads, both sides together,** and **100 people each at their own work** are smooth by day and in deep night. 500 at their own work and 1,000 in squads are measured and written down, and hold nothing up. The player directs them by telling leaders, squads and towns.

Words: **near** is a land where somebody is being controlled, or that is being watched. **Far** is every other land, and all of
them while the game is closed. A **load** is what one person carries comfortably. A **hand-second** is a second of work for one rested person.

## 1. The clock

1. While the game is open the world moves in **ticks**, 20 a second. 600 ticks are an hour of the world, 14,400 are a day: **12 minutes**.
2. Everybody nobody is steering lives by a **plan**: walk there, do that, take this, put it down. A near land carries its plans out one tick
   at a time. A far land carries out the same plans with the same function, 600 ticks at a time.
3. **A far land pays its hour off a few people a tick**, so that no tick is long: `Land.due` is the hour it still owes, `Land.turn` how many have lived it. All are done in the first 260 ticks of the hour, as much in each: what is left is reckoned by what the hour has cost so far, and `World.far` keeps that. Then come its `dawn` and its `hour`. Being controlled in it, or watching it, finishes the rest at once.
4. So there is **nothing to convert** when a land goes from near to far or back. The plan, how far into it they are, the stores and the
   half-done work are one record, read by both.
5. Closed, every land is far. A world day passes for every **8 real hours** for the first week, then one for every two real days, and always on to
   the next 7 in the morning.
6. Nothing in the rules reads a real clock. The page turns the time away into hours, once, and writes them in the log.

| Closed for | Passes |
| --- | --- |
| Under 20 minutes | Nothing |
| A night, 8 hours | A day, and on to the morning |
| A week | 21 days, under two seasons |
| Two months | 47 days, one year |
| A year | About 200 days, four years |

**A year is 48 days and a season 12.** Seasons colour the land and nothing waits for one. Somebody playing five hours a week sees about 46 days pass in
a real week, so one year. A child helps at 2 and is grown at 5. How long people live is not settled, so no rule asks how old a grown person is. `Person.born` is kept, and that is all the room a later rule needs.
What may happen to anybody while the game is closed is still open, so the core does not decide it: **each part says for itself, in its own file, what it does then.** It asks `w.away !== null`.

**Dark** is from 19 to 6, five and a half minutes. When everybody is asleep, or sits up with the fire, the page runs the ticks faster, 840 ticks a second whatever the frames do, about 8 seconds for a night; the rules do not know it.

### What may differ between near and far

| | |
| --- | --- |
| **Never** | Who is alive, that no load is lost or made from nothing, what is ordered, what is built or half built, who is hurt. A plan carries on from the same hundredth of a tick |
| **May** | People in a far land are between half an hour and an hour and a half behind, and are brought up to now at once when somebody comes to look (`Person.lived`). An order that reaches them counts from where they are. Which of two people gets to a store first within one hour. The light somebody walks by is looked up once an hour. Beasts do not take steps: a far land knows them only by their sightings |
| **So, allowed** | After any number of days lived both ways: the same people and health away from beasts, food and wood each within 4 loads a person, a house a day early or late |

The check for it lives the same town twice, and a third time changing between the two every 2 minutes 15. See [tried](tried.md).

## 2. The rules of the code

- **Whole numbers only.** `Math.floor`, `trunc`, `ceil`, `min`, `max`, `abs`, `imul`, `sign`, and nothing else from `Math`. No clock, no `Math.random`, no `localeCompare`. Compare squares, never roots.
- **Chance is asked by what, where and when**: `roll(seed, 'wolves', 't3', dayOf(t))`. A new part never moves an old part's luck.
- **What the rules know of the land is measured once.** The page makes the map, turns it into a `Survey` of whole numbers, and writes that as the first entry of the log. `gen.ts` uses sines, whose last digit is each browser's own; no rule and no second device measures again. It is 28 KB (**measured**).
- **Nothing may depend on what happens to be kept.** Worked-out paths are kept for speed. Throwing them away at any moment must change nothing. This was broken once in the trial and is now a check.
- **Nobody who is not looked at may cost more than a little.** No part walks through everybody each tick. `peopleOf(w, town)`, `peopleIn(w, land)` and `thingsOf(w, land, kind)` are kept lists, in order of number: ask for the smallest one, and never filter `peopleOf(w)`. `tick` looks at things, squads and whoever is steered, and no oftener than once a second at the people of that one near land. What is about everybody goes in `dawn` or `hour`. A list that was handed out never changes and is not to be changed.
- **The rules know nothing of drawing**, not even that there is a canvas. What crosses over is in section 6.
- **A plan stays in one land.** Its cells and things are those of the land its person stands in. Nobody is given a store, a bed or a fire of another land; a part that cannot help somebody there answers null. Only the steps after a `lands/go` belong to the next land, and nobody else reads past one.
- **A part returns effects** and changes nothing itself. The foundation applies them, in the order of `PART_NAMES`, and notes every one it refused and why.
- **Distances in the briefs are in cells and are compared as squares:** 2.4 cells is `apart2 <= 5`, 3.4 is `<= 11`, any whole number n is `<= n * n`.
- **No part sets a limit on how many live in a place.** Houses and food do that. Where many are in one place, room is the reason in the game: a tree, a rock, a build has places for a few, and whoever finds none goes to the next one. Nobody is ever refused with a number. The 60 of a squad is how long a line can be, and nothing else.
- **A lit town does better and is seen.** Work and walking go quicker in light, and whoever is out in the dark, and every wide view, sees a town by its lights.
- **Whoever has the material can make the thing**, but for what only somebody who has learned it can make; tools of iron are made by a blacksmith alone. Nothing is unlocked by a day or by a size, and nobody is given anything. Tools wear out.
- **There is no main character**, and nobody in the game is called *you*. `Person.by` says which player is steering somebody. It gives no strength, no safety and no look. The page draws the marker.

## 3. The types (`src/game/types.ts`)

```ts
/* ---- time and place: whole numbers only ---- */
export const HZ = 20; // ticks a second while the game is open
export const HOUR = 600; // ticks in an hour of the world: 30 seconds
export const DAY = 14_400; // 24 hours: 12 minutes
export const YEAR = 48; // days; a season is 12, and only colours the land
export const CELL = 4096; // grains across one cell
export const WIDE = 80; export const HIGH = 92; // cells in one land
export type Tick = number; // ticks lived since the world began; tick 0 is 7 in the morning
/** A cell is one step of u (right) and one of v (down the screen): 16 x 8 pixels, 0.7071 of a tile. */
export type Cell = number; // v * WIDE + u, both from 0
export type TownId = `t${number}`; export type PersonId = `p${number}`; export type ThingId = `x${number}`;
export type LandId = `l${number}_${number}`; // l0_0 is home
export type SquadId = `s${number}`; export type TripId = `j${number}`; // people away together, and what they brought
export type PlayerId = `u${number}`; // u0 is the page itself, u1 the first player

/* ---- the parts ---- */
export const PART_NAMES = [
  'life', 'hands', 'river', 'night', 'homes', 'work', 'lead', 'boar', 'wolves', 'crag', 'bog', 'water', 'tower',
  'carts', 'meadow', 'away', 'food', 'traits', 'jobs', 'family', 'chiefs', 'lands', 'trips', 'deer', 'iron', 'trade',
] as const;
export type PartName = (typeof PART_NAMES)[number];
export type Kind = `${PartName}/${string}`;
/** A line with its words left out. The words are in the `text` of the part named before the slash. */
export interface Say { key: Kind; with?: Record<string, string | number> }

/* ---- goods ---- */
export const GOODS = ['wood', 'food', 'withies', 'stone', 'peat', 'oil', 'iron', 'hide', 'water', 'meat', 'seed', 'roast', 'fish', 'gold'] as const; // add at the end only. 'withies' are sticks, 'meat' is raw and 'roast' is cooked
export type Good = (typeof GOODS)[number];
export type Goods = Partial<Record<Good, number>>; // whole pieces
/** The room one piece takes, against a piece of wood. Halves and quarters only, so that sums are exact. */
export const SIZE: Record<Good, number> = { wood: 1, food: 1, withies: 1 / 4, stone: 1 / 2, peat: 1, oil: 1, iron: 2, hide: 1, water: 2, meat: 1, seed: 1 / 16, roast: 1, fish: 1, gold: 1 / 16 };
/** What there is room for, in pieces of wood. A sack takes both hands and a backpack the back, but neither adds to the hands: it is one or the other. */
export const ROOM = { child: 1, hands: 2, sack: 5, pack: 8, yoke: 4, rough: 16, cart: 24, basket: 10, store: 80, tool: 1 / 2 } as const;
/** What can be eaten, and how much of it a load is, in portions. A meal is two. One table: nothing else says what food is. */
export const FEEDS: Partial<Record<Good, number>> = { food: 2, roast: 3, fish: 2 };
export const MEAL = 2; // portions: what one person eats in a day

/* ---- the land, measured once and kept ---- */
/** What a cell is, one letter each: '.' open, 'w' wood, '~' deep water, ':' the shallows, '=' water at the narrows,
 * ';' the little obstacle between the first two where it is not the river, '^' rock, ',' bog, '#' outside the land. */
export type Ground = '.' | 'w' | '~' | ':' | '=' | ';' | '^' | ',' | '#';
export const PLACES = ['home', 'landing', 'narrows', 'shallows', 'over', 'thicket', 'den', 'crag', 'bog', 'water', 'tower', 'meadow', 'camp'] as const; // camp: where the second of the first two begins
export type PlaceName = (typeof PLACES)[number];
/** What the page measures off the drawn map when a land is first needed. It is an entry in the log, so no rule and no
 * second machine ever measures again. */
export interface Survey {
  land: LandId; ground: string; // WIDE * HIGH letters, run lengths: '12.3~'
  places: Partial<Record<PlaceName, Cell>>; // 'over' is the landing's other bank
  trees: [id: number, at: Cell, tall: 0 | 1][]; // id is the number in the map's own tree id
  side: string; // one letter a cell, run lengths: 'h' home bank, 'f' far bank, '-' water and what is cut off
  gap: { kind: 'shallows' | 'wood' | 'stones' | 'wet'; cells: Cell[] }; // what lies between home and camp
  flow: Cell[]; // down the middle of the river, from where it comes in to where it goes out
  house?: Cell; // where the first house goes. A survey from before there was room made for it has none
}
export interface Land {
  id: LandId; survey: Survey;
  felled: number[]; // tree ids, in order
  due: Tick; turn: number; // a far land lives its last hour a few people a tick: up to which hour, -1 for none, and how many are done
  ends?: number; // how much of that hour's end is done, when all of them have lived it: see `ends` in the core
  stamp: number; // goes up whenever a way opens or shuts, so worked-out paths can be thrown away
  none?: number[]; // what was looked for here and not found, so that the next one need not look: see `soughtIn`
}

/* ---- people ---- */
export const TRAITS = ['adventurous', 'hardy', 'charismatic'] as const; export type Trait = (typeof TRAITS)[number]; // one each, for life
export const JOBS = ['forager', 'hunter', 'fisher', 'builder', 'leader', 'smith'] as const; export type Job = (typeof JOBS)[number]; // add at the end only. On the screen the forager is a farmer and the smith a blacksmith
/** The kinds of work a town shares out. Leading is none of them: nobody is short of it, and nobody waits to be found who does it. */
export const TRADES = ['forager', 'hunter', 'fisher', 'builder'] as const satisfies readonly Job[]; export type Trade = (typeof TRADES)[number];
export type Tool = 'spear' | 'bow' | 'axe' | 'pickaxe' | 'mallet' | 'rod'; // what a belt holds: add at the end only. On the screen the mallet is a hammer and the rod a fishing pole
/** How good a tool is: 1 is stone, 2 to 7 are iron, made by a blacksmith at level 5 to 10. The higher the better. */
export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7;
/** One tool: how good it is, and how many uses are left in it. */
export interface Made { what: Tool; level: Rank; left: number }
export type Level = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10; // at a skill, and of a personality. Past 5 in a skill only with the profession that goes with it; 10 is a master
export type Grade = 'rough' | 'sound' | 'fine'; // how well a thing is made, in its `n.grade`. Fine: only a master makes these
export interface Person {
  id: PersonId; name: string; born: number; // the day, below zero for the first ones
  look: number; // a seed for `townLooks`; it never says anything about rank or who is being controlled
  trait: Trait; traitPoints: number; // 0 to 100; the level is in `traitLevel` of the core
  practice: Partial<Record<Job, number>>; // 0 to 480 points; the level is in jobs/table.ts. Without the profession nobody has more than 48
  today: Partial<Record<Job, number>>; // ticks at each job since dawn. The core counts them and clears them after dawn
  aim: Job | null; // what the player set. From 48 points in it on it is their profession, before that a wish. Nobody else ever sets it
  town: TownId; land: LandId; u: number; v: number; // grains. Somebody in the ranks of a squad is where `placeOf` says
  health: number; // 0 to 10. 6 or less is slow, 2 or less is down
  hunger: 0 | 1 | 2 | 3 | 4; // days of food they are behind. Every one makes them slower; from 3 on it costs health
  ate: number; toil: Tick; // the last day they had a meal; ticks of pulling not eaten for yet
  fed: number; // portions left over from the last load they ate, theirs for the next meal
  rep: number; deeds: { day: number; say: Say }[]; // the last eight
  hand: Tool | 'torch' | 'basket' | 'line' | 'sack' | null; wear: 'hide' | 'pelt' | 'coat' | null; back: 'pack' | 'yoke' | null; // gear. A sack takes both hands
  kit?: Partial<Record<Tool, { level: Rank; left: number }>>; // what is left of the tools they have with them. One that is not in it is of stone and new
  belt?: Tool[]; // tools they have with them and not in the hand. Left out when there are none: see `having.ts`
  load: Goods; pulls: ThingId | null; // a cart or a sledge
  wetTo: Tick; woke: Tick; worn: boolean; // wet until; last woke rested; slept badly
  down: Tick | null; // since when they cannot walk
  squad: SquadId | null;
  stays: TownId | null; trip: TripId | null; // living in another town for now, or away with others. `town` stays what it was
  by: PlayerId | null; mask: number; // who is controlling them, and the heading held
  plan: Plan | null; lived: Tick; // up to when they have lived: people in far lands are behind, by an hour and a half at most
}
/** What somebody is doing when nobody is steering them. It is also what a tap makes of whoever is being controlled. */
export interface Plan {
  from: PartName; why: Say; steps: Step[];
  gone: number; // how far into the first step: hundredths of a tick
  start: Cell; // where the first step began, when it is a 'go'
  slot?: string; // the task this came from, so that two people do not take one place
  trade?: Job; // the whole of it, walks too, is practice at this job
}
export type Step =
  | { do: 'go'; to: Cell }
  | { do: 'act'; act: Act }
  | { do: 'take' | 'put'; at: ThingId; what: Good; n: number } // as much as there is, and as much as can be carried
  | { do: 'hitch'; at: ThingId } | { do: 'unhitch' }
  | { do: 'wait'; ticks: number } | { do: 'sleep'; at: ThingId | null }; // sleep ends at 6, after every part's `dawn`
/** One piece of work, the same whoever does it. What is done stays done when they walk away. */
export interface Act {
  kind: Kind; on: ThingId | Cell; // what it is done to: a thing, or a place (a tree is the cell it stands on)
  need: number; // ticks of work for one rested pair of hands
  data?: number; // whatever the part needs: a direction, a count
  own?: 1; // everybody does their own: resting, tying a torch. Left out, people on the same `on` share the work
  trade?: Job; // which job it is practice at
  worth?: number; // ticks of practice it counts for when it is finished, in place of those it took
}

/** Ticks of practice for what is over quickly: a tree felled, one planted, a throw at a deer, which is what a hunt that nobody sees takes. */
export const WORTH = { tree: 400, planted: 300, throw: 2400, tool: 3600, iron: 7200 } as const;

/* ---- squads: a leader and the people who follow ---- */
/** One order for all of them. `follow` is behind the leader, wherever they go. */
export type Order = { do: 'follow' } | { do: 'go'; to: Cell } | { do: 'hold' } | { do: 'work'; act: Act } | { do: 'meet'; squad: SquadId }
  | { do: 'camp' }; // nobody is in the ranks: each sees to themselves, as `next` says, until another order comes
/** It walks as one: one path, one pace, and everybody in the ranks has a place worked out from it. One companion in the
 * woods is a squad of two. In the ranks is whoever has no plan of their own, is not down and is not being steered. */
export interface Squad {
  id: SquadId; land: LandId; town: TownId | null;
  who: PersonId[]; // the leader first; 60 at most
  order: Order; wide: number; // how many abreast
  under: SquadId | null; // the squad this one goes with: groups inside groups. With `follow` it walks behind it
  trail: Cell[]; // the cells the head has been over, newest first, as many as the tail needs
  face: number; // the way they look, 1 to 16
  pace: number; gone: number; // the slowest one's, looked at once a second; hundredths of a tick into the next cell
}

/* ---- things: everything in a land that is not a person ---- */
export interface Thing {
  id: ThingId; kind: Kind; land: LandId; at: Cell; town: TownId | null; trip?: TripId; // whose it is: a town's, a trip's, or nobody's
  pull?: 1; // it can be pulled: a cart, a sledge
  puller?: PersonId | null; // who pulls it. The core keeps this and `Person.pulls` together
  holds?: Goods; room?: number; // a store, a heap, a cart. `room` in pieces of wood: see `SIZE`
  tools?: Made[]; // tools that lie in it
  light?: { r: number; to: Tick }; // cells, and when it goes out; -1 is for good
  beds?: number;
  way?: { cells: Cell[]; pace: number; cart: 0 | 1; beast: 0 | 1 }; // makes these cells walkable; pace in hundredths
  shut?: Cell[]; // nobody walks through these
  bars?: Cell[]; // no animal walks through these, people and carts as if nothing stood there: a gate
  door?: Cell; // where whoever goes to one of those cells stands, and comes out again: see `stand`
  n: Record<string, number | string>; // its owner's own numbers. `n.cells`: what stands on more cells than one, a stretch of road or fence, has them here, with commas between: see `cellsOf`
}
export interface Keep { what: Good; n: number } // "keep this much here", six for a town at most
export const NO_STORE: ThingId = 'x0'; // no thing ever has this number
/** People who belong together. Without a name it is a camp; without a store they have not woven a basket yet. All of its baskets and stores are one: see `storesOf`. */
export interface Town {
  id: TownId; name: string; land: LandId; at: Cell; store: ThingId; keeps: Keep[]; leader: PersonId | null; since: number; // `store` is the first of its stores, NO_STORE while there is none
}
/** People away together, for whatever reason. Who is in it is `Person.trip`; what is theirs is `Thing.trip`. */
export interface Trip {
  id: TripId; town: TownId; leader: PersonId | null; // where it began; who leads, null while nobody does
  land: LandId; at: Cell; // where it is going
  stage: 'meet' | 'walk' | 'stop' | 'there'; began: Tick;
  waits: 0 | 1; // while the game is closed: 1, it lives on to its next morning and then stands still until somebody is back; 0, it goes on
  n: Record<string, number | string>; // its part's own numbers
}
/** Something bad that has been seen. Step 0 is a sign, 1 is near, 2 does harm, 3 is the worst. */
export interface Sighting {
  id: Kind; land: LandId; at: Cell; town: TownId | null; step: 0 | 1 | 2 | 3; since: Tick; moved: Tick; say: Say;
}
export interface News { t: Tick; weight: 1 | 2 | 3; who: PersonId[]; at: Cell | null; land: LandId | null; say: Say; why?: Say }
/** The next step of the story, for one line and one mark on the page. Nothing in the rules waits for it. */
export interface Goal { say: Say; land: LandId; at: Cell; now?: 1 } // `now`: something begun, or that holds just now. It goes before the next place

/* ---- the log ---- */
/** One thing a player did, at one tick. `world/*` is the foundation's; the rest belong to the part before the slash. */
export type WorldEntry =
  | { k: 'world/be'; d: PersonId } | { k: 'world/walk'; d: number } // a heading, 0 is none
  | { k: 'world/go'; d: Cell | Cell[] } | { k: 'world/act'; d: Act } | { k: 'world/stop'; d: 0 }
  | { k: 'world/look'; d: LandId | null } // watching a land nobody is being controlled in
  | { k: 'world/survey'; d: Survey } | { k: 'world/away'; d: number }; // hours of the world to live without anybody, from u0 only
export interface PartEntry { k: Kind; d: unknown }
export type Entry = { t: Tick; by: PlayerId } & (WorldEntry | PartEntry);

export interface World {
  seed: number; t: Tick; away: Tick | null; // the tick somebody left, while the game is closed
  begun: Tick; // when the newest hour began, so that none is lived twice or left out
  far?: { at: Tick; spent: number; owed: number }; // what the hour of the far lands has cost so far, the one begun at `at`, and what the last tick took too much: see `share`
  next: number; // the next number for a new person, thing, town, squad or trip
  rules: Partial<Record<PartName, number>>;
  lands: Record<LandId, Land>; towns: Record<TownId, Town>; people: Record<PersonId, Person>;
  dead: { id: PersonId; name: string; day: number; how: Say }[];
  things: Record<ThingId, Thing>; squads: Record<SquadId, Squad>; trips: Record<TripId, Trip>;
  done: Record<string, number>; // work put into an unfinished act, hundredths of a tick
  looks: Partial<Record<PlayerId, LandId>>;
  sightings: Sighting[]; news: News[];
  slices: Partial<Record<PartName, unknown>>; // one each, plain JSON, whole numbers
}

/* ---- what a part may do to the world ---- */
type Some<T, K extends keyof T> = Partial<Pick<T, K>>;
export type Effect =
  | { do: 'thing'; kind: Kind; land: LandId; at: Cell; more?: Partial<Omit<Thing, 'id' | 'kind' | 'land' | 'at'>> } // a new one
  | { do: 'set'; id: ThingId; set: Some<Thing, 'at' | 'light' | 'beds' | 'way' | 'shut' | 'bars' | 'door' | 'town' | 'room' | 'n'> } // your own things only
  | { do: 'gone'; id: ThingId } // your own; what it held lies there as a heap
  | { do: 'burn'; id: ThingId; ticks: number; stays?: 1 } // anybody may feed anything that gives light. `stays`: a fire for the night is from now on one that is there in the morning
  | { do: 'goods'; at: ThingId | PersonId; what: Good; n: number } // below zero takes, as much as there is
  | { do: 'tool'; at: ThingId; put?: Made; take?: number } // a tool into a store, or the one with this number out of it
  | { do: 'pay'; at: ThingId | PersonId; cost: Goods; then: Effect[] } // all of it, or nothing happens
  | { do: 'fell'; land: LandId; tree: number }
  | { do: 'undone'; key: string } // work of your own kinds that was begun and is given up: next time it starts from nothing. `doneKey` gives its name
  | { do: 'hurt' | 'heal'; who: PersonId; n: number; how: Say }
  | { do: 'person'; who: PersonId; set: Some<Person, 'hunger' | 'ate' | 'toil' | 'fed' | 'hand' | 'belt' | 'kit' | 'wear' | 'back' | 'wetTo' | 'woke' | 'worn' | 'down' | 'traitPoints' | 'practice' | 'aim'> }
  | { do: 'move'; who: PersonId; land: LandId; at: Cell } // carried, floated, swept
  | { do: 'live'; who: PersonId; town: TownId } // belong there from now on
  | { do: 'stay'; who: PersonId; town: TownId | null } // live there for now and still belong to their own
  | { do: 'trip'; town: TownId; leader: PersonId; land: LandId; at: Cell; who: PersonId[] } // a new one. Whoever is in another one leaves it
  | { do: 'trip-set'; id: TripId; set: Some<Trip, 'leader' | 'land' | 'at' | 'stage' | 'waits' | 'n'> }
  | { do: 'trip-join'; id: TripId | null; who: PersonId } // null: out of the one they are in
  | { do: 'trip-end'; id: TripId } // everybody is out of it, and what was the trip's is the town's it began in
  | { do: 'own'; id: ThingId; trip: TripId | null } // a cart or a heap goes to a trip or back to its town, whoever made it
  | { do: 'plan'; who: PersonId; plan: Plan | null } // on somebody being controlled only from an entry of their own player
  | { do: 'deed'; who: PersonId; n: number; say: Say }
  | { do: 'join'; name: string; born: number; look: number; trait: Trait; land: LandId; at: Cell; town: TownId }
  | { do: 'leave' | 'die'; who: PersonId; how: Say } // what may happen while the game is closed is for each part to say, by `w.away`
  | { do: 'muster'; leader: PersonId; who: PersonId[]; order?: Order; wide?: number; over?: SquadId[] } // a new squad; whoever was in another leaves it. `over`: squads that go with it from now on
  | { do: 'squad'; id: SquadId; add?: PersonId[]; drop?: PersonId[]; leader?: PersonId; order?: Order; wide?: number; under?: SquadId | null }
  | { do: 'cross'; id: SquadId; land: LandId; at: Cell } // all of it over the edge into another land, and it waits there
  | { do: 'dismiss'; id: SquadId }
  | { do: 'found'; name: string; land: LandId; at: Cell; store: ThingId } // a name of '' is a camp, and NO_STORE one that has woven no basket
  | { do: 'town'; id: TownId; set: Some<Town, 'name' | 'keeps' | 'leader' | 'store' | 'at'> }
  | { do: 'sight'; id: Kind; land: LandId; at: Cell; town: TownId | null; say: Say } // a new one, always at step 0
  | { do: 'worse'; id: Kind } | { do: 'unsight'; id: Kind } // one step on, if the foundation allows it
  | { do: 'news'; weight: 1 | 2 | 3; who: PersonId[]; at: Cell | null; land: LandId | null; say: Say; why?: Say }
  | { do: 'ask'; k: Kind; d: unknown } // another part's entry, given as u0, at once
  | { do: 'slice'; value: unknown; still?: 1; path?: readonly string[]; stays?: 1; quiet?: 1 }; // your own, whole. `still`: nothing in it is another that `helps` goes by, so nobody's pace is worked out anew. `path`: only what lies there in it, one name after another; undefined takes it out, and with it whatever is empty then, unless `stays`: to see that nothing else is in there, all of it is gone over. `quiet`: nothing that is kept beside the world goes by it, so that is not worked out anew
/** Which parts may set a field of a person or a town. Nobody else does; they send `ask`. */
export const OWNERS: Record<string, readonly PartName[]> = {
  hunger: ['life'], ate: ['life'], toil: ['life'], fed: ['life'], down: ['life'], hand: ['hands', 'night', 'jobs', 'river', 'wolves', 'deer', 'family', 'homes', 'iron', 'trade'], belt: ['hands', 'jobs', 'river', 'wolves', 'deer', 'homes', 'iron', 'trade'], kit: ['hands', 'jobs', 'river', 'wolves', 'deer', 'homes', 'iron', 'trade'], wear: ['boar', 'wolves', 'jobs'], back: ['hands', 'work'],
  wetTo: ['river', 'bog', 'night'], woke: ['homes'], worn: ['homes'], squad: ['lead', 'trips'],
  traitPoints: ['traits'], practice: ['jobs'], aim: ['jobs'],
  name: ['homes', 'meadow'], store: ['life', 'homes'], at: ['life', 'homes'], keeps: ['work'], leader: ['chiefs'],
};

/* ---- a part ---- */
/** What an offer comes to, as far as the order of the buttons asks. `lift` picks goods up, `put` puts them into something, `lay` on the ground; `sleep` in a bed or by a fire; `light` gives light where it is dark; `pick` takes food from what grows there. */
export type Sort = 'lift' | 'put' | 'lay' | 'sleep' | 'light' | 'pick';
/** Something whoever is being controlled could do from where they stand: the mark, the button and the line. */
export interface Offer {
  act: Act; say: Say; cost?: Goods; whyNot?: Say;
  give?: { k: Kind; d: unknown }; // the button sends this entry and not `world/act`: lifting, putting down, sleeping
  make?: 'hands' | 'spot'; // it can be made anywhere from what they have: it is behind "Make" and not among the buttons. 'spot': where it goes is picked first, and `give` is sent with that cell as `at`. Missing: it is for whoever stands next to something
  is?: Sort; // said by its part, for the order of the buttons
  hurts?: 1; // it may cost health, and the button says how much: never the first one while anything harmless is offered
  uses?: Good; // it goes out of their arms, or off their cart, into something that stands there: a store, a barrel, a house that is being built
  rank?: number; // lower is shown first. 1 a person in need, 2 something at this very spot, 5 plain (left out), 8 anywhere at all, 10 only when nothing better is left
}
/** A piece of work a town could use, for people nobody is steering. The work part hands them out. */
export interface Task { id: string; town: TownId; why: Say; steps: Step[]; hands: number; rank: number; trade?: Job; tool?: Tool } // rank: lower is first; `tool`: only for somebody who has it with them
/** So many of a good, or a tool, that came to a holder or, below 0, went. What is only moved is there twice, first where it went. */
export interface Moved { at: Thing | Person; what: Good | Tool; n: number; made?: { level: number; left: number } }
export interface Part {
  name: PartName;
  version: number; // 0 is a stub. Raise it whenever the same log could give another world
  upgrade?(slice: unknown, from: number, w: World): unknown;
  offers?(w: World, who: Person): Offer[];
  tasks?(w: World, town: Town): Task[];
  land?(w: World, land: LandId): Effect[]; // once: when a land is first measured, or this part is new to a world that has it
  fits?(w: World, who: Person, k: Kind, at: Cell, d?: unknown): Say | null; // `d`: the offer's own `give.d`. May an offer with `make: 'spot'` go there? Null when it may, else why not
  ready?(w: World, who: Person, act: Act): boolean; // asked as the work ends. False keeps the work done and lets the person go
  done?(w: World, who: Person, act: Act): Effect[]; // the work an act needed is all there
  helps?(w: World, who: Person, kind: string): number; // how well they do this work, 100 is plain
  next?(w: World, who: Person): Plan | null; // somebody unsteered has nothing to do. Asked in NEXT order
  tick?(w: World, land: LandId): Effect[]; // every tick, near lands only
  hour?(w: World, land: LandId, near: boolean): Effect[]; // every hour, every land
  moved?(w: World, l: readonly Moved[], by: PartName | null): Effect[]; // whenever goods or tools have changed hands, whichever way: once for a step of somebody (`by` null), once for a whole list of effects of a part
  over?(w: World, land: LandId): Effect[]; // once more when every part has had its `hour`, for what has next to nothing to do: it does not count as a piece of the hour's end, so a far land goes through it at the pace it had
  dawn?(w: World, land: LandId): Effect[]; // at 6 every morning, before that hour's `hour`
  meets?(w: World, a: Squad, b: Squad, ticks: number): Effect[]; // two squads within reach of each other, one of them ordered to `meet`: once a second near, once an hour far
  played?(w: World, p: Person): Effect[]; // somebody has just begun to play them
  first?(w: World, land: LandId): readonly Person[]; // who lives an hour of a far land before all the others; nobody: in the order there is. The same list as long as it holds the same people
  goal?(w: World): Goal | null; // the story's next step, if it is this part's. Asked in STORY order
  entry?(w: World, e: PartEntry & { by: PlayerId; t: Tick }): Effect[]; // nonsense gives []
  things?: Record<string, { label: string }>; // each kind it makes, for the catalog check
  text?: Record<string, string>; // 'crossed': '{name} is over the river.'
}
/** Who is asked first what an idle person should do. */
export const NEXT: readonly PartName[] = ['night', 'life', 'homes', 'trade', 'trips', 'lead', 'work', 'hands'];
/** Whose step of the story comes first. */
export const STORY: readonly PartName[] = ['life', 'river', 'homes', 'boar', 'wolves', 'crag', 'bog', 'water', 'tower', 'meadow'];
```

## 4. What the foundation offers (`src/game/core.ts`)

```ts
export declare function roll(seed: number, what: string, where: string, when: number): number; // 0 to 2^32 - 1
export declare function pickOf(seed: number, what: string, where: string, when: number, n: number): number; // 0 to n - 1
export declare function hourOf(t: Tick): number; export declare function dayOf(t: Tick): number; export declare function isDark(t: Tick): boolean;
export declare function near(w: World): LandId[]; // empty while the game is closed
export declare function peopleOf(w: World, town?: string): readonly Person[]; export declare function peopleIn(w: World, land: LandId): readonly Person[];
export declare function steered(w: World): readonly Person[]; // whoever is being controlled, by any player
export declare function thingsOf(w: World, land?: LandId, kind?: string): readonly Thing[]; export declare function landsOf(w: World): LandId[];
export declare function cellOf(u: number, v: number): Cell; export declare function uOf(c: Cell): number; export declare function vOf(c: Cell): number;
export declare function apart2(a: Cell, b: Cell): number; // squared, in cells: 1 tile is 1.41 cells, 5 tiles squared is 50
export declare function unrun(s: string): string; export declare function run(s: string): string; // the survey's run lengths
export declare function openAt(w: World, land: LandId, c: Cell, mode?: Mode): number; // 0 shut, else pace in hundredths; Mode: 'foot' | 'cart' | 'beast'
export declare function cost(w: World, land: LandId, a: Cell, b: Cell, mode?: Mode): number; // hundredths of a tick; divide by 2000 for seconds
export declare function reach(w: World, land: LandId, a: Cell, b: Cell, mode?: Mode): boolean;
export declare function stand(w: World, land: LandId, c: Cell, mode?: Mode): Cell; // the nearest open cell on the same bank
export declare function sideOf(w: World, land: LandId, c: Cell): 'h' | 'f'; // which bank. Water counts with the bank it is nearest to
export declare function along(w: World, land: LandId, a: Cell, b: Cell, gone: number, mode?: Mode): Cell; // the last cell reached, that far into a walk
export declare function placeOf(w: World, p: Person): Cell; // where somebody is, in the middle of a walk or in the ranks of a squad too. Always ask this
export declare function whereIs(w: World, x: Thing): Cell; // where a thing is: a cart that is pulled is with its puller
export declare function litAt(w: World, land: LandId, c: Cell): boolean; // the one answer to "is it lit here"
export declare const HEAD: readonly (readonly [number, number])[]; // the 16 headings, u and v, out of 1024
export declare function gridOf(w: World, land: LandId): { ground: string }; // the ground's own letters, whatever stands on them
export declare const EDIBLE: readonly Good[]; export declare function feeds(g: Goods): number; // what can be eaten, plainest first; how many portions are in there. MEAL is two of them
export declare function loads(g: Goods): number; export declare function fills(g: Goods): number; // the room they take: water counts twice
export declare function bears(w: World, p: Person, what?: Good): number; // on themselves: hands 2, a sack 3, a backpack 4, a child 1; pulling, only a backpack
export declare function carries(w: World, p: Person, what?: Good): number; // that, and the room of what they pull
export declare function tables(w: World, p: Person, not?: (x: Thing) => boolean): Goods[]; // whose loads they may eat from where they are, first to last
export declare function byHand(w: World, p: Person, x: Cell, at: Cell): boolean; // within 3.4 cells, and on the same bank
export declare function still(w: World, p: Person): boolean; // on a trip with `waits`, closed, past its next morning: nothing passes for them
export declare function traitLevel(p: Person): Level; export declare function ranked(w: World, p: Person): boolean; // in the ranks of a squad
export declare function lineOf(w: World, land: LandId): [q: Squad, front: Squad | null][]; // the squads of a land, each with the one it walks behind
export declare function slotOf(w: World, q: Squad, who: PersonId): Cell; export declare function toll(w: World, q: Squad, n: number, what: string): PersonId[]; // on whom n blows fall
export declare function goalOf(w: World, parts: readonly Part[]): Goal | null; // the story's next step
export declare function doneKey(p: Person, a: Act): string; // where half-done work is kept in World.done
export declare function awayBegin(w: World, bag: Bag): void; export declare function awayOn(w: World, hours: number, bag: Bag): void; export declare function awayEnd(w: World): void; export declare function isGrown(w: World, p: Person): boolean;
export declare function paceOf(w: World, p: Person, what: 'walk' | 'work', lit: boolean): number;
export declare function offersOf(w: World, p: Person, parts: readonly Part[]): Offer[]; // for the page, and to check an act that was asked for
export declare function apply(w: World, part: PartName, list: readonly Effect[], bag: Bag): void;
export declare function live(w: World, log: readonly Entry[], to: Tick, parts: readonly Part[], bag?: Bag): Bag; // changes w
export declare function newWorld(seed: number, parts?: readonly Part[]): World;
export declare function checksum(w: World): number; export declare function forget(w: World): void; // forget: for the checks
export interface Bag { by?: PlayerId; parts: readonly Part[]; refused: { part: PartName; e: Effect; why: string }[]; flow: Record<string, number> }
```

`flow` counts every load and every head that came into the world or left it. A check adds it up against what is there.
`take` and `put` move what is there from one place to another, so they are not in it.

**New names:** a new thing, person, town, squad or trip gets the next number, `w.next`, in the order the effects are applied, and an effect that is refused uses none. So a part that makes a store and founds a town on it in one list can work the names out: the first is `` `x${w.next}` ``, the second `` `t${w.next + 1}` ``.

**Work.** An `Act` says how many ticks one rested pair of hands needs. What is done is kept in `World.done` under the land, the kind and what it is
done to; of an `own` act under who, the kind and `data`, so a step to one side loses nothing, and it goes when they do. Four people on one house make it four times as fast, and a house left half built stays half built. When the work is all there:

1. The part's `ready` is asked, if it has one. **False: what was done stays done**, and the person goes and does something else. That is how a raft waits for its last log.
2. The step ends for everybody who was at it, and `done` is called once, for whoever finished it.
3. **A `done` must look again at whether it still makes sense**: is the tree still standing, is the wood still there.

`own: 1` on an act means everybody does their own of it: tying a torch, foraging, carrying somebody. Without it two people on one cell would share.
`pay` takes from one holder. When goods come from several, `ready` adds them all up first and `done` returns one `goods` for each.

**What a button sends.** Usually `world/act` with the offer's act. An offer with `give` sends that entry to its part instead, and its `act`, with `need: 0`, only says what and where it is, and is never done; the part answers with effects, and there it may give a `plan`
to the person of the player who sent it. So lifting is a plan with one `take`, putting down a `put`, hitching a `hitch`, sleeping a `sleep`. Which of the offers the page shows, and in what order, is said by `shown` in `src/game/order.ts`; the rest is behind "More", and what can be made anywhere behind "Make".

**Sleep** is a step that ends at 6, for everybody. Each part's `dawn` runs just before that and can still see who slept, and where.

**A part's places** are laid by its `land`, which is called once: when a land's survey is entered, or when a world that already has the land meets the part for the first time. Not in `hour`, and not by looking whether a slice is empty.

**Ground.** A cell is open, shut, or opened by a `Thing.way`. The little obstacle between the first two is `;`, open on foot at 50 of 100 and shut to carts, unless it is the river, and then it is the shallows. Deep water, the narrows and the edge are shut from the start. The shallows are open on foot from the first day at 70 of 100. Woods are open on foot and shut to carts. The survey does not mark bog or rock: the parts that need them shut some cells with a thing's `shut`, and open a way with another's `way`.
Whatever changes a `way`, a `shut` or a `bars` first stands everybody who is walking there where they have got to, then raises the land's `stamp`, and paths are worked out again. A `shut` always beats a `way`; of several ways over one cell the fastest holds. **`bars`** are the gates of a fence: no animal gets through, whatever way leads there, and people and carts go as if nothing stood there. Whoever stands in a cell that is shut now steps out of it. **A house** has its walls in `shut` and the cell before its door in `door`: whoever is sent to its `at` or to any of its walls goes to the door, because `stand` answers with it, and with it every walk, every cost and every `reach`. So nobody has to know that the middle of a house cannot be stood on. The two outermost rings of cells are `#`: that is the edge of the land, and nobody passes it.

### Pace

100 is full pace. Each line that holds is multiplied on.

| | Walking | Working |
| --- | --- | --- |
| Something in the arms | 75 | |
| Adventurous, by level | 110 to 120 | |
| Dark, and no light on them | 60 | 40 |
| Dark, in light | 90 | 80 |
| Worn, or health 6 or less | 85 | 70 |
| Hunger 1, 2, 3, 4. The hardy | 85, 70, 55, 40. The hardy 95, 85, 70, 55 | the same |
| The cell's own | shallows 70, a trunk 80, the little obstacle 50, a dirt road 125, a stone one 150 | |

A job or a tool works through `helps`, between 50 and 250 altogether. Full pace is 637 grains a tick by hand and 643 hundredths of a tick for one cell by plan: 2.2 tiles a second.

### Walking, plans, ticks and hours

All of it is in [the core](core.md). What a builder has to know:

- A **field** says how long it takes from everywhere to one cell. It is worked out outwards and only as far as somebody has asked, about a millisecond for a whole land at most (**measured**), and the last 150 are kept for each land, 700 for a near one, so that 500 people can each be on a way of their own.
- A **held heading** is one entry when it changes, not one a tick. The page reads `p.u` and `p.v` and draws between two ticks. Tapping again and again is no faster than tapping once.
- **Order within a tick:** the hour if one begins, then the entries, then people by number, then the squads walk and those that have reached each other meet, then each part's `tick`. Last come the far lands' few people. **Within an hour of one land:** its people live the hour that is over, its squads march it, then each part's `dawn` if it is 6, then everybody wakes, then each part's `hour`.
- **Within reach:** `take`, `put` and `hitch` do nothing over 3.4 cells away or on the other bank (`byHand`). Whoever offers them asks the same. A child hitches nothing.
- **An absence** is one entry of whole hours by `u0`. The first runs only to the next full hour. It ends its tick. At most 480 days, whatever a broken clock asks for.
- **The first copy:** `newSave` before the opening entries, live them, `put`, then `pack` at once, before anything is stored. A tail with a survey in it is not lived when opening.
- **A slice may be read before it was ever given**: treat a missing one as its first value.
- **Needs first, then the job.** `NEXT` asks for safety, food, a bed and whoever leads before it asks `work`, and `work` gives what the town is short of, then their own job's task, then anything left.
- **A long absence can be shown passing:** `awayBegin`, then `awayOn` for a day between two frames, then `awayEnd`. The world is the same as from the one entry, and the entry is what is written.
- **After an absence nobody is steered.** The page packs at once, remembers who it was, and writes `world/be` for them, or for the lowest-numbered grown person who can walk, if they are gone or down.

### Who is steered

- `world/be` moves a player's control to any grown person who is not down and whom nobody else steers. **The one left behind finishes what they were told to do**, then thinks for themselves: see `NEXT`. The new one goes on with a piece of work they were at, and stops if they were walking.
- If the person being steered dies, control goes to the nearest grown person in the same land who can walk, else the lowest number in any land. If nobody is left, the houses and paths stay as ruins and `life` lets new people come.
- `world/look` watches a land without being anybody in it. It is an entry, because it decides what is near.
- **Several players later:** every entry has `by`, `by` on a person says who steers them, and `near` is the lands of all of them together. Nothing more is built.

### Squads

A **squad** is a leader and the people who follow: one companion in the woods, or sixty in a line. It is kept in `World.squads`, and it walks as one.

- **One order**, one path, one pace, which is the slowest one's. `follow` is behind the leader, wherever they go. `go` and `hold` are for the whole squad. `work` sends everybody in the ranks to one act, each by their own plan, and back. `meet` walks to another squad and stops within 4 cells of it.
- **In the ranks** is whoever has no plan of their own, is not down and is not being steered. Nothing is worked out for them each tick: `placeOf` gives their place from the squad's `trail`, rows of `wide` behind the head along the way it came. Where the ground is shut they close in, and more than eight on slow ground go at half pace. A squad whose leader pulls a cart goes only where a cart can.
- **Everybody in it stays a person**, with a name, a load and a health, and can be controlled. They step out of the ranks, walk by hand, and walk back to their place when control leaves. If the leader is being controlled, the squad follows them until control leaves; then the order it had holds.
- When the head is carried off, by a raft or by the water, nobody is carried along with it. Whoever was in the ranks goes after it on their own feet, by whatever way is open, and waits where there is none.
- Who falls, leaves or goes to another land is out of it. The next in line leads. One person alone is no squad.
- **Two squads that have met** are given to every part's `meets(w, a, b, ticks)`, once a second near and once an hour far. The part says in whole numbers what each side does to the other, and `toll` says on whom it falls, the front two rows first. The core knows no more of fighting than that.
- **Groups inside groups:** `under` names the squad another one goes with, as deep as wanted, never round in a ring. With the order `follow` it walks behind it; those under one squad come one behind another, by number, each with its own behind it. Ordered to `go`, the whole line walks at the pace of its slowest. So a leader of leaders gives one order, and hundreds go. Somebody can lead other squads with nobody else in their own. When a squad is dismissed, those under it go with the one above.
- **`camp`** takes everybody out of the ranks without taking them out of the squad: each does what `next` says, sleeps, eats, gathers or walks by a plan of their own, over the edge of a land too. With the next order the line forms again behind the leader; whoever pulls a cart or is in another land by then is out of it.
- **`cross`** puts a squad over the edge into another land, whole: the ranks, and anybody unsteered within 8 cells of the leader.
- **A leader nobody steers**, with `follow` and no squad in front, or with `work`, is asked by `next` like anybody else, and the ranks come after them. With `go`, `hold` or `meet` the order walks them.
- Whoever takes the shaft of a cart steps out of the squad, unless they lead: carts need a way of their own. A leader who pulls keeps their squad, which then goes only where a cart can. On a trip, `trips` sends the others with carts after the leader; without that part they are walked by hand.
- Only the `lead` and `trips` parts may send `muster`, `squad`, `dismiss` and `cross`. Another part sends `lead` an `ask`.
- Telling many: an order goes to a leader, a squad or a town (`Town.keeps`, `Town.leader`), never to people one by one.

### Away from home: whose food, whose store, whose people

`Person.town` is where somebody belongs, `stays` the town they live in for now, `trip` who they are away with, `squad` who they walk with. None of them says more than that.

- **A store, a heap or a cart belongs to a town (`town`), to a trip (`trip`), or to nobody.** With both, the trip has it now and the town gets it back when the trip is over. `own` says which, for a thing of any part.
- **A meal is eaten where somebody is.** `tables(w, p)` lists the loads they may eat from, first to last: a store within 14 cells on their bank (of the town they stay in, of their own, of any other), what stands or rolls and is their trip's, any heap or cart of theirs or of nobody's right beside them, their own arms, the arms of the others on the trip. A city's pile is none of them. Nothing is ever eaten from afar.
- **`Person.ate`** is the last day they had a meal. Somebody who is out at dawn eats when they next stand by food, looked at once an hour. `life` has the rules.
- **A trip** is a record of the foundation, because eating, sleeping, work and the save all ask about it. Until `trips` lands nobody begins one. Whether one can begin, be joined or end while the game is closed is for `trips` to say.
- **While the game is closed** a trip with `waits: 1` lives on to its next morning, and then nothing passes for its people until somebody is back (`still`): they do not eat, walk or wake, and the days are not counted against them. Parts skip them in `dawn` and `hour` by asking `still`. It is one switch on the trip, 1 to begin with, which `trips` can set by `trip-set`; with 0 the trip goes on like everybody else.

### Carrying

| | Loads | Its price |
| --- | --- | --- |
| Hands | 2 | |
| Sack, `hand: 'sack'` | 3 | Both hands: no torch. A spear or a bow is on the belt, and can be used while the arms are not full |
| Backpack, `back: 'pack'` | 4 | Hides. The hands stay free |
| Cart, `pulls` | 8, and a backpack's 4 | Much wood. No thick woods, no cliffs, no shallows, no trunk. Both hands on the shaft, so arms hold nothing. A torch hangs on it. The puller is hungrier |

These are totals, not sums. Water is carried by hand or with a yoke, whatever is on the back. Whoever puts a sack down or takes a shaft with more than then fits keeps food longest, and of that what feeds most; the rest goes into the cart, else on the ground (`spill`). `toil` counts the ticks somebody has pulled while moving; `life` turns it into food.

### What can be eaten

`FEEDS` is the one table: how many portions a load of each good is. `food` is 2 and `meat` 3, and a **meal**, what one person eats in a day, is 2. So a load of food is one day and two loads of meat are three.
Whatever looks for something to eat, shares it, counts it or shows it asks `feeds` and `EDIBLE`, never for `food` by name. What is left of a load after a meal stays with whoever ate it (`Person.fed`) and is the beginning of their next one. A town's keep of `food` is counted in meals of anything that can be eaten.
Shown is what is there and what is eaten in a day. Nowhere is it said how long it lasts.

### Tools and buttons (`src/game/having.ts`, `src/game/order.ts`)

- **A tool they have with them is enough**, in the hand or on the belt (`has`, `armed`). Full arms cannot use it (`full`, `wields`): the offer stays, with `hands/full`. Whoever nobody steers lays the load down and does it (`frees`). A tool that is new goes into a free hand, else on the belt (`takes`).
- **What is missing** is said with the same words by every part: `needs` and `lack`. `lack` is for what has to be in the arms, and says whether it lies near.
- **What can be made anywhere** has `make`. For `'spot'` the part has `fits`, and its `entry` takes `{ at }`: `standBy` finds where to stand, `goAnd` makes the steps. Without `at` it is their own cell or the ground before them.
- **`Offer.is`** says what an offer comes to, where the order asks for it: picking up, putting into something, laying down, sleeping, light, picking food. The part sets it. The order knows no kind and no part by its name.
- **`Offer.hurts`** marks what may cost health. The button says how much, and it is never the first one while anything harmless can be pressed.
- **`offersOf` gives everything**, by rank. `shown(w, p, offers, last)` picks the buttons out of it and says in which order, once for all parts: danger, somebody in need, a bed in the dark, light, then what follows from the last act, then the ranks. A part never sorts, and gives `rank` only against its own kind of thing. `last` is what was pressed and done last, by the same words, or 'work', and null once they have walked on.

### The story's next step

Each part may answer `goal` with one step: a line, a land and a cell. `goalOf` takes the first in `STORY` order, one that says `now` before the others: something that was begun, or that holds just now. The line says what can be done and not only what is so, and the page shows the line and a mark at the place, near and from far off. **Nothing waits for it.** No rule reads it, nothing is locked behind it, and anybody can build beside it for as long as they like. A part that has no step left answers null.

### Traits, jobs and levels

One trait each, for life, set by whoever sends `join`. Its level comes from `traitPoints`. The core knows three things of them: the adventurous walk faster and lose 1 more by every hurt, and hunger slows the hardy less. A skill is a different thing: it has levels too, 1 to 10, from `practice`, and one of them can be their profession, `aim`, which only the player sets. The core counts `Person.today`, the ticks at each job since dawn, from `Act.trade` and `Plan.trade`, or what an act is `worth` when it is finished, and clears it after dawn. The `traits` and `jobs` parts do the rest. Until `jobs` lands everybody counts as level 5 in everything and what they make is sound.

### Danger

```ts
export declare function mayWorsen(w: World, id: string): boolean; // never step 4, never twice in 12 hours
```

A part adds a sighting with `sight`, always at step 0, and asks for `worse`. The picture shows every step. Nothing starts at its worst and nothing moves twice in 12 hours, open or closed.
What else holds while the game is closed, each part answers for itself. The first step also waits 12 hours after `sight`, so a sign and a harm never fall in one night.

## 5. The log and the save (`src/game/save.ts`)

**What the log holds:** every change of a held heading, every tap to walk, every act, order and switch, and every absence as one line. **What it does not:** the camera, menus, and anything a person does by themselves.

```ts
export interface Save { // small: written every few seconds
  format: 1; id: string; dev: string; // names the page makes up once: for the world (1 to 12 small letters and digits), and for this device
  seed: number; rules: Partial<Record<PartName, number>>;
  copies: { slot: 0 | 1 | 2; t: Tick; sum: number }[]; // the last three, newest last
  t: Tick; // how far the world has been lived; the log alone does not say
  tail: string; last: Tick; // the log since the newest copy, and the tick of its last entry
  old: { n: number; from: Tick; log: string }; // the piece of the older log that is being filled. Never needed to open
  closedAt: number | null; // real milliseconds, for the page only
}
export type Texts = [name: string, text: string][]; // hand these to `PhoneBridge.save`, one after the other, in this order
export interface Written { save: Save; texts: Texts }
export type Opened = { ok: true; world: World; save: Save; texts: Texts; lost: number } | { ok: false; why: 'newer' | 'damaged' }; // lost: ticks an older copy had to give up
export declare function newSave(id: string, dev: string, w: World): Written;
export declare function put(s: Save, w: World, fresh: readonly Entry[]): Written; // every 5 seconds, after every act, when hidden. Only entries that have been lived
export declare function pack(s: Save, w: World): Written; // a full copy, below
export declare function open(text: string, slots: readonly (string | null)[], parts: readonly Part[]): Opened; // never throws. The save it gives back is the one to go on with
export declare function worldText(w: World): string; export declare function worldFrom(text: string): World;
export declare function awayHours(t: Tick, closedAt: number, now: number): number;
```

**A world is a few texts**, named for `PhoneBridge.save`: `<id>` is the small one, `<id>-0` to `<id>-2` are the copies and take turns, `<id>-log-<n>` are pieces of the older log. The small one is always written last, so a machine that stops halfway leaves two whole copies. Of a person only what is not plain is written.
**When a copy is taken:** when hidden, before and after an absence, after a new land, and in play from 1,200 ticks on at the first moment nobody holds a heading, by 3,600 at the latest: with 5,000 people it takes long enough to be felt.

**How the two share the work.** The newest copy is the truth and the tail is what came after. A game that was hidden first has no tail and opens as it is; after a crash up to three minutes are lived again. The log pieces are how a world can be lived again from its first day, by the same rules, and it is never needed to open.

**What is exactly repeatable:** the same log from the same start, by the same rule versions, gives the same checksum on every machine. After a rule changes, the copy is right and the old log is only a record. So a save from every released version is kept and must open.

| Ten hours of steering by hand, two people (**measured** in the first trial) | Usual thumb | Restless thumb | Tapping |
| --- | --- | --- | --- |
| Changes written | 50,000 | 229,000 | 4,500 |
| The whole log, packed | 128 KB | 472 KB | 76 KB |
| The same, zipped | 28 KB | 45 KB | 10 KB |
| One full copy | 35 KB | 34 KB | 33 KB |
| Opening, here | 21 ms | 13 ms | 19 ms |

| The world of 5,000 people (**measured**, here) | |
| --- | --- |
| One copy | 1.7 MB, 0.2 zipped, written in 15 to 24 ms |
| Opening with nothing to relive | 25 ms |
| Opening with a full minute to relive | 0.5 s |

**A phone was not tried.** The same work with this machine's processor slowed four to six times is the guess for one.
Making and painting the valley takes longer than that and is what a player will wait for.

**The faults this ends.** Walks are not cut off at a number of entries: a tail is packed every one to three minutes. A short text cannot ask for a long life: `decode` refuses an entry at `s.t` or past it, a tail longer than ten minutes is not lived at all, and neither is one with an absence in it, because the page packs right after. Every survey is looked over before it is used. `closedAt` is set with every small text and not only when hidden, so an absence that has been lived is never lived twice; while one is being lived nothing is stored. The game is never opened from an address.

## 6. The page and the machine

### Where the rules end and drawing begins

`src/game/core.ts`, `save.ts`, `offers.ts` and every `rules.ts` run without a page. They import nothing from `page/`, `src/art*.ts`, `src/scene.ts` or `src/light.ts`, and hold no pixels, colours or frames.
The page reads the world and makes one `Frame` out of it: lists of stamps and lights. A `Stage` draws it. The first one is a canvas. If drawing moves to the graphics chip, one more file answers `Stage`, and no rule, painter or panel changes.
An art function that takes a `ctx` is used inside `Pic.draw`, once for each key, and never each frame.

`src/game/page/types.ts`:

```ts
import type { ComponentType } from 'react';
import type { Ctx } from '../../art.ts';
import type { PersonState } from '../../art-people.ts';
import type { Cam } from '../../camera.ts';
import type { Season } from '../../daytype.ts';
import type { Light } from '../../light.ts';
import type { GenesisMap } from '../../types.ts';
import type { Cell, Goal, Kind, LandId, Offer, Person, PersonId, Say, SquadId, Thing, ThingId, TownId, World, WorldEntry } from '../types.ts';

/* ---- what the page tells whatever draws: nothing else crosses over ---- */
/** A picture that is drawn once and stamped from then on. The key says everything the picture depends on, frame of the walk and all. */
export interface Pic { key: string; w: number; h: number; ax: number; ay: number; draw(ctx: Ctx, x: number, y: number): void } // whole pixels; ax, ay: its foot
export interface Stamp { pic: Pic; x: number; y: number; foot?: number; flip?: 1; fade?: number } // world pixels, the picture's foot. `foot`: sorted by this and not by y
export interface Frame {
  cam: Cam; land: LandId; hour: number; dark: number; clock: number; // dark 0 to 1, as in `View`; seconds, for flames and water
  flat: Stamp[]; standing: Stamp[]; // on the ground, under everybody; sorted by their feet with the trees
  lights: Light[]; shine: Stamp[]; // over the dark: flames, eyes, panes, the marker
}
export interface Stage { // `stage-canvas.ts` now. Another one, for the graphics chip, has only this to answer
  size(vw: number, vh: number, dpr: number): void;
  land(id: LandId, map: GenesisMap, felled: readonly number[], season?: Season): void; // the valley's own picture, when it is new, a tree is gone or the season turns
  show(f: Frame): void; close(): void;
}

/* ---- what a painter is handed, and gives ---- */
/** How much is drawn: people and all; people as simple figures; towns, their lights, roads and a banner for each squad on the move. */
export type Reach = 'close' | 'middle' | 'wide';
export interface View {
  w: Readonly<World>; land: LandId; me: Person | null; // whoever is being controlled
  reach: Reach; shown: readonly Person[]; // the people on the screen, nearest the middle first. Nobody else is worth a look
  things: readonly Thing[]; // what stands on the screen
  at(c: Cell): { gx: number; gy: number }; // the middle of a cell, in tile space
  where(p: Person): { gx: number; gy: number }; // smooth between two ticks, and in the ranks of a squad
  how(p: Person): PersonState; // look, facing and step as the page has them, before any painter adds to it
  map: Readonly<GenesisMap>; // the drawn land, for pictures only
  clock: number; dark: number; // 0 at 17:30, 1 from 19 to 5, 0 at 6:30, straight between. The rules know only dark or not
}
/** Where the page puts somebody, in pixels, and whether at all: `hide` when a boat draws its own crew. `small` draws a child, 1 the smaller.
 * `over` is painted on top of them in the same picture, in front of their chest or on their hat: something in the arms, a feather. */
export interface Shift { lift?: number; dx?: number; dy?: number; hide?: boolean; small?: 1 | 2; over?: { key: string; draw(ctx: Ctx, x: number, y: number, s: PersonState): void } }
export interface Painter { // `paint.ts` of each part exports `painters`
  kinds: readonly Kind[]; // the kinds of thing it draws
  things?(v: View, x: Thing): Stamp[]; // standing things
  ground?(v: View): Stamp[]; // lies flat, under everybody and every tree
  shine?(v: View): Stamp[];
  person?(v: View, p: Person): Partial<PersonState> & Shift; // what it adds to how somebody is drawn: wading, a torch, asleep. For `close` only
  lights?(v: View): Light[]; // beyond those the page makes from `Thing.light` and torches
}
export interface PanelProps {
  v: View; offers: Offer[]; goal: Goal | null; picked: PersonId | ThingId | TownId | SquadId | null;
  give(k: Kind | WorldEntry['k'], d: unknown): void; pick(id: PanelProps['picked']): void; words(s: Say): string;
  Picture: ComponentType<{ pic: Pic; scale: number }>; // a picture inside a panel, painted by the page
}
export interface Panel { slot: 'line' | 'card' | 'town' | 'whole'; Show: ComponentType<PanelProps>; css: string } // `panel.tsx` exports `panels`
export interface Sheet { title: string; kinds: readonly Kind[]; note: string; Show: ComponentType } // `sheet.tsx` exports `sheets`, for /catalog
```

### Two views

**Close:** from above, following whoever is being controlled. **Wide:** the whole land, as the homepage opens. It is one camera and one ladder of zooms between them, and both are there from the first playable. There is no map screen.

| | Rungs of the ladder | What is drawn |
| --- | --- | --- |
| `close` | From one below `walkZoom` up | Everybody on the screen, in full up to `FULL_PEOPLE`, the ones nearest the middle first. Past that number the rest are simple figures. **Nobody is left out** |
| `middle` | Whatever is between | Everybody as a simple figure: one of 24 coats, two frames, no gear |
| `wide` | The lowest, `ladder(l)[0]`, whatever its zoom is on this screen | Towns, larger for more people, and their name. Their lights at night, one for a town. Roads: every `Thing.way`, and a worn line between two towns of the land by the way `along` gives. A small banner for each squad on the move. No people, but for the marker, and a mark for each of the first two until they have met |

A screen with only two rungs between them has no `middle`.

- From the wide view a tap on a town, a place or a banner takes the camera there and comes down to `close`. It changes nothing in the world, but for `world/look` when it is another land. A tap on a person there, then **Be them**, is `world/be`. Out again is one button, or the zoom.
- `FULL_PEOPLE` is one number in `src/game/page/settings.ts`. It is 200 until `claude/genesis-battle-test` has been run on a phone, and then it is what that says. Beside it stands `SHARP_MOST`, 2: at most that many canvas pixels to a CSS pixel. The numbers behind both are in [the floor](parts/floor.md).
- In a crowd people share pictures: a simple figure is one of 48 stamps, and somebody drawn in full is a `Pic` keyed by look, frame and what they hold. The 25 nearest the middle, and whoever is steered, in one of the first two or picked, have their own look; the rest of `FULL_PEOPLE` share 24. A squad is lit by one light, never by a torch a head.
- When there is more than one land, one more step out shows them side by side. That is the `lands` part's.

A panel's `give('world/survey', d)` is written by `u0`, and the page packs after it. A land is drawn from `wildMap(generateMap(landSeed(seed, land)), survey)`.

### One camera

The camera, the zoom steps, the following and the thumb pad are in `src/TheGenesis.tsx` and nowhere else. The floor moves them, unchanged, to `src/camera.ts` and `src/WalkPad.tsx`, and both `TheGenesis.tsx` and the game use them. The homepage, `/play` and every archived day stay the same to the pixel.

```ts
export interface Cam { zoom: number; cx: number; cy: number } // CSS pixels to a world pixel; the world pixel at the top left
export interface Box { x0: number; y0: number; x1: number; y1: number } // world pixels
/** The screen in CSS pixels, what the widest view fits, and how far the camera may go. */
export interface Lens { vw: number; vh: number; dpr: number; fit: Box; edge: Box }
/** Where somebody is kept on the screen: how far from the middle now, and the look ahead it eases to. */
export interface Hold { ox: number; oy: number; lx: number; ly: number; held: boolean }
export declare const LEAD_X: number; export declare const LEAD_Y: number;
export declare function snapZoom(l: Lens, z: number): number;
export declare function ladder(l: Lens): number[]; // the widest view, then the steps
export declare function fitCam(l: Lens): Cam;
export declare function clampCam(l: Lens, c: Cam): Cam; // changes c, as it does today
export declare function walkZoom(l: Lens): number;
export declare function stepZoom(l: Lens, c: Cam, dir: 1 | -1, px: number, py: number): Cam; // about a point of the screen
export declare function pan(l: Lens, c: Cam, dx: number, dy: number): void;
export declare function centre(l: Lens, c: Cam, x: number, y: number): void; // cut to a world point
/** One frame of following. `x`, `y`: their feet, rounded to world pixels. `ahead`: the way they walk, or null when they stand. True when the camera moved. */
export declare function follow(l: Lens, c: Cam, h: Hold, x: number, y: number, ahead: readonly [number, number] | null, dt: number, still: boolean): boolean;
// src/WalkPad.tsx: the pad as it is, but the caller says what a direction is worth: `maskToward` for /play, `headToward` for the game
export declare function WalkPad(p: { headingRef: { current: number }; onStart(): void; toward(x: number, y: number): number }): unknown;
```

### The machine

**`src/phone-bridge.ts` is the whole of it**, from `claude/genesis-phone-app`: `connectPhone()` gives `PhoneBridge`, in the app and in a browser alike. The page has no other way to save, load or report.

| The page | Calls |
| --- | --- |
| After the first frame is drawn | `started()` |
| Saving | `save(name, text)` for each of the `Texts`, waiting for each. If one is refused, the page says that it did not fit and keeps the last good save |
| Opening | `load(id)`, then `load` for the three copies, then `open`. If that says `newer`, the same again with the newest of `others` that opens |
| Which worlds there are | The save named `worlds`: `{ id, name, when }[]` as JSON |
| `onHandover` | `log`: the small text. `state`: the newest copy |
| `onLeaving` | `pack` and save |

The app sees to new versions of the game; the page does not look for any. The one clock is `Date.now` in `src/game/page/clock.ts`, and a check hands in its own. A new world's seed is made there too, from `crypto.getRandomValues`: **every new game is a new valley**.

**The light the page draws and the light the rules use come from one number.** A `Thing.light.r` of r cells is an ellipse `16 * r` pixels to each side and `8 * r` up and down. The page draws its pool with radius `35 * r` and a squash of a half, so that half the brightness is left at that edge. `src/light.ts` squashes by 0.64 today; wave 0 lets a `Light` say otherwise.

## 7. The parts

**A part owns** `src/game/parts/<name>/` and `scripts/game/<name>.check.mjs`, its slice, every kind that begins with its name, and nothing else:

| File | What is in it |
| --- | --- |
| `rules.ts` | `export const part: Part` and `export const offers`. Pure |
| `words.ts` | `text`, the lines its `Say`s point at |
| `art.ts` | New pictures, made with `PAL`, `rect`, `poly`, `makeSprite` from `src/art.ts` |
| `paint.ts` | `painters` |
| `panel.tsx` | `panels`, if it has any |
| `sheet.tsx` | `sheets`, with the coverage note |

**Files two parts would have fought over** are all written in wave 0 and then belong to nobody: `package.json`, `tsup.config.ts`, the lists `src/game/parts/all.ts`, `painters.ts`, `panels.ts` and `sheets.ts` (every part is in them from the first day, as a stub at version 0; a version above 0 is what turns a part on), `src/game/offers.ts`, `src/Catalog.tsx`, `src/scene.ts`, `src/camera.ts`, `src/WalkPad.tsx`, `src/phone-bridge.ts`, `src/art*.ts`, `src/light.ts`, `src/game/page/`, `README.md` and `CLAUDE.md`. A part that needs one of them changed asks for it, and it is made as one change with nothing else in it.

**What a part may read:** the `World`, everything in section 4, the offers below, and `founderNames` from `src/names.ts`. `work` alone also reads every part's `tasks`, through `parts/all.ts`. It imports them from `src/game/offers.ts` and never from another part's folder. Until a part lands, its offers give the plain answer on the right.

```ts
export interface Offers { // src/game/offers.ts                                        // plain answer
  life: { eats(w: World, town: TownId): number; met(w: World): boolean; storeOf(w: World, who: PersonId): ThingId }; // meals a day; have the first two met; where somebody carries to, of the town they stay in // one for each person there; true; that town's store
  river: { crossings(w: World, land: LandId): Thing[] }; // ways over that stand       // none
  night: { fireBy(w: World, land: LandId, c: Cell): Thing | null; lasts(w: World, who: PersonId, fire: Thing): boolean }; // lit, to sleep by; does it burn until an hour before morning, with the wood that lies near // the nearest light of 7 cells or more within 40
  homes: { beds(w: World, town: TownId): number; bedless(w: World, town: TownId): number; asleep(w: World, who: PersonId): boolean; atWork(w: World, town: TownId): readonly Thing[] }; // beds counted off Thing.beds; is their first step `sleep`; every mark of the town
  work: { lacks(w: World, town: TownId): Goods; spare(w: World, town: TownId): Goods; can(w: World, town: TownId, what: Good): boolean }; // read off Town.keeps and the store; true
  lead: { mayLead(w: World, who: PersonId): boolean; room(w: World, who: PersonId): boolean; keepsUp(w: World, who: PersonId): boolean; most(w: World, who: PersonId): number }; // false; false; false; 1. room: can one more go with them; most: how many can; keepsUp: do not send them to bed. Who follows whom is in World.squads
  boar: { minds(w: World, land: LandId, c: Cell): boolean; before(w: World, land: LandId, from: Cell, to: Cell): Cell; round(w: World, land: LandId, from: Cell, to: Cell, mode?: Mode): Cell[] | null; eats(w: World, land: LandId, at: Cell): boolean }; // is this his ground; the cells to go by, null when no way leads round it     // false; [to]; false
  wolves: { roam(w: World, land: LandId): boolean }; // are there any left to fear     // false
  away: { marks(w: World, town: TownId): { roof: boolean; nights: number; closed: boolean }; says(w: World, town: TownId): 'holds' | 'hurt' | 'falls' }; // all well; 'holds'
  food: { fields(w: World, town: TownId): Thing[] }; // none
  traits: { level(w: World, who: PersonId): Level; again(w: World, who: PersonId): boolean }; // read off traitPoints
  trips: { crew(w: World, trip: TripId): readonly Person[]; food(w: World, trip: TripId): { has: number; day: number }; weather(w: World, land: LandId, t: Tick): 'fair' | 'rain' | 'wind' | 'cold'; slept(w: World, who: PersonId): { worn: boolean; health: number } | null }; // whoever has that `trip`; what they carry and what they eat in a day, in meals; 'fair'; null: homes' own table holds
  jobs: { level(w: World, who: PersonId, job: Job): Level; is(w: World, who: PersonId, job: Job): boolean; profession(w: World, who: PersonId): Job | null; jobOf(w: World, who: PersonId): Job | null; asked(w: World, who: PersonId): boolean; makes(w: World, who: PersonId, kind: Kind): Grade | null }; // 5, true, null, null, false, 'sound'. makes: null is "cannot"
}
export declare const offers: Offers;
```

`offers.ts` is written so that a part's own `offers` replace the plain ones when its version is above 0. It looks the parts up when it is asked, never while loading, because they import it.

**The parts, their order and their briefs** are in [the build plan](build.md).

## 8. Changing the foundation later

1. A part asks and does not do it. The foundation is changed in a change with nothing else in it.
2. Add, never alter: a new effect, a new field with a plain value for old worlds, a new offer with a safe answer. New names go at the end of a list.
3. Whatever could make the same log give another world raises a version and brings an `upgrade`.
4. The laws are run before and after, and a kept save from every released version must open.

## 9. The laws (`scripts/game/laws.mjs`)

| Law | Fails when |
| --- | --- |
| Same log, same world, in Node and in Chromium | Any difference in the checksum |
| A copy at any moment and the rest of the log | Any difference from the whole log |
| A cut log is the start of the longer one | The earlier part differs |
| Paths forgotten every 3,000 ticks | Any difference |
| An absence of 72 hours whole, and in pieces | Any difference; or a day in it has not exactly one dawn |
| Tapping the same place every tick | It gets there sooner than one tap |
| Looking in and out of a land every half hour | More work is done than by looking all the time, beyond 4 trees in 10 hours |
| A cart | It cannot go from home to the landing or to the narrows, in any of 200 valleys |
| Squads inside squads, 200 people, three deep: walking, at camp for a night, over an edge both ways, one in the middle dying, one dismissed | Anybody is lost, on shut ground, in two squads, or follows themselves; a copy in the middle goes on differently |
| Somebody on a trip through an absence, with `waits` 1 and with 0 | They ate from afar; with 1, they are more than a day hungrier, are down, or have moved after the first dawn; with 0, they stood still |
| Closed, a part that hurts, lets go, lets in and begins a trip | One of these is refused, or the sums do not meet afterwards |
| Every load and every head is accounted for | A sum does not meet, or a meal was not two portions |
| Near and far agree | More than section 1 allows |
| Nonsense in an entry | It throws, or changes anything |
| 200 random letters changed in a tail | It throws, or takes over 50 ms, or what it gives back does not open again |
| Walking at random for 9,000 ticks | Anybody is on shut ground or off the land |
| Walking by hand | From any place where a tap would get there, a heading held towards the way 5 cells ahead stands still for over 2 seconds in more than 1 of 100 valleys. None here; 8 without the sliding, 42 without the step round corners, 12 where the walls of a house were in the way until a heading held against them led round it (`round` in the core) (**measured**) |
| Something seen | It begins past step 0, moves twice in 12 hours or past step 3, open or closed |
| A save | It opens as another world, or a broken newest copy does not fall back on the one before |
| The land | One of the 13 places is missing (the tower may be) or cannot be reached, in 200 valleys |
| `tidy` | A part reads a clock, a picture, or another part's folder; a kind that is made and is on no sheet; a `Say` with no words |
| `npm run check` and `npm run sweep`, by hand and not in `check:game` | One line differs |

### The made-up world (`src/game/big.ts`, run by `scripts/game/big.mjs`)

Ten lands, one more than a game can have, each a real survey, with five towns of a hundred people: 5,000 people in 50 towns, their houses, stores and lights, one person being controlled, 500 people in the near land. Everybody lives by the parts that have landed. **No later wave starts until this passes**, and every wave passes it again. The limits are for this machine, one run after another. What was **measured** is from three runs with small stand-ins for `life` and `hands` while other work was running here; the game's own parts will cost more. A scene that is over a limit is measured once more before it fails.

| | Measured | Fails over |
| --- | --- | --- |
| A second of play: half of them, 95 in 100 | 2.8 to 3.4 ms, 6 to 8 ms | 4 ms, 15 ms |
| The longest tick in 240 seconds | 3 to 6 ms | 16 ms |
| The tick at 6 in the morning, when 500 wake and think at once | 17 to 29 ms | Only written down |
| A second with everybody far, the worst | 15 to 46 ms | 50 ms |
| A night away, 36 hours of the world | 0.6 to 0.7 s | 2.5 s |
| Each day of a longer absence | 0.3 to 0.5 s | 2 s. The page shows it passing, a few hours a frame |
| A copy: size, and time to write | 1.9 MB, 17 to 32 ms | 2.5 MB, 50 ms |
| Opening: nothing to relive, a full minute to relive | 26 to 50 ms, 0.2 to 0.3 s | 60 ms, 1 s |

**Two spots that have to hold.** The same world with 500 people within 14 cells in squads of 25, both sides together, one light a squad; and with 100 people within 14 cells, one in five with a torch, everybody busy with their own work and nobody in a squad. 500 at their own work are measured in the same way, written down, and fail nothing.

| | Measured | Fails over |
| --- | --- | --- |
| In squads, a tick, half of them, 99 in 100: by day; in the dark | 0.02 ms, 1.5 ms; 0.02 ms, 0.6 to 1.2 ms | 1 ms, 4 ms |
| 100 at their own work, the same: by day; in the dark | 0.3 to 0.5 ms, 2.3 ms; 0.4 to 0.7 ms, 1.5 ms | 1 ms, 4 ms |
| The beginning of an hour, the worst: in squads; at their own work | 5 ms; 7 ms | 16 ms |
| 200 in thirteen squads, one line, walking: the worst second | 0.8 to 2.0 ms a tick | 4 ms |

500 at their own work: 0.3 ms a tick by day and 1.9 to 2.2 in the dark, 2 and 4 ms for 99 in 100, 4 at the beginning of an hour. That is only written down, and is no limit. Before 700 paths were kept for a near land, 99 in 100 was 35 ms by day, and 22 with 100 people.

**A last scene**, of which the times are only written down and hold nothing up: 1,000 people in one spot, 40 squads of 25 on two sides, ordered to meet. A stand-in for the fight, in the check and nowhere else, answers `meets`: each side loses health by the sum of the other's, and `toll` says who. It is a test and not a battle.

| | Measured | Fails over |
| --- | --- | --- |
| A second of the rules, half of them; the worst | 1 to 2 ms; 270 to 350 ms, when all the squads meet at once | Only written down. Spreading that second is worth a try |
| Everybody's place, once | 0.5 to 0.9 ms | Only written down |
| The same log twice; anybody on shut ground; anybody lost from the count | Same; nobody; nobody | Any |
| Drawing it, by day and in deep night | See [the floor](parts/floor.md) | |

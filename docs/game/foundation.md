# The foundation

What every part of the game stands on: the clock, the types, the log and the save. The code itself, whole, is in [the core](core.md)
and [the survey](survey.md): it was compiled with `strict` and run on real valleys, and is meant to be copied. What was found is in [what was tried](tried.md). Numbers are guesses unless marked **measured**.

Words: **near** is a land where somebody is being controlled, or that is being watched. **Far** is every other land, and all of
them while the game is closed. A **load** is what one person carries comfortably. A **hand-second** is a second of work for one rested person.

## 1. The clock

1. While the game is open the world moves in **ticks**, 20 a second. 600 ticks are an hour of the world, 14,400 are a day: **12 minutes**.
2. Everybody nobody is steering lives by a **plan**: walk there, do that, take this, put it down. A near land carries its plans out one tick
   at a time. A far land carries out the same plans with the same function, 600 ticks at a time.
3. So there is **nothing to convert** when a land goes from near to far or back. The plan, how far into it they are, the stores and the
   half-done work are one record, read by both.
4. Closed, every land is far. A world day passes for every **8 real hours** for the first week, then one for every two real days, and always on to
   the next 7 in the morning.
5. Nothing in the rules reads a real clock. The page turns the time away into hours, once, and writes them in the log.

| Closed for | Passes | Who is there when the player comes back |
| --- | --- | --- |
| Under 20 minutes | Nothing | The same moment |
| A night, 8 hours | A day, and on to the morning | Everybody |
| A week | 21 days, under two seasons | Everybody |
| Two months | 47 days, one year | Everybody, a year older |
| A year | About 200 days, four years | Everybody. Children have grown |

**A year is 48 days and a season 12.** Seasons colour the land and nothing waits for one. Somebody playing five hours a week sees about 46 days pass in
a real week, so one year. **A life** follows from that: small jobs from 2 years old, grown at 5, slower from 24, and dead of age somewhere between
26 and 36, which is half a year of real weeks or more. Nobody dies, joins, is born or leaves while the game is closed.

**Dark** is from 19 to 6, five and a half minutes. When everybody is asleep the page runs the ticks faster, 14 ticks a frame, about 8 seconds for a night; the rules do not know it.

### What may differ between near and far

| | |
| --- | --- |
| **Never** | Who is alive, that no load is lost or made from nothing, what is ordered, what is built or half built, who is hurt. A plan carries on from the same hundredth of a tick |
| **May** | People in a far land are up to an hour behind and are brought up to now at each hour, or at once when somebody comes to look (`Person.lived`). Which of two people gets to a store first within one hour. The light somebody walks by is looked up once an hour. Beasts do not take steps: a far land knows them only by their sightings |
| **So, allowed** | After any number of days lived both ways: the same people and health away from beasts, food and wood each within 4 loads a person, a house a day early or late |

The check for it lives the same town twice, and a third time changing between the two every 2 minutes 15. See [tried](tried.md).

## 2. The rules of the code

- **Whole numbers only.** `Math.floor`, `trunc`, `ceil`, `min`, `max`, `abs`, `imul`, and nothing else from `Math`. No clock, no `Math.random`, no `localeCompare`. Compare squares, never roots.
- **Chance is asked by what, where and when**: `roll(seed, 'wolves', 't3', dayOf(t))`. A new part never moves an old part's luck.
- **What the rules know of the land is measured once.** The page makes the map, turns it into a `Survey` of whole numbers, and writes that as the first entry of the log. `gen.ts` uses sines, whose last digit is each browser's own; no rule and no second device measures again. It is 27 KB (**measured**).
- **Nothing may depend on what happens to be kept.** Worked-out paths are kept for speed. Throwing them away at any moment must change nothing. This was broken once in the trial and is now a check.
- **A plan stays in one land.** Its cells and things are those of the land its person stands in. Nobody is given a store, a bed or a fire of another land; a part that cannot help somebody there answers null. Only the steps after a `lands/go` belong to the next land, and nobody else reads past one.
- **Their own work goes with them.** What somebody has done of an `own` act is kept under who and what, not where, so a step to one side loses nothing.
- **Lists are walked by `peopleOf` and `thingsOf`**, which go by number.
- **A part returns effects** and changes nothing itself. The foundation applies them, in the order of `PART_NAMES`, and notes every one it refused and why.
- **Distances in the briefs are in cells and are compared as squares:** 2.4 cells is `apart2 <= 5`, 3.4 is `<= 11`, any whole number n is `<= n * n`.
- **There is no main character.** `Person.by` says which player is steering somebody. It gives no strength, no safety and no look. The page draws the marker.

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
export type TripId = `j${number}`; // people away together, and what they brought
export type PlayerId = `u${number}`; // u0 is the page itself, u1 the first player

/* ---- the parts ---- */
export const PART_NAMES = [
  'life', 'hands', 'river', 'night', 'homes', 'work', 'lead', 'boar', 'wolves', 'crag', 'bog', 'water', 'tower',
  'carts', 'meadow', 'away', 'food', 'trades', 'family', 'chiefs', 'lands', 'trips',
] as const;
export type PartName = (typeof PART_NAMES)[number];
export type Kind = `${PartName}/${string}`;
/** A line with its words left out. The words are in the `text` of the part named before the slash. */
export interface Say { key: Kind; with?: Record<string, string | number> }

/* ---- goods ---- */
export const GOODS = ['wood', 'food', 'withies', 'stone', 'peat', 'oil', 'iron', 'hide'] as const; // add at the end only
export type Good = (typeof GOODS)[number];
export type Goods = Partial<Record<Good, number>>; // whole loads

/* ---- the land, measured once and kept ---- */
/** What a cell is, one letter each: '.' open, 'w' wood, '~' deep water, ':' the shallows, '=' water at the narrows,
 * '^' rock, ',' bog, '#' outside the land. */
export type Ground = '.' | 'w' | '~' | ':' | '=' | '^' | ',' | '#';
export const PLACES = ['home', 'landing', 'narrows', 'shallows', 'over', 'thicket', 'den', 'crag', 'bog', 'water', 'tower', 'meadow'] as const;
export type PlaceName = (typeof PLACES)[number];
/** What the page measures off the drawn map when a land is first needed. It is an entry in the log, so no rule and no
 * second machine ever measures again. */
export interface Survey {
  land: LandId; ground: string; // WIDE * HIGH letters, run lengths: '12.3~'
  places: Partial<Record<PlaceName, Cell>>; // 'over' is the landing's other bank
  trees: [id: number, at: Cell, tall: 0 | 1][]; // id is the number in the map's own tree id
  side: string; // one letter a cell, run lengths: 'h' home bank, 'f' far bank, '-' water and what is cut off
  flow: Cell[]; // down the middle of the river, from where it comes in to where it goes out
}
export interface Land {
  id: LandId; survey: Survey;
  felled: number[]; // tree ids, in order
  stamp: number; // goes up whenever a way opens or shuts, so worked-out paths can be thrown away
}

/* ---- people ---- */
export interface Person {
  id: PersonId; name: string; born: number; // the day, below zero for the first ones
  look: number; // which plain look; it never says anything about rank or who is being controlled
  town: TownId; land: LandId; u: number; v: number; // grains
  health: number; // 0 to 10. 6 or less is slow, 2 or less is down
  hunger: 0 | 1 | 2 | 3 | 4; // days of food they are behind. Every one makes them slower; from 3 on it costs health
  ate: number; toil: Tick; // the last day they had a meal; ticks of pulling not eaten for yet
  rep: number; deeds: { day: number; say: Say }[]; // the last eight
  hand: 'axe' | 'spear' | 'torch' | 'sack' | null; wear: 'hide' | 'pelt' | null; back: 'pack' | null; // gear. A sack takes both hands
  load: Goods; pulls: ThingId | null; // a cart or a sledge
  wetTo: Tick; woke: Tick; worn: boolean; // wet until; last woke rested; slept badly
  down: Tick | null; // since when they cannot walk
  follows: PersonId | null; // whoever they follow may follow somebody too: groups inside groups
  stays: TownId | null; trip: TripId | null; // living in another town for now, or away with others. `town` stays what it was
  by: PlayerId | null; mask: number; // who is controlling them, and the heading held
  plan: Plan | null; lived: Tick; // up to when they have lived: people in far lands are behind by up to an hour
}
/** What somebody is doing when nobody is steering them. It is also what a tap makes of whoever is being controlled. */
export interface Plan {
  from: PartName; why: Say; steps: Step[];
  gone: number; // how far into the first step: hundredths of a tick
  start: Cell; // where the first step began, when it is a 'go'
  job?: string; // the job this came from, so that two people do not take one place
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
}

/* ---- things: everything in a land that is not a person ---- */
export interface Thing {
  id: ThingId; kind: Kind; land: LandId; at: Cell; town: TownId | null; trip?: TripId | null; // whose it is: a town's, a trip's, or nobody's
  holds?: Goods; room?: number; // a store, a heap, a cart
  light?: { r: number; to: Tick }; // cells, and when it goes out; -1 is for good
  beds?: number;
  pull?: 1; // it can be pulled: a cart, a sledge
  way?: { cells: Cell[]; pace: number; cart: 0 | 1; beast: 0 | 1 }; // makes these cells walkable; pace in hundredths
  shut?: Cell[]; // nobody walks through these
  n: Record<string, number | string>; // its owner's own numbers
}
export interface Keep { what: Good; n: number } // "keep this much here", six for a town at most
export interface Town {
  id: TownId; name: string; land: LandId; at: Cell; store: ThingId; keeps: Keep[]; leader: PersonId | null; since: number;
}
/** People away together, for whatever reason. Who is in it is `Person.trip`; what is theirs is `Thing.trip`. */
export interface Trip {
  id: TripId; town: TownId; leader: PersonId | null; // where it began; who leads, null while nobody does
  land: LandId; at: Cell; // where it is going
  stage: 'meet' | 'walk' | 'stop' | 'there'; began: Tick;
  n: Record<string, number | string>; // its part's own numbers
}
/** Something bad that has been seen. Step 0 is a sign, 1 is near, 2 does harm, 3 is the worst. */
export interface Sighting {
  id: Kind; land: LandId; at: Cell; town: TownId | null; step: 0 | 1 | 2 | 3; since: Tick; moved: Tick; say: Say;
}
export interface News { t: Tick; weight: 1 | 2 | 3; who: PersonId[]; at: Cell | null; land: LandId | null; say: Say; why?: Say }

/* ---- the log ---- */
/** One thing a player did, at one tick. `world/*` is the foundation's; the rest belong to the part before the slash. */
export type WorldEntry =
  | { k: 'world/be'; d: PersonId } | { k: 'world/walk'; d: number } // a heading, 0 is none
  | { k: 'world/go'; d: Cell } | { k: 'world/act'; d: Act } | { k: 'world/stop'; d: 0 }
  | { k: 'world/look'; d: LandId | null } // watching a land nobody is being controlled in
  | { k: 'world/survey'; d: Survey } | { k: 'world/away'; d: number }; // hours of the world to live without anybody, from u0 only
export interface PartEntry { k: Kind; d: unknown }
export type Entry = { t: Tick; by: PlayerId } & (WorldEntry | PartEntry);

export interface World {
  seed: number; t: Tick; away: Tick | null; // the tick somebody left, while the game is closed
  begun: Tick; // when the newest hour began, so that none is lived twice or left out
  next: number; // the next number for a new person, thing or town
  rules: Partial<Record<PartName, number>>;
  lands: Record<LandId, Land>; towns: Record<TownId, Town>; trips: Record<TripId, Trip>; people: Record<PersonId, Person>;
  dead: { id: PersonId; name: string; day: number; how: Say }[];
  things: Record<ThingId, Thing>;
  done: Record<string, number>; // work put into an unfinished act, hundredths of a tick
  looks: Partial<Record<PlayerId, LandId>>;
  sightings: Sighting[]; news: News[];
  slices: Partial<Record<PartName, unknown>>; // one each, plain JSON, whole numbers
}

/* ---- what a part may do to the world ---- */
type Some<T, K extends keyof T> = Partial<Pick<T, K>>;
export type Effect =
  | { do: 'thing'; kind: Kind; land: LandId; at: Cell; more?: Partial<Omit<Thing, 'id' | 'kind' | 'land' | 'at'>> } // a new one
  | { do: 'set'; id: ThingId; set: Some<Thing, 'at' | 'light' | 'beds' | 'way' | 'shut' | 'town' | 'trip' | 'room' | 'n'> } // your own things only
  | { do: 'gone'; id: ThingId } // your own; what it held lies there as a heap
  | { do: 'burn'; id: ThingId; ticks: number } // anybody may feed anything that gives light
  | { do: 'goods'; at: ThingId | PersonId; what: Good; n: number } // below zero takes, as much as there is
  | { do: 'pay'; at: ThingId | PersonId; cost: Goods; then: Effect[] } // all of it, or nothing happens
  | { do: 'fell'; land: LandId; tree: number }
  | { do: 'hurt' | 'heal'; who: PersonId; n: number; how: Say }
  | { do: 'person'; who: PersonId; set: Some<Person, 'hunger' | 'ate' | 'toil' | 'hand' | 'wear' | 'back' | 'wetTo' | 'woke' | 'worn' | 'follows' | 'down'> }
  | { do: 'move'; who: PersonId; land: LandId; at: Cell } // carried, floated, swept
  | { do: 'live'; who: PersonId; town: TownId } // belong there from now on
  | { do: 'stay'; who: PersonId; town: TownId | null } // live there for now and still belong to their own
  | { do: 'trip'; town: TownId; leader: PersonId; land: LandId; at: Cell; who: PersonId[] } // a new one: `j${w.next}`. Whoever is in another one leaves it
  | { do: 'trip-set'; id: TripId; set: Some<Trip, 'leader' | 'land' | 'at' | 'stage' | 'n'> }
  | { do: 'trip-join'; id: TripId | null; who: PersonId } // null: out of the one they are in
  | { do: 'trip-end'; id: TripId } // everybody is out of it, and what was the trip's is the town's it began in
  | { do: 'own'; id: ThingId; trip: TripId | null } // a cart or a heap goes to a trip or back to its town, whoever made it
  | { do: 'plan'; who: PersonId; plan: Plan | null } // on somebody being controlled only from an entry of their own player
  | { do: 'deed'; who: PersonId; n: number; say: Say }
  | { do: 'join'; name: string; born: number; look: number; land: LandId; at: Cell; town: TownId }
  | { do: 'leave' | 'die'; who: PersonId; how: Say } // refused while the game is closed, and so is `join`
  | { do: 'found'; name: string; land: LandId; at: Cell; store: ThingId }
  | { do: 'town'; id: TownId; set: Some<Town, 'name' | 'keeps' | 'leader'> }
  | { do: 'sight'; id: Kind; land: LandId; at: Cell; town: TownId | null; say: Say } // a new one, always at step 0
  | { do: 'worse'; id: Kind } | { do: 'unsight'; id: Kind } // one step on, if the foundation allows it
  | { do: 'news'; weight: 1 | 2 | 3; who: PersonId[]; at: Cell | null; land: LandId | null; say: Say; why?: Say }
  | { do: 'ask'; k: Kind; d: unknown } // another part's entry, given as u0, at once
  | { do: 'slice'; value: unknown }; // your own, whole
/** Which parts may set a field of a person or a town. Nobody else does; they send `ask`. */
export const OWNERS: Record<string, readonly PartName[]> = {
  hunger: ['life'], ate: ['life'], toil: ['life'], down: ['life'], hand: ['hands', 'night'], wear: ['boar', 'wolves'], back: ['hands'],
  wetTo: ['river', 'bog', 'night'], woke: ['homes'], worn: ['homes'], follows: ['lead'],
  name: ['meadow'], keeps: ['work'], leader: ['chiefs'],
};

/* ---- a part ---- */
/** Something whoever is being controlled could do from where they stand: the mark, the button and the line. */
export interface Offer {
  act: Act; say: Say; cost?: Goods; whyNot?: Say;
  give?: { k: Kind; d: unknown }; // the button sends this entry and not `world/act`: lifting, putting down, sleeping
  rank?: number; // lower is shown first. 1 a person in need, 2 something at this very spot, 5 plain (left out), 8 anywhere at all
}
/** A piece of work a town could use, for people nobody is steering. The work part hands them out. */
export interface Job { id: string; town: TownId; why: Say; steps: Step[]; hands: number; rank: number } // rank: lower is first
export interface Part {
  name: PartName;
  version: number; // 0 is a stub. Raise it whenever the same log could give another world
  upgrade?(slice: unknown, from: number, w: World): unknown;
  offers?(w: World, who: Person): Offer[];
  jobs?(w: World, town: Town): Job[];
  land?(w: World, land: LandId): Effect[]; // once: when a land is first measured, or this part is new to a world that has it
  ready?(w: World, who: Person, act: Act): boolean; // asked as the work ends. False keeps the work done and lets the person go
  done?(w: World, who: Person, act: Act): Effect[]; // the work an act needed is all there
  helps?(w: World, who: Person, kind: string): number; // how well they do this work, 100 is plain
  next?(w: World, who: Person): Plan | null; // somebody unsteered has nothing to do. Asked in NEXT order
  tick?(w: World, land: LandId): Effect[]; // every tick, near lands only
  hour?(w: World, land: LandId, near: boolean): Effect[]; // every hour, every land
  dawn?(w: World): Effect[]; // at 6 every morning, before that hour's `hour`
  entry?(w: World, e: PartEntry & { by: PlayerId; t: Tick }): Effect[]; // nonsense gives []
  things?: Record<string, { label: string }>; // each kind it makes, for the catalog check
  text?: Record<string, string>; // 'crossed': '{name} is over the river.'
}
/** Who is asked first what an idle person should do. */
export const NEXT: readonly PartName[] = ['night', 'life', 'homes', 'trips', 'lead', 'work', 'hands'];
```

## 4. What the foundation offers (`src/game/core.ts`)

```ts
export declare function roll(seed: number, what: string, where: string, when: number): number; // 0 to 2^32 - 1
export declare function pickOf(seed: number, what: string, where: string, when: number, n: number): number; // 0 to n - 1
export declare function hourOf(t: Tick): number; export declare function dayOf(t: Tick): number; export declare function isDark(t: Tick): boolean;
export declare function near(w: World): LandId[]; // empty while the game is closed
export declare function peopleOf(w: World, town?: string): readonly Person[];
export declare function peopleIn(w: World, land: LandId): readonly Person[]; // everybody in one land. Use this wherever it will do
export declare function thingsOf(w: World, land?: LandId, kind?: string): Thing[];
export declare function cellOf(u: number, v: number): Cell; export declare function uOf(c: Cell): number; export declare function vOf(c: Cell): number;
export declare function apart2(a: Cell, b: Cell): number; // squared, in cells: 1 tile is 1.41 cells, 5 tiles squared is 50
export declare function unrun(s: string): string; export declare function run(s: string): string; // the survey's run lengths
export declare function openAt(w: World, land: LandId, c: Cell, mode?: Mode): number; // 0 shut, else pace in hundredths; Mode: 'foot' | 'cart' | 'beast'
export declare function cost(w: World, land: LandId, a: Cell, b: Cell, mode?: Mode): number; // hundredths of a tick; divide by 2000 for seconds
export declare function reach(w: World, land: LandId, a: Cell, b: Cell, mode?: Mode): boolean;
export declare function along(w: World, land: LandId, a: Cell, b: Cell, gone: number, mode?: Mode): Cell; // the last cell reached, that far into a walk
export declare function stand(w: World, land: LandId, c: Cell, mode?: Mode): Cell; // the nearest open cell on the same bank
export declare function sideOf(w: World, land: LandId, c: Cell): 'h' | 'f'; // which bank. Water counts with the bank it is nearest to
export declare function placeOf(w: World, p: Person): Cell; // where somebody is, in the middle of a walk too. Always ask this
export declare function whereIs(w: World, x: Thing): Cell; // where a thing is: a cart that is pulled is with its puller
export declare function litAt(w: World, land: LandId, c: Cell): boolean; // the one answer to "is it lit here"
export declare function loads(g: Goods): number; export declare function carries(w: World, p: Person): number; // what they bear, and the room of what they pull
export declare function bears(w: World, p: Person): number; // on themselves: hands 2, a sack 3, a backpack 4, a child 1; pulling, only a backpack
export declare function tables(w: World, p: Person): Goods[]; // whose loads they may eat from where they are, first to last
export declare function still(w: World, p: Person): boolean; // on a trip that waits for the player to come back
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

**New names:** a new thing, person or town gets the next number, `w.next`, in the order the effects are applied, and an effect that is refused uses none. So a part that makes a store and founds a town on it in one list can work the names out: the first is `` `x${w.next}` ``, the second `` `t${w.next + 1}` ``.

**Work.** An `Act` says how many ticks one rested pair of hands needs. What is done is kept in `World.done` under the land, the kind and what it is
done to. Four people on one house make it four times as fast, and a house left half built stays half built. When the work is all there:

1. The part's `ready` is asked, if it has one. **False: what was done stays done**, and the person goes and does something else. That is how a raft waits for its last log.
2. The step ends for everybody who was at it, and `done` is called once, for whoever finished it.
3. **A `done` must look again at whether it still makes sense**: is the tree still standing, is the wood still there.

`own: 1` on an act means everybody does their own of it: tying a torch, foraging, carrying somebody. Without it two people on one cell would share.
`pay` takes from one holder. When goods come from several, `ready` adds them all up first and `done` returns one `goods` for each.

**What a button sends.** Usually `world/act` with the offer's act. An offer with `give` sends that entry to its part instead, and its `act`, with `need: 0`, only says what and where it is, and is never done; the part answers with effects, and there it may give a `plan`
to the person of the player who sent it. So lifting is a plan with one `take`, putting down a `put`, hitching a `hitch`, sleeping a `sleep`. The page shows the first two offers by `rank` and the rest behind "more".

**Sleep** is a step that ends at 6, for everybody. Each part's `dawn` runs just before that and can still see who slept, and where.

**A part's places** are laid by its `land`, which is called once: when a land's survey is entered, or when a world that already has the land meets the part for the first time. Not in `hour`, and not by looking whether a slice is empty.

**Ground.** A cell is open, shut, or opened by a `Thing.way`. Deep water, the narrows and the edge are shut from the start. The shallows are open on foot from the first day at 70 of 100. Woods are open on foot and shut to carts. The survey does not mark bog or rock: the parts that need them shut some cells with a thing's `shut`, and open a way with another's `way`.
Whatever changes a `way` or a `shut` first stands everybody who is walking there where they have got to, then raises the land's `stamp`, and paths are worked out again. A `shut` always beats a `way`. The two outermost rings of cells are `#`: that is the edge of the land, and nobody passes it.

### Pace

100 is full pace. Each line that holds is multiplied on.

| | Walking | Working |
| --- | --- | --- |
| Something in the arms | 75 | |
| Dark, and no light on them | 60 | 40 |
| Dark, in light | 90 | 80 |
| Worn, or health 6 or less | 85 | 70 |
| Hunger 1, 2, 3, 4 | 85, 70, 55, 40 | the same |
| The cell's own | shallows 70, a trunk 80 | |

A trade or a tool works through `helps`, between 50 and 250 altogether. Full pace is 637 grains a tick by hand and 643 hundredths of a tick for one cell by plan: 2.2 tiles a second.

### Walking, plans, ticks and hours

All of it is in [the core](core.md). What a builder has to know:

- A **field** says how long it takes from everywhere to one cell. It costs about a millisecond (**measured**) and the last 400 are kept for each land.
- A **held heading** is one entry when it changes, not one a tick. The page reads `p.u` and `p.v` and draws between two ticks. Tapping again and again is no faster than tapping once.
- **Order within a tick:** the hour if one begins, then the entries, then people by number, then each part's `tick`. **Within an hour:** far people live the hour that is over, then `dawn` if it is 6, then everybody wakes, then each part's `hour`.
- **An absence** is one entry of whole hours by `u0`. The first runs only to the next full hour. It ends its tick. At most 480 days, whatever a broken clock asks for.
- **A long absence can be shown passing:** `awayBegin`, then `awayOn` for a day between two frames, then `awayEnd`. The world is the same as from the one entry, and the entry is what is written.
- **The first copy:** `newSave` before the opening entries, live them, `put`, then `pack` at once, before anything is stored. A tail with a survey in it is not lived when opening.
- **A slice may be read before it was ever given**, and the first `hour` runs before anybody is born: treat a missing one as its first value.
- **After an absence nobody is steered.** The page packs at once, remembers who it was, and writes `world/be` for them, or for the lowest number if they are gone.

### Who is steered

- `world/be` moves a player's control to any grown person who is not down and whom nobody else steers. **The one left behind finishes what they were told to do**, then thinks for themselves: see `NEXT`. The new one goes on with a piece of work they were at, and stops if they were walking.
- If the person being steered dies, control goes to the nearest grown person in the same land, else the lowest number in any land. If nobody is left, the houses and paths stay as ruins and `life` lets new people come.
- `world/look` watches a land without being anybody in it. It is an entry, because it decides what is near.
- **Orders to groups** need nothing here: the `lead` part keeps an order in its slice and answers `next` for each follower. When control leaves a leader, the order is still there.
- **Groups inside groups:** `follows` may point at somebody who follows somebody else. Whoever is at the end of the line leads them all. When somebody in the middle dies, their people follow whoever they followed.
- **Several players later:** every entry has `by`, `by` on a person says who steers them, and `near` is the lands of all of them together. Nothing more is built.

### Away from home: whose food, whose store, whose people

Four things are on a person and none of them says more than its own name: `town` is where they belong, `stays` the town they live in for now, `trip` who they are away with, `follows` whom they go along with.

- **A store, a heap or a cart belongs to a town (`town`), to a trip (`trip`), or to nobody.** With both, the trip has it now and the town gets it back when the trip is over. `own` says which, for a thing of any part.
- **A meal is eaten where somebody is.** `tables(w, p)` lists the loads they may eat from, first to last: a town's store within 14 cells on their bank (the one they stay in, their own, any other), what stands or rolls and is their trip's, any heap or cart of theirs or of nobody's right beside them (the one they pull, too), their own arms, the arms of the others on the trip. Nothing is ever eaten from afar.
- **`Person.ate`** is the last day they had a meal. Somebody who is out at dawn eats when they next stand by food, looked at once an hour. `life` has the rules.
- **A trip** is a record of the foundation, because eating, sleeping, work and the save all ask about it. Until `trips` lands nobody begins one. Trips are begun, joined and ended only while the game is open.
- **While the game is closed** a trip lives on to its next morning, and then nothing passes for its people until somebody is back (`still`): they do not eat, walk or wake, and the days are not counted against them. Parts skip them in `dawn` and `hour` by asking `still`.

### Carrying

| | Loads | Its price |
| --- | --- | --- |
| Hands | 2 | |
| Sack, `hand: 'sack'` | 3 | Both hands: no torch and no spear |
| Backpack, `back: 'pack'` | 4 | Hides. The hands stay free |
| Cart, `pulls` | 8, and a backpack's 4 | Much wood. No woods, no shallows, no trunk. Both hands on the shaft, so arms hold nothing. A torch hangs on it. The puller is hungrier |

These are totals, not sums. Whoever puts a sack down or takes a shaft with more than then fits keeps food longest; the rest goes into the cart, else on the ground (`spill`). `toil` counts the ticks somebody has pulled while moving; `life` turns it into food.

### Danger

```ts
export declare function mayWorsen(w: World, id: string): boolean; // never step 4, never twice in 12 hours; closed, only what was there on leaving, and never past step 2
```

A part adds a sighting with `sight`, always at step 0, and asks for `worse`. The picture shows every step. Closed, only a sighting that was there when the player left may move, once a night, as far as step 2.
Step 3 waits for somebody to be there. `hurt` while closed never takes anybody under 3, so nobody goes down, and `join`, `leave` and `die` are refused. The first step also waits 12 hours after `sight`, so a sign and a harm never fall in one night.

## 5. The log and the save (`src/game/save.ts`)

**What the log holds:** every change of a held heading, every tap to walk, every act, order and switch, and every absence as one line. **What it does not:** the camera, menus, and anything a person does by themselves.

```ts
export interface Copy { t: Tick; world: World; sum: number }
export interface Save {
  format: 1; id: string; dev: string; // names the page makes up once: for the world, and for this device
  seed: number; rules: Partial<Record<PartName, number>>;
  copies: Copy[]; // the last three, newest last. The first is taken as soon as a world begins
  t: Tick; // how far the world has been lived; the log alone does not say
  tail: string; last: Tick; // the log since the newest copy, and the tick of its last entry
  old: { from: Tick; to: Tick; log: string }[]; // before it, one piece for each copy. Never needed to open
  closedAt: number | null; // real milliseconds. The page sets it to `Device.now()` at every `store`
}
export type Opened = { ok: true; world: World; save: Save; lost: number } | { ok: false; why: 'newer' | 'damaged' }; // lost: ticks an older copy had to give up
export declare function newSave(id: string, dev: string, w: World): Save;
export declare function put(s: Save, w: World, fresh: readonly Entry[]): Save; // every 5 seconds, after every act, when hidden. Only entries that have been lived
export declare function pack(s: Save, w: World): Save; // a full copy: every 1,200 ticks, when hidden, before and after an absence, after a new land
export declare function open(s: Save, parts: readonly Part[]): Opened; // never throws. The save it gives back is the one to go on with
export declare function awayHours(t: Tick, closedAt: number | null, now: number): number;
```

**How the two share the work.** The newest copy is the truth and the tail is the last minute. Opening is one copy and at most a minute of ticks. `old` is every earlier piece: it is how a world can be lived again from its first day, by the same rules, and it is never needed to open.

**What is exactly repeatable:** the same log from the same start, by the same rule versions, gives the same checksum on every machine. After a rule changes, the copy is right and the old log is only a record. So a save from every released version is kept and must open.

| Ten hours of steering by hand (**measured**) | Usual thumb | Restless thumb | Tapping |
| --- | --- | --- | --- |
| Changes written | 50,000 | 229,000 | 4,500 |
| The whole log, packed | 128 KB | 472 KB | 76 KB |
| The same, zipped | 28 KB | 45 KB | 10 KB |
| One full copy | 35 KB | 34 KB | 33 KB |
| Opening, here | 21 ms | 13 ms | 19 ms |

**On an ordinary phone, one to two tenths of a second** for the rules: a copy and one minute took 50 ms cold in Chromium on this machine, 87 with its processor slowed four times and 229 slowed six times (**measured**, one run each, and it varies). A phone was not tried.
Making and painting the valley takes longer than that and is what a player will wait for.

**The faults this ends.** Walks are not cut off at a number of entries: a tail is packed every minute. A short text cannot ask for a long life: `decode` refuses an entry at `s.t` or past it, a tail longer than ten minutes is not lived at all, and neither is one with an absence in it, because the page packs right after. Every survey is looked over before it is used. `closedAt` is set to `Device.now()` at every `store`, not only when hidden, so an absence that has been lived is never lived twice; while one is being lived nothing is stored. The game is never opened from an address.

## 6. The page and the machine

```ts
/** Everything that is the machine's and not the game's (`page/device.ts`). A browser is one, the phone app another, a check a third. */
export interface Device {
  now(): number; // the only clock there is
  list(): Promise<{ id: string; when: number }[]>; load(id: string): Promise<Save | null>;
  store(s: Save): Promise<boolean>; // false is "it did not fit", and the page says so
  share(name: string, text: string): Promise<void>; open(): Promise<string | null>; // a save as a file
  newer(): Promise<boolean>; // a later version of the game is here, to be used the next time it is opened
}
/** What every painter and panel is handed. They read the world and never change it. */
export interface View {
  w: Readonly<World>; land: LandId; me: Person | null; // whoever is being controlled
  at(c: Cell): { gx: number; gy: number }; // the middle of a cell, in tile space
  where(p: Person): { gx: number; gy: number }; // smooth between two ticks
  map: Readonly<GenesisMap>; // the drawn land, for pictures only
  clock: number; // seconds, for flames and strides only
  dark: number; // 0 to 1, for `paintNight`: 0 at 17:30, 1 from 19 to 5, 0 at 6:30, straight between. The rules know only dark or not
}
/** Where the page puts somebody, in pixels, and whether at all: `hide` when a boat draws its own crew. `small` draws a child, 1 the smaller. */
export interface Shift { lift?: number; dx?: number; dy?: number; hide?: boolean; small?: 1 | 2 }
export interface Painter { // `paint.ts` of each part exports `painters`
  kinds: readonly Kind[]; // the kinds of thing it draws
  things?(v: View, x: Thing): SceneExtra[]; // standing things, sorted by their feet with everything else
  ground?(ctx: Ctx, v: View): void; // lies flat, under everybody and every tree: drawn through `under` of `renderGenesis`, which wave 0 adds
  shine?(ctx: Ctx, v: View): void; // over the dark: flames, eyes, panes
  person?(v: View, p: Person): Partial<PersonState> & Shift; // what it adds to how somebody is drawn: wading, a torch, asleep
  lights?(v: View): Light[]; // beyond those the foundation makes from `Thing.light` and torches
}
export interface PanelProps {
  v: View; offers: Offer[]; picked: PersonId | ThingId | TownId | null;
  give(k: Kind | WorldEntry['k'], d: unknown): void; pick(id: PanelProps['picked']): void; words(s: Say): string;
}
export interface Panel { slot: 'line' | 'card' | 'town' | 'whole'; Show: ComponentType<PanelProps>; css: string } // `panel.tsx` exports `panels`
export interface Sheet { title: string; kinds: readonly Kind[]; note: string; Show: ComponentType } // `sheet.tsx` exports `sheets`, for /catalog
```

`Ctx` is from `art.ts`, `SceneExtra` from `scene.ts`, `Light` from `light.ts`, `PersonState` from `art-people.ts`. A panel's `give('world/survey', d)` is written by `u0`, and the page packs after it. It draws a land from `wildMap(generateMap(landSeed(seed, land)), survey)`. The page owns the camera, the marker over whoever is being controlled, the thumb, the tap, the act button, storing and coming back. 

**The light the page draws and the light the rules use come from one number.** A `Thing.light.r` of r cells is an ellipse `16 * r` pixels to each side and `8 * r` up and down. The page draws its pool with radius `35 * r` and a squash of a half, so that half the brightness is left at that edge. `src/light.ts` squashes by 0.64 today; wave 0 lets a `Light` say otherwise.

## 7. The parts

**A part owns** `src/game/parts/<name>/` and `scripts/game/<name>.check.mjs`, its slice, every kind that begins with its name, and nothing else:

| File | What is in it |
| --- | --- |
| `rules.ts` | `export const part: Part` and `export const offers`. Pure |
| `words.ts` | `text`, the lines its `Say`s point at |
| `art.ts` | New sprites, made with `PAL`, `rect`, `poly`, `makeSprite` from `src/art.ts` |
| `paint.ts` | `painters` |
| `panel.tsx` | `panels`, if it has any |
| `sheet.tsx` | `sheets`, with the coverage note |

**Files two parts would have fought over** are all written in wave 0 and then belong to nobody: `package.json`, `tsup.config.ts`, the lists `src/game/parts/all.ts`, `painters.ts`, `panels.ts` and `sheets.ts` (every part is in them from the first day, as a stub at version 0; a version above 0 is what turns a part on), `src/game/offers.ts`, `src/Catalog.tsx`, `src/scene.ts`, `src/art*.ts`, `src/light.ts`, `src/game/page/`, `README.md` and `CLAUDE.md`. A part that needs one of them changed asks for it; one session makes that change alone.

**What a part may read:** the `World`, everything in section 4, and the offers below. `work` alone also reads every part's `jobs`, through `parts/all.ts`. It imports them from `src/game/offers.ts` and never from another part's folder. Until a part lands, its offers give the plain answer on the right.

```ts
export interface Offers { // src/game/offers.ts                                        // plain answer
  life: { eats(w: World, town: TownId): number }; // loads a day                       // one for each person
  river: { crossings(w: World, land: LandId): Thing[] }; // ways over that stand       // none
  night: { fireBy(w: World, land: LandId, c: Cell): Thing | null }; // lit, to sleep by // the nearest light of 7 cells or more within 40
  homes: { beds(w: World, town: TownId): number; bedless(w: World, town: TownId): number; asleep(w: World, who: PersonId): boolean }; // beds counted off Thing.beds; is their first step `sleep`
  work: { lacks(w: World, town: TownId): Goods; spare(w: World, town: TownId): Goods }; // read off Town.keeps and the store
  lead: { group(w: World, leader: PersonId): Person[]; mayLead(w: World, who: PersonId): boolean; keepsUp(w: World, who: PersonId): boolean }; // whoever `follows` them; false; false. keepsUp: do not send them to bed
  boar: { minds(w: World, land: LandId, c: Cell): boolean }; // is this his ground     // false
  wolves: { roam(w: World, land: LandId): boolean }; // are there any left to fear     // false
  away: { marks(w: World, town: TownId): { roof: boolean; nights: number; closed: boolean }; says(w: World, town: TownId): 'holds' | 'hurt' | 'falls' }; // all well; 'holds'
  food: { fields(w: World, town: TownId): Thing[] }; // none
  trips: { crew(w: World, trip: TripId): Person[]; food(w: World, trip: TripId): { has: number; day: number }; weather(w: World, land: LandId, t: Tick): 'fair' | 'rain' | 'wind' | 'cold'; slept(w: World, who: PersonId): { worn: boolean; health: number } | null }; // whoever has that `trip`; what they carry and what they eat in a day; 'fair'; null: homes' own table holds
  trades: { skill(w: World, who: PersonId, kind: string): 0 | 1 | 2 | 3 }; // 0
}
export declare const offers: Offers;
```

`offers.ts` is written so that a part's own `offers` replace the plain ones when its version is above 0. It looks the parts up when it is asked, never while loading, because they import it.

**The parts, their order and their briefs** are in [the build plan](build.md).

## 8. Changing the foundation later

1. A part asks and does not do it. One session changes the foundation, alone, in a change with nothing else in it.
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
| Every load and every head is accounted for | A sum does not meet |
| Near and far agree | More than section 1 allows |
| Nonsense in an entry | It throws, or changes anything |
| 200 random letters changed in a tail | It throws, or takes over 50 ms, or what it gives back does not open again |
| Walking at random for 9,000 ticks | Anybody is on shut ground or off the land |
| Walking by hand | From any place where a tap would get there, a heading held towards it stands still for over 2 seconds in more than 1 of 100 valleys (1 to 2 in the trial) |
| The land | One of eight places is missing (the tower may be) or cannot be reached, in 200 valleys |
| One second of a near land with 120 people | Over 4 ms here |
| 5,000 people in nine lands, 500 of them within 14 cells, by day and at night, one in five with a torch | A tick over 1 ms in the middle or 4 ms for the slowest of 100, an hour's beginning over 120 ms, a copy over 3 MB or 150 ms. With stand-ins 0.4 by day, 0.5 at night, 2, 103, 2.7 MB and 100 (**measured**, here) |
| The same with 1,000 in one spot | Never. It is written down: 0.8 by day, 0.9 at night, 2.6 (**measured**, here) |
| Somebody on a trip through an absence | They ate from afar, are more than a day hungrier, are down, or have moved after the first dawn |
| Everybody's `trip` and `follows` | One names nobody, or a line of `follows` comes round to itself |
| A week away with 120 people | Over 4 seconds here with the trial's `work`, which looks at everybody; 2.5 once `work` lands |
| `tidy` | A part reads a clock, a picture, or another part's folder; a kind that is made and is on no sheet; a `Say` with no words |
| `npm run check` and `npm run sweep` | One line differs |

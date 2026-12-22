# The foundation and the parts

How the game is built so that many hands can work at once without touching the same file. Numbers are guesses unless marked **measured**. Every `ts` block here was compiled with `strict`, and the rules in them were run on a small world (see 2.8).

## 1. What is kept, changed and dropped

`main` is `b5987c5`. Three branches hold work worth having. Line numbers are on the branch named.

| From | What | Verdict |
| --- | --- | --- |
| `genesis-valley` `src/seasons.ts` | `roll` (:113); `liveSeason` (:336), one pure step; `blocked` (:288), a reason beside each button | **Kept**: chance as a whole number with a fourth key, a day for a season, parts for one long function |
| | `landOf` (:119): soil, woods and winters rolled from the seed, not read off the map | **Kept**: it is why home needs no fractions |
| | `encodeLog`, `decodeLog` (:568, :573); halves (`half`, `handsOf` :180); `SEASONS`, `GOAL`, `rooted`; `wayThrough`, `wentWrong` (:642, :693); the four knacks (`Knack` :58) | **Dropped.** A long log does not fit an address, stores are in eighths, and a world has no last season to search back from. A knack is now one of the six jobs |
| `src/homestead.ts` | `homesteadOf` (:71), home with its towns and roads taken off; `pathTo` (:219) | **Kept for pictures only** (it uses `cos`, `atan2`, `hypot`). Becomes `Ground` |
| `src/scene.ts` | On the branch: `SceneExtra` (:4241), `extras` on `renderGenesis` (:4253), `untamed` (:956). From `main`: the stepped bake, `syncVeg`, buildings, sky | **Kept as it is.** `extras` is the way every new picture gets in |
| `src/TheValley.tsx` | next season's ground a step a frame (:347); people walked by the page (`castOf` :721, `step` :852) | **Kept**, moved. Its own clock, its one card and its words are dropped |
| `genesis-founder-walk` `src/play.ts` | walking rules 2: `maskToward` (:1058), `createWalker` (:1088), `stepWalker` (:1144); versioned links (:869) | **Kept** for show, never in the world or its log. Links stay on `/play` |
| `src/TheGenesis.tsx` | `followCam` (:802), `walkZoom` (:831), `WalkPad` (:2063) | **Copied** into the new page: they live inside one large component |
| `src/art.ts`, `src/scene.ts` | the new founder (`drawFounder` :2470), lantern, seen through trees, `carryLife` (:8683) | **Kept** |
| `sketch/rings` `src/rings.ts` | the grid of 80 x 92 lands (`cellBounds` :107); rows for bog, deep wood, scree and high ground in `gen.ts`, `types.ts`, `art.ts`, `scene.ts` | **Kept for pictures** |
| | `worldPlan`, `cellPlan` (:195, :255), which lay out the country with `sin` and `cos`; `?rings=` and its page | **Changed**: the land part decides in whole numbers and the picture follows. The page is dropped |

**What to land on `main`, in this order.** Tried in a scratch copy (**measured**):

1. `claude/genesis-valley`. It sits straight on `main`; no conflict.
2. `claude/genesis-founder-walk`. Two files conflict, `README.md` (2 places) and `package.json` (1). Keep both sides of each, but only one `sweep` line. `art.ts`, `scene.ts` and `Catalog.tsx` merge by themselves.
3. From `sketch/rings`, only `src/{rings,gen,types,art,scene}.ts`, `src/Catalog.tsx`, `scripts/ring-check.mjs` and `docs/play-rings.md`: no conflict. The branch whole conflicts in six files (`.gitignore`, `package.json`, `tsup.config.ts`, `src/index.ts`, `src/TheGenesis.tsx`, `site/src/pages/play.astro`) because it is older than `/play`.

With all three in, types pass, `npm run check` prints the same 1,511 lines as before, and the branches' own checks pass: 13 for walking, 60 seeds of rings, and the valley's rules over 40 valleys.

## 2. The foundation

It lives in `src/game/`. Rules: `types.ts`, `chance.ts`, `effects.ts`, `day.ts`, `save.ts`, `view.ts`, `offers.ts`, `index.ts`. Page: `page/TheGame.tsx`, `page/types.ts`, `page/device.ts`. Rules import nothing from the page, nor `gen.ts`, `scene.ts` or `art.ts`.

### 2.1 The words everybody shares (`types.ts`)

```ts
export type DayNo = number; // whole days since the world began; day 0 is the first of spring
export type TownId = `t${number}`; export type PersonId = `p${number}`;
export type LandId = `l${number}_${number}`; // l0_0 is home
export type PlayerId = `u${number}`; // u0 is the page itself, u1 the first player
export const PART_NAMES = [
  'land', 'people', 'work', 'building', 'drawing', 'hands', 'keeping', 'players', 'towns', 'danger', 'roads', 'morning', 'crown',
  'great', 'pack', 'drowner', 'toll', 'cough', 'swarm', 'hill', 'worm', 'dark', 'falseking', 'host', 'phone', 'together', 'sound',
] as const;
export type PartName = (typeof PART_NAMES)[number];
/** One day, in this order, always. Within a phase, parts go in PART_NAMES order. */
export const PHASES = ['land', 'jobs', 'danger', 'table', 'work', 'build', 'roads', 'people', 'towns', 'night'] as const;
export type Phase = (typeof PHASES)[number];
/** Every stock is kept in eighths of a sack, log, block or tool: a whole one a season is one a day. */
export const WHOLE = 8; export const SEASON = 8; export const YEAR = 32;
export const STOCKS = ['food', 'timber', 'stone', 'iron', 'tools', 'arms'] as const;
export type Stock = (typeof STOCKS)[number]; export type Stocks = Record<Stock, number>;
export const JOBS = ['farm', 'woods', 'build', 'craft', 'guard', 'care'] as const;
export type Job = (typeof JOBS)[number];
export type Health = 'well' | 'weak' | 'hurt' | 'sick';
export interface Settings { woods: 0 | 1 | 2; people: 1 | 2 } // chosen once, when a world begins
export const PLAIN: Settings = { woods: 1, people: 2 };
/** A line with its words left out. The words are in the `text` of the part named before the slash. */
export interface Say { key: `${PartName}/${string}`; with?: Record<string, string | number> }
export interface Person {
  id: PersonId; name: string; town: TownId; born: DayNo; // born may be below zero
  parents: PersonId[]; partner: PersonId | null;
  knack: Job; job: Job; practice: Record<Job, number>; // days of doing it; skill is read off this
  carries: 'tools' | 'arms' | null; health: Health; since: DayNo; // since when they are so
  held: PlayerId | null; // "stay as them": only this player changes their job
  busy: { by: PartName; until: DayNo; why: string } | null; // on a cart, in the muster: one claim at a time
}
export interface Grave { id: PersonId; name: string; town: TownId; born: DayNo; day: DayNo; parents: PersonId[]; how: string }
export interface Charter {
  lean: 'even' | 'food' | 'building' | 'craft' | 'guard'; door: 'open' | 'steady' | 'shut';
  smith: 'tools' | 'arms'; store: 1 | 2 | 4; help: 'none' | 'some' | 'all'; // store: seasons of food
  ifBad: 'hold' | 'shelter' | 'leave'; ifCrownFalls: 'heir' | 'wait'; // the heir's name is kept by crown
  alarm: 'guard' | 'keep'; // when it could fall: lean on guard by itself, or keep to `lean` because you said so
}
export interface Town {
  id: TownId; name: string; land: LandId; founded: DayNo; lost: DayNo | null;
  speaks: PlayerId; // the player who speaks for it: sets its charter and works, answers its matters
  stock: Stocks; charter: Charter;
  beds: number; water: boolean; wall: 0 | 1 | 2 | 3 | 4; // open, fence, stakes, wall, wall and tower
  crown: PersonId | null; // the king or queen this town answers to
  gate: Newcomer[]; // strangers waiting for your answer, three at most
  heard: DayNo; // the last day an order from a player did something here
}
export type Newcomer = Pick<Person, 'name' | 'born' | 'parents' | 'knack'>;
/** Something coming, told ahead. The bubble over a town and the notice on a phone are both this. */
export interface Sign {
  id: `${PartName}/${string}`; town: TownId | null; land: LandId | null;
  told: DayNo; due: DayNo; strength: number; say: Say;
}
/** A choice brought to you. `usual` is what the town does by itself when `by` comes. If it was raised while you were
 * away, `by` moves on a day for every day you are gone, so none of your time to answer is lost. */
export interface Matter {
  id: `${PartName}/${string}`; town: TownId; who: PersonId | null; told: DayNo; by: DayNo;
  say: Say; options: { id: string; say: Say }[]; usual: string;
}
/** Something that happened. 3 must be told after an absence, 2 if there is room, 1 only if asked. `book` keeps it for good. */
export interface NewsLine { day: DayNo; weight: 1 | 2 | 3; book?: true; town: TownId | null; who: PersonId[]; say: Say }
/** One line of the log. A part makes its own kinds under its own name; nobody else has to know them. */
export interface Order { by: PlayerId; dev: string; day: DayNo; seq: number; kind: `${PartName | 'world'}/${string}`; data: unknown }
export interface World {
  seed: number; settings: Settings;
  players: PlayerId[]; gone: PlayerId[]; // everybody who ever joined, and which of them have left
  rules: Partial<Record<PartName | 'world', number>>; // the version each part was at
  day: DayNo; // the next day to be lived
  /** Not null on every day lived while you are away, the days still to live, at each pace. A part never
   * reads it: it asks `pace(w)`, because the numbers in it depend on when you come back, and `forecast` cannot know that. */
  away: { full: number; slow: number } | null;
  /** The absence `away` belongs to, and how many full-pace days it has used, and the town it cost. It ends when a
   * whole day is lived with you there, not before, so a shorter visit carries on the same one. */
  absence: { since: DayNo; used: number; lost: TownId | null } | null;
  nextId: number;
  towns: Record<TownId, Town>; people: Record<PersonId, Person>; dead: Record<PersonId, Grave>;
  slices: Partial<Record<PartName, unknown>>; // one each, plain JSON, whole numbers
  signs: Sign[]; matters: Matter[]; news: NewsLine[];
}
type Set<T, K extends keyof T> = Partial<Pick<T, K>>;
/** Everything a part can do to the world. Closed: a new kind is a change to the foundation. */
export type Effect =
  | { do: 'add' | 'take'; town: TownId; what: Stock; n: number } // take: as much as there is
  | { do: 'pay'; town: TownId; cost: Partial<Stocks>; then: Effect[] } // all of it, or nothing happens
  | { do: 'hold'; who: PersonId; until: DayNo; why: string; then: Effect[] } // first to ask has them
  | { do: 'free'; who: PersonId } | { do: 'practise'; who: PersonId; job: Job; n: number }
  | { do: 'move'; who: PersonId; to: TownId } | { do: 'health'; who: PersonId; to: Health }
  | { do: 'arrive'; town: TownId; who: Newcomer } // born; or off the road, who waits at the gate while you are away
  | { do: 'admit'; town: TownId; n: number; in: boolean } // answer whoever is nth at the gate
  | { do: 'die'; who: PersonId; how: string } // what they carried goes back in the store, and a crown is laid down
  | { do: 'wall'; town: TownId; by: 1 | -1 }
  | { do: 'person'; who: PersonId; set: Set<Person, 'partner' | 'job' | 'carries' | 'held'> }
  | { do: 'town'; town: TownId; set: Set<Town, 'name' | 'charter' | 'beds' | 'water' | 'crown'> }
  | { do: 'found'; land: LandId; name: string; from: TownId; by: PlayerId; who: PersonId[]; bring: Partial<Stocks> }
  | { do: 'fall'; town: TownId; to: TownId | null } // whoever is left walks to `to`; while you are away, one town at most and never home
  | { do: 'slice'; value: unknown } // your own, whole
  | { do: 'ask'; kind: `${PartName}/${string}`; data: unknown } // another part's order, given as u0, at once
  | { do: 'sign'; sign: Sign } | { do: 'unsign'; id: Sign['id'] }
  | { do: 'matter'; matter: Matter } | { do: 'news'; line: NewsLine };
/** Who may set which plain fields. Everybody else asks through that part's offers, or uses a verb above. */
export const OWNERS: Record<string, readonly PartName[]> = {
  partner: ['people'], job: ['work'], carries: ['work'], held: ['work'],
  name: ['towns'], charter: ['towns'], beds: ['building'], water: ['building'], crown: ['crown', 'falseking'],
};
/** A thing standing in a land, for the pictures: which place, and which one there. Never a coordinate. */
export type Place = 'fire' | 'plot' | 'field' | 'wood' | 'stone' | 'iron' | 'water' | 'road' | 'gate' | 'edge';
export interface Spot { place: Place; n: number }
export interface Thing { id: string; kind: `${PartName}/${string}`; at: Spot; look: Record<string, string | number> }
/** What you have picked on the screen; and something you could do with it, for the card and for a list of orders. */
export type Picked = { what: 'person'; id: PersonId } | { what: 'town'; id: TownId } | { what: 'land'; id: LandId } | { what: 'thing'; id: Thing['id'] };
export interface Choice { kind: Order['kind']; data: unknown; say: Say; cost?: Partial<Stocks> }
/** A land as far as you know it. `facts` is empty until somebody has been there and come back. */
export interface LandView { id: LandId; seen: boolean; facts: Record<string, string | number> }
export interface Part {
  name: PartName;
  version: number; // 0 is an empty stub; raise it whenever the same log could give another world
  /** Your slice from an older version's. `from` 0 is no slice yet: a new world, or a part that is new to it. */
  upgrade?(slice: unknown, from: number, w: World): unknown;
  /** Is something due today that must not happen without you? Asked before a day away is lived. One yes ends the days away. */
  waits?(w: World): boolean;
  phases?: Partial<Record<Phase, (w: World) => Effect[]>>;
  /** Why this order cannot be given now, for the button; null when it can. */
  whyNot?(w: World, o: Order): Say | null;
  order?(w: World, o: Order): Effect[]; // an order that makes no sense any more gives []
  answered?(w: World, m: Matter, option: string): Effect[]; // your own matters only
  choices?(w: World, by: PlayerId, picked: Picked | null): Choice[]; // your own orders that fit it, even those `whyNot` would stop
  things?(w: World, land: LandId): Thing[];
  lands?(w: World): LandView[]; // the land part's alone
  facts?(w: World, town: TownId): Record<string, string | number>; // for the town's card
  text?: Record<string, string>; // 'born': '{name} was born.'
}
```

### 2.2 What it offers

```ts
export declare function roll(seed: number, what: string, place: string, day: number): number; // uint32: mulberry32(hashSeed(key))
export declare function chanceIn(seed: number, what: string, place: string, day: number, n: number, d: number): boolean; // n in d
export declare function pickOf(seed: number, what: string, place: string, day: number, n: number): number; // 0 to n - 1
export declare function townsOf(w: World): Town[]; // standing ones, in order of id
export declare function peopleOf(w: World, town?: TownId): Person[]; // in order of id
export declare function pace(w: World): 'open' | 'away' | 'slow';
export declare function mayFall(w: World, town: TownId): boolean; // ask before you send `fall`: while you are away, one town and never home
export declare function applyEffects(w: World, part: PartName, list: readonly Effect[], bag: Bag): void;
export declare function startWorld(seed: number, settings?: Settings, parts?: readonly Part[]): World;
export declare function stepDay(w: World, orders: readonly Order[], parts?: readonly Part[]): Step; // Step: { world, done, refused }
export declare function waiting(w: World, parts?: readonly Part[]): PartName | null; // the part that would stop an absence here
export declare function runTo(w: World, log: readonly Order[], to: DayNo, parts?: readonly Part[], each?: (s: Step) => void): World;
export declare function newSave(id: string, seed: number, now: number, settings?: Settings, dev?: string): Save;
export declare function addOrder(s: Save, by: PlayerId, kind: Order['kind'], data?: unknown): Save; // for the start of day s.day
export declare function pack(s: Save, w: World): Save; // take a full copy; what was lived moves from `log` to `old`
export declare function openWorld(s: Save, parts?: readonly Part[]): Opened; // the world, or 'newer', or 'damaged'
export declare function checksum(w: World): number; // hashSeed over JSON with sorted keys
export declare function awayFrom(closedAt: number, now: number, carry: number, used?: number): { full: number; slow: number; carry: number };
export declare function whenClosed(s: Save, day: DayNo, used?: number): number; // the real moment a day begins, if you close now
export declare function forecast(s: Save, w: World, parts?: readonly Part[]): { sign: Sign; at: number }[];
export declare function closing(s: Save, now: number, into: number): Save; // the page is hidden or closed, part of the way through a day
export declare function comeBack(s: Save, w: World, now: number, parts?: readonly Part[], each?: (s: Step) => void): { save: Save; world: World; waits: PartName | null };
export declare function viewOf(w: World, land: LandId, waiting?: readonly Order[], parts?: readonly Part[]): WorldView;
export declare function choicesOf(w: World, by: PlayerId, picked: Picked | null, parts?: readonly Part[]): Choice[];
export declare function wordsOf(s: Say, parts?: readonly Part[]): string;
```

**The four things in a roll** are the seed, what is being asked, where or who, and the day. So a different choice in summer never changes the winter, and a new part never moves an old part's luck. `n * d` stays below two to the fifty-third, so nothing is rounded.

### 2.3 One day

`stepDay` copies the lists of the world it was given, never altering it, and then:

1. Lets go of people whose `busy.until` has come, and drops news older than 16 days that is not for the `book`.
2. Asks `waits` if you were leaving today. Takes this day's orders, by player, then number, then device, whatever order the log keeps them in. The page (`u0`) comes first, but `world/away` last, so what you ordered before you left is done as if you were there. The foundation answers `world/rules`, `world/join`, `world/leave`, `world/hand` (a town to another player), `world/answer` and `world/away`. The rest go to the part named before the slash. An order from a stranger or somebody gone, or one that throws, does nothing. One that did something sets `heard` on the towns it named.
3. Answers every matter whose day has come with its `usual`.
4. Goes through `PHASES` (jobs first, so a post is filled before a raid). In each, every part in turn is handed the world as the part before left it, and its effects are applied at once.
5. Moves the day on, and takes one off `away`: the full-pace days first, then the slow. If any are left, it asks every part `waits` about the day to come.

**Two wanting the same thing.** Whoever comes first in that order is served, and the other gets nothing at all, never half:

- *A sack.* `pay` takes the whole cost or none, and what is in `then` happens only if it was paid. `take` is for losses and meals: as much as there is. A store is never below nothing.
- *A person.* `hold` fails if they are held, with everything in its `then`. Only the holder may move or free them. A held person does no other work.
- *A field of a record.* Only the part named for it in `OWNERS` may set it. Others use a verb (`wall`, `move`, `health`) or `ask` that part, which gets it as an order from `u0`, straight after, and does it as its own. An order meant only for parts must check `by === 'u0'`.
- *Your attention.* A fourth matter for one player is refused, and the part offers it again another day. A sign less than a season ahead is refused.

**`Step` tells all of it.** `done` lists every effect that was done, with the sacks and heads it really brought in or took out, so "nothing from nothing" is a sum over it. `refused` lists the others: `mistake: true` means the part is wrong (no such person, not a whole number, not its field) and fails its check, while "not enough" is ordinary. **In a phase a part sees `w` as it stands, not its own effects**, so it keeps its own count when it hands out several things from one store.

**While you are away** `pace(w)` says "away" or "slow". A part reads that and never the numbers in `w.away`, which `forecast` cannot know. The foundation keeps these:

- *Strangers* go to the `gate`, three a town at most, and nobody is let in.
- *The eve.* A part whose `waits(w)` is true will not have this day lived without you. The days left are dropped, `away` becomes null and the whole world stands there: later absences add nothing, and no hours are saved up. `waits` is asked before the first day away and before each one after, on the world as that day finds it, so it must be pure and quick. The log keeps the absence as it was asked for; `Save.day` says how far it got. **An order or an answer never does harm on its own day:** if it brings on something `waits` guards, that comes the day after at the earliest. `waits` is asked before the day's orders, so without this rule an order given as you leave could bring the harm down behind your back.
- *One absence.* `absence` holds the day it began and the full-pace days used. Only a day lived with you there clears it, and **the page never lives one you have not seen whole**: your first day back starts from nothing, while the hours left over stay aside in `carry`, and `closing` adds the part of a day you did see. So the rules need no order to tell them, a look of three seconds ends nothing, and no time is lost.
- *Matters.* One raised in this absence waits: its `by` moves on a day for each day away, and counts again once you are there. One from before you left is settled on its day. Three at most in all; a part refused a fourth asks another day. **A raid is no matter while you are away**: danger does at once what the charter says, and raises nothing.
- *Lost towns.* While you are away `fall` takes one town in one absence, whoever sends it, and never home; `absence.lost` holds which. A part asks `mayFall` first, and strips the town if it may not.

**One town a year** is for raids only, and danger keeps it in its slice: the day it last took one, 32 days or more ago.

**When a player leaves** (`world/leave`), their name goes into `gone`, whoever they held is free, and their waiting matters get the `usual` answer. Their towns keep them as speaker and run by charter, until `u0` hands them over. The thirty days are counted by the service, since no rule reads a clock. `world/join` brings them back.

### 2.4 Whole numbers

Two devices need not agree on the last digit of `Math.sin` and its kind, and `gen.ts` uses those on 61 lines (the river at :1029, for one). One digit can become one sack and then another world. So in the rules there are no fractions, no `Math` beyond `floor`, `min`, `max`, `abs` and `imul`, no clock, no `Math.random`, no `localeCompare`; walk lists by `townsOf` and `peopleOf`.

**What the rules take from home's map** is two facts: where the river comes in and where it goes out. The page finds the side and the nearest whole tile once, when a world is made, and writes them as its first order, `land/river`. From then on they are in the log and nobody measures again. Everything else about home (soil, woods, stone, iron, grade 0) is rolled or fixed, and the picture follows it: thin woods means that `Ground` leaves out more of the map's trees. The land part writes each land's facts into its slice the first time they are needed, so a later version cannot move iron from under a town. If a rule ever needs one more fact from a picture, it goes the same way: measured once by the page, made whole, written as an order.

### 2.5 Saving, coming back, and the week ahead

```ts
export interface Save {
  format: 1; id: string; dev: string; // names the page makes up once, for the file and for this device
  seed: number; settings: Settings;
  day: number; // how far the world has been lived; the log alone does not say
  copy: { world: World; sum: number } | null; // the last full copy; null is a world never copied
  log: Order[]; // since the copy
  old: Order[]; // before it, kept for the story and never needed to open
  seq: Partial<Record<PlayerId, number>>;
  closedAt: number; carry: number; // real milliseconds, for the page only; `carry` is time not yet lived
}
export type Opened = { ok: true; world: World; save: Save } | { ok: false; why: 'newer' | 'damaged' };
```

**What `world = f(seed, log)` means here.** Exactly: the world on day *D* is a function of the start, the log and *D*. The log does not say how long you sat and watched, so `day` is kept beside it. In a shared world the service keeps `day`.

**When rules change it is weaker.** Each part has a version. On opening, if any differs from the one in the copy, `world/rules` is written into the log at the start of the copy's day, each changed part's `upgrade` runs once, and life goes on by the new rules. The old code is gone, so living that log again from day 0 gives *another* world (**measured**, it does). From then on the copy is the truth and `old` is only its story. Days since the last copy are lived again under the new rules, so the page takes a copy every season, before an update and when hidden, and stores after every order. A part's stub is version 0, so **a new part joins an old world the same way**: `upgrade(undefined, 0, w)`.

- A copy whose sum is wrong is lived again from the log, if the rules never changed. Otherwise it is `damaged`, and the keeping part tries the copy before. A save from newer rules is `newer`: say so and leave it alone.
- **Away:** full days are three real hours, 56 less `absence.used`, then slow days of 21 hours. The rest is carried. The page counts an open minute as a closed hour in `carry`. No absence adds more than 1,024 slow days, in case a clock is years out. `comeBack` stops early if a part waits, and says which.
- **`forecast`** is given `closing(s, now, into)`, never the save as it stands, whose `closedAt` and `carry` are old while you play. It lives what is left of the week in private, as far as the eve, and gives each new sign with the hour you would find it. It keeps nothing. Run it after every order and every few minutes, never only on closing.

### 2.6 What pictures may read

```ts
export interface WorldView {
  seed: number; day: number; season: 0 | 1 | 2 | 3; dayOfSeason: number; year: number;
  pace: 'open' | 'away' | 'slow';
  land: LandId; // the land being looked at; `people` and `things` are only what is in it
  lands: LandView[];
  towns: (Town & { count: number; facts: Record<string, string | number> })[];
  people: Person[]; things: Thing[];
  signs: Sign[]; matters: Matter[]; news: NewsLine[];
  waiting: readonly Order[]; // given, and not yet lived
}
```
The hour of the light, the weather between two days and where people walk are the page's own, and follow the season: a day of three minutes has no sunset of its own. A `Thing` says "the third plot", and the `Ground` says where that is.

### 2.7 The page

```ts
/** Everything that is the machine's and not the game's. The page has one, a phone wrapper another, a check a third. */
export interface Device {
  now(): number; // the only clock there is
  list(): Promise<{ id: string; when: number }[]>; load(id: string): Promise<Save | null>; store(s: Save): Promise<void>;
  book(notices: { at: number; title: string; words: string }[]): Promise<boolean>; // all of them again; false when it cannot
  share(name: string, text: string): Promise<void>; open(): Promise<string | null>; // a save, as a file
}
/** One land made ready to stand on. Floats are welcome from here down: no rule can see them. */
export interface Ground { land: LandId; map: GenesisMap; at(s: Spot): Vec2; open(gx: number, gy: number): boolean }
/** Turns one kind of thing into sprites for the `extras` of renderGenesis. */
export interface Painter { kinds: readonly Thing['kind'][]; draw(t: Thing, v: WorldView, g: Ground, clock: number): SceneExtra[] }
/** What every panel is handed. `before` and `told` are the world as you left it and all that happened since. */
export interface PanelProps {
  view: WorldView; before: WorldView | null; told: NewsLine[]; me: PersonId | null; ground: Ground | null;
  device: Device; save: Save; load(s: Save): void;
  picked: Picked | null; pick(p: Picked | null): void; // a tap in the picture or in a list
  choices(p: Picked | null): Choice[]; // every part's orders for it: the card need not know them
  whyNot(kind: Order['kind'], data?: unknown): Say | null;
  give(kind: Order['kind'], data?: unknown): void;
  speed: 'still' | 'open' | 'hurry' | 'until'; setSpeed(s: PanelProps['speed']): void;
  look(land: LandId): void; be(who: PersonId): void;
}
export interface Panel { slot: 'top' | 'side' | 'card' | 'foot' | 'whole'; Show: ComponentType<PanelProps>; css: string }
/** A part's own sheet on /catalog, with its coverage note. A kind that is painted and in no sheet fails `check:game`. */
export interface Sheet { title: string; kinds: readonly Thing['kind'][]; note: string; Show: ComponentType }
```
`TheGame.tsx` does this much: opens or starts a save, comes back, steps a day each three minutes (one when hurrying, none when still; "until" stops at a new sign or matter), draws the `extras` of every painter, walks one person, mounts every panel in its slot with its CSS, keeps what is `picked`, and calls `closing`, `load` and `store`. An order shows at once through `view.waiting` and counts from the next day. No other code reads the clock or touches storage. The card lists `choices(picked)`, each with its cost, and asks `whyNot` for each; so a new part's orders are on it without anybody touching `hands`. Nothing is shown twice: when a day is lived, pictures move from the old view to the new one.

### 2.8 What was tried

A tiny world with two real parts and 25 empty stubs, in Node, **measured**:

| Law | Result |
| --- | --- |
| Same log, same world, however the log is stored | 40 of 40 worlds, 200 days, two players, one absence |
| A copy on any day and the rest of the log equal the whole log | 1,005 of 1,005 |
| 58 days away in one go equal the same days one by one | 40 of 40 |
| With a part that waits on day N, 58 days away stop at N, twice the same, and equal living to N one by one; more time away then moves nothing; the log or an older copy stops there too | 40 of 40 each |
| Looking in, for three seconds or longer, does not start the week again and loses no time; one whole day there does | yes |
| One town in one absence, whoever takes it, and never home | yes |
| Every sack and every head is in `done` | 8,000 of 8,000 days |
| Orders given before leaving, posts filled before a raid, the tool and crown of the dead, matters that wait, leaving and handing over, 49 senseless orders, stubs that change nothing, a part joining an old world, newer and damaged saves | all hold |
| 1,259 people | 1.5 ms a day, a copy is 321 KB, its sum takes 5 ms |

The limit is 4 ms a day at 1,000 people with **every** part in. So touch only people whose state changed, and give `practise` once a season. Building a part changed no file but its own. Not tried: other browsers, a phone, and the page itself.

## 3. The parts

### Files that everybody would have fought over

| File | Settled |
| --- | --- |
| `package.json`, `tsup.config.ts`, `.github/workflows/check.yml` | Foundation, once: `./game` and `./TheGame`, entries `src/game/index.ts` and `src/game/page/TheGame.tsx`, script and CI step `check:game`. It runs every `scripts/game/*.check.mjs` it finds, among them `tidy`: no part reads a clock, `w.away`, a picture or more than another's offers, and every kind that is painted is named in a sheet. `npm run check` stays as it is |
| `site/scripts/ab.mjs` | Foundation, before anything lands: cases for `/`, `/play` and `/days`. Every landing takes the pictures before and after and compares them, and so does CI where there is a Chrome |
| `site/src/pages/world.astro` | Foundation. The game's own address, `/world` |
| `src/index.ts` | Not touched. The game is `@codemanethan/genesis/game` |
| `src/Catalog.tsx` | Foundation, once: `<GameSheets />`, which lists every part's sheet with its coverage note |
| `src/art.ts`, `src/scene.ts` | Only **drawing**. New sprites go in the part's own picture file and import `PAL`, `rect`, `poly`, `shade`, `makeSprite` |
| `src/gen.ts`, `src/types.ts` | Nobody, after the rings rows land |
| `README.md`, `CLAUDE.md` | Foundation, one section each. A part's notes are `src/game/parts/<name>/README.md` |
| The page and its CSS | Foundation. A part adds a `Panel`; its class names begin `g-<name>-` |
| Words | In the part's `text`. The save holds keys, so words can change freely |
| The four lists `all.ts` | Written once by `scripts/game/stubs.mjs`, which also makes every stub |
| `src/game/offers.ts` | Foundation. All the shapes below are in it from the first day, and each stub gives a safe plain answer |

**Every part owns** `src/game/parts/<name>/`, `src/game/pictures/<name>.ts` (`painters`), `src/game/ui/<name>.tsx` (`panels`), `src/game/catalog/<name>.tsx` (`sheets`) and `scripts/game/<name>.check.mjs`; its slice; and orders called `<name>/…`. **No part may touch** another part's files or slice, the foundation, or the old engine. It reads others by `import { offers as land } from '../land/index.ts'`. **Each is checked alone** by its own script, against stubs or the real parts, and by the laws in 2.8. `swap(offers, {…}, run)` in `scripts/game/lib.mjs` gives another part's offers other answers for one run: work can prove that posts are filled, and people that `room` is kept, before there is any danger. Below, only what is special is said.

**Who draws and minds what is on the screen:**

| What | Whose |
| --- | --- |
| The crowd walking about | drawing |
| The card of a person, town, land or thing; carrying on as the child of somebody who died | hands |
| Matters, and the hint when there is nothing to settle | towns. Until it lands, the page shows a plain list |
| "Will hold" and the rest, as you close | danger |
| A new world, choosing between worlds, and the page when a world is over | keeping |
| Playing with no network | keeping in a browser, phone in an app |
| Names, and somebody at the gate when one person is left | people |
| Sending people back to an empty home. A town beyond home that empties, for any reason, is lost, as if it had fallen | towns |
| Counts of how it plays | players |
| The short film of a world | players, told by morning's lines |
| Sound | **sound**, a small part of its own after wave 2. The name is kept for it |

### First wave

**land.** *Reads* nothing. *Orders* `land/river` (from the page), `land/change` (from parts), `land/scout {who, land}`: holds that person some days, then the land is seen and they say one line. *Offers*:
```ts
export type LandKind = 'wold' | 'oldwood' | 'high' | 'bog';
export type Amount = 0 | 1 | 2; // none or thin, fair, rich
export interface LandFacts {
  id: LandId; kind: LandKind; grade: 0 | 1 | 2 | 3 | 4 | 5;
  soil: Amount; woods: Amount; water: Amount; stone: 0 | 1; iron: 0 | 1;
}
/** Where water or a way passes over a border: side 0 up, 1 right, 2 down, 3 left, and how far along it in whole tiles. */
export interface Crossing { what: 'river' | 'road' | 'path'; side: 0 | 1 | 2 | 3; at: number }
export interface LandOffers {
  factsOf(w: World, id: LandId): LandFacts;
  beside(id: LandId): LandId[]; // the four next to it
  seen(w: World, id: LandId): boolean; // somebody has been and come back; no town before that
  where(id: LandId): [right: number, down: number]; // lands from home; the north is below zero
  apart(a: LandId, b: LandId): number; // steps from land to land
  river(w: World, id: LandId): { name: string; slow: boolean; down: LandId | null } | null; // one water, one name
  change(w: World, id: LandId, set: Partial<Omit<LandFacts, 'id'>>): Effect; // an `ask`: a danger that leaves better ground
  crossings(w: World, id: LandId): Crossing[]; // both lands on a border always give the same place
  winter(w: World, year: number): Amount;
  sky(w: World, id: LandId, day: number): 'fair' | 'rain' | 'dry' | 'snow';
}
```
*Owns also* the agreed places where rivers, roads and paths cross a border, rolled from the border and not from either land. Drawing only paints them. *Things*: woods, stone, iron, water. *Not:* `rings.ts`, towns. *Check:* 200 seeds, facts never change, both sides of a border agree, home is grade 0. *First:* nothing.

**people.** Age, meals, health, pairs, births, strangers, death. *Reads* `land.winter`, `building.dry`, `danger.grow`, `crown.most`. *Orders* `people/live {who, town}` (if two players speak for the two towns, the other gets a matter), `people/welcome {town, n, in}`. *Offers*:
```ts
export interface PeopleOffers {
  years(w: World, p: Person): number; // whole years: helps at 3, grown at 6, old at 36
  eats(w: World, town: TownId): number; // eighths of a sack a day
  room(w: World, town: TownId): number; // how many more it can take: beds, food, danger.grow and crown.most. For births, the gate and moving in
  kin(w: World, p: PersonId): PersonId[]; // living parents, children, brothers, sisters, partner
  ties(w: World, town: TownId): Partial<Record<TownId, number>>; // of its people, how many have a parent, child or partner in each other town
}
```

**The guard grows before the town does:** `room` is never more than `danger.grow` or `crown.most` leaves. Births, the gate and `people/live` all ask it of the town they go to. While one person is left in a world, somebody comes to the gate every season. *Not:* jobs. It has its own maker of names: `founderNames` gave only 476 different ones for 1,000 people (**measured**). *Check:* 60 years of births and deaths, nobody lost between living and dead, births on the slow pace no more than deaths, `room` respected. *First:* nothing; it starts from the plain life in the foundation.

**work.** Jobs each season; the crop from sowing to reaping; wood, stone (build) and iron (craft) brought in; tools and arms made. *Reads* `land.factsOf`, `people.years`, `building.fields`, `danger.worst`, `towns.lean`, the charter's `smith`. *Orders* `work/learn {who, job}`, `work/carry {who, what}`, `work/stay {who, on}`, `work/bare {town, year}` (sow nothing), and from parts `work/idle` and `work/spoil`. *Offers*:
```ts
export interface WorkOffers {
  skill(p: Person, job: Job): 0 | 1 | 2 | 3;
  free(w: World, town: TownId): Person[]; // grown, able, not held by anybody
  makes(w: World, town: TownId): Stocks; // a day, as things stand
  crop(w: World, town: TownId): { sown: number; standing: number; ripe: boolean }; // fields sown, and eighths of food on them
  bare(w: World, town: TownId, year: number): boolean; // nothing is sown that year, by order
  spoil(w: World, town: TownId, n: number): Effect; // eaten, drowned or trampled where it stands: an `ask`
  mine(w: World, town: TownId): { days: number; idle: number; out: number }; // days dug in all, days since, iron so far
  idle(w: World, town: TownId, what: 'mine' | 'woods', until: DayNo): Effect; // leave it alone until then: an `ask`
}
```
An empty guard post is filled before any other job: the promise "will hold" rests on it. `mine` counts, in this part's slice, each day iron is dug. *Not:* eating, building. *Check:* a master with the knack and a tool does two and a half times the work; no person has two jobs; output in whole eighths. *First:* nothing.

**building.** One work in hand and three lined up, houses, fields cleared, wall, beacons; beds, water, dry room. *Reads* `work.free`, `land.factsOf`, `towns.lean`, `town.crown` (a stone wall or tower needs one). *Orders* `building/plan {town, what}`, `building/drop`, and `building/pull` (from parts). *Offers*:
```ts
export interface BuildingOffers {
  fields(w: World, town: TownId): number; // cleared ones; what grows on them is work's
  standing(w: World, town: TownId, what: string): number; // 'house', 'store', 'beacon', 'school' …
  dry(w: World, town: TownId): number; // eighths that will keep
  pull(w: World, town: TownId, what: string, n: number): Effect; // knock down or flood: an `ask`
}
```
*Not:* who does the work, or what grows on a field. *Check:* nothing is built unpaid, no more fields than the land holds. *First:* nothing.

**drawing.** No rules. *Owns also* `src/scene.ts`, `src/art.ts` and `src/game/page/ground.ts` (the foundation writes a first one, for home; drawing makes it any land). *Reads* `WorldView`, and `crossings` through things. *Offers* several lands in one frame, the country view, shared figures. *Check:* `npm run check` and the pixel captures of `/`, `/play`, `/days` unchanged, and the limits in section 6. *First:* the page (F2).

**hands.** Touch, keys, tap to walk, the thumb pad, picking, being somebody, the card. *Offers* the panel `card`, which shows whatever is `picked`, from its `facts` and its `choices`. *Not:* anything that lasts; walking is never in the world. *Check:* in a browser at 390 x 844 and 1280 x 800, every order can be reached with one thumb. *First:* the page (F2).

**keeping.** `page/device.ts`: the last three copies in the browser's store, files out and in, the list of worlds. *Reads* `Save`, `openWorld`. *Not:* the shape of a save. *Check:* closed at any moment, an older copy opens; a full disk is said, not lost. *First:* nothing.

**players.** No part of the game: `scripts/game/players/`, the thirteen players and the limits in [testing](testing.md). They see `WorldView` and give orders, nothing else. *Check:* the same report twice. *First:* starts with the foundation, is useful when land, people, work and building are in, and gains a player with each wave.

### Second wave

**towns.** The charter, each town's own mind, matters, founding, who speaks. *Reads* everything above, `danger.outlook`, `danger.lend`. *Orders* `towns/charter`, `towns/found {land, from, who, name}` (a seen land, eight people, from about 34), `towns/help`. *Offers*:
```ts
export interface TownsOffers {
  speaks(w: World, by: PlayerId, town: TownId): boolean; // may this player order this town? u0 always may
  lean(w: World, town: TownId): Charter['lean']; // what it leans on today: ask this, never the charter
  size(w: World, town: TownId): 'camp' | 'village' | 'town' | 'city';
  spare(w: World, town: TownId, what: Stock): number; // above what its charter keeps
}
```
Every order that names a town must ask `speaks`. **Leaning on guard by itself:** the charter's `lean` stays what you set. From the day `outlook` is "falls" until it is "holds", kept in this part's slice, `lean()` answers "guard", unless the charter's `alarm` is "keep", which is how it records that you told it not to. *Not:* a `usual` answer that founds, crowns, marches or gives a town up. *Check:* a world left alone never founds; at most three matters a player. *First:* people, work, building.

**danger.** Grades told, signs, raids, guards counted, breaches, a town lost. *Reads* `land.factsOf`, `work`, `roads.helping`, `town.founded` (two quiet years). *Orders* `danger/raid` (from parts). *Offers*:
```ts
export type Outlook = 'holds' | 'hurt' | 'falls';
export interface DangerOffers {
  defence(w: World, town: TownId): number; // in halves, so that a fence is a whole number
  worst(w: World, town: TownId): number; // the smaller of the land's limit and a third of the people, never under 2
  outlook(w: World, town: TownId): Outlook; // defence against that worst
  grow(w: World, town: TownId): number; // how many more could live there and it still hold; 999 if it does not hold now
  lend(w: World, town: TownId): number; // how many guards could leave and it still hold; 0 if it does not hold now
  refuge(w: World, town: TownId, n: number): TownId; // for n on foot: the nearest that can take them and still hold, else home
  raid(w: World, town: TownId, strength: number, id: string, say: Say): Effect; // an `ask`: a sign now, a raid a season on
}
```
A raid's strength on the day is the smaller of what the sign told and `worst` that day, so a town that shrank is not met by a band drawn for a larger one. A lost town's people go to its `refuge`, which any part may ask. `grow` and `lend` are the sums of `outlook` turned round. It takes its own signs down when their day is past. *Check:* "will hold" is never broken; in 500 worlds and three lengths of absence, one town lost at most, never home, two thirds walk out; every raid had its sign. *First:* land, people, work, building.

**roads.** Roads, carts, trade, runners, help, beacons. *Reads* `towns.spare`, `danger.lend`, `land.crossings`, `building.standing`. *Orders* `roads/open`, `roads/shut`, `roads/help {from, to, n}`, and from parts `roads/send` and `roads/block {a, b, until}`. *Offers*:
```ts
export interface Way { a: TownId; b: TownId; through: LandId[]; open: boolean } // both ends are in `through`
export interface RoadsOffers {
  ways(w: World): Way[]; // every road there is
  days(w: World, a: TownId, b: TownId): number | null; // null when there is no way
  send(w: World, a: TownId, b: TownId, what: Partial<Stocks>, who: PersonId[]): Effect; // an `ask`
  helping(w: World, town: TownId): PersonId[]; // who has come from elsewhere to stand with it today
  block(w: World, a: TownId, b: TownId, until: DayNo): Effect; // an `ask`: something is in the way
  shut(w: World, a: TownId, b: TownId): boolean;
  lit(w: World, a: TownId, b: TownId): boolean; // beacons all the way
}
```

**Helpers:** by its charter a town never sends more guards than its `danger.lend`. Your own order may, and so may a muster: the button then says which towns will stop holding. A cart is goods taken with `pay` and kept in this part's slice until it comes in. *Check:* every sack sent arrives, is lost by the sixteenth, or is on the road; nobody travels twice at once. *First:* people, building.

**morning.** No rules beyond a pure `tell(before, after, told)`, five lines at most and one thing to look at first; and the chronicle from lines marked `book`. *Check:* nothing of weight 3 is left out. *First:* nothing.

### Third wave

**crown.** Offering, heirs, the household, granary, muster, healers' house and school, a king's death. *Reads* `people.kin`, `roads.days`. *Orders* `crown/offer`, `crown/heir {town, who}` (names one, kept here), `crown/teach`, `crown/march`. *Offers*:
```ts
export interface CrownOffers {
  realm(w: World, town: TownId): TownId[]; // itself alone when there is no crown
  most(w: World, town: TownId): number; // how many may live there: 119 without a crown
  ready(w: World, town: TownId): boolean; // it may be offered one: 90 people, and none it answers to
  wait(w: World, town: TownId): number | null; // days until its crown works: 0 when it does, null when nobody wears it
  muster(w: World, town: TownId): PersonId[]; // who could march, for this crown
  heir(w: World, town: TownId): { who: PersonId; taught: boolean } | null;
}
```
When a crown falls and the charter's `ifCrownFalls` is "heir", the named one is offered it at once, away or not. If nobody is named, or it says "wait", a matter is raised. It may be offered from 90 people (`ready`); `wait` is the one season or four after a death. *Check:* no town passes `most`; after a death all four things stop, and nothing built is lost. *First:* towns, roads.

**great.** The frame the nine stand in. *Offers*:
```ts
export type Stage = 'asleep' | 'stirring' | 'abroad' | 'held' | 'over';
export interface Great { // what the frame keeps for it, in that danger's own slice
  name: PartName; stage: Stage; at: LandId; since: number; beaten: boolean; times: number;
  took: TownId[]; own: unknown; // `own` is whatever this one danger must remember
}
/** One great danger, as its own part hands it to `great`. Its `order` may give a slice with only `own` changed. */
export interface GreatDef extends Pick<Part, 'order' | 'whyNot' | 'answered' | 'things' | 'facts' | 'text'> {
  name: PartName; version: number; behind: LandKind | 'home';
  stirs?: number; // seasons of stirring: 4 unless it says
  wakes(w: World): LandId | null; // asked while it is asleep and you are there
  live(w: World, g: Great): { do: Effect[]; own: unknown }; // each day of stirring, abroad and held
  due(w: World, g: Great): DayNo; // the next day it does harm, moves or changes: no such day is lived while you are away
  next(w: World, g: Great): { stage: Stage; at: LandId } | null; // may it move on? Asked only when it may
  after(w: World, g: Great): Effect[]; // once, when it is over; `beaten` says which way
}
export interface GreatOffers {
  define(d: GreatDef): Part; // the whole of a danger's part, bar its pictures
  all(w: World): Great[]; // every one that has stirred or is over
}
```
`define` keeps its `Great` in that danger's slice, and the rules no single danger may break: a stirring of four seasons (or `stirs`) with a sign in each; one awake at a time, and a quiet year before the next may stir, the Hill first when it could; none stirs unless `host.state` is "far" or "over"; two towns at most, never home. **The eve:** while you are away it never asks `wakes`, and its `waits` is true when `due` has come, when `next` would answer, and, while it stirs, once half the days that were left at `absence.since` have gone, so that one absence never eats the time to get ready. So `live` is still called on quiet days away, for crews that eat, and never on a day that does harm. The Cough is `due` every day, so with it abroad no day passes without you. There is nothing for a danger to do about `w.away` itself. A `due` or `next` brought on by an order is held to the day after it. *Check:* an invented danger that tries to break each rule, that one too. *First:* towns, danger.

**The nine.** Each is `export const part = great.define({…})`, with its own orders, pictures and words. *Not:* the frame, another danger; nobody imports one of the nine. *Check:* the four answers in [danger](danger.md) (intended 70 to 95% beaten; fighters, one town, nothing: under 25%). *First:* great, and:

| Part | Reads mostly | Its orders |
| --- | --- | --- |
| pack | `land.beside`, `roads.days`, `work.free`, `work.idle` | the day, and who goes |
| drowner | `land.river`, `land.sky`, `land.change`, `work.spoil` | who digs, and when |
| toll | `roads.ways`, `roads.block`, `work.skill` | a master and a rope crew for a stone |
| cough | `roads.ways`, `people` | healers sent; roads are shut by the roads part |
| swarm | `land.apart`, `work.crop`, `work.bare`, `towns.spare` | none of its own: fields are left bare by the work part |
| hill | `building`, `roads.send`, `land.change` | rope crews |
| worm | `work.mine`, `work.idle`, `building.pull` | leave the mine, empty a town, lay the ore |
| dark | `land.where`, `roads.lit`, `building` | timber and keepers for a beacon |
| falseking | `people.ties`, `town.heard`, `crown.heir` | go and ask them |

Every line of the table of what wakes them ([danger](danger.md), 4) can be answered from these. The best mine is the one with the most `out`; `idle` tells the Worm that it was left alone. A healer is anybody whose job is care. A town with no family elsewhere has empty `ties`. A quiet year is read off `great.all`, which the frame does for them.

**host.** Hints, three years of signs, three columns, four seasons, four endings. *Reads* `crown.muster`, `roads.lit`, `building`, `danger.defence`. *Orders* `host/openpass` (only once the Worm is beaten, which by itself opens nothing), `host/stores`, `host/march`, `host/reap`, `host/gate`. *Offers*:
```ts
export interface HostOffers {
  state(w: World): 'far' | 'coming' | 'here' | 'over';
  days(w: World): number | null; // until it is at the gates
}
```
It sets out, by numbers or by the pass, only on a day you are there, with 77 to 100 fighters for every 100 of your people that day and never under 150. Storms are settled only at the turn of a season, which needs you there, so it takes no town while you are away. Its `waits` is true once half the days that were left at `absence.since` have gone, on the day it would arrive, on the first day of each of the four seasons, and on the day after the last, when winter's storm is settled. *Check:* each ending comes from its cause; no season of it begins while you are away. *First:* crown, roads, danger; not the nine.

### Fourth wave

**phone.** A second `Device` in a thin wrapper, and notices booked from `forecast`. *Not:* any rule. *Check:* the hours booked are the hours the signs are found. *First:* keeping, danger.

**together.** A service that keeps the log and moves the day, joining, leaving, handing towns over, comparing sums. It never runs the rules. When everybody was away, the first device back lives the time and sends the entry and the day it reached; the others live the same, and the sums must agree. *Reads* `Save`, `checksum`. *Not:* the shape of an order. *Check:* two copies and one log, orders late and out of line, 40 worlds alike. *First:* keeping, towns.

## 4. The order

```text
 captures of / /play /days, then land the branches (1)
        |
 F1 rules, stubs, plain life (1)
        |
        +--> F2 the page, /world, home's ground, picking (1)
        |         |
        |         +--> WAVE 1b  drawing  hands                      (2)
        +--> WAVE 1a  land  people  work  building  keeping         (5)   + players, throughout (1)
                          |
 WAVE 2   towns   danger   roads   morning                          (4)
                          |
 WAVE 3a  crown   great   sound                                     (3)
                          |
 WAVE 3b  pack drowner toll cough swarm hill worm dark falseking   host   (10 can, 4 or 5 should)
                          |
 WAVE 4   phone   together                                          (2)
```

**Wave 1, honestly.** Seven parts share no file, but not all seven can start on one day. **Five** can once F1 is in: land, people, work, building, keeping. Drawing and hands need the real page and make it **seven** when F2 lands. People, work and building share one sum, food: what a person eats, a field gives, a field costs and a bed costs. Write those numbers down once, from [work, food and tools](work-food-tools.md), before the three begin, and let one worker tune all three together on the last day. The captures come before the branches land, or there is nothing to compare with.

In 3b all ten are balanced against the same players and towns, so more than five at once means tuning against numbers that move. Within a wave each works against stubs, and the last day of a wave is one worker putting it all together and running the limits.

| After | You can play |
| --- | --- |
| Foundation | Two people in the home valley. They eat, work, have children and grow old. Hurry, pause, close it, come back |
| Wave 1 | A real small valley: fields, houses and seasons, people to choose for and to be, saves that last. Up to about 110 people |
| Wave 2 | The whole middle: towns in new lands with minds of their own, raids with a season's notice, carts and beacons, the morning page |
| Wave 3 | Crowned cities, then each great danger as it is finished, then the Host and four endings |
| Wave 4 | On a phone with notices, and with a friend |

## 5. Changing the foundation later

1. **A part that needs a change asks for it and does not make it.** One worker changes the foundation, alone, in a change with nothing else in it.
2. **Add, never alter.** A new effect, a new field with a plain value for old worlds, a new offer with a safe answer in its stub. Phases and part names go at the end or not at all.
3. **Anything that could make the same log give another world raises a version**, the part's own or `WORLD_RULES`, and brings an `upgrade`. A save kept from every released version must open.
4. **`format` changes only if the save cannot be read otherwise**, with a reader for the old one that stays for good.
5. **Two parts that want the same new thing** get one offer, owned by one of them. If nobody can say which, it belongs in the foundation.
6. The laws in 2.8, the time for a day and `npm run check` are run before and after. A new law is added before the change it is for.

## 6. Drawing many towns and a much larger land

Numbers are guesses unless marked **measured**. Everything measured was drawn in headless Chromium **without a graphics card**, on a shared
four-core server that had other light work on it, so repeated runs differ by about a fifth. "Slowed" means the browser's processor was held
to a quarter speed, which stands in for an older phone but is not one. No real phone has been tried. Each time includes finishing the
picture, not only asking for it.

The valley renderer is good enough, and it stays. A land is painted once into two large pictures and each frame only copies the part you can
see, so a bigger world does not make a frame slower. What grows is memory. So lands touching the screen are painted in full, and only those
move. Every other land is one small picture, 320 by 184. Zoom out past one land and you are in the **country view**: the small pictures
alone, with signs drawn over them.

### What it costs (measured)

| One land, median of ten seeds | Full speed | Slowed |
| --- | --- | --- |
| Making the map | 18 to 49 ms | 80 to 208 ms |
| Painting it (`buildGenesisScene`) | 95 ms | 435 ms |
| Painting it again for a new season, in 17 steps | 96 ms | 467 ms |
| The longest of those steps | 11 ms | 50 ms |

One land holds two pictures of 1776 by 1232 (8.75 MB each), a road picture of 1.1 to 2.1 MB and about 155 small sprites (0.75 MB). More than
half of each large picture is spare margin round the land.

| Frame time | Phone 390x844 at 3x, zoom 1.67 | the same, slowed | Desktop 1280x800, zoom 2 | the same, slowed |
| --- | --- | --- | --- | --- |
| Quiet land, noon, 26 people | 3.8 ms | 13 ms | 3.1 ms | 14 ms |
| Busiest valley, one in the afternoon, 99 people | 3.8 ms | 23 ms | not run | 17 ms |
| ... and 150 more walking on screen | 5.2 ms | 31 ms | not run | 30 ms |
| ... and 300 more | 6.7 ms | 39 ms | not run | 33 ms |
| Busiest valley, half past nine at night, 178 people | 14 ms | 70 ms | 6.6 ms | 34 ms |
| ... and 300 more | 16 ms | 94 ms | 9.4 ms | 49 ms |

People are cheap: about a hundredth of a millisecond each, or a twentieth when slowed. **Lamplight is not.** On the phone at night the glows
cost far more than the whole crowd, because they are painted at the screen's full sharpness. Drawing at 2x in place of 3x brought the slowed
night frame from about 70 to 40 ms. A graphics card should help the glows most of all; that has to be checked on a phone.

| Lands held in full | Pictures as they are | Margin trimmed | Added to the browser, as is / trimmed |
| --- | --- | --- | --- |
| 1 | 19 MB | 12 MB | 46 / 38 MB |
| 4 | 77 MB | 49 MB | 140 / 100 MB |
| 9 | 174 MB | 111 MB | 290 / 203 MB |

Standing on a corner where four lands meet, with all four alive, a frame took 3 to 5 ms on the phone size (16 to 20 ms slowed) and 2.4 to 7
ms on the desktop.

| Small pictures | Full speed | Slowed |
| --- | --- | --- |
| One, straight from the map or from a painted land | 9 to 12 ms | 43 to 51 ms |
| 25 straight from the map, making the maps not counted | 0.3 s | 1.3 s |
| Drawing the country view, 25 lands | 0.7 ms desktop, 2.3 ms phone | 2.7 ms, 14 ms |

All 25 take 5.9 MB together. The engine is 236 KB, 92 KB zipped. The homepage island with the engine inside is 110 KB zipped, and React adds
59. From first paint to the first frame of the valley: about 0.2 s, or 0.9 s slowed (page read from disk, no network, no React).

### Used as it is

- The bake, whole or in steps (`src/scene.ts:1456`, `:1485`), and the seasons in it. The game runs the steps, one a frame, ahead of time, as
  the homepage does before midnight.
- `syncVeg` (`:2312`): a felled tree is a small repair, not a new bake. If trees also grow back, the count it watches can stand still while
  the wood changes, so the game calls `invalidateVeg` (`:2274`) then.
- Buildings (`:4534`). They are drawn every frame from the list in the map, so a new house needs no bake.
- People, sky, weather, and the repair that puts trees back in front of walkers (`:4886`).

### Added, all of it small

Every one is an optional argument or a separate helper, so `/`, `/play` and `/days` take the path they take today.

1. **Extras:** a list of anything a page wants standing in the land, already tried in the small valley. People, carts, crops, raiders and
   signs come this way.
2. **Several lands in one frame:** a trial added one optional argument to `renderGenesis`: first land clears the screen and lays all the
   grounds, each land then draws its own things, the last one adds sky and light. It came to six small edits. Without the argument, four
   test frames matched main to the pixel (**measured**).
3. **Trimmed margins** for a land with neighbours. It saves a third of the memory.
4. **One set of tree sprites a season**, shared by all lands. Each land now makes its own, 9 ms each (**measured**).
5. **Ground that knows its neighbours**, so colours run on over a border.
6. **Figures as ready-made sprites.** This cut drawing 300 extra people by about a third (**measured**).
7. **Light painted small and enlarged**, for the game only, since it looks different. Not tried yet.
8. **The small picture and the country view**, in a new file.

### The limits to hold

| | Phone | Desktop |
| --- | --- | --- |
| Lands held in full | 4 | 9 |
| Moving figures on one screen, everyone counted | 120 | 250 |
| All pictures together | 100 MB | 200 MB |
| Frame, slowed | 33 ms | 33 ms |
| Longest single step of background painting, slowed (now 50) | 8 ms | 8 ms |
| Small pictures kept (0.24 MB each) | 100 | 200 |

- The nearest zoom-out must not show more than one land's width and height, or a screen could touch six lands or more. On a 390 by 844 phone
  that means no wider than 1.33. Past that comes the country view.
- A land that is not painted yet shows its small picture enlarged. Nothing waits.
- **At night a slowed phone misses the frame limit today**, crowd or no crowd, until the light is made cheaper.
- A new season paints the held lands one after another. Start a few seconds early, keep the old one until the new one is whole, and let only
  one be in the making, so the memory for one spare land is all it needs.
- An army is drawn in companies. When more people are there than the limit, one figure stands for several, and the number is written beside
  the banner. The rules still count everybody.

### The country view

Each land is its small picture. Over it: the town's name and size, roads between towns with a dot for each cart, the crown's colour, and the
one thing that matters now (a sign, a raid, a beacon lit). Land you have not seen is flat forest. It is drawn again only when something
changes or you move it, not every frame. A tap on a land goes there.
A picture is made again when you leave a land, at each new season, and when its town changes size, one a frame at most.

### Weak spots

- **Borders.** In the trial, colours step and rivers stop dead where lands meet. Rivers, roads and paths need agreed crossing points on each
  border before the first second land is drawn. This is the largest piece of work here.
- **The repair has a ceiling** of 600 trees a frame (`:827`). A busy town on a desktop at zoom 1 reaches it with no extra people at all
  (**measured**, 605). Past it some people are drawn over trees they stand behind. Phones stay under it. Hold the figure limit, and raise
  the ceiling only in the game.
- **Safari's own ceiling** on picture memory has been reported at 224 to 384 MB for different versions; the present figure is to check. The
  limits above stay well under it.
- **A day in three minutes** must not mean a sunset every three minutes: it would flicker, and light is the dearest thing drawn. Let the
  hour on screen follow something slower.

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

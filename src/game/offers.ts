/* What the parts tell each other. A part imports from here and never from another part's folder. Until a part lands, its answers are the plain ones below.
 * The parts import this file, so it looks them up when it is asked and never while loading. */
import type { checkPlan, closedBy, downOf, canGo, lineOf, planEnd, planOn, withPiece } from './parts/homes/plan.ts';
import type { dryWay, lineTo, lotOf } from './parts/homes/place.ts';
import type { Act, Say, Cell, Effect, Good, Goods, Grade, Job, Kind, LandId, Level, Made, PartName, Person, PersonId, Rank, Step, Survey, Thing, ThingId, Tick, Tool, TownId, TripId, World } from './types.ts';
import { FEEDS, GOODS, MEAL } from './types.ts';
import type { ironOffers } from './parts/iron/rules.ts';
import type { Rock } from './parts/trade/gold.ts';
import { PRICE, type Ware } from './parts/trade/price.ts';
import { apart2, feeds, peopleOf, sideOf, stock, thingsOf, traitLevel } from './core.ts';
import { PARTS } from './parts/all.ts';

export interface Offers {
  /** Meals a day; have the first two met; the first store of the town they stay in, `NO_STORE` while it has none. What a town has is in all of its stores: `stock`, `storeBy` in the core. */
  life: { eats(w: World, town: TownId): number; met(w: World): boolean; storeOf(w: World, who: PersonId): ThingId; starts(w: World, who: PersonId): readonly [own: Cell, other: Cell] | null }; // starts: where this one of the first two began, and the other; null once they have met. Before that each keeps to their own half
  /** Where stones lie; the planted trees that can be cut, as the survey writes its own, with numbers from 1e6 on; the effects of one use of a tool; what is left of one they have with them, null for one that does not wear; how to come by a tool by themselves, from a store or made of a stick and a stone, null when there is no way now. */
  /** Of tools as well: how to make one for a store out of a stick and a stone that are got on the land; the tool as it goes into a store; the act by which one is taken out, against their own when they have one, and the one by which it is put in; how good the one is that lies there, 0 when it is no better than theirs; a tool on to their belt. */
  hands: { stonesOf(w: World, land: LandId): readonly Cell[]; bushNear(w: World, p: Person): Cell | null; trees(w: World, land: LandId): Survey['trees']; wears(w: World, p: Person, tool: Tool): Effect[]; left(p: Person, tool: Tool): { left: number; of: number; level: Rank } | null; arm(w: World, p: Person, tool: Tool): Step[] | null; fire(w: World, land: LandId, at: Cell, town: TownId | null, by: PersonId): Effect; cooks(w: World, p: Person): boolean; LEVELS: Record<Exclude<Tool, 'bow'>, Record<Rank, { uses: number; speed: number }>>; craft(w: World, p: Person, tool: Tool): Step[] | null; madeOf(p: Person, tool: Tool): Made; swaps(x: Thing, tool: Tool): Step; stows(x: Thing, tool: Tool): Step; offersBetter(p: Person, x: Thing, tool: Tool): number; gets(p: Person, m: Made): Effect[] };
  /** Ways over that stand; is the way from one cell to the other over a trunk or a bridge, or on one bank all along: a raft is no way to walk, and the shallows are not dry. */
  river: { crossings(w: World, land: LandId): Thing[]; dry(w: World, land: LandId, from: Cell, to: Cell): boolean; by(w: World, land: LandId, from: Cell, to: Cell): Cell[] | null }; // `by`: the cells to go by so that nobody wades, none when the shortest way is dry, null when there is no dry way
  night: { fireBy(w: World, land: LandId, c: Cell): Thing | null; lasts(w: World, who: PersonId, fire: Thing): boolean }; // lit, to sleep by; does it burn until an hour before morning, with the wood that lies near and is put on it
  /** `atWork`: the marks people of a town work at, in their order, and the only list of them. The rest is for a plan that is drawn: does each piece fit; a line drawn on to a cell; the land with a plan over it; the mark by which something is taken down; all of a road or a fence; can it be taken away; what a fence closes; the places to go by with full arms to a spot over the river, null when no dry way leads there. */
  /** `movesOf`: the towns somebody grown can be told to move to, with the words of the button and why it is gray; the button sends `homes/move`. */
  homes: { movesOf(w: World, who: PersonId): { town: TownId; say: Say; whyNot?: Say }[]; dryWay: typeof dryWay; checkPlan: typeof checkPlan; planOn: typeof planOn; withPiece: typeof withPiece; planEnd: typeof planEnd; lineTo: typeof lineTo; lotOf: typeof lotOf; downOf: typeof downOf; lineOf: typeof lineOf; canGo: typeof canGo; closedBy: typeof closedBy; comesDown(w: World, x: Thing): Effect[]; beds(w: World, town: TownId): number; bedless(w: World, town: TownId): number; asleep(w: World, who: PersonId): boolean; isMoving(w: World, who: PersonId): boolean; canLie(w: World, who: PersonId, at: ThingId): boolean; bedBy(w: World, who: PersonId): Thing | null; atWork(w: World, town: TownId): readonly Thing[]; shelterBy(w: World, who: PersonId): Thing | null; slow(w: World, who: PersonId): Say[] }; // slow: why what they build takes long; shelterBy: a little shelter with room, near enough to sleep in; bedBy: the house with a free bed they would go to from where they are
  work: { hungry(w: World, town: TownId): boolean; lacks(w: World, town: TownId): Goods; spare(w: World, town: TownId): Goods; can(w: World, town: TownId, what: Good): boolean }; // hungry: is there less food than its number; can: is there any of it to be had for what is being built, in a store or out on the land
  lead: { mayLead(w: World, who: PersonId): boolean; room(w: World, who: PersonId): boolean; keepsUp(w: World, who: PersonId): boolean; most(w: World, who: PersonId): number }; // keepsUp: do not send them to bed; most: how many can go with them
  boar: { minds(w: World, land: LandId, c: Cell): boolean; price(w: World, who: PersonId, c: Cell, need: number): number; before(w: World, land: LandId, from: Cell, to: Cell): Cell; round(w: World, land: LandId, from: Cell, to: Cell, mode?: 'foot' | 'cart' | 'beast'): Cell[] | null; eats(w: World, land: LandId, at: Cell): boolean }; // is this his ground; the health a charge costs whoever works there so long, 0 when none comes; where somebody sent to a cell on his ground stops: on the grass before it
  wolves: { roam(w: World, land: LandId): boolean; after(w: World, who: PersonId): boolean; keeps(w: World, land: LandId): readonly Cell[] }; // are there any left to fear; do they growl at this one now; the spots for lights about their den
  away: { marks(w: World, town: TownId): { roof: boolean; nights: number; closed: boolean }; says(w: World, town: TownId): 'holds' | 'hurt' | 'falls' };
  food: { fields(w: World, town: TownId): Thing[] };
  traits: { level(w: World, who: PersonId): Level; again(w: World, who: PersonId): boolean }; // do they eat a second meal the next morning
  /** Who is on it; what they have with them and what they eat in a day, in meals. */
  trips: { crew(w: World, trip: TripId): readonly Person[]; food(w: World, trip: TripId): { has: number; day: number }; weather(w: World, land: LandId, t: Tick): 'fair' | 'rain' | 'wind' | 'cold'; slept(w: World, who: PersonId): { worn: boolean; health: number } | null };
  /** `level`: 1 to 10. `is`: is it their profession, set and at level 5 or more; `profession`: which one, or null. `jobOf`: which work they take first, for whoever hands it out and never for the screen: their profession or what they are to become, else what the town has given them for now. `asked`: did the player set one. */
  jobs: { level(w: World, who: PersonId, job: Job): Level; is(w: World, who: PersonId, job: Job): boolean; profession(w: World, who: PersonId): Job | null; jobOf(w: World, who: PersonId): Job | null; asked(w: World, who: PersonId): boolean; makes(w: World, who: PersonId, kind: Kind): Grade | null }; // makes: null is "cannot"
  /** The rocks that stand, with the cells to stand on at each; the act that breaks a load off; how many more can be at one now. */
  iron: typeof ironOffers;
  deer: { nearest(w: World, land: LandId, side: 'h' | 'f', from: Cell): readonly Thing[]; hunt(w: World, p: Person, act: Act): Effect[] }; // what there is to hunt on a bank, the nearest to a cell first; what comes of a hunt that nobody saw
  /** What a thing costs, in pieces of gold: nothing else is traded. `joined`: the towns a road joins to this one, closed for trade or not; `open`: is the way between two of them open for trade; `taxOf`: of ten that come in, how many go to the city; `buysOf`: how many the stores are to have; `crewOf`: who does the runs; `pileOf`: the city's pile, null while it has none; `goldOf`: the gold in it; `wantsGold`: so much its people fetch by themselves.
   * `onTrip`: a cart that is on a trip, which everybody else leaves alone; `isOnWay`: whoever pulls one, and is told where to spend the night by trade; `isGuest`: they spend it in the other town. `rocks`: the gold rocks that can be seen, `left` loads of `of`, 0 while one waits to be whole again; `dry`: is this cell dry ground; `dryAt`: the middle of it, null where there is none. `says`: the one line above a town's trade; `little`: its people have too little to eat for the city to take any; `joins`: the two towns a road over these cells would join, and how many cells are still missing. `goldFor`: how much gold its people are still to break for the city, `LOAD` pieces at a time by the act `breaks`; `paceAt`: how well somebody works on that ground, of 100; `crowded`: as many are at a rock as can be. `short`: food has been under its number for three days, joined or not. */
  trade: { PRICE: typeof PRICE; LOAD: number; HANDS: number; goldFor(w: World, town: TownId): number; breaks(r: Rock): Act; paceAt(w: World, p: Person, c: Cell): number; crowded(w: World, land: LandId, r: Rock, p: Person): boolean; joined(w: World, town: TownId): readonly TownId[]; open(w: World, a: TownId, b: TownId): boolean; taxOf(w: World, town: TownId, what: Ware): number; buysOf(w: World, town: TownId, what: Ware): number; crewOf(w: World, town: TownId): readonly PersonId[]; pileOf(w: World, town: TownId): Thing | null; goldOf(w: World, town: TownId): number; wantsGold(w: World, town: TownId): number; onTrip(w: World, x: Thing): boolean; isOnWay(w: World, p: Person): boolean; isGuest(w: World, p: Person): boolean; rocks(w: World, land: LandId): readonly Rock[]; dry(w: World, land: LandId, c: Cell): boolean; dryAt(w: World, land: LandId): Cell | null; says(w: World, town: TownId): Say | null; little(w: World, town: TownId): Say | null; joins(w: World, land: LandId, cells: readonly Cell[]): { a: TownId; b: TownId; missing: number } | null; short(w: World, town: TownId): Say | null };
}

const lit = (w: World, x: Thing) => !!x.light && (x.light.to < 0 || x.light.to > w.t);
/** What there is to eat in some goods, in whole meals. */
const meals = (g: Goods) => Math.floor(feeds(g) / MEAL);
/** A town's wishes against its store: `sign` 1 for what is over, -1 for what is short. Anything to eat counts for `food`, in meals. */
function against(w: World, town: TownId, sign: 1 | -1): Goods {
  const t = w.towns[town]; const has = stock(w, town); const out: Goods = {}; if (!t) return out;
  for (const g of GOODS) {
    if (FEEDS[g] && g !== 'food') continue;
    const keep = t.keeps.find((k) => k.what === g)?.n ?? 0; const n = sign * ((g === 'food' ? meals(has) : has[g] ?? 0) - keep);
    if (n > 0) out[g] = n;
  }
  return out;
}

const PLAIN: Offers = {
  life: { eats: (w, town) => peopleOf(w).filter((p) => (p.stays ?? p.town) === town).length, met: () => true, storeOf: (w, who) => { const p = w.people[who]; return w.towns[p.stays ?? p.town].store; }, starts: () => null },
  hands: { stonesOf: () => [], bushNear: () => null, trees: () => [], wears: () => [], left: () => null, arm: () => null, cooks: () => false, fire: (_w, land, at, town) => ({ do: 'thing', kind: 'hands/fire', land, at, more: { town } }), LEVELS: {} as Offers['hands']['LEVELS'], craft: () => null, madeOf: (_p, what) => ({ what, level: 1, left: 1 }), offersBetter: () => 0, gets: () => [], swaps: (x) => ({ do: 'act', act: { kind: 'hands/tool-take', on: x.id, need: 10, own: 1 } }), stows: (x) => ({ do: 'act', act: { kind: 'hands/tool-put', on: x.id, need: 10, own: 1 } }) }, // the numbers are in `hands` alone
  river: { crossings: () => [], dry: (w, land, from, to) => sideOf(w, land, from) === sideOf(w, land, to), by: (w, land, from, to) => (sideOf(w, land, from) === sideOf(w, land, to) ? [] : null) },
  night: {
    fireBy: (w, land, c) => {
      let best: Thing | null = null;
      for (const x of thingsOf(w, land)) if (lit(w, x) && x.light!.r >= 7 && apart2(x.at, c) <= 1600 && (!best || apart2(x.at, c) < apart2(best.at, c))) best = x;
      return best;
    },
    lasts: (w, _who, x) => !!x.light && (x.light.to < 0 || x.light.to > (Math.floor((w.t + 1200) / 14_400) + 1) * 14_400 - 1800),
  },
  homes: {
    movesOf: () => [], isMoving: () => false, canLie: () => false,
    beds: (w, town) => { let n = 0; const t = w.towns[town]; if (t) for (const x of thingsOf(w, t.land)) if (x.town === town) n += x.beds ?? 0; return n; },
    bedless: (w, town) => Math.max(0, peopleOf(w).filter((p) => (p.stays ?? p.town) === town).length - PLAIN.homes.beds(w, town)),
    asleep: (w, who) => w.people[who]?.plan?.steps[0]?.do === 'sleep', bedBy: () => null, shelterBy: () => null, slow: () => [], dryWay: () => null, atWork: (w, town) => thingsOf(w, w.towns[town]?.land, 'homes/site').filter((x) => x.town === town), checkPlan: () => { throw new Error('homes'); }, planOn: () => { throw new Error('homes'); }, withPiece: (b) => b, planEnd: () => { throw new Error('homes'); }, lineTo: () => null, lotOf: (w, land) => ({ things: thingsOf(w, land), shut: new Set(), free: new Set(), down: new Set(), runs: { road: [], fence: [] } }), downOf: () => undefined, lineOf: (_w, x) => [x], canGo: () => false, closedBy: () => [], comesDown: (_w, x) => [{ do: 'gone', id: x.id }],
  },
  work: { hungry: (w, town) => { const l = against(w, town, -1); return GOODS.some((g) => FEEDS[g] && l[g]); }, lacks: (w, town) => against(w, town, -1), spare: (w, town) => against(w, town, 1), can: () => true },
  lead: { mayLead: () => false, room: () => false, keepsUp: () => false, most: () => 1 },
  boar: { minds: () => false, price: () => 0, before: (_w, _land, _from, to) => to, round: (_w, _land, _from, to) => [to], eats: () => false },
  wolves: { roam: () => false, after: () => false, keeps: () => [] },
  away: { marks: () => ({ roof: true, nights: 9, closed: true }), says: () => 'holds' },
  food: { fields: () => [] },
  traits: { level: (w, who) => (w.people[who] ? traitLevel(w.people[who]) : 1), again: () => false },
  trips: {
    crew: (w, trip) => peopleOf(w).filter((p) => p.trip === trip),
    food: (w, trip) => {
      const crew = PLAIN.trips.crew(w, trip); let has = 0; for (const p of crew) has += feeds(p.load) + p.fed;
      for (const x of thingsOf(w)) if (x.trip === trip && x.holds) has += feeds(x.holds); return { has: Math.floor(has / MEAL), day: crew.length };
    },
    weather: () => 'fair', slept: () => null,
  },
  jobs: { level: () => 5, is: () => true, profession: () => null, jobOf: () => null, asked: () => false, makes: () => 'sound' },
  deer: { nearest: () => [], hunt: () => [] },
  trade: { PRICE, LOAD: 10, HANDS: 2, goldFor: () => 0, breaks: (r) => ({ kind: 'trade/break', on: r.at, need: 0, own: 1 }), paceAt: () => 100, crowded: () => false, joined: () => [], open: () => false, taxOf: () => 0, buysOf: () => 0, crewOf: () => [], pileOf: () => null, goldOf: () => 0, wantsGold: () => 0, onTrip: () => false, isOnWay: () => false, isGuest: () => false, rocks: () => [], dry: () => false, dryAt: () => null, says: () => null, little: () => null, joins: () => null, short: () => null },
  iron: { rocks: () => [], places: () => [], breaks: (x) => ({ kind: 'iron/break', on: x.id, need: 600, own: 1 }), room: () => 0, pace: () => 100, MAKES: { axe: { cost: {}, stone: true }, pickaxe: { cost: {}, stone: true }, mallet: { cost: {}, stone: true }, spear: { cost: {}, stone: true }, rod: { cost: {}, stone: false } }, forgesOf: () => [], makes: (x, what) => ({ kind: `iron/${what}`, on: x.id, need: 2400 }), short: () => [], ironFor: () => 0, woodFor: () => 0, worksAt: () => null, idle: () => null, linesOf: () => [], fits: () => false },
};

/** The plain answers with a part's own laid over them, put together once: they are asked for thousands of times a second. */
/** Ask as `offers.life.met(w)`: the part's own answer once its version is above 0, else the plain one. */
export const offers = {} as Offers;
for (const name of Object.keys(PLAIN) as (keyof Offers)[]) { // a getter for each and not a proxy, which is slower
  const mine = name as PartName; Object.defineProperty(offers, name, { enumerable: true, configurable: true, get() { // once a part has answered it stays that part's
    const p: (typeof PARTS)[PartName] | undefined = PARTS[mine]; const own = p && p.part.version > 0 ? p.offers : null; if (!own) return PLAIN[name]; const all = { ...PLAIN[name], ...own }; Object.defineProperty(offers, name, { enumerable: true, value: all }); return all;
  } });
}

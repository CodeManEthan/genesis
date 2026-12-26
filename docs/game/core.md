# The core

`src/game/core.ts` and `src/game/save.ts`, whole. This page shows the files as they are: `scripts/game/docs.mjs` writes them here, and `tidy` fails when they differ. Change them only as section 8 of the foundation says: the laws in
[the foundation](foundation.md), section 9, are run on these lines, and the same log must give the same world. The types are in section 3 there.

## How it is quick

### What is kept beside the world

A world is plain data, and working everything out of it anew for each of 5,000 people would take seconds. So the core and the parts keep lists beside it, in `WeakMap`s. None of them is ever saved, and none may change an answer: a copy, a world opened from its text and one that has been lived give the same.

- **Whose plan may be another.** `stir` names a person whose `plan`, `steps`, `by`, `stays`, `down` or `load` was changed, `shuffled` says it may be anybody. There is one list for a land, and each asker (`work`, `homes`, `sites`, `hands`, `arms`, `core`) reads on from where it stopped: `stirredIn`. Whoever changes one of these fields outside `apply` has to call one of the two. Between two runs of `live` nothing is forgotten any more, so a check that changes somebody by hand calls `touched`.
- **How many are at what.** `tally` counts names that follow from a plan: who lies in which bed, who builds where, who helps with one piece of work. Only those who were named are looked at again.
- **The law about it.** `what is kept beside the world, after every tick` works out the lists, the heads, the counts and the promises of `work` anew after each tick of five played logs and of the world of 5,000, and compares. A place that forgets to call `stir` shows there and not three hours later in a town that starves.
- **`moves`** goes up when goods or things move, `moves.sets` when it is not somebody's own, `moves.folk` when practice, aim or who lives where may be another. While a number stays the same nobody looks again. Something in a slice that nothing goes by is laid down with `quiet` and raises none of them.

`next` may read all of it and writes nothing into the world, but for `soughtIn`: the numbers of what nobody found. They are in the world, in `Land.none`, because the next one who asks answers by them.

### Near and far

- **A beat.** Somebody near who only goes on with what they are at is moved on by `goesBy` alone. `beatOf` keeps what it hangs on: the plan, the load, the ground, the hour. They come first in a tick, and then everybody to whom something happens.
- **How long a walk takes far off.** `walkFar` reckons a walk from the one map there is about the store of a town, so that not every tree needs a map of its own. To and from the store it is exact; over many walks it is off by 0.1%. For towns under 24 people, with a cart, over the river, away from home and in a land with a road that was built it is looked up as it is near.
- **`aboutAt`** says about where somebody far off is, for whoever only needs to know whether they are close. `isNear` says whether a land is lived tick by tick.
- **`share`** gives the far lands so much of each tick, reckoned by cost and not by heads: one for a person, five more for an answer of `work`, two more for any other, and one for twenty people for each piece of an hour's end. Those pieces, `dawn` and then each part's `hour`, come one after the other (`ends`), because all of them at once were the longest ticks there were. What is left of the hour, by what a person has cost so far, is spread evenly over the ticks up to 260, and what a tick took too much the next ones take less; `World.far` keeps both, so a copy goes on the same.
- **`staysAt`** lives a whole hour of somebody who waits, sleeps or works on past the end of it, without going through their steps.
- **`reach`** compares two numbers: each piece of ground that hangs together has one.

### How a copy is written

A person is a list: first a number that says which fields follow, then those that are not plain. A plan is a list as well, and work that is done twice is written once with a number behind it. `KEYS` in `save.ts` is the order: what is new goes at the end, and it does not compile while a field is missing. A copy written before that, with every name, still opens.

## `src/game/core.ts`

```ts
import {
  CELL, DAY, FEEDS, GOODS, HIGH, HOUR, NEXT, NO_STORE, OWNERS, PLACES, ROOM, SIZE, WIDE,
  STORY, TRAITS, type Act, type Cell, type Effect, type Entry, type Goal, type Good, type Goods, type Ground, type Job, type LandId, type Level, type Moved, type PartName, type Person,
  type PersonId, type Plan, type Part, type Order, type Squad, type SquadId, type Step, type Survey, type Thing, type ThingId, type Tick, type Tool, type Town, type TownId, type Trait, type Trip, type TripId, type World,
} from './types.ts';

/* ---- chance: what, where, when ---- */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); return (h ^ (h >>> 16)) >>> 0;
}
export const roll = (seed: number, what: string, where: string, when: number): number => hash(`${seed}|${what}|${where}|${when}`);
export const pickOf = (seed: number, what: string, where: string, when: number, n: number): number => roll(seed, what, where, when) % n;

/* ---- time ---- */
export const hourOf = (t: Tick): number => (7 + Math.floor(t / HOUR)) % 24;
export const dayOf = (t: Tick): number => Math.floor((t + HOUR) / DAY); // a day begins at 6 in the morning
export const isDark = (t: Tick): boolean => { const h = hourOf(t); return h >= 19 || h < 6; };
export const near = (w: World): LandId[] => {
  const s = new Set<LandId>(); if (w.away !== null) return [];
  for (const p of steered(w)) s.add(p.land);
  for (const l of Object.values(w.looks)) if (l && w.lands[l]) s.add(l);
  return [...s].sort();
};

/** One land of them, asked by itself: for whoever asks it of everybody. */
export const isNear = (w: World, land: LandId): boolean => { if (w.away !== null) return false; for (const p of steered(w)) if (p.land === land) return true; for (const k in w.looks) if (w.looks[k as keyof World['looks']] === land) return true; return false; };

/* ---- lists, always in order of number. They are kept beside the world, never in it, and brought up to date by `apply` alone ---- */
type Asker = 'work' | 'homes' | 'sites' | 'hands' | 'arms' | 'core'; // who keeps count of the plans, each at their own pace
/** Whose plan may be another, in turn, and up to where each asker has read; -1: not since it was begun. `read`: the furthest of them. */
interface Stirred { who: Person[]; read: number; upTo: Record<Asker, number> }
interface Lists { people: Person[]; land: Map<string, Person[]>; town: Map<string, Person[]>; steered: Person[] | null; things: Map<string, Map<string, Thing[]>>; torches: Map<string, [t: Tick, cells: Cell[]]>; guests: Map<string, Person[]> | null; heads: Map<string, number>; stirred: Map<string, Stirred>; beats: Map<string, (Beat | undefined)[]> }
const lists = new WeakMap<World, Lists>(); const NONE: never[] = [];
const byNo = (a: string, b: string) => Number(a.slice(1)) - Number(b.slice(1));
const into = <T>(m: Map<string, T[]>, k: string, x: T) => { const l = m.get(k); if (l) l.push(x); else m.set(k, [x]); };
/** The things of a land by kind: '' is all of them, '*' what has a light, '+' the same but for the small fires of people who wait to be found: those light their cells, and are nobody else's to live by. */
const kindsOf = (l: Lists, land: LandId): Map<string, Thing[]> => { let m = l.things.get(land); if (!m) l.things.set(land, m = new Map()); return m; };
const LAMPS = ['*', '+'] as const; const lampAs = (x: Thing): readonly string[] => (x.kind === 'family/loner' ? ['*'] : LAMPS);
function listsOf(w: World): Lists {
  let l = lists.get(w); if (l) return l;
  const people = (Object.keys(w.people) as PersonId[]).sort(byNo).map((i) => w.people[i]);
  l = { people, land: new Map(), town: new Map(), steered: null, things: new Map(), torches: new Map(), guests: null, heads: new Map(), stirred: new Map(), beats: new Map() };
  for (const p of people) { into(l.land, p.land, p); into(l.town, p.town, p); }
  for (const i of (Object.keys(w.things) as ThingId[]).sort(byNo)) { const x = w.things[i]; const m = kindsOf(l, x.land); into(m, '', x); into(m, x.kind, x); if (x.light) for (const k of lampAs(x)) into(m, k, x); }
  lists.set(w, l); return l;
}
/** Goes up whenever goods change hands, a thing is put down or taken up, or an effect is applied, in any world: while it is the same nobody need look again. `sets`: of those, whatever is neither somebody's own nor in a town's store. `folk`: goes up whenever somebody's practice or aim may be another, or whether they are up, steered, in a squad, on a trip, or where they live. `aims`: whenever somebody's aim may be. `skill`: whenever somebody's practice may be. `towns`: whenever a town may have another name or middle, or a store or a sign may be another's. `slices`: whenever something a part keeps is another, but for what goes with every load; `trade`: whenever it is `trade` that keeps it. */
export const moves = { all: 0, sets: 0, folk: 0, skill: 0, towns: 0, slices: 0, trade: 0, aims: 0 };
let tempo = 0; let begun = 0; // `tempo` goes up when an hour begins and when a part that helps with work says something else; `begun` when a world was changed by hand
let losses = 0; // how often somebody has gone out of a world, for `tick` to notice
const recount = (w: World) => { moves.all++; lists.delete(w); }; // somebody came, went or moved house: rare, so all of it again
/* A list that has been handed out never changes: a new one takes its place. */
const more = (m: Map<string, Thing[]>, k: string, x: Thing) => { const l = m.get(k) ?? NONE as Thing[]; let i = l.length; while (i > 0 && byNo(l[i - 1].id, x.id) > 0) i--; m.set(k, [...l.slice(0, i), x, ...l.slice(i)]); }; // by number, as a world opened from its text has them
const less = (m: Map<string, Thing[]>, k: string, x: Thing) => { m.set(k, (m.get(k) ?? NONE).filter((y) => y !== x)); };
function laid(w: World, x: Thing): Thing { moves.all++; dealt(w, x); if (x.light) glows.delete(w); const m = kindsOf(listsOf(w), x.land); w.things[x.id] = x; more(m, '', x); more(m, x.kind, x); if (x.light) for (const k of lampAs(x)) more(m, k, x); return x; }
function lifted(w: World, x: Thing): void { moves.all++; dealt(w, x); if (x.light) glows.delete(w); delete w.things[x.id]; const m = kindsOf(listsOf(w), x.land); less(m, '', x); less(m, x.kind, x); for (const k of LAMPS) less(m, k, x); }
/** What somebody has looked for in a land and not found, by numbers that only the part that looks (`work`) can read. It is in the world, so a copy knows it too; nothing else a part asks may write into the world.
 * Far off it holds for the hour that everybody lives in one go. Near it is forgotten every 100 ticks, a second after something new lies there, and when somebody gives an order. */
export const soughtIn = (w: World, land: LandId): number[] => { const l = w.lands[land]; if (!l.none?.length) l.none = [w.next]; return l.none; };
const unsought = (w: World, land: LandId): void => { const l = w.lands[land]; if (l.none?.length) l.none = []; };
export const steered = (w: World): readonly Person[] => { const l = listsOf(w); return l.steered ??= l.people.filter((p) => p.by); };
const hands = (w: World) => { listsOf(w).steered = null; shuffled(w); };
export const peopleOf = (w: World, town?: string): readonly Person[] => (town ? listsOf(w).town.get(town) ?? NONE : listsOf(w).people);
/** Those in a land who stay in a town that is not their own. */
export const guestsIn = (w: World, land: LandId): readonly Person[] => { const l = listsOf(w); if (!l.guests) { l.guests = new Map(); for (const p of l.people) if (p.stays !== null) into(l.guests, p.land, p); } return l.guests.get(land) ?? NONE; };
/** How many live in a town for now: its own who stay nowhere else, and whoever stays there. Counted once, until somebody comes, goes, moves house or stays elsewhere. */
export const headsOf = (w: World, town: TownId): number => { const l = listsOf(w); let n = l.heads.get(town); if (n !== undefined) return n; n = 0; const t = w.towns[town]; if (t) { for (const p of peopleOf(w, town)) if (p.stays === null || p.stays === town) n++; for (const p of guestsIn(w, t.land)) if (p.stays === town && p.town !== town) n++; } l.heads.set(town, n); return n; };
/* Whose plan may have become another, or be a step further, since somebody last asked: so that whoever keeps count of the plans need not look at everybody each time.
 * `stir` names one of them. `shuffled` says it may be anybody, and that is always safe. Whatever changes `plan`, `steps`, `by`, `stays`, `down` or `load` calls one of the two. */
const stir = (w: World, p: Person): void => { const l = listsOf(w).stirred.get(p.land); if (l && (l.who[l.who.length - 1] !== p || l.read === l.who.length) && l.who.push(p) > 2000) listsOf(w).stirred.delete(p.land); };
const shuffled = (w: World): void => { moves.folk++; lists.get(w)?.stirred.clear(); }; // lists that are not made yet have nothing in them to forget
/** For whoever changes somebody's plan, town or place by hand between two runs of `live`, as a check does: what is kept beside the world is worked out anew. Orders and effects say so themselves. */
export const touched = (w: World): void => { shuffled(w); moves.skill++; listsOf(w).heads.clear(); shelves.delete(w); glows.delete(w); begun++; moves.towns++; moves.slices++; moves.trade++; moves.aims++; };
/** Those of a land, or null for everybody, and from now on it is counted anew. Each part that asks has a list of its own. */
export const stirredIn = (w: World, land: LandId, who: Asker): readonly Person[] | null => {
  const m = listsOf(w).stirred; let l = m.get(land); if (!l) m.set(land, l = { who: [], read: 0, upTo: { work: -1, homes: -1, sites: -1, hands: -1, arms: -1, core: -1 } }); const from = l.upTo[who]; const to = l.upTo[who] = l.read = l.who.length; return from < 0 ? null : from === to ? NONE : l.who.slice(from);
};
/** How many in a land are at each of some things, by a name that follows from their plan: counted once, and then only those are looked at whose plan may be another. */
interface Tally { of: readonly Person[]; at: Map<Person, { p: Person; plan: Plan | null; left: number; name: string | null | undefined }>; n: Map<string, number> }
const tallies: Record<'homes' | 'sites' | 'hands' | 'core', WeakMap<World, Map<LandId, Tally>>> = { homes: new WeakMap(), sites: new WeakMap(), hands: new WeakMap(), core: new WeakMap() };
export function tally(w: World, land: LandId, who: 'homes' | 'sites' | 'hands' | 'core', name: (p: Person) => string | null | undefined): ReadonlyMap<string, number> {
  let m = tallies[who].get(w); if (!m) tallies[who].set(w, m = new Map()); const of = peopleIn(w, land); const some = stirredIn(w, land, who); let k = m.get(land); if (!k || k.of !== of) m.set(land, k = { of, at: new Map(of.map((p) => [p, { p, plan: null, left: 0, name: null }])), n: new Map() }); const { at, n } = k;
  const look = (o: { p: Person; plan: Plan | null; left: number; name: string | null | undefined }): void => { const { plan } = o.p; const left = plan ? plan.steps.length : 0; if (o.plan === plan && o.left === left) return; o.plan = plan; o.left = left; const old = o.name; const now = o.name = name(o.p); if (old === now) return; if (old) { const less = n.get(old)! - 1; if (less) n.set(old, less); else n.delete(old); } if (now) n.set(now, (n.get(now) ?? 0) + 1); };
  if (some) for (const p of some) look(at.get(p)!); else for (const o of at.values()) look(o); return n;
}
/** For the checks: what is kept beside the world against the same worked out anew, in words, or null when they agree. It reads and brings nothing up to date, so a fault stays one. */
export function forgotten(w: World): string | null {
  const l = lists.get(w); if (!l) return null; lists.delete(w); const m = listsOf(w); lists.set(w, l); const same = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((x, i) => x === b[i]);
  if (!same(l.people, m.people)) return 'the people'; if (l.steered && !same(l.steered, m.people.filter((p) => p.by))) return 'who is steered';
  for (const k of ['land', 'town'] as const) for (const i of new Set([...l[k].keys(), ...m[k].keys()])) if (!same(l[k].get(i) ?? NONE, m[k].get(i) ?? NONE)) return `the people of ${i}`;
  for (const i of new Set([...l.things.keys(), ...m.things.keys()])) for (const k of new Set([...l.things.get(i)?.keys() ?? NONE, ...m.things.get(i)?.keys() ?? NONE])) if (!same(l.things.get(i)?.get(k) ?? NONE, m.things.get(i)?.get(k) ?? NONE)) return `the things of ${i}, ${k || 'all'}`;
  for (const [i, k] of shelves.get(w) ?? NONE as never) { const t = w.towns[i]; const o = shelved(t ? thingsOf(w, t.land, 'life/store').filter((x) => x.town === i && !x.trip) : NONE); const text = (s: Shelves) => JSON.stringify([s.all.map((x) => x.id), GOODS.map((g) => s.sum[g] ?? 0), s.left, s.room]); if (text(k) !== text(o)) return `the stores of ${i}`; }
  for (const [land, g] of glows.get(w) ?? NONE as never) if (w.t >= g.from && w.t < g.to) for (let c = 0; c < g.cells.length; c++) if (!!g.cells[c] !== thingsOf(w, land, '*').some((x) => x.light && (x.light.to < 0 || x.light.to > w.t) && apart2(x.at, c) <= x.light.r * x.light.r)) return `the light at ${c} in ${land}`;
  const guests = (land: string) => m.people.filter((p) => p.stays !== null && p.land === land); if (l.guests) for (const i in w.lands) if (!same(l.guests.get(i) ?? NONE, guests(i))) return `the guests in ${i}`;
  for (const [i, n] of l.heads) { const t = w.towns[i as TownId]; if (n !== (t ? m.people.filter((p) => (p.town === i ? p.stays === null || p.stays === i : p.stays === i && p.land === t.land)).length : 0)) return `the heads of ${i}`; }
  for (const who of ['homes', 'sites', 'hands', 'core'] as const) for (const [land, k] of tallies[who].get(w) ?? NONE as never) { const some = waiting(w, land, who); if (some && k.of === peopleIn(w, land)) for (const o of k.at.values()) if ((o.plan !== o.p.plan || o.left !== (o.p.plan?.steps.length ?? 0)) && !some.includes(o.p)) return `${o.p.id} has another plan, and nobody told ${who}`; }
  return null;
}
/** Those `stirredIn` would name, without taking them off the list. For the checks. */
export const waiting = (w: World, land: LandId, who: Asker): readonly Person[] | null => { const l = listsOf(w).stirred.get(land); return l && l.upTo[who] >= 0 ? l.who.slice(l.upTo[who]) : null; };
const ONE: ReadonlySet<Effect['do']> = new Set<Effect['do']>(['hurt', 'heal', 'person', 'plan']); // these are about nobody but `who`; whoever goes down takes others along, and that says so itself
const STIRS: ReadonlySet<Effect['do']> = new Set<Effect['do']>(['move', 'live', 'stay', 'join', 'leave', 'die', 'muster', 'squad', 'dismiss', 'cross', 'trip', 'trip-join', 'trip-end']);
export const peopleIn = (w: World, land: LandId): readonly Person[] => listsOf(w).land.get(land) ?? NONE;
export const thingsOf = (w: World, land?: LandId, kind?: string): readonly Thing[] => {
  const m = listsOf(w).things; if (land) return m.get(land)?.get(kind ?? '') ?? NONE;
  return (Object.keys(w.lands).sort() as LandId[]).flatMap((l) => m.get(l)?.get(kind ?? '') ?? NONE).sort((a, b) => byNo(a.id, b.id));
};

/* ---- ground ---- */
export const cellOf = (u: number, v: number): Cell => Math.floor(v / CELL) * WIDE + Math.floor(u / CELL);
export const uOf = (c: Cell): number => (c % WIDE) * CELL + CELL / 2;
export const vOf = (c: Cell): number => Math.floor(c / WIDE) * CELL + CELL / 2;
/** Squared distance in cells between two cells. Compare squares; there is no root. */
export const apart2 = (a: Cell, b: Cell): number => {
  const du = (a % WIDE) - (b % WIDE); const dv = Math.floor(a / WIDE) - Math.floor(b / WIDE); return du * du + dv * dv;
};
const TALLY = new Int32Array((WIDE - 1) * (WIDE - 1) + (HIGH - 1) * (HIGH - 1) + 2); // used only while cells are put in order, and empty before and after
/** The nearest first, and of two as near the one with the smaller number. The cells have to come in rising order: then they only have to be counted by distance, and nothing is compared. */
export function nearFirst(l: readonly Cell[], at: Cell): Cell[] {
  const n = l.length; if (!n) return []; const u = at % WIDE; const v = Math.floor(at / WIDE); const d = new Int32Array(n); let most = 0; for (let i = 0; i < n; i++) { const du = (l[i] % WIDE) - u; const dv = Math.floor(l[i] / WIDE) - v; const k = du * du + dv * dv; d[i] = k; TALLY[k + 1]++; if (k > most) most = k; }
  for (let k = 0; k <= most; k++) TALLY[k + 1] += TALLY[k]; const out: Cell[] = l.slice(); for (let i = 0; i < n; i++) out[TALLY[d[i]]++] = l[i]; TALLY.fill(0, 0, most + 2); return out;
}
export function unrun(s: string): string { return s.replace(/(\d{1,4})(\D)/g, (_, n, c) => c.repeat(Math.min(Number(n), WIDE * HIGH))); }
export function run(s: string): string { return s.replace(/(.)\1+/g, (m, c) => m.length + c); }

export type Mode = 'foot' | 'cart' | 'beast';
interface Grid { stamp: number; ground: string; pace: Record<Mode, Uint16Array>; fields: Map<number, Field>; asked: Map<number, number>; best: number; doors: Map<Cell, Cell>; paths: Map<number, Path>; walks: Map<number, number>; pieces: Partial<Record<Mode, Uint16Array>>; roads: boolean } // `roads`: somebody has laid one that is faster than the ground; `asked`: how often for a map that is not there; `best`: the most pace there is, 100 at least
/** How far from everywhere to one cell, worked out outwards and only as far as somebody has asked. */
interface Field { d: Int32Array; buckets: number[][]; b: number; pace: Uint16Array }
const grids = new WeakMap<Survey, Grid>();
/** Hundredths of full pace on each ground. Rock and bog say what a survey may one day hold; today's survey writes neither. */
export const PACE: Record<Ground, Record<Mode, number>> = {
  '.': { foot: 100, cart: 100, beast: 100 }, w: { foot: 100, cart: 0, beast: 100 }, '~': { foot: 0, cart: 0, beast: 0 },
  ':': { foot: 70, cart: 0, beast: 0 }, '=': { foot: 0, cart: 0, beast: 0 }, ';': { foot: 50, cart: 0, beast: 100 }, '^': { foot: 0, cart: 0, beast: 0 },
  ',': { foot: 0, cart: 0, beast: 0 }, '#': { foot: 0, cart: 0, beast: 0 },
};
let lastSurvey: Survey | null = null; let lastGrid: Grid | null = null; // most questions are about the land of the one before
const bares = new WeakMap<Survey, Record<Mode, Uint16Array>>(); // the pace of the ground alone, before anything is built on it
export function gridOf(w: World, land: LandId): Grid {
  const l = w.lands[land]; if (l.survey === lastSurvey && lastGrid!.stamp === l.stamp) return lastGrid!;
  let g = grids.get(l.survey);
  if (g && g.stamp === l.stamp) { lastSurvey = l.survey; lastGrid = g; return g; }
  const ground = g ? g.ground : unrun(l.survey.ground);
  let bare = bares.get(l.survey); if (!bare) { const N = WIDE * HIGH; bare = { foot: new Uint16Array(N), cart: new Uint16Array(N), beast: new Uint16Array(N) }; for (let c = 0; c < N; c++) for (const m of ['foot', 'cart', 'beast'] as const) bare[m][c] = PACE[(ground[c] ?? '#') as Ground][m]; bares.set(l.survey, bare); }
  const pace = { foot: bare.foot.slice(), cart: bare.cart.slice(), beast: bare.beast.slice() };
  for (const x of thingsOf(w, land)) if (x.way) for (const c of x.way.cells) {
    pace.foot[c] = Math.max(pace.foot[c], x.way.pace);
    if (x.way.cart) pace.cart[c] = Math.max(pace.cart[c], x.way.pace);
    if (x.way.beast) pace.beast[c] = Math.max(pace.beast[c], x.way.pace);
  }
  const doors = new Map<Cell, Cell>(); for (const x of thingsOf(w, land)) if (x.shut) for (const c of x.shut) { pace.foot[c] = pace.cart[c] = pace.beast[c] = 0; if (x.door !== undefined) doors.set(c, x.door); }
  let roads = false; for (const x of thingsOf(w, land)) { if (x.bars) for (const c of x.bars) pace.beast[c] = 0; roads ||= x.kind === 'homes/road'; }
  g = { stamp: l.stamp, ground, pace, fields: g ? spared(g, pace) : new Map(), asked: new Map(), best: thingsOf(w, land).reduce((n, x) => Math.max(n, x.way?.pace ?? 0), 100), doors, paths: new Map(), walks: new Map(), pieces: {}, roads };
  grids.set(l.survey, g); lastSurvey = l.survey; lastGrid = g;
  return g;
}
/** The maps of walks that a way or a house is not in: whatever was looked at for them, a cell and those round it, is as it was, so worked out again they would come out the same. */
function spared(g: Grid, pace: Grid['pace']): Grid['fields'] {
  const by = {} as Record<Mode, Cell[]>; for (const m of ['foot', 'cart', 'beast'] as const) { const l = new Set<Cell>(); const a = g.pace[m]; const b = pace[m]; for (let c = 0; c < a.length; c++) if (a[c] !== b[c]) for (const [du, dv] of [[0, 0], ...NB]) { const u = (c % WIDE) + du; const n = c + dv * WIDE + du; if (u >= 0 && u < WIDE && n >= 0 && n < a.length) l.add(n); } by[m] = [...l]; }
  const out: Grid['fields'] = new Map(); for (const [k, f] of g.fields) { const m = k % 3 === 0 ? 'foot' : k % 3 === 1 ? 'cart' : 'beast'; const { d } = f; const far = f.b * B; if (by[m].some((c) => d[c] < far)) continue; f.pace = pace[m]; out.set(k, f); } return out;
}
/** For the checks: forget everything that was worked out. */
export const forget = (w: World): void => { lastSurvey = lastGrid = null; for (const l of Object.values(w.lands)) grids.delete(l.survey); };
export const openAt = (w: World, land: LandId, c: Cell, mode: Mode = 'foot'): number => (c < 0 || c >= WIDE * HIGH ? 0 : gridOf(w, land).pace[mode][c]);

/** Hundredths of a tick to cross one cell at full pace, straight and slanting. 2.2 tiles a second. */
export const STRAIGHT = 643; export const SLANT = 909;
export const SPEED = 637; // grains a tick: the same pace for whoever is being steered
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const FAR = 0x3fffffff;
const EAST = Int8Array.from(NB, (x) => x[0]); const SOUTH = Int8Array.from(NB, (x) => x[1]); // the same eight
const AHEAD = Int32Array.from({ length: 1000 }, (_, k) => (k ? Math.floor((STRAIGHT * 100) / k) : 0)); const ASLANT = Int32Array.from({ length: 1000 }, (_, k) => (k ? Math.floor((SLANT * 100) / k) : 0)); // one cell, by its pace
const NEAR_FIELDS = 700; // kept for a land that is lived tick by tick: a way each for 500 people, or every tick works them out again. 29 KB each
const B = 128; // fields grow in rings this wide, so the order is always the same
const keyOf = (c: Cell, mode: Mode): number => c * 3 + (mode === 'foot' ? 0 : mode === 'cart' ? 1 : 2);
function fieldOf(w: World, land: LandId, goal: Cell, mode: Mode): Field {
  const g = gridOf(w, land); const key = keyOf(goal, mode); const old = g.fields.get(key); if (old) return old;
  const d = new Int32Array(WIDE * HIGH).fill(FAR); d[goal] = 0; const f: Field = { d, buckets: [[goal]], b: 0, pace: g.pace[mode] };
  for (const most = isNear(w, land) ? NEAR_FIELDS : 150; g.fields.size >= most;) g.fields.delete(g.fields.keys().next().value!);
  g.fields.set(key, f); return f;
}
/** How long from everywhere to `goal`, in hundredths of a tick: right for `from` and for every cell nearer than it. The same both ways. */
export function field(w: World, land: LandId, goal: Cell, from: Cell, mode: Mode = 'foot'): Int32Array {
  const f = fieldOf(w, land, goal, mode); const { d, buckets, pace } = f;
  for (; f.b < buckets.length && d[from] >= f.b * B; f.b++) {
    const q = buckets[f.b]; if (!q) continue;
    for (let i = 0; i < q.length; i++) {
      const c = q[i]; const dc = d[c]; if (dc < f.b * B) continue; // it was reached a shorter way since
      const cu = c % WIDE; const here = pace[c]; const left = cu > 0; const right = cu < WIDE - 1; const up = c >= WIDE; const down = c < WIDE * (HIGH - 1);
      for (let k = 0; k < 8; k++) {
        const east = EAST[k]; const south = SOUTH[k]; if ((east < 0 && !left) || (east > 0 && !right) || (south < 0 && !up) || (south > 0 && !down)) continue;
        const n = c + south * WIDE + east; const p = pace[n]; if (p === 0 || d[n] <= dc) continue; // where it is nearer already there is nothing to do
        if (k > 3 && (pace[c + east] === 0 || pace[c + south * WIDE] === 0)) continue; // no cutting a corner
        const slow = here !== 0 && here < p ? here : p; const nd = dc + (k > 3 ? ASLANT[slow] : AHEAD[slow]);
        if (nd < d[n]) { d[n] = nd; const b = (nd / B) | 0; const into = buckets[b]; if (into) into.push(n); else buckets[b] = [n]; }
      }
    }
    buckets[f.b] = NONE;
  }
  return d;
}
/** The cell itself if it can be stood on; its door, if it is the wall of something with one; else the nearest on the same bank that can: rings outward, always looked at in one order. */
export function stand(w: World, land: LandId, c: Cell, mode: Mode = 'foot'): Cell {
  const g = gridOf(w, land); const pace = g.pace[mode]; if (pace[c]) return c; const door = g.doors.get(c); if (door !== undefined && pace[door]) return door; const side = sideOf(w, land, c); const cu = c % WIDE; const cv = (c - cu) / WIDE;
  for (let r = 1; r < 12; r++) for (let dv = -r; dv <= r; dv++) for (let du = -r; du <= r; du++) {
    if (Math.max(Math.abs(du), Math.abs(dv)) !== r) continue;
    const u = cu + du; const v = cv + dv; if (u >= 0 && v >= 0 && u < WIDE && v < HIGH && pace[v * WIDE + u] && sideOf(w, land, v * WIDE + u) === side) return v * WIDE + u;
  }
  return c;
}
/** Dry ground to lie down on, on that bank and as near as can be: never the shallows, nor a trunk or a bridge over the river. */
export function bedded(w: World, land: LandId, c: Cell): Cell {
  const g = gridOf(w, land); const ok = (x: Cell): boolean => !'~:='.includes(g.ground[x]); if (ok(c)) return c; const side = sideOf(w, land, c); let best = c; let bd = Infinity; const cu = c % WIDE; const cv = (c - cu) / WIDE;
  for (let dv = -8; dv <= 8; dv++) for (let du = -8; du <= 8; du++) { const u = cu + du; const v = cv + dv; const x = v * WIDE + u; const d = du * du + dv * dv; if (d < bd && u >= 0 && v >= 0 && u < WIDE && v < HIGH && ok(x) && g.pace.foot[x] && sideOf(w, land, x) === side) { best = x; bd = d; } }
  return best;
}
/** Everything in a land that gives light to live by, and every house: burning or not. The small fire of somebody who waits to be found is none of them: whether a cell is lit, theirs too, is for `litAt`. */
export const lampsOf = (w: World, land: LandId): readonly Thing[] => thingsOf(w, land, '+');
/** From a to b in hundredths of a tick. Both ends are stood on open ground first, which makes it the same both ways,
 * so whichever end is already worked out gives the same answer. Nothing may ever depend on what happens to be kept.
 * `map`: several long ways lead from `a`, so a map is made of it at once. */
export const cost = (w: World, land: LandId, a: Cell, b: Cell, mode: Mode = 'foot', map = false): number => {
  const x = stand(w, land, a, mode); const y = stand(w, land, b, mode); const g = gridOf(w, land); const kx = keyOf(x, mode); const ky = keyOf(y, mode);
  if (g.fields.has(ky)) return field(w, land, y, x, mode)[x]; if (g.fields.has(kx)) return field(w, land, x, y, mode)[y];
  const pair = x < y ? kx * WIDE * HIGH + y : ky * WIDE * HIGH + x; const known = g.walks.get(pair); if (known !== undefined) return known;
  if (map) return field(w, land, x, y, mode)[y];
  /* few walks have an end that others go to as well: a map is only made of a place that is asked for again and again */
  const ny = (g.asked.get(ky) ?? 0) + 1; const nx = (g.asked.get(kx) ?? 0) + 1; if (ny < MAPPED && nx < MAPPED) { g.asked.set(ky, ny); g.asked.set(kx, nx); const n = between(g, x, y, mode); if (n >= 0) { if (g.walks.size >= 2000) g.walks.clear(); g.walks.set(pair, n); return n; } }
  return nx > ny ? field(w, land, x, y, mode)[y] : field(w, land, y, x, mode)[x];
};
const MAPPED = 6; // so often is a walk to or from a place looked up by itself before there is a map of it
const MOST_LOOKS = 700; // cells a search looks at before it gives up
const reached0 = new Int32Array(WIDE * HIGH); const cameBy = new Int32Array(WIDE * HIGH); const seen = new Int32Array(WIDE * HIGH); let search = 0; const heapK: number[] = []; const heapC: Cell[] = [];
/** One walk by itself, looked for towards its end: the same number as from a map. -1 when it is a long search, or there may be no way. */
function between(g: Grid, a: Cell, b: Cell, mode: Mode, most = MOST_LOOKS): number {
  if (a === b) return 0; const pace = g.pace[mode]; const line = Math.floor((STRAIGHT * 100) / g.best); const slant = Math.floor((SLANT * 100) / g.best); const bu = b % WIDE; const bv = (b - bu) / WIDE; search++; let n = 0;
  const left = (u: number, v: number): number => { const du = u < bu ? bu - u : u - bu; const dv = v < bv ? bv - v : v - bv; return du > dv ? dv * slant + (du - dv) * line : du * slant + (dv - du) * line; }; // never more than what is still to go
  const add = (c: Cell, k: number): void => { let i = n++; while (i > 0) { const o = (i - 1) >> 1; if (heapK[o] <= k) break; heapK[i] = heapK[o]; heapC[i] = heapC[o]; i = o; } heapK[i] = k; heapC[i] = c; };
  const au = a % WIDE; reached0[a] = 0; seen[a] = search; add(a, left(au, (a - au) / WIDE) * 1e6);
  for (let looks = 0; n > 0;) {
    const c = heapC[0]; const key = heapK[0]; n--; if (n > 0) { const k = heapK[n]; const x = heapC[n]; let i = 0; for (;;) { let o = 2 * i + 1; if (o >= n) break; if (o + 1 < n && heapK[o + 1] < heapK[o]) o++; if (heapK[o] >= k) break; heapK[i] = heapK[o]; heapC[i] = heapC[o]; i = o; } heapK[i] = k; heapC[i] = x; }
    const dc = reached0[c]; if (c === b) return dc; const cu = c % WIDE; const cv = (c - cu) / WIDE; if (key > (dc + left(cu, cv)) * 1e6 - dc) continue; if (++looks > most) return -1; const here = pace[c];
    for (let k = 0; k < 8; k++) {
      const u = cu + NB[k][0]; const v = cv + NB[k][1]; if (u < 0 || v < 0 || u >= WIDE || v >= HIGH) continue; const m = v * WIDE + u; const p = pace[m]; if (!p) continue; if (k > 3 && (!pace[cv * WIDE + u] || !pace[v * WIDE + cu])) continue;
      const slow = here && here < p ? here : p; const nd = dc + (slow === 100 ? (k > 3 ? SLANT : STRAIGHT) : Math.floor(((k > 3 ? SLANT : STRAIGHT) * 100) / slow)); if (seen[m] === search && reached0[m] <= nd) continue;
      seen[m] = search; reached0[m] = nd; cameBy[m] = c; add(m, (nd + left(u, v)) * 1e6 - nd); // of two that look alike the one further on
    }
  }
  return -1;
}
/** `cost` on foot from anywhere to one place, for whoever asks it many times over while nothing changes. */
export function costTo(w: World, land: LandId, to: Cell): (from: Cell) => number {
  const y = stand(w, land, to); const f = fieldOf(w, land, y, 'foot'); return (a) => { const x = f.pace[a] ? a : stand(w, land, a); return f.d[x] < f.b * B ? f.d[x] : field(w, land, y, x)[x]; };
}
/** As the crow flies over open ground, in hundredths of a tick. */
export const flight = (a: Cell, b: Cell): number => { const du = Math.abs((a % WIDE) - (b % WIDE)); const dv = Math.abs(Math.floor(a / WIDE) - Math.floor(b / WIDE)); return du > dv ? dv * SLANT + (du - dv) * STRAIGHT : du * SLANT + (dv - du) * STRAIGHT; };
/** A walk far off, where nobody sees it, near enough: from the one map there is about the store of their town, a tenth more than as the crow flies, never less than the two ends are apart on that map nor more than by way of the store. To and from the store it is exact.
 * Over the river, with a cart, away from home, where a road has been laid or in a town of under 24, where there is little to save, it is looked up as it is near. It hangs on the ground and the three places alone. */
function walkFar(w: World, p: Person, a: Cell, b: Cell): number {
  const { land } = p; const t = w.towns[p.stays ?? p.town]; const S = t && w.things[t.store]; if (!S || S.land !== land || p.pulls || headsOf(w, t.id) < 24 || gridOf(w, land).roads) return cost(w, land, b, a, modeOf(p)); const x = stand(w, land, a); const y = stand(w, land, b); if (x === y) return 0; const side = sideOf(w, land, S.at); if (sideOf(w, land, x) !== side || sideOf(w, land, y) !== side) return cost(w, land, y, x);
  const o = stand(w, land, S.at); const f = fieldOf(w, land, o, 'foot'); const from = (c: Cell): number => (f.d[c] < f.b * B ? f.d[c] : field(w, land, o, c)[c]); const i = from(x); const j = from(y); if (i >= FAR || j >= FAR) return cost(w, land, y, x); return Math.min(i + j, Math.max(Math.abs(i - j), Math.floor((flight(x, y) * 11) / 10)));
}
/** Is there any way at all? Each piece of open ground has a number of its own, given once while no way opens or shuts. */
export const reach = (w: World, land: LandId, a: Cell, b: Cell, mode: Mode = 'foot'): boolean => { const x = stand(w, land, a, mode); const y = stand(w, land, b, mode); if (x === y) return true; const g = gridOf(w, land); const l = g.pieces[mode] ??= piecesOf(g.pace[mode]); return l[x] !== 0 && l[x] === l[y]; };
function piecesOf(pace: Uint16Array): Uint16Array {
  const l = new Uint16Array(pace.length); let n = 0; const q: Cell[] = [];
  for (let s = 0; s < l.length; s++) { if (l[s] || !pace[s]) continue; l[s] = ++n; q.length = 0; q.push(s);
    for (let i = 0; i < q.length; i++) { const c = q[i]; const cu = c % WIDE; for (let k = 0; k < 8; k++) { const u = cu + EAST[k]; const m = c + SOUTH[k] * WIDE + EAST[k]; if (u < 0 || u >= WIDE || m < 0 || m >= l.length || l[m] || !pace[m] || (k > 3 && (!pace[c + EAST[k]] || !pace[c + SOUTH[k] * WIDE]))) continue; l[m] = n; q.push(m); } } }
  return l;
}
/** Call before a way opens or shuts: everybody walking there is stood where they have got to, on the old ground. */
function shaken(w: World, land: LandId): void { const near = isNear(w, land); for (const p of peopleIn(w, land)) if (p.plan?.steps[0]?.do === 'go') { if (near || p.mask || p.pulls || p.plan.gone <= 0) settle(w, p); else { const c = aboutAt(w, p); p.u = uOf(c); p.v = vOf(c); p.plan.start = c; p.plan.gone = 0; } } /* far off they set out again from the end of the walk they are nearer to: nobody sees it, and no way is looked up */ w.lands[land].stamp++; moves.all++; }
/** Whoever stands where walls are now steps out of them. */
function stepOut(w: World, x: Thing): void {
  for (const p of peopleIn(w, x.land)) { const c = cellOf(p.u, p.v); if (!x.shut!.includes(c)) continue; const to = stand(w, x.land, c, modeOf(p)); p.u = uOf(to); p.v = vOf(to); if (p.plan) p.plan.start = to; stir(w, p); }
  for (const q of Object.values(w.squads)) if (q.land === x.land && x.shut!.includes(q.trail[0])) q.trail[0] = stand(w, x.land, q.trail[0]);
}
/** The cells of a walk, and how far each is from its start. It hangs on the ground and the two ends alone. */
interface Path { cells: Cell[]; far: number[]; all: number }
const LONG = 2500; const PATHS = 400; // cells looked at for a path before a map is made after all; paths kept for a land
export function pathOf(w: World, land: LandId, a: Cell, b: Cell, mode: Mode): Path {
  const g = gridOf(w, land); const key = keyOf(a, mode) * WIDE * HIGH + b; const old = g.paths.get(key); if (old) return old; const cells: Cell[] = []; const far: number[] = []; let all = between(g, a, b, mode, LONG);
  if (all >= 0) { for (let c = b; ; c = cameBy[c]) { cells.push(c); far.push(c === a ? 0 : reached0[c]); if (c === a) break; } cells.reverse(); far.reverse(); }
  else { const f = field(w, land, b, a, mode); all = f[a]; cells.push(a); far.push(0); if (all < FAR) for (let c = a; c !== b;) { const n = downhill(f, c); if (n === c) break; c = n; cells.push(c); far.push(all - f[c]); } }
  const k = { cells, far, all }; if (g.paths.size >= PATHS) g.paths.delete(g.paths.keys().next().value!); g.paths.set(key, k); return k;
}
/** How far along its way a walk was when somebody last asked. A walk is asked after many times a tick and only ever goes on, so the next answer begins where the last one ended and not at the start.
 * Kept beside the plan, never in the world, and thrown away whenever the start, the end, the ground or the way of going is another: then it is worked out from the beginning, with the same answer. */
interface Trek extends Path { g: Grid; start: Cell; to: Cell; mode: Mode; i: number }
const treks = new WeakMap<Plan, Trek>();
function trekOf(w: World, land: LandId, plan: Plan, to: Cell, mode: Mode): Trek {
  const g = gridOf(w, land); const old = treks.get(plan); if (old && old.g === g && old.start === plan.start && old.to === to && old.mode === mode) return old;
  const { cells, far, all } = pathOf(w, land, stand(w, land, plan.start, mode), stand(w, land, to, mode), mode); const k: Trek = { cells, far, all, g, start: plan.start, to, mode, i: 0 }; treks.set(plan, k); return k;
}
/** The last cell somebody has reached, `gone` into that walk: its number on the way. */
function reached(k: Trek, gone: number): number { if (gone < k.far[k.i]) k.i = 0; while (k.i + 1 < k.cells.length && gone >= k.far[k.i + 1]) k.i++; return k.i; }
/** The same for a walk from a to b, whoever goes there. */
export function along(w: World, land: LandId, a: Cell, b: Cell, gone: number, mode: Mode = 'foot'): Cell {
  const { cells, far } = pathOf(w, land, stand(w, land, a, mode), stand(w, land, b, mode), mode); let i = 0; while (i + 1 < cells.length && gone >= far[i + 1]) i++; return cells[i];
}

/* ---- people ---- */
/** What can be eaten, in the order it is eaten: the plainest first. */
export const EDIBLE: readonly Good[] = GOODS.filter((g) => FEEDS[g]).sort((a, b) => FEEDS[a]! - FEEDS[b]!);
/** How much there is to eat in it, in portions. Two are a meal: see `FEEDS` and `MEAL`. */
export const feeds = (g: Goods): number => { let s = 0; for (const k of EDIBLE) s += (g[k] ?? 0) * FEEDS[k]!; return s; };
export const loads = (g: Goods): number => { let s = 0; for (const k in g) s += g[k as Good]!; return s; };
/** The room it takes, in pieces of wood. `loads` only counts the pieces. */
export const fills = (g: Goods): number => { let s = 0; for (const k in g) s += g[k as Good]! * SIZE[k as Good]; return s; };
/** The room of what somebody has on them. Up to sixteen tree seeds are in a pocket and take none, so that whoever has cut a tree can still lift all of its wood. */
export const borne = (g: Goods): number => fills(g) - Math.min(POCKET, g.seed ?? 0) * SIZE.seed;
const POCKET = 16;
/** Have they anything on them that takes room? */
export const hasLoad = (g: Goods): boolean => { for (const k in g) if (g[k as Good]! > (k === 'seed' ? POCKET : 0)) return true; return false; };
/** The same for a store or a cart, with the tools in it. */
export const filled = (x: Thing): number => fills(x.holds ?? {}) + (x.tools?.length ?? 0) * ROOM.tool;
/** How many pieces of it still go into a store, a cart or a barrel. A thing with `n.halves` keeps half of its room for gold, and gold has no more of it. */
export const fitsIn = (x: Thing, what: Good): number => (x.room === undefined ? 1e9 : Math.max(0, Math.floor((x.n.halves ? halfOf(x, what === 'gold') : x.room - filled(x)) / SIZE[what])));
const halfOf = (x: Thing, gold: boolean): number => { const g = (x.holds?.gold ?? 0) * SIZE.gold; return x.room! / 2 - (gold ? g : filled(x) - g); };
/** Does a tool still go into it? */
export const toolFits = (x: Thing): boolean => x.room === undefined || ROOM.tool <= (x.n.halves ? halfOf(x, false) : x.room - filled(x));
/** The room somebody has on themselves, in pieces of wood: see `ROOM`. Water goes by hand, or with a yoke. Pulling takes both hands, so only a backpack still counts. */
export const bears = (w: World, p: Person, what?: Good): number => (!isGrown(w, p) ? (what === 'water' ? ROOM.hands : ROOM.child) : p.back === 'pack' && what !== 'water' ? ROOM.pack : p.pulls ? 0 : what === 'water' ? (p.back === 'yoke' ? ROOM.yoke : ROOM.hands) : p.hand === 'sack' ? ROOM.sack : ROOM.hands);
/** How many pieces of it still fit on them, with what they have. `empty`: with nothing else on them. */
export const holdsYet = (w: World, p: Person, what: Good, empty = false): number => Math.max(0, Math.floor((bears(w, p, what) - (empty ? 0 : borne(p.load))) / SIZE[what])) + (what === 'seed' ? Math.max(0, POCKET - (empty ? 0 : p.load.seed ?? 0)) : 0);
/* ---- what a camp or a town has, in all of its baskets and stores ---- */
/** The middle of it: where its first store stands, else where its people belong. */
export const heartOf = (w: World, t: Town): Cell => w.things[t.store]?.at ?? t.at;
/** All of its baskets and stores in the land it is in, `Town.store` among them, by number. */
export const storesOf = (w: World, town: TownId): readonly Thing[] => shelvesOf(w, town).all;
/** What is in all of them together. Only to be read. */
export const stock = (w: World, town: TownId): Goods => shelvesOf(w, town).sum;
/** Some stores as one: what is in all of them, the room each has left, by its place in the list, and the most that any of them has; the room of all of them, full or not. `at`: another number whenever anything of it may be another. Only to be read. */
export interface Shelves { all: readonly Thing[]; sum: Goods; left: number[]; most: number; room: number; at: number; holds: (Goods | undefined)[]; by: Map<number, Shelves>; stamp: number }
const shelves = new WeakMap<World, Map<TownId, Shelves>>(); let lived: World | null = null; let laidOut = 0; const OPEN = 1e9; // the room of a store from an older game
export function shelved(all: readonly Thing[]): Shelves {
  const sum: Goods = {}; const left: number[] = []; const holds: (Goods | undefined)[] = []; let most = 0; let room = 0;
  for (const x of all) { const g = x.holds; let n = (x.tools?.length ?? 0) * ROOM.tool; for (const k in g) { const m = g[k as Good]!; n += m * SIZE[k as Good]; sum[k as Good] = (sum[k as Good] ?? 0) + m; } n = x.room === undefined ? OPEN : x.room - n; left.push(n); holds.push(g); room += x.room ?? OPEN; if (n > most) most = n; }
  return { all, sum, left, most, room, at: laidOut++, holds, by: new Map(), stamp: -1 };
}
const EMPTY = shelved(NONE);
/** The stores of a town. Kept beside the world until something is put in or taken out, and used only while the world is lived: whoever looks from outside gets it worked out anew. */
export function shelvesOf(w: World, town: TownId): Shelves {
  let m = lived === w ? shelves.get(w) : undefined; const old = m?.get(town); if (old) { let i = old.all.length; while (i && old.all[i - 1].holds === old.holds[i - 1]) i--; if (!i) return old; }
  const t = w.towns[town]; if (!t) return EMPTY; const all = thingsOf(w, t.land, 'life/store'); let n = 0; for (const x of all) if (x.town === town && !x.trip) n++;
  const k = n ? shelved(n === all.length ? all : all.filter((x) => x.town === town && !x.trip)) : EMPTY; if (lived === w) { if (!m) shelves.set(w, m = new Map()); m.set(town, k); } return k;
}
/** Those of them that can be got to from a cell without going over the river. */
export function shelvesBy(w: World, town: TownId, c: Cell): Shelves {
  const k = shelvesOf(w, town); if (!k.all.length) return k; const { land } = w.towns[town]; const g = gridOf(w, land); if (k.stamp !== g.stamp) { k.stamp = g.stamp; k.by.clear(); } const side = sideOf(w, land, c);
  const piece = (g.pieces.foot ??= piecesOf(g.pace.foot))[stand(w, land, c)]; const key = piece * 2 + (side === 'f' ? 1 : 0); const old = piece ? k.by.get(key) : undefined; if (old) return old;
  const l = k.all.filter((x) => sideOf(w, land, x.at) === side && reach(w, land, c, x.at)); const r = l.length === k.all.length ? k : l.length ? shelved(l) : EMPTY; if (piece) k.by.set(key, r); return r;
}
/** So much has just gone into a thing, or out of it. */
function put(w: World, x: Thing | undefined, what: Good, n: number): void {
  if (!x || !x.town || x.kind !== 'life/store') return; const k = shelves.get(w)?.get(x.town); if (!k) return; reckon(k, x, what, n); for (const l of k.by.values()) if (l !== k) reckon(l, x, what, n);
}
function reckon(k: Shelves, x: Thing, what: Good, n: number): void {
  const i = k.all.indexOf(x); if (i < 0) return; k.holds[i] = x.holds; k.at = laidOut++; if (!n) return; const now = (k.sum[what] ?? 0) + n; if (now) k.sum[what] = now; else delete k.sum[what];
  if (x.room !== undefined) { k.left[i] -= n * SIZE[what]; let most = 0; for (const m of k.left) if (m > most) most = m; k.most = most; }
}
/** Something about a thing is another, or it is another's now. */
const dealt = (w: World, x: Thing | undefined): void => { if (x && x.town && x.kind === 'life/store') shelves.get(w)?.delete(x.town); };
/** While this runs, what is kept of the stores may be used. */
function living<T>(w: World, f: () => T): T { const was = lived; lived = w; try { return f(); } finally { lived = was; } }
/** How many pieces of it still go into them. */
export const roomFor = (w: World, town: TownId, what: Good): number => { let n = 0; for (const x of storesOf(w, town)) n += fitsIn(x, what); return n; };
/** The nearest of them to `c` that has some of it ('has') or has room for it ('room'), if there is a way there. */
export function storeBy(w: World, town: TownId, c: Cell, what: Good, want: 'has' | 'room'): Thing | null {
  const t = w.towns[town]; if (!t) return null; let best: Thing | null = null;
  for (const x of storesOf(w, town)) if ((want === 'has' ? (x.holds?.[what] ?? 0) > 0 : fitsIn(x, what) > 0) && (!best || apart2(x.at, c) < apart2(best.at, c)) && reach(w, t.land, c, x.at)) best = x;
  return best;
}
/** That, and the room of what they pull. */
export const carries = (w: World, p: Person, what?: Good): number => bears(w, p, what) + (p.pulls && w.things[p.pulls] ? w.things[p.pulls].room ?? 0 : 0);
/** What no longer fits goes into the cart if they pull one, else down where they stand. Food last, and what feeds most last of all. */
/* What has changed hands since the last whole step or list of effects, for the part that asks for it: see `Part.moved`. Written down wherever goods or tools go from one to another, and nowhere twice. */
let book: Moved[] = []; let deep = 0; let mute = false;
const note = (at: Moved['at'], what: Moved['what'], n: number, made?: Moved['made']): void => { if (n && !mute) book.push(made ? { at, what, n, made } : { at, what, n }); };
/** All that is in a thing, come or gone with it. */
function noteAll(x: Thing, n: 1 | -1): void { if (mute) return; for (const k in x.holds) note(x, k as Good, n * x.holds[k as Good]!); for (const m of x.tools ?? []) note(x, m.what, n, m); }
/** The step or the list is over: whoever wants to know is told, and what they answer is done, without being told of again. */
function moved(w: World, by: PartName | null, bag: Bag): void { const l = book; book = []; for (const q of knownOf(bag).moved) { const out = q.moved!(w, l, by); if (out.length) { mute = true; try { effect(w, q.name, out, bag); } finally { mute = false; } } } }
function spill(w: World, p: Person): void {
  const c = p.pulls ? w.things[p.pulls] : null; const heap: Goods = {}; const down: Good[] = [];
  for (const k of [...GOODS.filter((g) => !FEEDS[g]), ...EDIBLE]) while ((p.load[k] ?? 0) > 0 && borne(p.load) > bears(w, p, p.load.water ? 'water' : undefined)) { shift(p.load, k, -1); note(p, k, -1); down.push(k); }
  for (const k of down.reverse()) { const inCart = c && filled(c) + SIZE[k] <= (c.room ?? 0); if (inCart) c.holds ??= {}; shift(inCart ? c.holds! : heap, k, 1); if (inCart) note(c, k, 1); } // food first into the cart
  if (loads(heap)) noteAll(laid(w, { id: `x${w.next++}`, kind: 'hands/heap', land: p.land, at: placeOf(w, p), town: p.stays ?? p.town, ...(p.trip ? { trip: p.trip } : {}), holds: heap, n: {} }), 1);
}
/** Closed, a trip that `waits` lives on to its next morning and then stands still until somebody is back. The switch is the trip's own. */
export const still = (w: World, p: Person): boolean => p.trip !== null && w.away !== null && w.trips[p.trip]?.waits === 1 && w.t > firstDawn(w.away);
const firstDawn = (t: Tick): Tick => (dayOf(t) + 1) * DAY - HOUR;
/** Whose loads somebody may eat from where they are, first to last: a store within 14 cells on this bank (of the town they stay in, of their own, of any other; of each the nearest),
 * what their trip has standing or rolling, whatever of theirs or of nobody's is right beside them, their own arms, the arms of the others on their trip. Never a city's pile, nor what `not` says. */
export function tables(w: World, p: Person, not?: (x: Thing) => boolean): Goods[] {
  const c = placeOf(w, p); const side = sideOf(w, p.land, c); const by = (at: Cell) => apart2(at, c) <= 196 && sideOf(w, p.land, at) === side; const mine = p.stays ?? p.town;
  const stores: Thing[] = []; const trips: Goods[] = []; const beside: Goods[] = [];
  for (const x of thingsOf(w, p.land)) { if (!x.holds || x.kind === 'trade/pile' || !feeds(x.holds) || not?.(x)) continue; const at = whereIs(w, x);
    if (x.kind === 'life/store') { if (by(at)) stores.push(x); }
    else if (p.trip && x.trip === p.trip) { if (by(at)) trips.push(x.holds); }
    else if (!x.trip && (!x.town || x.town === mine || x.town === p.town) && apart2(at, c) <= 5 && by(at)) beside.push(x.holds); }
  const first = (x: Thing) => (x.town === mine ? 0 : x.town === p.town ? 1 : 2); stores.sort((a, b) => first(a) - first(b) || apart2(a.at, c) - apart2(b.at, c) || byNo(a.id, b.id));
  const out = [...stores.map((x) => x.holds!), ...trips, ...beside, p.load];
  if (p.trip) for (const q of peopleIn(w, p.land)) if (q !== p && q.trip === p.trip && feeds(q.load) && by(placeOf(w, q))) out.push(q.load);
  return out;
}
export const modeOf = (p: Person): Mode => (p.pulls ? 'cart' : 'foot');
export const isGrown = (w: World, p: Person): boolean => dayOf(w.t) - p.born >= 5 * YEARS;
const YEARS = 48;
/** Where a thing is: a cart that is being pulled is where its puller is. */
export function whereIs(w: World, x: Thing): Cell { const p = x.puller && w.people[x.puller]; return p ? placeOf(w, p) : x.at; }
const several = new WeakMap<Thing['n'], readonly Cell[]>();
/** The cells a thing stands on: one, or all of a stretch of road or fence. */
export function cellsOf(x: Thing): readonly Cell[] { if (typeof x.n.cells !== 'string') return [x.at]; let l = several.get(x.n); if (!l) several.set(x.n, l = x.n.cells.split(',').map(Number)); return l; }
/** The part of it that is nearest to a cell. */
export function partBy(w: World, x: Thing, c: Cell): Cell { if (typeof x.n.cells !== 'string') return whereIs(w, x); let best = x.at; for (const q of cellsOf(x)) if (apart2(q, c) < apart2(best, c)) best = q; return best; }
export function placeOf(w: World, p: Person): Cell {
  if (p.squad && ranked(w, p)) return slotOf(w, w.squads[p.squad], p.id);
  const s = p.plan?.steps[0];
  if (p.plan && s?.do === 'go' && !p.mask) { if (p.plan.gone <= 0) return stand(w, p.land, p.plan.start, modeOf(p)); /* not a step yet */ const k = trekOf(w, p.land, p.plan, s.to, modeOf(p)); return k.cells[reached(k, p.plan.gone)]; }
  return cellOf(p.u, p.v);
}
/** Where somebody is, as near as it matters far off: whoever is walking is at the end of the walk that they are nearer to, and no way is looked up for it. */
export function aboutAt(w: World, p: Person): Cell { const s = p.plan?.steps[0]; return s?.do !== 'go' || p.mask || p.plan!.gone <= 0 || (p.squad && ranked(w, p)) ? placeOf(w, p) : stand(w, p.land, p.plan!.gone * 2 < walkFar(w, p, p.plan!.start, s.to) ? p.plan!.start : s.to, modeOf(p)); }
/** The cells of those in a land who carry a torch, looked up once a tick. `tick` and every hour of an absence forget them first, so that nothing hangs on who has looked at the world in between. */
function torches(w: World, land: LandId): Cell[] {
  const m = listsOf(w).torches; const had = m.get(land); if (had && had[0] === w.t) return had[1];
  const l: Cell[] = []; for (const p of peopleIn(w, land)) if (p.hand === 'torch') l.push(placeOf(w, p)); m.set(land, [w.t, l]); return l;
}
/** Is this cell in light: of a fire, a lamp, a torch? */
/** The cells that things give light to in a land, kept beside the world while it is lived: until one of them is another, or is out. From `from` up to `to` they are the same. */
interface Glow { from: Tick; to: Tick; cells: Uint8Array }
const glows = new WeakMap<World, Map<LandId, Glow>>();
function glowOf(w: World, land: LandId): Uint8Array {
  let m = glows.get(w); if (!m) glows.set(w, m = new Map()); const old = m.get(land); if (old && w.t >= old.from && w.t < old.to) return old.cells; const k: Glow = { from: 0, to: Infinity, cells: new Uint8Array(WIDE * HIGH) };
  for (const { at, light } of thingsOf(w, land, '*')) { if (!light) continue; if (light.to >= 0 && light.to <= w.t) { k.from = Math.max(k.from, light.to); continue; } if (light.to >= 0) k.to = Math.min(k.to, light.to); const { r } = light; const u = at % WIDE; const v = Math.floor(at / WIDE); const n = Math.floor(r); for (let y = Math.max(0, v - n); y <= Math.min(HIGH - 1, v + n); y++) for (let x = Math.max(0, u - n); x <= Math.min(WIDE - 1, u + n); x++) if ((x - u) * (x - u) + (y - v) * (y - v) <= r * r) k.cells[y * WIDE + x] = 1; }
  m.set(land, k); return k.cells;
}
export function litAt(w: World, land: LandId, c: Cell): boolean {
  if (!isDark(w.t)) return true;
  if (lived === w) { if (glowOf(w, land)[c]) return true; } else for (const x of thingsOf(w, land, '*')) if (x.light && (x.light.to < 0 || x.light.to > w.t) && apart2(x.at, c) <= x.light.r * x.light.r) return true;
  for (const t of torches(w, land)) if (apart2(t, c) <= 12) return true;
  return false;
}
/** Is there light where somebody is? Whoever carries a torch need not look about. */
const sees = (w: World, p: Person, c: Cell): boolean => !isDark(w.t) || p.hand === 'torch' || litAt(w, p.land, c);
/** 1 to 3. */
/** Points from which each level of a personality holds. The same for all three. */
export const TRAIT_FROM = [0, 6, 12, 18, 24, 31, 38, 45, 52, 60] as const;
const TRAIT_LEVELS: readonly Level[] = Array.from({ length: 101 }, (_, n) => TRAIT_FROM.filter((x) => x <= n).length as Level);
export const levelAt = (points: number): Level => TRAIT_LEVELS[points] ?? (points > 0 ? 10 : 1);
export const traitLevel = (p: Person): Level => levelAt(p.traitPoints);
/** What the adventurous walk at, by level, and how much faster those beside the charismatic work. */
export const STRIDE = [110, 111, 112, 113, 115, 116, 117, 118, 119, 120] as const;
/** Ticks the hardy go on working after dusk, by level. */
const LATE = [500, 575, 650, 725, 800, 860, 920, 980, 1040, 1100] as const;
/** Does somebody go on through the night, on a way they were sent on, rather than stop at a fire? */
export const goesFar = (p: Person): boolean => p.trait === 'adventurous' && traitLevel(p) >= 5;
/** Are they on such a way now: somewhere they were walked to by whoever steered them. */
export const pressesOn = (p: Person): boolean => goesFar(p) && p.plan?.from === 'hands' && p.plan.why.key === 'hands/tap' && p.plan.steps[0]?.do === 'go';
export const lateOf = (p: Person): number => (p.trait === 'hardy' ? LATE[traitLevel(p) - 1] : 0);
/** How fast somebody walks and works now, in hundredths. Every slowing in the game is in here. */
export function paceOf(w: World, p: Person, what: 'walk' | 'work', lit: boolean): number {
  if (p.down !== null) return 0;
  let k = 100;
  if (what === 'walk' && borne(p.load) > 0) k = 75;
  if (what === 'walk' && p.trait === 'adventurous') k = Math.floor((k * STRIDE[traitLevel(p) - 1]) / 100);
  if (isDark(w.t) && !lit) k = Math.floor((k * (what === 'walk' ? 60 : 40)) / 100);
  else if (isDark(w.t)) k = Math.floor((k * (what === 'walk' ? 90 : 80)) / 100);
  if (p.worn || p.health <= 6) k = Math.floor((k * (what === 'work' ? 70 : 85)) / 100);
  k = Math.floor((k * (p.trait === 'hardy' ? [100, 95, 85, 70, 55] : [100, 85, 70, 55, 40])[p.hunger]) / 100);
  return k;
}

/* ---- effects ---- */
export interface Bag { by?: Entry['by']; parts: readonly Part[]; refused: { part: PartName; e: Effect; why: string }[]; flow: Record<string, number> }
/** The parts by name, and those that help with work: looked up once for each list of parts. */
interface Known { n: number; by: Map<string, Part>; help: Part[]; moved: Part[] }
const known = new WeakMap<readonly Part[], Known>();
function knownOf(bag: Bag): Known { let k = known.get(bag.parts); if (!k || k.n !== bag.parts.length) known.set(bag.parts, k = { n: bag.parts.length, by: new Map([...bag.parts].reverse().map((p) => [p.name, p])), help: bag.parts.filter((p) => p.helps), moved: bag.parts.filter((p) => p.moved) }); return k; }
const partOf = (bag: Bag, n: string): Part | undefined => knownOf(bag).by.get(n);
const count = (bag: Bag, k: string, n: number) => { bag.flow[k] = (bag.flow[k] ?? 0) + n; };
export function holder(w: World, at: string): Goods | null {
  if (at[0] === 'p') return w.people[at as PersonId]?.load ?? null;
  const x = w.things[at as ThingId]; return x ? (x.holds ??= {}) : null;
}
export function shift(g: Goods, what: keyof Goods, n: number): number {
  moves.all++; const had = g[what] ?? 0; const now = Math.max(0, had + n); if (now) g[what] = now; else delete g[what]; return now - had;
}
/** A copy, but for what is in the world already and is the same thing: a slice comes back every hour with little in it that is new. */
function renewed(v: unknown, old: unknown): unknown {
  if (v === old || typeof v !== 'object' || v === null) return v; if (Array.isArray(v)) { const l = Array.isArray(old) ? old : []; return v.map((x, i) => renewed(x, l[i])); }
  const was = (typeof old === 'object' && old !== null ? old : {}) as Record<string, unknown>; const out: Record<string, unknown> = {}; for (const k of Object.keys(v)) out[k] = renewed((v as Record<string, unknown>)[k], Object.hasOwn(was, k) ? was[k] : undefined); return out;
}
/** One thing in a slice another, in its place, so that it costs the same however much else is in there. */
function lay(o: Record<string, unknown>, path: readonly string[], v: unknown, stays: boolean, i = 0): void {
  if (v !== undefined) { for (; i < path.length - 1; i++) o = (Object.hasOwn(o, path[i]) ? o[path[i]] : o[path[i]] = {}) as Record<string, unknown>; const k = path[i]; o[k] = typeof v === 'object' ? renewed(v, Object.hasOwn(o, k) ? o[k] : undefined) : v; return; }
  const k = path[i]; if (i < path.length - 1) { if (Object.hasOwn(o, k)) lay(o[k] as Record<string, unknown>, path, v, stays, i + 1); if (!stays && Object.hasOwn(o, k) && !Object.keys(o[k] as object).length) delete o[k]; }
  else delete o[k];
}
/** A copy of what holds nothing but records, lists, words and numbers. */
const fresh = <T>(v: T): T => renewed(v, undefined) as T;
const storeAt = (w: World, at: string): boolean => at[0] === 'p' || (w.things[at as ThingId]?.kind === 'life/store' && !!w.things[at as ThingId].town);
/** `belt` and `kit` are there on everybody, in the order a save has them, and are undefined when there is nothing: a save leaves them out. Deleting one would make whoever it is slow to look up from then on. */
/** The tools somebody has with them, about to be others. */
function kitted(p: Person, next: Person['kit']): void { for (const what of Object.keys({ ...p.kit, ...next }) as Tool[]) { const a = p.kit?.[what]; const b = next?.[what]; if (a === b || (a && b && a.level === b.level && a.left === b.left)) continue; if (a) note(p, what, -1, a); if (b) note(p, what, 1, b); } }
function girt(p: Person): void { if ('belt' in p && 'kit' in p) return; const { belt, kit } = p; if ('kit' in p) delete p.kit; p.belt = belt; p.kit = kit; }
export function apply(w: World, part: PartName, list: readonly Effect[], bag: Bag): void {
  if (!list.length) return; if (deep || mute) { effect(w, part, list, bag); return; }
  deep++; try { effect(w, part, list, bag); } catch (e) { book = []; throw e; } finally { deep--; } if (book.length) moved(w, part, bag);
}
function effect(w: World, part: PartName, list: readonly Effect[], bag: Bag): void {
  for (const e of list) {
    if (e.do === 'slice' && e.quiet && e.path) { lay((w.slices[part] ??= {}) as Record<string, unknown>, e.path, e.value, !!e.stays); continue; } // nothing goes by it, so nothing is counted either
    const no = (why: string) => { bag.refused.push({ part, e, why }); }; moves.all++; if (e.do === 'person' && 'aim' in e.set) moves.aims++; if (e.do === 'goods' ? !storeAt(w, e.at) : e.do !== 'person') moves.sets++; if (STIRS.has(e.do)) shuffled(w); else if (ONE.has(e.do)) { const p = w.people[(e as { who: PersonId }).who]; if (p) { stir(w, p); if (p.down !== null || (e.do === 'person' && ('practice' in e.set || 'aim' in e.set || 'down' in e.set))) moves.folk++; } if (e.do === 'person' && 'practice' in e.set) moves.skill++; }
    switch (e.do) {
      case 'thing': {
        if (!w.lands[e.land]) { no('no such land'); break; } if (e.more?.way || e.more?.shut || e.more?.bars) shaken(w, e.land);
        const id: ThingId = `x${w.next++}`;
        laid(w, { town: null, n: {}, ...fresh(e.more ?? {}), id, kind: e.kind, land: e.land, at: e.at }); if (e.more?.shut) stepOut(w, w.things[id]);
        if (e.more?.holds) for (const k of GOODS) count(bag, k, e.more.holds[k] ?? 0); noteAll(w.things[id], 1);
        break;
      }
      case 'set': {
        const x = w.things[e.id]; if (!x) { no('no such thing'); break; }
        if (!x.kind.startsWith(part + '/')) { no('not your thing'); break; }
        const s = fresh(e.set); if (s.n) s.n = { ...x.n, ...s.n };
        if ('way' in s || 'shut' in s || 'bars' in s || 'door' in s || ('at' in s && (x.way || x.shut || x.bars))) shaken(w, x.land);
        if (x.kind === 'life/store' || x.kind === 'homes/sign') moves.towns++; const lit = !!x.light; dealt(w, x); Object.assign(x, s); dealt(w, x); if (lit || x.light) glows.delete(w); if (lit !== !!x.light) for (const k of lampAs(x)) (lit ? less : more)(kindsOf(listsOf(w), x.land), k, x); if (s.shut) stepOut(w, x);
        break;
      }
      case 'gone': {
        const x = w.things[e.id]; if (!x) { no('no such thing'); break; }
        if (!x.kind.startsWith(part + '/') && !(part === 'homes' && (x.kind === 'life/store' || x.kind === 'hands/fire'))) { no('not your thing'); break; }
        if (x.way || x.shut || x.bars) shaken(w, x.land); const at = whereIs(w, x); if (x.puller && w.people[x.puller]) { settle(w, w.people[x.puller]); w.people[x.puller].pulls = null; }
        lifted(w, x); noteAll(x, -1);
        if (x.holds && loads(x.holds)) { noteAll(laid(w, { id: `x${w.next++}`, kind: 'hands/heap', land: x.land, at, town: x.town, ...(x.trip ? { trip: x.trip } : {}), holds: x.holds, n: {} }), 1); }
        for (const m of x.tools ?? []) noteAll(laid(w, { id: `x${w.next++}`, kind: 'hands/lying', land: x.land, at, town: x.town, tools: [m], n: { what: m.what } }), 1); // and the tools that lay in it
        break;
      }
      case 'burn': { const x = w.things[e.id]; if (!x?.light) { no('gives no light'); break; } glows.delete(w); if (x.light.to >= 0) x.light.to = Math.max(x.light.to, w.t) + e.ticks; if (e.stays && x.n.night) x.n = { ...x.n, night: 0 }; break; }
      case 'goods': { const g = holder(w, e.at); if (!g) { no('nowhere to put it'); break; } if (e.at[0] === 'p') stir(w, w.people[e.at as PersonId]); const n = shift(g, e.what, e.n); if (e.at[0] !== 'p') put(w, w.things[e.at as ThingId], e.what, n); note(e.at[0] === 'p' ? w.people[e.at as PersonId] : w.things[e.at as ThingId], e.what, n); count(bag, e.what, n); break; }
      case 'tool': { const x = w.things[e.at]; if (!x || (e.take !== undefined && !x.tools?.[e.take])) { no('no such store or tool'); break; } dealt(w, x); if (e.take !== undefined) for (const m of x.tools!.splice(e.take, 1)) note(x, m.what, -1, m); if (e.put) { (x.tools ??= []).push({ ...e.put }); note(x, e.put.what, 1, e.put); } if (!x.tools?.length) delete x.tools; break; }
      case 'pay': {
        const g = holder(w, e.at); if (!g || GOODS.some((k) => (g[k] ?? 0) < (e.cost[k] ?? 0))) { no('not enough'); break; } if (e.at[0] === 'p') stir(w, w.people[e.at as PersonId]); const x = e.at[0] === 'p' ? undefined : w.things[e.at as ThingId];
        for (const k of GOODS) if (e.cost[k]) { const n = shift(g, k, -e.cost[k]!); put(w, x, k, n); note(x ?? w.people[e.at as PersonId], k, n); count(bag, k, n); } effect(w, part, e.then, bag); break;
      }
      case 'fell': { const l = w.lands[e.land]; if (l.felled.includes(e.tree)) { no('already down'); break; } l.felled.push(e.tree); break; }
      case 'undone': if (e.key.split('|')[1]?.startsWith(part + '/')) delete w.done[e.key]; else no('not your work'); break;
      case 'hurt': case 'heal': {
        const p = w.people[e.who]; if (!p) { no('nobody'); break; }
        const h = p.health + (e.do === 'hurt' ? -e.n - (e.n > 0 && p.trait === 'adventurous' ? 1 : 0) : e.n); // the price of going far
        p.health = Math.max(0, Math.min(10, h));
        if (p.health <= 2 && p.down === null) { shuffled(w); settle(w, p); p.plan = null; p.mask = 0; p.down = w.t; drop(w, p); outOf(w, p); tell(w, { t: w.t, weight: 3, who: [p.id], at: placeOf(w, p), land: p.land, say: { key: 'life/down', with: { name: p.name } }, why: e.how }); }
        if (p.health > 2) p.down = null;
        break;
      }
      case 'person': {
        const p = w.people[e.who]; if (!p) { no('nobody'); break; }
        if (Object.keys(e.set).some((k) => !OWNERS[k]?.includes(part))) { no('not your field'); break; }
        const room = bears(w, p); const pails = bears(w, p, 'water'); girt(p); if ('kit' in e.set) kitted(p, e.set.kit); Object.assign(p, e.set); if (!p.belt?.length) p.belt = undefined; if (p.kit && !Object.keys(p.kit).length) p.kit = undefined; if (('hand' in e.set || 'back' in e.set) && (bears(w, p) < room || bears(w, p, 'water') < pails)) spill(w, p); break; // only when there is less room than before: whoever has too much on them from an older game keeps it
      }
      case 'move': { const p = w.people[e.who]; if (!p) { no('nobody'); break; } if (!w.lands[e.land]) { no('no such land'); break; } if (p.land !== e.land) { const o = p.squad && w.squads[p.squad]; /* at camp a squad may be in two lands: it is where its leader is */ if (o && o.order.do !== 'camp') outOf(w, p); p.land = e.land; recount(w); if (o && o.who[0] === p.id) o.land = e.land; } const q = p.squad && w.squads[p.squad]; if (q && q.who[0] === p.id) scatter(w, q, e.at); p.u = uOf(e.at); p.v = vOf(e.at); p.plan = q && !p.by ? back(w, q, p) : null; const c = p.pulls && w.things[p.pulls]; if (c) { lifted(w, c); c.land = e.land; c.at = e.at; laid(w, c); } break; }
      case 'live': { const p = w.people[e.who]; if (!p || !w.towns[e.town]) { no('nobody, or nowhere'); break; } p.town = e.town; if (p.stays === e.town) p.stays = null; recount(w); break; }
      case 'stay': { const p = w.people[e.who]; if (!p || (e.town && !w.towns[e.town])) { no('nobody, or nowhere'); break; } p.stays = e.town === p.town ? null : e.town; listsOf(w).guests = null; listsOf(w).heads.clear(); break; }
      case 'trip': {
        const who = e.who.filter((i) => w.people[i]); if (!w.towns[e.town] || !w.lands[e.land] || !who.includes(e.leader)) { no('no such town, land or leader'); break; }
        const id: TripId = `j${w.next++}`; w.trips[id] = { id, town: e.town, leader: e.leader, land: e.land, at: e.at, stage: 'meet', began: w.t, waits: 1, n: {} }; for (const i of who) join(w, w.people[i], id); break;
      }
      case 'trip-set': { const t = w.trips[e.id]; if (!t || part !== 'trips' || (e.set.leader && w.people[e.set.leader]?.trip !== e.id) || (e.set.land && !w.lands[e.set.land])) { no('no such trip, or not yours'); break; } const s = structuredClone(e.set); if (s.n) s.n = { ...t.n, ...s.n }; Object.assign(t, s); break; }
      case 'trip-join': { const p = w.people[e.who]; if (!p || (e.id && !w.trips[e.id])) { no('nobody, or no such trip'); break; } join(w, p, e.id); break; }
      case 'trip-end': { if (!w.trips[e.id]) { no('no such trip'); break; } end(w, w.trips[e.id]); break; }
      case 'own': { const x = w.things[e.id]; if (!x || (e.trip && !w.trips[e.trip])) { no('no such thing or trip'); break; } if (e.trip) x.trip = e.trip; else delete x.trip; dealt(w, x); break; }
      case 'plan': { const p = w.people[e.who]; if (!p || p.down !== null || (p.by && p.by !== bag.by)) { no('nobody, down or steered'); break; } const more = settle(w, p); p.mask = 0; p.plan = e.plan ? { ...fresh(e.plan), start: cellOf(p.u, p.v), gone: 0 } : null; if (p.plan?.steps[0]?.do === 'go') p.plan.gone = more; break; }
      case 'deed': { const p = w.people[e.who]; if (!p) { no('nobody'); break; } p.rep += e.n; p.deeds = [...p.deeds, { day: dayOf(w.t), say: e.say }].slice(-8); break; }
      case 'join': {
        if (!w.towns[e.town] || !w.lands[e.land]) { no('no such town or land'); break; }
        const id: PersonId = `p${w.next++}`;
        w.people[id] = person(id, e.name, e.born, e.look, e.trait, e.town, e.land, e.at, w.t); recount(w); count(bag, 'people', 1); break;
      }
      case 'leave': case 'die': {
        const p = w.people[e.who]; if (!p) { no('nobody'); break; }
        settle(w, p); drop(w, p); outOf(w, p); if (p.trip) join(w, p, null); delete w.people[e.who]; for (const k in w.done) if (k.startsWith(`${p.id}|`)) delete w.done[k]; losses++; recount(w); count(bag, 'people', -1);
        w.dead.push({ id: p.id, name: p.name, day: dayOf(w.t), how: e.how });
        for (const t of Object.values(w.towns)) if (t.leader === p.id) t.leader = null;
        if (p.by) { const n = peopleOf(w).filter((q) => !q.by && q.down === null && isGrown(w, q)).sort((a, b) => Number(b.land === p.land) - Number(a.land === p.land) || (a.land === p.land ? apart2(placeOf(w, a), cellOf(p.u, p.v)) - apart2(placeOf(w, b), cellOf(p.u, p.v)) : 0) || byNo(a.id, b.id))[0]; if (n) take(w, n, p.by); }
        break;
      }
      case 'muster': case 'squad': case 'dismiss': case 'cross': {
        if (!OWNERS.squad.includes(part)) { no('not yours to order'); break; }
        if (e.do === 'muster') {
          const lead = w.people[e.leader]; if (!lead || lead.down !== null) { no('nobody to lead'); break; } const at = placeOf(w, lead); settle(w, lead); outOf(w, lead);
          const id: SquadId = `s${w.next++}`; const q: Squad = { id, land: lead.land, town: lead.town, who: [lead.id], order: e.order ?? { do: 'follow' }, wide: wideOf(e.wide), under: null, trail: [at], face: 5, pace: 100, gone: 0 };
          w.squads[id] = q; lead.squad = id; for (const i of e.who) enlist(w, q, i); for (const i of e.over ?? []) if (Object.hasOwn(w.squads, i) && i !== id) w.squads[i].under = id; if (q.order.do === 'work') handOut(w, q); if (tooFew(w, q)) dismiss(w, q); break;
        }
        const q = Object.hasOwn(w.squads, e.id) ? w.squads[e.id] : null; if (!q) { no('no such squad'); break; } if (e.do === 'dismiss') { dismiss(w, q); break; }
        if (e.do === 'cross') { if (!w.lands[e.land]) { no('no such land'); break; } cross(w, q, e.land, e.at); break; }
        if (e.under !== undefined) { let u = e.under; while (u && u !== q.id) u = w.squads[u]?.under ?? null; if (u || (e.under && !Object.hasOwn(w.squads, e.under))) { no('no such squad, or it would go behind itself'); break; } settle(w, w.people[q.who[0]]); const o = q.under && w.squads[q.under]; q.under = e.under; if (o && o.id !== e.under && tooFew(w, o)) dismiss(w, o); }
        for (const i of e.add ?? []) enlist(w, q, i); for (const i of e.drop ?? []) { const p = w.people[i]; if (p?.squad === q.id) { settle(w, p); outOf(w, p); } }
        if (e.leader && e.leader !== q.who[0] && q.who.includes(e.leader)) lead(w, q, w.people[e.leader]);
        if (e.wide) q.wide = wideOf(e.wide); if (e.order) { for (const i of q.who) if (ranked(w, w.people[i])) settle(w, w.people[i]); if (q.order.do === 'camp' && e.order.do !== 'camp') rise(w, q, e.order); q.order = structuredClone(e.order); if (e.order.do === 'work') handOut(w, q); } break;
      }
      case 'found': { moves.towns++; if (!w.lands[e.land] || (e.store !== NO_STORE && !w.things[e.store])) { no('no such land or store'); break; } const id = `t${w.next++}` as const; w.towns[id] = { id, name: e.name, land: e.land, at: e.at, store: e.store, keeps: [], leader: null, since: dayOf(w.t) }; if (e.store !== NO_STORE) { const x = w.things[e.store]; dealt(w, x); x.town = id; dealt(w, x); } break; }
      case 'town': { const t = w.towns[e.id]; if (!t) { no('no such town'); break; } if (Object.keys(e.set).some((k) => !OWNERS[k]?.includes(part))) { no('not your field'); break; } Object.assign(t, structuredClone(e.set)); if ('name' in e.set || 'store' in e.set || 'at' in e.set) moves.towns++; break; }
      case 'sight': if (w.sightings.some((s) => s.id === e.id)) no('already seen'); else w.sightings.push({ id: e.id, land: e.land, at: e.at, town: e.town, step: 0, since: w.t, moved: w.t, say: e.say }); break;
      case 'worse': { const s = w.sightings.find((x) => x.id === e.id); if (!s) no('not seen'); else if (!mayWorsen(w, s.id)) no('not now'); else { s.step++; s.moved = w.t; } break; }
      case 'unsight': w.sightings = w.sightings.filter((s) => s.id !== e.id); break;
      case 'news': tell(w, { t: w.t, weight: e.weight, who: e.who, at: e.at, land: e.land, say: e.say, ...(e.why ? { why: e.why } : {}) }); break;
      case 'ask': { const n = e.k.split('/')[0]; const p = partOf(bag, n); if (p?.entry) effect(w, p.name, p.entry(w, { k: e.k, d: e.d, by: 'u0', t: w.t }), bag); break; }
      case 'slice': moves.slices++; if (part === 'trade') moves.trade++; if (e.path) lay((w.slices[part] ??= {}) as Record<string, unknown>, e.path, e.value, !!e.stays); else w.slices[part] = renewed(e.value, w.slices[part]); if (!e.still && partOf(bag, part)?.helps) tempo++; break;
    }
  }
}
/** One step at a time, and never two within 12 hours, open or closed. What starts, starts at step 0. What may move while the game is
 * closed is for the part it belongs to. */
export function mayWorsen(w: World, id: string): boolean {
  const s = w.sightings.find((x) => x.id === id); if (!s || s.step >= 3) return false;
  return w.t - s.moved >= 12 * HOUR;
}
export function person(id: PersonId, name: string, born: number, look: number, trait: Trait, town: Person['town'], land: LandId, at: Cell, t: Tick): Person {
  return { id, name, born, look, trait, traitPoints: 0, practice: {}, today: {}, aim: null, town, land, u: uOf(at), v: vOf(at), health: 10, hunger: 0, ate: dayOf(t), toil: 0, fed: 0, rep: 0, deeds: [], hand: null, wear: null, back: null, load: {}, pulls: null, wetTo: 0, woke: t, worn: false, down: null, squad: null, stays: null, trip: null, by: null, mask: 0, plan: null, lived: t, belt: undefined, kit: undefined };
}
/** Into a trip, or out of the one they are in. A trip whose leader goes has none; one with nobody left is over. */
function join(w: World, p: Person, id: TripId | null): void {
  const t = p.trip && w.trips[p.trip]; if (p.trip === id) return; p.trip = id; if (!t) return;
  if (t.leader === p.id) t.leader = null; if (!peopleOf(w).some((q) => q.trip === t.id)) end(w, t);
}
function end(w: World, t: Trip): void { delete w.trips[t.id]; for (const p of peopleOf(w)) if (p.trip === t.id) p.trip = null; for (const x of thingsOf(w)) if (x.trip === t.id) { delete x.trip; x.town ??= t.town; dealt(w, x); } }
/** Stand a walking person on the last cell they reached. What they had walked beyond it stays in `gone`, and comes back as the answer. */
export function settle(w: World, p: Person): number {
  if (p.squad && ranked(w, p)) { const c = placeOf(w, p); p.u = uOf(c); p.v = vOf(c); return 0; }
  const s = p.plan?.steps[0]; if (!p.plan || s?.do !== 'go') return 0;
  const { gone } = p.plan; const mode = modeOf(p); let c: Cell; let d: number; if (gone <= 0 || p.mask) { c = placeOf(w, p); d = gone - (p.mask ? cost(w, p.land, p.plan.start, s.to, mode) - cost(w, p.land, c, s.to, mode) : 0); }
  else { const k = trekOf(w, p.land, p.plan, s.to, mode); const i = reached(k, gone); c = k.cells[i]; d = gone - k.far[i]; } // what is left of a shortest way is the shortest from there
  if (c !== cellOf(p.u, p.v)) { p.u = uOf(c); p.v = vOf(c); } p.plan.start = c; p.plan.gone = Math.max(-STRAIGHT, Math.min(SLANT * 2, d)); return p.plan.gone;
}
/** How far somebody stands from the middle of their cell, so that a tap is never faster than walking. */
const offCentre = (p: Person): number => { const c = cellOf(p.u, p.v); return Math.floor((Math.max(Math.abs(p.u - uOf(c)), Math.abs(p.v - vOf(c))) * STRAIGHT) / CELL); };
export function drop(w: World, p: Person): void {
  unhitch(w, p);
  if (!loads(p.load)) return; for (const k in p.load) note(p, k as Good, -p.load[k as Good]!);
  const x = laid(w, { id: `x${w.next++}`, kind: 'hands/heap', land: p.land, at: placeOf(w, p), town: p.trip ? null : p.stays ?? p.town, ...(p.trip ? { trip: p.trip } : {}), holds: p.load, n: {} }); noteAll(x, 1); p.load = {}; stir(w, p);
}
export function take(w: World, p: Person, by: Person['by']): void {
  for (const q of steered(w)) if (q.by === by) letGo(w, q); // what they were told to do they finish, then they think for themselves
  settle(w, p); p.by = by; p.mask = 0; const s = p.plan?.steps[0]; // a piece of work goes on under the new hands, a walk does not, nor a hunt that nobody saw: whoever is steered goes after a deer they see
  if (p.plan && s && (s.do === 'sleep' || (s.do === 'act' && s.act.kind !== 'hands/hunt'))) { p.plan = { ...p.plan, steps: [s] }; delete p.plan.slot; } else p.plan = null; hands(w); // another plan: whoever keeps count of what the old one promised sees that it is gone
}

/* ---- squads ---- */
const tell = (w: World, n: World['news'][number]) => { w.news.push(n); if (w.news.length > 240) w.news = w.news.slice(-200); };
export const MOST_SQUAD = 60;
const wideOf = (n: number | undefined) => Math.max(1, Math.min(12, Math.floor(n ?? 3) || 3));
/** In the ranks: placed by the squad, and nothing of their own to do. */
export const ranked = (w: World, p: Person): boolean => !!p.squad && !p.plan && !p.by && p.down === null && !alone(w, w.squads[p.squad], p.id);
/** At camp everybody goes by their own plan, and so does a leader whom neither an order nor a squad in front takes along. */
const alone = (w: World, q: Squad, i: PersonId): boolean => q.order.do === 'camp' || (q.who[0] === i && (q.order.do === 'work' || (q.order.do === 'follow' && !above(w, q))));
const leads = (w: World, p: Person): boolean => !!p.squad && w.squads[p.squad].who[0] === p.id;
/** Does the head of the squad go where the leader goes, or where the order says? */
const led = (w: World, q: Squad): boolean => q.order.do === 'work' || q.order.do === 'camp' || (q.order.do === 'follow' && !above(w, q)) || !!w.people[q.who[0]].by;
/** The squad it goes with, if that is in this land. */
const above = (w: World, q: Squad): Squad | null => { const u = q.under && w.squads[q.under]; return u && u.land === q.land ? u : null; };
/** One alone is a squad only while other squads go with it. */
const tooFew = (w: World, q: Squad): boolean => q.who.length < 1 || (q.who.length < 2 && !Object.values(w.squads).some((s) => s.under === q.id));
/** The squads of a land, each behind the one it walks after: first the one they all go with, then those under it by number, and behind each of these its own. */
export function lineOf(w: World, land: LandId): [q: Squad, front: Squad | null][] {
  const all = (Object.keys(w.squads) as SquadId[]).sort(byNo).map((i) => w.squads[i]).filter((q) => q.land === land); const kids = new Map<SquadId, Squad[]>(); const out: [Squad, Squad | null][] = [];
  for (const q of all) { const u = above(w, q); if (u) { const l = kids.get(u.id); if (l) l.push(q); else kids.set(u.id, [q]); } }
  const put = (q: Squad, front: Squad | null): Squad => { out.push([q, front]); let last = q; for (const k of kids.get(q.id) ?? []) last = put(k, last); return last; };
  for (const q of all) if (!above(w, q)) put(q, null); return out;
}
function enlist(w: World, q: Squad, i: PersonId): void { const p = w.people[i]; if (!p || p.down !== null || p.land !== q.land || p.squad === q.id || q.who.length >= MOST_SQUAD) return; settle(w, p); q.who.push(i); outOf(w, p); if (p.pulls) unhitch(w, p); p.squad = q.id; if (!p.by) p.plan = back(w, q, p); }
function dismiss(w: World, q: Squad): void { const at = q.who.map((i) => placeOf(w, w.people[i])); const r = q.who.map((i) => ranked(w, w.people[i])); q.who.forEach((i, k) => { const p = w.people[i]; if (r[k]) { p.u = uOf(at[k]); p.v = vOf(at[k]); } p.squad = null; }); delete w.squads[q.id];
  for (const s of Object.values(w.squads)) if (s.under === q.id) s.under = q.under; const u = q.under && w.squads[q.under]; if (u && tooFew(w, u)) dismiss(w, u); } // whoever went with it goes with the one above
/** Out of the squad, standing where `settle` or a fall has put them. The next in line leads. The last one left is no squad. */
function outOf(w: World, p: Person): void { const q = p.squad && w.squads[p.squad]; p.squad = null; if (!q) return; q.who = q.who.filter((i) => i !== p.id); if (q.who.length) q.land = w.people[q.who[0]].land; if (tooFew(w, q)) dismiss(w, q); }
/** The walk back to their place, or null if they are at it. */
function back(w: World, q: Squad, p: Person): Plan | null { if (q.order.do === 'camp') return null; const to = slotOf(w, q, p.id); const at = cellOf(p.u, p.v); return apart2(at, to) <= 2 ? null : { from: 'lead', why: { key: 'lead/back' }, steps: [{ do: 'go', to }], gone: 0, start: at }; }
/** Nobody steers them any more. Somebody of a squad who has nothing left to do walks back to their place in it. */
function letGo(w: World, p: Person): void { p.by = null; p.mask = 0; const q = p.squad && w.squads[p.squad]; if (!q || q.who[0] === p.id) return; if (p.pulls && q.order.do !== 'camp') unhitch(w, p); if (!p.plan) p.plan = back(w, q, p); }
/** Somebody else of the squad leads it from here. The line forms again behind them. */
function lead(w: World, q: Squad, h: Person): void { const l = q.who.map((i) => w.people[i]).filter((p) => ranked(w, p)); for (const p of l) settle(w, p); const at = placeOf(w, h); q.who = [h.id, ...q.who.filter((i) => i !== h.id)]; q.land = h.land; if (q.order.do === 'camp') return; q.trail = [at]; q.gone = 0; for (const p of l) if (p !== h) p.plan = back(w, q, p); }
/** The head has been carried off: whoever was in the ranks stands where they are and goes after it on their own feet. */
function scatter(w: World, q: Squad, to: Cell): void { const l = q.who.map((i) => w.people[i]).filter((p, k) => k > 0 && ranked(w, p)); for (const p of l) settle(w, p); q.trail = [to]; q.gone = 0; for (const p of l) p.plan = back(w, q, p); }
/** Camp is over: the line forms again behind wherever the leader stands. Whoever pulls a cart, or is in another land by now, is out of it and comes by themselves. */
function rise(w: World, q: Squad, o: Order): void { const l = q.who.map((i) => w.people[i]).filter((p) => p.down === null && !p.by); for (const p of l) settle(w, p); for (const i of [...q.who]) { const p = w.people[i]; if (p.squad === q.id && (p.land !== q.land || (p.pulls && !leads(w, p)))) outOf(w, p); } if (!w.squads[q.id]) return; const h = w.people[q.who[0]]; q.trail = [placeOf(w, h)]; q.gone = 0; q.order = structuredClone(o); for (const p of l) if (p.squad === q.id) { p.plan = null; if (p !== h) p.plan = back(w, q, p); } }
/** Over the edge: whoever is in the ranks or within 8 cells of the head, cart and all. The rest are out of it and come on their own feet. */
function cross(w: World, q: Squad, land: LandId, to: Cell): void { const h = w.people[q.who[0]]; const at = placeOf(w, h); const l = q.who.map((i) => w.people[i]); const near8 = l.map((p) => p === h || ranked(w, p) || (!p.by && p.down === null && p.land === h.land && apart2(placeOf(w, p), at) <= 64));
  l.forEach((p, k) => { if (!near8[k]) settle(w, p); }); const c = stand(w, land, to, modeOf(h));
  l.forEach((p, k) => { if (!near8[k]) return; p.plan = null; p.land = land; p.u = uOf(c); p.v = vOf(c); const x = p.pulls && w.things[p.pulls]; if (x) { lifted(w, x); x.land = land; x.at = c; laid(w, x); } }); q.land = land; q.trail = [c]; q.gone = 0; if (q.order.do !== 'follow' && q.order.do !== 'camp') q.order = { do: 'hold' }; recount(w); l.forEach((p, k) => { if (!near8[k]) outOf(w, p); }); }
/** Everybody in the ranks goes and does it, once, each by their own plan. Then they are back in the ranks. */
function handOut(w: World, q: Squad): void { if (q.order.do !== 'work') return; const act = q.order.act; const x = typeof act.on === 'string' ? w.things[act.on] : null; const to = x ? whereIs(w, x) : (act.on as Cell);
  for (const i of q.who) { const p = w.people[i]; if (!p.by && p.down === null && p.land === q.land && (!p.plan || p.plan.why.key === 'lead/back')) { settle(w, p); p.plan = { from: 'lead', why: { key: 'lead/work' }, steps: [{ do: 'go', to }, { do: 'act', act: structuredClone(act) }], gone: 0, start: cellOf(p.u, p.v) }; } } }
/** Somebody's place in the ranks: rows of `wide` behind the head along the way it came, closing in where the ground is shut. */
export function slotOf(w: World, q: Squad, i: PersonId): Cell {
  const k = q.who.indexOf(i); if (k <= 0) return q.trail[0]; const row = Math.floor(k / q.wide); const col = k % q.wide; const off = col % 2 ? (col + 1) >> 1 : -(col >> 1); // the middle, then one to each side
  const last = q.trail.length - 1; const a = q.trail[Math.min(row, last)]; const b = q.trail[Math.min(row + 1, last)]; const [hu, hv] = HEAD[q.face - 1];
  let du = (a % WIDE) - (b % WIDE); let dv = Math.floor(a / WIDE) - Math.floor(b / WIDE); if (a === b) { du = Math.abs(hu) > 400 ? Math.sign(hu) : 0; dv = Math.abs(hv) > 400 ? Math.sign(hv) : 0; }
  const behind = Math.max(0, row - last); const au = (a % WIDE) - du * behind; const av = Math.floor(a / WIDE) - dv * behind;
  for (let o = Math.abs(off), s = Math.sign(off); o >= 0; o--) { const u = au - dv * s * o; const v = av + du * s * o; if (u >= 0 && v >= 0 && u < WIDE && v < HIGH && openAt(w, q.land, v * WIDE + u)) return v * WIDE + u; }
  return openAt(w, q.land, a) ? a : q.trail.find((c) => openAt(w, q.land, c)) ?? stand(w, q.land, a);
}
/** One look a second at the slowest of them, and one step of the head along the one path. `ticks` is 1 near and 600 far. `front`: the squad it walks behind. `tail`: those who walk behind it. */
export function march(w: World, q: Squad, ticks: number, front: Squad | null = null, tail: readonly Squad[] = []): void {
  const lead = w.people[q.who[0]]; if (still(w, lead)) return; const push = (c: Cell) => { const o = q.trail[0]; if (c === o) return; const du = (c % WIDE) - (o % WIDE), dv = Math.floor(c / WIDE) - Math.floor(o / WIDE); let best = -1e9; HEAD.forEach(([a, b], i) => { const d = a * du + b * dv; if (d > best) { best = d; q.face = i + 1; } }); q.trail.unshift(c); q.trail.length = Math.min(q.trail.length, Math.floor((q.who.length - 1) / q.wide) + 2); };
  if (led(w, q)) { if (!ranked(w, lead) && q.order.do !== 'camp') push(placeOf(w, lead)); return; }
  if (!lead.plan) { lead.u = uOf(q.trail[0]); lead.v = vOf(q.trail[0]); }
  const mode = modeOf(lead); const o = q.order; let to: Cell | null = o.do === 'go' ? stand(w, q.land, o.to, mode) : null; if (o.do === 'follow' && front) { to = stand(w, q.land, front.trail[front.trail.length - 1], mode); if (apart2(q.trail[0], to) <= 2) return; }
  if (o.do === 'meet') { const f = Object.hasOwn(w.squads, o.squad) ? w.squads[o.squad] : null; if (!f || f.land !== q.land) { q.order = { do: 'hold' }; return; } if (within(q, f)) return; const c = f.trail[0]; to = stand(w, q.land, Math.floor(Math.floor(c / WIDE) / 4) * 4 * WIDE + 2 * WIDE + Math.floor((c % WIDE) / 4) * 4 + 2, mode); }
  if (to === null || to === q.trail[0]) { if (o.do === 'go') q.order = { do: 'hold' }; return; }
  if (ticks > 1 || w.t % 20 === Number(q.id.slice(1)) % 20) { const lit = litAt(w, q.land, q.trail[0]); let k = 250; for (const i of q.who) { const p = w.people[i]; if (ranked(w, p)) k = Math.min(k, paceOf(w, p, 'walk', lit)); } q.pace = k; }
  const f = field(w, q.land, to, q.trail[0], mode); if (f[q.trail[0]] >= FAR) { if (o.do !== 'follow') q.order = { do: 'hold' }; return; }
  const tight = openAt(w, q.land, q.trail[0], mode) < 100 && q.who.length > 8 ? 2 : 1; const all = f[q.trail[0]] - q.gone; const pace = Math.min(q.pace, ...tail.map((s) => s.pace)); q.gone += Math.floor((pace * ticks) / tight); // the whole line goes as fast as its slowest
  if (lead.pulls) lead.toil += Math.max(0, Math.min(ticks, Math.ceil((all * tight) / (pace || 1))));
  for (let guard = 0; guard < 400; guard++) { const c = q.trail[0]; if (c === to) { q.gone = 0; break; } const n = downhill(f, c); if (n === c || q.gone < f[c] - f[n]) break; q.gone -= f[c] - f[n]; push(n); }
  if (!lead.plan) { lead.u = uOf(q.trail[0]); lead.v = vOf(q.trail[0]); }
}
/** Every squad of a land takes its step, the front ones first. */
function marches(w: World, land: LandId, ticks: number): void { const l = lineOf(w, land); l.forEach(([q, front], i) => { let n = i + 1; if (!front) while (n < l.length && l[n][1]) n++; march(w, q, ticks, front, front ? [] : l.slice(i + 1, n).map(([s]) => s)); }); }
const downhill = (f: Int32Array, c: Cell): Cell => { let best = c; const cu = c % WIDE; const cv = (c - cu) / WIDE; for (const [du, dv] of NB) { const u = cu + du, v = cv + dv; if (u < 0 || v < 0 || u >= WIDE || v >= HIGH) continue; const n = v * WIDE + u; if (f[n] < f[best]) best = n; } return best; };
const within = (a: Squad, b: Squad): boolean => apart2(a.trail[0], b.trail[0]) <= 16;
/** Squads that have reached the one they were sent to meet: every part is told, and says what comes of it. */
function meetings(w: World, land: LandId, ticks: number, bag: Bag): void {
  for (const id of (Object.keys(w.squads) as SquadId[]).sort(byNo)) { const a = w.squads[id]; if (a?.land !== land || a.order.do !== 'meet') continue; const b = w.squads[a.order.squad]; if (!b || !within(a, b) || (b.order.do === 'meet' && b.order.squad === a.id && byNo(b.id, a.id) < 0)) continue;
    for (const q of bag.parts) if (q.meets && w.squads[a.id] && w.squads[b.id]) apply(w, q.name, q.meets(w, a, b, ticks), bag); }
}
/** Which of a squad a blow falls on: `n` of them by `roll`, the front two rows first. Somebody may be named twice. */
export function toll(w: World, q: Squad, n: number, what: string): PersonId[] { const l: PersonId[] = []; for (let i = 0; i < n; i++) l.push(q.who[pickOf(w.seed, what, `${q.id}|${i}`, w.t, Math.min(q.who.length, q.wide * 2))]); return l; }

/* ---- walking by hand ---- */
/** Sixteen headings, clockwise from right, in 1024ths. */
export const HEAD: readonly (readonly [number, number])[] = [[1024, 0], [946, 392], [724, 724], [392, 946], [0, 1024], [-392, 946], [-724, 724], [-946, 392], [-1024, 0], [-946, -392], [-724, -724], [-392, -946], [0, -1024], [392, -946], [724, -724], [946, -392]];
/** Up against a house: if the heading comes out on open ground behind it, a short way round, one step on that way. A wall with corners would hold a thumb fast. */
function round(w: World, p: Person, mode: Mode, pace: number): boolean {
  const c = cellOf(p.u, p.v); const [hu, hv] = HEAD[p.mask - 1]; let past = false;
  for (let k = 1; k <= 24; k++) { // a quarter of a cell at a time
    const u = p.u + hu * k; const v = p.v + hv * k; if (u < 0 || v < 0 || u >= WIDE * CELL || v >= HIGH * CELL) return false; const to = cellOf(u, v); if (!openAt(w, p.land, to, mode)) { past = true; continue; } if (!past || to === c) continue;
    const f = field(w, p.land, to, c, mode); if (f[c] > 8 * STRAIGHT) return false; let n = c; for (const [a, b] of NB) { const x = c + b * WIDE + a; if (f[x] < f[n] && f[c + a] < FAR && f[c + b * WIDE] < FAR) n = x; } const du = uOf(n) - p.u; const dv = vOf(n) - p.v; const d = Math.max(Math.abs(du), Math.abs(dv)); const step = Math.min(pace, d); if (!step) return false;
    p.u += Math.trunc((du * step) / d); p.v += Math.trunc((dv * step) / d); if (p.pulls) p.toil++; return true;
  }
  return false;
}
/** One tick for somebody holding a heading (1 to 16). Blocked, they slide along what is in the way. */
export function walk(w: World, p: Person): void {
  const mode = modeOf(p); const here = openAt(w, p.land, cellOf(p.u, p.v), mode);
  const pace = Math.floor((SPEED * paceOf(w, p, 'walk', litAt(w, p.land, cellOf(p.u, p.v))) * (here || 100)) / 10_000);
  for (const turn of [0, 1, -1, 2, -2, 3, -3]) {
    const [hu, hv] = HEAD[(p.mask - 1 + turn + 16) % 16];
    const cut = turn === 0 ? 100 : [0, 92, 70, 38][Math.abs(turn)];
    const u = p.u + Math.trunc((hu * pace * cut) / 102_400); const v = p.v + Math.trunc((hv * pace * cut) / 102_400);
    if (u < 0 || v < 0 || u >= WIDE * CELL || v >= HIGH * CELL) continue; // the edge of the land
    if (!openAt(w, p.land, cellOf(u, v), mode)) { if (turn === 0 && gridOf(w, p.land).doors.has(cellOf(u, v)) && round(w, p, mode, pace)) return; continue; }
    p.u = u; p.v = v; if (p.pulls) p.toil++; return;
  }
  /* square on to something: if the way ahead is open a short step to one side, it is a corner, so go round it */
  const [hu, hv] = HEAD[p.mask - 1]; const open = (u: number, v: number) => u >= 0 && v >= 0 && u < WIDE * CELL && v < HIGH * CELL && openAt(w, p.land, cellOf(u, v), mode) > 0;
  for (let k = 1; k <= 4; k++) for (const s of [1, -1]) {
    const su = p.u - s * hv * k; const sv = p.v + s * hu * k; // up to one cell to the side
    if (!open(su, sv) || !open(su + hu * 2, sv + hv * 2)) continue;
    const u = p.u - Math.trunc((s * hv * pace * 70) / 102_400); const v = p.v + Math.trunc((s * hu * pace * 70) / 102_400);
    if (open(u, v)) { p.u = u; p.v = v; return; }
  }
  /* drawn beside the cell they are on, as at the end of a trunk over the river: onto it first */
  if (!here) { const c = placeOf(w, p); const du = uOf(c) - p.u, dv = vOf(c) - p.v; const d = Math.max(Math.abs(du), Math.abs(dv)); const step = Math.min(Math.max(1, pace), d); if (d) { p.u += Math.trunc((du * step) / d); p.v += Math.trunc((dv * step) / d); } return; }
  /* straight on is shut, and only one side is open: that way it goes on. With both open it is a wall, and they stop */
  if ((p.mask - 1) % 4) return; const [l, r] = [4, -4].map((turn) => { const [a, b] = HEAD[(p.mask - 1 + turn + 16) % 16]; return { a, b, ok: open(p.u + a * 4, p.v + b * 4) }; }); if (l.ok === r.ok) return; const to = l.ok ? l : r; p.u += Math.trunc((to.a * pace * 70) / 102_400); p.v += Math.trunc((to.b * pace * 70) / 102_400);
}

/** What a trade or a tool adds, in hundredths: every part's `helps` multiplied, between half and two and a half. */
export function helped(w: World, p: Person, kind: string, bag: Bag): number {
  let k = 100; for (const q of knownOf(bag).help) k = Math.floor((k * q.helps!(w, p, kind)) / 100); return Math.max(50, Math.min(250, k));
}
/** Is a squad under way? Ordered to go it holds once it is there, and ordered to meet it stands once they are near. Behind a leader it goes when they do, and behind another squad when that one does. */
function underWay(w: World, q: Squad, deep = 8): boolean {
  const h = w.people[q.who[0]]; const o = q.order.do; if (!h || o === 'hold' || o === 'camp' || o === 'work') return false; if (q.order.do === 'meet' && !h.by) { const f = w.squads[q.order.squad]; return !!f && f.land === q.land && apart2(f.trail[0], q.trail[0]) > 16; } if (o === 'go' && !h.by) return true;
  const up = o === 'follow' && !h.by && q.under ? w.squads[q.under] : undefined; return up && up.land === q.land && deep > 0 ? underWay(w, up, deep - 1) : h.mask !== 0 || h.plan?.steps[0]?.do === 'go';
}
/** In the ranks of a squad that is under way: no plan of their own, but their legs know it. */
export const onMarch = (w: World, p: Person): boolean => !!p.squad && ranked(w, p) && underWay(w, w.squads[p.squad]);

/* ---- doing what the plan says, for a number of ticks: 1 near, up to 600 far ---- */
/** Under which name half-done work is kept in `World.done`. */
/** Within reach of the hands: 3.4 cells, and never over the river. */
export const byHand = (w: World, p: Person, x: Cell, at: Cell): boolean => apart2(x, at) <= 11 && sideOf(w, p.land, x) === sideOf(w, p.land, at);
export const doneKey = (p: Person, a: Act): string => (a.own ? `${p.id}|${a.kind}` + (a.data === undefined ? '' : '|' + a.data) : `${p.land}|${a.kind}|${a.on}`); // their own work goes with them: a step to one side loses nothing
/** The name of what a plan is at, kept beside it: it is looked up on every tick of the work. */
const names = new WeakMap<Plan, [act: Act, key: string]>();
function nameOf(p: Person, plan: Plan, a: Act): string { const old = names.get(plan); if (old && old[0] === a) return old[1]; const key = doneKey(p, a); names.set(plan, [a, key]); return key; }
function unhitch(w: World, p: Person): void { const x = p.pulls && w.things[p.pulls]; if (x) { x.at = placeOf(w, p); x.puller = null; } p.pulls = null; }
/** One tick for somebody who only goes on with what they are at, as most people do on most ticks. False: there is more to it, and nothing has been done yet. */
function goesOn(w: World, p: Person, bag: Bag): boolean {
  const plan = p.plan; const now = plan?.steps[0]; if (!now || p.down !== null) return false; const work = plan!.trade;
  if (now.do === 'wait' || now.do === 'sleep') { if ((now.do === 'wait' ? now.ticks * 100 : FAR) - plan!.gone <= 100 || (now.do === 'sleep' && !isDark(w.t))) return false; plan!.gone += 100; }
  else if (now.do === 'go') { const k = trekOf(w, p.land, plan!, now.to, modeOf(p)); if (k.all >= FAR) return false; const pace = paceOf(w, p, 'walk', !isDark(w.t) || sees(w, p, placeOf(w, p))) || 1; if (k.all - plan!.gone <= pace) return false; if (p.pulls) p.toil++; plan!.gone += pace; }
  else if (now.do === 'act') { const key = nameOf(p, plan!, now.act); const pace = Math.floor((paceOf(w, p, 'work', sees(w, p, cellOf(p.u, p.v))) * helped(w, p, now.act.kind, bag)) / 100) || 1; const had = w.done[key] ?? 0; if (now.act.need * 100 - had <= pace) return false; w.done[key] = had + pace; const t = now.act.worth === undefined ? work ?? now.act.trade : undefined; if (t) p.today[t] = (p.today[t] ?? 0) + 1; return true; }
  else return false;
  if (work) p.today[work] = (p.today[work] ?? 0) + 1; return true;
}
/** What somebody is at, and how fast, for as long as they are at the same step of the same plan and nothing about them is another: most people do the same on most ticks. Beside the world, never in it. By day alone for a walk and for work, since in the dark it hangs on every light that is carried past.
 * `helps` of a part may ask for nothing but the kind of work, the person's `practice`, `hand`, `belt` and `kit`, their personality, the cell they work on and what the survey says of it, and the part's own slice, or an old answer is used here for up to an hour. */
interface Beat { plan: Plan; step: Step; tempo: number; pace: number; top: number; key: string; trade: Job | undefined; counts: boolean; trek: Trek | null; start: Cell; hunger: number; worn: boolean; health: number; hand: Person['hand']; belt: Person['belt']; kit: Person['kit']; practice: Person['practice']; skill: number; points: number; pulls: Person['pulls']; load: Goods; moved: number; loaded: boolean }
function beatOf(w: World, p: Person, bag: Bag, dark: boolean): Beat | undefined {
  const plan = p.plan; const step = plan?.steps[0]; if (!step || p.down !== null || (step.do !== 'wait' && step.do !== 'sleep' && step.do !== 'go' && step.do !== 'act')) return undefined;
  const k: Beat = { plan: plan!, step, tempo, pace: 100, top: FAR, key: '', trade: plan!.trade, counts: true, trek: null, start: plan!.start, hunger: p.hunger, worn: p.worn, health: p.health, hand: p.hand, belt: p.belt, kit: p.kit, practice: p.practice, skill: 0, points: p.traitPoints, pulls: p.pulls, load: p.load, moved: moves.all + begun, loaded: hasLoad(p.load) };
  if (step.do === 'wait') k.top = step.ticks * 100; if (step.do === 'wait' || step.do === 'sleep') return k; if (dark) return undefined;
  if (step.do === 'go') { const t = trekOf(w, p.land, plan!, step.to, modeOf(p)); if (t.all >= FAR) return undefined; k.trek = t; k.top = t.all; k.pace = paceOf(w, p, 'walk', true) || 1; return k; }
  const { act } = step; k.trade ??= act.trade; k.counts = act.worth === undefined; k.skill = k.trade ? p.practice[k.trade] ?? 0 : 0; k.key = nameOf(p, plan!, act); k.top = act.need * 100; k.pace = Math.floor((paceOf(w, p, 'work', true) * helped(w, p, act.kind, bag)) / 100) || 1; return k;
}
/** One tick of that, when nothing is another and the step does not end in it. False: nothing has been done yet, and it has to be looked at. */
function goesBy(w: World, p: Person, k: Beat, dark: boolean): boolean {
  const plan = p.plan; if (k.plan !== plan || k.step !== plan.steps[0] || p.down !== null) return false; const what = k.step.do;
  if (what === 'wait' || what === 'sleep') { if (k.top - plan.gone <= 100 || (what === 'sleep' && !dark)) return false; plan.gone += 100; }
  else {
    if (dark || k.tempo !== tempo || k.hunger !== p.hunger || k.worn !== p.worn || k.health !== p.health) return false;
    if (what === 'go') {
      if (k.start !== plan.start || k.pulls !== p.pulls || k.points !== p.traitPoints || k.load !== p.load || k.trek!.g !== gridOf(w, p.land)) return false; if (k.moved !== moves.all + begun) { if (k.loaded !== hasLoad(p.load)) return false; k.moved = moves.all + begun; }
      if (k.top - plan.gone <= k.pace) return false; if (p.pulls) p.toil++; plan.gone += k.pace;
    } else { const t = k.trade; if (k.start !== plan.start || k.points !== p.traitPoints || k.hand !== p.hand || k.belt !== p.belt || k.kit !== p.kit || k.practice !== p.practice || (t && k.skill !== (p.practice[t] ?? 0))) return false; const had = w.done[k.key] ?? 0; if (k.top - had <= k.pace) return false; w.done[k.key] = had + k.pace; }
  }
  if (k.trade && k.counts) p.today[k.trade] = (p.today[k.trade] ?? 0) + 1; return true;
}
export function advance(w: World, p: Person, ticks: number, bag: Bag): void { if (ticks === 1 ? !goesOn(w, p, bag) : !staysAt(w, p, ticks, bag)) lives(w, p, ticks, bag); }
/** The same for many ticks at once: whoever waits, sleeps or works on past the end of them. Most of a far land does, and at night all of it. */
function staysAt(w: World, p: Person, ticks: number, bag: Bag): boolean {
  const plan = p.plan; const s = plan?.steps[0]; if (!s || p.down !== null) return false; let trade = plan!.trade;
  if (s.do === 'wait' || s.do === 'sleep') { if ((s.do === 'sleep' && !isDark(w.t)) || (s.do === 'wait' ? s.ticks * 100 : FAR) - plan!.gone <= ticks * 100) return false; plan!.gone += ticks * 100; }
  else if (s.do === 'act') { const key = nameOf(p, plan!, s.act); const pace = Math.floor((paceOf(w, p, 'work', sees(w, p, cellOf(p.u, p.v))) * helped(w, p, s.act.kind, bag)) / 100) || 1; const had = w.done[key] ?? 0; if (s.act.need * 100 - had <= pace * ticks) return false; w.done[key] = had + pace * ticks; trade = s.act.worth === undefined ? trade ?? s.act.trade : undefined; }
  else return false;
  if (trade) p.today[trade] = (p.today[trade] ?? 0) + ticks; return true;
}
/** The work somebody is at, if others can be at it with them. */
const shared = (p: Person): string | undefined => { const s = p.plan?.steps[0]; return s?.do === 'act' && !s.act.own ? `${s.act.kind}|${s.act.on}` : undefined; };
let asked = 0; // what the answers have cost so far, for `share`
/** Whatever else there is to do: the next step, or somebody asks what to do next. */
function lives(w: World, p: Person, ticks: number, bag: Bag): void {
  let left = ticks; let was = ticks; let trade: Job | undefined;
  const pause = (): void => { p.plan = p.by ? null : { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'wait', ticks: 20 }], gone: 0, start: cellOf(p.u, p.v) }; stir(w, p); }; // think again in a second
  for (let guard = 0; left > 0 && guard < 400; guard++) {
    if (trade) p.today[trade] = (p.today[trade] ?? 0) + was - left; was = left; trade = undefined; // practice
    if (p.down !== null || w.people[p.id] !== p) return;
    if (!p.plan || !p.plan.steps.length) {
      if (p.by) { p.plan = null; stir(w, p); return; }
      p.plan = null; stir(w, p); if (p.squad) { const q = w.squads[p.squad]; if (q.order.do !== 'camp' && (!leads(w, p) || !led(w, q))) { p.plan = back(w, q, p); if (!p.plan) return; if (left < ticks) { p.plan.gone = 0; } } }
      if (!p.plan) for (const n of NEXT) { const q = partOf(bag, n)?.next?.(w, p); if (q?.steps.length) { asked += n === 'work' ? BUSY : IDLE; p.plan = { ...q, steps: [...q.steps], gone: 0, start: cellOf(p.u, p.v) }; break; } }
      if (!p.plan) { p.plan = { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'wait', ticks: 100 }], gone: 0, start: cellOf(p.u, p.v) }; }
      stir(w, p);
    }
    const plan = p.plan; const s = plan.steps[0]; trade = s.do === 'act' && s.act.worth !== undefined ? undefined : plan.trade ?? (s.do === 'act' ? s.act.trade : undefined); const at = cellOf(p.u, p.v);
    const step = () => { plan.steps.shift(); plan.gone = 0; plan.start = cellOf(p.u, p.v); stir(w, p); };
    if (s.do === 'go') {
      const all = ticks > 1 ? walkFar(w, p, plan.start, s.to) : cost(w, p.land, s.to, plan.start, modeOf(p)); // the same both ways: many set out from one place, and few go to the same tree
      if (all >= FAR) { pause(); continue; } // no way there
      const pace = paceOf(w, p, 'walk', !isDark(w.t) || sees(w, p, ticks > 1 ? plan.start : placeOf(w, p))) || 1;
      const need = Math.ceil((all - plan.gone) / pace);
      if (p.pulls) p.toil += Math.max(0, Math.min(need, left));
      if (need <= left) { left -= Math.max(0, need); const c = stand(w, p.land, s.to, modeOf(p)); p.u = uOf(c); p.v = vOf(c); step(); } else { plan.gone += pace * left; left = 0; }
    } else if (s.do === 'act') {
      const key = nameOf(p, plan, s.act); const pace = Math.floor((paceOf(w, p, 'work', sees(w, p, at)) * helped(w, p, s.act.kind, bag)) / 100) || 1;
      const had = w.done[key] ?? 0; const need = Math.ceil((s.act.need * 100 - had) / pace);
      if (need <= left) { left -= Math.max(0, need); const act = s.act; const q = partOf(bag, act.kind.split('/')[0]);
        if (q?.ready && !q.ready(w, p, act)) { w.done[key] = act.need * 100; pause(); continue; } // all done but for what it needs
        delete w.done[key]; step(); const made = q?.done ? q.done(w, p, act) : null; if (act.worth && made?.length) { const t = plan.trade ?? act.trade; if (t) p.today[t] = (p.today[t] ?? 0) + act.worth; } /* what came to nothing teaches nothing */ if (!act.own && tally(w, p.land, 'core', shared).get(`${act.kind}|${act.on}`)) for (const o of peopleIn(w, p.land)) { const t = o.plan?.steps[0]; if (t?.do === 'act' && o !== p && !t.act.own && t.act.kind === act.kind && t.act.on === act.on) { o.plan!.steps.shift(); o.plan!.gone = 0; o.plan!.start = cellOf(o.u, o.v); stir(w, o); } } // whoever helped is done too
        if (made) apply(w, q!.name, made, bag); } // asked before the others leave off, so that what they hold counts
      else { w.done[key] = had + pace * left; left = 0; }
    } else if (s.do === 'take' || s.do === 'put') {
      const x = w.things[s.at]; const need = 10 - plan.gone; if (left < need) { plan.gone += left; left = 0; continue; } left -= need;
      if (x && x.land === p.land && byHand(w, p, partBy(w, x, at), at)) { const g = (x.holds ??= {}); const c = p.pulls ? (w.things[p.pulls].holds ??= {}) : null; // the cart first, then the arms
        if (s.do === 'take') { const own = holdsYet(w, p, s.what); const cart = c && c !== g ? fitsIn(w.things[p.pulls!], s.what) : 0; const room = own + cart; const n = Math.min(s.n, room, g[s.what] ?? 0); if (n > 0) { shift(g, s.what, -n); put(w, x, s.what, -n); note(x, s.what, -n); const inCart = Math.min(n, cart); if (inCart) { shift(c!, s.what, inCart); note(w.things[p.pulls!], s.what, inCart); } if (n - inCart) { shift(p.load, s.what, n - inCart); note(p, s.what, n - inCart); } } }
        else { const mine = (p.load[s.what] ?? 0) + (c?.[s.what] ?? 0); const n = Math.min(s.n, mine, fitsIn(x, s.what)); if (n > 0) { const a = Math.min(n, p.load[s.what] ?? 0); shift(p.load, s.what, -a); note(p, s.what, -a); if (n - a) { shift(c!, s.what, a - n); note(w.things[p.pulls!], s.what, a - n); } shift(g, s.what, n); put(w, x, s.what, n); note(x, s.what, n); } } }
      step(); if (book.length) moved(w, null, bag);
    } else if (s.do === 'hitch') { const x = w.things[s.at]; if (!x || !x.pull || x.land !== p.land || x.puller || !isGrown(w, p) || !byHand(w, p, x.at, at)) { pause(); continue; } unhitch(w, p); if (p.squad && !leads(w, p) && w.squads[p.squad].order.do !== 'camp') outOf(w, p); p.pulls = s.at; x.puller = p.id; p.u = uOf(x.at); p.v = vOf(x.at); spill(w, p); step(); if (book.length) moved(w, null, bag); } // whoever takes a shaft is out of the ranks, unless they lead
    else if (s.do === 'unhitch') { unhitch(w, p); step(); }
    else if (s.do === 'sleep' && !isDark(w.t)) step();
    else { const all = s.do === 'wait' ? s.ticks * 100 : FAR; const need = Math.ceil((all - plan.gone) / 100); if (need <= left) { left -= need; step(); } else { plan.gone += left * 100; left = 0; } }
  }
  if (trade) p.today[trade] = (p.today[trade] ?? 0) + was - left;
}

/* ---- one tick, and many ---- */
export function enter(w: World, e: Entry, bag: Bag): void { const me = steered(w).find((p) => p.by === e.by) ?? null; entered(w, e, me, bag); if (me) stir(w, me); } // of an order's own only whoever gave it has another plan: the rest goes by `hands` and by effects, which say so themselves
function entered(w: World, e: Entry, me: Person | null, bag: Bag): void {
  const x = e as { k: string; d: any };
  switch (x.k) {
    case 'world/be': { const p = has(w.people, x.d) ? w.people[x.d as PersonId] : null; if (p) { whole(w, p.land, bag); lag(w, p, w.t, bag); } if (p && w.people[p.id] === p && !p.by && p.down === null && isGrown(w, p)) { take(w, p, e.by); for (const q of bag.parts) if (q.played) apply(w, q.name, q.played(w, p), bag); } return; }
    case 'world/walk': if (me && me.down === null && Number.isInteger(x.d) && x.d >= 0 && x.d <= 16) { if (x.d) { settle(w, me); me.plan = null; } me.mask = x.d; } return;
    case 'world/go': { const way: Cell[] = Array.isArray(x.d) ? x.d : [x.d]; /* one place after another, the last where they are to stop */ if (!me || me.down !== null || !way.length || way.length > 40 || !way.every((c) => Number.isInteger(c) && openAt(w, me.land, c, modeOf(me)))) return; const more = settle(w, me); me.mask = 0; me.plan = { from: 'hands', why: { key: 'hands/tap' }, steps: way.map((to) => ({ do: 'go', to })), gone: more || -offCentre(me), start: cellOf(me.u, me.v) }; } return;
    case 'world/act': { if (!me || me.down !== null || !x.d || typeof x.d !== 'object') return; const o = offersOf(w, me, bag.parts).find((q) => !q.whyNot && !q.give && q.act.kind === x.d.kind && q.act.on === x.d.on && q.act.data === x.d.data); if (o) { settle(w, me); me.mask = 0; me.plan = { from: 'hands', why: o.say, steps: [{ do: 'act', act: o.act }], gone: 0, start: cellOf(me.u, me.v) }; } return; }
    case 'world/stop': if (me) { settle(w, me); me.plan = null; me.mask = 0; } return;
    case 'world/look': if (x.d === null) delete w.looks[e.by]; else if (has(w.lands, x.d)) w.looks[e.by] = x.d; return;
    case 'world/survey': { // the land, and then every part lays out what belongs there
      if (e.by !== 'u0' || !goodSurvey(x.d) || has(w.lands, x.d.land)) return; const id = x.d.land;
      w.lands[id] = { id, survey: structuredClone(x.d), felled: [], due: -1, turn: 0, stamp: 0, none: [] }; for (const q of bag.parts) if (q.land) apply(w, q.name, q.land(w, id), bag); return;
    }
    case 'world/away': if (e.by === 'u0' && Number.isInteger(x.d) && x.d > 0) { awayBegin(w, bag); awayOn(w, Math.min(x.d, MOST_AWAY), bag); awayEnd(w); } return;
  }
  const p = partOf(bag, x.k.split('/')[0]);
  if (p?.entry) { for (const l of landsOf(w)) unsought(w, l); let list: Effect[] = []; try { list = p.entry(w, e as never); } catch { /* nonsense does nothing */ } bag.by = e.by; apply(w, p.name, list, bag); delete bag.by; }
}
const has = (o: object, k: unknown): boolean => typeof k === 'string' && Object.hasOwn(o, k);
const isWhole = (n: unknown, top: number): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < top;
/** A survey comes out of a file. Every letter and number of it is looked at once, before it is used. */
export function goodSurvey(d: any): d is Survey {
  const N = WIDE * HIGH; const text = (s: unknown, letters: RegExp) => typeof s === 'string' && s.length <= N * 2 && !/\d{5}/.test(s) && letters.test(s) && unrun(s).length === N;
  return !!d && typeof d === 'object' && /^l-?\d{1,3}_-?\d{1,3}$/.test(d.land) && text(d.ground, /^(\d*[.w~:=;^,#])+$/) && text(d.side, /^(\d*[hf-])+$/)
    && !!d.places && Object.entries(d.places).every(([k, c]) => (PLACES as readonly string[]).includes(k) && isWhole(c, N)) && isWhole(d.places.home, N) && isWhole(d.places.camp, N) && !!d.gap && ['shallows', 'wood', 'stones', 'wet'].includes(d.gap.kind) && Array.isArray(d.gap.cells) && d.gap.cells.length <= 400 && d.gap.cells.every((c: unknown) => isWhole(c, N))
    && (d.house === undefined || isWhole(d.house, N)) && Array.isArray(d.flow) && d.flow.length <= 400 && d.flow.every((c: unknown) => isWhole(c, N))
    && Array.isArray(d.trees) && d.trees.length <= 6000 && d.trees.every((t: unknown) => Array.isArray(t) && isWhole(t[0], 1e6) && isWhole(t[1], N) && isWhole(t[2], 2));
}
/** A long absence in pieces, so that the page can show it passing. In one piece it is exactly what the entry does. */
export function awayBegin(w: World, bag: Bag): void {
  listsOf(w).torches.clear();
  if (w.t - w.begun >= HOUR) hour(w, bag); const all = landsOf(w); for (const l of all) { whole(w, l, bag); for (const p of peopleIn(w, l)) lag(w, p, w.t, bag); }
  w.away = w.t; w.looks = {}; for (const p of steered(w)) { settle(w, p); letGo(w, p); } hands(w); // everybody lets go
}
export function awayOn(w: World, hours: number, bag: Bag): void { living(w, () => { for (let i = 0; i < hours; i++) { listsOf(w).torches.clear(); w.t = w.begun + HOUR; hour(w, bag); for (const l of landsOf(w)) whole(w, l, bag); } }); }
export function awayEnd(w: World): void { for (const p of peopleOf(w)) if (still(w, p)) { const d = w.t - firstDawn(w.away!); p.woke += d; if (p.wetTo > w.away!) p.wetTo += d; p.ate += dayOf(w.t) - dayOf(w.away!) - 1; } w.away = null; } // for a trip that stood still nothing has passed
export const MOST_AWAY = 480 * 24; // hours: a broken clock cannot ask for more
export const offersOf = (w: World, p: Person, parts: readonly Part[]) => { const c = placeOf(w, p); const q0 = p.plan?.steps[0]?.do === 'go' ? { ...p, u: uOf(c), v: vOf(c) } : p; return parts.flatMap((q) => q.offers?.(w, q0) ?? []).sort((a, b) => (a.rank ?? 5) - (b.rank ?? 5)); }; // the page shows two, the rest behind 'more'
export const landsOf = (w: World): LandId[] => Object.keys(w.lands).sort() as LandId[];
/** The story's next step: the first part in STORY order that has one, and before that whatever has been begun. */
export const goalOf = (w: World, parts: readonly Part[]): Goal | null => { let first: Goal | null = null; for (const n of STORY) { const g = parts.find((q) => q.name === n)?.goal?.(w); if (g?.now) return g; first ??= g ?? null; } return first; };
/** Bring one person up to a tick. */
function lag(w: World, p: Person, to: Tick, bag: Bag): void {
  const now = w.t; const from = p.lived; if (from >= to) return;
  p.lived = to; if (ranked(w, p) || still(w, p)) return; w.t = from; advance(w, p, to - from, bag); w.t = now; // by the light of the hour they lived it in
}
/** In which order the people of a land live an hour that nobody looks at. By the hour whoever comes first does what there is to do, and whoever comes last finds it done: so a part can name some who come before the others (`first`). That may go by who is there, what they are to be and what the parts keep, and by nothing else: it is asked again only when one of these may be another. */
const firsts = new WeakMap<readonly Part[], readonly Part[]>(); const turns = new WeakMap<readonly Person[], { aims: number; slices: number; parts: readonly Part[]; first: readonly Person[]; all: readonly Person[] }>();
function inTurn(w: World, l: LandId, bag: Bag): readonly Person[] {
  const all = peopleIn(w, l); const had = turns.get(all); if (had && had.slices === moves.slices && had.aims === moves.aims && had.parts === bag.parts) return had.all; const { slices, aims } = moves; const { parts } = bag; let some = firsts.get(bag.parts); if (!some) firsts.set(bag.parts, some = bag.parts.filter((x) => x.first)); let first: readonly Person[] = NONE; for (const x of some) if (!first.length) first = x.first!(w, l); let out = all; if (had?.first === first) out = had.all; else if (first.length) { const s = new Set(first); out = [...first, ...all.filter((p) => !s.has(p))]; }
  turns.set(all, { aims, slices, parts, first, all: out }); return out;
}
/** An hour is over in one land: whoever has not lived it does, the squads march it, then `dawn` if it is 6, then every part has its say. */
function close(w: World, l: LandId, at: Tick, isNear: boolean, bag: Bag): void { const d = w.lands[l]; d.due = at; while (d.due >= 0) ends(w, l, isNear, bag); }
/** One piece of that, and `Land.ends` says which comes next: a far land takes them over several ticks, since all of them at once would be the longest tick there is. */
function ends(w: World, l: LandId, isNear: boolean, bag: Bag): void {
  const d = w.lands[l]; const at = d.due; const k = d.ends ?? 0; const now = w.t; w.t = at; d.due = -1; const q = bag.parts.filter((x) => x.hour);
  if (!k) {
    for (const p of isNear ? peopleIn(w, l) : inTurn(w, l, bag)) if (w.people[p.id]) lag(w, p, at, bag);
    if (!isNear) { marches(w, l, HOUR); meetings(w, l, HOUR, bag); }
    if (hourOf(at) === 6) {
      for (const x of bag.parts) if (x.dawn) apply(w, x.name, x.dawn(w, l), bag);
      for (const p of peopleIn(w, l)) { if (still(w, p)) continue; p.today = {}; if (p.plan?.steps[0]?.do === 'sleep') { p.plan.steps.shift(); p.plan.gone = 0; p.plan.start = cellOf(p.u, p.v); stir(w, p); } } // everybody wakes
    }
  } else if (q[k - 1]) apply(w, q[k - 1].name, q[k - 1].hour!(w, l, isNear), bag);
  if (k < q.length) { d.due = at; d.ends = k + 1; } else { for (const x of bag.parts) if (x.over) apply(w, x.name, x.over(w, l), bag); d.turn = 0; d.ends = 0; unsought(w, l); } w.t = now;
}
/** A far land that is still living its last hour finishes it now. */
function whole(w: World, l: LandId, bag: Bag): void { if (w.lands[l].due >= 0) close(w, l, w.lands[l].due, false, bag); }
/** The hour that begins now. A near land closes the one that is over at once. A far one owes it, and pays a few people a tick. */
function hour(w: World, bag: Bag): void {
  const here = near(w); for (const l of landsOf(w)) whole(w, l, bag); w.begun = w.t - (w.t % HOUR); tempo++;
  if (hourOf(w.t) === 6) w.news = w.news.filter((n) => n.t > w.t - 8 * DAY).slice(-200);
  for (const l of landsOf(w)) if (here.includes(l)) close(w, l, w.begun, true, bag); else { w.lands[l].due = w.begun; w.lands[l].turn = 0; }
}
/** The far lands' share of a tick, by what it costs: an hour of somebody who goes on with what they are at is one, an answer of `work` so many times as much, and a piece of an hour's end goes by the people of the land. What is left of the hour, reckoned by what it has cost so far, is spread evenly over the ticks to `PAID`: so no second is much fuller than another, and none after it has anything of it. What a tick took too much is owed, and the next ones do less. */
const IDLE = 2; const BUSY = 5; const PAID = 260; const LIKELY = 2; const SURE = 400; // the tick of the hour by which it is paid; what a person costs before anything is known, and after how many people that is no longer believed
function share(w: World, bag: Bag, here: readonly LandId[]): void {
  const alone = !here.length; const now = w.t; let left = 0; let end = 0; let done = 0; let pieces = 1; for (const q of bag.parts) if (q.hour) pieces++; const { far } = w;
  for (const l of landsOf(w)) if (!here.includes(l)) { const d = w.lands[l]; const all = peopleIn(w, l).length; if (d.due < 0) done += all; else { done += d.turn; left += all - d.turn; end += (pieces - (d.ends ?? 0)) * Math.ceil(all / 20); } } if (!left && !end) return;
  const spent = far && far.at === w.begun ? far.spent : 0; const owed = far && far.at === w.begun ? far.owed : 0; let paid = spent; // with nobody near there is the whole hour for it
  const cost = Math.ceil((left * (spent + LIKELY * SURE)) / (done + SURE)) + end; let n = Math.ceil(cost / Math.max(4, (alone ? HOUR - 60 : PAID) - (now - w.begun))) + (alone ? 0 : 4) - owed; let least = 4; // a handful are done at once
  for (const l of landsOf(w)) {
    const d = w.lands[l]; if (here.includes(l)) continue;
    while (d.due >= 0 && (n > 0 || least > 0)) {
      least--; const all = inTurn(w, l, bag); const p = all[d.turn]; if (!p || d.ends) { n -= Math.ceil(all.length / 20); ends(w, l, false, bag); continue; }
      d.turn++; const had = asked; const at = d.due; w.t = at; lag(w, p, at, bag); w.t = now; const k = 1 + asked - had; n -= k; paid += k;
    }
    if (n <= 0 && least <= 0) break;
  }
  w.far = { at: w.begun, spent: paid, owed: Math.max(0, -n) };
}
export function tick(w: World, entries: readonly Entry[], bag: Bag): void {
  const t = w.t; listsOf(w).torches.clear(); if (t - w.begun >= HOUR) hour(w, bag);
  for (const e of entries) { enter(w, e, bag); if (w.t !== t) return; } // an absence is a tick of its own, and the last on it
  const here = near(w);
  for (const l of here) {
    whole(w, l, bag); const had = losses; const dark = isDark(t); const all = peopleIn(w, l); const { beats } = listsOf(w); let at = beats.get(l); if (!at) beats.set(l, at = new Array(all.length));
    const rest: Person[] = []; for (let i = 0; i < all.length; i++) { const p = all[i]; let k = at[i]; if (!k || k.plan !== p.plan) stir(w, p);
      if (p.lived < t || p.mask || (p.squad && ranked(w, p))) { rest.push(p); continue; } if (!k || !goesBy(w, p, k, dark)) { k = at[i] = beatOf(w, p, bag, dark); if (!k || !goesBy(w, p, k, dark)) { rest.push(p); continue; } } p.lived = t + 1; }
    for (const p of rest) { if (losses !== had && w.people[p.id] !== p) continue; // first those who only go on with what they are at, then everybody to whom something happens
      if (p.lived < t) { lag(w, p, t, bag); if (w.people[p.id] !== p) continue; }
      p.lived = t + 1; if (p.squad && ranked(w, p)) continue; if (p.mask && p.down === null) walk(w, p); else advance(w, p, 1, bag);
    }
    marches(w, l, 1); if (t % 20 === 0) { const { none } = w.lands[l]; if (none?.length && (t % 100 === 0 || none[0] !== w.next)) unsought(w, l); }
    if (t % 20 === 0) meetings(w, l, 20, bag);
    for (const q of bag.parts) if (q.tick) apply(w, q.name, q.tick(w, l), bag);
  }
  share(w, bag, here); w.t++;
}
/** Live from where `w` stands through a run of the log, up to tick `to`. Changes `w`; clone it first to keep it. */
export function live(w: World, log: readonly Entry[], to: Tick, parts: readonly Part[], bag: Bag = { parts, refused: [], flow: {} }): Bag {
  let i = 0; while (i < log.length && log[i].t < w.t) i++;
  while (w.t < to) { // an entry at tick `to` belongs to the next run
    const now: Entry[] = []; while (i < log.length && log[i].t === w.t) now.push(log[i++]);
    living(w, () => tick(w, now, bag));
  }
  return bag;
}
export const newWorld = (seed: number, parts: readonly Part[] = []): World => ({ seed, t: 0, away: null, begun: -HOUR, next: 1, rules: Object.fromEntries(parts.map((p) => [p.name, p.version])), lands: {}, towns: {}, people: {}, dead: [], things: {}, squads: {}, trips: {}, done: {}, looks: {}, sightings: [], news: [], slices: {} });
export const checksum = (w: World): number => hash(JSON.stringify(w));
export type { Act, Plan, Step };
const sideText = new WeakMap<Survey, string[]>();
/** Which bank a cell is on. Water, and dry ground cut off by it, count with the bank they are nearest to. */
export function sideOf(w: World, land: LandId, c: Cell): 'h' | 'f' {
  const s = w.lands[land].survey; let x = sideText.get(s);
  if (!x) { x = [...unrun(s.side)]; const q: Cell[] = []; for (let i = 0; i < x.length; i++) if (x[i] !== '-') q.push(i);
    for (let i = 0; i < q.length; i++) { const u = q[i] % WIDE; const v = (q[i] - u) / WIDE; for (const [du, dv] of NB) { const n = (v + dv) * WIDE + u + du; if (u + du >= 0 && v + dv >= 0 && u + du < WIDE && v + dv < HIGH && x[n] === '-') { x[n] = x[q[i]]; q.push(n); } } }
    sideText.set(s, x); }
  return x[c] === 'f' ? 'f' : 'h';
}
```

## `src/game/save.ts`

```ts
import { type Act, type Entry, type Kind, type PartName, type Part, type Plan, type LandId, type Person, type PersonId, type Step, type Tick, type World } from './types.ts';
import { MOST_AWAY, apply, hash, hourOf, live, person } from './core.ts';

/** The small part of a save, written every few seconds. The world itself lies beside it, in three texts that take turns. */
export interface Save {
  format: 1; id: string; dev: string; // names the page makes up once: for the world (1 to 12 small letters and digits), and for this device
  seed: number; rules: Partial<Record<PartName, number>>;
  copies: { slot: 0 | 1 | 2; t: Tick; sum: number }[]; // the last three, newest last
  t: Tick; // how far the world has been lived; the log alone does not say
  tail: string; last: Tick; // the log since the newest copy, and the tick of its last entry
  old: { n: number; from: Tick; log: string }; // the piece of the older log that is being filled. Never needed to open
  closedAt: number | null; // real milliseconds. The page sets it to now with every small text it writes
}
/** Texts to hand to `PhoneBridge.save`, one after the other and in this order. The save itself is always the last. */
export type Texts = [name: string, text: string][];
export interface Written { save: Save; texts: Texts }
export type Opened = { ok: true; world: World; save: Save; texts: Texts; lost: number } | { ok: false; why: 'newer' | 'damaged' }; // lost: ticks an older copy had to give up. texts: write these before going on

const plain = person('p0', '', 0, 0, 'hardy', 't0', 'l0_0', 0, 0) as unknown as Record<string, unknown>;
/** What a person is made of, in the order it is written down: a save names none of these. Whatever is new goes at the end, and nothing ever changes its place. */
const KEYS = ['id', 'name', 'born', 'look', 'trait', 'traitPoints', 'practice', 'today', 'aim', 'town', 'land', 'u', 'v', 'health', 'hunger', 'ate', 'toil', 'fed', 'rep', 'deeds', 'hand', 'wear', 'back', 'load', 'pulls', 'wetTo', 'woke', 'worn', 'down', 'squad', 'stays', 'trip', 'by', 'mask', 'plan', 'lived', 'belt', 'kit'] as const satisfies readonly (keyof Person)[];
const all: Exclude<keyof Person, (typeof KEYS)[number]> extends never ? true : never = true; void all; // it does not compile while one of them is missing
/** A plan in short: what it is made of in its order, a walk as `[to]`, taking and putting as a list, an act as the act alone, and a number for how often the step before it comes again. One that is made in another order is written as it is, so that it opens as it was. */
type Short = [from: Plan['from'], why: Plan['why'] | string, steps: unknown[], gone: number, start: number, slot?: string | 0, trade?: Plan['trade']];
function shortly(p: Plan): Short | Plan {
  let k = 0; for (const x in p) if (x !== PLAN[k++]) { if (k !== 6 || x !== 'trade') return p; k++; } if (k < 5) return p;
  const steps: unknown[] = []; let was: Step | null = null; let times = 0; const over = () => { if (times) steps.push(times); times = 0; };
  for (const s of p.steps) {
    if (was?.do === 'act' && s.do === 'act' && (was.act === s.act || (was.act.on === s.act.on && was.act.kind === s.act.kind && JSON.stringify(was) === JSON.stringify(s)))) { times++; continue; } over(); was = s; const { do: what } = s;
    steps.push(what === 'act' && inOrder(s, ACT) ? s.act : what === 'go' && inOrder(s, GO) ? [s.to] : (what === 'take' || what === 'put') && inOrder(s, LOAD) ? [what, s.at, s.what, s.n] : s);
  } over(); let one = 0; for (const x in p.why) one += x === 'key' ? 1 : 9;
  const l: Short = [p.from, one === 1 ? p.why.key : p.why, steps, p.gone, p.start]; if (p.trade !== undefined) l.push(p.slot ?? 0, p.trade); else if (p.slot !== undefined) l.push(p.slot); return l;
}
const ACT = ['do', 'act']; const GO = ['do', 'to']; const LOAD = ['do', 'at', 'what', 'n']; const inOrder = (s: object, l: readonly string[]): boolean => { let i = 0; for (const k in s) if (k !== l[i++]) return false; return i === l.length; };
const PLAN = ['from', 'why', 'steps', 'gone', 'start', 'slot', 'trade'];
function atLength(l: Short | Plan): Plan {
  if (!Array.isArray(l)) return l; const [from, why, short, gone, start, slot, trade] = l; const steps: Step[] = [];
  for (const x of short) if (typeof x === 'number') { const s = steps[steps.length - 1]; if (s?.do === 'act') for (let i = 0; i < x; i++) steps.push({ do: 'act', act: { ...s.act } }); } else if (!Array.isArray(x)) steps.push((x as Step).do ? (x as Step) : { do: 'act', act: x as Act }); else steps.push(x.length === 1 ? { do: 'go', to: x[0] } : { do: x[0], at: x[1], what: x[2], n: x[3] });
  return { from, why: typeof why === 'string' ? { key: why as Kind } : why, steps, gone, start, ...(slot ? { slot } : {}), ...(trade ? { trade } : {}) };
}
/** The whole world as text. Of a person only what is not plain: thousands of people, and most of them well, fed and with empty hands. First a number that says which of `KEYS` follow, a bit for each. `named`: as it was written before, with every name, for whoever compares an old copy with itself. */
export function worldText(w: World, named = false): string {
  const people = (Object.keys(w.people) as PersonId[]).map((i) => { const p = w.people[i] as unknown as Record<string, unknown>; const o: Record<string, unknown> = {}; const l: unknown[] = [0]; let bits = 0;
    for (let i = 0, bit = 1; i < KEYS.length; i++, bit *= 2) { const k = KEYS[i]; const v = p[k]; const e = plain[k]; if (v === e) continue; if (typeof v === 'object' && v && typeof e === 'object' && e && !Object.keys(v).length) continue; if (named) o[k] = v; else { bits += bit; l.push(k === 'plan' && v ? shortly(v as Plan) : v); } } if (named) return o; l[0] = bits; return l; });
  return JSON.stringify({ ...w, people });
}
export function worldFrom(text: string): World {
  const w = JSON.parse(text) as Omit<World, 'people'> & { people: (Partial<Person> | unknown[])[] }; const people: World['people'] = {};
  for (const l of w.people) { const p: Record<string, unknown> = { ...plain, practice: {}, today: {}, deeds: [], load: {} }; if (Array.isArray(l)) { let bits = l[0] as number; for (let i = 0, k = 1; bits; i++, bits = Math.floor(bits / 2)) if (bits % 2) p[KEYS[i]] = KEYS[i] === 'plan' && l[k] ? atLength(l[k++] as Short) : l[k++]; } else Object.assign(p, l); people[p.id as PersonId] = p as unknown as Person; } return { ...w, people };
}

const A = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
/** Ticks since the last entry, five bits a letter, then one letter for a heading, or '!' and JSON to the end of the line. */
export function encode(log: readonly Entry[], from: Tick): string {
  let t = from; let out = '';
  for (const e of log) {
    let n = e.t - t; t = e.t; let s = A[n & 31]; while ((n >>= 5) > 0) s = A[(n & 31) + 32] + s;
    const { t: _, ...rest } = e; void _;
    out += s + (e.k === 'world/walk' && e.by === 'u1' ? '.' + A[e.d as number] : '!' + JSON.stringify(rest) + '\n');
  }
  return out;
}
/** What can be read, or null. Never throws, and never gives an entry at `to` or past it: a short text cannot ask for a long life. */
export function decode(s: string, from: Tick, to: Tick): Entry[] | null {
  const out: Entry[] = []; let t = from; let i = 0;
  while (i < s.length) {
    let n = 0; let v = A.indexOf(s[i++]); let len = 1;
    while (v >= 32) { n = n * 32 + v - 32; v = i < s.length ? A.indexOf(s[i++]) : -1; if (++len > 7) return null; }
    if (v < 0) return null; t += n * 32 + v; if (t >= to) return null;
    const c = s[i++];
    if (c === '.') { const d = A.indexOf(s[i++] ?? '?'); if (d < 0 || d > 16) return null; out.push({ t, by: 'u1', k: 'world/walk', d }); }
    else if (c === '!') { const end = s.indexOf('\n', i); if (end < 0) return null; try { const e = JSON.parse(s.slice(i, end)); if (typeof e?.k !== 'string' || !/^u\d+$/.test(e.by)) return null; out.push({ ...e, t }); } catch { return null; } i = end + 1; }
    else return null;
  }
  return out;
}
const head = (s: Save): [string, string] => [s.id, JSON.stringify(s)];
/** A copy into the slot that holds the oldest. Were the machine to stop halfway, the other two are whole. */
function copy(s: Save, w: World): Written {
  const used = s.copies.map((c) => c.slot); const slot = ([0, 1, 2] as const).find((k) => !used.includes(k)) ?? s.copies[0].slot; const text = worldText(w);
  const save: Save = { ...s, t: w.t, rules: w.rules, copies: [...s.copies.filter((c) => c.slot !== slot), { slot, t: w.t, sum: hash(text) }], tail: '', last: w.t };
  return { save, texts: [[`${s.id}-${slot}`, text], head(save)] };
}
export const newSave = (id: string, dev: string, w: World): Written => copy({ format: 1, id, dev, seed: w.seed, rules: w.rules, copies: [], t: w.t, tail: '', last: w.t, old: { n: 0, from: w.t, log: '' }, closedAt: null }, w);
/** Add what has been lived since the last call. The page calls it every 5 seconds, after every act, and when hidden. */
export function put(s: Save, w: World, fresh: readonly Entry[]): Written { // `fresh`: entries already lived, so every one is before w.t
  const save = { ...s, t: w.t, tail: s.tail + encode(fresh, s.last), last: fresh.length ? fresh[fresh.length - 1].t : s.last }; return { save, texts: [head(save)] };
}
/** Take a full copy: about once a minute of play, when hidden, before an absence and after it, after a new land. */
export function pack(s: Save, w: World): Written {
  const from = s.copies[s.copies.length - 1].t; const log = s.old.log + (s.tail ? `${from}:${s.tail}\n\n` : ''); const full = log.length > 16_000;
  const r = copy({ ...s, old: full ? { n: s.old.n + 1, from: w.t, log: '' } : { ...s.old, log } }, w); if (full) r.texts.unshift([`${s.id}-log-${s.old.n}`, JSON.stringify({ from: s.old.from, to: w.t, log })]); return r;
}
/** The most a tail may ask for. A copy is taken every minute or two, so an honest tail is far under it. */
export const MOST_TAIL = 10 * 1200;
/** Is it a world from the first letter to the last, and of this save? */
function whole(text: string | null, s: Save): World | null { try { const w = text ? worldFrom(text) : null; return w && w.seed === s.seed && Number.isInteger(w.t) && (worldText(w) === text || worldText(w, true) === text) ? w : null; } catch { return null; } }
/** `text` is the save, `slots` the texts of its three copies, null where there is none. Never throws.
 * `loose`: the last resort, when no copy is the one the save speaks of, as after two windows on one world have taken turns in the slots. The newest copy that is whole goes on; the log beside it belongs to another, and a new piece is begun. */
export function open(text: string, slots: readonly (string | null)[], parts: readonly Part[], loose = false): Opened {
  try {
    let s = JSON.parse(text) as Save; if (s.format !== 1 || parts.some((p) => (s.rules[p.name] ?? 0) > p.version)) return { ok: false, why: 'newer' };
    if (loose) {
      const l = ([0, 1, 2] as const).flatMap((slot) => { const w = whole(slots[slot], s); return w ? [{ slot, t: w.t, sum: hash(slots[slot]!), rules: w.rules }] : []; }).sort((a, b) => a.t - b.t); const best = l[l.length - 1]; if (!best) return { ok: false, why: 'damaged' }; if (parts.some((p) => (best.rules[p.name] ?? 0) > p.version)) return { ok: false, why: 'newer' };
      s = { ...s, copies: l.map(({ slot, t, sum }) => ({ slot, t, sum })), t: best.t, last: best.t, tail: '', old: { n: s.old.n + 1, from: best.t, log: '' } };
    }
    for (let i = s.copies.length - 1; i >= 0; i--) {
      const c = s.copies[i]; const had = slots[c.slot]; if (!had || hash(had) !== c.sum) continue;
      const w = worldFrom(had); let raised = false; const bag = { parts, refused: [], flow: {} };
      // the old rules are gone, so slices are brought up to date first and the tail is lived by the new ones
      for (const p of parts) {
        const was = w.rules[p.name] ?? 0; if (was === p.version) continue; raised = true;
        if (p.upgrade) w.slices[p.name] = p.upgrade(w.slices[p.name], was, w); w.rules[p.name] = p.version;
        if (!was && p.land) for (const l of Object.keys(w.lands).sort() as LandId[]) apply(w, p.name, p.land(w, l), bag); // a part this world has not met lays out its places
      }
      const newest = i === s.copies.length - 1; const log = newest && s.t > c.t && s.t - c.t <= MOST_TAIL ? decode(s.tail, c.t, s.t) : null;
      if (log && !log.some((e) => e.k === 'world/away' || e.k === 'world/survey')) live(w, log, s.t, parts); // after either the page packs at once
      const lost = Math.max(0, s.t - w.t); if (!raised && !lost && newest && !loose) return { ok: true, world: w, lost, save: { ...s, last: log?.at(-1)?.t ?? c.t }, texts: [] };
      const next = pack({ ...s, copies: s.copies.slice(0, i + 1), t: w.t, tail: log && !lost ? s.tail : '' }, w); return { ok: true, world: w, lost, ...next };
    }
  } catch { /* whatever is wrong with it, it does not open */ }
  return { ok: false, why: 'damaged' };
}
/** How many hours of the world pass while the game is closed. Under 20 minutes, none. Then three days for each real day
 * for a week, then half a day for each, and always on to the next 7 in the morning. */
export function awayHours(t: Tick, closedAt: number | null, now: number): number {
  if (closedAt === null) return 0;
  const min = Math.floor((now - closedAt) / 60_000); if (!(min >= 20)) return 0;
  const WEEK = 7 * 24 * 60; const h = Math.floor(Math.min(min, WEEK) / 20) + Math.floor(Math.max(0, min - WEEK) / 120);
  const to = (31 - ((hourOf(t) + h) % 24)) % 24; return Math.min(MOST_AWAY, h + to);
}
```

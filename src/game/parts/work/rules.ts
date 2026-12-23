/* A town is told what to keep, and its people see to it. Nobody is sent by name: everybody goes down the same list by themselves.
 *
 * ---- while the game is closed ----
 * A choice of this part's own, and it may change: all of it goes on by the hour, whether anybody is there or not. */
const CLOSED = { goes: true };

import {
  DAY, FEEDS, GOODS, HIGH, HOUR, MEAL, PART_NAMES, WIDE,
  type Act, type Cell, type Effect, type Good, type Goods, type Job, type Keep, type Kind, type LandId, type Offer, type Part, type PartEntry, type Person, type PlaceName, type Plan, type Say, type Step, type Survey, type Task, type Thing, type ThingId, type Town, type TownId, type World,
} from '../../types.ts';
import { EDIBLE, apart2, bears, cost, costTo, dayOf, feeds, fills, gridOf, headsOf, hourOf, isDark, isGrown, isNear, loads, moves, openAt, peopleIn, peopleOf, placeOf, reach, sideOf, soughtIn, stand, steered, thingsOf } from '../../core.ts';
import { armed, lack } from '../../having.ts';
import { offers as others } from '../../offers.ts';
import { PARTS } from '../all.ts';
import { besides, claimsOf, coming, count, fellers, pickers, taking, type Claims } from './claims.ts';
import { HANDS, LOADS, STRETCH, heapsBy, inHand, lay, matter, most, onward, piled, placesOf, sliceOf, stretchAt, stretches, lengthTo, overRiver, wayOf, type Slice, type Way } from './way.ts';
import { text } from './words.ts';

export { sliceOf, wayOf } from './way.ts';
export const MEALS: Good = 'food'; // the line of a keep that counts whatever can be eaten, in meals
const LINES = 6; const TOP = 2000; // lines in a town's keeps; the most one can say
const FIRE = 8; const TIMBER = 24; // wood for the fires of a night and a morning; wood laid in when nothing else is short
const NEAR = 196; const BESIDE = 72; const FEET = 11; // squared cells: by the store, 14; as good as on the way, 8.5; at their feet, 3.4
const EXTRA = [500, 800, 1100]; // ticks the hardy go on past dusk
const YARD = 64; // squared cells: a yard is within 8 of its store
const ABOUT = 100; // squared cells: about the store, 10
const BESTS = 8; // so many of each kind of source are looked at, the nearest to the store first

const num = (id: string): number => Number(id.slice(1));
export const homeOf = (p: Person): TownId => p.stays ?? p.town;
const say = (key: Say['key'], w?: Say['with']): Say => (w ? { key, with: w } : { key });
const worth = (g: Good): number => FEEDS[g] ?? MEAL; // what a load counts for: of food its portions
const ALL: Readonly<Record<Good, readonly Good[]>> = Object.fromEntries(GOODS.map((g) => [g, g === MEALS ? [...EDIBLE].reverse() : [g]])) as unknown as Record<Good, readonly Good[]>; // what fills a line, what feeds most first

/* ---- what is kept ---- */
const wants = (n: number): Partial<Record<Good, number>> => ({ [MEALS]: 3 * n, water: n, wood: Math.ceil((2 * n) / 3), hide: Math.ceil(n / 8), oil: Math.ceil(n / 8) });
export const eatsOf = (w: Readonly<World>, town: TownId): number => headsOf(w as World, town);
/** The lines again by how many live there: those somebody has set stay as they are. */
function pegged(w: World, t: Town, by: Slice['by'][TownId] = {}): Keep[] {
  const n = wants(eatsOf(w, t.id)); const out = t.keeps.filter((k) => by[k.what]).map((k) => ({ ...k }));
  for (const g of Object.keys(n) as Good[]) if (!by[g] && out.length < LINES) out.push({ what: g, n: n[g]! }); return out.sort((a, b) => GOODS.indexOf(a.what) - GOODS.indexOf(b.what));
}
/** Its numbers, or what they will be when its first hour is over. */
export const linesOf = (w: Readonly<World>, t: Town): readonly Keep[] => { if (t.keeps.length || sliceOf(w).by[t.id]) return t.keeps; const n = eatsOf(w, t.id); let l = first.get(n); if (!l) first.set(n, l = pegged(w as World, t)); return l; };
const first = new Map<number, readonly Keep[]>(); // by how many live there
const same = (a: readonly Keep[], b: readonly Keep[]): boolean => a.length === b.length && a.every((k, i) => k.what === b[i].what && k.n === b[i].n);
const barrelsOf = (w: World, t: Town): Thing[] => thingsOf(w, t.land, 'homes/barrel').filter((x) => x.town === t.id);
/** What a town has of a line: loads, or meals; water is in its barrels. */
export function heldOf(w: Readonly<World>, town: TownId, what: Good): number {
  const t = w.towns[town]; const h = (t && w.things[t.store]?.holds) || {}; if (what === 'water') { let n = 0; if (t) for (const x of barrelsOf(w as World, t)) n += x.holds?.water ?? 0; return n; }
  return what === MEALS ? Math.floor(feeds(h) / MEAL) : h[what] ?? 0;
}
const keepOf = (w: World, t: Town, g: Good): number => linesOf(w, t).find((k) => k.what === g)?.n ?? 0;
const against = (w: World, town: TownId, sign: 1 | -1): Goods => { const out: Goods = {}; const t = w.towns[town]; if (t) for (const g of GOODS) { if (FEEDS[g] && g !== MEALS) continue; const has = heldOf(w, town, g); const keep = keepOf(w, t, g); const n = sign < 0 ? keep - has : g === MEALS ? Math.min(has - keep, has - 2 * eatsOf(w, town)) : has - keep; if (n > 0) out[g] = n; } return out; };

/** Can anybody bring it by themselves: by hand, or from another town that has some? */
export function brought(w: Readonly<World>, t: Town, g: Good): boolean {
  if (g === MEALS || g === 'water' || g === 'wood' || g === 'withies') return true; const W = w as World; if (g === 'hide' && (thingsOf(W, t.land, 'jobs/run').length || thingsOf(W, t.land, 'deer/deer').length)) return true; if (g === 'oil' && thingsOf(W, t.land, 'jobs/reach').length) return true;
  return Object.values(w.towns).some((x) => x.id !== t.id && x.land === t.land && heldOf(w, x.id, g) > 0) || thingsOf(W, t.land, 'hands/heap').some((x) => x.town === t.id && !!x.holds?.[g]);
}

/* ---- the ground about a store ---- */
interface Ground { stamp: number; near: boolean; felled: number; next: number; trees: Survey['trees'] | null; cells: Cell[] | null; banks: Cell[] | null }
const grounds = new WeakMap<Survey, Map<Cell, Ground>>();
const wet = (g: string, c: Cell): boolean => { const u = c % WIDE; for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) if (du * du + dv * dv <= 4 && u + du >= 0 && u + du < WIDE && '~:='.includes(g[c + dv * WIDE + du] ?? ' ')) return true; return false; };
/** What the land has about a cell, as the crow flies and whatever is built: looked up once. */
interface About { trees: Survey['trees']; cells: Cell[]; banks: Cell[]; grass: Cell[] }
const abouts = new WeakMap<Survey, Map<Cell, About>>();
const apart = (l: readonly Cell[], gap: number, n: number): Cell[] => { // whatever is too close to one that was taken is marked, so that nobody asks each of them
  const out: Cell[] = []; const shut = new Uint8Array(WIDE * HIGH); let r = 0; while (r * r < gap) r++; for (const c of l) if (!shut[c]) { out.push(c); if (out.length === n) break; const u = c % WIDE; const v = Math.floor(c / WIDE); for (let dv = -r; dv <= r; dv++) for (let du = -r; du <= r; du++) if (du * du + dv * dv < gap && u + du >= 0 && u + du < WIDE && v + dv >= 0 && v + dv < HIGH) shut[c + dv * WIDE + du] = 1; } return out;
};
/** The same of a whole bank, in no order: a town after another begins from it. */
interface Bank { trees: Survey['trees']; wood: Cell[]; banks: Cell[]; grass: Cell[] }
const sides = new WeakMap<Survey, Map<string, Bank>>();
function bankOf(w: World, land: LandId, side: 'h' | 'f'): Bank {
  const s = w.lands[land].survey; let m = sides.get(s); if (!m) sides.set(s, m = new Map()); let k = m.get(side); if (k) return k; const na = s.places.narrows; const g = gridOf(w, land).ground; k = { wood: [], banks: [], grass: [], trees: s.trees.filter(([, c, tall]) => sideOf(w, land, c) === side && !(tall && na !== undefined && apart2(c, na) <= 11)) }; m.set(side, k);
  for (let c = 0; c < g.length; c++) { if ((g[c] !== '.' && g[c] !== 'w') || sideOf(w, land, c) !== side) continue; (g[c] === 'w' ? k.wood : k.grass).push(c); if (wet(g, c)) k.banks.push(c); } return k;
}
/** The nearest first, and of two as near the one with the smaller number: the distance goes in front of the number and they are sorted as numbers, which takes half of the time. */
const nearFirst = (l: readonly Cell[], at: Cell): Cell[] => { const N = WIDE * HIGH; return Array.from(Float64Array.from(l, (c) => apart2(c, at) * N + c).sort(), (n) => n % N); };
function aboutOf(w: World, land: LandId, at: Cell): About {
  const s = w.lands[land].survey; let m = abouts.get(s); if (!m) abouts.set(s, m = new Map()); const old = m.get(at); if (old) return old; const all = bankOf(w, land, sideOf(w, land, at));
  const of = new Map<Cell, Survey['trees']>(); for (const t of all.trees) { const l = of.get(t[1]); if (l) l.push(t); else of.set(t[1], [t]); } const trees = nearFirst([...of.keys()], at).flatMap((c) => of.get(c)!.sort((a, b) => a[0] - b[0]));
  const k = { trees, cells: apart(nearFirst(all.wood, at), 16, 96), banks: apart(nearFirst(all.banks, at), 4, 32), grass: nearFirst(all.grass.filter((c) => apart2(c, at) <= 100), at) }; m.set(at, k); return k;
}
const TOO_FAR = 200_000; // a walk nobody sets out on to fetch something
const downs = new WeakMap<readonly number[], Set<number>>(); const downOf = (l: readonly number[]): ReadonlySet<number> => { let s = downs.get(l); if (!s) downs.set(l, s = new Set()); for (let i = s.size; i < l.length; i++) s.add(l[i]); return s; };
/** The nearest grass to a store, for a sack. */
function grassBy(w: World, land: LandId, at: Cell): Cell | null { const walked = costTo(w, land, at); let best: Cell | null = null; let k = TOO_FAR; for (const c of aboutOf(w, land, at).grass) if (openAt(w, land, c) > 0) { const n = walked(c); if (n < k || (n === k && best !== null && c < best)) { best = c; k = n; } } return best; }
const MANY = 160; // trees that are looked at again when something was built: the nearest that still stand
/** Trees, berries and the bank on its own side of the river, the shortest walk first. It follows from the land and what has been felled and laid, and each of the three is looked for when somebody asks for it. */
function groundOf(w: World, land: LandId, at: Cell): Ground { const { survey, stamp } = w.lands[land]; let m = grounds.get(survey); if (!m) grounds.set(survey, m = new Map()); let k = m.get(at); const near = isNear(w, land); if (!k || k.stamp !== stamp || k.near !== near) m.set(at, k = { stamp, near, felled: 0, next: 0, trees: null, cells: null, banks: null }); return k; }
/** How far off something is, to put it in order: by the walk where somebody may look on. Far off as the crow flies, if it can be got to at all: what is chosen from is weighed by the walk either way, and no map of the whole land is made after every stretch that is laid. */
const farOff = (w: World, land: LandId, at: Cell): ((c: Cell) => number) => (isNear(w, land) ? costTo(w, land, at) : (c) => (reach(w, land, at, c) ? apart2(at, c) : TOO_FAR));
/** The nearest `n` of some places that can be got to. */
function nearestOf(w: World, land: LandId, at: Cell, l: readonly Cell[], n: number): Cell[] { const walked = farOff(w, land, at); return l.filter((c) => openAt(w, land, c) > 0 && walked(c) < TOO_FAR).sort((x, y) => walked(x) - walked(y) || x - y).slice(0, n); }
const cellsBy = (w: World, land: LandId, at: Cell): readonly Cell[] => groundOf(w, land, at).cells ??= nearestOf(w, land, at, aboutOf(w, land, at).cells, 64);
const banksBy = (w: World, land: LandId, at: Cell): readonly Cell[] => groundOf(w, land, at).banks ??= nearestOf(w, land, at, aboutOf(w, land, at).banks, 8);
function treesBy(w: World, land: LandId, at: Cell): Survey['trees'] {
  const k = groundOf(w, land, at); const { felled } = w.lands[land]; if (k.trees && k.felled === felled.length) return k.trees; const all = aboutOf(w, land, at).trees; const walked = farOff(w, land, at); const down = downOf(felled); const first = (x: Survey['trees'][number], y: Survey['trees'][number]): number => walked(x[1]) - walked(y[1]) || x[1] - y[1] || x[0] - y[0];
  const more = (into0: Survey['trees'], i: number): number => { for (; i < all.length && into0.length < MANY; i++) { const t = all[i]; if (!down.has(t[0]) && apart2(stand(w, land, t[1]), t[1]) <= 5 && walked(t[1]) < TOO_FAR) into0.push(t); } return i; };
  if (k.trees && k.felled < felled.length) { const { trees } = k; for (let i = k.felled; i < felled.length; i++) { const n = trees.findIndex((t) => t[0] === felled[i]); if (n >= 0) trees.splice(n, 1); } const had = trees.length; k.next = more(trees, k.next); for (const t of trees.splice(had)) { let i = trees.length; while (i > 0 && first(trees[i - 1], t) > 0) i--; trees.splice(i, 0, t); } } // only trees have fallen: they are out, and as many come in from further on
  else { k.trees = []; k.next = more(k.trees, 0); k.trees.sort(first); } k.felled = felled.length; return k.trees;
}

/* ---- somebody who asks ---- */
interface Ask { w: World; p: Person; t: Town; S: Thing; c: Cell; o: Cell; land: LandId; grown: boolean; weak: boolean; side: 'h' | 'f'; ix: Claims; by: boolean; sought: number[]; tops: number; asks: Task[] | null; all: readonly Thing[] | null; lies: Thing[] | null; end: number; n: number; job: Job | null; home: (c: Cell) => number; minds: (w: World, land: LandId, c: Cell) => boolean; held: Cell[][] | null; told: boolean; have: Partial<Record<Good, number>> }
interface Source { key: string; score: number; steps: Step[]; ticks: number; why: Kind; slot: string; trade?: Job }
const STRAIGHT = 643; const SLANT = 266; // hundredths of a tick over one cell, and what a slant is more
const bird = (a: Cell, b: Cell): number => { const du = Math.abs((a % WIDE) - (b % WIDE)); const dv = Math.abs(Math.floor(a / WIDE) - Math.floor(b / WIDE)); return Math.max(du, dv) * STRAIGHT + Math.min(du, dv) * SLANT; };
const home = (a: Ask, c: Cell): number => a.home(c); const NONE = 1e9; // no way there
const holds = (a: Ask): Cell[][] => a.held ??= inHand(a.w, a.t); // the stretches in hand
/** From one cell to another, near enough: walks are only ever looked up from a store. Never less than as the crow flies, never more than by way of the store. */
const walk = (a: Ask, from: Cell, to: Cell): number => { if (apart2(from, a.S.at) <= 4) return home(a, to); if (apart2(to, a.S.at) <= 4) return home(a, from); const x = home(a, from); const y = home(a, to); return Math.min(x + y, Math.max(Math.abs(x - y), Math.floor((bird(from, to) * 11) / 10))); };
const at75 = (k: number): number => Math.floor(k / 75);
const fits = (a: Ask, ticks: number): boolean => a.w.t + ticks <= a.end;
const allowed = (a: Ask, c: Cell): boolean => (!a.weak || apart2(c, a.S.at) <= NEAR) && !a.minds(a.w, a.land, c);
const room = (a: Ask, g: Good): number => Math.max(0, bears(a.w, a.p, g) - fills(a.p.load));
const bare = (act: Act): Act => { const { trade: _, ...rest } = act; void _; return rest; }; // the plan says it for all of its steps
const plan = (a: Ask, why: Say | Kind, steps: Step[], slot?: string, trade?: Job): Plan => ({ from: 'work', why: typeof why === 'string' ? say(why) : why, steps: trade ? steps.map((s) => (s.do === 'act' && s.act.trade === trade ? { do: 'act', act: bare(s.act) } : s)) : steps, gone: 0, start: a.c, ...(slot ? { slot } : {}), ...(trade ? { trade } : {}) });
const puts = (at: ThingId, g: Goods): Step[] => GOODS.filter((k) => g[k]).map((what) => ({ do: 'put', at, what, n: g[what]! }));
const go = (to: Cell): Step => ({ do: 'go', to });
/** What they have of a line, with what is on its way and without what will be taken. */
function have(a: Ask, g: Good): number {
  const old = a.have[g]; if (old !== undefined) return old; const { w, t, S, ix } = a; let n = 0;
  if (g === 'water') { for (const x of barrelsOf(w, t)) n += (x.holds?.water ?? 0) + coming(ix, x.id, g); } else { for (const k of ALL[g]) n += Math.max(0, (S.holds?.[k] ?? 0) + coming(ix, S.id, k) - taking(ix, S.id, k)) * (g === MEALS ? worth(k) : 1); if (g === MEALS) n = Math.floor(n / MEAL); }
  return a.have[g] = n;
}
const free = (a: Ask, x: Thing, g: Good): number => (x.holds?.[g] ?? 0) - taking(a.ix, x.id, g);

/* ---- where to fetch it ---- */
/** The heaps of a town: looked through again when one is put down or taken up, or is somebody else's. */
function heapsIn(w: World, land: LandId, ix: Claims, t: Town): readonly Thing[] { const all = thingsOf(w, land, 'hands/heap'); if (ix.lie !== all || ix.sets !== moves.sets) { ix.lie = all; ix.sets = moves.sets; ix.heaps.clear(); for (const x of all) if (x.town && !x.trip) { const l = ix.heaps.get(x.town); if (l) l.push(x); else ix.heaps.set(x.town, [x]); } } return ix.heaps.get(t.id) ?? NO_HEAPS; }
const NO_HEAPS: readonly Thing[] = []; const heapsOf = (a: Ask): readonly Thing[] => heapsIn(a.w, a.land, a.ix, a.t);
/** The heaps of the town, and what stands at the camp: whether they may be fetched is a question of its own, `yields`. */
const mineOf = (a: Ask, x: Thing): boolean => x.town === a.t.id && !x.trip && !!x.holds && x.id !== a.S.id;
function around(a: Ask): readonly Thing[] { if (a.all) return a.all; const some = heapsOf(a); const camps = a.grown ? thingsOf(a.w, a.land, 'life/store').filter((x) => mineOf(a, x) && loads(x.holds!) > 0) : NO_HEAPS; return a.all = camps.length ? [...some, ...camps] : some; }
/** Is it on this bank, can it be got to, and does nobody lie there? What waits by the landing or the narrows stays until something crosses, and what lies by a stretch is the great way's. */
function yields(a: Ask, x: Thing): boolean {
  const { w, land, ix } = a; if (!mineOf(a, x)) return false; const { stamp } = w.lands[land]; let k = ix.by.get(x);
  if (!k || k.stamp !== stamp || k.at !== x.at || k.store !== a.S.at || k.side !== a.side) { const { landing, narrows } = w.lands[land].survey.places; const by = (c?: Cell): boolean => c !== undefined && apart2(x.at, c) <= 25; ix.by.set(x, k = { stamp, at: x.at, store: a.S.at, side: a.side, near: sideOf(w, land, x.at) === a.side && home(a, x.at) < NONE, waits: x.kind === 'hands/heap' && (by(landing) || by(narrows)), way: null, clear: true }); }
  if (!k.near || !allowed(a, x.at)) return false; if (ix.down.size) for (const q of ix.down) if (apart2(placeOf(w, q), x.at) <= 5) return false; if (x.kind !== 'hands/heap') return true;
  if (k.waits && TIMBERS.some((g) => x.holds![g]) && !others.river.crossings(w, land).length) return false; const l = holds(a); if (k.way !== l) { k.way = l; k.clear = !l.some((s) => apart2(x.at, s[0]) <= 9); } return k.clear;
}
const TIMBERS: readonly Good[] = ['wood', 'stone', 'withies']; // what a way over is made of: anything else is only lying there
const lying = (a: Ask): Thing[] => a.lies ??= around(a).filter((x) => loads(x.holds ?? {}) > 0 && yields(a, x));
/** Go there, take what fits, what they came for first; then more of the same from close by, so that nobody turns back half full; then home. */
function fetch(a: Ask, x: Thing, g: Good, heaps: readonly Thing[] | null): Source | null {
  const load: Goods = { ...a.p.load }; const steps: Step[] = []; let c = a.o; let ticks = 0; let got = 0; const full = (k: Good): number => bears(a.w, a.p, k) - fills(load);
  const stop = (y: Thing, kinds: readonly Good[]): void => { const l: Step[] = []; for (const k of kinds) { const n = Math.min(free(a, y, k), full(k)); if (n > 0 && k !== 'water') { l.push({ do: 'take', at: y.id, what: k, n }); load[k] = (load[k] ?? 0) + n; got += n * worth(k); } } if (l.length) { ticks += at75(walk(a, c, y.at)) + 10 * l.length; steps.push(go(y.at), ...l); c = y.at; } };
  stop(x, ALL[g]); if (!got) return null; stop(x, GOODS); if (heaps && full(g) > 0) for (const y of heaps.filter((q) => q !== x && apart2(q.at, x.at) <= BESIDE && ALL[g].some((k) => free(a, q, k) > 0) && yields(a, q)).sort((p, q) => apart2(p.at, x.at) - apart2(q.at, x.at) || num(p.id) - num(q.id)).slice(0, 3)) if (full(g) > 0) stop(y, ALL[g]);
  const back = at75(home(a, c)) + 10; return { key: x.id, score: Math.floor(((ticks + back) * 12) / got), steps: [...steps, go(a.S.at), ...puts(a.S.id, load)], ticks: ticks + back, why: 'work/heap', slot: `heap/${x.id}` };
}
/** What a heap costs at the least, with all they can carry full of the best: what is dearer than another already need not be worked out. */
const atLeast = (a: Ask, x: Thing, cap: number): number => Math.floor((Math.max(0, at75(walk(a, a.o, x.at)) + at75(home(a, x.at)) - 30) * 12) / (cap * RICHEST));
const RICHEST = Math.max(MEAL, ...GOODS.map((g) => FEEDS[g] ?? 0));
const least = (a: Source | null, b: Source | null): Source | null => (!a || (b && (b.score < a.score || (b.score === a.score && b.key < a.key))) ? b : a);
/** How good anybody in this land is at a trade: where nobody is better there is nobody to look for. */
function best(a: Ask, trade: Job): number { const { ix } = a; if (ix.skill !== moves.skill || ix.good === null) { ix.skill = moves.skill; ix.good = {}; } return ix.good[trade] ??= ix.of.reduce((n, q) => (n > 1 ? n : Math.max(n, others.jobs.level(a.w, q.id, trade))), 0); }
/** Is somebody at work close by, or somebody at this trade who is better at it? */
function company(a: Ask, c: Cell, trade?: Job, n = 0): boolean { if (trade && best(a, trade) <= n) return false; return besides(a.ix, c, (q) => { if (q === a.p) return false; if (!trade) return true; const s = q.plan?.steps[0]; return s?.do === 'act' && (q.plan!.trade ?? s.act.trade) === trade && others.jobs.level(a.w, q.id, trade) > n; }); }
/** The best source of a good for them: the walk there, the work and the walk back, by the load. */
function source(a: Ask, g: Good): Source | null {
  const { w, p, land, ix } = a; let best: Source | null = null; const own = a.job ?? 'forager'; const mine = (trade: Job): number => (w.rules.jobs ? others.jobs.level(w, p.id, trade) : 0);
  /** Dearer when it isn't their job; cheaper beside somebody better at it, so that people learn with nobody arranging it; the adventurous like it far, the charismatic near others. */
  const weigh = (score: number, c: Cell, trade?: Job): number => {
    if (trade && trade !== own) score *= 2; if (trade && w.rules.jobs) { const n = mine(trade); if (n < 2 && company(a, c, trade, n)) score = Math.floor((score * 3) / 4); }
    if (p.trait === 'adventurous' ? apart2(c, a.S.at) > 289 : p.trait === 'charismatic' && company(a, c)) score = Math.floor((score * 7) / 10); return score;
  };
  /** Is that better than the best so far? The steps are only written down if it is. */
  const beats = (score: number, key: () => string): boolean => { const b = best as Source | null; return !b || score < b.score || (score === b.score && key() < b.key); };
  /** The most that liking a place can take off. From the store everything further off costs more, so past what that makes good nobody need look. */
  const like = w.rules.jobs ? 5 : p.trait === 'adventurous' || p.trait === 'charismatic' ? 7 : 10; const past = (score: number): boolean => { const b = best as Source | null; return a.o === a.S.at && !!b && Math.floor((score * like) / 10) > b.score; };
  const offer = (s: Source | null, c: Cell): void => { if (s && fits(a, s.ticks)) best = least(best, { ...s, score: weigh(s.score, c, s.trade) }); };
  const cap = room(a, g); if (cap <= 0) return null;
  /** Work at one place, once for each load, as many as there is time for. */
  const toil = (c: Cell, act: Act, times: number, each: number, why: Kind, slot: string, back: Goods, main: Good = g): boolean => {
    if (!allowed(a, c)) return false; const there = at75(walk(a, a.o, c)) + at75(home(a, c)) + 20; const n = Math.min(times, g === MEALS && hasty(a) ? Math.ceil((a.n * MEAL - feeds(a.S.holds ?? {})) / MEAL) : times, Math.floor((a.end - w.t - there) / act.need)); if (n < 1) return false; const ticks = there + n * act.need; if (!fits(a, ticks)) return false; const raw = Math.floor((ticks * 12) / (n * each)); if (past(raw)) return true; const score = weigh(raw, c, act.trade); if (!beats(score, () => `${10_000 + c}`)) return false;
    best = { key: `${10_000 + c}`, score, steps: [go(c), ...Array.from({ length: n }, () => ({ do: 'act', act }) as const), go(a.S.at), ...puts(a.S.id, { ...back, ...p.load, [main]: n + (p.load[main] ?? 0) })], ticks, why, slot, trade: act.trade }; return false;
  };
  if (g === MEALS) { const many = Math.max(24, Math.ceil(a.n / 2)); let n = 0; const l = cellsBy(w, land, a.S.at); for (let i = 0; i < l.length && i < many; i++) { const c = l[i]; if (pickers(ix, c) || a.minds(w, land, c)) continue; if (toil(c, { kind: 'hands/forage', on: c, need: 1800, own: 1, trade: 'forager' }, cap, MEAL, 'work/gather', `forage/${a.t.id}/${c}`, {})) break; if (++n === BESTS) break; } }
  if (w.rules.jobs && a.grown) {
    if (g === MEALS || g === 'oil') for (const x of thingsOf(w, land, 'jobs/reach')) { const left = Number(x.n.left ?? 0) - count(ix, `jobs/line|${x.id}`); if (left > 0 && sideOf(w, land, x.at) === a.side) toil(x.at, { kind: 'jobs/line', on: x.id, need: 2200, own: 1, trade: 'fisher' }, Math.min(cap, left, 2), MEAL, 'work/line', `line/${x.id}`, { oil: 1 }, 'fish'); }
    if (g === MEALS || g === 'hide') for (const x of thingsOf(w, land, 'jobs/run')) { const left = Math.floor(Number(x.n.left ?? 0) / 3) - count(ix, `jobs/snare|${x.id}`); if (left > 0 && sideOf(w, land, x.at) === a.side) toil(x.at, { kind: 'jobs/snare', on: x.id, need: 3000, own: 1, trade: 'hunter' }, Math.min(cap, left, 2), 3, 'work/snare', `snare/${x.id}`, { hide: 1 }, ALL[MEALS][0]); }
    if ((g === MEALS || g === 'hide') && (armed(p) || (a.job === 'hunter' && (a.S.holds?.wood ?? 0) > 0))) { let n = 0; for (const x of [...others.deer.game(w, land, a.side)].sort((q, r) => apart2(q.at, a.S.at) - apart2(r.at, a.S.at))) { if (count(ix, `slot|hunt/${x.id}`)) continue; toil(x.at, { kind: 'hands/hunt', on: x.id, need: HUNT, own: 1, trade: 'hunter' }, 1, 3, 'work/hunt', `hunt/${x.id}`, {}, 'meat'); const b = best as Source | null; if (b?.slot === `hunt/${x.id}`) b.steps = [...(armed(p) ? [] : [go(a.S.at), { do: 'take', at: a.S.id, what: 'wood', n: 1 } as const, { do: 'act', act: { kind: 'hands/spear', on: a.S.at, need: 160, own: 1 } } as const]), ...b.steps.slice(0, 3), ...puts(a.S.id, { ...p.load, hide: 1, meat: 2 + (p.load.meat ?? 0) })]; if (++n === 2) break; } } // a hunter without a spear makes one first, as anybody can
  }
  if (g === 'wood' && a.grown) for (const t of nearest(a)) { if (!allowed(a, t[1])) continue; const ticks = felling(a, t); const raw = Math.floor((ticks * 12) / (MEAL * 2)); if (past(raw)) break; if (fits(a, ticks) && beats(weigh(raw, t[1], 'builder'), () => `${10_000 + t[0]}`)) offer(fell(a, t, true), t[1]); }
  if (g === 'withies' && a.grown && count(ix, `slot|withies/${a.t.id}`) < 2) { const c = spare(ix, 'river/withies', banksBy(w, land, a.S.at)); if (c !== null) toil(c, { kind: 'river/withies', on: c, need: 100, own: 1 }, cap, MEAL, 'work/withies', `withies/${a.t.id}`, {}); }
  const heaps = around(a); for (const x of heaps) if (ALL[g].some((k) => free(a, x, k) > 0)) { const b = best as Source | null; if ((!b || Math.floor((atLeast(a, x, cap) * like) / 10) <= b.score) && yields(a, x)) offer(fetch(a, x, g, heaps), x.at); }
  return best;
}
const felling = (a: Ask, t: Survey['trees'][number]): number => at75(walk(a, a.o, t[1])) + 140 + at75(home(a, t[1]));
const fell = (a: Ask, t: Survey['trees'][number], home0 = false): Source | null => { if (!allowed(a, t[1])) return null; const ticks = felling(a, t); return { key: `${10_000 + t[0]}`, score: Math.floor((ticks * 12) / (MEAL * 2)), steps: [go(t[1]), { do: 'act', act: { kind: 'hands/fell', on: t[1], need: 120, data: t[0], trade: 'builder' } }, ...(home0 && !isNear(a.w, a.land) && !loads(a.p.load) && room(a, 'wood') >= 2 ? [go(a.S.at), ...puts(a.S.id, { wood: 2 })] : [])], ticks, why: 'work/fell', slot: `tree/${t[0]}`, trade: 'builder' }; };
/* Far off they have it in their arms at once, and home with it is the same plan: near by they put it down, look round and take it up, which is what a player sees. */
/** The trees nobody is out for: the first few from the store, and those about where they stand. */
function nearest(a: Ask): Survey['trees'] { const out: Survey['trees'] = []; let n = 0; const far = apart2(a.o, a.S.at) > BESIDE; const hold = holds(a); for (const t of treesBy(a.w, a.land, a.S.at)) { if (fellers(a.ix, t[0])) continue; if (hold.some((s) => apart2(t[1], s[0]) <= 16)) continue; /* what falls there is the great way's */ const by = far && apart2(t[1], a.o) <= BESIDE; if (n >= BESTS && !by) { if (!far) break; continue; } if (a.minds(a.w, a.land, t[1])) continue; /* the boar's trees do not count: with eight of them nearest nobody felled at all */ out.push(t); if (!by) n++; } return out; }
/** The first of some places at which nobody is, or else the one with the fewest. */
function spare(ix: Claims, kind: Kind, l: readonly Cell[]): Cell | null { let best: Cell | null = null; let least0 = 0; for (const c of l) { const n = count(ix, `${kind}|${c}`); if (!n) return c; if (best === null || n < least0) { best = c; least0 = n; } } return best; }
const ROUNDS = 4; // so many walks for the same thing in one plan, far off
/** Far off they go again for the same, while the town lacks it and the light lasts: nobody sees them ask, and an answer costs more than the walk. The next trees, the same patch, the next heap; each time from the store and back to it. */
function again(a: Ask, g: Good, s: Source | null, every = false): Source | null {
  const { w, land, S } = a; if (!s || isNear(w, land) || hasty(a) || loads(a.p.load) || s.steps[s.steps.length - 1].do !== 'put') return s; const cap = bears(w, a.p, g); const unit = g === MEALS ? MEAL : 1; const keep = keepOf(w, a.t, g); const had = have(a, g); let lacks = ((had < keep ? keep : Math.max(2 * keep, g === 'wood' ? TIMBER : 0)) - had) * unit; for (const x of s.steps) if (x.do === 'put' && ALL[g].includes(x.what)) lacks -= x.n * (g === MEALS ? worth(x.what) : 1); if (every) lacks = 1e9; // nothing is to be left lying about
  const steps = [...s.steps]; let { ticks } = s; let n = 1; const add = (more: number, got: number, l: Step[]): void => { steps.push(...l); ticks += more; lacks -= got; n++; };
  if (s.why === 'work/fell') { for (const t of nearest(a)) { if (n >= ROUNDS || lacks <= 0) break; if (`tree/${t[0]}` === s.slot || !allowed(a, t[1])) continue; const more = 2 * at75(home(a, t[1])) + 150; if (fits(a, ticks + more)) add(more, 2, [go(t[1]), { do: 'act', act: { kind: 'hands/fell', on: t[1], need: 120, data: t[0], trade: 'builder' } }, go(S.at), ...puts(S.id, { wood: 2 })]); } }
  else if (s.why === 'work/gather') { const act = s.steps.find((x) => x.do === 'act'); if (act?.do === 'act') while (n < ROUNDS && lacks > 0) { const there = 2 * at75(home(a, act.act.on as Cell)) + 20; const k = Math.min(cap, Math.ceil(lacks / MEAL), Math.floor((a.end - w.t - ticks - there) / act.act.need)); if (k < 1) break; add(there + k * act.act.need, k * MEAL, [go(act.act.on as Cell), ...Array.from({ length: k }, () => act), go(S.at), ...puts(S.id, { [MEALS]: k })]); } }
  else if (s.why === 'work/heap') {
    const went = new Map<ThingId, Goods>(); for (const x of s.steps) if (x.do === 'take') { const l = went.get(x.at) ?? {}; l[x.what] = (l[x.what] ?? 0) + x.n; went.set(x.at, l); }
    for (const x of heapsOf(a).filter((y) => ALL[g].some((k) => y.holds?.[k])).sort((p, q) => apart2(p.at, S.at) - apart2(q.at, S.at) || num(p.id) - num(q.id))) { if (n >= ROUNDS || lacks <= 0) break; let seen = false; while (n < ROUNDS && lacks > 0) { const good = ALL[g].find((k) => free(a, x, k) - (went.get(x.id)?.[k] ?? 0) > 0); if (!good || (!seen && !yields(a, x))) break; seen = true; const more = 2 * at75(home(a, x.at)) + 30; if (!fits(a, ticks + more)) break; const l = went.get(x.id) ?? {}; const k = Math.min(cap, free(a, x, good) - (l[good] ?? 0)); l[good] = (l[good] ?? 0) + k; went.set(x.id, l); add(more, k * (g === MEALS ? worth(good) : 1), [go(x.at), { do: 'take', at: x.id, what: good, n: k }, go(S.at), ...puts(S.id, { [good]: k })]); } }
  }
  return n > 1 ? { ...s, steps, ticks } : s;
}
const give = (a: Ask, s: Source | null): Plan | null => (s ? plan(a, s.why, s.steps, s.slot, s.trade) : null);

/** Water: two arms, or a yoke, to a barrel with room. */
function water(a: Ask): Plan | null {
  const { w, p, ix, t, land } = a; const cap = Math.floor(bears(w, p, 'water') / 2); const x = barrelsOf(w, t).find((b) => (b.room ?? 0) - loads(b.holds ?? {}) - coming(ix, b.id, 'water') > 0); if (!x || cap < 1 || loads(p.load)) return null;
  const S = a.S.holds ?? {}; if (a.grown && p.back === null && (S.withies ?? 0) - taking(ix, a.S.id, 'withies') > 0 && (S.wood ?? 0) - taking(ix, a.S.id, 'wood') > 1 && yokes(a) < Math.floor(a.n / 8) && fits(a, at75(home(a, a.o)) + 420)) return plan(a, 'work/yoke', [go(a.S.at), { do: 'take', at: a.S.id, what: 'wood', n: 1 }, { do: 'take', at: a.S.id, what: 'withies', n: 1 }, { do: 'act', act: { kind: 'work/yoke', on: a.S.at, need: 400, own: 1 } }], `yoke/${t.id}`);
  const spilt = Math.min(cap, (S.water ?? 0) - taking(ix, a.S.id, 'water')); if (spilt > 0) return plan(a, 'work/water', [go(a.S.at), { do: 'take', at: a.S.id, what: 'water', n: spilt }, go(x.at), { do: 'put', at: x.id, what: 'water', n: spilt }], `water/${t.id}`); // it was put there while the barrels were full
  const wells = w.rules.jobs ? thingsOf(w, land, 'jobs/well').filter((q) => sideOf(w, land, q.at) === a.side).map((q) => stand(w, land, q.at)) : []; let to = spare(ix, 'homes/draw', banksBy(w, land, a.S.at)); for (const c of wells) if (to === null || home(a, c) < home(a, to)) to = c;
  if (to === null || !allowed(a, to)) return null; const back = at75(home(a, to)); const once = at75(walk(a, a.o, to)) + 80 + back; if (!fits(a, once)) return null;
  const left = Math.floor(((x.room ?? 0) - loads(x.holds ?? {}) - coming(ix, x.id, 'water')) / cap); let n = 1; while (n < (isNear(w, land) ? TRIPS : 3 * TRIPS) && n < left && fits(a, once + n * (2 * back + 80))) n++; // and again, while the barrel has room and there is time
  return plan(a, 'work/water', Array.from({ length: n }, (): Step[] => [go(to), { do: 'act', act: { kind: 'homes/draw', on: to, need: 60, own: 1 } }, go(x.at), { do: 'put', at: x.id, what: 'water', n: cap }]).flat(), `water/${t.id}`);
}
const TRIPS = 2; // walks for water in one go. Far off three times as many: nobody sees them turn round, and each asking costs as much as a walk
const yokes = (a: Ask): number => { let n = count(a.ix, `slot|yoke/${a.t.id}`); for (const q of peopleOf(a.w, a.t.id)) if (q.back === 'yoke') n++; return n; };

/* ---- hauling ---- */
interface Lot { good: Good; line: Good; n: number; part: number }
const NOTHING: Lot = { good: MEALS, line: MEALS, n: 0, part: 0 };
/** The best load to bring from one town to another. The giver keeps half of its number, two days of meals, and never ends with a smaller share of its own number than the other then has: so nothing goes round in a circle. */
function lot(a: Ask, from: Town, to: Town, cap: number): Lot {
  const { w, ix } = a; const A = w.things[from.store]; const B = w.things[to.store]; let best = NOTHING; if (!A || !B) return best; let lived: boolean | null = null; // a town nobody lives in keeps nothing back
  for (const { what, n: want } of linesOf(w, to)) {
    if (what === 'water' || want <= 0) continue; const eats = what === MEALS; const f = eats ? MEAL : 1; let there = 0; let some = false; for (const k of ALL[what]) { there += (B.holds?.[k] ?? 0) * (eats ? worth(k) : 1); if (A.holds?.[k]) some = true; } if (!some || there >= want * f) continue; if (lived === null) { if (!eatsOf(w, to.id)) return best; lived = eatsOf(w, from.id) > 0; } let x = 0; let y = 0; for (const k of ALL[what]) { const u = eats ? worth(k) : 1; x += Math.max(0, (A.holds?.[k] ?? 0) - taking(ix, A.id, k)) * u; y += Math.max(0, (B.holds?.[k] ?? 0) + coming(ix, B.id, k)) * u; }
    const kA = lived ? keepOf(w, from, what) * f : 0; const kB = want * f; if (y >= kB || (best.n && y * 1000 >= best.part * kB)) continue; const floor = Math.max(Math.ceil(kA / 2), eats ? 2 * MEAL * eatsOf(w, from.id) : 0);
    const good = ALL[what].find((k) => (A.holds?.[k] ?? 0) - taking(ix, A.id, k) > 0); if (!good) continue; const u = eats ? worth(good) : 1; let n = Math.min(cap, (A.holds?.[good] ?? 0) - taking(ix, A.id, good), Math.ceil((kB - y) / u));
    while (n > 0 && (x - n * u < floor || (x - n * u) * kB < (y + n * u) * kA)) n--; if (n > 0) best = { good, line: what, n, part: Math.floor((y * 1000) / kB) };
  }
  return best;
}
/** Has one town anything at all of what another is short of? By the stores alone, and looked at again when one of the two holds something else. */
function may(a: Ask, from: Town, to: Town): boolean {
  const { w, ix } = a; const l = townsOf(ix, w, a.land); const u = ix.vers[l.indexOf(from)]; const v = ix.vers[l.indexOf(to)]; const key = `${from.id}|${to.id}`; const lines = linesOf(w, to); const k = ix.may.get(key); if (k && k[0] === u && k[1] === v && k[2] === lines) return k[3];
  const A = w.things[from.store]?.holds ?? {}; const B = w.things[to.store]?.holds ?? {}; const yes = lines.some(({ what, n }) => { if (what === 'water' || n <= 0 || !ALL[what].some((g) => A[g])) return false; let has = 0; for (const g of ALL[what]) has += (B[g] ?? 0) * (what === MEALS ? worth(g) : 1); return has < n * (what === MEALS ? MEAL : 1); });
  ix.may.set(key, [u, v, lines, yes]); return yes;
}
/** The way to another store: by the trunk or the bridge where one stands and it is over the river. `dry`: not through the shallows. */
function road(a: Ask, from: Cell, to: Cell): { steps: Step[]; k: number; dry: boolean } {
  const { w, land } = a; if (others.river.dry(w, land, from, to)) {
    if (sideOf(w, land, from) === sideOf(w, land, to)) { const k = cost(w, land, from, to); return { steps: [go(to)], k, dry: !wades(w, land, from, to) }; }
    let best: { steps: Step[]; k: number; dry: boolean } | null = null; for (const x of others.river.crossings(w, land)) { if (!x.way?.cells.length) continue; const m = stand(w, land, x.at); const k = cost(w, land, from, m) + cost(w, land, m, to); if (!best || k < best.k) best = { steps: [go(m), go(to)], k, dry: true }; } if (best) return best;
  }
  return { steps: [go(to)], k: cost(w, land, from, to), dry: false };
}
const fords = new WeakMap<Survey, Map<string, boolean>>();
/** Does the way lead through the shallows? Looked at every few steps of it, and remembered while no way opens or shuts. */
function wades(w: World, land: LandId, from: Cell, to: Cell): boolean {
  const l = w.lands[land]; let m = fords.get(l.survey); if (!m) fords.set(l.survey, m = new Map()); const key = `${l.stamp}|${from}|${to}`; const old = m.get(key); if (old !== undefined) return old; const g = gridOf(w, land); const all = cost(w, land, from, to); let yes = false;
  for (let c = 0; c < g.ground.length && !yes; c++) if (g.ground[c] === ':' && g.pace.foot[c] === 70 && cost(w, land, from, c) + cost(w, land, c, to) <= all) yes = true; if (m.size > 200) m.clear(); m.set(key, yes); return yes;
}
/** Is it worth a walk with empty arms one way? What can be fetched by hand they get about their own store, unless they have under half of it. */
const urgent = (l: Lot): boolean => l.part < 500 || !(l.line === MEALS || l.line === 'wood' || l.line === 'withies');
/** From one store to another and back again: the best good out and the best good home are looked up together. */
function haul(a: Ask): Plan | null {
  const { w, p, t, S, ix, land } = a; if (!a.grown || a.weak || p.pulls) return null; let best: { B: Town; out: Lot; back: Lot; r: ReturnType<typeof road>; score: number } | null = null; let most0 = 0;
  if (count(ix, `out|${t.id}`) >= Math.max(1, Math.floor(a.n / 3))) return null; fresh(w, land, ix);
  for (const B of townsOf(ix, w, land)) {
    if (B.id === t.id || !w.things[B.store]) continue; const gives = may(a, t, B); const gets = may(a, B, t); if (!gives && !gets) continue; const out4 = gives ? lot(a, t, B, 4) : NOTHING; const back4 = gets ? lot(a, B, t, 4) : NOTHING; if (!out4.n && !back4.n) continue; const at = w.things[B.store].at; if (!reach(w, land, S.at, at) || others.boar.minds(w, land, at)) continue; const r = road(a, S.at, at); const ticks = at75(home(a, a.o)) + 2 * at75(r.k) + 60; if (!fits(a, ticks)) continue;
    const top = r.dry ? 4 : 1; const cap = Math.min(top, bears(w, p)); const out = top === 4 ? out4 : lot(a, t, B, top); const back = top === 4 ? back4 : lot(a, B, t, top); if (out.n < cap && back.n < cap) continue; if ((!out.n && !urgent(back)) || (!back.n && !urgent(out))) continue; // a full load at least one way; and with nothing for the other, only what they are badly short of or have no way to get
    const score = Math.floor((ticks * 12) / (Math.min(cap, out.n) + Math.min(cap, back.n))); if (!best || score < best.score) { best = { B, out, back, r, score }; most0 = Math.max(out.n, back.n); }
  }
  if (!best) return null; const { B, r } = best; const far = 2 * at75(r.k);
  /* before a walk with more than two arms can hold: a backpack where there are hides for one, else a sack, by day */
  if (most0 > bears(w, p) && !loads(p.load)) {
    if (p.back === null && (S.holds?.hide ?? 0) - taking(ix, S.id, 'hide') >= 2 && fits(a, at75(home(a, a.o)) + 700 + far)) return plan(a, 'work/pack', [go(S.at), { do: 'take', at: S.id, what: 'hide', n: 2 }, { do: 'act', act: { kind: 'hands/pack', on: S.at, need: 600, own: 1 } }], `pack/${t.id}`);
    const past = (w.t + HOUR) % DAY; const grass = p.back === null && p.hand === null ? grassBy(w, land, S.at) : null; if (grass !== null && past + 400 + far + at75(home(a, a.o)) <= 12 * HOUR) return plan(a, 'work/sack', [go(grass), { do: 'act', act: { kind: 'hands/sack', on: grass, need: 300, own: 1 } }], `sack/${t.id}`);
  }
  const cap = Math.min(r.dry ? 4 : 1, bears(w, p)); const out = { ...best.out, n: Math.min(cap, best.out.n) }; const back = { ...best.back, n: Math.min(cap, best.back.n) }; const slot = `haul/${t.id}/${B.id}/${out.good}/${out.n}/${back.good}/${back.n}`;
  return plan(a, say(out.n ? 'work/haul' : 'work/haul-for', { what: out.n ? out.good : back.good, town: B.name }), [go(S.at), ...(out.n ? [{ do: 'take', at: S.id, what: out.good, n: out.n } as const] : []), ...r.steps, ...(out.n ? [{ do: 'put', at: B.store, what: out.good, n: out.n } as const] : [])], slot);
}
/** At another town's store with empty arms: whatever home wants and this town may give, even one load. `empty`: there was nothing on the way home either. */
function homeward(a: Ask, empty: boolean): Plan | null {
  const { w, p, t, S, land, c } = a; if (apart2(c, S.at) <= 100) return null; const B = townsOf(a.ix, w, land).find((x) => x.id !== t.id && w.things[x.store] && apart2(w.things[x.store].at, c) <= 8); if (!B) return null; const from = w.things[B.store].at;
  if (!reach(w, land, from, S.at)) return null; const r = road(a, from, S.at); if (!fits(a, at75(r.k) + 20)) return null; const { good, n } = lot(a, B, t, Math.min(r.dry ? 4 : 1, bears(w, p))); const slot = `back/${B.id}/${t.id}/${good}/${n}`;
  return n ? plan(a, say('work/back', { what: good }), [go(from), { do: 'take', at: B.store, what: good, n }, ...r.steps, { do: 'put', at: S.id, what: good, n }], slot) : empty ? plan(a, 'work/back-empty', r.steps, slot) : null;
}

/* ---- what other parts want done, and the great way ---- */
function asked(a: Ask): Task[] {
  if (a.asks) return a.asks; const l: Task[] = []; for (const n of PART_NAMES) { const { part: q } = PARTS[n]; if (q.version > 0 && q.tasks) l.push(...q.tasks(a.w, a.t)); }
  return a.asks = l.filter((k) => k.town === a.t.id && k.steps.length).sort((x, y) => x.rank - y.rank || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
}
/** The task as a plan, if a hand is free, it can be reached and there is time. Work that stays half done counts for an hour: `night` calls them home. */
function takeOn(a: Ask, k: Task): Plan | null {
  const { w, land, p } = a; if (!a.grown || count(a.ix, `slot|${k.id}`) >= k.hands || (w.rules.jobs && k.steps.some((s) => s.do === 'act' && others.jobs.makes(w, p.id, s.act.kind) === null))) return null; /* what only a master can end is for a master */ let c = a.o; let walks = 0; let own = 0; let shared = 0;
  for (const s of k.steps) if (s.do === 'go') { if (!allowed(a, s.to) && !k.id.startsWith('boar/')) return null; if (!reach(w, land, s.to, a.S.at)) return null; walks += walk(a, c, s.to); c = s.to; } else if (s.do === 'act') { if (s.act.own) own += s.act.need; else shared += s.act.need; } else if (s.do === 'take' && (w.things[s.at]?.holds?.[s.what] ?? 0) - taking(a.ix, s.at, s.what) <= 0) return null;
  if (loads(p.load) || !fits(a, at75(walks + home(a, c)) + own + Math.min(HOUR, shared) + 20)) return null; return plan(a, k.why, k.steps, k.id, k.trade);
}
/** Stones or timber to the nearest stretch, and then the work of laying it. */
function onWay(a: Ask, some0?: readonly Thing[]): Plan | null {
  const { w, t, ix, land, p } = a; if (!a.grown || count(ix, `way|${t.id}`) >= most(w, t)) return null; const l = holds(a); if (!l.length) return null; let l0 = some0; const near0 = (): readonly Thing[] => l0 ??= lying(a);
  for (const [on] of l) {
    if (!allowed(a, on)) continue; const lies = piled(heapsBy(w, t, on)); const slot = `way/${on}`; const working = count(ix, `work/way|${on}`); const out = count(ix, `slot|${slot}`) - working; const there = at75(walk(a, a.o, on)); const back = at75(home(a, on));
    if (matter(lies)) { if (working < HANDS && fits(a, there + HOUR + back)) return plan(a, 'work/way', [go(on), { do: 'act', act: { kind: 'work/way', on, need: STRETCH } }], slot); continue; }
    const S = a.S.holds ?? {}; const stone = (S.stone ?? 0) - taking(ix, a.S.id, 'stone') - keepOf(w, t, 'stone'); const near4 = lies.stone ? near0().reduce((n, x) => n + (apart2(x.at, on) <= 400 ? free(a, x, 'stone') : 0), 0) : 0; const what: Good = lies.stone ? (lies.stone + Math.max(0, stone) + near4 + 2 * out >= LOADS ? 'stone' : 'wood') : !lies.wood && stone >= LOADS ? 'stone' : 'wood'; /* a stone or two with no more to come: then it is laid in wood */ if ((lies[what] ?? 0) + 2 * out >= LOADS) continue; const cap = Math.min(2, room(a, what)); if (cap < 1) return null;
    let best: Source | null = null; const put = (x: Thing, n: number): Source => { const ticks = at75(walk(a, a.o, x.at)) + at75(x === a.S ? home(a, on) : walk(a, x.at, on)); return { key: x.id, score: Math.floor((ticks * 12) / n), ticks: ticks + 30, steps: [go(x.at), { do: 'take', at: x.id, what, n }, go(on), { do: 'act', act: { kind: 'hands/down', on, need: 0, own: 1, data: 0 } }], why: 'work/way-load', slot }; };
    const extra = what === 'stone' ? stone : (S.wood ?? 0) - taking(ix, a.S.id, 'wood') - Math.max(FIRE, keepOf(w, t, 'wood')); if (extra > 0) best = least(best, put(a.S, Math.min(cap, extra))); for (const x of near0()) { const n = Math.min(cap, free(a, x, what)); if (n > 0 && apart2(x.at, on) <= 400) best = least(best, put(x, n)); }
    if (what === 'wood') for (const q of treesBy(w, land, a.S.at)) if (apart2(q[1], on) <= BESIDE && !fellers(ix, q[0])) { const score = Math.floor(((at75(walk(a, a.o, q[1])) + 140 + at75(walk(a, q[1], on))) * 12) / 2); const b = best as Source | null; if (b && score > b.score) continue; const s = fell(a, q); if (s) best = least(best, { ...s, score, slot, why: 'work/way-load', trade: undefined }); }
    if (best && fits(a, best.ticks + back)) return give(a, best);
  }
  void p; return null;
}
/* ---- the yard ---- */
/** Where the pieces of a yard stand, round about its store: fences, racks, stones at a door. Whoever puts one up stands there. */
const PLOTS = [[-5, 3], [-4, 4], [5, 3], [4, 4], [-6, 1], [6, 1], [-6, -1], [6, -1], [-5, -3], [5, -3], [-3, -4], [3, -4], [-2, 5], [2, 5], [-7, 2], [7, 2], [-7, -2], [7, -2], [-4, -5], [4, -5], [0, 6], [-1, -5], [1, -5], [0, -6]] as const;
export const PIECES = PLOTS.length; const OVER: readonly string[] = ['work/yard', 'work/road', 'hands/heap', 'hands/lying', 'deer/deer']; // what may lie where a piece stands: a piece does not go away for a heap, and a deer goes by itself
export function plotOf(w: Readonly<World>, land: LandId, at: Cell, k: number, things: readonly Thing[] = thingsOf(w as World, land)): Cell | null {
  const [du, dv] = PLOTS[k % PIECES]; const u = (at % WIDE) + du; const v = Math.floor(at / WIDE) + dv; const c = v * WIDE + u; const W = w as World; if (u < 0 || v < 0 || u >= WIDE || v >= HIGH || gridOf(W, land).ground[c] !== '.' || !openAt(W, land, c) || sideOf(W, land, c) !== sideOf(W, land, at)) return null;
  return things.some((x) => !OVER.includes(x.kind) && (x.at === c || x.door === c || x.shut?.some((q) => apart2(q, c) <= 2))) || things.some((x) => x.kind === 'work/road' && x.way!.cells.includes(c)) ? null : c;
}
export const yardOf = (w: Readonly<World>, t: Town): Thing | undefined => thingsOf(w as World, t.land, 'work/yard').find((x) => x.town === t.id);
/** The place of the next piece. */
function nextPlot(w: World, t: Town): Cell | null { const n = Number(yardOf(w, t)?.n.pieces ?? 0); const at = w.things[t.store]?.at; if (at === undefined) return null; const by = thingsOf(w, t.land).filter((x) => x.way || apart2(x.at, at) <= 225); /* a house reaches 3 cells out, a piece stands within 8 */ for (let k = 0; k < PIECES; k++) { const c = plotOf(w, t.land, at, n + k, by); if (c !== null && reach(w, t.land, c, at)) return c; } return null; }
/** That place, looked for again only when something about the store was put up, taken away or moved. */
function plotFor(a: Ask): Cell | null {
  const { w, t, land, ix } = a; const all = thingsOf(w, land); const { stamp } = w.lands[land]; const pieces = Number(yardOf(w, t)?.n.pieces ?? 0); const k = ix.plot.get(t.id); if (k && k.all === all && k.sets === moves.sets && k.stamp === stamp && k.pieces === pieces) return k.plot; const at = w.things[t.store]?.at ?? t.at; let by = ''; for (const x of all) if (!OVER.includes(x.kind) && apart2(x.at, at) <= 225) by += `${x.id} ${x.at} `;
  const plot = k && k.stamp === stamp && k.pieces === pieces && k.by === by ? k.plot : nextPlot(w, t); ix.plot.set(t.id, { all, sets: moves.sets, stamp, pieces, by, plot }); return plot;
}
/** Whose the yard is: the best builder of the town who is there, and the best of those who are no master yet. So one learns beside the other, and the same one day after day. */
function pairOf(w: World, t: Town): Person[] {
  let one: Person | null = null; let two: Person | null = null; const pts = (p: Person): number => p.practice.builder ?? 0; const better = (p: Person, q: Person | null): boolean => !q || pts(p) > pts(q) || (pts(p) === pts(q) && num(p.id) < num(q.id));
  const l = peopleOf(w, t.id).filter((p) => !p.by && !p.squad && !p.trip && p.down === null && p.land === t.land && isGrown(w, p) && others.jobs.jobOf(w, p.id) === 'builder'); for (const p of l) if (better(p, one)) one = p;
  for (const p of l) if (p !== one && others.jobs.level(w, p.id, 'builder') < 2 && better(p, two)) two = p; return [one, two].filter((p) => p !== null);
}
/** Those two, looked for again only when there may be others. */
const pairs = new WeakMap<Town, { of: readonly Person[]; folk: number; day: number; two: Person[] }>();
function pairIn(w: World, t: Town): Person[] { const of = peopleOf(w, t.id); const day = dayOf(w.t); let k = pairs.get(t); if (!k || k.of !== of || k.folk !== moves.folk || k.day !== day) pairs.set(t, k = { of, folk: moves.folk, day, two: pairOf(w, t) }); return k.two; }
const ofYard = (w: World, p: Person, t: Town, n: number): boolean => !w.rules.jobs || n < 3 || (others.jobs.jobOf(w, p.id) === 'builder' && pairIn(w, t).includes(p));
/** In a town with a master builder those two are at the yard before they lay ways: that can be done by whoever has nothing to do, and learning cannot. */
const learns = (a: Ask): boolean => { if (!a.w.rules.jobs || a.n < 8 || a.job !== 'builder') return false; const l = pairIn(a.w, a.t); return l.includes(a.p) && others.jobs.level(a.w, l[0].id, 'builder') === 2; };
function yard(a: Ask, busy: number): Plan | null {
  const slot = `yard/${a.t.id}`; if (!a.grown || !ofYard(a.w, a.p, a.t, a.n) || busy + count(a.ix, `slot|${slot}`) >= 2) return null; const on = plotFor(a); if (on === null || !fits(a, at75(walk(a, a.o, on)) + 900 + at75(home(a, on)))) return null;
  return plan(a, 'work/yard', [go(on), { do: 'act', act: { kind: 'work/yard', on, need: 900, own: 1, trade: 'builder' } }], slot, 'builder');
}
/** What can be made sound, and the work it takes. */
const MENDED: Partial<Record<Kind, number>> = { 'homes/house': 3200, 'river/raft': 1300, 'hands/cart': 1000 };
/** The oldest rough thing, for somebody good at making it. */
function mend(a: Ask): Plan | null {
  const { w, p, land } = a; if (!w.rules.jobs || !a.grown || others.jobs.level(w, p.id, 'builder') < 1) return null;
  for (const x of [...thingsOf(w, land)].filter((q) => q.n.grade === 'rough' && MENDED[q.kind] && (q.town === a.t.id || q.kind === 'river/raft') && !q.puller && !q.trip && sideOf(w, land, q.at) === a.side).sort((q, r) => num(q.id) - num(r.id))) if (!count(a.ix, `slot|mend/${x.id}`) && allowed(a, x.at) && fits(a, at75(walk(a, a.o, x.at)) + HOUR + at75(home(a, x.at)))) return plan(a, 'work/mend', [go(stand(w, land, x.at)), { do: 'act', act: { kind: 'jobs/mend', on: x.id, need: MENDED[x.kind]!, trade: 'builder' } }], `mend/${x.id}`, 'builder');
  return null;
}

/* ---- the list ---- */
/** Is there something `hands` sees to: a loaded cart to bring in, or the fire by the store at dusk? */
function forHands(a: Ask): boolean {
  const { w, t, land, S, ix } = a; if (!a.grown) return false;
  for (const x of thingsOf(w, land, 'hands/cart')) if (x.town === t.id && !x.trip && !x.puller && x.holds && loads(x.holds) && sideOf(w, land, x.at) === a.side && !count(ix, `slot|hands/cart-${x.id}`) && reach(w, land, x.at, a.o) && reach(w, land, x.at, S.at, 'cart') && !steered(w).some((q) => q.land === land && apart2(placeOf(w, q), x.at) <= 25)) return true;
  if (hourOf(w.t) !== 18 || !S.holds?.wood) return false; let f: Thing | null = null; for (const x of thingsOf(w, land, 'hands/fire')) if (apart2(x.at, S.at) <= 36 && sideOf(w, land, x.at) === a.side && (!f || apart2(x.at, S.at) < apart2(f.at, S.at))) f = x;
  return !!f?.light && f.light.to >= 0 && f.light.to - w.t < HOUR && !count(ix, `slot|hands/tend-${f.id}`);
}
/** In the dark, and home is through the river: `homes` leaves up whoever is not tired yet, and `hands` would send them into the water. They lie down in a bed on that side, or by a fire, or wait where they are. */
function overWater(w: World, p: Person, S: Thing): Plan | null {
  const { land } = p; const c = placeOf(w, p); if (sideOf(w, land, S.at) === sideOf(w, land, c) || others.river.dry(w, land, c, S.at)) return null;
  const bed = others.homes.bedBy(w, p.id); const x = bed ?? others.night.fireBy(w, land, c); const at = x && sideOf(w, land, x.at) === sideOf(w, land, c) ? x : null; const to = at && (at.beds ? stand(w, land, at.at) : apart2(at.at, c) <= 9 ? c : stand(w, land, at.at + 2));
  return { from: 'work', why: say('work/stay'), steps: [...(to !== null && to !== c ? [go(to)] : []), at ? { do: 'sleep', at: at.id } : { do: 'wait', ticks: isNear(w, land) ? 100 : HOUR }], gone: 0, start: c };
}
const FREE: readonly Good[] = ['water', 'wood', 'withies', 'stone', 'peat', 'iron']; // everybody's: no job goes with them
const FETCHES: Readonly<Record<Job, readonly Good[]>> = { forager: [MEALS], hunter: [MEALS, 'hide'], fisher: [MEALS, 'oil'], builder: [] };
function next(w: World, p: Person): Plan | null {
  if (!CLOSED.goes && w.away !== null) return null;
  const trip = p.trip ? w.trips[p.trip] : null; if (trip && !(p.stays && (trip.stage === 'meet' || trip.stage === 'there'))) return null;
  const t = w.towns[homeOf(p)]; const S = t && w.things[t.store]; if (!S || p.land !== t.land || S.land !== t.land || p.hunger >= 3 || p.pulls || p.down !== null || !others.life.met(w) || (p.squad && w.squads[p.squad]?.order.do !== 'camp')) return null;
  const past = (w.t + HOUR) % DAY; const dark = isDark(w.t); const extra = p.trait === 'hardy' && !p.worn ? EXTRA[others.traits.level(w, p.id) - 1] : 0; const until = 13 * HOUR + (dark ? extra : 0); if (dark) { const stay = overWater(w, p, S); if (stay) return stay; if (past < 13 * HOUR || past >= until) return null; }
  if (past < 10 && num(p.id) % 16 && isNear(w, p.land)) return null; // they get up one after another: `hands` sees to it
  const { land } = p; const here = isNear(w, land); const c = placeOf(w, p); const side = sideOf(w, land, c); const grown = isGrown(w, p); if (!grown && dayOf(w.t) - p.born < 96) return null;
  /* a far land lives its hour in one go, by the clock of its beginning: the hour in hand counts as gone, or what is begun last would end in the dark */
  const by = apart2(c, S.at) <= ABOUT && side === sideOf(w, land, S.at); // whoever is about the store is reckoned to stand at it: they all get the same answer
  const n = eatsOf(w, t.id); const weak = !grown || p.health <= 6; const sought = n < FEW ? [] : soughtIn(w, land);
  const tops = n < FEW ? 0 : topsOf(w, p, t, n); const told = !!w.rules.jobs && grown && others.jobs.asked(w, p.id); const none = !told && nothingFor(w, p, sought, num(t.id), tops, grown, weak); if (none && !loads(p.load) && (apart2(c, S.at) <= 4 || !atHand(w, t, S, c))) return null; // the same answer as the one before them, and nothing at their feet
  const ix = claimsOf(w, land); const end = w.t - past + until - (here ? 0 : HOUR) - (by ? 85 : 0);
  const a: Ask = { w, p, t, S, c, o: by ? S.at : c, land, grown, weak, side, ix, by, sought, tops, asks: null, all: null, lies: null, end, n, job: w.rules.jobs ? others.jobs.jobOf(w, p.id) : null, home: costTo(w, land, S.at), minds: others.boar.minds, held: null, have: {}, told };
  if (!loads(p.load) && grown) { const l = homeward(a, false); if (l) return l; } if (home(a, c) >= NONE) return null; if (sideOf(w, land, S.at) !== side) return grown && !loads(p.load) ? homeward(a, true) : null; if (!loads(p.load) && forHands(a)) return null;
  return some(a, none) ?? (grown && !loads(p.load) ? homeward(a, true) : null);
}
/** Does something of the town's lie at their feet? */
const atHand = (w: World, t: Town, S: Thing, c: Cell): boolean => { for (const x of thingsOf(w, t.land, 'hands/heap')) if (x.town === t.id && !x.trip && apart2(x.at, c) <= FEET && apart2(x.at, S.at) > 4) return true; return false; };
/* What nobody found is not looked for again, by those like them or, of one line of the list, by anybody: for the hour a far land lives in one go, and near for a few seconds. `soughtIn` keeps the numbers, in the world. */
const FEW = 24; // people: in a small town each looks for themselves, since the next may find what this one has just made ready
const PACKED = 18; const HAUL = 20; const WAY = 21; const YARDS = 22; const SOON = 23; const FIRST = 24; const FOURTH = 25; const REST = 26; // the goods come before, by their place in GOODS
const noOf = (town: number, tops: number, q: number): number => -((town * 32 + tops) * 32 + q);
/** What others cannot do and they can: the jobs they are a master of, and whether the yard is theirs. Such a person looks for themselves at what is asked for, and what they find nothing of nobody else would. */
const topsOf = (w: World, p: Person, t: Town, n: number): number => { if (!w.rules.jobs) return 0; let k = 0; for (const j of JOBS) if ((p.practice[j] ?? 0) > 0) k = k * 2 + (others.jobs.level(w, p.id, j) === 2 ? 1 : 0); else k *= 2; return k * 2 + (ofYard(w, p, t, n) ? 1 : 0); };
const HUNT = 2400; // ticks for one deer where nobody sees it
const JOBS: readonly Job[] = ['forager', 'hunter', 'fisher', 'builder'];
const lineNo = (a: Ask, q: number): number => noOf(num(a.t.id), q >= YARDS && q <= FOURTH ? a.tops : 0, q);
const gone = (a: Ask, q: number): boolean => a.sought.includes(lineNo(a, q)) && (a.by || q !== 0); // further off there may be a tree by them
/** Nothing found: for them, and for all who can do no more than they can. */
const note = (a: Ask, q: number): void => { a.sought.push(noOf(num(a.t.id), a.tops, q)); if (a.tops) a.sought.push(noOf(num(a.t.id), 0, q)); };
/** One line of the list. What somebody grown and well finds nothing of from the store nobody else there does. */
function line<T>(a: Ask, q: number, look: () => T | null): T | null { if (gone(a, q)) return null; const r = look(); if (r === null && a.by && a.grown && !a.weak && !(q >= SOON && q <= FOURTH && builds(a))) note(a, q); return r; }
/** Where a house is being built whoever has just done something may have made work ready for the next one: what is asked for there is looked at each time. */
const builds = (a: Ask): boolean => thingsOf(a.w, a.land, 'homes/site').some((x) => x.town === a.t.id);
/* Whoever has been down the whole list for nothing speaks for others: somebody who can mend for everybody, any other grown one in health for all who cannot, the weak for the weak and a child for children. Whoever carries more than two loads is choosier about hauling, and speaks for their like. */
const MENDER = 27; const ANYBODY = 28; const WEAK = 29; const CHILD = 30; const LADEN = 31; const BOTH = 19; // a mender with a pack

const speaksFor = (w: World, p: Person, grown: boolean, weak: boolean): number => (!grown ? CHILD : weak ? WEAK : w.rules.jobs && others.jobs.level(w, p.id, 'builder') > 0 ? (bears(w, p) > 2 ? BOTH : MENDER) : bears(w, p) > 2 ? LADEN : ANYBODY);
const nothingFor = (w: World, p: Person, sought: readonly number[], town: number, tops: number, grown: boolean, weak: boolean): boolean => { const has = (q: number): boolean => sought.includes(noOf(town, tops, q)); if (has(MENDER)) return true; const me = speaksFor(w, p, grown, weak); return me !== MENDER && (has(me) || (me !== BOTH && has(ANYBODY)) || (me === CHILD && has(WEAK))); };
/** The list, unless somebody has been down it and found nothing. */
function some(a: Ask, none: boolean): Plan | null {
  if (loads(a.p.load)) return bringing(a, lying(a)); if (atHand(a.w, a.t, a.S, a.c)) { const l = atFeet(a, lying(a)); if (l) return l; }
  if (none) return null; const r = listed(a); if (!r && a.by && !builds(a)) note(a, speaksFor(a.w, a.p, a.grown, a.weak)); return r;
}
let turn = 0;
/** Has anything in a store, on the ground or among the promises become another since it was last looked at? */
function fresh(w: World, land: LandId, ix: Claims): boolean {
  const l = w.lands[land]; const { as } = ix; if (ix.moved === moves.all && as[0] === ix.turn && as[1] === w.t) return false; ix.moved = moves.all; let i = 0; let yes = ix.slice !== w.slices.work; ix.slice = w.slices.work; const lie = thingsOf(w, land); if (ix.things !== lie) { ix.things = lie; yes = true; } let any = false; const see = (n: number): void => { if (as[i] !== n) { as[i] = n; yes = true; } i++; };
  see(ix.turn); see(w.t); see(l.stamp); see(l.felled.length); see(moves.sets); for (const x of thingsOf(w, land, 'homes/barrel')) see(x.holds?.water ?? 0); see(-1); const all = yes; let n = 0; for (const x of townsOf(ix, w, land)) { yes = false; const h = w.things[x.store]?.holds; see(w.things[x.store]?.at ?? -1); see(eatsOf(w, x.id)); for (const k of x.keeps) see(k.n * 16 + GOODS.indexOf(k.what)); see(-1); for (const g of GOODS) see(h?.[g] ?? 0); if (yes) { ix.vers[n] = turn++; any = true; } n++; } return all || any;
}
/** The list itself, from the top. */
const over = (a: Ask, g: Good): boolean => have(a, g) >= Math.max(2 * keepOf(a.w, a.t, g), g === 'wood' ? TIMBER : 0);
/** Arms full, on the home ground: to the store with it, and more of the same on the way if there is room. */
function bringing(a: Ask, heaps: readonly Thing[]): Plan | null {
  const { w, p, t, S, c } = a;
  if (p.load.water) { const x = barrelsOf(w, t).find((b) => (b.room ?? 0) > loads(b.holds ?? {})); return x ? plan(a, 'work/water', [go(x.at), { do: 'put', at: x.id, what: 'water', n: p.load.water }]) : null; }
  const g = GOODS.find((k) => p.load[k])!; const line = FEEDS[g] ? MEALS : g; if (room(a, g) > 0 && !over(a, line) && apart2(c, S.at) > 8) { const s = heaps.filter((x) => apart2(x.at, c) <= BESIDE && ALL[line].some((k) => free(a, x, k) > 0)).reduce<Source | null>((b, x) => least(b, fetch(a, x, line, heaps)), null); if (s && fits(a, s.ticks)) return give(a, s); }
  return plan(a, 'work/home', [go(S.at), ...puts(S.id, p.load)]);
}
/** What lies at their feet: nobody leaves behind what they have just cut. */
function atFeet(a: Ask, heaps: readonly Thing[]): Plan | null {
  const { w, t, S, c, grown } = a; if (!heaps.some((x) => apart2(x.at, c) <= FEET && apart2(x.at, S.at) > 4)) return null;
  const hold = holds(a); const feet = heaps.filter((x) => apart2(x.at, c) <= FEET && apart2(x.at, S.at) > 4);
  for (const x of feet) for (const g of GOODS) if (free(a, x, g) > 0 && (grown || FEEDS[g])) { if (g === 'wood' && have(a, 'wood') >= Math.max(FIRE, keepOf(w, t, 'wood')) && hold.some((s) => apart2(s[0], x.at) <= BESIDE)) { const q = onWay(a, [x]); if (q) return q; } if (!over(a, FEEDS[g] ? MEALS : g)) { const s = fetch(a, x, FEEDS[g] ? MEALS : g, heaps); if (s && fits(a, s.ticks)) return give(a, s); } } return null;
}
/** Asked to build, with a house begun, and there is too little to eat for the next morning. */
const hasty = (a: Ask): boolean => a.told && a.job === 'builder' && builds(a) && feeds(a.S.holds ?? {}) < a.n * MEAL;
function listed(a: Ask): Plan | null {
  const { w, t, grown } = a;

  /* what the town is short of */
  const night = isDark(w.t); /* what they drink was drunk at dusk: the next is fetched by daylight */ const lines = linesOf(w, t).filter((k) => k.n > 0 && !(night && k.what === 'water')).map((k, i) => ({ g: k.what, k: k.n, h: have(a, k.what), i })).sort((x, y) => x.h * y.k - y.h * x.k || x.i - y.i); const none = new Set<Good>(); const bring = (g: Good): Plan | null => { if (none.has(g)) return null; const q = line(a, GOODS.indexOf(g), () => (g === 'water' ? (grown ? water(a) : null) : give(a, again(a, g, source(a, g))))); if (!q) none.add(g); return q; }; // what there was none of is not looked for twice
  /* whoever was given a job begins with it as soon as there is work of that sort, and the next morning's food is there */
  if (a.told && feeds(a.S.holds ?? {}) >= a.n * MEAL) { const up = (g: Good): Plan | null => (have(a, g) < 2 * keepOf(w, t, g) ? bring(g) : null); let q: Plan | null = null; for (const k of asked(a)) if ((k.trade === a.job || (a.job === 'builder' && k.id.startsWith('homes/timber-'))) && (q = takeOn(a, k))) return q; q = a.job === 'builder' ? (thingsOf(w, a.land, 'homes/site').some((x) => x.town === t.id && (x.room ?? 0) > loads(x.holds ?? {})) ? (lines.some(({ g, k, h }) => g === 'water' && h * 2 < k) ? bring('water') : null) ?? bring('wood') : null) ?? mend(a) : a.job === 'hunter' ? up('hide') ?? up(MEALS) : a.job === 'fisher' ? up('oil') ?? up(MEALS) : up(MEALS); if (q) return q; }
  if (hasty(a) && !night) { const q = bring(MEALS); if (q) return q; } // too little for the morning: that first, no more of it than is missing, and then the house
  for (const { g, k, h } of lines) if (h * 2 < k && (g === MEALS || g === 'water' || g === 'wood')) { const q = bring(g); if (q) return q; }
  const asks = (q: number, from: number, to: number): Plan | null => (grown ? line(a, q, () => { for (const k of asked(a)) if (k.rank >= from && k.rank < to) { const r = takeOn(a, k); if (r) return r; } return null; }) : null);
  const first0 = asks(FIRST, -99, 4); if (first0) return first0;
  if (lines.length) { const q = gone(a, HAUL) ? null : line(a, bears(w, a.p) === 2 ? HAUL : PACKED, () => haul(a)); if (q) return q; }
  const own = a.job ?? 'forager'; for (const { g, k, h } of lines) if (h < k && (h * 2 < k || FREE.includes(g) || FETCHES[own].includes(g))) { const q = bring(g); if (q) return q; }
  const fourth = asks(FOURTH, 4, 5); if (fourth) return fourth;

  /* their job, up to twice the number */
  const twice = (g: Good): Plan | null => { const k = keepOf(w, t, g); return k > 0 && have(a, g) < 2 * k ? bring(g) : null; }; const timber = (n: number): Plan | null => (grown && have(a, 'wood') < n ? bring('wood') : null); const begun = (): Plan | null => asks(SOON, 5, 99); const way = (): Plan | null => line(a, WAY, () => onWay(a));
  const fire = timber(FIRE); if (fire) return fire;
  const job = a.job === 'builder' ? mend(a) ?? begun() ?? (learns(a) ? yard(a, 0) : null) ?? way() ?? timber(TIMBER) : a.job === 'hunter' ? twice('hide') ?? twice(MEALS) : a.job === 'fisher' ? twice('oil') ?? twice(MEALS) : a.job === 'forager' ? twice(MEALS) ?? twice('wood') : null; if (job) return job;

  /* anything left */
  const more = begun() ?? timber(TIMBER); if (more) return more;
  const s = line(a, REST, () => around(a).reduce<Source | null>((b, x) => { const g = GOODS.find((k) => free(a, x, k) > 0); return g && g !== 'water' && (!b || atLeast(a, x, Math.max(1, room(a, g))) <= b.score) && yields(a, x) ? least(b, fetch(a, x, g, null)) : b; }, null)); if (s && fits(a, s.ticks)) { const x = s.steps.find((q) => q.do === 'take'); return give(a, x?.do === 'take' ? again(a, FEEDS[x.what] ? MEALS : x.what, s, true) : s); } // nothing is left lying about, and what is still at the camp comes home
  const other = way() ?? line(a, YARDS, () => yard(a, asked(a).reduce((n, k) => n + (k.rank > 4 ? count(a.ix, `slot|${k.id}`) : 0), 0))); if (other) return other;
  for (const { g } of lines) { const q = twice(g); if (q) return q; }
  if (grown && a.n >= 8 && have(a, 'withies') < 1 && yokes(a) < Math.floor(a.n / 8)) return bring('withies'); // for a yoke
  return null;
}

/* ---- what can be done from here ---- */
function offersFor(w: World, p: Person): Offer[] {
  if (p.down !== null || !isGrown(w, p)) return []; const { land } = p; const c = placeOf(w, p); const out: Offer[] = [];
  if (p.back === null) { const no = lack(w, p, 'withies', 1) ?? lack(w, p, 'wood', 1); out.push({ act: { kind: 'work/yoke', on: c, need: 400, own: 1 }, say: say('work/yoke-make'), make: 'hands', cost: { wood: 1, withies: 1 }, ...(no ? { whyNot: no } : {}), rank: no ? 9 : 7 }); }
  if (p.pulls) return out; const at = stretchAt(w, p);
  if (at) { const lies = piled(heapsBy(w, at.t, at.s[0])); const n = peopleIn(w, land).filter((q) => q !== p && q.plan?.steps.some((s) => s.do === 'act' && s.act.kind === 'work/way' && s.act.on === at.s[0])).length; const why = n >= HANDS ? say('work/elbows') : !matter(lies) ? say('work/needs-loads', { n: Math.max(lies.wood ?? 0, lies.stone ?? 0) }) : null; out.push({ act: { kind: 'work/way', on: at.s[0], need: STRETCH }, say: say('work/way-lay', { place: at.t.name }), ...(why ? { whyNot: why } : {}), rank: why ? 9 : 6 }); }
  const t = w.towns[homeOf(p)]; const S = t && w.things[t.store]; if (S && t.land === land && apart2(S.at, c) <= YARD && sideOf(w, land, S.at) === sideOf(w, land, c) && gridOf(w, land).ground[c] === '.') out.push({ act: { kind: 'work/yard', on: c, need: 900, own: 1, trade: 'builder' }, say: say('work/yard-more'), rank: 9, ...(feeds(S.holds ?? {}) + feeds(p.load) < eatsOf(w, t.id) * MEAL ? { whyNot: say('work/food-first') } : {}) });
  return out;
}
const ready = (w: World, p: Person, act: Act): boolean => { if (act.kind === 'work/yoke') return !!p.load.wood && !!p.load.withies; if (act.kind !== 'work/way') return true; const theirs = (t: Town | undefined): boolean => !!t && t.land === p.land && inHand(w, t).some((s) => s[0] === act.on); const own = w.towns[homeOf(p)]; const at = theirs(own) ? own : Object.values(w.towns).find(theirs); return !!at && !!matter(piled(heapsBy(w, at, act.on as Cell))); };
function done(w: World, p: Person, act: Act): Effect[] {
  if (act.kind === 'work/yoke') return p.back !== null ? [] : [{ do: 'pay', at: p.id, cost: { wood: 1, withies: 1 }, then: [{ do: 'person', who: p.id, set: { back: 'yoke' } }] }];
  if (act.kind === 'work/way') return typeof act.on === 'number' && apart2(act.on, placeOf(w, p)) <= FEET ? lay(w, p, act.on) : [];
  if (act.kind !== 'work/yard') return []; const t = w.towns[homeOf(p)]; const S = t && w.things[t.store]; if (!S || t.land !== p.land || apart2(S.at, placeOf(w, p)) > YARD) return []; const x = yardOf(w, t);
  return x ? [{ do: 'set', id: x.id, set: { n: { pieces: Number(x.n.pieces) + 1 } } }] : [{ do: 'thing', kind: 'work/yard', land: p.land, at: S.at, more: { town: t.id, n: { pieces: 1 } } }];
}

/* ---- what the panel sends ---- */
/** What a line may be set to at most: the peg stops there. */
export const pegTop = (what: Good, people: number): number => { const n = Math.max(12, people); return Math.min(TOP, what === MEALS ? 16 * n : what === 'water' ? 2 * n : 16 * Math.ceil(n / 3)); };
function entry(w: World, e: PartEntry & { by: string }): Effect[] {
  const d = e.d as { town?: unknown; what?: unknown; n?: unknown; place?: unknown } | null; if (!d || typeof d !== 'object' || typeof d.town !== 'string' || !Object.hasOwn(w.towns, d.town)) return []; const t = w.towns[d.town as TownId]; const s = sliceOf(w);
  if (e.k === 'work/toward') { const to = d.place as PlaceName; if (typeof to !== 'string' || !w.lands[t.land] || !placesOf(w, t).includes(to)) return []; const y: Way = { ...wayOf(w, t.id), to, told: 1 }; return [{ do: 'slice', value: { ...s, way: { ...s.way, [t.id]: { ...y, done: y.done.filter((n) => n !== to) } } } satisfies Slice }]; }
  if (e.k !== 'work/keep') return []; const what = d.what as Good; const n = d.n as number; if (!GOODS.includes(what) || (FEEDS[what] && what !== MEALS) || !Number.isInteger(n) || n < -1 || n > TOP) return []; const by = { ...s.by[t.id] }; if (e.by === 'u0' && by[what] === 1) return []; const now = linesOf(w, t); // in its first hour a town has lines that are not written down yet
  let keeps = now.filter((k) => k.what !== what); if (n < 0) { delete by[what]; keeps = pegged(w, { ...t, keeps }, by); } else { by[what] = e.by === 'u0' ? 2 : 1; if (n > 0) keeps = now.some((k) => k.what === what) ? now.map((k) => (k.what === what ? { what, n } : k)) : [...now, { what, n }].sort((a, b) => GOODS.indexOf(a.what) - GOODS.indexOf(b.what)); }
  return keeps.length > LINES ? [] : [{ do: 'town', id: t.id, set: { keeps } }, { do: 'slice', value: { ...s, by: { ...s.by, [t.id]: by } } satisfies Slice }];
}

/* ---- every hour, and every morning ---- */
const lists = new WeakMap<World['towns'], { n: number; of: Map<LandId, Town[]> }>();
/** The towns of a land, the oldest first. A town is never moved nor taken away, so the list holds until there is one more. */
function townsIn(w: World, land: LandId): readonly Town[] {
  let n = 0; for (const k in w.towns) if (k) n++; let k = lists.get(w.towns); if (!k || k.n !== n) lists.set(w.towns, k = { n, of: new Map() }); let l = k.of.get(land); if (!l || l.some((t) => w.towns[t.id] !== t)) k.of.set(land, l = Object.values(w.towns).filter((t) => t.land === land).sort((a, b) => num(a.id) - num(b.id))); return l;
}
/** The same, looked up again only when something new has come into the world. */
const townsOf = (ix: Claims, w: World, land: LandId): readonly Town[] => { if (ix.towns && ix.next === w.next) return ix.towns; ix.next = w.next; return ix.towns = townsIn(w, land); };
function hour(w: World, land: LandId): Effect[] {
  if (!CLOSED.goes && w.away !== null) return []; const out: Effect[] = []; const s = sliceOf(w); const did: Slice['did'] = {}; let way = s.way; const towns = townsIn(w, land).filter((t) => eatsOf(w, t.id) > 0); if (!towns.length) return out;
  for (const p of peopleIn(w, land)) if (!p.by && p.plan?.from === 'work') { const n = did[homeOf(p)] ??= { ...s.did[homeOf(p)] }; n[p.plan.why.key] = (n[p.plan.why.key] ?? 0) + 1; }
  /* whoever was asked to build and went for food first lets it be once there is enough: their own work keeps what is done of it */
  if (w.rules.jobs && !isDark(w.t) && hourOf(w.t) < 17) for (const t of towns) { const S = w.things[t.store]; if (feeds(S?.holds ?? {}) < eatsOf(w, t.id) * MEAL || !thingsOf(w, land, 'homes/site').some((x) => x.town === t.id && x.holds?.wood)) continue; for (const p of peopleIn(w, land)) if (!p.by && homeOf(p) === t.id && p.plan?.from === 'work' && p.plan.trade && p.plan.trade !== 'builder' && others.jobs.asked(w, p.id) && others.jobs.jobOf(w, p.id) === 'builder') { const s0 = p.plan.steps[0]; if (s0.do === 'go' || (s0.do === 'act' && s0.act.own)) out.push({ do: 'plan', who: p.id, plan: null }); } }
  /* at dusk they leave shared work half done, near the store as well: `night` only calls in who is far off. The torch it has them tie first stays in the plan */
  if (hourOf(w.t) === 19) for (const p of peopleIn(w, land)) { if (p.by || p.plan?.from !== 'work') continue; const k = p.plan.steps.findIndex((x) => x.do === 'act' && !x.act.own); if (k < 0) continue; const rest = p.plan.steps.slice(0, k); const S = w.things[w.towns[homeOf(p)]?.store]; const idle = rest.every((x) => x.do === 'act' && x.act.kind === 'night/sticks') && !!S && apart2(placeOf(w, p), S.at) <= NEAR; /* no torch for a few steps home */ out.push({ do: 'plan', who: p.id, plan: idle ? null : { ...p.plan, steps: rest } }); }
  /* the store was emptied before they came to it: nobody walks to another town to bring nothing */
  for (const p of peopleIn(w, land)) if (!p.by && p.plan?.slot?.startsWith('haul/') && !loads(p.load) && p.plan.steps.some((x) => x.do === 'put') && !p.plan.steps.some((x) => x.do === 'take')) out.push({ do: 'plan', who: p.id, plan: null });
  for (const t of towns) {
    if (!t.keeps.length && !s.by[t.id]) out.push({ do: 'town', id: t.id, set: { keeps: pegged(w, t) } });
    const y0 = wayOf(w, t.id); if (others.life.met(w)) { const [y, more] = onward(w, t, y0, isNear(w, land) || hourOf(w.t) === 1); out.push(...more); if (y !== y0) way = { ...way, [t.id]: y }; }
  }
  if (Object.keys(did).length || way !== s.way) out.push({ do: 'slice', value: { ...s, did: { ...s.did, ...did }, way } satisfies Slice }); return out;
}
/** What a town's hours went on, in the words of `words.ts`. Whatever another part asked for is told as that part's. */
const TOLD: Readonly<Record<string, string>> = { heap: 'heap', home: 'heap', fell: 'fell', gather: 'gather', line: 'line', snare: 'snare', hunt: 'hunt', water: 'water', withies: 'withies', haul: 'haul', 'haul-for': 'haul', back: 'haul', 'back-empty': 'haul', way: 'way', 'way-load': 'way', yard: 'yard', mend: 'mend' };
const reason = (key: string): string => { const [q, k] = key.split('/'); return q === 'work' ? TOLD[k] ?? 'gear' : q === 'homes' ? 'build' : q === 'river' ? 'river' : 'other'; };
function dawn(w: World, land: LandId): Effect[] {
  if (!CLOSED.goes && w.away !== null) return [];
  const out: Effect[] = []; const s = sliceOf(w); const did = { ...s.did }; const line = { ...s.line }; let news = false;
  for (const t of townsIn(w, land)) {
    if (!eatsOf(w, t.id)) continue; const keeps = pegged(w, t, s.by[t.id]); if (!same(keeps, t.keeps)) out.push({ do: 'town', id: t.id, set: { keeps } });
    const sum: Record<string, number> = {}; for (const k in s.did[t.id] ?? {}) sum[reason(k)] = (sum[reason(k)] ?? 0) + s.did[t.id][k]; let best = ''; for (const k of Object.keys(sum).sort()) if (!best || sum[k] > sum[best]) best = k; if (!best) continue;
    let low: { what: Good; n: number; of: number } | null = null; for (const { what, n } of keeps) { if (what === 'water' || !n || !brought(w, t, what)) continue; const has = heldOf(w, t.id, what); if (has < n && (!low || has * low.of < (low.of - low.n) * n)) low = { what, n: n - has, of: n }; } // the barrel was drunk dry last evening, as it should be
    line[t.id] = low ? say(`work/day-${best}-short`, { ...low, what: low.what === MEALS ? 'meals' : low.what }) : say(`work/day-${best}`); delete did[t.id]; news = true; out.push({ do: 'news', weight: 1, who: [], at: t.at, land, say: line[t.id] });
  }
  if (news) out.push({ do: 'slice', value: { ...s, did, line } satisfies Slice }); return out;
}

export const part: Part = {
  name: 'work', version: 1, text, things: { yard: { label: 'Yard' }, road: { label: 'Big road' } },
  offers: offersFor, ready, done, entry, next, hour, dawn,
};
export const offers = { lacks: (w: World, town: TownId): Goods => against(w, town, -1), spare: (w: World, town: TownId): Goods => against(w, town, 1) };
export { stretches, placesOf, lengthTo, overRiver };

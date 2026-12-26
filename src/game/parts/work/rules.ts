/* A town is told what to keep, and its people see to it. Nobody is sent by name: everybody goes down the same list by themselves.
 * What it has is in all of its baskets and stores together, and each of them goes to the nearest that has something or has room for it. What fits nowhere is not gathered. A camp without a store only builds here what somebody has marked: what each needs for the day `hands` sees to. */

import {
  DAY, FEEDS, GOODS, HIGH, HOUR, MEAL, PART_NAMES, ROOM, SIZE, WIDE,
  type Act, type Cell, type Effect, type Good, type Goods, type Job, type Keep, type Kind, type LandId, type Offer, type Part, type PartEntry, type Person, type Plan, type Say, type Step, type Survey, type Task, type Thing, type ThingId, type Tool, type Town, type TownId, type World, TRADES, WORTH,
} from '../../types.ts';
import { EDIBLE, apart2, bears, borne, cellsOf, cost, costTo, dayOf, feeds, field, filled, fills, fitsIn, gridOf, hasLoad, headsOf, heartOf, holdsYet, hourOf, isDark, isGrown, isNear, loads, moves, nearFirst, openAt, peopleIn, peopleOf, placeOf, reach, shelvesBy, shelvesOf, sideOf, soughtIn, stand, steered, stock, storesOf, thingsOf, type Shelves, lateOf } from '../../core.ts';
import { armed, fuelOf, has, isLight, lack } from '../../having.ts';
import { BUILDS, KEEP, builtOf, forgeTakes, isDown, isLine } from '../../building.ts';
import { offers as others } from '../../offers.ts';
import { PARTS } from '../all.ts';
import { besides, claimsOf, coming, coming as pending, count, due, fellers, pickers, taking, type Claims, type Traffic } from './claims.ts';
import { sliceOf, type Slice } from './slice.ts';
import { text } from './words.ts';

export { sliceOf } from './slice.ts';
export const MEALS: Good = 'food'; // the line of a keep that counts whatever can be eaten, in meals
const LINES = 6; const TOP = 2000; // lines in a town's keeps; the most one can say
const FIRE = 8; const TIMBER = 24; // wood for the fires of a night and a morning; wood laid in when nothing else is short
const NEAR = 196; const BESIDE = 72; const FEET = 11; // squared cells: by the store, 14; as good as on the way, 8.5; at their feet, 3.4
const YARD = 64; // squared cells: a yard is within 8 of its store
const ABOUT = 100; // squared cells: about the store, 10
const BESTS = 8; // so many of each kind of source are looked at, the nearest to the store first
const TWIGS = 4; // sticks that come off a bush in one go

const num = (id: string): number => Number(id.slice(1));
export const homeOf = (p: Person): TownId => p.stays ?? p.town;
const say = (key: Say['key'], w?: Say['with']): Say => (w ? { key, with: w } : { key });
const worth = (g: Good): number => FEEDS[g] ?? MEAL; // what a piece counts for: of food its portions
const ALL: Readonly<Record<Good, readonly Good[]>> = Object.fromEntries(GOODS.map((g) => [g, g === MEALS ? [...EDIBLE].reverse() : [g]])) as unknown as Record<Good, readonly Good[]>; // what fills a line, what feeds most first
const nameOf = (t: Town): string => t.name || 'the camp';

/* ---- what is kept ---- */
const SMALL = 40; // room: a town with less has baskets alone
const ENDLESS = 1e9; // the room of a store from an older game
const roomOf = (l: Shelves): number => Math.min(l.room, ENDLESS);
/** What `n` people want of each good, as long as nobody says otherwise. With no store nothing is kept. Baskets hold food first, then sticks and a little stone: together that leaves a fifth of them free, for tools and for what is on its way out again. A store of wood holds the numbers of a town, or a smaller share of each where they would leave less than about a seventh of it free. */
function wants(n: number, room: number, casks: boolean): Partial<Record<Good, number>> {
  if (!room || !n) return {}; const water = casks ? { water: n } : {}; if (room < SMALL) return { [MEALS]: Math.min(3 * n, Math.floor(room / 2)), withies: Math.floor((room * 4) / 5), stone: Math.floor(room / 5), ...water };
  const l: Partial<Record<Good, number>> = { [MEALS]: 3 * n, wood: Math.ceil((2 * n) / 3), hide: Math.ceil(n / 8), oil: Math.ceil(n / 8) }; const all = takesUp(l); if (all * 20 > room * 17) for (const g of Object.keys(l) as Good[]) l[g] = Math.max(1, Math.floor((l[g]! * room * 17) / (all * 20))); return { ...l, ...water };
}
/** The room of so much of each: a meal is a piece of food. Water stands in barrels. */
const takesUp = (l: Partial<Record<Good, number>>): number => { let s = 0; for (const g in l) if (g !== 'water') s += l[g as Good]! * SIZE[g as Good]; return s; };
export const eatsOf = (w: Readonly<World>, town: TownId): number => headsOf(w as World, town);
/** The lines again by how many live there and what there is to keep it in: those somebody has set stay as they are. */
function pegged(w: World, t: Town, by: Slice['by'][TownId] = {}): Keep[] {
  const n = wants(eatsOf(w, t.id), roomOf(shelvesOf(w, t.id)), barrelsOf(w, t).length > 0); const out = t.keeps.filter((k) => by[k.what]).map((k) => ({ ...k }));
  for (const g of Object.keys(n) as Good[]) if (!by[g] && out.length < LINES) out.push({ what: g, n: n[g]! }); return out.sort((a, b) => GOODS.indexOf(a.what) - GOODS.indexOf(b.what));
}
/** Its numbers, or what they will be when its first hour is over. */
export const linesOf = (w: Readonly<World>, t: Town): readonly Keep[] => { if (t.keeps.length || sliceOf(w).by[t.id]) return t.keeps; const l0 = shelvesOf(w as World, t.id); if (!l0.all.length) return NO_LINES; const n = eatsOf(w, t.id); const room = roomOf(l0); const casks = barrelsOf(w as World, t).length > 0; const k = first.get(t); if (k && k.n === n && k.room === room && k.casks === casks) return k.l; const l = pegged(w as World, t); first.set(t, { n, room, casks, l }); return l; };
const first = new WeakMap<Town, { n: number; room: number; casks: boolean; l: readonly Keep[] }>(); const NO_LINES: readonly Keep[] = []; // by how many live there and what they have
const same = (a: readonly Keep[], b: readonly Keep[]): boolean => a.length === b.length && a.every((k, i) => k.what === b[i].what && k.n === b[i].n);
const barrelsOf = (w: World, t: Town): Thing[] => thingsOf(w, t.land, 'homes/barrel').filter((x) => x.town === t.id);
/** What a town has of a line in all of its stores: pieces, or meals; water is in its barrels. */
export function heldOf(w: Readonly<World>, town: TownId, what: Good): number {
  const t = w.towns[town]; if (!t) return 0; let n = 0; if (what === 'water') { for (const x of barrelsOf(w as World, t)) n += x.holds?.water ?? 0; return n; }
  const has = stock(w as World, town); return what === MEALS ? Math.floor(feeds(has) / MEAL) : has[what] ?? 0;
}
const keepOf = (w: World, t: Town, g: Good): number => linesOf(w, t).find((k) => k.what === g)?.n ?? 0;
const against = (w: World, town: TownId, sign: 1 | -1): Goods => { const out: Goods = {}; const t = w.towns[town]; if (t) for (const g of GOODS) { if (FEEDS[g] && g !== MEALS) continue; const has = heldOf(w, town, g); const keep = keepOf(w, t, g); const n = sign < 0 ? keep - has : g === MEALS ? Math.min(has - keep, has - 2 * eatsOf(w, town)) : has - keep; if (n > 0) out[g] = n; } return out; };

/** Can anybody bring it by themselves: by hand, or in a world without `trade` from another town that has some? */
export function brought(w: Readonly<World>, t: Town, g: Good): boolean {
  if (g === MEALS || g === 'water' || g === 'wood' || g === 'withies' || g === 'stone') return true; const W = w as World; if (g === 'hide' && (thingsOf(W, t.land, 'jobs/run').length || thingsOf(W, t.land, 'deer/deer').length)) return true; if (g === 'oil' && thingsOf(W, t.land, 'jobs/reach').length) return true;
  if (g === 'iron' && others.iron.rocks(W, t.land).some((x) => sideOf(W, t.land, x.at) === sideOf(W, t.land, t.at))) return true;
  return (!w.rules.trade && Object.values(w.towns).some((x) => x.id !== t.id && x.land === t.land && heldOf(w, x.id, g) > 0)) || thingsOf(W, t.land, 'hands/heap').some((x) => x.town === t.id && !!x.holds?.[g]);
}

/* ---- the ground about a store ---- */
interface Ground { stamp: number; near: boolean; felled: number; next: number; trees: Survey['trees'] | null; cells: Cell[] | null; banks: Cell[] | null }
const grounds = new WeakMap<Survey, Map<Cell, Ground>>();
/** What the land has about a cell, as the crow flies and whatever is built: looked up once. */
interface About { trees: Survey['trees']; cells: Cell[]; banks: Cell[]; grass: Cell[] }
const abouts = new WeakMap<Survey, Map<Cell, About>>();
const apart = (l: readonly Cell[], gap: number, n: number): Cell[] => { // whatever is too close to one that was taken is marked, so that nobody asks each of them
  const out: Cell[] = []; const shut = new Uint8Array(WIDE * HIGH); let r = 0; while (r * r < gap) r++; for (const c of l) if (!shut[c]) { out.push(c); if (out.length === n) break; const u = c % WIDE; const v = Math.floor(c / WIDE); for (let dv = -r; dv <= r; dv++) for (let du = -r; du <= r; du++) if (du * du + dv * dv < gap && u + du >= 0 && u + du < WIDE && v + dv >= 0 && v + dv < HIGH) shut[c + dv * WIDE + du] = 1; } return out;
};
/** The same of a whole bank, in no order: a town after another begins from it. */
interface Bank { trunks: Cell[]; by: Map<Cell, Survey['trees']>; wood: Cell[]; banks: Cell[]; grass: Cell[] }
const sides = new WeakMap<Survey, Record<'h' | 'f', Bank>>();
function bankOf(w: World, land: LandId, side: 'h' | 'f'): Bank {
  const s = w.lands[land].survey; const had = sides.get(s); if (had) return had[side]; const na = s.places.narrows; const g = gridOf(w, land).ground; const none = (): Bank => ({ wood: [], banks: [], grass: [], trunks: [], by: new Map() }); const m = { h: none(), f: none() }; sides.set(s, m); // both at once
  for (const t of s.trees) { const [, c, tall] = t; if (tall && na !== undefined && apart2(c, na) <= 11) continue; const k = m[sideOf(w, land, c)]; const l = k.by.get(c); if (l) l.push(t); else { k.by.set(c, [t]); k.trunks.push(c); } }
  for (const k of [m.h, m.f]) { k.trunks.sort((x, y) => x - y); for (const l of k.by.values()) if (l.length > 1) l.sort((x, y) => x[0] - y[0]); }
  const wet = new Uint8Array(g.length); for (let c = 0; c < g.length; c++) if (g[c] === '~' || g[c] === ':' || g[c] === '=') { const u = c % WIDE; for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) if (du * du + dv * dv <= 4 && u + du >= 0 && u + du < WIDE) wet[c + dv * WIDE + du] = 1; } // out of the land is written nowhere
  for (let c = 0; c < g.length; c++) { if (g[c] !== '.' && g[c] !== 'w') continue; const k = m[sideOf(w, land, c)]; (g[c] === 'w' ? k.wood : k.grass).push(c); if (wet[c]) k.banks.push(c); } return m[side];
}
function aboutOf(w: World, land: LandId, at: Cell): About {
  const s = w.lands[land].survey; let m = abouts.get(s); if (!m) abouts.set(s, m = new Map()); const old = m.get(at); if (old) return old; const all = bankOf(w, land, sideOf(w, land, at));
  const trees: Survey['trees'] = []; for (const c of nearFirst(all.trunks, at)) for (const t of all.by.get(c)!) trees.push(t);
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
function nearestOf(w: World, land: LandId, at: Cell, l: readonly Cell[], n: number): Cell[] { const walked = farOff(w, land, at); const k = new Map<Cell, number>(); for (const c of l) if (openAt(w, land, c) > 0) { const d = walked(c); if (d < TOO_FAR) k.set(c, d); } return l.filter((c) => k.has(c)).sort((x, y) => k.get(x)! - k.get(y)! || x - y).slice(0, n); }
const cellsBy = (w: World, land: LandId, at: Cell): readonly Cell[] => groundOf(w, land, at).cells ??= nearestOf(w, land, at, aboutOf(w, land, at).cells, 64);
const banksBy = (w: World, land: LandId, at: Cell): readonly Cell[] => groundOf(w, land, at).banks ??= nearestOf(w, land, at, aboutOf(w, land, at).banks, 8);
function treesBy(w: World, land: LandId, at: Cell): Survey['trees'] {
  const k = groundOf(w, land, at); const { felled } = w.lands[land]; if (k.trees && k.felled === felled.length) return k.trees; const all = aboutOf(w, land, at).trees; const walked = farOff(w, land, at); const down = downOf(felled); const first = (x: Survey['trees'][number], y: Survey['trees'][number]): number => walked(x[1]) - walked(y[1]) || x[1] - y[1] || x[0] - y[0];
  const more = (into0: Survey['trees'], i: number): number => { for (; i < all.length && into0.length < MANY; i++) { const t = all[i]; if (!down.has(t[0]) && apart2(stand(w, land, t[1]), t[1]) <= 5 && walked(t[1]) < TOO_FAR) into0.push(t); } return i; };
  if (k.trees && k.felled < felled.length) { const { trees } = k; for (let i = k.felled; i < felled.length; i++) { const n = trees.findIndex((t) => t[0] === felled[i]); if (n >= 0) trees.splice(n, 1); } const had = trees.length; k.next = more(trees, k.next); for (const t of trees.splice(had)) { let i = trees.length; while (i > 0 && first(trees[i - 1], t) > 0) i--; trees.splice(i, 0, t); } } // only trees have fallen: they are out, and as many come in from further on
  else { k.trees = []; k.next = more(k.trees, 0); const by = new Map<Cell, number>(); for (const t of k.trees) if (!by.has(t[1])) by.set(t[1], walked(t[1])); /* each walk is looked up once */ k.trees.sort((x, y) => by.get(x[1])! - by.get(y[1])! || x[1] - y[1] || x[0] - y[0]); } k.felled = felled.length; return k.trees;
}

/* ---- somebody who asks ---- */
interface Ask { w: World; p: Person; t: Town; at: Cell; stores: readonly Thing[]; shelf: Shelves; deals: Deal[] | null; rooms: number[] | null; c: Cell; o: Cell; land: LandId; grown: boolean; weak: boolean; side: 'h' | 'f'; ix: Claims; by: boolean; sought: number[]; tops: number; mark: number; kept: boolean; asks: Task[] | null; lies: Thing[] | null; free: Survey['trees'] | null; end: number; n: number; job: Job | null; home: (c: Cell) => number; minds: (w: World, land: LandId, c: Cell) => boolean; told: boolean; have: Partial<Record<Good, number>>; lack: Partial<Record<Good, number>>; most: Partial<Record<Good, number>>; more: Partial<Record<Good, number>>; space: Partial<Record<Good, number>>; open: number[] | null; lines: readonly Keep[] | null; sites: readonly Thing[] | null; much: number; lie: number } // `at`: the middle of the town; `stores`: those on this bank; `shelf`: the same as one; `rooms`: what is left of each when all that is on its way is in it; `much`: the room of all of those; `have`, `lack`, `most`, `more` and `space`: what was worked out for a good once stays for this one answer; `lie`: the room of what lies about and is to be brought in, -1 until somebody asks
/** `load`: what they have in the arms at the end of it, by `end`. The way to the stores with that is only looked for once this is what they do. */
interface Source { key: string; score: number; steps: Step[]; ticks: number; why: Kind; slot: string; trade?: Job; load?: Goods; end: Cell }
const STRAIGHT = 643; const SLANT = 266; // hundredths of a tick over one cell, and what a slant is more
const bird = (a: Cell, b: Cell): number => { const du = Math.abs((a % WIDE) - (b % WIDE)); const dv = Math.abs(Math.floor(a / WIDE) - Math.floor(b / WIDE)); return Math.max(du, dv) * STRAIGHT + Math.min(du, dv) * SLANT; };
const home = (a: Ask, c: Cell): number => a.home(c); const NONE = 1e9; // no way there
/** From one cell to another, near enough: walks are only ever looked up from the middle of the town. Never less than as the crow flies, never more than by way of that. */
const walk = (a: Ask, from: Cell, to: Cell): number => { if (apart2(from, a.at) <= 4) return home(a, to); if (apart2(to, a.at) <= 4) return home(a, from); const x = home(a, from); const y = home(a, to); return Math.min(x + y, Math.max(Math.abs(x - y), Math.floor((bird(from, to) * 11) / 10))); };
const pegs = (a: Ask): readonly Keep[] => a.lines ??= linesOf(a.w, a.t); // asked once for each answer
const at75 = (k: number): number => Math.floor(k / 75);
const fits = (a: Ask, ticks: number): boolean => a.w.t + ticks <= a.end;
const allowed = (a: Ask, c: Cell): boolean => (!a.weak || apart2(c, a.at) <= NEAR) && !a.minds(a.w, a.land, c);
const room = (a: Ask, g: Good): number => holdsYet(a.w, a.p, g);
const bare = (act: Act): Act => { const { trade: _, ...rest } = act; void _; return rest; }; // the plan says it for all of its steps
const plan = (a: Ask, why: Say | Kind, steps: Step[], slot?: string, trade?: Job): Plan => ({ from: 'work', why: typeof why === 'string' ? say(why) : why, steps: trade ? steps.map((s) => (s.do === 'act' && s.act.trade === trade ? { do: 'act', act: bare(s.act) } : s)) : steps, gone: 0, start: a.c, ...(slot ? { slot } : {}), ...(trade ? { trade } : {}) });
const go = (to: Cell): Step => ({ do: 'go', to });
/** Of the stores those that something is promised of: what will come and what will be taken. */
interface Deal { S: Thing; come: Goods | undefined; take: Goods | undefined }
function deals(a: Ask): Deal[] { if (a.deals) return a.deals; const l: Deal[] = []; for (const S of a.stores) { const come = a.ix.come.get(S.id); const take = a.ix.take.get(S.id); if (come || take) l.push({ S, come, take }); } return a.deals = l; }
/** What they have of a line, with what is on its way and without what will be taken. */
function have(a: Ask, g: Good): number {
  const old = a.have[g]; if (old !== undefined) return old; const { w, t, ix } = a; let n = 0;
  if (g === 'water') { for (const x of barrelsOf(w, t)) n += (x.holds?.water ?? 0) + coming(ix, x.id, g); }
  else { for (const k of ALL[g]) { let m = coming(ix, t.id, k) - taking(ix, t.id, k); m += a.shelf.sum[k] ?? 0; for (const { S, come, take } of deals(a)) { const d = (come?.[k] ?? 0) - (take?.[k] ?? 0); if (d) { const h = S.holds?.[k] ?? 0; m += Math.max(-h, d); } } n += Math.max(0, m) * (g === MEALS ? worth(k) : 1); } if (g === MEALS) n = Math.floor(n / MEAL); }
  return a.have[g] = n;
}
const free = (a: Ask, x: Thing, g: Good): number => (a.grown || isLight(g) ? (x.holds?.[g] ?? 0) - taking(a.ix, x.id, g) : 0); // a child takes up nothing heavy
/** The nearest store with so much of it that nobody else is out for. */
function from(a: Ask, c: Cell, g: Good, n = 1): Thing | null { if ((a.shelf.sum[g] ?? 0) < n) return null; let best: Thing | null = null; for (const x of a.stores) if (free(a, x, g) >= n && (!best || apart2(x.at, c) < apart2(best.at, c))) best = x; return best; }

/* ---- room ---- */
/** What is left of a store when all that is on its way there is in it. */
const roomIn = (ix: Claims, x: Thing): number => (x.room === undefined ? ENDLESS : x.room - filled(x) - due(ix, x.id));
const rooms = (a: Ask): readonly number[] => a.rooms ??= a.stores.map((x, i) => (x.room === undefined ? ENDLESS : a.shelf.left[i] - due(a.ix, x.id)));
/** So many pieces of it still go in anywhere, with what everybody else brings. */
function space(a: Ask, g: Good): number { const old = a.space[g]; if (old !== undefined) return old; a.open ??= rooms(a).map((n) => Math.max(0, n)); let n = 0; for (const x of a.open) n += Math.floor(x / SIZE[g]); return a.space[g] = Math.max(0, n - Math.ceil(due(a.ix, a.t.id) / SIZE[g])); }
/** What is being built for the town on this bank, and how many pieces of a good each still lacks with what is on its way. */
const sitesOf = (a: Ask): readonly Thing[] => {
  if (a.sites) return a.sites; const { w, land, t, at, side } = a; const all = others.homes.atWork(w, t.id); if (!all.length) return a.sites = NOTHINGS; const { stamp } = w.lands[land]; let k = marks.get(t); // which of them can be got to is the same until a way opens or shuts
  if (!k || k.all !== all || k.stamp !== stamp || k.at !== at || k.side !== side) marks.set(t, k = { all, stamp, at, side, l: all.filter((x) => (sideOf(w, land, x.at) === side || (sideOf(w, land, at) === side && others.homes.dryWay(w, land, at, x.at))) && reach(w, land, x.at, at)) }); return a.sites = k.l.filter((x) => !a.minds(w, land, x.at));
};
const marks = new WeakMap<Town, { all: readonly Thing[]; stamp: number; at: Cell; side: 'h' | 'f'; l: readonly Thing[] }>();
const short = (a: Ask, x: Thing, g: Good): number => (BUILDS[builtOf(x)].of === g && !isDown(x) ? Math.max(0, fitsIn(x, g) - coming(a.ix, x.id, g)) : 0);
const lacked = (a: Ask, g: Good): number => { const old = a.lack[g]; if (old !== undefined) return old; let n = 0; for (const x of sitesOf(a)) n += short(a, x, g); return a.lack[g] = n; };
/** So many pieces are wanted somewhere: nobody gathers one more. What lies about already comes first. */
const wanted = (a: Ask, g: Good): number => lacked(a, g) + (a.much >= ENDLESS ? ENDLESS : Math.max(0, space(a, g) - Math.ceil(strewn(a) / SIZE[g])));
/** Of what lies about they bring in as much as the town keeps of it, and more only while a fifth of the room is left over: or a pile of stones would push out the food. */
function brings(a: Ask, g: Good): number { if (a.much >= ENDLESS) return ENDLESS; const old = a.more[g]; if (old !== undefined) return old; const more = upTo(a, FEEDS[g] ? MEALS : g) - have(a, FEEDS[g] ? MEALS : g); const fifth = a.much / 5; return a.more[g] = Math.min(space(a, g), Math.max(more, Math.floor((a.much < SMALL ? fifth - have(a, g) * SIZE[g] : space(a, g) * SIZE[g] - fifth) / SIZE[g]), 0)); }
function strewn(a: Ask): number { if (a.lie >= 0) return a.lie; const sum: Goods = {}; for (const x of lying(a)) for (const g of PUTS) if (x.holds![g]) sum[g] = (sum[g] ?? 0) + Math.max(0, free(a, x, g)); let n = 0; for (const g in sum) n += Math.min(sum[g as Good]!, brings(a, g as Good)) * SIZE[g as Good]; return a.lie = n; }
const PUTS: readonly Good[] = [...ALL[MEALS], ...GOODS.filter((g) => !FEEDS[g] && g !== 'water')]; // food first
/** With what is in the arms to where it goes: what is being built and lacks it, then the stores, the nearest first and each as much as goes in. What goes nowhere stays in the arms. */
function drop(a: Ask, c: Cell, load: Goods): Step[] {
  const left = { ...load }; const steps: Step[] = []; let at = c; const kinds = PUTS.filter((g) => load[g]); const rest = (): boolean => kinds.some((g) => left[g] && (g !== 'seed' || left[g]! > 8)); // nobody goes to a store for a few seeds
  for (const x of rest() ? [...sitesOf(a)].sort((p, q) => apart2(p.at, c) - apart2(q.at, c) || num(p.id) - num(q.id)) : NOTHINGS) { const g = BUILDS[builtOf(x)].of; const n = left[g] ? Math.min(left[g], short(a, x, g)) : 0; if (n > 0) { steps.push(...(others.homes.dryWay(a.w, a.land, at, x.at) ?? []).map(go), go(x.at), { do: 'put', at: x.id, what: g, n }); left[g]! -= n; at = x.at; } }
  if (!rest()) return steps; const stores = a.stores; const open = rooms(a); const been: boolean[] = []; const goes = (i: number): boolean => { for (const g of kinds) if (left[g]! > 0 && open[i] >= SIZE[g]) return true; return false; };
  for (let k = 0; k < stores.length && rest(); k++) {
    let s = -1; for (let i = 0; i < stores.length; i++) if (!been[i] && (s < 0 || apart2(stores[i].at, at) < apart2(stores[s].at, at)) && goes(i)) s = i; if (s < 0) break; const S = stores[s]; let room = open[s]; been[s] = true; steps.push(go(S.at)); at = S.at;
    for (const g of kinds) { const n = Math.min(left[g]!, Math.floor(room / SIZE[g])); if (n > 0) { steps.push({ do: 'put', at: S.id, what: g, n }); room -= n * SIZE[g]; left[g]! -= n; } }
  }
  return steps;
}
/** What goes home of what they have: all but the meal they still have to eat today. */
function spare(a: Ask): Goods { const g = { ...a.p.load }; delete g.water; if (a.p.ate < dayOf(a.w.t)) { const k = EDIBLE.find((x) => g[x]); if (k) g[k]!--; } return g; }
/** Is there something in their arms? A few seeds are in the pocket. */
const laden = (p: Person): boolean => hasLoad(p.load);

/* ---- where to fetch it ---- */
/** The heaps of a town: looked through again when one is put down or taken up, or is somebody else's. */
function heapsIn(w: World, land: LandId, ix: Claims, t: Town): readonly Thing[] { const all = thingsOf(w, land, 'hands/heap'); if (ix.lie !== all || ix.sets !== moves.sets) { ix.lie = all; ix.sets = moves.sets; ix.heaps.clear(); for (const x of all) if (x.town && !x.trip) { const l = ix.heaps.get(x.town); if (l) l.push(x); else ix.heaps.set(x.town, [x]); } } return ix.heaps.get(t.id) ?? NOTHINGS; }
const NOTHINGS: readonly Thing[] = []; const heapsOf = (a: Ask): readonly Thing[] => heapsIn(a.w, a.land, a.ix, a.t);
/** Is it on this bank, can it be got to, and does nobody lie there? What waits by the landing or the narrows stays until something crosses. */
function yields(a: Ask, x: Thing): boolean {
  const { w, land, ix } = a; if (x.town !== a.t.id || x.trip || !x.holds) return false; const { stamp } = w.lands[land]; let k = ix.by.get(x);
  if (!k || k.stamp !== stamp || k.at !== x.at || k.store !== a.at || k.side !== a.side) { ix.by.set(x, k = { stamp, at: x.at, store: a.at, side: a.side, near: sideOf(w, land, x.at) === a.side && home(a, x.at) < NONE, waits: waits(w, land, x.at) }); }
  if (!k.near || !allowed(a, x.at)) return false; if (ix.down.size) for (const q of ix.down) if (apart2(placeOf(w, q), x.at) <= 5) return false;
  return !k.waits || !TIMBERS.some((g) => x.holds![g]) || others.river.crossings(w, land).length > 0;
}
/** By the landing or the narrows, where what a way over is made of is brought together. A tree a little further off falls there. */
function waits(w: World, land: LandId, c: Cell, far = 25): boolean { const { landing, narrows } = w.lands[land].survey.places; return (landing !== undefined && apart2(c, landing) <= far) || (narrows !== undefined && apart2(c, narrows) <= far); }
const TIMBERS: readonly Good[] = ['wood', 'stone', 'withies']; // what a way over is made of: anything else is only lying there
const lying = (a: Ask): Thing[] => a.lies ??= heapsOf(a).filter((x) => loads(x.holds ?? {}) > 0 && yields(a, x));
/** Go there, take what fits and is wanted, what they came for first; then more of the same from close by, so that nobody turns back half full; then home. */
function fetch(a: Ask, x: Thing, g: Good, heaps: readonly Thing[] | null): Source | null {
  const load: Goods = { ...a.p.load }; const steps: Step[] = []; let c = a.o; let ticks = 0; let got = 0; const full = (k: Good): number => Math.min(Math.floor((bears(a.w, a.p, k) - borne(load)) / SIZE[k]), lacked(a, k) + Math.max(0, brings(a, k) - Math.ceil((borne(load) - (load[k] ?? 0) * SIZE[k]) / SIZE[k])) - (load[k] ?? 0)); /* what else is in the arms takes room in a store, and none at what is being built */
  const stop = (y: Thing, kinds: readonly Good[]): void => { const l: Step[] = []; for (const k of kinds) { const lies = k === 'water' ? 0 : free(a, y, k); const n = lies > 0 ? Math.min(lies, full(k)) : 0; if (n > 0) { l.push({ do: 'take', at: y.id, what: k, n }); load[k] = (load[k] ?? 0) + n; got += n * worth(k); } } if (l.length) { ticks += at75(walk(a, c, y.at)) + 10 * l.length; steps.push(go(y.at), ...l); c = y.at; } };
  stop(x, ALL[g]); if (!got) return null; stop(x, GOODS); if (heaps && full(g) > 0) for (const y of heaps.filter((q) => q !== x && apart2(q.at, x.at) <= BESIDE && ALL[g].some((k) => free(a, q, k) > 0) && yields(a, q)).sort((p, q) => apart2(p.at, x.at) - apart2(q.at, x.at) || num(p.id) - num(q.id)).slice(0, 3)) if (full(g) > 0) stop(y, ALL[g]);
  const back = at75(home(a, c)) + 10; return { key: x.id, score: Math.floor(((ticks + back) * 12) / got), steps, load, end: c, ticks: ticks + back, why: 'work/heap', slot: `heap/${x.id}` };
}
/** What a heap costs at the least, with all they can carry full of the best: what is dearer than another already need not be worked out. */
const atLeast = (a: Ask, x: Thing, cap: number): number => Math.floor((Math.max(0, at75(walk(a, a.o, x.at)) + at75(home(a, x.at)) - 30) * 12) / (cap * RICHEST));
const RICHEST = Math.max(MEAL, ...GOODS.map((g) => FEEDS[g] ?? 0));
const least = (a: Source | null, b: Source | null): Source | null => (!a || (b && (b.score < a.score || (b.score === a.score && b.key < a.key))) ? b : a);
/** How good anybody in this land is at a trade: where nobody is better there is nobody to look for. */
function best(a: Ask, trade: Job): number { const { ix } = a; if (ix.skill !== moves.skill || ix.good === null) { ix.skill = moves.skill; ix.good = {}; } return ix.good[trade] ??= ix.of.reduce((n, q) => (n > 9 ? n : Math.max(n, others.jobs.level(a.w, q.id, trade))), 1); }
/** Is somebody at work close by, or somebody at this trade who is better at it? */
function company(a: Ask, c: Cell, trade?: Job, n = 1): boolean { if (trade && best(a, trade) <= n) return false; return besides(a.ix, c, (q) => { if (q === a.p) return false; if (!trade) return true; const s = q.plan?.steps[0]; return s?.do === 'act' && (q.plan!.trade ?? s.act.trade) === trade && others.jobs.level(a.w, q.id, trade) > n; }); }
/** The best source of a good for them: the walk there, the work and the walk back, by the load. `want`: so many pieces of it, or meals, and never more than goes in somewhere. */
function source(a: Ask, g: Good, want: number): Source | null {
  const { w, p, land, ix } = a; let best: Source | null = null; const own = a.job ?? 'forager'; const mine = (trade: Job): number => (w.rules.jobs ? others.jobs.level(w, p.id, trade) : 1);
  /** Dearer when it isn't their job; cheaper beside somebody better at it, so that people learn with nobody arranging it; the adventurous like it far, the charismatic near others. */
  const weigh = (score: number, c: Cell, trade?: Job): number => {
    if (trade && trade !== own) score *= 2; if (trade && w.rules.jobs) { const n = mine(trade); if (n < 10 && company(a, c, trade, n)) score = Math.floor((score * 3) / 4); }
    if (p.trait === 'adventurous' ? apart2(c, a.at) > 289 : p.trait === 'charismatic' && company(a, c)) score = Math.floor((score * 7) / 10); return score;
  };
  /** Is that better than the best so far? The steps are only written down if it is. */
  const beats = (score: number, key: () => string): boolean => { const b = best as Source | null; return !b || score < b.score || (score === b.score && key() < b.key); };
  /** The most that liking a place can take off. From the store everything further off costs more, so past what that makes good nobody need look. */
  const like = w.rules.jobs ? 5 : p.trait === 'adventurous' || p.trait === 'charismatic' ? 7 : 10; const past = (score: number): boolean => { const b = best as Source | null; return a.o === a.at && !!b && Math.floor((score * like) / 10) > b.score; };
  const offer = (s: Source | null, c: Cell): void => { if (s && fits(a, s.ticks)) best = least(best, { ...s, score: weigh(s.score, c, s.trade) }); };
  const cap = Math.min(room(a, g), wanted(a, g), Math.ceil(want)); const arms = room(a, g); if (arms <= 0) return null;
  /** Work at one place, once for each load, as many as there is time for. `each`: what one is worth; `got`: what `n` of them bring. */
  const toil = (c: Cell, act: Act, times: number, each: number, why: Kind, slot: string, got: (n: number) => Goods): boolean => {
    if (!allowed(a, c)) return false; const there = at75(walk(a, a.o, c)) + at75(home(a, c)) + 20; const n = Math.min(times, Math.floor((a.end - w.t - there) / act.need)); if (n < 1) return false; const ticks = there + n * act.need; if (!fits(a, ticks)) return false; const raw = Math.floor((ticks * 12) / (n * each)); if (past(raw)) return true; const score = weigh(raw, c, act.trade); if (!beats(score, () => `${10_000 + c}`)) return false;
    const load = { ...p.load }; const more = got(n); for (const k in more) load[k as Good] = (load[k as Good] ?? 0) + more[k as Good]!;
    best = { key: `${10_000 + c}`, score, steps: [go(c), ...Array.from({ length: n }, () => ({ do: 'act', act }) as const)], load, end: c, ticks, why, slot, trade: act.trade }; return false;
  };
  if (cap > 0 && (g === MEALS || g === 'withies')) { const many = Math.max(24, Math.ceil(a.n / 2)); let n = 0; const l = cellsBy(w, land, a.at); const food = g === MEALS; for (let i = 0; i < l.length && i < many; i++) { const c = l[i]; if ((food ? pickers(ix, c) : count(ix, `hands/break|${c}`)) || (food && others.trade.dry(w, land, c)) || a.minds(w, land, c)) continue; if (food ? toil(c, { kind: 'hands/forage', on: c, need: 1800, own: 1, trade: 'forager' }, cap, MEAL, 'work/gather', `forage/${a.t.id}/${c}`, (k) => ({ [MEALS]: k })) : toil(c, { kind: 'hands/break', on: c, need: 160, own: 1 }, Math.ceil(cap / TWIGS), MEAL, 'work/withies', `withies/${a.t.id}`, (k) => ({ withies: Math.min(k * TWIGS, room(a, 'withies')) }))) break; if (++n === BESTS) break; } }
  if (cap > 0 && g === 'stone' && a.grown) for (const c of others.hands.stonesOf(w, land)) if (sideOf(w, land, c) === a.side && home(a, c) < TOO_FAR) toil(c, { kind: 'hands/stone', on: c, need: 60, own: 1 }, cap, MEAL, 'work/stone', `stone/${a.t.id}`, (k) => ({ stone: k }));
  if (cap > 0 && w.rules.jobs && a.grown) {
    if (g === MEALS || g === 'oil') for (const x of thingsOf(w, land, 'jobs/reach')) { const left = Number(x.n.left ?? 0) - count(ix, `jobs/line|${x.id}`); if (left > 0 && sideOf(w, land, x.at) === a.side) toil(x.at, { kind: 'jobs/line', on: x.id, need: 2200, own: 1, trade: 'fisher' }, Math.min(cap, left, Math.max(1, Math.floor(room(a, 'fish') / 2))), MEAL, 'work/line', `line/${x.id}`, (n) => ({ fish: n, oil: 1 })); }
    if (g === 'hide' || (g === MEALS && !hasty(a) && burning(a, a.at))) { // meat is no food before it was at a fire, and that takes too long for whoever is waited for.
      for (const x of thingsOf(w, land, 'jobs/run')) { const left = Math.floor(Number(x.n.left ?? 0) / 3) - count(ix, `jobs/snare|${x.id}`); if (left > 0 && sideOf(w, land, x.at) === a.side) toil(x.at, { kind: 'jobs/snare', on: x.id, need: 3000, own: 1, trade: 'hunter' }, Math.min(cap, left, Math.max(1, Math.floor(room(a, 'meat') / 2))), 3, 'work/snare', `snare/${x.id}`, (n) => ({ meat: n, hide: 1 })); }
      if (armed(p) && room(a, 'meat') >= 2 && wanted(a, 'meat') >= 2) { let n = 0; for (const x of others.deer.nearest(w, land, a.side, a.at)) { if (x.n.down || count(ix, `slot|hunt/${x.id}`)) continue; toil(x.at, { kind: 'hands/hunt', on: x.id, need: HUNT, own: 1, trade: 'hunter' }, 1, 3, 'work/hunt', `hunt/${x.id}`, () => ({ meat: 2, ...(room(a, 'hide') > 2 ? { hide: 1 } : {}) })); if (++n === 2) break; } } // two pieces count as one: they are not eaten before somebody has cooked them
    }
  }
  if (g === 'wood' && a.grown && has(p, 'axe')) { // a trunk is only cut down where all of it is wanted, with what lies about already
    const some = Math.min(wanted(a, 'wood'), lacked(a, 'wood') + brings(a, 'wood') - (a.much >= ENDLESS ? 0 : Math.ceil(strewn(a)))); const need = lacked(a, 'wood') > lying(a).reduce((n, x) => n + Math.max(0, free(a, x, 'wood')), 0); /* or a site waits for the last piece of it */ if (some >= 2 || need) {
      for (const t of others.hands.trees(w, land)) { if ((!need && some < yieldOf(t)) || waits(w, land, t[1], 49) || fellers(ix, t[0]) || sideOf(w, land, t[1]) !== a.side || home(a, t[1]) >= TOO_FAR || !allowed(a, t[1])) continue; const ticks = felling(a, t); if (fits(a, ticks) && beats(weigh(Math.floor((ticks * 12) / (MEAL * 2)), t[1], 'builder'), () => `${10_000 + t[0]}`)) offer(fell(a, t), t[1]); }
      for (const t of nearest(a)) { if ((!need && some < yieldOf(t)) || !allowed(a, t[1])) continue; const ticks = felling(a, t); const raw = Math.floor((ticks * 12) / (MEAL * 2)); if (past(raw)) break; if (fits(a, ticks) && beats(weigh(raw, t[1], 'builder'), () => `${10_000 + t[0]}`)) offer(fell(a, t), t[1]); }
    }
  }
  const heaps = heapsOf(a); for (const x of heaps) if (ALL[g].some((k) => free(a, x, k) > 0)) { const b = best as Source | null; if ((!b || Math.floor((atLeast(a, x, arms) * like) / 10) <= b.score) && yields(a, x)) offer(fetch(a, x, g, heaps), x.at); }
  return best;
}
type Tree = Survey['trees'][number]; const yieldOf = (t: Tree): number => (t[2] ? 4 : 2); // pieces of wood
const felling = (a: Ask, t: Tree): number => at75(walk(a, a.o, t[1])) + 140 + at75(home(a, t[1]));
const cuts = (t: Tree): Step => ({ do: 'act', act: { kind: 'hands/fell', on: t[1], need: 120, data: t[0], trade: 'builder', worth: WORTH.tree } });
/* Far off they have it in their arms at once, and home with it is the same plan: near by they put it down, look round and take it up, which is what a player sees. */
function fell(a: Ask, t: Tree): Source | null { if (!allowed(a, t[1])) return null; const ticks = felling(a, t); const far = !isNear(a.w, a.land) && !laden(a.p) && room(a, 'wood') >= 2; return { key: `${10_000 + t[0]}`, score: Math.floor((ticks * 12) / (MEAL * 2)), steps: [go(t[1]), cuts(t)], ...(far ? { load: { ...a.p.load, wood: 2 } } : {}), end: t[1], ticks, why: 'work/fell', slot: `tree/${t[0]}/${yieldOf(t)}`, trade: 'builder' }; }
/** The trees nobody is out for: the first few from the store, and those about where they stand. */
function nearest(a: Ask): Survey['trees'] { if (a.free) return a.free; const out: Survey['trees'] = []; a.free = out; let n = 0; const far = apart2(a.o, a.at) > BESIDE; for (const t of treesBy(a.w, a.land, a.at)) { if (fellers(a.ix, t[0])) continue; const by = far && apart2(t[1], a.o) <= BESIDE; if (n >= BESTS && !by) { if (!far) break; continue; } if (a.minds(a.w, a.land, t[1]) || waits(a.w, a.land, t[1], 49)) continue; /* the boar's trees and those by the landing do not count: with eight of them nearest nobody felled at all */ out.push(t); if (!by) n++; } return out; }
/** The first of some places at which nobody is, or else the one with the fewest. */
function spot(ix: Claims, kind: Kind, l: readonly Cell[]): Cell | null { let best: Cell | null = null; let least0 = 0; for (const c of l) { const n = count(ix, `${kind}|${c}`); if (!n) return c; if (best === null || n < least0) { best = c; least0 = n; } } return best; }
const ROUNDS = 4; // so many walks for the same thing in one plan, far off
/** Far off they go again for the same, while the town lacks it, one store has room for all of it and the light lasts: nobody sees them ask, and an answer costs more than the walk. The next trees, the same patch, the next heap; each time from the store and back to it. `every`: nothing is to be left lying about. */
function whole(a: Ask, g: Good, s: Source, want: number, every = false): Source {
  const { w, land } = a; const end = s.load ? drop(a, s.end, s.load) : []; const one = { ...s, steps: [...s.steps, ...end] }; const last = end[end.length - 1]; if (isNear(w, land) || hasty(a) || laden(a.p) || last?.do !== 'put') return one; const S = a.stores.find((x) => x.id === last.at); if (!S) return one;
  const cap = room(a, g); const unit = g === MEALS ? MEAL : 1; let open = roomIn(a.ix, S); let lacks = every ? ENDLESS : want * unit; for (const x of end) if (x.do === 'put') { if (x.at === S.id) open -= x.n * SIZE[x.what]; if (ALL[g].includes(x.what)) lacks -= x.n * (g === MEALS ? worth(x.what) : 1); }
  const { steps } = one; let { ticks } = s; let n = 1; const add = (more: number, what: Good, k: number, l: Step[]): void => { steps.push(...l, go(S.at), { do: 'put', at: S.id, what, n: k }); ticks += more; lacks -= k * (g === MEALS ? worth(what) : 1); open -= k * SIZE[what]; n++; }; const goes = (what: Good): number => Math.floor(open / SIZE[what]);
  if (s.why === 'work/fell') { for (const t of nearest(a)) { if (n >= ROUNDS || lacks <= 0 || goes('wood') < yieldOf(t)) break; if (s.slot.startsWith(`tree/${t[0]}/`) || !allowed(a, t[1])) continue; const more = 2 * at75(home(a, t[1])) + 150; if (fits(a, ticks + more)) add(more, 'wood', 2, [go(t[1]), cuts(t)]); } }
  else if (s.why === 'work/gather') { const act = s.steps.find((x) => x.do === 'act'); if (act?.do === 'act') while (n < ROUNDS && lacks > 0) { const there = 2 * at75(home(a, act.act.on as Cell)) + 20; const k = Math.min(cap, goes(MEALS), Math.ceil(lacks / MEAL), Math.floor((a.end - w.t - ticks - there) / act.act.need)); if (k < 1) break; add(there + k * act.act.need, MEALS, k, [go(act.act.on as Cell), ...Array.from({ length: k }, () => act)]); } }
  else if (s.why === 'work/heap') {
    const went = new Map<ThingId, Goods>(); for (const x of s.steps) if (x.do === 'take') { const l = went.get(x.at) ?? {}; l[x.what] = (l[x.what] ?? 0) + x.n; went.set(x.at, l); }
    for (const x of heapsOf(a).filter((y) => ALL[g].some((k) => y.holds?.[k])).sort((p, q) => apart2(p.at, S.at) - apart2(q.at, S.at) || num(p.id) - num(q.id))) { if (n >= ROUNDS || lacks <= 0) break; let seen = false; while (n < ROUNDS && lacks > 0) { const good = ALL[g].find((k) => free(a, x, k) - (went.get(x.id)?.[k] ?? 0) > 0); if (!good || (!seen && !yields(a, x))) break; seen = true; const more = 2 * at75(home(a, x.at)) + 30; if (!fits(a, ticks + more)) break; const l = went.get(x.id) ?? {}; const k = Math.min(cap, goes(good), free(a, x, good) - (l[good] ?? 0)); if (k < 1) break; l[good] = (l[good] ?? 0) + k; went.set(x.id, l); add(more, good, k, [go(x.at), { do: 'take', at: x.id, what: good, n: k }]); } }
  }
  return n > 1 ? { ...one, ticks } : one;
}
const give = (a: Ask, s: Source): Plan => plan(a, s.why, s.load ? [...s.steps, ...drop(a, s.end, s.load)] : s.steps, s.slot, s.trade);
const all = (a: Ask, g: Good, s: Source, want: number, every = false): Plan => { const x = whole(a, g, s, want, every); return plan(a, x.why, x.steps, x.slot, x.trade); };
/** So much of it, or a tool to get it with. */
function gather(a: Ask, g: Good, want: number): Plan | null { if (want <= 0) return null; const ore = g === 'iron' ? breaking(a, want) : null; if (ore) return ore; const s = source(a, g, want); if (s) return all(a, g, s, want); return g === 'wood' && a.grown && !has(a.p, 'axe') && (wanted(a, 'wood') >= 2 || lacked(a, 'wood') > 0) && nearest(a).length ? arming(a, 'axe') : null; }
const PICKERS = 2; // so many of a town are out for iron at a time
/** Iron from a rock on this bank, by day, once the next morning's food is there: with a cart that stands free where a way for wheels leads there and it is worth it, else as much as they can carry. Whoever has no pickaxe gets one first. */
function breaking(a: Ask, want: number): Plan | null {
  const { w, p, t, land, ix } = a; const slot = `iron/${t.id}`; if (!a.grown || a.weak || !a.stores.length || isDark(w.t) || !fed(a) || laden(p) || count(ix, `slot|${slot}`) >= PICKERS) return null; const lie = heapsOf(a).some((x) => free(a, x, 'iron') > 0 && yields(a, x)); if (lie) return null; // what lies there already comes first
  const side = (x: Thing, cart: boolean): Cell | null => others.iron.places(x).find((c) => openAt(w, land, c, cart ? 'cart' : 'foot') > 0 && home(a, c) < TOO_FAR && ![...ix.busy.values()].includes(c)) ?? null;
  let x: Thing | null = null; let at: Cell | null = null; for (const y of others.iron.rocks(w, land)) { if (sideOf(w, land, y.at) !== a.side || a.minds(w, land, y.at) || others.iron.room(w, y, p) <= count(ix, `iron/break|${y.id}`)) continue; const c = side(y, false); if (c !== null && (at === null || home(a, c) < home(a, at))) { x = y; at = c; } }
  if (!x || at === null) return null; const act = others.iron.breaks(x); const { need } = act;
  if (!has(p, 'pickaxe')) return fits(a, 900 + need + 2 * at75(home(a, at))) ? arming(a, 'pickaxe') : null;
  const most = Math.min(want, space(a, 'iron'), others.iron.room(w, x, p) - count(ix, `iron/break|${x.id}`)); const hits = (n: number): Step[] => Array.from({ length: n }, () => ({ do: 'act', act }) as const); const quick = (n: number): number => Math.ceil((n * need * 100) / Math.max(50, others.iron.pace(p)));
  const by = side(x, true); if (by !== null && most > 2 * room(a, 'iron')) for (const y of thingsOf(w, land, 'hands/cart')) { // half as long again: a cart goes slowly
    if (y.town !== t.id || y.trip || y.puller || loads(y.holds ?? {}) || y.tools?.length || others.trade.onTrip(w, y) || sideOf(w, land, y.at) !== a.side || a.minds(w, land, y.at) || !reach(w, land, a.o, y.at) || !reach(w, land, y.at, by, 'cart')) continue; const S = a.stores.find((q) => roomIn(ix, q) >= 2 * SIZE.iron && reach(w, land, by, q.at, 'cart')); if (!S) continue;
    const there = at75(walk(a, a.o, y.at)) + 2 * at75(walk(a, y.at, by)) + 2 * at75(home(a, by)) + 60; let n = Math.min(most, fitsIn(y, 'iron'), Math.floor(roomIn(ix, S) / SIZE.iron)); while (n > 0 && !fits(a, there + quick(n))) n--; if (n <= room(a, 'iron')) continue;
    return plan(a, 'work/iron', [go(y.at), { do: 'hitch', at: y.id }, go(by), ...hits(n), go(S.at), { do: 'put', at: S.id, what: 'iron', n }, { do: 'unhitch' }], slot);
  }
  let n = Math.min(most, room(a, 'iron')); while (n > 0 && !fits(a, at75(walk(a, a.o, at)) + quick(n) + at75(home(a, at)) + 20)) n--; return n > 0 ? plan(a, 'work/iron', [go(at), ...hits(n), ...drop(a, at, { iron: n })], slot) : null;
}
/** What each work goes quicker with, or cannot be done without. */
const WITH: Readonly<Partial<Record<Kind, Tool>>> = { 'hands/fell': 'axe', 'homes/build': 'mallet', 'iron/break': 'pickaxe', 'trade/break': 'pickaxe', 'hands/hunt': 'spear', 'deer/throw': 'spear', 'jobs/line': 'rod' };
/** Before they set out to a piece of work: the tool for it, when one lies in a store and they have none or a worse one. Theirs stays there for others. */
function equip(a: Ask, q: Plan): Plan | null {
  if (!a.grown || a.weak || !a.stores.some((x) => x.tools?.length)) return null; let tool: Tool | undefined; for (const s of q.steps) if (s.do === 'act' && (tool = WITH[s.act.kind])) break; if (!tool || (tool === 'spear' && has(a.p, 'bow')) || (tool === 'mallet' && q.steps.some((s) => s.do === 'act' && s.act.kind === 'homes/build' && isDown(a.w.things[s.act.on as ThingId])))) return null;
  let S: Thing | null = null; let level = 0; for (const x of a.stores) { const n = others.hands.offersBetter(a.p, x, tool); if (n > level && walk(a, a.o, x.at) <= PASSING && reach(a.w, a.land, a.o, x.at) && count(a.ix, `slot|work/take-${tool}-${x.id}`) < x.tools!.filter((m) => m.what === tool && m.level === n).length) { S = x; level = n; } }
  return S && fits(a, 100) ? plan(a, 'work/equip', [go(S.at), others.hands.swaps(S, tool)], `work/take-${tool}-${S.id}`) : null;
}
const MADE = ['axe', 'pickaxe', 'mallet', 'spear', 'rod'].map((what) => `iron/${what}`); // what is done at a forge
const PASSING = 2500; // the walk to a store that is still on the way, about 25 cells
/** Whoever is set to toolmaking, while there is something for them to make. Who learns makes tools of stone for the store, from a stick and a stone they get themselves. A blacksmith works at a forge, and first brings there what it lacks, or breaks the iron. */
function smithing(a: Ask): Plan | null {
  const { w, p, t, ix } = a; if (!a.grown || a.weak || !a.stores.length || isDark(w.t) || laden(p) || !fed(a)) return null; const S = a.stores.find((x) => others.iron.fits(x)); /* what others are bringing doesn't count: a tool takes the room of a stone, and nobody stands about for it */ const coming = (what: Tool): number => count(ix, `slot|tool/${what}/${t.id}`);
  const stow = (what: Tool): Step[] => (S ? [go(S.at), others.hands.stows(S, what)] : []); const tool = (what: Tool, on: readonly Step[], ticks: number): Plan | null => { const had = has(p, what); return S && fits(a, ticks) ? plan(a, say('work/tool', { what }), had ? [...stow(what), ...on] : [...on, ...stow(what)], `tool/${what}/${t.id}`) : null; };
  if (!others.jobs.is(w, p.id, 'smith')) { if (!S || (p.today.smith ?? 0) >= 2 * WORTH.tool) return null; for (const { what } of others.iron.short(w, t.id, false, coming)) { const on = others.hands.craft(w, p, what); if (on) return tool(what, on, 1200); } return null; }
  const forges = others.iron.forgesOf(w, t.id).filter((x) => sideOf(w, a.land, x.at) === a.side && home(a, x.at) < TOO_FAR && !others.iron.worksAt(w, x, p) && !MADE.some((k) => count(ix, `${k}|${x.id}`))); const next = others.iron.short(w, t.id, true, coming)[0]; if (!forges.length || !next) return null;
  const { cost } = others.iron.MAKES[next.what]; const short = (x: Thing, g: 'iron' | 'wood'): number => Math.max(0, cost[g]! - (x.holds?.[g] ?? 0) - pending(ix, x.id, g)); const less = (x: Thing): number => 2 * short(x, 'iron') + short(x, 'wood'); // of two forges the one that has the most of it already
  const forge = forges.sort((x, y) => less(x) - less(y) || home(a, x.at) - home(a, y.at))[0]; const lacks = (g: 'iron' | 'wood'): number => short(forge, g);
  if (!lacks('iron') && !lacks('wood')) return tool(next.what, [go(forge.at), { do: 'act', act: others.iron.makes(forge, next.what) }], HOUR + at75(walk(a, a.o, forge.at)));
  for (const g of ['iron', 'wood'] as const) { // some more at once, if the arms hold it
    const n0 = lacks(g); if (!n0) continue; if (g === 'wood' && others.iron.woodFor(w, t.id) < n0) continue; const x = from(a, a.o, g) ?? (g === 'iron' ? heapsOf(a).find((y) => free(a, y, g) > 0 && reach(w, a.land, a.o, y.at)) ?? thingsOf(w, a.land, 'hands/cart').find((y) => y.town === t.id && !y.puller && !y.trip && !others.trade.onTrip(w, y) && free(a, y, g) > 0 && reach(w, a.land, a.o, y.at)) ?? null : null); if (!x) continue;
    const n = Math.min(room(a, g), free(a, x, g), forgeTakes(forge, g), g === 'wood' ? Math.min(others.iron.woodFor(w, t.id), n0 + 2) : n0 + 3); if (n > 0 && fits(a, at75(walk(a, a.o, x.at)) + at75(walk(a, x.at, forge.at)) + 30)) return plan(a, 'work/stoke', [go(x.at), { do: 'take', at: x.id, what: g, n }, go(forge.at), { do: 'put', at: forge.id, what: g, n }], `stoke/${forge.id}`);
  }
  return lacks('iron') ? gather(a, 'iron', upTo(a, 'iron') - have(a, 'iron')) : null;
}
/** Gold for the city, in the same way and no cart for it: one at a time, while the city has less than it is to have. What lies about of it comes first. */
function digging(a: Ask): Plan | null {
  const { w, p, t, land, ix } = a; if (!others.trade.pileOf(w, t.id)) return null; const slot = `gold/${t.id}`; if (a.weak || !a.stores.length || laden(p) || count(ix, `slot|${slot}`) || !fed(a)) return null; const want = others.trade.goldFor(w, t.id); const lie = heapsOf(a).find((x) => x.holds?.gold && free(a, x, 'gold') > 0 && yields(a, x)); if (want <= 0 && !lie) return null;
  if (lie) { const n = Math.min(free(a, lie, 'gold'), room(a, 'gold'), space(a, 'gold')); if (n > 0 && home(a, lie.at) < TOO_FAR && fits(a, at75(walk(a, a.o, lie.at)) + at75(home(a, lie.at)) + 30)) return plan(a, 'work/gold', [go(lie.at), { do: 'take', at: lie.id, what: 'gold', n }, ...drop(a, lie.at, { gold: n })], slot); }
  if (want <= 0) return null; let r: ReturnType<typeof others.trade.rocks>[number] | null = null; let near = TOO_FAR; // the nearest. The last question goes over everybody in the land, so it is asked only when there are as many as it takes
  for (const x of others.trade.rocks(w, land)) if (x.left > 0 && sideOf(w, land, x.at) === a.side) { const k = home(a, x.at); if (k < near && !a.minds(w, land, x.at) && openAt(w, land, x.at) && (count(ix, `gold|${x.at}`) < others.trade.HANDS || !others.trade.crowded(w, land, x, p))) { r = x; near = k; } }
  if (!r) return null; const act = others.trade.breaks(r); const load = others.trade.LOAD; const { at } = r; if (!has(p, 'pickaxe')) return fits(a, 900 + act.need + 2 * at75(home(a, at))) ? arming(a, 'pickaxe') : null; const quick = (n: number): number => Math.ceil((n * act.need * 100) / Math.max(50, Math.floor((others.iron.pace(p) * others.trade.paceAt(w, p, at)) / 100)));
  let n = Math.min(r.left, Math.ceil(want / load), Math.floor(room(a, 'gold') / load), Math.floor(space(a, 'gold') / load)); while (n > 0 && !fits(a, at75(walk(a, a.o, at)) + quick(n) + at75(home(a, at)) + 20)) n--; return n > 0 ? plan(a, 'work/gold', [go(at), ...Array.from({ length: n }, () => ({ do: 'act', act }) as const), ...drop(a, at, { gold: n * load })], slot) : null;
}
/** One of them at a time gets an axe, a spear or a pickaxe, out of a store or made of a stick and a stone: how is for `hands`, which goes by the same slot. Nobody makes one more than one in four has. */
function arming(a: Ask, tool: Tool): Plan | null {
  const { w, p, t } = a; const slot = `hands/arm-${t.id}`; if (!a.grown || a.weak || count(a.ix, `slot|${slot}`) || !fits(a, 900)) return null;
  if (!a.stores.some((x) => x.tools?.some((m) => m.what === tool))) { let n = 0; for (const q of peopleOf(w, t.id)) if (q !== p && !q.by && q.down === null && q.land === a.land && !q.trip && has(q, tool)) n++; if (n >= Math.ceil(a.n / 4)) return null; }
  const steps = others.hands.arm(w, p, tool); return steps?.length ? plan(a, 'hands/arming', steps, slot) : null;
}
/** A fire that burns, near enough to cook at. */
const burning = (a: Ask, c: Cell): Thing | null => { const { w, land } = a; let best: Thing | null = null; for (const x of thingsOf(w, land, 'hands/fire')) if (x.light && (x.light.to < 0 || x.light.to - w.t > 300) && apart2(x.at, c) <= 900 && sideOf(w, land, x.at) === a.side && (!best || apart2(x.at, c) < apart2(best.at, c))) best = x; return best; };
/** Raw meat out of the store, while the town wants meals and a fire burns: what comes next, at the fire, `hands` sees to for whoever has meat in the arms. */
function cook(a: Ask): Plan | null {
  if (!a.grown || laden(a.p) || room(a, 'meat') < 1 || count(a.ix, `slot|cook/${a.t.id}`)) return null; const S = from(a, a.o, 'meat'); if (!S || have(a, MEALS) >= upTo(a, MEALS) || !burning(a, S.at) || !fits(a, at75(walk(a, a.o, S.at)) + 300)) return null;
  return plan(a, 'work/cook', [go(S.at), { do: 'take', at: S.id, what: 'meat', n: Math.min(room(a, 'meat'), free(a, S, 'meat')) }], `cook/${a.t.id}`);
}

/** Water: two arms, or a yoke, to a barrel with room. */
function water(a: Ask): Plan | null {
  const { w, p, ix, t, land } = a; const cap = holdsYet(w, p, 'water', true); const left = (b: Thing): number => fitsIn(b, 'water') - coming(ix, b.id, 'water'); const x = barrelsOf(w, t).find((b) => left(b) > 0); if (!x || cap < 1 || laden(p)) return null;
  if (a.grown && p.back === null && yokes(a) < Math.floor(a.n / 8) && fits(a, at75(home(a, a.o)) + 420)) { const A = from(a, a.at, 'wood', 2); const B = A && from(a, A.at, 'withies'); if (B) return plan(a, 'work/yoke', [go(A.at), { do: 'take', at: A.id, what: 'wood', n: 1 }, ...(B === A ? [] : [go(B.at)]), { do: 'take', at: B.id, what: 'withies', n: 1 }, { do: 'act', act: { kind: 'work/yoke', on: B.at, need: 400, own: 1 } }], `yoke/${t.id}`); }
  const S = from(a, a.o, 'water'); if (S) { const n = Math.min(cap, free(a, S, 'water')); return plan(a, 'work/water', [go(S.at), { do: 'take', at: S.id, what: 'water', n }, go(x.at), { do: 'put', at: x.id, what: 'water', n }], `water/${t.id}`); } // it was put there while the barrels were full
  const wells = w.rules.jobs ? thingsOf(w, land, 'jobs/well').filter((q) => sideOf(w, land, q.at) === a.side).map((q) => stand(w, land, q.at)) : []; let to = spot(ix, 'homes/draw', banksBy(w, land, a.at)); for (const c of wells) if (to === null || home(a, c) < home(a, to)) to = c;
  if (to === null || !allowed(a, to)) return null; const back = at75(home(a, to)); const once = at75(walk(a, a.o, to)) + 80 + back; if (!fits(a, once)) return null;
  const many = Math.ceil(left(x) / cap); let n = 1; while (n < (isNear(w, land) ? TRIPS : 3 * TRIPS) && n < many && fits(a, once + n * (2 * back + 80))) n++; // and again, while the barrel has room and there is time
  return plan(a, 'work/water', Array.from({ length: n }, (): Step[] => [go(to), { do: 'act', act: { kind: 'homes/draw', on: to, need: 60, own: 1 } }, go(x.at), { do: 'put', at: x.id, what: 'water', n: cap }]).flat(), `water/${t.id}`);
}
const TRIPS = 2; // walks for water in one go. Far off three times as many: nobody sees them turn round, and each asking costs as much as a walk
const yokes = (a: Ask): number => { let n = count(a.ix, `slot|yoke/${a.t.id}`); for (const q of peopleOf(a.w, a.t.id)) if (q.back === 'yoke') n++; return n; };

/* ---- hauling: only in a world without the part `trade`. With it goods go from one town to another by a deal, or when the player has somebody carry them ---- */
/** So many pieces of a good from one store to another. `part`: how much of its number the other has, in thousandths. */
interface Lot { good: Good; line: Good; n: number; part: number; from: Thing | null; to: Thing | null }
const NOTHING: Lot = { good: MEALS, line: MEALS, n: 0, part: 0, from: null, to: null };
const roomTaken = (l: Lot): number => l.n * SIZE[l.good];
/** Whether that is all there is room for. */
const brims = (l: Lot, cap: number): boolean => l.n > 0 && l.n >= Math.floor(cap / SIZE[l.good]); const cut = (l: Lot, cap: number): Lot => ({ ...l, n: Math.min(l.n, Math.floor(cap / SIZE[l.good])) });
/** What is on its way to the stores of a town and out of them, the one with the most room left and how much that is. Kept until something is promised or done with, or put in or taken out: everybody who asks for a load asks it of each town. */
function trafficOf(ix: Claims, town: TownId, s: Shelves): Traffic {
  const old = ix.traffic.get(town); if (old && old.turn === ix.turn && old.at === s.at) return old; let T: Thing | null = null; let most = -Infinity; const takes: Goods[] = []; const comes: Goods[] = [];
  s.all.forEach((x, i) => { const n = x.room === undefined ? ENDLESS : s.left[i] - due(ix, x.id); if (n > most) { most = n; T = x; } const g = ix.take.get(x.id); if (g) takes.push(g); const h = ix.come.get(x.id); if (h) comes.push(h); });
  const k: Traffic = { turn: ix.turn, at: s.at, T, open: most - due(ix, town), takes, comes }; ix.traffic.set(town, k); return k;
}
/** The best load to bring from one town to another, `cap` in pieces of wood. The giver keeps half of its number, two days of meals, and never ends with a smaller share of its own number than the other then has: so nothing goes round in a circle. It comes out of the store with the most of it and goes into the one with the most room. */
function lot(a: Ask, from: Town, to: Town, cap: number): Lot {
  const { w, ix } = a; const A0 = shelvesOf(w, from.id); const B0 = shelvesOf(w, to.id); const A = A0.all; const B = B0.all; let best = NOTHING; if (!A.length || !B.length) return best; let lived: boolean | null = null; // a town nobody lives in keeps nothing back
  const in1 = (l: Shelves, k: Good): number => l.sum[k] ?? 0; let T = B[0]; let open = -1; let takes: readonly Goods[] | null = null; let comes: readonly Goods[] | null = null; // looked up when a line is short of something
  for (const { what, n: want } of linesOf(w, to)) {
    if (what === 'water' || want <= 0) continue; const eats = what === MEALS; const f = eats ? MEAL : 1; let there = 0; let some = false; for (const k of ALL[what]) { there += in1(B0, k) * (eats ? worth(k) : 1); if (!some && in1(A0, k)) some = true; } if (!some || there >= want * f) continue; if (lived === null) { if (!eatsOf(w, to.id)) return best; lived = eatsOf(w, from.id) > 0;
      const k = trafficOf(ix, to.id, B0); T = k.T!; open = k.open; if (open <= 0) return best; takes = trafficOf(ix, from.id, A0).takes; comes = k.comes; }
    const out = (k: Good): number => { let n = in1(A0, k) - taking(ix, from.id, k); for (const x of takes!) n -= x[k] ?? 0; return n; }; let x = 0; let y = 0; for (const k of ALL[what]) { const u = eats ? worth(k) : 1; x += Math.max(0, out(k)) * u; let n = in1(B0, k) + coming(ix, to.id, k); for (const q of comes!) n += q[k] ?? 0; y += n * u; }
    const kA = lived ? keepOf(w, from, what) * f : 0; const kB = want * f; if (y >= kB || (best.n && y * 1000 >= best.part * kB)) continue; const floor = Math.max(Math.ceil(kA / 2), eats ? 2 * MEAL * eatsOf(w, from.id) : 0, what === 'iron' ? others.iron.ironFor(w, from.id) : 0); // what a blacksmith needs stays there
    let good: Good | null = null; let S = A[0]; for (const k of ALL[what]) { if (out(k) <= 0) continue; let most = free(a, S, k); for (const q of A) { const n = free(a, q, k); if (n > most) { most = n; S = q; } } if (most > 0) { good = k; break; } } if (!good) continue; const u = eats ? worth(good) : 1; let n = Math.min(Math.floor(cap / SIZE[good]), out(good), free(a, S, good), Math.floor(open / SIZE[good]), Math.ceil((kB - y) / u));
    while (n > 0 && (x - n * u < floor || (x - n * u) * kB < (y + n * u) * kA)) n--; if (n > 0) best = { good, line: what, n, part: Math.floor((y * 1000) / kB), from: S, to: T };
  }
  return best;
}
/** Has one town anything at all of what another is short of? By the stores alone, and looked at again when one of the two holds something else. */
function may(a: Ask, from: Town, to: Town): boolean {
  const { w, ix } = a; const l = townsOf(ix, w, a.land); const u = ix.vers[l.indexOf(from)]; const v = ix.vers[l.indexOf(to)]; const key = `${from.id}|${to.id}`; const lines = linesOf(w, to); const k = ix.may.get(key); if (k && k[0] === u && k[1] === v && k[2] === lines) return k[3];
  const A = stock(w, from.id); const yes = lines.some(({ what, n }) => what !== 'water' && n > 0 && ALL[what].some((g) => A[g]) && heldOf(w, to.id, what) < n);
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
const shoals = new WeakMap<Survey, readonly Cell[]>(); const shoalsOf = (g: ReturnType<typeof gridOf>, s: Survey): readonly Cell[] => { let l = shoals.get(s); if (!l) shoals.set(s, l = Array.from(g.ground, (x, c) => (x === ':' ? c : -1)).filter((c) => c >= 0)); return l; };
/** Does the way lead through the shallows? Read off two maps, one from each end, and remembered while no way opens or shuts. Whatever is no farther than the other end is worked out in both. */
function wades(w: World, land: LandId, from: Cell, to: Cell): boolean {
  const l = w.lands[land]; let m = fords.get(l.survey); if (!m) fords.set(l.survey, m = new Map()); const key = `${l.stamp}|${from}|${to}`; const old = m.get(key); if (old !== undefined) return old; const g = gridOf(w, land); const x = stand(w, land, from); const y = stand(w, land, to); const here = field(w, land, x, y); const there = field(w, land, y, x); const all = here[y]; const yes = shoalsOf(g, l.survey).some((c) => g.pace.foot[c] === 70 && here[c] + there[c] <= all); if (m.size > 200) m.clear(); m.set(key, yes); return yes;
}
/** Is it worth a walk with empty arms one way? What can be fetched by hand they get about their own store, unless they have under half of it. */
const urgent = (l: Lot): boolean => l.part < 500 || !(l.line === MEALS || l.line === 'wood' || l.line === 'withies' || l.line === 'stone');
/** From one town to another and back again: the best good out and the best good home are looked up together. */
function haul(a: Ask): Plan | null {
  const { w, p, t, at, ix, land } = a; if (!a.grown || a.weak || p.pulls || !a.stores.length) return null; let best: { B: Town; there: Cell; out: Lot; back: Lot; r: ReturnType<typeof road>; score: number } | null = null; let most0 = 0;
  if (count(ix, `out|${t.id}`) >= Math.max(1, Math.floor(a.n / 3))) return null; fresh(w, land, ix); const arms = bears(w, p);
  for (const B of townsOf(ix, w, land)) {
    if (B.id === t.id || !storesOf(w, B.id).length) continue; const gives = may(a, t, B); const gets = may(a, B, t); if (!gives && !gets) continue; const out4 = gives ? lot(a, t, B, MOST) : NOTHING; const back4 = gets ? lot(a, B, t, MOST) : NOTHING; if (!out4.n && !back4.n) continue; const there = heartOf(w, B); if (!reach(w, land, at, there) || others.boar.minds(w, land, there)) continue; const r = road(a, at, there); const ticks = at75(home(a, a.o)) + 2 * at75(r.k) + 60; if (!fits(a, ticks)) continue;
    const cap = r.dry ? arms : Math.min(WADES, arms); const out = r.dry ? out4 : lot(a, t, B, WADES); const back = r.dry ? back4 : lot(a, B, t, WADES); if (!brims(out, cap) && !brims(back, cap)) continue; if ((!out.n && !urgent(back)) || (!back.n && !urgent(out))) continue; // a full load at least one way; and with nothing for the other, only what they are badly short of or have no way to get
    const score = Math.floor((ticks * 12) / (Math.min(cap, roomTaken(out)) + Math.min(cap, roomTaken(back)))); if (!best || score < best.score) { best = { B, there, out, back, r, score }; most0 = Math.max(roomTaken(out), roomTaken(back)); }
  }
  if (!best) return null; const { B, r, there } = best; const far = 2 * at75(r.k);
  /* before a walk with more than two arms can hold: a backpack where there are hides for one, else a sack, by day */
  if (most0 > arms && !laden(p)) {
    const H = p.back === null && fits(a, at75(home(a, a.o)) + 700 + far) ? from(a, a.o, 'hide', 2) : null; if (H) return plan(a, 'work/pack', [go(H.at), { do: 'take', at: H.id, what: 'hide', n: 2 }, { do: 'act', act: { kind: 'hands/pack', on: H.at, need: 600, own: 1 } }], `pack/${t.id}`);
    const past = (w.t + HOUR) % DAY; const grass = p.back === null && p.hand !== 'torch' && p.hand !== 'sack' ? grassBy(w, land, at) : null; if (grass !== null && past + 400 + far + at75(home(a, a.o)) <= 12 * HOUR) return plan(a, 'work/sack', [go(grass), { do: 'act', act: { kind: 'hands/sack', on: grass, need: 300, own: 1 } }], `sack/${t.id}`);
  }
  const cap = r.dry ? arms : Math.min(WADES, arms); const out = cut(best.out, cap); const back = cut(best.back, cap); const slot = `haul/${t.id}/${B.id}/${out.good}/${out.n}/${back.good}/${back.n}`;
  return plan(a, say(out.n ? 'work/haul' : 'work/haul-for', { what: out.n ? out.good : back.good, town: nameOf(B) }), [...(out.n ? [go(out.from!.at), { do: 'take', at: out.from!.id, what: out.good, n: out.n } as const] : [go(at)]), ...r.steps, ...(out.n ? [...(out.to!.at === there ? [] : [go(out.to!.at)]), { do: 'put', at: out.to!.id, what: out.good, n: out.n } as const] : [])], slot);
}
const MOST = ROOM.pack; const WADES = 1; // room: the most somebody can have on the back; what is safe in the shallows
/** At another town's store with empty arms: whatever home wants and this town may give, even one load; with `trade` they only go home. `empty`: there was nothing on the way home either. */
function homeward(a: Ask, empty: boolean): Plan | null {
  const { w, p, t, at, land, c } = a; if (apart2(c, at) <= 100 || (w.rules.trade && !empty)) return null; let here: Thing | null = null; const B = townsOf(a.ix, w, land).find((x) => x.id !== t.id && storesOf(w, x.id).some((q) => apart2(q.at, c) <= 8 && !!(here = q))); if (!B || !here) return null; const from = (here as Thing).at;
  if (!reach(w, land, from, at)) return null; const r = road(a, from, at); if (!fits(a, at75(r.k) + 20)) return null; const l = w.rules.trade ? NOTHING : lot(a, B, t, r.dry ? bears(w, p) : Math.min(WADES, bears(w, p))); const slot = `back/${B.id}/${t.id}/${l.good}/${l.n}`;
  return l.n ? plan(a, say('work/back', { what: l.good }), [go(l.from!.at), { do: 'take', at: l.from!.id, what: l.good, n: l.n }, ...r.steps, ...(l.to!.at === at ? [] : [go(l.to!.at)]), { do: 'put', at: l.to!.id, what: l.good, n: l.n }], slot) : empty ? plan(a, 'work/back-empty', r.steps, slot) : null;
}

/* ---- what other parts want done ---- */
function asked(a: Ask): Task[] {
  if (a.asks) return a.asks; const l: Task[] = []; for (const n of PART_NAMES) { const { part: q } = PARTS[n]; if (q.version > 0 && q.tasks) l.push(...q.tasks(a.w, a.t)); }
  return a.asks = l.filter((k) => k.town === a.t.id && k.steps.length).sort((x, y) => x.rank - y.rank || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
}
/** Builders come first: a place at something that is being built is left to those whose job it is, as many as have their hands free for it. Whoever is out at other work comes to it next. */
function forBuilders(a: Ask, k: Task): boolean {
  const { w, p, t } = a; if (!w.rules.jobs || a.job === 'builder' || !k.id.startsWith('homes/build-')) return false; const x = k.id.slice(0, k.id.lastIndexOf('-') + 1); let open = 0; for (const q of asked(a)) if (q.id.startsWith(x) && !count(a.ix, `slot|${q.id}`)) open++;
  for (const q of peopleOf(w, t.id)) { if (q === p || q.by || q.down !== null || q.squad || q.trip || q.worn || q.land !== a.land || q.health <= 6 || q.hunger > 1 || (q.plan && ((q.plan.from !== 'work' && q.plan.from !== 'hands') || q.plan.slot?.startsWith('homes/build-'))) || others.jobs.jobOf(w, q.id) !== 'builder' || !isGrown(w, q) || sideOf(w, a.land, placeOf(w, q)) !== a.side) continue; if (--open <= 0) return a.kept = true; }
  return false;
}
/** The task as a plan, if a hand is free, it can be reached and there is time. Work that stays half done counts for an hour: `night` calls them home. */
function takeOn(a: Ask, k: Task): Plan | null {
  const { w, land, p } = a; if (!a.grown || (k.tool && !has(p, k.tool)) || count(a.ix, `slot|${k.id}`) >= k.hands || (w.rules.jobs && k.steps.some((s) => s.do === 'act' && others.jobs.makes(w, p.id, s.act.kind) === null)) || forBuilders(a, k)) return null; /* what only a master can end is for a master */ let c = a.o; let walks = 0; let own = 0; let shared = 0;
  for (const s of k.steps) if (s.do === 'go') { if (!allowed(a, s.to) && !k.id.startsWith('boar/')) return null; if (!reach(w, land, s.to, a.at)) return null; walks += walk(a, c, s.to); c = s.to; } else if (s.do === 'act') { if (s.act.own) own += s.act.need; else shared += s.act.need; } else if (s.do === 'take' && (room(a, s.what) < 1 || (w.things[s.at]?.holds?.[s.what] ?? 0) - taking(a.ix, s.at, s.what) <= 0)) return null;
  if (!fits(a, at75(walks + home(a, c)) + own + Math.min(HOUR, shared) + 20)) return null; return plan(a, k.why, k.steps, k.id, k.trade);
}
/** What is being built lacks something that no store has: it is gathered, and goes there at once. */
function forSites(a: Ask): Plan | null { if (!sitesOf(a).length) return null; if (a.grown && !has(a.p, 'axe') && asked(a).some((k) => k.id.startsWith('homes/fell-') && !count(a.ix, `slot|${k.id}`))) { const q = arming(a, 'axe'); if (q) return q; } /* a road goes through the trees */ for (const g of NEEDED) { const n = lacked(a, g); const q = n > 0 ? gather(a, g, n) : null; if (q) return q; } return null; }
const NIGHT = 8; const CAMP = 400; // sticks that may lie by the fire: with what they carry it burns until the morning; and how far round the heart, squared, they are looked for
/** In a camp without a store: sticks that lie about are taken into the arms by whoever has none and has eaten, before anybody breaks new ones. From 15 on what is laid by the fire is for the night. */
function leftover(w: World, p: Person, t: Town, at: Cell): Plan | null {
  if (hourOf(w.t) >= 15 || isDark(w.t) || !isGrown(w, p) || fuelOf(p.load) || holdsYet(w, p, 'withies') < TWIGS || p.hunger > 0 || p.ate < dayOf(w.t) || feeds(p.load) + p.fed < MEAL) return null;
  const { land } = p; const c = placeOf(w, p); const ix = claimsOf(w, land); const l: (readonly [Thing, number])[] = []; let lack = TWIGS - (p.load.withies ?? 0);
  for (const x of heapsIn(w, land, ix, t)) { const n = (x.holds?.withies ?? 0) - taking(ix, x.id, 'withies'); if (n > 0 && apart2(x.at, at) <= CAMP && sideOf(w, land, x.at) === sideOf(w, land, c) && !others.boar.minds(w, land, x.at) && reach(w, land, x.at, c)) l.push([x, n]); }
  const steps: Step[] = []; for (const [x, n] of l.sort(([x, n], [y, m]) => n - m || num(x.id) - num(y.id))) if (lack > 0) { steps.push(go(x.at), { do: 'take', at: x.id, what: 'withies', n: Math.min(n, lack) }); lack -= n; } // the smallest first, since a heap of three feeds no fire, then the oldest
  return lack > 0 ? null : { from: 'work', why: say('work/heap'), steps, gone: 0, start: c };
}
/** In a camp without a store everybody keeps the sticks for the night in the arms, and with a meal beside them no wood fits in any more. When something is being built and there is wood to be had, all but the food is laid by the fire, where it is burnt at night, and they fetch it; but not while enough lies there already. */
function freed(a: Ask): Plan | null {
  const { w, p, land, c } = a; if (!a.grown || !loads(p.load) || room(a, 'wood') >= 1 || !lacked(a, 'wood')) return null; const food: Goods = {}; for (const g of GOODS) if (FEEDS[g] && p.load[g]) food[g] = p.load[g]!; const keep = borne(food); if (keep >= borne(p.load)) return null; let lie = 0; for (const x of heapsOf(a)) if (apart2(x.at, a.at) <= CAMP) lie += x.holds?.withies ?? 0; if (lie >= NIGHT) return null;
  const l = gather({ ...a, p: { ...p, load: food } }, 'wood', lacked(a, 'wood')); if (!l) return null; const f = burning(a, a.at)?.at ?? a.at; const to = apart2(f, c) <= 9 ? c : stand(w, land, f);
  return { ...l, steps: [...(to === c ? [] : [go(to)]), { do: 'act', act: { kind: 'hands/down', on: to, need: 0, own: 1, data: keep } }, ...l.steps] };
}
const NEEDED: readonly Good[] = [...new Set(Object.values(BUILDS).map((k) => k.of))];
/* ---- the yard ---- */
/** Where the pieces of a yard stand, round about its store: fences, racks, stones at a door. Whoever puts one up stands there. */
const PLOTS = [[-5, 3], [-4, 4], [5, 3], [4, 4], [-6, 1], [6, 1], [-6, -1], [6, -1], [-5, -3], [5, -3], [-3, -4], [3, -4], [-2, 5], [2, 5], [-7, 2], [7, 2], [-7, -2], [7, -2], [-4, -5], [4, -5], [0, 6], [-1, -5], [1, -5], [0, -6]] as const;
export const PIECES = PLOTS.length; const OVER: readonly string[] = ['work/yard', 'work/road', 'hands/heap', 'hands/lying', 'deer/deer']; // what may lie where a piece stands: a piece does not go away for a heap, and a deer goes by itself
export function plotOf(w: Readonly<World>, land: LandId, at: Cell, k: number, things: readonly Thing[] = thingsOf(w as World, land)): Cell | null {
  const [du, dv] = PLOTS[k % PIECES]; const u = (at % WIDE) + du; const v = Math.floor(at / WIDE) + dv; const c = v * WIDE + u; const W = w as World; if (u < 0 || v < 0 || u >= WIDE || v >= HIGH || gridOf(W, land).ground[c] !== '.' || !openAt(W, land, c) || sideOf(W, land, c) !== sideOf(W, land, at)) return null;
  return things.some((x) => !OVER.includes(x.kind) && (x.at === c || x.door === c || x.shut?.some((q) => apart2(q, c) <= 2) || (isLine(x) && cellsOf(x).includes(c)))) || things.some((x) => x.kind === 'work/road' && x.way!.cells.includes(c)) ? null : c;
}
export const yardOf = (w: Readonly<World>, t: Town): Thing | undefined => thingsOf(w as World, t.land, 'work/yard').find((x) => x.town === t.id);
/** What can be made sound, and the work it takes. */
const MENDED: Partial<Record<Kind, number>> = { 'homes/house': 3200, 'river/raft': 1300, 'hands/cart': 1000 };
/** The oldest rough thing, for somebody good at making it. */
function mend(a: Ask): Plan | null {
  const { w, p, land } = a; if (!w.rules.jobs || !a.grown || !others.jobs.is(w, p.id, 'builder')) return null;
  for (const x of [...thingsOf(w, land)].filter((q) => q.n.grade === 'rough' && MENDED[q.kind] && (q.town === a.t.id || q.kind === 'river/raft') && !q.puller && !q.trip && !others.trade.onTrip(w, q) && sideOf(w, land, q.at) === a.side).sort((q, r) => num(q.id) - num(r.id))) if (!count(a.ix, `slot|mend/${x.id}`) && allowed(a, x.at) && fits(a, at75(walk(a, a.o, x.at)) + HOUR + at75(home(a, x.at)))) return plan(a, 'work/mend', [go(stand(w, land, x.at)), { do: 'act', act: { kind: 'jobs/mend', on: x.id, need: MENDED[x.kind]!, trade: 'builder' } }], `mend/${x.id}`, 'builder');
  return null;
}

/* ---- the list ---- */
/** Is there something `hands` sees to: a loaded cart to bring in, or the fire by the store at dusk? */
function forHands(a: Ask): boolean {
  const { w, t, land, at, ix } = a; if (!a.grown || !a.stores.length) return false;
  for (const x of thingsOf(w, land, 'hands/cart')) if (x.town === t.id && !x.trip && !x.puller && x.holds && !others.trade.onTrip(w, x) && PUTS.some((g) => x.holds![g] && space(a, g) > 0) && sideOf(w, land, x.at) === a.side && !count(ix, `slot|hands/cart-${x.id}`) && reach(w, land, x.at, a.o) && a.stores.some((S) => reach(w, land, x.at, S.at, 'cart')) && !steered(w).some((q) => q.land === land && apart2(placeOf(w, q), x.at) <= 25)) return true;
  if (hourOf(w.t) !== 18 || !a.stores.some((x) => fuelOf(x.holds ?? {}))) return false; let f: Thing | null = null; for (const x of thingsOf(w, land, 'hands/fire')) if (apart2(x.at, at) <= 36 && sideOf(w, land, x.at) === a.side && (!f || apart2(x.at, at) < apart2(f.at, at))) f = x;
  return !!f?.light && f.light.to >= 0 && f.light.to - w.t < HOUR && !count(ix, `slot|hands/tend-${f.id}`);
}
/** In the dark, and home is through the river: `homes` leaves up whoever is not tired yet, and `hands` would send them into the water. They lie down in a bed on that side, or by a fire, or wait where they are. */
function overWater(w: World, p: Person, heart: Cell): Plan | null {
  const { land } = p; const c = placeOf(w, p); if (sideOf(w, land, heart) === sideOf(w, land, c) || others.river.dry(w, land, c, heart)) return null;
  const bed = others.homes.bedBy(w, p.id); const x = bed ?? others.night.fireBy(w, land, c); const at = x && sideOf(w, land, x.at) === sideOf(w, land, c) ? x : null; const to = at && (at.beds ? stand(w, land, at.at) : apart2(at.at, c) <= 9 ? c : stand(w, land, at.at + 2));
  return { from: 'work', why: say('work/stay'), steps: [...(to !== null && to !== c ? [go(to)] : []), at ? { do: 'sleep', at: at.id } : { do: 'wait', ticks: isNear(w, land) ? 100 : HOUR }], gone: 0, start: c };
}
const FREE: readonly Good[] = ['water', 'wood', 'withies', 'stone', 'peat', 'iron']; // everybody's: no job goes with them
const FETCHES: Readonly<Record<Job, readonly Good[]>> = { forager: [MEALS], hunter: [MEALS, 'hide'], fisher: [MEALS, 'oil'], builder: [], leader: [], smith: [] };
function next(w: World, p: Person): Plan | null {
  const trip = p.trip ? w.trips[p.trip] : null; if (trip && !(p.stays && (trip.stage === 'meet' || trip.stage === 'there'))) return null;
  const t = w.towns[homeOf(p)]; if (!t || p.land !== t.land || p.hunger >= 3 || p.pulls || p.down !== null || !others.life.met(w) || (p.squad && w.squads[p.squad]?.order.do !== 'camp')) return null;
  const at = heartOf(w, t); const stores = storesOf(w, t.id); if (!stores.length && !others.homes.atWork(w, t.id).length) return leftover(w, p, t, at); // nothing to keep and nothing to build
  const past = (w.t + HOUR) % DAY; const dark = isDark(w.t); const extra = p.worn ? 0 : lateOf(p); const until = 13 * HOUR + (dark ? extra : 0); if (dark) { const stay = overWater(w, p, at); if (stay) return stay; if (past < 13 * HOUR || past >= until) return null; }
  if (past < 10 && num(p.id) % 16 && isNear(w, p.land)) return null; // they get up one after another: `hands` sees to it
  const { land } = p; const here = isNear(w, land); const c = placeOf(w, p); const side = sideOf(w, land, c); const grown = isGrown(w, p); if (!grown && dayOf(w.t) - p.born < 96) return null;
  if (!stores.length && (hourOf(w.t) >= 17 || ((p.hunger > 0 || p.ate < dayOf(w.t) || hourOf(w.t) >= 14) && feeds(p.load) + p.fed < MEAL * (p.hunger ? 2 : 1)))) return null; // whoever has not eaten sees to that first, everybody in the afternoon to the next meal, and at the end of the day to sticks for a fire: all that is for `hands`
  /* a far land lives its hour in one go, by the clock of its beginning: the hour in hand counts as gone, or what is begun last would end in the dark */
  const by = apart2(c, at) <= ABOUT && side === sideOf(w, land, at); // whoever is about the store is reckoned to stand at it: they all get the same answer
  const n = eatsOf(w, t.id); const weak = !grown || p.health <= 6; const sought = n < FEW ? [] : soughtIn(w, land);
  const tops = n < FEW ? 0 : topsOf(w, p); const mark = n < FEW ? 0 : stateOf(w, t); const told = !!w.rules.jobs && grown && others.jobs.asked(w, p.id); const none = !told && nothingFor(w, p, sought, num(t.id), tops, grown, weak, mark); if (none && !laden(p) && (apart2(c, at) <= 4 || !atHand(w, t, at, c))) return null; // the same answer as the one before them, and nothing at their feet
  const ix = claimsOf(w, land); const end = w.t - past + until - (here ? 0 : HOUR) - (by ? 85 : 0); const shelf = stores.length > 1 ? shelvesBy(w, t.id, c) : shelvesOf(w, t.id);
  const a: Ask = { w, p, t, at, stores: shelf.all, shelf, deals: null, rooms: null, c, o: by ? at : c, land, grown, weak, side, ix, by, sought, tops, mark, kept: false, asks: null, lies: null, free: null, end, n, job: w.rules.jobs ? others.jobs.jobOf(w, p.id) : null, home: costTo(w, land, at), minds: others.boar.minds, have: {}, lack: {}, most: {}, more: {}, space: {}, open: null, lines: null, sites: null, much: roomOf(shelf), lie: -1, told };
  if (!laden(p) && grown) { const l = homeward(a, false); if (l) return l; } if (home(a, c) >= NONE) return null; if (sideOf(w, land, at) !== side) return grown && !laden(p) ? homeward(a, true) : null; if (!laden(p) && forHands(a)) return null; if (p.load.meat && burning(a, c)) return null; // `hands` cooks it
  return some(a, none) ?? (grown && !laden(p) ? homeward(a, true) : null);
}
/** Does something of the town's lie at their feet? */
const atHand = (w: World, t: Town, at: Cell, c: Cell): boolean => { for (const x of thingsOf(w, t.land, 'hands/heap')) if (x.town === t.id && !x.trip && apart2(x.at, c) <= FEET && apart2(x.at, at) > 4) return true; return false; };
/* What nobody found is not looked for again, by those like them or, of one line of the list, by anybody: for the hour a far land lives in one go, and near for a few seconds. `soughtIn` keeps the numbers, in the world. */
const FEW = 24; // people: in a small town each looks for themselves, since the next may find what this one has just made ready
const PACKED = 18; const HAUL = 20; const SITE = 21; const SOON = 23; const FIRST = 24; const FOURTH = 25; const REST = 26; // the goods come before, by their place in GOODS
const WOOD = GOODS.indexOf('wood');
const noOf = (town: number, tops: number, q: number, mark = 0): number => -(((mark * 65_536 + town) * 256 + tops) * 32 + q);
/** How far everything is that is being built for a town, in one number: once a piece is brought or put on, it is another, and what there was nothing to do at is looked at again. 0: nothing is. */
const stateOf = (w: World, t: Town): number => { let k = 0; for (const x of others.homes.atWork(w, t.id)) k = (k * 31 + num(x.id) * 7 + Number(x.n.built ?? 0) * 101 + Math.floor((x.room ?? 0) * 4) * 13 + 1) % 65_521; return k; };
/** What others cannot do and they can: the jobs they are a master of, whether they have something to hunt with, an axe, a pickaxe, and whether they are a blacksmith. Such a person looks for themselves at what is asked for, and what they find nothing of nobody else would. */
const topsOf = (w: World, p: Person): number => { let k = 0; const smith = w.rules.jobs && others.jobs.is(w, p.id, 'smith') ? SMITH : 0; if (w.rules.jobs) for (const j of TRADES) if ((p.practice[j] ?? 0) > 0) k = k * 2 + (others.jobs.level(w, p.id, j) === 10 ? 1 : 0); else k *= 2; return k * 4 + (armed(p) ? ARMED : 0) + (has(p, 'axe') ? 1 : 0) + (has(p, 'pickaxe') ? PICKS : 0) + smith; };
const ARMED = 2; const PICKS = 64; const SMITH = 128; const HIDE = GOODS.indexOf('hide'); const IRON = GOODS.indexOf('iron'); const EATEN = GOODS.indexOf(MEALS); // a deer is had with a spear or a bow only: whoever has none says nothing about it for those who have
const HUNT = 2400; // ticks for one deer where nobody sees it
const lineNo = (a: Ask, q: number): number => noOf(num(a.t.id), q >= SITE && q <= FOURTH ? a.tops : q === WOOD ? a.tops & 1 : q === HIDE || q === EATEN ? a.tops & ARMED : q === IRON ? a.tops & PICKS : 0, q, about(q) ? a.mark : 0);
/** Is it about what is being built, or about the whole list? */
const about = (q: number): boolean => q >= SITE || q === BOTH;
const gone = (a: Ask, q: number): boolean => a.sought.includes(lineNo(a, q)) && (a.by || q !== 0); // further off there may be a tree by them
/** Nothing found: for them, and for all who can do no more than they can. */
const note = (a: Ask, q: number): void => { const t = num(a.t.id); const m = about(q) ? a.mark : 0; for (const k of new Set([a.tops, a.tops & (ARMED | 1), a.tops & ARMED, a.tops & PICKS, a.tops & 1, 0])) a.sought.push(noOf(t, k, q, m)); };
/** Whether what they find nothing of nobody else would: grown and well, by the store, with free arms. */
const like = (a: Ask): boolean => a.by && a.grown && !a.weak && !laden(a.p);
/** One line of the list. */
function line<T>(a: Ask, q: number, look: () => T | null): T | null { if (gone(a, q)) return null; const r = look(); if (r === null && like(a) && !(q >= SITE && a.kept)) note(a, q); return r; }
/** Is anything being built for the town? */
const builds = (a: Ask): boolean => others.homes.atWork(a.w, a.t.id).length > 0;
/* Whoever has been down the whole list for nothing speaks for others: somebody who can mend for everybody, any other grown one in health for all who cannot, the weak for the weak and a child for children. Whoever carries more than two loads is choosier about hauling, and speaks for their like. */
const MENDER = 27; const ANYBODY = 28; const WEAK = 29; const CHILD = 30; const LADEN = 31; const BOTH = 19; // a mender with a pack

const speaksFor = (w: World, p: Person, grown: boolean, weak: boolean): number => (!grown ? CHILD : weak ? WEAK : w.rules.jobs && others.jobs.is(w, p.id, 'builder') ? (bears(w, p) > 2 ? BOTH : MENDER) : bears(w, p) > 2 ? LADEN : ANYBODY);
const nothingFor = (w: World, p: Person, sought: readonly number[], town: number, tops: number, grown: boolean, weak: boolean, mark: number): boolean => { const has = (q: number): boolean => sought.includes(noOf(town, tops, q, mark)); if (has(MENDER)) return true; const me = speaksFor(w, p, grown, weak); return me !== MENDER && (has(me) || (me !== BOTH && has(ANYBODY)) || (me === CHILD && has(WEAK))); };
/** The list, unless somebody has been down it and found nothing. */
function some(a: Ask, none: boolean): Plan | null {
  if (loads(a.p.load)) { const l = bringing(a); if (l) return l; } if (!laden(a.p) && atHand(a.w, a.t, a.at, a.c)) { const l = atFeet(a, lying(a)); if (l) return l; } // what goes nowhere stays in the arms, and they go on with what is left of them
  if (none) return null; const r = listed(a); const first = r && equip(a, r); if (first) return first; if (!r && a.by && !laden(a.p) && !a.kept) note(a, speaksFor(a.w, a.p, a.grown, a.weak)); return r;
}
let turn = 0;
/** Has anything in a store, on the ground or among the promises become another since it was last looked at? */
function fresh(w: World, land: LandId, ix: Claims): boolean {
  const l = w.lands[land]; const { as } = ix; if (ix.moved === moves.all && as[0] === ix.turn && as[1] === w.t) return false; ix.moved = moves.all; let i = 0; let yes = ix.slice !== w.slices.work; ix.slice = w.slices.work; const lie = thingsOf(w, land); if (ix.things !== lie) { ix.things = lie; yes = true; } let any = false; const see = (n: number): void => { if (as[i] !== n) { as[i] = n; yes = true; } i++; };
  see(ix.turn); see(w.t); see(l.stamp); see(l.felled.length); see(moves.sets); for (const x of thingsOf(w, land, 'homes/barrel')) see(x.holds?.water ?? 0); see(-1); const all = yes; let n = 0; for (const x of townsOf(ix, w, land)) { yes = false; see(eatsOf(w, x.id)); for (const k of x.keeps) see(k.n * 16 + GOODS.indexOf(k.what)); see(-1); see(shelvesOf(w, x.id).at); see(-2); if (yes) { ix.vers[n] = turn++; any = true; } n++; } return all || any;
}
/** How much of a line is as much as anybody brings: twice its number, or what there is room for. Baskets are kept at the number itself, or one good would push out the others. */
function upTo(a: Ask, g: Good): number {
  return a.most[g] ??= keeps(a, g);
}
function keeps(a: Ask, g: Good): number {
  const k = (pegs(a).find((k) => k.what === g)?.n ?? 0); if (g === 'water') return 2 * k; if (g === 'iron') return k + (a.w.rules.iron ? others.iron.ironFor(a.w, a.t.id) : 0); /* no more than is asked for, and what the tools take: a rock is soon used up */ if (a.much < SMALL) return k; const R = Math.floor((a.much * 17) / 20); const T = Math.max(1, sumOf(pegs(a))); const n = R >= 2 * T ? 2 * k : Math.max(k, Math.floor((k * R) / T)); return g === 'wood' ? Math.max(n, Math.min(TIMBER, Math.floor(R / 4))) : n;
}
const sums = new WeakMap<readonly Keep[], number>(); // a list of numbers is never changed, only another put in its place
const sumOf = (l: readonly Keep[]): number => { let n = sums.get(l); if (n === undefined) { n = 0; for (const k of l) if (k.what !== 'water') n += k.n * SIZE[k.what]; sums.set(l, n); } return n; };
const over = (a: Ask, g: Good): boolean => have(a, g) >= upTo(a, g);
/** Something in the arms, on the home ground: to where it goes, and more of the same on the way if there is room. */
function bringing(a: Ask): Plan | null {
  const { w, p, t, at, c } = a;
  if (p.load.water) { const x = barrelsOf(w, t).find((b) => fitsIn(b, 'water') > 0); return x ? plan(a, 'work/water', [go(x.at), { do: 'put', at: x.id, what: 'water', n: p.load.water }]) : null; }
  const load = spare(a); const g = PUTS.find((k) => load[k]); if (!g || (g === 'seed' && !laden(p))) return null; const line = FEEDS[g] ? MEALS : g; if (room(a, g) > 0 && !over(a, line) && apart2(c, at) > 8) { const heaps = lying(a); const s = heaps.filter((x) => apart2(x.at, c) <= BESIDE && ALL[line].some((k) => free(a, x, k) > 0)).reduce<Source | null>((b, x) => least(b, fetch(a, x, line, heaps)), null); if (s && fits(a, s.ticks)) return give(a, s); }
  const steps = drop(a, c, load); return steps.length ? plan(a, 'work/home', steps) : null;
}
/** What lies at their feet: nobody leaves behind what they have just cut. */
function atFeet(a: Ask, heaps: readonly Thing[]): Plan | null {
  const { c, at, grown } = a; const feet = heaps.filter((x) => apart2(x.at, c) <= FEET && apart2(x.at, at) > 4);
  for (const x of feet) for (const g of GOODS) if (free(a, x, g) > 0 && (grown || FEEDS[g]) && (!over(a, FEEDS[g] ? MEALS : g) || lacked(a, g) > 0)) { const s = fetch(a, x, FEEDS[g] ? MEALS : g, heaps); if (s && fits(a, s.ticks)) return give(a, s); } return null;
}
/** Asked to build, with something begun, and there is too little to eat for the next morning. */
const hasty = (a: Ask): boolean => a.told && a.job === 'builder' && a.stores.length > 0 && builds(a) && !fed(a);
const fed = (a: Ask): boolean => !a.stores.length || heldOf(a.w, a.t.id, MEALS) >= a.n;
function listed(a: Ask): Plan | null {
  const { w, t, grown } = a;

  /* what the town is short of */
  const night = isDark(w.t); /* what they drink was drunk at dusk: the next is fetched by daylight */ let known: { g: Good; k: number; h: number; i: number }[] | null = null; const lines = () => known ??= pegs(a).filter((k) => k.n > 0 && !(night && k.what === 'water')).map((k, i) => ({ g: k.what, k: k.n, h: have(a, k.what), i })).sort((x, y) => x.h * y.k - y.h * x.k || x.i - y.i); /* most who ask are done before they are wanted */ const none = new Set<Good>();
  const bring = (g: Good, to = upTo(a, g)): Plan | null => { if (none.has(g)) return null; const q = line(a, GOODS.indexOf(g), () => (g === 'water' ? (grown ? water(a) : null) : gather(a, g, to - have(a, g)))); if (!q) none.add(g); return q; }; // what there was none of is not looked for twice
  const asks = (q: number, from: number, to: number): Plan | null => (grown ? line(a, q, () => { for (const k of asked(a)) if (k.rank >= from && k.rank < to) { const r = takeOn(a, k); if (r) return r; } return null; }) : null); const sites = (): Plan | null => (builds(a) ? line(a, SITE, () => forSites(a)) : null);
  if (!a.stores.length) return asks(FIRST, -99, 99) ?? sites() ?? freed(a) ?? leftover(w, a.p, t, a.at);
  const up = (g: Good): Plan | null => (pegs(a).some((k) => k.what === g && k.n > 0) && have(a, g) < upTo(a, g) ? bring(g) : null); const spear = (): Plan | null => (a.job === 'hunter' && !armed(a.p) && (have(a, MEALS) < upTo(a, MEALS) || have(a, 'hide') < upTo(a, 'hide')) ? arming(a, 'spear') : null);
  /* whoever was given a job begins with it as soon as there is work of that sort, and the next morning's food is there */
  if (a.told && a.job === 'smith') { const q = smithing(a); if (q) return q; }
  if (a.told && a.job !== 'leader' && a.job !== 'smith' && fed(a)) { let q: Plan | null = null; for (const k of asked(a)) if ((k.trade === a.job || (a.job === 'builder' && k.id.startsWith('homes/timber-'))) && (q = takeOn(a, k))) return q; q = a.job === 'builder' ? sites() ?? (lines().some(({ g, k, h }) => g === 'water' && h * 2 < k) && builds(a) ? bring('water') : null) ?? mend(a) : a.job === 'hunter' ? spear() ?? up('hide') ?? up(MEALS) : a.job === 'fisher' ? up('oil') ?? up(MEALS) : up(MEALS); if (q) return q; }
  if (hasty(a) && !night) { const q = bring(MEALS, a.n); if (q) return q; } // too little for the morning: that first, no more of it than is missing, and then the house
  const pot = cook(a); if (pot) return pot;
  for (const { g, k, h } of lines()) if (h * 2 < k && (g === MEALS || g === 'water' || g === 'wood')) { const q = bring(g); if (q) return q; }
  const first0 = asks(FIRST, -99, 4) ?? sites(); if (first0) return first0;
  if (!w.rules.trade && lines().length) { const q = gone(a, HAUL) ? null : line(a, bears(w, a.p) === 2 ? HAUL : PACKED, () => haul(a)); if (q) return q; }
  const own = a.job ?? 'forager'; for (const { g, k, h } of lines()) if (h < k && (h * 2 < k || FREE.includes(g) || FETCHES[own].includes(g))) { const q = bring(g); if (q) return q; }
  const fourth = asks(FOURTH, 4, 5); if (fourth) return fourth;

  /* their job, up to twice the number */
  const timber = (n: number): Plan | null => (grown && have(a, 'wood') < Math.min(n, upTo(a, 'wood')) ? bring('wood') : null); const begun = (): Plan | null => asks(SOON, 5, 99);
  const fire = timber(FIRE); if (fire) return fire;
  if (grown && !night && have(a, 'iron') < upTo(a, 'iron')) { const q = bring('iron'); if (q) return q; } // for the tools that are to be made
  if (grown && !night) { const q = digging(a); if (q) return q; }
  const job = a.job === 'builder' ? mend(a) ?? begun() ?? timber(TIMBER) : a.job === 'hunter' ? spear() ?? up('hide') ?? up(MEALS) : a.job === 'fisher' ? up('oil') ?? up(MEALS) : a.job === 'forager' ? up(MEALS) ?? up('wood') : null; if (job) return job;

  /* anything left */
  const more = begun() ?? timber(TIMBER); if (more) return more;
  const s = line(a, REST, () => heapsOf(a).reduce<Source | null>((b, x) => { const g = GOODS.find((k) => k !== 'water' && free(a, x, k) > 0 && lacked(a, k) + brings(a, k) > 0); return g && (!b || atLeast(a, x, Math.max(1, room(a, g))) <= b.score) && yields(a, x) ? least(b, fetch(a, x, g, null)) : b; }, null)); if (s && fits(a, s.ticks)) { const x = s.steps.find((q) => q.do === 'take'); return x?.do === 'take' ? all(a, FEEDS[x.what] ? MEALS : x.what, s, 0, true) : give(a, s); } // nothing is left lying about that there is room for
  for (const { g } of lines()) { const q = up(g); if (q) return q; }
  if (grown && a.n >= 8 && have(a, 'withies') < 1 && yokes(a) < Math.floor(a.n / 8)) return bring('withies', TWIGS); // for a yoke
  return null;
}

/* ---- what can be done from here ---- */
function offersFor(w: World, p: Person): Offer[] {
  if (p.down !== null || !isGrown(w, p)) return []; const { land } = p; const c = placeOf(w, p); const out: Offer[] = [];
  if (p.back === null) { const no = lack(w, p, 'withies', 1) ?? lack(w, p, 'wood', 1); out.push({ act: { kind: 'work/yoke', on: c, need: 400, own: 1 }, say: say('work/yoke-make'), make: 'hands', cost: { wood: 1, withies: 1 }, ...(no ? { whyNot: no } : {}), rank: no ? 9 : 7 }); }
  if (p.pulls) return out;
  const t = w.towns[homeOf(p)]; const S = t && w.things[t.store]; if (S && t.land === land && apart2(S.at, c) <= YARD && sideOf(w, land, S.at) === sideOf(w, land, c) && gridOf(w, land).ground[c] === '.') out.push({ act: { kind: 'work/yard', on: c, need: 900, own: 1, trade: 'builder' }, say: say('work/yard-more'), rank: 9, ...(feeds(stock(w, t.id)) + feeds(p.load) < eatsOf(w, t.id) * MEAL ? { whyNot: say('work/food-first') } : {}) });
  return out;
}
const ready = (_w: World, p: Person, act: Act): boolean => act.kind !== 'work/yoke' || (!!p.load.wood && !!p.load.withies);
function done(w: World, p: Person, act: Act): Effect[] {
  if (act.kind === 'work/yoke') return p.back !== null ? [] : [{ do: 'pay', at: p.id, cost: { wood: 1, withies: 1 }, then: [{ do: 'person', who: p.id, set: { back: 'yoke' } }] }];
  if (act.kind !== 'work/yard') return []; const t = w.towns[homeOf(p)]; const S = t && w.things[t.store]; if (!S || t.land !== p.land || apart2(S.at, placeOf(w, p)) > YARD) return []; const x = yardOf(w, t);
  return x ? [{ do: 'set', id: x.id, set: { n: { pieces: Number(x.n.pieces) + 1 } } }] : [{ do: 'thing', kind: 'work/yard', land: p.land, at: S.at, more: { town: t.id, n: { pieces: 1 } } }];
}

/* ---- what the panel sends ---- */
/** What a line may be set to at most: the peg stops there. */
export const pegTop = (what: Good, people: number): number => { const n = Math.max(12, people); return Math.min(TOP, what === MEALS ? 16 * n : what === 'water' ? 2 * n : 16 * Math.ceil(n / 3)); };
function entry(w: World, e: PartEntry & { by: string }): Effect[] {
  const d = e.d as { town?: unknown; what?: unknown; n?: unknown } | null; if (e.k !== 'work/keep' || !d || typeof d !== 'object' || typeof d.town !== 'string' || !Object.hasOwn(w.towns, d.town)) return []; const t = w.towns[d.town as TownId]; const s = sliceOf(w);
  const what = d.what as Good; const n = d.n as number; if (!GOODS.includes(what) || what === 'meat' || what === 'gold' /* no good to keep: it goes to the city */ || (FEEDS[what] && what !== MEALS) || !Number.isInteger(n) || n < -1 || n > TOP) return []; const by = { ...s.by[t.id] }; if (e.by === 'u0' && by[what] === 1) return []; const now = linesOf(w, t); // in its first hour a town has lines that are not written down yet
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
  const out: Effect[] = []; const s = sliceOf(w); const did: Slice['did'] = {}; const towns = townsIn(w, land).filter((t) => eatsOf(w, t.id) > 0); if (!towns.length) return out;
  for (const p of peopleIn(w, land)) if (!p.by && p.plan?.from === 'work') { const n = did[homeOf(p)] ??= { ...s.did[homeOf(p)] }; n[p.plan.why.key] = (n[p.plan.why.key] ?? 0) + 1; }
  /* whoever was asked to build and went for food first lets it be once there is enough: their own work keeps what is done of it */
  if (w.rules.jobs && !isDark(w.t) && hourOf(w.t) < 17) for (const t of towns) { if (heldOf(w, t.id, MEALS) < eatsOf(w, t.id) || !others.homes.atWork(w, t.id).some((x) => x.holds?.[BUILDS[builtOf(x)].of])) continue; for (const p of peopleIn(w, land)) if (!p.by && homeOf(p) === t.id && p.plan?.from === 'work' && p.plan.trade && p.plan.trade !== 'builder' && others.jobs.asked(w, p.id) && others.jobs.jobOf(w, p.id) === 'builder') { const s0 = p.plan.steps[0]; if (s0?.do === 'go' || (s0?.do === 'act' && s0.act.own)) out.push({ do: 'plan', who: p.id, plan: null }); } }
  /* at dusk they leave shared work half done, near the store as well: `night` only calls in who is far off. The torch it has them tie first stays in the plan */
  if (hourOf(w.t) === 19) for (const p of peopleIn(w, land)) { if (p.by || p.plan?.from !== 'work') continue; const k = p.plan.steps.findIndex((x) => x.do === 'act' && !x.act.own); if (k < 0) continue; const rest = p.plan.steps.slice(0, k); const t = w.towns[homeOf(p)]; const idle = rest.every((x) => x.do === 'act' && x.act.kind === 'night/sticks') && !!t && t.land === land && apart2(placeOf(w, p), heartOf(w, t)) <= NEAR; /* no torch for a few steps home */ out.push({ do: 'plan', who: p.id, plan: idle ? null : { ...p.plan, steps: rest } }); }
  /* the store was emptied before they came to it: nobody walks to another town to bring nothing */
  for (const p of peopleIn(w, land)) if (!p.by && p.plan?.slot?.startsWith('haul/') && !laden(p) && p.plan.steps.some((x) => x.do === 'put') && !p.plan.steps.some((x) => x.do === 'take')) out.push({ do: 'plan', who: p.id, plan: null });
  for (const t of towns) if (!s.by[t.id] && (!t.keeps.length || roomOf(shelvesOf(w, t.id)) < SMALL)) { const keeps = pegged(w, t); if (!same(keeps, t.keeps)) out.push({ do: 'town', id: t.id, set: { keeps } }); } // a camp gets its first numbers with its first basket, and others with the next
  if (Object.keys(did).length) out.push({ do: 'slice', value: { ...s, did: { ...s.did, ...did } } satisfies Slice }); return out;
}
/** What a town's hours went on, in the words of `words.ts`. Whatever another part asked for is told as that part's. */
const TOLD: Readonly<Record<string, string>> = { heap: 'heap', home: 'heap', fell: 'fell', gather: 'gather', line: 'line', snare: 'snare', hunt: 'hunt', cook: 'cook', water: 'water', withies: 'withies', stone: 'stone', haul: 'haul', 'haul-for': 'haul', back: 'haul', 'back-empty': 'haul', mend: 'mend' };
const reason = (key: string): string => { const [q, k] = key.split('/'); return q === 'work' ? TOLD[k] ?? 'gear' : q === 'homes' ? 'build' : q === 'river' ? 'river' : 'other'; };
function dawn(w: World, land: LandId): Effect[] {
  const out: Effect[] = []; const s = sliceOf(w); const did = { ...s.did }; const line = { ...s.line }; let news = false;
  for (const t of townsIn(w, land)) {
    if (!eatsOf(w, t.id)) continue; const keeps = pegged(w, t, s.by[t.id]); if (!same(keeps, t.keeps)) out.push({ do: 'town', id: t.id, set: { keeps } });
    const sum: Record<string, number> = {}; for (const k in s.did[t.id] ?? {}) sum[reason(k)] = (sum[reason(k)] ?? 0) + s.did[t.id][k]; let best = ''; for (const k of Object.keys(sum).sort()) if (!best || sum[k] > sum[best]) best = k; if (!best) continue;
    let low: { what: Good; n: number; of: number } | null = null; for (const { what, n } of keeps) { if (what === 'water' || !n || !brought(w, t, what)) continue; const has = heldOf(w, t.id, what); if (has < n && (!low || has * low.of < (low.of - low.n) * n)) low = { what, n: n - has, of: n }; } // the barrel was drunk dry last evening, as it should be
    line[t.id] = low ? say(`work/day-${best}-short`, { ...low, what: low.what === MEALS ? 'meals' : low.what }) : say(`work/day-${best}`); delete did[t.id]; news = true; out.push({ do: 'news', weight: 1, who: [], at: t.at, land, say: line[t.id] });
  }
  if (news) out.push({ do: 'slice', value: { ...s, did, line } satisfies Slice }); return out;
}
/** Nobody hauls by themselves any more where there is `trade`. A haul that was under way when an older game was saved is carried to its end: the load for the way home, which was only looked for over there, is in the plan from now on. */
function ended(w: World): void {
  for (const id of Object.keys(w.people).sort() as Person['id'][]) {
    const p = w.people[id]; const { plan } = p; if (p.by || !plan?.slot?.startsWith('haul/')) continue; const [what, a, b, good, n, back, k0] = plan.slot.split('/'); const k = Number(k0); const home = w.towns[a as TownId]; if (!home || !w.towns[b as TownId] || !(k > 0)) continue;
    const g = back as Good; const S = [...storesOf(w, b as TownId)].sort((x, y) => (y.holds?.[g] ?? 0) - (x.holds?.[g] ?? 0) || num(x.id) - num(y.id))[0]; const H = storesOf(w, home.id).find((x) => fitsIn(x, g) >= k) ?? w.things[home.store]; if (!S?.holds?.[g] || !H) continue;
    plan.steps.push(go(S.at), { do: 'take', at: S.id, what: g, n: k }, ...(others.river.by(w, p.land, S.at, H.at) ?? []).map(go), go(H.at), { do: 'put', at: H.id, what: g, n: k }); plan.slot = [what, a, b, good, n, back, 0].join('/');
  }
}
/** The great way is laid no more. What was laid of one goes into the road it belongs to, so that every cell of it stays. */
function upgrade(slice: unknown, from: number, w: World): unknown {
  if (from > 0 && from < 4) ended(w);   if (from !== 1 || !slice) return slice; const { way, ...rest } = slice as Slice & { way?: Record<TownId, { to: string | null; laid: Cell[] }> };
  for (const id of Object.keys(way ?? {}).sort() as TownId[]) { const { to, laid } = way![id]; const t = w.towns[id]; if (!t || !laid?.length) continue; const old = Object.values(w.things).find((x) => x.kind === 'work/road' && x.town === id && x.n.place === to); if (old?.way) old.way = { ...old.way, cells: [...old.way.cells, ...laid] }; else { const x: Thing = { id: `x${w.next++}`, kind: 'work/road', land: t.land, at: w.things[t.store]?.at ?? laid[0], town: id, way: { cells: [...laid], pace: 115, cart: 1, beast: 1 }, n: { place: to ?? 'camp' } }; w.things[x.id] = x; } }
  return rest;
}

export const part: Part = {
  name: 'work', version: 4, text, upgrade, things: { yard: { label: 'Yard' }, road: { label: 'Big road' } }, // no road is laid any more: older games have some
  offers: offersFor, ready, done, entry, next, hour, dawn,
};
/** Is there any of it to be had for what is being built: in a store, in a heap, or out on the land by the town? */
function can(w: World, town: TownId, g: Good): boolean {
  const t = w.towns[town]; if (!t) return false; if ((stock(w, town)[g] ?? 0) > (g === 'wood' ? KEEP : 0)) return true; const { land } = t; const at = heartOf(w, t); if (g === 'wood' ? treesBy(w, land, at).length > 0 : g === 'withies' ? cellsBy(w, land, at).length > 0 : g === 'stone' && others.hands.stonesOf(w, land).some((c) => sideOf(w, land, c) === sideOf(w, land, at) && reach(w, land, at, c))) return true;
  return thingsOf(w, land, 'hands/heap').some((x) => x.town === town && !!x.holds?.[g]);
}
export const offers = { can, hungry: (w: World, town: TownId): boolean => { const t = w.towns[town]; return !!t && heldOf(w, town, MEALS) < keepOf(w, t, MEALS); }, lacks: (w: World, town: TownId): Goods => against(w, town, -1), spare: (w: World, town: TownId): Goods => against(w, town, 1) };

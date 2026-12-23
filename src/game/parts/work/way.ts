/* The great way: a laid way from a town's store to every place of its land that can be walked to, two cells at a time. */
import { HIGH, WIDE, type Cell, type Effect, type Good, type Goods, type Person, type PlaceName, type Say, type Survey, type Thing, type Town, type TownId, type World } from '../../types.ts';
import { apart2, cost, field, flight, gridOf, openAt, placeOf, reach, sideOf, stand, thingsOf } from '../../core.ts';
import { offers as others } from '../../offers.ts';
import { heads } from './claims.ts';

export interface Way { to: PlaceName | null; told: 0 | 1; done: PlaceName[]; wide: 0 | 1 | 2 | 3; laid: Cell[] }
export interface Slice { did: Record<TownId, Record<string, number>>; line: Record<TownId, Say>; by: Record<TownId, Partial<Record<Good, 1 | 2>>>; way: Record<TownId, Way> }
const NEW: Slice = { did: {}, line: {}, by: {}, way: {} };
export const sliceOf = (w: Readonly<World>): Slice => { const s = w.slices.work as Slice | undefined; return !s ? NEW : s.did && s.line && s.by && s.way ? s : { ...NEW, ...s }; };
export const wayOf = (w: Readonly<World>, town: TownId): Way => sliceOf(w).way[town] ?? { to: null, told: 0, done: [], wide: 0, laid: [] };

export const STRETCH = 9600; export const LOADS = 4; export const HANDS = 4; const CROWD = 12; // ticks; loads; how many have room at one stretch; people before a town begins by itself
const GOAL: readonly PlaceName[] = ['camp', 'shallows', 'crag', 'bog', 'water', 'tower', 'meadow'];
const NB = [1, -1, WIDE, -WIDE, WIDE + 1, WIDE - 1, 1 - WIDE, -WIDE - 1] as const;
const at = (w: World, t: Town): Cell => stand(w, t.land, w.things[t.store]?.at ?? t.at);
/** The places of its land a way can go to: over dry ground, and neither onto ground the boar minds nor across it. Nobody works there, so a way across was begun and never ended, and no other was. */
export function placesOf(w: World, t: Town): PlaceName[] {
  const { places } = w.lands[t.land].survey; const from = at(w, t);
  return GOAL.filter((n) => { const c = places[n]; return c !== undefined && apart2(c, from) > 25 && others.river.dry(w, t.land, from, c) && reach(w, t.land, c, from) && !others.boar.minds(w, t.land, c) && !pathTo(w, t, c).some((q) => others.boar.minds(w, t.land, q)); });
}
/** The path from the store, cell by cell: found from its far end, since there is a map about every store as it is, and straight on before it goes aslant, so that it leaves the store aslant. */
function path(w: World, t: Town, to: Cell): Cell[] {
  const from = at(w, t); let c = stand(w, t.land, to); const f = field(w, t.land, from, c); const { pace } = gridOf(w, t.land); const on = (a: Cell, b: Cell): number => { const slow = Math.min(pace.foot[a] || 100, pace.foot[b]); return slow ? Math.floor((flight(a, b) * 100) / slow) : -1; }; const l: Cell[] = [];
  for (let i = 0; i < 400 && c !== from; i++) { let best = c; for (const d of NB) { const n = c + d; if (n < 0 || n >= WIDE * HIGH || Math.abs((n % WIDE) - (c % WIDE)) > 1 || f[n] >= f[best]) continue; best = n; if (f[c] - f[n] === on(c, n)) break; } if (best === c) return []; l.push(c); c = best; } l.reverse(); const S = w.things[t.store]?.at; return S === undefined ? l : l.filter((q) => apart2(q, S) > 4); // beside the store nobody would see them at it
}
/** Where a cell of it can lie: dry open ground on the store's bank. Over the river it goes as far as the crossing. */
const fit = (w: World, t: Town, have: ReadonlySet<Cell>) => { const { ground } = gridOf(w, t.land); const side = sideOf(w, t.land, at(w, t)); return (c: Cell): boolean => c >= 0 && c < WIDE * HIGH && !have.has(c) && !'~:='.includes(ground[c]) && openAt(w, t.land, c) > 0 && sideOf(w, t.land, c) === side; };
export const overRiver = (w: World, t: Town, place: PlaceName): boolean => { const c = w.lands[t.land].survey.places[place]; return c !== undefined && sideOf(w, t.land, c) !== sideOf(w, t.land, at(w, t)); };
const kept = new WeakMap<object, { roads: Set<Cell>; paths: Map<string, Cell[]> }>(); // by the grid of a land, which is a new one whenever a way opens or shuts
function keptOf(w: World, t: Town): { roads: Set<Cell>; paths: Map<string, Cell[]> } { const g = gridOf(w, t.land); let m = kept.get(g); if (!m) { kept.set(g, m = { roads: new Set(), paths: new Map() }); for (const x of thingsOf(w, t.land, 'work/road')) for (const c of x.way!.cells) m.roads.add(c); } return m; }
function pathTo(w: World, t: Town, to: Cell): Cell[] { const { paths } = keptOf(w, t); const key = `${t.id}|${at(w, t)}|${to}`; let l = paths.get(key); if (!l) paths.set(key, l = path(w, t, to)); return l; }
/** What is still to be laid of the way in hand, in stretches of two cells, the nearest first. */
const last = new WeakMap<Way, { t: Town; g: object; out: Cell[][]; n: number; hand: Cell[][] }>();
export function stretches(w: World, t: Town): Cell[][] {
  const y = wayOf(w, t.id); if (!y.to) return []; const g = gridOf(w, t.land); const k = last.get(y); if (k && k.t === t && k.g === g) return k.out; const out = laidOut(w, t); last.set(y, { t, g, out, n: 0, hand: [] }); return out;
}
function laidOut(w: World, t: Town): Cell[][] {
  const y = wayOf(w, t.id); const to = y.to && w.lands[t.land]?.survey.places[y.to]; if (to === null || to === undefined) return [];
  const way = pathTo(w, t, to); const have = new Set<Cell>(y.laid); const { roads } = keptOf(w, t);
  const fits = fit(w, t, have); const good = (c: Cell): boolean => !roads.has(c) && fits(c); const l: Cell[] = [];
  for (const c of way) { const side = y.wide === 0 ? [0] : y.wide === 1 ? [WIDE, 1] : y.wide === 2 ? [-WIDE, -1] : [2 * WIDE, 2]; for (const d of side) if (good(c + d)) { have.add(c + d); l.push(c + d); break; } }
  const out: Cell[][] = []; for (let i = 0; i < l.length; i += 2) out.push(l.slice(i, i + 2)); return out;
}
/** How many of a town are at it at once: a quarter, and nobody in a small town that was not told. */
export const most = (w: World, t: Town): number => { const n = heads(w, t.id); return wayOf(w, t.id).told ? Math.max(1, Math.floor(n / 4)) : n < CROWD ? 0 : Math.floor(n / 4); };
/** The stretches in hand: as many in a row as those people need, and one for whoever is steered. */
export const inHand = (w: World, t: Town): Cell[][] => { const n = Math.ceil(most(w, t) / HANDS); if (!n) return NO_STRETCH; const l = stretches(w, t); const k = last.get(wayOf(w, t.id)); if (!l.length || !k) return NO_STRETCH; if (k.n !== n) { k.n = n; k.hand = l.slice(0, n); } return k.hand; };
const NO_STRETCH: Cell[][] = [];
/** The heaps that count for a stretch: within 3 cells of it, on its bank. */
export const heapsBy = (w: World, t: Town, c: Cell): Thing[] => thingsOf(w, t.land, 'hands/heap').filter((x) => !x.trip && (x.town === t.id || x.town === null) && apart2(x.at, c) <= 9 && sideOf(w, t.land, x.at) === sideOf(w, t.land, c));
export function piled(l: readonly Thing[]): Goods { const g: Goods = {}; for (const x of l) for (const k of ['stone', 'wood'] as const) if (x.holds?.[k]) g[k] = (g[k] ?? 0) + x.holds[k]!; return g; }
export const matter = (g: Goods): 'stone' | 'wood' | null => ((g.stone ?? 0) >= LOADS ? 'stone' : (g.wood ?? 0) >= LOADS ? 'wood' : null);
/** The town and the stretch somebody stands at, within 2.4 cells. */
export function stretchAt(w: World, p: Person): { t: Town; s: Cell[] } | null {
  const c = placeOf(w, p); let best: { t: Town; s: Cell[] } | null = null;
  for (const t of Object.values(w.towns)) if (t.land === p.land) for (const s of inHand(w, t)) if (apart2(s[0], c) <= 6 && sideOf(w, p.land, s[0]) === sideOf(w, p.land, c) && (!best || apart2(s[0], c) < apart2(best.s[0], c))) best = { t, s }; return best;
}
const roots = new WeakMap<Survey, Map<Cell, number[]>>(); // which trees stand on a cell: the survey alone
function rooted(s: Survey): ReadonlyMap<Cell, readonly number[]> { let m = roots.get(s); if (!m) { roots.set(s, m = new Map()); for (const [id, c] of s.trees) { const l = m.get(c); if (l) l.push(id); else m.set(c, [id]); } } return m; }
/** The loads go into the ground, and so do the trees that stood there. */
export function lay(w: World, p: Person, on: Cell): Effect[] {
  const t = Object.values(w.towns).find((x) => x.land === p.land && inHand(w, x).some((s) => s[0] === on)); if (!t) return []; const s = inHand(w, t).find((x) => x[0] === on)!; const heaps = heapsBy(w, t, on); const what = matter(piled(heaps)); if (!what) return [];
  const out: Effect[] = []; let n = LOADS; for (const x of heaps) { const k = Math.min(n, x.holds?.[what] ?? 0); if (k > 0) { out.push({ do: 'goods', at: x.id, what, n: -k }); n -= k; } }
  const { felled, survey } = w.lands[t.land]; const by = rooted(survey); for (const c of s) for (const id of by.get(c) ?? []) if (!felled.includes(id)) out.push({ do: 'fell', land: t.land, tree: id });
  const y = wayOf(w, t.id); const all = sliceOf(w); return [...out, { do: 'slice', value: { ...all, way: { ...all.way, [t.id]: { ...y, laid: [...y.laid, ...s] } } } satisfies Slice }];
}
/** Once an hour: what was laid becomes a road, and when a way is whole the next one is chosen. */
export function onward(w: World, t: Town, y0: Way, open: boolean): [Way, Effect[]] {
  const out: Effect[] = []; let y = y0; const place = y.to; if (y.laid.length && place) {
    if (!open && stretches(w, t).length) return [y, out]; // far off it is opened once, in the night: every walk in the land is reckoned anew for it
    const x = thingsOf(w, t.land, 'work/road').find((q) => q.town === t.id && q.n.place === place); const cells = [...(x?.way?.cells ?? []), ...y.laid]; const way = { cells, pace: 115, cart: 1, beast: 1 } as const;
    out.push(x ? { do: 'set', id: x.id, set: { way } } : { do: 'thing', kind: 'work/road', land: t.land, at: w.things[t.store]?.at ?? cells[0], more: { town: t.id, way, n: { place } } }); return [{ ...y, laid: [] }, out]; // what comes next is looked up in an hour, on the new ground
  }
  if (y.to && !stretches(w, t).length) y = { ...y, to: null, told: 0, done: [...y.done, y.to] };
  if (!y.to && heads(w, t.id) >= CROWD) {
    const from = at(w, t); const all = placesOf(w, t); let left = all.filter((n) => !y.done.includes(n)); if (!left.length && all.length && y.wide < 3) { y = { ...y, wide: (y.wide + 1) as Way['wide'], done: [] }; left = all; }
    let to: PlaceName | null = null; let best = 0; for (const n of left) { const k = cost(w, t.land, w.lands[t.land].survey.places[n]!, from); if (!to || k < best) { to = n; best = k; } } if (to) y = { ...y, to, ...(y.wide && lengthTo(w, t, to) ? { wide: 0 } : {}) }; /* a place that can be got to only now: its way is laid before any is made wider */
  }
  return [y, out];
}
/** How many stretches a way to there still takes, for its price. */
export function lengthTo(w: World, t: Town, place: PlaceName): number {
  const to = w.lands[t.land].survey.places[place]; if (to === undefined) return 0; const have = new Set<Cell>(wayOf(w, t.id).laid); for (const x of thingsOf(w, t.land, 'work/road')) for (const c of x.way!.cells) have.add(c);
  return Math.ceil(path(w, t, to).filter(fit(w, t, have)).length / 2);
}

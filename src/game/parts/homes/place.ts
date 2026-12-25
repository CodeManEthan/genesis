/* Where something may stand, as the land is or with a plan laid over it; how a line runs over the ground; what a fence closes, and where its gates are. */
import { HIGH, WIDE, type Cell, type Kind, type LandId, type Survey, type Thing, type ThingId, type Town, type World } from '../../types.ts';
import { apart2, cellsOf, gridOf, heartOf, openAt, sideOf, thingsOf } from '../../core.ts';
import { BUILDS, builtOf, isComing, isDown, isGone, isLine, type Built } from '../../building.ts';
import { about, doorOf, fitsHouse, wallsOf } from '../../land/house.ts';
import { offers as others } from '../../offers.ts';

const num = (id: string): number => Number(id.slice(1));
interface Woods { at: Map<Cell, number[]>; banks: Cell[] }
const kept = new WeakMap<Survey, Woods>(); // the same whenever it is asked: the survey alone
/** Where the trees stand, and every dry cell within 2 cells of water. */
export function landOf(w: World, land: LandId): Woods {
  const s = w.lands[land].survey; let k = kept.get(s); if (k) return k; k = { at: new Map(), banks: [] }; for (const [id, at] of s.trees) { const l = k.at.get(at); if (l) l.push(id); else k.at.set(at, [id]); }
  const g = gridOf(w, land).ground; for (let c = 0; c < g.length; c++) if ((g[c] === '.' || g[c] === 'w') && wet(g, c)) k.banks.push(c); kept.set(s, k); return k;
}
export function wet(g: string, c: Cell): boolean { const u = c % WIDE; for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) if (du * du + dv * dv <= 4 && u + du >= 0 && u + du < WIDE && '~:='.includes(g[c + dv * WIDE + du] ?? ' ')) return true; return false; }
/** The trees that still stand on a cell, wild or planted. */
export function treesAt(w: World, land: LandId, c: Cell): number[] { const { felled } = w.lands[land]; const l = (landOf(w, land).at.get(c) ?? []).filter((id) => !felled.includes(id)); for (const t of others.hands.trees(w, land)) if (t[1] === c && !felled.includes(t[0])) l.push(t[0]); return l; }

/* ---- the land with a plan laid over it ---- */
/** What is to be reckoned with: the things that stand or are marked, those of a plan among them, and the cells that will be shut once the fences that are only marked stand. */
export interface Lot { things: readonly Thing[]; shut: ReadonlySet<Cell>; free: ReadonlySet<Cell>; /* the walls of marks that are erased: open ground again */ down: ReadonlySet<ThingId>; /* what is to be taken down: it stands, and closes nothing any more */ runs: { road: (No | undefined)[]; fence: (No | undefined)[] } }
/** Why something cannot stand on a cell. `over` is none: a road and a fence that cross there. `same`: there is one of its own sort already. */
export type No = 'open' | 'trees' | 'near' | 'way' | 'boar' | 'water' | 'over' | 'same' | 'fit';
/** What has a mark to be taken down by, but for those that are to stand after all. */
export const goingDown = (w: World, land: LandId, stays?: ReadonlySet<string>): Set<ThingId> => { const out = new Set<ThingId>(); for (const x of thingsOf(w, land, 'homes/site')) if (x.n.down && !stays?.has(String(x.n.down))) out.add(x.n.down as ThingId); return out; };
/** A fence that is marked, on the cells that nobody will get through. */
const fenced = (x: Thing): Cell[] => (x.kind === 'homes/site' && builtOf(x) === 'fence' && !isDown(x) ? cellsOf(x).filter((c) => !gatesOf(x).includes(c)) : []);
export function lotOf(w: World, land: LandId, but?: ReadonlySet<ThingId>, more?: readonly Thing[], down: ReadonlySet<ThingId> = goingDown(w, land)): Lot {
  const all = thingsOf(w, land); const things = !but?.size && !more?.length ? all : [...all.filter((x) => !but?.has(x.id)), ...(more ?? [])]; const shut = new Set<Cell>(); for (const x of things) if (x.kind === 'homes/site') for (const c of fenced(x)) shut.add(c); const free = new Set<Cell>(); if (but?.size) for (const x of all) if (but.has(x.id) && x.shut) for (const c of x.shut) free.add(c); return { things, shut, free, down, runs: { road: [], fence: [] } }; // never kept: a tree that falls, a way that opens, and it is another
}
/** The same land with some marks more, for the next piece of a plan: only what they stand on is asked again. */
export function withMarks(lot: Lot, more: readonly Thing[]): Lot {
  const shut = new Set(lot.shut); const runs = { road: lot.runs.road.slice(), fence: lot.runs.fence.slice() }; for (const x of more) { for (const c of fenced(x)) shut.add(c); for (const c of [...cellsOf(x), x.at, ...(x.shut ?? []), ...(x.door === undefined ? [] : [x.door])]) { delete runs.road[c]; delete runs.fence[c]; } }
  return { things: [...lot.things, ...more], shut, free: lot.free, down: lot.down, runs };
}
/** Can it be walked on, once what the plan erases is gone? */
const opens = (w: World, land: LandId, c: Cell, lot: Lot): boolean => lot.free.has(c) || openAt(w, land, c) > 0;
/** The gates of a stretch of fence, marked or there. */
export const gatesOf = (x: Thing): readonly Cell[] => (typeof x.n.gates === 'string' && x.n.gates ? x.n.gates.split(',').map(Number) : []);

/** A house at `c` is drawn over what stands at `x`: up the screen from it, no wider than its roof and no further back than that is high. */
const hides = (c: Cell, x: Cell): boolean => { const dv = Math.floor(c / WIDE) - Math.floor(x / WIDE); return dv > 0 && dv <= 5 && Math.abs((c % WIDE) - (x % WIDE)) <= 2; };
const STANDS = /^(life\/store|homes\/|hands\/fire|jobs\/|night\/post)/;
/** Why can no house go here, or null? Open ground with room about it, no tree, no water, nothing in its way, and nobody cut off by it. Ground where trees have been felled will do as well. */
function walled(w: World, land: LandId, c: Cell, lot: Lot): No | null {
  const u = c % WIDE; const v = Math.floor(c / WIDE); if (u < 5 || v < 5 || u > WIDE - 6 || v > HIGH - 6) return 'open'; const g = gridOf(w, land).ground; const k = landOf(w, land); const { felled } = w.lands[land]; const under = new Set([...wallsOf(c), doorOf(c)]);
  for (const x of under) if (g[x] !== '.' && g[x] !== 'w') return 'open';
  for (const x of about(c, 2, 2, 2)) if (apart2(x, c) <= 4 && (!opens(w, land, x, lot) || lot.shut.has(x) || '~:='.includes(g[x]))) return 'open'; for (const x of about(c, 1, 1, 1)) if (k.at.get(x)?.some((id) => !felled.includes(id))) return 'trees';
  for (const x of lot.things) {
    if (isDown(x)) continue; if (isLine(x)) { if (cellsOf(x).some((q) => under.has(q))) return 'way'; continue; }
    const d = apart2(x.at, c); if (d <= 25 && (x.beds || x.kind === 'food/field' || (x.kind === 'homes/site' && BUILDS[builtOf(x)].walls))) return 'near'; if (d <= 4 && (x.kind === 'life/store' || x.kind.startsWith('homes/'))) return 'near'; if (d <= 16 && isFire(x)) return 'near'; if (hides(c, x.at) && STANDS.test(x.kind)) return 'near';
  } // whoever builds stands two cells from it, and not in a fire
  for (const x of lot.things) if (x.kind === 'work/road' && x.way && apart2(x.at, c) <= 900 && x.way.cells.some((q) => under.has(q))) return 'way'; // people have laid a way there
  if (!fitsHouse(w, land, c, lot)) return 'way'; if (w.rules.jobs) for (let dv = -5; dv <= 5; dv++) for (let du = -5; du <= 5; du++) if (du * du + dv * dv <= 25 && w.done[`${land}|jobs/longhouse|${c + dv * WIDE + du}`]) return 'near'; // a long house is begun there, and whoever can end it may come later
  return null;
}
const isFire = (x: Thing): boolean => x.kind === 'hands/fire' || (x.kind === 'homes/site' && x.n.what === 'fire' && !isDown(x));
const PASSED: readonly Kind[] = ['hands/heap', 'hands/lying', 'work/yard', 'wolves/wolf', 'boar/boar', 'trade/pile']; const passes = (x: Thing): boolean => PASSED.includes(x.kind) || isGone(x); // what lies loose or walks off is in nobody's way, and a city's pile goes elsewhere
/** The same for something small, that people walk round and nobody is shut in by: a dry cell of its own, a step from whatever else stands there and off every way and doorstep. */
function small(w: World, land: LandId, c: Cell, lot: Lot, fire: boolean): No | null {
  if (!'.w'.includes(gridOf(w, land).ground[c]) || !opens(w, land, c, lot)) return 'open'; const { felled, survey } = w.lands[land]; if (landOf(w, land).at.get(c)?.some((id) => !felled.includes(id))) return 'trees';
  for (const [k, x] of Object.entries(survey.places)) if (x === c && k !== 'home' && k !== 'camp') return 'way';
  for (const x of lot.things) {
    if (isDown(x)) continue; if (isLine(x)) { if (cellsOf(x).includes(c)) return 'way'; continue; }
    if (x.way?.cells.includes(c) || (x.door !== undefined && apart2(x.door, c) <= 1)) return 'way'; if (x.pull || passes(x)) continue; const d = apart2(x.at, c);
    if (d <= (isFire(x) ? 8 + Number(fire) : x.shut ? 5 : 2) || (fire && d <= 16 && isComing(x)) || ((x.beds || (x.kind === 'homes/site' && BUILDS[builtOf(x)].walls)) && hides(x.at, c))) return 'near';
  } // nor right behind a house, where nobody would see it
  return null;
}
export const barred = (w: World, land: LandId, c: Cell, what: Built, lot: Lot = lotOf(w, land)): No | null => (BUILDS[what].walls ? walled(w, land, c, lot) : small(w, land, c, lot, what === 'fire'));

/* ---- a line over the ground ---- */
export type Run = 'road' | 'fence';
const runOf = (x: Thing): Run => (x.kind === 'homes/fence' || builtOf(x) === 'fence' ? 'fence' : 'road');
/** Why a road or a fence cannot go over a cell, or null. Asked once for each cell of a lot. */
export function runs(w: World, land: LandId, what: Run, c: Cell, lot: Lot): No | null {
  const l = lot.runs[what]; const had = l[c]; if (had !== undefined) return had === 'fit' ? null : had; const n = runs0(w, land, what, c, lot); l[c] = n ?? 'fit'; return n;
}
function runs0(w: World, land: LandId, what: Run, c: Cell, lot: Lot): No | null {
  const u = c % WIDE; const v = Math.floor(c / WIDE); if (u < 2 || v < 2 || u > WIDE - 3 || v > HIGH - 3) return 'open'; const letter = gridOf(w, land).ground[c]; if ('~:='.includes(letter)) return 'water'; if (!'.w;'.includes(letter)) return 'open'; // marsh is no hindrance: animals cross it, so a fence has to
  let over = false; let same = false; for (const x of lot.things) { if (isDown(x) || x.pull || passes(x) || x.kind === 'deer/deer') continue; if (isLine(x)) { if (cellsOf(x).includes(c)) { if (runOf(x) !== what) over = true; else if (lot.down.has(x.id)) return 'near'; /* it comes down first */ else same = true; } continue; } if (x.at === c || x.door === c || x.shut?.includes(c) || x.way?.cells.includes(c)) return 'near'; }
  if (Object.values(w.lands[land].survey.places).includes(c)) return 'way'; if (others.boar.minds(w, land, c)) return 'boar'; if (same) return 'same'; if (over) return 'over'; if (!opens(w, land, c, lot)) return 'open'; return what === 'fence' && treesAt(w, land, c).length ? 'trees' : null;
}
const goes = (n: No | null): boolean => n === null || n === 'over' || n === 'same';
const NEXT = [1, -1, WIDE, -WIDE] as const; const beside = (a: Cell, b: Cell): boolean => Math.abs((a % WIDE) - (b % WIDE)) + Math.abs(Math.floor(a / WIDE) - Math.floor(b / WIDE)) === 1;
/** One step of a line: along u or v, and never two cells in a row over a line of the other sort. It crosses that, and does not run along it. */
const steps = (w: World, land: LandId, what: Run, a: Cell, b: Cell, lot: Lot): boolean => beside(a, b) && goes(runs(w, land, what, b, lot)) && !(runs(w, land, what, a, lot) === 'over' && runs(w, land, what, b, lot) === 'over');
const ROUND = 16; // cells: a line goes no further out of its way than that, or a finger that slips over a lake would draw round all of it
/** A line that ends at `cells` drawn on to a cell, round whatever is in its way, as straight as can be: the whole line, cut back when it is drawn over itself. Null where no way leads. A fence may end beside where it began. */
export function lineTo(w: World, land: LandId, what: Run, cells: readonly Cell[], to: Cell, lot: Lot): Cell[] | null {
  if (!cells.length) return goes(runs(w, land, what, to, lot)) ? [to] : null; const i = cells.indexOf(to); if (i >= 0) return cells.slice(0, i + 1); if (!goes(runs(w, land, what, to, lot))) return null;
  const from = cells[cells.length - 1]; const own = new Set(cells); const tu = to % WIDE; const tv = Math.floor(to / WIDE); const fu = from % WIDE; const fv = Math.floor(from / WIDE); const du = tu - fu; const dv = tv - fv;
  const by = new Map<Cell, Cell>([[from, from]]); const cost = new Map<Cell, number>([[from, 0]]); const rings: (Cell[] | undefined)[] = [[from]]; const left = (c: Cell): number => Math.abs((c % WIDE) - tu) + Math.abs(Math.floor(c / WIDE) - tv);
  const off = (c: Cell): number => Math.min(999, Math.abs(((c % WIDE) - fu) * dv - (Math.floor(c / WIDE) - fv) * du)); /* how far beside the straight line: of two ways as long the straighter one */ const least = left(from);
  for (let r = 0; r < rings.length && r <= ROUND; r++) for (const q = rings[r] ?? []; q.length;) {
    let k = 0; for (let j = 1; j < q.length; j++) { const a = q[j]; const b = q[k]; if (left(a) < left(b) || (left(a) === left(b) && (off(a) < off(b) || (off(a) === off(b) && a < b)))) k = j; } const c = q[k]; q[k] = q[q.length - 1]; q.pop();
    if (c === to) { const out: Cell[] = []; for (let x = c; x !== from; x = by.get(x)!) out.push(x); return [...cells, ...out.reverse()]; } const n = cost.get(c)! + 1; if (n - 1 + left(c) - least < r) continue;
    for (const d of NEXT) { const x = c + d; if (own.has(x) || !steps(w, land, what, c, x, lot) || (cost.get(x) ?? Infinity) <= n) continue; cost.set(x, n); by.set(x, c); (rings[n + left(x) - least] ??= []).push(x); }
  }
  return null;
}
/** The first cell of a line that cannot be there, and why; or null. */
export function lineNo(w: World, land: LandId, what: Run, cells: readonly Cell[], lot: Lot): { at: Cell; no: No } | null {
  for (let i = 0; i < cells.length; i++) { const no = runs(w, land, what, cells[i], lot); if (!goes(no)) return { at: cells[i], no: no! }; if (i && !steps(w, land, what, cells[i - 1], cells[i], lot)) return { at: cells[i], no: 'way' }; } return null;
}

/* ---- what a fence closes ---- */
/** Which cells hang together for somebody on foot or for an animal, once everything that is planned stands: a number for each piece of ground, 0 for what is shut. `open`: cells that are taken as open ground. */
export function grounds(w: World, land: LandId, mode: 'foot' | 'cart' | 'beast', shut: Iterable<Cell>, open: Iterable<Cell> = []): { of: Uint16Array; size: number[] } {
  const { ground, pace: by } = gridOf(w, land); const pace = by[mode]; const N = pace.length; const of = new Uint16Array(N); const size = [0]; const free = new Uint8Array(N); for (let c = 0; c < N; c++) free[c] = pace[c] > 0 && !(mode === 'foot' && ground[c] === ':' && pace[c] === WADES) ? 1 : 0; for (const c of open) free[c] = 1; for (const c of shut) free[c] = 0; const q = new Int32Array(N);
  for (let s = 0; s < N; s++) {
    if (!free[s] || of[s]) continue; const n = size.length; let e = 1; q[0] = s; of[s] = n;
    for (let i = 0; i < e; i++) { const c = q[i]; const u = c % WIDE; if (u < WIDE - 1 && free[c + 1] && !of[c + 1]) { of[c + 1] = n; q[e++] = c + 1; } if (u && free[c - 1] && !of[c - 1]) { of[c - 1] = n; q[e++] = c - 1; } if (c + WIDE < N && free[c + WIDE] && !of[c + WIDE]) { of[c + WIDE] = n; q[e++] = c + WIDE; } if (c >= WIDE && free[c - WIDE] && !of[c - WIDE]) { of[c - WIDE] = n; q[e++] = c - WIDE; } }
    size.push(e);
  }
  return { of, size };
}
/** The cells of all the fences that a cell of one hangs together with, corner to corner as well: nobody gets through between those. */
export function fenceOf(cells: ReadonlySet<Cell>, from: readonly Cell[]): Set<Cell> { const out = new Set(from); for (const c of out) for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) { const x = c + dv * WIDE + du; if (cells.has(x) && Math.abs((x % WIDE) - (c % WIDE)) <= 1) out.add(x); } return out; }
const WADES = 70; // the pace in the shallows: nobody is sent through them for a fence, and a log or a bridge over them has another
const SOME = 6; // cells: a corner between a fence and a rock is no place that is closed
function* both(a: Iterable<Cell>, b: Iterable<Cell>): Generator<Cell> { yield* a; yield* b; }
/** The ground inside: what no animal gets to from the rest of the land because of these cells. Nothing when there is a gap. Water closes it as well as wood does. */
export function insideOf(w: World, land: LandId, fence: ReadonlySet<Cell>, shut: ReadonlySet<Cell>, open: Iterable<Cell> = []): Cell[] {
  const { of, size } = grounds(w, land, 'beast', both(shut, fence), open); const by = new Set<number>(); for (const c of fence) for (const d of NEXT) if (of[c + d]) by.add(of[c + d]); if (by.size < 2) return []; let most = 0; for (const n of by) if (size[n] > size[most]) most = n; by.delete(most); for (const n of by) if (size[n] < SOME && of.some((k, c) => k === n && NEXT.some((d) => of[c + d] !== n && !fence.has(c + d)))) by.delete(n); // with a fence on all sides it is closed, however small
  const out: Cell[] = []; if (by.size) for (let c = 0; c < of.length; c++) if (by.has(of[c])) out.push(c); return out;
}
/** The cells of new fences that have to be gates so that everybody still gets to wherever they got to before: the nearest to the middle of the camp first. `gates`: those there are already, where a road goes through. */
export function gatesFor(w: World, land: LandId, fresh: ReadonlySet<Cell>, had: ReadonlySet<Cell>, shut: ReadonlySet<Cell>, heart: Cell, free: ReadonlySet<Cell> = new Set()): Cell[] {
  const walls = new Set([...shut].filter((c) => !fresh.has(c))); const out: Cell[] = []; const l = [...fresh].filter((c) => !had.has(c)).sort((a, b) => apart2(a, heart) - apart2(b, heart) || a - b); type Sides = (c: Cell, of?: number) => number[];
  /** The pieces of ground beside a cell that hung together with it before, and which of them do again. */
  const by = (mode: 'foot' | 'cart', least: number): { old: Uint16Array; sides: Sides; apart(n: readonly number[]): boolean; size: readonly number[]; join(n: readonly number[]): void } => {
    const old = grounds(w, land, mode, walls, both(free, had)).of; const now = grounds(w, land, mode, both(walls, l), both(free, had)); const up = now.size.map((_, i) => i); const root = (n: number): number => { while (up[n] !== n) n = up[n]; return n; };
    return { old, sides: (c, of = old[c]) => (of ? NEXT.map((d) => (old[c + d] === of ? now.of[c + d] : 0)).filter((n) => n && now.size[n] >= least) : []), size: now.size, apart: (n) => n.some((k) => root(k) !== root(n[0])), join: (n) => { for (const k of n) up[root(k)] = root(n[0]); } };
  };
  const foot = by('foot', 1); const cart = by('cart', SOME);
  /* a gate is where somebody on foot would be cut off; of the cells for it the nearest where a cart gets from the most ground to the most, else the nearest */
  const wide = l.map((c) => { const k = cart.sides(c); return { c, k, n: cart.apart(k) ? k.map((x) => cart.size[x]).sort((a, b) => b - a)[1] : 0 }; }).filter((x) => x.n).sort((a, b) => b.n - a.n);
  for (const { c, k } of wide) { const n = foot.sides(c); if (foot.apart(n)) { foot.join(n); cart.join(k); out.push(c); } }
  for (const c of l) { const n = foot.sides(c); if (foot.apart(n)) { foot.join(n); out.push(c); } }
  /* a corner of the fence touches one side only: there two or three cells in a row are open */
  for (const c of l) for (const a of foot.sides(c)) { const from = new Map<Cell, Cell>([[c, c]]); for (const x of from.keys()) { const n = foot.sides(x, foot.old[c]).find((k) => foot.apart([a, k])); if (n) { foot.join([a, n]); for (let y = x; ; y = from.get(y)!) { if (!out.includes(y)) out.push(y); if (y === c) break; } break; } for (const e of NEXT) if (fresh.has(x + e) && foot.old[x + e] === foot.old[c] && !from.has(x + e)) from.set(x + e, x); } }
  return out;
}

/* ---- over the river ---- */
const ways = new WeakMap<Survey, { stamp: number; m: Map<string, readonly Cell[] | null> }>();
/** The places to go by from one to the other with full arms: none on one bank, the ends of a log or a bridge when the shallows are shorter, and null when no dry way leads there. */
export function dryWay(w: World, land: LandId, from: Cell, to: Cell): readonly Cell[] | null {
  if (sideOf(w, land, from) === sideOf(w, land, to)) return []; const { survey, stamp } = w.lands[land]; let k = ways.get(survey); if (!k || k.stamp !== stamp) ways.set(survey, k = { stamp, m: new Map() }); const key = `${from}|${to}`; let l = k.m.get(key); if (l === undefined) k.m.set(key, l = others.river.by(w, land, from, to)); return l;
}

/* ---- whose it is ---- */
export const SAME = 484; // 22 cells, squared: what stands nearer than that to a camp or a town belongs to it
export const townsIn = (w: World, land: LandId): Town[] => Object.values(w.towns).filter((t) => t.land === land).sort((a, b) => num(a.id) - num(b.id));
/** The camp or the town nearest to it, within 22 cells. */
export function townBy(w: World, land: LandId, c: Cell): Town | null { let best: Town | null = null; let k = SAME + 1; for (const t of townsIn(w, land)) { const d = apart2(heartOf(w, t), c); if (d < k) { k = d; best = t; } } return best; }

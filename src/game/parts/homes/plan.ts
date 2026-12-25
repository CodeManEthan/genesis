/* The plan of a town: whether each piece of it fits, against the land and the pieces before it, and what the entry makes of it; which marks people are at, and in what order; and what comes back of something that is taken down. */
import {
  NO_STORE, SIZE, type Cell, type Effect, type Goods, type LandId, type Person, type PlayerId, type Say, type Thing, type ThingId, type Town, type TownId, type World, WIDE } from '../../types.ts';
import { apart2, cellsOf, dayOf, heartOf, isGrown, peopleIn, peopleOf, reach, sideOf, steered, storesOf, thingsOf } from '../../core.ts';
import { BUILDS, STRETCH, backOf, builtOf, isDown, isLine, madeOf, perOf, type Built } from '../../building.ts';
import { isCell } from '../../having.ts';
import { doorOf, wallsOf } from '../../land/house.ts';
import { offers as others } from '../../offers.ts';
import { barred, dryWay, fenceOf, gatesFor, gatesOf, insideOf, lineNo, lotOf, runs, treesAt, townBy, townsIn, withMarks, type Lot, type No, type Run, goingDown } from './place.ts';

const num = (id: string): number => Number(id.slice(1));
const built = (x: Thing): number => Number(x.n.built ?? 0);
const SIZES = { pieces: 100, cells: 400 } as const; // in one entry

/* ---- the order ---- */
const THREE = 3; const MORE = 4; // marks that are worked at together, and one more for every so many grown people
interface Queue { all: readonly Thing[]; n: Thing['n'][]; town: (TownId | null)[]; l: Thing[]; now: readonly Thing[] }
const queues = new WeakMap<Town, Queue>(); const grown = new WeakMap<readonly Person[], [day: number, n: number]>();
/** All marks of a town in their order: what was put first, the last one put first leading, then by number. */
function queue(w: World, t: Town): readonly Thing[] {
  const all = thingsOf(w, t.land, 'homes/site'); let k = queues.get(t); if (k && k.all === all && all.every((x, i) => k!.n[i] === x.n && k!.town[i] === x.town)) return k.l;
  k = { all, n: all.map((x) => x.n), town: all.map((x) => x.town), l: all.filter((x) => x.town === t.id && !all.some((y) => y.n.down === x.id)).sort((a, b) => Number(b.n.first ?? 0) - Number(a.n.first ?? 0) || num(a.id) - num(b.id)), now: [] }; queues.set(t, k); return k.l;
}
/** How many marks people are at together. */
function many(w: World, town: TownId): number { const l = peopleOf(w, town); const day = dayOf(w.t); let k = grown.get(l); if (!k || k[0] !== day) { let n = 0; for (const p of l) if (isGrown(w, p)) n++; grown.set(l, k = [day, n]); } return THREE + Math.floor(k[1] / MORE); }
/** Is there an axe, or what one is made of? */
const anAxe = (w: World, t: Town): boolean => peopleOf(w, t.id).some((p) => !p.by && !p.trip && p.down === null && isGrown(w, p) && (p.hand === 'axe' || !!p.belt?.includes('axe'))) || storesOf(w, t.id).some((x) => x.tools?.some((m) => m.what === 'axe')) || (others.work.can(w, t.id, 'stone') && others.work.can(w, t.id, 'withies'));
/** The marks people work at: the first ones in the order that somebody can go on with now. What was put first stands before anything behind it is begun. It is the only list of them there is: what is brought, built, gathered for and spoken of follows from it. */
export function atWork(w: World, town: TownId): readonly Thing[] {
  const t = w.towns[town]; if (!t) return []; const l = queue(w, t); if (!l.length) return l; const n = many(w, town); const out: Thing[] = []; const heart = heartOf(w, t); let had: Partial<Record<string, boolean>> | null = null; let axe: boolean | undefined;
  for (const x of l) {
    if (out.length >= n || (out.length && out[0].n.first && x.n.first !== out[0].n.first)) break; const b = BUILDS[builtOf(x)];
    if (!isDown(x) && perOf(b) && (x.holds?.[b.of] ?? 0) < perOf(b)) { had ??= {}; if (!(had[b.of] ??= others.work.can(w, town, b.of))) continue; } // what it is made of cannot be had
    if (builtOf(x) === 'road' && !isDown(x) && cellsOf(x).some((c) => treesAt(w, x.land, c).length) && !(axe ??= anAxe(w, t))) continue; // trees stand on it, and nobody can come by an axe
    if (!dryWay(w, t.land, heart, x.at)) continue; // nobody is sent through the shallows with it
    if (others.boar.minds(w, t.land, x.at)) continue; // nor past the boar
    out.push(x);
  }
  const k = queues.get(t)!; if (k.now.length !== out.length || out.some((x, i) => k.now[i] !== x)) k.now = out; return k.now; // the same list as long as nothing in it is another
}

/* ---- the plan ---- */
export interface Piece { what: Built; at?: Cell; cells?: Cell[] } // a road or a fence has cells, everything else a spot
/** `away`: what is erased when it is only marked and taken down when it stands. `keep`: what is not to be taken down after all. `first`: what goes before everything else, the last one leading: a mark, or a piece of this plan by its place in it. */
export interface Draft { land: LandId; put: Piece[]; away: ThingId[]; keep: ThingId[]; first: (ThingId | number)[] }
/** One mark it comes to. `on` a line, the cells of one stretch. */
interface Mark { what: Built; at: Cell; cells?: Cell[]; gates?: Cell[] }
export interface Fit {
  no: Say | null; bad?: Cell; marks: Mark[]; cost: Goods; gates: Cell[]; // `bad`: where on a line it does not fit; `gates`: those of its cells that are gates
  shut?: Cell[] | null; ends?: [Cell, Cell]; // of a fence: the ground inside, or null when there is a gap, and then its two ends
}
export interface Checked { fits: Fit[]; cost: Goods; gates: Map<ThingId, Cell[]>; lot: Lot } // `gates`: of the fences that are there or marked, those that get new ones; `lot`: the land with all of it
const say = (key: Say['key']): Say => ({ key });
const REASON: Record<No, Say['key']> = { open: 'homes/no-open', trees: 'homes/no-trees', near: 'homes/no-near', way: 'homes/no-way', boar: 'homes/no-boar', water: 'homes/no-water', over: 'homes/no-way', same: 'homes/no-same', fit: 'homes/no-open' };
const isWhat = (x: unknown): x is Built => typeof x === 'string' && Object.hasOwn(BUILDS, x);
const list = (x: unknown): unknown[] | null => (x === undefined ? [] : Array.isArray(x) && x.length <= 1000 ? x : null);
/** What was sent, if it is a plan at all. */
export function drafted(w: World, d: unknown): Draft | null {
  if (!d || typeof d !== 'object') return null; const { land, put, away, keep, first } = d as Record<string, unknown>; if (typeof land !== 'string' || !Object.hasOwn(w.lands, land)) return null; const [a, b, c, e] = [put, away, keep, first].map(list); if (!a || !b || !c || !e) return null;
  for (const x of a) { const { what, at, cells } = (x ?? {}) as Record<string, unknown>; if (!isWhat(what) || what === 'cart' || what === 'basket' || what === 'stone') return null; if (BUILDS[what].line ? !Array.isArray(cells) || !cells.length || cells.length > 1000 || !cells.every(isCell) : !isCell(at)) return null; }
  if (![...b, ...c].every((i) => typeof i === 'string') || !e.every((i) => typeof i === 'string' || (Number.isInteger(i) && (i as number) >= 0))) return null; return { land, put: a, away: b, keep: c, first: e } as Draft;
}
const things = (w: World, land: LandId, ids: readonly ThingId[]): Thing[] => { const out = new Set<Thing>(); for (const i of ids) { const x = Object.hasOwn(w.things, i) ? w.things[i] : null; if (x && x.land === land) for (const y of lineOf(w, x)) out.add(y); } return out.size ? [...out] : []; };
/** What is taken away with these: stones that are only marked go with the earth they would lie on. */
const goes = (w: World, land: LandId, ids: readonly ThingId[]): Thing[] => { const out = new Set(things(w, land, ids)); const earth = new Set([...out].filter((x) => x.kind === 'homes/road' && !x.n.stone).flatMap((x) => cellsOf(x))); if (earth.size) for (const y of thingsOf(w, land, 'homes/site')) if (y.n.what === 'stone' && !isDown(y) && !built(y) && along([y], earth)) out.add(y); return [...out].sort((a, b) => num(a.id) - num(b.id)); };
/** Whatever belongs to a thing as one: all of a road or a fence, what is there of it and what is only marked, else only itself. */
export function lineOf(w: World, x: Thing): Thing[] {
  if (!isLine(x) || !x.n.line) return [x]; const all = thingsOf(w, x.land).filter((y) => isLine(y) && !!y.n.line); const fence = (y: Thing): boolean => y.kind === 'homes/fence' || builtOf(y) === 'fence'; const lines = new Set([x.n.line]); if (fence(x)) return all.filter((y) => y.n.line === x.n.line);
  /* earth and the stones that lie along it are one road; where two roads only cross there are two, and stones that are only marked are a line of their own */
  const laid = all.filter((y) => !fence(y) && !isDown(y) && (y.kind === 'homes/road' || built(y) > 0)); for (let n = 0; n !== lines.size;) { n = lines.size; const [stone, earth] = [1, 0].map((k) => new Set(laid.filter((y) => lines.has(y.n.line!) && Number(isStone(y)) === k).flatMap((y) => cellsOf(y)))); if (!stone.size && !earth.size) break; for (const id of new Set(laid.map((y) => y.n.line!))) if (!lines.has(id)) { const own = laid.filter((y) => y.n.line === id); if (along(own.filter((y) => !isStone(y)), stone) || along(own.filter(isStone), earth)) lines.add(id); } }
  return all.filter((y) => lines.has(y.n.line!));
}
const isStone = (x: Thing): boolean => !!x.n.stone || x.n.what === 'stone';
/** Do they lie on two of these cells side by side? */
const along = (l: readonly Thing[], on: ReadonlySet<Cell>): boolean => { const own = new Set(l.flatMap((y) => cellsOf(y)).filter((c) => on.has(c))); for (const c of own) if (own.has(c + 1) || own.has(c + WIDE)) return true; return false; };
/** The mark by which something is taken down, if it is. */
export const downOf = (w: World, x: Thing): Thing | undefined => thingsOf(w, x.land, 'homes/site').find((y) => y.n.down === x.id);
/** Can it be taken away at all: a mark, or something that is put up by one, and nobody's on a trip? */
export const canGo = (x: Thing): boolean => !x.trip && !isDown(x) && (x.kind === 'homes/site' || madeOf(x) !== null);

/** Whose town a piece is for: the nearest where people live, else that of whoever plays. */
function townFor(w: World, land: LandId, by: PlayerId, c: Cell): Town | null {
  const t = townBy(w, land, c); if (t && others.life.eats(w, t.id) > 0) return t; const p = steered(w).find((q) => q.by === by); const own = p && w.towns[p.stays ?? p.town]; return own?.land === land ? own : townsIn(w, land).find((x) => others.life.eats(w, x.id) > 0) ?? null;
}
const asThing = (land: LandId, m: Mark): Thing => ({ id: 'x0', kind: 'homes/site', land, at: m.at, town: null, n: { what: m.what, built: 0, ...(m.cells ? { cells: m.cells.join() } : {}), ...(m.gates?.length ? { gates: m.gates.join() } : {}) }, ...(BUILDS[m.what].walls ? { shut: wallsOf(m.at), door: doorOf(m.at) } : {}) });
/** Runs of a line's cells that are all to be the same, in stretches of up to six, each with its middle as its place. */
function stretches(what: Built, cells: readonly Cell[]): Mark[] { const out: Mark[] = []; for (let i = 0; i < cells.length; i += STRETCH) { const l = cells.slice(i, i + STRETCH); out.push({ what, at: l[l.length >> 1], cells: l }); } return out; }
/** What a road that is drawn comes to: earth where there is none yet, stone over earth that stands, and nothing where there is stone or a mark already. */
function roadMarks(cells: readonly Cell[], lot: Lot): Mark[] {
  const there = new Map<Cell, Built | 'none'>(); for (const x of lot.things) if (isLine(x) && !isDown(x)) { if (x.kind === 'homes/road') for (const c of cellsOf(x)) { if (x.n.stone) there.set(c, 'none'); else if (!there.has(c)) there.set(c, 'stone'); } } for (const x of lot.things) if (x.kind === 'homes/site' && !isDown(x) && (x.n.what === 'road' || x.n.what === 'stone')) for (const c of cellsOf(x)) there.set(c, 'none');
  const out: Mark[] = []; let run: Cell[] = []; let is: Built | 'none' = 'none'; const end = (): void => { if (run.length && is !== 'none') out.push(...stretches(is, run)); run = []; }; for (const c of cells) { const now = there.get(c) ?? 'road'; if (now !== is) end(); is = now; run.push(c); } end(); return out;
}
const sum = (to: Goods, more: Goods): void => { for (const k in more) to[k as keyof Goods] = (to[k as keyof Goods] ?? 0) + more[k as keyof Goods]!; };
/** A plan as far as it has been checked: the pieces so far, and the land with them on it. It never changes, so one more piece can be tried on it again and again, and costs no more than that piece. */
export interface Begun { w: World; by: PlayerId; land: LandId; gone: ReadonlySet<ThingId>; put: readonly Piece[]; fits: readonly Fit[]; lot: Lot; cells: number; pieces: number }
/** The land before the first piece, without the marks that the plan erases. */
export function planOn(w: World, by: PlayerId, land: LandId, away: readonly ThingId[] = [], keep: readonly ThingId[] = []): Begun { const l = goes(w, land, away).filter(canGo); const erased = (x: Thing): boolean => x.kind === 'homes/site' && !built(x); const gone = new Set(l.filter(erased).map((x) => x.id)); const down = goingDown(w, land, new Set(things(w, land, keep).map((x) => (isDown(x) ? String(x.n.down) : x.id)))); for (const x of l) if (!erased(x)) down.add(x.id); return { w, by, land, gone, put: [], fits: [], lot: lotOf(w, land, gone, undefined, down), cells: 0, pieces: 0 }; }
/** The plan with one more piece in it: its `Fit` is the last one. Gates, and what a fence closes, are known only at the end. */
export function withPiece(b0: Begun, p: Piece): Begun {
  const { w, by, land, lot } = b0; const b = BUILDS[p.what]; const l = p.cells ?? []; const pieces = b0.pieces + 1; let cells = b0.cells + (b.line ? l.length : 0); const next = (f: Fit, on: Lot = lot): Begun => ({ ...b0, put: [...b0.put, p], fits: [...b0.fits, f], lot: on, cells, pieces });
  const none = (no: Say, bad?: Cell): Begun => next({ no, ...(bad === undefined ? {} : { bad }), marks: [], cost: {}, gates: [] });
  const far = (c: Cell): Say | null => { const t = townFor(w, land, by, c); if (!t) return null; const heart = heartOf(w, t); if (!dryWay(w, land, heart, c)) return say('homes/no-dry'); return reach(w, land, heart, c) ? null : say('homes/no-path'); };
  if (pieces > SIZES.pieces || cells > SIZES.cells) { cells -= l.length; return none(say('homes/no-more')); }
  let marks: Mark[];
  if (b.line) {
    const what = p.what as Run; if (new Set(l).size !== l.length) return none(say('homes/no-way')); const no = lineNo(w, land, what, l, lot); if (no) return none(say(REASON[no.no]), no.at); const off = l.find((c) => sideOf(w, land, c) !== sideOf(w, land, l[0])); if (off !== undefined) return none(say('homes/no-water'), off);
    marks = what === 'road' ? roadMarks(l, lot) : runsOf(l, (c) => runs(w, land, 'fence', c, lot) !== 'same').flatMap((r) => stretches('fence', r)); if (!marks.length) return none(say('homes/no-same'));
  } else { const no = others.boar.minds(w, land, p.at!) ? 'boar' : barred(w, land, p.at!, p.what, lot); if (no) return none(say(REASON[no])); marks = [{ what: p.what, at: p.at! }]; }
  const no = far(b.walls ? doorOf(marks[0].at) : marks[0].at); if (no) return none(no);
  const cost: Goods = {}; for (const m of marks) { const k = BUILDS[m.what]; const n = (m.cells?.length ?? k.n) * perOf(k); if (n) sum(cost, { [k.of]: n }); } return next({ no: null, marks, cost, gates: [] }, withMarks(lot, marks.map((m) => asThing(land, m))));
}
/** What the pieces so far come to together: the gates, what each fence closes, and the price of all of it. */
export function planEnd(b: Begun): Checked {
  const { w, land, by, put, gone } = b; const fits = b.fits.map((f): Fit => ({ ...f, marks: f.marks.map((m) => ({ ...m })), gates: [] })); const gates = gated(w, land, by, fits, b.lot); const lot = lotOf(w, land, gone, fits.flatMap((f) => f.marks.map((m) => asThing(land, m))), b.lot.down); closing(w, land, put, fits, lot);
  const cost: Goods = {}; for (const f of fits) sum(cost, f.cost); return { fits, cost, gates, lot };
}
/** For each piece of a plan whether it fits, against the land and the pieces before it, and what it comes to. The page asks it while something is drawn, and the entry when it is sent. */
export const checkPlan = (w: World, by: PlayerId, plan: Draft): Checked => planEnd(plan.put.reduce(withPiece, planOn(w, by, plan.land, plan.away, plan.keep)));
function runsOf(cells: readonly Cell[], ok: (c: Cell) => boolean): Cell[][] { const out: Cell[][] = []; let l: Cell[] = []; for (const c of cells) if (ok(c)) l.push(c); else { if (l.length) out.push(l); l = []; } if (l.length) out.push(l); return out; }
/** Every fence of a lot, marked or there, with its cells and its gates. */
const fences = (lot: Lot): Thing[] => lot.things.filter((x) => isLine(x) && !isDown(x) && (x.kind === 'homes/fence' || builtOf(x) === 'fence'));
/** A gate wherever a road crosses a fence, whichever was drawn first; and where a fence would cut somebody off and no road goes through, one more, the nearest to the middle of the camp. */
function gated(w: World, land: LandId, by: PlayerId, fits: readonly Fit[], lot: Lot): Map<ThingId, Cell[]> {
  const out = new Map<ThingId, Cell[]>(); const roads = new Set<Cell>(); for (const x of lot.things) if (isLine(x) && !isDown(x) && x.kind !== 'homes/fence' && builtOf(x) !== 'fence') for (const c of cellsOf(x)) roads.add(c); const open = new Set<Cell>(); const shut = new Set<Cell>(); const fresh = new Set<Cell>();
  for (const x of fences(lot)) { if (x.id === 'x0') continue; const had = gatesOf(x); const more = cellsOf(x).filter((c) => roads.has(c) && !had.includes(c)); if (more.length) out.set(x.id, [...had, ...more]); for (const c of had) open.add(c); for (const c of more) open.add(c); for (const c of cellsOf(x)) if (!open.has(c)) shut.add(c); }
  for (const x of lot.things) if (x.id === 'x0' && x.shut) for (const c of x.shut) shut.add(c); let first: Cell | null = null; for (const f of fits) for (const m of f.marks) if (m.what === 'fence') { first ??= m.at; for (const c of m.cells!) { fresh.add(c); if (roads.has(c)) open.add(c); } } if (first === null) return out;
  const t = townFor(w, land, by, first); for (const c of gatesFor(w, land, fresh, open, shut, t ? heartOf(w, t) : first, lot.free)) open.add(c);
  for (const f of fits) for (const m of f.marks) if (m.what === 'fence') { const l = m.cells!.filter((c) => open.has(c)); if (l.length) { m.gates = l; f.gates.push(...l); } } return out;
}
/** Whether each fence of the plan closes anything, with those it hangs together with. */
function closing(w: World, land: LandId, put: readonly Piece[], fits: readonly Fit[], lot: Lot): void {
  const l0 = fences(lot); const all = new Set(l0.filter((x) => !lot.down.has(x.id)).flatMap((x) => cellsOf(x))); if (!all.size) return; const open = [...lot.free, ...l0.filter((x) => lot.down.has(x.id)).flatMap((x) => cellsOf(x))]; const known: { of: Set<Cell>; in: Cell[] }[] = []; const walls = new Set<Cell>(); for (const x of lot.things) if (x.id === 'x0' && x.shut) for (const c of x.shut) walls.add(c);
  fits.forEach((f, i) => { if (f.no || put[i].what !== 'fence') return; const l = put[i].cells!; let k = known.find((q) => q.of.has(l[0])); if (!k) { const of = fenceOf(all, l); known.push(k = { of, in: insideOf(w, land, of, new Set([...all, ...walls]), open) }); } f.shut = k.in.length ? k.in : null; if (!k.in.length) f.ends = [l[0], l[l.length - 1]]; });
}
/** The ground that the fences which are there or marked close, and the ends of those with a gap: for the page, which shows it. */
export function closedBy(w: World, x: Thing): Cell[] { const lot = lotOf(w, x.land); const all = new Set(fences(lot).flatMap((y) => cellsOf(y))); return insideOf(w, x.land, fenceOf(all, cellsOf(x)), all); }

/** What the entry does: everything at once, and nobody walks there for it. A piece that does not fit is left out, and the rest stands. */
export function planned(w: World, by: PlayerId, d: unknown): Effect[] {
  const plan = drafted(w, d); if (!plan) return []; const { land } = plan; const { fits, gates } = checkPlan(w, by, plan); const out: Effect[] = []; const last: Effect[] = []; let no = w.next; const sites = thingsOf(w, land, 'homes/site'); let top = 0; for (const x of sites) top = Math.max(top, Number(x.n.first ?? 0));
  const rank = new Map<ThingId | number, number>(); for (const i of plan.first) { const x = typeof i === 'string' && Object.hasOwn(w.things, i) ? w.things[i as ThingId] : null; if (typeof i === 'number' ? !fits[i] || !!fits[i].no : !x || x.land !== land || !(canGo(x) || isDown(x))) continue; /* nothing that could go first */ rank.delete(i); rank.set(i, ++top); } const firstOf = (i: ThingId | number): Thing['n'] => (rank.has(i) ? { first: rank.get(i)! } : {});
  /* what is new */
  fits.forEach((f, i) => { const line = no; for (const m of f.marks) { const b = BUILDS[m.what]; const n = m.cells?.length ?? b.n; const t = townFor(w, land, by, m.at); no++; out.push({ do: 'thing', kind: 'homes/site', land, at: m.at, more: { town: t?.id ?? null, holds: {}, room: roomFor(m.what, n), n: { what: m.what, built: 0, ...(m.cells ? { cells: m.cells.join(), line } : {}), ...(m.gates?.length ? { gates: m.gates.join() } : {}), ...firstOf(i) }, ...(b.walls ? { shut: wallsOf(m.at), door: doorOf(m.at) } : {}) } }); } });
  for (const [id, l] of gates) { const x = w.things[id]; out.push({ do: 'set', id, set: { n: { gates: l.join() }, ...(x.kind === 'homes/fence' ? { shut: cellsOf(x).filter((c) => !l.includes(c)), bars: l } : {}) } }); }
  /* what is not wanted any more */
  const away = goes(w, land, plan.away).filter(canGo); const keep = new Set(things(w, land, plan.keep).map((x) => (isDown(x) ? String(x.n.down) : x.id))); const before = new Map<string, number>();
  for (const x of away) {
    if (x.kind === 'homes/site' && !built(x)) { last.push({ do: 'gone', id: x.id }, ...idle(w, x)); continue; } if (sites.some((y) => y.n.down === x.id)) continue; const what = x.kind === 'homes/site' ? builtOf(x) : madeOf(x)!; const n = x.kind === 'homes/site' ? built(x) : isLine(x) ? cellsOf(x).length : BUILDS[what].n;
    const k = `${x.n.line ?? x.id}|${what}`; const b = before.get(k) ?? 0; before.set(k, b + n); const by1 = [...rank].filter(([i]) => typeof i === 'string' && lineOf(w, w.things[i as ThingId]).includes(x)).map(([, r]) => r); no++;
    out.push({ do: 'thing', kind: 'homes/site', land, at: x.at, more: { town: x.town, holds: {}, room: 0, n: { what, built: 0, down: x.id, all: n, before: b, ...(isLine(x) ? { cells: String(x.n.cells), line: Number(x.n.line) } : {}), ...(by1.length ? { first: Math.max(...by1) } : {}) } } }); if (x.kind === 'homes/site') last.push(...idle(w, x));
  }
  for (const y of sites) if (isDown(y) && keep.has(String(y.n.down))) last.push({ do: 'gone', id: y.id }, ...idle(w, y));
  /* whoever is on the way to a mark that is not begun stops, and takes up what goes first */
  const leads = new Map<Thing, number>(); for (const [i, r] of rank) if (typeof i === 'string') { const own = lineOf(w, w.things[i as ThingId]); for (const y of sites) if (own.includes(y) || own.some((z) => z.id === y.n.down)) leads.set(y, r); }
  if (leads.size || [...rank.keys()].some((i) => typeof i === 'number' || away.some((x) => x.id === i))) for (const y of sites) if (!built(y) && !isDown(y) && !leads.has(y)) last.push(...idle(w, y));
  /* what goes first of all that is there already */
  for (const [y, r] of leads) out.push({ do: 'set', id: y.id, set: { n: { first: r } } });
  return [...out, ...last];
}
/** The room at a mark is for the pieces that are not in yet, and nothing else. */
export const roomFor = (what: Built, pieces: number): number => pieces * perOf(BUILDS[what]) * SIZE[BUILDS[what].of];
/** Whoever builds at a mark that is gone stops. */
const idle = (w: World, x: Thing): Effect[] => peopleIn(w, x.land).filter((p) => !p.by && p.plan?.steps.some((s) => (s.do === 'act' && s.act.on === x.id) || (s.do === 'put' && s.at === x.id))).map((p) => ({ do: 'plan', who: p.id, plan: null }) as const);

/* ---- taken down ---- */
/** The one rule for what is taken away, by hand or by those who were told to: it is gone, half of what was built in lies there, and what it held as well. Of the camp's first store the next one takes the place. */
export function comesDown(w: World, x: Thing, pieces: number, before = 0): Effect[] {
  const what = x.kind === 'homes/site' ? builtOf(x) : madeOf(x)!; const half = backOf(what, pieces, before); const t = x.town ? w.towns[x.town] : undefined; const out: Effect[] = [{ do: 'gone', id: x.id }, ...thingsOf(w, x.land, 'homes/site').filter((y) => y.n.down === x.id).map((y) => ({ do: 'gone', id: y.id }) as const)];
  if (Object.keys(half).length) out.push({ do: 'thing', kind: 'hands/heap', land: x.land, at: x.at, more: { town: x.town, holds: half } });
  if (t?.store === x.id) { const rest = storesOf(w, t.id).filter((y) => y !== x).sort((a, b) => Number(!!a.n.basket) - Number(!!b.n.basket) || apart2(a.at, x.at) - apart2(b.at, x.at) || num(a.id) - num(b.id))[0]; out.push({ do: 'town', id: t.id, set: rest ? { store: rest.id } : { store: NO_STORE, at: x.at } }); } return out;
}
/** How many pieces a thing that stands was built from. */
export const piecesIn = (x: Thing): number => (x.kind === 'homes/site' ? built(x) : isLine(x) ? cellsOf(x).length : BUILDS[madeOf(x)!].n);

/* Which towns a road joins: cells of a road that stand side by side, from near the middle, a store or a basket of one to near one of the other's. A bridge is part of a road that comes up to it on both banks. */
import { HIGH, WIDE, type Cell, type LandId, type Person, type Survey, type Thing, type Town, type TownId, type World } from '../../types.ts';
import { apart2, cellsOf, dayOf, gridOf, heartOf, isGrown, moves, peopleOf, sideOf, storesOf, thingsOf } from '../../core.ts';

export const NEAR = 6; const END = 2; // cells: how near to a middle or a store a road has to come, and how near to the end of a bridge
const NONE: readonly number[] = []; const NOBODY: readonly TownId[] = [];
/** The cells round one, itself among them, not farther than `r` as the crow flies. */
function round(c: Cell, r: number): Cell[] { const u = c % WIDE; const v = (c - u) / WIDE; const out: Cell[] = []; for (let dv = -r; dv <= r; dv++) for (let du = -r; du <= r; du++) if (du * du + dv * dv <= r * r && u + du >= 0 && u + du < WIDE && v + dv >= 0 && v + dv < HIGH) out.push(c + dv * WIDE + du); return out; }
/** The cells beside one that a road goes on to: along a row or a column. The big roads of older games run slanting too. */
const beside = (c: Cell, big: ReadonlySet<Cell>): Cell[] => { const u = c % WIDE; const out: Cell[] = []; for (const dv of [-WIDE, 0, WIDE]) for (const du of [-1, 0, 1]) { const d = c + dv + du; if ((du || dv) && u + du >= 0 && u + du < WIDE && (!du || !dv || (big.has(c) && big.has(d)))) out.push(d); } return out; };
const WET = '~:='; // no road goes through water: what an older game laid through the shallows ends at them
const onLand = (w: World, land: LandId, l: readonly Cell[]): Cell[] => { const g = gridOf(w, land).ground; return l.filter((c) => !WET.includes(g[c] ?? '#')); };
/** The big roads of older games count as much as one that somebody has drawn. */
const bigOnes = (w: World, land: LandId): ReadonlySet<Cell> => new Set(onLand(w, land, thingsOf(w, land, 'work/road').flatMap((x) => x.way?.cells ?? [])));
/** Every stretch of road by a number, the same for all cells that hang together. */
function stretches(w: World, land: LandId, more: readonly Cell[] = []): Map<Cell, number> {
  const big = bigOnes(w, land); const of = new Map<Cell, number>([...onLand(w, land, thingsOf(w, land, 'homes/road').flatMap(cellsOf)), ...big, ...onLand(w, land, more)].map((c) => [c, 0])); let n = 0;
  for (const s of of.keys()) if (!of.get(s)) { of.set(s, ++n); const q = [s]; for (const c of q) for (const d of beside(c, big)) if (of.get(d) === 0) { of.set(d, n); q.push(d); } }
  for (const x of thingsOf(w, land, 'river/bridge')) {
    const ends = endsOf(w, land, x.way?.cells ?? []).map((l) => new Set(l.map((c) => of.get(c)).filter((k) => k !== undefined))); if (ends.some((l) => !l.size)) continue;
    const all = new Set(ends.flatMap((l) => [...l])); const [one] = all; for (const [c, k] of of) if (all.has(k)) of.set(c, one); for (const c of x.way!.cells) of.set(c, one);
  }
  return of;
}
/** The cells round both ends of a bridge, bank by bank. */
function endsOf(w: World, land: LandId, cells: readonly Cell[]): Cell[][] { const g = gridOf(w, land).ground; const dry = cells.filter((c) => !WET.includes(g[c])); return (['h', 'f'] as const).map((s) => { const by = (l: readonly Cell[]): Cell[] => l.filter((c) => sideOf(w, land, c) === s); const own = by(dry); return [...new Set((own.length ? own : by(cells)).flatMap((c) => round(c, END)))].filter((c) => sideOf(w, land, c) === s); }); }

/* Worked out once for the roads and bridges there are, beside the world, and never saved. A road that is laid or taken up changes the stamp, as many other things do that open or shut a way: then the cells they lie on are looked at, and only when those are others is it worked out anew. A sign, a store and people are asked for each time. */
interface Kept { stamp: number; on: readonly unknown[]; of: Map<Cell, number>; near: Map<string, readonly number[]> }
const kept = new WeakMap<Survey, Kept>();
function keptOf(w: World, land: LandId): Kept { const { survey, stamp } = w.lands[land]; let k = kept.get(survey); if (k?.stamp === stamp) return k;
  const on: unknown[] = []; for (const x of thingsOf(w, land, 'homes/road')) on.push(x.n.cells ?? x.at); for (const kind of ['work/road', 'river/bridge'] as const) { on.push(kind); for (const x of thingsOf(w, land, kind)) on.push(x.way?.cells); }
  if (k && k.on.length === on.length && k.on.every((c, i) => c === on[i])) k.stamp = stamp; else kept.set(survey, k = { stamp, on, of: stretches(w, land), near: new Map() }); return k; }
/** Where a road can come to a town: its middle, and every store and basket it has, so that a town stays joined when its first store takes the place of its basket as the middle. */
const doorsOf = (w: World, t: Town): Cell[] => [...new Set([heartOf(w, t), ...storesOf(w, t.id).map((x) => x.at)])];
/** The cells near enough to one of them, on its own bank. All that is asked about a road and a town goes by these. */
const about = (w: World, t: Town): Cell[] => [...new Set(doorsOf(w, t).flatMap((at) => { const side = sideOf(w, t.land, at); return round(at, NEAR).filter((c) => sideOf(w, t.land, c) === side); }))];
/** The stretches that come near to a town. */
const comes = (w: World, t: Town, of: Map<Cell, number>): number[] => [...new Set(about(w, t).filter((c) => of.has(c)).map((c) => of.get(c)!))];
function nearOf(w: World, t: Town): readonly number[] { const k = keptOf(w, t.land); if (!k.of.size) return NONE; const at = doorsOf(w, t).join(); let l = k.near.get(at); if (!l) k.near.set(at, l = comes(w, t, k.of)); return l; }

/** Is this a town that can trade: with a name or a sign, a store or a basket, and somebody grown? */
const counts = (w: World, t: Town): boolean => storesOf(w, t.id).length > 0 && (!!t.name || thingsOf(w, t.land, 'homes/sign').some((x) => x.town === t.id)) && peopleOf(w, t.id).some((p) => isGrown(w, p));
const num = (t: TownId): number => Number(t.slice(1));
/* The answers for a land, until a way opens or shuts, a sign or a store comes, goes or is another's, a town has another name or middle, somebody comes, goes or moves house, or a day begins, on which somebody may have grown up. A list the core hands out never changes, so it is enough to see that it is the same one. */
interface Answers { stamp: number; signs: readonly Thing[]; stores: readonly Thing[]; people: readonly Person[]; day: number; towns: number; of: Map<TownId, readonly TownId[]> }
const answers = new WeakMap<World, Map<LandId, Answers>>();
function answersOf(w: World, land: LandId): Answers {
  let m = answers.get(w); if (!m) answers.set(w, m = new Map()); const { stamp } = w.lands[land]; const signs = thingsOf(w, land, 'homes/sign'); const stores = thingsOf(w, land, 'life/store'); const people = peopleOf(w); const day = dayOf(w.t); let k = m.get(land);
  if (!k || k.stamp !== stamp || k.signs !== signs || k.stores !== stores || k.people !== people || k.day !== day || k.towns !== moves.towns) m.set(land, k = { stamp, signs, stores, people, day, towns: moves.towns, of: new Map() }); return k;
}
/** The towns a road joins one to, the first ones first. */
export function joined(w: World, town: TownId): readonly TownId[] { const t = w.towns[town]; if (!t || !w.lands[t.land]?.survey) return NOBODY; const { of } = answersOf(w, t.land); let l = of.get(town); if (!l) of.set(town, l = joinedTo(w, t)); return l; }
function joinedTo(w: World, t: Town): readonly TownId[] {
  if (!thingsOf(w, t.land, 'homes/road').length && !thingsOf(w, t.land, 'work/road').length) return NOBODY; const out: TownId[] = []; let l: readonly number[] | null = null; // the roads are gone over only when there is another town that one could join it to
  for (const id in w.towns) { const o = w.towns[id as TownId]; if (o === t || o.land !== t.land || !counts(w, o)) continue; if (!l) { if (!counts(w, t)) return NOBODY; l = nearOf(w, t); if (!l.length) return NOBODY; } for (const k of nearOf(w, o)) if (l.includes(k)) { out.push(o.id); break; } }
  return out.length > 1 ? out.sort((a, b) => num(a) - num(b)) : out;
}
export const areJoined = (w: World, a: TownId, b: TownId): boolean => joined(w, a).includes(b);

/* ---- a road that is being drawn ---- */
/** The fewest cells still to be laid from one town to every cell. */
function gaps(w: World, t: Town, of: Map<Cell, number>): Int32Array {
  const { ground, pace } = gridOf(w, t.land); const big = bigOnes(w, t.land); const d = new Int32Array(WIDE * HIGH).fill(FAR); const over = new Map<Cell, readonly Cell[]>(); // over a bridge from one bank to the other
  for (const x of thingsOf(w, t.land, 'river/bridge')) { const [a, b] = endsOf(w, t.land, x.way?.cells ?? []); for (const c of a) over.set(c, b); for (const c of b) over.set(c, a); }
  const open = (c: Cell): number => (of.has(c) ? 0 : (ground[c] === '.' || ground[c] === 'w') && pace.foot[c] ? 1 : FAR); let now: Cell[] = []; let then: Cell[] = [];
  const to = (c: Cell, n: number): void => { const k = open(c); if (k < FAR && n + k < d[c]) { d[c] = n + k; (k ? then : now).push(c); } }; for (const c of about(w, t)) to(c, 0);
  for (let n = 0; now.length || then.length; n++) {
    for (const c of now) { if (d[c] !== n) continue; for (const e of beside(c, big)) to(e, n); for (const e of over.get(c) ?? NONE) to(e, n); }
    now = then; then = [];
  }
  return d;
}
const FAR = 1e6;
const least = (w: World, d: Int32Array, o: Town): number => about(w, o).reduce((n, c) => Math.min(n, d[c]), FAR);
/** The two towns a road over these cells would join, or, of those it brings nearer to each other, the two that lack the least, and how many cells they lack. One that brings none nearer still says what the town lacks that it begins by. Null where no road can join any. */
export function joins(w: World, land: LandId, cells: readonly Cell[]): { a: TownId; b: TownId; missing: number } | null {
  const l = Object.values(w.towns).filter((t) => t.land === land && counts(w, t)).sort((a, b) => num(a.id) - num(b.id)); if (l.length < 2 || !cells.length) return null;
  const { of } = keptOf(w, land); const all = stretches(w, land, cells); const near = l.map((t) => comes(w, t, all)); type Lack = { a: TownId; b: TownId; missing: number }; let best = null as Lack | null; let still = null as Lack | null; const off = l.map((t) => Math.min(...doorsOf(w, t).map((c) => apart2(c, cells[0])))); const by = l[off.indexOf(Math.min(...off))];
  l.forEach((a, i) => {
    let had: Int32Array | null = null; let has: Int32Array | null = null; l.slice(i + 1).forEach((b, j) => {
      if (areJoined(w, a.id, b.id) || best?.missing === 0) return; if (near[i].some((k) => near[i + 1 + j].includes(k))) { best = { a: a.id, b: b.id, missing: 0 }; return; }
      const missing = Math.max(1, least(w, has ??= gaps(w, a, all), b)); if (missing < (best?.missing ?? FAR) && missing < least(w, had ??= gaps(w, a, of), b)) best = { a: a.id, b: b.id, missing }; else if ((a === by || b === by) && missing < (still?.missing ?? FAR)) still = { a: a.id, b: b.id, missing };
    });
  });
  return best ?? still;
}

/* Gold rocks and dry country. Where they lie follows from the survey alone, as the stones on the ground do: nothing is made, no cell is shut, and an old game has them at once. Only what was broken off is kept, by cell. */
import { DAY, HIGH, WIDE, type Cell, type Effect, type Kind, type LandId, type Person, type Survey, type Thing, type World } from '../../types.ts';
import { apart2, cellsOf, gridOf, hash, peopleIn, sideOf, thingsOf } from '../../core.ts';
import { BUILDS, isGone } from '../../building.ts';
import { doorOf, wallsOf } from '../../land/house.ts';
import type { Slice } from './slice.ts';

/** The numbers, and the only place for them. `far`, `apart`, `dry`, `round`, `boar`: cells. `load`: pieces. `within`: how much farther than the nearest cell that will do a small rock may lie. */
export const GOLD_ROCKS = { small: 2, loads: 4, big: 12, load: 10, need: 600, hands: 2, days: 8, far: 18, apart: 13, within: 6, dry: 26, round: 8, boar: 16 } as const;
export const REACH = 5; // squares of cells: so far off somebody breaks gold from it
const RING = [0, 1, -1, WIDE, -WIDE, WIDE + 1, WIDE - 1, 1 - WIDE, -WIDE - 1] as const;

/** `middle`: of the dry country, null where a valley has no room for it. `dry`: 1 for each of its cells. */
interface Lay { rocks: readonly { at: Cell; big: boolean }[]; middle: Cell | null; dry: Uint8Array }
const lays = new WeakMap<Survey, Lay>();
export function layOf(w: World, land: LandId): Lay {
  const s = w.lands[land].survey; const had = lays.get(s); if (had) return had; const { ground } = gridOf(w, land); const { home, camp, landing } = s.places; const from = [home ?? landing, camp].filter((c): c is Cell => c !== undefined);
  const k: { rocks: { at: Cell; big: boolean }[]; middle: Cell | null; dry: Uint8Array } = { rocks: [], middle: null, dry: new Uint8Array(WIDE * HIGH) }; lays.set(s, k); if (!from.length) return k; const side = sideOf(w, land, from[0]);
  /* what can be walked to from home with dry feet, by the ground alone */
  const open = new Uint8Array(WIDE * HIGH); const q = [from[0]]; open[from[0]] = 1; for (let i = 0; i < q.length; i++) for (const d of [1, -1, WIDE, -WIDE]) { const n = q[i] + d; if (n >= 0 && n < WIDE * HIGH && Math.abs((n % WIDE) - (q[i] % WIDE)) <= 1 && !open[n] && '.w;'.includes(ground[n]) && sideOf(w, land, n) === side) { open[n] = 1; q.push(n); } }
  const trees = new Uint8Array(WIDE * HIGH); for (const t of s.trees) trees[t[1]] = 1; const not = new Set<Cell>([...Object.values(s.places), ...s.gap.cells, ...(s.house === undefined ? [] : [...wallsOf(s.house), doorOf(s.house)])]);
  const clear = (c: Cell): boolean => { for (const d of RING) if (!open[c + d] || ground[c + d] !== '.' || trees[c + d] || not.has(c + d)) return false; return true; }; const good: Cell[] = []; for (let v = 3; v < HIGH - 3; v++) for (let u = 3; u < WIDE - 3; u++) if (open[v * WIDE + u] && clear(v * WIDE + u)) good.push(v * WIDE + u);
  const off = (c: Cell): number => { let n = Infinity; for (const x of from) n = Math.min(n, apart2(x, c)); return n; };
  /* dry country: where the least grows and flows. What lies past the edge of the land counts as if something did, so that a stretch cut off by the edge has no advantage */
  const r = GOLD_ROCKS.round; const wide = WIDE + 2 * r + 1; const upTo = new Int32Array(wide * (HIGH + 2 * r)); // how many such cells there are in each row up to each cell, with the rows and cells past the edge
  for (let y = -r; y < HIGH + r; y++) { let n = 0; let i = (y + r) * wide; for (let x = -r; x < WIDE + r; x++) { if (x < 0 || y < 0 || x >= WIDE || y >= HIGH || trees[y * WIDE + x] || '#w~:='.includes(ground[y * WIDE + x])) n++; upTo[++i] = n; } }
  const half: number[] = []; for (let y = -r; y <= r; y++) { let x = r; while (x * x + y * y > r * r) x--; half.push(x); }
  const busy = (c: Cell): number => { let n = 0; const u = c % WIDE; const v = (c - u) / WIDE; for (let k = 0; k <= 2 * r; k++) { const i = (v + k) * wide + u + r; n += upTo[i + half[k] + 1] - upTo[i - half[k]]; } return n; };
  const boar = s.places.thicket; const calm = (c: Cell): boolean => boar === undefined || apart2(c, boar) >= GOLD_ROCKS.boar * GOLD_ROCKS.boar; // his bushes bear, and a fence there takes as long as it always has
  let least = Infinity; for (const some of [calm, () => true]) { for (const c of good) if (off(c) >= GOLD_ROCKS.dry * GOLD_ROCKS.dry && some(c)) { const n = busy(c); if (n < least) { least = n; k.middle = c; } } if (k.middle !== null) break; }
  if (k.middle !== null) { k.rocks.push({ at: k.middle, big: true }); for (let c = Math.max(0, k.middle - r * WIDE - r); c < Math.min(WIDE * HIGH, k.middle + r * WIDE + r + 1); c++) if (apart2(c, k.middle) <= r * r && '.w;'.includes(ground[c]) && sideOf(w, land, c) === side) k.dry[c] = 1; }
  for (let i = 0; i < GOLD_ROCKS.small; i++) {
    const free = good.filter((c) => !k.dry[c] && k.rocks.every((x) => apart2(x.at, c) >= GOLD_ROCKS.apart * GOLD_ROCKS.apart)); if (!free.length) break; const l = free.filter((c) => off(c) >= GOLD_ROCKS.far * GOLD_ROCKS.far); if (!l.length) { k.rocks.push({ at: free.reduce((a, c) => (off(c) > off(a) ? c : a)), big: false }); continue; }
    const near = Math.min(...l.map((c) => apart2(c, from[0]))); let n = GOLD_ROCKS.within as number; while ((n - GOLD_ROCKS.within + 1) * (n - GOLD_ROCKS.within + 1) <= near) n++; const some = l.filter((c) => apart2(c, from[0]) <= n * n); k.rocks.push({ at: some[hash(`${land}|gold|${i}|${s.trees.length}|${from[0]}`) % some.length], big: false });
  }
  return k;
}

/** Is this cell dry ground? A world without the part has none. */
export const dry = (w: World, land: LandId, c: Cell): boolean => !!w.rules.trade && layOf(w, land).dry[c] === 1;
export const dryAt = (w: World, land: LandId): Cell | null => (w.rules.trade ? layOf(w, land).middle : null);

/** One rock as it is now: its cell, how many loads are left and of how many. */
export interface Rock { at: Cell; big: boolean; left: number; of: number }
/** What is built over a rock covers it until it is taken away: a mark is not built yet, and what lies loose or rolls is no cover. */
const covers = (x: Thing): boolean => !isGone(x);
const COVERS: readonly Kind[] = [...new Set(Object.values(BUILDS).map((b) => b.kind).filter((k) => k !== 'hands/cart')), 'work/yard', 'work/road', 'iron/rock']; // the kinds of those
const under = new WeakMap<Lay, { all: readonly Thing[]; of: readonly (readonly Thing[])[]; stamp: number; free: Lay['rocks'] }>();
/** The rocks that nothing stands on. Looked at again when one of those came, went, or shut a way. */
function bare(w: World, land: LandId): Lay['rocks'] {
  const lay = layOf(w, land); const { stamp } = w.lands[land]; const had = under.get(lay); const all = thingsOf(w, land); if (had && had.stamp === stamp) { if (had.all === all) return had.free; let i = 0; while (i < COVERS.length && had.of[i] === thingsOf(w, land, COVERS[i])) i++; if (i === COVERS.length) { had.all = all; return had.free; } }
  const of = COVERS.map((k) => thingsOf(w, land, k)); const at = new Set(lay.rocks.map((r) => r.at)); const look = (l: readonly Cell[]): void => { for (const c of l) at.delete(c); }; for (const l of of) for (const x of l) if (covers(x)) { look(cellsOf(x)); if (x.shut) look(x.shut); if (x.way) look(x.way.cells); } const free = lay.rocks.filter((r) => at.has(r.at)); under.set(lay, { all, of, stamp, free }); return free;
}
const allOf = (big: boolean): number => (big ? GOLD_ROCKS.big : GOLD_ROCKS.loads);
/** Loads that are left in one. */
function leftIn(w: World, land: LandId, r: Lay['rocks'][number]): number { const k = (w.slices.trade as Slice | undefined)?.broken?.[land]?.[r.at]; const all = allOf(r.big); return !k || (k.n >= all && w.t >= k.t + GOLD_ROCKS.days * DAY) ? all : Math.max(0, all - k.n); }
/** The gold rocks that can be seen, also one that is used up and will be whole again. */
export const rocks = (w: World, land: LandId): readonly Rock[] => (w.rules.trade && w.lands[land] ? bare(w, land).map((r) => ({ at: r.at, big: r.big, left: leftIn(w, land, r), of: allOf(r.big) })) : []);
export const rockAt = (w: World, land: LandId, c: Cell): Rock | null => rocks(w, land).find((r) => r.at === c) ?? null;
/** How many are at a rock, or on the way to it to break gold: counted up to `most`. */
export const breaking = (w: World, land: LandId, at: Cell, but?: Person, most = Infinity): number => { let n = 0; for (const q of peopleIn(w, land)) if (q !== but && q.plan && q.down === null) for (const s of q.plan.steps) if (s.do === 'act' && s.act.on === at && s.act.kind === 'trade/break') { if (++n >= most) return n; break; } return n; };
/** One load more is gone. After the last the days are counted until it is whole. */
export const broken = (w: World, land: LandId, r: Rock): Effect => ({ do: 'slice', path: ['broken', land, String(r.at)], value: { n: r.of - r.left + 1, t: w.t }, still: 1 });

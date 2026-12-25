/* Rocks with iron in them: where they stand, how much is left, and when a rock that is gone comes back. */
import { DAY, HIGH, WIDE, type Cell, type Effect, type LandId, type Person, type Survey, type Thing, type World } from '../../types.ts';
import { apart2, cellsOf, gridOf, openAt, peopleIn, pickOf, placeOf, reach, sideOf, thingsOf } from '../../core.ts';
import { offers as others } from '../../offers.ts';

/** The numbers, and the only place for them. `far`, `apart`, `off`: cells. `within`: how much farther than the nearest cell that will do the first and the second may be, so that not every valley has them alike. */
export const ROCKS = { many: 3, loads: 8, need: 600, hands: 2, days: 8, far: 14, apart: 13, off: 2, within: [5, 12] } as const;
const FAR = ROCKS.far * ROCKS.far; const APART = ROCKS.apart * ROCKS.apart;
export const REACH = 5; // squares of cells: so far off somebody breaks iron from it
export const loadsIn = (x: Thing): number => Number(x.n.left ?? 0);
/** In how many steps a rock is drawn: 4 is whole, 0 gone. */
export const stepOf = (x: Thing): number => Math.ceil((loadsIn(x) * 4) / ROCKS.loads);
/** Who is at a rock, or on the way to it to break iron. */
export const breaking = (w: World, x: Thing, but?: Person): number => { let n = 0; for (const q of peopleIn(w, x.land)) if (q !== but && q.down === null && q.plan?.steps.some((s) => s.do === 'act' && s.act.kind === 'iron/break' && s.act.on === x.id)) n++; return n; };

const AROUND = [0, 1, -1, WIDE, -WIDE, WIDE + 1, WIDE - 1, 1 - WIDE, -WIDE - 1] as const;
/** The cells to stand on at a rock: beside it first, then before and behind it. */
export const besides = (at: Cell): readonly Cell[] => [at - 1, at + 1, at + WIDE, at - WIDE];

const wooded = new WeakMap<Survey, ReadonlySet<Cell>>();
/** Where trees stand or stood, and a cell about them. */
function treesIn(w: World, land: LandId): ReadonlySet<Cell> { const s = w.lands[land].survey; let k = wooded.get(s); if (!k) { const l = new Set<Cell>(); for (const t of s.trees) for (const d of AROUND) l.add(t[1] + d); wooded.set(s, k = l); } return k; }
/** Cells within `ROCKS.off` of anything that stands or is marked. */
function takenIn(w: World, land: LandId, but?: Thing): ReadonlySet<Cell> {
  const out = new Set<Cell>(); const near = (c: Cell, r: number): void => { for (let dv = -r; dv <= r; dv++) for (let du = -r; du <= r; du++) if (du * du + dv * dv <= r * r) out.add(c + dv * WIDE + du); };
  for (const x of thingsOf(w, land)) if (x !== but && !x.puller && x.kind !== 'hands/heap' && x.kind !== 'hands/lying' && x.kind !== 'deer/deer') for (const c of [...cellsOf(x), x.at, ...(x.shut ?? []), ...(x.way?.cells ?? []), ...(x.door === undefined ? [] : [x.door]), ...(x.kind.startsWith('family/') && x.n.b !== undefined ? [Number(x.n.a), Number(x.n.b), Number(x.n.c)] : [])]) near(c, ROCKS.off); // and where somebody who goes about camps on other days
  for (const c of [...Object.values(w.lands[land].survey.places), ...others.wolves.keeps(w, land)]) near(c, ROCKS.off); return out;
}
/** Open ground with open ground all round: so a rock never closes a way, and two people have room at it. */
export function clear(w: World, land: LandId, c: Cell): boolean {
  const u = c % WIDE; const v = Math.floor(c / WIDE); if (u < 3 || v < 3 || u > WIDE - 4 || v > HIGH - 4) return false; const g = gridOf(w, land).ground; const side = sideOf(w, land, c);
  return '.w'.includes(g[c]) && AROUND.every((d) => openAt(w, land, c + d) > 0 && sideOf(w, land, c + d) === side && !'~:='.includes(g[c + d]));
}
/** The cells a rock may stand on, by what stands about them. */
function spots(w: World, land: LandId, but?: Thing): Cell[] {
  const trees = treesIn(w, land); const taken = takenIn(w, land, but); const out: Cell[] = []; for (let c = 0; c < WIDE * HIGH; c++) if (!trees.has(c) && !taken.has(c) && clear(w, land, c) && !AROUND.some((d) => others.boar.minds(w, land, c + d))) out.push(c); return out;
}
const rock = (land: LandId, at: Cell): Effect => ({ do: 'thing', kind: 'iron/rock', land, at, more: { shut: [at], n: { left: ROCKS.loads, back: 0 } } });

/** The rocks of a land, on the first tick or hour that is lived there. Two on the bank people begin on, the third over the river where there is room for it. */
export function laidIn(w: World, land: LandId): Effect[] {
  const { places } = w.lands[land].survey; const home = places.home ?? places.landing; if (home === undefined) return []; const from = [home, ...(places.camp === undefined ? [] : [places.camp])]; const side = sideOf(w, land, home); const all = spots(w, land);
  const near = all.filter((c) => sideOf(w, land, c) === side && reach(w, land, home, c) && others.river.dry(w, land, home, c)); const far = (c: Cell): number => Math.min(...from.map((x) => apart2(x, c))); const had: Cell[] = [];
  const pick = (l: readonly Cell[], within: number): boolean => { // the nearest that will do, or one a little farther
    const good = l.filter((c) => far(c) >= FAR && had.every((x) => apart2(x, c) >= APART)); if (!good.length) return false; let least = Infinity; for (const c of good) least = Math.min(least, apart2(c, home)); let r = within; while ((r - within + 1) * (r - within + 1) <= least) r++; const some = good.filter((c) => apart2(c, home) <= r * r);
    had.push(some[pickOf(w.seed, 'iron/rock', `${land}|${had.length}`, 0, some.length)]); return true;
  };
  if (!pick(near, ROCKS.within[0]) && near.length) had.push(near.reduce((a, c) => (far(c) > far(a) ? c : a))); // a small valley: as far off as feet get
  pick(near, ROCKS.within[1]); if (!pick(all.filter((c) => sideOf(w, land, c) !== side), ROCKS.within[1])) pick(near, ROCKS.within[1]);
  return had.map((c) => rock(land, c));
}
/** After its last load a rock is open ground. After some days it is whole again, on its own cell, or on the nearest free one when something has come there. */
export const taken = (w: World, x: Thing): Effect => { const left = loadsIn(x) - 1; return { do: 'set', id: x.id, set: left > 0 ? { n: { left } } : { shut: [], n: { left: 0, back: w.t + ROCKS.days * DAY } } }; };
export function backIn(w: World, land: LandId): Effect[] {
  const out: Effect[] = []; let used = false; for (const x of thingsOf(w, land, 'iron/rock')) {
    if (loadsIn(x) > 0 || w.t < Number(x.n.back) || used) continue; const own = clear(w, land, x.at) && !thingsOf(w, land).some((y) => y !== x && !y.puller && [...cellsOf(y), y.at, ...(y.way?.cells ?? []), ...(y.door === undefined ? [] : [y.door])].includes(x.at));
    const side = sideOf(w, land, x.at); const at = own ? x.at : spots(w, land, x).filter((c) => sideOf(w, land, c) === side && reach(w, land, c, x.at)).reduce<Cell | null>((a, c) => (a === null || apart2(c, x.at) < apart2(a, x.at) ? c : a), null);
    if (at === null || peopleIn(w, land).some((p) => placeOf(w, p) === at)) continue; used = true; out.push({ do: 'set', id: x.id, set: { at, shut: [at], n: { left: ROCKS.loads, back: 0 } } }); // one in an hour, so that two never come to stand side by side
  }
  return out;
}

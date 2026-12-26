/* The city's pile: one thing for each town that a road has joined to another, beside its store. It is never one of the town's stores, and only trade and whoever is played touch it. */
import { HIGH, ROOM, WIDE, type Cell, type Effect, type LandId, type Kind, type Thing, type Town, type TownId, type World } from '../../types.ts';
import { apart2, cellsOf, fitsIn, gridOf, heartOf, openAt, reach, sideOf, storesOf, thingsOf } from '../../core.ts';
import { layOf } from './gold.ts';
import { joined } from './joined.ts';

export const pileOf = (w: World, town: TownId): Thing | null => { const t = w.towns[town]; if (!t) return null; for (const x of thingsOf(w, t.land, 'trade/pile')) if (x.town === town) return x; return null; };
export const goldOf = (w: World, town: TownId): number => pileOf(w, town)?.holds?.gold ?? 0;

/** What comes and goes, and nothing gives way to. */
const LOOSE: ReadonlySet<Kind> = new Set(['hands/heap', 'hands/lying', 'hands/cart', 'trade/pile', 'deer/deer', 'boar/boar', 'wolves/wolf']);
/** Those of some cells that nothing stands on: all things of the land are gone over once for all of them. */
function bare(w: World, land: LandId, l: readonly Cell[]): (c: Cell) => boolean {
  const is = new Uint8Array(WIDE * HIGH); for (const c of l) is[c] = 1; const not = (l: readonly Cell[]): void => { for (const c of l) is[c] = 0; };
  if (l.length) for (const x of thingsOf(w, land)) if (!LOOSE.has(x.kind)) { is[x.at] = 0; if (x.door !== undefined) is[x.door] = 0; if (x.shut) not(x.shut); if (x.way) not(x.way.cells); if (x.n.cells !== undefined) not(cellsOf(x)); } return (c) => is[c] === 1;
}
/** On a gold rock or right beside it: it would cover the rock for good. */
const onRock = (w: World, land: LandId, c: Cell): boolean => layOf(w, land).rocks.some((r) => apart2(r.at, c) <= (r.big ? 5 : 2));
const FROM = 4; const TO = 100; // from two cells off the store to ten
/** The nearest open cell by the store of a town, where a cart gets to if there is one. */
function placeFor(w: World, t: Town): Cell | null {
  const at = heartOf(w, t); const { ground } = gridOf(w, t.land); const side = sideOf(w, t.land, at); const l: [d: number, c: Cell][] = [];
  for (let c = Math.max(0, at - 10 * WIDE - 10); c <= at + 10 * WIDE + 10; c++) { const d = apart2(c, at); if (d >= FROM && d <= TO && ground[c] === '.' && sideOf(w, t.land, c) === side && !onRock(w, t.land, c)) l.push([d, c]); } l.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const free = bare(w, t.land, l.map(([, c]) => c)); const ok = l.filter(([, c]) => openAt(w, t.land, c) && free(c)); for (const mode of ['cart', 'foot'] as const) for (const [, c] of ok) if (openAt(w, t.land, c, mode) && reach(w, t.land, at, c, mode)) return c; return null;
}
/** Once an hour: a town that has been joined gets its pile, one that is built over goes to another cell, and gold that lies in a store goes over to it. */
export function kept(w: World, land: LandId): Effect[] {
  const out: Effect[] = []; const piles = thingsOf(w, land, 'trade/pile'); if (!piles.length && !thingsOf(w, land, 'homes/road').length && !thingsOf(w, land, 'work/road').length) return out;
  const free = bare(w, land, piles.map((x) => x.at));
  for (const id in w.towns) {
    const t = w.towns[id as TownId]; if (t.land !== land) continue; const x = piles.find((y) => y.town === t.id); if (!x) { if (joined(w, t.id).length) { const at = placeFor(w, t); if (at !== null) out.push({ do: 'thing', kind: 'trade/pile', land, at, more: { town: t.id, holds: {}, room: ROOM.store, n: { halves: 1 } } }); } continue; }
    if (!openAt(w, land, x.at) || !free(x.at) || onRock(w, land, x.at) || (!storesOf(w, t.id).length && apart2(x.at, heartOf(w, t)) > TO)) { const at = placeFor(w, t); if (at !== null) out.push({ do: 'set', id: x.id, set: { at } }); }
    let room = fitsIn(x, 'gold'); for (const y of storesOf(w, t.id)) { const n = Math.min(room, y.holds?.gold ?? 0); if (n > 0) { room -= n; out.push({ do: 'goods', at: y.id, what: 'gold', n: -n }, { do: 'goods', at: x.id, what: 'gold', n }); } }
  }
  return out;
}

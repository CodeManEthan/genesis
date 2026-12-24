/* Where the first house stands, and which cells are its walls. Whole numbers and the ground alone: the survey asks as well as the rules. */
import { HIGH, WIDE, type Cell, type LandId, type Thing, type World } from '../types.ts';
import { apart2, openAt, sideOf, thingsOf } from '../core.ts';

/** The walls as they are drawn: 48 x 24 pixels on the ground are the middle cell and the four beside it. The door is on the lower left. */
export const wallsOf = (at: Cell): Cell[] => [at, at + 1, at - 1, at + WIDE, at - WIDE];
export const doorOf = (at: Cell): Cell => at + WIDE - 1;
/** What lies about it: `out` cells to each side, from `up` above to `low` below. */
export function about(at: Cell, out: number, up: number, low: number): Cell[] { const l: Cell[] = []; for (let v = -up; v <= low; v++) for (let u = -out; u <= out; u++) l.push(at + v * WIDE + u); return l; }
/** Right above home, else a step to one side or further back. Never below: it would hide the store. */
const SPOTS = [[0, -3], [1, -3], [-1, -3], [2, -3], [-2, -3], [0, -4], [1, -4], [-1, -4], [3, -3], [-3, -3], [2, -4], [-2, -4], [0, -5], [4, -3], [-4, -3]] as const;
export const spotsBy = (home: Cell): Cell[] => SPOTS.map(([u, v]) => home + v * WIDE + u).filter((c) => { const u = c % WIDE; const v = Math.floor(c / WIDE); return Math.abs(u - (home % WIDE)) < 5 && u > 4 && v > 4 && u < WIDE - 5 && v < HIGH - 5; });

/** Can a house stand here? On open ground of one bank, on no place and no thing, and whoever could get from one cell to another before still can, on foot, with a cart and as a beast. */
/** Can everybody who stands beside the walls get to everybody else there without going further off? Mostly so, and then a house cuts nobody off, and the land need not be walked through. */
function roundabout(w: World, land: LandId, ring: readonly Cell[], mode: 'foot' | 'cart' | 'beast', { shut, free }: Laid): boolean {
  const open = ring.filter((c) => !shut.has(c) && (free.has(c) || openAt(w, land, c, mode))); if (!open.length) return true; const got = new Set([open[0]]); for (const c of got) { const u = c % WIDE; for (const d of [u < WIDE - 1 ? 1 : 0, u ? -1 : 0, WIDE, -WIDE]) if (d && open.includes(c + d)) got.add(c + d); } return got.size === open.length;
}
/** A plan over the land: what stands then, cells that will be shut since a fence is marked there, and those that are open again. */
interface Laid { shut: ReadonlySet<Cell>; free: ReadonlySet<Cell>; things?: readonly Thing[] }
const BARE: Laid = { shut: new Set(), free: new Set() };
export function fitsHouse(w: World, land: LandId, at: Cell, laid: Laid = BARE): boolean {
  const { shut: soon, free } = laid; const open = (c: Cell, mode: 'foot' | 'cart' | 'beast' = 'foot'): boolean => free.has(c) || openAt(w, land, c, mode) > 0; const walls = wallsOf(at); const door = doorOf(at); const all = [...walls, door]; if (all.some((c) => soon.has(c))) return false; const { places } = w.lands[land].survey; const side = sideOf(w, land, at);
  if (all.some((c) => !open(c) || sideOf(w, land, c) !== side) || !open(door, 'cart') || Object.values(places).some((c) => all.includes(c))) return false;
  if ((laid.things ?? thingsOf(w, land)).some((x) => all.includes(x.at) || x.shut?.some((c) => all.includes(c)) || x.bars?.some((c) => all.includes(c)) || x.way?.cells.some((c) => walls.includes(c)) || (x.beds && apart2(x.at, at) <= 25))) return false;
  const ring = about(at, 2, 2, 2).filter((c) => !walls.includes(c));
  for (const mode of ['foot', 'cart', 'beast'] as const) {
    const parts = (shut: readonly Cell[]): Map<Cell, number> => { // the cells round it, and which of them belong together
      const seen = new Uint8Array(WIDE * HIGH); for (const c of soon) seen[c] = 1; for (const c of shut) seen[c] = 1; const of = new Map<Cell, number>(); let n = 0;
      for (const from of ring) { if (seen[from] || !open(from, mode)) continue; n++; const q = [from]; seen[from] = 1; while (q.length) { const c = q.pop()!; if (ring.includes(c)) of.set(c, n); const u = c % WIDE; for (const d of [u < WIDE - 1 ? 1 : 0, u ? -1 : 0, WIDE, -WIDE]) if (d && !seen[c + d] && open(c + d, mode)) { seen[c + d] = 1; q.push(c + d); } } }
      return of;
    };
    if (roundabout(w, land, ring, mode, laid)) continue; const before = parts([]); const after = parts(walls); const now = new Map<number, number>(); for (const [c, n] of before) { const m = after.get(c)!; if ((now.get(n) ?? m) !== m) return false; now.set(n, m); }
  }
  return true;
}
/** The survey's own place for it, else the first by home that fits: a survey from before it had one names none. Null when nowhere does. */
export function houseSpot(w: World, land: LandId): Cell | null { const { house, places } = w.lands[land].survey; return [...(house === undefined ? [] : [house]), ...spotsBy(places.home!)].find((c) => fitsHouse(w, land, c)) ?? null; }

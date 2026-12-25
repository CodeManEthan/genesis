/* What can be put up on a spot, said once: what it takes, how long one piece takes, and what stands there in the end. A mark is a `homes/site` with `n.what`; one without it, from before, is a house. */
import type { Cell, Good, Goods, Kind, LandId, Survey, Thing, World } from './types.ts';
import { ROOM, SIZE, WIDE } from './types.ts';
import { cellsOf, openAt, thingsOf } from './core.ts';

export type Built = 'shelter' | 'basket' | 'store' | 'barrel' | 'sign' | 'house' | 'cart' | 'fire' | 'road' | 'stone' | 'fence' | 'forge';
export interface Plan0 {
  of: Good; n: number; // what it takes, all of one good: it is put in piece by piece
  per?: number; // so much of it goes into one piece, one if it is left out. 0: nothing but work
  piece: number; // ticks of work for one piece, for one rested pair of hands
  kind: Kind; // what stands there in the end
  walls?: 1; // nobody walks through it: it needs the room of a house
  room?: number; // what goes into it
  basket?: 1;
  line?: 1; // drawn over many cells, in stretches of up to `STRETCH`: a piece for each cell, and `n` counts one cell
  pace?: number; // how fast it is walked on, in hundredths
  plan?: 1; // only drawn on the plan of a town: there is no button for it on the Make page
}
/** In the order somebody would need them, which is the order of the Make page. Add at the end only: a mark is made by its place in it. */
export const BUILDS: Record<Built, Plan0> = {
  shelter: { of: 'withies', n: 8, piece: 20, kind: 'homes/shelter' },
  basket: { of: 'withies', n: 6, piece: 20, kind: 'life/store', room: ROOM.basket, basket: 1 },
  store: { of: 'wood', n: 10, piece: 200, kind: 'life/store', room: ROOM.store },
  barrel: { of: 'wood', n: 4, piece: 200, kind: 'homes/barrel' },
  sign: { of: 'wood', n: 2, piece: 120, kind: 'homes/sign' },
  house: { of: 'wood', n: 12, piece: 800, kind: 'homes/house', walls: 1 },
  cart: { of: 'wood', n: 16, piece: 200, kind: 'hands/cart' },
  fire: { of: 'withies', n: 4, piece: 15, kind: 'hands/fire', plan: 1 },
  road: { of: 'stone', n: 1, per: 0, piece: 60, kind: 'homes/road', line: 1, pace: 125, plan: 1 }, // and 120 for each tree, by the same act as any other
  stone: { of: 'stone', n: 1, piece: 60, kind: 'homes/road', line: 1, pace: 150, plan: 1 }, // laid over a dirt road that stands
  fence: { of: 'withies', n: 1, per: 2, piece: 60, kind: 'homes/fence', line: 1, plan: 1 },
  forge: { of: 'stone', n: 12, piece: 400, kind: 'homes/forge', room: 12 }, // the room is for iron and wood
};
/** How much more iron or wood a forge takes. Neither takes the room that the other needs for one tool. */
export const forgeTakes = (x: Thing, g: Good): number => { const has = x.holds?.[g] ?? 0; const free = (x.room ?? 12) - (x.holds?.iron ?? 0) * SIZE.iron - (x.holds?.wood ?? 0) * SIZE.wood; return g === 'iron' ? Math.max(0, Math.min(5 - has, Math.floor(free / SIZE.iron))) : g === 'wood' ? Math.max(0, Math.min(8 - has, free)) : 0; };
export const STRETCH = 6; // cells of a road or a fence that are one mark
export const QUARTER = 4; // it comes down so many times as fast as it went up
export const builtOf = (x: Thing): Built => { const k = x.n.what; return typeof k === 'string' && Object.hasOwn(BUILDS, k) ? (k as Built) : 'house'; };
/** So much of its good goes into one piece. */
export const KEEP = 4; // wood that is left in the store for the fire when somebody fetches for what is being built
export const perOf = (b: Plan0): number => b.per ?? 1;
/** How many pieces there are to a mark: to put in, or to take down. */
export const piecesOf = (x: Thing): number => { const b = BUILDS[builtOf(x)]; return x.n.down ? Number(x.n.all ?? 0) : b.line ? cellsOf(x).length : b.n; };
/** A mark at something that is to be taken down. */
export const isDown = (x: Thing): boolean => x.kind === 'homes/site' && !!x.n.down;
/** A stretch of road or fence, marked or there. */
export const isLine = (x: Thing): boolean => typeof x.n.cells === 'string' && x.kind.startsWith('homes/');
/** Is something coming here that people will live by: a house, a store, a shelter? A road, a fence and what is taken down are none. */
export const isComing = (x: Thing): boolean => x.kind === 'homes/site' && !x.n.down && !BUILDS[builtOf(x)].line;
/** A rock that has been broken to the last piece: its thing waits there for the day it comes back, and nobody sees it or minds it. */
export const isGone = (x: Thing): boolean => x.kind === 'iron/rock' && !x.n.left;
/** What a thing that stands was built as, or null when it is none of these. */
export function madeOf(x: Thing): Built | null {
  switch (x.kind) {
    case 'homes/house': return 'house'; case 'homes/shelter': return 'shelter'; case 'homes/barrel': return 'barrel'; case 'homes/sign': return 'sign'; case 'homes/forge': return 'forge'; case 'hands/fire': return 'fire';
    case 'life/store': return x.n.basket ? 'basket' : 'store'; case 'homes/road': return x.n.stone ? 'stone' : 'road'; case 'homes/fence': return 'fence'; default: return null;
  }
}
/** What comes back of so many pieces that were built in, whoever takes them down and however: half, rounded down. `before`: pieces of the same road or fence that were counted already, so that a line is rounded once. */
export function backOf(what: Built, pieces: number, before = 0): Goods { const b = BUILDS[what]; const n = Math.floor(((before + pieces) * perOf(b)) / 2) - Math.floor((before * perOf(b)) / 2); return n > 0 ? { [b.of]: n } : {}; }
/* ---- fences that stand, for the animals ---- */
const fenced = new WeakMap<Survey, { stamp: number; cells: ReadonlySet<Cell> }>();
/** The cells of every fence that stands in a land, its gates too. Null where there is none, and there animals go as they always did. */
export function fencesIn(w: World, land: LandId): ReadonlySet<Cell> | null {
  const l = thingsOf(w, land, 'homes/fence'); if (!l.length) return null; const { survey, stamp } = w.lands[land]; let k = fenced.get(survey); if (!k || k.stamp !== stamp) fenced.set(survey, k = { stamp, cells: new Set(l.flatMap(cellsOf)) }); return k.cells;
}
/** A slanting step between a fence and something else that is shut: no animal gets through there. */
export function squeezed(w: World, land: LandId, a: Cell, b: Cell): boolean {
  const all = fencesIn(w, land); if (!all) return false; const c = a - (a % WIDE) + (b % WIDE); const d = a + b - c; return c !== a && d !== a && (all.has(c) || all.has(d)) && !openAt(w, land, c, 'beast') && !openAt(w, land, d, 'beast');
}
/** Something to sleep under: a house, or the little shelter, which is no bed. */
export const isRoof = (x: Thing): boolean => !!x.beds || x.kind === 'homes/shelter';

/* What can be put up on a spot, said once: what it takes, how long one piece takes, and what stands there in the end. A mark is a `homes/site` with `n.what`; one without it, from before, is a house. */
import type { Good, Kind, Thing } from './types.ts';
import { ROOM } from './types.ts';

export type Built = 'shelter' | 'basket' | 'store' | 'barrel' | 'sign' | 'house' | 'cart';
export interface Plan0 {
  of: Good; n: number; // what it takes, all of one good: it is put in piece by piece
  piece: number; // ticks of work for one piece, for one rested pair of hands
  kind: Kind; // what stands there in the end
  walls?: 1; // nobody walks through it: it needs the room of a house
  room?: number; // what goes into it
  basket?: 1;
}
/** In the order somebody would need them, which is the order of the Make page. */
export const BUILDS: Record<Built, Plan0> = {
  shelter: { of: 'withies', n: 8, piece: 60, kind: 'homes/shelter' },
  basket: { of: 'withies', n: 6, piece: 60, kind: 'life/store', room: ROOM.basket, basket: 1 },
  store: { of: 'wood', n: 10, piece: 200, kind: 'life/store', room: ROOM.store },
  barrel: { of: 'wood', n: 4, piece: 200, kind: 'homes/barrel' },
  sign: { of: 'wood', n: 2, piece: 120, kind: 'homes/sign' },
  house: { of: 'wood', n: 12, piece: 300, kind: 'homes/house', walls: 1 },
  cart: { of: 'wood', n: 16, piece: 200, kind: 'hands/cart' },
};
export const builtOf = (x: Thing): Built => { const k = x.n.what; return typeof k === 'string' && Object.hasOwn(BUILDS, k) ? (k as Built) : 'house'; };
/** Something to sleep under: a house, or the little shelter, which is no bed. */
export const isRoof = (x: Thing): boolean => !!x.beds || x.kind === 'homes/shelter';

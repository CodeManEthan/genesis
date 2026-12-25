/* The page behind Make: everything that can be made or marked, always in the order somebody would need it, so that each keeps its place from day to day. */
import { GOODS, type Goods, type Offer } from '../types.ts';
import { kindOf } from './icon-of.ts';

/** What an entry makes: 'shelter' for a mark on the ground, else the kind of what the button does. */
export const makes = (o: Offer): string => { const k = kindOf(o); const d = o.give?.d as { what?: unknown } | null | undefined; return k === 'homes/mark' && typeof d?.what === 'string' ? d.what : k; };
/** What stands here comes first, in this order; anything a part adds later comes after it, as its part ranks it. */
export const NEEDED: readonly string[] = ['hands/fire', 'shelter', 'basket', 'hands/axe', 'hands/spear', 'night/torch', 'night/sticks', 'house', 'store', 'barrel', 'cart', 'hands/pickaxe', 'hands/mallet', 'forge', 'sign', 'hands/plant', 'hands/sack', 'hands/pack', 'jobs/line', 'night/post', 'work/yoke', 'jobs/bow', 'jobs/well', 'jobs/longhouse'];
const place = (o: Offer): number => { const i = NEEDED.indexOf(makes(o)); return i < 0 ? NEEDED.length : i; };
export const inOrder = (l: readonly Offer[]): Offer[] => l.map((o, i) => [o, place(o), i] as const).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([o]) => o);
/** The price, for the pictures: each good with its number. */
export const priceOf = (cost: Goods | undefined): [good: (typeof GOODS)[number], n: number][] => GOODS.filter((g) => cost?.[g]).map((g) => [g, cost![g]!]);
/** A mark costs nothing in the hands: what is built there is brought by whoever is near and free. */
export const BROUGHT = 'The camp brings it';

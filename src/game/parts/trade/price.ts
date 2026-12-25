/* What one of each thing costs, in whole pieces of gold: the only table of it. Nothing is traded that is not in it, and prices do not move. */
import { GOODS, type Good, type Tool } from '../../types.ts';

export const PRICE = { wood: 1, stone: 1, food: 2, fish: 2, peat: 2, roast: 3, hide: 3, oil: 3, iron: 4, spear: 10, rod: 10, axe: 16, pickaxe: 16, mallet: 16 } as const satisfies Partial<Record<Good | Tool, number>>;
/** Something that is traded: a good, or a tool of iron. No good and no tool share a name. */
export type Ware = keyof typeof PRICE;
export const WARES = Object.keys(PRICE) as Ware[];
export const isWare = (x: unknown): x is Ware => typeof x === 'string' && Object.hasOwn(PRICE, x);
export const isGood = (x: Ware): x is Ware & Good => (GOODS as readonly string[]).includes(x);
/** The most a tax, a number to buy, the gold a city goes for by itself, and the people who do the runs can be; and the gold it goes for while nobody has said a number. */
export const MOST = { tax: 10, buy: 200, gold: 400, crew: 3 } as const; export const GOLD = 40;

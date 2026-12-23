/* Which work belongs to which trade, and how hard it is. A kind that is in no row is simple and nobody's. */
import type { Goods, Grade, Job, Kind, Level } from '../../types.ts';

export type Tier = 'simple' | 'middle' | 'top';
export const TABLE: Partial<Record<string, readonly [trade: Job, tier: Tier]>> = {
  'hands/forage': ['forager', 'simple'], 'jobs/draught': ['forager', 'top'],
  'jobs/snare': ['hunter', 'simple'], 'hands/hunt': ['hunter', 'simple'], 'deer/throw': ['hunter', 'simple'], 'jobs/bow': ['hunter', 'top'],
  'jobs/line': ['fisher', 'simple'], 'water/trap': ['fisher', 'middle'], 'jobs/boat': ['fisher', 'top'], 'jobs/net': ['fisher', 'top'],
  'hands/fell': ['builder', 'simple'], 'hands/clear': ['builder', 'simple'], 'river/tie': ['builder', 'middle'], 'river/raft': ['builder', 'middle'], 'homes/build': ['builder', 'middle'], 'hands/build-cart': ['builder', 'middle'],
  'crag/hoist': ['builder', 'middle'], 'tower/roof': ['builder', 'middle'], 'jobs/mend': ['builder', 'simple'], 'river/bridge': ['builder', 'top'], 'jobs/well': ['builder', 'top'], 'jobs/longhouse': ['builder', 'top'],
};
/** How fast, by level: beginner, good, master. Nobody but a master works at a top thing. */
export const FAST: Record<Tier, readonly [number, number, number]> = { simple: [100, 120, 140], middle: [67, 100, 125], top: [100, 100, 100] };
export const TURNS_OUT: Record<Tier, readonly [Grade | null, Grade | null, Grade | null]> = { simple: ['sound', 'sound', 'sound'], middle: ['rough', 'sound', 'sound'], top: [null, null, 'fine'] };

/* ---- how somebody gets good ---- */
export const GOOD = 48; export const MASTER = 288; export const MOST = 384;
export const levelAt = (points: number): Level => (points >= MASTER ? 2 : points >= GOOD ? 1 : 0);
/** Of ten people in a town, how many of each are wanted. */
export const WANTED: Record<Job, number> = { forager: 3, hunter: 2, fisher: 2, builder: 3 };

/* ---- what a master makes here: what it takes, and ticks of work ---- */
export type Fine = 'draught' | 'bow' | 'boat' | 'net' | 'well' | 'longhouse';
export const FINE: Record<Fine, { trade: Job; cost: Goods; need: number }> = {
  draught: { trade: 'forager', cost: { food: 1 }, need: 400 },
  bow: { trade: 'hunter', cost: { wood: 1, hide: 1 }, need: 1600 },
  boat: { trade: 'fisher', cost: { wood: 10, hide: 2 }, need: 6000 }, net: { trade: 'fisher', cost: { withies: 6 }, need: 4800 },
  well: { trade: 'builder', cost: { stone: 6 }, need: 4800 }, longhouse: { trade: 'builder', cost: { wood: 28 }, need: 12_000 },
};
/** What was made rough and can be made sound: a third of the ticks it took to build, and whom to tell. */
export const MENDS: Partial<Record<Kind, { trade: Job; need: number; ask: Kind }>> = { 'homes/house': { trade: 'builder', need: 3200, ask: 'homes/sound' }, 'river/raft': { trade: 'builder', need: 1300, ask: 'river/sound' }, 'hands/cart': { trade: 'builder', need: 1000, ask: 'hands/sound' } };

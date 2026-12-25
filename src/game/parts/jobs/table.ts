/* Which work belongs to which trade, how hard it is, and every number that hangs on a level. A kind that is in no row is simple and nobody's. */
import { type Goods, type Grade, type Job, type Kind, type Level, type Trade } from '../../types.ts';

export type Tier = 'simple' | 'middle' | 'top';
export const TABLE: Partial<Record<string, readonly [trade: Job, tier: Tier]>> = {
  'hands/forage': ['forager', 'simple'], 'hands/plant': ['forager', 'simple'],
  'jobs/snare': ['hunter', 'simple'], 'hands/hunt': ['hunter', 'simple'], 'deer/throw': ['hunter', 'simple'], 'jobs/bow': ['hunter', 'top'],
  'jobs/line': ['fisher', 'simple'], 'water/trap': ['fisher', 'middle'], 'jobs/boat': ['fisher', 'top'], 'jobs/net': ['fisher', 'top'],
  'hands/axe': ['smith', 'simple'], 'hands/spear': ['smith', 'simple'], 'hands/pickaxe': ['smith', 'simple'], 'hands/mallet': ['smith', 'simple'], 'iron/axe': ['smith', 'simple'], 'iron/pickaxe': ['smith', 'simple'], 'iron/mallet': ['smith', 'simple'], 'iron/spear': ['smith', 'simple'], 'iron/rod': ['smith', 'simple'],
  'hands/fell': ['builder', 'simple'], 'hands/clear': ['builder', 'simple'], 'river/tie': ['builder', 'middle'], 'river/raft': ['builder', 'middle'], 'homes/build': ['builder', 'middle'], 'hands/build-cart': ['builder', 'middle'],
  'crag/hoist': ['builder', 'middle'], 'tower/roof': ['builder', 'middle'], 'jobs/mend': ['builder', 'simple'], 'river/bridge': ['builder', 'top'], 'jobs/well': ['builder', 'top'], 'jobs/longhouse': ['builder', 'top'],
};

/* ---- by level, from 1 to 10. What a spear and a bow hit, and what a deer hears, stands in `deer` ---- */
/** How fast. Only whoever may make a top thing works at it, all at one pace. */
export const FAST: Record<Tier, readonly number[]> = { simple: [100, 105, 110, 115, 120, 124, 128, 132, 136, 140], middle: [67, 75, 83, 91, 100, 105, 110, 115, 120, 125], top: Array.from({ length: 10 }, () => 100) };
/** How a middle thing turns out: sound with a builder at it, whatever level anybody else has. */
export const madeBy = (its: boolean): Grade => (its ? 'sound' : 'rough');

/* ---- how somebody gets better ---- */
/** The one number for how fast it goes, in hundredths. */
export const SPEED = 100;
/** Points from which each level holds. They never change. */
export const FROM = [0, 6, 16, 30, 48, 100, 170, 260, 365, 480] as const;
/** The level that comes with a profession, the points it takes, and the most there are. Without the profession nobody gets past `HALF`. */
export const SKILLED = 5; export const HALF = FROM[SKILLED - 1]; export const MASTER = 10; export const MOST = FROM[MASTER - 1];
export const EACH = 600; // ticks of work for a point
/** The most ticks of one day that count. Toolmaking is done in a moment, and would else be learned in a day. */
export const MOST_A_DAY: Partial<Record<Job, number>> = { smith: 7200 };
const LEVELS: readonly Level[] = Array.from({ length: MOST + 1 }, (_, n) => FROM.filter((x) => x <= n).length as Level);
export const levelAt = (points: number): Level => LEVELS[points] ?? (points > 0 ? MASTER : 1);
/** Of ten people in a town, how many of each are wanted. */
export const WANTED: Record<Trade, number> = { forager: 3, hunter: 2, fisher: 2, builder: 3 };

/* ---- what only some can make: the level it takes, with the profession; the goods; ticks of work ---- */
export type Fine = 'bow' | 'boat' | 'net' | 'well' | 'longhouse';
export const FINE: Record<Fine, { trade: Trade; level: 5 | 10; cost: Goods; need: number }> = {
  bow: { trade: 'hunter', level: 5, cost: { wood: 1, hide: 1 }, need: 1600 },
  boat: { trade: 'fisher', level: 5, cost: { wood: 10, hide: 2 }, need: 6000 }, net: { trade: 'fisher', level: 10, cost: { withies: 6 }, need: 4800 },
  well: { trade: 'builder', level: 10, cost: { stone: 6 }, need: 4800 }, longhouse: { trade: 'builder', level: 10, cost: { wood: 28 }, need: 12_000 },
};
/** The level a top kind takes: those above, and what other parts make. */
export const TAKES = (kind: string): 5 | 10 => (kind.startsWith('jobs/') ? FINE[kind.slice(5) as Fine]?.level ?? 10 : 10);
/** What was made rough and can be made sound: a third of the ticks it took to build, and whom to tell. */
export const MENDS: Partial<Record<Kind, { trade: Job; need: number; ask: Kind }>> = { 'homes/house': { trade: 'builder', need: 3200, ask: 'homes/sound' }, 'river/raft': { trade: 'builder', need: 1300, ask: 'river/sound' }, 'hands/cart': { trade: 'builder', need: 1000, ask: 'hands/sound' } };

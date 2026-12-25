import type { Cell, LandId, PersonId, Tick, TownId, World } from '../../types.ts';
import type { Ware } from './price.ts';

/** Empty in a new game, and in an old one: every tax is 0, nobody buys, nobody is picked and no gold has been taken. It stays empty while nobody uses any of it, and a number that is set back to what it began with goes out of it again.
 *  `tax`: of ten that come in, how many go to the city. `buy`: how many of each its stores are to have. `who`: who does the runs. `shut`: pairs of towns that are closed for trade, the lower number first. `gold`: how much a city goes for by itself. `broken`: loads that are gone from a gold rock, by its cell, and when the last one went. */
export interface Slice { tax?: Record<TownId, Partial<Record<Ware, number>>>; buy?: Record<TownId, Partial<Record<Ware, number>>>; who?: Record<TownId, PersonId[]>; shut?: string[]; gold?: Record<TownId, number>; broken?: Record<LandId, Record<Cell, { n: number; t: Tick }>> }
export const sliceOf = (w: Readonly<World>): Slice => (w.slices.trade as Slice | undefined) ?? {};

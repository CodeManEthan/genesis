/* What `work` keeps in the world. */
import type { Good, Say, TownId, World } from '../../types.ts';

/** `did`: the hours of the day in hand by what they went on; `line`: what the last morning said; `by`: whose a number is, 1 the player's, 2 another part's. */
export interface Slice { did: Record<TownId, Record<string, number>>; line: Record<TownId, Say>; by: Record<TownId, Partial<Record<Good, 1 | 2>>> }
const NEW: Slice = { did: {}, line: {}, by: {} };
export const sliceOf = (w: Readonly<World>): Slice => { const s = w.slices.work as Slice | undefined; return !s ? NEW : s.did && s.line && s.by ? s : { ...NEW, ...s }; };

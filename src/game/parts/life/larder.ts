/* What there is to eat in a store and what is eaten from it in a day, counted in one place for the line at the top and for the cards. It never says how long that would last. */
import { feeds, peopleOf } from '../../core.ts';
import { offers } from '../../offers.ts';
import { MEAL, type ThingId, type World } from '../../types.ts';

/** `short`: there is not a day's food, not even with what those who eat here have in their arms. */
export interface Larder { name: string; has: number; day: number; short: boolean }
/** The second store of the beginning. */
export const pileOf = (w: World): ThingId | null => (w.slices.life as { pile?: ThingId | null } | undefined)?.pile ?? null;
export function larderOf(w: World, id: ThingId): Larder | null {
  const x = w.things[id]; const pile = id === pileOf(w); const t = Object.values(w.towns).find((q) => q.store === id) ?? (pile && x?.town ? w.towns[x.town] : undefined); if (!x || !t) return null;
  const met = offers.life.met(w); const eaters = peopleOf(w, t.id).filter((p) => (p.stays ?? t.id) === t.id && (met || offers.life.storeOf(w, p.id) === id)); let arms = 0; for (const p of eaters) arms += feeds(p.load) + p.fed;
  const day = met ? offers.life.eats(w, t.id) : eaters.length; const has = feeds(x.holds ?? {}); return { name: pile ? 'The camp' : t.name, has: Math.floor(has / MEAL), day, short: has + arms < day * MEAL };
}
export const fare = (l: Larder): string => `${l.has} ${l.has === 1 ? 'meal' : 'meals'}, ${l.day} eaten a day`;

/* What there is to eat in a store and what is eaten from it the next morning, counted in one place for the line at the top and for the cards. It never says how long that would last. */
import { feeds, peopleOf } from '../../core.ts';
import { offers } from '../../offers.ts';
import { MEAL, type ThingId, type World } from '../../types.ts';
import { TOIL } from './rules.ts';

/** `day`: the meals of the next morning. `short`: there is not enough for them, not even with what those who eat here have in their arms. */
export interface Larder { name: string; has: number; day: number; short: boolean }
/** The second store of the beginning. */
export const pileOf = (w: World): ThingId | null => (w.slices.life as { pile?: ThingId | null } | undefined)?.pile ?? null;
export function larderOf(w: World, id: ThingId): Larder | null {
  const x = w.things[id]; const pile = id === pileOf(w); const t = Object.values(w.towns).find((q) => q.store === id) ?? (pile && x?.town ? w.towns[x.town] : undefined); if (!x || !t) return null;
  const met = offers.life.met(w); const eaters = peopleOf(w, t.id).filter((p) => (p.stays ?? t.id) === t.id && (met || offers.life.storeOf(w, p.id) === id)); let arms = 0; let held = 0; for (const p of eaters) { arms += feeds(p.load) + p.fed; if (p.land === t.land && offers.life.storeOf(w, p.id) === id) held += feeds(p.load); } // what was taken out of the store and is still in somebody's arms is not gone
  let day = 0; for (const p of eaters) day += 1 + Number(offers.traits.again(w, p.id)) + Number(p.toil >= TOIL) + Number(p.hunger > 0); /* the second meals of the hardy, of whoever pulled a cart all day and of whoever went without, as they are eaten */ const has = feeds(x.holds ?? {}); return { name: pile ? 'The camp' : t.name, has: Math.floor((has + held) / MEAL), day, short: has + arms < day * MEAL };
}
export const fare = (l: Larder): string => `${l.has} ${l.has === 1 ? 'meal' : 'meals'}, ${l.day} needed at dawn`;

/* What there is to eat in a camp or a town and what is eaten from it the next morning, counted in one place for the line at the top and for the cards. It never says how long that would last. */
import { feeds, guestsIn, hourOf, peopleOf, stock } from '../../core.ts';
import { offers } from '../../offers.ts';
import { MEAL, type Goods, type Person, type PersonId, type ThingId, type TownId, type World } from '../../types.ts';
import { TOIL } from './rules.ts';

/** `day`: the meals of the next morning. `short`: there is not enough for them, not even with what those who eat here have in their arms. `low`: that, and it is late: from the afternoon on until they eat. */
export interface Larder { name: string; has: number; day: number; short: boolean; low: boolean }
/** The second store of a beginning from before: in no new world. */
export const pileOf = (w: World): ThingId | null => (w.slices.life as { pile?: ThingId | null } | undefined)?.pile ?? null;
/** The second meals of the hardy, of whoever pulled a cart all day and of whoever went without, as they are eaten. */
const needs = (w: World, p: Person): number => 1 + Number(offers.traits.again(w, p.id)) + Number(p.toil >= TOIL) + Number(p.hunger > 0);
/** Who eats more than one meal the next morning, and why. */
export const twice = (w: World, p: Person): string | null => (needs(w, p) < 2 ? null : [offers.traits.again(w, p.id) && 'being hardy', p.toil >= TOIL && 'after hard work', p.hunger > 0 && 'to catch up'].filter(Boolean).join(' and '));
export const TIMES = ['', 'one', 'two', 'three', 'four']; export const eats = needs;
/** Everybody who eats there. */
export const eatersOf = (w: World, town: TownId): Person[] => { const t = w.towns[town]; return t ? [...peopleOf(w, town).filter((p) => (p.stays ?? town) === town), ...guestsIn(w, t.land).filter((p) => p.stays === town && p.town !== town)] : []; };
function sum(w: World, name: string, eaters: readonly Person[], stores: Goods, land: Person['land']): Larder {
  let arms = 0; let held = 0; let day = 0; for (const p of eaters) { arms += feeds(p.load) + p.fed; if (p.land === land) held += feeds(p.load); day += needs(w, p); } // what is in somebody's arms is there to be eaten: without a basket it is all there is
  const has = feeds(stores); const short = has + arms < day * MEAL; const h = hourOf(w.t); return { name, has: Math.floor((has + held) / MEAL), day, short, low: short && (h >= 14 || h < 6) };
}
/** All of a camp's or a town's baskets and stores, and what is in the hands of its people. */
export function larderOf(w: World, town: TownId): Larder | null {
  const t = w.towns[town]; if (!t) return null; return sum(w, t.name || 'The camp', eatersOf(w, town), stock(w, town), t.land);
}
/** For the line at the top: of the camp of whoever is played. Until the first two have met each has only their own. */
export function larderBy(w: World, who: PersonId): Larder | null {
  const p = w.people[who]; if (!p) return null; if (offers.life.met(w)) return larderOf(w, p.stays ?? p.town); return sum(w, p.name, [p], w.things[offers.life.storeOf(w, who)]?.holds ?? {}, p.land);
}
export const fare = (l: Larder): string => `${l.has} ${l.has === 1 ? 'meal' : 'meals'}`;
/** For the card, after "At dawn": what goes then, and who eats more than one meal and why. */
export function dawn(w: World, town: TownId): string {
  const l = eatersOf(w, town); const day = l.reduce((n, p) => n + needs(w, p), 0); const more = l.filter((p) => needs(w, p) > 1); const few = more.length > 3 ? more.length - 3 : 0;
  return l.length ? `${[`${l.length} ${l.length === 1 ? 'person eats' : 'people eat'} ${day} ${day === 1 ? 'meal' : 'meals'}`, ...more.slice(0, 3).map((p) => `${p.name} eats ${TIMES[needs(w, p)]}, ${twice(w, p)}`), ...(few ? [`${few} ${few === 1 ? 'other eats' : 'others eat'} more than one too`] : [])].join('. ')}.` : '';
}

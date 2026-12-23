/* Which buttons are shown, and in which order. Said once here, for all parts, and nowhere by a part. */
import type { Offer, Person, World } from './types.ts';

/** `near`: what can be done with what they stand next to or hold, the first one first. `make`: what can be made anywhere, for the page behind "Make". */
export interface Shown { near: Offer[]; make: Offer[] }
/** `last`: the kind of the last button that was pressed and done, or null. */
export function shown(_w: World, _p: Person, offers: readonly Offer[], _last: string | null): Shown {
  return { near: offers.filter((o) => !o.make), make: offers.filter((o) => o.make) };
}

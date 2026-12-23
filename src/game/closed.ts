/* What may happen to people while the game is closed. It is said here and nowhere else: it hangs on the area somebody is in, never on the person, and every part asks. */
import type { Cell, LandId, Person, World } from './types.ts';
import { placeOf, sideOf } from './core.ts';
import { offers } from './offers.ts';

/** Is this a place where somebody left without a fire, a roof or food can be hurt and die, open or closed? The far bank is, while wolves roam there. */
export const threatens = (w: World, land: LandId, c: Cell): boolean => sideOf(w, land, c) === 'f' && offers.wolves.roam(w, land);
/** Can harm come to them now? While the game is open always, as each part says; closed, only where an area threatens. */
export const canHurt = (w: World, p: Person): boolean => w.away === null || threatens(w, p.land, placeOf(w, p));

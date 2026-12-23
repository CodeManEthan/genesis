/* What may happen while the game is closed. It is said here and nowhere else: harm hangs on the area somebody is in, never on the person, and every part asks.
 * Near home nothing threatens: people go on eating, drinking, sleeping, gathering and building there, and nobody is hurt or dies. In an area that threatens everything is as it is when the game is open. */
import type { Cell, LandId, Person, World } from './types.ts';
import { placeOf, sideOf } from './core.ts';
import { offers } from './offers.ts';

/** Is this a place where somebody left without a fire, a roof or food can be hurt and die, open or closed? The far bank is, while wolves roam there. */
export const threatens = (w: World, land: LandId, c: Cell): boolean => sideOf(w, land, c) === 'f' && offers.wolves.roam(w, land);
/** Can harm come to anything on this cell now? While the game is open always, as each part says; closed, only where an area threatens. */
export const harms = (w: World, land: LandId, c: Cell): boolean => w.away === null || threatens(w, land, c);
/** The same for somebody. */
export const canHurt = (w: World, p: Person): boolean => harms(w, p.land, placeOf(w, p));
/** How hungry somebody can get: up to 4, which kills, and to 2, which only slows, where no harm can come to them. */
export const hungerTo = (w: World, p: Person): 2 | 4 => (canHurt(w, p) ? 4 : 2);
/** Does somebody see it? No step of the story ends and nobody new comes along while the game is closed. */
export const seen = (w: World): boolean => w.away === null;

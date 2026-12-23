/* What may happen while the game is closed. It is said here and nowhere else: harm hangs on the area somebody is in, never on the person, and every part asks.
 * Near home nothing threatens: people go on eating, drinking, sleeping, gathering and building there, and nobody is hurt or dies. In an area that threatens everything is as it is when the game is open.
 * All else goes on by the hour, whether anybody looks or not: work, squads with the order they have, what people learn and forget, what makes them who they are. Only what is asked of somebody, and what is said of it, waits until it is seen. */
import type { Cell, LandId, Person, World } from './types.ts';
import { apart2, placeOf, sideOf } from './core.ts';
import { offers } from './offers.ts';

const QUIET = 144; // 12 cells, squared: at 14 the den lies on it in one valley of sixteen that begin there
/** The ground round the place where the second of the first two begins, when that is on the far bank: no wolf growls at anybody there or bites them, ever. It hangs on the place, not on who is there or since when. */
export const quiet = (w: World, land: LandId, c: Cell): boolean => { const { camp } = w.lands[land].survey.places; return camp !== undefined && apart2(c, camp) <= QUIET && sideOf(w, land, camp) === 'f' && sideOf(w, land, c) === 'f'; };
/** Is this a place where somebody left without a fire, a roof or food can be hurt and die, open or closed? The far bank is, while wolves roam there, but for that quiet ground. */
export const threatens = (w: World, land: LandId, c: Cell): boolean => sideOf(w, land, c) === 'f' && offers.wolves.roam(w, land) && !quiet(w, land, c);
/** Can harm come to anything on this cell now? While the game is open always, as each part says; closed, only where an area threatens. */
export const harms = (w: World, land: LandId, c: Cell): boolean => w.away === null || threatens(w, land, c);
/** The same for somebody. */
export const canHurt = (w: World, p: Person): boolean => harms(w, p.land, placeOf(w, p));
/** How hungry somebody can get: up to 4, which kills, and to 2, which only slows, where no harm can come to them. */
export const hungerTo = (w: World, p: Person): 2 | 4 => (canHurt(w, p) ? 4 : 2);
/** Does somebody see it? No step of the story ends and nobody new comes along while the game is closed. */
export const seen = (w: World): boolean => w.away === null;

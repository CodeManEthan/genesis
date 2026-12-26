/* A camp and a town are one thing in the rules: a town whose name is empty is a camp. Which of them a card is about, and what it is called. */
import { filled, storesOf } from '../core.ts';
import { offers } from '../offers.ts';
import type { Goods, PersonId, SquadId, Thing, ThingId, Town, TownId, World } from '../types.ts';

export const CAMP = 'The camp';
export const townName = (t: Town | null | undefined): string => t?.name || CAMP;
/** The town that was picked, or the one that a picked basket or store belongs to: any of them, not only the first. */
export function townAt(w: Readonly<World>, picked: PersonId | ThingId | TownId | SquadId | null): Town | undefined {
  const t = w.towns[picked as TownId]; if (t) return t; const x = w.things[picked as ThingId]; return x && isStore(x) && x.town && !x.trip ? w.towns[x.town] : undefined;
}
/** The gold of a city, to be shown with its name; null as long as no road joins it to another. What lies in its stores counts as well: it is the city's too, and goes over to the pile at the end of the hour, so the number is right from the moment they are joined. */
export const goldIn = (w: World, t: TownId): number | null => (offers.trade.joined(w, t).length ? offers.trade.goldOf(w, t) + storesOf(w, t).reduce((n, x) => n + (x.holds?.gold ?? 0), 0) : null);
/** What is said of what lies in something of a town: nothing of gold until a road has joined the town to another. */
export const saidOf = (w: World, t: TownId | null, g: Goods | undefined): Goods => { const { gold, ...rest } = g ?? {}; return gold && t && goldIn(w, t) !== null ? { ...rest, gold } : rest; };
export const isStore = (x: Thing): boolean => x.kind === 'life/store';
/** Is there anything to call a camp yet? Two people who have not met and have made nothing are none. */
export const isThere = (w: World, t: Town): boolean => !!t.name || offers.life.met(w) || storesOf(w, t.id).length > 0;
/** The sign that was put up and still has no name on it, if there is one: its town is still a camp. */
export const unnamed = (w: World): Thing | null => { for (const id in w.towns) { const t = w.towns[id as TownId]; if (t.name) continue; for (const k in w.things) { const x = w.things[k as ThingId]; if (x.kind === 'homes/sign' && x.town === t.id) return x; } } return null; };
/** Nothing as large as a piece of wood or a load of berries goes in any more: from here on it is seen on the map as well. */
export const crammed = (x: Thing): boolean => x.room !== undefined && x.room - filled(x) < 1;

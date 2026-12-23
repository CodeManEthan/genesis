/* Which buttons are shown, and in which order. Said once here, for all parts, and nowhere by a part. */
import type { Cell, Good, Offer, Person, Sort, ThingId, World } from './types.ts';
import { apart2, isDark, litAt, placeOf, whereIs } from './core.ts';
import { full as arms } from './having.ts';
import { offers as ask } from './offers.ts';

/** `near`: what can be done with what they stand next to or hold, the first one first. `make`: what can be made anywhere, for the page behind "Make". */
export interface Shown { near: Offer[]; make: Offer[] }
/** So many are seen at once. More only when each of them is worth a button. */
export const AT_ONCE = 6;
/** From this rank on it is never a button of its own: only behind More. */
export const LAST = 40;
const GRAY = 2; // so many at most that cannot be pressed now

const lifts = (o: Offer): boolean => o.is === 'lift'; const lays = (o: Offer): boolean => o.is === 'lay'; const sleeps = (o: Offer): boolean => o.is === 'sleep';
const onThing = (o: Offer): boolean => typeof o.act.on === 'string';
/** It goes from their arms into something: a store, a house, a cart, a barrel, a fire. */
const takes = (p: Person, o: Offer): boolean => !!o.uses || (!!o.cost && Object.entries(o.cost).every(([g, n]) => (p.load[g as Good] ?? 0) >= n));
const lights = (o: Offer): boolean => o.is === 'light' && !o.make;
const far = (w: World, c: Cell, on: ThingId | Cell): number => { if (typeof on === 'number') return apart2(on, c); const x = w.things[on]; return x ? apart2(whereIs(w, x), c) : 0; };

/** `last`: what the last button that was pressed and done came to, 'work' when its part says nothing of it, or null: also once they have gone some steps since. */
export function shown(w: World, p: Person, offers: readonly Offer[], last: Sort | 'work' | null): Shown {
  const c = placeOf(w, p); const full = arms(w, p); const dark = isDark(w.t); const blind = dark && p.hand !== 'torch' && !litAt(w, p.land, c); const growl = blind && ask.wolves.after(w, p.id); const lifted = last === 'lift'; const put = last === 'put' || last === 'lay';
  /* two with the same words, or the same thing from two places: one that can be pressed, what lies loose before what is put away, and then the nearest */
  const over = (a: Offer, b: Offer): number => Number(!!a.whyNot) - Number(!!b.whyNot) || (a.rank ?? 5) - (b.rank ?? 5) || far(w, c, a.act.on) - far(w, c, b.act.on);
  const one = new Map<string, Offer>(); for (const o of offers) { const k = `${o.make ? 1 : 0}${lifts(o) ? `lift${String(o.say.with?.what)}` : `${o.say.key}${JSON.stringify(o.say.with ?? 0)}`}`; const had = one.get(k); if (!had || over(o, had) < 0) one.set(k, o); }
  const bush = offers.some((o) => o.is === 'pick' && onThing(o) && !o.whyNot); // it gives more than the ground it stands on
  const lit = offers.filter((o) => lights(o) && !o.whyNot).map((o) => o.act.on); // the same fire can be fed from what lies near: nothing in the hands is missing then
  const all = [...one.values()].filter((o) => (!bush || o.is !== 'pick' || onThing(o)) && !(o.whyNot && lights(o) && lit.includes(o.act.on))); const down = all.find((o) => lays(o)); const busy = all.find((o) => o.whyNot?.key === 'hands/full' && !o.make);
  const deep = all.some((o) => sleeps(o) && !o.whyNot && (o.rank ?? 5) <= 1); const laden = all.some((o) => onThing(o) && !o.make && !o.whyNot && takes(p, o)); // only deep in the night does a bed come before what they have in the arms
  /** Danger, somebody in need, bed, light; then what follows from what they hold; then everything else as its part ranks it. */
  const level = (o: Offer): number => {
    const rank = o.rank ?? 5; if (o.whyNot) return o === busy ? 6 : o.whyNot.key === 'hands/in-arms' ? 90 : rank <= 2 ? 13 : 91; /* a house that lacks wood says so before the next tree is cut */
    if (lights(o)) { if (growl) return 0; if (blind) return 3; }
    if (last && !lifted && !put && !full && lifts(o) && (o.rank ?? 5) <= 3 && far(w, c, o.act.on) <= 1) return 3; // what the last piece of work left at their feet
    if (laden && !deep && (dark || p.worn) && onThing(o) && takes(p, o)) return 3 / 2 + rank / 100; if (sleeps(o)) { if (rank <= 1 || blind || p.worn) return 2; if (dark && rank <= 3) return 9 + 1 / 2; /* late at night a bed further off comes before work */ } else if (rank <= 1 && !takes(p, o)) return 1;
    if (o === down) return lifted ? 4 + 1 / 2 : busy ? 5 : full ? 14 : 80; /* beside a tree it is what frees the hands for the axe, and whatever does not fit is right beside it */ if (lays(o)) return 81;
    if (takes(p, o) && rank < 9 && (full || lifted || rank <= 1)) return 4 + rank / 100; // where it is needed, then where things are kept, then the ground
    if (lifts(o)) return put ? 70 + rank : 10 + Math.min(rank, o.say.with?.what === 'water' ? 9 : 5) + 1 / 2; return 10 + rank; // what was just laid down is not the next thing to pick up
  };
  const sorted = (l: Offer[]): [o: Offer, n: number][] => l.map((o): [Offer, number] => [o, level(o)]).sort((a, b) => a[1] - b[1]); // equal ones stay as they were given
  let gray = 0; const near = sorted(all.filter((o) => !o.make)).filter(([o]) => !o.whyNot || (o.whyNot.key !== 'hands/full' ? ++gray <= GRAY : o === busy));
  const make = sorted(all.filter((o) => o.make)).map(([o]) => o); const light = (o: Offer): boolean => blind && !o.whyNot && o.is === 'light';
  /* past the sixth only what matters stays, what can be picked up nowhere else, and letting go of what they have; a step to the side shows the rest */
  const l = near.filter(([o, n], i) => i < AT_ONCE || (o.rank ?? 5) >= LAST || (lifts(o) && o.say.with?.what !== 'water') || (n < 13 && !o.whyNot) || o === down || (p.pulls !== null && o.act.on === p.pulls)).map(([o]) => o);
  if (l[0]?.hurts) { const safe = l.find((o) => !o.hurts && !o.whyNot && !lays(o)) ?? l.find((o) => !o.hurts && !o.whyNot); if (safe) l.unshift(...l.splice(l.indexOf(safe), 1)); } // what may cost health is never the first thing under the thumb
  return { near: l, make: [...make.filter(light), ...make.filter((o) => !light(o))] };
}

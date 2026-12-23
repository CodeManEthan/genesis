/* Which buttons are shown, and in which order. Said once here, for all parts, and nowhere by a part. */
import type { Cell, Good, Offer, Person, ThingId, World } from './types.ts';
import { apart2, isDark, litAt, placeOf, whereIs } from './core.ts';
import { full as arms } from './having.ts';
import { offers as ask } from './offers.ts';

/** `near`: what can be done with what they stand next to or hold, the first one first. `make`: what can be made anywhere, for the page behind "Make". */
export interface Shown { near: Offer[]; make: Offer[] }
/** So many are seen at once. More only when each of them is worth a button. */
export const AT_ONCE = 6;
const GRAY = 2; // so many at most that cannot be pressed now

const at = (o: Offer): unknown => (o.give?.d as { at?: unknown } | null | undefined)?.at;
const lifts = (o: Offer): boolean => o.give?.k === 'hands/lift';
const lays = (o: Offer): boolean => o.give?.k === 'hands/put' && at(o) === null;
const sleeps = (o: Offer): boolean => (o.act.kind === 'homes/lie' || o.act.kind === 'hands/rest') && at(o) !== null; // in a bed or by a fire, and not on the bare ground
/** It goes from their arms into something: a store, a house, a cart, a barrel, a fire. */
const takes = (p: Person, o: Offer): boolean => !!o.uses || (!!o.cost && Object.entries(o.cost).every(([g, n]) => (p.load[g as Good] ?? 0) >= n));
const lights = (w: World, o: Offer): boolean => !!o.cost && typeof o.act.on === 'string' && !!w.things[o.act.on]?.light;
const far = (w: World, c: Cell, on: ThingId | Cell): number => { if (typeof on === 'number') return apart2(on, c); const x = w.things[on]; return x ? apart2(whereIs(w, x), c) : 0; };

/** `last`: the kind of the last button that was pressed and done, or null: also once they have gone some steps since. */
export function shown(w: World, p: Person, offers: readonly Offer[], last: string | null): Shown {
  const c = placeOf(w, p); const full = arms(w, p); const dark = isDark(w.t); const blind = dark && p.hand !== 'torch' && !litAt(w, p.land, c); const growl = blind && ask.wolves.after(w, p.id); const lifted = last === 'hands/lift'; const put = last === 'hands/put';
  /* two with the same words, or the same thing from two places: one that can be pressed, what lies loose before what is put away, and then the nearest */
  const over = (a: Offer, b: Offer): number => Number(!!a.whyNot) - Number(!!b.whyNot) || (a.rank ?? 5) - (b.rank ?? 5) || far(w, c, a.act.on) - far(w, c, b.act.on);
  const one = new Map<string, Offer>(); for (const o of offers) { const k = `${o.make ? 1 : 0}${lifts(o) ? 'lift' : o.say.key}${JSON.stringify(o.say.with ?? 0)}`; const had = one.get(k); if (!had || over(o, had) < 0) one.set(k, o); }
  const berries = offers.some((o) => o.act.trade === 'forager' && o.act.kind !== 'hands/forage' && !o.whyNot); // a bush gives more than the wood it stands in
  const all = [...one.values()].filter((o) => !berries || o.act.kind !== 'hands/forage'); const down = all.find((o) => lays(o)); const busy = all.find((o) => o.whyNot?.key === 'hands/full' && !o.make);
  /** Danger, somebody in need, bed, light; then what follows from what they hold; then everything else as its part ranks it. */
  const level = (o: Offer): number => {
    const rank = o.rank ?? 5; if (o.whyNot) return o === busy ? 6 : o.whyNot.key === 'hands/in-arms' ? 90 : 91;
    if (lights(w, o)) { if (growl) return 0; if (blind) return 3; }
    if (last && !lifted && !put && !full && lifts(o) && (o.rank ?? 5) <= 3 && far(w, c, o.act.on) <= 1) return 3; // what the last piece of work left at their feet
    if (sleeps(o)) { if (rank <= 1 || blind || p.worn) return 2; } else if (rank <= 1 && !takes(p, o)) return 1;
    if (o === down) return lifted ? 4 : full ? (busy ? 5 : 14) : 80; /* beside a tree it is what frees the hands for the axe */ if (lays(o)) return 81;
    if (takes(p, o) && (full || lifted || rank <= 1)) return 4 + rank / 100 + 1 / 1000;
    if (lifts(o)) return put ? 70 + rank : 10 + Math.min(rank, o.say.with?.what === 'water' ? 9 : 5) + 1 / 2; return 10 + rank; // what was just laid down is not the next thing to pick up
  };
  const sorted = (l: Offer[]): [o: Offer, n: number][] => l.map((o): [Offer, number] => [o, level(o)]).sort((a, b) => a[1] - b[1]); // equal ones stay as they were given
  let gray = 0; const near = sorted(all.filter((o) => !o.make)).filter(([o]) => !o.whyNot || (o.whyNot.key !== 'hands/full' ? ++gray <= GRAY : o === busy));
  const make = sorted(all.filter((o) => o.make)).map(([o]) => o); const light = (o: Offer): boolean => blind && !o.whyNot && o.act.kind.startsWith('night/');
  /* past the sixth only what matters stays, what can be picked up nowhere else, and letting go of what they have; a step to the side shows the rest */
  return { near: near.filter(([o, n], i) => i < AT_ONCE || (lifts(o) && o.say.with?.what !== 'water') || (n < 13 && !o.whyNot) || o === down || (p.pulls !== null && o.act.on === p.pulls)).map(([o]) => o), make: [...make.filter(light), ...make.filter((o) => !light(o))] };
}

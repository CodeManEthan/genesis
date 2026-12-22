/* The buttons for what can be done, kept from changing under a finger: a new choice or a new order waits a moment, and a pressed button keeps its words. What a press means is what is written on the button as the finger comes down; the page takes it from there and not from here. */
import type { Offer } from '../types.ts';

const WAIT = 350, LONGEST = 900; // milliseconds: an order has to last this long before it is shown; how long it may be put off
export interface Buttons { own: Offer[]; rest: Offer[] }
/** What gets a button of its own: the first two that can be done, or the first of all when none can. The rest are behind "more", and so is putting something on the ground while there is anything else.
 * Of two that read the same, the nearer one. */
export function split(all: readonly Offer[], read: (o: Offer) => string): Buttons {
  const seen = new Set<string>(); const l = all.filter((o) => { const k = read(o); return !seen.has(k) && !!seen.add(k); }); const can = l.filter((o) => !o.whyNot); const good = can.filter((o) => o.say.key !== 'hands/lay').slice(0, 2);
  const own = good.length ? good : can.length ? can.slice(0, 1) : l.slice(0, 1); return { own, rest: l.filter((o) => !own.includes(o)) };
}
export function makeSteady(read: (o: Offer) => string) {
  let now: Buttons = { own: [], rest: [] }; let want = ''; let since = 0; let began = 0; let live: readonly Offer[] = [];
  const names = (l: readonly Offer[]): string => l.map((o) => `${read(o)}${o.whyNot ? '-' : ''}`).join('|'); const fresh = (o: Offer): Offer => live.find((q) => read(q) === read(o)) ?? o;
  return {
    /** What to show at `t`. `at once`: the buttons were not to be seen just before, so nobody can be on one. */
    show(all: readonly Offer[], t: number, pressed: boolean, atOnce: boolean): Buttons {
      live = all; const next = split(all, read); const k = names(next.own); if (k === names(now.own)) { want = ''; now = next; return now; }
      if (atOnce) { want = ''; now = next; return now; }
      if (!want) began = t; if (want !== k) { want = k; since = t; }
      if (!pressed && (t - since >= WAIT || t - began >= LONGEST)) { want = ''; now = next; return now; }
      const own = now.own.map(fresh); return { own, rest: next.own.concat(next.rest).filter((o) => !own.includes(o)) };
    },
  };
}

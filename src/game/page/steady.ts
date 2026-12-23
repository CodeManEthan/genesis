/* The buttons for what can be done, kept from changing under a finger: a new choice or a new order waits a moment, and a pressed button keeps its words. What a press means is what is written on the button as the finger comes down; the page takes it from there and not from here. */
import type { Offer } from '../types.ts';

const WAIT = 350, LONGEST = 900; // milliseconds: an order has to last this long before it is shown; how long it may be put off
export interface Buttons { own: Offer[]; rest: Offer[] }
/** The first `most` get a button of their own, in the order `order.ts` gives; when there are more, the last of these places is for "more", which has the rest. Of two that read the same, the first. */
export function split(all: readonly Offer[], read: (o: Offer) => string, most: number): Buttons {
  const seen = new Set<string>(); const l = all.filter((o) => { const k = read(o); return !seen.has(k) && !!seen.add(k); }); const n = l.length > most ? most - 1 : most; return { own: l.slice(0, n), rest: l.slice(n) };
}
export function makeSteady(read: (o: Offer) => string, most: number) {
  let now: Buttons = { own: [], rest: [] }; let want = ''; let since = 0; let began = 0; let live: readonly Offer[] = [];
  const names = (l: readonly Offer[]): string => l.map((o) => `${read(o)}${o.whyNot ? '-' : ''}`).join('|'); const fresh = (o: Offer): Offer => live.find((q) => read(q) === read(o)) ?? o;
  return {
    /** What to show at `t`. `at once`: the buttons were not to be seen just before, so nobody can be on one. */
    show(all: readonly Offer[], t: number, pressed: boolean, atOnce: boolean): Buttons {
      live = all; const next = split(all, read, most); const k = names(next.own); if (k === names(now.own)) { want = ''; now = next; return now; }
      if (atOnce) { want = ''; now = next; return now; }
      if (!want) began = t; if (want !== k) { want = k; since = t; }
      if (!pressed && (t - since >= WAIT || t - began >= LONGEST)) { want = ''; now = next; return now; }
      const own = now.own.map(fresh); return { own, rest: next.rest };
    },
  };
}

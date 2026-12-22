/* A few quiet lines for whoever is new and has only a thumb: each is said once, when it is of use, and never again on this phone. */
import type { Ui } from './engine.ts';
import { hourOf } from '../core.ts';

export type TipKey = 'walk' | 'be' | 'wide' | 'dark';
interface Tip { key: TipKey; text: string; when(u: Ui, s: number): boolean; done(u: Ui): boolean } // s: seconds since the game was opened
const TIPS: readonly Tip[] = [
  { key: 'walk', text: 'Hold the ring and lean the thumb to walk, or tap the ground.', when: (u, s) => s > 3.5 && !!u.me && u.me.down === null, done: (u) => u.been.walked },
  { key: 'be', text: 'Tap somebody to see how they are, and to go on as them.', when: (u, s) => s > 12 && !!u.v?.shown.some((p) => p !== u.me && p.down === null), done: (u) => u.been.picked },
  { key: 'wide', text: 'The button with the four corners shows the whole valley.', when: (_, s) => s > 40, done: (u) => u.been.wide },
  { key: 'dark', text: 'It is getting dark. A fire, a torch or a lamp post gives light, and a house has beds.', when: (u) => u.dark > 0.15 && !!u.v && hourOf(u.v.w.t) >= 12, done: () => false },
];
const STAYS = 11, APART = 7; // seconds
export function makeTips(seen: Set<string>, keep: () => void) {
  let now: Tip | null = null; let since = 0; let free = 0;
  return {
    /** The line to show at `t` seconds, if any. `quiet`: something else is being read. */
    next(u: Ui, t: number, quiet: boolean): string | null {
      if (now) { if (t - since > STAYS || now.done(u) || (now.key !== 'dark' && quiet)) { now = null; free = t + APART; } return now?.text ?? null; }
      if (quiet || t < free) return null; for (const x of TIPS) { if (seen.has(x.key)) continue; if (x.done(u)) { seen.add(x.key); keep(); continue; } if (x.when(u, t)) { now = x; since = t; seen.add(x.key); keep(); return x.text; } } return null;
    },
    drop(t: number): void { if (now) { now = null; free = t + APART; } },
  };
}
/** The same and a little more, in the menu, for as long as anybody wants to read it. */
export const HOW: readonly [string, string][] = [
  ['Walk', 'Hold the ring and lean the thumb, or tap a spot on the ground.'],
  ['Do something', 'The buttons say what can be done from here. A small mark on the ground shows what the first one means. The rest is behind More.'],
  ['Be somebody else', 'Tap them, then the button with Be and their name. Whoever is left goes on working alone.'],
  ['See everything', 'The button with the four corners shows the whole valley. A tap there goes down to that spot.'],
  ['Carry and make', 'Two loads fit in the arms. Wood has to be in the arms before anything is lit or cut from it.'],
  ['Food', 'Everybody eats once a day by themselves, from the store beside them or out of their arms.'],
  ['Night', 'A fire, a torch or a lamp post gives light, and a house has beds. A torch can be tied from sticks, with no wood in the arms. Once everybody lies down the night goes by quickly.'],
];

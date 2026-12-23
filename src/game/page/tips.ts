/* A few quiet lines for whoever is new: each is said once, when it is of use, and never again on this phone. */
import type { Ui, Walk } from './engine.ts';
import { hourOf } from '../core.ts';

export type TipKey = 'walk' | 'tap' | 'be' | 'wide' | 'dark';
interface Tip { key: TipKey; text: string; keys: string; when(u: Ui, s: number): boolean; done(u: Ui): boolean } // s: seconds since the game was opened
const TIPS: readonly Tip[] = [
  { key: 'walk', text: 'Hold the ring and push it to walk, or tap the ground.', keys: 'Arrows or WASD walk, or click the ground. E and Q do what the buttons say.', when: (u, s) => s > 3.5 && !!u.me && u.me.down === null, done: (u) => u.been.walked },
  { key: 'tap', text: 'Tap a spot on the ground, and they walk there by themselves.', keys: 'Click a spot on the ground, and they walk there by themselves.', when: (u) => u.been.far && !!u.me && u.me.down === null && u.reach !== 'wide' && u.held, done: (u) => u.been.tapped },
  { key: 'be', text: 'Tap somebody to see how they are, or to play as them.', keys: 'Tab picks the next person, and B plays as them.', when: (u, s) => s > 12 && !!u.v?.shown.some((p) => p !== u.me && p.down === null), done: (u) => u.been.picked },
  { key: 'wide', text: 'The button with the four corners shows the whole valley.', keys: 'V shows the whole valley.', when: (_, s) => s > 40, done: (u) => u.been.wide },
  { key: 'dark', text: 'It is getting dark. A fire, a torch or a lamp post gives light, and a house has beds.', keys: 'It is getting dark. A fire, a torch or a lamp post gives light, and a house has beds.', when: (u) => u.dark > 0.15 && !!u.v && hourOf(u.v.w.t) >= 12, done: (u) => !!u.v && hourOf(u.v.w.t) < 12 },
];
/** The first line, for the other two ways to walk. */
const WALK: Partial<Record<Walk, string>> = { thumb: 'Put a thumb on the ground and push it to walk, or tap a spot.', finger: 'Hold a finger on the ground, and they walk to it.' };
const STAYS = 11, APART = 7; // seconds
export function makeTips(seen: Set<string>, keep: () => void) {
  let now: Tip | null = null; let since = 0; let free = 0;
  return {
    /** The line to show at `t` seconds, if any. `quiet`: something else is being read. */
    next(u: Ui, t: number, quiet: boolean, touch: boolean, walk: Walk): string | null {
      const said = (x: Tip): string => (touch ? (x.key === 'walk' && WALK[walk]) || x.text : x.keys);
      if (now) { if (t - since > STAYS || now.done(u) || (now.key !== 'dark' && quiet)) { now = null; free = t + APART; } return now ? said(now) : null; }
      if (quiet || t < free) return null; for (const x of TIPS) { if (seen.has(x.key)) continue; if (x.done(u)) { seen.add(x.key); keep(); continue; } if (x.when(u, t)) { now = x; since = t; seen.add(x.key); keep(); return said(x); } } return null;
    },
    now: (): TipKey | null => now?.key ?? null,
    drop(t: number): void { if (now) { now = null; free = t + APART; } },
  };
}
/** The same and a little more, in the menu, for as long as anybody wants to read it. */
export const HOW: readonly [head: string, text: string, thumb?: 1][] = [ // thumb: only where there are no keys, whose own line says it
  ['Walk', 'Hold the ring and push it, or tap a spot on the ground. The menu has two more ways: a ring that comes up under the thumb, and a finger that they walk to.', 1],
  ['Move the picture', 'With the ring in its corner one finger moves it. In the other two ways one finger walks, so two fingers move it. Two fingers together or apart go farther or nearer.', 1],
  ['Do something', 'The buttons say what can be done from here. A small mark on the ground shows what the first one is about. More shows the rest.'],
  ['Be somebody else', 'Tap them, then the button with Be and their name. The one before goes on working alone.', 1],
  ['See everything', 'The button with the four corners shows the whole valley. A tap there goes down to that spot.', 1],
  ['Carry and make', 'Two loads fit in the arms. To light or make something out of wood, somebody has to carry wood.'],
  ['Food', 'Everybody eats once a day by themselves, from the store near them or from what they carry.'],
  ['Water', 'Everybody drinks once a day, at dusk, from a barrel in their town. Whoever gets none wakes up tired. Get water at the river or a pond, and put it in the barrel.'],
  ['Over the river', 'In the pale water one load is safe. A tree dropped over the river, a raft or a bridge carries more. The ring on the ground shows where to build one.'],
  ['Night', 'A fire, a torch or a lamp post gives light, and a house has beds. A stick torch needs no wood. Once everybody sleeps the night goes by quickly.'],
];

/* The numbers of the page, in one place. None of them is a rule: no two machines need the same ones. */
export const FULL_PEOPLE = 200; // drawn in full, the nearest the middle first; the rest are simple figures
export const SHARP_MOST = 2; // canvas pixels to a CSS pixel, at most
export const OWN_LOOKS = 25; // the nearest the middle look like themselves; the others in full share looks
export const SHARED_LOOKS = 24;
export const TAP_PERSON = 24; // a tap this near somebody, in CSS pixels, is a tap on them
export const BUTTONS = 5; // squares for what can be done, beside the one for Make
export const PASS_MS = 330; // the marker from one person to the next
export const SPEAKS = 9; // squared cells: beside somebody, near enough to speak to them
export const COME_DOWN = 3; // seconds from the whole valley down to whoever begins
export const NEWS_FOR = 6; // seconds a line of news stays
export const FAST = 840; // ticks a second while everybody near sleeps
export const FRAMES = { walk: 60, rest: 30, idle: 15 } as const; // most frames a second: something moves with the thumb, plain watching, nothing asked for a while
export const IDLE_AFTER = 60; // seconds without a touch before `idle`

export const HALF_FROM = 300_000; // art pixels on the screen from which `half` counts. Nearer, the steps between its cells could be seen, and there is little to save

/** What may be switched while the page runs. `/speed` measures with them, and a slower phone may want one.
 * `small`: the picture is made at the size of the art and stretched once, at the end. To the eye it is the same.
 * The others are the steps for a deep night with a crowd in it, in the order they were taken; all 500 on the screen hold 30 frames a second only with all three (`scripts/game/speed.mjs`).
 * `join`, torches within four cells of each other are one light, which slides and fades and never jumps; `half`, the night is made at half size and stretched, where there is much to see;
 * `keep`, the picture of the frame before is kept, and only what changed in it is painted again. To the pixel it is the same as without.
 * Not taken: drawing on the graphics chip, which would be another `Stage`. */
export interface Steps { small: boolean; join: boolean; half: boolean; keep: boolean }
export const STEPS: Steps = { small: true, join: true, half: true, keep: true };

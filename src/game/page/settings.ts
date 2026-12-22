/* The numbers of the page, in one place. None of them is a rule: no two machines need the same ones. */
export const FULL_PEOPLE = 200; // drawn in full, the nearest the middle first; the rest are simple figures
export const SHARP_MOST = 2; // canvas pixels to a CSS pixel, at most
export const OWN_LOOKS = 25; // the nearest the middle look like themselves; the others in full share looks
export const SHARED_LOOKS = 24;
export const TAP_PERSON = 24; // a tap this near somebody, in CSS pixels, is a tap on them
export const PASS_MS = 330; // the marker from one person to the next
export const COME_DOWN = 3; // seconds from the whole valley down to whoever begins
export const NEWS_FOR = 6; // seconds a line of news stays
export const FAST = 840; // ticks a second while everybody near sleeps
export const FRAMES = { walk: 60, rest: 30, idle: 15 } as const; // most frames a second: something moves with the thumb, plain watching, nothing asked for a while
export const IDLE_AFTER = 60; // seconds without a touch before `idle`

/** What may be switched while the page runs. `/speed` measures with them, and a slower phone may want one.
 * `small`: the picture is made at the size of the art and stretched once, at the end. To the eye it is the same.
 * The others are the steps for a deep night that is too slow, to be taken in this order. **None is taken:** both crowds hold without them (`scripts/game/speed.mjs`).
 * `join`, torches within four cells of each other are one light. It works, but a light jumps when another torch comes first: to be mended before it is switched on.
 * `half`, the night is made at half size and stretched; `keep`, the land behind a crowd is kept from the frame before while the camera rests. Names only, with nothing behind them yet. */
export interface Steps { small: boolean; join: boolean; half: boolean; keep: boolean }
export const STEPS: Steps = { small: true, join: false, half: false, keep: false };

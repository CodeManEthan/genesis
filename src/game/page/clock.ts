/* The one place where the game asks what time it is, and the one place where chance comes in. A check hands in its own. */
export interface Clock { now(): number; seed(): number; id(): string } // real milliseconds; a new valley; a name for a world or a device
const letters = '0123456789abcdefghijklmnopqrstuvwxyz';
const draw = (n: number): Uint32Array => crypto.getRandomValues(new Uint32Array(n));
export const clock: Clock = {
  now: () => Date.now(),
  seed: () => draw(1)[0],
  id: () => [...draw(10)].map((x) => letters[x % 36]).join(''),
};

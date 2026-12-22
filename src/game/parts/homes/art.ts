/* The house, as a picture that is drawn once for each hour it can show. */
import { drawHouse } from '../../../art-homes.ts';
import type { Pic } from '../../page/types.ts';

const BOX = { w: 84, h: 120, ax: 42, ay: 92 } as const;
export interface HouseLook { seed: number; lit: boolean; asleep: boolean; smoke: number } // asleep: somebody is, and the light is low; nothing of them is seen from outside. smoke: a frame, 0 to 7, or -1 for none
/** Six puffs a sixth of the way apart: eight frames bring each to where the next one was. */
const state = (h: HouseLook) => ({ seed: h.seed, lit: h.lit ? (h.asleep ? 0.75 : 1) : 0, smoke: h.smoke < 0 ? undefined : 0.7, phase: Math.max(0, h.smoke) / 48 / 0.22 });
export const housePic = (h: HouseLook): Pic => ({ key: `homes/house|${h.seed}|${h.lit ? 1 : 0}|${h.asleep ? 1 : 0}|${h.smoke}`, ...BOX, draw: (c, x, y) => drawHouse(c, x, y, state(h)) });

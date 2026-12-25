/* The gold rock: low and flat, since people walk over it, with yellow veins. In four steps, the large one twice as wide. */
import { poly, rect, type Ctx, type Pt } from '../../../art.ts';
import type { Pic } from '../../page/types.ts';

const DARK = '#6d6253', FACE = '#a99b86', LIGHT = '#c9bda6', GOLD = '#e8b52e', SHINE = '#ffe58a';
function slab(c: Ctx, x: number, y: number, w: number, h: number): void {
  const l = x - w / 2, r = x + w / 2; poly(c, [[l, y], [l + w * 0.12, y - h], [r - w * 0.2, y - h - 1], [r, y - h * 0.4], [r - w * 0.1, y + 2], [l + w * 0.2, y + 2]] as Pt[], DARK);
  poly(c, [[l + 1, y - 1], [l + w * 0.14, y - h], [r - w * 0.2, y - h], [r - 1, y - h * 0.4], [r - w * 0.14, y], [l + w * 0.2, y]] as Pt[], FACE); poly(c, [[l + w * 0.14, y - h], [r - w * 0.2, y - h], [r - w * 0.3, y - h * 0.55], [l + w * 0.2, y - h * 0.5]] as Pt[], LIGHT);
  for (let i = 0; i * 5 < w - 8; i++) { rect(c, Math.round(l + 4 + i * 5), Math.round(y - h * 0.7 + (i % 2) * 2), 3, 1, GOLD); if (i % 2 === 0) rect(c, Math.round(l + 5 + i * 5), Math.round(y - h * 0.7), 1, 1, SHINE); }
}
/** `step`: 4 is whole, 1 nearly gone, 0 the bare spot where it comes back. */
export const goldPic = (step: number, big: boolean): Pic => ({ key: `gold|${step}|${big ? 1 : 0}`, w: 56, h: 24, ax: 28, ay: 18, draw: (c, x, y) => {
  if (!step) { for (const [dx, dy] of [[-8, 0], [-2, 2], [5, -1], [9, 2]]) rect(c, x + dx, y + dy, 2, 1, FACE); return; } const w = (big ? 28 : 16) + step * (big ? 5 : 2); slab(c, x, y, w, (big ? 4 : 3) + step);
} });

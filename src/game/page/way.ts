/* What a way over the ground is painted with, whoever lays it: by the place of each pixel, so that pictures side by side go on in each other. */
import type { Ctx } from '../../art.ts';

/** A number from 0 to 1 that belongs to a place, so that two pictures side by side go on in each other. */
export const grain = (x: number, y: number, k = 0): number => { let h = Math.imul(x + 4099, 374761393) ^ Math.imul(y + 1021, 668265263) ^ Math.imul(k + 7, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export type Seg = readonly [ax: number, ay: number, bx: number, by: number];
/** How far a point is from the nearest of some lines, all in cells. */
export function away(l: readonly Seg[], x: number, y: number): number {
  let best = 9; for (const [ax, ay, bx, by] of l) { const dx = bx - ax, dy = by - ay; const q = dx * dx + dy * dy; const k = q ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / q)) : 0; const d = Math.hypot(x - ax - dx * k, y - ay - dy * k); if (d < best) best = d; } return best;
}
/** Paints every pixel of a box by its place, a run of one colour at a time. */
export function runs(c: Ctx, x: number, y: number, w: number, h: number, of: (i: number, j: number) => string | null): void {
  for (let j = 0; j < h; j++) { let from = 0; let was: string | null = null; for (let i = 0; i <= w; i++) { const now = i < w ? of(i, j) : null; if (now === was) continue; if (was) { c.fillStyle = was; c.fillRect(x + from, y + j, i - from, 1); } from = i; was = now; } }
}

/* The iron rock in four steps, each drawn once and standing on its anchor. */
import { PAL, diamond, mulberry32, poly, rect, type Ctx, type Pt } from '../../../art.ts';
import type { Pic } from '../../page/types.ts';

const DARK = '#4d4a5c', SIDE = '#676579', FACE = '#83829a', LIGHT = '#a7a7bb'; // bluer and darker than any stone that lies about
const RUST = '#b4562c', GLOW = '#e08a45', SHINE = '#f0e6da';

/** One lump: a flat top, a light side and a dark one, with corners knocked off. */
function lump(c: Ctx, x: number, y: number, w: number, h: number): void {
  const l = x - w / 2, r = x + w / 2, top = y - h; const k = w * 0.2;
  poly(c, [[l, y - 1], [l + 1, top + h * 0.35], [l + k, top], [r - k * 1.2, top + 1], [r - 1, top + h * 0.4], [r, y - 1], [x + 1, y + w * 0.12]] as Pt[], DARK);
  poly(c, [[l + 1, y - 2], [l + 2, top + h * 0.4], [l + k, top + 1], [x + w * 0.1, top + 2], [x + w * 0.04, y + w * 0.08]] as Pt[], FACE);
  poly(c, [[x + w * 0.1, top + h * 0.3], [r - k * 1.1, top + 2], [r - 2, top + h * 0.45], [r - 1, y - 2], [x + w * 0.06, y + w * 0.08]] as Pt[], SIDE);
  poly(c, [[l + 3, top + h * 0.34], [l + k, top + 1], [r - k * 1.3, top + 2], [x + w * 0.12, top + h * 0.32]] as Pt[], LIGHT);
}
/** Iron in it: a band that runs down slantwise, with bright bits. */
function band(c: Ctx, x: number, y: number, n: number, seed: number): void {
  const r = mulberry32(seed); for (let i = 0; i < n; i++) { const dx = Math.round(x + i * 2 + r() * 1.5), dy = Math.round(y + i * 1.4); rect(c, dx, dy, 3, 2, RUST); rect(c, dx, dy, 2, 1, GLOW); if (i % 3 === 1) rect(c, dx + 1, dy, 1, 1, SHINE); }
}
/** Bits that came off. */
function chips(c: Ctx, x: number, y: number, n: number): void { const at: Pt[] = [[-13, 3], [12, 4], [-5, 6], [6, 7], [-17, 0], [17, 1]]; for (const [dx, dy] of at.slice(0, n)) { rect(c, x + dx, y + dy, 3, 2, SIDE); rect(c, x + dx, y + dy, 2, 1, LIGHT); } if (n > 2) rect(c, x + 2, y + 5, 2, 1, GLOW); }

/** `step`: 4 is whole, 1 the last of it. */
export function drawRock(c: Ctx, x: number, y: number, step: number): void {
  poly(c, diamond(x + 1, y + 1, [22, 26, 34, 38][step - 1]), PAL.shadow);
  if (step >= 4) { lump(c, x + 8, y - 1, 17, 24); band(c, x + 5, y - 19, 5, 5); }
  if (step >= 3) { lump(c, x - 8, y, 17, step === 3 ? 17 : 21); band(c, x - 14, y - (step === 3 ? 12 : 16), 5, 2); }
  if (step === 3) { lump(c, x + 8, y, 14, 12); band(c, x + 4, y - 9, 4, 5); }
  if (step === 2) { lump(c, x - 5, y, 16, 12); band(c, x - 11, y - 9, 4, 2); lump(c, x + 8, y + 1, 10, 7); }
  if (step === 1) { lump(c, x - 2, y, 13, 7); band(c, x - 6, y - 5, 3, 2); }
  if (step >= 3) { lump(c, x + 1, y + 3, 13, 9); band(c, x - 3, y - 4, 4, 9); rect(c, x - 16, y - 1, 2, 2, PAL.moss); rect(c, x + 15, y, 2, 2, PAL.moss); }
  chips(c, x, y, 6 - step);
}
export const rockPic = (step: number): Pic => ({ key: `iron/rock|${step}`, w: 52, h: 48, ax: 26, ay: 36, draw: (c, x, y) => drawRock(c, x, y, step) });

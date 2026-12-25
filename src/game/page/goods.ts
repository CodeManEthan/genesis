/* One load of each good, as it lies anywhere: in a heap, in a store, in the arms. Several parts draw them, so they are nobody's. */
import { PAL, rect, shade, type Ctx } from '../../art.ts';
import type { Good } from '../types.ts';

const BERRY = '#c4304a'; const CLOTH = '#e9d6b0'; const MEAT = { red: '#b8434a', dark: '#8c2f3b', fat: '#f3d9cf', bone: '#fdf8ef' } as const; const HIDE = '#8a5f3f';
const box = (c: Ctx, x: number, y: number, w: number, h: number, col: string): void => { rect(c, x, y, w, h, col); rect(c, x, y, w, 1, shade(col, 0.22)); rect(c, x + w - 1, y + 1, 1, h - 1, shade(col, -0.2)); rect(c, x, y + h - 1, w, 1, shade(col, -0.28)); };

/* ---- one load of each good, on the ground. The anchor is the middle of its foot; none is wider than 16 ---- */
const ONE: Record<Good, (c: Ctx, x: number, y: number) => void> = {
  wood: (c, x, y) => { for (const [dx, dy] of [[-7, -4], [-5, -8]]) { rect(c, x + dx, y + dy, 13, 4, shade(PAL.woodDark, 0.08)); rect(c, x + dx, y + dy, 13, 1, PAL.wood); rect(c, x + dx, y + dy + 3, 13, 1, shade(PAL.woodDark, -0.3)); rect(c, x + dx - 1, y + dy, 3, 4, PAL.woodLight); rect(c, x + dx, y + dy + 1, 1, 2, PAL.wood); } },
  food: (c, x, y) => { rect(c, x - 5, y - 6, 11, 6, PAL.wood); rect(c, x - 5, y - 4, 11, 1, PAL.woodDark); rect(c, x - 5, y - 1, 11, 1, shade(PAL.woodDark, -0.2)); rect(c, x - 6, y - 7, 13, 1, PAL.woodLight); rect(c, x - 4, y - 9, 9, 2, BERRY); rect(c, x - 2, y - 10, 5, 1, BERRY); for (const d of [-3, 0, 3]) rect(c, x + d, y - 9, 1, 1, '#f08aa0'); rect(c, x + 2, y - 10, 2, 1, PAL.leafDark); },
  withies: (c, x, y) => { for (let i = 0; i < 6; i++) { rect(c, x - 7, y - 1 - i, 15, 1, i % 2 ? '#9db86a' : '#7d9a50'); rect(c, x + 7 + (i % 3), y - 1 - i, 2, 1, '#c6d892'); } rect(c, x - 3, y - 7, 2, 7, PAL.woodDark); rect(c, x + 3, y - 7, 2, 7, PAL.woodDark); },
  stone: (c, x, y) => { box(c, x - 7, y - 6, 8, 6, PAL.stone); box(c, x + 1, y - 5, 6, 5, PAL.stoneDark); box(c, x - 4, y - 11, 8, 5, PAL.stoneLight); },
  peat: (c, x, y) => { for (const [dx, dy] of [[-7, -4], [0, -4], [-4, -8]]) box(c, x + dx, y + dy, 7, 4, '#5f463b'); },
  oil: (c, x, y) => { rect(c, x - 4, y - 8, 9, 8, '#a9604a'); rect(c, x - 5, y - 6, 11, 4, '#a9604a'); rect(c, x - 4, y - 8, 2, 7, '#cf8868'); rect(c, x + 3, y - 7, 2, 6, '#7f4236'); rect(c, x - 2, y - 11, 5, 3, '#8c4b3b'); rect(c, x - 1, y - 12, 3, 1, '#f0c75e'); },
  iron: (c, x, y) => { box(c, x - 6, y - 4, 12, 4, '#6b6f7d'); box(c, x - 4, y - 8, 9, 4, '#7d8290'); rect(c, x - 3, y - 7, 2, 1, '#c9743f'); },
  hide: (c, x, y) => { rect(c, x - 7, y - 4, 14, 4, HIDE); rect(c, x - 6, y - 7, 12, 3, shade(HIDE, 0.16)); rect(c, x - 7, y - 4, 14, 1, shade(HIDE, -0.25)); rect(c, x - 6, y - 7, 12, 1, '#c99f74'); rect(c, x - 1, y - 8, 2, 8, CLOTH); },
  water: (c, x, y) => { rect(c, x - 5, y - 8, 10, 8, PAL.wood); rect(c, x - 5, y - 8, 2, 8, PAL.woodLight); rect(c, x - 5, y - 6, 10, 1, PAL.woodDark); rect(c, x - 5, y - 2, 10, 1, PAL.woodDark); rect(c, x - 4, y - 9, 8, 2, PAL.waterLight); rect(c, x - 3, y - 9, 3, 1, PAL.waterFoam); },
  gold: (c, x, y) => { box(c, x - 6, y - 4, 6, 4, '#e0a92c'); box(c, x + 1, y - 4, 5, 4, '#e8b52e'); box(c, x - 3, y - 7, 6, 4, '#f0c75e'); rect(c, x - 2, y - 6, 2, 1, '#fff0a8'); },
  meat: (c, x, y) => meat(c, x, y),
  seed: (c, x, y) => { for (const [dx, dy] of [[-5, 0], [1, 0], [-2, -5]]) { rect(c, x + dx, y + dy - 4, 4, 4, '#b98a4a'); rect(c, x + dx, y + dy - 4, 1, 3, '#dcb573'); rect(c, x + dx - 1, y + dy - 6, 6, 2, '#6d5233'); rect(c, x + dx + 2, y + dy - 7, 1, 1, '#6d5233'); } },
  roast: (c, x, y) => { rect(c, x - 9, y - 6, 18, 1, PAL.woodLight); for (const dx of [-6, -1, 4]) { rect(c, x + dx, y - 9, 4, 7, '#8a4a2a'); rect(c, x + dx, y - 9, 4, 1, '#c27a45'); rect(c, x + dx + 3, y - 8, 1, 6, '#5e2f1d'); } },
  fish: (c, x, y) => { for (const [dx, dy, k] of [[1, -5, -0.12], [-1, -1, 0]] as const) { const b = shade('#8fb3c4', k); rect(c, x + dx - 4, y + dy - 3, 7, 4, b); rect(c, x + dx - 5, y + dy - 2, 1, 2, b); rect(c, x + dx + 3, y + dy - 2, 1, 2, b); rect(c, x + dx + 4, y + dy - 3, 2, 4, shade(b, -0.3)); rect(c, x + dx - 4, y + dy, 7, 1, shade(b, 0.4)); rect(c, x + dx - 3, y + dy - 2, 1, 1, '#2f3b45'); rect(c, x + dx - 1, y + dy - 3, 3, 1, shade(b, -0.25)); } },
};
/** A haunch on a leaf, the bone up to one side: nobody takes it for a stone or a berry basket. */
function meat(c: Ctx, x: number, y: number): void {
  rect(c, x - 7, y - 1, 14, 1, PAL.leafDark); rect(c, x - 5, y - 2, 11, 1, PAL.leaf[1]);
  rect(c, x - 5, y - 7, 8, 5, MEAT.red); rect(c, x - 4, y - 8, 6, 1, MEAT.red); rect(c, x - 5, y - 3, 8, 1, MEAT.dark); rect(c, x - 3, y - 7, 4, 1, '#d8686a'); rect(c, x - 5, y - 6, 1, 3, MEAT.fat); rect(c, x - 4, y - 8, 2, 1, MEAT.fat);
  rect(c, x + 3, y - 8, 2, 2, MEAT.bone); rect(c, x + 5, y - 10, 2, 2, MEAT.bone); rect(c, x + 7, y - 11, 2, 2, MEAT.bone); rect(c, x + 6, y - 12, 1, 1, MEAT.bone);
}
export const drawGood = (c: Ctx, x: number, y: number, what: Good): void => ONE[what](c, Math.round(x), Math.round(y));

/* The store a town begins with, the pile at the camp, and the marks the page puts on the ground. */
import { PAL, diamond, poly, rect, shade, type Ctx } from '../../../art.ts';
import { MARKER } from '../../../marker.ts';
import { drawPennant } from '../../../art-people.ts';
import { FEEDS, GOODS, type Good, type Goods } from '../../types.ts';
import { drawGood } from '../../page/goods.ts';
import type { Pic } from '../../page/types.ts';

/** How much of a good is to be seen: every load up to four, then slower, and never more than fits. */
const seen = (n: number): number => (n <= 4 ? n : Math.min(9, 4 + Math.ceil((n - 4) / 6)));
const ORDER: readonly Good[] = ['stone', 'iron', 'wood', 'peat', 'withies', 'hide', 'oil', 'water', ...GOODS.filter((g) => FEEDS[g])];
/** A floor of split logs, off the wet, with four corner posts, and on it what there is: what does not feed anybody at the back, and food in front.
 * It fits between a house three cells above it and a fire two cells beside it. */
export function drawStore(c: Ctx, x: number, y: number, holds: Goods): void {
  const W = 40; poly(c, diamond(x + 1, y + 2, W + 6), PAL.shadow); poly(c, diamond(x, y + 2, W), shade(PAL.woodDark, -0.2)); poly(c, diamond(x, y, W), PAL.wood);
  for (let i = -2; i <= 2; i++) for (let k = -9; k <= 9; k++) rect(c, x + i * 4 + k, y + i * 2 - (k >> 1), 1, 1, i % 2 ? PAL.woodDark : shade(PAL.wood, -0.1));
  const post = (px: number, py: number): void => { rect(c, px - 1, py - 7, 3, 8, PAL.woodDark); rect(c, px - 1, py - 7, 1, 8, PAL.woodLight); rect(c, px - 1, py - 8, 3, 1, PAL.woodLight); };
  post(x, y - W / 4 + 1); post(x - W / 2 + 2, y);
  const l: Good[] = ORDER.flatMap((g) => Array<Good>(seen(holds[g] ?? 0)).fill(g)); const back = l.filter((g) => !FEEDS[g]), front = l.filter((g) => FEEDS[g]);
  const lay = (list: Good[], cx: number, cy: number): void => { list.slice(0, 8).forEach((g, i) => { const col = i % 2, row = Math.floor(i / 2); drawGood(c, cx + (col ? 7 : -3), cy + (col ? 2 : -1) - row * 7, g); }); };
  lay(back, x + 3, y - 1); lay(front, x - 7, y + 5); post(x + W / 2 - 2, y); post(x, y + W / 4);
}
const some = (g: Goods): string => GOODS.map((k) => seen(g[k] ?? 0)).join('');
export const storePic = (g: Goods): Pic => ({ key: `life/store|${some(g)}`, w: 64, h: 64, ax: 32, ay: 44, draw: (c, x, y) => drawStore(c, x, y, g) });

/** The next step of the story, on the ground there: a ring that opens and closes, and a small arrow over it. */
export const goalPic = (beat: number, arrow = true): Pic => ({ key: `goal|${beat & 3}${arrow ? '' : 'r'}`, w: 48, h: 48, ax: 24, ay: 36, draw: (c, x, y) => {
  const r = 11 + [0, 1, 2, 1][beat & 3]; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; if (i % 7 > 4) continue; rect(c, x + Math.cos(a) * r - 1, y + Math.sin(a) * r * 0.5 - 1, 3, 2, PAL.ink); rect(c, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.5 - 1, 2, 1, '#f0c75e'); }
  if (arrow) { const t = y - 16 - [0, 1, 2, 1][beat & 3]; for (let i = 0; i < 6; i++) { rect(c, x - 6 + i, t - 6 + i, 13 - i * 2, 2, PAL.ink); } for (let i = 0; i < 4; i++) rect(c, x - 4 + i, t - 5 + i, 9 - i * 2, 1, '#f0c75e'); }
} });
/** From far off: where somebody is. `mine` is whoever is being controlled. */
export const dotPic = (mine: boolean, up: boolean): Pic => ({ key: `dot|${mine ? 1 : 0}${up ? 1 : 0}`, w: 24, h: 32, ax: 12, ay: 24, draw: (c, x, y) => {
  const col = mine ? MARKER.rim : '#f0c75e'; const t = y - (up ? 4 : 3);
  poly(c, diamond(x, y, 10), PAL.shadow); for (let i = 0; i < 9; i++) { rect(c, x - 6 + Math.min(5, i > 3 ? i - 3 : 0) - 0, t - 12 + i, 13 - Math.min(5, i > 3 ? i - 3 : 0) * 2, 2, PAL.ink); }
  for (let i = 0; i < 7; i++) { const s = Math.min(4, i > 2 ? i - 2 : 0); rect(c, x - 4 + s, t - 11 + i, 9 - s * 2, 1, i < 2 ? '#ffffff' : col); }
} });
/** A squad on the move, from far off. */
export const bannerPic = (beat: number): Pic => ({ key: `banner|${beat & 1}`, w: 40, h: 48, ax: 20, ay: 40, draw: (c, x, y) => { poly(c, diamond(x, y, 12), PAL.shadow); drawPennant(c, x, y, undefined, true, beat & 1 ? 0.3 : 0, 24); } });
/** A line worn into the grass between two towns: one cell of it. */
export const wornPic = (n: number): Pic => ({ key: `worn|${n & 3}`, w: 24, h: 14, ax: 12, ay: 7, draw: (c, x, y) => { poly(c, diamond(x, y, 17), 'rgba(224,185,140,0.55)'); poly(c, diamond(x + (n & 1), y, 11), 'rgba(214,172,125,0.8)'); } });
/** Where a tap has sent them. */
export const spotPic = (): Pic => ({ key: 'spot', w: 24, h: 16, ax: 12, ay: 8, draw: (c, x, y) => { for (const [dx, dy, w] of [[-3, -3, 7], [-3, 3, 7], [-7, -1, 2], [6, -1, 2], [-6, 1, 2], [5, 1, 2], [-5, -2, 2], [4, -2, 2], [-5, 2, 2], [4, 2, 2]]) rect(c, x + dx, y + dy, w, 1, '#fdf8ef'); } });

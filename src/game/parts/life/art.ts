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
export function drawStore(c: Ctx, x: number, y: number, holds: Goods, full = false): void {
  const W = 40; poly(c, diamond(x + 1, y + 2, W + 6), PAL.shadow); poly(c, diamond(x, y + 2, W), shade(PAL.woodDark, -0.2)); poly(c, diamond(x, y, W), PAL.wood);
  for (let i = -2; i <= 2; i++) for (let k = -9; k <= 9; k++) rect(c, x + i * 4 + k, y + i * 2 - (k >> 1), 1, 1, i % 2 ? PAL.woodDark : shade(PAL.wood, -0.1));
  const post = (px: number, py: number): void => { rect(c, px - 1, py - 7, 3, 8, PAL.woodDark); rect(c, px - 1, py - 7, 1, 8, PAL.woodLight); rect(c, px - 1, py - 8, 3, 1, PAL.woodLight); };
  post(x, y - W / 4 + 1); post(x - W / 2 + 2, y);
  const l: Good[] = ORDER.flatMap((g) => Array<Good>(seen(holds[g] ?? 0)).fill(g)); const back = l.filter((g) => !FEEDS[g]), front = l.filter((g) => FEEDS[g]);
  const lay = (list: Good[], cx: number, cy: number): void => { list.slice(0, 8).forEach((g, i) => { const col = i % 2, row = Math.floor(i / 2); drawGood(c, cx + (col ? 7 : -3), cy + (col ? 2 : -1) - row * 7, g); }); };
  lay(back, x + 3, y - 1); lay(front, x - 7, y + 5); post(x + W / 2 - 2, y); post(x, y + W / 4); if (full) tied(c, x, y - 12, 20);
}
/** A cord over the top, crossed, with a knot: nothing more goes in. */
function tied(c: Ctx, x: number, y: number, half: number): void { for (let i = -half; i <= half; i++) { const d = Math.floor(Math.abs(i) / 3); rect(c, x + i, y + d, 1, 2, '#fdf0c4'); rect(c, x + i, y + d + 2, 1, 1, PAL.woodDark); } rect(c, x - 2, y - 2, 5, 4, '#ef7f93'); rect(c, x - 2, y - 2, 5, 1, '#fdf8ee'); }
const some = (g: Goods): string => GOODS.map((k) => seen(g[k] ?? 0)).join('');
export const storePic = (g: Goods, full = false): Pic => ({ key: `life/store|${some(g)}${full ? '|full' : ''}`, w: 64, h: 64, ax: 32, ay: 44, draw: (c, x, y) => drawStore(c, x, y, g, full) });
/** A round basket of sticks. Empty one looks down into it; then what is in it stands over the rim; full it is heaped and tied down. */
export const basketPic = (g: Goods, full: boolean): Pic => { const l = ORDER.flatMap((k) => Array<Good>(Math.min(3, Math.ceil((g[k] ?? 0) / (k === 'withies' ? 4 : 1)))).fill(k)).slice(-5); return { key: `life/basket|${l.join('-')}|${full ? 1 : 0}`, w: 48, h: 52, ax: 24, ay: 40, draw: (c, x, y) => {
  poly(c, diamond(x + 1, y + 1, 32), PAL.shadow); const rim = y - 13; ring(c, x, rim, 13, 5, '#6d4a30'); ring(c, x, rim, 11, 4, '#3b2c33');
  l.forEach((k, i) => drawGood(c, x + [-5, 5, 0, -4, 4][i], rim + [2, 3, 5, -3, -2][i] - (full ? 1 : 0), k));
  for (let b = 0; b < 13; b++) { const half = 13 - Math.floor(b / 4); for (let i = -half; i <= half; i++) { const under = b < 4 && Math.abs(i) < half - 2 && b < Math.round(4 * Math.sqrt(1 - (i * i) / (half * half + 1))); if (!under) rect(c, x + i, rim + b, 1, 1, i > half - 3 ? '#8a6238' : (i + 40 + (b >> 1) * 3) % 6 < 3 ? '#d9b878' : '#b98a50'); } }
  for (const s of [-1, 1]) { rect(c, x + s * 14 - 1, rim - 2, 3, 6, '#6d4a30'); rect(c, x + s * 14, rim, 1, 2, '#d9b878'); } if (full) tied(c, x, rim - 11, 13);
} }; };

/** An oval lying on the ground, `rx` to each side and `ry` up and down, and with `hx` and `hy` a hole in it. */
function ring(c: Ctx, x: number, y: number, rx: number, ry: number, col: string, hx = -1, hy = -1): void {
  const half = (r: number, up: number, j: number): number => { const k = 1 - (j * j) / ((up + 0.4) * (up + 0.4)); return r < 0 || k < 0 ? -1 : Math.round(r * Math.sqrt(k)); };
  for (let j = -ry; j <= ry; j++) { const o = half(rx, ry, j), i = half(hx, hy, j); if (i < 0) rect(c, x - o, y + j, o * 2 + 1, 1, col); else { rect(c, x - o, y + j, o - i, 1, col); rect(c, x + i + 1, y + j, o - i, 1, col); } }
}
const GOLD = '#f0c75e';
/** The next step of the story, on the ground there: a whole ring and a spot in the middle that swells and shrinks. From far off, a gold arrow over it. */
export const goalPic = (beat: number, arrow = true): Pic => ({ key: `goal|${beat & 3}${arrow ? '' : 'r'}`, w: 48, h: 56, ax: 24, ay: 42, draw: (c, x, y) => {
  const b = beat & 3; const r = [3, 4, 5, 4][b]; const q = r >> 1; ring(c, x, y, 17, 9, PAL.ink, 12, 5); ring(c, x, y, 16, 8, GOLD, 13, 6); ring(c, x, y, r + 1, q + 1, PAL.ink); ring(c, x, y, r, q, GOLD);
  if (arrow) { const t = y - 28 - [0, 1, 2, 1][b]; rect(c, x - 3, t, 7, 10, PAL.ink); for (let i = 0; i < 9; i++) rect(c, x - 8 + i, t + 9 + i, 17 - i * 2, 2, PAL.ink); rect(c, x - 2, t + 1, 5, 9, GOLD); rect(c, x - 2, t + 1, 1, 9, '#fdf0c4'); for (let i = 0; i < 6; i++) rect(c, x - 6 + i, t + 10 + i, 13 - i * 2, 1, GOLD); }
} });
/** What the first button is about: the four corners of a frame on the ground round its foot. Quiet, and it never moves. `r`: half its width, 14 for what is no wider than a cell. */
export const aimPic = (r = 14): Pic => ({ key: `aim|${r}`, w: r * 2 + 12, h: r + 10, ax: r + 6, ay: (r >> 1) + 5, draw: (c, x, y) => {
  const corner = (down: 0 | 1, col: string): void => { for (let i = 0; i < 3; i++) for (const up of [-1, 1]) { rect(c, x - r + i * 2, y + up * i + down, 2, 1, col); rect(c, x + r - 1 - i * 2, y + up * i + down, 2, 1, col); for (const way of [-1, 1]) rect(c, x + way * i * 2, y + up * ((r >> 1) - i) + down, i ? 2 : 1, 1, col); } };
  corner(1, 'rgba(65,58,85,0.5)'); corner(0, '#fff3d6');
} });
/** How far a long piece of work is, in twelve steps, under the feet of whoever is at it. */
export const barPic = (k: number): Pic => { const n = Math.max(0, Math.min(12, Math.floor(k * 12 + 1e-6))); return { key: `bar|${n}`, w: 32, h: 10, ax: 16, ay: 2, draw: (c, x, y) => { rect(c, x - 13, y, 26, 5, PAL.ink); rect(c, x - 14, y + 1, 28, 3, PAL.ink); rect(c, x - 12, y + 1, 24, 3, '#6d6686'); if (n) { rect(c, x - 12, y + 1, n * 2, 3, GOLD); rect(c, x - 12, y + 1, n * 2, 1, '#fdf0c4'); } } }; };
/** The same picture so many times its size, for a view from far off. */
export const grown = (p: Pic, k: number): Pic => (k <= 1 ? p : { key: `${p.key}*${k}`, w: p.w * k, h: p.h * k, ax: p.ax * k, ay: p.ay * k, draw: (c, x, y) => { c.save(); c.translate(x, y); c.scale(k, k); p.draw(c, 0, 0); c.restore(); } });
/** From far off: where somebody is. `mine` is whoever is being controlled. */
export const dotPic = (mine: boolean, up: boolean): Pic => ({ key: `dot|${mine ? 1 : 0}${up ? 1 : 0}`, w: 24, h: 32, ax: 12, ay: 24, draw: (c, x, y) => {
  const col = mine ? MARKER.rim : '#f0c75e'; const t = y - (up ? 4 : 3);
  poly(c, diamond(x, y, 10), PAL.shadow); for (let i = 0; i < 9; i++) { rect(c, x - 6 + Math.min(5, i > 3 ? i - 3 : 0) - 0, t - 12 + i, 13 - Math.min(5, i > 3 ? i - 3 : 0) * 2, 2, PAL.ink); }
  for (let i = 0; i < 7; i++) { const s = Math.min(4, i > 2 ? i - 2 : 0); rect(c, x - 4 + s, t - 11 + i, 9 - s * 2, 1, i < 2 ? '#ffffff' : col); }
} });
/** A town with a light in it, from so far off that its houses are only specks. */
export const hearthPic = (): Pic => ({ key: 'hearth', w: 20, h: 20, ax: 10, ay: 14, draw: (c, x, y) => { for (let i = 0; i < 6; i++) rect(c, x - i - 1, y - 11 + i, i * 2 + 3, 1, PAL.ink); rect(c, x - 5, y - 5, 11, 6, PAL.ink); for (let i = 1; i < 5; i++) rect(c, x - i, y - 10 + i, i * 2 + 1, 1, '#a8743f'); rect(c, x - 4, y - 5, 9, 5, '#c98f52'); rect(c, x - 2, y - 5, 5, 5, '#ffe38a'); rect(c, x, y - 5, 1, 5, '#c98f52'); } });
/** A squad on the move, from far off. */
export const bannerPic = (beat: number): Pic => ({ key: `banner|${beat & 1}`, w: 40, h: 48, ax: 20, ay: 40, draw: (c, x, y) => { poly(c, diamond(x, y, 12), PAL.shadow); drawPennant(c, x, y, undefined, true, beat & 1 ? 0.3 : 0, 24); } });
/** A line worn into the grass between two towns: one cell of it. */
export const wornPic = (n: number): Pic => ({ key: `worn|${n & 3}`, w: 24, h: 14, ax: 12, ay: 7, draw: (c, x, y) => { poly(c, diamond(x, y, 17), 'rgba(224,185,140,0.55)'); poly(c, diamond(x + (n & 1), y, 11), 'rgba(214,172,125,0.8)'); } });
/** Where a tap has sent them. */
/** At the edge of the screen: the way to a marked spot that is out of the picture. `way`: eighths of a turn, 0 to the right, 2 down. */
export const offPic = (way: number): Pic => ({ key: `off|${way & 7}`, w: 28, h: 28, ax: 14, ay: 14, draw: (c, x, y) => { const a = ((way & 7) * Math.PI) / 4; const dx = Math.cos(a), dy = Math.sin(a); for (const [grow, col] of [[1.6, PAL.ink], [0, '#fdf8ef']] as const) for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) { const on = i * dx + j * dy, off = Math.abs(j * dx - i * dy); if ((on >= -1 - grow && on <= 9 + grow && off <= 9 + grow - Math.max(0, on + 1)) || (on >= -8 - grow && on < 0 && off <= 2.5 + grow)) rect(c, x + i, y + j, 1, 1, col); } } });
export const spotPic = (): Pic => ({ key: 'spot', w: 24, h: 16, ax: 12, ay: 8, draw: (c, x, y) => { for (const [dx, dy, w] of [[-3, -3, 7], [-3, 3, 7], [-7, -1, 2], [6, -1, 2], [-6, 1, 2], [5, 1, 2], [-5, -2, 2], [4, -2, 2], [-5, 2, 2], [4, 2, 2]]) rect(c, x + dx, y + dy, w, 1, '#fdf8ef'); } });

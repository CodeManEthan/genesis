/* The gold rock, dry ground and the city's pile. */
import { PAL, diamond, poly, rect, type Ctx, type Pt } from '../../../art.ts';
import { drawPennant } from '../../../art-people.ts';
import { GOODS, WIDE, type Cell, type Goods } from '../../types.ts';
import { drawGood } from '../../page/goods.ts';
import { CH, CW } from '../../page/ground.ts';
import type { Pic } from '../../page/types.ts';

/* ---- the gold rock: low and flat, since people walk over it, with yellow veins. In four steps, the large one twice as wide ---- */
const DARK = '#6d6253', FACE = '#a99b86', LIGHT = '#c9bda6', GOLD = '#e8b52e', SHINE = '#ffe58a', DEEP = '#b07d18';
function slab(c: Ctx, x: number, y: number, w: number, h: number): void {
  const l = x - w / 2, r = x + w / 2; poly(c, [[l, y], [l + w * 0.12, y - h], [r - w * 0.2, y - h - 1], [r, y - h * 0.4], [r - w * 0.1, y + 2], [l + w * 0.2, y + 2]] as Pt[], DARK);
  poly(c, [[l + 1, y - 1], [l + w * 0.14, y - h], [r - w * 0.2, y - h], [r - 1, y - h * 0.4], [r - w * 0.14, y], [l + w * 0.2, y]] as Pt[], FACE); poly(c, [[l + w * 0.14, y - h], [r - w * 0.2, y - h], [r - w * 0.3, y - h * 0.55], [l + w * 0.2, y - h * 0.5]] as Pt[], LIGHT);
}
/** A lump of gold in the stone, so many pixels wide. */
function lump(c: Ctx, x: number, y: number, w: number): void { rect(c, x - 1, y, w + 1, 2, DEEP); rect(c, x, y - 1, w - 1, 3, GOLD); rect(c, x + 1, y - 2, w - 3, 1, GOLD); rect(c, x + w - 1, y, 1, 1, GOLD); rect(c, x, y - 1, 2, 1, SHINE); }
/** Where the gold shows, by the steps that are left: the first goes last. */
const SMALL_AT: readonly Pt[] = [[-3, -3], [5, -2], [-9, -2], [1, -6]], BIG_AT: readonly Pt[] = [[-4, -4], [9, -3], [-15, -2], [3, -8], [15, -5], [-9, -7], [-1, -1], [-20, -3]];
/** `step`: 4 is whole, 1 nearly gone, 0 the bare spot where it comes back. */
export const goldPic = (step: number, big: boolean): Pic => ({ key: `gold|${step}|${big ? 1 : 0}`, w: 64, h: 28, ax: 32, ay: 20, draw: (c, x, y) => {
  poly(c, diamond(x + 1, y + 1, (big ? 34 : 22) + step * (big ? 4 : 2)), PAL.shadow);
  if (!step) { for (const [dx, dy, w] of (big ? [[-13, 0, 3], [-7, -2, 2], [-2, 2, 3], [5, -1, 2], [9, 3, 3], [13, 0, 2]] : [[-8, 0, 3], [-2, 2, 2], [4, -1, 3], [8, 2, 2]])) { rect(c, x + dx, y + dy + 1, w, 1, DARK); rect(c, x + dx, y + dy, w, 1, LIGHT); } return; }
  const w = (big ? 28 : 15) + step * (big ? 5 : 3), h = (big ? 4 : 3) + step; if (big && step > 1) slab(c, x - w * 0.26, y - 1, w * 0.62, h + 1); slab(c, x, y, w, h);
  for (const [dx, dy] of big ? BIG_AT.slice(0, step * 2) : SMALL_AT.slice(0, step)) lump(c, x + dx, y + dy, 4 + ((dx + 40) % 3));
} });

/* ---- dry country ---- */
/** The same odd number for the same spot, 0 to 1. */
const odd = (x: number, y: number, n: number): number => { let k = Math.imul(x * 374761393 + y * 668265263 + n * 974711, 1274126177); k = Math.imul(k ^ (k >>> 13), 1103515245); return ((k ^ (k >>> 16)) >>> 0) / 4294967296; };
const EARTH = ['#cdb488', '#c9b083', '#d1b98e'] as const, CRACK = '#a88b61', DEEPER = '#97794f', STRAW = '#a98f52';
const STEP = { x: 15, y: 9 } as const; // art pixels: how far apart the middles of the plates between the cracks are
/** Bare ground with cracks, over the cells that are dry. It lies over the grass like a cloth with a frayed edge: the land under it is as it was. The foot of the picture is the middle of cell `at`. */
export function dryPic(at: Cell, cells: ReadonlySet<Cell>, key: string): Pic {
  let u0 = WIDE, u1 = 0, v0 = 1e9, v1 = 0; for (const c of cells) { const u = c % WIDE, v = Math.floor(c / WIDE); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } const w = (u1 - u0 + 3) * CW, h = (v1 - v0 + 3) * CH; const ax = ((at % WIDE) - u0 + 1.5) * CW, ay = (Math.floor(at / WIDE) - v0 + 1.5) * CH;
  return { key: `dry|${key}`, w, h, ax, ay, draw: (c, x, y) => {
    const left = Math.round(x - ax), top = Math.round(y - ay); const is = (X: number, Y: number): boolean => cells.has((v0 - 1 + Math.floor(Y / CH)) * WIDE + u0 - 1 + Math.floor(X / CW));
    const middle = (i: number, j: number): Pt => [(i + 0.5 + (odd(i, j, 1) - 0.5) * 0.8) * STEP.x, (j + 0.5 + (odd(i, j, 2) - 0.5) * 0.8) * STEP.y];
    for (let Y = 0; Y < h; Y++) { let from = 0; let was = ''; for (let X = 0; X <= w; X++) {
      let col = ''; const a = X >> 2, b = Y >> 1; if (X < w && is(X + Math.round((odd(a, b, 3) - 0.5) * 22), Y + Math.round((odd(a, b, 4) - 0.5) * 12))) {
        let d1 = 1e9, d2 = 1e9, own = 0; const i0 = Math.floor(X / STEP.x), j0 = Math.floor(Y / STEP.y); for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { const [p, q] = middle(i, j); const d = Math.hypot(X - p, (Y - q) * 1.8); if (d < d1) { d2 = d1; d1 = d; own = odd(i, j, 5); } else if (d < d2) d2 = d; }
        const open = odd(X >> 4, Y >> 3, 8); /* a crack closes here and there, or the ground would look laid with stones */ col = d2 - d1 < 1.1 && open > 0.3 ? (open > 0.75 ? DEEPER : CRACK) : EARTH[Math.floor((own * 0.5 + odd(X >> 5, Y >> 4, 9) * 0.5) * 3)];
      }
      if (col === was) continue; if (was) rect(c, left + from, top + Y, X - from, 1, was); from = X; was = col;
    } }
    for (const k of cells) if (odd(k, 7, 6) < 0.13) { const X = left + ((k % WIDE) - u0 + 1.5) * CW, Y = top + (Math.floor(k / WIDE) - v0 + 1.5) * CH; for (const [dx, up] of [[-2, 3], [0, 5], [2, 4]]) rect(c, Math.round(X + dx), Math.round(Y - up), 1, up, STRAW); } // straws of dead grass
  } };
}
/** For the sheet: a round piece of it, as wide as so many cells. */
export const drySample = (r: number): Pic => { const m = 40 * WIDE + 40; const l = new Set<Cell>(); for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (u * u + v * v <= r * r) l.add(m + v * WIDE + u); return dryPic(m, l, `sheet ${r}`); };

/* ---- the city's pile ---- */
/** How much of a good is to be seen in it. */
const few = (n: number): number => (n <= 3 ? n : Math.min(6, 3 + Math.ceil((n - 3) / 8)));
const coins = (n: number): number => (n <= 0 ? 0 : Math.min(5, 1 + Math.floor(n / 20)));
/** One small stack of gold. */
function stack(c: Ctx, x: number, y: number, h: number): void { for (let i = 0; i < h; i++) { rect(c, x - 3, y - 2 - i * 2, 7, 2, i % 2 ? GOLD : '#f0c75e'); rect(c, x - 3, y - 1 - i * 2, 7, 1, DEEP); } rect(c, x - 2, y - 2 - h * 2, 5, 1, SHINE); }
/** A mat of sticks on the bare ground with four white stones at its corners and a gold flag: no floor, no posts and no roof, so that it is never taken for the store of the people beside it. Goods lie on the left, tools behind them, gold in stacks on the right. */
export const pilePic = (holds: Goods, tools = 0): Pic => { const l = GOODS.filter((g) => g !== 'gold').flatMap((g) => Array<(typeof GOODS)[number]>(few(holds[g] ?? 0)).fill(g)).slice(0, 7); const n = coins(holds.gold ?? 0); const t = Math.min(3, tools); return { key: `trade/pile|${l.join('-')}|${n}|${t}`, w: 72, h: 72, ax: 36, ay: 52, draw: (c, x, y) => {
  poly(c, diamond(x + 1, y + 2, 50), PAL.shadow); poly(c, diamond(x, y + 1, 46), '#8c7340'); poly(c, diamond(x, y, 46), '#d8bd7c'); for (let i = -3; i <= 3; i++) for (let k = -9; k <= 9; k++) if ((k + i) % 3) rect(c, x + i * 3 + k, y + Math.round(i * 1.5) - (k >> 1), 1, 1, '#bb9c58');
  for (const [dx, dy] of [[-22, 0], [0, -11], [22, 0], [0, 12]]) { rect(c, x + dx - 2, y + dy - 2, 5, 4, '#b9b2a4'); rect(c, x + dx - 2, y + dy - 3, 4, 3, '#efe9dc'); }
  drawPennant(c, x + 1, y - 9, GOLD, true, 0, 28);
  for (let i = 0; i < t; i++) { const X = x - 7 + i * 4; rect(c, X, y - 17, 2, 13, PAL.woodDark); rect(c, X, y - 17, 1, 13, PAL.woodLight); rect(c, X - 2, y - 19, 6, 4, '#7d8290'); rect(c, X - 2, y - 19, 5, 1, '#c9cdd8'); }
  l.forEach((g, i) => drawGood(c, x - 13 + (i % 3) * 7 + (i > 2 ? 2 : 0), y + 1 + (i % 3) * 2 - Math.floor(i / 3) * 7, g)); const AT: readonly Pt[] = [[11, 1], [17, 1], [7, 5], [13, 6], [12, -4]]; [...AT.slice(0, n)].sort((a, b) => a[1] - b[1]).forEach(([dx, dy], i) => stack(c, x + dx, y + dy, n > 3 ? 4 - (i % 2) : 2 + (i % 2)));
} }; };

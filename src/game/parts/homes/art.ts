/* A house from its stakes to its smoke, the timber beside it, the little shelter, the town sign, whatever small is being put up, the barrel, and what tells from afar who slept badly, who has no bed and who went without water. Everything stands on its anchor and is drawn once. */
import { PAL, diamond, mulberry32, poly, rect, shade, type Ctx } from '../../../art.ts';
import { drawBeam, type PersonState } from '../../../art-people.ts';
import { drawHouse } from '../../../art-homes.ts';
import { drawGood } from '../../page/goods.ts';
import type { Built } from '../../building.ts';
import type { Good } from '../../types.ts';
import type { Pic, Shift } from '../../page/types.ts';

type Over = NonNullable<Shift['over']>;
const BOX = { w: 96, h: 124, ax: 48, ay: 92 } as const;
const line = (c: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, col: string): void => { const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) rect(c, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, w, col); };

/* ---- the house ---- */
const DOORS = ['#ef7f93', '#5fa8d3', '#e3b04b', '#7fb069'] as const; // by the first number of its look
export interface HouseLook { seed: number; lit: boolean; asleep: number; smoke: number; rough?: boolean } // asleep: how many are, up to 3: their boots stand by the door and the light is low, and nothing else of them is seen. smoke: a frame, 0 to 7, or -1 for none
/** Six puffs a sixth of the way apart: eight frames bring each to where the next one was. */
const state = (h: HouseLook) => ({ seed: (h.seed % 3) + 1, accent: DOORS[(h.seed >> 1) % 4], lit: h.lit ? (h.asleep ? 0.75 : 1) : 0, smoke: h.smoke < 0 ? undefined : 0.7, phase: Math.max(0, h.smoke) / 48 / 0.22 });
export const housePic = (h: HouseLook): Pic => ({ key: `homes/house|${h.seed % 24}|${h.lit ? 1 : 0}|${h.asleep}|${h.smoke}|${h.rough ? 'r' : ''}`, ...BOX, draw: (c, x, y) => { drawHouse(c, x, y, state(h)); if (h.rough) roughen(c, x, y); shoes(c, x, y, h.asleep); } });
/** Put up by somebody who had not built before: holes in the thatch, a patch, and a prop against the wall that leans. */
function roughen(c: Ctx, x: number, y: number): void {
  const dark = '#4a3a3c'; const straw = shade(PAL.thatch, 0.32);
  for (const [dx, dy, w] of [[-13, -35, 10], [1, -24, 8], [17, -24, 7]] as const) { // each a ragged hole down the slope, straw hanging over it and a rafter to be seen in it
    const lean = dx > 10 ? -1 : 1; for (let i = 0; i < w; i++) { const top = y + dy + Math.floor((i * lean) / 2) + (i % 3 === 1 ? 1 : 0); const h = i === 0 || i === w - 1 ? 2 : 5 - (i % 2); rect(c, x + dx + i, top, 1, h, dark); if (i % 2 === 0) rect(c, x + dx + i, top - 1, 1, 2, straw); if (i % 4 === 1) rect(c, x + dx + i, top + h, 1, 2, straw); }
    line(c, x + dx + 3, y + dy + 2, x + dx + 5, y + dy + 5, 1, PAL.wood);
  }
  poly(c, [[x - 23, y - 29], [x - 11, y - 23], [x - 11, y - 19], [x - 23, y - 25]], PAL.wood); line(c, x - 23, y - 29, x - 12, y - 24, 1, PAL.woodLight); // a board where the straw ran out
  poly(c, diamond(x + 34, y + 6, 10), PAL.shadow); line(c, x + 35, y + 5, x + 21, y - 14, 3, PAL.woodDark); line(c, x + 35, y + 5, x + 21, y - 14, 1, PAL.woodLight);
}
const HIDES = ['#9a4f2b', '#4a4468', '#c08a3e'] as const;
/** A pair of boots by the door for each bed that is taken. */
function shoes(c: Ctx, x: number, y: number, n: number): void {
  for (let i = 0; i < Math.min(3, n); i++) { const bx = x - 27 + i * 8, by = y + 11 + i * 4; rect(c, bx - 2, by, 9, 1, PAL.shadow); for (const d of [3, 0]) { const top = by - 6 - (d ? 1 : 0); rect(c, bx + d, top, 3, 6, HIDES[i]); rect(c, bx + d, top, 3, 1, shade(HIDES[i], 0.5)); rect(c, bx + d - 2, top + 4, 3, 2, HIDES[i]); rect(c, bx + d - 2, top + 6, 5, 1, PAL.ink); } }
}

/* ---- the site: twelve pieces, and each can be told from the one before ---- */
/** How far `drawHouse` is with so many pieces built. */
const BUILT = [0, 0, 0.15, 0.3, 0.3, 0.41, 0.46, 0.51, 0.58, 0.66, 0.79, 0.85] as const;
export const SITE_WORDS = ['stakes and a cord', 'the first two posts', 'four posts', 'the frame', 'battens on the rafters', 'thatch, the first rows', 'thatch, halfway', 'thatch, nearly closed', 'the roof is on', 'walls, woven low', 'walls, woven high', 'daubed, and still wet'] as const;
export const sitePic = (n: number, seed: number): Pic => ({ key: `homes/site|${n}|${seed % 24}`, ...BOX, draw: (c, x, y) => {
  drawHouse(c, x, y, { built: BUILT[n], seed: (seed % 3) + 1, accent: DOORS[(seed >> 1) % 4] });
  if (n === 1) for (const [dx, dy] of [[0, -11], [-22, 0]]) { poly(c, diamond(x + dx, y + dy, 12), PAL.till); rect(c, x + dx - 2, y + dy - 25, 5, 25, PAL.wood); rect(c, x + dx - 2, y + dy - 25, 2, 25, PAL.woodLight); rect(c, x + dx - 2, y + dy - 25, 5, 2, shade(PAL.woodLight, 0.3)); }
  if (n === 4) for (const f of [0.18, 0.4, 0.62, 0.84]) { line(c, Math.round(x - 28 + 14 * f), Math.round(y - 24 - 23 * f), Math.round(x + 14 * f), Math.round(y - 10 - 23 * f), 2, PAL.woodLight); line(c, Math.round(x + 14 * f), Math.round(y - 10 - 23 * f), Math.round(x + 28 - 14 * f), Math.round(y - 24 - 9 * f), 1, PAL.woodDark); }
} });
/** The timber beside it: a beam for each load. */
export const stackPic = (n: number): Pic => ({ key: `homes/stack|${n}`, w: 64, h: 48, ax: 28, ay: 32, draw: (c, x, y) => {
  if (!n) return; const wide = Math.min(4, n); poly(c, [[x - 15, y], [x + 4, y - 10], [x + 6 + wide * 5, y - 7 + wide * 2], [x - 12 + wide * 5, y + 3 + wide * 2]], PAL.shadow);
  for (let i = 0; i < n; i++) { const up = Math.floor(i / 4) * 5, k = i % 4; const a = x - 14 + k * 5 + (up ? 1 : 0), b = y - 3 + Math.floor(k * 2.5) - up; const col = (i * 5) % 3 ? PAL.wood : shade(PAL.wood, 0.1); poly(c, [[a, b - 1], [a + 18, b - 10], [a + 22, b - 8], [a + 4, b + 1]], PAL.woodLight); poly(c, [[a + 4, b + 1], [a + 22, b - 8], [a + 22, b - 4], [a + 4, b + 5]], shade(col, -0.18)); poly(c, [[a, b - 1], [a + 4, b + 1], [a + 4, b + 5], [a, b + 3]], '#f0dcae'); rect(c, a + 1, b + 1, 2, 2, PAL.woodDark); }
} });
/** Dust from the foot of it when a piece drops into its place, six frames. */
export const dustPic = (frame: number, great: boolean): Pic => ({ key: `homes/dust|${frame}|${great ? 1 : 0}`, w: 120, h: 64, ax: 60, ay: 44, draw: (c, x, y) => {
  const rng = mulberry32(5); const k = frame / 6; for (let i = 0; i < (great ? 26 : 14); i++) { const a = rng() * Math.PI * 2; const far = 26 + k * (12 + rng() * 10); const r = Math.max(1, Math.round((great ? 8 : 6) * (1 - k) * (0.6 + rng() * 0.6))); c.fillStyle = `rgba(246,236,214,${(0.8 * (1 - k)).toFixed(2)})`; c.fillRect(Math.round(x + Math.cos(a) * far - r / 2), Math.round(y + (Math.sin(a) * far) / 2 - k * 9 * rng() - r / 2), r, r); }
} });
/** Chips that fly while somebody is at it: beside the wall they work on, eight frames. */
export const chipsPic = (frame: number): Pic => ({ key: `homes/chips|${frame}`, w: 32, h: 32, ax: 16, ay: 24, draw: (c, x, y) => { for (let i = 0; i < 5; i++) { const t = ((frame + i * 3) % 8) / 8; const dx = (i - 2) * 5 * t, up = 14 * t * (1 - t) * 3; if (t > 0.05 && t < 0.95) rect(c, Math.round(x + dx), Math.round(y - 5 - up + t * 4), 2, 1, i % 2 ? '#f0dcae' : PAL.woodLight); } } });

/* ---- the barrel ---- */
export type Fill = 'dry' | 'low' | 'half' | 'full';
export const barrelPic = (fill: Fill): Pic => ({ key: `homes/barrel|${fill}`, w: 40, h: 40, ax: 20, ay: 32, draw: (c, x, y) => {
  poly(c, diamond(x + 1, y, 24), PAL.shadow); const hoop = '#5a5566'; const row = (dy: number, half: number): void => { rect(c, x - half, y + dy, half * 2, 1, PAL.wood); rect(c, x - half, y + dy, 3, 1, PAL.woodLight); rect(c, x + half - 3, y + dy, 3, 1, PAL.woodDark); };
  for (let d = 0; d < 18; d++) row(-d, d < 2 || d > 15 ? 7 : d < 5 || d > 12 ? 8 : 9); for (const d of [-4, 0, 4]) rect(c, x + d, y - 16, 1, 16, shade(PAL.wood, -0.18)); for (const d of [-4, -14]) { rect(c, x - 8, y + d, 16, 2, hoop); rect(c, x - 8, y + d, 5, 1, '#8b8798'); }
  poly(c, diamond(x, y - 18, 17), shade(PAL.woodLight, 0.25)); poly(c, diamond(x, y - 18, 13), '#3b2c33');
  if (fill !== 'dry') { const down = fill === 'full' ? 0 : fill === 'half' ? 1 : 2; poly(c, diamond(x, y - 18 + down, 13 - down * 3), PAL.water); rect(c, x - 3 + down, y - 19 + down, 5 - down, 1, PAL.waterFoam); }
  if (fill === 'full') { rect(c, x + 5, y - 17, 1, 5, PAL.waterLight); rect(c, x - 6, y - 15, 1, 3, PAL.waterLight); }
  if (fill === 'dry') { rect(c, x - 2, y - 13, 1, 9, '#3b2c33'); rect(c, x - 1, y - 9, 1, 4, '#3b2c33'); poly(c, [[x + 8, y + 3], [x + 15, y], [x + 16, y - 4], [x + 9, y - 3]], PAL.wood); rect(c, x + 8, y - 2, 2, 4, '#3b2c33'); } // split by the sun, and the dipper thrown down
  else { line(c, x + 3, y - 19, x + 8, y - 25, 1, PAL.woodDark); rect(c, x + 7, y - 26, 3, 2, PAL.woodLight); }
} });

/* ---- the little shelter ---- */
const STICK = '#a9794a'; const STICK_DARK = '#6d4a30'; const LEAF = '#7f9a4f'; const LEAF_DARK = '#5f7a3f'; const LEAF_LIGHT = '#a3b866';
/** A slope of sticks and leaves on two forked poles, open to the front, where two lie side by side. `k`: how much of it is up, 0 to 8. */
export function drawShelter(c: Ctx, x: number, y: number, k: number): void {
  const up = k >= 8; if (up || k > 4) poly(c, [[x - 24, y + 1], [x - 2, y - 9], [x + 30, y + 1], [x + 8, y + 9]], PAL.shadow); else poly(c, diamond(x, y + 1, 36), 'rgba(65,58,85,0.14)');
  if (up) poly(c, [[x - 19, y], [x + 3, y - 8], [x + 24, y], [x + 4, y + 7]], '#8a7350'); // dry leaves to lie on
  const pole = (px: number, h: number): void => { rect(c, px, y - h, 2, h, STICK_DARK); rect(c, px, y - h, 1, h, STICK); rect(c, px - 1, y - h - 2, 1, 3, STICK); rect(c, px + 2, y - h - 2, 1, 3, STICK_DARK); };
  if (k >= 1) pole(x - 18, 19); if (k >= 2) pole(x + 20, 19); if (k >= 3) { line(c, x - 21, y - 20, x + 23, y - 20, 2, STICK_DARK); line(c, x - 21, y - 21, x + 23, y - 21, 1, STICK); }
  const ribs = up ? 9 : k <= 3 ? 0 : (k - 3) * 2; for (let i = 0; i < ribs; i++) { const a = x - 18 + i * 5; line(c, a, y - 20, a + 3, y - 6, 1, i % 2 ? STICK : STICK_DARK); } // they lean back from the ridge to the ground behind
  if (!up) return; for (let row = 0; row < 5; row++) for (let i = 0; i < 12; i++) { const a = x - 21 + i * 4 + (row % 2) * 2 + (row >> 1); const b = y - 22 + row * 3; rect(c, a, b, 4, 3, (i + row) % 3 ? LEAF : LEAF_DARK); if ((i * 3 + row) % 4 === 0) rect(c, a + 1, b, 2, 1, LEAF_LIGHT); if (row === 4 && i % 2) rect(c, a + 1, b + 3, 1, 2, LEAF_DARK); }
  rect(c, x - 22, y - 23, 48, 1, STICK); for (const a of [-20, -3, 15]) { rect(c, x + a, y - 26, 1, 4, STICK_DARK); rect(c, x + a + 2, y - 25, 1, 3, STICK); }
}
export const shelterPic = (): Pic => ({ key: 'homes/shelter|8', w: 72, h: 48, ax: 34, ay: 34, draw: (c, x, y) => drawShelter(c, x, y, 8) });

/* ---- the town sign ---- */
const ROPE = '#d9c08a';
/** Two posts and a wide board between them: the page writes the name over it. `named`: a board with nothing on it yet hangs crooked. */
export const signPic = (named: boolean): Pic => ({ key: `homes/sign|${named ? 1 : 0}`, w: 64, h: 48, ax: 32, ay: 38, draw: (c, x, y) => {
  poly(c, diamond(x + 2, y, 40), PAL.shadow); for (const d of [-18, 15]) { rect(c, x + d, y - 30, 4, 31, PAL.wood); rect(c, x + d, y - 30, 1, 31, PAL.woodLight); rect(c, x + d + 3, y - 30, 1, 31, PAL.woodDark); rect(c, x + d - 1, y - 31, 6, 2, PAL.woodDark); }
  for (let i = 0; i < 40; i++) { const b = y - 26 + (named ? 0 : Math.floor(i / 10)); rect(c, x - 19 + i, b, 1, 12, i === 0 || i === 39 ? PAL.woodDark : PAL.woodLight); rect(c, x - 19 + i, b, 1, 1, shade(PAL.woodLight, 0.35)); rect(c, x - 19 + i, b + 11, 1, 1, PAL.woodDark); if (i % 7 < 4) rect(c, x - 19 + i, b + 7, 1, 1, PAL.wood); }
  for (const d of [-14, 13]) rect(c, x + d, y - 29, 1, 3 + (named || d < 0 ? 0 : 3), ROPE); if (named) for (const [d, w] of [[-13, 6], [-5, 9], [6, 7]] as const) rect(c, x + d, y - 21, w, 2, PAL.woodDark);
} });

/* ---- something small, half made ---- */
/** `k`: how many of its `n` pieces are in. A stake and a cord first, and each stage grows out of the one before. */
/** A forge: a stone hearth with a hood, and a block of stone with iron on it before it. `iron`, `wood`: what lies there, 0 to 3. */
export interface ForgeLook { iron: number; wood: number; lit: boolean }
export const forgePic = ({ iron, wood, lit }: ForgeLook): Pic => ({ key: `homes/forge|${iron}|${wood}|${lit ? 1 : 0}`, w: 64, h: 56, ax: 30, ay: 42, draw: (c, x, y) => forge(c, x, y, 12, { iron, wood, lit }) });
/** The first `k` of its twelve stones. */
function forge(c: Ctx, x: number, y: number, k: number, { iron, wood, lit }: ForgeLook = { iron: 0, wood: 0, lit: false }): void {
  poly(c, diamond(x + 1, y + 2, 42), PAL.shadow); const stone = (dx: number, dy: number, w: number, h: number, light: boolean): void => { rect(c, x + dx, y + dy, w, h, light ? PAL.stoneLight : PAL.stone); rect(c, x + dx, y + dy + h - 1, w, 1, PAL.stoneDark); rect(c, x + dx + w - 1, y + dy, 1, h, PAL.stoneDark); };
  const rows: readonly [number, number, number, number][] = [[-15, -5, 10, 6], [-5, -4, 9, 6], [4, -5, 9, 6], [-14, -11, 9, 6], [-5, -10, 8, 6], [3, -11, 9, 6], [-15, -22, 5, 11], [8, -22, 5, 11], [-14, -28, 13, 6], [-1, -28, 13, 6], [-8, -34, 14, 6], [-4, -39, 7, 5]];
  if (k > 7) rect(c, x - 11, y - 23, 20, 13, '#3a2f35'); rows.slice(0, k).forEach(([dx, dy, w, h], i) => stone(dx, dy, w, h, i % 3 === 0)); if (k < 12) return;
  rect(c, x - 10, y - 13, 18, 2, lit ? '#f29a3c' : '#6b4a44'); if (lit) { rect(c, x - 8, y - 17, 14, 4, '#e0563a'); rect(c, x - 6, y - 19, 4, 5, '#f29a3c'); rect(c, x + 1, y - 20, 4, 6, '#f29a3c'); rect(c, x - 5, y - 16, 3, 3, '#ffe9a0'); rect(c, x + 2, y - 17, 2, 4, '#ffe9a0'); rect(c, x - 13, y - 5, 24, 1, '#f2b26a'); }
  /* the block to strike on, with what lies on it */ rect(c, x + 15, y - 1, 9, 6, PAL.woodDark); rect(c, x + 15, y - 1, 3, 6, PAL.wood); rect(c, x + 12, y - 6, 15, 4, '#5a5f70'); rect(c, x + 12, y - 6, 15, 1, '#a9aebc'); rect(c, x + 16, y - 2, 7, 1, '#3f4350'); if (lit) rect(c, x + 17, y - 7, 6, 1, '#f29a3c');
  for (let i = 0; i < wood; i++) { rect(c, x - 26, y + 1 - i * 3, 13, 3, i % 2 ? PAL.woodLight : PAL.wood); rect(c, x - 26, y + 1 - i * 3, 2, 3, '#f0dcae'); rect(c, x - 26, y + 3 - i * 3, 13, 1, PAL.woodDark); }
  for (let i = 0; i < iron; i++) { const dx = [-8, 1, -4][i], dy = i === 2 ? 1 : 4; rect(c, x + dx, y + dy, 8, 4, '#676579'); rect(c, x + dx, y + dy, 8, 1, '#a7a7bb'); rect(c, x + dx + 2, y + dy + 1, 3, 1, '#b4562c'); }
}
export const smallSitePic = (what: Exclude<Built, 'house'>, k: number, n: number): Pic => ({ key: `homes/small|${what}|${k}`, w: 72, h: 52, ax: 34, ay: 38, draw: (c, x, y) => {
  const at = k / n; const wide = what === 'store' || what === 'cart' || what === 'shelter' ? 44 : 28; const l = diamond(x, y, wide); for (let i = 0; i < 4 && k < n; i++) { const [ax, ay] = l[i], [bx, by] = l[(i + 1) % 4]; for (let q = 0; q < 8; q += 2) rect(c, Math.round(ax + ((bx - ax) * q) / 8), Math.round(ay + ((by - ay) * q) / 8), 2, 1, '#fdf8ee'); rect(c, Math.round(ax), Math.round(ay) - 4, 2, 5, PAL.wood); rect(c, Math.round(ax), Math.round(ay) - 4, 2, 1, PAL.woodLight); }
  if (what === 'shelter') return drawShelter(c, x, y, k); if (!k && what !== 'fire') return;
  if (what === 'basket') { poly(c, diamond(x, y + 1, 22), PAL.shadow); const high = 1 + Math.round(at * 10); for (let i = 0; i < 7; i++) rect(c, x - 9 + i * 3, y - 11 - (i % 2), 1, 11, STICK_DARK); for (let b = 0; b < high; b++) { const half = 7 + Math.floor(b / 3); for (let i = -half; i <= half; i++) rect(c, x + i, y - b, 1, 1, (i + b * 2 + 40) % 4 < 2 ? ROPE : STICK); } return; }
  if (what === 'store') { poly(c, diamond(x + 1, y + 2, 44), PAL.shadow); const logs = Math.min(5, k); for (let i = 0; i < logs; i++) { const d = (i - 2) * 4; poly(c, [[x + d - 10, y + d / 2 + 5], [x + d + 10, y + d / 2 - 5], [x + d + 14, y + d / 2 - 3], [x + d - 6, y + d / 2 + 7]], i % 2 ? PAL.woodLight : PAL.wood); } const posts = [[0, -9], [-18, 0], [18, 0], [0, 10]]; posts.slice(0, Math.max(0, k - 5)).forEach(([dx, dy]) => { rect(c, x + dx - 1, y + dy - 7, 3, 8, PAL.woodDark); rect(c, x + dx - 1, y + dy - 7, 1, 8, PAL.woodLight); }); return; }
  if (what === 'barrel') { poly(c, diamond(x + 1, y, 22), PAL.shadow); const staves = Math.round(at * 6); poly(c, diamond(x, y - 1, 15), PAL.woodDark); for (let i = 0; i < staves; i++) { rect(c, x - 9 + i * 3, y - 16 + (i % 2), 2, 15, i % 2 ? PAL.wood : PAL.woodLight); } rect(c, x - 9, y - 5, staves * 3, 2, '#5a5566'); return; }
  if (what === 'forge') return forge(c, x, y, k);
  if (what === 'sign') { poly(c, diamond(x, y, 30), PAL.shadow); for (const d of [-18, 15]) { rect(c, x + d, y - 30, 4, 31, PAL.wood); rect(c, x + d, y - 30, 1, 31, PAL.woodLight); } return; }
  if (what === 'fire') { poly(c, diamond(x, y + 1, 26), PAL.shadow); poly(c, diamond(x, y, 24), PAL.tillDark); for (const [dx, dy] of [[-10, 0], [-6, -4], [0, -6], [6, -4], [10, 0], [6, 4], [0, 6], [-6, 4]]) { rect(c, x + dx - 2, y + dy - 2, 5, 3, PAL.stoneDark); rect(c, x + dx - 2, y + dy - 3, 4, 2, PAL.stone); rect(c, x + dx - 1, y + dy - 3, 2, 1, PAL.stoneLight); } const sticks = [[-8, 2, 1, -13], [8, 2, -1, -13], [-3, 4, 2, -14], [5, 3, 0, -15]] as const; sticks.slice(0, k).forEach(([x0, y0, x1, y1], i) => { line(c, x + x0, y + y0, x + x1, y + y1, 2, STICK_DARK); line(c, x + x0, y + y0 - 1, x + x1, y + y1 - 1, 1, i % 2 ? PAL.woodLight : STICK); }); return; } // a ring of stones, and the sticks leant together in it
  /* a cart: the floor, then its wheels, then the sides and the pole to pull it by */
  poly(c, diamond(x, y + 2, 40), PAL.shadow); const boards = Math.min(5, k); const lift = k > 7 ? 7 : 2; for (let i = 0; i < boards; i++) { const d = (i - 2) * 4; poly(c, [[x + d - 10, y + d / 2 + 5 - lift], [x + d + 10, y + d / 2 - 5 - lift], [x + d + 14, y + d / 2 - 3 - lift], [x + d - 6, y + d / 2 + 7 - lift]], i % 2 ? PAL.woodLight : PAL.wood); }
  for (const [d, on] of [[-11, k > 5], [12, k > 7]] as const) if (on) for (let r = -5; r <= 5; r++) { const w = Math.round(Math.sqrt(30 - r * r)); rect(c, x + d - w, y + 2 + r, w * 2, 1, Math.abs(r) > 3 ? PAL.woodDark : PAL.wood); if (Math.abs(r) < 2) rect(c, x + d - 1, y + 2 + r, 2, 1, PAL.woodDark); }
  if (k > 10) { rect(c, x - 16, y - 13, 1, 8, PAL.woodDark); rect(c, x + 16, y - 13, 1, 8, PAL.woodDark); line(c, x - 16, y - 12, x + 1, y - 3, 1, PAL.woodLight); line(c, x + 1, y - 3, x + 16, y - 12, 1, PAL.wood); } if (k > 13) line(c, x + 14, y - 3, x + 32, y + 4, 2, PAL.woodDark);
} });
/** The sticks for it, in a bundle that grows. */
export const sticksPic = (n: number): Pic => ({ key: `homes/sticks|${Math.min(8, n)}`, w: 40, h: 24, ax: 20, ay: 16, draw: (c, x, y) => { if (!n) return; poly(c, diamond(x, y, 24), PAL.shadow); for (let i = 0; i < Math.min(8, n); i++) line(c, x - 11 + (i % 3), y - 1 - Math.floor(i / 3) * 2 + (i % 3), x + 9 + (i % 3), y - 5 - Math.floor(i / 3) * 2 + (i % 3), 1, i % 2 ? STICK : STICK_DARK); } });

/* ---- where somebody lies ---- */
/* ---- where somebody lies ---- */
export const matPic = (right: boolean): Pic => ({ key: `homes/mat|${right ? 1 : 0}`, w: 48, h: 24, ax: 24, ay: 14, draw: (c, x, y) => { rect(c, x - 19, y + 2, 39, 2, PAL.shadow); for (const [dy, col] of [[-5, '#e3cb98'], [-4, '#cdb079'], [2, '#a08650']] as const) rect(c, x - 19, y + dy, 38, dy === -4 ? 6 : 1, col); for (let i = 0; i < 6; i++) rect(c, x + (right ? -15 + i * 6 : 14 - i * 6), y - 4, 1, 6, '#b89a63'); } });

/* ---- on somebody ---- */
const MAT = '#cdb079'; const RIM = '#a08650'; const WIND = '#7a6134'; const CORD = '#5c3a28';
const turned = (x: number, s: PersonState) => (c: Ctx, dx: number, y: number, w: number, h: number, col: string): void => rect(c, (s.faceRight ?? true) ? x + dx : x - dx - w + 1, y, w, h, col);
const bent = (s: PersonState): number => (s.act === 'tired' ? 1 : 0);
/** Their bed, rolled up on their back: they have nowhere to put it. */
const roll = (high: boolean): Over => ({ key: high ? 'roll-high' : 'roll', draw: (c, x, y, s) => {
  if (s.act === 'sleep' || s.act === 'down') return; const v = s.act ? 'side' : s.view ?? 'side'; const r = turned(x, s);
  const end = (put: (dx: number, dy: number, w: number, h: number, col: string) => void): void => { put(2, 0, 4, 8, RIM); put(1, 1, 6, 6, RIM); put(0, 2, 8, 4, RIM); put(2, 1, 4, 6, MAT); put(1, 2, 6, 4, MAT); put(2, 2, 4, 1, WIND); put(5, 2, 1, 4, WIND); put(2, 5, 4, 1, WIND); put(2, 4, 1, 1, WIND); put(3, 3, 1, 1, WIND); }; // wound up, seen from its end
  if (s.act === 'sit') y += 7; if (high) y -= bent(s) ? 8 : 9; if (v === 'side') { const dx = bent(s) ? -10 : -11, top = y - (bent(s) ? 19 : 18); end((a, b, w, h, col) => r(c, dx + a, top + b, w, h, col)); if (high) return; r(c, dx + 7, top, 3, 1, CORD); r(c, dx + 9, top + 1, 2, 1, CORD); r(c, dx + 11, top + 2, 1, 3, CORD); return; }
  if (v === 'back') { rect(c, x - 10, y - 17, 20, 7, MAT); rect(c, x - 10, y - 18, 20, 1, '#e3cb98'); rect(c, x - 10, y - 11, 20, 1, RIM); rect(c, x - 9, y - 14, 18, 1, WIND); if (!high) for (const d of [-6, 4]) rect(c, x + d, y - 19, 2, 9, CORD); return; }
  for (const d of [-10, 6]) { rect(c, x + d, y - 16, 4, 6, RIM); rect(c, x + d, y - 15, 4, 4, MAT); rect(c, x + d + 1, y - 14, 2, 2, WIND); } if (!high) for (const d of [-4, 3]) rect(c, x + d, y - 17, 1, 5, CORD);
} });
/** On their back by its cord, or on top of a backpack. */
export const ROLL = roll(false); export const ROLL_HIGH = roll(true);
/** An empty pail, upside down at the end of their arm. */
export const PAIL: Over = { key: 'pail', draw: (c, x, y, s) => {
  const r = turned(x, s); const low = s.act === 'sleep' || s.act === 'sit'; if (low) { r(c, 20, y - 6, 7, 6, PAL.wood); r(c, 20, y - 6, 7, 1, PAL.woodLight); r(c, 26, y - 5, 2, 4, '#3b2c33'); return; } // on its side by their head
  /* held out on its side, so that everybody sees into it: dark, and a last drop at the rim */
  r(c, 5, y - 13, 8, 1, PAL.woodDark); r(c, 4, y - 12, 10, 8, PAL.wood); r(c, 4, y - 12, 2, 8, PAL.woodDark); r(c, 6, y - 12, 8, 1, PAL.woodLight); r(c, 9, y - 11, 5, 6, '#2b2028'); r(c, 13, y - 12, 1, 8, PAL.woodLight); r(c, 14, y - 3, 1, 2, PAL.waterFoam);
} };
/** The pail hung from the belt while the arms hold something. */
export const PAIL_HUNG: Over = { key: 'pail-hung', draw: (c, x, y, s) => PAIL.draw(c, x, y - 2, { ...s, faceRight: !(s.faceRight ?? true) }) };
/** What a tired back is bent under: the page's own loads are for a straight one. */
export const burden = (what: 'wood' | 'pack', n: number): Over => ({ key: `bent:${what}${Math.min(2, n)}`, draw: (c, x, y, s) => { const way = (s.faceRight ?? true) ? 1 : -1; if (what === 'pack') { const r = turned(x, s); r(c, -9, y - 19, 8, 9, '#8a5f3f'); r(c, -9, y - 19, 8, 1, '#c99f74'); r(c, -9, y - 15, 8, 1, '#6d4a30'); return; } for (let i = 0; i < Math.min(2, n); i++) drawBeam(c, x - way * 14, y - 13 - i * 4, x + way * 8, y - 19 - i * 4, 4); } });
/** Two pails at the water's edge, one going under and coming up full. */
export const DIPPING: Over = { key: 'dip', draw: (c, x, y, s) => { const way = (s.faceRight ?? true) ? 1 : -1; const up = (s.phase ?? 0) >= 0.5; drawGood(c, x - way * 10, y + 2, 'water'); if (up) drawGood(c, x + way * 9, y - 1, 'water'); else { rect(c, x + way * 9 - 5, y - 3, 10, 4, PAL.wood); rect(c, x + way * 9 - 5, y - 4, 10, 1, PAL.woodLight); rect(c, x + way * 9 - 7, y + 1, 14, 1, PAL.waterFoam); } line(c, x + way * 7, y - 8, x + way * 9, y - 5, 1, PAL.woodDark); } };
/** What somebody holds before them, one load beside the other. */
export const inArms = (what: Good, n: number): Over => ({ key: `hold:${what}${Math.min(2, n)}`, draw: (c, x, y, s) => { const way = (s.faceRight ?? true) ? 1 : -1; const front = s.view === 'front' || s.view === 'back'; if (s.view === 'back') return; const at = y - (bent(s) ? 3 : 6); if (n > 1) drawGood(c, x + (front ? -6 : way * 2), at, what); drawGood(c, x + (front ? (n > 1 ? 6 : 0) : way * 9), at, what); } });
/** One over another in the same picture. */
export const both = (a: Over | undefined, b: Over | undefined): Over | undefined => (a && b ? { key: `${a.key}+${b.key}`, draw: (c, x, y, s) => { a.draw(c, x, y, s); b.draw(c, x, y, s); } } : a ?? b);

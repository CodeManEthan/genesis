/* A post and its light, moths, cold, smoke of peat, and a torch seen from far off. Everything stands on its anchor and is drawn once. */
import { PAL, diamond, poly, rect, type Ctx } from '../../../art.ts';
import { FLAME, drawBeam, drawFlame } from '../../../art-people.ts';
import { drawPostLight } from '../../../art-first.ts';
import type { Pic } from '../../page/types.ts';

const IRON = '#4b4658'; const EDGE = '#77717c';
export type PostState = 'high' | 'low' | 'cold' | 'empty' | 'oil' | 'oil-out';

/* ---- a post ---- */
/** A post as tall as somebody and a half, with a basket of iron bands on it. `cold`: black ends and ash; `empty`: nothing has burnt in it since the last light was cold. */
export function drawBasket(c: Ctx, x: number, y: number, state: 'high' | 'low' | 'cold' | 'empty', frame: number, part: 'all' | 'shine'): void {
  const hot = state === 'high' || state === 'low';
  if (part === 'all') {
    poly(c, diamond(x + 1, y + 1, 16), PAL.shadow); rect(c, x - 3, y - 2, 7, 3, PAL.stoneDark); rect(c, x - 2, y - 3, 5, 1, PAL.stone); // stones about its foot
    rect(c, x - 1, y - 25, 3, 23, PAL.wood); rect(c, x + 1, y - 25, 1, 23, PAL.woodDark); rect(c, x - 1, y - 14, 3, 1, IRON);
    rect(c, x - 4, y - 26, 9, 2, IRON); rect(c, x - 6, y - 33, 13, 2, IRON); rect(c, x - 6, y - 33, 13, 1, EDGE); // the floor of the basket, and its rim
    if (state !== 'empty') { drawBeam(c, x - 5, y - 28, x + 4, y - 34, 2, hot ? PAL.wood : '#3a3040', hot ? PAL.woodDark : '#2a2333'); drawBeam(c, x + 5, y - 28, x - 4, y - 34, 2, hot ? PAL.woodDark : '#2a2333', '#2a2333'); if (!hot) rect(c, x - 3, y - 28, 7, 2, '#c9c5cc'); }
    for (const [dx, foot] of [[-6, -4], [-2, -2], [2, 2], [6, 4]] as const) { rect(c, x + dx, y - 32, 1, 3, IRON); rect(c, x + foot, y - 29, 1, 4, IRON); }
  }
  if (!hot) return;
  const k = frame / 4; if (state === 'high') { drawFlame(c, x - 3, y - 29, 9, k + 0.25); drawFlame(c, x + 4, y - 29, 9, k + 0.6); drawFlame(c, x, y - 29, 15, k); } else { rect(c, x - 3, y - 29, 7, 2, FLAME.deep); drawFlame(c, x, y - 29, 7, k); }
  for (const [dx, foot] of [[-6, -4], [-2, -2], [2, 2], [6, 4]] as const) { rect(c, x + dx, y - 32, 1, 3, IRON); rect(c, x + foot, y - 29, 1, 4, IRON); } // the bands stay dark before the flame
}
export const postPic = (state: PostState, frame: number, shine: boolean): Pic => {
  const still = state === 'cold' || state === 'empty' || state === 'oil' || state === 'oil-out';
  return { key: `night/post|${state}|${still ? 0 : frame}|${shine ? 1 : 0}`, w: 32, h: 64, ax: 16, ay: 54, draw: (c, x, y) => { if (state === 'oil' || state === 'oil-out') drawPostLight(c, x, y, state === 'oil' ? 1 : 0, false, shine ? 'shine' : 'all'); else drawBasket(c, x, y, state, frame, shine ? 'shine' : 'all'); } };
};
/** Two or three moths that go round a lamp. Sixteen pictures, and the last goes into the first. */
export const mothPic = (frame: number, seed: number): Pic => ({ key: `night/moth|${frame}|${seed % 3}`, w: 48, h: 40, ax: 24, ay: 20, draw: (c, x, y) => {
  for (let i = 0; i < 2 + (seed % 2); i++) { const a = ((frame / 16) * (i % 2 ? -1 : 1) + i * 0.37 + (seed % 3) * 0.2) * Math.PI * 2; const mx = x + Math.round(Math.cos(a) * (9 + i * 3)), my = y + Math.round(Math.sin(a * 2 + i) * 4 + Math.sin(a) * 4); rect(c, mx, my, 1, 2, '#fff6d8'); if ((frame + i) % 2) { rect(c, mx - 1, my, 1, 1, '#e8dcc0'); rect(c, mx + 1, my, 1, 1, '#e8dcc0'); } else { rect(c, mx - 2, my - 1, 2, 1, '#e8dcc0'); rect(c, mx + 1, my - 1, 2, 1, '#e8dcc0'); } }
} });

/* ---- cold ---- */
/** Breath that can be seen, and drops that fall off a hem: over somebody wet in the dark and away from any fire. Their picture itself moves a pixel to and fro. */
export const coldPic = (frame: number, right: boolean): Pic => ({ key: `night/cold|${frame}|${right ? 1 : 0}`, w: 48, h: 48, ax: 24, ay: 40, draw: (c, x, y) => {
  const way = right ? 1 : -1; const put = (dx: number, dy: number, w: number, h: number, col: string): void => rect(c, way > 0 ? x + dx : x - dx - w + 1, y + dy, w, h, col);
  const f = frame % 8; if (f < 6) { const up = f >> 1; put(6 + f, -20 - up, 2 + (f >> 1), 2, f < 3 ? '#dfeaf6' : '#a9bdd6'); if (f > 1) put(8 + f, -22 - up, 2, 1, '#a9bdd6'); }
  for (const [dx, off] of [[-4, 0], [3, 3], [0, 6]] as const) { const d = (frame + off) % 8; if (d < 5) rect(c, x + dx, y - 7 + d + (d > 2 ? 1 : 0), 1, d > 1 ? 2 : 1, '#9fd4f5'); else if (d === 5) rect(c, x + dx - 1, y, 3, 1, '#cfeaff'); }
} });

/* ---- fires ---- */
/** Peat gives more smoke than wood, thick and blue, and it leans. */
export const smokePic = (frame: number): Pic => ({ key: `night/peat|${frame}`, w: 56, h: 88, ax: 20, ay: 80, draw: (c, x, y) => {
  for (let i = 4; i >= 0; i--) { const k = (i + frame / 8) / 5; const r = 3 + Math.round(k * 5); const px = x + Math.round(k * k * 18 + Math.sin(k * 7) * 2), py = y - 20 - Math.round(k * 46); c.save(); c.globalAlpha *= k < 0.12 ? k * 6 : 0.75 * (1 - k); for (const [dx, dy, w, h] of [[-r, -r + 2, r * 2, r * 2 - 4], [-r + 2, -r, r * 2 - 4, r * 2]] as const) rect(c, px + dx, py + dy, w, h, i % 2 ? '#7f93b8' : '#93a5c6'); c.restore(); }
} });
/** A flame as it is seen from the other end of the valley: a little of it, and light all about. `large` for a fire. */
export const farPic = (frame: number, large: boolean): Pic => ({ key: `night/far|${frame}|${large ? 1 : 0}`, w: 112, h: 88, ax: 56, ay: 56, draw: (c, x, y) => {
  const k = large ? 1.35 : 1; c.save(); for (const [r, a] of [[76, 0.03], [70, 0.03], [63, 0.035], [56, 0.04], [49, 0.045], [42, 0.05], [35, 0.055], [28, 0.06], [21, 0.07], [14, 0.08]] as const) { c.globalAlpha *= a; for (let j = -Math.floor((r * k) / 4); j <= (r * k) / 4; j++) { const w = Math.round(((r * k) / 2) * Math.sqrt(1 - (j / ((r * k) / 4 + 0.5)) ** 2)); rect(c, x - w, y - 6 + j, w * 2, 1, '#ffb066'); } c.globalAlpha /= a; } c.restore();
  const w = large ? 8 : 6; const h = (large ? 17 : 13) + (frame % 2 ? 2 : 0); rect(c, x - w / 2, y - h, w, h, FLAME.mid); rect(c, x - w / 2 + 1 + (frame % 2), y - h - 3, w - 3, 3, FLAME.deep); rect(c, x - 2, y - h + 5, 4, h - 6, FLAME.heart);
} });

/* What somebody is good at, as it can be seen: an apron, then the hat too, the tool while they are at it, and what only a master makes. Everything stands on its anchor and is drawn once. */
import { PAL, diamond, poly, rect, shade, type Ctx } from '../../../art.ts';
import type { PersonState } from '../../../art-people.ts';
import { drawHouse } from '../../../art-homes.ts';
import type { Pic, Shift } from '../../page/types.ts';
import type { Job, Level } from '../../types.ts';

type Over = NonNullable<Shift['over']>;
export const COLOUR: Record<Job, string> = { forager: '#6f9a4a', hunter: '#8a4f2f', fisher: '#3f78a8', builder: '#c98a2e' };
const line = (c: Ctx, x0: number, y0: number, x1: number, y1: number, col: string, w = 1): void => { const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) rect(c, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, w, col); };
const turned = (x: number, s: PersonState) => (c: Ctx, dx: number, y: number, w: number, h: number, col: string): void => rect(c, (s.faceRight ?? true) ? x + dx : x - dx - w + 1, y, w, h, col);
const LINEN = '#f3e6c8'; const CORD = '#5c3a28';

/* ---- on somebody ---- */
/** What is on the front of the apron, or on the band of the hat: a leaf, a claw, a fish, a square. */
function sign(c: Ctx, x: number, y: number, job: Job): void {
  const k = COLOUR[job]; if (job === 'forager') { rect(c, x, y, 2, 3, k); rect(c, x + 1, y - 1, 2, 2, shade(k, 0.25)); } else if (job === 'hunter') for (const d of [0, 2]) rect(c, x + d, y - 1, 1, 4, k); else if (job === 'fisher') { rect(c, x, y, 3, 2, k); rect(c, x + 3, y - 1, 1, 4, k); } else { rect(c, x, y - 1, 1, 4, k); rect(c, x, y + 2, 3, 1, k); }
}
/** Good: an apron in the colour of the trade. A master: the hat too, with a feather. */
export const trade = (job: Job, level: Level): Over => ({ key: `trade:${job}${level}`, draw: (c, x, y, s) => {
  if (!level || s.act === 'sleep' || s.act === 'down' || s.act === 'hurt') return; const k = COLOUR[job]; const v = s.act ? 'side' : s.view ?? 'side'; const r = turned(x, s); const dy = s.act === 'sit' ? 7 : 0;
  if (!s.act) { // bent over their work the apron is under their arms
    if (v === 'back') { rect(c, x - 5, y - 11, 10, 1, k); rect(c, x - 1, y - 11, 2, 5, k); } else if (v === 'front') { rect(c, x - 4, y - 12, 8, 8, LINEN); rect(c, x - 5, y - 12, 10, 2, k); rect(c, x - 4, y - 5, 8, 1, k); sign(c, x - 1, y - 8, job); }
    else { r(c, 0, y - 12, 5, 8, LINEN); r(c, -5, y - 12, 10, 2, k); r(c, 0, y - 5, 5, 1, k); sign(c, (s.faceRight ?? true) ? x + 1 : x - 4, y - 8, job); }
  }
  if (level === 2 && (!s.act || s.act === 'sit' || s.act === 'warm' || s.act === 'talk')) { const top = y - 24 + dy; rect(c, x - 7, top + 4, 14, 2, shade(k, -0.25)); rect(c, x - 5, top, 10, 4, k); rect(c, x - 5, top, 10, 1, shade(k, 0.3)); rect(c, x - 5, top + 3, 10, 1, LINEN); r(c, -5, top - 4, 2, 5, '#f2c14e'); r(c, -4, top - 5, 1, 2, '#a8641c'); }
} });
/** A bow over the back. */
export const BOW: Over = { key: 'bow', draw: (c, x, y, s) => {
  if (s.act) return; const way = (s.faceRight ?? true) ? 1 : -1; const bx = x - way * 6; for (let i = 0; i < 20; i++) { const out = Math.round(5 * (1 - ((i - 9.5) / 9.5) ** 2)); rect(c, bx - way * out, y - 25 + i, 2, 1, i > 7 && i < 12 ? CORD : PAL.woodLight); } line(c, bx, y - 25, bx, y - 6, LINEN);
} };
/** Sitting by the water with a rod out over it. `n`: a frame of eight; in the last two something bites. */
export const ROD: Over = { key: 'rod', draw: (c, x, y, s) => { const way = (s.faceRight ?? true) ? 1 : -1; const bite = (s.phase ?? 0) > 0.8 ? 2 : 0; line(c, x + way * 6, y - 7, x + way * 22, y - 20 + bite, PAL.woodDark); line(c, x + way * 6, y - 8, x + way * 22, y - 21 + bite, PAL.woodLight); line(c, x + way * 22, y - 19 + bite, x + way * 24, y + 1, '#f0f4f8'); rect(c, x + way * 24 - 1, y + bite, 3, 2, '#c4304a'); rect(c, x + way * 24 - 4, y + 3, 9, 1, PAL.waterFoam); } };
/** A noose on a bent twig before their knees. */
export const NOOSE: Over = { key: 'noose', draw: (c, x, y, s) => { const way = (s.faceRight ?? true) ? 1 : -1; const at = x + way * 13; line(c, at + way * 5, y + 1, at + way * 3, y - 10, PAL.woodDark); line(c, at + way * 3, y - 10, at - way * 2, y - 11, PAL.woodLight); line(c, at - way * 2, y - 11, at - way * 2, y - 5, LINEN); for (const [dx, dy] of [[-4, -4], [-4, -2], [0, -4], [0, -2], [-3, -1], [-1, -1], [-2, -5]]) rect(c, at + way * dx, y + dy, 1, 1, LINEN); } };
/** A small bowl that steams, held out. */
export const BOWL: Over = { key: 'bowl', draw: (c, x, y, s) => { const r = turned(x, s); r(c, 9, y - 8, 8, 1, PAL.woodLight); r(c, 9, y - 7, 8, 2, PAL.wood); r(c, 10, y - 5, 6, 1, PAL.woodDark); r(c, 10, y - 9, 6, 1, '#7d9a50'); const up = Math.round((s.phase ?? 0) * 4); r(c, 11, y - 12 - up, 1, 2, '#fdf8ef'); r(c, 14, y - 14 - up, 1, 2, '#fdf8ef'); } };
export const both = (a: Over | undefined, b: Over | undefined): Over | undefined => (a && b ? { key: `${a.key}+${b.key}`, draw: (c, x, y, s) => { a.draw(c, x, y, s); b.draw(c, x, y, s); } } : a ?? b);

/* ---- fish and game ---- */
export type Much = 'none' | 'few' | 'many';
/** Where they stand to fish: a trodden spot, a forked stick, and fish drying on it for as many as there are. */
export const reachPic = (much: Much): Pic => ({ key: `jobs/reach|${much}`, w: 48, h: 44, ax: 24, ay: 34, draw: (c, x, y) => {
  poly(c, diamond(x, y, 28), shade(PAL.till, 0.12)); poly(c, diamond(x + 1, y, 18), PAL.till); for (const d of [-9, 8]) { rect(c, x + d, y - 15, 2, 15, PAL.wood); rect(c, x + d, y - 15, 1, 15, PAL.woodLight); rect(c, x + d - 1, y - 17, 1, 3, PAL.wood); rect(c, x + d + 2, y - 17, 1, 3, PAL.wood); } line(c, x - 9, y - 15, x + 9, y - 15, PAL.woodDark);
  for (let i = 0; i < (much === 'many' ? 3 : much === 'few' ? 1 : 0); i++) { const fx = x - 5 + i * 5; rect(c, fx, y - 14, 1, 2, LINEN); rect(c, fx - 1, y - 12, 3, 6, '#8fb3c9'); rect(c, fx - 1, y - 12, 1, 6, '#d5e6ee'); rect(c, fx - 1, y - 6, 1, 2, '#6b90a8'); rect(c, fx + 1, y - 6, 1, 2, '#6b90a8'); }
} });
/** A run through the trees: prints of small feet along a trodden line, droppings, and a hare sitting up while there is much. */
export const runPic = (much: Much): Pic => ({ key: `jobs/run|${much}`, w: 72, h: 48, ax: 36, ay: 34, draw: (c, x, y) => {
  poly(c, [[x - 30, y + 7], [x - 24, y + 3], [x + 28, y - 9], [x + 30, y - 5], [x - 22, y + 9]], shade(PAL.till, 0.1)); const dark = '#5b4031'; for (let i = 0; i < 6; i++) { const px = x - 24 + i * 9, py = y + 5 - i * 2; rect(c, px, py, 2, 2, dark); rect(c, px + 3, py - 2, 2, 2, dark); rect(c, px + 1, py - 1, 1, 1, dark); }
  if (much === 'none') return; const fur = '#b08a62'; const hare = (hx: number, hy: number): void => { rect(c, hx - 5, hy + 1, 11, 1, PAL.shadow); rect(c, hx - 4, hy - 6, 8, 7, fur); rect(c, hx - 4, hy - 6, 8, 1, shade(fur, 0.3)); rect(c, hx + 1, hy - 11, 5, 5, fur); rect(c, hx + 1, hy - 17, 2, 6, fur); rect(c, hx + 4, hy - 16, 1, 5, shade(fur, -0.2)); rect(c, hx + 4, hy - 9, 1, 1, PAL.ink); rect(c, hx - 6, hy - 3, 2, 3, '#fdf8ef'); };
  hare(x + 8, y - 8); if (much === 'many') hare(x - 13, y - 1);
} });

/* ---- what a master makes ---- */
const HULL = '#a8703f';
/** A boat, drawn up on the shore. `load`: what is in it, 0 to 4. */
export const boatPic = (load: number): Pic => ({ key: `jobs/boat|${load}`, w: 88, h: 52, ax: 44, ay: 34, draw: (c, x, y) => {
  poly(c, [[x - 34, y + 2], [x, y + 11], [x + 36, y + 1], [x, y - 6]], PAL.shadow); for (let i = 0; i < 9; i++) { const yy = y + 5 - i; rect(c, x - 20 - i - (i > 5 ? i - 5 : 0), yy, 41 + 2 * i + (i > 5 ? 2 * (i - 5) : 0), 1, i % 3 === 2 ? shade(HULL, -0.28) : i > 6 ? shade(HULL, 0.18) : HULL); }
  poly(c, [[x - 31, y - 4], [x - 20, y - 9], [x + 21, y - 9], [x + 32, y - 4], [x + 20, y - 3], [x - 20, y - 3]], '#5b3a2a'); rect(c, x - 34, y - 10, 4, 8, shade(HULL, 0.18)); rect(c, x + 31, y - 10, 4, 8, shade(HULL, -0.1)); for (const d of [-13, 6]) { rect(c, x + d, y - 8, 7, 5, PAL.woodLight); rect(c, x + d, y - 4, 7, 1, PAL.woodDark); }
  line(c, x - 24, y - 12, x + 14, y - 3, PAL.woodDark, 2); line(c, x - 24, y - 13, x + 14, y - 4, PAL.woodLight); rect(c, x - 29, y - 15, 7, 3, PAL.woodLight);
  for (let i = 0; i < load; i++) { const px = x - 6 + (i % 2) * 11, py = y - 7 - (i >> 1) * 6; rect(c, px, py - 5, 10, 6, '#cdb079'); rect(c, px, py - 5, 10, 1, '#e9d6b0'); rect(c, px + 4, py - 5, 1, 6, CORD); }
} });
/** The great net on its poles, a big fish or two in it at dawn. */
export const netPic = (): Pic => ({ key: 'jobs/net|0', w: 96, h: 64, ax: 48, ay: 44, draw: (c, x, y) => {
  for (const d of [-32, 30]) { rect(c, x + d - 2, y - 1, 7, 2, PAL.shadow); rect(c, x + d, y - 32, 3, 32, PAL.wood); rect(c, x + d, y - 32, 1, 32, PAL.woodLight); } const cord = '#efe4c4'; const sag = (d: number): number => Math.round(7 * (1 - (d / 30) ** 2));
  for (let d = -30; d <= 30; d++) { const s = sag(d); rect(c, x + d, y - 31 + s, 1, 2, cord); rect(c, x + d, y - 10 + s, 1, 1, cord); for (let k = 0; k < 20; k++) if ((d + 60 + k) % 6 === 0 || (d + 60 - k + 60) % 6 === 0) rect(c, x + d, y - 30 + s + k, 1, 1, shade(cord, -0.12)); }
  for (let i = -2; i <= 2; i++) { const s = sag(i * 12); rect(c, x + i * 12 - 1, y - 33 + s, 4, 4, '#c98a2e'); rect(c, x + i * 12 - 1, y - 9 + s, 3, 3, PAL.stone); }
} });
/** A well with a stone ring, a roof on two posts and a bucket on its rope. */
export const wellPic = (): Pic => ({ key: 'jobs/well|0', w: 64, h: 76, ax: 32, ay: 60, draw: (c, x, y) => {
  poly(c, diamond(x + 2, y + 2, 42), PAL.shadow); for (let i = 0; i < 12; i++) { const half = i < 2 ? 15 : 17; rect(c, x - half, y + 6 - i, half * 2, 1, i % 4 === 3 ? PAL.stoneDark : PAL.stone); } for (let r = 0; r < 3; r++) for (let k = -2; k <= 2; k++) rect(c, x + k * 7 + (r % 2 ? 3 : 0) - 1, y - 4 + r * 4, 1, 3, PAL.stoneDark); rect(c, x - 17, y - 5, 5, 11, PAL.stoneLight);
  poly(c, diamond(x, y - 6, 34), PAL.stoneLight); poly(c, diamond(x, y - 6, 24), '#33405f'); poly(c, diamond(x, y - 5, 14), PAL.water); for (const d of [-15, 13]) { rect(c, x + d, y - 38, 3, 33, PAL.wood); rect(c, x + d, y - 38, 1, 33, PAL.woodLight); }
  rect(c, x - 14, y - 29, 28, 2, PAL.woodDark); rect(c, x - 3, y - 30, 6, 4, PAL.woodLight); rect(c, x, y - 26, 1, 9, LINEN); rect(c, x - 3, y - 18, 7, 6, PAL.wood); rect(c, x - 3, y - 18, 7, 1, PAL.woodLight); rect(c, x - 3, y - 14, 7, 1, PAL.woodDark);
  poly(c, [[x - 22, y - 36], [x, y - 52], [x + 22, y - 36], [x + 18, y - 33], [x, y - 46], [x - 18, y - 33]], shade(PAL.thatch, -0.2)); poly(c, [[x - 22, y - 38], [x, y - 54], [x + 22, y - 38], [x, y - 34]], PAL.thatch); line(c, x - 21, y - 38, x, y - 53, shade(PAL.thatch, 0.3), 2);
} });
/** A long house: two gables under one ridge, a chimney each, shields over the door. `asleep`: how many are in it, 0 none, 1 some, 2 full. */
export const longPic = (lit: boolean, asleep: 0 | 1 | 2, smoke: number): Pic => ({ key: `jobs/longhouse|${lit ? 1 : 0}|${asleep}|${smoke}`, w: 140, h: 132, ax: 70, ay: 96, draw: (c, x, y) => {
  const o = { seed: 2, accent: '#c4304a', lit: lit ? (asleep ? 0.75 : 1) : 0, smoke: smoke < 0 ? undefined : 0.7, phase: Math.max(0, smoke) / 48 / 0.22 }; drawHouse(c, x + 18, y - 4, { ...o, smoke: undefined }); drawHouse(c, x - 18, y + 4, o);
  for (let i = 0; i < 4; i++) { const sx = x - 38 + i * 6, sy = y - 13 + i * 3; rect(c, sx, sy, 5, 5, ['#c4304a', '#3f78a8', '#c98a2e', '#6f9a4a'][i]); rect(c, sx + 1, sy - 1, 3, 7, ['#c4304a', '#3f78a8', '#c98a2e', '#6f9a4a'][i]); rect(c, sx + 2, sy + 2, 1, 1, LINEN); }
  for (let i = 0; i < asleep * 3; i++) { const bx = x - 40 + i * 6, by = y + 18 + i * 2; rect(c, bx, by - 5, 3, 5, '#6b4a34'); rect(c, bx - 2, by - 1, 5, 2, '#4b3325'); }
} });
/** A piece of work of a master's that is begun: a cloth on the ground with what belongs to it, and pegs all round. `k`: how far, 0 to 3. */
export const begunPic = (what: 'boat' | 'net' | 'well' | 'longhouse', k: number): Pic => ({ key: `jobs/begun|${what}|${k}`, w: 144, h: 96, ax: 72, ay: 60, draw: (c, x, y) => {
  if (what === 'boat') { for (let i = 0; i < 3 + k * 2; i++) { const d = -24 + i * 6; line(c, x + d, y + 3, x + d - 3, y - 5 - k, PAL.woodLight, 2); line(c, x + d, y + 3, x + d + 4, y - 4 - k, PAL.wood, 2); } rect(c, x - 28, y + 3, 57, 3, PAL.woodDark); rect(c, x - 28, y + 3, 57, 1, PAL.wood); return; }
  if (what === 'net') { for (const d of [-22, 20]) { rect(c, x + d, y - 22, 3, 22, PAL.wood); rect(c, x + d, y - 22, 1, 22, PAL.woodLight); } for (let i = 0; i < (k + 1) * 10; i += 4) for (let j = 0; j < 14; j += 4) { rect(c, x - 19 + i, y - 20 + j, 1, 4, '#efe4c4'); rect(c, x - 19 + i, y - 20 + j, 4, 1, '#efe4c4'); } return; }
  if (what === 'well') { poly(c, diamond(x, y, 40), PAL.till); poly(c, diamond(x, y + 1, 26), '#4a3a3c'); for (let i = 0; i <= k * 3; i++) { const a = (i / 10) * 6.28; rect(c, Math.round(x + Math.cos(a) * 17) - 3, Math.round(y + Math.sin(a) * 9) - 4, 7, 5, i % 2 ? PAL.stone : PAL.stoneLight); } return; }
  if (k) { // the walls go up all round, and the roof last
    poly(c, diamond(x, y + 4, 96), shade(PAL.till, 0.1)); const top = y - [0, 2, 16, 34][k]; c.save(); c.beginPath(); c.rect(x - 70, top, 140, 80); c.clip(); longPic(false, 0, -1).draw(c, x, y); c.restore();
    for (const [dx, dy] of [[-42, 0], [-22, 11], [0, 14], [22, 4], [42, -6]]) { rect(c, x + dx, top - 8, 3, y + dy - top + 8, PAL.wood); rect(c, x + dx, top - 8, 1, y + dy - top + 8, PAL.woodLight); } return;
  }
  poly(c, diamond(x, y, 84), shade(PAL.till, 0.1)); for (const [dx, dy] of [[-40, 0], [0, -20], [40, 0], [0, 20], [-20, -10], [20, -10], [-20, 10], [20, 10]].slice(0, 4 + k * 2)) { rect(c, x + dx - 1, y + dy - 8 - k * 4, 4, 9 + k * 4, PAL.wood); rect(c, x + dx - 1, y + dy - 8 - k * 4, 1, 9 + k * 4, PAL.woodLight); }
} });

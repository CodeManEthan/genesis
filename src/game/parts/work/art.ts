/* The pieces of a yard, the way from its first pegs to the road it becomes, the yoke, the measure by the store, and a small picture for each good. Everything stands on its anchor and is drawn once. */
import { PAL, diamond, mix, poly, rect, shade, type Ctx } from '../../../art.ts';
import { WADE, drawBeam, drawPerson, type PersonState } from '../../../art-people.ts';
import { drawGood } from '../../page/goods.ts';
import { CH, CW, cellPx } from '../../page/ground.ts';
import { HIGH, WIDE, type Cell, type Good } from '../../types.ts';
import type { Pic, Shift, Stamp } from '../../page/types.ts';

type Over = NonNullable<Shift['over']>;
const DARK = '#3b2c33'; const CORD = '#e9d6b0'; const SOIL = '#6b4a38'; const CLOTH = '#e9d6b0';
const line = (c: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, col: string): void => { const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) rect(c, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, w, col); };
/** A number from 0 to 1 that belongs to a place, so that two pictures side by side go on in each other. */
const grain = (x: number, y: number, k = 0): number => { let h = Math.imul(x + 4099, 374761393) ^ Math.imul(y + 1021, 668265263) ^ Math.imul(k + 7, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/* ---- the way ---- */
const R = 0.66; // cells from its middle to its edge
const EARTH = { rim: mix(PAL.grassEdge, PAL.dirt, 0.45), edge: PAL.dirtEdge, body: PAL.dirt, pale: PAL.dirtPale } as const;
type Seg = readonly [ax: number, ay: number, bx: number, by: number];
/** How far a point is from the nearest of some lines, all in cells. */
function away(l: readonly Seg[], x: number, y: number): number {
  let best = 9; for (const [ax, ay, bx, by] of l) { const dx = bx - ax, dy = by - ay; const q = dx * dx + dy * dy; const k = q ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / q)) : 0; const d = Math.hypot(x - ax - dx * k, y - ay - dy * k); if (d < best) best = d; } return best;
}
/** Paints every pixel of a box by its place, a run of one colour at a time. */
function runs(c: Ctx, x: number, y: number, w: number, h: number, of: (i: number, j: number) => string | null): void {
  for (let j = 0; j < h; j++) { let from = 0; let was: string | null = null; for (let i = 0; i <= w; i++) { const now = i < w ? of(i, j) : null; if (now === was) continue; if (was) { c.fillStyle = was; c.fillRect(x + from, y + j, i - from, 1); } from = i; was = now; } }
}
const earth = (d: number, X: number, Y: number): string | null => { const g = grain(X, Y); const e = d + (grain(X >> 2, Y >> 1, 3) - 0.5) * 0.07; if (e > R + 0.15) return null; if (e > R + 0.06) return EARTH.rim; if (e > R - 0.08) return EARTH.edge; if (g > 0.993) return PAL.stoneLight; if (grain(X >> 1, Y, 1) > 0.972) return EARTH.edge; return e < 0.27 + grain(X >> 3, Y >> 1, 5) * 0.12 ? EARTH.pale : EARTH.body; };
/** The stones along an edge: one in each square of a net that lies over the whole land, wherever the edge goes through it. */
function kerb(c: Ctx, x: number, y: number, w: number, h: number, X0: number, Y0: number, far: (X: number, Y: number) => number): void {
  const m = (a: number, n: number): number => Math.floor(a / n);
  for (let v = m(Y0, 3) - 1; v <= m(Y0 + h, 3) + 1; v++) for (let u = m(X0, 5) - 1; u <= m(X0 + w, 5) + 1; u++) {
    let X = 0, Y = 0, off = 0.085; for (let k = 0; k < 9; k++) { const a = u * 5 + (v & 1 ? 2 : 0) + (k % 3) * 2 - 1, b = v * 3 + Math.floor(k / 3); const d = Math.abs(far(a + 2, b + 1) - R + 0.02); if (d < off) { off = d; X = a; Y = b; } } if (off === 0.085 || grain(u, v, 12) < 0.08) continue; // of nine spots in the square the one nearest to the edge
    const col = [PAL.stone, PAL.stoneLight, PAL.stoneDark, PAL.stone][Math.floor(grain(u, v, 13) * 4)]; const n = 3 + Math.floor(grain(u, v, 14) * 2); const px = x + X - X0, py = y + Y - Y0; rect(c, px, py, n, 3, shade(col, -0.3)); rect(c, px, py, n, 2, col); rect(c, px, py, n - 1, 1, shade(col, 0.35));
  }
}
export const PATCH = 8; // cells along each side of one picture of the way
const NEXT = [[1, 0], [0, 1], [1, 1], [-1, 1]] as const;
/** The road as pictures of 8 cells by 8, each named by the cells that show in it, so that one is drawn again only when a cell of it is new. */
export function roadStamps(cells: ReadonlySet<Cell>): Stamp[] {
  const at = new Set<number>(); for (const c of cells) for (const du of [-1, 1]) for (const dv of [-1, 1]) at.add(Math.floor((Math.floor(c / WIDE) + dv) / PATCH) * 64 + Math.floor(((c % WIDE) + du) / PATCH));
  const has = (u: number, v: number): boolean => u >= 0 && v >= 0 && u < WIDE && v < HIGH && cells.has(v * WIDE + u); const out: Stamp[] = [];
  for (const k of at) { const pu = (k % 64) * PATCH, pv = Math.floor(k / 64) * PATCH; const [x, y] = cellPx(pv * WIDE + pu); out.push({ pic: roadPic(pu, pv, has), x: x - CW / 2, y: y - CH / 2 }); } return out;
}
export function roadPic(pu: number, pv: number, has: (u: number, v: number) => boolean): Pic {
  const n = PATCH + 4; const on: boolean[] = []; let key = ''; let nib = 0; for (let i = 0; i < n * n; i++) { on[i] = has(pu - 2 + (i % n), pv - 2 + Math.floor(i / n)); nib = nib * 2 + (on[i] ? 1 : 0); if (i % 4 === 3) { key += nib.toString(16); nib = 0; } }
  const w = PATCH * CW, h = PATCH * CH; return { key: `work/road|${pu},${pv}|${key}`, w, h, ax: 0, ay: 0, draw: (c, x, y) => {
    const is = (u: number, v: number): boolean => u >= 0 && v >= 0 && u < n && v < n && on[v * n + u]; const near: Seg[][] = []; // the lines that can matter in each cell
    for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { const l: Seg[] = []; for (let b = v - 2; b <= v + 1; b++) for (let a = u - 2; a <= u + 2; a++) if (is(a, b)) { l.push([a + 0.5, b + 0.5, a + 0.5, b + 0.5]); for (const [du, dv] of NEXT) if (is(a + du, b + dv)) l.push([a + 0.5, b + 0.5, a + du + 0.5, b + dv + 0.5]); } for (let a = u - 2; a <= u + 2; a++) if (is(a, v + 2)) l.push([a + 0.5, v + 2.5, a + 0.5, v + 2.5]); near.push(l); }
    const X0 = pu * CW, Y0 = pv * CH; const far = (X: number, Y: number): number => { const u = (X - X0 + 0.5) / CW + 2, v = (Y - Y0 + 0.5) / CH + 2; const l = near[Math.floor(v) * n + Math.floor(u)]; return l?.length ? away(l, u, v) : 9; };
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); runs(c, x, y, w, h, (i, j) => { const d = far(X0 + i, Y0 + j); return d < 9 ? earth(d, X0 + i, Y0 + j) : null; }); kerb(c, x, y, w, h, X0, Y0, far); c.restore();
  } };
}

/* ---- a stretch of it in hand ---- */
export type Stage = 0 | 1 | 2 | 3;
export const STAGE_WORDS = ['pegs and a cord', 'dug out', 'bedded', 'nearly laid'] as const;
/** Two cells, or one: `du`, `dv` from the first to the second. */
export const stretchPic = (stage: Stage, of: 'stone' | 'wood', du: number, dv: number): Pic => ({ key: `work/stretch|${stage}|${stage > 1 ? of : ''}|${du},${dv}`, w: 88, h: 56, ax: 44, ay: 28, draw: (c, x, y) => {
  const seg: Seg[] = [[0, 0, du, dv]]; const len = Math.hypot(du, dv); const [ex, ey] = len ? [du / len, dv / len] : [1, 0]; const X0 = -44, Y0 = -28;
  const far = (X: number, Y: number): number => away(seg, (X + 0.5) / CW, (Y + 0.5) / CH); const along = (X: number, Y: number): number => ((X / CW) * ex + (Y / CH) * ey + 0.6) / (len + 1.2);
  const at = (a: number, s: number): [number, number] => [x + Math.round((a * ex - s * ey) * CW), y + Math.round((a * ey + s * ex) * CH)]; const ends = [-0.62, len + 0.62] as const;
  const turned = (d: number, X: number, Y: number): string | null => { const e = d + (grain(X >> 1, Y, 21) - 0.5) * 0.1; if (e > R + 0.1) return null; if (e > R - 0.02) return Y > (du || dv ? (dv * CH) / 2 : 0) ? '#a9794f' : SOIL; const g = grain(X >> 1, Y, 22); return g > 0.93 ? PAL.till : g > 0.8 ? SOIL : '#8a6446'; }; // the far lip lies in its own shadow
  if (stage > 0) runs(c, x + X0, y + Y0, 88, 56, (i, j) => turned(far(X0 + i, Y0 + j), X0 + i, Y0 + j));
  if (stage === 0) runs(c, x + X0, y + Y0, 88, 56, (i, j) => { const d = far(X0 + i, Y0 + j); return d < R - 0.05 && grain(i >> 1, j, 23) > 0.45 ? 'rgba(214,172,125,0.55)' : null; });
  if (stage > 1) { // the bed: stones side by side, or poles across the way
    c.save(); const open = (a: number): boolean => stage === 2 || a > 0.62;
    if (of === 'stone') for (let v = -10; v < 10; v++) for (let u = -9; u < 9; u++) { const X = u * 5 + (v & 1 ? 2 : 0), Y = v * 3; if (far(X + 2, Y + 1) > R - 0.14 || !open(along(X, Y))) continue; const col = [PAL.stone, PAL.stoneDark, PAL.stoneLight][Math.floor(grain(u, v, 24) * 3)]; rect(c, x + X, y + Y, 4, 2, col); rect(c, x + X, y + Y, 3, 1, shade(col, 0.3)); rect(c, x + X, y + Y + 2, 4, 1, SOIL); }
    else for (let a = ends[0] + 0.14; a < ends[1] - 0.05; a += 0.27) { if (!open((a + 0.6) / (len + 1.2))) continue; const [px, py] = at(a, -0.56), [qx, qy] = at(a, 0.56); drawBeam(c, qx, qy, px, py, 3, PAL.wood, PAL.woodLight); }
    c.restore();
  }
  if (stage === 3) { runs(c, x + X0, y + Y0, 88, 56, (i, j) => { const X = X0 + i, Y = Y0 + j; return along(X, Y) < 0.6 + (grain(X >> 1, Y >> 1, 25) - 0.5) * 0.12 ? earth(far(X, Y), X, Y) : null; }); kerb(c, x + X0, y + Y0, 88, 56, X0, Y0, (X, Y) => (along(X, Y) < 0.98 ? far(X, Y) : 9)); }
  if (stage === 1) for (const [a, s] of [[0, 1.02], [len, -1]] as const) { const [px, py] = at(a, s); poly(c, diamond(px, py, 13), PAL.shadow); poly(c, [[px - 6, py], [px - 2, py - 4], [px + 2, py - 4], [px + 6, py], [px, py + 3]], '#8a6446'); rect(c, px - 2, py - 4, 3, 1, PAL.till); rect(c, px - 4, py - 1, 2, 1, SOIL); rect(c, px + 2, py - 1, 2, 1, PAL.till); }
  if (stage > 1) return; const s = 0.78; const post = (a: number, b: number): [number, number] => at(a, b); const ring = [post(ends[0], -s), post(ends[1], -s), post(ends[1], s), post(ends[0], s)] as const;
  if (stage === 0) for (let i = 0; i < 4; i++) { const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % 4]; line(c, ax, ay - 3, bx, by - 3, 1, '#fdf8ee'); }
  for (const [px, py] of ring) { rect(c, px - 1, py + 1, 4, 1, PAL.shadow); rect(c, px, py - 6, 2, 7, PAL.wood); rect(c, px, py - 6, 1, 7, PAL.woodLight); rect(c, px, py - 7, 2, 1, '#f0dcae'); if (stage === 0) rect(c, px, py - 3, 2, 1, '#fdf8ee'); }
} });

/* ---- the yard ---- */
type Piece = (c: Ctx, x: number, y: number, done: boolean) => void;
/** Rough wood, or planed. */
const wood = (done: boolean): string => (done ? shade(PAL.wood, 0.16) : PAL.wood);
const leg = (c: Ctx, x: number, y: number, h: number, done: boolean, w = 2): void => { rect(c, x, y - h, w, h, wood(done)); rect(c, x, y - h, 1, h, PAL.woodLight); rect(c, x + w - 1, y - h + 1, 1, h - 1, PAL.woodDark); };
/** A box in the way everything here is seen: its left and its right side, and the top. `a`, `b`: half its width toward each side. */
function block(c: Ctx, x: number, y: number, a: number, b: number, h: number, col: string): void {
  const l: [number, number] = [x - a, y - a / 2], r: [number, number] = [x + b, y - b / 2]; poly(c, [l, [x, y], [x, y - h], [l[0], l[1] - h]], col); poly(c, [[x, y], r, [r[0], r[1] - h], [x, y - h]], shade(col, -0.2)); poly(c, [[l[0], l[1] - h], [x, y - h], [r[0], r[1] - h], [x + b - a, y - h - (a + b) / 2]], shade(col, 0.28));
}
const bloom = (c: Ctx, x: number, y: number, col: string): void => { rect(c, x - 2, y - 2, 6, 3, PAL.leafDark); rect(c, x - 1, y - 4, 3, 3, PAL.leaf[1]); for (const [dx, dy] of [[-2, -3], [1, -5], [3, -2]]) rect(c, x + dx, y + dy, 2, 2, col); };
/** A length of fence on the slope of the ground: `s` 1 runs down to the right, -1 down to the left. */
function rails(c: Ctx, x: number, y: number, s: number, done: boolean, kind: 'rail' | 'pale' | 'woven' | 'gate'): void {
  const p = (i: number): [number, number] => [x + i, y + Math.round((s * i) / 2)]; const [ax, ay] = p(-11), [bx, by] = p(10); poly(c, [[ax, ay], [bx, by], [bx + 3, by + 2], [ax + 3, ay + 2]], PAL.shadow);
  if (kind === 'rail') { for (const h of [5, 10]) line(c, ax, ay - h, bx, by - h, 2, h > 5 ? PAL.woodLight : PAL.wood); for (const h of [4, 9]) line(c, ax, ay - h + 1, bx, by - h + 1, 1, PAL.woodDark); for (const i of [-11, -1, 9]) { const [px, py] = p(i); leg(c, px, py + 1, 14, done, 3); if (done) rect(c, px - 1, py - 14, 5, 1, '#f0dcae'); } }
  if (kind === 'pale') { line(c, ax, ay - 7, bx, by - 7, 2, PAL.woodDark); for (let i = -11; i < 12; i += 3) { const [px, py] = p(i); const h = done ? 11 : 10 + (((i + 11) * 7) % 4); leg(c, px, py + 1, h, done); if (done) rect(c, px, py - h, 2, 1, '#fdf3e2'); } }
  if (kind === 'woven') { for (let i = -10; i < 11; i++) { const [px, py] = p(i); for (let k = 0; k < 5; k++) rect(c, px, py - 2 - k * 2, 1, 2, ((i + 10) >> 2) % 2 === k % 2 ? '#b99a5c' : '#8f7340'); } for (const i of [-11, -5, 1, 7, 10]) { const [px, py] = p(i); leg(c, px, py + 1, done ? 13 : 12 + (i & 1), done); } if (done) line(c, ax, ay - 12, bx, by - 12, 2, '#d9c07c'); }
  if (kind === 'gate') { for (const i of [-11, 9]) { const [px, py] = p(i); leg(c, px, py + 1, 17, done, 3); rect(c, px - 1, py - 17, 5, 2, done ? '#d4775c' : PAL.woodDark); } const [q0, q1] = p(-7), [r0, r1] = p(7); for (const h of [4, 11]) line(c, q0, q1 - h, r0, r1 - h, 2, PAL.woodLight); line(c, q0, q1 - 4, r0, r1 - 10, 1, PAL.woodDark); for (const i of [-7, -3, 1, 5]) { const [px, py] = p(i); rect(c, px, py - 11, 2, 9, wood(done)); } }
}
const cloth = (c: Ctx, x: number, y: number, w: number, h: number, col: string): void => { rect(c, x, y, w, h, col); rect(c, x, y, w, 1, shade(col, 0.3)); rect(c, x + w - 1, y + 1, 1, h - 1, shade(col, -0.16)); rect(c, x, y + h - 1, w, 1, shade(col, -0.24)); };
export const PIECE_WORDS = [
  'post and rail', 'a woven hurdle', 'a paling', 'a small gate', 'a chopping block', 'a bench', 'a rack of herbs', 'empty crates', 'a board of tools', 'a trough', 'a row of stones', 'a box for birds',
  'flagstones', 'two stone steps', 'cloths on a line', 'a trestle', 'baskets, upturned', 'a grindstone', 'a carved post', 'a bed of herbs', 'a bit of wall', 'a short ladder', 'a shelf of pots', 'a bean frame',
] as const;
const PIECE: readonly Piece[] = [
  (c, x, y, d) => rails(c, x, y, 1, d, 'rail'), (c, x, y, d) => rails(c, x, y, 1, d, 'woven'), (c, x, y, d) => rails(c, x, y, -1, d, 'pale'), (c, x, y, d) => rails(c, x, y, -1, d, 'gate'),
  (c, x, y, d) => { poly(c, diamond(x + 1, y, 20), PAL.shadow); for (let k = 0; k < 8; k++) { const w = k < 2 ? 7 : 6; rect(c, x - w, y - k, w * 2, 1, PAL.wood); rect(c, x - w, y - k, 3, 1, PAL.woodLight); rect(c, x + w - 3, y - k, 3, 1, PAL.woodDark); } poly(c, diamond(x, y - 8, 13), '#f0dcae'); poly(c, diamond(x, y - 8, 7), PAL.woodLight); rect(c, x - 2, y - 9, 5, 1, PAL.woodDark); if (d) { rect(c, x - 7, y - 4, 14, 1, '#6b6f7d'); rect(c, x - 7, y - 4, 4, 1, '#b9bcc6'); } else rect(c, x - 1, y - 6, 1, 4, PAL.woodDark); for (const [dx, dy] of [[-10, 1], [9, 2], [6, 4], [-6, 4]]) rect(c, x + dx, y + dy, 3, 1, '#f0dcae'); },
  (c, x, y, d) => { poly(c, [[x - 12, y], [x + 11, y], [x + 13, y + 2], [x - 9, y + 2]], PAL.shadow); if (d) { rect(c, x - 11, y - 14, 22, 3, PAL.wood); rect(c, x - 11, y - 14, 22, 1, PAL.woodLight); for (const i of [-9, 7]) rect(c, x + i, y - 12, 2, 6, PAL.woodDark); } for (const i of [-10, 8]) leg(c, x + i, y + 1, 7, d); rect(c, x - 12, y - 8, 24, 2, '#e2c598'); rect(c, x - 12, y - 6, 24, 2, PAL.wood); rect(c, x - 12, y - 5, 24, 1, PAL.woodDark); if (d) { rect(c, x + 3, y - 11, 6, 3, '#d4775c'); rect(c, x + 3, y - 11, 6, 1, '#eba08a'); } },
  (c, x, y, d) => { rect(c, x - 11, y, 23, 2, PAL.shadow); for (const i of [-11, 9]) leg(c, x + i, y + 1, 19, d); rect(c, x - 13, y - 18, 26, 2, PAL.woodLight); rect(c, x - 13, y - 16, 26, 1, PAL.woodDark); if (d) for (let k = 0; k < 3; k++) rect(c, x - 13 + k * 2, y - 19 - k, 26 - k * 4, 1, PAL.thatch); const l = ['#7fa85a', '#b08cc4', '#9db86a', '#d9b263']; l.forEach((col, i) => { const px = x - 8 + i * 4; rect(c, px + 1, y - 16, 1, 3, CORD); rect(c, px, y - 13, 3, 5 + (i & 1), col); rect(c, px, y - 13, 1, 4, shade(col, 0.3)); rect(c, px + 1, y - 8 + (i & 1), 1, 2, shade(col, -0.25)); }); },
  (c, x, y, d) => { poly(c, diamond(x + 1, y - 1, 28), PAL.shadow); const crate = (px: number, py: number, s: number): void => { block(c, px, py, s, s, s, PAL.woodLight); poly(c, [[px - s + 2, py - s - s / 2 + 1.5], [px, py - s - 2 + s / 4], [px + s - 2, py - s - s / 2 + 1.5], [px, py - s * 2 + 2]], DARK); for (const k of [3, 6]) if (k < s) { line(c, px - s, py - s / 2 - k, px - 1, py - k, 1, PAL.wood); line(c, px, py - k, px + s - 1, py - s / 2 - k, 1, PAL.woodDark); } }; crate(x - 5, y, 7); crate(x + 7, y - 1, 6); if (d) crate(x - 1, y - 9, 6); },
  (c, x, y, d) => { rect(c, x - 11, y, 24, 2, PAL.shadow); for (const i of [-11, 9]) leg(c, x + i, y + 1, 22, d); rect(c, x - 10, y - 19, 20, 11, d ? '#c79c70' : PAL.wood); for (const k of [15, 11]) rect(c, x - 10, y - k, 20, 1, PAL.woodDark); const roof = d ? '#b7553f' : PAL.woodDark; rect(c, x - 13, y - 22, 27, 2, roof); rect(c, x - 11, y - 24, 23, 2, shade(roof, 0.18)); rect(c, x - 7, y - 18, 1, 8, '#f0dcae'); rect(c, x - 9, y - 18, 5, 2, '#5b6070'); rect(c, x - 2, y - 18, 1, 5, '#f0dcae'); rect(c, x - 3, y - 13, 3, 4, '#dfe3e8'); rect(c, x + 3, y - 17, 6, 1, '#f0dcae'); for (let i = 0; i < 6; i++) rect(c, x + 3 + i, y - 16, 1, i & 1 ? 2 : 3, '#dfe3e8'); if (d) rect(c, x + 4, y - 12, 4, 2, '#5b6070'); },
  (c, x, y, d) => { poly(c, [[x - 13, y - 2], [x + 10, y - 2], [x + 14, y + 2], [x - 9, y + 2]], PAL.shadow); const col = d ? PAL.stone : PAL.wood; rect(c, x - 12, y - 8, 24, 9, col); rect(c, x - 12, y - 8, 24, 1, shade(col, 0.35)); rect(c, x - 12, y - 8, 2, 9, shade(col, 0.2)); rect(c, x + 10, y - 7, 2, 8, shade(col, -0.22)); rect(c, x - 12, y, 24, 1, shade(col, -0.3)); rect(c, x - 10, y - 10, 20, 3, shade(col, -0.35)); rect(c, x - 9, y - 9, 18, 2, PAL.water); rect(c, x - 7, y - 9, 6, 1, PAL.waterFoam); if (!d) for (const i of [-6, 5]) rect(c, x + i, y - 6, 1, 6, PAL.woodDark); else rect(c, x - 3, y - 5, 7, 2, shade(col, -0.14)); },
  (c, x, y, d) => { [[-12, 5], [-5, 6], [3, 5], [9, 4]].forEach(([dx, w], i) => { const py = y + Math.round(dx / 2); const col = [PAL.stone, PAL.stoneLight, PAL.stoneDark, PAL.stone][i]; const h = d ? 5 : 4 + (i % 2); poly(c, diamond(x + dx + 3, py + 1, w + 6), PAL.shadow); rect(c, x + dx, py - h, w, h + 1, col); rect(c, x + dx + 1, py - h - 1, w - 2, 1, shade(col, 0.35)); rect(c, x + dx, py - h, 1, h, shade(col, 0.2)); rect(c, x + dx + w - 1, py - h + 1, 1, h, shade(col, -0.24)); rect(c, x + dx, py, w, 1, shade(col, -0.32)); }); },
  (c, x, y, d) => { rect(c, x - 3, y, 9, 2, PAL.shadow); leg(c, x - 1, y + 1, 18, d, 3); rect(c, x - 5, y - 25, 11, 9, d ? '#e9d3a8' : '#c79c70'); rect(c, x + 4, y - 25, 2, 9, PAL.woodDark); rect(c, x - 5, y - 17, 11, 1, PAL.woodDark); rect(c, x - 1, y - 23, 3, 3, DARK); rect(c, x, y - 19, 1, 1, PAL.woodLight); const roof = d ? '#b7553f' : PAL.woodDark; for (let k = 0; k < 4; k++) rect(c, x - 7 + k * 2, y - 26 - k, 15 - k * 4, 1, shade(roof, k * 0.08)); },
  (c, x, y, d) => { for (const [dx, dy, a] of [[-8, -3, 13], [3, -5, 12], [-1, 2, 14], [10, 0, 11]]) { poly(c, diamond(x + dx, y + dy + 1, a), shade(PAL.stoneDark, -0.2)); poly(c, diamond(x + dx, y + dy, a), d ? PAL.stoneLight : PAL.stone); poly(c, diamond(x + dx - 1, y + dy, a - 6), d ? '#f2eee4' : PAL.stoneLight); } if (d) for (const [dx, dy] of [[-3, -2], [5, 0]]) rect(c, x + dx, y + dy, 3, 1, PAL.leaf[1]); },
  (c, x, y, d) => { poly(c, diamond(x + 1, y - 2, 28), PAL.shadow); block(c, x, y + 1, 11, 9, 4, PAL.stone); block(c, x + 1, y - 4, 8, 6, 4, d ? PAL.stoneLight : PAL.stone); rect(c, x - 6, y - 2, 3, 1, PAL.stoneDark); },
  (c, x, y, d) => { for (const i of [-12, 11]) { rect(c, x + i - 1, y, 6, 2, PAL.shadow); leg(c, x + i, y + 1, 19, d); if (d) rect(c, x + i - 1, y - 19, 4, 1, '#f0dcae'); } for (let i = -11; i < 12; i++) rect(c, x + i, y - 17 + Math.round((1 - (i * i) / 130) * 2), 1, 1, '#fdf8ee'); cloth(c, x - 9, y - 15, 7, 9, '#fdf3e2'); cloth(c, x, y - 15, 5, 7, '#7fa8c9'); if (d) cloth(c, x + 6, y - 15, 4, 8, '#ef9aa8'); },
  (c, x, y, d) => { poly(c, diamond(x + 1, y, 26), PAL.shadow); for (const i of [-8, 7]) { line(c, x + i - 4, y + 1, x + i + 2, y - 10, 2, PAL.woodDark); line(c, x + i + 4, y + 1, x + i - 2, y - 10, 2, wood(d)); } drawBeam(c, x - 13, y - 7, x + 13, y - 7, 5, d ? shade(PAL.wood, 0.1) : PAL.wood, '#f0dcae'); if (d) rect(c, x + 2, y - 10, 1, 4, PAL.woodDark); else rect(c, x + 1, y + 2, 6, 1, '#f0dcae'); },
  (c, x, y, d) => { poly(c, diamond(x, y, 26), PAL.shadow); const pot = (px: number, py: number, w: number, h: number, col: string): void => { for (let k = 0; k < h; k++) { const e = k > h - 3 ? h - k : 0; const q = w - Math.round((k / h) * 2) - (e ? 2 : 0); for (let i = -q; i < q; i++) rect(c, px + i, py - k, 1, 1, ((i + 40) >> 1) % 2 === k % 2 ? col : shade(col, i > q - 3 ? -0.34 : -0.18)); } rect(c, px - w, py, w * 2, 1, shade(col, -0.4)); }; pot(x - 6, y, 6, 8, '#cfae6c'); pot(x + 6, y - 1, 5, 7, '#b99a5c'); if (d) pot(x, y + 4, 5, 6, '#e0c486'); },
  (c, x, y, d) => { poly(c, diamond(x + 1, y, 22), PAL.shadow); for (const [i, k] of [[-9, 4], [7, -4]]) line(c, x + i, y + 1, x + i + k, y - 9, 2, PAL.woodDark); const ring: [number, number][] = Array.from({ length: 16 }, (_, i) => [x + Math.cos((i / 16) * 6.283) * 7, y - 9 + Math.sin((i / 16) * 6.283) * 7]); poly(c, ring.map(([a, b]) => [a + 2, b] as [number, number]), PAL.stoneDark); poly(c, ring, d ? PAL.stoneLight : PAL.stone); rect(c, x - 3, y - 14, 4, 1, '#f2eee4'); rect(c, x - 1, y - 10, 3, 3, PAL.woodDark); for (const [i, k] of [[-8, 5], [10, -5]]) line(c, x + i, y + 3, x + i + k, y - 8, 2, wood(d)); line(c, x + 3, y - 9, x + 11, y - 11, 1, PAL.woodDark); rect(c, x + 11, y - 13, 2, 4, PAL.woodLight); },
  (c, x, y, d) => { rect(c, x - 4, y, 11, 2, PAL.shadow); rect(c, x - 3, y - 22, 7, 23, PAL.wood); rect(c, x - 3, y - 22, 2, 23, PAL.woodLight); rect(c, x + 3, y - 22, 1, 23, PAL.woodDark); rect(c, x - 4, y - 23, 9, 2, d ? '#3f8f7a' : PAL.woodDark); for (const k of [17, 9]) { rect(c, x - 1, y - k - 2, 3, 1, PAL.woodDark); rect(c, x - 2, y - k - 1, 1, 3, PAL.woodDark); rect(c, x + 2, y - k - 1, 1, 3, PAL.woodDark); rect(c, x - 1, y - k + 2, 3, 1, PAL.woodDark); rect(c, x, y - k, 1, 1, d ? '#f0c75e' : PAL.woodDark); } rect(c, x - 3, y - 13, 7, 1, d ? '#d4775c' : PAL.woodDark); rect(c, x - 3, y - 4, 7, 1, d ? '#d4775c' : PAL.woodDark); },
  (c, x, y, d) => { block(c, x, y + 5, 13, 13, 4, d ? PAL.stone : PAL.wood); poly(c, diamond(x, y - 5, 22), SOIL); for (const [dx, dy, k] of [[-7, -5, 0], [-2, -8, 1], [3, -5, 2], [-2, -3, 1], [7, -5, 0], [2, -9, 2]]) { const px = x + dx, py = y + dy; rect(c, px - 1, py - 2, 4, 3, PAL.leafDark); rect(c, px, py - 4, 2, 3, PAL.leaf[k]); if (d || k === 1) rect(c, px, py - 5, 2, 1, k === 1 ? '#b08cc4' : k ? '#f0c75e' : '#ffffff'); } },
  (c, x, y, d) => { poly(c, [[x - 13, y - 5], [x + 11, y + 7], [x + 14, y + 6], [x - 9, y - 6]], PAL.shadow); for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) { const dx = -12 + i * 6 + (k & 1 ? 2 : 0); if (dx > 8 || (!d && k === 2 && i > 1)) continue; const py = y + Math.round(dx / 2) - k * 4; const col = [PAL.stone, PAL.stoneDark, PAL.stoneLight][(i + k) % 3]; rect(c, x + dx, py - 3, 6, 5, shade(col, -0.32)); rect(c, x + dx, py - 3, 5, 4, col); rect(c, x + dx, py - 3, 5, 1, shade(col, 0.35)); } if (d) line(c, x - 11, y - 18, x + 9, y - 8, 2, PAL.stoneLight); },
  (c, x, y, d) => { rect(c, x - 9, y, 20, 2, PAL.shadow); leg(c, x + 6, y, 17, d); leg(c, x + 1, y + 1, 13, d); for (const i of [0, 6]) { line(c, x - 10 + i, y + 1 + (i ? 1 : 0), x + i - 1, y - 21 + (i ? 1 : 0), 2, PAL.woodDark); line(c, x - 10 + i, y + 1 + (i ? 1 : 0), x + i - 1, y - 21 + (i ? 1 : 0), 1, PAL.woodLight); } for (const k of [4, 9, 14, 19]) { const px = x - 10 + Math.round((k * 9) / 22); rect(c, px + 1, y - k, 7, 2, d ? '#f0dcae' : PAL.woodLight); rect(c, px + 1, y - k + 1, 7, 1, PAL.woodDark); } },
  (c, x, y, d) => { rect(c, x - 11, y, 24, 2, PAL.shadow); for (const i of [-11, 9]) leg(c, x + i, y + 1, 17, d); for (const k of [15, 7]) { rect(c, x - 12, y - k, 24, 2, PAL.woodLight); rect(c, x - 12, y - k + 2, 24, 1, PAL.woodDark); } const pot = (px: number, py: number, w: number, h: number, col: string): void => { rect(c, px, py - h, w, h, col); rect(c, px, py - h, 1, h, shade(col, 0.3)); rect(c, px + w - 1, py - h + 1, 1, h - 1, shade(col, -0.25)); rect(c, px + 1, py - h - 1, w - 2, 1, DARK); }; pot(x - 9, y - 15, 5, 5, '#c0704f'); pot(x - 2, y - 15, 4, 4, '#7d9aa6'); pot(x + 4, y - 15, 5, 6, '#d9a066'); pot(x - 7, y - 7, 6, 4, '#8f6b5a'); if (d) { pot(x + 2, y - 7, 5, 4, '#c0704f'); bloom(c, x - 1, y - 19, '#ffffff'); } },
  (c, x, y, d) => { poly(c, diamond(x, y + 1, 26), PAL.shadow); for (const i of [-9, 0, 9]) line(c, x + i, y + (i ? 0 : 3), x + Math.round(i / 5), y - 21, 1, i > 0 ? PAL.woodDark : PAL.woodLight); rect(c, x - 2, y - 20, 5, 2, CORD); for (let k = 0; k < 7; k++) { const w = Math.round((1 - k / 8) * 8); for (const s of [-1, 0, 1]) { const px = x + s * w, py = y - k * 2.6 + (s ? 0 : 3); rect(c, px - 1, py - 2, 3, 2, k & 1 ? PAL.leaf[1] : PAL.leafDark); if ((k + s + 9) % 3 === 0) rect(c, px, py - 3, 2, 1, PAL.leaf[2]); } } if (d) for (const [dx, dy] of [[-7, -4], [1, -7], [6, -6], [-3, -12], [3, -14]]) rect(c, x + dx, y + dy, 2, 2, '#ef7f93'); },
];
const BLOOMS = ['#ffffff', '#f0c75e', '#ef7f93', '#9b8fe8'] as const;
/** One of the 24, and the same when it has been done over: better wood, something added, and flowers at its foot. */
export const piecePic = (k: number, done: boolean): Pic => ({ key: `work/piece|${k}|${done ? 1 : 0}`, w: 48, h: 48, ax: 24, ay: 36, draw: (c, x, y) => { PIECE[k](c, x, y, done); if (done) bloom(c, x + (k & 1 ? -13 : 12), y + (k < 4 ? (k & 1 ? (k === 1 ? -3 : 9) : k === 0 ? 9 : -3) : 3), BLOOMS[k & 3]); } });

/* ---- the measure by the store ---- */
export const PEG_WORDS = ['under a third', 'over a third', 'over two thirds', 'all of it'] as const;
/** A post with three marks cut into it, and a red peg in it as high as the store is full. */
export const pegPic = (step: number): Pic => ({ key: `work/peg|${step}`, w: 24, h: 40, ax: 12, ay: 33, draw: (c, x, y) => {
  rect(c, x - 4, y, 12, 2, PAL.shadow); rect(c, x - 3, y - 27, 7, 28, PAL.wood); rect(c, x - 3, y - 27, 2, 28, PAL.woodLight); rect(c, x + 3, y - 27, 1, 28, PAL.woodDark); rect(c, x - 4, y - 28, 9, 2, PAL.woodDark); rect(c, x - 3, y - 29, 7, 1, PAL.woodLight);
  for (let i = 0; i < 4; i++) { const py = y - 4 - i * 6; rect(c, x - 1, py, 4, 1, '#fdf3e2'); rect(c, x - 1, py + 1, 4, 1, PAL.woodDark); rect(c, x, py - 1, 2, 1, DARK); }
  const py = y - 5 - step * 6; rect(c, x - 1, py - 1, 7, 4, '#8f2b2a'); rect(c, x - 1, py - 1, 7, 3, '#d4483c'); rect(c, x - 1, py - 1, 6, 1, '#f08a72'); rect(c, x + 5, py + 2, 2, 4, '#d4483c'); // with a tail of cloth, to be told from far
} });

/* ---- the yoke ---- */
/** As in `drawPerson`: how high the chest rides on a step. */
const ride = (s: PersonState): number => { const p = s.phase ?? 0; const up = -(s.look.tall ?? 0) + (s.wade ? WADE[s.wade] : 0); if (!s.moving) return up + (Math.sin(p * 1.9) > 0.6 ? 1 : 0); return up + (Math.abs(Math.sin((Math.floor((p - Math.floor(p)) * 8) / 8 + 1 / 16) * Math.PI * 2)) < 0.5 ? -1 : 0); };
/** `top` is its rim: eight wide, seven high. */
function pail(c: Ctx, x: number, top: number, full: boolean): void {
  rect(c, x - 4, top, 8, 7, PAL.wood); rect(c, x - 4, top, 2, 7, PAL.woodLight); rect(c, x + 3, top + 1, 1, 6, PAL.woodDark); rect(c, x - 4, top + 3, 8, 1, '#5a5566'); rect(c, x - 4, top + 6, 8, 1, PAL.woodDark);
  if (full) { rect(c, x - 4, top - 1, 8, 2, PAL.waterLight); rect(c, x - 3, top - 1, 3, 1, PAL.waterFoam); rect(c, x + 2, top + 1, 1, 2, PAL.waterLight); } else { rect(c, x - 4, top - 1, 8, 1, PAL.woodLight); rect(c, x - 3, top, 6, 1, DARK); }
}
const carries = (s: PersonState): boolean => !s.act || ['tired', 'wave', 'point', 'talk', 'ask', 'warm'].includes(s.act);
/** What another part has drawn of the water in their arms goes, and what it covered comes back: with a yoke it is in the pails. */
function bare(c: Ctx, x: number, y: number, s: PersonState): void {
  const side = (s.view ?? 'side') === 'side' || !!s.act; const way = (s.faceRight ?? true) ? 1 : -1; const boxes: [number, number][] = side ? [[way > 0 ? 1 : -18, 18]] : s.view === 'back' ? [[-14, 8], [6, 8]] : [[-14, 28]];
  c.save(); c.beginPath(); for (const [dx, w] of boxes) c.rect(x + dx, y - 17, w, 16); c.clip(); for (const [dx, w] of boxes) c.clearRect(x + dx, y - 17, w, 16); drawPerson(c, x, y, s); c.restore();
}
/** The yoke of somebody in the valley, where the water has been drawn in their arms already. */
export const yokeOn = (n: number): Over => { const plain = yoke(n); return n ? { key: `${plain.key}!`, draw: (c, x, y, s) => { if (carries(s)) bare(c, x, y, s); plain.draw(c, x, y, s); } } : plain; };
/** Along over one shoulder seen from the side, across both from the front and from behind. `n`: how many of its pails are full. */
export const yoke = (n: number): Over => ({ key: `yoke${Math.min(2, n)}`, draw: (c, x, y, s) => {
  const way = (s.faceRight ?? true) ? 1 : -1;
  if (!carries(s)) { const far = s.act === 'sleep' || s.act === 'down' ? 28 : 17; const at = x - way * far; pail(c, at + 5, y - 7, n > 0); pail(c, at - 5, y - 5, n > 1); drawBeam(c, at - 12, y + 3, at + 12, y + 1, 2, PAL.woodLight, '#f0dcae'); return; } // set down behind them
  const side = (s.view ?? 'side') === 'side' || !!s.act; const bent = s.act === 'tired'; const t = bent ? 3 + (s.look.tall ? -s.look.tall : 0) : ride(s); const mid = side ? (bent ? way * 2 : 0) : 0; const top = y - 16 + t; const bow = n ? 2 : 1; const half = 13;
  const sway = s.moving ? [0, 1, 1, 0, 0, -1, -1, 0][Math.floor(((s.phase ?? 0) - Math.floor(s.phase ?? 0)) * 8)] : 0;
  const hang = (e: number, k: number): void => { const px = x + mid + e * (half - 1); const under = top + bow + 1; const rim = Math.min(y - (s.wade ? 5 : 8), under + 6); const sx = px + sway * (side ? 1 : 0); line(c, px, under, sx - 3, rim - 2, 1, CLOTH); line(c, px, under, sx + 3, rim - 2, 1, PAL.woodDark); pail(c, sx, rim, n > k); };
  hang(-way, 1); hang(way, 0);
  for (let i = -half; i <= half; i++) { if (!side && s.view === 'front' && Math.abs(i) < 4) continue; const py = top + Math.round(((i * i) / (half * half)) * bow); rect(c, x + mid + i, py, 1, 1, PAL.woodLight); rect(c, x + mid + i, py + 1, 1, 1, PAL.wood); rect(c, x + mid + i, py + 2, 1, 1, Math.abs(i) < 6 ? PAL.woodDark : 'rgba(0,0,0,0)'); }
} });
/** Somebody sitting with the bar of a yoke over their knees, winding withies round its end; a bundle of them lies by. */
export const PLAITING: Over = { key: 'plait', draw: (c, x, y, s) => {
  const way = (s.faceRight ?? true) ? 1 : -1; const up = (s.phase ?? 0) >= 0.5 ? 1 : 0; c.save(); if (way < 0) { c.translate(x * 2, 0); c.scale(-1, 1); }
  drawGood(c, x - 17, y + 2, 'withies'); drawBeam(c, x - 1, y - 4, x + 20, y - 8, 3, PAL.woodLight, '#f0dcae'); for (const i of [11, 13, 15]) rect(c, x + i, y - 8 - (i > 12 ? 1 : 0), 1, 4, '#7d9a50');
  line(c, x + 10, y - 8, x + 6, y - 14 - up * 2, 1, '#9db86a'); line(c, x + 6, y - 14 - up * 2, x + 14, y - 17 - up, 1, '#c6d892'); rect(c, x + 5, y - 9 - up * 2, 3, 2, s.look.skin); rect(c, x + 9, y - 8, 2, 2, s.look.skin); c.restore();
} };
/** What flies up at each stroke, going round with the work itself. */
export const flying = (what: 'chips' | 'dust'): Over => ({ key: `fly:${what}`, draw: (c, x, y, s) => {
  const way = (s.faceRight ?? true) ? 1 : -1; const f = (s.phase ?? 0) - Math.floor(s.phase ?? 0); const k = (f * 8 + 3) % 8; if (k > 5) return;
  for (let i = 0; i < 4; i++) { const go = k + 1; const px = x + way * (11 + (i - 1.5) * go * 0.9), py = y - 1 - go * (3.2 - i * 0.4) + go * go * 0.42; if (what === 'chips') rect(c, px, py, 2, 1, i & 1 ? '#f0dcae' : PAL.woodLight); else rect(c, px, py, k < 3 ? 2 : 1, k < 3 ? 2 : 1, i & 1 ? '#e8cfa4' : PAL.till); }
} });

/* ---- small pictures for the panel ---- */
const INK: Record<string, string> = {
  w: PAL.wood, d: PAL.woodDark, l: PAL.woodLight, p: '#f0dcae', k: '#5a3d2a', r: '#c4304a', h: '#f08aa0', g: PAL.leafDark, e: '#7d9a50', E: '#b4cc7c', s: '#b3aca0', S: '#8b857b', x: '#6f6a66', L: '#d9d3c8', b: '#5f463b', B: '#7d5f50', n: '#3f2d27',
  o: '#a9604a', O: '#cf8868', q: '#7f4236', y: '#f0c75e', i: '#7d8290', I: '#a9aebc', j: '#565a68', u: '#c9743f', t: '#a8754e', T: '#c99f74', m: '#7a5236', a: PAL.water, A: '#a9dced', D: '#3f86a8', c: '#8c2f3b', C: '#d8686a', f: '#f3d9cf', v: '#c9b8a8',
};
const drawn = (key: string, rows: readonly string[]): Pic => ({ key, w: 12, h: 12, ax: 0, ay: 0, draw: (c, x, y) => rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') rect(c, x + i, y + j, 1, 1, INK[row[i]]); }) });
const SMALL: Record<Good, readonly string[]> = {
  wood: ['............', '....kkkkkk..', '...kpkwwwwk.', '..kplpklllk.', '..kpppkwwwk.', '.kkkkkkkkkk.', 'kpkwwwkpkwwk', 'plpklkplpklk', 'pppkwkpppkwk', 'kpkdddkpkddk', '.kkkkk.kkkk.', '............'],
  food: ['............', '......g.....', '...rr.grr...', '..rhrrrhrr..', '.rrrrhrrrrr.', '.dddddddddd.', '.llwwllwwld.', '.dwwddwwddd.', '..wllwwllw..', '..dwwddwwd..', '...dddddd...', '............'],
  withies: ['..........E.', '........eEeE', '.......eEeE.', '......eEeEe.', '.....kkeEe..', '....ekkkE...', '...eEekk....', '..eEeEe.....', '.eEeEe......', 'eEeEe.......', '.EeE........', '..e.........'],
  stone: ['............', '.....LLL....', '....LLssS...', '....LsssS...', '...xLsssSx..', '..LLxSSSLLL.', '.LLssxxLsssS', '.LssssxLsssS', '.LsssSxsssSS', '.sssSSxSSSSx', '..xxxx.xxxx.', '............'],
  peat: ['............', '............', '...BBBBBB...', '..BbbbbbBn..', '..bbbnbbbn..', '..bbbbbbnn..', '.nnnnnnnnnn.', 'BBBBBnBBBBBn', 'BbbbbnBbnbbn', 'bbnbbnbbbbbn', 'nnnnnnnnnnnn', '............'],
  oil: ['.....yy.....', '....yyyy....', '....qooq.q..', '.....oo.q.q.', '....qooqq.q.', '...Oooooqq..', '..OOooooooq.', '..Ooooooooq.', '..Oyyyyyyyq.', '..ooooooooq.', '...ooooooq..', '....qqqqq...'],
  iron: ['............', '............', '...IIIIII...', '..IiiuiiiI..', '..iiiiiiij..', '.jjjjjjjjjj.', '............', '.IIIIIIIII..', 'IiiiiiiuiiI.', 'iiuiiiiiiij.', 'jjjjjjjjjjj.', '............'],
  hide: ['T..........T', 'TT..TTTT..TT', '.TTTttttTTT.', '..TttttttT..', '..Ttttmttt..', '..TtttmtTt..', '..Ttttmttt..', '..TttttttT..', '.TTttttttTT.', 'TTmmttttmmTT', 'm...mttm...m', '.....mm.....'],
  water: ['.....DD.....', '.....aD.....', '....aaaD....', '....AaaD....', '...AAaaaD...', '..aAaaaaaD..', '..AAaaaaaD..', '..AaaaaaaD..', '..aaaaaaDD..', '...aaaaDD...', '....DDDD....', '............'],
  meat: ['.........vv.', '........vfvv', '........ffv.', '....ccccf...', '..cCCrrrc...', '.cCCrrrrrc..', '.cCrrrrrrc..', 'cfCrrrrrrc..', 'cfrrrrrrc...', 'cffrrrrcc...', '.cffrrcc....', '..ccccc.....'],
};
export const goodPic = (what: Good): Pic => drawn(`work/good|${what}`, SMALL[what]);
/** A cord tied in a knot: what somebody has set by hand. */
export const knotPic: Pic = drawn('work/knot', ['............', '...oo..oo...', '..oOOooOOo..', '.oO..OO..Oo.', '.oO.oOOo.Oo.', '..oOOqqOOo..', '...ooqqoo...', '....oOOo....', '...oO..Oo...', '..oO....Oo..', '..oo....oo..', '............']);

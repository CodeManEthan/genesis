/* The deer, about as high at the shoulder as somebody's chest: slender legs, a pale belly, a white tail that goes up when it runs. Beside it a mark over whoever has heard something, and a spear in the air. */
import { PAL, type Ctx } from '../../../art.ts';

const FUR = { coat: '#b07a49', lit: '#c9935c', under: '#e6d2ae', dark: '#8a5c34', far: '#74492a', hoof: '#3a2a26', horn: '#efe0bd', horn2: '#b99c6d', white: '#fffaf0', nose: '#2f2228' } as const;
export type DeerPose = 'eat' | 'up' | 'calm' | 'walk' | 'run' | 'down';
type Pt = readonly [number, number];

/** `x`, `y` is the ground under its belly. `phase` 0 to 1: one bite, one stride, one bound. */
export function drawDeer(c: Ctx, x: number, y: number, o: { pose: DeerPose; faceRight?: boolean; phase?: number; stag?: boolean }): void {
  const px = Math.round(x); const py = Math.round(y); const right = o.faceRight ?? true; const f = Math.floor(((o.phase ?? 0) % 1) * 4);
  const r = (dx: number, dy: number, w: number, h: number, col: string): void => { c.fillStyle = col; c.fillRect(right ? px + dx : px - dx - w, py + dy, w, h); };
  /** A line of little squares from one point to the next. */
  const limb = (pts: readonly Pt[], w: number, col: string): void => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]]; const n = Math.max(1, Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); for (let k = 0; k <= n; k++) r(Math.round(a[0] + ((b[0] - a[0]) * k) / n), Math.round(a[1] + ((b[1] - a[1]) * k) / n), w, 1, col); } };
  const leg = (pts: readonly Pt[], col: string): void => { limb(pts, 2, col); const [lx, ly] = pts[pts.length - 1]; r(lx, ly - 1, 2, 2, FUR.hoof); };
  const barrel = (up: number, tilt = 0): void => { for (let i = -11; i <= 10; i++) { const k = Math.min(1, (i + 12) / 3, (12 - i) / 3); const top = -up - 9 + Math.round((1 - k) * 3) - (i > 5 ? 1 : 0) + Math.round((i * tilt) / 10); const low = -up + 1 - Math.round((1 - k) * 2) - (i > -7 && i < 3 ? 1 : 0) + Math.round((i * tilt) / 10); r(i, top, 1, low - top, FUR.coat); r(i, top, 1, 1, FUR.lit); r(i, top + 1, 1, 2, FUR.lit); r(i, low - 2, 1, 2, i > -10 && i < 8 ? FUR.under : FUR.dark); } r(-6, -up - 5, 1, 1, FUR.under); r(-3, -up - 6, 1, 1, FUR.under); r(0, -up - 5, 1, 1, FUR.under); r(-8, -up - 6, 1, 1, FUR.under); };
  const horns = (hx: number, hy: number, back = false): void => { if (!o.stag) return; const l: Pt[] = back ? [[hx, hy], [hx - 5, hy - 3], [hx - 7, hy - 7]] : [[hx, hy], [hx - 2, hy - 4], [hx, hy - 9]]; limb(l.map(([a, b]) => [a - 3, b] as Pt), 1, FUR.horn2); limb(l, 1, FUR.horn); const [mx, my] = l[1]; r(mx + 1, my - 1, 3, 1, FUR.horn); r(mx + 3, my - 3, 1, 2, FUR.horn); r(mx - 5, my - 1, 2, 1, FUR.horn2); };
  /** The head with its nose forward, the back of it at (hx, hy). */
  const head = (hx: number, hy: number, down: boolean, eyes = true): void => {
    if (down) { r(hx, hy, 5, 4, FUR.coat); r(hx + 2, hy + 3, 4, 4, FUR.coat); r(hx + 4, hy + 5, 3, 3, FUR.under); r(hx + 5, hy + 7, 2, 1, FUR.nose); r(hx - 3, hy - 1, 4, 2, FUR.dark); if (eyes) r(hx + 3, hy + 2, 1, 1, FUR.nose); return; }
    r(hx, hy, 6, 5, FUR.coat); r(hx, hy, 6, 1, FUR.lit); r(hx + 5, hy + 2, 5, 3, FUR.coat); r(hx + 6, hy + 4, 3, 1, FUR.under); r(hx + 9, hy + 2, 1, 2, FUR.nose); if (eyes) r(hx + 4, hy + 1, 2, 2, FUR.nose);
  };
  if (o.pose === 'down') { r(-14, 0, 30, 2, PAL.shadow); leg([[-7, -3], [-13, 1]], FUR.far); leg([[6, -3], [12, 2]], FUR.far); for (let i = -12; i <= 9; i++) { const k = Math.min(1, (i + 13) / 4, (11 - i) / 3); r(i, -Math.round(8 * k), 1, Math.round(8 * k) + 1, FUR.coat); r(i, -Math.round(8 * k), 1, 2, FUR.lit); r(i, -1, 1, 2, FUR.under); } leg([[-5, -1], [-11, 3]], FUR.dark); leg([[4, -1], [10, 4]], FUR.dark); limb([[8, -5], [13, -3]], 4, FUR.coat); r(14, -4, 5, 4, FUR.coat); r(18, -2, 4, 2, FUR.under); r(21, -2, 1, 1, FUR.nose); r(13, -6, 4, 2, FUR.dark); r(16, -3, 2, 1, FUR.nose); horns(14, -5, true); return; }
  if (o.pose === 'run') { // drawn together and stretched out by turns, off the ground when it is stretched
    const long = f % 4 < 2; const up = 13 + [2, 4, 1, 0][f]; r(-10, -1, 21, 2, PAL.shadowSoft);
    if (long) { leg([[-8, -up], [-13, -up + 4], [-17, -up + 9]], FUR.far); leg([[8, -up], [14, -up + 4], [18, -up + 8]], FUR.far); } else { leg([[-7, -up], [-4, -up + 6], [0, 0]], FUR.far); leg([[7, -up], [6, -up + 6], [1, -1]], FUR.far); }
    barrel(up, long ? -1 : 1); if (long) { leg([[-9, -up], [-15, -up + 5], [-19, -up + 10]], FUR.dark); leg([[7, -up], [12, -up + 5], [16, -up + 10]], FUR.coat); } else { leg([[-8, -up], [-6, -up + 7], [-1, 0]], FUR.dark); leg([[6, -up], [4, -up + 7], [-1, -1]], FUR.coat); }
    r(-14, -up - 12, 3, 6, FUR.white); r(-13, -up - 13, 2, 2, FUR.white); limb([[8, -up - 6], [14, -up - 13]], 5, FUR.coat); head(14, -up - 16, false); r(11, -up - 17, 4, 2, FUR.dark); horns(15, -up - 16, true); return;
  }
  const w = o.pose === 'walk' ? [0, 2, 0, -2][f] : 0; r(-11, -1, 24, 2, PAL.shadowSoft); leg([[-8, -11], [-9 - w, -6], [-8 - w, 0]], FUR.far); leg([[8, -11], [8 + w, -6], [8 + w, 0]], FUR.far); barrel(11); leg([[-10, -11], [-11 + w, -6], [-10 + w, 0]], FUR.dark); leg([[6, -11], [6 - w, -6], [6 - w, 0]], FUR.coat); r(-13, -19, 2, 5, FUR.dark); r(-13, -15, 2, 2, FUR.white);
  if (o.pose === 'eat') { const b = f === 1 || f === 2 ? 1 : 0; limb([[9, -17], [14, -11]], 5, FUR.coat); limb([[14, -11], [15, -9 + b]], 4, FUR.coat); horns(15, -10 + b); head(14, -9 + b, true); if (b) r(20, -2, 2, 2, '#5fa676'); return; }
  const high = o.pose === 'up' ? 4 : o.pose === 'walk' ? -2 : 0; limb([[8, -17], [11, -24 - high]], 5, FUR.coat); r(12, -19 - high, 2, 4, FUR.under); head(11, -28 - high, false); if (o.pose === 'up') { r(8, -32 - high, 2, 5, FUR.dark); r(12, -32 - high, 2, 5, FUR.dark); r(13, -31 - high, 1, 3, FUR.under); } else { r(8, -29 - high, 4, 2, FUR.dark); } horns(12, -28 - high);
}
/** It heard something: seen over the trees. */
export function drawHeard(c: Ctx, x: number, y: number, beat: number): void { const py = y - beat; c.fillStyle = PAL.ink; c.fillRect(x - 3, py - 12, 6, 9); c.fillRect(x - 3, py - 2, 6, 5); c.fillStyle = '#ffd23c'; c.fillRect(x - 1, py - 11, 3, 7); c.fillRect(x - 1, py - 1, 3, 3); }
/** A spear, or an arrow, on its way: from the middle, across and down so far. */
export function drawFlying(c: Ctx, x: number, y: number, dx: number, dy: number, short: boolean): void { const n = Math.max(1, Math.hypot(dx, dy)); const [ux, uy] = [dx / n, dy / n]; const half = short ? 6 : 13; for (let k = -half; k <= half; k++) { c.fillStyle = k > half - 4 ? '#e8edf2' : k % 7 === 0 ? '#8a5c34' : '#c9a06a'; c.fillRect(Math.round(x + ux * k), Math.round(y + uy * k), 2, 2); } }

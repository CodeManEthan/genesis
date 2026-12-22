/**
 * The first river: the narrow place and the old trunk that no longer crosses
 * it, a tree coming down, what lies on the landing sand, rods to tie a raft
 * with, and a load that got away.
 *
 * Goes with `art-first.ts`, which has the shallows, the tree once it lies from
 * bank to bank, the raft and the footbridge. Same rules: the anchor is the
 * ground point, every state is the caller's, fractions run from 0 to 1, and
 * `phase` is the only thing that moves. No clock, no random numbers, and no DOM
 * at module scope.
 */
import { PAL, buildTree, diamond, mix, mulberry32, poly, rect, shade, type Ctx, type Pt, type Sprite } from './art.ts';
import { drawBeam } from './art-people.ts';
import { isoX, isoY, type Vec2 } from './types.ts';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const frac = (p: number) => p - Math.floor(p);

/** A straight run of pixels, `th` thick. */
function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string, th = 1): void {
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  const flat = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
  for (let i = 0; i <= n; i++) {
    rect(ctx, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, flat ? 1 : th, flat ? th : 1, color);
  }
}

/** A flat oval, `rx` by `ry`. */
function oval(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string): void {
  for (let q = -Math.floor(ry); q <= ry; q++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (q / (ry + 0.5)) ** 2)));
    rect(ctx, cx - w, cy + q, w * 2 + 1, 1, color);
  }
}

/** `at(a, b)`: `a` tiles across the water from (gx, gy) and `b` tiles along it,
 * on the screen. The frame `drawShallows` works in. */
function acrossRiver(river: Vec2[], gx: number, gy: number): (a: number, b: number) => Pt {
  let best = Infinity;
  let tx = 1;
  let ty = 0;
  for (let i = 0; i + 1 < river.length; i++) {
    const [x0, y0] = river[i];
    const dx = river[i + 1][0] - x0;
    const dy = river[i + 1][1] - y0;
    const len2 = dx * dx + dy * dy || 1;
    const k = clamp01(((gx - x0) * dx + (gy - y0) * dy) / len2);
    const d = Math.hypot(gx - x0 - dx * k, gy - y0 - dy * k);
    if (d < best) {
      best = d;
      tx = dx / Math.sqrt(len2);
      ty = dy / Math.sqrt(len2);
    }
  }
  return (a, b) => {
    const x = gx - ty * a + tx * b;
    const y = gy + tx * a + ty * b;
    return [isoX(x, y), isoY(x, y)];
  };
}

/* ========================================================================== *
 * the narrows
 * ========================================================================== */

/** How much of the river's width is left between the rocks. */
export const NARROWS = 0.67;
/** The flat rock at each end of the crossing stands this far over the water. */
const LEDGE = 4;

/**
 * Where a trunk goes at the narrows: the top of the flat rock on each side, as
 * screen points, with (gx, gy) between them. `a` is the bank on the left hand
 * of somebody looking down the river's points, on a river running down the
 * screen the right-hand one. Give the two to `drawFallenTree` either way round,
 * or stand somebody on one.
 */
export function narrowsSpan(river: Vec2[], gx: number, gy: number, halfWidth: number): { a: Pt; b: Pt } {
  const at = acrossRiver(river, gx, gy);
  const up = (p: Pt): Pt => [Math.round(p[0]), Math.round(p[1]) - LEDGE];
  return { a: up(at(-halfWidth * (NARROWS + 0.42), 0)), b: up(at(halfWidth * (NARROWS + 0.42), 0)) };
}

/**
 * Rock on both banks, squeezing the river to two thirds.
 *
 * The rock comes out from each side in blocks, with a low flat one in the
 * middle where a trunk can lie, and the water between runs dark, fast and
 * streaked. Paint it after `bakeRiver`, before anything that stands.
 * `halfWidth` is the river's, in tiles; `len` how far along it the rock runs.
 * `phase` moves the streaks down the current, which is the way the points run.
 */
export function drawNarrows(
  ctx: Ctx, river: Vec2[], gx: number, gy: number, halfWidth: number, len = 3, phase = 0
): void {
  const at = acrossRiver(river, gx, gy);
  const rng = mulberry32(((Math.round(gx * 911 + gy * 1217) >>> 0) ^ 0x9a55) >>> 0);
  const w = halfWidth;
  const half = len / 2;
  // How far out the rock stands at b: nothing at the ends, the full pinch
  // over the middle half.
  const edge = (b: number) => {
    const k = clamp01((1 - Math.abs(b) / half) * 2);
    return w * (1 - (1 - NARROWS) * k * k * (3 - 2 * k));
  };
  // A tongue in the middle of the current at each end, so it has no hard edge.
  const band = (k: number, col: string) => {
    const pts: Pt[] = [];
    const end = (a: number) => half * (1.25 - 0.5 * a * a) * (0.7 + 0.3 * k);
    for (let i = 0; i <= 12; i++) { const a = -1 + i / 6; pts.push(at(a * edge(end(a)) * k, -end(a))); }
    for (let i = 12; i >= 0; i--) { const a = -1 + i / 6; pts.push(at(a * edge(end(a)) * k, end(a))); }
    poly(ctx, pts, col);
  };
  // Deep between the rocks: the pale middle of the river goes under.
  band(1, mix(PAL.waterDeep, PAL.water, 0.6));
  band(0.8, mix(PAL.waterDeep, PAL.water, 0.25));
  band(0.45, PAL.waterDeep);

  interface Block { a: number; b: number; r: number; up: number; flat?: boolean }
  const blocks: Block[] = [];
  for (const side of [-1, 1]) {
    const n = Math.max(2, Math.round(len * 1.3));
    for (let i = 0; i <= n; i++) {
      const b = (-1 + (2 * i) / n) * half * 0.86;
      if (Math.abs(b) < 0.42) continue;
      const r = 0.34 + rng() * 0.1;
      const near = 1 - Math.abs(b) / half;
      blocks.push({ a: side * (edge(b) + r * 0.86), b, r, up: Math.round(5 + near * 7 + rng() * 2) });
      blocks.push({ a: side * (edge(b) + r * 2.1), b: b * 0.9 + (rng() - 0.5) * 0.2, r: r * 0.8, up: 3 + Math.floor(rng() * 4) });
    }
    blocks.push({ a: side * (w * NARROWS + 0.46), b: 0, r: 0.5, up: LEDGE, flat: true });
  }
  blocks.sort((m, n) => at(m.a, m.b)[1] - at(n.a, n.b)[1]);
  const face = shade(PAL.stoneDark, -0.3);
  const lid = PAL.stone;
  for (const g of blocks) {
    const pts: Pt[] = [];
    const turn = rng() * 0.6;
    for (let i = 0; i < 7; i++) {
      const t = turn + (i / 7) * Math.PI * 2;
      const r = g.r * (0.88 + rng() * 0.24);
      pts.push(at(g.a + Math.cos(t) * r, g.b + Math.sin(t) * r));
    }
    const lift = (d: number): Pt[] => pts.map(([x, y]): Pt => [x, y - d]);
    // White water round its foot, on the river side only: the bank covers it.
    if (Math.abs(g.a) < w + 0.12) {
      const s = Math.sign(g.a);
      const off = at(-s * 0.09, 0);
      const zero = at(0, 0);
      poly(ctx, pts.map(([x, y]): Pt => [x + off[0] - zero[0], y + off[1] - zero[1] + 1]), PAL.waterFoam);
    }
    for (let d = 0; d < g.up; d++) poly(ctx, lift(d), d === 0 ? shade(face, -0.2) : face);
    // Lit from the upper left: the lid, then a paler lid slid up and left.
    poly(ctx, lift(g.up), g.flat ? shade(lid, 0.04) : lid);
    const cx = pts.reduce((s, p) => s + p[0], 0) / 7;
    const cy = pts.reduce((s, p) => s + p[1], 0) / 7 - g.up;
    poly(ctx, lift(g.up).map(([x, y]): Pt => [cx - 1.5 + (x - cx) * 0.66, cy - 0.8 + (y - cy) * 0.62]), g.flat ? PAL.stoneLight : shade(lid, 0.3));
    // One crack, over the edge and down the face from its lowest corner.
    const low = pts.reduce((m, p) => (p[1] > m[1] ? p : m));
    rng();
    rect(ctx, low[0], low[1] - g.up - 3, 1, g.up + 1, shade(face, -0.25));
    if (rng() < 0.45) rect(ctx, cx - 4, cy + 1, 4, 1, PAL.moss);
  }
  // Fast water: long streaks with the current, drawn thin.
  const slide = frac(phase);
  for (let i = 0; i < Math.round(5 * len); i++) {
    const a = (rng() * 2 - 1) * w * NARROWS * 0.72;
    const b = -half * 0.95 + frac(rng() + slide) * half * 1.9;
    const m = at(a, b);
    const n = at(a, b + 0.22 + rng() * 0.2);
    line(ctx, m[0], m[1], n[0], n[1], i % 3 ? PAL.waterFoam : '#ffffff');
  }
}

/* ========================================================================== *
 * the old broken trunk
 * ========================================================================== */

/**
 * A trunk that was a way over once, and is not now.
 *
 * It lies on the bank at (ax, ay) and sticks out towards (bx, by), the ground
 * on the other side: brown-black, mossy, with shelves of fungus on it. Short of
 * half way it is snapped. The outer end hangs from the break by a strip of bark
 * with its nose under water, and past that is open river. Take the two points
 * from `narrowsSpan`; 45 to 65px apart is right. It starts some 18px back from
 * a. `phase` moves the water where it goes in.
 */
export function drawBrokenTrunk(
  ctx: Ctx, ax: number, ay: number, bx: number, by: number, o: { phase?: number } = {}
): void {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  /** Pixels out from a along the line, and pixels up. */
  const at = (d: number, up: number): Pt => [Math.round(ax + (dx * d) / len), Math.round(ay + (dy * d) / len - up)];
  const s = dx >= 0 ? 1 : -1;
  const bark = '#7a6152';
  const dark = '#43343a';
  const rot = '#e0a264';
  const snap = len * 0.42;
  const s0 = at(-18, 0);
  const s1 = at(snap, -4);
  poly(ctx, [s0, s1, [s1[0], s1[1] + 3], [s0[0], s0[1] + 4]], PAL.shadow);
  // The outer end, hanging, drawn first: the break is in front of it.
  const e = at(snap, 4);
  const nose: Pt = [e[0] + s * 9, e[1] + 15];
  oval(ctx, nose[0], nose[1], 8, 2, shade(PAL.waterDeep, -0.16));
  drawBeam(ctx, nose[0], nose[1], e[0] + s * 3, e[1] + 2, 7, shade(bark, -0.12), shade(bark, -0.3));
  rect(ctx, e[0] + s * 4 - 1, e[1] - 1, 5, 2, rot);
  const f = Math.floor(frac(o.phase ?? 0) * 3);
  rect(ctx, nose[0] - 8 + f, nose[1] + 1, 7, 1, PAL.waterFoam);
  rect(ctx, nose[0] + f, nose[1] + 2, 8, 1, PAL.waterFoam);
  rect(ctx, nose[0] - 5, nose[1] + 3, 4 + f, 1, '#ffffff');
  // The piece on the bank: a worn root end, then level, then sagging.
  const p0 = at(-18, 5);
  const p1 = at(snap * 0.45, 6);
  for (const [x, y] of [[-6, -6], [-7, 3]]) line(ctx, p0[0], p0[1], p0[0] + s * x, p0[1] + y, dark, 3);
  drawBeam(ctx, e[0], e[1], p1[0], p1[1], 9, bark, bark);
  drawBeam(ctx, p0[0], p0[1], p1[0], p1[1], 10, bark, dark);
  // The break: hollow, and splinters of different lengths past it.
  const teeth: [number, number, string][] = [
    [-5, 3, bark], [-4, 7, rot], [-3, 4, rot], [-2, 1, dark], [-1, 0, dark], [0, 0, dark], [1, 2, rot], [2, 5, rot], [3, 2, dark],
  ];
  for (const [y, l, c] of teeth) rect(ctx, s > 0 ? e[0] : e[0] - l - 1, e[1] + y, l + 2, 1, c);
  rect(ctx, s > 0 ? e[0] - 3 : e[0], e[1] - 2, 4, 4, dark);
  // A hole through the bark, a dead stub, moss hanging off the top, fungus.
  const h = at(-9, 6);
  rect(ctx, h[0] - 2, h[1], 5, 3, dark);
  const b = at(-3, 10);
  line(ctx, b[0], b[1], b[0] - s * 3, b[1] - 7, dark, 2);
  for (const [d, w, drop] of [[-14, 6, 2], [3, 8, 3], [9, 4, 1]]) {
    const m = at(d, 10);
    rect(ctx, m[0] - w / 2, m[1], w, 2, PAL.moss);
    rect(ctx, m[0] - w / 2 + 1, m[1] + 2, 2, drop, shade(PAL.moss, -0.2));
  }
  for (const [d, up] of [[-3, 5], [1, 3], [5, 5]]) {
    const q = at(d, up);
    rect(ctx, q[0] - 2, q[1], 5, 1, '#fbe6bd');
    rect(ctx, q[0] - 1, q[1] + 1, 4, 1, '#cf8f4f');
  }
}

/* ========================================================================== *
 * the landing
 * ========================================================================== */

/**
 * Low sand on one bank, where a boat or a raft would come in.
 *
 * `side` is -1 or 1, the same as `a` and `b` in `narrowsSpan`; `len` is how far
 * along the river it runs and `deep` how far back from the water, in tiles.
 * Paint it after `bakeRiver`: it lies flat.
 */
export function drawLanding(
  ctx: Ctx, river: Vec2[], gx: number, gy: number, halfWidth: number, side: -1 | 1, len = 4, deep = 1.7
): void {
  const at = acrossRiver(river, gx, gy);
  const rng = mulberry32(((Math.round(gx * 517 + gy * 1931) >>> 0) ^ 0x1a4d) >>> 0);
  const half = len / 2;
  const bar = (inner: number, outer: number, long: number, col: string) => {
    const pts: Pt[] = [];
    for (let i = 0; i <= 14; i++) {
      const b = -1 + i / 7;
      pts.push(at(side * (halfWidth + outer * Math.sqrt(Math.max(0, 1 - b * b))), b * half * long));
    }
    for (let i = 14; i >= 0; i--) {
      const b = -1 + i / 7;
      pts.push(at(side * (halfWidth - inner * (1 - b * b)), b * half * long));
    }
    poly(ctx, pts, col);
  };
  bar(0.32, 0.1, 1, mix(PAL.waterLight, PAL.sand, 0.45));
  bar(0.2, deep + 0.2, 1.1, shade(PAL.sand, -0.1));
  bar(0.2, 0.2, 1, shade(PAL.sand, -0.16));
  bar(0.06, deep, 1.02, shade(PAL.sand, 0.1));
  for (let i = 0; i < 16; i++) {
    const b = rng() * 1.7 - 0.85;
    const p = at(side * (halfWidth + 0.15 + rng() * deep * 0.65 * Math.sqrt(1 - b * b)), b * half);
    rect(ctx, p[0], p[1], 1 + (i % 3), 1, i % 4 ? shade(PAL.sand, -0.16) : PAL.stoneLight);
  }
}

const DRIFT = ['#d9cdbd', '#c3b5a5', '#e6dccd'] as const;
const CORD = '#b4552f';

/**
 * Wood the river has left on the sand, bleached pale.
 *
 * Two of the pieces are still tied side by side with cord, which is what makes
 * it worth looking at. `amount` is how much has come in: the tied pair first,
 * from 0.4 two more, from 0.8 a forked branch and a root on the heap. The
 * anchor is the middle of its foot; the whole of it is 58 wide, 24 up and 11 down.
 */
export function drawDriftwood(ctx: Ctx, x: number, y: number, o: { amount?: number; faceRight?: boolean } = {}): void {
  const amount = clamp01(o.amount ?? 1);
  if (amount <= 0) return;
  const s = o.faceRight === false ? -1 : 1;
  const px = Math.round(x);
  const py = Math.round(y);
  const beam = (x0: number, y0: number, x1: number, y1: number, th: number, c: string) => {
    line(ctx, px + s * x0, py + y0 + Math.ceil(th / 2), px + s * x1, py + y1 + Math.ceil(th / 2), PAL.shadow, 2);
    drawBeam(ctx, px + s * x0, py + y0, px + s * x1, py + y1, th, c, '#f6eee0');
  };
  if (amount >= 0.8) {
    // A forked branch behind, both arms up.
    beam(-26, -7, 4, -14, 4, DRIFT[1]);
    line(ctx, px - s * 6, py - 12, px - s * 13, py - 22, shade(DRIFT[1], -0.12), 3);
    line(ctx, px + s * 4, py - 14, px + s * 13, py - 23, DRIFT[1], 3);
    line(ctx, px + s * 4, py - 14, px + s * 17, py - 14, shade(DRIFT[1], -0.2), 2);
  }
  if (amount >= 0.4) {
    beam(27, -7, -4, -11, 5, DRIFT[1]);
    beam(-28, 4, -13, -7, 4, shade(DRIFT[1], -0.1));
  }
  // The tied pair, in front and the longest.
  beam(-18, -3, 20, -1, 5, DRIFT[2]);
  beam(-15, 3, 24, 5, 5, DRIFT[0]);
  for (const k of [-7, 13]) {
    const cx = px + s * k;
    const cy = py + Math.round((k + 18) * 0.05);
    rect(ctx, cx - 2, cy - 6, 2, 12, CORD);
    rect(ctx, cx + 1, cy - 6, 2, 12, CORD);
    rect(ctx, cx - 2, cy - 6, 5, 1, shade(CORD, 0.35));
    rect(ctx, cx - 2, cy + 5, 5, 1, shade(CORD, -0.35));
  }
  // The loose end of the cord, trailing on the sand.
  const t: Pt[] = [[13, 6], [15, 9], [19, 10], [23, 9], [27, 11]];
  for (let i = 0; i + 1 < t.length; i++) line(ctx, px + s * t[i][0], py + t[i][1], px + s * t[i + 1][0], py + t[i + 1][1], CORD);
}

/* ========================================================================== *
 * withies
 * ========================================================================== */

/** Willow bark: red, orange, and the green of the youngest. */
const ROD = ['#a8432c', '#d97b35', '#8f9a3c', '#c25a30', '#eba552'] as const;

/**
 * A bundle of withies: long thin willow rods for tying and weaving.
 *
 * Told from a bundle of sticks by being red and green rather than brown, by
 * the rods being a pixel thick, and by the free ends, which bend and spread.
 *
 *   lying     on the ground; the anchor is under its middle, 44 long, 14 high
 *   stood     upright by itself; the anchor is its foot, 38 high, 24 wide
 *   leaning   against something; the anchor is its foot, and its middle is 7
 *             ahead and 19 up, so put what it leans on about 8 ahead
 */
export function drawWithies(
  ctx: Ctx, x: number, y: number, o: { pose?: 'lying' | 'stood' | 'leaning'; faceRight?: boolean } = {}
): void {
  const pose = o.pose ?? 'lying';
  const s = o.faceRight === false ? -1 : 1;
  const px = Math.round(x);
  const py = Math.round(y);
  const N = 9;
  // One rod is a quadratic curve: the cut end, the bend, the tip.
  const rod = (i: number): [Pt, Pt, Pt] => {
    const k = (i / (N - 1)) * 2 - 1;
    const long = ((i * 5) % 4) - 1.5;
    if (pose === 'lying') return [[-20 + (i % 2), -4 + k * 2.5], [4, -4 + k * 1.2], [22 + long, -5 + k * 7.5 - (k < 0 ? 1 : 0)]];
    if (pose === 'stood') return [[k * 3, 0], [k * -1, -38], [k * 15, -36 - long + Math.abs(k) * 13]];
    return [[k * 3.4, 0], [6 + k * 1, -22], [20 + k * 10, -35 - long + k * 11]];
  };
  const on = ([a, b, c]: [Pt, Pt, Pt], t: number): Pt => {
    const u = 1 - t;
    return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]];
  };
  if (pose === 'lying') poly(ctx, [[px - 21, py - 1], [px + 21, py - 1], [px + 18, py + 3], [px - 18, py + 2]], PAL.shadow);
  else poly(ctx, diamond(px + 1, py + 1, 16), PAL.shadow);
  // A dark backing keeps the tied part one solid thing; the ends stay open.
  const strand = (i: number, to: number, col: string, th: number) => {
    const r = rod(i);
    let p = on(r, 0);
    for (let n = 1; n <= 12; n++) {
      const q = on(r, (n / 12) * to);
      line(ctx, px + s * p[0], py + p[1], px + s * q[0], py + q[1], col, th);
      p = q;
    }
  };
  for (let i = 0; i < N; i++) strand(i, pose === 'lying' ? 0.66 : 0.42, '#6f2f2a', 2);
  for (let i = 0; i < N; i++) strand(i, 1, ROD[i % 5], 1);
  // Cut ends, pale; a few narrow leaves still on the tips.
  for (let i = 0; i < N; i++) {
    const r = rod(i);
    rect(ctx, px + s * r[0][0], py + r[0][1] - (pose === 'lying' ? 0 : 1), 1, 1, '#fbe9c4');
    if (i % 2 === 0) {
      const p = on(r, 0.9);
      rect(ctx, px + s * p[0] - (s < 0 ? 2 : 0), py + p[1] - 1, 3, 1, '#a9c46a');
    }
  }
  // Two ties, each a rod wound round.
  for (const t of pose === 'lying' ? [0.17, 0.5] : [0.1, 0.3]) {
    const top = on(rod(0), t);
    const low = on(rod(N - 1), t);
    if (pose === 'lying') {
      rect(ctx, px + s * top[0] - 1, py + top[1] - 1, 3, low[1] - top[1] + 3, '#f7dd9a');
      rect(ctx, px + s * top[0] + 1, py + top[1] - 1, 1, low[1] - top[1] + 3, '#c79a4d');
    } else {
      const x0 = Math.min(top[0], low[0]) - 1;
      const wide = Math.abs(low[0] - top[0]) + 3;
      const y0 = (top[1] + low[1]) / 2;
      rect(ctx, px + (s > 0 ? x0 : -x0 - wide + 1), py + y0 - 1, wide, 3, '#f7dd9a');
      rect(ctx, px + (s > 0 ? x0 : -x0 - wide + 1), py + y0 + 1, wide, 1, '#c79a4d');
    }
  }
}

/** Withies twisted into a line and coiled on the ground, one end loose. The
 * anchor is the middle of the coil's foot; 24 wide with the end, 16 high. */
export function drawWithyCoil(ctx: Ctx, x: number, y: number): void {
  const px = Math.round(x);
  const py = Math.round(y);
  oval(ctx, px + 1, py, 10, 4, PAL.shadow);
  // Three turns lying on each other, the middle left open; each is dark below
  // and lit above, with the twist showing as pale nicks.
  for (const n of [0, 1, 2]) {
    for (let i = 0; i < 48; i++) {
      const t = (i / 48) * Math.PI * 2;
      const cx = px + (n === 1 ? 1 : 0) + Math.cos(t) * 8;
      const cy = py - 1 - n * 3 + Math.sin(t) * 4;
      rect(ctx, cx - 1, cy + 1, 2, 1, '#6f2f2a');
      rect(ctx, cx - 1, cy - 1, 2, 2, i % 6 === 0 ? ROD[4] : n === 1 ? ROD[3] : ROD[1]);
    }
  }
  for (let i = 0; i < 7; i++) rect(ctx, px + 7 + i, py + 1 + Math.sin(i * 0.8) * 1.5, 2, 1, i % 2 ? ROD[0] : ROD[1]);
  rect(ctx, px + 14, py + 1, 1, 1, '#fbe9c4');
}

/* ========================================================================== *
 * a load that got away
 * ========================================================================== */

export type FloatingLoad = 'sack' | 'log' | 'sticks';

/** A full sack rolled half on its side and slumped: a heavy belly with a sewn
 * patch, creases running up to the neck, dark cord wound round that with its
 * ends hanging, and the mouth flaring wide above, over to one side. The neck is
 * the highest of it, so cord and mouth are the last to go under. */
const SACK = [
  '............MM..MMM..MM...',
  '............MMMSMMMMSMMM..',
  '.............MMSMMMSMMM...',
  '..............MMSMSMMM....',
  '......LLLL....CCCCCCC.....',
  '...LLLLLLLLLL.CCCCCCC.....',
  '..LLLLLLLLLLLLBDBBDBCC....',
  '.LLLLBBBBBBBBDBBBDBBBC....',
  'LLLQQQQQQBBBDBBBBDBBBDC...',
  'LLBQPPPPQBBBBBBBBBDBBDD...',
  'LBBQPPPPQBBBBBBBBBBBBDDD..',
  'BBBQPPPPQBBBBBBBBBBBDDDD..',
  'BBBQQQQQQBBBBBBBBBBBDDDD..',
  'DBBBBBBBBBBBBBBBBBDDDDDD..',
  '.DDBBBBBBBBBBBBDDDDDDDD...',
  '...DDDDDDDDDDDDDDDDDD.....',
];
const SACKING: Record<string, string> = {
  L: '#efd3a0', B: '#d3a96c', D: '#94693f', S: '#8a5f3a', M: '#f3dcae', C: '#3d2530', P: '#b4552f', Q: '#8c3b26',
};

/**
 * Something dropped in the river, floating off.
 *
 * (x, y) is on the water's surface, under its middle. `dir` is the way it is
 * going on the screen, 0 to the right, and the wake trails off the other way;
 * moving it is the caller's. `sunk` is how much is under: 0 rides high, 0.5
 * half gone, and at 1 there is only a ring and bubbles where it went. One
 * `phase` is one bob. A sack is 24 wide and 15 high, the others 25 and 10.
 */
export function drawFloatingLoad(
  ctx: Ctx, x: number, y: number,
  o: { load: FloatingLoad; dir?: number; sunk?: number; phase?: number }
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const sunk = clamp01(o.sunk ?? 0);
  const phase = o.phase ?? 0;
  const dir = o.dir ?? 0;
  const c = Math.cos(dir);
  const s = Math.sin(dir) * 0.5;
  const turn = Math.sin(frac(phase) * Math.PI * 2);
  const half = o.load === 'sack' ? 14 : 12;
  const way = c < -0.01 ? -1 : 1;
  const tall = o.load === 'sack' ? 12 : o.load === 'log' ? 9 : 10;

  // The wake: two arms opening behind it, broken, and running back.
  const k = frac(phase);
  for (let i = 0; i < 4; i++) {
    const back = 4 + (i + k) * 5;
    const wide = 3 + (i + k) * 2.2;
    const bx = px - c * (half * Math.abs(c) + back);
    const by = py - s * (half + back * 1.6);
    const long = 5 - i;
    ctx.globalAlpha = 1 - (i + k) * 0.2;
    // Square to the way it is going, flattened like everything on the ground.
    rect(ctx, bx - s * 2 * wide - long / 2, by + c * wide * 0.5, long, 1, PAL.waterFoam);
    rect(ctx, bx + s * 2 * wide - long / 2, by - c * wide * 0.5, long, 1, PAL.waterFoam);
    ctx.globalAlpha = 1;
  }

  if (sunk >= 1) {
    for (const [r, a] of [[4 + k * 4, 1], [10 + k * 4, 0.6]]) {
      ctx.globalAlpha = a * (1 - k * 0.5);
      for (let i = 0; i < 28; i++) {
        const t = (i / 28) * Math.PI * 2;
        if (i % 7 < 5) rect(ctx, px + Math.cos(t) * r, py + Math.sin(t) * r * 0.45, 2, 1, PAL.waterFoam);
      }
    }
    ctx.globalAlpha = 1;
    for (const [bx, by] of [[-2, 0], [1, -2], [3, 1]]) rect(ctx, px + bx, py + by - Math.round(k * 2), 2, 2, '#ffffff');
    return;
  }

  const bob = turn > 0.3 ? -1 : turn < -0.7 ? 1 : 0;
  const tip = turn > 0.6 ? 1 : turn < -0.6 ? -1 : 0;
  // Its foot, below the surface: everything under `py` is seen through water.
  const base = py + 2 + bob + Math.round(sunk * (tall - 4));
  const thing = () => {
    if (o.load === 'sack') {
      SACK.forEach((row, r) => {
        for (let q = 0; q < row.length; q++) {
          const c = row[q];
          if (c === '.') continue;
          rect(ctx, (px + (q - 12 + (r < 4 ? tip : 0)) * way) | 0, base - 16 + r, 1, 1, SACKING[c]);
        }
      });
      return;
    }
    if (o.load === 'log') {
      drawBeam(ctx, px - 12, base - 4 + tip, px + 12, base - 4 - tip, 7);
      rect(ctx, px + 4, base - 10, 2, 3, PAL.woodDark);
      return;
    }
    const rows: [number, number, string][] = [
      [-9, 7, PAL.woodDark], [-12, 9, PAL.wood], [-10, 12, PAL.woodDark],
      [-11, 10, PAL.wood], [-12, 11, PAL.woodDark], [-9, 12, PAL.wood], [-10, 8, PAL.woodDark],
    ];
    rows.forEach(([l, r, col], i) => {
      const yy = base - 7 + i;
      rect(ctx, px + l, yy + tip, -l, 1, col);
      rect(ctx, px, yy - tip, r, 1, col);
      rect(ctx, px + l, yy + tip, 2, 1, PAL.woodLight);
      rect(ctx, px + r - 2, yy - tip, 2, 1, PAL.woodLight);
    });
    rect(ctx, px - 1, base - 8, 3, 8, '#e9d6b0');
  };
  const part = (top: number, h: number, alpha: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(px - 20, top, 40, h);
    ctx.clip();
    ctx.globalAlpha *= alpha;
    thing();
    ctx.restore();
  };
  oval(ctx, px, py, half + 2, 3, shade(PAL.waterDeep, -0.14));
  if (o.load === 'sack') part(py + 1, 3, 0.35);
  else part(py + 1, 12, 0.3);
  part(py - 20, 21, 1);
  // Broken foam along the line where it goes in.
  const f = k < 0.5 ? 0 : 1;
  rect(ctx, px - half - 1 + f, py + 1, half * 0.8, 1, PAL.waterFoam);
  rect(ctx, px + 2 - f, py + 1, half * 0.9, 1, PAL.waterFoam);
  rect(ctx, px - half - 3, py, 2, 1, PAL.waterFoam);
  rect(ctx, px + half + 1, py, 2, 1, PAL.waterFoam);
}

/* ========================================================================== *
 * a tree coming down
 * ========================================================================== */

export type TreeKind = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** `dir` for the plain ways to fall. `away` and `awayLeft` go up the screen
 * along the land's own tiles, to the right and to the left. Any angle works;
 * straight up the screen, -PI/2, is the hardest one to read. */
export const FALL_DIR = { right: 0, left: Math.PI, away: -Math.PI / 4, awayLeft: (-Math.PI * 3) / 4 } as const;

/** By `buildTree` kind: how high it stands, where its crown begins, how wide the
 * crown is, and its bark. */
const GROWN: { top: number; base: number; wide: number; bark: string }[] = [
  { top: 32, base: 18, wide: 22, bark: PAL.wood }, // oak
  { top: 42, base: 8, wide: 20, bark: PAL.woodDark }, // pine
  { top: 27, base: 17, wide: 20, bark: PAL.wood }, // blossom
  { top: 29, base: 18, wide: 20, bark: PAL.woodDark }, // hedgerow
  { top: 36, base: 25, wide: 18, bark: '#efe9dc' }, // birch
  { top: 28, base: 8, wide: 25, bark: PAL.wood }, // willow
  { top: 52, base: 7, wide: 21, bark: PAL.woodDark }, // fir
];
/** Height of the cut. */
const CUT = 5;
/** A cut face, fresh: paler than any bark but birch. */
const FRESH = '#ffe9bd';

const grown = new Map<string, Sprite>();
function treeOf(kind: TreeKind, seed: number): Sprite {
  const key = `${kind}:${seed}`;
  let sp = grown.get(key);
  if (!sp) grown.set(key, (sp = buildTree(kind, seed)));
  return sp;
}
/** Somewhere to turn a crown in whole art pixels, so it has no soft edges. */
let turning: CanvasRenderingContext2D | null = null;
const TURN = 128;

export interface FallingTree {
  /** `buildTree`'s own kind and seed, so it is the tree that stood there. */
  kind?: TreeKind;
  seed?: number;
  /** 0 standing, 1 on the ground; the angle goes evenly between. */
  fall: number;
  /** The way it falls on the screen: 0 right, or one of `FALL_DIR`. */
  dir?: number;
  /** How far from the stump its top comes down, in pixels to the side. Absent
   * is the height it stood. More draws the trunk out longer as it falls. */
  reach?: number;
  /** While it stands, how far through it has been cut. */
  cut?: number;
}

/** How far a tree of this kind reaches when it is down, unless told otherwise. */
export const treeReach = (kind: TreeKind): number => GROWN[kind].top;

/** Where the top of the tree comes down, from its foot. Up and down the screen
 * the ground is foreshortened by half. */
export function fallsTo(o: { kind?: TreeKind; dir?: number; reach?: number }): Pt {
  const r = o.reach ?? treeReach(o.kind ?? 0);
  return [Math.cos(o.dir ?? 0) * r, (Math.sin(o.dir ?? 0) * r) / 2];
}

/** The stump of a felled tree: a pale face, stepped where the wedge came out
 * on the side it fell to, and a comb of splinters behind. */
function felledStump(ctx: Ctx, px: number, py: number, o: { dir: number; bark: string; chips: number }): void {
  const s = Math.cos(o.dir) >= -0.01 ? 1 : -1;
  const lit = shade(o.bark, 0.14);
  const dark = shade(o.bark, -0.3);
  poly(ctx, diamond(px + 1, py + 1, 16), PAL.shadow);
  rect(ctx, px - 5, py - 1, 10, 2, dark);
  rect(ctx, px - 4, py - CUT, 8, CUT, o.bark);
  rect(ctx, px - 4, py - CUT, 2, CUT, lit);
  rect(ctx, px + 2, py - CUT, 2, CUT + 1, dark);
  // The face, and the wedge out of it.
  rect(ctx, px - 4, py - CUT - 1, 8, 2, FRESH);
  rect(ctx, px - 3, py - CUT - 2, 6, 1, FRESH);
  const w = s > 0 ? px + 1 : px - 4;
  rect(ctx, w, py - CUT + 1, 3, 1, FRESH);
  rect(ctx, s > 0 ? px + 2 : px - 4, py - CUT + 2, 2, 1, FRESH);
  rect(ctx, px - 1, py - CUT - 1, 2, 1, shade(FRESH, -0.2));
  // What tore instead of being cut.
  rect(ctx, s > 0 ? px - 4 : px + 3, py - CUT - 5, 1, 4, FRESH);
  rect(ctx, s > 0 ? px - 3 : px + 2, py - CUT - 3, 1, 2, shade(FRESH, -0.2));
  const chips: Pt[] = [[7, 2], [-8, 1], [5, 5], [-5, 4], [10, 0], [-1, 5]];
  chips.slice(0, o.chips).forEach(([x, y], i) => rect(ctx, px + s * x, py + y, i % 2 ? 1 : 2, 1, FRESH));
}

/**
 * A tree part-way through falling, on the stump it was cut from.
 *
 * (x, y) is the foot of the trunk, the anchor `buildTree` has. The crown is
 * that tree's own sprite, turned; the trunk is drawn between it and the stump.
 * Its shadow runs out along the ground ahead of it to where it will lie. With
 * `fall` 1 it is a felled tree beside its stump and can stay so: the top of the
 * trunk is `FELLED_TOP` over the ground.
 *
 * `drawFallenTree` is the other one: blown over with its roots in the air, and
 * thick enough to be the way over a river.
 */
export function drawFallingTree(ctx: Ctx, x: number, y: number, o: FallingTree): void {
  const kind = o.kind ?? 0;
  const seed = o.seed ?? 4;
  const g = GROWN[kind];
  const sp = treeOf(kind, seed);
  const fall = clamp01(o.fall);
  const dir = o.dir ?? 0;
  const px = Math.round(x);
  const py = Math.round(y);
  const side = Math.cos(dir) >= -0.01 ? 1 : -1;
  if (fall <= 0) {
    ctx.drawImage(sp.c, px - sp.ox, py - sp.oy);
    const cut = clamp01(o.cut ?? 0);
    if (cut > 0) {
      // Thicker at the foot, as it has to be to show an axe has been at it.
      rect(ctx, px - 3, py - 10, 6, 11, g.bark);
      rect(ctx, px + 1, py - 10, 2, 11, shade(g.bark, -0.3));
      const d = 1 + Math.round(cut * 4);
      for (let i = 0; i < d; i++) {
        const h = d - i + 1;
        rect(ctx, side > 0 ? px + 2 - i : px - 3 + i, py - CUT - Math.floor(h / 2), 1, h, i === d - 1 ? '#c98f4e' : FRESH);
      }
      const chips: Pt[] = [[6, 2], [9, 0], [4, 4], [11, 3], [7, 5]];
      chips.slice(0, 1 + Math.round(cut * 4)).forEach(([cx, cy], i) => rect(ctx, px + side * cx, py + cy, i % 2 ? 1 : 2, 1, FRESH));
    }
    return;
  }

  const t = (fall * Math.PI) / 2;
  const reach = o.reach ?? g.top;
  const [gx, gy] = fallsTo({ kind, dir, reach });
  const H = g.top - CUT;
  const lie = Math.sin(t);
  // The butt slides off the stump on the way down and ends up on the ground.
  const ux0 = Math.cos(dir);
  const uy0 = Math.sin(dir) / 2;
  const slip = clamp01((fall - 0.6) / 0.4) * 6;
  const foot: Pt = [px + ux0 * slip, py + uy0 * slip - (CUT + 1) + 2 * fall * fall];
  // Falling away, its height goes faster than it should, or the ground it gains
  // up the screen would hide the fall altogether.
  const upright = Math.cos(t) ** (1 + 0.5 * Math.abs(Math.sin(dir)));
  const tip: Pt = [px + gx * lie - foot[0], py + gy * lie - 4 * fall - H * upright - (1 - fall) * CUT - foot[1]];
  const seen = Math.hypot(tip[0], tip[1]) || 1;
  const u: Pt = [tip[0] / seen, tip[1] / seen];
  /** How much of its length the eye gets: 1 falling sideways, half going away. */
  const short = Math.min(1, seen / (H + (reach - H) * lie));
  // A round crown lying down is a long one: it stops looking like a mushroom.
  const round = kind === 1 || kind === 6 ? 1 : 1 + 0.5 * fall;
  const crown = (g.top - g.base) * short * round;
  const from = Math.max(2, seen - crown);
  const base: Pt = [foot[0] + u[0] * from, foot[1] + u[1] * from];

  // The shadow on the ground, longer the lower it gets.
  const bx = px + gx * lie;
  const by = py + gy * lie;
  const spread = (g.wide / 2) * (0.7 + 0.3 * fall);
  poly(ctx, [[px, py - 1], [bx, by - 1], [bx, by + 2], [px, py + 3]], PAL.shadow);
  const mid = 1 - (g.top - g.base) / 2 / g.top;
  oval(ctx, px + gx * lie * mid, py + gy * lie * mid + 1, Math.max(spread * 0.8, Math.abs(gx * lie) * (1 - mid)), Math.max(3, spread * 0.42), PAL.shadow);

  const away = Math.sin(dir) < -0.4;
  const stump = () => felledStump(ctx, px, py, { dir, bark: g.bark, chips: 6 });
  if (!away) stump();

  const trunk = () => {
    const slant = Math.min(Math.abs(u[0]), Math.abs(u[1]));
    const th = Math.round(4 + 2 * fall + slant * 1.6);
    const over = away ? 5 : 4;
    drawBeam(ctx, foot[0], foot[1], base[0] + u[0] * over, base[1] + u[1] * over, th, g.bark, FRESH);
    if (kind === 4) {
      for (let d = 6; d < from; d += 6) {
        const q: Pt = [foot[0] + u[0] * d, foot[1] + u[1] * d];
        const flat = Math.abs(u[0]) >= Math.abs(u[1]);
        rect(ctx, q[0] - 1, q[1] - 1, flat ? 1 : 3, flat ? 3 : 1, PAL.ink);
      }
    }
  };
  const leaf = () => {
    if (!turning) {
      const c = document.createElement('canvas');
      c.width = c.height = TURN;
      turning = c.getContext('2d')!;
    }
    const w = turning;
    w.setTransform(1, 0, 0, 1, 0, 0);
    w.clearRect(0, 0, TURN, TURN);
    w.imageSmoothingEnabled = false;
    const k = Math.max(0.4, short) * round;
    // Boughs spread as they come down on their own weight.
    const broad = Math.abs(ux0) < 0.3 ? 1 + 0.35 * fall * fall : 1;
    // Mirrored once it is well over to the left, so the light stays on top.
    const m = u[0] < 0 && -u[0] > Math.abs(u[1]) ? -1 : 1;
    w.setTransform(-u[1] * m * broad, u[0] * m * broad, -u[0] * k, -u[1] * k, TURN / 2, TURN / 2);
    const rows = sp.oy - g.base;
    w.drawImage(sp.c, 0, 0, sp.c.width, rows, -sp.ox, -rows, sp.c.width, rows);
    ctx.drawImage(w.canvas, Math.round(base[0]) - TURN / 2, Math.round(base[1]) - TURN / 2);
  };
  // Leaves it leaves behind it, hanging in the air where the crown just was.
  if (fall < 1) {
    const rng = mulberry32(seed + 77);
    const tone = kind === 3 ? PAL.leafAut[0] : kind === 2 ? PAL.blossom : PAL.leaf[2];
    for (let i = 0; i < 7; i++) {
      const lag = t * (0.35 + rng() * 0.5);
      const r = H * (0.6 + rng() * 0.5);
      rect(
        ctx, px + ux0 * Math.sin(lag) * r - side * 4 + (away ? (i - 3) * 5 : 0), py + uy0 * Math.sin(lag) * r - CUT - Math.cos(lag) * r,
        2, 1, i % 2 ? tone : shade(tone, -0.25)
      );
    }
  } else {
    const rng = mulberry32(seed + 78);
    for (let i = 0; i < 7; i++) {
      rect(ctx, px + gx * (0.75 + rng() * 0.4) + (away ? (i - 3) * 6 : 0), py + gy * (0.7 + rng() * 0.4) + (away ? -4 : 4) + rng() * 9, 2, 1, PAL.leaf[i % 4]);
    }
  }

  if (away) {
    leaf();
    trunk();
    stump();
  } else { trunk(); leaf(); }

}

/** The top of a felled trunk (`fall` 1) over the line it lies on. */
export const FELLED_TOP = 7;

/**
 * Where a tree will lie if it is felled now: two broken lines for the trunk and
 * a ring for the head, on the ground.
 *
 * Give it the anchor, `kind`, `dir` and `reach` that `drawFallingTree` will be
 * given. Paint it flat, before anything stands. `holds` false is for a fall
 * that comes down short: the ring is red, and crossed out. `phase` runs the
 * dashes out from the foot.
 */
export function drawFallMark(
  ctx: Ctx, x: number, y: number,
  o: { kind?: TreeKind; dir?: number; reach?: number; holds?: boolean; phase?: number } = {}
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const g = GROWN[o.kind ?? 0];
  const dir = o.dir ?? 0;
  const [gx, gy] = fallsTo(o);
  const far = Math.hypot(gx, gy) || 1;
  const holds = o.holds ?? true;
  const col = holds ? '#fff27a' : '#ff8f7a';
  const rim = holds ? 'rgba(65,58,85,0.55)' : 'rgba(110,30,40,0.6)';
  // The head's ring sits with its far edge where the top will be.
  const rx = Math.min(g.wide / 2 + 1, 13);
  const ry = Math.round(rx * 0.55);
  const ux = gx / far;
  const uy = gy / far;
  const inset = Math.abs(ux) * rx + Math.abs(uy) * ry;
  const cx = px + gx - ux * inset;
  const cy = py + gy - uy * inset;
  const dots: [number, number, number, number][] = [];
  // The two sides of the trunk, square to it on the ground.
  const nx = Math.sin(dir) * 5;
  const ny = -Math.cos(dir) * 3;
  const run = far - inset * 2;
  const shift = Math.floor(frac(o.phase ?? 0) * 7);
  for (let d = 6; d < run; d++) {
    if ((d + 7 - shift) % 7 > 3) continue;
    for (const s of [-1, 1]) dots.push([px + ux * d + nx * s, py + uy * d + ny * s, 1, 1]);
  }
  for (let i = 0; i < 48; i++) {
    if ((i + 48 - shift) % 6 > 3) continue;
    const t = (i / 48) * Math.PI * 2;
    dots.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry, 2, 1]);
  }
  if (!holds) {
    for (let d = -4; d <= 4; d++) dots.push([cx + d, cy + d / 2, 2, 1], [cx + d, cy - d / 2, 2, 1]);
  }
  for (const [a, b, w, h] of dots) rect(ctx, a, b + 1, w, h, rim);
  for (const [a, b, w, h] of dots) rect(ctx, a, b, w, h, col);
}

/* ========================================================================== *
 * smoke, a long way off
 * ========================================================================== */

/**
 * A thread of smoke going straight up from a small fire, to be seen across a
 * river. (x, y) is the fire's own anchor; paint it after the fire. `h` is how
 * high it is still there. `night` from 0 to 1 thins it, for after dark.
 */
export function drawSmokeThread(ctx: Ctx, x: number, y: number, phase = 0, o: { h?: number; night?: number } = {}): void {
  const h = o.h ?? 52;
  const px = Math.round(x);
  const py = Math.round(y) - 9;
  const alpha = ctx.globalAlpha;
  const thin = 1 - clamp01(o.night ?? 0) * 0.6;
  const N = 14;
  // Highest first, so what is new and thick is on top.
  const puffs = Array.from({ length: N }, (_, i) => frac(i / N + phase * 0.12)).sort((a, b) => b - a);
  for (const k of puffs) {
    const r = 2 + k * 4;
    const cx = px + Math.sin(k * 6 + 0.6) * (1 + k * 4) + k * k * 7;
    ctx.globalAlpha = alpha * Math.min(1, (1 - k) * 1.5) * 0.85 * thin;
    oval(ctx, cx, py - k * h, r, r, k < 0.35 ? '#ffffff' : k < 0.7 ? '#f1ece2' : '#e4e0da');
  }
  ctx.globalAlpha = alpha;
}

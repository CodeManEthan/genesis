/**
 * Three places to go out to, and the things people leave standing there: the
 * crag, with its ways to get stone down; the bog, with its ways over and its
 * peat; and the black water, with its trap and its float.
 *
 * Drawn with `art.ts`'s rasteriser and palette and called like `art-first.ts`:
 * every state is the caller's, a number that says how far along a thing is runs
 * from 0 to 1, seeded detail comes from `mulberry32`, and `phase` is the only
 * thing that moves. Nothing here touches the DOM at module scope.
 */
import {
  PAL,
  buildReeds,
  diamond,
  mix,
  mulberry32,
  poly,
  rect,
  shade,
  type Ctx,
  type Pt,
  type Sprite,
} from './art.ts';
import { FLAME, drawBeam, drawFlame, drawTorch } from './art-people.ts';
import type { CliffSpec } from './art-first.ts';
import type { Light } from './light.ts';
import { TH, TW } from './types.ts';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const frac = (p: number) => p - Math.floor(p);
const TAU = Math.PI * 2;

/** Baked sprites from art.ts, made the first time one is asked for. */
const baked = new Map<string, Sprite>();
function once(key: string, make: () => Sprite): Sprite {
  let sp = baked.get(key);
  if (!sp) baked.set(key, (sp = make()));
  return sp;
}
const stamp = (ctx: Ctx, sp: Sprite, x: number, y: number) =>
  ctx.drawImage(sp.c, Math.round(x) - sp.ox, Math.round(y) - sp.oy);

/** A straight run of pixels, `th` thick. */
function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string, th = 1): void {
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  const flat = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
  ctx.fillStyle = color;
  for (let i = 0; i <= n; i++) {
    ctx.fillRect(
      Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n),
      flat ? 1 : th, flat ? th : 1
    );
  }
}

/** A filled round, `rx` by `ry`, in whole rows. */
function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string): void {
  const h = Math.max(1, Math.round(ry));
  for (let q = -h; q <= h; q++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (q / (h + 0.5)) ** 2)));
    rect(ctx, x - w, y + q, w * 2, 1, color);
  }
}

/** An uneven round lying on the ground: a pool, a lake. `grow` in pixels. */
function pond(x: number, y: number, w: number, h: number, seed: number, grow = 0): Pt[] {
  const rng = mulberry32((seed * 4099 + 17) >>> 0);
  const wave = [2, 3, 5].map((n) => ({ n, a: (0.2 / n) * (0.6 + rng() * 0.8), p: rng() * TAU }));
  const pts: Pt[] = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU;
    let k = 0.94;
    for (const v of wave) k += v.a * Math.sin(a * v.n + v.p);
    pts.push([x + Math.cos(a) * ((w / 2) * k + grow), y + Math.sin(a) * ((h / 2) * k + grow * 0.6)]);
  }
  return pts;
}

/**
 * The frame of something laid along the ground from a to b. `at(k, side, up)`
 * is `k` of the way along, `side` from -1 (further up the screen) to 1, and
 * `up` pixels off the ground. `half` is half its width in tiles.
 */
function along(ax: number, ay: number, bx: number, by: number, half: number) {
  const u = (bx - ax) / (TW / 2);
  const v = (by - ay) / (TH / 2);
  const len = Math.hypot(u, v) || 1;
  let ox = (-v / len) * half * (TW / 2);
  let oy = (u / len) * half * (TH / 2);
  if (oy < 0) { ox = -ox; oy = -oy; }
  return (k: number, side: number, up = 0): Pt => [ax + (bx - ax) * k + ox * side, ay + (by - ay) * k + oy * side - up];
}

/* ========================================================================== *
 * the crag
 * ========================================================================== */

const ROCK = '#a39c94';
/** Newly broken or newly cut stone: paler and warmer than any that has weathered. */
const FRESH = '#ece2cd';

/** Where the cut path runs, foot first, from the cliff's anchor. It keeps to the
 * left end of the face, clear of `cliffWay`. Walk a person along it. */
export function cutWay(spec: CliffSpec = {}): Pt[] {
  const w = spec.w ?? 150;
  const h = spec.h ?? 62;
  return [[-w * 0.5, 11], [-w * 0.45, 2], [-w * 0.17, -h * 0.95], [-w * 0.13, -h - 10]];
}

/** A point `k` of the way along a line of points. */
export function wayAt(way: readonly Pt[], k: number): Pt {
  const lens = way.slice(1).map((p, i) => Math.hypot(p[0] - way[i][0], p[1] - way[i][1]));
  let left = clamp01(k) * lens.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lens.length; i++) {
    if (left <= lens[i] || i === lens.length - 1) {
      const f = lens[i] ? Math.min(1, left / lens[i]) : 0;
      return [way[i][0] + (way[i + 1][0] - way[i][0]) * f, way[i][1] + (way[i + 1][1] - way[i][1]) * f];
    }
    left -= lens[i];
  }
  return way[0];
}

/** One clump of bramble, about 22 wide: leaf, arching stems and berries. */
function bramble(ctx: Ctx, x: number, y: number, r: number, rng: () => number): void {
  const leaf = '#3b7a56';
  oval(ctx, x, y, r, r * 0.66, '#24503f');
  oval(ctx, x - 1, y - 2, r * 0.86, r * 0.5, leaf);
  for (let i = 0; i < 7; i++) {
    rect(ctx, x - r * 0.8 + rng() * r * 1.4, y - r * 0.6 + rng() * r * 0.7, 3, 1, i % 2 ? '#68ab6a' : '#24503f');
  }
  // Two stems, up and over and down again, which is what says bramble.
  for (const s of [-1, 1]) {
    const reach = r * (0.9 + rng() * 0.6);
    const high = r * (0.7 + rng() * 0.5);
    for (let i = 0; i <= 14; i++) {
      const k = i / 14;
      const sx = x + s * reach * k;
      const sy = y - high * Math.sin(k * 2.7) - 1;
      rect(ctx, sx, sy, 1, 2, '#8d4a56');
      if (i % 4 === 2) rect(ctx, sx + s, sy - 1, 1, 1, '#d99a92');
    }
  }
  for (let i = 0; i < 3; i++) rect(ctx, x - r * 0.6 + rng() * r * 1.2, y - r * 0.4 + rng() * r * 0.6, 2, 2, i ? '#3a2145' : '#c4303a');
}

/**
 * The path cut up the end of the crag, wide enough for somebody with a load.
 * Same anchor and `spec` as `drawCliff`, straight after it. `built`:
 *
 *   0          a cleft full of bramble
 *   to 0.55    the bramble cut back from the foot up, bare earth behind it
 *   from 0.6   steps going in from the foot
 *   1          stone steps all the way, and the cuttings gone
 */
export function drawCutPath(ctx: Ctx, x: number, y: number, o: CliffSpec & { built: number }): void {
  const b = clamp01(o.built);
  const px = Math.round(x);
  const py = Math.round(y);
  const rng = mulberry32(((o.seed ?? 4) * 7877 + 5) >>> 0);
  const way = cutWay(o);
  const top = way[2][1];
  const foot = way[0][1];
  const midAt = (yy: number): number => {
    for (let i = 0; i + 1 < way.length; i++) {
      if (yy <= way[i][1] && yy >= way[i + 1][1]) {
        return way[i][0] + ((way[i + 1][0] - way[i][0]) * (way[i][1] - yy)) / (way[i][1] - way[i + 1][1]);
      }
    }
    return way[yy > foot ? 0 : 3][0];
  };
  const HALF = 9;
  const earth = PAL.dirtAlt;
  // The cleft: its left wall in shadow, its right one catching the light.
  for (let yy = Math.round(way[3][1]); yy < foot; yy++) {
    const m = px + Math.round(midAt(yy));
    const onRock = yy > top - 3 && yy < 3;
    if (onRock) {
      rect(ctx, m - HALF - 3, py + yy, 4, 1, shade(ROCK, -0.52));
      rect(ctx, m + HALF, py + yy, 3, 1, shade(ROCK, 0.36));
    }
    const wide = yy < top ? HALF - Math.round((top - yy) * 0.3) : HALF;
    rect(ctx, m - wide, py + yy, wide * 2, 1, onRock ? earth : mix(PAL.biome.moor, PAL.dirtPale, 0.75));
    if (onRock) rect(ctx, m - wide, py + yy, 4, 1, PAL.dirtEdge);
  }
  const cut = clamp01(b / 0.55);
  const laid = b >= 1 ? 1 : clamp01((b - 0.55) / 0.45);
  // Steps, from the foot up: a deep riser and a pale tread to each.
  const rise = 6;
  const steps = Math.floor((foot - 3 - top) / rise);
  for (let i = steps - 1; i >= 0; i--) {
    const yy = foot - 3 - (i + 1) * rise;
    const m = px + Math.round(midAt(yy + 3));
    if (i / steps < laid) {
      rect(ctx, m - HALF, py + yy, HALF * 2, rise, shade(ROCK, -0.44));
      rect(ctx, m - HALF, py + yy, HALF * 2, 3, FRESH);
      rect(ctx, m - HALF, py + yy, HALF * 2, 1, '#fffaf0');
      rect(ctx, m - HALF + 3 + ((i * 7) % 11), py + yy + 1, 1, 2, shade(FRESH, -0.24));
    } else if (i / steps < cut) {
      // Cut stumps left in the bare earth.
      rect(ctx, m - 5 + ((i * 5) % 9), py + yy + 2, 2, 2, '#8d4a56');
      rect(ctx, m - 6 + ((i * 7) % 11), py + yy + 4, 3, 1, PAL.dirtEdge);
    }
  }
  // What is still to be cut, back to front.
  for (let k = 1; k >= cut && cut < 1; k -= 0.115) {
    const yy = foot - 2 + (top - 2 - foot) * k;
    const m = px + midAt(yy);
    bramble(ctx, m - 5 + rng() * 2, py + yy + 1, 10, rng);
    bramble(ctx, m + 6 + rng() * 2, py + yy + 3, 9, rng);
  }
  // The cuttings, thrown down at the foot.
  if (b > 0.08 && b < 1) {
    const hx = px + way[0][0] + 24;
    const hy = py + way[0][1] + 3;
    oval(ctx, hx, hy, 10, 3, PAL.shadow);
    for (let i = 0; i < 9; i++) line(ctx, hx - 9 + rng() * 6, hy - rng() * 5, hx + 3 + rng() * 7, hy - 1 - rng() * 6, i % 3 ? '#8d4a56' : '#4f7d52');
  }
}

/** One squared block. (x, y) is the middle of its foot. */
function hewn(ctx: Ctx, x: number, y: number, w: number, h: number, tint = 0): void {
  const q = w / 4;
  const t = y - h;
  poly(ctx, [[x - w / 2, t], [x, t + q], [x, y + q], [x - w / 2, y]], shade('#d2ccc0', tint));
  poly(ctx, [[x, t + q], [x + w / 2, t], [x + w / 2, y], [x, y + q]], shade('#8f887e', tint));
  poly(ctx, [[x, t - q], [x + w / 2, t], [x, t + q], [x - w / 2, t]], shade('#f7f2e6', tint));
  // The line where it sits on what is under it.
  line(ctx, x - w / 2, y, x, y + q, '#6b655f');
  line(ctx, x, y + q, x + w / 2 - 1, y, '#57514f');
}

/**
 * Squared stone, a block a load. The anchor is the middle of the foot. `count`
 * 1 is one block, 2 or 3 a few lying about, and from 4 to 10 a stack that goes
 * up to three courses, 44px wide and 36 high.
 */
export function drawStoneBlocks(ctx: Ctx, x: number, y: number, count: number): void {
  const n = Math.max(0, Math.min(10, Math.round(count)));
  if (!n) return;
  const px = Math.round(x);
  const py = Math.round(y);
  const W = 20;
  const H = 9;
  if (n <= 3) {
    // Set down where there was room, not stacked.
    const lie = n === 1 ? [[0, 0]] : n === 2 ? [[-10, -2], [9, 3]] : [[3, -8], [-14, 1], [12, 6]];
    for (const [dx, dy] of lie) poly(ctx, diamond(px + dx + 2, py + dy + 2, W + 8), PAL.shadow);
    for (const [i, [dx, dy]] of lie.entries()) hewn(ctx, px + dx, py + dy, W, H, i % 2 ? -0.05 : 0);
    return;
  }
  // Four square on the ground, then a course on top, then the last.
  const ground: Pt[] = [[0, -6], [-11, 0], [11, 0], [0, 6]];
  const second: Pt[] = [[0, -6], [-11, 0], [11, 0], [0, 6]];
  poly(ctx, diamond(px + 3, py + 2, 54), PAL.shadow);
  for (const [i, [dx, dy]] of ground.entries()) hewn(ctx, px + dx, py + dy, W, H, i % 2 ? -0.05 : 0);
  for (let i = 0; i < Math.min(4, n - 4); i++) hewn(ctx, px + second[i][0], py + second[i][1] - H - 1, W, H, i % 2 ? 0 : -0.05);
  for (let i = 0; i < n - 8; i++) hewn(ctx, px + (n === 10 ? (i ? 5 : -5) : 0), py + (n === 10 ? (i ? 3 : -3) : 0) - H * 2 - 2, W, H, i ? 0 : -0.03);
}

/** How high the hoist stands over the lip. */
export const HOIST_UP = 36;

/** The middle of the foot of the hoist's block, from the hoist's anchor. */
export const hoistBlock = (lift: number, h = 62): Pt => [4, 16 + (h - 10) * (1 - clamp01(lift))];

/**
 * A hoist at the edge of the crag, 40px wide and `HOIST_UP` above the lip.
 *
 * The anchor is the lip, at the middle of the hoist; `h` is the drop from there
 * to the ground. On `drawCliff` at (x, y) that is (x + dx, y - h). `built`:
 *
 *   to 0.3     one upright, the other timbers lying beside it
 *   from 0.35  two uprights and the beam, braced
 *   from 0.7   the wheel, and a line down to the ground with an empty hook
 *   1          a block of stone on the line, at `lift` (0 the ground, 1 the top).
 *              `block: false` leaves the hook empty
 */
export function drawHoist(
  ctx: Ctx, x: number, y: number,
  o: { built: number; lift?: number; h?: number; block?: boolean; phase?: number }
): void {
  const b = clamp01(o.built);
  if (b <= 0) return;
  const px = Math.round(x);
  const py = Math.round(y);
  const h = o.h ?? 62;
  const U = HOIST_UP;
  const S = 17;
  const footing = (dx: number) => {
    oval(ctx, px + dx + 1, py + 3, 7, 2, PAL.shadow);
    for (const [ox, oy, s] of [[-6, 2, 5], [2, 3, 5], [-2, 4, 4]]) {
      rect(ctx, px + dx + ox, py + oy - s + 2, s, s - 1, shade(ROCK, -0.3));
      rect(ctx, px + dx + ox, py + oy - s + 1, s - 1, 2, shade(ROCK, 0.3));
    }
  };
  const post = (dx: number) => {
    drawBeam(ctx, px + dx, py + 1, px + dx, py - U + 2, 5, PAL.wood);
    footing(dx);
  };
  if (b < 0.35) {
    post(-S);
    oval(ctx, px + 9, py + 3, 18, 2, PAL.shadow);
    drawBeam(ctx, px - 8, py + 1, px + 25, py - 5, 5, PAL.wood);
    drawBeam(ctx, px - 6, py + 6, px + 27, py + 1, 5, shade(PAL.wood, -0.1));
    return;
  }
  // Braces, going back to the turf.
  for (const s of [-1, 1]) line(ctx, px + s * S, py - U + 12, px + s * (S + 9), py - 7, PAL.woodDark, 2);
  post(-S);
  post(S);
  drawBeam(ctx, px - S - 6, py - U, px + S + 6, py - U, 6, shade(PAL.wood, 0.06));
  for (const s of [-1, 1]) {
    line(ctx, px + s * S, py - U + 13, px + s * (S - 9), py - U + 3, PAL.woodDark, 2);
    // Lashings, pale.
    rect(ctx, px + s * S - 3, py - U - 4, 6, 1, '#f0dcae');
    rect(ctx, px + s * S - 3, py - U - 2, 6, 1, '#f0dcae');
    rect(ctx, px + s * S - 3, py - U, 6, 1, '#f0dcae');
  }
  if (b < 0.7) return;
  const lift = clamp01(o.lift ?? 0);
  const work = b >= 1 && (o.block ?? true);
  const sway = Math.round(Math.sin((o.phase ?? 0) * 1.6) * (work && lift > 0.02 ? 1 : 0));
  const rope = '#f3e3b8';
  // The wheel, hung under the beam. Its spokes turn as the block goes.
  const wy = py - U + 9;
  rect(ctx, px - 1, py - U + 2, 2, 4, PAL.ink);
  oval(ctx, px, wy, 5, 4, PAL.ink);
  oval(ctx, px, wy, 4, 3, PAL.woodLight);
  const turn = lift * 14;
  line(ctx, px - Math.cos(turn) * 3, wy - Math.sin(turn) * 3, px + Math.cos(turn) * 3, wy + Math.sin(turn) * 3, PAL.woodDark);
  // The hauling end comes back to a cleat on the left upright.
  line(ctx, px - 5, wy, px - S + 2, py - 9, rope);
  rect(ctx, px - S - 3, py - 11, 6, 2, PAL.ink);
  rect(ctx, px - S - 2, py - 9, 4, 5, rope);
  rect(ctx, px - S - 2, py - 7, 4, 1, shade(rope, -0.3));
  const [, fy] = hoistBlock(lift, h);
  const end = py + (b >= 1 ? fy : h + 6) - (work ? 19 : 4);
  const down = px + 4;
  for (let q = wy; q <= end; q++) {
    const s = Math.round(sway * ((q - wy) / Math.max(1, end - wy)));
    rect(ctx, down + s, q, 1, 1, rope);
    rect(ctx, down + s + 1, q, 1, 1, shade(ROCK, -0.6));
  }
  const bx = down + sway;
  if (!work) {
    // An iron hook.
    rect(ctx, bx - 1, end, 3, 3, PAL.ink);
    rect(ctx, bx + 1, end + 2, 2, 5, PAL.ink);
    rect(ctx, bx - 3, end + 6, 5, 2, PAL.ink);
    rect(ctx, bx - 4, end + 4, 2, 3, PAL.ink);
    return;
  }
  const foot = py + Math.round(fy);
  const gap = py + h + 6 - foot;
  if (gap >= 0) poly(ctx, diamond(bx + 1, py + h + 8, 26 - Math.min(10, gap * 0.16)), PAL.shadow);
  // Slung in a loop of rope, over the top and down both faces.
  hewn(ctx, bx, foot, 22, 11);
  line(ctx, bx, end - 1, bx - 6, foot - 12, rope);
  line(ctx, bx, end - 1, bx + 6, foot - 12, rope);
  line(ctx, bx - 6, foot - 12, bx - 6, foot + 2, rope);
  line(ctx, bx + 6, foot - 12, bx + 6, foot + 2, rope);
}

/** The pale place where stone came away, `w` wide, hung from the lip at (x, y). */
export function drawScar(ctx: Ctx, x: number, y: number, w = 24, seed = 1): void {
  const rng = mulberry32((seed * 6007) >>> 0);
  const px = Math.round(x);
  const py = Math.round(y);
  const l = -w / 2;
  const deep = 13 + rng() * 6;
  const mid = (rng() - 0.3) * w * 0.3;
  const pale = mix(ROCK, FRESH, 0.62);
  const p = (dx: number, dy: number): Pt => [px + dx, py + dy];
  // A bite with a point to it: a lit side, a side turned away, a dark break
  // under both where the old face begins again.
  const bite = (drop: number): Pt[] => [
    p(l, 1), p(l + 3, 5 + drop), p(l + w * 0.22, 7 + drop), p(mid - 3, deep + drop), p(mid + 4, deep - 1 + drop),
    p(-l - w * 0.2, 8 + drop), p(-l - 2, 4 + drop), p(-l, 0),
  ];
  poly(ctx, bite(2), shade(ROCK, -0.42));
  poly(ctx, bite(0), pale);
  poly(ctx, [p(mid + 1, 1), p(mid - 2, deep), p(mid + 4, deep - 1), p(-l - w * 0.2, 8), p(-l - 2, 4), p(-l, 0)], shade(pale, -0.17));
  poly(ctx, [p(l + 3, 1), p(l + w * 0.2, 5), p(mid - 3, 4), p(mid + 1, 1)], FRESH);
  line(ctx, px + mid - 4, py + 6, px + mid - 1, py + 10, shade(pale, -0.35));
}

/**
 * The shadow that spreads where a block is about to come down. Lay it on the
 * ground, under everybody. `k` 0 is none and 1 is full size, 40px across.
 */
export function drawLandingShadow(ctx: Ctx, x: number, y: number, k: number): void {
  const s = clamp01(k);
  if (s <= 0) return;
  const px = Math.round(x);
  const py = Math.round(y);
  oval(ctx, px, py, 6 + 14 * s, 2 + 6 * s, `rgba(50, 40, 72, ${(0.2 + 0.18 * s).toFixed(2)})`);
  oval(ctx, px, py, 3 + 11 * s, 1 + 4.4 * s, `rgba(50, 40, 72, ${(0.2 + 0.24 * s).toFixed(2)})`);
}

/** A puff of dust: `k` 0 is just risen, 1 is gone. */
function puff(ctx: Ctx, x: number, y: number, r: number, k: number): void {
  if (k >= 1) return;
  const a = (0.9 * (1 - k)).toFixed(2);
  oval(ctx, x, y, r, r * 0.7, `rgba(196, 176, 146, ${a})`);
  oval(ctx, x - 1, y - 1, r * 0.66, r * 0.42, `rgba(246, 236, 214, ${a})`);
}

/**
 * A loose block at the lip of the crag, prised off and coming down.
 *
 * The anchor is the ground it lands on; the block sits `h` px above that, on the
 * lip. Put `drawLandingShadow` at the same anchor first.
 *
 *   prise  0 is sitting loose, with a gap behind it; to 1 it leans out and dust
 *          and grit run down the face under it
 *   fall   0 is still up there; to 1 it drops. At 1 it lies where it fell, and
 *          `dust` (1 as it lands, 0 when it has settled) is the cloud round it
 */
export function drawLooseBlock(
  ctx: Ctx, x: number, y: number,
  o: { prise?: number; fall?: number; dust?: number; h?: number; phase?: number }
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const h = o.h ?? 72;
  const prise = clamp01(o.prise ?? 0);
  const fall = clamp01(o.fall ?? 0);
  const phase = o.phase ?? 0;
  /** The block itself, tipped by `t` radians about its middle. */
  const block = (cx: number, cy: number, t: number) => {
    const c = Math.cos(t);
    const s = Math.sin(t);
    const P = (a: number, b: number): Pt => [cx + a * c - b * s, cy + a * s + b * c];
    poly(ctx, [P(-13, -7), P(5, -7), P(5, 9), P(-13, 9)], '#cfc7b8');
    poly(ctx, [P(5, -7), P(13, -11), P(13, 4), P(5, 9)], '#8a8279');
    poly(ctx, [P(-13, -7), P(-5, -12), P(13, -11), P(5, -7)], '#fbf5e8');
    const m = P(-9, 3);
    rect(ctx, m[0], m[1], 5, 1, '#9f978b');
    const n = P(-3, -2);
    rect(ctx, n[0], n[1], 4, 1, '#9f978b');
  };
  const lip = py - h;
  if (fall <= 0) {
    const back = 14;
    if (prise > 0) {
      // Grit and dust, running down the face and puffing out at the bottom.
      const n = Math.round(4 + prise * 14);
      for (let i = 0; i < n; i++) {
        const k = frac(phase * 0.8 + i * 0.377);
        const gx = px - 11 + ((i * 7) % 23);
        rect(ctx, gx, lip + 8 + k * k * (h - 12), i % 3 ? 1 : 2, i % 3 ? 2 : 2, i % 2 ? FRESH : shade(ROCK, -0.42));
      }
      for (let i = 0; i < 4; i++) {
        const k = frac(phase * 0.45 + i / 4);
        puff(ctx, px - 9 + i * 6, lip + 10 + k * 38, 4 + k * 6 * prise, 0.1 + k * 0.7);
      }
    }
    // The gap behind it, wider as it goes.
    const cx = px + prise * 4;
    const cy = lip - 5 + prise * 4;
    for (let i = 0; i < 20; i++) {
      const wide = 2 + prise * 4 + (i % 4 < 2 ? 1 : 0) - (i < 3 ? 1 : 0);
      rect(ctx, px - 13 - prise * 2 + i * 0.35, lip - back + i, wide, 1, i < 14 ? '#4a3f42' : shade(ROCK, -0.5));
    }
    block(cx, cy, prise * 0.42);
    return;
  }
  drawScar(ctx, px, lip - 2, 28);
  if (fall < 1) {
    const k = fall * fall;
    // Grit left hanging in the air above it.
    for (let i = 0; i < 9; i++) rect(ctx, px - 12 + ((i * 11) % 25), lip + 4 + k * h * frac(i * 0.31) * 0.9, 2, 2, i % 2 ? FRESH : shade(ROCK, -0.35));
    const cy = lip - 2 + k * (h - 8);
    for (const d of [-8, 1, 8]) rect(ctx, px + d, cy - 26 - fall * 8, 1, 12, 'rgba(255, 250, 238, 0.75)');
    block(px + 3, cy, 0.42 + fall * 1.3);
    return;
  }
  const dust = clamp01(o.dust ?? 0);
  if (dust > 0) for (const s of [-1, 0, 1]) puff(ctx, px + s * (12 + (1 - dust) * 8), py - 8 - (s ? 0 : 6), 7 + (1 - dust) * 5, 1 - dust);
  oval(ctx, px + 2, py + 1, 19, 6, PAL.shadow);
  block(px, py - 7, 0.16);
  for (const [dx, dy, s] of [[-19, 2, 4], [16, 4, 5], [-7, 6, 3], [20, -3, 3]]) {
    rect(ctx, px + dx, py + dy - s + 1, s + 1, s, shade(ROCK, -0.3));
    rect(ctx, px + dx, py + dy - s, s, s - 1, FRESH);
  }
  if (dust > 0) for (const s of [-1, 1]) puff(ctx, px + s * (17 + (1 - dust) * 12), py + 2, 8 + (1 - dust) * 6, 1 - dust);
}

/** Where people climb the ramp of rubble, foot first, from its anchor. */
export function rubbleWay(h = 62): Pt[] {
  return [[14, 21], [4, 10], [-8, -h * 0.28], [3, -h * 0.62], [-2, -h - 2]];
}

/**
 * A ramp of fallen rubble against the face. The anchor is the foot of the face
 * behind it. `fallen`: a heap at the bottom, then a slope half way up, and at 1
 * it reaches the lip, `h` up, with a trodden way over it (`rubbleWay`).
 */
export function drawRubbleRamp(
  ctx: Ctx, x: number, y: number, o: { fallen: number; h?: number; seed?: number }
): void {
  const f = clamp01(o.fallen);
  if (f <= 0) return;
  const px = Math.round(x);
  const py = Math.round(y);
  const h = o.h ?? 62;
  const rng = mulberry32(((o.seed ?? 2) * 5081) >>> 0);
  const high = Math.round(h * (f >= 1 ? 1 : 0.12 + f * 0.75));
  const foot = Math.round(9 + 11 * f);
  /** Half the width of the fan at `yy` below the face's foot (negative is up). */
  const halfAt = (yy: number) => {
    const k = clamp01((yy + high) / (high + foot));
    const round = yy > 0 ? Math.sqrt(Math.max(0, 1 - (yy / (foot + 1)) ** 2)) : 1;
    return (6 + (16 + 26 * f) * Math.pow(k, 0.8)) * round;
  };
  poly(ctx, [[px - halfAt(0) - 5, py + 3], [px, py + foot + 5], [px + halfAt(0) + 9, py + 5], [px + halfAt(-high * 0.5) + 8, py - high * 0.4], [px, py - 4]], PAL.shadow);
  // The bed of it: broken small, darker to the right.
  for (let yy = -high; yy < foot; yy++) {
    const w = halfAt(yy);
    rect(ctx, px - w, py + yy, w * 2, 1, shade(ROCK, -0.3));
    rect(ctx, px - w, py + yy, w * 1.25, 1, shade(ROCK, -0.08));
  }
  // Pieces, small at the top and big at the bottom, each lit on its upper left.
  const piece = (cx: number, cy: number, s: number, tone: number) => {
    const c = shade(mix(ROCK, FRESH, 0.42), tone);
    poly(ctx, [[cx - s, cy], [cx - s * 0.7, cy - s], [cx + s * 0.4, cy - s * 1.25], [cx + s, cy - s * 0.5], [cx + s * 0.8, cy + s * 0.4], [cx - s * 0.4, cy + s * 0.6]], shade(c, -0.42));
    poly(ctx, [[cx - s, cy], [cx - s * 0.7, cy - s], [cx + s * 0.4, cy - s * 1.25], [cx + s * 0.3, cy], [cx - s * 0.4, cy + s * 0.4]], c);
    poly(ctx, [[cx - s * 0.8, cy - s * 0.6], [cx - s * 0.7, cy - s], [cx + s * 0.4, cy - s * 1.25], [cx + s * 0.8, cy - s * 0.7], [cx, cy - s * 0.5]], shade(c, 0.5));
  };
  for (let yy = -high + 3; yy < foot; yy += 5) {
    const w = halfAt(yy);
    const k = (yy + high) / (high + foot);
    const s = 2.5 + k * 4.5;
    for (let dx = -w + rng() * s; dx < w; dx += s * (1.7 + rng() * 0.9)) {
      piece(px + dx, py + yy + rng() * 3 - 1, s * (rng() < 0.16 ? 1.7 : 0.7 + rng() * 0.5), (rng() - 0.5) * 0.26 - (dx > w * 0.4 ? 0.16 : 0));
    }
  }
  if (f < 1) return;
  // Trodden: flat slabs, one over another, pale with use.
  const way = rubbleWay(h);
  for (let i = 14; i >= 0; i--) {
    const [wx, wy] = wayAt(way, i / 14);
    const w = 12 - i * 0.3;
    rect(ctx, px + wx - w / 2, py + wy + 1, w, 3, shade(ROCK, -0.5));
    rect(ctx, px + wx - w / 2, py + wy - 1, w, 2, PAL.dirtPale);
    rect(ctx, px + wx - w / 2, py + wy - 2, w - 1, 1, '#fff3da');
  }
}

/**
 * The track a sledge is let down on, from (ax, ay) at the top to (bx, by) at the
 * bottom, 24px wide. The sledge is drawn by somebody else, over it. `built`:
 *
 *   to 0.4    a strip scraped bare, from the top down
 *   from 0.4  log rollers laid across it, one after another
 *   1         guide logs down both sides, and two runner marks worn shiny
 */
export function drawSledgeRun(
  ctx: Ctx, ax: number, ay: number, bx: number, by: number, o: { built: number; seed?: number }
): void {
  const b = clamp01(o.built);
  if (b <= 0) return;
  const at = along(ax, ay, bx, by, 0.76);
  const rng = mulberry32(((o.seed ?? 6) * 3571) >>> 0);
  const span = Math.hypot(bx - ax, by - ay);
  const done = clamp01(b / 0.4);
  const n = Math.max(2, Math.round((span * done) / 7));
  // Scraped down into the ground: a dark cut edge, then the floor.
  const edge = (side: number, k0: number, k1: number, grow: number): Pt[] => {
    const pts: Pt[] = [];
    for (let i = 0; i <= n; i++) pts.push(at(k0 + ((k1 - k0) * i) / n, side * (1 + grow + (i % 2) * 0.1)));
    return pts;
  };
  const strip = (grow: number, c: string, end = done) => poly(ctx, [...edge(-1, 0, end, grow), ...edge(1, 0, end, grow).reverse()], c);
  strip(0.3, shade(PAL.dirtEdge, -0.28));
  strip(0.06, PAL.dirtAlt);
  strip(-0.42, PAL.dirtPale);
  for (let i = 0; i < span / 5; i++) {
    const k = rng() * done;
    const p = at(k, (rng() * 2 - 1) * 0.85);
    rect(ctx, p[0], p[1], 3, 1, i % 2 ? PAL.dirtEdge : '#f0d3a8');
  }
  const rollers = Math.max(3, Math.round(span / 15));
  const laid = b >= 0.9 ? rollers : Math.round(clamp01((b - 0.4) / 0.5) * rollers);
  for (let i = 0; i < laid; i++) {
    const k = (i + 0.5) / rollers;
    const l = at(k, -1.18, 1);
    const r = at(k, 1.18, 1);
    const [m, q] = l[0] < r[0] ? [l, r] : [r, l];
    line(ctx, m[0] + 1, m[1] + 4, q[0] + 1, q[1] + 4, shade(PAL.dirtEdge, -0.5), 2);
    drawBeam(ctx, m[0], m[1], q[0], q[1], 5, i % 2 ? PAL.wood : shade(PAL.wood, 0.12));
  }
  if (b < 1) return;
  // Where the runners go, earth and wood alike are rubbed pale and smooth.
  for (const s of [-0.45, 0.45]) {
    const p = at(0, s, 2);
    const q = at(1, s, 2);
    line(ctx, p[0], p[1], q[0], q[1], '#ffeccb', 2);
    line(ctx, p[0] - 1, p[1] + 1, q[0] - 1, q[1] + 1, shade(PAL.dirtEdge, -0.1));
  }
  for (const s of [-1.34, 1.34]) {
    const pts = [0, 0.5, 1].map((k) => at(k, s, 2));
    for (let i = 0; i < 2; i++) drawBeam(ctx, pts[i + 1][0], pts[i + 1][1], pts[i][0], pts[i][1], 4, PAL.woodDark, PAL.woodLight);
    for (const k of [0.03, 0.5, 0.97]) {
      const p = at(k, s * 1.08);
      rect(ctx, p[0] - 1, p[1] - 6, 3, 8, PAL.woodDark);
      rect(ctx, p[0] - 1, p[1] - 7, 3, 2, PAL.woodLight);
    }
  }
}

/* ========================================================================== *
 * the bog
 * ========================================================================== */

const PEAT = { wet: '#2c2227', dark: '#43322f', mid: '#5f463b', dry: '#86624a', lit: '#a98260' } as const;
const BLACK = { rim: '#4a4437', edge: '#33454d', deep: '#1d2a34', sheen: '#7fa0ab', glint: '#d3e6e6' } as const;

/**
 * A black pool, `w` wide and a little under half as deep. The anchor is its
 * middle. Lay it on the ground. `phase` in seconds slides the sheen.
 */
export function drawBogPool(
  ctx: Ctx, x: number, y: number, o: { w?: number; seed?: number; phase?: number } = {}
): void {
  const w = o.w ?? 60;
  const h = w * 0.46;
  const seed = o.seed ?? 1;
  const px = Math.round(x);
  const py = Math.round(y);
  const rng = mulberry32((seed * 977) >>> 0);
  poly(ctx, pond(px, py, w, h, seed, 5), '#6fa678');
  poly(ctx, pond(px, py, w, h, seed, 2), BLACK.rim);
  poly(ctx, pond(px, py + 1, w, h, seed, 0), BLACK.edge);
  poly(ctx, pond(px, py + 2, w * 0.9, h * 0.8, seed, 0), BLACK.deep);
  // The sky lying on it: long flat streaks, and an oily colour in one of them.
  const slide = Math.sin((o.phase ?? 0) * 0.5) * 2;
  for (let i = 0; i < Math.max(3, w / 11); i++) {
    const q = (rng() * 2 - 1) * 0.55;
    const reach = Math.sqrt(1 - q * q) * w * 0.27;
    const len = 4 + rng() * w * 0.2;
    const sx = px - w * 0.07 + (rng() * 2 - 1) * reach - len / 2 + slide * (i % 2 ? 1 : -1);
    const sy = py + 1 + q * h * 0.5;
    rect(ctx, sx, sy, len, 1, BLACK.sheen);
    if (i % 3 === 0) rect(ctx, sx + 2, sy + 1, len * 0.7, 1, i % 2 ? '#8d6f9c' : '#6d8f86');
    if (i % 3 === 0) rect(ctx, sx + 1, sy, 3, 1, BLACK.glint);
  }
}

/** How high the top of a tussock that holds is over its anchor. */
export const TUSSOCK_TOP = 7;

/**
 * A tussock in black water, 30px wide (a dull one 40). The anchor is the water at its middle.
 * One that `holds` is a hump of rooty earth with a flat top of green grass:
 * somebody stands `TUSSOCK_TOP` above the anchor. One that does not is a single
 * clump of limp dull grass, no earth to be seen, that goes over to one side and
 * under as `sunk` runs from 0 to 1.
 */
export function drawTussock(
  ctx: Ctx, x: number, y: number, o: { holds: boolean; sunk?: number; seed?: number; phase?: number }
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const rng = mulberry32(((o.seed ?? 1) * 1223 + 9) >>> 0);
  const sunk = o.holds ? 0 : clamp01(o.sunk ?? 0);
  if (o.holds) {
    oval(ctx, px, py + 3, 15, 4, BLACK.deep);
    // The earth of it: a lump, spreading and uneven at the water.
    const top = py - TUSSOCK_TOP;
    const bump = (d: number) => Math.round(Math.sin(d * 0.9) + Math.sin(d * 0.37 + 1));
    for (let d = -15; d < 15; d++) {
      const e = Math.sqrt(1 - (d / 15.5) ** 2);
      const t = top + Math.max(0, Math.round((Math.abs(d) - 9) * 1.3));
      const f = py + 2 + Math.round(4 * e) + (bump(d) > 0 ? 1 : 0);
      rect(ctx, px + d, t, 1, f - t, d < 4 ? '#865f42' : '#5b4033');
      if ((d + 30) % 7 === 3) rect(ctx, px + d, py + bump(d * 2), 2, 1, d < 4 ? '#a87d58' : '#7a5842');
      rect(ctx, px + d, f - 2, 1, 2, PEAT.dark);
    }
    // A few roots, crooked, out of the earth and into the water.
    for (const [d, w] of [[-9, -3], [-1, 2], [8, 3]]) {
      line(ctx, px + d, py - 1, px + d + w, py + 2, '#b08a62');
      line(ctx, px + d + w, py + 2, px + d + w, py + 5, '#8a694c');
    }
    // Turf: a flat top, hanging down over the earth in uneven tongues.
    for (let d = -12; d < 12; d++) {
      const e = Math.sqrt(1 - (d / 12.5) ** 2);
      const y0 = top - Math.round(3 * e);
      const y1 = top + Math.round(3 * e) + 1 + Math.max(0, bump(d * 1.3 + 2)) + (d % 4 ? 0 : 1);
      rect(ctx, px + d, y0, 1, y1 - y0, d < 4 ? '#5aa352' : '#43834a');
      rect(ctx, px + d, y0, 1, Math.max(1, top + Math.round(2 * e) - y0), '#86c463');
    }
    // Grass in tufts, thick at the back and on the shoulders, none in
    // front, and the middle clear for a foot.
    const tuft = (d: number, yy: number, h: number) => {
      for (const [ox, k] of [[-2, 0.6], [-1, 0.9], [0, 1], [1, 0.8], [2, 0.55]]) {
        line(ctx, px + d + ox * 0.6, yy, px + d + ox * 1.5, yy - Math.round(h * k), ox < 0 ? '#a5d977' : ox ? '#5aa352' : '#86c463');
      }
    };
    for (const [d, q, h] of [[-8, -1, 4], [-3, -2, 3], [3, -2, 3], [9, -1, 5], [-13, 3, 4], [13, 4, 4]]) tuft(d, top + q, h + rng());
    rect(ctx, px - 14, py + 5, 7, 1, BLACK.sheen);
    return;
  }
  // A clump of grass on nothing, dropping and tipping to the right as it goes.
  const down = sunk * 7;
  const tilt = 0.06 + sunk * 0.26;
  const dome = (d: number) => py - 5 * Math.sqrt(Math.max(0, 1 - (d / 13) ** 2)) + down + d * tilt;
  /** The near edge of the water it stands in. */
  const water = (d: number) => py + 3 * Math.sqrt(Math.max(0, 1 - (d / 15) ** 2));
  let l = 0;
  let r = 0;
  for (let d = -12; d <= 12; d++) if (dome(d) < water(d)) { l = Math.min(l, d); r = Math.max(r, d); }
  const mid = (l + r) / 2;
  const wide = (r - l) / 2;
  // Two even rings close about it, drawing in as the water closes over.
  if (sunk > 0.05) {
    const k = frac(o.phase ?? 0);
    for (const q of [4 + k * 3, 8 + k * 3]) {
      const rx = wide + q;
      for (let a = 0; a < TAU; a += 0.7 / rx) rect(ctx, px + mid + Math.cos(a) * rx, py + 1 + Math.sin(a) * rx * 0.38, 1, 1, q < 8 ? '#5f7d88' : '#40586a');
    }
  }
  oval(ctx, px + mid, py + 1, wide + 2, 4, BLACK.deep);
  if (sunk < 1) {
    for (let d = -11; d <= 11; d++) {
      const t = dome(d) + 1;
      const f = water(d);
      if (f > t) rect(ctx, px + d, t, 1, f - t, d < 4 ? '#5f5d3e' : '#4a4935');
    }
  }
  // Every blade comes out of the one middle, folds over and hangs, long and
  // short together. None of them stands.
  const cy = Math.min(py + 1, dome(0));
  const blades: [reach: number, up: number, fall: number][] = sunk >= 1
    ? [[-7, 1, 2], [4, 2, 3], [9, 1, 2]]
    : [[-20, 1, 7], [19, 2, 6], [-15, 3, 8], [14, 1, 8], [-11, 1, 8], [22, 3, 7], [-7, 2, 8], [9, 3, 8], [-3, 1, 7], [4, 1, 8]];
  for (const [i, [reach, up, fall]] of blades.entries()) {
    let ox = 0;
    let oy = 0;
    const c = ['#b3a970', '#8d8856', '#a39a62'][i % 3];
    for (let j = 1; j <= 10; j++) {
      const m = j / 10;
      const qx = reach * m;
      const qy = -up * Math.sin(Math.min(1, m * 1.5) * Math.PI) + fall * m * m + qx * tilt;
      if (cy + qy <= water(qx) + 1 + (i % 3)) {
        line(ctx, px + ox, cy + oy + 1, px + qx, cy + qy + 1, '#4a4935');
        line(ctx, px + ox, cy + oy, px + qx, cy + qy, c);
      }
      ox = qx;
      oy = qy;
    }
  }
}

/** A peeled stick with a strip of cloth, 20px high, set by a tussock that
 * holds. The anchor is its foot. `phase` in seconds stirs the cloth. */
export function drawMarkerStick(ctx: Ctx, x: number, y: number, o: { cloth?: string; phase?: number; lean?: number } = {}): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const c = o.cloth ?? '#f0604f';
  const lean = o.lean ?? 1;
  rect(ctx, px - 2, py, 6, 1, 'rgba(30, 26, 40, 0.4)');
  line(ctx, px + 1, py, px + 1 + lean, py - 20, PAL.woodDark);
  line(ctx, px, py, px + lean, py - 20, '#f6e7c4');
  const f = Math.floor(frac((o.phase ?? 0) * 0.7) * 2);
  rect(ctx, px + lean, py - 18, 3, 3, c);
  rect(ctx, px + lean + 2, py - 17 + f, 5, 3, c);
  rect(ctx, px + lean + 6, py - 16 - f, 3, 3, shade(c, -0.2));
}

/** Height of the boards over the line they are laid on. */
export const BOARDWALK_TOP = 4;

/**
 * Boards laid end to end over wet ground, from a towards b, two side by side and
 * 12px wide, on pegs. `built`:
 *
 *   to 0.1    nothing laid: the boards stacked by the edge at a
 *   from 0.1  pairs of boards going forward, the next one lying ready on the last
 *   1         all the way
 *
 * Not `drawFootbridge`: that has boards across two logs, and a rail.
 */
export function drawBoardWalk(
  ctx: Ctx, ax: number, ay: number, bx: number, by: number, o: { built: number }
): void {
  const b = clamp01(o.built);
  const at = along(ax, ay, bx, by, 0.5);
  const T = BOARDWALK_TOP;
  const span = Math.hypot(bx - ax, by - ay);
  const n = Math.max(2, Math.round(span / 24));
  const laid = b >= 1 ? n : b < 0.1 ? 0 : Math.max(1, Math.min(n - 1, Math.round(b * n)));
  const board = (k0: number, k1: number, s0: number, s1: number, up: number, c: string) => {
    poly(ctx, [at(k0, s0, up - 2), at(k1, s0, up - 2), at(k1, s1, up - 2), at(k0, s1, up - 2)], shade(PAL.woodDark, -0.3));
    poly(ctx, [at(k0, s0, up), at(k1, s0, up), at(k1, s1, up), at(k0, s1, up)], c);
    const p = at(k0, s0, up);
    const q = at(k1, s0, up);
    line(ctx, p[0], p[1], q[0], q[1], shade(c, 0.4));
  };
  if (!laid) {
    const k = Math.min(0.3, 24 / span);
    poly(ctx, [at(-k, -1.1), at(0, -1.1), at(0, 1.6), at(-k, 1.6)], PAL.shadow);
    for (let i = 0; i < 4; i++) {
      board(-k - (i % 2) * 0.02, -(i % 2) * 0.02, -1, -0.05, 2 + i * 3, i % 2 ? PAL.woodLight : shade(PAL.woodLight, -0.14));
      board(-k + (i % 2) * 0.02, (i % 2) * 0.02, 0.05, 1, 2 + i * 3, i % 2 ? shade(PAL.woodLight, -0.14) : PAL.woodLight);
    }
    return;
  }
  poly(ctx, [at(0, -1.3, -2), at(laid / n, -1.3, -2), at(laid / n, 1.3, -2), at(0, 1.3, -2)], 'rgba(20, 20, 32, 0.4)');
  // A bearer under every joint, sticking out both sides on its pegs.
  for (let i = 0; i <= laid; i++) {
    const k = i / n;
    const p = at(k, -1.7, 1);
    const q = at(k, 1.7, 1);
    for (const e of [p, q]) {
      rect(ctx, e[0] - 1, e[1] - 5, 3, 8, PAL.woodDark);
      rect(ctx, e[0] - 1, e[1] - 6, 3, 1, PAL.woodLight);
    }
    line(ctx, p[0], p[1], q[0], q[1], PAL.woodDark, 3);
  }
  for (let i = 0; i < laid; i++) {
    const k0 = i / n + 0.004;
    const k1 = (i + 1) / n - 1.6 / span;
    board(k0, k1, -1, -0.08, T, i % 2 ? PAL.woodLight : shade(PAL.woodLight, -0.12));
    board(k0, k1, 0.08, 1, T, i % 2 ? shade(PAL.woodLight, -0.12) : PAL.woodLight);
    for (const s of [-0.5, 0.5]) for (const k of [k0 + 2.5 / span, k1 - 3 / span]) {
      const p = at(k, s, T);
      rect(ctx, p[0], p[1], 1, 1, PAL.ink);
    }
  }
  // The next one, slid half out over what is not crossed yet.
  if (laid < n) board((laid - 0.45) / n, (laid + 0.5) / n, -0.5, 0.5, T + 3, '#eccf9f');
}

/**
 * A brushwood road over wet ground, from a towards b, 30px wide: enough for a
 * cart. `built`:
 *
 *   to 0.1    nothing laid: cut branches heaped by the edge at a
 *   from 0.1  branches laid crosswise, leaf on. The far end is loose, and what
 *             is behind that is trodden flat
 *   1         trodden in all the way, with two wheel marks along it
 */
export function drawBrushRoad(
  ctx: Ctx, ax: number, ay: number, bx: number, by: number, o: { built: number; seed?: number }
): void {
  const b = clamp01(o.built);
  const at = along(ax, ay, bx, by, 0.98);
  const rng = mulberry32(((o.seed ?? 8) * 2741) >>> 0);
  const span = Math.hypot(bx - ax, by - ay);
  const greens = ['#4b9a63', '#77bd62', '#357a58'];
  const barks = ['#8a6340', '#a87a50', '#6d4b38'];
  /** One branch from p to q with leaf left on it at the q end. */
  const branch = (p: Pt, q: Pt, i: number, leafy: number, th = 2) => {
    line(ctx, p[0], p[1] + th, q[0], q[1] + th, '#33293a');
    line(ctx, p[0], p[1], q[0], q[1], barks[i % 3], th);
    line(ctx, p[0], p[1], p[0] + (q[0] - p[0]) * 0.8, p[1] + (q[1] - p[1]) * 0.8, shade(barks[i % 3], 0.3));
    for (let j = 0; j < leafy; j++) {
      const k = 0.72 + (j / Math.max(1, leafy)) * 0.36;
      rect(ctx, p[0] + (q[0] - p[0]) * k - 2 + rng() * 2, p[1] + (q[1] - p[1]) * k - 2 + rng() * 3, 4, 2, greens[(i + j) % 3]);
    }
  };
  if (b < 0.1) {
    const c = at(-0.02 - 8 / span, 0);
    oval(ctx, c[0], c[1] + 2, 20, 6, PAL.shadow);
    for (let i = 0; i < 16; i++) {
      const up = (i / 16) * 13;
      const w = 19 - up * 0.7;
      const s = i % 2 ? 1 : -1;
      branch([c[0] - s * w, c[1] - up + rng() * 4], [c[0] + s * w, c[1] - up - 3 + rng() * 6], i, 5);
    }
    return;
  }
  const end = b;
  const trod = b >= 1 ? 1 : Math.max(0, b - Math.min(0.3, 26 / span));
  // The bed: dark and wet, ragged at the sides.
  const n = Math.max(4, Math.round((span * end) / 4));
  const side = (s: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => at((end * i) / n, s * (1.06 + (i % 2) * 0.12)));
  poly(ctx, [...side(-1), ...side(1).reverse()], '#3a2f36');
  // Branches crosswise, close together. Butt ends to alternate sides.
  const gap = 2.6;
  const count = Math.round((span * end) / gap);
  for (let i = 0; i < count; i++) {
    const k = ((i + 0.5) * gap) / span;
    const loose = k > trod;
    const skew = (rng() - 0.5) * (loose ? 9 : 2.4);
    const s = i % 2 ? 1 : -1;
    const o1 = 1.02 + rng() * (loose ? 0.4 : 0.16);
    const p = at(k - skew / span, -s * o1, loose ? 2 : 0);
    const q = at(k + skew / span, s * o1, loose ? 3 : 0);
    branch(p, q, i + Math.floor(rng() * 2), loose ? 4 : i % 3 === 0 ? 2 : 0);
  }
  if (trod <= 0) return;
  // Trodden: earth and crushed bark filling the middle, the ends still showing.
  const m = Math.max(3, Math.round((span * trod) / 5));
  const tread = (s0: number, s1: number, c: string) => {
    const up: Pt[] = [];
    const dn: Pt[] = [];
    for (let i = 0; i <= m; i++) {
      up.push(at((trod * i) / m, s0 + (i % 2) * 0.1));
      dn.push(at((trod * i) / m, s1 - (i % 2) * 0.1));
    }
    poly(ctx, [...up, ...dn.reverse()], c);
  };
  tread(-0.66, 0.66, '#a07b57');
  tread(-0.52, 0.42, '#bd966b');
  for (let i = 0; i < (span * trod) / 3; i++) {
    const k = rng() * trod;
    const q = (rng() * 2 - 1) * 0.5;
    const p = at(k, q);
    const r = at(k, q + 0.3);
    line(ctx, p[0], p[1], r[0], r[1], i % 2 ? '#8a6340' : '#dcb88a');
  }
  if (b >= 1) {
    for (const s of [-0.38, 0.3]) {
      const p = at(0, s);
      const q = at(1, s);
      line(ctx, p[0], p[1], q[0], q[1], '#7d5c41', 2);
    }
  }
}

/** A peat spade: long, with a narrow blade and a wing. The anchor is where the
 * blade goes in; `up` is how much blade still shows. `lean` is how far over to
 * the right its handle goes, for one propped against something. */
export function drawPeatSpade(ctx: Ctx, x: number, y: number, up = 3, lean = 2): void {
  const px = Math.round(x);
  const py = Math.round(y);
  rect(ctx, px - 2, py - up, 6, up, '#7b8494');
  rect(ctx, px - 2, py - up, 2, up, '#c8cfda');
  rect(ctx, px + 4, py - up, 3, Math.min(2, up), '#c8cfda'); // the wing
  line(ctx, px + 1, py - up, px + 1 + lean, py - up - 19, PAL.woodDark, 1);
  line(ctx, px, py - up, px + lean, py - up - 19, '#e8c793', 1);
  rect(ctx, px - 3 + lean, py - up - 21, 8, 2, PAL.woodLight);
  rect(ctx, px - 3 + lean, py - up - 19, 8, 1, PAL.woodDark);
}

/** The foot of the cut part of the bank, where somebody stands to dig. */
export const PEAT_FACE: Pt = [2, 7];

/**
 * A bank of peat, 84px wide and 26 high. The anchor is the foot of its face, at
 * the middle. `cut` 0 is as it was found: heather on top, and a
 * weathered face in layers, with the old spade propped against it.
 * From there to 1 it goes back in steps, square and wet, with the marks of the
 * spade in rows. Once cut, the spade stands in the floor. `spade` false leaves it out.
 */
export function drawPeatBank(
  ctx: Ctx, x: number, y: number, o: { cut?: number; spade?: boolean; seed?: number } = {}
): void {
  const cut = clamp01(o.cut ?? 0);
  const px = Math.round(x);
  const py = Math.round(y);
  const rng = mulberry32(((o.seed ?? 3) * 8117) >>> 0);
  const W = 42;
  const H = 24;
  poly(ctx, [[px - W - 2, py], [px - 10, py + 8], [px + W + 6, py + 4], [px + W + 4, py - 6], [px - W, py - 8]], PAL.shadow);
  const topAt = (d: number) => -H * (1 - 0.55 * Math.pow(Math.abs(d) / W, 4)) + Math.round(Math.sin(d * 0.35) * 1.2);
  // The turf on top, 15 deep, brown with heather.
  for (let d = -W; d < W; d++) {
    const t = topAt(d);
    const deep = 17 * Math.sqrt(1 - (d / W) ** 2);
    rect(ctx, px + d, py + t - deep, 1, deep + 3, '#7f9466');
    rect(ctx, px + d, py + t - deep, 1, 2, '#9db07c');
  }
  // The face: turf roots over dark peat, darker the lower it goes.
  for (let d = -W; d < W; d++) {
    const t = Math.round(topAt(d));
    const f = Math.round(4 * Math.sqrt(1 - (d / W) ** 2));
    const right = d > W * 0.35;
    rect(ctx, px + d, py + t, 1, f - t, right ? shade(PEAT.dark, -0.2) : PEAT.dark);
    rect(ctx, px + d, py + t, 1, 6, right ? shade(PEAT.mid, -0.2) : PEAT.mid);
    rect(ctx, px + d, py + f - 5, 1, 5, right ? '#1f181d' : PEAT.wet);
    if (d % 3 === 0) rect(ctx, px + d, py + t, 1, 3 + Math.floor(rng() * 5), '#8a7050');
  }
  if (cut <= 0) {
    // Laid down in layers, each its own colour and its own thickness, broken
    // here and there where the face has slumped.
    const beds: [number, number, string][] = [
      [0.3, 2, PEAT.lit], [0.44, 3, PEAT.wet], [0.58, 2, PEAT.dry], [0.72, 2, PEAT.wet], [0.84, 1, PEAT.mid],
    ];
    for (const [i, [k, th, c]] of beds.entries()) {
      for (let d = -W + 3; d < W - 3; d++) {
        const t = topAt(d);
        const f = 4 * Math.sqrt(1 - (d / W) ** 2);
        const slip = Math.floor((d + 60 + i * 5) / 17) % 2;
        if ((d + 70 + i * 13) % 29 < 2) continue;
        rect(ctx, px + d, py + t + (f - t) * k + slip, 1, th, d > W * 0.35 ? shade(c, -0.24) : c);
      }
    }
    // What has crumbled off it, along the foot.
    for (let i = 0; i < 9; i++) {
      const d = -34 + i * 8 + rng() * 3;
      const f = 4 * Math.sqrt(1 - (d / W) ** 2);
      rect(ctx, px + d, py + f - 1, 5, 3, PEAT.dark);
      rect(ctx, px + d, py + f - 2, 4, 1, PEAT.dry);
    }
  } else {
    // Benches taken out of it, each square and each further back than the one
    // under it, a brick narrower at both ends. Cut peat is black and wet, and
    // shows the end of every brick that is next to come.
    const half = Math.round(13 + 17 * cut);
    const deep = cut < 0.7 ? 1 : 2;
    const lip = Math.round(topAt(0));
    const bench = (w: number, top: number, foot: number) => {
      for (let d = -w; d < w; d++) {
        // The ends go in brick by brick, not in one line.
        const j = Math.abs(d) > w - 6 ? 3 : 0;
        rect(ctx, px + d, py + top + j, 1, foot - top - j, d > w * 0.5 ? '#2a1f24' : PEAT.wet);
      }
      for (let q = top + 1, r = 0; q + 4 <= foot; q += 5, r++) {
        for (let d = -w + (r % 2 ? 4 : 1); d + 6 < w; d += 8) {
          if (Math.abs(d + 3) > w - 6 && r === 0) continue;
          rect(ctx, px + d, py + q, 7, 4, d > w * 0.4 ? '#46332f' : PEAT.mid);
          rect(ctx, px + d, py + q, 7, 1, d > w * 0.4 ? PEAT.mid : PEAT.lit);
          rect(ctx, px + d + 6, py + q + 1, 1, 3, PEAT.dark);
        }
      }
    };
    const tread = (w: number, top: number, n: number) => {
      poly(ctx, [[px - w, py + top], [px + w, py + top], [px + w + 5, py + top + n], [px - w - 5, py + top + n]], PEAT.dark);
      rect(ctx, px - w + 5, py + top + 2, w * 0.7, 1, BLACK.sheen);
      rect(ctx, px - w + 1, py + top, w * 2 - 2, 1, '#1f181d');
    };
    if (deep > 1) {
      bench(half - 9, lip - 7, lip + 4);
      tread(half - 9, lip + 4, 5);
      bench(half - 2, lip + 9, 0);
      tread(half - 2, 0, 9);
    } else {
      bench(half, lip + 2, -6);
      tread(half, -6, 11);
    }
    // Turf hanging over the top of the cut.
    const w = deep > 1 ? half - 9 : half;
    const e = deep > 1 ? lip - 8 : lip + 1;
    for (let d = -w; d < w; d++) rect(ctx, px + d, py + e, 1, 2 + (Math.sin(d * 1.7) > 0 ? 2 : 0), d % 4 ? '#7f9466' : '#9db07c');
  }
  // Heather on the turf, over the cut too where it hangs.
  for (let i = 0; i < 15; i++) {
    const d = -36 + i * 5.2 + rng() * 2;
    const r = 8 + 9 * Math.sqrt(1 - (d / W) ** 2);
    const q = topAt(d) - 1 - rng() * (r - 5);
    if (cut > 0 && Math.abs(d) < 12 + 18 * cut) continue;
    oval(ctx, px + d, py + q, 3, 2, '#5f7a55');
    rect(ctx, px + d - 3, py + q - 3, 5, 2, i % 2 ? '#b07ab0' : '#8f5f98');
    rect(ctx, px + d - 1, py + q - 4, 2, 1, '#dcaad6');
  }
  if (o.spade ?? true) {
    if (cut > 0) drawPeatSpade(ctx, px + 7 + 7 * cut, py + (cut < 0.7 ? 2 : 5), 5);
    else drawPeatSpade(ctx, px + 9, py + 8, 7, 9);
  }
}

/** One cut brick of peat, 12 by 9. (x, y) is the near corner of its foot. */
function brick(ctx: Ctx, x: number, y: number, dry: number, turn = false): void {
  const c = mix(PEAT.dark, PEAT.dry, dry);
  const a = turn ? 4 : 8;
  const b = turn ? 8 : 4;
  poly(ctx, [[x - a, y - a / 2], [x, y], [x, y - 4], [x - a, y - a / 2 - 4]], c);
  poly(ctx, [[x, y], [x + b, y - b / 2], [x + b, y - b / 2 - 4], [x, y - 4]], shade(c, -0.36));
  poly(ctx, [[x - a, y - a / 2 - 4], [x, y - 4], [x + b, y - b / 2 - 4], [x + b - a, y - (a + b) / 2 - 4]], shade(c, 0.3));
  line(ctx, x - a, y - a / 2 - 4, x, y - 4, shade(c, 0.5));
}

/**
 * Cut peat laid out to dry, in rows, each brick clear of the next: 58px wide at
 * the full 12. The anchor is the middle. `dry` runs from 0, black and shining
 * wet, to 1, brown; from 0.5 they are built up in threes, two and one across.
 */
export function drawPeatBricks(ctx: Ctx, x: number, y: number, o: { count: number; dry?: number }): void {
  const n = Math.max(0, Math.min(12, Math.round(o.count)));
  const dry = clamp01(o.dry ?? 0);
  const px = Math.round(x);
  const py = Math.round(y);
  if (dry >= 0.5) {
    // Built up in threes, two and one across them, with the wind going through.
    for (let i = 0; i < Math.ceil(n / 3); i++) {
      const cx = px + [-16, 14, -12, 18][i];
      const cy = py + [-6, -6, 10, 10][i];
      poly(ctx, diamond(cx - 1, cy - 1, 28), PAL.shadow);
      const have = Math.min(3, n - i * 3);
      brick(ctx, cx + 4, cy - 5, dry);
      if (have > 1) brick(ctx, cx - 4, cy, dry);
      if (have > 2) brick(ctx, cx - 3, cy - 5, dry, true);
    }
    return;
  }
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 4);
    const col = i % 4;
    const bx = px - 18 + col * 14 - row * 4;
    const by = py - 5 + col * 1 + row * 9;
    poly(ctx, diamond(bx - 1, by - 1, 18), PAL.shadow);
    brick(ctx, bx, by, dry);
    if (dry < 0.3) rect(ctx, bx - 5, by - 8, 4, 1, BLACK.sheen);
  }
}

/**
 * A stack of dry peat, 40px wide and 30 high when full, built like a wall with
 * the bricks laid crosswise course by course and a turf roof on. The anchor is
 * the middle of its foot. `full` 0 is nothing; it goes up a course at a time and
 * is roofed at 1.
 */
export function drawPeatStack(ctx: Ctx, x: number, y: number, full: number): void {
  const f = clamp01(full);
  if (f <= 0) return;
  const px = Math.round(x);
  const py = Math.round(y);
  const rows = f >= 1 ? 6 : Math.max(1, Math.round(f * 6));
  const last = f >= 1 ? 1 : 0;
  poly(ctx, [[px - 22, py - 3], [px - 2, py + 7], [px + 25, py - 5], [px + 6, py - 12]], PAL.shadow);
  // Two faces of a long heap: the long one lit, the short one not.
  for (let r = 0; r < rows; r++) {
    const inset = r * 0.9;
    const b = py - r * 4;
    const L: Pt = [px - 20 + inset, b - 4];
    const M: Pt = [px + 4, b + 6 - inset * 0.4];
    const R: Pt = [px + 20 - inset, b - 2];
    const up = 4;
    poly(ctx, [L, M, [M[0], M[1] - up], [L[0], L[1] - up]], r % 2 ? PEAT.dry : shade(PEAT.dry, -0.1));
    poly(ctx, [M, R, [R[0], R[1] - up], [M[0], M[1] - up]], r % 2 ? PEAT.dark : shade(PEAT.dark, -0.12));
    line(ctx, L[0], L[1] - 1, M[0], M[1] - 1, PEAT.wet);
    line(ctx, M[0], M[1] - 1, R[0], R[1] - 1, '#1f181d');
    for (let i = 0; i < 5; i++) {
      const k = (i + (r % 2 ? 0.55 : 0.1)) / 5;
      rect(ctx, L[0] + (M[0] - L[0]) * k, L[1] + (M[1] - L[1]) * k - up, 1, up - 1, PEAT.wet);
      rect(ctx, L[0] + (M[0] - L[0]) * k + 1, L[1] + (M[1] - L[1]) * k - up, 3, 1, PEAT.lit);
    }
    for (const k of r % 2 ? [0.3, 0.75] : [0.5]) rect(ctx, M[0] + (R[0] - M[0]) * k, M[1] + (R[1] - M[1]) * k - up, 1, up - 1, '#1f181d');
  }
  const t = py - rows * 4;
  const inset = (rows - 1) * 0.9;
  const top: Pt[] = [[px - 20 + inset, t - 4], [px + 4, t + 6 - inset * 0.4], [px + 20 - inset, t - 2], [px - 3, t - 11 + inset * 0.4]];
  poly(ctx, top, PEAT.lit);
  if (!last) {
    // The course being laid: a few bricks on top, not to the end.
    for (const [dx, dy] of [[-8, -3], [0, 1], [2, -5]]) brick(ctx, px + dx, t + dy, 1);
    return;
  }
  // Turf over it against the rain.
  poly(ctx, [[top[0][0] - 2, top[0][1] + 2], [top[1][0], top[1][1] + 3], [top[2][0] + 2, top[2][1] + 2], [px + 7, t - 12], [px - 8, t - 13]], '#5d9a5f');
  poly(ctx, [[top[0][0] - 2, top[0][1] + 1], [top[1][0], top[1][1] + 1], [px + 2, t - 11], [px - 8, t - 13]], '#86c274');
  for (let i = 0; i < 7; i++) rect(ctx, top[0][0] + i * 3.2, top[0][1] + 2 + i * 1.3, 1, 3, '#5d9a5f');
}

export type PeatFireState = 'fresh' | 'burning';

/**
 * A peat fire: low, wide, and lit from inside. 40px across and 14 high, with no
 * ring of stones and next to no flame, so it is never taken for `drawFire`.
 *
 *   fresh    bricks just banked over the lit ones: dark, red only in the
 *            seams between them, and a lot of blue smoke
 *   burning  the same heap glowing through, as it does until morning
 *
 * The anchor is the middle of its foot. `phase` is in seconds, and slow. `part`
 * 'shine' is only what gives light, to draw again over the dark.
 */
export function drawPeatFire(
  ctx: Ctx, x: number, y: number, state: PeatFireState, phase = 0, part: 'all' | 'shine' = 'all'
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const all = part === 'all';
  const hot = state === 'burning';
  const breath = 0.5 + 0.5 * Math.sin(phase * 1.1);
  // Rows of bricks, back to front: [middle, foot, half width, height].
  const heap: [number, number, number, number][] = [
    [-9, -7, 6, 6], [4, -8, 7, 6], [-1, -3, 6, 9], [-15, -2, 5, 5], [13, -3, 6, 6],
    [-8, 1, 6, 6], [6, 1, 7, 6],
  ];
  if (all) {
    oval(ctx, px, py, 23, 8, 'rgba(50, 38, 52, 0.35)');
    oval(ctx, px, py - 1, 19, 6, hot ? '#a3948f' : '#7c7078'); // ash, pale and fine
    oval(ctx, px, py - 2, 17, 5, '#1f161b');
  }
  // The heart of it, showing in every gap.
  const red = '#c22f1c';
  const deep = '#ee5a24';
  oval(ctx, px, py - 3, hot ? 17 : 11, hot ? 5 : 3, red);
  if (hot) oval(ctx, px, py - 4, 13, 5, deep);
  for (const [i, [dx, dy, w, h]] of heap.entries()) {
    const l = px + dx - w;
    const t = py + dy - h;
    if (all) {
      rect(ctx, l, t, w * 2 - 1, h, hot ? '#4a2a28' : '#33262a');
      rect(ctx, l, t, w * 2 - 1, 2, hot ? '#6e4238' : PEAT.mid);
      rect(ctx, l + w * 2 - 3, t + 1, 2, h - 1, '#1f161b');
    } else {
      // Bricks stay dark against the glow.
      rect(ctx, l, t, w * 2 - 1, h, hot ? '#34191c' : '#1d1420');
    }
    if (hot) {
      // Glowing along the foot and up the cracks, two bricks at a time.
      const c = (i + Math.floor(phase * 0.7)) % 3 === 0 ? '#ff8236' : deep;
      rect(ctx, l, t + h - 2, w * 2 - 1, 2, c);
      rect(ctx, l + 2, t + h - 1, w * 2 - 5, 1, '#ff9a48');
      rect(ctx, l + w - 1 + (i % 2) * 2, t + 1, 1, h - 2, deep);
      rect(ctx, l + 2, t, 3, 1, red);
    } else {
      rect(ctx, l + 1, t + h - 1, w * 2 - 4, 1, i % 2 ? red : deep);
    }
  }
  if (hot) {
    // A blue-edged lick or two, no higher than a finger.
    for (const [dx, k] of [[-3, 0], [8, 1.7]]) {
      const up = Math.round(1 + 2 * Math.abs(Math.sin(phase * 1.3 + k)));
      rect(ctx, px + dx, py - 11 - up, 2, up + 1, '#ff8a3c');
      rect(ctx, px + dx, py - 12 - up, 1, 1, '#ffc27a');
    }
    if (breath > 0.6) rect(ctx, px - 11, py - 3, 3, 1, '#ffd08a');
  }
  if (!all) return;
  // Smoke, slow, thick and blue.
  const n = hot ? 5 : 8;
  for (let i = 0; i < n; i++) {
    const k = frac(phase * 0.16 + i / n);
    const r = 2 + k * (hot ? 5 : 7);
    const a = ((hot ? 0.42 : 0.6) * (1 - k) * Math.min(1, k * 6)).toFixed(2);
    const sx = px + Math.sin(k * 4 + 1) * 5 + k * 9 - 2;
    oval(ctx, sx, py - 13 - k * 34, r, r * 0.8, `rgba(112, 138, 196, ${a})`);
    oval(ctx, sx - 1, py - 14 - k * 34, r * 0.6, r * 0.45, `rgba(176, 196, 232, ${a})`);
  }
}

/** The light of a burning peat fire; `y` is its foot. Redder and steadier than
 * a wood fire's, so give it no `flicker`. `k` 0.5 is right for a fresh one. */
export const peatLight = (x: number, y: number, k = 1): Light =>
  ({ x, y: y - 2, r: 56 + 34 * clamp01(k), strength: 0.4 + 0.58 * clamp01(k), tint: '#ff7a48' });

/* ========================================================================== *
 * the black water
 * ========================================================================== */

const LAKE = { mud: '#8a7a5c', shoal: '#4f7a80', edge: '#33606b', mid: '#264a58', deep: '#1b3644', sheen: '#7fb2ba' } as const;

/**
 * Still, dark water with reeds round it: a lake, or as much of one as shows.
 * The anchor is its middle, `w` across and `h` down. `layer` 'water' is
 * everything that lies flat and the reeds on the far shore; 'near' is the reeds
 * on the near shore, for after whatever floats. `phase` in seconds.
 */
export function drawBlackWater(
  ctx: Ctx, x: number, y: number,
  o: { w?: number; h?: number; seed?: number; phase?: number; reeds?: number; layer?: 'all' | 'water' | 'near' } = {}
): void {
  const w = o.w ?? 200;
  const h = o.h ?? w * 0.5;
  const seed = o.seed ?? 1;
  const layer = o.layer ?? 'all';
  const px = Math.round(x);
  const py = Math.round(y);
  const reeds = clamp01(o.reeds ?? 1);
  const rim = pond(px, py, w, h, seed, -1);
  if (layer !== 'near') {
    poly(ctx, pond(px, py, w, h, seed, 5), LAKE.mud);
    poly(ctx, pond(px, py, w, h, seed, 2), shade(LAKE.mud, -0.34));
    poly(ctx, pond(px, py + 1, w, h, seed, 0), LAKE.shoal);
    poly(ctx, pond(px, py + 1, w, h, seed, -4), LAKE.edge);
    poly(ctx, pond(px, py + 1, w, h, seed, -11), LAKE.mid);
    poly(ctx, pond(px, py + 1, w, h, seed, -21), LAKE.deep);
    const rng = mulberry32((seed * 1187) >>> 0);
    const slide = Math.sin((o.phase ?? 0) * 0.4) * 2;
    for (let i = 0; i < (w * h) / 900; i++) {
      const a = rng() * TAU;
      const r = Math.sqrt(rng()) * 0.74;
      const len = 4 + rng() * 10;
      rect(ctx, px + Math.cos(a) * r * w * 0.5 - len / 2 + slide * (i % 2 ? 1 : -1), py + Math.sin(a) * r * h * 0.5, len, 1, i % 3 ? '#3f6f7b' : LAKE.sheen);
    }
  }
  const rng = mulberry32((seed * 3203) >>> 0);
  const clumps = rim
    .map((p, i) => ({ p, i, on: rng() < 0.68 * reeds }))
    .filter((c) => c.on)
    .sort((a, b) => a.p[1] - b.p[1]);
  for (const { p, i } of clumps) {
    const near = p[1] > py + h * 0.06;
    if (layer === 'water' ? near : layer === 'near' ? !near : false) continue;
    const s = 1 + (i % 6);
    stamp(ctx, once(`reeds-${s}`, () => buildReeds(s)), p[0], p[1] + 1);
    stamp(ctx, once(`reeds-${s + 7}`, () => buildReeds(s + 7)), p[0] + 6, p[1] + 3);
  }
}

/** Round the trap: in along the left arm, right round the pen by the back, and
 * out along the right arm. The foot of every stake, from the anchor. */
const ARM = 5;
const TRAP: Pt[] = (() => {
  const pts: Pt[] = [];
  for (let i = 0; i < ARM; i++) pts.push([-50 + i * 8.4, 21 - i * 2]);
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * (0.61 + (i / 14) * 1.78);
    pts.push([Math.cos(a) * 28, Math.sin(a) * 15 - 3]);
  }
  for (let i = ARM - 1; i >= 0; i--) pts.push([50 - i * 8.4, 21 - i * 2]);
  return pts;
})();

/**
 * A fish trap in shallow water: a round pen of stakes with a gap at the front,
 * and an arm out from each side of the gap to lead them in. 102px wide. The anchor is the
 * water at its middle. `built`:
 *
 *   to 0.4    stakes going in, from the left
 *   to 0.95   all of them in, and withies woven between, from the water up
 *   1         finished, with a bound rim, and set
 *
 * `fish` from 0 to 1 is how full it is, up to three, and shows once it is set.
 */
export function drawFishTrap(
  ctx: Ctx, x: number, y: number, o: { built: number; fish?: number; phase?: number }
): void {
  const b = clamp01(o.built);
  if (b <= 0) return;
  const px = Math.round(x);
  const py = Math.round(y);
  const phase = o.phase ?? 0;
  const count = b >= 0.4 ? TRAP.length : Math.max(1, Math.round((b / 0.4) * TRAP.length));
  const high = b >= 1 ? 8 : Math.round(clamp01((b - 0.4) / 0.55) * 7);
  const withy = ['#c89a5c', '#9a6f42', '#e2bd80'];
  const wall = (m: Pt, n: Pt, i: number) => {
    // Woven: over one stake and under the next, row by row.
    const len = Math.max(1, Math.round(Math.max(Math.abs(n[0] - m[0]), Math.abs(n[1] - m[1]))));
    for (let q = 0; q < high; q++) {
      const c = withy[(q >> 1) % 2 === i % 2 ? (q % 2 ? 1 : 0) : q % 2 ? 1 : 2];
      const rim = b >= 1 && q === high - 1;
      for (let s = 0; s <= len; s++) rect(ctx, px + m[0] + ((n[0] - m[0]) * s) / len, py + m[1] + ((n[1] - m[1]) * s) / len - q, 1, 1, rim ? '#f3dcb0' : c);
    }
  };
  const stake = ([dx, dy]: Pt, i: number) => {
    const up = 11 + (i * 5) % 3;
    rect(ctx, px + dx - 1, py + dy + 1, 5, 1, LAKE.sheen);
    rect(ctx, px + dx, py + dy - up, 2, up + 1, '#a87a50');
    rect(ctx, px + dx + 1, py + dy - up, 1, up + 1, '#5b4031');
    rect(ctx, px + dx, py + dy - up, 2, 1, '#f3dcb0');
  };
  const order = TRAP.slice(0, count).map((p, i) => ({ p, i })).sort((m, n) => m.p[1] - n.p[1]);
  const behind = order.filter((s) => s.p[1] < 0);
  const front = order.filter((s) => s.p[1] >= 0);
  const run = (set: typeof order) => {
    for (const { p, i } of set) {
      if (high > 0 && i + 1 < count && i + 1 < TRAP.length) wall(p, TRAP[i + 1], i);
    }
    for (const { p, i } of set) stake(p, i);
  };
  run(behind);
  if (b >= 1) {
    // Up to three, each with room to be seen whole, idling on the spot.
    const n = Math.round(clamp01(o.fish ?? 0) * 3);
    for (const [i, [dx, dy, s]] of ([[-9, -9, 1], [11, -7, -1], [1, 0, 1]] as const).slice(0, n).entries()) {
      const fx = px + dx + Math.round(Math.sin(phase * 0.8 + i * 2));
      const fy = py + dy;
      const wag = Math.sin(phase * 3 + i) > 0 ? 1 : 0;
      const r = (ax: number, ay: number, w: number, h: number, c: string) => rect(ctx, s > 0 ? fx + ax : fx - ax - w, fy + ay, w, h, c);
      const body = '#a9c3c2';
      r(-4, -3, 9, 6, body);
      r(-6, -2, 13, 4, body);
      r(7, -1, 1, 2, body);
      r(-4, -3, 9, 1, '#5d8893');
      r(-6, -2, 2, 1, '#5d8893');
      r(5, -2, 2, 1, '#5d8893');
      r(-3, 2, 7, 1, '#f0f3e4');
      // The tail: a narrow wrist, then a broad fork.
      r(-8, -1, 2, 2, body);
      r(-9, -2 + wag, 1, 3, '#5d8893');
      r(-10, -3 + wag, 1, 2, '#5d8893');
      r(-10, 1 + wag, 1, 2, '#5d8893');
      r(-11, -4 + wag, 1, 2, '#5d8893');
      r(-11, 2 + wag, 1, 2, '#5d8893');
      // Gill and eye.
      r(2, -2, 1, 4, '#5d8893');
      r(4, -2, 2, 2, '#fff6d8');
      r(5, -2, 1, 1, PAL.ink);
    }
  }
  run(front);
}

/** The way from one bearing towards another by the short side, for a shape
 * that turns to a light: `k` 0 is still `from`, 1 is all the way round. */
export function turnTowards(from: number, to: number, k: number): number {
  const d = ((((to - from + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  return from + d * clamp01(k);
}

/**
 * A long fish under the surface: a dark shape, 40px, with a dim line where its
 * back is. The anchor is its middle. `dir` is where its nose points on the
 * screen. `phase` 1 is one sweep of the tail. `deep` 0 is just under and 1 is
 * nearly out of sight. `part` 'shine' is the line of the back and the eye, which
 * can still be made out past the light.
 */
export function drawUnderFish(
  ctx: Ctx, x: number, y: number,
  o: { dir?: number; phase?: number; deep?: number; len?: number; part?: 'all' | 'shine' } = {}
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const dir = o.dir ?? 0;
  const len = o.len ?? 40;
  const deep = clamp01(o.deep ?? 0);
  const all = (o.part ?? 'all') === 'all';
  const c = Math.cos(dir);
  const s = Math.sin(dir);
  const sweep = (k: number) => Math.sin(phase * TAU - k * 3) * k * k * 4;
  const phase = o.phase ?? 0;
  /** `k` 0 at the nose, 1 at the tail; `off` to one side. */
  const at = (k: number, off: number): Pt => {
    const a = (0.5 - k) * len;
    const b = off + sweep(k);
    return [px + a * c - b * s, py + (a * s + b * c) * 0.62];
  };
  const widthAt = (k: number) => (k < 0.3 ? 1 + 3 * Math.sqrt(k / 0.3) : k < 0.88 ? 4 - 3 * ((k - 0.3) / 0.58) : 1 + (k - 0.88) * 30);
  const outline = (grow: number): Pt[] => {
    const l: Pt[] = [];
    const r: Pt[] = [];
    for (let i = 0; i <= 14; i++) {
      const w = widthAt(i / 14) + grow;
      l.push(at(i / 14, -w));
      r.push(at(i / 14, w));
    }
    return [...l, ...r.reverse()];
  };
  ctx.save();
  const a = ctx.globalAlpha;
  if (all) {
    ctx.globalAlpha = a * (0.5 - 0.35 * deep);
    poly(ctx, outline(1.6), '#6a9aa2'); // the water moved aside
    ctx.globalAlpha = a * (0.95 - 0.55 * deep);
    poly(ctx, outline(0), '#0d1a24');
    // Fins, one each side.
    for (const q of [-1, 1]) poly(ctx, [at(0.26, q * 3), at(0.36, q * 6), at(0.38, q * 3)], '#0d1a24');
  }
  ctx.globalAlpha = a * (all ? 0.7 - 0.45 * deep : 0.5 - 0.35 * deep);
  for (let i = 0; i <= 18; i++) {
    const p = at(0.2 + i * 0.03, -1);
    rect(ctx, p[0], p[1], 1, 1, '#587f8a');
  }
  const e = at(0.08, -1);
  rect(ctx, e[0], e[1], 1, 1, '#f3f1c8');
  ctx.restore();
}

/** Where the hands are when a person facing you holds the fish. */
const HELD_UP = 8;

/**
 * A big fish out of the water, 34px long: more than somebody's own height.
 *
 *   lying  on its side on the ground; the anchor is the ground under its middle
 *   held   across the front of whoever has it, `skin` hands under it; give it
 *          the person's own anchor and draw it straight after them, front view
 */
export function drawBigFish(
  ctx: Ctx, x: number, y: number,
  o: { pose: 'lying' | 'held'; faceRight?: boolean; skin?: string }
): void {
  const px = Math.round(x);
  const held = o.pose === 'held';
  const py = Math.round(y) - (held ? HELD_UP : 5);
  const right = o.faceRight ?? true;
  const r = (dx: number, dy: number, w: number, h: number, c: string) =>
    rect(ctx, right ? px + dx : px - dx - w + 1, py + dy, w, h, c);
  if (!held) oval(ctx, px, py + 5, 17, 2, PAL.shadow);
  // Depth of the body for every column, tail to nose.
  const up = [1, 1, 2, 2, 3, 3, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 4, 4, 4, 3, 3, 2, 2, 1];
  for (let i = 0; i < up.length; i++) {
    const d = -9 + i;
    const u = up[i];
    const lo = Math.max(1, u - 1);
    r(d, -u, 1, u + lo, '#7fa3a4');
    r(d, -u, 1, Math.max(1, Math.round(u * 0.6)), '#3f6470');
    r(d, lo - Math.ceil(lo / 2), 1, Math.ceil(lo / 2), '#f0f3e4');
    if (i % 3 === 1 && u > 2) r(d, -u + 2, 1, 1, '#1f3b47'); // barred along the back
  }
  // Tail, a broad fork.
  for (let i = 0; i < 6; i++) {
    r(-10 - i, -1 - i, 2, 3, '#3f6470');
    r(-10 - i, i - 1, 2, 3, '#5d8288');
  }
  // Fins, warm, and a gill, an eye and a long under-jaw.
  r(-7, -5, 5, 2, '#c9764a');
  r(-7, -6, 3, 1, '#c9764a');
  r(-3, 4, 4, 2, '#c9764a');
  r(7, 3, 4, 3, '#c9764a');
  r(8, -3, 1, 6, '#2c4c58');
  r(11, -2, 2, 2, '#ffd24a');
  r(12, -2, 1, 1, PAL.ink);
  r(13, 1, 4, 1, PAL.ink);
  r(12, 2, 4, 1, '#f0f3e4');
  if (held) {
    const skin = o.skin ?? '#e9c39c';
    for (const d of [-6, 4]) {
      r(d, 1, 3, 4, skin);
      r(d, 4, 3, 1, shade(skin, -0.24));
    }
  }
}

/**
 * A clay jar of oil, 20px high, with two ears and a run of oil down the side.
 * Stopped, or with `lit` above 0 a wick in its mouth and a small flame on it: a
 * lamp. The anchor is its foot. `part` 'shine' is the flame and the lit neck.
 */
export function drawOilJar(
  ctx: Ctx, x: number, y: number, o: { lit?: number; phase?: number; part?: 'all' | 'shine' } = {}
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const lit = clamp01(o.lit ?? 0);
  if ((o.part ?? 'all') === 'all') {
    const clay = '#c46f4a';
    oval(ctx, px + 1, py, 8, 2, PAL.shadow);
    const rows = [2, 2, 2, 3, 5, 6, 7, 7, 7, 6, 6, 5, 5, 4, 4];
    // Ears, standing out from the neck to the shoulder.
    for (const s of [-1, 1]) {
      const c = s < 0 ? shade(clay, 0.2) : shade(clay, -0.34);
      rect(ctx, px + (s < 0 ? -6 : 2), py - 14, 4, 1, c);
      rect(ctx, px + (s < 0 ? -7 : 5), py - 13, 2, 5, c);
    }
    for (const [i, w] of rows.entries()) {
      const yy = py - 15 + i + 1;
      rect(ctx, px - w, yy, w * 2, 1, clay);
      rect(ctx, px - w, yy, Math.max(1, w - 3), 1, shade(clay, 0.32));
      rect(ctx, px + w - Math.min(3, w - 1), yy, Math.min(3, w - 1), 1, shade(clay, -0.34));
    }
    // Two lines scratched round it, and the lip.
    rect(ctx, px - 7, py - 7, 14, 1, shade(clay, -0.4));
    rect(ctx, px - 3, py - 16, 6, 2, shade(clay, 0.4));
    // Oil: one gold run, over the lip and down.
    rect(ctx, px + 1, py - 15, 1, 8, '#ffc93d');
    rect(ctx, px + 1, py - 8, 2, 4, '#ffc93d');
    rect(ctx, px + 1, py - 7, 1, 2, '#fff2b8');
    if (lit <= 0) {
      rect(ctx, px - 2, py - 19, 4, 3, '#d9b98a'); // a cork
      rect(ctx, px - 2, py - 19, 4, 1, '#f3dcb0');
    }
  }
  if (lit > 0) {
    rect(ctx, px - 3, py - 16, 6, 1, '#ffd98a');
    rect(ctx, px, py - 18, 1, 2, PAL.ink);
    drawFlame(ctx, px, py - 17, 5 + 4 * lit, (o.phase ?? 0) * 1.4);
  }
}
/** The light of an oil jar with a wick: steady, and as wide as a post lamp's. */
export const oilLight = (x: number, y: number, lit = 1): Light =>
  ({ x, y: y - 4, r: 56, strength: 0.9 * clamp01(lit), tint: 'lamp' });

/** A flat stone at the water's edge with a torch wedged upright beside it, 30px
 * wide. The anchor is the middle of the stone, where somebody stands 4px up. */
export function drawTorchStone(
  ctx: Ctx, x: number, y: number, o: { lit?: number; phase?: number; part?: 'all' | 'shine' } = {}
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const all = (o.part ?? 'all') === 'all';
  if (all) {
    oval(ctx, px + 1, py + 2, 16, 5, PAL.shadow);
    oval(ctx, px, py + 1, 14, 4, '#77706a');
    oval(ctx, px, py - 2, 14, 4, PAL.stone);
    oval(ctx, px - 2, py - 3, 10, 2, '#f1ede2');
    for (const [dx, dy] of [[14, 1], [19, 0], [16, 3]]) {
      rect(ctx, px + dx, py + dy - 3, 5, 4, PAL.stoneDark);
      rect(ctx, px + dx, py + dy - 4, 4, 2, PAL.stoneLight);
    }
  }
  drawTorch(ctx, px + 17, py - 1, o.lit ?? 0, (o.phase ?? 0) * 2, 20, !all);
}

/** Half the length of the float, and its deck over the water. */
const FLOAT_L = 27;
const FLOAT_UP = 4;

/** Where the two aboard stand, from the float's anchor. */
export const floatSpots = (faceRight = true): { pole: Pt; bow: Pt } => ({
  pole: [faceRight ? -18 : 18, -FLOAT_UP], bow: [faceRight ? 8 : -8, -FLOAT_UP],
});
/** The middle of the fire in the basket, from the float's anchor. */
export const basketAt = (faceRight = true): Pt => [faceRight ? 39 : -39, -15];

/**
 * A float of two light logs, 56px long, with a fire basket out over the bow.
 *
 * The anchor is its middle at the waterline. `built` below 0.5 is two loose
 * logs, from 0.5 they are tied, and at 1 the arm and basket are on. `lit` is the
 * fire. Draw it, then the two people at `floatSpots`, the one with the pole
 * first. `part` 'shine' is only the fire, for over the dark.
 */
export function drawFireFloat(
  ctx: Ctx, x: number, y: number,
  o: { built?: number; lit?: number; faceRight?: boolean; phase?: number; part?: 'all' | 'shine'; afloat?: boolean }
): void {
  const b = clamp01(o.built ?? 1);
  if (b <= 0) return;
  const px = Math.round(x);
  const py = Math.round(y);
  const s = (o.faceRight ?? true) ? 1 : -1;
  const lit = clamp01(o.lit ?? 0);
  const phase = o.phase ?? 0;
  const [bx, by] = basketAt(s > 0);
  if ((o.part ?? 'all') === 'all') {
    if (o.afloat ?? true) {
      const k = Math.floor(frac(phase * 0.5) * 3);
      oval(ctx, px, py + 3, FLOAT_L + 4, 5, LAKE.sheen);
      oval(ctx, px, py + 3, FLOAT_L + 3, 4, '#122530');
      for (const [dx, dy, w] of [[-36, 0, 6], [-40, 4, 9], [-34, 7, 5]]) rect(ctx, s > 0 ? px + dx - k : px - dx - w + k, py + dy, w, 1, LAKE.sheen);
    } else oval(ctx, px, py + 4, FLOAT_L + 3, 4, PAL.shadow);
    const crooked = b < 0.5 ? 4 : 0;
    const log = (dy: number, tilt: number, c: string) =>
      drawBeam(ctx, px - FLOAT_L, py + dy + tilt, px + FLOAT_L, py + dy - tilt, 7, c, '#f0d6a6');
    log(-4 - crooked, 0, shade(PAL.wood, 0.14));
    log(4 + crooked / 2, crooked / 2, PAL.wood);
    if (b >= 0.5) {
      for (const dx of [-21, 17]) {
        rect(ctx, px + dx, py - 8, 4, 16, PAL.woodDark);
        rect(ctx, px + dx, py - 8, 1, 16, shade(PAL.woodDark, 0.3));
        for (const dy of [-6, -3, 2, 5]) rect(ctx, px + dx - 1, py + dy, 6, 1, '#f3e3b8');
      }
    }
    if (b >= 1) {
      // The arm: stepped on the bow, up and out, the basket hung off its end.
      const hx = px + s * 21;
      line(ctx, hx, py - 3, hx + s * 3, py - 22, PAL.woodDark, 2);
      line(ctx, hx + s * 3, py - 22, hx + s * 18, py - 29, PAL.woodDark, 2);
      line(ctx, hx + s * 3, py - 23, hx + s * 18, py - 30, PAL.woodLight, 1);
      line(ctx, hx + s, py - 12, hx + s * 9, py - 25, PAL.woodDark, 1);
      const cx = px + bx;
      const cy = py + by;
      line(ctx, cx, py - 28, cx - 6, cy - 2, PAL.ink);
      line(ctx, cx, py - 28, cx + 6, cy - 2, PAL.ink);
      // Iron straps, with the wood showing through.
      for (let i = 0; i < 8; i++) rect(ctx, cx - 6 + (i >> 1), cy - 1 + i, 13 - (i >> 1) * 2, 1, i < 3 ? PAL.woodDark : '#3a2c33');
      for (const dx of [-6, -2, 2, 6]) line(ctx, cx + dx, cy - 2, cx + dx * 0.5, cy + 7, PAL.ink);
      rect(ctx, cx - 7, cy - 2, 15, 2, PAL.ink);
      rect(ctx, cx - 7, cy - 2, 15, 1, '#8b95a8');
      rect(ctx, cx - 4, cy + 3, 9, 1, PAL.ink);
      if (lit <= 0) {
        line(ctx, cx - 5, cy - 3, cx + 3, cy - 6, PAL.wood, 2);
        line(ctx, cx + 5, cy - 3, cx - 2, cy - 5, PAL.woodLight, 2);
      }
    }
  }
  if (b < 1 || lit <= 0) return;
  const cx = px + bx;
  const cy = py + by;
  // Coals through the straps, then flame over the rim.
  rect(ctx, cx - 4, cy, 3, 3, FLAME.mid);
  rect(ctx, cx - 1, cy, 2, 5, FLAME.pale);
  rect(ctx, cx + 3, cy, 3, 3, FLAME.mid);
  drawFlame(ctx, cx - 4, cy - 1, 6 + 2 * lit, phase * 1.6 + 0.3);
  drawFlame(ctx, cx + 4, cy - 1, 6 + 2 * lit, phase * 1.6 + 0.7);
  drawFlame(ctx, cx, cy - 1, 9 + 4 * lit, phase * 1.6);
  // A spark, dropping to the water.
  const k = frac(phase * 0.7);
  rect(ctx, cx + s * (3 + k * 4), cy + 6 + k * 14, 1, 2, FLAME.pale);
}

/** The light of the basket. (x, y) is the float's anchor; it falls on the water
 * under the fire. Feed `flicker(t)` as `k`. */
export function floatLight(x: number, y: number, faceRight = true, k = 1): Light {
  return { x: x + basketAt(faceRight)[0], y: y + 2, r: 104 * k, strength: 0.98 * Math.min(1, k), tint: 'fire' };
}

/**
 * Water with a light over it: paler and greener towards the middle. Lay it on
 * the water BEFORE the shapes under it, so they stand out dark against it, and
 * let the night go over both. (x, y) is right under the light. `r` is half its
 * width. Leave it out by day, when a fire adds nothing to the water.
 */
export function drawLitWater(ctx: Ctx, x: number, y: number, r = 60, k = 1): void {
  const s = clamp01(k);
  if (s <= 0) return;
  for (const [f, c] of [[1, '#245060'], [0.78, '#33697a'], [0.54, '#4a8790'], [0.3, '#6ba5a4']] as const) {
    oval(ctx, x, y, r * f, r * f * 0.5, mix(LAKE.deep, c, s));
  }
}

/**
 * Fire lying on dark water: a broken column of gold under the flame, with
 * shorter bits to both sides. (x, y) is the water right under the fire. Draw it
 * in `shine`, before the flame. `r` is how far down it reaches.
 */
export function drawWaterGlow(ctx: Ctx, x: number, y: number, o: { r?: number; phase?: number; k?: number } = {}): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const r = o.r ?? 30;
  const k = clamp01(o.k ?? 1);
  if (k <= 0) return;
  const phase = o.phase ?? 0;
  ctx.save();
  const a = ctx.globalAlpha;
  for (let q = 0; q < r; q += 2) {
    const f = q / r;
    const w = (12 - 6 * f) * (0.7 + 0.3 * Math.sin(q * 1.7 + phase * 5));
    const dx = Math.sin(q * 0.9 + phase * 3) * (1 + f * 4);
    ctx.globalAlpha = a * k * (0.85 - 0.7 * f);
    rect(ctx, px + dx - w / 2, py + q, w, 1, f < 0.3 ? FLAME.pale : FLAME.mid);
    if (q % 6 === 0) {
      ctx.globalAlpha = a * k * (0.5 - 0.4 * f);
      const out = 12 + ((q * 7) % 13);
      rect(ctx, px - out - 5 + dx, py + q * 0.7, 6, 1, FLAME.deep);
      rect(ctx, px + out - dx, py + q * 0.6 + 1, 5, 1, FLAME.deep);
    }
  }
  ctx.restore();
}

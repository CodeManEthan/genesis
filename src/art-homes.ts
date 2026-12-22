/**
 * Places to sleep: the old tower, an ordinary house from its first peg to its
 * smoking chimney, and the white oak that marks where a second one could stand.
 *
 * All of it is drawn with `art.ts`'s rasteriser and palette. How far a thing is
 * cleared, roofed, built or lit is a number from 0 to 1, and it is the
 * caller's; the drawing only decides what shows by then. Anything that gives
 * light takes `part`: 'all' by day, 'shine' for the bright bits alone, painted
 * again over the dark. A helper beside it says what light it throws.
 *
 * Nothing here keeps a clock or a random number. Seeded detail comes from
 * `mulberry32`; movement comes from a `phase` the caller counts. The big still
 * parts are baked the first time they are asked for. Nothing touches the DOM
 * at module scope.
 */
import {
  PAL, buildBird, buildPerchedBird, diamond, makeSprite, mix, mulberry32, poly, rect, shade,
  type Ctx, type Pt, type Sprite,
} from './art.ts';
import { FLAME, drawBeam, drawFlame, drawPerson, type Look } from './art-people.ts';
import { windowLight, type Light } from './light.ts';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const frac = (p: number) => p - Math.floor(p);

const baked = new Map<string, Sprite>();
function once(key: string, make: () => Sprite): Sprite {
  let sp = baked.get(key);
  if (!sp) baked.set(key, (sp = make()));
  return sp;
}
const stamp = (ctx: Ctx, sp: Sprite, x: number, y: number) =>
  ctx.drawImage(sp.c, Math.round(x) - sp.ox, Math.round(y) - sp.oy);

const DARK_IN = '#2b2437';
const GLOW = '#ffb255';

/* ========================================================================== *
 * the old tower
 * ========================================================================== */

const T_R = 28; // half its width at the foot
const T_TOP = 25; // and at the lowest whole course
const COURSE = 6;
/** The lowest course that is still whole all the way round: the roof's height. */
const WHOLE = 54;
const TOWER_STONE = { lit: '#dcd8cc', mid: '#c1bcb0', low: '#918d8c', in: '#4d475a' } as const;

const radiusAt = (h: number) => T_R - ((T_R - T_TOP) * Math.min(h, 84)) / WHOLE * 0.8;

/** How high the wall still stands at an angle: 0 is the front, + is to the right. */
const rimAt = (a: number) => 65 + 15 * Math.cos(a + 2.45);

interface Block { a: number; w: number; h: number; tone: number }
function towerBlocks(seed: number): Block[] {
  const rng = mulberry32(seed);
  const out: Block[] = [];
  const n = 20;
  for (let h = 0; h < 90; h += COURSE) {
    const off = (h / COURSE) % 2 ? 0.5 : 0;
    for (let i = 0; i < n; i++) {
      let a = ((i + off) / n) * Math.PI * 2 - Math.PI;
      if (a >= Math.PI) a -= Math.PI * 2;
      const w = (Math.PI * 2) / n;
      const j = (rng() - 0.5) * 8;
      const tone = (rng() - 0.5) * 0.14;
      if (h < WHOLE || h + COURSE <= rimAt(a + w / 2) + j) out.push({ a, w, h, tone });
    }
  }
  return out;
}

/** One ring of wall, front half or back half, by columns of a pixel. */
function towerWall(ctx: Ctx, seed: number, half: 'back' | 'front', from: number): void {
  const blocks = towerBlocks(seed);
  const has = (h: number, a: number) => blocks.some((b) => b.h === h && inside(b, a));
  const inside = (b: Block, a: number) => (a >= b.a && a < b.a + b.w) || a + Math.PI * 2 < b.a + b.w;
  // From the top down, each course lapping the one above, so nothing shows through.
  for (let h = 84; h >= from; h -= COURSE) {
    const r = Math.round(radiusAt(h));
    const row = blocks.filter((b) => b.h === h);
    let last: Block | undefined;
    for (let x = -r; x < r; x++) {
      if (half === 'back' && h < WHOLE - COURSE && (x < 3 - r || x >= r - 3)) continue;
      const s = (x + 0.5) / r;
      const front = Math.asin(s);
      const a = half === 'front' ? front : s < 0 ? -Math.PI - front : Math.PI - front;
      const b = row.find((q) => inside(q, a));
      if (!b) { last = undefined; continue; }
      const dy = (r / 2) * Math.cos(front) * (half === 'front' ? 1 : -1);
      const y = Math.round(dy) - h - COURSE;
      const open = !has(h + COURSE, a);
      if (half === 'back') {
        rect(ctx, x, y, 1, COURSE + 1, last === b ? TOWER_STONE.in : shade(TOWER_STONE.in, -0.2));
        rect(ctx, x, y + COURSE - 1, 1, 1, shade(TOWER_STONE.in, -0.2));
        if (open) rect(ctx, x, y - 3, 1, 4, s < 0.3 ? TOWER_STONE.lit : TOWER_STONE.mid);
      } else {
        const base = s < -0.42 ? TOWER_STONE.lit : s < 0.34 ? TOWER_STONE.mid : TOWER_STONE.low;
        const c = shade(base, b.tone);
        rect(ctx, x, y, 1, COURSE + 2, last === b ? c : shade(base, -0.22));
        rect(ctx, x, y + COURSE - 1, 1, 1, shade(base, -0.22));
        if (open) rect(ctx, x, y - 3, 1, 3, s < 0.34 ? '#f1eee5' : TOWER_STONE.mid);
      }
      last = b;
    }
  }
}

/** A dressed block, `w` across and `h` high; (x, y) is the middle of its foot. */
function block(ctx: Ctx, x: number, y: number, w: number, h: number, tone = 0): void {
  const q = w / 4;
  const c: Pt = [x, y - h];
  poly(ctx, [[x - w / 2, y + 1], [x, y + q + 1], [x + w / 2, y + 1], [x, y - q]], 'rgba(52,44,70,0.45)');
  poly(ctx, [[c[0] - w / 2, c[1]], [x, c[1] + q], [x, y + q], [x - w / 2, y]], shade(TOWER_STONE.mid, tone));
  poly(ctx, [[x, c[1] + q], [c[0] + w / 2, c[1]], [x + w / 2, y], [x, y + q]], shade(TOWER_STONE.low, tone - 0.08));
  poly(ctx, diamond(c[0], c[1], w), shade('#efebe1', tone));
}

/** A fallen one, lying on a corner. */
function tumbled(ctx: Ctx, x: number, y: number, w: number, h: number, tone: number, right: boolean): void {
  const p = (dx: number, dy: number): Pt => [x + (right ? dx : -dx) * w, y - dy * h];
  poly(ctx, [p(-0.52, 0.2), p(-0.3, 1.05), p(0.36, 1.2), p(0.56, 0.5), p(0.3, -0.12), p(-0.36, -0.12)], '#655f6d');
  const lit = shade('#efebe1', tone);
  const mid = shade(TOWER_STONE.mid, tone);
  poly(ctx, [p(-0.46, 0.25), p(-0.26, 1), p(0.12, 0.62), p(-0.06, 0)], right ? mid : TOWER_STONE.low);
  poly(ctx, [p(-0.26, 1), p(0.34, 1.12), p(0.5, 0.62), p(0.12, 0.62)], lit);
  poly(ctx, [p(0.12, 0.62), p(0.5, 0.62), p(0.3, 0), p(-0.06, 0)], right ? TOWER_STONE.low : mid);
}

/** The doorway: its middle, half its width, and its height, from the anchor. */
export const TOWER_DOOR = { x: -5, y: 13, half: 9, h: 28 } as const;
/** Where feet go on the roof, up from the anchor, and where the fire is. */
export const TOWER_DECK = 69;
const BASKET: Pt = [3, -TOWER_DECK - 3];
const FLAME_UP = 13;
/** Half the length of each beam across the top. */
const BEAM_RUN = [18, 26, 29, 26, 18] as const;

/** The stones in the doorway, the lowest first: x, y, width, height. */
const CHOKE: readonly (readonly [number, number, number, number])[] = [
  [-4, 16, 23, 16], // the big one, last to go
  [-20, 20, 15, 11], [13, 19, 16, 11], [-10, 26, 16, 10], [7, 27, 15, 10], [-29, 22, 11, 8], [23, 23, 11, 8],
  [-14, 11, 15, 10], [7, 11, 16, 10],
  [-2, 5, 16, 11], [-13, 3, 13, 9], [8, 3, 13, 9], [-4, -1, 13, 9], [-11, -3, 9, 7], [3, -3, 10, 7],
];
/** The same stones, put down tidily: the middle of each one's foot. */
const HEAP: readonly (readonly [number, number, number])[] = [
  [49, 6, 0], [42, 9.5, 0], [35, 13, 0], [56, 9.5, 0], [49, 13, 0], [42, 16.5, 0],
  [49, 6, 1], [42, 9.5, 1], [35, 13, 1], [56, 9.5, 1], [49, 13, 1], [42, 16.5, 1],
  [49, 9, 2], [42, 12.5, 2],
];

export interface TowerState {
  /** How much of the fallen wall is out of the doorway. */
  cleared?: number;
  /** Up to 0.5 beams go across; then thatch, from the edge in; 1 is done. */
  roof?: number;
  /** The fire basket on a finished roof. Absent: none. 0: there, and out. */
  lit?: number;
  /** Light in the doorway and the slits. Absent: whatever `lit` is. */
  inside?: number;
  /** The leaf in the doorway. Absent: open once the roof is done. */
  door?: 'none' | 'open' | 'shut';
  /** A boot sticking out of the stones. Absent: there until a third is gone. */
  boot?: boolean;
  phase?: number;
  seed?: number;
  part?: 'all' | 'shine';
}

/** One row of the thatch, a ring of it, seen from the front and above. */
function towerThatch(ctx: Ctx, rows: number): void {
  const N = 17;
  for (let i = 0; i < rows; i++) {
    const k = i / N;
    const r = Math.round(31 - 17 * k);
    const h = WHOLE - 3 + i;
    const ends = i % 5 === 0;
    for (let x = -r; x < r; x++) {
      const s = (x + 0.5) / r;
      const y = Math.round((r / 2) * Math.sqrt(1 - s * s)) - h;
      const base = s < -0.35 ? shade(PAL.thatch, 0.26) : s < 0.4 ? PAL.thatch : shade(PAL.thatch, -0.2);
      const straw = (x * 7 + i * 3) % 5 === 0;
      const fringe = i === 0 ? ((x * 5) % 3 + 3) % 3 : 0;
      rect(ctx, x, y - 1, 1, 2 + fringe, i === 0 ? shade(base, -0.34) : ends ? shade(base, -0.24) : straw ? shade(base, -0.1) : base);
      // The far side of the same row, seen over the top of the hole.
      if (i === N - 1) rect(ctx, x, 2 * -h - y, 1, 2 * (y + h), shade(PAL.thatch, -0.1));
      if (rows < N) rect(ctx, x, Math.round(-(r / 2) * Math.sqrt(1 - s * s)) - h - 1, 1, 2, shade(PAL.thatch, -0.3));
    }
  }
}

/**
 * The old tower: a round stump of dressed stone, 56 across, its broken wall 90
 * up at the back left and 48 at the front right. Nobody in the valley built it.
 *
 * Every number is separate and they combine: `cleared` moves the stones out of
 * the doorway and into a heap on the right, `roof` puts beams across and thatch
 * on them, `lit` is the basket on top and `inside` the glow in the openings.
 * The anchor is the middle of its foot. Somebody in the doorway stands at
 * `TOWER_DOOR`, somebody on the roof `TOWER_DECK` up; paint them afterwards.
 */
export function drawTower(ctx: Ctx, x: number, y: number, o: TowerState = {}): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const cleared = clamp01(o.cleared ?? 0);
  const roof = clamp01(o.roof ?? 0);
  const lit = roof >= 1 ? clamp01(o.lit ?? 0) : 0;
  const inside = clamp01(o.inside ?? lit);
  const phase = o.phase ?? 0;
  const seed = o.seed ?? 4;
  const door = o.door ?? (roof >= 1 ? 'open' : 'none');
  const all = (o.part ?? 'all') === 'all';
  ctx.save();
  ctx.translate(px, py);
  if (all) {
    stamp(ctx, once(`tower-back-${seed}`, () => makeSprite(100, 130, 50, 104, (c) => {
      // Old turf round it, and the shadow it throws down to the right.
      poly(c, [[-24, 10], [0, 18], [46, 16], [49, 8], [26, -4]], PAL.shadow);
      poly(c, diamond(0, 3, 74), mix(PAL.moss, PAL.tillDark, 0.3));
      poly(c, diamond(0, 2, 66), shade(PAL.moss, -0.08));
      towerWall(c, seed, 'back', 18);
    })), 0, 0);
    if (roof > 0) {
      // Five beams, near ends to the right, resting on the lowest whole course.
      const beams = Math.min(5, Math.ceil(Math.min(1, roof / 0.5) * 5 - 0.001));
      const run = BEAM_RUN.map((q) => (roof > 0.5 ? q - 7 : q));
      for (let i = 0; i < beams; i++) {
        const cx = 16 - i * 8;
        const cy = -WHOLE - 8 + i * 4;
        drawBeam(ctx, cx + run[i], cy + run[i] / 2, cx - run[i] + 8, cy - run[i] / 2 + 4, 5);
      }
    }
    if (roof > 0.5) {
      const rows = roof >= 1 ? 17 : Math.max(5, Math.min(12, Math.round(((roof - 0.5) / 0.5) * 17)));
      ctx.save();
      ctx.beginPath();
      ctx.rect(-24, -110, 80, 130);
      ctx.clip();
      stamp(ctx, once(`tower-thatch-${rows}`, () => makeSprite(70, 100, 35, 80, (c) => towerThatch(c, rows))), 0, 0);
      ctx.restore();
    }
    stamp(ctx, once(`tower-front-${seed}`, () => makeSprite(100, 130, 50, 104, (c) => towerFront(c, seed))), 0, 0);
    if (roof > 0.5) {
      // Where the wall is low the eaves come out over it.
      const rows = roof >= 1 ? 17 : Math.max(5, Math.min(12, Math.round(((roof - 0.5) / 0.5) * 17)));
      ctx.save();
      ctx.beginPath();
      ctx.rect(-15, -100, 60, 120);
      ctx.clip();
      stamp(ctx, once(`tower-thatch-${rows}`, () => makeSprite(70, 100, 35, 80, (c) => towerThatch(c, rows))), 0, 0);
      ctx.restore();
    } else if (roof > 0) {
      const beams = Math.min(5, Math.ceil(Math.min(1, roof / 0.5) * 5 - 0.001));
      const run = BEAM_RUN.map((q) => (roof > 0.5 ? q - 7 : q));
      for (let i = 0; i < beams; i++) {
        const cx = 16 - i * 8 + run[i];
        const cy = -WHOLE - 8 + i * 4 + run[i] / 2;
        drawBeam(ctx, cx, cy, cx - 24, cy - 12, 5);
      }
    }
    if (roof >= 1) {
      // The flat top: boards, light enough to be seen as somewhere to stand.
      poly(ctx, diamond(0, -TOWER_DECK + 2, 30), PAL.woodDark);
      poly(ctx, diamond(0, -TOWER_DECK, 30), PAL.woodLight);
      for (const i of [-1, 0, 1]) stroke(ctx, [i * 4 - 7, -TOWER_DECK + i * 2 + 3.5], [i * 4 + 7, -TOWER_DECK + i * 2 - 3.5], 1, PAL.wood);
    }
  }

  const moved = Math.round(cleared * CHOKE.length);
  const left = CHOKE.length - moved;
  const stones = CHOKE.slice(0, left);

  /* the openings */
  const D = TOWER_DOOR;
  const arch = (half: number, h: number, c: string) => {
    for (let i = -half; i < half; i++) {
      const k = (i + 0.5) / half;
      const top = h - Math.round((1 - Math.sqrt(1 - k * k)) * half * 0.8);
      rect(ctx, D.x + i, D.y - top, 1, top, c);
    }
  };
  const slit = (sx: number, sy: number) => {
    if (all) {
      rect(ctx, sx - 3, sy - 12, 8, 14, '#efebe1');
      rect(ctx, sx - 3, sy + 1, 8, 1, TOWER_STONE.low);
      rect(ctx, sx - 1, sy - 10, 4, 10, DARK_IN);
    }
    if (inside > 0) {
      rect(ctx, sx - 1, sy - 10, 4, 10, mix(DARK_IN, GLOW, inside));
      rect(ctx, sx, sy - 7, 2, 7, mix(DARK_IN, FLAME.pale, inside));
    }
  };
  if (all) {
    arch(D.half + 3, D.h + 3, '#efebe1');
    for (let i = 0; i < 4; i++) {
      rect(ctx, D.x - D.half - 3, D.y - 6 - i * 6, 3, 1, TOWER_STONE.low);
      rect(ctx, D.x + D.half, D.y - 6 - i * 6, 3, 1, TOWER_STONE.low);
    }
    arch(D.half, D.h, DARK_IN);
  }
  slit(14, -22);
  slit(-18, -32);
  if (inside > 0 && door !== 'shut') {
    // Only what shows over the stones, since this is painted again after them.
    const over = stones.reduce<number>((m, q) => (Math.abs(q[0] - D.x) < 12 ? Math.min(m, q[1] - q[3]) : m), D.y);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-40, -40, 80, 40 + over);
    ctx.clip();
    arch(D.half, D.h, mix(DARK_IN, '#c9642f', inside));
    arch(D.half - 2, D.h - 5, mix(DARK_IN, GLOW, inside));
    arch(D.half - 5, D.h - 11, mix(DARK_IN, FLAME.pale, inside));
    ctx.restore();
  }
  if (door === 'shut') {
    if (all) {
      arch(D.half, D.h, PAL.wood);
      for (const i of [-5, 0, 5]) rect(ctx, D.x + i, D.y - D.h + 4, 1, D.h - 4, PAL.woodDark);
      rect(ctx, D.x - D.half, D.y - 20, D.half * 2, 2, '#4a4458');
      rect(ctx, D.x - D.half, D.y - 8, D.half * 2, 2, '#4a4458');
      rect(ctx, D.x + 5, D.y - 14, 2, 2, PAL.glassLit);
    }
    if (inside > 0) rect(ctx, D.x - D.half + 1, D.y - 1, D.half * 2 - 2, 1, mix(DARK_IN, GLOW, inside));
  } else if (door === 'open' && all) {
    // The leaf, swung back against the wall on the left.
    const h = D.x - D.half;
    poly(ctx, [[h, D.y - 22], [h - 9, D.y - 19], [h - 9, D.y + 4], [h, D.y]], PAL.wood);
    poly(ctx, [[h - 4, D.y - 21], [h - 5, D.y - 21], [h - 5, D.y + 2], [h - 4, D.y + 2]], PAL.woodDark);
    poly(ctx, [[h, D.y - 17], [h - 9, D.y - 14], [h - 9, D.y - 12], [h, D.y - 15]], PAL.woodDark);
    poly(ctx, [[h, D.y - 7], [h - 9, D.y - 4], [h - 9, D.y - 2], [h, D.y - 5]], PAL.woodDark);
    rect(ctx, h - 10, D.y - 19, 1, 23, PAL.woodDark);
  }

  /* what fell into the doorway, and where it is put */
  if (all) {
    const rng = mulberry32(seed * 31 + 7);
    const tones = CHOKE.map(() => (rng() - 0.5) * 0.16);
    const order = stones.map((s, i) => ({ s, i })).sort((a, b) => a.s[1] - b.s[1]);
    if (left > 0) poly(ctx, diamond(-3, 21, 58), 'rgba(52,44,70,0.32)');
    for (const { s, i } of order) if (s[1] > 8) tumbled(ctx, s[0], s[1], s[2], s[3], tones[i], i % 2 === 0);
    for (const { s, i } of [...order].reverse()) if (s[1] <= 8) tumbled(ctx, s[0], s[1], s[2], s[3], tones[i], i % 2 === 0);
    if (moved > 0) poly(ctx, diamond(46, 12, 46), PAL.shadow);
    for (let i = 0; i < Math.min(moved, HEAP.length); i++) {
      const [hx, hy, l] = HEAP[i];
      block(ctx, hx, hy - l * 7, 14, 7, tones[i]);
    }
    if (o.boot ?? cleared < 0.34) boot(ctx, 32, 28);
    if (left === 0) tumbled(ctx, -36, 20, 21, 15, 0, true);
  }

  /* the light on top */
  if (roof >= 1 && o.lit !== undefined) {
    const [bx, by] = BASKET;
    if (all) {
      const iron = '#3d3750';
      rect(ctx, bx - 1, by - 8, 2, 11, iron);
      rect(ctx, bx - 5, by + 1, 10, 1, iron);
      rect(ctx, bx - 4, by - 9, 8, 2, iron);
      for (const i of [-6, -2, 1, 5]) rect(ctx, bx + i, by - FLAME_UP - 2, 1, 7, iron);
      rect(ctx, bx - 6, by - FLAME_UP + 1, 12, 1, iron);
      rect(ctx, bx - 5, by - FLAME_UP - 1, 10, 4, lit > 0 ? '#7a3524' : '#5a4a48');
      if (lit <= 0) {
        rect(ctx, bx - 4, by - FLAME_UP - 3, 8, 2, PAL.woodDark);
        rect(ctx, bx - 2, by - FLAME_UP - 4, 5, 1, PAL.wood);
      }
    }
    if (lit > 0) {
      rect(ctx, bx - 5, by - FLAME_UP - 1, 10, 2, FLAME.deep);
      drawFlame(ctx, bx - 3, by - FLAME_UP, 6 + 5 * lit, phase * 1.7 + 0.4);
      drawFlame(ctx, bx + 3, by - FLAME_UP, 5 + 5 * lit, phase * 1.7 + 0.7);
      drawFlame(ctx, bx, by - FLAME_UP + 1, 9 + 10 * lit, phase * 1.7);
      const f = frac(phase * 0.6);
      rect(ctx, bx + 2 + Math.round(f * 5), by - FLAME_UP - 18 - Math.round(f * 12), 1, 1, FLAME.pale);
    }
  }
  ctx.restore();
}

/** The front of the wall, with grass and moss at its foot. */
function towerFront(c: Ctx, seed: number): void {
  towerWall(c, seed, 'front', 0);
  const rng = mulberry32(seed + 99);
  for (let i = 0; i < 26; i++) {
    const a = (rng() - 0.5) * 3;
    const r = T_R;
    const x = Math.sin(a) * r;
    const y = (Math.cos(a) * r) / 2;
    const h = 2 + Math.floor(rng() * 5);
    rect(c, x, y - h, 2, h + 1, rng() < 0.5 ? PAL.moss : PAL.leafDark);
  }
  // Ivy, up the dark side.
  for (let i = 0; i < 34; i++) {
    const h = rng() * 44;
    const x = 21 + Math.sin(h / 7) * 3 - h * 0.03 + (rng() - 0.5) * (9 - h / 7);
    if (x > radiusAt(h) - 1) continue;
    rect(c, x, 8 - h, 2 + Math.floor(rng() * 2), 2, rng() < 0.35 ? PAL.leaf[0] : PAL.leafDark);
  }
}

/** One lost boot, side on, stood on a flat stone clear of the heap: a folded
 * top, an ankle, a heel and a round toe. (x, y) is the middle of the stone. */
function boot(ctx: Ctx, x: number, y: number): void {
  block(ctx, x, y, 24, 4, 0.06);
  const r = (dx: number, dy: number, w: number, h: number, c: string) => rect(ctx, x + dx, y - 3 + dy, w, h, c);
  const e = '#35212a';
  const hide = '#9a4f2b';
  const pale = '#cf8449';
  // The outline: top, leg, instep, foot.
  r(-8, -17, 9, 6, e);
  r(-7, -12, 8, 12, e);
  r(-1, -8, 5, 8, e);
  r(3, -7, 5, 7, e);
  r(7, -5, 2, 5, e);
  // The leg, narrow at the ankle, and the foot with its round toe.
  r(-6, -12, 6, 10, hide);
  r(-6, -12, 2, 9, pale);
  r(0, -7, 4, 5, hide);
  r(3, -6, 4, 4, hide);
  r(6, -4, 2, 2, hide);
  r(1, -7, 3, 1, pale);
  r(4, -6, 2, 1, pale);
  // The top, turned down.
  r(-7, -16, 7, 4, '#c98a58');
  r(-7, -16, 7, 1, '#e8b985');
  // Heel and sole, with the arch between them.
  r(-7, -2, 5, 3, e);
  r(-2, -2, 11, 2, e);
}

/** The light of a tower drawn at (x, y): the ground round its foot, the top
 * itself, and the doorway. `k` is a flicker. Give it the same state. */
export function towerLights(x: number, y: number, o: TowerState, k = 1): Light[] {
  const lit = (o.roof ?? 0) >= 1 ? clamp01(o.lit ?? 0) : 0;
  const inside = clamp01(o.inside ?? lit);
  const out: Light[] = [];
  if (lit > 0) {
    out.push({ x, y: y + 8, r: 112 * k, strength: 0.92 * lit, tint: 'fire' });
    out.push({ x: x + BASKET[0], y: y + BASKET[1] - 6, r: 58 * k, strength: lit, tint: 'fire' });
  }
  // A shut leaf keeps most of it in, and so do the stones.
  if (inside > 0) {
    out.push({
      x: x + TOWER_DOOR.x, y: y + TOWER_DOOR.y + 6, r: o.door === 'shut' ? 16 : 40, 
      strength: 0.75 * inside * (0.1 + 0.9 * clamp01(o.cleared ?? 0)), tint: 'window',
    });
  }
  return out;
}

/**
 * A stone too big for one, being rolled by two. The anchor is the ground under
 * the stone, which is 24 across; one pushes, close behind it, and one
 * leans on a pole 39 back. A `phase` of 1 is a quarter turn and two steps.
 */
export function drawStoneRoll(
  ctx: Ctx, x: number, y: number,
  o: { looks: readonly [Look, Look]; faceRight?: boolean; moving?: boolean; phase?: number }
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const right = o.faceRight ?? true;
  const d = right ? 1 : -1;
  const phase = o.phase ?? 0;
  const moving = o.moving ?? true;
  // The groove it leaves.
  for (let i = 0; i < 7; i++) rect(ctx, px - d * (12 + i * 8) - 4, py - 1 + (i % 2), 7, 3, i % 2 ? PAL.dirt : PAL.dirtEdge);
  const push = (l: Look, dx: number, dy: number, ph: number) => {
    const qx = px + d * dx;
    const qy = py + dy;
    drawPerson(ctx, qx, qy, { look: l, act: 'tired', faceRight: right, moving, phase: ph });
    const r = (ax: number, ay: number, w: number, h: number, c: string) => rect(ctx, right ? qx + ax : qx - ax - w + 1, qy + ay, w, h, c);
    r(1, -13, 6, 3, shade(l.coat, -0.2));
    r(1, -13, 6, 1, l.coat);
    r(7, -14, 2, 4, l.skin);
  };
  push(o.looks[0], -21, -5, phase);
  // The stone: eight corners, none of them quite where it should be.
  poly(ctx, diamond(px + 2, py, 30), PAL.shadow);
  const lump = [12.5, 11.4, 12.8, 11.6, 12.4, 11.2, 12.7, 11.7];
  const turn = d * phase * (Math.PI / 2) + 0.3;
  const ring = (k: number, ox: number, oy: number): Pt[] => lump.map((r, i) => {
    const a = turn + (i / 8) * Math.PI * 2;
    return [px + ox + Math.cos(a) * r * k, py - 12 + oy + Math.sin(a) * r * k];
  });
  poly(ctx, ring(1.1, 0, 0), '#5d566a');
  poly(ctx, ring(1, 0, 0), TOWER_STONE.low);
  poly(ctx, ring(0.84, -1.5, -1.5), TOWER_STONE.mid);
  poly(ctx, ring(0.5, -3.5, -4), '#efebe1');
  // Tool marks, which go round with it.
  for (let i = 0; i < 3; i++) {
    const a = turn + i * 2.1;
    const mx = px + Math.cos(a) * 7;
    const my = py - 12 + Math.sin(a) * 7;
    rect(ctx, mx - 1, my, 4, 1, '#6f6979');
    rect(ctx, mx, my + 1, 1, 2, '#6f6979');
  }
  // The other has a pole under it, and leans on the end.
  const heave = moving ? Math.round(Math.sin(phase * Math.PI * 2) * 2) : 0;
  const at = (dx: number, dy: number): Pt => [px + d * dx, py + dy];
  const [hx, hy] = at(-34, -9 + heave);
  const [tx, ty] = at(-4, 3);
  drawPerson(ctx, px - d * 39, py + 7, { look: o.looks[1], faceRight: right, phase: 0 });
  drawBeam(ctx, hx, hy, tx, ty, 3);
  rect(ctx, right ? hx - 1 : hx - 1, hy - 2, 3, 4, o.looks[1].skin);
  tumbled(ctx, px - d * 17, py + 5, 9, 6, 0, right); // what it turns on
}

/**
 * Bats, out at dusk: `count` of them on their own loops round (x, y), which is
 * a point in the air. They keep within 46 across and 24 up. One `phase` is
 * about a second.
 */
export function drawBats(ctx: Ctx, x: number, y: number, o: { count?: number; phase?: number; seed?: number } = {}): void {
  const rng = mulberry32(o.seed ?? 3);
  const n = o.count ?? 5;
  const phase = o.phase ?? 0;
  const c = '#2a2140';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() + phase * (0.7 + rng() * 0.5) * (i % 2 ? -1 : 1);
    const bx = Math.round(x + Math.cos(a) * (22 + rng() * 22));
    const by = Math.round(y + Math.sin(a * 2 + rng() * 6) * 9 + Math.sin(a) * 13);
    const f = Math.floor(frac(phase * 2.6 + i * 0.37) * 4);
    const up = [3, 1, -2, 1][f];
    // Ears and a body, then a wing each side with two points to its edge.
    rect(ctx, bx - 1, by - 2, 3, 5, c);
    rect(ctx, bx - 1, by - 3, 1, 1, c);
    rect(ctx, bx + 1, by - 3, 1, 1, c);
    for (const s of [-1, 1]) {
      const w = (dx: number, dy: number, ww: number, h: number) => rect(ctx, s > 0 ? bx + dx : bx - dx - ww + 1, by + dy, ww, h, c);
      w(2, -1 - (up > 1 ? 1 : 0), 2, 3);
      w(4, -1 - Math.round(up * 0.7), 2, 3);
      w(6, -1 - up, 2, 2);
      w(8, -up, 1, 2);
      w(4, 2 - Math.round(up * 0.7), 1, 1);
    }
  }
}

/* ========================================================================== *
 * a house, from the first peg
 * ========================================================================== */

const HW = 48;
const WALL = 24;
const RW = HW + 8;
const RISE = Math.round(HW * 0.34);
const L = (t: number, h: number): Pt => [-HW / 2 + (t * HW) / 2, (t * HW) / 4 - h];
const R = (t: number, h: number): Pt => [(t * HW) / 2, HW / 4 - (t * HW) / 4 - h];
const quad = (f: typeof L, t0: number, t1: number, h0: number, h1: number): Pt[] => [f(t0, h1), f(t1, h1), f(t1, h0), f(t0, h0)];
const lerp = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/** The roof's corners, as `buildStructure` has them for the same width. */
const N: Pt = [0, -WALL - RW / 4];
const E: Pt = [RW / 2, -WALL];
const S: Pt = [0, -WALL + RW / 4];
const W: Pt = [-RW / 2, -WALL];
const R1: Pt = [-RW / 4, -WALL - RW / 8 - RISE];
const R2: Pt = [RW / 4, -WALL + RW / 8 - RISE];
/** Where the smoke comes out. */
export const HOUSE_SMOKE: Pt = [HW / 4, -WALL - RISE * 0.42 - 17];

export type HouseStage = 'pegs' | 'posts' | 'frame' | 'thatching' | 'roof' | 'walls' | 'closed' | 'done';
const STAGES: readonly (readonly [number, HouseStage])[] = [
  [0.95, 'done'], [0.8, 'closed'], [0.65, 'walls'], [0.55, 'roof'], [0.4, 'thatching'], [0.25, 'frame'], [0.1, 'posts'], [0, 'pegs'],
];
/** Which of the eight pictures a `built` shows. */
export const houseStage = (built: number): HouseStage => STAGES.find(([from]) => clamp01(built) >= from)![1];

export interface HouseState {
  /** 0 to 1; see `houseStage`. */
  built?: number;
  /** Light in the windows of a finished house: somebody is in. */
  lit?: number;
  /** How thick the smoke is. Absent: none. Only from a finished chimney. */
  smoke?: number;
  phase?: number;
  seed?: number;
  /** The door, and the ribbons on the pegs. */
  accent?: string;
  /** Absent is thatch. A colour is a tiled roof of it, like the valley's. */
  roof?: string;
  /** People asleep inside, to 3: their boots by the door, and their heads
   * along the sill of a lit window. 3 is full. */
  sleepers?: number;
  part?: 'all' | 'shine';
}

function stroke(ctx: Ctx, a: Pt, b: Pt, w: number, c: string): void {
  const n = Math.max(1, Math.round(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
  for (let i = 0; i <= n; i++) {
    const p = lerp(a, b, i / n);
    rect(ctx, p[0] - (w >> 1), p[1] - (w >> 1), w, w, c);
  }
}

/**
 * An ordinary early house, on the footprint and under the outline of a
 * `buildStructure` house 48 wide and two floors high, but one room with a door
 * a grown person can use. The roof goes on before the walls.
 *
 * `built` picks one of eight pictures; within `thatching` and `walls` the
 * courses rise with it. The anchor is the middle of the footprint: 56 wide, and 47
 * up to the ridge and to the top of the chimney; the smoke goes 35 higher.
 */
export function drawHouse(ctx: Ctx, x: number, y: number, o: HouseState = {}): void {
  const b = clamp01(o.built ?? 1);
  const stage = houseStage(b);
  const at = ['pegs', 'posts', 'frame', 'thatching', 'roof', 'walls', 'closed', 'done'].indexOf(stage);
  const lit = at === 7 ? clamp01(o.lit ?? 0) : 0;
  const accent = o.accent ?? '#ef7f93';
  const all = (o.part ?? 'all') === 'all';
  const seed = o.seed ?? 1;
  const full = Math.max(0, Math.min(3, Math.round(o.sleepers ?? 0)));
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (all) {
    if (at === 0) pegs(ctx, accent);
    else {
      poly(ctx, diamond(3, 2, HW + 8), PAL.shadow);
      poly(ctx, diamond(0, 0, HW + 2), at < 7 ? PAL.till : PAL.stoneDark);
      poly(ctx, diamond(0, -2, HW - 2), at < 4 ? shade(PAL.till, 0.14) : shade(PAL.tillDark, -0.3));
      poly(ctx, quad(L, 0, 1, 0, 3), PAL.stone);
      poly(ctx, quad(R, 0, 1, 0, 3), PAL.stoneDark);
      if (at < 6) timbers(ctx, at);
      if (at === 5) halfWalls(ctx, (b - 0.65) / 0.15);
      if (at >= 6) walls(ctx, at === 7, accent);
      if (at >= 3) {
        houseRoof(ctx, at === 3 ? Math.min(3, 1 + Math.floor(((b - 0.4) / 0.15) * 3)) / 5 : 1, o.roof, seed);
      }
      if (at === 5) ladder(ctx);
      if (at === 7) {
        const [cx, cy] = [HW / 4, -WALL - RISE * 0.42];
        rect(ctx, cx - 3, cy - 13, 6, 14, PAL.stone);
        rect(ctx, cx, cy - 13, 3, 14, PAL.stoneDark);
        rect(ctx, cx - 4, cy - 15, 8, 2, shade(PAL.stone, -0.25));
        if ((o.smoke ?? 0) > 0) smoke(ctx, clamp01(o.smoke!), o.phase ?? 0, seed);
      }
    }
  }
  // By night the smoke is thin, and just catches the light.
  if (!all && lit > 0 && (o.smoke ?? 0) > 0) smoke(ctx, 0.22 * clamp01(o.smoke!), o.phase ?? 0, seed);
  if (at === 7) {
    panes(ctx, lit, full, all);
    if (all) boots(ctx, full);
  }
  ctx.restore();
}

function pegs(ctx: Ctx, accent: string): void {
  const c: Pt[] = [[0, -15], [30, 0], [0, 15], [-30, 0]];
  poly(ctx, diamond(0, 0, 54), mix(PAL.biome.meadow, PAL.dirt, 0.55));
  poly(ctx, diamond(0, 0, 46), PAL.dirtPale);
  const cord = (a: Pt, d: Pt) => {
    stroke(ctx, [a[0], a[1] + 1], [d[0], d[1] + 1], 1, 'rgba(65,58,85,0.35)');
    stroke(ctx, [a[0], a[1] - 7], [d[0], d[1] - 7], 1, '#fffaf0');
  };
  const peg = (p: Pt) => {
    rect(ctx, p[0] - 1, p[1] - 11, 3, 12, PAL.woodDark);
    rect(ctx, p[0] - 1, p[1] - 11, 1, 12, PAL.woodLight);
    rect(ctx, p[0] - 2, p[1] - 12, 5, 2, PAL.woodLight);
    rect(ctx, p[0] + 2, p[1] - 8, 5, 3, accent);
    rect(ctx, p[0] + 5, p[1] - 6, 3, 3, accent);
  };
  cord(c[0], c[1]);
  cord(c[0], c[3]);
  peg(c[0]);
  peg(c[1]);
  peg(c[3]);
  cord(c[3], c[2]);
  cord(c[1], c[2]);
  peg(c[2]);
}

/** Posts, and from the frame on the plates, the rafters and the ridge. */
function timbers(ctx: Ctx, at: number): void {
  const back: Pt = [0, -HW / 4 + 1];
  const post = (p: Pt, h: number, far = false) => {
    rect(ctx, p[0] - 2, p[1] - h, 5, h, far ? PAL.woodDark : PAL.wood);
    if (!far) rect(ctx, p[0] - 2, p[1] - h, 2, h, PAL.woodLight);
    rect(ctx, p[0] - 2, p[1] - h, 5, 2, shade(PAL.woodLight, far ? -0.1 : 0.3));
  };
  const w: Pt = [-HW / 2 + 2, 0];
  const e: Pt = [HW / 2 - 3, 0];
  const s: Pt = [0, HW / 4 - 1];
  if (at === 1) {
    // Four posts and nothing between them, each propped while the earth settles.
    post(back, 25, true);
    for (const [p, d] of [[w, -1], [e, 1]] as const) stroke(ctx, [p[0], p[1] - 15], [p[0] + d * 9, p[1] + 3], 2, PAL.woodDark);
    post(w, 25);
    post(e, 25);
    post(s, 25);
    return;
  }
  const up = (p: Pt): Pt => [p[0], p[1] - WALL];
  post(back, WALL, true);
  stroke(ctx, up(back), up(w), 3, PAL.woodDark);
  stroke(ctx, up(back), up(e), 3, PAL.woodDark);
  if (at === 2) {
    // The far rafters, then the ridge, then the near ones.
    for (const k of [0, 0.33, 0.66, 1]) stroke(ctx, lerp(N, E, k), lerp(R1, R2, k), 2, PAL.woodDark);
    stroke(ctx, W, R1, 3, PAL.wood);
    stroke(ctx, N, R1, 2, PAL.woodDark);
  }
  post(w, WALL);
  post(e, WALL);
  post(s, WALL);
  stroke(ctx, up(w), up(s), 4, PAL.wood);
  stroke(ctx, [up(w)[0], up(w)[1] - 2], [up(s)[0], up(s)[1] - 2], 1, PAL.woodLight);
  stroke(ctx, up(e), up(s), 4, PAL.woodDark);
  // Braces, corner to plate.
  stroke(ctx, [w[0] + 2, w[1] - 13], [w[0] + 9, w[1] - 18], 2, PAL.woodDark);
  stroke(ctx, [s[0] - 2, s[1] - 14], [s[0] - 9, s[1] - 26], 2, PAL.woodDark);
  stroke(ctx, [s[0] + 3, s[1] - 14], [s[0] + 9, s[1] - 26], 2, shade(PAL.woodDark, -0.1));
  if (at === 2 || at === 3) {
    for (const k of [0, 0.33, 0.66, 1]) stroke(ctx, lerp(W, S, k), lerp(R1, R2, k), 3, k === 0 ? PAL.woodLight : PAL.wood);
    stroke(ctx, E, R2, 3, PAL.wood);
    stroke(ctx, [R1[0] - 4, R1[1] - 2], [R2[0] + 4, R2[1] + 2], 4, PAL.wood);
    stroke(ctx, [R1[0] - 4, R1[1] - 4], [R2[0] + 4, R2[1]], 1, shade(PAL.woodLight, 0.2));
  }
}

/** Thatch (or tiles) from the eaves to `k` of the way up the near slopes. */
function houseRoof(ctx: Ctx, k: number, tiles: string | undefined, seed: number): void {
  const col: string = tiles ?? PAL.thatch;
  const rng = mulberry32(seed * 17 + 5);
  if (k >= 1) {
    poly(ctx, [N, W, R1], shade(col, -0.45));
    poly(ctx, [N, E, R2, R1], shade(col, -0.38));
  }
  const m = (p: Pt, q: Pt) => lerp(p, q, k);
  poly(ctx, [E, S, m(S, R2), m(E, R2)], shade(col, -0.2));
  poly(ctx, [W, S, m(S, R2), m(W, R1)], col);
  const rows = 5;
  for (let i = 1; i < rows * k + 0.01; i++) {
    const f = i / rows;
    const a = lerp(W, R1, f);
    const z = lerp(S, R2, f);
    if (i < rows) stroke(ctx, a, z, 1, shade(col, -0.18));
    if (tiles) continue;
    for (let j = 0; j < 9; j++) {
      const p = lerp(a, z, (j + rng()) / 9);
      rect(ctx, p[0], p[1] + 1, 1, 3, shade(col, j % 2 ? 0.28 : -0.14));
    }
  }
  if (!tiles) for (let j = 1; j < 9; j++) {
    const p = lerp(S, E, j / 9);
    rect(ctx, p[0], p[1] - 4 * Math.min(1, k * 2) - (j % 3), 1, j < 8 ? 4 : 0, shade(col, -0.32));
  }
  // The cut edge along the eaves; straw hangs, tiles do not.
  poly(ctx, [W, S, [S[0], S[1] + 3], [W[0], W[1] + 3]], shade(col, -0.45));
  poly(ctx, [S, E, [E[0], E[1] + 2], [S[0], S[1] + 3]], shade(col, -0.52));
  if (k >= 1) poly(ctx, [[R1[0] - 1, R1[1]], R2, [R2[0], R2[1] + 3], [R1[0] - 1, R1[1] + 3]], shade(col, 0.3));
}

/** Woven sticks between the posts, up to half the height. */
function halfWalls(ctx: Ctx, k: number): void {
  const top = 9 + Math.round(clamp01(k) * 5);
  for (const [f, tone] of [[L, 0], [R, -0.24]] as const) {
    const gap = f === L ? [[0.06, 0.16], [0.6, 0.94]] : [[0.06, 0.94]];
    for (const [a, z] of gap) {
      poly(ctx, quad(f, a, z, 3, top), shade('#a9764a', tone));
      for (let h = 4; h < top; h += 3) poly(ctx, quad(f, a, z, h, h + 1), shade('#d3a673', tone));
      for (let t = a + 0.05; t < z; t += 0.13) poly(ctx, quad(f, t, t + 0.045, 3, top + 4), shade('#7a5334', tone));
    }
  }
}

function ladder(ctx: Ctx): void {
  const a: Pt = [-31, 11];
  const z: Pt = [-17, -46];
  poly(ctx, [[-33, 12], [-22, 17], [-18, 15], [-29, 10]], PAL.shadow);
  for (const d of [0, 7]) stroke(ctx, [a[0] + d, a[1] + d / 2], [z[0] + d, z[1] + d / 2], 2, d ? PAL.woodDark : '#f0dcae');
  for (let i = 1; i < 12; i++) {
    const p = lerp(a, z, i / 12);
    stroke(ctx, p, [p[0] + 7, p[1] + 3.5], 1, '#f0dcae');
  }
}

const DOOR = [0.14, 0.54] as const;
/** The walls, whole: brown daub at first, limewashed when it is done. */
function walls(ctx: Ctx, done: boolean, accent: string): void {
  const wl = done ? PAL.wall : '#c39a6b';
  const wr = done ? PAL.wallShade : '#9c7850';
  poly(ctx, quad(L, 0, 1, 3, WALL), wl);
  poly(ctx, quad(R, 0, 1, 3, WALL), wr);
  if (!done) {
    // Hand marks, still wet.
    for (let i = 0; i < 9; i++) {
      const p = i % 2 ? L(0.6 + ((i * 7) % 10) / 28, 5 + ((i * 5) % 14)) : R(0.1 + ((i * 3) % 10) / 12, 5 + ((i * 7) % 15));
      rect(ctx, p[0], p[1], 3, 1, i % 2 ? shade(wl, 0.2) : shade(wr, -0.16));
    }
  }
  const post = done ? PAL.wallDark : PAL.woodDark;
  for (const t of [0, 0.93]) {
    poly(ctx, quad(L, t, t + 0.07, 3, WALL), done ? PAL.wood : post);
    poly(ctx, quad(R, t, t + 0.07, 3, WALL), PAL.woodDark);
  }
  const [a, z] = DOOR;
  poly(ctx, quad(L, a - 0.05, z + 0.05, 0, 19), PAL.woodDark);
  poly(ctx, quad(L, a, z, 1, 18), done ? accent : PAL.wood);
  poly(ctx, quad(L, a, a + 0.1, 1, 18), done ? shade(accent, 0.3) : PAL.woodLight);
  poly(ctx, quad(L, (a + z) / 2, (a + z) / 2 + 0.045, 1, 18), done ? shade(accent, -0.3) : PAL.woodDark);
  const knob = L(z - 0.08, 8);
  rect(ctx, knob[0] - 1, knob[1], 2, 2, PAL.glassLit);
  poly(ctx, quad(L, a - 0.08, z + 0.08, -2, 1), PAL.stoneLight);
  if (!done) {
    poly(ctx, quad(L, 0.66, 0.88, 8, 16), DARK_IN);
    poly(ctx, quad(R, 0.2, 0.8, 7, 17), DARK_IN);
  }
}

const HAIR = ['#c4522a', '#2b2230', '#8f8a94'] as const;
const SKIN = ['#f3cfa8', '#a86f48', '#f0c8a0'] as const;
function panes(ctx: Ctx, lit: number, heads: number, all: boolean): void {
  if (!all && lit <= 0) return;
  const g = (c: string) => mix(c, PAL.glassLit, lit);
  if (all) {
    poly(ctx, quad(L, 0.63, 0.91, 7, 17), PAL.woodDark);
    poly(ctx, quad(R, 0.09, 0.93, 4, 19), PAL.woodDark);
  }
  poly(ctx, quad(L, 0.68, 0.86, 8, 16), g(PAL.glass));
  poly(ctx, quad(L, 0.68, 0.76, 11, 16), mix('#d3eef6', '#fff0c4', lit));
  poly(ctx, quad(R, 0.14, 0.88, 5, 18), g(PAL.glassDark));
  poly(ctx, quad(R, 0.14, 0.88, 14, 18), mix('#a5dcef', '#fff0c4', lit));
  // Whoever is asleep, in one wide bed: pillows, faces with the eyes shut, and
  // a striped blanket up to their chins.
  if (lit > 0.3 && heads > 0) {
    for (let i = 0; i < heads; i++) {
      const hx = 3 + i * 6;
      const hy = -2 - i * 3;
      rect(ctx, hx - 1, hy - 4, 7, 5, '#ffffff');
      rect(ctx, hx, hy - 5, 5, 6, HAIR[i]);
      rect(ctx, hx, hy - 2, 5, 4, SKIN[i]);
      rect(ctx, hx, hy - 1, 2, 1, shade(SKIN[i], -0.45));
      rect(ctx, hx + 3, hy - 1, 2, 1, shade(SKIN[i], -0.45));
    }
    poly(ctx, quad(R, 0.14, 0.88, 5, 9), '#4f78b8');
    poly(ctx, quad(R, 0.14, 0.88, 8, 9.5), '#dce8f6');
    poly(ctx, quad(R, 0.14, 0.88, 6, 7), '#86aee0');
  }
  if (all && !heads) poly(ctx, quad(R, 0.48, 0.53, 5, 18), PAL.woodDark);
}

/** Pairs of boots, a step out from the wall, toes away from it. */
function boots(ctx: Ctx, n: number): void {
  const c = ['#9a4f2b', '#4a4468', '#c08a3e'];
  const at: Pt[] = [[-15, 17], [-3, 22], [10, 21]];
  for (let i = 0; i < n; i++) {
    const [bx, by] = at[i];
    rect(ctx, bx - 3, by, 11, 1, PAL.shadow);
    for (const [dx, dy] of [[4, -2], [0, 0]]) {
      const r = (x: number, y: number, w: number, h: number, col: string) => rect(ctx, bx + dx + x, by + dy + y, w, h, col);
      r(0, -7, 3, 6, c[i]);
      r(-3, -3, 6, 2, c[i]);
      r(0, -7, 3, 1, shade(c[i], 0.5));
      r(-3, -3, 2, 1, shade(c[i], 0.25));
      r(2, -6, 1, 5, shade(c[i], -0.3));
      r(-3, -1, 6, 1, '#2b1d28');
    }
  }
}

function smoke(ctx: Ctx, k: number, phase: number, seed: number): void {
  const [sx, sy] = HOUSE_SMOKE;
  for (let i = 5; i >= 0; i--) {
    const a = frac(phase * 0.22 + i / 6);
    const r = 2 + a * 4.5 * (0.6 + 0.4 * k);
    const cx = Math.round(sx + Math.sin(a * 5 + seed) * 2 + a * 9);
    const cy = Math.round(sy - a * 30);
    ctx.fillStyle = `rgba(250,247,242,${((1 - a) * 0.85 * k).toFixed(2)})`;
    for (let j = -Math.round(r); j <= r; j++) {
      const w = Math.round(Math.sqrt(Math.max(0, r * r - j * j)) * 2);
      if (w > 0) ctx.fillRect(cx - (w >> 1), cy + j, w, 1);
    }
  }
}

/** What a lit house throws on the ground: a pool from each side with a window. */
export const houseLights = (x: number, y: number, lit = 1): Light[] =>
  lit > 0 ? [windowLight(x + 2, y + 14, HW, clamp01(lit)), windowLight(x + 26, y + 12, HW, 0.8 * clamp01(lit))] : [];

/* ========================================================================== *
 * the white oak
 * ========================================================================== */

interface Limb { a: Pt; b: Pt; w0: number; w1: number }

function oakLimbs(seed: number): { limbs: Limb[]; tips: Pt[] } {
  const rng = mulberry32(seed);
  const limbs: Limb[] = [];
  const tips: Pt[] = [];
  const grow = (p: Pt, dir: number, len: number, w: number, depth: number) => {
    // An oak's limb is crooked: two or three straight pieces and an elbow each.
    let q = p;
    let d = dir;
    let ww = w;
    const n = depth === 0 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      d += (rng() - 0.5) * 0.9;
      const s = (len / n) * (0.85 + rng() * 0.3);
      const e: Pt = [q[0] + Math.cos(d) * s, q[1] + Math.sin(d) * s];
      const w1 = Math.max(1, ww * 0.74);
      limbs.push({ a: q, b: e, w0: ww, w1 });
      q = e;
      ww = w1;
      if (depth < 3 && i < n - 1) grow(e, d + (rng() < 0.5 ? -1 : 1) * (0.7 + rng() * 0.4), len * 0.52, ww * 0.72, depth + 1);
    }
    if (depth < 3 && ww > 1.1) {
      grow(q, d - 0.4 - rng() * 0.3, len * 0.5, ww * 0.8, depth + 1);
      grow(q, d + 0.4 + rng() * 0.3, len * 0.46, ww * 0.8, depth + 1);
    } else tips.push(q);
  };
  const up = -Math.PI / 2;
  // The trunk, short and stout, and five limbs from its head.
  limbs.push({ a: [0, 0], b: [-2, -18], w0: 14, w1: 11 }, { a: [-2, -18], b: [1, -38], w0: 11, w1: 10 });
  grow([-1, -34], up - 1.05, 38, 6, 0);
  grow([2, -32], up + 1.1, 38, 6, 0);
  grow([0, -38], up - 0.42, 42, 6.5, 0);
  grow([1, -38], up + 0.4, 42, 6.5, 0);
  // One snapped off long ago.
  limbs.push({ a: [4, -20], b: [15, -25], w0: 5, w1: 4 });
  return { limbs, tips };
}

function buildWhiteOak(seed: number): Sprite {
  return makeSprite(150, 134, 75, 118, (c) => {
    poly(c, [[-14, 1], [0, 7], [44, 11], [52, 6], [10, -4]], PAL.shadow);
    const { limbs } = oakLimbs(seed);
    const pass = (grow: number, dx: number, share: number, col: string) => {
      for (const l of limbs) {
        const n = Math.max(1, Math.round(Math.max(Math.abs(l.b[0] - l.a[0]), Math.abs(l.b[1] - l.a[1]))));
        const flat = Math.abs(l.b[0] - l.a[0]) > Math.abs(l.b[1] - l.a[1]);
        for (let i = 0; i <= n; i++) {
          const p = lerp(l.a, l.b, i / n);
          const w = Math.max(1, Math.round((l.w0 + (l.w1 - l.w0) * (i / n)) * share)) + grow;
          const full = Math.round(l.w0 + (l.w1 - l.w0) * (i / n));
          if (share < 1 && full < 2) continue;
          const at = -Math.floor((grow ? w : full) / 2) + (dx ? full - w : 0);
          if (flat) rect(c, p[0], p[1] + at, 1 + (grow ? 1 : 0), w, col);
          else rect(c, p[0] + at, p[1], w, 1 + (grow ? 1 : 0), col);
        }
      }
    };
    const EDGE = '#6f6880';
    const BONE = '#f4f0e6';
    // Roots first, so that the trunk stands on them.
    const root = (g: number, col: string) => {
      poly(c, [[-8 - g, -12], [-16 - g, 2 + g], [-9, 1 + g], [-5, -1 + g], [-3, 6 + g], [3, 5 + g], [5, 0 + g], [15 + g, 4 + g], [8 + g, -5], [6 + g, -12]], col);
    };
    root(1, EDGE);
    pass(2, 0, 1, EDGE);
    pass(0, 0, 1, BONE);
    root(0, BONE);
    pass(0, 1, 0.36, '#bdb6bb');
    poly(c, [[2, -12], [4, 0], [14, 4], [8, -5], [6, -12]], '#bdb6bb');
    // Splits down the bare trunk, and a hollow.
    for (const [x, y, h] of [[-4, -14, 10], [0, -30, 9], [-1, -9, 7]] as const) rect(c, x, y, 1, h, '#8d8596');
    rect(c, -1, -26, 4, 6, '#4a4260');
    rect(c, 0, -27, 2, 8, '#4a4260');
    // The snapped end shows its heart.
    rect(c, 15, -28, 2, 5, '#d9a870');
  });
}

/**
 * The white oak: one bare, bone-white, long-dead tree about 100 high and as
 * much across, with nothing near it. The tallest living tree is 57. The anchor
 * is the foot of the trunk.
 *
 * `birds` fly round its head, and up to three more sit in it. One `phase` is
 * about a second.
 */
export function drawWhiteOak(
  ctx: Ctx, x: number, y: number, o: { birds?: number; perched?: number; phase?: number; seed?: number } = {}
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const seed = o.seed ?? 1;
  const phase = o.phase ?? 0;
  const n = o.birds ?? 6;
  const fly = (front: boolean) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (i % 3) * 0.5 + phase * 0.55;
      if (Math.sin(a) > 0 !== front) continue;
      const bx = px + Math.cos(a) * (50 + (i % 3) * 6);
      const by = py - 82 + Math.sin(a) * 17 - (i % 4) * 8;
      const f = Math.floor(frac(phase * 2.2 + i * 0.4) * 2) as 0 | 1;
      stamp(ctx, once(`bird-${f}`, () => buildBird(f)), bx, by);
    }
  };
  fly(false);
  stamp(ctx, once(`white-oak-${seed}`, () => buildWhiteOak(seed)), px, py);
  const tips = oakTips(seed);
  for (let i = 0; i < Math.min(3, o.perched ?? 2, tips.length); i++) {
    stamp(ctx, once(`perch-${i % 2}`, () => buildPerchedBird(i % 2 === 0)), px + tips[i][0], py + tips[i][1]);
  }
  fly(true);
}
const tipsOf = new Map<number, Pt[]>();
function oakTips(seed: number): Pt[] {
  let t = tipsOf.get(seed);
  if (!t) {
    const all = oakLimbs(seed).tips.sort((p, q) => p[1] - q[1]);
    tipsOf.set(seed, (t = [all[0], all[Math.floor(all.length * 0.35)], all[Math.floor(all.length * 0.6)]]));
  }
  return t;
}

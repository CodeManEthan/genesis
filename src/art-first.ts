/**
 * The things the first days need: a river to get over, a fire to sit by, and
 * what is out there past the light of it.
 *
 * All of it is drawn with `art.ts`'s rasteriser and palette. Every state is the
 * caller's: how far something is built, how high a fire burns, whether a lamp
 * is lit, which way an animal faces. Where one number says how far along a
 * thing is, it runs from 0 to 1 and the drawing decides what shows by then.
 *
 * Nothing here keeps a clock or a random number. Seeded detail comes from
 * `mulberry32`; movement comes from a `phase` the caller counts. Nothing
 * touches the DOM at module scope.
 */
import {
  PAL,
  buildBarrels,
  buildCrates,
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
import { drawBeam, drawPerson, type Look } from './art-people.ts';
import { TH, TW, isoX, isoY, type Vec2 } from './types.ts';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const frac = (p: number) => p - Math.floor(p);

/** Baked sprites from art.ts, made the first time one is asked for. */
const baked = new Map<string, Sprite>();
function once(key: string, make: () => Sprite): Sprite {
  let sp = baked.get(key);
  if (!sp) baked.set(key, (sp = make()));
  return sp;
}
const stamp = (ctx: Ctx, sp: Sprite, x: number, y: number) =>
  ctx.drawImage(sp.c, Math.round(x) - sp.ox, Math.round(y) - sp.oy);

/* ========================================================================== *
 * the river
 * ========================================================================== */

/**
 * The river's own frame at (gx, gy): `at(a, b)` is `a` tiles across the water
 * and `b` tiles along it, on the screen. The same frame `drawFord` works in.
 */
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
      const len = Math.sqrt(len2);
      tx = dx / len;
      ty = dy / len;
    }
  }
  return (a, b) => {
    const x = gx - ty * a + tx * b;
    const y = gy + tx * a + ty * b;
    return [isoX(x, y), isoY(x, y)];
  };
}

/**
 * Shallow water: a place to wade, before anybody has.
 *
 * Told from the rest of the river by four things that all say the bed is near:
 * the water goes pale and sandy, gravel comes out from both banks, stones break
 * the surface, and the current is torn white all the way across. `drawFord` is
 * what the same place looks like once a road goes through it, with trodden
 * banks and stepping stones; draw one or the other.
 *
 * Paint it after `bakeRiver`. `halfWidth` is the river's, in tiles; `len` is how
 * far along the current it runs. `phase` moves the white water.
 */
export function drawShallows(
  ctx: Ctx, river: Vec2[], gx: number, gy: number, halfWidth: number, len = 3, phase = 0
): void {
  const at = acrossRiver(river, gx, gy);
  const rng = mulberry32(((Math.round(gx * 733 + gy * 1409) >>> 0) ^ 0x5a1107) >>> 0);
  const half = len / 2;
  const w = halfWidth;
  const pale = mix(PAL.waterLight, PAL.sand, 0.38);
  // A tongue of pale water, in steps, narrowing up and down the current so it
  // has no hard edge on either side.
  const tongue = (k: number, col: string) => {
    const pts: Pt[] = [];
    const edge = (a: number, turn: number) => half * k * (0.8 + 0.2 * Math.cos(a * Math.PI * 0.9 + turn));
    for (let i = 0; i <= 10; i++) pts.push(at(-w + (2 * w * i) / 10, -edge(-1 + i / 5, 0.5)));
    for (let i = 10; i >= 0; i--) pts.push(at(-w + (2 * w * i) / 10, edge(-1 + i / 5, -0.6)));
    poly(ctx, pts, col);
  };
  tongue(1.15, mix(PAL.water, pale, 0.4));
  tongue(1, mix(PAL.waterLight, pale, 0.45));
  tongue(0.82, pale);
  // Gravel coming out from both banks in the bank's own wet sand, not meeting.
  for (const side of [-1, 1]) {
    const reach = side < 0 ? 0.6 : 0.46;
    const bar = (grow: number, col: string) => {
      const pts: Pt[] = [];
      for (let i = 0; i <= 12; i++) {
        const b = (-1 + i / 6) * half * 0.86;
        pts.push(at(side * w * (1.04 - (reach + grow) * Math.sin((i / 12) * Math.PI)), b));
      }
      pts.push(at(side * w * 1.04, half * 0.86), at(side * w * 1.04, -half * 0.86));
      poly(ctx, pts, col);
    };
    bar(0.12, mix(PAL.sand, pale, 0.55));
    bar(0, shade(PAL.sand, -0.12));
  }
  // Cobbles: wet ones under the surface, a few standing through it.
  const n = Math.round(9 * len * w);
  for (let i = 0; i < n; i++) {
    const a = (rng() * 2 - 1) * w * 0.96;
    const b = (rng() * 2 - 1) * half * 0.8;
    const [x, y] = at(a, b);
    const s = 2 + Math.floor(rng() * 3);
    if (i % 3) {
      rect(ctx, x - s / 2, y, s, 1, mix(PAL.stoneDark, pale, 0.4));
      continue;
    }
    rect(ctx, x - s / 2, y - 1, s + 1, 2, PAL.stoneDark);
    rect(ctx, x - s / 2, y - 2, s, 1, PAL.stoneLight);
    rect(ctx, x - s / 2, y - 1, s, 1, PAL.stone);
    if (Math.abs(a) < w * 0.5) rect(ctx, x - s / 2 - 1, y + 1, s + 2, 1, PAL.waterFoam);
  }
  // White water: short broken lines, sliding a pixel or two with the current.
  const slide = frac(phase) * 0.5;
  for (let i = 0; i < Math.round(7 * len); i++) {
    const a = (rng() * 2 - 1) * w * 0.66;
    const b = -half * 0.9 + frac(rng() + slide) * half * 1.8;
    const [x, y] = at(a, b);
    const s = 3 + Math.floor(rng() * 5);
    rect(ctx, x - s / 2, y, s, 1, i % 3 ? PAL.waterFoam : '#ffffff');
  }
}

/** Height of the walking surface over the line between the two feet given. */
export const FALLEN_TREE_TOP = 9;

/**
 * A tree lying from bank to bank.
 *
 * (ax, ay) is the ground where its roots tore out, (bx, by) the ground its head
 * came down on; 60px is a good span. Somebody crossing walks the line between,
 * `FALLEN_TREE_TOP` up. `leaves` runs from 1, down this morning, to 0, bare.
 */
export function drawFallenTree(
  ctx: Ctx, ax: number, ay: number, bx: number, by: number,
  o: { leaves?: number; seed?: number } = {}
): void {
  const rng = mulberry32((o.seed ?? 7) >>> 0);
  const leaves = clamp01(o.leaves ?? 1);
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const bark = shade(PAL.wood, -0.08);
  const dark = PAL.woodDark;
  // Its shadow, on the bank and the water alike.
  poly(ctx, [[ax, ay], [bx, by], [bx, by + 4], [ax, ay + 5]], PAL.shadow);
  // The hole the roots left.
  poly(ctx, diamond(ax - ux * 6, ay - uy * 6 + 2, 26), shade(PAL.dirtEdge, -0.2));
  poly(ctx, diamond(ax - ux * 6, ay - uy * 6 + 2, 18), shade(PAL.dirtEdge, -0.5));

  const branch = (x0: number, y0: number, x1: number, y1: number, th: number) =>
    drawBeam(ctx, x1, y1, x0, y0, th, bark, bark);
  // The head: boughs off both sides, and leaf where it still has any.
  const hx = bx + ux * 4;
  const hy = by + uy * 4 - 5;
  const s = dx >= 0 ? 1 : -1;
  branch(hx - ux * 8, hy - uy * 8, hx + s * 12, hy - 15, 2);
  branch(hx, hy, hx + s * 20, hy - 5, 3);
  branch(hx - ux * 4, hy, hx + s * 13, hy + 7, 2);
  // The trunk, a little thinner towards the head.
  drawBeam(ctx, ax, ay - 5, bx, by - 5, 9, bark, bark);
  for (let i = 0; i < 4; i++) {
    const k = 0.2 + i * 0.19 + rng() * 0.05;
    const x = ax + dx * k;
    const y = ay + dy * k - 9;
    if (i % 2) rect(ctx, x, y, 5, 2, PAL.moss);
    else {
      rect(ctx, x, y - 4, 2, 5, dark); // a snapped bough
      rect(ctx, x, y - 5, 2, 1, PAL.woodLight);
    }
  }
  // Leaf goes over the end of the trunk.
  if (leaves > 0) {
    const tones = [PAL.leafDark, PAL.leaf[1], PAL.leaf[0], PAL.leaf[2]];
    const spots: [number, number, number][] = [
      [6, 6, 10], [17, 5, 9], [10, -4, 13], [22, -4, 10], [14, -13, 11], [4, -12, 8], [20, -12, 7],
    ];
    for (const [i, [ox, oy, r]] of spots.entries()) {
      if (i / spots.length >= leaves) continue;
      const cx = hx + s * (ox - 5);
      const cy = hy + oy;
      const put = (c: string, rr: number, lx: number, ly: number) => {
        for (let q = -rr; q <= rr; q++) {
          const ww = Math.sqrt(Math.max(0, rr * rr - q * q)) * 1.5;
          rect(ctx, cx + lx - ww / 2, cy + ly + q / 2, ww, 1, c);
        }
      };
      put(tones[i % 2], r, 0, 0);
      put(tones[2 + (i % 2)], Math.round(r * 0.6), -2, -2);
    }
  }
  // The root plate, stood up on edge, still holding its earth.
  const rx = ax - ux * 3;
  const ry = ay - uy * 3 - 6;
  const earth = shade(PAL.dirtEdge, -0.34);
  for (let q = -11; q <= 11; q++) {
    const ww = Math.sqrt(Math.max(0, 121 - q * q)) * 0.62;
    rect(ctx, rx - ww, ry + q, ww * 2, 1, q < -3 ? earth : shade(earth, -0.2));
  }
  for (let q = -6; q <= 6; q++) {
    const ww = Math.sqrt(Math.max(0, 36 - q * q)) * 0.6;
    rect(ctx, rx - ww, ry + q, ww * 2, 1, shade(PAL.dirtEdge, -0.1));
  }
  for (const [x0, y0, x1, y1] of [
    [-3, -8, -9, -15], [2, -9, 3, -18], [-5, -2, -14, -5], [-5, 4, -13, 7], [3, 8, 6, 13], [-2, 8, -6, 13], [4, -6, 9, -13],
  ]) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) {
      rect(ctx, rx + s * (x0 + ((x1 - x0) * i) / n), ry + y0 + ((y1 - y0) * i) / n, i < n / 2 ? 2 : 1, i < n / 2 ? 2 : 1, dark);
    }
  }
}

/* ---------------------------------- raft ---------------------------------- */

/** Half a raft, in the screen's own u/v units (16px along u, 8px along v). */
const RAFT_L = 1.24;
const RAFT_W = 1.1;
const RAFT_LOGS = 6;
/** Deck above the water, or above the grass. */
const RAFT_LIFT = 5;

function heading(dir: number): (a: number, b: number) => Pt {
  const c = Math.cos(dir);
  const s = Math.sin(dir);
  return (a, b) => [(a * c - b * s) * (TW / 2), (a * s + b * c) * (TH / 2)];
}

/** Where on the deck to stand something: `a` and `b` run from -1 to 1, stern
 * to bow and side to side. An offset from the raft's anchor, deck included. */
export function raftSpot(dir: number, a: number, b: number): Pt {
  const p = heading(dir)(a * RAFT_L * 0.8, b * RAFT_W * 0.72);
  return [Math.round(p[0]), Math.round(p[1]) - RAFT_LIFT];
}

/**
 * A raft, from a couple of loose logs to something that will take people over.
 *
 * The anchor is its middle at the waterline, or on the ground. `dir` is the
 * heading in screen terms, 0 to the right. `built`:
 *
 *   to 0.55   logs dragged side by side, one by one, lying crooked
 *   from 0.6  squared up, with two poles laid across
 *   from 0.8  lashed
 *   1         a rail at the stern and a pole to push with
 */
export function drawRaft(
  ctx: Ctx, x: number, y: number,
  o: { built: number; dir?: number; afloat?: boolean; seed?: number; phase?: number }
): void {
  const built = clamp01(o.built);
  if (built <= 0) return;
  const dir = o.dir ?? 0;
  const at = heading(dir);
  const rng = mulberry32((o.seed ?? 3) >>> 0);
  const px = Math.round(x);
  const py = Math.round(y);
  const P = (a: number, b: number, up = 0): Pt => {
    const p = at(a, b);
    return [px + p[0], py + p[1] - up];
  };
  const square = built >= 0.6;
  const count = square ? RAFT_LOGS : Math.max(1, Math.min(RAFT_LOGS, Math.ceil((built / 0.55) * RAFT_LOGS)));

  const ring = (k: number): Pt[] => [P(-RAFT_L * k, -RAFT_W * k), P(RAFT_L * k, -RAFT_W * k), P(RAFT_L * k, RAFT_W * k), P(-RAFT_L * k, RAFT_W * k)];
  if (o.afloat) {
    poly(ctx, ring(1.16), PAL.waterFoam);
    poly(ctx, ring(1.08), shade(PAL.waterDeep, -0.1));
    const k = frac(o.phase ?? 0);
    const wake = P(-RAFT_L * (1.35 + k * 0.4), 0);
    rect(ctx, wake[0] - 4, wake[1] - 2, 6, 1, PAL.waterFoam);
    rect(ctx, wake[0] - 2, wake[1] + 2, 5, 1, PAL.waterLight);
  } else if (square) poly(ctx, ring(1.1).map(([a, b]): Pt => [a + 1, b + 2]), PAL.shadow);

  const logs = [];
  for (let i = 0; i < RAFT_LOGS; i++) {
    const j0 = (rng() - 0.5) * (square ? 0.12 : 0.5);
    const j1 = (rng() - 0.5) * (square ? 0 : 0.34);
    const j2 = (rng() - 0.5) * (square ? 0 : 0.34);
    const b = ((i + 0.5) / RAFT_LOGS) * 2 * RAFT_W - RAFT_W;
    logs.push({ b, i, p0: P(-RAFT_L + j0, b + j1, 2), p1: P(RAFT_L + j0, b + j2, 2) });
  }
  const shown = logs.slice(0, count);
  // Furthest up the screen first.
  shown.sort((m, n) => m.p0[1] + m.p1[1] - n.p0[1] - n.p1[1]);
  const flat = Math.abs(Math.cos(dir)) * TW >= Math.abs(Math.sin(dir)) * TH;
  for (const g of shown) {
    if (!square && !o.afloat) drawLine(ctx, g.p0[0], g.p0[1] + 4, g.p1[0], g.p1[1] + 4, PAL.shadow, 2);
    // The near end, the one whose cut face shows, is the lower or left one.
    const swap = flat ? g.p0[0] > g.p1[0] : g.p0[1] < g.p1[1];
    const [m, n] = swap ? [g.p1, g.p0] : [g.p0, g.p1];
    drawBeam(ctx, m[0], m[1], n[0], n[1], flat ? 5 : 6, g.i % 2 ? PAL.wood : shade(PAL.wood, 0.13));
  }
  if (square) {
    for (const a of [-0.66, 0.66]) {
      const m = P(a * RAFT_L, -RAFT_W * 1.04, RAFT_LIFT);
      const n = P(a * RAFT_L, RAFT_W * 1.04, RAFT_LIFT);
      drawLine(ctx, m[0], m[1], n[0], n[1], PAL.woodDark, 3);
      drawLine(ctx, m[0], m[1], n[0], n[1], shade(PAL.woodDark, 0.22), 1);
      if (built >= 0.8) {
        for (const g of logs) {
          const q = P(a * RAFT_L, g.b, RAFT_LIFT);
          rect(ctx, q[0] - 1, q[1] - 1, 3, 2, '#f0dcae');
        }
      }
    }
  }
  if (built >= 1) {
    const posts = [-0.9, 0.9].map((b) => P(-RAFT_L * 0.96, b * RAFT_W, RAFT_LIFT));
    for (const q of posts) rect(ctx, q[0] - 1, q[1] - 9, 2, 10, PAL.woodDark);
    drawLine(ctx, posts[0][0], posts[0][1] - 8, posts[1][0], posts[1][1] - 8, PAL.woodLight, 2);
  }
}

/** A straight run of pixels, `th` thick. */
function drawLine(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string, th = 1): void {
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

/** One tied sack, 9px high. The anchor is the middle of its foot. */
export function drawSackPile(ctx: Ctx, x: number, y: number, count: 1 | 2 | 3): void {
  const one = (sx: number, sy: number) => {
    rect(ctx, sx - 4, sy - 7, 8, 7, '#e9d6b0');
    rect(ctx, sx - 3, sy - 8, 6, 1, '#e9d6b0');
    rect(ctx, sx + 2, sy - 7, 2, 7, '#bcab8d');
    rect(ctx, sx - 1, sy - 9, 3, 1, PAL.woodDark);
    rect(ctx, sx - 2, sy - 11, 5, 2, '#f4e9cf');
  };
  if (count > 2) one(Math.round(x), Math.round(y) - 7);
  one(Math.round(x) - (count > 1 ? 4 : 0), Math.round(y));
  if (count > 1) one(Math.round(x) + 5, Math.round(y) + 1);
}

/**
 * A finished raft on the water with people and goods aboard.
 *
 * The first of `crew` stands at the stern and poles; up to two more ride, the
 * second standing and the third sitting. `goods` from 0 to 1: sacks, then a
 * crate, then a stack. Moving it over the water, and any bob, is the caller's.
 */
export function drawRaftCrossing(
  ctx: Ctx, x: number, y: number,
  o: { crew: readonly Look[]; goods?: number; dir?: number; phase?: number; leader?: boolean | string }
): void {
  const dir = o.dir ?? 0;
  const right = Math.cos(dir) >= -0.01;
  const phase = o.phase ?? 0;
  const goods = clamp01(o.goods ?? 0);
  drawRaft(ctx, x, y, { built: 1, dir, afloat: true, phase });
  const load: { at: Pt; draw: (px: number, py: number) => void }[] = [];
  const add = (a: number, b: number, draw: (px: number, py: number) => void) => {
    const p = raftSpot(dir, a, b);
    load.push({ at: p, draw });
  };
  // Nobody's ring belongs on a deck.
  const [first, second, third] = o.crew.map((l) => ({ ...l, ring: false }));
  if (first) {
    add(-0.86, 0.1, (px, py) => drawPerson(ctx, px, py, { look: first, act: 'pole', faceRight: right, phase, leader: o.leader }));
  }
  if (second) add(0.95, -0.2, (px, py) => drawPerson(ctx, px, py, { look: second, faceRight: right, phase }));
  if (third) add(0.5, 0.9, (px, py) => drawPerson(ctx, px, py, { look: third, act: 'sit', faceRight: right, phase }));
  if (goods > 0) {
    add(0.08, 0.5, (px, py) => {
      if (goods < 0.5) drawSackPile(ctx, px, py, 2);
      else stamp(ctx, once('crates', () => buildCrates(3)), px, py);
    });
    if (goods >= 0.9) add(0.05, -0.9, (px, py) => stamp(ctx, once('barrels', () => buildBarrels(5)), px, py));
  }
  load.sort((m, n) => m.at[1] - n.at[1]);
  for (const g of load) g.draw(Math.round(x) + g.at[0], Math.round(y) + g.at[1]);
}

/* ------------------------------- footbridge ------------------------------- */

/** Height of the boards over the line between the two banks. */
export const FOOTBRIDGE_TOP = 7;

/**
 * A plain footbridge: two logs, boards across them, one rail.
 *
 * (ax, ay) and (bx, by) are the ground at each bank. `built`:
 *
 *   to 0.2    posts driven in on both banks, a cord between them
 *   from 0.2  the first log across; from 0.4 the second
 *   0.45-0.9  boards going down from a towards b
 *   from 0.95 a handrail
 *
 * `layer` splits the finished bridge for somebody walking on it: draw 'deck',
 * then the person on the line `FOOTBRIDGE_TOP` up, then 'rail'. `drawBridge` is
 * the wide one a road goes over.
 */
export function drawFootbridge(
  ctx: Ctx, ax: number, ay: number, bx: number, by: number,
  o: { built: number; layer?: 'all' | 'deck' | 'rail'; seed?: number }
): void {
  const built = clamp01(o.built);
  if (built <= 0) return;
  const layer = o.layer ?? 'all';
  const rng = mulberry32((o.seed ?? 11) >>> 0);
  // Square to the span on the ground, not on the screen.
  const u = (bx - ax) / (TW / 2);
  const v = (by - ay) / (TH / 2);
  const len = Math.hypot(u, v) || 1;
  let ox = (-v / len) * 0.72 * (TW / 2);
  let oy = (u / len) * 0.72 * (TH / 2);
  if (oy < 0) { ox = -ox; oy = -oy; }
  const at = (k: number, side: number, up: number): Pt => [ax + (bx - ax) * k + ox * side, ay + (by - ay) * k + oy * side - up];
  const T = FOOTBRIDGE_TOP;
  const post = (k: number, side: number, h: number) => {
    const p = at(k, side, 0);
    rect(ctx, p[0] - 1, p[1] - h, 3, h + 1, PAL.woodDark);
    rect(ctx, p[0] - 1, p[1] - h, 1, h + 1, PAL.wood);
    rect(ctx, p[0] - 1, p[1] - h - 1, 3, 1, PAL.woodLight);
  };
  const rail = () => {
    for (const k of [0, 0.34, 0.67, 1]) {
      const p = at(k, 1.15, T);
      rect(ctx, p[0] - 1, p[1] - 11, 2, 12, PAL.woodDark);
      rect(ctx, p[0] - 1, p[1] - 11, 1, 12, PAL.wood);
    }
    const m = at(-0.02, 1.15, T + 11);
    const n = at(1.02, 1.15, T + 11);
    drawLine(ctx, m[0], m[1], n[0], n[1], PAL.woodLight, 2);
    drawLine(ctx, m[0], m[1] + 2, n[0], n[1] + 2, PAL.woodDark, 1);
  };
  if (layer === 'rail') {
    if (built >= 0.95) rail();
    return;
  }
  if (built >= 0.2) {
    const s = [at(0, -1, -1), at(1, -1, -1), at(1, 1, -1), at(0, 1, -1)];
    poly(ctx, built >= 0.4 ? s : [at(0, -1, -1), at(1, -1, -1), at(1, -0.2, -1), at(0, -0.2, -1)], PAL.shadow);
  }
  post(0, -1.2, 8);
  post(1, -1.2, 8);
  if (built < 0.2) {
    const m = at(0, -1.2, 8);
    const n = at(1, -1.2, 8);
    drawLine(ctx, m[0], m[1], n[0], n[1], '#f0dcae');
  }
  const log = (side: number) => {
    const m = at(-0.05, side, T - 3);
    const n = at(1.05, side, T - 3);
    drawBeam(ctx, m[0], m[1], n[0], n[1], 6);
  };
  if (built >= 0.2) log(-0.8);
  if (built >= 0.4) log(0.8);
  if (built >= 0.45) {
    const span = Math.hypot(bx - ax, by - ay);
    const total = Math.max(6, Math.round(span / 4));
    const laid = built >= 0.9 ? total : Math.max(1, Math.round(((built - 0.45) / 0.45) * total));
    for (let i = 0; i < laid; i++) {
      const k0 = i / total;
      const k1 = (i + 0.86) / total;
      const c = rng() < 0.5 ? PAL.woodLight : shade(PAL.woodLight, -0.1);
      poly(ctx, [at(k0, -1.15, T - 1), at(k1, -1.15, T - 1), at(k1, 1.15, T - 1), at(k0, 1.15, T - 1)], PAL.woodDark);
      poly(ctx, [at(k0, -1.15, T), at(k1, -1.15, T), at(k1, 1.15, T), at(k0, 1.15, T)], c);
    }
  }
  post(0, 1.2, built >= 0.95 ? T : 8);
  post(1, 1.2, built >= 0.95 ? T : 8);
  if (built < 0.2) {
    const m = at(0, 1.2, 8);
    const n = at(1, 1.2, 8);
    drawLine(ctx, m[0], m[1], n[0], n[1], '#f0dcae');
  }
  if (layer === 'all' && built >= 0.95) rail();
}

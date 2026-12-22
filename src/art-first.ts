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
  buildCampfire,
  buildCrates,
  buildLamp,
  buildStoneLamp,
  diamond,
  drawBonfire,
  mix,
  mulberry32,
  poly,
  rect,
  shade,
  type Ctx,
  type Pt,
  type Sprite,
} from './art.ts';
import { FLAME, drawBeam, drawFlame, drawPerson, type Look, type PersonState } from './art-people.ts';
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
  // Short of the bank line, so a bend in the river is never painted over.
  const inner = w * 0.94;
  const alpha = ctx.globalAlpha;
  const pale = mix(PAL.waterLight, PAL.sand, 0.38);
  // A tongue of pale water, in steps, narrowing up and down the current so it
  // has no hard edge on either side.
  const tongue = (k: number, col: string) => {
    const pts: Pt[] = [];
    const edge = (a: number, turn: number) => half * k * (0.62 + 0.38 * Math.cos(a * Math.PI * 0.75 + turn * 0.5));
    for (let i = 0; i <= 10; i++) pts.push(at(inner * (-1 + i / 5), -edge(-1 + i / 5, 0.5)));
    for (let i = 10; i >= 0; i--) pts.push(at(inner * (-1 + i / 5), edge(-1 + i / 5, -0.6)));
    poly(ctx, pts, col);
  };
  ctx.globalAlpha *= 0.4;
  tongue(1.38, mix(PAL.water, pale, 0.3));
  ctx.globalAlpha = alpha;
  tongue(1.15, mix(PAL.water, pale, 0.4));
  tongue(1, mix(PAL.waterLight, pale, 0.45));
  tongue(0.82, pale);
  // Gravel coming out from both banks in the bank's own wet sand, not meeting.
  for (const side of [-1, 1]) {
    const reach = side < 0 ? 0.5 : 0.38;
    const bar = (grow: number, col: string) => {
      const pts: Pt[] = [];
      for (let i = 0; i <= 12; i++) {
        const b = (-1 + i / 6) * half * 1.2;
        pts.push(at(side * w * (1.09 - (reach + grow) * Math.sin((i / 12) * Math.PI) ** 2), b));
      }
      pts.push(at(side * w * 1.09, half * 1.2), at(side * w * 1.09, -half * 1.2));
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
  // White water: short broken lines going down with the current, the length of
  // the shallows to a phase of 1, so they come round without a jump.
  const slide = frac(phase);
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
 * heading over the ground, 0 to the right of the screen and a quarter turn
 * straight down it; for a run of (dx, dy) on the screen it is
 * `Math.atan2(2 * dy, dx)`. `built`:
 *
 *   to 0.55   logs dragged side by side, one by one, lying crooked
 *   from 0.6  squared up, with two poles laid across
 *   from 0.8  lashed
 *   1         a rail at the stern; whoever poles it brings the pole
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

/** Tied sacks, each 11px high. The anchor is the middle of its foot. */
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

export interface RaftParty {
  crew: readonly Look[];
  dir?: number;
  phase?: number;
  /** Which of the crew leads, and the pennant's colour. The first, if not said. */
  leader?: boolean | string;
  leads?: number;
}

/** Everybody aboard, as offsets from the raft's anchor and the state each is
 * drawn in: what `drawMarker` needs to be put on one of them. */
export function raftCrew(o: RaftParty): { at: Pt; state: PersonState }[] {
  const dir = o.dir ?? 0;
  const faceRight = Math.cos(dir) >= -0.01;
  const spots = [[-0.86, 0.1, 'pole'], [0.95, -0.2, undefined], [0.5, 0.9, 'sit']] as const;
  return o.crew.slice(0, 3).map((look, i) => ({
    at: raftSpot(dir, spots[i][0], spots[i][1]),
    state: { look, act: spots[i][2], faceRight, phase: o.phase ?? 0, leader: i === (o.leads ?? 0) ? o.leader : undefined },
  }));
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
  o: RaftParty & { goods?: number }
): void {
  const dir = o.dir ?? 0;
  const phase = o.phase ?? 0;
  const goods = clamp01(o.goods ?? 0);
  drawRaft(ctx, x, y, { built: 1, dir, afloat: true, phase });
  const load: { at: Pt; draw: (px: number, py: number) => void }[] = [];
  const add = (a: number, b: number, draw: (px: number, py: number) => void) => {
    const p = raftSpot(dir, a, b);
    load.push({ at: p, draw });
  };
  for (const { at, state } of raftCrew(o)) load.push({ at, draw: (px, py) => drawPerson(ctx, px, py, state) });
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

/* ========================================================================== *
 * the night
 * ========================================================================== */

export type FireState = 'large' | 'low' | 'embers' | 'dead';

/**
 * A campfire at one of four heights. The anchor is the middle of its stones.
 *
 * `large` is `drawBonfire`'s flames on `buildCampfire`'s ring; `low` is the
 * campfire every camp already had, with its flame moving; `embers` glows and
 * smokes and has no flame; `dead` is wet ash and black ends. `part` 'shine' is
 * only what gives light, to draw again over the dark; `under` is the wood and the
 * stones without their flames, for a caller with flames of its own.
 */
export function drawFire(
  ctx: Ctx, x: number, y: number, state: FireState, phase = 0, part: 'all' | 'shine' | 'under' = 'all'
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const all = part !== 'shine';
  if (state === 'large') {
    if (all) {
      stamp(ctx, once('campfire', buildCampfire), px, py);
      drawBeam(ctx, px - 9, py + 1, px + 7, py - 5, 4, PAL.wood);
      drawBeam(ctx, px + 9, py + 1, px - 7, py - 5, 4, PAL.woodDark);
    }
    if (part !== 'under') drawBonfire(ctx, px, py + 1, phase);
    return;
  }
  if (state === 'low') {
    if (all) stamp(ctx, once('campfire', buildCampfire), px, py);
    if (part !== 'under') drawFlame(ctx, px, py - 1, 9, phase * 1.7);
    return;
  }
  if (all && state === 'dead') {
    // Pale ash in its ring of stones, and the black ends of what burned.
    poly(ctx, diamond(px + 1, py + 1, 24), PAL.shadow);
    poly(ctx, diamond(px, py - 1, 21), '#77717c');
    poly(ctx, diamond(px, py - 1, 15), '#c9c5cc');
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      const sx = px + Math.cos(a) * 10;
      const sy = py - 1 + Math.sin(a) * 5;
      rect(ctx, sx - 1, sy - 2, 4, 3, PAL.stoneDark);
      rect(ctx, sx - 1, sy - 2, 3, 2, PAL.stoneLight);
    }
    drawBeam(ctx, px - 7, py + 1, px + 6, py - 5, 3, '#2f2838', '#8a8290');
    drawBeam(ctx, px + 7, py, px - 1, py - 4, 3, '#3a3040', '#8a8290');
    rect(ctx, px - 3, py + 1, 3, 1, '#eceaf0');
    return;
  }
  if (all) {
    poly(ctx, diamond(px + 1, py + 1, 16), PAL.shadowSoft);
    poly(ctx, diamond(px, py - 1, 13), '#5a4650');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      rect(ctx, px + Math.cos(a) * 7, py + (Math.sin(a) * 7) / 2 - 1, 2, 2, PAL.stone);
    }
    drawBeam(ctx, px - 4, py, px + 4, py - 3, 2, '#3a3040', '#6d6472');
    drawBeam(ctx, px + 3, py + 1, px - 3, py - 3, 2, '#2f2838', '#6d6472');
  }
  if (state === 'dead') return;
  const f = Math.floor(frac(phase * 0.6) * 4);
  const coals: Pt[] = [[-4, -1], [-2, 0], [0, -2], [2, 0], [3, -2], [-1, -3], [1, -1], [-3, -2]];
  for (const [i, [cx, cy]] of coals.entries()) {
    rect(ctx, px + cx, py + cy, i % 3 ? 1 : 2, 1, (i + f) % 4 === 0 ? FLAME.pale : (i + f) % 2 ? FLAME.mid : '#d8432b');
  }
  if (all) {
    for (let i = 0; i < 3; i++) {
      const k = frac(phase * 0.35 + i / 3);
      rect(ctx, px + Math.sin(k * 5 + i) * 2, py - 5 - k * 16, 2, 2, `rgba(232,228,238,${(0.5 * (1 - k)).toFixed(2)})`);
    }
  }
}

/**
 * A lamp on a post. It is `buildLamp` (or `buildStoneLamp`) with its
 * glass painted over: bright when lit, dark with a cold wick when not. The anchor is the foot.
 */
export function drawPostLight(
  ctx: Ctx, x: number, y: number, lit: number, stone = false, part: 'all' | 'shine' = 'all'
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  if (part === 'all') {
    stamp(ctx, stone ? once('lamp-stone', buildStoneLamp) : once('lamp', buildLamp), px, py);
  } else if (lit <= 0) return;
  const k = clamp01(lit);
  // The glass is the 6x6 pane both lamps carry at the same height.
  rect(ctx, px - 3, py - 32, 6, 6, mix('#5b6478', PAL.glassLit, k));
  if (k > 0) rect(ctx, px - 1, py - 31, 3, 4, mix(PAL.glassLit, FLAME.heart, k));
  else {
    rect(ctx, px - 2, py - 31, 1, 3, '#8b95a8');
    rect(ctx, px, py - 28, 1, 2, PAL.ink); // the cold wick
  }
}

/**
 * A rough shelter of poles and cut boughs, open at the front, 50px wide.
 *
 * `built`: to 0.3 bare poles, then boughs go on from the ground up, and at 1 it
 * is covered. The anchor is the middle of its floor. Somebody's bedroll fits
 * in front of it.
 */
export function drawShelter(ctx: Ctx, x: number, y: number, built = 1): void {
  const b = clamp01(built);
  if (b <= 0) return;
  const px = Math.round(x);
  const py = Math.round(y);
  const p = (dx: number, dy: number): Pt => [px + dx, py + dy];
  // The front: two feet and the crossing above them. The back is `d` away.
  const L = p(-22, -1);
  const R = p(2, 10);
  const T = p(-10, -23);
  const back = (q: Pt): Pt => [q[0] + 22, q[1] - 11];
  poly(ctx, [[L[0] - 2, L[1] + 2], [R[0], R[1] + 3], [back(R)[0] + 5, back(R)[1] + 3], back(L)], PAL.shadow);
  if (b >= 1) {
    poly(ctx, [L, R, T], '#33283a');
    poly(ctx, [p(-17, 0), p(-2, 7), p(-3, 3), p(-15, -4)], '#b7553f'); // bedding inside
    poly(ctx, [p(-17, 0), p(-13, 2), p(-13, -2), p(-16, -4)], '#e9d6b0');
  }
  const pole = (m: Pt, n: Pt, c: string = PAL.wood) => drawLine(ctx, m[0], m[1], n[0], n[1], c, 2);
  if (b < 1) {
    pole(back(L), back(T), PAL.woodDark);
    pole(back(R), back(T), PAL.woodDark);
  }
  // Boughs, in courses from the ground to the ridge, each lapping the last.
  const cover = b >= 1 ? 1 : clamp01((b - 0.3) / 0.6);
  const rows = 6;
  const done = Math.round(cover * rows);
  const edge = (m: Pt, k: number): Pt => [m[0] + (T[0] - m[0]) * k, m[1] + (T[1] - m[1]) * k];
  for (let i = 0; i < done; i++) {
    const m = edge(R, i / rows);
    const n = edge(R, (i + 1) / rows);
    const c = i % 2 ? PAL.leafDark : shade(PAL.leafDark, 0.14);
    poly(ctx, [[m[0] + 1, m[1] + 2], [back(m)[0] + 2, back(m)[1] + 2], back(n), n], c);
    for (let q = 0; q < 6; q++) {
      const f = (q + 0.3 + (i % 2) * 0.4) / 6.4;
      rect(ctx, m[0] + 22 * f, m[1] - 11 * f - 1, 1, 4, shade(c, -0.24));
      rect(ctx, m[0] + 22 * f + 2, m[1] - 11 * f - 3, 2, 1, shade(c, 0.24));
    }
  }
  pole(T, back(T));
  pole(L, [T[0] + 2, T[1] - 4]);
  pole(R, [T[0] - 3, T[1] - 4]);
  if (b >= 1) {
    // A fringe of boughs down the far leg, so the front reads as covered too.
    for (let i = 0; i < 7; i++) {
      const m = edge(L, i / 7);
      rect(ctx, m[0] - 3, m[1] - 3, 5, 3, i % 2 ? PAL.leafDark : shade(PAL.leafDark, 0.14));
    }
  }
}

/**
 * A bedroll on open ground: tied up, laid out, or with somebody in it. The
 * anchor is the middle of it, as it is for anybody asleep.
 */
export function drawBedroll(
  ctx: Ctx, x: number, y: number, state: 'rolled' | 'laid' | 'slept',
  o: { look?: Look; faceRight?: boolean; phase?: number } = {}
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const right = o.faceRight ?? true;
  const r = (dx: number, dy: number, w: number, h: number, c: string) =>
    rect(ctx, right ? px + dx : px - dx - w + 1, py + dy, w, h, c);
  if (state === 'rolled') {
    rect(ctx, px - 7, py, 15, 1, PAL.shadow);
    // The straw mat outside, the red blanket showing in the coil of the end.
    r(-10, -8, 15, 8, '#cdb079');
    r(-10, -9, 15, 1, '#e3cb98');
    r(-10, -8, 15, 1, '#e3cb98');
    r(-10, -1, 15, 1, '#a08650');
    for (const i of [-8, -5, 2]) r(i, -7, 1, 6, '#b89a63');
    for (const i of [-7, 1]) {
      r(i, -9, 2, 9, PAL.woodDark);
      r(i - 1, -5, 1, 2, PAL.woodDark); // the knot
    }
    // And the pillow, tucked under the straps.
    r(-5, -12, 6, 3, '#fdf8ef');
    r(-5, -10, 6, 1, '#cfc6b8');
    r(5, -9, 5, 9, '#a08650');
    r(4, -8, 7, 7, '#a08650');
    r(5, -8, 5, 7, '#d4775c');
    r(6, -7, 3, 5, '#8c3b2c');
    r(6, -6, 2, 3, '#e3a08a');
    return;
  }
  // The mat, wider than whoever is on it.
  rect(ctx, px - 17, py, 35, 2, PAL.shadow);
  r(-17, -4, 34, 5, '#cdb079');
  r(-17, 0, 34, 1, '#a08650');
  for (let i = 0; i < 5; i++) r(-13 + i * 7, -4, 1, 4, '#b89a63');
  if (state === 'slept' && o.look) {
    drawPerson(ctx, px, py - 1, { look: o.look, act: 'sleep', faceRight: right, phase: o.phase });
    return;
  }
  r(7, -6, 8, 4, '#e9d6b0');
  r(7, -3, 8, 1, '#bcab8d');
  r(-15, -6, 17, 5, '#b7553f');
  r(-15, -6, 17, 1, '#d4775c');
  r(2, -7, 4, 6, '#e3a08a'); // turned back
  r(-15, -2, 17, 1, shade('#b7553f', -0.3));
}

/* ========================================================================== *
 * what is out there
 * ========================================================================== */

/**
 * Two eyes in the dark, and nothing else: draw them in `shine`, after the night.
 *
 * (x, y) is the ground under them; they hang `up` px above it: 15 for
 * something crouched, `WOLF_EYES.up` for a wolf standing. `open` from 1, wide, to 0, shut, is how a caller blinks them.
 */
export function drawEyes(
  ctx: Ctx, x: number, y: number, o: { open?: number; up?: number; tint?: string } = {}
): void {
  const open = clamp01(o.open ?? 1);
  if (open <= 0.05) return;
  const px = Math.round(x);
  const py = Math.round(y) - (o.up ?? 15);
  const c = o.tint ?? '#ffe45c';
  const h = open > 0.5 ? 2 : 1;
  // A breath of glow round each, so they read as lit and not as two flowers.
  ctx.fillStyle = 'rgba(255, 214, 70, 0.2)';
  ctx.fillRect(px - 4, py - 1, 4, h + 2);
  ctx.fillRect(px + 1, py - 1, 4, h + 2);
  ctx.fillStyle = c;
  ctx.fillRect(px - 3, py, 2, h);
  ctx.fillRect(px + 2, py, 2, h);
}

const WOLF = { coat: '#7d8296', back: '#4d5167', pale: '#c9ccd6', leg: '#676b80', far: '#454960', nose: '#23202e' } as const;

/**
 * A wolf, 23px at the ear standing and 30 long: half as big again as the fox, on long
 * legs, grey with a dark back and a pale throat. The anchor is the ground under
 * its belly.
 *
 *   stand   head up and square on to you, tail hanging; it is looking
 *   walk    head level with the back, one stride to a phase of 1
 *   run     stretched out low, ears flat, tail streaming; one bound to 1
 */
export function drawWolf(
  ctx: Ctx, x: number, y: number,
  o: { pose: 'stand' | 'walk' | 'run'; faceRight?: boolean; phase?: number }
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const right = o.faceRight ?? true;
  const r = (dx: number, dy: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(right ? px + dx : px - dx - w + 1, py + dy, w, h);
  };
  const W = WOLF;
  const phase = o.phase ?? 0;
  const f = Math.floor(frac(phase) * 4);
  ctx.fillStyle = PAL.shadow;

  /** A leg in two joints, hip to paw, two pixels thick. */
  const limb = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: string) => {
    for (const [ax, ay, bx, by] of [[x0, y0, x1, y1], [x1, y1, x2, y2]]) {
      const n = Math.max(1, Math.abs(bx - ax), Math.abs(by - ay));
      for (let i = 0; i <= n; i++) r(Math.round(ax + ((bx - ax) * i) / n), Math.round(ay + ((by - ay) * i) / n), 2, 2, c);
    }
  };
  if (o.pose === 'run') {
    // Four frames: gathered under, pushing off, flat out, coming down.
    const y0 = [0, -2, -3, -1][f];
    const open = [-0.7, 0.5, 1, 0.3][f];
    ctx.fillRect(px - 11, py - 1, 24, 2);
    const hind = (c: string, lag: number) =>
      limb(-8, -9 + y0, -8 - Math.round(5 * open) + lag, -5 + y0, -7 - Math.round(11 * open) + lag, -2 + Math.round(y0 * open), c);
    const fore = (c: string, lag: number) =>
      limb(6, -9 + y0, 7 + Math.round(5 * open) + lag, -6 + y0, 6 + Math.round(12 * open) + lag, -2 + Math.round(y0 * open), c);
    hind(W.far, 2);
    fore(W.far, -3);
    // The tail: a brush, carried out behind and a little down.
    r(-14, -14 + y0, 5, 3, W.back);
    r(-18, -14 + y0, 5, 4, W.back);
    r(-20, -13 + y0, 3, 3, W.coat);
    // Deep in the chest, tucked at the belly.
    r(-10, -15 + y0, 19, 5, W.coat);
    r(-10, -15 + y0, 17, 2, W.back);
    r(-10, -11 + y0, 6, 3, W.coat);
    r(1, -11 + y0, 8, 3, W.coat);
    r(3, -9 + y0, 5, 1, W.pale);
    // Head low and forward, ears laid back along the neck.
    r(7, -17 + y0, 5, 6, W.coat);
    r(10, -18 + y0, 6, 5, W.coat);
    r(10, -18 + y0, 5, 1, W.back);
    r(7, -19 + y0, 4, 2, W.back);
    r(15, -16 + y0, 5, 3, W.coat);
    r(13, -14 + y0, 6, 1, W.pale);
    r(19, -16 + y0, 1, 1, W.nose);
    r(14, -17 + y0, 1, 1, '#ffe45c');
    hind(W.leg, 0);
    fore(W.leg, 0);
    return;
  }

  ctx.fillRect(px - 10, py - 1, 22, 2);
  const walk = o.pose === 'walk';
  const step = walk ? [[-2, 2], [0, 0], [2, -2], [0, 0]][f] : [0, 0];
  const lift = walk && f % 2 ? 1 : 0;
  // Far legs, then the tail, then the body.
  r(-7 + step[1], -7, 2, 7 - lift, W.far);
  r(6 + step[0], -7, 2, 7 - lift, W.far);
  r(-12, -12, 3, 4, W.back);
  r(-14, -9, 3, 6, W.back);
  r(-14, -4, 2, 2, W.coat);
  r(-10, -13, 18, 7, W.coat);
  r(-10, -13, 17, 2, W.back);
  r(-6, -7, 11, 1, W.leg);
  // Haunch and shoulder.
  r(-10, -11, 5, 6, W.coat);
  r(4, -13, 5, 8, W.coat);
  const leg = (dx: number, off: number) => {
    r(dx + off, -6, 2, 6, W.leg);
    r(dx + off, -1, 3, 1, W.back);
  };
  leg(-9, step[0]);
  leg(4, step[1]);
  if (walk) {
    // Head carried low and forward.
    r(8, -15, 3, 7, W.coat);
    r(8, -9, 3, 3, W.pale);
    r(10, -16, 6, 5, W.coat);
    r(10, -16, 5, 1, W.back);
    r(10, -18, 2, 2, W.back);
    r(13, -18, 2, 2, W.back);
    r(15, -14, 5, 3, W.coat);
    r(15, -12, 4, 1, W.pale);
    r(19, -14, 1, 1, W.nose);
    r(14, -15, 1, 1, '#ffe45c');
    return;
  }
  // Standing: neck up in its ruff, the face turned full on to whoever looks.
  r(3, -17, 11, 8, W.coat);
  r(2, -15, 2, 5, W.coat);
  r(6, -12, 6, 7, W.pale);
  r(7, -5, 4, 1, W.pale);
  // Ears: two small points, wide apart.
  r(4, -22, 3, 3, W.back);
  r(5, -23, 1, 1, W.back);
  r(12, -22, 3, 3, W.back);
  r(13, -23, 1, 1, W.back);
  // A broad brow, cheeks out past it, and a long narrow muzzle.
  r(4, -20, 11, 4, W.coat);
  r(6, -20, 7, 1, W.back);
  r(9, -20, 1, 4, W.back);
  r(3, -16, 13, 2, W.pale);
  r(5, -14, 9, 1, W.pale);
  r(7, -16, 5, 5, W.coat);
  r(8, -13, 3, 2, W.nose);
  r(8, -11, 3, 1, W.pale);
  r(6, -18, 2, 1, '#ffe45c');
  r(11, -18, 2, 1, '#ffe45c');
}

/** How far above a standing wolf's feet its eyes are, and how far ahead. */
export const WOLF_EYES = { up: 18, ahead: 9 } as const;

/**
 * A den: a hole under a bank of earth and roots, 56px across. The anchor is the
 * ground in front of the hole. `used` 1 is trodden bare with bones about; 0 is
 * grown over, and nobody is home.
 */
export function drawDen(ctx: Ctx, x: number, y: number, used = 1, seed = 1): void {
  const rng = mulberry32((seed * 7919) >>> 0);
  const px = Math.round(x);
  const py = Math.round(y);
  const u = clamp01(used);
  const earth = shade(PAL.dirtEdge, -0.22);
  const turf = shade(PAL.biome.forest, -0.06);
  poly(ctx, diamond(px + 2, py - 1, 62), PAL.shadow);
  // Trodden ground in front.
  if (u > 0) poly(ctx, diamond(px - 1, py + 3, 22 + 20 * u), mix(PAL.biome.forest, PAL.dirtAlt, 0.3 + 0.6 * u));
  // The bank: a hump, turf over earth.
  for (let i = -26; i <= 26; i++) {
    const h = Math.round(24 * Math.sqrt(Math.max(0, 1 - (i * i) / 720)) + Math.sin(i * 0.7) * 1.2);
    const foot = py - 1 + Math.round(3 * Math.cos((i / 26) * 1.5));
    rect(ctx, px + i, foot - h, 1, h, i > 8 ? shade(earth, -0.2) : earth);
    const cap = 7 + Math.round(2 * Math.sin(i * 1.3));
    rect(ctx, px + i, foot - h - 1, 1, Math.min(h, cap), i > 10 ? shade(turf, -0.2) : i < -8 ? shade(turf, 0.14) : turf);
  }
  // The hole, wider than high, with nothing to be seen in it.
  for (let q = 0; q < 14; q++) {
    const w = Math.round(11 * Math.sqrt(1 - ((13 - q) / 14) ** 2)) + 2;
    rect(ctx, px - w, py - 13 + q, w * 2, 1, q < 2 ? '#2b2230' : '#1d1826');
  }
  // Roots hanging over it.
  const root = (x0: number, y0: number, x1: number, y1: number) => drawLine(ctx, px + x0, py + y0, px + x1, py + y1, PAL.woodDark, 2);
  root(-20, -15, -8, -14);
  root(-8, -14, 4, -16);
  root(4, -16, 19, -11);
  root(-9, -14, -12, -4);
  root(10, -14, 14, -3);
  root(0, -15, 1, -10);
  for (const [i, s] of [[-24, 5], [-17, 4], [18, 5], [24, 4]] as const) {
    rect(ctx, px + i, py - 1 - s, s + 2, s, PAL.stoneDark);
    rect(ctx, px + i, py - 1 - s, s + 1, s - 2, PAL.stone);
  }
  if (u > 0.4) {
    // Bones, gnawed and left.
    const bone = (bx: number, by: number) => {
      rect(ctx, px + bx, py + by, 6, 1, PAL.chalk);
      rect(ctx, px + bx - 1, py + by - 1, 2, 1, PAL.chalk);
      rect(ctx, px + bx - 1, py + by + 1, 2, 1, PAL.chalk);
      rect(ctx, px + bx + 5, py + by - 1, 2, 1, PAL.chalk);
      rect(ctx, px + bx + 5, py + by + 1, 2, 1, PAL.chalk);
    };
    bone(-15, 4);
    bone(6, 7);
    // A rib cage.
    for (let i = 0; i < 4; i++) rect(ctx, px + 14 + i * 2, py + 1 + (i >> 1), 1, 4, PAL.chalk);
    rect(ctx, px + 13, py, 9, 1, PAL.chalk);
  } else {
    // Nobody comes: a web over one corner, dead leaves blown in, and grass
    // standing on the sill where feet would have worn it away.
    for (const [ex, ey] of [[-1, -13], [-5, -9], [-9, -4]] as const) drawLine(ctx, px - 11, py - 12, px + ex, py + ey, '#b9b4c6');
    drawLine(ctx, px - 4, py - 13, px - 7, py - 10, '#b9b4c6');
    drawLine(ctx, px - 7, py - 10, px - 10, py - 7, '#b9b4c6');
    for (let i = -13; i <= 13; i++) {
      const h = 2 + Math.floor(rng() * 4);
      rect(ctx, px + i, py + 2 - h, 1, h + 1, i % 3 === 0 ? PAL.leaf[1] : PAL.leafDark);
    }
    for (let i = 0; i < 7; i++) {
      rect(ctx, px - 20 + rng() * 40, py + 3 + rng() * 5, 2, 1, i % 2 ? '#c98a4a' : '#a8623c');
    }
  }
}

/**
 * Tracks along a line of points, in screen pixels, oldest first.
 *
 * `wolf` is a pad and four toes, nearly in one line as a wolf goes; `boot` is a
 * sole and a heel, left and right. `fresh` 1 is pressed sharp and dark, near 0
 * is all but gone. Lay them straight on the ground, before anything stands.
 */
export function drawTracks(
  ctx: Ctx, pts: readonly Pt[], o: { kind: 'wolf' | 'boot'; fresh?: number }
): void {
  const fresh = clamp01(o.fresh ?? 1);
  if (fresh <= 0 || pts.length < 2) return;
  const wolf = o.kind === 'wolf';
  const gap = wolf ? 14 : 9;
  const wide = wolf ? 2.5 : 3.5;
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * (0.2 + 0.62 * fresh);
  ctx.fillStyle = '#2c3a3c';
  let left = gap * 0.5;
  let side = 1;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i];
    const dx = pts[i + 1][0] - x0;
    const dy = pts[i + 1][1] - y0;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    let s = left;
    for (; s < len; s += gap) {
      const x = Math.round(x0 + ux * s - uy * wide * side);
      const y = Math.round(y0 + uy * s + ux * wide * side * 0.6);
      side = -side;
      /** A mark `f` px along the way they went and `c` px across it. */
      const dab = (f: number, c: number, w: number, h: number) =>
        ctx.fillRect(Math.round(x + ux * f - uy * c - w / 2), Math.round(y + uy * f + ux * c - h / 2), w, h);
      if (wolf) {
        dab(-1, 0, 3, 3);
        dab(3, -1.2, 1, 1);
        dab(3, 1.2, 1, 1);
        dab(1.4, -3, 1, 1);
        dab(1.4, 3, 1, 1);
      } else {
        dab(1.4, 0, 3, 3);
        dab(-2.4, 0, 2, 2);
      }
    }
    left = s - len;
  }
  ctx.globalAlpha = prev;
}

/* ---------------------------------- cliff --------------------------------- */

export interface CliffSpec {
  /** Width of the face and its height, in pixels. */
  w?: number;
  h?: number;
  /** The rough way up: 0 is bare rock, 1 a stair of worn ledges to the top. */
  way?: number;
  /** Good stone lying on top, 0 to 1. */
  stone?: number;
  seed?: number;
}

/** Where the way up runs, foot first, from the cliff's anchor. Walk a person
 * along it. */
export function cliffWay(spec: CliffSpec = {}): Pt[] {
  const w = spec.w ?? 150;
  const h = spec.h ?? 62;
  return [
    [w * 0.02, 8], [w * 0.1, -h * 0.1], [w * 0.26, -h * 0.3],
    [w * 0.05, -h * 0.55], [-w * 0.1, -h * 0.72], [w * 0.04, -h * 1.02],
  ];
}

/**
 * A cliff with grass along its top, stone lying up there, and a way up.
 *
 * The anchor is the foot of the face, at its middle. The top is `h` up and 26px
 * deep. Bake it into a sprite if it stands still: it is about two thousand fills.
 */
export function drawCliff(ctx: Ctx, x: number, y: number, spec: CliffSpec = {}): void {
  const w = spec.w ?? 150;
  const h = spec.h ?? 62;
  const way = clamp01(spec.way ?? 1);
  const stone = clamp01(spec.stone ?? 1);
  const rng = mulberry32(((spec.seed ?? 4) * 2654435761) >>> 0);
  const px = Math.round(x);
  const py = Math.round(y);
  const half = w / 2;
  const rock = '#a39c94';
  const jag: number[] = [];
  for (let i = 0; i <= Math.ceil(w / 6) + 1; i++) jag.push(Math.round((rng() - 0.5) * 5));
  /** Ends come forward and down, so it reads as a shoulder of the hill. */
  const topAt = (dx: number) => -h * (1 - 0.62 * Math.pow(Math.abs(dx) / half, 5)) + jag[Math.floor((dx + half) / 6)] * 0.6;
  const footAt = (dx: number) => 5 * (1 - (dx / half) ** 2) + jag[Math.floor((dx + half) / 6) + 1] * 0.4;
  poly(ctx, [[px - half - 4, py], [px, py + 12], [px + half + 6, py + 2], [px + half - 6, py - 8], [px - half + 6, py - 8]], PAL.shadow);

  // Turf along the top, and the ground behind it.
  const turf = PAL.biome.moor;
  for (let i = -Math.floor(half); i < half; i++) {
    const t = topAt(i);
    const depth = 26 * Math.sqrt(Math.max(0, 1 - (i / half) ** 2));
    rect(ctx, px + i, py + t - depth, 1, depth + 3, turf);
    if (depth > 8) rect(ctx, px + i, py + t - depth, 1, 3, shade(turf, 0.14));
  }
  // The face: buttresses, each broken at its own heights into slabs that stand
  // one out from another, so that no line runs from top to bottom.
  let i = -Math.floor(half);
  while (i < half) {
    const bw = 11 + Math.floor(rng() * 13);
    let y0 = -h - 6;
    let out = 0;
    while (y0 < 8) {
      const tall = h * (0.2 + rng() * 0.3);
      const tone = (rng() - 0.5) * 0.2;
      const turn = 0.45 + rng() * 0.35;
      const y1 = y0 + tall;
      for (let q = 0; q < bw && i + q < half; q++) {
        const dx = i + q;
        const k = q / bw;
        const slope = Math.round((k - 0.5) * 3);
        const c = k < turn ? 0.06 : k < 0.9 ? -0.18 : -0.34;
        const t = Math.max(Math.round(topAt(dx)) + 2, Math.round(y0) + slope);
        const b = Math.min(Math.round(footAt(dx)), Math.round(y1) + slope);
        if (b <= t) continue;
        rect(ctx, px + dx, py + t, 1, b - t, shade(rock, c + tone));
        // The top of a slab catches the light; what overhangs it is dark.
        if (out && b - t > 3) {
          rect(ctx, px + dx, py + t, 1, 2, shade(rock, k < turn ? 0.42 : 0.2));
          rect(ctx, px + dx, py + t - 1, 1, 1, shade(rock, -0.45));
        }
      }
      if (out && rng() < 0.3 && i + 6 < half && y0 > topAt(i) + 4 && y0 > topAt(i + 6) + 4 && y0 < footAt(i) - 3) rect(ctx, px + i + 2, py + y0, 4, 2, PAL.moss);
      y0 = y1;
      out++;
    }
    i += bw;
  }
  // Grass hanging over the lip.
  for (let q = -Math.floor(half); q < half; q++) {
    const t = topAt(q);
    rect(ctx, px + q, py + t, 1, 3 + (Math.sin(q * 1.9) > 0.2 ? 2 : 0), shade(PAL.biome.moor, -0.12));
    if (q % 5 === 0) rect(ctx, px + q, py + t - 1, 1, 2, PAL.moss);
  }

  // The way up: worn ledges, pale with use, each with a dark riser under it.
  if (way > 0) {
    const tread = mix(PAL.dirtPale, rock, 0.3);
    const line = cliffWay(spec);
    let total = 0;
    for (let q = 0; q + 1 < line.length; q++) total += Math.hypot(line[q + 1][0] - line[q][0], line[q + 1][1] - line[q][1]);
    let gone = 0;
    for (let q = 0; q + 1 < line.length; q++) {
      const [x0, y0] = line[q];
      const [x1, y1] = line[q + 1];
      const len = Math.hypot(x1 - x0, y1 - y0);
      for (let s = 0; s < len; s += 5 + Math.floor(rng() * 3)) {
        // Taken before the way runs out, so a shorter one is a prefix.
        const wide = 8 + Math.floor(rng() * 5);
        const slip = Math.floor(rng() * 3) - 1;
        if ((gone + s) / total > way) break;
        const sx = px + x0 + ((x1 - x0) * s) / len - (wide >> 1) + slip;
        const sy = py + y0 + ((y1 - y0) * s) / len;
        rect(ctx, sx, sy + 1, wide, 3, shade(rock, -0.46));
        rect(ctx, sx, sy - 1, wide, 2, tread);
        rect(ctx, sx, sy - 2, wide - 1, 1, shade(tread, 0.4));
      }
      gone += len;
    }
  }

  // Good stone on top: pale squared blocks, standing up against the sky.
  const blocks = Math.round(stone * 7);
  const spots: Pt[] = [[-0.3, -9], [-0.2, -13], [0.24, -11], [0.34, -7], [-0.38, -5], [0.14, -16], [-0.27, -20]];
  for (const [dx, up] of spots.slice(0, blocks).sort((m, n) => n[1] * -1 - m[1] * -1)) {
    const bx = px + Math.round(dx * w);
    const by = py + Math.round(topAt(Math.max(-half + 1, Math.min(half - 1, dx * w))) + up + 6);
    const s = 7 + Math.floor(rng() * 4);
    const u = 8 + Math.floor(rng() * 5);
    const m = Math.floor(rng() * 5) - 2;
    poly(ctx, diamond(bx + 1, by - 2, s * 2 + 6), PAL.shadow);
    // Rough, not cut: the two faces meet off the middle and the crown is chipped.
    poly(ctx, [[bx - s, by - 4], [bx + m, by], [bx + m, by - u + 1], [bx - s + 2, by - u - 3]], PAL.stone);
    poly(ctx, [[bx + m, by], [bx + s, by - 4], [bx + s - 2, by - u], [bx + m, by - u + 1]], PAL.stoneDark);
    poly(ctx, [[bx - s + 2, by - u - 3], [bx + m, by - u + 1], [bx + s - 2, by - u], [bx + s - 5, by - u - 5], [bx - 2, by - u - 6]], '#f2eee6');
    rect(ctx, bx - s + 3, by - 6, 3, 1, PAL.stoneDark);
  }
  // Fallen pieces at the foot.
  for (const [dx, s] of [[-0.4, 6], [-0.33, 4], [0.38, 5], [0.45, 7], [-0.16, 3]] as const) {
    const bx = px + dx * w;
    const by = py + footAt(dx * w) + 2;
    rect(ctx, bx, by - s + 1, s + 2, s, shade(rock, -0.3));
    rect(ctx, bx, by - s, s + 1, s - 1, shade(rock, 0.14));
  }
}

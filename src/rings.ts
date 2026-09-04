/**
 * Genesis — the world beyond the valley.
 *
 * Today's map is one fixed rectangle: `bounds` ±40/±46 in u/v, planned up
 * front, and outside it there is nothing at all. This module is the first step
 * past that. It adds two things and changes none:
 *
 *   worldPlan(seed)        a COARSE plan of the whole world, decided at ring
 *                          resolution — where the river goes once it leaves
 *                          the valley, where the range runs, where the bog
 *                          sits, which quarters are deep wood.
 *   generateRing(seed, r)  the chunks, terrain and dressing of ring `r`,
 *                          a pure function of (seed, ring) and, per chunk,
 *                          of (seed, ring, cell, chunk).
 *
 * THE SHAPE OF THE WORLD
 *
 * The world is a lattice of CELLS, each exactly the size of ring 0's bounds:
 * 80 wide in u, 92 tall in v. Cell (0,0) is today's valley. Ring `r` is the
 * square annulus of cells with `max(|a|,|b|) === r` — so ring 1 is the eight
 * cells around the middle, ring 2 the sixteen around those. A cell tiles
 * seamlessly onto its neighbours, and each is chunked on the same 8×10 grid
 * the core uses, so a frontier chunk is exactly the size of a home chunk.
 *
 * THE PLAN ABOVE THE CHUNKS
 *
 * The plan is deliberately tiny — three facts and one lattice roll:
 *
 *   1. The river has two mouths, and they are the ones `gen.ts` already
 *      pinned to the bounds edge. `river[0]` is the SOURCE, `river[n-1]` is
 *      the OUTFLOW. Nothing about the plan is invented where the core already
 *      has an answer.
 *   2. Water runs downhill and ends up in a swamp. So the source's outward
 *      bearing points at the RANGE — a straight ridge axis about a ring out,
 *      lying across the water's line — and the outflow's bearing points at the
 *      BOG, a disc about a ring out the other way. That one sentence is the
 *      whole geography: hills upstream, marsh downstream, and the continued
 *      river bending toward each.
 *   3. Everything the range and the bog do not claim is either ordinary
 *      country that grows as today ('wold') or old uncleared forest
 *      ('deepwood'), decided by a single per-cell roll.
 *
 * Ring 0 is never planned. It is 'wold' by definition, because it is the
 * valley, and `generateRing(seed, 0)` returns nothing at all: the core map is
 * the core map. That is what keeps a seed-only world byte-identical.
 *
 * HARD RULES, same as gen.ts: no DOM, no Date.now(), no Math.random(), every
 * draw through mulberry32 off a seed derived with hashSeed. Importable under
 * bare Node 22 for the harness.
 */

import {
  TREE_DENSITY,
  SCATTER_KINDS,
  rollKindFrom,
  woodland,
  generateMap,
} from './gen.ts';
import {
  hashSeed,
  mulberry32,
  uv,
  type Biome,
  type Chunk,
  type GenesisMap,
  type PropSpec,
  type Rect,
  type TreeKind,
  type TreeSpec,
  type Vec2,
} from './types.ts';

type Pt = [number, number];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x);

/** Nearest distance from `p` to a polyline. Same maths as gen.ts's polyDist,
 * kept local so this module does not reach into gen.ts's privates. */
function polyDist(p: Pt, line: Pt[]): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2, 0, 1) : 0;
    const d = Math.hypot(p[0] - (a[0] + dx * t), p[1] - (a[1] + dy * t));
    if (d < best) best = d;
  }
  return best;
}

/* ============================== the lattice =============================== */

/** Cell size in u/v — exactly ring 0's bounds, so cells tile without a seam. */
export const CELL_U = 80;
export const CELL_V = 92;

/** Ring 0's bounds, repeated here so a ring can be laid out without building
 * a map first. `gen.ts` writes exactly this rectangle. */
export const CORE_BOUNDS: Rect = { u0: -40, v0: -46, u1: 40, v1: 46 };
export const CORE_CONTENT: Rect = { u0: -34, v0: -40, u1: 34, v1: 40 };

/** The bounds of lattice cell (a, b). */
export function cellBounds(a: number, b: number): Rect {
  return {
    u0: CORE_BOUNDS.u0 + a * CELL_U,
    v0: CORE_BOUNDS.v0 + b * CELL_V,
    u1: CORE_BOUNDS.u1 + a * CELL_U,
    v1: CORE_BOUNDS.v1 + b * CELL_V,
  };
}

/** Every cell of ring `r`, in a fixed order: the ring walked row by row from
 * the bottom-left corner. Order is part of the contract — ids depend on it. */
export function ringCells(r: number): [number, number][] {
  if (r <= 0) return [[0, 0]];
  const out: [number, number][] = [];
  for (let b = -r; b <= r; b++) {
    for (let a = -r; a <= r; a++) {
      if (Math.max(Math.abs(a), Math.abs(b)) === r) out.push([a, b]);
    }
  }
  return out;
}

/** The full extent of rings 0..n. */
export function ringsBounds(n: number): Rect {
  return {
    u0: CORE_BOUNDS.u0 - n * CELL_U,
    v0: CORE_BOUNDS.v0 - n * CELL_V,
    u1: CORE_BOUNDS.u1 + n * CELL_U,
    v1: CORE_BOUNDS.v1 + n * CELL_V,
  };
}

/** …and the rect the camera should frame for them. */
export function ringsContent(n: number): Rect {
  return {
    u0: CORE_CONTENT.u0 - n * CELL_U,
    v0: CORE_CONTENT.v0 - n * CELL_V,
    u1: CORE_CONTENT.u1 + n * CELL_U,
    v1: CORE_CONTENT.v1 + n * CELL_V,
  };
}

/** A cell's own seed. Every draw made inside a cell hangs off this and
 * nothing else, so a cell is the same whether it was generated alone, with
 * its ring, or with ten rings around it. */
export const cellSeed = (seed: number, a: number, b: number): number =>
  hashSeed(`${seed >>> 0}:cell:${a}:${b}`);

/* =============================== the plan ================================ */

/** What a cell of the frontier is, before any chunk is cut out of it. */
export type CellKind = 'wold' | 'bog' | 'deepwood' | 'range';

export interface CellPlan {
  a: number;
  b: number;
  ring: number;
  kind: CellKind;
  /** 0..1 — how far up the range this cell sits. Drives scree. */
  relief: number;
  /** 0..1 — how deep into the bog. Drives standing water. */
  wet: number;
  seed: number;
  bounds: Rect;
}

export interface WorldPlan {
  seed: number;
  /** Ring 0's upstream mouth, in u/v, and the bearing the water arrives on. */
  source: Pt;
  sourceDir: number;
  /** Ring 0's downstream mouth, and the bearing it leaves on. */
  outflow: Pt;
  outflowDir: number;
  /** The range: a straight ridge axis. `p` is a point on it, `dir` its
   * bearing, `half` how wide a band of cells it claims. */
  range: { p: Pt; dir: number; half: number };
  /** The bog: a disc the outflow runs into. */
  bog: { p: Pt; r: number };
}

/**
 * The coarse plan of the whole world, from the seed alone.
 *
 * It reads ring 0's river to find the two mouths — the one place the plan is
 * not free to invent, because the core already decided it — and then places
 * the range and the bog off those two bearings.
 */
export function worldPlan(seed: number): WorldPlan {
  const core = generateMap(seed >>> 0);
  const river: Pt[] = core.river.map((g) => [g[0] - g[1], g[0] + g[1]] as Pt);
  const n = river.length;

  const source = river[0];
  const outflow = river[n - 1];
  // Outward bearing at each mouth: the tangent of the last segment, pointing
  // away from the valley.
  const sourceDir = Math.atan2(river[0][1] - river[1][1], river[0][0] - river[1][0]);
  const outflowDir = Math.atan2(
    outflow[1] - river[n - 2][1],
    outflow[0] - river[n - 2][0]
  );

  const rng = mulberry32(hashSeed(`${seed >>> 0}:plan`));

  // The range sits about a ring out on the source bearing, lying ACROSS the
  // water's line (the water comes down out of it), with a seeded lean so two
  // days do not share a skyline.
  const rr = lerp(0.85, 1.15, rng());
  const rangeP: Pt = [
    source[0] + Math.cos(sourceDir) * CELL_U * rr,
    source[1] + Math.sin(sourceDir) * CELL_V * rr,
  ];
  const rangeDir = sourceDir + Math.PI / 2 + (rng() - 0.5) * 0.7;

  // The bog sits about a ring out the other way, where the outflow spreads.
  const br = lerp(0.8, 1.1, rng());
  const bogP: Pt = [
    outflow[0] + Math.cos(outflowDir) * CELL_U * br,
    outflow[1] + Math.sin(outflowDir) * CELL_V * br,
  ];

  return {
    seed: seed >>> 0,
    source,
    sourceDir,
    outflow,
    outflowDir,
    range: { p: rangeP, dir: rangeDir, half: lerp(26, 40, rng()) },
    bog: { p: bogP, r: lerp(52, 74, rng()) },
  };
}

/** Perpendicular distance from a point to the range axis, in u/v. */
function rangeDist(plan: WorldPlan, p: Pt): number {
  const du = p[0] - plan.range.p[0];
  const dv = p[1] - plan.range.p[1];
  // The component across the axis. u is squashed because a u unit is twice a
  // v unit on screen, and the plan is meant to read on screen.
  const nx = -Math.sin(plan.range.dir);
  const ny = Math.cos(plan.range.dir);
  return Math.abs(du * 0.5 * nx + dv * ny) * 1.0;
}

/**
 * What one cell of the lattice is. Pure in (plan, a, b) — a cell never looks
 * at its neighbours, which is what makes a ring generable on its own.
 */
export function cellPlan(plan: WorldPlan, a: number, b: number): CellPlan {
  const ring = Math.max(Math.abs(a), Math.abs(b));
  const bounds = cellBounds(a, b);
  const c: Pt = [(bounds.u0 + bounds.u1) / 2, (bounds.v0 + bounds.v1) / 2];
  const seed = cellSeed(plan.seed, a, b);

  // Ring 0 is the valley. It is never planned and never re-decided.
  if (ring === 0) {
    return { a, b, ring, kind: 'wold', relief: 0, wet: 0, seed, bounds };
  }

  const dR = rangeDist(plan, c);
  const dB = Math.hypot((c[0] - plan.bog.p[0]) * 0.5, c[1] - plan.bog.p[1]);
  const relief = clamp(1 - dR / (plan.range.half * 1.7), 0, 1);
  const wet = clamp(1 - dB / (plan.bog.r * 1.4), 0, 1);

  let kind: CellKind;
  if (dR < plan.range.half) kind = 'range';
  else if (dB < plan.bog.r) kind = 'bog';
  else {
    // Everything else is either country that grows as today, or wood nobody
    // ever got to. One roll, off the cell's own seed.
    const rng = mulberry32(seed);
    kind = rng() < 0.45 ? 'deepwood' : 'wold';
  }

  return { a, b, ring, kind, relief, wet, seed, bounds };
}

/** The plan for every cell of rings 0..n, in ring order. Small enough to hold
 * whole, and the thing to look at when asking "what is out there?". */
export function planCells(plan: WorldPlan, n: number): CellPlan[] {
  const out: CellPlan[] = [];
  for (let r = 0; r <= n; r++) {
    for (const [a, b] of ringCells(r)) out.push(cellPlan(plan, a, b));
  }
  return out;
}

/* ============================ the river, onward =========================== */

/** How far apart the continued river's control points sit, in u/v. */
const RIVER_STEP = 4.5;

/**
 * Walk one mouth of ring 0's river outward to the edge of ring `n`.
 *
 * The water keeps the bearing it left on, wanders on a seeded pair of sines,
 * and leans toward `toward` — the range for the source, the bog for the
 * outflow — so the continuation says something about the plan instead of
 * drifting off at random. It stops at the outer bounds.
 */
function continueRiver(
  plan: WorldPlan,
  from: Pt,
  dir0: number,
  toward: Pt,
  n: number,
  salt: string
): Pt[] {
  const b = ringsBounds(n);
  const rng = mulberry32(hashSeed(`${plan.seed}:river:${salt}`));
  // The wander, and how hard the water steers. The lean is deliberately weak
  // against the wander: a river that goes straight at what the plan told it to
  // go at reads as a ruled line at the fitted overview, which is the one thing
  // the core river never does.
  const amp = 0.34 + rng() * 0.22;
  const ph = 0.34 + rng() * 0.5;
  const off = rng() * Math.PI * 2;
  const lean = 0.05 + rng() * 0.06;

  const pts: Pt[] = [[from[0], from[1]]];
  let dir = dir0;
  let p: Pt = [from[0], from[1]];
  /** Latched the moment the water reaches what it was heading for. Without the
   * latch it would steer back the instant it overshot, and orbit. */
  let arrived = false;
  // Generous cap: the diagonal of the outer bounds over the step length.
  const maxSteps = Math.ceil((Math.hypot(b.u1 - b.u0, b.v1 - b.v0) / RIVER_STEP) * 4);
  for (let i = 0; i < maxSteps; i++) {
    // Bend toward the thing this mouth is heading for — but only on the way
    // there. Once the water is level with the range or out in the bog it stops
    // steering and runs on, so a continuation always leaves the world rather
    // than circling its own destination forever.
    const far = Math.hypot((toward[0] - p[0]) * 0.5, toward[1] - p[1]);
    if (far <= RIVER_STEP * 3) arrived = true;
    if (!arrived) {
      const want = Math.atan2(toward[1] - p[1], toward[0] - p[0]);
      let d = want - dir;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      dir += d * lean;
    }
    dir += Math.sin(i * ph + off) * amp * 0.35 + Math.sin(i * ph * 2.7 + off * 1.7) * amp * 0.18;

    p = [p[0] + Math.cos(dir) * RIVER_STEP, p[1] + Math.sin(dir) * RIVER_STEP];
    pts.push(p);
    if (p[0] < b.u0 || p[0] > b.u1 || p[1] < b.v0 || p[1] > b.v1) break;
  }
  return pts;
}

/** Both continuations, for a world of `n` rings. Empty when n is 0. */
export function ringRivers(plan: WorldPlan, n: number): Pt[][] {
  if (n <= 0) return [];
  return [
    continueRiver(plan, plan.source, plan.sourceDir, plan.range.p, n, 'source'),
    continueRiver(plan, plan.outflow, plan.outflowDir, plan.bog.p, n, 'outflow'),
  ];
}

/* ============================== a ring's land ============================= */

/** Chunks per cell, exactly the core's grid so a frontier chunk is the same
 * size as a home chunk. */
const CU = 8;
const CV = 10;

export interface RingLayer {
  seed: number;
  ring: number;
  /** The annulus this ring occupies — outer bounds minus the hole. */
  bounds: Rect;
  cells: CellPlan[];
  chunks: Chunk[];
  trees: TreeSpec[];
  scatter: PropSpec[];
}

/**
 * The ground of one cell, cut into chunks.
 *
 * The cell's `kind` sets the character; the river and the cell's own relief
 * and wetness decide the rest. The lattice tests are the same integer trick
 * the core uses for its forest and moor patches, so the frontier's texture
 * reads as the same hand.
 */
function cellChunks(cp: CellPlan, rivers: Pt[][], coreRiver: Pt[]): Chunk[] {
  const out: Chunk[] = [];
  const cw = (cp.bounds.u1 - cp.bounds.u0) / CU;
  const ch = (cp.bounds.v1 - cp.bounds.v0) / CV;
  const all = [coreRiver, ...rivers];

  for (let j = 0; j < CV; j++) {
    for (let i = 0; i < CU; i++) {
      const u0 = cp.bounds.u0 + i * cw;
      const v0 = cp.bounds.v0 + j * ch;
      const c: Pt = [u0 + cw / 2, v0 + ch / 2];

      let nearRiver = Infinity;
      for (const line of all) {
        if (line.length >= 2) nearRiver = Math.min(nearRiver, polyDist(c, line));
      }

      // The two lattices, keyed like the core's: a pure function of the cell
      // index, the chunk index and the seed, and no randomness spent.
      const latA = (i * 7 + j * 13 + (cp.seed % 5)) % 5 === 0;
      const latB = (i * 5 + j * 11 + (cp.seed % 7)) % 3 === 0;

      let biome: Biome;
      switch (cp.kind) {
        case 'range':
          // High stone. Loose scree along the spine, thin turf either side,
          // and the becks that come off it are still wet ground.
          if (nearRiver < 4.5) biome = 'wetland';
          else if (cp.relief > 0.55 && latB) biome = 'scree';
          else if (cp.relief > 0.8) biome = 'scree';
          else biome = 'highland';
          break;
        case 'bog':
          // Sour flat country. Wetter the deeper in, with islands of moor.
          if (nearRiver < 7) biome = 'bog';
          else if (cp.wet > 0.45) biome = latA ? 'wetland' : 'bog';
          else if (latB) biome = 'moor';
          else biome = 'bog';
          break;
        case 'deepwood':
          // Old wood. Glades on the lattice, wet ground down the water.
          if (nearRiver < 5.5) biome = 'wetland';
          else if (latA) biome = 'meadow';
          else biome = 'deepwood';
          break;
        default:
          // 'wold': country that would grow exactly as the valley does, which
          // is the point — the frontier is not all teeth.
          if (nearRiver < 5.5) biome = 'wetland';
          else if (latA) biome = 'forest';
          else if (latB && nearRiver > 9.5) biome = 'moor';
          else biome = 'meadow';
          break;
      }

      out.push({
        id: `r${cp.ring}c${cp.a}_${cp.b}_${i}_${j}`,
        u0,
        v0,
        u1: u0 + cw,
        v1: v0 + ch,
        biome,
        seed: (cp.seed + i * 101 + j * 313) >>> 0,
      });
    }
  }
  return out;
}

/**
 * Ring `ring` of the world for `seed`: its cells, chunks, wood and dressing.
 *
 * `generateRing(seed, 0)` is empty by definition — ring 0 is the map `gen.ts`
 * builds, and this module never touches it.
 *
 * A pure function of its arguments, and of nothing else: nothing here reads
 * a neighbouring ring, a pace, or a clock.
 */
export function generateRing(seed: number, ring: number, outerRings = ring): RingLayer {
  const s = seed >>> 0;
  const plan = worldPlan(s);
  const bounds =
    ring <= 0 ? { ...CORE_BOUNDS } : ringsBounds(ring);

  if (ring <= 0) {
    return { seed: s, ring: 0, bounds, cells: [], chunks: [], trees: [], scatter: [] };
  }

  const core = generateMap(s);
  const coreRiver: Pt[] = core.river.map((g) => [g[0] - g[1], g[0] + g[1]] as Pt);
  const rivers = ringRivers(plan, Math.max(ring, outerRings));

  const cells = ringCells(ring).map(([a, b]) => cellPlan(plan, a, b));
  const chunks: Chunk[] = [];
  for (const cp of cells) chunks.push(...cellChunks(cp, rivers, coreRiver));

  /* ---- the wood -------------------------------------------------------- */
  // Same shape as the core's chunk pass: one substream per chunk, `seed+991`,
  // a target off the density table, four tries per tree. No spacing index —
  // there are no plots or roads out here to keep clear of, so a chunk is
  // planted with no reference to any other chunk. That is deliberate: it is
  // what lets a single chunk be generated on demand later.
  const tables = woodland(s);
  const trees: TreeSpec[] = [];
  const scatter: PropSpec[] = [];

  for (const chunk of chunks) {
    const crng = mulberry32((chunk.seed + 991) >>> 0);
    const area = (chunk.u1 - chunk.u0) * (chunk.v1 - chunk.v0);
    const target = Math.round(area * TREE_DENSITY[chunk.biome]);
    const table = tables[chunk.biome];
    for (let t = 0; t < target; t++) {
      const p: Pt = [lerp(chunk.u0, chunk.u1, crng()), lerp(chunk.v0, chunk.v1, crng())];
      const kind = rollKindFrom(crng(), table) as TreeKind;
      // Nothing grows in the channel itself.
      let inWater = false;
      for (const line of [coreRiver, ...rivers]) {
        if (line.length >= 2 && polyDist(p, line) < 1.6) {
          inWater = true;
          break;
        }
      }
      if (inWater) continue;
      const [gx, gy] = uv(p[0], p[1]);
      trees.push({
        id: `${chunk.id}t${t}`,
        kind,
        gx,
        gy,
        seed: (chunk.seed + t * 37) >>> 0,
      });
    }

    /* ---- dressing ------------------------------------------------------ */
    // A handful per chunk, off a second substream so the wood and the stones
    // do not shift each other.
    const srng = mulberry32((chunk.seed + 7717) >>> 0);
    const dress = chunk.biome === 'scree' ? 9 : chunk.biome === 'bog' ? 6 : 4;
    for (let t = 0; t < dress; t++) {
      const p: Pt = [lerp(chunk.u0, chunk.u1, srng()), lerp(chunk.v0, chunk.v1, srng())];
      let kind = rollKindFrom(srng(), SCATTER_KINDS[chunk.biome]);
      let nearRiver = Infinity;
      for (const line of [coreRiver, ...rivers]) {
        if (line.length >= 2) nearRiver = Math.min(nearRiver, polyDist(p, line));
      }
      if (nearRiver < 1.6) continue;
      if (kind === 'reeds' && nearRiver > 5) kind = 'bush';
      if (nearRiver < 3.4 && srng() < 0.45) kind = 'reeds';
      const [gx, gy] = uv(p[0], p[1]);
      scatter.push({ id: `${chunk.id}p${t}`, kind, gx, gy, seed: (chunk.seed + t * 131) >>> 0 });
    }
  }

  return { seed: s, ring, bounds, cells, chunks, trees, scatter };
}

/* ============================ core plus rings ============================= */

/**
 * The valley plus `rings` outer rings, as one map the existing renderer can
 * eat whole.
 *
 * `generateRingedMap(seed, 0)` returns `generateMap(seed)` itself — the same
 * object, not a copy — so ring 0 is byte-identical by construction rather than
 * by carefulness. Everything a ring adds is APPENDED: chunks after the core's
 * chunks, trees after the core's trees, and the continued water in its own
 * `ringRivers` field rather than spliced into `river`, because `river` is the
 * reach the roads were routed against and the boats run along, and lengthening
 * it would move every arclength fraction in the renderer.
 *
 * There are no sites, roads, bridges or crews out here. The ring is terrain.
 */
export function generateRingedMap(seed: number, rings = 0, pace = 1): GenesisMap {
  const core = generateMap(seed >>> 0, pace);
  if (rings <= 0) return core;

  const plan = worldPlan(seed >>> 0);
  const chunks = [...core.chunks];
  const trees = [...core.trees];
  const scatter = [...core.scatter];
  for (let r = 1; r <= rings; r++) {
    const layer = generateRing(seed >>> 0, r, rings);
    chunks.push(...layer.chunks);
    trees.push(...layer.trees);
    scatter.push(...layer.scatter);
  }

  return {
    ...core,
    bounds: ringsBounds(rings),
    content: ringsContent(rings),
    chunks,
    trees,
    scatter,
    rings,
    ringRivers: ringRivers(plan, rings).map((line) =>
      line.map((p) => uv(p[0], p[1]) as Vec2)
    ),
  };
}

/** Every cell of the plan out to `n` rings, as one printable table. The
 * harness and the play route both read this rather than re-deriving it. */
export function describePlan(seed: number, n: number): string[] {
  const plan = worldPlan(seed >>> 0);
  const out = [
    `plan seed ${seed >>> 0}`,
    `  source  (${plan.source[0].toFixed(1)}, ${plan.source[1].toFixed(1)}) ` +
      `bearing ${((plan.sourceDir * 180) / Math.PI).toFixed(0)}°`,
    `  outflow (${plan.outflow[0].toFixed(1)}, ${plan.outflow[1].toFixed(1)}) ` +
      `bearing ${((plan.outflowDir * 180) / Math.PI).toFixed(0)}°`,
    `  range   through (${plan.range.p[0].toFixed(1)}, ${plan.range.p[1].toFixed(1)}) ` +
      `bearing ${((plan.range.dir * 180) / Math.PI).toFixed(0)}° half ${plan.range.half.toFixed(1)}`,
    `  bog     at (${plan.bog.p[0].toFixed(1)}, ${plan.bog.p[1].toFixed(1)}) r ${plan.bog.r.toFixed(1)}`,
  ];
  for (const cp of planCells(plan, n)) {
    if (cp.ring === 0) continue;
    out.push(
      `  cell ${String(cp.a).padStart(2)},${String(cp.b).padStart(2)} ring ${cp.ring} ` +
        `${cp.kind.padEnd(8)} relief ${cp.relief.toFixed(2)} wet ${cp.wet.toFixed(2)}`
    );
  }
  return out;
}

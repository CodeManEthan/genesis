/**
 * The frontier: what stands in the valley's way.
 *
 * Everything the settled valley has is easy ground. Out past the last lane the
 * land stops cooperating — a gorge with no bottom anybody has found, peat that
 * swallows a barrow, wood that has never had light on its floor, a slope that
 * moves when you walk on it. None of it is an enemy. All of it is terrain, and
 * terrain is beaten by having enough hands.
 *
 * This module is DATA and ARITHMETIC only, on exactly gen.ts's terms: no DOM,
 * no `Date.now`, no `Math.random`, everything through `mulberry32`. The art is
 * in art.ts, the ground bake is in scene.ts, and neither of them is allowed to
 * decide anything here.
 *
 * It is also, deliberately, not wired into `generateMap` or `buildTimeline`. A
 * seed-only world is the archive and the archive does not change; the frontier
 * is a fact about a PLAY session, and it is handed to the renderer by the one
 * caller that knows a player is present.
 */

import type { DayInfo, DayType } from './daytype.ts';
import type { GenesisMap, Rect } from './types';
import { mulberry32 } from './types';

/* ------------------------------ the taxonomy ----------------------------- */

export type ObstacleKind = 'gorge' | 'bog' | 'deepwood' | 'scree';

export const OBSTACLE_KINDS: ObstacleKind[] = ['gorge', 'bog', 'deepwood', 'scree'];

/**
 * How far a crossing has got.
 *
 *   0 untouched  the land as the surveyor found it
 *   1 worked     a crew is on it: half a span, half a causeway, half a ride
 *   2 crossed    it is a road now, and the frontier has moved
 */
export type ObstacleState = 0 | 1 | 2;

/**
 * What a crossing costs and what it costs you if it goes wrong.
 *
 * `heads` is the population threshold — the operator's "enough bots" — and it
 * is the only number here the player can do anything about. `hours` is the
 * work at exactly that many heads; fewer heads than `heads` and the crossing
 * is not attempted at all, which is the whole of the gate.
 */
export interface Crossing {
  /** Plain-language name for the works themselves. */
  works: string;
  /** Crew-heads that must be standing at the head of the road. */
  heads: number;
  /** Crew-hours at exactly `heads`. A day is 24 world hours. */
  hours: number;
  /** What must already exist before the works can start, or null. */
  needs: string | null;
  /** The terrain it sits in — biome, in gen.ts's own vocabulary. */
  terrain: string;
  /** What goes wrong. */
  hazard: string;
  /** What is lost when it does. */
  loses: string;
  /** Chance the works go wrong at all, on an ordinary day. */
  risk: number;
  /** Heads lost when they do. */
  toll: [min: number, max: number];
}

export const CROSSING: Record<ObstacleKind, Crossing> = {
  gorge: {
    works: 'a trestle bridge — two bents, a stringer, a deck',
    heads: 12,
    hours: 9,
    needs: 'a timber yard within a day of the head',
    terrain: 'moor and bare rock; the gorge cuts across the grain of it',
    hazard: 'a bent goes over while it is being stood up, or the wind takes the stringer off the pins',
    loses: 'the men on the bent, and every hour of work below the deck line',
    risk: 0.14,
    toll: [1, 2],
  },
  bog: {
    works: 'a causeway — brushwood faggots, hurdles, gravel over',
    heads: 16,
    hours: 14,
    needs: 'nothing but hands and a wood to cut faggots out of',
    terrain: 'wetland: sedge, peat and standing black water',
    hazard: 'the head of the causeway sinks faster than it is laid, and rain undoes a day in an hour',
    loses: 'the day’s laid length, a barrow, and whoever was on the head of it',
    risk: 0.1,
    toll: [1, 3],
  },
  deepwood: {
    works: 'a ride — a felled lane one cart wide, stumps grubbed out',
    heads: 20,
    hours: 18,
    needs: 'a felling crew: no ride is cut by fewer than twenty axes',
    terrain: 'forest, old growth — trunks the pool oaks would fit inside',
    hazard: 'a crown comes down the wrong way over a crew that cannot see the sky to know',
    loses: 'the crew under it, and the axes',
    risk: 0.12,
    toll: [1, 2],
  },
  scree: {
    works: 'a bench — a cut ledge across the slope, metalled',
    heads: 14,
    hours: 11,
    needs: 'a quarry town: the bench has to be metalled off dressed stone or it walks downhill',
    terrain: 'moor under an outcrop; loose rock all the way to the foot',
    hazard: 'the slope above the cut lets go once the cut has taken its toe away',
    loses: 'the cut, the barrows in it, and the crew working the toe',
    risk: 0.09,
    toll: [1, 2],
  },
};

/* --------------------------- weather as the dial -------------------------- */

/**
 * The day type is the risk multiplier, and it is the only multiplier there is.
 *
 * A storm on a bog is the whole point of the table: the rain is not scenery,
 * it is three times the chance of losing the day's causeway and whoever was
 * standing on the head of it. Anything absent is 1 — an ordinary Tuesday does
 * not make the gorge deeper.
 *
 * APPEND-ONLY, on daytype.ts's terms: a row added here can only ever change a
 * day that used to multiply by one.
 */
export const WEATHER_RISK: Partial<Record<DayType, Partial<Record<ObstacleKind, number>>>> = {
  storm: { bog: 3.0, gorge: 2.4, deepwood: 1.8, scree: 1.5 },
  flood: { bog: 2.6, gorge: 1.7, scree: 1.2 },
  mist: { gorge: 2.0, scree: 1.6, deepwood: 1.3, bog: 1.2 },
  drought: { bog: 0.5, scree: 1.3, deepwood: 1.2 },
  eclipse: { gorge: 1.4, scree: 1.3 },
};

/** Day types whose phenomenon has a window; the rest are all day. */
const WINDOWED: Partial<Record<DayType, true>> = {
  storm: true,
  mist: true,
  eclipse: true,
  aurora: true,
  stars: true,
};

/**
 * Chance the works go wrong, for this obstacle on this day at this hour.
 *
 * Pure, and pure of the renderer: the caller decides what to do with it. The
 * hour matters because a storm is an afternoon, not a day — walk a crew onto
 * the bog at eight in the morning and the rain is somebody else's problem.
 */
export function crossingRisk(kind: ObstacleKind, day: DayInfo, t: number): number {
  const base = CROSSING[kind].risk;
  const row = WEATHER_RISK[day.type];
  if (!row) return base;
  const m = row[kind];
  if (m === undefined) return base;
  if (WINDOWED[day.type] && (t < day.from || t > day.to)) return base;
  return base * m;
}

/** Heads lost when it does go wrong, seeded so a replay loses the same men. */
export function crossingToll(kind: ObstacleKind, seed: number): number {
  const [lo, hi] = CROSSING[kind].toll;
  return lo + Math.floor(mulberry32((seed ^ 0x10ffa11) >>> 0)() * (hi - lo + 1));
}

/* ------------------------------- the ledger ------------------------------- */

/**
 * The ledger voice, matched to timeline.ts's pools: short, dry, past tense,
 * the work first and the feeling never stated. A frontier line is allowed to
 * be a shade grimmer than a founding line because the frontier is where the
 * valley stops being free.
 */
export const CROSS_LOG: Record<ObstacleKind, string[]> = {
  gorge: [
    'The trestle takes its first cart at four. Nobody watches it go over except everybody.',
    'Two bents, a stringer, a deck. The gorge is a crossing now, and the far side is only ground.',
    '{n} of them span the gorge in a day and a half. It had been there rather longer.',
    'The deck meets in the middle and is four inches out. They leave it four inches out.',
  ],
  bog: [
    'Faggots down, hurdles over, gravel on top. The causeway holds a laden cart, which is all anybody asked of it.',
    'The bog gets its road. Eight hundred barrowloads, and none of them showing.',
    '{n} of them walk the causeway end to end without sinking, which is the only test there is.',
    'They stop cutting brushwood at dusk because there is no more bog to put it in.',
  ],
  deepwood: [
    'The ride is cut. Forty trees down for a lane one cart wide, and light on that floor for the first time in a century.',
    'The big wood opens. It takes {n} axes and the better part of two days.',
    'Stumps grubbed out, ride metalled, and the wood is a place you go through instead of round.',
    'The last crown comes over and the crew can see the far side. Nobody had, until then.',
  ],
  scree: [
    'The bench is cut across the scree and metalled off the quarry. The slope has stopped being an argument.',
    'Dressed stone at the toe, gravel on the bench, and {n} of them stand on it to be sure.',
    'The cut holds. Everything above it is still loose and everybody knows it.',
    'They walk a cart across the scree without losing it. That is the whole of the news.',
  ],
};

export const COST_LOG: Record<ObstacleKind, string[]> = {
  gorge: [
    'A bent goes over into the gorge with {n} on it. The rope comes back up empty.',
    'The wind takes the stringer off the pins and {n} of the crew with it. Work stops. Nobody says the word bridge again before morning.',
    'They lose {n} at the gorge and half a day’s timber after them. The ledger records the timber.',
  ],
  bog: [
    'The rain comes and the causeway goes under. What they laid this morning is somewhere below what they are standing in.',
    'A barrow, an ox and {n} of the crew go off the head of the causeway into the peat. The barrow is recovered.',
    'The bog takes {n} and the day’s laid length. It is the same bog tomorrow and they know it.',
  ],
  deepwood: [
    'A crown comes down the wrong way. {n} of the felling crew are under it before the shout is finished.',
    'They lose {n} in the deep wood and cannot say which tree did it, because they all look the same from underneath.',
    'The ride stops eighty yards short. {n} did not come out of the wood and the rest will not go back in today.',
  ],
  scree: [
    'The slope lets go above the cut. The barrow is found; the {n} pushing it are not.',
    'The scree runs, takes the bench with it, and {n} of the crew at the toe. They start the cut again on Monday.',
    'Loose rock the length of the cut, and {n} under it. Nobody was doing anything wrong.',
  ],
};

/** Pick a line the way timeline.ts picks one: a seeded index into a pool. */
export function obstacleLine(
  pool: Record<ObstacleKind, string[]>,
  kind: ObstacleKind,
  seed: number,
  n: number
): string {
  const p = pool[kind];
  return p[Math.floor(mulberry32((seed ^ 0x1ed6e12) >>> 0)() * p.length) % p.length].replace(
    /\{n\}/g,
    String(n)
  );
}

/* ------------------------------- the ground ------------------------------- */

/**
 * One obstacle, stated in screen-aligned u/v — the space gen.ts plans in and
 * the space the renderer's ground bake is trivially axis-aligned in, because
 * `isoX` is `u * 16` and `isoY` is `v * 8` exactly.
 *
 * `hu` is half its width ACROSS the frontier (what a crossing has to get over)
 * and `hv` is half its length ALONG it (how far a crew would have to walk to
 * go round, which for all four is "further than it is worth").
 */
export interface ObstacleSpec {
  id: string;
  kind: ObstacleKind;
  u: number;
  v: number;
  hu: number;
  hv: number;
  seed: number;
  state: ObstacleState;
}

/** A frontier: a strip along one edge of the map, and what is standing in it. */
export interface FrontierSpec {
  edge: 'east';
  /** Centre-line of the strip, in u. */
  u: number;
  /** The strip itself, for anything that wants to tint the ground behind it. */
  band: Rect;
  obstacles: ObstacleSpec[];
}

/** Tile-space anchor of a u/v point. gx = (v + u)/2, gy = (v - u)/2. */
export const uvTile = (u: number, v: number): [number, number] => [(v + u) / 2, (v - u) / 2];

/* ------------------------- what stands on an obstacle --------------------- */

/** How far across an obstacle a half-finished crossing has got. */
export const WORKED_FRAC = 0.56;

/** The u the head of the works has reached, in the obstacle's own space. */
export function worksHead(ob: ObstacleSpec, reach: number): number {
  return ob.u - ob.hu - 0.9 + (ob.hu * 2 + 1.8) * reach;
}

/**
 * Is (u, v) inside the corridor a crossing has already opened?
 *
 * Wide on purpose. A giant's crown is forty pixels across and reaches ten
 * v-units up the screen, so a corridor only as wide as the ride itself is a
 * corridor the trees in FRONT of it paint straight back over — which is what
 * the third render did to the felling crew.
 */
export function inCorridor(ob: ObstacleSpec, u: number, v: number): boolean {
  if (!ob.state) return false;
  const reach = ob.state === 2 ? 1 : WORKED_FRAC;
  return Math.abs(v - ob.v) < 2.6 && u < worksHead(ob, reach);
}

/** One thing standing on an obstacle: which factory, and where. */
export interface Furniture {
  /** Which art factory draws it. */
  art: 'giant' | 'fell' | 'trestle' | 'faggots' | 'block' | 'spoil' | 'stake';
  /** Cache key, unique within the obstacle. */
  key: string;
  seed: number;
  /** Trestle only: 1 half spanned, 2 decked. */
  stage: 1 | 2;
  /** Trestle only: the width of the hole it is over, in world pixels. */
  span: number;
  u: number;
  v: number;
}

/**
 * Everything standing on one obstacle, as a pure list.
 *
 * Geometry only — no canvases, no caching, no DOM — so the renderer and the
 * catalog page can lay out exactly the same frontier without either of them
 * keeping a second copy of where a faggot stack goes. Which is the same reason
 * `bakeLake` was lifted out of the ground bake.
 */
export function frontierFurniture(ob: ObstacleSpec): Furniture[] {
  const out: Furniture[] = [];
  const rng = mulberry32((ob.seed ^ 0x9704) >>> 0);
  const put = (
    art: Furniture['art'],
    key: string,
    seed: number,
    u: number,
    v: number,
    stage: 1 | 2 = 1,
    span = 0
  ) => out.push({ art, key, seed, stage, span, u, v });
  const stake = () => put('stake', `stake`, ob.seed, ob.u - ob.hu - 1.6, ob.v);

  if (ob.kind === 'gorge') {
    if (ob.state > 0) {
      const stage = ob.state === 2 ? 2 : 1;
      put('trestle', `trestle-${stage}`, ob.seed, ob.u, ob.v, stage, ob.hu * 2 * 16 + 16);
    } else stake();
    return out;
  }

  if (ob.kind === 'deepwood') {
    // A stand of giants on a jittered lattice, minus whatever the ride has
    // already taken out. Twelve canvases share thirty trunks.
    for (let i = 0; i < 30; i++) {
      const u = ob.u + (rng() - 0.5) * ob.hu * 1.75;
      const v = ob.v + (rng() - 0.5) * ob.hv * 1.8;
      if (inCorridor(ob, u, v)) continue;
      put('giant', `giant-${i % 12}`, ob.seed + (i % 12) * 977, u, v);
    }
    if (ob.state > 0) {
      const head = worksHead(ob, ob.state === 2 ? 0.95 : WORKED_FRAC);
      put('fell', 'fell', ob.seed, head - 1.2, ob.v + 1.7);
      put('fell', 'fell2', ob.seed + 31, head - 3.4, ob.v - 1.9);
    } else stake();
    return out;
  }

  if (ob.kind === 'scree') {
    for (let i = 0; i < 9; i++) {
      const t = rng();
      const u = ob.u + (rng() - 0.5) * ob.hu * (0.4 + 1.5 * t);
      const v = ob.v - ob.hv + t * ob.hv * 2;
      if (inCorridor(ob, u, v)) continue;
      put('block', `block-${i}`, ob.seed + i * 613, u, v);
    }
    if (ob.state > 0) {
      put('spoil', 'spoil', ob.seed, worksHead(ob, ob.state === 2 ? 0.9 : WORKED_FRAC), ob.v + 1.5);
    } else stake();
    return out;
  }

  // Bog: faggots stacked on the valley side, and the barrow at the head.
  for (let i = 0; i < 3; i++) {
    put('faggots', `faggot-${i}`, ob.seed + i * 401, ob.u - ob.hu - 1.2 - i * 0.5, ob.v - 2.4 + i * 2.1);
  }
  if (ob.state > 0) {
    put('spoil', 'spoil', ob.seed, worksHead(ob, ob.state === 2 ? 0.92 : WORKED_FRAC), ob.v + 1.6);
  } else stake();
  return out;
}

/**
 * Where the crew stands on a crossing that is being worked, and how many.
 *
 * A STUB, and the entry says so: a real frontier crew comes out of a town's
 * population, walks a task list and can be lost. These are fixed stations
 * round the head of the works, four heads to a crew of sixteen, and their only
 * animation is the `work` pose off the ambient clock.
 */
export function crewStations(ob: ObstacleSpec): [u: number, v: number, i: number][] {
  if (ob.state !== 1) return [];
  const head = worksHead(ob, WORKED_FRAC);
  const n = Math.min(6, Math.max(3, Math.round(CROSSING[ob.kind].heads / 4)));
  const out: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const row = i % 2 ? 1 : -1;
    out.push([head - 0.35 * i, ob.v + row * (0.8 + 0.35 * Math.floor(i / 2)), i]);
  }
  return out;
}

/** The seven colours a crew's coats come out of. */
export const CREW_COLORS = ['#ef7f93', '#63c9a8', '#f0c75e', '#6cc4d9', '#9b8fe8', '#e98fc3'];

/**
 * Today's frontier: a strip down the eastern edge of the map, with the four
 * obstacles spaced along it.
 *
 * This is a STUB and says so. Rings — lazily generated (seed, ring, chunk)
 * chunks out past the valley — are another slice; until they exist the
 * frontier is one hard-coded band at the far edge of the bounds we already
 * have, which is enough to see the terrain, the states and the crews at the
 * valley's own scale. What is real here is the taxonomy, the art and the
 * crossing arithmetic. What is stubbed is WHERE.
 *
 * `mode` is the URL's `?frontier=`:
 *   1  the states mixed, which is what a session in progress looks like
 *   2  every obstacle untouched — the surveyor's first walk
 *   3  every obstacle crossed — what the player is buying
 */
export function frontierFor(map: GenesisMap, mode: 1 | 2 | 3 = 1): FrontierSpec {
  const B = map.bounds;
  const rng = mulberry32((map.seed ^ 0xf0071e2) >>> 0);
  // Set well inside the fit rect's eastern edge. It wants to be AT the edge —
  // that is what a frontier is — but the camera clamps to `content`, so an
  // obstacle out on the bounds is one the fitted overview cuts in half. Twelve
  // u-units in is the furthest out the whole strip is still framed. When the
  // rings land and the camera can follow the player past the fit rect, this
  // goes back to the edge and this comment goes away.
  const u = map.content.u1 - 12;
  const v0 = B.v0 + 8;
  const v1 = B.v1 - 8;
  /** Four equal berths down the strip, one obstacle to a berth. */
  const berth = (v1 - v0) / 4;
  // Mixed is the interesting state: one crossed, one being worked with a crew
  // on it, one being worked without, one untouched and waiting on its quarry.
  const MIXED: ObstacleState[] = [2, 1, 1, 0];
  const hz = hazards(map);
  const obstacles: ObstacleSpec[] = OBSTACLE_KINDS.map((kind, i) => {
    const size = SIZE[kind];
    const at = place(hz, size, u + (rng() - 0.5) * 1.2, v0 + berth * (i + 0.5), berth);
    return {
      id: `fr-${kind}`,
      kind,
      u: at.u,
      v: at.v,
      hu: size[0],
      hv: size[1],
      seed: (map.seed ^ (0x51de + i * 7919)) >>> 0,
      state: mode === 2 ? 0 : mode === 3 ? 2 : MIXED[i],
    };
  });
  return {
    edge: 'east',
    u,
    band: { u0: u - 7, v0, u1: u + 7, v1 },
    obstacles,
  };
}

/** Half-width across the frontier and half-length along it, by kind. */
const SIZE: Record<ObstacleKind, [hu: number, hv: number]> = {
  // Long and narrow, because a gorge as wide as it is long is a pond.
  gorge: [1.4, 10.5],
  bog: [4.6, 6.4],
  deepwood: [5.0, 7.0],
  scree: [4.2, 5.8],
};

/**
 * Somewhere an obstacle may not go.
 *
 * The frontier is dropped onto a valley that was generated without knowing it
 * was coming, so it lands on whatever is already there — and the first render
 * put a watchtower in the bottom of the gorge and a scree slope in a lake.
 * Towns, lakes, the river and the old stonework are therefore hazards, and the
 * placement below walks away from them.
 *
 * This is the stub's seam showing. Rings generate their own ground and will
 * need none of it.
 */
interface Hazard {
  u: number;
  v: number;
  r: number;
}

function hazards(map: GenesisMap): Hazard[] {
  const out: Hazard[] = [];
  for (const s of map.sites) out.push({ u: s.gx - s.gy, v: s.gx + s.gy, r: s.radius + 3 });
  for (const lk of map.lakes ?? []) out.push({ u: lk.gx - lk.gy, v: lk.gx + lk.gy, r: 5 });
  for (const [gx, gy] of map.river) out.push({ u: gx - gy, v: gx + gy, r: 3 });
  for (const r of map.ruins ?? []) out.push({ u: r.gx - r.gy, v: r.gx + r.gy, r: 4 });
  for (const st of map.stones ?? []) out.push({ u: st.gx - st.gy, v: st.gx + st.gy, r: 4 });
  return out;
}

/**
 * How clear (u, v) is: the worst normalised distance to any hazard, where 1
 * means the hazard is exactly on the footprint's edge and more is better.
 */
function clearance(hz: Hazard[], size: [number, number], u: number, v: number): number {
  let worst = Infinity;
  for (const h of hz) {
    const du = (h.u - u) / (size[0] + h.r);
    const dv = (h.v - v) / (size[1] + h.r);
    const d = Math.hypot(du, dv);
    if (d < worst) worst = d;
  }
  return worst;
}

/**
 * The clearest spot near (u, v), over a fixed deterministic grid.
 *
 * Both offsets are penalised, lightly, so an obstacle that has no reason to
 * move does not: the strip stays a strip, and only the ones that would have
 * landed on something walk out of the way.
 */
function place(
  hz: Hazard[],
  size: [number, number],
  u: number,
  v: number,
  berth: number
): { u: number; v: number } {
  let best = { u, v };
  let score = -Infinity;
  // Tight. A berth is nineteen units and an obstacle is seventeen of them, so
  // anything more than about a fifth of a berth of vertical give and the bog
  // and the deep wood end up sharing ground — which is exactly what the second
  // render did. There is room to move ACROSS the frontier; there is none along
  // it, and the search is told so.
  const dv = berth * 0.16;
  for (const ou of [0, -2, 2, -4, 4, -6]) {
    for (const ov of [0, -dv * 0.5, dv * 0.5, -dv, dv]) {
      const s = clearance(hz, size, u + ou, v + ov) - Math.abs(ou) * 0.012 - Math.abs(ov) * 0.004;
      if (s > score) {
        score = s;
        best = { u: u + ou, v: v + ov };
      }
    }
  }
  return best;
}

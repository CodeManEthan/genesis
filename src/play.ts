/**
 * Genesis — the player.
 *
 * The founder is a person standing in the valley rather than a camera looking
 * at it. This module is the whole of what that costs the engine: where the
 * avatar is, what ground it may stand on, and what the ledger would say about
 * the ground it is standing on.
 *
 * HARD RULES, the same ones gen.ts and timeline.ts keep: no DOM, no
 * `Date.now()`, no `Math.random()`. Nothing here is ever consulted by a
 * seed-only world — `TheGenesis` only builds an avatar when the play route
 * asks for one — so a homepage frame is byte-identical with this file present
 * or absent.
 *
 * DETERMINISM. Movement runs on a FIXED tick, never on the frame's `dt`. Given
 * the same held-key state per tick from the same start, the avatar lands on the
 * same tile to the last bit, on a 144Hz laptop and on a throttled headless
 * Chrome alike. That is the property a future input log needs: the log records
 * key state against a tick number, and replaying it reproduces the walk. The
 * log itself is NOT built here — this module has no memory beyond the current
 * state, and the island holds that.
 */

import {
  TW,
  isoX,
  isoY,
  type BuildingSpec,
  type GenesisMap,
  type PlayerInput,
  type SiteSpec,
  type StoneSpec,
  type TreeKind,
  type TreeSpec,
  type Vec2,
  type WorldSnapshot,
} from './types.ts';

/* -------------------------------- constants ------------------------------ */

/** Simulation ticks a second. The renderer's frame rate is nobody's business. */
export const TICK_HZ = 60;
/** Seconds a tick. Movement is only ever integrated by this. */
export const TICK_DT = 1 / TICK_HZ;

/**
 * Tiles a second on open ground. `scene.ts` walks its villagers at WALK_SPEED
 * = 1.05, and the founder is one of them, not a vehicle — the whole point of
 * the avatar reading as a person of the valley is that it moves like one.
 */
export const AVATAR_SPEED = 1.05;
/** On a built road. A made-up surface is the reason to build one. */
export const AVATAR_ROAD_SPEED = 1.85;

/** Never integrate more than this many ticks in one frame: a backgrounded tab
 * comes back with a second of arrears, and the valley should not lurch. */
export const MAX_CATCHUP = 5;

/* --------------------------------- geometry ------------------------------ */

type Pt = readonly [number, number];

function segDist(px: number, py: number, a: Pt, b: Pt): number {
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const len2 = vx * vx + vy * vy || 1;
  let t = ((px - a[0]) * vx + (py - a[1]) * vy) / len2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const dx = px - (a[0] + vx * t);
  const dy = py - (a[1] + vy * t);
  return Math.hypot(dx, dy);
}

/** Distance from a point to a polyline, tile space. */
function polyDist(px: number, py: number, pts: Vec2[]): number {
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const d = segDist(px, py, pts[i], pts[i + 1]);
    if (d < best) best = d;
  }
  return best;
}

/** Even-odd point-in-polygon, tile space. A lake outline is closed. */
function inPoly(px: number, py: number, pts: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi || 1e-9) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Cumulative arclength down a road, memoised per map.
 *
 * The snapshot stores a road as a *fraction* of its length that has been made,
 * so "am I on made road?" needs the fraction of the nearest point, not just
 * its distance. A WeakMap keyed on the map keeps that off the hot path without
 * outliving the valley it describes.
 */
const roadArc = new WeakMap<GenesisMap, Map<string, number[]>>();

function arcOf(map: GenesisMap, id: string, pts: Vec2[]): number[] {
  let per = roadArc.get(map);
  if (!per) {
    per = new Map();
    roadArc.set(map, per);
  }
  let cum = per.get(id);
  if (!cum) {
    cum = [0];
    for (let i = 0; i + 1 < pts.length; i++) {
      cum.push(cum[i] + Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]));
    }
    per.set(id, cum);
  }
  return cum;
}

/**
 * Which way a crossing lies, memoised per map: the river's tangent at the
 * nearest segment and the normal across it, exactly as `drawBridge` and
 * `drawFord` orient the deck they draw. The deck is the strip that runs along
 * the normal for the span and along the tangent for its depth, and it is the
 * same strip here so the founder walks on the planks that are painted and
 * not on a circle of water around them.
 */
interface Axis {
  nx: number;
  ny: number;
  tx: number;
  ty: number;
}
const crossAxis = new WeakMap<GenesisMap, Map<string, Axis>>();

function axisOf(map: GenesisMap, id: string, gx: number, gy: number): Axis {
  let per = crossAxis.get(map);
  if (!per) {
    per = new Map();
    crossAxis.set(map, per);
  }
  let ax = per.get(id);
  if (!ax) {
    const river = map.river;
    let bi = 0;
    let bd = Infinity;
    for (let i = 0; i + 1 < river.length; i++) {
      const d = segDist(gx, gy, river[i], river[i + 1]);
      if (d < bd) {
        bd = d;
        bi = i;
      }
    }
    const tx = river[bi + 1][0] - river[bi][0];
    const ty = river[bi + 1][1] - river[bi][1];
    const tl = Math.hypot(tx, ty) || 1;
    ax = { nx: -ty / tl, ny: tx / tl, tx: tx / tl, ty: ty / tl };
    per.set(id, ax);
  }
  return ax;
}

/** Half-depth of a bridge deck along the current, tiles: `drawBridge`'s. */
const BRIDGE_DEPTH = 1.15;
/** Half-width of a ford's trodden shallows along the current: `drawFord`'s. */
const FORD_DEPTH = 1.5;
/** How far past either end of the span the deck still counts, so the step
 * off the bank onto the planks is never a step into the water. */
const DECK_OVERRUN = 0.6;

/** Is the tile on this crossing's deck strip? */
function onDeck(
  map: GenesisMap,
  id: string,
  cx: number,
  cy: number,
  span: number,
  depth: number,
  gx: number,
  gy: number
): boolean {
  const ax = axisOf(map, id, cx, cy);
  const dx = gx - cx;
  const dy = gy - cy;
  const along = dx * ax.nx + dy * ax.ny;
  const across = dx * ax.tx + dy * ax.ty;
  return Math.abs(along) < span * 0.5 + DECK_OVERRUN && Math.abs(across) < depth;
}

/* --------------------------------- terrain ------------------------------- */

/** What the ground under a tile is, as far as a walker cares. */
export interface Footing {
  /** May the founder stand here at all? */
  walkable: boolean;
  /** Tiles a second here. */
  speed: number;
  /** The road being walked, if any. */
  roadId?: string;
  roadKind?: 'highway' | 'lane' | 'track';
  /** The crossing being stood on, if any. */
  bridgeId?: string;
  fordId?: string;
}

/**
 * Half-extent, in SCREEN-ALIGNED u/v, of the block a building of art width `w`
 * puts down, plus a little for the eaves.
 *
 * A building's base is a diamond in tile space and a square in u/v — screen x
 * is u·TW/2, so a sprite `w` art pixels wide reaches w/TW either side of its
 * anchor in u, and the same again in v because the footprint is square. Test
 * that box in TILE space instead and you get the same square rotated 45°,
 * which is how the founder came to be wedged in a town square with three of
 * the four ways out closed by houses that were nowhere near them.
 */
const buildingHalf = (w: number) => w / TW + 0.25;

/** A building is only in the way once somebody has raised a wall on it. */
function blocking(map: GenesisMap, snap: WorldSnapshot): BuildingSpec[] {
  const out: BuildingSpec[] = [];
  for (const site of map.sites) {
    for (const b of site.buildings) {
      const st = snap.buildings.get(b.id);
      if (!st) continue;
      if (st.status === 'building' || st.status === 'done') out.push(b);
    }
  }
  return out;
}

/**
 * The founder's footing at a tile.
 *
 * Water stops you — the river at its own half-width, and any lake inside its
 * outline. A decked bridge and a ford do not: they are exactly the places the
 * valley built so the water would stop mattering, and one of them is the only
 * way to the far bank on foot. A bridge still being piled (stage 1) is a row
 * of posts standing in the current and holds nobody up.
 */
export function footingAt(map: GenesisMap, snap: WorldSnapshot, gx: number, gy: number): Footing {
  /* ---- a crossing beats everything, including the water under it ------- */
  for (const br of map.bridges) {
    if ((snap.bridges.get(br.id) ?? 0) < 2) continue;
    if (onDeck(map, br.id, br.gx, br.gy, br.span, BRIDGE_DEPTH, gx, gy)) {
      return { walkable: true, speed: AVATAR_ROAD_SPEED, bridgeId: br.id, roadId: br.roadId };
    }
  }
  for (const fd of map.fords ?? []) {
    if (onDeck(map, fd.id, fd.gx, fd.gy, fd.span, FORD_DEPTH, gx, gy)) {
      // Knee-deep and stony: passable, and not quick.
      return { walkable: true, speed: AVATAR_SPEED * 0.7, fordId: fd.id, roadId: fd.roadId };
    }
  }

  /* ---- water ----------------------------------------------------------- */
  if (polyDist(gx, gy, map.river) < map.riverWidth + 0.15) return { walkable: false, speed: 0 };
  for (const lk of map.lakes) {
    if (inPoly(gx, gy, lk.pts)) return { walkable: false, speed: 0 };
  }

  /* ---- walls ----------------------------------------------------------- */
  const u = gx - gy;
  const v = gx + gy;
  for (const b of blocking(map, snap)) {
    const r = buildingHalf(b.w);
    if (Math.abs(u - (b.gx - b.gy)) < r && Math.abs(v - (b.gx + b.gy)) < r) {
      return { walkable: false, speed: 0 };
    }
  }

  /* ---- made road ------------------------------------------------------- */
  for (const road of map.roads) {
    const built = snap.roads.get(road.id) ?? 0;
    if (built <= 0) continue;
    const cum = arcOf(map, road.id, road.pts);
    const total = cum[cum.length - 1] || 1;
    let best = Infinity;
    let bestArc = 0;
    for (let i = 0; i + 1 < road.pts.length; i++) {
      const d = segDist(gx, gy, road.pts[i], road.pts[i + 1]);
      if (d < best) {
        best = d;
        bestArc = cum[i];
      }
    }
    if (best < road.width + 0.35 && bestArc / total <= built) {
      return { walkable: true, speed: AVATAR_ROAD_SPEED, roadId: road.id, roadKind: road.kind };
    }
  }

  return { walkable: true, speed: AVATAR_SPEED };
}

/* --------------------------------- the walk ------------------------------ */

/** Which of the eight ways is being held, this tick. */
export interface AvatarInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

export const NO_INPUT: AvatarInput = { up: false, down: false, left: false, right: false };

export interface AvatarState {
  /** Tile space, the same coordinates every villager stands in. */
  gx: number;
  gy: number;
  /** Which way the sprite is turned. Kept through a stop, like a person. */
  faceRight: boolean;
  /** Walk-cycle phase in seconds. Advanced only while actually moving, so a
   * standing founder stands still rather than marching on the spot. */
  phase: number;
  moving: boolean;
  /** Seconds stood still, for the idle: breath, and a shift of the weight
   * after a while. Zero the moment a step is taken. Tick-derived, so a replay
   * stands exactly as long as the walk did. */
  still: number;
  /** Ticks left of the axe swing, 0 when not swinging. While it runs the keys
   * are ignored, and the island records that as no keys held, so the walk log
   * stays the truth about where the boots went. */
  act: number;
  /** Tiles a second, in tile space, under walking rules 2. Absent is at rest. */
  vx?: number;
  vy?: number;
  /** Ticks since the avatar was made — the index a future input log keys on. */
  tick: number;
  /** Last heading in screen-aligned u/v, for the camera's lead. */
  lu: number;
  lv: number;
  /** Whatever footing the last tick found, for the presence line and the HUD. */
  footing: Footing;
}

/**
 * Where a founder starts: on the doorstep of the first house, a tile and a half
 * down-valley of it so the avatar is not standing inside the wall it came out
 * of. If the doorstep turns out to be under something, walk out until it isn't.
 */
export function createAvatar(map: GenesisMap, snap: WorldSnapshot): AvatarState {
  const s0 = map.sites[0];
  let gx = s0.gx + 2.2;
  let gy = s0.gy + 2.2;
  for (let k = 0; k < 12 && !footingAt(map, snap, gx, gy).walkable; k++) {
    gx += 0.8;
    gy += 0.8;
  }
  return {
    gx,
    gy,
    faceRight: true,
    phase: 0,
    moving: false,
    still: 0,
    act: 0,
    tick: 0,
    lu: 0,
    lv: 1,
    footing: footingAt(map, snap, gx, gy),
  };
}

/**
 * One fixed simulation tick.
 *
 * Movement is authored in SCREEN-ALIGNED u/v — "up" is up the screen, which is
 * what a hand on WASD means — and converted to tiles, because tiles are the
 * space speed is quoted in. A unit step in u/v is 1/√2 of a tile, so the
 * conversion is the one √2 below and nothing else.
 *
 * Collision is resolved per axis: a founder walking into the corner of a
 * smithy slides along its wall instead of sticking to it, which is the whole
 * difference between a world you can move in and one that argues with you.
 */
export function stepAvatar(
  map: GenesisMap,
  snap: WorldSnapshot,
  av: AvatarState,
  input: AvatarInput
): void {
  av.tick++;
  if (av.act > 0) {
    // Mid-swing: the founder is busy, and the keys can wait.
    av.act--;
    av.moving = false;
    av.footing = footingAt(map, snap, av.gx, av.gy);
    return;
  }
  let u = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let v = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (u === 0 && v === 0) {
    av.moving = false;
    av.still += TICK_DT;
    av.footing = footingAt(map, snap, av.gx, av.gy);
    return;
  }
  av.still = 0;
  const len = Math.hypot(u, v);
  u /= len;
  v /= len;
  av.lu = u;
  av.lv = v;
  if (u > 0.2) av.faceRight = true;
  else if (u < -0.2) av.faceRight = false;

  const foot = footingAt(map, snap, av.gx, av.gy);
  // A unit of u/v is 1/√2 tiles, so a speed quoted in tiles buys √2 of it.
  const step = foot.speed * TICK_DT * Math.SQRT2;
  // u/v -> tiles: gx = (v + u) / 2, gy = (v - u) / 2.
  const dxU = (u * step) / 2;
  const dyU = (-u * step) / 2;
  const dxV = (v * step) / 2;
  const dyV = (v * step) / 2;

  if (u !== 0 && footingAt(map, snap, av.gx + dxU, av.gy + dyU).walkable) {
    av.gx += dxU;
    av.gy += dyU;
  }
  if (v !== 0 && footingAt(map, snap, av.gx + dxV, av.gy + dyV).walkable) {
    av.gx += dxV;
    av.gy += dyV;
  }

  av.moving = true;
  av.phase += TICK_DT;
  av.footing = footingAt(map, snap, av.gx, av.gy);
}

/** Where the founder is on screen, in world pixels. */
export const avatarX = (av: AvatarState) => isoX(av.gx, av.gy);
export const avatarY = (av: AvatarState) => isoY(av.gx, av.gy);

/* -------------------------------- presence ------------------------------- */

/**
 * The ledger noticing you.
 *
 * Every clause below is read off the map and the snapshot — a town's name, the
 * label of the plot the crew is actually on and how much of it is standing,
 * the settlers counted at that town, the state of a chest, the material of a
 * bridge. Nothing is invented, because a line the world cannot back up is
 * worse than no line: the whole voice of the ledger rests on it only ever
 * reporting.
 *
 * `key` is stable while the same fact holds, so the island can fade a line in
 * once rather than on every frame.
 */
export interface Presence {
  key: string;
  text: string;
}

const pct = (p: number) => `${Math.round(p * 100)}%`;

function stonesLine(st: StoneSpec): string {
  const named = st.townName ? ` ${st.townName} is named for them, whatever anybody there says.` : '';
  if (st.kind === 'dolmen') {
    return `Two uprights and a capstone on ${st.where}: a door with nothing behind it.${named}`;
  }
  if (st.kind === 'row') {
    return `${st.count} stones in a row on ${st.where}, evenly spaced, all marching one way.${named}`;
  }
  const down = st.fallen >= 0 ? `, one of them down in the heather` : '';
  return `A ring of ${st.count} stones on ${st.where}${down}.${named}`;
}

export function presenceAt(
  map: GenesisMap,
  snap: WorldSnapshot,
  av: AvatarState
): Presence | null {
  const { gx, gy } = av;

  /* ---- something coming out of the ground ------------------------------- */
  for (const chest of map.chests ?? []) {
    if (Math.hypot(gx - chest.gx, gy - chest.gy) > 3.2) continue;
    const st = snap.chests.get(chest.id);
    if (!st) continue;
    if (st === 'digging') {
      return {
        key: `chest-dig-${chest.id}`,
        text: 'Two of them are down on their knees here with a bar. Nobody is talking.',
      };
    }
    return {
      key: `chest-open-${chest.id}`,
      text: 'The chest is open at your feet, and a good deal lighter than it was this morning.',
    };
  }

  /* ---- a crossing ------------------------------------------------------- */
  if (av.footing.bridgeId) {
    const br = map.bridges.find((b) => b.id === av.footing.bridgeId);
    return {
      key: `bridge-${av.footing.bridgeId}`,
      text:
        br?.material === 'stone'
          ? 'You are on the arch. The river goes under it and has nothing to say about it.'
          : 'Planks under your boots, and a good drop to the water.',
    };
  }
  if (av.footing.fordId) {
    return {
      key: `ford-${av.footing.fordId}`,
      text: 'You are in the ford. Flat stones, knee-deep, and the track picks up on the far bank.',
    };
  }

  /* ---- terrain with a name ----------------------------------------------
   * A ferry, the stones, a ruin, the bare rock. All of it is on the map from
   * t=0 and none of it is built, so the only fact the snapshot adds is whether
   * the town that would run the ferry exists yet. These come before the town
   * because their reach is a few tiles and a town's is its whole radius: a
   * ruin in somebody's yard is the rarer fact, and a ferry stage is always in
   * the town that runs it. */
  const ferry = map.ferry;
  if (ferry) {
    const dA = Math.hypot(gx - ferry.ax, gy - ferry.ay);
    const dB = Math.hypot(gx - ferry.bx, gy - ferry.by);
    if (Math.min(dA, dB) < 2.4) {
      const site = map.sites.find((s) => s.id === ferry.siteId);
      const run = site && snap.founded.has(site.id);
      return {
        key: `ferry-${ferry.id}-${run ? 'run' : 'idle'}`,
        text: run
          ? `The ${site.name} ferry stage. The punt is out; you would wait, and so would everybody.`
          : 'A landing stage, a punt tied off, and nobody yet whose job it is to pole it.',
      };
    }
  }
  for (const st of map.stones ?? []) {
    if (Math.hypot(gx - st.gx, gy - st.gy) > 3.4) continue;
    return { key: `stones-${st.id}`, text: stonesLine(st) };
  }
  for (const ru of map.ruins ?? []) {
    if (Math.hypot(gx - ru.gx, gy - ru.gy) > 3) continue;
    const what =
      ru.kind === 'tower'
        ? 'the stump of a tower, taller once than anything for a day\'s walk'
        : ru.kind === 'corner'
          ? `a corner of something${ru.floors > 1 ? ` that had ${ru.floors} floors` : ''}, four courses of it, and moss on the rest`
          : 'a footing line under the moss and a spill of dressed stone somebody has been taking away for years';
    return { key: `ruin-${ru.id}`, text: `Out in ${ru.where}: ${what}. Nobody in the valley built it.` };
  }
  for (const oc of map.outcrops) {
    // The outcrop's radius is quoted in screen-aligned u/v, so measure in it.
    const du = gx - gy - (oc.gx - oc.gy);
    const dv = gx + gy - (oc.gx + oc.gy);
    if (Math.hypot(du, dv) > oc.radius + 1.2) continue;
    return {
      key: `outcrop-${oc.id}`,
      text: 'Bare rock underfoot, and a lot of it. This is where a stone town gets its stone.',
    };
  }

  /* ---- a town ----------------------------------------------------------- */
  let near: { site: SiteSpec; d: number } | null = null;
  for (const site of map.sites) {
    if (!snap.founded.has(site.id)) continue;
    const d = Math.hypot(gx - site.gx, gy - site.gy);
    if (d > site.radius + 2.5) continue;
    if (!near || d < near.d) near = { site, d };
  }
  if (near) {
    const site = near.site;
    const pop = snap.population.get(site.id) ?? 0;
    let done = 0;
    let surveyed = 0;
    const onIt: { label: string; progress: number }[] = [];
    for (const b of site.buildings) {
      const st = snap.buildings.get(b.id);
      if (!st) continue;
      if (st.status === 'done') done++;
      else if (st.status === 'building') onIt.push({ label: b.label, progress: st.progress });
      else if (st.status === 'surveyed') surveyed++;
    }
    if (onIt.length) {
      onIt.sort((a, b) => b.progress - a.progress);
      const lead = onIt[0];
      const rest =
        onIt.length > 1
          ? `, and ${onIt.length - 1} more plot${onIt.length > 2 ? 's' : ''} going up`
          : '';
      return {
        key: `site-build-${site.id}-${lead.label}`,
        text: `You stand in the ${site.name} yard; the crew are on ${lead.label}, ${pct(lead.progress)} of it standing${rest}.`,
      };
    }
    if (surveyed) {
      return {
        key: `site-survey-${site.id}-${surveyed}`,
        text: `Stakes and string at ${site.name}: ${surveyed} plot${surveyed > 1 ? 's' : ''} marked out, and nobody on them yet.`,
      };
    }
    const who = site.founder ? `${site.founder}'s ${site.name}` : site.name;
    return {
      key: `site-done-${site.id}-${done}-${pop}`,
      text: `${who}, all round you: ${done} roof${done === 1 ? '' : 's'}, ${pop} settler${pop === 1 ? '' : 's'}, and the tools stacked.`,
    };
  }

  /* ---- a road ----------------------------------------------------------- */
  if (av.footing.roadId && av.footing.roadKind) {
    const road = map.roads.find((r) => r.id === av.footing.roadId);
    const to = road ? map.sites.find((s) => s.id === road.to) : undefined;
    return {
      key: `road-${av.footing.roadId}`,
      text: to
        ? `The ${av.footing.roadKind} under your boots is going to ${to.name}. So, for now, are you.`
        : `A made ${av.footing.roadKind}, and somebody swung an axe for every yard of it.`,
    };
  }

  return null;
}

/* -------------------------------- the log -------------------------------- */

/*
 * The walk, written down.
 *
 * `stepAvatar` is a pure function of (map, snapshot, state, held keys), and it
 * runs on a fixed tick. So the whole of a walk is the sequence of key states
 * per tick — and since a hand changes what it is holding a few times a second
 * at most, that sequence is almost entirely runs. The log keeps only the
 * changes: "from tick N, these keys". Replaying it from the doorstep lands
 * the founder on the same tile to the last bit, which is what makes a link
 * the save file.
 *
 * What the log is NOT: a record of the world. It says which keys were held at
 * which tick, and nothing about the hour of the day those ticks fell in. A
 * walk is replayed against the snapshot the page opens on — the `?t=` in the
 * same link, or the visitor's own clock — so a wall raised or a bridge decked
 * between the walk and the reload can put a different edge under the boots.
 * A held moment (`?t=`) is exact. A live one is honest to within the day's
 * building. The verbs, when they come, are the part of the log that carries a
 * world hour, and they belong in the same `?log=` as their own entries.
 *
 * Nothing here throws. A log that has been truncated by an address bar,
 * edited by hand or written by a later version that knows more verbs decodes
 * to whatever prefix still parses, because a blank valley with no reason is
 * the worse failure.
 */

/** The key state as four bits: up, down, left, right. */
export const MASK_UP = 1;
export const MASK_DOWN = 2;
export const MASK_LEFT = 4;
export const MASK_RIGHT = 8;

export const packInput = (k: AvatarInput): number =>
  (k.up ? MASK_UP : 0) | (k.down ? MASK_DOWN : 0) | (k.left ? MASK_LEFT : 0) | (k.right ? MASK_RIGHT : 0);

export const unpackInput = (mask: number): AvatarInput => ({
  up: (mask & MASK_UP) !== 0,
  down: (mask & MASK_DOWN) !== 0,
  left: (mask & MASK_LEFT) !== 0,
  right: (mask & MASK_RIGHT) !== 0,
});

/** From tick `tick` (inclusive) the held keys are `mask`, until the next entry. */
export interface WalkEntry {
  tick: number;
  mask: number;
}

/** A walk, in order. Ticks strictly increase; the first is at least 1. */
export type WalkLog = readonly WalkEntry[];

/**
 * How many key changes a link may carry. A guard against the address bar,
 * not a rule of the game: at four characters an entry this is a little under
 * 4KB of query string, which every browser and every proxy still passes.
 * Past it the encoder keeps the first WALK_LOG_MAX changes and stops, so the
 * link still replays — to where the founder was when the log filled.
 */
export const WALK_LOG_MAX = 1024;

/**
 * Note a tick's key state, if it is news. Returns true when an entry went in.
 *
 * Called by the island once per tick, BEFORE the step that consumes the keys,
 * with the tick number that step is about to have. Comparing against the last
 * entry rather than the last tick is what keeps a held key to one entry.
 */
export function recordInput(log: WalkEntry[], tick: number, input: AvatarInput): boolean {
  const mask = packInput(input);
  const last = log.length ? log[log.length - 1] : null;
  if (last ? last.mask === mask : mask === 0) return false;
  if (last && tick <= last.tick) return false;
  log.push({ tick, mask });
  return true;
}

/**
 * Walk the founder from the doorstep through a log, for `end` ticks.
 *
 * The end is its own number because the last change is not where the walk
 * stopped: a link copied with a key still held has the founder some way past
 * its last entry, and only the tick count says how far. Left out, the walk
 * runs to its last change, which is exact whenever that change was a release.
 * With an empty log and no end the result is `createAvatar` to the byte.
 *
 * Every tick between changes is stepped, not skipped, because a tick is the
 * unit the collision was resolved in: a wall met on tick 40 of a 90-tick run
 * is a slide, and integrating the run in one go would be a different walk.
 */
export function replayWalk(
  map: GenesisMap,
  snap: WorldSnapshot,
  log: WalkLog,
  end = log.length ? log[log.length - 1].tick : 0
): AvatarState {
  const av = createAvatar(map, snap);
  let input = NO_INPUT;
  let i = 0;
  for (let tick = 1; tick <= end; tick++) {
    while (i < log.length && log[i].tick <= tick) input = unpackInput(log[i++].mask);
    stepAvatar(map, snap, av, input);
  }
  return av;
}

/* ---- codec --------------------------------------------------------------- *
 * `?log=` holds entries joined by `*`, each a one-letter code and a payload in
 * the characters `application/x-www-form-urlencoded` leaves alone, so a link
 * copied out of the address bar by hand is the link. The walk is ONE entry,
 * code `w`, and its payload is the changes run together: the tick as a gap
 * from the previous change in base 36, then the mask as a letter A..P.
 *
 *   w1I2kA      tick 1: right (I = 8); 92 ticks later: nothing held (A = 0)
 *   w1I.2k      tick 1: right, and still held 92 ticks on, where the walk ends
 *
 * The `.gap` tail is the end tick as a gap from the last change, written only
 * when the walk ran past its last change — a release is its own end.
 *
 * Verbs get their own codes and their own payloads beside it. An entry whose
 * code this version does not know is skipped, not fatal.
 * -------------------------------------------------------------------------- */

const WALK_CODE = 'w';
const MASK_CHARS = 'ABCDEFGHIJKLMNOP';
/** Rules 2 adds the eight headings between the keys; see `maskOfHeading`. */
const HEADING_CHARS = MASK_CHARS + 'QRSTUVWX';

/** The walk, decoded: its changes and the tick it ran to. */
export interface Walk {
  log: WalkEntry[];
  end: number;
}

/**
 * The walk alone, packed. Empty for an empty walk. Only the first
 * WALK_LOG_MAX changes go in, and a walk cut short that way ends at its last
 * kept change rather than pretending to a tail it cannot replay.
 */
export function encodeWalk(
  log: WalkLog,
  end = log.length ? log[log.length - 1].tick : 0,
  rules = 1
): string {
  const top = rules >= 2 ? HEADING_CHARS.length : MASK_CHARS.length;
  let out = '';
  let prev = 0;
  const n = Math.min(log.length, WALK_LOG_MAX);
  for (let i = 0; i < n; i++) {
    const e = log[i];
    const gap = e.tick - prev;
    if (!(gap >= 1) || e.mask < 0 || e.mask >= top) break;
    out += gap.toString(36) + HEADING_CHARS[e.mask];
    prev = e.tick;
  }
  if (n === log.length && end > prev) out += '.' + (end - prev).toString(36);
  return out;
}

/** The walk back out of its payload: whatever prefix parses, never a throw. */
export function decodeWalk(s: string | null | undefined, rules = 1): Walk {
  const log: WalkEntry[] = [];
  if (!s) return { log, end: 0 };
  const rx = rules >= 2 ? /([0-9a-z]+)([A-X])/y : /([0-9a-z]+)([A-P])/y;
  let tick = 0;
  // A sticky regex forgets where it was the moment it fails to match, so the
  // position is kept by hand for the tail to pick up from.
  let pos = 0;
  let m: RegExpExecArray | null;
  while (log.length < WALK_LOG_MAX && ((rx.lastIndex = pos), (m = rx.exec(s)))) {
    const gap = parseInt(m[1], 36);
    if (!(gap >= 1)) break;
    tick += gap;
    log.push({ tick, mask: HEADING_CHARS.indexOf(m[2]) });
    pos = rx.lastIndex;
  }
  let end = tick;
  const tail = /\.([0-9a-z]+)/y;
  tail.lastIndex = pos;
  const t = log.length < WALK_LOG_MAX ? tail.exec(s) : null;
  if (t) {
    const gap = parseInt(t[1], 36);
    if (gap >= 1) end += gap;
  }
  return { log, end };
}

/* ---- the verbs ----------------------------------------------------------- *
 * A verb is one entry per act: its code, the world hour it landed at to two
 * places, a dash, and the id of what it was done to — `f9.50-tr412`. The
 * hour is the world's clock and not a tick, because that is the clock the
 * day's solver reads (see `applyInputs` in timeline.ts); the walk is the only
 * part of the log that is in ticks.
 * -------------------------------------------------------------------------- */

/** How many verbs a link may carry. A guard, not a game rule. */
export const INPUT_LOG_MAX = 64;

const VERB_CODE: Record<PlayerInput['kind'], string> = { fell: 'f' };
const CODE_VERB: Record<string, PlayerInput['kind']> = { f: 'fell' };

function encodeInput(e: PlayerInput): string | null {
  const code = VERB_CODE[e.kind];
  if (!code || !/^[A-Za-z0-9_.]+$/.test(e.target)) return null;
  return `${code}${e.t.toFixed(2)}-${e.target}`;
}

function decodeInput(part: string): PlayerInput | null {
  const m = /^([a-z])(\d+(?:\.\d+)?)-([A-Za-z0-9_.]+)$/.exec(part);
  if (!m) return null;
  const kind = CODE_VERB[m[1]];
  const t = Number(m[2]);
  if (!kind || !isFinite(t) || t < 0 || t >= 24) return null;
  return { t, kind, target: m[3] };
}

/** What a day of play is, as far as the link knows: the walk, and the verbs. */
export interface PlayLog {
  /** The walk under rules 1: the only walk a link without a version holds. */
  walk: Walk;
  inputs: PlayerInput[];
  /** The walk under rules 2, carrying on from wherever `walk` ended. */
  walk2?: Walk;
  /** Set when the link holds a walk under rules this version does not know.
   * That walk is not replayed, because it would end up somewhere else. */
  newer?: boolean;
}

/*
 * The version of a walk.
 *
 * A walk is held keys, and what held keys do is decided by the rules of
 * walking. So a link says which rules it was walked under: the entry `v2`
 * means that the walk after it is under rules 2, and a walk with no version
 * before it is under rules 1, which is every link written before there were
 * versions. Old rules are kept, not translated. A link opened from an older
 * version replays its old walk by the old rules, and whatever is walked next
 * goes in beside it under the new ones:
 *
 *   w1I2kA               rules 1
 *   v2*w1I2kA            rules 2
 *   w1I2kA*v2*w1Q2kA     rules 1 to where the link ended, then rules 2
 *
 * Changing how a held key moves the founder means a rules 3 beside these.
 */
const VERSION_CODE = 'v';

/** `?log=`. Empty string when there is nothing to say, so the param can go. */
export function encodePlayLog(log: PlayLog): string {
  const parts: string[] = [];
  const walk = encodeWalk(log.walk.log, log.walk.end);
  if (walk) parts.push(WALK_CODE + walk);
  const walk2 = log.walk2 ? encodeWalk(log.walk2.log, log.walk2.end, 2) : '';
  if (walk2) parts.push(VERSION_CODE + '2', WALK_CODE + walk2);
  for (const e of log.inputs.slice(0, INPUT_LOG_MAX)) {
    const s = encodeInput(e);
    if (s) parts.push(s);
  }
  return parts.join('*');
}

export function decodePlayLog(s: string | null | undefined): PlayLog {
  const log: PlayLog = { walk: { log: [], end: 0 }, inputs: [] };
  if (!s) return log;
  let seen = false;
  let rules = 1;
  for (const part of s.split('*')) {
    if (part[0] === VERSION_CODE && /^v\d+$/.test(part)) {
      rules = Number(part.slice(1));
      continue;
    }
    if (part[0] === WALK_CODE) {
      if (rules === 1 && !seen) {
        log.walk = decodeWalk(part.slice(1));
        seen = true;
      } else if (rules === 2 && !log.walk2) log.walk2 = decodeWalk(part.slice(1), 2);
      else if (rules > 2) log.newer = true;
      continue;
    }
    const inp = decodeInput(part);
    if (inp && log.inputs.length < INPUT_LOG_MAX) log.inputs.push(inp);
    // Anything else is a later version's business, or a stranger's.
  }
  return log;
}

/* -------------------------------- the offer ------------------------------- */

/*
 * What the founder could do from where they stand.
 *
 * One verb so far: fell a standing tree within reach. The offer is a pure
 * function of the map, the snapshot and the founder's tile — it is recomputed
 * every tick and never stored, so there is nothing to get out of step with
 * the world. Whether to take it is the player's, and taking it is a swing
 * (`SWING_TICKS` of `AvatarState.act`) and then one `PlayerInput` at the hour
 * on the clock, which the island appends and the day is rebuilt from.
 *
 * Reach is a few tiles, the same order as the presence lines above, so an
 * offer and the line about the ground agree on what "here" means.
 */

/** Tiles from the boots to the trunk within which the axe is offered. */
export const REACH = 1.8;
/** How long the swing takes, in ticks. Under a second; it is one tree. */
export const SWING_TICKS = 48;

export interface Offer {
  kind: 'fell';
  /** `TreeSpec.id`. */
  target: string;
  /** Where it stands, tile space, for the mark on the ground. */
  gx: number;
  gy: number;
  /** The key that takes it. */
  key: string;
  /** The verb and the noun, for the tag beside the tree. */
  label: string;
  /** The offer in the ledger's voice: the verb, the noun, and what it costs. */
  text: string;
}

const TREE_WORD: Record<TreeKind, string> = {
  oak: 'oak',
  pine: 'pine',
  blossom: 'blossom tree',
  hedgerow: 'thorn',
  birch: 'birch',
  willow: 'willow',
  fir: 'fir',
};

/** The nearest standing tree in reach, or null. */
export function offerAt(
  map: GenesisMap,
  snap: WorldSnapshot,
  av: AvatarState,
  /** The tree already on offer. It keeps the offer until another is clearly
   * nearer, so walking through a wood does not flick from trunk to trunk. */
  keep?: string
): Offer | null {
  const hurry = Math.hypot(av.vx ?? 0, av.vy ?? 0);
  let best: TreeSpec | null = null;
  let bd = REACH;
  for (const tr of map.trees) {
    if (snap.trees.get(tr.id)) continue; // felling, or a stump
    const d = Math.hypot(tr.gx - av.gx, tr.gy - av.gy);
    if (d >= REACH) continue;
    if (hurry) {
      // On the move: nothing behind them, and no change of mind mid-stride.
      const back = (tr.gx - av.gx) * av.vx! + (tr.gy - av.gy) * av.vy!;
      if (back < -0.6 * hurry) continue;
    }
    const felt = tr.id === keep ? d - (hurry ? REACH : 0.5) : d;
    if (felt < bd) {
      bd = felt;
      best = tr;
    }
  }
  if (!best) return null;
  const word = TREE_WORD[best.kind] ?? 'tree';
  return {
    kind: 'fell',
    target: best.id,
    gx: best.gx,
    gy: best.gy,
    key: 'F',
    label: `Fell the ${word}`,
    text: `Fell the ${word}. An axe, ten minutes of the day, and a stump nobody ordered.`,
  };
}

/* ------------------------------ walking rules 2 --------------------------- */

/*
 * How the founder walks now. `stepAvatar` above is rules 1 and is frozen: it
 * exists so that links written under it end where they always did.
 *
 * What rules 2 changes:
 *
 *   pace      about twice as fast, and a little faster still up and down the
 *             screen, where the slanted ground makes a tile look half as long
 *   weight    a few ticks to get going and a few to stop
 *   sliding   anything in the way is walked along, at whatever slant it lies,
 *             and a corner is stepped round
 *   steps     the walk cycle follows the ground covered, so the boots land
 *             where they are, and a founder against a wall stands still
 *   headings  sixteen, so a thumb is not held to the eight a keyboard has
 *   ground    if a wall goes up where they stand, they are moved off it
 *
 * The numbers here are part of every link written under rules 2. Changing one
 * means rules 3. Headings come from constants and not from sin and cos, whose
 * last bit is the browser's own business.
 */

/** Tiles a second on open ground, on a made road or deck, and in a ford. */
export const WALK2_SPEED = 2.2;
export const WALK2_ROAD_SPEED = 2.8;
export const WALK2_FORD_SPEED = 1.5;
/** Extra pace for a heading straight up or down the screen. */
const WALK2_LIFT = 0.35;
/** Share of the way to the wanted velocity covered each tick. */
const WALK2_START = 0.24;
const WALK2_STOP = 0.34;
/** World pixels of ground in one whole walk cycle, two steps. */
export const STRIDE_PX = 21;

const C1 = 0.9238795325112867;
const S1 = 0.3826834323650898;
const D1 = Math.SQRT1_2;
/** Sixteen unit headings in screen-aligned u/v, clockwise from right. */
const HEADINGS: readonly Pt[] = [
  [1, 0], [C1, S1], [D1, D1], [S1, C1],
  [0, 1], [-S1, C1], [-D1, D1], [-C1, S1],
  [-1, 0], [-C1, -S1], [-D1, -D1], [-S1, -C1],
  [0, -1], [S1, -C1], [D1, -D1], [C1, -S1],
];
const KEY_MASKS = [
  MASK_RIGHT, MASK_RIGHT | MASK_DOWN, MASK_DOWN, MASK_LEFT | MASK_DOWN,
  MASK_LEFT, MASK_LEFT | MASK_UP, MASK_UP, MASK_RIGHT | MASK_UP,
];

/** A heading (0..15, clockwise from right) as the mask the log keeps: the
 * eight a keyboard can hold are their key masks, the eight between are 16+. */
export const maskOfHeading = (h: number): number => (h % 2 ? 16 + (h - 1) / 2 : KEY_MASKS[h / 2]);

/** The unit heading a mask holds, or null for none. Opposite keys cancel. */
export function headingOf(mask: number): Pt | null {
  if (mask >= 16) return HEADINGS[((mask - 16) * 2 + 1) % 16];
  const u = (mask & MASK_RIGHT ? 1 : 0) - (mask & MASK_LEFT ? 1 : 0);
  const v = (mask & MASK_DOWN ? 1 : 0) - (mask & MASK_UP ? 1 : 0);
  if (!u && !v) return null;
  return u && v ? [u * D1, v * D1] : [u, v];
}

/**
 * The mask that comes closest to a direction ON THE SCREEN, x right and y
 * down, for a thumb or for a walk to a spot. The ground is drawn at half
 * height, so a heading's slant on the screen is flatter than its u/v one.
 */
export function maskToward(x: number, y: number): number {
  let best = 0;
  let bd = -Infinity;
  for (let h = 0; h < 16; h++) {
    const [u, v] = HEADINGS[h];
    const d = (u * x + v * 0.5 * y) / Math.sqrt(u * u + v * v * 0.25);
    if (d > bd) {
      bd = d;
      best = h;
    }
  }
  return maskOfHeading(best);
}

/** `recordInput` for a mask, which is what rules 2 runs on. */
export function recordMask(log: WalkEntry[], tick: number, mask: number): boolean {
  const last = log.length ? log[log.length - 1] : null;
  if (last ? last.mask === mask : mask === 0) return false;
  if (last && tick <= last.tick) return false;
  log.push({ tick, mask });
  return true;
}

/**
 * Where a walk under rules 2 starts: near the first doorstep, on open ground
 * with nothing standing in front of it.
 *
 * It is read off the map alone, with every planned house counted as built, so
 * the start of a walk does not depend on the hour its link is opened.
 */
export function createWalker(map: GenesisMap, snap: WorldSnapshot): AvatarState {
  const av = createAvatar(map, snap);
  const s0 = map.sites[0];
  const walls: BuildingSpec[] = [];
  const nearby = (p: { gx: number; gy: number }) =>
    Math.abs(p.gx - s0.gx - 2) < 18 && Math.abs(p.gy - s0.gy - 2) < 18;
  for (const site of map.sites) for (const b of site.buildings) if (nearby(b)) walls.push(b);
  const trees = map.trees.filter(nearby);
  let bx = av.gx;
  let by = av.gy;
  let bs = Infinity;
  for (let i = 0; i < 45; i++) {
    for (let j = 0; j < 45; j++) {
      const gx = s0.gx - 7 + i * 0.4;
      const gy = s0.gy - 7 + j * 0.4;
      const u = gx - gy;
      const v = gx + gy;
      let score = Math.abs(gx - s0.gx - 2.2) + Math.abs(gy - s0.gy - 2.2);
      if (score >= bs) continue;
      if (polyDist(gx, gy, map.river) < map.riverWidth + 0.8) continue;
      if (map.lakes.some((lk) => inPoly(gx, gy, lk.pts))) continue;
      let shut = false;
      for (const b of walls) {
        const du = Math.abs(u - (b.gx - b.gy));
        const dv = b.gx + b.gy - v;
        const r = buildingHalf(b.w);
        if (du < r + 0.3 && Math.abs(dv) < r + 0.3) shut = true;
        // A house just down the screen hides whoever stands behind it.
        else if (du < r + 0.6 && dv > 0 && dv < r + 5) score += 40;
      }
      if (shut) continue;
      for (const tr of trees) {
        const du = Math.abs(u - (tr.gx - tr.gy));
        const dv = tr.gx + tr.gy - v;
        if (du < 2 && dv > -1 && dv < 8) score += 16;
      }
      if (score < bs) {
        bs = score;
        bx = gx;
        by = gy;
      }
    }
  }
  av.gx = bx;
  av.gy = by;
  av.footing = footingAt(map, snap, bx, by);
  return av;
}

const speed2 = (f: Footing) =>
  f.fordId ? WALK2_FORD_SPEED : f.speed === AVATAR_ROAD_SPEED ? WALK2_ROAD_SPEED : WALK2_SPEED;

/** Turns tried when the way ahead is shut, as [cos, sin], gentlest first. */
const TURNS: readonly Pt[] = [[C1, S1], [D1, D1], [S1, C1]];

/** One tick of walking under rules 2. `mask` is what `headingOf` reads. */
export function stepWalker(map: GenesisMap, snap: WorldSnapshot, av: AvatarState, mask: number): void {
  av.tick++;
  const open = (x: number, y: number) => footingAt(map, snap, x, y).walkable;
  const swinging = av.act > 0;
  if (swinging) av.act--;
  const h = swinging ? null : headingOf(mask);

  /* ---- the ground went from under them: walk out to the nearest there is -- */
  if (!av.footing.walkable) {
    let out: Pt | null = null;
    for (let r = 0.25; r < 9 && !out; r += 0.25) {
      for (const [u, v] of HEADINGS) {
        if (open(av.gx + (v + u) * D1 * r, av.gy + (v - u) * D1 * r)) {
          out = [(v + u) * D1, (v - u) * D1];
          break;
        }
      }
    }
    if (out) {
      const step = 4 * TICK_DT;
      av.gx += out[0] * step;
      av.gy += out[1] * step;
    }
    av.vx = 0;
    av.vy = 0;
    av.moving = false;
    av.footing = footingAt(map, snap, av.gx, av.gy);
    return;
  }

  let vx = av.vx ?? 0;
  let vy = av.vy ?? 0;
  if (h) {
    const [u, v] = h;
    av.lu = u;
    av.lv = v;
    if (u > 0.2) av.faceRight = true;
    else if (u < -0.2) av.faceRight = false;
    const sp = speed2(av.footing) * (1 + WALK2_LIFT * v * v);
    vx += ((v + u) * D1 * sp - vx) * WALK2_START;
    vy += ((v - u) * D1 * sp - vy) * WALK2_START;
  } else {
    vx -= vx * WALK2_STOP;
    vy -= vy * WALK2_STOP;
    if (vx * vx + vy * vy < 0.02) {
      vx = 0;
      vy = 0;
    }
  }
  av.vx = vx;
  av.vy = vy;

  const x0 = av.gx;
  const y0 = av.gy;
  if (vx !== 0 || vy !== 0) {
    const dx = vx * TICK_DT;
    const dy = vy * TICK_DT;
    if (open(x0 + dx, y0 + dy)) {
      av.gx = x0 + dx;
      av.gy = y0 + dy;
    } else {
      let done = false;
      for (const [c, s] of TURNS) {
        for (const k of [s, -s]) {
          const mx = (dx * c - dy * k) * c;
          const my = (dx * k + dy * c) * c;
          if (!open(x0 + mx, y0 + my)) continue;
          av.gx = x0 + mx;
          av.gy = y0 + my;
          done = true;
          break;
        }
        if (done) break;
      }
      // Square on to it. If the way ahead is open a short step to one side,
      // this is a corner: go round it. Otherwise it is a wall, so stand.
      for (let k = 0.15; !done && h && k < 0.7; k += 0.15) {
        const l = Math.sqrt(dx * dx + dy * dy);
        for (const sd of [1, -1]) {
          const px = (-dy / l) * sd;
          const py = (dx / l) * sd;
          const ahead = 0.12 / l;
          if (!open(x0 + px * k + dx * ahead, y0 + py * k + dy * ahead)) continue;
          if (!open(x0 + px * l * 0.7, y0 + py * l * 0.7)) continue;
          av.gx = x0 + px * l * 0.7;
          av.gy = y0 + py * l * 0.7;
          done = true;
          break;
        }
      }
    }
  }

  const gone = Math.sqrt((av.gx - x0) * (av.gx - x0) + (av.gy - y0) * (av.gy - y0));
  av.moving = gone > 0.25 * WALK2_FORD_SPEED * TICK_DT;
  if (av.moving) {
    const px = (av.gx - x0 - (av.gy - y0)) * (TW / 2);
    // Down the screen a pixel is twice the ground, less what the lift gives.
    const py = (av.gx - x0 + (av.gy - y0)) * (TW / 2) * 0.75;
    av.phase += Math.sqrt(px * px + py * py) / STRIDE_PX;
    av.still = 0;
  } else if (swinging) av.still = 0;
  else av.still += TICK_DT;
  av.footing = footingAt(map, snap, av.gx, av.gy);
}

/** Put an avatar that has replayed an older walk onto rules 2, where it is. */
export function adoptWalker(av: AvatarState): AvatarState {
  av.tick = 0;
  av.vx = 0;
  av.vy = 0;
  av.phase = 0;
  av.moving = false;
  return av;
}

/** The founder where a link left them: the old walk by the old rules, if the
 * link has one, and then the new walk by the new. */
export function replayPlay(map: GenesisMap, snap: WorldSnapshot, log: PlayLog): AvatarState {
  const av = log.walk.end > 0
    ? adoptWalker(replayWalk(map, snap, log.walk.log, log.walk.end))
    : createWalker(map, snap);
  if (!log.walk2) return av;
  const { log: walk, end } = log.walk2;
  let mask = 0;
  let i = 0;
  for (let tick = 1; tick <= end; tick++) {
    while (i < walk.length && walk[i].tick <= tick) mask = walk[i++].mask;
    // Standing on good ground in a held moment, a tick is only a breath.
    if (!headingOf(mask) && !av.vx && !av.vy && av.footing.walkable) {
      av.tick++;
      av.still += TICK_DT;
      av.moving = false;
    } else stepWalker(map, snap, av, mask);
  }
  return av;
}

/** Which way the founder is drawn: across the screen, towards it, or away. */
export type FounderView = 'side' | 'front' | 'back';
export const viewOf = (av: Pick<AvatarState, 'lu' | 'lv'>): FounderView =>
  Math.abs(av.lv) < 0.5 * Math.abs(av.lu) ? 'side' : av.lv < 0 ? 'back' : 'front';

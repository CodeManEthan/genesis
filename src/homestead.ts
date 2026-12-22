/**
 * Genesis — where the seasons happen.
 *
 * Takes the valley the seed makes and hands back the same ground with nobody
 * on it yet: the river, the lakes and the woods where they always were, no
 * towns and no roads, and six places near the first house worth walking to.
 * Each choice in seasons.ts belongs to one of them.
 *
 * Pure, like gen.ts: no DOM, no clock, no `Math.random()`.
 */
import { generateMap } from './gen.ts';
import { roll } from './seasons.ts';
import { mulberry32, uv, type BuildingSpec, type GenesisMap, type TreeSpec, type Vec2 } from './types.ts';

export type PlaceId = 'fire' | 'meadow' | 'trees' | 'woods' | 'road';

export interface Place {
  id: PlaceId;
  gx: number;
  gy: number;
}

export interface Homestead {
  map: GenesisMap;
  home: Vec2;
  places: Record<PlaceId, Place>;
  /** Centres of the four fields, in the order they are broken. */
  fields: Vec2[];
  /** Trees that come down for each house, by house. */
  timber: string[][];
  bushes: Vec2[];
  cairns: Vec2[];
  /** Can somebody stand here, houses aside? */
  open: (gx: number, gy: number) => boolean;
}

/** Tiles from the fire to the edge of what this page bothers to draw. */
const HALF_U = 30;
const HALF_V = 38;

const segDist = (px: number, py: number, a: Vec2, b: Vec2) => {
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const k = Math.max(0, Math.min(1, ((px - a[0]) * vx + (py - a[1]) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(px - a[0] - vx * k, py - a[1] - vy * k);
};

function inRing(px: number, py: number, pts: readonly Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi || 1e-9) + xi) inside = !inside;
  }
  return inside;
}

/** Offset in screen-aligned units, which is how a person sees "over there". */
const off = (at: Vec2, u: number, v: number): Vec2 => {
  const [x, y] = uv(u, v);
  return [at[0] + x, at[1] + y];
};

/** Scenery that says somebody lives here already. */
const TAME = new Set(['rowboat', 'jetty', 'crop', 'sheep', 'fenceL', 'fenceR', 'drystoneL', 'drystoneR', 'stump']);

/** Where the houses go, round the fire: screen-aligned, so none hides it. */
const PLOTS: readonly [number, number][] = [[-4.6, -4.6], [4.6, -4.6], [0, -9]];
const FIELD_AT: readonly [number, number][] = [[0, -3.4], [3.4, 0], [-3.4, 0], [0, 3.4]];

export function homesteadOf(seed: number): Homestead {
  const base = generateMap(seed);
  const home: Vec2 = [base.sites[0].gx, base.sites[0].gy];
  const hu = home[0] - home[1];
  const hv = home[0] + home[1];

  const water = (gx: number, gy: number): number => {
    let d = Infinity;
    for (let i = 0; i + 1 < base.river.length; i++) {
      d = Math.min(d, segDist(gx, gy, base.river[i], base.river[i + 1]) - base.riverWidth);
    }
    for (const lk of base.lakes) {
      if (inRing(gx, gy, lk.pts)) return -1;
      for (let i = 0; i < lk.pts.length; i++) {
        d = Math.min(d, segDist(gx, gy, lk.pts[i], lk.pts[(i + 1) % lk.pts.length]));
      }
    }
    return d;
  };
  const inside = (gx: number, gy: number) =>
    Math.abs(gx - gy - hu) < 19 && Math.abs(gx + gy - hv) < 26;
  const open = (gx: number, gy: number) => inside(gx, gy) && water(gx, gy) > 0.35;

  /* ---- what can be walked to from the fire ------------------------------- */
  const reach = new Set<string>(['0,0']);
  const q: [number, number][] = [[0, 0]];
  while (q.length) {
    const [i, j] = q.pop()!;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${i + a},${j + b}`;
      if (reach.has(k) || !open(home[0] + i + a, home[1] + j + b)) continue;
      reach.add(k);
      q.push([i + a, j + b]);
    }
  }
  const reached = (p: Vec2) => reach.has(`${Math.round(p[0] - home[0])},${Math.round(p[1] - home[1])}`);

  /* ---- the five places, each its own way from the fire ------------------- */
  const near = (p: Vec2, r: number, trees: readonly TreeSpec[]) => {
    let c = 0;
    for (const t of trees) if (Math.hypot(t.gx - p[0], t.gy - p[1]) < r) c++;
    return c;
  };
  const taken: number[] = [];
  /** Best bearing by `score`, clear of every bearing already given away. */
  const pick = (du: number, dv: number, room: number, score: (p: Vec2) => number): Vec2 => {
    let best: { p: Vec2; s: number; a: number } | null = null;
    // Shrink inwards rather than give up: a place always exists.
    for (let k = 1; k > 0.4 && !best; k -= 0.12) {
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        // North of the fire is where the houses go.
        if (Math.sin(a) < -0.62) continue;
        if (taken.some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.95 * Math.min(1, k + 0.25))) continue;
        const p = off(home, Math.cos(a) * du * k, Math.sin(a) * dv * k);
        if (!reached(p) || water(p[0], p[1]) < room * k) continue;
        const s = score(p) + roll(seed, 'place', i) * 3;
        if (!best || s > best.s) best = { p, s, a };
      }
    }
    if (!best) {
      const a = [0, Math.PI, Math.PI / 2, Math.PI / 4][taken.length % 4];
      best = { p: off(home, Math.cos(a) * 5, Math.sin(a) * 6), s: 0, a };
    }
    taken.push(best.a);
    return best.p;
  };
  const meadow = pick(10, 14, 3.4, (p) => -near(p, 3.6, base.trees));
  const trees = pick(9.5, 13, 1.2, (p) => near(p, 3, base.trees));
  const woods = pick(12, 17, 1.2, (p) => near(p, 4, base.trees) * 0.5);
  const road = pick(13, 18, 1, () => 0);

  /* ---- clear ground ------------------------------------------------------- */
  const plots = PLOTS.map(([u, v]) => off(home, u, v));
  const fields = FIELD_AT.map(([u, v]) => off(meadow, u, v));
  const box = (p: Vec2, t: { gx: number; gy: number }, u: number, v: number) =>
    Math.abs(t.gx - t.gy - (p[0] - p[1])) < u && Math.abs(t.gx + t.gy - (p[0] + p[1])) < v;
  const clear = (t: { gx: number; gy: number }) =>
    Math.hypot(t.gx - home[0], t.gy - home[1]) < 5.2 ||
    plots.some((p) => box(p, t, 2.6, 3.2)) ||
    box(meadow, t, 5.6, 6.6) ||
    [trees, woods, road].some((p) => box(p, t, 1.8, 2.6));
  const bounds = {
    u0: Math.max(base.bounds.u0, Math.floor(hu - HALF_U)),
    u1: Math.min(base.bounds.u1, Math.ceil(hu + HALF_U)),
    v0: Math.max(base.bounds.v0, Math.floor(hv - HALF_V)),
    v1: Math.min(base.bounds.v1, Math.ceil(hv + HALF_V)),
  };
  const inBounds = (t: { gx: number; gy: number }) => {
    const u = t.gx - t.gy;
    const v = t.gx + t.gy;
    return u > bounds.u0 - 1 && u < bounds.u1 + 1 && v > bounds.v0 - 1 && v < bounds.v1 + 1;
  };
  const wood = base.trees.filter((t) => inBounds(t) && !clear(t));
  const byTrees = wood
    .map((t) => ({ t, d: Math.hypot(t.gx - trees[0], t.gy - trees[1]) }))
    .sort((a, b) => a.d - b.d || (a.t.id < b.t.id ? -1 : 1));
  const timber = plots.map((_, i) => byTrees.slice(i * 4, i * 4 + 4).map((x) => x.t.id));

  const accents = ['#e0803f', '#63c9a8', '#6f8fd8'];
  const buildings: BuildingSpec[] = plots.map((p, i) => ({
    id: `s0-b${i}`, siteId: 's0', gx: p[0], gy: p[1], role: i === 0 ? 'cottage' : 'house',
    label: 'House', w: i === 0 ? 36 : 40, floors: 1, roof: i === 0 ? 'thatch' : 'gable',
    chimney: true, awning: false, banner: false, cupola: false, accent: accents[i],
    seed: base.seed + i * 31, clears: timber[i],
  }));
  const map: GenesisMap = {
    ...base,
    bounds,
    content: bounds,
    sites: [{
      id: 's0', name: base.sites[0].name, gx: home[0], gy: home[1], radius: 4.2,
      accent: accents[0], buildings,
      props: [{ id: 's0-fire', kind: 'campfire', gx: home[0], gy: home[1], seed: 1 }],
      founder: base.sites[0].founder, profession: 'plain',
    }],
    roads: [], bridges: [], fords: [], ferry: null, chests: [],
    ruins: (base.ruins ?? []).filter((r) => inBounds(r) && !clear(r)),
    stones: (base.stones ?? []).filter((r) => inBounds(r) && !clear(r)),
    trees: wood,
    scatter: base.scatter.filter(
      (p) => inBounds(p) && !clear(p) && !TAME.has(p.kind)
    ),
  };

  const r = mulberry32((seed ^ 0x6b17) >>> 0);
  const ring = (at: Vec2, n: number, d: number): Vec2[] =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + r() * 0.5;
      return off(at, Math.cos(a) * d * (0.85 + r() * 0.3), Math.sin(a) * d * 1.3 * (0.85 + r() * 0.3));
    });
  return {
    map, home,
    places: {
      fire: { id: 'fire', gx: home[0], gy: home[1] },
      meadow: { id: 'meadow', gx: meadow[0], gy: meadow[1] },
      trees: { id: 'trees', gx: trees[0], gy: trees[1] },
      woods: { id: 'woods', gx: woods[0], gy: woods[1] },
      road: { id: 'road', gx: road[0], gy: road[1] },
    },
    fields, timber,
    bushes: ring(woods, 6, 2.4),
    cairns: Array.from({ length: 10 }, (_, i) => off(home, 7.4 + (i % 2) * 1.6, -1.5 + Math.floor(i / 2) * 1.9)),
    open,
  };
}

/** Straight there if the way is clear, otherwise round. Tile space. */
export function pathTo(h: Homestead, from: Vec2, to: Vec2, houses: readonly BuildingSpec[]): Vec2[] {
  const free = (x: number, y: number) =>
    h.open(x, y) &&
    !houses.some((b) => Math.abs(x - y - (b.gx - b.gy)) < b.w / 32 + 0.5 && Math.abs(x + y - b.gx - b.gy) < b.w / 32 + 0.5);
  const sees = (a: Vec2, b: Vec2) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3);
    for (let i = 1; i < n; i++) if (!free(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false;
    return true;
  };
  if (free(to[0], to[1]) && sees(from, to)) return [to];
  const prev = new Map<string, string | null>();
  const key = (i: number, j: number) => `${i},${j}`;
  const s: [number, number] = [Math.round(from[0]), Math.round(from[1])];
  prev.set(key(...s), null);
  const q: [number, number][] = [s];
  let best = s;
  let bd = Infinity;
  for (let k = 0; k < q.length; k++) {
    const [i, j] = q[k];
    const d = Math.hypot(i - to[0], j - to[1]);
    if (d < bd) {
      bd = d;
      best = [i, j];
    }
    if (d < 1) break;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const id = key(i + a, j + b);
      if (prev.has(id) || !free(i + a, j + b)) continue;
      prev.set(id, key(i, j));
      q.push([i + a, j + b]);
    }
  }
  const cells: Vec2[] = free(to[0], to[1]) && bd < 1.2 ? [to] : [];
  for (let at: string | null = key(...best); at; at = prev.get(at) ?? null) {
    const [i, j] = at.split(',').map(Number);
    cells.unshift([i, j]);
  }
  // Pull the string tight, so nobody walks a staircase.
  const out: Vec2[] = [];
  let here = from;
  for (let i = 0; i < cells.length; ) {
    let far = i;
    for (let j = cells.length - 1; j > i; j--) if (sees(here, cells[j])) { far = j; break; }
    out.push(cells[far]);
    here = cells[far];
    i = far + 1;
  }
  return out;
}

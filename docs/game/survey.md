# The survey

How the eight places are found in a valley, and how the drawn map becomes the whole numbers the rules live by. It runs once for a land, on
the page, and its result is the first entry of the log. This is `src/game/land/survey.ts` as it was tried; lay it out more kindly, but keep what it answers.

The survey measures the map as `generateMap` gives it. It clears a little room and a lane for the cart, leaves those trees out of its list, and `wildMap` then draws the same land without them. Nothing is measured twice.

**Measured** on 200 valleys: every place was found and could be reached in all of them, except the tower, which has a ruin to stand on in 133. The far bank could never be reached
with the shallows and narrows shut. Both reaches joined the banks in all 200, after one valley in the first try did not and the code learned to cut wider.
It takes about a tenth of a second here, and comes to 27 KB. About 27 trees go for the room and the lane. A cart can reach both the landing and the narrows in all of them; without the lane it could not in 64 of 100. A tall tree always stands by the narrows.

| Place | How it is chosen |
| --- | --- |
| home | The map's first site, moved off the water |
| landing, over | The home bank's cell nearest the door, and the far bank's nearest to that |
| narrows | 5 to 12 tiles along the river one way, with a tall tree within 2.4 tiles |
| shallows | 11 to 16 tiles the other way, 6 to 11 where the river ends sooner |
| thicket | The most trees close together, 9 to 18 tiles from home, home bank |
| den | The most trees close together, 11 to 30 tiles from over, far bank |
| crag | Bare rock: the nearest over the river, else the nearest at home |
| bog | Wetland on the far bank at least 10 tiles from over, else low ground by the river |
| water | The lake shore nearest home, else a bend 18 to 30 tiles along |
| tower | The map's first ruin, if there is one |
| meadow | The far bank's town site farthest from over, at least 14 tiles off, else the most open ground |

| Seconds from the door, unloaded, by the shallows (**measured**) | Middle valley | Nine in ten under |
| --- | --- | --- |
| landing | 2.5 | 4.1 |
| narrows | 3.7 | 5.1 |
| shallows | 6.2 | 7.4 |
| thicket | 6.9 | 8.3 |
| water | 8.6 | 15.4 |
| crag | 11.0 | 18.0 |
| bog | 12.3 | 18.3 |
| over | 12.7 | 14.4 |
| tower | 13.0 | 22.1 |
| den | 16.4 | 21.1 |
| meadow | 18.5 | 24.4 |

## The code

`src/game/land/survey.ts`:

```ts
/* The page's side: floats are welcome here, because what comes out is whole and goes in the log once. */
import { generateMap } from '../../gen.ts';
import type { GenesisMap, Vec2 } from '../../types.ts';
import { HIGH, WIDE, type Cell, type Ground, type LandId, type PlaceName, type Survey } from '../types.ts';
import { roll, run } from '../core.ts';

const seg = (x: number, y: number, a: Vec2, b: Vec2) => {
  const vx = b[0] - a[0], vy = b[1] - a[1];
  const k = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1)));
  return { d: Math.hypot(x - a[0] - vx * k, y - a[1] - vy * k), k };
};
const inRing = (x: number, y: number, p: readonly Vec2[]) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1] || 1e-9) + p[i][0]) c = !c; return c; };
/** Tile space to a cell, and the middle of a cell in tile space. The land's u0 is -40 and v0 is -46. */
export const toCell = (gx: number, gy: number): Cell => { const u = Math.floor(gx - gy + 40), v = Math.floor(gx + gy + 46); return Math.max(0, Math.min(HIGH - 1, v)) * WIDE + Math.max(0, Math.min(WIDE - 1, u)); };
export const toTile = (c: Cell): Vec2 => { const u = (c % WIDE) + 0.5 - 40, v = Math.floor(c / WIDE) + 0.5 - 46; return [(v + u) / 2, (v - u) / 2]; };
const TALL = new Set(['oak', 'pine', 'fir', 'birch', 'willow']);

export function surveyOf(m: GenesisMap, land: LandId = 'l0_0'): Survey {
  const N = WIDE * HIGH; const g: Ground[] = new Array(N).fill('.'); const mid = Array.from({ length: N }, (_, c) => toTile(c));
  const riv = m.river; const len: number[] = [0]; for (let i = 0; i + 1 < riv.length; i++) len.push(len[i] + Math.hypot(riv[i + 1][0] - riv[i][0], riv[i + 1][1] - riv[i][1]));
  const onRiver = (x: number, y: number) => { let d = 1e9, s = 0; for (let i = 0; i + 1 < riv.length; i++) { const q = seg(x, y, riv[i], riv[i + 1]); if (q.d < d) { d = q.d; s = len[i] + (len[i + 1] - len[i]) * q.k; } } return { d, s }; };
  const R = mid.map(([x, y]) => onRiver(x, y));
  const wood = new Float64Array(N); const trees: Survey['trees'] = [];
  for (const t of m.trees) { const c = toCell(t.gx, t.gy); trees.push([Number(t.id.slice(2)), c, TALL.has(t.kind) ? 1 : 0]); }
  const near2 = (p: Vec2, r: number) => { let k = 0; for (const t of m.trees) if (Math.hypot(t.gx - p[0], t.gy - p[1]) < r) k++; return k; };
  for (const [, c] of trees) { const u = c % WIDE, v = Math.floor(c / WIDE); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (u + a >= 0 && u + a < WIDE && v + b >= 0 && v + b < HIGH) wood[(v + b) * WIDE + u + a]++; }
  for (let c = 0; c < N; c++) {
    const u = c % WIDE, v = Math.floor(c / WIDE); const [x, y] = mid[c];
    if (wood[c] >= 3) g[c] = 'w';
    if (R[c].d < m.riverWidth + 0.35 || m.lakes.some((l) => inRing(x, y, l.pts))) g[c] = '~';
    if ((u < 2 || v < 2 || u >= WIDE - 2 || v >= HIGH - 2)) g[c] = '#';
  }
  const h0 = toCell(m.sites[0].gx, m.sites[0].gy);
  const flood = (from: Cell) => { const s = new Set([from]); const q = [from]; while (q.length) { const c = q.pop()!; for (const n of [c + 1, c - 1, c + WIDE, c - WIDE]) if (n >= 0 && n < N && !s.has(n) && g[n] !== '~' && g[n] !== '#') { s.add(n); q.push(n); } } return s; };
  let home = h0; for (let r = 0; g[home] === '~' || g[home] === '#'; r++) home = h0 + (r % 2 ? r : -r);
  const H = flood(home); const T = mid[home];
  const D = (a: Cell, b: Cell) => Math.hypot(mid[a][0] - mid[b][0], mid[a][1] - mid[b][1]);
  /* the landing: the home bank cell by the river nearest the door, and the bank straight over */
  const cells = Array.from({ length: N }, (_, c) => c);
  const bank = (s: Set<Cell>) => [...s].filter((c) => R[c].d < m.riverWidth + 1.4 && R[c].d > m.riverWidth + 0.35);
  const F0 = cells.filter((c) => !H.has(c) && g[c] !== '~' && g[c] !== '#'); let F = new Set<Cell>(); for (const c of F0) if (!F.has(c)) { const s = flood(c); if (s.size > F.size) F = s; }
  const hb = bank(H), fb = bank(F); const best = (l: Cell[], f: (c: Cell) => number) => l.reduce((a, b) => (f(b) < f(a) - 1e-9 ? b : a), l[0]);
  const landing = best(hb, (c) => D(c, home)); const over = best(fb, (c) => D(c, landing)); const s0 = R[landing].s; const total = len[len.length - 1];
  const at = (s: number) => best(hb, (c) => Math.abs(R[c].s - s) + R[c].d * 0.05);
  const tallNear = (c: Cell) => trees.some(([, t, k]) => k && H.has(t) && D(t, c) < 2.4);
  /* narrows 5 to 12 tiles one way with a tall tree to hand, shallows 8 to 16 the other: whichever way round fits */
  const room = (sg: number, a: number) => { const s = s0 + sg * a; return s > 3 && s < total - 3; };
  const nar = (sg: number) => { for (let a = 5; a <= 12; a += 0.5) if (room(sg, a) && Math.abs(R[at(s0 + sg * a)].s - s0 - sg * a) < 1 && tallNear(at(s0 + sg * a))) return a; return 0; };
  const sha = (sg: number) => { for (let a = 11; a <= 16; a += 0.5) if (room(sg, a) && Math.abs(R[at(s0 + sg * a)].s - s0 - sg * a) < 1) return a; for (let a = 11; a >= 6; a -= 0.5) if (room(sg, a)) return a; return 0; };
  let sg = m.seed & 1 ? 1 : -1; if (!nar(sg) || !sha(-sg)) sg = -sg; const na = nar(sg) || 7, sa = sha(-sg) || 8;
  const narrows = at(s0 + sg * na), shallows = at(s0 - sg * sa);
  const raw = g.slice(); // cut both reaches, look whether they join the banks, and cut wider if they do not
  const joins = (x: Ground) => { const ok = (c: Cell) => g[c] !== '~' && g[c] !== '#' && (g[c] === x || (g[c] !== ':' && g[c] !== '=')); const s = new Set([home]); const q = [home]; while (q.length) { const c = q.pop()!; for (const n of [c + 1, c - 1, c + WIDE, c - WIDE]) if (!s.has(n) && ok(n)) { s.add(n); q.push(n); } } return s.has(over); };
  for (let wide = 1.5; wide < 4; wide += 0.5) {
    for (let c = 0; c < N; c++) { g[c] = raw[c]; if (g[c] === '~' && R[c].d < m.riverWidth + 0.4) { if (Math.abs(R[c].s - R[shallows].s) < wide) g[c] = ':'; else if (Math.abs(R[c].s - R[narrows].s) < wide) g[c] = R[c].d < m.riverWidth * 0.68 ? '=' : '.'; } }
    if (joins(':') && joins('=')) break;
  }
  /* the rest */
  const pl: Partial<Record<PlaceName, Cell>> = { home, landing, over, narrows, shallows };
  const far = (c: Cell) => D(c, over), hd = (c: Cell) => D(c, home); const inb = (c: Cell) => { const u = c % WIDE, v = Math.floor(c / WIDE); return u > 6 && v > 6 && u < WIDE - 7 && v < HIGH - 7; };
  const step = (l: Cell[]) => l.filter((c) => inb(c) && (c % WIDE) % 2 === 0 && Math.floor(c / WIDE) % 2 === 0);
  const taken: Cell[] = []; const free = (c: Cell) => taken.every((t) => D(c, t) > 5);
  const put = (n: PlaceName, l: Cell[], f: (c: Cell) => number) => { const ok = l.filter(free); if (!ok.length) return; const c = best(ok, f); pl[n] = c; taken.push(c); };
  const Hs = step([...H]), Fs = step([...F]);
  for (const [lo, hi] of [[9, 18], [7, 24]]) if (pl.thicket === undefined) put('thicket', Hs.filter((c) => hd(c) >= lo && hd(c) <= hi), (c) => -near2(mid[c], 2.5));
  put('den', Fs.filter((c) => far(c) >= 11 && far(c) <= 30), (c) => -near2(mid[c], 4));
  const oc = m.outcrops.map((o) => toCell(o.gx, o.gy)); const side = (s: Set<Cell>) => oc.filter((c) => s.has(c) || cells.some((d) => s.has(d) && D(c, d) < 2)).map((c) => best([...s], (d) => D(c, d)));
  const cr = side(F).length ? side(F) : side(H); if (cr.length) { pl.crag = best(cr, (c) => (F.has(c) ? far(c) : hd(c))); taken.push(pl.crag); }
  const wet = (c: Cell) => m.chunks.some((k) => { const u = (c % WIDE) + 0.5 - 40, v = Math.floor(c / WIDE) + 0.5 - 46; return k.biome === 'wetland' && u >= k.u0 && u < k.u1 && v >= k.v0 && v < k.v1; });
  put('bog', Fs.filter((c) => far(c) >= 10 && wet(c)), far); if (pl.bog === undefined) put('bog', Fs.filter((c) => far(c) >= 10 && R[c].d < 6), far); 
  if (m.lakes.length) { const shore = [...H, ...F].filter((c) => m.lakes.some((l) => l.pts.some((p) => Math.hypot(p[0] - mid[c][0], p[1] - mid[c][1]) < 1.2))); if (shore.length) { pl.water = best(shore, hd); taken.push(pl.water); } }
  if (pl.water === undefined) { const b = hb.filter((c) => { const a = Math.abs(R[c].s - s0); return a >= 18 && a <= 30; }); const l = b.length ? b : hb.filter((c) => Math.abs(R[c].s - s0) > 12); if (l.length) { pl.water = l[0]; taken.push(l[0]); } }
  if (m.ruins?.length) { const c = toCell(m.ruins[0].gx, m.ruins[0].gy); pl.tower = H.has(c) || F.has(c) ? c : best([...H, ...F], (d) => D(c, d)); taken.push(pl.tower); }
  const sites = m.sites.slice(1).map((s) => toCell(s.gx, s.gy)).filter((c) => F.has(c) && far(c) >= 14 && inb(c) && free(c)); if (sites.length) { pl.meadow = best(sites, (c) => -far(c)); taken.push(pl.meadow); } else for (const lo of [18, 12]) if (pl.meadow === undefined) put('meadow', Fs.filter((c) => far(c) >= lo), (c) => near2(mid[c], 3));
  for (const c of [home, landing, over, pl.meadow, pl.den, pl.thicket, pl.bog, pl.crag, pl.tower, pl.water]) if (c !== undefined) for (const d of [c, c + 1, c - 1, c + WIDE, c - WIDE]) if (g[d] === 'w') g[d] = '.';
  /* room to stand at the door and at both landings, and a lane the cart can take to the water. Trees standing there are not in the survey, and `wildMap` leaves them out of the picture */
  const lane = new Set<Cell>(); const cellsApart = (a: Cell, b: Cell) => Math.hypot((a % WIDE) - (b % WIDE), Math.floor(a / WIDE) - Math.floor(b / WIDE));
  for (const goal of [landing, narrows]) { const d = new Map<Cell, number>([[home, 0]]); const via = new Map<Cell, Cell>(); const q: Cell[] = [home];
    while (q.length) { let k = 0; for (let i = 1; i < q.length; i++) if (d.get(q[i])! < d.get(q[k])!) k = i; const c = q.splice(k, 1)[0]; if (c === goal) break;
      for (const n of [c + 1, c - 1, c + WIDE, c - WIDE]) { if (!H.has(n)) continue; const nd = d.get(c)! + (g[n] === 'w' && !lane.has(n) ? 6 : 1); if (nd < (d.get(n) ?? 1e9)) { if (!d.has(n)) q.push(n); d.set(n, nd); via.set(n, c); } } }
    for (let c: Cell | undefined = goal; c !== undefined; c = via.get(c)) lane.add(c); }
  const kept = trees.filter(([, c, k]) => (k && cellsApart(c, narrows) <= 3.4) || !(lane.has(c) || [home, landing, over].some((p) => cellsApart(c, p) <= 4)));
  const left = new Uint8Array(N); for (const [, c] of kept) { const u = c % WIDE, v = Math.floor(c / WIDE); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (u + a >= 0 && u + a < WIDE && v + b >= 0 && v + b < HIGH) left[(v + b) * WIDE + u + a]++; }
  for (let c = 0; c < N; c++) if (g[c] === 'w' && (left[c] < 3 || lane.has(c))) g[c] = '.';
  return { land, ground: run(g.join('')), places: pl, trees: kept, side: run(cells.map((c) => (H.has(c) ? 'h' : F.has(c) ? 'f' : '-')).join('')), flow: [...new Set(riv.slice(1).flatMap(([x, y], i) => { const [a, b] = riv[i]; const n = Math.ceil(Math.hypot(x - a, y - b) * 4) || 1; return Array.from({ length: n + 1 }, (_, k) => toCell(a + ((x - a) * k) / n, b + ((y - b) * k) / n)); }))] };
}
/** The map of each land comes from its own seed. Home has the world's. */
export const landSeed = (seed: number, land: LandId): number => (land === 'l0_0' ? seed : roll(seed, 'land', land, 0));
export const homeSurvey = (seed: number): Survey => surveyOf(generateMap(seed));
```

`src/game/land/wild.ts`:

```ts
import type { GenesisMap } from '../../types.ts';
import { apart2 } from '../core.ts';
import type { Survey } from '../types.ts';
import { toCell } from './survey.ts';

/** Scenery that says somebody lives here already. */
const TAME = new Set(['rowboat', 'jetty', 'crop', 'sheep', 'fenceL', 'fenceR', 'drystoneL', 'drystoneR', 'stump']);
/** The land as it is drawn: the map the survey measured, with nobody on it. Houses, stores and fires are things, drawn by their parts. */
export function wildMap(m: GenesisMap, s: Survey): GenesisMap {
  const kept = new Set(s.trees.map(([id]) => id)); const rooms = [s.places.home, s.places.landing, s.places.over].filter((c) => c !== undefined);
  return {
    ...m, sites: [{ ...m.sites[0], buildings: [], props: [] }], roads: [], bridges: [], fords: [], ferry: null, chests: [],
    trees: m.trees.filter((t) => kept.has(Number(t.id.slice(2)))),
    scatter: m.scatter.filter((p) => !TAME.has(p.kind) && rooms.every((c) => apart2(toCell(p.gx, p.gy), c) > 5)),
  };
}
```

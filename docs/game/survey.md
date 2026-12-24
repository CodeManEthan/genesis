# The survey

How the places and the start are found in a valley, and how the drawn map becomes the whole numbers the rules live by. It runs once for a land, on
the page, and its result is the first entry of the log. This is `src/game/land/survey.ts` as it was tried; lay it out more kindly, but keep what it answers.

The survey measures the map as `generateMap` gives it. It clears a little room and a lane for the cart, leaves those trees out of its list, and `wildMap` then draws the same land without them. Nothing is measured twice.

**Measured** on 200 valleys: every place was found and could be reached in all of them, except the tower, which has a ruin to stand on in 133. The far bank could never be reached
with the shallows and narrows shut. Both reaches joined the banks in all 200, after one valley in the first try did not and the code learned to cut wider.
It takes about a quarter of a second here, and comes to 27 KB. About 46 trees go for the room and the lanes, 6 of them for the house. A cart can reach both the landing and the narrows in all of them; without the lane it could not in 64 of 100. A tall tree always stands by the narrows, and the narrows are always 5 tiles or more along the river from the shallows. 800 more valleys kept all of this too.

| Place | How it is chosen |
| --- | --- |
| home | The map's first site, moved off the water |
| house, `Survey.house` and not one of the places | Three cells above home, else the nearest cell to the sides or further back where one fits. See below |
| camp | 5 to 11 tiles from home, on open ground with room for a cart and a fire, and the little obstacle between |
| landing, over | The home bank's cell nearest the door, and the far bank's nearest to that |
| narrows | 5 to 12 tiles along the river one way, with a tall tree within 2.4 tiles |
| shallows | 11 to 16 tiles the other way, 6 to 11 where the river ends sooner. 3 to 7 where the shallows are the obstacle |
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
| camp | 4.9 | 5.9 |
| shallows | 6.2 | 7.9 |
| thicket | 7.2 | 8.5 |
| water | 8.4 | 13.9 |
| bog | 10.6 | 18.5 |
| crag | 10.8 | 17.4 |
| over | 12.8 | 14.7 |
| tower | 13.0 | 20.9 |
| den | 14.7 | 21.0 |
| meadow | 17.1 | 24.4 |

## Room for the house

The first house is 48 x 24 pixels on the ground: the cell in the middle and the four beside it are its walls, and the cell on the lower left is before its door. The survey finds the place, because it can still make room. Under the house, two cells to its sides and three before its front there is no wood and no water, no tree stands there, and the lanes go round it. Where the obstacle reached under it, those cells are no longer part of the obstacle.
A house fits (`fitsHouse`) where it stands on no place and no thing, and where whoever could get from one cell to another before still can, on foot, with a cart and as a beast. **Measured** in 1,000 valleys: three cells above home in 999, one cell to the right in the last.
Surveys from before this name no house. A house begun there takes the first of the same cells that fits, with no room made for it.

**The edge.** The drawn land is 80 x 92 cells, exactly the survey. The two outermost rings are `#`, so the last cell anybody can stand on is two cells inside the drawn edge: 32 pixels at the sides, 16 above and below. No hand and no tap gets anybody past it (**measured** in 40 valleys, every seventh cell along it). Somebody on the uppermost cells is taller than those 16 pixels, so their head is over the edge.

## The start

Two people begin close together, one at home and one at the camp, with one little obstacle between them. Anybody can walk it with nothing built. No cart can cross it as it is.

| `gap.kind` | What lies between | Where it can be |
| --- | --- | --- |
| shallows | The river. The shallows come near, and the camp stands a little back from their far end | The far bank is near enough |
| wood | A belt of thick trees | Nearly everywhere |
| stones | A tumble of rocks | By an outcrop, or on moor |
| wet | A soggy hollow | By a lake or the river, in reeds or in wetland |

The survey tries all four and chooses evenly among those the valley really has. If it had none, it would lay a belt through what trees there are.

`gap.cells` are the obstacle. For the shallows they are every `:` cell. For the other three they are a belt of `;` cells, on the home bank like the camp. Walking there is at half pace, a cart cannot pass, and animals do not mind. The belt is about three cells deep. It starts on the way between the two and follows the ground of its kind out to both sides, until walking round takes at least 1.55 times as long as walking through. What counts as its kind is the middle, where people walk; the ends run through whatever grows there. No other place stands in it, and it never closes the cart's way from home to the landing or the narrows.

Trees in the belt stay, because they are the obstacle. From the camp to home a lane is cleared up to the obstacle on both sides, so once a way is opened through it a cart gets all the way. Where the camp is over the river, another runs from it to `over`, so the cart gets to the raft: in all 50 such valleys of 200 (**measured**).

| **Measured** on 200 valleys: middle / nine in ten / worst | Valleys | Tiles from home | Seconds on foot | Way round, times as long: least, middle | A cart can already go round |
| --- | --- | --- | --- | --- | --- |
| shallows | 50 | 10.1 / 10.8 / 11.0 | 5.5 / 6.0 / 6.5 | No way round | 0 |
| wood | 124 | 7.2 / 7.8 / 9.1 | 4.8 / 5.0 / 5.6 | 1.55, 1.64 | 70 |
| stones | 8 | 10.3 / 10.8 / 10.8 | 6.3 / 6.5 / 6.5 | 1.58, 1.65 | 3 |
| wet | 18 | 8.6 / 10.5 / 10.6 | 5.4 / 6.2 / 6.3 | 1.56, 1.66 | 8 |
| all | 200 | 7.5 / 10.5 / 11.0 | 4.9 / 5.9 / 6.5 | | 81 |

Wood is the most common because it is often the only one that fits. In 81 of the 150 valleys with a belt a cart at the camp can already get home the long way round.

Other lands are measured in the same way, each from its own seed, so they have a camp and a gap too, whether or not anybody uses them. 100 of them were tried, and all were good.

## The code

`src/game/land/survey.ts`:

```ts
/* The page's side: floats are welcome here, because what comes out is whole and goes in the log once. */
import { generateMap } from '../../gen.ts';
import type { GenesisMap, Vec2 } from '../../types.ts';
import { HIGH, WIDE, type Cell, type Ground, type LandId, type PlaceName, type Survey } from '../types.ts';
import { cost, newWorld, pickOf, roll, run } from '../core.ts';
import { about, doorOf, fitsHouse, spotsBy, wallsOf } from './house.ts';

const seg = (x: number, y: number, a: Vec2, b: Vec2) => {
  const vx = b[0] - a[0], vy = b[1] - a[1];
  const k = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1)));
  return { d: Math.hypot(x - a[0] - vx * k, y - a[1] - vy * k), k };
};
const inRing = (x: number, y: number, p: readonly Vec2[]) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1] || 1e-9) + p[i][0]) c = !c; return c; };
/** Tile space to a cell, and the middle of a cell in tile space. The land's u0 is -40 and v0 is -46. */
export const toCell = (gx: number, gy: number): Cell => { const u = Math.floor(gx - gy + 40), v = Math.floor(gx + gy + 46); return Math.max(0, Math.min(HIGH - 1, v)) * WIDE + Math.max(0, Math.min(WIDE - 1, u)); };
export const toTile = (c: Cell): Vec2 => { const u = (c % WIDE) + 0.5 - 40, v = Math.floor(c / WIDE) + 0.5 - 46; return [(v + u) / 2, (v - u) / 2]; };
const PLUS = [0, 1, -1, WIDE, -WIDE];
const cellsApart = (a: Cell, b: Cell) => Math.hypot((a % WIDE) - (b % WIDE), Math.floor(a / WIDE) - Math.floor(b / WIDE));
/** A start that could be: where the camp is, what lies between, and the ground with that laid on it. */
interface Start { kind: Survey['gap']['kind']; camp: Cell; cells: Cell[]; ground: Ground[]; shallows: Cell; good: number }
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
  const H = flood(home);
  const D = (a: Cell, b: Cell) => Math.hypot(mid[a][0] - mid[b][0], mid[a][1] - mid[b][1]);
  /* the landing: the home bank cell by the river nearest the door, and the bank straight over */
  const cells = Array.from({ length: N }, (_, c) => c);
  const bank = (s: Set<Cell>) => [...s].filter((c) => R[c].d < m.riverWidth + 1.4 && R[c].d > m.riverWidth + 0.35);
  const F0 = cells.filter((c) => !H.has(c) && g[c] !== '~' && g[c] !== '#'); let F = new Set<Cell>(); for (const c of F0) if (!F.has(c)) { const s = flood(c); if (s.size > F.size) F = s; }
  const hb = bank(H), fb = bank(F); const best = (l: Cell[], f: (c: Cell) => number) => { let a = l[0], n = Infinity; for (const c of l) { const k = f(c); if (k < n - 1e-9) { a = c; n = k; } } return a; };
  const landing = best(hb, (c) => D(c, home)); const over = best(fb, (c) => D(c, landing)); const s0 = R[landing].s; const total = len[len.length - 1];
  const at = (s: number) => best(hb, (c) => Math.abs(R[c].s - s) + R[c].d * 0.05);
  const tallNear = (c: Cell) => trees.some(([, t, k]) => k && H.has(t) && D(t, c) < 2.4);
  /* narrows 5 to 12 tiles one way with a tall tree to hand, shallows 11 to 16 the other, nearer if there is no room: whichever way round fits */
  const room = (sg: number, a: number) => { const s = s0 + sg * a; return s > 3 && s < total - 3; };
  const nar = (sg: number) => { for (let a = 5; a <= 12; a += 0.5) if (room(sg, a) && Math.abs(R[at(s0 + sg * a)].s - s0 - sg * a) < 1 && tallNear(at(s0 + sg * a))) return a; return 0; };
  const sha = (sg: number) => { for (let a = 11; a <= 16; a += 0.5) if (room(sg, a) && Math.abs(R[at(s0 + sg * a)].s - s0 - sg * a) < 1) return a; for (let a = 11; a >= 6; a -= 0.5) if (room(sg, a)) return a; return 0; };
  let sg = m.seed & 1 ? 1 : -1; if (!nar(sg) || !sha(-sg)) sg = -sg; const na = nar(sg) || 7, sa = sha(-sg) || 8;
  const narrows = at(s0 + sg * na), farShallows = at(s0 - sg * sa);
  const raw = g.slice();
  /* cut both reaches, look whether they join the banks, and cut wider if they do not */
  const cut = (shallows: Cell): Ground[] => {
    let o = raw.slice();
    const joins = (x: Ground) => { const ok = (c: Cell) => o[c] !== '~' && o[c] !== '#' && (o[c] === x || (o[c] !== ':' && o[c] !== '=')); const s = new Set([home]); const q = [home]; while (q.length) { const c = q.pop()!; for (const n of [c + 1, c - 1, c + WIDE, c - WIDE]) if (!s.has(n) && ok(n)) { s.add(n); q.push(n); } } return s.has(over); };
    for (let wide = 1.5; wide < 4; wide += 0.5) {
      o = raw.slice();
      for (let c = 0; c < N; c++) if (o[c] === '~' && R[c].d < m.riverWidth + 0.4) { if (Math.abs(R[c].s - R[shallows].s) < wide) o[c] = ':'; else if (Math.abs(R[c].s - R[narrows].s) < wide) o[c] = R[c].d < m.riverWidth * 0.68 ? '=' : '.'; }
      if (joins(':') && joins('=')) break;
    }
    return o;
  };
  /* the start. The game's own rule says how long a walk is, on any ground tried here */
  const side = run(cells.map((c) => (H.has(c) ? 'h' : F.has(c) ? 'f' : '-')).join(''));
  const worldOf = (o: Ground[]) => { const w = newWorld(m.seed); w.lands.l0_0 = { id: 'l0_0', felled: [], stamp: 0, due: -1, turn: 0, survey: { land: 'l0_0', ground: run(o.join('')), places: { home }, trees: [], side, gap: { kind: 'wood', cells: [] }, flow: [] } }; return w; };
  const shutAt = (o: Ground[], l: Cell[]) => { const x = o.slice(); for (const c of l) x[c] = '#'; return x; };
  const roomy = (c: Cell) => { const u = c % WIDE, v = Math.floor(c / WIDE); if (u < 6 || v < 6 || u >= WIDE - 6 || v >= HIGH - 6) return false; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (raw[c + a * WIDE + b] === '~') return false; return true; };
  const ground0 = cut(farShallows);
  /* over the river: the shallows come near, and the camp stands a little back from their far end */
  const overRiver = (): Start | null => {
    let b: Start | null = null; const l = [...F].filter((c) => D(c, home) >= 5.2 && D(c, home) <= 11 && D(c, over) >= 2 && roomy(c));
    for (let a = 3; a <= 7; a += 0.5) {
      if (!room(-sg, a)) continue; const sh = at(s0 - sg * a); if (Math.abs(R[sh].s - s0 + sg * a) >= 1) continue;
      const o = cut(sh); const ford = cells.filter((c) => o[c] === ':'); const near = l.filter((c) => ford.some((f) => D(f, c) <= 3)); if (!near.length) continue;
      const w = worldOf(o); const far = (c: Cell) => cost(w, 'l0_0', c, home); const c = best(near, far); const good = -far(c);
      if (!b || good > b.good) b = { kind: 'shallows', camp: c, cells: ford, ground: o, shallows: sh, good };
    }
    return b;
  };
  /* on this bank: how much of each kind of ground a cell already is, from 0 to 1 */
  const rocks = m.scatter.filter((p) => p.kind === 'rock').map((p) => toCell(p.gx, p.gy)), reeds = m.scatter.filter((p) => p.kind === 'reeds').map((p) => toCell(p.gx, p.gy));
  const biome = (c: Cell) => { const u = (c % WIDE) + 0.5 - 40, v = Math.floor(c / WIDE) + 0.5 - 46; return m.chunks.find((k) => u >= k.u0 && u < k.u1 && v >= k.v0 && v < k.v1)?.biome; };
  const lakeside = (c: Cell) => m.lakes.some((l) => l.pts.some((p) => Math.hypot(p[0] - mid[c][0], p[1] - mid[c][1]) < 2.5));
  const NATURE: Record<'wood' | 'stones' | 'wet', (c: Cell) => number> = {
    wood: (c) => Math.min(1, wood[c] / 3),
    stones: (c) => (m.outcrops.some((o) => cellsApart(toCell(o.gx, o.gy), c) <= o.radius + 1) ? 1 : (biome(c) === 'moor' ? 0.5 : 0) + (rocks.some((r) => cellsApart(r, c) <= 1.5) ? 0.5 : 0)),
    wet: (c) => (lakeside(c) || biome(c) === 'wetland' ? 1 : (R[c].d < m.riverWidth + 3 ? 0.7 : 0) + (reeds.some((r) => cellsApart(r, c) <= 1.5) ? 0.4 : 0)),
  };
  const ways = worldOf(ground0); const plain = (c: Cell) => cost(ways, 'l0_0', c, home); const quick = [landing, narrows].map(plain);
  const camps = [...H].filter((c) => D(c, home) >= 6 && D(c, home) <= 10.8 && (c % WIDE) % 2 === 0 && Math.floor(c / WIDE) % 2 === 0 && roomy(c) && ground0[c] !== '=' && [landing, narrows, farShallows].every((p) => cellsApart(c, p) > 5) && plain(c) < 14000);
  const keepOff = (c: Cell, r: number, camp: Cell) => cellsApart(c, home) < r || cellsApart(c, camp) < r || [landing, narrows, farShallows].some((p) => cellsApart(c, p) < 3);
  /* a belt: from a spot on the way, a third, a half or two thirds along, out to both sides, by whatever ground of its kind is there, bent a little round the camp, three cells deep */
  const belt = (camp: Cell, share: number, long: number, nat: Float64Array): Cell[] => {
    const hu = home % WIDE, hv = Math.floor(home / WIDE), du = (camp % WIDE) - hu, dv = Math.floor(camp / WIDE) - hv, l = Math.hypot(du, dv), x = du / l, y = dv / l;
    const spot = (along: number, out: number) => { const u = Math.round(hu + x * along - y * out), v = Math.round(hv + y * along + x * out); return u < 3 || v < 3 || u >= WIDE - 3 || v >= HIGH - 3 ? -1 : v * WIDE + u; };
    const fits = (c: Cell) => c >= 0 && H.has(c) && !keepOff(c, 4.4, camp); const line = new Set<Cell>(); let from = spot(l * share, 0); if (!fits(from)) return [];
    const middle = from;
    for (const hand of [1, -1]) { from = middle; for (let out = 3; out < long + 3; out += 3) {
      const k = Math.min(out, long); const goal = spot(l * share + (k * k) / (long * 2.2), hand * k); if (!fits(goal)) break;
      const d = new Map<Cell, number>([[from, 0]]), via = new Map<Cell, Cell>(), q = [from];
      while (q.length) { let i = 0; for (let j = 1; j < q.length; j++) if (d.get(q[j])! < d.get(q[i])!) i = j; const c = q.splice(i, 1)[0]; if (c === goal) break;
        for (const n of [c + 1, c - 1, c + WIDE, c - WIDE]) { if (!fits(n) || cellsApart(n, goal) > 7) continue; const nd = d.get(c)! + 1.5 - nat[n]; if (nd < (d.get(n) ?? 1e9)) { if (!d.has(n)) q.push(n); d.set(n, nd); via.set(n, c); } } }
      if (!d.has(goal)) break; for (let c: Cell | undefined = goal; c !== undefined; c = via.get(c)) line.add(c); from = goal;
    } }
    const out = new Set<Cell>(); for (const c of line) for (const e of PLUS) if (H.has(c + e) && raw[c + e] !== '#' && !keepOff(c + e, 3.4, camp)) out.add(c + e);
    return [...out].sort((a, b) => a - b);
  };
  /* what counts is the stretch people walk through: the wings may be whatever grows there */
  const spotOn = (camp: Cell, share: number) => { const u = Math.round((home % WIDE) * (1 - share) + (camp % WIDE) * share), v = Math.round(Math.floor(home / WIDE) * (1 - share) + Math.floor(camp / WIDE) * share); return v * WIDE + u; };
  const onBank = (kind: 'wood' | 'stones' | 'wet', least: number, times: number): Start | null => {
    const nat = new Float64Array(N); for (const c of H) if (D(c, home) < 16) nat[c] = NATURE[kind](c);
    const about = [...H].filter((c) => D(c, home) < 12); const mean = (l: Cell[], at: Cell) => { let k = 0, n = 0; for (const c of l) if (cellsApart(c, at) <= 5) { k++; n += nat[c]; } return n / (k || 1); };
    const near = (q: { c: Cell; n: number }) => q.n - D(q.c, home) * 0.06; // the nearer of two that are as good
    const first = camps.flatMap((c) => [0.35, 0.5, 0.65].map((share) => ({ c, share, at: spotOn(c, share) }))).filter((q) => H.has(q.at) && !keepOff(q.at, 4.4, q.c)).map((q) => ({ ...q, n: mean(about, q.at) })).filter((q) => q.n >= least * 0.7).sort((a, b) => near(b) - near(a) || a.c - b.c || a.share - b.share).slice(0, 24);
    let b: Start | null = null; let found = 0;
    for (const { c, share, at } of first) { if (found === 4) break; let last = 0; for (const long of [7, 9, 11, 13, 15]) {
      const l = belt(c, share, long, nat); const n = mean(l, at); if (l.length < 12 || n < least) continue;
      const o = ground0.slice(); for (const x of l) o[x] = ';';
      const w = worldOf(o), walk = cost(w, 'l0_0', c, home); if (walk > 16000) break;
      const s = worldOf(shutAt(o, l)); const round = cost(s, 'l0_0', c, home); if (round < walk * times) { if (round < last * 1.02) break; last = round; continue; }
      if ([landing, narrows].some((p, i) => cost(s, 'l0_0', p, home) > quick[i] * 1.35 + 300)) break;
      found++; const good = near({ c, n }); if (!b || good > b.good) b = { kind, camp: c, cells: l, ground: o, shallows: farShallows, good };
      break;
    } }
    return b;
  };
  const could: Start[] = []; const river = overRiver();  if (river && river.good >= -16000) could.push(river);
  for (const [k, least] of [['wood', 0.6], ['stones', 0.5], ['wet', 0.55]] as const) { const s = onBank(k, least, 1.55); if (s) could.push(s); }
  if (!could.length) { const s = onBank('wood', 0, 1.55) ?? onBank('wood', 0, 1.2) ?? river; if (s) could.push(s); }
  const start: Start = could[pickOf(m.seed, 'start', 'gap', 0, could.length)];
  const { camp, shallows } = start; let gapped = new Set(start.cells); for (let c = 0; c < N; c++) g[c] = start.ground[c];
  /* the rest */
  const pl: Partial<Record<PlaceName, Cell>> = { home, landing, over, narrows, shallows, camp };
  const far = (c: Cell) => D(c, over), hd = (c: Cell) => D(c, home); const inb = (c: Cell) => { const u = c % WIDE, v = Math.floor(c / WIDE); return u > 6 && v > 6 && u < WIDE - 7 && v < HIGH - 7; };
  const step = (l: Cell[]) => l.filter((c) => inb(c) && (c % WIDE) % 2 === 0 && Math.floor(c / WIDE) % 2 === 0);
  const taken: Cell[] = [camp]; const off = (l: Iterable<Cell>) => [...l].filter((c) => !gapped.has(c)); // no place stands in the obstacle
  const free = (c: Cell) => taken.every((t) => D(c, t) > 5);
  const put = (n: PlaceName, l: Cell[], f: (c: Cell) => number) => { const ok = l.filter(free); if (!ok.length) return; const c = best(ok, f); pl[n] = c; taken.push(c); };
  const Hs = step(off(H)), Fs = step([...F]);
  for (const [lo, hi] of [[9, 18], [7, 24]]) if (pl.thicket === undefined) put('thicket', Hs.filter((c) => hd(c) >= lo && hd(c) <= hi), (c) => -near2(mid[c], 2.5));
  put('den', Fs.filter((c) => far(c) >= 11 && far(c) <= 30), (c) => -near2(mid[c], 4));
  const oc = m.outcrops.map((o) => toCell(o.gx, o.gy)); const rock = (s: Set<Cell>) => oc.filter((c) => s.has(c) || cells.some((d) => s.has(d) && D(c, d) < 2)).map((c) => best(off(s), (d) => D(c, d)));
  const cr = rock(F).length ? rock(F) : rock(H); if (cr.length) { pl.crag = best(cr, (c) => (F.has(c) ? far(c) : hd(c))); taken.push(pl.crag); }
  const wet = (c: Cell) => m.chunks.some((k) => { const u = (c % WIDE) + 0.5 - 40, v = Math.floor(c / WIDE) + 0.5 - 46; return k.biome === 'wetland' && u >= k.u0 && u < k.u1 && v >= k.v0 && v < k.v1; });
  put('bog', Fs.filter((c) => far(c) >= 10 && wet(c)), far); if (pl.bog === undefined) put('bog', Fs.filter((c) => far(c) >= 10 && R[c].d < 6), far); 
  if (m.lakes.length) { const shore = off([...H, ...F]).filter((c) => m.lakes.some((l) => l.pts.some((p) => Math.hypot(p[0] - mid[c][0], p[1] - mid[c][1]) < 1.2))); if (shore.length) { pl.water = best(shore, hd); taken.push(pl.water); } }
  if (pl.water === undefined) { const b = hb.filter((c) => { const a = Math.abs(R[c].s - s0); return a >= 18 && a <= 30; }); const l = b.length ? b : hb.filter((c) => Math.abs(R[c].s - s0) > 12); if (l.length) { pl.water = l[0]; taken.push(l[0]); } }
  if (m.ruins?.length) { const c = toCell(m.ruins[0].gx, m.ruins[0].gy); pl.tower = !gapped.has(c) && (H.has(c) || F.has(c)) ? c : best(off([...H, ...F]), (d) => D(c, d)); taken.push(pl.tower); }
  const sites = m.sites.slice(1).map((s) => toCell(s.gx, s.gy)).filter((c) => F.has(c) && far(c) >= 14 && inb(c) && free(c)); if (sites.length) { pl.meadow = best(sites, (c) => -far(c)); taken.push(pl.meadow); } else for (const lo of [18, 12]) if (pl.meadow === undefined) put('meadow', Fs.filter((c) => far(c) >= lo), (c) => near2(mid[c], 3));
  for (const c of [home, landing, over, camp, pl.meadow, pl.den, pl.thicket, pl.bog, pl.crag, pl.tower, pl.water]) if (c !== undefined) for (const d of [c, c + 1, c - 1, c + WIDE, c - WIDE]) if (g[d] === 'w') g[d] = '.';
  /* room to stand at the door, at the camp and at both landings, a lane the cart can take to the water, and one from the camp: to the door, whole once the obstacle is dealt with, and over the river to the raft's far end.
   * Trees standing there are not in the survey, and `wildMap` leaves them out of the picture. Trees in the obstacle stay: they are the obstacle */
  let kept = trees; let house: Cell | undefined; const base = g.slice(), whole = gapped;
  /* the first house goes in with them: its walls are shut, so the lanes go round it. No wood stands under it, close by it or before its front, no water is there, and the obstacle gives up what lies under it */
  const layOut = (at: Cell | null): boolean => {
    const walls = new Set(at === null ? [] : wallsOf(at)), room = at === null ? [] : about(at, 2, 2, 3), yard = new Set(at === null ? [] : about(at, 3, 2, 3)); for (let c = 0; c < N; c++) g[c] = base[c];
    if (at !== null && (room.some((c) => !H.has(c) || '~#:='.includes(g[c])) || Object.values(pl).some((c) => walls.has(c) || c === doorOf(at)))) return false;
    gapped = new Set([...whole].filter((c) => !walls.has(c) && !(at !== null && c === doorOf(at)))); for (const c of room) if (!gapped.has(c)) g[c] = '.';
    const lane = new Set<Cell>();
    for (const [from, goal] of [[home, landing], [home, narrows], [home, camp], ...(start.kind === 'shallows' ? [[camp, over]] : [])]) { const d = new Map<Cell, number>([[from, 0]]); const via = new Map<Cell, Cell>(); const q: Cell[] = [from];
      while (q.length) { let k = 0; for (let i = 1; i < q.length; i++) if (d.get(q[i])! < d.get(q[k])!) k = i; const c = q.splice(k, 1)[0]; if (c === goal) break;
        for (const n of [c + 1, c - 1, c + WIDE, c - WIDE]) { if (walls.has(n) || (gapped.has(n) ? goal !== camp : from === camp ? !F.has(n) : !H.has(n) && !(goal === camp && F.has(n)))) continue; const nd = d.get(c)! + (g[n] === 'w' && !lane.has(n) ? 6 : gapped.has(n) ? 2 : 1); if (nd < (d.get(n) ?? 1e9)) { if (!d.has(n)) q.push(n); d.set(n, nd); via.set(n, c); } } }
      for (let c: Cell | undefined = goal; c !== undefined; c = via.get(c)) lane.add(c); }
    kept = trees.filter(([, c, k]) => !yard.has(c) && ((gapped.has(c) && g[c] === ';') || (k && cellsApart(c, narrows) <= 3.4) || !(lane.has(c) || [home, landing, over, camp].some((p) => cellsApart(c, p) <= 4))));
    const left = new Uint8Array(N); for (const [, c] of kept) { const u = c % WIDE, v = Math.floor(c / WIDE); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (u + a >= 0 && u + a < WIDE && v + b >= 0 && v + b < HIGH) left[(v + b) * WIDE + u + a]++; }
    for (let c = 0; c < N; c++) if (g[c] === 'w' && (left[c] < 3 || lane.has(c))) g[c] = '.';
    if (at === null) return true; const w = worldOf(g); Object.assign(w.lands.l0_0.survey.places, pl); return fitsHouse(w, 'l0_0', at);
  };
  house = spotsBy(home).find(layOut); if (house === undefined) layOut(null);
  return { land, ground: run(g.join('')), places: pl, trees: kept, side, gap: { kind: start.kind, cells: start.cells.filter((c) => gapped.has(c)) }, ...(house === undefined ? {} : { house }), flow: [...new Set(riv.slice(1).flatMap(([x, y], i) => { const [a, b] = riv[i]; const n = Math.ceil(Math.hypot(x - a, y - b) * 4) || 1; return Array.from({ length: n + 1 }, (_, k) => toCell(a + ((x - a) * k) / n, b + ((y - b) * k) / n)); }))] };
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
  const kept = new Set(s.trees.map(([id]) => id)); const rooms = [s.places.home, s.places.landing, s.places.over, s.places.camp, s.house].filter((c) => c !== undefined);
  return {
    ...m, sites: [{ ...m.sites[0], buildings: [], props: [] }], roads: [], bridges: [], fords: [], ferry: null, chests: [],
    trees: m.trees.filter((t) => kept.has(Number(t.id.slice(2)))),
    scatter: m.scatter.filter((p) => !TAME.has(p.kind) && rooms.every((c) => apart2(toCell(p.gx, p.gy), c) > 5)),
  };
}
```

`src/game/land/house.ts`:

```ts
/* Where the first house stands, and which cells are its walls. Whole numbers and the ground alone: the survey asks as well as the rules. */
import { HIGH, WIDE, type Cell, type LandId, type Thing, type World } from '../types.ts';
import { apart2, openAt, sideOf, thingsOf } from '../core.ts';

/** The walls as they are drawn: 48 x 24 pixels on the ground are the middle cell and the four beside it. The door is on the lower left. */
export const wallsOf = (at: Cell): Cell[] => [at, at + 1, at - 1, at + WIDE, at - WIDE];
export const doorOf = (at: Cell): Cell => at + WIDE - 1;
/** What lies about it: `out` cells to each side, from `up` above to `low` below. */
export function about(at: Cell, out: number, up: number, low: number): Cell[] { const l: Cell[] = []; for (let v = -up; v <= low; v++) for (let u = -out; u <= out; u++) l.push(at + v * WIDE + u); return l; }
/** Right above home, else a step to one side or further back. Never below: it would hide the store. */
const SPOTS = [[0, -3], [1, -3], [-1, -3], [2, -3], [-2, -3], [0, -4], [1, -4], [-1, -4], [3, -3], [-3, -3], [2, -4], [-2, -4], [0, -5], [4, -3], [-4, -3]] as const;
export const spotsBy = (home: Cell): Cell[] => SPOTS.map(([u, v]) => home + v * WIDE + u).filter((c) => { const u = c % WIDE; const v = Math.floor(c / WIDE); return Math.abs(u - (home % WIDE)) < 5 && u > 4 && v > 4 && u < WIDE - 5 && v < HIGH - 5; });

/** Can a house stand here? On open ground of one bank, on no place and no thing, and whoever could get from one cell to another before still can, on foot, with a cart and as a beast. */
/** Can everybody who stands beside the walls get to everybody else there without going further off? Mostly so, and then a house cuts nobody off, and the land need not be walked through. */
function roundabout(w: World, land: LandId, ring: readonly Cell[], mode: 'foot' | 'cart' | 'beast', { shut, free }: Laid): boolean {
  const open = ring.filter((c) => !shut.has(c) && (free.has(c) || openAt(w, land, c, mode))); if (!open.length) return true; const got = new Set([open[0]]); for (const c of got) { const u = c % WIDE; for (const d of [u < WIDE - 1 ? 1 : 0, u ? -1 : 0, WIDE, -WIDE]) if (d && open.includes(c + d)) got.add(c + d); } return got.size === open.length;
}
/** A plan over the land: what stands then, cells that will be shut since a fence is marked there, and those that are open again. */
interface Laid { shut: ReadonlySet<Cell>; free: ReadonlySet<Cell>; things?: readonly Thing[] }
const BARE: Laid = { shut: new Set(), free: new Set() };
export function fitsHouse(w: World, land: LandId, at: Cell, laid: Laid = BARE): boolean {
  const { shut: soon, free } = laid; const open = (c: Cell, mode: 'foot' | 'cart' | 'beast' = 'foot'): boolean => free.has(c) || openAt(w, land, c, mode) > 0; const walls = wallsOf(at); const door = doorOf(at); const all = [...walls, door]; if (all.some((c) => soon.has(c))) return false; const { places } = w.lands[land].survey; const side = sideOf(w, land, at);
  if (all.some((c) => !open(c) || sideOf(w, land, c) !== side) || !open(door, 'cart') || Object.values(places).some((c) => all.includes(c))) return false;
  if ((laid.things ?? thingsOf(w, land)).some((x) => all.includes(x.at) || x.shut?.some((c) => all.includes(c)) || x.bars?.some((c) => all.includes(c)) || x.way?.cells.some((c) => walls.includes(c)) || (x.beds && apart2(x.at, at) <= 25))) return false;
  const ring = about(at, 2, 2, 2).filter((c) => !walls.includes(c));
  for (const mode of ['foot', 'cart', 'beast'] as const) {
    const parts = (shut: readonly Cell[]): Map<Cell, number> => { // the cells round it, and which of them belong together
      const seen = new Uint8Array(WIDE * HIGH); for (const c of soon) seen[c] = 1; for (const c of shut) seen[c] = 1; const of = new Map<Cell, number>(); let n = 0;
      for (const from of ring) { if (seen[from] || !open(from, mode)) continue; n++; const q = [from]; seen[from] = 1; while (q.length) { const c = q.pop()!; if (ring.includes(c)) of.set(c, n); const u = c % WIDE; for (const d of [u < WIDE - 1 ? 1 : 0, u ? -1 : 0, WIDE, -WIDE]) if (d && !seen[c + d] && open(c + d, mode)) { seen[c + d] = 1; q.push(c + d); } } }
      return of;
    };
    if (roundabout(w, land, ring, mode, laid)) continue; const before = parts([]); const after = parts(walls); const now = new Map<number, number>(); for (const [c, n] of before) { const m = after.get(c)!; if ((now.get(n) ?? m) !== m) return false; now.set(n, m); }
  }
  return true;
}
/** The survey's own place for it, else the first by home that fits: a survey from before it had one names none. Null when nowhere does. */
export function houseSpot(w: World, land: LandId): Cell | null { const { house, places } = w.lands[land].survey; return [...(house === undefined ? [] : [house]), ...spotsBy(places.home!)].find((c) => fitsHouse(w, land, c)) ?? null; }
```

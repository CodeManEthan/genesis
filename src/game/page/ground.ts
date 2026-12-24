/* Cells, world pixels and taps. A cell is 16 x 8 pixels, a grain is a 4096th of one; the rules know neither pixels nor tiles. */
import type { GenesisMap } from '../../types.ts';
import { HEAD, apart2, field, fills, modeOf, openAt, placeOf, ranked, reach, sideOf, stand, thingsOf, whereIs, type Mode } from '../core.ts';
import { offers } from '../offers.ts';
import { whereAt } from '../parts/deer/rules.ts';
import { CELL, HIGH, WIDE, type Cell, type LandId, type Person, type Thing, type World } from '../types.ts';

export type Px = [x: number, y: number];
export const CW = 16; export const CH = 8;
/** Grains to world pixels, and a cell's middle. */
export const pxOf = (u: number, v: number): Px => [(u / CELL - WIDE / 2) * CW, (v / CELL - HIGH / 2) * CH];
export const cellPx = (c: Cell): Px => [((c % WIDE) + 0.5 - WIDE / 2) * CW, (Math.floor(c / WIDE) + 0.5 - HIGH / 2) * CH];
/** Where a thing is seen: a cart by whoever pulls it, a deer where it has walked to. */
export const standsAt = (w: World, x: Thing): Px => { if (x.kind !== 'deer/deer') return cellPx(whereIs(w, x)); const q = whereAt(w, x); const a = cellPx(q.from); const b = cellPx(q.to); return [a[0] + (b[0] - a[0]) * q.f, a[1] + (b[1] - a[1]) * q.f]; };
export const cellAt = (x: number, y: number): Cell => {
  const u = Math.floor(x / CW + WIDE / 2), v = Math.floor(y / CH + HIGH / 2);
  return Math.max(0, Math.min(HIGH - 1, v)) * WIDE + Math.max(0, Math.min(WIDE - 1, u));
};
export const tileOf = (x: number, y: number): { gx: number; gy: number } => ({ gx: x / 32 + y / 16, gy: y / 16 - x / 32 });
export const pxOfTile = (gx: number, gy: number): Px => [(gx - gy) * 16, (gx + gy) * 8];
/** How far apart two points of the screen are on the ground, in cells. */
export const cellsBetween = (a: Px, b: Px): number => Math.hypot((a[0] - b[0]) / CW, (a[1] - b[1]) / CH);

/** The heading, 1 to 16, that goes nearest a direction on the screen: x right, y down. The same sum as `maskToward` in `play.ts`. */
export function headToward(x: number, y: number): number {
  let best = 1; let bd = -Infinity;
  HEAD.forEach(([u, v], i) => { const d = (u * x + v * 0.5 * y) / Math.sqrt(u * u + v * v * 0.25); if (d > bd) { bd = d; best = i + 1; } });
  return best;
}

/** The point of the river's middle nearest a cell, in tile space, and on which side of it the cell is: 1 or -1. */
export function midRiver(map: Readonly<GenesisMap>, c: Cell): { gx: number; gy: number; side: 1 | -1; k: number } {
  const [x, y] = cellPx(c); const { gx: px, gy: py } = tileOf(x, y); const r = map.river; let bd = Infinity; let out: { gx: number; gy: number; side: 1 | -1; k: number } = { gx: px, gy: py, side: 1, k: 0 };
  for (let i = 0; i + 1 < r.length; i++) {
    const [ax, ay] = r[i]; const dx = r[i + 1][0] - ax, dy = r[i + 1][1] - ay; const k = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    const gx = ax + dx * k, gy = ay + dy * k; const d = Math.hypot(px - gx, py - gy);
    if (d < bd) { bd = d; out = { gx, gy, side: dx * (py - ay) - dy * (px - ax) >= 0 ? 1 : -1, k: i + k }; }
  }
  return out;
}

const NB = [1, -1, WIDE, -WIDE, WIDE + 1, WIDE - 1, 1 - WIDE, -1 - WIDE];
/** Where somebody is, in world pixels, between two cells of a walk as well. In the ranks of a squad: their place in it. */
export function spotOf(w: World, p: Person): Px {
  const s = p.plan?.steps[0]; if ((p.squad && ranked(w, p)) || !p.plan || s?.do !== 'go' || p.mask) return p.squad && ranked(w, p) ? cellPx(placeOf(w, p)) : pxOf(p.u, p.v);
  const mode = modeOf(p); const c = placeOf(w, p); const to = stand(w, p.land, s.to, mode); const from = stand(w, p.land, p.plan.start, mode); const f = field(w, p.land, to, from, mode); const at = cellPx(c);
  let n = c; const cu = c % WIDE; for (const d of NB) { const x = c + d; if (x < 0 || x >= WIDE * HIGH || Math.abs((x % WIDE) - cu) > 1) continue; if (f[x] < f[n]) n = x; }
  if (n === c || f[from] >= 0x3fffffff) return at;
  const k = Math.max(0, Math.min(1, (p.plan.gone - (f[from] - f[c])) / (f[c] - f[n]))); const b = cellPx(n); return [at[0] + (b[0] - at[0]) * k, at[1] + (b[1] - at[1]) * k];
}

/** What a tap on the ground asks for: a cell to walk to, and why it is not the one that was tapped, if it is not. */
export type Why = 'shallows' | 'far' | 'cart' | 'deep' | 'edge' | 'boar';
export interface Go { to: Cell; why?: Why; by?: Cell[] }
/** `by`: the places to go by before, when the straight way leads over the boar's ground and there is one round it, or through the shallows with full arms and there is a log. */
export function tapGo(w: World, p: Person, c: Cell): Go {
  const go = reaches(w, p, c); const mode = modeOf(p); const at = stand(w, p.land, placeOf(w, p), mode); const legs = [...(go.by ?? []), go.to]; const parts = legs.map((q, i) => offers.boar.round(w, p.land, i ? legs[i - 1] : at, q, mode)); const way = parts.flatMap((x) => x ?? []);
  const wet = way.length > legs.length && fills(p.load) > 1 && !dryBy(w, p.land, at, way, mode); return parts.includes(null) || wet ? { ...go, why: go.why ?? 'boar' } : way.length > 1 ? { ...go, by: way.slice(0, -1) } : go;
}
const dryBy = (w: World, land: LandId, from: Cell, way: readonly Cell[], mode: Mode): boolean => way.every((q, i) => nearEnd(w, land, i ? way[i - 1] : from, q, mode) === null);
function reaches(w: World, p: Person, c: Cell): Go {
  const letter = letterAt(w, p.land, c); const go = besideFire(w, p, goTo(w, p, c)); if (go.why || go.to === c) return go; const wet = (q: Cell): boolean => '~='.includes(letterAt(w, p.land, q)); const river = (): boolean => [-2, -1, 0, 1, 2].some((v) => [-2, -1, 0, 1, 2].some((u) => wet(c + v * WIDE + u)));
  return openAt(w, p.land, c) ? go : letter === '#' ? { ...go, why: river() ? 'deep' : 'edge' } : wet(c) ? { ...go, why: 'deep' } : go; // the river goes on past the last cell anybody can stand on
}
/** Sent to a fire they stop beside it, on the side they come from, and not in the flames. */
function besideFire(w: World, p: Person, go: Go): Go {
  if (!thingsOf(w, p.land, 'hands/fire').some((x) => x.at === go.to)) return go; const at = placeOf(w, p); let best = go.to; let bd = Infinity;
  for (const d of [2, -2, 2 * WIDE, -2 * WIDE]) { const c = go.to + d; const far = apart2(c, at); if (far < bd && openAt(w, p.land, c, modeOf(p)) && sideOf(w, p.land, c) === sideOf(w, p.land, go.to) && reach(w, p.land, at, c, modeOf(p))) { best = c; bd = far; } }
  return { ...go, to: best };
}
function goTo(w: World, p: Person, c: Cell): Go {
  const mode: Mode = modeOf(p); const at = placeOf(w, p); const to = stand(w, p.land, c, mode);
  if (openAt(w, p.land, to, mode) && reach(w, p.land, at, to, mode)) {
    const heavy = fills(p.load) > 1; if (!heavy || (sideOf(w, p.land, to) === sideOf(w, p.land, at) && isShallow(w, p.land, at))) return { to }; // half of the pale water counts as their own bank: a tap on it would lead in, and what is in the arms is gone
    const end = nearEnd(w, p.land, at, to, mode); if (end === null) return { to };
    const by = mode === 'foot' ? offers.river.by(w, p.land, at, to)?.map((q) => stand(w, p.land, q, mode)) : null; return by?.length && dryBy(w, p.land, at, [...by, to], mode) ? { to, by } : { to: end, why: 'shallows' };
  }
  let best = at; let bd = Infinity; const side = sideOf(w, p.land, at); // the nearest that can be reached on their own bank
  for (let x = 0; x < WIDE * HIGH; x++) { const d = apart2(x, c); if (d < bd && openAt(w, p.land, x, mode) && sideOf(w, p.land, x) === side && reach(w, p.land, at, x, mode)) { bd = d; best = x; } }
  return { to: best, why: mode === 'cart' && reach(w, p.land, at, stand(w, p.land, c)) ? 'cart' : 'far' };
}
/** The last dry cell before the way goes into the shallows, or null when it crosses dry. */
function nearEnd(w: World, land: LandId, from: Cell, to: Cell, mode: Mode): Cell | null {
  const f = field(w, land, to, from, mode); let c = from;
  for (let i = 0; i < 400 && c !== to; i++) {
    let n = c; const cu = c % WIDE; for (const d of NB) { const x = c + d; if (x < 0 || x >= WIDE * HIGH || Math.abs((x % WIDE) - cu) > 1) continue; if (f[x] < f[n]) n = x; }
    if (n === c) return null; if (isShallow(w, land, n)) return c; c = n;
  }
  return null;
}
const grounds = new WeakMap<object, string>();
/** The letter of a cell of the survey: ':' is the shallows. */
export function letterAt(w: World, land: LandId, c: Cell): string {
  const s = w.lands[land].survey; let g = grounds.get(s); if (!g) { g = s.ground.replace(/(\d{1,4})(\D)/g, (_, n, x) => x.repeat(Number(n))); grounds.set(s, g); } return g[c] ?? '#';
}
/** In the shallows, and not on something that goes over them. */
export const isShallow = (w: World, land: LandId, c: Cell): boolean => letterAt(w, land, c) === ':' && openAt(w, land, c) <= 70;

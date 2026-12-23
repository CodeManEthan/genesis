import type { PersonState } from '../../../art-people.ts';
import { apart2, gridOf, openAt, thingsOf } from '../../core.ts';
import { WIDE, type Cell, type Good, type LandId, type Person, type Thing, type ThingId, type Town, type World } from '../../types.ts';
import { cellPx, pxOfTile } from '../../page/ground.ts';
import type { Painter, Shift, Stamp, View } from '../../page/types.ts';
import { PIECES, heldOf, linesOf, plotOf } from './rules.ts';
import { CHIPS, PLAITING, pegPic, piecePic, roadStamps, yokeOn } from './art.ts';

/* ---- looked at twice a second, and kept ---- */
const OFTEN = 10; // ticks
interface Seen { t: number; land: LandId; road: Stamp[]; roadOf: string; yards: Map<ThingId, Stamp[]>; pegs: Map<ThingId, Stamp>; pegAt: string; pegCell: Map<ThingId, Cell | null> }
const kept = new WeakMap<object, Seen>();
/** Round about a store and not where a piece of a yard may come. */
const BY_IT = [[3, 1], [-3, 1], [3, 0], [-3, 0], [2, 2], [-2, 2], [3, 2], [-3, 2], [2, -2], [-2, -2], [4, 0], [-4, 0]] as const;
function seen(v: View): Seen {
  const had = kept.get(v.w); if (had && had.land === v.land && had.t <= v.w.t && v.w.t - had.t < OFTEN) return had; const w = v.w as World; const { land } = v; const old = had?.land === land ? had : undefined;
  const towns = Object.values(w.towns).filter((t) => t.land === land); const roads = thingsOf(w, land, 'work/road'); const roadOf = roads.map((x) => `${x.id}:${x.way!.cells.length}`).join();
  const m: Seen = { t: w.t, land, roadOf, road: old?.roadOf === roadOf ? old.road : roadStamps(new Set(roads.flatMap((x) => x.way!.cells))), yards: new Map(), pegs: new Map(), pegAt: '', pegCell: new Map() };
  for (const x of thingsOf(w, land, 'work/yard')) m.yards.set(x.id, yard(w, x)); m.pegAt = `${w.lands[land].stamp}|${thingsOf(w, land).length}`; const same = old?.pegAt === m.pegAt;
  for (const t of towns) { const at = w.things[t.store]?.at; if (at === undefined) continue; const c = same && old!.pegCell.has(t.store) ? old!.pegCell.get(t.store)! : beside(w, land, at); m.pegCell.set(t.store, c); if (c !== null) { const [x, y] = cellPx(c); m.pegs.set(t.store, { pic: pegPic(stepOf(w, t)), x, y }); } }
  kept.set(v.w, m); return m;
}
/** The pieces that stand, each on its own place; from the twenty-fifth on the first are done over. */
function yard(w: World, x: Thing): Stamp[] {
  const n = Number(x.n.pieces ?? 0); const out: Stamp[] = []; for (let k = 0; k < Math.min(PIECES, n); k++) { const c = plotOf(w, x.land, x.at, k); if (c === null) continue; const [px, py] = cellPx(c); out.push({ pic: piecePic(k, k < n - PIECES), x: px, y: py }); } return out;
}
/** The first free one of those places. What only lies there for a while does not send the post away. */
function beside(w: World, land: LandId, at: Cell): Cell | null {
  const g = gridOf(w, land).ground; const l = thingsOf(w, land).filter((x) => x.at !== at && !x.pull && x.kind !== 'hands/heap' && x.kind !== 'hands/lying'); for (const [du, dv] of BY_IT) { const c = at + dv * WIDE + du; if (g[c] === '.' && openAt(w, land, c) && !l.some((x) => x.at === c || x.door === c || x.shut?.some((q) => apart2(q, c) <= 2) || (x.kind === 'work/road' && x.way!.cells.includes(c)))) return c; } return null;
}
/** The less full of the two that matter most, in thirds. */
export function stepOf(w: World, t: Town): number {
  let least = 3; for (const { what, n } of linesOf(w, t)) if (n > 0 && MATTERS[what]) least = Math.min(least, Math.floor((heldOf(w, t.id, what) * 3) / n)); return Math.max(0, least);
}
const MATTERS: Partial<Record<Good, true>> = { food: true, wood: true };

/* ---- people ---- */
const YOKE = [yokeOn(0), yokeOn(1), yokeOn(2)] as const;
function drawnAs(v: View, p: Person): Partial<PersonState> & Shift {
  const s = p.mask || p.down !== null ? undefined : p.plan?.steps[0]; const kind = s?.do === 'act' ? s.act.kind : '';
  if (s?.do === 'act' && (kind === 'work/yoke' || kind === 'work/yard')) {
    const c = typeof s.act.on === 'number' ? s.act.on : v.w.things[s.act.on]?.at; const at = v.where(p); const dx = c === undefined ? 0 : cellPx(c)[0] - pxOfTile(at.gx, at.gy)[0]; const turn = Math.abs(dx) < 3 ? {} : { faceRight: dx > 0 };
    if (kind === 'work/yoke') return { act: 'sit', over: PLAITING }; return { act: 'hammer', over: CHIPS, ...turn };
  }
  if (p.back !== 'yoke' || p.pulls) return {}; return { over: YOKE[kind === 'homes/draw' ? 0 : Math.min(2, p.load.water ?? 0)] };
}

export const painters: Painter[] = [{
  kinds: ['work/yard', 'work/road'],
  things: (v, x): Stamp[] => { if (x.kind !== 'work/yard' || v.reach === 'wide') return []; const m = seen(v); const l = m.yards.get(x.id) ?? []; const t = x.town && v.w.towns[x.town]; const peg = t ? m.pegs.get(t.store) : undefined; return peg ? [...l, peg] : l; },
  ground: (v): Stamp[] => {
    const m = seen(v); if (v.reach === 'wide') return m.road; const out = [...m.road]; const up = new Set<string>();
    for (const x of v.things) if (x.kind === 'work/yard' && x.town) up.add(x.town); // what stands there is among the people; the rest, at the edge of the screen or in a town without a yard, lies flat
    for (const t of Object.values(v.w.towns)) if (t.land === v.land && !up.has(t.id)) { const peg = m.pegs.get(t.store); if (peg) out.push(peg); } for (const x of thingsOf(v.w as World, v.land, 'work/yard')) if (!x.town || !up.has(x.town)) out.push(...(m.yards.get(x.id) ?? [])); return out;
  },
  person: drawnAs,
}];

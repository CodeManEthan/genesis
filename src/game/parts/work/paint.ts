import type { PersonState } from '../../../art-people.ts';
import { apart2, gridOf, openAt, thingsOf } from '../../core.ts';
import { WIDE, type Cell, type Good, type LandId, type Person, type Thing, type ThingId, type Town, type World } from '../../types.ts';
import { cellPx, pxOfTile } from '../../page/ground.ts';
import type { Painter, Shift, Stamp, View } from '../../page/types.ts';
import { PIECES, heldOf, linesOf, plotOf } from './rules.ts';
import { STRETCH, heapsBy, inHand, piled, wayOf } from './way.ts';
import { PLAITING, flying, pegPic, piecePic, roadStamps, stretchPic, yokeOn, type Stage } from './art.ts';

/* ---- looked at twice a second, and kept ---- */
const OFTEN = 10; // ticks
interface Seen { t: number; land: LandId; road: Stamp[]; roadOf: string; stretch: Stamp[]; stage: Map<Cell, Stage>; yards: Map<ThingId, Stamp[]>; pegs: Map<ThingId, Stamp>; pegAt: string; pegCell: Map<ThingId, Cell | null> }
const kept = new WeakMap<object, Seen>();
/** Round about a store and not where a piece of a yard may come. */
const BY_IT = [[3, 1], [-3, 1], [3, 0], [-3, 0], [2, 2], [-2, 2], [3, 2], [-3, 2], [2, -2], [-2, -2], [4, 0], [-4, 0]] as const;
function seen(v: View): Seen {
  const had = kept.get(v.w); if (had && had.land === v.land && had.t <= v.w.t && v.w.t - had.t < OFTEN) return had; const w = v.w as World; const { land } = v; const old = had?.land === land ? had : undefined;
  const towns = Object.values(w.towns).filter((t) => t.land === land); const roads = thingsOf(w, land, 'work/road'); const ways = towns.map((t) => wayOf(w, t.id).laid); const roadOf = `${roads.map((x) => `${x.id}:${x.way!.cells.length}`)}|${ways.map((l) => l.join())}`;
  const m: Seen = { t: w.t, land, roadOf, road: old?.roadOf === roadOf ? old.road : roadStamps(new Set([...roads.flatMap((x) => x.way!.cells), ...ways.flat()])), stretch: [], stage: new Map(), yards: new Map(), pegs: new Map(), pegAt: '', pegCell: new Map() };
  for (const t of towns) for (const s of inHand(w, t)) {
    const stage = Math.max(0, Math.min(3, Math.floor((w.done[`${land}|work/way|${s[0]}`] ?? 0) / (STRETCH * 25)))) as Stage; const by = stage > 1 ? piled(heapsBy(w, t, s[0])) : {}; const of = (by.wood ?? 0) > (by.stone ?? 0) ? 'wood' : 'stone';
    const du = s.length > 1 ? (s[1] % WIDE) - (s[0] % WIDE) : 0, dv = s.length > 1 ? Math.floor(s[1] / WIDE) - Math.floor(s[0] / WIDE) : 0; const one = Math.abs(du) < 2 && Math.abs(dv) < 2;
    for (const c of one ? s.slice(0, 1) : s) { const [x, y] = cellPx(c); m.stretch.push({ pic: one ? stretchPic(stage, of, du, dv) : stretchPic(stage, of, 0, 0), x, y }); } for (const c of s) m.stage.set(c, stage);
  }
  for (const x of thingsOf(w, land, 'work/yard')) m.yards.set(x.id, yard(w, x)); const laid = new Set([...ways.flat(), ...m.stage.keys()]); m.pegAt = `${w.lands[land].stamp}|${thingsOf(w, land).length}|${[...laid].join()}`; const same = old?.pegAt === m.pegAt;
  for (const t of towns) { const at = w.things[t.store]?.at; if (at === undefined) continue; const c = same && old!.pegCell.has(t.store) ? old!.pegCell.get(t.store)! : beside(w, land, at, laid); m.pegCell.set(t.store, c); if (c !== null) { const [x, y] = cellPx(c); m.pegs.set(t.store, { pic: pegPic(stepOf(w, t)), x, y }); } }
  kept.set(v.w, m); return m;
}
/** The pieces that stand, each on its own place; from the twenty-fifth on the first are done over. */
function yard(w: World, x: Thing): Stamp[] {
  const n = Number(x.n.pieces ?? 0); const out: Stamp[] = []; for (let k = 0; k < Math.min(PIECES, n); k++) { const c = plotOf(w, x.land, x.at, k); if (c === null) continue; const [px, py] = cellPx(c); out.push({ pic: piecePic(k, k < n - PIECES), x: px, y: py }); } return out;
}
/** The first free one of those places. What only lies there for a while does not send the post away. */
function beside(w: World, land: LandId, at: Cell, laid: ReadonlySet<Cell>): Cell | null {
  const g = gridOf(w, land).ground; const l = thingsOf(w, land).filter((x) => x.at !== at && !x.pull && x.kind !== 'hands/heap' && x.kind !== 'hands/lying'); for (const [du, dv] of BY_IT) { const c = at + dv * WIDE + du; if (g[c] === '.' && openAt(w, land, c) && !laid.has(c) && !l.some((x) => x.at === c || x.door === c || x.shut?.some((q) => apart2(q, c) <= 2) || (x.kind === 'work/road' && x.way!.cells.includes(c)))) return c; } return null;
}
/** The less full of the two that matter most, in thirds. */
export function stepOf(w: World, t: Town): number {
  let least = 3; for (const { what, n } of linesOf(w, t)) if (n > 0 && MATTERS[what]) least = Math.min(least, Math.floor((heldOf(w, t.id, what) * 3) / n)); return Math.max(0, least);
}
const MATTERS: Partial<Record<Good, true>> = { food: true, wood: true };

/* ---- people ---- */
const YOKE = [yokeOn(0), yokeOn(1), yokeOn(2)] as const; const CHIPS = flying('chips'), DUST = flying('dust');
function drawnAs(v: View, p: Person): Partial<PersonState> & Shift {
  const s = p.mask || p.down !== null ? undefined : p.plan?.steps[0]; const kind = s?.do === 'act' ? s.act.kind : '';
  if (s?.do === 'act' && (kind === 'work/yoke' || kind === 'work/yard' || kind === 'work/way')) {
    const c = typeof s.act.on === 'number' ? s.act.on : v.w.things[s.act.on]?.at; const at = v.where(p); const dx = c === undefined ? 0 : cellPx(c)[0] - pxOfTile(at.gx, at.gy)[0]; const turn = Math.abs(dx) < 3 ? {} : { faceRight: dx > 0 };
    if (kind === 'work/yoke') return { act: 'sit', over: PLAITING }; if (kind === 'work/yard') return { act: 'hammer', over: CHIPS, ...turn };
    const stage = (typeof s.act.on === 'number' && seen(v).stage.get(s.act.on)) || 0; return stage < 2 ? { act: 'dig', over: DUST, ...turn } : { act: 'hammer', over: DUST, ...turn };
  }
  if (p.back !== 'yoke' || p.pulls) return {}; return { over: YOKE[kind === 'homes/draw' ? 0 : Math.min(2, p.load.water ?? 0)] };
}

export const painters: Painter[] = [{
  kinds: ['work/yard', 'work/road'],
  things: (v, x): Stamp[] => { if (x.kind !== 'work/yard' || v.reach === 'wide') return []; const m = seen(v); const l = m.yards.get(x.id) ?? []; const t = x.town && v.w.towns[x.town]; const peg = t ? m.pegs.get(t.store) : undefined; return peg ? [...l, peg] : l; },
  ground: (v): Stamp[] => {
    const m = seen(v); if (v.reach === 'wide') return m.road; const out = [...m.road, ...m.stretch]; const up = new Set<string>();
    for (const x of v.things) if (x.kind === 'work/yard' && x.town) up.add(x.town); // what stands there is among the people; the rest, at the edge of the screen or in a town without a yard, lies flat
    for (const t of Object.values(v.w.towns)) if (t.land === v.land && !up.has(t.id)) { const peg = m.pegs.get(t.store); if (peg) out.push(peg); } for (const x of thingsOf(v.w as World, v.land, 'work/yard')) if (!x.town || !up.has(x.town)) out.push(...(m.yards.get(x.id) ?? [])); return out;
  },
  person: drawnAs,
}];

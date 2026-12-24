/* What a town's people bring home: in their arms, and what they are out for. It follows from the people alone and is never saved. */
import { peopleIn, stirredIn, waiting } from '../../core.ts';
import { FEEDS, MEAL, type Good, type LandId, type Person, type TownId, type World } from '../../types.ts';

/** Pieces, and food in portions. */
export interface Brings { wood: number; withies: number; stone: number; meals: number }
interface Bringing extends Brings { p: Person; town: TownId }
interface Carried { of: readonly Person[]; at: Map<Person, Bringing>; sum: Map<TownId, Brings> }
const KEYS = ['wood', 'withies', 'stone', 'meals'] as const; const nothing = (): Brings => ({ wood: 0, withies: 0, stone: 0, meals: 0 }); const same = (a: Brings, b: Brings): boolean => a.wood === b.wood && a.withies === b.withies && a.stone === b.stone && a.meals === b.meals;
const carried = new WeakMap<World, Map<LandId, Carried>>();
/** What the people of each town in a land have in their arms or are out for. Counted once, and then only those are looked at whose plan or load may be another. */
export function carriedIn(w: World, land: LandId): Carried {
  let m = carried.get(w); if (!m) carried.set(w, m = new Map()); const of = peopleIn(w, land); const some = stirredIn(w, land, 'arms'); let k = m.get(land); let l = some;
  if (!k || k.of !== of) { m.set(land, k = { of, at: new Map(of.map((p) => [p, { p, town: p.town, ...nothing() }])), sum: new Map() }); l = null; }
  for (const p of l ?? of) {
    const o = k.at.get(p)!; const b = brings(w, p); if (o.town === p.town && same(o, b)) continue;
    const old = k.sum.get(o.town); if (old) for (const x of KEYS) old[x] -= o[x]; let now = k.sum.get(p.town); if (!now) k.sum.set(p.town, now = nothing()); for (const x of KEYS) { now[x] += b[x]; o[x] = b[x]; } o.town = p.town;
  }
  return k;
}
function add(n: Brings, g: Good, k: number): void { if (g === 'wood' || g === 'withies' || g === 'stone') n[g] += k; else n.meals += k * (FEEDS[g] ?? 0); }
/** Sticks come off a bush four at a time, and a stone alone. What comes out of a store is no gain. */
function brings(w: World, q: Person): Brings {
  const n = nothing(); if (q.by || q.down !== null) return n; for (const k in q.load) add(n, k as Good, q.load[k as Good]!);
  if (q.plan) for (const s of q.plan.steps) if (s.do === 'act') { const k = s.act.kind; if (k === 'hands/fell') n.wood += 2; else if (k === 'hands/forage') n.meals += MEAL; else if (k === 'jobs/line') n.meals += FEEDS.fish!; else if (k === 'hands/break') n.withies += 4; else if (k === 'hands/stone') n.stone++; } else if (s.do === 'take' && w.things[s.at]?.kind !== 'life/store') add(n, s.what, s.n);
  return n;
}
/** For the checks: whoever brings something else than was counted, and nobody said so. */
export function uncounted(w: World): string | null { for (const [land, k] of carried.get(w) ?? []) { const some = waiting(w, land, 'arms'); if (some && k.of === peopleIn(w, land)) for (const o of k.at.values()) if ((!same(brings(w, o.p), o) || o.p.town !== o.town) && !some.includes(o.p)) return `${o.p.id} brings something else, and nobody told what is in the arms`; } return null; }

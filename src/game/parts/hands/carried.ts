/* What a town's people bring home: in their arms, and what they are out for. It follows from the people alone and is never saved. */
import { peopleIn, stirredIn, waiting } from '../../core.ts';
import { FEEDS, MEAL, type Good, type LandId, type Person, type TownId, type World } from '../../types.ts';

interface Bringing { p: Person; town: TownId; wood: number; meals: number }
interface Carried { of: readonly Person[]; at: Map<Person, Bringing>; sum: Map<TownId, { wood: number; meals: number }> }
const carried = new WeakMap<World, Map<LandId, Carried>>();
/** What the people of each town in a land have in their arms or are out for. Counted once, and then only those are looked at whose plan or load may be another. */
export function carriedIn(w: World, land: LandId): Carried {
  let m = carried.get(w); if (!m) carried.set(w, m = new Map()); const of = peopleIn(w, land); const some = stirredIn(w, land, 'arms'); let k = m.get(land); let l = some;
  if (!k || k.of !== of) { m.set(land, k = { of, at: new Map(of.map((p) => [p, { p, town: p.town, wood: 0, meals: 0 }])), sum: new Map() }); l = null; }
  for (const p of l ?? of) {
    const o = k.at.get(p)!; const { wood, meals } = brings(w, p); if (o.town === p.town && o.wood === wood && o.meals === meals) continue;
    const old = k.sum.get(o.town); if (old) { old.wood -= o.wood; old.meals -= o.meals; } let now = k.sum.get(p.town); if (!now) k.sum.set(p.town, now = { wood: 0, meals: 0 }); now.wood += wood; now.meals += meals; o.town = p.town; o.wood = wood; o.meals = meals;
  }
  return k;
}
function brings(w: World, q: Person): { wood: number; meals: number } {
  let wood = 0; let meals = 0; if (q.by || q.down !== null) return { wood, meals }; wood = q.load.wood ?? 0; for (const k in q.load) meals += q.load[k as Good]! * (FEEDS[k as Good] ?? 0);
  if (q.plan) for (const s of q.plan.steps) if (s.do === 'act') { if (s.act.kind === 'hands/fell') wood += 2; else if (s.act.kind === 'hands/forage') meals += MEAL; } else if (s.do === 'take' && (s.what === 'wood' || FEEDS[s.what]) && w.things[s.at]?.kind !== 'life/store') { if (s.what === 'wood') wood += s.n; else meals += s.n * FEEDS[s.what]!; }
  return { wood, meals };
}
/** For the checks: whoever brings something else than was counted, and nobody said so. */
export function uncounted(w: World): string | null { for (const [land, k] of carried.get(w) ?? []) { const some = waiting(w, land, 'arms'); if (some && k.of === peopleIn(w, land)) for (const o of k.at.values()) { const b = brings(w, o.p); if ((b.wood !== o.wood || b.meals !== o.meals || o.p.town !== o.town) && !some.includes(o.p)) return `${o.p.id} brings something else, and nobody told what is in the arms`; } } return null; }

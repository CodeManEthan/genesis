/* Who is out for what. A plan is a promise: what is on its way counts as in the store, and what will be taken as gone, for everybody asked after them.
 * It follows from the plans alone and is never saved: before each answer it is brought up to them, so thrown away at any moment it comes out the same. */
import { peopleIn, stirredIn } from '../../core.ts';
import type { Cell, Good, Goods, LandId, Person, Plan, ThingId, Town, TownId, World } from '../../types.ts';
import { offers as others } from '../../offers.ts';

interface Mark { down: boolean; p: Person; plan: Plan | null; left: number; by: Person['by']; home: TownId; keys: string[]; ns: number[]; loads: Load[]; spots: Spot[] }
type Loads = Map<ThingId, Goods>; type Load = [Loads, ThingId, Good, number]; type Spot = [Map<number, number>, number];
export interface Claims { of: readonly Person[]; marks: Map<Person, Mark>; down: Set<Person>; busy: Set<Person>; n: Map<string, number>; trees: Map<number, number>; berries: Map<Cell, number>; take: Loads; come: Loads; turn: number; empty: Set<string>; as: number[]; slice?: unknown; towns: readonly Town[] | null; next: number } // `down`: who lies there; `busy`: who is at a piece of work; `turn` goes up whenever a promise is made or done with; `empty`: who found nothing to do since then
const kept = new WeakMap<World, Map<LandId, Claims>>();
let turns = 0; const MOST = 4; // loads: a `put` may name more than arms can hold

const add = (c: Claims, m: Mark, key: string, n: number): void => { m.keys.push(key); m.ns.push(n); c.n.set(key, (c.n.get(key) ?? 0) + n); };
const spot = (m: Mark, l: Map<number, number>, at: number): void => { l.set(at, (l.get(at) ?? 0) + 1); m.spots.push([l, at]); };
const clear = (c: Claims, m: Mark): void => { for (const [l, at] of m.spots) { const n = l.get(at)! - 1; if (n) l.set(at, n); else l.delete(at); } m.spots = []; for (let i = 0; i < m.keys.length; i++) { const n = c.n.get(m.keys[i])! - m.ns[i]; if (n) c.n.set(m.keys[i], n); else c.n.delete(m.keys[i]); } m.keys = []; m.ns = []; for (const [l, at, what, n] of m.loads) l.get(at)![what]! -= n; m.loads = []; };
const load = (m: Mark, l: Loads, at: ThingId, what: Good, n: number): void => { let g = l.get(at); if (!g) l.set(at, g = {}); g[what] = (g[what] ?? 0) + n; m.loads.push([l, at, what, n]); };
/** What one plan promises. Of somebody steered only the place they work at counts: nobody knows where they go with a load. */
function promise(w: World, c: Claims, m: Mark): void {
  const { p } = m; const { plan } = p; if (!plan) return; const store = p.by ? null : w.towns[m.home]?.store;
  for (const s of plan.steps) {
    if (s.do === 'act') { const { kind, on, data } = s.act; if (kind === 'hands/fell') { spot(m, c.trees, data!); if (store && !plan.slot?.startsWith('way/')) load(m, c.come, store, 'wood', 2); } else if (kind === 'hands/forage') spot(m, c.berries, on as Cell); else add(c, m, `${kind}|${on}`, 1); }
    else if (!p.by && s.do === 'take') load(m, c.take, s.at, s.what, s.n); else if (!p.by && s.do === 'put') load(m, c.come, s.at, s.what, Math.min(s.n, MOST));
  }
  if (!plan.slot) return; add(c, m, `slot|${plan.slot}`, 1); const [what, from, to, , , back, n] = plan.slot.split('/');
  if (what === 'way') add(c, m, `way|${m.home}`, 1); // wherever along it: a stretch may be done before they are there
  if (what === 'haul') { // the good for the way home is named in the slot alone
    if (!plan.slot.endsWith('/king')) add(c, m, `out|${from}`, 1);
    const a = w.towns[from as TownId]?.store; const b = w.towns[to as TownId]?.store; const k = Number(n); if (a && b && k > 0) { load(m, c.take, b, back as Good, k); load(m, c.come, a, back as Good, k); }
  } else if (what === 'back') add(c, m, `out|${to}`, 1);
}
function look(w: World, c: Claims, m: Mark): void {
  const { p } = m; const { plan } = p; const down = p.down !== null; if (m.down !== down) { m.down = down; if (down) c.down.add(p); else c.down.delete(p); c.turn = turns++; }
  const left = plan ? plan.steps.length : 0; const home = p.stays ?? p.town; if (m.plan === plan && m.left === left && m.by === p.by && m.home === home) return;
  const had = m.keys.length + m.loads.length + m.spots.length; if (had) clear(c, m); m.plan = plan; m.left = left; m.by = p.by; m.home = home; if (plan?.steps[0]?.do === 'act') c.busy.add(p); else c.busy.delete(p); promise(w, c, m); if (had || m.keys.length || m.loads.length || m.spots.length) c.turn = turns++;
}
/** The promises of a land, as they are now. Only those are looked at whose plan may be another since the last time: the core says who. Whoever is at the same step of the same plan is passed over. */
export function claimsOf(w: World, land: LandId): Claims {
  let l = kept.get(w); if (!l) kept.set(w, l = new Map()); const people = peopleIn(w, land); const some = stirredIn(w, land); const c = l.get(land);
  if (c && c.of === people && some) { for (const p of some) look(w, c, c.marks.get(p)!); return c; }
  if (c && c.marks.size === people.length && people.every((p) => c.marks.has(p))) { c.of = people; for (const p of people) look(w, c, c.marks.get(p)!); return c; }
  const k: Claims = { of: people, marks: new Map(people.map((p) => [p, { down: false, p, plan: null, left: -1, by: null, home: p.town, keys: [], ns: [], loads: [], spots: [] }])), down: new Set(), busy: new Set(), n: new Map(), trees: new Map(), berries: new Map(), take: new Map(), come: new Map(), turn: turns++, empty: new Set(), as: [], towns: null, next: -1 }; l.set(land, k); for (const m of k.marks.values()) look(w, k, m); return k;
}
/** For the checks: as if nothing had ever been asked. */
export const forgetClaims = (w: World): void => { kept.delete(w); };
/** How many are out for a tree, by its number, or at a patch of berries. */
export const fellers = (c: Claims, tree: number): number => c.trees.get(tree) ?? 0;
export const pickers = (c: Claims, at: Cell): number => c.berries.get(at) ?? 0;
export const count = (c: Claims, key: string): number => c.n.get(key) ?? 0;
export const taking = (c: Claims, at: ThingId, what: Good): number => c.take.get(at)?.[what] ?? 0;
export const coming = (c: Claims, at: ThingId, what: Good): number => c.come.get(at)?.[what] ?? 0;
/** How many live in a town for now. */
export const heads = (w: World, town: TownId): number => others.life.eats(w, town);

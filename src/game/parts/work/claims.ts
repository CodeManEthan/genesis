/* Who is out for what. A plan is a promise: what is on its way counts as in the store, and what will be taken as gone, for everybody asked after them.
 * It follows from the plans alone and is never saved: before each answer it is brought up to them, so thrown away at any moment it comes out the same. */
import { peopleIn } from '../../core.ts';
import type { Good, Goods, LandId, Person, Plan, ThingId, TownId, World } from '../../types.ts';
import { offers as others } from '../../offers.ts';

interface Mark { down: boolean; p: Person; plan: Plan | null; left: number; by: Person['by']; home: TownId; keys: string[]; ns: number[]; loads: Load[] }
type Loads = Map<ThingId, Goods>; type Load = [Loads, ThingId, Good, number]
export interface Claims { marks: Mark[]; n: Map<string, number>; take: Loads; come: Loads; turn: number; empty: Set<string>; as: string; slice?: unknown } // `turn` goes up whenever a promise is made or done with; `empty`: who found nothing to do since then
const kept = new WeakMap<World, Map<LandId, Claims>>();
let turns = 0; const MOST = 4; // loads: a `put` may name more than arms can hold

const add = (c: Claims, m: Mark, key: string, n: number): void => { m.keys.push(key); m.ns.push(n); c.n.set(key, (c.n.get(key) ?? 0) + n); };
const clear = (c: Claims, m: Mark): void => { for (let i = 0; i < m.keys.length; i++) { const n = c.n.get(m.keys[i])! - m.ns[i]; if (n) c.n.set(m.keys[i], n); else c.n.delete(m.keys[i]); } m.keys = []; m.ns = []; for (const [l, at, what, n] of m.loads) l.get(at)![what]! -= n; m.loads = []; };
const load = (m: Mark, l: Loads, at: ThingId, what: Good, n: number): void => { let g = l.get(at); if (!g) l.set(at, g = {}); g[what] = (g[what] ?? 0) + n; m.loads.push([l, at, what, n]); };
/** What one plan promises. Of somebody steered only the place they work at counts: nobody knows where they go with a load. */
function promise(w: World, c: Claims, m: Mark): void {
  const { p } = m; const { plan } = p; if (!plan) return; const store = p.by ? null : w.towns[m.home]?.store;
  for (const s of plan.steps) {
    if (s.do === 'act') { const { kind, on, data } = s.act; if (kind === 'hands/fell') { add(c, m, `tree|${data}`, 1); if (store && !plan.slot?.startsWith('way/')) load(m, c.come, store, 'wood', 2); } else add(c, m, `${kind}|${on}`, 1); }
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
  const { p } = m; const { plan } = p; const down = p.down !== null; if (m.down !== down) { m.down = down; c.turn = turns++; }
  const left = plan ? plan.steps.length : 0; const home = p.stays ?? p.town; if (m.plan === plan && m.left === left && m.by === p.by && m.home === home) return;
  const had = m.keys.length + m.loads.length; if (had) clear(c, m); m.plan = plan; m.left = left; m.by = p.by; m.home = home; promise(w, c, m); if (had || m.keys.length || m.loads.length) c.turn = turns++;
}
/** The promises of a land, as they are now. Whoever is at the same step of the same plan as last time is passed over. */
export function claimsOf(w: World, land: LandId): Claims {
  let l = kept.get(w); if (!l) kept.set(w, l = new Map()); const people = peopleIn(w, land); let c = l.get(land); if (c && c.marks.length !== people.length) c = undefined;
  if (c) for (let i = 0; i < people.length; i++) if (c.marks[i].p !== people[i]) { c = undefined; break; } else look(w, c, c.marks[i]);
  if (!c) { c = { marks: people.map((p) => ({ down: false, p, plan: null, left: -1, by: null, home: p.town, keys: [], ns: [], loads: [] })), n: new Map(), take: new Map(), come: new Map(), turn: turns++, empty: new Set(), as: '' }; l.set(land, c); for (const m of c.marks) look(w, c, m); }
  return c;
}
/** For the checks: as if nothing had ever been asked. */
export const forgetClaims = (w: World): void => { kept.delete(w); };
export const count = (c: Claims, key: string): number => c.n.get(key) ?? 0;
export const taking = (c: Claims, at: ThingId, what: Good): number => c.take.get(at)?.[what] ?? 0;
export const coming = (c: Claims, at: ThingId, what: Good): number => c.come.get(at)?.[what] ?? 0;
/** How many live in a town for now. */
export const heads = (w: World, town: TownId): number => others.life.eats(w, town);

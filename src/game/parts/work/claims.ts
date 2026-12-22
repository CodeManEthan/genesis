/* Who is out for what. A plan is a promise: what is on its way counts as in the store, and what will be taken as gone, for everybody asked after them.
 * It follows from the plans alone and is never saved: before each answer it is brought up to them, so thrown away at any moment it comes out the same. */
import { peopleIn } from '../../core.ts';
import type { Good, LandId, Person, Plan, ThingId, TownId, World } from '../../types.ts';
import { offers as others } from '../../offers.ts';

interface Mark { p: Person; plan: Plan | null; left: number; by: Person['by']; home: TownId; keys: string[]; ns: number[] }
export interface Claims { marks: Mark[]; n: Map<string, number> }
const kept = new WeakMap<World, Map<LandId, Claims>>();
const MOST = 4; // loads: a `put` may name more than arms can hold

const add = (c: Claims, m: Mark, key: string, n: number): void => { m.keys.push(key); m.ns.push(n); c.n.set(key, (c.n.get(key) ?? 0) + n); };
const clear = (c: Claims, m: Mark): void => { for (let i = 0; i < m.keys.length; i++) { const n = c.n.get(m.keys[i])! - m.ns[i]; if (n) c.n.set(m.keys[i], n); else c.n.delete(m.keys[i]); } m.keys = []; m.ns = []; };
/** What one plan promises. Of somebody steered only the place they work at counts: nobody knows where they go with a load. */
function promise(w: World, c: Claims, m: Mark): void {
  const { p } = m; const { plan } = p; if (!plan) return; const store = p.by ? null : w.towns[m.home]?.store;
  for (const s of plan.steps) {
    if (s.do === 'act') { const { kind, on, data } = s.act; if (kind === 'hands/fell') { add(c, m, `tree|${data}`, 1); if (store && !plan.slot?.startsWith('way/')) add(c, m, `come|${store}|wood`, 2); } else add(c, m, `${kind}|${on}`, 1); }
    else if (!p.by && s.do === 'take') add(c, m, `take|${s.at}|${s.what}`, s.n); else if (!p.by && s.do === 'put') add(c, m, `come|${s.at}|${s.what}`, Math.min(s.n, MOST));
  }
  if (!plan.slot) return; add(c, m, `slot|${plan.slot}`, 1); const [what, from, to, , , back, n] = plan.slot.split('/');
  if (what === 'way') add(c, m, `way|${m.home}`, 1); // wherever along it: a stretch may be done before they are there
  if (what === 'haul') { // the good for the way home is named in the slot alone
    if (!plan.slot.endsWith('/king')) add(c, m, `out|${from}`, 1);
    const a = w.towns[from as TownId]?.store; const b = w.towns[to as TownId]?.store; const k = Number(n); if (a && b && k > 0) { add(c, m, `take|${b}|${back}`, k); add(c, m, `come|${a}|${back}`, k); }
  } else if (what === 'back') add(c, m, `out|${to}`, 1);
}
/** The promises of a land, as they are now. Whoever is at the same step of the same plan as last time is passed over. */
export function claimsOf(w: World, land: LandId): Claims {
  let l = kept.get(w); if (!l) kept.set(w, l = new Map()); const people = peopleIn(w, land); let c = l.get(land);
  if (c && (c.marks.length !== people.length || people.some((p, i) => c!.marks[i].p !== p))) c = undefined;
  if (!c) { c = { marks: people.map((p) => ({ p, plan: null, left: -1, by: null, home: p.town, keys: [], ns: [] })), n: new Map() }; l.set(land, c); }
  for (const m of c.marks) {
    const { p } = m; const left = p.plan ? p.plan.steps.length : 0; const home = p.stays ?? p.town; if (m.plan === p.plan && m.left === left && m.by === p.by && m.home === home) continue;
    if (m.keys.length) clear(c, m); m.plan = p.plan; m.left = left; m.by = p.by; m.home = home; promise(w, c, m);
  }
  return c;
}
/** For the checks: as if nothing had ever been asked. */
export const forgetClaims = (w: World): void => { kept.delete(w); };
export const count = (c: Claims, key: string): number => c.n.get(key) ?? 0;
export const taking = (c: Claims, at: ThingId, what: Good): number => count(c, `take|${at}|${what}`);
export const coming = (c: Claims, at: ThingId, what: Good): number => count(c, `come|${at}|${what}`);
/** How many live in a town for now. */
export const heads = (w: World, town: TownId): number => others.life.eats(w, town);

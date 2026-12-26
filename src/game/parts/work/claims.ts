/* Who is out for what. A plan is a promise: what is on its way counts as in the store, and what will be taken as gone, for everybody asked after them.
 * It follows from the plans alone and is never saved: before each answer it is brought up to them, so thrown away at any moment it comes out the same. */
import { cellOf, fills, headsOf, peopleIn, stirredIn, waiting } from '../../core.ts';
import { HIGH, ROOM, SIZE, WIDE, type Cell, type Good, type Goods, type Job, type Keep, type LandId, type Person, type Plan, type Thing, type ThingId, type Town, type TownId, type World } from '../../types.ts';

interface Mark { down: boolean; p: Person; plan: Plan | null; left: number; by: Person['by']; home: TownId; at: Cell | undefined; u: number; v: number; slot: Said[]; steps: (Said[] | null)[] } // what the slot says, and what each step still to come does
type At = ThingId | TownId; // a store, or a town as a whole where nobody can say yet which of its stores it will be
type Loads = Map<At, Goods>;
/** One thing promised: so much more under a name, or of a good at a thing. */
type Said = { l: Map<string | number, number>; k: string | number; n: number; g?: undefined } | { g: Goods; k: Good; n: number };
export interface Traffic { turn: number; at: number; T: Thing | null; open: number; takes: readonly Goods[]; comes: readonly Goods[] } // of the stores of one town: see `trafficOf` in `rules.ts`
export interface Claims { of: readonly Person[]; marks: Map<Person, Mark>; row: Mark[]; down: Set<Person>; busy: Map<Person, Cell>; spots: (Mark[] | undefined)[]; n: Map<string, number>; trees: Map<number, number>; berries: Map<Cell, number>; take: Loads; come: Loads; turn: number; as: number[]; slice?: unknown; things?: readonly Thing[]; moved: number; lie?: readonly Thing[]; sets: number; skill: number; good: Partial<Record<Job, number>> | null; heaps: Map<TownId, Thing[]>; towns: readonly Town[] | null; next: number; vers: number[]; may: Map<string, [number, number, readonly Keep[], boolean]>; traffic: Map<TownId, Traffic>; by: Map<Thing, { stamp: number; at: Cell; store: Cell; side: 'h' | 'f'; near: boolean; waits: boolean }> } // `vers`: of each town a number that goes up when its stores hold something else; the rest is what `rules.ts` has looked up, each beside all that it follows from // `down`: who lies there; `busy`: who is at a piece of work; `turn` goes up whenever a promise is made or done with; `spots`: the busy by squares of nine cells
const kept = new WeakMap<World, Map<LandId, Claims>>();
const SQUARE = 9; const ROW = Math.ceil(WIDE / SQUARE) + 2; const squareOf = (c: Cell): number => (Math.floor(Math.floor(c / WIDE) / SQUARE) + 1) * ROW + Math.floor((c % WIDE) / SQUARE) + 1; const AROUND = [0, -1, 1, -ROW, ROW, -ROW - 1, -ROW + 1, ROW - 1, ROW + 1] as const;
let turns = 0; const NONE: readonly Said[] = []; const most = (g: Good): number => Math.floor(ROOM.pack / SIZE[g]); // a `put` may name more than anybody can carry

const add = (l: Map<string, number> | Map<number, number>, k: string | number, n = 1): Said => { const m = l as unknown as Map<string | number, number>; m.set(k, (m.get(k) ?? 0) + n); return { l: m, k, n }; };
const load = (l: Loads, at: At, k: Good, n: number): Said => { let g = l.get(at); if (!g) l.set(at, g = {}); g[k] = (g[k] ?? 0) + n; return { g, k, n }; };
const undo = (s: Said): void => { if (s.g) s.g[s.k]! -= s.n; else { const n = s.l.get(s.k)! - s.n; if (n) s.l.set(s.k, n); else s.l.delete(s.k); } };
/** What one plan promises. Of somebody steered only the place they work at counts: nobody knows where they go with a load. */
function promise(w: World, c: Claims, m: Mark): void {
  const { p } = m; const { plan } = p; m.slot = []; m.steps = []; if (!plan) return; const town = p.by ? null : m.home;
  for (const s of plan.steps) {
    if (s.do === 'act') { const { kind, on, data } = s.act; if (kind === 'trade/break') { const l = [add(c.n, `${kind}|${on}`)]; if (!plan.steps.some((q, i) => i > m.steps.length && q.do === 'act' && q.act.kind === kind && q.act.on === on)) l.push(add(c.n, `gold|${on}`)); m.steps.push(l); /* once for each of them, with the last piece, so that it is known how many are at a rock */ } else if (kind === 'hands/fell') { const l = [add(c.trees, data!)]; if (town && !plan.steps.some((q) => q.do === 'put')) l.push(load(c.come, town, 'wood', plan.slot?.startsWith('tree/') ? Number(plan.slot.split('/')[2]) || 2 : 2)); m.steps.push(l); } else m.steps.push([kind === 'hands/forage' ? add(c.berries, on as Cell) : add(c.n, `${kind}|${on}`)]); }
    else m.steps.push(p.by ? null : s.do === 'take' ? [load(c.take, s.at, s.what, s.n)] : s.do === 'put' ? [load(c.come, s.at, s.what, Math.min(s.n, most(s.what)))] : null);
  }
  if (!plan.slot) return; m.slot.push(add(c.n, `slot|${plan.slot}`)); const [what, from, to, , , back, n] = plan.slot.split('/');
  if (what === 'haul') { // the good for the way home is named in the slot alone
    if (!plan.slot.endsWith('/king')) m.slot.push(add(c.n, `out|${from}`));
    const k = Number(n); if (w.towns[from as TownId] && w.towns[to as TownId] && k > 0) m.slot.push(load(c.take, to as TownId, back as Good, k), load(c.come, from as TownId, back as Good, k));
  } else if (what === 'back') m.slot.push(add(c.n, `out|${to}`));
}
function look(w: World, c: Claims, m: Mark): void {
  const { p } = m; const { plan } = p; const down = p.down !== null; const first = plan?.steps[0]; const at = first?.do === 'act' ? cellOf(p.u, p.v) : undefined;
  if (m.plan === plan && m.left === (plan ? plan.steps.length : 0) && m.by === p.by && m.down === down && m.at === at && m.home === (p.stays ?? p.town)) return; /* as most are */ if (m.down !== down) { m.down = down; if (down) c.down.add(p); else c.down.delete(p); c.turn = turns++; }
  const old = m.at; m.at = at; if (old !== at) { if (at !== undefined) { m.u = at % WIDE; m.v = Math.floor(at / WIDE); }  if (old !== undefined) { const l = c.spots[squareOf(old)]!; l.splice(l.indexOf(m), 1); c.busy.delete(p); } if (at !== undefined) { (c.spots[squareOf(at)] ??= []).push(m); c.busy.set(p, at); } }
  const left = plan ? plan.steps.length : 0; const home = p.stays ?? p.town; const same = m.plan === plan && m.by === p.by && m.home === home; if (same && m.left === left) return;
  let news = false;
  if (same && left < m.left) { for (const s of m.steps.splice(0, m.left - left)) for (const x of s ?? NONE) { undo(x); news = true; } m.left = left; if (news) c.turn = turns++; return; } // a step or two are done: the first ones, always
  for (const l of [m.slot, ...m.steps]) for (const x of l ?? NONE) { undo(x); news = true; } m.plan = plan; m.left = left; m.by = p.by; m.home = home; promise(w, c, m); if (news || m.slot.length || m.steps.some((x) => x)) c.turn = turns++;
}
/** The promises of a land, as they are now. Only those are looked at whose plan may be another since the last time: the core says who. Whoever is at the same step of the same plan is passed over. */
export function claimsOf(w: World, land: LandId): Claims {
  let l = kept.get(w); if (!l) kept.set(w, l = new Map()); const people = peopleIn(w, land); const some = stirredIn(w, land, 'work'); const c = l.get(land);
  if (c && c.of === people && some) { for (const p of some) look(w, c, c.marks.get(p)!); return c; }
  if (c && (c.of === people || (c.marks.size === people.length && people.every((p) => c.marks.has(p))))) { if (c.of !== people) { c.of = people; c.good = null; c.row = people.map((p) => c.marks.get(p)!); } for (const m of c.row) look(w, c, m); return c; }
  const k = blank(people); l.set(land, k); for (const m of k.row) look(w, k, m); return k;
}
function blank(people: readonly Person[]): Claims {
  const row = people.map((p): Mark => ({ down: false, p, plan: null, left: -1, by: null, home: p.town, at: undefined, u: 0, v: 0, slot: [], steps: [] }));
  return { of: people, row, marks: new Map(row.map((m) => [m.p, m])), down: new Set(), busy: new Map(), spots: new Array(ROW * (Math.ceil(HIGH / SQUARE) + 2)), n: new Map(), trees: new Map(), berries: new Map(), take: new Map(), come: new Map(), turn: turns++, moved: -1, sets: -1, skill: -1, good: null, heaps: new Map(), as: [], towns: null, next: -1, vers: [], may: new Map(), traffic: new Map(), by: new Map() };
}
/** Whether one of those at work within 8.5 cells is of a kind. */
export function besides(c: Claims, at: Cell, is: (p: Person) => boolean): boolean { const k = squareOf(at); const u = at % WIDE; const v = Math.floor(at / WIDE); for (const d of AROUND) { const l = c.spots[k + d]; if (l) for (const m of l) { const du = m.u - u; const dv = m.v - v; if (du * du + dv * dv <= 72 && is(m.p)) return true; } } return false; }
/** For the checks: whoever is at something else than was counted, and nobody said so; and where nobody waits to be looked at, every count against the same made anew. In words, or null. */
export function miscounted(w: World): string | null {
  const l = kept.get(w); if (!l) return null;
  for (const [land, c] of [...l]) {
    const some = waiting(w, land, 'work'); if (!some || c.of !== peopleIn(w, land)) continue; // then everybody is looked at anyway
    for (const m of c.row) { const { p } = m; const at = p.plan?.steps[0]?.do === 'act' ? cellOf(p.u, p.v) : undefined; if ((m.plan !== p.plan || m.left !== (p.plan?.steps.length ?? 0) || m.by !== p.by || m.down !== (p.down !== null) || m.at !== at || m.home !== (p.stays ?? p.town)) && !some.includes(p)) return `${p.id} is at something else, and nobody told work`; }
    if (some.length) continue; const k = blank(c.of); for (const m of k.row) look(w, k, m); const text = (x: Claims) => JSON.stringify([[...x.n].sort(), [...x.trees].sort(), [...x.berries].sort(), ...[x.take, x.come].map((g) => [...g].flatMap(([i, h]) => Object.entries(h).filter(([, n]) => n).map(([q, n]) => `${i} ${q} ${n}`)).sort()), [...x.busy].map(([p, at]) => `${p.id} ${at}`).sort(), [...x.down].map((p) => p.id).sort()]); if (text(c) !== text(k)) return `the promises of ${land}`;
  }
  return null;
}
/** For the checks: as if nothing had ever been asked. */
export const forgetClaims = (w: World): void => { kept.delete(w); };
/** How many are out for a tree, by its number, or at a patch of berries. */
export const fellers = (c: Claims, tree: number): number => c.trees.get(tree) ?? 0;
export const pickers = (c: Claims, at: Cell): number => c.berries.get(at) ?? 0;
export const count = (c: Claims, key: string): number => c.n.get(key) ?? 0;
export const taking = (c: Claims, at: At, what: Good): number => c.take.get(at)?.[what] ?? 0;
export const coming = (c: Claims, at: At, what: Good): number => c.come.get(at)?.[what] ?? 0;
/** The room of all that is on its way there, in pieces of wood. */
export const due = (c: Claims, at: At): number => { const g = c.come.get(at); return g ? fills(g) : 0; };

/* The forge and what is made at it, and how many of each tool a town keeps. */
import { apart2, filled, isGrown, peopleOf, placeOf, sideOf, storesOf, thingsOf } from '../../core.ts';
import { BUILDS, KEEP, builtOf, isDown } from '../../building.ts';
import { has } from '../../having.ts';
import { offers as others } from '../../offers.ts';
import { ROOM, WORTH, type Act, type Effect, type Goods, type Kind, type Made, type Offer, type Person, type Rank, type Say, type Thing, type ThingId, type Tool, type Town, type TownId, type World } from '../../types.ts';
import type { Slice } from './rules.ts';

export type Kept = Exclude<Tool, 'bow'>;
/** What is made of iron, in the order it is made when two kinds are equally short; what each takes, one wood for the handle and one to burn; and the ticks of work. */
export const MAKES: Record<Kept, { cost: Goods; stone: boolean }> = {
  axe: { cost: { wood: 2, iron: 2 }, stone: true }, pickaxe: { cost: { wood: 2, iron: 2 }, stone: true }, mallet: { cost: { wood: 2, iron: 2 }, stone: true }, spear: { cost: { wood: 2, iron: 1 }, stone: true }, rod: { cost: { wood: 2, iron: 1 }, stone: false },
};
export const KEPT = Object.keys(MAKES) as Kept[];
export const FORGING = 2400;
/** What a town keeps while the player has set nothing: of stone for whoever is learning, one in a camp of baskets, and of iron once a blacksmith has a forge. */
const LEARNS = { store: 2, basket: 1 }; const FORGED = 1; export const TOP = 20;
const REACH = 9; // squares of cells: from where something can be put in it can be worked at too
const say = (key: string, w0?: Say['with']): Say => ({ key: `iron/${key}`, ...(w0 ? { with: w0 } : {}) });

/** The forges a town counts on: on the bank of one of its stores, since nobody goes over the river for it by themselves. */
export const forgesOf = (w: World, town: TownId): Thing[] => { const t = w.towns[town]; if (!t) return []; const l = thingsOf(w, t.land, 'homes/forge').filter((x) => x.town === town && !others.homes.downOf(w, x)); if (!l.length) return l; const S = storesOf(w, town); return l.filter((x) => !S.length || S.some((y) => sideOf(w, t.land, y.at) === sideOf(w, t.land, x.at))); };
/** The most of a good that lies in one of them: a tool is made at one forge, and two halves make none. */
const inOne = (l: readonly Thing[], g: 'iron' | 'wood'): number => Math.max(0, ...l.map((x) => x.holds?.[g] ?? 0));
const isSmith = (w: World, p: Person): boolean => others.jobs.is(w, p.id, 'smith');
/** Who is set to become a blacksmith, and who is one. */
function smiths(w: World, town: TownId): { learns: boolean; is: boolean } { let learns = false, is = false; for (const p of peopleOf(w, town)) if (p.aim === 'smith' && p.down === null) { if (isSmith(w, p)) is = true; else learns = true; } return { learns, is }; }
const numbers = (w: Readonly<World>, town: TownId): Partial<Record<Tool, number>> => (w.slices.iron as Partial<Slice> | undefined)?.keep?.[town] ?? {};
/** How many of a kind lie in the stores of a town. `iron`: only those of iron. */
function lying(w: World, town: TownId, what: Tool, iron: boolean): number { let n = 0; for (const x of storesOf(w, town)) for (const m of x.tools ?? []) if (m.what === what && (!iron || m.level > 1)) n++; return n; }

/** One line of a town's tools: how many it is to keep, how many it has, and whether only those of iron count. `set`: the player has said so. */
export interface Line { what: Kept; n: number; has: number; stone: number; iron: boolean; set: boolean }
/** `iron` left out: as the town works now, of iron as soon as a blacksmith has a forge. */
export function linesOf(w: World, town: TownId, iron?: boolean): Line[] {
  const s = smiths(w, town); const forged = s.is && forgesOf(w, town).length > 0; const only = iron ?? forged; const by = numbers(w, town); const wide = storesOf(w, town).some((x) => !x.n.basket);
  return KEPT.map((what) => { const { stone } = MAKES[what]; const own = by[what]; const all = lying(w, town, what, false); const good = lying(w, town, what, true); const n = own ?? (only ? (forged ? FORGED : 0) : s.learns && stone ? (wide ? LEARNS.store : LEARNS.basket) : 0); return { what, n, has: only ? good : all, stone: all - good, iron: only, set: own !== undefined }; });
}
/** What is still to be made, the kind first that is furthest under its number. `coming`: what others are at already. */
export function short(w: World, town: TownId, iron: boolean, coming: (what: Kept) => number = () => 0): { what: Kept; n: number }[] {
  return linesOf(w, town, iron).filter((l) => iron || MAKES[l.what].stone).map((l) => ({ what: l.what, n: l.n - l.has - coming(l.what) })).filter((l) => l.n > 0).sort((a, b) => b.n - a.n || KEPT.indexOf(a.what) - KEPT.indexOf(b.what));
}
/** Iron that a town needs in its stores for the tools it wants, as long as it has a blacksmith and a forge. */
export function ironFor(w: World, town: TownId): number {
  const l = forgesOf(w, town); if (!l.length || !smiths(w, town).is) return 0; let n = 0; for (const q of short(w, town, true)) n += q.n * MAKES[q.what].cost.iron!; return Math.max(0, n - inOne(l, 'iron'));
}
/** Wood that may go to the forge: what is over the fire's, and none while a roof waits for some. */
export function woodFor(w: World, town: TownId): number {
  for (const x of others.homes.atWork(w, town)) { const b = BUILDS[builtOf(x)]; if (!isDown(x) && b.of === 'wood' && b.walls && (x.holds?.wood ?? 0) + Number(x.n.built ?? 0) * (b.per ?? 1) < b.n) return 0; }
  let n = -KEEP; for (const x of storesOf(w, town)) n += x.holds?.wood ?? 0; return Math.max(0, n);
}
export const worksAt = (w: World, x: Thing, but?: Person): Person | null => { for (const p of peopleOf(w)) if (p !== but && p.land === x.land) { const s = p.plan?.steps[0]; if (s?.do === 'act' && s.act.on === x.id && isForging(s.act.kind)) return p; } return null; };
export const makes = (x: Thing, what: Kept): Act => ({ kind: `iron/${what}`, on: x.id, need: FORGING, trade: 'smith', worth: WORTH.iron });
const whatOf = (kind: Kind): Kept | null => { const k = kind.slice(5) as Kept; return kind.startsWith('iron/') && Object.hasOwn(MAKES, k) ? k : null; };
export const isForging = (kind: Kind): boolean => whatOf(kind) !== null;
const inIt = (x: Thing, what: Kept): boolean => (x.holds?.iron ?? 0) >= MAKES[what].cost.iron! && (x.holds?.wood ?? 0) >= MAKES[what].cost.wood!;
/** Why somebody cannot make it there, or null. */
function cannot(w: World, p: Person, x: Thing, what: Kept): Say | null {
  if (!isSmith(w, p)) return { key: p.aim === 'smith' ? 'jobs/level-smith' : 'jobs/only-smith' }; if (!inIt(x, what)) return say('needs', { iron: MAKES[what].cost.iron!, wood: MAKES[what].cost.wood! }); return worksAt(w, x, p) ? say('busy') : null;
}
export function atForge(w: World, p: Person): Offer[] {
  const out: Offer[] = []; const c = placeOf(w, p);
  for (const x of thingsOf(w, p.land, 'homes/forge')) if (apart2(x.at, c) <= REACH && sideOf(w, p.land, x.at) === sideOf(w, p.land, c) && !others.homes.downOf(w, x)) for (const what of KEPT) { const no = cannot(w, p, x, what); out.push({ act: makes(x, what), say: say(what), cost: MAKES[what].cost, rank: !no ? 4 : what === 'axe' && no.key === 'iron/needs' ? 2 : 8, /* a blacksmith always sees one of them, with what it needs */ ...(no ? { whyNot: no } : {}) }); }
  return out;
}
/** The forge an act is at, while it is one they can do. */
export function forgeAt(w: World, p: Person, act: Act): Thing | null { const x = typeof act.on === 'string' ? w.things[act.on] : undefined; const what = whatOf(act.kind); const c = placeOf(w, p); return x?.kind === 'homes/forge' && what && x.land === p.land && apart2(x.at, c) <= REACH && sideOf(w, p.land, x.at) === sideOf(w, p.land, c) && isSmith(w, p) && inIt(x, what) ? x : null; }
/** The tool is finished: what it cost goes out of the forge, and it goes on their belt. When they have one of its kind the better one stays with them, and the other lies in the forge. */
export function forged(w: World, p: Person, act: Act): Effect[] {
  const x = forgeAt(w, p, act); if (!x) return []; const what = whatOf(act.kind)!; const level = Math.max(2, others.jobs.level(w, p.id, 'smith') - 3) as Rank; const made: Made = { what, level, left: others.hands.LEVELS[what][level].uses }; const old = has(p, what) ? others.hands.madeOf(p, what) : null; const keeps = !old || old.level < level;
  return [{ do: 'pay', at: x.id, cost: MAKES[what].cost, then: [...(old ? [{ do: 'tool', at: x.id, put: keeps ? old : made } satisfies Effect] : []), ...(keeps ? others.hands.gets(p, made) : [])] }, { do: 'news', weight: 2, who: [p.id], at: x.at, land: p.land, say: say('made', { name: p.name, what }) }];
}
/** Two at one forge: whoever is played stays, else the first of them. */
export function oneEach(w: World, l: readonly Person[]): Effect[] {
  const at = new Map<ThingId, Person>(); const out: Effect[] = [];
  for (const p of l) { const s = p.plan?.steps[0]; if (s?.do !== 'act' || !isForging(s.act.kind)) continue; const on = s.act.on as ThingId; const q = at.get(on); if (!q) { at.set(on, p); continue; } const goes = p.by && !q.by ? q : p; if (goes === q) at.set(on, p); out.push({ do: 'plan', who: goes.id, plan: null }); }
  return out;
}
/** Does one tool more go into this store? */
export const fits = (x: Thing): boolean => filled(x) + ROOM.tool <= (x.room ?? 1e9);
/** Somebody is set to toolmaking and makes nothing just now: why. The first reason that holds. `food`: the next morning's food is still missing. */
export function idle(w: World, p: Person, food: boolean): string | null {
  if (p.aim !== 'smith' || !isGrown(w, p)) return null; const town = p.stays ?? p.town; const is = isSmith(w, p); if (food) return 'food'; const l = forgesOf(w, town); if (is && !l.length) return 'forge';
  if (!is) return 'enough'; const q = short(w, town, true); if (!q.length || !storesOf(w, town).some(fits)) return 'enough'; const { cost } = MAKES[q[0].what]; let iron = inOne(l, 'iron'); for (const x of storesOf(w, town)) iron += x.holds?.iron ?? 0; if (iron < cost.iron!) return 'iron';
  return inOne(l, 'wood') + woodFor(w, town) < cost.wood! ? 'wood' : null;
}
/** The number of a tool as the panel sends it. */
export function kept(w: World, by: string, d: { town?: unknown; what?: unknown; n?: unknown } | null, s: Slice): Effect[] {
  if (!d || typeof d !== 'object' || typeof d.town !== 'string' || !Object.hasOwn(w.towns, d.town) || !KEPT.includes(d.what as Kept) || !Number.isInteger(d.n) || (d.n as number) < 0 || (d.n as number) > TOP) return []; const town = d.town as TownId; const old = s.keep[town] ?? {};
  if (by === 'u0') return []; return [{ do: 'slice', value: { ...s, keep: { ...s.keep, [town]: { ...old, [d.what as Kept]: d.n as number } } } satisfies Slice }];
}
export type { Town };

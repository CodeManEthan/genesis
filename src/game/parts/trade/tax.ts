/* What of a town's work goes to its city: so many of ten of what is new in a store. And which goods are not new, because they lay in a store before. */
import { FEEDS, MEAL, ROOM, SIZE, type Effect, type Good, type Goods, type Job, type LandId, type Moved, type PartName, type Person, type Thing, type ThingId, type Tool, type Town, type TownId, type World } from '../../types.ts';
import { feeds, fitsIn, headsOf, moves, peopleIn, stock, storesOf, thingsOf } from '../../core.ts';
import { offers as others } from '../../offers.ts';
import { joined } from './joined.ts';
import { pileOf } from './pile.ts';
import { MOST, isWare, type Ware } from './price.ts';
import { sliceOf, type Slice } from './slice.ts';
import { ended } from './trip.ts';

const NOTHING: Effect[] = [];
export const pair = (a: TownId, b: TownId): string => (Number(a.slice(1)) < Number(b.slice(1)) ? `${a}|${b}` : `${b}|${a}`);
export const isShut = (w: World, a: TownId, b: TownId): boolean => { const { shut } = sliceOf(w); return !!shut && shut.includes(pair(a, b)); };
export const taxOf = (w: World, town: TownId, what: Ware): number => sliceOf(w).tax?.[town]?.[what] ?? 0;
/** Is there a town it may trade with? Without one no tax is taken. */
export const trades = (w: World, town: TownId): boolean => { const l = joined(w, town); if (!sliceOf(w).shut) return l.length > 0; for (const o of l) if (!isShut(w, town, o)) return true; return false; };
/** Whose work brings it in: what there is to eat, and what comes with it. Of nothing else does a town want so much and no more. */
const BRINGS: Readonly<Partial<Record<Ware, Job>>> = { food: 'forager', fish: 'fisher', oil: 'fisher', roast: 'hunter', hide: 'hunter' };
const early = new WeakMap<World, Map<LandId, { tax: Slice['tax']; aims: number; all: readonly Person[]; l: readonly Person[] }>>(); const NOBODY: readonly Person[] = [];
/** Whoever has the profession that brings in something to eat their town taxes, or what comes with it, lives a far hour before the others. A town keeps so much to eat and no more, whatever it is: by the hour the others fill that up with berries before a fisher at the end of the list is asked, who then never fishes, and the city has nothing to sell. Near, all of them ask within the same moments. Not so a blacksmith or a builder: whoever comes first does what everybody can do as well, and one who came first cooked every hour and forged nothing. */
export function first(w: World, land: LandId): readonly Person[] {
  const { tax } = sliceOf(w); if (!tax) return NOBODY; let m = early.get(w); if (!m) early.set(w, m = new Map()); const all = peopleIn(w, land); const had = m.get(land); if (had && had.tax === tax && had.aims === moves.aims && had.all === all) return had.l;
  const jobs = new Map<string, Set<Job | undefined>>(); for (const t in tax) jobs.set(t, new Set(Object.keys(tax[t as TownId]).map((k) => BRINGS[k as Ware]))); const now = all.filter((p) => p.aim && jobs.get(p.town)?.has(p.aim));
  const l = !now.length ? NOBODY : had && had.l.length === now.length && now.every((p, i) => p === had.l[i]) ? had.l : now; m.set(land, { tax, aims: moves.aims, all, l }); return l;
}
/** Would its stores hold less than two days of meals without so many portions? Then nothing to eat goes to the city. */
export const isLittle = (w: World, town: TownId, less = 0): boolean => feeds(stock(w, town)) - less < 2 * MEAL * headsOf(w, town);

const isPerson = (x: Thing | Person): x is Person => x.id[0] === 'p';
/** Whatever comes out of one of these was in a town already: its stores, its pile, and what is built there and gives half back when it is taken down. */
const settled = (x: Thing | Person): boolean => !isPerson(x) && (x.kind === 'life/store' || x.kind === 'trade/pile' || x.kind.startsWith('homes/'));
const isStore = (x: Thing | Person): x is Shop => !isPerson(x) && x.kind === 'life/store' && x.town !== null;
const home = (p: Person): TownId => p.stays ?? p.town;
/** Whoever puts it there, by their arms or by what they pull. */
const by = (w: World, l: readonly Moved[]): Person | null => { for (const { at, n } of l) if (n < 0) { if (isPerson(at)) return at; if (at.puller) return w.people[at.puller] ?? null; } return null; };
const isNew = (m: Moved): boolean => !!m.made && m.made.level >= 2 && m.what !== 'bow' && m.made.left === (others.hands.LEVELS as Readonly<Record<string, Readonly<Record<number, { uses: number }>>>>)[m.what]?.[m.made.level]?.uses;

/** Most of what changes hands is neither to be taxed nor to be remembered: something was eaten, or is new in somebody's arms, or goes into a store that nothing is taken from. It is so when nothing in the list is a new piece for the city, a cart on a trip or a holder of whom something is remembered, and nothing came out of a store into somebody's arms, nor from a building that is taken down (`isOld`). */
function isPlain(w: World, s: Slice, l: readonly Moved[], isOld: boolean): boolean {
  let out = false; let to = false; for (const m of l) {
    const { at, what, n } = m; if (m.made) { if (isNew(m) || (n < 0 && s.trips && Object.hasOwn(s.trips, at.id))) return false; continue; } // of tools only new ones of iron count
    if (settled(at)) { if (n < 0) out = true; else if ( (isStore(at) && (what === 'gold' || (isWare(what) && taxOf(w, at.town, what) > 0)))) return false; }
    else { if (s.old?.[at.id]?.[what as Good] || (n < 0 && s.trips && Object.hasOwn(s.trips, at.id))) return false; if (n > 0) { if (isOld) return false; to = true; } }
  } return !out || !to;
}
/** What one list comes to, while it is worked out: the effects, the room that is taken in a pile by then, and the tenths that are left. */
interface Sum { w: World; s: Slice; out: Effect[]; taken: Map<ThingId, number> | null; rest: { town: TownId; what: Ware; n: number }[] }
type Shop = Thing & { town: TownId };
/** So many of ten, with what was left over before, in tenths: the whole ones go to the pile now. -1 when nothing is taken. */
function taxed(w: World, s: Slice, x: Shop, what: Ware, n: number, rest: number | undefined): number {
  const k = taxOf(w, x.town, what); if (!k || !trades(w, x.town)) return -1; const sum = (rest ?? s.rest?.[x.town]?.[what] ?? 0) + n * k; const eaten = FEEDS[what as Good]; return eaten && isLittle(w, x.town, Math.floor(sum / MOST.tax) * eaten) ? -1 : sum;
}
function tax(c: Sum, x: Shop, what: Ware, n: number): number {
  const had = c.rest.find((r) => r.town === x.town && r.what === what); const sum = taxed(c.w, c.s, x, what, n, had?.n); if (sum < 0) return 0; const left = sum % MOST.tax; if (had) had.n = left; else c.rest.push({ town: x.town, what, n: left }); return Math.floor(sum / MOST.tax);
}
const space = (c: Sum, pile: Thing): number => fitsIn(pile, 'wood') * SIZE.wood - (c.taken?.get(pile.id) ?? 0);
function toPile(c: Sum, x: Shop, what: Good, n: number): void {
  const pile = n > 0 && pileOf(c.w, x.town); if (!pile) return; const had = c.taken?.get(pile.id) ?? 0; const k = Math.min(n, x.holds?.[what] ?? 0, what === 'gold' ? fitsIn(pile, 'gold') : Math.max(0, fitsIn(pile, what) - Math.ceil(had / SIZE[what]))); if (k <= 0) return;
  if (what !== 'gold') (c.taken ??= new Map()).set(pile.id, had + k * SIZE[what]); c.out.push({ do: 'goods', at: x.id, what, n: -k }, { do: 'goods', at: pile.id, what, n: k });
}
/** The tenths that are left are written down last. They are another with nearly every load, and nothing that is kept beside the world goes by them. */
function withRest(c: Sum): Effect[] { for (const { town, what, n } of c.rest) c.out.push({ do: 'slice', path: ['rest', town, what], value: n || undefined, still: 1, quiet: 1 }); return c.out; }
/** Goods and tools have changed hands. What came out of a store or a pile is remembered by who holds it (`old`, `had`), goes along with it, and goes in first when it is put down: so whatever way it takes, nothing is counted twice. What is new in a store is taxed. Only in a land with a city's pile: anywhere else this ends with its first line. */
export function moved(w: World, l: readonly Moved[], part: PartName | null): Effect[] {
  if (!thingsOf(w, l[0].at.land, 'trade/pile').length) return NOTHING; const s = sliceOf(w); const isOld = part === 'trade' || part === 'homes'; /* what a trade brings was bought, and what a building gives back was there */ if (isPlain(w, s, l, isOld)) return NOTHING;
  const [m0, m1] = l; if (l.length === 2 && !isOld && isPerson(m0.at) && !m0.made && m0.n < 0 && m1.n > 0 && !m1.made && m0.what === m1.what && m0.what !== 'gold' && isWare(m0.what) && isStore(m1.at) && !s.old?.[m0.at.id]?.[m0.what as Good]) { // the commonest of all by far: somebody puts in what they have made or gathered
    const x = m1.at; if (home(m0.at) !== x.town) return NOTHING; const sum = taxed(w, s, x, m0.what, m1.n, undefined); if (sum < 0) return NOTHING; const c: Sum = { w, s, out: [], taken: null, rest: [{ town: x.town, what: m0.what, n: sum % MOST.tax }] }; toPile(c, x, m0.what as Good, Math.floor(sum / MOST.tax)); return withRest(c);
  }
  const c: Sum = { w, s, out: [], taken: null, rest: [] }; const { out } = c; const mind = memory(s); const stranger = by(w, l);
  let one = true; for (const m of l) if (m.what !== l[0].what) one = false; /* nearly always */ for (const what of one ? [l[0].what] : new Set(l.map((m) => m.what))) {
    const all = one ? l : l.filter((m) => m.what === what);
    if (what === 'gold') { for (const { at, n } of all) if (n > 0 && isStore(at)) toPile(c, at, 'gold', n); continue; } // all of it is the city's
    if (!isWare(what)) continue;
    if (all[0].made) {
      let old = 0; for (const m of all) if (m.n < 0 && isNew(m) && (mind.had(m.at.id, what as Tool, -1) || settled(m.at))) old++;
      for (const m of all) if (m.n > 0 && isNew(m)) {
        const { at } = m; const place = !isPerson(at) && (at.kind === 'life/store' || at.kind === 'homes/forge') && at.town ? (at as Shop) : null; if (old > 0 || isOld) { old--; if (!place) mind.had(at.id, what as Tool, 1); continue; }
        if (!place || (stranger && home(stranger) !== place.town) || !tax(c, place, what, 1)) continue; const pile = pileOf(w, place.town); const i = place.tools?.findLastIndex((q) => q.what === what && q.level === m.made!.level && q.left === m.made!.left) ?? -1; if (!pile || i < 0 || space(c, pile) < ROOM.tool) continue;
        (c.taken ??= new Map()).set(pile.id, (c.taken.get(pile.id) ?? 0) + ROOM.tool); out.push({ do: 'tool', at: place.id, take: i }, { do: 'tool', at: pile.id, put: { ...place.tools![i] } });
      }
      continue;
    }
    const good = what as Ware & Good; let old = 0; for (const { at, n } of all) if (n < 0) old += settled(at) ? -n : mind.less(at.id, good, -n);
    for (const { at, n } of all) if (n > 0) {
      const a = isOld ? n : Math.min(old, n); old -= a; if (!isStore(at)) { if (a && !settled(at)) mind.more(at.id, good, a); continue; }
      if (n > a && !(stranger && home(stranger) !== at.town)) toPile(c, at, good, tax(c, at, good, n - a));
    }
    for (const { at } of all) if (!settled(at)) mind.most(at.id, good, (isPerson(at) ? at.load : at.holds)?.[good] ?? 0);
  }
  mind.after(out); if (part !== 'trade') out.push(...ended(s, l)); return withRest(c);
}
/** One thing in the slice another. Whatever goes by the load is written down like this: a load costs the same however many carry something. */
export const noted = (value: unknown, ...path: string[]): Effect => ({ do: 'slice', path, value, still: 1 });
/** Of `old` and `had`, which hold something for everybody who carries: what is empty goes at the end of the hour, and not with the load. */
const held = (value: unknown, ...path: string[]): Effect => ({ do: 'slice', path, value, still: 1, stays: 1, quiet: 1 });
/** What is known of goods and tools that are not new, by who holds them. Nothing of it is changed in the world: `after` is what is another then. */
function memory(s: Slice) {
  let old: Map<string, Partial<Record<Good, number>>> | null = null; let had: Map<string, Tool[]> | null = null; /* mostly nothing is another */ const of = (id: string): Partial<Record<Good, number>> | undefined => old?.get(id) ?? s.old?.[id]; const goods = (id: string, g: Good, n: number): void => { const now = { ...of(id) }; if (n > 0) now[g] = n; else delete now[g]; (old ??= new Map()).set(id, now); };
  return {
    more: (id: string, g: Good, n: number): void => goods(id, g, (of(id)?.[g] ?? 0) + n),
    /** So many go: those that are not new first. How many of them are none. */
    less(id: string, g: Good, n: number): number { const was = of(id)?.[g] ?? 0; const k = Math.min(n, was); if (k) goods(id, g, was - k); return k; },
    most(id: string, g: Good, n: number): void { if ((of(id)?.[g] ?? 0) > n) goods(id, g, n); },
    had(id: string, what: Tool, n: 1 | -1): boolean { const l = had?.get(id) ?? s.had?.[id] ?? []; const i = l.indexOf(what); if (n < 0 && i < 0) return false; (had ??= new Map()).set(id, n > 0 ? [...l, what] : l.filter((_, k) => k !== i)); return true; },
    after(out: Effect[]): Effect[] { if (old) for (const [id, g] of old) out.push(held(Object.keys(g).length ? g : undefined, 'old', id)); if (had) for (const [id, l] of had) out.push(held(l.length ? l : undefined, 'had', id)); return out; },
  };
}
/** Once an hour: whoever is gone, or has no more of it, is forgotten. */
export function tidied(w: World, land: LandId): Effect[] {
  const s = sliceOf(w); if (!s.old && !s.had) return NOTHING; const mind = memory(s); const at = (id: string): Person | Thing | undefined => (id[0] === 'p' ? w.people[id as Person['id']] : w.things[id as ThingId]); /* each land looks after its own, and any of them after what is gone */ const ours = (id: string): boolean => (at(id)?.land ?? land) === land; const holds = (id: string): Goods => { const x = at(id); return (!x ? null : isPerson(x) ? x.load : x.holds) ?? {}; };
  for (const id in s.old) if (ours(id)) { const g = holds(id); for (const k in s.old[id]) mind.most(id, k as Good, g[k as Good] ?? 0); }
  for (const id in s.had) if (ours(id)) for (const what of s.had[id]) { const p = w.people[id as Person['id']]; const l = p ? (p.kit?.[what] ? [{ what, ...p.kit[what]! }] : []) : w.things[id as ThingId]?.tools ?? []; if (!l.some((m) => m.what === what && isNew({ at: p, what, n: 1, made: m }))) mind.had(id, what, -1); }
  return [...mind.after([]), ...(['old', 'had'] as const).filter((k) => s[k] && !Object.keys(s[k]!).length).map((k) => noted(undefined, k))];
}
/** Does the city take less than it is told to, because its people have too little to eat? */
export const eatsUp = (w: World, t: Town): boolean => isLittle(w, t.id) && storesOf(w, t.id).length > 0 && Object.keys(sliceOf(w).tax?.[t.id] ?? {}).some((k) => FEEDS[k as Good]);

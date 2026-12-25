/* What of a town's work goes to its city: so many of ten of what is new in a store. And which goods are not new, because they lay in a store before. */
import { FEEDS, MEAL, ROOM, SIZE, type Effect, type Good, type Goods, type LandId, type Moved, type PartName, type Person, type Thing, type ThingId, type Tool, type Town, type TownId, type World } from '../../types.ts';
import { feeds, fitsIn, headsOf, stock, storesOf, thingsOf } from '../../core.ts';
import { offers as others } from '../../offers.ts';
import { joined } from './joined.ts';
import { pileOf } from './pile.ts';
import { MOST, isWare, type Ware } from './price.ts';
import { sliceOf, type Slice } from './slice.ts';
import { ended } from './trip.ts';

const NOTHING: Effect[] = [];
export const pair = (a: TownId, b: TownId): string => (Number(a.slice(1)) < Number(b.slice(1)) ? `${a}|${b}` : `${b}|${a}`);
export const isShut = (w: World, a: TownId, b: TownId): boolean => !!sliceOf(w).shut?.includes(pair(a, b));
export const taxOf = (w: World, town: TownId, what: Ware): number => sliceOf(w).tax?.[town]?.[what] ?? 0;
/** Is there a town it may trade with? Without one no tax is taken. */
export const trades = (w: World, town: TownId): boolean => { for (const o of joined(w, town)) if (!isShut(w, town, o)) return true; return false; };
/** Would its stores hold less than two days of meals without so many portions? Then nothing to eat goes to the city. */
export const isLittle = (w: World, town: TownId, less = 0): boolean => feeds(stock(w, town)) - less < 2 * MEAL * headsOf(w, town);

const isPerson = (x: Thing | Person): x is Person => x.id[0] === 'p';
/** Whatever comes out of one of these was in a town already: its stores, its pile, and what is built there and gives half back when it is taken down. */
const settled = (x: Thing | Person): boolean => !isPerson(x) && (x.kind === 'life/store' || x.kind === 'trade/pile' || x.kind.startsWith('homes/'));
const isStore = (x: Thing | Person): x is Thing & { town: TownId } => !isPerson(x) && x.kind === 'life/store' && x.town !== null;
const home = (p: Person): TownId => p.stays ?? p.town;
/** Whoever puts it there, by their arms or by what they pull. */
const by = (w: World, l: readonly Moved[]): Person | null => { for (const { at, n } of l) if (n < 0) { if (isPerson(at)) return at; if (at.puller) return w.people[at.puller] ?? null; } return null; };
const isNew = (m: Moved): boolean => !!m.made && m.made.level >= 2 && m.what !== 'bow' && m.made.left === (others.hands.LEVELS as Readonly<Record<string, Readonly<Record<number, { uses: number }>>>>)[m.what]?.[m.made.level]?.uses;

/** Goods and tools have changed hands. What came out of a store or a pile is remembered by who holds it (`old`, `had`), goes along with it, and goes in first when it is put down: so whatever way it takes, nothing is counted twice. What is new in a store is taxed. Only in a land with a city's pile: anywhere else this ends with its first line. */
export function moved(w: World, l: readonly Moved[], part: PartName | null): Effect[] {
  const land: LandId = l[0].at.land; if (!thingsOf(w, land, 'trade/pile').length) return NOTHING; const out: Effect[] = []; const s0 = sliceOf(w); const mind = memory(s0); const stranger = by(w, l); const taken: Record<string, number> = {}; const rest = new Map<string, number>();
  /** So many of ten, with what was left over before: how many whole ones go to the pile now. */
  const tax = (x: Thing & { town: TownId }, what: Ware, n: number): number => {
    const k = taxOf(w, x.town, what); if (!k || !trades(w, x.town)) return 0; const key = `${x.town}|${what}`; const sum = (rest.get(key) ?? s0.rest?.[x.town]?.[what] ?? 0) + n * k; const due = Math.floor(sum / MOST.tax);
    const eaten = FEEDS[what as Good]; if (eaten && isLittle(w, x.town, due * eaten)) return 0; rest.set(key, sum % MOST.tax); return due;
  };
  const isOld = part === 'trade' || part === 'homes'; // what a trade brings was bought, and what a building gives back was there
  const kinds = new Set(l.map((m) => m.what)); for (const what of kinds) {
    const all = l.filter((m) => m.what === what);
    if (what === 'gold') { for (const { at, n } of all) if (n > 0 && isStore(at)) toPile(at, 'gold', n); continue; } // all of it is the city's
    if (!isWare(what)) continue;
    if (all[0].made) {
      let old = 0; for (const m of all) if (m.n < 0 && isNew(m) && (mind.had(m.at.id, what as Tool, -1) || settled(m.at))) old++;
      for (const m of all) if (m.n > 0 && isNew(m)) {
        const { at } = m; const place = !isPerson(at) && (at.kind === 'life/store' || at.kind === 'homes/forge') && at.town ? (at as Thing & { town: TownId }) : null; if (old > 0 || isOld) { old--; if (!place) mind.had(at.id, what as Tool, 1); continue; }
        if (!place || (stranger && home(stranger) !== place.town) || !tax(place, what, 1)) continue; const pile = pileOf(w, place.town); const i = place.tools?.findLastIndex((q) => q.what === what && q.level === m.made!.level && q.left === m.made!.left) ?? -1; if (!pile || i < 0 || space(pile) < ROOM.tool) continue;
        taken[pile.id] = (taken[pile.id] ?? 0) + ROOM.tool; out.push({ do: 'tool', at: place.id, take: i }, { do: 'tool', at: pile.id, put: { ...place.tools![i] } });
      }
      continue;
    }
    const good = what as Ware & Good; let old = 0; for (const { at, n } of all) if (n < 0) old += settled(at) ? -n : mind.less(at.id, good, -n);
    for (const { at, n } of all) if (n > 0) {
      const a = isOld ? n : Math.min(old, n); old -= a; if (!isStore(at)) { if (a && !settled(at)) mind.more(at.id, good, a); continue; }
      if (n > a && !(stranger && home(stranger) !== at.town)) toPile(at, good, tax(at, good, n - a));
    }
    for (const { at } of all) if (!settled(at)) mind.most(at.id, good, (isPerson(at) ? at.load : at.holds)?.[good] ?? 0);
  }
  function space(pile: Thing): number { return fitsIn(pile, 'wood') * SIZE.wood - (taken[pile.id] ?? 0); }
  function toPile(x: Thing & { town: TownId }, what: Good, n: number): void {
    const pile = n > 0 && pileOf(w, x.town); if (!pile) return; const k = Math.min(n, x.holds?.[what] ?? 0, what === 'gold' ? fitsIn(pile, 'gold') : Math.max(0, fitsIn(pile, what) - Math.ceil((taken[pile.id] ?? 0) / SIZE[what]))); if (k <= 0) return;
    if (what !== 'gold') taken[pile.id] = (taken[pile.id] ?? 0) + k * SIZE[what]; out.push({ do: 'goods', at: x.id, what, n: -k }, { do: 'goods', at: pile.id, what, n: k });
  }
  const s = mind.after() ?? s0; const s1 = part === 'trade' ? s : ended(s, l); if (s1 !== s0 || rest.size) out.push({ do: 'slice', value: withRest(s1, rest), still: 1 }); return out;
}
function withRest(s: Slice, rest: ReadonlyMap<string, number>): Slice {
  if (!rest.size) return s; const all = { ...s.rest }; for (const [k, n] of rest) { const [t, what] = k.split('|') as [TownId, Ware]; const of = { ...all[t] }; if (n) of[what] = n; else delete of[what]; if (Object.keys(of).length) all[t] = of; else delete all[t]; }
  const out = { ...s, rest: all }; if (!Object.keys(all).length) delete (out as Slice).rest; return out;
}
/** What is known of goods and tools that are not new, by who holds them. Nothing of it is changed in the world: `after` is the slice as it is then, or null when it is the same. */
function memory(s: Slice) {
  let old = s.old ?? {}; let had = s.had ?? {}; let is = false; const goods = (id: string, g: Good, n: number): void => { const now = { ...old[id] }; if (n > 0) now[g] = n; else delete now[g]; old = { ...old, [id]: now }; if (!Object.keys(now).length) delete old[id]; is = true; };
  return {
    more: (id: string, g: Good, n: number): void => goods(id, g, (old[id]?.[g] ?? 0) + n),
    /** So many go: those that are not new first. How many of them are none. */
    less(id: string, g: Good, n: number): number { const k = Math.min(n, old[id]?.[g] ?? 0); if (k) goods(id, g, old[id][g]! - k); return k; },
    most(id: string, g: Good, n: number): void { if ((old[id]?.[g] ?? 0) > n) goods(id, g, n); },
    had(id: string, what: Tool, n: 1 | -1): boolean { const l = had[id] ?? []; const i = l.indexOf(what); if (n < 0 && i < 0) return false; const now = n > 0 ? [...l, what] : l.filter((_, k) => k !== i); had = { ...had, [id]: now }; if (!now.length) delete had[id]; is = true; return true; },
    after(): Slice | null { if (!is) return null; const out = { ...s, old, had } as Slice; if (!Object.keys(old).length) delete out.old; if (!Object.keys(had).length) delete out.had; return out; },
  };
}
/** Once an hour: whoever is gone, or has no more of it, is forgotten. */
export function tidied(w: World): Effect[] {
  const s = sliceOf(w); if (!s.old && !s.had) return NOTHING; const mind = memory(s); const holds = (id: string): Goods => (id[0] === 'p' ? w.people[id as Person['id']]?.load : w.things[id as ThingId]?.holds) ?? {};
  for (const id in s.old) { const g = holds(id); for (const k in s.old[id]) mind.most(id, k as Good, g[k as Good] ?? 0); }
  for (const id in s.had) for (const what of s.had[id]) { const p = w.people[id as Person['id']]; const l = p ? (p.kit?.[what] ? [{ what, ...p.kit[what]! }] : []) : w.things[id as ThingId]?.tools ?? []; if (!l.some((m) => m.what === what && isNew({ at: p, what, n: 1, made: m }))) mind.had(id, what, -1); }
  const out = mind.after(); return out ? [{ do: 'slice', value: out, still: 1 }] : NOTHING;
}
/** Does the city take less than it is told to, because its people have too little to eat? */
export const eatsUp = (w: World, t: Town): boolean => isLittle(w, t.id) && storesOf(w, t.id).length > 0 && Object.keys(sliceOf(w).tax?.[t.id] ?? {}).some((k) => FEEDS[k as Good]);

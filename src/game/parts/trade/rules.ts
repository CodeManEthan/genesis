/* Trade: gold to break from rocks, dry country, and what a city takes, sells and buys. Two towns trade when a road joins them. */
import { DAY, type Act, type Cell, type Effect, type LandId, type Offer, type Part, type PartEntry, type Person, type PersonId, type Say, type Thing, type Town, type TownId, type World } from '../../types.ts';
import { apart2, cellOf, fitsIn, heartOf, holdsYet, isGrown, placeOf, sideOf, traitLevel } from '../../core.ts';
import { FULL, has } from '../../having.ts';
import { offers as others } from '../../offers.ts';
import { GOLD_ROCKS, REACH, breaking, broken, dry, dryAt, layOf, rockAt, rocks, type Rock } from './gold.ts';
import { areJoined, joined, joins } from './joined.ts';
import { goldOf, kept, pileOf } from './pile.ts';
import { GOLD, MOST, PRICE, isWare, type Ware } from './price.ts';
import { sliceOf, type Slice } from './slice.ts';
import { eatsUp, first, isShut, moved, noted, pair, taxOf, tidied } from './tax.ts';
import { STEPS, canGo, crewOf, done as tripDone, hourly, isGuest, isOnWay, next, onTrip, played, ready as tripReady, says } from './trip.ts';
import { text } from './words.ts';

export { sliceOf, type Slice } from './slice.ts';
const say = (key: string, w0?: Say['with']): Say => ({ key: `trade/${key}`, ...(w0 ? { with: w0 } : {}) });

/* ---- what the player has set ---- */
const buysOf = (w: World, town: TownId, what: Ware): number => sliceOf(w).buy?.[town]?.[what] ?? 0;
const wantsGold = (w: World, town: TownId): number => sliceOf(w).gold?.[town] ?? GOLD;
const isOpen = (w: World, a: TownId, b: TownId): boolean => areJoined(w, a, b) && !isShut(w, a, b);

/** One of the slice's records with something in it another, or out of it; and what is empty goes. */
function withIn<K extends 'tax' | 'buy' | 'who' | 'gold'>(s: Slice, k: K, town: TownId, v: NonNullable<Slice[K]>[TownId] | null): Slice {
  const all = { ...s[k] } as Record<TownId, unknown>; if (v === null) delete all[town]; else all[town] = v; const out = { ...s, [k]: all } as Slice; if (!Object.keys(all).length) delete out[k]; return out;
}
function counted(s: Slice, k: 'tax' | 'buy', town: TownId, what: Ware, n: number): Slice { const l = { ...s[k]?.[town] }; if (n) l[what] = n; else delete l[what]; return withIn(s, k, town, Object.keys(l).length ? l : null); }
function entry(w: World, e: PartEntry): Effect[] {
  if (!e.d || typeof e.d !== 'object') return []; const d = e.d as Record<string, unknown>; const s = sliceOf(w); const town = (x: unknown): Town | null => (typeof x === 'string' && Object.hasOwn(w.towns, x) ? w.towns[x as TownId] : null); const whole = (x: unknown, top: number): x is number => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= top;
  const set = (value: Slice): Effect[] => [{ do: 'slice', value }]; const t = town(d.town);
  switch (e.k) {
    case 'trade/tax': return t && isWare(d.what) && whole(d.n, MOST.tax) && d.n !== taxOf(w, t.id, d.what) ? set(counted(d.n ? counted(s, 'buy', t.id, d.what, 0) : s, 'tax', t.id, d.what, d.n)) : []; // what a city sells it does not buy
    case 'trade/buy': return t && isWare(d.what) && whole(d.n, MOST.buy) && d.n !== buysOf(w, t.id, d.what) && !(d.n && taxOf(w, t.id, d.what)) ? set(counted(s, 'buy', t.id, d.what, d.n)) : [];
    case 'trade/gold': return t && whole(d.n, MOST.gold) && d.n !== wantsGold(w, t.id) ? set(withIn(s, 'gold', t.id, d.n === GOLD ? null : d.n)) : [];
    case 'trade/who': {
      const p = typeof d.who === 'string' && Object.hasOwn(w.people, d.who) ? w.people[d.who as PersonId] : undefined; if (!t || !p || (d.on !== 0 && d.on !== 1)) return []; const had = crewOf(w, t.id); if (had.includes(p.id) === !!d.on || (d.on && (!canGo(w, t.id, p) || had.length >= MOST.crew))) return [];
      const l = d.on ? [...had, p.id] : had.filter((i) => i !== p.id); return set(withIn(s, 'who', t.id, l.length ? l : null));
    }
    case 'trade/road': {
      const a = town(d.a); const b = town(d.b); if (!a || !b || a === b || a.land !== b.land || (d.open !== 0 && d.open !== 1) || isShut(w, a.id, b.id) === !d.open || (!d.open && !areJoined(w, a.id, b.id))) return []; // only a road that is there can be closed
      const k = pair(a.id, b.id); const shut = d.open ? s.shut!.filter((x) => x !== k) : [...s.shut ?? [], k].sort(); const out = { ...s, shut }; if (!shut.length) delete (out as Slice).shut; return set(out);
    }
    default: return [];
  }
}

/* ---- gold ---- */
const breaks = (r: Rock): Act => ({ kind: 'trade/break', on: r.at, need: GOLD_ROCKS.need, own: 1 });
/** Where a load goes: on the cart they pull, else into the arms. Null: neither has room for all of it. */
const roomFor = (w: World, p: Person): Thing | Person | null => { const cart = p.pulls ? w.things[p.pulls] : undefined; return cart && fitsIn(cart, 'gold') >= GOLD_ROCKS.load ? cart : holdsYet(w, p, 'gold') >= GOLD_ROCKS.load ? p : null; };
/** The rock an act is at, while there is some left and they are beside it. */
function atRock(w: World, p: Person, act: Act): Rock | null { if (act.kind !== 'trade/break' || typeof act.on !== 'number') return null; const r = rockAt(w, p.land, act.on); const c = placeOf(w, p); return r && r.left > 0 && apart2(r.at, c) <= REACH && sideOf(w, p.land, c) === sideOf(w, p.land, r.at) ? r : null; }
function offersFor(w: World, p: Person): Offer[] {
  if (p.down !== null || !isGrown(w, p)) return []; const c = placeOf(w, p); const side = sideOf(w, p.land, c); const out: Offer[] = [];
  for (const r of rocks(w, p.land)) if (r.left > 0 && apart2(r.at, c) <= REACH && sideOf(w, p.land, r.at) === side) { const no = !has(p, 'pickaxe') ? { key: 'hands/needs-pickaxe' } as const : !roomFor(w, p) ? FULL : breaking(w, p.land, r.at, p, GOLD_ROCKS.hands) >= GOLD_ROCKS.hands ? say('crowded') : null; out.push({ act: breaks(r), say: say('break'), rank: no ? 6 : 3, ...(no ? { whyNot: no } : {}) }); }
  return out;
}
const ready = (w: World, p: Person, act: Act): boolean => (STEPS.includes(act.kind) ? tripReady(w, p, act) : act.kind !== 'trade/break' || (!!atRock(w, p, act) && has(p, 'pickaxe') && !!roomFor(w, p)));
function done(w: World, p: Person, act: Act): Effect[] {
  if (STEPS.includes(act.kind)) return tripDone(w, p, act);
  const r = atRock(w, p, act); const to = r && roomFor(w, p); if (!r || !to || !has(p, 'pickaxe')) return [];
  return [broken(w, p.land, r), { do: 'goods', at: to.id, what: 'gold', n: GOLD_ROCKS.load }, ...others.hands.wears(w, p, 'pickaxe')];
}

/** How much gold a city's people are still to go for by themselves. */
const goldFor = (w: World, town: TownId): number => { const x = pileOf(w, town); const n = x ? Math.min(wantsGold(w, town) - (x.holds?.gold ?? 0), fitsIn(x, 'gold')) : 0; return n > 0 && joined(w, town).length ? n : 0; };

/* ---- dry country ---- */
const SLOW = 80; const TOUGH = 5; // hundredths of the work somebody does there, and from which level on the hardy do all of it
/** Resting is no work, and goes as quickly there as anywhere. The core knows that this asks where they stand and how hardy they are: see `Beat`. */
const helps = (w: World, p: Person, kind: string): number => (kind === 'homes/rested' ? 100 : paceAt(w, p, cellOf(p.u, p.v)));
/** The same for somebody who is not there yet. */
const paceAt = (w: World, p: Person, c: Cell): number => (dry(w, p.land, c) && !(p.trait === 'hardy' && traitLevel(p) >= TOUGH) ? SLOW : 100);
/** Where the gold lies and the ground is dry is worked out when a land is measured, and not while somebody plays. Nothing is laid out for it. */
const land = (w: World, id: LandId): Effect[] => { layOf(w, id); return []; };

/** The people of a town have too little to eat for the city to take any of it. */
const little = (w: World, town: TownId): Say | null => { const t = w.towns[town]; return t && joined(w, town).length && eatsUp(w, t) ? say('little') : null; };

/* ---- food that is short ---- */
const LONG = 3 * DAY;
/** Less food than its number says, for three days on end. */
const short = (w: World, town: TownId): Say | null => { const t = sliceOf(w).low?.[town]; return t !== undefined && w.t - t >= LONG ? say('short') : null; };
/** Since when each town of a land has had less than that: only a change is written down. */
function lows(w: World, land: LandId): Effect[] {
  const { low } = sliceOf(w); const out: Effect[] = []; for (const id in w.towns) { const t = w.towns[id as TownId]; if (t.land !== land) continue; const is = others.work.hungry(w, t.id); if (is !== (low?.[t.id] !== undefined)) out.push(noted(is ? w.t : undefined, 'low', t.id)); }
  return out;
}

/* ---- two towns that a road has joined ---- */
const pairsIn = (w: World, land?: LandId): string[] => { const out: string[] = []; for (const id in w.towns) { const t = w.towns[id as TownId]; if (land && t.land !== land) continue; for (const o of joined(w, t.id)) { const k = pair(t.id, o); if (k.startsWith(`${t.id}|`)) out.push(k); } } return out; };
/** Said once for each pair, in one line when a road joins a town to several at once. */
function told(w: World, land: LandId): Effect[] {
  const l = pairsIn(w, land); if (!l.length) return []; const known = sliceOf(w).known ?? []; const fresh = l.filter((k) => !known.includes(k)); if (!fresh.length) return [];
  const [a, b] = fresh[0].split('|').map((id) => w.towns[id as TownId]).sort((x, y) => Number(!x.name) - Number(!y.name)); // one with a name first
  return [noted([...known, ...fresh], 'known'), { do: 'news', weight: 3, who: [], at: heartOf(w, a), land, say: b.name ? say('joined', { a: a.name, b: b.name }) : a.name ? say('joined-camp', { a: a.name }) : say('joined-camps') }];
}
/** Nothing is said of towns that were joined already in a world from before the part. */
function upgrade(slice: unknown, from: number, w: World): unknown { if (from >= 1) return slice; const known = pairsIn(w); return known.length ? { ...(slice as Slice | undefined), known } : slice; }

/** Once an hour, at its end: the piles, what is known of goods that are not new, food that is short, the trips, and towns that a road has joined. */
const over = (w: World, land: LandId): Effect[] => [...kept(w, land), ...tidied(w, land), ...lows(w, land), ...hourly(w, land), ...told(w, land)];

export const part: Part = { name: 'trade', version: 1, text, upgrade, things: { pile: { label: 'City’s pile' } }, land, entry, offers: offersFor, ready, done, helps, moved, next, over, played, first };
export const offers = {
  PRICE, LOAD: GOLD_ROCKS.load, HANDS: GOLD_ROCKS.hands, taxOf, buysOf, crewOf, wantsGold, rocks, dry, dryAt, open: isOpen,
  joined, joins, pileOf, goldOf, goldFor, breaks, paceAt, crowded: (w: World, land: LandId, r: Rock, p: Person): boolean => breaking(w, land, r.at, p, GOLD_ROCKS.hands) >= GOLD_ROCKS.hands, onTrip, isOnWay, isGuest,
  says, little, short,
};

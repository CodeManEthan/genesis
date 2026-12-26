/* The trip from one city to another: when it is worth it, who goes with what, the deal, the way home, and what becomes of a cart that stops on the way. */
import { DAY, HOUR, ROOM, SIZE, type Act, type Effect, type Good, type LandId, type Made, type Moved, type Person, type PersonId, type Plan, type Say, type Step, type Thing, type ThingId, type Town, type TownId, type World } from '../../types.ts';
import { apart2, cost, dayOf, filled, fitsIn, guestsIn, heartOf, isDark, isGrown, loads, moves, peopleOf, placeOf, reach, sideOf, stock, storesOf, thingsOf, whereIs } from '../../core.ts';
import { offers as others } from '../../offers.ts';
import { joined } from './joined.ts';
import { pileOf } from './pile.ts';
import { PRICE, WARES, isGood, type Ware } from './price.ts';
import { sliceOf, type Load, type Slice, type Trip } from './slice.ts';
import { isShut, noted, taxOf } from './tax.ts';

const say = (key: string, w0?: Say['with']): Say => ({ key: `trade/${key}`, ...(w0 ? { with: w0 } : {}) });
const MORNING = 1 * HOUR; const NOON = 5 * HOUR; const BACK = 11 * HOUR; const DUSK = 13 * HOUR; const past = (w: World): number => (w.t + HOUR) % DAY; // since 6: from 7 to 11 they set out, by 17 they are back, at 19 it is dark
const LOADS = 60; const DEAL = 200; const FULL = 24; const LEAST = 10; const SHORT = 8; const HAND = 9; // ticks, gold, pieces, and how near to a pile a cart has to stand
const DEAR = [...WARES].sort((a, b) => PRICE[b] - PRICE[a] || WARES.indexOf(a) - WARES.indexOf(b)); const sizeOf = (what: Ware): number => (isGood(what) ? SIZE[what] : ROOM.tool); const worth = (l: Load): number => { let n = 0; for (const k in l) n += l[k as Ware]! * PRICE[k as Ware]; return n; };
const isIron = (m: Made): boolean => m.level >= 2;

/* ---- what there is, and what is wanted ---- */
const inIt = (x: Thing | null | undefined, what: Ware): number => (!x ? 0 : isGood(what) ? x.holds?.[what] ?? 0 : x.tools?.reduce((n, m) => n + Number(m.what === what && isIron(m)), 0) ?? 0);
const has = (w: World, town: TownId, what: Ware): number => { if (isGood(what)) return stock(w, town)[what] ?? 0; let n = 0; for (const x of storesOf(w, town)) n += inIt(x, what); return n; };
const buysOf = (w: World, town: TownId, what: Ware): number => sliceOf(w).buy?.[town]?.[what] ?? 0;
/** While the hour is worked out, the trips as they are by then: two cities asked one after the other do not both send for the same fish. */
let asked: [ThingId, Trip][] | null = null;
const trips = (w: World): [ThingId, Trip][] => { if (asked) return asked; const l = sliceOf(w).trips; return l ? (Object.entries(l) as [ThingId, Trip][]) : NONE; }; const NONE: [ThingId, Trip][] = [];
/** What others are on the way with counts as if it were there: bought by a town, sold to it, and paid. */
function coming(w: World, town: TownId, what: Ware, but: ThingId | null): number { let n = 0; for (const [id, t] of trips(w)) if (id !== but) n += (t.to === town && t.is !== 'home' ? t.sell[what] ?? 0 : 0) + (t.from === town ? t.buy[what] ?? 0 : 0); return n; }
const wants = (w: World, town: TownId, what: Ware, but: ThingId | null = null): number => { const n = buysOf(w, town, what); return n ? Math.max(0, n - has(w, town, what) - coming(w, town, what, but)) : 0; };
/** What of a pile or its gold somebody is to load who has not been there yet, and what others are on the way for. `by`: only those who set out before it. */
function promised(w: World, town: TownId, what: Ware | 'gold', but: ThingId | null, by: Trip | null = null): number { let n = 0; for (const [id, t] of trips(w)) if (id !== but && (!by || before(id, t, but!, by))) { if (t.from === town && t.is === 'set') n += what === 'gold' ? worth(t.buy) : t.sell[what] ?? 0; if (t.to === town && t.is !== 'home') n += what === 'gold' ? worth(t.sell) : t.buy[what] ?? 0; } return n; }
const before = (a: ThingId, s: Trip, b: ThingId, t: Trip): boolean => (s.since ?? 0) !== (t.since ?? 0) ? (s.since ?? 0) < (t.since ?? 0) : Number(a.slice(1)) < Number(b.slice(1));
/** What of so much is there for a trip that has come for `own` of it: never what somebody set out for before them; and of what others set out for later, no more than what they came for. */
const leftFor = (w: World, town: TownId, what: Ware | 'gold', n: number, id: ThingId, t: Trip, own: number): number => Math.max(0, Math.min(n - promised(w, town, what, id, t), Math.max(own, n - promised(w, town, what, id))));
/** The room that is left in each store of a town. */
const roomsOf = (w: World, town: TownId): number[] => storesOf(w, town).map((x) => (x.room === undefined ? 1e9 : x.room - filled(x)));
/** So many of a size go in, at most `n`: how many, and the room is less. */
function goIn(rooms: number[], size: number, n: number): number { let k = 0; for (let i = 0; i < rooms.length && k < n; i++) { const m = Math.min(n - k, Math.max(0, Math.floor(rooms[i] / size))); rooms[i] -= m * size; k += m; } return k; }
const put = (l: Load, what: Ware, n: number): void => { if (n > 0) l[what] = (l[what] ?? 0) + n; };
/** Every ware asked for once at most: a lot is reckoned several times over, by the same numbers. */
type Of = (what: Ware) => number;
const once = (f: Of): Of => { const had: Load = {}; return (what) => had[what] ??= f(what); };
/** What is sold of all there is: the dearest first, as much as is wanted, has room and can be paid. `among`: what may be there, in this order. */
function sold(w: World, of: Of, to: TownId, gold: number, room: number, want: Of, among: readonly Ware[] = DEAR): { l: Load; left: number; more: boolean } {
  const l: Load = {}; let more = false; if (!among.length) return { l, left: gold, more }; const rooms = roomsOf(w, to); for (const what of among) { const some = of(what); if (some <= 0) continue; const n0 = Math.min(some, want(what)); if (n0 <= 0) continue; const fits = Math.min(n0, Math.floor(gold / PRICE[what])); const held = Math.min(fits, Math.floor((room) / sizeOf(what))); const n = goIn(rooms, sizeOf(what), held); if (held < fits) more = true; put(l, what, n); gold -= n * PRICE[what]; room -= n * sizeOf(what); }
  return { l, left: gold, more };
}
/** What is bought: first what is furthest under its number, as much as there is gold for, the cart holds and has room at home. */
function bought(w: World, of: Of, to: TownId, gold: number, room: number, but: ThingId | null, want: Of, among: readonly Ware[] = WARES): Load {
  const l: Load = {}; const list = among.filter((k) => buysOf(w, to, k) > 0 && of(k) > 0 && want(k) > 0); if (!list.length) return l; const part = new Map(list.map((k) => [k, (has(w, to, k) + coming(w, to, k, but)) / buysOf(w, to, k)])); const rooms = roomsOf(w, to); list.sort((a, b) => part.get(a)! - part.get(b)! || PRICE[b] - PRICE[a] || WARES.indexOf(a) - WARES.indexOf(b));
  for (const what of list) { const size = sizeOf(what) - PRICE[what] * SIZE.gold; /* the gold leaves the cart */ const n = goIn(rooms, sizeOf(what), Math.min(of(what), want(what), Math.floor(gold / PRICE[what]), size > 0 ? Math.floor((room) / size) : 1e9)); put(l, what, n); gold -= n * PRICE[what]; room -= n * size; } return l;
}

/** What a deal at `to` comes to: sold first, then bought with what that brings and what they have with them. Asked before anybody sets out, and when they are there, so that nobody goes for nothing. `pays`: the gold the other city has for it, `room`: what is free in the cart before it, `half`: what goes into the half of their pile that is for gold, `wants` and `lacks`: what the other city and their own still want. */
function deal(w: World, from: TownId, to: TownId, d: { of: Of; there: Of; wants: Of; lacks: Of; pays: number; gold: number; room: number; half: number; but: ThingId | null; sells?: readonly Ware[]; buys?: readonly Ware[] }): { sell: Load; buy: Load } {
  const { l: sell } = sold(w, d.of, to, d.pays, 1e9, d.wants, d.sells); const gets = worth(sell); return { sell, buy: bought(w, d.there, from, Math.min(d.gold, d.half) + gets, d.room + bulk(sell) - gets * SIZE.gold, d.but, d.lacks, d.buys) };
}
const bulk = (l: Load): number => { let n = 0; for (const k in l) n += l[k as Ware]! * sizeOf(k as Ware); return n; };

/* ---- is it worth it? ---- */
interface Lot { to: TownId; sell: Load; buy: Load; takes: number; gets: number; full: boolean; short: boolean; gold: boolean }
/** What a cart with so much room would do at another city. `gold`: that city could pay for half of it. `takes`: the gold that goes with it. */
function lotFor(w: World, from: TownId, to: TownId, room: number, but: ThingId | null = null): Lot | null {
  const P = pileOf(w, from); const Q = pileOf(w, to); if (!P || !Q) return null; const pay = Math.max(0, inGold(Q) - promised(w, to, 'gold', but)); const left = (x: Thing, town: TownId, what: Ware): number => { const n = inIt(x, what); return n > 0 ? Math.max(0, n - promised(w, town, what, but)) : 0; }; const of = once((what) => (buysOf(w, to, what) ? left(P, from, what) : 0)); const there = once((what) => left(Q, to, what)); const want = once((what) => wants(w, to, what, but)); const lack = once((what) => wants(w, from, what, but));
  const sells = DEAR.filter((k) => of(k) > 0); const buys = WARES.filter((k) => buysOf(w, from, k) > 0 && there(k) > 0); if (!sells.length && !buys.length) return { to, sell: {}, buy: {}, takes: 0, gets: 0, full: false, short: false, gold: true };
  const { l: sell, more } = sold(w, of, to, 1e9, room, want, sells); const all = worth(sell); const own = Math.max(0, inGold(P) - promised(w, from, 'gold', but)); const has0 = own + worth(sold(w, of, to, pay, room, want, sells).l); const free = room - bulk(sell); const takes = Math.min(own, worth(bought(w, there, from, has0, room, but, lack, buys)), Math.floor(free / SIZE.gold));
  const { sell: gone, buy } = deal(w, from, to, { of: (k) => sell[k] ?? 0, there, wants: want, lacks: lack, pays: pay, gold: takes, room: free - takes * SIZE.gold, half: fitsIn(Q, 'gold'), but, sells, buys }); const rest = (): boolean => WARES.reduce((n, k) => n + (sell[k] ?? 0), 0) === WARES.reduce((n, k) => n + want(k), 0); // or it is everything they still want
  let short = false; for (const what in buy) { const k = what as Ware; const miss = lack(k); if ((buysOf(w, from, k) - miss) * 2 < buysOf(w, from, k) && has0 >= PRICE[k] * Math.min(SHORT, miss)) { short = true; break; } }
  return { to, sell, buy, takes, gets: worth(gone) + worth(buy), full: all > 0 && (all >= FULL || more || (all >= LEAST && rest())) && pay * 2 >= all, short, gold: pay * 2 >= all };
}
const inGold = (x: Thing): number => x.holds?.gold ?? 0;
const opens = (w: World, town: TownId): TownId[] => joined(w, town).filter((o) => !isShut(w, town, o));
const isOpen = (w: World, t: Trip): boolean => joined(w, t.from).includes(t.to) && !isShut(w, t.from, t.to);

/* ---- who goes, with which cart ---- */
export const canGo = (w: World, town: TownId, p: Person | undefined): p is Person => !!p && p.town === town && isGrown(w, p); const NOBODY: readonly PersonId[] = [];
export const crewOf = (w: World, town: TownId): readonly PersonId[] => { const l = sliceOf(w).who?.[town]; return l ? l.filter((i) => canGo(w, town, w.people[i])) : NOBODY; };
/** On their own feet, and told nothing else by anybody. */
const isFree = (w: World, p: Person): boolean => p.down === null && !p.by && !p.trip && (!p.squad || w.squads[p.squad]?.order.do === 'camp');
const goes = (w: World, t: Town, p: Person): boolean => isFree(w, p) && (!p.plan || p.plan.from === 'hands' || p.plan.from === 'work') /* nobody is called from their bed */ && p.hunger < 2 && !p.pulls && p.land === t.land && (p.stays === null || p.stays === t.id) && !others.homes.isMoving(w, p.id) && sideOf(w, p.land, placeOf(w, p)) === sideOf(w, t.land, heartOf(w, t)) && !trips(w).some(([, x]) => x.who === p.id);
const fitOf = (w: World, t: Town): Person[] => crewOf(w, t.id).map((i) => w.people[i]).filter((p) => goes(w, t, p)).sort((a, b) => Number(loads(a.load) > 0) - Number(loads(b.load) > 0));
/** An empty cart of the town that stands free on the store's bank, the nearest to the store. */
function cartOf(w: World, t: Town): Thing | null {
  const at = heartOf(w, t); const side = sideOf(w, t.land, at); let best: Thing | null = null;
  for (const x of thingsOf(w, t.land, 'hands/cart')) if (x.town === t.id && !x.trip && !x.puller && !loads(x.holds ?? {}) && !x.tools?.length && sideOf(w, t.land, x.at) === side && !onTrip(w, x) && (!best || apart2(x.at, at) < apart2(best.at, at)) && reach(w, t.land, x.at, pileOf(w, t.id)?.at ?? at, 'cart')) best = x; return best;
}
/** A cart that is on a trip, on the road or standing by it: everybody else leaves it alone. */
export const onTrip = (w: World, x: Thing): boolean => { if (x.kind !== 'hands/cart') return false; const l = sliceOf(w).trips; return !!l && Object.hasOwn(l, x.id); };
const walk = (w: World, land: LandId, a: number, b: number, mode: 'foot' | 'cart' = 'cart'): number => Math.ceil(cost(w, land, a, b, mode, mode === 'cart') / 75); // ticks, with a little to spare
/** The trip there and back, from where somebody is: in ticks. */
const round = (w: World, p: Person, x: Thing, P: Thing, Q: Thing): number => walk(w, p.land, placeOf(w, p), x.at, 'foot') + walk(w, p.land, P.at, x.at) + 2 * walk(w, p.land, P.at, Q.at) + DEAL + 2 * LOADS;

/* ---- once an hour ---- */
/** What has become of the trips of a land, who fetches a cart that stands on the road, and, from 7 to 11, whether a new one is worth it: asked once for each city that has somebody to send. */
export function hourly(w: World, land: LandId): Effect[] {
  const s = sliceOf(w); const guests = guestsIn(w, land); if (!s.trips && !s.who && !guests.length) return []; const out: Effect[] = []; const all: Record<ThingId, Trip> = { ...s.trips }; const other = new Set<ThingId>(); const set = (id: ThingId, t: Trip | null): void => { if (t) all[id] = t; else delete all[id]; other.add(id); if (asked) asked = here(); }; /* only trips of this land: none leads into another */ const here = (): [ThingId, Trip][] => (Object.entries(all) as [ThingId, Trip][]).filter(([, t]) => w.towns[t.from]?.land === land); const now = past(w); const dark = isDark(w.t);
  for (const [id, t] of trips(w)) {
    const x = w.things[id]; const from = w.towns[t.from]; if (!x || !from) { set(id, null); continue; } if (x.land !== land) continue; const p = t.who ? w.people[t.who] : null;
    if (t.is === 'set' && (!isOpen(w, t) || (x.puller !== t.who && (!p || !isFree(w, p) || p.town !== t.from || now >= NOON || x.puller)))) { set(id, null); if (p?.plan?.from === 'trade' && !p.by) out.push({ do: 'plan', who: p.id, plan: null }); continue; } // nothing has been loaded yet, so nobody is on the way
    if (t.rest && !dark) { const { rest: _, ...go } = t; void _; set(id, go); }
    if (t.who && (!p || !isFree(w, p) || p.town !== t.from || p.land !== x.land || (x.puller ? x.puller !== t.who /* else it is where they are */ : !reach(w, land, placeOf(w, p), x.at)))) set(id, left(w, t));
  }
  try { asked = here(); if (now >= MORNING && now <= NOON) for (const id in w.towns) {
    const t = w.towns[id as TownId]; if (t.land !== land || !s.who?.[t.id]?.length) continue; const free = fitOf(w, t).filter((p) => !Object.values(all).some((q) => q.who === p.id)); if (!free.length) continue;
    /* a cart that stands on the road comes first */
    for (const [k, trip] of Object.entries(all) as [ThingId, Trip][]) { const x = w.things[k]; if (!free.length || trip.from !== t.id || trip.who || x.puller || trip.day === dayOf(w.t) || now + walk(w, land, heartOf(w, t), x.at) > NOON + 2 * HOUR || !reach(w, land, heartOf(w, t), x.at) || !reach(w, land, x.at, pileOf(w, t.id)?.at ?? heartOf(w, t), 'cart')) continue; const p = free.shift()!; const { day: _, ...go } = trip; void _; set(k, { ...go, who: p.id }); if (idle(p)) out.push({ do: 'plan', who: p.id, plan: null }); }
    const x = now < NOON && free.length ? cartOf(w, t) : null; const P = pileOf(w, t.id); if (!x || !P) continue; const [p] = free; const far = (o: TownId): number => cost(w, land, P.at, pileOf(w, o)!.at, 'cart', true);
    const lots: Lot[] = []; for (const o of opens(w, t.id)) { const Q = pileOf(w, o); const l = lotFor(w, t.id, o, x.room ?? ROOM.cart); if (l && Q && (l.full || l.short) && l.gets && reach(w, land, P.at, Q.at, 'cart')) lots.push(l); }
    /* the ways are walked only for the best of them, and for the next one if that is too far */ let best: Lot | null = null; while (!best && lots.length) { const most = lots.reduce((n, l) => Math.max(n, l.gets), 0); const like = lots.filter((l) => l.gets === most); const l = like.length > 1 ? like.reduce((a, b) => (far(b.to) < far(a.to) ? b : a)) : like[0]; if (now + round(w, p, x, P, pileOf(w, l.to)!) <= BACK) best = l; else lots.splice(lots.indexOf(l), 1); }
    if (best) { set(x.id, { from: t.id, to: best.to, who: p.id, is: 'set', sell: best.sell, buy: best.buy, since: w.t }); if (idle(p)) out.push({ do: 'plan', who: p.id, plan: null }); }
  }
  } finally { asked = null; }
  /* whoever is a guest for the night and on no trip any more that rests there belongs at home again, whatever has come between */ for (const p of guests) if (!p.trip && pileOf(w, p.town) && !Object.values(all).some((t) => t.who === p.id && t.rest === 2 && t.to === p.stays)) out.push({ do: 'stay', who: p.id, town: null });
  for (const id of other) out.push(change(id, all[id] ?? null)); return out;
}
/** Work of their own with nothing in the arms is put aside and gone on with later; what they carry they bring where it goes first. */
const idle = (p: Person): boolean => !loads(p.load) && (p.plan?.from === 'hands' || p.plan?.from === 'work');
const left = (w: World, t: Trip): Trip => ({ from: t.from, to: t.to, who: null, is: 'home', day: dayOf(w.t), sell: t.is === 'home' ? t.sell : {}, buy: t.is === 'home' ? t.buy : {} });
const change = (id: ThingId, t: Trip | null): Effect => noted(t ?? undefined, 'trips', id);
/** Somebody has begun to play whoever is on a trip: it is broken off, however soon they are let go of. Before the load it is over, and later the cart stands there until it is fetched. */
export function played(w: World, p: Person): Effect[] { const it = mine(w, p); if (!it) return []; const [id, t] = it; return [change(id, t.is === 'set' ? null : left(w, t)), ...(t.rest === 2 && p.stays === t.to ? [{ do: 'stay', who: p.id, town: null } satisfies Effect] : [])]; }

/* ---- what whoever goes does next ---- */
const mine = (w: World, p: Person): [ThingId, Trip] | null => { const l = sliceOf(w).trips; if (!l) return null; let k = goers.get(w); if (!k || k.at !== moves.trade || k.l !== l) { goers.set(w, k = { at: moves.trade, l, of: new Map() }); for (const id in l) { const { who } = l[id as ThingId]; if (who && !k.of.has(who)) k.of.set(who, id as ThingId); } } const id = k.of.get(p.id); return id && l[id].from === p.town /* or they have moved away */ ? [id, l[id]] : null; };
/** Who is on which trip, listed anew when one may be another: everybody who thinks of what to do next asks it. */
const goers = new WeakMap<World, { at: number; l: Readonly<Record<ThingId, Trip>>; of: Map<PersonId, ThingId> }>();
/** Do they pull a cart on a trip? Then it is for this part to say where they spend the night. */
export const isOnWay = (w: World, p: Person): boolean => !!p.pulls && !!sliceOf(w).trips && mine(w, p)?.[0] === p.pulls;
/** Do they spend the night in the other town? */
export const isGuest = (w: World, p: Person): boolean => !!sliceOf(w).trips && mine(w, p)?.[1].rest === 2;
/** Can a trade be done there: with somebody who lives there, a store and a pile? */
const alive = (w: World, town: TownId): boolean => !!w.towns[town] && storesOf(w, town).length > 0 && !!pileOf(w, town) && peopleOf(w, town).length > 0;
export function next(w: World, p: Person): Plan | null {
  const all = sliceOf(w).trips; if (!all) return null;
  if (p.pulls && Object.hasOwn(all, p.pulls) && (all[p.pulls].who !== p.id || all[p.pulls].from !== p.town) && !p.by) return { from: 'trade', why: say('leaves'), steps: [{ do: 'unhitch' }], gone: 0, start: placeOf(w, p) }; // whoever was played has it in their hands still: it stands there until it is fetched
  const it = mine(w, p); if (!it) return null; const [id, t] = it; const x = w.things[id]; const P = pileOf(w, t.from); if (!x || !P || x.land !== p.land || !isFree(w, p) || (x.puller && x.puller !== p.id)) return null; const { land } = p; const now = past(w); const dark = isDark(w.t); const c = placeOf(w, p); const at = whereIs(w, x); const has0 = p.pulls === id;
  const go = (to: number): Step => ({ do: 'go', to }); const act = (kind: string, need: number): Step => ({ do: 'act', act: { kind: `trade/${kind}`, on: id, need, own: 1 } as Act }); const plan = (key: string, steps: Step[]): Plan => ({ from: 'trade', why: say(key, { town: w.towns[t.to]?.name ?? '' }), steps, gone: 0, start: c, slot: `trade/${id}` });
  if ((dark && !has0) || t.rest) return null; if (!has0 && !reach(w, land, c, at)) return null; const get: Step[] = has0 ? [] : [go(at), { do: 'hitch', at: id }]; const home: Step[] = [go(P.at), act('unload', LOADS), { do: 'unhitch' }]; const Q = pileOf(w, t.to); const ways = (to: number): boolean => reach(w, land, at, to, 'cart'); const from = has0 ? 0 : walk(w, land, c, at, 'foot');
  if (t.is === 'set') return !Q || !isOpen(w, t) || now >= NOON || loads(p.load) || !ways(P.at) || !ways(Q.at) || now + round(w, p, x, P, Q) > BACK + HOUR ? null : plan('on-way', [...get, go(P.at), act('load', LOADS), go(Q.at), act('deal', DEAL), ...home]);
  /** At dusk to the nearer of the two towns, and on in the morning. */
  const night = (): Plan | null => { const l = [P, Q].filter((y): y is Thing => !!y && ways(y.at)).sort((a, b) => cost(w, land, at, a.at, 'cart') - cost(w, land, at, b.at, 'cart')); return l.length && has0 ? plan('on-way', [go(l[0].at), act('rest', 1), { do: 'unhitch' }]) : null; };
  if (t.is === 'out' && Q && alive(w, t.to) && ways(Q.at)) { const there = now + from + walk(w, land, at, Q.at) + DEAL; if (there > DUSK || dark) return night(); return plan('on-way', [...get, go(Q.at), act('deal', DEAL), ...(there + walk(w, land, Q.at, P.at) > DUSK ? [] : home)]); }
  if (!ways(P.at)) return has0 ? plan('leaves', [act('leave', 1), { do: 'unhitch' }]) : null; if (dark || now + from + walk(w, land, at, P.at) + LOADS > DUSK) return has0 ? (apart2(at, P.at) <= HAND ? plan('comes-home', home) : night()) : null;
  return plan('comes-home', [...get, ...(t.is === 'out' ? [act('turn', 1)] : []), ...home]);
}

/* ---- loading, the deal, unloading ---- */
const near = (w: World, p: Person, x: Thing | null): boolean => !!x && x.land === p.land && apart2(x.at, placeOf(w, p)) <= HAND;
/** The trip an act is of, while they have its cart and stand where it is to be done. */
function tripOf(w: World, p: Person, act: Act): [Thing, Trip] | null {
  const id = act.on as ThingId; const t = sliceOf(w).trips?.[id]; const x = w.things[id]; if (!t || !x || t.who !== p.id || p.pulls !== id) return null;
  switch (act.kind) {
    case 'trade/load': return t.is === 'set' && near(w, p, pileOf(w, t.from)) ? [x, t] : null;
    case 'trade/deal': return t.is === 'out' && alive(w, t.to) && near(w, p, pileOf(w, t.to)) ? [x, t] : null;
    case 'trade/unload': return t.is === 'home' && near(w, p, pileOf(w, t.from)) ? [x, t] : null;
    default: return [x, t];
  }
}
export const STEPS: readonly string[] = ['trade/load', 'trade/deal', 'trade/unload', 'trade/rest', 'trade/turn', 'trade/leave'];
export const ready = (w: World, p: Person, act: Act): boolean => !!tripOf(w, p, act);
/** Moves goods, tools and gold in a list of effects, and knows after each what lies where. */
function mover(w: World) {
  const out: Effect[] = []; const tools = new Map<ThingId, Made[]>(); const toolsOf = (x: Thing): Made[] => { let l = tools.get(x.id); if (!l) tools.set(x.id, l = [...x.tools ?? []]); return l; };
  const good = (from: Thing, to: Thing, what: Good, n: number): void => { if (n > 0) out.push({ do: 'goods', at: from.id, what, n: -n }, { do: 'goods', at: to.id, what, n }); };
  const move = (from: Thing, to: Thing, what: Ware, n: number): void => { if (isGood(what)) good(from, to, what, n); else for (let k = 0; k < n; k++) { const l = toolsOf(from); const i = l.findIndex((m) => m.what === what && isIron(m)); if (i < 0) return; const [m] = l.splice(i, 1); toolsOf(to).push(m); out.push({ do: 'tool', at: from.id, take: i }, { do: 'tool', at: to.id, put: { ...m } }); } };
  return { out, good, move, toolsOf, /** Into the stores of a town, one after another, as far as there is room. How many. */ store(from: Thing, town: TownId, rooms: number[], what: Ware | Good, n: number): number { let k = 0; const size = what in PRICE ? sizeOf(what as Ware) : SIZE[what as Good]; storesOf(w, town).forEach((S, i) => { const m = Math.min(n - k, Math.max(0, Math.floor((rooms[i]) / size))); if (m <= 0) return; rooms[i] -= m * size; k += m; if (what in PRICE) move(from, S, what as Ware, m); else good(from, S, what as Good, m); }); return k; } };
}
/** What an act comes to. Each thing on offer is asked against all trips, so these are listed once for it. */
export function done(w: World, p: Person, act: Act): Effect[] { asked = trips(w); try { return comes(w, p, act); } finally { asked = null; } }
function comes(w: World, p: Person, act: Act): Effect[] {
  const it = tripOf(w, p, act); if (!it) return []; const [x, t] = it; const P = pileOf(w, t.from); const Q = pileOf(w, t.to); const m = mover(w);
  switch (act.kind) {
    case 'trade/load': { // by what lies there now
      const free = (x.room ?? ROOM.cart) - filled(x); const l = P && Q && isOpen(w, t) ? lotFor(w, t.from, t.to, free, x.id) : null; if (!P || !l || !l.gets || !(l.full || l.short)) return [change(x.id, null), { do: 'plan', who: p.id, plan: null }]; for (const what of WARES) m.move(P, x, what, l.sell[what] ?? 0); m.good(P, x, 'gold', Math.min(l.takes, worth(l.buy)));
      return [...m.out, change(x.id, { ...t, is: 'out', sell: l.sell, buy: l.buy })];
    }
    case 'trade/deal': { // all of it at once
      if (!Q) return []; const { sell, buy } = deal(w, t.from, t.to, { of: (k) => inIt(x, k), there: (k) => leftFor(w, t.to, k, inIt(Q, k), x.id, t, t.buy[k] ?? 0), wants: (k) => Math.max(0, buysOf(w, t.to, k) - has(w, t.to, k)), lacks: once((k) => wants(w, t.from, k, x.id)), pays: leftFor(w, t.to, 'gold', inGold(Q), x.id, t, worth(t.sell)), gold: inGold(x), room: (x.room ?? ROOM.cart) - filled(x), half: fitsIn(Q, 'gold'), but: x.id });
      const gets = worth(sell); const rooms = roomsOf(w, t.to); for (const what of DEAR) m.store(x, t.to, rooms, what, sell[what] ?? 0); for (const what of WARES) m.move(Q, x, what, buy[what] ?? 0);
      const net = gets - worth(buy); if (net > 0) m.good(Q, x, 'gold', net); else m.good(x, Q, 'gold', -net); return [...m.out, change(x.id, { ...t, is: 'home', sell, buy })];
    }
    case 'trade/unload': { // what was bought into the stores, all else and the gold to the pile; what has no room there into the stores, and what has none there either stays in the cart
      if (!P) return []; const rooms = roomsOf(w, t.from); let half = fitsIn(P, 'wood') * SIZE.wood; const rest = (what: Ware): number => (isGood(what) ? (x.holds?.[what] ?? 0) + m.out.reduce((n, e) => n + (e.do === 'goods' && e.at === x.id && e.what === what ? e.n : 0), 0) : m.toolsOf(x).filter((q) => q.what === what && isIron(q)).length);
      for (const what of WARES) { m.store(x, t.from, rooms, what, Math.min(t.buy[what] ?? 0, rest(what))); const n = Math.min(rest(what), Math.max(0, Math.floor((half) / sizeOf(what)))); m.move(x, P, what, n); half -= n * sizeOf(what); m.store(x, t.from, rooms, what, rest(what)); }
      for (const k in x.holds) if (k !== 'gold' && !(k in PRICE)) m.store(x, t.from, rooms, k as Good, x.holds[k as Good]!); m.good(x, P, 'gold', Math.min(inGold(x), fitsIn(P, 'gold')));
      const net = worth(t.sell) - worth(t.buy); const some = worth(t.sell) + worth(t.buy) > 0; const key = !worth(t.sell) ? 'back-bought' : !worth(t.buy) ? 'back-sold' : net > 0 ? 'back' : net < 0 ? 'back-paid' : 'back-even'; const { name } = w.towns[t.to] ?? { name: '' };
      return [...m.out, change(x.id, null), ...(some ? [{ do: 'news', weight: 2, who: [p.id], at: P.at, land: P.land, say: say(key, { name: p.name, town: name, sold: told(t.sell), bought: told(t.buy), n: Math.abs(net) }) } satisfies Effect] : [])];
    }
    case 'trade/rest': { const there = Q && (!P || apart2(Q.at, placeOf(w, p)) < apart2(P.at, placeOf(w, p))); return [change(x.id, { ...t, rest: there ? 2 : 1 }), ...(there ? [{ do: 'stay', who: p.id, town: t.to } satisfies Effect] : [])]; }
    case 'trade/turn': return [change(x.id, { ...t, is: 'home', sell: {}, buy: {} })];
    case 'trade/leave': return [change(x.id, left(w, t))];
    default: return [];
  }
}
const MANY: Partial<Record<Ware, [string, string]>> = { axe: ['axe', 'axes'], pickaxe: ['pickaxe', 'pickaxes'], spear: ['spear', 'spears'], mallet: ['hammer', 'hammers'], rod: ['pole', 'poles'] };
const told = (l: Load): string => WARES.filter((k) => l[k]).map((k) => `${l[k]} ${MANY[k]?.[l[k] === 1 ? 0 : 1] ?? k}`).join(', ');
/** A cart on a trip has been emptied by somebody who is not on it: whoever is played. Then the trip is over, and it is a cart like any other. */
export function ended(s: Slice, l: readonly Moved[]): Effect[] { const out: Effect[] = []; if (s.trips) for (const { at, n } of l) if (n < 0 && Object.hasOwn(s.trips, at.id)) { const x = at as Thing; if (!loads(x.holds ?? {}) && !x.tools?.length) out.push(change(x.id, null)); } return out; }

/* ---- the one line above a town's trade ---- */
/** What keeps a load for a city from ever being a full one, however much of it comes in: it has all it wants of what is for sale, or has no room for a full load of it. Null: neither. `gets`: what would still go in, in gold. */
function stuck(w: World, to: TownId, sells: (what: Ware) => boolean): { why: 'no-room' | 'enough'; gets: number } | null {
  const wanted = WARES.reduce((n, k) => n + (sells(k) ? wants(w, to, k) : 0), 0); if (!wanted) return { why: 'enough', gets: 0 }; const { l, more } = sold(w, (k) => (sells(k) ? 1e9 : 0), to, 1e9, ROOM.cart, (k) => wants(w, to, k)); const gets = worth(l);
  return (gets && more) || gets >= FULL || WARES.reduce((n, k) => n + (l[k] ?? 0), 0) === wanted ? null : { why: 'no-room', gets };
}
export function says(w: World, town: TownId): Say | null {
  const t = w.towns[town]; if (!t || !joined(w, town).length) return null; const own = trips(w).filter(([, x]) => x.from === town); if (own.some(([, x]) => !x.who)) return say('on-road'); const out = own.find(([, x]) => x.is !== 'set' || w.things[own[0][0]]?.puller); const name = (o: TownId): string => w.towns[o]?.name ?? '';
  if (!own.length && !crewOf(w, town).some((i) => { const p = w.people[i]; return isFree(w, p) && p.hunger < 2; })) return say('nobody'); if (!own.length && !cartOf(w, t)) return say('no-cart'); if (out ?? own[0]) { const [, x] = out ?? own[0]; return say('on-way', { town: name(x.is === 'home' ? x.from : x.to) }); }
  const P = pileOf(w, town); const all = opens(w, town); const l = all.map((o) => ({ o, lot: lotFor(w, town, o, ROOM.cart) })).filter((x) => x.lot); const some = l.filter((x) => worth(x.lot!.sell) > 0); const sells = (k: Ware): boolean => inIt(P, k) > 0 || taxOf(w, town, k) > 0; const buys = l.filter((x) => WARES.some((k) => wants(w, town, k) > 0 && inIt(pileOf(w, x.o), k) > 0)); const to = all.filter((o) => WARES.some((k) => sells(k) && buysOf(w, o, k))); if (!to.length) return say('nothing'); // also when every road is closed, and when no city that a road leads to buys any of it. With a tax on what one of them buys the pile only has to fill
  if (some.length && !some.some((x) => x.lot!.gold)) return say('no-gold', { town: name(some[0].o) }); if (!some.length && buys.length && !(P && inGold(P))) return say('no-gold', { town: t.name });
  /* of several cities the one that comes closest to a trade: one that a load can still grow for, or else the one that has room for the most */ if (l.some((x) => x.lot!.full || x.lot!.short)) return say('waiting'); let near: { o: TownId; why: 'no-room' | 'enough'; gets: number } | null = null; for (const o of to) { const x = stuck(w, o, sells); if (!x) return say('waiting'); if (!near || (x.why === near.why ? x.gets > near.gets : x.why === 'no-room')) near = { o, ...x }; }
  return say(near!.why, { town: name(near!.o) });
}

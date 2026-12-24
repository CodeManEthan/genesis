/* The dark: torches, posts, fires that are kept in, cold, and what people do about it when nobody says. */
import {
  CELL, DAY, HIGH, HOUR, SIZE, WIDE,
  type Act, type Cell, type Effect, type Good, type Goods, type Kind, type LandId, type Offer, type Part, type PartEntry, type Person, type PersonId, type Plan, type Say, type Squad, type Step, type Task, type Thing, type ThingId, type Tick, type Town, type TownId, type World,
} from '../../types.ts';
import { EDIBLE, aboutAt, along, apart2, bears, borne, cellOf, cost, dayOf, fills, gridOf, heartOf, holdsYet, hourOf, isDark, isGrown, isNear, lampsOf, lineOf, litAt, loads, openAt, peopleIn, peopleOf, placeOf, ranked, reach, sideOf, stand, steered, still, stock, storeBy, storesOf, thingsOf, traitLevel } from '../../core.ts';
import { isRoof } from '../../building.ts';
import { canHurt, seen, threatens } from '../../closed.ts';
import { FUEL, fuelOf, goAnd, isCell, lack, standBy } from '../../having.ts';
import { offers as others } from '../../offers.ts';
import { text } from './words.ts';

/** `torch`: when each goes out. `watched`: who last sat up in each town, and in the night of which day. `peat`: until when a fire burns it, for the colour of its smoke only.
 * `ties`: who of a squad on the move is tying its light as they walk, and when that is done. */
interface Slice { torch: Record<PersonId, Tick>; watched: Record<TownId, [PersonId, number]>; peat: Record<ThingId, Tick>; ties: Record<PersonId, Tick> }
const EMPTY: Slice = { torch: {}, watched: {}, peat: {}, ties: {} };
const sliceOf = (w: World): Slice => (w.slices.night as Slice | undefined) ?? EMPTY;

/* While the game is closed wet and cold take health only where an area threatens (closed.ts). Everything else goes on by the hour. */

const STICKS = 1800; const BY_DAY = 2400; // ticks a torch of sticks burns, and one of wood that is lit by day
const FED = { wood: 2400, peat: 7200 } as const; // what a load adds to a fire; four sticks burn like one wood
const LAMP = { wood: 2400, oil: 43_200 } as const; // and to a post
const LOW = HOUR; // less than this left is low
const HOME = 100; // squared cells: this near a light somebody is as good as there
const WARM = 7; // cells: a light that wide is a fire to sleep by, and warms as far
const EXTRA = [500, 800, 1100] as const; // ticks the hardy stay out longer, by level
const TIE = 100; const TYING = 250; // ticks of work in a torch of sticks, and what that takes in the dark with nothing to see by

const num = (id: string): number => Number(id.slice(1));
const mineOf = (p: Person): TownId => p.stays ?? p.town;
const say = (key: Say['key'], what?: string): Say => (what ? { key, with: { what } } : { key });
/** The page shows a line for weight 2 and up, so what happens to whoever is steered has that. */
const tell = (w: World, p: Person, weight: 1 | 2, line: Say): Effect => ({ do: 'news', weight, who: [p.id], at: placeOf(w, p), land: p.land, say: line });
const burns = (w: World, x: Thing): boolean => !!x.light && (x.light.to < 0 || x.light.to > w.t);
const left = (w: World, x: Thing): number => (!x.light ? 0 : x.light.to < 0 ? 1e9 : Math.max(0, x.light.to - w.t));
const isFire = (w: World, x: Thing): boolean => burns(w, x) && x.light!.r >= WARM;
/** Six in the morning, the next there is. */
const morning = (t: Tick): Tick => (dayOf(t) + 1) * DAY - HOUR;
const isAble = (w: World, p: Person): boolean => dayOf(w.t) - p.born >= 96; // at two they help, and can tie sticks together
const wet = (w: World, p: Person): boolean => p.wetTo > w.t;
/** In the light of a thing, not only of a torch. */
const thingLit = (w: World, land: LandId, c: Cell): boolean => lampsOf(w, land).some((x) => burns(w, x) && apart2(x.at, c) <= x.light!.r * x.light!.r);
const warmAt = (w: World, land: LandId, c: Cell, r: number): boolean => lampsOf(w, land).some((x) => isFire(w, x) && apart2(x.at, c) <= r * r);
/** How long a torch in the hand still burns. One that has just been tied is counted within a second, by `lights`. */
export const torchLeft = (w: World, p: Person): number => (p.hand !== 'torch' ? 0 : Math.max(0, (sliceOf(w).torch[p.id] ?? w.t + STICKS) - w.t));
/** Does a fire burn peat? For its smoke. */
export const peatIn = (w: World, x: Thing): boolean => (sliceOf(w).peat[x.id] ?? 0) > w.t;
/** Is there a roof within 3 cells, of a house or a little shelter? It keeps as warm as a fire that burns. A shelter gives no light, so it is no lamp. */
const roofAt = (w: World, land: LandId, c: Cell): boolean => lampsOf(w, land).some((x) => isRoof(x) && apart2(x.at, c) <= 9) || thingsOf(w, land, 'homes/shelter').some((x) => apart2(x.at, c) <= 9);
/** Where the cold of the night gets at somebody: no fire within 7 cells and no roof within 3. */
const inCold = (w: World, land: LandId, c: Cell): boolean => isDark(w.t) && !warmAt(w, land, c, WARM) && !roofAt(w, land, c);
/** Wet, in the dark, and with nothing that warms: they shiver. */
export const isCold = (w: World, p: Person): boolean => wet(w, p) && !still(w, p) && inCold(w, p.land, placeOf(w, p));

/* ---- to hand ---- */
/** What is burnt comes out of stores, heaps and carts. A pile laid ready for something else, at a house or by the river, is left alone. */
const burnable = (w: World, x: Thing): boolean => x.kind === 'life/store' || (x.kind === 'hands/heap' && !laidReady(w, x)) || !!x.pull;
/** A pile by the landing or the narrows waits for a raft or a bridge: `hands` leaves it there too. At the narrows only until a way lies there: after that whoever sleeps by it burns what they brought. Sticks alone are for a fire, wherever they lie. */
const laidReady = (w: World, x: Thing): boolean => { if (!x.holds?.wood && !x.holds?.stone) return false; const { landing, narrows } = w.lands[x.land].survey.places; const by = (b: Cell | undefined): boolean => b !== undefined && apart2(x.at, b) <= 25; return by(landing) || (by(narrows) && !others.river.crossings(w, x.land).some((q) => q.kind !== 'river/raft' && apart2(q.at, narrows!) <= 9)); };
/** May they burn what is in this thing, a store, a heap or a standing cart within 8 cells, on this bank? Not what belongs to another town or another trip. */
function mayBurn(w: World, p: Person, x: Thing, c: Cell, side: 'h' | 'f'): boolean {
  if (!x.holds || x.puller || apart2(x.at, c) > 64 || !burnable(w, x) || sideOf(w, p.land, x.at) !== side) return false;
  return p.trip || x.trip ? (x.trip ?? null) === p.trip || (!x.trip && !x.town) : !x.town || x.town === mineOf(p) || x.town === p.town;
}
/** The first of these by number. */
function nearBy(w: World, p: Person, what: Good): Thing | null { const c = placeOf(w, p); const side = sideOf(w, p.land, c); for (const x of thingsOf(w, p.land)) if (x.holds?.[what] && mayBurn(w, p, x, c, side)) return x; return null; }
/** How often a fire can be fed with these goods. */
const feedings = (g: Goods): number => FUEL.reduce((n, [what, k]) => n + Math.floor((g[what] ?? 0) / k), 0);
/** How often it can be fed with what lies round it. */
function lies(w: World, p: Person, at: Cell): number { const side = sideOf(w, p.land, at); let n = 0; for (const x of thingsOf(w, p.land)) if (x.holds && mayBurn(w, p, x, at, side)) n += feedings(x.holds); return n; }
/** What goes on a fire next, and whose it is: out of the arms, else from what lies near; sticks before wood. */
function fuelBy(w: World, p: Person, arms = true, c: Cell = placeOf(w, p), but?: Set<PersonId | ThingId>): { at: PersonId | ThingId; cost: Goods } | null {
  const own = arms ? fuelOf(p.load) : null; if (own) return { at: p.id, cost: own }; const side = sideOf(w, p.land, c);
  let best: Thing | null = null; for (const x of thingsOf(w, p.land)) if (x.holds && (!best || apart2(x.at, c) < apart2(best.at, c)) && fuelOf(x.holds) && !but?.has(x.id) && mayBurn(w, p, x, c, side)) best = x; return best && { at: best.id, cost: fuelOf(best.holds!)! }; // the nearest pile, or one would burn what lies by the fire of another
}
/** Will a fire still burn an hour before the morning, with whoever is steered asleep by it? What lies near is put on it then, see `fires`. */
function lasts(w: World, who: PersonId, x: Thing): boolean {
  const p = w.people[who]; const to = x.light?.to ?? 0; const end = morning(w.t) - HOUR; if (to < 0 || to > end) return true; return !!p && to + lies(w, p, placeOf(w, p)) * FED.wood > end;
}
/** Whose load of it is burnt: out of the arms first, then from what is near. */
const source = (w: World, p: Person, what: Good): PersonId | ThingId | null => (p.load[what] ? p.id : nearBy(w, p, what)?.id ?? null);
/** Ground that something can stand or burn on. */
const dry = (w: World, land: LandId, c: Cell): boolean => openAt(w, land, c) > 0 && !':='.includes(gridOf(w, land).ground[c]);
const postAt = (w: World, land: LandId, c: Cell): boolean => dry(w, land, c) && !thingsOf(w, land, 'night/post').some((x) => apart2(x.at, c) <= 64) && !thingsOf(w, land).some((x) => x.door === c || (x.at === c && !['hands/heap', 'hands/lying', 'hands/path'].includes(x.kind)));
/** Why a lamp post cannot go there, or null. */
function unfit(w: World, p: Person, k: Kind, at: Cell): Say | null {
  if (k !== 'night/post' || !isCell(at) || !dry(w, p.land, at)) return { key: 'hands/no-room' }; if (thingsOf(w, p.land, 'night/post').some((x) => apart2(x.at, at) <= 64)) return say('night/post-near');
  return !postAt(w, p.land, at) ? { key: 'hands/in-the-way' } : standBy(w, p, at, true) === null ? { key: 'hands/no-path' } : null;
}

/* ---- what can be done from here ---- */
const sticksAct = (c: Cell): Act => ({ kind: 'night/sticks', on: c, need: TIE, own: 1 });
/** What a torch in the hand means for a sack in it: it is laid down, and the button says so. A spear or a bow goes on the belt. */
const swap = (p: Person, key: 'sticks' | 'torch', until = false): Say => (key === 'sticks' && p.hand === 'sack' && p.back !== 'pack' && fills(p.load) > 2 ? say('night/sticks-lay-load') : key === 'torch' && until && p.hand !== 'sack' ? say('night/torch-until') : p.hand === 'sack' ? say(key === 'sticks' ? 'night/sticks-lay' : 'night/torch-lay', p.hand) : say(key === 'sticks' ? 'night/sticks' : 'night/torch'));
function offersFor(w: World, p: Person): Offer[] {
  if (p.down !== null || !isGrown(w, p)) return []; const land = p.land; const c = placeOf(w, p); const side = sideOf(w, land, c); const dark = isDark(w.t); const out: Offer[] = []; const has = p.load;
  const add = (act: Act, rank: number, s: Say, more: Partial<Offer> = {}) => { out.push({ act, say: s, ...more, rank: more.whyNot ? 9 : rank }); };
  if (torchLeft(w, p) < LOW) {
    const rank = !dark ? (hourOf(w.t) === 18 && !litAt(w, land, c) ? 4 : 9) : p.hand === 'torch' ? 3 : litAt(w, land, c) ? 7 : 2;
    add({ kind: 'night/torch', on: c, need: 20, own: 1 }, rank, swap(p, 'torch', dark || isDark(w.t + BY_DAY)), { is: 'light', make: 'hands', cost: { wood: 1 }, ...(has.wood ? {} : { whyNot: lack(w, p, 'wood', 1)! }) }); if (dark && !has.wood) add(sticksAct(c), rank, swap(p, 'sticks'), { is: 'light', make: 'hands' });
  }
  if (p.hand === 'torch') add({ kind: 'night/douse', on: c, need: 10, own: 1 }, 9, say('night/douse'));
  for (const x of thingsOf(w, land)) {
    const fire = x.kind === 'hands/fire'; if (!fire && x.kind !== 'night/post') continue; const d = apart2(x.at, c); if (d > 5 || sideOf(w, land, x.at) !== side) continue;
    if (left(w, x) < LOW) {
      if (fire) { const by = fuelOf(has) ? null : fuelBy(w, p); if (by) add({ kind: 'night/feed', on: x.id, need: 20, data: 0 }, 3, say('night/feed'), { is: 'light', cost: by.cost }); if (source(w, p, 'peat')) add({ kind: 'night/feed', on: x.id, need: 20, data: 1 }, 3, say('night/feed-peat'), { is: 'light', cost: { peat: 1 } }); }
      else { const oil = source(w, p, 'oil'); const wood = source(w, p, 'wood'); if (oil) add({ kind: 'night/fill', on: x.id, need: 40, data: 1 }, 3, say('night/fill-oil'), { is: 'light', cost: { oil: 1 } }); if (wood || !oil) add({ kind: 'night/fill', on: x.id, need: 40, data: 0 }, 3, say('night/fill'), { is: 'light', cost: { wood: 1 }, ...(wood ? {} : { whyNot: say('night/no-wood') }) }); }
    }
    if (dark && burns(w, x) && x.light!.to >= 0) add({ kind: 'night/out', on: x.id, need: 20 }, 9, say(fire ? 'night/out' : 'night/out-post'));
  }
  const oil = has.oil ? 1 : 0; const wood = 2 - oil; add({ kind: 'night/post', on: c, need: 400, data: oil }, 8, say(oil ? 'night/post-oil' : 'night/post'), { is: 'light', make: 'spot', give: { k: 'night/post', d: {} }, cost: oil ? { wood, oil } : { wood }, ...((has.wood ?? 0) >= wood ? {} : { whyNot: lack(w, p, 'wood', wood)! }) });
  return out;
}

/* ---- the work is done ---- */
const enough = (g: Goods, cost: Goods): boolean => (Object.keys(cost) as Good[]).every((k) => (g[k] ?? 0) >= cost[k]!);
const postCost = (act: Act): Goods => (act.data === 1 ? { wood: 1, oil: 1 } : { wood: 2 });
/** What a post is filled or a fire is fed with, and whose it is. */
function fuel(w: World, p: Person, act: Act): { at: PersonId | ThingId; cost: Goods } | null {
  if (act.kind === 'night/feed' && act.data !== 1) return fuelBy(w, p); const what: Good = act.kind === 'night/feed' ? 'peat' : act.data === 1 ? 'oil' : 'wood'; const at = source(w, p, what); return at && { at, cost: { [what]: 1 } };
}
function ready(w: World, p: Person, act: Act): boolean {
  switch (act.kind) {
    case 'night/torch': return !!p.load.wood;
    case 'night/post': return enough(p.load, postCost(act));
    case 'night/feed': case 'night/fill': return !!p.plan?.slot || !!fuel(w, p, act); // whoever sits up goes on with the night, whatever there is
  }
  return true;
}
const withTorch = (w: World, p: Person, to: Tick): Effect => ({ do: 'slice', value: { ...sliceOf(w), torch: { ...sliceOf(w).torch, [p.id]: Math.max(to, sliceOf(w).torch[p.id] ?? 0) } } });
/** One hand: whatever else is in it is laid down first. */
const lit = (p: Person): Effect[] => [...(p.hand && p.hand !== 'torch' ? [{ do: 'ask', k: 'hands/lay', d: p.id } as const] : []), ...(p.hand === 'torch' ? [] : [{ do: 'person', who: p.id, set: { hand: 'torch' } } as const])];
function done(w: World, p: Person, act: Act): Effect[] {
  const land = p.land; const c = placeOf(w, p); const slice = sliceOf(w);
  switch (act.kind) {
    case 'night/sticks': return isDark(w.t) ? [...lit(p), ...(torchLeft(w, p) >= LOW || slice.torch[p.id] === undefined ? [] : [withTorch(w, p, Math.min(w.t + STICKS, morning(w.t)))])] : []; // a new one is counted by `lights`: the core copies a slice whenever it is given, and at dusk hundreds are done on one tick
    case 'night/torch': { const end = morning(w.t); const to = isDark(w.t) || isDark(w.t + BY_DAY) ? end : w.t + BY_DAY; return [{ do: 'pay', at: p.id, cost: { wood: 1 }, then: [...lit(p), withTorch(w, p, to)] }]; }
    case 'night/douse': { if (p.hand !== 'torch') return []; const torch = { ...slice.torch }; delete torch[p.id]; return [{ do: 'person', who: p.id, set: { hand: null } }, { do: 'slice', value: { ...slice, torch } }]; }
    case 'night/feed': case 'night/fill': case 'night/out': {
      const x = w.things[act.on as ThingId]; const kind = act.kind === 'night/feed' ? 'hands/fire' : act.kind === 'night/fill' ? 'night/post' : null;
      if (!x?.light || x.land !== land || (kind ? x.kind !== kind : x.kind !== 'hands/fire' && x.kind !== 'night/post') || apart2(x.at, c) > 11 || sideOf(w, land, x.at) !== sideOf(w, land, c)) return [];
      if (act.kind === 'night/out') return burns(w, x) && x.light.to >= 0 ? [{ do: 'burn', id: x.id, ticks: w.t - x.light.to }, ...(slice.peat[x.id] ? [{ do: 'slice', value: { ...slice, peat: Object.fromEntries(Object.entries(slice.peat).filter(([k]) => k !== x.id)) } } as const] : [])] : [];
      const by = fuel(w, p, act); if (!by || left(w, x) >= (by.cost.oil ? DAY : 2 * LOW) || (p.plan?.slot?.startsWith('night/watch') && x.light.to >= morning(w.t))) return []; const { at, cost } = by; // an hour more than the button asks: far lands look once an hour
      if (act.kind === 'night/fill') return [{ do: 'pay', at, cost, then: [{ do: 'burn', id: x.id, ticks: cost.oil ? LAMP.oil : LAMP.wood }, { do: 'set', id: x.id, set: { n: { oil: act.data === 1 ? 1 : 0 } } }] }];
      return [{ do: 'pay', at, cost, then: [{ do: 'burn', id: x.id, ticks: cost.peat ? FED.peat : FED.wood, ...(p.by ? { stays: 1 } as const : {}) }, /* one that a player feeds is theirs */ ...(cost.peat ? [{ do: 'slice', value: { ...slice, peat: { ...slice.peat, [x.id]: Math.max(x.light.to, w.t) + FED.peat } } } as const] : [])] }];
    }
    case 'night/post': {
      if (typeof act.on !== 'number' || apart2(act.on, c) > 11 || !postAt(w, land, act.on)) return []; const oil = act.data === 1;
      return [{ do: 'pay', at: p.id, cost: postCost(act), then: [{ do: 'thing', kind: 'night/post', land, at: act.on, more: { town: mineOf(p), ...(p.trip ? { trip: p.trip } : {}), light: { r: 5, to: w.t + (oil ? LAMP.oil : LAMP.wood) }, n: { oil: oil ? 1 : 0 } } }] }];
    }
  }
  return [];
}

/** A lamp post, on the spot that was picked, else where they stand. */
function entry(w: World, e: PartEntry & { by: string }): Effect[] {
  const p = steered(w).find((q) => q.by === e.by); const d = e.d as { at?: Cell } | null; if (!p || e.k !== 'night/post' || !d || typeof d !== 'object') return [];
  const o = offersFor(w, p).find((x) => x.give?.k === e.k && !x.whyNot); const at = d.at ?? o?.act.on; if (!o || !isCell(at) || unfit(w, p, e.k, at)) return [];
  return [{ do: 'plan', who: p.id, plan: { from: 'night', why: o.say, steps: goAnd(w, p, standBy(w, p, at, true)!, { ...o.act, on: at }), gone: 0, start: placeOf(w, p) } }];
}

/* ---- where the light is ---- */
/** Two cells round a fire, a place for each by their number. */
const RING = [[2, 0], [2, 2], [0, 2], [-2, 2], [-2, 0], [-2, -2], [0, -2], [2, -2]] as const;
function beside(w: World, p: Person, x: Thing): Cell {
  if (isRoof(x)) return stand(w, p.land, x.at); const [du, dv] = RING[num(p.id) % 8]; const u = (x.at % WIDE) + du; const v = Math.floor(x.at / WIDE) + dv; const c = v * WIDE + u;
  return u >= 0 && u < WIDE && v >= 0 && v < HIGH && openAt(w, p.land, c) && sideOf(w, p.land, c) === sideOf(w, p.land, x.at) ? c : stand(w, p.land, x.at);
}
/** Until the first two have met each keeps to the side where they began, or they would meet by accident. */
function ours(w: World, p: Person): (x: Cell) => boolean {
  const own = others.life.starts(w, p.id); if (!own) return () => true;
  const [near, far] = own; const wide = apart2(near, far); const gap = w.lands[p.land].survey.gap.cells;
  return (x) => { const d = apart2(x, far) - apart2(x, near); return d > 0 && d * d > 11 * wide && !gap.includes(x); }; // over 1.6 cells from the middle, as `hands` has it
}
/** A fire that a player made, and that stays. One that somebody lit for the night is gone in the morning. */
const stays = (x: Thing): boolean => x.kind === 'hands/fire' && !x.n.night;
/** Houses of their own town, and any fire that burns: where somebody goes when it gets dark. `night`: also one that was lit for this night only. */
const shelters = (w: World, p: Person, fires: boolean, night = true): Thing[] => { const may = ours(w, p); return lampsOf(w, p.land).filter((x) => ((isFire(w, x) && (night || !x.n.night)) || (!fires && !!x.beds && (x.town === mineOf(p) || x.town === p.town))) && may(x.at)); };
/** The nearest of them by the way there. Over the river in the dark only where something leads across: the shallows would only make them wet.
 * The nearest by air are looked at first, and it stops where none that is left can be nearer. */
function toLight(w: World, p: Person, c: Cell, l: readonly Thing[]): { x: Thing; k: number } | null {
  const side = sideOf(w, p.land, c); const over = (y: Thing) => sideOf(w, p.land, y.at) === side || !isDark(w.t) || others.river.dry(w, p.land, c, y.at); let best: { x: Thing; k: number } | null = null;
  for (const { x, d } of l.filter(over).map((y) => ({ x: y, d: apart2(y.at, c) })).sort((a, b) => a.d - b.d || num(a.x.id) - num(b.x.id))) {
    if (best && d * 413_449 >= best.k * best.k) break; const k = cost(w, p.land, c, x.at); if (reach(w, p.land, c, x.at) && (!best || k < best.k)) best = { x, k }; // 643 squared: no way is shorter than straight there at full pace
  }
  return best;
}
/** Where a cart does not get through it is left standing, and `hands` fetches it by day. */
const onFoot = (w: World, p: Person, steps: Step[]): Step[] => { const s = p.pulls ? steps.find((x) => x.do === 'go') : undefined; return s?.do === 'go' && !reach(w, p.land, placeOf(w, p), s.to, 'cart') ? [{ do: 'unhitch' }, ...steps] : steps; };
const plan = (w: World, p: Person, why: Kind, steps: Step[], slot?: string): Plan => ({ from: 'night', why: { key: why }, steps: onFoot(w, p, steps), gone: 0, start: placeOf(w, p), ...(slot ? { slot } : {}) });

/* ---- a light before setting out ---- */
/** Would they walk or work without seeing anything? From one light to another within ten cells nobody needs one. */
function blind(w: World, p: Person): boolean {
  const s = p.plan?.steps[0]; if (!p.plan || (s?.do !== 'go' && s?.do !== 'act') || (s.do === 'act' && s.act.kind === 'night/sticks')) return false;
  const c = placeOf(w, p); if (s.do === 'act') return !litAt(w, p.land, c); if (apart2(c, s.to) <= HOME && thingLit(w, p.land, s.to)) return false;
  return !litAt(w, p.land, c) || !litAt(w, p.land, along(w, p.land, p.plan.start, s.to, p.plan.gone + 2600, p.pulls ? 'cart' : 'foot')); // or four cells on, before they are looked at again
}
/** The same plan, with sticks tied first. */
const lightFirst = (w: World, p: Person): Effect => { const q = p.plan!; return { do: 'plan', who: p.id, plan: { ...q, steps: [{ do: 'act', act: sticksAct(placeOf(w, p)) }, ...q.steps] } }; };
const free = (p: Person): boolean => !p.by && p.down === null;
const alone = (p: Person): boolean => free(p) && !p.trip;
/** Do they go by the light of the head of their squad? Those in the ranks do, and whoever is as near as a torch reaches. */
const goesWith = (w: World, q: Squad, p: Person): boolean => p.land === q.land && (ranked(w, p) || apart2(placeOf(w, p), q.trail[0]) <= 12);
const marches = (w: World, p: Person): boolean => !!p.squad && w.squads[p.squad].order.do !== 'camp';

/** Is the head of a squad going somewhere? */
function moves(w: World, q: Squad, front: Squad | null): boolean {
  const h = w.people[q.who[0]]; const s = h.plan?.steps[0]; if (h.by) return !!h.mask || s?.do === 'go'; const o = q.order.do; return o === 'go' || o === 'meet' || (o === 'follow' && front ? apart2(q.trail[0], front.trail[front.trail.length - 1]) > 2 : ((o === 'follow' || o === 'work') && s?.do === 'go') || (o === 'work' && s?.do === 'act'));
}
/** Who ties a squad's light: the leader, if nobody steers them and nothing is in their hand; else the first in the ranks whose hand is free, and only if there is none somebody who lays something down. */
function bearer(w: World, q: Squad): Person | null {
  const l = q.who.slice(0, q.wide * 2 + 1).map((i) => w.people[i]).filter((p) => free(p) && isAble(w, p) && goesWith(w, q, p) && p.hand !== 'torch'); return l.find((p) => !p.hand && !p.pulls) ?? l[0] ?? null;
}

/* ---- by themselves ---- */
const RED = [[1, 1], [-1, 1], [0, 2], [2, 0], [-2, 0], [0, 1], [1, 0], [-1, 0], [0, -1]] as const;
/** Where a fire lit from `c` goes: the first dry cell before their feet with nothing on it. */
function hearth(w: World, land: LandId, c: Cell): Cell {
  for (const [du, dv] of RED) { const u = (c % WIDE) + du; const v = Math.floor(c / WIDE) + dv; const x = v * WIDE + u; if (u >= 0 && u < WIDE && v >= 0 && v < HIGH && dry(w, land, x) && sideOf(w, land, x) === sideOf(w, land, c) && !thingsOf(w, land).some((y) => y.at === x)) return x; }
  return c;
}
const fireAct = (w: World, land: LandId, c: Cell): Step => ({ do: 'act', act: { kind: 'hands/fire', on: hearth(w, land, c), need: 60, own: 1 } });
/** The nearest wood edge to break sticks from, not on the boar's ground, nor by the landing, where sticks are for a raft. */
function bushBy(w: World, land: LandId, c: Cell, r: number, ok: (x: Cell) => boolean): Cell | null {
  const g = gridOf(w, land).ground; const u = c % WIDE; const v = Math.floor(c / WIDE); const l: Cell[] = []; const { landing } = w.lands[land].survey.places;
  for (let dv = -r; dv <= r; dv++) for (let du = -r; du <= r; du++) if (du * du + dv * dv <= r * r && u + du >= 0 && u + du < WIDE && v + dv >= 0 && v + dv < HIGH && g[c + dv * WIDE + du] === 'w') l.push(c + dv * WIDE + du);
  return l.sort((a, b) => apart2(a, c) - apart2(b, c) || a - b).find((x) => (landing === undefined || apart2(x, landing) > 25) && ok(x) && !others.boar.minds(w, land, x)) ?? null;
}
const breaks = (on: Cell, n: number): Step[] => Array.from({ length: n }, () => ({ do: 'act', act: { kind: 'hands/break', on, need: 160, own: 1 } }) as const);
const layDown = (on: Cell, keep: number): Step => ({ do: 'act', act: { kind: 'hands/down', on, need: 0, own: 1, data: keep } });
/** What they keep in the arms while they gather for a fire, food and nothing else, and how many feedings fit beside it. With both arms full of food it is laid down too. */
function roomFor(w: World, p: Person): { keep: number; per: number } { let keep = 0; let room = bears(w, p); for (const k of EDIBLE) { keep += p.load[k] ?? 0; room -= (p.load[k] ?? 0) * SIZE[k]; } return room >= 1 ? { keep, per: Math.floor(room) } : { keep: 0, per: Math.max(1, Math.floor(bears(w, p))) }; }
/** Is there more in the arms than what they keep? Fewer sticks than a fire takes stay there too: those broken off next go with them, and none is left lying by itself. */
const spare = (p: Person, keep: number): boolean => loads(p.load) - (fuelOf(p.load) ? 0 : p.load.withies ?? 0) > keep;
/** Where the nearest sticks lie that were laid by for a fire, within 20 cells. */
function laidBy(w: World, p: Person, c: Cell, ok: (x: Cell) => boolean): Cell | null {
  let best: Cell | null = null; for (const x of thingsOf(w, p.land, 'hands/heap')) if (x.holds?.withies && fuelOf(x.holds) && !x.trip && apart2(x.at, c) <= 400 && (best === null || apart2(x.at, c) < apart2(best, c)) && mayBurn(w, p, x, x.at, sideOf(w, p.land, x.at)) && ok(x.at)) best = x.at; return best;
}
/** The way to one feeding: none when it is in their arms; else from what lies round the fire or round them, else broken off at the nearest wood edge, as much as fits. Null when there is none. `at`: where they are with it. */
function fetches(w: World, p: Person, c: Cell, by: Cell, ok: (x: Cell) => boolean): { steps: Step[]; at: Cell; broke?: 1 } | null {
  const { land } = p; const edge = (): Cell | null => bushBy(w, land, by, 20, ok); const laid = by === c ? laidBy(w, p, c, ok) : null; // a new fire burns where the sticks for it lie
  if (fuelOf(p.load)) return laid === null || apart2(laid, c) <= 9 ? { steps: [], at: c } : { steps: [{ do: 'go', to: laid }], at: laid }; const { keep, per } = roomFor(w, p); const clear = (on: Cell): Step[] => (spare(p, keep) ? [layDown(on, keep)] : []);
  for (const at of by === c ? [laid ?? c] : [by, c]) for (const x of thingsOf(w, land)) { const cost = x.holds && fuelOf(x.holds); if (!cost || x.trip || !ok(x.at) || !mayBurn(w, p, x, at, sideOf(w, land, at))) continue; const what = (Object.keys(cost) as Good[])[0]; return { steps: [{ do: 'go', to: x.at }, ...clear(x.at), { do: 'take', at: x.id, what, n: cost[what]! }], at: x.at }; }
  const to = edge() ?? (by === c ? null : bushBy(w, land, c, 20, ok)); return to === null ? null : { steps: [{ do: 'go', to }, ...clear(to), ...breaks(to, by === c ? 1 : per)], at: to, broke: 1 };
}
/** How often a fire has to be fed from then on to burn until the morning. No more than that is gathered, or it would lie there when they get up. */
const nights = (w: World, from: Tick): number => Math.max(0, Math.ceil((morning(w.t) - from) / FED.wood));
/** The fire of a player that they go to: one that burns before one that is out, then the nearest. */
function hearthOf(w: World, p: Person, c: Cell, ok: (x: Cell) => boolean): Thing | null {
  let best: Thing | null = null; for (const x of thingsOf(w, p.land, 'hands/fire')) if (stays(x) && apart2(x.at, c) <= 1600 && (!best || Number(burns(w, x)) > Number(burns(w, best)) || (burns(w, x) === burns(w, best) && apart2(x.at, c) < apart2(best.at, c))) && ok(x.at)) best = x; return best;
}
const LIGHTS = 'night/fire'; const PILES = 'night/pile'; // slots: somebody is lighting a fire, or gathers for one
/** Where somebody near is about to light one: that is enough for all of them. */
function lighter(w: World, p: Person, c: Cell, ok: (x: Cell) => boolean): Cell | null {
  for (const q of peopleIn(w, p.land)) { if (q.id === p.id || q.down !== null || !q.plan || apart2(placeOf(w, q), c) > 400) continue; for (const s of q.plan.steps) if (s.do === 'act' && (s.act.kind === 'hands/fire' || s.act.kind === 'hands/relight')) { const at = typeof s.act.on === 'number' ? s.act.on : w.things[s.act.on]?.at; if (at !== undefined && apart2(at, c) <= 144 && ok(at)) return at; } } return null;
}
/** Nothing that is lit can be reached. The fire of a player that is out is lit again when they have what it takes or can get it; without one it is one for this night, from what is there. */
function campHere(w: World, p: Person, c: Cell): Plan {
  const { land } = p; const side = sideOf(w, land, c); const may = ours(w, p); const ok = (x: Cell) => sideOf(w, land, x) === side && may(x) && reach(w, land, c, x); const why = 'night/camp';
  const with_ = lighter(w, p, c, ok); if (with_ !== null) { const to = stand(w, land, with_ + RING[num(p.id) % 8][0]); return plan(w, p, 'night/wait', [...(apart2(to, c) <= 5 || !ok(to) ? [] : [{ do: 'go', to } as const]), { do: 'wait', ticks: 60 }]); }
  let old = hearthOf(w, p, c, ok); if (!old) for (const x of thingsOf(w, land, 'hands/fire')) if (apart2(x.at, c) <= 64 && ok(x.at) && (!old || apart2(x.at, c) < apart2(old.at, c))) old = x; // or one of this night that went out
  if (old) { const f = fetches(w, p, c, old.at, ok); if (f) return plan(w, p, why, [...f.steps, { do: 'go', to: beside(w, p, old) }, { do: 'act', act: { kind: 'hands/relight', on: old.id, need: 20 } }, ...(f.broke ? [layDown(old.at, roomFor(w, p).keep)] : [])], LIGHTS); }
  const f = dry(w, land, c) ? fetches(w, p, c, c, ok) : null; if (!f) return plan(w, p, 'night/wait', [{ do: 'wait', ticks: 200 }]); const at = dry(w, land, f.at) ? f.at : c; // sticks that lie where no fire can burn are brought back to here
  /* first the light, then what it needs until the morning, broken off beside it */
  return plan(w, p, why, [...f.steps, ...(at === f.at ? [] : [{ do: 'go', to: at } as const]), fireAct(w, land, at), ...(f.broke ? pile(w, p, f.at, nights(w, w.t) - 1, at) : [])], LIGHTS);
}
/** Sticks for so many feedings, broken off at `on` and laid down there, or carried to `to`. */
function pile(w: World, p: Person, on: Cell, n: number, to: Cell = on): Step[] {
  const { keep, per } = roomFor(w, p); const out: Step[] = []; const go = (c: Cell): Step[] => (to === on ? [] : [{ do: 'go', to: c }]);
  for (let k = n; k > 0; k -= per) out.push(...go(on), ...breaks(on, Math.min(per, k)), ...go(to), layDown(to, keep)); return out;
}
/** Whoever sleeps by a fire with too little beside it to burn until the morning gets the rest, as long as it is not out into the dark of a place where they are hunted. */
function fetchMore(w: World, p: Person, f: Thing, c: Cell): Plan | null {
  const { land } = p; if (f.light!.to < 0 || peopleIn(w, land).some((q) => q.plan?.slot === PILES && apart2(placeOf(w, q), f.at) <= 144)) return null; const n = nights(w, f.light!.to) - lies(w, p, f.at) - feedings(p.load); if (n <= 0) return null; const may = ours(w, p);
  const on = bushBy(w, land, f.at, 10, (x) => sideOf(w, land, x) === sideOf(w, land, f.at) && may(x) && reach(w, land, c, x) && (litAt(w, land, x) || !threatens(w, land, x))); if (on === null) return null;
  return plan(w, p, 'night/sticks-in', pile2(w, p, on, n, beside(w, p, f)), PILES);
}
/** The same, with whatever else is in the arms laid down first. */
const pile2 = (w: World, p: Person, on: Cell, n: number, to: Cell): Step[] => [...(spare(p, roomFor(w, p).keep) ? [{ do: 'go', to } as const, layDown(to, roomFor(w, p).keep)] : []), { do: 'go', to: on }, ...pile(w, p, on, n, to)];
/** From 15 to 18, for whoever has no bed and no shelter: what the fire of the night needs is laid beside it by day, or, with no fire of a player's to go to, at the wood edge where one will be lit. One of them does it for all who are near. */
function ahead(w: World, land: LandId): Effect[] {
  const h = hourOf(w.t); if (h < 15 || h > 18) return []; const out: Effect[] = []; const seen: Cell[] = []; const roofed = new Map<TownId, boolean>(); const dusk = (dayOf(w.t) + 1) * DAY - 13 * HOUR; // at 18 the first of them light theirs
  const all = peopleIn(w, land); const laden = (p: Person): boolean => loads(p.load) > 0 && !roomFor(w, p).keep && !!EDIBLE.find((k) => p.load[k]); // both arms full of food: somebody else goes, if there is one, or it would lie on the ground
  for (const p of all.some(laden) ? [...all.filter((q) => !laden(q)), ...all.filter(laden)] : all) {
    if (!alone(p) || p.squad || !isGrown(w, p) || (p.plan && ([...THEIRS].includes(p.plan.from) || p.plan.steps[0]?.do === 'sleep')) || still(w, p)) continue; const t = mineOf(p); let r = roofed.get(t); if (r === undefined) roofed.set(t, r = others.homes.bedless(w, t) <= 0); if (r) continue;
    const c = isNear(w, land) ? placeOf(w, p) : aboutAt(w, p); const side = sideOf(w, land, c); const may = ours(w, p); if (!dry(w, land, c) || seen.some((x) => apart2(x, c) <= 144 && sideOf(w, land, x) === side && may(x)) || others.homes.bedBy(w, p.id) || others.homes.shelterBy(w, p.id)) continue;
    const ok = (x: Cell): boolean => sideOf(w, land, x) === side && may(x) && reach(w, land, c, x); const f = hearthOf(w, p, c, ok); const by = f?.at ?? c; seen.push(c); if (f) { if (seen.includes(f.at)) continue; seen.push(f.at); }
    if (peopleIn(w, land).some((q) => q.plan?.slot === PILES && apart2(placeOf(w, q), by) <= 400 && may(placeOf(w, q))) || (f && f.light!.to < 0)) continue;
    const need = nights(w, Math.max(dusk, f?.light!.to ?? 0)) - feedings(p.load); if (need <= lies(w, p, by)) continue; const laid = f ? null : laidBy(w, p, c, ok); const on = bushBy(w, land, laid ?? by, 20, ok); if (on === null) continue; const n = need - lies(w, p, f ? by : laid ?? on); if (n <= 0) continue;
    /* with no fire yet the last sticks stay in the arms, to light it with, or they would be broken off once more */ const steps = pile2(w, p, on, f ? n : n - 1, f ? beside(w, p, f) : on); out.push({ do: 'plan', who: p.id, plan: plan(w, p, 'night/sticks-in', f ? steps : [...steps, ...breaks(on, 1)], PILES) });
  }
  return out;
}
function next(w: World, p: Person): Plan | null {
  if (!isDark(w.t) || p.trip || !isAble(w, p)) return null; const { land } = p; const c = placeOf(w, p); const torch = p.hand === 'torch'; const sits = sliceOf(w).watched[mineOf(p)];
  if (sits && sits[0] === p.id && sits[1] === dayOf(w.t)) { const t = w.towns[mineOf(p)]; const q = t.land === land ? watch(w, p, t) : null; if (q) return q; }
  const by = lampsOf(w, land).some((x) => burns(w, x) && x.kind !== 'family/loner' && apart2(x.at, c) <= x.light!.r * x.light!.r); /* the small fire of somebody alone is nothing to lie down by */ const cold = wet(w, p); const sticks = () => plan(w, p, 'night/sticks', [{ do: 'act', act: sticksAct(c) }]);
  if (cold && warmAt(w, land, c, 5)) return plan(w, p, 'night/dry', [{ do: 'wait', ticks: 200 }]);
  const near = by && !cold ? offers.fireBy(w, land, c) : null; const asks = thingsOf(w, land, 'homes/shelter').length > 0 || !!near; const roof = asks ? others.homes.bedBy(w, p.id) ?? others.homes.shelterBy(w, p.id) : null; // with no shelter in the land and no fire by them it is all the same
  if (by && !cold && !roof) { // `homes` puts whoever has a roof under it
    const f = near && apart2(near.at, c) <= HOME && sideOf(w, land, near.at) === sideOf(w, land, c) ? near : null; const more = f && isGrown(w, p) ? fetchMore(w, p, f, c) : null; if (more) return more;
    /* home is over dark water: they lie down by this fire, or `hands` would send them through it */
    const t = w.towns[mineOf(p)]; const s = t?.land === land ? others.life.starts(w, p.id)?.[0] ?? heartOf(w, t) : null; if (f && s !== null && sideOf(w, land, s) !== sideOf(w, land, c) && !others.river.dry(w, land, c, s)) return plan(w, p, 'night/by-fire', [{ do: 'go', to: beside(w, p, f) }, { do: 'sleep', at: f.id }]);
  }
  /* the light of somebody they have not met is no fire to lie by: they light their own */
  if (by && !cold && !roof && alone(p) && isGrown(w, p)) { const f = near; const own = others.life.starts(w, p.id); if (f && own && apart2(f.at, own[1]) < apart2(f.at, own[0])) { const camp = campHere(w, p, c); if (camp.slot === LIGHTS) return camp; } }
  /* a lit house gives light and keeps nobody warm outside: whoever finds no bed in it lights their own */
  if (by && !cold && !roof && !near && alone(p) && isGrown(w, p) && !others.homes.bedBy(w, p.id) && !others.homes.shelterBy(w, p.id)) { const camp = campHere(w, p, c); if (camp.slot === LIGHTS || camp.why?.key === 'night/wait') return camp; }
  if (roof && !roof.beds && apart2(roof.at, c) <= 9) return null; // they are at their shelter, which gives no light and needs none
  if (by && !cold) return !torch && w.t - p.woke < 7 * HOUR ? sticks() : null;
  if (others.lead.keepsUp(w, p.id)) return torch || by ? null : sticks(); const start = Math.floor((w.t + HOUR) / DAY) * DAY + 12 * HOUR; if (!cold && w.rules.work && p.trait === 'hardy' && !p.worn && torch && w.t - start < EXTRA[others.traits.level(w, p.id) - 1]) return null;
  if (peopleIn(w, land).some((q) => q.down !== null)) return torch || by ? null : sticks(); // `life` sees to them first
  const to = (cold ? toLight(w, p, c, shelters(w, p, true)) : null) ?? (by ? null : roof && !roof.beds ? toLight(w, p, c, [roof]) : null) ?? (by ? null : toLight(w, p, c, shelters(w, p, false, false))); if (by && !to) return null;
  if (!torch && !by && !(to && apart2(to.x.at, c) <= HOME)) return sticks();
  if (!to) { const camp = campHere(w, p, c); const last = camp.slot === LIGHTS && camp.steps.some((s) => s.do === 'act' && s.act.kind === 'hands/relight') ? null : toLight(w, p, c, shelters(w, p, true)); return last ? plan(w, p, 'night/home', [{ do: 'go', to: beside(w, p, last.x) }]) : camp; } // the fire of a player first, then one that somebody lit for this night, then one of their own
  const at = beside(w, p, to.x); return at === c ? null : plan(w, p, 'night/home', [{ do: 'go', to: at }]);
}

/* ---- in before dark ---- */
/** How long a task of `work` still takes them, walks and all. */
function takes(w: World, p: Person): number {
  let k = 0; let at = placeOf(w, p); for (const s of p.plan?.steps ?? []) { if (s.do === 'go') { k += Math.floor(cost(w, p.land, at, s.to) / 70); at = s.to; } else k += s.do === 'act' ? Math.floor((s.act.need * 100 - (w.done[`${p.land}|${s.act.kind}|${s.act.on}`] ?? 0)) / 70) : s.do === 'wait' ? s.ticks : 10; } return k;
}
const THEIRS = ['night', 'life', 'homes', 'lead'];
function homeward(w: World, land: LandId): Effect[] {
  const h = hourOf(w.t); if (h < 15 || h > 18) return []; const out: Effect[] = []; const lasts = (x: Thing): boolean => !!x.beds || x.light!.to < 0 || x.light!.to > w.t + (20 - h) * HOUR; const here = isNear(w, land); const near = h === 18 ? HOME : 400;
  const fires: Thing[] = []; const homes = new Map<TownId | null, Thing[]>(); for (const x of lampsOf(w, land)) if (x.beds) { const l = homes.get(x.town); if (l) l.push(x); else homes.set(x.town, [x]); } else if (isFire(w, x) && lasts(x)) fires.push(x);
  for (const p of peopleIn(w, land)) {
    if (!alone(p) || p.squad || (p.plan && (THEIRS.includes(p.plan.from) || p.plan.steps[0]?.do === 'sleep')) || still(w, p)) continue; const c = here ? placeOf(w, p) : aboutAt(w, p); const side = sideOf(w, land, c); const by = (x: Thing): boolean => apart2(x.at, c) <= near && sideOf(w, land, x.at) === side && ours(w, p)(x.at);
    if (fires.some(by) || homes.get(mineOf(p))?.some(by) || homes.get(p.town)?.some(by)) continue; // most are there, and nothing more has to be looked at
    const all = shelters(w, p, false); const lasting = all.filter(lasts); const l = lasting.length ? lasting : all; // not to one that is out by the time it is dark
    if (l.some((x) => apart2(x.at, c) <= near && sideOf(w, land, x.at) === side)) continue; const to = toLight(w, p, c, l); if (!to) continue; const walk = Math.floor(to.k / 70);
    const extra = p.trait === 'hardy' ? EXTRA[others.traits.level(w, p.id) - 1] : 0; if (walk <= (18 - h) * HOUR + extra) continue;
    if (p.plan?.from === 'work' && w.t + takes(w, p) + walk <= w.t + (19 - h) * HOUR) continue; out.push({ do: 'plan', who: p.id, plan: plan(w, p, 'night/home', [...(borne(p.load) > 1 && !others.river.dry(w, land, c, to.x.at) ? [{ do: 'act', act: { kind: 'hands/down', on: c, need: 0, own: 1, data: 1 } } as const] : []), { do: 'go', to: beside(w, p, to.x) }]) }); // one load comes through the shallows, more is swept off
  }
  return out;
}

/* ---- who feeds the fire ---- */
/** The fire in the middle of a town or a camp, with a store or without: that of a player before one that was lit for the night. */
const townFire = (w: World, t: Town): Thing | null => { const c = heartOf(w, t); let best: Thing | null = null; for (const x of thingsOf(w, t.land, 'hands/fire')) if (apart2(x.at, c) <= 30 && (!best || Number(stays(x)) > Number(stays(best)) || (stays(x) === stays(best) && apart2(x.at, c) < apart2(best.at, c)))) best = x; return best; };
const keptIn = (w: World, t: Town): boolean => others.homes.bedless(w, t.id) > 0 || threatens(w, t.land, heartOf(w, t)) || w.sightings.some((s) => s.town === t.id);
const slotOfWatch = (t: Town): string => `night/watch-${t.id}`;
/** Sitting up: wood on the fire whenever it is low, until it burns to the morning. One who finds no fire lights one, and is asked again. */
function watch(w: World, p: Person, t: Town): Plan | null {
  const { land } = t; const f = townFire(w, t); const c = placeOf(w, p); const end = morning(w.t); const mid = heartOf(w, t);
  if (!f) {
    const got = !!fuelOf(p.load); let take: Step[] | null = got ? [] : null; if (!got) for (const [what, n] of FUEL) if (!take) { const s = storesOf(w, t.id).find((x) => (x.holds?.[what] ?? 0) >= n && holdsYet(w, p, what) >= n && reach(w, land, c, x.at)); if (s) take = [{ do: 'go', to: s.at }, { do: 'take', at: s.id, what, n }]; }
    if (!take || !reach(w, land, c, mid)) return null; const u = stand(w, land, mid + 2); return plan(w, p, 'night/watch', [...take, { do: 'go', to: u }, fireAct(w, land, u)], slotOfWatch(t));
  }
  if (f.light!.to < 0 || !reach(w, land, c, f.at)) return null; const at = beside(w, p, f); const steps: Step[] = apart2(at, c) > 2 || apart2(f.at, c) > 11 /* out of reach of it */ ? [{ do: 'go', to: at }] : []; let now = w.t + Math.ceil(cost(w, land, c, at) / 80);
  for (let to = f.light!.to; to < end && steps.length < 12;) { const wait = to - 300 - now; if (wait > 0) { steps.push({ do: 'wait', ticks: wait }); now += wait; } steps.push({ do: 'act', act: { kind: 'night/feed', on: f.id, need: 20, data: 0 } }); now += 25; to = Math.max(to, now) + FED.wood; }
  if (end - now > 0) steps.push({ do: 'wait', ticks: end - now }); if (!steps.length) return null; /* it is all but morning */ return plan(w, p, 'night/watch', steps, slotOfWatch(t));
}
/** Those of a town who could, in the order they are asked: not last night's, whoever is best known last, then by number. */
function sitters(w: World, t: Town, last: PersonId | null, tired: boolean): Person[] {
  const l = peopleIn(w, t.land).filter((p) => mineOf(p) === t.id && alone(p) && !p.squad && isGrown(w, p) && p.health > 6 && (tired || !p.worn) && !p.plan?.slot?.startsWith('life/') && !p.plan?.slot?.startsWith('night/') && sideOf(w, t.land, placeOf(w, p)) === sideOf(w, t.land, heartOf(w, t)) && reach(w, t.land, placeOf(w, p), heartOf(w, t))); let top = 0; for (const p of l) top = Math.max(top, p.rep);
  const order = (p: Person) => (p.id === last ? 2 : top > 0 && p.rep === top ? 1 : 0); return l.sort((a, b) => order(a) - order(b) || num(a.id) - num(b.id));
}
/** At 19, and on each later hour if nobody sits there and the fire is low. Before the first two have met there is nobody to take turns with. */
function fires(w: World, land: LandId, slice: Slice): Effect[] {
  if (!isDark(w.t)) return []; const first = hourOf(w.t) === 19; const out: Effect[] = []; const today = dayOf(w.t); const own = new Set<ThingId>(); const end = morning(w.t);
  if (others.life.met(w)) for (const t of Object.values(w.towns).filter((x) => x.land === land).sort((a, b) => num(a.id) - num(b.id))) {
    const f = townFire(w, t); if (f && peopleIn(w, land).some((p) => p.plan?.slot === slotOfWatch(t))) own.add(f.id); const has = stock(w, t.id); if (!storesOf(w, t.id).length || (f && (f.light!.to < 0 || f.light!.to >= end || (!first && left(w, f) > LOW)))) continue;
    if (peopleIn(w, land).some((p) => p.plan?.slot === slotOfWatch(t)) || !keptIn(w, t)) continue; const last = slice.watched[t.id]; const wasLast = last && last[1] >= today - 1 ? last[0] : null;
    if (f && has.peat) { const p = sitters(w, t, null, true).filter((q) => !q.plan?.slot).map((q) => ({ q, d: apart2(placeOf(w, q), f.at) })).sort((a, b) => a.d - b.d || num(a.q.id) - num(b.q.id))[0]?.q; if (p) { out.push({ do: 'plan', who: p.id, plan: plan(w, p, 'night/tend', [{ do: 'go', to: beside(w, p, f) }, { do: 'act', act: { kind: 'night/feed', on: f.id, need: 20, data: 1 } }], `night/peat-${t.id}`) }); own.add(f.id); continue; } }
    /* enough for the whole night at 19, what is on the fire already counted */ const lack = Math.ceil((end - Math.max(w.t, f?.light!.to ?? 0)) / FED.wood); if (feedings(has) < (first ? Math.min(3, lack) : 1)) continue; for (const p of sitters(w, t, wasLast, false)) { const q = watch(w, p, t); if (q) { if (f) for (const o of peopleIn(w, land)) if (o !== p && !o.by && o.plan?.slot === `hands/tend-${f.id}`) out.push({ do: 'plan', who: o.id, plan: null }); /* one load is enough: what they hold goes back to the store */ if (f) own.add(f.id); out.push({ do: 'plan', who: p.id, plan: q }); slice.watched = { ...slice.watched, [t.id]: [p.id, today] }; break; } }
  }
  /* whoever had lain down in the open before there was a fire near them goes to it */
  if (hourOf(w.t) >= 19 && hourOf(w.t) <= 22) for (const p of peopleIn(w, land)) { const s = p.plan?.steps.at(-1); if (!alone(p) || p.squad || s?.do !== 'sleep' || s.at) continue; const f = offers.fireBy(w, land, placeOf(w, p)); if (f && apart2(f.at, placeOf(w, p)) <= 144 && ours(w, p)(f.at) && sideOf(w, land, f.at) === sideOf(w, land, placeOf(w, p))) out.push({ do: 'plan', who: p.id, plan: plan(w, p, 'night/by-fire', [{ do: 'go', to: beside(w, p, f) }, { do: 'sleep', at: f.id }]) }); }
  /* where nobody sits up whoever sleeps by it wakes, puts something on and lies down again: it is done in a moment, and whoever is steered would not be asked */
  const paid = new Set<PersonId | ThingId>(); for (const x of thingsOf(w, land, 'hands/fire')) {
    const out_ = !burns(w, x); if (own.has(x.id) || x.light!.to < 0 || (!out_ && left(w, x) > LOW) || x.light!.to >= end) continue; // one that went out is lit again by whoever lies beside it, but not for whoever is steered: they may have put it out
    const l = peopleIn(w, land).filter((p) => p.down === null && !p.trip && !(out_ && p.by) && ((out_ ? p.plan?.steps.some((s) => s.do === 'sleep') : p.plan?.steps[0]?.do === 'sleep') || (!p.by && (!p.plan || p.plan.steps[0]?.do === 'wait' || p.plan.steps.at(-1)?.do === 'sleep'))) && apart2(cellOf(p.u, p.v), x.at) <= 25 && sideOf(w, land, x.at) === sideOf(w, land, cellOf(p.u, p.v)) && isGrown(w, p));
    for (const p of l) { const by = fuelBy(w, p, !p.by && !paid.has(p.id), undefined, paid) ?? fuelBy(w, p, false, x.at, paid); if (!by) continue; paid.add(by.at); out.push({ do: 'pay', at: by.at, cost: by.cost, then: [{ do: 'burn', id: x.id, ticks: FED.wood }, ...(p.by ? [tell(w, p, 2, { key: 'night/stirred', with: { name: p.name } })] : [])] }); break; }
  }
  return out;
}

/* ---- cold ---- */
function chill(w: World, land: LandId, near: boolean): Effect[] {
  const out: Effect[] = []; const dark = isDark(w.t); const h = hourOf(w.t);
  for (const p of peopleIn(w, land)) {
    if (!wet(w, p) || still(w, p)) continue; const c = near ? placeOf(w, p) : aboutAt(w, p); if (!near && warmAt(w, land, c, 5)) out.push({ do: 'person', who: p.id, set: { wetTo: w.t } });
    if (!dark || p.down !== null || !canHurt(w, p) || p.wetTo - w.t > 1300 || (p.wear === 'pelt' && h % 2) || (p.trait === 'hardy' && others.traits.level(w, p.id) === 3)) continue;
    if (!inCold(w, land, c)) continue;
    out.push({ do: 'hurt', who: p.id, n: 1, how: { key: 'night/cold' } }, ...(p.by || p.health <= 7 ? [tell(w, p, p.by || p.health <= 5 ? 2 : 1, { key: 'night/chilled', with: { name: p.name } })] : []));
  }
  return out;
}

/* ---- once a second, and once an hour ---- */
/** Torches that are out or not counted yet, and squads without a light. */
function lights(w: World, land: LandId, slice: Slice): Effect[] {
  const out: Effect[] = []; const dark = isDark(w.t); const gone = new Set<PersonId>(); let { torch, ties } = slice; const newTorch = (): void => { if (torch === slice.torch) torch = { ...torch }; }; const newTies = (): void => { if (ties === slice.ties) ties = { ...ties }; }; // copied only when something in them is new
  const live = nearNow(w, land); // where nobody looks a torch has no clock: it would only be tied again, and thousands of times are copied with every slice
  const drop = (id: string): void => { newTorch(); delete torch[id as PersonId]; }; const count = (id: PersonId): void => { if (!live) return; newTorch(); torch[id] = dark ? Math.min(w.t + STICKS, morning(w.t)) : w.t + STICKS; };
  if (live) for (const p of peopleIn(w, land)) if (p.hand === 'torch' && torch[p.id] === undefined) count(p.id);
  for (const id in slice.torch) { const p = w.people[id as PersonId]; if (p && (p.land !== land || (p.hand === 'torch' && torch[p.id] > w.t))) continue;
    const early = p?.by && dark && p.hand !== 'torch' && torch[p.id] > w.t; if (early) out.push(tell(w, p, 2, { key: 'night/laid-out', with: { name: p.name } })); // something else was taken in the hand
    drop(id); if (p?.hand === 'torch') { gone.add(p.id); out.push({ do: 'person', who: p.id, set: { hand: null } }); if (p.by && dark) out.push(tell(w, p, 2, { key: 'night/burnt-out', with: { name: p.name } })); } }
  /* a squad on the move carries one light, never one a head. Somebody ties it as they walk, and nobody stops for it: whoever stood still to do it would be left behind in the dark with the light */
  const soon = dark || isDark(w.t + TIE); const has = (q: Squad, i: PersonId): boolean => w.people[i].hand === 'torch' && !gone.has(i) && goesWith(w, q, w.people[i]);
  const kindle = (p: Person): void => { out.push(...lit(p), ...(gone.has(p.id) ? [{ do: 'person', who: p.id, set: { hand: 'torch' } } as const] : [])); count(p.id); };
  const untie = (id: string): void => { newTies(); delete ties[id as PersonId]; }; for (const id in slice.ties) { const p = w.people[id as PersonId]; if (!p || !p.squad || !free(p) || !soon) untie(id); }
  if (soon) for (const [q, front] of lineOf(w, land)) {
    if (q.order.do === 'camp') continue; const torches = q.who.filter((i) => has(q, i)); const keep = torches.find((i) => i === q.who[0]) ?? torches.find((i) => ranked(w, w.people[i])) ?? torches[0]; // not that of somebody steered who only comes by: it goes when they do
    for (const i of q.order.do === 'work' ? q.who.filter((x) => w.people[x].hand === 'torch' && !gone.has(x)) : torches) if (i !== keep && (q.order.do === 'work' || ranked(w, w.people[i])) && free(w.people[i])) { out.push({ do: 'person', who: i, set: { hand: null } }); drop(i); }
    const ends = keep === undefined ? 0 : (torch[keep] ?? 1e12) - w.t; const at = q.who.find((i) => ties[i] !== undefined);
    if (at !== undefined) { if (ties[at] <= w.t && dark && (ends <= 0 || at === keep)) { untie(at); kindle(w.people[at]); } continue; }
    if (ends > TYING + 20 || !moves(w, q, front)) continue; const p = keep !== undefined && free(w.people[keep]) ? w.people[keep] : bearer(w, q); if (!p) continue;
    if (live) { newTies(); ties[p.id] = w.t + (dark ? TYING : TIE); } else if (dark) kindle(p);
  }
  slice.torch = torch; slice.ties = ties; return out;
}
const nearNow = (w: World, land: LandId): boolean => seen(w) && (steered(w).some((p) => p.land === land) || Object.values(w.looks).includes(land));
/** Whoever nobody steers and who would go on blind ties sticks first; and so does whoever has little left of theirs. */
function setOut(w: World, land: LandId, turn: number, slice: Slice): Effect[] {
  let { torch } = slice;
  const out: Effect[] = []; if (!isDark(w.t)) return out;
  for (const p of peopleIn(w, land)) {
    if (!p.plan || (turn >= 0 && num(p.id) % 20 !== turn)) continue; if (!free(p) || !isAble(w, p) || marches(w, p) || still(w, p)) continue; const s = p.plan.steps[0]; if (s?.do !== 'go' && s?.do !== 'act') continue; // whoever is with a squad, or on the way back to it, goes by its light
    if (p.hand === 'torch' ? turn >= 0 && torchLeft(w, p) <= LOW && torchLeft(w, p) + w.t < morning(w.t) && !(s.do === 'act' && s.act.kind === 'night/sticks') && !thingLit(w, land, placeOf(w, p)) : blind(w, p)) { out.push(lightFirst(w, p)); if (p.hand === 'torch') { if (torch === slice.torch) torch = { ...torch }; torch[p.id] = Math.min(w.t + STICKS, morning(w.t)); } } // the new one counts from here, for all of them at once
  }
  slice.torch = torch; return out;
}
/** The slice is given back only when something in it is new. */
const kept = (w: World, slice: Slice): Effect[] => { const s = sliceOf(w); return slice.torch !== s.torch || slice.watched !== s.watched || slice.peat !== s.peat || slice.ties !== s.ties ? [{ do: 'slice', value: slice }] : []; };

export const part: Part = {
  name: 'night', version: 2, text, things: { post: { label: 'Lamp post' } },
  offers: offersFor, fits: unfit, entry, ready, done, next,
  tick(w, land) {
    const turn = w.t % 20; const slice = { ...sliceOf(w) }; const out: Effect[] = setOut(w, land, turn, slice);
    if (turn === 0) out.push(...lights(w, land, slice)); out.push(...kept(w, slice));
    if (turn === 10) for (const p of peopleIn(w, land)) if (wet(w, p) && warmAt(w, land, cellOf(p.u, p.v), 5)) out.push({ do: 'person', who: p.id, set: { wetTo: p.wetTo - 80 } });
    return out;
  },
  hour(w, land, near) {
    const slice = { ...sliceOf(w) }; const out = [...lights(w, land, slice), ...chill(w, land, near)]; const go = homeward(w, land); const goes = new Set(go.flatMap((e) => (e.do === 'plan' ? [e.who] : []))); out.push(...ahead(w, land).filter((e) => e.do !== 'plan' || !goes.has(e.who)), ...go); const f = fires(w, land, slice);
    for (const id in slice.peat) if (slice.peat[id as ThingId] <= w.t || !w.things[id as ThingId]) { slice.peat = { ...slice.peat }; delete slice.peat[id as ThingId]; }
    for (const t in slice.watched) if (!w.towns[t as TownId] || !w.people[slice.watched[t as TownId][0]]) { slice.watched = { ...slice.watched }; delete slice.watched[t as TownId]; }
    const told = new Set(f.flatMap((e) => (e.do === 'plan' ? [e.who] : []))); return [...out, ...f, ...setOut(w, land, -1, slice).filter((e) => e.do !== 'plan' || !told.has(e.who)), ...kept(w, slice)];
  },
  dawn(w, land) {
    const slice = { ...sliceOf(w) }; const out: Effect[] = []; const here = peopleIn(w, land); for (const p of here) if (p.hand === 'torch') out.push({ do: 'person', who: p.id, set: { hand: null } });
    if (Object.keys(slice.torch).length) { slice.torch = { ...slice.torch }; for (const p of here) delete slice.torch[p.id]; } return [...out, ...kept(w, slice)];
  },
  tasks(w, town): Task[] {
    if (!stock(w, town.id).oil) return []; const out: Task[] = [];
    for (const x of thingsOf(w, town.land, 'night/post')) { const s = x.town === town.id && !x.trip && x.n.oil === 1 && left(w, x) < DAY ? storeBy(w, town.id, x.at, 'oil', 'has') : null; if (s) out.push({ id: `night/post-${x.id}`, town: town.id, why: { key: 'night/filling' }, rank: 2, hands: 1, steps: [{ do: 'go', to: s.at }, { do: 'take', at: s.id, what: 'oil', n: 1 }, { do: 'go', to: x.at }, { do: 'act', act: { kind: 'night/fill', on: x.id, need: 40, data: 1 } }] }); }
    return out;
  },
};
/** To sleep by: of what burns now, reaches 7 cells or more, is within 40 and can be got to, the nearest; the fire of a player on the same bank before one that was lit for the night. */
export const offers = {
  fireBy(w: World, land: LandId, c: Cell): Thing | null {
    const side = sideOf(w, land, c); const met = others.life.met(w); const rank = (x: Thing): number => apart2(x.at, c) + (met && (x.n.night || sideOf(w, land, x.at) !== side) ? 1e4 : 0); // before the first two have met each has their own
    let best: Thing | null = null; for (const x of lampsOf(w, land)) if (isFire(w, x) && apart2(x.at, c) <= 1600 && (!best || rank(x) < rank(best)) && reach(w, land, c, x.at)) best = x; return best;
  },
  lasts,
};

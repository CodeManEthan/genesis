/* Meals, hunger, being down, death, and the first step of the story: getting the two together. */
import {
  WIDE, FEEDS, HOUR, MEAL, NO_STORE, TRAITS, YEAR,
  type Act, type Cell, type Effect, type Good, type Goods, type LandId, type Offer, type Part, type PartEntry, type Person, type PersonId, type Plan, type Say, type Thing, type ThingId, type TownId, type Trait, type World,
} from '../../types.ts';
import { EDIBLE, apart2, cost, dayOf, feeds, headsOf, heartOf, holdsYet, hourOf, isDark, isGrown, loads, openAt, peopleIn, peopleOf, pickOf, placeOf, ranked, reach, shift, sideOf, stand, steered, still, stock, storeBy, storesOf, tables, thingsOf } from '../../core.ts';
import { isRoof } from '../../building.ts';
import { offers as others } from '../../offers.ts';
import { canHurt, hungerTo, seen } from '../../closed.ts';
import { firstLooks, nameFor, text } from './words.ts';
/** Whose loads they may eat from: `tables`, but for a cart that is on a trip. */
const eatsFrom = (w: World, p: Person): Goods[] => tables(w, p, (x) => others.trade.onTrip(w, x));

/** `comes`: the day somebody joins whoever is left, -1 for none. `first`: the two of the beginning, home and camp; `pile`: the second one's store.
 * `down`: who cannot walk, as last looked at: nobody has to go through everybody to know. */
interface Slice { comes: number; met: 0 | 1; first: PersonId[]; pile: ThingId | null; down: PersonId[] }
export interface Begin { names: [string, string]; who: 0 | 1; trait: Trait }
const NEW: Slice = { comes: -1, met: 1, first: [], pile: null, down: [] };
const sliceOf = (w: World): Slice => (w.slices.life as Slice | undefined) ?? NEW;

/* What closed hours change is said in closed.ts: near home hunger stops at 2, whoever is down lies there until somebody is back, nobody dies and nobody comes. Where an area threatens all of it is as when the game is open. */

export const TOIL = 12_000; // ticks at the shaft that cost a meal
const num = (id: string): number => Number(id.slice(1));
const say = (key: Say['key'], who: Person): Say => ({ key, with: { name: who.name } });

/* ---- the start ---- */
/** The two have stood side by side, or one of them is gone. */
/** Where each of the first two began, their own first, until they have met: each keeps to their own half as long. */
function starts(w: World, who: PersonId): readonly [own: Cell, other: Cell] | null {
  const s = sliceOf(w); const i = s.first.indexOf(who); const p = w.people[who]; if (i < 0 || !p || met(w)) return null; const { home, camp } = w.lands[p.land].survey.places; return home === undefined || camp === undefined ? null : i ? [camp, home] : [home, camp];
}
const met = (w: World): boolean => { const s = sliceOf(w); return s.met === 1 || s.first.some((i) => !w.people[i]); };
const storeOf = (w: World, who: PersonId): ThingId => {
  const p = w.people[who]; const s = sliceOf(w); if (s.pile && s.first[1] === who && w.things[s.pile] && !met(w)) return s.pile; return w.towns[p.stays ?? p.town].store;
};
const goodBegin = (d: any): d is Begin => {
  const name = (s: unknown) => typeof s === 'string' && s.length > 0 && s.length <= 40;
  return !!d && typeof d === 'object' && Array.isArray(d.names) && d.names.length === 2 && d.names.every(name) && (d.who === 0 || d.who === 1) && TRAITS.includes(d.trait);
};
/** Two people a short walk apart, and nothing made. They belong together from the start: a camp without a name and without a store. */
function begin(w: World, d: Begin): Effect[] {
  const land = 'l0_0' as LandId; const l = w.lands[land]; if (!l) return []; const { home, camp } = l.survey.places as { home: Cell; camp: Cell };
  const out: Effect[] = []; const n = w.next; const town: TownId = `t${n}`; const day = dayOf(w.t); const at = (c: Cell) => stand(w, land, c);
  out.push({ do: 'found', name: '', land, at: at(home), store: NO_STORE });
  const other = TRAITS.filter((t) => t !== d.trait)[pickOf(w.seed, 'life/trait', 'other', day, 2)];
  const looks = firstLooks(w.seed, day); ([[home, 0], [camp, 1]] as const).forEach(([c, i]) => out.push({ do: 'join', name: d.names[i], born: day - 400, look: looks[i], trait: d.who === i ? d.trait : other, land, at: at(c), town }));
  for (const k of [1, 2]) out.push({ do: 'person', who: `p${n + k}`, set: { ate: day - 1 } }); // they have eaten nothing yet: the first berries are their meal
  out.push({ do: 'slice', value: { comes: -1, met: 0, first: [`p${n + 1}`, `p${n + 2}`], pile: null, down: [] } satisfies Slice }); return out;
}
/** Have they stood within 3 cells of each other by now? */
function meeting(w: World, land: LandId): Effect[] {
  const s = sliceOf(w); if (s.met) return []; const [a, b] = s.first.map((i) => w.people[i]); const done: Effect = { do: 'slice', value: { ...s, met: 1 } };
  if (!a || !b) return [done]; if (a.land !== land || b.land !== land || apart2(placeOf(w, a), placeOf(w, b)) > 9) return [];
  const t = w.towns[a.town]; const at = t && t.store === NO_STORE ? [{ do: 'town', id: t.id, set: { at: placeOf(w, a) } } as const] : []; // the camp is where they met
  return [done, ...at, { do: 'news', weight: 3, who: [a.id, b.id], at: placeOf(w, a), land, say: { key: 'life/met', with: { a: a.name, b: b.name } } }];
}

/* ---- meals ---- */
/** A meal is `MEAL` portions: first what is left of the last load, then a load from the first table that has any, the plainest in it first.
 * Everybody's go off a store together: one `goods` for each store and good. */
function meals(w: World, land: LandId, who: readonly Person[]): Effect[] {
  const today = dayOf(w.t); const out: Effect[] = []; const left = new Map<Goods, Goods>(); const spots = new Map<string, Goods[]>();
  const s = sliceOf(w); const other = !s.pile || met(w) ? null : [w.things[storeOf(w, s.first[1])]?.holds, w.things[storeOf(w, s.first[0])]?.holds]; // where each had a store of their own, neither eats from the other's before they have met
  const at = (p: Person): Goods[] => {
    let l: Goods[];
    if (p.trip) l = eatsFrom(w, p); // the arms of the others too, so no two have the same
    else { const key = `${placeOf(w, p)}|${p.stays}|${p.town}`; let had = spots.get(key); if (!had) spots.set(key, had = eatsFrom(w, p).slice(0, -1)); l = [...had, p.load]; }
    const not = other?.[s.first.indexOf(p.id)]; return not ? l.filter((g) => g !== not) : l;
  };
  const rest = (g: Goods): Goods => { let r = left.get(g); if (!r) left.set(g, r = { ...g }); return r; };
  for (const p of who) {
    if (p.ate >= today || still(w, p)) continue; const l = at(p); let { fed, hunger, toil } = p;
    const eat = (): boolean => {
      while (fed < MEAL) { const g = l.find((x) => feeds(rest(x)) > 0); if (!g) return false; const k = EDIBLE.find((x) => rest(g)[x])!; shift(rest(g), k, -1); fed += FEEDS[k]!; }
      fed -= MEAL; return true;
    };
    if (!eat()) continue;
    if (toil >= TOIL) { toil -= TOIL; if (!eat()) hunger = Math.max(hunger, Math.min(hunger + 1, hungerTo(w, p))) as Person['hunger']; }
    if (hunger > 0 && eat()) hunger = (hunger - 1) as Person['hunger']; // what was missed is eaten later: nothing is saved by going without
    out.push({ do: 'person', who: p.id, set: { ate: today, ...(fed !== p.fed ? { fed } : {}), ...(hunger !== p.hunger ? { hunger } : {}), ...(toil !== p.toil ? { toil } : {}) } });
  }
  if (!left.size) return out;
  const less = (id: ThingId | PersonId, g: Goods | undefined) => { const r = g && left.get(g); if (r) for (const k of EDIBLE) { const n = (r[k] ?? 0) - (g[k] ?? 0); if (n) out.push({ do: 'goods', at: id, what: k as Good, n }); } };
  for (const x of thingsOf(w, land)) less(x.id, x.holds); for (const p of peopleIn(w, land)) less(p.id, p.load); return out;
}

/* ---- down ---- */
const burning = (w: World, x: Thing): boolean => !!x.light && x.light.r >= 7 && (x.light.to < 0 || x.light.to > w.t);
const warm = (w: World, x: Thing): boolean => isRoof(x) || burning(w, x);
const warmBy = (w: World, land: LandId, c: Cell): boolean => thingsOf(w, land).some((x) => warm(w, x) && apart2(x.at, c) <= 11 && sideOf(w, land, x.at) === sideOf(w, land, c));
/** Where somebody who is down is carried to: before the door of a house with a bed for them, else beside the nearest fire that burns, the one in their camp first; else to any house that can be reached. */
function bedFor(w: World, p: Person): { at: Cell; bed: boolean } | null {
  const c = placeOf(w, p); const { land } = p; const can = (x: Thing): boolean => reach(w, land, x.at, c); const own = others.homes.bedBy(w, p.id); if (own && own.land === land && can(own)) return { at: stand(w, land, own.at), bed: true };
  const t = w.towns[p.stays ?? p.town]; const mid = !p.trip && t?.land === land ? starts(w, p.id)?.[0] ?? heartOf(w, t) : null; const by = (x: Thing): number => (mid !== null && apart2(x.at, mid) <= 36 && sideOf(w, land, x.at) === sideOf(w, land, mid) ? 0 : 1); const l = thingsOf(w, land).filter((x) => warm(w, x) && can(x)).map((x) => ({ x, k: cost(w, land, x.at, c) })).sort((a, b) => Number(!!a.x.beds) - Number(!!b.x.beds) || by(a.x) - by(b.x) || a.k - b.k || num(a.x.id) - num(b.x.id));
  return l.length ? { at: l[0].x.beds ? stand(w, land, l[0].x.at) : besideFire(w, land, l[0].x.at, c), bed: !!l[0].x.beds } : null;
}
/** Two cells from a fire, on the side they come from: nobody lies in it. */
function besideFire(w: World, land: LandId, at: Cell, from: Cell): Cell { let best: Cell | null = null; for (const d of [2, -2, 2 * WIDE, -2 * WIDE]) { const c = at + d; if (openAt(w, land, c) && sideOf(w, land, c) === sideOf(w, land, at) && reach(w, land, c, from) && (best === null || apart2(c, from) < apart2(best, from))) best = c; } return best ?? stand(w, land, at); }
const carry = (w: World, p: Person, to: Cell | null): Act => { const c = placeOf(w, p); return { kind: 'life/carry', on: c, need: to === null ? 40 : Math.ceil(cost(w, p.land, c, to) / 50) + 40, data: num(p.id), own: 1 }; };
/** What somebody who is down needs from the others: to be fetched, or, where they cannot be or lie well already, a bite. */
function needs(w: World, p: Person): Cell | 'food' | null {
  if (!warmBy(w, p.land, placeOf(w, p))) { const to = bedFor(w, p); if (to) return to.at; } return p.ate < dayOf(w.t) && !eatsFrom(w, p).some((g) => feeds(g)) ? 'food' : null;
}
/** One for each: is somebody who can still walk on the way already? */
const taken = (w: World, land: LandId, slot: string): boolean => peopleIn(w, land).some((q) => q.plan?.slot === slot);
/** By day whoever is steered, and up, keeps those who go along with them. Nobody else's order is worth a life. */
function kept(w: World, q: Person): boolean {
  if (isDark(w.t) || !ranked(w, q)) return false; let s = w.squads[q.squad!]; for (let k = 0; s.under && w.squads[s.under] && k < 60; k++) s = w.squads[s.under]; const h = w.people[s.who[0]]; return !!h.by && !others.homes.asleep(w, h.id);
}
const free = (w: World, q: Person): boolean => !q.by && q.down === null && isGrown(w, q) && !kept(w, q) && !still(w, q);
function fetch(w: World, q: Person, p: Person, to: Cell): Plan | null {
  const c = placeOf(w, p); if (!reach(w, p.land, placeOf(w, q), c)) return null;
  return { from: 'life', why: say('life/fetching', p), steps: [...(q.pulls ? [{ do: 'unhitch' } as const] : []), { do: 'go', to: c }, { do: 'act', act: carry(w, p, to) }], gone: 0, start: placeOf(w, q), slot: `life/carry-${p.id}` };
}
function feed(w: World, q: Person, p: Person): Plan | null {
  const t = q.stays ?? q.town; const from = placeOf(w, q); const c = placeOf(w, p); const what = EDIBLE.find((k) => stock(w, t)[k]); const s = what && storeBy(w, t, from, what, 'has');
  if (!s || !what || q.pulls || loads(q.load) || !holdsYet(w, q, what) || s.land !== p.land || !reach(w, p.land, from, s.at) || !reach(w, p.land, s.at, c)) return null;
  return { from: 'life', why: say('life/feeding', p), steps: [{ do: 'go', to: s.at }, { do: 'take', at: s.id, what, n: 1 }, { do: 'go', to: c }, { do: 'act', act: { kind: 'hands/down', on: c, need: 0, own: 1, data: 0 } }], gone: 0, start: from, slot: `life/feed-${p.id}` };
}
/** Whoever is down in this land, kept in the slice so that `next` need not look at everybody. */
function fallen(w: World, land: LandId): Effect[] {
  const s = sliceOf(w); const was = s.down.filter((i) => w.people[i]?.land !== land); const now = [...was.filter((i) => w.people[i]), ...peopleIn(w, land).filter((p) => p.down !== null).map((p) => p.id)].sort((a, b) => num(a) - num(b));
  return now.length === s.down.length && now.every((i, k) => i === s.down[k]) ? [] : [{ do: 'slice', value: { ...s, down: now } }];
}
/** At each hour the nearest who can is taken off what they are doing, one for each who lies out. */
function sendFor(w: World, land: LandId): Effect[] {
  const out: Effect[] = []; const sent = new Set<PersonId>();
  for (const p of peopleIn(w, land)) {
    if (p.down === null) continue; const to = needs(w, p); if (typeof to !== 'number' || taken(w, land, `life/carry-${p.id}`)) continue; const c = placeOf(w, p);
    const l = peopleIn(w, land).filter((q) => free(w, q) && !sent.has(q.id) && !q.plan?.slot?.startsWith('life/')).map((q) => ({ q, d: apart2(placeOf(w, q), c) })).sort((a, b) => a.d - b.d || num(a.q.id) - num(b.q.id));
    const can: { q: Person; k: number }[] = []; for (const { q } of l) { if (can.length === 6) break; const a = placeOf(w, q); if (reach(w, land, a, c)) can.push({ q, k: cost(w, land, a, c) }); }
    const q = can.sort((a, b) => a.k - b.k || num(a.q.id) - num(b.q.id))[0]?.q; const plan = q && fetch(w, q, p, to); if (plan) { sent.add(q.id); out.push({ do: 'plan', who: q.id, plan }); }
  }
  return out;
}

/* ---- dawn ---- */
function dawn(w: World, land: LandId): Effect[] {
  const out: Effect[] = []; const today = dayOf(w.t); let dead = false;
  for (const p of peopleIn(w, land)) {
    if (still(w, p)) continue; const missed = p.ate < today - 1; const h = missed ? Math.max(p.hunger, Math.min(p.hunger + 1, hungerTo(w, p))) : p.hunger;
    if (h !== p.hunger) { out.push({ do: 'person', who: p.id, set: { hunger: h as Person['hunger'] } }); if (h === 1 || h === 3) out.push({ do: 'news', weight: h === 3 ? 2 : 1, who: [p.id], at: placeOf(w, p), land, say: say('life/hungry', p) }); }
    if (p.down !== null && w.t - p.down > 6 * HOUR) {
      if (!canHurt(w, p)) continue; const c = placeOf(w, p); const starved = missed && h >= 3;
      if (!starved && warmBy(w, land, c)) out.push({ do: 'heal', who: p.id, n: 3 - p.health, how: say('life/mended', p) }, { do: 'news', weight: 2, who: [p.id], at: c, land, say: say('life/mended', p) });
      else { const how: Say = { key: starved ? 'life/starved' : 'life/lay-out' }; dead = true; out.push({ do: 'die', who: p.id, how }, { do: 'news', weight: 3, who: [p.id], at: c, land, say: say('life/died', p), why: how }); }
    } else if (missed && h >= 3 && canHurt(w, p)) out.push({ do: 'hurt', who: p.id, n: p.hunger < 3 ? 3 : 4, how: { key: 'life/starved' } });
  }
  return dead ? out : [...out, ...company(w, land)];
}
/** Told once the morning's meals are eaten: who of those with somebody steered went without, because nothing was left. */
function without(w: World, land: LandId, fed: readonly Effect[]): Effect[] {
  if (hourOf(w.t) !== 6) return []; const today = dayOf(w.t); const ate = new Set(fed.flatMap((e) => (e.do === 'person' && e.set.ate === today ? [e.who] : []))); const out: Effect[] = [];
  for (const t of new Set(steered(w).filter((p) => p.land === land && !p.trip).map((p) => p.stays ?? p.town))) {
    const l = peopleIn(w, land).filter((p) => (p.stays ?? p.town) === t && !p.trip && !still(w, p)); const left = l.filter((p) => p.ate < today && !ate.has(p.id)); if (!left.length) continue;
    const theirs = new Set<string>([...storesOf(w, t).map((x) => x.id), ...l.map((p) => p.id)]); let has = feeds(stock(w, t)); for (const p of l) has += feeds(p.load); for (const e of fed) if (e.do === 'goods' && theirs.has(e.at)) has -= feeds({ [e.what]: -e.n }); if (has > 0) continue; // it is only out of reach, and is eaten later
    out.push({ do: 'news', weight: 2, who: left.map((p) => p.id), at: placeOf(w, left[0]), land, say: left.length > 2 ? { key: 'life/without-all', with: { name: left[0].name } } : left.length > 1 ? { key: 'life/without-two', with: { a: left[0].name, b: left[1].name } } : { key: 'life/without', with: { name: left[0].name } } });
  }
  return out;
}
/** Somebody comes to whoever is left alone. */
/** One grown person left at most, whatever children there are: children alone cannot do anything for years. */
const few = (w: World, all: readonly Person[]): boolean => { let n = 0; for (const p of all) if (isGrown(w, p) && ++n > 1) return false; return all.length > 0; };
function company(w: World, land: LandId): Effect[] {
  const s = sliceOf(w); const day = dayOf(w.t); const all = peopleOf(w); if (!few(w, all) || s.comes < 0 || day < s.comes || !seen(w)) return [];
  const p = all[0]; const t = w.towns[p.town]; const at = heartOf(w, t); if (t.land !== land) return [];
  const pick = (what: string, n: number) => pickOf(w.seed, 'life/comes', what, day, n); const name = nameFor(w.seed, 'comes', day, [p.name]);
  return [{ do: 'join', name, born: day - 5 * YEAR - pick('born', 5 * YEAR + 1), look: pick('look', 1_000_000), trait: TRAITS[pick('trait', TRAITS.length)], land, at: stand(w, land, at), town: t.id },
    { do: 'slice', value: { ...s, comes: -1 } }, { do: 'news', weight: 3, who: [], at, land, say: { key: 'life/came', with: { name, town: t.name } } }];
}

function hour(w: World, land: LandId): Effect[] {
  const today = dayOf(w.t); const who = peopleIn(w, land).filter((p) => p.ate < today); const out = who.length ? meals(w, land, who) : []; if (who.length) out.push(...without(w, land, out));
  const s = sliceOf(w); const all = few(w, peopleOf(w)); const slice = { ...s }; const m = meeting(w, land); if (m.length) slice.met = 1; const f = fallen(w, land); if (f[0]?.do === 'slice') slice.down = (f[0].value as Slice).down;
  if (all && s.comes < 0) slice.comes = today + 2 + pickOf(w.seed, 'life/comes', 'day', today, 2); else if (!all) slice.comes = -1; // the next dawn but one, or but two
  if (s.pile && slice.met) slice.pile = null; // from an older game: it stays where it is, one more store of theirs
  if (s !== NEW || slice.comes >= 0 || slice.down.length) if (JSON.stringify(slice) !== JSON.stringify(s)) out.push({ do: 'slice', value: slice });
  out.push(...m.filter((e) => e.do !== 'slice')); if (slice.down.length) out.push(...sendFor(w, land)); return out;
}

export const part: Part = {
  name: 'life', version: 3, things: { store: { label: 'Store' } }, text,
  entry(w, e: PartEntry & { by: string }) {
    if (e.by !== 'u0' || !goodBegin(e.d)) return []; const towns = Object.keys(w.towns).length;
    if (e.k === 'life/begin') return towns ? [] : begin(w, e.d);
    if (e.k === 'life/begin-again') return !towns || peopleOf(w).length ? [] : begin(w, e.d); return [];
  },
  offers(w, p): Offer[] {
    if (p.down !== null || !isGrown(w, p)) return []; const c = placeOf(w, p); const side = sideOf(w, p.land, c); const out: Offer[] = [];
    for (const q of peopleIn(w, p.land)) {
      if (q.down === null || q.id === p.id) continue; const at = placeOf(w, q); if (apart2(at, c) > 5 || sideOf(w, p.land, at) !== side) continue; const lies = warmBy(w, p.land, at); const to = bedFor(w, q);
      if (lies && to && (apart2(to.at, at) <= 11 || !to.bed)) continue; // they lie well where they are
      out.push({ act: carry(w, q, to?.at ?? null), say: say(to && !to.bed ? 'life/carry-fire' : 'life/carry', q), rank: 1, ...(p.pulls ? { whyNot: { key: 'life/pulling' } as Say } : !to ? { whyNot: { key: 'life/nowhere' } as Say } : {}) });
    }
    return out;
  },
  done(w, p, act) {
    if (act.kind !== 'life/carry') return []; const q = w.people[`p${act.data ?? 0}`]; if (!q || q.down === null || q.land !== p.land || p.pulls || apart2(placeOf(w, q), placeOf(w, p)) > 5) return [];
    const to = bedFor(w, q)?.at; if (to === undefined) return []; return [{ do: 'move', who: q.id, land: p.land, at: to }, { do: 'move', who: p.id, land: p.land, at: to }, { do: 'deed', who: p.id, n: 1, say: say('life/carried', q) }];
  },
  next(w, q) {
    for (const i of sliceOf(w).down) {
      const p = w.people[i]; if (!p || p.down === null || p.land !== q.land || !isGrown(w, q)) continue; const to = needs(w, p); if (to === null) continue;
      if (taken(w, q.land, `${to === 'food' ? 'life/feed' : 'life/carry'}-${i}`)) continue; const plan = to === 'food' ? feed(w, q, p) : fetch(w, q, p, to); if (plan) return plan;
    }
    return null;
  },
  tick(w, land) {
    const out = w.t % 5 ? [] : meeting(w, land); if (w.t % 20) return out; const today = dayOf(w.t);
    const who = steered(w).filter((p) => p.land === land && p.ate < today); if (who.length) out.push(...meals(w, land, who));
    if (!out.some((e) => e.do === 'slice')) out.push(...fallen(w, land)); return out;
  },
  hour, dawn,
  goal(w) {
    if (met(w)) return null; const [a, b] = sliceOf(w).first.map((i) => w.people[i]); const to = b.by && !a.by ? a : b; const from = to === b ? a : b; const c = placeOf(w, from), at = placeOf(w, to); const du = (at % WIDE) - (c % WIDE), dv = Math.floor(at / WIDE) - Math.floor(c / WIDE); // a cell is twice as wide as it is high on the screen
    return { say: { key: 'life/meet', with: { a: from.name, b: to.name, side: Math.abs(du) * 2 >= Math.abs(dv) ? (du < 0 ? 'to the left' : 'to the right') : dv < 0 ? 'further up' : 'further down' } }, land: to.land, at };
  },
};
export const offers = {
  eats: (w: World, town: TownId): number => headsOf(w, town),
  met, storeOf, starts,
};

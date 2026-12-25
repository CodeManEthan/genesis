/* People to be found, couples and children. Beds and food say how many there can be, and nobody presses a button for it. */
import { founderNames } from '../../../names.ts';
import {
  HIGH, HOUR, MEAL, TRADES, TRAITS, WIDE, YEAR,
  type Act, type Cell, type Effect, type Good, type Goods, type Job, type LandId, type Offer, type Part, type PartEntry, type Person, type PersonId, type Plan, type Say, type Step, type Survey, type Thing, type ThingId, type Town, type TownId, type Trade, type Trait, type World,
} from '../../types.ts';
import { aboutAt, apart2, cellOf, dayOf, feeds, gridOf, guestsIn, hasLoad, heartOf, holdsYet, hourOf, isDark, isGrown, openAt, peopleIn, peopleOf, pickOf, placeOf, reach, roll, sideOf, stand, stock, storeBy, storesOf, thingsOf } from '../../core.ts';
import { bearing, joining, pairing, threatens } from '../../closed.ts';
import { offers as others } from '../../offers.ts';
import { text } from './words.ts';

/** Whose beds count for a child: houses, and nothing that is only a roof for a night. */
const HOUSES: readonly string[] = ['homes/house', 'jobs/longhouse'];
export const TOGETHER = 6; // looks, two a day: three days and nights at one place make two people a couple
export const STORED = 3; // portions in the baskets and stores for each of them and for the child, before the meal of the morning: that meal, and half of the next. With one meal two people had more children than they could feed, and with two they stopped at four people
export const MOUTHS = 3; // children at most for each grown person of a town: what is in the store one morning does not say who fills it, and with nine mouths two people went hungry
export const APART = 4; // days at least from one child of a couple to their next
const FIRE = 3; // how far the fire of whoever waits to be found lights: a small one, that warms nobody else
const LOOKS: readonly number[] = [6, 21]; // the hours at which it is seen who is near whom: by day everybody is out at something, and where exactly is only known of a land that somebody looks at
const BESIDE = 144; const SEARCH = 12; // squares of cells; how many of a crowd somebody looks at
const HOME: LandId = 'l0_0'; const BERRIES: Good = 'food'; // what grows in the woods

/* ---- what each of them asks for ---- */
/** By trade: what is taken for it, the first of them as far as it goes. Meat is as good raw as cooked. */
export const WISHES: Readonly<Record<Trade, readonly Good[]>> = { builder: ['wood'], hunter: ['meat', 'roast'], fisher: ['fish'], forager: [BERRIES] };
export const CALLED: Readonly<Record<Trade, string>> = { builder: 'wood', hunter: 'raw or cooked meat', fisher: 'fish', forager: 'berries' };
/** So many of it, in words. */
export const called = (l: Loner): string => (l.trade === 'forager' && l.wants === 1 ? 'berry' : CALLED[l.trade]);

/** `pairs`: the couples, the lower number first. `of`: the parents of whoever was born here. `with`: whom a child goes along with. `close`: by land, whom somebody without a partner is most near to, and for how many looks. `laid`: the lands whose people to be found are set down. */
interface Slice { pairs: [PersonId, PersonId][]; of: Record<PersonId, [PersonId, PersonId]>; with: Record<PersonId, PersonId>; close: Record<LandId, Record<PersonId, [PersonId, number]>>; laid: Partial<Record<LandId, 1>> }
const NEW: Slice = { pairs: [], of: {}, with: {}, close: {}, laid: {} };
const sliceOf = (w: World): Slice => { const s = w.slices.family as Partial<Slice> | undefined; return s ? { ...NEW, ...s } : NEW; };
const no = (id: string): number => Number(id.slice(1));
const say = (key: string, more?: Say['with']): Say => (more ? { key: `family/${key}`, with: more } : { key: `family/${key}` });
const homeOf = (p: Person): TownId => p.stays ?? p.town;
const isCell = (u: number, v: number): boolean => u >= 0 && u < WIDE && v >= 0 && v < HIGH;

/* ---- who belongs to whom ---- */
/** A parent and their child, or two who share a parent. */
const kin = (s: Slice, a: PersonId, b: PersonId): boolean => { const x = s.of[a]; const y = s.of[b]; return !!x?.includes(b) || !!y?.includes(a) || (!!x && !!y && x.some((i) => y.includes(i))); };
const partners = new WeakMap<Slice['pairs'], Map<PersonId, PersonId>>(); // by the list of couples, which is never written into: this is asked of everybody on the screen, each time it is drawn
export function partnerOf(w: World, who: PersonId): PersonId | null { const { pairs } = sliceOf(w); let m = partners.get(pairs); if (!m) { m = new Map(); for (const [a, b] of pairs) m.set(a, b).set(b, a); partners.set(pairs, m); } return m.get(who) ?? null; }
export const parentsOf = (w: World, who: PersonId): readonly PersonId[] => sliceOf(w).of[who] ?? [];
export const childrenOf = (w: World, who: PersonId): PersonId[] => { const { of } = sliceOf(w); return (Object.keys(of) as PersonId[]).filter((i) => of[i].includes(who) && w.people[i]).sort((a, b) => no(a) - no(b)); };
const ageOf = (w: World, p: Person): number => dayOf(w.t) - p.born;
export const isSmall = (w: World, p: Person): boolean => ageOf(w, p) < 2 * YEAR;
/** Whom a child goes along with: whoever was named, else a parent, else the first grown person of the town. */
export function guideOf(w: World, p: Person): PersonId | null {
  const s = sliceOf(w); const good = (i: PersonId | undefined): boolean => { const q = i && w.people[i]; return !!q && q.town === p.town && q.land === p.land && isGrown(w, q) && q.down === null; };
  if (good(s.with[p.id])) return s.with[p.id]; return (s.of[p.id] ?? []).find(good) ?? peopleOf(w, p.town).find((q) => good(q.id))?.id ?? null;
}

/* ---- people to be found ---- */
export interface Loner { trade: Trade; wants: number; name: string; look: number; born: number; trait: Trait; asked: boolean; roams: boolean }
export const lonerOf = (x: Thing): Loner => ({ trade: x.n.trade as Trade, wants: Number(x.n.wants), name: String(x.n.name), look: Number(x.n.look), born: Number(x.n.born), trait: x.n.trait as Trait, asked: x.n.asked === 1, roams: x.n.b !== undefined });
/** How near somebody comes to talk to them. */
const TALK = 11;
/** How each is chosen: the bank, how far from where the first one lives at least and at most, in squares of cells. */
const WHERE: readonly (readonly [bank: 'own' | 'over', from: number, to: number])[] = [['own', 144, 700], ['own', 500, 1e9], ['over', 144, 1e9], ['over', 500, 1e9], ['own', 300, 1e9], ['over', 300, 1e9]];
const near = (c: Cell, r: number): Cell[] => { const u = c % WIDE; const v = Math.floor(c / WIDE); const l: Cell[] = []; for (let dv = -r; dv <= r; dv++) for (let du = -r; du <= r; du++) if (isCell(u + du, v + dv)) l.push(c + dv * WIDE + du); return l; };
/** Spots for those who can be found: open ground with room round it, that can be reached, away from the first camps, the boar, the den and each other. */
function spotsOf(w: World, land: LandId): { at: Cell; over: 0 | 1; trade: Trade }[] {
  const { places, gap, trees } = w.lands[land].survey as Survey; const home = places.home; if (home === undefined) return []; const { ground } = gridOf(w, land); const side = sideOf(w, land, home); const first = stand(w, land, home); const other = places.over ?? places.landing ?? first;
  const wooded = new Set(trees.map((t) => t[1])); const shut = new Set(gap.cells); const keep: [Cell | undefined, number][] = [[home, 144], [places.camp, 144], [places.thicket, 144], [places.den, 196], [places.landing, 25], [places.over, 25], [places.narrows, 25], [places.shallows, 25]]; const taken = thingsOf(w, land).map((x) => x.at);
  const bare = new Uint8Array(ground.length); for (let c = 0; c < bare.length; c++) if (ground[c] === '.' && openAt(w, land, c)) bare[c] = 1; const off = new Uint8Array(bare.length); /* too near to one of those */
  const mark = (at: Cell, d: number): void => { let r = 1; while (r * r < d) r++; for (const c of near(at, r)) if (apart2(at, c) < d) off[c] = 1; }; for (const [x, d] of keep) if (x !== undefined) mark(x, d); for (const x of taken) mark(x, 17);
  const good: Cell[] = []; for (let c = 0; c < bare.length; c++) { // the cheapest is asked first
    if (!bare[c] || off[c] || wooded.has(c) || shut.has(c)) continue; const u = c % WIDE; const v = Math.floor(c / WIDE); let round = true; for (let dv = -1; dv <= 1 && round; dv++) for (let du = -1; du <= 1; du++) if (isCell(u + du, v + dv) && !bare[c + dv * WIDE + du]) { round = false; break; }
    if (round && !others.boar.minds(w, land, c) && reach(w, land, c, sideOf(w, land, c) === side ? first : other)) good.push(c);
  }
  const by = (c: Cell, what: string, r: number): boolean => near(c, r).some((x) => what.includes(ground[x])); const pick = (what: string, i: number, n: number): number => pickOf(w.seed, `family/${what}`, `${land}|${i}`, 0, n);
  const trades = [...TRADES]; for (let i = trades.length - 1; i > 0; i--) { const j = pick('trades', i, i + 1); [trades[i], trades[j]] = [trades[j], trades[i]]; } const many = 4 + pick('many', 0, 3); const out: { at: Cell; over: 0 | 1; trade: Trade }[] = [];
  for (let i = 0; i < many; i++) {
    const trade = trades[i] ?? TRADES[pick('more', i, TRADES.length)]; const [bank, from, to] = WHERE[i]; const free = good.filter((c) => out.every((o) => apart2(o.at, c) >= 100)); const at = (c: Cell): number => apart2(c, home); const own = (c: Cell): boolean => sideOf(w, land, c) === side;
    const fits = (c: Cell): boolean => (trade === 'fisher' ? by(c, '~=', 4) : trade === 'builder' ? true : by(c, 'w', 3)); let l: Cell[] = []; // the first of these that leaves any
    for (const ask of [(c: Cell) => own(c) === (bank === 'own') && at(c) >= from && at(c) <= to && fits(c), (c: Cell) => own(c) === (bank === 'own') && fits(c), (c: Cell) => own(c) === (bank === 'own'), fits, () => true]) { l = free.filter(ask); if (l.length) break; }
    if (l.length) { const c = l[pick('spot', i, l.length)]; out.push({ at: c, over: own(c) ? 0 : 1, trade }); }
  }
  return out;
}
/** Once for the home land, in the first moment that is lived there: whoever and whatever a game begins with keep their numbers. */
function laysOut(w: World, land: LandId): Effect[] {
  if (land !== HOME || (w.slices.family as Partial<Slice> | undefined)?.laid?.[land]) return []; const s = sliceOf(w); const used = new Set(peopleOf(w).map((p) => p.name.split(' ')[0])); const names = founderNames(roll(w.seed, 'family/names', land, 0), 24).filter((n) => !n.includes(' ') && !used.has(n) && used.add(n));
  const pick = (what: string, i: number, n: number): number => pickOf(w.seed, `family/${what}`, `${land}|${i}`, 0, n); const day = dayOf(w.t);
  const l = spotsOf(w, land).map(({ at, over, trade }, i): Effect => {
    const n: Thing['n'] = { trade, wants: over || trade === 'fisher' ? 1 : 2, /* a fish takes two minutes */ name: names[i] ?? 'Wren', look: roll(w.seed, 'family/look', `${land}|${i}`, 0) % 1_000_000, born: day - 5 * YEAR - pick('born', i, 6 * YEAR + 1), trait: TRAITS[pick('trait', i, TRAITS.length)], asked: 0 };
    const roams = i === 3 || i === 5 ? legsOf(w, land, at) : null; if (roams) Object.assign(n, { a: at, b: roams[0], c: roams[1], from: at, t0: w.t });
    return { do: 'thing', kind: 'family/loner', land, at, more: { light: { r: FIRE, to: roams ? w.t : -1 }, n } };
  });
  return [...l, { do: 'slice', value: { ...s, laid: { ...s.laid, [land]: 1 } } satisfies Slice }];
}
/** Two more spots for whoever is on the move, 6 to 12 cells off. */
function legsOf(w: World, land: LandId, at: Cell): [Cell, Cell] | null {
  const { ground } = gridOf(w, land); const { places } = w.lands[land].survey; const l = near(at, 12).filter((c) => { const d = apart2(c, at); return d >= 36 && d <= 144 && ground[c] === '.' && openAt(w, land, c) > 0 && sideOf(w, land, c) === sideOf(w, land, at) && reach(w, land, at, c) && ![places.den, places.thicket, places.home, places.camp].some((x) => x !== undefined && apart2(x, c) < 144); });
  if (l.length < 2) return null; const k = pickOf(w.seed, 'family/legs', `${land}|${at}`, 0, l.length); const a = l[k]; const b = l.filter((c) => apart2(c, a) >= 36); return b.length ? [a, b[pickOf(w.seed, 'family/legs', `${land}|${at}`, 1, b.length)]] : null;
}
/** Whoever is on the move goes on every third hour of the day, and has a fire at night. With somebody close by they stay. */
function roam(w: World, land: LandId): Effect[] {
  const h = hourOf(w.t); const out: Effect[] = []; if (h !== 18 && (h < 7 || h > 16 || h % 3 !== 1)) return out;
  for (const x of thingsOf(w, land, 'family/loner')) {
    if (x.n.b === undefined) continue; if (h === 18) { out.push({ do: 'set', id: x.id, set: { light: { r: FIRE, to: w.t + 12 * HOUR } } }); continue; }
    if (x.n.asked === 1 || peopleIn(w, land).some((p) => apart2(aboutAt(w, p), x.at) <= 196)) continue; const spots = [x.n.a, x.n.b, x.n.c].map(Number); const to = spots[(spots.indexOf(x.at) + 1) % 3]; if (openAt(w, land, to) && reach(w, land, x.at, to)) out.push({ do: 'set', id: x.id, set: { at: to, n: { from: x.at, t0: w.t } } });
  }
  return out;
}

/* ---- asking them, and what they get for it ---- */
/** What they are given out of these arms, and how many pieces of it are still missing. */
export function gift(p: Person, l: Loner): { cost: Goods; lacks: number } { const cost: Goods = {}; let lacks = l.wants; for (const g of WISHES[l.trade]) { const n = Math.min(lacks, p.load[g] ?? 0); if (n > 0) { cost[g] = n; lacks -= n; } } return { cost, lacks }; }
/** Beds of the houses of a town. */
function bedsOf(w: World, t: Town): number { let n = 0; for (const kind of HOUSES) for (const x of thingsOf(w, t.land, kind)) if (x.town === t.id) n += x.beds ?? 0; return Math.min(n, others.homes.beds(w, t.id)); }
/** Everybody a town has to have a bed for: all of its own, wherever they are, and its guests. */
function headsOf(w: World, t: Town): number { let n = peopleOf(w, t.id).length; for (const p of guestsIn(w, t.land)) if (p.stays === t.id && p.town !== t.id) n++; return n; }
export const bedFree = (w: World, town: TownId): boolean => { const t = w.towns[town]; return !!t && bedsOf(w, t) > headsOf(w, t); };
const reached = (w: World, p: Person, id: unknown): Thing | null => { const x = typeof id === 'string' && Object.hasOwn(w.things, id) ? w.things[id as ThingId] : null; const c = x && placeOf(w, p); return x?.kind === 'family/loner' && x.land === p.land && apart2(x.at, c!) <= TALK && sideOf(w, p.land, x.at) === sideOf(w, p.land, c!) ? x : null; };
function offersFor(w: World, p: Person): Offer[] {
  if (p.down !== null || !isGrown(w, p)) return []; const out: Offer[] = [];
  for (const y of thingsOf(w, p.land, 'family/loner')) {
    const x = reached(w, p, y.id); if (!x) continue; const l = lonerOf(x); const { name } = l;
    if (!l.asked) { out.push({ act: { kind: 'family/ask', on: x.id, need: 0 }, say: say('ask', { name }), give: { k: 'family/ask', d: { at: x.id } }, rank: 2 /* they wait, so a deer in reach, a bed at night, and what is in the arms where it is of use, come first */ }); continue; }
    const { cost, lacks } = gift(p, l); const had = l.wants - lacks; const wish = WISHES[l.trade]; if (lacks) cost[wish[0]] = (cost[wish[0]] ?? 0) + lacks; const [uses, two] = wish.filter((g) => cost[g]);
    const at = { n: l.wants, what: two || (lacks && wish.length > 1) ? called(l) : uses, name, had }; // the good they give, where it is one and enough
    out.push({ act: { kind: 'family/give', on: x.id, need: 30, own: 1 }, say: say(!bedFree(w, homeOf(p)) ? 'give-no-bed' : others.lead.room(w, p.id) ? 'give' : 'give-walks', at), cost, uses, ...(!lacks ? { rank: 1 } : { rank: 4, whyNot: say(had ? 'bring-more' : 'bring', at) }) });
  }
  return out;
}
function given(w: World, p: Person, act: Act): Effect[] {
  const x = reached(w, p, act.on); if (!x) return []; const l = lonerOf(x); const { cost, lacks } = gift(p, l); const t = w.towns[homeOf(p)]; if (!l.asked || lacks || !t) return []; const id: PersonId = `p${w.next}`; const { name } = l;
  return [{ do: 'pay', at: p.id, cost, then: [
    { do: 'join', name, born: l.born, look: l.look, trait: l.trait, land: x.land, at: x.at, town: t.id }, { do: 'gone', id: x.id }, { do: 'ask', k: 'jobs/knows', d: { who: id, job: l.trade, points: 48 } }, // good at it, whoever it is: level 5
    ...(w.rules.traits && p.trait === 'charismatic' ? [{ do: 'ask', k: 'traits/brought', d: { who: p.id } } as const] : []),
    ...(l.trade === 'hunter' ? [{ do: 'person', who: id, set: { hand: 'spear' } } as const] : []), // the one that was seen beside them
    { do: 'deed', who: p.id, n: 1, say: say('found', { name }) }, 
    { do: 'ask', k: 'lead/come', d: { who: id, with: p.id } }, { do: 'ask', k: 'family/home', d: { who: id } },
  ] }];
}

/* ---- couples ---- */
/** Looked at in the morning and at night: whoever has nobody yet keeps in mind one other of their town, and how often the two were near each other. */
function looks(w: World, land: LandId, of: Slice['of']): Effect[] {
  if (!LOOKS.includes(hourOf(w.t)) || !pairing(w)) return [];
  const s = sliceOf(w); const taken = new Set(s.pairs.flat()); const l = peopleIn(w, land).filter((p) => !taken.has(p.id) && p.down === null && isGrown(w, p)); const was = s.close[land] ?? {}; if (!l.length && !Object.keys(was).length) return [];
  const met = others.life.met(w); const at = new Map(l.map((p) => [p.id, aboutAt(w, p)])); const out: Effect[] = []; const now: Slice['close'][LandId] = {}; const pairs: Slice['pairs'] = []; const boxes = new Map<number, Person[]>(); const box = (c: Cell): number => Math.floor(Math.floor(c / WIDE) / 12) * 20 + Math.floor((c % WIDE) / 12);
  for (const p of l) { const k = box(at.get(p.id)!); const b = boxes.get(k); if (b) b.push(p); else boxes.set(k, [p]); }
  const suits = (p: Person, q: Person | undefined): q is Person => !!q && q !== p && at.has(q.id) && q.town === p.town && !taken.has(q.id) && !kin(s, p.id, q.id) && (met || !others.life.starts(w, p.id) || !others.life.starts(w, q.id)); /* the first two not before they have met */ const by = (p: Person, q: Person): boolean => apart2(at.get(p.id)!, at.get(q.id)!) <= BESIDE;
  for (const p of l) {
    if (taken.has(p.id)) continue; const old = was[p.id]; let q = old ? w.people[old[0]] : undefined; let n = old ? old[1] : 0; if (suits(p, q)) n += by(p, q) ? 1 : -1; else n = 0;
    if (n <= 0) { q = undefined; n = 1; let bd = Infinity; let left = SEARCH; const k = box(at.get(p.id)!); for (const d of [0, 1, -1, 20, -20, 21, 19, -19, -21]) for (const x of boxes.get(k + d) ?? []) { if (left <= 0) break; if (x === p || !by(p, x) || !suits(p, x)) continue; left--; const e = apart2(at.get(p.id)!, at.get(x.id)!); if (e < bd) { bd = e; q = x; } } }
    if (!q) continue; if (n < TOGETHER || !by(p, q)) { now[p.id] = [q.id, n]; continue; }
    const pair: [PersonId, PersonId] = no(p.id) < no(q.id) ? [p.id, q.id] : [q.id, p.id]; taken.add(p.id); taken.add(q.id); delete now[q.id]; pairs.push(pair); out.push({ do: 'news', weight: 2, who: pair, at: at.get(p.id)!, land, say: say('couple', { a: w.people[pair[0]].name, b: w.people[pair[1]].name }) });
  }
  const close = { ...s.close }; if (Object.keys(now).length) close[land] = now; else delete close[land]; return [...out, { do: 'slice', value: { ...s, of, pairs: pairs.length ? [...s.pairs, ...pairs] : s.pairs, close } satisfies Slice }];
}

/* ---- children ---- */
/** What a town or a camp has to eat, in portions: in all of its baskets and stores, and before there is one in the arms of its people. */
const larder = (w: World, t: Town): number => { if (storesOf(w, t.id).length) return feeds(stock(w, t.id)); let n = 0; for (const p of peopleOf(w, t.id)) if (p.land === t.land) n += feeds(p.load); return n; };
/** Is there enough for one more, `n` with the child? `eaten`: so many have had their meal of the morning already. */
const stored = (w: World, t: Town, n: number, eaten: number): boolean => larder(w, t) + MEAL * eaten >= STORED * n;
/** Are there enough grown people for one more child? */
const raised = (w: World, t: Town): boolean => { const l = peopleOf(w, t.id); let grown = 0; for (const p of l) if (isGrown(w, p)) grown++; return l.length - grown < MOUTHS * grown; };
type Pair = Slice['pairs'][number];
/** Which of some couples could have a child on that day: how many children everybody has, and who had one just now, counted once for all who ask. */
function expecting(w: World, land: LandId, of: Slice['of']): (l: readonly Pair[]) => Pair | undefined {
  const day = dayOf(w.t); const has = new Map<PersonId, number>(); const young = new Set<PersonId>(); for (const i in of) for (const a of of[i as PersonId]) { has.set(a, (has.get(a) ?? 0) + 1); if (day - (w.people[i as PersonId]?.born ?? day) < APART) young.add(a); }
  const many = ([a, b]: Pair): number => (has.get(a) ?? 0) + (has.get(b) ?? 0); const well = (i: PersonId): boolean => w.people[i]?.down === null && w.people[i].land === land && !young.has(i);
  return (l) => { let best: Pair | undefined; for (const x of l) if (x.every(well) && (!best || many(x) < many(best))) best = x; return best; }; // whoever has the fewest, and of two alike the older couple
}
/** A bed is free, a couple could have a child, and only the food for one more is missing: for the card. By the next morning the others eat of it too. */
export function wantsFood(w: World, town: TownId): boolean {
  const t = w.towns[town]; if (!t) return false; const n = headsOf(w, t) + 1; if (bedsOf(w, t) < n || !raised(w, t) || stored(w, t, n, 0)) return false;
  const { pairs, of } = sliceOf(w); return !!expecting(w, t.land, of)(pairs.filter(([a]) => w.people[a]?.town === town));
}
/** The look of one parent, mostly the nature of one of them, and a name nobody there has. */
function newborn(w: World, t: Town, a: Person, b: Person): Omit<Extract<Effect, { do: 'join' }>, 'do'> {
  const day = dayOf(w.t); const where = `${a.id}+${b.id}`; const k = pickOf(w.seed, 'family/trait', where, day, 8); const used = new Set([...peopleOf(w).map((p) => p.name), ...thingsOf(w, HOME, 'family/loner').map((x) => String(x.n.name))]); const names = founderNames(roll(w.seed, 'family/name', where, day), 40).filter((n) => !n.includes(' '));
  return { name: names.find((n) => !used.has(n)) ?? names[0], born: day, look: roll(w.seed, 'family/look', where, day) % 2 ? a.look : b.look, trait: k < 3 ? a.trait : k < 6 ? b.trait : TRAITS[pickOf(w.seed, 'family/nature', where, day, TRAITS.length)], land: t.land, at: stand(w, t.land, heartOf(w, t)), town: t.id };
}
/** A child for a couple of each town at most, after the meals of the morning: what the store card says is eaten at dawn is what is eaten. */
function births(w: World, land: LandId): { of: Slice['of']; out: Effect[] } {
  const s = sliceOf(w); const { pairs } = s; let { of } = s; const out: Effect[] = []; const born: Effect[] = []; if (!pairs.length || !bearing(w)) return { of, out }; let due: ReturnType<typeof expecting> | null = null;
  const by = new Map<TownId, Slice['pairs']>(); for (const x of pairs) { const { town } = w.people[x[0]]; if (w.towns[town]?.land !== land) continue; const l = by.get(town); if (l) l.push(x); else by.set(town, [x]); }
  for (const id of ([...by.keys()].sort((a, b) => no(a) - no(b)))) {
    const t = w.towns[id]; const heads = headsOf(w, t); if (bedsOf(w, t) <= heads) continue; const x = (due ??= expecting(w, land, of))(by.get(id)!); if (!x || !raised(w, t) || peopleOf(w, id).some((p) => p.hunger > 0) || !stored(w, t, heads + 1, heads)) continue; // what is in all of the stores is asked last
    const [a, b] = [w.people[x[0]], w.people[x[1]]]; const n = newborn(w, t, a, b); const child: PersonId = `p${w.next + born.length}`; born.push({ do: 'join', ...n }); of = { ...of, [child]: x }; out.push({ do: 'news', weight: 3, who: [child, ...x], at: n.at, land, say: say('born', { name: n.name, a: a.name, b: b.name }) });
  }
  return { of, out: born.length ? [...born, { do: 'slice', value: { ...s, of } satisfies Slice }, ...out] : out };
}
function dawn(w: World, land: LandId): Effect[] {
  const first = laysOut(w, land); if (first.length) return first; const s = sliceOf(w); const day = dayOf(w.t); const out: Effect[] = [];
  const alive = (i: string): boolean => !!w.people[i as PersonId]; let pairs = s.pairs.every(([a, b]) => alive(a) && alive(b)) ? s.pairs : s.pairs.filter(([a, b]) => alive(a) && alive(b)); if (pairs.some(([a, b]) => w.people[a].town !== w.people[b].town)) pairs = pairs.filter(([a, b]) => w.people[a].town === w.people[b].town); // gone, or gone to live elsewhere
  let { of } = s; if (Object.keys(of).some((i) => !alive(i))) of = Object.fromEntries(Object.entries(of).filter(([i]) => alive(i))) as Slice['of'];
  let along = s.with; if (Object.entries(along).some(([i, q]) => !alive(i) || !alive(q) || isGrown(w, w.people[i as PersonId]))) along = Object.fromEntries(Object.entries(along).filter(([i, q]) => alive(i) && alive(q) && !isGrown(w, w.people[i as PersonId]))) as Slice['with'];
  for (const i of Object.keys(s.of) as PersonId[]) {
    const p = w.people[i]; if (!p || p.land !== land) continue; const age = day - p.born; if (age > 5 * YEAR) continue;
    if (age === 5 * YEAR) { const q = w.people[s.with[i] ?? s.of[i][0]]; let job: Trade | null = null; for (const j of TRADES) if ((p.practice[j] ?? 0) > (job ? p.practice[job]! : 0)) job = j; /* what they have done most, and not what the town gives them for now */ out.push({ do: 'news', weight: 2, who: [i], at: placeOf(w, p), land, say: q && job ? say(`grown-${job}`, { name: p.name, who: q.name }) : say('grown', { name: p.name }) }); continue; }
    if (s.of[i].some((q) => w.people[q]?.town === p.town)) continue; const to = s.of[i].map((q) => w.people[q]).find((q) => q && w.towns[q.town]?.land === land); if (!to) continue; const t = w.towns[to.town]; const at = heartOf(w, t); // to the one parent there still is
    out.push({ do: 'live', who: i, town: t.id }); if (p.down === null && p.by === null && reach(w, land, placeOf(w, p), at)) out.push({ do: 'plan', who: i, plan: { from: 'family', why: say('moves', { town: t.name }), steps: [...loadOff(w, p), { do: 'wait', ticks: HOUR }, { do: 'go', to: at }], gone: 0, start: placeOf(w, p), slot: 'family/moves' } });
  }
  if (pairs !== s.pairs || of !== s.of || along !== s.with) out.push({ do: 'slice', value: { ...s, pairs, of, with: along } satisfies Slice }); return out;
}
/** Whatever is in a child's arms is put into a basket or a store with room first, when they are beside one. */
function loadOff(w: World, p: Person): Step[] {
  const c = placeOf(w, p); const out: Step[] = []; for (const what of Object.keys(p.load) as Good[]) { const S = storeBy(w, homeOf(p), c, what, 'room'); if (S && S.land === p.land && apart2(S.at, c) <= 5) out.push({ do: 'put', at: S.id, what, n: p.load[what]! }); } return out;
}

/* ---- going along ---- */
const FROM = 6; const UNTIL = 18; // the hours of a child's day
const TWIGS = 4; const FEW = 8; // sticks a child breaks off a bush; with fewer than that in the stores it brings some to whoever builds
/** What a child brings from a bush, and where it goes: berries, or four sticks when it is with a builder and few are left. Null when neither goes in anywhere, or there is no basket yet. */
function brings(w: World, t: Town, at: Cell, job: Job | undefined): { what: Good; n: number; S: Thing } | null {
  const sticks = job === 'builder' && (stock(w, t.id).withies ?? 0) < FEW; for (const [what, n] of [...(sticks ? [['withies', TWIGS] as const] : []), [BERRIES, 1] as const]) { const S = storeBy(w, t.id, at, what, 'room'); if (S) return { what, n, S }; } return null;
}
/** From two years on a child without anything to do goes where somebody works, watches, and brings one small load home. */
function follow(w: World, p: Person): Plan | null {
  const { land } = p; const t = w.towns[p.town]; if (!t || t.land !== land || hasLoad(p.load) || p.down !== null) return null; const at = heartOf(w, t); const c = placeOf(w, p); const side = sideOf(w, land, at); if (sideOf(w, land, c) !== side || !reach(w, land, c, at)) return null;
  const who = guideOf(w, p); if (!who) return null; const q = w.people[who]; const a = q.plan?.steps.find((x) => x.do === 'act'); const act = a?.do === 'act' ? a.act : null; const on = act ? (typeof act.on === 'number' ? act.on : w.things[act.on]?.at) : undefined;
  const safe = (x: Cell): boolean => sideOf(w, land, x) === side && !':='.includes(gridOf(w, land).ground[x]) && apart2(x, at) <= 400 && !others.boar.minds(w, land, x) && !threatens(w, land, x) && !w.sightings.some((y) => y.land === land && apart2(y.at, x) <= 196); const slot = `family/with-${who}`; const why = say('along', { name: q.name });
  const home = (): Plan => ({ from: 'family', why: say('at-home'), steps: [...(apart2(c, at) <= 5 ? [] : [{ do: 'go', to: at } as const]), { do: 'wait', ticks: HOUR - 40 }], gone: 0, start: c, slot });
  if (on === undefined || w.t % (24 * HOUR) >= (UNTIL - 7 - 2) * HOUR) return home(); const to = stand(w, land, on); if (!safe(to) || !reach(w, land, c, to) || !others.river.dry(w, land, c, to)) return home();
  const { ground } = gridOf(w, land); let spot = to; let bd = Infinity; for (const x of near(to, 6)) { const d = apart2(x, to); if (d <= 36 && d < bd && ground[x] === 'w' && openAt(w, land, x) && safe(x) && reach(w, land, to, x)) { bd = d; spot = x; } }
  const job = act!.trade ?? q.plan!.trade; const learns = job && (p.practice[job] ?? 0) < 48 ? { trade: job } : {}; const b = ground[spot] === 'w' ? brings(w, t, spot, job) : null; // with no bush near it only watches
  return { from: 'family', why, steps: [...(to === c ? [] : [{ do: 'go', to } as const]), { do: 'wait', ticks: b ? 200 : HOUR }, ...(b ? [...(spot === to ? [] : [{ do: 'go', to: spot } as const]), { do: 'act', act: { kind: 'family/gather', on: spot, need: b.what === BERRIES ? 1800 : 400, own: 1, ...(b.what === BERRIES ? {} : { data: 1 }) } } as const, { do: 'go', to: b.S.at } as const, { do: 'put', at: b.S.id, what: b.what, n: b.n } as const] : [{ do: 'go', to: at } as const])], gone: 0, start: c, slot, ...learns };
}

function hour(w: World, land: LandId): Effect[] {
  const first = laysOut(w, land); if (first.length) return first; const h = hourOf(w.t); const { of, out: born } = h === FROM ? births(w, land) : { of: sliceOf(w).of, out: [] }; const out = [...born, ...roam(w, land), ...looks(w, land, of)]; if (h < FROM || h >= UNTIL || isDark(w.t)) return out;
  for (const i of Object.keys(sliceOf(w).of) as PersonId[]) { const p = w.people[i]; if (!p || p.land !== land || p.by || p.squad || p.trip || isGrown(w, p) || isSmall(w, p) || p.plan?.slot || (p.plan && p.plan.steps[0]?.do !== 'wait')) continue; const plan = follow(w, p); if (plan) out.push({ do: 'plan', who: i, plan }); }
  return out;
}

/* ---- what a button sends ---- */
function entry(w: World, e: PartEntry & { by: string }): Effect[] {
  const d = e.d as { at?: unknown; who?: unknown; child?: unknown } | null; if (!d || typeof d !== 'object') return []; const person = (i: unknown): Person | null => (typeof i === 'string' && Object.hasOwn(w.people, i) ? w.people[i as PersonId] : null);
  if (e.k === 'family/home') { // from this part alone: whoever could not be taken along goes to the camp by themselves
    const p = e.by === 'u0' ? person(d.who) : null; if (!p || p.by || p.plan || p.down !== null) return []; const told = (key: string): Effect => ({ do: 'news', weight: 2, who: [p.id], at: placeOf(w, p), land: p.land, say: say(key, { name: p.name, town: w.towns[p.town].name }) }); if (p.squad) return [told('joined')]; const t = w.towns[homeOf(p)]; const at = heartOf(w, t); const c = placeOf(w, p); if (t.land !== p.land || !reach(w, p.land, c, at)) return [told('joined-stays')];
    const by = others.river.by(w, p.land, c, at) ?? []; return [told('joined-walks'), { do: 'plan', who: p.id, plan: { from: 'family', why: say('to-camp'), steps: [...by.map((to) => ({ do: 'go', to }) as const), { do: 'go', to: at }], gone: 0, start: c, slot: 'family/home' } }];
  }
  const me = peopleOf(w).find((p) => p.by === e.by); if (!me || me.down !== null) return [];
  if (e.k === 'family/ask') { const x = isGrown(w, me) ? reached(w, me, d.at) : null; if (!x || x.n.asked === 1) return []; const l = lonerOf(x); return [{ do: 'set', id: x.id, set: { n: { asked: 1 } } }, { do: 'news', weight: 2, who: [], at: x.at, land: x.land, say: say(`wants-${l.trade}`, { name: l.name, n: l.wants, what: called(l) }) }]; }
  if (e.k === 'family/with') { const p = person(d.child); const q = person(d.who); if (!p || !q || isGrown(w, p) || !isGrown(w, q) || p.town !== q.town || p.town !== homeOf(me)) return []; const s = sliceOf(w); return s.with[p.id] === q.id ? [] : [{ do: 'slice', value: { ...s, with: { ...s.with, [p.id]: q.id } } satisfies Slice }, ...(p.plan?.slot?.startsWith('family/with-') && !p.by && !hasLoad(p.load) ? [{ do: 'plan', who: p.id, plan: null } as const] : [])]; }
  return [];
}

/** What comes off the bush: only a bush gives anything to a child. */
const picks = (act: Act): Good => (act.data === 1 ? 'withies' : BERRIES);
export const part: Part = {
  name: 'family', version: 1, text, things: { loner: { label: 'Somebody' } },
  offers: offersFor, hour, dawn, entry, tick: laysOut,
  ready(w, p, act) { if (act.kind === 'family/give') { if (!joining(w)) return false; const x = reached(w, p, act.on); return !!x && x.n.asked === 1 && !gift(p, lonerOf(x)).lacks; } return act.kind !== 'family/gather' || holdsYet(w, p, picks(act)) > 0; },
  done(w, p, act) { return act.kind === 'family/give' ? given(w, p, act) : act.kind === 'family/gather' && gridOf(w, p.land).ground[cellOf(p.u, p.v)] === 'w' ? [{ do: 'goods', at: p.id, what: picks(act), n: Math.min(act.data === 1 ? TWIGS : 1, holdsYet(w, p, picks(act))) }] : []; },
};
export const offers = {};

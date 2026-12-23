/* What anybody can do with their arms, and what people do with them when nobody says. */
import {
  FEEDS, GOODS, HIGH, HOUR, MEAL, WIDE, YEAR,
  type Act, type Cell, type Effect, type Good, type Goods, type Kind, type LandId, type Offer, type Part, type PartEntry, type Person, type PersonId, type Plan, type Say, type Step, type Survey, type Thing, type ThingId, type Tool, type TownId, type World,
} from '../../types.ts';
import { EDIBLE, apart2, bears, bedded, carries, dayOf, doneKey, feeds, fills, gridOf, hourOf, isDark, isGrown, isNear, loads, openAt, peopleIn, peopleOf, placeOf, reach, sideOf, stand, steered, still, stirredIn, thingsOf, waiting, whereIs } from '../../core.ts';
import { FULL, armed, frees, full, goAnd, has, isCell, lack, needs, standBy, takes } from '../../having.ts';
import { offers as others } from '../../offers.ts';
import { text } from './words.ts';

const CART = 16; const ROUGH = 6; // wood; what a cart holds that was made by beginners, where a sound one holds 8
const BURNS = 4 * HOUR; // ticks of light from one wood
/** How many have room at one of them. Whoever nobody steers and finds none goes on to the next; nobody is told a number. */
const ROOM = { tree: 3, cart: 3, berries: 3 };
const RISE = 10; // ticks between one and the next who gets up
const WOOD = 12; const FOOD = 4 * MEAL; // what a store is kept at: loads, and portions a head

const mineOf = (p: Person) => p.stays ?? p.town;
/** Theirs: their trip's if they are on one, else of the town they stay in, else of their own. */
const theirs = (p: Person, x: Thing): boolean => (p.trip ? x.trip === p.trip : !x.trip && x.town !== null && (x.town === mineOf(p) || x.town === p.town));
const burning = (w: World, x: Thing): boolean => !!x.light && (x.light.to < 0 || x.light.to > w.t);
const owner = (p: Person) => ({ town: mineOf(p), ...(p.trip ? { trip: p.trip } : {}) });
const say = (key: Say['key'], what?: string): Say => (what ? { key, with: { what } } : { key });
const heap = (p: Person, at: Cell, g: Goods): Effect => ({ do: 'thing', kind: 'hands/heap', land: p.land, at, more: { ...owner(p), holds: g } });

/* ---- what the land has, worked out once for each survey. Kept for speed only: it is the same whenever it is asked ---- */
interface Woods { trees: Survey['trees']; cells: Cell[] }
interface Kept { at: Map<Cell, Survey['trees']>; from: Map<Cell, Woods>; gap: Set<Cell> }
const kept = new WeakMap<Survey, Kept>(); const downs = new WeakMap<number[], Set<number>>(); const NONE: never[] = [];
function landOf(w: World, land: LandId): Kept {
  const s = w.lands[land].survey; let k = kept.get(s); if (k) return k; k = { at: new Map(), from: new Map(), gap: new Set(s.gap.cells) };
  for (const t of s.trees) { const l = k.at.get(t[1]); if (l) l.push(t); else k.at.set(t[1], [t]); } kept.set(s, k); return k;
}
/** The trees and the cells with berries on one bank, the nearest first. Left out: a tall tree by the narrows, which may be wanted across them. */
function woodsBy(w: World, land: LandId, c: Cell): Woods {
  const k = landOf(w, land); let l = k.from.get(c); if (l) return l; const s = w.lands[land].survey; const side = sideOf(w, land, c); const na = s.places.narrows; const ground = gridOf(w, land).ground;
  const trees = s.trees.filter(([, at, tall]) => sideOf(w, land, at) === side && !(tall && na !== undefined && apart2(at, na) <= 11)).sort((a, b) => apart2(a[1], c) - apart2(b[1], c) || a[0] - b[0]);
  const cells: Cell[] = []; for (let i = 0; i < ground.length; i++) if (ground[i] === 'w' && sideOf(w, land, i) === side) cells.push(i); cells.sort((a, b) => apart2(a, c) - apart2(b, c) || a - b);
  k.from.set(c, l = { trees, cells }); return l;
}
/** Trees that are down. The list only grows, so the set is brought up to its length. */
function felled(w: World, land: LandId): Set<number> { const l = w.lands[land].felled; let s = downs.get(l); if (!s) downs.set(l, s = new Set()); for (let i = s.size; i < l.length; i++) s.add(l[i]); return s; }
function treeBy(w: World, land: LandId, c: Cell): Survey['trees'][number] | null {
  const { at } = landOf(w, land); const gone = felled(w, land); const side = sideOf(w, land, c); let best: Survey['trees'][number] | null = null; const u = c % WIDE; const v = Math.floor(c / WIDE);
  for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) {
    if (du * du + dv * dv > 5 || u + du < 0 || u + du >= WIDE || v + dv < 0 || v + dv >= HIGH) continue; const x = c + dv * WIDE + du;
    for (const t of at.get(x) ?? NONE) if (!gone.has(t[0]) && sideOf(w, land, x) === side && (!best || apart2(x, c) < apart2(best[1], c) || (apart2(x, c) === apart2(best[1], c) && t[0] < best[0]))) best = t;
  }
  return best;
}

/* ---- to hand ---- */
/** Whose loads count for making something: their arms, and those of whoever is at the same work, what they pull, and stores, heaps and standing carts of theirs or of nobody's within 5 cells. */
function toHand(w: World, p: Person, act?: Act, c = placeOf(w, p)): [id: ThingId | PersonId, g: Goods][] {
  const side = sideOf(w, p.land, c); const out: [ThingId | PersonId, Goods][] = [[p.id, p.load]];
  if (act) for (const q of peopleIn(w, p.land)) { const s = q.plan?.steps[0]; if (q !== p && s?.do === 'act' && !act.own && s.act.kind === act.kind && s.act.on === act.on) out.push([q.id, q.load]); }
  if (p.pulls && w.things[p.pulls]?.holds) out.push([p.pulls, w.things[p.pulls].holds!]);
  for (const x of thingsOf(w, p.land)) if (x.holds && !x.puller && (x.kind === 'life/store' || x.kind === 'hands/heap' || x.pull) && (theirs(p, x) || (!x.town && !x.trip)) && apart2(x.at, c) <= 25 && sideOf(w, p.land, x.at) === side) out.push([x.id, x.holds]);
  return out;
}
const sum = (l: [unknown, Goods][], what: Good): number => { let n = 0; for (const [, g] of l) n += g[what] ?? 0; return n; };
function pay(l: [ThingId | PersonId, Goods][], what: Good, n: number): Effect[] { const out: Effect[] = []; for (const [at, g] of l) { const k = Math.min(n, g[what] ?? 0); if (k > 0) { out.push({ do: 'goods', at, what, n: -k }); n -= k; } } return out; }
const isTool = (x: unknown): x is Tool => x === 'spear' || x === 'bow';
/** What is in the hand and cannot stay there: a spear or a bow goes on the belt, a torch goes out, and anything else lies down beside them. */
const laidDown = (w: World, p: Person): Effect[] => (!p.hand || p.hand === 'torch' ? [] : isTool(p.hand) && !p.belt?.includes(p.hand) ? [{ do: 'person', who: p.id, set: { belt: [...(p.belt ?? []), p.hand] } }] : [{ do: 'thing', kind: 'hands/lying', land: p.land, at: placeOf(w, p), more: { n: { what: p.hand } } }]);

/* ---- a new fire ---- */
/** Ground a fire can burn on: open, and not in the shallows. */
const dry = (w: World, land: LandId, c: Cell): boolean => openAt(w, land, c) > 0 && !':='.includes(gridOf(w, land).ground[c]);
/** Before somebody's feet as the page shows them: lower right, lower left, below; else beside them; behind them last. All near enough to feed it from here. */
const HEARTH = [[1, 1], [-1, 1], [0, 2], [2, 0], [-2, 0], [0, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [0, -2], [0, -1]] as const;
/** Where a fire lit from `c` burns: the first of these on which no thing lies, no tree stands and nobody has stopped. If there is none, under their own feet. */
function hearth(w: World, land: LandId, c: Cell): Cell {
  const u = c % WIDE; const v = Math.floor(c / WIDE); const side = sideOf(w, land, c); const good = (du: number, dv: number): boolean => u + du >= 0 && u + du < WIDE && v + dv >= 0 && v + dv < HIGH && dry(w, land, c + dv * WIDE + du);
  const full = new Set<Cell>(); for (const x of thingsOf(w, land)) if (!x.puller && apart2(x.at, c) <= 16) { full.add(x.at); if (x.door !== undefined) full.add(x.door); }
  for (const p of peopleIn(w, land)) if (p.squad || (p.plan?.steps[0]?.do !== 'go' && !p.mask)) { const x = placeOf(w, p); if (apart2(x, c) <= 4) full.add(x); }
  const { at } = landOf(w, land); const gone = felled(w, land); const near = thingsOf(w, land, 'hands/fire');
  for (const [du, dv] of HEARTH) {
    const x = c + dv * WIDE + du; if (!good(du, dv) || (Math.abs(du) === 2 || Math.abs(dv) === 2 ? !good(du / 2, dv / 2) : !good(du, 0) && !good(0, dv))) continue;
    if (!full.has(x) && sideOf(w, land, x) === side && !at.get(x)?.some((t) => !gone.has(t[0])) && !near.some((y) => apart2(y.at, x) <= 9)) return x;
  }
  return c;
}

/* ---- on a spot that was picked ---- */
/** Why a fire or a cart cannot go there, or null. `here`: the spot is their own choice of the ground before them, and was looked at already. */
function unfit(w: World, p: Person, k: Kind, at: Cell, here = false): Say | null {
  const { land } = p; if (!isCell(at)) return say('hands/no-room'); const things = thingsOf(w, land); const taken = (): boolean => things.some((x) => !x.puller && x.kind !== 'hands/path' && (x.at === at || x.door === at)) || !!landOf(w, land).at.get(at)?.some((t) => !felled(w, land).has(t[0]));
  if (k === 'hands/fire') { if (!dry(w, land, at)) return say('hands/no-room'); if (things.some((x) => x.kind === 'hands/fire' && apart2(x.at, at) <= 9)) return say('hands/fire-near'); if (!here && taken()) return say('hands/in-the-way'); return standBy(w, p, at, here) === null ? say('hands/no-path') : null; }
  if (k !== 'hands/build-cart') return say('hands/no-room'); if (!openAt(w, land, at, 'cart')) return say('hands/no-room'); if ((!here && taken()) || things.some((x) => x.room && apart2(x.at, at) <= 4)) return say('hands/in-the-way');
  const by = standBy(w, p, at, true); return by === null ? say('hands/no-path') : sum(toHand(w, p, undefined, by), 'wood') < CART ? say('hands/too-far', 'wood') : null;
}

/* ---- what can be done from here ---- */
/** How much of it the core's `take` will let them have. */
const fits = (w: World, p: Person, what: Good, x: Thing): number => { const c = p.pulls ? w.things[p.pulls] : null; return Math.floor((carries(w, p, what) - fills(p.load) - (c === x ? x.room ?? 0 : loads(c?.holds ?? {}))) / (what === 'water' && !c ? 2 : 1)); };
const roomy = (w: World, p: Person, what: Good): number => bears(w, p, what) - fills(p.load);
function offersFor(w: World, p: Person): Offer[] {
  if (p.down !== null) return []; const land = p.land; const c = placeOf(w, p); const side = sideOf(w, land, c); const letter = gridOf(w, land).ground[c]; const grown = isGrown(w, p); const out: Offer[] = [];
  const by: [x: Thing, d: number][] = []; for (const x of thingsOf(w, land)) { const at = whereIs(w, x); const d = apart2(at, c); if (d <= 16 && sideOf(w, land, at) === side) by.push([x, d]); }
  const add = (act: Omit<Act, 'kind'> & { kind: Kind }, rank: number, more: Partial<Offer> = {}) => { out.push({ act, say: say(act.kind), ...more, rank: more.whyNot ? 9 : rank }); };
  const give = (k: Kind, on: Act['on'], d: unknown, rank: number, s: Say = say(k), uses?: Good) => out.push({ act: { kind: k, on, need: 0 }, say: s, give: { k, d }, ...(uses ? { uses } : {}), rank });

  /* with the hands alone */
  if (letter === 'w') add({ kind: 'hands/forage', on: c, need: 1800, own: 1, trade: 'forager' }, 6, roomy(w, p, 'food') > 0 ? {} : { whyNot: FULL });
  for (const [x, d] of by) if (d <= 4 && x.holds && x.id !== p.pulls && !(x.puller && x.puller !== p.id)) for (const g of GOODS) { const n = Math.min(x.holds[g] ?? 0, fits(w, p, g, x)); if (n > 0) give('hands/lift', x.id, { at: x.id, what: g, n }, x.kind === 'hands/heap' ? 3 : 7, say(x.kind === 'life/store' ? 'hands/lift-store' : x.pull ? 'hands/lift-cart' : 'hands/lift', g)); }
  if (p.pulls) { const x = w.things[p.pulls]; if (x?.holds) for (const g of GOODS) { const n = Math.min(x.holds[g] ?? 0, fits(w, p, g, x)); if (n > 0) give('hands/lift', x.id, { at: x.id, what: g, n }, 7, say('hands/lift-cart', g)); } }
  const store = others.life.storeOf(w, p.id); const cart = p.pulls ? w.things[p.pulls] : null;
  for (const [x, d] of by) {
    if (d > 4 || x.id === p.pulls || x.puller || !(x.id === store || ((x.kind === 'life/store' || x.pull) && theirs(p, x)))) continue; const free = (x.room ?? 1e9) - loads(x.holds ?? {});
    for (const g of GOODS) { const n = Math.min((p.load[g] ?? 0) + (cart?.holds?.[g] ?? 0), free); if (n > 0) give('hands/put', x.id, { at: x.id, what: g, n }, 2, say(x.kind === 'life/store' ? 'hands/put-store' : x.pull ? 'hands/put-cart' : 'hands/put', g), g); }
  }
  for (const g of GOODS) if (p.load[g]) give('hands/put', c, { at: null, what: g, n: p.load[g] }, 10, say('hands/lay', g));
  if (isDark(w.t) && !w.rules.homes) {
    const bed = by.filter(([x, d]) => d <= 9 && (x.beds || (x.kind === 'hands/fire' && burning(w, x)))).sort((a, b) => Number(!!b[0].beds) - Number(!!a[0].beds) || a[1] - b[1] || no(a[0].id) - no(b[0].id))[0]?.[0];
    if (bed) give('hands/rest', bed.id, { at: bed.id }, 4); else if (bedded(w, land, c) === c) give('hands/rest', c, { at: null }, 8, say('hands/rest-out'));
  }
  if (!grown) return out;

  /* what takes somebody grown */
  const free: Partial<Offer> = full(w, p) ? { whyNot: FULL } : {}; // what an axe or a spear is swung for
  const tree = treeBy(w, land, c); if (tree) add({ kind: 'hands/fell', on: tree[1], need: 120, data: tree[0], trade: 'builder' }, 5, free);
  const fires = by.filter(([x]) => x.kind === 'hands/fire');
  const hand = toHand(w, p); const all = sum(hand, 'wood'); const no1 = lack(w, p, 'wood', 1); const arms: Partial<Offer> = { cost: { wood: 1 }, ...(no1 ? { whyNot: no1 } : {}) };
  add({ kind: 'hands/fire', on: hearth(w, land, c), need: 60, own: 1 }, isDark(w.t) ? 4 : 8, { ...arms, make: 'spot', give: { k: 'hands/fire', d: {} } });
  for (const [x, d] of fires) if (d <= 4 && low(w, x)) add({ kind: 'hands/relight', on: x.id, need: 20 }, 3, arms);
  if (clearable(w, land, c)) add({ kind: 'hands/clear', on: w.lands[land].survey.gap.cells[0], need: 1200, trade: 'builder' }, thingsOf(w, land).some((x) => x.pull) ? 6 : 8, free);
  if (!has(p, 'spear')) add({ kind: 'hands/spear', on: c, need: 160, own: 1 }, 9, { ...arms, make: 'hands' });
  if (letter === 'w') add({ kind: 'hands/hunt', on: c, need: 4800, own: 1, trade: 'hunter' }, 6, armed(p) ? free : { whyNot: say('hands/needs-spear') });
  if (p.hand !== 'sack' && p.back !== 'pack') add({ kind: 'hands/sack', on: c, need: 300, own: 1 }, 9, { make: 'hands', ...(p.hand === 'torch' ? { say: say('hands/sack-out') } : {}), ...(p.pulls ? { whyNot: say('hands/let-go') } : letter !== '.' ? { whyNot: say('hands/no-grass') } : {}) }); // that the torch goes out is said before it is chosen
  if (p.back !== 'pack') add({ kind: 'hands/pack', on: c, need: 600, own: 1 }, 6, { make: 'hands', cost: { hide: 2 }, ...(sum(hand, 'hide') >= 2 ? {} : { whyNot: needs('hide', 2) }) });
  const begun = p.pulls ? null : cartBy(w, p, c); if (begun !== null && openAt(w, land, begun, 'cart') && !by.some(([x]) => x.room && apart2(x.at, begun) <= 4) && (atWork(w, land, 'hands/build-cart', p).get(begun) ?? 0) < ROOM.cart) add({ kind: 'hands/build-cart', on: begun, need: 3200, trade: 'builder' }, 4, { say: say('hands/build-cart-on'), cost: { wood: CART }, ...(all < CART ? { whyNot: needs('wood', CART) } : {}) });
  add({ kind: 'hands/build-cart', on: c, need: 3200, trade: 'builder' }, 8, { make: 'spot', give: { k: 'hands/build-cart', d: {} }, cost: { wood: CART }, ...(p.pulls ? { whyNot: say('hands/let-go') } : all < CART ? { whyNot: needs('wood', CART) } : no1 ? { whyNot: no1 } : {}) });
  for (const [x, d] of by) if (d <= 4 && x.pull && !x.puller && !p.pulls) give('hands/hitch', x.id, { at: x.id }, 4);
  if (p.pulls) give('hands/unhitch', p.pulls, {}, 4);
  for (const [x, d] of by) if (d <= 4 && x.kind === 'hands/lying' && (isTool(x.n.what) ? !has(p, x.n.what) : x.n.what !== p.hand && p.back !== 'pack')) give('hands/take-up', x.id, { at: x.id }, 6, say(p.hand === 'torch' && !isTool(x.n.what) ? 'hands/take-up-out' : 'hands/take-up', String(x.n.what)));
  return out;
}
/** The same offers with what others know of them: what a charge costs on the boar's ground, that a cart comes out rough, and that water stands well in its barrel. */
function told(w: World, p: Person, l: Offer[]): Offer[] {
  const c = placeOf(w, p); let his: boolean | null = null;
  return l.map((o) => {
    const k = o.act.kind; if (k === 'hands/lift') return w.things[o.act.on as ThingId]?.kind === 'homes/barrel' ? { ...o, rank: 9 } : o;
    if (k === 'hands/build-cart') return o.make && others.jobs.makes(w, p.id, k) === 'rough' ? { ...o, say: { key: 'hands/build-cart-rough', with: { n: ROUGH } } } : o;
    if (k !== 'hands/forage' && k !== 'hands/fell' && k !== 'hands/hunt') return o; his ??= others.boar.minds(w, p.land, c); const n = his ? others.boar.price(w, p.id, c, o.act.need) : 0; return n ? { ...o, say: { key: `${k}-his`, with: { n } } } : o;
  });
}
const no = (id: string): number => Number(id.slice(1));
const low = (w: World, x: Thing): boolean => !!x.light && x.light.to >= 0 && x.light.to - w.t < HOUR;
const clearable = (w: World, land: LandId, c: Cell): boolean => { const { gap } = w.lands[land].survey; return gap.kind !== 'shallows' && gap.cells.some((x) => apart2(x, c) <= 11 && sideOf(w, land, x) === sideOf(w, land, c)) && !thingsOf(w, land, 'hands/path').length; };
/** The cell within 2 cells on which somebody has begun a cart. */
function cartBy(w: World, p: Person, c: Cell): Cell | null {
  let best: Cell | null = null; for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) { const x = c + dv * WIDE + du; if (du * du + dv * dv <= 4 && x >= 0 && x < WIDE * HIGH && w.done[doneKey(p, { kind: 'hands/build-cart', on: x, need: 0 })] && sideOf(w, p.land, x) === sideOf(w, p.land, c) && (best === null || apart2(x, c) < apart2(best, c))) best = x; }
  return best;
}
/** How many are at one kind of work, or on their way to it, on each cell. `but`: leave them out. */
function atWork(w: World, land: LandId, kind: Kind, but: Person): Map<Cell, number> {
  const m = new Map<Cell, number>();
  for (const q of peopleIn(w, land)) if (q.plan && q !== but) for (const s of q.plan.steps) if (s.do === 'act') { if (s.act.kind === kind && typeof s.act.on === 'number') m.set(s.act.on, (m.get(s.act.on) ?? 0) + 1); break; }
  return m;
}

/* ---- the work is done ---- */
function ready(w: World, p: Person, act: Act): boolean {
  switch (act.kind) {
    case 'hands/forage': return roomy(w, p, 'food') > 0;
    case 'hands/fire': case 'hands/relight': case 'hands/spear': return !!p.load.wood;
    case 'hands/hunt': return armed(p) && (!p.by || !full(w, p));
    case 'hands/fell': case 'hands/clear': return !p.by || !full(w, p);
    case 'hands/pack': return sum(toHand(w, p), 'hide') >= 2;
    case 'hands/build-cart': return sum(toHand(w, p, act), 'wood') >= CART;
  }
  return true;
}
function done(w: World, p: Person, act: Act): Effect[] {
  const land = p.land; const c = placeOf(w, p); const letter = gridOf(w, land).ground[c]; const close = (x: Cell, d: number) => apart2(x, c) <= d && sideOf(w, land, x) === sideOf(w, land, c);
  switch (act.kind) {
    case 'hands/fell': { const t = landOf(w, land).at.get(act.on as Cell)?.find((x) => x[0] === act.data); return !t || felled(w, land).has(t[0]) || !close(t[1], 5) ? [] : [...frees(w, p), { do: 'fell', land, tree: t[0] }, heap(p, c, { wood: t[2] ? 4 : 2 })]; }
    case 'hands/forage': return letter === 'w' ? [{ do: 'goods', at: p.id, what: 'food', n: 1 }] : [];
    case 'hands/fire': return typeof act.on !== 'number' || !close(act.on, 4) || !dry(w, land, act.on) || thingsOf(w, land, 'hands/fire').some((x) => apart2(x.at, act.on as Cell) <= 9) ? [] : [{ do: 'pay', at: p.id, cost: { wood: 1 }, then: [{ do: 'thing', kind: 'hands/fire', land, at: act.on, more: { ...owner(p), light: { r: 7, to: w.t + BURNS }, n: { by: no(p.id) } } }] }];
    case 'hands/relight': { const x = w.things[act.on as ThingId]; return x?.kind !== 'hands/fire' || x.land !== land || !close(x.at, 11) || !low(w, x) ? [] : [{ do: 'pay', at: p.id, cost: { wood: 1 }, then: [{ do: 'burn', id: x.id, ticks: BURNS }, { do: 'set', id: x.id, set: { n: { by: no(p.id) } } }] }]; }
    case 'hands/clear': { const { gap } = w.lands[land].survey; return clearable(w, land, c) ? [...frees(w, p), { do: 'thing', kind: 'hands/path', land, at: gap.cells[0], more: { way: { cells: gap.cells, pace: 100, cart: 1, beast: 1 } } }] : []; }
    case 'hands/spear': return has(p, 'spear') ? [] : [{ do: 'pay', at: p.id, cost: { wood: 1 }, then: [takes(p, 'spear')] }];
    case 'hands/hunt': {
      if (letter !== 'w' || !armed(p)) return []; const down = frees(w, p); if (down.length) return [...down, heap(p, c, { meat: 2, hide: 1 })]; const meat = Math.min(2, Math.max(0, roomy(w, p, 'meat'))); const hide = Math.min(1, Math.max(0, roomy(w, p, 'hide') - meat)); const rest: Goods = { ...(meat < 2 ? { meat: 2 - meat } : {}), ...(hide ? {} : { hide: 1 }) };
      return [...(meat ? [{ do: 'goods', at: p.id, what: 'meat', n: meat } as const] : []), ...(hide ? [{ do: 'goods', at: p.id, what: 'hide', n: 1 } as const] : []), ...(loads(rest) ? [heap(p, c, rest)] : [])];
    }
    case 'hands/sack': return letter !== '.' || p.hand === 'sack' || p.back === 'pack' || p.pulls ? [] : [...laidDown(w, p), { do: 'person', who: p.id, set: { hand: 'sack' } }];
    case 'hands/pack': { const l = toHand(w, p); return p.back === 'pack' || sum(l, 'hide') < 2 ? [] : [...pay(l, 'hide', 2), { do: 'person', who: p.id, set: { back: 'pack' } }]; }
    case 'hands/build-cart': {
      const at = act.on as Cell; const l = toHand(w, p, act); if (sum(l, 'wood') < CART || !close(at, 11) || !openAt(w, land, at, 'cart') || thingsOf(w, land).some((x) => x.room && close(x.at, 25) && apart2(x.at, at) <= 4)) return [];
      return [...pay(l, 'wood', CART), { do: 'thing', kind: 'hands/cart', land, at, more: { ...owner(p), ...(others.jobs.makes(w, p.id, 'hands/build-cart') === 'rough' ? { room: ROUGH, n: { grade: 'rough' } } : { room: 8 }), pull: 1, puller: null, holds: {} } }];
    }
    case 'hands/down': { // all but `data` loads on the ground: what can be eaten is kept longest
      const g: Goods = {}; let n = loads(p.load) - (act.data ?? 0); for (const k of [...GOODS.filter((x) => !EDIBLE.includes(x)), ...EDIBLE]) { const m = Math.min(n, p.load[k] ?? 0); if (m > 0) { g[k] = m; n -= m; } }
      return loads(g) ? [...GOODS.filter((k) => g[k]).map((what) => ({ do: 'goods', at: p.id, what, n: -g[what]! }) as const), heap(p, c, g)] : [];
    }
  }
  return [];
}

/* ---- what a button sends ---- */
function entry(w: World, e: PartEntry & { by: string }): Effect[] {
  if (e.k === 'hands/sound') { const x = e.by === 'u0' && typeof e.d === 'string' && Object.hasOwn(w.things, e.d) ? w.things[e.d as ThingId] : null; return x?.kind === 'hands/cart' && x.n.grade === 'rough' ? [{ do: 'set', id: x.id, set: { room: 8, n: { grade: 'sound' } } }] : []; } // somebody has mended it
  if (e.k === 'hands/lay') { const p = e.by === 'u0' && typeof e.d === 'string' && Object.hasOwn(w.people, e.d) ? w.people[e.d as PersonId] : null; const l = p ? laidDown(w, p) : []; return p && l.length ? [...l, { do: 'person', who: p.id, set: { hand: null } }] : []; }
  const p = steered(w).find((q) => q.by === e.by); const d = e.d as { at?: ThingId | null; what?: Good; n?: number } | null; if (!p || p.down !== null || !d || typeof d !== 'object') return [];
  if (e.k === 'hands/fire' || e.k === 'hands/build-cart') { // on the spot that was picked, else on the ground before them
    const x = offersFor(w, p).find((y) => y.give?.k === e.k && !y.whyNot); const here = d.at === undefined; const at = here ? x?.act.on : d.at; if (!x || !isCell(at) || unfit(w, p, e.k, at, here)) return [];
    return [{ do: 'plan', who: p.id, plan: { from: 'hands', why: x.say, steps: goAnd(w, p, standBy(w, p, at, here || e.k === 'hands/build-cart')!, { ...x.act, on: at }), gone: 0, start: placeOf(w, p) } }];
  }
  const o = offersFor(w, p).find((x) => { const g = x.give; if (g?.k !== e.k) return false; const y = g.d as { at?: ThingId | null; what?: Good }; return y.at === d.at && y.what === d.what; }); if (!o) return [];
  const c = placeOf(w, p); const plan = (step: Step): Effect[] => [{ do: 'plan', who: p.id, plan: { from: 'hands', why: o.say, steps: [step], gone: 0, start: c } }];
  switch (e.k) {
    case 'hands/lift': case 'hands/put': {
      const most = (o.give!.d as { n: number }).n; if (!Number.isInteger(d.n) || d.n! < 1) return []; const n = Math.min(d.n!, most); const what = d.what!;
      if (d.at) return plan({ do: e.k === 'hands/lift' ? 'take' : 'put', at: d.at, what, n });
      const old = thingsOf(w, p.land, 'hands/heap').find((x) => !x.town && !x.trip && x.at === c); // on what they have put there before
      return [{ do: 'goods', at: p.id, what, n: -n }, old ? { do: 'goods', at: old.id, what, n } : { do: 'thing', kind: 'hands/heap', land: p.land, at: c, more: { town: null, holds: { [what]: n } } }];
    }
    case 'hands/hitch': return plan({ do: 'hitch', at: d.at! });
    case 'hands/unhitch': return plan({ do: 'unhitch' });
    case 'hands/rest': return plan({ do: 'sleep', at: d.at ?? null });
    case 'hands/take-up': { const x = w.things[d.at!]; return [{ do: 'gone', id: x.id }, ...(isTool(x.n.what) ? [takes(p, x.n.what)] : [...laidDown(w, p), { do: 'person', who: p.id, set: { hand: x.n.what as Person['hand'] } } as const])]; }
  }
  return [];
}

/* ---- by themselves ---- */
/** Two cells round a fire, a place for each by their number. */
const RING = [[2, 0], [2, 2], [0, 2], [-2, 2], [-2, 0], [-2, -2], [0, -2], [2, -2]] as const;
function beside(w: World, p: Person, at: Cell): Cell { const [du, dv] = RING[no(p.id) % 8]; const u = (at % WIDE) + du; const v = Math.floor(at / WIDE) + dv; const c = v * WIDE + u; return u >= 0 && u < WIDE && v >= 0 && v < HIGH && openAt(w, p.land, c) && sideOf(w, p.land, c) === sideOf(w, p.land, at) ? c : stand(w, p.land, at); }
const usable = (w: World, land: LandId, from: Cell, to: Cell): boolean => sideOf(w, land, from) === sideOf(w, land, to) && reach(w, land, from, to);
/** Has their town, with what the others already have in the arms or are out for, as much as it wants of wood in loads or of food in portions? Two people never go for the same. It stops counting where that is reached. */
function covered(w: World, p: Person, what: 'wood' | 'meals', want: number): boolean {
  if (want <= 0) return true; const c = carriedIn(w, p.land); const me = c.at.get(p)!; return (c.sum.get(mineOf(p))?.[what] ?? 0) - (me.town === mineOf(p) ? me[what] : 0) >= want;
}
interface Bringing { p: Person; town: TownId; wood: number; meals: number }
interface Carried { of: readonly Person[]; at: Map<Person, Bringing>; sum: Map<TownId, { wood: number; meals: number }> }
const carried = new WeakMap<World, Map<LandId, Carried>>();
/** What the people of each town in a land have in their arms or are out for. Counted once, and then only those are looked at whose plan or load may be another. */
function carriedIn(w: World, land: LandId): Carried {
  let m = carried.get(w); if (!m) carried.set(w, m = new Map()); const of = peopleIn(w, land); const some = stirredIn(w, land, 'hands'); let k = m.get(land); let l = some;
  if (!k || k.of !== of) { m.set(land, k = { of, at: new Map(of.map((p) => [p, { p, town: p.town, wood: 0, meals: 0 }])), sum: new Map() }); l = null; }
  for (const p of l ?? of) {
    const o = k.at.get(p)!; const { wood, meals } = brings(w, p); if (o.town === p.town && o.wood === wood && o.meals === meals) continue;
    const old = k.sum.get(o.town); if (old) { old.wood -= o.wood; old.meals -= o.meals; } let now = k.sum.get(p.town); if (!now) k.sum.set(p.town, now = { wood: 0, meals: 0 }); now.wood += wood; now.meals += meals; o.town = p.town; o.wood = wood; o.meals = meals;
  }
  return k;
}
function brings(w: World, q: Person): { wood: number; meals: number } {
  let wood = 0; let meals = 0; if (q.by || q.down !== null) return { wood, meals }; wood = q.load.wood ?? 0; for (const k in q.load) meals += q.load[k as Good]! * (FEEDS[k as Good] ?? 0);
  if (q.plan) for (const s of q.plan.steps) if (s.do === 'act') { if (s.act.kind === 'hands/fell') wood += 2; else if (s.act.kind === 'hands/forage') meals += MEAL; } else if (s.do === 'take' && (s.what === 'wood' || FEEDS[s.what]) && w.things[s.at]?.kind !== 'life/store') { if (s.what === 'wood') wood += s.n; else meals += s.n * FEEDS[s.what]!; }
  return { wood, meals };
}
/** For the checks: whoever brings something else than was counted, and nobody said so. */
export function uncounted(w: World): string | null { for (const [land, k] of carried.get(w) ?? []) { const some = waiting(w, land, 'hands'); if (some && k.of === peopleIn(w, land)) for (const o of k.at.values()) { const b = brings(w, o.p); if ((b.wood !== o.wood || b.meals !== o.meals || o.p.town !== o.town) && !some.includes(o.p)) return `${o.p.id} brings something else, and nobody told hands`; } } return null; }
/** The fire beside a store. */
function fireOf(w: World, p: Person, at: Cell): Thing | null { let best: Thing | null = null; for (const x of thingsOf(w, p.land, 'hands/fire')) if (apart2(x.at, at) <= 36 && sideOf(w, p.land, x.at) === sideOf(w, p.land, at) && (!best || apart2(x.at, at) < apart2(best.at, at))) best = x; return best; }

function next(w: World, p: Person): Plan | null {
  if (p.trip) return null; const land = p.land; const c = placeOf(w, p); const mine = mineOf(p); const L = others.life; const S = w.things[L.storeOf(w, p.id)]; const met = L.met(w);
  const same = !!S && S.land === land && sideOf(w, land, S.at) === sideOf(w, land, c); const way = !!S && S.land === land && (same || met) && (c === S.at || reach(w, land, c, S.at)); const at = way ? S.at : c;
  const plan = (why: Kind, steps: Step[], slot?: string): Plan => ({ from: 'hands', why: { key: why }, steps, gone: 0, start: c, ...(slot ? { slot } : {}) });
  const hour = hourOf(w.t); const dark = isDark(w.t); const grown = isGrown(w, p); const { places } = w.lands[land].survey;
  /* before the two have met each keeps to the side where they began, out of the little obstacle, and well back from the middle: working there side by side they would have met by accident */
  const own = met || !S || !places.home || !places.camp ? null : apart2(S.at, places.home) <= apart2(S.at, places.camp) ? [places.home, places.camp] : [places.camp, places.home]; const wide = own ? apart2(own[0], own[1]) : 0; const gap = landOf(w, land).gap;
  const ours = (x: Cell) => { if (!own) return true; const d = apart2(x, own[1]) - apart2(x, own[0]); return d > 0 && d * d > 11 * wide && !gap.has(x); }; // over 1.6 cells from the line between their halves
  const puts = (g: Goods): Step[] => GOODS.filter((k) => g[k]).map((what) => ({ do: 'put', at: S.id, what, n: g[what]! }));
  const lie = (): Plan => {
    if (way) {
      const used = new Map<ThingId | null, number>(); let house: Thing | null = null;
      for (const q of peopleOf(w, mine)) for (const s of q.plan?.steps ?? NONE) if (s.do === 'sleep') used.set(s.at, (used.get(s.at) ?? 0) + 1);
      for (const x of thingsOf(w, land, 'homes/house')) if (x.town === mine && x.beds && (used.get(x.id) ?? 0) < x.beds && ours(x.at) && (!house || apart2(x.at, S.at) < apart2(house.at, S.at)) && usable(w, land, c, x.at)) house = x;
      if (house) return plan('hands/sleep', [{ do: 'go', to: stand(w, land, house.at) }, { do: 'sleep', at: house.id }]); const f = fireOf(w, p, S.at); if (f && usable(w, land, c, f.at)) return plan('hands/sleep', [{ do: 'go', to: beside(w, p, f.at) }, { do: 'sleep', at: f.id }]);
    }
    const f = others.night.fireBy(w, land, c); return f && ours(f.at) && usable(w, land, c, f.at) ? plan('hands/sleep', [{ do: 'go', to: beside(w, p, f.at) }, { do: 'sleep', at: f.id }]) : plan('hands/sleep', [...(bedded(w, land, c) === c ? [] : [{ do: 'go', to: bedded(w, land, c) } as const]), { do: 'sleep', at: null }]);
  };
  const idle = (): Plan => { const f = way && same ? fireOf(w, p, S.at) : null; const to = f ? beside(w, p, f.at) : way && same ? S.at : c; return plan('hands/by-fire', [...(apart2(to, c) > 2 && usable(w, land, c, to) ? [{ do: 'go', to } as const] : []), { do: 'wait', ticks: isNear(w, land) ? 100 : HOUR }]); }; // a far land lives an hour at a time, and nothing changes for them within it
  /* they get up one after another. Five hundred who all began to think on one tick would hold it up for 14 ms; far lands spread it out anyway */
  if (hour === 6 && w.t % HOUR < RISE && no(p.id) % 16 && isNear(w, land)) return plan('hands/up', [{ do: 'wait', ticks: (no(p.id) % 16) * RISE }]);
  if (dayOf(w.t) - p.born < 2 * YEAR) return dark ? lie() : idle();

  /* a cart, and what is in the arms */
  if (p.pulls) { const x = w.things[p.pulls]; if (!way || !reach(w, land, c, S.at, 'cart')) return plan('hands/cart', [{ do: 'unhitch' }]); const g: Goods = { ...x.holds }; for (const k of GOODS) if (p.load[k]) g[k] = (g[k] ?? 0) + p.load[k]!; return plan('hands/cart', [{ do: 'go', to: S.at }, ...puts(g), { do: 'unhitch' }]); }
  if (way && !same) return plan('hands/home-again', [...(loads(p.load) > 1 ? [{ do: 'act', act: { kind: 'hands/down', on: c, need: 0, own: 1, data: 1 } } as const] : []), { do: 'go', to: S.at }, ...puts(p.load)]);
  if (way && grown && !dark) for (const x of thingsOf(w, land, 'hands/cart')) {
    if (x.town !== mine || x.trip || x.puller || !x.holds || !loads(x.holds) || !ours(x.at) || !usable(w, land, c, x.at) || !reach(w, land, x.at, S.at, 'cart')) continue;
    if (steered(w).some((q) => q.land === land && apart2(placeOf(w, q), x.at) <= 25) || peopleOf(w, mine).some((q) => q.plan?.slot === `hands/cart-${x.id}`)) continue; // somebody is loading it, or fetching it
    const g: Goods = { ...x.holds }; for (const k of GOODS) if (p.load[k]) g[k] = (g[k] ?? 0) + p.load[k]!; return plan('hands/cart', [{ do: 'go', to: x.at }, { do: 'hitch', at: x.id }, { do: 'go', to: S.at }, ...puts(g), { do: 'unhitch' }], `hands/cart-${x.id}`);
  }
  const full = loads(p.load); if (way && full) return plan('hands/home', [{ do: 'go', to: S.at }, ...puts(p.load)]);

  /* food, then wood */
  const has = way ? S.holds ?? {} : p.load; const open = (what: 'wood' | 'meals', want: number): boolean => want > 0 && (!way || !!own || !covered(w, p, what, want)); // before the first two have met each counts on nobody but themselves
  const barred = [places.landing, places.narrows]; const lying = (what: (g: Goods) => Good | undefined): Plan | null => {
    let best: Thing | null = null; let k: Good | undefined; let n = 0;
    for (const x of thingsOf(w, land, 'hands/heap')) { const g = x.town === mine && !x.trip && x.holds ? what(x.holds) : undefined; if (!g || !ours(x.at) || (best && apart2(x.at, c) >= apart2(best.at, c)) || barred.some((b) => b !== undefined && apart2(x.at, b) <= 25) || others.boar.minds(w, land, x.at)) continue;
      let free = x.holds![g]!; for (const q of peopleOf(w, mine)) if (q !== p) for (const s of q.plan?.steps ?? NONE) if (s.do === 'take' && s.at === x.id && s.what === g) free -= s.n; if (free <= 0 || peopleIn(w, land).some((q) => q.down !== null && apart2(placeOf(w, q), x.at) <= 5) || !usable(w, land, c, x.at)) continue; best = x; k = g; n = free; }
    if (!best || !k) return null; n = Math.min(n, bears(w, p, k)); return plan('hands/home', [{ do: 'go', to: best.at }, { do: 'take', at: best.id, what: k, n }, { do: 'go', to: S.at }, { do: 'put', at: S.id, what: k, n }]);
  };
  if (!dark && hour >= 6 && hour < 15 && (way || roomy(w, p, 'food') > 0)) {
    const want = way ? FOOD * (own ? 1 : L.eats(w, mine)) : 1e9; const got = feeds(has);
    if (open('meals', want - got)) {
      const h = way ? lying((g) => EDIBLE.find((k) => g[k])) : null; if (h) return h;
      const busy = atWork(w, land, 'hands/forage', p); let to: Cell | null = null;
      if (way) { for (const x of woodsBy(w, land, S.at).cells) if (ours(x) && (busy.get(x) ?? 0) < ROOM.berries && !others.boar.minds(w, land, x) && reach(w, land, S.at, x)) { to = x; break; } }
      else { const g = gridOf(w, land).ground; for (let x = 0; x < g.length; x++) if (g[x] === 'w' && ours(x) && (to === null || apart2(x, c) < apart2(to, c)) && (busy.get(x) ?? 0) < ROOM.berries && !others.boar.minds(w, land, x) && usable(w, land, c, x)) to = x; }
      if (to !== null) { const n = way && hour < 12 ? roomy(w, p, 'food') : 1; const act: Act = { kind: 'hands/forage', on: to, need: 1800, own: 1, trade: 'forager' }; return plan('hands/gather', [{ do: 'go', to }, ...Array.from({ length: n }, () => ({ do: 'act', act }) as const), ...(way ? [{ do: 'go', to: S.at } as const, { do: 'put', at: S.id, what: 'food', n } as const] : [])]); }
    }
  }
  if (way && grown && !dark && hour < 18 && open('wood', WOOD - (has.wood ?? 0))) {
    const h = lying((g) => (g.wood ? 'wood' : undefined)); if (h) return h; const busy = atWork(w, land, 'hands/fell', p); const gone = felled(w, land);
    for (const [id, x] of woodsBy(w, land, S.at).trees) if (!gone.has(id) && ours(x) && (busy.get(x) ?? 0) < ROOM.tree && !others.boar.minds(w, land, x) && reach(w, land, S.at, x)) return plan('hands/wood', [{ do: 'go', to: x }, { do: 'act', act: { kind: 'hands/fell', on: x, need: 120, data: id, trade: 'builder' } }]);
  }
  /* the fire at dusk, then bed. By day what is left at the camp */
  if (way && grown && (dark || hour >= 18) && has.wood) { const f = fireOf(w, p, S.at); const slot = f && `hands/tend-${f.id}`; if (f && low(w, f) && ours(f.at) && usable(w, land, S.at, f.at) && !peopleIn(w, land).some((q) => q.plan?.slot === slot || q.plan?.steps.some((s) => s.do === 'act' && s.act.on === f.id))) return plan('hands/tend', [{ do: 'go', to: S.at }, { do: 'take', at: S.id, what: 'wood', n: 1 }, { do: 'go', to: beside(w, p, f.at) }, { do: 'act', act: { kind: 'hands/relight', on: f.id, need: 20 } }], slot!); }
  if (dark) return w.rules.homes ? idle() : lie(); // who goes to bed, and where, is for `homes`: whoever it leaves up stays up
  if (way && hour < 18) for (const x of thingsOf(w, land, 'life/store')) {
    if (x.town !== mine || x.id === S.id || !x.holds || !loads(x.holds) || !ours(x.at) || !usable(w, land, c, x.at)) continue;
    for (const k of GOODS) { let n = x.holds[k] ?? 0; if (!n) continue; for (const q of peopleOf(w, mine)) for (const s of q.plan?.steps ?? NONE) if (s.do === 'take' && s.at === x.id && s.what === k) n -= s.n; n = Math.min(n, bears(w, p, k)); if (n > 0) return plan('hands/pile', [{ do: 'go', to: x.at }, { do: 'take', at: x.id, what: k, n }, { do: 'go', to: S.at }, { do: 'put', at: S.id, what: k, n }]); }
  }
  return idle();
}

export const part: Part = {
  name: 'hands', version: 2, text,
  things: { heap: { label: 'Pile' }, fire: { label: 'Fire' }, path: { label: 'Path' }, cart: { label: 'Cart' }, lying: { label: 'Something lying here' } },
  offers: (w, p) => told(w, p, offersFor(w, p)), fits: (w, p, k, at) => unfit(w, p, k, at), ready, done, entry, next,
  hour: (w, land) => thingsOf(w, land, 'hands/heap').filter((x) => !x.holds || !loads(x.holds)).map((x) => ({ do: 'gone', id: x.id })),
  dawn(w, land) { // rest, as long as `homes` does not see to it
    if (w.rules.homes) return []; const out: Effect[] = [];
    for (const p of peopleIn(w, land)) { const s = p.plan?.steps[0]; if (s?.do !== 'sleep' || p.hunger > 0 || p.health >= 10 || p.down !== null || !s.at || still(w, p)) continue; const x = w.things[s.at]; const n = !x || x.land !== land ? 0 : x.beds ? 2 : burning(w, x) ? 1 : 0; if (n) out.push({ do: 'heal', who: p.id, n, how: { key: 'hands/rest' } }); }
    return out;
  },
};
export const offers = {};

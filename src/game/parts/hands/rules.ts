/* What anybody can do with their arms, and what they are at when nobody steers them and nobody has anything else for them. */
import {
  DAY, FEEDS, GOODS, HIGH, HOUR, MEAL, ROOM, SIZE, WIDE, YEAR,
  type Act, type Cell, type Effect, type Good, type Goods, type Kind, type LandId, type Made, type Offer, type Part, type PartEntry, type Person, type PersonId, type Plan, type Say, type Step, type Survey, type Thing, type ThingId, type Tool, type World, WORTH,
} from '../../types.ts';
import { EDIBLE, apart2, bears, bedded, borne, byHand, cellsOf, dayOf, feeds, filled, fitsIn, gridOf, headsOf, heartOf, holdsYet, hourOf, isDark, isGrown, isNear, litAt, loads, openAt, peopleIn, peopleOf, placeOf, reach, shelved, shelvesBy, shelvesOf, sideOf, stand, steered, still, stock, storesOf, tally, thingsOf, toolFits, whereIs, type Shelves } from '../../core.ts';
import { FUEL, FULL, armed, frees, full, fuelOf, goAnd, has, isCell, isLight, kindling, lacks, loses, needs, standBy, takes } from '../../having.ts';
import { forgeTakes, isComing, isGone, isLine, isRoof } from '../../building.ts';
import { offers as others } from '../../offers.ts';
import { carriedIn } from './carried.ts';
import { stonesOf } from './stones.ts';
import { LEVELS, TOOLS, bestIn, isTool, left, madeOf, quick, rankOf, wears, type Worn } from './tools.ts';
import { text } from './words.ts';

const BURNS = 4 * HOUR; // ticks of light from one wood, or from four sticks
/** How many have room at one of them. Whoever nobody steers and finds none goes on to the next; nobody is told a number. */
const CROWD = { tree: 3, bush: 3 };
const RISE = 10; // ticks between one and the next who gets up
const WOOD = 12; const FOOD = 4 * MEAL; const STICKS = 16; const STONES = 4; // what the stores are kept at: pieces, and portions of food a head
const SHARE = { food: 1 / 2, withies: 1 / 5, wood: 1 / 5, stone: 1 / 10 } as const; // and never more of one good than this much of all the room there is
const TWIGS = 4; // sticks broken off at a time
/** Days from the planting until a tree can be cut. `scripts/game/woods.mjs` says why it is this many. */
export const GROWS = 12;
const PLANTED = 1e6; // a planted tree goes by the number of its thing and this: every number of a survey is smaller
/** What is made of a stick and a stone with bare hands, by anybody: the kind of the act is the name of the tool. */
const BARE = ['axe', 'spear', 'pickaxe', 'mallet'] as const satisfies readonly Tool[]; type Bare = (typeof BARE)[number];
const TOOLED: Partial<Record<Tool, Goods>> = Object.fromEntries(BARE.map((what) => [what, { withies: 1, stone: 1 }]));
const bareOf = (kind: Kind): Bare => kind.slice(6) as Bare;
/** Which tool makes which work quicker. A bow does for a hunt, and then the spear adds nothing. */
const QUICKER: Partial<Record<string, Worn>> = { 'hands/fell': 'axe', 'hands/hunt': 'spear', 'homes/build': 'mallet', 'jobs/line': 'rod', 'iron/break': 'pickaxe', 'trade/break': 'pickaxe' };

const mineOf = (p: Person) => p.stays ?? p.town;
/** Theirs: their trip's if they are on one, else of the town they stay in, else of their own. */
const theirs = (p: Person, x: Thing): boolean => (p.trip ? x.trip === p.trip : !x.trip && x.town !== null && (x.town === mineOf(p) || x.town === p.town));
const burning = (w: World, x: Thing): boolean => !!x.light && (x.light.to < 0 || x.light.to > w.t);
const owner = (p: Person) => ({ town: mineOf(p), ...(p.trip ? { trip: p.trip } : {}) });
const say = (key: Say['key'], what?: string): Say => (what ? { key, with: { what } } : { key });
const heap = (p: Person, at: Cell, g: Goods): Effect => ({ do: 'thing', kind: 'hands/heap', land: p.land, at, more: { ...owner(p), holds: g } });
const kinds = (g: Goods): Good[] => GOODS.filter((k) => g[k]);

/* ---- what the land has, worked out once for each survey. Kept for speed only: it is the same whenever it is asked ---- */
type Tree = Survey['trees'][number];
interface Woods { trees: Survey['trees']; cells: Cell[] }
interface Kept { at: Map<Cell, Survey['trees']>; from: Map<Cell, Woods>; gap: Set<Cell> }
const kept = new WeakMap<Survey, Kept>(); const downs = new WeakMap<number[], Set<number>>(); const NONE: never[] = [];
function landOf(w: World, land: LandId): Kept {
  const s = w.lands[land].survey; let k = kept.get(s); if (k) return k; k = { at: new Map(), from: new Map(), gap: new Set(s.gap.cells) };
  for (const t of s.trees) { const l = k.at.get(t[1]); if (l) l.push(t); else k.at.set(t[1], [t]); } kept.set(s, k); return k;
}
/** The trees and the cells with bushes on one bank, the nearest first. Left out: a tall tree by the narrows, which may be wanted across them. */
function woodsBy(w: World, land: LandId, c: Cell): Woods {
  const k = landOf(w, land); let l = k.from.get(c); if (l) return l; const s = w.lands[land].survey; const side = sideOf(w, land, c); const na = s.places.narrows; let trees: Survey['trees'] | null = null; let cells: Cell[] | null = null;
  /* Each is put in order when it is first asked for. The distance goes in front of the number: so they are sorted as plain numbers, which takes half of the time. */
  l = {
    get trees() {
      if (trees) return trees; const by = new Map<number, Tree>(); const l: number[] = []; for (const t of s.trees) if (sideOf(w, land, t[1]) === side && !(t[2] && na !== undefined && apart2(t[1], na) <= 11)) { by.set(t[0], t); l.push(apart2(t[1], c) * 1e6 + t[0]); }
      return trees = Array.from(Float64Array.from(l).sort(), (n) => by.get(n % 1e6)!);
    },
    get cells() { if (cells) return cells; const { ground } = gridOf(w, land); const l: number[] = []; for (let i = 0; i < ground.length; i++) if (ground[i] === 'w' && sideOf(w, land, i) === side) l.push(apart2(i, c) * 1e6 + i); return cells = Array.from(Float64Array.from(l).sort(), (n) => n % 1e6); },
  };
  k.from.set(c, l); return l;
}
/** Trees that are down. The list only grows, so the set is brought up to its length. */
function felled(w: World, land: LandId): Set<number> { const l = w.lands[land].felled; let s = downs.get(l); if (!s) downs.set(l, s = new Set()); for (let i = s.size; i < l.length; i++) s.add(l[i]); return s; }
/** How far a planted tree is, from 0 to 1. At 1 it can be cut like any other. Nothing that is planted on dry ground grows, but what was grown there before there was any stays. */
export const grownTo = (w: World, x: Thing): number => (!x.n.old && others.trade.dry(w, x.land, x.at) ? 0 : aged(w, x));
const aged = (w: World, x: Thing): number => Math.max(0, Math.min(1, (dayOf(w.t) - Number(x.n.day)) / GROWS));
const treeOf = (x: Thing): Tree => [PLANTED + no(x.id), x.at, x.n.tall ? 1 : 0];
/** The planted ones that can be cut. */
function planted(w: World, land: LandId): Survey['trees'] { const l = thingsOf(w, land, 'hands/sapling'); return l.length ? l.filter((x) => grownTo(w, x) >= 1).map(treeOf) : NONE; }
/** A tree that still stands, by its number and its cell. */
function standing(w: World, land: LandId, at: Cell, id: number | undefined): Tree | null {
  if (id === undefined) return null; if (id > PLANTED) { const x = w.things[`x${id - PLANTED}`]; return x?.kind === 'hands/sapling' && x.land === land && x.at === at && grownTo(w, x) >= 1 ? treeOf(x) : null; }
  const t = landOf(w, land).at.get(at)?.find((x) => x[0] === id); return t && !felled(w, land).has(id) ? t : null;
}
/** Sticks come off here: in the woods, and off any bush that stands alone. */
const isBush = (w: World, land: LandId, c: Cell): boolean => gridOf(w, land).ground[c] === 'w' || !!landOf(w, land).at.get(c)?.some((t) => !t[2] && !felled(w, land).has(t[0]));
/** The one they stand in, else one a step away. */
const ROUND = [0, 1, -1, WIDE, -WIDE, WIDE + 1, WIDE - 1, 1 - WIDE, -WIDE - 1];
const bushAt = (w: World, land: LandId, c: Cell): Cell | null => { for (const d of ROUND) { const x = c + d; if (x >= 0 && x < WIDE * HIGH && apart2(x, c) <= 2 && isBush(w, land, x) && sideOf(w, land, x) === sideOf(w, land, c)) return x; } return null; };
/** The nearest one somebody can walk into, within 24 cells and not on the boar's ground. */
function bushNear(w: World, p: Person): Cell | null {
  const c = placeOf(w, p); const side = sideOf(w, p.land, c); const u = c % WIDE; const v = Math.floor(c / WIDE); let best: Cell | null = null; let k = 577;
  for (let r = 0; r <= 24 && r * r < k; r++) for (let dv = -r; dv <= r; dv++) for (let du = -r; du <= r; du += Math.abs(dv) === r || !r ? 1 : 2 * r) { const d = du * du + dv * dv; if (d >= k || u + du < 0 || u + du >= WIDE || v + dv < 0 || v + dv >= HIGH) continue; const x = (v + dv) * WIDE + u + du; if (isBush(w, p.land, x) && openAt(w, p.land, x) && sideOf(w, p.land, x) === side && !others.boar.minds(w, p.land, x) && reach(w, p.land, c, x)) { best = x; k = d; } }
  return best;
}
function treeBy(w: World, land: LandId, c: Cell): Tree | null {
  const { at } = landOf(w, land); const gone = felled(w, land); const side = sideOf(w, land, c); let best: Tree | null = null; const u = c % WIDE; const v = Math.floor(c / WIDE);
  const look = (t: Tree, x: Cell): void => { if (sideOf(w, land, x) === side && (!best || apart2(x, c) < apart2(best[1], c) || (apart2(x, c) === apart2(best[1], c) && t[0] < best[0]))) best = t; };
  for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) {
    if (du * du + dv * dv > 5 || u + du < 0 || u + du >= WIDE || v + dv < 0 || v + dv >= HIGH) continue; const x = c + dv * WIDE + du;
    for (const t of at.get(x) ?? NONE) if (!gone.has(t[0])) look(t, x);
  }
  for (const t of planted(w, land)) if (apart2(t[1], c) <= 5) look(t, t[1]); return best;
}

/* ---- to hand ---- */
/** Whose loads count for making something out of a lot: their arms, what they pull, and stores, heaps and standing carts of theirs or of nobody's within 5 cells. */
function toHand(w: World, p: Person, c = placeOf(w, p)): [id: ThingId | PersonId, g: Goods][] {
  const side = sideOf(w, p.land, c); const out: [ThingId | PersonId, Goods][] = [[p.id, p.load]];
  if (p.pulls && w.things[p.pulls]?.holds) out.push([p.pulls, w.things[p.pulls].holds!]);
  for (const x of thingsOf(w, p.land)) if (x.holds && !x.puller && (x.kind === 'life/store' || x.kind === 'hands/heap' || x.pull) && (theirs(p, x) || (!x.town && !x.trip)) && apart2(x.at, c) <= 25 && sideOf(w, p.land, x.at) === side && !others.trade.onTrip(w, x)) out.push([x.id, x.holds]);
  return out;
}
const sum = (l: [unknown, Goods][], what: Good): number => { let n = 0; for (const [, g] of l) n += g[what] ?? 0; return n; };
function pay(l: [ThingId | PersonId, Goods][], what: Good, n: number): Effect[] { const out: Effect[] = []; for (const [at, g] of l) { const k = Math.min(n, g[what] ?? 0); if (k > 0) { out.push({ do: 'goods', at, what, n: -k }); n -= k; } } return out; }
/** What is in the hand and cannot stay there: a tool goes on the belt, a torch goes out, and anything else lies down beside them. */
const laidDown = (w: World, p: Person): Effect[] => (!p.hand || p.hand === 'torch' ? [] : isTool(p.hand) ? [{ do: 'person', who: p.id, set: { belt: [...(p.belt ?? []).filter((x) => x !== p.hand), p.hand] } }] : [{ do: 'thing', kind: 'hands/lying', land: p.land, at: placeOf(w, p), more: { n: { what: p.hand } } }]);
/** What is left of a tool that lies in a store or on the ground, or nothing when it is of stone and new. */
const worn = (what: Tool, m: { level?: unknown; left?: unknown }): Omit<Made, 'what'> | undefined => { const n = Number(m.left); const level = rankOf(m.level); return what === 'bow' || !(n > 0) || (level === 1 && n >= LEVELS[what][1].uses) ? undefined : { level, left: n }; };
/** Out of a store into a hand that is free, or on the belt. */
function outOf(w: World, p: Person, x: Thing, i: number): Effect[] {
  const m = x.tools?.[i]; if (!m || !(has(p, m.what) ? betterIn(p, x, m.what) : true)) return []; const out: Effect = { do: 'tool', at: x.id, take: i }; if (!has(p, m.what)) return [out, takes(p, m.what, worn(m.what, m))];
  const own = p.hand === m.what; return [out, { do: 'tool', at: x.id, put: madeOf(p, m.what) }, { do: 'person', who: p.id, set: { ...(own ? { hand: m.what } : {}), kit: { ...p.kit, [m.what]: { level: m.level, left: m.left } } } }]; // theirs lies there for others
}
/** Does a better one of what they have lie there? */
const betterIn = (p: Person, x: Thing, what: Tool): boolean => { const i = bestIn(x, what); const m = i < 0 ? null : x.tools![i]; return !!m && what !== 'bow' && m.level > (left(p, what)?.level ?? 0); };
const into = (p: Person, x: Thing, what: Tool): Effect[] => (has(p, what) && toolFits(x) ? [{ do: 'tool', at: x.id, put: madeOf(p, what) }, loses(p, what)] : []);

/* ---- a new fire ---- */
/** Ground a fire can burn on: open, and not in the shallows. */
const dry = (w: World, land: LandId, c: Cell): boolean => openAt(w, land, c) > 0 && !':='.includes(gridOf(w, land).ground[c]);
/** Where a house is being built people stand round it: no fire within 4 cells. */
const bySite = (x: Thing, c: Cell): boolean => isComing(x) && apart2(x.at, c) <= 16;
/** Before somebody's feet as the page shows them: lower right, lower left, below; else beside them; behind them last. All near enough to feed it from here. */
const HEARTH = [[1, 1], [-1, 1], [0, 2], [2, 0], [-2, 0], [0, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [0, -2], [0, -1]] as const;
/** Where a fire lit from `c` burns: the first of these on which no thing lies, no tree stands and nobody has stopped. If there is none, under their own feet. */
function hearth(w: World, land: LandId, c: Cell): Cell {
  const u = c % WIDE; const v = Math.floor(c / WIDE); const side = sideOf(w, land, c); const good = (du: number, dv: number): boolean => u + du >= 0 && u + du < WIDE && v + dv >= 0 && v + dv < HIGH && dry(w, land, c + dv * WIDE + du);
  const full = new Set<Cell>(); for (const x of thingsOf(w, land)) if (!x.puller && !isGone(x) && apart2(x.at, c) <= 16) { full.add(x.at); if (x.door !== undefined) full.add(x.door); }
  for (const p of peopleIn(w, land)) if (p.squad || (p.plan?.steps[0]?.do !== 'go' && !p.mask)) { const x = placeOf(w, p); if (apart2(x, c) <= 4) full.add(x); }
  const { at } = landOf(w, land); const gone = felled(w, land); const near = thingsOf(w, land, 'hands/fire'); const sites = thingsOf(w, land, 'homes/site'); for (const x of thingsOf(w, land)) if (isLine(x)) for (const q of cellsOf(x)) full.add(q);
  for (const [du, dv] of HEARTH) {
    const x = c + dv * WIDE + du; if (!good(du, dv) || (Math.abs(du) === 2 || Math.abs(dv) === 2 ? !good(du / 2, dv / 2) : !good(du, 0) && !good(0, dv))) continue;
    if (!full.has(x) && sideOf(w, land, x) === side && !at.get(x)?.some((t) => !gone.has(t[0])) && !near.some((y) => apart2(y.at, x) <= 9) && !sites.some((y) => bySite(y, x))) return x;
  }
  return c;
}

/* ---- on a spot that was picked ---- */
/** Why a fire or a young tree cannot go there, or null. `here`: the spot is their own choice of the ground before them, and was looked at already. */
function unfit(w: World, p: Person, k: Kind, at: Cell, here = false): Say | null {
  const { land } = p; if (!isCell(at)) return say('hands/no-room'); const things = thingsOf(w, land); const taken = (): boolean => things.some((x) => !x.puller && x.kind !== 'hands/path' && !isGone(x) && (x.at === at || x.door === at)) || !!landOf(w, land).at.get(at)?.some((t) => !felled(w, land).has(t[0]));
  if (things.some((x) => isLine(x) && cellsOf(x).includes(at))) return say('hands/in-the-way');
  if (k === 'hands/fire') { if (!dry(w, land, at)) return say('hands/no-room'); if (things.some((x) => x.kind === 'hands/fire' && apart2(x.at, at) <= 9)) return say('hands/fire-near'); if (things.some((x) => bySite(x, at))) return say('hands/site-near'); if (!here && taken()) return say('hands/in-the-way'); return standBy(w, p, at, here) === null ? say('hands/no-path') : null; }
  if (k !== 'hands/plant' || !openAt(w, land, at) || !'.w'.includes(gridOf(w, land).ground[at])) return say('hands/no-room'); if (things.some((x) => x.way?.cells.includes(at) || (x.kind === 'hands/sapling' && apart2(x.at, at) <= 2) || (bySite(x, at) && apart2(x.at, at) <= 5)) || taken()) return say('hands/in-the-way');
  return standBy(w, p, at, true) === null ? say('hands/no-path') : null;
}

/* ---- what can be done from here ---- */
/** How much of it the core's `take` will let them have. */
const fits = (w: World, p: Person, what: Good, x: Thing): number => { const c = p.pulls ? w.things[p.pulls] : null; return holdsYet(w, p, what) + (c && c !== x ? fitsIn(c, what) : 0); };
const NEXT = 9; // squares of cells: so far off they reach a pile, a store or a fire, one step more than what stands right beside them
function offersFor(w: World, p: Person): Offer[] {
  if (p.down !== null) return []; const land = p.land; const c = placeOf(w, p); const side = sideOf(w, land, c); const letter = gridOf(w, land).ground[c]; const grown = isGrown(w, p); const out: Offer[] = [];
  const by: [x: Thing, d: number][] = []; for (const x of thingsOf(w, land)) { const at = whereIs(w, x); const d = apart2(at, c); if (d <= 16 && sideOf(w, land, at) === side) by.push([x, d]); }
  const add = (act: Omit<Act, 'kind'> & { kind: Kind }, rank: number, more: Partial<Offer> = {}) => { out.push({ act, say: say(act.kind), ...more, rank: more.whyNot ? 9 : rank }); };
  const give = (k: Kind, on: Act['on'], d: unknown, rank: number, s: Say = say(k), more: Partial<Offer> = {}) => out.push({ act: { kind: k, on, need: 0 }, say: s, give: { k, d }, ...more, rank });
  const holds = (what: Good): Partial<Offer> => (holdsYet(w, p, what) > 0 ? {} : { whyNot: FULL });

  /* with the hands alone */
  if (letter === 'w' && !others.trade.dry(w, land, c)) add({ kind: 'hands/forage', on: c, need: 1800, own: 1, trade: 'forager' }, 6, { is: 'pick', ...holds('food') }); const twigs = bushAt(w, land, c); if (twigs !== null && (letter === 'w' || holdsYet(w, p, 'withies') > 0)) /* beside a lone bush a gray button would only be in the way */ add({ kind: 'hands/break', on: twigs, need: 160, own: 1 }, 6, holds('withies'));
  let stone: Cell | null = null; for (const x of stonesOf(w, land)) if (apart2(x, c) <= 5 && sideOf(w, land, x) === side && (stone === null || apart2(x, c) < apart2(stone, c))) stone = x; if (stone !== null) add({ kind: 'hands/stone', on: stone, need: 60, own: 1 }, 6, holds('stone'));
  for (const [x, d] of by) if (d <= NEXT && x.holds && x.kind !== 'homes/site' && x.id !== p.pulls && !(x.puller && x.puller !== p.id)) for (const g of GOODS) { const n = Math.min(x.holds[g] ?? 0, fits(w, p, g, x)); if (n > 0) give('hands/lift', x.id, { at: x.id, what: g, n }, x.kind !== 'hands/heap' ? 7 : !!FEEDS[g] && others.boar.eats(w, land, x.at) ? 9 : g === 'seed' ? 7 : 3, x.kind === 'life/store' || x.kind === 'trade/pile' ? { key: x.n.basket ? 'hands/lift-basket' : x.kind === 'life/store' ? 'hands/lift-store' : 'hands/lift-pile', with: { what: g, n, all: x.holds[g]! } } : say(x.pull ? 'hands/lift-cart' : 'hands/lift', g), { is: 'lift' }); }
  if (p.pulls) { const x = w.things[p.pulls]; if (x?.holds) for (const g of GOODS) { const n = Math.min(x.holds[g] ?? 0, fits(w, p, g, x)); if (n > 0) give('hands/lift', x.id, { at: x.id, what: g, n }, 7, say('hands/lift-cart', g), { is: 'lift' }); } }
  const store = others.life.storeOf(w, p.id); const cart = p.pulls ? w.things[p.pulls] : null;
  for (const [x, d] of by) {
    if (d > NEXT || x.id === p.pulls || x.puller) continue;
    if (x.kind === 'homes/forge') { for (const g of ['iron', 'wood'] as const) { const n = Math.min((p.load[g] ?? 0) + (cart?.holds?.[g] ?? 0), forgeTakes(x, g)); if (n > 0) give('hands/put', x.id, { at: x.id, what: g, n }, 2, say('hands/put-forge', g), { is: 'put', uses: g }); } for (const what of TOOLS) { const i = bestIn(x, what); if (i >= 0 && (!has(p, what) || betterIn(p, x, what))) give('hands/tool-take', x.id, { at: x.id, i }, 3, say('hands/tool-take', what)); } continue; }
    const own = x.id === store || theirs(p, x); const place = x.kind === 'life/store' || x.kind === 'trade/pile'; if (x.id !== store && !(own && x.pull) && !(place && (own || x.town !== null))) continue; // into the stores and the pile of any town, as a gift
    for (const g of GOODS) { const n = Math.min((p.load[g] ?? 0) + (cart?.holds?.[g] ?? 0), fitsIn(x, g)); if (n > 0) give('hands/put', x.id, { at: x.id, what: g, n }, 3, say(x.kind === 'life/store' ? (x.n.basket ? 'hands/put-basket' : 'hands/put-store') : x.kind === 'trade/pile' ? 'hands/put-pile' : x.pull ? 'hands/put-cart' : 'hands/put', g), { is: 'put', uses: g }); }
    for (const what of TOOLS) { if (has(p, what)) { if (toolFits(x)) give('hands/tool-put', x.id, { at: x.id, what }, 8, say('hands/tool-put', what)); if (own && betterIn(p, x, what)) give('hands/tool-take', x.id, { at: x.id, i: bestIn(x, what) }, 7, say('hands/tool-swap', what)); } else if (own) { const i = bestIn(x, what); if (i >= 0) give('hands/tool-take', x.id, { at: x.id, i }, 7, say('hands/tool-take', what)); } }
  }
  for (const g of kinds(p.load).sort((a, b) => p.load[b]! * SIZE[b] - p.load[a]! * SIZE[a])) give('hands/put', c, { at: null, what: g, n: p.load[g] }, 10, say('hands/lay', g), { is: 'lay' }); // what frees most room first
  if (isDark(w.t) && !w.rules.homes) {
    const bed = by.filter(([x, d]) => d <= 9 && (x.beds || (x.kind === 'hands/fire' && burning(w, x)))).sort((a, b) => Number(!!b[0].beds) - Number(!!a[0].beds) || a[1] - b[1] || no(a[0].id) - no(b[0].id))[0]?.[0];
    if (bed) give('hands/rest', bed.id, { at: bed.id }, 4, say('hands/rest'), { is: 'sleep' }); else if (bedded(w, land, c) === c) give('hands/rest', c, { at: null }, 8, say('hands/rest-out'));
  }
  if (!grown) return out;

  /* what takes somebody grown */
  const free: Partial<Offer> = full(w, p) ? { whyNot: FULL } : {}; // what a tool is used for
  const tree = treeBy(w, land, c); if (tree) add({ kind: 'hands/fell', on: tree[1], need: 120, data: tree[0], trade: 'builder', worth: WORTH.tree }, 5, has(p, 'axe') ? free : { whyNot: say('hands/needs-axe') });
  const fires = by.filter(([x]) => x.kind === 'hands/fire'); const { cost: fuel, no: none } = kindling(w, p); const lit: Partial<Offer> = { cost: fuel, ...(none ? { whyNot: none } : {}) };
  add({ kind: 'hands/fire', on: hearth(w, land, c), need: 60, own: 1, data: 1 }, isDark(w.t) ? 4 : 8, { ...lit, is: 'light', make: 'spot', give: { k: 'hands/fire', d: {} } });
  for (const [x, d] of fires) if (d <= 4) { if (low(w, x)) add({ kind: 'hands/relight', on: x.id, need: 20 }, 3, { ...lit, is: 'light', ...(burning(w, x) ? { say: say('hands/stoke') } : {}) }); if (p.by) add({ kind: 'hands/fire-away', on: x.id, need: 60 }, 40); }
  if (p.load.meat) { const f = fires.find(([x, d]) => d <= NEXT && burning(w, x))?.[0]; add({ kind: 'hands/cook', on: f?.id ?? c, need: 100, own: 1 }, 2, f ? { uses: 'meat' } /* before it is put away raw */ : { whyNot: say('hands/needs-fire') }); }
  if (clearable(w, land, c)) add({ kind: 'hands/clear', on: w.lands[land].survey.gap.cells[0], need: 1200, trade: 'builder' }, thingsOf(w, land).some((x) => x.pull) ? 6 : 30, free); // for carts alone: without one it is the last thing to do
  for (const what of BARE) if (!has(p, what)) { const cost = TOOLED[what]!; const lack = lacks(w, p, cost); add({ kind: `hands/${what}`, on: c, need: 160, own: 1, trade: 'smith', worth: WORTH.tool }, 9, { make: 'hands', cost, ...(lack ? { whyNot: lack } : {}) }); }
  { const lack = lacks(w, p, { seed: 1 }); add({ kind: 'hands/plant', on: c, need: 100, own: 1, trade: 'forager', worth: WORTH.planted }, 9, { make: 'spot', give: { k: 'hands/plant', d: {} }, cost: { seed: 1 }, ...(lack ? { whyNot: lack } : {}) }); }
  if (p.hand !== 'sack' && p.back !== 'pack') add({ kind: 'hands/sack', on: c, need: 300, own: 1 }, 9, { make: 'hands', ...(p.hand === 'torch' ? { say: say('hands/sack-out') } : {}), ...(p.pulls ? { whyNot: say('hands/let-go') } : letter !== '.' ? { whyNot: say('hands/no-grass') } : {}) }); // that the torch goes out is said before it is chosen
  if (p.back !== 'pack') add({ kind: 'hands/pack', on: c, need: 600, own: 1 }, 6, { make: 'hands', ...(p.back === 'yoke' ? { say: say('hands/pack-yoke') } : {}), cost: { hide: 2 }, ...(sum(toHand(w, p), 'hide') >= 2 ? {} : { whyNot: needs('hide', 2) }) });
  for (const [x, d] of by) if (d <= 4 && x.pull && !x.puller && !p.pulls) give('hands/hitch', x.id, { at: x.id }, 4);
  if (p.pulls) give('hands/unhitch', p.pulls, {}, 4);
  for (const [x, d] of by) if (d <= 4 && x.kind === 'hands/lying' && (isTool(x.n.what) ? !has(p, x.n.what) : x.n.what !== p.hand && p.back !== 'pack')) give('hands/take-up', x.id, { at: x.id }, 6, say(p.hand === 'torch' && !isTool(x.n.what) ? 'hands/take-up-out' : 'hands/take-up', String(x.n.what)));
  return out;
}
/** The same offers with what others know of them: what a charge costs on the boar's ground, and that water stands well in its barrel. */
function told(w: World, p: Person, l: Offer[]): Offer[] {
  const c = placeOf(w, p); let his: boolean | null = null;
  return l.map((o) => {
    const k = o.act.kind; if (k === 'hands/lift') return w.things[o.act.on as ThingId]?.kind === 'homes/barrel' ? { ...o, rank: 9 } : o;
    if (k !== 'hands/forage' && k !== 'hands/break' && k !== 'hands/fell') return o; his ??= others.boar.minds(w, p.land, c); const n = his ? others.boar.price(w, p.id, c, o.act.need) : 0; return n ? { ...o, hurts: 1, say: { key: `${k}-his`, with: { n } } } : o;
  });
}
const no = (id: string): number => Number(id.slice(1));
const low = (w: World, x: Thing): boolean => !!x.light && x.light.to >= 0 && x.light.to - w.t < HOUR;
const clearable = (w: World, land: LandId, c: Cell): boolean => { const { gap } = w.lands[land].survey; return gap.kind !== 'shallows' && gap.cells.some((x) => apart2(x, c) <= 11 && sideOf(w, land, x) === sideOf(w, land, c)) && !thingsOf(w, land, 'hands/path').length; };
/** How many are at one kind of work, or on their way to it, on each cell. `but`: leave them out. */
function atWork(w: World, land: LandId, kind: Kind, but: Person): { get(c: Cell): number | undefined } {
  const all = tally(w, land, 'hands', outAt); const own = outAt(but); return { get: (c) => { const k = `${kind}|${c}`; const n = all.get(k); return n === undefined ? n : n - (own === k ? 1 : 0); } };
}
const outAt = (p: Person): string | undefined => { if (p.plan) for (const s of p.plan.steps) if (s.do === 'act') return typeof s.act.on === 'number' ? `${s.act.kind}|${s.act.on}` : undefined; return undefined; };

/* ---- the work is done ---- */
/** A tool for a store, of a stick and a stone that they get themselves, out on the land. Null: there is no way to it. */
function craft(w: World, p: Person, tool: Tool): Step[] | null {
  const cost = TOOLED[tool]; if (!cost || !isGrown(w, p) || space(w, p) < SIZE.withies + SIZE.stone) return null; const h = hereOf(w, p); const bush = bushBy(w, p, h, 'hands/break'); if (bush === null) return null; const stone = stoneBy(w, p, h, bush); if (stone === null) return null;
  return [{ do: 'go', to: bush }, { do: 'act', act: BREAK(bush) }, { do: 'go', to: stone }, { do: 'act', act: PICK(stone) }, { do: 'act', act: { kind: `hands/${tool as Bare}`, on: stone, need: 160, own: 1, trade: 'smith', worth: WORTH.tool } }];
}
/** The best of a kind that lies in a store, if it is better than what they have. 0: nothing for them. */
const offersBetter = (p: Person, x: Thing, tool: Tool): number => { const i = bestIn(x, tool); return i < 0 ? 0 : !has(p, tool) || betterIn(p, x, tool) ? x.tools![i].level : 0; };
const swaps = (x: Thing, tool: Tool): Step => ({ do: 'act', act: { kind: 'hands/tool-take', on: x.id, need: 10, own: 1, data: TOOLS.indexOf(tool) } }); const stows = (x: Thing, tool: Tool): Step => ({ do: 'act', act: { kind: 'hands/tool-put', on: x.id, need: 10, own: 1, data: TOOLS.indexOf(tool) } });
const enough = (g: Goods, cost: Goods): boolean => GOODS.every((k) => (g[k] ?? 0) >= (cost[k] ?? 0));
function ready(w: World, p: Person, act: Act): boolean {
  switch (act.kind) {
    case 'hands/forage': return holdsYet(w, p, 'food') > 0 && !others.trade.dry(w, p.land, placeOf(w, p));
    case 'hands/break': return holdsYet(w, p, 'withies') > 0;
    case 'hands/stone': return holdsYet(w, p, 'stone') > 0;
    case 'hands/fire': case 'hands/relight': return !!fuelOf(p.load);
    case 'hands/axe': case 'hands/spear': case 'hands/pickaxe': case 'hands/mallet': return enough(p.load, TOOLED[bareOf(act.kind)]!);
    case 'hands/plant': return !!p.load.seed;
    case 'hands/hunt': return armed(p) && (!p.by || !full(w, p));
    case 'hands/fell': return has(p, 'axe') && !full(w, p);
    case 'hands/clear': return !full(w, p);
    case 'hands/pack': return sum(toHand(w, p), 'hide') >= 2;
  }
  return true;
}
function done(w: World, p: Person, act: Act): Effect[] {
  const land = p.land; const c = placeOf(w, p); const letter = gridOf(w, land).ground[c]; const close = (x: Cell, d: number) => apart2(x, c) <= d && sideOf(w, land, x) === sideOf(w, land, c); const x = typeof act.on === 'string' ? w.things[act.on] : null; const near = !!x && x.land === land && byHand(w, p, whereIs(w, x), c);
  switch (act.kind) {
    case 'hands/fell': {
      const t = typeof act.on === 'number' ? standing(w, land, act.on, act.data) : null; if (!t || !has(p, 'axe') || !close(t[1], 5)) return []; const wood = t[2] ? 4 : 2; const pocket = holdsYet(w, p, 'seed') > 0; // with full pockets it stays with the wood
      const far = p.plan?.steps.some((s) => s.do === 'put') && !isNear(w, land) && holdsYet(w, p, 'wood') >= 2; const lies: Goods = { ...(wood > (far ? 2 : 0) ? { wood: wood - (far ? 2 : 0) } : {}), ...(pocket ? {} : { seed: 1 }) };
      return [t[0] > PLANTED ? { do: 'gone', id: `x${t[0] - PLANTED}` } : { do: 'fell', land, tree: t[0] }, ...(pocket ? [{ do: 'goods', at: p.id, what: 'seed', n: 1 } as const] : []), ...(far ? [{ do: 'goods', at: p.id, what: 'wood', n: 2 } as const] : []), ...(loads(lies) ? [heap(p, c, lies)] : []), ...wears(w, p, 'axe')];
    }
    case 'hands/forage': return letter === 'w' && !others.trade.dry(w, land, c) ? [{ do: 'goods', at: p.id, what: 'food', n: 1 }] : [];
    case 'hands/break': { const n = Math.min(TWIGS, holdsYet(w, p, 'withies')); return typeof act.on === 'number' && close(act.on, 2) && isBush(w, land, act.on) && n > 0 ? [{ do: 'goods', at: p.id, what: 'withies', n }] : []; }
    case 'hands/stone': return typeof act.on === 'number' && close(act.on, 11) && stonesOf(w, land).includes(act.on) && holdsYet(w, p, 'stone') > 0 ? [{ do: 'goods', at: p.id, what: 'stone', n: 1 }] : [];
    case 'hands/fire': { // `data` 1: somebody steered wanted it. Any other is for the night, and gone in the morning
      const cost = fuelOf(p.load); if (!cost || typeof act.on !== 'number' || !close(act.on, 4) || !dry(w, land, act.on) || thingsOf(w, land, 'hands/fire').some((y) => apart2(y.at, act.on as Cell) <= 9)) return [];
      return [{ do: 'pay', at: p.id, cost, then: [fire(w, land, act.on, owner(p), p.id, !p.by && act.data !== 1)] }];
    }
    case 'hands/relight': { const cost = fuelOf(p.load); return !cost || !near || x!.kind !== 'hands/fire' || !low(w, x!) ? [] : [{ do: 'pay', at: p.id, cost, then: [{ do: 'burn', id: x!.id, ticks: BURNS }, { do: 'set', id: x!.id, set: { n: { by: no(p.id), ...(p.by && x!.n.night ? { night: 0 } : {}) } } }] }]; } // one that a player feeds is theirs, and stays
    case 'hands/fire-away': return near && x!.kind === 'hands/fire' ? others.homes.comesDown(w, x!) : []; // half of the sticks come back, as from anything that is taken away
    case 'hands/cook': { const n = p.load.meat ?? 0; return n && near && x!.kind === 'hands/fire' && burning(w, x!) ? [{ do: 'pay', at: p.id, cost: { meat: n }, then: [{ do: 'goods', at: p.id, what: 'roast', n }] }] : []; }
    case 'hands/clear': { const { gap } = w.lands[land].survey; return clearable(w, land, c) ? [{ do: 'thing', kind: 'hands/path', land, at: gap.cells[0], more: { way: { cells: gap.cells, pace: 100, cart: 1, beast: 1 } } }] : []; }
    case 'hands/axe': case 'hands/spear': case 'hands/pickaxe': case 'hands/mallet': { const what = bareOf(act.kind); return has(p, what) ? [] : [{ do: 'pay', at: p.id, cost: TOOLED[what]!, then: [takes(p, what)] }]; }
    case 'hands/tool-take': { const what = TOOLS[act.data ?? -1]; return near && what ? outOf(w, p, x!, bestIn(x!, what)) : []; }
    case 'hands/tool-put': { const what = TOOLS[act.data ?? -1]; return near && what && (x!.kind === 'life/store' || x!.pull) ? into(p, x!, what) : []; }
    case 'hands/plant': return typeof act.on !== 'number' || !close(act.on, 4) || unfit(w, p, 'hands/plant', act.on) ? [] : [{ do: 'pay', at: p.id, cost: { seed: 1 }, then: [{ do: 'thing', kind: 'hands/sapling', land, at: act.on, more: { ...owner(p), n: { day: dayOf(w.t) } } }] }];
    case 'hands/hunt': return others.deer.hunt(w, p, act);
    case 'hands/sack': return letter !== '.' || p.hand === 'sack' || p.back === 'pack' || p.pulls ? [] : [...laidDown(w, p), { do: 'person', who: p.id, set: { hand: 'sack' } }];
    case 'hands/pack': { const l = toHand(w, p); return p.back === 'pack' || sum(l, 'hide') < 2 ? [] : [...pay(l, 'hide', 2), { do: 'person', who: p.id, set: { back: 'pack' } }]; }
    case 'hands/down': { // on the ground, until what they still have takes no more room than `data` pieces of wood: what can be eaten is kept longest
      const g: Goods = {}; let over = act.data ? borne(p.load) - act.data : 1e9; for (const k of [...GOODS.filter((y) => !EDIBLE.includes(y)), ...EDIBLE]) { const m = Math.min(Math.ceil(over / SIZE[k]), p.load[k] ?? 0); if (m > 0) { g[k] = m; over -= m * SIZE[k]; } }
      return loads(g) ? [...kinds(g).map((what) => ({ do: 'goods', at: p.id, what, n: -g[what]! }) as const), heap(p, c, g)] : [];
    }
  }
  return [];
}
/** What still fits on them, in pieces of wood. */
const space = (w: World, p: Person): number => Math.max(0, bears(w, p) - borne(p.load));
const roomy = (w: World, p: Person, what: Good): number => holdsYet(w, p, what);

/* ---- what a button sends ---- */
function entry(w: World, e: PartEntry & { by: string }): Effect[] {
  if (e.k === 'hands/sound') { const x = e.by === 'u0' && typeof e.d === 'string' && Object.hasOwn(w.things, e.d) ? w.things[e.d as ThingId] : null; return x?.kind === 'hands/cart' && x.n.grade === 'rough' ? [{ do: 'set', id: x.id, set: { room: ROOM.cart, n: { grade: 'sound' } } }] : []; } // somebody has mended it
  if (e.k === 'hands/lay') { const p = e.by === 'u0' && typeof e.d === 'string' && Object.hasOwn(w.people, e.d) ? w.people[e.d as PersonId] : null; const l = p ? laidDown(w, p) : []; return p && l.length ? [...l, { do: 'person', who: p.id, set: { hand: null } }] : []; }
  const p = steered(w).find((q) => q.by === e.by); const d = e.d as { at?: ThingId | null; what?: Good; n?: number; i?: number } | null; if (!p || p.down !== null || !d || typeof d !== 'object') return [];
  if (e.k === 'hands/fire' || e.k === 'hands/plant') { // on the spot that was picked, else on the ground before them
    const x = offersFor(w, p).find((y) => y.give?.k === e.k && !y.whyNot); const here = d.at === undefined; const at = here ? x?.act.on : d.at; if (!x || !isCell(at) || unfit(w, p, e.k, at, here)) return [];
    return [{ do: 'plan', who: p.id, plan: { from: 'hands', why: x.say, steps: goAnd(w, p, standBy(w, p, at, here || e.k === 'hands/plant')!, { ...x.act, on: at }), gone: 0, start: placeOf(w, p) } }];
  }
  const o = offersFor(w, p).find((x) => { const g = x.give; if (g?.k !== e.k) return false; const y = g.d as { at?: ThingId | null; what?: Good; i?: number }; return y.at === d.at && y.what === d.what && y.i === d.i; }); if (!o) return [];
  const c = placeOf(w, p); const plan = (step: Step): Effect[] => [{ do: 'plan', who: p.id, plan: { from: 'hands', why: o.say, steps: [step], gone: 0, start: c } }];
  switch (e.k) {
    case 'hands/lift': case 'hands/put': {
      const most = (o.give!.d as { n: number }).n; if (!Number.isInteger(d.n) || d.n! < 1) return []; const n = Math.min(d.n!, most); const what = d.what!;
      if (d.at) return plan({ do: e.k === 'hands/lift' ? 'take' : 'put', at: d.at, what, n });
      const old = thingsOf(w, p.land, 'hands/heap').find((x) => !x.town && !x.trip && x.at === c); // on what they have put there before
      return [{ do: 'goods', at: p.id, what, n: -n }, old ? { do: 'goods', at: old.id, what, n } : { do: 'thing', kind: 'hands/heap', land: p.land, at: c, more: { town: null, holds: { [what]: n } } }];
    }
    case 'hands/tool-put': return into(p, w.things[d.at!], d.what as unknown as Tool);
    case 'hands/tool-take': return outOf(w, p, w.things[d.at!], d.i!);
    case 'hands/hitch': return plan({ do: 'hitch', at: d.at! });
    case 'hands/unhitch': return plan({ do: 'unhitch' });
    case 'hands/rest': return plan({ do: 'sleep', at: d.at ?? null });
    case 'hands/take-up': { const x = w.things[d.at!]; return [{ do: 'gone', id: x.id }, ...(isTool(x.n.what) ? [takes(p, x.n.what, worn(x.n.what, x.tools?.[0] ?? x.n))] : [...laidDown(w, p), { do: 'person', who: p.id, set: { hand: x.n.what as Person['hand'] } } as const])]; }
  }
  return [];
}

/* ---- by themselves: what is left to do when no other part has anything ---- */
/** Two cells round a fire, a place for each by their number. */
const RING = [[2, 0], [2, 2], [0, 2], [-2, 2], [-2, 0], [-2, -2], [0, -2], [2, -2]] as const;
function beside(w: World, p: Person, at: Cell): Cell {
  const fires = thingsOf(w, p.land, 'hands/fire'); for (const far of [2, 1]) for (let k = 0; k < 8; k++) { const [du, dv] = RING[(no(p.id) + k) % 8]; const u = (at % WIDE) + (du * far) / 2; const v = Math.floor(at / WIDE) + (dv * far) / 2; const c = v * WIDE + u; if (u >= 0 && u < WIDE && v >= 0 && v < HIGH && openAt(w, p.land, c) && sideOf(w, p.land, c) === sideOf(w, p.land, at) && !fires.some((x) => x.at === c)) return c; }
  return stand(w, p.land, at); // nowhere else is there ground to stand on
}
const usable = (w: World, land: LandId, from: Cell, to: Cell): boolean => sideOf(w, land, from) === sideOf(w, land, to) && reach(w, land, from, to);
/** Has their town, with what the others already have in the arms or are out for, as much as it wants of a good in pieces, or of food in portions? Two people never go for the same. It stops counting where that is reached. */
function covered(w: World, p: Person, what: 'wood' | 'withies' | 'stone' | 'meals', want: number): boolean {
  if (want <= 0) return true; const c = carriedIn(w, p.land); const me = c.at.get(p)!; return (c.sum.get(mineOf(p))?.[what] ?? 0) - (me.town === mineOf(p) ? me[what] : 0) >= want;
}
/** The fire beside a spot. */
function fireOf(w: World, p: Person, at: Cell): Thing | null { let best: Thing | null = null; for (const x of thingsOf(w, p.land, 'hands/fire')) if (apart2(x.at, at) <= 36 && sideOf(w, p.land, x.at) === sideOf(w, p.land, at) && (!best || apart2(x.at, at) < apart2(best.at, at))) best = x; return best; }

/** Where somebody is and what is theirs there. `ours`: before the first two have met each keeps to the side where they began, out of the little obstacle, and well back from the middle: working there side by side they would have met by accident.
 * `mid`: what they stay about, the middle of their camp or where they began; their own cell when it is out of reach. `stores`: those on this bank; `shelf`: the same as one; `across`: there are some, but only over the river. */
interface Here { c: Cell; own: boolean; ours: (x: Cell) => boolean; mid: Cell; about: boolean; stores: readonly Thing[]; shelf: Shelves; across: Thing | null }
function hereOf(w: World, p: Person): Here {
  const { land } = p; const c = placeOf(w, p); const starts = others.life.starts(w, p.id); const gap = starts && landOf(w, land).gap; const wide = starts ? apart2(starts[0], starts[1]) : 0;
  const ours = (x: Cell): boolean => { if (!starts) return true; const d = apart2(x, starts[1]) - apart2(x, starts[0]); return d > 0 && d * d > 11 * wide && !gap!.has(x); }; // over 1.6 cells from the line between their halves
  const t = w.towns[mineOf(p)]; const here = t?.land === land; let shelf = here ? shelvesBy(w, t.id, c) : NOTHING; if (starts && shelf.all.length) shelf = shelved(shelf.all.filter((x) => ours(x.at))); const stores = shelf.all;
  const heart = starts ? starts[0] : t?.land === land ? heartOf(w, t) : c; const about = usable(w, land, c, heart); return { c, own: !!starts, ours, mid: about ? heart : c, about, stores, shelf, across: stores.length || !here ? null : storesOf(w, t.id).find((x) => ours(x.at) && reach(w, land, c, x.at)) ?? null };
}
const STOWS: readonly Good[] = [...EDIBLE, ...GOODS.filter((g) => !EDIBLE.includes(g))]; // what can be eaten first, whatever it is
/** Into the stores with it, the nearest first and each as much as goes in. Nothing when none has room. */
function stow(h: Here, g: Goods, from: Cell): Step[] {
  const out: Step[] = []; const rest = { ...g }; const l = [...h.stores];
  while (l.length && loads(rest) > 0) {
    let i = 0; for (let k = 1; k < l.length; k++) { const d = apart2(l[k].at, from) - apart2(l[i].at, from); if (d < 0 || (d === 0 && no(l[k].id) < no(l[i].id))) i = k; } const [x] = l.splice(i, 1);
    let room = x.room === undefined ? 1e9 : x.room - filled(x); const puts: Step[] = []; for (const k of STOWS) { if (!rest[k]) continue; const n = Math.min(rest[k]!, Math.floor(room / SIZE[k])); if (n > 0) { puts.push({ do: 'put', at: x.id, what: k, n }); room -= n * SIZE[k]; rest[k]! -= n; } } if (puts.length) out.push({ do: 'go', to: x.at }, ...puts);
  }
  return out;
}
const nearest = <T,>(l: readonly T[], at: (x: T) => Cell, c: Cell, ok: (x: T) => boolean): T | null => { let best: T | null = null; for (const x of l) if ((best === null || apart2(at(x), c) < apart2(at(best), c)) && ok(x)) best = x; return best; };
/** The bush they go to, for berries or for sticks: the nearest to the middle of the camp that is not taken. */
function bushBy(w: World, p: Person, h: Here, kind: 'hands/forage' | 'hands/break'): Cell | null {
  const { land } = p; const busy = atWork(w, land, kind, p); const ok = (x: Cell): boolean => h.ours(x) && !(kind === 'hands/forage' && others.trade.dry(w, land, x)) && (busy.get(x) ?? 0) < CROWD.bush && !others.boar.minds(w, land, x) && reach(w, land, h.mid, x);
  if (h.about) return woodsBy(w, land, h.mid).cells.find(ok) ?? null; const g = gridOf(w, land).ground; let to: Cell | null = null; for (let x = 0; x < g.length; x++) if (g[x] === 'w' && (to === null || apart2(x, h.c) < apart2(to, h.c)) && sideOf(w, land, x) === sideOf(w, land, h.c) && ok(x)) to = x; return to; // far from home nothing is kept for the next time
}
const stoneBy = (w: World, p: Person, h: Here, from: Cell): Cell | null => nearest(stonesOf(w, p.land), (x) => x, from, (x) => h.ours(x) && !others.boar.minds(w, p.land, x) && usable(w, p.land, h.c, x));
const BREAK = (on: Cell): Act => ({ kind: 'hands/break', on, need: 160, own: 1 }); const PICK = (on: Cell): Act => ({ kind: 'hands/stone', on, need: 60, own: 1 });
/** How somebody comes by a tool by themselves: out of the nearest store that has one, else made, of a stick and a stone from the stores or from the land. A hammer only comes out of a store: building goes on without. */
function armed4(w: World, p: Person, h: Here, tool: Tool): Step[] | null {
  if (has(p, tool)) return []; const x = nearest(h.stores, (y) => y.at, h.c, (y) => bestIn(y, tool) >= 0); if (x) return [{ do: 'go', to: x.at }, { do: 'act', act: { kind: 'hands/tool-take', on: x.id, need: 10, own: 1, data: TOOLS.indexOf(tool) } }];
  const cost = tool === 'mallet' ? undefined : TOOLED[tool]; if (!cost || !isGrown(w, p)) return null; const out: Step[] = []; let at = h.c; let room = space(w, p);
  for (const g of kinds(cost)) {
    if ((p.load[g] ?? 0) >= cost[g]!) continue; if ((room -= SIZE[g]) < 0) return null; const s = nearest(h.stores, (y) => y.at, at, (y) => (y.holds?.[g] ?? 0) >= cost[g]!);
    if (s) { out.push({ do: 'go', to: s.at }, { do: 'take', at: s.id, what: g, n: cost[g]! }); at = s.at; continue; } const to = g === 'stone' ? stoneBy(w, p, h, at) : bushBy(w, p, h, 'hands/break'); if (to === null) return null; out.push({ do: 'go', to }, { do: 'act', act: g === 'stone' ? PICK(to) : BREAK(to) }); at = to;
  }
  return [...out, { do: 'act', act: { kind: `hands/${tool as Bare}`, on: at, need: 160, own: 1, trade: 'smith', worth: WORTH.tool } }];
}
const arm = (w: World, p: Person, tool: Tool): Step[] | null => armed4(w, p, hereOf(w, p), tool);

/** The nearest fire that burns so long yet, and all the raw meat in their arms cooked at it. */
function toFire(w: World, p: Person, h: Here, left: number): Step[] | null {
  const { land } = p; const f = nearest(thingsOf(w, land, 'hands/fire'), (x) => x.at, h.c, (x) => burning(w, x) && (x.light!.to < 0 || x.light!.to - w.t > left) && apart2(x.at, h.c) <= 900 && h.ours(x.at) && usable(w, land, h.c, x.at)); return f && [{ do: 'go', to: beside(w, p, f.at) }, { do: 'act', act: { kind: 'hands/cook', on: f.id, need: 100, own: 1 } }];
}
const DAYS = 2; // so many meals for each are cooked ahead
/** Raw meat feeds nobody: while the stores hold too few meals for the next two days, as many as that takes bring some of it to a fire and back. `work` sends one at a time, by day and nobody who is very hungry; most fires only burn once it is dark, so `homes` asks this before it sends anybody to bed. */
function potful(w: World, p: Person, h0: Here | null = null): Step[] | null {
  const mine = mineOf(p); const t = w.towns[mine]; if (!t || t.land !== p.land || !isGrown(w, p) || p.pulls || p.trip) return null; const has1 = stock(w, mine); const lacks = has1.meat ? DAYS * MEAL * headsOf(w, mine) - feeds(has1) : 0; const n0 = holdsYet(w, p, 'meat'); if (lacks <= 0 || n0 < 1) return null;
  let some = 0; for (const q of peopleOf(w, mine)) if (q !== p && q.plan?.slot === `cook/${mine}`) some += ROOM.hands * FEEDS.roast!; if (some >= lacks) return null;
  const h = h0 ?? hereOf(w, p); const dark = isDark(w.t); const S = nearest(h.stores, (x) => x.at, h.c, (x) => !!x.holds?.meat && (!dark || litAt(w, p.land, x.at))); const l = S && toFire(w, p, h, 300); if (!l) return null; const n = Math.min(S.holds!.meat!, n0);
  return [{ do: 'go', to: S.at }, { do: 'take', at: S.id, what: 'meat', n }, ...l, { do: 'go', to: S.at }, { do: 'put', at: S.id, what: 'roast', n }];
}
const cooks = (w: World, p: Person): boolean => potful(w, p) !== null;

function next(w: World, p: Person): Plan | null {
  if (p.trip) return null; const land = p.land; const mine = mineOf(p); const h = hereOf(w, p); const { c, ours, stores, shelf, mid } = h; const kept = stores.length > 0;
  const plan = (why: Kind, steps: Step[], slot?: string): Plan => ({ from: 'hands', why: { key: why }, steps, gone: 0, start: c, ...(slot ? { slot } : {}) });
  const hour = hourOf(w.t); const dark = isDark(w.t); const grown = isGrown(w, p); const { places } = w.lands[land].survey;
  const lie = (): Plan => {
    const used = new Map<ThingId | null, number>(); let house: Thing | null = null;
    for (const q of peopleOf(w, mine)) for (const s of q.plan?.steps ?? NONE) if (s.do === 'sleep') used.set(s.at, (used.get(s.at) ?? 0) + 1);
    for (const x of thingsOf(w, land, 'homes/house')) if (x.town === mine && x.beds && (used.get(x.id) ?? 0) < x.beds && ours(x.at) && (!house || apart2(x.at, mid) < apart2(house.at, mid)) && usable(w, land, c, x.at)) house = x;
    if (house) return plan('hands/sleep', [{ do: 'go', to: stand(w, land, house.at) }, { do: 'sleep', at: house.id }]); const f = fireOf(w, p, mid) ?? others.night.fireBy(w, land, c);
    return f && ours(f.at) && usable(w, land, c, f.at) ? plan('hands/sleep', [{ do: 'go', to: beside(w, p, f.at) }, { do: 'sleep', at: f.id }]) : plan('hands/sleep', [...(bedded(w, land, c) === c ? [] : [{ do: 'go', to: bedded(w, land, c) } as const]), { do: 'sleep', at: null }]);
  };
  const idle = (): Plan => { const f = h.about ? fireOf(w, p, mid) : null; const to = f ? beside(w, p, f.at) : h.about ? mid : c; return plan('hands/by-fire', [...(apart2(to, c) > 2 && usable(w, land, c, to) ? [{ do: 'go', to } as const] : []), { do: 'wait', ticks: isNear(w, land) ? 100 : HOUR }]); }; // a far land lives an hour at a time, and nothing changes for them within it
  /* they get up one after another. Five hundred who all began to think on one tick would hold it up for 14 ms; far lands spread it out anyway */
  if (hour === 6 && w.t % HOUR < RISE && no(p.id) % 16 && isNear(w, land)) return plan('hands/up', [{ do: 'wait', ticks: (no(p.id) % 16) * RISE }]);
  if (dayOf(w.t) - p.born < 2 * YEAR) return dark ? lie() : idle();

  /* a cart, and what is in the arms */
  const both = (x: Thing): Goods => { const g: Goods = { ...x.holds }; for (const k of kinds(p.load)) g[k] = (g[k] ?? 0) + p.load[k]!; return g; };
  if (p.pulls) { const x = w.things[p.pulls]; const l = stow({ ...h, stores: stores.filter((s) => reach(w, land, c, s.at, 'cart')) }, both(x), c); return plan('hands/cart', [...l, { do: 'unhitch' }]); }
  if (h.across) return plan('hands/home-again', [...(borne(p.load) > 1 && !others.river.dry(w, land, c, h.across.at) ? [{ do: 'act', act: { kind: 'hands/down', on: c, need: 0, own: 1, data: 1 } } as const] : []), { do: 'go', to: h.across.at }]);
  if (kept && grown && !dark) for (const x of thingsOf(w, land, 'hands/cart')) {
    if (x.town !== mine || x.trip || x.puller || !x.holds || !loads(x.holds) || others.trade.onTrip(w, x) || !ours(x.at) || !usable(w, land, c, x.at)) continue; if (steered(w).some((q) => q.land === land && apart2(placeOf(w, q), x.at) <= 25) || peopleOf(w, mine).some((q) => q.plan?.slot === `hands/cart-${x.id}`)) continue; // somebody is loading it, or fetching it
    const l = stow({ ...h, stores: stores.filter((s) => reach(w, land, x.at, s.at, 'cart')) }, both(x), x.at); if (l.length) return plan('hands/cart', [{ do: 'go', to: x.at }, { do: 'hitch', at: x.id }, ...l, { do: 'unhitch' }], `hands/cart-${x.id}`);
  }
  if (p.load.meat) { const l = toFire(w, p, h, 100); if (l) return plan('hands/cook', l); }
  if (kept && loads(p.load)) { // all of it but the meal they still have to eat today
    const g = { ...p.load }; if (p.ate < dayOf(w.t)) { const k = EDIBLE.find((x) => g[x]); if (k) g[k]!--; } const l = stow(h, g, c); if (l.length) return plan('hands/home', l);
  }
  const pot = potful(w, p, h); if (pot) return plan('hands/cook', pot, `cook/${mine}`);

  /* food, sticks, stones, wood. With a store so much as the camp wants, never over its share of the room; when nothing more goes in, and without one, only what they need themselves */
  const { sum: has1, room: total } = shelf; const goes = (g: Good): boolean => shelf.most >= SIZE[g];
  const short = (g: keyof typeof SHARE, want: number, n: number): number => Math.min(want, Math.floor((total * SHARE[g]) / SIZE[g]) * n); const open = (what: 'wood' | 'withies' | 'stone' | 'meals', want: number): boolean => want > 0 && (h.own || !covered(w, p, what, want)); // before the first two have met each counts on nobody but themselves
  const barred = [places.landing, places.narrows].filter((b) => b !== undefined); const toBuild = (x: Cell): boolean => barred.some((b) => apart2(x, b) <= 25); const forRaft = (x: Cell): boolean => places.landing !== undefined && apart2(x, places.landing) <= 25; const eaten = (g: Good): boolean => g === 'meat' || g === 'seed' || EDIBLE.includes(g); /* or a seed: nothing is built of it. Of sticks alone only a raft is tied, at the landing */ const lying = (what: (g: Goods) => Good | undefined): Plan | null => {
    let best: Thing | null = null; let k: Good | undefined;
    for (const x of thingsOf(w, land, 'hands/heap')) { const g = x.town === mine && !x.trip && x.holds ? what(x.holds) : undefined; if (!g || !(grown || isLight(g)) || !goes(g) || !ours(x.at) || (best && apart2(x.at, c) >= apart2(best.at, c)) || (toBuild(x.at) && !eaten(g) && (loads(x.holds!) !== x.holds!.withies || forRaft(x.at))) || others.boar.minds(w, land, x.at)) continue;
      let free = x.holds![g]!; for (const q of peopleOf(w, mine)) if (q !== p) for (const s of q.plan?.steps ?? NONE) if (s.do === 'take' && s.at === x.id && s.what === g) free -= s.n; if (free <= 0 || peopleIn(w, land).some((q) => q.down !== null && apart2(placeOf(w, q), x.at) <= 5) || !usable(w, land, c, x.at)) continue; best = x; k = g; }
    if (!best || !k) return null; let room = space(w, p); const g: Goods = {}; for (const y of [k, ...kinds(best.holds!).filter((y) => y !== k && y !== 'water' && (grown || isLight(y)) && (eaten(y) || !toBuild(best!.at)))]) { const n = Math.min(best.holds![y]!, Math.floor(room / SIZE[y])); if (n > 0) { g[y] = n; room -= n * SIZE[y]; } } if (!g[k]) return null;
    return plan('hands/home', [{ do: 'go', to: best.at }, ...kinds(g).map((what): Step => ({ do: 'take', at: best!.id, what, n: g[what]! })), ...stow(h, g, best.at)]);
  };
  /* sticks that a night left over: into a store, and where none has room into the arms, as many as one fire takes. By the next evening nothing of them lies there */
  const loose = (): Plan | null => {
    const only = (g: Goods): 'withies' | undefined => (g.withies && loads(g) === g.withies ? 'withies' : undefined); if (goes('withies')) return lying(only); const n = Math.min(FIRE - (p.load.withies ?? 0), holdsYet(w, p, 'withies')); if (n <= 0) return null;
    const x = nearest(thingsOf(w, land, 'hands/heap'), (y) => y.at, c, (y) => y.town === mine && !y.trip && !!only(y.holds ?? {}) && ours(y.at) && !forRaft(y.at) && !others.boar.minds(w, land, y.at) && !peopleOf(w, mine).some((q) => q !== p && q.plan?.steps.some((s) => s.do === 'take' && s.at === y.id)) && usable(w, land, c, y.at));
    return x && plan('hands/home', [{ do: 'go', to: x.at }, { do: 'take', at: x.id, what: 'withies', n: Math.min(n, x.holds!.withies!) }]);
  };
  const errand = (why: Kind, to: Cell, act: Act, times: number, g: Goods): Plan => plan(why, [{ do: 'go', to }, ...Array.from({ length: Math.max(1, times) }, () => ({ do: 'act', act }) as const), ...stow(h, g, to)]);
  if (kept && !dark && hour >= 6 && hour < 18) { const l = lying(looseIn); if (l) return l; } // whatever else of theirs lies about: meat, hides. Sticks and wood beside a fire are for the night
  if (!dark && hour >= 6 && hour < 15) { const l = loose(); if (l) return l; } // from 15 on `night` counts what lies there for the next fire
  if (!dark && hour >= 6 && hour < (kept ? 15 : 18)) {
    const got = feeds(has1); const want = kept && goes('food') ? short('food', FOOD * (h.own ? 1 : headsOf(w, mine)), FEEDS.food!) - got : 0; // berries, up to their share
    if (open('meals', want)) { const l = lying((g) => EDIBLE.find((k) => g[k])); if (l) return l; const n = holdsYet(w, p, 'food'); const to = n > 0 ? bushBy(w, p, h, 'hands/forage') : null; if (to !== null) { const k = hour < 12 ? Math.min(n, Math.ceil(want / FEEDS.food!)) : 1; return errand('hands/gather', to, { kind: 'hands/forage', on: to, need: 1800, own: 1, trade: 'forager' }, k, { food: k }); } }
    if (got < MEAL * (h.own ? 1 : headsOf(w, mine)) && feeds(p.load) + p.fed < MEAL * (p.hunger ? 2 : 1) && (holdsYet(w, p, 'food') > 0 || p.load.meat)) { const to = bushBy(w, p, h, 'hands/forage'); /* arms full of raw meat, no room for it and no fire: it lies there while they pick something to eat */ if (to !== null) return plan('hands/gather', [...(holdsYet(w, p, 'food') > 0 ? [] : [{ do: 'act', act: { kind: 'hands/down', on: c, need: 0, own: 1, data: Math.max(0, bears(w, p) - 1) } } as const]), { do: 'go', to }, { do: 'act', act: { kind: 'hands/forage', on: to, need: 1800, own: 1, trade: 'forager' } }]); }
  }
  if (!dark && hour < 18) {
    const sticks = kept ? (goes('withies') ? short('withies', STICKS, 1) - (has1.withies ?? 0) : 0) : fuelOf(p.load) ? 0 : FIRE; const n = holdsYet(w, p, 'withies'); // whoever has no store has a fire for the night in the arms
    if ((kept ? open('withies', sticks) : sticks > 0) && n >= TWIGS) { const to = bushBy(w, p, h, 'hands/break'); if (to !== null) { const k = Math.min(Math.floor(n / TWIGS), Math.ceil(sticks / TWIGS)); return errand('hands/sticks', to, BREAK(to), k, kept ? { withies: k * TWIGS } : {}); } }
    if (kept && grown && goes('stone') && open('stone', short('stone', STONES, 1) - (has1.stone ?? 0)) && holdsYet(w, p, 'stone') > 0) { const to = stoneBy(w, p, h, mid); if (to !== null) return errand('hands/stones', to, PICK(to), 1, { stone: 1 }); }
    const wood = short('wood', WOOD, 1) - (has1.wood ?? 0); if (kept && grown && goes('wood') && wood >= 2 && open('wood', wood) && /* a tree gives two at least, and what goes in nowhere stays lying */ !full(w, p)) {
      const l = lying((g) => (g.wood ? 'wood' : undefined)); if (l) return l;
      if (!has(p, 'axe')) { const slot = `hands/arm-${mine}`; const l = peopleOf(w, mine).some((q) => q.plan?.slot === slot) ? null : armed4(w, p, h, 'axe'); if (l) return plan('hands/arming', l, slot); } // one at a time
      else { const busy = atWork(w, land, 'hands/fell', p); const gone = felled(w, land); const ok = ([id, x, tall]: Tree): boolean => !gone.has(id) && ours(x) && (busy.get(x) ?? 0) < CROWD.tree && (tall ? 4 : 2) <= wood && !barred.some((b) => b !== undefined && apart2(x, b) <= 49) && !others.boar.minds(w, land, x) && usable(w, land, mid, x); // all of it goes in, and what lies by the landing would stay there
        const wild = woodsBy(w, land, mid).trees.find(ok); const own = nearest(planted(w, land), (t) => t[1], mid, ok); const t = wild && own ? (apart2(own[1], mid) < apart2(wild[1], mid) ? own : wild) : wild ?? own; if (t) return plan('hands/wood', [{ do: 'go', to: t[1] }, { do: 'act', act: { kind: 'hands/fell', on: t[1], need: 120, data: t[0], trade: 'builder', worth: WORTH.tree } }]); }
    }
  }
  /* the fire at dusk, then bed */
  if (h.about && grown && (dark || hour >= 18)) {
    const f = fireOf(w, p, mid); if (!kept && (dark || hour === 19) && fuelOf(p.load) && !(f && burning(w, f)) && !thingsOf(w, land).some((x) => isRoof(x) && x.town === mine && ours(x.at)) && !peopleIn(w, land).some((q) => q.plan?.steps.some((s) => s.do === 'act' && s.act.kind === 'hands/fire' && apart2(placeOf(w, q), mid) <= 36))) return plan('hands/fire-lit', [...(c === mid ? [] : [{ do: 'go', to: mid } as const]), { do: 'act', act: { kind: 'hands/fire', on: hearth(w, land, mid), need: 60, own: 1 } }]); // `night` sees to it first; whoever it leaves in the dark lights one from what they have
    const slot = f && `hands/tend-${f.id}`; if (f && low(w, f) && ours(f.at) && usable(w, land, c, f.at) && !peopleIn(w, land).some((q) => q.plan?.slot === slot || q.plan?.steps.some((s) => s.do === 'act' && s.act.on === f.id))) {
      const feed = [{ do: 'go', to: beside(w, p, f.at) }, { do: 'act', act: { kind: 'hands/relight', on: f.id, need: 20 } }] as const; if (fuelOf(p.load)) return plan('hands/tend', [...feed], slot!);
      for (const x of stores) { const g = fuelOf(x.holds ?? {}); const k = g && kinds(g)[0]; if (k && holdsYet(w, p, k) >= g[k]!) return plan('hands/tend', [{ do: 'go', to: x.at }, { do: 'take', at: x.id, what: k, n: g[k]! }, ...feed], slot!); }
    }
  }
  return dark && !w.rules.homes ? lie() : idle(); // who goes to bed, and where, is for `homes`: whoever it leaves up stays up
}
const FIRE = 4; // sticks for one
const LOOSE: readonly Good[] = GOODS.filter((k) => k !== 'water' && !FUEL.some(([f]) => f === k)); const NOTHING = shelved([]);
const looseIn = (g: Goods): Good | undefined => { for (const k in g) if (k !== 'withies' && k !== 'wood' && g[k as Good]) return LOOSE.find((x) => g[x]); return undefined; }; // most heaps are sticks and wood alone

/** Carts from before a cart had this much room get it, whatever is in them; what was begun of one is given up. */
function upgrade(slice: unknown, from: number, w: World): unknown {
  if (from > 0 && from < 3) { for (const x of thingsOf(w)) if (x.kind === 'hands/cart') x.room = Math.max(x.room ?? 0, x.n.grade === 'rough' ? ROOM.rough : ROOM.cart); for (const k in w.done) if (k.includes('|hands/build-cart|')) delete w.done[k]; }
  if (from > 0 && from < 5) for (const x of thingsOf(w)) if (x.kind === 'hands/sapling' && aged(w, x) >= 1) x.n.old = 1; return slice;
}

export const part: Part = {
  name: 'hands', version: 5, text, upgrade,
  things: { heap: { label: 'Pile' }, fire: { label: 'Fire' }, path: { label: 'Path' }, cart: { label: 'Cart' }, lying: { label: 'Something lying here' }, sapling: { label: 'Planted tree' } },
  offers: (w, p) => told(w, p, offersFor(w, p)), fits: (w, p, k, at) => unfit(w, p, k, at), ready, entry, next,
  done,
  helps: (_w, p, kind) => { const tool = QUICKER[kind]; return !tool || (tool === 'spear' && has(p, 'bow')) ? 100 : quick(p, tool); },
  hour: (w, land) => [...thingsOf(w, land, 'hands/heap').filter((x) => !x.holds || !loads(x.holds)), ...(w.t % DAY === DAY - HOUR ? thingsOf(w, land, 'hands/fire').filter((x) => x.n.night) : [])].map((x) => ({ do: 'gone', id: x.id })), // at 6, when everybody by it is up, a fire for the night leaves nothing behind
  dawn(w, land) { // rest, as long as `homes` does not see to it
    if (w.rules.homes) return []; const out: Effect[] = [];
    for (const p of peopleIn(w, land)) { const s = p.plan?.steps[0]; if (s?.do !== 'sleep' || p.hunger > 0 || p.health >= 10 || p.down !== null || !s.at || still(w, p)) continue; const x = w.things[s.at]; const n = !x || x.land !== land ? 0 : x.beds ? 2 : burning(w, x) ? 1 : 0; if (n) out.push({ do: 'heal', who: p.id, n, how: { key: 'hands/rest' } }); }
    return out;
  },
};
/** A fire that has just been lit. */
const fire = (w: World, land: LandId, at: Cell, whose: Partial<Thing>, by: PersonId, night = false): Effect => ({ do: 'thing', kind: 'hands/fire', land, at, more: { ...whose, light: { r: 7, to: w.t + BURNS }, n: { by: no(by), ...(night ? { night: 1 } : {}) } } });
export const offers = { fire: (w: World, land: LandId, at: Cell, town: Thing['town'], by: PersonId): Effect => fire(w, land, at, { town }, by), stonesOf, bushNear, trees: planted, wears, left, arm, cooks, LEVELS, craft, madeOf, swaps, stows, offersBetter, gets: (p: Person, m: Made): Effect[] => (has(p, m.what) ? [{ do: 'person', who: p.id, set: { kit: { ...p.kit, [m.what]: { level: m.level, left: m.left } } } }] : [takes(p, m.what, worn(m.what, m))]) };

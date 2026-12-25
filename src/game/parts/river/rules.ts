/* The river: wading, a tree across, a raft, a bridge, high water. */
import {
  GOODS, HIGH, HOUR, SIZE, WIDE,
  type Act, type Cell, type Effect, type Goal, type Good, type Goods, type Kind, type LandId, type Offer, type Part, type PartEntry, type Person, type PersonId, type Plan, type Say, type Survey, type Task, type Thing, type ThingId, type Town, type World,
} from '../../types.ts';
import { EDIBLE, apart2, cost, dayOf, gridOf, heartOf, holdsYet, hourOf, isDark, isGrown, loads, openAt, pathOf, peopleIn, placeOf, ranked, roll, sideOf, stand, steered, thingsOf, whereIs } from '../../core.ts';
import { felled, needs, noAxe } from '../../having.ts';
import { seen } from '../../closed.ts';
import { isComing } from '../../building.ts';
import { offers as others } from '../../offers.ts';
import { text } from './words.ts';

/* While the game is closed nobody finds the river behind them on coming back (closed.ts). A raft or a bridge that was begun goes on, and high water, which hurts nobody, comes and goes. */

const HOME: LandId = 'l0_0';
export const RAFT: Goods = { wood: 16, withies: 2 }; export const TIE = 4000; const MOST_AT_IT = 4; const RAFTS = 3;
const DRAG = 4; const STONE = 18; const RIDE = 240; const BRIDGE = 12_000;
const DRIFT = 60; // ticks a load that was swept off is on the water, before it lies on the bank
const SWEPT = 7; // cells down the river to where it comes ashore

export type Bank = 'h' | 'f';
export interface Slice { over: 0 | 1; high: number; on: Record<PersonId, Bank> }
const NEW: Slice = { over: 0, high: -1, on: {} };
export const sliceOf = (w: Readonly<World>): Slice => (w.slices.river as Slice | undefined) ?? NEW;
const say = (key: string, more?: Say['with']): Say => ({ key: `river/${key}`, ...(more ? { with: more } : {}) });
const no = (id: string): number => Number(id.slice(1));
const across = (s: Bank): Bank => (s === 'h' ? 'f' : 'h');

/* ---- what the land has, worked out once for each survey ---- */
interface Kept { line: Cell[]; road: Cell[]; far: Cell | null; tall: Survey['trees']; wet: Cell[]; ford: Cell[]; box: [u0: number, v0: number, u1: number, v1: number] | null; banks: Set<Cell>; ends: Map<Cell, Bank>; edge: Set<Cell> }
const kept = new WeakMap<Survey, Kept>();
export function riverOf(w: Readonly<World>, land: LandId): Kept {
  const s = w.lands[land].survey; const had = kept.get(s); if (had) return had; const g = gridOf(w, land).ground; const na = s.places.narrows; const wet: Cell[] = []; const ford: Cell[] = []; const banks = new Set<Cell>();
  for (let c = 0; c < g.length; c++) {
    if (g[c] === '=') wet.push(c); else if (g[c] === ':') ford.push(c); if (!'~:='.includes(g[c])) continue; const u = c % WIDE; const v = Math.floor(c / WIDE);
    for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) { const x = c + dv * WIDE + du; if (du * du + dv * dv <= 4 && u + du >= 0 && u + du < WIDE && v + dv >= 0 && v + dv < HIGH && '.w;'.includes(g[x])) banks.add(x); }
  }
  let far: Cell | null = null; let line: Cell[] = []; let tall: Survey['trees'] = [];
  if (na !== undefined) {
    const side = sideOf(w, land, na); for (let c = 0; c < g.length; c++) if ('.w'.includes(g[c]) && sideOf(w, land, c) !== side && (far === null || apart2(c, na) < apart2(far, na))) far = c;
    if (far !== null) { const nu = na % WIDE; const nv = Math.floor(na / WIDE); const du = (far % WIDE) - nu; const dv = Math.floor(far / WIDE) - nv; line = wet.filter((c) => { const k = ((c % WIDE) - nu) * dv - (Math.floor(c / WIDE) - nv) * du; return k * k <= du * du + dv * dv; }); }
    tall = s.trees.filter(([, at, t]) => t && apart2(at, na) <= 11 && sideOf(w, land, at) === side);
  }
  const us = ford.map((c) => c % WIDE); const box: Kept['box'] = ford.length ? [Math.min(...us), Math.floor(ford[0] / WIDE), Math.max(...us), Math.floor(ford[ford.length - 1] / WIDE)] : null;
  const road = [...line]; if (far !== null && na !== undefined) { // for a cart: through the wood at the far end, to the nearest open ground
    const nu = na % WIDE; const nv = Math.floor(na / WIDE); const du = (far % WIDE) - nu; const dv = Math.floor(far / WIDE) - nv; for (let c = 0; c < g.length; c++) if (g[c] === 'w') { const pu = (c % WIDE) - nu; const pv = Math.floor(c / WIDE) - nv; const k = pu * dv - pv * du; const on = pu * du + pv * dv; if (k * k <= du * du + dv * dv && on >= 0 && on <= du * du + dv * dv) road.push(c); } // and what grows in the line of it
    road.push(na); const via = new Map<Cell, Cell>([[far, far]]); const q = [far]; for (let i = 0; i < q.length; i++) { const c = q[i]; if (g[c] === '.') { for (let x = c; ; x = via.get(x)!) { road.push(x); if (via.get(x) === x) break; } break; } for (const d of [1, -1, WIDE, -WIDE]) if ('.w'.includes(g[c + d] ?? '#') && !via.has(c + d)) { via.set(c + d, c); q.push(c + d); } } }
  const ends = new Map<Cell, Bank>(); for (const c of wet) { let a = 1e9; let b = 1e9; for (let dv = -6; dv <= 6; dv++) for (let du = -6; du <= 6; du++) { const x = c + dv * WIDE + du; if (!'.w;'.includes(g[x] ?? '#')) continue; const d = du * du + dv * dv; if (sideOf(w, land, x) === 'h') a = Math.min(a, d); else b = Math.min(b, d); } ends.set(c, a <= b ? 'h' : 'f'); } // by the dry ground they touch: the water there may be two cells wide
  const edge = new Set<Cell>(); for (const c of line) for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) if (du * du + dv * dv <= 5 && '.w;'.includes(g[c + dv * WIDE + du] ?? '#')) edge.add(c + dv * WIDE + du);
  const out = { line, road, far, tall, wet, ford, box, banks, ends, edge }; kept.set(s, out); return out;
}
const letter = (w: Readonly<World>, land: LandId, c: Cell): string => gridOf(w, land).ground[c];
const toWater = (k: Kept, c: Cell): number => k.wet.reduce((n, x) => Math.min(n, apart2(x, c)), 1e9);
/** The way over at the narrows, if one stands. */
const wayOf = (w: World, land: LandId): Thing | null => thingsOf(w, land, 'river/bridge')[0] ?? thingsOf(w, land, 'river/trunk')[0] ?? null;
const crossings = (w: World, land: LandId): Thing[] => [...thingsOf(w, land, 'river/trunk'), ...thingsOf(w, land, 'river/raft'), ...thingsOf(w, land, 'river/bridge')].sort((a, b) => no(a.id) - no(b.id));
/** Does the way on foot from one cell to the other, and back, stay out of the water: on one bank, or over a trunk or bridge? By the cells they would walk: there and back need not be the same when two ways are as long. */
const dry = (w: World, land: LandId, from: Cell, to: Cell): boolean => {
  if (sideOf(w, land, from) === sideOf(w, land, to)) return true; const over = [...thingsOf(w, land, 'river/trunk'), ...thingsOf(w, land, 'river/bridge')].flatMap((x) => x.way?.cells ?? []); if (!over.length) return false;
  const a = stand(w, land, from); const b = stand(w, land, to); const g = gridOf(w, land).ground; const goes = (x: Cell, y: Cell): boolean => { const l = pathOf(w, land, x, y, 'foot').cells; return l[l.length - 1] === y && l.every((c) => (g[c] !== ':' && g[c] !== '=') || over.includes(c)); }; return goes(a, b) && goes(b, a);
};
/** The same with a detour: from one end of the trunk or bridge to the other, when the shortest way goes through the shallows. */
function by(w: World, land: LandId, from: Cell, to: Cell): Cell[] | null {
  if (dry(w, land, from, to)) return []; const { narrows } = w.lands[land].survey.places; const { far } = riverOf(w, land); if (narrows === undefined || far === null || !wayOf(w, land) || !dry(w, land, narrows, far)) return null;
  return sideOf(w, land, from) === sideOf(w, land, narrows) ? [narrows, far] : [far, narrows];
}
const tallLeft = (w: World, land: LandId): Survey['trees'] => riverOf(w, land).tall.filter(([id]) => !w.lands[land].felled.includes(id));

/* ---- what lies ready ---- */
type Holder = { x: Thing; at: Cell; g: Goods };
/** Heaps, stores and carts round a place and on its bank, the nearest first. */
function lying(w: World, land: LandId, at: Cell, r2: number): Holder[] {
  const side = sideOf(w, land, at); const out: Holder[] = [];
  for (const x of thingsOf(w, land)) { if (!x.holds || !(x.kind === 'hands/heap' || x.kind === 'life/store' || (x.pull && !others.trade.onTrip(w, x)))) continue; const c = whereIs(w, x); if (apart2(c, at) <= r2 && sideOf(w, land, c) === side) out.push({ x, at: c, g: x.holds }); }
  return out.sort((a, b) => apart2(a.at, at) - apart2(b.at, at) || no(a.x.id) - no(b.x.id));
}
const sum = (l: Holder[], what: Good): number => l.reduce((n, h) => n + (h.g[what] ?? 0), 0);
const enough = (l: Holder[], need: Goods): boolean => GOODS.every((g) => !need[g] || sum(l, g) >= need[g]!);
function pay(l: Holder[], need: Goods): Effect[] {
  const out: Effect[] = []; for (const what of GOODS) { let n = need[what] ?? 0; for (const h of l) { const k = Math.min(n, h.g[what] ?? 0); if (k > 0) { out.push({ do: 'goods', at: h.x.id, what, n: -k }); n -= k; } } } return out;
}
const forRaft = (w: World): Holder[] => lying(w, HOME, w.lands[HOME].survey.places.landing!, 25);
/** Where a trunk is dragged over from, if somebody at `c` is close enough: the narrows, or the place over against them. */
function endBy(w: World, c: Cell, r2: number): Cell | null { const na = w.lands[HOME].survey.places.narrows; const { far, line } = riverOf(w, HOME); if (na === undefined || far === null || !line.length) return null; const e = sideOf(w, HOME, c) === sideOf(w, HOME, na) ? na : far; return apart2(e, c) <= r2 ? e : null; }
const forDrag = (w: World, c: Cell): Holder[] => { const e = endBy(w, c, 11); return e === null ? [] : lying(w, HOME, e, 9); };
/** From the narrows only when no tall tree stands there; from the other bank always, since none can be felled over from it. */
const drags = (w: World, p: Person, c: Cell): boolean => p.land === HOME && !wayOf(w, HOME) && endBy(w, c, 11) !== null && (sideOf(w, HOME, c) !== sideOf(w, HOME, w.lands[HOME].survey.places.narrows!) || !tallLeft(w, HOME).length);
const forBridge = (w: World): Holder[] => lying(w, HOME, w.lands[HOME].survey.places.narrows!, 25);

/* ---- a tree across ---- */
/** The tree that would fall over the narrows from where somebody stands: they are no nearer to the water than it is. */
export function treeFor(w: World, p: Person, c: Cell): Survey['trees'][number] | null {
  const na = w.lands[p.land].survey.places.narrows; if (p.land !== HOME || na === undefined || sideOf(w, HOME, c) !== sideOf(w, HOME, na) || wayOf(w, HOME)) return null; const k = riverOf(w, HOME); if (!k.line.length) return null;
  const mine = toWater(k, c); const at = treeStand(w); const meant = at !== null && apart2(c, at) <= 2 ? ringTree(w)! : null; if (meant && toWater(k, meant[1]) <= mine) return meant; // wherever the ring lies, the tree it is meant for
  let best: Survey['trees'][number] | null = null;
  for (const t of tallLeft(w, HOME)) if (apart2(t[1], c) <= 5 && toWater(k, t[1]) <= mine && (!best || apart2(t[1], c) < apart2(best[1], c) || (apart2(t[1], c) === apart2(best[1], c) && t[0] < best[0]))) best = t;
  return best;
}
const trunk = (w: World, from: Cell): Effect => ({ do: 'thing', kind: 'river/trunk', land: HOME, at: w.lands[HOME].survey.places.narrows!, more: { n: { from, made: w.t }, way: { cells: riverOf(w, HOME).line, pace: 80, cart: 0, beast: 1 } } });
const onLine = (w: World): boolean => { const l = new Set(riverOf(w, HOME).line); return peopleIn(w, HOME).some((p) => l.has(placeOf(w, p))); };
const byNarrows = (w: World, p: Person, c: Cell, r2: number): boolean => { const na = w.lands[p.land].survey.places.narrows; return p.land === HOME && na !== undefined && riverOf(w, HOME).line.length > 0 && apart2(c, na) <= r2 && sideOf(w, HOME, c) === sideOf(w, HOME, na); };

/* ---- a raft ---- */
/** Whoever goes over when `p` rides: they, whoever pulls a cart, then the nearest. For `done` and for the picture alike. */
export function goers(w: World, p: Person, raft: Thing): Person[] {
  let room = (raft.n.grade === 'rough' ? 2 : 3) - (p.pulls ? 2 : 1); let cart = !!p.pulls; const c = placeOf(w, p); const side = sideOf(w, p.land, c); const out = [p]; const l: { q: Person; d: number }[] = [];
  for (const q of peopleIn(w, p.land)) {
    if (q === p || q.id === p.id || q.by || q.down !== null || (q.squad !== p.squad && ranked(w, q))) continue; const s = q.plan?.steps[0]; if (!(p.squad && q.squad === p.squad) && s && (q.plan!.why.key === 'river/landed' || (s.do !== 'wait' && !(s.do === 'act' && s.act.kind === 'river/ride' && s.act.on === raft.id)))) continue; // whoever was just brought over stays when the raft goes back for the rest
    const at = placeOf(w, q); const d = apart2(at, c); if (d <= 9 && sideOf(w, p.land, at) === side) l.push({ q, d });
  }
  l.sort((a, b) => Number(!!b.q.pulls) - Number(!!a.q.pulls) || a.d - b.d || no(a.q.id) - no(b.q.id));
  for (const { q } of l) { const takes = q.pulls ? 2 : 1; if (takes > room || (q.pulls && cart)) continue; room -= takes; cart ||= !!q.pulls; out.push(q); }
  return out;
}
const raftBy = (w: World, p: Person, c: Cell): Thing | null => {
  let best: Thing | null = null; for (const x of thingsOf(w, p.land, 'river/raft')) if (apart2(x.at, c) <= 9 && x.n.side === sideOf(w, p.land, c) && (!best || apart2(x.at, c) < apart2(best.at, c))) best = x; return best;
};
const otherEnd = (w: World, raft: Thing): Cell => { const { landing, over } = w.lands[raft.land].survey.places; return stand(w, raft.land, raft.n.side === 'h' ? over! : landing!, 'cart'); };
const atIt = (w: World, land: LandId, kind: Kind, but: Person): number => peopleIn(w, land).filter((q) => { const s = q.plan?.steps[0]; return q.id !== but.id && s?.do === 'act' && s.act.kind === kind; }).length;

/* ---- it is behind them ---- */
function ended(w: World, who: readonly Person[], at: Cell): Effect[] {
  const l = new Map(who.map((p) => [p.id, p])); for (const p of who.length ? peopleIn(w, HOME) : []) { const c = placeOf(w, p); if (apart2(at, c) <= 36 && sideOf(w, HOME, c) === sideOf(w, HOME, at)) l.set(p.id, p); } const line = who.length ? say('crossed', { name: who[0].name }) : say('way-stands');
  return [{ do: 'slice', value: { ...sliceOf(w), over: 1, on: {} } satisfies Slice }, ...[...l.values()].map((p): Effect => ({ do: 'deed', who: p.id, n: 1, say: say('crossed', { name: p.name }) })), { do: 'news', weight: 3, who: who.map((p) => p.id), at, land: HOME, say: line }];
}
/** Who is on the water at the narrows or right beside it, and whether somebody has come off it on the other bank. */
function watched(w: World): Effect[] {
  const s = sliceOf(w); if (s.over || !seen(w) || (!wayOf(w, HOME) && !Object.keys(s.on).length)) return [];
  const on: Slice['on'] = {}; for (const i in s.on) if (w.people[i as PersonId]?.land === HOME) on[i as PersonId] = s.on[i as PersonId]; let changed = Object.keys(on).length !== Object.keys(s.on).length;
  const l = peopleIn(w, HOME).filter((p) => p.by || on[p.id] || (p.squad && ranked(w, p)));
  const { edge, ends } = riverOf(w, HOME);
  for (const p of l) { // the bank is noted as they come to the water: a trunk may be a single cell of it
    const c = placeOf(w, p); const was = on[p.id]; if (letter(w, HOME, c) === '=') { if (!was) { on[p.id] = ends.get(c) ?? 'h'; changed = true; } continue; } const side = sideOf(w, HOME, c); const dry = letter(w, HOME, c) !== ':';
    if (was && dry && side !== was) return ended(w, [p], c); if (edge.has(c)) { if (!was) { on[p.id] = side; changed = true; } } else if (was) { delete on[p.id]; changed = true; }
  }
  return changed ? [{ do: 'slice', value: { ...s, on } satisfies Slice }] : [];
}

/** A ride that was stopped is over: whoever was on the water is back on the bank they came from, and the next one starts there. */
const givenUp = (w: World): Effect[] => thingsOf(w, HOME, 'river/raft').flatMap((x): Effect[] => { const key = `${HOME}|river/ride|${x.id}`; return w.done[key] && !peopleIn(w, HOME).some((q) => { const s = q.plan?.steps[0]; return s?.do === 'act' && !q.mask && s.act.kind === 'river/ride' && s.act.on === x.id; }) ? [{ do: 'undone', key }] : []; });

/* ---- wading ---- */
/** What the river takes first. What can be eaten goes after what can be cut again, the plainest first. */
const TAKES: readonly Good[] = ['wood', 'stone', 'withies', ...EDIBLE, ...GOODS.filter((g) => !['wood', 'stone', 'withies', 'seed'].includes(g) && !EDIBLE.includes(g))];
/** One load is what a hand holds: the room of one piece of wood, so one of it, or two stones, or four sticks. */
const ONE = SIZE.wood;
/** Everything but one load. A single piece stays whatever its size, and tree seeds are in a pocket. */
export function sweeps(g: Goods): Goods {
  const out: Goods = {}; let room = 0; let n = 0; for (const k of TAKES) { room += (g[k] ?? 0) * SIZE[k]; n += g[k] ?? 0; }
  for (const k of TAKES) { const m = Math.min(n - 1, g[k] ?? 0, Math.ceil((room - ONE) / SIZE[k])); if (m > 0) { out[k] = m; n -= m; room -= m * SIZE[k]; } } return out;
}
/** Has somebody more in their arms than wading leaves them? */
const risks = (g: Goods): boolean => loads(sweeps(g)) > 0;
/** Where what is swept off at `c` comes ashore. */
export function ashore(w: World, land: LandId, c: Cell): Cell {
  const { flow } = w.lands[land].survey; if (!flow.length) return stand(w, land, c); let i = 0; for (let k = 1; k < flow.length; k++) if (apart2(flow[k], c) < apart2(flow[i], c)) i = k; return beach(w, land, flow[Math.min(flow.length - 1, i + SWEPT)]);
}
/** The nearest dry ground on that bank: `stand` would lay it into the shallows, where they are open. */
function beach(w: World, land: LandId, c: Cell): Cell {
  const u = c % WIDE; const v = Math.floor(c / WIDE); const side = sideOf(w, land, c);
  for (let r = 0; r < 14; r++) for (let dv = -r; dv <= r; dv++) for (let du = -r; du <= r; du++) { if (Math.max(Math.abs(du), Math.abs(dv)) !== r || u + du < 0 || u + du >= WIDE || v + dv < 0 || v + dv >= HIGH) continue; const x = c + dv * WIDE + du; if (openAt(w, land, x) && !':='.includes(letter(w, land, x)) && sideOf(w, land, x) === side) return x; }
  return stand(w, land, c);
}
const soaked = (w: World): number => w.t + (isDark(w.t) ? 1600 : 800);
/** Each is looked at every fifth tick, a fifth of them on each: where the pale water is narrow, a second would be long enough to get through. */
function wading(w: World, land: LandId): Effect[] {
  const { box } = riverOf(w, land); if (!box) return []; const l = peopleIn(w, land); const out: Effect[] = [];
  for (let i = w.t % 5; i < l.length; i += 5) {
    const p = l[i]; const s = p.plan?.steps[0]; const go = s?.do === 'go' && !p.mask; if (p.down !== null || (!p.by && !go && !(p.squad && ranked(w, p)))) continue;
    if (go && p.plan) { const far = Math.floor(Math.max(0, p.plan.gone) / 400) + 2; const u = p.plan.start % WIDE; const v = Math.floor(p.plan.start / WIDE); if (u < box[0] - far || u > box[2] + far || v < box[1] - far || v > box[3] + far) continue; } // they cannot have come that far
    const c = placeOf(w, p); if (letter(w, land, c) !== ':') continue; if (p.wetTo <= soaked(w) - 20) out.push({ do: 'person', who: p.id, set: { wetTo: soaked(w) } }); if (!risks(p.load)) continue;
    const g = sweeps(p.load); for (const what of GOODS) if (g[what]) out.push({ do: 'goods', at: p.id, what, n: -g[what]! });
    out.push({ do: 'thing', kind: 'river/afloat', land, at: ashore(w, land, c), more: { town: p.stays ?? p.town, ...(p.trip ? { trip: p.trip } : {}), holds: g, n: { from: c, t: w.t } } });
  }
  return out;
}

/* ---- high water ---- */
/** Does the river run high on this day, if it did not the day before? */
const floods = (w: World, day: number): boolean => others.life.met(w) && roll(w.seed, 'river', HOME, day) % 12 === 0 && sliceOf(w).high !== day - 1;
/** 2: it runs high today. 1: it rises, and will in the morning. */
export const waters = (w: World): 0 | 1 | 2 => (thingsOf(w, HOME, 'river/high').length ? 2 : (hourOf(w.t) >= 18 || hourOf(w.t) < 6) && floods(w, dayOf(w.t) + 1) ? 1 : 0);
function dawn(w: World, land: LandId): Effect[] {
  if (land !== HOME) return []; const first = left(w, land); if (first.length) return first; const out: Effect[] = thingsOf(w, land, 'river/high').map((x) => ({ do: 'gone', id: x.id })); const at = w.lands[land].survey.places.shallows; const { ford } = riverOf(w, land); const day = dayOf(w.t); if (at === undefined || !ford.length || !floods(w, day)) return out;
  const wet = new Set(ford); for (const p of peopleIn(w, land)) { const c = placeOf(w, p); const under = wet.has(c); if (!under && !(p.squad && ranked(w, p) && ford.some((x) => apart2(x, c) <= 36))) continue; const to = under ? beach(w, land, c) : c; if (under) out.push({ do: 'move', who: p.id, land, at: to }); if (p.squad && !p.by) out.push({ do: 'plan', who: p.id, plan: rest(to, 'too-high-now', HOUR) }); } // in the ranks they would be back at once in a place that may be over the river; so all of them close by stop where they are
  return [...out, { do: 'thing', kind: 'river/high', land, at, more: { shut: ford } }, { do: 'slice', value: { ...sliceOf(w), high: day } satisfies Slice }];
}

/** The trunk that broke long ago, laid once. On the first tick or hour that is lived and not with the survey: who and what the game begins with keep their numbers. An older game has a stack of timber over the river as well, from which anybody lifts until it is empty. */
function left(w: World, land: LandId): Effect[] {
  if (land !== HOME || w.slices.river) return []; const { narrows } = w.lands[land].survey.places; return [{ do: 'slice', value: NEW }, ...(narrows === undefined ? [] : [{ do: 'thing', kind: 'river/old-trunk', land, at: stand(w, land, narrows) } as const])];
}

function hour(w: World, land: LandId, near: boolean): Effect[] {
  const first = left(w, land); if (first.length) return first; const out: Effect[] = []; for (const x of thingsOf(w, land, 'river/stack')) if (!loads(x.holds ?? {})) out.push({ do: 'gone', id: x.id });
  if (!near) {
    for (const x of thingsOf(w, land, 'river/afloat')) out.push({ do: 'gone', id: x.id });
    if (!wayOf(w, land) && riverOf(w, land).ford.length) for (const p of peopleIn(w, land)) { const s = p.plan?.steps[0]; if (s?.do === 'go' && p.plan && sideOf(w, land, s.to) !== sideOf(w, land, p.plan.start)) out.push({ do: 'person', who: p.id, set: { wetTo: soaked(w) } }); }
  }
  if (land !== HOME) return out; if (!near) out.push(...givenUp(w)); const way = wayOf(w, land);
  if (!near && way && !sliceOf(w).over && seen(w)) out.push(...ended(w, [], way.at));
  if (hourOf(w.t) === 18 && waters(w) === 1) out.push({ do: 'news', weight: 1, who: [], at: w.lands[land].survey.places.shallows ?? null, land, say: say('rising') });
  return out;
}

/* ---- what can be done from here ---- */
function offersFor(w: World, p: Person): Offer[] {
  if (p.down !== null) return []; const land = p.land; const c = placeOf(w, p); const side = sideOf(w, land, c); const grown = isGrown(w, p); const { places } = w.lands[land].survey; const { landing, narrows } = places; const out: Offer[] = [];
  const add = (act: Omit<Act, 'kind'> & { kind: Kind }, rank: number, more: Partial<Offer> = {}): void => { out.push({ act, say: { key: act.kind }, ...more, rank: more.whyNot ? 9 : isDark(w.t) && act.kind !== 'river/ride' ? Math.max(6, rank) : rank }); }; // in the dark a light and a bed come first
  if (riverOf(w, land).banks.has(c) && holdsYet(w, p, 'withies') > 0) add({ kind: 'river/withies', on: c, need: 100, own: 1 }, 7);
  if (!p.pulls && risks(p.load) && !wayOf(w, land) && riverOf(w, land).ford.some((x) => apart2(x, c) <= 8)) add({ kind: 'river/lay-down', on: c, need: 0, own: 1 }, 6); // what wading takes, laid down first
  if (land !== HOME) return out;
  const raft = raftBy(w, p, c); if (raft) add({ kind: 'river/ride', on: raft.id, need: RIDE }, 2, raft.n.grade === 'rough' ? { say: say('ride-rough') } : {}); if (!grown) return out;

  if (drags(w, p, c)) { const has = sum(forDrag(w, c), 'wood'); add({ kind: 'river/drag', on: narrows!, need: 400, trade: 'builder' }, 2, { cost: { wood: DRAG }, ...(has < DRAG ? { whyNot: needs('wood', DRAG) } : {}) }); }
  if (byNarrows(w, p, c, 40)) {
    const way = wayOf(w, land); const tree = treeFor(w, p, c); const close = byNarrows(w, p, c, 11);
    if (tree) add({ kind: 'river/lay', on: narrows!, need: 160, data: tree[0], trade: 'builder' }, 2, noAxe(w, p) ? { whyNot: noAxe(w, p)! } : {});
    else if (!way) { const by = tallLeft(w, HOME).find((t) => apart2(t[1], c) <= 5); if (by) add({ kind: 'river/lay', on: narrows!, need: 160, data: by[0], trade: 'builder' }, 9, { whyNot: say('wrong-side') }); }
    if (way?.kind === 'river/trunk' && close) add({ kind: 'river/roll', on: way.id, need: 200 }, 9, onLine(w) ? { whyNot: say('on-it') } : {});
    if (way?.kind !== 'river/bridge' && byNarrows(w, p, c, 25)) { const has = sum(forBridge(w), 'stone'); // a button of its own only once there is stone in the valley
      if (has || w.rules.crag) add({ kind: 'river/bridge', on: narrows!, need: BRIDGE, trade: 'builder' }, 3, { cost: { stone: STONE }, ...(has < STONE ? { whyNot: needs('stone', STONE) } : !others.jobs.makes(w, p.id, 'river/bridge') ? { whyNot: say('needs-master') } : {}) }); }
  }
  if (landing !== undefined && apart2(c, landing) <= 16 && places.over !== undefined && side === sideOf(w, land, landing) && thingsOf(w, land, 'river/raft').length < RAFTS) {
    const l = forRaft(w); const busy = atIt(w, land, 'river/tie', p) >= MOST_AT_IT;
    add({ kind: 'river/tie', on: landing, need: TIE, trade: 'builder' }, 2, { ...(others.jobs.makes(w, p.id, 'river/raft') === 'rough' ? { say: say('tie-rough') } : {}), cost: RAFT, ...(!enough(l, RAFT) ? { whyNot: sum(l, 'wood') < RAFT.wood! ? needs('wood', RAFT.wood!) : needs('withies', RAFT.withies!) } : busy ? { whyNot: say('four-at-it') } : {}) });
  }
  return out;
}
function ready(w: World, p: Person, act: Act): boolean {
  if (p.land !== HOME) return true;
  switch (act.kind) {
    case 'river/lay': return !!wayOf(w, HOME) || !noAxe(w, p);
    case 'river/drag': return !!wayOf(w, HOME) || sum(forDrag(w, placeOf(w, p)), 'wood') >= DRAG;
    case 'river/roll': return !onLine(w);
    case 'river/tie': return enough(forRaft(w), RAFT);
    case 'river/bridge': return sum(forBridge(w), 'stone') >= STONE && !!others.jobs.makes(w, p.id, 'river/bridge');
  }
  return true;
}
function done(w: World, p: Person, act: Act): Effect[] {
  const c = placeOf(w, p); if (act.kind === 'river/withies') return riverOf(w, p.land).banks.has(c) && holdsYet(w, p, 'withies') > 0 ? [{ do: 'goods', at: p.id, what: 'withies', n: 1 }] : [];
  if (act.kind === 'river/lay-down') { const g = sweeps(p.load); return loads(g) ? [...GOODS.filter((k) => g[k]).map((what): Effect => ({ do: 'goods', at: p.id, what, n: -g[what]! })), { do: 'thing', kind: 'hands/heap', land: p.land, at: c, more: { town: p.stays ?? p.town, ...(p.trip ? { trip: p.trip } : {}), holds: g } }] : []; }
  if (p.land !== HOME) return []; const { places } = w.lands[HOME].survey;
  switch (act.kind) {
    case 'river/lay': { const t = treeFor(w, p, c); return t && !noAxe(w, p) ? [{ do: 'fell', land: HOME, tree: t[0] }, trunk(w, t[1]), ...felled(w, p)] : []; }
    case 'river/drag': { const l = drags(w, p, c) ? forDrag(w, c) : []; return sum(l, 'wood') < DRAG ? [] : [...pay(l, { wood: DRAG }), trunk(w, places.narrows!)]; }
    case 'river/roll': { const x = w.things[act.on as ThingId]; return x?.kind === 'river/trunk' && !onLine(w) ? [{ do: 'gone', id: x.id }] : []; }
    case 'river/tie': {
      if (places.landing === undefined || places.over === undefined || apart2(c, places.landing) > 16 || sideOf(w, HOME, c) !== sideOf(w, HOME, places.landing) || thingsOf(w, HOME, 'river/raft').length >= RAFTS) return []; const l = forRaft(w); if (!enough(l, RAFT)) return [];
      return [...pay(l, RAFT), { do: 'thing', kind: 'river/raft', land: HOME, at: places.landing, more: { n: { side: sideOf(w, HOME, places.landing), grade: others.jobs.makes(w, p.id, 'river/raft') ?? 'rough', made: w.t } } }, { do: 'news', weight: 2, who: [p.id], at: places.landing, land: HOME, say: say('raft-ready') }];
    }
    case 'river/ride': {
      const x = w.things[act.on as ThingId]; if (x?.kind !== 'river/raft' || x.n.side !== sideOf(w, HOME, c) || apart2(x.at, c) > 9) return []; const who = goers(w, p, x); const to = otherEnd(w, x);
      const out: Effect[] = who.map((q) => ({ do: 'move', who: q.id, land: HOME, at: to })); for (const q of who) if (!q.by && !q.squad) out.push({ do: 'plan', who: q.id, plan: rest(to) });
      out.push({ do: 'set', id: x.id, set: { at: to, n: { side: across(x.n.side as Bank), rode: w.t } } }); if (!sliceOf(w).over && seen(w)) out.push(...ended(w, who, to)); return out;
    }
    case 'river/bridge': {
      if (!byNarrows(w, p, c, 25) || thingsOf(w, HOME, 'river/bridge').length || !others.jobs.makes(w, p.id, 'river/bridge')) return []; const l = forBridge(w); if (sum(l, 'stone') < STONE) return [];
      return [...pay(l, { stone: STONE }), { do: 'thing', kind: 'river/bridge', land: HOME, at: places.narrows!, more: { way: { cells: riverOf(w, HOME).road, pace: 100, cart: 1, beast: 1 }, n: { made: w.t } } }, ...thingsOf(w, HOME, 'river/trunk').map((x): Effect => ({ do: 'gone', id: x.id }))]; // the new way first, so that nobody on the old one is moved
    }
  }
  return [];
}
/** Whoever was taken along stays a while, or they would wade straight home. */
const rest = (at: Cell, why = 'landed', ticks = 2 * HOUR): Plan => ({ from: 'river', why: say(why), steps: [{ do: 'wait', ticks }], gone: 0, start: at });

/* ---- for people nobody steers: only what somebody has begun ---- */
function tasks(w: World, town: Town): Task[] {
  if (town.land !== HOME || !w.lands[HOME]) return []; const { landing, narrows } = w.lands[HOME].survey.places; const out: Task[] = []; const begun = (kind: Kind, at: Cell): boolean => (w.done[`${HOME}|${kind}|${at}`] ?? 0) > 0; const near = (at: Cell): boolean => sideOf(w, HOME, heartOf(w, town)) === sideOf(w, HOME, at);
  const task = (what: string, at: Cell, key: string, need: number): Task => ({ id: `river/${what}-${HOME}`, town: town.id, why: say(key), steps: [{ do: 'go', to: at }, { do: 'act', act: { kind: `river/${what}`, on: at, need, trade: 'builder' } }], hands: 2, rank: 5, trade: 'builder' });
  if (landing !== undefined && w.lands[HOME].survey.places.over !== undefined && near(landing) && begun('river/tie', landing) && thingsOf(w, HOME, 'river/raft').length < RAFTS && enough(forRaft(w), RAFT)) out.push(task('tie', landing, 'tying', TIE));
  if (narrows !== undefined && near(narrows) && begun('river/bridge', narrows) && !thingsOf(w, HOME, 'river/bridge').length && sum(forBridge(w), 'stone') >= STONE && peopleIn(w, HOME).some((p) => p.town === town.id && isGrown(w, p) && others.jobs.makes(w, p.id, 'river/bridge'))) out.push(task('bridge', narrows, 'building', BRIDGE));
  return out;
}

/** Where to stand to fell the tree nearest to the narrows across: beside it, and not between it and the water. */
const ringTree = (w: World): Survey['trees'][number] | undefined => { const na = w.lands[HOME].survey.places.narrows; return na === undefined ? undefined : tallLeft(w, HOME).reduce<Survey['trees'][number] | undefined>((a, b) => (!a || apart2(b[1], na) < apart2(a[1], na) ? b : a), undefined); };
const stands = new WeakMap<Survey, Map<number, Cell>>();
function treeStand(w: World): Cell | null {
  const t = ringTree(w); if (!t) return null;
  const s = w.lands[HOME].survey; let m = stands.get(s); if (!m) stands.set(s, m = new Map()); const had = m.get(t[0]); if (had !== undefined) return had; const k = riverOf(w, HOME); const least = toWater(k, t[1]); let best = t[1]; let bd = 1e9; const good = (c: Cell): boolean => '.w'.includes(letter(w, HOME, c) ?? '#') && toWater(k, c) >= least && sideOf(w, HOME, c) === sideOf(w, HOME, t[1]);
  for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) { const c = t[1] + dv * WIDE + du; const d = apart2(c, t[1]); if (d === 0 || d > 5 || !good(c)) continue; let n = 0; for (const e of [1, -1, WIDE, -WIDE, WIDE + 1, WIDE - 1, 1 - WIDE, -WIDE - 1]) if (good(c + e)) n++; const k1 = d - n * 10; if (k1 < bd) { best = c; bd = k1; } } // where most of the ground around will do as well: nobody stops on the very cell
  m.set(t[0], best); return best;
}

/** There is a house, or a shelter and a fire and nothing being built: before that the first days have other things to say than how to get over. */
const roofed = (w: World): boolean => thingsOf(w, HOME, 'homes/house').length > 0 || (!thingsOf(w, HOME, 'homes/site').some(isComing) && thingsOf(w, HOME, 'homes/shelter').length > 0 && thingsOf(w, HOME, 'hands/fire').length > 0);
/** One line, by where whoever is being controlled stands: what is in the way, and what wading takes, before it takes it. */
function goal(w: World): Goal | null {
  const l = w.lands[HOME]; if (!l || !others.life.met(w)) return null; const { landing, shallows } = l.survey.places; const me = steered(w)[0]; const c = me && me.land === HOME ? placeOf(w, me) : null; const { ford, banks } = riverOf(w, HOME); const high = waters(w);
  if (high && c !== null && (banks.has(c) || ford.some((x) => apart2(x, c) <= 64))) return { say: say(high === 2 ? 'high' : 'rises'), land: HOME, at: wayOf(w, HOME)?.at ?? shallows ?? c, now: 1 }; if (sliceOf(w).over) return null;
  const way = wayOf(w, HOME); const raft = thingsOf(w, HOME, 'river/raft')[0]; const boat = thingsOf(w, HOME, 'jobs/boat')[0]; const at = way ? way.at : raft ? raft.at : boat ? boat.at : treeStand(w) ?? landing; if (at === undefined) return null;
  if (me && c !== null && shallows !== undefined && ford.some((x) => apart2(x, c) <= 25)) { if (risks(me.load) && !me.pulls) return { say: say('one-load'), land: HOME, at }; }
  if (!way && !raft && !boat && !roofed(w)) return null;
  const { far } = riverOf(w, HOME); if (!way && !raft && !boat && c !== null && far !== null && sideOf(w, HOME, c) === sideOf(w, HOME, far)) return { say: say('way-log'), land: HOME, at: stand(w, HOME, far) }; // the big tree stands over there
  return { say: say(way ? (way.kind === 'river/bridge' ? 'bridge-stands' : 'trunk-lies') : raft ? 'raft-lies' : boat ? 'boat-lies' : treeStand(w) !== null ? 'way-over' : 'way-raft'), land: HOME, at };
}

/** Somebody who builds well has mended a rough raft: it takes three and not two. */
function entry(w: World, e: PartEntry & { by: string }): Effect[] { const x = e.k === 'river/sound' && e.by === 'u0' && typeof e.d === 'string' && Object.hasOwn(w.things, e.d) ? w.things[e.d as ThingId] : null; return x?.kind === 'river/raft' && x.n.grade === 'rough' ? [{ do: 'set', id: x.id, set: { n: { grade: 'sound' } } }] : []; }

export const part: Part = {
  name: 'river', version: 2, text,
  things: { stack: { label: 'Pile of logs' }, 'old-trunk': { label: 'Broken log' }, trunk: { label: 'Log over the river' }, raft: { label: 'Raft' }, bridge: { label: 'Bridge' }, high: { label: 'High water' }, afloat: { label: 'Swept off' } },
  offers: offersFor, ready, done, tasks, entry, dawn, hour, goal,
  tick(w, land) {
    const first = left(w, land); if (first.length) return first; const out = wading(w, land); for (const x of thingsOf(w, land, 'river/afloat')) if (w.t - Number(x.n.t) >= DRIFT) out.push({ do: 'gone', id: x.id });
    if (land === HOME && w.t % 5 === 0) out.push(...watched(w), ...givenUp(w)); return out;
  },
};
export const offers = { crossings, dry, by };

/* The boar in the thicket: his ground, his charge, the hurdles, the berries. He never comes after anybody: whoever is on the grass is safe from him. */
import {
  HIGH, WIDE,
  type Act, type Cell, type Effect, type Goal, type Good, type Goods, type Ground, type Kind, type LandId, type Offer, type Part, type Person, type PartEntry, type PersonId, type PlayerId, type Say, type Step, type Survey, type Task, type Thing, type ThingId, type Tick, type Town, type World,
} from '../../types.ts';
import { EDIBLE, PACE, SLANT, STRAIGHT, apart2, dayOf, field, gridOf, heartOf, holdsYet, isDark, isGrown, litAt, openAt, paceOf, peopleIn, pickOf, placeOf, pathOf, reach, sideOf, steered, storeBy, thingsOf, type Mode } from '../../core.ts';
import { fencesIn, squeezed } from '../../building.ts';
import { harms } from '../../closed.ts';
import { FULL as BUSY, armed, frees, full, has, needs, wields } from '../../having.ts';
import { offers as others } from '../../offers.ts';
import { text } from './words.ts';

/* While the game is closed he is only in his lair, and he digs in no field near home (closed.ts). Berries grow; work on the fence and picking off his ground go on. */

const HOME: LandId = 'l0_0'; const BERRIES: Good = 'food'; // what a bush gives
/** What he eats: all that people can, and raw meat before it, which they can't. */
const BAIT: readonly Good[] = ['meat', ...EDIBLE]; const baits = (g: Goods | undefined): Good | undefined => g && BAIT.find((k) => g[k]);
export const NEED = { pick: 600, withies: 60, hurdle: 266, strike: 40, shoot: 120, wear: 40, fill: 60, feed: 20 } as const;
export const GIVES = 2; const FULL = 4; export const HITS = 4; const MEAT = 4;
const SCRAPE = 40; const DAZED = 80; const HELD = 120; const PAUSE = 20; const RUN = 4; const TROT = 8; const EATS = 800; const FADES = 80; // ticks. HELD: how much longer a thrust already begun keeps him where he is
const GROUND = 20; const SEES = 9; const EATING = 4; const REACH = 5; const SMELLS = 32; const FIRE = 72; // squares of cells

/** `state`: 0 he is there, 1 fenced, 2 dead or gone. `dug`: he has been in a field. `seen`: it has been said once that he is there. `got`: berries were picked on his ground. */
export interface Plot { state: 0 | 1 | 2; dug: 0 | 1; seen: 0 | 1; got?: 1 }
type Slice = Partial<Record<LandId, Plot>>; const NEW: Plot = { state: 0, dug: 0, seen: 0 }; const NONE: never[] = [];
export const plotOf = (w: Readonly<World>, land: LandId): Plot => (w.slices.boar as Slice | undefined)?.[land] ?? NEW;
const keep = (w: World, land: LandId, set: Partial<Plot>): Effect => ({ do: 'slice', value: { ...(w.slices.boar as Slice | undefined), [land]: { ...plotOf(w, land), ...set } } });
const say = (key: string, more?: Say['with']): Say => ({ key: `boar/${key}`, ...(more ? { with: more } : {}) });
const no = (id: string): number => Number(id.slice(1));
const listed = (l: unknown): string[] => (l ? String(l).split(',') : []);

/* ---- where things are: from the survey alone, worked out once for each ---- */
export interface Lie { at: Cell; d: number; p: number; home: Cell; line: Cell[]; lair: Cell; bushes: Cell[]; ground: Cell[]; trees: Map<Cell, number[]> }
const lies = new WeakMap<Survey, Lie | null>();
const along = (k: Pick<Lie, 'at' | 'd'>, c: Cell): number => { const du = (c % WIDE) - (k.at % WIDE); const dv = Math.floor(c / WIDE) - Math.floor(k.at / WIDE); return Math.abs(k.d) === 1 ? du * k.d : dv * Math.sign(k.d); }; // cells towards home
const beside = (k: Pick<Lie, 'at' | 'p'>, c: Cell): number => (k.p === 1 ? (c % WIDE) - (k.at % WIDE) : Math.floor(c / WIDE) - Math.floor(k.at / WIDE)); // cells along the line
export function lieOf(w: Readonly<World>, land: LandId): Lie | null {
  const s = w.lands[land]?.survey; if (!s) return null; const had = lies.get(s); if (had !== undefined) return had; const { thicket, home } = s.places; if (thicket === undefined || home === undefined) { lies.set(s, null); return null; }
  const du = (home % WIDE) - (thicket % WIDE); const dv = Math.floor(home / WIDE) - Math.floor(thicket / WIDE); const byU = Math.abs(du) >= Math.abs(dv); const d = byU ? (du < 0 ? -1 : 1) : dv < 0 ? -WIDE : WIDE; const p = byU ? WIDE : 1; const k = { at: thicket, d, p };
  const line = Array.from({ length: 9 }, (_, i) => thicket + (i - 4) * p); const letters = gridOf(w as World, land).ground; const side = sideOf(w as World, land, thicket); const trees = new Map<Cell, number[]>(); for (const [id, c] of s.trees) { const l = trees.get(c); if (l) l.push(id); else trees.set(c, [id]); }
  const ground: Cell[] = []; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) if (u * u + v * v <= GROUND) ground.push(thicket + v * WIDE + u);
  /** The nearest to where it is meant, in the same half and off the line: where no tree stands, if there is such a cell, and not close to another. */
  const taken: Cell[] = []; const put = (want: Cell): Cell => {
    const half = along(k, want) > 0; const ok = ground.filter((c) => PACE[letters[c] as Ground].beast && sideOf(w as World, land, c) === side && (along(k, c) > 0) === half && along(k, c) !== 0); const near = (l: Cell[]) => l.sort((a, b) => apart2(a, want) - apart2(b, want) || a - b)[0];
    const c = near(ok.filter((x) => !trees.has(x) && taken.every((y) => apart2(x, y) > 2))) ?? near(ok.filter((x) => !taken.includes(x))) ?? want; taken.push(c); return c;
  };
  const lair = put(thicket - 2 * d); const bushes = [2 * d - 2 * p, 2 * d, 2 * d + 2 * p, -2 * d - 2 * p, -4 * d, -2 * d + 2 * p].map((x) => put(thicket + x));
  const out: Lie = { ...k, home, line, lair, bushes, ground, trees }; lies.set(s, out); return out;
}
const boarOf = (w: Readonly<World>, land: LandId): Thing | null => thingsOf(w as World, land, 'boar/boar')[0] ?? null;
/** A cell of the line that nobody gets through: a hurdle stands there, or it was never open. */
const barred = (w: World, land: LandId, c: Cell): boolean => !openAt(w, land, c);
/** Behind a piece of the fence, on the side of home. */
const behind = (w: World, land: LandId, k: Lie, c: Cell): boolean => { const t = beside(k, c); return along(k, c) > 0 && t >= -4 && t <= 4 && (plotOf(w, land).state === 1 || barred(w, land, k.line[t + 4])); };
/** Food there he does not go for: beyond a closed fence, or behind a hurdle that stands. Water across the line is no hurdle. */
const past = (w: World, land: LandId, k: Lie, c: Cell): boolean => { if (along(k, c) <= 0) return false; const at = k.line[beside(k, c) + 4]; return plotOf(w, land).state === 1 || (at !== undefined && thingsOf(w, land, 'boar/hurdle').some((h) => h.at === at)); };
/** Is this his ground? What is behind the fence is not. */
export function minds(w: World, land: LandId, c: Cell): boolean { const k = lieOf(w, land); return !!k && apart2(c, k.at) <= GROUND && plotOf(w, land).state < 2 && !!boarOf(w, land) && !behind(w, land, k, c); }
/** What is open of the line, the next cell for a hurdle first: from the ends to the middle, the positive end first. Where water lies beside an end, the other end begins. */
const ORDER = [4, -4, 3, -3, 2, -2, 1, -1, 0] as const;
export function openLine(w: World, land: LandId): number[] {
  const k = lieOf(w, land); if (!k || plotOf(w, land).state !== 0 || !boarOf(w, land)) return []; const l = ORDER.filter((t) => !barred(w, land, k.line[t + 4])); const i = l.findIndex((t) => standFor(w, land, t) !== null); return i > 0 ? [l[i], ...l.filter((_, j) => j !== i)] : l;
}
const treeAt = (w: World, land: LandId, k: Lie, c: Cell): boolean => !!k.trees.get(c)?.some((id) => !w.lands[land].felled.includes(id));
/** Where to stand to set the hurdle at `t` without setting foot on his ground: behind the last one, or on the grass. */
export function standFor(w: World, land: LandId, t: number): Cell | null {
  const k = lieOf(w, land); if (!k) return null; const at = k.line[t + 4]; const want = at + (t < 0 ? -1 : 1) * k.p + k.d; let best: Cell | null = null;
  for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const c = at + v * WIDE + u; if (u * u + v * v > REACH || k.line.includes(c) || !openAt(w, land, c) || minds(w, land, c) || along(k, c) < 0 || sideOf(w, land, c) !== sideOf(w, land, at)) continue; if ((best === null || apart2(c, want) < apart2(best, want)) && reach(w, land, c, k.home)) best = c; }
  return best;
}

/* ---- what one charge costs, and who he sees ---- */
export const costs = (p: Person): number => 1 + (p.worn ? 1 : 0) + (p.trait === 'adventurous' ? 1 : 0); // the last one is the core's own, on every hurt
const doing = (p: Person): Act | null => { const s = p.plan?.steps[0]; return s?.do === 'act' && !p.mask ? s.act : null; };
const ours = (p: Person): boolean => !!doing(p)?.kind.startsWith('boar/');
/** In the squad that somebody who is being controlled leads. */
const along7 = (w: World, p: Person): boolean => { const q = p.squad && w.squads[p.squad]; return !!q && !p.by && !!w.people[q.who[0]]?.by; };
/** Only passing: on the way to somewhere off his ground. */
const passing = (w: World, land: LandId, p: Person): boolean => { const s = p.plan?.steps[0]; return s?.do === 'go' && !p.mask && !minds(w, land, s.to) && !p.plan!.steps.some((x) => x.do === 'act' && x.act.kind === 'boar/strike'); };
/** Whom he would scrape at. Whoever he has run into and who stays where they are, and does nothing, he lets be: one press costs one charge. Whoever nobody steers and who is there for something else he lets be: they come and go as other parts send them. `r2`: how close is too close whatever they do; `eats`: nothing else counts then. */
function minded(w: World, land: LandId, x: Thing, p: Person, r2 = SEES, eats = false): boolean {
  if (p.down !== null || p.land !== land || !(p.by || ours(p) || along7(w, p)) || passing(w, land, p)) return false; const c = placeOf(w, p); if (!ours(p) && listed(x.n.left).includes(`${p.id}:${c}`)) return false; return minds(w, land, c) && (apart2(c, x.at) <= r2 || (!eats && ours(p)));
}
const near = (w: World, land: LandId, c: Cell, r2: number, ok: (p: Person) => boolean): Person[] => peopleIn(w, land).filter((p) => p.down === null && ok(p) && apart2(placeOf(w, p), c) <= r2);

/* ---- how he moves ---- */
const be = (w: World, x: Thing, is: string, ticks: number, more: Record<string, number | string> = {}, at: Cell = x.at): Effect => ({ do: 'set', id: x.id, set: { at, n: { is, from: at, to: at, t0: w.t, t1: w.t + ticks, way: '', ...more } } });
const go = (w: World, x: Thing, is: 'back' | 'walk' | 'round' | 'run' | 'charge', way: Cell[], more: Record<string, number | string> = {}): Effect => { const pace = is === 'run' || is === 'charge' ? RUN : TROT; return be(w, x, is, (way.length - 1) * pace, { to: way[way.length - 1], way: way.join(), ...more }); };
/** The cells of a walk of his, both ends in it; null when there is no way or it is too long. */
function wayTo(w: World, land: LandId, from: Cell, to: Cell, most = 40): Cell[] | null {
  if (!openAt(w, land, to, 'beast') || !openAt(w, land, from, 'beast')) return null; const f = field(w, land, to, from, 'beast'); if (f[from] >= 0x3fffffff) return null; const out = [from];
  for (let c = from; c !== to;) { let n = c; const u = c % WIDE; const v = Math.floor(c / WIDE); for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const y = c + dv * WIDE + du; if (u + du >= 0 && v + dv >= 0 && u + du < WIDE && v + dv < HIGH && f[y] < f[n] && !squeezed(w, land, c, y)) n = y; } if (n === c || out.length > most) return null; out.push(n); c = n; }
  return out;
}
const home = (w: World, land: LandId, k: Lie, x: Thing): Effect => { const l = wayTo(w, land, x.at, k.lair); return l && l.length > 1 ? go(w, x, 'back', l) : be(w, x, 'stand', l ? 0 : 200); };
/** The straight line he runs along, from his cell through theirs: up to a tree or a hurdle, or to the edge of his ground. `stops`: something he runs into. */
export function chargeOf(w: World, land: LandId, k: Lie, from: Cell, through: Cell): { way: Cell[]; stops: boolean } {
  let du = (through % WIDE) - (from % WIDE); let dv = Math.floor(through / WIDE) - Math.floor(from / WIDE); if (!du && !dv) { du = Math.abs(k.d) === 1 ? k.d : 0; dv = Math.abs(k.d) === 1 ? 0 : Math.sign(k.d); }
  const m = Math.max(Math.abs(du), Math.abs(dv)); const way = [from]; let on = minds(w, land, from);
  for (let i = 1; i < 12; i++) {
    const u = (from % WIDE) + Math.trunc((i * du) / m); const v = Math.floor(from / WIDE) + Math.trunc((i * dv) / m); if (u < 0 || v < 0 || u >= WIDE || v >= HIGH) break; const c = v * WIDE + u; if (apart2(c, from) > FIRE) break;
    if (treeAt(w, land, k, c) || !openAt(w, land, c, 'beast') || squeezed(w, land, way[i - 1], c)) return { way, stops: true }; const his = minds(w, land, c); if ((on && !his) || apart2(c, k.home) <= FIRE) break; on ||= his; way.push(c);
  }
  return { way, stops: false };
}
/** Would his line from `from` reach whoever stands on `c`? */
const meets = (w: World, land: LandId, k: Lie, from: Cell, c: Cell): boolean => chargeOf(w, land, k, from, c).way.some((q, i) => i > 0 && apart2(q, c) <= 1);
/** The way he goes round, over his own ground, until nothing stands between him and `c`: only his own cell when nothing does already, null when there is no such place. */
function round(w: World, land: LandId, k: Lie, x: Thing, c: Cell): Cell[] | null {
  if (meets(w, land, k, x.at, c)) return [x.at]; if (x.n.is === 'round' && meets(w, land, k, Number(x.n.to), c)) return listed(x.n.way).map(Number).slice(listed(x.n.way).map(Number).indexOf(x.at));
  for (const g of k.ground.filter((q) => q !== c && apart2(q, c) <= SEES && openAt(w, land, q, 'beast') && minds(w, land, q) && meets(w, land, k, q, c)).sort((a, b) => apart2(a, x.at) - apart2(b, x.at) || a - b)) { const way = wayTo(w, land, x.at, g, 14); if (way) return way; } return null;
}
/** He has run against a tree, a hurdle or water. It is said to whoever he ran at. */
const stunned = (w: World, land: LandId, x: Thing, at: Cell): Effect[] => { const p = w.people[x.n.who as PersonId]; return [...(p?.by ? [{ do: 'news', weight: 2, who: [p.id], at, land, say: say('stunned', { name: p.name }) } satisfies Effect] : []), be(w, x, 'dazed', DAZED, { struck: '' }, at)]; };
const charge = (w: World, land: LandId, k: Lie, x: Thing, p: Person): Effect[] => { const { way, stops } = chargeOf(w, land, k, x.at, placeOf(w, p)); if (way.length < 2) return stops ? stunned(w, land, x, x.at) : [be(w, x, 'stand', PAUSE)]; return [go(w, x, 'charge', way, { ends: stops ? 1 : 0, near: near(w, land, x.at, 144, () => true).map((q) => q.id).join() })]; };

/** Is a good hunter with a spear close by, who turns him once? */
const turned = (w: World, land: LandId, at: Cell): boolean => !!w.rules.jobs && near(w, land, at, 64, (q) => wields(w, q, 'spear') && others.jobs.level(w, q.id, 'hunter') >= 5).length > 0;
/** He runs into somebody. */
function ran(w: World, land: LandId, x: Thing, at: Cell, p: Person): Effect[] {
  let n = p.worn ? 2 : 1; let spared = Number(x.n.spared); const out: Effect[] = [];
  if (!spared && turned(w, land, at)) { spared = 1; n--; }
  const lost = n > 0 ? n + (p.trait === 'adventurous' ? 1 : 0) : 0; if (n > 0) out.push({ do: 'hurt', who: p.id, n, how: say('charged') });
  const a = doing(p); if (a && a.kind !== 'boar/strike') out.push({ do: 'move', who: p.id, land, at: placeOf(w, p) }); // whatever they were at, they are out of it
  if (p.by) out.push({ do: 'news', weight: 2, who: [p.id], at, land, say: lost ? say('ran-into', { name: p.name, n: lost }) : say('turned', { name: p.name }) });
  return [...out, be(w, x, wields(w, p, 'spear') ? 'dazed' : 'stand', wields(w, p, 'spear') ? DAZED : PAUSE, { spared, struck: '', hit: p.id, when: w.t, left: [...listed(x.n.left).filter((q) => !q.startsWith(`${p.id}:`)), `${p.id}:${placeOf(w, p)}`].slice(-12).join() }, at)];
}
/** Four thrusts or arrows are the end of him. */
function dead(w: World, land: LandId, x: Thing, p: Person): Effect[] {
  const town = p.stays ?? p.town; const out: Effect[] = [be(w, x, 'down', FADES, { hits: HITS }), { do: 'thing', kind: 'hands/heap', land, at: x.at, more: { town, ...(p.trip ? { trip: p.trip } : {}), holds: { meat: MEAT } } }, { do: 'thing', kind: 'boar/hide', land, at: x.at, more: { n: { what: 'hide' } } }, keep(w, land, { state: 2 }), { do: 'deed', who: p.id, n: 2, say: say('dead', { name: p.name }) }];
  const with_ = near(w, land, x.at, 64, (q) => q !== p && q.id !== p.id && armed(q)); for (const q of with_) out.push({ do: 'deed', who: q.id, n: 1, say: say('dead', { name: q.name }) });
  return [...out, { do: 'news', weight: 3, who: [p.id, ...with_.map((q) => q.id)], at: x.at, land, say: say('dead', { name: p.name }) }];
}
function hit(w: World, p: Person, x: Thing): Effect[] { const hits = Number(x.n.hits) + 1; return hits >= HITS ? dead(w, p.land, x, p) : [{ do: 'set', id: x.id, set: { n: { hits, left: '', struck: [...listed(x.n.struck), p.id].join() } } }]; }
/** With two wounds a torch is enough: he makes off, and nothing is left of him. */
function off(w: World, land: LandId, k: Lie, x: Thing, p: Person): Effect[] {
  let way = [x.at]; for (let i = 1, c = x.at; i < 14; i++) { c -= k.d; const v = Math.floor(c / WIDE); if (v < 1 || v >= HIGH - 1 || c % WIDE < 1 || c % WIDE >= WIDE - 1 || !openAt(w, land, c, 'beast')) break; way = [...way, c]; }
  return [go(w, x, 'run', way), keep(w, land, { state: 2 }), { do: 'deed', who: p.id, n: 1, say: say('gone', { name: p.name }) }, { do: 'news', weight: 3, who: [p.id], at: x.at, land, say: say('gone', { name: p.name }) }];
}
/** Something to eat on his ground, or on the grass beside it, and not behind the fence: the nearest. So he can be fed without setting foot there. */
function bait(w: World, land: LandId, k: Lie, x: Thing): { heap: Thing; way: Cell[] } | null {
  const l = thingsOf(w, land, 'hands/heap').filter((h) => apart2(h.at, k.at) <= SMELLS && !!baits(h.holds) && apart2(h.at, k.home) > FIRE && !past(w, land, k, h.at)).sort((a, b) => apart2(a.at, x.at) - apart2(b.at, x.at) || no(a.id) - no(b.id));
  for (const heap of l) { const way = wayTo(w, land, x.at, heap.at, 24); if (way) return { heap, way }; } return null;
}

/** Where food goes that is thrown to him from here: onto his ground, within three cells, or at one's feet where he still smells it. */
function foodAt(w: World, land: LandId, k: Lie, c: Cell): Cell | null {
  let best: Cell | null = null; for (const g of k.ground) if (apart2(g, c) <= 9 && openAt(w, land, g, 'beast') && minds(w, land, g) && (best === null || apart2(g, c) < apart2(best, c))) best = g; if (best !== null) return best;
  return apart2(c, k.at) <= SMELLS && openAt(w, land, c, 'beast') && !past(w, land, k, c) && plotOf(w, land).state < 2 ? c : null;
}
/** One look round: whoever has a torch or a bow, whoever stands too close. Null: nothing that changes what he is at. Most people in a land are passed over without asking where they are. */
function looks(w: World, land: LandId, k: Lie, x: Thing, busy: boolean): Effect[] | null {
  const hurt = Number(x.n.hits) >= 2; let archer = false; const l: [number, Person][] = [];
  for (const p of peopleIn(w, land)) {
    if (p.down !== null) continue; if (hurt && p.hand === 'torch' && apart2(placeOf(w, p), x.at) <= 9) return off(w, land, k, x, p); if (wields(w, p, 'bow') && !archer && apart2(placeOf(w, p), x.at) <= 36) archer = true;
    if (!(p.by || p.squad || p.plan) || !minded(w, land, x, p, busy ? EATING : SEES, busy)) continue; l.push([x.n.is === 'round' && x.n.who === p.id ? -1 : apart2(placeOf(w, p), x.at), p]); // he stays with whom he set out for
  }
  if (archer) return x.at !== k.lair && x.n.is !== 'back' ? [home(w, land, k, x)] : NONE;
  for (const [, p] of l.sort((a, b) => a[0] - b[0]).slice(0, 4)) { // the nearest he can get at
    const way = round(w, land, k, x, placeOf(w, p)); if (way) return way.length < 2 ? [be(w, x, 'scrape', SCRAPE, { who: p.id })] : x.n.is === 'round' && way[way.length - 1] === Number(x.n.to) ? null : [go(w, x, 'round', way, { who: p.id })];
  }
  return null;
}
/** Whoever comes along with somebody who is being controlled, and has a spear, goes in while he is dazed. */
function helpers(w: World, land: LandId, x: Thing): Effect[] {
  const out: Effect[] = []; const struck = listed(x.n.struck); const open = [1, -1, WIDE, -WIDE, WIDE + 1, WIDE - 1, 1 - WIDE, -1 - WIDE].map((e) => x.at + e).filter((c) => openAt(w, land, c) && sideOf(w, land, c) === sideOf(w, land, x.at)); if (!open.length) return out;
  for (const p of peopleIn(w, land)) {
    if (!p.squad || !wields(w, p, 'spear') || p.health <= 4 || p.down !== null || struck.includes(p.id) || !along7(w, p) || !isGrown(w, p) || p.plan?.steps.some((s) => s.do === 'act' && s.act.kind === 'boar/strike')) continue; const c = placeOf(w, p); if (apart2(c, x.at) > 144) continue;
    const to = open.reduce((a, b) => (apart2(b, c) < apart2(a, c) ? b : a)); out.push({ do: 'plan', who: p.id, plan: { from: 'boar', why: say('going-in'), steps: [...(apart2(c, x.at) <= 2 ? [] : [{ do: 'go', to } as const]), { do: 'act', act: { kind: 'boar/strike', on: x.id, need: NEED.strike, own: 1, trade: 'hunter' } }], gone: 0, start: c } });
  }
  return out;
}

function lives(w: World, land: LandId, x: Thing): Effect[] {
  const k = lieOf(w, land); if (!k) return NONE; const { t } = w; const is = x.n.is; const t0 = Number(x.n.t0); const t1 = Number(x.n.t1); const second = t % 20 === 0;
  if (is === 'down') return t >= t1 ? [{ do: 'gone', id: x.id }] : NONE;
  if (is === 'charge' || is === 'run' || is === 'back' || is === 'walk' || is === 'round') {
    const pace = is === 'run' || is === 'charge' ? RUN : TROT; const way = listed(x.n.way).map(Number); const i = Math.floor((t - t0) / pace); const at = way[Math.min(i, way.length - 1)];
    if (is === 'run') return t >= t1 ? [{ do: 'gone', id: x.id }] : at !== x.at ? [{ do: 'set', id: x.id, set: { at } }] : NONE;
    if (is === 'charge') {
      if ((t - t0) % pace === 0 && i > 0 && i < way.length) for (const id of listed(x.n.near)) { const p = w.people[id as PersonId]; if (!p || p.down !== null || p.land !== land) continue; const c = placeOf(w, p); if (apart2(c, at) <= 1 && minds(w, land, c) && (id === x.n.who || ours(p) || !listed(x.n.left).includes(`${id}:${c}`))) return ran(w, land, x, at === c ? way[i - 1] : at, p); } // on the grass nobody is touched, and whom he lets be he runs past
      if (t >= t1) return Number(x.n.ends) ? stunned(w, land, x, at) : [be(w, x, 'stand', PAUSE, {}, at)]; return at !== x.at ? [{ do: 'set', id: x.id, set: { at } }] : NONE;
    }
    const on: Thing = at === x.at ? x : { ...x, at }; if (way.slice(i + 1).some((c) => !openAt(w, land, c, 'beast') || (is === 'round' && !minds(w, land, c)))) return [be(w, x, 'stand', 0, {}, at)]; // a hurdle has come between
    if (second || (is === 'round' && t >= t1)) { const l = looks(w, land, k, on, is === 'walk'); if (l?.length) return l; } if (t >= t1) return [is === 'walk' ? be(w, x, 'eat', EATS, {}, at) : be(w, x, 'stand', 0, {}, at)]; return at !== x.at ? [{ do: 'set', id: x.id, set: { at } }] : NONE;
  }
  if (is === 'scrape') {
    if (t < t1) return NONE; const p = w.people[x.n.who as PersonId]; if (!p || !minded(w, land, x, p) || near(w, land, x.at, 36, (q) => wields(w, q, 'bow')).length) return [be(w, x, 'stand', 0)]; return charge(w, land, k, x, p);
  }
  if (is === 'dazed') {
    if (t >= t1 && (t >= t1 + HELD || !near(w, land, x.at, REACH, (p) => doing(p)?.kind === 'boar/strike').length)) return [be(w, x, 'stand', 0)]; return second ? helpers(w, land, x) : NONE;
  }
  if (is === 'eat') {
    if (second) { const l = looks(w, land, k, x, true); if (l) return l; } const heap = thingsOf(w, land, 'hands/heap').find((h) => h.at === x.at && !!baits(h.holds)); if (!heap) return [be(w, x, 'stand', 0)];
    return t < t1 ? NONE : [{ do: 'goods', at: heap.id, what: baits(heap.holds)!, n: -1 }, be(w, x, 'eat', EATS)];
  }
  if (t < t1 || (!second && x.at === k.lair)) return NONE; // he stands
  if (second) { const seen = says(w, land, x); if (seen.length) return seen; const l = looks(w, land, k, x, false); if (l) return l; const b = bait(w, land, k, x); if (b) return [b.way.length > 1 ? go(w, x, 'walk', b.way) : be(w, x, 'eat', EATS)]; }
  return x.at === k.lair ? NONE : [home(w, land, k, x)];
}
/** Said once, when somebody who is being controlled comes in sight of him. */
function says(w: World, land: LandId, x: Thing): Effect[] {
  if (plotOf(w, land).seen) return NONE; const p = steered(w).find((q) => q.land === land && q.down === null && apart2(placeOf(w, q), x.at) <= 100); return p ? [keep(w, land, { seen: 1 }), { do: 'news', weight: 2, who: [p.id], at: x.at, land, say: say('seen', { name: p.name }) }] : NONE;
}

/** Laid out once, on the first tick or hour that is lived and not with the survey: who and what the game begins with keep their numbers. */
function first(w: World, land: LandId): Effect[] {
  if ((w.slices.boar as Slice | undefined)?.[land]) return NONE; const k = lieOf(w, land); if (!k) return NONE;
  return [keep(w, land, NEW), { do: 'thing', kind: 'boar/boar', land, at: k.lair, more: { n: { is: 'stand', from: k.lair, to: k.lair, t0: w.t, t1: w.t, way: '', hits: 0, near: '', spared: 0, struck: '', left: '' } } }, ...k.bushes.map((at): Effect => ({ do: 'thing', kind: 'boar/bush', land, at, more: { n: { left: FULL } } }))];
}
/** A land nobody looks at: he stands in his lair and hurts nobody. */
function hour(w: World, land: LandId, isNear: boolean): Effect[] {
  const l = first(w, land); if (l.length || isNear) return l; const x = boarOf(w, land); const k = x && lieOf(w, land); if (!x || !k) return NONE; if (plotOf(w, land).state === 2) return [{ do: 'gone', id: x.id }]; return x.at === k.lair && x.n.is === 'stand' ? NONE : [be(w, x, 'stand', 0, {}, k.lair)];
}
/** The fields he digs in: close to the thicket, with no fence by them or round them, the oldest first. */
export function fieldsBy(w: World, land: LandId, k: Lie): Thing[] {
  const l: Thing[] = []; for (const t of Object.values(w.towns)) if (t.land === land) l.push(...others.food.fields(w, t.id)); if (!l.length) return l; const fences = thingsOf(w, land, 'away/fence'); const round = !!fencesIn(w, land);
  return l.filter((f) => f.land === land && apart2(f.at, k.at) <= 128 && !fences.some((q) => apart2(q.at, f.at) <= 9) && (!round || reach(w, land, k.lair, f.at, 'beast'))).sort((a, b) => no(a.id) - no(b.id));
}
function dawn(w: World, land: LandId): Effect[] {
  const l = first(w, land); if (l.length) return l; const day = dayOf(w.t); const out: Effect[] = []; thingsOf(w, land, 'boar/bush').forEach((x, i) => { const left = Number(x.n.left); if (left < FULL && pickOf(w.seed, 'boar/bush', `${land}|${i}`, day, 4) === 0) out.push({ do: 'set', id: x.id, set: { n: { left: left + 1 } } }); });
  const k = lieOf(w, land); const plot = plotOf(w, land); if (!k || plot.state !== 0 || !boarOf(w, land) || !harms(w, land, k.at) || thingsOf(w, land, 'boar/hole').length || pickOf(w.seed, 'boar', land, day, 4) !== 0) return out;
  const x = fieldsBy(w, land, k)[0]; if (!x) return out;
  return [...out, { do: 'thing', kind: 'boar/hole', land, at: x.at, more: { n: { field: x.id } } }, keep(w, land, { dug: 1 }), { do: 'news', weight: 1, who: [], at: x.at, land, say: say('dug') }];
}

/* ---- what can be done from here ---- */
const roomy = (w: World, p: Person, what: Good): number => holdsYet(w, p, what);
/** What work of this part, so long, costs on this cell just now: nothing off his ground or while somebody holds a bow on him; nothing while he eats, if there is enough before him for all of it; else what a charge costs. */
function price(w: World, p: Person, c: Cell, need: number): { is: 'none' | 'eats' | 'short' | 'charge'; n: number } {
  const x = boarOf(w, p.land); if (!x || !minds(w, p.land, c) || near(w, p.land, x.at, 36, (q) => wields(w, q, 'bow')).length) return { is: 'none', n: 0 };
  const n = !x.n.spared && turned(w, p.land, c) ? (p.worn ? costs(p) - 1 : 0) : costs(p); if (n < 1) return { is: 'none', n }; const k = lieOf(w, p.land)!; const way = x.n.is === 'walk' ? listed(x.n.way).map(Number) : [x.at]; if (x.n.is === 'walk' && way.slice(Math.max(0, way.indexOf(x.at))).some((q) => apart2(q, c) <= EATING && meets(w, p.land, k, q, c))) return { is: 'charge', n }; if (!round(w, p.land, k, x, c)) return { is: 'none', n: 0 }; if (!way.includes(x.at) || (x.n.is !== 'eat' && x.n.is !== 'walk') || way.slice(way.indexOf(x.at)).some((q) => apart2(q, c) <= EATING)) return { is: 'charge', n }; // close to where he is, or comes by
  const at = x.n.is === 'eat' ? x.at : Number(x.n.to); let left = 0; for (const h of thingsOf(w, p.land, 'hands/heap')) if (h.at === at) for (const g of BAIT) left += h.holds?.[g] ?? 0; left = left * EATS - (x.n.is === 'eat' ? EATS - (Number(x.n.t1) - w.t) : 0);
  return { is: left * paceOf(w, p, 'work', litAt(w, p.land, c)) >= need * 100 ? 'eats' : 'short', n };
}
/** The words for it: as it is, while he eats, or with what a charge costs. */
const priced = (kind: string, c: ReturnType<typeof price>, plain: Say): Pick<Offer, 'say' | 'hurts'> => ({ ...(c.is === 'charge' || c.is === 'short' ? { hurts: 1 as const } : {}), say: (c.is === 'charge' ? say(`${kind}-his`, { n: c.n }) : c.is === 'short' ? say(`${kind}-short`, { n: c.n }) : c.is === 'eats' && kind === 'pick' ? say('pick-eats') : plain) });
/** He eats, or is on his way to food that lies there, or smells it and is about to go. */
const feasts = (w: World, land: LandId, k: Lie, x: Thing): boolean => x.n.is === 'eat' || x.n.is === 'walk' || (x.n.is === 'stand' && !!bait(w, land, k, x));
type Trip = { bush: Thing; to: Cell; back: Cell; way: Cell[]; out: Cell[]; off(c: Cell): boolean; c: ReturnType<typeof price> };
/** While he eats: the bush that costs least and is nearest, the way in and the way out again, neither of them close by him, and what it costs with both of them reckoned in. Null when there is no such way. */
function goPick(w: World, p: Person, k: Lie, x: Thing): Trip | null {
  const land = p.land; const c = placeOf(w, p); const back = minds(w, land, c) ? edgeFor(w, p) : c; if (back === null) return null; const his = x.n.is === 'walk' ? listed(x.n.way).map(Number) : [x.at]; const light = litAt(w, land, k.at); const pace = paceOf(w, p, 'walk', light); const work = paceOf(w, p, 'work', light); if (!pace) return null;
  const off = (q: Cell): boolean => apart2(q, k.at) > 121 || (minds(w, land, q) && his.some((h) => apart2(q, h) <= EATING)); const there = spread(w, land, c, 'foot', off); const out = back === c ? there : spread(w, land, back, 'foot', off); let best: Trip | null = null; let least = 0;
  for (const b of thingsOf(w, land, 'boar/bush')) if (Number(b.n.left) > 0) for (const e of [0, 1, -1, WIDE, -WIDE, WIDE + 1, WIDE - 1, 1 - WIDE, -1 - WIDE]) {
    const to = b.at + e; const a = there.d.get(to); const z = out.d.get(to); if (a === undefined || z === undefined || sideOf(w, land, to) !== sideOf(w, land, c)) continue; const ticks = Math.ceil(a / pace) + Math.ceil((z * 4) / (pace * 3)) + 2; const m = price(w, p, to, NEED.pick + Math.ceil((ticks * work) / 100)); if (m.is === 'charge') continue;
    const n = (m.is === 'short' ? 1e6 : 0) + ticks; if (best === null || n < least) { best = { bush: b, to, back, way: there.way(to), out: out.way(to).reverse(), off, c: m }; least = n; }
  }
  return best;
}
function offersFor(w: World, p: Person): Offer[] {
  if (p.down !== null) return []; const land = p.land; const k = lieOf(w, land); const c = placeOf(w, p); const out: Offer[] = []; const holes = thingsOf(w, land, 'boar/hole'); const hides = thingsOf(w, land, 'boar/hide'); if ((!k || apart2(c, k.at) > 225) && !holes.length && !hides.length) return out;
  const side = sideOf(w, land, c); const close = (at: Cell, r2: number): boolean => apart2(at, c) <= r2 && sideOf(w, land, at) === side; const add = (act: Omit<Act, 'kind'> & { kind: Kind }, rank: number, more: Partial<Offer> = {}): void => { out.push({ act, say: { key: act.kind }, ...more, rank: more.whyNot ? 9 : rank }); };
  const late = (n: number): number => (isDark(w.t) ? Math.max(6, n) : n); // in the dark a light and a bed come first
  for (const x of hides) if (isGrown(w, p) && close(x.at, REACH)) add({ kind: 'boar/wear', on: x.id, need: NEED.wear, own: 1 }, 3, p.wear ? { say: say('wear-instead', { what: String(x.n.what), old: p.wear }) } : { say: say('wear', { what: String(x.n.what) }) });
  for (const x of holes) if (close(x.at, REACH)) add({ kind: 'boar/fill', on: x.id, need: NEED.fill }, 3);
  if (!k || apart2(c, k.at) > 225) return out; const plot = plotOf(w, land);
  const bush = thingsOf(w, land, 'boar/bush').filter((x) => Number(x.n.left) > 0 && close(x.at, 2)).sort((a, b) => apart2(a.at, c) - apart2(b.at, c) || no(a.id) - no(b.id))[0];
  if (bush) add({ kind: 'boar/pick', on: bush.id, need: NEED.pick, own: 1, trade: 'forager' }, late(3), roomy(w, p, BERRIES) < 1 ? { is: 'pick', whyNot: BUSY } : { is: 'pick', ...priced('pick', price(w, p, c, NEED.pick), say('pick')) });
  if (plot.state === 2) return out; const x = boarOf(w, land); if (!x) return out; const eats = plot.state === 0 && feasts(w, land, k, x);
  const far = !bush && eats && apart2(c, k.at) <= 100 && !p.pulls ? goPick(w, p, k, x) : null; if (far) add({ kind: 'boar/pick', on: far.bush.id, need: NEED.pick, own: 1, trade: 'forager' }, 2, { give: { k: 'boar/go-pick', d: { on: far.bush.id } }, is: 'pick', ...(roomy(w, p, BERRIES) < 1 ? { whyNot: BUSY } : priced('pick', far.c, say('pick'))) });
  if (minds(w, land, c) || k.ground.some((g) => apart2(g, c) <= 4 && minds(w, land, g))) { if (roomy(w, p, 'withies') >= 1) add({ kind: 'boar/withies', on: c, need: NEED.withies, own: 1 }, 7, priced('withies', price(w, p, c, NEED.withies), say('withies'))); }
  const bite = baits(p.load); const to = bite ? foodAt(w, land, k, c) : null; if (bite && to !== null && isGrown(w, p)) add({ kind: 'boar/feed', on: to, need: NEED.feed, own: 1 }, eats ? 9 : late(2), { say: say('feed', { what: bite }), cost: { [bite]: 1 }, ...(minds(w, land, c) ? { whyNot: say('from-the-grass') } : {}) });
  if (!isGrown(w, p)) return out;
  const open = openLine(w, land); if (open.length && p.load.wood && !close(k.line[open[0] + 4], REACH) && apart2(c, k.at) <= 144) add({ kind: 'boar/hurdle', on: k.line[open[0] + 4], need: NEED.hurdle, trade: 'builder' }, 9, { say: say('hurdle', { n: open.length }), cost: { wood: 1 }, whyNot: say('at-the-ring') });
  if (open.length && close(k.line[open[0] + 4], REACH)) add({ kind: 'boar/hurdle', on: k.line[open[0] + 4], need: NEED.hurdle, trade: 'builder' }, late(2), { ...priced('hurdle', price(w, p, c, NEED.hurdle), open.length === 1 ? say('hurdle-last') : say('hurdle', { n: open.length })), cost: { wood: 1 }, ...(!p.load.wood ? { whyNot: needs('wood', 1) } : taken(w, land, k.line[open[0] + 4]) ? { whyNot: say('in-the-way') } : {}) });
  if (x.n.is === 'dazed' && close(x.at, REACH) && !listed(x.n.struck).includes(p.id)) { const h = price(w, p, c, 0); const n = HITS - Number(x.n.hits); add({ kind: 'boar/strike', on: x.id, need: NEED.strike, own: 1, trade: 'hunter' }, 1, has(p, 'spear') && full(w, p) ? { say: say('strike', { n }), whyNot: BUSY } : has(p, 'spear') ? { ...(n > 1 && h.is === 'charge' ? { hurts: 1 as const } : {}), say: n < 2 ? say('strike-last') : h.is === 'charge' ? say('strike-his', { n, h: h.n }) : say('strike', { n }) } : { whyNot: say('needs-spear') }); }
  if (x.n.is !== 'dazed' && has(p, 'spear') && close(x.at, 36)) add({ kind: 'boar/strike', on: x.id, need: NEED.strike, own: 1, trade: 'hunter' }, 9, { say: say('strike', { n: HITS - Number(x.n.hits) }), whyNot: say('not-dazed') });
  if (has(p, 'bow') && close(x.at, 36)) add({ kind: 'boar/shoot', on: x.id, need: NEED.shoot, own: 1, trade: 'hunter' }, 1, { say: say('shoot', { n: HITS - Number(x.n.hits) }), ...(full(w, p) ? { whyNot: BUSY } : {}) });
  return out;
}
/** Does anybody, or he, stand on that cell? */
function taken(w: World, land: LandId, at: Cell): boolean { const x = boarOf(w, land); return (!!x && (x.at === at || listed(x.n.way).includes(String(at)))) || peopleIn(w, land).some((q) => placeOf(w, q) === at); }
function ready(w: World, p: Person, act: Act): boolean {
  if (act.kind === 'boar/pick') return roomy(w, p, BERRIES) >= 1; if (act.kind !== 'boar/hurdle') return true;
  return !!p.load.wood && !taken(w, p.land, act.on as Cell);
}
function done(w: World, p: Person, act: Act): Effect[] {
  const land = p.land; const c = placeOf(w, p); const k = lieOf(w, land); const x = typeof act.on === 'string' ? w.things[act.on as ThingId] : undefined; const by = (r2: number): boolean => !!x && x.land === land && x.kind.startsWith('boar/') && apart2(x.at, c) <= r2 && sideOf(w, land, x.at) === sideOf(w, land, c);
  switch (act.kind) {
    case 'boar/pick': {
      const n = Math.min(GIVES, roomy(w, p, BERRIES)); if (!x || x.kind !== 'boar/bush' || !by(2) || Number(x.n.left) < 1 || n < 1) return [];
      return [...(minds(w, land, x.at) && !plotOf(w, land).got ? [keep(w, land, { got: 1 })] : []), { do: 'set', id: x.id, set: { n: { left: Number(x.n.left) - 1 } } }, { do: 'goods', at: p.id, what: BERRIES, n }, ...(n < GIVES ? [{ do: 'thing', kind: 'hands/heap', land, at: c, more: { town: p.stays ?? p.town, ...(p.trip ? { trip: p.trip } : {}), holds: { [BERRIES]: GIVES - n } } } as const] : [])];
    }
    case 'boar/feed': { const bite = baits(p.load); const to = k && plotOf(w, land).state < 2 ? foodAt(w, land, k, c) : null; return !bite || to === null ? [] : [{ do: 'pay', at: p.id, cost: { [bite]: 1 }, then: [{ do: 'thing', kind: 'hands/heap', land, at: to, more: { town: p.stays ?? p.town, ...(p.trip ? { trip: p.trip } : {}), holds: { [bite]: 1 } } }] }]; }
    case 'boar/withies': return k && plotOf(w, land).state < 2 && apart2(c, k.at) <= 49 && roomy(w, p, 'withies') >= 1 ? [{ do: 'goods', at: p.id, what: 'withies', n: 1 }] : [];
    case 'boar/hurdle': {
      const open = openLine(w, land); if (!k || !open.length || k.line[open[0] + 4] !== act.on || apart2(act.on as Cell, c) > REACH) return []; const then: Effect[] = [{ do: 'thing', kind: 'boar/hurdle', land, at: act.on as Cell, more: { shut: [act.on as Cell], n: { flat: k.p === 1 ? 1 : 0 } } }];
      if (open.length === 1) then.push(keep(w, land, { state: 1 }), { do: 'deed', who: p.id, n: 1, say: say('fenced', { name: p.name }) }, { do: 'news', weight: 2, who: [p.id], at: k.at, land, say: say('fenced', { name: p.name }) }); return [{ do: 'pay', at: p.id, cost: { wood: 1 }, then }];
    }
    case 'boar/strike': return x?.kind === 'boar/boar' && by(REACH) && x.n.is === 'dazed' && wields(w, p, 'spear') && !listed(x.n.struck).includes(p.id) ? [...frees(w, p), ...hit(w, p, x)] : [];
    case 'boar/shoot': return x?.kind === 'boar/boar' && by(36) && plotOf(w, land).state < 2 && wields(w, p, 'bow') ? [...frees(w, p), ...hit(w, p, x)] : [];
    case 'boar/wear': return x?.kind === 'boar/hide' && by(REACH) ? [{ do: 'gone', id: x.id }, ...(p.wear ? [{ do: 'thing', kind: 'boar/hide', land, at: x.at, more: { n: { what: p.wear } } } as const] : []), { do: 'person', who: p.id, set: { wear: x.n.what as NonNullable<Person['wear']> } }] : [];
    case 'boar/fill': return x?.kind === 'boar/hole' && by(REACH) ? [{ do: 'gone', id: x.id }] : [];
  }
  return [];
}

/* ---- for people nobody steers: only what somebody has begun, and only off his ground ---- */
function tasks(w: World, town: Town): Task[] {
  const land = town.land; const k = lieOf(w, land); const out: Task[] = []; if (!k) return out; const side = sideOf(w, land, heartOf(w, town)); const go2 = (to: Cell): Step => ({ do: 'go', to });
  for (const x of thingsOf(w, land, 'boar/hole')) if (sideOf(w, land, x.at) === side) out.push({ id: `boar/fill-${x.id}`, town: town.id, why: say('filling'), steps: [go2(x.at), { do: 'act', act: { kind: 'boar/fill', on: x.id, need: NEED.fill } }], hands: 1, rank: 5 });
  if (side !== sideOf(w, land, k.at)) return out; const open = thingsOf(w, land, 'boar/hurdle').length ? openLine(w, land) : NONE; const at = open.length ? standFor(w, land, open[0]) : null; const store = at === null ? null : storeBy(w, town.id, at, 'wood', 'has');
  if (at !== null && store) out.push({ id: `boar/fence-${land}`, town: town.id, why: say('fencing'), steps: [go2(store.at), { do: 'take', at: store.id, what: 'wood', n: 1 }, go2(at), { do: 'act', act: { kind: 'boar/hurdle', on: k.line[open[0] + 4], need: NEED.hurdle, trade: 'builder' } }], hands: 1, rank: 5, trade: 'builder' });
  let hungry: boolean | null = null; for (const x of thingsOf(w, land, 'boar/bush')) {
    if (Number(x.n.left) < 1 || minds(w, land, x.at)) continue; hungry ??= !!others.work.lacks(w, town.id)[BERRIES]; if (!hungry) break; const to = freeBy(w, land, k, x.at); const s = to === null ? null : storeBy(w, town.id, to, BERRIES, 'room'); // without a store they keep them in their arms
    if (to !== null) out.push({ id: `boar/pick-${x.id}`, town: town.id, why: say('picking'), steps: [go2(to), { do: 'act', act: { kind: 'boar/pick', on: x.id, need: NEED.pick, own: 1, trade: 'forager' } }, ...(s ? [go2(s.at), { do: 'put', at: s.id, what: BERRIES, n: GIVES } as const] : [])], hands: 1, rank: 5, trade: 'forager' });
  }
  return out;
}
/** Where to pick a bush from without setting foot on his ground. */
const freeBy = (w: World, land: LandId, k: Lie, at: Cell): Cell | null => [k.d, 0, k.p, -k.p, -k.d].map((e) => at + e).find((c) => openAt(w, land, c) > 0 && !minds(w, land, c)) ?? null;

/* ---- ways that keep off some cells ---- */
/** How far it is from one cell to all others, in hundredths of a tick, over none for which `off` says so; and the way there. As the core reckons a walk. */
function spread(w: World, land: LandId, from: Cell, mode: Mode, off: (c: Cell) => boolean, to?: Cell): { d: Map<Cell, number>; way(c: Cell): Cell[] } {
  const d = new Map<Cell, number>([[from, 0]]); const by = new Map<Cell, Cell>(); const rings: Cell[][] = [[from]]; const RING = 128; const shut = new Map<Cell, boolean>(); const no1 = (c: Cell): boolean => { let y = shut.get(c); if (y === undefined) shut.set(c, y = !openAt(w, land, c, mode) || off(c)); return y; };
  for (let r = 0; r < rings.length && (to === undefined || (d.get(to) ?? Infinity) >= r * RING); r++) { const q = rings[r]; if (!q) continue; for (let i = 0; i < q.length; i++) {
    const c = q[i]; const dc = d.get(c)!; if (dc < r * RING) continue; const u = c % WIDE; const v = Math.floor(c / WIDE); const here = openAt(w, land, c, mode);
    for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      if (u + du < 0 || v + dv < 0 || u + du >= WIDE || v + dv >= HIGH) continue; const n = c + dv * WIDE + du; if (no1(n) || (du && dv && (!openAt(w, land, c + du, mode) || !openAt(w, land, c + dv * WIDE, mode)))) continue;
      const pace = openAt(w, land, n, mode); const nd = dc + Math.floor(((du && dv ? SLANT : STRAIGHT) * 100) / (here && here < pace ? here : pace)); if (nd >= (d.get(n) ?? Infinity)) continue; d.set(n, nd); by.set(n, c); (rings[Math.floor(nd / RING)] ??= []).push(n);
    }
  } }
  return { d, way: (c) => { const l = [c]; for (let q = by.get(c); q !== undefined; q = by.get(q)) l.push(q); return l.reverse(); } };
}
/** The few cells of a way that somebody has to be sent to one after another, so that they walk over nothing that is `off`. */
function legs(w: World, land: LandId, way: readonly Cell[], mode: Mode, off: (c: Cell) => boolean): Cell[] {
  const out: Cell[] = []; const good = (i: number, j: number): boolean => { const { cells } = pathOf(w, land, way[i], way[j], mode); return cells[cells.length - 1] === way[j] && !cells.some(off); };
  for (let i = 0; i < way.length - 1;) { let j = way.length - 1; while (j > i + 1 && !good(i, j)) j = i + Math.max(1, Math.floor((j - i) * 2 / 3)); out.push(way[j]); i = j; } return out;
}
/** Where somebody goes who is sent from one place off his ground to another: straight there, or by some cells round it, the last of them where they are sent. Null when every way leads over it. */
function aside(w: World, land: LandId, from: Cell, to: Cell, mode: Mode = 'foot'): Cell[] | null {
  const his = (c: Cell): boolean => minds(w, land, c); if (from === to || his(from) || his(to) || !pathOf(w, land, from, to, mode).cells.some(his)) return [to];
  const all = spread(w, land, from, mode, his, to); return all.d.has(to) ? legs(w, land, all.way(to), mode, his) : null;
}

/** Where somebody stops who is sent to a place on his ground: on the grass, as near to it as can be. Whoever is on it already goes where they are sent. */
function before(w: World, land: LandId, from: Cell, to: Cell): Cell {
  if (!minds(w, land, to) || minds(w, land, from)) return to; let best: Cell | null = null; let n = 0; const u = to % WIDE; const v = Math.floor(to / WIDE);
  for (let dv = -9; dv <= 9; dv++) for (let du = -9; du <= 9; du++) { if (u + du < 0 || u + du >= WIDE || v + dv < 0 || v + dv >= HIGH) continue; const c = to + dv * WIDE + du; const k = (du * du + dv * dv) * 1e5 + apart2(c, from); if ((best !== null && k >= n) || !openAt(w, land, c) || minds(w, land, c) || !reach(w, land, from, c)) continue; best = c; n = k; }
  return best ?? from;
}
/** The nearest place to look at him from where nobody comes to harm. */
export function edgeFor(w: World, p: Person): Cell | null {
  const k = lieOf(w, p.land); if (!k) return null; const c = placeOf(w, p); let best: Cell | null = null; for (let v = -6; v <= 6; v++) for (let u = -6; u <= 6; u++) { const q = k.at + v * WIDE + u; if (u * u + v * v > 40 || !openAt(w, p.land, q) || minds(w, p.land, q) || !reach(w, p.land, q, k.home) || sideOf(w, p.land, q) !== sideOf(w, p.land, c)) continue; if (best === null || apart2(q, c) < apart2(best, c)) best = q; }
  return best;
}
/** The next step with him, by where whoever is being controlled stands. What has been done once is not asked for again: from far off to go and see him, from close by to get at his berries. */
function goal(w: World): Goal | null {
  const k = lieOf(w, HOME); const x = boarOf(w, HOME); const plot = plotOf(w, HOME); if (!k || !x || plot.state !== 0) return null; const me = steered(w)[0]; const c = me && me.land === HOME ? placeOf(w, me) : null; const g = (key: string): Goal => ({ say: say(key), land: HOME, at: k.at });
  if (c === null || apart2(c, k.at) > 100) return plot.seen ? null : g('berries'); const his = minds(w, HOME, c);
  if (feasts(w, HOME, k, x) && (!his || !['short', 'charge'].includes(price(w, me, c, NEED.pick).is))) return { ...g('eating'), now: 1 };
  if (his) return g('on-his'); return thingsOf(w, HOME, 'boar/hurdle').length ? { ...g('begun'), now: 1 } : plot.got ? null : g('edge');
}
/** From where they are to a bush while he eats, and out again. */
function entry(w: World, e: PartEntry & { by: PlayerId; t: Tick }): Effect[] {
  const p = steered(w).find((q) => q.by === e.by); const d = e.d as { on?: ThingId } | null; if (e.k !== 'boar/go-pick' || !p || p.down !== null || !d || typeof d !== 'object') return []; const o = offersFor(w, p).find((q) => q.give?.k === e.k && !q.whyNot && q.act.on === d.on); const k = lieOf(w, p.land); const x = boarOf(w, p.land); const far = o && k && x ? goPick(w, p, k, x) : null; if (!o || !far) return [];
  return [{ do: 'plan', who: p.id, plan: { from: 'hands', why: o.say, steps: [...legs(w, p.land, far.way, 'foot', far.off).map((to): Step => ({ do: 'go', to })), { do: 'act', act: o.act }, ...legs(w, p.land, far.out, 'foot', far.off).map((to): Step => ({ do: 'go', to }))], gone: 0, start: placeOf(w, p) } }];
}

export const part: Part = {
  name: 'boar', version: 2, text,
  things: { boar: { label: 'Wild boar' }, bush: { label: 'Berry bush' }, hurdle: { label: 'Piece of fence' }, hide: { label: 'Something to wear' }, hole: { label: 'Hole in the field' } },
  offers: offersFor, ready, done, tasks, hour, dawn, goal, entry,
  tick(w, land) { const l = first(w, land); if (l.length) return l; const x = boarOf(w, land); return x ? lives(w, land, x) : NONE; },
};
/** The same for the buttons of others, as a number: what a charge would take from them, 0 when none comes. */
const priceOf = (w: World, who: PersonId, c: Cell, need: number): number => { const p = w.people[who]; if (!p) return 0; const k = price(w, p, c, need); return k.is === 'charge' || k.is === 'short' ? k.n : 0; };
/** Does he eat what lies there, or is he going to? */
const eatsAt = (w: World, land: LandId, at: Cell): boolean => { const x = boarOf(w, land); const k = x && lieOf(w, land); return !!x && !!k && apart2(at, k.at) <= SMELLS && (x.n.is === 'eat' ? x.at === at : x.n.is === 'walk' ? Number(x.n.to) === at : x.n.is === 'stand' && bait(w, land, k, x)?.heap.at === at); };
export const offers = { minds, price: priceOf, before, round: aside, eats: eatsAt };

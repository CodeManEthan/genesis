/* The deer in the woods: they graze, look up and run, and somebody with a spear or a bow who comes slowly gets one. */
import {
  HIGH, SIZE, WIDE,
  type Act, type Cell, type Effect, type Goods, type LandId, type Offer, type Part, type PartEntry, type Person, type PlayerId, type Say, type Step, type Survey, type Thing, type ThingId, type Tick, type World, WORTH, type Level,
} from '../../types.ts';
import { apart2, bears, borne, dayOf, gridOf, holdsYet, isDark, isGrown, isNear, litAt, loads, openAt, pathOf, peopleIn, pickOf, placeOf, ranked, reach, roll, sideOf, stand, steered, thingsOf } from '../../core.ts';
import { FULL, armed, full, has } from '../../having.ts';
import { offers as others } from '../../offers.ts';
import { deerBack } from '../../closed.ts';
import { fencesIn, isComing, squeezed } from '../../building.ts';
import { text } from './words.ts';

export const NEED = { throw: 20 } as const; // ticks
export const MOST = 6; const HERD = 3; const HERDS = 2; const BACK = 3; // deer on one bank, in one group, groups at first; below the most, one comes back on one morning in so many
export const REACH = { spear: 25, bow: 64 } as const; const NOTICED = 196; const TOO_NEAR = 6; const TOUCHES = 4; const PAST = 222; const BESIDE = 30; /* how far from the place it keeps to it can be heard from, or be touched: it stands 3 cells off that at most */ // squares of cells
const LOUD = 3; const OFF = 7; const SHY = 6; const BEAT = 10; // how much one look at somebody walking adds, from where they run, what is left when they have run; one goes off every BEAT ticks
const STAY = 400; const STEP = 14; const RUN = 3; export const LIES = 60; // ticks: on one spot, a cell at a walk, a cell at a run, how long one that was hit is seen
/** Hits in a hundred, and from how far they are heard when they walk, in squares of cells, by level in hunting. */
const HITS = { spear: [60, 65, 70, 75, 80, 83, 86, 89, 92, 95], bow: [75, 79, 83, 87, 90, 92, 94, 95, 97, 98] } as const;
const HEARS = [132, 127, 122, 117, 112, 106, 100, 94, 88, 82] as const;
/** The meat of one deer: more from a hunter, whose profession it is. */
const meatOf = (w: World, p: Person): number => (!w.rules.jobs || !others.jobs.is(w, p.id, 'hunter') ? 2 : levelOf(w, p) > 9 ? 4 : 3);

/** `h`: how alarmed a group was, and when. Left out while nobody has come near it. */
interface Plot { h: Record<string, [much: number, at: Tick]>; seen?: 1 }
type Slice = Partial<Record<LandId, Plot>>; const NONE: never[] = [];
const plotOf = (w: Readonly<World>, land: LandId): Plot | undefined => (w.slices.deer as Slice | undefined)?.[land];
const keep = (w: World, land: LandId, set: Partial<Plot>): Effect => ({ do: 'slice', value: { ...(w.slices.deer as Slice | undefined), [land]: { ...(plotOf(w, land) ?? { h: {} }), ...set } } });
const say = (key: string, more?: Say['with']): Say => ({ key: `deer/${key}`, ...(more ? { with: more } : {}) });
const no = (id: string): number => Number(id.slice(1));
const deerIn = (w: Readonly<World>, land: LandId): readonly Thing[] => thingsOf(w as World, land, 'deer/deer');
const alive = (x: Thing | undefined): x is Thing => x?.kind === 'deer/deer' && !x.n.down;
const running = (w: Readonly<World>, x: Thing, t: Tick = w.t): boolean => Number(x.n.t1 ?? 0) > t; // its place is where it runs to, from the first step on, so nothing has to be written when it is there
export const alarm = (w: Readonly<World>, land: LandId, g: string): number => { const h = plotOf(w, land)?.h[g]; return h ? Math.max(0, h[0] - Math.floor((w.t - h[1]) / BEAT)) : 0; };

/* ---- where they live: from the survey, worked out once ---- */
const DISC = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2]] as const;
const pastures = new WeakMap<Survey, Cell[]>();
/** Cells in the woods with dry ground all round and no tree close before them, away from where people begin, the thicket and the den. */
function pasture(w: World, land: LandId): Cell[] {
  const s = w.lands[land].survey; const had = pastures.get(s); if (had) return had; const g = gridOf(w, land).ground; const { home, camp, thicket, den, meadow } = s.places; const out: Cell[] = []; const n = g.length; const no = new Uint8Array(n); /* a tree close before it, or too near to one of those places */ const dry = new Uint8Array(n);
  const far: [Cell | undefined, number][] = [[home, 196], [camp, 196], [meadow, 144], [thicket, 81], [den, 100]];
  for (const t of s.trees) for (const c of [t[1], t[1] - WIDE, t[1] - 2 * WIDE]) if (c >= 0) no[c] = 1; for (let c = 0; c < n; c++) if (g[c] === '.' || g[c] === 'w') dry[c] = 1;
  for (const [p, d] of far) if (p !== undefined) { let r = 1; while (r * r < d) r++; const u = p % WIDE; const v = Math.floor(p / WIDE); for (let b = Math.max(0, v - r); b <= Math.min(HIGH - 1, v + r); b++) for (let a = Math.max(0, u - r); a <= Math.min(WIDE - 1, u + r); a++) if ((a - u) * (a - u) + (b - v) * (b - v) < d) no[b * WIDE + a] = 1; }
  const disc = DISC.map(([du, dv]) => dv * WIDE + du); for (let v = 5; v <= HIGH - 6; v++) for (let c = v * WIDE + 5; c <= v * WIDE + WIDE - 6; c++) { if (g[c] !== 'w' || no[c]) continue; let all = true; for (const d of disc) if (!dry[c + d]) { all = false; break; } if (all) out.push(c); }
  pastures.set(s, out); return out;
}
const near = new WeakMap<readonly Thing[], Uint8Array>(); // by the list of things, which is another as soon as one is put down or gone
/** The cells within ten of a house, a store or a house begun. */
function lived(w: World, land: LandId): Uint8Array {
  const things = thingsOf(w, land); const had = near.get(things); if (had) return had; const out = new Uint8Array(WIDE * HIGH);
  for (const x of things) if (x.beds || x.kind === 'life/store' || isComing(x)) { const u = x.at % WIDE; const v = Math.floor(x.at / WIDE); for (let b = Math.max(0, v - 9); b <= Math.min(HIGH - 1, v + 9); b++) for (let a = Math.max(0, u - 9); a <= Math.min(WIDE - 1, u + 9); a++) if ((a - u) * (a - u) + (b - v) * (b - v) < 100) out[b * WIDE + a] = 1; }
  near.set(things, out); return out;
}
/** Those of them on one bank that a deer can walk to and where nobody lives. `fits` is asked first: it costs less than the way there. */
function free(w: World, land: LandId, side: 'h' | 'f', from: Cell, fits: (c: Cell) => boolean = () => true): Cell[] {
  const homes = lived(w, land); return pasture(w, land).filter((c) => fits(c) && grazes(w, land, side, from, homes, c));
}
const grazes = (w: World, land: LandId, side: 'h' | 'f', from: Cell, homes: Uint8Array, c: Cell): boolean => !homes[c] && sideOf(w, land, c) === side && openAt(w, land, c, 'beast') > 0 && reach(w, land, from, c, 'beast');
/** A place for each of a group about one cell. */
function beds(w: World, land: LandId, c: Cell, n: number): Cell[] {
  const near = pasture(w, land).filter((x) => apart2(x, c) <= 25 && sideOf(w, land, x) === sideOf(w, land, c) && openAt(w, land, x, 'beast') > 0 && reach(w, land, c, x, 'beast')).sort((a, b) => apart2(a, c) - apart2(b, c) || a - b); const out: Cell[] = [c]; for (const x of near) { if (out.length >= n) break; if (out.every((y) => apart2(x, y) >= 5)) out.push(x); } while (out.length < n) out.push(c); return out;
}

/* ---- where one is now ---- */
export interface Where { c: Cell; from: Cell; to: Cell; f: number; pose: 'eat' | 'calm' | 'walk' | 'run' | 'up' | 'down' }
const rounds = new WeakMap<Survey, Map<string, Cell[]>>();
/** Its way from one cell to another, `r` ticks of `all` after it set out. */
const onWay = (a: Cell, b: Cell, r: number, all: number): Cell => { const part = (d: number): number => Math.floor((2 * d * r + all) / (2 * all)); return a + part(Math.floor(b / WIDE) - Math.floor(a / WIDE)) * WIDE + part((b % WIDE) - (a % WIDE)); };
const ticksOf = (a: Cell, b: Cell): number => Math.max(Math.abs((b % WIDE) - (a % WIDE)), Math.abs(Math.floor(b / WIDE) - Math.floor(a / WIDE))) * STEP;
const grassy = (w: World, land: LandId, c: Cell): boolean => openAt(w, land, c, 'beast') > 0 && '.w'.includes(gridOf(w, land).ground[c]);
/** Does it get from one to the other in a straight line, over nothing that is shut? */
const straight = (w: World, land: LandId, a: Cell, b: Cell): boolean => { const all = ticksOf(a, b); let was = a; for (let r = 1; r <= all; r++) { const c = onWay(a, b, r, all); if (c === was) continue; if (!grassy(w, land, c) || squeezed(w, land, was, c)) return false; was = c; } return true; };
/** The few cells it keeps to: every one of them can be stood on, and so can all between them. Else only the nearest that can; and by a fence those on its own side of it. */
function round(w: World, x: Thing): Cell[] {
  const { survey, stamp } = w.lands[x.land]; let m = rounds.get(survey); if (!m || m.size > 300) rounds.set(survey, m = new Map()); const k = `${stamp}|${x.at}`; let l = m.get(k); if (!l) { l = DISC.map(([du, dv]) => x.at + dv * WIDE + du); if (l.some((c) => !grassy(w, x.land, c))) { const at = stand(w, x.land, x.at, 'beast'); const all = fencesIn(w, x.land); const own = [at]; if (all && l.some((c) => all.has(c))) for (const c of l) if (c !== at && grassy(w, x.land, c) && own.every((y) => straight(w, x.land, c, y) && straight(w, x.land, y, c))) own.push(c); l = own; } m.set(k, l); } return l;
}
/** Between which two of its cells one is, kept until the next of them: this is asked of all of them at every tick. */
const paces = new WeakMap<Thing, { survey: Survey; stamp: number; at: Cell; k: number; a: Cell; b: Cell }>();
function pace(w: World, x: Thing, k: number): { a: Cell; b: Cell } {
  const { survey, stamp } = w.lands[x.land]; const had = paces.get(x); if (had && had.k === k && had.at === x.at && had.stamp === stamp && had.survey === survey) return had; const l = round(w, x);
  const spot = (n: number): Cell => l[roll(w.seed, 'deer/spot', x.id, n) % l.length]; const p = { survey, stamp, at: x.at, k, a: spot(k - 1), b: spot(k) }; paces.set(x, p); return p;
}
/** Where one stands or walks at a moment when it does not run. */
function graze(w: World, x: Thing, t: Tick): Omit<Where, 'pose'> & { still: boolean } {
  const at = t + no(x.id) * 137; const r = at % STAY; const { a, b } = pace(w, x, Math.floor(at / STAY)); const all = ticksOf(a, b); if (r >= all) return { c: b, from: a, to: b, f: 1, still: true };
  return { c: onWay(a, b, r, all), from: a, to: b, f: r / all, still: false };
}
/** It follows from its number and the time alone while nobody comes near, so that nothing is written for it. */
export function whereAt(w0: Readonly<World>, x: Thing, t: Tick = w0.t): Where {
  const w = w0 as World; if (x.n.down) return { c: x.at, from: x.at, to: x.at, f: 1, pose: 'down' };
  if (running(w, x, t)) { const { cells } = pathOf(w, x.land, Number(x.n.from), Number(x.n.to), 'beast'); const k = Math.max(0, Math.min(cells.length - 1, (t - Number(x.n.t0)) / RUN)); const i = Math.floor(k); return { c: cells[i], from: cells[i], to: cells[Math.min(cells.length - 1, i + 1)], f: k - i, pose: 'run' }; }
  const { still, ...g } = graze(w, x, t); if (!still) return { ...g, pose: 'walk' }; const up = alarm(w, x.land, String(x.n.g)) > 0; /* until it is quite calm, or the head would go up and down with each step */
  return { ...g, pose: up ? 'up' : pickOf(w.seed, 'deer/eat', x.id, Math.floor((t + no(x.id) * 137) / 80), 4) ? 'eat' : 'calm' };
}

/* ---- made, once ---- */
/** With the first tick, hour or morning that is lived there and not with the survey: who and what the game begins with keep their numbers. The first group is the nearest to home, so that it is found. */
function first(w: World, land: LandId): Effect[] {
  if (plotOf(w, land) || !Object.keys(w.towns).length) return NONE; const out: Effect[] = [keep(w, land, { h: {} })]; let g = 0;
  for (const side of ['h', 'f'] as const) { const from = anchor(w, land, side); if (from === null) continue; const homes = lived(w, land); const l = pasture(w, land).map((c) => apart2(c, from) * 1e4 + c).sort((a, b) => a - b); /* the nearest first */ const had: Cell[] = [];
    for (const k of l) { const c = k % 1e4; if (had.length >= HERDS) break; if (had.some((x) => apart2(x, c) < 225) || !grazes(w, land, side, from, homes, c)) continue; had.push(c); g++; for (const at of beds(w, land, c, HERD)) out.push({ do: 'thing', kind: 'deer/deer', land, at, more: { n: { g } } }); } }
  return out;
}
/** From where a bank is walked. */
function anchor(w: World, land: LandId, side: 'h' | 'f'): Cell | null { const p = w.lands[land].survey.places; for (const c of [p.home, p.camp, p.over, p.landing, p.meadow]) if (c !== undefined && sideOf(w, land, c) === side) return stand(w, land, c); return null; }

const roots = new WeakMap<Survey, { stamp: number; by: Partial<Record<'h' | 'f', Cell | null>> }>();
/** From where those that come back walk: as ever, but where fences stand the widest woods that hang together, or whoever lives inside a fence would never see one again. */
function woods(w: World, land: LandId, side: 'h' | 'f', from: Cell): Cell {
  if (!fencesIn(w, land)) return from; const { survey, stamp } = w.lands[land]; let k = roots.get(survey); if (!k || k.stamp !== stamp) roots.set(survey, k = { stamp, by: {} }); const had = k.by[side]; if (had !== undefined) return had ?? from; const l: { c: Cell; n: number }[] = [];
  for (const c of pasture(w, land)) if (sideOf(w, land, c) === side && openAt(w, land, c, 'beast') > 0) { const q = l.find((x) => reach(w, land, x.c, c, 'beast')); if (q) q.n++; else l.push({ c, n: 1 }); } const best = l.reduce<{ c: Cell; n: number } | null>((a, b) => (a && a.n >= b.n ? a : b), null); return (k.by[side] = best?.c ?? null) ?? from;
}
/** Never more than there were, and never none for good. */
function dawn(w: World, land: LandId): Effect[] {
  const made = first(w, land); if (made.length || !deerBack(w)) return made; const out: Effect[] = []; const all = deerIn(w, land).filter(alive);
  for (const side of ['h', 'f'] as const) {
    const here = all.filter((x) => sideOf(w, land, x.at) === side); const from = anchor(w, land, side); if (from === null || here.length >= MOST || pickOf(w.seed, 'deer/back', `${land}|${side}`, dayOf(w.t), BACK)) continue;
    const herds = new Map<string, Thing[]>(); for (const x of here) { const k = String(x.n.g); const l = herds.get(k); if (l) l.push(x); else herds.set(k, [x]); } const wide = woods(w, land, side, from); const fences = !!fencesIn(w, land); /* none comes to join those inside a fence */ const few = [...herds].find(([, l]) => l.length < HERD && (!fences || reach(w, land, wide, l[0].at, 'beast')));
    if (few) { const to = few[1][0]; const c = to.at; const at = beds(w, land, c, HERD + 1).find((x) => !few[1].some((y) => y.at === x)) ?? c; out.push({ do: 'thing', kind: 'deer/deer', land, at, more: { n: { g: Number(few[0]) } } }); continue; }
    const l = free(w, land, side, wide).filter((c) => !here.some((x) => apart2(x.at, c) < 225)); if (!l.length) continue; const near = l.sort((a, b) => apart2(a, from) - apart2(b, from) || a - b); const at = near[roll(w.seed, 'deer/where', `${land}|${side}`, dayOf(w.t)) % Math.max(1, Math.ceil(near.length / 3))]; let g = 1; const used = new Set(all.map((x) => Number(x.n.g))); while (used.has(g)) g++;
    out.push({ do: 'thing', kind: 'deer/deer', land, at, more: { n: { g } } });
  }
  return out;
}
/** Those that have run are where they ran to, and what was hit is gone. One that a fence has cut off on its way stays on the side it came from. */
function settled(w: World, land: LandId, now: boolean): Effect[] {
  let out: Effect[] | null = null; const fences = !!fencesIn(w, land); for (const x of deerIn(w, land)) { if (fences && !x.n.down && running(w, x) && !reach(w, land, Number(x.n.from), Number(x.n.to), 'beast')) (out ??= []).push({ do: 'set', id: x.id, set: { at: Number(x.n.from), n: { t1: 0 } } }); if (x.n.down) { if (now || w.t - Number(x.n.down) >= LIES) (out ??= []).push({ do: 'gone', id: x.id }); } } return out ?? NONE;
}

/* ---- noticed, and off ---- */
/** Where one runs that a fence keeps from the woods: over whatever ground it has, within nine cells, as far as it gets from whoever comes, and where there is room to graze before where there is none. Its own cell when there is nothing better. */
function cornered(w: World, land: LandId, at: Cell, by: Cell): Cell {
  let best = at; let n = apart2(at, by); const u = at % WIDE; const v = Math.floor(at / WIDE); const side = sideOf(w, land, at); for (let b = Math.max(2, v - 9); b <= Math.min(HIGH - 3, v + 9); b++) for (let a = Math.max(2, u - 9); a <= Math.min(WIDE - 3, u + 9); a++) { const c = b * WIDE + a; if (!grassy(w, land, c)) continue; const d = apart2(c, by); if (d <= apart2(at, by)) continue; const k = d + (DISC.every(([du, dv]) => grassy(w, land, c + dv * WIDE + du)) ? 1e4 : 0); if (k > n && sideOf(w, land, c) === side && reach(w, land, at, c, 'beast')) { best = c; n = k; } } return best;
}
/** The whole group runs, away from somebody and to other woods on that bank, `RUN` ticks a cell. They come to rest a little shy. */
function flee(w: World, land: LandId, g: string, by: Cell, but?: ThingId): Effect[] {
  const herd = deerIn(w, land).filter((x) => alive(x) && x.id !== but && String(x.n.g) === g); if (!herd.length || herd.some((x) => running(w, x))) return NONE; const at = whereAt(w, herd[0]).c; const d0 = apart2(at, by); const side = sideOf(w, land, at); const rest = deerIn(w, land).filter((x) => alive(x) && String(x.n.g) !== g);
  const good = (least: number, most: number): Cell[] => free(w, land, side, at, (c) => { const d = apart2(c, at); return d >= least && d <= most && apart2(c, by) > Math.max(d0, d) && !rest.some((x) => apart2(x.at, c) < 64); });
  let l = good(81, 400); if (!l.length) l = good(36, 900); if (!l.length) l = free(w, land, side, at, (c) => apart2(c, by) >= 100); const fences = !!fencesIn(w, land); if (!l.length) l = [fences ? cornered(w, land, at, by) : at]; const to = beds(w, land, l[roll(w.seed, 'deer/to', `${land}|${g}`, w.t) % l.length], herd.length); let last = w.t; let went = !fences;
  const out = herd.map((x, i): Effect => { const from = whereAt(w, x).c; const { cells } = pathOf(w, land, from, fences && !reach(w, land, from, to[i], 'beast') ? cornered(w, land, from, by) : to[i], 'beast'); if (cells.length > 1) went = true; const t1 = w.t + Math.max(1, (cells.length - 1) * RUN); last = Math.max(last, t1); return { do: 'set', id: x.id, set: { at: cells[cells.length - 1], n: { from, to: cells[cells.length - 1], t0: w.t, t1 } } }; });
  return went ? [...out, keep(w, land, { h: { ...plotOf(w, land)!.h, [g]: [SHY, last] } })] : NONE; // with nowhere to go they stand there
}
/** Does this one walk at the head of a squad that nobody steers? Those in the ranks have no plan to read it off. */
const marches = (w: World, p: Person): boolean => { const q = p.squad && ranked(w, p) ? w.squads[p.squad] : null; return !!q && q.who[0] === p.id && (q.order.do === 'meet' || (q.order.do === 'go' && q.trail[0] !== stand(w, q.land, q.order.to))); };
/** Whether somebody steered is at the head of all of them: then what the ranks do is that one's to say. */
const taken = (w: World, p: Person): boolean => { let q = p.squad && w.squads[p.squad]; for (let i = 0; q && q.under && w.squads[q.under] && i < 9; i++) q = w.squads[q.under]; return !!q && !!w.people[q.who[0]]?.by; };
/** Is somebody on their way so that it can be heard? Whoever sneaks is not, nor is anybody in the ranks: their leader is heard for them. */
const loud = (w: World, p: Person): boolean => p.down === null && (p.mask > 0 || marches(w, p) || (p.plan?.steps[0]?.do === 'go' && !(p.plan.from === 'deer' && quiet(p)))) && !(p.squad && ranked(w, p) && w.squads[p.squad].who[0] !== p.id);
const quiet = (p: Person): boolean => !!p.plan!.slot?.startsWith('sneak/') || !!p.plan!.slot?.startsWith('hunt/');

/** Nothing else has been said for ten seconds. The page shows the last line only, and that there are deer can wait. */
const unsaid = (w: World): boolean => { for (let i = w.news.length - 1; i >= 0 && w.t - w.news[i].t < 200; i--) if (w.news[i].weight >= 2) return false; return true; };
/** Said to whoever is steered, or they would not know why. */
const ran = (p: Person, land: LandId, at: Cell): Effect[] => (p.by ? [{ do: 'news', weight: 2, who: [p.id], at, land, say: say('ran', { name: p.name }) }] : []);
/** A tenth of the people each tick, so that everybody is looked at twice a second. */
function tick(w: World, land: LandId): Effect[] {
  const made = first(w, land); if (made.length) return made; const out: Effect[] = w.t % BEAT ? [] : [...settled(w, land, false)]; const people = peopleIn(w, land); if (w.t % BEAT >= people.length) return out;
  const l = deerIn(w, land).filter((x) => alive(x) && !running(w, x)); let u0 = WIDE; let u1 = 0; let v0 = HIGH; let v1 = 0; for (const x of l) { const u = x.at % WIDE; const v = Math.floor(x.at / WIDE); u0 = Math.min(u0, u - 15); u1 = Math.max(u1, u + 15); v0 = Math.min(v0, v - 15); v1 = Math.max(v1, v + 15); } /* whoever is farther than that from all of them is out of their hearing */ const spots = new Map<Thing, Cell>(); /* where one is now is only asked when somebody is near its place */ const spot = (x: Thing): Cell => { let c = spots.get(x); if (c === undefined) spots.set(x, c = graze(w, x, w.t).c); return c; }; const h = plotOf(w, land)!; const heard = new Set<string>(); const off = new Set<string>(); const nowH: Plot['h'] = {};
  for (let i = w.t % BEAT; i < people.length; i += BEAT) {
    const p = people[i]; if (!p.by && p.plan?.slot?.startsWith('hunt/')) out.push(...hunts(w, p)); if (!l.length) continue; const c = placeOf(w, p); const cu = c % WIDE; const cv = Math.floor(c / WIDE); if (cu < u0 || cu > u1 || cv < v0 || cv > v1) continue; const noisy = loud(w, p); const hears = HEARS[levelOf(w, p) - 1]; const most = noisy || (p.by && !h.seen) ? PAST : BESIDE;
    for (const x of l) {
      if (apart2(x.at, c) > most) continue; const at = spot(x); const d = apart2(at, c); if (d > HEARS[0] || sideOf(w, land, c) !== sideOf(w, land, at)) continue; const g = String(x.n.g); if (off.has(g)) continue; if (!h.seen && p.by && p.plan?.steps[0]?.do !== 'sleep' && unsaid(w) && visible(w, land, at)) return [...out, keep(w, land, { seen: 1 }), { do: 'news', weight: 2, who: [p.id], at, land, say: say('seen') }];
      if (d <= (noisy ? TOO_NEAR : p.squad && !p.by && taken(w, p) ? 0 : TOUCHES)) { off.add(g); const l2 = flee(w, land, g, c); if (l2.length) return [...out, ...l2, ...ran(p, land, at)]; continue; }
      if (!noisy || d > hears || heard.has(g)) continue; const had = h.h[g]; if (had && w.t - had[1] < BEAT) continue; heard.add(g); const much = alarm(w, land, g) + LOUD; if (much >= OFF) { const l2 = flee(w, land, g, c); if (l2.length) return [...out, ...l2, ...ran(p, land, at)]; } nowH[g] = [fencesIn(w, land) ? Math.min(much, SHY) : much, w.t];
    }
  }
  if (Object.keys(nowH).length) out.push(keep(w, land, { h: { ...h.h, ...nowH } })); return out;
}

/* ---- the hunt ---- */
const arm = (p: Person): 'spear' | 'bow' => (has(p, 'bow') ? 'bow' : 'spear');
const visible = (w: World, land: LandId, c: Cell): boolean => !isDark(w.t) || litAt(w, land, c);
/** Deer somebody could go for from here, the nearest first, and where each of them is. */
function about(w: World, p: Person, most: number): { x: Thing; c: Cell; d: number }[] { const at = placeOf(w, p); const side = sideOf(w, p.land, at); return deerIn(w, p.land).filter((x) => alive(x) && !running(w, x) && apart2(x.at, at) <= most + 90).map((x) => { const { c } = whereAt(w, x); return { x, c, d: apart2(c, at) }; }).filter((q) => q.d <= most && sideOf(w, p.land, q.c) === side).sort((a, b) => a.d - b.d || no(a.x.id) - no(b.x.id)); }
/** Two cells at a time and a stop after each: so nobody hears them. To the first place from which one of the group can be reached where it will be by then. Null when there is no way. */
function creep(w: World, p: Person, x: Thing): Step[] | null {
  const c = placeOf(w, p); const goal = whereAt(w, x).c; if (!reach(w, p.land, c, goal)) return null; const { cells } = pathOf(w, p.land, c, stand(w, p.land, goal), 'foot'); const herd = deerIn(w, p.land).filter((q) => alive(q) && q.n.g === x.n.g); const most = arm(p) === 'bow' ? 49 : 16; let n = 0;
  for (; n < cells.length - 1; n++) { const then = w.t + n * 13 + 10; if (herd.some((q) => apart2(whereAt(w, q, then).c, cells[n]) <= most)) break; } const out: Step[] = []; for (let i = 2; i < n; i += 2) out.push({ do: 'go', to: cells[i] }, { do: 'wait', ticks: 10 }); if (n) out.push({ do: 'go', to: cells[n] }); return out;
}
const aims = (p: Person, x: Thing): Act => ({ kind: 'deer/throw', on: x.id, need: NEED.throw, own: 1, trade: 'hunter', worth: WORTH.throw });
/** What is on the buttons. In the dark they are not seen beyond the light. */
function offersFor(w: World, p: Person): Offer[] {
  if (p.down !== null || !isGrown(w, p) || p.pulls || !armed(p)) return NONE; /* the card of a deer says what is needed */ const l = about(w, p, NOTICED).filter((q) => visible(w, p.land, q.c)); if (!l.length) return NONE; const [{ x, d }] = l; const how = arm(p); const why: Partial<Offer> = full(w, p) ? { whyNot: FULL, rank: 9 } : {};
  const act = aims(p, x); if (d <= REACH[how]) return [{ act, say: say(how === 'bow' ? 'shoot' : 'throw'), rank: 3 / 2 /* it is gone in a moment, so before all other work; but no button moves for it under a finger, as for somebody in need */, ...why }];
  return [{ act: { kind: 'deer/sneak', on: x.id, need: 0 }, say: say('sneak'), give: { k: 'deer/sneak', d: { on: x.id } }, rank: d <= 100 ? 2 : 4, ...why }];
}
function entry(w: World, e: PartEntry & { by: PlayerId; t: Tick }): Effect[] {
  if (e.k === 'deer/gone') { const x = e.by === 'u0' && typeof e.d === 'string' && Object.hasOwn(w.things, e.d) ? w.things[e.d as ThingId] : undefined; if (!alive(x)) return []; return [isNear(w, x.land) ? { do: 'set', id: x.id, set: { at: whereAt(w, x).c, n: { down: Math.max(1, w.t), t1: 0 } } } : { do: 'gone', id: x.id }]; }
  const p = steered(w).find((q) => q.by === e.by); const d = e.d as { on?: ThingId } | null; if (e.k !== 'deer/sneak' || !p || !d || typeof d !== 'object') return []; const o = offersFor(w, p).find((q) => q.give?.k === e.k && !q.whyNot && q.act.on === d.on); const steps = o && creep(w, p, w.things[d.on!]); if (!steps) return []; if (!steps.length) steps.push({ do: 'wait', ticks: 10 }); // it comes nearer by itself
  return [{ do: 'plan', who: p.id, plan: { from: 'deer', why: o!.say, steps, gone: 0, start: placeOf(w, p), slot: `sneak/${d.on}`, trade: 'hunter' } }];
}
/** The one place where a hunt ends with an animal hit, near and far, by a throw, by a shot or as a sum: two meat or more and one hide, in the arms as far as they go and the rest at their feet. */
function hit(w: World, p: Person, x: Thing): Effect[] {
  const gone: Effect = { do: 'ask', k: 'deer/gone', d: x.id }; const all = meatOf(w, p); const meat = Math.min(all, holdsYet(w, p, 'meat')); const hide = Math.min(1, Math.max(0, Math.floor((bears(w, p) - borne(p.load) - meat * SIZE.meat) / SIZE.hide))); const rest: Goods = { ...(meat < all ? { meat: all - meat } : {}), ...(hide ? {} : { hide: 1 }) };
  return [...(meat ? [{ do: 'goods', at: p.id, what: 'meat', n: meat } as const] : []), ...(hide ? [{ do: 'goods', at: p.id, what: 'hide', n: 1 } as const] : []), ...(loads(rest) ? [{ do: 'thing', kind: 'hands/heap', land: p.land, at: placeOf(w, p), more: { town: p.stays ?? p.town, ...(p.trip ? { trip: p.trip } : {}), holds: rest } } as const] : []), gone, ...(arm(p) === 'spear' ? others.hands.wears(w, p, 'spear') : [])]; // whoever has a bow uses that
}
/** Does it hit? By how good they are, what they hold and the moment. */
const levelOf = (w: World, p: Person): Level => (w.rules.jobs ? others.jobs.level(w, p.id, 'hunter') : 1);
const strikes = (w: World, p: Person, x: Thing): boolean => pickOf(w.seed, 'deer/throw', `${p.id}|${x.id}`, w.t, 100) < HITS[arm(p)][levelOf(w, p) - 1];
function done(w: World, p: Person, act: Act): Effect[] {
  const x = w.things[act.on as ThingId]; if (act.kind !== 'deer/throw' || !alive(x) || x.land !== p.land || !armed(p)) return []; const at = whereAt(w, x).c; const c = placeOf(w, p); if (running(w, x) || apart2(at, c) > REACH[arm(p)] + 20) return []; const got = strikes(w, p, x); const tell: Effect[] = p.by ? [{ do: 'news', weight: 2, who: [p.id], at, land: p.land, say: got ? say(holdsYet(w, p, 'hide') < 3 ? 'hit-rest' : 'hit', { name: p.name }) : say('miss') }] : [];
  const end = [...(got ? hit(w, p, x) : []), ...flee(w, p.land, String(x.n.g), c, got ? x.id : undefined), ...tell]; return end.length ? end : [keep(w, p.land, {})]; // a miss with nowhere for them to run is a throw all the same, and teaches as much
}
/** A hunt that nobody saw, for `hands/hunt`: one of those on that bank, the one they went for if it is still there. */
function hunt(w: World, p: Person, act: Act): Effect[] { if (!armed(p) || p.by) return []; /* whoever is steered hunts with their own eyes */ const c = placeOf(w, p); const side = sideOf(w, p.land, c); const x = w.things[act.on as ThingId]; const y = alive(x) && x.land === p.land && sideOf(w, p.land, x.at) === side ? x : [...game(w, p.land, side)].sort((a, b) => apart2(a.at, c) - apart2(b.at, c) || no(a.id) - no(b.id))[0]; return y ? hit(w, p, y) : []; }

/** Whoever nobody steers and is out for a deer, near: there by the shortest way, the last of it slowly, and a throw. The rest of their plan is what `work` would give them again: home with it. */
function hunts(w: World, p: Person): Effect[] {
  const own = p.plan!.from === 'deer'; const s = p.plan!.steps[0]; if (s?.do === 'act' && s.act.kind !== 'hands/hunt') return NONE; if (!p.plan!.steps.some((q) => q.do === 'act' && q.act.kind === 'hands/hunt') && !own) return NONE; // on the way home with it
  const give = (why: string, steps: Step[], id: ThingId): Effect[] => [{ do: 'plan', who: p.id, plan: { from: 'deer', why: say(why), steps, gone: 0, start: placeOf(w, p), slot: `hunt/${id}`, trade: 'hunter' } }]; const stop: Effect[] = [{ do: 'plan', who: p.id, plan: null }];
  if (!armed(p)) return own ? stop : NONE; if (isDark(w.t)) return stop; const c = placeOf(w, p); const [n] = about(w, p, 40_000); if (!n) return deerIn(w, p.land).some((x) => alive(x) && running(w, x)) ? (s?.do === 'wait' && own ? NONE : give('waiting', [{ do: 'wait', ticks: 40 }], p.plan!.slot!.slice(5) as ThingId)) : stop;
  if (n.d <= REACH[arm(p)]) return give('hunting', [{ do: 'act', act: aims(p, n.x) }], n.x.id); if (n.d <= NOTICED) { if (own && p.plan!.steps.length > 1) return NONE; const l = creep(w, p, n.x); return l?.length ? give('hunting', [...l, { do: 'wait', ticks: 20 }], n.x.id) : stop; }
  if (own ? s?.do === 'go' : s?.do !== 'act') return NONE; if (!reach(w, p.land, c, n.c)) return stop; const { cells } = pathOf(w, p.land, c, stand(w, p.land, n.c), 'foot'); const to = cells.find((q) => apart2(q, n.c) <= 169); return to === undefined ? stop : give('hunting', [{ do: 'go', to }, { do: 'wait', ticks: 20 }], n.x.id);
}
/** What can be hunted on one bank, by number: for whoever hands out the work. */
const lists = new WeakMap<readonly Thing[], Record<string, readonly Thing[]>>();
function game(w: World, land: LandId, side: 'h' | 'f'): readonly Thing[] { const all = deerIn(w, land); let m = lists.get(all); if (!m) lists.set(all, m = {}); return (m[side] ??= all.filter((x) => sideOf(w, land, x.at) === side)).filter(alive); }

export const part: Part = {
  name: 'deer', version: 1, text, things: { deer: { label: 'Deer' } }, offers: offersFor, entry, done, tick, dawn,
  hour: (w, land, near) => { const made = first(w, land); return made.length ? made : near ? NONE : settled(w, land, true); },
};
/** The same, the nearest to a store first, kept until one of them is somewhere else: this is asked for everybody who has nothing to do. With those that were hit just now. */
const ways = new WeakMap<readonly Thing[], Map<string, { ats: Cell[]; l: readonly Thing[] }>>();
function nearest(w: World, land: LandId, side: 'h' | 'f', from: Cell): readonly Thing[] {
  const all = deerIn(w, land); if (!all.length) return all; let m = ways.get(all); if (!m) ways.set(all, m = new Map()); const k = side + from; const had = m.get(k); if (had && all.every((x, i) => x.at === had.ats[i])) return had.l;
  const l = all.filter((x) => sideOf(w, land, x.at) === side).sort((a, b) => apart2(a.at, from) - apart2(b.at, from)); m.set(k, { ats: all.map((x) => x.at), l }); return l;
}

export const offers = { hunt, nearest };

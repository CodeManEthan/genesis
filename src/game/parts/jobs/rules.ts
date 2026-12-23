/* What somebody is good at. It comes from doing it, and it shows in what they make. */
import {
  GOODS, HIGH, HOUR, JOBS, WIDE,
  type Act, type Cell, type Effect, type Good, type Goods, type Grade, type Job, type Kind, type LandId, type Level, type Offer, type Part, type PartEntry, type Person, type PersonId, type Say, type Survey, type Task, type Thing, type ThingId, type Town, type TownId, type World,
} from '../../types.ts';
import { apart2, bears, cellOf, dayOf, fills, gridOf, isGrown, loads, openAt, peopleIn, peopleOf, placeOf, reach, sideOf, steered, still, thingsOf, whereIs } from '../../core.ts';
import { about, doorOf, wallsOf } from '../../land/house.ts';
import { FULL, goAnd, has as holds, isCell, needs, standBy, takes } from '../../having.ts';
import { offers as others } from '../../offers.ts';
import { FAST, FINE, GOOD, MASTER, MENDS, MOST, TABLE, TURNS_OUT, WANTED, levelAt, type Fine } from './table.ts';
import { text } from './words.ts';

/** `beside`: hours today at a trade beside somebody better. `hands`: how many good ones were at a piece of work and how many in all, counted every hour. `self`: who took up their job without being asked.
 * `top`: the masters of each town. `laid`: the lands whose fish and game are laid out. `brewed`: the day of a master's last draught. */
interface Slice { beside: Record<PersonId, Partial<Record<Job, number>>>; hands: Record<string, [good: number, all: number]>; self: PersonId[]; top: Record<TownId, Partial<Record<Job, [id: PersonId, name: string][]>>>; laid: LandId[]; brewed: Record<PersonId, number> }
const NEW: Slice = { beside: {}, hands: {}, self: [], top: {}, laid: [], brewed: {} };
const sliceOf = (w: World): Slice => ({ ...NEW, ...(w.slices.jobs as Slice | undefined) });
const selves = new WeakMap<readonly PersonId[], Set<PersonId>>(); // a list of thousands that everybody is asked after. It is never changed, only replaced
const bySelf = (w: World, who: PersonId): boolean => { const l = (w.slices.jobs as Slice | undefined)?.self; if (!l?.length) return false; let s = selves.get(l); if (!s) selves.set(l, s = new Set(l)); return s.has(who); };

/* ---- while the game is closed ----
 * A choice of this part's own, and it may change: people learn and forget then as they always do. With `false` both stand still. */
const LEARNS_CLOSED = true;

const LINE = { need: 2200, holds: 6, back: 2 }; const SNARE = { need: 3000, holds: 12, back: 4, load: 3 }; // `load`: portions of game in a load of meat
const TEACH = 72; const HAND = 11; const BY = 5; // squared cells: beside somebody, within reach, at this very spot
const FADE = 3; export const ROW = 240; const WIDEST = 196; // ticks to row over; how far a boat goes, squared
const HAUL = 8; // food in the great net every morning
const BOW = 125; // how much quicker game is had with a bow
const WORKED_AS: Partial<Record<Kind, Kind>> = { 'river/raft': 'river/tie' }; // what is made, and the work it is made by, where the two have different names

const num = (id: string): number => Number(id.slice(1));
const say = (key: Kind, w?: Say['with']): Say => (w ? { key, with: w } : { key });
const homeOf = (p: Person): TownId => p.stays ?? p.town;
const pts = (p: Person, job: Job): number => p.practice[job] ?? 0;
const levelOf = (p: Person, job: Job): Level => levelAt(p.practice[job] ?? 0);
const roomy = (w: World, p: Person, what: Good): number => bears(w, p, what) - fills(p.load);
const near = (w: World, land: LandId, a: Cell, b: Cell, d: number): boolean => apart2(a, b) <= d && sideOf(w, land, a) === sideOf(w, land, b);
/** The job they were asked to take up, else what they have done most. */
function jobOf(p: Person): Job | null { if (p.aim) return p.aim; let best: Job | null = null; for (const j of JOBS) if (pts(p, j) > (best ? pts(p, best) : 0)) best = j; return best; }

/* ---- how a thing turns out ---- */
function makes(w: World, p: Person, kind: Kind): Grade | null {
  const row = TABLE[kind]; if (!row) return 'sound'; const [trade, tier] = row; let level = levelOf(p, trade);
  if (tier === 'middle') { // several at one thing: it is as good as it should be if one in four of them was
    const { hands } = sliceOf(w); const from = `${p.land}|${WORKED_AS[kind] ?? kind}|`; const c = placeOf(w, p); let bd = HAND + 1; let had: [number, number] | null = null;
    for (const k in hands) { if (!k.startsWith(from)) continue; const at = cellIn(w, k.slice(from.length)); const d = at === null ? bd : apart2(at, c); if (d < bd) { bd = d; had = hands[k]; } }
    if (had) level = had[0] * 4 >= had[1] ? 1 : 0;
  }
  return TURNS_OUT[tier][level];
}
/** How a house that is being built turns out as things are: by whoever has been at it so far, else by `who`, if they build it. */
export function siteGrade(w: World, site: Thing, who: Person | null): Grade | null { const n = sliceOf(w).hands[`${site.land}|homes/build|${site.id}`]; return n ? (n[0] * 4 >= n[1] ? 'sound' : 'rough') : who ? TURNS_OUT.middle[levelOf(who, 'builder')] : null; }
const cellIn = (w: World, on: string): Cell | null => { if (on[0] !== 'x') return Number(on); const x = w.things[on as ThingId]; return x ? whereIs(w, x) : null; };

/* ---- once a day ---- */
/** Points for a day's work at one trade. */
function gained(level: Level, ticks: number, beside: number): number { const extra = Math.min(ticks, beside * HOUR) * (level ? 2 : 1); return level ? Math.floor((ticks + extra + 900) / 1800) : Math.floor((ticks + extra + 300) / 600); }
function dawn(w: World, land: LandId): Effect[] {
  const out: Effect[] = []; const s = sliceOf(w); const beside = { ...s.beside }; const self = new Set(s.self); const people = peopleIn(w, land); const learns = w.away === null || LEARNS_CLOSED; let news = false;
  const now = new Map<PersonId, Person['practice']>(); const risen = new Map<string, Person[]>();
  for (const p of people) {
    const had = beside[p.id]; if (had) { delete beside[p.id]; news = true; } if (!learns || still(w, p)) continue;
    let most: Job | null = null; for (const j of JOBS) if ((p.today[j] ?? 0) > (most ? p.today[most]! : 0)) most = j; if (!most) continue; // nobody loses anything on a day without work
    const practice = { ...p.practice }; let changed = false;
    for (const j of JOBS) {
      const was = pts(p, j); const ticks = p.today[j] ?? 0; let n = ticks ? Math.min(MOST, was + gained(levelAt(was), ticks, had?.[j] ?? 0)) : was;
      if (j !== most && n > GOOD) n = Math.max(GOOD, n - FADE); if (n === was) continue; practice[j] = n; changed = true;
      if (levelAt(n) > levelAt(was)) { const k = `${homeOf(p)}|${levelAt(n)}|${j}`; const l = risen.get(k); if (l) l.push(p); else risen.set(k, [p]); }
    }
    if (changed) { now.set(p.id, practice); out.push({ do: 'person', who: p.id, set: { practice } }); }
  }
  const after = (p: Person): Person['practice'] => now.get(p.id) ?? p.practice;
  /* who has become good, and at what */
  for (const [k, l] of risen) { const [town, level, job] = k.split('|') as [TownId, string, Job]; const rank = level === '2' ? 'master' : 'good'; const weight = level === '2' ? 2 : 1;
    if (l.length > 3) out.push({ do: 'news', weight, who: l.slice(0, 8).map((p) => p.id), at: null, land, say: { key: `jobs/${rank}-many`, with: { n: l.length, town: w.towns[town]?.name ?? '' } } });
    else for (const p of l) out.push({ do: 'news', weight, who: [p.id], at: placeOf(w, p), land, say: { key: `jobs/${rank}-${job}`, with: { name: p.name } } }); }
  /* a job for whoever has none: what the town is most short of */
  const counts = new Map<TownId, { n: number; of: Record<Job, number> }>();
  const count = (town: TownId) => { let c = counts.get(town); if (!c) { c = { n: 0, of: { forager: 0, hunter: 0, fisher: 0, builder: 0 } }; for (const q of peopleOf(w, town)) if (isGrown(w, q)) { c.n++; const j = jobOf(now.has(q.id) ? { ...q, practice: now.get(q.id)! } : q); if (j) c.of[j]++; } counts.set(town, c); } return c; };
  for (const p of people) {
    if (!learns || !isGrown(w, p) || still(w, p)) continue; const good = JOBS.some((j) => (after(p)[j] ?? 0) >= GOOD);
    if (p.aim) { if (self.has(p.id) && (after(p)[p.aim] ?? 0) >= GOOD) { self.delete(p.id); news = true; out.push({ do: 'person', who: p.id, set: { aim: null } }); } continue; }
    if (good) continue; const c = count(p.town); const old = jobOf({ ...p, practice: after(p) }); if (old) c.of[old]--;
    let to: Job = JOBS[0]; for (const j of JOBS) if (WANTED[j] * c.n - 10 * c.of[j] > WANTED[to] * c.n - 10 * c.of[to]) to = j;
    c.of[to]++; self.add(p.id); news = true; out.push({ do: 'person', who: p.id, set: { aim: to } });
  }
  for (const i of self) if (!w.people[i]) { self.delete(i); news = true; } for (const i in beside) if (!w.people[i as PersonId]) { delete beside[i as PersonId]; news = true; }
  /* the masters of each town of this land, so that it is noticed when the last one goes */
  const top = { ...missed(w, land, s.top, out) }; if (Object.keys(top).some((i) => top[i as TownId] !== s.top[i as TownId])) news = true; for (const t of Object.values(w.towns)) { if (t.land !== land) continue; const m: Slice['top'][TownId] = {}; for (const p of peopleOf(w, t.id)) { const a = after(p); for (const j of JOBS) if ((a[j] ?? 0) >= MASTER) (m[j] ??= []).push([p.id, p.name]); } if (JSON.stringify(m) !== JSON.stringify(top[t.id] ?? {})) { top[t.id] = m; news = true; } }
  const brewed = { ...s.brewed }; for (const i in brewed) if (!w.people[i as PersonId] || brewed[i as PersonId] < dayOf(w.t)) { delete brewed[i as PersonId]; news = true; }
  if (news) out.push({ do: 'slice', value: { ...s, beside, self: [...self], top, brewed } satisfies Slice });
  /* the water and the woods fill up again, and the net is full */
  for (const x of thingsOf(w, land, 'jobs/reach')) if (Number(x.n.left) < LINE.holds) out.push({ do: 'set', id: x.id, set: { n: { left: Math.min(LINE.holds, Number(x.n.left) + LINE.back) } } });
  for (const x of thingsOf(w, land, 'jobs/run')) if (Number(x.n.left) < SNARE.holds) out.push({ do: 'set', id: x.id, set: { n: { left: Math.min(SNARE.holds, Number(x.n.left) + SNARE.back) } } });
  for (const x of thingsOf(w, land, 'jobs/net')) { const old = thingsOf(w, land, 'hands/heap').find((y) => y.at === x.at && y.town === x.town && !y.trip); const n = HAUL - (old?.holds?.fish ?? 0); if (n > 0) out.push(old ? { do: 'goods', at: old.id, what: 'fish', n } : { do: 'thing', kind: 'hands/heap', land, at: x.at, more: { town: x.town, holds: { fish: n } } });
    if (n > 0) out.push({ do: 'news', weight: x.n.hauled ? 1 : 2, who: [], at: x.at, land, say: say('jobs/hauled', { n }) }); if (n > 0 && !x.n.hauled) out.push({ do: 'set', id: x.id, set: { n: { hauled: 1 } } }); }
  return out;
}

/* ---- every hour ---- */
/** Has the last master of something gone since `top` was written down? Asked every hour, and at dawn before it is written anew: whoever has starved is gone by then. */
function missed(w: World, land: LandId, was: Slice['top'], out: Effect[]): Slice['top'] {
  let top = was; for (const i in was) { const t = w.towns[i as TownId]; if (t?.land !== land) continue; for (const j of JOBS) { const had = was[i as TownId][j]; if (!had?.length) continue; const here = had.filter(([id]) => w.people[id]?.town === t.id); if (here.length === had.length) continue;
    if (top === was) top = { ...was }; top[t.id] = { ...top[t.id], [j]: here }; const last = had.find((x) => !here.includes(x))!; if (!here.length) out.push({ do: 'news', weight: 2, who: w.people[last[0]] ? [last[0]] : [], at: t.at, land, say: { key: `jobs/lost-${j}`, with: { name: last[1], town: t.name } } }); } }
  return top;
}
/** Everybody is looked at once. Whoever is better at a trade is a short list, and only they are looked for. */
function hour(w: World, land: LandId): Effect[] {
  const first = layOut(w, land); if (first.length) return first; const s = sliceOf(w); const out: Effect[] = []; let { beside, hands, top } = s; const at: [p: Person, job: Job, level: Level, c: Cell][] = []; const better = new Map<Job, [level: Level, c: Cell][]>(); const now = new Map<string, [number, number]>();
  for (const p of peopleIn(w, land)) {
    const plan = p.plan; const a = plan?.steps[0]; if (!plan || a?.do !== 'act' || p.down !== null) continue; const job = plan.trade ?? a.act.trade; if (!job || still(w, p)) continue; const level = levelOf(p, job); const c = cellOf(p.u, p.v); at.push([p, job, level, c]);
    if (level) { const l = better.get(job); if (l) l.push([level, c]); else better.set(job, [[level, c]]); }
    if (!a.act.own && TABLE[a.act.kind]?.[1] === 'middle') { const k = `${land}|${a.act.kind}|${a.act.on}`; const n = now.get(k) ?? [0, 0]; n[1]++; if (levelOf(p, TABLE[a.act.kind]![0])) n[0]++; now.set(k, n); }
  }
  if (better.size) for (const [p, job, level, c] of at) if (level < 2 && better.get(job)?.some(([l, x]) => l > level && apart2(x, c) <= TEACH)) { if (beside === s.beside) beside = { ...beside }; beside[p.id] = { ...beside[p.id], [job]: (beside[p.id]?.[job] ?? 0) + 1 }; }
  for (const k in hands) { if (!k.startsWith(land + '|') || now.has(k)) continue; const on = k.split('|')[2]; if (on[0] === 'x' ? w.things[on as ThingId] : w.done[k]) continue; if (hands === s.hands) hands = { ...hands }; delete hands[k]; } // it is finished, or given up
  for (const [k, [good, all]] of now) { if (hands === s.hands) hands = { ...hands }; const old = hands[k] ?? [0, 0]; hands[k] = [old[0] + good, old[1] + all]; }
  top = missed(w, land, top, out);
  if (beside !== s.beside || hands !== s.hands || top !== s.top) out.push({ do: 'slice', value: { ...s, beside, hands, top } satisfies Slice }); return out;
}

/* ---- where there are fish and game ---- */
const shores = new WeakMap<Survey, Set<Cell>>(); // the same whenever it is asked: the survey alone
const WATER = '~:='; const RIM = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]] as const;
/** Dry cells with deep water within two cells. */
function shoreOf(w: World, land: LandId): Set<Cell> {
  const s = w.lands[land].survey; let k = shores.get(s); if (k) return k; k = new Set(); const g = gridOf(w, land).ground;
  for (let c = 0; c < g.length; c++) if ((g[c] === '.' || g[c] === 'w') && RIM.some(([u, v]) => { const x = (c % WIDE) + u; const y = Math.floor(c / WIDE) + v; return x >= 0 && x < WIDE && y >= 0 && y < HIGH && '~='.includes(g[y * WIDE + x]); })) k.add(c);
  shores.set(s, k); return k;
}
/** Laid once, on the first tick or hour that is lived there and not with the survey: who and what the game begins with keep their numbers. */
function layOut(w: World, land: LandId): Effect[] {
  if ((w.slices.jobs as Slice | undefined)?.laid?.includes(land) || !Object.keys(w.towns).length) return []; const s = sliceOf(w); const out: Effect[] = [{ do: 'slice', value: { ...s, laid: [...s.laid, land] } satisfies Slice }];
  const { places } = w.lands[land].survey; const home = places.home!; const g = gridOf(w, land).ground; const taken = Object.values(places); const byHome = (l: Cell[]): Cell[] => l.sort((a, b) => apart2(a, home) - apart2(b, home) || a - b);
  const pick = (l: Cell[], apart: number, most: number, kind: 'jobs/reach' | 'jobs/run', n: Thing['n']): void => { const had: Cell[] = []; for (const c of l) { if (had.length >= most) break; if (had.some((x) => apart2(x, c) < apart) || !openAt(w, land, c) || !reach(w, land, c, home)) continue; had.push(c); out.push({ do: 'thing', kind, land, at: c, more: { n } }); } };
  pick(byHome([...shoreOf(w, land)].filter((c) => ('~='.includes(g[c + 1] ?? '#') || '~='.includes(g[c - 1] ?? '#')) /* a rod reaches no farther */ && !taken.some((x) => apart2(x, c) <= 25))), 49, 14, 'jobs/reach', { left: LINE.holds, taken: 0 });
  const woods: Cell[] = []; for (let c = 0; c < g.length; c++) if (g[c] === 'w' && apart2(c, home) >= 130 && (places.meadow === undefined || apart2(c, places.meadow) >= 130)) woods.push(c);
  const water = out.flatMap((e) => (e.do === 'thing' ? [e.at] : [])); pick(byHome(woods.filter((c) => !water.some((x) => apart2(x, c) <= 25))), 169, 5, 'jobs/run', { left: SNARE.holds, taken: 0 }); return out;
}

/* ---- what is to hand ---- */
/** Whose loads count for making something: their arms, what they pull, and stores, heaps and standing carts of theirs or of nobody's within 5 cells. */
function toHand(w: World, p: Person, c: Cell): [id: ThingId | PersonId, g: Goods][] {
  const out: [ThingId | PersonId, Goods][] = [[p.id, p.load]]; if (p.pulls && w.things[p.pulls]?.holds) out.push([p.pulls, w.things[p.pulls].holds!]);
  for (const x of thingsOf(w, p.land)) if (x.holds && !x.puller && (x.kind === 'life/store' || x.kind === 'hands/heap' || x.pull) && (p.trip ? x.trip === p.trip : !x.trip && (!x.town || x.town === homeOf(p) || x.town === p.town)) && near(w, p.land, x.at, c, 25)) out.push([x.id, x.holds]);
  return out;
}
const sum = (l: [unknown, Goods][], what: Good): number => { let n = 0; for (const [, g] of l) n += g[what] ?? 0; return n; };
const covers = (l: [unknown, Goods][], cost: Goods): boolean => GOODS.every((g) => sum(l, g) >= (cost[g] ?? 0));
function pay(l: [ThingId | PersonId, Goods][], cost: Goods): Effect[] { const out: Effect[] = []; for (const what of GOODS) { let n = cost[what] ?? 0; for (const [at, g] of l) { const k = Math.min(n, g[what] ?? 0); if (k > 0) { out.push({ do: 'goods', at, what, n: -k }); n -= k; } } } return out; }
const listed = (g: Goods): string => GOODS.filter((k) => g[k]).map((k) => `${g[k]} ${k}`).join(', ');

/* ---- ground for what a master builds ---- */
/** The walls of a long house: two houses side by side. The door is on the lower left. */
const longWalls = (c: Cell): Cell[] => [...new Set([...wallsOf(c - 1), ...wallsOf(c), ...wallsOf(c + 1)])];
/** A ring of open ground all round it, so that nobody is ever shut in or cut off. */
function fitsLong(w: World, land: LandId, c: Cell): boolean {
  const u = c % WIDE; const v = Math.floor(c / WIDE); if (u < 7 || v < 5 || u > WIDE - 8 || v > HIGH - 6) return false; const g = gridOf(w, land).ground; const side = sideOf(w, land, c); const inner = new Set(about(c, 3, 2, 2)); const under = new Set(about(c, 2, 1, 1)); const { trees, places } = w.lands[land].survey; const { felled } = w.lands[land];
  return about(c, 3, 2, 2).every((x) => (g[x] === '.' || g[x] === 'w') && openAt(w, land, x) > 0 && sideOf(w, land, x) === side) && !Object.values(places).some((x) => inner.has(x)) && !thingsOf(w, land).some((x) => (x.kind === 'hands/heap' ? under : inner).has(x.at) || x.shut?.some((q) => inner.has(q)) || (x.beds && apart2(x.at, c) <= 25)) && !trees.some(([id, at]) => under.has(at) && !felled.includes(id));
}
/** Where a well goes: a step away, on dry ground where nothing stands, and never up against a house, a store or a fire. */
export function wellSpot(w: World, land: LandId, c: Cell): Cell | null { const g = gridOf(w, land).ground; const full = thingsOf(w, land).filter((x) => apart2(x.at, c) <= 25); for (const [du, dv] of [[1, 1], [-1, 1], [1, 0], [-1, 0], [0, 1], [0, 0]]) { const x = c + dv * WIDE + du; if ('.w'.includes(g[x] ?? '#') && openAt(w, land, x) && sideOf(w, land, x) === sideOf(w, land, c) && !full.some((y) => y.at === x || y.door === x || ((y.beds || y.kind === 'life/store' || y.kind === 'hands/fire') && apart2(y.at, x) <= 8))) return x; } return null; }
/** Is it mostly water between two cells? A shore on the other side may belong to other water. */
function wetWay(w: World, land: LandId, a: Cell, b: Cell): boolean { const g = gridOf(w, land).ground; const u = a % WIDE; const v = Math.floor(a / WIDE); const du = (b % WIDE) - u; const dv = Math.floor(b / WIDE) - v; const n = Math.max(Math.abs(du), Math.abs(dv)); let dry = 0; for (let i = 1; i < n; i++) if (!WATER.includes(g[(v + Math.trunc((dv * i) / n)) * WIDE + u + Math.trunc((du * i) / n)])) dry++; return dry * 2 < n; }
/** Where a boat lands that is rowed over from here: the nearest cell by the same water on the other bank. */
export function over(w: World, land: LandId, c: Cell): Cell | null { const side = sideOf(w, land, c); let best: Cell | null = null; let bd = WIDEST + 1; for (const x of shoreOf(w, land)) { const d = apart2(x, c); if (d < bd && sideOf(w, land, x) !== side && openAt(w, land, x) && wetWay(w, land, c, x)) { bd = d; best = x; } } return best; }
/** Who comes along: somebody who cannot walk, else one of the same squad. Nobody when there are goods in the boat. */
export function mate(w: World, p: Person, boat: Thing): Person | null { if (loads(boat.holds ?? {})) return null; const c = placeOf(w, p); let best: Person | null = null; for (const q of peopleIn(w, p.land)) if (q !== p && !q.by && !q.pulls && (q.down !== null || (p.squad && q.squad === p.squad)) && near(w, p.land, placeOf(w, q), c, HAND) && (!best || (best.down === null && q.down !== null))) best = q; return best; }

/** Where a piece of a master's work is begun already, within reach of the hands: it goes on there, by whoever is a master, and not a step beside it. */
function begun(w: World, land: LandId, what: Fine, c: Cell): Cell | null {
  let best: Cell | null = null; let bd = HAND + 1; for (let dv = -3; dv <= 3; dv++) for (let du = -3; du <= 3; du++) { const d = du * du + dv * dv; const x = c + dv * WIDE + du; if (d < bd && w.done[`${land}|jobs/${what}|${x}`] && near(w, land, x, c, HAND)) { bd = d; best = x; } } return best;
}

/* ---- on a spot that was picked ---- */
const missing = (l: [unknown, Goods][], cost: Goods): Say | null => { const what = GOODS.find((g) => sum(l, g) < (cost[g] ?? 0)); return what ? needs(what, cost[what]!) : null; };
/** Why a well or a long house cannot go there, or null. */
function unfit(w: World, p: Person, k: Kind, at: Cell): Say | null {
  const what = k === 'jobs/well' ? 'well' : k === 'jobs/longhouse' ? 'longhouse' : null; if (!what || !isCell(at) || gridOf(w, p.land).ground[at] !== '.') return { key: 'hands/no-room' }; if (what === 'well' ? wellSpot(w, p.land, at) === null : !fitsLong(w, p.land, at)) return say('jobs/no-room');
  if (what === 'well' && thingsOf(w, p.land, 'jobs/well').some((x) => apart2(x.at, at) <= 16)) return say('jobs/has-well'); const by = standBy(w, p, at, true, HAND); if (by === null) return { key: 'hands/no-path' };
  const no = missing(toHand(w, p, by), FINE[what].cost); return no ? { key: 'hands/too-far', with: { what: no.with!.what } } : null;
}

/* ---- what can be done from here ---- */
const making = (what: Fine, on: Act['on'], more: Partial<Act> = {}): Act => ({ kind: `jobs/${what}`, on, need: FINE[what].need, trade: FINE[what].trade, ...more });
function offersFor(w: World, p: Person): Offer[] {
  if (p.down !== null) return []; const land = p.land; const c = placeOf(w, p); const out: Offer[] = []; const grown = isGrown(w, p); const by = thingsOf(w, land).filter((x) => near(w, land, x.at, c, 16)); const g = gridOf(w, land).ground;
  const add = (act: Act, rank: number, no: Say | null, more: Partial<Offer> = {}): void => { out.push({ act, say: say(act.kind), ...more, ...(no ? { whyNot: no } : {}), rank: no ? 9 : rank }); };
  for (const x of by) if (apart2(x.at, c) <= BY) {
    if (x.kind === 'jobs/reach') add({ kind: 'jobs/line', on: x.id, need: LINE.need, own: 1, trade: 'fisher' }, 3, roomy(w, p, 'fish') < 1 ? FULL : Number(x.n.left) < 1 ? say('jobs/fished-out') : null);
    if (x.kind === 'jobs/run' && grown) add({ kind: 'jobs/snare', on: x.id, need: SNARE.need, own: 1, trade: 'hunter' }, 3, roomy(w, p, 'meat') < 1 ? FULL : Number(x.n.left) < SNARE.load ? say('jobs/no-game') : null);
  }
  if (!grown) return out;
  for (const x of by) { const m = MENDS[x.kind]; if (m && x.n.grade === 'rough') add({ kind: 'jobs/mend', on: x.id, need: m.need, trade: m.trade }, 3, levelOf(p, m.trade) ? null : say('jobs/only-good')); }
  /* what only a master makes. What can be made anywhere everybody sees, and who can; the rest, whoever has what it takes beside them */
  const l = toHand(w, p, c); const fine = (what: Fine, rank: number, act: Act, more: Partial<Offer> = {}, no: Say | null = null): void => {
    const { trade, cost } = FINE[what]; const master = levelOf(p, trade) === 2; const has = covers(l, cost); if (!master && !has && !more.make) return;
    add(act, has && rank > 4 ? 4 : rank, !master ? say(`jobs/only-${trade}`, { need: listed(cost) }) : no ?? (has ? null : missing(l, cost)), { cost, ...more });
  };
  for (const q of peopleIn(w, land)) if (q.down !== null && q !== p && near(w, land, placeOf(w, q), c, BY)) { fine('draught', 1, making('draught', placeOf(w, q), { data: num(q.id) }), { say: say('jobs/draught', { name: q.name }) }, sliceOf(w).brewed[p.id] === dayOf(w.t) ? say('jobs/one-a-day') : null); break; }
  const shaft = p.pulls ? { key: 'hands/let-go' } as const : null; if (!holds(p, 'bow')) fine('bow', 8, making('bow', c, { own: 1 }), { make: 'hands' }, shaft);
  const hull = begun(w, land, 'boat', c) ?? (shoreOf(w, land).has(c) ? c : null); if (hull !== null && !by.some((x) => x.kind === 'jobs/boat')) fine('boat', 8, making('boat', hull), {}, over(w, land, hull) === null ? say('jobs/no-shore') : null);
  for (const x of by) if (x.kind === 'jobs/reach' && apart2(x.at, c) <= BY) fine('net', 8, making('net', x.id), {}, by.some((y) => y.kind === 'jobs/net' && y.at === x.at) ? say('jobs/has-net') : null);
  for (const what of ['well', 'longhouse'] as const) {
    if (what === 'well' && !sum(l, 'stone') && !w.rules.crag) continue; // before there is a crag nobody has seen a stone
    const on = p.pulls ? null : begun(w, land, what, c); if (on !== null) fine(what, 4, making(what, on), { say: say(what === 'well' ? 'jobs/well-on' : 'jobs/longhouse-on') }, (what === 'well' ? wellSpot(w, land, on) !== null : fitsLong(w, land, on)) ? null : say('jobs/no-room'));
    fine(what, 8, making(what, c), { make: 'spot', give: { k: `jobs/${what}`, d: {} } }, shaft);
  }
  /* a boat that is there: anybody rows it */
  for (const x of by) if (x.kind === 'jobs/boat' && apart2(x.at, c) <= BY) {
    const q = mate(w, p, x); add({ kind: 'jobs/row', on: x.id, need: ROW, own: 1 }, 3, p.pulls ? say('jobs/no-cart') : over(w, land, x.at) === null ? say('jobs/no-shore') : null, q ? { say: say('jobs/row-with', { name: q.name }) } : {});
    const free = (x.room ?? 0) - loads(x.holds ?? {}); if (free > 0) for (const what of GOODS) if (p.load[what] && what !== 'water') out.push({ act: { kind: 'jobs/stow', on: x.id, need: 0 }, say: say('jobs/stow', { what }), give: { k: 'jobs/stow', d: { at: x.id, what } }, uses: what, rank: 4 });
  }
  return out;
}

/* ---- the work is done ---- */
const at = (w: World, p: Person, act: Act, kind: Kind, d: number): Thing | null => { const x = typeof act.on === 'string' ? w.things[act.on] : null; return x && x.kind === kind && x.land === p.land && near(w, p.land, x.at, placeOf(w, p), d) ? x : null; };
const rough = (w: World, p: Person, act: Act): Thing | null => { const x = typeof act.on === 'string' ? w.things[act.on] : null; return x && MENDS[x.kind] && x.n.grade === 'rough' && x.land === p.land && near(w, p.land, x.at, placeOf(w, p), 16) ? x : null; };
const left = (x: Thing | null): number => Number(x?.n.left ?? 0);
function ready(w: World, p: Person, act: Act): boolean {
  if (act.kind === 'jobs/line') return left(at(w, p, act, 'jobs/reach', HAND)) > 0 && roomy(w, p, 'fish') > 0;
  if (act.kind === 'jobs/snare') return left(at(w, p, act, 'jobs/run', HAND)) >= SNARE.load && roomy(w, p, 'meat') > 0;
  if (act.kind === 'jobs/mend') { const x = rough(w, p, act); return !!x && levelOf(p, MENDS[x.kind]!.trade) > 0; }
  const what = act.kind.slice(5) as Fine; const f = FINE[what]; if (!f) return true; if (levelOf(p, f.trade) !== 2 || !covers(toHand(w, p, placeOf(w, p)), f.cost)) return false;
  if (what !== 'well' && what !== 'longhouse' && what !== 'boat') return true; const on = act.on as Cell; // with something in the way it waits, all but done
  return near(w, p.land, on, placeOf(w, p), HAND) && (what === 'well' ? wellSpot(w, p.land, on) !== null : what === 'longhouse' ? fitsLong(w, p.land, on) : shoreOf(w, p.land).has(on) && over(w, p.land, on) !== null);
}
/** So much of one good into their arms, and what does not fit on the ground. */
function gives(w: World, p: Person, got: readonly (readonly [Good, number])[]): Effect[] {
  const out: Effect[] = []; const down: Goods = {}; let used = 0; for (const [what, n] of got) { const k = Math.min(n, Math.max(0, roomy(w, p, what) - used)); used += k; if (k) out.push({ do: 'goods', at: p.id, what, n: k }); if (n > k) down[what] = n - k; }
  return loads(down) ? [...out, { do: 'thing', kind: 'hands/heap', land: p.land, at: placeOf(w, p), more: { town: homeOf(p), ...(p.trip ? { trip: p.trip } : {}), holds: down } }] : out;
}
function done(w: World, p: Person, act: Act): Effect[] {
  const land = p.land; const c = placeOf(w, p); if (!ready(w, p, act)) return [];
  switch (act.kind) {
    case 'jobs/line': { const x = at(w, p, act, 'jobs/reach', HAND)!; const n = Number(x.n.taken) + 1; return [{ do: 'set', id: x.id, set: { n: { left: left(x) - 1, taken: n % 4 } } }, ...gives(w, p, n % 4 ? [['fish', 1]] : [['fish', 1], ['oil', 1]])]; }
    case 'jobs/snare': { const x = at(w, p, act, 'jobs/run', HAND)!; const n = Number(x.n.taken) + 1; return [{ do: 'set', id: x.id, set: { n: { left: left(x) - SNARE.load, taken: n % 2 } } }, ...gives(w, p, n % 2 ? [['meat', 1]] : [['meat', 1], ['hide', 1]])]; }
    case 'jobs/mend': { const x = rough(w, p, act)!; return [{ do: 'ask', k: MENDS[x.kind]!.ask, d: x.id }]; }
    case 'jobs/row': {
      const x = at(w, p, act, 'jobs/boat', HAND); const to = x && over(w, land, x.at); if (!x || to === null || p.pulls) return []; const q = mate(w, p, x);
      return [{ do: 'set', id: x.id, set: { at: to } }, { do: 'move', who: p.id, land, at: to }, ...(q ? [{ do: 'move', who: q.id, land, at: to } as const] : [])];
    }
  }
  const what = act.kind.slice(5) as Fine; const f = FINE[what]; if (!f) return []; const paid = pay(toHand(w, p, c), f.cost); const t = near(w, land, w.towns[homeOf(p)]?.at ?? -1, c, 196) && w.towns[homeOf(p)]?.land === land ? w.towns[homeOf(p)] : null; const town = homeOf(p);
  const made = (kind: Kind, to: Cell, more: Partial<Thing>, key: Kind): Effect[] => [...paid, { do: 'thing', kind, land, at: to, more: { town, ...more } }, { do: 'news', weight: 2, who: [p.id], at: to, land, say: say(key) }];
  switch (what) {
    case 'draught': {
      const q = w.people[`p${act.data ?? 0}`]; const s = sliceOf(w); if (!q || q.down === null || q.land !== land || !near(w, land, placeOf(w, q), c, HAND) || s.brewed[p.id] === dayOf(w.t)) return [];
      return [...paid, { do: 'heal', who: q.id, n: Math.max(1, 3 - q.health), how: say('jobs/drank') }, { do: 'slice', value: { ...s, brewed: { ...s.brewed, [p.id]: dayOf(w.t) } } satisfies Slice }, { do: 'deed', who: p.id, n: 1, say: say('jobs/woken', { name: q.name }) }, { do: 'news', weight: 2, who: [q.id, p.id], at: c, land, say: say('jobs/woken', { name: q.name }) }];
    }
    case 'bow': return holds(p, 'bow') ? [] : [...paid, takes(p, 'bow'), { do: 'news', weight: 2, who: [p.id], at: c, land, say: say('jobs/bow-ready', { name: p.name }) }];
    case 'boat': return !shoreOf(w, land).has(act.on as Cell) || !near(w, land, act.on as Cell, c, HAND) || over(w, land, act.on as Cell) === null ? [] : made('jobs/boat', act.on as Cell, { room: 4, holds: {}, n: { grade: 'fine' } }, 'jobs/boat-ready');
    case 'net': { const x = at(w, p, act, 'jobs/reach', HAND); return !x || thingsOf(w, land, 'jobs/net').some((y) => y.at === x.at) ? [] : made('jobs/net', x.at, { n: { grade: 'fine' } }, 'jobs/net-ready'); }
    case 'well': { const to = near(w, land, act.on as Cell, c, HAND) ? wellSpot(w, land, act.on as Cell) : null; return to === null ? [] : made('jobs/well', to, { n: { grade: 'fine' } }, 'jobs/well-ready'); }
    case 'longhouse': {
      const to = act.on as Cell; if (!near(w, land, to, c, HAND) || !fitsLong(w, land, to)) return [];
      return [...paid, { do: 'thing', kind: 'jobs/longhouse', land, at: to, more: { town: t?.id ?? null, beds: 8, light: { r: 3, to: -1 }, n: { grade: 'fine' }, shut: longWalls(to), door: doorOf(to - 1) } }, { do: 'news', weight: 2, who: [p.id], at: to, land, say: t ? say('jobs/longhouse-ready', { town: t.name }) : say('jobs/longhouse-alone') }];
    }
  }
  return [];
}

/* ---- what a button sends ---- */
function entry(w: World, e: PartEntry & { by: string }): Effect[] {
  const d = e.d as { who?: PersonId; job?: Job | null; points?: number; at?: ThingId; what?: Good } | null; if (!d || typeof d !== 'object') return [];
  if (e.k === 'jobs/stow') {
    const p = steered(w).find((q) => q.by === e.by); const o = p && offersFor(w, p).find((x) => { const g = x.give?.d as typeof d; return x.give?.k === e.k && g?.at === d.at && g?.what === d.what; }); if (!p || !o) return [];
    return [{ do: 'plan', who: p.id, plan: { from: 'jobs', why: o.say, steps: [{ do: 'put', at: d.at!, what: d.what!, n: 4 }], gone: 0, start: placeOf(w, p) } }];
  }
  if (e.k === 'jobs/well' || e.k === 'jobs/longhouse') { // on the spot that was picked, else where they stand
    const p = steered(w).find((q) => q.by === e.by); const o = p && offersFor(w, p).find((x) => x.give?.k === e.k && !x.whyNot); const at = (d as { at?: unknown }).at ?? o?.act.on; if (!p || !o || !isCell(at) || unfit(w, p, e.k, at)) return [];
    return [{ do: 'plan', who: p.id, plan: { from: 'jobs', why: o.say, steps: goAnd(w, p, standBy(w, p, at, true, HAND)!, { ...o.act, on: at }), gone: 0, start: placeOf(w, p) } }];
  }
  const p = typeof d.who === 'string' && Object.hasOwn(w.people, d.who) ? w.people[d.who] : null; const job = JOBS.find((j) => j === d.job); if (!p) return [];
  if (e.k === 'jobs/aim') {
    if ((!job && d.job !== null) || !isGrown(w, p) || (e.by !== 'u0' && ((p.by && p.by !== e.by) || !steered(w).some((q) => q.by === e.by && q.town === p.town)))) return []; const s = sliceOf(w); const own = s.self.includes(p.id); if (p.aim === (job ?? null) && !own) return []; // asked for what they do anyway: now it holds
    return [{ do: 'person', who: p.id, set: { aim: job ?? null } }, ...(job && !p.by && p.plan?.from === 'work' && !loads(p.load) ? [{ do: 'plan', who: p.id, plan: null } as const] : []), ...(own ? [{ do: 'slice', value: { ...s, self: s.self.filter((i) => i !== p.id) } satisfies Slice } as const] : [])];
  }
  if (e.k === 'jobs/knows') { const n = d.points; if (e.by !== 'u0' || !job || !Number.isInteger(n) || n! < 1 || pts(p, job) >= MOST) return []; return [{ do: 'person', who: p.id, set: { practice: { ...p.practice, [job]: Math.min(MOST, pts(p, job) + n!) } } }]; }
  return [];
}

/* ---- for people nobody steers ---- */
/** A well by the store, once a town has a master, the stone and none within 14 cells: where it was begun, else the nearest dry cell from which the store is still in reach. */
function tasks(w: World, town: Town): Task[] {
  const S = w.things[town.store]; const { land } = town; if (!S || S.land !== land || (S.holds?.stone ?? 0) < FINE.well.cost.stone! || thingsOf(w, land, 'jobs/well').some((x) => apart2(x.at, S.at) <= 196) || !peopleOf(w, town.id).some((p) => levelOf(p, 'builder') === 2 && !p.by && p.land === land && p.down === null)) return [];
  const g = gridOf(w, land).ground; const u = S.at % WIDE; const v = Math.floor(S.at / WIDE); let on: Cell | null = null; let bd = 1e9;
  for (let dv = -4; dv <= 4; dv++) for (let du = -4; du <= 4; du++) { const d = du * du + dv * dv; const c = S.at + dv * WIDE + du; if (d < 9 || d > 20 || u + du < 0 || u + du >= WIDE || v + dv < 0 || v + dv >= HIGH || g[c] !== '.' || !near(w, land, S.at, c, 25)) continue; const k = w.done[`${land}|jobs/well|${c}`] ? 0 : d; if (k < bd && wellSpot(w, land, c) !== null && reach(w, land, c, S.at)) { bd = k; on = c; } }
  return on === null ? [] : [{ id: `jobs/well-${town.id}`, town: town.id, why: say('jobs/making'), steps: [{ do: 'go', to: on }, { do: 'act', act: making('well', on) }], hands: 1, rank: 5, trade: 'builder' }];
}

/** Asked on every tick of everybody's work: looked up once. */
const HELPS = new Map(Object.entries(TABLE).map(([kind, row]) => [kind, { job: row![0], k: FAST[row![1]] }] as const));
export const part: Part = {
  name: 'jobs', version: 1, text,
  things: { reach: { label: 'Water with fish' }, run: { label: 'Animal tracks' }, boat: { label: 'Boat' }, net: { label: 'Big net' }, well: { label: 'Well' }, longhouse: { label: 'Long house' } },
  offers: offersFor, fits: unfit, tasks, ready, done, entry, dawn, hour, tick: layOut,
  helps(w, p, kind) { const row = HELPS.get(kind); if (!row) return 100; const k = row.k[levelAt(p.practice[row.job] ?? 0)]; return holds(p, 'bow') && row.job === 'hunter' ? Math.floor((k * BOW) / 100) : k; },
};
export const offers = {
  level: (w: World, who: PersonId, job: Job): Level => { const p = w.people[who]; return p ? levelOf(p, job) : 0; },
  asked: (w: World, who: PersonId): boolean => !!w.people[who]?.aim && !bySelf(w, who), // the player gave it to them
  jobOf: (w: World, who: PersonId): Job | null => { const p = w.people[who]; return p ? jobOf(p) : null; },
  makes: (w: World, who: PersonId, kind: Kind): Grade | null => { const p = w.people[who]; return p ? makes(w, p, kind) : null; },
};

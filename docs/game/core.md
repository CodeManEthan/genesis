# The core

`src/game/core.ts` and `src/game/save.ts`, whole, as they were tried. Copy them. Lay them out more kindly if you like, but not differently: the laws in
[the foundation](foundation.md), section 9, were run on these lines, and the same log must give the same world. The types are in section 3 there.

## `src/game/core.ts`

```ts
import {
  CELL, DAY, GOODS, HIGH, HOUR, NEXT, OWNERS, PLACES, WIDE,
  type Act, type Cell, type Effect, type Entry, type Goods, type Ground, type LandId, type PartName, type Person,
  type PersonId, type Plan, type Part, type Step, type Survey, type Thing, type ThingId, type Tick, type TownId, type TripId, type World,
} from './types.ts';

/* ---- chance: what, where, when ---- */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); return (h ^ (h >>> 16)) >>> 0;
}
export const roll = (seed: number, what: string, where: string, when: number): number => hash(`${seed}|${what}|${where}|${when}`);
export const pickOf = (seed: number, what: string, where: string, when: number, n: number): number => roll(seed, what, where, when) % n;

/* ---- time ---- */
export const hourOf = (t: Tick): number => (7 + Math.floor(t / HOUR)) % 24;
export const dayOf = (t: Tick): number => Math.floor((t + HOUR) / DAY); // a day begins at 6 in the morning
export const isDark = (t: Tick): boolean => { const h = hourOf(t); return h >= 19 || h < 6; };
export const near = (w: World): LandId[] => {
  const s = new Set<LandId>();
  if (w.away !== null) return [];
  for (const p of peopleOf(w)) if (p.by) s.add(p.land);
  for (const l of Object.values(w.looks)) if (l && w.lands[l]) s.add(l);
  return [...s].sort();
};

/* ---- lists, always in order of number ---- */
const byNo = (a: string, b: string) => Number(a.slice(1)) - Number(b.slice(1));
const cacheList = new WeakMap<object, { n: number; ids: string[] }>();
function ids(o: object): string[] { // kept until the count changes; `touch` forgets it
  const c = cacheList.get(o); if (c) return c.ids;
  const l = Object.keys(o).sort(byNo); cacheList.set(o, { n: l.length, ids: l }); return l;
}
const touch = (o: object) => { cacheList.delete(o); inLand.delete(o); };
const inLand = new WeakMap<object, Map<LandId, Person[]>>();
/** Everybody in one land, by number. Kept until somebody comes, goes or changes land. */
export const peopleIn = (w: World, land: LandId): readonly Person[] => {
  let m = inLand.get(w.people); if (!m) { m = new Map(); for (const p of peopleOf(w)) { const l = m.get(p.land); if (l) l.push(p); else m.set(p.land, [p]); } inLand.set(w.people, m); } return m.get(land) ?? [];
};
const everybody = new WeakMap<object, { ids: string[]; all: Person[] }>();
export const peopleOf = (w: World, town?: string): readonly Person[] => {
  const l = ids(w.people); let c = everybody.get(w.people); if (!c || c.ids !== l) everybody.set(w.people, c = { ids: l, all: l.map((i) => w.people[i as PersonId]) });
  const all = c.all; return town ? all.filter((p) => p.town === town) : all;
};
export const thingsOf = (w: World, land?: LandId, kind?: string): Thing[] =>
  ids(w.things).map((i) => w.things[i as ThingId]).filter((x) => (!land || x.land === land) && (!kind || x.kind === kind));

/* ---- ground ---- */
export const cellOf = (u: number, v: number): Cell => Math.floor(v / CELL) * WIDE + Math.floor(u / CELL);
export const uOf = (c: Cell): number => (c % WIDE) * CELL + CELL / 2;
export const vOf = (c: Cell): number => Math.floor(c / WIDE) * CELL + CELL / 2;
/** Squared distance in cells between two cells. Compare squares; there is no root. */
export const apart2 = (a: Cell, b: Cell): number => {
  const du = (a % WIDE) - (b % WIDE); const dv = Math.floor(a / WIDE) - Math.floor(b / WIDE); return du * du + dv * dv;
};
export function unrun(s: string): string { return s.replace(/(\d{1,4})(\D)/g, (_, n, c) => c.repeat(Math.min(Number(n), WIDE * HIGH))); }
export function run(s: string): string { return s.replace(/(.)\1+/g, (m, c) => m.length + c); }

export type Mode = 'foot' | 'cart' | 'beast';
interface Grid { stamp: number; ground: string; pace: Record<Mode, Uint16Array>; fields: Map<string, Int32Array> }
const grids = new WeakMap<Survey, Grid>();
/** Hundredths of full pace on each ground. Rock and bog say what a survey may one day hold; today's survey writes neither. */
export const PACE: Record<Ground, Record<Mode, number>> = {
  '.': { foot: 100, cart: 100, beast: 100 }, w: { foot: 100, cart: 0, beast: 100 }, '~': { foot: 0, cart: 0, beast: 0 },
  ':': { foot: 70, cart: 0, beast: 0 }, '=': { foot: 0, cart: 0, beast: 0 }, '^': { foot: 0, cart: 0, beast: 0 },
  ',': { foot: 0, cart: 0, beast: 0 }, '#': { foot: 0, cart: 0, beast: 0 },
};
export function gridOf(w: World, land: LandId): Grid {
  const l = w.lands[land];
  let g = grids.get(l.survey);
  if (g && g.stamp === l.stamp) return g;
  const ground = g ? g.ground : unrun(l.survey.ground);
  const N = WIDE * HIGH;
  const pace = { foot: new Uint16Array(N), cart: new Uint16Array(N), beast: new Uint16Array(N) };
  for (let c = 0; c < N; c++) for (const m of ['foot', 'cart', 'beast'] as const) pace[m][c] = PACE[(ground[c] ?? '#') as Ground][m];
  for (const x of thingsOf(w, land)) if (x.way) for (const c of x.way.cells) {
    pace.foot[c] = Math.max(pace.foot[c], x.way.pace);
    if (x.way.cart) pace.cart[c] = Math.max(pace.cart[c], x.way.pace);
    if (x.way.beast) pace.beast[c] = Math.max(pace.beast[c], x.way.pace);
  }
  for (const x of thingsOf(w, land)) if (x.shut) for (const c of x.shut) pace.foot[c] = pace.cart[c] = pace.beast[c] = 0;
  g = { stamp: l.stamp, ground, pace, fields: new Map() };
  grids.set(l.survey, g);
  return g;
}
/** For the checks: forget everything that was worked out. */
export const forget = (w: World): void => { for (const l of Object.values(w.lands)) grids.delete(l.survey); };
export const openAt = (w: World, land: LandId, c: Cell, mode: Mode = 'foot'): number => (c < 0 || c >= WIDE * HIGH ? 0 : gridOf(w, land).pace[mode][c]);

/** Hundredths of a tick to cross one cell at full pace, straight and slanting. 2.2 tiles a second. */
export const STRAIGHT = 643; export const SLANT = 909;
export const SPEED = 637; // grains a tick: the same pace for whoever is being steered
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const FAR = 0x3fffffff;
/** How long from everywhere to `goal`, in hundredths of a tick. The same both ways. Worked out once and kept. */
export function field(w: World, land: LandId, goal: Cell, mode: Mode = 'foot'): Int32Array {
  const g = gridOf(w, land); const key = goal + mode;
  const old = g.fields.get(key); if (old) return old;
  const pace = g.pace[mode]; const d = new Int32Array(WIDE * HIGH).fill(FAR);
  const B = 128; const buckets: number[][] = []; d[goal] = 0; buckets[0] = [goal]; // buckets of 128, so the order is fixed
  for (let b = 0; b < buckets.length; b++) {
    const q = buckets[b]; if (!q) continue;
    for (let i = 0; i < q.length; i++) {
      const c = q[i]; const dc = d[c]; if (Math.floor(dc / B) < b) continue;
      const cu = c % WIDE; const cv = (c - cu) / WIDE;
      for (const [du, dv] of NB) {
        const u = cu + du; const v = cv + dv; if (u < 0 || v < 0 || u >= WIDE || v >= HIGH) continue;
        const n = v * WIDE + u; const p = pace[n]; if (!p) continue;
        if (du && dv && (!pace[cv * WIDE + u] || !pace[v * WIDE + cu])) continue; // no cutting a corner
        const slow = Math.min(p, pace[c] || p);
        const nd = dc + Math.floor(((du && dv ? SLANT : STRAIGHT) * 100) / slow);
        if (nd < d[n]) { d[n] = nd; (buckets[Math.floor(nd / B)] ??= []).push(n); }
      }
    }
  }
  if (g.fields.size > 400) g.fields.delete(g.fields.keys().next().value!);
  g.fields.set(key, d); return d;
}
/** The cell itself if it can be stood on, else the nearest on the same bank that can: rings outward, always looked at in one order. */
export function stand(w: World, land: LandId, c: Cell, mode: Mode = 'foot'): Cell {
  const pace = gridOf(w, land).pace[mode]; if (pace[c]) return c; const side = sideOf(w, land, c); const cu = c % WIDE; const cv = (c - cu) / WIDE;
  for (let r = 1; r < 12; r++) for (let dv = -r; dv <= r; dv++) for (let du = -r; du <= r; du++) {
    if (Math.max(Math.abs(du), Math.abs(dv)) !== r) continue;
    const u = cu + du; const v = cv + dv; if (u >= 0 && v >= 0 && u < WIDE && v < HIGH && pace[v * WIDE + u] && sideOf(w, land, v * WIDE + u) === side) return v * WIDE + u;
  }
  return c;
}
/** From a to b in hundredths of a tick. Both ends are stood on open ground first, which makes it the same both ways,
 * so whichever end is already worked out gives the same answer. Nothing may ever depend on what happens to be kept. */
export const cost = (w: World, land: LandId, a: Cell, b: Cell, mode: Mode = 'foot'): number => {
  const x = stand(w, land, a, mode); const y = stand(w, land, b, mode); const kept = gridOf(w, land).fields;
  const f = kept.get(x + mode); return f && !kept.has(y + mode) ? f[y] : field(w, land, y, mode)[x];
};
export const reach = (w: World, land: LandId, a: Cell, b: Cell, mode: Mode = 'foot'): boolean => cost(w, land, a, b, mode) < FAR;
/** Call before a way opens or shuts: everybody walking there is stood where they have got to, on the old ground. */
function shaken(w: World, land: LandId): void { for (const p of peopleIn(w, land)) if (p.plan?.steps[0]?.do === 'go') settle(w, p); w.lands[land].stamp++; }
/** The last cell somebody has reached, `gone` into a walk from a to b. */
export function along(w: World, land: LandId, a: Cell, b: Cell, gone: number, mode: Mode = 'foot'): Cell {
  const y = stand(w, land, b, mode); const f = field(w, land, y, mode); let c = stand(w, land, a, mode); const left = f[c] - gone; b = y;
  for (let i = 0; i < 400 && c !== b && f[c] > left; i++) {
    let best = c; const cu = c % WIDE; const cv = (c - cu) / WIDE;
    for (const [du, dv] of NB) { const u = cu + du, v = cv + dv; if (u < 0 || v < 0 || u >= WIDE || v >= HIGH) continue; const n = v * WIDE + u; if (f[n] < f[best]) best = n; }
    if (best === c || f[best] < left) break; c = best;
  }
  return c;
}

/* ---- people ---- */
export const loads = (g: Goods): number => GOODS.reduce((s, k) => s + (g[k] ?? 0), 0);
/** What somebody carries on themselves: hands 2, a sack 3, a backpack 4, a child 1. Pulling takes both hands, so only a backpack still counts. */
export const bears = (w: World, p: Person): number => (!isGrown(w, p) ? 1 : p.back === 'pack' ? 4 : p.pulls ? 0 : p.hand === 'sack' ? 3 : 2);
export const carries = (w: World, p: Person): number => bears(w, p) + (p.pulls && w.things[p.pulls] ? w.things[p.pulls].room ?? 0 : 0);
/** What no longer fits goes into the cart if they pull one, else down where they stand. Food last. */
function spill(w: World, p: Person): void {
  const over = loads(p.load) - bears(w, p); if (over <= 0) return; const c = p.pulls ? w.things[p.pulls] : null; const heap: Goods = {};
  const fits = c ? Math.min(over, Math.max(0, (c.room ?? 0) - loads(c.holds ??= {}))) : 0; const order = [...GOODS.filter((g) => g !== 'food'), 'food'] as const;
  const lay = (to: Goods, n: number) => { for (const k of order) { const m = Math.min(n, p.load[k] ?? 0); if (m > 0) { shift(p.load, k, -m); shift(to, k, m); n -= m; } } };
  lay(heap, over - fits); if (c && fits) lay(c.holds!, fits);
  if (loads(heap)) { const id: ThingId = `x${w.next++}`; w.things[id] = { id, kind: 'hands/heap', land: p.land, at: placeOf(w, p), town: p.stays ?? p.town, ...(p.trip ? { trip: p.trip } : {}), holds: heap, n: {} }; touch(w.things); }
}
/** Closed, a trip lives on to its next morning and then stands still until somebody is back. */
export const still = (w: World, p: Person): boolean => p.trip !== null && w.away !== null && w.t > firstDawn(w.away);
const firstDawn = (t: Tick): Tick => (dayOf(t) + 1) * DAY - HOUR;
/** Whose loads somebody may eat from where they are, first to last: a town's store (the one they stay in, their own, any other), what their trip
 * has standing or rolling, their own arms, the arms of the others on their trip. All within 14 cells, on this bank. */
export function tables(w: World, p: Person): Goods[] {
  const c = placeOf(w, p); const side = sideOf(w, p.land, c); const by = (at: Cell) => apart2(at, c) <= 196 && sideOf(w, p.land, at) === side; const mine = p.stays ?? p.town;
  const out: Goods[] = [];
  for (const t of Object.values(w.towns).sort((a, b) => Number(b.id === mine) - Number(a.id === mine) || Number(b.id === p.town) - Number(a.id === p.town) || byNo(a.id, b.id))) { const x = w.things[t.store]; if (x?.holds && x.land === p.land && by(x.at)) out.push(x.holds); }
  for (const x of thingsOf(w, p.land)) { if (!x.holds || out.includes(x.holds)) continue; const at = whereIs(w, x); // a trip's things, and whatever of theirs or of nobody's lies or rolls right beside them
    if ((p.trip && x.trip === p.trip && by(at)) || (!x.trip && (!x.town || x.town === mine || x.town === p.town) && apart2(at, c) <= 5 && by(at))) out.push(x.holds); }
  out.push(p.load);
  if (p.trip) for (const q of peopleIn(w, p.land)) if (q.id !== p.id && q.trip === p.trip && q.load.food && by(placeOf(w, q))) out.push(q.load);
  return out;
}
export const modeOf = (p: Person): Mode => (p.pulls ? 'cart' : 'foot');
export const isGrown = (w: World, p: Person): boolean => dayOf(w.t) - p.born >= 5 * YEARS;
const YEARS = 48;
/** Where a thing is: a cart that is being pulled is where its puller is. */
export function whereIs(w: World, x: Thing): Cell { const p = x.pull ? peopleIn(w, x.land).find((q) => q.pulls === x.id) : undefined; return p ? placeOf(w, p) : x.at; }
export function placeOf(w: World, p: Person): Cell {
  const s = p.plan?.steps[0];
  if (p.plan && s?.do === 'go' && !p.mask) return along(w, p.land, p.plan.start, s.to, p.plan.gone, modeOf(p));
  return cellOf(p.u, p.v);
}
/** Is this cell in light? The nearest light that covers it, or null. A torch is a light too. */
export function litAt(w: World, land: LandId, c: Cell): boolean {
  if (!isDark(w.t)) return true;
  let m = lamps.get(w); if (!m || m.t !== w.t) lamps.set(w, m = { t: w.t, lit: {} });
  let g = m.lit[land]; if (!g) { // painted once for a tick and a land, so that five hundred torches cost no more than one
    g = m.lit[land] = new Uint8Array(WIDE * HIGH);
    const paint = (at: Cell, r2: number, r: number) => { const cu = at % WIDE; const cv = (at - cu) / WIDE; for (let dv = -r; dv <= r; dv++) for (let du = -r; du <= r; du++) { const u = cu + du; const v = cv + dv; if (du * du + dv * dv <= r2 && u >= 0 && v >= 0 && u < WIDE && v < HIGH) g![v * WIDE + u] = 1; } };
    for (const x of thingsOf(w, land)) if (x.light && (x.light.to < 0 || x.light.to > w.t)) paint(x.at, x.light.r * x.light.r, x.light.r);
    for (const p of peopleIn(w, land)) if (p.hand === 'torch') paint(placeOf(w, p), 12, 3);
  }
  return g[c] === 1;
}
const lamps = new WeakMap<World, { t: Tick; lit: Partial<Record<LandId, Uint8Array>> }>(); // as it was when the tick, or the hour, was first asked about; `relight` before each
/** How fast somebody walks and works now, in hundredths. Every slowing in the game is in here. */
export function paceOf(w: World, p: Person, what: 'walk' | 'work', lit: boolean): number {
  if (p.down !== null) return 0;
  let k = 100;
  if (what === 'walk' && loads(p.load) > 0) k = 75;
  if (isDark(w.t) && !lit) k = Math.floor((k * (what === 'walk' ? 60 : 40)) / 100);
  else if (isDark(w.t)) k = Math.floor((k * (what === 'walk' ? 90 : 80)) / 100);
  if (p.worn || p.health <= 6) k = Math.floor((k * (what === 'work' ? 70 : 85)) / 100);
  k = Math.floor((k * [100, 85, 70, 55, 40][p.hunger]) / 100);
  return k;
}

/* ---- effects ---- */
export interface Bag { by?: Entry['by']; parts: readonly Part[]; refused: { part: PartName; e: Effect; why: string }[]; flow: Record<string, number> }
const partOf = (bag: Bag, n: string) => bag.parts.find((p) => p.name === n);
const count = (bag: Bag, k: string, n: number) => { bag.flow[k] = (bag.flow[k] ?? 0) + n; };
export function holder(w: World, at: string): Goods | null {
  if (at[0] === 'p') return w.people[at as PersonId]?.load ?? null;
  const x = w.things[at as ThingId]; return x ? (x.holds ??= {}) : null;
}
export function shift(g: Goods, what: keyof Goods, n: number): number {
  const had = g[what] ?? 0; const now = Math.max(0, had + n); if (now) g[what] = now; else delete g[what]; return now - had;
}
export function apply(w: World, part: PartName, list: readonly Effect[], bag: Bag): void {
  for (const e of list) {
    const no = (why: string) => { bag.refused.push({ part, e, why }); };
    switch (e.do) {
      case 'thing': {
        if (!w.lands[e.land]) { no('no such land'); break; } if (e.more?.way || e.more?.shut) shaken(w, e.land);
        const id: ThingId = `x${w.next++}`;
        w.things[id] = { town: null, n: {}, ...structuredClone(e.more ?? {}), id, kind: e.kind, land: e.land, at: e.at };
        touch(w.things);
        if (e.more?.holds) for (const k of GOODS) count(bag, k, e.more.holds[k] ?? 0);
        break;
      }
      case 'set': {
        const x = w.things[e.id]; if (!x) { no('no such thing'); break; }
        if (!x.kind.startsWith(part + '/')) { no('not your thing'); break; }
        const s = structuredClone(e.set); if (s.n) s.n = { ...x.n, ...s.n };
        if ('way' in s || 'shut' in s || ('at' in s && (x.way || x.shut))) shaken(w, x.land);
        Object.assign(x, s);
        break;
      }
      case 'gone': {
        const x = w.things[e.id]; if (!x) { no('no such thing'); break; }
        if (!x.kind.startsWith(part + '/')) { no('not your thing'); break; }
        if (x.way || x.shut) shaken(w, x.land); const at = whereIs(w, x); for (const p of peopleIn(w, x.land)) if (p.pulls === x.id) { settle(w, p); p.pulls = null; }
        delete w.things[e.id]; touch(w.things);
        if (x.holds && loads(x.holds)) { const id: ThingId = `x${w.next++}`; w.things[id] = { id, kind: 'hands/heap', land: x.land, at, town: x.town, ...(x.trip ? { trip: x.trip } : {}), holds: x.holds, n: {} }; touch(w.things); }
        break;
      }
      case 'burn': { const x = w.things[e.id]; if (!x?.light) { no('gives no light'); break; } if (x.light.to >= 0) x.light.to = Math.max(x.light.to, w.t) + e.ticks; break; }
      case 'goods': { const g = holder(w, e.at); if (!g) { no('nowhere to put it'); break; } count(bag, e.what, shift(g, e.what, e.n)); break; }
      case 'pay': {
        const g = holder(w, e.at); if (!g || GOODS.some((k) => (g[k] ?? 0) < (e.cost[k] ?? 0))) { no('not enough'); break; }
        for (const k of GOODS) if (e.cost[k]) count(bag, k, shift(g, k, -e.cost[k]!)); apply(w, part, e.then, bag); break;
      }
      case 'fell': { const l = w.lands[e.land]; if (l.felled.includes(e.tree)) { no('already down'); break; } l.felled.push(e.tree); break; }
      case 'hurt': case 'heal': {
        const p = w.people[e.who]; if (!p) { no('nobody'); break; }
        let h = p.health + (e.do === 'hurt' ? -e.n : e.n);
        if (e.do === 'hurt' && w.away !== null) h = Math.max(Math.min(p.health, 3), h); // nobody goes down while the game is closed
        p.health = Math.max(0, Math.min(10, h));
        if (p.health <= 2 && p.down === null) { settle(w, p); p.plan = null; p.mask = 0; p.down = w.t; drop(w, p); w.news.push({ t: w.t, weight: 3, who: [p.id], at: placeOf(w, p), land: p.land, say: { key: 'life/down', with: { name: p.name } }, why: e.how }); }
        if (p.health > 2) p.down = null;
        break;
      }
      case 'person': {
        const p = w.people[e.who]; if (!p) { no('nobody'); break; }
        if (Object.keys(e.set).some((k) => !OWNERS[k]?.includes(part))) { no('not your field'); break; }
        if (e.set.follows) { let q: Person | undefined = w.people[e.set.follows]; if (!q) { no('nobody to follow'); break; } while (q && q !== p) q = q.follows ? w.people[q.follows] : undefined; if (q) { no('they would follow themselves'); break; } }
        Object.assign(p, e.set); if ('hand' in e.set || 'back' in e.set) spill(w, p); break;
      }
      case 'move': { const p = w.people[e.who]; if (!p) { no('nobody'); break; } if (!w.lands[e.land]) { no('no such land'); break; } p.land = e.land; inLand.delete(w.people); p.u = uOf(e.at); p.v = vOf(e.at); p.plan = null; const c = p.pulls && w.things[p.pulls]; if (c) { c.land = e.land; c.at = e.at; } break; }
      case 'live': { const p = w.people[e.who]; if (!p || !w.towns[e.town]) { no('nobody, or nowhere'); break; } p.town = e.town; if (p.stays === e.town) p.stays = null; break; }
      case 'stay': { const p = w.people[e.who]; if (!p || (e.town && !w.towns[e.town])) { no('nobody, or nowhere'); break; } p.stays = e.town === p.town ? null : e.town; break; }
      case 'trip': {
        if (w.away !== null) { no('not while the game is closed'); break; } const who = e.who.filter((i) => w.people[i]); if (!w.towns[e.town] || !w.lands[e.land] || !who.includes(e.leader)) { no('no such town, land or leader'); break; }
        const id: TripId = `j${w.next++}`; w.trips[id] = { id, town: e.town, leader: e.leader, land: e.land, at: e.at, stage: 'meet', began: w.t, n: {} }; for (const i of who) join(w, w.people[i], id); break;
      }
      case 'trip-set': { const t = w.trips[e.id]; if (!t || part !== 'trips' || (e.set.leader && w.people[e.set.leader]?.trip !== e.id) || (e.set.land && !w.lands[e.set.land])) { no('no such trip, or not yours'); break; } const s = structuredClone(e.set); if (s.n) s.n = { ...t.n, ...s.n }; Object.assign(t, s); break; }
      case 'trip-join': { const p = w.people[e.who]; if (!p || w.away !== null || (e.id && !w.trips[e.id])) { no('nobody, no such trip, or closed'); break; } join(w, p, e.id); break; }
      case 'trip-end': { if (!w.trips[e.id] || w.away !== null) { no('no such trip, or closed'); break; } end(w, e.id); break; }
      case 'own': { const x = w.things[e.id]; if (!x || (e.trip && !w.trips[e.trip])) { no('no such thing or trip'); break; } if (e.trip) x.trip = e.trip; else delete x.trip; break; }
      case 'plan': { const p = w.people[e.who]; if (!p || p.down !== null || (p.by && p.by !== bag.by)) { no('nobody, down or steered'); break; } const more = settle(w, p); p.mask = 0; p.plan = e.plan ? { ...structuredClone(e.plan), start: cellOf(p.u, p.v), gone: 0 } : null; if (p.plan?.steps[0]?.do === 'go') p.plan.gone = more; break; }
      case 'deed': { const p = w.people[e.who]; if (!p) { no('nobody'); break; } p.rep += e.n; p.deeds = [...p.deeds, { day: dayOf(w.t), say: e.say }].slice(-8); break; }
      case 'join': {
        if (w.away !== null) { no('not while the game is closed'); break; } if (!w.towns[e.town] || !w.lands[e.land]) { no('no such town or land'); break; }
        const id: PersonId = `p${w.next++}`;
        w.people[id] = person(id, e.name, e.born, e.look, e.town, e.land, e.at, w.t); touch(w.people); count(bag, 'people', 1); break;
      }
      case 'leave': case 'die': {
        const p = w.people[e.who]; if (!p) { no('nobody'); break; }
        if (w.away !== null) { no('not while the game is closed'); break; }
        settle(w, p); drop(w, p); delete w.people[e.who]; touch(w.people); count(bag, 'people', -1);
        w.dead.push({ id: p.id, name: p.name, day: dayOf(w.t), how: e.how });
        for (const q of peopleOf(w)) if (q.follows === p.id) q.follows = p.follows; // whoever they followed has their people now
        if (p.trip) join(w, p, null);
        for (const t of Object.values(w.towns)) if (t.leader === p.id) t.leader = null;
        if (p.by) { const n = peopleOf(w).filter((q) => !q.by && isGrown(w, q)).sort((a, b) => Number(a.down !== null) - Number(b.down !== null) || Number(b.land === p.land) - Number(a.land === p.land) || apart2(placeOf(w, a), cellOf(p.u, p.v)) - apart2(placeOf(w, b), cellOf(p.u, p.v)) || byNo(a.id, b.id))[0]; if (n) take(w, n, p.by); }
        break;
      }
      case 'found': { if (!w.lands[e.land] || !w.things[e.store]) { no('no such land or store'); break; } const id = `t${w.next++}` as const; w.towns[id] = { id, name: e.name, land: e.land, at: e.at, store: e.store, keeps: [], leader: null, since: dayOf(w.t) }; touch(w.towns); const x = w.things[e.store]; if (x) x.town = id; break; }
      case 'town': { const t = w.towns[e.id]; if (!t) { no('no such town'); break; } if (Object.keys(e.set).some((k) => !OWNERS[k]?.includes(part))) { no('not your field'); break; } Object.assign(t, structuredClone(e.set)); break; }
      case 'sight': if (w.sightings.some((s) => s.id === e.id)) no('already seen'); else w.sightings.push({ id: e.id, land: e.land, at: e.at, town: e.town, step: 0, since: w.t, moved: w.t, say: e.say }); break;
      case 'worse': { const s = w.sightings.find((x) => x.id === e.id); if (!s) no('not seen'); else if (!mayWorsen(w, s.id)) no('not now'); else { s.step++; s.moved = w.t; } break; }
      case 'unsight': w.sightings = w.sightings.filter((s) => s.id !== e.id); break;
      case 'news': w.news.push({ t: w.t, weight: e.weight, who: e.who, at: e.at, land: e.land, say: e.say, ...(e.why ? { why: e.why } : {}) }); break;
      case 'ask': { const n = e.k.split('/')[0]; const p = partOf(bag, n); if (p?.entry) apply(w, p.name, p.entry(w, { k: e.k, d: e.d, by: 'u0', t: w.t }), bag); break; }
      case 'slice': w.slices[part] = structuredClone(e.value); break;
    }
  }
}
/** The whole of what a closed game may do with a danger: one it had already shown, one step at a time, never the worst.
 * Never two steps in one night, open or closed. */
export function mayWorsen(w: World, id: string): boolean {
  const s = w.sightings.find((x) => x.id === id); if (!s || s.step >= 3) return false;
  if (w.t - s.moved < 12 * HOUR) return false;
  return w.away === null || (s.since <= w.away && s.step < 2);
}
/** Into a trip, or out of the one they are in. A trip whose leader goes has none; one with nobody left is over. */
function join(w: World, p: Person, id: TripId | null): void {
  const old = p.trip; if (old === id) return; p.trip = id; const t = old ? w.trips[old] : null; if (!t) return;
  if (t.leader === p.id) t.leader = null; if (!peopleOf(w).some((q) => q.trip === old && w.people[q.id])) end(w, t.id);
}
function end(w: World, id: TripId): void { const t = w.trips[id]; delete w.trips[id]; for (const p of peopleOf(w)) if (p.trip === id) p.trip = null; for (const x of thingsOf(w)) if (x.trip === id) { delete x.trip; x.town ??= t.town; } }
export function person(id: PersonId, name: string, born: number, look: number, town: Person['town'], land: LandId, at: Cell, t: Tick): Person {
  return { id, name, born, look, town, land, u: uOf(at), v: vOf(at), health: 10, hunger: 0, ate: dayOf(t), toil: 0, rep: 0, deeds: [], hand: null, wear: null, back: null, load: {}, pulls: null, wetTo: 0, woke: t, worn: false, down: null, follows: null, stays: null, trip: null, by: null, mask: 0, plan: null, lived: t };
}
/** Stand a walking person on the last cell they reached. What they had walked beyond it stays in `gone`, and comes back as the answer. */
export function settle(w: World, p: Person): number {
  const s = p.plan?.steps[0]; if (!p.plan || s?.do !== 'go') return 0;
  const mode = modeOf(p); const c = placeOf(w, p); const d = p.plan.gone - (cost(w, p.land, p.plan.start, s.to, mode) - cost(w, p.land, c, s.to, mode));
  if (c !== cellOf(p.u, p.v)) { p.u = uOf(c); p.v = vOf(c); } p.plan.start = c; p.plan.gone = Math.max(-STRAIGHT, Math.min(SLANT * 2, d)); return p.plan.gone;
}
const offCentre = (p: Person): number => { const c = cellOf(p.u, p.v); return Math.floor((Math.max(Math.abs(p.u - uOf(c)), Math.abs(p.v - vOf(c))) * STRAIGHT) / CELL); };
export function drop(w: World, p: Person): void {
  if (p.pulls) { const x = w.things[p.pulls]; if (x) { x.at = placeOf(w, p); x.land = p.land; } p.pulls = null; }
  if (!loads(p.load)) return;
  const id: ThingId = `x${w.next++}`; w.things[id] = { id, kind: 'hands/heap', land: p.land, at: placeOf(w, p), town: null, ...(p.trip ? { trip: p.trip } : {}), holds: p.load, n: {} }; p.load = {}; touch(w.things);
}
export function take(w: World, p: Person, by: Person['by']): void {
  for (const q of peopleOf(w)) if (q.by === by) { q.by = null; q.mask = 0; } // what they were told to do they finish, then they think for themselves
  settle(w, p); p.by = by; p.mask = 0; const s = p.plan?.steps[0]; // a piece of work goes on under the new hands, a walk does not
  if (p.plan && s && (s.do === 'act' || s.do === 'sleep')) { p.plan.steps = [s]; delete p.plan.job; } else p.plan = null;
}

/* ---- walking by hand ---- */
/** Sixteen headings, clockwise from right, in 1024ths. */
export const HEAD: readonly (readonly [number, number])[] = [[1024, 0], [946, 392], [724, 724], [392, 946], [0, 1024], [-392, 946], [-724, 724], [-946, 392], [-1024, 0], [-946, -392], [-724, -724], [-392, -946], [0, -1024], [392, -946], [724, -724], [946, -392]];
/** One tick for somebody holding a heading (1 to 16). Blocked, they slide along what is in the way. */
export function walk(w: World, p: Person): void {
  const mode = modeOf(p); const here = openAt(w, p.land, cellOf(p.u, p.v), mode);
  const pace = Math.floor((SPEED * paceOf(w, p, 'walk', litAt(w, p.land, cellOf(p.u, p.v))) * (here || 100)) / 10_000);
  for (const turn of [0, 1, -1, 2, -2, 3, -3]) {
    const [hu, hv] = HEAD[(p.mask - 1 + turn + 16) % 16];
    const cut = turn === 0 ? 100 : [0, 92, 70, 38][Math.abs(turn)];
    const u = p.u + Math.trunc((hu * pace * cut) / 102_400); const v = p.v + Math.trunc((hv * pace * cut) / 102_400);
    if (u < 0 || v < 0 || u >= WIDE * CELL || v >= HIGH * CELL) continue; // the edge of the land
    if (!openAt(w, p.land, cellOf(u, v), mode)) continue;
    p.u = u; p.v = v; if (p.pulls) p.toil++; return;
  }
  /* square on to something: if the way ahead is open a short step to one side, it is a corner, so go round it */
  const [hu, hv] = HEAD[p.mask - 1]; const open = (u: number, v: number) => u >= 0 && v >= 0 && u < WIDE * CELL && v < HIGH * CELL && openAt(w, p.land, cellOf(u, v), mode) > 0;
  for (let k = 1; k <= 4; k++) for (const s of [1, -1]) {
    const su = p.u - s * hv * k; const sv = p.v + s * hu * k; // up to one cell to the side
    if (!open(su, sv) || !open(su + hu * 2, sv + hv * 2)) continue;
    const u = p.u - Math.trunc((s * hv * pace * 70) / 102_400); const v = p.v + Math.trunc((s * hu * pace * 70) / 102_400);
    if (open(u, v)) { p.u = u; p.v = v; return; }
  }
}

/** What a trade or a tool adds, in hundredths: every part's `helps` multiplied, between half and two and a half. */
export function helped(w: World, p: Person, kind: string, bag: Bag): number {
  let k = 100; for (const q of bag.parts) if (q.helps) k = Math.floor((k * q.helps(w, p, kind)) / 100); return Math.max(50, Math.min(250, k));
}
/* ---- doing what the plan says, for a number of ticks: 1 near, up to 600 far ---- */
/** Under which name half-done work is kept in `World.done`. */
export const doneKey = (p: Person, a: Act): string => (a.own ? `${p.id}|${a.kind}` : `${p.land}|${a.kind}|${a.on}`); // their own work goes with them: a step to one side loses nothing
function unhitch(w: World, p: Person): void { const x = p.pulls && w.things[p.pulls]; if (x) { x.at = placeOf(w, p); x.land = p.land; } p.pulls = null; }
export function advance(w: World, p: Person, ticks: number, bag: Bag): void {
  let left = ticks;
  const pause = (): void => { p.plan = p.by ? null : { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'wait', ticks: 20 }], gone: 0, start: cellOf(p.u, p.v) }; }; // think again in a second
  for (let guard = 0; left > 0 && guard < 400; guard++) {
    if (p.down !== null || w.people[p.id] !== p) return;
    if (!p.plan || !p.plan.steps.length) {
      if (p.by) { p.plan = null; return; }
      p.plan = null;
      for (const n of NEXT) { const q = partOf(bag, n)?.next?.(w, p); if (q) { p.plan = { ...structuredClone(q), gone: 0, start: cellOf(p.u, p.v) }; break; } }
      if (!p.plan) { p.plan = { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'wait', ticks: 100 }], gone: 0, start: cellOf(p.u, p.v) }; }
    }
    const plan = p.plan; const s = plan.steps[0]; const at = cellOf(p.u, p.v);
    const step = () => { plan.steps.shift(); plan.gone = 0; plan.start = cellOf(p.u, p.v); };
    if (s.do === 'go') {
      const all = cost(w, p.land, plan.start, s.to, modeOf(p));
      if (all >= FAR) { pause(); continue; } // no way there
      const pace = paceOf(w, p, 'walk', litAt(w, p.land, ticks > 1 ? plan.start : placeOf(w, p))) || 1;
      const need = Math.ceil((all - plan.gone) / pace);
      if (p.pulls) p.toil += Math.max(0, Math.min(need, left));
      if (need <= left) { left -= Math.max(0, need); const c = stand(w, p.land, s.to, modeOf(p)); p.u = uOf(c); p.v = vOf(c); step(); } else { plan.gone += pace * left; left = 0; }
    } else if (s.do === 'act') {
      const key = doneKey(p, s.act); const pace = Math.floor((paceOf(w, p, 'work', litAt(w, p.land, at)) * helped(w, p, s.act.kind, bag)) / 100) || 1;
      const had = w.done[key] ?? 0; const need = Math.ceil((s.act.need * 100 - had) / pace);
      if (need <= left) { left -= Math.max(0, need); const act = s.act; const q = partOf(bag, act.kind.split('/')[0]);
        if (q?.ready && !q.ready(w, p, act)) { w.done[key] = act.need * 100; pause(); continue; } // all done but for what it needs
        delete w.done[key]; step(); if (!act.own) for (const o of peopleIn(w, p.land)) { const t = o.plan?.steps[0]; if (o !== p && t?.do === 'act' && t.act.on === act.on && t.act.kind === act.kind && !t.act.own) { o.plan!.steps.shift(); o.plan!.gone = 0; o.plan!.start = cellOf(o.u, o.v); } } // whoever helped is done too
        if (q?.done) apply(w, q.name, q.done(w, p, act), bag); }
      else { w.done[key] = had + pace * left; left = 0; }
    } else if (s.do === 'take' || s.do === 'put') {
      const x = w.things[s.at]; const need = 10 - plan.gone; if (left < need) { plan.gone += left; left = 0; continue; } left -= need;
      if (x && x.land === p.land && apart2(whereIs(w, x), at) <= 11) { const g = (x.holds ??= {}); const c = p.pulls ? (w.things[p.pulls].holds ??= {}) : null; // the cart first, then the arms
        if (s.do === 'take') { const room = carries(w, p) - loads(p.load) - (c === g ? w.things[p.pulls!].room ?? 0 : c ? loads(c) : 0); const n = Math.min(s.n, room, g[s.what] ?? 0); if (n > 0) { shift(g, s.what, -n); const inCart = c && c !== g ? Math.min(n, (w.things[p.pulls!].room ?? 0) - loads(c)) : 0; if (inCart) shift(c!, s.what, inCart); if (n - inCart) shift(p.load, s.what, n - inCart); } }
        else { const mine = (p.load[s.what] ?? 0) + (c?.[s.what] ?? 0); const n = Math.min(s.n, mine, (x.room ?? 1e9) - loads(g)); if (n > 0) { const a = Math.min(n, p.load[s.what] ?? 0); shift(p.load, s.what, -a); if (n - a) shift(c!, s.what, a - n); shift(g, s.what, n); } } }
      step();
    } else if (s.do === 'hitch') { const x = w.things[s.at]; if (!x || !x.pull || x.land !== p.land || !isGrown(w, p) || apart2(x.at, at) > 11 || peopleOf(w).some((q) => q.pulls === s.at)) { pause(); continue; } unhitch(w, p); p.pulls = s.at; p.u = uOf(x.at); p.v = vOf(x.at); spill(w, p); step(); }
    else if (s.do === 'unhitch') { unhitch(w, p); step(); }
    else if (s.do === 'sleep' && !isDark(w.t)) step();
    else { const all = s.do === 'wait' ? s.ticks * 100 : FAR; const need = Math.ceil((all - plan.gone) / 100); if (need <= left) { left -= need; step(); } else { plan.gone += left * 100; left = 0; } }
  }
}

/* ---- one tick, and many ---- */
export function enter(w: World, e: Entry, bag: Bag): void {
  const me = peopleOf(w).find((p) => p.by === e.by) ?? null;
  const x = e as { k: string; d: any };
  switch (x.k) {
    case 'world/be': { const p = has(w.people, x.d) ? w.people[x.d as PersonId] : null; if (p) lag(w, p, bag); if (p && w.people[p.id] === p && !p.by && p.down === null && isGrown(w, p)) take(w, p, e.by); return; }
    case 'world/walk': if (me && me.down === null && Number.isInteger(x.d) && x.d >= 0 && x.d <= 16) { if (x.d) { settle(w, me); me.plan = null; } me.mask = x.d; } return;
    case 'world/go': if (me && me.down === null && Number.isInteger(x.d) && openAt(w, me.land, x.d, modeOf(me))) { const more = settle(w, me); me.mask = 0; me.plan = { from: 'hands', why: { key: 'hands/tap' }, steps: [{ do: 'go', to: x.d }], gone: more || -offCentre(me), start: cellOf(me.u, me.v) }; } return;
    case 'world/act': { if (!me || me.down !== null || !x.d || typeof x.d !== 'object') return; const o = offersOf(w, me, bag.parts).find((q) => !q.whyNot && !q.give && q.act.kind === x.d.kind && q.act.on === x.d.on && q.act.data === x.d.data); if (o) { settle(w, me); me.mask = 0; me.plan = { from: 'hands', why: o.say, steps: [{ do: 'act', act: o.act }], gone: 0, start: cellOf(me.u, me.v) }; } return; }
    case 'world/stop': if (me) { settle(w, me); me.plan = null; me.mask = 0; } return;
    case 'world/look': if (x.d === null) delete w.looks[e.by]; else if (has(w.lands, x.d)) w.looks[e.by] = x.d; return;
    case 'world/survey': { // the land, and then every part lays out what belongs there
      if (e.by !== 'u0' || !goodSurvey(x.d) || has(w.lands, x.d.land)) return; const id = x.d.land;
      w.lands[id] = { id, survey: structuredClone(x.d), felled: [], stamp: 0 }; for (const q of bag.parts) if (q.land) apply(w, q.name, q.land(w, id), bag); return;
    }
    case 'world/away': if (e.by === 'u0' && Number.isInteger(x.d) && x.d > 0) { awayBegin(w, bag); awayOn(w, Math.min(x.d, MOST_AWAY), bag); awayEnd(w); } return;
  }
  const p = partOf(bag, x.k.split('/')[0]);
  if (p?.entry) { let list: Effect[] = []; try { list = p.entry(w, e as never); } catch { /* nonsense does nothing */ } bag.by = e.by; apply(w, p.name, list, bag); delete bag.by; }
}
const has = (o: object, k: unknown): boolean => typeof k === 'string' && Object.hasOwn(o, k);
const whole = (n: unknown, top: number): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < top;
/** A survey comes out of a file. Every letter and number of it is looked at once, before it is used. */
export function goodSurvey(d: any): d is Survey {
  const N = WIDE * HIGH; const text = (s: unknown, letters: RegExp) => typeof s === 'string' && s.length <= N * 2 && !/\d{5}/.test(s) && letters.test(s) && unrun(s).length === N;
  return !!d && typeof d === 'object' && /^l-?\d{1,3}_-?\d{1,3}$/.test(d.land) && text(d.ground, /^(\d*[.w~:=^,#])+$/) && text(d.side, /^(\d*[hf-])+$/)
    && !!d.places && Object.entries(d.places).every(([k, c]) => (PLACES as readonly string[]).includes(k) && whole(c, N)) && whole(d.places.home, N)
    && Array.isArray(d.flow) && d.flow.length <= 400 && d.flow.every((c: unknown) => whole(c, N))
    && Array.isArray(d.trees) && d.trees.length <= 6000 && d.trees.every((t: unknown) => Array.isArray(t) && whole(t[0], 1e6) && whole(t[1], N) && whole(t[2], 2));
}
/** A long absence in pieces, so that the page can show it passing. In one piece it is exactly what the entry does. */
export function awayBegin(w: World, bag: Bag): void {
  if (w.t - w.begun >= HOUR) hour(w, bag); for (const p of peopleOf(w)) lag(w, p, bag);
  w.away = w.t; w.looks = {}; for (const p of peopleOf(w)) if (p.by) { settle(w, p); p.by = null; p.mask = 0; } // everybody lets go
}
export function awayOn(w: World, hours: number, bag: Bag): void { for (let i = 0; i < hours; i++) { w.t = w.begun + HOUR; hour(w, bag); } }
export function awayEnd(w: World): void { for (const p of peopleOf(w)) if (still(w, p)) { const d = w.t - firstDawn(w.away!); p.woke += d; if (p.wetTo > w.away!) p.wetTo += d; p.ate += dayOf(w.t) - dayOf(w.away!) - 1; } w.away = null; } // for a trip that stood still nothing has passed
export const MOST_AWAY = 480 * 24; // hours: a broken clock cannot ask for more
export const offersOf = (w: World, p: Person, parts: readonly Part[]) => { const c = placeOf(w, p); const q0 = p.plan?.steps[0]?.do === 'go' ? { ...p, u: uOf(c), v: vOf(c) } : p; return parts.flatMap((q) => q.offers?.(w, q0) ?? []).sort((a, b) => (a.rank ?? 5) - (b.rank ?? 5)); }; // the page shows two, the rest behind 'more'
/** Bring one person up to now. People in far lands are only brought up at the hour, or when somebody comes to look. */
function lag(w: World, p: Person, bag: Bag): void {
  const now = w.t; const from = p.lived; if (from >= now) return;
  if (still(w, p)) { p.lived = now; return; } p.lived = now; w.t = from; advance(w, p, now - from, bag); w.t = now; // by the light of the hour they lived it in
}
/** The hour that begins now: far people live the one that is over, then every part has its say. */
function hour(w: World, bag: Bag): void {
  const close = near(w); w.begun = w.t - (w.t % HOUR); lamps.delete(w);
  for (const p of peopleOf(w)) if (w.people[p.id]) lag(w, p, bag);
  if (hourOf(w.t) === 6) {
    for (const q of bag.parts) if (q.dawn) apply(w, q.name, q.dawn(w), bag);
    for (const p of peopleOf(w)) if (p.plan?.steps[0]?.do === 'sleep' && !still(w, p)) { p.plan.steps.shift(); p.plan.gone = 0; p.plan.start = cellOf(p.u, p.v); } // everybody wakes
    w.news = w.news.filter((n) => n.t > w.t - 8 * DAY).slice(-200);
  }
  for (const l of Object.keys(w.lands).sort() as LandId[]) for (const q of bag.parts) if (q.hour) apply(w, q.name, q.hour(w, l, close.includes(l)), bag);
}
export function tick(w: World, entries: readonly Entry[], bag: Bag): void {
  const t = w.t; if (t - w.begun >= HOUR) hour(w, bag);
  for (const e of entries) { lamps.delete(w); enter(w, e, bag); if (w.t !== t) return; } // an absence is a tick of its own, and the last on it
  const close = near(w); lamps.delete(w);
  for (const p of peopleOf(w)) if (close.includes(p.land)) lag(w, p, bag); // first everybody is brought up to now, then everybody lives this tick
  for (const p of peopleOf(w)) if (close.includes(p.land) && w.people[p.id] === p) {
    p.lived = t + 1; if (p.mask && p.down === null) walk(w, p); else advance(w, p, 1, bag);
  }
  for (const l of close) for (const q of bag.parts) if (q.tick) apply(w, q.name, q.tick(w, l), bag);
  w.t++;
}
/** Live from where `w` stands through a run of the log, up to tick `to`. Changes `w`; clone it first to keep it. */
export function live(w: World, log: readonly Entry[], to: Tick, parts: readonly Part[], bag: Bag = { parts, refused: [], flow: {} }): Bag {
  let i = 0; while (i < log.length && log[i].t < w.t) i++;
  while (w.t < to) { // an entry at tick `to` belongs to the next run
    const now: Entry[] = []; while (i < log.length && log[i].t === w.t) now.push(log[i++]);
    tick(w, now, bag);
  }
  return bag;
}
export const newWorld = (seed: number, parts: readonly Part[] = []): World => ({ seed, t: 0, away: null, begun: -HOUR, next: 1, rules: Object.fromEntries(parts.map((p) => [p.name, p.version])), lands: {}, towns: {}, trips: {}, people: {}, dead: [], things: {}, done: {}, looks: {}, sightings: [], news: [], slices: {} });
export const checksum = (w: World): number => hash(JSON.stringify(w, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v)));
export type { Act, Plan, Step };
const sideText = new WeakMap<Survey, string[]>();
/** Which bank a cell is on. Water, and dry ground cut off by it, count with the bank they are nearest to. */
export function sideOf(w: World, land: LandId, c: Cell): 'h' | 'f' {
  const s = w.lands[land].survey; let x = sideText.get(s);
  if (!x) { x = [...unrun(s.side)]; const q: Cell[] = []; for (let i = 0; i < x.length; i++) if (x[i] !== '-') q.push(i);
    for (let i = 0; i < q.length; i++) { const u = q[i] % WIDE; const v = (q[i] - u) / WIDE; for (const [du, dv] of NB) { const n = (v + dv) * WIDE + u + du; if (u + du >= 0 && v + dv >= 0 && u + du < WIDE && v + dv < HIGH && x[n] === '-') { x[n] = x[q[i]]; q.push(n); } } }
    sideText.set(s, x); }
  return x[c] === 'f' ? 'f' : 'h';
}
```

## `src/game/save.ts`

```ts
import { DAY, HOUR, type Entry, type PartName, type Part, type LandId, type PlayerId, type Tick, type World } from './types.ts';
import { MOST_AWAY, apply, checksum, hourOf, live } from './core.ts';

export interface Copy { t: Tick; world: World; sum: number }
export interface Save {
  format: 1; id: string; dev: string; // names the page makes up once: for the world, and for this device
  seed: number; rules: Partial<Record<PartName, number>>;
  copies: Copy[]; // the last three, newest last. The first is taken as soon as a world begins
  t: Tick; // how far the world has been lived; the log alone does not say
  tail: string; last: Tick; // the log since the newest copy, and the tick of its last entry
  old: { from: Tick; to: Tick; log: string }[]; // before it, one piece for each copy. Never needed to open
  closedAt: number | null; // real milliseconds. The page sets it to `Device.now()` at every `store`
}
export type Opened = { ok: true; world: World; save: Save; lost: number } | { ok: false; why: 'newer' | 'damaged' }; // lost: ticks an older copy had to give up

const A = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
/** Ticks since the last entry, five bits a letter, then one letter for a heading, or '!' and JSON to the end of the line. */
export function encode(log: readonly Entry[], from: Tick): string {
  let t = from; let out = '';
  for (const e of log) {
    let n = e.t - t; t = e.t; let s = A[n & 31]; while ((n >>= 5) > 0) s = A[(n & 31) + 32] + s;
    const { t: _, ...rest } = e; void _;
    out += s + (e.k === 'world/walk' && e.by === 'u1' ? '.' + A[e.d as number] : '!' + JSON.stringify(rest) + '\n');
  }
  return out;
}
/** What can be read, or null. Never throws, and never gives an entry at `to` or past it: a short text cannot ask for a long life. */
export function decode(s: string, from: Tick, to: Tick): Entry[] | null {
  const out: Entry[] = []; let t = from; let i = 0;
  while (i < s.length) {
    let n = 0; let v = A.indexOf(s[i++]); let len = 1;
    while (v >= 32) { n = n * 32 + v - 32; v = i < s.length ? A.indexOf(s[i++]) : -1; if (++len > 7) return null; }
    if (v < 0) return null; t += n * 32 + v; if (t >= to) return null;
    const c = s[i++];
    if (c === '.') { const d = A.indexOf(s[i++] ?? '?'); if (d < 0 || d > 16) return null; out.push({ t, by: 'u1', k: 'world/walk', d }); }
    else if (c === '!') { const end = s.indexOf('\n', i); if (end < 0) return null; try { const e = JSON.parse(s.slice(i, end)); if (typeof e?.k !== 'string' || !/^u\d+$/.test(e.by)) return null; out.push({ ...e, t }); } catch { return null; } i = end + 1; }
    else return null;
  }
  return out;
}
export const newSave = (id: string, dev: string, w: World): Save => ({ format: 1, id, dev, seed: w.seed, rules: w.rules, copies: [{ t: w.t, world: structuredClone(w), sum: checksum(w) }], t: w.t, tail: '', last: w.t, old: [], closedAt: null });
/** Add what has been lived since the last call. The page calls it every 5 seconds, after every act, and when hidden. */
export function put(s: Save, w: World, fresh: readonly Entry[]): Save { // `fresh`: entries already lived, so every one is before w.t
  return { ...s, t: w.t, tail: s.tail + encode(fresh, s.last), last: fresh.length ? fresh[fresh.length - 1].t : s.last };
}
/** Take a full copy: once a minute of play, when hidden, before an absence and after it. */
export function pack(s: Save, w: World): Save {
  const from = s.copies[s.copies.length - 1].t;
  return { ...s, t: w.t, rules: w.rules, copies: [...s.copies, { t: w.t, world: structuredClone(w), sum: checksum(w) }].slice(-3), old: [...s.old, { from, to: w.t, log: s.tail }], tail: '', last: w.t };
}
/** The most a tail may ask for. A copy is taken every minute, so an honest tail is far under it. */
export const MOST_TAIL = 10 * 1200;
export function open(s: Save, parts: readonly Part[]): Opened {
  try {
    if (s.format !== 1 || parts.some((p) => (s.rules[p.name] ?? 0) > p.version)) return { ok: false, why: 'newer' };
    for (let i = s.copies.length - 1; i >= 0; i--) {
      const c = s.copies[i]; if (!Number.isInteger(c.t) || c.t < 0 || c.world.t !== c.t || checksum(c.world) !== c.sum) continue;
      const w = structuredClone(c.world); let raised = false; const bag = { parts, refused: [], flow: {} };
      // the old rules are gone, so slices are brought up to date first and the tail is lived by the new ones
      for (const p of parts) {
        const had = w.rules[p.name] ?? 0; if (had === p.version) continue; raised = true;
        if (p.upgrade) w.slices[p.name] = p.upgrade(w.slices[p.name], had, w); w.rules[p.name] = p.version;
        if (!had && p.land) for (const l of Object.keys(w.lands).sort() as LandId[]) apply(w, p.name, p.land(w, l), bag); // a part this world has not met lays out its places
      }
      const newest = i === s.copies.length - 1; const log = newest && s.t > c.t && s.t - c.t <= MOST_TAIL ? decode(s.tail, c.t, s.t) : null;
      if (log && !log.some((e) => e.k === 'world/away' || e.k === 'world/survey')) live(w, log, s.t, parts); // after either the page packs at once
      const lost = Math.max(0, s.t - w.t); const lived = !!log && !lost;
      return { ok: true, world: w, lost, save: raised || lost || !newest ? pack({ ...s, copies: s.copies.slice(0, i + 1), t: w.t, tail: lived ? s.tail : '' }, w) : { ...s, last: log?.at(-1)?.t ?? c.t } };
    }
  } catch { /* whatever is wrong with it, it does not open */ }
  return { ok: false, why: 'damaged' };
}
/** How many hours of the world pass while the game is closed. Under 20 minutes, none. Then three days for each real day
 * for a week, then half a day for each, and always on to the next 7 in the morning. */
export function awayHours(t: Tick, closedAt: number | null, now: number): number {
  if (closedAt === null) return 0;
  const min = Math.floor((now - closedAt) / 60_000); if (!(min >= 20)) return 0;
  const WEEK = 7 * 24 * 60; const h = Math.floor(Math.min(min, WEEK) / 20) + Math.floor(Math.max(0, min - WEEK) / 120);
  const to = (31 - ((hourOf(t) + h) % 24)) % 24; return Math.min(MOST_AWAY, h + to);
}
export { DAY, HOUR }; export type { PlayerId };
```

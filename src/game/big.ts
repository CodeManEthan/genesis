/* Made-up worlds of thousands, for `scripts/game/big.mjs` and for the speed pages. No page in it, and no rule of the game: the same scene comes out the same every time.
 * Every scene is a world, the parts to live it with, and a log of ten minutes. `live(s.world, s.log, s.world.t + 20, s.parts)` is one second of it. */
import { generateMap } from '../gen.ts';
import { apart2, apply, dayOf, isGrown, live, newWorld, openAt, peopleIn, peopleOf, pickOf, reach, roll, sideOf, stand, toll, type Bag } from './core.ts';
import { BUILDS } from './building.ts';
import { landSeed, surveyOf } from './land/survey.ts';
import { HIGH, HOUR, NEXT, ROOM, SIZE, WIDE, type Cell, type Effect, type Entry, type Goods, type LandId, type Order, type Part, type Person, type PersonId, type Plan, type SquadId, type Survey, type World } from './types.ts';

export interface Scene {
  world: World; parts: readonly Part[]; log: Entry[]; bag: Bag; // `bag`: what came into the world while it was made
  land: LandId; spot: Cell; crowd: readonly PersonId[]; // the near land, the middle of what there is to see, and who is in it
}
export const BIG_SEED = 20_260; export const BIG_LANDS: readonly LandId[] = ['l0_0', 'l1_0', 'l2_0', 'l3_0', 'l4_0', 'l0_1', 'l1_1', 'l2_1', 'l3_1', 'l4_1'];
export const NOON = 5 * HOUR; export const DEEP_NIGHT = 17 * HOUR; // hours since 7 in the morning: 12 and midnight
const TOWNS = 5; const HEADS = 100; const STORES = 10; const BARRELS = 4; const MARKED = 3; // in each town. The stores begin with the food of three days and have room for as much as a hundred people want; three houses are marked, as somebody who plays would have done
const LONG = 12_000;
const NAMES = ['Ansa', 'Birk', 'Cato', 'Dalla', 'Edda', 'Finn', 'Gerda', 'Holm', 'Ina', 'Jory', 'Kaja', 'Lund', 'Mika', 'Nils', 'Oda', 'Pell', 'Runa', 'Sten', 'Tove', 'Ulf'];

/* ---- orders and a stand-in for a fight, for these scenes and the checks. The game has neither ---- */
/** The parts, with a `lead` that does what an entry `lead/orders` by the page says: a list of effects. */
export const ordered = (parts: readonly Part[]): readonly Part[] => parts.map((q) => (q.name !== 'lead' ? q : { ...q, entry: (w, e) => (e.k === 'lead/orders' ? (e.by === 'u0' && Array.isArray(e.d) ? (e.d as Effect[]) : []) : q.entry?.(w, e) ?? []) }));
/** The parts, with an answer to `meets`: each side loses health by the sum of the other's, and `toll` says who. A test and not a battle. */
export const fighting = (parts: readonly Part[]): readonly Part[] => parts.map((q) => (q.name !== 'lead' ? q : { ...q, meets: (w, a, b, ticks) => {
  const sum = (s: typeof a) => s.who.reduce((n, i) => n + w.people[i].health, 0); const how = { key: 'life/down' } as const;
  const blows = (to: typeof a, from: typeof a) => toll(w, to, Math.max(1, Math.floor((sum(from) * ticks) / 2000)), 'met').map((who): Effect => ({ do: 'hurt', who, n: 1, how }));
  return [...blows(a, b), ...blows(b, a)];
} }));
/** The parts, with work for a crowd that keeps it in one spot, day and night. Each is asked what they would do as in the game, and does it if it keeps them there; else some little thing a few steps off. */
const busy = (parts: readonly Part[], crowd: ReadonlySet<PersonId>, spot: Cell, r: number, l: readonly Cell[]): readonly Part[] => parts.map((q) => (q.name !== 'night' ? q : { ...q,
  next: (w, p) => {
    if (!crowd.has(p.id)) return q.next?.(w, p) ?? null;
    for (const n of NEXT) { const plan = parts.find((o) => o.name === n)?.next?.(w, p); if (!plan) continue; if (stays(plan, spot, r)) return plan; break; }
    const to = l[pickOf(w.seed, 'chore', p.id, w.t, l.length)];
    return { from: 'night', why: { key: 'hands/idle' }, gone: 0, start: to, steps: [{ do: 'go', to }, { do: 'act', act: { kind: 'night/chore', on: to, need: 60 + (roll(w.seed, 'long', p.id, w.t) % 240), own: 1 } }] };
  },
  done: (w, p, act) => (act.kind === 'night/chore' ? [] : q.done?.(w, p, act) ?? []),
}));
const stays = (plan: Plan, spot: Cell, r: number): boolean => plan.steps[0]?.do !== 'wait' && plan.steps.every((s) => s.do !== 'sleep' && (s.do !== 'go' || apart2(s.to, spot) <= r * r));

/* ---- the ground of a scene ---- */
const surveys = new Map<LandId, Survey>();
const surveyed = (land: LandId): Survey => { let s = surveys.get(land); if (!s) { s = surveyOf(generateMap(landSeed(BIG_SEED, land)), land); surveys.set(land, s); } return s; };
const discs = new WeakMap<Survey, Map<string, Cell[]>>();
/** The open cells within r of one, the nearest first. */
function disc(w: World, land: LandId, c: Cell, r: number): Cell[] {
  const s = w.lands[land].survey; let m = discs.get(s); if (!m) { m = new Map(); discs.set(s, m); } const k = `${c} ${r}`; const had = m.get(k); if (had) return had;
  const l: Cell[] = []; const side = sideOf(w, land, c); for (let x = 0; x < WIDE * HIGH; x++) if (apart2(x, c) <= r * r && openAt(w, land, x) && sideOf(w, land, x) === side && reach(w, land, x, c)) l.push(x);
  l.sort((a, b) => apart2(a, c) - apart2(b, c) || a - b); m.set(k, l); return l;
}
/** The roomiest spot of a land for a crowd: the most open cells within r, and at least `wide` to each side. */
function roomiest(w: World, land: LandId, r: number, wide = r): Cell {
  let best = 0; let most = -1;
  for (let v = r + 2; v < HIGH - r - 2; v += 4) for (let u = wide + 2; u < WIDE - wide - 2; u += 4) {
    const c = v * WIDE + u; if (openAt(w, land, c) !== 100) continue; let n = 0;
    for (let b = -r; b <= r; b += 2) for (let a = -r; a <= r; a += 2) if (a * a + b * b <= r * r && openAt(w, land, c + b * WIDE + a) === 100) n++;
    if (n > most) { most = n; best = c; }
  }
  return best;
}
/** Where five towns stand: at home, and then each as far as can be from those before. */
function sites(w: World, land: LandId): Cell[] {
  const home = stand(w, land, w.lands[land].survey.places.home!); const l = [home]; const could: Cell[] = [];
  for (let v = 14; v < HIGH - 14; v += 3) for (let u = 14; u < WIDE - 14; u += 3) if (openAt(w, land, v * WIDE + u) === 100) could.push(v * WIDE + u);
  while (l.length < TOWNS) { let best = could[0]; let far = -1; for (const c of could) { const d = Math.min(...l.map((x) => apart2(x, c))); if (d > far) { far = d; best = c; } } l.push(best); }
  return l;
}

/* ---- the world of 5,000 ---- */
/** Ten lands, five towns in each, a hundred people in each town, with their houses, stores and lights. One of them is being controlled and walks about. */
export function bigWorld(own: readonly Part[], at = 0): Scene {
  const parts = ordered(own); const w = newWorld(BIG_SEED, parts); w.t = at; w.begun = at - HOUR; const bag: Bag = { parts, refused: [], flow: {} };
  live(w, BIG_LANDS.map((land): Entry => ({ t: at, by: 'u0', k: 'world/survey', d: surveyed(land) })), at + 1, parts, bag);
  const heads: Effect[] = [];
  for (const land of BIG_LANDS) sites(w, land).forEach((c, i) => {
    const town = `t${w.next + 1}` as const; const store = (k: number): { room: number; holds: Goods } => ({ room: ROOM.store, holds: { food: (3 * HEADS) / STORES, ...(k ? {} : { wood: 6, withies: 8 }) } });
    apply(w, 'life', [{ do: 'thing', kind: 'life/store', land, at: c, more: store(0) }, { do: 'found', name: `${NAMES[(i * 7 + heads.length) % 20]}stead`, land, at: c, store: `x${w.next}` }], bag);
    const near = disc(w, land, c, 12); const free = near.filter((x) => apart2(x, c) >= 9 && ((x % WIDE) - (c % WIDE)) % 3 === 0 && (Math.floor(x / WIDE) - Math.floor(c / WIDE)) % 3 === 0);
    const house = (x: Cell): Effect => ({ do: 'thing', kind: 'homes/house', land, at: x, more: { town, beds: 3, light: { r: 3, to: -1 } } });
    const fire = (x: Cell): Effect => ({ do: 'thing', kind: 'hands/fire', land, at: x, more: { town, light: { r: 7, to: -1 } } });
    const homes = free.slice(0, 34); const open = near.filter((x) => apart2(x, c) >= 16 && apart2(x, c) <= 64 && !homes.includes(x)); apply(w, 'life', Array.from({ length: STORES - 1 }, (_, k): Effect => ({ do: 'thing', kind: 'life/store', land, at: open[Math.floor((k * open.length) / (STORES - 1))], more: { town, ...store(k + 1) } })), bag);
    const spots = near.filter((x) => apart2(x, c) >= 5 && apart2(x, c) <= 13 && !homes.includes(x)); apply(w, 'homes', [...spots.slice(0, BARRELS).map((x): Effect => ({ do: 'thing', kind: 'homes/barrel', land, at: x, more: { town, room: 40, holds: { water: HEADS / 10 } } })), ...free.slice(34, 34 + MARKED).map((x): Effect => ({ do: 'thing', kind: 'homes/site', land, at: x, more: { town, holds: {}, room: BUILDS.house.n * SIZE.wood, n: { what: 'house', built: 0 } } }))], bag);
    apply(w, 'life', [...homes.map(house), ...near.filter((x) => apart2(x, c) === 4).slice(0, 2).map(fire)], bag);
    for (let k = 0; k < HEADS; k++) {
      const n = heads.length; const child = k % 12 === 11; const where = near[(k * 5) % near.length];
      heads.push({ do: 'join', name: NAMES[pickOf(BIG_SEED, 'name', String(n), 0, 20)], born: dayOf(at) - (child ? 100 + (n % 90) : 300 + (n % 700)), look: n, trait: (['adventurous', 'hardy', 'charismatic'] as const)[n % 3], land, at: where, town });
    }
  });
  apply(w, 'life', heads, bag); apply(w, 'hands', peopleOf(w).filter((p) => isGrown(w, p)).map((p): Effect => ({ do: 'person', who: p.id, set: { belt: ['axe'], kit: { axe: { level: 1, left: 1 + (roll(BIG_SEED, 'axe', p.id, 0) % 10) } } } })), bag); // an axe each, some nearly new and some nearly worn
  // and then each is in the middle of something, so that they do not all think in the same tick
  apply(w, 'hands', peopleOf(w).map((p): Effect => ({ do: 'plan', who: p.id, plan: { from: 'hands', why: { key: 'hands/idle' }, gone: 0, start: 0, steps: [{ do: 'wait', ticks: 1 + (roll(BIG_SEED, 'middle', p.id, 0) % HOUR) }] } })), bag);
  const me = peopleIn(w, 'l0_0').find((p) => isGrown(w, p))!;
  return { world: w, parts, bag, land: 'l0_0', spot: w.towns[me.town].at, crowd: peopleIn(w, 'l0_0').map((p) => p.id), log: [{ t: w.t, by: 'u1', k: 'world/be', d: me.id }, ...stroll(w.t + 20)] };
}
/** Ten minutes of somebody walking about by hand: another heading every second and a half, and a rest now and then. */
function stroll(from: number): Entry[] {
  const l: Entry[] = []; for (let t = from; t < from + LONG; t += 30) l.push({ t, by: 'u1', k: 'world/walk', d: roll(BIG_SEED, 'rest', '', t) % 6 === 0 ? 0 : 1 + (((roll(BIG_SEED, 'way', '', Math.floor(t / 240)) % 16) + (roll(BIG_SEED, 'turn', '', t) % 3)) % 16) }); return l;
}

/* ---- many people in one spot ---- */
const carry = (w: World, bag: Bag, who: readonly Person[], land: LandId, at: (k: number) => Cell): void => apply(w, 'lead', who.map((p, k): Effect => ({ do: 'move', who: p.id, land, at: stand(w, land, at(k)) })), bag);
const torch = (who: readonly PersonId[]): Effect[] => who.map((i) => ({ do: 'person', who: i, set: { hand: 'torch' } }));
const shifted = (c: Cell, du: number, dv: number): Cell => c + dv * WIDE + du;
const orders = (t: number, l: [SquadId, Order][]): Entry => ({ t, by: 'u0', k: 'lead/orders', d: l.map(([id, order]): Effect => ({ do: 'squad', id, order })) });
/** The people a scene takes: whoever is steered stands among them. */
const taken = (w: World, n: number): Person[] => { const l = [...peopleIn(w, 'l0_0')]; if (n > l.length) l.push(...peopleIn(w, 'l1_0').slice(0, n - l.length)); return l.slice(0, n); };
/** `n` people within 14 cells, each at their own work, one in five with a torch; nobody is in a squad. The rest of the 5,000 live as they do. */
export function ownWork(own: readonly Part[], n: 100 | 500, at: number): Scene {
  const s = bigWorld(own, at); const { world: w, bag } = s; const spot = roomiest(w, s.land, 14); const who = taken(w, n); const l = disc(w, s.land, spot, 14);
  carry(w, bag, who, s.land, (k) => l[(k * 7) % l.length]); apply(w, 'night', torch(who.filter((_, k) => k % 5 === 0).map((p) => p.id)), bag);
  const crowd = who.map((p) => p.id); const parts = busy(s.parts, new Set(crowd), spot, 14, l); return { ...s, spot, crowd, parts, bag: { ...bag, parts }, log: [s.log[0]] }; // whoever is controlled stands and looks
}
/** `n` people in squads of 25 on two sides, one light a squad. 500: both sides within 14 cells, marching to and fro through each other. 1,000: the sides walk up and meet. */
export function squads(own: readonly Part[], n: 500 | 1000, at: number): Scene {
  const s = bigWorld(own, at); const { world: w, bag } = s; const meet = n === 1000; const spot = roomiest(w, s.land, meet ? 20 : 14, meet ? 26 : 14); const who = taken(w, n); const many = n / 25;
  const place = (q: number): Cell => { const half = many / 2; const i = q % half; const down = q < half ? -1 : 1; const across = meet ? 10 : 5; const row = Math.floor(i / across); return shifted(spot, meet ? (i % across) * 5 - 22 : ((i % across) - 2) * 4, down * ((meet ? 9 : 1) + row * 5)); };
  carry(w, bag, who, s.land, (k) => { const q = Math.floor(k / 25); const i = k % 25; return shifted(place(q), (i % 5) - 2, (q < many / 2 ? -1 : 1) * Math.floor(i / 5)); });
  const ids: SquadId[] = []; for (let q = 0; q < many; q++) { ids.push(`s${w.next}`); const l = who.slice(q * 25, q * 25 + 25).map((p) => p.id); apply(w, 'lead', [{ do: 'muster', leader: l[0], who: l.slice(1), order: { do: 'hold' }, wide: 5 }], bag); }
  apply(w, 'night', torch(ids.map((i) => w.squads[i].who[0])), bag); const log: Entry[] = [];
  if (meet) log.push(orders(w.t + 20, ids.map((id, q) => [id, { do: 'meet', squad: ids[(q + many / 2) % many] }])));
  else for (let k = 0; k * 160 < LONG; k++) log.push(orders(w.t + 20 + k * 160, ids.map((id, q) => { const [du, dv] = [[2, 0], [2, 2], [-2, 2], [0, 0]][(k + q) % 4]; return [id, { do: 'go', to: stand(w, s.land, shifted(place(q), du, dv)) }]; })));
  const parts = meet ? fighting(s.parts) : s.parts; return { ...s, spot, crowd: who.map((p) => p.id), parts, bag: { ...bag, parts }, log: [{ t: w.t, by: 'u1', k: 'world/look', d: s.land }, ...log] }; // watched, and nobody in it is controlled
}
/** 200 people in thirteen squads, three deep, walking behind one another through the land and back. */
export function oneLine(own: readonly Part[], at: number): Scene {
  const s = bigWorld(own, at); const { world: w, bag } = s; const who = taken(w, 200); const a = stand(w, s.land, w.lands[s.land].survey.places.home!); carry(w, bag, who, s.land, () => a);
  const ids: SquadId[] = []; let from = 0; for (let q = 0; q < 13; q++) { const n = q < 5 ? 16 : 15; const l = who.slice(from, from + n).map((p) => p.id); from += n; ids.push(`s${w.next}`); apply(w, 'lead', [{ do: 'muster', leader: l[0], who: l.slice(1), order: { do: q ? 'follow' : 'hold' } }], bag); }
  apply(w, 'lead', ids.slice(1).map((id, i): Effect => ({ do: 'squad', id, under: ids[i < 3 ? 0 : 1 + ((i - 3) % 3)] })), bag); apply(w, 'night', torch(ids.map((i) => w.squads[i].who[0])), bag);
  const near = Object.values(w.lands[s.land].survey.places).filter((c) => reach(w, s.land, a, stand(w, s.land, c))).sort((x, y) => apart2(y, a) - apart2(x, a)); const log: Entry[] = [];
  for (let k = 0; k * 400 < LONG; k++) log.push(orders(w.t + 20 + k * 400, [[ids[0], { do: 'go', to: stand(w, s.land, k % 2 ? a : near[(k >> 1) % 3]) }]]));
  return { ...s, spot: a, crowd: who.map((p) => p.id), log: [{ t: w.t, by: 'u1', k: 'world/look', d: s.land }, ...log] };
}

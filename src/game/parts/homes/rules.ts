/* A bed for everybody: sleep and what it is worth, houses built a piece at a time, and the barrel beside the store. */
import {
  HIGH, HOUR, MEAL, WIDE,
  type Act, type Cell, type Effect, type Goal, type Good, type Kind, type LandId, type Offer, type Part, type PartEntry, type Person, type PersonId, type Plan, type Say, type Step, type Survey, type Task, type Thing, type ThingId, type Town, type TownId, type World,
} from '../../types.ts';
import { apart2, bears, bedded, cost, dayOf, feeds, gridOf, guestsIn, hourOf, isDark, isGrown, lampsOf, loads, openAt, paceOf, peopleIn, peopleOf, placeOf, sideOf, stand, steered, still, tally, thingsOf } from '../../core.ts';
import { about, doorOf, fitsHouse, wallsOf } from '../../land/house.ts';
import { goAnd, isCell, standBy } from '../../having.ts';
import { offers as others } from '../../offers.ts';
import { text } from './words.ts';

/** `beds`: whose bed is whose. `dry`: who went without water last evening. `bad`: who of the hardy had a bad night last.
 * `thirsty`: who woke worn because of it; the page shows it until the next evening, and no rule asks. `spots`: where a town's next house would go, -1 when there is no room. `not`: where stakes were taken out again: no town lays out another there by itself. */
interface Slice { beds: Record<PersonId, ThingId>; dry: Record<PersonId, 1>; thirsty: Record<PersonId, 1>; bad: Record<PersonId, 1>; spots: Record<TownId, Cell>; not: [land: LandId, at: Cell][] }
const NEW: Slice = { beds: {}, dry: {}, thirsty: {}, bad: {}, spots: {}, not: [] };
const sliceOf = (w: World): Slice => ({ ...NEW, ...(w.slices.homes as Slice | undefined) });

/* ---- what a night in the open does ----
 * A choice of this part's own, and it may change: it takes health while somebody is there to see it, and none while the game is closed. */
const OPEN_NIGHT = { open: 1, closed: 0 };

const PIECES = 12; const PIECE = 800; // loads of wood in a house, one for each piece; ticks of work in a piece
const ELBOWS = 4; // how many have room at one site. Nobody is told a number
const FULL_NIGHT = 4 * HOUR; const TIRED = 22 * HOUR; const RESTED = 7 * HOUR; // sleep that counts; awake too long; awake long enough to sleep again
const LIE_IN = 3300; // ticks of sleep by day
const NEAR_BED = 60_000; // hundredths of a tick: nobody walks further than an hour to a bed
const KEEP = 4; // wood a store keeps for its fire
const BARREL = 20; // loads in one, and people to one

const num = (id: string): number => Number(id.slice(1));
const homeOf = (p: Person): TownId => p.stays ?? p.town;
const wood = (x: Thing): number => x.holds?.wood ?? 0;
const built = (x: Thing): number => Number(x.n.built ?? 0);
const say = (key: Say['key'], w?: Say['with']): Say => (w ? { key, with: w } : { key });
const burns = (w: World, x: Thing, since = 0): boolean => !!x.light && x.light.r >= 7 && !x.beds && (x.light.to < 0 || x.light.to > w.t - since);
const townsIn = (w: World, land: LandId): Town[] => Object.values(w.towns).filter((t) => t.land === land).sort((a, b) => num(a.id) - num(b.id));
const lives = (w: World, town: TownId): number => others.life.eats(w, town);
const bedsOf = (w: World, town: TownId): number => { let n = 0; const t = w.towns[town]; if (t) for (const x of thingsOf(w, t.land)) if (x.beds && x.town === town && others.river.dry(w, t.land, w.things[t.store]?.at ?? t.at, x.at)) n += x.beds; return n; }; // one that is only reached through the water is no bed of theirs
const bedless = (w: World, town: TownId): number => Math.max(0, lives(w, town) - bedsOf(w, town));

/* ---- who lies where ---- */
/** The thing somebody sleeps at or is on the way to sleep at; null for the open; undefined when they are doing something else. */
function lies(p: Person): ThingId | null | undefined { for (const s of p.plan?.steps ?? []) if (s.do === 'sleep') return s.at; else if (s.do === 'act' && s.act.kind === 'homes/rested') return s.act.on as ThingId; return undefined; }
/** How many beds of each house are taken. In the evening a bed is kept for whoever it was given to. */
function taken(w: World, p: Person): Map<ThingId, number> {
  const m = new Map<ThingId, number>(); const { beds } = sliceOf(w); const h = hourOf(w.t); const kept = h >= 18 && h < 21; const own = beds[p.id];
  for (const q of peopleIn(w, p.land)) { if (q === p) continue; let at = lies(q); if (at === undefined && kept && beds[q.id] !== own) at = beds[q.id]; if (at) m.set(at, (m.get(at) ?? 0) + 1); }
  return m;
}
/** Before the first two have met, neither lies down on the other's side: they would meet by accident. */
function mine(w: World, p: Person, at: Cell): boolean {
  if (others.life.met(w)) return true; const s = w.things[others.life.storeOf(w, p.id)]; if (!s) return true;
  for (const q of peopleOf(w, p.town)) { const o = w.things[others.life.storeOf(w, q.id)]; if (o && o !== s && apart2(at, o.at) <= apart2(at, s.at)) return false; } return true;
}
/** Their own bed if it is free and near, else the nearest other one that is, of any town or none. */
function bedFor(w: World, p: Person): Thing | null {
  const c = placeOf(w, p); const own = sliceOf(w).beds[p.id]; const x0 = own ? w.things[own] : undefined;
  if (x0?.beds && x0.land === p.land) { const n = (tally(w, p.land, 'homes', lies).get(own!) ?? 0) - (lies(p) === own ? 1 : 0); if (n < x0.beds && mine(w, p, x0.at) && (!isDark(w.t) || others.river.dry(w, p.land, c, x0.at)) && cost(w, p.land, c, x0.at) <= NEAR_BED) return x0; } // most have one, and are done here
  const houses = lampsOf(w, p.land).filter((x) => x.beds); if (!houses.length) return null; const full = taken(w, p); const side = sideOf(w, p.land, c); const town = homeOf(p); const first = (x: Thing) => (x.id === own ? 0 : x.town === town ? 1 : 2);
  const l = houses.filter((x) => x.beds! > (full.get(x.id) ?? 0) && (sideOf(w, p.land, x.at) === side || (x.id === own && (!isDark(w.t) || others.river.dry(w, p.land, c, x.at)))) && mine(w, p, x.at)).sort((a, b) => first(a) - first(b) || apart2(a.at, c) - apart2(b.at, c) || num(a.id) - num(b.id));
  for (const x of l.slice(0, 6)) if (cost(w, p.land, c, x.at) <= NEAR_BED) return x; return null;
}
const RING = [[2, 0], [-2, 0], [2, 2], [-2, 2], [0, 3], [2, -2], [-2, -2], [0, -3]] as const;
/** A place for each round a fire, by their number, or the next one on where nothing stands. */
function beside(w: World, p: Person, at: Cell): Cell {
  const all = thingsOf(w, p.land).filter((x) => x.at !== at && apart2(x.at, at) <= 36 && !x.kind.startsWith('hands/'));
  for (let k = 0; k < 8; k++) { const [du, dv] = RING[(num(p.id) + k) % 8]; const u = (at % WIDE) + du; const v = Math.floor(at / WIDE) + dv; const c = v * WIDE + u; if (u >= 0 && u < WIDE && v >= 0 && v < HIGH && openAt(w, p.land, c) && sideOf(w, p.land, c) === sideOf(w, p.land, at) && !all.some((x) => apart2(x.at, c) <= (x.kind === 'life/store' ? 5 : 3))) return c; }
  return stand(w, p.land, at);
}
/** The fire they would go to: the one by their store, else the nearest to where they are. */
function fireFor(w: World, p: Person): Thing | null {
  const c = placeOf(w, p); const s = w.things[others.life.storeOf(w, p.id)]; const side = sideOf(w, p.land, c);
  for (const from of s && s.land === p.land && sideOf(w, p.land, s.at) === side ? [s.at, c] : [c]) { const x = others.night.fireBy(w, p.land, from); if (x && x.land === p.land && sideOf(w, p.land, x.at) === side && mine(w, p, x.at) && cost(w, p.land, c, x.at) <= NEAR_BED) return x; }
  return null;
}
/** Lying down: by night until morning, by day for a good while. */
const sleeps = (w: World, p: Person, at: Thing | null): Step[] => (isDark(w.t) || !at ? [{ do: 'sleep', at: at?.id ?? null }] : [{ do: 'act', act: { kind: 'homes/rested', on: at.id, need: Math.max(1, Math.floor((LIE_IN * paceOf(w, p, 'work', true)) / 100)), own: 1, data: dayOf(w.t) * 1_000_000 + num(at.id) } }]); // as long for everybody, however slowly they work; what was slept at one place, or yesterday, does not count at another
/** Whoever comes home after the meal to a bed too far from the store to eat there goes by the store first, and stays until the hour is full: then they are given their meal. */
function supper(w: World, p: Person, bed: Cell): Step[] {
  const s = w.things[others.life.storeOf(w, p.id)]; if (p.by || hourOf(w.t) < 19 || p.ate >= dayOf(w.t) || !s || s.land !== p.land || apart2(bed, s.at) <= 196 || !feeds(s.holds ?? {}) || cost(w, p.land, placeOf(w, p), s.at) > NEAR_BED) return [];
  return [{ do: 'go', to: beside(w, p, s.at) }, { do: 'wait', ticks: HOUR }];
}
function toBed(w: World, p: Person): Plan | null {
  const c = placeOf(w, p); const day = !isDark(w.t); const x = bedFor(w, p) ?? fireFor(w, p); if (day && !x) return null;
  let to = c; if (x) to = x.beds ? stand(w, p.land, x.at) : beside(w, p, x.at); else { const s = w.things[others.life.storeOf(w, p.id)]; if (s && s.land === p.land && sideOf(w, p.land, s.at) === sideOf(w, p.land, c) && cost(w, p.land, c, s.at) <= NEAR_BED) to = beside(w, p, s.at); else to = bedded(w, p.land, c); }
  return { from: 'homes', why: say(day ? 'homes/rested' : !x ? 'homes/out' : x.beds ? 'homes/sleep' : 'homes/by-fire'), steps: [...(p.pulls ? [{ do: 'unhitch' } as const] : []), ...(day || !x?.beds ? [] : supper(w, p, to)), ...(to === c ? [] : [{ do: 'go', to } as const]), ...sleeps(w, p, x)], gone: 0, start: c };
}

/* ---- what sleep is worth ---- */
/** The table: worn or not, and health. */
function night(w: World, p: Person, at: ThingId | null): { worn: boolean; health: number } {
  const x = at ? w.things[at] : null; if (x && x.land === p.land && x.beds) return { worn: false, health: 2 };
  const trip = p.trip ? others.trips.slept(w, p.id) : null; if (trip) return trip;
  if (x && x.land === p.land && burns(w, x, HOUR)) return { worn: false, health: 1 }; if (x && x.land === p.land && x.light) return { worn: true, health: 0 };
  return { worn: true, health: -chill(w, p) };
}
/** What a night on the bare ground takes. */
const chill = (w: World, p: Person): number => (p.trait === 'hardy' && others.traits.level(w, p.id) >= 3 ? 0 : w.away === null ? OPEN_NIGHT.open : OPEN_NIGHT.closed);
const health = (p: Person, n: number): Effect[] => (n > 0 && p.hunger === 0 && p.health < 10 ? [{ do: 'heal', who: p.id, n, how: say('homes/mended') }] : n < 0 ? [{ do: 'hurt', who: p.id, n: -n, how: say('homes/cold-night') }] : []);
function dawn(w: World, land: LandId): Effect[] {
  const out: Effect[] = []; const s = sliceOf(w); const dry = { ...s.dry }; const thirsty = { ...s.thirsty }; const bad = { ...s.bad }; let news = false; const several = peopleIn(w, land).filter((p) => dry[p.id]).length > 1;
  for (const p of peopleIn(w, land)) {
    if (still(w, p)) continue; const parched = !!dry[p.id]; if (parched) { delete dry[p.id]; thirsty[p.id] = 1; news = true; } if (p.down !== null) continue;
    const step = p.plan?.steps[0]; let { woke, worn } = p; let n = 0; const slept = step?.do === 'sleep' && !p.mask && p.plan!.gone >= FULL_NIGHT * 100;
    if (slept) {
      const r = night(w, p, step.at); woke = w.t; worn = r.worn; n = r.health; const tough = p.trait === 'hardy' && others.traits.level(w, p.id) >= 2;
      if (worn && tough && !bad[p.id]) { bad[p.id] = 1; news = true; worn = false; } else if (!worn && bad[p.id]) { delete bad[p.id]; news = true; }
    }
    if (w.t - woke >= TIRED || parched) worn = true;
    if (worn && p.by) { const x = step?.do === 'sleep' && step.at ? w.things[step.at] : null; const why: Kind = parched ? (several ? 'homes/woke-dry-all' : 'homes/woke-dry') : !slept ? 'homes/woke-up' : x ? 'homes/woke-cold' : 'homes/woke-out'; out.push({ do: 'news', weight: 2, who: [p.id], at: placeOf(w, p), land, say: say(why, { name: p.name }) }); }
    if (woke !== p.woke || worn !== p.worn) out.push({ do: 'person', who: p.id, set: { woke, worn } }); if (n) out.push(...health(p, n));
  }
  for (const i of [...Object.keys(dry), ...Object.keys(thirsty), ...Object.keys(bad)] as PersonId[]) if (!w.people[i]) { delete dry[i]; delete thirsty[i]; delete bad[i]; news = true; }
  if (news) out.push({ do: 'slice', value: { ...s, dry, thirsty, bad } satisfies Slice }); return out;
}

/* ---- ground for a house ---- */
interface Woods { at: Map<Cell, number[]>; banks: Cell[]; from: Map<Cell, Cell[]> }
const kept = new WeakMap<Survey, Woods>(); // the same whenever it is asked: the survey alone
/** Where the trees stand, and every dry cell within 2 cells of water. */
function landOf(w: World, land: LandId): Woods {
  const s = w.lands[land].survey; let k = kept.get(s); if (k) return k; k = { at: new Map(), banks: [], from: new Map() }; for (const [id, at] of s.trees) { const l = k.at.get(at); if (l) l.push(id); else k.at.set(at, [id]); }
  const g = gridOf(w, land).ground; for (let c = 0; c < g.length; c++) if ((g[c] === '.' || g[c] === 'w') && wet(g, c)) k.banks.push(c); kept.set(s, k); return k;
}
function wet(g: string, c: Cell): boolean { const u = c % WIDE; for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) if (du * du + dv * dv <= 4 && u + du >= 0 && u + du < WIDE && '~:='.includes(g[c + dv * WIDE + du] ?? ' ')) return true; return false; }
/** Can a house go here? Open ground with room about it, no tree, no water, nothing in its way, and nobody cut off by it. `cleared`: ground where trees have been felled will do as well. */
const plot = (w: World, land: LandId, c: Cell, cleared = false): boolean => barred(w, land, c, cleared) === null;
/** Why no house can go here. */
function barred(w: World, land: LandId, c: Cell, cleared: boolean): 'open' | 'trees' | 'near' | 'way' | null {
  const u = c % WIDE; const v = Math.floor(c / WIDE); if (u < 5 || v < 5 || u > WIDE - 6 || v > HIGH - 6) return 'open'; const g = gridOf(w, land).ground; const k = landOf(w, land); const { felled } = w.lands[land];
  for (const x of [...wallsOf(c), doorOf(c)]) if (g[x] !== '.' && !(cleared && g[x] === 'w')) return g[x] === 'w' ? 'trees' : 'open';
  for (const x of about(c, 2, 2, 2)) if (apart2(x, c) <= 4 && (!openAt(w, land, x) || '~:='.includes(g[x]))) return 'open'; for (const x of about(c, 1, 1, 1)) if (k.at.get(x)?.some((id) => !felled.includes(id))) return 'trees';
  for (const x of thingsOf(w, land)) { const d = apart2(x.at, c); if (d <= 25 && (x.beds || x.kind === 'homes/site' || x.kind === 'food/field')) return 'near'; if (d <= 4 && (x.kind === 'life/store' || x.kind === 'homes/barrel')) return 'near'; if (d <= 16 && x.kind === 'hands/fire') return 'near'; } // whoever builds stands two cells from it, and not in a fire
  for (const x of thingsOf(w, land, 'work/road')) if (x.way && apart2(x.at, c) <= 900) { const walls = new Set([...wallsOf(c), doorOf(c)]); if (x.way.cells.some((q) => walls.has(q))) return 'way'; } // people have laid a way there
  if (!fitsHouse(w, land, c)) return 'way'; if (w.rules.jobs) for (let dv = -5; dv <= 5; dv++) for (let du = -5; du <= 5; du++) if (du * du + dv * dv <= 25 && w.done[`${land}|jobs/longhouse|${c + dv * WIDE + du}`]) return 'near'; // a long house is begun there, and whoever can end it may come later
  return null;
}
/** Every cell from 4 to 22 cells away, the nearest first; not right below, where a house would hide what stands there. */
const AROUND: readonly (readonly [number, number])[] = (() => { const l: [number, number][] = []; for (let v = -22; v <= 22; v++) for (let u = -22; u <= 22; u++) { const d = u * u + v * v; if (d >= 16 && d <= 484 && !(Math.abs(u) <= 3 && v > 0 && v < 8)) l.push([u, v]); } return l.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1] || a[1] - b[1] || a[0] - b[0]); })();
/** The spot a town takes by itself: the nearest to its store that will do; within 14 cells, there or where trees have been felled; and when all of that is taken, further out. -1: nowhere. */
function spotFor(w: World, t: Town): Cell {
  const at = w.things[t.store]?.at ?? t.at; const side = sideOf(w, t.land, at); const { not } = sliceOf(w); const su = at % WIDE; const sv = Math.floor(at / WIDE);
  const k = landOf(w, t.land); const { felled } = w.lands[t.land]; const hidden = (c: Cell): boolean => about(c, 2, 0, 5).some((x) => x > c && k.at.get(x)?.some((id) => !felled.includes(id))); // behind a tree nobody sees it go up
  const shut = new Uint8Array(WIDE * HIGH); const close = (c: Cell, r: number): void => { const u = c % WIDE; const v = Math.floor(c / WIDE); for (let dv = -r; dv <= r; dv++) for (let du = -r; du <= r; du++) if (du * du + dv * dv <= r * r && u + du >= 0 && u + du < WIDE && v + dv >= 0 && v + dv < HIGH) shut[c + dv * WIDE + du] = 1; };
  for (const x of thingsOf(w, t.land)) if (x.beds || x.kind === 'homes/site' || x.kind === 'food/field') close(x.at, 5); else if (x.kind === 'hands/fire') close(x.at, 4); else if (x.kind === 'life/store' || x.kind === 'homes/barrel') close(x.at, 2); // too near to those for `barred`, whatever else there is
  for (const [cleared, seen, from, to] of [[false, true, 0, 196], [false, false, 0, 196], [true, false, 0, 196], [true, false, 197, 484]] as const) for (const [du, dv] of AROUND) {
    const far = du * du + dv * dv; if (far < from) continue; if (far > to) break;
    const u = su + du; const v = sv + dv; const c = v * WIDE + u; if (u < 0 || v < 0 || u >= WIDE || v >= HIGH || shut[c] || apart2(c, t.at) > to || sideOf(w, t.land, c) !== side || not.some(([l, x]) => l === t.land && apart2(x, c) <= 9)) continue;
    if ((!seen || !hidden(c)) && plot(w, t.land, c, cleared) && cost(w, t.land, c, at) < 100_000) return c;
  }
  return -1;
}
/** Whose a house at this cell would be: the nearest town's within 14 cells that it is a dry walk to; 0, nobody's, by a burning fire where no town is that near; null: not here. */
function whose(w: World, land: LandId, c: Cell): number | null {
  let best: Town | null = null; for (const t of townsIn(w, land)) if (apart2(t.at, c) <= 196 && others.river.dry(w, land, w.things[t.store]?.at ?? t.at, c) && (!best || apart2(t.at, c) < apart2(best.at, c))) best = t; if (best) return num(best.id);
  return thingsOf(w, land).some((x) => burns(w, x) && apart2(x.at, c) <= 36) ? 0 : null;
}

/* ---- the site ---- */
const sitesOf = (w: World, land: LandId, town: TownId | null): Thing[] => thingsOf(w, land, 'homes/site').filter((x) => x.town === town);
/** Is there a site already: one for a town, and of nobody's one within 14 cells? */
const laid = (w: World, land: LandId, at: Cell, town: TownId | null): boolean => sitesOf(w, land, town).some((x) => !!town || apart2(x.at, at) <= 196);
/** Who is at it or on the way to it. */
const builders = (w: World, x: Thing, but?: Person): Person[] => peopleIn(w, x.land).filter((q) => q !== but && !!q.plan?.steps.some((s) => s.do === 'act' && s.act.kind === 'homes/build' && s.act.on === x.id));
/** There is nothing left to do at it. Whoever is steered notices when `ready` says so. */
/** What somebody builds at and by which slot, for whoever counts them. */
const buildsAt = (p: Person): string | undefined => { if (p.plan) for (const s of p.plan.steps) if (s.do === 'act' && s.act.kind === 'homes/build') return `${s.act.on}|${p.plan.slot ?? ''}`; return undefined; };
const downTools = (w: World, x: Thing, but: Person): Effect[] => builders(w, x, but).filter((q) => !q.by).map((q) => ({ do: 'plan', who: q.id, plan: null }) as const);
const piece = (x: Thing): Act => ({ kind: 'homes/build', on: x.id, need: PIECE, trade: 'builder' });
/** Where four stand to it: two in front, where they are seen, and one at each side, two cells apart. */
const ELBOW = [[1, 2], [-2, 0], [2, 0], [-1, 2]] as const;
const HAND = 11; // 3.4 cells, squared
const reachable = (w: World, land: LandId, a: Cell, b: Cell, d: number): boolean => apart2(a, b) <= d && sideOf(w, land, a) === sideOf(w, land, b);

/* ---- what can be done from here ---- */
const water = (w: World, p: Person): number => Math.floor(bears(w, p, 'water') / 2); // a load fills both arms
function offersFor(w: World, p: Person): Offer[] {
  if (p.down !== null) return []; const land = p.land; const c = placeOf(w, p); const out: Offer[] = []; const by = thingsOf(w, land).filter((x) => reachable(w, land, x.at, c, HAND)); const cart = p.pulls ? w.things[p.pulls] : null;
  const give = (k: Kind, on: Act['on'], d: unknown, rank: number, s: Say = say(k), more: Partial<Offer> = {}): void => { out.push({ act: { kind: k, on, need: 0 }, say: s, give: { k, d }, ...more, rank }); };
  /* to bed */
  const dark = isDark(w.t); if (!offers.asleep(w, p.id) && (dark ? w.t - p.woke >= RESTED : p.worn)) {
    const full = taken(w, p); const near = thingsOf(w, land).filter((x) => reachable(w, land, x.at, c, x.beds ? 16 : 9) && (x.beds || bedded(w, land, c) === c) && (x.beds ? x.beds > (full.get(x.id) ?? 0) : burns(w, x))).sort((a, b) => Number(!!b.beds) - Number(!!a.beds) || apart2(a.at, c) - apart2(b.at, c) || num(a.id) - num(b.id))[0];
    const left = dawnAfter(w.t); const late = dark && left - w.t < FULL_NIGHT + 60; const cold = chill(w, p); /* what it is worth, or takes, is said before it is chosen */ const wild = others.wolves.roam(w, land) && sideOf(w, land, c) === 'f' ? '-wolves' : '';
    const deep = dark && (hourOf(w.t) >= 20 || hourOf(w.t) < 6); // by then it is the first thing to do
    if (near) give('homes/lie', near.id, { at: near.id }, deep ? 1 : 4, say(!dark ? (near.beds ? 'homes/nap' : 'homes/nap-fire') : late ? 'homes/lie-late' : near.beds ? 'homes/lie' : !others.night.lasts(w, p.id, near) ? `homes/lie-low${wild}` : 'homes/lie-fire'), { is: 'sleep' });
    const there = near || !dark || late ? null : bedFor(w, p) ?? fireFor(w, p); if (there) give('homes/lie', there.id, { at: there.id }, deep ? 3 : 6, say(there.beds ? 'homes/to-bed' : 'homes/to-fire'), { is: 'sleep' });
    if (!near && dark && bedded(w, land, c) === c) give('homes/lie', c, { at: null }, 8, late ? say('homes/lie-bare') : cold ? say(`homes/lie-out${wild}`, { n: cold + Number(p.trait === 'adventurous') }) : say('homes/lie-bare'), !late && cold ? { hurts: 1 } : {}); // not on a trunk over the river
    const o = out[out.length - 1]; if (!near && o?.act.on === c && others.wolves.after(w, p.id)) { o.whyNot = say('homes/growl'); o.rank = 9; } // they would bite whoever lies there
  }
  /* water */
  if (p.load.water || cart?.holds?.water) for (const x of by) if (x.kind === 'homes/barrel' && apart2(x.at, c) <= 5 && loads(x.holds ?? {}) < (x.room ?? BARREL)) give('homes/pour', x.id, { at: x.id }, 1, say('homes/pour'), { is: 'put', uses: 'water' });
  if (!loads(p.load) && water(w, p) > 0 && (wet(gridOf(w, land).ground, c) || by.some((x) => x.kind === 'jobs/well' && apart2(x.at, c) <= 4))) out.push({ act: { kind: 'homes/draw', on: c, need: 60, own: 1 }, say: say('homes/draw'), rank: 6 });
  /* the site */
  const has = (p.load.wood ?? 0) + (cart?.holds?.wood ?? 0);
  for (const x of by) {
    if (x.kind !== 'homes/site') continue; if (has && loads(x.holds ?? {}) < (x.room ?? 0)) give('homes/stack', x.id, { at: x.id }, 2, say('homes/stack'), { is: 'put', uses: 'wood' });
    if (!isGrown(w, p)) continue; const why = !wood(x) ? say('homes/needs-timber') : builders(w, x, p).length >= ELBOWS ? say('homes/elbows') : null;
    out.push({ act: piece(x), say: say('homes/build'), ...(why ? { whyNot: why } : {}), give: { k: 'homes/build', d: { at: x.id } }, rank: why ? 7 : 2 });
    if (!built(x)) out.push({ act: { kind: 'homes/clear', on: x.id, need: 20 }, say: say('homes/clear'), rank: 9 });
  }
  if (isGrown(w, p)) {
    const t = whose(w, land, c) ?? num(homeOf(p)); const no = p.pulls ? { key: 'hands/let-go' } as const : laid(w, land, c, t ? `t${t}` : null) ? say('homes/laid') : null;
    out.push({ act: { kind: 'homes/mark', on: c, need: 20, own: 1, data: t }, say: others.jobs.makes(w, p.id, 'homes/build') === 'rough' ? say('homes/mark-rough', { n: PIECES, h: 24 }) : say('homes/mark', { n: PIECES }), make: 'spot', give: { k: 'homes/mark', d: {} }, ...(no ? { whyNot: no } : {}), rank: no ? 9 : t && bedless(w, `t${t}`) > 0 ? 3 : 8 });
  }
  return out;
}
/** Why a house cannot be laid out there, or null. */
function unfit(w: World, p: Person, k: Kind, at: Cell): Say | null {
  if (k !== 'homes/mark' || !isCell(at)) return say('homes/no-open'); const t = whose(w, p.land, at); if (t === null) return say('homes/no-fire'); if (laid(w, p.land, at, t ? `t${t}` : null)) return say('homes/laid');
  const no = barred(w, p.land, at, true); return no ? say(`homes/no-${no}`) : standBy(w, p, at, true, HAND) === null ? say('homes/no-way') : null;
}
/** The cell of the house they could lay out from here, for the page to draw: only where beds are short, or whoever has wood in the arms would never be rid of it. */
export const layable = (w: World, p: Person): Cell | null => { const o = offersFor(w, p).find((x) => x.act.kind === 'homes/mark' && !x.whyNot && x.rank !== 8); return o && !unfit(w, p, 'homes/mark', o.act.on as Cell) ? (o.act.on as Cell) : null; };
const dawnAfter = (t: number): number => { let to = t - (t % HOUR) + HOUR; while (hourOf(to) !== 6) to += HOUR; return to; };

/* ---- the work is done ---- */
const siteAt = (w: World, p: Person, act: Act): Thing | null => { const x = typeof act.on === 'string' ? w.things[act.on] : null; return x?.kind === 'homes/site' && x.land === p.land && reachable(w, p.land, x.at, placeOf(w, p), HAND) ? x : null; };
function done(w: World, p: Person, act: Act): Effect[] {
  const land = p.land; const c = placeOf(w, p);
  switch (act.kind) {
    case 'homes/mark': {
      const at = act.on as Cell; const t = act.data ?? 0; const town = t ? (`t${t}` as TownId) : null; if (typeof at !== 'number' || !reachable(w, land, at, c, HAND) || (town && w.towns[town]?.land !== land) || !plot(w, land, at, true) || laid(w, land, at, town)) return []; // or somebody was quicker
      return [{ do: 'thing', kind: 'homes/site', land, at, more: { town, holds: {}, room: PIECES, n: { built: 0 }, shut: wallsOf(at), door: doorOf(at) } }]; // nobody walks through the walls to be, so nothing is ever shut in
    }
    case 'homes/build': {
      const x = siteAt(w, p, act); if (!x || !wood(x)) return []; const n = built(x) + 1; if (n < PIECES) return [{ do: 'pay', at: x.id, cost: { wood: 1 }, then: [{ do: 'set', id: x.id, set: { room: PIECES - n, n: { built: n } } }] }];
      const grade = others.jobs.makes(w, p.id, 'homes/build') ?? 'rough'; const t = x.town && w.towns[x.town];
      return [{ do: 'pay', at: x.id, cost: { wood: 1 }, then: [{ do: 'gone', id: x.id }, { do: 'thing', kind: 'homes/house', land, at: x.at, more: { town: x.town, beds: grade === 'rough' ? 2 : 3, light: { r: 3, to: -1 }, n: { grade }, shut: wallsOf(x.at), door: doorOf(x.at) } },
        ...downTools(w, x, p), { do: 'news', weight: 2, who: [p.id], at: x.at, land, say: t ? say('homes/up', { town: t.name }) : say('homes/up-alone') }] }];
    }
    case 'homes/draw': { const n = water(w, p); return n > 0 && !loads(p.load) ? [{ do: 'goods', at: p.id, what: 'water', n }] : []; }
    case 'homes/clear': { const x = siteAt(w, p, act); if (!x || built(x)) return []; const s = sliceOf(w); return [{ do: 'gone', id: x.id }, ...downTools(w, x, p), { do: 'slice', value: { ...s, not: [...s.not, [land, x.at] as [LandId, Cell]].slice(-12) } satisfies Slice }]; }
    case 'homes/rested': { const x = w.things[act.on as ThingId]; if (!x || !reachable(w, land, x.at, c, HAND)) return []; const r = night(w, p, x.id); return [{ do: 'person', who: p.id, set: { woke: w.t, worn: r.worn } }, ...health(p, Math.max(0, r.health))]; }
  }
  return [];
}
const ready = (w: World, p: Person, act: Act): boolean => { if (act.kind !== 'homes/build') return true; const x = siteAt(w, p, act); return !!x && wood(x) > 0; };

/* ---- what a button sends ---- */
function entry(w: World, e: PartEntry & { by: string }): Effect[] {
  if (e.k === 'homes/sound') { const x = e.by === 'u0' && typeof e.d === 'string' && Object.hasOwn(w.things, e.d) ? w.things[e.d as ThingId] : null; if (x?.kind !== 'homes/house' || x.n.grade !== 'rough') return []; const t = x.town && w.towns[x.town]; return [{ do: 'set', id: x.id, set: { beds: 3, n: { grade: 'sound' } } }, ...(t ? [{ do: 'news', weight: 1, who: [], at: x.at, land: x.land, say: say('homes/sounder', { town: t.name }) } satisfies Effect] : [])]; }
  const p = steered(w).find((q) => q.by === e.by); const d = e.d as { at?: ThingId | null } | null; if (!p || p.down !== null || !d || typeof d !== 'object') return [];
  if (e.k === 'homes/mark') { // on the spot that was picked, else where they stand
    const y = offersFor(w, p).find((q) => q.give?.k === e.k && !q.whyNot); const at = (d as { at?: Cell }).at ?? y?.act.on; if (!y || !isCell(at) || unfit(w, p, e.k, at)) return [];
    return [{ do: 'plan', who: p.id, plan: { from: 'homes', why: y.say, steps: goAnd(w, p, standBy(w, p, at, true, HAND)!, { ...y.act, on: at, data: whose(w, p.land, at)! }), gone: 0, start: placeOf(w, p) } }];
  }
  const o = offersFor(w, p).find((x) => !x.whyNot && x.give?.k === e.k && (x.give.d as { at?: ThingId | null }).at === d.at); if (!o) return []; const c = placeOf(w, p); const x = d.at ? w.things[d.at] : null;
  const plan = (why: Say, steps: Step[]): Effect[] => [{ do: 'plan', who: p.id, plan: { from: 'homes', why, steps, gone: 0, start: c } }];
  switch (e.k) {
    case 'homes/lie': if (x && apart2(x.at, c) > (x.beds ? 16 : 9)) { const to = toBed(w, p); return to ? [{ do: 'plan', who: p.id, plan: to }] : []; } return plan(say(!isDark(w.t) ? 'homes/rested' : !x ? 'homes/out' : x.beds ? 'homes/sleep' : 'homes/by-fire'), [...(p.pulls ? [{ do: 'unhitch' } as const] : []), ...(x?.beds && stand(w, p.land, x.at) !== c ? [{ do: 'go', to: stand(w, p.land, x.at) } as const] : []), ...sleeps(w, p, x)]);
    case 'homes/pour': return plan(o.say, [{ do: 'put', at: x!.id, what: 'water', n: BARREL }]);
    case 'homes/stack': return plan(o.say, [{ do: 'put', at: x!.id, what: 'wood', n: PIECES }]);
    case 'homes/build': return plan(say('homes/building'), Array.from({ length: Math.min(wood(x!), PIECES - built(x!)) }, () => ({ do: 'act', act: piece(x!) }) as const)); // piece after piece while there is timber, until told otherwise
  }
  return [];
}

/* ---- what a town could use ---- */
/** Are so many at a task already, or on the way to it? By the slot, which names the town or the house; whoever only stays there for a while counts too. */
function enough(w: World, t: Town, slot: string, hands: number): boolean {
  let n = 0; for (const q of peopleOf(w, t.id)) if (q.plan?.slot === slot && q.land === t.land && ++n >= hands) return true;
  for (const q of guestsIn(w, t.land)) if (q.town !== t.id && q.plan?.slot === slot && ++n >= hands) return true; return n >= hands;
}
function tasks(w: World, t: Town, eats = lives(w, t.id)): Task[] {
  if (isDark(w.t) || !others.life.met(w)) return []; const out: Task[] = []; const store = w.things[t.store]; const sites = sitesOf(w, t.land, t.id); const h = hourOf(w.t);
  const taken = new Set<string>(); const others0 = new Map<string, number>(); if (sites.length) for (const [at, n] of tally(w, t.land, 'sites', buildsAt)) { const i = at.indexOf('|'); const x = at.slice(0, i); const slot = at.slice(i + 1); if (slot.startsWith(`homes/build-${x}-`)) taken.add(slot); else others0.set(x, (others0.get(x) ?? 0) + n); } // gone through once, and not for each house
  for (const x of sites) {
    /* whoever is steered, or was when they began, stands wherever they like and takes up a place */
    const all = [...ELBOW.keys()]; const held = all.map((k) => taken.has(`homes/build-${x.id}-${k}`)); const open = all.filter((k) => !held[k]); open.length = Math.max(0, open.length - (others0.get(x.id) ?? 0)); const free = all.filter((k) => held[k] || open.includes(k)); const here = Math.min(wood(x), PIECES - built(x)); const u = x.at % WIDE; const v = Math.floor(x.at / WIDE); const pieces = Math.min(h < 15 ? 3 : 1, here);
    if (here > 0) for (const k of free) out.push({ id: `homes/build-${x.id}-${k}`, town: t.id, why: say('homes/building'), steps: [{ do: 'go', to: stand(w, t.land, (v + ELBOW[k][1]) * WIDE + u + ELBOW[k][0]) }, ...Array.from({ length: pieces }, () => ({ do: 'act', act: piece(x) }) as const)], hands: 1, rank: 3, trade: 'builder' });
    const short = (x.room ?? 0) - wood(x); const spare = store ? wood(store) - KEEP : 0;
    if (short > 0 && spare > 0) out.push({ id: `homes/timber-${x.id}`, town: t.id, why: say('homes/timber'), steps: [{ do: 'go', to: store.at }, { do: 'take', at: store.id, what: 'wood', n: Math.min(2, spare, short) }, { do: 'go', to: x.at }, { do: 'put', at: x.id, what: 'wood', n: PIECES }], hands: Math.min(3, Math.ceil(short / 2), Math.max(1, Math.floor(spare / 2))), rank: 3 });
  }
  const spot = sliceOf(w).spots[t.id]; if (!sites.length && spot !== undefined && spot >= 0 && eats > bedsOf(w, t.id)) out.push({ id: `homes/mark-${t.id}`, town: t.id, why: say('homes/marking'), steps: [{ do: 'go', to: spot }, { do: 'act', act: { kind: 'homes/mark', on: spot, need: 20, data: num(t.id), own: 1 } }], hands: 1, rank: 3 });
  return out;
}
/** The nearest dry spot by the water. */
function bankFor(w: World, t: Town, at: Cell): Cell | null {
  const side = sideOf(w, t.land, at); const k0 = landOf(w, t.land); let all = k0.from.get(at); if (!all) { all = [...k0.banks].sort((a, b) => apart2(a, at) - apart2(b, at) || a - b); k0.from.set(at, all); } // the order follows from the land and the cell alone
  let best: Cell | null = null; let k = 200_000; let n = 0; for (const c of all) { if (sideOf(w, t.land, c) !== side || !openAt(w, t.land, c)) continue; const d = cost(w, t.land, c, at); if (d < k) { k = d; best = c; } if (++n === 12) break; } return best;
}
/** Until `work` hands things out: water first, then food is left to whoever sees to that, then the house. */
function busy(w: World, p: Person): Plan | null {
  const t = w.towns[homeOf(p)]; const S = w.things[t.store]; const land = p.land; const c = placeOf(w, p); if (t.land !== land || !S || S.land !== land || p.pulls || p.squad || sideOf(w, land, S.at) !== sideOf(w, land, c)) return null;
  const plan = (why: Kind, steps: Step[], slot?: string): Plan => ({ from: 'homes', why: say(why), steps, gone: 0, start: c, ...(slot ? { slot } : {}) }); const barrels = thingsOf(w, land, 'homes/barrel').filter((x) => x.town === t.id); const open = barrels.find((x) => loads(x.holds ?? {}) < (x.room ?? BARREL));
  if (p.load.water && open) return plan('homes/pouring', [{ do: 'go', to: open.at }, { do: 'put', at: open.id, what: 'water', n: BARREL }]);
  if (loads(p.load)) return null; let n = 0; for (const x of barrels) n += x.holds?.water ?? 0; const fed = hourOf(w.t) >= 15; if (!fed && !(open && n < peopleOf(w, t.id).length + guestsIn(w, land).length) && feeds(S.holds ?? {}) < 2 * MEAL) return null;
  const eats = lives(w, t.id);
  if (open && water(w, p) > 0) {
    const slot = `homes/water-${t.id}`;
    if (n < eats && !enough(w, t, slot, Math.min(2 + Math.floor(eats / 25), eats - n))) { const to = bankFor(w, t, S.at); if (to !== null) return plan('homes/water', [{ do: 'go', to }, { do: 'act', act: { kind: 'homes/draw', on: to, need: 60, own: 1 } }, { do: 'go', to: open.at }, { do: 'put', at: open.id, what: 'water', n: BARREL }], slot); }
  }
  if (!fed && feeds(S.holds ?? {}) < 2 * MEAL * eats) return null;
  for (const k of tasks(w, t, eats)) if (!enough(w, t, k.id, k.hands)) return { from: 'homes', why: k.why, steps: k.steps, gone: 0, start: c, slot: k.id, ...(k.trade ? { trade: k.trade } : {}) };
  return null;
}
/** Whoever has free arms feeds the fire by the store before bed, unless `night` has somebody sitting up by it: `hands` is asked after this part. */
function tends(w: World, p: Person): boolean {
  const s = w.things[others.life.storeOf(w, p.id)]; if (!s || s.land !== p.land || !wood(s) || !isGrown(w, p) || p.pulls || sideOf(w, p.land, s.at) !== sideOf(w, p.land, placeOf(w, p))) return false; let f: Thing | null = null;
  for (const x of thingsOf(w, p.land, 'hands/fire')) if (apart2(x.at, s.at) <= 36 && sideOf(w, p.land, x.at) === sideOf(w, p.land, s.at) && (!f || apart2(x.at, s.at) < apart2(f.at, s.at))) f = x;
  return !!f?.light && f.light.to >= 0 && f.light.to - w.t < HOUR && !peopleIn(w, p.land).some((q) => q.plan?.slot === `hands/tend-${f!.id}` || (q.plan?.slot?.startsWith('night/') && q.plan.steps.some((s) => s.do === 'act' && s.act.on === f!.id)));
}
function next(w: World, p: Person): Plan | null {
  if (p.trip) return null; const awake = w.t - p.woke; const dark = isDark(w.t); if (awake < TIRED && others.lead.keepsUp(w, p.id)) return null;
  if (dark && w.rules.work && p.trait === 'hardy' && !p.worn) { const past = w.t % (24 * HOUR) - 12 * HOUR; if (past >= 0 && past < [500, 800, 1100][others.traits.level(w, p.id) - 1]) return null; } // up a little longer, if there is work to have
  if (dark && tends(w, p)) return null;
  if (dark ? awake >= RESTED || !w.rules.work : p.worn && awake >= TIRED) return toBed(w, p);
  return dark || w.rules.work || !isGrown(w, p) || !others.life.met(w) || (hourOf(w.t) === 6 && w.t % HOUR < 10) ? null : busy(w, p); // in the first moments of the morning they get up one after another
}

/* ---- every hour ---- */
const SIDES = [[-2, 0], [-2, 1], [2, 1], [-1, 2], [1, 2], [-2, -1], [2, -1], [-3, 0], [3, 0], [0, 2]] as const; // where a barrel stands beside a store
function hour(w: World, land: LandId): Effect[] {
  const out: Effect[] = []; const h = hourOf(w.t); const towns = townsIn(w, land); const s = sliceOf(w); const next: Slice = { ...s }; const count = new Map(towns.map((t) => [t.id, lives(w, t.id)])); const people = peopleIn(w, land);
  /* whose they are: what nobody has any more is the nearest neighbours' */
  for (const x of thingsOf(w, land)) {
    if (!x.kind.startsWith('homes/') || (x.town && (count.get(x.town) ?? 1) > 0)) continue; const own = x.town ? apart2(w.towns[x.town].at, x.at) : 196; let to: Town | null = null;
    for (const t of towns) if (count.get(t.id)! > 0 && apart2(t.at, x.at) <= Math.min(196, own) && (!to || apart2(t.at, x.at) < apart2(to.at, x.at))) to = t; if (to) out.push({ do: 'set', id: x.id, set: { town: to.id } });
  }
  if (h === 18) next.beds = give(w, land, towns, s); else next.beds = stillThere(w, s.beds);
  if (isDark(w.t)) for (const p of people) if (!p.by && !p.trip && !p.mask) { const x = p.plan?.steps[0]; if (x?.do === 'act' && x.act.kind === 'homes/build') out.push({ do: 'plan', who: p.id, plan: null }); } // in the dark they put their tools down, also when whoever steered them has left; what is begun of a piece stays begun
  if (h === 19) { const l = people.filter((p) => next.thirsty[p.id]); if (l.length) { next.thirsty = { ...next.thirsty }; for (const p of l) delete next.thirsty[p.id]; } }
  for (const t of towns) {
    const n = count.get(t.id)!; if (!n) continue; const barrels = thingsOf(w, land, 'homes/barrel').filter((x) => x.town === t.id);
    /* while there is still light to fetch some by, whoever is with them hears that the water will not go round */
    if (h === 16 && others.life.met(w) && t.since < dayOf(w.t) && people.some((p) => p.by && homeOf(p) === t.id)) { let has = 0; for (const x of barrels) has += x.holds?.water ?? 0; const all = people.filter((p) => homeOf(p) === t.id).length; if (has < all) out.push({ do: 'news', weight: 2, who: [], at: barrels[0]?.at ?? t.at, land, say: say(has ? 'homes/water-short' : 'homes/water-none', { town: t.name, n: has, all }) }); }
    /* a drink in the evening */
    if (h === 19 && others.life.met(w) && t.since < dayOf(w.t)) {
      const who = people.filter((p) => homeOf(p) === t.id && !still(w, p)); let k = 0; if (who.length) who.push(...who.splice(0, (dayOf(w.t) * 7) % who.length)); // another begins each evening, so that it is not always the same who find it empty
      for (const x of barrels) { const m = Math.min(x.holds?.water ?? 0, who.length - k); if (m > 0) { out.push({ do: 'goods', at: x.id, what: 'water', n: -m }); k += m; } }
      if (k < who.length) { next.dry = { ...next.dry }; for (const p of who.slice(k)) next.dry[p.id] = 1; }
    }
    if (barrels.length < 1 + Math.floor(n / BARREL)) { const at = barrelSpot(w, t); if (at !== null) out.push({ do: 'thing', kind: 'homes/barrel', land, at, more: { town: t.id, holds: {}, room: BARREL } }); }
    /* where the next house would go */
    const spot = s.spots[t.id]; const wants = bedless(w, t.id) > 0 && !sitesOf(w, land, t.id).length && others.life.met(w);
    if (!wants) { if (spot !== undefined) { next.spots = { ...next.spots }; delete next.spots[t.id]; } continue; }
    if (spot !== undefined && spot >= 0 && plot(w, land, spot, true) && !s.not.some(([l, x]) => l === land && apart2(x, spot) <= 9)) continue; if (spot === -1 && h !== 6) continue; // no room: looked at again each morning
    const to = spotFor(w, t); if (to !== spot) { next.spots = { ...next.spots, [t.id]: to }; if (to < 0) out.push({ do: 'news', weight: 1, who: [], at: t.at, land, say: say('homes/no-room', { town: t.name }) }); }
  }
  if (next.beds !== s.beds || next.dry !== s.dry || next.thirsty !== s.thirsty || next.spots !== s.spots) out.push({ do: 'slice', value: next }); return out;
}
/** Beside the store, and when all that is taken a little further. */
const BARRELS: readonly (readonly [number, number])[] = [...SIDES, ...AROUND.filter(([u, v]) => u * u + v * v <= 100 && (u + v) % 2 === 0)];
function barrelSpot(w: World, t: Town): Cell | null {
  const at = w.things[t.store]?.at ?? t.at; const all = thingsOf(w, t.land); for (const [du, dv] of BARRELS) { const u = (at % WIDE) + du; const c = at + dv * WIDE + du; if (u >= 0 && u < WIDE && openAt(w, t.land, c) && sideOf(w, t.land, c) === sideOf(w, t.land, at) && '.w'.includes(gridOf(w, t.land).ground[c]) && !all.some((x) => x.at === c || x.door === c)) return c; } return null;
}
/** Whoever is gone has no bed: looked at when there are other people than before. The same list when nobody in it is gone. */
const seen = new WeakSet<readonly Person[]>();
function stillThere(w: World, beds: Slice['beds']): Slice['beds'] { const all = peopleOf(w); if (seen.has(all)) return beds; seen.add(all); const l = Object.entries(beds); const up = l.filter(([i]) => w.people[i as PersonId]); return up.length === l.length ? beds : Object.fromEntries(up) as Slice['beds']; }
/** The beds of the evening: first whoever had one last night and it is still there; then children; then the worn; then by health, the lowest first; then by number. */
function give(w: World, land: LandId, towns: readonly Town[], s: Slice): Slice['beds'] {
  const now = new Map<PersonId, ThingId>(); const homes = new Map<TownId, Person[]>(); for (const p of peopleIn(w, land)) if (!p.trip) { const l = homes.get(homeOf(p)); if (l) l.push(p); else homes.set(homeOf(p), [p]); }
  for (const t of towns) {
    const who = homes.get(t.id); if (!who) continue; const free = new Map<ThingId, number>(); for (const x of thingsOf(w, land)) if (x.beds && x.town === t.id && others.river.dry(w, land, w.things[t.store]?.at ?? t.at, x.at)) free.set(x.id, x.beds); // a trunk may be gone again: nobody is sent through the river to bed
    const take = (p: Person, x: ThingId) => { now.set(p.id, x); free.set(x, free.get(x)! - 1); }; const rest: Person[] = [];
    for (const p of who) { const had = s.beds[p.id]; if (had && (free.get(had) ?? 0) > 0) take(p, had); else rest.push(p); }
    rest.sort((a, b) => Number(isGrown(w, a)) - Number(isGrown(w, b)) || Number(b.worn) - Number(a.worn) || a.health - b.health || num(a.id) - num(b.id));
    for (const p of rest) { const x = [...free].find(([, n]) => n > 0)?.[0]; if (!x) break; take(p, x); }
  }
  if (peopleIn(w, land).every((p) => s.beds[p.id] === now.get(p.id))) return s.beds; // most evenings
  const beds: Slice['beds'] = {}; for (const i of Object.keys(s.beds) as PersonId[]) if (w.people[i] && w.people[i].land !== land) beds[i] = s.beds[i]; for (const [i, x] of now) beds[i] = x; return beds;
}

export const part: Part = {
  name: 'homes', version: 1, text, things: { house: { label: 'House' }, site: { label: 'House being built' }, barrel: { label: 'Water barrel' } },
  offers: offersFor, fits: unfit, tasks: (w, t) => tasks(w, t), ready, done, entry, next, hour, dawn,
  tick(w) { if (seen.has(peopleOf(w))) return []; const s = sliceOf(w); const beds = stillThere(w, s.beds); return beds === s.beds ? [] : [{ do: 'slice', value: { ...s, beds } }]; },
  goal(w) {
    if (!w.lands.l0_0 || !others.life.met(w)) return null;
    const me = steered(w).find((p) => p.land === 'l0_0' && p.down === null); const go = (k: Kind, at: Cell, begun = true): Goal => ({ say: say(k), land: 'l0_0', at, ...(begun ? { now: 1 } : {}) });
    if (me?.load.water) { const l = thingsOf(w, 'l0_0', 'homes/barrel').filter((x) => x.town === homeOf(me) && loads(x.holds ?? {}) < (x.room ?? BARREL) && sideOf(w, 'l0_0', x.at) === sideOf(w, 'l0_0', placeOf(w, me))); if (l.length) return go('homes/to-barrel', l[0].at); }
    for (const t of townsIn(w, 'l0_0')) {
      const x = sitesOf(w, 'l0_0', t.id)[0]; const short = bedless(w, t.id) > 0; const begun = !!x && (built(x) > 0 || wood(x) > 0); if (!short && !begun) continue; const spot = sliceOf(w).spots[t.id] ?? -1; if (!x) return go('homes/roof', spot >= 0 ? spot : t.at, false); const front = x.door ?? x.at; // before it, so that nothing lies over what is being built
      if (wood(x)) return go('homes/go-on', front); const store = w.things[t.store]; return !me?.load.wood && store && wood(store) ? go('homes/from-store', store.at, begun) : go('homes/to-stack', front, begun);
    }
    return null;
  },
};
export const offers = { asleep: (w: World, who: PersonId): boolean => { const p = w.people[who]; const s = p?.plan?.steps; return !!s?.length && (s[0].do === 'sleep' || (s[0].do === 'act' && s[0].act.kind === 'homes/rested')); }, beds: bedsOf, bedless, bedBy: (w: World, who: PersonId): Thing | null => { const p = w.people[who]; return p ? bedFor(w, p) : null; } };

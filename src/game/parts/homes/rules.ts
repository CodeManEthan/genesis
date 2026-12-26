/* What stands somewhere and how it is put up, piece by piece; sleep and what it is worth; and water. Somebody steered says what and where, and whoever is near and free brings what it takes and builds. */
import {
  HIGH, HOUR, MEAL, NO_STORE, ROOM, SIZE, WIDE,
  type Act, type Cell, type Effect, type Goal, type Good, type Kind, type LandId, type Offer, type Part, type PartEntry, type Person, type PersonId, type Plan, type PlayerId, type Say, type Step, type Survey, type Task, type Thing, type ThingId, type Town, type TownId, type World, WORTH,
} from '../../types.ts';
import { apart2, borne, bears, bedded, cellsOf, cost, dayOf, feeds, fitsIn, gridOf, heartOf, hourOf, isDark, isGrown, lampsOf, loads, openAt, paceOf, partBy, peopleIn, peopleOf, placeOf, reach, sideOf, stand, steered, still, stock, storeBy, storesOf, tally, thingsOf, lateOf } from '../../core.ts';
import { BUILDS, KEEP, QUARTER, builtOf, isComing, isDown, isLine, perOf, piecesOf, type Built, type Plan0 } from '../../building.ts';
import { canHurt } from '../../closed.ts';
import { about, doorOf, wallsOf } from '../../land/house.ts';
import { goAnd, has, isCell, standBy } from '../../having.ts';
import { offers as others } from '../../offers.ts';
import { text } from './words.ts';
import { SAME, barred, dryWay, gatesOf, landOf, lineTo, lotOf, townBy, townsIn, treesAt, wet } from './place.ts';
import { arrived, cannotMove, moves, movesOf, signed, type Moving } from './move.ts';
import { atWork, canGo, checkPlan, closedBy, comesDown, downOf, lineOf, piecesIn, planEnd, planOn, planned, roomFor, withPiece } from './plan.ts';

/** `beds`: whose bed is whose. `dry`: who went without water last evening. `bad`: who of the hardy had a bad night last.
 * `moving`: who is on the way to the town they belong to now, and from where; left out while nobody is.
 * `thirsty`: who woke worn because of it; the page shows it until the next evening, and no rule asks. `drank`: who has been at the river today. */
interface Slice { beds: Record<PersonId, ThingId>; dry: Record<PersonId, 1>; thirsty: Record<PersonId, 1>; bad: Record<PersonId, 1>; drank: { day: number; who: Record<PersonId, 1> }; moving?: Moving }
const NEW: Slice = { beds: {}, dry: {}, thirsty: {}, bad: {}, drank: { day: 0, who: {} } };
const sliceOf = (w: World): Slice => ({ ...NEW, ...(w.slices.homes as Slice | undefined) }); const movingIn = (w: World): Moving | undefined => (w.slices.homes as Slice | undefined)?.moving; // asked by everybody who thinks of what to do next

const ELBOWS = 4; // how many have room at one site. Nobody is told a number
const FULL_NIGHT = 4 * HOUR; const TIRED = 22 * HOUR; const RESTED = 7 * HOUR; // sleep that counts; awake too long; awake long enough to sleep again
const CLOSE = 225; // 15 cells, squared: so far a better bed comes before the one at hand
const LIE_IN = 3300; // ticks of sleep by day
const NEAR_BED = 60_000; // hundredths of a tick: nobody walks further than an hour to a bed
const BARREL = 20; // loads in one, and people to one
const UNDER = 2; // who find room in a little shelter

const num = (id: string): number => Number(id.slice(1));
const homeOf = (p: Person): TownId => p.stays ?? p.town;
/** Its pieces that are in; of a mark to take something down, those that are out. */
const built = (x: Thing): number => Number(x.n.built ?? 0);
/** What is being put up at a mark, what of it lies there, and how many pieces it still takes. */
const planOf = (x: Thing): Plan0 => BUILDS[builtOf(x)];
const toGo = (x: Thing): number => piecesOf(x) - built(x);
/** So many pieces can be worked at now: with what lies there, or all of them where nothing is needed but work and no tree is in the way. */
const ready0 = (w: World, x: Thing): number => { if (isDown(x)) return toGo(x); if (downOf(w, x)) return 0; const b = planOf(x); return perOf(b) ? Math.floor((x.holds?.[b.of] ?? 0) / perOf(b)) : treesOn(w, x).length ? 0 : toGo(x); };
/** The trees that have to go before a road can be laid. A fence goes round them. */
const treesOn = (w: World, x: Thing): { id: number; at: Cell }[] => (isDown(x) || builtOf(x) !== 'road' ? [] : cellsOf(x).flatMap((at) => treesAt(w, x.land, at).map((id) => ({ id, at }))));
const WHATS = Object.keys(BUILDS) as Built[]; const isWhat = (x: unknown): x is Built => typeof x === 'string' && Object.hasOwn(BUILDS, x);
const say = (key: Say['key'], w?: Say['with']): Say => (w ? { key, with: w } : { key });
const burns = (w: World, x: Thing, since = 0): boolean => !!x.light && x.light.r >= 7 && !x.beds && (x.light.to < 0 || x.light.to > w.t - since);
const lives = (w: World, town: TownId): number => others.life.eats(w, town);
const bedsOf = (w: World, town: TownId): number => { let n = 0; const t = w.towns[town]; if (t) for (const x of thingsOf(w, t.land)) if (x.beds && x.town === town && others.river.dry(w, t.land, heartOf(w, t), x.at)) n += x.beds; return n; }; // one that is only reached through the water is no bed of theirs
const bedless = (w: World, town: TownId): number => Math.max(0, lives(w, town) - bedsOf(w, town));

/* ---- who lies where ---- */
/** The thing somebody sleeps at or is on the way to sleep at; null for the open; undefined when they are doing something else. */
function lies(p: Person): ThingId | null | undefined { for (const s of p.plan?.steps ?? []) if (s.do === 'sleep') return s.at; else if (s.do === 'act' && s.act.kind === 'homes/rested') return s.act.on as ThingId; return undefined; }
/** How many beds of each house are taken. In the evening a bed is kept for whoever it was given to. */
function taken(w: World, p: Person): Map<ThingId, number> {
  const { beds } = sliceOf(w); const h = hourOf(w.t); const kept = h >= 18 && h < 21; const own = beds[p.id]; if (!kept) { const m = new Map(tally(w, p.land, 'homes', lies)) as Map<ThingId, number>; const me = lies(p); if (me) m.set(me, (m.get(me) ?? 0) - 1); return m; } const m = new Map<ThingId, number>();
  for (const q of peopleIn(w, p.land)) { if (q === p) continue; let at = lies(q); if (at === undefined && kept && beds[q.id] !== own) at = beds[q.id]; if (at) m.set(at, (m.get(at) ?? 0) + 1); }
  return m;
}
/** Until the first two have met, whoever nobody steers stays in the half they began in, and lies over 1.6 cells from the line between where there is room: they would meet by accident. */
function half(w: World, p: Person, clear = false): (at: Cell) => boolean { const own = p.by ? null : others.life.starts(w, p.id); return (at) => { if (!own) return true; const d = apart2(at, own[1]) - apart2(at, own[0]); return d > 0 && (!clear || d * d > 11 * apart2(own[0], own[1])); }; }
/** Before the first two have met, neither lies down where the other is nearer. Whoever has been found by then lies where they like. */
function mine(w: World, p: Person, at: Cell): boolean {
  if (others.life.met(w) || !others.life.starts(w, p.id)) return true; if (!half(w, p)(at)) return false; const d = apart2(at, placeOf(w, p)); return !peopleOf(w, p.town).some((q) => q !== p && others.life.starts(w, q.id) !== null && q.land === p.land && apart2(at, placeOf(w, q)) <= d);
}
const GUEST = 400; // 20 cells
/** Their own bed if it is free and near, else the nearest other one that is, of any town or none. */
function bedFor(w: World, p: Person): Thing | null {
  const c = placeOf(w, p); const own = sliceOf(w).beds[p.id]; const x0 = own ? w.things[own] : undefined; const guest = others.trade.isGuest(w, p); // on a trip they sleep where the cart stands, and do not walk home to their bed
  if (x0?.beds && x0.land === p.land && !(guest && apart2(x0.at, c) > GUEST)) { const n = (tally(w, p.land, 'homes', lies).get(own!) ?? 0) - (lies(p) === own ? 1 : 0); if (n < x0.beds && mine(w, p, x0.at) && (!isDark(w.t) || others.river.dry(w, p.land, c, x0.at)) && cost(w, p.land, c, x0.at) <= NEAR_BED) return x0; } // most have one, and are done here
  const houses = lampsOf(w, p.land); let full: Map<ThingId, number> | null = null; const side = sideOf(w, p.land, c); const town = homeOf(p); const l: { x: Thing; k: number }[] = [];
  for (const x of houses) if (x.beds && !(guest && apart2(x.at, c) > GUEST) && x.beds > ((full ??= taken(w, p)).get(x.id) ?? 0) && (sideOf(w, p.land, x.at) === side || (x.id === own && (!isDark(w.t) || others.river.dry(w, p.land, c, x.at)))) && mine(w, p, x.at)) l.push({ x, k: (x.id === own ? 0 : x.town === town ? 1 : 2) * 1e6 + apart2(x.at, c) }); // theirs, then their town's, then the others, each the nearest first
  for (let n = 0; n < 6 && l.length; n++) { let i = 0; for (let j = 1; j < l.length; j++) if (l[j].k < l[i].k || (l[j].k === l[i].k && num(l[j].x.id) < num(l[i].x.id))) i = j; const { x } = l[i]; if (cost(w, p.land, c, x.at) <= NEAR_BED) return x; l[i] = l[l.length - 1]; l.pop(); } return null;
}
/** A little shelter with room, the nearest one they can get to dry. */
function shelterFor(w: World, p: Person): Thing | null {
  const all = thingsOf(w, p.land, 'homes/shelter'); if (!all.length) return null; const c = placeOf(w, p); const side = sideOf(w, p.land, c); const there = tally(w, p.land, 'homes', lies); const me = lies(p);
  const l = all.filter((x) => (there.get(x.id) ?? 0) - (me === x.id ? 1 : 0) < UNDER && sideOf(w, p.land, x.at) === side && mine(w, p, x.at)).sort((a, b) => apart2(a.at, c) - apart2(b.at, c) || num(a.id) - num(b.id)); for (const x of l.slice(0, 4)) if (cost(w, p.land, c, x.at) <= NEAR_BED) return x; return null;
}
/** Its two places, side by side: the one nobody else lies on or is on the way to. */
function under(w: World, p: Person, x: Thing): Cell {
  const got = new Set<Cell>(); for (const q of peopleIn(w, p.land)) if (q !== p && lies(q) === x.id) { const s = q.plan!.steps.find((y) => y.do === 'go'); got.add(s?.do === 'go' ? s.to : placeOf(w, q)); }
  return stand(w, p.land, got.has(x.at) && !got.has(x.at + 1) && openAt(w, p.land, x.at + 1) ? x.at + 1 : x.at);
}
const RING = [[2, 0], [-2, 0], [2, 2], [-2, 2], [0, 3], [2, -2], [-2, -2], [0, -3]] as const;
/** A place for each round a fire, by their number, or the next one on where nothing stands. */
function beside(w: World, p: Person, at: Cell): Cell {
  const all = thingsOf(w, p.land).filter((x) => x.at !== at && apart2(x.at, at) <= 36 && !x.kind.startsWith('hands/'));
  for (const own of [half(w, p, true), half(w, p)]) for (let k = 0; k < 8; k++) { const [du, dv] = RING[(num(p.id) + k) % 8]; const u = (at % WIDE) + du; const v = Math.floor(at / WIDE) + dv; const c = v * WIDE + u; if (u >= 0 && u < WIDE && v >= 0 && v < HIGH && openAt(w, p.land, c) && own(c) && sideOf(w, p.land, c) === sideOf(w, p.land, at) && !all.some((x) => apart2(x.at, c) <= (x.kind === 'life/store' ? 5 : 3))) return c; }
  return stand(w, p.land, at);
}
/** The fire they would go to: the one by their store, else the nearest to where they are. */
function fireFor(w: World, p: Person): Thing | null {
  const c = placeOf(w, p); const s = w.things[others.life.storeOf(w, p.id)]; const side = sideOf(w, p.land, c);
  for (const from of s && s.land === p.land && sideOf(w, p.land, s.at) === side ? [s.at, c] : [c]) { const x = others.night.fireBy(w, p.land, from); if (x && x.land === p.land && sideOf(w, p.land, x.at) === side && mine(w, p, x.at) && cost(w, p.land, c, x.at) <= NEAR_BED) return x; }
  return null;
}
/** The hour before dark: whoever is steered can go to bed then, and sleeps once it is dark. */
const evening = (t: number): boolean => isDark(t) || hourOf(t) === 18;
/** Lying down: by night until morning, by day for a good while. */
const sleeps = (w: World, p: Person, at: Thing | null): Step[] => (isDark(w.t) || !at ? [{ do: 'sleep', at: at?.id ?? null }] : p.by && evening(w.t) ? [{ do: 'wait', ticks: HOUR - (w.t % HOUR) }, { do: 'sleep', at: at.id }] : [{ do: 'act', act: { kind: 'homes/rested', on: at.id, need: Math.max(1, Math.floor((LIE_IN * paceOf(w, p, 'work', true)) / 100)), own: 1, data: dayOf(w.t) * 1_000_000 + num(at.id) } }]); // as long for everybody, however slowly they work; what was slept at one place, or yesterday, does not count at another
/** Whoever comes home after the meal to a bed too far from any food to eat there goes by the nearest store that has some first, and stays until the hour is full: then they are given their meal. */
function supper(w: World, p: Person, bed: Cell): Step[] {
  if (p.by || hourOf(w.t) < 19 || p.ate >= dayOf(w.t)) return []; const c = placeOf(w, p); const l = storesOf(w, homeOf(p)).filter((x) => x.land === p.land && feeds(x.holds ?? {}) > 0); if (l.some((x) => apart2(bed, x.at) <= 196)) return [];
  let s: Thing | null = null; for (const x of l) if (cost(w, p.land, c, x.at) <= NEAR_BED && (!s || cost(w, p.land, c, x.at) < cost(w, p.land, c, s.at))) s = x; if (!s) return [];
  return [{ do: 'go', to: beside(w, p, s.at) }, { do: 'wait', ticks: HOUR }];
}
const asleepAt = (day: boolean, x: Thing | null): Kind => (day ? 'homes/rested' : !x ? 'homes/out' : x.beds ? 'homes/sleep' : x.kind === 'homes/shelter' ? 'homes/sheltered' : 'homes/by-fire');
function toBed(w: World, p: Person, to0?: Thing): Plan | null {
  const c = placeOf(w, p); const day = !(p.by ? evening(w.t) : isDark(w.t)); const x = to0 ?? bedFor(w, p) ?? shelterFor(w, p) ?? fireFor(w, p); if (day && !x) return null;
  let to = c; if (x) to = x.beds ? stand(w, p.land, x.at) : x.kind === 'homes/shelter' ? under(w, p, x) : beside(w, p, x.at); else { const s = w.things[others.life.storeOf(w, p.id)]; if (s && s.land === p.land && sideOf(w, p.land, s.at) === sideOf(w, p.land, c) && cost(w, p.land, c, s.at) <= NEAR_BED) to = beside(w, p, s.at); else to = bedded(w, p.land, c); }
  return { from: 'homes', why: say(asleepAt(day, x)), steps: [...(p.pulls ? [{ do: 'unhitch' } as const] : []), ...(day || !x?.beds ? [] : supper(w, p, to)), ...(to === c ? [] : [{ do: 'go', to } as const]), ...sleeps(w, p, x)], gone: 0, start: c };
}

/** So many find room there. */
const roof = (x: Thing): number => x.beds ?? (x.kind === 'homes/shelter' ? UNDER : 0);
/** Can somebody go and sleep at this one now, wherever they are? A house, a shelter or a fire. */
function canLie(w: World, p: Person, x: Thing): boolean { return p.down === null && x.land === p.land && evening(w.t) && w.t - p.woke >= RESTED && !offers.asleep(w, p.id) && (roof(x) ? roof(x) > (taken(w, p).get(x.id) ?? 0) : burns(w, x)) && sideOf(w, p.land, x.at) === sideOf(w, p.land, placeOf(w, p)) && mine(w, p, x.at) && cost(w, p.land, placeOf(w, p), x.at) <= NEAR_BED; }

/* ---- what sleep is worth ---- */
/** The table: worn or not, and health. */
function night(w: World, p: Person, at: ThingId | null): { worn: boolean; health: number } {
  const x = at ? w.things[at] : null; if (x && x.land === p.land && x.beds) return { worn: false, health: 2 };
  if (x && x.land === p.land && x.kind === 'homes/shelter') return { worn: false, health: 1 }; // as good as a fire that burns until morning
  const trip = p.trip ? others.trips.slept(w, p.id) : null; if (trip) return trip;
  if (x && x.land === p.land && burns(w, x, HOUR)) return { worn: false, health: 1 }; if (x && x.land === p.land && x.light) return { worn: true, health: 0 };
  return { worn: true, health: -chill(w, p) };
}
/** What a night on the bare ground takes: nothing while the game is closed, but where an area threatens. */
const chill = (w: World, p: Person): number => (p.trait === 'hardy' && others.traits.level(w, p.id) >= 10 ? 0 : canHurt(w, p) ? 1 : 0);
const health = (p: Person, n: number): Effect[] => (n > 0 && p.hunger === 0 && p.health < 10 ? [{ do: 'heal', who: p.id, n, how: say('homes/mended') }] : n < 0 ? [{ do: 'hurt', who: p.id, n: -n, how: say('homes/cold-night') }] : []);
function dawn(w: World, land: LandId): Effect[] {
  const out: Effect[] = []; const s = sliceOf(w); let { dry, thirsty, bad } = s; let news = false; const own = (): void => { if (!news) { dry = { ...dry }; thirsty = { ...thirsty }; bad = { ...bad }; news = true; } }; /* copied only when something in them is new */ const several = peopleIn(w, land).filter((p) => dry[p.id]).length > 1;
  for (const p of peopleIn(w, land)) {
    if (still(w, p)) continue; const parched = !!dry[p.id]; if (parched) { own(); delete dry[p.id]; thirsty[p.id] = 1; } if (p.down !== null) continue;
    const step = p.plan?.steps[0]; let { woke, worn } = p; let n = 0; const slept = step?.do === 'sleep' && !p.mask && p.plan!.gone >= FULL_NIGHT * 100;
    if (slept) {
      const r = night(w, p, step.at); woke = w.t; worn = r.worn; n = r.health; const tough = p.trait === 'hardy' && others.traits.level(w, p.id) >= 5;
      if (worn && tough && !bad[p.id]) { own(); bad[p.id] = 1; worn = false; } else if (!worn && bad[p.id]) { own(); delete bad[p.id]; }
    }
    if (w.t - woke >= TIRED || parched) worn = true;
    if (worn && p.by) { const x = step?.do === 'sleep' && step.at ? w.things[step.at] : null; const why: Kind = parched ? (several ? 'homes/woke-dry-all' : 'homes/woke-dry') : !slept ? 'homes/woke-up' : x ? 'homes/woke-cold' : 'homes/woke-out'; out.push({ do: 'news', weight: 2, who: [p.id], at: placeOf(w, p), land, say: say(why, { name: p.name }) }); }
    if (woke !== p.woke || worn !== p.worn) out.push({ do: 'person', who: p.id, set: { woke, worn } }); if (n) out.push(...health(p, n));
  }
  for (const l of [dry, thirsty, bad]) for (const i in l) if (!w.people[i as PersonId]) { own(); for (const x of [dry, thirsty, bad]) delete x[i as PersonId]; }
  if (news) out.push({ do: 'slice', value: { ...s, dry, thirsty, bad } satisfies Slice }); return out;
}

/* ---- where something may stand: see `place.ts` ---- */
/** Whose something is that stands there: theirs, else the builder's camp's; nobody's in a land where they have none. */
const whose = (w: World, p: Person, c: Cell): TownId | null => { const t = townBy(w, p.land, c); if (t) return t.id; const own = homeOf(p); return w.towns[own]?.land === p.land ? own : null; };
/** Who puts it up: the same, but where nobody lives yet the camp of whoever marked it. */
const forWhom = (w: World, p: Person, c: Cell): TownId | null => { const t = townBy(w, p.land, c); return t && lives(w, t.id) > 0 ? t.id : w.towns[homeOf(p)]?.land === p.land ? homeOf(p) : null; };

/* ---- the site ---- */
/** Who is at it or on the way to it. */
const builders = (w: World, x: Thing, but?: Person): Person[] => peopleIn(w, x.land).filter((q) => q !== but && !!q.plan?.steps.some((s) => s.do === 'act' && s.act.kind === 'homes/build' && s.act.on === x.id));
/** There is nothing left to do at it. Whoever is steered notices when `ready` says so. */
/** What somebody builds at and by which slot, for whoever counts them. */
const buildsAt = (p: Person): string | undefined => { if (p.plan) for (const s of p.plan.steps) if (s.do === 'act' && s.act.kind === 'homes/build') return `${s.act.on}|${p.plan.slot ?? ''}`; return undefined; };
const downTools = (w: World, x: Thing, but: Person): Effect[] => builders(w, x, but).filter((q) => !q.by).map((q) => ({ do: 'plan', who: q.id, plan: null }) as const);
const piece = (x: Thing): Act => ({ kind: 'homes/build', on: x.id, need: isDown(x) ? Math.ceil(planOf(x).piece / QUARTER) : planOf(x).piece, trade: 'builder' });
/** Where four stand to it: two in front, where they are seen, and one at each side, two cells apart. */
const ELBOW = [[1, 2], [-2, 0], [2, 0], [-1, 2]] as const;
const HAND = 11; // 3.4 cells, squared
const ROUND = 32; // whoever stands anywhere beside a house that is being built: they take the last steps by themselves
const reachable = (w: World, land: LandId, a: Cell, b: Cell, d: number): boolean => apart2(a, b) <= d && sideOf(w, land, a) === sideOf(w, land, b);

/* ---- what can be done from here ---- */
const water = (w: World, p: Person): number => Math.floor(bears(w, p, 'water') / 2); // a load fills both arms
function offersFor(w: World, p: Person): Offer[] {
  if (p.down !== null) return []; const land = p.land; const c = placeOf(w, p); const out: Offer[] = []; const by = thingsOf(w, land).filter((x) => reachable(w, land, partBy(w, x, c), c, x.kind === 'homes/site' && x.shut ? ROUND : HAND)); const cart = p.pulls ? w.things[p.pulls] : null;
  const give = (k: Kind, on: Act['on'], d: unknown, rank: number, s: Say = say(k), more: Partial<Offer> = {}): void => { out.push({ act: { kind: k, on, need: 0 }, say: s, give: { k, d }, ...more, rank }); };
  /* to bed */
  const dark = evening(w.t); if (!offers.asleep(w, p.id) && (dark ? w.t - p.woke >= RESTED || (p.worn && !isDark(w.t)) : p.worn)) {
    const full = taken(w, p); const best = (x: Thing): number => (x.beds ? 2 : roof(x) ? 1 : 0);
    const near = thingsOf(w, land).filter((x) => reachable(w, land, x.at, c, x.beds ? 16 : 9) && (roof(x) ? roof(x) > (full.get(x.id) ?? 0) : burns(w, x) && bedded(w, land, c) === c)).sort((a, b) => best(b) - best(a) || apart2(a.at, c) - apart2(b.at, c) || num(a.id) - num(b.id))[0];
    const left = dawnAfter(w.t); const late = dark && left - w.t < FULL_NIGHT + 60; const cold = chill(w, p); /* what it is worth, or takes, is said before it is chosen */ const wild = others.wolves.roam(w, land) && sideOf(w, land, c) === 'f' ? '-wolves' : '';
    const deep = dark && (hourOf(w.t) >= 20 || hourOf(w.t) < 6); // by then it is the first thing to do
    /* a bed in a house, then a shelter, then a fire: a better one a little further off comes before what is right here, one far off or over the river after it */ const there0 = !dark || late ? null : bedFor(w, p) ?? shelterFor(w, p) ?? fireFor(w, p); const there = there0 && (!near || best(there0) > best(near)) ? there0 : null; const close = !!there && reachable(w, land, there.at, c, CLOSE);
    const further = (): void => { if (there) give('homes/lie', there.id, { at: there.id }, near && close ? (deep ? 1 : 4) : deep ? 3 : 6, say(there.beds ? 'homes/to-bed' : roof(there) ? 'homes/to-shelter' : 'homes/to-fire'), { is: 'sleep' }); }; if (close) further();
    if (near) give('homes/lie', near.id, { at: near.id }, there && close ? (deep ? 3 : 6) : deep ? 1 : 4, say(!dark ? (near.beds ? 'homes/nap' : roof(near) ? 'homes/nap-shelter' : 'homes/nap-fire') : late ? 'homes/lie-late' : near.beds ? 'homes/lie' : roof(near) ? 'homes/lie-shelter' : !others.night.lasts(w, p.id, near) ? `homes/lie-low${wild}` : 'homes/lie-fire'), { is: 'sleep' }); if (!close) further();
    if (!near && isDark(w.t) && bedded(w, land, c) === c) give('homes/lie', c, { at: null }, 8, late ? say('homes/lie-bare') : cold ? say(`homes/lie-out${wild}`, { n: cold + Number(p.trait === 'adventurous') }) : say('homes/lie-bare'), !late && cold ? { hurts: 1 } : {}); // not on a trunk over the river
    const o = out[out.length - 1]; if (!near && o?.act.on === c && others.wolves.after(w, p.id)) { o.whyNot = say('homes/growl'); o.rank = 9; } // they would bite whoever lies there
  }
  /* water */
  const at0 = (kinds: readonly Kind[]): Thing | undefined => by.find((x) => kinds.includes(x.kind) && apart2(x.at, c) <= 5); const river = wet(gridOf(w, land).ground, c) || by.some((x) => x.kind === 'jobs/well' && apart2(x.at, c) <= 4);
  if (p.load.water || cart?.holds?.water) for (const x of by) if (x.kind === 'homes/barrel' && apart2(x.at, c) <= 5 && fitsIn(x, 'water') > 0) give('homes/pour', x.id, { at: x.id }, 1, say('homes/pour'), { is: 'put', uses: 'water' });
  if (river && !borne(p.load) && water(w, p) > 0 && barrelsOf(w, homeOf(p)).length) out.push({ act: { kind: 'homes/draw', on: c, need: 60, own: 1 }, say: say('homes/draw'), rank: 6 });
  if (river && !drunk(w, p) && !barrelsOf(w, homeOf(p)).length) out.push({ act: { kind: 'homes/drink', on: c, need: 40, own: 1 }, say: say('homes/drink'), rank: 4 });
  /* what is being put up */
  for (const x of by) {
    if (x.kind !== 'homes/site' || (apart2(partBy(w, x, c), c) > HAND && standBy(w, p, x.at, false, HAND) === null)) continue; const { of } = planOf(x); if ((p.load[of] ?? 0) + (cart?.holds?.[of] ?? 0) && fitsIn(x, of) > 0 && !downOf(w, x)) give('homes/stack', x.id, { at: x.id }, 2, say('homes/stack', { what: of }), { is: 'put', uses: of });
    if (!isGrown(w, p) || downOf(w, x)) continue; /* what comes down is not built on: its other mark says so */ const here = ready0(w, x); const why = !here ? (perOf(planOf(x)) ? say('homes/needs-first', { what: of }) : say('homes/trees-first')) : builders(w, x, p).length >= ELBOWS ? say('homes/elbows') : null;
    out.push({ act: piece(x), say: say(`homes/${isDown(x) ? 'down' : 'build'}-${builtOf(x)}`), ...(why ? { whyNot: why } : {}), give: { k: 'homes/build', d: { at: x.id } }, rank: !here || !why ? 2 : 7 }); /* what it lacks is said beside the site, before any tree is cut */
    if (!built(x)) out.push({ act: { kind: 'homes/clear', on: x.id, need: 20 }, say: say(isDown(x) ? 'homes/keep' : 'homes/clear'), rank: LAST });
  }
  if (isGrown(w, p)) {
    const no = p.pulls ? { key: 'hands/let-go' } as const : null; const rough = others.jobs.makes(w, p.id, 'homes/build') === 'rough';
    WHATS.forEach((what, i) => { const { of, n, plan } = BUILDS[what]; if (!plan) out.push({ act: { kind: 'homes/mark', on: c, need: 20, own: 1, data: i }, say: say(`homes/mark-${what}${rough && (what === 'house' || what === 'cart') ? '-rough' : ''}`), cost: { [of]: n }, make: 'spot', give: { k: 'homes/mark', d: { what } }, ...(no ? { whyNot: no } : {}), rank: no ? 9 : 8 }); });
    const old = by.filter((x) => AWAY.includes(x.kind) && apart2(x.at, c) <= 5 && (x.kind !== 'life/store' || x.n.basket)).sort((a, b) => apart2(a.at, c) - apart2(b.at, c))[0]; if (old) give('homes/take-away', old.id, { at: old.id }, LAST, say(`homes/away-${old.kind === 'life/store' ? 'basket' : old.kind.slice(6)}`));
    const sign = by.find((x) => apart2(x.at, c) <= 5 && x.town && x.town !== p.town && !x.trip && w.towns[x.town]?.land === land && (x.kind === 'homes/sign' || (x.kind === 'life/store' && !thingsOf(w, land, 'homes/sign').some((y) => y.town === x.town)))); if (sign && !p.trip) give('homes/live', sign.id, { at: sign.id }, 9);
  }
  return out;
}
const LAST = 40; // never among the first buttons: only behind More
/** What somebody steered can take away again. */
const AWAY: readonly Kind[] = ['life/store', 'homes/shelter', 'homes/sign', 'homes/barrel', 'homes/forge'];
/** Why it cannot stand there, or null. */
function unfit(w: World, p: Person, k: Kind, at: Cell, d?: unknown): Say | null {
  const what = (d as { what?: unknown } | null | undefined)?.what ?? 'house'; if (k !== 'homes/mark' || !isCell(at) || !isWhat(what)) return say('homes/no-open');
  const no = barred(w, p.land, at, what); return no ? say(`homes/no-${no}`) : standBy(w, p, at, true, HAND) === null ? say('homes/no-way') : null;
}
const dawnAfter = (t: number): number => { let to = t - (t % HOUR) + HOUR; while (hourOf(to) !== 6) to += HOUR; return to; };

/* ---- the work is done ---- */
const siteAt = (w: World, p: Person, act: Act): Thing | null => { const x = typeof act.on === 'string' ? w.things[act.on] : null; return x?.kind === 'homes/site' && x.land === p.land && reachable(w, p.land, partBy(w, x, placeOf(w, p)), placeOf(w, p), HAND) ? x : null; };
/** Whoever stands where a fence shuts now is a step beside it. */
const stepOff = (w: World, land: LandId, shut: readonly Cell[]): Effect[] => peopleIn(w, land).flatMap((q) => { const c = placeOf(w, q); if (!shut.includes(c)) return []; let to: Cell | null = null; for (let dv = -3; dv <= 3; dv++) for (let du = -3; du <= 3; du++) { const x = c + dv * WIDE + du; if (x >= 0 && x < WIDE * HIGH && Math.abs((x % WIDE) - (c % WIDE)) <= 3 && openAt(w, land, x) && !shut.includes(x) && (to === null || apart2(x, c) < apart2(to, c))) to = x; } return to === null ? [] : [{ do: 'move', who: q.id, land, at: to } as const]; });
/** What stands there once the last piece is in, and whose it is. */
function stands(w: World, p: Person, x: Thing): Effect[] {
  const what = builtOf(x); const b = BUILDS[what]; const { land, at } = x; const id: ThingId = `x${w.next}`; const by = townBy(w, land, at); const own = whose(w, p, at); const t = own ? w.towns[own] : undefined; const rough = others.jobs.makes(w, p.id, 'homes/build') === 'rough';
  const thing = (more: Partial<Thing>): Effect => ({ do: 'thing', kind: b.kind, land, at, more: { town: own, ...more } }); const news = (key: Kind, weight: 1 | 2, w0?: Say['with']): Effect => ({ do: 'news', weight, who: [p.id], at, land, say: say(key, w0) });
  const early = t?.name ? 1 : 2; // in a camp whatever is finished is said for a moment, in a town there would be no end to it
  switch (what) {
    case 'house': return [thing({ beds: rough ? 2 : 3, light: { r: 3, to: -1 }, n: { grade: rough ? 'rough' : 'sound' }, shut: wallsOf(at), door: doorOf(at) }), !t ? news('homes/up-alone', 2) : t.name ? news('homes/up', 2, { town: t.name }) : news('homes/up-camp', 2)];
    case 'basket': case 'store': { const S = t && w.things[t.store]; const first = !!t && t.land === land && (!S || (!b.basket && !!S.n.basket)); return [thing({ holds: {}, room: b.room, n: b.basket ? { basket: 1 } : {} }), ...(first ? [{ do: 'town', id: t!.id, set: { store: id } } satisfies Effect] : []), news(`homes/up-${what}`, early)]; }
    case 'cart': return [thing({ room: rough ? ROOM.rough : ROOM.cart, n: rough ? { grade: 'rough' } : {}, pull: 1, puller: null, holds: {} }), news('homes/up-cart', early)];
    case 'barrel': return [thing({ holds: {}, room: BARREL * SIZE.water }), news('homes/up-barrel', early)];
    case 'shelter': return [thing({}), news('homes/up-shelter', early)];
    case 'forge': return [thing({ holds: {}, room: b.room }), news('homes/up-forge', early)];
    case 'fire': return [others.hands.fire(w, land, at, own, p.id), news('homes/up-fire', early)]; // a fire like any that is lit by hand
    case 'road': case 'stone': case 'fence': { const cells = cellsOf(x); const n = { cells: String(x.n.cells), line: Number(x.n.line ?? num(x.id)) }; const gates = gatesOf(x); /* it becomes a way, or shuts, once, when all of the stretch is done */ const whole = !thingsOf(w, land, 'homes/site').some((y) => y !== x && !isDown(y) && y.n.line === x.n.line);
      return [thing(what === 'fence' ? { shut: cells.filter((c) => !gates.includes(c)), ...(gates.length ? { bars: [...gates] } : {}), n: { ...n, ...(gates.length ? { gates: gates.join() } : {}) } } : { way: { cells: [...cells], pace: b.pace!, cart: 1, beast: 0 }, n: { ...n, ...(what === 'stone' ? { stone: 1 } : {}) } }), ...(what === 'fence' ? stepOff(w, land, cells.filter((c) => !gates.includes(c))) : []), ...(whole ? [news(`homes/up-${what}`, early)] : [])]; }
    case 'sign': return by ? [thing({ town: by.id }), by.name ? news('homes/up-sign-of', 1, { town: by.name }) : news('homes/up-sign', 2)] : [{ do: 'found', name: '', land, at, store: NO_STORE }, thing({ town: `t${w.next}` }), news('homes/up-sign', 2)]; // far from every other one another town begins here
  }
}
function done(w: World, p: Person, act: Act): Effect[] {
  const land = p.land; const c = placeOf(w, p);
  switch (act.kind) {
    case 'homes/packed': { const s = sliceOf(w); const m = s.moving?.[p.id]; return m && !m.packed ? [{ do: 'slice', value: { ...s, moving: { ...s.moving, [p.id]: { ...m, packed: 1 } } } satisfies Slice }] : []; }
    case 'homes/settled': { const s = sliceOf(w); if (!s.moving?.[p.id]) return []; const { [p.id]: _, ...rest } = s.moving; void _; const { moving: __, ...all } = s; void __; const t = w.towns[p.town]; return [{ do: 'slice', value: (Object.keys(rest).length ? { ...all, moving: rest } : all) satisfies Slice }, { do: 'news', weight: 1, who: [p.id], at: c, land, say: t.name ? say('homes/moved-to', { name: p.name, town: t.name }) : say('homes/moved', { name: p.name }) }]; }
    case 'homes/mark': {
      const at = act.on as Cell; const what = WHATS[act.data ?? -1]; if (!what || !isCell(at) || !reachable(w, land, at, c, HAND) || barred(w, land, at, what)) return []; const b = BUILDS[what]; // or somebody was quicker
      return [{ do: 'thing', kind: 'homes/site', land, at, more: { town: forWhom(w, p, at), holds: {}, room: roomFor(what, b.n), n: { what, built: 0 }, ...(b.walls ? { shut: wallsOf(at), door: doorOf(at) } : {}) } }]; // nobody walks through the walls to be, so nothing is ever shut in
    }
    case 'homes/build': {
      const x = siteAt(w, p, act); if (!x || !ready0(w, x)) return []; const b = planOf(x); const n = built(x) + 1; const all = piecesOf(x);
      if (isDown(x)) { if (n < all) return [{ do: 'set', id: x.id, set: { n: { built: n } } }]; const old = Object.hasOwn(w.things, String(x.n.down)) ? w.things[x.n.down as ThingId] : null; return [...(old ? comesDown(w, old, all, Number(x.n.before ?? 0)) : [{ do: 'gone', id: x.id } as const]), ...downTools(w, x, p)]; } // until its last piece is out it is what it was
      const wear = has(p, 'mallet') ? others.hands.wears(w, p, 'mallet') : []; const then: Effect[] = n < all ? [{ do: 'set', id: x.id, set: { room: roomFor(builtOf(x), all - n), n: { built: n } } }] : [{ do: 'gone', id: x.id }, ...stands(w, p, x), ...downTools(w, x, p)]; return [...(perOf(b) ? [{ do: 'pay', at: x.id, cost: { [b.of]: perOf(b) }, then } satisfies Effect] : then), ...wear];
    }
    case 'homes/take-away': {
      const x = typeof act.on === 'string' ? w.things[act.on] : null; if (!x || !AWAY.includes(x.kind) || (x.kind === 'life/store' && !x.n.basket) || x.land !== land || !reachable(w, land, x.at, c, HAND)) return []; return comesDown(w, x, piecesIn(x));
    }
    case 'homes/drink': { if (!wet(gridOf(w, land).ground, c) && !thingsOf(w, land, 'jobs/well').some((x) => apart2(x.at, c) <= 4)) return []; const s = sliceOf(w); const day = dayOf(w.t); const dry = { ...s.dry }; delete dry[p.id]; return [{ do: 'slice', value: { ...s, dry, drank: { day, who: { ...(s.drank.day === day ? s.drank.who : {}), [p.id]: 1 } } } satisfies Slice }]; }
    case 'homes/draw': { const n = water(w, p); return n > 0 && !borne(p.load) ? [{ do: 'goods', at: p.id, what: 'water', n }] : []; }
    case 'homes/clear': { const x = siteAt(w, p, act); return x && !built(x) ? lineOf(w, x).filter((y) => y.kind === 'homes/site' && !built(y) && isDown(y) === isDown(x)).flatMap((y) => [{ do: 'gone', id: y.id } as const, ...downTools(w, y, p)]) : []; }
    case 'homes/rested': { const x = w.things[act.on as ThingId]; if (!x || !reachable(w, land, x.at, c, HAND)) return []; const r = night(w, p, x.id); return [{ do: 'person', who: p.id, set: { woke: w.t, worn: r.worn } }, ...health(p, Math.max(0, r.health))]; }
  }
  return [];
}
const ready = (w: World, p: Person, act: Act): boolean => { if (act.kind !== 'homes/build') return true; const x = siteAt(w, p, act); return !!x && ready0(w, x) > 0; };

/** The last steps to a mark, when it is not in reach of the hands yet. */
const upTo = (w: World, p: Person, x: Thing): Step[] => { const c = placeOf(w, p); if (apart2(partBy(w, x, c), c) <= HAND) return []; const to = standBy(w, p, x.at, false, HAND); return to === null || to === c ? [] : [{ do: 'go', to }]; };
/** Why it takes long, whoever builds: what `paceOf` takes off, and that nobody helps. */
function slow(w: World, who: PersonId): Say[] {
  const p = w.people[who]; const s = p?.plan?.steps[0]; const x = s?.do === 'act' && s.act.kind === 'homes/build' ? w.things[s.act.on as ThingId] : null; if (!p || !x) return [];
  return [...(isDark(w.t) ? [say('homes/slow-dark')] : []), ...(p.worn || p.health <= 6 ? [say('homes/slow-tired')] : []), ...(builders(w, x).length < 2 ? [say('homes/slow-alone')] : [])];
}

/* ---- what a button sends ---- */
/** Told to live in another town, by whoever plays and from wherever they are. They belong there from now on; the bed they had is somebody else's. */
function movesTo(w: World, e: PartEntry & { by: string }): Effect[] {
  const d = e.d as { who?: unknown; town?: unknown } | null; if (!d || typeof d !== 'object' || typeof d.who !== 'string' || !Object.hasOwn(w.people, d.who) || typeof d.town !== 'string' || !Object.hasOwn(w.towns, d.town)) return []; const p = w.people[d.who as PersonId]; const t = w.towns[d.town as TownId];
  if (t.id === p.town || t.land !== p.land || !isGrown(w, p) || !signed(w, t) || cannotMove(w, p, t)) return []; const s = sliceOf(w); const beds = { ...s.beds }; delete beds[p.id]; const moving = { ...s.moving, [p.id]: { from: p.town } };
  const steered = !!p.by; if (steered && p.by !== e.by) return []; const plan = steered ? moves({ ...w, people: { ...w.people, [p.id]: { ...p, town: t.id, stays: null } } }, { ...p, town: t.id, stays: null }, moving) : null;
  return [{ do: 'live', who: p.id, town: t.id }, ...(p.stays ? [{ do: 'stay', who: p.id, town: null } satisfies Effect] : []), { do: 'slice', value: { ...s, beds, moving } satisfies Slice }, ...(steered && !plan ? [] : [{ do: 'plan', who: p.id, plan } satisfies Effect])];
}
function entry(w: World, e: PartEntry & { by: string }): Effect[] {
  if (e.k === 'homes/move') return movesTo(w, e);
  if (e.k === 'homes/plan') return planned(w, e.by as PlayerId, e.d); // whoever plays, wherever they are, and whether they are up or not
  if (e.k === 'homes/sound') { const x = e.by === 'u0' && typeof e.d === 'string' && Object.hasOwn(w.things, e.d) ? w.things[e.d as ThingId] : null; if (x?.kind !== 'homes/house' || x.n.grade !== 'rough') return []; const t = x.town && w.towns[x.town]; return [{ do: 'set', id: x.id, set: { beds: 3, n: { grade: 'sound' } } }, ...(t ? [{ do: 'news', weight: 1, who: [], at: x.at, land: x.land, say: t.name ? say('homes/sounder', { town: t.name }) : say('homes/sounder-camp') } satisfies Effect] : [])]; }
  if (e.k === 'homes/name') { // whoever plays gives the name, from wherever they are: the sign stands there
    const { town, name } = (e.d ?? {}) as { town?: unknown; name?: unknown }; const t = typeof town === 'string' && Object.hasOwn(w.towns, town) ? w.towns[town as TownId] : null; const called = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim() : ''; const x = t && thingsOf(w, t.land, 'homes/sign').find((q) => q.town === t.id);
    return t && x && called && called.length <= 40 && called !== t.name ? [{ do: 'town', id: t.id, set: { name: called } }, { do: 'news', weight: 1, who: [], at: x.at, land: t.land, say: say('homes/named', { town: called }) }] : [];
  }
  const p = steered(w).find((q) => q.by === e.by); const d = e.d as { at?: ThingId | null } | null; if (!p || p.down !== null || !d || typeof d !== 'object') return [];
  if (e.k === 'homes/mark') { // on the spot that was picked, else where they stand
    const { what, at } = d as { what?: unknown; at?: unknown }; const y = offersFor(w, p).find((q) => q.act.kind === 'homes/mark' && (q.give!.d as { what: Built }).what === what && !q.whyNot); const to = at ?? y?.act.on; if (!y || !isCell(to) || unfit(w, p, e.k, to, { what })) return [];
    return [{ do: 'plan', who: p.id, plan: { from: 'homes', why: say('homes/marking'), steps: goAnd(w, p, standBy(w, p, to, true, HAND)!, { ...y.act, on: to }), gone: 0, start: placeOf(w, p) } }];
  }
  const x = typeof d.at === 'string' && Object.hasOwn(w.things, d.at) ? w.things[d.at] : null; const o = offersFor(w, p).find((x) => !x.whyNot && x.give?.k === e.k && (x.give.d as { at?: ThingId | null }).at === d.at); if (!o) { const to = e.k === 'homes/lie' && x && canLie(w, p, x) ? toBed(w, p, x) : null; return to ? [{ do: 'plan', who: p.id, plan: to }] : []; } /* from its card, wherever they are */ const c = placeOf(w, p);
  const plan = (why: Say, steps: Step[]): Effect[] => [{ do: 'plan', who: p.id, plan: { from: 'homes', why, steps, gone: 0, start: c } }];
  switch (e.k) {
    case 'homes/lie': if (x && apart2(x.at, c) > (x.beds ? 16 : 9)) { const to = toBed(w, p, x); return to ? [{ do: 'plan', who: p.id, plan: to }] : []; } { const to = x?.beds ? stand(w, p.land, x.at) : x?.kind === 'homes/shelter' ? under(w, p, x) : c; return plan(say(asleepAt(!evening(w.t), x)), [...(p.pulls ? [{ do: 'unhitch' } as const] : []), ...(to === c ? [] : [{ do: 'go', to } as const]), ...sleeps(w, p, x)]); }
    case 'homes/pour': return plan(o.say, [{ do: 'put', at: x!.id, what: 'water', n: BARREL }]);
    case 'homes/stack': return plan(o.say, [...upTo(w, p, x!), { do: 'put', at: x!.id, what: planOf(x!).of, n: piecesOf(x!) * perOf(planOf(x!)) }]);
    case 'homes/build': return plan(say('homes/building'), [...upTo(w, p, x!), ...Array.from({ length: Math.min(ready0(w, x!), toGo(x!)) }, () => ({ do: 'act', act: piece(x!) }) as const)]); // piece after piece while there is something to build with, until told otherwise
    case 'homes/take-away': return plan(o.say, [{ do: 'act', act: { kind: 'homes/take-away', on: x!.id, need: 40, own: 1 } }]);
    case 'homes/live': { const t = x!.town!; const q = p.squad ? w.squads[p.squad] : null; const who = q?.who[0] === p.id ? q.who : [p.id]; return [...who.filter((i) => w.people[i]?.land === p.land && w.people[i].town !== t).map((i) => ({ do: 'live', who: i, town: t }) as const), { do: 'news', weight: 1, who: [p.id], at: x!.at, land: p.land, say: say(who.length > 1 ? 'homes/moved-all' : 'homes/moved', { name: p.name }) }]; } // whoever leads others brings them along
  }
  return [];
}

/* ---- what a town could use ---- */
const STINT = 2400; // ticks of building in one go, a third of that late in the day
function tasks(w: World, t: Town): Task[] {
  if (isDark(w.t) || !others.life.met(w)) return []; const sites = atWork(w, t.id); if (!sites.length) return []; const out: Task[] = []; const h = hourOf(w.t); const has = stock(w, t.id);
  const taken = new Set<string>(); const others0 = new Map<string, number>(); const all0 = tally(w, t.land, 'sites', buildsAt); if (all0.size) for (const { id: x } of sites) { const mark = `${x}|`; const own = `${x}|homes/build-${x}-`; for (const [at, n] of all0) if (at.startsWith(mark)) { if (at.startsWith(own)) taken.add(at.slice(mark.length)); else others0.set(x, (others0.get(x) ?? 0) + n); } }
  for (const x of sites) {
    const trees = treesOn(w, x); if (trees.length) { for (const q of trees.slice(0, ELBOWS)) out.push({ id: `homes/fell-${x.id}-${q.id}`, town: t.id, why: say('homes/clearing'), steps: [{ do: 'go', to: stand(w, t.land, q.at) }, { do: 'act', act: { kind: 'hands/fell', on: q.at, need: 120, data: q.id, trade: 'builder', worth: WORTH.tree } }], hands: 1, rank: 3, trade: 'builder', tool: 'axe' }); continue; }
    /* whoever is steered, or was when they began, stands wherever they like and takes up a place */
    const { of } = planOf(x); const { need } = piece(x); const cells = cellsOf(x); const all = [...ELBOW.keys()]; const held = all.map((k) => taken.has(`homes/build-${x.id}-${k}`)); const open = all.filter((k) => !held[k]); open.length = Math.max(0, open.length - (others0.get(x.id) ?? 0)); const free = all.filter((k) => held[k] || open.includes(k)); const here = Math.min(ready0(w, x), toGo(x)); const u = x.at % WIDE; const v = Math.floor(x.at / WIDE); const pieces = Math.min(Math.max(1, Math.floor((h < 15 ? STINT : STINT / 3) / need)), here);
    if (here > 0) for (const k of free) out.push({ id: `homes/build-${x.id}-${k}`, town: t.id, why: say(isDown(x) ? 'homes/taking-down' : 'homes/building'), steps: [{ do: 'go', to: isLine(x) ? besideLine(w, t.land, cells[Math.min(k * 2, cells.length - 1)]) : elbowAt(w, t.land, x.at, (v + ELBOW[k][1]) * WIDE + u + ELBOW[k][0]) }, ...Array.from({ length: pieces }, () => ({ do: 'act', act: piece(x) }) as const)], hands: 1, rank: 3, trade: 'builder' });
    const short = fitsIn(x, of); const spare = (has[of] ?? 0) - (of === 'wood' ? KEEP : 0); const near = short > 0 && spare > 0 ? storeBy(w, t.id, x.at, of, 'has') : null; const S = !near || dryWay(w, t.land, near.at, x.at) ? near : storesOf(w, t.id).find((y) => (y.holds?.[of] ?? 0) > 0 && dryWay(w, t.land, y.at, x.at)) ?? null; /* nobody wades with it */ const arms = Math.floor(ROOM.hands / SIZE[of]);
    if (S) out.push({ id: `homes/timber-${x.id}`, town: t.id, why: say('homes/timber', { what: of }), steps: [{ do: 'go', to: S.at }, { do: 'take', at: S.id, what: of, n: Math.min(arms, spare, short) }, ...(dryWay(w, t.land, S.at, x.at) ?? []).map((to) => ({ do: 'go', to }) as const), { do: 'go', to: x.at }, { do: 'put', at: x.id, what: of, n: piecesOf(x) * perOf(planOf(x)) }], hands: Math.min(3, Math.ceil(short / arms), Math.max(1, Math.floor(spare / arms))), rank: 3 });
  }
  return out;
}
/** Beside it, and at it where that is the other bank already: nobody works across a bend of the river. */
const elbowAt = (w: World, land: LandId, x: Cell, c: Cell): Cell => { const to = stand(w, land, c); return sideOf(w, land, to) === sideOf(w, land, x) ? to : stand(w, land, x); };
/** Where somebody stands who works at a cell of a road or a fence: in front of it, where it is seen, else on it. */
const besideLine = (w: World, land: LandId, c: Cell): Cell => (openAt(w, land, c + WIDE) && sideOf(w, land, c + WIDE) === sideOf(w, land, c) && !others.boar.minds(w, land, c + WIDE) ? c + WIDE : c);
/* ---- a drink at the river, for whoever has no barrel ---- */
const barrelsOf = (w: World, town: TownId): Thing[] => { const t = w.towns[town]; return t ? thingsOf(w, t.land, 'homes/barrel').filter((x) => x.town === town) : []; };
const drunk = (w: World, p: Person): boolean => { const { drank } = sliceOf(w); return drank.day === dayOf(w.t) && !!drank.who[p.id]; };
const FAR_WATER = 150_000; // hundredths of a tick: whoever has it further off drinks on the way
const shores = new WeakMap<Survey, { stamp: number; at: Map<Cell, Cell | null> }>();
/** The nearest dry spot by the water that somebody can walk to from here. It follows from the land and the cell alone. */
function bankFor(w: World, land: LandId, at: Cell): Cell | null {
  const { survey, stamp } = w.lands[land]; let m = shores.get(survey); if (!m || m.stamp !== stamp || m.at.size > 1000) shores.set(survey, m = { stamp, at: new Map() }); const had = m.at.get(at); if (had !== undefined) return had;
  const side = sideOf(w, land, at); let best: Cell | null = null; let k = FAR_WATER; let n = 0; for (const c of [...landOf(w, land).banks].sort((a, b) => apart2(a, at) - apart2(b, at) || a - b)) { if (sideOf(w, land, c) !== side || !openAt(w, land, c)) continue; const d = cost(w, land, c, at); if (d < k) { k = d; best = c; } if (++n === 12) break; } m.at.set(at, best); return best;
}
/** Who sees to their own water today: nobody on the way somewhere, and nobody who has none near. */
const byThemselves = (w: World, p: Person): boolean => !p.trip && p.down === null && !(p.squad && w.squads[p.squad]?.order.do !== 'camp') && bankFor(w, p.land, placeOf(w, p)) !== null;
/** Once a day to the river, one after another through the day. */
function thirst(w: World, p: Person): Plan | null {
  const h = hourOf(w.t); if (h < 8 + (num(p.id) % 5) || h >= 18 || !others.life.met(w) || p.pulls || drunk(w, p) || barrelsOf(w, homeOf(p)).length || !byThemselves(w, p)) return null; const c = placeOf(w, p); const to = bankFor(w, p.land, c)!; if (others.boar.minds(w, p.land, to)) return null;
  return { from: 'homes', why: say('homes/drinking'), steps: [...(to === c ? [] : [{ do: 'go', to } as const]), { do: 'act', act: { kind: 'homes/drink', on: to, need: 40, own: 1 } }], gone: 0, start: c };
}
/** Whoever has free arms feeds the fire by the store before bed, unless `night` has somebody sitting up by it: `hands` is asked after this part. */
function tends(w: World, p: Person): boolean {
  const t = w.towns[homeOf(p)]; if (!t || t.land !== p.land || !isGrown(w, p) || p.pulls) return false; const at = heartOf(w, t); const has = stock(w, t.id); if (!has.wood && (has.withies ?? 0) < 4) return false; if (sideOf(w, p.land, at) !== sideOf(w, p.land, placeOf(w, p))) return false; let f: Thing | null = null;
  for (const x of thingsOf(w, p.land, 'hands/fire')) if (apart2(x.at, at) <= 36 && sideOf(w, p.land, x.at) === sideOf(w, p.land, at) && (!f || apart2(x.at, at) < apart2(f.at, at))) f = x;
  return !!f?.light && f.light.to >= 0 && f.light.to - w.t < HOUR && !peopleIn(w, p.land).some((q) => q.plan?.slot === `hands/tend-${f!.id}` || (q.plan?.slot?.startsWith('night/') && q.plan.steps.some((s) => s.do === 'act' && s.act.on === f!.id)));
}
function next(w: World, p: Person): Plan | null {
  if (p.trip || (p.pulls && others.trade.isOnWay(w, p))) return null; const moving = movingIn(w); const off = moving?.[p.id] ? moves(w, p, moving) : null; if (off) return off; const awake = w.t - p.woke; const dark = isDark(w.t); if (awake < TIRED && others.lead.keepsUp(w, p.id)) return null;
  if (dark && w.rules.work && p.trait === 'hardy' && !p.worn) { const past = w.t % (24 * HOUR) - 12 * HOUR; if (past >= 0 && past < lateOf(p)) return null; } // up a little longer, if there is work to have
  if (dark && (tends(w, p) || others.hands.cooks(w, p))) return null; // they see to the fire, or cook at it, before they lie down
  if (dark ? awake >= RESTED || !w.rules.work : p.worn && awake >= TIRED) { const bed = toBed(w, p); if (bed || dark) return bed; } // by day, with nowhere to lie down, the tired see to their water like anybody
  return dark ? null : thirst(w, p);
}

/* ---- every hour ---- */
function hour(w: World, land: LandId): Effect[] {
  const out: Effect[] = []; const h = hourOf(w.t); const towns = townsIn(w, land); const s = sliceOf(w); const next: Slice = { ...s }; if (s.moving) { const l = arrived(w, land, s.moving); if (l) next.moving = l; else delete next.moving; } const count = new Map(towns.map((t) => [t.id, lives(w, t.id)])); const people = peopleIn(w, land);
  for (const x of thingsOf(w, land, 'homes/site')) if (isDown(x) && !Object.hasOwn(w.things, String(x.n.down))) out.push({ do: 'gone', id: x.id }); // what it was at is gone already
  /* whose they are: what nobody has any more is the nearest neighbours' */
  for (const x of thingsOf(w, land)) {
    if (!x.kind.startsWith('homes/') || x.kind === 'homes/sign' || (isDown(x) && !Object.hasOwn(w.things, String(x.n.down))) || (x.town && (count.get(x.town) ?? 1) > 0)) continue; const own = x.town ? apart2(heartOf(w, w.towns[x.town]), x.at) : SAME; let to: Town | null = null;
    for (const t of towns) if (count.get(t.id)! > 0 && apart2(heartOf(w, t), x.at) <= Math.min(SAME, own) && (!to || apart2(heartOf(w, t), x.at) < apart2(heartOf(w, to), x.at))) to = t; if (to) out.push({ do: 'set', id: x.id, set: { town: to.id } });
  }
  if (h === 18) next.beds = give(w, land, towns, s); else next.beds = stillThere(w, s.beds);
  if (isDark(w.t)) for (const p of people) if (!p.by && !p.trip && !p.mask) { const x = p.plan?.steps[0]; if (x?.do === 'act' && x.act.kind === 'homes/build') out.push({ do: 'plan', who: p.id, plan: null }); } // in the dark they put their tools down, also when whoever steered them has left; what is begun of a piece stays begun
  if (h === 19) { const l = people.filter((p) => next.thirsty[p.id]); if (l.length) { if (next.thirsty === s.thirsty) next.thirsty = { ...s.thirsty }; for (const p of l) delete next.thirsty[p.id]; } }
  for (const t of towns) {
    if (!count.get(t.id)) continue; const barrels = barrelsOf(w, t.id);
    /* while there is still light to fetch some by, whoever is with them hears that the water will not go round */
    if (h === 16 && others.life.met(w) && t.since < dayOf(w.t) && people.some((p) => p.by && homeOf(p) === t.id)) {
      if (barrels.length) { let has = 0; for (const x of barrels) has += x.holds?.water ?? 0; const all = people.filter((p) => homeOf(p) === t.id).length; if (has < all) out.push({ do: 'news', weight: 2, who: [], at: barrels[0].at, land, say: t.name ? say(has ? 'homes/water-short' : 'homes/water-none', { town: t.name, n: has, all }) : say(has ? 'homes/water-short-camp' : 'homes/water-none-camp', { n: has, all }) }); }
      else for (const p of people) if (p.by && homeOf(p) === t.id && !drunk(w, p) && byThemselves(w, p)) out.push({ do: 'news', weight: 2, who: [p.id], at: bankFor(w, land, placeOf(w, p)), land, say: say('homes/drink-yet', { name: p.name }) });
    }
    /* a drink in the evening */
    if (h === 19 && others.life.met(w) && t.since < dayOf(w.t)) {
      const who = people.filter((p) => homeOf(p) === t.id && !still(w, p) && !drunk(w, p) && (barrels.length > 0 || byThemselves(w, p))); let k = 0; if (who.length) who.push(...who.splice(0, (dayOf(w.t) * 7) % who.length)); // another begins each evening, so that it is not always the same who find it empty
      for (const x of barrels) { const m = Math.min(x.holds?.water ?? 0, who.length - k); if (m > 0) { out.push({ do: 'goods', at: x.id, what: 'water', n: -m }); k += m; } }
      if (k < who.length) { if (next.dry === s.dry) next.dry = { ...s.dry }; // one copy for all of the towns
        for (const p of who.slice(k)) next.dry[p.id] = 1; }
    }
  }
  if (next.beds !== s.beds || next.moving !== s.moving || next.dry !== s.dry || next.thirsty !== s.thirsty) out.push({ do: 'slice', value: next }); return out;
}
/** Whoever is gone has no bed: looked at when there are other people than before. The same list when nobody in it is gone. */
const seen = new WeakSet<readonly Person[]>();
function stillThere(w: World, beds: Slice['beds']): Slice['beds'] { const all = peopleOf(w); if (seen.has(all)) return beds; seen.add(all); const l = Object.entries(beds); const up = l.filter(([i]) => w.people[i as PersonId]); return up.length === l.length ? beds : Object.fromEntries(up) as Slice['beds']; }
/** The beds of the evening: first whoever had one last night and it is still there; then children; then the worn; then by health, the lowest first; then by number. */
function give(w: World, land: LandId, towns: readonly Town[], s: Slice): Slice['beds'] {
  const now = new Map<PersonId, ThingId>(); const homes = new Map<TownId, Person[]>(); for (const p of peopleIn(w, land)) if (!p.trip) { const l = homes.get(homeOf(p)); if (l) l.push(p); else homes.set(homeOf(p), [p]); }
  for (const t of towns) {
    const who = homes.get(t.id); if (!who) continue; const free = new Map<ThingId, number>(); for (const x of thingsOf(w, land)) if (x.beds && x.town === t.id && others.river.dry(w, land, heartOf(w, t), x.at)) free.set(x.id, x.beds); // a trunk may be gone again: nobody is sent through the river to bed
    const take = (p: Person, x: ThingId) => { now.set(p.id, x); free.set(x, free.get(x)! - 1); }; const rest: Person[] = [];
    for (const p of who) { const had = s.beds[p.id]; if (had && (free.get(had) ?? 0) > 0) take(p, had); else rest.push(p); }
    rest.sort((a, b) => Number(isGrown(w, a)) - Number(isGrown(w, b)) || Number(b.worn) - Number(a.worn) || a.health - b.health || num(a.id) - num(b.id));
    for (const p of rest) { const x = [...free].find(([, n]) => n > 0)?.[0]; if (!x) break; take(p, x); }
  }
  if (peopleIn(w, land).every((p) => s.beds[p.id] === now.get(p.id))) return s.beds; // most evenings
  const beds: Slice['beds'] = {}; for (const i of Object.keys(s.beds) as PersonId[]) if (w.people[i] && w.people[i].land !== land) beds[i] = s.beds[i]; for (const [i, x] of now) beds[i] = x; return beds;
}

/** A roof with room or a fire on the other bank that a log leads to. Nobody is given a bed there, since a log may be gone again, but whoever stands over here is told of it and not of another fire. */
function overLog(w: World, p: Person): Thing | null {
  const c = placeOf(w, p); const side = sideOf(w, p.land, c); const full = taken(w, p); const l = [...lampsOf(w, p.land), ...thingsOf(w, p.land, 'homes/shelter')].filter((x) => sideOf(w, p.land, x.at) !== side && (roof(x) ? roof(x) > (full.get(x.id) ?? 0) : burns(w, x)) && mine(w, p, x.at));
  l.sort((a, b) => Number(!roof(a)) - Number(!roof(b)) || apart2(a.at, c) - apart2(b.at, c) || num(a.id) - num(b.id)); return l.slice(0, 2).find((x) => others.river.dry(w, p.land, c, x.at)) ?? null;
}
/** What the evening asks of whoever is steered, before anything is built: a roof or a fire, then something to eat for the morning as long as it is early enough to be back by midnight, then sleep. */
function late(w: World, me: Person): Goal | null {
  const h = hourOf(w.t); if ((h >= 6 && h < 18) || offers.asleep(w, me.id) || w.t - me.woke < RESTED) return null; const go = (k: Kind, at: Cell): Goal => ({ say: say(k), land: me.land, at, now: 1 }); const c = placeOf(w, me); const town = homeOf(me);
  const all = others.life.met(w) ? peopleOf(w, town).filter((p) => homeOf(p) === town && !p.trip) : [me]; let has = all.length > 1 ? feeds(stock(w, town)) : 0; for (const p of all) has += feeds(p.load) + p.fed;
  const x = bedFor(w, me) ?? shelterFor(w, me) ?? fireFor(w, me) ?? overLog(w, me); if (x && h >= 18 && h < 20 && has < all.length * MEAL) { const at = woodBy(w, me); if (at !== null) return go('homes/late-food', at); }
  const fuel = (me.load.wood ?? 0) >= 1 || (me.load.withies ?? 0) >= 4;
  if (x && !roof(x) && !others.night.lasts(w, me.id, x)) return go(fuel ? 'homes/late-feed' : 'homes/late-more', (fuel ? null : woodBy(w, me)) ?? x.at); // it would be out by morning, and they tired. What lies beside it is put on by night
  if (x) return go(x.beds ? 'homes/late-bed' : roof(x) ? 'homes/late-roof' : 'homes/late-fire', x.door ?? x.at);
  return go(fuel ? 'homes/late-light' : 'homes/late-sticks', (fuel ? null : woodBy(w, me)) ?? c);
}
/** The nearest bushes on their bank that they can get to, off the boar's ground. */
function woodBy(w: World, p: Person): Cell | null {
  const c = placeOf(w, p); const g = gridOf(w, p.land).ground; const side = sideOf(w, p.land, c); const l: Cell[] = []; for (let r = 4; r <= 32 && !l.length; r *= 2) for (const q of about(c, r, r, r)) if (g[q] === 'w' && apart2(q, c) <= r * r && openAt(w, p.land, q) && sideOf(w, p.land, q) === side && !others.boar.minds(w, p.land, q)) l.push(q);
  l.sort((a, b) => apart2(a, c) - apart2(b, c) || a - b); for (const q of l.slice(0, 20)) if (reach(w, p.land, c, q)) return q; return null;
}

export const part: Part = {
  name: 'homes', version: 5, text, things: { house: { label: 'House' }, site: { label: 'Being built' }, barrel: { label: 'Water barrel' }, shelter: { label: 'Little shelter' }, sign: { label: 'Town sign' }, road: { label: 'Road' }, fence: { label: 'Fence' }, forge: { label: 'Forge' } },
  /** From before: where a town would lay out its next house is nobody's to say but the player's any more, and a barrel was counted in loads. From before 3 there is nothing to change: marks without an order stand by their number, and no road or fence is there yet. From before 4 there is nothing to change either: no forge is there, nor from before 5: nobody is on the way to another town. */
  upgrade(slice, from, w) { if (from < 2) for (const x of thingsOf(w)) if (x.kind === 'homes/barrel') x.room = Math.max(BARREL, x.room ?? 0) * SIZE.water; const { beds, dry, thirsty, bad, drank } = { ...NEW, ...(slice as Partial<Slice> | undefined) }; return { beds, dry, thirsty, bad, drank } satisfies Slice; },
  offers: offersFor, fits: unfit, tasks: (w, t) => tasks(w, t), ready, done, entry, next, hour, dawn,
  tick(w) { if (seen.has(peopleOf(w))) return []; const s = sliceOf(w); const beds = stillThere(w, s.beds); return beds === s.beds ? [] : [{ do: 'slice', value: { ...s, beds } }]; },
  goal(w) {
    if (!w.lands.l0_0) return null; const me = steered(w).find((p) => p.land === 'l0_0' && p.down === null); const first = me && late(w, me); if (first) return first; if (!others.life.met(w)) return null;
    const go = (k: Kind, at: Cell, begun = true, more?: Say['with']): Goal => ({ say: say(k, more), land: 'l0_0', at, ...(begun ? { now: 1 } : {}) });
    if (me?.load.water) { const l = thingsOf(w, 'l0_0', 'homes/barrel').filter((x) => x.town === homeOf(me) && fitsIn(x, 'water') > 0 && sideOf(w, 'l0_0', x.at) === sideOf(w, 'l0_0', placeOf(w, me))); if (l.length) return go('homes/to-barrel', l[0].at); }
    const mine = me ? homeOf(me) : null; for (const x of townsIn(w, 'l0_0').sort((a, b) => Number(b.id === mine) - Number(a.id === mine)).flatMap((t) => atWork(w, t.id))) { // what somebody has marked; nothing is asked for that nobody has
      if (!isComing(x)) continue; const { of } = planOf(x); const front = x.door ?? x.at; const lies = ready0(w, x); const begun = built(x) > 0 || lies > 0; const n = fitsIn(x, of); const what = { what: of, n }; if (lies) return n > 0 ? go('homes/go-on-short', front, true, what) : go('homes/go-on', front); /* before it, so that nothing lies over what is being built */ if (me?.load[of]) return go('homes/to-stack', front, begun, what);
      const S = x.town ? storeBy(w, x.town, x.at, of, 'has') : null; if (S) return go('homes/from-store', S.at, begun, what); const bush = of === 'withies' && me ? others.hands.bushNear(w, me) : null; return bush === null ? go('homes/to-stack', front, begun, what) : go('homes/to-bush', bush, begun, what);
    }
    return null;
  },
};
export const offers = { movesOf, isMoving: (w: World, who: PersonId): boolean => !!movingIn(w)?.[who], dryWay, atWork, checkPlan, planOn, withPiece, planEnd, lineTo, lotOf, downOf, lineOf, canGo, closedBy, comesDown: (w: World, x: Thing): Effect[] => comesDown(w, x, piecesIn(x)).filter((e) => !(e.do === 'gone' && e.id !== x.id)) /* a mark to take it down goes with the hour */, slow, asleep: (w: World, who: PersonId): boolean => { const p = w.people[who]; const s = p?.plan?.steps; return !!s?.length && (s[0].do === 'sleep' || (s[0].do === 'wait' && s[1]?.do === 'sleep') || (s[0].do === 'act' && s[0].act.kind === 'homes/rested')); }, beds: bedsOf, bedless, canLie: (w: World, who: PersonId, at: ThingId): boolean => { const p = w.people[who]; const x = w.things[at]; return !!p && !!x && canLie(w, p, x); }, shelterBy: (w: World, who: PersonId): Thing | null => { const p = w.people[who]; return p ? shelterFor(w, p) : null; }, bedBy: (w: World, who: PersonId): Thing | null => { const p = w.people[who]; return p ? bedFor(w, p) : null; } };

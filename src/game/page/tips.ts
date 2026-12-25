/* A few quiet lines for whoever is new, each with a mark on the ground or on the button it means. One comes up at the moment it can be done and is gone when it is done; nothing waits for it, and what was done once is never told again on this phone. */
import type { Ui, Walk } from './engine.ts';
import { apart2, dayOf, feeds, gridOf, hourOf, offersOf, openAt, placeOf, reach, sideOf, stock, storesOf, thingsOf, uOf, vOf } from '../core.ts';
import { parts } from '../parts/all.ts';
import { isComing, isRoof } from '../building.ts';
import { has } from '../having.ts';
import { offers as ask } from '../offers.ts';
import { HIGH, WIDE, type Cell, type Person, type World } from '../types.ts';
import { makes } from './making.ts';

export type TipKey = 'walk' | 'tap' | 'berries' | 'sticks' | 'stone' | 'for-fire' | 'fire' | 'basket' | 'shelter' | 'axe' | 'tree' | 'house' | 'put-in' | 'drink' | 'thirst' | 'be' | 'wide' | 'dark';
interface Tip {
  key: TipKey; text: string; keys: string; when(u: Ui, s: number, f: Facts): boolean; done(u: Ui, f: Facts): boolean; // s: seconds since the game was opened
  step?: 1; // of the first day: it stays longer, comes back after a pause, and is only over when it has been done
  make?: string; // what is meant on the page behind Make
  at?(f: Facts): Cell | null; // where, on the ground. Without such a spot nothing is said
  here?: string; // the line for whoever stands there already
}
/** What the first day looks at, read once for each look at the world. */
interface Facts { w: World; p: Person; hour: number; met: boolean; sticks: number; wood: number; stone: number; food: number; stores: number; roof: boolean; fire: boolean; sites: string[]; makeable: Set<string>; can: Set<string>; felled: number; dry: boolean }
const lit = (w: World, to: number): boolean => to < 0 || to > w.t;
/** Has had water today: `homes` keeps it. */
const drank = (w: World, p: Person): boolean => { const d = (w.slices.homes as { drank?: { day: number; who: Record<string, 1> } } | undefined)?.drank; return !!d && d.day === dayOf(w.t) && !!d.who[p.id]; };
function factsOf(u: Ui): Facts | null {
  const p = u.me; const w = u.v?.w as World | undefined; if (!p || !w || p.down !== null) return null; const town = p.stays ?? p.town; const met = ask.life.met(w); const all = met ? stock(w, town) : {}; let roof = false; let fire = false; const sites: string[] = [];
  for (const x of thingsOf(w, p.land)) { if (isRoof(x)) roof = true; else if (x.kind === 'hands/fire') fire ||= (met || x.n.by === Number(p.id.slice(1))) && !x.n.night && !!x.light && lit(w, x.light.to); else if (isComing(x)) sites.push(String(x.n.what ?? 'house')); }
  return { w, p, hour: (7 + w.t / 600) % 24, met, sticks: p.load.withies ?? 0, wood: p.load.wood ?? 0, stone: p.load.stone ?? 0, food: feeds(p.load) + feeds(all), stores: storesOf(w, town).length, roof, fire, sites, makeable: new Set(u.make.filter((o) => !o.whyNot).map(makes)), can: new Set(u.offers.filter((o) => !o.whyNot && !o.make).map((o) => o.give?.k ?? o.act.kind)), felled: p.load.seed ? 1 : met ? w.lands[p.land]?.felled.length ?? 0 : 0, dry: met && !thingsOf(w, p.land, 'homes/barrel').length && !drank(w, p) };
}
/** The nearest cells for which `ok` holds, within 24 and on their own bank, that they can get to. */
function* nearBy(w: World, p: Person, ok: (c: Cell) => boolean): Generator<Cell> {
  const c = placeOf(w, p); const side = sideOf(w, p.land, c); const u0 = c % WIDE, v0 = Math.floor(c / WIDE); const l: Cell[] = [];
  for (let v = Math.max(0, v0 - 24); v <= Math.min(HIGH - 1, v0 + 24); v++) for (let u = Math.max(0, u0 - 24); u <= Math.min(WIDE - 1, u0 + 24); u++) { const q = v * WIDE + u; if (ok(q)) l.push(q); }
  l.sort((a, b) => apart2(a, c) - apart2(b, c) || a - b); for (const q of l.slice(0, 40)) if (openAt(w, p.land, q) && sideOf(w, p.land, q) === side && reach(w, p.land, c, q)) yield q;
}
export function nearestTo(w: World, p: Person, ok: (c: Cell) => boolean): Cell | null { for (const c of nearBy(w, p, ok)) return c; return null; }
/** Can this be pressed by them on that cell, with empty hands, and without its costing health? The parts say so themselves, as they will once they stand there. */
export function pressable(w: World, p: Person, c: Cell, kind: string): boolean { return offersOf(w, { ...p, load: {}, plan: null, mask: 0, u: uOf(c), v: vOf(c) }, parts).some((o) => o.act.kind === kind && !o.whyNot && !o.hurts); }
const spotFor = (f: Facts, kind: string, ok: (c: Cell) => boolean): Cell | null => { const c = placeOf(f.w, f.p); if (pressable(f.w, f.p, c, kind)) return c; let n = 0; for (const q of nearBy(f.w, f.p, ok)) { if (pressable(f.w, f.p, q, kind)) return q; if (++n >= 12) return null; } return null; };
const wood = (f: Facts, kind = 'hands/break'): Cell | null => { const g = gridOf(f.w, f.p.land).ground; return spotFor(f, kind, (c) => g[c] === 'w' && !ask.boar.minds(f.w, f.p.land, c)); };
const stones = (f: Facts): Cell | null => { const l = new Set(ask.hands.stonesOf(f.w, f.p.land)); return spotFor(f, 'hands/stone', (c) => l.has(c)); };
const bank = (f: Facts): Cell | null => { const g = gridOf(f.w, f.p.land).ground; return spotFor(f, 'homes/drink', (c) => (g[c] === '.' || g[c] === 'w') && [1, -1, WIDE, -WIDE].some((d) => g[c + d] === '~' || g[c + 2 * d] === '~')); };
const tree = (f: Facts): Cell | null => { const land = f.w.lands[f.p.land]; const l = new Set(land.survey.trees.filter(([id, , tall]) => tall && !land.felled.includes(id)).flatMap(([, c]) => [c, c + 1, c - 1, c + WIDE])); return spotFor(f, 'hands/fell', (c) => l.has(c) && !ask.boar.minds(f.w, f.p.land, c)); };
const night = (f: Facts): boolean => f.hour >= 14 || f.hour < 5; // a fire takes a while to gather for
const early = (f: Facts): boolean => f.hour >= 6 && f.hour < 17;
const light = (f: Facts): boolean => f.hour >= 6 && f.hour < 18; // from dusk on nothing is to be built: it is about food, a fire and sleep
const both = (text: string): { text: string; keys: string } => ({ text, keys: text });

/** The button that is at the mark of each. */
const BUTTON = new Map<TipKey, string>().set('for-fire', 'hands/break').set('berries', 'hands/forage').set('sticks', 'hands/break').set('stone', 'hands/stone').set('drink', 'homes/drink').set('thirst', 'homes/drink').set('tree', 'hands/fell');
const TIPS: readonly Tip[] = [
  { key: 'walk', text: 'Hold the ring and push it to walk, or tap the ground.', keys: 'Arrows or WASD walk, or click the ground. E and Q do what the buttons say.', when: (u, s) => s > 3.5 && !!u.me && u.me.down === null, done: (u) => u.been.walked || u.been.tapped },
  { key: 'tap', text: 'Tap a spot on the ground, and they walk there by themselves.', keys: 'Click a spot on the ground, and they walk there by themselves.', when: (u) => u.been.far && !!u.me && u.me.down === null && u.reach !== 'wide' && u.held, done: (u) => u.been.tapped },
  /* the first day. What comes first in this list goes first when several can be done */
  { key: 'fire', step: 1, make: 'hands/fire', ...both('Before night: press Make and light a fire. Sleep beside it, and nobody gets cold.'), when: (_u, _s, f) => night(f) && f.makeable.has('hands/fire'), done: (_, f) => f.fire },
  { key: 'for-fire', step: 1, ...both('Nights are cold. Four sticks make a fire. Go to the mark and press Break off sticks.'), here: 'Nights are cold. Four sticks make a fire. Press Break off sticks.', at: (f) => wood(f), when: (_u, _s, f) => night(f) && !f.roof && f.sticks < 4 && f.wood < 1, done: (_, f) => f.fire || f.roof || f.sticks >= 4 || f.wood > 0 },
  { key: 'berries', step: 1, ...both('Berries grow in the woods. Go to the mark and press Pick berries.'), here: 'Berries grow here in the woods. Press Pick berries.', at: (f) => wood(f, 'hands/forage'), when: (_u, _s, f) => early(f) && !f.food, done: (_, f) => f.food > 0 || f.p.ate >= dayOf(f.w.t) }, // whoever is hungry eats them as they are picked
  { key: 'sticks', step: 1, ...both('Bushes in the woods have sticks too. Go to the mark and press Break off sticks.'), here: 'Bushes in the woods have sticks too. Press Break off sticks.', at: (f) => wood(f), when: (_u, _s, f) => early(f) && !f.sticks && f.wood < 2, done: (_, f) => f.sticks > 0 || f.fire || has(f.p, 'axe') },
  { key: 'stone', step: 1, ...both('A stick and a stone make an axe. One lies on the grass, at the mark.'), here: 'A stick and a stone make an axe. Press Pick up a stone.', at: (f) => stones(f), when: (_u, _s, f) => early(f) && !f.stone && !has(f.p, 'axe'), done: (_, f) => f.stone > 0 || has(f.p, 'axe') },
  { key: 'axe', step: 1, make: 'hands/axe', ...both('Stick and stone in hand: press Make, then the axe.'), when: (_u, _s, f) => light(f) && f.makeable.has('hands/axe'), done: (_, f) => has(f.p, 'axe') },
  { key: 'shelter', step: 1, make: 'shelter', ...both('Make has a shelter, a roof of sticks for two. Tap the ground where it goes.'), when: (_u, _s, f) => f.met && !f.roof && !f.sites.length && f.makeable.has('shelter'), done: (_, f) => f.roof || f.sites.includes('shelter') },
  { key: 'basket', step: 1, make: 'basket', ...both('Press Make for a basket. What is put in it is there for both.'), when: (_u, _s, f) => light(f) && f.met && !f.stores && !f.sites.length && f.makeable.has('basket'), done: (_, f) => f.stores > 0 || f.sites.includes('basket') },
  { key: 'put-in', step: 1, ...both('Beside the basket everything in the hands can be put in it, tools too.'), when: (_u, _s, f) => light(f) && f.can.has('hands/put') && f.stores > 0 && !f.felled, done: (_, f) => !!f.felled || storesOf(f.w, f.p.stays ?? f.p.town).some((x) => Object.keys(x.holds ?? {}).length > 0 || !!x.tools?.length) },
  { key: 'drink', step: 1, ...both('Everybody drinks once a day, or wakes up tired. Go to the river, at the mark, and press Drink.'), here: 'Everybody drinks once a day, or wakes up tired. Press Drink.', at: (f) => bank(f), when: (_u, _s, f) => f.dry && f.hour >= 11 && f.hour < 17.5, done: (_, f) => drank(f.w, f.p) || thingsOf(f.w, f.p.land, 'homes/barrel').length > 0 },
  { key: 'thirst', step: 1, ...both('It is a new day: everybody drinks again. Go to the river, at the mark, and press Drink.'), here: 'It is a new day: everybody drinks again. Press Drink.', at: (f) => bank(f), when: (_u, _s, f) => f.dry && dayOf(f.w.t) > 0 && f.hour >= 9 && f.hour < 17.5, done: (_, f) => dayOf(f.w.t) > 0 && (drank(f.w, f.p) || thingsOf(f.w, f.p.land, 'homes/barrel').length > 0) },
  { key: 'tree', step: 1, ...both('The axe cuts trees. Go to the mark with empty hands and press Cut down tree.'), here: 'The axe cuts trees, with empty hands. Press Cut down tree.', at: (f) => tree(f), when: (_u, _s, f) => early(f) && has(f.p, 'axe') && !f.felled, done: (_, f) => f.felled > 0 },
  { key: 'house', step: 1, make: 'house', ...both('There is wood now. Make has a house with beds: it costs nothing to mark where it goes.'), when: (_u, _s, f) => light(f) && f.met && f.felled > 0 && f.stores > 0 && !f.sites.length && f.makeable.has('house'), done: (_, f) => f.sites.includes('house') || thingsOf(f.w, f.p.land, 'homes/house').length > 0 },
  /* the page itself */
  { key: 'be', text: 'Tap somebody to see how they are, or to play as them.', keys: 'Tab picks the next person, and B plays as them.', when: (u, s) => s > 12 && !!u.v?.shown.some((p) => p !== u.me && p.down === null), done: (u) => u.been.picked },
  { key: 'wide', text: 'The button with the four corners shows the whole valley.', keys: 'V shows the whole valley.', when: (_, s) => s > 90, done: (u) => u.been.wide },
  { key: 'dark', ...both('It is getting dark. A fire or a torch gives light, and under a roof everybody sleeps well.'), when: (u) => u.dark > 0.05 && !!u.v && [18, 19].includes(hourOf(u.v.w.t)), done: (u) => !!u.v && hourOf(u.v.w.t) < 12 },
];
/** The first line, for the other two ways to walk. */
const WALK: Partial<Record<Walk, string>> = { thumb: 'Put a thumb on the ground and push it to walk, or tap a spot.', finger: 'Hold a finger on the ground, and they walk to it.' };
const STAYS = 11, APART = 7, STEP = 22, SOON = 2, AGAIN = 30, TIMES = 2, READ = 3; // seconds: a line stays, and the pause after it; one of the first day stays, the pause after one that was done, and until the same comes back; so often it comes at most, once it could be read
export function makeTips(seen: Set<string>, keep: () => void) {
  let now: Tip | null = null; let since = 0; let free = 0; let read = -1; let facts: Facts | null = null; let spot: { key: TipKey; from: Cell; at: Cell | null } | null = null; const back = new Map<TipKey, { n: number; from: number }>();
  const over = (x: Tip): void => { if (!seen.has(x.key)) { seen.add(x.key); keep(); } };
  /** A step of the first day that goes without having been done counts, however it went: shown twice and not followed it stays away. What was only there for a blink counts half. */
  const left = (t: number): void => { if (!now?.step) return; const n = (back.get(now.key)?.n ?? 0) + (t - since >= READ ? 1 : 0.5); back.set(now.key, { n, from: t + AGAIN }); if (n >= TIMES) over(now); };
  const gone = (t: number, pause: number): void => { now = null; spot = null; free = t + pause; };
  /** The spot of a tip: kept while its button is there and they have not gone far, or have got to it. */
  const where = (x: Tip, f: Facts): Cell | null => { const from = placeOf(f.w, f.p); if (!spot || spot.key !== x.key || (spot.from !== from && (apart2(spot.from, from) > 16 || spot.at === null || !pressable(f.w, f.p, spot.at, BUTTON.get(x.key)!)))) spot = { key: x.key, from, at: x.at!(f) }; else if (spot.at !== from && spot.at !== null && apart2(spot.at, from) <= 4 && pressable(f.w, f.p, from, BUTTON.get(x.key)!)) spot = { key: x.key, from, at: from }; return spot.at; };
  return {
    /** The line to show at `t` seconds, if any. `quiet`: something else is being read. */
    next(u: Ui, t: number, quiet: boolean, touch: boolean, walk: Walk): string | null {
      const said = (x: Tip): string => (x.here && f && spot?.key === x.key && spot.at === placeOf(f.w, f.p) ? x.here : touch ? (x.key === 'walk' && WALK[walk]) || x.text : x.keys); if (!now && TIPS.every((x) => seen.has(x.key))) return null; if (!facts || t - read > 0.4 || t < read) { read = t; facts = factsOf(u); } const f: Facts | null = facts; const is = (x: Tip): boolean => !!f && x.done(u, f); const can = (x: Tip): boolean => !!f && x.when(u, t, f) && (!x.at || (where(x, f) !== null && (f.met || spot!.at === placeOf(f.w, f.p)))); // until the two have met the mark is on the other one, and no line points elsewhere
      if (now) { if (!now.step && t - since >= READ) over(now); // one that something else cut off before it could be read comes again
        if (is(now)) { over(now); gone(t, now.step ? SOON : APART); } else if (now.key !== 'dark' && quiet) { left(t); gone(t, now.step ? SOON : APART); } // something else is read just now: a step of the first day may come back once after it
        else if (now.step && !can(now)) { left(t); gone(t, SOON); } else if (t - since > (now.step ? STEP : STAYS)) { left(t); gone(t, APART); }
        return now ? said(now) : null;
      }
      if (quiet || t < free) return null; for (const x of TIPS) { if (seen.has(x.key)) continue; if (x.step && !seen.has('walk')) break; /* how to walk is said first */ if (is(x)) { over(x); continue; } if ((back.get(x.key)?.from ?? 0) <= t && can(x)) { now = x; since = t; return said(x); } } return null;
    },
    now: (): TipKey | null => now?.key ?? null,
    /** What is meant on the page behind Make, and where on the ground: looked for again only when they have moved. */
    make: (): string | null => now?.make ?? null,
    at: (): Cell | null => (now?.at && facts ? where(now, facts) : null),
    drop(t: number): void { if (now) { left(t); gone(t, APART); } },
  };
}
/** The same and a little more, in the menu, for as long as anybody wants to read it. */
export const HOW: readonly [head: string, text: string, thumb?: 1][] = [ // thumb: only where there are no keys, whose own line says it
  ['Walk', 'Hold the ring and push it, or tap a spot on the ground. The menu has two more ways: a ring that comes up under the thumb, and a finger that they walk to.', 1],
  ['Move the picture', 'With the ring in its corner one finger moves it. In the other two ways one finger walks, so two fingers move it. Two fingers together or apart go farther or nearer.', 1],
  ['Do something', 'The buttons say what can be done from here. A small mark on the ground shows what the first one is about. More shows the rest.'],
  ['Make', 'Everything that can be made, with its price. What is gray says what is missing. A shelter, a basket or a house is only marked on the ground: whoever is near and free brings what it takes and builds it.'],
  ['Be somebody else', 'Tap them, then the button with Be and their name. The one before goes on working alone.', 1],
  ['See everything', 'The button with the four corners shows the whole valley. A tap there goes down to that spot.', 1],
  ['Hands', 'Two hands hold two wood or eight sticks. With full hands no tool can be used, so put something down first. A sack, a backpack or a cart holds more.'],
  ['Tools', 'A stick and a stone make an axe or a spear. They wear out: the card of whoever has one shows what is left.'],
  ['Food', 'Everybody eats once a day by themselves, from what they carry or from a basket or store near them. Raw meat has to be cooked at a fire first.'],
  ['Water', 'Everybody walks to the river once a day to drink. With a barrel in the camp they drink there, as long as somebody fills it.'],
  ['Over the river', 'In the pale water one load is safe. A tree dropped over the river, a raft or a bridge carries more. The ring on the ground shows where to build one.'],
  ['Night', 'A fire or a torch gives light. Under a roof or by a burning fire everybody sleeps well. Once everybody sleeps the night goes by quickly.'],
  ['Skills and professions', 'Everybody gets better at what they do. Without a profession they stop at level 5. Tap somebody and choose one on their card: then they can get to level 10. Tap whoever is played now to see their own card.'],
  ['Camp and town', 'It is a camp for as long as anybody likes. A town sign with a name on it makes it a town.'],
];

/* What somebody is like: how it grows by being used, how it shrinks when it is not, and what it does for others. `Person.trait` itself is set when they join and never changes.
 * The core has the quicker walk and the price of the adventurous, and the slower hunger of the hardy; work, night, homes and lead ask `level`. */
import { MEAL, FEEDS, WIDE, type Cell, type Effect, type Good, type Goods, type LandId, type Part, type Person, type PersonId, type ThingId, type Trait, type World } from '../../types.ts';
import { EDIBLE, apart2, dayOf, hourOf, peopleIn, placeOf, steered, still, tables, thingsOf, traitLevel } from '../../core.ts';
import { text } from './words.ts';

/** `hours`: hours that count today; `dusk`: of the hardy, hours at work after dark; `lift`: how well somebody works until the next hour, where it is not 100.
 * `over`: portions left from a second meal, for the next one; `told`: the highest level that has been news. */
export interface Slice { hours: Record<PersonId, number>; dusk: Record<PersonId, number>; lift: Record<PersonId, number>; over: Record<PersonId, number>; told: Record<PersonId, number> }
const NONE: Slice = { hours: {}, dusk: {}, lift: {}, over: {}, told: {} };
/** A missing slice, or one without some of it, reads as empty. */
const sliceOf = (w: World): Slice => ({ ...NONE, ...(w.slices.traits as Partial<Slice> | undefined) });

/* ---- what traits do while the game is closed ----
 * The foundation decides nothing about it. This is a choice, it stands here and nowhere else, and it may change. */
const OPEN = { grows: true, shrinks: true, eats: true };
/** All of it goes on as it is. Only for whoever stands still with a trip nothing passes, open or closed. */
const CLOSED: typeof OPEN = { grows: true, shrinks: true, eats: true };
const holds = (w: World): typeof OPEN => (w.away === null ? OPEN : CLOSED);

const BESIDE = 72; // 8.5 cells, squared
const FAR = 441; // 21 cells, squared
const LIFTS = [110, 115, 120] as const; const ALONE = 95; // a charismatic person's own work with nobody beside them
const NEEDS: Record<Trait, number> = { adventurous: 1, hardy: 8, charismatic: 3 }; // hours in a day that make it count
const MOST = 3; // points a day
const EVERY = 4; // days between two second meals
const num = (id: string): number => Number(id.slice(1));

/* ---- every hour ---- */
/** People at work by squares of nine cells: whoever is within 8.5 is in the same one or the next. */
const SQUARE = 9; const ROW = Math.ceil(WIDE / SQUARE) + 2;
const squareOf = (c: Cell): number => (Math.floor(Math.floor(c / WIDE) / SQUARE) + 1) * ROW + Math.floor((c % WIDE) / SQUARE) + 1;
const AROUND = [0, -1, 1, -ROW, ROW, -ROW - 1, -ROW + 1, ROW - 1, ROW + 1] as const;
interface At { p: Person; c: Cell }
function put(m: Map<number, At[]>, a: At): void { const k = squareOf(a.c); const l = m.get(k); if (l) l.push(a); else m.set(k, [a]); }
function beside(m: Map<number, At[]>, a: At): boolean {
  const k = squareOf(a.c); for (const d of AROUND) for (const b of m.get(k + d) ?? []) if (b.p !== a.p && apart2(a.c, b.c) <= BESIDE) return true; return false;
}

/** Is an act at this hour work after dark? A far land thinks an hour at a time, so work there runs over into the next one: there only the hour counts that their level really keeps them at it. */
const lateBy = (h: number, near: boolean) => (p: Person): boolean => (near ? h >= 20 || h < 6 : h === 20 && traitLevel(p) > 1);
function hour(w: World, land: LandId, near: boolean): Effect[] {
  const s = sliceOf(w); const late = lateBy(hourOf(w.t), near); const grows = holds(w).grows; const here = peopleIn(w, land); if (!here.length) return [];
  const lift = { ...s.lift }; let hours = s.hours; let dusk = s.dusk; const all: At[] = []; const busy = new Map<number, At[]>(); const led: Map<number, At[]>[] = [new Map(), new Map(), new Map()];
  const more = (p: Person): void => { if (!grows) return; if (hours === s.hours) hours = { ...hours }; hours[p.id] = (hours[p.id] ?? 0) + 1; };
  for (const p of here) {
    delete lift[p.id]; if (p.down !== null || still(w, p)) continue; const does = p.plan?.steps[0]?.do; const at = does === 'act';
    if (p.trait === 'hardy' && (p.mask !== 0 || (does !== undefined && does !== 'wait' && does !== 'sleep'))) more(p); // walking by hand is doing something too
    if (!at) { if (p.trait === 'charismatic') lift[p.id] = ALONE; continue; }
    const a: At = { p, c: placeOf(w, p) }; all.push(a); put(busy, a);
    if (p.trait === 'charismatic') put(led[traitLevel(p) - 1], a);
    else if (p.trait === 'hardy') { if (grows && late(p)) { if (dusk === s.dusk) dusk = { ...dusk }; dusk[p.id] = (dusk[p.id] ?? 0) + 1; } }
    else { const t = w.towns[p.town]; if (p.trip !== null || !t || t.land !== land || apart2(a.c, t.at) > FAR) more(p); }
  }
  for (const a of all) {
    const by = beside(led[2], a) ? 3 : beside(led[1], a) ? 2 : beside(led[0], a) ? 1 : 0; const p = a.p; if (by) lift[p.id] = LIFTS[by - 1];
    if (p.trait === 'charismatic') { if (by || beside(busy, a)) more(p); else lift[p.id] = ALONE; }
  }
  return [{ do: 'slice', value: { ...s, hours, dusk, lift } }];
}

/* ---- every morning ---- */
/** What a day is worth. */
function worth(s: Slice, p: Person): number {
  const n = (s.hours[p.id] ?? 0) >= NEEDS[p.trait] ? 1 : 0; return Math.min(MOST, n + (p.trait === 'hardy' ? s.dusk[p.id] ?? 0 : 0));
}
function dawn(w: World, land: LandId): Effect[] {
  const s = sliceOf(w); const here = peopleIn(w, land); if (!here.length) return []; const now = holds(w); const out: Effect[] = []; const today = dayOf(w.t); const told = { ...s.told };
  /* whoever is gone is left out; whoever is in another land, or stands still, keeps theirs until their next morning */
  const rest = (r: Record<PersonId, number>): Record<PersonId, number> => { const o: Record<PersonId, number> = {}; for (const i in r) { const p = w.people[i as PersonId]; if (p && (p.land !== land || still(w, p))) o[p.id] = r[p.id]; } return o; };
  /* The page shows the newest line of weight 2 or more. So in a town that is being played one is said a morning, and only when that morning has nothing else to say; the others wait for theirs. Of everybody else it is only noted. */
  const played = steered(w).map((p) => p.stays ?? p.town); let said = w.news.some((n) => n.t === w.t && n.weight > 1);
  const hungry: Person[] = [];
  for (const p of here) {
    if (still(w, p)) continue; const n = worth(s, p); const was = p.traitPoints; const points = Math.max(0, Math.min(100, was + (n > 0 ? (now.grows ? n : 0) : now.shrinks ? -1 : 0)));
    if (points !== was) out.push({ do: 'person', who: p.id, set: { traitPoints: points } });
    const level = traitLevel({ ...p, traitPoints: points }); if (level > (told[p.id] ?? 1)) { // once for each level: it may go down and up again
      const own = played.includes(p.stays ?? p.town); if (w.away === null && !(own && said)) { told[p.id] = level; said ||= own; out.push({ do: 'news', weight: own ? 2 : 1, who: [p.id], at: placeOf(w, p), land, say: { key: `traits/${p.trait}-${level}`, with: { name: p.name } } }); }
    }
    if (p.trait === 'hardy' && now.eats && (today + num(p.id)) % EVERY === 0) hungry.push(p);
  }
  const over = second(w, land, hungry, s.over, out); for (const m of [told, over]) for (const i in m) if (!w.people[i as PersonId]) delete m[i as PersonId];
  return [...out, { do: 'slice', value: { hours: rest(s.hours), dusk: rest(s.dusk), lift: s.lift, over, told } }];
}
/** The hardy eat once more every fourth day: what is left of the last second meal, then loads from the first table that has any, the plainest first. With nothing there they go without, and nothing comes of it. */
function second(w: World, land: LandId, who: readonly Person[], had: Slice['over'], out: Effect[]): Slice['over'] {
  const over = { ...had }; if (!who.length) return over; const left = new Map<Goods, Goods>(); const spots = new Map<string, Goods[]>();
  const rest = (g: Goods): Goods => { let r = left.get(g); if (!r) left.set(g, r = { ...g }); return r; };
  for (const p of who) {
    let l: Goods[]; if (p.trip) l = tables(w, p); else { const key = `${placeOf(w, p)}|${p.stays}|${p.town}`; let at = spots.get(key); if (!at) spots.set(key, at = tables(w, p).slice(0, -1)); l = [...at, p.load]; }
    let has = over[p.id] ?? 0; while (has < MEAL) { const g = l.find((x) => EDIBLE.some((k) => rest(x)[k])); if (!g) break; const r = rest(g); const k = EDIBLE.find((x) => r[x])!; r[k]! -= 1; has += FEEDS[k]!; }
    if (has >= MEAL) has -= MEAL; if (has) over[p.id] = has; else delete over[p.id];
  }
  if (!left.size) return over;
  const less = (at: ThingId | PersonId, g: Goods | undefined): void => { const r = g && left.get(g); if (r) for (const k of EDIBLE) { const n = (r[k] ?? 0) - (g[k] ?? 0); if (n) out.push({ do: 'goods', at, what: k as Good, n }); } };
  for (const x of thingsOf(w, land)) less(x.id, x.holds); for (const p of peopleIn(w, land)) less(p.id, p.load); return over;
}

export const part: Part = {
  name: 'traits', version: 1, things: {}, text, hour, dawn,
  helps: (w, p) => (w.slices.traits as Slice | undefined)?.lift?.[p.id] ?? 100,
};
export const offers = { level: (w: World, who: PersonId): 1 | 2 | 3 => { const p = w.people[who]; return p ? traitLevel(p) : 1; } };

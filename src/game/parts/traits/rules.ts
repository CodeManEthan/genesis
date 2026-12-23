/* What somebody is like: how it grows by being used, how it shrinks when it is not, and what it does for others. `Person.trait` itself is set when they join and never changes.
 * The core has the quicker walk and the price of the adventurous, and the slower hunger of the hardy; work, night, homes and lead ask `level`. */
import { MEAL, FEEDS, WIDE, type Cell, type Effect, type Good, type Goods, type LandId, type Part, type Person, type PersonId, type Squad, type ThingId, type Trait, type World } from '../../types.ts';
import { EDIBLE, apart2, dayOf, hourOf, peopleIn, placeOf, ranked, steered, still, storesOf, tables, thingsOf, traitLevel } from '../../core.ts';
import { text } from './words.ts';

/* ---- what is kept ----
 * Every part's slice is copied whole each time it is given back, and this one is given back every hour for every land. Records of thousands of names took a third of all the time there was,
 * so each land has its people in one text, a row for each about whom there is something to say, and only the land whose hour it is has to be read. */
/** `hours`: hours that count today. `dusk`: of the hardy, hours at work after dark. `lift`: how well they work until the next hour, 100 is plain. `over`: portions left from a second meal, for the next one. `told`: the highest level that has been news. */
export interface Row { hours: number; dusk: number; lift: number; over: number; told: number }
/** `lands`: "8 12 0 100 0 1,9 3 0 110 0 1" is p8 and p9, each with their row. `gone`: the rows of whoever has left a land and has not been met in another yet; a sixth number is the day whose morning the land they left has seen to. */
export interface Slice { lands: Record<LandId, string>; gone: Record<PersonId, string> }
type Rows = Map<PersonId, Row>;
const FIELDS = 5; const NEW: Readonly<Row> = { hours: 0, dusk: 0, lift: 100, over: 0, told: 1 };
const plain = (r: Row): boolean => r.hours === 0 && r.dusk === 0 && r.lift === 100 && r.over === 0 && r.told === 1;
/** A missing slice, or one without some of it, reads as empty. */
function sliceOf(w: World): Slice { const s = w.slices.traits as Partial<Slice> | undefined; return { lands: s?.lands ?? {}, gone: s?.gone ?? {} }; }
const write = (r: Row): string => `${r.hours} ${r.dusk} ${r.lift} ${r.over} ${r.told}`;
function read(text: unknown): Rows {
  const out: Rows = new Map(); if (typeof text !== 'string' || !text) return out; const n = [0, 0, 0, 0, 0, 0]; let at = 0;
  for (let i = 0; i <= text.length; i++) {
    const c = i < text.length ? text.charCodeAt(i) : 44; if (c >= 48 && c <= 57) n[at] = n[at] * 10 + c - 48;
    else if (c === 32 && at < FIELDS) n[++at] = 0; else { if (at === FIELDS) out.set(`p${n[0]}`, { hours: n[1], dusk: n[2], lift: n[3], over: n[4], told: n[5] }); at = 0; n[0] = 0; }
  }
  return out;
}
/** The rows of a land, once its people are known: whoever has left it goes to `gone`, whoever has come is taken from there, and nobody is kept who is no more. */
function rowsOf(w: World, s: Slice, land: LandId): { rows: Rows; gone: Slice['gone']; had: Set<PersonId> } {
  const had = new Set<PersonId>(); const rows = rowsIn(s, land); last.delete(land); /* they are changed now, and no longer what the text says */ let gone = s.gone; const own = (): void => { if (gone === s.gone) gone = { ...gone }; };
  for (const [i, r] of rows) if (w.people[i]?.land !== land) { rows.delete(i); if (w.people[i]) { own(); const old = read(`0 ${gone[i] ?? write(NEW)}`).get('p0') ?? NEW; gone[i] = write(both(old, r)); } }
  for (const k in gone) { const i = k as PersonId; const p = w.people[i]; if (p && p.land !== land) continue; const r = p && read(`0 ${gone[i]}`).get('p0'); if (r) rows.set(i, both(rows.get(i) ?? NEW, r)); if (r && Number(gone[i].split(' ')[FIELDS]) === dayOf(w.t)) had.add(i); own(); delete gone[i]; }
  return { rows, gone, had };
}
/** Whoever crossed since the last hour of the land they left still has their row there. A morning looks for it, so that a day of work is not taken for an idle one. */
function fetched(w: World, s: Slice, land: LandId, rows: Rows): Slice {
  let lands = s.lands; for (const l of Object.keys(s.lands) as LandId[]) if (l !== land) {
    const all = read(s.lands[l]); let some = false; for (const [i, r] of all) if (w.people[i]?.land === land) { rows.set(i, both(rows.get(i) ?? NEW, r)); all.delete(i); some = true; }
    if (some) lands = { ...lands, [l]: textOf(all) };
  }
  return lands === s.lands ? s : { lands, gone: s.gone };
}
const both = (a: Row, b: Row): Row => ({ hours: a.hours + b.hours, dusk: a.dusk + b.dusk, lift: 100, over: a.over + b.over, told: Math.max(a.told, b.told) });
/** Whoever there is nothing to say about goes out of the rows as well: read again from the text they would not be there. */
function textOf(rows: Rows): string { let text = ''; for (const [i, r] of rows) if (plain(r)) rows.delete(i); else text += `${text ? ',' : ''}${i.slice(1)} ${write(r)}`; return text; }
function given(s: Slice, land: LandId, rows: Rows, gone: Slice['gone'], was = s): Effect[] {
  const text = textOf(rows); last.set(land, { text, rows }); if (s === was && text === (s.lands[land] ?? '') && gone === s.gone) return []; const lands = { ...s.lands }; if (text) lands[land] = text; else delete lands[land]; return [{ do: 'slice', value: { lands, gone } }];
}
/** The rows of a land as they were last written or read: only the text says what they are, so with another text they are read again. */
const last = new Map<LandId, { text: string; rows: Rows }>();
function rowsIn(s: Slice, land: LandId): Rows { const text = s.lands[land] ?? ''; const had = last.get(land); if (had && had.text === text) return had.rows; const rows = read(text); last.set(land, { text, rows }); return rows; }
/** How well somebody works until the next hour. */
export function liftOf(w: Readonly<World>, p: Person): number { const s = w.slices.traits as Slice | undefined; return s?.lands ? rowsIn(s, p.land).get(p.id)?.lift ?? 100 : 100; }

/* ---- what traits do while the game is closed ----
 * The foundation decides nothing about it. This is a choice, it stands here and nowhere else, and it may change. */
const OPEN = { grows: true, shrinks: true, eats: true, says: true };
/** All of it goes on as it is, but nothing is said: a new level is news once somebody is back. Only for whoever stands still with a trip nothing passes, open or closed. */
const CLOSED: typeof OPEN = { grows: true, shrinks: true, eats: true, says: false };
const holds = (w: World): typeof OPEN => (w.away === null ? OPEN : CLOSED);

const BESIDE = 72; // 8.5 cells, squared
const FAR = 289; // 17 cells, squared
const LIFTS = [110, 115, 120] as const; const ALONE = 95; // a charismatic person's own work with nobody beside them
const NEEDS: Record<Trait, number> = { adventurous: 1, hardy: 5, charismatic: 4 }; // hours in a day that make it count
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
/** On the way somewhere with a trip, and no longer only gathering for it at home. */
const away = (w: World, p: Person): boolean => { const t = p.trip === null ? undefined : w.trips[p.trip]; return !!t && t.stage !== 'meet'; };
/** Is a squad under way? Ordered to go it holds once it is there, and ordered to meet it stands once they are near. Behind a leader it goes when they do, and behind another squad when that one does. */
function moves(w: World, q: Squad, deep = 8): boolean {
  const h = w.people[q.who[0]]; const o = q.order.do; if (!h || o === 'hold' || o === 'camp' || o === 'work') return false; if (o === 'meet' && q.order.do === 'meet' && !h.by) { const f = w.squads[q.order.squad]; return !!f && f.land === q.land && apart2(f.trail[0], q.trail[0]) > 16; } if (o === 'go' && !h.by) return true;
  const up = o === 'follow' && !h.by && q.under ? w.squads[q.under] : undefined; return up && up.land === q.land && deep > 0 ? moves(w, up, deep - 1) : h.mask !== 0 || h.plan?.steps[0]?.do === 'go';
}
/** In the ranks of a squad that is under way: no plan of their own, but their legs know it. */
const marches = (w: World, p: Person): boolean => !!p.squad && ranked(w, p) && moves(w, w.squads[p.squad]);
function hour(w: World, land: LandId, near: boolean): Effect[] {
  const s = sliceOf(w); const late = lateBy(hourOf(w.t), near); const grows = holds(w).grows; const here = peopleIn(w, land); const { rows, gone, had } = rowsOf(w, s, land);
  for (const r of rows.values()) r.lift = 100; const row = (p: Person): Row => { let r = rows.get(p.id); if (!r) rows.set(p.id, r = { ...NEW }); return r; };
  const all: At[] = []; const busy = new Map<number, At[]>(); const led: Map<number, At[]>[] = [new Map(), new Map(), new Map()]; const more = (p: Person): void => { if (grows) row(p).hours++; };
  for (const p of here) {
    if (p.down !== null || still(w, p)) continue; const does = p.plan?.steps[0]?.do; const at = does === 'act'; const active = (does !== undefined && does !== 'wait' && does !== 'sleep') || p.mask !== 0 || marches(w, p); // walking by hand and in the ranks is doing something too
    if (active && (p.trait === 'hardy' || (p.trait === 'adventurous' && !at && away(w, p)))) more(p);
    if (!at) { if (p.trait === 'charismatic') row(p).lift = ALONE; continue; }
    const a: At = { p, c: placeOf(w, p) }; all.push(a); put(busy, a);
    if (p.trait === 'charismatic') put(led[traitLevel(p) - 1], a);
    else if (p.trait === 'hardy') { if (grows && late(p)) row(p).dusk++; }
    else { const t = w.towns[p.town]; if (away(w, p) || !t || t.land !== land || apart2(a.c, t.at) > FAR) more(p); }
  }
  for (const a of all) {
    const by = beside(led[2], a) ? 3 : beside(led[1], a) ? 2 : beside(led[0], a) ? 1 : 0; const p = a.p; if (by) row(p).lift = LIFTS[by - 1];
    if (p.trait === 'charismatic') { if (by || beside(busy, a)) more(p); else row(p).lift = ALONE; }
  }
  const fed = holds(w).eats ? second(w, land, hourOf(w.t) === 6 ? here : here.filter((p) => had.has(p.id)), rows) : []; /* at 6, and whoever was between two lands then when they arrive */ return [...fed, ...given(s, land, rows, gone)];
}

/* ---- every morning ---- */
/** What a day is worth. */
const worth = (r: Row, p: Person): number => Math.min(MOST, (r.hours >= NEEDS[p.trait] ? 1 : 0) + (p.trait === 'hardy' ? r.dusk : 0));
function dawn(w: World, land: LandId): Effect[] {
  const kept = sliceOf(w); const here = peopleIn(w, land); const now = holds(w); const out: Effect[] = []; const old = [...rowsIn(kept, land).keys()]; const { rows, gone, had } = rowsOf(w, kept, land); const s = fetched(w, kept, land, rows);
  const judge = (p: Person, r: Row): number => { const n = worth(r, p); const was = p.traitPoints; const points = Math.max(0, Math.min(100, was + (n > 0 ? (now.grows ? n : 0) : now.shrinks ? -1 : 0))); r.hours = r.dusk = 0; if (points !== was) out.push({ do: 'person', who: p.id, set: { traitPoints: points } }); return points; };
  /* Whoever left has this morning here, if the land they are in has not fetched their row by now. It is marked, so that they do not have it there once more. */
  for (const i of old) { const p = w.people[i]; const r = p && p.land !== land && !still(w, p) ? read(`0 ${gone[i]}`).get('p0') : undefined; if (r) { judge(p, r); gone[i] = `${write(r)} ${dayOf(w.t)}`; } }
  /* The page shows the newest line of weight 2 or more. So in a town that is being played one is said a morning, and only when that morning has nothing else to say; the others wait for theirs. Of everybody else it is only noted: thousands of lines that nobody sees would push out the ones somebody does. */
  const played = steered(w).map((p) => p.stays ?? p.town); let said = w.news.some((n) => n.t === w.t && n.weight > 1);
  for (const p of here) {
    if (still(w, p) || p.lived > w.t || had.has(p.id)) continue; /* they had this morning in the land they came from */ const r = rows.get(p.id) ?? { ...NEW }; const points = judge(p, r);
    const level = traitLevel({ ...p, traitPoints: points }); if (level > r.told) { // once for each level: it may go down and up again
      const own = played.includes(p.stays ?? p.town); if (now.says && !(own && said)) { r.told = level; rows.set(p.id, r); if (own) { said = true; out.push({ do: 'news', weight: 2, who: [p.id], at: placeOf(w, p), land, say: { key: `traits/${p.trait}-${level}`, with: { name: p.name } } }); } }
    }
  }
  return [...out, ...given(s, land, rows, gone, kept)];
}
const again = (p: Person, day: number): boolean => p.trait === 'hardy' && (day + num(p.id)) % EVERY === 0;
/** Houses stand up to 22 cells from the store, and at 6 whoever has their bed out there is still by it: they eat from the stores of their town, the nearest first. */
const houseOf = (w: World, p: Person): Goods[] => { const t = p.stays ?? p.town; const stores = storesOf(w, t).filter((x) => x.holds && x.land === p.land); if (!stores.length) return []; const c = placeOf(w, p); return thingsOf(w, p.land).some((x) => x.beds && x.town === t && apart2(x.at, c) <= 9) ? [...stores].sort((a, b) => apart2(a.at, c) - apart2(b.at, c) || num(a.id) - num(b.id)).map((x) => x.holds!) : []; };
/** The hardy eat once more every fourth day, in the hour after the morning's meal, so that nobody goes without theirs for it: what is left of the last second meal, then loads from the first table that has any, the plainest first. With nothing there they go without, and nothing comes of it. */
function second(w: World, land: LandId, here: readonly Person[], rows: Rows): Effect[] {
  const today = dayOf(w.t); const out: Effect[] = []; const who = here.filter((p) => p.trait === 'hardy' && again(p, today) && !still(w, p) && p.lived <= w.t); if (!who.length) return out; const left = new Map<Goods, Goods>(); const spots = new Map<string, Goods[]>();
  const rest = (g: Goods): Goods => { let r = left.get(g); if (!r) left.set(g, r = { ...g }); return r; };
  for (const p of who) {
    let l: Goods[]; if (p.trip) l = tables(w, p); else { const key = `${placeOf(w, p)}|${p.stays}|${p.town}`; let at = spots.get(key); if (!at) spots.set(key, at = tables(w, p).slice(0, -1)); l = [...at, ...(at.length ? [] : houseOf(w, p)), p.load]; }
    const row = rows.get(p.id) ?? { ...NEW }; let has = row.over; while (has < MEAL) { const g = l.find((x) => EDIBLE.some((k) => rest(x)[k])); if (!g) break; const r = rest(g); const k = EDIBLE.find((x) => r[x])!; r[k]! -= 1; has += FEEDS[k]!; }
    if (has >= MEAL) has -= MEAL; row.over = has; rows.set(p.id, row);
  }
  if (!left.size) return out;
  const less = (at: ThingId | PersonId, g: Goods | undefined): void => { const r = g && left.get(g); if (r) for (const k of EDIBLE) { const n = (r[k] ?? 0) - (g[k] ?? 0); if (n) out.push({ do: 'goods', at, what: k as Good, n }); } };
  for (const x of thingsOf(w, land)) less(x.id, x.holds); for (const p of peopleIn(w, land)) less(p.id, p.load); return out;
}

export const part: Part = {
  name: 'traits', version: 2, things: {}, text, hour, dawn,
  helps: (w, p, kind) => (kind === 'homes/rested' ? 100 : liftOf(w, p)), // nobody sleeps faster for company
};
export const offers = { level: (w: World, who: PersonId): 1 | 2 | 3 => { const p = w.people[who]; return p ? traitLevel(p) : 1; }, again: (w: World, who: PersonId): boolean => { const p = w.people[who]; return !!p && holds(w).eats && again(p, dayOf(w.t) + 1); } };

import type { PersonState } from '../../../art-people.ts';
import { BUILDS, builtOf } from '../../building.ts';
import { filled, fills, isGrown, loads, peopleIn, placeOf } from '../../core.ts';
import { offers } from '../../offers.ts';
import { GOODS, type Person, type PersonId, type Thing, type ThingId, type TownId, type World } from '../../types.ts';
import { cellPx, letterAt, pxOfTile } from '../../page/ground.ts';
import type { Painter, Shift, Stamp, View } from '../../page/types.ts';
import { DIPPING, PAIL, PAIL_HUNG, ROLL, ROLL_HIGH, barrelPic, both, burden, chipsPic, dustPic, housePic, matPic, shelterPic, signPic, sitePic, smallSitePic, stackPic, sticksPic, type Fill, type HouseLook } from './art.ts';

const num = (id: string): number => Number(id.slice(1));
/** Where somebody is lying, by night or by day: a house, a fire, or null for the bare ground. Undefined: they are up. */
export function lying(p: Person): ThingId | null | undefined {
  if (p.mask) return undefined; const s = p.plan?.steps; if (s?.[0]?.do === 'sleep') return s[0].at; return s?.[0]?.do === 'act' && s[0].act.kind === 'homes/rested' ? (s[0].act.on as ThingId) : undefined;
}

/* ---- looked at once a tick, or once in a while ---- */
/** Without water: from the evening they got none until the next. */
export const thirsty = (w: Readonly<World>, p: Person): boolean => { const s = w.slices.homes as Partial<Record<'dry' | 'thirsty', Record<PersonId, 1>>> | undefined; return !!(s?.dry?.[p.id] || s?.thirsty?.[p.id]); };
interface Seen { t: number; within: Map<string, number>; busy: Map<string, number>; roofless: Set<PersonId>; land: string }
const kept = new WeakMap<object, Seen>();
/** In which houses how many lie, who builds where, and who has no bed. */
function seen(v: View): Seen {
  let m = kept.get(v.w); if (m && m.t === v.w.t && m.land === v.land) return m; const here = peopleIn(v.w, v.land); const old = m && m.land === v.land && Math.floor(m.t / 40) === Math.floor(v.w.t / 40) ? m.roofless : null; m = { t: v.w.t, within: new Map(), busy: new Map(), roofless: old ?? roofless(v.w, here), land: v.land };
  for (const p of here) { const at = lying(p); if (at) m.within.set(at, (m.within.get(at) ?? 0) + 1); const s = p.plan?.steps[0]; if (s?.do === 'act' && s.act.kind === 'homes/build' && !p.mask) m.busy.set(String(s.act.on), (m.busy.get(String(s.act.on)) ?? 0) + 1); }
  kept.set(v.w, m); return m;
}
/** Whoever the beds of their town do not go round to: those with a bed of last evening have one, then by number. */
export function roofless(w: Readonly<World>, here: readonly Person[]): Set<PersonId> {
  const out = new Set<PersonId>(); if (!offers.life.met(w as World)) return out; const { beds } = (w.slices.homes as { beds?: Record<PersonId, ThingId> } | undefined) ?? {}; const by = new Map<TownId, Person[]>(); for (const p of here) if (!p.trip) { const t = p.stays ?? p.town; const l = by.get(t); if (l) l.push(p); else by.set(t, [p]); }
  for (const [t, l] of by) { const n = offers.homes.beds(w as World, t); if (n >= l.length) continue; const has = (p: Person): boolean => !!beds?.[p.id] && !!w.things[beds[p.id]]?.beds; l.sort((a, b) => Number(has(b)) - Number(has(a)) || num(a.id) - num(b.id)); for (const p of l.slice(n)) out.add(p.id); }
  return out;
}

/* ---- a piece drops into its place ---- */
const grown = new WeakMap<object, Map<string, { n: number; at: number }>>(); const DROP = 0.5; // seconds
/** How long ago, in seconds, this spot last had a piece more; the page's own memory, and nothing the rules know. */
function since(v: View, x: Thing, n: number): number {
  let m = grown.get(v.w); if (!m) { m = new Map(); grown.set(v.w, m); } const k = `${x.land}|${x.at}`; const had = m.get(k); if (!had) { m.set(k, { n, at: -9 }); return 9; } if (had.n !== n) { had.at = n > had.n ? v.clock : -9; had.n = n; } return v.clock - had.at;
}
function dropped(v: View, x: Thing, n: number, great: boolean, px: number, py: number): { down: number; dust: Stamp[] } {
  const s = since(v, x, n); if (s < 0 || s >= DROP) return { down: 0, dust: [] }; const f = Math.floor((s / DROP) * 6); return { down: f === 0 ? 3 : f === 1 ? 1 : 0, dust: [{ pic: dustPic(f, great), x: px, y: py, foot: py + 13 }] };
}

const spot = (v: View, x: Thing): [number, number] => { const { gx, gy } = v.at(x.at); return pxOfTile(gx, gy); };
function house(v: View, x: Thing): Stamp[] {
  const [px, py] = spot(v, x); const n = num(x.id); const lit = v.dark > 0.35; const asleep = Math.min(3, seen(v).within.get(x.id) ?? 0); const look: HouseLook = { seed: n, lit, asleep, smoke: asleep && v.reach !== 'wide' ? Math.floor(v.clock * 8 + n * 3) % 8 : -1, rough: x.n.grade === 'rough' };
  const { down, dust } = dropped(v, x, 12, true, px, py); return [{ pic: housePic(look), x: px, y: py - down, foot: py }, ...dust];
}
/** Anything but a house: what of it is up, what lies there for it, and chips while somebody is at it. */
function smallSite(v: View, x: Thing): Stamp[] {
  const what = builtOf(x); if (what === 'house') return []; const { of, n: all } = BUILDS[what]; const [px, py] = spot(v, x); const n = Math.max(0, Math.min(all - 1, Number(x.n.built ?? 0))); const { down, dust } = dropped(v, x, n, false, px, py); const has = x.holds?.[of] ?? 0; const hands = seen(v).busy.get(x.id) ?? 0;
  return [{ pic: smallSitePic(what, n, all), x: px, y: py - down, foot: py }, ...dust, ...(has ? [{ pic: of === 'wood' ? stackPic(Math.min(12, has)) : sticksPic(has), x: px - 34, y: py + 8 }] : []), ...(hands && v.reach === 'close' ? [{ pic: chipsPic(Math.floor(v.clock * 10) % 8), x: px + 10, y: py + 4, foot: py + 9 }] : [])];
}
function site(v: View, x: Thing): Stamp[] {
  if (builtOf(x) !== 'house') return smallSite(v, x);
  const [px, py] = spot(v, x); const n = Math.max(0, Math.min(11, Number(x.n.built ?? 0))); const { down, dust } = dropped(v, x, n, false, px, py); const wood = Math.min(12, x.holds?.wood ?? 0); const out: Stamp[] = [{ pic: sitePic(n, num(x.id)), x: px, y: py - down, foot: py }, ...dust];
  if (wood) out.push({ pic: stackPic(wood), x: px - 40, y: py + 14 }); const hands = seen(v).busy.get(x.id) ?? 0; if (hands && v.reach === 'close') for (let i = 0; i < Math.min(2, hands); i++) out.push({ pic: chipsPic(Math.floor(v.clock * 10 + i * 4) % 8), x: px + (i ? -20 : 12), y: py + (i ? 4 : 8), foot: py + 9 }); return out;
}
export const fillOf = (x: Thing): Fill => { const n = filled(x); const all = x.room ?? 40; return !n ? 'dry' : n * 3 < all ? 'low' : n * 5 < all * 4 ? 'half' : 'full'; };

/** How somebody without a bed, without rest or without water is to be known: a roll on their back, a bent back and a slow drag of the feet, an empty pail. */
function drawnAs(v: View, p: Person): Partial<PersonState> & Shift {
  if (p.down !== null) return {}; const w = v.w; const at = lying(p); const grown = isGrown(w as World, p); const dry = grown && thirsty(w, p); // a pail and a roll are as big as a child
  if (at !== undefined) {
    const x = at ? w.things[at] : null; if (x?.beds) return { hide: true }; const cold = !x || (x.kind !== 'homes/shelter' && !!x.light && x.light.to >= 0 && x.light.to <= w.t); const beat = Math.floor(v.clock * 9 + num(p.id) * 5);
    return { act: 'sleep', ...(dry ? { over: PAIL } : {}), ...(cold && beat % 27 < 8 ? { dx: beat % 2 } : {}) }; // whoever is cold shivers now and then
  }
  if (p.pulls) return {}; /* drawn as one with the cart, by `hands` */ const s = p.mask ? undefined : p.plan?.steps[0]; const n = fills(p.load); const what = GOODS.find((g) => p.load[g]); const bag = p.back === 'pack' || p.hand === 'sack';
  let sign = grown && seen(v).roofless.has(p.id) ? (p.back === 'pack' ? ROLL_HIGH : ROLL) : undefined; if (dry) sign = both(sign, n ? PAIL_HUNG : PAIL);
  if (s?.do === 'act') {
    const on = s.act.on; const c = typeof on === 'string' ? w.things[on]?.at : on; const dx = c === undefined ? 0 : cellPx(c)[0] - pxOfTile(v.where(p).gx, v.where(p).gy)[0]; const turn = Math.abs(dx) < 3 ? {} : { faceRight: dx > 0 }; const over = sign ? { over: sign } : {};
    if (s.act.kind === 'homes/draw' || s.act.kind === 'homes/drink') return { act: 'tired', ...(s.act.kind === 'homes/draw' ? { over: DIPPING } : {}), faceRight: waterRight(v, p) }; if (s.act.kind === 'hands/hunt') return over; if (s.act.kind === 'hands/pack') return {}; /* their sewing is laid over them, and only one of the two would be seen */
    if (p.worn && (v.clock + num(p.id) * 1.7) % 4 < 1.4) return { act: 'tired', grass: undefined, ...over }; // every few seconds they have to stop and lean on their knees
    if (s.act.kind === 'homes/mark' || s.act.kind === 'homes/clear') return { act: 'hammer', ...turn, ...over }; if (s.act.kind === 'homes/build') { const x = w.things[on as ThingId]; /* gone in the moment it is finished */ return { act: x && Number(x.n.built ?? 0) < 2 && builtOf(x) !== 'basket' ? 'dig' : 'hammer', ...turn, ...over }; } return over;
  }
  if (p.worn) { if (p.load.wood || p.back === 'pack') sign = both(sign, burden(p.back === 'pack' ? 'pack' : 'wood', n)); return { act: 'tired', load: undefined, ...(sign ? { over: sign } : {}) }; }
  return sign ? { over: sign } : {};
}
/** Which side of somebody the water is on. */
function waterRight(v: View, p: Person): boolean { const c = placeOf(v.w, p); for (let d = 1; d < 4; d++) { if ('~:='.includes(letterAt(v.w, v.land, c + d))) return true; if ('~:='.includes(letterAt(v.w, v.land, c - d))) return false; } return true; }

/** Mats under whoever lies by a fire: the roll they carry by day. On the bare ground there is none. */
function mats(v: View): Stamp[] {
  if (v.reach === 'wide') return []; const out: Stamp[] = []; for (const p of v.shown) { const at = lying(p); const x = at ? v.w.things[at] : null; if (!x || x.beds) continue; const { gx, gy } = v.where(p); const [px, py] = pxOfTile(gx, gy); out.push({ pic: matPic(v.how(p).faceRight !== false), x: px, y: py }); } return out;
}
export const painters: Painter[] = [{
  kinds: ['homes/house', 'homes/site', 'homes/barrel', 'homes/shelter', 'homes/sign'],
  things: (v, x): Stamp[] => { if (x.kind === 'homes/house') return house(v, x); if (x.kind === 'homes/site') return site(v, x); const [px, py] = spot(v, x); if (x.kind === 'homes/shelter') return [{ pic: shelterPic(), x: px, y: py, foot: py - 4 }]; /* whoever lies there lies before it */ return [{ pic: x.kind === 'homes/sign' ? signPic(!!(x.town && v.w.towns[x.town]?.name)) : barrelPic(fillOf(x)), x: px, y: py }]; },
  ground: mats, person: drawnAs,
}];

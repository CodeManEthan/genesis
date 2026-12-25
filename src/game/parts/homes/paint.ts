import type { PersonState } from '../../../art-people.ts';
import { BUILDS, builtOf, isDown, isLine, madeOf, perOf, piecesOf, type Built } from '../../building.ts';
import { cellsOf, filled, fills, isGrown, loads, peopleIn, placeOf, thingsOf } from '../../core.ts';
import { offers } from '../../offers.ts';
import { GOODS, type Person, type PersonId, type Thing, WIDE, type Cell, type LandId, type ThingId, type TownId, type World } from '../../types.ts';
import { cellPx, letterAt, pxOfTile } from '../../page/ground.ts';
import { placePic } from '../../page/placing.ts';
import type { Light } from '../../../light.ts';
import type { Painter, Pic, Shift, Stamp, View } from '../../page/types.ts';
import { DIPPING, PAIL, PAIL_HUNG, ROLL, ROLL_HIGH, barrelPic, both, burden, chipsPic, forgePic, type ForgeLook, dustPic, housePic, matPic, shelterPic, signPic, sitePic, smallSitePic, stackPic, sticksPic, type Fill, type HouseLook } from './art.ts';
import { badPic, crossPic, fenceStamps, ropesPic, stonesPic, tinted, wayStamps, type FenceCell, type FenceStamp, type Way } from './art-lines.ts';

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

/* ---- roads and fences, and what is taken down ---- */
interface Lines { v: View; land: LandId; of: readonly (readonly Thing[])[]; n: Thing['n'][]; ways: Stamp[]; pales: Map<ThingId, FenceStamp[]>; downs: Map<ThingId, Thing> }
const lined = new WeakMap<object, Lines>(); const LINED = ['homes/road', 'homes/fence', 'homes/site'] as const;
/** All roads and fences of the land as pictures: worked out again only when one of them, or a mark, is another. */
function lines(v: View): Lines {
  const had = lined.get(v.w); if (had?.v === v) return had; const of = LINED.map((k) => thingsOf(v.w as World, v.land, k)); if (had && had.land === v.land) { let i = 0; if (of.every((l, k) => (l === had.of[k] || l.length === had.of[k].length) && l.every((x) => x.n === had.n[i++])) && i === had.n.length) { had.v = v; return had; } }
  const [roads, fences, sites] = of; const m: Lines = { v, land: v.land, of, n: of.flatMap((l) => l.map((x) => x.n)), ways: [], pales: new Map(), downs: new Map() }; const ways = new Map<Cell, Way>(); const pales = new Map<Cell, FenceCell>(); for (const x of sites) if (isDown(x)) m.downs.set(String(x.n.down) as ThingId, x);
  const turn = (c: Cell): { turn?: 1 | 2 } => { const is = (d: number): boolean => ways.has(c + d) && ways.get(c + d) !== 'gone'; const l = is(1) || is(-1), u = is(WIDE) || is(-WIDE); return ways.has(c) && l !== u ? { turn: l ? 2 : 1 } : {}; }; // a gate stands across the road
  /** How many of its cells are out already, or -1 when nobody takes it down. */
  const out = (x: Thing): number => { const y = m.downs.get(x.id); return y ? Number(y.n.built ?? 0) : -1; };
  for (const x of [...roads].sort((a, b) => Number(!!a.n.stone) - Number(!!b.n.stone))) { const k = out(x); const is = x.n.stone ? 'stone' : 'earth'; cellsOf(x).forEach((c, i) => ways.set(c, k < 0 ? is : i < k ? 'gone' : `${is}-off`)); }
  for (const x of sites) if (isLine(x) && !isDown(x) && builtOf(x) !== 'fence') { const n = Number(x.n.built ?? 0); const k = out(x); const stone = builtOf(x) === 'stone'; cellsOf(x).forEach((c, i) => { if (i < k) { if (!ways.has(c)) ways.set(c, 'gone'); } else if (i < n) ways.set(c, `${stone ? 'stone' : 'earth'}${k < 0 ? '' : '-off'}`); else if (k < 0) ways.set(c, stone ? 'mark-stone' : 'mark'); }); }
  const fence = (x: Thing, n: number): void => { const k = out(x); const gates = typeof x.n.gates === 'string' && x.n.gates ? x.n.gates.split(',').map(Number) : []; cellsOf(x).forEach((c, i) => { if (i < k) pales.set(c, { is: 'gone' }); else if (i < n || k < 0) pales.set(c, { is: i >= n ? 'mark' : k < 0 ? 'up' : 'off', ...(gates.includes(c) ? { gate: true, ...turn(c) } : {}) }); }); };
  const pale = sites.filter((x) => isLine(x) && !isDown(x) && builtOf(x) === 'fence'); for (const x of pale) fence(x, Number(x.n.built ?? 0)); for (const x of fences) fence(x, Infinity); for (const x of [...pale, ...fences]) m.pales.set(x.id, fenceStamps(cellsOf(x), pales));
  m.ways = wayStamps(ways); lined.set(v.w, m); return m;
}
/** A gate swings open while somebody stands in it. */
function pales(v: View, x: Thing): Stamp[] {
  const l = lines(v).pales.get(x.id) ?? []; return l.map((s) => (s.open && v.reach !== 'wide' && v.shown.some((p) => { const { gx, gy } = v.where(p); const [px, py] = pxOfTile(gx, gy); return Math.abs(px - s.x) < 15 && Math.abs(py - s.y) < 9; }) ? s.open : s));
}
/** Where the ropes go: how far out their pegs are, and how high they are tied. */
const TIED: Partial<Record<Built, readonly [number, number]>> = { house: [42, 48], store: [28, 24], shelter: [30, 22], sign: [28, 28], barrel: [18, 18], basket: [16, 12], fire: [16, 8], cart: [26, 14], forge: [20, 26] };
/** The mark by which something is taken down: ropes and a red cross over it, and what is out already beside it. Of a line the cross alone, by the first cell that is still there. */
function undoing(v: View, x: Thing): Stamp[] {
  const n = Number(x.n.built ?? 0); const what = builtOf(x); if (isLine(x)) { const l = cellsOf(x); const [px, py] = cellPx(l[Math.min(l.length - 1, Math.max(n, l.length >> 1))]); return [{ pic: crossPic(), x: px, y: py + 5, foot: py + 5 }]; }
  const [px, py] = spot(v, x); const { of } = BUILDS[what]; const back = Math.floor((n * perOf(BUILDS[what])) / 2); const heap = what === 'house' ? [40, 14] : [34, 8]; return [{ pic: ropesPic(...TIED[what]!), x: px, y: py, foot: py + (what === 'house' ? 9 : 3) }, ...(back ? [{ pic: of === 'wood' ? stackPic(Math.min(12, back)) : sticksPic(back), x: px - heap[0], y: py + heap[1] }] : [])];
}
/** What a thing that is being taken down still looks like, or null while it is whole. */
function lessened(v: View, x: Thing): Stamp[] | null {
  const y = lines(v).downs.get(x.id); const n = y ? Number(y.n.built ?? 0) : 0; const what = x.kind === 'homes/site' ? builtOf(x) : madeOf(x); if (!n || !what) return null; const left = Math.max(0, (x.kind === 'homes/site' ? Number(x.n.built ?? 0) : BUILDS[what].n) - n); const [px, py] = spot(v, x);
  return [{ pic: what === 'house' ? sitePic(Math.min(11, left), num(x.id)) : smallSitePic(what, Math.min(BUILDS[what].n - 1, left), BUILDS[what].n), x: px, y: py, foot: what === 'shelter' ? py - 4 : py }];
}
/** What lies at a line for it, beside the way. */
function brought(v: View, x: Thing): Stamp[] { const { of } = BUILDS[builtOf(x)]; const n = x.holds?.[of] ?? 0; const [px, py] = spot(v, x); return n ? [{ pic: of === 'stone' ? stonesPic(n) : sticksPic(n), x: px + 18, y: py + 9 }] : []; }
/** Chips where somebody is at a line. */
const chipped = (v: View, x: Thing): Stamp[] => { if (v.reach !== 'close' || !seen(v).busy.get(x.id)) return []; const l = cellsOf(x); const [px, py] = cellPx(l[Math.min(l.length - 1, Number(x.n.built ?? 0))]); return [{ pic: chipsPic(Math.floor(v.clock * 10) % 8), x: px, y: py + 3, foot: py + 9 }]; };

/* ---- on the plan ---- */
export interface Planned { flat: Stamp[]; standing: Stamp[] } // as in a `Frame`
const plans = new Map<string, Planned>();
/** Something that is only drawn on the plan of a town, as it will look, in green where it fits and in red where it does not. A road or a fence has cells, anything else its spot. `bad`: the cell where a line does not fit. */
export function planned(what: Built, at: Cell | readonly Cell[], o: { ok: boolean; gates?: readonly Cell[]; bad?: Cell }): Planned {
  const cells = typeof at === 'number' ? [at] : at; const key = `${what}|${o.ok ? 1 : 0}|${cells.join()}|${o.gates?.join() ?? ''}|${o.bad ?? ''}`; const had = plans.get(key); if (had) return had; const out = plan(what, cells, o); if (plans.size >= 200) plans.delete(plans.keys().next().value!); plans.set(key, out); return out;
}
function plan(what: Built, cells: readonly Cell[], { ok, gates = [], bad }: { ok: boolean; gates?: readonly Cell[]; bad?: Cell }): Planned {
  const t = ok ? 'ok' : 'no'; const dyed = (l: readonly Stamp[]): Stamp[] => l.map(({ pic, x, y, foot }) => ({ pic: tinted(pic, t), x, y, ...(foot === undefined ? {} : { foot }) })); const ways = (is: Way): Stamp[] => wayStamps(new Map(cells.map((c) => [c, is] as const))); const flat: Stamp[] = []; const standing: Stamp[] = [];
  if (what === 'road' || what === 'stone') flat.push(...dyed(ways(what === 'stone' ? 'stone' : 'earth')), ...ways('edge')); else if (what === 'fence') standing.push(...dyed(fenceStamps(cells, new Map(cells.map((c) => [c, { is: 'up', gate: gates.includes(c) }] as const)))));
  else for (const c of cells) { const [x, y] = cellPx(c); const pic = wholePic(what); flat.push({ pic: placePic(ok, pic.w), x, y }); standing.push(...dyed([{ pic, x, y }])); }
  if (bad !== undefined) { const [x, y] = cellPx(bad); flat.push({ pic: badPic(), x, y }); } return { flat, standing };
}
/** Anything but a line as it will stand there. */
export const wholePic = (what: Built): Pic => (what === 'house' ? housePic({ seed: 1, lit: false, asleep: 0, smoke: -1 }) : what === 'shelter' ? shelterPic() : what === 'sign' ? signPic(true) : what === 'barrel' ? barrelPic('full') : what === 'forge' ? forgePic({ iron: 0, wood: 0, lit: false }) : smallSitePic(what, BUILDS[what].n, BUILDS[what].n));

/** A forge: what lies in it, and a fire while somebody works at it. */
const forgeOf = (v: View, x: Thing): ForgeLook => ({ iron: Math.min(3, x.holds?.iron ?? 0), wood: Math.min(3, x.holds?.wood ?? 0), lit: v.shown.some((p) => { const s = p.plan?.steps[0]; return s?.do === 'act' && s.act.on === x.id && s.act.kind.startsWith('iron/'); }) });
const spot = (v: View, x: Thing): [number, number] => { const { gx, gy } = v.at(x.at); return pxOfTile(gx, gy); };
function house(v: View, x: Thing): Stamp[] {
  const [px, py] = spot(v, x); const n = num(x.id); const lit = v.dark > 0.35; const asleep = Math.min(3, seen(v).within.get(x.id) ?? 0); const look: HouseLook = { seed: n, lit, asleep, smoke: asleep && v.reach !== 'wide' ? Math.floor(v.clock * 8 + n * 3) % 8 : -1, rough: x.n.grade === 'rough' };
  const { down, dust } = dropped(v, x, 12, true, px, py); return [{ pic: housePic(look), x: px, y: py - down, foot: py }, ...dust];
}
/** Anything but a house: what of it is up, what lies there for it, and chips while somebody is at it. */
function smallSite(v: View, x: Thing): Stamp[] {
  const what = builtOf(x); if (what === 'house') return []; const { of } = BUILDS[what]; const all = piecesOf(x); const [px, py] = spot(v, x); const n = Math.max(0, Math.min(all - 1, Number(x.n.built ?? 0))); const { down, dust } = dropped(v, x, n, false, px, py); const has = x.holds?.[of] ?? 0; const hands = seen(v).busy.get(x.id) ?? 0;
  return [{ pic: smallSitePic(what, n, all), x: px, y: py - down, foot: py }, ...dust, ...(has ? [{ pic: of === 'wood' ? stackPic(Math.min(12, has)) : sticksPic(has), x: px - 34, y: py + 8 }] : []), ...(hands && v.reach === 'close' ? [{ pic: chipsPic(Math.floor(v.clock * 10) % 8), x: px + 10, y: py + 4, foot: py + 9 }] : [])];
}
function site(v: View, x: Thing): Stamp[] {
  if (isDown(x)) return [...undoing(v, x), ...(isLine(x) ? chipped(v, x) : [])]; if (isLine(x)) return [...pales(v, x), ...brought(v, x), ...chipped(v, x)]; const less = lessened(v, x); if (less) return less;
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
  kinds: ['homes/house', 'homes/site', 'homes/barrel', 'homes/shelter', 'homes/sign', 'homes/road', 'homes/fence', 'homes/forge'],
  things: (v, x): Stamp[] => { if (x.kind === 'homes/site') return site(v, x); if (x.kind === 'homes/road') return []; if (x.kind === 'homes/fence') return pales(v, x); const less = lessened(v, x); if (less) return less; if (x.kind === 'homes/house') return house(v, x); const [px, py] = spot(v, x); if (x.kind === 'homes/shelter') return [{ pic: shelterPic(), x: px, y: py, foot: py - 4 }]; /* whoever lies there lies before it */ if (x.kind === 'homes/forge') return [{ pic: forgePic(forgeOf(v, x)), x: px, y: py }]; return [{ pic: x.kind === 'homes/sign' ? signPic(!!(x.town && v.w.towns[x.town]?.name)) : barrelPic(fillOf(x)), x: px, y: py }]; },
  ground: (v) => [...lines(v).ways, ...mats(v)], person: drawnAs,
  /* a forge that is worked at lights what is before it, and gives no safety: that would be `Thing.light` */
  lights: (v) => { const out: Light[] = []; if (v.dark > 0) for (const x of v.things) if (x.kind === 'homes/forge' && forgeOf(v, x).lit) { const [px, py] = spot(v, x); out.push({ x: px, y: py + 4, r: 80, squash: 0.5, strength: 0.85, tint: 'torch' }); } return out; },
}];

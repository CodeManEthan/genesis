/* The plan of a town while somebody draws it: what is on it, what is picked, what it comes to, and the one entry it is in the end. It knows no page; whether a piece fits is asked of the part `homes` and never judged here. */
import { BUILDS, builtOf, isDown, isLine, madeOf, perOf, piecesOf, type Built } from '../building.ts';
import { apart2, cellsOf, heartOf, storesOf, thingsOf } from '../core.ts';
import { offers } from '../offers.ts';
import { GOODS, HIGH, WIDE, type Cell, type Good, type LandId, type PlayerId, type Say, type Thing, type ThingId, type TownId, type World } from '../types.ts';

const homes = offers.homes; type Checked = ReturnType<typeof homes.checkPlan>; type Begun = ReturnType<typeof homes.planOn>; export type Fit = Checked['fits'][number]; export type Draft = Parameters<typeof homes.checkPlan>[2]; type Piece = Draft['put'][number];
/** What there is to draw with, in the order of the row at the bottom. */
export const ROW = ['shelter', 'house', 'store', 'barrel', 'fire', 'sign', 'road', 'fence', 'forge'] as const satisfies readonly Built[];
export type Tool = (typeof ROW)[number]; type Run = 'road' | 'fence';
export const isRun = (t: Tool): t is Run => !!BUILDS[t].line;
/** One piece that is drawn. Its number stays, wherever it is moved. A line that has been begun nowhere yet has no cells. */
export interface Drawn { key: number; what: Tool; at?: Cell; cells?: readonly Cell[] }
/** What can be picked: a drawn piece by its number, or a thing of the world; of a road or a fence its first stretch stands for all of it. */
export type Mine = number | ThingId;
/** The piece in the hand: the others as they have been checked, so that each new cell costs one piece and not the whole plan. */
interface Held { d: Drawn; on: Begun; now: Begun | null; fit: Fit | null; stuck: { at: Cell; why: Say | null } | null; aims: boolean; from: { cells: readonly Cell[]; at: Cell } | null; was: { put: readonly Drawn[]; first: readonly Mine[] } } // aims: the first cell of a line is still looked for. from: a whole line is moved from there
export interface Shown { d: Drawn; fit: Fit | null; held: boolean; first: number; stuck: { at: Cell; why: Say | null } | null }

const row = (c: Cell): number => Math.floor(c / WIDE), col = (c: Cell): number => c % WIDE;
/** How far apart two cells are on the screen, squared, in half widths of a cell: a cell is twice as wide as high. */
export const seenApart = (a: Cell, b: Cell): number => ((col(a) - col(b)) * 2) ** 2 + (row(a) - row(b)) ** 2;
const beside = (a: Cell, b: Cell): boolean => Math.abs(col(a) - col(b)) + Math.abs(row(a) - row(b)) === 1;
const LOOP = 8; // cells: from so long on a fence that comes back to where it began is closed there, and not cut back to nothing

export function makePlan(w: World, land: LandId, by: PlayerId) {
  let put: readonly Drawn[] = []; let first: readonly Mine[] = []; const away = new Set<ThingId>(), keep = new Set<ThingId>(); let next = 1; let held: Held | null = null; let known: Checked | null = null; let last: { of: Held; end: Checked } | null = null;
  const piece = (d: Drawn): Piece => (isRun(d.what) ? { what: d.what, cells: [...(d.cells ?? [])] } : { what: d.what, at: d.at });
  const begun = (l: readonly Drawn[]): Begun => l.reduce((b, d) => homes.withPiece(b, piece(d)), homes.planOn(w, by, land, [...away], [...keep]));
  /** With the piece in the hand in it, once that has a place. */
  const all = (): Checked => { if (!known) { known = homes.planEnd(held ? held.now ?? held.on : begun(put)); last = held?.now ? { of: held, end: known } : null; } return known; };
  /** The same while a line goes on under a finger, without asking anew what is closed and where the gates are: those are as they were a few cells ago. Null when nothing was asked yet. */
  function nearly(): readonly Fit[] | null { const h = held; const f = h?.fit; if (!h || !f || known || last?.of !== h) return null; const was = last.end.fits[h.on.put.length]; const l = h.d.cells; if (!was || !l) return null; const { ends: _, ...rest } = f; void _; return [...last.end.fits.slice(0, h.on.put.length), f.no ? f : { ...rest, gates: was.gates.filter((c) => l.includes(c)), ...(was.shut === undefined ? {} : { shut: was.shut }), ...(was.shut === null ? { ends: [l[0], l[l.length - 1]] as const } : {}) }]; }
  const fitOf = (d: Drawn): Fit | null => all().fits[held ? (d === held.d ? held.on.put.length : put.indexOf(d)) : put.indexOf(d)] ?? null;

  /* ---- what is there already ---- */
  const thing = (id: ThingId): Thing | undefined => (Object.hasOwn(w.things, id) ? w.things[id] : undefined);
  /** What a thing is picked as: that which a mark takes down, and of a line its first stretch. Null when nothing can be done about it here. */
  function pickable(x: Thing): ThingId | null { const y = isDown(x) ? thing(String(x.n.down) as ThingId) : x; if (!y) return null; const l = homes.lineOf(w, y).filter((z) => homes.canGo(z)); return l.length ? l[0].id : null; }
  const parts = (id: ThingId): Thing[] => { const x = thing(id); return x ? homes.lineOf(w, x).filter((z) => homes.canGo(z)) : []; };
  const fresh = (x: Thing): boolean => x.kind === 'homes/site' && !Number(x.n.built ?? 0);
  /** 'marked': nothing of it stands. 'begun': some of it does. 'down': it is being taken down, or will be. */
  function stateOf(id: ThingId): 'marked' | 'begun' | 'stands' | 'down' { const l = parts(id); if (l.every(fresh)) return 'marked'; return away.has(id) || (!keep.has(id) && l.some((x) => homes.downOf(w, x))) ? 'down' : l.some((x) => x.kind === 'homes/site' && !isDown(x)) ? 'begun' : 'stands'; }
  /** A mark that the plan erases: nothing of it is seen any more. The sign of a taking down goes as well once the thing is to stand. */
  const gone = (x: Thing): boolean => { if (x.kind !== 'homes/site' || !(away.size || keep.size)) return false; const id = pickable(x); return !!id && (isDown(x) ? keep.has(id) : away.has(id) && fresh(x)); };
  const goingDown = (): Thing[] => [...away].flatMap(parts).filter((x) => !fresh(x));
  const whatOf = (x: Thing): Built => (x.kind === 'homes/site' ? builtOf(x) : madeOf(x) ?? 'house');

  /* ---- a piece in the hand ---- */
  const was = (): Held['was'] => ({ put, first });
  function judged(): void { known = null; const h = held!; h.now = h.d.at === undefined && !h.d.cells?.length ? null : homes.withPiece(h.on, piece(h.d)); h.fit = h.now?.fits.at(-1) ?? null; }
  /** A new piece. `aims`: of a line only the first cell is looked for as yet. */
  function make(what: Tool, aims = false): void { if (held) drop(); known = null; held = { d: { key: next++, what, ...(isRun(what) ? { cells: [] } : {}) }, on: begun(put), now: null, fit: null, stuck: null, aims, from: null, was: was() }; }
  /** One that is drawn is taken up again; from then on it is the last one, and gives way to the others. */
  function lift(key: number, from?: Cell): void { if (held) drop(); const d = put.find((x) => x.key === key); if (!d) return; const w0 = was(); put = put.filter((x) => x !== d); known = null; held = { d: { ...d }, on: begun(put), now: null, fit: null, stuck: null, aims: false, from: from === undefined ? null : { cells: d.cells ?? [], at: from }, was: w0 }; judged(); }
  /** The piece, or the end of the line, to a cell. False when that changes nothing. */
  function to(c: Cell, back = false): boolean {
    const h = held; if (!h) return false; const { d } = h; if (!isRun(d.what)) { if (d.at === c) return false; d.at = c; judged(); return true; }
    if (h.from) { const du = col(c) - col(h.from.at), dv = row(c) - row(h.from.at); if (!h.from.cells.every((x) => col(x) + du >= 0 && col(x) + du < WIDE && row(x) + dv >= 0 && row(x) + dv < HIGH)) return false; const l = h.from.cells.map((x) => x + du + dv * WIDE); if (l[0] === d.cells![0]) return false; d.cells = l; judged(); return true; }
    const l = d.cells!; if (back && !h.stuck && closed(d) && c === l.at(-2)) { d.cells = l.slice(0, -1); judged(); return true; } if (closed(d) && l.indexOf(c) < l.length - LOOP) { if (!h.stuck) return false; h.stuck = null; judged(); return true; } /* it is closed, and stays so when the finger goes on too far; back along its end it opens again */ if (!h.stuck && l.at(-1) === c) return false; if (h.stuck?.at === c) return false;
    const line = h.aims ? homes.lineTo(w, land, d.what, [], c, h.on.lot) : closes(d.what, l, c, h.on) ?? goesOn(d.what, l, c, h.on);
    if (line) { h.stuck = null; d.cells = line; } else h.stuck = { at: c, why: homes.withPiece(h.on, { what: d.what, cells: [c] }).fits.at(-1)!.no }; judged(); return true;
  }
  /** The line on to a cell. Where its end has run into a corner that it cannot leave without crossing itself, the last cells of it are given up. */
  function goesOn(what: Run, l: readonly Cell[], c: Cell, on: Begun): Cell[] | null { let k = homes.lineTo(w, land, what, l, c, on.lot); if (k || !homes.lineTo(w, land, what, [], c, on.lot)) return k; for (let n = 2; n <= 16 && n < l.length && !k; n *= 2) k = homes.lineTo(w, land, what, l.slice(0, -n), c, on.lot); return k; }
  /** A fence whose end comes near its beginning ends beside it. Null when it is not there. */
  function closes(what: Run, l: readonly Cell[], c: Cell, on: Begun): Cell[] | null {
    if (what !== 'fence' || l.length < LOOP || seenApart(l[0], c) > 5) return null; const end = l[l.length - 1]; if (beside(l[0], end)) return [...l]; let best: Cell[] | null = null;
    for (const d of [1, -1, WIDE, -WIDE]) { if (l.includes(l[0] + d)) continue; const k = homes.lineTo(w, land, what, l, l[0] + d, on.lot); if (k && (!best || k.length < best.length)) best = k; } return best;
  }
  /** Where a line begins that is drawn from a cell: it goes on at the end of one that is near, or starts at the nearest cell of one that is there. `far`: how near that is, in half widths of a cell. */
  function begin(what: Run, c: Cell, far: number): void {
    const e = endBy(what, c, far); if (e) { extend(e.key, e.back); return; }
    make(what); let best: Cell = c; let bd = far * far + 1; const near = (x: Cell): void => { const d = seenApart(x, c); if (d < bd) { bd = d; best = x; } };
    for (const x of held!.on.lot.things) if (isLine(x) && !isDown(x) && (whatOf(x) === 'fence') === (what === 'fence')) for (const y of cellsOf(x)) near(y); to(best);
  }
  /** A fence that has come round to where it began. */
  const closed = (d: Drawn): boolean => d.what === 'fence' && !!d.cells && d.cells.length >= LOOP && beside(d.cells[0], d.cells[d.cells.length - 1]);
  /** The end of a drawn line of this sort near a cell; a closed fence has none. `back`: it is the one it was begun at. */
  function endBy(what: Run | null, c: Cell, far: number): { key: number; back: boolean; at: Cell } | null {
    let best: { key: number; back: boolean; at: Cell } | null = null; let bd = far * far; for (const d of put) if (isRun(d.what) && (!what || d.what === what) && d.cells?.length && !closed(d)) for (const back of [false, true]) { const at = back ? d.cells[0] : d.cells[d.cells.length - 1]; const k = seenApart(at, c); if (k <= bd && !(back && d.cells.length === 1)) { if (k === bd && best) continue; bd = k; best = { key: d.key, back, at }; } } return best;
  }
  function extend(key: number, back: boolean): void { const d = put.find((x) => x.key === key); if (!d) return; const before = was(); if (back) { const turned: Drawn = { ...d, cells: [...d.cells!].reverse() }; put = put.map((x) => (x === d ? turned : x)); } lift(key); held!.was = before; }
  /** The first cell of a line is where it is now, and from here on it is drawn. */
  function anchor(): void { if (held?.d.cells?.length) held.aims = false; }
  /** It is let go, and stays, whether it fits or not. What has come to stand nowhere is gone. Its number, or null. */
  function drop(): number | null { const h = held; if (!h) return null; held = null; h.stuck = null; if (!h.now) return null; put = [...put, h.d]; return h.d.key; }
  /** As if it had never been taken up. */
  function back(): void { if (!held) return; ({ put, first } = held.was); held = null; known = null; }
  /** One cell on: the piece, or the end of the line. */
  function step(key: number, d: number): void { const own = held?.d.key === key; if (!own) lift(key); const h = held; if (!h) return; const at = h.d.at ?? h.stuck?.at ?? h.d.cells?.at(-1); if (at === undefined) return; const c = at + d; if (c >= 0 && c < WIDE * HIGH && Math.abs(col(c) - col(at)) <= 1) to(c, true); if (!own) drop(); }

  /* ---- what is done with what is picked ---- */
  function take(m: Mine): void { if (held && held.d.key === m) back(); known = null; if (typeof m === 'number') { put = put.filter((d) => d.key !== m); first = first.filter((x) => x !== m); return; } if (keep.has(m)) keep.delete(m); else away.add(m); if (stateOf(m) === 'marked') first = first.filter((x) => x !== m); }
  function stay(id: ThingId): void { known = null; if (away.has(id)) away.delete(id); else keep.add(id); first = first.filter((x) => x !== id); }
  function lead(m: Mine): void { first = first.includes(m) ? first.filter((x) => x !== m) : [...first, m]; }
  /** What goes before everything else, the foremost first: what was put first here, then what had been before. */
  function order(): Mine[] { const old = new Map<ThingId, number>(); for (const x of thingsOf(w, land, 'homes/site')) if (x.n.first) { const id = pickable(x); if (id && !gone(x)) old.set(id, Math.max(old.get(id) ?? 0, Number(x.n.first))); } return [...[...first].reverse(), ...[...old].sort((a, b) => b[1] - a[1]).map(([id]) => id).filter((id) => !first.includes(id))]; }

  /* ---- what it comes to ---- */
  /** What everything that is drawn or marked still takes. */
  function takes(): [Good, number][] {
    const n: Partial<Record<Good, number>> = {}; const add = (g: Good, k: number): void => { if (k > 0) n[g] = (n[g] ?? 0) + k; }; for (const f of held ? [...held.on.fits, ...(held.fit ? [held.fit] : [])] : all().fits) for (const g in f.cost) add(g as Good, f.cost[g as Good]!);
    const down = new Set(goingDown()); for (const x of thingsOf(w, land, 'homes/site')) if (!isDown(x) && !gone(x) && !down.has(x) && !(homes.downOf(w, x) && !keep.has(pickable(x)!))) { const b = BUILDS[builtOf(x)]; add(b.of, (piecesOf(x) - Number(x.n.built ?? 0)) * perOf(b) - (x.holds?.[b.of] ?? 0)); } return GOODS.filter((g) => n[g]).map((g) => [g, n[g]!]);
  }
  /** What lies in the stores of a town and on the ground by it. */
  function has(town: TownId | undefined, g: Good): number { const t = town && w.towns[town]; if (!t) return 0; let n = 0; for (const x of storesOf(w, t.id)) n += x.holds?.[g] ?? 0; for (const x of thingsOf(w, t.land, 'hands/heap')) if (apart2(x.at, heartOf(w, t)) <= 484) n += x.holds?.[g] ?? 0; return n; }
  /** The entry, or null when nothing has been changed. What does not fit is left out. */
  function entry(): Draft | null {
    if (held) { if (held.fit?.no && held.was.put.some((d) => d.key === held!.d.key)) back(); else drop(); } /* one that was only pulled over bad ground stays where it was */ const { fits } = all(); const good = put.filter((_, i) => !fits[i].no); const at = (m: Mine): ThingId | number => (typeof m === 'number' ? good.findIndex((d) => d.key === m) : m); const d: Draft = { land, put: good.map(piece), away: [...away], keep: [...keep], first: first.map(at).filter((x) => x !== -1) };
    return d.put.length || d.away.length || d.keep.length || d.first.length ? d : null;
  }
  /** The marks that stay, to be shown as they will look. */
  const marks = (): Thing[] => thingsOf(w, land, 'homes/site').filter((x) => !isDown(x) && !gone(x) && !Number(x.n.built ?? 0));
  /** What the towns of this land gain by a road that is drawn: the two it would join, or how many steps are still missing. What else is drawn or marked as a road counts as if it stood. */
  function joins(d: Drawn): Say | null {
    if (!d.cells || d.cells.length < 2) return null; const l = new Set<Cell>(d.cells); for (const q of put) if (q.what === 'road' && q !== d && !fitOf(q)?.no) for (const c of q.cells ?? []) l.add(c); for (const x of thingsOf(w, land, 'homes/site')) if (!isDown(x) && !gone(x) && (builtOf(x) === 'road' || builtOf(x) === 'stone')) for (const c of cellsOf(x)) l.add(c);
    const j = offers.trade.joins(w, land, [...l]); if (!j) return null; const [a, b] = [j.a, j.b].map((t) => w.towns[t]?.name ?? '').sort((x, y) => Number(!x) - Number(!y)).map((n) => n || 'the camp'); return { key: j.missing > 1 ? 'trade/missing' : j.missing ? 'trade/missing-1' : 'trade/joins', with: { a, b, n: j.missing } };
  }
  return {
    joins, marks, world: w, land, make, lift, to, begin, endBy, extend, anchor, drop, back, step, take, stay, lead, takes, has, entry, all, pickable, parts, stateOf, gone, goingDown, whatOf, thing, order,
    held: () => held, drawn: (): readonly Drawn[] => put, find: (key: number): Drawn | undefined => (held?.d.key === key ? held.d : put.find((d) => d.key === key)),
    /** Everything drawn, the piece in the hand last. `soon`: it is asked again in a moment, and what the whole plan has to be gone through for may be a little old. */
    shown(soon = false): Shown[] { const rank = order(); const of = (d: Drawn): number => rank.indexOf(d.key) + 1; const fits = (soon && nearly()) || all().fits; return [...put.map((d, i) => ({ d, fit: fits[i] ?? null, held: false, first: of(d), stuck: null })), ...(held ? [{ d: held.d, fit: fits[put.length] ?? held.fit, held: true, first: of(held.d), stuck: held.stuck }] : [])]; },
    fitOf: (key: number): Fit | null => { if (held?.d.key === key) return held.fit; const d = put.find((x) => x.key === key); return d ? fitOf(d) : null; },
  };
}
export type Plan = ReturnType<typeof makePlan>;

import type { PersonState } from '../../../art-people.ts';
import { offers } from '../../offers.ts';
import { dayOf, fills, thingsOf } from '../../core.ts';
import { YEAR, type Person, type PersonId } from '../../types.ts';
import { cellPx, isShallow, letterAt, pxOfTile } from '../../page/ground.ts';
import type { Painter, Pic, Shift, Stamp, View } from '../../page/types.ts';
import { liftOf } from './rules.ts';
import { CROWD, MARKED, SIGNS, drawFigureSign, hardyLook, plainLook, sizeOf } from './art.ts';

type Drawn = Partial<PersonState> & Shift;
const GROWN = 5 * YEAR; // days
const num = (id: string): number => Number(id.slice(1));

/* ---- a nod to whoever makes the work go quicker ---- */
const EVERY = 8, LASTS = 1.3, NEAR = 81; // seconds between two nods and for one, and nine cells, squared
/** Work that is done sitting, in the water or on it, or with something laid over the arms: nobody looks up from it. */
const HELD = new Set(['hands/pack', 'hands/hunt', 'homes/draw', 'homes/rested']);
const about = new WeakMap<View, { id: PersonId; x: number; y: number }[]>();
/** The charismatic people on the screen, looked for once a frame. */
function sashes(v: View): { id: PersonId; x: number; y: number }[] {
  let l = about.get(v); if (!l) { l = []; for (const p of v.shown) if (p.trait === 'charismatic' && p.down === null) { const { gx, gy } = v.where(p); const [x, y] = pxOfTile(gx, gy); l.push({ id: p.id, x, y }); } about.set(v, l); } return l;
}
/** They leave off for a moment, turn to the nearest sash and bow the head twice. */
function nod(v: View, p: Person): Drawn | null {
  const s = p.plan?.steps[0]; if (s?.do !== 'act' || p.mask || p.pulls || p.down !== null) return null; if (liftOf(v.w, p) <= 100) return null;
  const at = (v.clock + num(p.id) * 2.63) % EVERY; if (at >= LASTS || HELD.has(s.act.kind) || s.act.kind.startsWith('river/')) return null;
  const { gx, gy } = v.where(p); const [x, y] = pxOfTile(gx, gy); let to = 0, best = NEAR, found = false; for (const q of sashes(v)) if (q.id !== p.id) { const d = ((q.x - x) / 16) ** 2 + ((q.y - y) / 8) ** 2; if (d <= best) { best = d; to = q.x - x; found = true; } } if (!found) return null;
  if (isShallow(v.w, v.land, Math.floor(gx + gy + 46) * 80 + Math.floor(gx - gy + 40)) || v.how(p).moving) return null;
  return { act: undefined, view: 'side', ...(Math.abs(to) < 3 ? {} : { faceRight: to > 0 }), dy: (at > 0.35 && at < 0.55) || (at > 0.8 && at < 1) ? 1 : 0 };
}

const bare = (v: View, p: Person): boolean => v.shown.length > 100 && p !== v.me && p.back === null && p.down === null && p.plan?.steps[0]?.do !== 'act' && !fills(p.load);
/** The sign goes on everybody at all times. A cart or a raft that draws its own crew has no use for it, and it does no harm there. */
function drawnAs(v: View, p: Person): Drawn {
  const { look } = v.how(p); const own = p.trait === 'hardy' ? hardyLook(look) : plainLook(look); const out: Drawn = { over: (p.trait === 'adventurous' && v.me?.id === p.id ? MARKED : bare(v, p) ? CROWD[p.trait] : SIGNS[p.trait])[sizeOf(offers.traits.level(v.w as Parameters<typeof offers.traits.level>[0], p.id))] };
  if (own !== look) out.look = own; const n = nod(v, p); return n ? Object.assign(out, n) : out;
}
/* ---- where the page asks no painter about people: the simple figures of the middle view, and whoever is between the shafts of a cart ---- */
const smallPic = (t: Person['trait'], small: boolean): Pic => ({ key: `traits/small|${t}|${small ? 1 : 0}`, w: 24, h: 32, ax: 12, ay: 28, draw: (c, x, y) => drawFigureSign(c, x, y, t, small) });
const SMALL = Object.fromEntries((['adventurous', 'hardy', 'charismatic'] as const).map((t) => [t, [smallPic(t, false), smallPic(t, true)]])) as Record<Person['trait'], [Pic, Pic]>;
const pullPic = (p: Person, s: PersonState, level: 1 | 2 | 3): Pic => { const o = SIGNS[p.trait][sizeOf(level)]; return { key: `traits/pull|${o.key}|${s.look.head}|${s.look.cut}|${s.look.age ?? ''}|${s.look.coat}|${s.look.trim}|${s.look.skin}|${s.look.hair}|${s.look.tall ?? ''}|${s.faceRight ? 1 : 0}${s.moving ? 1 : 0}|${s.phase}`, w: 64, h: 64, ax: 32, ay: 52, draw: (c, x, y) => o.draw(c, x, y, s) }; };
/** What a small sign may be behind: it is painted last, and a sash with nobody in it would hang on a tree. By squares of 16 x 8 pixels, each with the feet of its trees and bushes. */
type Front = Map<number, { x: number; y: number; high: number; id: number }[]>;
const fronts = new WeakMap<object, Front>(); const square = (x: number, y: number): number => (Math.floor(y / 8) + 512) * 1024 + Math.floor(x / 16) + 512;
function frontOf(v: View): Front {
  let m = fronts.get(v.map); if (m) return m; fronts.set(v.map, m = new Map()); const add = (gx: number, gy: number, high: number, id: number): void => { const [x, y] = pxOfTile(gx, gy); const k = square(x, y); const l = m!.get(k); const a = { x, y, high, id }; if (l) l.push(a); else m!.set(k, [a]); };
  for (const t of v.map.trees) add(t.gx, t.gy, 38, Number(t.id.slice(2))); for (const q of v.map.scatter) if (q.kind === 'bush') add(q.gx, q.gy, 10, -1); return m;
}
/** The trees that are down, and the two of three that the page leaves out where a way has been cleared. */
const gone = new WeakMap<object, { of: string; ids: ReadonlySet<number> }>();
function goneFrom(v: View): ReadonlySet<number> {
  const l = v.w.lands[v.land]; const ways = thingsOf(v.w, v.land, 'hands/path'); const of = `${l.felled.length} ${ways.length}`; const had = gone.get(l.survey); if (had?.of === of) return had.ids;
  const cells = new Set(ways.flatMap((x) => x.way?.cells ?? [])); const ids = new Set(l.felled); if (cells.size) for (const [id, c] of l.survey.trees) if (id % 3 > 0 && cells.has(c)) ids.add(id); gone.set(l.survey, { of, ids }); return ids;
}
function behind(v: View, felled: ReadonlySet<number>, x: number, y: number, clear: boolean, own: string | null): boolean {
  const m = frontOf(v); if (!clear) for (let dy = 0; dy <= 40; dy += 8) for (const dx of [-16, 0, 16]) for (const t of m.get(square(x + dx, y + dy)) ?? []) if (Math.abs(t.x - x) < 14 && t.y > y && t.y - y < t.high && !felled.has(t.id)) return true;
  return v.things.some((t) => { if (t.way || t.id === own) return false; const by = t.puller && v.w.people[t.puller]; const at = by ? v.where(by) : null; const [tx, ty] = at ? pxOfTile(at.gx, at.gy) : cellPx(t.at); return Math.abs(tx - x) < 22 && ty >= y && ty - y < 24; }); // a cart is where whoever pulls it is
}
/** These lie over the dark, so by night they are as bright as the light they stand in. */
function dim(v: View, lamps: readonly (readonly [number, number, number])[], x: number, y: number): number {
  if (v.dark <= 0) return 1; for (const [lx, ly, r] of lamps) if (((x - lx) / r) ** 2 + ((y - ly) / (r / 2)) ** 2 < 1) return 1 - v.dark * 0.25; return 1 - v.dark * 0.8;
}
function shine(v: View): Stamp[] {
  const out: Stamp[] = []; if (!v.w.rules.traits || v.reach === 'wide') return out; const close = v.reach === 'close';
  let lamps: [number, number, number][] | null = null; const lit = (): [number, number, number][] => { if (lamps) return lamps; lamps = []; for (const x of v.things) if (x.light && (x.light.to < 0 || x.light.to > v.w.t)) lamps.push([...cellPx(x.at), 16 * x.light.r]); return lamps; };
  const full = close ? (v as View & { full?: number }).full ?? v.shown.length : 0; // past so many people the close view has simple figures too
  const felled = goneFrom(v);
  /* In the dark every one of these that moves has its patch of the night painted anew. For 500 that took a tenth of the frame and more, so only those nearest the middle have one, and close by nobody who is not drawn in full. */
  let left = v.dark > 0 ? 100 : 300;
  for (const [i, p] of v.shown.entries()) {
    if (close && i >= full && v.dark > 0) break;
    const cart = close && !!p.pulls && i < full; if (close ? !cart && (i < full || p.down !== null) : p.pulls || p.down !== null) continue; const s = p.plan?.steps[0]; if (s?.do === 'sleep') continue; if (left-- <= 0) break;
    const { gx, gy } = v.where(p); const [x, y] = pxOfTile(gx, gy);
    if (cart && '~='.includes(letterAt(v.w, v.land, Math.floor(gx + gy + 46) * 80 + Math.floor(gx - gy + 40))) ) continue; // on a bridge or a raft the cart rides higher
    // the page makes trees clear before whoever is steered
    if (behind(v, felled, x, y, p === v.me, p.pulls)) continue;
    const fade = p.hand === 'torch' ? 1 - v.dark * 0.25 : dim(v, lit(), x, y); const how = cart ? v.how(p) : null; const pic = how ? pullPic(p, { ...how, look: p.trait === 'hardy' ? hardyLook(how.look) : how.look, act: 'pull' }, offers.traits.level(v.w as Parameters<typeof offers.traits.level>[0], p.id)) : SMALL[p.trait][dayOf(v.w.t) - p.born >= GROWN ? 0 : 1];
    out.push({ pic, x: Math.round(x), y: Math.round(y), ...(fade < 1 ? { fade: Math.round(fade * 10) / 10 } : {}) });
  }
  return out;
}

export const painters: Painter[] = [{ kinds: [], person: (v, p) => (v.w.rules.traits ? drawnAs(v, p) : {}), shine }];

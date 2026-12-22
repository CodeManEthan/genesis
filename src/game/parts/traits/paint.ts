import type { PersonState } from '../../../art-people.ts';
import { offers } from '../../offers.ts';
import { dayOf } from '../../core.ts';
import { YEAR, type Person, type PersonId } from '../../types.ts';
import { cellPx, isShallow, letterAt, pxOfTile } from '../../page/ground.ts';
import type { Painter, Pic, Shift, Stamp, View } from '../../page/types.ts';
import { liftOf } from './rules.ts';
import { MARKED, SIGNS, drawFigureSign, hardyLook, plainLook, sizeOf } from './art.ts';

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

/** The sign goes on everybody at all times. A cart or a raft that draws its own crew has no use for it, and it does no harm there. */
function drawnAs(v: View, p: Person): Drawn {
  const { look } = v.how(p); const own = p.trait === 'hardy' ? hardyLook(look) : plainLook(look); const out: Drawn = { over: (p.trait === 'adventurous' && v.me?.id === p.id ? MARKED : SIGNS[p.trait])[sizeOf(offers.traits.level(v.w as Parameters<typeof offers.traits.level>[0], p.id))] };
  if (own !== look) out.look = own; const n = nod(v, p); return n ? Object.assign(out, n) : out;
}
/* ---- where the page asks no painter about people: the simple figures of the middle view, and whoever is between the shafts of a cart ---- */
const smallPic = (t: Person['trait'], small: boolean): Pic => ({ key: `traits/small|${t}|${small ? 1 : 0}`, w: 24, h: 32, ax: 12, ay: 28, draw: (c, x, y) => drawFigureSign(c, x, y, t, small) });
const SMALL = Object.fromEntries((['adventurous', 'hardy', 'charismatic'] as const).map((t) => [t, [smallPic(t, false), smallPic(t, true)]])) as Record<Person['trait'], [Pic, Pic]>;
const pullPic = (p: Person, s: PersonState, level: 1 | 2 | 3): Pic => { const o = SIGNS[p.trait][sizeOf(level)]; return { key: `traits/pull|${o.key}|${s.look.head}|${s.look.cut}|${s.look.age ?? ''}|${s.look.coat}|${s.look.trim}|${s.look.skin}|${s.look.hair}|${s.faceRight ? 1 : 0}${s.moving ? 1 : 0}|${s.phase}`, w: 64, h: 64, ax: 32, ay: 52, draw: (c, x, y) => o.draw(c, x, y, s) }; };
/** These lie over the dark, so by night they are as bright as the light they stand in. */
function dim(v: View, lamps: readonly (readonly [number, number, number])[], x: number, y: number): number {
  if (v.dark <= 0) return 1; for (const [lx, ly, r] of lamps) if (((x - lx) / r) ** 2 + ((y - ly) / (r / 2)) ** 2 < 1) return 1 - v.dark * 0.25; return 1 - v.dark * 0.8;
}
function shine(v: View): Stamp[] {
  const out: Stamp[] = []; if (!v.w.rules.traits || v.reach === 'wide') return out; const close = v.reach === 'close';
  let lamps: [number, number, number][] | null = null; const lit = (): [number, number, number][] => { if (lamps) return lamps; lamps = []; for (const x of v.things) if (x.light && (x.light.to < 0 || x.light.to > v.w.t)) lamps.push([...cellPx(x.at), 16 * x.light.r]); return lamps; };
  const full = close ? (v as View & { full?: number }).full ?? v.shown.length : 0; // past so many people the close view has simple figures too
  for (const [i, p] of v.shown.entries()) {
    const cart = close && !!p.pulls && i < full; if (close ? !cart && (i < full || p.down !== null) : p.pulls || p.down !== null) continue; const s = p.plan?.steps[0]; if (s?.do === 'sleep') continue;
    const { gx, gy } = v.where(p); const [x, y] = pxOfTile(gx, gy); const cell = Math.floor(gx + gy + 46) * 80 + Math.floor(gx - gy + 40); const on = letterAt(v.w, v.land, cell);
    if (cart ? on === '~' || on === '=' : on === 'w' || letterAt(v.w, v.land, cell + 160) === 'w') continue; // on a bridge or a raft the cart rides higher; in a wood a tree may stand before them
    const fade = p.hand === 'torch' ? 1 - v.dark * 0.25 : dim(v, lit(), x, y); const how = cart ? v.how(p) : null; const pic = how ? pullPic(p, { ...how, look: p.trait === 'hardy' ? hardyLook(how.look) : how.look, act: 'pull' }, offers.traits.level(v.w as Parameters<typeof offers.traits.level>[0], p.id)) : SMALL[p.trait][dayOf(v.w.t) - p.born >= GROWN ? 0 : 1];
    out.push({ pic, x: Math.round(x), y: Math.round(y), ...(fade < 1 ? { fade: Math.round(fade * 10) / 10 } : {}) });
  }
  return out;
}

export const painters: Painter[] = [{ kinds: [], person: (v, p) => (v.w.rules.traits ? drawnAs(v, p) : {}), shine }];

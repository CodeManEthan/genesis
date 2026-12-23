import type { PersonState } from '../../../art-people.ts';
import { offers } from '../../offers.ts';
import { fills } from '../../core.ts';
import type { Person, PersonId } from '../../types.ts';
import { isShallow, pxOfTile } from '../../page/ground.ts';
import type { Painter, Shift, View } from '../../page/types.ts';
import { liftOf } from './rules.ts';
import { CROWD, MARKED, SIGNS, hardyLook, plainLook, sizeOf } from './art.ts';

type Drawn = Partial<PersonState> & Shift;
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
export const painters: Painter[] = [{ kinds: [], person: (v, p) => (v.w.rules.traits ? drawnAs(v, p) : {}) }]; // the simple figures have their sign in `figureOf` of the page

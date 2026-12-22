import { peopleIn } from '../../core.ts';
import type { Painter, Stamp, View } from '../../page/types.ts';
import { pxOfTile } from '../../page/ground.ts';
import type { Thing } from '../../types.ts';
import { housePic, type HouseLook } from './art.ts';

const within = new WeakMap<object, { t: number; n: Map<string, number> }>();
/** Who sleeps in which house, counted once a tick. */
function asleep(v: View): Map<string, number> {
  let m = within.get(v.w); if (!m || m.t !== v.w.t) { m = { t: v.w.t, n: new Map() }; for (const p of peopleIn(v.w, v.land)) { const s = p.plan?.steps[0]; if (s?.do === 'sleep' && s.at && !p.mask) m.n.set(s.at, (m.n.get(s.at) ?? 0) + 1); } within.set(v.w, m); }
  return m.n;
}
const look = (v: View, x: Thing): HouseLook => { const n = Number(x.id.slice(1)); const lit = v.dark > 0.35; return { seed: (n % 3) + 1, lit, sleepers: Math.min(3, x.beds ?? 0, asleep(v).get(x.id) ?? 0), smoke: lit && v.reach !== 'wide' ? Math.floor(v.clock * 8 + n * 3) % 8 : -1 }; };
const spot = (v: View, x: Thing): [number, number] => { const { gx, gy } = v.at(x.at); return pxOfTile(gx, gy); };

/** Until the homes part takes this over: a house that stands there, and is lit in the evening. */
export const painters: Painter[] = [{
  kinds: ['homes/house'],
  things: (v, x): Stamp[] => { const [px, py] = spot(v, x); return [{ pic: housePic(look(v, x)), x: px, y: py }]; },
  person: (v, p) => { const s = p.plan?.steps[0]; return s?.do === 'sleep' && s.at && !p.mask && v.w.things[s.at]?.beds ? { hide: true } : {}; },
}];

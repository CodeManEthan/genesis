import { peopleIn } from '../../core.ts';
import type { Painter, Stamp, View } from '../../page/types.ts';
import { pxOfTile } from '../../page/ground.ts';
import type { Thing } from '../../types.ts';
import { housePic, type HouseLook } from './art.ts';

const within = new WeakMap<object, { t: number; n: Set<string> }>();
/** In which houses somebody sleeps, looked at once a tick. */
function asleep(v: View): Set<string> {
  let m = within.get(v.w); if (!m || m.t !== v.w.t) { m = { t: v.w.t, n: new Set() }; for (const p of peopleIn(v.w, v.land)) { const s = p.plan?.steps[0]; if (s?.do === 'sleep' && s.at && !p.mask) m.n.add(s.at); } within.set(v.w, m); }
  return m.n;
}
const look = (v: View, x: Thing): HouseLook => { const n = Number(x.id.slice(1)); const lit = v.dark > 0.35; return { seed: (n % 3) + 1, lit, asleep: asleep(v).has(x.id), smoke: lit && v.reach !== 'wide' ? Math.floor(v.clock * 8 + n * 3) % 8 : -1 }; };
const spot = (v: View, x: Thing): [number, number] => { const { gx, gy } = v.at(x.at); return pxOfTile(gx, gy); };

/** Until the homes part takes this over: a house that stands there, and is lit in the evening. */
export const painters: Painter[] = [{
  kinds: ['homes/house'],
  things: (v, x): Stamp[] => { const [px, py] = spot(v, x); return [{ pic: housePic(look(v, x)), x: px, y: py }]; },
  person: (v, p) => { const s = p.plan?.steps[0]; return s?.do === 'sleep' && s.at && !p.mask && v.w.things[s.at]?.beds ? { hide: true } : {}; },
}];

import type { PersonState } from '../../../art-people.ts';
import { placeOf } from '../../core.ts';
import type { Person, ThingId, World } from '../../types.ts';
import { cellPx } from '../../page/ground.ts';
import type { Painter, Shift, Stamp, View } from '../../page/types.ts';
import { rockPic } from './art.ts';
import { stepOf } from './rocks.ts';

/** They turn to what they strike. */
function person(v: View, p: Person): Partial<PersonState> & Shift {
  const s = p.mask ? undefined : p.plan?.steps[0]; if (s?.do !== 'act' || s.act.kind !== 'iron/break') return {}; const x = v.w.things[s.act.on as ThingId]; const d = x ? cellPx(x.at)[0] - cellPx(placeOf(v.w as World, p))[0] : 0; return { act: 'chop', ...(Math.abs(d) < 3 ? {} : { faceRight: d > 0 }) };
}
export const painters: Painter[] = [{
  kinds: ['iron/rock'],
  things: (_v, x): Stamp[] => { const step = stepOf(x); if (!step) return []; const [px, py] = cellPx(x.at); return [{ pic: rockPic(step), x: px, y: py }]; },
  person,
}];

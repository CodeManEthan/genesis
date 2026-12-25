import type { PersonState } from '../../../art-people.ts';
import { placeOf } from '../../core.ts';
import { offers } from '../../offers.ts';
import { HIGH, WIDE, type Cell, type Person, type Survey, type World } from '../../types.ts';
import { cellPx } from '../../page/ground.ts';
import type { Painter, Shift, Stamp, View } from '../../page/types.ts';
import { dryPic, goldPic, pilePic } from './art.ts';

/** How many of the four steps of the picture are left of a rock: 4 while all of it is there, 0 when nothing is. */
export const stepOf = (left: number, of: number): number => (left <= 0 ? 0 : Math.max(1, Math.ceil((left * 4) / of)));
/* the dry ground of a land is one picture, worked out once: it follows from the survey and never changes */
const drawn = new WeakMap<Survey, Stamp | null>();
function dryStamp(v: View): Stamp | null {
  const { survey } = v.w.lands[v.land]; const had = drawn.get(survey); if (had !== undefined) return had; const w = v.w as World; const at = offers.trade.dryAt(w, v.land); const l = new Set<Cell>(); if (at !== null) for (let c = 0; c < WIDE * HIGH; c++) if (offers.trade.dry(w, v.land, c)) l.add(c);
  const out: Stamp | null = at === null || !l.size ? null : { pic: dryPic(at, l, `${v.land} ${w.seed} ${at}`), x: cellPx(at)[0], y: cellPx(at)[1], low: 1 }; drawn.set(survey, out); return out;
}
function ground(v: View): Stamp[] {
  const dry = dryStamp(v); const out: Stamp[] = dry ? [dry] : []; for (const r of offers.trade.rocks(v.w as World, v.land)) { const [x, y] = cellPx(r.at); out.push({ pic: goldPic(stepOf(r.left, r.of), r.big), x, y, low: 1 }); } return out;
}
/** They turn to what they strike, and to the pile they deal at. */
function person(v: View, p: Person): Partial<PersonState> & Shift {
  const s = p.mask ? undefined : p.plan?.steps[0]; if (s?.do !== 'act' || !s.act.kind.startsWith('trade/')) return {}; const { on, kind } = s.act; const at = typeof on === 'number' ? on : v.w.things[on as keyof World['things']]?.at; const d = at === undefined ? 0 : cellPx(at)[0] - cellPx(placeOf(v.w as World, p))[0];
  return { act: kind === 'trade/break' ? 'chop' : 'talk', ...(Math.abs(d) < 3 ? {} : { faceRight: d > 0 }) };
}
export const painters: Painter[] = [{ kinds: ['trade/pile'], things: (_v, x): Stamp[] => { const [px, py] = cellPx(x.at); return [{ pic: pilePic(x.holds ?? {}, x.tools?.length ?? 0), x: px, y: py }]; }, ground, person }];

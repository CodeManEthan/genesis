import { apart2, isDark, isGrown, placeOf, along, sideOf } from '../../core.ts';
import { YEAR, type Good, type Person, type Thing, type World } from '../../types.ts';
import { lookOf } from '../../page/crowd.ts';
import { cellPx } from '../../page/ground.ts';
import type { Painter, Shift, Stamp, View } from '../../page/types.ts';
import { logPic, lonerPic, smallLoad, type Mood } from './art.ts';
import { lonerOf, partnerOf } from './rules.ts';

const SMALL: Partial<Record<Good, 'sticks' | 'berries'>> = { withies: 'sticks', food: 'berries' };
const PACE = 80; // hundredths: how fast whoever is on the move is seen to walk
/** Where somebody on the move is now, and whether they still walk. */
function whereNow(v: View, x: Thing): { px: number; py: number; walks: boolean; right: boolean } {
  const [ex, ey] = cellPx(x.at); const still = { px: ex, py: ey, walks: false, right: true }; if (x.n.b === undefined || x.n.from === x.at) return still; const w = v.w as World; const gone = (v.w.t - Number(x.n.t0)) * PACE; if (gone < 0 || gone > 30_000) return still;
  const a = along(w, x.land, Number(x.n.from), x.at, gone); if (a === x.at) return still; const b = along(w, x.land, Number(x.n.from), x.at, gone + 909); const [ax, ay] = cellPx(a); const [bx, by] = cellPx(b); const k = Math.min(1, (gone % 643) / 643); return { px: Math.round(ax + (bx - ax) * k), py: Math.round(ay + (by - ay) * k), walks: true, right: ex >= ax };
}
function moodOf(v: View, x: Thing, walks: boolean): Mood { if (walks) return 'walk'; if (v.me && v.me.land === x.land && x.n.asked !== 1 && !isDark(v.w.t) && apart2(placeOf(v.w as World, v.me), x.at) <= 196 && sideOf(v.w as World, x.land, x.at) === sideOf(v.w as World, x.land, placeOf(v.w as World, v.me))) return 'wave'; return isDark(v.w.t) ? 'rest' : 'work'; }
function draws(v: View, x: Thing, shine: boolean): Stamp {
  const at = whereNow(v, x); const l = lonerOf(x); const d = lookOf(v.w as World, { look: l.look, born: l.born } as Person); const mood = moodOf(v, x, at.walks); const frame = (Math.floor(v.clock * (mood === 'work' && (l.trade === 'hunter' || l.trade === 'fisher') ? 2 : 7)) + Number(x.id.slice(1)) * 3) % 8;
  return { pic: lonerPic({ trade: l.trade, look: d.look, key: d.key, mood, frame, right: at.right }, shine), x: at.px, y: at.py };
}
/** Two of a couple who have nothing to do and are by each other. */
function together(v: View, p: Person): Person | null {
  if (p.mask || p.by || p.plan?.steps[0]?.do !== 'wait') return null; const i = partnerOf(v.w as World, p.id); const q = i && v.w.people[i]; return q && !q.by && !q.mask && q.land === p.land && q.plan?.steps[0]?.do === 'wait' && apart2(placeOf(v.w as World, p), placeOf(v.w as World, q)) <= 8 ? q : null;
}
function person(v: View, p: Person): ReturnType<NonNullable<Painter['person']>> {
  const age = Math.floor((v.w.t + 600) / 14_400) - p.born; const out: Shift = {}; if (!isGrown(v.w as World, p)) {
    out.small = age < 2 * YEAR ? 1 : 2; const s = p.plan?.steps[0]; const what = (Object.keys(p.load) as (keyof typeof p.load)[])[0]; if (what && s?.do !== 'sleep') out.over = smallLoad(SMALL[what] ?? 'other'); return s?.do === 'act' && s.act.kind === 'family/gather' ? { ...out, act: 'gather' } : out;
  }
  const q = together(v, p); if (q) { const [x] = cellPx(placeOf(v.w as World, p)); const [y] = cellPx(placeOf(v.w as World, q)); return { act: 'sit', moving: false, faceRight: x === y ? Number(p.id.slice(1)) < Number(q.id.slice(1)) : y > x }; }
  const s = p.plan?.steps[0]; return s?.do === 'act' && s.act.kind === 'family/give' ? { act: 'talk' } : {};
}
export const painters: Painter[] = [{
  kinds: ['family/loner'], things: (v, x) => (v.reach === 'wide' ? [] : [draws(v, x, false)]),
  shine: (v) => (v.reach === 'wide' || v.dark <= 0 ? [] : v.things.filter((x) => x.kind === 'family/loner').map((x) => draws(v, x, true))),
  ground(v) { if (v.reach !== 'close') return []; const out: Stamp[] = []; for (const p of v.shown) { const q = together(v, p); if (!q || Number(q.id.slice(1)) < Number(p.id.slice(1))) continue; const a = cellPx(placeOf(v.w as World, p)); const b = cellPx(placeOf(v.w as World, q)); out.push({ pic: logPic, x: Math.round((a[0] + b[0]) / 2), y: Math.round((a[1] + b[1]) / 2) - 1 }); } return out; },
  person,
}];

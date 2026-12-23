import type { PersonState } from '../../../art-people.ts';
import { pickOf, placeOf } from '../../core.ts';
import type { Cell, Person, Thing, World } from '../../types.ts';
import { cellPx } from '../../page/ground.ts';
import type { Painter, Pic, Shift, Stamp, View } from '../../page/types.ts';
import { drawDeer, drawFlying, drawHeard, type DeerPose } from './art.ts';
import { LIES, NEED, UP, alarm, whereAt } from './rules.ts';

const box = (w: number, h: number, up: number): { w: number; h: number; ax: number; ay: number } => ({ w, h, ax: w >> 1, ay: Math.round(h * up) });
export const deerPic = (pose: DeerPose, right: boolean, frame: number, stag: boolean): Pic => ({ key: `deer/deer|${pose}|${right ? 'r' : 'l'}|${frame}|${stag ? 1 : 0}`, ...box(64, 60, 0.85), draw: (c, x, y) => drawDeer(c, x, y, { pose, faceRight: right, phase: frame / 4, stag }) });
export const heardPic = (beat: number): Pic => ({ key: `deer/heard|${beat}`, ...box(12, 22, 0.8), draw: (c, x, y) => drawHeard(c, x, y, beat) });
export const flyingPic = (dx: number, dy: number, short: boolean): Pic => { const n = Math.max(1, Math.hypot(dx, dy)); const [a, b] = [Math.round((dx / n) * 8), Math.round((dy / n) * 8)]; return { key: `deer/flying|${a},${b}|${short ? 1 : 0}`, ...box(36, 36, 0.5), draw: (c, x, y) => drawFlying(c, x, y, a, b, short) }; };
/** One group has one or two with antlers. */
export const stagOf = (v: View, x: Thing): boolean => pickOf(v.w.seed, 'deer/stag', x.id, 0, 5) < 2;

/** Where it is between two cells, what it does and which way it looks. */
export function itOf(v: View, x: Thing): { px: number; py: number; pose: DeerPose; right: boolean; frame: number } {
  const q = whereAt(v.w, x); const a = cellPx(q.from); const b = cellPx(q.to); const px = Math.round(a[0] + (b[0] - a[0]) * q.f); const py = Math.round(a[1] + (b[1] - a[1]) * q.f); const n = Number(x.id.slice(1)); let right = Math.abs(b[0] - a[0]) > 2 ? b[0] > a[0] : n % 2 > 0;
  if (q.pose === 'run') { const e = cellPx(Number(x.n.to)); right = Math.abs(b[0] - a[0]) > 2 ? right : e[0] > px; }
  if (q.pose === 'up') { let best = 1e9; for (const p of v.shown) { const c = cellPx(placeOf(v.w as World, p)); const d = (c[0] - px) ** 2 + 4 * (c[1] - py) ** 2; if (d < best && Math.abs(c[0] - px) > 3) { best = d; right = c[0] > px; } } } // towards whoever it heard
  const beat = (hz: number): number => Math.floor(v.clock * hz + n) % 4; return { px, py, pose: q.pose, right, frame: q.pose === 'run' ? beat(12) : q.pose === 'walk' ? beat(6) : q.pose === 'eat' ? beat(3) : 0 };
}
function person(v: View, p: Person): Partial<PersonState> & Shift {
  const s = p.plan?.steps[0]; if (!s || p.mask) return {}; if (s.do === 'act' && s.act.kind === 'deer/throw') { const x = v.w.things[s.act.on as Thing['id']]; const d = x ? itOf(v, x).px - cellPx(placeOf(v.w as World, p))[0] : 0; const k = shareOf(v, p); return { act: undefined, load: undefined, ...(k < 0.6 ? { spear: 'level' as const } : { spear: undefined }), ...(Math.abs(d) < 3 ? {} : { faceRight: d > 0 }), dx: (d > 0 ? 1 : -1) * (k < 0.4 ? -2 : k < 0.6 ? 0 : 3) }; }
  if (p.plan!.from !== 'deer') return {}; return p.load.wood || p.load.water ? {} : { act: 'tired' }; // bent low
}
const shareOf = (v: View, p: Person): number => Math.min(1, (v.w.done[`${p.id}|deer/throw`] ?? 0) / (NEED.throw * 100));

export const painters: Painter[] = [{
  kinds: ['deer/deer'],
  things: (v, x): Stamp[] => { if (v.reach === 'wide') return []; const h = itOf(v, x); const fade = x.n.down ? Math.max(0, Math.min(1, (LIES - (v.w.t - Number(x.n.down))) / 20)) : 1; return [{ pic: deerPic(h.pose, h.right, h.frame, stagOf(v, x)), x: h.px, y: h.py, ...(fade < 1 ? { fade } : {}) }]; },
  /** Through the trees before it, so that it can be seen; the mark when it has heard something; what is thrown, on its way. */
  shine: (v): Stamp[] => {
    if (v.reach === 'wide') return []; const out: Stamp[] = []; const mark = new Set<unknown>(); for (const x of v.things) {
      if (x.kind !== 'deer/deer' || x.n.down) continue; const h = itOf(v, x); if (v.dark < 0.5) out.push({ pic: deerPic(h.pose, h.right, h.frame, stagOf(v, x)), x: h.px, y: h.py, fade: 0.4 }); if (h.pose !== 'run' && !mark.has(x.n.g) && v.dark < 0.5 && alarm(v.w, v.land, String(x.n.g)) >= UP) { mark.add(x.n.g); out.push({ pic: heardPic(Math.floor(v.clock * 4) % 2), x: h.px + (h.right ? 15 : -15), y: h.py - 44 }); }
    }
    for (const p of v.shown) { const s = p.plan?.steps[0]; if (s?.do !== 'act' || s.act.kind !== 'deer/throw' || p.mask) continue; const x = v.w.things[s.act.on as Thing['id']]; const k = (shareOf(v, p) - 0.6) / 0.4; if (!x || k <= 0) continue; const h = itOf(v, x); const [a, b] = cellPx(placeOf(v.w as World, p) as Cell); const dx = h.px - a; const dy = h.py - b; out.push({ pic: flyingPic(dx, dy, p.hand === 'bow' || !!p.belt?.includes('bow')), x: Math.round(a + dx * k), y: Math.round(b + dy * k - 20 - 14 * k * (1 - k)) }); }
    return out;
  },
  person,
}];

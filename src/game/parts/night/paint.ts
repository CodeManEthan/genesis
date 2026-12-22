import { apart2, isDark, peopleIn, placeOf, ranked } from '../../core.ts';
import type { Person, Thing } from '../../types.ts';
import { cellPx, pxOfTile, spotOf } from '../../page/ground.ts';
import type { PersonAct } from '../../../art-people.ts';
import type { Painter, Stamp, View } from '../../page/types.ts';
import { coldPic, farPic, mothPic, postPic, smokePic, type PostState } from './art.ts';
import { isCold, peatIn, torchLeft } from './rules.ts';

const num = (id: string): number => Number(id.slice(1));
const beat = (v: View, x: { id: string }, a: number, n: number): number => (Math.floor(v.clock * a) + num(x.id) * 3) % n;
const left = (v: View, x: Thing): number => ((x.light?.to ?? 0) < 0 ? 1e9 : (x.light?.to ?? 0) - v.w.t);
/** High while there is an hour in it, low until it is out, black ends for an hour after, then nothing. */
const stateOf = (v: View, x: Thing): PostState => { const n = left(v, x); return x.n.oil ? (n > 0 ? 'oil' : 'oil-out') : n > 600 ? 'high' : n > 0 ? 'low' : n > -600 ? 'cold' : 'empty'; };
const POSE: Record<string, PersonAct> = { 'night/sticks': 'gather', 'night/torch': 'warm', 'night/douse': 'warm', 'night/feed': 'warm', 'night/post': 'hammer', 'night/fill': 'point', 'night/out': 'point' };

/** Everybody with a torch as it is seen from far off: one light for a squad. */
function carried(v: View): Stamp[] {
  const out: Stamp[] = []; const had = new Set<string>();
  for (const p of peopleIn(v.w, v.land)) { if (p.hand !== 'torch' || p.down !== null) continue; if (p.squad && ranked(v.w, p)) { if (had.has(p.squad)) continue; had.add(p.squad); } const [x, y] = spotOf(v.w, p); out.push({ pic: farPic(beat(v, p, 3, 2), false), x, y, fade: v.dark < 1 ? Math.ceil(v.dark * 4) / 4 : 1 }); }
  return out;
}
const isLow = (p: Person): boolean => p.down !== null || p.plan?.steps[0]?.do === 'sleep';

export const painters: Painter[] = [{
  kinds: ['night/post'],
  things: (v, x): Stamp[] => { const [px, py] = cellPx(x.at); return [{ pic: postPic(stateOf(v, x), beat(v, x, 6, 4), false), x: px, y: py }]; },
  shine: (v): Stamp[] => {
    const out: Stamp[] = [];
    for (const x of v.things) {
      const post = x.kind === 'night/post'; if ((!post && x.kind !== 'hands/fire') || left(v, x) <= 0) continue; const [px, py] = cellPx(x.at);
      if (v.reach === 'wide') { if (v.dark > 0) out.push({ pic: farPic(beat(v, x, 3, 2), !post), x: px, y: py, fade: Math.ceil(v.dark * 4) / 4 }); continue; }
      if (!post) { if (peatIn(v.w, x)) out.push({ pic: smokePic(beat(v, x, 6, 8)), x: px, y: py, fade: v.dark > 0.5 ? 0.6 : 1 }); continue; }
      if (v.dark > 0) { out.push({ pic: postPic(stateOf(v, x), beat(v, x, 6, 4), true), x: px, y: py }); if (v.dark > 0.6 && v.reach === 'close') out.push({ pic: mothPic(beat(v, x, 7, 16), num(x.id)), x: px, y: py - 30 }); }
    }
    if (v.dark > 0 && v.reach === 'wide') out.push(...carried(v));
    if (v.reach === 'close') for (const p of v.shown) if (p.wetTo > v.w.t && !isLow(p) && isCold(v.w, p)) { const { gx, gy } = v.where(p); const [px, py] = pxOfTile(gx, gy); out.push({ pic: coldPic(beat(v, p, 7, 8), v.how(p).faceRight !== false), x: Math.round(px), y: Math.round(py) }); }
    return out;
  },
  person: (v, p) => {
    if (isLow(p)) return {}; const out: ReturnType<NonNullable<Painter['person']>> = {}; const s = p.plan?.steps[0]; const c = placeOf(v.w, p);
    const to = (at: number): void => { const [x] = pxOfTile(v.where(p).gx, v.where(p).gy); const d = cellPx(at)[0] - x; if (Math.abs(d) >= 3) out.faceRight = d > 0; };
    if (p.hand === 'torch') out.torch = torchLeft(v.w, p) > 200 ? 1 : 0.3; // it gets small before it is out
    if (s?.do === 'act' && !p.mask && s.act.kind.startsWith('night/')) { const act = POSE[s.act.kind]; if (act) out.act = act; if (s.act.kind === 'night/sticks') out.grass = 1; const x = typeof s.act.on === 'string' ? v.w.things[s.act.on] : null; if (x) to(x.at); return out; }
    if (p.wetTo > v.w.t && isCold(v.w, p)) out.dx = Math.floor(v.clock * 14 + num(p.id)) % 2; // they shiver
    if (p.plan || p.mask || p.hand || p.pulls || p.squad || p.back || Object.keys(p.load).length || !(isDark(v.w.t) || p.wetTo > v.w.t) || v.how(p).moving) return out;
    for (const x of v.things) if (x.kind === 'hands/fire' && left(v, x) > 0 && apart2(x.at, c) <= 9) { out.act = 'warm'; to(x.at); break; } // whoever stands by a fire with nothing in their hands holds them out to it
    return out;
  },
}];

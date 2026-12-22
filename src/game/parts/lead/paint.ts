import type { PersonState } from '../../../art-people.ts';
import { apart2, isGrown, loads, placeOf, ranked } from '../../core.ts';
import { cellPx, pxOfTile } from '../../page/ground.ts';
import type { Painter, Shift, Stamp, View } from '../../page/types.ts';
import { GOODS, type Good, type Person, type PersonId, type World } from '../../types.ts';
import { askPic, callOver, layOver, logOver, orderPic, whittleOver } from './art.ts';
import { ledBy, question, sliceOf } from './rules.ts';

const num = (id: string): number => Number(id.slice(1));
const STILL = 5; const CALLS = 1.6; const LAYS = 0.9; const TURN = 2.2; // seconds: until a habit begins, an arm is up, a load goes down, a look goes to the next one

/* ---- the page's own memory of what it has seen, and nothing the rules know ---- */
interface Kept { t: number; land: string; reach: string; still: Map<PersonId, { x: number; y: number; at: number }>; size: Map<PersonId, { n: number; at: number }>; load: Map<PersonId, { n: number; what: Good; at: number }>; pairs: Map<PersonId, { to: [number, number] | null; right: boolean }>; asked: PersonId | null }
const kept = new WeakMap<object, Kept>();
const px = (v: View, p: Person): [number, number] => { const { gx, gy } = v.where(p); return pxOfTile(gx, gy); };
const near4 = (n: number): number => Math.round(n / 4) * 4;
function seen(v: View): Kept {
  let k = kept.get(v.w); if (k && k.t === v.w.t && k.land === v.land && k.reach === v.reach) return k; if (!k) kept.set(v.w, k = { t: -1, land: '', reach: '', still: new Map(), size: new Map(), load: new Map(), pairs: new Map(), asked: null }); const fresh = k.land !== v.land || v.w.t - k.t > 40; k.land = v.land; k.reach = v.reach;
  if (k.asked === null || fresh || v.w.t % 20 < 5) k.asked = v.me ? question(v.w as World, v.land)?.id ?? null : null; k.t = v.w.t; if (v.reach !== 'close') return k; k.pairs.clear(); const wood: Person[] = [];
  for (const p of v.shown) {
    if (!p.squad) continue; const q = v.w.squads[p.squad]; if (!q) continue; const [x, y] = px(v, p); const n = loads(p.load); const had = k.load.get(p.id);
    if (!had || had.n !== n) { const down = !!had && !fresh && had.n > 1 && n === 1 && !p.pulls; k.load.set(p.id, { n, what: GOODS.find((g) => p.load[g]) ?? 'wood', at: down ? v.clock : -9 }); }
    if (q.who[0] === p.id) { const s = k.still.get(p.id); if (!s || Math.hypot(s.x - x, s.y - y) > 3 || p.mask || p.plan || p.down !== null) k.still.set(p.id, { x, y, at: v.clock }); const c = k.size.get(p.id); if (!c || c.n !== q.who.length) k.size.set(p.id, { n: q.who.length, at: !fresh && q.who.length > (c?.n ?? 1) ? v.clock : -9 }); }
    if (p.load.wood && n === p.load.wood && !p.pulls && p.down === null && p.hand !== 'torch' && p.hand !== 'sack' && v.how(p).moving) wood.push(p);
  }
  for (const [i, a] of wood.entries()) { // two of a squad who carry wood the same way, a log's length apart: one log between them
    if (k.pairs.has(a.id)) continue; let best: Person | null = null; let bd = 1e9; const [ax, ay] = px(v, a); const right = v.how(a).faceRight !== false;
    for (const b of wood.slice(i + 1)) { if (b.squad !== a.squad || k.pairs.has(b.id) || (v.how(b).faceRight !== false) !== right || v.how(b).view !== v.how(a).view || apart2(placeOf(v.w as World, a), placeOf(v.w as World, b)) > 9) continue; const [bx, by] = px(v, b); const d = Math.hypot(ax - bx, ay - by); if (d >= 20 && d <= 38 && d < bd) { bd = d; best = b; } }
    if (!best) continue; const [bx, by] = px(v, best); const first = ay <= by ? a : best; const other = first === a ? best : a; const [fx, fy] = px(v, first), [ox, oy] = px(v, other); k.pairs.set(first.id, { to: [near4(ox - fx), near4(oy - fy)], right }); k.pairs.set(other.id, { to: null, right });
  }
  return k;
}

/** What somebody who leads does when there is nothing to do: one whittles a little apart, one looks at the way ahead, one looks from one to the next of the others. */
function habit(v: View, p: Person, k: Kept): Partial<PersonState> & Shift {
  const s = k.still.get(p.id); const for_ = s ? v.clock - s.at : 0; if (for_ < STILL || p.plan || p.mask || p.pulls || loads(p.load) || p.hand || p.down !== null) return {}; const q = ledBy(v.w, p.id); if (!q) return {}; const [x, y] = s ? [s.x, s.y] : px(v, p);
  switch (num(p.id) % 3) {
    case 0: return { act: 'sit', over: whittleOver(Math.floor(v.clock * 3) % 4), dx: 8, dy: 4 };
    case 1: { const st = sliceOf(v.w).stands[p.id]; const to = st && st.do !== 'none' ? cellPx(st.at) : null; const away = to && Math.hypot(to[0] - x, to[1] - y) > 40; return away ? { faceRight: to[0] > x, view: Math.abs(to[1] - y) > Math.abs(to[0] - x) ? (to[1] > y ? 'front' : 'back') : 'side' } : { view: 'back' }; }
    default: { const l = q.who.slice(1).map((i) => v.w.people[i]).filter((o) => o && o.land === p.land); if (!l.length) return {}; const [ox, oy] = px(v, l[Math.floor(for_ / TURN) % l.length]); return { faceRight: ox > x, view: Math.abs(oy - y) > Math.abs(ox - x) * 1.2 ? (oy > y ? 'front' : 'back') : 'side' }; }
  }
}
function drawnAs(v: View, p: Person): Partial<PersonState> & Shift {
  const lead = sliceOf(v.w).leaders.includes(p.id); const out: Partial<PersonState> & Shift = lead ? { leader: true } : p.squad && sliceOf(v.w).stands[p.id] ? { leader: undefined } : {}; if (!p.squad || p.down !== null) return out; const k = seen(v);
  const l = k.load.get(p.id); if (l && v.clock - l.at < LAYS && v.clock >= l.at && !p.pulls) return { ...out, act: 'gather', grass: undefined, moving: false, over: layOver(l.what, Math.min(2, Math.floor(((v.clock - l.at) / LAYS) * 3))) };
  const pair = k.pairs.get(p.id); if (pair && ranked(v.w as World, p) === !!p.squad) return { ...out, load: 'shoulder', ...(pair.to ? { over: logOver(...pair.to) } : {}) };
  if (v.w.squads[p.squad]?.who[0] !== p.id) return out; const c = k.size.get(p.id); if (c && v.clock >= c.at && v.clock - c.at < CALLS && !p.pulls && !v.how(p).moving) return { ...out, act: 'wave', over: callOver(Math.floor(v.clock * 5)) };
  return { ...out, ...habit(v, p, k) };
}

export const painters: Painter[] = [{
  kinds: [],
  ground: (v): Stamp[] => {
    if (v.reach === 'wide') return []; const out: Stamp[] = []; const { stands } = sliceOf(v.w);
    for (const i in stands) { const st = stands[i as PersonId]; const p = v.w.people[i as PersonId]; if (st.do === 'none' || !p || p.land !== v.land || (st.with && !st.rests)) continue; const [x, y] = cellPx(st.at); out.push({ pic: orderPic(st.do, st.rests === 1, Math.floor(v.clock * 2 + num(i)), v.reach !== 'close'), x, y }); }
    return out;
  },
  shine: (v): Stamp[] => { if (v.reach === 'wide' || !v.me) return []; const i = seen(v).asked; const p = i && v.w.people[i]; if (!p || !v.shown.includes(p) || !isGrown(v.w as World, p) || p.plan?.steps[0]?.do === 'sleep') return []; const [x, y] = px(v, p); return [{ pic: askPic(Math.floor(v.clock * 2)), x: Math.round(x), y: Math.round(y) }]; },
  person: drawnAs,
}];

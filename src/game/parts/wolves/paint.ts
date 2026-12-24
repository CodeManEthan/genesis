import { apart2, hourOf, litAt, openAt, placeOf, thingsOf } from '../../core.ts';
import type { Cell, Kind, Person, Thing } from '../../types.ts';
import { HIGH, WIDE } from '../../types.ts';
import { fencesIn } from '../../building.ts';
import { CH, CW, cellPx, pxOfTile, type Px } from '../../page/ground.ts';
import type { PersonAct } from '../../../art-people.ts';
import type { Painter, Stamp, View } from '../../page/types.ts';
import { basketPic, curledPic, deerPic, denPic, denSmokePic, eyesPic, felledPic, floorPic, greatPic, printsPic, roundPic, skinPic, snapPic, spotPic, wolfPic, type PostState, type WolfPose } from './art.ts';
import { sliceOf, woodOf } from './rules.ts';

const num = (id: string): number => Number(id.slice(1));
const beat = (v: View, x: { id: string }, a: number, n: number): number => (Math.floor(v.clock * a) + num(x.id) * 3) % n;
const stateOf = (v: View, x: Thing): PostState => { const n = (x.light?.to ?? 0) - v.w.t; return n > 600 ? 'high' : n > 0 ? 'low' : 'out'; };
const POSE: Record<string, PersonAct> = { 'wolves/post': 'hammer', 'wolves/fill': 'point', 'wolves/smoke': 'warm', 'wolves/block': 'gather', 'wolves/fell': 'chop', 'wolves/wear': 'gather' };
const FAR_JUMP = 100; // squared cells: further than this in one second nobody saw them go

/** Does a fence stand between the two cells? */
function fenced(v: View, a: Cell, b: Cell): boolean { const all = fencesIn(v.w, v.land); if (!all || a === b) return false; const du = (b % WIDE) - (a % WIDE); const dv = Math.floor(b / WIDE) - Math.floor(a / WIDE); const m = Math.max(Math.abs(du), Math.abs(dv)); for (let i = 1; i < m; i++) if (all.has(a + Math.round((dv * i) / m) * WIDE + Math.round((du * i) / m))) return true; return false; }
/** Between two seconds they are on the way from the one cell to the other. */
function where(v: View, x: Thing): { at: Px; right: boolean; new: number } {
  const from = Number(x.n.from ?? x.at); const since = v.w.t - Number(x.n.t0 ?? 0); const b = cellPx(x.at); const target = typeof x.n.who === 'string' && x.n.who ? v.w.people[x.n.who as Person['id']] : null;
  const a = cellPx(from); const mid = Math.floor((Math.floor(from / WIDE) + Math.floor(x.at / WIDE)) / 2) * WIDE + Math.floor(((from % WIDE) + (x.at % WIDE)) / 2); const jump = apart2(from, x.at) > FAR_JUMP || (apart2(from, x.at) > 4 && litAt(v.w, v.land, mid)) || fenced(v, from, x.at); // never seen to run through a light or a fence
  const k = jump ? 1 : Math.max(0, Math.min(1, since / 20)); const at: Px = [Math.round(a[0] + (b[0] - a[0]) * k), Math.round(a[1] + (b[1] - a[1]) * k)];
  const to = target && target.land === v.land ? cellPx(placeOf(v.w, target))[0] - at[0] : b[0] - a[0]; return { at, right: Math.abs(to) < 2 ? num(x.id) % 2 === 0 : to > 0, new: jump ? Math.min(1, (since + 4) / 16) : 1 };
}
const moves = (v: View, x: Thing): boolean => x.n.from !== x.at && v.w.t - Number(x.n.t0 ?? 0) < 20;
const poseOf = (v: View, x: Thing): WolfPose => x.n.is === 'bite' ? 'bite' : moves(v, x) ? (x.n.is === 'run' || apart2(Number(x.n.from), x.at) > 16 ? 'run' : 'walk') : x.n.is === 'growl' ? 'growl' : 'stand';
function wolf(v: View, x: Thing): Stamp[] {
  const { at: [px, py], right, new: fresh } = where(v, x); const is = x.n.is; const fade = fresh < 1 ? { fade: Math.ceil(fresh * 4) / 4 } : {}; const going = moves(v, x);
  if (is === 'sleep' && !going) { const wood = woodOf(v.w, v.land); const frame = beat(v, x, 0.7, 2); if (wood && apart2(x.at, wood.den) <= 1 && sliceOf(v.w)[v.land]?.state !== 2) { const [dx, dy] = cellPx(wood.den); const first = x.at === wood.den; return [{ pic: curledPic(first, frame), x: dx + (first ? -6 : 8), y: dy + (first ? 0 : 3), foot: dy + (first ? 1 : 2) }]; } return [{ pic: curledPic(num(x.id) % 2 === 0, frame), x: px, y: py }]; }
  const pose = poseOf(v, x);
  return [{ pic: wolfPic(pose, right, Math.floor(v.clock * (pose === 'run' ? 10 : pose === 'walk' ? 7 : 5)) % 4), x: px, y: py, ...fade }];
}
const awake = (x: Thing): boolean => x.kind === 'wolves/wolf' && x.n.is !== 'sleep';

/** Four deer about an empty den, from five in the afternoon until eight. They are away as soon as somebody comes near. */
function deer(v: View, den: Thing): Stamp[] {
  const h = hourOf(v.w.t); if (sliceOf(v.w)[v.land]?.state !== 3 || h < 17 || h >= 20) return []; const out: Stamp[] = []; const u = den.at % WIDE, r = Math.floor(den.at / WIDE);
  ([[-5, 3], [-2, 5], [4, 4], [6, 1]] as const).forEach(([du, dv], i) => { const cu = u + du, cv = r + dv; const c: Cell = cv * WIDE + cu; if (cu < 1 || cv < 1 || cu >= WIDE - 1 || cv >= HIGH - 1 || !openAt(v.w, v.land, c) || v.shown.some((p) => apart2(placeOf(v.w, p), c) <= 12)) return; const [px, py] = cellPx(c); const up = Math.floor(v.clock / 3 + i * 1.7) % 4 === 0; out.push({ pic: deerPic(up ? 0 : 1, i % 2 === 0, i), x: px, y: py }); }); return out;
}
/** Is somebody smoking them out now, or was it done within the last two hours? */
function smoke(v: View, den: Thing): Stamp[] {
  const now = v.shown.some((p) => { const s = p.plan?.steps[0]; return s?.do === 'act' && s.act.kind === 'wolves/smoke'; }); const after = den.n.smoke !== undefined && v.w.t - Number(den.n.smoke) < 1200; if (!now && !after) return []; const [px, py] = cellPx(den.at); return [{ pic: denSmokePic(beat(v, den, 5, 8), now), x: px, y: py, foot: py + 3 }];
}

/** A crown is as wide as three people and as high as four: it turns part clear before whoever is steered, a wolf that is up, and a light. */
function hides(v: View, x: number, y: number): boolean {
  const behind = ([a, b]: Px): boolean => Math.abs(a - x) < 34 && b < y && b > y - 108;
  if (v.me && v.me.land === v.land) { const { gx, gy } = v.where(v.me); if (behind(pxOfTile(gx, gy))) return true; } return ['wolves/wolf', 'wolves/post', 'wolves/den'].some((k) => thingsOf(v.w, v.land, k as Kind).some((t) => (k !== 'wolves/wolf' || awake(t)) && behind(cellPx(t.at))));
}

export const painters: Painter[] = [{
  kinds: ['wolves/den', 'wolves/wolf', 'wolves/great', 'wolves/post', 'wolves/prints', 'wolves/pelt'],
  things: (v, x): Stamp[] => {
    if (v.reach === 'wide') return []; const [px, py] = cellPx(x.at);
    switch (x.kind) {
      case 'wolves/den': return [{ pic: denPic(x.n.used ? 1 : 0, x.n.shut ? (x.n.with === 'wood' ? 'wood' : 'stone') : ''), x: px, y: py }, ...smoke(v, x), ...deer(v, x)];
      case 'wolves/wolf': return wolf(v, x);
      case 'wolves/great': return [{ pic: greatPic(num(x.id)), x: px, y: py, ...(hides(v, px, py) ? { fade: 0.35 } : {}) }];
      case 'wolves/post': return [{ pic: basketPic(stateOf(v, x), beat(v, x, 6, 4), 'all'), x: px, y: py }];
      case 'wolves/pelt': return [{ pic: skinPic(String(x.n.what)), x: px, y: py }];
    }
    return [];
  },
  ground: (v): Stamp[] => {
    if (v.reach === 'wide') return []; const r = sliceOf(v.w)[v.land]; const wood = r && woodOf(v.w, v.land); if (!wood) return []; const out: Stamp[] = []; const [dx, dy] = cellPx(wood.den); out.push({ pic: floorPic(7 * CW, 7 * CH, 3), x: dx, y: dy });
    const up = new Set(thingsOf(v.w, v.land, 'wolves/great').map((x) => x.at)); for (const [id, c] of wood.greats) { const [px, py] = cellPx(c); out.push({ pic: floorPic(3 * CW, 3 * CH, id), x: px, y: py }); if (!up.has(c)) out.push({ pic: felledPic(id), x: px, y: py }); }
    if (r.state === 0) for (const c of wood.spots) if (!v.things.some((x) => x.kind === 'wolves/post' && x.at === c)) { const [px, py] = cellPx(c); out.push({ pic: spotPic(), x: px, y: py }); }
    for (const x of v.things) if (x.kind === 'wolves/prints') { const [px, py] = cellPx(x.at); out.push({ pic: printsPic(), x: px, y: py }); }
    for (const s of v.w.sightings) if (s.land === v.land && s.id.startsWith('wolves/at-')) { const [px, py] = cellPx(s.at); out.push({ pic: roundPic(Math.min(2, s.step)), x: px, y: py }); }
    return out;
  },
  shine: (v): Stamp[] => {
    if (v.dark <= 0 || v.reach === 'wide') return []; const out: Stamp[] = [];
    for (const x of v.things) {
      if (x.kind === 'wolves/post' && stateOf(v, x) !== 'out') { const [px, py] = cellPx(x.at); out.push({ pic: basketPic(stateOf(v, x), beat(v, x, 6, 4), 'shine'), x: px, y: py }); continue; }
      if (!awake(x) || v.dark < 0.5 || litAt(v.w, v.land, x.at)) continue; const { at: [px, py], right, new: fresh } = where(v, x);
      if (!litAt(v.w, v.land, Math.floor(py / CH + HIGH / 2) * WIDE + Math.floor(px / CW + WIDE / 2))) { const shut = beat(v, x, 5, 23); out.push({ pic: eyesPic(poseOf(v, x), x.n.is === 'growl' ? 2 : shut === 0 ? 0 : shut === 1 ? 1 : 2, right), x: px, y: py, ...(fresh < 1 ? { fade: Math.ceil(fresh * 4) / 4 } : {}) }); }
      if (x.n.is === 'bite') { const p = v.w.people[String(x.n.who) as Person['id']]; const since = v.w.t - Number(x.n.t0); if (p && since < 12) { const { gx, gy } = v.where(p); const [bx, by] = pxOfTile(gx, gy); out.push({ pic: snapPic(since < 6 ? 0 : 1), x: Math.round(bx), y: Math.round(by) }); } }
    }
    return out;
  },
  person: (v, p) => {
    const s = p.plan?.steps[0]; if (s?.do !== 'act' || p.mask || p.down !== null || !s.act.kind.startsWith('wolves/')) return {}; const on = typeof s.act.on === 'string' ? v.w.things[s.act.on]?.at : s.act.on; const [x] = pxOfTile(v.where(p).gx, v.where(p).gy); const d = on === undefined ? 0 : cellPx(on)[0] - x;
    const turn = Math.abs(d) < 3 ? {} : { faceRight: d > 0 }; if (s.act.kind === 'wolves/hunt') return { act: undefined, spear: 'level', ...turn }; const act = POSE[s.act.kind]; return act ? { act, ...turn } : turn;
  },
}];

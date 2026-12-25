import { drawHandcart, drawPennant, type PersonAct, type PersonState } from '../../../art-people.ts';
import { drawFire, drawShallows, type FireState } from '../../../art-first.ts';
import { offers } from '../../offers.ts';
import { apart2, fills, loads, roll, thingsOf } from '../../core.ts';
import { GOODS, type Good, type LandId, type Person, type Survey, type Thing, type World } from '../../types.ts';
import type { Painter, Pic, Shift, Stamp, View } from '../../page/types.ts';
import { cellPx, isShallow, letterAt, midRiver, pxOfTile } from '../../page/ground.ts';
import { grownTo } from './rules.ts';
import { stonesOf } from './stones.ts';
import { FEATHER, SASH, SEWING, armful, drawBlaze, drawGlow, bramblePic, bushPic, gravelPic, heapPic, lyingPic, pathPic, pebblePic, rushPic, saplingPic, soggyPic, tumblePic, twigsPic } from './art.ts';

/* ---- fires ---- */
export const firePic = (state: FireState, frame: number, shine: boolean): Pic => ({ key: `hands/fire|${state}|${state === 'dead' ? 0 : frame}|${shine ? 1 : 0}`, w: 64, h: 72, ax: 32, ay: 52, draw: (c, x, y) => {
  const at = frame / 4 + 0.1; if (state === 'large' || state === 'low') { if (!shine) drawFire(c, x, y, state, at, 'under'); drawBlaze(c, x, y - 1, frame, state === 'large' ? 1 : 0.62); return; }
  if (shine && state === 'embers') drawGlow(c, x, y); drawFire(c, x, y, state, at, shine ? 'shine' : 'all');
} });
/** High while it has an hour left, low until it is out, glowing for an hour after. */
const fireState = (v: View, x: Thing): FireState => { const left = (x.light?.to ?? 0) < 0 ? 1e9 : (x.light?.to ?? 0) - v.w.t; return left > 600 ? 'large' : left > 0 ? 'low' : left > -600 ? 'embers' : 'dead'; };
const frameOf = (v: View, x: Thing): number => (Math.floor(v.clock * 8) + Number(x.id.slice(1)) * 3) % 8;

/* ---- the cart ---- */
const goodsOf = (x: Thing): 'logs' | 'sacks' => ((x.holds?.wood ?? 0) * 2 >= loads(x.holds ?? {}) ? 'logs' : 'sacks');
export const cartPic = (full: number, goods: 'logs' | 'sacks', by?: PersonState & { lookKey: string }, trip = false): Pic => ({
  key: `hands/cart|${trip ? 'trip|' : ''}${full}|${goods}|${by ? `${by.lookKey}${by.look.cut}${by.faceRight === false ? 'l' : 'r'}${by.moving ? 'm' : ''}${by.phase}${by.leader ? 'L' : ''}` : ''}`, w: 128, h: 80, ax: 64, ay: 56,
  draw: (c, x, y) => { if (trip) drawPennant(c, x + (by?.faceRight === false ? 22 : -22), y - 16, '#e8b52e', by?.faceRight === false, by?.phase ?? 0, 28); drawHandcart(c, x, y, { load: full / 4, goods, ...(by ? { look: by.look, faceRight: by.faceRight, moving: by.moving, phase: by.phase, leader: by.leader } : {}) }); },
});

/* ---- what lies between the two, and the shallows, once for each land ---- */
interface Laid { gap: Stamp[]; about: Stamp[]; river: ((frame: number) => Stamp) | null }
const laid = new WeakMap<Survey, Laid>();
function lay(v: View): Laid {
  const s = v.w.lands[v.land].survey; const had = laid.get(s); if (had) return had; const gap: Stamp[] = [];
  s.gap.cells.forEach((c, i) => {
    const [x, y] = cellPx(c); const n = roll(v.w.seed, 'gap', v.land, c); const dx = (n % 7) - 3, dy = ((n >> 4) % 5) - 2; const at = (pic: Pic): void => { gap.push({ pic, x: x + dx, y: y + dy }); };
    if (s.gap.kind === 'wood') { at(bramblePic(n >> 8)); if (i % 3 === 0) at(bushPic(n >> 12)); }
    else if (s.gap.kind === 'stones') { at(gravelPic(n >> 8)); if (n % 5 < 3) at(tumblePic(n >> 12)); }
    else if (s.gap.kind === 'wet') { at(soggyPic(n >> 8)); if (n % 3) at(rushPic(n >> 12)); }
  });
  gap.sort((a, b) => a.y - b.y);
  /* what bare hands take: the stones that can be picked up, and in the woods here and there a bush of nothing but sticks. They come off any bush */
  const about: Stamp[] = stonesOf(v.w, v.land).map((c) => { const [x, y] = cellPx(c); return { pic: pebblePic(c), x, y }; }); const trees = new Set(s.trees.map((t) => t[1])); const not = new Set(s.gap.cells);
  for (let c = 0; c < 80 * 92; c++) if (letterAt(v.w, v.land, c) === 'w' && !trees.has(c) && !not.has(c)) { const n = roll(v.w.seed, 'twigs', v.land, c); if (n % 14 === 0) { const [x, y] = cellPx(c); about.push({ pic: twigsPic(n >> 8), x: x + ((n >> 4) % 5) - 2, y }); } }
  about.sort((a, b) => a.y - b.y);
  const shoal = s.places.shallows; let river: ((frame: number) => Stamp) | null = null;
  if (shoal !== undefined && v.map.river.length > 1) {
    const mid = midRiver(v.map, shoal); let lo = 0, hi = 0; const cells = Array.from({ length: 80 * 92 }, (_, c) => c).filter((c) => letterAt(v.w, v.land, c) === ':');
    const r = v.map.river; const i = Math.min(r.length - 2, Math.floor(mid.k)); const tx = r[i + 1][0] - r[i][0], ty = r[i + 1][1] - r[i][1]; const tl = Math.hypot(tx, ty) || 1;
    for (const c of cells) { const [x, y] = cellPx(c); const d = ((x / 32 + y / 16 - mid.gx) * tx + (y / 16 - x / 32 - mid.gy) * ty) / tl; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const len = Math.max(3, Math.min(12, hi - lo + 0.7)); const [px, py] = pxOfTile(mid.gx, mid.gy); const W = 440, H = 300;
    river = (f) => ({ x: Math.round(px), y: Math.round(py), pic: { key: `hands/shallows|${v.w.seed}|${v.land}|${f}`, w: W, h: H, ax: W / 2, ay: H / 2, draw: (c, x, y) => { c.save(); c.translate(x - Math.round(px), y - Math.round(py)); drawShallows(c, r as [number, number][], mid.gx, mid.gy, v.map.riverWidth, len, f / 8); c.restore(); } } });
  }
  const out = { gap, about, river }; laid.set(s, out); return out;
}
/** The trees in a way that has been cleared: two of three are gone from the picture, and all of them stay in the survey. */
export function thinned(w: View['w'], land: LandId): number[] {
  const l = thingsOf(w, land, 'hands/path'); if (!l.length) return []; const cells = new Set(l.flatMap((x) => x.way?.cells ?? [])); return w.lands[land].survey.trees.filter(([id, c]) => cells.has(c) && id % 3 > 0).map(([id]) => id);
}

/* ---- people ---- */
const POSE: Record<string, PersonAct> = { fell: 'chop', clear: 'chop', forage: 'gather', break: 'gather', stone: 'warm', plant: 'warm', fire: 'warm', relight: 'warm', cook: 'warm', 'fire-away': 'warm', axe: 'hammer', spear: 'hammer', sack: 'gather', pack: 'sit' };
const CHORES: readonly PersonAct[] = ['warm', 'hammer', 'chop', 'warm']; // 'gather' has a crate of red berries with it: only for picking them, or with `grass`, a sheaf in its place
const SIGNS: Partial<Record<Person['trait'], Shift['over']>> = { adventurous: FEATHER, charismatic: SASH };
/** What they are at: a pose, and which way they turn for it. */
function busy(v: View, p: Person): Partial<PersonState> & Shift {
  const s = p.plan?.steps[0]; if (!s || p.mask) return {}; const [x] = pxOfTile(v.where(p).gx, v.where(p).gy); const to = (c: number): Partial<PersonState> => { const d = cellPx(c)[0] - x; return Math.abs(d) < 3 ? {} : { faceRight: d > 0 }; };
  if (s.do === 'act') {
    const [part, kind] = s.act.kind.split('/'); const on = typeof s.act.on === 'string' ? v.w.things[s.act.on]?.at : s.act.on; const turn = on === undefined ? {} : to(on);
    if (s.act.kind === 'hands/hunt') return { spear: 'level', ...turn }; const act = part === 'hands' ? POSE[kind] : part === 'life' ? undefined : CHORES[Number(p.id.slice(1)) % 4]; return act ? { act, ...turn, ...(kind === 'pack' && part === 'hands' ? { over: SEWING } : {}), ...((kind === 'sack' || kind === 'break') && part === 'hands' ? { grass: 1 as const } : {}) } : turn;
  }
  if (s.do === 'sleep') return { act: 'sleep' }; if (s.do !== 'wait') return {};
  for (const f of v.things) if (f.kind === 'hands/fire' && f.light && (f.light.to < 0 || f.light.to > v.w.t) && apart2(f.at, Math.floor(p.v / 4096) * 80 + Math.floor(p.u / 4096)) <= 12) return { act: Number(p.id.slice(1)) % 3 ? 'warm' : 'sit', ...to(f.at) };
  return {};
}
function drawnAs(v: View, p: Person): Partial<PersonState> & Shift {
  const out: Partial<PersonState> & Shift = busy(v, p); const low = p.down !== null || out.act === 'sleep'; const how = v.how(p);
  if (!v.w.rules.traits) { if (p.trait === 'hardy') out.look = { ...how.look, cut: 'tunic' }; else if (!low) { const sign = SIGNS[p.trait], held = out.over; out.over = sign && held ? { key: `${sign.key}+${held.key}`, draw: (c, x, y, s) => { sign.draw(c, x, y, s); held.draw(c, x, y, s); } } : sign ?? held; } }
  if (p.wear && p.wear !== 'coat') out.worn = p.wear; if (p.wetTo > v.w.t) out.wet = 1; if (low) return out;
  if (p.pulls && v.w.things[p.pulls]?.kind === 'hands/cart') return { ...out, act: 'pull', hide: true };
  const cell = Math.floor(p.v / 4096) * 80 + Math.floor(p.u / 4096); if ((!out.act) && isShallow(v.w, v.land, p.plan?.steps[0]?.do === 'go' ? here(v, p) : cell)) out.wade = 'knee';
  if (p.hand === 'torch') out.torch = 1; if (out.act) return out;
  const n = fills(p.load); const what = GOODS.find((g) => p.load[g]); if (p.back === 'pack') out.load = 'pack'; else if (what && p.hand === 'sack') out.load = 'sack';
  if (what && !out.load) { if (what === 'wood') out.load = n > 1 ? 'log' : 'sticks'; else { const a = armful(what as Good, n); const sign = out.over; out.over = sign ? { key: `${sign.key}+${a.key}`, draw: (c, x, y, s) => { sign.draw(c, x, y, s); a.draw(c, x, y, s); } } : a; } }
  if ((p.hand ?? p.belt?.[0]) === 'spear' && !out.spear && !out.load && !what) out.spear = 'up'; return out;
}
const here = (v: View, p: Person): number => { const { gx, gy } = v.where(p); return Math.floor(gx + gy + 46) * 80 + Math.floor(gx - gy + 40); };

export const painters: Painter[] = [{
  kinds: ['hands/fire', 'hands/heap', 'hands/path', 'hands/cart', 'hands/lying', 'hands/sapling'],
  things: (v, x): Stamp[] => {
    if (x.kind === 'hands/path') return []; const { gx, gy } = v.at(x.at); const [px, py] = pxOfTile(gx, gy);
    if (x.kind === 'hands/fire') return [{ pic: firePic(fireState(v, x), frameOf(v, x), false), x: px, y: py }];
    if (x.kind === 'hands/sapling') { const k = grownTo(v.w, x); return [{ pic: saplingPic(k >= 1 ? 2 : k >= 1 / 3 ? 1 : 0, Number(x.id.slice(1))), x: px, y: py }]; }
    if (x.kind === 'hands/heap') return [{ pic: heapPic(x.holds ?? {}), x: px, y: py }];
    if (x.kind === 'hands/lying') return [{ pic: lyingPic(String(x.n.what)), x: px, y: py }];
    const full = Math.ceil((fills(x.holds ?? {}) / (x.room ?? 24)) * 4); const by = x.puller ? v.w.people[x.puller] : null; const trip = offers.trade.onTrip(v.w as World, x); if (!by) return [{ pic: cartPic(full, goodsOf(x), undefined, trip), x: px, y: py }];
    const s = v.how(by); const [bx, bw] = pxOfTile(v.where(by).gx, v.where(by).gy); return [{ pic: cartPic(full, goodsOf(x), { ...s, lookKey: `${by.look}`, ...(by.trait === 'hardy' ? { look: { ...s.look, cut: 'tunic' as const } } : {}) }, trip), x: bx, y: bw }];
  },
  ground: (v): Stamp[] => {
    const { gap, about, river } = lay(v); const out: Stamp[] = [...about]; if (river) out.push(river(Math.floor(v.clock * 3) % 8));
    const ways = thingsOf(v.w, v.land, 'hands/path'); if (!ways.length) out.push(...gap); for (const x of ways) x.way?.cells.forEach((c, i) => { const [px, py] = cellPx(c); out.push({ pic: pathPic(c * 7 + i), x: px, y: py }); }); return out;
  },
  shine: (v): Stamp[] => {
    const out: Stamp[] = []; if (v.dark <= 0) return out;
    for (const x of v.things) if (x.kind === 'hands/fire') { const st = fireState(v, x); if (st !== 'dead') { const { gx, gy } = v.at(x.at); const [px, py] = pxOfTile(gx, gy); out.push({ pic: firePic(st, frameOf(v, x), true), x: px, y: py }); } } return out;
  },
  person: drawnAs,
}];

/* The river's pictures: three ways over it, what it takes, and how people are in it, on it and over it. */
import { FALLEN_TREE_TOP, FOOTBRIDGE_TOP, drawFootbridge, drawRaft, raftSpot } from '../../../art-first.ts';
import { drawHandcart, drawTorch, type PersonState } from '../../../art-people.ts';
import { drawBrokenTrunk, drawFallMark, drawFallingTree, drawLanding, drawNarrows, drawWithyCoil, type FloatingLoad, type TreeKind } from '../../../art-river.ts';
import { flicker, type Light } from '../../../light.ts';
import type { Vec2 } from '../../../types.ts';
import { apart2, loads, placeOf, sideOf, stand, thingsOf } from '../../core.ts';
import { GOODS, WIDE, type Cell, type Good, type Goods, type Person, type Survey, type Thing } from '../../types.ts';
import { drawGood } from '../../page/goods.ts';
import { cellPx, isShallow, letterAt, midRiver, pxOfTile, tileOf, type Px } from '../../page/ground.ts';
import type { Painter, Pic, Shift, Stamp, View } from '../../page/types.ts';
import { drawAdrift, drawBrown, drawChips, drawImpact, drawLap, drawLog, drawSplash, drawStack, drawTrail, drawWade, cartSeats, murky, seats, type Seat } from './art.ts';
import { TIE, goers, riverOf, sweeps, treeFor, waters, type Bank } from './rules.ts';

const HOME = 'l0_0'; const KINDS: readonly string[] = ['oak', 'pine', 'blossom', 'hedgerow', 'birch', 'willow', 'fir']; const POOL = [[11, 37, 6], [23, 41, 6], [31, 43, 4], [47, 29, 4], [107, 33, 5], [113, 27, 4], [127, 39, 5]] as const; // which of the land's own pictures of a kind a tree has, as in `makePools`
const clamp = (k: number): number => Math.max(0, Math.min(1, k)); const ease = (k: number): number => { const q = clamp(k); return q * q * (3 - 2 * q); };
const box = (w: number, h: number, up = 0.5): { w: number; h: number; ax: number; ay: number } => ({ w, h, ax: w >> 1, ay: Math.round(h * up) });

/* ---- where everything is, worked out once for each land ---- */
interface Way { a: Px; b: Px; mid: Px } // from the home side's rock to the other's, on the ground
interface Dock { mid: Vec2; h: Vec2; f: Vec2; dir: number; along: Vec2; yard: number } // tile space. `dir` from the home bank to the other
interface Geo { narrows: { gx: number; gy: number; along: Vec2 } | null; way: Way | null; old: number; docks: Dock[]; ends: { h: Cell; f: Cell } | null; landing: ((high: 0 | 1 | 2) => Stamp) | null; brown: { x: number; y: number }[]; flow: number; long: Vec2[] }
const geos = new WeakMap<Survey, Geo>();
const alongAt = (r: readonly Vec2[], k: number): Vec2 => { const i = Math.min(r.length - 2, Math.floor(k)); const dx = r[i + 1][0] - r[i][0], dy = r[i + 1][1] - r[i][1]; const l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
/** The point of the river's middle nearest a place in tile space, and how far off it is. */
function near(r: readonly Vec2[], x: number, y: number): { gx: number; gy: number; k: number; d: number } {
  let out = { gx: x, gy: y, k: 0, d: Infinity }; for (let i = 0; i + 1 < r.length; i++) { const dx = r[i + 1][0] - r[i][0], dy = r[i + 1][1] - r[i][1]; const k = clamp(((x - r[i][0]) * dx + (y - r[i][1]) * dy) / (dx * dx + dy * dy || 1)); const gx = r[i][0] + dx * k, gy = r[i][1] + dy * k; const d = Math.hypot(x - gx, y - gy); if (d < out.d) out = { gx, gy, k: i + k, d }; } return out;
}
const TILE = 160; const TALL = 112; // pixels: one piece of brown water
function geo(v: View): Geo {
  const s = v.w.lands[v.land].survey; const had = geos.get(s); if (had) return had; const { map, w, land } = v; const r = map.river as Vec2[]; const { narrows, landing, over } = s.places; const hw = map.riverWidth;
  const out: Geo = { narrows: null, way: null, old: 1.35, docks: [], ends: null, landing: null, brown: [], flow: 0, long: r }; if (r.length < 2) { geos.set(s, out); return out; }
  const end = (p: Vec2, q: Vec2): Vec2 => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; return [p[0] + ((p[0] - q[0]) / d) * 28, p[1] + ((p[1] - q[1]) / d) * 28]; }; out.long = [end(r[0], r[1]), ...r, end(r[r.length - 1], r[r.length - 2])];
  const seen = new Set<string>(); for (let i = 0; i + 1 < out.long.length; i++) { const [a, b] = [out.long[i], out.long[i + 1]]; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2); for (let k = 0; k <= n; k++) for (const e of [-1.5, 0, 1.5]) { const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n; for (const [ex, ey] of [[e, 0], [0, e]]) { const [px, py] = pxOfTile(x + ex * hw, y + ey * hw); if (Math.abs(px) > 1100 || Math.abs(py) > 700) continue; seen.add(`${Math.floor(px / TILE)},${Math.floor(py / TALL)}`); } } }
  out.brown = [...seen].map((k) => { const [x, y] = k.split(',').map(Number); return { x: x * TILE, y: y * TALL }; });
  if (narrows !== undefined) {
    const m = midRiver(map, narrows); out.narrows = { gx: m.gx, gy: m.gy, along: alongAt(r, m.k) }; const { far } = riverOf(w, land);
    if (far !== null) { const a = v.at(narrows), b = v.at(far); const dx = b.gx - a.gx, dy = b.gy - a.gy; const l = Math.hypot(dx, dy) || 1; const ux = dx / l, uy = dy / l; const q = (m.gx - a.gx) * ux + (m.gy - a.gy) * uy; const cx = a.gx + ux * q, cy = a.gy + uy * q; const e = hw + 0.62; const p = (k: number): Px => { const [x, y] = pxOfTile(cx + ux * k, cy + uy * k); return [Math.round(x), Math.round(y)]; }; out.way = { a: p(-e), b: p(e), mid: p(0) }; const [tx, ty] = pxOfTile(...out.narrows.along); const free = (k: number): number => Math.min(1e9, ...riverOf(w, land).tall.map(([, c]) => { const [x, y] = cellPx(c); return Math.hypot(x - out.way!.a[0] - tx * k, 2 * (y - out.way!.a[1] - ty * k)); })); if (free(-1.35) > free(1.35)) out.old = -1.35; }
  }
  if (landing !== undefined && over !== undefined) {
    const m = midRiver(map, landing); const t0 = alongAt(r, m.k); out.ends = { h: stand(w, land, landing, 'cart'), f: stand(w, land, over, 'cart') };
    for (const off of [0, 2.1, -2.1]) { const c = near(r, m.gx + t0[0] * off, m.gy + t0[1] * off); const t = alongAt(r, c.k); const n: Vec2 = [-t[1] * m.side, t[0] * m.side]; const e = hw * 0.98; const h: Vec2 = [c.gx + n[0] * e, c.gy + n[1] * e], f: Vec2 = [c.gx - n[0] * e, c.gy - n[1] * e]; const [hx, hy] = pxOfTile(...h), [fx, fy] = pxOfTile(...f); out.docks.push({ mid: [c.gx, c.gy], h, f, dir: Math.atan2(2 * (fy - hy), fx - hx), along: t, yard: 0 }); }
    for (const d of out.docks) { let most = -1; for (const y of [1.6, -1.6]) { d.yard = y; const [x, z] = pxOfTile(...sandAt(d)); const free = Math.min(60, ...map.trees.map((q) => { const [a, b] = pxOfTile(q.gx, q.gy); return Math.hypot(x - a, b < z ? 99 : (b - z) * 0.6); })) + y; if (free > most) most = free; else d.yard = -y; } } // on the side where no tree stands before it
    const o = midRiver(map, over); const [x, y] = pxOfTile(m.gx, m.gy).map(Math.round); out.landing = (high) => ({ x, y, pic: { key: `river/landing|${w.seed}|${land}|${high}`, ...box(360, 240), draw: (g, px, py) => { const c = murky(g, high); g.save(); g.translate(px - x, py - y); drawLanding(c, r, m.gx, m.gy, hw, m.side, 5, 1.7); drawLanding(c, r, o.gx, o.gy, hw, m.side === 1 ? -1 : 1, 4.4, 1.7); g.restore(); } } });
  }
  geos.set(s, out); return out;
}
/** The way the river goes at a place, on the ground of the screen, in so many parts of a circle. */
function flowDir(v: View, gx: number, gy: number, parts: number): number { const [x, y] = alongAt(v.map.river as Vec2[], near(v.map.river as Vec2[], gx, gy).k); return dirOf(x, y, parts); }
const dirOf = (tx: number, ty: number, parts: number): number => { const [x, y] = pxOfTile(tx, ty); return (Math.round((Math.atan2(2 * y, x) / (Math.PI * 2)) * parts) + parts) % parts; };
const share = (v: View, act: string, on: Cell | string, need: number): number => (v.w.done[`${v.land}|river/${act}|${on}`] ?? 0) / (need * 100);
const beat = (v: View, a: number, n: number): number => (v.reach === 'wide' ? 0 : Math.floor(v.clock * a) % n);

/* ---- the pictures ---- */
export const stackPic = (g: Goods): Pic => { const beams = Math.min(4, Math.ceil((g.wood ?? 0) / 2)) * 2; const rods = !!g.withies; return { key: `river/stack|${beams}|${rods ? 1 : 0}`, ...box(80, 64, 0.8), draw: (c, x, y) => drawStack(c, x, y, beams, rods) }; };
const narrowsPic = (v: View, g: NonNullable<Geo['narrows']>, frame: number, high: 0 | 1 | 2): Pic => { const hw = v.map.riverWidth; const r = v.map.river as Vec2[]; const [px, py] = pxOfTile(g.gx, g.gy).map(Math.round); return { key: `river/narrows|${v.w.seed}|${frame}|${high}`, ...box(260, 180), draw: (c, x, y) => {
  c.save(); c.translate(x - px, y - py); drawNarrows(murky(c, high), r, g.gx, g.gy, hw, 3, frame / 6); c.restore();
} }; };
const brownPic = (v: View, g: Geo, at: { x: number; y: number }, frame: number, high: boolean): Pic => ({ key: `river/brown|${v.w.seed}|${at.x},${at.y}|${frame}|${high ? 1 : 0}`, w: TILE, h: TALL, ax: 0, ay: 0, draw: (c, x, y) => { c.save(); c.beginPath(); c.rect(x, y, TILE, TALL); c.clip(); c.translate(x - at.x, y - at.y); drawBrown(c, g.long, v.map.riverWidth, frame / 6, high, [at.x, at.y, at.x + TILE, at.y + TALL]); c.restore(); } });
export const logPic = (dx: number, dy: number, kind: number, leaves: number): Pic => ({ key: `river/log|${dx},${dy}|${kind}|${leaves}`, ...box(300, 220), draw: (c, x, y) => drawLog(c, x, y, x + dx, y + dy, kind, leaves / 4) });
export interface Fall { dx: number; dy: number; kind: TreeKind; seed: number }
export const FALL = [0.02, 0.05, 0.09, 0.15, 0.23, 0.34, 0.48, 0.65, 0.84, 1, 0.95, 0.97] as const;
const headOf = (kind: number): number => [6, 16, 6, 6, 6, 8, 20][kind];
export const fallPic = (o: Fall, i: number): Pic => ({ key: `river/fall|${o.dx},${o.dy}|${o.kind}|${o.seed}|${i}`, ...box(320, 260), draw: (c, x, y) => drawFallingTree(c, x, y, { kind: o.kind, seed: o.seed, fall: FALL[i], dir: Math.atan2(2 * o.dy, o.dx), reach: Math.hypot(o.dx, 2 * o.dy) + headOf(o.kind) }) });
export const impactPic = (dx: number, dy: number, i: number): Pic => ({ key: `river/impact|${dx},${dy}|${i}`, ...box(200, 150, 0.6), draw: (c, x, y) => drawImpact(c, x, y, dx, dy, (i + 0.5) / 7) });
const bridgePic = (dx: number, dy: number, built: number, part: 'deck' | number): Pic => ({ key: `river/bridge|${dx},${dy}|${built}|${part}`, ...box(260, 180), draw: (c, x, y) => {
  if (part === 'deck') { drawFootbridge(c, x, y, x + dx, y + dy, { built: built / 8, layer: 'deck' }); return; } const flat = Math.abs(dx) >= Math.abs(dy) * 2; const k0 = part === 0 ? -1 : part / 4, k1 = part === 3 ? 2 : (part + 1) / 4; c.save(); c.beginPath();
  if (flat) c.rect(x + Math.min(dx * k0, dx * k1), y - 90, Math.abs(dx * (k1 - k0)), 180); else c.rect(x - 130, y + Math.min(dy * k0, dy * k1) - FOOTBRIDGE_TOP - 6, 260, Math.abs(dy * (k1 - k0))); c.clip(); drawFootbridge(c, x, y, x + dx, y + dy, { built: 1, layer: 'rail' }); c.restore();
} });
/** A raft, on the sand or on the water. `stage` 1 to 8; `held`: what the one at the pole had in their arms. */
export const raftPic = (dir: number, stage: number, afloat: boolean, frame: number, held: Goods = {}, high: 0 | 1 | 2 = 0, torch = false): Pic => { const l = GOODS.flatMap((g): Good[] => Array.from({ length: Math.min(3, held[g] ?? 0) }, () => g)).slice(0, 3); const d = Math.round(dir * 100) / 100; return { key: `river/raft|${d}|${stage}|${afloat ? 1 : 0}|${afloat ? frame : 0}|${l.join()}|${high}|${torch ? 1 : 0}`, ...box(110, 90, 0.55), draw: (g, x, y) => { const c = murky(g, high);
  if (stage < 6 && !afloat) drawWithyCoil(c, x + (Math.cos(d) * Math.sin(d) > 0 ? 24 : -24), y + 9); drawRaft(c, x, y, { built: [0, 0.09, 0.2, 0.3, 0.42, 0.55, 0.65, 0.85, 1][stage], dir: d, afloat, phase: frame / 4 }); if (stage === 6) drawWithyCoil(c, x + 2, y - 5); l.forEach((g, i) => drawGood(c, x + (i - (l.length - 1) / 2) * 9, y - 4 - (i % 2) * 2, g)); if (torch) { const [tx, ty] = torchOn(d); drawTorch(c, x + tx, y + ty, 1, 0, 11); }
} }; };
/** Where a torch stands on the deck when both hands are on the pole: by the rail. */
const torchOn = (dir: number): Px => { const [x, y] = raftSpot(dir, -1.1, Math.cos(dir) > 0 ? -1 : 1); return [x, y - 9]; };
const flamePic = (frame: number): Pic => ({ key: `river/flame|${frame}`, ...box(32, 48, 0.7), draw: (c, x, y) => drawTorch(c, x, y, 1, frame / 4, 11, true) });
export const cartAboard = (full: number, goods: 'logs' | 'sacks', right: boolean, who: { key: string; s: PersonState } | null, roll = 0): Pic => ({ key: `river/cart|${full}|${goods}|${right ? 'r' : 'l'}|${who?.key ?? ''}|${roll}`, ...box(120, 90, 0.7), draw: (c, x, y) => drawHandcart(c, x + (right ? 18 : -18), y, { load: full / 4, goods, faceRight: right, phase: roll / 8 + 0.01, moving: roll > 0, ...(who ? { look: who.s.look, leader: who.s.leader } : {}) }) });
export const adriftPic = (load: FloatingLoad, turn: number, dir: number): Pic => ({ key: `river/adrift|${load}|${turn}|${dir}`, ...box(100, 72, 0.6), draw: (c, x, y) => drawAdrift(c, x, y, load, turn, dir) });
export const splashPic = (i: number): Pic => ({ key: `river/splash|${i}`, ...box(80, 72, 0.7), draw: (c, x, y) => drawSplash(c, x, y, (i + 0.5) / 7) });
export const wadePic = (deep: boolean, frame: number, dir: number): Pic => ({ key: `river/wade|${deep ? 1 : 0}|${frame}|${dir}`, ...box(80, 48), draw: (c, x, y) => drawWade(c, x, y, deep, frame, dir) });
export const trailPic = (frame: number, dir: number): Pic => ({ key: `river/trail|${frame}|${dir}`, ...box(160, 100), draw: (c, x, y) => drawTrail(c, x, y, frame, dir) });
const lapPic = (dir: number, frame: number): Pic => { const d = Math.round(dir * 100) / 100; return { key: `river/lap|${d}|${frame}`, ...box(96, 64), draw: (c, x, y) => drawLap(c, x, y, d, frame) }; };
const chipPic = (n: number): Pic => ({ key: `river/chips|${n}`, ...box(40, 24), draw: (c, x, y) => drawChips(c, x, y, n) });
const markPic = (o: Omit<Fall, 'seed'>, frame: number): Pic => ({ key: `river/mark|${o.dx},${o.dy}|${o.kind}|${frame}`, ...box(320, 220), draw: (c, x, y) => drawFallMark(c, x, y, { kind: o.kind, dir: Math.atan2(2 * o.dy, o.dx), reach: Math.hypot(o.dx, 2 * o.dy) + headOf(o.kind), phase: frame / 7 }) });
const oldPic = (dx: number, dy: number, frame: number, high: 0 | 1 | 2): Pic => ({ key: `river/old|${dx},${dy}|${frame}|${high}`, ...box(180, 130), draw: (c, x, y) => drawBrokenTrunk(murky(c, high), x, y, x + dx, y + dy, { phase: frame / 3 + 0.1 }) });

/* ---- the tree that goes over ---- */
interface Stood { x: number; y: number; kind: TreeKind; seed: number }
function treeAt(v: View, id: number): Stood | null { const t = v.map.trees.find((q) => Number(q.id.slice(2)) === id); if (!t) return null; const kind = Math.max(0, KINDS.indexOf(t.kind)) as TreeKind; const [s, by, n] = POOL[kind]; const [x, y] = pxOfTile(t.gx, t.gy); return { x: Math.round(x), y: Math.round(y), kind, seed: s + (Math.abs(t.seed) % n) * by }; }
const fallOf = (t: Stood, way: Way): Fall => ({ dx: way.b[0] - t.x, dy: way.b[1] - t.y, kind: t.kind, seed: t.seed });
/** Ticks since it was made: down by 24, up and down once by 32, and from then on it lies on its line. */
const DOWN = 24, SETTLED = 46;
const trunkTree = (v: View, x: Thing): Stood | null => { const s = v.w.lands[v.land].survey; if (x.n.from === s.places.narrows && !s.trees.some(([id, c]) => c === x.n.from && v.w.lands[v.land].felled.includes(id))) return null; const t = s.trees.find(([id, c]) => c === x.n.from && v.w.lands[v.land].felled.includes(id)); return t ? treeAt(v, t[0]) : null; };
function trunkGround(v: View, x: Thing, way: Way): Stamp[] {
  const t = trunkTree(v, x); const n = v.w.t - Number(x.n.made); if (t && n < 32) return []; const kind = t?.kind ?? 0; const upright = Math.abs(way.b[0] - way.a[0]) < Math.abs(way.b[1] - way.a[1]); const leaves = t ? Math.max(0, Math.min(upright ? 1 : 4, 4 - Math.floor(n / 14_400))) : 0; /* straight up the picture a full crown would look like a tree that stands */ const k = t ? Math.round(ease((n - 32) / (SETTLED - 32)) * 8) / 8 : 1; const a: Px = t ? [Math.round(t.x + (way.a[0] - t.x) * k), Math.round(t.y + (way.a[1] - t.y) * k)] : way.a;
  return [{ pic: logPic(way.b[0] - a[0], way.b[1] - a[1], kind, leaves), x: a[0], y: a[1] }];
}
function trunkFalling(v: View, x: Thing, way: Way): Stamp[] {
  const t = trunkTree(v, x); const n = v.w.t - Number(x.n.made); if (n < 0 || n > 60) return []; const out: Stamp[] = []; const hit = t ? DOWN : 0;
  if (t && n < 32) { const i = n < DOWN ? Math.min(8, Math.floor((n / DOWN) * 9)) : n < 26 ? 9 : n < 29 ? 10 : 9; out.push({ pic: fallPic(fallOf(t, way), i), x: t.x, y: t.y }); }
  if (n >= hit && n < hit + 21) out.push({ pic: impactPic(Math.round((way.b[0] - way.a[0]) / 2), Math.round((way.b[1] - way.a[1]) / 2), Math.min(6, Math.floor((n - hit) / 3))), x: way.mid[0], y: way.mid[1], foot: Math.max(way.a[1], way.b[1]) + 14 }); return out;
}
/** Feet on the log or the boards: how far from where somebody is to the line, and how much of that they have gone. */
function onWay(way: Way, x: number, y: number): { k: number; dx: number; dy: number } {
  const ax = way.a[0], ay = way.a[1] * 2; const bx = way.b[0] - ax, by = way.b[1] * 2 - ay; const len = Math.hypot(bx, by) || 1; const s = ((x - ax) * bx + (y * 2 - ay) * by) / len; const off = Math.abs((x - ax) * by - (y * 2 - ay) * bx) / len; const e = Math.min(s, len - s);
  const k = ease((e + 2) / 15) * (1 - ease((off - 18) / 10)); const q = Math.max(0, Math.min(len, s)); return { k, dx: (ax + (bx * q) / len - x) * k, dy: ((ay + (by * q) / len) / 2 - y) * k };
}
/** How much lower than whoever pulls it a cart stands that is partly on the boards, 23 pixels behind them. */
function trailOf(v: View, p: Person, { a, b }: Way, top: number, x: number, y: number, q: { k: number; dy: number }): number {
  if (Math.abs(b[0] - a[0]) < Math.abs(b[1] - a[1])) return 0; const cx = x + (v.how(p).faceRight === false ? 23 : -23); const s = (cx - a[0]) / (b[0] - a[0]); const line = a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, s)); const k = ease((Math.min(s, 1 - s) * Math.abs(b[0] - a[0]) + 11) / 12); const on = Math.max(k, q.k); if (!q.k && Math.abs(y - line) > 18) return 0; // a wheel is up sooner than a foot
  return Math.max(-12, Math.min(12, Math.round(y + (line - y) * on - top * k - (y + q.dy - top * q.k))));
}

/* ---- the raft ---- */
interface Ride { raft: Thing; who: Person[]; p: number; g: number; at: Px; dir: number; moving: number; seat: Map<Person, Seat>; pole: Person | null; from: Bank; dock: Dock }
const slot = (v: View, raft: Thing): number => Math.max(0, thingsOf(v.w, v.land, 'river/raft').map((x) => Number(x.id.slice(1))).sort((a, b) => a - b).indexOf(Number(raft.id.slice(1)))) % 3;
const BOARD = 0.09;
const views = new WeakMap<View, Map<Person, Ride>>();
/** Everybody who is on a raft in this picture. */
function rides(v: View): Map<Person, Ride> {
  const had = views.get(v); if (had) return had; const out = new Map<Person, Ride>(); views.set(v, out); if (v.land !== HOME || v.reach === 'wide') return out; const taken = new Set<string>();
  for (const p of v.shown) {
    const s = p.plan?.steps[0]; if (s?.do !== 'act' || p.mask || s.act.kind !== 'river/ride' || out.has(p)) continue; const raft = v.w.things[s.act.on as Thing['id']]; if (raft?.kind !== 'river/raft' || taken.has(raft.id)) continue; const dock = geo(v).docks[slot(v, raft)]; if (!dock) continue; taken.add(raft.id);
    const who = goers(v.w, p, raft); const at0 = share(v, 'ride', raft.id, s.act.need); const from = raft.n.side as Bank; const g = ease((at0 - BOARD) / (1 - 2 * BOARD)); const a = dock[from], b = dock[from === 'h' ? 'f' : 'h']; const drift = Math.sin(g * Math.PI) * 1.15; const x = a[0] + (b[0] - a[0]) * g + dock.along[0] * drift, y = a[1] + (b[1] - a[1]) * g + dock.along[1] * drift; const [px, py] = pxOfTile(x, y);
    const dg = Math.cos(g * Math.PI) * Math.PI * 1.15; const moving = g > 0.42 && g < 0.85 ? dirOf(b[0] - a[0] + dock.along[0] * dg, b[1] - a[1] + dock.along[1] * dg, 16) : -1; const dir = from === 'h' ? dock.dir : dock.dir + Math.PI;
    const feet = new Map(who.map((q) => { const { gx, gy } = v.where(q); return [q, pxOfTile(gx, gy)] as const; })); const l = [...who].sort((q, r) => Math.round(feet.get(q)![1]) - Math.round(feet.get(r)![1]) || feet.get(q)![0] - feet.get(r)![0]); const places = seats(dir, who.length); const cart = who.find((q) => q.pulls); const pole = p.pulls ? who.find((q) => !q.pulls) ?? null : p; // the places go by who is nearest, so that whoever stands before another is drawn before them
    const ride: Ride = { raft, who, p: at0, g, at: [Math.round(px), Math.round(py)], dir, moving, seat: new Map(l.map((q, i) => [q, cart ? (q === cart ? cartSeats(dir).cart : cartSeats(dir).pole) : places[i]])), pole, from, dock }; for (const q of who) out.set(q, ride);
  }
  return out;
}
/** Somebody's torch is on the raft with them, once they have stopped walking. */
const torchlit = (r: Ride): boolean => r.p >= BOARD && r.p <= 1 - BOARD && r.who.some((p) => p.hand === 'torch');
/** With three aboard the one furthest forward who does not pole sits down, and nobody's face is covered. */
const sitter = (r: Ride): Person | null => { let out: Person | null = null; for (const [p, s] of r.seat) if (p !== r.pole && (!out || s.dy > r.seat.get(out)!.dy)) out = p; return out; };
function aboard(v: View, p: Person, r: Ride): Partial<PersonState> & Shift {
  const { gx, gy } = v.where(p); const [x, y] = pxOfTile(gx, gy); const s = r.seat.get(p)!; const to: Px = [r.at[0] + s.dx, r.at[1] + s.dy]; const off = cellPx(geo(v).ends![r.from === 'h' ? 'f' : 'h']); const on = ease(r.p / BOARD), down = ease((r.p - 1 + BOARD) / BOARD); const px = to[0] + (x - to[0]) * (1 - on) + (off[0] - to[0]) * down, py = to[1] + (y - to[1]) * (1 - on) + (off[1] - to[1]) * down;
  const shift = { dx: Math.round(px) - Math.round(x), dy: Math.round(py) - Math.round(y) }; const ahead = Math.cos(r.dir) >= -0.01; const plain = { view: 'side' as const, wade: undefined, spear: undefined };
  const walks = r.p < BOARD || r.p > 1 - BOARD; if (p.pulls) return { ...shift, ...plain, hide: true, act: 'pull', torch: undefined, moving: walks, faceRight: ahead }; if (walks) return { ...shift, ...plain, act: undefined, moving: true, faceRight: Math.abs(off[0] - x) < 6 ? ahead : off[0] > x };
  return { ...shift, ...plain, torch: undefined, moving: false, act: p === r.pole ? 'pole' : r.who.length > 2 && p === sitter(r) ? 'sit' : undefined, faceRight: ahead };
}
function raftGround(v: View, x: Thing): Stamp[] {
  const g = geo(v); const i = slot(v, x); const high = waters(v.w); const dock = g.docks[i]; if (!dock) return []; const side = x.n.side as Bank; const ride = [...rides(v).values()].find((r) => r.raft === x); const bob = v.reach === 'wide' ? 0 : Math.round(Math.sin(v.clock * 1.7 + i * 2) * 0.8); const f = beat(v, 4, 4);
  if (ride) { const [px, py] = ride.at; const wet = ride.g > 0.36 && ride.g < 0.72; const pic = raftPic(ride.dir, 8, wet, f, ride.pole && ride.p > BOARD / 2 && ride.p < 1 - BOARD / 2 ? ride.pole.load : {}, high, torchlit(ride)); return [...(ride.moving >= 0 ? [{ pic: trailPic(f, ride.moving), x: px, y: py }] : []), ...(wet ? [] : [{ pic: lapPic(ride.p < 0.5 ? ride.dir : ride.dir + Math.PI, f), x: px, y: py }]), { pic, x: px, y: py + (wet ? bob : 0) }]; }
  const [px, py] = pxOfTile(...dock[side]); const home = side === 'h' ? dock.dir : dock.dir + Math.PI; const since = v.w.t - Number(x.n.rode ?? -1e9); const turned = Math.round(ease((since - 14) / 46) * 8) / 8; const made = clamp((v.w.t - Number(x.n.made)) / 30); // it comes in bow first and is turned round; a new one is pushed off the sand
  const back = 1 - ease(made); const [sx, sy] = pxOfTile(...sandAt(dock)); const x1 = Math.round(px + (sx - px) * back), y1 = Math.round(py + (sy - py) * back); const out: Stamp[] = [...(made < 1 ? [] : [{ pic: lapPic(home, f), x: x1, y: y1 }]), { pic: raftPic(home + (turned - 1) * Math.PI, 8, turned > 0 && turned < 1, f, {}, high), x: x1, y: y1 + (turned > 0 && turned < 1 ? bob : 0) }]; if (made > 0.4 && made < 1) out.push({ pic: splashPic(Math.min(6, Math.floor(((made - 0.4) / 0.6) * 7))), x: Math.round((px + pxOfTile(...dock.mid)[0]) / 2), y: Math.round((py + pxOfTile(...dock.mid)[1]) / 2) }); return out;
}
/** Where one is tied together: up the sand and to one side, clear of what lies ready. */
const sandAt = (d: Dock): Vec2 => { const p: Vec2 = [d.h[0] + d.along[0] * d.yard, d.h[1] + d.along[1] * d.yard]; const nx = p[0] - d.mid[0], ny = p[1] - d.mid[1]; const l = Math.hypot(nx, ny) || 1; return [p[0] + (nx / l) * 0.5, p[1] + (ny / l) * 0.5]; };
/** A cart on the deck, with whoever holds it when nobody else can. */
function cartOn(v: View, x: Thing): Stamp[] {
  const r = [...rides(v).values()].find((q) => q.raft === x); const p = r?.who.find((q) => q.pulls); if (!r || !p ) return []; const cart = v.w.things[p.pulls!]; if (!cart) return []; const s = { ...v.how(p), ...aboard(v, p, r) }; const right = Math.cos(r.dir) >= -0.01; const full = Math.ceil((loads(cart.holds ?? {}) / (cart.room ?? 8)) * 4);
  const { gx, gy } = v.where(p); const [x0, y0] = pxOfTile(gx, gy); const cx = Math.round(x0) + (s.dx ?? 0), y = Math.round(y0) + (s.dy ?? 0); const other = r.who.find((q) => q !== p); const foot = other ? pxOfTile(v.where(other).gx, v.where(other).gy)[1] - 1 : y; return [{ pic: cartAboard(full, (cart.holds?.wood ?? 0) * 2 >= loads(cart.holds ?? {}) ? 'logs' : 'sacks', right, { key: `${p.look}${s.look.age ?? ''}`, s }, s.moving ? 1 + beat(v, 9, 7) : 0), x: cx - (right ? 18 : -18), y, foot }];
}

/* ---- what the river takes ---- */
const FLOATS = (g: Good): FloatingLoad => (g === 'wood' ? 'log' : g === 'withies' ? 'sticks' : 'sack');
/** The way a load goes: from where it was torn away into the middle of the river, down it, and to the bank. */
function course(v: View, from: Cell, to: Cell): Px[] {
  const { flow } = v.w.lands[v.land].survey; let i = 0, j = 0; flow.forEach((c, k) => { if (apart2(c, from) < apart2(flow[i], from)) i = k; }); flow.forEach((c, k) => { if (k >= i && apart2(c, to) < apart2(flow[Math.max(i, j)], to)) j = k; }); const l: Px[] = [cellPx(from)]; for (let k = i + 1; k <= Math.min(flow.length - 1, i + 7); k += 2) l.push(cellPx(flow[k])); l.push(cellPx(to)); return l;
}
function along(l: Px[], k: number): { x: number; y: number; dir: number } {
  const n = l.length - 1; const at = clamp(k) * n; const i = Math.min(n - 1, Math.floor(at)); const q = at - i; const p0 = l[Math.max(0, i - 1)], p1 = l[i], p2 = l[i + 1], p3 = l[Math.min(n, i + 2)]; // a bent line through all of them
  const c = (a: 0 | 1): number => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * q + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * q * q + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * q * q * q); return { x: c(0), y: c(1), dir: (Math.round((Math.atan2(2 * (p2[1] - p1[1]), p2[0] - p1[0]) / (Math.PI * 2)) * 8) + 8) % 8 };
}
/** Everything that is adrift at `k`, 0 to 1, each a little behind the one before it. */
function adrift(l: Px[], g: Goods, k: number, clock: number, fade?: number): Stamp[] {
  const what = GOODS.flatMap((x): Good[] => Array.from({ length: Math.min(3, g[x] ?? 0) }, () => x)).slice(0, 4);
  return what.map((x, i): Stamp => { const q = clamp(k * 1.18 - i * 0.06); const s = along(l, 1 - (1 - q) ** 1.35); const apart = Math.min(1, q * 5) * (1 - clamp((q - 0.85) / 0.15)); const a = (s.dir / 8) * Math.PI * 2; const side = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 8 * apart; const up = q < 0.07 ? Math.round((1 - q / 0.07) * 13) : 0; return { pic: adriftPic(FLOATS(x), (Math.floor(clock * 7) + i * 3) % 8, s.dir), x: Math.round(s.x - Math.sin(a) * side), y: Math.round(s.y + Math.cos(a) * side * 0.5) - up, foot: Math.round(s.y) + 2, ...(fade === undefined ? {} : { fade }) }; });
}
/** What would go, over the pale water, while somebody with too much stands before it. */
function warned(v: View): Stamp[] {
  const p = v.me; if (!p || p.land !== v.land || v.reach === 'wide' || p.pulls || loads(p.load) < 2 || waters(v.w) === 2) return []; const c = placeOf(v.w, p); const { ford } = riverOf(v.w, v.land); let best = -1; for (const x of ford) if (best < 0 || apart2(x, c) < apart2(best, c)) best = x; if (best < 0 || apart2(best, c) > 25 || rides(v).has(p) || thingsOf(v.w, v.land, 'river/afloat').length) return [];
  const f = v.w.lands[v.land].survey.flow; if (!f.length) return []; let i = 0; f.forEach((x, k) => { if (apart2(x, best) < apart2(f[i], best)) i = k; }); const from = f[i]; const k = (v.clock / 3.4) % 1; const fade = Math.round(Math.min(1, k * 6, (1 - k) * 4) * 5) / 10; return fade <= 0 ? [] : adrift(course(v, from, f[Math.min(f.length - 1, i + 7)]), sweeps(p.load), k, v.clock, fade);
}

/* ---- standing in it ---- */
function depth(v: View, p: Person): 'knee' | 'waist' | null { const { gx, gy } = v.where(p); const c = Math.floor(gx + gy + 46) * WIDE + Math.floor(gx - gy + 40); if (!isShallow(v.w, v.land, c)) return null; return near(v.map.river as Vec2[], gx, gy).d < v.map.riverWidth * 0.5 ? 'waist' : 'knee'; }

/** The tree whose fall is shown on the ground before anybody has begun: the one that can be felled across from here, or the nearest tall one by the narrows. */
function nextTree(v: View): Stood | null {
  const p = v.me; const na = v.w.lands[v.land].survey.places.narrows; if (!p || p.land !== HOME || v.land !== HOME || na === undefined || v.reach === 'wide' || !geo(v).way || p.down !== null) return null; if (thingsOf(v.w, HOME, 'river/trunk').length || thingsOf(v.w, HOME, 'river/bridge').length) return null; const c = placeOf(v.w, p); if (apart2(c, na) > 49 || sideOf(v.w, HOME, c) !== sideOf(v.w, HOME, na)) return null;
  let t = treeFor(v.w, p, c); if (!t) for (const x of riverOf(v.w, HOME).tall) if (!v.w.lands[HOME].felled.includes(x[0]) && (!t || apart2(x[1], c) < apart2(t[1], c))) t = x; return t && treeAt(v, t[0]);
}

function ground(v: View): Stamp[] {
  const out: Stamp[] = []; const g = geo(v);
  if (v.land === HOME) {
    const w = v.w; const high = waters(w); const { places } = w.lands[HOME].survey; const f = beat(v, high === 2 ? 9 : 5, 6); if (high) for (const at of g.brown) out.push({ pic: brownPic(v, g, at, f, high === 2), x: at.x, y: at.y, ...(high === 1 ? { fade: 0.55 } : {}) });
    if (g.landing) out.push(g.landing(high)); if (g.narrows) { const [x, y] = pxOfTile(g.narrows.gx, g.narrows.gy); out.push({ pic: narrowsPic(v, g.narrows, f, high), x: Math.round(x), y: Math.round(y) }); }
    const bridge = thingsOf(w, HOME, 'river/bridge')[0], trunk = thingsOf(w, HOME, 'river/trunk')[0];
    if (g.way) { const [ax, ay] = g.way.a; const dx = g.way.b[0] - ax, dy = g.way.b[1] - ay; if (trunk) out.push(...trunkGround(v, trunk, g.way)); const built = bridge ? 1 : places.narrows === undefined ? 0 : share(v, 'bridge', places.narrows, 12_000); if (built > 0) out.push({ pic: bridgePic(dx, dy, bridge ? 8 : Math.min(7, 1 + Math.floor(built * 7)), 'deck'), x: ax, y: ay });
      const t = nextTree(v); if (t) { const o = fallOf(t, g.way); out.push({ pic: markPic(o, beat(v, 6, 7)), x: t.x, y: t.y, fade: 0.85 }); }
    }
    if (places.landing !== undefined) { const n = share(v, 'tie', places.landing, TIE); const free = thingsOf(w, HOME, 'river/raft').length; const d = g.docks[free]; if (n > 0 && d) { const [x, y] = pxOfTile(...sandAt(d)); out.push({ pic: raftPic(d.dir, Math.min(7, 1 + Math.floor(n * 7)), false, 0), x: Math.round(x), y: Math.round(y) }); } }
    for (const p of v.shown) { const s = p.plan?.steps[0]; if (s?.do !== 'act' || s.act.kind !== 'river/lay' || p.mask) continue; const t = treeAt(v, Number(s.act.data)); if (t) out.push({ pic: chipPic(Math.floor(clamp(share(v, 'lay', s.act.on, s.act.need)) * 3.99)), x: t.x, y: t.y }); break; }
    for (const x of thingsOf(w, HOME, 'river/raft')) out.push(...raftGround(v, x));
  }
  if (v.reach === 'close') for (const p of v.shown) { if (letterAt(v.w, v.land, placeOf(v.w, p)) !== ':') continue; const d = depth(v, p); if (!d) continue; const { gx, gy } = v.where(p); const [x, y] = pxOfTile(gx, gy); out.push({ pic: wadePic(d === 'waist', (beat(v, 5, 4) + p.look) % 4, flowDir(v, gx, gy, 8)), x: Math.round(x), y: Math.round(y) }); }
  out.push(...warned(v)); return out;
}

function things(v: View, x: Thing): Stamp[] {
  const g = geo(v); const [px, py] = cellPx(x.at);
  switch (x.kind) {
    case 'river/stack': { const d = g.docks[0]; const [mx, my] = d ? pxOfTile(...d.mid) : [px, py]; const l = Math.hypot(px - mx, 2 * (py - my)) || 1; const [tx, ty] = d ? pxOfTile(d.along[0], d.along[1]) : [0, 0]; const sx = Math.round(px + ((px - mx) / l) * 17), sy = Math.round(py + ((py - my) / l) * 17); const behind = (a: number, b: number): boolean => Math.abs(a - sx) < 46 && b < sy + 4 && b > sy - 44; let under = [...rides(v).values()].some((r) => behind(...r.at)); if (v.me && !under) { const { gx, gy } = v.where(v.me); under = v.me.land === v.land && behind(...pxOfTile(gx, gy)); } return [{ ...(under ? { fade: 0.5 } : {}), pic: stackPic(x.holds ?? {}), x: Math.round(px + ((px - mx) / l) * 17 + tx * 0.6), y: Math.round(py + ((py - my) / l) * 17 + ty * 0.6) }]; }
    case 'river/old-trunk': { if (!g.way || !g.narrows) return []; const [tx, ty] = pxOfTile(...g.narrows.along); if (thingsOf(v.w, HOME, 'river/bridge').length || thingsOf(v.w, HOME, 'river/trunk').some((q) => v.w.t - Number(q.n.made) >= DOWN)) return []; const k = g.old; const ax = g.way.a[0] + tx * k, ay = g.way.a[1] + ty * k; return [{ pic: oldPic(Math.sign(g.way.b[0] - g.way.a[0] || 1) * Math.max(Math.abs(g.way.b[0] - g.way.a[0]), Math.abs(g.way.b[1] - g.way.a[1])), g.way.b[1] - g.way.a[1], beat(v, 2, 3), waters(v.w)), x: Math.round(ax), y: Math.round(ay) }]; }
    case 'river/trunk': return g.way ? trunkFalling(v, x, g.way) : [];
    case 'river/bridge': { if (!g.way) return []; const [ax, ay] = g.way.a; const dx = g.way.b[0] - ax, dy = g.way.b[1] - ay; return [0, 1, 2, 3].map((i): Stamp => ({ pic: bridgePic(dx, dy, 8, i), x: ax, y: ay, foot: Math.round(ay + dy * (i + 0.5) / 4 + Math.abs(dy) / 8 + 17) })); }
    case 'river/raft': return cartOn(v, x);
    case 'river/afloat': { const n = v.w.t - Number(x.n.t); const from = Number(x.n.from); const [sx, sy] = cellPx(from); const out = adrift(course(v, from, x.at), x.holds ?? {}, n / 60, v.clock); if (n >= 0 && n < 21) out.push({ pic: splashPic(Math.floor(n / 3)), x: sx, y: sy, foot: sy + 6 }); return out; }
  }
  return [];
}

function person(v: View, p: Person): Partial<PersonState> & Shift {
  const r = rides(v).get(p); if (r) return aboard(v, p, r); const out: Partial<PersonState> & Shift = {}; if (p.down !== null) return out; const { gx, gy } = v.where(p); const [x, y] = pxOfTile(gx, gy);
  const s = p.plan?.steps[0]; const low = s?.do === 'act' || s?.do === 'sleep';
  if (s?.do === 'act' && !p.mask && s.act.kind.startsWith('river/')) {
    const turn = (to: number): Partial<PersonState> => (Math.abs(to - x) < 3 ? {} : { faceRight: to > x }); const g = geo(v);
    switch (s.act.kind) {
      case 'river/lay': { const t = treeAt(v, Number(s.act.data)); if (!t) return { act: 'chop' }; const near = (x < t.x ? -11 : 11) + t.x - x, k = ease(share(v, 'lay', s.act.on, s.act.need) * 8); return { act: 'chop', ...turn(t.x), dx: Math.round(near * k), dy: Math.round((t.y + 1 - y) * k) }; } // up to the tree in the first strokes
      case 'river/drag': return { act: 'gather', ...(g.way ? turn(g.way.mid[0]) : {}) };
      case 'river/roll': return { act: 'prise', ...(g.way ? turn(g.way.a[0]) : {}) };
      case 'river/bridge': return { act: 'hammer', ...(g.way ? turn(g.way.mid[0]) : {}) };
      case 'river/tie': { const d = g.docks[thingsOf(v.w, v.land, 'river/raft').length]; return { act: 'hammer', ...(d ? turn(pxOfTile(...sandAt(d))[0]) : {}) }; }
      case 'river/withies': return { act: 'chop', ...turn(pxOfTile(near(v.map.river as Vec2[], gx, gy).gx, near(v.map.river as Vec2[], gx, gy).gy)[0]) };
    }
  }
  if (v.land === HOME) { const g = geo(v); const top = thingsOf(v.w, HOME, 'river/bridge').length ? FOOTBRIDGE_TOP : thingsOf(v.w, HOME, 'river/trunk').some((q) => v.w.t - Number(q.n.made) > DOWN) ? FALLEN_TREE_TOP : 0; if (top && g.way) { const q = onWay(g.way, x, y); if (p.pulls) { const n = trailOf(v, p, g.way, top, x, y, q); if (n) out.trail = n; } if (q.k > 0) { out.lift = Math.round(top * q.k); out.dx = Math.round(x + q.dx) - Math.round(x); out.dy = Math.round(y + q.dy) - Math.round(y); return out; } } }
  if (!low) { const d = depth(v, p); if (d) out.wade = d; } return out;
}

/** A torch on a raft goes with it. */
function lights(v: View): Light[] { const out: Light[] = []; if (v.dark <= 0) return out; const seen = new Set<Ride>(); for (const [p, r] of rides(v)) if (!seen.has(r) && torchlit(r)) { seen.add(r); out.push({ x: r.at[0], y: r.at[1], r: 35 * 3.46, squash: 0.5, strength: 0.95 * flicker(v.clock, p.look), tint: 'torch' }); } return out; }
/** Its flame, over the dark. */
function shine(v: View): Stamp[] {
  const out: Stamp[] = []; const g = geo(v); if (v.land === HOME && g.way && v.reach !== 'wide' && v.dark < 1) { // the way over, faintly, through whatever grows before it; not while somebody is on it, or they would be under it
    const x = thingsOf(v.w, HOME, 'river/trunk')[0]; const b = thingsOf(v.w, HOME, 'river/bridge')[0]; const fade = Math.round((1 - v.dark) * 4) / 10; const l = b ? [{ pic: bridgePic(g.way.b[0] - g.way.a[0], g.way.b[1] - g.way.a[1], 8, 'deck'), x: g.way.a[0], y: g.way.a[1] }] : x && v.w.t - Number(x.n.made) > SETTLED ? trunkGround(v, x, g.way) : [];
    if (fade > 0 && l.length && !v.shown.some((p) => { const { gx, gy } = v.where(p); const [px, py] = pxOfTile(gx, gy); return onWay(g.way!, px, py).k > 0; })) for (const s of l) out.push({ ...s, fade });
  }
  if (v.dark <= 0) return out; for (const r of new Set(rides(v).values())) if (torchlit(r)) { const [x, y] = torchOn(Math.round(r.dir * 100) / 100); out.push({ pic: flamePic(beat(v, 6, 4)), x: r.at[0] + x, y: r.at[1] + y }); } return out; }

export const painters: Painter[] = [{ kinds: ['river/stack', 'river/old-trunk', 'river/trunk', 'river/raft', 'river/bridge', 'river/high', 'river/afloat'], ground, things, person, lights, shine }];

import { drawBerryBush, drawBoar, drawHurdle, type BoarPose } from '../../../art-beasts.ts';
import { buildDeer } from '../../../art.ts';
import type { PersonState } from '../../../art-people.ts';
import { apart2, placeOf, roll, thingsOf, unrun } from '../../core.ts';
import { WIDE, type Cell, type LandId, type Person, type Survey, type Thing, type World } from '../../types.ts';
import { cellPx } from '../../page/ground.ts';
import type { Painter, Pic, Shift, Stamp, View } from '../../page/types.ts';
import { drawBow, drawGround, drawHide, drawHole, drawRim, drawRunLine, drawSpot, drawStars } from './art.ts';
import { NEED, chargeOf, lieOf, minds, openLine, plotOf, standFor } from './rules.ts';

/* ---- the pictures ---- */
const box = (w: number, h: number, up: number): { w: number; h: number; ax: number; ay: number } => ({ w, h, ax: w >> 1, ay: Math.round(h * up) });
export const boarPic = (pose: BoarPose, right: boolean, frame: number, of = 8): Pic => ({ key: `boar/boar|${pose}|${right ? 'r' : 'l'}|${frame}/${of}`, ...box(88, 60, 0.74), draw: (c, x, y) => drawBoar(c, x, y, { pose, faceRight: right, phase: frame / of }) });
export const bushPic = (left: number, seed: number): Pic => ({ key: `boar/bush|${left}|${seed}`, ...box(50, 40, 0.8), draw: (c, x, y) => drawBerryBush(c, x, y, { berries: left / 4, seed }) });
/** One hurdle: across the screen, or down it, a little askew so that its weave is seen. `built` in fifths. */
export const hurdlePic = (flat: boolean, built: number): Pic => ({ key: `boar/hurdle|${flat ? 1 : 0}|${built}`, ...box(48, 48, 0.68), draw: (c, x, y) => (flat ? drawHurdle(c, x - 8, y, x + 8, y, { built: built / 5 }) : drawHurdle(c, x + 2, y - 5, x - 2, y + 4, { built: built / 5 })) });
export const holePic: Pic = { key: 'boar/hole|0', ...box(64, 40, 0.5), draw: drawHole };
export const hidePic = (what: string): Pic => ({ key: `boar/hide|${what}`, ...box(44, 28, 0.6), draw: (c, x, y) => drawHide(c, x, y, what) });
export const groundPic = (cells: readonly (readonly [number, number])[], fresh: number, seed: number): Pic => ({ key: `boar/ground|${seed}|${fresh}|${cells.map((c) => c.join()).join(' ')}`, ...box(176, 104, 0.5), draw: (c, x, y) => drawGround(c, x, y, cells, fresh, seed) });
export const linePic = (dx: number, dy: number, beat: number): Pic => ({ key: `boar/line|${dx},${dy}|${beat}`, ...box(320, 180, 0.5), draw: (c, x, y) => drawRunLine(c, x, y, dx, dy, beat) });
/** Where hurdles go: faint, and the next one less so. */
export const nextPic = (flat: boolean, next = true): Pic => ({ key: `boar/next|${flat ? 1 : 0}|${next ? 1 : 0}`, ...box(48, 48, 0.68), draw: (c, x, y) => { c.save(); c.globalAlpha *= next ? 0.65 : 0.28; hurdlePic(flat, 5).draw(c, x, y); c.restore(); } });
export const spotPic = (beat: number): Pic => ({ key: `boar/spot|${beat}`, ...box(32, 20, 0.5), draw: (c, x, y) => drawSpot(c, x, y, beat) });
export const starsPic = (turn: number): Pic => ({ key: `boar/stars|${turn}`, ...box(56, 72, 0.92), draw: (c, x, y) => drawStars(c, x, y - 34, turn / 40) });
export const rimPic = (cells: readonly (readonly [number, number])[], key: string): Pic => ({ key: `boar/rim|${key}`, ...box(176, 104, 0.5), draw: (c, x, y) => drawRim(c, x, y, cells) });
const EYES: Partial<Record<BoarPose, readonly (readonly [number, number])[]>> = { stand: [[11, -12]], warn: [[8, -12], [14, -12]], charge: [[13, -9]] };
/** What is left of him in the dark. Dazed, eating or making off he shows none. */
export const eyesPic = (pose: BoarPose, right: boolean): Pic => ({ key: `boar/eyes|${pose}|${right ? 1 : 0}`, ...box(48, 40, 0.8), draw: (c, x, y) => { c.fillStyle = '#ffb23c'; for (const [dx, dy] of EYES[pose] ?? []) c.fillRect(right ? x + dx : x - dx - 2, y + dy, 2, 2); } });
export const deerPic = (pose: 0 | 1, right: boolean, seed: number): Pic => { const s = buildDeer(pose, right, seed); return { key: `boar/deer|${pose}|${right ? 1 : 0}|${seed}`, ...box(40, 40, 0.8), draw: (c, x, y) => { c.drawImage(s.c, x - s.ox, y - s.oy); } }; };
const BOWS = [0, 1, 2, 3].map((i): NonNullable<Shift['over']> => ({ key: `bow${i}`, draw: (c, x, y, s) => drawBow(c, x, y, s, i / 3) }));

/* ---- him ---- */
const beat = (v: View, a: number, n: number): number => Math.floor(v.clock * a) % n;
const share = (v: View, act: string, on: Cell | string, need: number): number => (v.w.done[`${v.land}|boar/${act}|${on}`] ?? 0) / (need * 100);
/** Where he is between two cells, which way he looks, and what he is at. */
export function him(v: View, x: Thing): { px: number; py: number; pose: BoarPose; right: boolean; frame: number; of: number } {
  const { t } = v.w; const is = String(x.n.is); let [px, py] = cellPx(x.at); const way = x.n.way ? String(x.n.way).split(',').map(Number) : []; const k = lieOf(v.w, v.land); let right = k ? cellPx(k.home)[0] >= px : true;
  const to = (c: Cell): void => { const d = cellPx(c)[0] - px; if (Math.abs(d) > 3) right = d > 0; };
  if (way.length > 1) { const pace = (Number(x.n.t1) - Number(x.n.t0)) / (way.length - 1); const f = Math.max(0, Math.min(way.length - 1, (t - Number(x.n.t0)) / pace)); const i = Math.min(way.length - 2, Math.floor(f)); const [a, b] = [cellPx(way[i]), cellPx(way[i + 1])]; const e = cellPx(way[way.length - 1]); const s = cellPx(way[0]); if (e[0] !== s[0]) right = e[0] > s[0]; px = Math.round(a[0] + (b[0] - a[0]) * (f - i)); py = Math.round(a[1] + (b[1] - a[1]) * (f - i)); }
  if (is === 'scrape') { const p = v.w.people[x.n.who as Person['id']]; if (p) to(cellOf(v, p)); return { px, py, pose: 'warn', right, frame: beat(v, 10, 6), of: 6 }; }
  if (is === 'charge') return { px, py, pose: 'charge', right, frame: beat(v, 14, 4), of: 4 }; if (is === 'run') return { px, py, pose: 'run', right, frame: beat(v, 12, 4), of: 4 };
  if (is === 'back' || is === 'walk' || is === 'round') return { px, py, pose: 'stand', right, frame: beat(v, 6, 4), of: 4 }; if (is === 'eat') return { px, py, pose: 'root', right, frame: beat(v, 6, 6), of: 6 };
  if (is === 'dazed') return { px: px + (t - Number(x.n.t0) < 14 ? (Math.floor(t / 2) % 2 ? 3 : -3) : 0), py, pose: 'dazed', right, frame: beat(v, 6, 8), of: 8 }; if (is === 'down') return { px, py, pose: 'down', right, frame: 0, of: 1 };
  let best = 1e9; for (const p of v.shown) { if (p.down !== null) continue; const c = cellPx(cellOf(v, p)); const d = (c[0] - px) ** 2 + 4 * (c[1] - py) ** 2; if (d < best && d < 90 * 90) { best = d; right = Math.abs(c[0] - px) > 3 ? c[0] > px : right; } } // he turns to whoever is close
  return { px, py, pose: 'stand', right, frame: beat(v, 2, 4), of: 4 };
}
const cellOf = (v: View, p: Person): Cell => placeOf(v.w as World, p); // on the way as well

/* ---- his ground: worked out again only when a hurdle has gone up or he is gone ---- */
const grounds = new WeakMap<Survey, { key: string; stamps: Stamp[]; rim: Stamp | null }>();
const NOTHING: { stamps: Stamp[]; rim: Stamp | null } = { stamps: [], rim: null };
function ground(v: View): { stamps: Stamp[]; rim: Stamp | null } {
  const k = lieOf(v.w, v.land); if (!k || !(v.w.slices.boar as Partial<Record<LandId, unknown>> | undefined)?.[v.land]) return NOTHING; const s = v.w.lands[v.land].survey; const { state } = plotOf(v.w, v.land); const key = `${state}|${v.w.lands[v.land].stamp}|${thingsOf(v.w, v.land, 'boar/hurdle').length}`; const had = grounds.get(s); if (had?.key === key) return had;
  const of = (l: Cell[]): [number, number][] => l.map((c) => [(c % WIDE) - (k.at % WIDE), Math.floor(c / WIDE) - Math.floor(k.at / WIDE)]); const w = v.w; const letters = unrun(s.ground); const dry = k.ground.filter((c) => '.w'.includes(letters[c])); const his = dry.filter((c) => minds(w, v.land, c)); const free = dry.filter((c) => !his.includes(c)); const [x, y] = cellPx(k.at); const seed = roll(w.seed, 'boar/ground', v.land, k.at) % 97;
  const stamps: Stamp[] = []; if (free.length) stamps.push({ pic: groundPic(of(free), 0.2, seed), x, y }); if (his.length) stamps.push({ pic: groundPic(of(his), 1, seed), x, y }); const out = { key, stamps, rim: his.length ? { pic: rimPic(of(his), `${w.seed}|${v.land}|${key}`), x, y } : null }; grounds.set(s, out); return out;
}
function person(v: View, p: Person): Partial<PersonState> & Shift {
  const x = thingsOf(v.w, v.land, 'boar/boar')[0]; const s = p.plan?.steps[0]; if (x && x.n.hit === p.id && v.w.t - Number(x.n.when) < 20 && p.down === null) return { act: 'hurt' };
  if (s?.do !== 'act' || p.mask || !s.act.kind.startsWith('boar/')) return {}; const kind = s.act.kind.slice(5); const on = typeof s.act.on === 'string' ? v.w.things[s.act.on]?.at : (s.act.on as Cell); const d = on === undefined ? 0 : cellPx(on)[0] - cellPx(cellOf(v, p))[0]; const turn = Math.abs(d) < 3 ? {} : { faceRight: d > 0 }; const right = 'faceRight' in turn ? turn.faceRight : v.how(p).faceRight !== false;
  if (kind === 'strike') { const f = Math.floor(v.w.t / 4) % 5; return { act: undefined, load: undefined, spear: 'level', ...turn, dx: (right ? 1 : -1) * [0, -2, 3, 7, 3][f] }; } // drawn back, and in
  if (kind === 'shoot') return { act: undefined, load: undefined, spear: undefined, ...turn, over: BOWS[Math.min(3, Math.floor(share(v, 'shoot', s.act.on as string, NEED.shoot) * 5)) || Math.floor(v.w.t / 12) % 4] };
  if (kind === 'hurdle') return { act: 'hammer', ...turn }; if (kind === 'wear') return { act: 'gather', ...turn }; if (kind === 'fill') return { act: 'dig', ...turn }; return { act: 'gather', ...turn };
}

export const painters: Painter[] = [{
  kinds: ['boar/boar', 'boar/bush', 'boar/hurdle', 'boar/hide', 'boar/hole'],
  things: (v, x): Stamp[] => {
    const [px, py] = cellPx(x.at); if (x.kind === 'boar/hole' || x.kind === 'boar/hide') return x.kind === 'boar/hide' ? [{ pic: hidePic(String(x.n.what)), x: px, y: py }] : [];
    if (x.kind === 'boar/bush') { const out: Stamp[] = [{ pic: bushPic(Number(x.n.left), 1 + (x.at % 4)), x: px, y: py }]; const i = v.dark > 0 && v.dark < 0.8 && plotOf(v.w, v.land).state === 2 && !thingsOf(v.w, v.land, 'boar/boar').length ? (lieOf(v.w, v.land)?.bushes.indexOf(x.at) ?? -1) : -1; if (i > 3) out.push({ pic: deerPic(i % 2 ? 1 : 0, i % 2 > 0, i), x: px + (i % 2 ? -22 : 22), y: py + 5 }); return out; } // once he is gone two deer come at dusk
    if (x.kind === 'boar/hurdle') return [{ pic: hurdlePic(!!x.n.flat, 5), x: px, y: py }];
    const h = him(v, x); const t1 = Number(x.n.t1); const fade = x.n.is === 'down' || x.n.is === 'run' ? Math.max(0, Math.min(1, (t1 - v.w.t) / 20)) : 1; return [{ pic: boarPic(h.pose, h.right, h.frame, h.of), x: h.px, y: h.py, ...(x.n.is === 'eat' ? { foot: h.py + 6 } : {}), ...(fade < 1 ? { fade } : {}) }]; // before what he eats
  },
  ground: (v): Stamp[] => {
    if (v.reach === 'wide') return []; const out = [...ground(v).stamps]; const k = lieOf(v.w, v.land); if (!k) return out; for (const x of thingsOf(v.w, v.land, 'boar/hole')) { const [px, py] = cellPx(x.at); out.push({ pic: holePic, x: px, y: py }); }
    const x = thingsOf(v.w, v.land, 'boar/boar')[0]; if (!x) return out;
    if (x.n.is === 'scrape') { const p = v.w.people[x.n.who as Person['id']]; if (p) { const { way } = chargeOf(v.w as View['w'], v.land, k, x.at, cellOf(v, p)); const [a, b] = [cellPx(x.at), cellPx(way[way.length - 1])]; if (way.length > 1) out.push({ pic: linePic(b[0] - a[0], b[1] - a[1], beat(v, 8, 3)), x: a[0], y: a[1] }); } }
    const begun = v.me?.land === v.land ? openLine(v.w as World, v.land) : []; if (v.me && begun.length) {
      const at = k.line[begun[0] + 4]; const s = share(v, 'hurdle', at, NEED.hurdle); const [px, py] = cellPx(at); const mine = cellOf(v, v.me); const flat = k.p === 1; if (s > 0) out.push({ pic: hurdlePic(flat, Math.max(1, Math.ceil(s * 5))), x: px, y: py });
      if (v.me.load.wood && apart2(mine, k.at) <= 144) { for (const t of [...begun].sort((a, b) => a - b)) if (t !== begun[0] || s <= 0) { const [x1, y1] = cellPx(k.line[t + 4]); out.push({ pic: nextPic(flat, t === begun[0]), x: x1, y: y1 }); } } // the whole line
    }
    return out;
  },
  /** Where to stand for the next hurdle, over the trees, for the ring is what has to be found.
   *  He shows through the trees before him, more so when he is about to run; in the dark his eyes and the edge of his ground. */
  shine: (v): Stamp[] => {
    if (v.reach === 'wide') return []; const out: Stamp[] = []; if (v.dark > 0.3) { const { rim } = ground(v); if (rim) out.push({ ...rim, fade: 0.4 }); }
    if (v.me?.load.wood && v.me.land === v.land) { const w = v.w as World; const k = lieOf(w, v.land); const mine = cellOf(v, v.me); const next = k && apart2(mine, k.at) <= 144 ? openLine(w, v.land)[0] : undefined; const from = next === undefined ? null : standFor(w, v.land, next); if (from !== null && from !== mine) { const [px, py] = cellPx(from); out.push({ pic: spotPic(beat(v, 4, 6)), x: px, y: py }); } }
    const x = v.things.find((q) => q.kind === 'boar/boar'); if (!x || x.n.is === 'down' || x.n.is === 'run') return out; const h = him(v, x); out.push({ pic: boarPic(h.pose, h.right, h.frame, h.of), x: h.px, y: h.py, fade: x.n.is === 'stand' || x.n.is === 'back' ? 0.35 : x.n.is === 'dazed' ? 0.85 : 0.55 }); if (x.n.is === 'dazed') out.push({ pic: starsPic(beat(v, 10, 8)), x: h.px + (h.right ? 6 : -6), y: h.py });
    if (v.dark >= 0.5 && EYES[h.pose]) out.push({ pic: eyesPic(h.pose, h.right), x: h.px, y: h.py }); return out;
  },
  person,
}];

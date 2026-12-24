/* What is seen of a plan on the ground: every piece as it will look, with a line round it that is green where it fits and red where it does not; roads and fences cell by cell, their gates and gaps, the ground a fence closes. */
import type { Ctx } from '../../art.ts';
import { cellsOf } from '../core.ts';
import { ICONS } from '../parts/icons.ts';
import { barrelPic, housePic, shelterPic, signPic } from '../parts/homes/art.ts';
import { storePic } from '../parts/life/art.ts';
import { WIDE, type Cell, type Thing } from '../types.ts';
import { CH, CW, cellPx, standsAt } from './ground.ts';
import { icon } from './icon.ts';
import type { Mine, Plan, Shown, Tool } from './plan.ts';
import { isRun } from './plan.ts';
import type { Pic, Stamp } from './types.ts';

const GOOD = '#5ff09a', BAD = '#ff5a48', INK = '#28233a', PICKED = '#fff3b0';
/** A thing as it will stand there. */
const standing = (what: Tool): Pic => { switch (what) { case 'house': return housePic({ seed: 1, lit: false, asleep: 0, smoke: -1 }); case 'shelter': return shelterPic(); case 'store': return storePic({}); case 'barrel': return barrelPic('low'); case 'sign': return signPic(false); default: return ICONS['hands/fire here']; } };
/** The picture with a line round its own shape. The canvas it is drawn on holds nothing else. */
function outlined(p: Pic, colour: string, wide: number, clear: number): Pic {
  const m = wide + 1; return { key: `plan|${p.key}|${colour}|${wide}|${clear}`, w: p.w + m * 2, h: p.h + m * 2, ax: p.ax + m, ay: p.ay + m, draw: (c: Ctx, x, y) => {
    const ring = (r: number, col: string): void => { for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (Math.abs(u) + Math.abs(v) <= r + 1) p.draw(c, x + u, y + v); c.globalCompositeOperation = 'source-atop'; c.fillStyle = col; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.globalCompositeOperation = 'source-over'; };
    ring(wide, colour); p.draw(c, x, y);
  } };
}
/** One piece that has a spot. */
export const piecePic = (what: Tool, fits: boolean, picked: boolean): Pic => outlined(standing(what), fits ? GOOD : BAD, picked ? 3 : 2, 1);
/** One cell of a road or a fence. `gate`: a road or the camp goes through. */
const cellPic = (what: 'road' | 'fence', way: 'fits' | 'no' | 'gate', picked: boolean, n: number): Pic => ({ key: `plan|cell|${what}|${way}|${picked ? 1 : 0}|${n & 1}`, w: 26, h: 30, ax: 13, ay: 22, draw: (c, x, y) => {
  const r = (dx: number, dy: number, w: number, h: number, col: string): void => { c.fillStyle = col; c.fillRect(x + dx, y + dy, w, h); }; const edge = way === 'no' ? BAD : GOOD; r(-9, -5, 18, 10, picked ? PICKED : edge);
  if (what === 'road') { r(-8, -4, 16, 8, way === 'no' ? '#c98a72' : '#d9b483'); r(-5 + (n & 1) * 4, -2, 3, 1, '#b98f5f'); r(1 - (n & 1) * 4, 1, 4, 1, '#b98f5f'); return; }
  r(-8, -4, 16, 8, way === 'no' ? '#e08a78' : way === 'gate' ? '#f0c75e' : '#a7d79a'); if (way === 'gate') { r(-9, -12, 3, 13, INK); r(6, -12, 3, 13, INK); r(-8, -11, 1, 11, '#c99f74'); r(7, -11, 1, 11, '#c99f74'); return; }
  r(-6, -11, 3, 12, INK); r(3, -11, 3, 12, INK); r(-8, -8, 16, 3, INK); r(-5, -10, 1, 10, '#c99f74'); r(4, -10, 1, 10, '#c99f74'); r(-8, -7, 16, 1, '#a8754e');
} });
/** The ground inside a fence, so many cells of a row at a time. */
const insidePic = (n: number): Pic => ({ key: `plan|inside|${n}`, w: n * CW, h: CH, ax: CW / 2, ay: CH / 2, draw: (c, x, y) => { c.fillStyle = 'rgba(255, 233, 160, .42)'; c.fillRect(x - CW / 2, y - CH / 2, n * CW, CH); } });
/** Where a fence is still open: at both its ends. */
const gapPic = (): Pic => ({ key: 'plan|gap', w: 26, h: 26, ax: 13, ay: 13, draw: (c, x, y) => { for (let v = -10; v <= 10; v++) { const w = Math.round(Math.sqrt(100 - v * v)); c.fillStyle = INK; c.fillRect(x - w, y + v, w * 2, 1); } for (let v = -8; v <= 8; v++) { const w = Math.round(Math.sqrt(64 - v * v)); c.fillStyle = '#ffd34d'; c.fillRect(x - w, y + v, w * 2, 1); } c.fillStyle = INK; c.fillRect(x - 1, y - 6, 3, 8); c.fillRect(x - 1, y + 4, 3, 3); } });
/** Where the first cell of a line would be, or where its end cannot go. */
const tipPic = (good: boolean): Pic => ({ key: `plan|tip|${good ? 1 : 0}`, w: 30, h: 20, ax: 15, ay: 10, draw: (c, x, y) => { c.fillStyle = INK; c.fillRect(x - 13, y - 9, 26, 18); c.fillStyle = good ? GOOD : BAD; c.fillRect(x - 11, y - 7, 22, 14); c.fillStyle = '#fdf8ef'; c.fillRect(x - 6, y - 3, 12, 6); } });
/** Over something that is taken down. */
const downPic = (): Pic => ({ key: 'plan|down', w: 34, h: 34, ax: 17, ay: 17, draw: (c, x, y) => { for (const [col, w] of [[INK, 9], [BAD, 5]] as const) for (let i = -9; i <= 9; i++) { c.fillStyle = col; c.fillRect(x + i - (w >> 1), y + i - (w >> 1), w, w); c.fillRect(x + i - (w >> 1), y - i - (w >> 1), w, w); } } });
const DIGIT = ['010110010010111', '111001111100111', '111001011001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
/** A flag with a number: in this order it is built before everything else. */
const firstPic = (n: number): Pic => ({ key: `plan|first|${n}`, w: 28, h: 34, ax: 6, ay: 32, draw: (c, x, y) => { c.fillStyle = INK; c.fillRect(x - 2, y - 30, 4, 31); c.fillRect(x, y - 31, 20, 19); c.fillStyle = '#f0c75e'; c.fillRect(x + 2, y - 29, 16, 15); c.fillStyle = INK; [...DIGIT[Math.min(9, n) - 1]].forEach((d, i) => { if (d === '1') c.fillRect(x + 7 + (i % 3) * 2, y - 27 + Math.floor(i / 3) * 2, 2, 2); }); } });

/** How high a drawn piece is over its foot, in pixels of the art: for the words over it. */
export const HIGH_UP: Record<Tool, number> = { house: 56, shelter: 34, store: 34, barrel: 28, sign: 34, fire: 30, road: 10, fence: 16 };
const flagAt = (what: Tool): number => (isRun(what) ? 0 : what === 'house' ? 18 : 12);

/** The whole plan as stamps: what lies flat goes under the pieces, and all of it over the dark and the trees, for the time it is only a drawing. */
export function paintPlan(plan: Plan, shown: readonly Shown[], picked: Mine | null): Stamp[] {
  const under: Stamp[] = [], lines: Stamp[] = [], pieces: Stamp[] = [], over: Stamp[] = []; const tinted = new Set<Cell>();
  const rank = plan.order(); const flag = (n: number, x: number, y: number): void => { if (n > 0) over.push({ pic: firstPic(n), x, y }); };
  for (const { d, fit, first, stuck, held } of shown) {
    const mine = picked === d.key; if (!isRun(d.what)) { if (d.at === undefined) continue; const [x, y] = cellPx(d.at); pieces.push({ pic: piecePic(d.what, !fit?.no, mine || held), x, y, foot: y }); flag(first, x + flagAt(d.what), y - 8); continue; }
    const gates = new Set(fit?.gates); const l = d.cells ?? []; l.forEach((c, i) => { const [x, y] = cellPx(c); lines.push({ pic: cellPic(d.what as 'road' | 'fence', fit?.no && (fit.bad === undefined || fit.bad === c) ? 'no' : gates.has(c) ? 'gate' : 'fits', mine || held, i), x, y, foot: y }); });
    if (fit?.shut) for (const c of fit.shut) tinted.add(c); if (fit && !fit.no && fit.ends && fit.shut === null && l.length > 1) for (const c of fit.ends) { const [x, y] = cellPx(c); over.push({ pic: gapPic(), x, y }); }
    if (stuck) { const [x, y] = cellPx(stuck.at); over.push({ pic: tipPic(false), x, y }); } else if (held && l.length === 1) { const [x, y] = cellPx(l[0]); over.push({ pic: tipPic(!fit?.no), x, y }); } if (l.length) { const [x, y] = cellPx(l[l.length >> 1]); flag(first, x, y); }
  }
  const inside = [...tinted].sort((a, b) => a - b); for (let i = 0; i < inside.length;) { let n = 1; while (i + n < inside.length && inside[i + n] === inside[i] + n && (inside[i] % WIDE) + n < WIDE) n++; const [x, y] = cellPx(inside[i]); under.push({ pic: insidePic(n), x, y }); i += n; }
  over.push(...paintThere(plan, picked, rank)); lines.sort((a, b) => a.y - b.y); pieces.sort((a, b) => a.y - b.y); return [...under, ...lines, ...pieces, ...over];
}
/** Signs on what is there already: what comes down, what goes first, what is picked. */
function paintThere(plan: Plan, picked: Mine | null, rank: readonly Mine[]): Stamp[] {
  const out: Stamp[] = []; const seen = new Set<Mine>(); const w = plan.world;
  const at = (x: Thing): readonly [number, number] => { const l = cellsOf(x); return l.length > 1 ? cellPx(l[l.length >> 1]) : standsAt(w, x); }; const lined = (x: Thing): boolean => typeof x.n.cells === 'string';
  if (typeof picked === 'string') for (const x of plan.parts(picked)) { if (lined(x)) for (const c of cellsOf(x)) { const [px, py] = cellPx(c); out.push({ pic: ringPic(0), x: px, y: py }); } else { const [px, py] = at(x); out.push({ pic: ringPic(x.beds || plan.whatOf(x) === 'house' ? 34 : 20), x: px, y: py }); } }
  for (const x of plan.goingDown()) { const [px, py] = at(x); if (lined(x)) { for (const c of cellsOf(x)) if (c % 2) { const [a, b] = cellPx(c); out.push({ pic: downPic(), x: a, y: b }); } } else out.push({ pic: downPic(), x: px, y: py - (plan.whatOf(x) === 'house' ? 22 : 12) }); }
  rank.forEach((m, i) => { if (typeof m !== 'string' || seen.has(m)) return; seen.add(m); const x = plan.thing(m); if (!x) return; const [px, py] = at(x); out.push({ pic: firstPic(i + 1), x: px + (lined(x) ? 0 : 14), y: py - 6 }); }); return out;
}
/** Round the foot of what is picked, or, with nothing, round one cell of a line. */
const ringPic = (r: number): Pic => (r ? { key: `plan|ring|${r}`, w: r * 2 + 8, h: r + 8, ax: r + 4, ay: (r >> 1) + 4, draw: (c, x, y) => { const b = r >> 1; for (const [col, k] of [[INK, 3], [PICKED, 0]] as const) for (let v = -b - (k ? 1 : 0); v <= b + (k ? 1 : 0); v++) { const half = Math.round((r + (k ? 1 : 0)) * Math.sqrt(Math.max(0, 1 - (v / (b + 1)) ** 2))); const next = Math.round(r * Math.sqrt(Math.max(0, 1 - ((Math.abs(v) + 2) / (b + 1)) ** 2))); const e = Math.max(k ? 4 : 2, half - next); c.fillStyle = col; c.fillRect(x - half, y + v, e, 1); c.fillRect(x + half - e + 1, y + v, e, 1); } } }
  : { key: 'plan|ring|0', w: 20, h: 12, ax: 10, ay: 6, draw: (c, x, y) => { c.fillStyle = PICKED; c.fillRect(x - 8, y - 4, 16, 1); c.fillRect(x - 8, y + 3, 16, 1); } });

/* ---- on the buttons ---- */
const ROAD = ['', '....kkkkk', '...kppppk', '...kppptk', '....ktpppk', '....kpppppk', '.....kpptppk', '......kppppk', '.....kpptppk', '....kpppppk', '...kptpppk', '..kpppppk', '..kpptppk', '..kppppppk', '...kkkkkkk'];
const FENCE = ['', '', '.kk....kk....kk', '.kwk...kwk...kwk', '.kwk...kwk...kwk', 'kkkkkkkkkkkkkkkk', 'llllllllllllllll', 'kkkkkkkkkkkkkkkk', '.kwk...kwk...kwk', '.kwk...kwk...kwk', 'kkkkkkkkkkkkkkkk', 'llllllllllllllll', 'kkkkkkkkkkkkkkkk', '.kdk...kdk...kdk', '.kkk...kkk...kkk'];
const FIRE = ['', '.......R', '......RR', '......RuR', '.....RuuR.R', '....RuuyuRR', '....RuyyuuR', '...RuyyYyuuR', '...RuyYYyyuR', '...RuyYYYyuR', '....RyYYyuR', '..kkkkkkkkkkk', '.kwwdkwwkdwwwk', '..kkwwkkkwwkk', '.xx.kk.x.kk.xx'];
const FLAG = ['...kk', '...kwkkkkkkkk', '...kwyyyyyyyyk', '...kwyyyzyyyk', '...kwyyzzyyk', '...kwyyyzyyyk', '...kwyyyzyyyyk', '...kwyyzzzyyk', '...kwkkkkkkk', '...kwk', '...kwk', '...kwk', '...kwk', '...kwk', '...kdk', '..kkkkk'];
const STAND = ['', '..............kk', '.............kGk', '............kGHk', '...........kGHk', '..........kGHk', '.kk......kGHk', '.kGk....kGHk', '.kGHk..kGHk', '..kGHkkGHk', '...kGHGHk', '....kGHk', '.....kk'];
export const PLAN_ICONS = { fire: icon('plan-fire', FIRE), road: icon('plan-road', ROAD), fence: icon('plan-fence', FENCE), first: icon('plan-first', FLAG), stand: icon('plan-stand', STAND) };
export const toolIcon = (what: Tool): Pic => (what === 'fire' || what === 'road' || what === 'fence' ? PLAN_ICONS[what] : ICONS[`homes/mark-${what}`]);
export const awayIcon = (): Pic => ICONS['homes/take-away'];

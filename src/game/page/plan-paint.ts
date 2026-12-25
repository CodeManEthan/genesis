/* What is seen of a plan on the ground. The pieces themselves are drawn by the part `homes`; here is what the page adds to them: a line round each, what is picked, what goes first, what comes down, the ground a fence closes and where it is still open. */
import type { Ctx } from '../../art.ts';
import { cellsOf } from '../core.ts';
import { ICONS } from '../parts/icons.ts';
import { badPic, crossPic } from '../parts/homes/art-lines.ts';
import { planned } from '../parts/homes/paint.ts';
import { builtOf } from '../building.ts';
import { WIDE, type Cell, type Thing } from '../types.ts';
import { CH, CW, cellPx, standsAt, type Px } from './ground.ts';
import { isRun, type Mine, type Plan, type Shown, type Tool } from './plan.ts';
import type { Pic, Stamp } from './types.ts';

const FITS = '#1f8a5c', NOT = '#c8372a', INK = '#28233a', PICKED = '#fff3b0', GOLD = '#f0c75e';
const RIM = '#fdf8ef';
/** The shape of a picture in one colour, without what is see-through in it. */
const shapeOf = (p: Pic, colour: string): Pic['draw'] => (c, x, y) => p.draw(new Proxy(c, { get: (o, k) => { const q: unknown = Reflect.get(o, k, o); return typeof q === 'function' ? q.bind(o) : q; }, set: (o, k, q) => Reflect.set(o, k, k === 'fillStyle' ? (/^(#[0-9a-f]{3,6}$|rgb\()/i.test(String(q)) ? colour : 'transparent') : q, o) }), x, y);
/** A picture with a line round its own shape, and a pale one round that, which is seen among green trees. */
const outlined = new Map<string, Pic>();
function outline(p: Pic, colour: string): Pic {
  const key = `${p.key}|round ${colour}`; let k = outlined.get(key); if (k) return k; const rim = shapeOf(p, RIM), line = shapeOf(p, colour); k = { key, w: p.w + 10, h: p.h + 10, ax: p.ax + 5, ay: p.ay + 5, draw: (c: Ctx, x, y) => {
    for (const [r, f] of [[3, rim], [2, line]] as const) for (const [u, v] of [[-r, 0], [r, 0], [0, -r], [0, r], [1 - r, 1 - r], [r - 1, r - 1], [r - 1, 1 - r], [1 - r, r - 1]]) f(c, x + u, y + v); p.draw(c, x, y);
  } }; outlined.set(key, k); return k;
}
const disc = (c: Ctx, x: number, y: number, r: number, col: string): void => { c.fillStyle = col; for (let v = -r; v <= r; v++) { const w = Math.round(Math.sqrt(r * r - v * v)); c.fillRect(x - w, y + v, w * 2 + 1, 1); } };
/** The ground inside a fence, so many cells of a row at a time. */
const insidePic = (n: number): Pic => ({ key: `plan|inside|${n}`, w: n * CW, h: CH, ax: CW / 2, ay: CH / 2, draw: (c, x, y) => { c.fillStyle = 'rgba(255, 226, 130, .4)'; c.fillRect(x - CW / 2, y - CH / 2, n * CW, CH); } });
/** At both ends of a fence that is still open. */
export const gapPic = (): Pic => ({ key: 'plan|gap', w: 28, h: 28, ax: 14, ay: 14, draw: (c, x, y) => { disc(c, x, y, 11, INK); disc(c, x, y, 9, '#ffd34d'); c.fillStyle = INK; c.fillRect(x - 1, y - 6, 3, 8); c.fillRect(x - 1, y + 4, 3, 3); } });
/** The first cell of a line while it is looked for, or where its end cannot go. */
export const tipPic = (good: boolean): Pic => ({ key: `plan|tip|${good ? 1 : 0}`, w: 28, h: 18, ax: 14, ay: 9, draw: (c, x, y) => { c.fillStyle = INK; c.fillRect(x - 12, y - 8, 24, 16); c.fillStyle = good ? FITS : NOT; c.fillRect(x - 10, y - 6, 20, 12); c.fillStyle = '#fdf8ef'; c.fillRect(x - 5, y - 2, 10, 4); } });
const DIGIT = ['010110010010111', '111001111100111', '111001011001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
/** A flag with a number: in this order it is built, before everything else. */
export const firstPic = (n: number): Pic => ({ key: `plan|first|${Math.min(9, n)}`, w: 28, h: 38, ax: 6, ay: 34, draw: (c, x, y) => { c.fillStyle = INK; c.fillRect(x - 2, y - 31, 4, 32); c.fillRect(x, y - 32, 20, 19); c.fillStyle = GOLD; c.fillRect(x + 2, y - 30, 16, 15); c.fillStyle = INK; [...DIGIT[Math.min(9, n) - 1]].forEach((d, i) => { if (d === '1') c.fillRect(x + 7 + (i % 3) * 2, y - 28 + Math.floor(i / 3) * 2, 2, 2); }); } });
/** Under what is picked. */
export const ringPic = (r: number): Pic => ({ key: `plan|ring|${r}`, w: r * 2 + 10, h: r + 10, ax: r + 5, ay: (r >> 1) + 5, draw: (c, x, y) => { const b = r >> 1; const half = (a: number, h: number, v: number): number => (Math.abs(v) > h ? -1 : Math.round(a * Math.sqrt(1 - (v / h) ** 2))); for (const [col, out, into] of [[INK, 2, 4], [PICKED, 1, 3]] as const) for (let v = -b - out; v <= b + out; v++) { const w = half(r + out, b + out, v), k = half(r - into, b - into, v); c.fillStyle = col; if (w < 0) continue; if (k < 0) c.fillRect(x - w, y + v, w * 2 + 1, 1); else { c.fillRect(x - w, y + v, w - k, 1); c.fillRect(x + k + 1, y + v, w - k, 1); } } } });
/** Under each cell of a road or a fence that is picked; and dark under a fence, whose thin wood would not be seen from far off. */
const cellPic = (colour: string, by: number, n = 1): Pic => ({ key: `plan|cell|${colour}|${n}`, w: n * CW + by * 2, h: CH + by * 2, ax: CW / 2 + by, ay: CH / 2 + by, draw: (c, x, y) => { c.fillStyle = colour; c.fillRect(x - CW / 2 - by, y - CH / 2 - by, n * CW + by * 2, CH + by * 2); } });
/** Cells in one colour, those side by side as one picture. */
function cells(l: readonly Cell[], colour: string, by: number): Stamp[] { const out: Stamp[] = []; const s = [...l].sort((a, b) => a - b); for (let i = 0; i < s.length;) { let n = 1; while (s[i + n] === s[i] + n && (s[i] % WIDE) + n < WIDE) n++; const [x, y] = cellPx(s[i]); out.push({ pic: cellPic(colour, by, n), x, y }); i += n; } return out; }

/** How high a drawn piece is over its foot, in pixels of the art: for the words over it. */
export const HIGH_UP: Record<Tool, number> = { house: 56, shelter: 34, store: 34, barrel: 28, sign: 36, fire: 30, road: 8, fence: 18, forge: 34 };
const px = (c: Cell): Px => cellPx(c); const WIDTH: Partial<Record<string, number>> = { house: 40, shelter: 26, store: 26, sign: 24 };

/** The whole plan as stamps, over the dark and the trees: it is only a drawing, and all of it has to be seen. What lies flat goes under what stands. */
export function paintPlan(plan: Plan, shown: readonly Shown[], picked: Mine | null): Stamp[] {
  const flat: Stamp[] = [], up: Stamp[] = [], over: Stamp[] = []; const tint = new Set<Cell>(); const put = (l: Stamp[], pic: Pic, [x, y]: Px): void => { l.push({ pic, x, y }); }; const rings: Stamp[] = [];
  for (const { d, fit, first, stuck, held } of shown) {
    const own = held || picked === d.key; const ok = !fit?.no; const l = d.cells ?? (d.at === undefined ? [] : [d.at]);
    if (l.length && held && isRun(d.what)) { /* under a finger only its cells: the edge of a way is worked out anew for every shape it has, and every post is a picture more */ rings.push(...cells(l, PICKED, 3)); const gate = (c: Cell): boolean => ok && !!fit?.gates.includes(c); const col = d.what === 'road' ? (ok ? '#6fbf8c' : '#d97a6c') : ok ? '#1b6b4a' : '#8f2a22'; flat.push(...cells(l.filter((c) => !gate(c)), col, 0), ...cells(l.filter(gate), GOLD, 0)); if (fit?.bad !== undefined) put(flat, badPic(), px(fit.bad)); } else if (l.length) { const p = planned(d.what, d.at ?? l, { ok, gates: fit?.gates, bad: fit?.bad }); if (isRun(d.what)) { if (own) rings.push(...cells(l, PICKED, 3)); if (d.what === 'fence') { const gate = (c: Cell): boolean => ok && !!fit?.gates.includes(c); flat.push(...cells(l.filter((c) => !gate(c)), ok ? '#1b6b4a' : '#8f2a22', 0), ...cells(l.filter(gate), GOLD, 0)); } flat.push(...p.flat); up.push(...p.standing); } else { if (own) put(rings, ringPic(WIDTH[d.what] ?? 18), px(l[0])); for (const s of p.standing) up.push({ ...s, pic: outline(s.pic, ok ? FITS : NOT) }); } }
    if (fit?.shut) for (const c of fit.shut) tint.add(c); if (ok && fit?.ends && fit.shut === null && l.length > 1) for (const c of fit.ends) put(over, gapPic(), px(c));
    if (stuck) put(over, tipPic(false), px(stuck.at)); else if (held && isRun(d.what) && l.length === 1) put(over, tipPic(ok), px(l[0])); if (first && l.length) { const [x, y] = px(isRun(d.what) ? l[l.length >> 1] : l[0]); put(over, firstPic(first), [x + (WIDTH[d.what] ?? 18) / 2, y - 2]); }
  }
  for (const x of plan.marks()) { const what = builtOf(x); const p = planned(what, typeof x.n.cells === 'string' ? cellsOf(x) : x.at, { ok: true, gates: x.n.gates ? String(x.n.gates).split(',').map(Number) : undefined }); if (what === 'fence' || what === 'road' || what === 'stone') { flat.push(...p.flat); up.push(...p.standing); } else for (const s of p.standing) up.push({ ...s, pic: outline(s.pic, RIM) }); }
  there(plan, picked, rings, over); const inside: Stamp[] = []; const l = [...tint].sort((a, b) => a - b); for (let i = 0; i < l.length;) { let n = 1; while (i + n < l.length && l[i + n] === l[i] + n && (l[i] % WIDE) + n < WIDE) n++; put(inside, insidePic(n), px(l[i])); i += n; }
  up.sort((a, b) => a.y - b.y); return [...inside, ...rings, ...flat, ...up, ...over];
}
/** Signs on what is there already: what is picked, what will come down, what goes first. */
function there(plan: Plan, picked: Mine | null, rings: Stamp[], over: Stamp[]): void {
  const w = plan.world; const line = (x: Thing): boolean => typeof x.n.cells === 'string'; const mid = (x: Thing): Px => { const l = cellsOf(x); return line(x) ? px(l[l.length >> 1]) : standsAt(w, x); }; const put = (l: Stamp[], pic: Pic, [x, y]: Px): void => { l.push({ pic, x, y }); };
  if (typeof picked === 'string') for (const x of plan.parts(picked)) if (line(x)) rings.push(...cells(cellsOf(x), PICKED, 3)); else put(rings, ringPic(WIDTH[plan.whatOf(x)] ?? 18), mid(x));
  for (const x of plan.goingDown()) if (line(x)) cellsOf(x).forEach((c, i) => { if (i % 3 === 1) put(over, crossPic(), px(c)); }); else put(over, crossPic(), mid(x));
  plan.order().forEach((m, i) => { const x = typeof m === 'string' ? plan.thing(m) : undefined; if (x) { const [a, b] = mid(x); put(over, firstPic(i + 1), [a + 12, b - 2]); } });
}

/* ---- on the buttons ---- */
export const toolIcon = (what: Tool): Pic => ICONS[what === 'fire' || isRun(what) ? `homes/plan-${what}` : `homes/mark-${what}`];
export const planIcon = (what: 'away' | 'keep' | 'first'): Pic => ICONS[`homes/plan-${what}`];

/* What is drawn over many cells: roads, flat on the ground in pictures of 8 cells by 8, and fences, a picture for each piece of a row, that stand among the people. Both are drawn from the whole net of cells, so that every line goes on in the next. */
import { PAL, diamond, mix, poly, rect, shade, type Ctx } from '../../../art.ts';
import { CH, CW, cellPx } from '../../page/ground.ts';
import type { Pic, Stamp } from '../../page/types.ts';
import { away, grain, runs, type Seg } from '../../page/way.ts';
import { HIGH, WIDE, type Cell } from '../../types.ts';

/** Green where it fits, red where it does not: a picture of something that is only drawn on the plan. */
export const TINT = { ok: '#2fae74', no: '#d8412f' } as const; export type Tint = keyof typeof TINT;
/** The same picture in one of the two colours: every colour it is painted with is mixed with that one, so its light and dark parts stay. */
export const tinted = (pic: Pic, t: Tint): Pic => ({ ...pic, key: `${pic.key}|${t}`, draw: (c, x, y) => {
  const known = new Map<unknown, unknown>(); const dyed = (col: unknown): unknown => { let k = known.get(col); if (k === undefined) known.set(col, k = typeof col === 'string' && /^#[0-9a-f]{6}$/i.test(col) ? mix(col, TINT[t], 0.52) : col); return k; };
  pic.draw(new Proxy(c, { get: (o, k) => { const q: unknown = Reflect.get(o, k, o); return typeof q === 'function' ? q.bind(o) : q; }, set: (o, k, q) => Reflect.set(o, k, k === 'fillStyle' ? dyed(q) : q, o) }), x, y);
} });

/* ---- roads ---- */
/** What a road is on one cell: earth, pebbles; marked to be earth, or to get pebbles; earth or pebbles on their way out; and where it was until now. `edge`: a pale line round it and nothing else, for the plan. */
export type Way = 'earth' | 'stone' | 'mark' | 'mark-stone' | 'earth-off' | 'stone-off' | 'gone' | 'edge';
const WAYS: readonly Way[] = ['earth', 'stone', 'mark', 'mark-stone', 'earth-off', 'stone-off', 'gone', 'edge'];
const PATCH = 8; const N = PATCH + 4; // cells along a side of one picture, and with two more all round, which bend the line at its edge
const R = 0.6; // cells from its middle to its edge
const EARTH = { rim: mix(PAL.grassEdge, PAL.dirt, 0.45), edge: PAL.dirtEdge, body: PAL.dirt, pale: PAL.dirtPale } as const;
const BED = { rim: mix(PAL.grassEdge, '#8d8476', 0.55), edge: '#857a6c', body: '#978b7b' } as const; const COBBLES = ['#cec7ba', '#dcd6ca', '#b7b0a6', '#c8bdaa', '#bcbcc0'] as const;
const CHALK = '#fdf8ee';
type Far = (X: number, Y: number) => number;
/** The middle line of all cells that count, a little uneven, its corners cut: steps of one cell along and one down come out as a straight slant. */
function middle(is: (u: number, v: number) => boolean, any: (u: number, v: number) => boolean, pu: number, pv: number): Seg[][] {
  const at = (u: number, v: number): [number, number] => {
    const e = any(u + 1, v), w = any(u - 1, v), s = any(u, v + 1), n = any(u, v - 1); const bend = e !== w && s !== n; const k = pu + u, q = pv + v;
    return [u + 0.5 + (bend ? (e ? 0.25 : -0.25) : 0) + (grain(k, q, 31) - 0.5) * 0.18, v + 0.5 + (bend ? (s ? 0.25 : -0.25) : 0) + (grain(k, q, 32) - 0.5) * 0.22];
  };
  const near: Seg[][] = Array.from({ length: N * N }, () => []); const put = (u: number, v: number, g: Seg): void => { for (let b = Math.max(0, v - 1); b <= Math.min(N - 1, v + 2); b++) for (let a = Math.max(0, u - 1); a <= Math.min(N - 1, u + 2); a++) near[b * N + a].push(g); };
  for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) if (is(u, v)) { const [x, y] = at(u, v); let alone = true; for (const [a, b] of [[1, 0], [0, 1]] as const) if (is(u + a, v + b)) { const [x1, y1] = at(u + a, v + b); put(u, v, [x, y, x1, y1]); alone = false; } if (alone) put(u, v, [x, y, x, y]); }
  return near;
}
const earth = (d: number, X: number, Y: number): string | null => { const g = grain(X, Y); const e = d + (grain(X >> 2, Y >> 1, 3) - 0.5) * 0.09 + (grain(X >> 4, Y >> 2, 4) - 0.5) * 0.12; if (e > R + 0.13) return null; if (e > R + 0.05) return EARTH.rim; if (e > R - 0.07) return EARTH.edge; if (g > 0.994) return PAL.stoneLight; if (grain(X >> 1, Y, 1) > 0.972) return EARTH.edge; return e < 0.22 + grain(X >> 3, Y >> 1, 5) * 0.14 ? EARTH.pale : EARTH.body; };
/** Pebbles side by side, one in each square of a net that lies over the whole land, on a dark bed. */
function cobbles(c: Ctx, x: number, y: number, w: number, h: number, X0: number, Y0: number, far: Far, some = 1): void {
  for (let v = Math.floor(Y0 / 4) - 1; v <= Math.floor((Y0 + h) / 4) + 1; v++) for (let u = Math.floor(X0 / 6) - 1; u <= Math.floor((X0 + w) / 6) + 1; u++) {
    if (some < 1 && grain(u, v, 44) > some) continue; const X = u * 6 + (v & 1 ? 3 : 0) + Math.floor(grain(u, v, 41) * 2), Y = v * 4 + Math.floor(grain(u, v, 42) * 2); const d = far(X + 2, Y + 1); if (d > R + 0.1 || (d > R - 0.04 && grain(u, v, 43) < 0.4)) continue; // a few of them lie loose in the grass
    const col = COBBLES[Math.floor(grain(u, v, 45) * COBBLES.length)]; const n = 4 + Math.floor(grain(u, v, 46) * 2); const px = x + X - X0, py = y + Y - Y0;
    rect(c, px, py + 1, n, 2, shade(col, -0.24)); rect(c, px + 1, py + 3, n - 2, 1, '#6f6458'); rect(c, px + 1, py, n - 2, 1, col); rect(c, px, py + 1, n - 1, 1, col); rect(c, px + 1, py, n - 3, 1, shade(col, 0.45));
  }
}
/** The way in one square of 8 cells by 8. `of`: what it is on a cell of the land. */
export function wayPic(pu: number, pv: number, of: (u: number, v: number) => Way | undefined): Pic {
  const on: number[] = []; let key = ''; let nib = 0; for (let i = 0; i < N * N; i++) { const k = of(pu - 2 + (i % N), pv - 2 + Math.floor(i / N)); on[i] = k ? WAYS.indexOf(k) + 1 : 0; nib = nib * 16 + on[i]; if (i % 4 === 3) { key += `${nib.toString(36)}.`; nib = 0; } }
  const w = PATCH * CW, h = PATCH * CH; return { key: `homes/way|${pu},${pv}|${key}`, w, h, ax: 0, ay: 0, draw: (c, x, y) => {
    const X0 = pu * CW, Y0 = pv * CH; const has = (...l: Way[]): Far | null => { const n = l.map((k) => WAYS.indexOf(k) + 1); if (!on.some((k) => n.includes(k))) return null; const at = (u: number, v: number): number => (u >= 0 && v >= 0 && u < N && v < N ? on[v * N + u] : 0); const near = middle((u, v) => n.includes(at(u, v)), (u, v) => at(u, v) > 0 && at(u, v) !== WAYS.indexOf('gone') + 1, pu - 2, pv - 2); return (X, Y) => { const u = (X - X0 + 0.5) / CW + 2, v = (Y - Y0 + 0.5) / CH + 2; const l1 = near[Math.floor(v) * N + Math.floor(u)]; return l1?.length ? away(l1, u, v) : 9; }; };
    const cellOf = (X: number, Y: number): Way | undefined => WAYS[on[(Math.floor((Y - Y0) / CH) + 2) * N + Math.floor((X - X0) / CW) + 2] - 1];
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); const paint = (far: Far, col: (d: number, X: number, Y: number) => string | null): void => runs(c, x, y, w, h, (i, j) => { const d = far(X0 + i, Y0 + j); return d < 9 ? col(d, X0 + i, Y0 + j) : null; });
    const edge = has('edge'); if (edge) paint(edge, (d) => (d < R + 0.1 && d > R - 0.06 ? CHALK : null));
    const gone = has('gone'); if (gone) paint(gone, (d, X, Y) => (d < R && grain(X >> 1, Y, 51) > 0.8 ? (grain(X, Y, 52) > 0.5 ? EARTH.rim : EARTH.edge) : null));
    const laid = has('earth', 'stone', 'mark-stone', 'earth-off', 'stone-off'); if (laid) paint(laid, earth);
    const stone = has('stone', 'stone-off'); if (stone) { paint(stone, (d, X, Y) => { const e = d + (grain(X >> 2, Y >> 1, 3) - 0.5) * 0.12; return e > R + 0.08 ? null : e > R ? BED.rim : e > R - 0.08 ? BED.edge : BED.body; }); cobbles(c, x, y, w, h, X0, Y0, stone); }
    const off = has('earth-off', 'stone-off'); if (off) paint(off, (d, X, Y) => (d < R - 0.1 && cellOf(X, Y)?.endsWith('-off') && (((X + Y * 2) % 12) + 12) % 12 < 3 && grain(X >> 2, Y >> 1, 53) > 0.25 ? '#7d5a3f' : null)); // dug up in furrows
    const mark = has('mark', 'mark-stone'); if (mark) { const other = has('earth', 'stone', 'earth-off', 'stone-off'); const over = has('mark-stone');
      paint(mark, (d, X, Y) => { if (d > R + 0.04 || (other && other(X, Y) < R + 0.04 && !cellOf(X, Y)?.startsWith('mark'))) return null; if (d > R - 0.09) return (((X + Y * 2) % 9) + 9) % 9 < 5 ? CHALK : null; return over && over(X, Y) <= d ? null : (X + Y) & 1 ? 'rgba(214,172,125,0.6)' : 'rgba(253,248,238,0.22)'; }); if (over) cobbles(c, x, y, w, h, X0, Y0, (X, Y) => (cellOf(X, Y) === 'mark-stone' && over(X, Y) < R - 0.12 ? 0 : 9), 0.16);
    }
    c.restore();
  } };
}
/** All roads of a land, each picture named by what it shows, so that one is drawn again only when a cell of it is new. */
export function wayStamps(cells: ReadonlyMap<Cell, Way>): Stamp[] {
  const at = new Set<number>(); for (const c of cells.keys()) for (const du of [-1, 1]) for (const dv of [-1, 1]) at.add(Math.floor((Math.floor(c / WIDE) + dv) / PATCH) * 64 + Math.floor(((c % WIDE) + du) / PATCH));
  const of = (u: number, v: number): Way | undefined => (u >= 0 && v >= 0 && u < WIDE && v < HIGH ? cells.get(v * WIDE + u) : undefined);
  return [...at].sort((a, b) => a - b).map((k) => { const pu = (k % 64) * PATCH, pv = Math.floor(k / 64) * PATCH; const [x, y] = cellPx(pv * WIDE + pu); return { pic: wayPic(pu, pv, of), x: x - CW / 2, y: y - CH / 2 }; });
}

/* ---- fences ---- */
/** What a fence is on one cell: there, only marked, on its way out, or taken out until now. */
export type Pale = 'up' | 'mark' | 'off' | 'gone';
export interface FenceCell { is: Pale; gate?: boolean; turn?: 1 | 2 } // turn: which way a gate stands, where a road goes through it: 1 across the screen, 2 up and down it
const BARK = '#7a5237'; const STICK = '#a9794a'; const PEEL = '#cfa06a'; const BUTT = '#efd6a6'; const NEW = '#d8b06f'; const STRING = '#fdf8ee';
const line = (c: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, h: number, col: string): void => { const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) rect(c, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, h, col); };
/** A pole laid from post to post. */
const pole = (c: Ctx, x0: number, y0: number, x1: number, y1: number): void => { line(c, x0, y0 + 1, x1, y1 + 1, 1, 2, BARK); line(c, x0, y0, x1, y1, 1, 2, STICK); line(c, x0, y0, x1, y1, 1, 1, PEEL); };
/** The same seen along it: the upper one on this side of the posts, the lower one on the other, or one would hide the other. */
const along = (c: Ctx, x: number, y0: number, y1: number, hs: readonly number[]): void => { const n = y1 - y0; for (const h of hs) if (h === hs[0]) { rect(c, x - 3, y0 - h, 1, n, PEEL); rect(c, x - 2, y0 - h, 1, n, BARK); } else { rect(c, x + 2, y0 - h, 1, n, STICK); rect(c, x + 3, y0 - h, 1, n, '#5f3f2c'); } };
function post(c: Ctx, x: number, y: number, h: number, w = 3, col: string = STICK): void { rect(c, x - (w >> 1), y - h, w, h + 1, col); rect(c, x - (w >> 1), y - h, 1, h + 1, PEEL); rect(c, x - (w >> 1) + w - 1, y - h, 1, h + 1, BARK); rect(c, x - (w >> 1), y - h - 1, w, 1, BUTT); }
/** One cell of a fence as it is drawn: what goes on from it to each side, and whether it has a post. */
interface Bit { is: Pale; gate: 0 | 1 | 2; l: boolean; r: boolean; up: boolean; down: boolean; odd: number; bare: boolean } // gate: 1 across the screen, 2 up and down it. bare: only the poles, and no post
const nameOf = (b: Bit): string => `${b.is[0]}${b.gate}${Number(b.l)}${Number(b.r)}${Number(b.up)}${Number(b.down)}${b.odd}${b.bare ? 'b' : ''}`;
/** Its poles and its post, or its peg and string. */
function drawBit(c: Ctx, x: number, y: number, b: Bit): void {
  if (b.is === 'gone') { poly(c, diamond(x, y, 8), PAL.tillDark); rect(c, x - 1, y, 2, 1, '#5f463b'); rect(c, x + 3, y + 1, 2, 1, PAL.till); return; }
  if (b.is === 'mark') { // a peg on each cell, and a string from one to the next
    const s = (x1: number, y1: number): void => line(c, x, y - 5, x1, y1 - 5, 1, 1, STRING); if (b.up) s(x, y - 4); if (b.l) s(x - 8, y); if (b.r) s(x + 7, y); if (b.down) s(x, y + 4);
    if (b.gate) { for (const [dx, dy] of b.gate === 1 ? [[-6, 0], [6, 0]] : [[-2, -3], [2, 4]]) { rect(c, x + dx - 1, y + dy - 11, 2, 12, STICK); rect(c, x + dx - 1, y + dy - 11, 1, 12, BUTT); rect(c, x + dx - 1, y + dy - 12, 5, 3, NEW); } return; }
    rect(c, x - 2, y + 1, 5, 1, PAL.shadow); rect(c, x - 1, y - 7, 2, 8, STICK); rect(c, x - 1, y - 7, 1, 8, PEEL); rect(c, x - 1, y - 8, 2, 2, BUTT); return;
  }
  const off = b.is === 'off'; const links = Number(b.l) + Number(b.r) + Number(b.up) + Number(b.down); const end = links < 2; const rails = off ? [4] : [10, 5];
  const y0 = y - (b.up ? 4 : 0), y1 = y + (b.down ? 4 : 0); if (y1 > y0) rect(c, x + 3, y0 + 1, 3, y1 - y0, PAL.shadow); if (b.up) along(c, x, y0, y, rails); if (b.bare) return along(c, x, y, y1, rails);
  rect(c, x - (b.l ? 8 : 1), y + 1, (b.l ? 8 : 1) + (b.r ? 8 : 1), 2, PAL.shadow); poly(c, diamond(x + 2, y + 1, 12), PAL.shadow); const sag = b.odd && !off ? 1 : 0;
  if (b.gate !== 1) { if (b.l) for (const h of rails) pole(c, x - 8, y - h, x, y - h - sag); if (b.r) for (const h of rails) pole(c, x, y - h - sag, x + 7, y - h + (off ? 3 : 0)); }
  if (!b.gate) { if (end && !off) { const away1 = b.r ? -1 : 1; line(c, x + away1 * 7, y, x, y - 9, 2, 2, BARK); line(c, x + away1 * 7, y - 1, x, y - 10, 1, 1, PEEL); } const h = (end ? 16 : 13) + b.odd - (off ? 2 : 0); post(c, x, y, h, end ? 4 : 3); if (end && !off) { rect(c, x - 2, y - 12, 4, 2, BUTT); } else if (!off && (b.l || b.r)) for (const r of rails) rect(c, x - 1, y - r, 3, 1, BUTT); /* where the poles are tied on */ }
  if (b.down) along(c, x, y, y1, rails);
}
/** The leaf between two tall posts, shut or swung open for somebody who goes through. */
function drawGate(c: Ctx, x: number, y: number, across: boolean, open: boolean): void {
  const tall = (px: number, py: number): void => { poly(c, diamond(px + 2, py + 1, 12), PAL.shadow); post(c, px, py, 21, 4, '#94653f'); rect(c, px - 3, py - 23, 6, 2, BUTT); rect(c, px - 3, py - 21, 6, 1, BARK); };
  /* boards from one post to the other, a slat over them from corner to corner */
  const leaf = (x0: number, y0: number, x1: number, y1: number): void => { const n = Math.max(1, Math.abs(x1 - x0)); for (let i = 0; i <= n; i++) { const px = x0 + Math.sign(x1 - x0) * i, py = Math.round(y0 + ((y1 - y0) * i) / n); const gap = i % 4 === 3; rect(c, px, py - 14, 1, 13, gap ? BARK : NEW); if (!gap) rect(c, px, py - 14, 1, 1, BUTT); for (const h of [12, 4]) rect(c, px, py - h, 1, 2, '#94653f'); const k = Math.round((i / n) * 6); rect(c, px, py - 5 - k, 1, 2, '#94653f'); } };
  if (across) { tall(x - 7, y); if (open) leaf(x - 5, y, x - 1, y - 7); else leaf(x - 5, y, x + 4, y); tall(x + 7, y); return; }
  tall(x - 7, y - 4); if (open) leaf(x + 9, y + 4, x + 18, y + 1); else leaf(x - 5, y - 3, x + 5, y + 4); tall(x + 7, y + 4);
}
/** A piece of a fence: cells of one row that look alike, from the left. */
const rowPic = (l: readonly Bit[]): Pic => ({ key: `homes/pale|${l.map(nameOf).join()}`, w: l.length * CW + 32, h: 48, ax: 24, ay: 32, draw: (c, x, y) => l.forEach((b, i) => drawBit(c, x + i * CW, y, b)) });
const gatePic = (b: Bit, open: boolean): Pic => ({ key: `homes/gate|${nameOf(b)}|${open ? 1 : 0}`, w: 56, h: 56, ax: 28, ay: 36, draw: (c, x, y) => { if (b.gate === 1 || b.is === 'mark') drawBit(c, x, y, b); if (b.is !== 'mark') drawGate(c, x, y, b.gate === 1, open); } });
/** A piece of a fence on its spot. `open`: its gate while somebody goes through it. */
export interface FenceStamp extends Stamp { open?: Stamp; cell?: Cell }
/** Some cells of a fence as pictures, joined to all others there are. */
export function fenceStamps(cells: readonly Cell[], all: ReadonlyMap<Cell, FenceCell>): FenceStamp[] {
  const whole = (c: Cell): boolean => { const k = all.get(c); return !!k && k.is !== 'gone'; }; const joins = (a: Cell, b: Cell): boolean => whole(a) && whole(b) && (all.get(a)!.is === 'mark') === (all.get(b)!.is === 'mark'); // string goes to pegs, and poles to posts
  const side = (c: Cell, d: 1 | -1): boolean => { const u = (c % WIDE) + d; return u >= 0 && u < WIDE && joins(c, c + d); }; const straight = (c: Cell): boolean => !all.get(c)?.gate && !side(c, 1) && !side(c, -1) && joins(c, c - WIDE) && joins(c, c + WIDE); const bare = (c: Cell): boolean => straight(c) && (Math.floor(c / WIDE) & 1) === 1 && straight(c - WIDE) && straight(c + WIDE); // up and down the screen the cells are half as far apart, and every second one has a post
  const bit = (c: Cell): Bit => { const k = all.get(c)!; const l = side(c, -1), r = side(c, 1), up = joins(c, c - WIDE), down = joins(c, c + WIDE); return { is: k.is, gate: k.gate && k.is !== 'gone' ? k.turn ?? (l || r || !(up || down) ? 1 : 2) : 0, l, r, up, down, odd: (c % WIDE) & 1, bare: bare(c) }; };
  const out: FenceStamp[] = []; let row: Bit[] = []; let from = -1; const end = (): void => { if (row.length) { const [x, y] = cellPx(from); out.push({ pic: rowPic(row), x, y }); } row = []; };
  let last = -9; for (const c of [...cells].sort((a, b) => a - b)) { if (!all.has(c)) continue; const b = bit(c); if (b.gate) { end(); const [x, y] = cellPx(c); const at = { x, y, ...(b.gate === 2 && b.is !== 'mark' ? { foot: y + 9 } : {}) }; out.push({ pic: gatePic(b, false), ...at, cell: c, ...(b.is === 'mark' ? {} : { open: { pic: gatePic(b, true), ...at } }) }); /* one that stands up and down the screen goes before the post below it */ last = -9; continue; } if (c !== last + 1 || !side(c, -1)) { end(); from = c; } row.push(b); last = c; } end(); return out;
}

/* ---- taken down ---- */
/** Two boards nailed crosswise on a peg, painted red: this is not to stay. */
export const crossPic = (): Pic => ({ key: 'homes/cross|1', w: 32, h: 40, ax: 16, ay: 32, draw: (c, x, y) => {
  poly(c, diamond(x + 1, y, 14), PAL.shadow); rect(c, x - 1, y - 12, 3, 13, PAL.wood); rect(c, x - 1, y - 12, 1, 13, PAL.woodLight); rect(c, x + 1, y - 12, 1, 13, PAL.woodDark);
  for (const way of [1, -1]) for (let i = -7; i <= 6; i++) { const py = y - 18 + way * i; rect(c, x + i, py - 1, 2, 4, '#7d1f2b'); rect(c, x + i, py - 1, 2, 3, '#d8412f'); rect(c, x + i, py - 1, 2, 1, '#f39a86'); }
} });
/** Ropes from the top of it to pegs on both sides, and the red cross before it. `half`: how far out the pegs are, `high` where the ropes are tied. */
export const ropesPic = (half: number, high: number): Pic => ({ key: `homes/ropes|${half}|${high}`, w: half * 2 + 40, h: high + 40, ax: half + 20, ay: high + 12, draw: (c, x, y) => {
  for (const way of [-1, 1]) { const px = x + way * half; line(c, x + way * 2, y - high, px, y - 2, 1, 2, '#7a6134'); line(c, x + way * 2, y - high, px, y - 3, 1, 1, '#f1dca6'); rect(c, px - 1, y - 6, 3, 8, PAL.woodDark); rect(c, px - 1, y - 6, 1, 8, PAL.woodLight); rect(c, px - 2, y - 4, 5, 1, '#f1dca6'); }
  rect(c, x - 3, y - high - 1, 6, 3, '#f1dca6'); rect(c, x - 3, y - high + 1, 6, 1, '#7a6134'); crossPic().draw(c, x, y + 13);
} });
/** Stones that were brought, or came out. */
export const stonesPic = (n: number): Pic => ({ key: `homes/stones|${Math.min(6, n)}`, w: 32, h: 24, ax: 16, ay: 16, draw: (c, x, y) => { poly(c, diamond(x, y, 24), PAL.shadow); [[-7, 0], [1, 1], [-3, -3], [5, -2], [-1, 4], [-1, -7]].slice(0, Math.min(6, n)).forEach(([dx, dy], i) => { const col = COBBLES[i % 5]; rect(c, x + dx - 1, y + dy - 3, 8, 5, shade(col, -0.28)); rect(c, x + dx, y + dy - 4, 6, 5, col); rect(c, x + dx - 1, y + dy - 3, 6, 3, col); rect(c, x + dx, y + dy - 4, 4, 1, shade(col, 0.5)); }); } });
/** The cell where a line cannot go on. */
export const badPic = (): Pic => ({ key: 'homes/bad|1', w: 32, h: 20, ax: 16, ay: 10, draw: (c, x, y) => { poly(c, diamond(x, y, 28), 'rgba(163,47,40,0.45)'); for (const way of [1, -1]) for (let i = -7; i <= 6; i++) { const py = y + Math.round((way * i) / 2); rect(c, x + i, py - 1, 3, 3, '#7d1f2b'); rect(c, x + i, py - 1, 3, 2, '#fdf8ee'); } } });

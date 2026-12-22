/* What the river's part draws of its own: timber that somebody left, a tree that lies across, brown water, what the water does round whatever is in it, and a load it took. Every picture stands on its anchor. */
import { PAL, mix, mulberry32, poly, rect, shade, type Ctx, type Pt } from '../../../art.ts';
import { drawBeam, type PersonState } from '../../../art-people.ts';
import { raftSpot } from '../../../art-first.ts';
import { drawFloatingLoad, drawWithies, type FloatingLoad } from '../../../art-river.ts';
import { strip } from '../../../scene.ts';
import { isoX, isoY, type Vec2 } from '../../../types.ts';

const TAU = Math.PI * 2;
/** A flat ring of broken foam. `turn` moves the gaps. */
export function ring(c: Ctx, x: number, y: number, r: number, turn: number, col: string = PAL.waterFoam, open = 0.3): void {
  const n = Math.max(10, Math.round(r * 5)); for (let i = 0; i < n; i++) { const k = i / n; if ((k * 5 + turn) % 1 < open) continue; rect(c, x + Math.cos(k * TAU) * r, y + Math.sin(k * TAU) * r * 0.5, 2, 1, col); }
}

/* ---- timber somebody left ---- */
/** Squared beams on two bearers between stakes, up to eight, their pale ends to the left; a bundle of withies on top. The moss says how long it has lain. */
export function drawStack(c: Ctx, x: number, y: number, beams: number, withies: boolean): void {
  poly(c, [[x - 24, y - 6], [x + 19, y - 8], [x + 28, y], [x + 20, y + 5], [x - 23, y + 4]], PAL.shadow); const at: Pt[] = [];
  for (let row = 0; row < 3; row++) for (let deep = row === 2 ? 1 : 2; deep >= 0; deep--) at.push([deep * 5 + (row === 2 ? 2 : 0), -row * 6 - deep * 4 - (row === 2 ? 1 : 0)]);
  const order = [2, 1, 0, 5, 4, 3, 7, 6]; const put = new Set(order.slice(0, beams)); // the front ones go last: what is left always leans on the back
  for (const s of [-13, 12]) { rect(c, x + s, y - 3, 5, 5, shade(PAL.woodDark, -0.25)); rect(c, x + s + 12, y - 11, 3, 5, shade(PAL.woodDark, -0.3)); }
  for (const s of [-15, 17]) { rect(c, x + s + 12, y - 31, 3, 20, PAL.woodDark); rect(c, x + s + 12, y - 31, 1, 20, PAL.wood); rect(c, x + s + 12, y - 32, 3, 1, PAL.woodLight); }
  at.forEach(([dx, dy], i) => {
    if (![...put].some((q) => q === i)) return; const lx = x - 20 + dx + ((i * 5) % 3), ly = y - 8 + dy; const tone = shade(PAL.wood, i % 2 ? 0.06 : -0.06); const long = 36 + ((i * 7) % 5);
    rect(c, lx, ly, long, 6, tone); rect(c, lx, ly, long, 2, shade(tone, 0.3)); rect(c, lx, ly + 5, long, 1, shade(tone, -0.38)); rect(c, lx + 12, ly + 3, 9, 1, shade(tone, -0.16)); rect(c, lx + 26, ly + 3, 5, 1, shade(tone, -0.16));
    rect(c, lx - 4, ly, 5, 6, '#f6e0b4'); rect(c, lx - 4, ly + 5, 5, 1, '#c79a64'); rect(c, lx - 3, ly + 2, 3, 2, '#d8b071');
  });
  for (const s of [-15, 17]) { const h = beams > 3 ? 22 : 13; rect(c, x + s, y - h, 3, h + 2, PAL.woodDark); rect(c, x + s, y - h, 1, h + 2, PAL.wood); rect(c, x + s, y - h - 1, 3, 1, PAL.woodLight); }
  const top = beams > 6 ? 21 : beams > 3 ? 14 : beams ? 8 : 0; if (beams > 1) { rect(c, x + 2, y - top - 6, 8, 2, PAL.moss); rect(c, x + 4, y - top - 4, 2, 2, shade(PAL.moss, -0.2)); }
  if (withies) drawWithies(c, x + (beams ? 3 : 0), y - (beams ? top + 4 : 0), { pose: 'lying' });
  for (const [dx, h] of [[-23, 5], [-21, 7], [-5, 4], [20, 6], [22, 4], [6, 3]]) rect(c, x + dx, y + 3 - h, 1, h, PAL.leafDark);
}

/* ---- a tree across ---- */
const BARK = [PAL.wood, PAL.woodDark, PAL.wood, PAL.woodDark, '#efe9dc', PAL.wood, PAL.woodDark] as const;
const CROWN: readonly (readonly [string, string, string])[] = [[PAL.leafDark, PAL.leaf[1], PAL.leaf[2]], ['#1f5a4c', '#2f7a63', '#4a9a7c'], ['#cf7f9f', PAL.blossom, '#ffd3e0'], [PAL.leafAut[2], PAL.leafAut[1], PAL.leafAut[0]], [PAL.leaf[3], PAL.leaf[0], '#9be0c4'], ['#5d9a5f', '#7ab673', '#a2d08f'], ['#1c4f47', '#2a6b5b', '#418a72']];
/** The trunk from one bank to the other, `(bx, by)` where its head came down. Whoever crosses walks 9 above the line. `leaves` from 1, today, to 0. */
export function drawLog(c: Ctx, ax: number, ay: number, bx: number, by: number, kind: number, leaves: number): void {
  const dx = bx - ax, dy = by - ay; const len = Math.hypot(dx, dy) || 1; const ux = dx / len, uy = dy / len; const s = dx >= 0 ? 1 : -1; const bark: string = BARK[kind]; const dark = shade(bark, -0.36); const fir = kind === 1 || kind === 6; const at = (d: number, side: number, up: number): Pt => [ax + ux * d - uy * side, ay + uy * d + ux * side * 0.7 - up];
  poly(c, [[ax, ay], [bx, by], [bx, by + 4], [ax, ay + 5]], PAL.shadow); const [low, mid, lit] = CROWN[kind]; const bough = (d: number, side: number, up: number, th: number): void => { const p = at(d, 0, 5), q = at(d + 11, side, up); drawBeam(c, q[0], q[1], p[0], p[1], th, bark, bark); };
  bough(len - 10, -13, 8, 3); bough(len - 2, 13, 3, 3); bough(len + 2, -9, 9, 2);
  if (leaves > 0) { // what lies on the ground beyond, and behind the trunk
    const blob = (x: number, y: number, r: number, col: string): void => { for (let q = -r; q <= r; q++) { const w = Math.sqrt(r * r - q * q) * 1.35; rect(c, x - w, y + q * 0.62, w * 2, 1, col); } };
    if (fir) for (let i = 0; i < Math.round(9 * leaves); i++) { const d = len - 6 + i * 4.2; const r = 11 - i * 1.05; for (const side of [-1, 1]) { const p = at(d, side * r * 0.75, 4); blob(p[0], p[1], Math.max(2, Math.round(r * 0.55)), side < 0 ? mid : low); } const p = at(d + 1, -r * 0.3, 7); blob(p[0], p[1], Math.max(1, Math.round(r * 0.42)), i % 2 ? mid : lit); }
    else [[4, 10, 8], [16, 9, 9], [27, 5, 7], [2, -11, 8], [14, -11, 9], [24, -4, 9]].slice(0, Math.round(6 * leaves)).forEach(([d, side, r], i) => { const p = at(len + d - 4, side, 5); blob(p[0], p[1] + 2, r, low); blob(p[0], p[1], r - 1, i % 2 ? mid : shade(mid, -0.08)); blob(p[0] - 2, p[1] - 2, Math.round(r * 0.5), lit); });
  }
  const p0 = at(0, 0, 5), p1 = at(len + (fir ? 12 : 4), 0, 5); drawBeam(c, p0[0], p0[1], p1[0], p1[1], 9, bark, '#ffe9bd');
  const flat = Math.abs(dx) >= Math.abs(dy); if (flat) { rect(c, p0[0] - (s < 0 ? 1 : 1), p0[1] - 4, 3, 9, '#ffe9bd'); rect(c, p0[0], p0[1] - 2, 1, 5, '#d2a566'); } else { const y0 = p0[1] - (uy < 0 ? 1 : 2); rect(c, p0[0] - 4, y0, 9, 3, '#ffe9bd'); rect(c, p0[0] - 3, y0 + 3, 7, 1, '#ffe9bd'); rect(c, p0[0] - 2, y0 + 1, 5, 1, '#d2a566'); }
  if (kind === 4) for (let d = 7; d < len; d += 8) { const p = at(d, 0, 6); if (flat) rect(c, p[0], p[1] - 2, 1, 4, PAL.ink); else rect(c, p[0] - 2, p[1], 4, 1, PAL.ink); }
  for (const [k, side] of [[0.24, -1], [0.44, 1], [0.7, -1]]) { const p = at(len * k, 0, 9); rect(c, p[0] + side * 2, p[1] - 3, 2, 4, dark); rect(c, p[0] + side * 2, p[1] - 4, 2, 1, '#ffe9bd'); }
}
/** Where the tree has just struck: water up, leaves and dust off both banks. `k` 0 to 1. The anchor is the middle of the water; `ux`, `uy` go along the trunk to a bank, on the screen. */
export function drawImpact(c: Ctx, x: number, y: number, ux: number, uy: number, k: number): void {
  const rng = mulberry32(77); const left = 1 - k; const l = Math.hypot(ux, uy) || 1; const sx = -uy / l, sy = ux / l;
  for (let i = 0; i < 26; i++) { const a = rng() * 1.7 - 0.85, side = rng() < 0.5 ? -1 : 1; const go = 0.5 + rng() * 0.8; const px = x + ux * a * 0.6 + sx * side * k * 26 * go, py = y + uy * a * 0.6 + sy * side * k * 13 * go - Math.sin(Math.min(1, k * 1.25) * Math.PI) * 30 * go; const r = k < 0.75 ? 1 + Math.round(rng() * 2) : 1; if (k < 0.92) rect(c, px, py, r, r + (k < 0.4 ? 1 : 0), i % 3 ? '#ffffff' : PAL.waterFoam); }
  for (const r of [10 + k * 18, 4 + k * 18]) { ring(c, x, y + 2, r, 0.2, k < 0.6 ? '#ffffff' : PAL.waterFoam, 0.25 + k * 0.5); }
  for (const e of [-1, 1.05]) for (let i = 0; i < 7; i++) { const a = rng() * TAU; const d = 4 + k * (12 + rng() * 9); const r = Math.max(1, Math.round((2 + rng() * 1.6) * left + 0.5)); if (k < 0.85) rect(c, x + ux * e + Math.cos(a) * d - r, y + uy * e + Math.sin(a) * d * 0.5 - k * 7 - r, r * 2, r * 2 - 1, i % 2 ? '#e9d9b8' : '#cdb38a'); }
}
/** Chips round the foot of a tree that is being cut, more the further it is. */
export function drawChips(c: Ctx, x: number, y: number, n: number): void { const rng = mulberry32(5); for (let i = 0; i < 4 + n * 6; i++) { const a = rng() * TAU, d = 6 + rng() * 9; rect(c, x + Math.cos(a) * d, y + 1 + Math.sin(a) * d * 0.5, i % 3 ? 2 : 3, 1, i % 2 ? '#ffe9bd' : '#e2b878'); } }

/* ---- brown water ---- */
export const BROWN = { silt: '#a5895f', deep: '#735637', mid: '#8d6c45', pale: '#a5835a', foam: '#ead9b4', white: '#fff6de' } as const;
const MURK: readonly string[] = [BROWN.mid, BROWN.deep, BROWN.pale];
/** Whatever is drawn through this has brown water where it had blue. `high` 1 is halfway. */
export function murky(c: Ctx, high: 0 | 1 | 2): Ctx {
  if (!high) return c; const seen = new Map<string, string>([[PAL.waterFoam, high === 2 ? BROWN.foam : mix(PAL.waterFoam, BROWN.foam, 0.5)], [mix(PAL.waterLight, PAL.sand, 0.45), mix(BROWN.silt, PAL.sand, high === 2 ? 0.2 : 0.6)]]);
  const turn = (col: string): string => { if (col[0] !== '#') return col; let out = seen.get(col); if (!out) { const [r, g, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)); out = b > r + 18 && b >= g ? mix(col, MURK[r < 85 ? 1 : r < 125 ? 0 : 2], high === 2 ? 1 : 0.5) : col; seen.set(col, out); } return out; };
  return { set fillStyle(col: string) { c.fillStyle = turn(col); }, get globalAlpha() { return c.globalAlpha; }, set globalAlpha(k: number) { c.globalAlpha = k; }, fillRect: (x: number, y: number, w: number, h: number) => c.fillRect(x, y, w, h) } as unknown as Ctx;
}
/** One frame of the river running high, wherever the canvas has its (0, 0) in the world. `rough` 0.5 is the evening before. */
export function drawBrown(c: Ctx, river: Vec2[], hw: number, phase: number, high: boolean, box: readonly [number, number, number, number]): void {
  const far = (a: Vec2, b: Vec2): boolean => { const x = [isoX(...a), isoX(...b)], y = [isoY(...a), isoY(...b)]; return Math.max(...x) < box[0] - 60 || Math.min(...x) > box[2] + 60 || Math.max(...y) < box[1] - 40 || Math.min(...y) > box[3] + 40; };
  const band = (w: number, col: string): void => { for (let i = 0; i + 1 < river.length; i++) if (!far(river[i], river[i + 1])) strip(c, [river[i], river[i + 1]], hw * w, col); };
  const tone = (brown: string, blue: string): string => (high ? brown : mix(blue, brown, 0.5));
  if (high) { band(1.42, BROWN.silt); band(1.28, shade(BROWN.silt, -0.18)); } band(high ? 1.2 : 1, tone(BROWN.deep, PAL.waterDeep)); band(high ? 0.92 : 0.76, tone(BROWN.mid, PAL.water)); band(high ? 0.42 : 0.34, tone(BROWN.pale, PAL.waterLight));
  const rng = mulberry32(911); const LOOP = 3; // tiles the water goes on in one round
  for (let i = 0; i + 1 < river.length; i++) {
    const [a, b] = [river[i], river[i + 1]]; const dx = b[0] - a[0], dy = b[1] - a[1]; const len = Math.hypot(dx, dy) || 1; const tx = dx / len, ty = dy / len; const n = Math.round(len * (high ? 5 : 3));
    for (let k = 0; k < n; k++) {
      const side = (rng() * 2 - 1) * hw * (high ? 1.02 : 0.8), at0 = rng() * len, wide = rng(), pick = rng(); const long = high && pick < 0.07 ? 0.55 : 0.18 + wide * (high ? 0.5 : 0.25); if (far(a, b)) continue; const cell = Math.floor(at0 / LOOP) * LOOP, room = Math.min(LOOP, len - cell); const s = cell + ((((at0 - cell) / LOOP + phase) % 1) * LOOP); if (s - cell > room) continue;
      const p = (q: number): Pt => [isoX(a[0] + tx * q - ty * side, a[1] + ty * q + tx * side), isoY(a[0] + tx * q - ty * side, a[1] + ty * q + tx * side)]; const [x0, y0] = p(s), [x1, y1] = p(s + long);
      if (high && pick < 0.07) { drawBeam(c, x0, y0, x1, y1 + 1, 3, '#4f3a2a', '#d8b888'); rect(c, (x0 + x1) / 2, (y0 + y1) / 2 - 3, 1, 3, '#4f3a2a'); continue; } const col = pick < 0.4 ? tone(BROWN.white, '#ffffff') : pick < 0.8 ? tone(BROWN.foam, PAL.waterFoam) : tone(shade(BROWN.deep, -0.2), PAL.waterDeep); const m = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let q = 0; q <= m; q++) rect(c, x0 + ((x1 - x0) * q) / m, y0 + ((y1 - y0) * q) / m, 1, 1, col);
    }
  }
}

/* ---- a load the river took ---- */
/** Up from where it was torn away: drops, and rings going out. `k` 0 to 1. */
export function drawSplash(c: Ctx, x: number, y: number, k: number): void {
  const rng = mulberry32(31); ring(c, x, y, 5 + k * 17, 0.1, k < 0.5 ? '#ffffff' : PAL.waterFoam, 0.1 + k * 0.6); if (k > 0.2) ring(c, x, y, k * 14, 0.6, PAL.waterFoam, 0.2 + k * 0.5);
  if (k < 0.7) for (let i = 0; i < 18; i++) { const a = rng() * TAU, go = 0.5 + rng() * 0.7; const q = k / 0.7; const r = q < 0.6 ? 2 : 1; rect(c, x + Math.cos(a) * q * 17 * go, y + Math.sin(a) * q * 7 * go - Math.sin(q * Math.PI) * 24 * go, r, r + (q < 0.5 ? 1 : 0), i % 3 ? '#ffffff' : PAL.waterFoam); }
}
/** Something big going round in the current. `turn` 0 to 7 is how far round it is, `dir` 0 to 7 the way it is going on the ground, eighths of a circle. */
export function drawAdrift(c: Ctx, x: number, y: number, load: FloatingLoad, turn: number, dir: number): void {
  const a = (dir / 8) * TAU; const bob = turn % 4 === 1 ? -1 : turn % 4 === 3 ? 1 : 0;
  for (let i = 0; i < 4; i++) { const back = 13 + i * 6 + (turn % 2) * 3; const wide = 4 + i * 3; for (const s of [-1, 1]) rect(c, x - Math.cos(a) * back - Math.sin(a) * wide * s - 2, y - Math.sin(a) * back * 0.5 + Math.cos(a) * wide * s * 0.5, 6 - i, 1, i < 2 ? '#ffffff' : PAL.waterFoam); }
  if (load === 'sack') { drawFloatingLoad(c, x, y + 1, { load, dir: turn % 4 < 2 ? 0.01 : Math.PI, phase: turn / 4 }); ring(c, x, y + 2, 17, turn / 8); return; }
  const r = (turn / 8) * Math.PI + 0.25; const ex = Math.cos(r) * 15, ey = Math.sin(r) * 7; for (let q = -5; q <= 5; q++) { const w = Math.round((Math.abs(ex) + 5) * Math.sqrt(1 - (q / 6) ** 2)); rect(c, x - w, y + q * 0.8 + 1, w * 2, 1, shade(PAL.waterDeep, -0.16)); }
  if (load === 'log') { drawBeam(c, x - ex, y - ey - 2 + bob, x + ex, y + ey - 2 + bob, 8, PAL.wood); rect(c, x + ex * 0.3, y + ey * 0.3 - 9 + bob, 2, 4, PAL.woodDark); }
  else { for (const [o, col] of [[-3, PAL.woodDark], [3, PAL.woodDark], [-1, '#a8432c'], [1, '#d97b35']] as const) drawBeam(c, x - ex + o, y - ey - 2 + bob + o * 0.6, x + ex + o * 0.4, y + ey - 2 + bob + o, 3, col); rect(c, x - 1, y - 6 + bob, 3, 8, '#f7dd9a'); }
  ring(c, x, y + 2, Math.abs(ex) + 5, turn / 8);
}
/** Round somebody standing in it, and a little tail of foam down the river. `dir` as above. */
export function drawWade(c: Ctx, x: number, y: number, deep: boolean, frame: number, dir: number): void {
  const k = frame / 4; ring(c, x, y, (deep ? 9 : 7) + k * 5, k, k < 0.5 ? '#ffffff' : PAL.waterFoam, 0.25 + k * 0.35); const a = (dir / 8) * TAU;
  for (let i = 0; i < (deep ? 4 : 2); i++) { const b = 9 + i * 5 + k * 5; for (const s of [-1, 1]) rect(c, x + Math.cos(a) * b - Math.sin(a) * (3 + i * 1.6) * s - 1, y + Math.sin(a) * b * 0.5 + Math.cos(a) * (3 + i * 1.6) * s * 0.5, 4 - (i >> 1), 1, PAL.waterFoam); }
}
/** Where a raft that is drawn up lies in the water with its bow: small waves against it. `dir` is its heading. */
export function drawLap(c: Ctx, x: number, y: number, dir: number, frame: number): void {
  const at = (a: number, b: number): Pt => [x + (a * Math.cos(dir) - b * Math.sin(dir)) * 16, y + (a * Math.sin(dir) + b * Math.cos(dir)) * 8]; const out = frame % 4 === 3 ? 1 : frame % 4;
  for (let i = -5; i <= 5; i++) { const p = at(1.36 + out * 0.09, i * 0.23); if ((i + frame + 8) % 4) rect(c, p[0] - 1, p[1], 3, 1, i % 2 ? '#ffffff' : PAL.waterFoam); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = at(1.15 - i * 0.3, s * (1.22 + out * 0.08)); if ((i + frame) % 3) rect(c, p[0] - 1, p[1], 3, 1, PAL.waterFoam); }
}
/** What a raft on its way leaves behind it. */
export function drawTrail(c: Ctx, x: number, y: number, frame: number, dir: number): void {
  const a = (dir / 16) * TAU; const k = frame / 4; for (let i = 0; i < 4; i++) { const back = 18 + (i + k) * 4, wide = 9 + (i + k) * 2.6; for (const s of [-1, 1]) rect(c, x - Math.cos(a) * back - Math.sin(a) * wide * s - 3, y - Math.sin(a) * back * 0.5 + Math.cos(a) * wide * s * 0.5, 7 - i, 1, i < 2 ? '#ffffff' : PAL.waterFoam); rect(c, x - Math.cos(a) * (back + 4) - 2, y - Math.sin(a) * (back + 4) * 0.5 + (i % 2 ? 2 : -2), 5 - (i >> 1), 1, PAL.waterFoam); }
}

/* ---- aboard ---- */
export interface Seat { dx: number; dy: number }
/** Places on the deck, as far to the left and to the right as there is room and then one in front, from the furthest up the screen to the nearest. */
export function seats(dir: number, n: number): Seat[] {
  const at = (a: number, b: number): Seat => { const [dx, dy] = raftSpot(dir, a, b); return { dx, dy }; }; if (n < 2) return [at(-0.7, 0)];
  const l = [at(-0.86, -0.75), at(-0.86, 0.75), at(0.86, -0.75), at(0.86, 0.75)].sort((p, q) => p.dx - q.dx); const out = [l[0], l[3]]; if (n > 2) out.push(l[1].dy > l[2].dy ? l[1] : l[2]); return out.sort((p, q) => p.dy - q.dy || p.dx - q.dx);
}
/** With a cart aboard: whoever is in its shafts, so that its wheel stands in the middle of the deck, and whoever poles, in front of it by the stern. */
export const cartSeats = (dir: number): { cart: Seat; pole: Seat } => { const s = Math.cos(dir) >= -0.01 ? 1 : -1; return { cart: { dx: s * 15, dy: -4 }, pole: { dx: -s * 15, dy: 1 } }; };
export type { FloatingLoad, PersonState };

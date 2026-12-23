/* What the boar's part draws of its own: the ground he has turned over, the line he will run along, a hole in a field, a hide on the ground, a bow. The boar, the bushes and the hurdles are in `src/art-beasts.ts`. */
import { PAL, mix, mulberry32, poly, rect, shade, type Ctx } from '../../../art.ts';
import type { PersonState } from '../../../art-people.ts';
import { drawTornGround } from '../../../art-beasts.ts';

const SOIL = { wet: '#7a5540', dry: '#a08a5e', deep: '#5d3f32', lit: '#9a6f52', turf: '#5fa676' } as const;
export const CW = 16; export const CH = 8; // a cell on the screen
/** Ground turned over, cell by cell: `cells` are places from its middle, across and down. `fresh` 0 is grass coming back. The edge is thrown turf, so it can be seen where it ends. */
export function drawGround(c: Ctx, x: number, y: number, cells: readonly (readonly [number, number])[], fresh: number, seed: number): void {
  const old = fresh < 0.5; const has = new Set(cells.map(([u, v]) => `${u},${v}`)); const on = (u: number, v: number): boolean => has.has(`${u},${v}`); const rng = mulberry32((seed * 911 + 5) >>> 0); const tone = mix(SOIL.dry, SOIL.wet, fresh);
  c.save(); if (old) c.globalAlpha *= 0.4;
  for (const [u, v] of cells) {
    const px = x + u * CW - 8; const py = y + v * CH - 4; const l = on(u - 1, v) ? 0 : 1 + Math.floor(rng() * 3); const r = on(u + 1, v) ? 0 : 1 + Math.floor(rng() * 3); const up = on(u, v - 1) ? 0 : 1; const low = on(u, v + 1) ? 0 : 1;
    if (old) { for (let i = 0; i < 7; i++) rect(c, px + Math.floor(rng() * 14), py + Math.floor(rng() * 7), 3 + Math.floor(rng() * 5), 1 + Math.floor(rng() * 2), rng() < 0.25 ? SOIL.deep : tone); continue; } // the grass comes back through
    rect(c, px + l, py + up, CW - l - r, CH - up - low, tone); if (up && !on(u - 1, v - 1)) rect(c, px + l, py + up, 3, 1, PAL.shadowSoft); if (rng() < 0.7) rect(c, px + 2 + Math.floor(rng() * 9), py + 2 + Math.floor(rng() * 4), 4, 1, rng() < 0.5 ? SOIL.deep : SOIL.lit);
  }
  c.restore(); if (!old) cells.forEach(([u, v], i) => { if ((u + 2 * v + 40) % 5 === 0 && on(u - 1, v) && on(u + 1, v)) drawTornGround(c, x + u * CW, y + v * CH, { fresh, w: 34, seed: seed + i }); });
  if (!old) for (const [u, v] of cells) for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!on(u + du, v + dv)) for (let k = 0; k < (du ? 1 : 2); k++) { // a clod, and grass still on it
    const ex = Math.round(x + u * CW + (du ? du * 8 : (rng() - 0.5) * 14)); const ey = Math.round(y + v * CH + (dv ? dv * 4 : (rng() - 0.5) * 6)); rect(c, ex - 2, ey + 1, 6, 1, PAL.shadowSoft); rect(c, ex - 2, ey - 1, 4, 2, SOIL.deep); rect(c, ex - 2, ey - 2, 4, 1, rng() < 0.5 ? SOIL.turf : SOIL.lit);
  }
}
/** Where he will run: strokes on the ground, one to a cell, from his feet on. */
export function drawRunLine(c: Ctx, x: number, y: number, dx: number, dy: number, beat: number): void {
  const l = Math.hypot(dx, dy * 2) || 1; const n = Math.max(1, Math.round(l / 13)); for (let i = 1; i <= n; i++) { const k = i / n; const px = Math.round(x + dx * k); const py = Math.round(y + dy * k); const lit = (i + beat) % 3 === 0; const ux = dx / l; const uy = dy / l; for (let j = -3; j <= 3; j++) rect(c, px + ux * j, py + uy * j, 2, 2, lit ? '#ffe9b8' : '#f0a24e'); }
}
/** A hole rooted in a field: a bowl, and what came out of it on the near side. */
export function drawHole(c: Ctx, x: number, y: number): void {
  drawTornGround(c, x, y + 1, { fresh: 0.9, w: 44, seed: 3 }); poly(c, [[x - 13, y], [x - 6, y - 5], [x + 7, y - 5], [x + 13, y], [x + 6, y + 4], [x - 7, y + 4]], SOIL.deep); poly(c, [[x - 9, y], [x - 4, y - 3], [x + 5, y - 3], [x + 9, y], [x + 4, y + 2], [x - 5, y + 2]], '#2f2023');
  for (const [dx, dy, w] of [[-15, 3, 5], [-8, 6, 6], [2, 6, 5], [10, 4, 6]]) { rect(c, x + dx, y + dy, w, 3, SOIL.lit); rect(c, x + dx, y + dy + 2, w, 1, SOIL.deep); }
}
/** A hide spread on the ground, hair side up: bristles down its back. `pelt` is grey. */
export function drawHide(c: Ctx, x: number, y: number, what: string): void {
  const col = what === 'pelt' ? '#8b8f9c' : '#7a5442'; const dark = shade(col, -0.35); poly(c, [[x - 14, y + 2], [x - 9, y - 6], [x + 10, y - 7], [x + 16, y + 1], [x + 9, y + 6], [x - 9, y + 6]], PAL.shadow);
  poly(c, [[x - 15, y - 5], [x - 10, y - 6], [x - 7, y - 8], [x + 8, y - 8], [x + 11, y - 6], [x + 16, y - 6], [x + 13, y - 2], [x + 16, y + 3], [x + 10, y + 3], [x + 7, y + 5], [x - 7, y + 5], [x - 10, y + 3], [x - 15, y + 3], [x - 12, y - 1]], col);
  rect(c, x - 8, y - 2, 17, 2, dark); for (let i = -7; i < 9; i += 3) rect(c, x + i, y - 4, 1, 2, dark); rect(c, x - 7, y - 7, 14, 1, shade(col, 0.3)); rect(c, x + 15, y - 5, 2, 1, PAL.chalk);
}
/** A bow held out, the string drawn back to `pull` 0 to 1. Painted over whoever holds it. */
export function drawBow(c: Ctx, x: number, y: number, s: PersonState, pull: number): void {
  const d = s.faceRight === false ? -1 : 1; const hx = x + d * 11; for (let i = -10; i <= 10; i++) rect(c, hx + d * (2 - Math.round((i * i) / 25)), y - 15 + i, 2, 1, Math.abs(i) < 3 ? PAL.woodDark : PAL.woodLight);
  const back = hx - d * (2 + Math.round(pull * 7)); for (let i = 0; i <= 10; i++) { const k = i / 10; const sx = Math.round(hx - d * 2 + (back - hx + d * 2) * (1 - k)); rect(c, sx, y - 15 - i, 1, 1, PAL.chalk); rect(c, sx, y - 15 + i, 1, 1, PAL.chalk); }
  if (pull > 0) { for (let i = 0; i < 13; i++) rect(c, back + d * i, y - 15, 1, 1, PAL.wood); rect(c, back + d * 13, y - 16, 2, 2, PAL.stoneDark); }
}
/** The edge of his ground as a thin line of thrown turf, to be seen in the dark. */
export function drawRim(c: Ctx, x: number, y: number, cells: readonly (readonly [number, number])[]): void {
  const has = new Set(cells.map(([u, v]) => `${u},${v}`)); for (const [u, v] of cells) { const px = x + u * CW - 8; const py = y + v * CH - 4; for (const [du, dv, dx, dy, w, h] of [[1, 0, 15, 0, 1, 8], [-1, 0, 0, 0, 1, 8], [0, 1, 0, 7, 16, 1], [0, -1, 0, 0, 16, 1]]) if (!has.has(`${u + du},${v + dv}`)) for (let i = 0; i < Math.max(w, h); i += 4) rect(c, px + dx + (w > 1 ? i : 0), py + dy + (h > 1 ? i : 0), w > 1 ? 3 : 1, h > 1 ? 3 : 1, '#e0b98a'); }
}
/** Round his head while he is dizzy: five stars that can be seen over any tree and by night. */
export function drawStars(c: Ctx, x: number, y: number, turn: number): void {
  const l = Array.from({ length: 5 }, (_, i) => { const a = (turn + i / 5) * Math.PI * 2; return [Math.round(x + Math.cos(a) * 17), Math.round(y + Math.sin(a) * 6), Math.sin(a)]; }).sort((a, b) => a[2] - b[2]); // the nearer ones over the others
  for (const [px, py] of l) { for (const [dx, dy, w, h] of [[-4, -1, 9, 3], [-1, -4, 3, 9], [-3, -3, 7, 7]]) rect(c, px + dx, py + dy, w, h, '#4b3a35'); for (const [dx, dy, w, h] of [[-3, 0, 7, 1], [0, -3, 1, 7], [-2, -1, 5, 3], [-1, -2, 3, 5]]) rect(c, px + dx, py + dy, w, h, '#ffd84a'); rect(c, px - 1, py - 1, 2, 2, '#fff8d6'); }
}
/** Where to stand for the next hurdle: a broken ring on the grass. */
export function drawSpot(c: Ctx, x: number, y: number, beat: number): void { for (let i = 0; i < 24; i++) if ((i + beat) % 6 < 4) { const a = (i / 24) * Math.PI * 2; rect(c, Math.round(x + Math.cos(a) * 11), Math.round(y + Math.sin(a) * 5.5), 2, 2, PAL.shadow); rect(c, Math.round(x + Math.cos(a) * 11), Math.round(y + Math.sin(a) * 5.5) - 1, 2, 2, '#fff3cf'); } }

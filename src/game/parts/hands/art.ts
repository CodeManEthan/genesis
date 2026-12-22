/* What arms hold, what lies about, the little obstacles, and the three signs of a trait. Everything here stands on its anchor and is drawn once. */
import { PAL, buildBush, buildReeds, buildRock, diamond, mulberry32, poly, rect, shade, type Ctx, type Pt } from '../../../art.ts';
import { drawBeam, drawPerson, drawTorch, type Look, type PersonState } from '../../../art-people.ts';
import { drawBogPool } from '../../../art-ground.ts';
import { markerTip } from '../../../marker.ts';
import { GOODS, type Good, type Goods, type Trait } from '../../types.ts';
import type { Pic, Shift } from '../../page/types.ts';

const BERRY = '#c4304a'; const CLOTH = '#e9d6b0'; const MEAT = { red: '#b8434a', dark: '#8c2f3b', fat: '#f3d9cf', bone: '#fdf8ef' } as const; const HIDE = '#8a5f3f';
const box = (c: Ctx, x: number, y: number, w: number, h: number, col: string): void => { rect(c, x, y, w, h, col); rect(c, x, y, w, 1, shade(col, 0.22)); rect(c, x + w - 1, y + 1, 1, h - 1, shade(col, -0.2)); rect(c, x, y + h - 1, w, 1, shade(col, -0.28)); };

/* ---- one load of each good, on the ground. The anchor is the middle of its foot; none is wider than 16 ---- */
const ONE: Record<Good, (c: Ctx, x: number, y: number) => void> = {
  wood: (c, x, y) => { for (const [dx, dy] of [[-7, -4], [-5, -8]]) { rect(c, x + dx, y + dy, 13, 4, shade(PAL.woodDark, 0.08)); rect(c, x + dx, y + dy, 13, 1, PAL.wood); rect(c, x + dx, y + dy + 3, 13, 1, shade(PAL.woodDark, -0.3)); rect(c, x + dx - 1, y + dy, 3, 4, PAL.woodLight); rect(c, x + dx, y + dy + 1, 1, 2, PAL.wood); } },
  food: (c, x, y) => { rect(c, x - 5, y - 6, 11, 6, PAL.wood); rect(c, x - 5, y - 4, 11, 1, PAL.woodDark); rect(c, x - 5, y - 1, 11, 1, shade(PAL.woodDark, -0.2)); rect(c, x - 6, y - 7, 13, 1, PAL.woodLight); rect(c, x - 4, y - 9, 9, 2, BERRY); rect(c, x - 2, y - 10, 5, 1, BERRY); for (const d of [-3, 0, 3]) rect(c, x + d, y - 9, 1, 1, '#f08aa0'); rect(c, x + 2, y - 10, 2, 1, PAL.leafDark); },
  withies: (c, x, y) => { for (let i = 0; i < 6; i++) { rect(c, x - 7, y - 1 - i, 15, 1, i % 2 ? '#9db86a' : '#7d9a50'); rect(c, x + 7 + (i % 3), y - 1 - i, 2, 1, '#c6d892'); } rect(c, x - 3, y - 7, 2, 7, PAL.woodDark); rect(c, x + 3, y - 7, 2, 7, PAL.woodDark); },
  stone: (c, x, y) => { box(c, x - 7, y - 6, 8, 6, PAL.stone); box(c, x + 1, y - 5, 6, 5, PAL.stoneDark); box(c, x - 4, y - 11, 8, 5, PAL.stoneLight); },
  peat: (c, x, y) => { for (const [dx, dy] of [[-7, -4], [0, -4], [-4, -8]]) box(c, x + dx, y + dy, 7, 4, '#5f463b'); },
  oil: (c, x, y) => { rect(c, x - 4, y - 8, 9, 8, '#a9604a'); rect(c, x - 5, y - 6, 11, 4, '#a9604a'); rect(c, x - 4, y - 8, 2, 7, '#cf8868'); rect(c, x + 3, y - 7, 2, 6, '#7f4236'); rect(c, x - 2, y - 11, 5, 3, '#8c4b3b'); rect(c, x - 1, y - 12, 3, 1, '#f0c75e'); },
  iron: (c, x, y) => { box(c, x - 6, y - 4, 12, 4, '#6b6f7d'); box(c, x - 4, y - 8, 9, 4, '#7d8290'); rect(c, x - 3, y - 7, 2, 1, '#c9743f'); },
  hide: (c, x, y) => { rect(c, x - 7, y - 4, 14, 4, HIDE); rect(c, x - 6, y - 7, 12, 3, shade(HIDE, 0.16)); rect(c, x - 7, y - 4, 14, 1, shade(HIDE, -0.25)); rect(c, x - 6, y - 7, 12, 1, '#c99f74'); rect(c, x - 1, y - 8, 2, 8, CLOTH); },
  water: (c, x, y) => { rect(c, x - 5, y - 8, 10, 8, PAL.wood); rect(c, x - 5, y - 8, 2, 8, PAL.woodLight); rect(c, x - 5, y - 6, 10, 1, PAL.woodDark); rect(c, x - 5, y - 2, 10, 1, PAL.woodDark); rect(c, x - 4, y - 9, 8, 2, PAL.waterLight); rect(c, x - 3, y - 9, 3, 1, PAL.waterFoam); },
  meat: (c, x, y) => meat(c, x, y),
};
/** A haunch on a leaf, the bone up to one side: nobody takes it for a stone or a berry basket. */
function meat(c: Ctx, x: number, y: number): void {
  rect(c, x - 7, y - 1, 14, 1, PAL.leafDark); rect(c, x - 5, y - 2, 11, 1, PAL.leaf[1]);
  rect(c, x - 5, y - 7, 8, 5, MEAT.red); rect(c, x - 4, y - 8, 6, 1, MEAT.red); rect(c, x - 5, y - 3, 8, 1, MEAT.dark); rect(c, x - 3, y - 7, 4, 1, '#d8686a'); rect(c, x - 5, y - 6, 1, 3, MEAT.fat); rect(c, x - 4, y - 8, 2, 1, MEAT.fat);
  rect(c, x + 3, y - 8, 2, 2, MEAT.bone); rect(c, x + 5, y - 10, 2, 2, MEAT.bone); rect(c, x + 7, y - 11, 2, 2, MEAT.bone); rect(c, x + 6, y - 12, 1, 1, MEAT.bone);
}
export const drawGood = (c: Ctx, x: number, y: number, what: Good): void => ONE[what](c, Math.round(x), Math.round(y));

/** Where up to nine loads of one good lie, from the back to the front. */
const PILE: readonly Pt[][] = [[[0, 0]], [[-6, 0], [6, 1]], [[0, -5], [-7, 1], [7, 1]], [[-6, -4], [7, -4], [-8, 2], [6, 2]], [[-6, -5], [6, -5], [-12, 1], [0, 1], [12, 1]], [[-7, -6], [6, -6], [-13, 0], [0, 0], [13, 0], [0, 5]]];
/** Loads of several goods, thrown down together. */
export function drawHeap(c: Ctx, x: number, y: number, holds: Goods): void {
  const l: Good[] = []; for (const g of GOODS) for (let i = 0; i < Math.min(4, holds[g] ?? 0); i++) l.push(g);
  const at = PILE[Math.min(6, l.length) - 1]; if (!at) return; const r = l.length > 9 ? 1.2 : 1;
  poly(c, diamond(x + 1, y, 18 + at.length * 5), PAL.shadow); at.forEach(([dx, dy], i) => drawGood(c, x + dx * r, y + dy, l[Math.floor((i * l.length) / at.length)]));
}
const some = (g: Goods): string => GOODS.map((k) => Math.min(4, g[k] ?? 0)).join('');
export const heapPic = (g: Goods): Pic => ({ key: `hands/heap|${some(g)}`, w: 72, h: 48, ax: 36, ay: 34, draw: (c, x, y) => drawHeap(c, x, y, g) });

/* ---- in the arms ---- */
/** In front of the chest, a load that has no pose of its own. It rides with the step. */
export function drawArmful(c: Ctx, x: number, y: number, s: PersonState, what: Good, n: number): void {
  const [tx, ty] = markerTip(s); const up = Math.max(-1, Math.min(1, ty + 31)); void tx; const way = (s.faceRight ?? true) ? 1 : -1; const front = s.view === 'front' || s.view === 'back'; if (s.view === 'back') return;
  const bob = s.moving && Math.floor((s.phase ?? 0) * 4) % 2 === 0 ? -1 : 0; const px = x + (front ? 0 : way * 6), py = y - 7 + bob + Math.min(0, up);
  c.save(); if (way < 0 && !front) { c.translate(px * 2, 0); c.scale(-1, 1); }
  if (n > 1) drawGood(c, px - 1, py - 5, what); drawGood(c, px, py, what); c.restore();
  rect(c, px - (front ? 6 : way > 0 ? 7 : 2), py - 2, front ? 3 : 9, 2, s.look.skin); if (front) rect(c, px + 4, py - 2, 3, 2, s.look.skin);
}
export const armful = (what: Good, n: number): NonNullable<Shift['over']> => ({ key: `arm:${what}${Math.min(2, n)}`, draw: (c, x, y, s) => drawArmful(c, x, y, s, what, n) });

/* ---- a trait shows on them: a feather, bare arms, a sash. The arms are a sleeveless tunic, which `drawPerson` already has ---- */
/** Two feathers in whatever is on the head, leaning back. */
export function drawFeather(c: Ctx, x: number, y: number, s: PersonState): void {
  const [dx, dy] = markerTip(s); const back = (s.faceRight ?? true) ? -1 : 1; const px = x + dx + back * 3, py = y + dy + 6;
  for (let i = 0; i < 8; i++) { rect(c, px + back * (i >> 1), py - i, 2, 1, i > 5 ? '#c23a4b' : '#fdf8ef'); if (i > 1 && i < 6) rect(c, px + back * ((i >> 1) + 1), py - i, 1, 1, '#d8cfc4'); }
  for (let i = 0; i < 5; i++) rect(c, px + back * (2 + i), py - (i >> 1), 2, 1, i > 3 ? '#c23a4b' : '#f0c75e');
}
/** From the shoulder to the other hip, with its end hanging. */
export function drawSash(c: Ctx, x: number, y: number, s: PersonState): void {
  if (s.view === 'back' || (s.act && !['warm', 'talk', 'wave', 'point', 'tired'].includes(s.act))) return; const way = (s.faceRight ?? true) ? 1 : -1; const k = s.look.age === 'small' ? 0.5 : s.look.age === 'child' ? 0.74 : 1; const up = s.look.tall ?? 0;
  const bob = s.moving && Math.floor((s.phase ?? 0) * 4) % 2 === 0 ? -1 : 0; const col = '#c23a4b';
  for (let i = 0; i < 7; i++) { const at = way * Math.round((i - 3) * k); const yy = y + Math.round((-15 + i) * k) + bob - up; rect(c, x + at, yy, 2, 2, col); rect(c, x + at, yy, 2, 1, '#e8697a'); }
  const hx = x + way * Math.round(4 * k); rect(c, hx, y + Math.round(-8 * k) + bob - up, 2, 4, col); rect(c, hx, y + Math.round(-4 * k) + bob - up, 2, 1, '#f0c75e');
}
export const FEATHER: NonNullable<Shift['over']> = { key: 'feather', draw: drawFeather }; export const SASH: NonNullable<Shift['over']> = { key: 'sash', draw: drawSash };

/* ---- lying about ---- */
export function drawLying(c: Ctx, x: number, y: number, what: string): void {
  if (what === 'spear') { rect(c, x - 12, y, 25, 2, PAL.shadow); drawBeam(c, x - 12, y + 1, x + 10, y - 3, 1, PAL.woodLight, PAL.wood); rect(c, x + 10, y - 5, 4, 3, PAL.stoneDark); rect(c, x + 13, y - 5, 2, 1, '#eef2f4'); rect(c, x + 8, y - 3, 1, 3, CLOTH); }
  else if (what === 'sack') { poly(c, diamond(x, y, 20), PAL.shadow); rect(c, x - 7, y - 3, 14, 4, CLOTH); rect(c, x - 5, y - 4, 9, 1, shade(CLOTH, 0.2)); rect(c, x + 5, y - 3, 3, 3, shade(CLOTH, -0.2)); rect(c, x - 3, y - 2, 6, 1, shade(CLOTH, -0.16)); rect(c, x + 4, y - 4, 1, 4, PAL.woodDark); }
  else { rect(c, x - 7, y, 14, 2, PAL.shadow); drawBeam(c, x - 7, y, x + 5, y - 2, 2, PAL.wood, PAL.woodDark); if (what === 'torch') rect(c, x + 4, y - 4, 4, 4, '#3a3040'); else { rect(c, x + 3, y - 6, 4, 7, PAL.stoneDark); rect(c, x + 7, y - 6, 1, 7, '#eef2f4'); } }
}
export const lyingPic = (what: string): Pic => ({ key: `hands/lying|${what}`, w: 40, h: 20, ax: 20, ay: 13, draw: (c, x, y) => drawLying(c, x, y, what) });

/* ---- ground: a cleared way, and what lies between the two ---- */
/** One cell of a way that has been cleared: trodden earth, ragged at the edge, with chips and a cut root in it. */
export function drawPathCell(c: Ctx, x: number, y: number, seed: number): void {
  const r = mulberry32(seed + 5); const w = 22 + Math.floor(r() * 5); poly(c, diamond(x, y, w + 5), 'rgba(185,139,95,0.45)'); poly(c, diamond(x + Math.round(r() * 2 - 1), y, w), PAL.dirtPale);
  for (let i = 0; i < 5; i++) rect(c, x + (r() - 0.5) * 14, y + (r() - 0.5) * 6, 1 + Math.floor(r() * 3), 1, i % 2 ? PAL.dirtEdge : PAL.woodLight);
}
export const pathPic = (n: number): Pic => ({ key: `hands/path|${n & 7}`, w: 40, h: 24, ax: 20, ay: 12, draw: (c, x, y) => drawPathCell(c, x, y, n & 7) });
/** Undergrowth: low ferns and brambles that a person pushes through and a cart cannot. */
export function drawBramble(c: Ctx, x: number, y: number, seed: number): void {
  const r = mulberry32(seed + 77); poly(c, diamond(x, y, 24), 'rgba(47,111,86,0.34)');
  for (let i = 0; i < 5; i++) { const dx = Math.round((r() - 0.5) * 18), dy = Math.round((r() - 0.5) * 7), h = 4 + Math.floor(r() * 4); for (const [ox, k] of [[-3, 0.5], [-2, 0.8], [0, 1], [2, 0.8], [3, 0.5]]) { const t = Math.max(1, Math.round(h * k)); rect(c, x + dx + ox, y + dy - t, 1, t, ox < 0 ? PAL.leaf[0] : PAL.leafDark); } if (r() < 0.35) rect(c, x + dx + 1, y + dy - h, 1, 1, '#7a4a78'); }
  for (let i = -7; i < 8; i++) if (i % 3) rect(c, x + i, y - 2 - Math.round(Math.sin((i + 7) * 0.22) * 4), 1, 1, '#7d5a62');
}
export const bramblePic = (n: number): Pic => ({ key: `hands/bramble|${n & 7}`, w: 40, h: 28, ax: 20, ay: 18, draw: (c, x, y) => drawBramble(c, x, y, n & 7) });
export const bushPic = (n: number): Pic => ({ key: `hands/bush|${n & 7}`, w: 24, h: 20, ax: 12, ay: 15, draw: (c, x, y) => { const s = buildBush((n & 7) * 31 + 4); c.drawImage(s.c, x - s.ox, y - s.oy); } });
/** Stones come down from above and left lying, one on another. */
export const tumblePic = (n: number): Pic => ({ key: `hands/tumble|${n & 7}`, w: 40, h: 32, ax: 20, ay: 22, draw: (c, x, y) => { const r = mulberry32((n & 7) * 91 + 3); for (const [dx, dy] of [[-5, -3], [6, -1], [0, 3]]) { const s = buildRock(Math.floor(r() * 1e6)); c.drawImage(s.c, x + dx - s.ox, y + dy - s.oy); } } });
export const gravelPic = (n: number): Pic => ({ key: `hands/gravel|${n & 7}`, w: 40, h: 20, ax: 20, ay: 10, draw: (c, x, y) => { const r = mulberry32((n & 7) + 40); poly(c, diamond(x, y, 25), 'rgba(164,157,144,0.4)'); for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = Math.sqrt(r()); rect(c, x + Math.cos(a) * d * 11, y + Math.sin(a) * d * 5, 1 + Math.floor(r() * 3), 1, i % 3 ? PAL.stoneDark : PAL.stoneLight); } } });
/** Soggy ground: water standing between the grasses. */
export const soggyPic = (n: number): Pic => ({ key: `hands/soggy|${n & 7}`, w: 48, h: 28, ax: 24, ay: 14, draw: (c, x, y) => { poly(c, diamond(x, y, 28), 'rgba(63,122,92,0.42)'); if (n % 3) { c.globalAlpha = 0.85; drawBogPool(c, x, y, { w: 18 + (n & 3) * 3, seed: n & 7 }); c.globalAlpha = 1; } } });
export const rushPic = (n: number): Pic => ({ key: `hands/rush|${n & 7}`, w: 24, h: 24, ax: 12, ay: 18, draw: (c, x, y) => { const s = buildReeds((n & 7) * 17 + 2); c.drawImage(s.c, x - s.ox, y - s.oy); } });
export const deadTorch = (c: Ctx, x: number, y: number): void => drawTorch(c, x, y, 0);
/** Somebody standing as they are drawn in the valley, with the sign of their trait: for a card and for the sheet. */
export const standingPic = (key: string, look: Look, trait?: Trait): Pic => ({ key: `stand|${key}|${trait ?? ''}`, w: 32, h: 40, ax: 16, ay: 35, draw: (c, x, y) => {
  const s: PersonState = { look: trait === 'hardy' ? { ...look, cut: 'tunic' } : look, view: 'front', phase: 0 }; drawPerson(c, x, y, s); (trait === 'adventurous' ? FEATHER : trait === 'charismatic' ? SASH : null)?.draw(c, x, y, s);
} });

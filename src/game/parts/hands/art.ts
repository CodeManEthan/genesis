/* What arms hold, what lies about, the little obstacles, and the three signs of a trait. Everything here stands on its anchor and is drawn once. */
import { PAL, buildBush, buildReeds, buildRock, buildTree, diamond, mulberry32, poly, rect, shade, type Ctx, type Pt } from '../../../art.ts';
import { drawBeam, drawPerson, drawTorch, type Look, type PersonState } from '../../../art-people.ts';
import { drawBogPool } from '../../../art-ground.ts';
import { markerTip } from '../../../marker.ts';
import { GOODS, type Good, type Goods, type Trait } from '../../types.ts';
import { drawGood } from '../../page/goods.ts';
import type { Pic, Shift } from '../../page/types.ts';

const CLOTH = '#e9d6b0';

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
/** A load that has no pose of its own, held low before the body so that the face stays free: the second beside the first, never on top. It rides with the step. */
export function drawArmful(c: Ctx, x: number, y: number, s: PersonState, what: Good, n: number): void {
  const way = (s.faceRight ?? true) ? 1 : -1; const front = s.view === 'front' || s.view === 'back'; const bob = s.moving && Math.floor((s.phase ?? 0) * 4) % 2 === 0 ? -1 : 0; const py = y - 3 + bob; const skin = s.look.skin; const two = n > 1;
  c.save(); if (s.view === 'back') { c.beginPath(); c.rect(x - 24, y - 40, 18, 48); c.rect(x + 6, y - 40, 18, 48); c.clip(); } // from behind only what sticks out to the sides
  if (front) { if (two) drawGood(c, x + 6, py - 1, what); drawGood(c, x - (two ? 6 : 0), py, what); if (s.view !== 'back') { const w = two ? 11 : 6; rect(c, x - w, py - 3, 2, 3, skin); rect(c, x + w - 1, py - 3, 2, 3, skin); } }
  else { if (way < 0) { c.translate(x * 2, 0); c.scale(-1, 1); } if (two) drawGood(c, x + 11, py - 3, what); drawGood(c, x + 8, py, what); rect(c, x + 1, py - 4, 6, 2, s.look.cut === 'tunic' ? skin : shade(s.look.coat, -0.24)); rect(c, x + 7, py - 4, 2, 2, skin); }
  c.restore();
}
export const armful = (what: Good, n: number): NonNullable<Shift['over']> => ({ key: `arm:${what}${Math.min(2, n)}`, draw: (c, x, y, s) => drawArmful(c, x, y, s, what, n) });

/** What a backpack is made of, on the knees of whoever sews it, and the needle. */
export const SEWING: NonNullable<Shift['over']> = { key: 'sew', draw: (c, x, y, s) => { const way = (s.faceRight ?? true) ? 1 : -1; const up = (s.phase ?? 0) >= 0.5 ? 3 : 0; c.save(); if (way < 0) { c.translate(x * 2, 0); c.scale(-1, 1); } drawGood(c, x + 7, y, 'hide'); rect(c, x + 6, y - 9 - up, 1, 2 + up, '#fdf8ef'); rect(c, x + 5, y - 10 - up, 3, 2, s.look.skin); c.restore(); } };

/* ---- fire ---- */
const BLAZE = ['#d9482b', '#f5822f', '#ffbf52', '#fff1bd'] as const;
/** One body of flame with three tongues in it, full from the wood up, so that by night there is no dark in the middle. Eight frames, and the last goes into the first. `k`: 1 high, 0.6 low. */
export function drawBlaze(c: Ctx, x: number, y: number, frame: number, k: number): void {
  const a = (frame / 8) * Math.PI * 2; const tongues = [[-4.5, 12 + 3 * Math.sin(a), 5], [Math.sin(a + 1) * 1.4, 21 + 3.5 * Math.sin(a + 2.4), 6.5], [5, 13 + 3 * Math.sin(a + 4.2), 5]] as const;
  const tall = (dx: number): number => { let h = 0; for (const [at, up, w] of tongues) { const d = Math.abs(dx / k - at) / w; if (d < 1) h = Math.max(h, up * (1 - d * d * 0.35 - d * 0.65)); } return h * k; };
  const wide = Math.ceil(10 * k); BLAZE.forEach((col, i) => { const slim = 1 + i * 0.32, low = 1 - i * 0.235; for (let dx = -wide; dx <= wide; dx++) { const h = Math.round(tall(dx * slim) * low); if (h > 0) rect(c, x + dx, y - h - Math.round((dx * dx) / (wide * 7)), 1, h + (i < 3 ? 1 : 0), col); } });
  for (let i = 0; i < 3; i++) { const up = (frame / 8 + i / 3) % 1; rect(c, x + Math.round(Math.sin(a + i * 2.4) * 5 * k), y - Math.round((20 + up * 16) * k), 1, 1, up < 0.6 ? BLAZE[2] : BLAZE[1]); }
}
/** What still glows when the flames are gone. */
export function drawGlow(c: Ctx, x: number, y: number): void { poly(c, diamond(x, y - 1, 12), '#8f2f26'); poly(c, diamond(x, y - 1, 7), '#cf4a2c'); }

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
  else { rect(c, x - 7, y, 14, 2, PAL.shadow); drawBeam(c, x - 7, y, x + 5, y - 2, 2, PAL.wood, PAL.woodDark); if (what === 'torch') rect(c, x + 4, y - 4, 4, 4, '#3a3040'); else if (what === 'rod') { drawBeam(c, x + 3, y - 1, x + 13, y - 4, 1, PAL.woodLight, PAL.wood); rect(c, x + 13, y - 4, 1, 4, CLOTH); } else if (what === 'pickaxe') { rect(c, x + 5, y - 7, 2, 9, PAL.stoneDark); rect(c, x + 4, y - 8, 1, 2, PAL.stoneDark); rect(c, x + 4, y + 1, 1, 2, PAL.stoneDark); rect(c, x + 7, y - 6, 1, 6, '#eef2f4'); } else if (what === 'mallet') { rect(c, x + 2, y - 5, 6, 6, PAL.stoneDark); rect(c, x + 2, y - 5, 6, 1, '#eef2f4'); } else { rect(c, x + 3, y - 6, 4, 7, PAL.stoneDark); rect(c, x + 7, y - 6, 1, 7, '#eef2f4'); } }
}
/* ---- what bare hands take, and trees that were planted ---- */
/** A stone that can be picked up, with a small one beside it. */
export function drawPebble(c: Ctx, x: number, y: number, seed: number): void {
  const way = seed % 2 ? 1 : -1; rect(c, x - 5, y + 1, 11, 1, PAL.shadow); rect(c, x - 3, y - 5, 6, 1, PAL.stoneLight); rect(c, x - 4, y - 4, 8, 4, PAL.stone); rect(c, x - 4, y - 4, 4, 1, PAL.stoneLight); rect(c, x - 3, y - 3, 2, 1, '#eef2f4'); rect(c, x + 2, y - 3, 2, 4, PAL.stoneDark); rect(c, x - 3, y, 6, 1, PAL.stoneDark);
  rect(c, x + way * 7 - 1, y - 1, 3, 2, PAL.stone); rect(c, x + way * 7 - 1, y - 1, 2, 1, PAL.stoneLight);
}
export const pebblePic = (n: number): Pic => ({ key: `hands/pebble|${n & 1}`, w: 24, h: 16, ax: 12, ay: 10, draw: (c, x, y) => drawPebble(c, x, y, n & 1) });
/** A bush of bare sticks with few leaves: straight ones to break off. */
export function drawTwigs(c: Ctx, x: number, y: number, seed: number): void {
  const r = mulberry32(seed + 19); poly(c, diamond(x, y, 16), PAL.shadow); for (let i = 0; i < 7; i++) { const to = x + Math.round((i - 3) * 2.6 + r() * 2 - 1), up = 10 + Math.floor(r() * 6) - Math.abs(i - 3); drawBeam(c, x + Math.round((i - 3) * 0.7), y, to, y - up, 1, i % 2 ? PAL.woodLight : PAL.wood, PAL.woodDark); if (i % 2 === 0) { rect(c, to - 1, y - up - 1, 2, 2, PAL.leaf[0]); rect(c, to + (i > 3 ? 1 : -2), y - up + 3, 2, 1, PAL.leafDark); } }
}
export const twigsPic = (n: number): Pic => ({ key: `hands/twigs|${n & 3}`, w: 32, h: 28, ax: 16, ay: 20, draw: (c, x, y) => drawTwigs(c, x, y, n & 3) });
/** The land's own trees, by the numbers they are drawn from there: oak, pine, birch and fir. */
const KINDS = [[0, 11, 37], [1, 23, 41], [4, 107, 33], [6, 127, 39]] as const;
/** What was planted: 0 a shoot of two leaves in turned earth, 1 a little tree tied to a stick, 2 grown, and then like any tree of the land. */
export const saplingPic = (stage: 0 | 1 | 2, n: number): Pic => ({ key: `hands/sapling|${stage}|${stage === 2 ? n % 20 : 0}`, w: 64, h: 72, ax: 32, ay: 60, draw: (c, x, y) => {
  if (stage === 2) { const [kind, from, by] = KINDS[n % 4]; const s = buildTree(kind, from + (n % 5) * by); c.drawImage(s.c, x - s.ox, y - s.oy); return; }
  poly(c, diamond(x, y, 14), PAL.dirtPale); for (let i = -4; i < 5; i += 2) rect(c, x + i, y + ((i >> 1) & 1), 1, 1, PAL.dirtEdge); if (!stage) { rect(c, x, y - 6, 1, 6, PAL.leafDark); rect(c, x - 3, y - 7, 3, 2, PAL.leaf[1]); rect(c, x + 1, y - 8, 3, 2, PAL.leaf[0]); return; }
  rect(c, x + 3, y - 13, 1, 13, PAL.woodLight); rect(c, x, y - 12, 1, 12, PAL.wood); rect(c, x, y - 8, 4, 1, CLOTH); for (const [dx, dy, w, h] of [[-5, -13, 11, 4], [-4, -16, 9, 4], [-3, -18, 6, 3]] as const) rect(c, x + dx, y + dy, w, h, PAL.leaf[0]); rect(c, x - 5, y - 10, 11, 1, PAL.leafDark); rect(c, x + 2, y - 15, 4, 5, PAL.leafDark); rect(c, x - 3, y - 16, 4, 3, PAL.leaf[1]); rect(c, x - 1, y - 19, 3, 1, PAL.leaf[1]);
} });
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

/* What the wolves' wood is drawn from: great trees and the dark floor under them, wolves asleep, watching, growling and biting, the den open, smoking and shut, a fire basket, prints, a skin on the ground. Every picture stands on its anchor and is drawn once. */
import { PAL, buildDeer, buildLumber, buildQuarryBlocks, diamond, mix, mulberry32, poly, rect, shade, type Ctx, type Pt, type Sprite } from '../../../art.ts';
import { drawBeam } from '../../../art-people.ts';
import { WOLF_EYES, drawDen, drawEyes, drawFire, drawTracks, drawWolf } from '../../../art-first.ts';
import type { Pic } from '../../page/types.ts';

const pic = (key: string, w: number, h: number, up: number, draw: Pic['draw']): Pic => ({ key: `wolves/${key}`, w, h, ax: w >> 1, ay: up, draw });
const here = (c: Ctx, x: number, y: number, f: () => void): void => { c.save(); c.translate(x, y); f(); c.restore(); };
/** A picture of the valley's own, made once and put down by its foot. */
const made = new Map<string, Sprite>();
const put = (c: Ctx, x: number, y: number, key: string, make: () => Sprite): void => { let s = made.get(key); if (!s) made.set(key, s = make()); c.drawImage(s.c, x - s.ox, y - s.oy); };

/* ---- the deep wood ---- */
const FRONT = { litter: '#382f22', deepLeaf: '#2f5c48', deepLeafLit: '#3f7358', fresh: '#e8c390' } as const;
function blob(c: Ctx, cx: number, cy: number, widths: number[], color: string): void { widths.forEach((w, i) => { if (w > 0) rect(c, Math.round(cx - w / 2), Math.round(cy + i), Math.round(w), 1, color); }); }
const leftPt = (W: number, t: number, hh: number): Pt => [-W / 2 + (t * W) / 2, (t * W) / 4 - hh]; const rightPt = (W: number, t: number, hh: number): Pt => [(t * W) / 2, W / 4 - (t * W) / 4 - hh];
const qL = (W: number, t0: number, t1: number, h0: number, h1: number): Pt[] => [leftPt(W, t0, h1), leftPt(W, t1, h1), leftPt(W, t1, h0), leftPt(W, t0, h0)]; const qR = (W: number, t0: number, t1: number, h0: number, h1: number): Pt[] => [rightPt(W, t0, h1), rightPt(W, t1, h1), rightPt(W, t1, h0), rightPt(W, t0, h0)];
const lens = (t: number): number => Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2));

/** One giant, twice as high as any other tree: a trunk nobody could get their arms round and one dark mass on it. */
function drawGreat(c: Ctx, seed: number): void {
  const rng = mulberry32((seed ^ 0xd33f) >>> 0); const h = 76 + Math.floor(rng() * 20); const lean = rng() < 0.5 ? -1 : 1; const cw = 40 + Math.floor(rng() * 8);
  poly(c, diamond(1, 1, 26), PAL.shadow); const bh = h * 0.46; rect(c, -5, -bh, 10, bh, PAL.woodDark); rect(c, 1, -bh, 4, bh, shade(PAL.woodDark, -0.32)); poly(c, [[-9, 0], [-5, -12], [-5, 0]], shade(PAL.woodDark, -0.12)); poly(c, [[9, 0], [5, -12], [5, 0]], shade(PAL.woodDark, -0.36));
  const rows: number[] = []; const n = Math.round(h * 0.56); for (let i = 0; i < n; i++) { const t = i / (n - 1); rows.push(cw * Math.sin(Math.PI * (0.16 + 0.78 * t)) ** 0.62 * (0.9 + 0.1 * Math.sin(i * 0.9))); }
  blob(c, lean * 1.5, -h, rows, FRONT.deepLeaf); blob(c, lean * 1.5 - cw * 0.24, -h + n * 0.16, rows.slice(0, Math.round(n * 0.42)).map((w) => w * 0.42), FRONT.deepLeafLit); blob(c, lean * 1.5 + cw * 0.22, -h + n * 0.48, rows.slice(0, Math.round(n * 0.34)).map((w) => w * 0.36), shade(FRONT.deepLeaf, -0.34));
  rect(c, lean * 5 - (lean < 0 ? 11 : 0), -bh - 4, 11, 2, shade(PAL.woodDark, -0.2));
}
export const greatPic = (seed: number): Pic => pic(`great|${seed % 8}`, 64, 112, 104, (c, x, y) => here(c, x, y, () => drawGreat(c, seed % 8)));
/** Where one was felled: a broad pale stump, the butt beside it, chips. */
function drawFelled(c: Ctx, seed: number): void {
  const rng = mulberry32((seed ^ 0xfe11) >>> 0); const len = 30 + Math.floor(rng() * 12); poly(c, diamond(1, 1, 24), PAL.shadow);
  poly(c, [[2, -8], [2 + len, -13], [2 + len, -6], [2, -1]], PAL.wood); poly(c, [[2, -1], [2 + len, -6], [2 + len, -3], [2, 2]], PAL.woodDark); poly(c, [[2 + len, -13], [7 + len, -12], [7 + len, -5], [2 + len, -6]], PAL.woodLight);
  poly(c, qL(15, 0, 1, 0, 7), PAL.wood); poly(c, qR(15, 0, 1, 0, 7), PAL.woodDark); poly(c, diamond(0, -7, 15), FRONT.fresh); poly(c, diamond(0, -7, 6), shade(FRONT.fresh, -0.2));
  for (let i = 0; i < 6; i++) rect(c, -12 + rng() * 24, -1 + rng() * 4, 2, 1, PAL.woodLight); rect(c, -11, -18, 2, 18, PAL.stone); rect(c, -11, -18, 8, 2, PAL.stoneLight); rect(c, -12, -20, 3, 3, PAL.woodDark);
}
export const felledPic = (seed: number): Pic => pic(`felled|${seed % 4}`, 108, 34, 26, (c, x, y) => here(c, x, y, () => drawFelled(c, seed % 4)));
/** Leaf litter that never dries, `hw` pixels to each side and `hh` up and down. */
export const floorPic = (hw: number, hh: number, seed: number): Pic => pic(`floor|${hw}|${hh}|${seed % 8}`, hw * 2 + 8, hh * 2 + 4, hh + 2, (c, x, y) => {
  const rng = mulberry32(((seed % 8) ^ 0xd00d) >>> 0); const rows = hh * 2; const ragged = Array.from({ length: rows }, () => rng() * 9);
  for (let i = 0; i < rows; i++) { const t = i / rows; const w = hw * lens(t) * (0.92 + 0.08 * Math.sin(i * 0.17 + seed)) - ragged[i] * 0.5; if (w <= 2) continue; const v = y - hh + i; c.globalAlpha = 0.5; rect(c, x - w, v, w * 2, 1, mix(PAL.biome.forest, FRONT.litter, 0.6)); c.globalAlpha = 0.72; const k = 0.84 - ragged[rows - 1 - i] * 0.008; rect(c, x - w * k, v, w * 2 * k, 1, mix(PAL.biome.forest, FRONT.litter, 0.78)); } c.globalAlpha = 1;
  for (let s = 0; s < Math.round((hw * hh) / 90); s++) { const t = 0.12 + rng() * 0.76; const w = hw * lens(t) * 0.76; rect(c, x + (rng() - 0.5) * w * 2, y - hh + t * rows, 2 + rng() * 5, 1, rng() < 0.7 ? shade(FRONT.litter, 0.24) : '#6d5236'); }
});

/* ---- wolves ---- */
const W = { coat: '#7d8296', back: '#4d5167', pale: '#c9ccd6', leg: '#676b80', far: '#454960', nose: '#23202e', lit: '#969bae' } as const;
/** Curled up with the tail over the nose, 22 across. It breathes: `frame` 0 or 1. */
function drawCurled(c: Ctx, x: number, y: number, right: boolean, frame: number): void {
  const r = (dx: number, dy: number, w: number, h: number, col: string): void => rect(c, right ? x + dx : x - dx - w, y + dy, w, h, col); const up = frame;
  c.fillStyle = PAL.shadow; c.fillRect(x - 12, y - 1, 24, 3);
  r(-7, -11 - up, 13, 1, W.back); r(-9, -10 - up, 17, 2 + up, W.back); r(-11, -8, 21, 3, W.coat); r(-11, -5, 22, 3, W.coat); r(-10, -2, 20, 2, W.leg); r(-6, -8 - up, 9, 1, W.lit); // the back, round as a stone
  r(2, -9, 9, 6, W.lit); r(3, -13 - up, 2, 5 + up, W.back); r(8, -12, 2, 4, W.back); r(4, -11, 1, 2, W.pale); r(9, -6, 3, 3, W.coat); r(5, -6, 2, 1, W.nose); // the head laid down, one eye shut, two ears
  r(-9, -4, 17, 3, W.back); r(6, -4, 4, 3, W.pale); r(10, -3, 2, 2, W.pale); r(-4, -3, 8, 1, W.coat); // the tail round to the nose
}
export const curledPic = (right: boolean, frame: number): Pic => pic(`curled|${right ? 1 : 0}|${frame}`, 32, 20, 15, (c, x, y) => drawCurled(c, x, y, right, frame));
export type WolfPose = 'stand' | 'walk' | 'run' | 'growl' | 'bite';
/** On its feet. Growling it is low before and high behind, with its teeth bare; biting it hangs in the air with its jaws open. */
export const wolfPic = (pose: WolfPose, right: boolean, frame: number): Pic => pic(`wolf|${pose}|${right ? 1 : 0}|${pose === 'stand' || pose === 'bite' ? 0 : frame % 4}`, 56, 42, 34, (c, x, y) => {
  const r = (dx: number, dy: number, w: number, h: number, col: string): void => rect(c, right ? x + dx : x - dx - w + 1, y + dy, w, h, col);
  if (pose === 'growl') {
    c.fillStyle = PAL.shadow; c.fillRect(x - 12, y - 1, 26, 2); const s = frame % 2;
    r(-8, -8, 2, 8, W.far); r(7, -5, 2, 5, W.far); r(-16, -15, 6, 2, W.back); r(-18, -14, 4, 3, W.back); // the tail straight out behind
    r(-11, -15, 9, 8, W.coat); r(-3, -13, 9, 7, W.coat); r(4, -11, 7, 6, W.coat); r(-11, -16, 9, 2, W.back); r(-3, -14, 8, 2, W.back); for (let i = 0; i < 6; i++) r(-9 + i * 3, -18 + (i >> 1) - ((i + s) % 2), 1, 3, W.back); // the hair along its back stands up
    r(-10, -8, 2, 8, W.leg); r(-9, 0, 3, 1, W.leg); r(5, -6, 2, 6, W.leg); r(6, 0, 3, 1, W.leg);
    r(9, -13, 7, 6, W.coat); r(9, -15, 3, 2, W.back); r(15, -11, 5, 3, W.coat); r(19, -11, 1, 1, W.nose); r(14, -8, 6, 1, '#7a2f3d'); r(15, -8, 1, 1, '#ffffff'); r(17, -8, 1, 1, '#ffffff'); r(19, -8, 1, 1, '#ffffff'); r(12, -7, 6, 1, W.pale); r(13, -12, 2, 1, '#ffb43c'); return;
  }
  if (pose === 'bite') { drawWolf(c, x, y - 4, { pose: 'run', faceRight: right, phase: 0.5 }); r(14, -24, 7, 2, W.coat); r(20, -24, 1, 1, W.nose); r(14, -22, 6, 3, '#7a2f3d'); r(15, -22, 1, 1, '#ffffff'); r(18, -22, 1, 1, '#ffffff'); r(14, -19, 6, 1, W.pale); r(16, -20, 1, 1, '#ffffff'); return; }
  drawWolf(c, x, y, { pose, faceRight: right, phase: (frame % 4) / 4 + 0.05 });
});
/** Where the eyes are above the feet, and how far ahead, by how it stands. */
const EYES: Record<WolfPose, [up: number, ahead: number]> = { stand: [WOLF_EYES.up, WOLF_EYES.ahead], walk: [14, 14], run: [18, 13], growl: [12, 13], bite: [27, 13] };
/** Two eyes and nothing else, for over the dark. `open` 2 wide, 1 narrow, 0 shut. Growling they are orange. */
export const eyesPic = (pose: WolfPose, open: 0 | 1 | 2, right: boolean): Pic => pic(`eyes|${pose}|${open}|${right ? 1 : 0}`, 44, 40, 34, (c, x, y) => drawEyes(c, x + EYES[pose][1] * (right ? 1 : -1), y, { open: open / 2, up: EYES[pose][0], ...(pose === 'growl' ? { tint: '#ff9a3c' } : {}) }));
/** A bite as it lands: three short strokes. */
export const snapPic = (k: number): Pic => pic(`snap|${k}`, 40, 40, 30, (c, x, y) => { for (const [dx, dy, ex, ey] of [[-9, -20, -4, -14], [0, -23, 0, -16], [9, -20, 4, -14]] as const) for (let i = k; i < 4 + k; i++) rect(c, x + dx + ((ex - dx) * i) / 5, y + dy + ((ey - dy) * i) / 5, 2, 2, k ? '#ffb4a0' : '#ffffff'); });

/* ---- the den ---- */
export const denPic = (used: 0 | 1, shut: '' | 'stone' | 'wood'): Pic => pic(`den|${used}|${shut}`, 80, 54, 38, (c, x, y) => {
  drawDen(c, x, y, used, 3); if (!shut) return; if (shut === 'stone') { put(c, x - 7, y + 1, 'blocks', () => buildQuarryBlocks(4)); put(c, x + 9, y + 3, 'blocks2', () => buildQuarryBlocks(9)); } else { put(c, x - 7, y + 2, 'lumber', () => buildLumber(5)); put(c, x + 8, y + 4, 'lumber2', () => buildLumber(8)); drawBeam(c, x - 17, y + 2, x + 15, y - 11, 4, PAL.wood); }
});
/** Smoke out of the hole and up through the roots. Eight pictures, and the last goes into the first. `thick`: they are being smoked out; else it hangs there for an hour after. */
export const denSmokePic = (frame: number, thick: boolean): Pic => pic(`smoke|${frame}|${thick ? 1 : 0}`, 80, 96, 88, (c, x, y) => {
  const n = thick ? 11 : 5; for (let i = 0; i < n; i++) { const k = ((i / n) * 8 + frame) / 8 % 1; const r = 3 + Math.round(k * 8); const px = x + Math.round(Math.sin(i * 2.3) * (4 + k * 12) + k * 9), py = y - 8 - Math.round(k * 66); c.globalAlpha = (thick ? 0.75 : 0.4) * (1 - k); for (let q = -r; q <= r; q++) { const w = Math.round(Math.sqrt(r * r - q * q)); rect(c, px - w, py + q, w * 2, 1, i % 3 ? '#c4c1cc' : '#a39fae'); } } c.globalAlpha = 1;
  if (thick) { drawFire(c, x, y + 3, 'low', frame / 8, 'all'); }
});

/* ---- the lights at the edge ---- */
const IRON = '#4b4658', EDGE = '#77717c'; export type PostState = 'high' | 'low' | 'out';
/** A deep basket packed close on three legs, as high as somebody's chest: more wood in it than a lamp, and slower. */
export const basketPic = (state: PostState, frame: number, part: 'all' | 'shine'): Pic => pic(`post|${state}|${state === 'out' ? 0 : frame % 4}|${part}`, 48, 72, 60, (c, x, y) => {
  const bands = (): void => { for (const [a, b] of [[-8, -6], [-3, -2], [3, 2], [8, 6]] as const) { rect(c, x + a, y - 27, 1, 6, IRON); rect(c, x + b, y - 21, 1, 6, IRON); } rect(c, x - 9, y - 27, 19, 2, IRON); rect(c, x - 9, y - 27, 19, 1, EDGE); rect(c, x - 7, y - 21, 15, 1, IRON); };
  if (part === 'all') {
    poly(c, diamond(x + 1, y + 1, 26), PAL.shadow); drawBeam(c, x - 9, y + 1, x - 2, y - 16, 3, PAL.wood); drawBeam(c, x + 10, y + 1, x + 2, y - 16, 3, PAL.woodDark); rect(c, x - 1, y - 16, 3, 19, PAL.wood); rect(c, x + 1, y - 16, 1, 19, PAL.woodDark); rect(c, x - 6, y - 16, 13, 2, IRON);
    const full = state === 'high'; const burnt = state === 'out'; for (let row = 0; row < (full ? 4 : burnt ? 1 : 2); row++) for (let i = 0; i < 4; i++) rect(c, x - 7 + i * 4 - (row > 1 ? 1 : 0), y - 18 - row * 3, 4, 2, burnt ? (i % 2 ? '#2a2333' : '#c9c5cc') : (row + i) % 2 ? PAL.woodDark : PAL.wood); bands();
  }
  if (state === 'out') return; drawFire(c, x, y - (state === 'high' ? 23 : 19), state === 'high' ? 'large' : 'low', (frame % 4) / 4, 'shine'); bands();
});
/** Where a basket would go: a ring of flat stones, trodden, with a stake in the middle. It is there from the beginning, so that somebody can find it. */
export const spotPic = (): Pic => pic('spot', 44, 34, 24, (c, x, y) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const px = Math.round(x + Math.cos(a) * 15), py = Math.round(y + Math.sin(a) * 7); rect(c, px - 2, py - 1, 5, 3, PAL.stoneDark); rect(c, px - 2, py - 2, 5, 2, i % 2 ? PAL.stone : PAL.stoneLight); } rect(c, x, y - 13, 2, 14, PAL.woodDark); rect(c, x - 1, y - 13, 1, 13, PAL.wood); poly(c, [[x + 2, y - 13], [x + 9, y - 11], [x + 2, y - 8]], '#ef7f93'); });

/* ---- what they leave ---- */
/** Prints in a line, pressed deep and still wet: they came up from the water and went back. `away` for those at a store, which go round. */
export const printsPic = (): Pic => pic('prints', 96, 56, 30, (c, x, y) => { drawTracks(c, [[x - 42, y + 16], [x - 14, y + 4], [x + 12, y - 4], [x + 40, y - 20]], { kind: 'wolf', fresh: 1 }); drawTracks(c, [[x + 36, y - 10], [x + 8, y + 8], [x - 22, y + 18]], { kind: 'wolf', fresh: 0.8 }); });
export const roundPic = (step: number): Pic => pic(`round|${step}`, 150, 84, 42, (c, x, y) => { const ring = (rx: number, from: number): Pt[] => Array.from({ length: 13 }, (_, i) => { const a = from + (i / 12) * 5.6; return [x + Math.cos(a) * rx, y + Math.sin(a) * rx * 0.5]; }); drawTracks(c, ring(66, 0.4), { kind: 'wolf', fresh: 0.75 }); if (step > 0) drawTracks(c, ring(42, 2), { kind: 'wolf', fresh: 1 }); if (step > 1) { drawTracks(c, ring(28, 3.6), { kind: 'wolf', fresh: 1 }); for (const [dx, dy] of [[-30, 14], [26, 18], [34, -8]]) { rect(c, x + dx, y + dy, 6, 2, '#d9b97a'); rect(c, x + dx + 2, y + dy - 2, 3, 2, '#c4473f'); } } });
const SKIN = { pelt: ['#8d90a6', '#4d5167', '#c9ccd6'], hide: ['#6b4433', '#46291f', '#8d6350'], coat: ['#9a6b4b', '#5f3e2c', '#e6d3b4'] } as const;
/** A skin spread on the ground, legs out: a wolf's pelt, a boar's hide, or a coat. */
export const skinPic = (what: string): Pic => pic(`skin|${what}`, 44, 26, 16, (c, x, y) => {
  const [mid, dark, pale] = SKIN[what as keyof typeof SKIN] ?? SKIN.pelt; poly(c, diamond(x + 1, y + 1, 36), PAL.shadow); for (const [dx, dy] of [[-13, -7], [8, -9], [-15, 4], [9, 3]]) { rect(c, x + dx, y + dy, 6, 3, mid); rect(c, x + dx, y + dy + 2, 6, 1, dark); }
  for (let i = -5; i <= 5; i++) { const w = 12 - Math.abs(i) * 0.7; rect(c, x - w, y + i, w * 2, 1, i > 3 ? dark : mid); } rect(c, x - 9, y - 1, 18, 2, dark); for (let i = 0; i < 7; i++) rect(c, x - 9 + i * 3, y - 4 + (i % 2), 1, 2, pale);
  if (what === 'coat') { rect(c, x - 11, y - 6, 22, 2, pale); return; } rect(c, x + 12, y - 4, 7, 5, mid); rect(c, x + 13, y - 6, 2, 2, dark); rect(c, x + 17, y - 6, 2, 2, dark); if (what === 'pelt') { rect(c, x - 21, y - 1, 9, 3, mid); rect(c, x - 22, y, 4, 2, pale); }
});
/** A deer of the valley's own: head up, grazing, or away. */
export const deerPic = (pose: 0 | 1 | 2, right: boolean, seed: number): Pic => pic(`deer|${pose}|${right ? 1 : 0}|${seed % 4}`, 32, 30, 22, (c, x, y) => put(c, x, y, `deer|${pose}|${right}|${seed % 4}`, () => buildDeer(pose, right, seed % 4)));

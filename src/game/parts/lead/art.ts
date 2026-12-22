/* What is to be seen of a squad: a call, a load laid down at the water, whittling, a long log between two, the mark where an order holds, and the question over somebody's head. Everything stands on its anchor and is drawn once. */
import { PAL, diamond, poly, rect, shade, type Ctx } from '../../../art.ts';
import { PENNANT_GOLD, drawBeam, type PersonState } from '../../../art-people.ts';
import { drawGood } from '../../page/goods.ts';
import type { Good } from '../../types.ts';
import type { Pic, Shift } from '../../page/types.ts';
import type { Does } from './rules.ts';

type Over = NonNullable<Shift['over']>;
type Put = (dx: number, dy: number, w: number, h: number, col: string) => void;
/** Pixels in the frame of somebody: +x is the way they face. */
const turned = (c: Ctx, x: number, y: number, s: PersonState): Put => { const right = s.faceRight ?? true; return (dx, dy, w, h, col) => rect(c, right ? x + dx : x - dx - w + 1, y + dy, w, h, col); };
const GOLD_DARK = shade(PENNANT_GOLD, -0.25); const STEEL = '#c9ced8'; const PALE = '#f3e3c0'; const PAPER = '#fdf8ef';

/** Three strokes of a call, from the mouth of somebody whose arm is up. Two frames, the second wider. */
export const callOver = (frame: number): Over => ({ key: `call${frame & 1}`, draw: (c, x, y, s) => { const p = turned(c, x, y, s); const o = frame & 1; for (const [dx, dy, w, h] of [[9 + o, -20 - o, 4, 1], [10 + o, -17, 4, 1], [9 + o, -14 + o, 4, 1]] as const) { p(dx - 1, dy - 1, w + 2, h + 2, PAL.ink); } for (const [dx, dy, w, h] of [[9 + o, -20 - o, 4, 1], [10 + o, -17, 4, 1], [9 + o, -14 + o, 4, 1]] as const) p(dx, dy, w, h, PAPER); } });
/** One load on its way from the arms to the ground, 0 to 2: they bend, and it lies before their feet. */
export const layOver = (what: Good, step: number): Over => ({ key: `lay:${what}${step}`, draw: (c, x, y, s) => { const way = (s.faceRight ?? true) ? 1 : -1; const up = step === 0 ? 7 : step === 1 ? 3 : 0; drawGood(c, x + way * 13, y + 1 - up, what); if (step === 2) { rect(c, x + way * 13 - 8, y + 3, 3, 1, PAL.dirtPale); rect(c, x + way * 13 + 6, y + 3, 3, 1, PAL.dirtPale); } } });
/** A knife along a stick, over somebody sitting: the blade goes out and comes back, a curl flies, and shavings lie about. Four frames. */
export const whittleOver = (frame: number): Over => ({ key: `whittle${frame % 4}`, draw: (c, x, y, s) => {
  const p = turned(c, x, y, s); const f = frame % 4; const out = f === 1 ? 2 : f === 2 ? 4 : 0;
  p(3, -8, 14, 4, PAL.ink); p(4, -7, 12, 2, PALE); p(4, -6, 5, 1, PAL.woodLight); p(4, -7, 3, 2, PAL.wood); // the stick, its bark still on at the near end
  p(7 + out, -12, 3, 5, PAL.ink); p(8 + out, -11, 1, 4, STEEL); p(7 + out, -13, 3, 2, PAL.woodDark);
  if (f === 2) { p(17, -11, 2, 1, PALE); p(18, -10, 1, 2, PAL.woodLight); } if (f === 3) { p(18, -6, 2, 1, PALE); p(19, -5, 1, 1, PAL.woodLight); }
  for (const [dx, dy] of [[10, 1], [13, 2], [16, 1], [8, 3], [15, 4]] as const) { p(dx, dy, 2, 1, PALE); p(dx + 1, dy + 1, 1, 1, PAL.woodLight); }
} });
/** The log between two, from the shoulder of the one it is drawn over to that of the other, so many pixels off. */
export const logOver = (dx: number, dy: number): Over => ({ key: `long${dx},${dy}`, draw: (c, x, y) => { const len = Math.hypot(dx, dy) || 1; const ux = dx / len, uy = dy / len; const side = Math.abs(dy) > Math.abs(dx) * 1.4 ? 5 : 0; drawBeam(c, x - ux * 9 + side, y - uy * 9 - 15, x + dx + ux * 9 + side, y + dy + uy * 9 - 15, 5); } });

/* ---- the mark where an order holds ---- */
const SIGN: Partial<Record<Does, (p: Put) => void>> = {
  fell: (p) => { p(6, -8, 2, 9, PAL.woodDark); p(4, -10, 7, 4, PAL.ink); p(5, -9, 5, 2, STEEL); p(5, -7, 2, 1, STEEL); },
  forage: (p) => { p(4, -4, 9, 5, PAL.ink); p(5, -3, 7, 3, PAL.wood); p(5, -5, 7, 2, PAL.ink); for (const d of [5, 7, 10]) p(d, -5, 2, 2, '#c4303a'); p(8, -6, 2, 2, '#c4303a'); },
  carry: (p) => { p(4, -6, 9, 7, PAL.ink); p(5, -5, 7, 5, '#d9b98a'); p(5, -5, 7, 1, '#efd9b4'); p(8, -5, 1, 5, PAL.woodDark); p(5, -3, 7, 1, PAL.woodDark); },
  act: (p) => { p(7, -5, 2, 6, PAL.woodDark); p(4, -10, 8, 6, PAL.ink); p(5, -9, 6, 4, PAL.wood); p(5, -9, 6, 1, PAL.woodLight); },
  go: (p) => { for (const [a, b] of [[5, 0], [10, -4]] as const) { p(a, b - 2, 4, 4, shade(PAL.dirtEdge, -0.25)); p(a + 1, b - 4, 2, 1, shade(PAL.dirtEdge, -0.25)); } },
  hold: (p) => { p(4, -2, 10, 3, PAL.ink); p(5, -1, 8, 1, PAL.stoneLight); p(5, -4, 7, 3, PAL.ink); p(6, -3, 5, 1, PAL.stone); p(6, -6, 5, 3, PAL.ink); p(7, -5, 3, 1, PAL.stoneLight); },
};
/** A stake with a strip of the pennant's cloth, in a ring of trodden ground, and at its foot what the order is about. `rests`: the strip is wound up until they are together again. */
export const orderPic = (does: Does, rests: boolean, frame: number, small = false): Pic => ({ key: `lead/order|${does}|${rests ? 'r' : frame & 1}|${small ? 1 : 0}`, w: 48, h: 44, ax: 24, ay: 34, draw: (c, x, y) => {
  const p: Put = (dx, dy, w, h, col) => rect(c, x + dx, y + dy, w, h, col); poly(c, diamond(x, y, small ? 18 : 26), 'rgba(120,88,52,.28)');
  p(-4, -21, 3, 22, PAL.ink); p(-3, -20, 1, 20, PAL.woodLight); p(-6, 0, 7, 2, PAL.stoneDark); p(-5, -1, 3, 2, PAL.stone);
  if (rests) { p(-6, -20, 7, 5, PAL.ink); p(-5, -19, 5, 1, PENNANT_GOLD); p(-5, -18, 5, 1, GOLD_DARK); p(-5, -17, 5, 1, PENNANT_GOLD); }
  else { const o = frame & 1; p(-2, -21, 11, 7, PAL.ink); p(-1, -20, 5, 5, PENNANT_GOLD); p(4, -20 + o, 4, 4, PENNANT_GOLD); p(-1, -16, 5, 1, GOLD_DARK); p(6, -18 + o, 3, 1, PAL.ink); }
  if (!small) SIGN[does]?.(p);
} });
/** Over the head of somebody it is asked about: a bubble with a furled pennant and a question. */
export const askPic = (frame: number): Pic => ({ key: `lead/ask|${frame & 1}`, w: 40, h: 72, ax: 20, ay: 68, draw: (c, x, y) => {
  const t = y - 62 - (frame & 1); rect(c, x - 13, t + 1, 27, 17, PAL.ink); rect(c, x - 12, t, 25, 19, PAL.ink); rect(c, x - 2, t + 18, 5, 4, PAL.ink); rect(c, x - 12, t + 1, 25, 17, PAPER); rect(c, x - 1, t + 18, 3, 3, PAPER);
  rect(c, x - 9, t + 3, 1, 13, PAL.woodDark); rect(c, x - 8, t + 3, 8, 6, GOLD_DARK); rect(c, x - 8, t + 3, 7, 5, PENNANT_GOLD); rect(c, x - 2, t + 5, 2, 2, PAPER);
  for (const [dx, dy, w, h] of [[4, 4, 5, 2], [8, 5, 2, 4], [6, 8, 3, 2], [5, 9, 2, 3], [5, 13, 2, 2]] as const) rect(c, x + dx, t + dy, w, h, PAL.ink);
} });

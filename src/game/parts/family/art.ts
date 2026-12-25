/* Whoever waits to be found, with what tells their trade; what a small child carries; two who sit together. */
import { PAL, rect, shade, type Ctx } from '../../../art.ts';
import { drawFire } from '../../../art-first.ts';
import { drawPerson, drawPersonShine, type Look, type PersonState } from '../../../art-people.ts';
import type { Trade } from '../../types.ts';
import { drawGood } from '../../page/goods.ts';
import type { Pic, Shift } from '../../page/types.ts';
import { WISHES } from './rules.ts';

type Over = NonNullable<Shift['over']>;
const COLOUR: Record<Trade, string> = { forager: '#6f9a4a', hunter: '#8a4f2f', fisher: '#3f78a8', builder: '#c98a2e' }; const LINEN = '#e9dfc8';
const line = (c: Ctx, x0: number, y0: number, x1: number, y1: number, k: string): void => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) rect(c, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), 1, 1, k); };
/** The apron of a trade, as whoever is good at it wears it at home. */
const apron = (c: Ctx, x: number, y: number, job: Trade, sits: boolean, right: boolean): void => { const d = sits ? 6 : 0; const k = COLOUR[job]; const l = (dx: number, w: number): number => (right ? x + dx : x - dx - w); rect(c, l(0, 5), y - 12 + d, 5, sits ? 5 : 8, LINEN); rect(c, x - 5, y - 12 + d, 10, 2, k); if (!sits) rect(c, l(0, 5), y - 5, 5, 1, k); };

/** What stands beside them, a little behind and to the left. */
const beside: Record<Trade, (c: Ctx, x: number, y: number) => void> = {
  builder: (c, x, y) => { // a trestle with a plank on it, a beam, a mallet
    for (const dx of [-32, -16]) { line(c, x + dx, y - 9, x + dx - 3, y, PAL.woodDark); line(c, x + dx, y - 9, x + dx + 3, y, PAL.woodDark); } rect(c, x - 38, y - 12, 28, 3, PAL.woodLight); rect(c, x - 38, y - 9, 28, 1, PAL.woodDark); rect(c, x - 34, y - 16, 20, 4, PAL.wood); rect(c, x - 34, y - 16, 20, 1, PAL.woodLight); rect(c, x - 26, y - 20, 7, 4, '#8b857b'); rect(c, x - 26, y - 20, 7, 1, '#d9d3c8'); rect(c, x - 19, y - 19, 7, 2, PAL.woodDark);
  },
  hunter: (c, x, y) => { // a hide stretched in a frame
    rect(c, x - 37, y - 25, 2, 26, PAL.woodDark); rect(c, x - 15, y - 25, 2, 26, PAL.woodDark); rect(c, x - 39, y - 25, 28, 2, PAL.wood); rect(c, x - 37, y - 4, 24, 2, PAL.wood); rect(c, x - 32, y - 20, 14, 13, '#a8754e'); rect(c, x - 33, y - 21, 3, 3, '#a8754e'); rect(c, x - 20, y - 21, 3, 3, '#a8754e'); rect(c, x - 33, y - 9, 3, 3, '#a8754e'); rect(c, x - 20, y - 9, 3, 3, '#a8754e'); rect(c, x - 30, y - 18, 10, 9, '#c99f74'); for (const [a, b] of [[-35, -21], [-17, -21], [-35, -7], [-17, -7]]) rect(c, x + a, y + b, 2, 1, LINEN);
  },
  fisher: (c, x, y) => { // fish on a line between two forked sticks
    for (const dx of [-38, -14]) { rect(c, x + dx, y - 21, 2, 22, PAL.woodDark); rect(c, x + dx - 2, y - 24, 2, 4, PAL.woodDark); rect(c, x + dx + 2, y - 24, 2, 4, PAL.woodDark); } rect(c, x - 38, y - 21, 26, 1, PAL.woodLight);
    for (const [dx, k] of [[-33, 0], [-26, -0.12], [-19, 0.08]] as const) { const b = shade('#8fb3c4', k); rect(c, x + dx, y - 20, 4, 9, b); rect(c, x + dx, y - 20, 1, 9, shade(b, 0.35)); rect(c, x + dx + 1, y - 11, 2, 2, b); rect(c, x + dx - 1, y - 9, 6, 2, shade(b, -0.3)); rect(c, x + dx + 2, y - 18, 1, 1, '#2f3b45'); }
  },
  forager: (c, x, y) => { // a bed of young plants, and a full basket
    rect(c, x - 40, y - 6, 28, 8, '#8a6140'); rect(c, x - 40, y - 6, 28, 1, '#a8754e'); for (let i = 0; i < 4; i++) for (const dy of [-6, -1]) { const at = x - 38 + i * 7; rect(c, at + 1, y + dy - 3, 1, 4, '#4f7a3a'); rect(c, at - 1, y + dy - 4, 2, 2, '#7fae55'); rect(c, at + 2, y + dy - 5, 2, 2, '#9cc765'); } drawGood(c, x - 26, y - 13, WISHES.forager[0]);
  },
};
/** In the hand of whoever has nothing else to do with it. */
const held: Record<Trade, (c: Ctx, x: number, y: number) => void> = {
  builder: (c, x, y) => { rect(c, x + 5, y - 13, 2, 9, PAL.woodDark); rect(c, x + 3, y - 16, 6, 4, '#8b857b'); rect(c, x + 3, y - 16, 6, 1, '#d9d3c8'); }, hunter: () => {},
  fisher: (c, x, y) => { line(c, x + 6, y - 7, x + 15, y - 29, PAL.woodDark); line(c, x + 7, y - 7, x + 16, y - 29, PAL.woodLight); line(c, x + 16, y - 28, x + 10, y - 13, '#f0f4f8'); rect(c, x + 9, y - 13, 2, 2, '#c4304a'); }, forager: (c, x, y) => { rect(c, x + 5, y - 24, 2, 24, PAL.wood); rect(c, x + 2, y - 26, 9, 2, '#8b857b'); for (const dx of [2, 5, 8]) rect(c, x + dx, y - 24, 1, 3, '#8b857b'); },
};
export type Mood = 'work' | 'rest' | 'wave' | 'walk';
/** One of them, alone. `mood`: at their trade by day, sitting by the fire, waving at whoever comes, or on the way to the next spot. */
export const lonerPic = (o: { trade: Trade; look: Look; key: string; mood: Mood; frame: number; right?: boolean }, shine = false): Pic => ({
  key: `family loner|${o.trade}|${o.key}|${o.mood}|${o.frame}|${o.right === false ? 'l' : 'r'}|${shine ? 1 : 0}`, w: 112, h: 64, ax: 60, ay: 50, draw: (c, x, y) => {
    const walks = o.mood === 'walk'; const right = walks ? o.right !== false : true; const sits = o.mood === 'rest'; const act = o.mood === 'wave' ? 'wave' : sits ? 'sit' : o.mood === 'work' ? (o.trade === 'builder' ? 'hammer' : o.trade === 'forager' ? 'dig' : undefined) : undefined;
    const s: PersonState = { look: o.look, faceRight: right, phase: o.frame / 8, view: 'side', ...(act ? { act } : {}), ...(walks ? { moving: true } : {}), ...(o.trade === 'hunter' && !act ? { spear: 'up' } : {}) }; if (shine) { if (!walks) drawFire(c, x + 28, y + 2, 'low', o.frame / 8, 'shine'); drawPersonShine(c, x, y, s); return; }
    if (!walks) { beside[o.trade](c, x, y - 2); drawFire(c, x + 28, y + 2, 'low', o.frame / 8); } drawPerson(c, x, y, s); if (act !== 'hammer' && act !== 'dig') { apron(c, x, y, o.trade, sits, right); if (right && act !== 'wave') held[o.trade](c, x, sits ? y + 5 : y); } if (o.trade === 'hunter' && act) { rect(c, x - 9, y - 27, 1, 28, PAL.woodDark); rect(c, x - 10, y - 31, 3, 4, '#d9d3c8'); }
  },
});
/** A load as a small child has it: one, held before the chest. */
export const smallLoad = (what: 'sticks' | 'berries' | 'other'): Over => ({ key: `small:${what}`, draw: (c, x, y, s) => {
  const way = (s.faceRight ?? true) ? 1 : -1; const at = x + way * 4; if (what === 'sticks') { for (const [dy, dx, k] of [[-10, 1, PAL.woodDark], [-9, -1, PAL.woodLight], [-8, 0, PAL.woodDark], [-7, 1, PAL.woodLight]] as const) rect(c, at - 7 + dx, y + dy, 13, 1, k); rect(c, at - 1, y - 11, 2, 5, '#e9dfc8'); return; } rect(c, at - 4, y - 7, 8, 5, PAL.wood); rect(c, at - 4, y - 7, 8, 1, PAL.woodLight); rect(c, at - 3, y - 9, 6, 2, what === 'berries' ? '#c4304a' : '#d9d3c8');
} });
/** The log two of them sit on together. */
export const logPic: Pic = { key: 'family log', w: 64, h: 20, ax: 32, ay: 12, draw: (c, x, y) => { rect(c, x - 24, y - 6, 48, 8, PAL.wood); rect(c, x - 24, y - 6, 48, 2, PAL.woodLight); rect(c, x - 24, y, 48, 2, PAL.woodDark); rect(c, x - 27, y - 5, 4, 6, '#f0dcae'); rect(c, x - 26, y - 4, 2, 3, PAL.woodDark); } };
/** For the sheet: two on their log. */
export const twoPic = (a: Look, b: Look): Pic => ({ key: 'family two', w: 80, h: 56, ax: 40, ay: 42, draw: (c, x, y) => { logPic.draw(c, x, y); drawPerson(c, x - 9, y, { look: a, faceRight: true, phase: 0, act: 'sit' }); drawPerson(c, x + 9, y, { look: b, faceRight: false, phase: 0.3, act: 'sit' }); } });

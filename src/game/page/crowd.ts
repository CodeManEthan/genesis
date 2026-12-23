/* The pictures of people. In a crowd they are shared: a picture is drawn once for each look, frame and thing in the hand, and stamped from then on. */
import { PAL, shade, type Ctx } from '../../art.ts';
import { LOOKS, drawPerson, drawPersonShine, torchAt, type Age, type Look, type PersonState } from '../../art-people.ts';
import { drawMarker, markerTip } from '../../marker.ts';
import { townLooks } from '../../townsfolk.ts';
import { dayOf } from '../core.ts';
import { SIGNS, hardyLook, plainLook, signedFigure, sizeOf } from '../parts/traits/art.ts';
import type { Person, Trait, World } from '../types.ts';
import { SHARED_LOOKS } from './settings.ts';
import type { Pic, Shift } from './types.ts';

/* ---- who looks how ---- */
const FIRST: readonly Look[] = [LOOKS.hood, LOOKS.cap, LOOKS.kerchief, LOOKS.topknot];
const ageOf = (w: World, p: Person): Age => { const d = dayOf(w.t) - p.born; return d < 144 ? 'small' : d < 240 ? 'child' : 'grown'; };
const own = new Map<string, Look>();
export interface Dressed { key: string; look: Look }
/** Their own look: the same all their life, but for how tall they are. */
export function lookOf(w: World, p: Person): Dressed {
  const age = ageOf(w, p); const key = `${p.look}${age === 'grown' ? '' : age}`; let look = own.get(key);
  if (!look) { const l = FIRST[p.look] ?? townLooks(p.look, 1, () => age)[0]; look = age === 'grown' ? l : { ...l, age }; own.set(key, look); }
  return { key, look };
}
let shared: Look[] | null = null; const sharedAt = new Map<string, Dressed>();
/** One of the looks a crowd shares. */
export function sharedLook(w: World, p: Person): Dressed {
  const age = ageOf(w, p); const n = p.look % SHARED_LOOKS; const key = `s${n}${age === 'grown' ? '' : age}`; let d = sharedAt.get(key);
  if (!d) { shared ??= townLooks(7, SHARED_LOOKS, () => 'grown'); d = { key, look: age === 'grown' ? shared[n] : { ...shared[n], age } }; sharedAt.set(key, d); }
  return d;
}

/* ---- somebody drawn in full ---- */
/** The poses whose picture goes round with the phase from 0 to 1. The others only breathe, and two pictures are enough. */
const ROUND = new Set<PersonState['act']>(['chop', 'gather', 'hammer', 'pull', 'pole', 'eat', 'wave', 'ask', 'dig', 'prise']);
const LOW = new Set<PersonState['act']>(['sleep', 'sit', 'eat', 'down']);
/** Only so many pictures of a movement: the phase, brought to one of them. */
export function settled(s: PersonState): PersonState {
  const p = s.phase ?? 0; const f = p - Math.floor(p); const n = s.moving || ROUND.has(s.act) ? Math.floor(f * 8) / 8 + 0.01 : s.torch || s.leader ? Math.floor(f * 4) / 8 : Math.floor(p) % 4 === 3 ? 1 : 0;
  return { ...s, phase: n };
}
const keyOf = (d: Dressed, s: PersonState, over?: Shift['over']): string =>
  `p|${d.key}|${s.faceRight === false ? 'l' : 'r'}${s.view?.[0] ?? 's'}${s.moving ? 'm' : ''}|${s.phase}|${s.act ?? ''}${s.grass ? 'g' : ''}|${s.load ?? ''}${s.full ?? ''}|${s.torch ?? ''}|${s.spear ?? ''}|${s.worn ?? ''}|${s.wet ?? ''}|${s.wade ?? ''}|${s.leader ?? ''}|${over?.key ?? ''}`;
const BOX = { w: 96, h: 96, ax: 48, ay: 72 } as const;
/** `s` has been through `settled`. */
export const personPic = (d: Dressed, s: PersonState, over?: Shift['over']): Pic => ({ key: keyOf(d, s, over), ...BOX, draw: (c, x, y) => { drawPerson(c, x, y, s); over?.draw(c, x, y, s); } });
/** Only what shines of them: the flame, and dimly a leader's pennant. */
export const shinePic = (d: Dressed, s: PersonState): Pic => ({ key: keyOf(d, s) + '|shine', ...BOX, draw: (c, x, y) => drawPersonShine(c, x, y, s) });
/** The marker round whoever is being controlled, and a little of themselves again, so that a wood or the dark never hides them. */
export const markPic = (d: Dressed, s: PersonState, up: boolean, lift: number, over?: Shift['over']): Pic => ({ key: `${keyOf(d, s, over)}|mark${up ? 1 : 0}${lift}`, ...BOX, draw: (c, x, y) => { drawMarker(c, x, y, s, up ? 0.3 : 1.1, lift); if (over && lift) { c.save(); c.globalAlpha *= lift; over.draw(c, x, y, s); c.restore(); } } }); // what the parts lay over somebody is lit with them
export { LOW, markerTip, torchAt };

/* ---- a simple figure, for far off and for a great crowd: 24 coats, two frames ---- */
const COATS = ['#2f7f68', '#e0a040', '#4f86c6', '#8f6fd1', '#c9674f', '#d8c6a4', '#5f8f6a', '#b0637f', '#6d7a45', '#9a6b4b', '#4f86a8', '#c79a3e'];
const HATS = ['#4a3226', '#f6dd94']; const SKIN = ['#f1d0ae', '#c08a62'];
export function simplePic(n: number, frame: 0 | 1, small = false): Pic {
  const k = n % 24; const coat = COATS[k % 12]; const hat = HATS[k < 12 ? 0 : 1]; const skin = SKIN[(k >> 1) & 1]; const h = small ? 5 : 8;
  return { key: `f|${k}|${frame}${small ? 's' : ''}`, w: 16, h: 24, ax: 8, ay: 20, draw: (c, x, y) => {
    const r = (dx: number, dy: number, w: number, hh: number, col: string): void => { c.fillStyle = col; c.fillRect(x + dx, y + dy, w, hh); };
    r(-4, -1, 9, 3, PAL.shadow); r(frame ? -2 : -1, -3, 1, 4, PAL.ink); r(frame ? 2 : 1, -3, 1, 4, PAL.ink);
    r(-3, -2 - h, 7, h, coat); r(2, -2 - h, 2, h, shade(coat, -0.18)); r(-3, -2 - h, 1, h, shade(coat, 0.14));
    r(-2, -7 - h, 5, 5, skin); r(-2, -8 - h, 5, 2, hat); r(-3, -7 - h, 7, 1, hat);
  } };
}
/** Who is not in full: their coat by their number, and the sign of their trait. */
export const figureOf = (w: World, p: Person, frame: 0 | 1): Pic => { const small = ageOf(w, p) !== 'grown'; const pic = simplePic(p.look, frame, small); return w.rules.traits ? signedFigure(pic, p.trait, small) : pic; };
/** Somebody standing with the sign of their trait as large as it has grown, for a card and for the first screen. */
export const cardPic = (d: Dressed, trait: Trait | null, level: number): Pic => {
  const s: PersonState = { look: trait === 'hardy' ? hardyLook(d.look) : trait ? plainLook(d.look) : d.look, view: 'front', phase: 0 }; const over = trait && SIGNS[trait][sizeOf(level)];
  return { key: `card|${d.key}|${over ? over.key : ''}`, w: 40, h: 48, ax: 20, ay: 40, draw: (c, x, y) => { drawPerson(c, x, y, s); over?.draw(c, x, y, s); } };
};
export type { Ctx };

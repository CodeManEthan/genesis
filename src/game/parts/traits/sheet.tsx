import { NIGHT, TINT } from '../../../light.ts';
import type { Ctx } from '../../../art.ts';
import { LOOKS, cartPuller, drawHandcart, drawPerson, drawPersonShine, type Age, type HeadWear, type Look, type PersonState } from '../../../art-people.ts';
import { drawMarker } from '../../../marker.ts';
import { TRAITS, type Good, type Trait } from '../../types.ts';
import { simplePic } from '../../page/crowd.ts';
import { drawGood } from '../../page/goods.ts';
import { Shelf } from '../../page/Picture.tsx';
import type { Pic, Sheet } from '../../page/types.ts';
import { MARKED, SIGNS, hardyLook, plainLook, signedFigure, sizeOf } from './art.ts';

type Lay = (c: Ctx, x: number, y: number) => void;
type Tile = { name: string; note?: string; pic: Pic; ground?: string };
const GRASS = '#8ed09f'; const BOX = { w: 80, h: 64, ax: 40, ay: 54 } as const;
const dressed = (l: Look, t: Trait): Look => (t === 'hardy' ? hardyLook(l) : plainLook(l));
const LIKE: Record<Trait, Look> = { adventurous: LOOKS.cap, hardy: LOOKS.kerchief, charismatic: LOOKS.kerchief };
/** Somebody with their sign, as the page puts them together: themselves, what another painter lays over them, the sign. */
const signed = (key: string, t: Trait, level: number, s: Partial<PersonState>, over?: Lay, shine?: 'dark' | 'torch', mark = false): Pic => ({ key: `sheet|traits|${key}|${t}${level}${shine ?? ''}${mark ? 'm' : ''}`, ...BOX, draw: (c, x, y) => {
  const all: PersonState = { faceRight: true, phase: 0.01, ...s, look: dressed(s.look ?? LIKE[t], t) }; drawPerson(c, x, y, all); over?.(c, x, y); (mark ? MARKED : SIGNS[t])[sizeOf(level)].draw(c, x, y, all); if (shine) { night(c, x, y, shine === 'torch' ? 120 : 0); drawPersonShine(c, x, y, all); } if (mark) drawMarker(c, x, y, all);
} });
/** The dark of the page over a picture, and the light of a torch on the ground in it. */
function night(c: Ctx, x: number, y: number, r: number): void {
  const low = `rgb(${NIGHT.join(',')})`; c.save(); c.globalCompositeOperation = 'multiply'; if (r) { c.translate(x, y); c.scale(1, 0.5); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, TINT.torch); g.addColorStop(0.2, TINT.torch); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(-BOX.w, -BOX.h * 3, BOX.w * 2, BOX.h * 6); } else { c.fillStyle = low; c.fillRect(x - BOX.w, y - BOX.h, BOX.w * 2, BOX.h * 2); } c.restore();
}
const each = (l: readonly [name: string, s: Partial<PersonState>, over?: Lay][], level = 5): Tile[] => l.flatMap(([name, s, over]) => TRAITS.map((t) => ({ name: `${t}, ${name}`, pic: signed(name, t, level, s, over) })));

const WAYS: readonly [string, Partial<PersonState>][] = [['facing right', {}], ['facing left', { faceRight: false }], ['from the front', { view: 'front' }], ['from behind', { view: 'back' }], ['walking right', { moving: true, phase: 0.26 }], ['walking left', { moving: true, phase: 0.76, faceRight: false }], ['walking towards us', { view: 'front', moving: true, phase: 0.26 }], ['walking away', { view: 'back', moving: true, phase: 0.26 }]];
const Ways = () => <>{TRAITS.map((t) => <Shelf key={t} of={WAYS.flatMap(([name, s]) => [4, 5].map((level) => ({ name: `${t} ${level}`, note: name, pic: signed(name, t, level, s) })))} />)}</>;

const held = (g: Good, n: number, front = false): Lay => (c, x, y) => { if (n > 1) drawGood(c, x + (front ? 6 : 11), y - (front ? 4 : 6), g); drawGood(c, x + (front ? (n > 1 ? -6 : 0) : 8), y - 3, g); };
const Loads = () => <Shelf of={each([
  ['an armful', {}, held('withies', 1)], ['both arms full', { view: 'front' }, held('stone', 2, true)], ['a log', { load: 'log' }], ['sticks', { load: 'sticks' }], ['a sack', { load: 'sack' }], ['a sack, from behind', { load: 'sack', view: 'back' }],
  ['a backpack', { load: 'pack' }], ['a backpack, from the front', { load: 'pack', view: 'front' }], ['a backpack, from behind', { load: 'pack', view: 'back' }], ['a pack frame', { load: 'frame' }], ['a torch', { torch: 1 }], ['a spear', { spear: 'up' }], ['a spear held out', { spear: 'level' }],
  ['a hide', { worn: 'hide' }], ['a hide, from the front', { worn: 'hide', view: 'front' }], ['a pelt', { worn: 'pelt' }], ['a pelt, from behind', { worn: 'pelt', view: 'back' }], ['a pennant', { leader: true }],
])} />;
const Poses = () => <><Shelf of={each([
  ['axe up', { act: 'chop', phase: 0.1 }], ['axe down', { act: 'chop', phase: 0.7 }], ['gathering', { act: 'gather', phase: 0.1 }], ['hammer up', { act: 'hammer', phase: 0.1 }], ['hammer down', { act: 'hammer', phase: 0.7 }], ['digging', { act: 'dig' }], ['by the fire', { act: 'warm' }],
  ['sitting', { act: 'sit' }], ['eating', { act: 'eat' }], ['asleep', { act: 'sleep' }], ['down', { act: 'down' }], ['worn out', { act: 'tired' }], ['to the knee in water', { wade: 'knee' }], ['to the waist', { wade: 'waist' }], ['wet', { wet: 1 }],
])} /><Shelf of={TRAITS.map((t) => ({ name: `${t}, with a cart`, pic: { key: `sheet|traits|cart|${t}`, w: 96, h: 64, ax: 60, ay: 54, draw: (c: Ctx, x: number, y: number) => { const s = { look: dressed(LIKE[t], t), load: 0.5, phase: 0.26, moving: true, faceRight: true }; drawHandcart(c, x, y, s); SIGNS[t][1].draw(c, x, y, cartPuller(s)); } } }))} /></>;

const HEADS: readonly HeadWear[] = ['straw', 'hood', 'cap', 'kerchief', 'topknot', 'crop', 'long', 'curls', 'braid', 'bald', 'wool', 'felt'];
const wearing = (head: HeadWear): Look => ({ ...LOOKS.kerchief, cut: 'jacket', head });
const Heads = () => <Shelf of={[
  ...HEADS.flatMap((head) => ([['', {}], [', from the front', { view: 'front' }], [', asleep', { act: 'sleep' }], [', down', { act: 'down' }]] as const).map(([more, s]) => ({ name: `${head}${more}`, pic: signed(`${head}${more}`, 'adventurous', 5, { ...s, look: wearing(head) }) }))),
  { name: 'bandaged', pic: signed('hurt', 'adventurous', 5, { act: 'hurt' }) }, ...HEADS.flatMap((head) => [4, 5].map((level) => ({ name: `${head}, under the mark`, note: `${level}`, pic: signed(`mark ${head}`, 'adventurous', level, { look: wearing(head) }, undefined, undefined, true) }))),
]} />;
const Ages = () => <Shelf of={TRAITS.flatMap((t) => (['small', 'child', 'old'] as Age[]).flatMap((age) => ([['', {}], [', from the front', { view: 'front' }], [', asleep', { act: 'sleep' }]] as const).map(([more, s]) => ({ name: `${t}, ${age}${more}`, pic: signed(`${age}${more}`, t, 5, { ...s, look: { ...LOOKS.kerchief, age } }) }))))} />;
const COATS: readonly (readonly [string, string])[] = [['orange', '#d97f45'], ['plum', '#9c4f7c'], ['rose', '#e58fae'], ['brown', '#a5603c'], ['yellow', '#f0cf63'], ['white', '#f2ece0'], ['green', '#2f7f68'], ['dark', '#4b4a5c']];
const Coats = () => <Shelf of={COATS.flatMap(([name, coat]) => [{ name: `sash on ${name}`, pic: signed(`coat ${name}`, 'charismatic', 1, { look: { ...LOOKS.cap, coat } }) }, { name: `bare arms, ${name}`, pic: signed(`coat ${name}`, 'hardy', 1, { look: { ...LOOKS.cap, coat } }) }, { name: `${name} waistcoat, not hardy`, pic: signed(`vest ${name}`, 'adventurous', 1, { look: { ...LOOKS.cap, cut: 'vest', coat } }) }])} />;
const Far = () => <Shelf of={[false, true].flatMap((small) => [2, 7, 16].flatMap((n) => TRAITS.map((t) => ({ name: `${t}${small ? ', a child' : ''}`, pic: signedFigure(simplePic(n, 0, small), t, small) }))))} />;
const Dark = () => <Shelf of={([['by torch light', 'torch', { torch: 1 }], ['with no light', 'dark', {}], ['asleep with no light', 'dark', { act: 'sleep' }]] as const).flatMap(([name, how, s]) => TRAITS.flatMap((t) => [4, 5].map((level) => ({ name: `${t} ${level}`, note: name, ground: GRASS, pic: signed(name, t, level, s, undefined, how) }))))} />;

export const sheets: Sheet[] = [
  { title: 'What somebody is like', kinds: [], note: 'A feather, bare arms with broad shoulders, or a sash, on everybody drawn in full. Two sizes: small up to level 4, large from level 5 on, because on somebody this small a third could not be told from either. Every way of facing, standing and walking.', Show: Ways },
  { title: 'The signs, carrying', kinds: [], note: 'Whatever is carried, held or worn lies over the sign, and enough of the sign is left. The end of a sash hangs behind, or in front under a hide or a pelt. All are of the large size.', Show: Loads },
  { title: 'The signs, at work and at rest', kinds: [], note: 'Under a raised hammer the feather lies back. Asleep, an arm is out over the blanket and the sash across it; a hat that is off has its feather with it. The last three show how the sign sits on whoever is between the shafts of a cart.', Show: Poses },
  { title: 'A feather in every hat', kinds: [], note: 'It goes up and back. On whoever is controlled it lies back, clear of the mark.', Show: Heads },
  { title: 'The signs on children and the old', kinds: [], note: 'All three signs, by age, standing and asleep.', Show: Ages },
  { title: 'The signs on many colours', kinds: [], note: 'The sash has a light edge for coats near its own red. A coat too like the skin over it is darkened on the hardy. Nobody else has bare arms: a tunic, or a waistcoat with sleeves the colour of skin, is a coat on them.', Show: Coats },
  { title: 'The signs from farther off', kinds: [], note: 'A few pixels on the simple figure somebody is from the middle view, one size only.', Show: Far },
  { title: 'The signs in the dark', kinds: [], note: 'Drawn over the ground with the same dark and the same torch light as in the valley, but without the glow in the air. A sign gives no light of its own.', Show: Dark },
];

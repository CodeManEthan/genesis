import { LOOKS, drawPerson } from '../../../art-people.ts';
import { GOODS, TRAITS, type Good } from '../../types.ts';
import { Shelf } from '../../page/Picture.tsx';
import type { Pic, Sheet } from '../../page/types.ts';
import { armful, bramblePic, bushPic, gravelPic, heapPic, lyingPic, pathPic, rushPic, soggyPic, standingPic, tumblePic } from './art.ts';
import { cartPic, firePic } from './paint.ts';

const LOADS: readonly Good[] = GOODS;
const holding = (g: Good, n: number): Pic => { const o = armful(g, n); return { key: `sheet|${o.key}`, w: 40, h: 40, ax: 20, ay: 35, draw: (c, x, y) => { const s = { look: LOOKS.kerchief, phase: 0, faceRight: true }; drawPerson(c, x, y, s); o.draw(c, x, y, s); } }; };
const Goods = () => <><Shelf of={LOADS.flatMap((g) => [{ name: `1 ${g}`, pic: heapPic({ [g]: 1 }) }, { name: `3 ${g}`, pic: heapPic({ [g]: 3 }) }])} /><Shelf of={LOADS.flatMap((g) => [{ name: `an armful of ${g}`, pic: holding(g, 1) }, { name: `${g}, both arms`, pic: holding(g, 2) }])} /></>;
const Made = () => <Shelf of={[
  ...(['dead', 'embers', 'low', 'large'] as const).map((k) => ({ name: `fire, ${k}`, pic: firePic(k, 0, false) })), { name: 'cart, empty', pic: cartPic(0, 'logs') }, { name: 'cart, wood', pic: cartPic(4, 'logs') }, { name: 'cart, food', pic: cartPic(2, 'sacks') }, { name: 'cart, pulled', pic: cartPic(4, 'logs', { look: LOOKS.kerchief, lookKey: 'sheet', phase: 0, faceRight: true }) },
  ...['axe', 'spear', 'torch', 'sack'].map((k) => ({ name: `${k}, left lying`, pic: lyingPic(k) })),
]} />;
const Ground = () => <Shelf of={[['cleared way', pathPic], ['brambles', bramblePic], ['berry bush', bushPic], ['tumbled stones', tumblePic], ['shallows', gravelPic], ['wet ground', soggyPic], ['rushes', rushPic]].flatMap(([name, f]) => [0, 1, 2].map((k) => ({ name: `${name as string} ${k + 1}`, pic: (f as (n: number) => Pic)(k), ground: name === 'shallows' ? '#6db7dd' : undefined })))} />;
const Signs = () => <Shelf scale={4} of={[{ name: 'no sign', pic: standingPic('sheet', LOOKS.kerchief) }, ...TRAITS.map((t) => ({ name: t, note: { adventurous: 'a feather', hardy: 'bare arms', charismatic: 'a sash' }[t], pic: standingPic('sheet', LOOKS.kerchief, t) }))]} />;
export const sheets: Sheet[] = [
  { title: 'Goods, lying and carried', kinds: ['hands/heap'], note: 'One load is one thing. Meat is a joint with its bone, told from berries by shape as well as colour. Water is a pail.', Show: Goods },
  { title: 'Fires, carts and tools', kinds: ['hands/fire', 'hands/cart', 'hands/lying'], note: 'High while the fire has an hour left, low until it is out, embers for an hour after. A cart with somebody in the shaft is one picture with them.', Show: Made },
  { title: 'Ways and what blocks them', kinds: ['hands/path'], note: 'What a cell of the survey is made of. A cleared way goes over any of them.', Show: Ground },
  { title: 'Signs of a trait', kinds: [], note: 'On everybody drawn in full, until the traits part draws its own.', Show: Signs },
];

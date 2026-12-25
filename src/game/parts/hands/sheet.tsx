import { LOOKS, drawPerson } from '../../../art-people.ts';
import { GOODS, TRAITS, type Good } from '../../types.ts';
import { Shelf } from '../../page/Picture.tsx';
import type { Pic, Sheet } from '../../page/types.ts';
import { SEWING, armful, bramblePic, bushPic, gravelPic, heapPic, lyingPic, pathPic, pebblePic, rushPic, saplingPic, soggyPic, standingPic, tumblePic, twigsPic } from './art.ts';
import { cartPic, firePic } from './paint.ts';
import { buttonsOf } from '../../page/Picture.tsx';
import { icons } from './icons.ts';

const LOADS: readonly Good[] = GOODS;
const holding = (g: Good, n: number, view: 'side' | 'front' | 'back' = 'side'): Pic => { const o = armful(g, n); return { key: `sheet|${o.key}|${view}`, w: 48, h: 40, ax: 24, ay: 35, draw: (c, x, y) => { const s = { look: LOOKS.kerchief, phase: 0, faceRight: true, view }; drawPerson(c, x, y, s); o.draw(c, x, y, s); } }; };
const Goods = () => <><Shelf of={LOADS.flatMap((g) => [{ name: `1 ${g}`, pic: heapPic({ [g]: 1 }) }, { name: `3 ${g}`, pic: heapPic({ [g]: 3 }) }])} /><Shelf of={LOADS.flatMap((g) => [{ name: `an armful of ${g}`, pic: holding(g, 1) }, { name: `${g}, both arms`, pic: holding(g, 2) }, { name: `${g}, seen from the front`, pic: holding(g, 2, 'front') }])} /></>;
const Made = () => <Shelf of={[
  ...(['dead', 'embers', 'low', 'large'] as const).map((k) => ({ name: `fire, ${k}`, pic: firePic(k, 0, false) })), { name: 'cart, empty', pic: cartPic(0, 'logs') }, { name: 'cart, wood', pic: cartPic(4, 'logs') }, { name: 'cart, berries', pic: cartPic(2, 'sacks') }, { name: 'cart, pulled', pic: cartPic(4, 'logs', { look: LOOKS.kerchief, lookKey: 'sheet', phase: 0, faceRight: true }) }, { name: 'cart on a trip, left standing', pic: cartPic(3, 'sacks', undefined, true) }, { name: 'cart on a trip', pic: cartPic(3, 'sacks', { look: LOOKS.kerchief, lookKey: 'sheet', phase: 0, faceRight: true }, true) },
  ...[['axe'], ['spear'], ['bow'], ['pickaxe'], ['mallet', 'hammer'], ['rod', 'fishing pole'], ['torch'], ['sack']].map(([k, name = k]) => ({ name: `${name}, left lying`, pic: lyingPic(k) })),
  { name: 'plaiting a sack, breaking off sticks', pic: making('sack', 'gather', false) }, { name: 'sewing a backpack', pic: making('pack', 'sit', true) },
]} />;
const making = (key: string, act: 'gather' | 'sit', sewing: boolean): Pic => ({ key: `sheet|${key}`, w: 48, h: 40, ax: 24, ay: 35, draw: (c, x, y) => { const s = { look: LOOKS.kerchief, act, phase: 0, faceRight: true, ...(sewing ? {} : { grass: 1 as const }) }; drawPerson(c, x, y, s); if (sewing) SEWING.draw(c, x, y, s); } });
const Ground = () => <Shelf of={[['cleared way', pathPic], ['brambles', bramblePic], ['berry bush', bushPic], ['tumbled stones', tumblePic], ['shallows', gravelPic], ['wet ground', soggyPic], ['rushes', rushPic]].flatMap(([name, f]) => [0, 1, 2].map((k) => ({ name: `${name as string} ${k + 1}`, pic: (f as (n: number) => Pic)(k), ground: name === 'shallows' ? '#6db7dd' : undefined })))} />;
const Found = () => <Shelf of={[...[0, 1].map((k) => ({ name: `a stone ${k + 1}`, pic: pebblePic(k) })), ...[0, 1, 2, 3].map((k) => ({ name: `a stick bush ${k + 1}`, pic: twigsPic(k) })), { name: 'planted', pic: saplingPic(0, 0) }, { name: 'some days old', pic: saplingPic(1, 0) }, ...[0, 1, 2, 3].map((k) => ({ name: `grown ${k + 1}`, pic: saplingPic(2, k) })), { name: 'raw meat', pic: heapPic({ meat: 1 }) }, { name: 'cooked meat', pic: heapPic({ roast: 1 }) }, { name: 'a tree seed', pic: heapPic({ seed: 1 }) }, { name: 'sticks', pic: heapPic({ withies: 4 }) }]} />;
const Signs = () => <Shelf scale={4} of={[{ name: 'no sign', pic: standingPic('sheet', LOOKS.kerchief) }, ...TRAITS.map((t) => ({ name: t, note: { adventurous: 'a feather', hardy: 'bare arms', charismatic: 'a sash' }[t], pic: standingPic('sheet', LOOKS.kerchief, t) }))]} />;
export const sheets: Sheet[] = [
  { title: 'Goods, lying and carried', kinds: ['hands/heap'], note: 'One load is one thing. Meat is a joint with its bone, told from berries by shape as well as colour. Water is a pail. In the arms it is held low, the second beside the first, so that the face stays free from every side.', Show: Goods },
  { title: 'Fires, carts and tools', kinds: ['hands/fire', 'hands/cart', 'hands/lying'], note: 'High while the fire has an hour left, low until it is out, embers for an hour after, then the burnt wood: one the player made stays like that and can be lit again. The flame is one full body, the same by day and over the dark. A sack is plaited where the long grass is, a sheaf of it beside them, a backpack sewn sitting down. A cart with somebody in the shaft is one picture with them, and one that is on a trip to another town has a gold flag.', Show: Made },
  { title: 'What bare hands find, and trees again', kinds: ['hands/sapling'], note: 'Every stone on the ground can be picked up, and there is always another. Sticks come off any bush; one of nothing but sticks stands here and there in the woods. A planted tree is a shoot, then a little tree on a stick, and when it can be cut it is one of the four the land grows itself. Raw meat is red, cooked meat brown.', Show: Found },
  { title: 'Ways and what blocks them', kinds: ['hands/path'], note: 'What a cell of the survey is made of. A cleared way goes over any of them.', Show: Ground },
  { title: 'Signs of a trait', kinds: [], note: 'On everybody drawn in full, until the traits part draws its own.', Show: Signs },
  { title: 'On the buttons: hands', kinds: [], note: 'What the hands do. A good that is lifted or put down is the good itself, with an arrow up or down. The open hand is for a kind without a picture of its own; the page check fails when one is offered.', Show: buttonsOf(icons, true) },
];

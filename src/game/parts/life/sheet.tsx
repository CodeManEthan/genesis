import { GOODS, type Goods } from '../../types.ts';
import { Shelf } from '../../page/Picture.tsx';
import type { Sheet } from '../../page/types.ts';
import { edgePic } from '../../page/stage-canvas.ts';
import { aimPic, bannerPic, barPic, basketPic, dotPic, goalPic, hearthPic, offPic, spotPic, storePic, wornPic } from './art.ts';
import { buttonsOf } from '../../page/Picture.tsx';
import { icons } from './icons.ts';

const STORES: [string, Goods][] = [['empty', {}], ['2 berries', { food: 2 }], ['wood and berries', { wood: 4, food: 4 }], ['meat and hides', { meat: 3, hide: 2, food: 2 }], ['full', Object.fromEntries(GOODS.map((g) => [g, 6]))]];
const Stores = () => <Shelf of={STORES.map(([name, g]) => ({ name, pic: storePic(g, name === 'full') }))} />;
const Baskets = () => <Shelf scale={3} of={([['empty', {}], ['a few berries', { food: 2 }], ['sticks and berries', { withies: 8, food: 3 }], ['full of berries', { food: 10 }], ['full of all sorts', { withies: 12, food: 3, wood: 2, stone: 4 }]] as [string, Goods][]).map(([name, g]) => ({ name, pic: basketPic(g, name.startsWith('full')) }))} />;
const Marks = () => <Shelf of={[
  ...[0, 1, 2, 3].map((k) => ({ name: `next step, beat ${k + 1}`, pic: goalPic(k) })), { name: 'next step, no arrow', pic: goalPic(0, false) },
  { name: 'one of the first two', pic: dotPic(false, false) }, { name: 'the one being walked', pic: dotPic(true, true) }, { name: 'a squad, far off', pic: bannerPic(0) }, { name: 'ground worn by feet', pic: wornPic(1) }, { name: 'where a tap sent them', pic: spotPic() }, ...[0, 1, 2, 7].map((k) => ({ name: 'a marked spot is that way, out of the picture', pic: offPic(k) })),
  { name: 'what the first button means, a tree', pic: aimPic() }, { name: 'the same, a store', pic: aimPic(26) }, ...[0, 0.4, 1].map((k) => ({ name: `work, ${Math.round(k * 100)} of 100`, pic: barPic(k) })), { name: 'a town at night, far off', pic: hearthPic() },
]} />;
const Edge = () => <Shelf scale={1} of={(['spring', 'summer', 'autumn', 'winter'] as const).map((s) => ({ name: s, pic: edgePic(s) }))} />;
export const sheets: Sheet[] = [
  { title: 'The store', kinds: ['life/store'], note: 'A platform with what is really in it, up to six of each. Full, it is tied down with a cord.', Show: Stores },
  { title: 'The basket', kinds: ['life/store'], note: 'The first store, woven from sticks. What is in it stands over the rim; full it is heaped and tied down.', Show: Baskets },
  { title: 'Marks on the land', kinds: [], note: 'The page’s own. In the wide view they stand in for people and squads, which would be too small to see, and are drawn so many times larger the further off the view is. The gold ring is the story’s next step, without its arrow close by; the four pale corners are what the first button means; the bar is under the feet of whoever is at a long piece of work.', Show: Marks },
  { title: 'Where the land ends', kinds: [], note: 'Past the last cell, on the left, the same wood goes on over hill after hill into mist, on every side. Painted once for each valley. Nobody can go there.', Show: Edge },
  { title: 'On the buttons: life', kinds: [], note: 'Somebody who cannot walk is carried.', Show: buttonsOf(icons) },
];

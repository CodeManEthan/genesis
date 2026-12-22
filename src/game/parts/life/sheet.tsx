import { GOODS, type Goods } from '../../types.ts';
import { Shelf } from '../../page/Picture.tsx';
import type { Sheet } from '../../page/types.ts';
import { bannerPic, dotPic, goalPic, spotPic, storePic, wornPic } from './art.ts';

const STORES: [string, Goods][] = [['empty', {}], ['2 food', { food: 2 }], ['wood and food', { wood: 4, food: 4 }], ['meat and hides', { meat: 3, hide: 2, food: 2 }], ['full', Object.fromEntries(GOODS.map((g) => [g, 6]))]];
const Stores = () => <Shelf of={STORES.map(([name, g]) => ({ name, pic: storePic(g) }))} />;
const Marks = () => <Shelf of={[
  ...[0, 1, 2, 3].map((k) => ({ name: `next step, beat ${k + 1}`, pic: goalPic(k) })), { name: 'next step, no arrow', pic: goalPic(0, false) },
  { name: 'one of the first two', pic: dotPic(false, false) }, { name: 'the one being walked', pic: dotPic(true, true) }, { name: 'a squad, far off', pic: bannerPic(0) }, { name: 'ground worn by feet', pic: wornPic(1) }, { name: 'where a tap sent them', pic: spotPic() },
]} />;
export const sheets: Sheet[] = [
  { title: 'The store', kinds: ['life/store'], note: 'A platform with what is really in it, up to six of each. The town’s and the pile at the camp are the same picture.', Show: Stores },
  { title: 'Marks on the land', kinds: [], note: 'The page’s own. In the wide view they stand in for people and squads, which would be too small to see.', Show: Marks },
];

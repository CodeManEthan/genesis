import { LOOKS, drawPerson } from '../../../art-people.ts';
import { Shelf, buttonsOf } from '../../page/Picture.tsx';
import type { Pic, Sheet } from '../../page/types.ts';
import { drySample, goldPic, pilePic } from './art.ts';
import { TOOL_PICS, icons } from './icons.ts';

const STEPS = ['used up', 'nearly used up', 'half', 'more than half', 'whole'] as const; const NIGHT = '#33405f';
const at = (big: boolean): Pic => ({ key: `sheet|gold|at|${big ? 1 : 0}`, w: 110, h: 64, ax: 55, ay: 52, draw: (c, x, y) => { goldPic(4, big).draw(c, x, y); drawPerson(c, x - (big ? 30 : 20), y, { look: LOOKS.kerchief, act: 'chop', phase: 0.3, faceRight: true }); } });
const over = (): Pic => ({ key: 'sheet|gold|over', w: 110, h: 64, ax: 55, ay: 52, draw: (c, x, y) => { goldPic(4, true).draw(c, x, y); drawPerson(c, x, y, { look: LOOKS.hood, moving: true, phase: 0.2, faceRight: true }); } });
const Rocks = () => <>{[false, true].map((big) => <Shelf key={String(big)} scale={3} of={[4, 3, 2, 1, 0].map((s) => ({ name: `${big ? 'large' : 'small'}, ${STEPS[s]}`, pic: goldPic(s, big) }))} />)}<Shelf scale={3} of={[{ name: 'by night', pic: goldPic(4, false), ground: NIGHT }, { name: 'somebody breaks gold', pic: at(false) }, { name: 'at the large one', pic: at(true) }, { name: 'walked over', pic: over() }]} /></>;
const Dry = () => <Shelf scale={2} of={[{ name: 'all of it, 8 cells about its middle', pic: drySample(8) }, { name: 'a small piece, closer', pic: drySample(3) }]} />;
const Piles = () => <Shelf scale={3} of={[{ name: 'nothing in it yet', pic: pilePic({}) }, { name: 'some fish', pic: pilePic({ fish: 3 }) }, { name: 'gold alone', pic: pilePic({ gold: 40 }) }, { name: 'goods, tools and gold', pic: pilePic({ wood: 4, fish: 3, hide: 1, gold: 60 }, 2) }, { name: 'much of all', pic: pilePic({ wood: 20, stone: 20, roast: 20, gold: 200 }, 6) }]} />;
const Wares = () => <Shelf scale={2} of={Object.entries(TOOL_PICS).map(([name, pic]) => ({ name: name === 'mallet' ? 'hammer' : name === 'rod' ? 'fishing pole' : name, pic, ground: '#fdf8ef' }))} />;
export const sheets: Sheet[] = [
  { title: 'The gold rock', kinds: [], note: 'Low, with lumps of gold in it: people walk over it. Two small ones lie in each valley and a large one in dry country. With each step there is less stone and less gold. Used up, a few chips show where it will be whole again.', Show: Rocks },
  { title: 'Dry country', kinds: [], note: 'Bare ground with cracks and a few dead straws, laid over the grass as one picture with a frayed edge. The land under it is not changed, and the trees there stay. Only the game draws it.', Show: Dry },
  { title: 'The city’s pile', kinds: ['trade/pile'], note: 'A mat with a white stone at each corner and a gold flag, so that it is not taken for the store beside it. Goods lie on the left and gold on the right, both more the more there is; tools stand behind them.', Show: Piles },
  { title: 'On the buttons: trade', kinds: [], note: 'What can be done with gold, and the signs on the page of a town’s trade.', Show: buttonsOf(icons) },
  { title: 'Tools that are traded', kinds: [], note: 'Beside their names on the page of a town’s trade. Goods have the pictures they have everywhere.', Show: Wares },
];

import { Shelf, buttonsOf } from '../../page/Picture.tsx';
import type { Sheet } from '../../page/types.ts';
import { goldPic } from './art.ts';
import { icons } from './icons.ts';

const STEPS = ['used up', 'nearly used up', 'half', 'more than half', 'whole'] as const;
const Rocks = () => <>{[false, true].map((big) => <Shelf key={String(big)} scale={3} of={[4, 3, 2, 1, 0].map((s) => ({ name: `${big ? 'large' : 'small'}, ${STEPS[s]}`, pic: goldPic(s, big) }))} />)}</>;
export const sheets: Sheet[] = [
  { title: 'The gold rock', kinds: [], note: 'Low, with yellow veins: people walk over it. Two small ones lie in each valley and a large one in dry country. Used up, a few chips show where it will be whole again.', Show: Rocks },
  { title: 'On the buttons: gold', kinds: [], note: 'What can be done with gold.', Show: buttonsOf(icons) },
];

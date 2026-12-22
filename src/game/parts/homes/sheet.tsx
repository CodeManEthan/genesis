import { Shelf } from '../../page/Picture.tsx';
import type { Sheet } from '../../page/types.ts';
import { housePic } from './art.ts';

const Houses = () => <Shelf of={[{ name: 'nobody in', pic: housePic({ seed: 1, lit: false, sleepers: 0, smoke: -1 }) }, { name: 'somebody home', pic: housePic({ seed: 1, lit: true, sleepers: 0, smoke: 0 }) }, { name: 'asleep', pic: housePic({ seed: 2, lit: true, sleepers: 2, smoke: 4 }) }]} />;
export const sheets: Sheet[] = [{ title: 'The house', kinds: ['homes/house'], note: 'The homestead’s house as it is, until the homes part takes it over.', Show: Houses }];

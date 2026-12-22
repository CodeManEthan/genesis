import { Shelf } from '../../page/Picture.tsx';
import type { Sheet } from '../../page/types.ts';
import { housePic } from './art.ts';

const Houses = () => <Shelf of={[{ name: 'nobody in', pic: housePic({ seed: 1, lit: false, asleep: false, smoke: -1 }) }, { name: 'somebody home', pic: housePic({ seed: 1, lit: true, asleep: false, smoke: 0 }) }, { name: 'asleep', pic: housePic({ seed: 2, lit: true, asleep: true, smoke: 4 }) }]} />;
export const sheets: Sheet[] = [{ title: 'The house', kinds: ['homes/house'], note: 'The homestead’s house as it is, until the homes part takes it over. Whoever sleeps in it is not seen from outside; the light in the windows is low.', Show: Houses }];

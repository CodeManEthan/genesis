import { LOOKS, drawPerson } from '../../../art-people.ts';
import { Shelf, buttonsOf } from '../../page/Picture.tsx';
import type { Pic, Sheet } from '../../page/types.ts';
import { rockPic } from './art.ts';
import { icons } from './icons.ts';

const NAMES = ['1 or 2 loads left', '3 or 4', '5 or 6', 'whole: 7 or 8'] as const; const NIGHT = '#33405f';
const at = (step: number): Pic => ({ key: `sheet|iron|at|${step}`, w: 110, h: 64, ax: 55, ay: 52, draw: (c, x, y) => { rockPic(step).draw(c, x, y); drawPerson(c, x - 26, y, { look: LOOKS.kerchief, act: 'chop', phase: 0.3, faceRight: true }); } });
const Rocks = () => <><Shelf scale={3} of={[4, 3, 2, 1].map((s) => ({ name: NAMES[s - 1], pic: rockPic(s) }))} /><Shelf scale={3} of={[...[4, 1].map((s) => ({ name: `${NAMES[s - 1]}, by night`, pic: rockPic(s), ground: NIGHT })), { name: 'somebody breaks iron', pic: at(4) }]} /></>;
export const sheets: Sheet[] = [
  { title: 'The iron rock', kinds: ['iron/rock'], note: 'Blue-gray with bands of rust, so that it is told from every stone that lies about. It gets smaller in four steps. After the last load nothing is drawn until the day it is whole again.', Show: Rocks },
  { title: 'On the buttons: iron', kinds: [], note: 'What can be done with iron.', Show: buttonsOf(icons) },
];

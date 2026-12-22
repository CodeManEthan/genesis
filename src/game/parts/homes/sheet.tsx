import { LOOKS, drawPerson, type PersonState } from '../../../art-people.ts';
import { Shelf } from '../../page/Picture.tsx';
import type { Pic, Sheet, Shift } from '../../page/types.ts';
import { DIPPING, PAIL, ROLL, SITE_WORDS, barrelPic, both, burden, chipsPic, dustPic, housePic, matPic, sitePic, stackPic } from './art.ts';

const NIGHT = '#33405f'; const no = { lit: false, asleep: 0, smoke: -1 } as const;
const Houses = () => <><Shelf of={[
  { name: 'sound', note: 'three beds, nobody in', pic: housePic({ seed: 1, ...no }) }, { name: 'rough', note: 'two beds: holes in the thatch, a board, a prop', pic: housePic({ seed: 1, ...no, rough: true }) },
  ...[1, 2, 3].map((n) => ({ name: `by day, ${n} catching up on sleep`, note: 'smoke, and a pair of boots for each', pic: housePic({ seed: 2, lit: false, asleep: n, smoke: n * 2 }) })), ...[2, 4, 6].map((seed) => ({ name: `another door, ${seed / 2}`, pic: housePic({ seed, ...no }) })),
]} /><Shelf of={[
  { name: 'evening, nobody in yet', pic: housePic({ seed: 1, lit: true, asleep: 0, smoke: -1 }), ground: NIGHT }, ...[1, 2, 3].map((n) => ({ name: `night, ${n} asleep`, pic: housePic({ seed: 1, lit: true, asleep: n, smoke: n }), ground: NIGHT })), { name: 'rough, night, 2 asleep', pic: housePic({ seed: 1, lit: true, asleep: 2, smoke: 5, rough: true }), ground: NIGHT },
]} /></>;
const Site = () => <><Shelf of={SITE_WORDS.map((name, n) => ({ name: `${n}: ${name}`, pic: sitePic(n, 1) }))} /><Shelf of={[0, 3, 8, 11].map((n) => ({ name: `night, ${n}`, pic: sitePic(n, 1), ground: NIGHT }))} /><Shelf of={[...Array.from({ length: 12 }, (_, i) => ({ name: `timber, ${i + 1}`, pic: stackPic(i + 1) })), { name: 'timber, night', pic: stackPic(7), ground: NIGHT }]} /><Shelf of={[...[0, 2, 4].map((f) => ({ name: `a piece drops in, ${f + 1}`, pic: dustPic(f, false) })), { name: 'the last one', pic: dustPic(1, true) }, ...[1, 4, 6].map((f) => ({ name: `chips, ${f}`, pic: chipsPic(f) }))]} /></>;
const Barrels = () => <Shelf scale={4} of={[...(['dry', 'low', 'half', 'full'] as const).map((f) => ({ name: f, pic: barrelPic(f) })), ...(['dry', 'full'] as const).map((f) => ({ name: `${f}, night`, pic: barrelPic(f), ground: NIGHT }))]} />;

const who = (key: string, s: Partial<PersonState>, over?: Shift['over'], mat = false): Pic => ({ key: `sheet|homes|${key}`, w: 64, h: 48, ax: 32, ay: 38, draw: (c, x, y) => { const p: PersonState = { look: LOOKS.kerchief, phase: 0, faceRight: true, ...s }; if (mat) matPic(p.faceRight !== false).draw(c, x, y); drawPerson(c, x, y, p); over?.draw(c, x, y, p); } });
const People = () => <><Shelf scale={4} of={[
  { name: 'rested', pic: who('well', {}) }, { name: 'worn, standing', note: 'bent, hands on the knees', pic: who('worn', { act: 'tired' }) }, { name: 'worn, walking', note: 'head down, short steps', pic: who('drag', { act: 'tired', moving: true, phase: 0.26 }) }, { name: 'worn, with wood', pic: who('wood', { act: 'tired', moving: true, phase: 0.26 }, burden('wood', 2)) }, { name: 'worn, with a backpack', pic: who('pack', { act: 'tired' }, burden('pack', 1)) },
  { name: 'no bed', note: 'it is rolled up on their back', pic: who('roll', {}, ROLL) }, { name: 'no bed, from the front', pic: who('rollf', { view: 'front' }, ROLL) }, { name: 'no bed, from behind', pic: who('rollb', { view: 'back' }, ROLL) }, { name: 'no bed, walking left', pic: who('rolll', { faceRight: false, moving: true, phase: 0.26 }, ROLL) }, { name: 'no bed and worn', pic: who('rollw', { act: 'tired' }, ROLL) },
  { name: 'went without water', note: 'the pail is empty', pic: who('dry', {}, PAIL) }, { name: 'neither bed nor water', pic: who('drr', {}, both(ROLL, PAIL)) },
]} /><Shelf scale={4} of={[
  { name: 'by a fire', note: 'on their mat', pic: who('fire', { act: 'sleep' }, undefined, true) }, { name: 'in the open', note: 'no mat, and they shiver', pic: who('open', { act: 'sleep' }) }, { name: 'without water', pic: who('drysleep', { act: 'sleep' }, PAIL) }, { name: 'by a fire, night', pic: who('fire', { act: 'sleep' }, undefined, true), ground: NIGHT }, { name: 'in the open, night', pic: who('open', { act: 'sleep' }), ground: NIGHT },
  { name: 'drawing water, down', pic: who('dip0', { act: 'tired' }, DIPPING) }, { name: 'drawing water, up', pic: who('dip1', { act: 'tired', phase: 0.6 }, DIPPING) }, { name: 'digging the post holes', pic: who('dig', { act: 'dig', phase: 0.3 }) }, { name: 'building', pic: who('ham', { act: 'hammer', phase: 0.3 }) },
]} /></>;
export const sheets: Sheet[] = [
  { title: 'Houses', kinds: ['homes/house'], note: 'Sound and rough, by day and by night. Smoke comes from the chimney only while somebody is lying down inside, and a pair of boots stands by the door for each of them; whoever sleeps in it is not seen from outside. The houses of a new valley are sound ones.', Show: Houses },
  { title: 'A house going up', kinds: ['homes/site'], note: 'Twelve pieces, each to be told from the one before it, and the timber as a beam for each load. When a piece drops into its place the whole gives a little and dust comes out at its foot, more for the last; chips fly while somebody is at work.', Show: Site },
  { title: 'The water barrel', kinds: ['homes/barrel'], note: 'Dry with its staves split and the dipper thrown down, low, half and full. Water in the arms is on the sheet of goods.', Show: Barrels },
  { title: 'Rested, worn, and without a bed', kinds: [], note: 'What can be told of somebody before anything is opened: worn is a bent back and a slow drag, no bed is a roll on the back, no water an empty pail. A roll is not shown while the arms are full. Whoever sleeps in the open shivers.', Show: People },
];

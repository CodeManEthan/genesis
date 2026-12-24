import { LOOKS, drawPerson, type Look, type PersonState } from '../../../art-people.ts';
import { Shelf } from '../../page/Picture.tsx';
import type { Pic, Sheet, Shift } from '../../page/types.ts';
import { askPic, callOver, layOver, logOver, orderPic, whittleOver } from './art.ts';
import type { Does } from './rules.ts';

const NIGHT = '#33405f'; const WATER = '#6fb8d6';
const who = (key: string, s: Partial<PersonState>, over?: Shift['over'], look: Look = LOOKS.hood): Pic => ({ key: `sheet|lead|${key}`, w: 72, h: 60, ax: 36, ay: 46, draw: (c, x, y) => { const p: PersonState = { look, phase: 0, faceRight: true, ...s }; drawPerson(c, x, y, p); over?.draw(c, x, y, p); } });
const pair = (key: string, dx: number, dy: number, s: Partial<PersonState>, leads = false): Pic => ({ key: `sheet|lead|pair${key}`, w: 112, h: 72, ax: 40, ay: 46, draw: (c, x, y) => { const a: PersonState = { look: LOOKS.cap, phase: 0.26, moving: true, faceRight: true, load: 'shoulder', ...s, ...(leads ? { leader: true } : {}) }; drawPerson(c, x, y, a); logOver(dx, dy).draw(c, x, y, a); drawPerson(c, x + dx, y + dy, { ...a, look: LOOKS.kerchief, phase: 0.76, leader: undefined }); } });
const LEAD = { leader: true } as const;
const Leaders = () => <><Shelf scale={4} of={[
  { name: 'may lead', note: 'a pennant, whoever it is', pic: who('may', LEAD) }, { name: 'may lead, walking', pic: who('walk', { ...LEAD, moving: true, phase: 0.26 }) }, ...[0, 1].map((f) => ({ name: `calls somebody along, ${f + 1}`, pic: who(`call${f}`, { ...LEAD, act: 'wave', phase: f / 2 }, callOver(f)) })), { name: 'one along, and no pennant', pic: who('callp', { act: 'wave' }, callOver(1), LOOKS.topknot) }, { name: 'calls, facing left', pic: who('calll', { ...LEAD, act: 'wave', faceRight: false }, callOver(1)) },
  { name: 'may lead, night', pic: who('may', LEAD), ground: NIGHT }, { name: 'calls, night', pic: who('call1', { ...LEAD, act: 'wave', phase: 0.5 }, callOver(1)), ground: NIGHT },
]} /><Shelf scale={4} of={[
  ...[0, 1, 2, 3].map((f) => ({ name: `whittling, ${f + 1}`, pic: who(`cut${f}`, { ...LEAD, act: 'sit' }, whittleOver(f)) })), { name: 'whittling, facing left', pic: who('cutl', { ...LEAD, act: 'sit', faceRight: false }, whittleOver(2)) }, { name: 'whittling, night', pic: who('cut2', { ...LEAD, act: 'sit' }, whittleOver(2)), ground: NIGHT },
  { name: 'looks at the way ahead', pic: who('ahead', { ...LEAD, view: 'back' }) }, { name: 'looks at the next of them', pic: who('next', { ...LEAD, view: 'front' }) }, { name: 'and the next', pic: who('nexts', { ...LEAD, faceRight: false }) }, { name: 'looks ahead, night', pic: who('ahead', { ...LEAD, view: 'back' }), ground: NIGHT },
  ...[0, 1].map((f) => ({ name: `it is asked about them, ${f + 1}`, pic: ((): Pic => ({ key: `sheet|lead|ask${f}`, w: 72, h: 80, ax: 36, ay: 72, draw: (c, x, y) => { drawPerson(c, x, y, { look: LOOKS.kerchief, faceRight: true, phase: 0 }); askPic(f).draw(c, x, y); } }))() })), { name: 'it is asked, night', pic: askPic(0), ground: NIGHT },
]} /></>;
const LAID = { wood: 'wood', stone: 'stone', food: 'berries', meat: 'meat', fish: 'fish' };
const Loads = () => <><Shelf scale={4} of={[
  ...(Object.keys(LAID) as (keyof typeof LAID)[]).flatMap((g) => [0, 1, 2].map((f) => ({ name: `${LAID[g]} laid down at the water, ${f + 1}`, pic: who(`lay${g}${f}`, { act: 'warm', phase: f / 3 }, layOver(g, f), LOOKS.cap) }))), { name: 'laid down, facing left', pic: who('layl', { act: 'warm', faceRight: false }, layOver('wood', 2), LOOKS.cap) }, { name: 'laid down, night', pic: who('laywood2', { act: 'warm', phase: 2 / 3 }, layOver('wood', 2), LOOKS.cap), ground: NIGHT },
]} /><Shelf of={[
  { name: 'one log, two of them', pic: pair('a', 32, 0, {}) }, { name: 'up the slope', pic: pair('b', 28, 16, {}) }, { name: 'down the slope, facing left', pic: pair('c', -28, 16, { faceRight: false }) }, { name: 'straight up', pic: pair('d', 0, 24, { view: 'back' }) }, { name: 'straight down', pic: pair('e', 0, 24, { view: 'front' }) }, { name: 'the leader carries with them', pic: pair('f', 32, 4, {}, true) }, { name: 'night', pic: pair('a', 32, 0, {}), ground: NIGHT }, { name: 'over the water', pic: pair('g', 32, 0, {}), ground: WATER },
]} /></>;
const ORDERS: [Does, string][] = [['fell', 'fell trees here'], ['forage', 'pick berries here'], ['carry', 'carry from here'], ['act', 'work here'], ['go', 'go here'], ['hold', 'stay here']];
const Marks = () => <><Shelf scale={4} of={ORDERS.flatMap(([d, name]) => [{ name, pic: orderPic(d, false, 0) }, { name: `${name}, night`, pic: orderPic(d, false, 1), ground: NIGHT }])} /><Shelf scale={4} of={[...ORDERS.map(([d, name]) => ({ name: `${name}, in for the night`, note: 'the cloth is wound up', pic: orderPic(d, true, 0) })), { name: 'in for the night, by night', pic: orderPic('fell', true, 0), ground: NIGHT }, { name: 'from the middle view', pic: orderPic('fell', false, 0, true) }, { name: 'middle view, night', pic: orderPic('fell', false, 0, true), ground: NIGHT }, { name: 'middle view, in for the night', pic: orderPic('fell', true, 0, true) }]} /></>;
export const sheets: Sheet[] = [
  { title: 'Whoever leads', kinds: [], note: 'A pennant for everybody who may lead, steered or not. An arm goes up and a call goes out while somebody is asked along. When they have stood for five seconds each has a habit by their number: one whittles a little apart, one looks at the way ahead, one looks from one to the next of the others. A bubble hangs over whoever it is asked about.', Show: Leaders },
  { title: 'Loads of a squad', kinds: [], note: 'At the shallows whoever has more than one load bends and lays the rest down on the bank. Two of a squad who carry wood the same way, a log\'s length apart, have one long log between them, on any slope.', Show: Loads },
  { title: 'The mark of an order', kinds: [], note: 'A stake with a strip of the pennant\'s cloth where an order holds, with an axe, a basket, a bundle, a mallet, two footprints or three stones at its foot. The cloth is wound up while they are in for the night. Seen close and in the middle view, where only the stake is drawn.', Show: Marks },
];

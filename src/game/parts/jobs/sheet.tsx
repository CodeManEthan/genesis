import { LOOKS, drawPerson, type PersonState } from '../../../art-people.ts';
import { Shelf } from '../../page/Picture.tsx';
import type { Pic, Sheet, Shift } from '../../page/types.ts';
import { JOBS } from '../../types.ts';
import { BOW, NOOSE, ROD, begunPic, boatPic, both, longPic, netPic, reachPic, runPic, trade, wellPic } from './art.ts';
import { buttonsOf } from '../../page/Picture.tsx';
import { icons } from './icons.ts';

const NIGHT = '#33405f'; const LEVEL = ['none set', 'from level 5', 'master'] as const;
const who = (key: string, s: Partial<PersonState>, over?: Shift['over']): Pic => ({ key: `sheet|jobs|${key}`, w: 72, h: 52, ax: 36, ay: 40, draw: (c, x, y) => { const p: PersonState = { look: LOOKS.kerchief, phase: 0, faceRight: true, ...s }; drawPerson(c, x, y, p); over?.draw(c, x, y, p); } });
const Trades = () => <>{JOBS.map((j) => <Shelf key={j} scale={4} of={[...([0, 1, 2] as const).map((l) => ({ name: `${j}, ${LEVEL[l]}`, note: l === 2 ? 'the hat too' : l ? 'an apron' : 'nothing on them', pic: who(`${j}${l}`, {}, trade(j, l)) })),
  { name: 'from the front', pic: who(`${j}f`, { view: 'front' }, trade(j, 2)) }, { name: 'from behind', pic: who(`${j}b`, { view: 'back' }, trade(j, 2)) }, { name: 'walking left', pic: who(`${j}w`, { faceRight: false, moving: true, phase: 0.26 }, trade(j, 2)) }, { name: 'from level 5, night', pic: who(`${j}1`, {}, trade(j, 1)), ground: NIGHT }, { name: 'master, night', pic: who(`${j}2`, {}, trade(j, 2)), ground: NIGHT }]} />)}</>;
const At = () => <Shelf scale={4} of={[
  { name: 'fishing', pic: who('rod', { act: 'sit' }, ROD) }, { name: 'something bites', pic: who('bite', { act: 'sit', phase: 0.9 }, ROD) }, { name: 'a master fishing', pic: who('rodm', { act: 'sit' }, both(trade('fisher', 2), ROD)) }, { name: 'setting snares', pic: who('noose', { act: 'sit' }, NOOSE) },
  { name: 'a bow on the back', pic: who('bow', {}, both(trade('hunter', 2), BOW)) }, { name: 'making something sound', pic: who('mend', { act: 'hammer', phase: 0.3 }, trade('builder', 1)) }, { name: 'rowing', pic: who('row', { act: 'pole', phase: 0.3 }) }, { name: 'fishing, night', pic: who('rod', { act: 'sit' }, ROD), ground: NIGHT }, { name: 'with a bow, night', pic: who('bow', {}, both(trade('hunter', 2), BOW)), ground: NIGHT },
]} />;
const Much = (['many', 'few', 'none'] as const); const Land = () => <><Shelf scale={3} of={[...Much.map((m) => ({ name: `fish: ${m}`, pic: reachPic(m) })), { name: 'fish, night', pic: reachPic('many'), ground: NIGHT }]} /><Shelf scale={3} of={[...Much.map((m) => ({ name: `game: ${m}`, pic: runPic(m) })), { name: 'game, night', pic: runPic('many'), ground: NIGHT }]} /></>;
const Fine = () => <><Shelf of={[{ name: 'the well', pic: wellPic() }, { name: 'the well, night', pic: wellPic(), ground: NIGHT }, { name: 'the great net', pic: netPic() }, { name: 'the great net, night', pic: netPic(), ground: NIGHT }]} />
  <Shelf of={[...[0, 1, 2, 3, 4].map((n) => ({ name: `boat, ${n} loads`, pic: boatPic(n) })), { name: 'boat, night', pic: boatPic(0), ground: NIGHT }]} />
  <Shelf of={[{ name: 'the long house', note: 'eight beds', pic: longPic(false, 0, -1) }, { name: 'evening, nobody in yet', pic: longPic(true, 0, -1), ground: NIGHT }, { name: 'night, some asleep', pic: longPic(true, 1, 3), ground: NIGHT }, { name: 'night, full', pic: longPic(true, 2, 5), ground: NIGHT }]} />
  {(['well', 'net', 'boat', 'longhouse'] as const).map((k) => <Shelf key={k} of={[...[0, 1, 2, 3].map((n) => ({ name: `${k === 'longhouse' ? 'long house' : k}, begun ${n + 1}`, pic: begunPic(k, n) })), { name: 'begun, night', pic: begunPic(k, 2), ground: NIGHT }]} />)}</>;
export const sheets: Sheet[] = [
  { title: 'Professions', kinds: [], note: 'Five professions. Whoever is one, from level 5 on, wears an apron in its colour with its sign on it; a master, at level 10, wears the hat with the golden feather too. Somebody at level 5 with none set wears neither. Bent over work the apron is not drawn, and the hat only on whoever stands or sits. Nobody else in the valley wears either. The levels between are not seen on anybody: the card says them.', Show: Trades },
  { title: 'At their trade', kinds: [], note: 'The tool says what they are at. A bow is drawn on the back of whoever has one. Felling, berries and building are drawn by the parts they belong to.', Show: At },
  { title: 'Fish and game', kinds: ['jobs/reach', 'jobs/run'], note: 'How much is there can be told from the fish on the stick and the hares on the run: many, few, none. Neither is drawn in the wide view.', Show: Land },
  { title: 'What a hunter, a fisher and a builder make', kinds: ['jobs/well', 'jobs/net', 'jobs/boat', 'jobs/longhouse'], note: 'A boat takes a fisher; the net, the well and the long house take a master. Each in four steps while it is being made, and finished. Rough and sound houses are on the sheet of houses. Not made yet, and so not here: dried and smoked food, kept seed, hide clothes and the winter coat, because nothing in the valley asks for them so far.', Show: Fine },
  { title: 'On the buttons: trades', kinds: [], note: 'What a trade does.', Show: buttonsOf(icons) },
];

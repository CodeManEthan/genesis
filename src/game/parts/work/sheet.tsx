import { LOOKS, drawPerson, type PersonState } from '../../../art-people.ts';
import { GOODS } from '../../types.ts';
import { Shelf } from '../../page/Picture.tsx';
import type { Pic, Sheet, Shift } from '../../page/types.ts';
import { PEG_WORDS, PIECE_WORDS, PLAITING, STAGE_WORDS, flying, goodPic, knotPic, pegPic, piecePic, roadPic, stretchPic, yoke, type Stage } from './art.ts';
import { buttonsOf } from '../../page/Picture.tsx';
import { icons } from './icons.ts';

const NIGHT = '#33405f'; const CREAM = '#fdf8ef'; const STAGES = [0, 1, 2, 3] as const satisfies readonly Stage[];
const Yard = () => <>{[false, true].map((done) => <Shelf key={String(done)} of={PIECE_WORDS.map((name, k) => ({ name: `${k + 1}: ${name}`, note: done ? 'done over' : undefined, pic: piecePic(k, done) }))} />)}<Shelf of={PIECE_WORDS.map((name, k) => ({ name: `night, ${name}`, pic: piecePic(k, k % 2 === 1), ground: NIGHT }))} /></>;
const Peg = () => <Shelf scale={4} of={[undefined, NIGHT].flatMap((ground) => PEG_WORDS.map((name, i) => ({ name: ground ? `${name}, night` : name, pic: pegPic(i), ground })))} />;

/** A bit of the way, drawn as text: `x` is a cell of it. */
const bit = (...rows: string[]): Pic => roadPic(0, 0, (u, v) => rows[v - 1]?.[u] === 'x');
const LAID: [string, Pic][] = [
  ['straight across', bit('', '', 'xxxxxxxxxx')], ['up and down', roadPic(0, 0, (u) => u === 3)], ['slanting', roadPic(0, 0, (u, v) => u === v)], ['the other slant', roadPic(0, 0, (u, v) => u + v === 7)], ['turning', bit('', '', 'xxxx', '....x', '.....x', '.....x', '.....x', '.....x', '.....x')], ['parting', bit('', '...x', '...x', 'xxxxxxxxxx', '....x', '.....x', '......x', '.......x', '........x')],
  ['two cells wide', bit('', '', 'xxxxxxxxxx', 'xxxxxxxxxx')], ['three', bit('', '', 'xxxxxxxxxx', 'xxxxxxxxxx', 'xxxxxxxxxx')], ['four', bit('', 'xxxxxxxxxx', 'xxxxxxxxxx', 'xxxxxxxxxx', 'xxxxxxxxxx')], ['partly widened', bit('', '', 'xxxxxxxxxx', 'xxxx')], ['where it ends for now', bit('', '', 'xxxx')], ['a first cell', bit('', '', '...x')],
];
const Way = () => <><Shelf of={LAID.map(([name, pic]) => ({ name, pic }))} /><Shelf of={[0, 4, 5, 7].map((i) => ({ name: `night, ${LAID[i][0]}`, pic: LAID[i][1], ground: NIGHT }))} /><Shelf scale={1} of={[0, 2, 5, 7].map((i) => ({ name: `from far off, ${LAID[i][0]}`, pic: LAID[i][1] }))} /></>;
const Stretch = () => <>{(['stone', 'wood'] as const).map((of) => <Shelf key={of} of={[...STAGES.map((k) => ({ name: `${of}, ${STAGE_WORDS[k]}`, pic: stretchPic(k, of, 1, 0) })), ...STAGES.map((k) => ({ name: `${of}, night, ${STAGE_WORDS[k]}`, pic: stretchPic(k, of, 1, 0), ground: NIGHT }))]} />)}<Shelf of={([['slanting', 1, 1], ['the other slant', -1, 1], ['up and down', 0, 1], ['one cell', 0, 0]] as const).flatMap(([name, du, dv], i) => STAGES.map((k) => ({ name: `${name}, ${STAGE_WORDS[k]}`, pic: stretchPic(k, i % 2 ? 'wood' : 'stone', du, dv) })))} /></>;

const who = (key: string, s: Partial<PersonState>, over: NonNullable<Shift['over']>): Pic => ({ key: `sheet|work|${key}|${over.key}`, w: 72, h: 48, ax: key === 'sl' ? 46 : 36, ay: 38, draw: (c, x, y) => { const p: PersonState = { look: LOOKS.kerchief, phase: 0, faceRight: true, ...s }; drawPerson(c, x, y, p); over.draw(c, x, y, p); } });
const VIEWS = [['walking right', { faceRight: true }], ['walking left', { faceRight: false }], ['toward the front', { view: 'front' }], ['away', { view: 'back' }]] as const;
const FULL = ['empty', 'one full', 'both full'] as const; const step = { moving: true, phase: 0.26 } as const;
const Yoke = () => <><Shelf scale={4} of={[...FULL.flatMap((f, n) => VIEWS.map(([name, s], i) => ({ name: `${f}, ${name}`, pic: who(`y${i}`, { ...s, ...step }, yoke(n)) }))), ...FULL.map((f, n) => ({ name: `standing, ${f}`, pic: who('st', { look: LOOKS.topknot }, yoke(n)) }))]} />
  <Shelf scale={4} of={[...([0, 0.13, 0.26, 0.38, 0.51, 0.63, 0.76, 0.88] as const).map((phase, i) => ({ name: `a step, ${i + 1}`, pic: who(`w${i}`, { moving: true, phase }, yoke(2)) })), { name: 'worn, both full', pic: who('t', { act: 'tired' }, yoke(2)) }, { name: 'worn, empty', pic: who('t', { act: 'tired' }, yoke(0)) }, { name: 'with a torch', pic: who('to', { torch: 1 }, yoke(0)) }, { name: 'in the shallows', pic: who('wa', { wade: 'knee' }, yoke(0)) }, { name: 'set down to eat', pic: who('sit', { act: 'sit' }, yoke(0)) }, { name: 'set down to sleep', pic: who('sl', { act: 'sleep' }, yoke(0)) }, { name: 'set down to fell', pic: who('ch', { act: 'chop', phase: 0.3 }, yoke(0)) }]} />
  <Shelf scale={4} of={VIEWS.map(([name, s], i) => ({ name: `night, ${name}`, pic: who(`y${i}`, { ...s, ...step }, yoke(i % 2 ? 0 : 2)), ground: NIGHT }))} /></>;
const at = [0.01, 0.26, 0.51, 0.76] as const;
const Working = () => <Shelf scale={4} of={[{ name: 'plaiting a yoke, one', pic: who('p0', { act: 'sit' }, PLAITING) }, { name: 'plaiting a yoke, two', pic: who('p1', { act: 'sit', phase: 1 }, PLAITING) }, { name: 'plaiting, night', pic: who('p0', { act: 'sit' }, PLAITING), ground: NIGHT },
  ...at.map((phase, i) => ({ name: `at the yard, ${i + 1}`, pic: who(`h${i}`, { act: 'hammer', phase }, flying('chips')) })), { name: 'at the yard, night', pic: who('h1', { act: 'hammer', phase: 0.76 }, flying('chips')), ground: NIGHT }, ...at.map((phase, i) => ({ name: `digging the way, ${i + 1}`, pic: who(`d${i}`, { act: 'dig', phase }, flying('dust')) })), ...at.map((phase, i) => ({ name: `bedding it, ${i + 1}`, pic: who(`b${i}`, { act: 'hammer', phase }, flying('dust')) })), { name: 'digging, night', pic: who('d2', { act: 'dig', phase: 0.76 }, flying('dust')), ground: NIGHT }]} />;
const Small = () => <>{([3, 2] as const).map((scale) => <Shelf key={scale} scale={scale} of={[...GOODS.map((g) => ({ name: g, pic: goodPic(g), ground: CREAM })), { name: 'a knot', note: 'set by hand', pic: knotPic, ground: CREAM }]} />)}<Shelf scale={3} of={[...GOODS.map((g) => ({ name: `${g}, night`, pic: goodPic(g), ground: NIGHT })), { name: 'a knot, night', pic: knotPic, ground: NIGHT }]} /></>;

export const sheets: Sheet[] = [
  { title: 'The yard', kinds: ['work/yard'], note: 'Twenty-four small pieces, one after another, round about a store. From the twenty-fifth on the first are done over: better wood or stone, something added, and flowers at the foot. None of them can be used.', Show: Yard },
  { title: 'The measure by the store', kinds: [], note: 'A marked post with a red peg. It stands as high as the store is full against the numbers of the town, by the less full of food and wood, in four steps.', Show: Peg },
  { title: 'The great way', kinds: ['work/road'], note: 'Packed earth between two edges of stone, one picture for eight cells by eight. It joins from cell to cell, straight and slanting, and grows wider as cells come beside it. In the wide view it is a road.', Show: Way },
  { title: 'A stretch of the way in hand', kinds: [], note: 'Two cells at a time and four stages, a quarter of the work each: pegged out with a cord, dug, bedded with what was brought, nearly laid.', Show: Stretch },
  { title: 'The yoke', kinds: [], note: 'Along one shoulder from the side, across both from the front and from behind. The pails hang empty or full. Whoever sits, sleeps or works has set it down behind them.', Show: Yoke },
  { title: 'At work for the town', kinds: [], note: 'Winding withies round a yoke, sitting; at a piece of the yard, with chips; digging a stretch of the way and bedding it, with dust.', Show: Working },
  { title: 'Goods, small', kinds: [], note: 'Twelve pixels each, for a line of the panel, at three and at two times their size. The knot marks a number that somebody has set.', Show: Small },
  { title: 'On the buttons: work', kinds: [], note: 'What a town is paved and carried with.', Show: buttonsOf(icons) },
];

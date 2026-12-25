import { NIGHT as LOW } from '../../../light.ts';
import { LOOKS, drawPerson, type Look, type PersonState } from '../../../art-people.ts';
import { TRADES, type Trade } from '../../types.ts';
import { JOB } from '../../page/words.ts';
import { Shelf, buttonsOf } from '../../page/Picture.tsx';
import type { Pic, Sheet } from '../../page/types.ts';
import { lonerPic, smallLoad, twoPic, type Mood } from './art.ts';
import { icons } from './icons.ts';

const WHO: Record<Trade, Look> = { builder: LOOKS.cap, hunter: LOOKS.hood, fisher: LOOKS.straw, forager: LOOKS.kerchief };
const night = (p: Pic, shine?: Pic): Pic => ({ ...p, key: `sheet|${p.key}|n`, draw: (c, x, y) => { p.draw(c, x, y); c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${LOW.join(',')})`; c.fillRect(x - p.ax, y - p.ay, p.w, p.h); c.restore(); shine?.draw(c, x, y); } });
const loner = (trade: Trade, mood: Mood, shine = false): Pic => lonerPic({ trade, look: WHO[trade], key: trade, mood, frame: 2 }, shine);
const MOODS: [Mood, string][] = [['work', 'by day, nobody near'], ['wave', 'somebody comes'], ['rest', 'after dark'], ['walk', 'on the way to another spot']];
const Found = () => <>{TRADES.map((j) => <Shelf key={j} of={[...MOODS.map(([m, note]) => ({ name: `${JOB[j]}, ${m}`, note, pic: loner(j, m) })), { name: `${JOB[j]}, night`, note: 'by the small fire', pic: night(loner(j, 'rest'), loner(j, 'rest', true)) }]} />)}</>;
const kid = (key: string, age: Look['age'], s: Partial<PersonState> = {}, load?: 'sticks' | 'berries' | 'other'): Pic => ({ key: `sheet|family|${key}`, w: 48, h: 52, ax: 24, ay: 40, draw: (c, x, y) => { const p: PersonState = { look: { ...LOOKS.kerchief, age }, faceRight: true, phase: 0, ...s }; drawPerson(c, x, y, p); if (load) smallLoad(load).draw(c, x, y, p); } });
const Young = () => <Shelf of={[
  { name: 'under two years', note: 'stays at home', pic: kid('small', 'small') }, { name: 'walking', pic: kid('small-w', 'small', { moving: true, phase: 0.3 }) }, { name: 'two to five', note: 'goes along with somebody', pic: kid('child', 'child') }, { name: 'gathering', pic: kid('child-g', 'child', { act: 'gather' }) },
  { name: 'with berries', pic: kid('child-f', 'child', {}, 'berries') }, { name: 'with sticks', note: 'four, tied together', pic: kid('child-l', 'child', {}, 'sticks') }, { name: 'with anything else', pic: kid('child-o', 'child', {}, 'other') }, { name: 'grown', note: 'the same clothes', pic: kid('grown', undefined) }, { name: 'a child, night', pic: night(kid('child-n', 'child')) },
  { name: 'a couple', note: 'when neither has anything to do', pic: twoPic(LOOKS.cap, LOOKS.straw) }, { name: 'a couple, evening', pic: night(twoPic(LOOKS.cap, LOOKS.straw)) },
]} />;
export const sheets: Sheet[] = [
  { title: 'People to find', kinds: ['family/loner'], note: 'Four trades, told by the apron, what is in the hand and what stands beside them: a plank on trestles, a hide in its frame, fish on a line, a bed of plants. By day at their trade, waving at whoever comes, by night at their small fire, and on the way for those who move about. Not in the wide view.', Show: Found },
  { title: 'Children and couples', kinds: [], note: 'Two sizes of child by the years, with one small load, berries or four sticks and never wood, and grown in the same clothes. A couple with nothing to do sits on one log. There is no picture yet of parents holding a child, nor of a child in bed: whoever is in bed is not seen.', Show: Young },
  { title: 'On the buttons: people', kinds: [], note: 'Talking to somebody, and giving them what they want.', Show: buttonsOf(icons) },
];

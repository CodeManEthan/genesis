import { LOOKS, drawPerson, type PersonState } from '../../../art-people.ts';
import { Shelf, buttonsOf } from '../../page/Picture.tsx';
import type { Pic, Sheet } from '../../page/types.ts';
import type { DeerPose } from './art.ts';
import { icons } from './icons.ts';
import { deerPic, flyingPic, heardPic } from './paint.ts';

type Tile = { name: string; note?: string; pic: Pic }; const NIGHT = 'rgba(24,30,84,0.62)';
const dark = (t: Tile): Tile => ({ name: `${t.name}, by night`, pic: { ...t.pic, key: `${t.pic.key}|night`, draw: (c, x, y) => { c.fillStyle = '#8ed09f'; c.fillRect(x - t.pic.ax, y - t.pic.ay, t.pic.w, t.pic.h); t.pic.draw(c, x, y); c.fillStyle = NIGHT; c.fillRect(x - t.pic.ax, y - t.pic.ay, t.pic.w, t.pic.h); } } });
const both = (l: Tile[]): Tile[] => [...l, ...l.map(dark)]; const pic = (key: string, w: number, h: number, up: number, draw: Pic['draw']): Pic => ({ key: `sheet|deer|${key}`, w, h, ax: w >> 1, ay: Math.round(h * up), draw });
const POSES: [DeerPose, string, string?][] = [['eat', 'it eats', 'the time to come nearer'], ['calm', 'it looks about'], ['up', 'it heard something', 'time to stand still'], ['walk', 'it walks'], ['run', 'it runs'], ['down', 'hit', 'gone after three seconds']];
const Poses = () => <Shelf of={both([...POSES.flatMap(([p, name, note]) => [{ name, note, pic: deerPic(p, true, 0, false) }, { name: `${name}, with antlers`, pic: deerPic(p, true, 0, true) }]), { name: 'the other way', pic: deerPic('eat', false, 0, true) }, ...[1, 2, 3].map((f) => ({ name: `a stride, ${f + 1} of 4`, pic: deerPic('walk', true, f, false) })), ...[1, 2, 3].map((f) => ({ name: `a bound, ${f + 1} of 4`, pic: deerPic('run', true, f, false) })), { name: 'a bite', pic: deerPic('eat', true, 1, false) }])} />;
const who = (key: string, s: Partial<PersonState>, more?: Pic['draw']): Pic => pic(key, 170, 74, 0.86, (c, x, y) => { drawPerson(c, x - 55, y, { look: LOOKS.kerchief, faceRight: true, phase: 0.2, ...s }); more?.(c, x, y); });
const Hunt = () => <Shelf scale={2} of={both([
  { name: 'the mark over one that heard something', pic: pic('heard', 80, 80, 0.88, (c, x, y) => { deerPic('up', true, 0, false).draw(c, x, y); heardPic(0).draw(c, x + 15, y - 38); }) }, { name: 'somebody sneaks', pic: who('sneak', { act: 'tired' }, (c, x, y) => deerPic('eat', true, 0, true).draw(c, x + 45, y)) },
  { name: 'about to throw', pic: who('aim', { spear: 'level' }, (c, x, y) => deerPic('eat', true, 0, true).draw(c, x + 45, y)) }, { name: 'the spear on its way', pic: who('fly', {}, (c, x, y) => { flyingPic(1, 0, false).draw(c, x - 8, y - 23); deerPic('eat', true, 0, true).draw(c, x + 45, y); }) }, { name: 'an arrow', pic: who('arrow', {}, (c, x, y) => { flyingPic(1, 0, true).draw(c, x - 8, y - 23); deerPic('eat', true, 0, false).draw(c, x + 45, y); }) },
])} />;
export const sheets: Sheet[] = [
  { title: 'Deer', kinds: ['deer/deer'], note: 'Every pose, by day and by night. They stand, eat, look about, walk from one spot to the next, look up when they hear somebody, and run. In the wide view they are not shown, and there are no young ones.', Show: Poses },
  { title: 'The hunt', kinds: [], note: 'Whoever comes slowly gets near enough to throw. A hunter bends low, and what is thrown is seen in the air.', Show: Hunt },
  { title: 'On the buttons: deer', kinds: [], note: 'What can be done about them.', Show: buttonsOf(icons) },
];

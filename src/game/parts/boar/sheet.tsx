import type { BoarPose } from '../../../art-beasts.ts';
import { LOOKS, drawPerson, type PersonState } from '../../../art-people.ts';
import { drawGood } from '../../page/goods.ts';
import { Shelf } from '../../page/Picture.tsx';
import type { Pic, Sheet } from '../../page/types.ts';
import { drawBow } from './art.ts';
import { boarPic, bushPic, deerPic, eyesPic, groundPic, hidePic, holePic, hurdlePic, linePic, nextPic, rimPic, spotPic, starsPic } from './paint.ts';
import { buttonsOf } from '../../page/Picture.tsx';
import { icons } from './icons.ts';

type Tile = { name: string; note?: string; pic: Pic; ground?: string }; const NIGHT = 'rgba(24,30,84,0.62)';
/** The same picture with the dark over it, and whatever shines in it. */
const dark = (t: Tile & { shine?: Pic }): Tile => ({ name: `${t.name}, by night`, pic: { ...t.pic, key: `${t.pic.key}|night`, draw: (c, x, y) => { c.fillStyle = '#8ed09f'; c.fillRect(x - t.pic.ax, y - t.pic.ay, t.pic.w, t.pic.h); t.pic.draw(c, x, y); c.fillStyle = NIGHT; c.fillRect(x - t.pic.ax, y - t.pic.ay, t.pic.w, t.pic.h); t.shine?.draw(c, x, y); } } });
const both = (l: (Tile & { shine?: Pic })[]): Tile[] => [...l, ...l.map(dark)];
const pic = (key: string, w: number, h: number, up: number, draw: Pic['draw']): Pic => ({ key: `sheet|boar|${key}`, w, h, ax: w >> 1, ay: Math.round(h * up), draw });

const POSES: [BoarPose, string, string?][] = [['stand', 'he stands', 'and as he walks'], ['warn', 'he scrapes', 'he will charge'], ['charge', 'he charges'], ['dazed', 'dazed', 'a spear gets in now'], ['root', 'he eats'], ['run', 'driven off'], ['down', 'dead']];
const Him = () => <Shelf of={both([...POSES.map(([p, name, note]) => ({ name, note, pic: boarPic(p, true, 0), shine: eyesPic(p, true) })), { name: 'stars over him', note: 'while he is dizzy, over the trees and the dark', pic: { ...starsPic(0), key: 'sheet|boar|stars', draw: (c, x, y) => { boarPic('dazed', true, 0).draw(c, x - 6, y); starsPic(0).draw(c, x, y); } } as Pic, shine: starsPic(0) }, ...[1, 2, 3].map((f) => ({ name: `running, ${f + 1} of 4`, pic: boarPic('charge', false, f, 4), shine: eyesPic('charge', false) }))])} />;

const CELLS: [number, number][] = []; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) if (u * u + v * v <= 20) CELLS.push([u, v]); const his = CELLS.filter(([u]) => u <= 0); const free = CELLS.filter(([u]) => u > 0);
const line = (n: number, u = 0): Pic['draw'] => (c, x, y) => { for (let v = -4; v <= 4; v++) if (Math.abs(v) > 4 - n) hurdlePic(false, 5).draw(c, x + u * 16, y + v * 8); };
const Ground = () => <Shelf scale={2} of={both([
  { name: 'his ground', note: 'the grass round it is safe', pic: groundPic(CELLS, 1, 5) }, { name: 'once he is gone', pic: groundPic(CELLS, 0.2, 5) }, { name: 'its edge', note: 'over the dark', pic: rimPic(CELLS, 'sheet'), shine: rimPic(CELLS, 'sheet') },
  { name: 'fenced off', note: 'the half behind the hurdles is free', pic: pic('fenced', 200, 130, 0.5, (c, x, y) => { groundPic(free, 0.2, 5).draw(c, x, y); groundPic(his, 1, 5).draw(c, x, y); line(5)(c, x, y); boarPic('stand', true, 0).draw(c, x - 40, y + 4); }) },
  { name: 'where he will run', note: 'while he scrapes', pic: pic('run', 220, 130, 0.5, (c, x, y) => { groundPic(CELLS, 1, 5).draw(c, x, y); linePic(80, 20, 0).draw(c, x - 40, y - 6); boarPic('warn', true, 2).draw(c, x - 40, y - 6); drawPerson(c, x + 24, y + 10, { look: LOOKS.cap, faceRight: false }); }) },
])} />;
const Bushes = () => <Shelf of={both([4, 3, 2, 1, 0].map((n) => ({ name: n ? `${n} pickings on it` : 'picked bare', pic: bushPic(n, 1) })).concat([2, 3, 4].map((s) => ({ name: `another, ${s} of 4`, pic: bushPic(4, s) }))))} />;
const Hurdles = () => <Shelf of={both([...[1, 2, 3, 4, 5].flatMap((b) => [{ name: `across, ${b} of 5`, pic: hurdlePic(true, b) }, { name: `down, ${b} of 5`, pic: hurdlePic(false, b) }]), { name: 'where the next one goes', pic: nextPic(true) }, { name: 'the same, down', pic: nextPic(false) }, { name: 'and the others', pic: nextPic(true, false) }, { name: 'where to stand for it', pic: spotPic(0) }, { name: 'nine across', pic: pic('nine', 190, 50, 0.7, (c, x, y) => { for (let u = -4; u <= 4; u++) hurdlePic(true, 5).draw(c, x + u * 16, y); }) }])} />;
const who = (key: string, s: Partial<PersonState>, more?: Pic['draw']): Pic => pic(key, 84, 60, 0.8, (c, x, y) => { drawPerson(c, x, y, { look: LOOKS.kerchief, phase: 0.2, ...s }); more?.(c, x, y); });
const People = () => <Shelf of={both([
  { name: 'picking', pic: who('pick', { act: 'gather' }, (c, x, y) => bushPic(3, 2).draw(c, x + 24, y - 3)) }, { name: 'setting a hurdle', pic: who('hurdle', { act: 'hammer' }) }, { name: 'filling a hole', pic: who('fill', { act: 'dig' }) },
  ...[-2, 3, 7].map((dx, i) => ({ name: `the thrust, ${i + 1} of 3`, pic: who(`thrust|${i}`, { spear: 'level' as const }), dx })).map(({ dx, ...t }) => ({ ...t, pic: { ...t.pic, draw: (c, x, y) => t.pic.draw(c, x + dx, y) } as Pic })),
  ...[0, 1, 2, 3].map((i) => ({ name: `a bow, ${i + 1} of 4`, pic: who(`bow|${i}`, {}, (c, x, y) => drawBow(c, x, y, { look: LOOKS.kerchief }, i / 3)) })), { name: 'he ran into them', pic: who('hurt', { act: 'hurt' }) },
  ...(['side', 'front', 'back'] as const).map((view) => ({ name: `the hide, worn, ${view}`, pic: who(`worn|${view}`, { worn: 'hide', ...(view === 'side' ? {} : { view }) }) })),
])} />;
const Left = () => <Shelf of={both([{ name: 'the hide', pic: hidePic('hide') }, { name: 'a pelt taken off', pic: hidePic('pelt') }, { name: 'meat', pic: pic('meat', 40, 30, 0.7, (c, x, y) => { drawGood(c, x - 6, y, 'meat'); drawGood(c, x + 8, y + 3, 'meat'); }) }, { name: 'a hole in a field', pic: holePic }, { name: 'deer at dusk', note: 'once he is gone', pic: deerPic(1, true, 5) }, { name: 'the other', pic: deerPic(0, false, 4) }])} />;

export const sheets: Sheet[] = [
  { title: 'The boar', kinds: ['boar/boar'], note: 'Every state he can be in, by day and by night. He turns to whoever comes close, scrapes before he runs, and never leaves his ground after anybody.', Show: Him },
  { title: 'His ground', kinds: [], note: 'Torn up, with thrown turf along its edge: that is where it ends. While he scrapes, the line he will run along is on it.', Show: Ground },
  { title: 'The berries in the thicket', kinds: ['boar/bush'], note: 'Four pickings on each at most.', Show: Bushes },
  { title: 'The fence', kinds: ['boar/hurdle'], note: 'Nine hurdles, from the ends to the middle, each woven in five steps.', Show: Hurdles },
  { title: 'People and the boar', kinds: [], note: 'What everybody does here, and what the hide looks like on them.', Show: People },
  { title: 'What he leaves', kinds: ['boar/hide', 'boar/hole'], note: 'The hide and the meat where he fell, a hole in a field, and who comes to the thicket after him.', Show: Left },
  { title: 'On the buttons: the boar', kinds: [], note: 'What can be done about him.', Show: buttonsOf(icons) },
];

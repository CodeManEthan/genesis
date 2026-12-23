import { NIGHT, TINT } from '../../../light.ts';
import type { Ctx } from '../../../art.ts';
import { LOOKS, drawPerson, drawPersonShine, type PersonState } from '../../../art-people.ts';
import { Shelf } from '../../page/Picture.tsx';
import type { Pic, Sheet } from '../../page/types.ts';
import { basketPic, curledPic, deerPic, denPic, denSmokePic, eyesPic, felledPic, floorPic, greatPic, printsPic, roundPic, skinPic, snapPic, spotPic, wolfPic, type PostState, type WolfPose } from './art.ts';
import { buttonsOf } from '../../page/Picture.tsx';
import { icons } from './icons.ts';

type Draw = (c: Ctx, x: number, y: number) => void;
type Tile = { name: string; note: string; pic: Pic; ground: string };
const none: Draw = () => {};
const of = (...p: Pic[]): Draw => (c, x, y) => { for (const q of p) q.draw(c, x, y); };
/** One thing as the page puts it on the screen: by day, and with the night over it, its light on the ground and what shines on top. */
const pair = (name: string, note: string, day: Draw, shine: Draw = none, o: { w?: number; h?: number; foot?: number; r?: number } = {}): Tile[] => [false, true].map((dark) => {
  const w = o.w ?? 88, h = o.h ?? 84; return { name: `${name}, ${dark ? 'night' : 'day'}`, note, ground: '#8ed09f', pic: { key: `sheet|wolves|${name}|${dark}`, w, h, ax: w / 2, ay: h - (o.foot ?? 22), draw: (c, x, y) => {
    day(c, x, y); if (!dark) return; const low = `rgb(${NIGHT.join(',')})`; c.save(); c.globalCompositeOperation = 'multiply';
    if (o.r) { c.save(); c.translate(x, y); c.scale(1, 0.5); const g = c.createRadialGradient(0, 0, 0, 0, 0, o.r); g.addColorStop(0, TINT.fire); g.addColorStop(0.2, TINT.fire); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(-w, -h * 2, w * 2, h * 4); c.restore(); } else { c.fillStyle = low; c.fillRect(x - w, y - h, w * 2, h * 2); }
    c.restore(); shine(c, x, y);
  } } };
});
const wolf = (name: string, note: string, pose: WolfPose, frame = 0): Tile[] => pair(name, note, of(wolfPic(pose, true, frame)), of(eyesPic(pose, 2, true)), { h: 64 });
const den = (name: string, note: string, d: Draw, s: Draw = none): Tile[] => pair(name, note, d, s, { w: 128, h: 112, foot: 24 });
const post = (name: string, note: string, s: PostState): Tile[] => pair(name, note, of(basketPic(s, 1, 'all')), of(basketPic(s, 1, 'shine')), { h: 96, ...(s === 'out' ? {} : { r: 170 }) });
const lying = (name: string, note: string, p: Pic, w = 88): Tile[] => pair(name, note, of(p), none, { w, h: Math.max(56, p.h + 4), foot: Math.max(24, p.h - p.ay + 2) });
const worn = (s: Partial<PersonState>): [Draw, Draw] => { const p: PersonState = { look: LOOKS.kerchief, faceRight: true, phase: 0, worn: 'pelt', ...s }; return [(c, x, y) => drawPerson(c, x, y, p), (c, x, y) => drawPersonShine(c, x, y, p)]; };
const sleeping: Draw = (c, x, y) => { denPic(1, '').draw(c, x, y); curledPic(true, 0).draw(c, x - 6, y + 2); curledPic(false, 1).draw(c, x + 8, y + 6); };

const Wood = () => <Shelf of={[
  ...pair('great tree', 'twice as high as any other', of(floorPic(48, 24, 2), greatPic(2)), none, { w: 112, h: 136, foot: 28 }), ...pair('great tree, another', '', of(floorPic(48, 24, 5), greatPic(5)), none, { w: 112, h: 136, foot: 28 }),
  ...pair('where one was felled', '', of(floorPic(48, 24, 2), felledPic(1)), none, { w: 112, h: 72, foot: 28 }),
  ...den('den, two at home', 'asleep before it by day', sleeping), ...den('den, smoked', 'a fire in the hole, smoke through the roots', of(denPic(1, ''), denSmokePic(3, true)), of(denSmokePic(3, true))), ...den('den, an hour after', '', of(denPic(1, ''), denSmokePic(5, false))),
  ...den('den, shut with stone', '', of(denPic(0, 'stone'))), ...den('den, shut with wood', '', of(denPic(0, 'wood'))),
  ...den('den, empty', 'four deer about it at dusk', (c, x, y) => { denPic(0, '').draw(c, x, y); ([[-44, 6], [-24, 16], [30, 14], [46, 2]] as const).forEach(([dx, dy], i) => deerPic(i === 1 ? 0 : 1, i % 2 === 0, i).draw(c, x + dx, y + dy)); }),
]} />;
const Wolves = () => <Shelf of={[
  ...pair('asleep', 'it breathes', of(curledPic(true, 0)), none, { h: 56 }), ...wolf('stands and looks', 'in the dark only the eyes', 'stand'), ...wolf('walks', '', 'walk', 1), ...wolf('growls', 'low before, hair up, the eyes orange', 'growl'), ...wolf('bites', '', 'bite'), ...wolf('steps back from the light', 'it runs', 'run', 2),
  ...pair('a bite lands', 'three strokes over whoever is bitten', (c, x, y) => { drawPerson(c, x + 8, y, { look: LOOKS.kerchief, faceRight: false, phase: 0 }); wolfPic('bite', true, 0).draw(c, x - 16, y); }, (c, x, y) => { eyesPic('bite', 2, true).draw(c, x - 16, y); snapPic(0).draw(c, x + 8, y); }),
]} />;
const Lights = () => <Shelf of={[...pair('a place for a basket', 'stones and a flag, there from the beginning', of(spotPic()), none, { h: 56 }), ...post('basket, high', 'more than an hour in it', 'high'), ...post('basket, low', 'less than an hour', 'low'), ...post('basket, out', 'black ends', 'out')]} />;
const Left = () => <Shelf of={[
  ...lying('prints', 'on the home bank, the morning after they came over', printsPic(), 112), ...lying('prints round a store', 'far off', roundPic(0), 164), ...lying('prints, closer', '', roundPic(1), 164), ...lying('prints and what was torn', 'they were at the food', roundPic(2), 164),
  ...lying('pelt, lying', '', skinPic('pelt')), ...lying('hide, lying', 'taken off for a pelt', skinPic('hide')), ...lying('coat, lying', 'taken off for a pelt', skinPic('coat')),
  ...pair('pelt, worn', 'from the side', ...worn({})), ...pair('pelt, worn, from before', '', ...worn({ view: 'front' })), ...pair('pelt, worn, from behind', '', ...worn({ view: 'back' })),
]} />;
export const sheets: Sheet[] = [
  { title: 'The deep wood', kinds: ['wolves/den', 'wolves/great'], note: 'Six great trees to a wood, the dark floor they stand on, and the stump where one was felled. The den with its wolves, smoked, shut with stone or with wood, and empty with deer about it from five until eight.', Show: Wood },
  { title: 'Wolves', kinds: ['wolves/wolf'], note: 'Asleep, standing, walking, growling, biting, running. At night only the eyes are seen, and never on lit ground: yellow while they look, orange while they growl.', Show: Wolves },
  { title: 'Lights at the narrows', kinds: ['wolves/post'], note: 'Three places for a basket of wood, marked from the beginning. High while there is more than an hour in it, then low, then out.', Show: Lights },
  { title: 'What wolves leave', kinds: ['wolves/prints', 'wolves/pelt'], note: 'Prints on the home bank, prints round a far store that come closer and are at the food in the end, and skins: the pelt lying and worn, and what was taken off for it.', Show: Left },
  { title: 'On the buttons: the wolves', kinds: [], note: 'What can be done about them.', Show: buttonsOf(icons) },
];

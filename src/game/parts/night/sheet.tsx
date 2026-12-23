import { NIGHT, TINT } from '../../../light.ts';
import type { Ctx } from '../../../art.ts';
import { LOOKS, drawPerson, drawPersonShine, type PersonState } from '../../../art-people.ts';
import { drawFire } from '../../../art-first.ts';
import { Shelf } from '../../page/Picture.tsx';
import type { Pic, Sheet } from '../../page/types.ts';
import { coldPic, farPic, mothPic, postPic, smokePic } from './art.ts';
import { buttonsOf } from '../../page/Picture.tsx';
import { icons } from './icons.ts';

type Draw = (c: Ctx, x: number, y: number) => void;
const W = 88, H = 96;
/** One thing as the page puts it on the screen: by day, and with the night over it, its light on the ground and what shines on top. */
const pair = (name: string, note: string, day: Draw, shine: Draw, r = 0, tint: string = TINT.fire): { name: string; note: string; pic: Pic; ground: string }[] => [false, true].map((dark) => ({ name: `${name}, ${dark ? 'night' : 'day'}`, note, ground: '#8ed09f', pic: { key: `sheet|night|${name}|${dark}`, w: W, h: H, ax: W / 2, ay: H - 22, draw: (c, x, y) => {
  day(c, x, y); if (!dark) return; const low = `rgb(${NIGHT.join(',')})`; c.save(); c.globalCompositeOperation = 'multiply'; if (r) { c.save(); c.translate(x, y); c.scale(1, 0.5); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, tint); g.addColorStop(0.2, tint); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(-W, -H * 2, W * 2, H * 4); c.restore(); } else { c.fillStyle = low; c.fillRect(x - W, y - H, W * 2, H * 2); } c.restore(); shine(c, x, y);
} } }));
const post = (s: Parameters<typeof postPic>[0], shine: boolean): Draw => (c, x, y) => postPic(s, 1, shine).draw(c, x, y);
const none: Draw = () => {};
const who = (s: Partial<PersonState>): PersonState => ({ look: LOOKS.kerchief, faceRight: true, phase: 0, ...s });
const person = (s: Partial<PersonState>, more: Draw = none): [Draw, Draw] => [(c, x, y) => { drawPerson(c, x, y, who(s)); more(c, x, y); }, (c, x, y) => { drawPersonShine(c, x, y, who(s)); more(c, x, y); }];
const fire = (c: Ctx, x: number, y: number): void => drawFire(c, x, y, 'large', 0.35, 'all'); const flame = (c: Ctx, x: number, y: number): void => drawFire(c, x, y, 'large', 0.35, 'shine');

const Posts = () => <Shelf of={[
  ...pair('basket, high', 'an hour or more in it', post('high', false), post('high', true), 170), ...pair('basket, low', 'less than an hour', post('low', false), post('low', true), 170),
  ...pair('basket, just out', 'black ends and ash', post('cold', false), none), ...pair('basket, empty', '', post('empty', false), none),
  ...pair('lamp with oil', '', post('oil', false), post('oil', true), 170, TINT.window), ...pair('lamp, dry', '', post('oil-out', false), none),
  ...pair('moths', '', post('oil', false), (c, x, y) => { post('oil', true)(c, x, y); mothPic(3, 1).draw(c, x, y - 30); }, 170, TINT.window).slice(1),
]} />;
const People = () => <Shelf of={[
  ...pair('torch', '', ...person({ torch: 1 }), 120, TINT.torch), ...pair('torch, nearly out', '', ...person({ torch: 0.3 }), 120, TINT.torch), ...pair('tying sticks', 'without a light', ...person({ act: 'gather', grass: 1 })),
  ...pair('wet and cold', 'breath and drops; they move a pixel to and fro', (c, x, y) => { drawPerson(c, x, y, who({ wet: 1 })); coldPic(4, true).draw(c, x, y); }, (c, x, y) => coldPic(4, true).draw(c, x, y)),
  ...pair('hands held out to a fire', '', (c, x, y) => { drawPerson(c, x - 16, y, who({ act: 'warm' })); fire(c, x + 12, y + 2); }, (c, x, y) => flame(c, x + 12, y + 2), 200),
]} />;
const Far = () => <Shelf of={[
  ...pair('fire with peat in it', 'thick blue smoke', (c, x, y) => { fire(c, x - 12, y); smokePic(3).draw(c, x - 12, y); }, (c, x, y) => { flame(c, x - 12, y); c.save(); c.globalAlpha = 0.6; smokePic(3).draw(c, x - 12, y); c.restore(); }, 200),
  ...pair('a torch from far off', 'one for a squad', none, (c, x, y) => farPic(0, false).draw(c, x, y - 16)).slice(1), ...pair('a fire from far off', '', none, (c, x, y) => farPic(1, true).draw(c, x, y - 16)).slice(1),
]} />;
export const sheets: Sheet[] = [
  { title: 'Lamp posts', kinds: ['night/post'], note: 'A basket for wood, a lantern for oil, each by day and by night. High while there is an hour in it, low until it is out, black ends for an hour after, then empty. Both light five cells. Moths come to either, close by and only in the dark.', Show: Posts },
  { title: 'People in the dark', kinds: [], note: 'A torch gets small before it is out. Somebody wet shivers until a fire or a house is near. Whoever stands by a fire with nothing in their hands holds them out to it. A torch left lying is with the tools.', Show: People },
  { title: 'Smoke, and lights from far off', kinds: [], note: 'Peat on a fire shows by its smoke. In the wide view every fire, every post and every torch outside a squad has its flame, and a squad has one.', Show: Far },
  { title: 'On the buttons: light', kinds: [], note: 'Lights.', Show: buttonsOf(icons) },
];

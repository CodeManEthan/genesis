import { LOOKS, drawPerson, type Look, type PersonState } from '../../../art-people.ts';
import { drawFootbridge, raftSpot } from '../../../art-first.ts';
import { drawBrokenTrunk, drawFallMark, drawNarrows } from '../../../art-river.ts';
import { strip } from '../../../scene.ts';
import { PAL, type Ctx } from '../../../art.ts';
import type { Vec2 } from '../../../types.ts';
import { Shelf } from '../../page/Picture.tsx';
import type { Pic, Sheet } from '../../page/types.ts';
import { cartSeats, drawBrown, drawLog, murky, seats } from './art.ts';
import { FALL, adriftPic, cartAboard, fallPic, impactPic, logPic, raftPic, splashPic, stackPic, trailPic, wadePic, type Fall } from './paint.ts';
import { buttonsOf } from '../../page/Picture.tsx';
import { icons } from './icons.ts';

type Tile = { name: string; note?: string; pic: Pic; ground?: string };
const NIGHT = 'rgba(24,30,84,0.62)'; const WATER = '#6fb8d6';
/** The same picture with the dark over it, as far from any fire. */
const dark = (t: Tile): Tile => ({ ...t, name: `${t.name}, by night`, pic: { ...t.pic, key: `${t.pic.key}|night|${t.ground ?? ''}`, draw: (c, x, y) => { c.fillStyle = t.ground ?? '#8ed09f'; c.fillRect(x - t.pic.ax, y - t.pic.ay, t.pic.w, t.pic.h); t.pic.draw(c, x, y); c.fillStyle = NIGHT; c.fillRect(x - t.pic.ax, y - t.pic.ay, t.pic.w, t.pic.h); } } });
/** Only the middle of a picture that has a lot of air round it. */
const cut = (p: Pic, w: number, h: number, up: number, left = 0): Pic => pic(`cut|${p.key}`, w, h, up, (c, x, y) => p.draw(c, x - left, y));
const both = (l: Tile[]): Tile[] => [...l, ...l.map(dark)];
const pic = (key: string, w: number, h: number, up: number, draw: Pic['draw']): Pic => ({ key: `sheet|river|${key}`, w, h, ax: w >> 1, ay: Math.round(h * up), draw });
/** A piece of the river going down the screen to the right, its middle at (0, 0). */
const REACH: Vec2[] = [[-9, 0], [0, 0], [9, 0]]; const HALF = 0.95;
const river = (c: Ctx): void => { for (const [w, col] of [[1.7, PAL.sand], [1.3, '#c7b48d'], [1, PAL.waterDeep], [0.76, PAL.water], [0.34, PAL.waterLight]] as const) strip(c, REACH, HALF * w, col); };
const here = (c: Ctx, x: number, y: number, f: () => void): void => { c.save(); c.translate(x, y); f(); c.restore(); };

const Stacks = () => <Shelf of={both([...[8, 6, 4, 2].map((n) => ({ name: `${n} wood`, note: n === 8 ? 'as it was left' : undefined, pic: stackPic({ wood: n, withies: 2 }) })), { name: 'the withies are gone', pic: stackPic({ wood: 8 }) }, { name: 'only withies', pic: stackPic({ withies: 2 }) }])} />;

const A = [38, 19] as const; // from the middle of the narrows to the end of the trunk, across the river of this sheet
const narrows = (key: string, draw: (c: Ctx) => void, high: 0 | 1 | 2 = 0): Pic => pic(`narrows|${key}|${high}`, 200, 150, 0.55, (c, x, y) => here(c, x, y, () => { river(c); if (high) drawBrown(c, REACH, HALF, 0, high === 2, [-140, -100, 140, 100]); drawNarrows(murky(c, high), REACH, 0, 0, HALF, 3, 0); draw(c); }));
const over = (c: Ctx, people: [k: number, s: Partial<PersonState> & { look: Look }][], up: number): void => { for (const [k, s] of people) drawPerson(c, Math.round(A[0] * (1 - 2 * k)), Math.round(-A[1] + 2 * A[1] * k) - up, { faceRight: false, phase: 0.2, moving: true, ...s }); };
const TREES = [['oak', 0, 11], ['pine', 1, 23], ['birch', 4, 107], ['willow', 5, 113], ['fir', 6, 127]] as const;
const tree = (kind: Fall['kind'], seed: number, dx = -78, dy = 36): Fall => ({ dx, dy, kind, seed });
const Across = () => <>
  <Shelf scale={2} of={both([
    { name: 'the old one, broken', pic: narrows('old', (c) => drawBrokenTrunk(c, A[0], -A[1], -A[0], A[1], { phase: 0.1 })) },
    { name: 'where it would fall', note: 'on the ground, before anybody has begun', pic: narrows('mark', (c) => drawFallMark(c, A[0], -A[1], { kind: 6, dir: Math.atan2(4 * A[1], -2 * A[0]), reach: Math.hypot(2 * A[0], 4 * A[1]), phase: 0 })) },
    { name: 'across, and two on it', note: 'their feet are 9 above the line', pic: narrows('two', (c) => { drawLog(c, A[0], -A[1], -A[0], A[1], 6, 1); over(c, [[0.3, { look: LOOKS.kerchief, load: 'log' }], [0.62, { look: LOOKS.cap, load: 'sack' }]], 9); }) },
  ])} />
  <Shelf scale={2} of={both(FALL.slice(0, 10).map((f, i) => ({ name: `falling, ${Math.round(f * 100)} of 100`, pic: cut(fallPic(tree(6, 127), i), 200, 130, 0.62) })))} />
  <Shelf scale={2} of={both([0, 1, 2, 3, 4, 5, 6].map((i) => ({ name: `it strikes, ${i + 1} of 7`, pic: cut(impactPic(-38, 19, i), 130, 80, 0.6), ground: WATER })))} />
  <Shelf scale={2} of={both(TREES.flatMap(([name, kind, seed]) => [{ name: `${name}, falling away`, pic: cut(fallPic(tree(kind, seed, 60, -40), 6), 200, 130, 0.7) }, { name: `${name}, down`, pic: cut(logPic(76, 38, kind, 4), 200, 130, 0.4, 60) }]))} />
  <Shelf scale={2} of={both([4, 3, 2, 1, 0].map((n) => ({ name: n === 4 ? 'the first day' : n ? `day ${5 - n}` : 'bare', note: n ? undefined : 'and one that was dragged there', pic: cut(logPic(76, -38, 6, n), 200, 110, 0.7, 60) })))} />
</>;

const steps = [0.03, 0.3, 0.5, 0.7, 0.92];
const bridge = (built: number, walk = false): Pic => narrows(`bridge|${built}|${walk}`, (c) => { drawFootbridge(c, A[0], -A[1], -A[0], A[1], { built, layer: 'deck' }); if (walk) over(c, [[0.4, { look: LOOKS.hood, load: 'sack' }]], 7); drawFootbridge(c, A[0], -A[1], -A[0], A[1], { built, layer: 'rail' }); });
const Bridges = () => <Shelf scale={2} of={both([...steps.map((b, i) => ({ name: `building, ${i + 1} of 5`, pic: bridge(b) })), { name: 'it stands', pic: bridge(1) }, { name: 'somebody on it', note: 'the rail before them', pic: bridge(1, true) }])} />;

const CREW: readonly Look[] = [LOOKS.kerchief, LOOKS.cap, LOOKS.hood]; const DIRS = [0.5, 2.2, -0.9];
const ride = (dir: number, n: number, cart: boolean): Pic => pic(`ride|${dir}|${n}|${cart}`, 130, 110, 0.65, (c, x, y) => {
  trailPic(0, (Math.round((dir / (Math.PI * 2)) * 16) + 16) % 16).draw(c, x, y); raftPic(dir, 8, true, 0, n === 1 && !cart ? { wood: 2 } : {}).draw(c, x, y); const right = Math.cos(dir) >= 0; const at = cartSeats(dir);
  if (cart) { cartAboard(4, 'logs', right, { key: 'sheet', s: { look: CREW[1] } }).draw(c, x + at.cart.dx - (right ? 18 : -18), y + at.cart.dy); if (n > 1) drawPerson(c, x + at.pole.dx, y + at.pole.dy, { look: CREW[0], act: 'pole', faceRight: right, phase: 0.2 }); return; }
  seats(dir, n).forEach((s, i) => drawPerson(c, x + s.dx, y + s.dy, { look: CREW[i], act: i === 0 ? 'pole' : i === 2 ? 'sit' : undefined, faceRight: right, phase: 0.2 }));
});
const Rafts = () => <>
  <Shelf of={both([1, 2, 3, 4, 5, 6, 7].map((n) => ({ name: `being tied, ${n} of 8`, pic: raftPic(0.6, n, false, 0), ground: '#e2cda0' })).concat({ name: 'done, on the sand', pic: raftPic(0.6, 8, false, 0), ground: '#e2cda0' }))} />
  <Shelf of={both([...DIRS.flatMap((d, i) => [1, 2, 3].map((n) => ({ name: `${n} aboard, way ${i + 1}`, pic: ride(d, n, false), ground: WATER }))), ...DIRS.flatMap((d, i) => [{ name: `with a cart, way ${i + 1}`, pic: ride(d, 2, true), ground: WATER }]), { name: 'alone with a cart', pic: ride(0.5, 1, true), ground: WATER }])} />
  <Shelf of={both([{ name: 'high water round it', pic: raftPic(0.6, 8, true, 0, { food: 2 }, 2), ground: '#8d6c45' }, { name: 'a torch by the rail', note: 'for whoever poles with both hands', pic: pic('torch', 110, 90, 0.55, (c, x, y) => { raftPic(0.6, 8, true, 0, {}, 0, true).draw(c, x, y); const [dx, dy] = raftSpot(0.6, 0, 0); drawPerson(c, x + dx, y + dy, { look: CREW[0], act: 'pole', phase: 0.2 }); }), ground: WATER }])} />
</>;

const Taken = () => <>
  <Shelf of={both([0, 1, 2, 3, 4, 5, 6].map((i) => ({ name: `torn away, ${i + 1} of 7`, pic: splashPic(i), ground: WATER })))} />
  <Shelf of={both((['log', 'sticks', 'sack'] as const).flatMap((l) => [0, 2, 4, 6].map((t) => ({ name: `${{ log: 'wood', sticks: 'withies', sack: 'all else' }[l]}, turning ${t / 2 + 1}`, pic: adriftPic(l, t, 1), ground: WATER }))))} />
  <Shelf of={both((['knee', 'waist'] as const).flatMap((wade) => (['side', 'front', 'back'] as const).map((view) => ({ name: `${wade}, ${view}`, note: wade === 'knee' ? 'near the banks' : 'in the middle', ground: '#b9d3cf', pic: pic(`wade|${wade}|${view}`, 80, 64, 0.75, (c, x, y) => { wadePic(wade === 'waist', 1, 1).draw(c, x, y); drawPerson(c, x, y, { look: LOOKS.kerchief, wade, view, faceRight: true, phase: 0.2, moving: true, load: view === 'side' ? 'log' : undefined }); }) }))))} />
</>;

const water = (level: 0 | 1 | 2, frame: number): Pic => pic(`water|${level}|${frame}`, 220, 130, 0.5, (c, x, y) => here(c, x, y, () => { river(c); if (level) { c.globalAlpha = level === 1 ? 0.55 : 1; drawBrown(c, REACH, HALF, frame / 6, level === 2, [-140, -90, 140, 90]); c.globalAlpha = 1; } }));
const High = () => <Shelf scale={2} of={both([{ name: 'as it is', pic: water(0, 0) }, { name: 'rising, the evening before', pic: water(1, 0) }, ...[0, 2, 4].map((f) => ({ name: `high, ${f + 1} of 6`, pic: water(2, f) })), { name: 'high at the narrows', pic: narrows('high', () => {}, 2) }])} />;

export const sheets: Sheet[] = [
  { title: 'Timber that somebody left', kinds: ['river/stack'], note: 'Squared beams on bearers between stakes, grown over at the foot, with withies on top. Four fillings: two loads of wood to a step. Only in games that were begun with it: there it lies by the landing over the river and is to be seen from the other side.', Show: Stacks },
  { title: 'A tree across the narrows', kinds: ['river/old-trunk', 'river/trunk'], note: 'It falls from where it stood, strikes the other bank, and its foot rolls to the line people walk on. Kind and leaves are those of the tree; it is bare on the fifth day. The old broken one goes when the new one strikes. Not here: a tree that leans before it falls, since what stands is in the land\'s own picture.', Show: Across },
  { title: 'The bridge', kinds: ['river/bridge'], note: 'The boards lie flat under everybody, the rail is before them in four pieces. A cart on it is drawn by the part that has carts, and is not lifted.', Show: Bridges },
  { title: 'The raft', kinds: ['river/raft'], note: 'Eight stages on the sand. Whoever rides is drawn as themselves on the deck, so that marker, pennant and what they carry stay theirs; the one who pulls a cart is drawn with it. Three headings here, any in the valley. What the one at the pole had in their arms lies on the deck. With a cart aboard it is drawn here and not yet on its way in the game.', Show: Rafts },
  { title: 'What the river takes, and wading', kinds: ['river/afloat'], note: 'A load goes up, falls in, and turns down the river to where it comes ashore. The same at half strength is shown before anybody wades with too much. Knee-deep near the banks, to the waist in the middle.', Show: Taken },
  { title: 'High water', kinds: ['river/high'], note: 'Brown over the whole river of the land, shallows and all, in pieces of 160 x 112 and six frames; half as brown the evening before. Everything blue that lies in it, the narrows, the landing, a raft, turns brown with it.', Show: High },
  { title: 'On the buttons: the river', kinds: [], note: 'Ways over.', Show: buttonsOf(icons) },
];

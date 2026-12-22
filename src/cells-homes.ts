/**
 * One cell for every state of the places to sleep in `art-homes.ts`: the old
 * tower, a house in its stages, a house that is full, and the white oak.
 */
import { PAL, buildTree, isoTile, shade, type Ctx, type Sprite } from './art.ts';
import { drawBedroll, drawFire } from './art-first.ts';
import {
  TOWER_DECK, TOWER_DOOR, drawBats, drawHouse, drawStoneRoll, drawTower, drawWhiteOak, houseLights, towerLights,
  type HouseState, type TowerState,
} from './art-homes.ts';
import { LOOKS, drawPerson } from './art-people.ts';
import type { FirstCell, FirstGroup } from './first-cells.ts';
import { fireLight, flicker, type Light } from './light.ts';
import { townLooks } from './townsfolk.ts';

const L = LOOKS;
let wood: Sprite[] | null = null;
const trees = () => (wood ??= [buildTree(6, 3), buildTree(0, 4), buildTree(1, 9), buildTree(4, 2)]);
const put = (ctx: Ctx, sp: Sprite, x: number, y: number) => ctx.drawImage(sp.c, x - sp.ox, y - sp.oy);

function meadow(ctx: Ctx): void {
  const jitter = [0, -0.035, 0.04, -0.015];
  for (let gy = -13; gy <= 13; gy++) {
    for (let gx = -13; gx <= 13; gx++) {
      isoTile(ctx, (gx - gy) * 16, (gx + gy) * 8, shade(PAL.biome.meadow, jitter[(gx * 3 + gy * 5 + 80) % 4]));
    }
  }
}

function towers(): FirstCell[] {
  const out: FirstCell[] = [];
  const box = { w: 134, h: 146, ox: 58, oy: 110 };
  const states: [string, string, string, TowerState][] = [
    ['fallen', 'the old tower, fallen', 'cleared 0: the doorway is choked, and there is a boot', {}],
    ['clearing', 'the old tower, being cleared', 'cleared 0.55: stones out, into a heap', { cleared: 0.55 }],
    ['cleared', 'the old tower, cleared', 'cleared 1: an open doorway', { cleared: 1 }],
    ['beams-2', 'the old tower, beams', 'roof 0.2: the first two', { cleared: 1, roof: 0.2 }],
    ['beams', 'the old tower, beams', 'roof 0.5: all five across', { cleared: 1, roof: 0.5 }],
    ['thatching', 'the old tower, thatching', 'roof 0.75: from the edge in', { cleared: 1, roof: 0.75 }],
    ['roofed', 'the old tower, roofed', 'roof 1: a flat top and a door', { cleared: 1, roof: 1 }],
    ['shut', 'the old tower, shut', 'door shut, basket out', { cleared: 1, roof: 1, lit: 0, door: 'shut' }],
    ['lit', 'the old tower, lit', 'lit 1', { cleared: 1, roof: 1, lit: 1 }],
  ];
  for (const [key, label, sub, s] of states) {
    out.push({ key: `tower-${key}`, label, sub, ...box, draw: (c, t) => drawTower(c, 0, 0, { ...s, phase: t }) });
  }
  out.push({
    key: 'tower-stone', label: 'a stone too big for one', sub: 'two people rolling it', w: 90, h: 50, ox: 64, oy: 36,
    draw: (c, t) => drawStoneRoll(c, 0, 0, { looks: [L.cap, L.kerchief], phase: t * 0.8 }),
  });
  out.push({
    key: 'tower-stone-left', label: 'a stone too big for one', sub: 'the other way', w: 90, h: 50, ox: 26, oy: 36,
    draw: (c, t) => drawStoneRoll(c, 0, 0, { looks: [L.topknot, L.hood], faceRight: false, phase: t * 0.8 + 0.4 }),
  });
  out.push({ key: 'tower-bats', label: 'bats', sub: 'five, by day', w: 110, h: 60, ox: 55, oy: 30, draw: (c, t) => drawBats(c, 0, 0, { phase: t }) });

  const scene = (key: string, label: string, sub: string, dark: number, s: TowerState, more: (c: Ctx, t: number) => void, lights: (t: number) => Light[] = () => [], shine?: FirstCell['draw']) =>
    out.push({
      key: `tower-${key}`, label, sub, w: 190, h: 176, ox: 84, oy: 124, ground: 'none',
      draw: (c, t) => {
        meadow(c);
        for (const [k, x, y] of [[0, -66, -22], [2, -48, -34], [1, 66, -30], [0, 88, -18], [2, 42, -44]] as const) put(c, trees()[k], x, y);
        drawTower(c, 0, 0, { ...s, phase: t });
        more(c, t);
      },
      night: dark ? {
        dark,
        lights: (t) => [...towerLights(0, 0, s, flicker(t)), ...lights(t)],
        shine: (c, t) => { drawTower(c, 0, 0, { ...s, phase: t, part: 'shine' }); shine?.(c, t); },
      } : undefined,
    });
  scene('scene-clearing', 'clearing the doorway', 'three at work, by day', 0, { cleared: 0.3, boot: true }, (c, t) => {
    drawPerson(c, 70, 34, { look: L.hood, load: 'sack', moving: true, phase: t * 1.6 });
    drawStoneRoll(c, -64, 34, { looks: [L.cap, L.topknot], faceRight: false, phase: t * 0.8 });
  });
  scene('scene-out', 'the one who was shut in', 'cleared 1, by day', 0, { cleared: 1 }, (c, t) => {
    drawPerson(c, TOWER_DOOR.x, TOWER_DOOR.y + 3, { look: L.straw, view: 'front', phase: t });
    drawPerson(c, -22, 34, { look: L.kerchief, view: 'back', phase: t });
    drawPerson(c, 14, 36, { look: L.cap, view: 'back', phase: t });
  });
  scene('dusk-fallen', 'the old tower at dusk', 'dark 0.4: bats, and a small fire inside', 0.4, { inside: 0.8 }, (c, t) => drawBats(c, 2, -86, { count: 6, phase: t }));
  scene('dark-fallen', 'the old tower at night', 'dark 1: a small fire inside', 1, { inside: 0.8 }, () => {});
  const camp = (c: Ctx, t: number) => {
    drawPerson(c, -8, -TOWER_DECK + 1, { look: L.cap, view: 'front', phase: t });
    drawPerson(c, 28, 38, { look: L.kerchief, load: 'pack', faceRight: false, moving: true, phase: t * 1.6 });
  };
  scene('dusk-lit', 'the old tower, lit, at dusk', 'dark 0.4', 0.4, { cleared: 1, roof: 1, lit: 1 }, (c, t) => { camp(c, t); drawBats(c, -52, -74, { count: 4, phase: t }); });
  scene('dark-lit', 'the old tower, lit, at night', 'dark 1', 1, { cleared: 1, roof: 1, lit: 1 }, camp);
  return out;
}

function houses(): FirstCell[] {
  const out: FirstCell[] = [];
  const box = { w: 78, h: 98, ox: 38, oy: 74 };
  const steps = [
    [0, 'pegs and a cord'], [0.15, 'four corner posts'], [0.3, 'the frame, with its ridge'], [0.42, 'thatch going on'],
    [0.6, 'roof on, no walls'], [0.75, 'walls half up, a ladder'], [0.85, 'walls whole, and a door'], [1, 'finished, smoke in the chimney'],
  ] as const;
  for (const [b, word] of steps) {
    out.push({
      key: `house2-${b}`, label: 'a house', sub: `built ${b}: ${word}`, ...box,
      draw: (c, t) => drawHouse(c, 0, 0, { built: b, smoke: b === 1 ? 1 : undefined, phase: t }),
    });
  }
  out.push({ key: 'house2-empty', label: 'a house, nobody in', sub: 'no smoke, dark windows', ...box, draw: (c) => drawHouse(c, 0, 0, { accent: '#6cc4d9', seed: 3 }) });
  out.push({ key: 'house2-lit', label: 'a house, somebody in', sub: 'lit 1, one asleep', ...box, draw: (c, t) => drawHouse(c, 0, 0, { lit: 1, smoke: 1, sleepers: 1, phase: t, accent: '#6cc4d9', seed: 3 }) });
  out.push({ key: 'house2-full', label: 'a house, full', sub: 'three heads, three pairs of boots', ...box, draw: (c, t) => drawHouse(c, 0, 0, { lit: 1, smoke: 1, sleepers: 3, phase: t }) });
  out.push({ key: 'house2-tiled', label: 'a house, tiled', sub: 'roof in a colour', ...box, draw: (c, t) => drawHouse(c, 0, 0, { roof: '#ef7f93', accent: '#9b8fe8', smoke: 0.7, phase: t }) });

  const full: HouseState = { lit: 1, smoke: 1, sleepers: 3 };
  const who = townLooks(11, 4);
  for (const [dark, word] of [[0, 'by day'], [0.4, 'dusk'], [1, 'deep night']] as const) {
    out.push({
      key: `house2-overflow-${dark}`, label: 'full, and one outside', sub: `${word}: on a bedroll`,
      w: 170, h: 118, ox: 58, oy: 80, ground: 'none',
      draw: (c, t) => {
        meadow(c);
        put(c, trees()[0], 74, -22);
        put(c, trees()[1], 94, -14);
        drawHouse(c, 0, 0, { ...full, phase: t });
        drawBedroll(c, 54, 22, 'slept', { look: L.topknot, phase: t });
      },
      night: dark ? {
        dark, lights: () => houseLights(0, 0, 1),
        shine: (c, t) => drawHouse(c, 0, 0, { ...full, phase: t, part: 'shine' }),
      } : undefined,
    });
    out.push({
      key: `house2-ground-${dark}`, label: 'full, and one on bare ground', sub: `${word}: by a low fire`,
      w: 190, h: 118, ox: 58, oy: 80, ground: 'none',
      draw: (c, t) => {
        meadow(c);
        put(c, trees()[2], 84, -24);
        drawHouse(c, 0, 0, { ...full, accent: '#6cc4d9', seed: 3, phase: t });
        drawPerson(c, 54, 20, { look: who[1], act: 'sleep', phase: t });
        drawFire(c, 92, 22, 'low', t);
      },
      night: dark ? {
        dark, lights: (t) => [...houseLights(0, 0, 1), fireLight(92, 22, 'low', flicker(t))],
        shine: (c, t) => { drawHouse(c, 0, 0, { ...full, accent: '#6cc4d9', seed: 3, phase: t, part: 'shine' }); drawFire(c, 92, 22, 'low', t, 'shine'); },
      } : undefined,
    });
  }
  out.push({
    key: 'house2-raising', label: 'putting one up', sub: 'the frame, with people for size', w: 150, h: 104, ox: 66, oy: 74, ground: 'none',
    draw: (c, t) => {
      meadow(c);
      drawHouse(c, 0, 0, { built: 0.3 });
      drawPerson(c, -46, 14, { look: L.cap, load: 'log', moving: true, phase: t * 1.6 });
      drawPerson(c, 40, 16, { look: L.kerchief, act: 'hammer', faceRight: false, phase: t * 1.1 });
    },
  });

  out.push({
    key: 'house2-oak', label: 'the white oak', sub: 'long dead, birds round it', w: 156, h: 150, ox: 78, oy: 132,
    draw: (c, t) => drawWhiteOak(c, 0, 0, { phase: t }),
  });
  out.push({
    key: 'house2-oak-bare', label: 'the white oak', sub: 'no birds, seed 2', w: 156, h: 150, ox: 78, oy: 132,
    draw: (c) => drawWhiteOak(c, 0, 0, { birds: 0, perched: 0, seed: 2 }),
  });
  for (const [dark, word] of [[0, 'by day'], [1, 'deep night']] as const) {
    out.push({
      key: `house2-meadow-${dark}`, label: 'the far meadow', sub: `${word}: the oak, beside living trees`, w: 195, h: 160, ox: 90, oy: 124, ground: 'none',
      draw: (c, t) => {
        meadow(c);
        put(c, trees()[0], -72, -30);
        put(c, trees()[1], -82, -14);
        put(c, trees()[0], 88, -26);
        drawWhiteOak(c, 0, -6, { phase: t });
        drawPerson(c, -28, 14, { look: L.hood, view: 'back', phase: t });
        drawPerson(c, -44, 20, { look: L.straw, view: 'back', phase: t });
      },
      night: dark ? { dark, lights: () => [] } : undefined,
    });
  }
  return out;
}

export const HOME_GROUPS = (): FirstGroup[] => [
  {
    id: 'first-tower', title: 'The old tower',
    blurb: 'One stump of old stone and four numbers: how far the doorway is cleared, how far the roof is on, the fire on top and the light inside.',
    cells: towers(),
  },
  {
    id: 'first-house', title: 'A house, and one too many for it',
    blurb: 'Eight pictures from the first peg to the smoke, the roof before the walls. Three pairs of boots and three heads mean it is full. And the white oak, which is what to walk towards.',
    cells: houses(),
  },
];

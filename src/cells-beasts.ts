/**
 * Catalog cells for the boar's thicket and the wolves' wood. See
 * `first-cells.ts` for what a cell is.
 */
import { PAL, buildBush, buildFence, buildTree, isoTile, shade, type Ctx, type Sprite } from './art.ts';
import {
  WOLF_LYING_EYES, basketLight, drawBerryBush, drawBoar, drawDenBlock, drawDenSmoke, drawFireBasket,
  drawHurdle, drawHurdleGate, drawThicket, drawTornGround, drawWolfRest, type BoarPose, type WolfRestPose,
} from './art-beasts.ts';
import { WOLF_EYES, drawDen, drawEyes, drawPostLight, drawWolf } from './art-first.ts';
import { LOOKS, drawPerson, drawPersonShine, type PersonState } from './art-people.ts';
import type { FirstCell, FirstGroup } from './first-cells.ts';
import { fireLight, flicker, torchLight } from './light.ts';

const ground = (ctx: Ctx, color: string, n = 9): void => {
  const jitter = [0, -0.035, 0.04, -0.015];
  for (let gy = -n; gy <= n; gy++) {
    for (let gx = -n; gx <= n; gx++) {
      isoTile(ctx, (gx - gy) * 16, (gx + gy) * 8, shade(color, jitter[(gx * 3 + gy * 5 + 800) % 4]));
    }
  }
};
const meadow = (ctx: Ctx) => ground(ctx, PAL.biome.meadow);
const forest = (ctx: Ctx) => ground(ctx, shade(PAL.biome.forest, -0.04));

let wood: Sprite[] | null = null;
const trees = () => (wood ??= [buildTree(6, 3), buildTree(6, 4), buildTree(1, 9), buildTree(6, 2), buildTree(1, 5)]);
const put = (ctx: Ctx, sp: Sprite, x: number, y: number) => ctx.drawImage(sp.c, x - sp.ox, y - sp.oy);
/** A row of dark trees, back to front. */
const stand = (ctx: Ctx, at: readonly (readonly [number, number])[]) =>
  at.forEach(([x, y], i) => put(ctx, trees()[(i * 2) % 5], x, y));

const walk = (t: number) => t * 1.6;

function boar(): FirstCell[] {
  const out: FirstCell[] = [];
  const poses: [BoarPose, string, (t: number) => number, boolean?][] = [
    ['stand', 'four feet down', (t) => t],
    ['root', 'nose in the earth, clods going up', (t) => t * 0.9],
    ['warn', 'facing you, scraping a foot, bristles up', (t) => t * 1.2],
    ['charge', 'stretched, head low, dust behind', (t) => t * 2.4],
    ['dazed', 'after a tree', (t) => t],
    ['run', 'making off, tail up', (t) => t * 2.4, false],
    ['down', 'dead, on his side', () => 0],
  ];
  for (const [pose, sub, phase, faceRight] of poses) {
    out.push({
      key: `boar-${pose}`, label: `boar, ${pose}`, sub, w: 72, h: 46, ox: 38, oy: 36,
      draw: (c, t) => drawBoar(c, 0, 0, { pose, phase: phase(t), faceRight }),
    });
  }
  out.push({
    key: 'boar-size', label: 'boar, beside a person', sub: 'and a wolf', w: 118, h: 42, ox: 46, oy: 33,
    draw: (c, t) => {
      drawBoar(c, -22, 0, { pose: 'stand', phase: t });
      drawPerson(c, 11, 0, { look: LOOKS.cap, view: 'front', phase: t });
      drawWolf(c, 42, 0, { pose: 'walk', phase: 0.3 });
    },
  });
  for (const [fresh, word] of [[1, 'this morning'], [0.5, 'some days old'], [0.1, 'nearly healed']] as const) {
    out.push({
      key: `boar-torn-${fresh}`, label: 'torn-up ground', sub: `fresh ${fresh}: ${word}`, w: 92, h: 54, ox: 46, oy: 27,
      draw: (c) => drawTornGround(c, 0, 0, { fresh }),
    });
  }
  for (const [b, word] of [[1, 'thick with them'], [0.4, 'picked over'], [0, 'bare']] as const) {
    out.push({
      key: `boar-thicket-${b}`, label: 'the thicket', sub: `berries ${b}: ${word}`, w: 136, h: 80, ox: 68, oy: 56,
      draw: (c) => drawThicket(c, 0, 0, { berries: b }),
    });
  }
  out.push({
    key: 'boar-bush-size', label: 'an ordinary bush', sub: 'buildBush, to compare', w: 40, h: 40, ox: 20, oy: 30,
    draw: (c) => put(c, buildBush(2), 0, 0),
  });
  for (const [b, word] of [[1, 'full'], [0.4, 'half picked'], [0, 'picked']] as const) {
    out.push({
      key: `boar-bush-${b}`, label: 'a berry bush', sub: `berries ${b}: ${word}`, w: 48, h: 40, ox: 24, oy: 30,
      draw: (c) => drawBerryBush(c, 0, 0, { berries: b }),
    });
  }
  for (const [b, word] of [[0.15, 'the first stakes'], [0.3, 'every stake in'], [0.6, 'some weaving'], [1, 'full height']] as const) {
    out.push({
      key: `boar-hurdle-${b}`, label: 'woven hurdle', sub: `built ${b}: ${word}`, w: 84, h: 56, ox: 42, oy: 34,
      draw: (c) => drawHurdle(c, -32, -8, 32, 8, { built: b }),
    });
  }
  const turns: [string, string, [number, number]][] = [
    ['up', 'up to the right', [32, -16]], ['level', 'level', [34, 0]], ['steep', 'down the screen', [5, 20]],
  ];
  for (const [key, sub, [dx, dy]] of turns) {
    out.push({
      key: `boar-hurdle-${key}`, label: 'woven hurdle', sub: `a run ${sub}`, w: 84, h: 66, ox: 42, oy: 38,
      draw: (c) => drawHurdle(c, -dx, -dy, dx, dy),
    });
  }
  out.push({
    key: 'boar-fence-old', label: 'the garden fence', sub: 'buildFence, to compare', w: 60, h: 44, ox: 30, oy: 28,
    draw: (c) => put(c, buildFence('l'), 0, 0),
  });
  for (const [open, word] of [[0, 'shut'], [0.5, 'half open'], [1, 'open']] as const) {
    out.push({
      key: `boar-gate-${open}`, label: 'a gate in the hurdle', sub: `open ${open}: ${word}`, w: 116, h: 80, ox: 58, oy: 47,
      draw: (c) => {
        drawHurdle(c, -48, -24, -16, -8);
        drawHurdleGate(c, -13, -7, 13, 7, { open });
        drawHurdle(c, 16, 8, 48, 24);
      },
    });
  }
  const scene = { w: 195, h: 130, ox: 97, oy: 70, ground: 'none' as const };
  out.push({
    key: 'boar-scene-warn', label: 'a step too close', sub: 'he stands in front of his berries', ...scene,
    draw: (c, t) => {
      meadow(c);
      put(c, trees()[2], -76, -10);
      drawThicket(c, 34, -12);
      drawTornGround(c, -8, 28, { w: 80, seed: 2 });
      drawTornGround(c, 62, 34, { w: 56, seed: 5, fresh: 0.6 });
      drawBoar(c, 14, 14, { pose: 'warn', faceRight: false, phase: t * 1.2 });
      drawPerson(c, -62, 34, { look: LOOKS.kerchief, phase: t });
      drawPerson(c, -80, 42, { look: LOOKS.straw, load: 'sticks', phase: t + 1 });
    },
  });
  out.push({
    key: 'boar-scene-charge', label: 'the charge, and a tree in the way', sub: 'charge; dazed', ...scene,
    draw: (c, t) => {
      meadow(c);
      drawThicket(c, -62, -16, { berries: 0.7, seed: 2 });
      drawTornGround(c, -48, 26, { w: 66, seed: 3 });
      drawBoar(c, -20, 12, { pose: 'charge', phase: t * 2.4 });
      drawPerson(c, 36, 14, { look: LOOKS.hood, faceRight: false, phase: t });
      put(c, trees()[2], 78, 38);
      drawBoar(c, 52, 42, { pose: 'dazed', phase: t });
    },
  });
  out.push({
    key: 'boar-scene-fenced', label: 'fenced to his half', sub: 'hurdles laid round it, a gate shut', ...scene,
    draw: (c, t) => {
      meadow(c);
      drawHurdle(c, 0, -46, -90, -1);
      drawHurdle(c, 0, -46, 90, -1);
      drawThicket(c, 4, -14, { berries: 0.8 });
      drawTornGround(c, -8, 20, { w: 44, seed: 4 });
      drawBoar(c, -2, 21, { pose: 'root', phase: t * 0.9 });
      drawHurdle(c, -90, -1, -43, 23);
      drawHurdleGate(c, -40, 24, -14, 37);
      drawHurdle(c, 0, 44, -11, 38);
      drawHurdle(c, 90, -1, 0, 44);
      drawPerson(c, -62, 42, { look: LOOKS.topknot, load: 'sticks', moving: true, phase: walk(t) });
    },
  });
  return out;
}

function wolves(): FirstCell[] {
  const out: FirstCell[] = [];
  const box = { w: 40, h: 72, ox: 20, oy: 64 };
  for (const [lit, word] of [[0, 'unlit'], [0.4, 'just caught'], [1, 'lit']] as const) {
    out.push({
      key: `wood-basket-${lit}`, label: `fire basket, ${word}`, sub: `lit ${lit}`, ...box,
      draw: (c, t) => drawFireBasket(c, 0, 0, lit, t),
    });
  }
  out.push({
    key: 'wood-basket-size', label: 'fire basket', sub: 'beside a person and drawPostLight', w: 84, h: 72, ox: 42, oy: 62,
    draw: (c, t) => {
      drawFireBasket(c, -22, 0, 1, t);
      drawPerson(c, 2, 0, { look: LOOKS.cap, view: 'front', phase: t });
      drawPostLight(c, 26, 0, 1);
    },
  });
  const edge = { w: 195, h: 120, ox: 97, oy: 76, ground: 'none' as const };
  const posts: [number, number, number][] = [[-62, 26, 1], [4, 12, 1], [66, -2, 1]];
  const carrier = (t: number): PersonState => ({ look: LOOKS.straw, torch: 1, moving: true, phase: walk(t) });
  const wooded = (c: Ctx, t: number, lit: (i: number) => number) => {
    meadow(c);
    stand(c, [[88, -42], [58, -40], [26, -36], [-4, -32], [-36, -24], [-66, -16], [-92, -6], [74, -24], [42, -20], [10, -14], [-22, -4], [-50, 2], [-80, 12]]);
    posts.forEach(([x, y], i) => drawFireBasket(c, x, y, lit(i), t + i * 0.3));
    drawPerson(c, -26, 30, carrier(t));
  };
  for (const dark of [0, 1]) {
    out.push({
      key: `wood-edge-${dark}`, label: 'the edge of the wood', sub: dark ? 'dark 1: three baskets lit' : 'by day, one not lit yet', ...edge,
      draw: (c, t) => wooded(c, t, (i) => (dark || i < 2 ? 1 : 0)),
      ...(dark && {
        night: {
          dark,
          lights: (t: number) => [
            ...posts.map(([x, y], i) => basketLight(x, y, 1, flicker(t, i))),
            torchLight(-26, 30, 1, flicker(t, 7)),
          ],
          shine: (c: Ctx, t: number) => {
            posts.forEach(([x, y], i) => drawFireBasket(c, x, y, 1, t + i * 0.3, 'shine'));
            drawPersonShine(c, -26, 30, carrier(t));
            drawEyes(c, -48, -12, { up: 14 });
            drawEyes(c, 28, -36, { up: 14 });
          },
        },
      }),
    });
  }
  const den = { w: 134, h: 116, ox: 60, oy: 88, ground: 'none' as const };
  const woods = (c: Ctx, over: () => void, used = 1) => {
    forest(c);
    stand(c, [[-48, -26], [-22, -34], [16, -36], [48, -28]]);
    drawDen(c, 0, 0, used);
    over();
  };
  for (const [s, word] of [[0, 'boughs heaped, not lit'], [0.4, 'taking'], [1, 'thick']] as const) {
    out.push({
      key: `wood-smoke-${s}`, label: 'a den, smoked', sub: `smoke ${s}: ${word}`, ...den,
      draw: (c, t) => woods(c, () => drawDenSmoke(c, 0, 0, { smoke: s, phase: t })),
    });
  }
  out.push({
    key: 'wood-smoke-night', label: 'a den, smoked', sub: 'dark 1: its fire lights the smoke', ...den,
    draw: (c, t) => woods(c, () => drawDenSmoke(c, 0, 0, { smoke: 1, phase: t })),
    night: {
      dark: 1,
      lights: (t) => [fireLight(0, 6, 'low', flicker(t))],
      shine: (c, t) => drawDenSmoke(c, 0, 0, { smoke: 1, phase: t, part: 'shine' }),
    },
  });
  for (const [b, word] of [[0.4, 'the first stones'], [0.75, 'nearly'], [1, 'shut']] as const) {
    out.push({
      key: `wood-block-${b}`, label: 'a den, blocked', sub: `blocked ${b}: ${word}`, ...den,
      draw: (c) => woods(c, () => drawDenBlock(c, 0, 0, b)),
    });
  }
  const poses: [WolfRestPose, string][] = [
    ['asleep', 'curled, head down on its tail'], ['lying', 'awake, head up'], ['bite', 'lunging, jaws open'], ['cough', 'in the smoke'],
  ];
  for (const [pose, sub] of poses) {
    out.push({
      key: `wood-wolf-${pose}`, label: `wolf, ${pose}`, sub, w: 68, h: 38, ox: 30, oy: 30,
      draw: (c, t) => drawWolfRest(c, 0, 0, { pose, phase: t }),
    });
  }
  out.push({
    key: 'wood-wolf-stand', label: 'wolf, standing', sub: 'drawWolf, to compare', w: 62, h: 38, ox: 30, oy: 30,
    draw: (c) => drawWolf(c, 0, 0, { pose: 'stand' }),
  });
  const pack = { w: 190, h: 124, ox: 95, oy: 72, ground: 'none' as const };
  const three = (c: Ctx, t: number) => {
    forest(c);
    stand(c, [[-84, -14], [-52, -30], [46, -32], [82, -20]]);
    drawDen(c, 0, -10);
    drawWolfRest(c, -34, 12, { pose: 'asleep', phase: t });
    drawWolfRest(c, 40, 10, { pose: 'lying', faceRight: false, phase: t });
    drawWolf(c, 2, 34, { pose: 'stand' });
  };
  out.push({ key: 'wood-pack-0', label: 'three wolves at home', sub: 'by day', ...pack, draw: three });
  const blink = (t: number) => (t % 3.1 > 2.9 ? 0 : 1);
  out.push({
    key: 'wood-pack-1', label: 'three wolves at home', sub: 'dark 1: the sleeper has no eyes to show', ...pack, draw: three,
    night: {
      dark: 1,
      lights: () => [],
      shine: (c, t) => {
        drawEyes(c, 40 - WOLF_LYING_EYES.ahead, 10, { up: WOLF_LYING_EYES.up, open: blink(t + 1.4) });
        drawEyes(c, 2 + WOLF_EYES.ahead, 34, { up: WOLF_EYES.up, open: blink(t) });
      },
    },
  });
  const guard = (t: number): PersonState => ({ look: LOOKS.hood, torch: 1, faceRight: true, phase: t });
  out.push({
    key: 'wood-scene-smoke', label: 'smoked out', sub: 'one coughing, one making off, one biting', ...pack, h: 136, oy: 84,
    draw: (c, t) => {
      forest(c);
      stand(c, [[-84, -24], [-52, -36], [50, -38], [86, -26]]);
      drawDen(c, -4, -4);
      drawDenSmoke(c, -4, -4, { smoke: 1, phase: t });
      drawWolf(c, 72, 2, { pose: 'run', phase: t * 2.4 });
      drawWolfRest(c, 34, 20, { pose: 'cough', phase: t });
      drawPerson(c, -72, 34, guard(t));
      drawWolfRest(c, -36, 36, { pose: 'bite', faceRight: false, phase: t });
    },
  });
  const roller = (t: number): PersonState => ({ look: LOOKS.kerchief, torch: 1, faceRight: false, phase: t });
  out.push({
    key: 'wood-scene-block', label: 'the den shut, at night', sub: 'while they are out', ...pack,
    draw: (c, t) => {
      forest(c);
      stand(c, [[-84, -14], [-52, -30], [46, -32], [82, -20]]);
      drawDen(c, 0, -6);
      drawDenBlock(c, 0, -6, 1);
      drawPerson(c, -36, 16, guard(t));
      drawPerson(c, 36, 18, roller(t));
    },
    night: {
      dark: 1,
      lights: (t) => [torchLight(-36, 16, 1, flicker(t)), torchLight(36, 18, 1, flicker(t, 3))],
      shine: (c, t) => {
        drawPersonShine(c, -36, 16, guard(t));
        drawPersonShine(c, 36, 18, roller(t));
        drawEyes(c, 80, -34, { up: 14 });
      },
    },
  });
  return out;
}

export const BEAST_GROUPS = (): FirstGroup[] => [
  {
    id: 'first-boar', title: 'The boar in the thicket',
    blurb: 'More red berries than anywhere else, and who lives in them. He warns before he comes. The woven fence is one number from stakes to full height, and lies along any line.',
    cells: boar(),
  },
  {
    id: 'first-wolfwood', title: 'The wolves’ wood',
    blurb: 'Fire baskets for the edge of the trees, a den smoked and a den shut, and wolves asleep, awake and biting.',
    cells: wolves(),
  },
];

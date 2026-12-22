/**
 * Catalog cells for the first river: the narrows, a tree coming down, the
 * landing and what floats past. See `first-cells.ts` for what a cell is.
 */
import { PAL, buildTree, isoTile, shade, type Ctx, type Sprite } from './art.ts';
import { drawFallenTree, drawFire, drawRaft, FALLEN_TREE_TOP } from './art-first.ts';
import { LOOKS, drawPerson } from './art-people.ts';
import {
  FALL_DIR, FELLED_TOP, drawBrokenTrunk, drawDriftwood, drawFallMark, drawFallingTree, drawFloatingLoad,
  drawLanding, drawNarrows, drawSmokeThread, drawWithies, drawWithyCoil, narrowsSpan, type TreeKind,
} from './art-river.ts';
import { PLAIN_DAY, riverMood } from './daytype.ts';
import type { FirstCell, FirstGroup } from './first-cells.ts';
import { fireLight, flicker } from './light.ts';
import { bakeRiver } from './scene.ts';
import type { Vec2 } from './types.ts';

/** A straight reach running down the screen, and one running across it. */
const DOWN: Vec2[] = [[-9, -9], [0, 0], [9, 9]];
const SLANT: Vec2[] = [[-9, 0], [0, 0], [9, 0]];
const HALF = 0.95;

function river(ctx: Ctx, points = DOWN): void {
  const jitter = [0, -0.035, 0.04, -0.015];
  for (let gy = -9; gy <= 9; gy++) {
    for (let gx = -9; gx <= 9; gx++) {
      isoTile(ctx, (gx - gy) * 16, (gx + gy) * 8, shade(PAL.biome.meadow, jitter[(gx * 3 + gy * 5 + 800) % 4]));
    }
  }
  bakeRiver(ctx, points, HALF, riverMood(PLAIN_DAY));
}

const woods = new Map<string, Sprite>();
function tree(ctx: Ctx, kind: TreeKind, seed: number, x: number, y: number): void {
  const key = `${kind}:${seed}`;
  let sp = woods.get(key);
  if (!sp) woods.set(key, (sp = buildTree(kind, seed)));
  ctx.drawImage(sp.c, x - sp.ox, y - sp.oy);
}

const SPAN = narrowsSpan(DOWN, 0, 0, HALF);
const LEFT = SPAN.a[0] < SPAN.b[0] ? SPAN.a : SPAN.b;
const RIGHT = SPAN.a[0] < SPAN.b[0] ? SPAN.b : SPAN.a;

function narrows(): FirstCell[] {
  const out: FirstCell[] = [];
  const on = (key: string, label: string, sub: string, draw: FirstCell['draw'], points = DOWN) => out.push({
    key: `river-${key}`, label, sub, w: 130, h: 88, ox: 65, oy: 48, ground: 'none',
    draw: (c, t) => { river(c, points); draw(c, t); },
  });
  const rock = (c: Ctx, t: number, points = DOWN) => drawNarrows(c, points, 0, 0, HALF, 3, t * 0.6);
  on('narrows', 'the narrows', 'rock on both banks, two thirds of the water', (c, t) => rock(c, t));
  on('narrows-slant', 'the narrows', 'a river running the other way', (c, t) => rock(c, t, SLANT), SLANT);
  on('broken', 'the old trunk', 'rotten, snapped, no way over', (c, t) => {
    rock(c, t);
    drawBrokenTrunk(c, ...LEFT, ...RIGHT, { phase: t });
  });
  on('broken-right', 'the old trunk', 'from the other bank', (c, t) => {
    rock(c, t);
    drawBrokenTrunk(c, ...RIGHT, ...LEFT, { phase: t });
  });
  on('broken-slant', 'the old trunk', 'over a river running the other way', (c, t) => {
    const s = narrowsSpan(SLANT, 0, 0, HALF);
    rock(c, t, SLANT);
    drawBrokenTrunk(c, ...s.a, ...s.b, { phase: t });
  }, SLANT);
  on('new-tree', 'a new tree at the narrows', 'drawFallenTree, and somebody on it', (c, t) => {
    rock(c, t);
    drawFallenTree(c, ...LEFT, ...RIGHT);
    drawPerson(c, 2, LEFT[1] - FALLEN_TREE_TOP, { look: LOOKS.hood, moving: true, phase: t * 1.6 });
  });
  return out;
}

function falling(): FirstCell[] {
  const out: FirstCell[] = [];
  const stages = [[0, 'standing, cut'], [0.25, 'going'], [0.5, 'half way'], [0.75, 'nearly down'], [1, 'down']] as const;
  for (const [fall, word] of stages) {
    out.push({
      key: `river-fall-right-${fall}`, label: 'a tree falling, right', sub: `fall ${fall}: ${word}`,
      w: 86, h: 76, ox: 20, oy: 62, draw: (c) => drawFallingTree(c, 0, 0, { kind: 6, seed: 3, fall, cut: 1 }),
    });
  }
  for (const [fall, word] of stages) {
    out.push({
      key: `river-fall-left-${fall}`, label: 'a tree falling, left', sub: `fall ${fall}: ${word}`,
      w: 68, h: 56, ox: 48, oy: 42, draw: (c) => drawFallingTree(c, 0, 0, { kind: 0, seed: 4, fall, dir: FALL_DIR.left, cut: 1 }),
    });
  }
  for (const [fall, word] of stages) {
    out.push({
      key: `river-fall-away-${fall}`, label: 'a tree falling, away', sub: `fall ${fall}: ${word}`,
      w: 72, h: 70, ox: 20, oy: 60, draw: (c) => drawFallingTree(c, 0, 0, { kind: 6, seed: 3, fall, dir: FALL_DIR.away, cut: 1 }),
    });
  }
  for (const fall of [0.5, 1]) {
    out.push({
      key: `river-fall-away-left-${fall}`, label: 'a tree falling, away', sub: `fall ${fall}: to the left`,
      w: 72, h: 70, ox: 52, oy: 60, draw: (c) => drawFallingTree(c, 0, 0, { kind: 0, seed: 4, fall, dir: FALL_DIR.awayLeft }),
    });
  }
  for (const [kind, name] of [[0, 'oak'], [1, 'pine'], [2, 'blossom'], [3, 'hedgerow'], [4, 'birch'], [5, 'willow'], [6, 'fir']] as const) {
    out.push({
      key: `river-fall-kind-${kind}`, label: `${name}, falling`, sub: `kind ${kind}, fall 0.6`,
      w: 72, h: 56, ox: 18, oy: 42, draw: (c) => drawFallingTree(c, 0, 0, { kind, seed: 4, fall: 0.6 }),
    });
  }
  for (const [cut, word] of [[0.3, 'first blows'], [0.7, 'a good way in'], [1, 'about to go']] as const) {
    out.push({
      key: `river-cut-${cut}`, label: 'a tree being cut', sub: `cut ${cut}: ${word}`,
      w: 40, h: 50, ox: 18, oy: 40, draw: (c) => drawFallingTree(c, 0, 0, { kind: 0, seed: 4, fall: 0, cut }),
    });
  }
  const mark = (key: string, sub: string, w: number, h: number, ox: number, oy: number, o: Parameters<typeof drawFallMark>[3] & object) => out.push({
    key: `river-mark-${key}`, label: 'where it will lie', sub, w, h, ox, oy,
    draw: (c, t) => {
      drawFallMark(c, 0, 0, { ...o, phase: t });
      drawFallingTree(c, 0, 0, { ...o, seed: 3, fall: 0 });
    },
  });
  mark('right', 'to the right', 86, 76, 20, 62, { kind: 6 });
  mark('left', 'to the left', 86, 76, 66, 62, { kind: 6, dir: FALL_DIR.left });
  mark('away', 'away, up to the right', 86, 76, 20, 62, { kind: 6, dir: FALL_DIR.away, reach: 64 });
  mark('away-left', 'away, up to the left', 86, 76, 66, 62, { kind: 0, dir: FALL_DIR.awayLeft, reach: 64 });
  mark('short', 'holds: false, it will not reach', 86, 60, 20, 44, { kind: 1, holds: false });
  return out;
}

function things(): FirstCell[] {
  const out: FirstCell[] = [];
  const sand = (key: string, label: string, sub: string, draw: FirstCell['draw'], w = 130, h = 80) => out.push({
    key: `river-${key}`, label, sub, w, h, ox: 90, oy: 42, ground: 'none',
    draw: (c, t) => { river(c); drawLanding(c, DOWN, 0, 0, HALF, 1, 4.6, 2.5); draw(c, t); },
  });
  sand('landing', 'the landing', 'low sand on one bank', () => {});
  for (const [amount, word] of [[0.2, 'two pieces, still tied'], [0.5, 'more come in'], [1, 'a heap']] as const) {
    sand(`drift-${amount}`, 'driftwood', `amount ${amount}: ${word}`, (c) => drawDriftwood(c, -48, 2, { amount }));
  }
  const small = (key: string, label: string, sub: string, w: number, h: number, ox: number, oy: number, draw: FirstCell['draw']) =>
    out.push({ key: `river-${key}`, label, sub, w, h, ox, oy, draw });
  small('withies-lying', 'a bundle of withies', 'lying', 58, 28, 28, 18, (c) => drawWithies(c, 0, 0));
  small('withies-stood', 'a bundle of withies', 'stood up', 40, 50, 20, 42, (c) => drawWithies(c, 0, 0, { pose: 'stood' }));
  small('withies-leaning', 'a bundle of withies', 'leaning on a trunk', 50, 54, 16, 46, (c) => {
    tree(c, 0, 4, 12, -3);
    drawWithies(c, 0, 0, { pose: 'leaning' });
  });
  small('withies-coil', 'withies, twisted', 'coiled into a line', 40, 26, 18, 16, (c) => drawWithyCoil(c, 0, 0));
  small('withies-beside', 'withies and sticks', 'beside what they are not', 84, 44, 24, 36, (c, t) => {
    drawWithies(c, 0, 0);
    drawPerson(c, 42, 0, { look: LOOKS.kerchief, load: 'sticks', view: 'front', phase: t });
  });
  for (const load of ['sack', 'log', 'sticks'] as const) {
    for (const [sunk, word] of [[0, 'riding high'], [0.5, 'half under'], [0.85, 'nearly gone'], [1, 'gone']] as const) {
      if (sunk === 1 && load !== 'sack') continue;
      out.push({
        key: `river-float-${load}-${sunk}`, label: `floating off: ${load === 'sticks' ? 'a bundle of sticks' : `a ${load}`}`,
        sub: `sunk ${sunk}: ${word}`, w: 70, h: 36, ox: 46, oy: 20, ground: 'water',
        draw: (c, t) => drawFloatingLoad(c, 0, 0, { load, sunk, phase: t }),
      });
    }
  }
  out.push({
    key: 'river-float-down', label: 'loads going down the river', sub: 'dir down the screen',
    w: 110, h: 110, ox: 55, oy: 55, ground: 'none',
    draw: (c, t) => {
      river(c);
      drawFloatingLoad(c, 4, -24, { load: 'sticks', dir: Math.PI / 2, phase: t });
      drawFloatingLoad(c, -6, 6, { load: 'sack', dir: Math.PI / 2, sunk: 0.2, phase: t + 0.4 });
      drawFloatingLoad(c, 3, 40, { load: 'log', dir: Math.PI / 2, sunk: 0.3, phase: t + 0.7 });
    },
  });
  return out;
}

function scenes(): FirstCell[] {
  const out: FirstCell[] = [];
  const box = { w: 190, h: 124, ox: 95, oy: 72, ground: 'none' } as const;
  const nights = [[0, ''], [1, '-night']] as const;
  const far = (c: Ctx, t: number, dark: number, act: 'wave' | 'point' = 'wave') => {
    river(c);
    drawLanding(c, DOWN, 0, 0, HALF, 1, 5, 2.5);
    tree(c, 6, 3, 88, -24); tree(c, 1, 9, 66, -30); tree(c, 6, 5, 48, -36); tree(c, 0, 4, 82, 0);
    drawPerson(c, 38, -6, { look: LOOKS.topknot, act, faceRight: false, phase: t });
    drawFire(c, 56, -4, 'low', t);
    drawSmokeThread(c, 56, -4, t, { night: dark });
    drawDriftwood(c, -48, 4);
    drawPerson(c, -40, 36, { look: LOOKS.straw, phase: t });
  };
  const fell = (c: Ctx, t: number, fall: number) => {
    river(c);
    tree(c, 0, 4, -80, -22); tree(c, 4, 2, 82, -26);
    drawNarrows(c, DOWN, 0, 0, HALF, 3, t * 0.6);
    const o = { kind: 6 as const, seed: 3, reach: 64 };
    if (fall === 0) drawFallMark(c, LEFT[0] - 6, LEFT[1], { ...o, phase: t });
    drawFallingTree(c, LEFT[0] - 6, LEFT[1], { ...o, fall, cut: 0.7 });
    if (fall === 1) drawPerson(c, -8, LEFT[1] - FELLED_TOP, { look: LOOKS.cap, moving: true, phase: t * 1.6 });
    else drawPerson(c, LEFT[0] - 23, LEFT[1] + 2, { look: LOOKS.cap, act: 'chop', phase: fall ? 0.7 : t });
  };
  for (const [dark, tag] of nights) {
    out.push({
      ...box, key: `river-scene-far${tag}`, label: 'somebody waving from the far bank', sub: dark ? 'dark 1: deep night' : 'smoke, a small fire',
      draw: (c, t) => far(c, t, dark),
      night: dark ? { dark, lights: (t) => [fireLight(56, -4, 'low', flicker(t))], shine: (c, t) => drawFire(c, 56, -4, 'low', t, 'shine') } : undefined,
    });
  }
  out.push({ ...box, key: 'river-scene-far-point', label: 'somebody pointing on the far bank', sub: 'down the river', draw: (c, t) => far(c, t, 0, 'point') });
  for (const [fall, word] of [[0, 'the mark reaches over'], [0.55, 'coming down'], [1, 'a way over']] as const) {
    out.push({ ...box, key: `river-scene-fell-${fall}`, label: 'felling a tree over the narrows', sub: `fall ${fall}: ${word}`, draw: (c, t) => fell(c, t, fall) });
  }
  out.push({
    ...box, key: 'river-scene-broken-night', label: 'the old trunk', sub: 'dark 1: by a fire on the bank',
    draw: (c, t) => {
      river(c);
      drawNarrows(c, DOWN, 0, 0, HALF, 3, t * 0.6);
      drawBrokenTrunk(c, ...LEFT, ...RIGHT, { phase: t });
      drawFire(c, -58, 14, 'large', t);
      drawPerson(c, -76, 16, { look: LOOKS.hood, act: 'sit', phase: t });
    },
    night: { dark: 1, lights: (t) => [fireLight(-58, 14, 'large', flicker(t))], shine: (c, t) => drawFire(c, -58, 14, 'large', t, 'shine') },
  });
  out.push({
    ...box, key: 'river-scene-landing', label: 'making ready on the landing', sub: 'logs, withies, and a sack lost',
    draw: (c, t) => {
      river(c);
      drawLanding(c, DOWN, 0, 0, HALF, 1, 5, 2.6);
      tree(c, 5, 4, -78, -28);
      drawWithies(c, -84, -4, { pose: 'leaning' });
      drawRaft(c, -52, -2, { built: 0.5 });
      drawWithies(c, -56, 20);
      drawWithyCoil(c, -30, -26);
      drawPerson(c, -72, 44, { look: LOOKS.kerchief, load: 'log', moving: true, phase: t * 1.6 });
      drawFloatingLoad(c, 3, 20, { load: 'sack', dir: Math.PI / 2, sunk: 0.2, phase: t });
    },
  });
  return out;
}

export const RIVER_GROUPS = (): FirstGroup[] => [{
  id: 'first-river-2',
  title: 'The first river, close to',
  blurb: 'The narrows and the old broken trunk, a tree coming down, driftwood, withies, and a load floating away.',
  cells: [...narrows(), ...falling(), ...things(), ...scenes()],
}];

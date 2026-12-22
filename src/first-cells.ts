/**
 * Every new picture, one cell each, with its state spelled out.
 *
 * One list for three readers: the /catalog page draws it, the picture script
 * in site/scripts writes docs/first-pictures/ from it, and it is a worked
 * example of a call for whoever needs one. Nothing in the world imports it.
 */
import { PAL, shade, isoTile, type Ctx } from './art.ts';
import {
  FALLEN_TREE_TOP, FOOTBRIDGE_TOP,
  drawFallenTree, drawFootbridge, drawRaft, drawRaftCrossing, drawShallows,
} from './art-first.ts';
import { bakeRiver } from './scene.ts';
import { PLAIN_DAY, riverMood } from './daytype.ts';
import type { Vec2 } from './types.ts';
import {
  LOOKS, drawHandcart, drawLongLog, drawPerson,
  type Look, type LookName, type PersonState,
} from './art-people.ts';

export interface FirstCell {
  key: string;
  label: string;
  sub?: string;
  /** Size of the cell and where the anchor sits in it, in art pixels. */
  w: number;
  h: number;
  ox: number;
  oy: number;
  /** What it stands on. `none` is a cell that brings its own ground. */
  ground?: 'grass' | 'water' | 'none';
  draw: (ctx: Ctx, t: number) => void;
}

export interface FirstGroup {
  id: string;
  title: string;
  blurb: string;
  cells: FirstCell[];
}

const L = LOOKS as Record<LookName, Look>;
const NAMES = Object.keys(L) as LookName[];

type Moves = 'walk' | 'work' | 'rest';
/** The catalog's clock, as the phase each kind of pose expects. */
const phaseOf = (t: number, m: Moves) => (m === 'walk' ? t * 1.6 : m === 'work' ? t * 1.1 : t);

function person(
  key: string, label: string, sub: string, m: Moves, s: Omit<PersonState, 'phase'>,
  box: Partial<FirstCell> = {}
): FirstCell {
  return {
    key, label, sub, w: 40, h: 36, ox: 20, oy: 30,
    draw: (ctx, t) => drawPerson(ctx, 0, 0, { ...s, moving: m === 'walk', phase: phaseOf(t, m) }),
    ...box,
  };
}

function people(): FirstCell[] {
  const out: FirstCell[] = [];
  for (const n of NAMES) {
    out.push(person(`look-${n}`, n, 'standing, front', 'rest', { look: L[n], view: 'front' }, { w: 30, ox: 15 }));
    out.push(person(`look-${n}-walk`, n, 'walking, side', 'walk', { look: L[n] }, { w: 30, ox: 15 }));
  }
  out.push(person('look-hood-back', 'hood', 'walking away', 'walk', { look: L.hood, view: 'back' }, { w: 30, ox: 15 }));
  const flag = { w: 48, ox: 26, h: 50, oy: 44 };
  out.push(person('leader', 'leader', 'a pennant on the back', 'walk', { look: L.founder, leader: true }, flag));
  out.push(person('leader-front', 'leader, another look', 'any look, any colour', 'rest', { look: L.cap, view: 'front', leader: '#ef7f93' }, flag));
  out.push(person('leader-sit', 'leader, sitting', 'the pole stands in the ground', 'rest', { look: L.hood, act: 'sit', leader: true }, flag));
  return out;
}

function carrying(): FirstCell[] {
  const out: FirstCell[] = [];
  const loads = [
    ['log', 'a log on the shoulder', 'cap'],
    ['sticks', 'a bundle of sticks', 'kerchief'],
    ['sack', 'a sack over the shoulder', 'topknot'],
    ['pack', 'a full pack', 'hood'],
  ] as const;
  for (const [load, label, look] of loads) {
    for (const view of ['side', 'front', 'back'] as const) {
      out.push(person(`carry-${load}-${view}`, label, view, 'walk', { look: L[look], load, view }));
    }
  }
  out.push({
    key: 'long-log', label: 'one long log between two', sub: 'side by side on the screen',
    w: 66, h: 38, ox: 16, oy: 31,
    draw: (ctx, t) => drawLongLog(ctx, 32, 0, 0, 0, { front: L.cap, back: L.kerchief, moving: true, phase: phaseOf(t, 'walk') }),
  });
  out.push({
    key: 'long-log-slope', label: 'one long log between two', sub: 'coming down the screen',
    w: 66, h: 54, ox: 16, oy: 32,
    draw: (ctx, t) => drawLongLog(ctx, 30, 15, 0, 0, { front: L.hood, back: L.topknot, moving: true, phase: phaseOf(t, 'walk') }),
  });
  for (const goods of ['logs', 'sacks'] as const) {
    for (const [load, word] of [[0, 'empty'], [0.5, 'half full'], [1, 'full']] as const) {
      if (load === 0 && goods === 'sacks') continue;
      out.push({
        key: `cart-${goods}-${load}`, label: `handcart, ${word}`, sub: load ? goods : 'the bed shows',
        w: 60, h: 42, ox: 45, oy: 36,
        draw: (ctx, t) => drawHandcart(ctx, 0, 0, { load, goods, look: goods === 'logs' ? L.cap : L.topknot, moving: true, phase: phaseOf(t, 'walk') }),
      });
    }
  }
  out.push({
    key: 'cart-left', label: 'handcart, left standing', sub: 'nobody in the shafts',
    w: 60, h: 42, ox: 45, oy: 36,
    draw: (ctx) => drawHandcart(ctx, 0, 0, { load: 0.5, goods: 'sacks' }),
  });
  return out;
}

function working(): FirstCell[] {
  const out: FirstCell[] = [];
  out.push(person('chop', 'chopping', 'raised, struck', 'work', { look: L.cap, act: 'chop' }));
  out.push(person('chop-founder', 'chopping', 'the founder: drawFounder', 'work', { look: L.founder, act: 'chop' }));
  out.push(person('gather', 'gathering', 'down, and into the basket', 'work', { look: L.kerchief, act: 'gather' }));
  out.push(person('hammer', 'hammering', 'a peg into a plank', 'work', { look: L.topknot, act: 'hammer' }));
  out.push(person('tired', 'tired', 'hands on knees', 'rest', { look: L.hood, act: 'tired' }));
  out.push(person('tired-walk', 'tired, walking', 'head down', 'walk', { look: L.cap, act: 'tired' }));
  out.push(person('hurt', 'hurt', 'bandage, sling and crutch', 'rest', { look: L.kerchief, act: 'hurt' }));
  out.push(person('hurt-walk', 'hurt, walking', 'one boot off the ground', 'walk', { look: L.founder, act: 'hurt' }));
  out.push(person('sit', 'sitting by a fire', 'hands out to it', 'rest', { look: L.founder, act: 'sit' }));
  out.push(person('sit-2', 'sitting by a fire', 'facing the other way', 'rest', { look: L.topknot, act: 'sit', faceRight: false }));
  out.push(person('sleep', 'asleep', 'under a coat', 'rest', { look: L.kerchief, act: 'sleep' }, { w: 44, ox: 22 }));
  out.push(person('sleep-2', 'asleep', 'the hat by the pillow', 'rest', { look: L.founder, act: 'sleep' }, { w: 48, ox: 22 }));
  return out;
}

/** A straight reach running down the screen, so what crosses it goes level. */
const REACH: Vec2[] = [[-8, -8], [0, 0], [8, 8]];
/** The valley's own river, half its width in tiles: 43px of water. */
const HALF = 0.95;

/** Meadow and a reach of river, through the renderer's own bake. */
function river(ctx: Ctx): void {
  const jitter = [0, -0.035, 0.04, -0.015];
  for (let gy = -7; gy <= 7; gy++) {
    for (let gx = -7; gx <= 7; gx++) {
      isoTile(ctx, (gx - gy) * 16, (gx + gy) * 8, shade(PAL.biome.meadow, jitter[(gx * 3 + gy * 5 + 80) % 4]));
    }
  }
  bakeRiver(ctx, REACH, HALF, riverMood(PLAIN_DAY));
}

function crossings(): FirstCell[] {
  const on = (key: string, label: string, sub: string, draw: FirstCell['draw'], box: Partial<FirstCell> = {}): FirstCell => ({
    key, label, sub, w: 120, h: 62, ox: 60, oy: 36, ground: 'none',
    draw: (ctx, t) => { river(ctx); draw(ctx, t); },
    ...box,
  });
  const out: FirstCell[] = [];
  out.push(on('deep', 'the river, deep', 'for comparison: bakeRiver', () => {}));
  out.push(on('shallows', 'a shallow place', 'pale, stony, broken water', (c, t) => drawShallows(c, REACH, 0, 0, HALF, 3, t * 0.4)));
  out.push(on('wade-knee', 'wading, to the knee', 'in the shallow place', (c, t) => {
    drawShallows(c, REACH, 0, 0, HALF, 3, t * 0.4);
    drawPerson(c, 2, 2, { look: L.kerchief, wade: 'knee', moving: true, phase: phaseOf(t, 'walk') });
  }));
  out.push(on('wade-waist', 'wading, to the waist', 'in deep water, arms up', (c, t) =>
    drawPerson(c, 0, 2, { look: L.cap, wade: 'waist', moving: true, phase: phaseOf(t, 'walk') })));
  out.push(on('wade-waist-load', 'wading, to the waist', 'with a log', (c, t) =>
    drawPerson(c, 0, 2, { look: L.topknot, wade: 'waist', load: 'log', moving: true, phase: phaseOf(t, 'walk') })));
  const tree = { w: 140, h: 74, ox: 62, oy: 46 };
  out.push(on('fallen-tree', 'a tree across the narrow part', 'down this morning', (c) => drawFallenTree(c, -32, 0, 34, 4), tree));
  out.push(on('fallen-tree-bare', 'a tree across, bare', 'somebody walking over', (c, t) => {
    drawFallenTree(c, -32, 0, 34, 4, { leaves: 0 });
    drawPerson(c, 2, 2 - FALLEN_TREE_TOP, { look: L.hood, moving: true, phase: phaseOf(t, 'walk') });
  }, tree));
  for (const [b, word] of [[0.2, 'the first logs'], [0.5, 'the logs, still loose'], [0.7, 'poles across'], [1, 'lashed and finished']] as const) {
    out.push({
      key: `raft-${b}`, label: 'raft, on the bank', sub: `built ${b}: ${word}`, w: 64, h: 40, ox: 32, oy: 26,
      draw: (c) => drawRaft(c, 0, 0, { built: b }),
    });
  }
  out.push(on('raft-afloat', 'raft, afloat', 'nobody aboard', (c, t) => drawRaft(c, 0, 4, { built: 1, afloat: true, phase: t })));
  out.push(on('raft-crossing', 'raft, crossing', 'two people and sacks', (c, t) =>
    drawRaftCrossing(c, 0, 6, { crew: [L.cap, L.founder], goods: 0.3, phase: t * 0.5 }), { h: 74, oy: 46 }));
  out.push(on('raft-crossing-full', 'raft, crossing', 'three people and a full load', (c, t) =>
    drawRaftCrossing(c, 0, 6, { crew: [L.topknot, L.kerchief, L.hood], goods: 1, phase: t * 0.5 }), { h: 74, oy: 46 }));
  for (const [b, word] of [[0.1, 'posts and a cord'], [0.3, 'one log over'], [0.65, 'boards going down'], [1, 'finished']] as const) {
    out.push(on(`footbridge-${b}`, 'footbridge', `built ${b}: ${word}`, (c) => drawFootbridge(c, -30, 0, 30, 0, { built: b })));
  }
  out.push(on('footbridge-walk', 'footbridge, in use', 'behind the rail', (c, t) => {
    drawFootbridge(c, -30, 0, 30, 0, { built: 1, layer: 'deck' });
    drawPerson(c, 2, -FOOTBRIDGE_TOP, { look: L.kerchief, load: 'sack', moving: true, phase: phaseOf(t, 'walk') });
    drawFootbridge(c, -30, 0, 30, 0, { built: 1, layer: 'rail' });
  }));
  return out;
}

export const FIRST_GROUPS: () => FirstGroup[] = () => [
  {
    id: 'first-people', title: 'People you can tell apart',
    blurb: 'Five looks, each its own hat, outline and colour, at the founder’s height. The leader carries a pennant that stands clear of a crowd.',
    cells: people(),
  },
  {
    id: 'first-carrying', title: 'Carrying',
    blurb: 'What is carried is a state of the person; the two-person log and the handcart are drawn whole. A cart’s load runs from 0 to 1.',
    cells: carrying(),
  },
  {
    id: 'first-working', title: 'Working and resting',
    blurb: 'One phase drives each: a swing, a handful, a breath. The founder’s axe is the one the walk already had.',
    cells: working(),
  },
  {
    id: 'first-river', title: 'Getting over the river',
    blurb: 'Six ways over, each at every state it can be in. How far a raft or a bridge is built is one number from 0 to 1.',
    cells: crossings(),
  },
];

/** Every cell of every group, for a script. */
export const firstCells = (): FirstCell[] => FIRST_GROUPS().flatMap((g) => g.cells);

/** Lay the cell's ground, then the cell, at `scale` device pixels an art pixel. */
export function paintCell(ctx: Ctx, cell: FirstCell, t: number, scale: number, ground = true): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const g = cell.ground ?? 'grass';
  if (ground && g !== 'none') {
    ctx.fillStyle = g === 'water' ? PAL.water : PAL.biome.meadow;
    ctx.fillRect(0, 0, cell.w * scale, cell.h * scale);
  } else ctx.clearRect(0, 0, cell.w * scale, cell.h * scale);
  ctx.setTransform(scale, 0, 0, scale, Math.round(cell.ox) * scale, Math.round(cell.oy) * scale);
  cell.draw(ctx, t);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

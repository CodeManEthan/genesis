/**
 * Every new picture, one cell each, with its state spelled out.
 *
 * One list for three readers: the /catalog page draws it, the picture script
 * in site/scripts writes docs/first-pictures/ from it, and it is a worked
 * example of a call for whoever needs one. Nothing in the world imports it.
 */
import { PAL, type Ctx } from './art.ts';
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

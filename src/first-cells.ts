/**
 * Every new picture, one cell each, with its state spelled out.
 *
 * One list for three readers: the /catalog page draws it, the picture script
 * in site/scripts writes docs/first-pictures/ from it, and it is a worked
 * example of a call for whoever needs one. Nothing in the world imports it.
 */
import { PAL, buildStructure, buildTree, isoTile, shade, type Ctx, type Sprite } from './art.ts';
import {
  FALLEN_TREE_TOP, FOOTBRIDGE_TOP, WOLF_EYES,
  cliffWay, drawCliff, drawDen, drawEyes, drawTracks, drawWolf,
  drawBedroll, drawFallenTree, drawFire, drawFootbridge, drawPostLight, drawRaft, drawRaftCrossing,
  drawShallows, drawShelter,
} from './art-first.ts';
import {
  fireLight, flicker, lampLight, litPanes, makeNightLayer, paintNight, torchLight, windowLight,
  type Light, type NightLayer,
} from './light.ts';
import { bakeRiver } from './scene.ts';
import { PLAIN_DAY, riverMood } from './daytype.ts';
import type { Vec2 } from './types.ts';
import { BEAST_GROUPS } from './cells-beasts.ts';
import { RIVER_GROUPS } from './cells-river.ts';
import { HOME_GROUPS } from './cells-homes.ts';
import { GROUND_GROUPS } from './cells-ground.ts';
import { COMPANY_GROUPS } from './cells-company.ts';
import { MARKER_GROUPS } from './cells-marker.ts';
import {
  LOOKS, drawBeam, drawHandcart, drawLongLog, drawPerson, drawPersonShine, drawTorch,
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
  /** What is painted again over the dark when the catalog shows this cell at
   * night, such as the marker. */
  shine?: (ctx: Ctx, t: number) => void;
  /** Laid over the cell by `paintNight`. Absent is daylight. */
  night?: {
    dark: number;
    lights: (t: number) => Light[];
    shine?: (ctx: Ctx, t: number) => void;
  };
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
  out.push(person('leader', 'leader', 'a pennant on the back', 'walk', { look: L.straw, leader: true }, flag));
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
  out.push({
    key: 'long-log-left', label: 'one long log between two', sub: 'going the other way, standing',
    w: 66, h: 38, ox: 50, oy: 31,
    draw: (ctx, t) => drawLongLog(ctx, -32, 0, 0, 0, { front: L.topknot, back: L.cap, phase: t }),
  });
  for (const [key, ax, ay, sub] of [['down', 6, 28, 'straight down the screen'], ['up', -6, -28, 'straight up it']] as const) {
    out.push({
      key: `long-log-${key}`, label: 'one long log between two', sub,
      w: 50, h: 76, ox: 25, oy: ay > 0 ? 34 : 62,
      draw: (ctx, t) => drawLongLog(ctx, ax, ay, 0, 0, { front: L.cap, back: L.kerchief, moving: true, phase: phaseOf(t, 'walk') }),
    });
  }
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
  // What is struck stands 16px ahead of the feet, and is the caller's to draw.
  out.push({
    key: 'chop', label: 'chopping', sub: 'raised, struck', w: 56, h: 40, ox: 20, oy: 32,
    draw: (ctx, t) => {
      drawBeam(ctx, 17, 0, 17, -34, 7);
      drawPerson(ctx, 0, 0, { look: L.cap, act: 'chop', phase: phaseOf(t, 'work') });
    },
  });
  out.push(person('chop-2', 'chopping', 'another look, the same swing', 'work', { look: L.straw, act: 'chop' }));
  out.push(person('gather', 'gathering', 'down, and into the basket', 'work', { look: L.kerchief, act: 'gather' }));
  out.push(person('hammer', 'hammering', 'a peg into a plank', 'work', { look: L.topknot, act: 'hammer' }));
  out.push(person('tired', 'tired', 'hands on knees', 'rest', { look: L.hood, act: 'tired' }));
  out.push(person('tired-walk', 'tired, walking', 'head down', 'walk', { look: L.cap, act: 'tired' }));
  out.push(person('hurt', 'hurt', 'bandage, sling and crutch', 'rest', { look: L.kerchief, act: 'hurt' }));
  out.push(person('hurt-walk', 'hurt, walking', 'one boot off the ground', 'walk', { look: L.straw, act: 'hurt' }));
  out.push({
    key: 'sit', label: 'sitting by a fire', sub: 'hands out to it', w: 56, h: 40, ox: 18, oy: 32,
    draw: (ctx, t) => {
      drawPerson(ctx, 0, 0, { look: L.straw, act: 'sit', phase: t });
      drawFire(ctx, 22, 2, 'low', t);
    },
  });
  out.push(person('sit-2', 'sitting by a fire', 'facing the other way', 'rest', { look: L.topknot, act: 'sit', faceRight: false }));
  out.push(person('sleep', 'asleep', 'under a coat', 'rest', { look: L.kerchief, act: 'sleep' }, { w: 44, ox: 22 }));
  out.push(person('sleep-2', 'asleep', 'the hat on the belly', 'rest', { look: L.straw, act: 'sleep' }, { w: 48, ox: 22 }));
  return out;
}

/** A straight reach running down the screen, so what crosses it goes level. */
const REACH: Vec2[] = [[-8, -8], [0, 0], [8, 8]];
/** The valley's own river, half its width in tiles: 43px of water. */
const HALF = 0.95;
/** A reach wide enough to need a raft. */
const WIDE = 1.9;

/** Meadow and a reach of river, through the renderer's own bake. */
function river(ctx: Ctx, half = HALF): void {
  const jitter = [0, -0.035, 0.04, -0.015];
  for (let gy = -7; gy <= 7; gy++) {
    for (let gx = -7; gx <= 7; gx++) {
      isoTile(ctx, (gx - gy) * 16, (gx + gy) * 8, shade(PAL.biome.meadow, jitter[(gx * 3 + gy * 5 + 80) % 4]));
    }
  }
  bakeRiver(ctx, REACH, half, riverMood(PLAIN_DAY));
}

function crossings(): FirstCell[] {
  const on = (key: string, label: string, sub: string, draw: FirstCell['draw'], box: Partial<FirstCell> = {}, half = HALF): FirstCell => ({
    key, label, sub, w: 120, h: 62, ox: 60, oy: 36, ground: 'none',
    draw: (ctx, t) => { river(ctx, half); draw(ctx, t); },
    ...box,
  });
  const out: FirstCell[] = [];
  out.push(on('deep', 'the river, deep', 'for comparison: bakeRiver', () => {}));
  out.push(on('shallows', 'a shallow place', 'pale, stony, broken water', (c, t) => drawShallows(c, REACH, 0, 0, HALF, 3, t * 0.2)));
  out.push(on('wade-knee', 'wading, to the knee', 'in the shallow place', (c, t) => {
    drawShallows(c, REACH, 0, 0, HALF, 3, t * 0.2);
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
  for (const [b, word] of [[0.2, 'the first logs'], [0.5, 'the logs, still loose'], [0.7, 'poles across'], [0.9, 'lashed'], [1, 'finished, with a rail']] as const) {
    out.push({
      key: `raft-${b}`, label: 'raft, on the bank', sub: `built ${b}: ${word}`, w: 64, h: 40, ox: 32, oy: 26,
      draw: (c) => drawRaft(c, 0, 0, { built: b }),
    });
  }
  out.push(on('raft-afloat', 'raft, afloat', 'nobody aboard', (c, t) => drawRaft(c, 0, 4, { built: 1, afloat: true, phase: t }), {}, WIDE));
  out.push(on('raft-angled', 'raft, afloat', 'dir 0.8: heading down and to the right', (c, t) =>
    drawRaft(c, 0, 4, { built: 1, dir: 0.8, afloat: true, phase: t }), {}, WIDE));
  out.push(on('raft-crates', 'raft, crossing', 'one person and crates', (c, t) =>
    drawRaftCrossing(c, 0, 6, { crew: [L.cap], goods: 0.6, phase: t * 0.5 }), { h: 74, oy: 46 }, WIDE));
  out.push(on('raft-crossing', 'raft, crossing', 'two people and sacks', (c, t) =>
    drawRaftCrossing(c, 0, 6, { crew: [L.cap, L.straw], goods: 0.3, phase: t * 0.5 }), { h: 74, oy: 46 }, WIDE));
  out.push(on('raft-crossing-full', 'raft, crossing', 'three people and a full load', (c, t) =>
    drawRaftCrossing(c, 0, 6, { crew: [L.topknot, L.kerchief, L.hood], goods: 1, phase: t * 0.5 }), { h: 74, oy: 46 }, WIDE));
  for (const [b, word] of [[0.1, 'posts and a cord'], [0.3, 'one log over'], [0.42, 'both logs over'], [0.65, 'boards going down'], [1, 'finished']] as const) {
    out.push(on(`footbridge-${b}`, 'footbridge', `built ${b}: ${word}`, (c) => drawFootbridge(c, -30, 0, 30, 0, { built: b })));
  }
  out.push(on('footbridge-walk', 'footbridge, in use', 'behind the rail', (c, t) => {
    drawFootbridge(c, -30, 0, 30, 0, { built: 1, layer: 'deck' });
    drawPerson(c, 2, -FOOTBRIDGE_TOP, { look: L.kerchief, load: 'sack', moving: true, phase: phaseOf(t, 'walk') });
    drawFootbridge(c, -30, 0, 30, 0, { built: 1, layer: 'rail' });
  }));
  return out;
}

/** A house by its spec, lit or not: the valley's own art. */
const homes = new Map<boolean, { house: Sprite; panes: Sprite }>();
function homeOf(lit: boolean): { house: Sprite; panes: Sprite } {
  let c = homes.get(lit);
  if (!c) {
    const house = buildStructure({
      role: 'house', accent: '#ef7f93', w: 40, floors: 2, roof: 'gable', progress: 1, condition: 1, chimney: true, lit, seed: 5,
    });
    homes.set(lit, (c = { house, panes: litPanes(house) }));
  }
  return c;
}
let wood: Sprite[] | null = null;
const trees = () => (wood ??= [buildTree(6, 3), buildTree(0, 4), buildTree(1, 9), buildTree(4, 2)]);
const put = (ctx: Ctx, sp: Sprite, x: number, y: number) => ctx.drawImage(sp.c, x - sp.ox, y - sp.oy);

function meadow(ctx: Ctx): void {
  const jitter = [0, -0.035, 0.04, -0.015];
  for (let gy = -9; gy <= 9; gy++) {
    for (let gx = -9; gx <= 9; gx++) {
      isoTile(ctx, (gx - gy) * 16, (gx + gy) * 8, shade(PAL.biome.meadow, jitter[(gx * 3 + gy * 5 + 80) % 4]));
    }
  }
}

function nightThings(): FirstCell[] {
  const out: FirstCell[] = [];
  const box = { w: 44, h: 44, ox: 22, oy: 36 };
  for (const [state, sub] of [['large', 'just fed'], ['low', 'burning down'], ['embers', 'no flame, still warm'], ['dead', 'ash']] as const) {
    out.push({ key: `fire-${state}`, label: `campfire, ${state}`, sub, ...box, draw: (c, t) => drawFire(c, 0, 0, state, t) });
  }
  out.push({ key: 'torch-out', label: 'torch, out', sub: 'stood in the ground', w: 24, h: 34, ox: 12, oy: 28, draw: (c) => drawTorch(c, 0, 0, 0, 0, 14) });
  out.push({ key: 'torch-lit', label: 'torch, burning', sub: 'stood in the ground', w: 24, h: 34, ox: 12, oy: 28, draw: (c, t) => drawTorch(c, 0, 0, 1, t * 2, 14) });
  out.push(person('torch-walk', 'torch, carried', 'side', 'walk', { look: L.hood, torch: 1 }, { h: 44, oy: 38 }));
  out.push(person('torch-front', 'torch, carried', 'front', 'walk', { look: L.straw, torch: 1, view: 'front' }, { h: 44, oy: 38 }));
  out.push(person('torch-back', 'torch, carried', 'back', 'walk', { look: L.cap, torch: 1, view: 'back' }, { h: 44, oy: 38 }));
  out.push(person('torch-carried-out', 'torch, carried, out', 'side', 'walk', { look: L.topknot, torch: 0 }, { h: 44, oy: 38 }));
  for (const lit of [0, 1]) {
    out.push({ key: `post-${lit}`, label: `post light, ${lit ? 'lit' : 'unlit'}`, sub: 'on iron', w: 24, h: 46, ox: 12, oy: 40, draw: (c) => drawPostLight(c, 0, 0, lit) });
    out.push({ key: `post-stone-${lit}`, label: `post light, ${lit ? 'lit' : 'unlit'}`, sub: 'on stone', w: 24, h: 46, ox: 12, oy: 40, draw: (c) => drawPostLight(c, 0, 0, lit, true) });
  }
  for (const lit of [false, true]) {
    out.push({ key: `house-${lit ? 'lit' : 'unlit'}`, label: `windows, ${lit ? 'lit from inside' : 'dark'}`, sub: 'buildStructure', w: 70, h: 80, ox: 34, oy: 62, draw: (c) => put(c, homeOf(lit).house, 0, 0) });
  }
  for (const [b, word] of [[0.25, 'bare poles'], [0.65, 'boughs going on'], [1, 'covered, bedding inside']] as const) {
    out.push({ key: `shelter-${b}`, label: 'rough shelter', sub: `built ${b}: ${word}`, w: 64, h: 56, ox: 32, oy: 40, draw: (c) => drawShelter(c, 0, 0, b) });
  }
  const mat = { w: 46, h: 24, ox: 22, oy: 16 };
  out.push({ key: 'bedroll-rolled', label: 'bedroll', sub: 'tied up', ...mat, draw: (c) => drawBedroll(c, 0, 0, 'rolled') });
  out.push({ key: 'bedroll-laid', label: 'bedroll', sub: 'laid out', ...mat, draw: (c) => drawBedroll(c, 0, 0, 'laid') });
  out.push({ key: 'bedroll-slept', label: 'bedroll', sub: 'somebody asleep in it', ...mat, draw: (c, t) => drawBedroll(c, 0, 0, 'slept', { look: L.topknot, phase: t }) });
  return out;
}

/** The three darknesses everything at night is shown at. */
export const DUSK = 0.4;
export const NIGHTFALL = 0.75;
export const DEEP_NIGHT = 1;
const HOURS = [[DUSK, 'dusk'], [NIGHTFALL, 'nightfall'], [DEEP_NIGHT, 'deep night']] as const;

function nights(): FirstCell[] {
  const out: FirstCell[] = [];
  const cell = (key: string, label: string, dark: number, word: string, w: number, h: number, o: {
    draw: FirstCell['draw']; lights: (t: number) => Light[]; shine?: FirstCell['draw'];
  }) => out.push({
    key: `${key}-${dark}`, label, sub: `dark ${dark}: ${word}`, w, h, ox: w / 2, oy: h * 0.6, ground: 'none',
    draw: (c, t) => { meadow(c); o.draw(c, t); }, night: { dark, lights: o.lights, shine: o.shine },
  });

  // A camp: fire, shelter, a sleeper, and somebody coming in with a torch.
  const walker = (t: number): PersonState => ({ look: L.cap, torch: 1, moving: true, phase: phaseOf(t, 'walk') });
  for (const [dark, word] of HOURS) {
    cell('camp', 'a camp', dark, word, 190, 110, {
      draw: (c, t) => {
        put(c, trees()[0], -70, -18);
        put(c, trees()[1], 74, -26);
        put(c, trees()[2], -46, -34);
        drawShelter(c, -32, 4);
        drawPerson(c, -22, 24, { look: L.kerchief, act: 'sit', phase: t });
        drawFire(c, 4, 20, 'large', t);
        drawBedroll(c, 34, 32, 'slept', { look: L.straw, phase: t });
        drawPerson(c, 62, 8, walker(t));
      },
      lights: (t) => [fireLight(4, 20, 'large', flicker(t)), torchLight(62, 8, 1, flicker(t, 3))],
      shine: (c, t) => { drawFire(c, 4, 20, 'large', t, 'shine'); drawPersonShine(c, 62, 8, walker(t)); },
    });
  }
  // The same fire as it goes down, in the dark.
  for (const state of ['large', 'low', 'embers', 'dead'] as const) {
    cell(`night-fire-${state}`, `campfire, ${state}`, DEEP_NIGHT, 'deep night', 110, 80, {
      draw: (c, t) => { drawPerson(c, -20, 6, { look: L.hood, act: 'sit', phase: t }); drawFire(c, 4, 4, state, t); },
      lights: (t) => [fireLight(4, 4, state, flicker(t))],
      shine: (c, t) => drawFire(c, 4, 4, state, t, 'shine'),
    });
  }
  // Two pools: apart, touching, one.
  for (const [gap, word] of [[62, 'apart'], [40, 'joining'], [16, 'one pool']] as const) {
    cell(`pools-${gap}`, `two torches, ${word}`, DEEP_NIGHT, 'deep night', 200, 80, {
      draw: (c, t) => {
        drawPerson(c, -gap, 4, { look: L.cap, torch: 1, view: 'front', phase: t });
        drawPerson(c, gap, 4, { look: L.topknot, torch: 1, view: 'front', phase: t });
      },
      lights: () => [torchLight(-gap, 4), torchLight(gap, 4)],
      shine: (c, t) => {
        drawPersonShine(c, -gap, 4, { look: L.cap, torch: 1, view: 'front', phase: t });
        drawPersonShine(c, gap, 4, { look: L.topknot, torch: 1, view: 'front', phase: t });
      },
    });
  }
  // A lane: a lamp, a house lit from inside, a lamp nobody has lit.
  for (const [dark, word] of HOURS) {
    cell('lane', 'a lamp and lit windows', dark, word, 190, 100, {
      draw: (c) => { put(c, homeOf(true).house, -20, 4); drawPostLight(c, 34, 16, 1); drawPostLight(c, 82, 8, 0); },
      lights: () => [windowLight(-20, 8, 36), lampLight(34, 16)],
      shine: (c) => { put(c, homeOf(true).panes, -20, 4); drawPostLight(c, 34, 16, 1, false, 'shine'); },
    });
  }
  return out;
}

function outThere(): FirstCell[] {
  const out: FirstCell[] = [];
  const box = { w: 54, h: 34, ox: 26, oy: 28 };
  out.push({ key: 'wolf-stand', label: 'wolf, standing', sub: 'looking at you', ...box, draw: (c) => drawWolf(c, 0, 0, { pose: 'stand' }) });
  out.push({ key: 'wolf-walk', label: 'wolf, walking', sub: 'head low', ...box, draw: (c, t) => drawWolf(c, 0, 0, { pose: 'walk', phase: t * 1.4 }) });
  out.push({ key: 'wolf-run', label: 'wolf, running off', sub: 'ears flat', ...box, draw: (c, t) => drawWolf(c, 0, 0, { pose: 'run', faceRight: false, phase: t * 2.4 }) });
  const line: [number, number][] = [[-46, 12], [-10, 2], [14, -10], [46, -16]];
  for (const [kind, fresh, word] of [['wolf', 1, 'fresh'], ['wolf', 0.25, 'old'], ['boot', 1, 'fresh']] as const) {
    out.push({
      key: `tracks-${kind}-${fresh}`, label: `${kind === 'wolf' ? 'wolf' : 'boot'} tracks, ${word}`, sub: `fresh ${fresh}`,
      w: 96, h: 40, ox: 48, oy: 22, draw: (c) => drawTracks(c, line, { kind, fresh }),
    });
  }
  const den = { w: 130, h: 92, ox: 65, oy: 66, ground: 'none' as const };
  const woods = (c: Ctx, used: number) => {
    meadow(c);
    for (const [k, x, y] of [[0, -48, -22], [2, -24, -30], [0, 14, -32], [1, 46, -24]] as const) put(c, trees()[k], x, y);
    drawDen(c, 0, 0, used);
    put(c, trees()[2], -54, 6);
    put(c, trees()[0], 54, 12);
  };
  out.push({ key: 'den-used', label: 'a den in a wood', sub: 'used 1: bones, bare ground', ...den, draw: (c) => woods(c, 1) });
  out.push({ key: 'den-empty', label: 'a den in a wood', sub: 'used 0: grown over', ...den, draw: (c) => woods(c, 0) });
  const cliff = { w: 180, h: 126, ox: 90, oy: 106, ground: 'none' as const };
  out.push({ key: 'cliff-bare', label: 'a cliff', sub: 'no way up', ...cliff, draw: (c) => { meadow(c); drawCliff(c, 0, 0, { way: 0 }); } });
  out.push({
    key: 'cliff-way', label: 'a cliff, with a rough way up', sub: 'and stone on top', ...cliff,
    draw: (c, t) => {
      meadow(c);
      drawCliff(c, 0, 0);
      const [x, y] = cliffWay()[2];
      drawPerson(c, x, y, { look: L.cap, faceRight: false, moving: true, load: 'pack', phase: phaseOf(t, 'walk') });
    },
  });
  // The edge of the light, at three darknesses.
  const blink = (t: number) => (t % 3.1 > 2.9 ? 0 : 1);
  for (const [dark, word] of HOURS) {
    out.push({
      key: `eyes-${dark}`, label: 'something at the edge of the light', sub: `dark ${dark}: ${word}`,
      w: 190, h: 100, ox: 70, oy: 64, ground: 'none',
      draw: (c, t) => {
        meadow(c);
        for (const [k, x, y] of [[0, 58, -14], [2, 84, -20], [0, 106, -4]] as const) put(c, trees()[k], x, y);
        drawWolf(c, 80, 4, { pose: 'stand', faceRight: false });
        drawPerson(c, -24, 8, { look: L.straw, act: 'sit', phase: t });
        drawFire(c, 0, 6, 'low', t);
      },
      night: {
        dark,
        lights: (t) => [fireLight(0, 6, 'low', flicker(t))],
        shine: (c, t) => {
          drawFire(c, 0, 6, 'low', t, 'shine');
          drawEyes(c, 80 - WOLF_EYES.ahead, 4, { up: WOLF_EYES.up, open: blink(t) });
          drawEyes(c, 71, -22, { up: 14, open: blink(t + 1.4) });
        },
      },
    });
  }
  return out;
}

export const FIRST_GROUPS: () => FirstGroup[] = () => [
  {
    id: 'first-people', title: 'People you can tell apart',
    blurb: 'Five looks, each its own hat, outline and colour. The leader carries a pennant that stands clear of a crowd.',
    cells: people(),
  },
  ...MARKER_GROUPS(),
  {
    id: 'first-carrying', title: 'Carrying',
    blurb: 'What is carried is a state of the person; the two-person log and the handcart are drawn whole. A cart’s load runs from 0 to 1.',
    cells: carrying(),
  },
  {
    id: 'first-working', title: 'Working and resting',
    blurb: 'One phase drives each: a swing, a handful, a breath.',
    cells: working(),
  },
  ...COMPANY_GROUPS(),
  {
    id: 'first-river', title: 'Getting over the river',
    blurb: 'Six ways over, each through its stages. How far a raft or a bridge is built is one number from 0 to 1.',
    cells: crossings(),
  },
  {
    id: 'first-night', title: 'Fires, lamps and beds',
    blurb: 'What a night outdoors needs, by day. The lamps, the campfire, the bonfire’s flames and the house are the valley’s own, with the states they lacked.',
    cells: nightThings(),
  },
  {
    id: 'first-light', title: 'The dark, and light in it',
    blurb: 'paintNight over a finished frame: three darknesses, a fire going out, and two pools that become one. Beyond the light the land can still just be made out.',
    cells: nights(),
  },
  {
    id: 'first-wild', title: 'What is out there',
    blurb: 'A wolf and the signs of one, and a height worth climbing. Eyes are drawn after the dark, so they are all that shows past the light.',
    cells: outThere(),
  },
  ...BEAST_GROUPS(),
  ...RIVER_GROUPS(),
  ...HOME_GROUPS(),
  ...GROUND_GROUPS(),
];

/** Gives off light itself, and has cells of its own at night where that is done
 * properly; under one torch it would only look put out. */
const BURNS = /fire|torch|post-|house-lit|basket|smoke|edge|^sit$|^warm$|^ask$|-lit|house2-(1|full)$|float-day|stone-1|boar-scene|crag-scene|scene/;

/** The same cell in deep night with a torch a little to one side of it, so that
 * half of it is lit and half is not. Null where it has its own night. */
export function inTheDark(cell: FirstCell): FirstCell | null {
  if (cell.night || (!cell.shine && BURNS.test(cell.key))) return null;
  const x = -Math.min(26, cell.ox * 0.6);
  return { ...cell, night: { dark: DEEP_NIGHT, lights: () => [torchLight(x, 6)], shine: cell.shine } };
}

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
  const n = cell.night;
  if (n) {
    const view = {
      x0: -Math.round(cell.ox), y0: -Math.round(cell.oy), scale, dw: cell.w * scale, dh: cell.h * scale,
    };
    paintNight(ctx, (layer ??= makeNightLayer()), view, n.lights(t), n.dark, n.shine && ((c) => n.shine!(c, t)));
  }
}
let layer: NightLayer | null = null;

/**
 * The crag, the bog and the black water: every picture in `art-ground.ts`, one
 * cell for each state, with a few assembled places at the end of each group.
 * Each is a worked example of a call.
 */
import { PAL, buildTree, isoTile, shade, type Ctx, type Sprite } from './art.ts';
import { drawCliff, drawBedroll } from './art-first.ts';
import { LOOKS, drawPerson, type PersonState } from './art-people.ts';
import {
  BOARDWALK_TOP, PEAT_FACE, TUSSOCK_TOP,
  basketAt, floatLight, cutWay, drawBigFish, drawBlackWater, drawBoardWalk, drawBogPool, drawBrushRoad,
  drawCutPath, drawFireFloat, drawFishTrap, drawHoist, drawLandingShadow, drawLitWater, drawLooseBlock, drawMarkerStick,
  drawOilJar, drawPeatBank, drawPeatBricks, drawPeatFire, drawPeatStack, drawRubbleRamp, drawScar,
  drawSledgeRun, drawStoneBlocks, drawTorchStone, drawTussock, drawUnderFish, drawWaterGlow, floatSpots,
  oilLight, peatLight, rubbleWay, turnTowards, wayAt,
} from './art-ground.ts';
import { flicker, torchLight } from './light.ts';
import type { FirstCell, FirstGroup } from './first-cells.ts';

const L = LOOKS;

function land(ctx: Ctx, biome = 'meadow'): void {
  const jitter = [0, -0.035, 0.04, -0.015];
  for (let gy = -12; gy <= 12; gy++) {
    for (let gx = -12; gx <= 12; gx++) {
      isoTile(ctx, (gx - gy) * 16, (gx + gy) * 8, shade(PAL.biome[biome], jitter[(gx * 3 + gy * 5 + 80) % 4]));
    }
  }
}
let wood: Sprite[] | null = null;
const trees = () => (wood ??= [buildTree(6, 3), buildTree(0, 4), buildTree(1, 9)]);
const put = (ctx: Ctx, sp: Sprite, x: number, y: number) => ctx.drawImage(sp.c, x - sp.ox, y - sp.oy);

/* ---------------------------------- crag ---------------------------------- */

const H = 62;

function crag(): FirstCell[] {
  const out: FirstCell[] = [];
  const face = { w: 180, h: 126, ox: 90, oy: 104, ground: 'none' as const };
  const on = (key: string, label: string, sub: string, draw: FirstCell['draw'], box: Partial<FirstCell> = {}) =>
    out.push({ key: `crag-${key}`, label, sub, ...face, draw: (c, t) => { land(c); draw(c, t); }, ...box });

  for (const [b, word] of [
    [0, 'choked with bramble'], [0.3, 'partly cut'], [0.75, 'cut through, steps going in'], [1, 'finished, with steps'],
  ] as const) {
    on(`path-${b}`, 'a path up the crag', `built ${b}: ${word}`, (c, t) => {
      drawCliff(c, 0, 0, { way: 0, stone: 0.3 });
      drawCutPath(c, 0, 0, { built: b });
      if (b === 1) {
        const [x, y] = wayAt(cutWay(), 0.5);
        drawPerson(c, x, y, { look: L.cap, load: 'pack', faceRight: false, moving: true, phase: t * 1.6 });
      }
    });
  }

  const bay = { w: 90, h: 140, ox: 45, oy: 110, ground: 'none' as const };
  for (const [key, b, lift, word] of [
    ['post', 0.2, 0, 'built 0.2: one upright'],
    ['frame', 0.5, 0, 'built 0.5: two uprights and a beam'],
    ['line', 0.8, 0, 'built 0.8: the wheel and a line'],
    ['low', 1, 0, 'built 1, lift 0: a block on the ground'],
    ['half', 1, 0.5, 'built 1, lift 0.5'],
    ['high', 1, 1, 'built 1, lift 1: at the edge'],
  ] as const) {
    on(`hoist-${key}`, 'a hoist at the edge', word, (c, t) => {
      drawCliff(c, 0, 0, { way: 0, stone: 0 });
      drawHoist(c, 0, -H, { built: b, lift, phase: t });
    }, bay);
  }

  for (const [n, word] of [[1, 'one'], [3, 'a few'], [4, 'a course'], [7, 'a stack going up'], [10, 'a full stack']] as const) {
    out.push({ key: `crag-blocks-${n}`, label: 'squared stone', sub: `count ${n}: ${word}`, w: 62, h: 60, ox: 31, oy: 44, draw: (c) => drawStoneBlocks(c, 0, 0, n) });
  }

  const drop = { w: 100, h: 130, ox: 46, oy: 84, ground: 'none' as const };
  for (const [key, word, prise, shadow, fall, dust] of [
    ['loose', 'sitting loose', 0, 0, 0, 0],
    ['dust', 'prise 0.5: dust first', 0.5, 0, 0, 0],
    ['shadow', 'prise 1: then the shadow', 1, 0.6, 0, 0],
    ['fall', 'fall 0.6', 1, 1, 0.6, 0],
    ['land', 'fall 1, dust 0.8', 1, 0, 1, 0.8],
    ['lies', 'fall 1: where it lies', 1, 0, 1, 0],
  ] as const) {
    on(`prise-${key}`, 'a block prised off', word, (c, t) => {
      drawCliff(c, 0, 0, { way: 0, stone: 0 });
      drawLandingShadow(c, 0, 24, shadow);
      drawLooseBlock(c, 0, 24, { prise, fall, dust, h: H + 24, phase: t });
    }, drop);
  }
  on('scar', 'where blocks came from', 'pale until it weathers', (c) => {
    drawCliff(c, 0, 0, { way: 0, stone: 0.3 });
    drawScar(c, -6, -H + 1, 30, 1);
    drawScar(c, 28, -H + 2, 20, 4);
  });

  for (const [f, word] of [[0.25, 'a heap'], [0.6, 'half way up'], [1, 'a way up and down']] as const) {
    on(`ramp-${f}`, 'a ramp of rubble', `fallen ${f}: ${word}`, (c, t) => {
      drawCliff(c, 0, 0, { way: 0, stone: 0.3 });
      drawRubbleRamp(c, 6, 2, { fallen: f });
      if (f === 1) {
        const [x, y] = wayAt(rubbleWay(), 0.55);
        drawPerson(c, 6 + x, 2 + y, { look: L.kerchief, load: 'sack', faceRight: false, moving: true, phase: t * 1.6 });
      }
    }, { oy: 98 });
  }

  const slide = { w: 190, h: 140, ox: 78, oy: 106, ground: 'none' as const };
  for (const [b, word] of [[0.25, 'scraped bare, part way'], [0.65, 'rollers going down'], [1, 'finished']] as const) {
    on(`run-${b}`, 'a sledge run', `built ${b}: ${word}`, (c) => {
      drawCliff(c, 0, 0, { way: 0, stone: 0.3 });
      drawSledgeRun(c, 30, -H - 4, 88, 22, { built: b });
    }, slide);
  }
  out.push({ key: 'crag-run-flat', label: 'a sledge run, on the level', sub: 'from the foot onwards', w: 120, h: 50, ox: 60, oy: 26, draw: (c) => drawSledgeRun(c, -46, -8, 46, 10, { built: 1 }) });

  on('scene', 'work at the crag', 'the path, and the hoist with a block on it', (c, t) => {
    drawCliff(c, 0, 0, { way: 1, stone: 0.4 });
    drawCutPath(c, 0, 0, { built: 1 });
    drawHoist(c, 44, -H + 4, { built: 1, lift: 0.55, h: H - 2, phase: t });
    drawPerson(c, 21, -H + 3, { look: L.topknot, act: 'pull', faceRight: false, phase: t });
    const [x, y] = wayAt(cutWay(), 0.42);
    drawPerson(c, x, y, { look: L.cap, load: 'pack', faceRight: false, moving: true, phase: t * 1.6 });
    drawStoneBlocks(c, 4, 18, 3);
    drawPerson(c, 74, 16, { look: L.kerchief, view: 'back', phase: t });
  }, { w: 195, h: 144, ox: 94, oy: 112 });
  const dig = (c: Ctx, t: number) => {
    land(c);
    drawCliff(c, 0, 0, { way: 1, stone: 0.3 });
    drawScar(c, 46, -H + 4, 26, 2);
    drawRubbleRamp(c, 40, 1, { fallen: 0.5 });
    drawLandingShadow(c, -30, 24, 0.8);
    drawLooseBlock(c, -30, 24, { prise: 0.9, h: H + 23, phase: t });
    drawPerson(c, -54, -H + 6, { look: L.hood, act: 'prise', phase: t });
    drawPerson(c, 12, 28, { look: L.straw, faceRight: false, phase: t });
  };
  on('scene-prise', 'prising a block off', 'stand clear of the shadow', dig, { w: 195, h: 144, ox: 94, oy: 106 });
  return out;
}

/* ----------------------------------- bog ---------------------------------- */

function bog(): FirstCell[] {
  const out: FirstCell[] = [];
  const cell = (key: string, label: string, sub: string, w: number, h: number, draw: FirstCell['draw'], more: Partial<FirstCell> = {}) =>
    out.push({ key: `bog-${key}`, label, sub, w, h, ox: w / 2, oy: Math.round(h * 0.6), ground: 'none', draw: (c, t) => { land(c, 'wetland'); draw(c, t); }, ...more });

  cell('pool', 'a black pool', 'w 70', 100, 56, (c, t) => drawBogPool(c, 0, -4, { w: 70, seed: 2, phase: t }));
  cell('pool-small', 'a black pool', 'w 34, another seed', 60, 56, (c, t) => drawBogPool(c, 0, -4, { w: 34, seed: 5, phase: t }));
  const wet = (c: Ctx, t: number) => drawBogPool(c, 0, 0, { w: 60, seed: 3, phase: t });
  cell('tussock-bright', 'a tussock that holds', 'holds: true', 76, 56, (c, t) => { wet(c, t); drawTussock(c, 0, 0, { holds: true }); });
  cell('tussock-stood', 'a tussock that holds', 'somebody on it', 76, 56, (c, t) => {
    wet(c, t);
    drawTussock(c, 0, 0, { holds: true });
    drawPerson(c, 0, -TUSSOCK_TOP + 2, { look: L.straw, phase: t });
  });
  for (const [s, word] of [[0, 'dull and limp'], [0.5, 'going down'], [1, 'gone']] as const) {
    cell(`tussock-dull-${s}`, 'a tussock that sinks', `sunk ${s}: ${word}`, 76, 56, (c, t) => { wet(c, t); drawTussock(c, 0, 0, { holds: false, sunk: s, phase: t }); });
  }
  cell('stick', 'a marker stick', 'by a tussock that holds', 76, 56, (c, t) => {
    wet(c, t);
    drawTussock(c, 0, 2, { holds: true });
    drawMarkerStick(c, 11, 2, { phase: t });
  });

  const span = (c: Ctx, t: number) => { drawBogPool(c, 0, 0, { w: 104, seed: 7, phase: t }); };
  for (const [b, word] of [[0, 'the boards by the edge'], [0.35, 'the first ones down'], [0.7, 'further out'], [1, 'all the way']] as const) {
    cell(`boards-${b}`, 'a board walk', `built ${b}: ${word}`, 170, 80, (c, t) => {
      span(c, t);
      drawBoardWalk(c, -54, -14, 56, 12, { built: b });
      if (b === 1) drawPerson(c, 6, -BOARDWALK_TOP, { look: L.topknot, load: 'sack', moving: true, phase: t * 1.6 });
    }, { oy: 42 });
  }
  for (const [b, word] of [[0, 'branches heaped by the edge'], [0.35, 'the first laid'], [0.7, 'trodden, and more going on'], [1, 'trodden in, for a cart']] as const) {
    cell(`brush-${b}`, 'a brushwood road', `built ${b}: ${word}`, 170, 80, (c, t) => {
      span(c, t);
      drawBrushRoad(c, -56, -14, 58, 14, { built: b });
    }, { oy: 42 });
  }
  cell('brush-down', 'a brushwood road', 'going the other way', 130, 90, (c, t) => {
    drawBogPool(c, 0, 0, { w: 90, seed: 4, phase: t });
    drawBrushRoad(c, 40, -30, -42, 22, { built: 1 });
  }, { oy: 46 });

  for (const [k, word] of [[0, 'as it was found'], [0.4, 'begun'], [1, 'well cut']] as const) {
    cell(`bank-${k}`, 'a bank of peat', `cut ${k}: ${word}`, 110, 80, (c) => drawPeatBank(c, 0, 0, { cut: k }), { oy: 60 });
  }
  cell('bricks-few', 'cut peat', 'count 4, dry 0: wet', 84, 44, (c) => drawPeatBricks(c, 0, 0, { count: 4 }));
  cell('bricks-wet', 'cut peat', 'count 12, dry 0: laid out', 84, 44, (c) => drawPeatBricks(c, 0, -2, { count: 12 }), { oy: 22 });
  cell('bricks-dry', 'cut peat', 'count 12, dry 1: built up in threes', 84, 44, (c) => drawPeatBricks(c, 0, 0, { count: 12, dry: 1 }));
  for (const f of [0.2, 0.5, 1]) {
    cell(`stack-${f}`, 'a stack of peat', `full ${f}${f === 1 ? ': roofed with turf' : ''}`, 64, 64, (c) => drawPeatStack(c, 0, 0, f), { oy: 50 });
  }
  for (const [s, word] of [['fresh', 'just banked up'], ['burning', 'until morning']] as const) {
    cell(`fire-${s}`, `a peat fire, ${s}`, word, 70, 72, (c, t) => drawPeatFire(c, 0, 0, s, t), { oy: 56 });
    cell(`fire-${s}-night`, `a peat fire, ${s}`, 'deep night', 130, 90, (c, t) => {
      drawPerson(c, -32, 4, { look: L.hood, act: 'sit', phase: t });
      drawPeatFire(c, 0, 0, s, t);
    }, { night: { dark: 1, lights: () => [peatLight(0, 0, s === 'fresh' ? 0.5 : 1)], shine: (c, t) => drawPeatFire(c, 0, 0, s, t, 'shine') } });
  }

  const place = (c: Ctx, t: number) => {
    drawBogPool(c, -40, 14, { w: 96, seed: 7, phase: t });
    drawPeatBank(c, 40, -14, { cut: 1, spade: false });
    drawPerson(c, 40 + PEAT_FACE[0], -14 + PEAT_FACE[1], { look: L.cap, act: 'dig', phase: t });
    drawPeatStack(c, -26, -28, 0.6);
    drawTussock(c, -66, 14, { holds: true, seed: 2 });
    drawTussock(c, -20, 14, { holds: true, seed: 4 });
    drawTussock(c, -42, 26, { holds: false, seed: 5 });
    drawMarkerStick(c, -9, 15, { phase: t });
    drawPerson(c, -20, 14 - TUSSOCK_TOP + 2, { look: L.kerchief, load: 'sack', faceRight: false, phase: t });
    drawPeatBricks(c, 30, 30, { count: 8 });
  };
  cell('scene', 'work at the bog', 'hopping over, and cutting', 195, 124, place, { oy: 66 });
  const night = (key: string, dark: number, word: string) => cell(key, 'a night by a peat fire', word, 195, 110, (c, t) => {
    drawBogPool(c, 66, -22, { w: 70, seed: 2, phase: t });
    put(c, trees()[0], -76, -14);
    drawPeatStack(c, -46, 2, 1);
    drawPeatFire(c, 0, 8, 'burning', t);
    drawBedroll(c, 44, 16, 'slept', { look: L.straw, phase: t });
    drawBedroll(c, -36, 30, 'slept', { look: L.topknot, phase: t + 1 });
  }, { night: { dark, lights: () => [peatLight(0, 8)], shine: (c, t) => drawPeatFire(c, 0, 8, 'burning', t, 'shine') } });
  night('night-dusk', 0.4, 'dark 0.4: dusk');
  night('night-deep', 1, 'dark 1: everybody asleep');
  return out;
}

/* ------------------------------- black water ------------------------------ */

function water(): FirstCell[] {
  const out: FirstCell[] = [];
  const cell = (key: string, label: string, sub: string, w: number, h: number, draw: FirstCell['draw'], more: Partial<FirstCell> = {}) =>
    out.push({ key: `water-${key}`, label, sub, w, h, ox: w / 2, oy: Math.round(h / 2), ground: 'none', draw: (c, t) => { land(c); draw(c, t); }, ...more });
  /** Nothing but water, for what only makes sense on it. */
  const open = (c: Ctx, t: number) => drawBlackWater(c, 0, 0, { w: 420, h: 260, reeds: 0, seed: 3, phase: t });

  cell('lake', 'the black water', 'by day', 195, 116, (c, t) => drawBlackWater(c, 0, 4, { w: 164, h: 76, seed: 4, phase: t }));
  cell('shore', 'the near shore', 'layer near, over what floats', 130, 70, (c, t) => drawBlackWater(c, 0, -52, { w: 230, h: 130, seed: 2, phase: t }));
  cell('lake-night', 'the black water', 'deep night', 195, 116, (c, t) => drawBlackWater(c, 0, 4, { w: 164, h: 76, seed: 4, phase: t }), { night: { dark: 1, lights: () => [] } });

  for (const [b, f, word] of [
    [0.15, 0, 'the first stakes'], [0.4, 0, 'all the stakes in'], [0.7, 0, 'weaving'], [1, 0, 'set, and empty'], [1, 0.4, 'fish 0.4'], [1, 1, 'fish 1: full'],
  ] as const) {
    cell(`trap-${b}${b === 1 ? `-${f}` : ''}`, 'a fish trap', `built ${b}: ${word}`, 130, 60, (c, t) => { open(c, t); drawFishTrap(c, 0, 2, { built: b, fish: f, phase: t }); });
  }

  for (const [key, dir, deep, word] of [['level', 0, 0, 'just under'], ['down', Math.PI * 0.4, 0, 'nose down the screen'], ['deep', Math.PI, 0.8, 'deep 0.8']] as const) {
    cell(`shape-${key}`, 'a long shape', word, 64, 48, (c, t) => { open(c, t); drawUnderFish(c, 0, 0, { dir, deep, phase: t }); });
  }
  // The same three as they come round to a torch.
  const shapes: [number, number, number][] = [[-44, 4, Math.PI * 0.9], [-18, 26, Math.PI * 0.6], [48, 18, -0.2]];
  const swim = (c: Ctx, t: number, k: number, part: 'all' | 'shine') => {
    for (const [i, [x, y, d]] of shapes.entries()) drawUnderFish(c, x, y, { dir: turnTowards(d, Math.atan2(-14 - y, 2 - x), k), phase: t + i * 0.3, part });
  };
  for (const [k, word] of [[0, 'before the light'], [0.5, 'turning'], [1, 'heading for it']] as const) {
    const lit = k > 0 ? 1 : 0;
    const who: PersonState = { look: L.hood, faceRight: false, phase: 0 };
    cell(`turning-${k}`, 'shapes, and a torch on the bank', `turn ${k}: ${word}`, 160, 100, (c, t) => {
      drawBlackWater(c, 0, 52, { w: 330, h: 150, reeds: 0.5, seed: 6, phase: t });
      if (lit) drawLitWater(c, 16, 10, 84);
      swim(c, t, k, 'all');
      drawTorchStone(c, 2, -24, { lit, phase: t });
      drawPerson(c, 0, -27, { ...who, phase: t });
    }, {
      oy: 58,
      night: {
        dark: 1, lights: (t) => (lit ? [{ ...torchLight(16, 2, 1, flicker(t)), r: 92 }] : []),
        shine: (c, t) => { swim(c, t, k, 'shine'); if (lit) { drawWaterGlow(c, 19, -6, { r: 22, phase: t, k: 0.8 }); drawTorchStone(c, 2, -24, { lit, phase: t, part: 'shine' }); } },
      },
    });
  }
  for (const lit of [0, 1]) {
    out.push({ key: `water-stone-${lit}`, label: 'a flat stone and a torch stand', sub: lit ? 'lit' : 'out', w: 60, h: 52, ox: 26, oy: 42, draw: (c, t) => drawTorchStone(c, 0, 0, { lit, phase: t }) });
  }

  out.push({ key: 'water-fish-lying', label: 'a big fish', sub: 'lying', w: 56, h: 40, ox: 28, oy: 28, draw: (c) => drawBigFish(c, 0, 0, { pose: 'lying' }) });
  out.push({
    key: 'water-fish-held', label: 'a big fish', sub: 'held, by somebody facing you', w: 56, h: 40, ox: 28, oy: 33,
    draw: (c, t) => { drawPerson(c, 0, 0, { look: L.straw, view: 'front', phase: t }); drawBigFish(c, 0, 0, { pose: 'held', skin: L.straw.skin }); },
  });
  out.push({
    key: 'water-fish-held-left', label: 'a big fish', sub: 'held the other way', w: 56, h: 40, ox: 28, oy: 33,
    draw: (c, t) => { drawPerson(c, 0, 0, { look: L.topknot, view: 'front', phase: t }); drawBigFish(c, 0, 0, { pose: 'held', faceRight: false, skin: L.topknot.skin }); },
  });
  out.push({ key: 'water-jar', label: 'a jar of oil', sub: 'stopped', w: 40, h: 42, ox: 20, oy: 34, draw: (c) => drawOilJar(c, 0, 0) });
  out.push({ key: 'water-jar-lit', label: 'a jar of oil', sub: 'lit 1: a wick in it', w: 40, h: 42, ox: 20, oy: 34, draw: (c, t) => drawOilJar(c, 0, 0, { lit: 1, phase: t }) });
  cell('jar-night', 'an oil lamp', 'deep night', 110, 76, (c, t) => { drawOilJar(c, 4, 10, { lit: 1, phase: t }); drawPerson(c, -16, 10, { look: L.kerchief, phase: t }); }, {
    night: { dark: 1, lights: () => [oilLight(4, 10)], shine: (c, t) => drawOilJar(c, 4, 10, { lit: 1, phase: t, part: 'shine' }) },
  });

  for (const [b, word] of [[0.3, 'two light logs'], [0.6, 'tied'], [1, 'the basket on']] as const) {
    out.push({ key: `water-float-${b}`, label: 'a float with a fire basket', sub: `built ${b}: ${word}`, w: 104, h: 54, ox: 44, oy: 40, draw: (c) => drawFireFloat(c, 0, 0, { built: b, afloat: false }) });
  }
  const crew = (c: Ctx, x: number, y: number, t: number) => {
    const s = floatSpots();
    drawPerson(c, x + s.pole[0], y + s.pole[1], { look: L.cap, act: 'pole', phase: t * 0.4 });
    drawPerson(c, x + s.bow[0], y + s.bow[1], { look: L.topknot, spear: 'up', phase: t });
  };
  cell('float-day', 'a float, on the water', 'the basket lit, by day', 130, 74, (c, t) => { open(c, t); drawFireFloat(c, -10, 14, { lit: 1, phase: t }); crew(c, -10, 14, t); }, { oy: 42 });

  const hunt = (key: string, dark: number, word: string) => {
    const X = -20;
    const Y = 10;
    const under = (c: Ctx, t: number, part: 'all' | 'shine') => {
      const to = (x: number, y: number, was: number) => turnTowards(was, Math.atan2(Y + 6 - y, X + basketAt()[0] - x), 0.9);
      for (const [i, [x, y, d]] of ([[62, 8, 3], [44, 38, -2], [-10, 40, 0.4], [-74, -8, 1]] as const).entries()) {
        drawUnderFish(c, x, y, { dir: i === 3 ? 0.3 : to(x, y, d), deep: i === 3 ? 0.5 : 0, phase: t + i * 0.3, part });
      }
    };
    cell(key, 'out on the black water', word, 195, 130, (c, t) => {
      drawBlackWater(c, 0, 8, { w: 236, h: 124, seed: 4, phase: t, layer: 'water' });
      drawLitWater(c, X + basketAt()[0], Y + 8, 62, dark);
      under(c, t, 'all');
      drawFireFloat(c, X, Y, { lit: 1, phase: t });
      crew(c, X, Y, t);
      drawBlackWater(c, 0, 8, { w: 236, h: 124, seed: 4, phase: t, layer: 'near' });
    }, {
      oy: 66,
      night: {
        dark, lights: (t) => [floatLight(X, Y, true, flicker(t))],
        shine: (c, t) => {
          under(c, t, 'shine');
          drawWaterGlow(c, X + basketAt()[0], Y + 7, { phase: t });
          drawFireFloat(c, X, Y, { lit: 1, phase: t, part: 'shine' });
        },
      },
    });
  };
  hunt('night-dusk', 0.4, 'dark 0.4: dusk');
  hunt('night-deep', 1, 'dark 1: one poles, one stands ready');
  cell('scene', 'the lake by day', 'the trap set, and the catch', 195, 124, (c, t) => {
    drawBlackWater(c, 6, -30, { w: 250, h: 110, seed: 4, phase: t, layer: 'water' });
    drawFishTrap(c, 6, -4, { built: 1, fish: 0.6, phase: t });
    const p: PersonState = { look: L.kerchief, view: 'front', phase: t };
    drawPerson(c, -44, 48, p);
    drawBigFish(c, -44, 48, { pose: 'held', skin: L.kerchief.skin });
    drawOilJar(c, -14, 50);
    drawOilJar(c, 2, 54);
    drawBigFish(c, 38, 52, { pose: 'lying', faceRight: false });
  }, { oy: 62 });
  return out;
}

export const GROUND_GROUPS = (): FirstGroup[] => [
  {
    id: 'first-crag', title: 'The crag',
    blurb: 'Ways to get stone down off a height: a path cut up the end of it, a hoist at the edge, a block prised off, the ramp that leaves, and a run for a sledge.',
    cells: crag(),
  },
  {
    id: 'first-bog', title: 'The bog',
    blurb: 'Bright tussocks hold and dull ones sink. Two ways to lay a dry path, a bank of peat, and the fire it makes, which burns low and red until morning.',
    cells: bog(),
  },
  {
    id: 'first-water', title: 'The black water',
    blurb: 'A lake that is empty by day. A woven trap, shapes that turn towards a light, the catch and its oil, and a float with a fire over the bow.',
    cells: water(),
  },
];

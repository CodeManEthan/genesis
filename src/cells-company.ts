/**
 * Catalog cells for what people do together, wear and carry. See
 * `first-cells.ts` for what a cell is.
 */
import { drawCarried, drawBalloon, drawDownRing, drawSledge, drawStretcher } from './art-company.ts';
import { drawFire } from './art-first.ts';
import { drawStoneBlocks } from './art-ground.ts';
import { LOOKS, drawPerson, type PersonState } from './art-people.ts';
import type { FirstCell, FirstGroup } from './first-cells.ts';
import { markerTip } from './marker.ts';

const L = LOOKS;
const walk = (t: number) => t * 1.6;

export function COMPANY_GROUPS(): FirstGroup[] {
  const signs: FirstCell[] = [];
  const gear: FirstCell[] = [];
  const care: FirstCell[] = [];
  const one = (list: FirstCell[], key: string, label: string, sub: string, s: PersonState, box: Partial<FirstCell> = {}) => list.push({
    key, label, sub, w: 48, h: 44, ox: 24, oy: 37,
    draw: (c, t) => drawPerson(c, 0, 0, { ...s, phase: s.moving ? walk(t) : t }), ...box,
  });
  /* what they do with their hands, and with each other */
  one(signs, 'wave', 'waving', 'side', { look: L.cap, act: 'wave' });
  one(signs, 'wave-front', 'waving', 'front', { look: L.kerchief, act: 'wave', view: 'front' });
  one(signs, 'point', 'pointing', 'side', { look: L.cap, act: 'point' });
  one(signs, 'point-left', 'pointing', 'the other way, front', { look: L.straw, act: 'point', view: 'front', faceRight: false });
  one(signs, 'wet', 'dripping wet', 'wet 1', { look: L.straw, wet: 1 });
  one(signs, 'wet-front', 'dripping wet', 'wet 0.5, front', { look: L.hood, wet: 0.5, view: 'front' });
  signs.push({
    key: 'warm', label: 'warming hands', sub: 'standing at a fire', w: 56, h: 44, ox: 18, oy: 37,
    draw: (c, t) => { drawPerson(c, 0, 0, { look: L.topknot, act: 'warm', phase: t }); drawFire(c, 22, 2, 'low', t); },
  });
  one(signs, 'eat', 'eating', 'from a bowl', { look: L.cap, act: 'eat' });
  one(signs, 'eat-2', 'eating', 'a child', { look: { ...L.kerchief, age: 'child' }, act: 'eat', faceRight: false });
  one(signs, 'dig', 'digging', 'a cut brick on the spade', { look: L.cap, act: 'dig' });
signs.push({
    key: 'prise', label: 'prising', sub: 'leaning on a pole under a stone', w: 70, h: 44, ox: 20, oy: 37,
    draw: (c, t) => { drawStoneBlocks(c, 29, 2, 1); drawPerson(c, 0, 0, { look: L.hood, act: 'prise', phase: t }); },
  });
  signs.push({
    key: 'talk', label: 'talking', sub: 'a hand and a balloon', w: 76, h: 58, ox: 22, oy: 51,
    draw: (c, t) => {
      const a: PersonState = { look: L.kerchief, act: 'talk', phase: t };
      drawPerson(c, 0, 0, a);
      drawPerson(c, 30, 0, { look: L.cap, faceRight: false, phase: t });
      const [dx, dy] = markerTip(a);
      drawBalloon(c, dx + 3, dy + 2, 'talk', t);
    },
  });
  signs.push({
    key: 'ask', label: 'asking to lead', sub: 'a little apart from the fire', w: 140, h: 70, ox: 30, oy: 54,
    draw: (c, t) => {
      const a: PersonState = { look: L.topknot, act: 'ask', phase: t };
      drawPerson(c, 0, 0, a);
      const [dx, dy] = markerTip(a);
      drawBalloon(c, dx + 2, dy + 2, 'lead', t);
      drawPerson(c, 58, 4, { look: L.hood, act: 'sit', phase: t });
      drawFire(c, 78, 6, 'low', t);
      drawPerson(c, 98, 4, { look: L.straw, act: 'sit', faceRight: false, phase: t });
      drawPerson(c, 80, -8, { look: L.cap, faceRight: false, phase: t });
    },
  });
  /* what they wear and carry */
  for (const [full, word] of [[0, 'empty'], [0.5, 'half full'], [1, 'full']] as const) {
    one(gear, `frame-${full}`, `pack frame, ${word}`, 'side', { look: L.hood, load: 'frame', full, moving: true });
  }
  one(gear, 'frame-front', 'pack frame, full', 'front', { look: L.cap, load: 'frame', view: 'front', moving: true });
  one(gear, 'frame-back', 'pack frame, full', 'back', { look: L.cap, load: 'frame', view: 'back', moving: true });
  const tall = { h: 52, oy: 46, w: 56, ox: 26 };
  one(gear, 'spear-up', 'a spear', 'butt on the ground', { look: L.cap, spear: 'up' }, tall);
  one(gear, 'spear-front', 'a spear', 'front', { look: L.topknot, spear: 'up', view: 'front' }, tall);
  one(gear, 'spear-level', 'a spear, levelled', 'point first', { look: L.hood, spear: 'level', moving: true }, tall);
  for (const kind of ['hide', 'pelt'] as const) {
    for (const view of ['side', 'front', 'back'] as const) {
      one(gear, `${kind}-${view}`, kind === 'hide' ? 'a boar’s hide, worn' : 'a wolf’s pelt, worn', view, { look: L.straw, worn: kind, view });
    }
  }
  one(gear, 'pelt-sit', 'a wolf’s pelt, worn', 'sitting', { look: L.topknot, worn: 'pelt', act: 'sit' });
  one(gear, 'fish', 'a big fish', 'in both arms', { look: L.kerchief, load: 'fish', moving: true });
  one(gear, 'fish-front', 'a big fish', 'front', { look: L.topknot, load: 'fish', view: 'front' });
  for (const [load, goods, word] of [[0, 'logs', 'empty'], [0.6, 'logs', 'logs'], [1, 'sacks', 'full of sacks'], [1, 'stone', 'full of stone']] as const) {
    gear.push({
      key: `sledge-${goods}-${load}`, label: `sledge, ${word}`, sub: 'pulled by a rope', w: 74, h: 42, ox: 54, oy: 36,
      draw: (c, t) => drawSledge(c, 0, 0, { load, goods, look: goods === 'logs' ? L.cap : L.kerchief, moving: true, phase: walk(t) }),
    });
  }
  gear.push({ key: 'sledge-left', label: 'sledge, left standing', sub: 'the rope on the grass', w: 74, h: 42, ox: 54, oy: 36, draw: (c) => drawSledge(c, 0, 0, { load: 0 }) });
  /* down, and brought home */
  const flat = { w: 64, h: 38, ox: 30, oy: 24 };
  one(care, 'down', 'down on the ground', 'the hat has rolled away', { look: L.straw, act: 'down' }, flat);
  one(care, 'down-2', 'down on the ground', 'another look', { look: L.kerchief, act: 'down', faceRight: false }, flat);
  for (const left of [1, 0.6, 0.2]) {
    care.push({
      key: `down-ring-${left}`, label: 'down, and how long is left', sub: `left ${left}`, ...flat,
      draw: (c, t) => { drawDownRing(c, 0, 0, left); drawPerson(c, 0, 0, { look: L.hood, act: 'down', phase: t }); },
    });
  }
  care.push({
    key: 'carried-one', label: 'carried by one', sub: 'across the shoulders', w: 56, h: 44, ox: 28, oy: 37,
    draw: (c, t) => drawCarried(c, 0, 0, { by: L.cap, who: L.kerchief, moving: true, phase: walk(t) }),
  });
  care.push({
    key: 'carried-one-2', label: 'carried by one', sub: 'other looks, the other way', w: 56, h: 44, ox: 28, oy: 37,
    draw: (c, t) => drawCarried(c, 0, 0, { by: L.straw, who: L.topknot, faceRight: false, moving: true, phase: walk(t) }),
  });
  care.push({
    key: 'carried-two', label: 'carried by two', sub: 'a blanket on two poles', w: 76, h: 44, ox: 16, oy: 37,
    draw: (c, t) => drawStretcher(c, 44, 0, 0, 0, { front: L.hood, back: L.cap, who: L.straw, moving: true, phase: walk(t) }),
  });
  care.push({
    key: 'carried-two-2', label: 'carried by two', sub: 'other looks, on a slope', w: 76, h: 52, ox: 60, oy: 37,
    draw: (c, t) => drawStretcher(c, -44, 8, 0, 0, { front: L.kerchief, back: L.topknot, who: L.cap, moving: true, phase: walk(t) }),
  });
  return [
    { id: 'first-signs', title: 'Hands, and what they say', blurb: 'Waving, pointing, warming, eating, talking, and somebody who asks to lead. A balloon holds the pennant they are asking for.', cells: signs },
    { id: 'first-gear', title: 'Worn, held and pulled', blurb: 'A pack frame, a spear, a hide and a pelt, a big fish, and a sledge for where wheels will not go.', cells: gear },
    { id: 'first-care', title: 'Down, and brought home', blurb: 'Somebody down lies as they fell, with no pillow or blanket. One can carry them on a shoulder, two on a stretcher.', cells: care },
  ];
}

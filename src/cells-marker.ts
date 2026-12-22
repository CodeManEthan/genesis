/**
 * Catalog cells for a town of people and for the marker. See `first-cells.ts`
 * for what a cell is.
 */
import { PAL, buildTree, isoTile, mulberry32, shade, type Ctx, type Sprite } from './art.ts';
import { drawBedroll, drawFire, drawRaftCrossing, drawShelter, raftCrew } from './art-first.ts';
import {
  LOOKS, cartPuller, drawHandcart, drawLongLog, drawPerson, drawPersonShine, longLogPair,
  type Age, type Look, type PersonState,
} from './art-people.ts';
import { carrier, drawCarried, drawSledge, sledgePuller } from './art-company.ts';
import type { FirstCell, FirstGroup } from './first-cells.ts';
import { fireLight, flicker, torchLight } from './light.ts';
import { drawMarker, drawMarkerPass, drawMarkerPoint, markerTip } from './marker.ts';
import { townLooks } from './townsfolk.ts';

const TOWN = 7;

function meadow(ctx: Ctx, n = 9): void {
  const jitter = [0, -0.035, 0.04, -0.015];
  for (let gy = -n; gy <= n; gy++) {
    for (let gx = -n; gx <= n; gx++) {
      isoTile(ctx, (gx - gy) * 16, (gx + gy) * 8, shade(PAL.biome.meadow, jitter[(gx * 3 + gy * 5 + 800) % 4]));
    }
  }
}

let wood: Sprite[] | null = null;
const trees = () => (wood ??= [buildTree(6, 3), buildTree(0, 4), buildTree(1, 9), buildTree(4, 2)]);
const put = (ctx: Ctx, sp: Sprite, x: number, y: number) => ctx.drawImage(sp.c, x - sp.ox, y - sp.oy);

function town(): FirstCell[] {
  const out: FirstCell[] = [];
  const forty = townLooks(TOWN, 40);
  for (const [view, word] of [['front', 'facing'], ['side', 'from the side']] as const) {
    out.push({
      key: `town-${view}`, label: 'forty people', sub: `townLooks(${TOWN}, 40), ${word}`,
      w: 190, h: 172, ox: 14, oy: 32,
      draw: (c, t) => forty.forEach((look, i) => drawPerson(c, (i % 8) * 23, Math.floor(i / 8) * 34, { look, view, phase: t + i })),
    });
  }
  const one = forty[0];
  const ages: [Age, string][] = [['small', 'about four'], ['child', 'about ten'], ['grown', 'grown'], ['old', 'old: stooped, grey, with a stick']];
  for (const [age, sub] of ages) {
    const look: Look = { ...one, age };
    out.push({
      key: `age-${age}`, label: 'the same person', sub, w: 70, h: 36, ox: 14, oy: 30,
      draw: (c, t) => {
        drawPerson(c, 0, 0, { look, view: 'front', phase: t });
        drawPerson(c, 21, 0, { look, moving: true, phase: t * 1.6 });
        drawPerson(c, 42, 0, { look, view: 'back', phase: t });
      },
    });
  }
  const kid: Look = { ...LOOKS.kerchief, age: 'child' };
  const tot: Look = { ...LOOKS.cap, age: 'small', beard: false };
  const elder: Look = { ...LOOKS.cap, age: 'old' };
  const small = (key: string, label: string, sub: string, s: PersonState, w = 44) => out.push({
    key, label, sub, w, h: 36, ox: w / 2, oy: 30, draw: (c, t) => drawPerson(c, 0, 0, { ...s, phase: t }),
  });
  small('child-sticks', 'a child with sticks', 'child', { look: kid, load: 'sticks', moving: true });
  small('child-sit', 'children sit too', 'small', { look: tot, act: 'sit' });
  small('child-asleep', 'a child asleep', 'child', { look: kid, act: 'sleep' });
  small('old-log', 'somebody old with a log', 'no stick: both hands are busy', { look: elder, load: 'log', moving: true });
  small('old-sit', 'somebody old, sitting', 'old', { look: elder, act: 'sit' });
  return out;
}

interface Stand { x: number; y: number; s: PersonState }

/** Twelve people round a fire, in no order. */
function crowd(seed: number): Stand[] {
  const rng = mulberry32(seed);
  const looks = townLooks(seed, 12);
  const acts: PersonState[] = [
    {} as PersonState, { load: 'log', moving: true } as PersonState, { act: 'sit' } as PersonState, { view: 'front' } as PersonState,
    { view: 'back' } as PersonState, { load: 'sack', moving: true } as PersonState, {} as PersonState, { act: 'sit', faceRight: false } as PersonState,
    { view: 'front', faceRight: false } as PersonState, { load: 'sticks', moving: true, faceRight: false } as PersonState,
    { act: 'tired' } as PersonState, { moving: true, faceRight: false } as PersonState,
  ];
  return looks.map((look, i) => ({
    x: -76 + (i % 6) * 29 + Math.round(rng() * 12), y: -22 + Math.floor(i / 6) * 36 + Math.round(rng() * 14),
    s: { ...acts[i], look, phase: 0.3 + i * 0.37 },
  })).sort((a, b) => a.y - b.y);
}

function markers(): FirstCell[] {
  const out: FirstCell[] = [];
  const L = LOOKS;
  const on = (key: string, label: string, sub: string, s: PersonState, box: Partial<FirstCell> = {}) => out.push({
    key: `mark-${key}`, label, sub, w: 48, h: 52, ox: 24, oy: 45,
    draw: (c, t) => {
      const now = { ...s, phase: s.moving ? t * 1.6 : t };
      drawPerson(c, 0, 0, now);
      drawMarker(c, 0, 0, now, t);
    },
    shine: (c, t) => drawMarker(c, 0, 0, { ...s, phase: s.moving ? t * 1.6 : t }, t, 0.5),
    ...box,
  });
  on('stand', 'the marker, standing', 'any look', { look: L.hood });
  on('stand-2', 'the marker, standing', 'any other look', { look: L.straw, view: 'front' });
  on('child', 'on a child', 'child', { look: { ...L.topknot, age: 'child' }, view: 'front' });
  on('leader', 'on somebody who leads', 'both marks at once', { look: L.kerchief, leader: true, moving: true });
  on('log', 'carrying', 'a log', { look: L.cap, load: 'log', moving: true });
  on('pack', 'carrying', 'a full pack', { look: L.topknot, load: 'pack', moving: true });
  on('torch', 'with a torch', 'side', { look: L.hood, torch: 1, moving: true });
  on('chop', 'working', 'chopping', { look: L.straw, act: 'chop' });
  on('sit', 'sitting', '', { look: L.kerchief, act: 'sit' });
  on('sleep', 'asleep', '', { look: L.straw, act: 'sleep' });
  on('hurt', 'hurt', '', { look: L.cap, act: 'hurt' });
  on('wade-knee', 'wading', 'to the knee', { look: L.hood, wade: 'knee', moving: true }, { ground: 'water' });
  on('wade-waist', 'wading', 'to the waist, with a log', { look: L.topknot, wade: 'waist', load: 'log', moving: true }, { ground: 'water' });
  out.push({
    key: 'mark-cart', label: 'pulling a cart', sub: 'cartPuller gives the state', w: 66, h: 52, ox: 48, oy: 45,
    draw: (c, t) => {
      const s = { load: 0.6, look: L.cap, moving: true, phase: t * 1.6 };
      drawHandcart(c, 0, 0, s);
      drawMarker(c, 0, 0, cartPuller(s), t);
    },
    shine: (c, t) => drawMarker(c, 0, 0, cartPuller({ load: 0.6, look: L.cap, moving: true, phase: t * 1.6 }), t, 0.5),
  });
  out.push({
    key: 'mark-long-log', label: 'on one end of a long log', sub: 'longLogPair gives both', w: 70, h: 52, ox: 18, oy: 45,
    draw: (c, t) => {
      const s = { front: L.straw, back: L.hood, moving: true, phase: t * 1.6, leader: true, leads: 'back' as const };
      drawLongLog(c, 32, 0, 0, 0, s);
      drawMarker(c, 32, 0, longLogPair(32, 0, 0, 0, s).front, t);
    },
    shine: (c, t) => drawMarker(c, 32, 0, longLogPair(32, 0, 0, 0, { front: L.straw, back: L.hood, moving: true, phase: t * 1.6 }).front, t, 0.5),
  });
  out.push({
    key: 'mark-sledge', label: 'pulling a sledge', sub: 'sledgePuller gives the state', w: 74, h: 52, ox: 54, oy: 45,
    draw: (c, t) => {
      const s = { load: 0.6, look: L.kerchief, moving: true, phase: t * 1.6 };
      drawSledge(c, 0, 0, s);
      drawMarker(c, 0, 0, sledgePuller(s), t);
    },
    shine: (c, t) => drawMarker(c, 0, 0, sledgePuller({ load: 0.6, look: L.kerchief, moving: true, phase: t * 1.6 }), t, 0.5),
  });
  out.push({
    key: 'mark-carrier', label: 'carrying somebody', sub: 'carrier gives the state', w: 56, h: 52, ox: 28, oy: 45,
    draw: (c, t) => {
      const s = { by: L.cap, who: L.kerchief, moving: true, phase: t * 1.6 };
      drawCarried(c, 0, 0, s);
      drawMarker(c, 0, 0, carrier(s), t);
    },
    shine: (c, t) => drawMarker(c, 0, 0, carrier({ by: L.cap, who: L.kerchief, moving: true, phase: t * 1.6 }), t, 0.5),
  });
  on('down', 'down on the ground', '', { look: L.hood, act: 'down' });
  on('wave', 'waving', 'the point moves aside', { look: L.straw, act: 'wave', view: 'front' }, { h: 60, oy: 53 });
  out.push({
    key: 'mark-raft', label: 'on a raft', sub: 'raftCrew gives everybody aboard', w: 84, h: 66, ox: 42, oy: 48, ground: 'water',
    draw: (c, t) => {
      const o = { crew: [L.cap, L.straw, L.kerchief], goods: 0.3, phase: t * 0.5 };
      drawRaftCrossing(c, 0, 0, o);
      const { at, state } = raftCrew(o)[1];
      drawMarker(c, at[0], at[1], state, t);
    },
    shine: (c, t) => {
      const { at, state } = raftCrew({ crew: [L.cap, L.straw, L.kerchief], phase: t * 0.5 })[1];
      drawMarker(c, at[0], at[1], state, t);
    },
  });
  for (const k of [0.15, 0.45, 0.7, 0.9]) {
    out.push({
      key: `mark-pass-${k}`, label: 'passing to somebody else', sub: `k ${k}`, w: 92, h: 66, ox: 22, oy: 58,
      draw: (c, t) => {
        const a: PersonState = { look: L.kerchief, view: 'front', phase: t };
        const b: PersonState = { look: L.hood, view: 'front', phase: t };
        drawPerson(c, 0, 0, a);
        drawPerson(c, 50, 0, b);
        const p = markerTip(a);
        const q = markerTip(b);
        drawMarkerPass(c, [p[0], p[1]], [50 + q[0], q[1]], k);
      },
      shine: (c, t) => {
        const p = markerTip({ look: L.kerchief, view: 'front', phase: t });
        const q = markerTip({ look: L.hood, view: 'front', phase: t });
        drawMarkerPass(c, [p[0], p[1]], [50 + q[0], q[1]], k);
      },
    });
  }
  out.push({
    key: 'mark-point', label: 'the point alone', sub: 'drawMarkerPoint: for a button, or the edge of the screen', w: 40, h: 24, ox: 12, oy: 16,
    draw: (c) => { drawMarkerPoint(c, 0, 0); drawMarkerPoint(c, 17, 0, true); },
    shine: (c) => { drawMarkerPoint(c, 0, 0); drawMarkerPoint(c, 17, 0, true); },
  });
  for (const [n, dark, word] of [[4, 0, 'by day'], [4, 0.75, 'nightfall'], [9, 1, 'deep night'], [2, 1, 'deep night, and a leader']] as const) {
    const all = crowd(n + 20);
    const who = all[(n * 5) % 12];
    const lead = all[(n * 5 + 3) % 12];
    lead.s.leader = true;
    out.push({
      key: `mark-crowd-${n}-${dark}`, label: 'one of twelve', sub: `dark ${dark}: ${word}`,
      w: 195, h: 130, ox: 98, oy: 74, ground: 'none',
      draw: (c, t) => {
        meadow(c);
        put(c, trees()[0], -84, -30);
        put(c, trees()[2], 70, -34);
        drawFire(c, 0, 2, 'low', t);
        for (const p of all) drawPerson(c, p.x, p.y, p.s);
        if (!dark) drawMarker(c, who.x, who.y, who.s, t);
      },
      night: dark ? {
        dark, lights: (t) => [fireLight(0, 2, 'low', flicker(t))],
        shine: (c, t) => { drawFire(c, 0, 2, 'low', t, 'shine'); drawPersonShine(c, lead.x, lead.y, lead.s); drawMarker(c, who.x, who.y, who.s, t, 0.5); },
      } : undefined,
    });
  }
  const walker: PersonState = { look: L.cap, torch: 1, moving: true, phase: 0.3 };
  out.push({
    key: 'mark-asleep-night', label: 'asleep in a dark camp', sub: 'dark 1: deep night', w: 150, h: 90, ox: 75, oy: 56, ground: 'none',
    draw: (c, t) => {
      meadow(c);
      drawShelter(c, -34, 0);
      drawBedroll(c, 6, 20, 'slept', { look: L.topknot, phase: t });
      drawPerson(c, -30, 24, { look: L.straw, act: 'sleep', phase: t });
      drawPerson(c, 52, 0, walker);
    },
    night: {
      dark: 1, lights: () => [torchLight(52, 0)],
      shine: (c, t) => { drawPersonShine(c, 52, 0, walker); drawMarker(c, -30, 24, { look: L.straw, act: 'sleep', phase: t }, t, 0.5); },
    },
  });
  return out;
}

export const MARKER_GROUPS = (): FirstGroup[] => [
  {
    id: 'first-town', title: 'A town of ordinary people',
    blurb: 'Drawn by the same code as the first five, and chosen from a seed so that whoever stands together is easy to tell apart. Two sizes of child, and old people.',
    cells: town(),
  },
  {
    id: 'first-marker', title: 'Who is being controlled',
    blurb: 'A mint rim and a white point overhead, put on anybody by the caller and painted last, over the dark. The pennant is gold, on a pole and to one side; one person can have both.',
    cells: markers(),
  },
];

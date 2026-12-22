/**
 * The marker: which one of all these people is being controlled just now.
 *
 * It belongs to nobody. The caller says who has it, by handing over the same
 * `PersonState` it just drew them with, so it fits whatever they look like and
 * whatever they are doing. Two parts:
 *
 *   a rim    one bright pixel round their outline, whatever that outline is
 *   a point  a white arrowhead hanging over them, clear of hat and load
 *
 * The leader's pennant is gold, swallow-tailed, on a pole and off to one side;
 * this is white and mint, on no pole, and straight overhead. Somebody can have
 * both.
 *
 * Paint it last of all: after everything that stands, and at night in
 * `paintNight`'s `shine`. The dark never touches it, and somebody behind a tree
 * can still be found by it.
 *
 * Pure of clocks and random numbers like the rest. The scratch canvas is made
 * the first time a marker is asked for, never when the module loads.
 */
import { PAL, type Ctx } from './art.ts';
import { WADE, bodyOf, figure, type HeadWear, type PersonState } from './art-people.ts';

export const MARKER = { rim: '#8dfff0', point: '#ffffff' } as const;

/** Rows of the point from the top, as half widths. */
const POINT = [5, 5, 4, 3, 2, 1, 0] as const;

/** How far each thing on a head stands above the face. */
const HAT: Record<HeadWear, number> = {
  straw: 4, hood: 4, cap: 3, kerchief: 2, topknot: 4,
  crop: 2, long: 2, curls: 4, braid: 2, bald: 1, wool: 6, felt: 6,
};

/** Where the tip of the point hangs, from the person's anchor. */
export function markerTip(s: PersonState): [dx: number, dy: number] {
  const l = s.look;
  const k = bodyOf(l);
  const way = (s.faceRight ?? true) ? 1 : -1;
  /** `chin` is how high the chin is on somebody grown. */
  const over = (chin: number, ahead = 0): [number, number] =>
    // A pennant's pole stands just behind them: the point keeps clear of it.
    [Math.round(way * ahead * k) + (s.leader ? way * 2 : 0), -Math.round(chin * k) - 5 - HAT[l.head] - 3];
  switch (s.act) {
    case 'sleep': return [0, -17];
    case 'down': return [0, -14];
    case 'sit':
    case 'eat': return over(8);
    case 'prise': return over(15, -2);
    case 'tired': return over(10, 5);
    case 'gather': return over(9, 6);
    case 'hammer': return [way * 2, -31];
    default: break;
  }
  // Clear of the raised hand; and for a leader, above it, clear of the pennant.
  if (s.act === 'wave') return s.leader ? [way * 3, -Math.round(15 * k) - 19] : [way * -3, -Math.round(15 * k) - 13];
  const [dx, dy] = over(15 + (l.tall ?? 0));
  return [dx, dy + (s.wade ? Math.round(WADE[s.wade] * k) : 0)];
}

const BOX = 128;
const MID = 64;
const FOOT = 92;
let scratch: { body: HTMLCanvasElement; rim: HTMLCanvasElement } | null = null;

/** The outline of the figure, one pixel outside it, on the scratch canvas. */
function rimOf(s: PersonState): HTMLCanvasElement {
  if (!scratch) {
    const make = () => {
      const c = document.createElement('canvas');
      c.width = c.height = BOX;
      return c;
    };
    scratch = { body: make(), rim: make() };
  }
  const { body, rim } = scratch;
  const b = body.getContext('2d')!;
  b.globalCompositeOperation = 'source-over';
  b.clearRect(0, 0, BOX, BOX);
  const deep = s.wade ? Math.round(WADE[s.wade] * bodyOf(s.look)) : 0;
  figure(b, MID, FOOT + deep, { ...s, leader: undefined });
  // In water, only what stands out of it.
  if (deep) b.clearRect(0, FOOT + 1, BOX, BOX);
  b.globalCompositeOperation = 'source-in';
  b.fillStyle = MARKER.rim;
  b.fillRect(0, 0, BOX, BOX);
  const o = rim.getContext('2d')!;
  o.globalCompositeOperation = 'source-over';
  o.clearRect(0, 0, BOX, BOX);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) o.drawImage(body, dx, dy);
  o.globalCompositeOperation = 'destination-out';
  o.drawImage(body, 0, 0);
  return rim;
}

/** The point by itself, its tip at (x, y). `small` leaves off its two top rows. */
export function drawMarkerPoint(ctx: Ctx, x: number, y: number, small = false): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const rows = small ? POINT.slice(3) : POINT;
  const n = rows.length;
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(px - rows[0] - 1, py - n, rows[0] * 2 + 3, 1);
  rows.forEach((w, i) => ctx.fillRect(px - w - 1, py - n + 1 + i, w * 2 + 3, i === n - 1 ? 2 : 1));
  rows.forEach((w, i) => {
    ctx.fillStyle = i === 0 && !small ? MARKER.rim : MARKER.point;
    ctx.fillRect(px - w, py - n + 1 + i, w * 2 + 1, 1);
  });
}

/**
 * The marker on somebody. `x`, `y` and `s` are exactly what `drawPerson` was
 * given for them. `phase` in seconds lets the point rise and sink a pixel.
 * `lift`, 0 to 1, paints the person themselves again that strongly inside the
 * rim: about 0.5 in `shine`, so that they can still be told from the others.
 */
export function drawMarker(ctx: Ctx, x: number, y: number, s: PersonState, phase = 0, lift = 0): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  if (lift > 0) {
    const deep = s.wade ? Math.round(WADE[s.wade] * bodyOf(s.look)) : 0;
    ctx.save();
    ctx.beginPath();
    ctx.rect(px - MID, py - FOOT, BOX, deep ? FOOT + 1 : BOX);
    ctx.clip();
    ctx.globalAlpha *= lift;
    figure(ctx, px, py + deep, { ...s, leader: undefined });
    ctx.restore();
  }
  ctx.drawImage(rimOf(s), px - MID, py - FOOT);
  ctx.imageSmoothingEnabled = smooth;
  const [dx, dy] = markerTip(s);
  drawMarkerPoint(ctx, px + dx, py + dy - (Math.sin(phase * 4) > 0 ? 1 : 0));
}

/**
 * The marker going from one person to another, while `k` runs from 0 to 1; a
 * third of a second is about right. Paint this in place of `drawMarker`, then
 * `drawMarker` on the new one from 1 on.
 *
 * `from` and `to` are screen points: the anchor of each with `markerTip` added.
 */
export function drawMarkerPass(
  ctx: Ctx, from: readonly [number, number], to: readonly [number, number], k: number
): void {
  const c = Math.max(0, Math.min(1, k));
  const rise = 14 + Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.22;
  const at = (q: number): [number, number] => {
    const e = q * q * (3 - 2 * q);
    return [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e - Math.sin(e * Math.PI) * rise];
  };
  const fly = Math.min(1, c / 0.75);
  // A tail of shrinking sparks, along the way it came.
  for (let i = 7; i > 0; i--) {
    const q = fly - i * 0.055;
    if (q <= 0 || fly >= 1) continue;
    const [x, y] = at(q);
    const w = i < 3 ? 3 : i < 5 ? 2 : 1;
    ctx.fillStyle = MARKER.rim;
    ctx.fillRect(Math.round(x) - (w >> 1), Math.round(y) - 4, w, w);
  }
  const [x, y] = at(fly);
  if (c > 0.75) {
    // Arrived: eight sparks opening round it.
    const r = 7 + ((c - 0.75) / 0.25) * 9;
    ctx.fillStyle = MARKER.rim;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.39;
      ctx.fillRect(Math.round(x + Math.cos(a) * r) - 1, Math.round(y - 3 + Math.sin(a) * r) - 1, 2, 2);
    }
  }
  drawMarkerPoint(ctx, x, y);
}

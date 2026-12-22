/**
 * Two places with something living in them: a thicket with a boar in it, and a
 * dark wood with a den.
 *
 * The boar, the ground he turns over, his berries and the woven fence that
 * keeps him in; a fire basket for the edge of a wood, what is done to a den, and
 * the wolf's quiet poses beside the ones in `art-first.ts`.
 *
 * Called as everything in `art-first.ts` is: the anchor is a point on the
 * ground, every state is the caller's, fractions run from 0 to 1, and `phase` is
 * the only thing that moves. No clock, no random number, no DOM at module scope.
 */
import {
  PAL, buildRock, diamond, makeSprite, mix, mulberry32, poly, rect, shade,
  type Ctx, type Pt, type Sprite,
} from './art.ts';
import { FLAME, drawBeam, drawFlame } from './art-people.ts';
import type { Light } from './light.ts';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const frac = (p: number) => p - Math.floor(p);

const baked = new Map<string, Sprite>();
function once(key: string, make: () => Sprite): Sprite {
  let sp = baked.get(key);
  if (!sp) baked.set(key, (sp = make()));
  return sp;
}
const stamp = (ctx: Ctx, sp: Sprite, x: number, y: number) =>
  ctx.drawImage(sp.c, Math.round(x) - sp.ox, Math.round(y) - sp.oy);

/** A round lump `w` by `h`, its middle at (cx, cy). */
function lump(ctx: Ctx, cx: number, cy: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  const n = Math.max(1, Math.round(h));
  for (let i = 0; i < n; i++) {
    const k = ((i + 0.5) / n) * 2 - 1;
    const ww = Math.max(1, Math.round(w * Math.sqrt(1 - k * k)));
    ctx.fillRect(Math.round(cx - ww / 2), Math.round(cy - n / 2) + i, ww, 1);
  }
}

/* ========================================================================== *
 * drawing an animal that can face either way
 * ========================================================================== */

/** A brush whose x runs forward, whichever way the animal faces. */
interface Pen {
  r: (dx: number, dy: number, w: number, h: number, c: string) => void;
  /** A leg in two joints, `th` thick. */
  limb: (pts: readonly Pt[], c: string, th?: number) => void;
  /** Calls `each` for every column between two outlines, top and bottom. */
  cols: (top: readonly Pt[], bottom: readonly Pt[], each: (x: number, y0: number, y1: number) => void) => void;
}

function along(line: readonly Pt[], x: number): number {
  for (let i = 1; i < line.length; i++) {
    const [x0, y0] = line[i - 1];
    const [x1, y1] = line[i];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / Math.max(1, x1 - x0);
  }
  return line[line.length - 1][1];
}

function penAt(ctx: Ctx, px: number, py: number, right: boolean): Pen {
  const r: Pen['r'] = (dx, dy, w, h, c) => {
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = c;
    ctx.fillRect(right ? px + dx : px - dx - w + 1, py + dy, w, h);
  };
  return {
    r,
    limb: (pts, c, th = 2) => {
      for (let j = 1; j < pts.length; j++) {
        const [ax, ay] = pts[j - 1];
        const [bx, by] = pts[j];
        const n = Math.max(1, Math.ceil(Math.abs(bx - ax)), Math.ceil(Math.abs(by - ay)));
        for (let i = 0; i <= n; i++) {
          r(Math.round(ax + ((bx - ax) * i) / n), Math.round(ay + ((by - ay) * i) / n), th, 2, c);
        }
      }
    },
    cols: (top, bottom, each) => {
      for (let x = top[0][0]; x <= top[top.length - 1][0]; x++) {
        each(x, Math.round(along(top, x)), Math.round(along(bottom, x)));
      }
    },
  };
}

/** A puff of dust, `k` from 0, just kicked up, to 1, gone. */
function dust(ctx: Ctx, x: number, y: number, k: number, size: number): void {
  const w = size * (0.6 + k * 0.9);
  const a = 0.95 * (1 - k * k);
  lump(ctx, x, y - k * 6, w, w * 0.75, `rgba(196,154,108,${a.toFixed(2)})`);
  lump(ctx, x - w * 0.12, y - k * 6 - w * 0.12, w * 0.6, w * 0.42, `rgba(236,208,166,${a.toFixed(2)})`);
}

/* ========================================================================== *
 * the boar
 * ========================================================================== */

const BOAR = {
  coat: '#6b4a3a', lit: '#8d6549', under: '#4b332d', back: '#2f2228', far: '#33252a',
  leg: '#46302c', hoof: '#1f181f', snout: '#a87f70', nose: '#d3a392', tusk: '#fffaf0',
} as const;

export type BoarPose = 'stand' | 'root' | 'warn' | 'charge' | 'dazed' | 'run' | 'down';

/**
 * A wild boar, 33px long and 20 at the shoulder: all shoulder and head, with a
 * comb of black bristles, a long wedge of a snout, white tusks and short legs.
 * The anchor is the ground under his belly.
 *
 *   stand   four feet down, head level; one breath to a second
 *   root    snout in the earth, clods going up; one shove to a phase of 1
 *   warn    his face turned full on, every bristle up, one forefoot scraping
 *           dust out behind it; one scrape to 1
 *   charge  stretched out flat with his head down and dust behind; one bound to 1
 *   dazed   sat back on his haunches, head hanging, stars going round it
 *   run     making off: head up, tail straight up, no dust; one bound to 1
 *   down    dead on his side, back toward you, four legs out stiff
 *
 * Nothing but `charge` runs with the head below the back, and nothing but `run`
 * has its tail in the air.
 */
export function drawBoar(
  ctx: Ctx, x: number, y: number, o: { pose: BoarPose; faceRight?: boolean; phase?: number }
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const right = o.faceRight ?? true;
  const { r, limb, cols } = penAt(ctx, px, py, right);
  const at = (dx: number) => (right ? px + dx : px - dx);
  const B = BOAR;
  const phase = o.phase ?? 0;
  const f = Math.floor(frac(phase) * 4);

  /** The barrel of him: bristled back, lit flank, dark belly. */
  const body = (top: readonly Pt[], bottom: readonly Pt[], comb: number, from = -9, to = 9) => {
    cols(top, bottom, (cx, y0, y1) => {
      const h = y1 - y0;
      r(cx, y0, 1, h, B.coat);
      r(cx, y0 + 2, 1, Math.round(h * 0.34), B.lit);
      r(cx, y1 - Math.max(1, Math.round(h * 0.2)), 1, Math.max(1, Math.round(h * 0.2)), B.under);
      r(cx, y0, 1, 2, B.back);
      if (cx >= from && cx <= to) {
        const tooth = ((cx % 3) + 3) % 3;
        const up = tooth === 0 ? comb : tooth === 1 ? comb - 2 : Math.ceil(comb / 3);
        if (up > 0) r(cx, y0 - up, 1, up, B.back);
      }
    });
  };
  /** The head from the neck at (x0, y0) to the nose at (x1, y1), both on its middle line. */
  const head = (x0: number, y0: number, x1: number, y1: number, eye: string, ear: 'up' | 'back' = 'up') => {
    const slope = (y1 - y0) / Math.max(1, x1 - x0);
    if (ear === 'up') {
      r(x0 - 1, y0 - 9, 3, 4, B.back);
      r(x0 - 2, y0 - 11, 2, 3, B.back);
      r(x0, y0 - 7, 1, 2, B.snout);
    }
    for (let cx = x0; cx <= x1; cx++) {
      const k = (cx - x0) / Math.max(1, x1 - x0);
      const mid = y0 + slope * (cx - x0);
      const half = 5.5 - 3.2 * Math.min(1, k * 1.25);
      const a = Math.round(mid - half);
      const b = Math.round(mid + half);
      r(cx, a, 1, b - a, k > 0.55 ? B.snout : B.coat);
      r(cx, a, 1, k > 0.55 ? 1 : 2, k > 0.55 ? B.lit : B.back);
      r(cx, b - 1, 1, 1, B.under);
    }
    if (ear === 'back') {
      r(x0 - 3, y0 - 7, 5, 2, B.back);
      r(x0 - 5, y0 - 8, 3, 2, B.back);
    }
    const mid = (k: number) => Math.round(y0 + (y1 - y0) * k);
    // The flat end of the nose.
    r(x1 + 1, y1 - 3, 2, 5, B.nose);
    r(x1 + 2, y1 - 1, 1, 2, B.hoof);
    // The tusk, up out of the lower jaw and curving back.
    const tx = Math.round(x0 + (x1 - x0) * 0.62);
    const ty = mid(0.62);
    r(tx, ty + 1, 3, 1, B.tusk);
    r(tx + 2, ty - 1, 2, 2, B.tusk);
    r(tx + 2, ty - 3, 1, 2, B.tusk);
    if (eye) r(Math.round(x0 + (x1 - x0) * 0.3), mid(0.3) - 2, 2, 1, eye);
  };
  const tail = () => {
    r(-16, -13, 2, 6, B.back);
    r(-17, -8, 3, 3, B.back);
  };
  const leg = (dx: number, c: string, w = 3) => {
    r(dx, -7, w, 6, c);
    r(dx, -2, w, 2, B.hoof);
  };

  if (o.pose === 'down') {
    ctx.fillStyle = PAL.shadow;
    ctx.fillRect(px - 16, py, 37, 3);
    // Rolled over with his back to whoever looks: four legs out stiff on the
    // far side, which is up the screen, and the pale belly between them.
    for (const [dx, lean, c] of [[-9, -2, B.far], [6, 1, B.far], [-13, -3, B.leg], [2, 1, B.leg]] as const) {
      limb([[dx, -8], [dx + lean, -15]], c, 3);
      r(dx + lean, -17, 3, 2, B.hoof);
    }
    cols(
      [[-16, -5], [-13, -9], [-6, -9], [2, -11], [8, -11], [12, -7]],
      [[-16, -2], [-12, 1], [-4, 2], [5, 2], [12, 1]],
      (cx, y0, y1) => {
        r(cx, y0, 1, y1 - y0, B.coat);
        r(cx, y0, 1, 3, cx > -13 && cx < 9 ? B.snout : B.lit);
        r(cx, y0 + 3, 1, 2, B.lit);
        r(cx, y1 - 3, 1, 3, B.back);
        if (cx > -10 && cx < 9 && cx % 3 === 0) r(cx, y1, 2, 2, B.back);
      }
    );
    head(11, -3, 20, 0, '', 'back');
    // The eye, crossed out.
    for (const [dx, dy] of [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]] as const) r(12 + dx, -6 + dy, 1, 1, B.tusk);
    r(-20, -1, 5, 1, B.back);
    r(-22, 0, 3, 2, B.back);
    return;
  }

  if (o.pose === 'charge') {
    // Gathered, thrown out, flat, landing.
    const y0 = [0, -1, -2, -1][f];
    const open = [-0.6, 0.5, 1, 0.2][f];
    for (let i = 0; i < 5; i++) {
      const k = frac(phase * 0.5 + i / 5);
      dust(ctx, at(-14 - i * 2 - k * 16), py - 2 - (i % 2) * 2, k, 9);
    }
    ctx.fillStyle = PAL.shadow;
    ctx.fillRect(px - 15, py - 1, 32, 2);
    const hind = (c: string, lag: number) =>
      limb([[-11, -8 + y0], [-12 - 4 * open + lag, -5 + y0], [-13 - 6 * open + lag, -2 + (open > 0.6 ? -1 : 0)]], c, 3);
    const fore = (c: string, lag: number) =>
      limb([[5, -7 + y0], [8 + 4 * open + lag, -5 + y0], [8 + 8 * open + lag, -2 + (open > 0.6 ? -1 : 0)]], c, 3);
    hind(B.far, 3);
    fore(B.far, -4);
    r(-20, -12 + y0, 5, 2, B.back);
    r(-22, -13 + y0, 3, 3, B.back);
    body(
      ([[-16, -10], [-13, -13], [-4, -14], [4, -16], [9, -14], [12, -10]] as Pt[]).map(([a, b]) => [a, b + y0]),
      ([[-16, -8], [-10, -5], [4, -4], [12, -5]] as Pt[]).map(([a, b]) => [a, b + y0]), 4, -9, 9
    );
    hind(B.leg, 0);
    fore(B.leg, 0);
    head(10, -8 + y0, 21, -4 + y0, '#ffb23c', 'back');
    return;
  }

  if (o.pose === 'run') {
    const y0 = [0, -2, -3, -1][f];
    const open = [-0.8, 0.3, 0.9, 0.2][f];
    ctx.fillStyle = PAL.shadow;
    ctx.fillRect(px - 12, py - 1, 26, 2);
    const hind = (c: string, lag: number) =>
      limb([[-9, -8 + y0], [-9 - 3 * open + lag, -5 + y0], [-9 - 7 * open + lag, -2 + Math.round(y0 * 0.5)]], c, 3);
    const fore = (c: string, lag: number) =>
      limb([[4, -8 + y0], [5 + 4 * open + lag, -6 + y0], [4 + 7 * open + lag, -2 + Math.round(y0 * 0.7)]], c, 3);
    hind(B.far, 3);
    fore(B.far, -4);
    // The tail goes straight up, with its tuft like a flag.
    r(-14, -20 + y0, 2, 8, B.back);
    r(-15, -23 + y0, 3, 4, B.back);
    r(-16, -24 + y0, 3, 2, B.back);
    body(
      ([[-14, -11], [-11, -15], [-4, -16], [3, -18], [8, -18], [11, -15]] as Pt[]).map(([a, b]) => [a, b + y0]),
      ([[-14, -8], [-9, -6], [3, -6], [8, -7], [11, -10]] as Pt[]).map(([a, b]) => [a, b + y0]), 1, -8, 7
    );
    hind(B.leg, 0);
    fore(B.leg, 0);
    head(8, -14 + y0, 18, -14 + y0, '#fff6d8', 'back');
    return;
  }

  if (o.pose === 'dazed') {
    ctx.fillStyle = PAL.shadow;
    ctx.fillRect(px - 15, py - 1, 32, 3);
    const sway = Math.round(Math.sin(phase * Math.PI * 2 * 0.5));
    // Sat down behind, his forelegs braced wide apart.
    limb([[4, -8], [0, -2]], B.far, 3);
    r(-17, -4, 4, 2, B.back);
    r(-19, -3, 3, 2, B.back);
    body(
      [[-14, -6], [-11, -10], [-5, -13], [1, -17], [6, -18], [10, -14], [11, -12]],
      [[-14, -1], [-8, 0], [-2, -2], [4, -5], [11, -6]], 2, -7, 8
    );
    r(-11, -5, 9, 4, B.coat);
    r(-10, -5, 6, 1, B.lit);
    r(-9, -2, 9, 2, B.leg);
    r(0, -2, 2, 2, B.hoof);
    limb([[6, -7], [10, -2]], B.leg, 3);
    r(10, -2, 3, 2, B.hoof);
    head(9, -11 + sway, 17, -4 + sway, '');
    // A crossed eye, and his tongue out.
    const ex = 9;
    const ey = -13 + sway;
    for (const [dx, dy] of [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]] as const) r(ex + dx, ey + dy, 1, 1, B.tusk);
    r(15, -2 + sway, 2, 3, '#ef7f93');
    for (let i = 0; i < 3; i++) {
      const a = (phase * 0.6 + i / 3) * Math.PI * 2;
      const sx = at(8) + Math.round(Math.cos(a) * 11);
      const sy = py - 26 + Math.round(Math.sin(a) * 3);
      rect(ctx, sx - 2, sy, 5, 1, PAL.flower[1]);
      rect(ctx, sx, sy - 2, 1, 5, PAL.flower[1]);
      rect(ctx, sx - 1, sy - 1, 3, 3, '#ffe88a');
    }
    return;
  }

  ctx.fillStyle = PAL.shadow;
  ctx.fillRect(px - 14, py - 1, 30, 2);

  if (o.pose === 'root') {
    const shove = [0, 1, 2, 1][f];
    leg(-8, B.far);
    leg(3, B.far);
    tail();
    // A heap of what he has turned over, his nose in the back of it.
    body(
      [[-15, -11], [-12, -15], [-6, -17], [0, -18], [5, -18], [9, -14], [11, -10]],
      [[-15, -8], [-10, -6], [4, -5], [11, -4]], 2, -9, 7
    );
    leg(-12, B.leg);
    leg(6, B.leg);
    head(8, -10, 16 + shove, -2, '#ffb23c');
    const earth = shade(PAL.dirtEdge, -0.42);
    lump(ctx, at(19 + shove), py, 14, 6, earth);
    lump(ctx, at(20 + shove), py - 1, 9, 3, PAL.dirtEdge);
    r(16 + shove, -4, 2, 1, PAL.leaf[1]);
    for (let i = 0; i < 4; i++) {
      const k = frac(phase + i * 0.27);
      r(Math.round(18 + i * 2 - k * (7 - i * 3)), Math.round(-3 - Math.sin(k * Math.PI) * (9 + i)), 2, 2, i % 2 ? earth : PAL.dirtEdge);
    }
    return;
  }

  if (o.pose === 'warn') {
    // The near forefoot goes out, digs in and is dragged back.
    const fx = [6, 3, -1, 2][f];
    const fy = [-2, 0, 0, -2][f];
    for (let i = 0; i < 4; i++) {
      const k = frac(phase + i / 4);
      dust(ctx, at(-1 - k * 14 - i), py - 1, k, 8);
    }
    leg(-8, B.far);
    leg(4, B.far);
    tail();
    body(
      [[-15, -11], [-12, -14], [-6, -16], [0, -19], [5, -20], [10, -19], [12, -16]],
      [[-15, -8], [-10, -5], [4, -4], [12, -5]], 6, -11, 6
    );
    leg(-12, B.leg);
    limb([[4, -6], [fx, -3 + fy]], B.leg, 3);
    r(fx, -1 + fy, 3, 2, B.hoof);
    // The face: a broad brow closing to a disc of a nose, low between tusks.
    for (let i = 0; i < 16; i++) {
      const w = i < 3 ? 11 + i : i < 7 ? 13 : 13 - Math.round((i - 6) * 0.75);
      const c = i < 2 ? B.back : i > 9 ? B.snout : B.coat;
      r(12 - (w >> 1), -18 + i, w, 1, c);
      if (i > 2) r(12 - (w >> 1), -18 + i, 2, 1, B.lit);
      if (i > 2) r(12 - (w >> 1) + w - 2, -18 + i, 2, 1, B.under);
    }
    r(12, -18, 1, 7, B.back);
    // Ears out to the sides, and the comb standing up between them.
    r(4, -21, 3, 4, B.back);
    r(3, -23, 2, 3, B.back);
    r(18, -21, 3, 4, B.back);
    r(20, -23, 2, 3, B.back);
    for (const [dx, h] of [[8, 4], [10, 7], [12, 8], [14, 7], [16, 4]] as const) r(dx, -17 - h, 1, h, B.back);
    r(8, -14, 3, 1, B.back);
    r(14, -14, 3, 1, B.back);
    r(9, -13, 2, 2, '#ffb23c');
    r(14, -13, 2, 2, '#ffb23c');
    r(9, -6, 7, 5, B.nose);
    r(9, -2, 7, 1, B.snout);
    r(10, -5, 2, 2, B.hoof);
    r(13, -5, 2, 2, B.hoof);
    r(6, -5, 3, 2, B.tusk);
    r(5, -9, 2, 5, B.tusk);
    r(16, -5, 3, 2, B.tusk);
    r(18, -9, 2, 5, B.tusk);
    return;
  }

  // Standing.
  const breath = Math.sin(phase * 1.9) > 0.6 ? 1 : 0;
  leg(-8, B.far);
  leg(3, B.far);
  tail();
  body(
    [[-15, -11], [-12, -14], [-6, -15], [0, -18 - breath], [5, -19 - breath], [9, -17], [11, -14]],
    [[-15, -8], [-10, -5], [4, -4], [11, -5]], 2, -8, 8
  );
  leg(-12, B.leg);
  leg(6, B.leg);
  head(8, -11, 18, -7, '#ffb23c');
}

/* ========================================================================== *
 * where he has been
 * ========================================================================== */

/**
 * Ground turned over in strips, `w` wide and half as deep, flat on the grass.
 * The anchor is its middle.
 *
 * `fresh` 1 is wet black earth with clods and flaps of turf thrown up beside
 * it; toward 0 it dries pale, sinks, and the grass comes back through.
 */
export function drawTornGround(
  ctx: Ctx, x: number, y: number, o: { fresh?: number; w?: number; seed?: number } = {}
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const fresh = clamp01(o.fresh ?? 1);
  const w = o.w ?? 70;
  const rng = mulberry32(((o.seed ?? 1) * 6151) >>> 0);
  const deep = mix(mix(PAL.biome.meadow, PAL.dirtAlt, 0.75), '#4a3128', fresh);
  const crumb = mix(mix(PAL.biome.meadow, PAL.dirtAlt, 0.85), '#8a5f40', fresh);
  const pale = mix(PAL.dirt, '#c08d5e', fresh);
  const rows = Math.max(2, Math.round(w / 15));
  for (let i = 0; i < rows; i++) {
    // Side by side across the patch, each a ragged furrow running down to the right.
    const v = ((i + 0.5) / rows - 0.5) * 2;
    const len = w * (0.42 + rng() * 0.2) * (1 - Math.abs(v) * 0.35);
    const mx = px + v * w * 0.27 + (rng() - 0.5) * 5;
    const my = py - v * w * 0.15 + (rng() - 0.5) * 2;
    for (let s = 0; s < len; s++) {
      const k = s / len;
      const sx = Math.round(mx - len / 2 + s);
      const sy = Math.round(my - len / 4 + s / 2 + Math.sin(k * 7 + i * 2));
      const wide = Math.round((3.4 + Math.sin(s * 0.5 + i)) * Math.min(1, Math.sin(k * Math.PI) * 2.4) * Math.min(1, 0.45 + fresh * 1.6));
      if (wide < 1) continue;
      const bare = fresh > 0.35 || Math.sin(s * 0.55 + i * 3) > -0.75 - fresh;
      if (!bare) continue;
      rect(ctx, sx, sy - 1, 1, wide, deep);
      rect(ctx, sx, sy + wide - 1, 1, 1, crumb);
      if (fresh > 0.35) rect(ctx, sx, sy + wide, 1, 1 + (s % 7 < 3 ? 1 : 0), pale);
    }
    const clods = Math.round(5 * fresh);
    for (let j = 0; j < clods; j++) {
      const s = (0.1 + rng() * 0.8) * len;
      const cx = Math.round(mx - len / 2 + s + (rng() - 0.5) * 4);
      const cy = Math.round(my - len / 4 + s / 2 - 3 - rng() * 2);
      if (j % 3 === 0) {
        // A flap of turf, green side up at a slant and roots below.
        rect(ctx, cx, cy, 5, 2, PAL.leaf[1]);
        rect(ctx, cx, cy, 3, 1, PAL.leaf[2]);
        rect(ctx, cx + 1, cy + 2, 4, 1, deep);
      } else {
        rect(ctx, cx, cy, 3, 2, crumb);
        rect(ctx, cx, cy, 2, 1, pale);
        rect(ctx, cx + 1, cy + 2, 2, 1, deep);
      }
    }
    if (fresh < 0.6) {
      for (let j = 0; j < 7 * (1 - fresh); j++) {
        const s = rng() * len;
        rect(ctx, mx - len / 2 + s, my - len / 4 + s / 2 - 1, 1, 3, j % 2 ? PAL.leaf[1] : PAL.leafDark);
      }
    }
  }
}

/* ========================================================================== *
 * berries
 * ========================================================================== */

const BERRY = { red: '#d92f3f', lit: '#ff8a80', deep: '#8f1d35' } as const;
const THORN = { leaf: '#2f7a5e', lit: '#4c9f78', top: '#72bf8f', dark: '#1f5548', deep: '#173f3a', cane: '#7a4350' } as const;

/** Three berries hung together, the size of a thumbnail at arm's length. */
function berries(ctx: Ctx, x: number, y: number, kind: number): void {
  const px = Math.round(x);
  const py = Math.round(y);
  rect(ctx, px, py, 3, 3, BERRY.deep);
  rect(ctx, px, py, 2, 2, BERRY.red);
  rect(ctx, px, py, 1, 1, BERRY.lit);
  if (kind > 0) {
    rect(ctx, px + 2, py + 2, 2, 2, BERRY.red);
    rect(ctx, px + 2, py + 2, 1, 1, BERRY.lit);
  }
}

/** A mound of leaves `w` by `h` standing on (0, y), in the thicket's own green. */
function leaves(ctx: Ctx, cx: number, y: number, w: number, h: number, rng: () => number): void {
  lump(ctx, cx + 1, y - h * 0.45, w + 2, h, THORN.deep);
  lump(ctx, cx, y - h * 0.52, w, h * 0.94, THORN.leaf);
  lump(ctx, cx + w * 0.12, y - h * 0.34, w * 0.72, h * 0.56, THORN.dark);
  lump(ctx, cx - w * 0.12, y - h * 0.64, w * 0.66, h * 0.52, THORN.lit);
  lump(ctx, cx - w * 0.2, y - h * 0.78, w * 0.3, h * 0.2, THORN.top);
  // Broken up into leaves: a dark nick here, a lit tip there.
  for (let i = 0; i < w * 0.9; i++) {
    const a = rng() * Math.PI * 2;
    const q = Math.sqrt(rng()) * 0.47;
    const lx = cx + Math.cos(a) * w * q;
    const ly = y - h * 0.5 + Math.sin(a) * h * q;
    rect(ctx, lx, ly, 2, 1, i % 3 === 0 ? THORN.deep : i % 3 === 1 ? THORN.top : THORN.leaf);
  }
}

/** A thorny cane: up out of the bush, over, and down to a hanging tip. */
function cane(ctx: Ctx, x: number, y: number, reach: number, up: number): void {
  const n = Math.max(8, Math.round(Math.abs(reach) * 1.6));
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const cx = x + reach * k;
    const cy = y - up * 4 * k * (1 - k) * (1 - 0.25 * k) + k * 4;
    rect(ctx, cx, cy, 1, 2, THORN.cane);
    if (i % 5 === 2) rect(ctx, cx, cy - 1, 1, 1, THORN.cane);
    if (i % 5 === 4) rect(ctx, cx - 1, cy - 1, 3, 2, i % 2 ? THORN.lit : THORN.leaf);
  }
}

/**
 * One berry bush, 30px across and 21 high. The anchor is the ground under it.
 * `berries` 1 is loaded, 0 picked clean: then only a few stalks are left.
 */
export function drawBerryBush(
  ctx: Ctx, x: number, y: number, o: { berries?: number; seed?: number } = {}
): void {
  const seed = o.seed ?? 1;
  const px = Math.round(x);
  const py = Math.round(y);
  stamp(ctx, once(`berry-bush-${seed}`, () => makeSprite(46, 36, 23, 30, (c) => {
    const rng = mulberry32((seed * 3571) >>> 0);
    poly(c, diamond(1, 0, 32), PAL.shadow);
    rect(c, -5, -4, 2, 5, THORN.cane);
    rect(c, 3, -4, 2, 5, THORN.cane);
    cane(c, 4, -12, 13, 8);
    cane(c, -4, -13, -12, 7);
    leaves(c, 5, 0, 19, 15, rng);
    leaves(c, -6, 0, 18, 14, rng);
    leaves(c, 0, -4, 20, 16, rng);
  })), px, py);
  const spots: Pt[] = [
    [-11, -9], [-5, -16], [2, -11], [8, -14], [-3, -7], [10, -7], [-8, -4], [4, -18], [5, -5], [-1, -13], [-13, -5], [12, -10],
  ];
  hang(ctx, px, py, spots, clamp01(o.berries ?? 1));
}

/** Berries on the first `full` of the spots and a bare stalk on the rest. */
function hang(ctx: Ctx, px: number, py: number, spots: readonly Pt[], full: number): void {
  // Shuffled by a stride, so picking thins the whole bush and not one side of it.
  const n = spots.length;
  const step = [7, 11, 13, 17].find((s) => n % s !== 0) ?? 1;
  const on = Math.round(full * n);
  for (let i = 0; i < n; i++) {
    const [dx, dy] = spots[(i * step) % n];
    if (i < on) berries(ctx, px + dx, py + dy, i % 3);
    else {
      // The stalk a bunch hung from: a pale fork with nothing on it.
      rect(ctx, px + dx, py + dy - 1, 1, 2, '#e3cfa4');
      rect(ctx, px + dx - 1, py + dy + 1, 1, 2, '#c9b08a');
      rect(ctx, px + dx + 1, py + dy + 1, 1, 2, '#c9b08a');
    }
  }
}

/** Where the thicket's bushes stand, back to front: x, y, width, height. */
const HEAPS: readonly [number, number, number, number][] = [
  [-22, -13, 34, 27], [16, -14, 36, 29], [-3, -11, 36, 33],
  [-37, -4, 30, 23], [37, -5, 30, 24],
  [-14, 0, 34, 26], [18, 1, 34, 25],
  [-30, 5, 26, 18], [2, 8, 30, 19], [31, 7, 26, 17],
];
const HEAPS_BEHIND = 5;

/**
 * The thicket: bushes and brambles grown into one dark heap, 108px across and
 * 44 high, more than twice as high as `buildBush` and far darker. The anchor is
 * the ground at its middle.
 *
 * `berries` 1 is red all over, 0 picked bare. With `layer` 'back' and then
 * 'front', something standing at the anchor is in among the bushes.
 */
export function drawThicket(
  ctx: Ctx, x: number, y: number,
  o: { berries?: number; seed?: number; layer?: 'all' | 'back' | 'front' } = {}
): void {
  const seed = o.seed ?? 1;
  const layer = o.layer ?? 'all';
  const px = Math.round(x);
  const py = Math.round(y);
  for (const half of ['back', 'front'] as const) {
    if (layer !== 'all' && layer !== half) continue;
    const back = half === 'back';
    const heaps = back ? HEAPS.slice(0, HEAPS_BEHIND) : HEAPS.slice(HEAPS_BEHIND);
    stamp(ctx, once(`thicket-${seed}-${half}`, () => makeSprite(136, 78, 68, 58, (c) => {
      const rng = mulberry32((seed * 4409 + (back ? 0 : 77)) >>> 0);
      if (back) poly(c, diamond(1, 1, 112), PAL.shadow);
      for (const [hx, hy, w, h] of heaps) {
        const jx = hx + (rng() - 0.5) * 4;
        const dir = hx < 0 ? -1 : 1;
        cane(c, jx + dir * 2, hy - h * 0.78, dir * (12 + rng() * 9), 7 + rng() * 5);
        if (rng() < 0.6) cane(c, jx, hy - h * 0.7, -dir * (9 + rng() * 7), 8 + rng() * 5);
        leaves(c, jx, hy, w, h + (rng() - 0.5) * 3, rng);
      }
      if (back) return;
      // The dark under the leaves, and canes crossing in front of it.
      for (let i = -38; i <= 38; i += 3) {
        const foot = 7 - Math.abs(i) * 0.1;
        rect(c, i, foot - 3 - rng() * 3, 2, 4, THORN.deep);
      }
      cane(c, -34, 0, 27, 12);
      cane(c, 36, 1, -25, 13);
      cane(c, -8, 5, 24, 10);
    })), px, py);
    const rng = mulberry32((seed * 907 + (back ? 3 : 5)) >>> 0);
    const spots: Pt[] = [];
    for (const [hx, hy, w, h] of heaps) {
      for (let i = 0; i < 7; i++) {
        const a = ((i + rng() * 0.6) / 7) * Math.PI * 2;
        const q = i % 2 ? 0.4 : 0.24;
        spots.push([Math.round(hx + Math.cos(a) * w * q), Math.round(hy - h * 0.54 + Math.sin(a) * h * q)]);
      }
    }
    hang(ctx, px, py, spots, clamp01(o.berries ?? 1));
  }
}

/* ========================================================================== *
 * the woven fence
 * ========================================================================== */

const WITHY = { over: '#dcae6c', lit: '#f3d49a', under: '#8b5f3c', gap: '#5d3f31', stake: '#6f4a35', cut: '#f2dcae' } as const;
/** Rows of withies in a finished hurdle, and the height of one. */
const ROWS = 5;
const ROW = 3;
/** How high a finished hurdle stands, its stakes 3px above that. */
export const HURDLE_TOP = ROWS * ROW + 1;

/**
 * A panel of weaving from a to b. `rows` counts from the ground and may be part
 * of one; `lift` holds it off the ground, `every` is the gap between its stakes.
 */
function weave(
  ctx: Ctx, ax: number, ay: number, bx: number, by: number,
  o: { rows: number; stakes?: number; lift?: number; every?: number; stakeH?: number }
): void {
  // Always worked from the back of the picture to the front, so a run that comes
  // down the screen covers itself the right way.
  if (by < ay || (by === ay && bx < ax)) {
    [ax, ay, bx, by] = [bx, by, ax, ay];
  }
  const dx = bx - ax;
  const dy = by - ay;
  const n = Math.max(1, Math.round(Math.max(Math.abs(dx), Math.abs(dy))));
  const len = Math.hypot(dx, dy);
  const bays = Math.max(1, Math.round(len / (o.every ?? 7)));
  const steep = Math.abs(dy) > Math.abs(dx);
  const th = steep ? 3 : 1;
  const lift = o.lift ?? 1;
  const stakeH = o.stakeH ?? HURDLE_TOP + 3;
  const upTo = o.stakes ?? 1;
  const at = (k: number): Pt => [Math.round(ax + dx * k), Math.round(ay + dy * k)];
  const stake = (i: number) => {
    if (i / bays > upTo + 1e-6) return;
    const [sx, sy] = at(i / bays);
    rect(ctx, sx - 1, sy - stakeH, 3, stakeH + 1, WITHY.stake);
    rect(ctx, sx - 1, sy - stakeH, 1, stakeH + 1, WITHY.under);
    rect(ctx, sx - 1, sy - stakeH, 3, 2, WITHY.cut);
  };
  let done = -1;
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const bay = k * bays;
    const near = Math.round(bay);
    if (near !== done && Math.abs(bay - near) * (n / bays) < 1) {
      stake(near);
      done = near;
    }
    const [x, y] = at(k);
    for (let j = 0; j < ROWS; j++) {
      const have = clamp01(o.rows - j);
      if (have <= 0 || k > have) continue;
      // Over one stake and behind the next, and the next row the other way.
      const wave = Math.cos((bay + j) * Math.PI);
      const front = wave > -0.45;
      const yy = y - lift - (j + 1) * ROW;
      if (wave > -0.8) {
        rect(ctx, x, yy, th, ROW, front ? WITHY.over : WITHY.under);
        if (front) rect(ctx, x, yy, th, 1, wave > 0.3 ? WITHY.lit : WITHY.over);
        rect(ctx, x, yy + ROW - 1, th, 1, front ? WITHY.under : WITHY.gap);
      } else if (Math.abs(bay - near) * (n / bays) >= 2) rect(ctx, x, yy, th, ROW, WITHY.gap);
    }
  }
  // Cut ends sticking out past the last stake, every other row.
  for (let j = 0; j < Math.floor(o.rows); j += 2) {
    if (steep) break;
    const s = dx < 0 ? -1 : 1;
    const y = -lift - (j + 1) * ROW;
    rect(ctx, s > 0 ? ax - 4 : ax + 2, ay + y, 3, 2, WITHY.over);
    rect(ctx, s > 0 ? bx + 2 : bx - 4, by + y, 3, 2, WITHY.over);
  }
}

/**
 * A run of woven hurdle along the ground from (ax, ay) to (bx, by), any way the
 * line goes: withies in and out between stakes, 16px high and 19 at the stakes.
 *
 * `built`: to 0.3 the stakes go in one after another from the back end; then the
 * weaving goes up a row at a time, two rows of the five at 0.6; at 1 it is whole.
 */
export function drawHurdle(
  ctx: Ctx, ax: number, ay: number, bx: number, by: number, o: { built?: number } = {}
): void {
  const b = clamp01(o.built ?? 1);
  if (b <= 0) return;
  const [x0, y0, x1, y1] = [ax, ay, bx, by].map(Math.round);
  poly(ctx, [[x0, y0 - 1], [x1, y1 - 1], [x1 + 6, y1 + 3], [x0 + 6, y0 + 3]], b < 0.4 ? PAL.shadowSoft : PAL.shadow);
  weave(ctx, x0, y0, x1, y1, { rows: b < 0.3 ? 0 : ((b - 0.3) / 0.7) * ROWS, stakes: b / 0.3 });
}

/**
 * A gate to stand between two runs of hurdle, hung at (ax, ay) and closing on
 * (bx, by), 24 to 30px away. Two tall posts and a framed panel clear of the
 * ground, with a brace across it.
 *
 * `open` runs from 0, shut and looped to its post, to 1, swung a right angle
 * round on the ground. It swings toward the bottom of the picture; `away` sends
 * it up instead.
 */
export function drawHurdleGate(
  ctx: Ctx, ax: number, ay: number, bx: number, by: number, o: { open?: number; away?: boolean } = {}
): void {
  const open = clamp01(o.open ?? 0);
  const [x0, y0, x1, y1] = [ax, ay, bx, by].map(Math.round);
  // Turned on the ground, where a step down the screen is two steps long.
  const gx = x1 - x0;
  const gy = (y1 - y0) * 2;
  const down = gx >= 0 ? 1 : -1;
  const turn = open * (Math.PI / 2) * (o.away ? -down : down);
  const ex = Math.round(x0 + gx * Math.cos(turn) - gy * Math.sin(turn));
  const ey = Math.round(y0 + (gx * Math.sin(turn) + gy * Math.cos(turn)) / 2);
  const post = (x: number, y: number) => {
    poly(ctx, diamond(x + 1, y, 10), PAL.shadow);
    drawBeam(ctx, x, y, x, y - 24, 5, PAL.woodDark);
    rect(ctx, x - 2, y - 25, 5, 2, WITHY.cut);
  };
  const leaf = () => {
    const ux = (ex - x0) / Math.max(1, Math.hypot(ex - x0, ey - y0));
    const uy = (ey - y0) / Math.max(1, Math.hypot(ex - x0, ey - y0));
    const sx = Math.round(x0 + ux * 4);
    const sy = Math.round(y0 + uy * 4);
    const tx = Math.round(ex - ux * 3);
    const ty = Math.round(ey - uy * 3);
    poly(ctx, [[sx, sy], [tx, ty], [tx + 5, ty + 3], [sx + 5, sy + 3]], PAL.shadow);
    weave(ctx, sx, sy, tx, ty, { rows: ROWS, lift: 4, every: 6, stakeH: 19 });
    // Its frame and brace, lighter than anything woven.
    drawBeam(ctx, sx, sy - 4, tx, ty - 4, 2, PAL.woodLight);
    drawBeam(ctx, sx, sy - 19, tx, ty - 19, 3, PAL.woodLight);
    drawBeam(ctx, sx, sy - 5, tx, ty - 18, 3, PAL.woodLight);
    drawBeam(ctx, sx, sy - 3, sx, sy - 20, 3, PAL.woodLight);
    drawBeam(ctx, tx, ty - 3, tx, ty - 20, 3, PAL.woodLight);
  };
  const things = [
    { y: y0, draw: () => post(x0, y0) },
    { y: y1, draw: () => post(x1, y1) },
    { y: (y0 + ey) / 2 + 0.1, draw: leaf },
  ].sort((p, q) => p.y - q.y);
  for (const t of things) t.draw();
  if (open < 0.05) {
    // The loop of rope that holds it.
    rect(ctx, x1 - 4, y1 - 21, 8, 2, PAL.chalk);
    rect(ctx, x1 - 4, y1 - 19, 8, 1, PAL.wallDark);
  }
}

/* ========================================================================== *
 * light at the edge of a wood
 * ========================================================================== */

/** The light of a lit fire basket, from the ground at its foot. It reaches further than a lamp. */
export const basketLight = (x: number, y: number, lit = 1, k = 1): Light =>
  ({ x, y: y - 8, r: 88 * k, strength: 0.96 * clamp01(lit) * k, tint: 'fire' });

/**
 * A fire basket: an iron cage of burning wood on a stout timber post, 40px to
 * its rim and 54 to the tip of the flame. The anchor is the foot of the post.
 *
 * `lit` 0 is cold black wood in the cage; above that it burns, higher toward 1.
 * `part` 'shine' is the fire alone, with the bars across it, to draw again over
 * the dark.
 */
export function drawFireBasket(
  ctx: Ctx, x: number, y: number, lit: number, phase = 0, part: 'all' | 'shine' = 'all'
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const k = clamp01(lit);
  const iron = '#38334a';
  if (part === 'all') {
    poly(ctx, diamond(px + 1, py + 1, 22), PAL.shadow);
    drawBeam(ctx, px - 7, py + 1, px, py - 11, 3, PAL.woodDark);
    drawBeam(ctx, px + 8, py + 1, px + 1, py - 11, 3, shade(PAL.woodDark, -0.2));
    drawBeam(ctx, px, py + 2, px, py - 26, 5, PAL.wood);
    for (const [dx, dy] of [[-6, 2], [3, 3], [-1, 4]] as const) {
      rect(ctx, px + dx, py + dy - 3, 5, 3, PAL.stoneDark);
      rect(ctx, px + dx, py + dy - 3, 4, 2, PAL.stone);
    }
    // The ring it stands in, and the wood that fills it.
    rect(ctx, px - 4, py - 28, 9, 3, iron);
    poly(ctx, [[px - 7, py - 39], [px + 8, py - 39], [px + 5, py - 28], [px - 4, py - 28]], '#2b2433');
    for (const [dx, dy, ex] of [[-5, -38, 3], [5, -39, -2], [-2, -41, 5]] as const) {
      drawBeam(ctx, px + dx, py + dy, px + ex, py + dy + 6, 3, k > 0 ? '#54303a' : PAL.woodDark, k > 0 ? '#7a4a3e' : PAL.woodLight);
    }
  }
  if (k > 0) {
    const f = Math.floor(frac(phase) * 4);
    poly(ctx, [[px - 6, py - 38], [px + 7, py - 38], [px + 4, py - 29], [px - 3, py - 29]], FLAME.deep);
    poly(ctx, [[px - 4, py - 38], [px + 5, py - 38], [px + 3, py - 30], [px - 2, py - 30]], FLAME.mid);
    drawFlame(ctx, px - 4, py - 36, 6 + 4 * k, phase * 1.3 + 0.3);
    drawFlame(ctx, px + 5, py - 36, 5 + 4 * k, phase * 1.1 + 0.6);
    drawFlame(ctx, px, py - 34, 9 + 11 * k, phase * 1.2);
    for (let i = 0; i < 3; i++) {
      const q = frac(phase * 0.6 + i / 3);
      rect(ctx, px + Math.sin(q * 6 + i * 2) * 5, py - 48 - q * 12, 1, 1, i === f ? FLAME.pale : FLAME.mid);
    }
  }
  // Bars, flaring outward, and the two hoops: always in front of the fire.
  for (const [top, foot] of [[-8, -4], [-3, -2], [3, 2], [8, 4]] as const) {
    for (let i = 0; i <= 13; i++) rect(ctx, px + foot + ((top - foot) * i) / 13, py - 28 - i, 1, 1, iron);
    rect(ctx, px + top, py - 43, 1, 2, iron);
  }
  rect(ctx, px - 7, py - 38, 15, 1, iron);
  rect(ctx, px - 5, py - 32, 11, 1, iron);
  if (part === 'all') rect(ctx, px - 7, py - 39, 6, 1, '#77728c');
}

/* ========================================================================== *
 * what is done to a den
 * ========================================================================== */

/** A billow of thick smoke, lit from the upper left. */
function billow(ctx: Ctx, x: number, y: number, w: number, a: number): void {
  const al = (c: string) => `rgba(${c},${a.toFixed(2)})`;
  lump(ctx, x + w * 0.05, y + w * 0.05, w, w * 0.8, al('158,160,178'));
  lump(ctx, x - w * 0.03, y - w * 0.03, w * 0.9, w * 0.68, al('206,208,218'));
  lump(ctx, x - w * 0.14, y - w * 0.14, w * 0.5, w * 0.34, al('246,246,250'));
}

/**
 * Green boughs heaped at the mouth of a den and set smoking. Draw it straight
 * after `drawDen`, on the same anchor.
 *
 * `smoke` 0 is the heap, not yet lit; as it rises a small fire takes underneath
 * and pale smoke comes out of the hole, over the bank and away to the upper
 * right, up to 75px high at 1. `part` 'shine' is the fire alone.
 */
export function drawDenSmoke(
  ctx: Ctx, x: number, y: number, o: { smoke?: number; phase?: number; part?: 'all' | 'shine' } = {}
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const s = clamp01(o.smoke ?? 1);
  const phase = o.phase ?? 0;
  const all = o.part !== 'shine';
  if (all && s > 0) {
    // The back of it, creeping out over the top of the bank.
    const n = Math.round(5 + 9 * s);
    for (let i = 0; i < n; i++) {
      const k = frac(phase * 0.16 + i / n);
      const w = (10 + 24 * k) * (0.5 + 0.5 * s);
      const sway = Math.sin(k * 7 + i * 1.9) * 5;
      billow(ctx, px + 2 + k * k * 34 * s + sway, py - 9 - k * (24 + 44 * s), w, (k > 0.6 ? (1 - k) * 2.4 : 0.96));
    }
  }
  if (all) {
    // The heap: cut boughs lying every way, butts out.
    poly(ctx, diamond(px + 1, py + 4, 34), PAL.shadow);
    for (const [x0, y0, x1, y1] of [[-17, 5, 6, -3], [17, 6, -6, -4], [-6, 8, 5, -5], [8, 8, -3, -2]] as const) {
      drawBeam(ctx, px + x0, py + y0, px + x1, py + y1, 3, PAL.woodDark);
    }
    const sprays: readonly [number, number, number][] = [
      [-10, 0, -1], [9, 0, 1], [-4, -5, -1], [5, -5, 1], [-12, 4, -1], [12, 4, 1], [0, 0, 1], [-5, 4, -1], [6, 5, 1], [0, -8, 1],
    ];
    for (const [i, [dx, dy, d]] of sprays.entries()) {
      // A bough on its stem, tip up and outward, needles swept back along it.
      const lit = i % 3 === 0 ? PAL.leaf[2] : i % 3 === 1 ? PAL.leaf[1] : PAL.leaf[3];
      for (let j = 0; j < 12; j++) {
        const bx = px + dx + d * (j - 5);
        const by = py + dy + 3 - Math.round(j * 0.6);
        const n = Math.round((11 - j) * 0.35) + 1;
        rect(ctx, bx, by, 1, n + 1, PAL.leafDark);
        rect(ctx, bx, by - (j % 2 ? n : 1), 1, j % 2 ? n : 1, lit);
        rect(ctx, bx, by, 1, 1, j < 4 ? PAL.woodLight : lit);
      }
    }
  }
  if (s > 0) {
    for (const [dx, dy, h] of [[-8, 5, 5], [1, 6, 7], [9, 5, 5]] as const) {
      drawFlame(ctx, px + dx, py + dy, h * (0.5 + 0.5 * s), phase * 1.4 + dx);
    }
  }
  if (all && s > 0.2) {
    // And some of it rolling out low, over the boughs and along the ground.
    const n = Math.round(6 * s);
    for (let i = 0; i < n; i++) {
      const k = frac(phase * 0.2 + i / n + 0.08);
      const d = i % 2 ? 1 : -1;
      billow(ctx, px + d * (5 + k * 27), py - 3 + k * 5 - (i % 3) * 3, 9 + k * 9, k > 0.55 ? (1 - k) * 2 : 0.9);
    }
  }
}

/** A boulder `w` across, sat on (x, y), in three tones. */
function boulder(ctx: Ctx, x: number, y: number, w: number): void {
  const h = w * 0.8;
  lump(ctx, x + 1, y - h / 2 + 1, w, h, '#6d6872');
  lump(ctx, x, y - h / 2, w, h, PAL.stoneDark);
  lump(ctx, x - w * 0.08, y - h * 0.58, w * 0.8, h * 0.66, PAL.stone);
  lump(ctx, x - w * 0.16, y - h * 0.74, w * 0.45, h * 0.28, PAL.stoneLight);
  rect(ctx, x + w * 0.12, y - h * 0.4, 1, h * 0.25, '#6d6872');
}

/**
 * Stones and logs rolled into the mouth of a den. Draw it straight after
 * `drawDen`, on the same anchor. `blocked` runs from 0, open, through the first
 * stones at 0.4 to 1, when none of the hole shows and logs are wedged across.
 */
export function drawDenBlock(ctx: Ctx, x: number, y: number, blocked = 1): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const b = clamp01(blocked);
  if (b <= 0) return;
  const stones: readonly [number, number, number][] = [
    [-8, 2, 12], [8, 2, 12], [-13, 4, 8], [1, 4, 10], [-6, -5, 12], [6, -5, 12], [0, -8, 10], [13, 4, 9],
  ];
  const n = Math.max(1, Math.round((b / 0.8) * stones.length));
  for (const [dx, dy, w] of stones.slice(0, n)) boulder(ctx, px + dx, py + dy, w);
  if (b > 0.8) {
    drawBeam(ctx, px - 19, py + 4, px + 15, py - 13, 5, PAL.wood);
    drawBeam(ctx, px + 20, py + 5, px - 15, py - 12, 5, PAL.woodDark);
    stamp(ctx, once('den-rock-1', () => buildRock(3)), px - 3, py + 7);
    stamp(ctx, once('den-rock-2', () => buildRock(8)), px + 9, py + 8);
  }
}

/* ========================================================================== *
 * the wolf, lying and biting
 * ========================================================================== */

/** The coat `drawWolf` in art-first.ts wears. */
const WOLF = { coat: '#7d8296', back: '#4d5167', pale: '#c9ccd6', leg: '#676b80', far: '#454960', nose: '#23202e' } as const;
const WOLF_EYE = '#ffe45c';

/** Where the eyes of a wolf lying awake are, as `WOLF_EYES` has them for one standing. */
export const WOLF_LYING_EYES = { up: 13, ahead: 9 } as const;

export type WolfRestPose = 'asleep' | 'lying' | 'bite' | 'cough';

/**
 * The rest of `drawWolf`'s wolf: the same animal, size and colours. The anchor is
 * the ground under its belly.
 *
 *   asleep  curled round with its head down on its tail, 24px across; it breathes
 *   lying   down on its belly with its head up, looking at you
 *   bite    lunging: forefeet off the ground, jaws open; one snap to a phase of 1
 *   cough   stood with its head down and its mouth open, heaving; one cough to 1
 */
export function drawWolfRest(
  ctx: Ctx, x: number, y: number, o: { pose: WolfRestPose; faceRight?: boolean; phase?: number }
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const { r, limb } = penAt(ctx, px, py, o.faceRight ?? true);
  const W = WOLF;
  const phase = o.phase ?? 0;
  ctx.fillStyle = PAL.shadow;

  if (o.pose === 'asleep') {
    const up = Math.sin(phase * 1.6) > 0.3 ? 1 : 0;
    ctx.fillRect(px - 13, py, 28, 3);
    // The back goes round behind, high at the haunch and down to the shoulder.
    const rows = [9, 14, 17, 19, 21, 22, 23, 24, 24, 24, 23, 21];
    for (const [i, w] of rows.entries()) {
      const lift = i < 4 ? up : 0;
      r(-(w >> 1) - 1, -10 + i - lift, w, 1 + lift, i < 2 ? W.back : i > 8 ? W.leg : W.coat);
    }
    r(-10, -7 - up, 5, 1, W.back);
    r(2, -8 - up, 5, 1, W.back);
    // The haunch, a round of its own, drawn up.
    r(-11, -5, 8, 5, W.coat);
    r(-10, -6, 6, 1, W.leg);
    r(-4, -5, 1, 4, W.far);
    // The brush of the tail, dark, right round the front to a pale tip.
    r(-12, -1, 12, 3, W.back);
    r(-10, 2, 14, 1, W.back);
    r(-1, 0, 5, 2, W.back);
    r(4, 0, 3, 2, W.pale);
    // The head laid down on it: ears up, brow, a shut eye, the long muzzle.
    r(4, -12, 2, 2, W.back);
    r(4, -10, 3, 3, W.back);
    r(10, -12, 2, 2, W.back);
    r(9, -10, 3, 3, W.back);
    r(3, -8, 10, 6, W.coat);
    r(5, -8, 6, 1, W.back);
    r(-1, -5, 5, 4, W.coat);
    r(-1, -2, 13, 2, W.pale);
    r(10, -4, 3, 3, W.pale);
    r(-3, -5, 2, 2, W.nose);
    r(5, -5, 3, 1, W.nose);
    return;
  }

  if (o.pose === 'lying') {
    const breath = Math.sin(phase * 1.9) > 0.6 ? 1 : 0;
    ctx.fillRect(px - 13, py, 30, 2);
    r(-19, -2, 9, 3, W.back);
    r(-21, -1, 4, 2, W.coat);
    r(-12, -8 - breath, 19, 9 + breath, W.coat);
    r(-11, -9 - breath, 17, 2, W.back);
    r(-5, 0, 10, 1, W.leg);
    // Haunch folded, hind foot forward.
    r(-13, -6, 8, 7, W.coat);
    r(-12, -7, 6, 1, W.leg);
    r(-6, -5, 1, 4, W.leg);
    r(-10, -1, 9, 2, W.leg);
    r(-2, 0, 2, 1, W.back);
    // Forelegs straight out in front.
    r(8, -3, 9, 2, W.far);
    r(6, -1, 11, 2, W.leg);
    r(16, 0, 2, 1, W.back);
    // The same ruff and face as the one standing, 5px lower.
    r(3, -12, 11, 9, W.coat);
    r(2, -10, 2, 6, W.coat);
    r(6, -7, 6, 6, W.pale);
    r(4, -17, 3, 3, W.back);
    r(5, -18, 1, 1, W.back);
    r(12, -17, 3, 3, W.back);
    r(13, -18, 1, 1, W.back);
    r(4, -15, 11, 4, W.coat);
    r(6, -15, 7, 1, W.back);
    r(9, -15, 1, 4, W.back);
    r(3, -11, 13, 2, W.pale);
    r(5, -9, 9, 1, W.pale);
    r(7, -11, 5, 5, W.coat);
    r(8, -8, 3, 2, W.nose);
    r(8, -6, 3, 1, W.pale);
    r(6, -13, 2, 1, WOLF_EYE);
    r(11, -13, 2, 1, WOLF_EYE);
    return;
  }

  const f = Math.floor(frac(phase) * 4);
  if (o.pose === 'cough') {
    const heave = f === 1 || f === 2 ? 1 : 0;
    ctx.fillRect(px - 10, py - 1, 22, 2);
    r(-7, -7, 2, 7, W.far);
    r(7, -7, 2, 7, W.far);
    // Tail clamped under, back humped.
    r(-12, -11, 3, 5, W.back);
    r(-11, -7, 2, 5, W.back);
    r(-10, -13, 18, 7, W.coat);
    r(-5, -14 - heave, 8, 3, W.coat);
    r(-10, -13, 5, 2, W.back);
    r(-5, -14 - heave, 8, 2, W.back);
    r(3, -13, 5, 2, W.back);
    r(-10, -11, 5, 6, W.coat);
    r(4, -12, 5, 7, W.coat);
    r(-9, -6, 2, 6, W.leg);
    r(-9, -1, 3, 1, W.back);
    r(4, -6, 2, 6, W.leg);
    r(4, -1, 3, 1, W.back);
    // Neck out and down, mouth open at the ground.
    r(8, -11, 4, 6, W.coat);
    r(9, -13, 4, 2, W.back);
    r(11, -10 + heave, 6, 5, W.coat);
    r(11, -10 + heave, 5, 1, W.back);
    r(9, -15 + heave, 2, 5, W.back);
    r(13, -14 + heave, 2, 4, W.back);
    r(16, -8 + heave, 5, 2, W.coat);
    r(20, -8 + heave, 1, 1, W.nose);
    r(15, -6 + heave, 3, 2, '#ef7f93');
    r(14, -4 + heave, 5, 1, W.pale);
    r(13, -8 + heave, 2, 1, W.nose);
    for (let i = 0; i < 2 + heave; i++) billow(ctx, (o.faceRight ?? true ? px + 24 + i * 4 : px - 24 - i * 4), py - 5 - i * 3, 5 + i, 0.8);
    return;
  }

  // Biting: up off its hind legs, the whole wolf one line from heel to teeth.
  const snap = f === 1 || f === 2;
  const y0 = snap ? -1 : 0;
  ctx.fillRect(px - 14, py - 1, 26, 2);
  limb([[-7, -9], [-9, -5], [-8, -2]], W.far);
  limb([[7, -13 + y0], [12, -10 + y0], [15, -8 + y0]], W.far);
  r(-17, -11, 6, 3, W.back);
  r(-21, -13, 5, 3, W.back);
  r(-22, -14, 3, 2, W.coat);
  for (let i = -12; i <= 9; i++) {
    const top = Math.round(-12 - (i + 12) * 0.3) + y0;
    r(i, top, 1, i > 1 ? 9 : 7, W.coat);
    r(i, top, 1, 2, W.back);
    if (i > 2) r(i, top + 8, 1, 1, W.pale);
  }
  r(-12, -11, 6, 6, W.coat);
  limb([[-10, -7], [-13, -4], [-12, -2]], W.leg);
  r(-12, -1, 3, 1, W.back);
  limb([[5, -12 + y0], [10, -7 + y0], [14, -6 + y0]], W.leg);
  // The ruff up, ears flat, jaws apart with the teeth showing.
  r(6, -21 + y0, 6, 9, W.coat);
  r(5, -22 + y0, 5, 2, W.back);
  r(4, -23 + y0, 4, 2, W.back);
  r(10, -22 + y0, 6, 6, W.coat);
  r(10, -22 + y0, 5, 1, W.back);
  r(14, -20 + y0, 1, 1, WOLF_EYE);
  r(13, -20 + y0, 1, 1, W.nose);
  const gape = snap ? 1 : 4;
  r(15, -20 + y0, 7, 3, W.coat);
  r(21, -20 + y0, 1, 1, W.nose);
  r(12, -16 + y0, 4, 3, W.pale);
  if (gape > 1) {
    r(14, -17 + y0, 6, gape - 1, '#a83a4a');
    r(14, -17 + y0 + gape - 1, 6, 2, W.pale);
    for (const dx of [15, 17, 19]) r(dx, -17 + y0, 1, 1, '#ffffff');
    r(18, -17 + y0 + gape - 2, 1, 1, '#ffffff');
  } else {
    r(15, -17 + y0, 6, 1, '#ffffff');
    r(14, -16 + y0, 6, 2, W.pale);
  }
}

export interface Cam { zoom: number; cx: number; cy: number } // CSS pixels to a world pixel; the world pixel at the top left
export interface Box { x0: number; y0: number; x1: number; y1: number } // world pixels
/** The screen in CSS pixels, what the widest view fits, and how far the camera may go. */
export interface Lens { vw: number; vh: number; dpr: number; fit: Box; edge: Box }
/** Where somebody is kept on the screen: how far from the middle now, and the look ahead it eases to. */
export interface Hold { ox: number; oy: number; lx: number; ly: number; held: boolean }

const clamp = (n: number, lo: number, hi: number) => (n < lo ? lo : n > hi ? hi : n);

/** How far ahead of somebody walking the view looks, world pixels. */
export const LEAD_X = 26;
export const LEAD_Y = 16;
/** How far past the edge the camera may go, world pixels. */
const PAD = 160;

/**
 * Snap a wished-for zoom onto the device-pixel grid. At or above one device
 * pixel per world pixel the magnification has to be a whole number or the
 * blit resamples and the art softens; below it we are downsampling anyway,
 * and no whole number is available to snap to.
 *
 * At 1× this is the identity on every rung of the ladder; at 3× it turns them
 * into thirds.
 */
export const snapZoom = (l: Lens, z: number): number => (z * l.dpr >= 1 ? Math.round(z * l.dpr) / l.dpr : z);

const fitW = (l: Lens) => Math.max(1, l.fit.x1 - l.fit.x0);
const fitH = (l: Lens) => Math.max(1, l.fit.y1 - l.fit.y0);
/**
 * Above one *device* pixel per world pixel the art wants whole-number
 * magnification or the tile edges go uneven; below it, any scale is fine
 * because we are downsampling. On a 3× phone the widest view is therefore a
 * third of a CSS pixel per world pixel — exactly one panel pixel — rather than
 * an arbitrary fraction.
 */
function overview(l: Lens): number {
  const raw = Math.min(l.vw / fitW(l), l.vh / fitH(l));
  return raw * l.dpr >= 1 ? Math.floor(raw * l.dpr) / l.dpr : Math.max(0.24, raw);
}

/** The widest view, then whole-pixel steps. */
export function ladder(l: Lens): number[] {
  const steps = [overview(l)];
  for (const z of [0.5, 1, 2, 3, 4]) {
    const r = snapZoom(l, z);
    if (r > steps[steps.length - 1] * 1.15) steps.push(r);
  }
  while (steps.length < 4) steps.push(snapZoom(l, steps[steps.length - 1] * 2));
  return steps;
}

/** The widest view, on the middle of what it fits. */
export function fitCam(l: Lens): Cam {
  const zoom = overview(l);
  return {
    zoom,
    cx: l.fit.x0 + fitW(l) / 2 - l.vw / zoom / 2,
    cy: l.fit.y0 + fitH(l) / 2 - l.vh / zoom / 2,
  };
}

/** Keep the camera near the ground. Changes `c` and hands it back. */
export function clampCam(l: Lens, c: Cam): Cam {
  const wpx = l.vw / c.zoom;
  const wpy = l.vh / c.zoom;
  const lx = l.edge.x0 - PAD;
  const rx = l.edge.x1 + PAD;
  const ty = l.edge.y0 - PAD;
  const by = l.edge.y1 + PAD;
  c.cx = wpx >= rx - lx ? (lx + rx) / 2 - wpx / 2 : clamp(c.cx, lx, rx - wpx);
  c.cy = wpy >= by - ty ? (ty + by) / 2 - wpy / 2 : clamp(c.cy, ty, by - wpy);
  return c;
}

/** Close enough to see a face, on this screen. */
export const walkZoom = (l: Lens): number => snapZoom(l, l.vw >= 1000 && l.vh >= 560 ? 3 : 2.5);

/** One step up or down the ladder about a point of the screen, CSS pixels.
 * At either end of it, `c` itself comes back. */
export function stepZoom(l: Lens, c: Cam, dir: 1 | -1, px: number, py: number): Cam {
  const lad = ladder(l);
  let i = 0;
  for (let k = 0; k < lad.length; k++) if (lad[k] <= c.zoom + 1e-4) i = k;
  const next = lad[clamp(i + dir, 0, lad.length - 1)];
  if (Math.abs(next - c.zoom) < 1e-4) return c;
  const wx = c.cx + px / c.zoom;
  const wy = c.cy + py / c.zoom;
  return clampCam(l, { zoom: next, cx: wx - px / next, cy: wy - py / next });
}

/** Drag the ground by so many CSS pixels. */
export function pan(l: Lens, c: Cam, dx: number, dy: number): void {
  c.cx -= dx / c.zoom;
  c.cy -= dy / c.zoom;
  clampCam(l, c);
}

/** Cut to a world point, wherever it is: `clampCam` after it keeps to the ground. */
export function centre(l: Lens, c: Cam, x: number, y: number): void {
  c.cx = x - l.vw / c.zoom / 2;
  c.cy = y - l.vh / c.zoom / 2;
}

/**
 * One frame of following. `x`, `y`: their feet, rounded to world pixels.
 * `ahead`: the way they walk, or null when they stand. `still` snaps instead
 * of easing. True when the camera moved.
 *
 * The camera keeps them a little behind the middle, so there is more to see
 * where they are going. What is eased is their place on the screen, and never
 * the camera on its own: both round to whole pixels of the art, and two things
 * rounding separately shiver against each other.
 *
 * The look ahead turns with them and stays when they stop, because a view that
 * drifts back after every stop is a view that never rests.
 *
 * `clampCam` still has the last word, so at the edge of the valley they simply
 * walk towards the corner of the frame.
 */
export function follow(l: Lens, c: Cam, h: Hold, x: number, y: number, ahead: readonly [number, number] | null, dt: number, still: boolean): boolean {
  if (!h.held) {
    // Taken back from a drag or a new valley: start from what is on screen.
    h.ox = c.cx + l.vw / c.zoom / 2 - x;
    h.oy = c.cy + l.vh / c.zoom / 2 - y;
    h.held = true;
  }
  if (ahead) {
    h.lx = ahead[0] * LEAD_X;
    h.ly = ahead[1] * LEAD_Y;
  }
  const gap = Math.hypot(h.lx - h.ox, h.ly - h.oy);
  const k = still ? 1 : 1 - Math.exp(-dt * (1.6 + Math.min(5, gap / 40)));
  h.ox += (h.lx - h.ox) * k;
  h.oy += (h.ly - h.oy) * k;
  const cx = x + Math.round(h.ox) - l.vw / c.zoom / 2;
  const cy = y + Math.round(h.oy) - l.vh / c.zoom / 2;
  const wasX = c.cx;
  const wasY = c.cy;
  c.cx = cx;
  c.cy = cy;
  clampCam(l, c);
  return wasX !== c.cx || wasY !== c.cy;
}

/**
 * Night, and the light that is left in it.
 *
 * One layer over a finished frame. The caller says how dark it is and hands
 * over the lights; everything between them is worked out here:
 *
 *   1. a light map, one cell to an art pixel, is filled with the colour of the
 *      dark and every light is SCREENED into it: pools that touch become one,
 *      with no rim where they meet, and never climb past the art's own colour
 *   2. the map is multiplied over the frame once
 *   3. a little of each light is added back as a glow in the air round it
 *   4. whatever shines by itself (a flame, a lit pane, eyes) is drawn on top
 *
 * Multiplying can only take light away, so a lit patch is the daylight art
 * again, warmed, and the unlit land keeps its edges. The dark never reaches
 * black: `NIGHT` is the least that is ever left.
 *
 * The cost is two full-size blits however many lights there are, and two small
 * ones for each light. `site/scripts/light-perf.mjs` measures it. Nothing here
 * has a clock, a random number or a DOM touch at module scope. The homepage's sky does not use any of it.
 */
import { PAL, shade, type Ctx, type Sprite } from './art.ts';

export interface Light {
  /** World pixels: where the light falls, usually the foot of what gives it. */
  x: number;
  y: number;
  /** Half-width of the pool in world pixels. It lies on the ground, so it is
   * `POOL_SQUASH` as high as it is wide, unless it says otherwise. */
  r: number;
  /** How high its pool is against how wide. `POOL_SQUASH` if absent. */
  squash?: number;
  /** 0 is out, 1 is full. */
  strength: number;
  /** A name from `TINT`, or any '#rrggbb'. Fire if absent. */
  tint?: keyof typeof TINT | (string & {});
}

/** The part of the world the canvas is showing. */
export interface NightView {
  /** World pixel at the canvas's top left corner. */
  x0: number;
  y0: number;
  /** Device pixels to a world pixel. */
  scale: number;
  /** The canvas, in device pixels. */
  dw: number;
  dh: number;
  /** World pixels to a cell of the light map, across and down: 1 if absent. At 2
   * the map is a quarter of the size and is stretched over the frame. Its cells
   * lie on the world and not on the screen, so they do not swim as the view moves. */
  cell?: number;
  /** Only these rectangles of the canvas are painted, in device pixels, each by
   * itself and from the bottom up: `under` first, which lays the frame as it is
   * by day, then the night over it. All of the canvas if absent. */
  parts?: readonly (readonly [x0: number, y0: number, x1: number, y1: number])[];
  under?: (ctx: Ctx, part: readonly [x0: number, y0: number, x1: number, y1: number]) => void;
}

/** What light is made of, as the share of each colour it gives back. */
export const TINT = {
  fire: '#ff9a52',
  torch: '#ffa05a',
  lamp: '#ffb66e',
  window: '#ffab66',
  embers: '#ff7a48',
} as const;

/** How far up the screen a pool reaches, against how far across. */
export const POOL_SQUASH = 0.64;

/**
 * What the unlit land is multiplied by, from full day at 0 to deep night at 1.
 * Dusk is violet and still easy to see by. The last row is the floor.
 */
const DARK: [at: number, r: number, g: number, b: number][] = [
  [0, 255, 255, 255],
  [0.3, 196, 170, 184],
  [0.55, 118, 114, 168],
  [0.8, 62, 70, 124],
  [1, 34, 44, 84],
];
export const NIGHT = DARK[DARK.length - 1].slice(1) as unknown as readonly [number, number, number];

export function darkness(dark: number): [r: number, g: number, b: number] {
  const d = dark < 0 ? 0 : dark > 1 ? 1 : dark;
  let i = 1;
  while (i < DARK.length - 1 && DARK[i][0] < d) i++;
  const p = DARK[i - 1];
  const q = DARK[i];
  const k = (d - p[0]) / (q[0] - p[0]);
  return [1, 2, 3].map((c) => Math.round(p[c] + (q[c] - p[c]) * k)) as [number, number, number];
}

/** A flame's unsteadiness: 0.92 to 1.08, for a strength or a radius. `t` is
 * seconds on whatever clock the caller keeps; `seed` sets two fires apart. */
export function flicker(t: number, seed = 0): number {
  const a = t * 7.1 + seed * 2.7;
  return 1 + 0.045 * Math.sin(a) + 0.035 * Math.sin(a * 2.63 + 1.3);
}

/* ------------------------------- usual sizes ------------------------------ */

const at = (x: number, y: number, r: number, strength: number, tint: Light['tint']): Light =>
  ({ x, y, r, strength, tint });

/** The light of a fire as `drawFire` draws it; `y` is the fire's foot. */
export function fireLight(x: number, y: number, state: 'large' | 'low' | 'embers' | 'dead', k = 1): Light {
  if (state === 'large') return at(x, y - 4, 104 * k, k, 'fire');
  if (state === 'low') return at(x, y - 3, 62 * k, 0.85 * k, 'fire');
  if (state === 'embers') return at(x, y - 1, 26 * k, 0.6 * k, 'embers');
  return at(x, y, 0, 0, 'embers');
}
/** A torch in the hand: give it the ground under the person, not the flame. */
export const torchLight = (x: number, y: number, lit = 1, k = 1): Light => at(x, y - 8, 66 * k, 0.95 * lit * k, 'torch');
export const lampLight = (x: number, y: number, lit = 1): Light => at(x, y - 10, 58, 0.9 * lit, 'lamp');
/** Light thrown out by a building's windows, `w` its footprint width. */
export const windowLight = (x: number, y: number, w: number, lit = 1): Light => at(x, y - 2, 26 + w * 0.62, 0.62 * lit, 'window');

/* -------------------------------- the layer ------------------------------- */

export interface NightLayer {
  map: HTMLCanvasElement;
  ctx: Ctx;
  /** The glow in the air, on the same cells. */
  air: HTMLCanvasElement;
  airCtx: Ctx;
  /** One soft disc a tint, baked on first use. */
  pools: Map<string, HTMLCanvasElement>;
}

export function makeNightLayer(): NightLayer {
  const map = document.createElement('canvas');
  map.width = map.height = 1;
  const air = document.createElement('canvas');
  air.width = air.height = 1;
  return { map, ctx: map.getContext('2d')!, air, airCtx: air.getContext('2d')!, pools: new Map() };
}

/** How much of a light's reach is bright enough to show in the air. */
const AIR = 0.58;
const POOL_R = 48;
function pool(layer: NightLayer, tint: string): HTMLCanvasElement {
  let c = layer.pools.get(tint);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = POOL_R * 2;
  const g = c.getContext('2d')!;
  const n = parseInt(tint.slice(1), 16);
  const rgb = `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
  const grad = g.createRadialGradient(POOL_R, POOL_R, 0, POOL_R, POOL_R, POOL_R);
  // Bright and level round the source, then away to nothing with no rim.
  for (let i = 0; i <= 10; i++) {
    const d = i / 10;
    const a = d < 0.18 ? 1 : Math.pow(Math.max(0, 1 - (d - 0.18) / 0.82), 1.7);
    grad.addColorStop(d, `rgba(${rgb},${a.toFixed(3)})`);
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, POOL_R * 2, POOL_R * 2);
  layer.pools.set(tint, c);
  return c;
}

const tintOf = (l: Light): string => {
  const t = l.tint ?? 'fire';
  return t in TINT ? TINT[t as keyof typeof TINT] : t;
};

/**
 * Lay the night over `ctx`, which already holds the frame as it is by day.
 *
 * `dark` 0 is daylight: nothing is drawn but `shine`. `shine` is called last
 * with `ctx` set to world pixels, for the things that need no light to be seen.
 */
export function paintNight(
  ctx: Ctx, layer: NightLayer, view: NightView, lights: readonly Light[], dark: number,
  shine?: (ctx: Ctx) => void
): void {
  const { x0, y0, scale, dw, dh, cell = 1, parts, under } = view;
  let multiply: (() => void) | null = null;
  let glow: (() => void) | null = null;
  if (dark > 0.002) {
    const fx = Math.floor(x0 / cell) * cell;
    const fy = Math.floor(y0 / cell) * cell;
    // One cell over on each side, for a view that starts part way into a pixel.
    const w = Math.ceil(dw / scale / cell) + 1;
    const h = Math.ceil(dh / scale / cell) + 1;
    const { map, ctx: g } = layer;
    if (map.width < w || map.height < h) {
      map.width = Math.max(map.width, w);
      map.height = Math.max(map.height, h);
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.fillStyle = `rgb(${darkness(dark).join(',')})`;
    g.fillRect(0, 0, w, h);
    // By day a fire adds nothing to the ground; it comes in with the dusk.
    const seen = Math.min(1, dark * 1.6);
    const near: Light[] = [];
    g.globalCompositeOperation = 'screen';
    g.imageSmoothingEnabled = true;
    for (const l of lights) {
      if (l.strength <= 0.01 || l.r < 1) continue;
      const r = l.r / cell;
      const ry = (l.r * (l.squash ?? POOL_SQUASH)) / cell;
      const x = (l.x - fx) / cell;
      const y = (l.y - fy) / cell;
      if (x + r < 0 || y + ry < 0 || x - r > w || y - ry > h) continue;
      near.push(l);
      g.globalAlpha = Math.min(1, l.strength) * seen;
      g.drawImage(pool(layer, tintOf(l)), x - r, y - ry, r * 2, ry * 2);
    }
    multiply = () => {
      ctx.globalCompositeOperation = 'multiply';
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(map, 0, 0, w, h, (fx - x0) * scale, (fy - y0) * scale, w * cell * scale, h * cell * scale);
    };
    if (near.length) {
      // A little of each light in the air close about it. Gathered in a second
      // small map and laid down once, over no more of the frame than it covers:
      // a full-size blit a light is what a hundred lights cannot afford.
      const { air, airCtx: a } = layer;
      if (air.width < w || air.height < h) {
        air.width = map.width;
        air.height = map.height;
      }
      let bx0 = w;
      let by0 = h;
      let bx1 = 0;
      let by1 = 0;
      for (const l of near) {
        const r = (l.r * AIR) / cell;
        bx0 = Math.min(bx0, (l.x - fx) / cell - r);
        bx1 = Math.max(bx1, (l.x - fx) / cell + r);
        by0 = Math.min(by0, (l.y - 4 - fy) / cell - r * 0.8);
        by1 = Math.max(by1, (l.y - 4 - fy) / cell + r * 0.8);
      }
      bx0 = Math.max(0, Math.floor(bx0));
      by0 = Math.max(0, Math.floor(by0));
      const bw = Math.min(w, Math.ceil(bx1)) - bx0;
      const bh = Math.min(h, Math.ceil(by1)) - by0;
      if (bw > 0 && bh > 0) {
        a.globalCompositeOperation = 'source-over';
        a.globalAlpha = 1;
        a.fillStyle = '#000';
        a.fillRect(bx0, by0, bw, bh);
        a.globalCompositeOperation = 'lighter';
        a.imageSmoothingEnabled = true;
        for (const l of near) {
          const r = (l.r * AIR) / cell;
          a.globalAlpha = 0.27 * Math.min(1, l.strength) * seen;
          a.drawImage(pool(layer, tintOf(l)), (l.x - fx) / cell - r, (l.y - 4 - fy) / cell - r * 0.8, r * 2, r * 1.6);
        }
        glow = () => {
          ctx.globalCompositeOperation = 'lighter';
          ctx.drawImage(
            air, bx0, by0, bw, bh,
            (bx0 * cell + fx - x0) * scale, (by0 * cell + fy - y0) * scale, bw * cell * scale, bh * cell * scale
          );
        };
      }
    }
  }
  const paint = (): void => {
    multiply?.();
    glow?.();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    if (shine) {
      ctx.imageSmoothingEnabled = false;
      ctx.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
      shine(ctx);
    }
  };
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  if (!parts) paint();
  else {
    for (const p of parts) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(p[0], p[1], p[2] - p[0], p[3] - p[1]);
      ctx.clip();
      under?.(ctx, p);
      paint();
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * The lit panes of a building and nothing else, on the same anchor, to draw in
 * `shine` over a building the night has gone over.
 *
 * It keeps the pixels of a finished sprite that are the colour of lit glass, so
 * it is always the building's own windows. Bake it once, beside the sprite.
 */
export function litPanes(sp: Sprite): Sprite {
  const c = document.createElement('canvas');
  c.width = sp.c.width;
  c.height = sp.c.height;
  const g = c.getContext('2d')!;
  g.drawImage(sp.c, 0, 0);
  const img = g.getImageData(0, 0, c.width, c.height);
  const lit = new Set([PAL.glassLit, shade(PAL.glassLit, 0.35)].map((h) => parseInt(h.slice(1), 16)));
  const d = img.data;
  const is = new Uint8Array(c.width * c.height);
  for (let i = 0; i < is.length; i++) {
    if (d[i * 4 + 3] && lit.has((d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2])) is[i] = 1;
  }
  for (let i = 0; i < is.length; i++) {
    // One pixel by itself is a door knob, which is the same yellow.
    if (!is[i] || !(is[i - 1] || is[i + 1] || is[i - c.width] || is[i + c.width])) d[i * 4 + 3] = 0;
  }
  g.putImageData(img, 0, 0);
  return { c, ox: sp.ox, oy: sp.oy };
}

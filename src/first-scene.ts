/**
 * One place, two hours: the river at dusk with two people on the near bank, and
 * the same bank in deep night with one of them half way over behind a torch.
 *
 * A still, put together only from what the world is drawn with: the renderer's
 * river bake, the valley's trees and stones, the people, props and light of the
 * art modules. It is for the catalog and the pictures in docs/first-pictures.md
 * and it is the worked example of the order a night frame is painted in:
 *
 *   ground, water, things sorted by their feet, then `paintNight`
 */
import {
  PAL, buildBush, buildFlowerPatch, buildReeds, buildRock, buildStump, buildTree,
  isoTile, mix, mulberry32, shade, type Ctx, type Sprite,
} from './art.ts';
import {
  WOLF_EYES, drawBedroll, drawEyes, drawFire, drawSackPile, drawShallows, drawShelter, drawTracks, drawWolf,
} from './art-first.ts';
import { LOOKS, drawHandcart, drawPerson, drawPersonShine, type PersonState } from './art-people.ts';
import { PLAIN_DAY, riverMood } from './daytype.ts';
import { fireLight, flicker, makeNightLayer, paintNight, torchLight, type Light, type NightLayer } from './light.ts';
import { bakeRiver } from './scene.ts';
import { TH, TW, type Vec2 } from './types.ts';

export interface FirstSceneOptions {
  hour: 'dusk' | 'night';
  /** Device pixels to an art pixel, and the canvas in device pixels. */
  scale: number;
  dw: number;
  dh: number;
  /** Seconds, for the flames and the walk. A still leaves it alone. */
  t?: number;
}

/** How dark each hour is, as `paintNight` counts it. */
export const SCENE_DARK = { dusk: 0.5, night: 1 } as const;

const HALF = 1.9;
/** Tile space from a screen pixel. */
const tile = (x: number, y: number): Vec2 => [x / TW + y / TH, y / TH - x / TW];
/** Falls to the right across the screen, with a bend in it. */
const RIVER: Vec2[] = ([[-420, -196], [-250, -122], [-120, -66], [0, 0], [110, 52], [230, 128], [420, 226]] as const).map(
  ([x, y]) => tile(x, y)
);
/** The middle of the river at a screen x. */
function riverY(x: number): number {
  const pts = [[-420, -196], [-250, -122], [-120, -66], [0, 0], [110, 52], [230, 128], [420, 226]];
  for (let i = 0; i + 1 < pts.length; i++) {
    if (x <= pts[i + 1][0] || i === pts.length - 2) {
      const k = (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]);
      return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k;
    }
  }
  return 0;
}

const FIRE = [-46, 74] as const;
const WATCHER = [66, -46] as const;

interface Standing { y: number; draw: (ctx: Ctx) => void }

let made: { trees: Sprite[]; small: Sprite[]; reeds: Sprite[] } | null = null;
let layer: NightLayer | null = null;

export function paintFirstScene(out: Ctx, o: FirstSceneOptions): void {
  const { scale, dw, dh } = o;
  const t = o.t ?? 0.6;
  const w = Math.ceil(dw / scale);
  const h = Math.ceil(dh / scale);
  const x0 = -Math.round(w / 2);
  const y0 = 14 - Math.round(h / 2);
  const night = o.hour === 'night';
  made ??= {
    trees: [buildTree(6, 3), buildTree(6, 8), buildTree(1, 9), buildTree(0, 4), buildTree(4, 2)],
    small: [buildBush(5), buildRock(6), buildFlowerPatch(7), buildStump(8), buildRock(12)],
    reeds: [buildReeds(3), buildReeds(9)],
  };
  const art = made;
  const put = (ctx: Ctx, sp: Sprite, x: number, y: number) => ctx.drawImage(sp.c, x - sp.ox, y - sp.oy);

  out.save();
  out.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
  out.imageSmoothingEnabled = false;

  /* the ground: meadow this side, wood floor over there */
  const jitter = [0, -0.035, 0.04, -0.015];
  const reach = Math.ceil((w / TW + h / TH) / 2) + 3;
  for (let gy = -reach; gy <= reach; gy++) {
    for (let gx = -reach; gx <= reach; gx++) {
      const x = (gx - gy) * 16;
      const y = (gx + gy) * 8;
      if (x < x0 - 16 || x > x0 + w + 16 || y < y0 - 8 || y > y0 + h + 8) continue;
      const over = Math.max(0, Math.min(1, (riverY(x) - 30 - y) / 60));
      const base = mix(PAL.biome.meadow, PAL.biome.forest, over);
      isoTile(out, x, y, shade(base, jitter[(((gx * 3 + gy * 5) % 4) + 4) % 4]));
    }
  }
  bakeRiver(out, RIVER, HALF, riverMood(PLAIN_DAY));
  drawShallows(out, RIVER, 0, 0, HALF, 3.6, t * 0.2);
  drawTracks(out, [[96, -30], [70, -22], [44, -26], [28, -34]], { kind: 'wolf', fresh: 0.9 });
  drawTracks(out, [[-4, 116], [-12, 84], [-17, 52]], { kind: 'boot', fresh: 0.6 });

  /* everything that stands, by its feet */
  const things: Standing[] = [];
  const add = (y: number, draw: (ctx: Ctx) => void) => things.push({ y, draw });
  const rng = mulberry32(20);
  const clear = (x: number, y: number) =>
    Math.hypot((x - WATCHER[0]) * 0.8, (y - WATCHER[1] - 8) * 1.5) < 30 ||
    // A dark gap for the second pair of eyes to look out of.
    (Math.abs(x - 6) < 17 && y > -100 && y < -34) || Math.hypot(x - 18, (y + 48) * 1.6) < 26;
  for (let i = 0; i < 260; i++) {
    // The wood on the far bank, thickening away from the water.
    const x = Math.round((rng() - 0.5) * 760);
    const y = Math.round(riverY(x) - 48 - Math.pow(rng(), 1.2) * 330);
    const k = Math.floor(rng() * 5);
    if (clear(x, y)) continue;
    add(y, (c) => put(c, art.trees[k], x, y));
  }
  for (let i = 0; i < 70; i++) {
    // A few on the near side, keeping off the camp.
    const x = Math.round((rng() - 0.5) * 760);
    const y = Math.round(riverY(x) + 62 + rng() * 330);
    const k = Math.floor(rng() * 5);
    if (Math.abs(x + 30) < 86 && y < 176) continue;
    if (i % 2) add(y, (c) => put(c, art.trees[k], x, y));
    else add(y, (c) => put(c, art.small[k], x, y));
  }
  for (let i = 0; i < 34; i++) {
    const x = Math.round((rng() - 0.5) * 760);
    const near = rng() < 0.5;
    if (Math.abs(x) < 54) continue;
    const y = Math.round(riverY(x) + (near ? 36 : -30));
    add(y, (c) => put(c, art.reeds[i % 2], x, y));
  }

  const [fx, fy] = FIRE;
  const fire = night ? 'low' : 'large';
  add(fy, (c) => drawFire(c, fx, fy, fire, t));
  add(fy + 2, (c) => drawPerson(c, fx - 26, fy + 2, { look: LOOKS.founder, act: 'sit', phase: t }));
  add(fy + 14, (c) => drawShelter(c, -112, fy + 14));
  add(fy + 34, (c) => drawBedroll(c, fx + 6, fy + 34, 'laid'));
  add(fy + 48, (c) => drawHandcart(c, 38, fy + 48, { load: 0.5, goods: 'sacks' }));
  add(fy + 18, (c) => drawSackPile(c, 40, fy + 18, 2));
  const [wx, wy] = WATCHER;
  add(wy, (c) => drawWolf(c, wx, wy, { pose: 'stand', faceRight: false }));
  const eyes = [[wx - WOLF_EYES.ahead, wy, WOLF_EYES.up], [6, -78, 15]] as const;

  // The other one: watching the far bank at dusk, half way there at night.
  const other: PersonState = night
    ? { look: LOOKS.hood, torch: 1, wade: 'knee', moving: true, phase: 0.1 + t * 1.2, load: 'pack' }
    : { look: LOOKS.hood, view: 'back', phase: t };
  const [ox, oy] = night ? [2, 2] : [-18, 48];
  add(oy, (c) => drawPerson(c, ox, oy, other));

  things.sort((p, q) => p.y - q.y);
  for (const s of things) s.draw(out);
  out.restore();

  /* and the night over all of it */
  const lights: Light[] = [fireLight(fx, fy, fire, flicker(t))];
  if (night) lights.push(torchLight(ox, oy, 1, flicker(t, 3)));
  paintNight(out, (layer ??= makeNightLayer()), { x0, y0, scale, dw, dh }, lights, SCENE_DARK[o.hour], (c) => {
    drawFire(c, fx, fy, fire, t, 'shine');
    drawPersonShine(c, ox, oy, other);
    for (const [ex, ey, up] of eyes) drawEyes(c, ex, ey, { up });
  });
}

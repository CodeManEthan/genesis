/**
 * One valley from the real generator and the real renderer's own bake, taken
 * apart into what a battle needs: the bare ground, everything that stands on
 * it in depth order, where nobody can walk, and the lights of the night.
 */
import { drawFire } from '#engine/art-first.ts';
import type { Ctx } from '#engine/art.ts';
import { PLAIN_DAY } from '#engine/daytype.ts';
import { generateMap } from '#engine/gen.ts';
import { fireLight, flicker, litPanes, torchLight, windowLight, type Light } from '#engine/light.ts';
import {
  buildGenesisScene, drawBridge, drawFord, makeAmbient, renderGenesis, type GenesisScene,
} from '#engine/scene.ts';
import { buildTimeline, snapshotAt } from '#engine/timeline.ts';
import { hashSeed, isoX, isoY, type Vec2 } from '#engine/types.ts';
import { CU, GH, GW } from './sim.ts';
import { Sheets } from './sheets.ts';

export const SEED = 'battle-11';
/** The middle of the field, in world art pixels. */
export const FIELD = { x: -190, y: -60 };
export const FIRES = 10;
export const FIRE_FRAMES = 8;

/** Things that never move, in depth order. */
export interface Statics {
  n: number;
  day: Int32Array; night: Int32Array;
  depth: Float64Array;
  x: Int32Array; y: Int32Array; w: Int32Array; h: Int32Array;
}
export interface World {
  sheets: Sheets;
  /** Ground with nothing standing on it. */
  bare: HTMLCanvasElement;
  /** World art pixel at the ground's top left corner. */
  x0: number; y0: number;
  st: Statics;
  blocked: Uint8Array;
  /** Middle of the field in the thinking's own units. */
  cx: number; cy: number;
  fires: { x: number; y: number; all: number; shine: number }[];
  windows: Light[];
  panes: { x: number; y: number; id: number }[];
  /** Sprites on the first sheets, before any person. */
  counts: { trees: number; buildings: number; statics: number };
}

/** The whole valley and enough forest round it for the furthest view. */
const EDGE = { w: 1776, h: 2100 };

export function buildWorld(): World {
  const map = generateMap(hashSeed(SEED));
  const tl = buildTimeline(map);
  const scene = buildGenesisScene(map, PLAIN_DAY);
  scene.chopDone = new Map();
  const snap = snapshotAt(map, tl, 22);
  // The real renderer brings its layers up to date with the day by drawing it,
  // so it draws the whole valley once at noon and then by lamplight.
  const tmp = document.createElement('canvas');
  const B = map.bounds;
  const vw = (B.u1 - B.u0) * 16, vh = (B.v1 - B.v0) * 8;
  tmp.width = vw;
  tmp.height = vh;
  const tctx = tmp.getContext('2d')!;
  const amb = makeAmbient();
  const view = { cx: B.u0 * 16, cy: B.v0 * 8, zoom: 1, vw, vh, dpr: 1 };
  renderGenesis(tctx, scene, amb, { ...snap, t: 13 }, view, 0);
  const dayStructs = new Map([...scene.structs].map(([k, v]) => [k, v.sp]));
  const litSnap = { ...snap, t: 22 };
  const total = map.sites.reduce((a, s) => a + s.buildings.length, 0);
  for (let k = 0; k <= total / 4 + 1; k++) renderGenesis(tctx, scene, amb, litSnap, view, 0);

  const sheets = new Sheets();
  sheets.newPage();

  /* the ground */
  const x0 = -EDGE.w / 2, y0 = -EDGE.h / 2;
  const bare = document.createElement('canvas');
  bare.width = EDGE.w;
  bare.height = EDGE.h;
  const g = bare.getContext('2d', { alpha: false })!;
  g.fillStyle = scene.beyond;
  g.fillRect(0, 0, EDGE.w, EDGE.h);
  const pat = g.createPattern(scene.surround, 'repeat')!;
  pat.setTransform(new DOMMatrix([1, 0, 0, 1, -x0, -y0]));
  g.fillStyle = pat;
  g.fillRect(0, 0, EDGE.w, EDGE.h);
  g.translate(-x0, -y0);
  g.drawImage(scene.layer, scene.lx, scene.ly);
  g.drawImage(scene.roads.c, scene.roads.x, scene.roads.y);
  for (const fd of map.fords ?? []) drawFord(g, map.river, fd.gx, fd.gy, fd.span);
  for (const br of map.bridges) {
    const stage = snap.bridges.get(br.id) ?? 0;
    if (stage) drawBridge(g, map.river, br.gx, br.gy, br.span, stage, br.material);
  }

  /* what stands on it */
  interface Thing { depth: number; x: number; y: number; w: number; h: number; day: number; night: number }
  const things: Thing[] = [];
  const known = new Map<HTMLCanvasElement, number>();
  let trees = 0;
  scene.veg.items.forEach((it, i) => {
    if (!scene.veg.on[i]) return;
    let id = known.get(it.sprite.c);
    if (id === undefined) known.set(it.sprite.c, (id = sheets.sprite(it.sprite)));
    if (it.treeId) trees++;
    things.push({ depth: it.depth, x: Math.round(it.bx), y: Math.round(it.by), w: it.bw, h: it.bh, day: id, night: id });
  });
  const buildings = map.sites.flatMap((s) => s.buildings)
    .filter((b) => (snap.buildings.get(b.id)?.progress ?? 0) > 0.99 && dayStructs.has(b.id))
    .map((b) => ({ b, x: isoX(b.gx, b.gy), y: isoY(b.gx, b.gy), lit: scene.structs.get(b.id)!.sp, dark: dayStructs.get(b.id)! }));
  for (const { x, y, lit, dark } of buildings) {
    things.push({
      depth: y, x: Math.round(x - dark.ox), y: Math.round(y - dark.oy), w: dark.c.width, h: dark.c.height,
      day: sheets.sprite(dark), night: sheets.sprite(lit),
    });
  }

  /* where nobody walks: water, walls and trunks */
  const blocked = new Uint8Array(GW * GH);
  const cellOf = (x: number, y: number): number => {
    const cx = Math.floor((x + (GW * 8) / 2) / 8), cy = Math.floor((y + (GH * 4) / 2) / 4);
    return cx < 0 || cy < 0 || cx >= GW || cy >= GH ? -1 : cy * GW + cx;
  };
  blockWater(scene, blocked, cellOf);
  for (const t of map.trees) {
    if (snap.trees.has(t.id)) continue;
    const c = cellOf(isoX(t.gx, t.gy), isoY(t.gx, t.gy) - 1);
    if (c >= 0) blocked[c] = 1;
  }
  for (const { b, x, y } of buildings) {
    // The footprint is a diamond `w` across standing on the anchor.
    for (let dy = -b.w / 2; dy <= 2; dy += 2) {
      for (let dx = -b.w / 2; dx <= b.w / 2; dx += 4) {
        if (Math.abs(dx) + Math.abs(dy + b.w / 4) * 2 > b.w / 2 + 2) continue;
        const c = cellOf(x + dx, y + dy);
        if (c >= 0) blocked[c] = 1;
      }
    }
  }

  /* ten fires on the field, in the open */
  const fires: World['fires'] = [];
  const all: number[] = [], shine: number[] = [];
  for (let k = 0; k < FIRE_FRAMES; k++) {
    all.push(sheets.painted(64, 72, -32, -56, (c) => drawFire(c, 0, 0, 'large', k * 0.17)));
    shine.push(sheets.painted(64, 72, -32, -56, (c) => drawFire(c, 0, 0, 'large', k * 0.17, 'shine')));
  }
  for (let k = 0; k < FIRES; k++) {
    const a = (k / FIRES) * Math.PI * 2 + 0.3;
    const wantX = FIELD.x + Math.cos(a) * (k % 2 ? 210 : 105), wantY = FIELD.y + Math.sin(a) * (k % 2 ? 260 : 130);
    let best = [wantX, wantY], bestD = 1e9;
    for (let y = -60; y <= 60; y += 4) {
      for (let x = -60; x <= 60; x += 8) {
        const d = x * x + y * y * 4;
        if (d >= bestD) continue;
        let open = true;
        for (let yy = -8; yy <= 8 && open; yy += 4) {
          for (let xx = -16; xx <= 16 && open; xx += 8) {
            const c = cellOf(wantX + x + xx, wantY + y + yy);
            open = c >= 0 && !blocked[c];
          }
        }
        if (open) { bestD = d; best = [wantX + x, wantY + y]; }
      }
    }
    const [x, y] = best.map(Math.round);
    for (let xx = -8; xx <= 8; xx += 8) {
      const c = cellOf(x + xx, y);
      if (c >= 0) blocked[c] = 1;
    }
    fires.push({ x, y, all: all[0], shine: shine[0] });
  }

  /* forty lit windows: two walls of each of the twenty houses nearest the field */
  const near = buildings
    .sort((p, q) => Math.hypot(p.x - FIELD.x, p.y - FIELD.y) - Math.hypot(q.x - FIELD.x, q.y - FIELD.y))
    .slice(0, 20);
  const windows: Light[] = [];
  const panes: World['panes'] = [];
  for (const { b, x, y, lit } of near) {
    windows.push(windowLight(x - b.w * 0.3, y - b.w * 0.1, b.w), windowLight(x + b.w * 0.3, y - b.w * 0.1, b.w));
    panes.push({ x: Math.round(x - lit.ox), y: Math.round(y - lit.oy), id: sheets.sprite(litPanes(lit)) });
  }

  things.sort((p, q) => p.depth - q.depth);
  const n = things.length;
  const ints = (f: (t: Thing) => number) => Int32Array.from(things, f);
  return {
    sheets, bare, x0, y0,
    st: {
      n, day: ints((t) => t.day), night: ints((t) => t.night), depth: Float64Array.from(things, (t) => t.depth),
      x: ints((t) => t.x), y: ints((t) => t.y), w: ints((t) => t.w), h: ints((t) => t.h),
    },
    blocked,
    cx: (FIELD.x + (GW * 8) / 2) * (CU / 8), cy: (FIELD.y + (GH * 4) / 2) * (CU / 4),
    fires, windows, panes,
    counts: { trees, buildings: buildings.length, statics: n },
  };
}

function blockWater(scene: GenesisScene, blocked: Uint8Array, cellOf: (x: number, y: number) => number): void {
  const map = scene.map;
  const toUV = (p: Vec2): [number, number] => [isoX(p[0], p[1]), isoY(p[0], p[1])];
  const river = map.river.map(toUV);
  // As wide as the water is drawn, bank to bank, and not only its middle line.
  const half = map.riverWidth * 38;
  for (let i = 1; i < river.length; i++) {
    const [ax, ay] = river[i - 1], [bx, by] = river[i];
    const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 3);
    for (let k = 0; k <= steps; k++) {
      const x = ax + ((bx - ax) * k) / steps, y = ay + ((by - ay) * k) / steps;
      for (let dy = -half; dy <= half; dy += 2) {
        for (let dx = -half; dx <= half; dx += 4) {
          if (dx * dx + dy * dy * 4 > half * half) continue;
          const c = cellOf(x + dx, y + dy);
          if (c >= 0) blocked[c] = 1;
        }
      }
    }
  }
  // Lakes: any cell whose middle is inside the outline.
  for (const lk of map.lakes) {
    const ring = lk.pts.map(toUV);
    for (let c = 0; c < blocked.length; c++) {
      const x = (c % GW) * 8 + 4 - (GW * 8) / 2, y = Math.floor(c / GW) * 4 + 2 - (GH * 4) / 2;
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) blocked[c] = 1;
    }
  }
  // Bridges and fords open a way across again.
  for (const o of [...map.bridges, ...(map.fords ?? [])]) {
    const [x, y] = toUV([o.gx, o.gy]);
    for (let dy = -28; dy <= 28; dy += 4) {
      for (let dx = -40; dx <= 40; dx += 8) {
        const c = cellOf(x + dx, y + dy);
        if (c >= 0 && Math.abs(dx) + Math.abs(dy) * 1.4 < 44) blocked[c] = 0;
      }
    }
  }
}

/** Every light of frame `k`: torches, fires and windows, in one fixed order. */
export function lightsAt(w: World, t: number, torches: { x: number; y: number }[], out: Light[]): void {
  out.length = 0;
  for (const l of w.windows) out.push(l);
  w.fires.forEach((f, i) => out.push(fireLight(f.x, f.y, 'large', flicker(t, i))));
  torches.forEach((p, i) => out.push(torchLight(p.x, p.y, 1, flicker(t, i + 20))));
}
export type { Ctx, Light };

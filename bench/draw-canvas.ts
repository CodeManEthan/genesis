/**
 * A. Canvas, the way `renderGenesis` draws: a baked land with everything that
 * stands on it, the moving things sorted over it, and the few baked sprites
 * that stand in front of a mover painted back inside the mover's box. The
 * night is `paintNight` itself.
 *
 * What is saved against today: people come from sheets; the ground, roads and
 * buildings are one bake; the lists are flat arrays; and the night is worked
 * out on one cell to two art pixels and laid over the small world buffer, not
 * over the full screen. There is no limit on repairs, so nobody is ever drawn
 * over a tree they stand behind.
 */
import type { Ctx } from '#engine/art.ts';
import { makeNightLayer, paintNight, type Light } from '#engine/light.ts';
import type { Cam, Scene, Way } from './frames.ts';
import type { Sheets } from './sheets.ts';
import type { World } from './world.ts';

const VCELL = 96;

function bakeAll(w: World, night: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w.bare.width;
  c.height = w.bare.height;
  const g = c.getContext('2d', { alpha: false })!;
  g.drawImage(w.bare, 0, 0);
  const f = w.sheets.f, st = w.st, ids = night ? st.night : st.day;
  for (let i = 0; i < st.n; i++) {
    const id = ids[i];
    g.drawImage(w.sheets.pages[f.page[id]], f.x[id], f.y[id], f.w[id], f.h[id], st.x[i] - w.x0, st.y[i] - w.y0, f.w[id], f.h[id]);
  }
  return c;
}

export function makeCanvasWay(w: World): Way {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const frame = document.createElement('canvas');
  const fctx = frame.getContext('2d', { alpha: false })!;
  const baked = { day: bakeAll(w, false), night: bakeAll(w, true) };
  const layer = makeNightLayer();
  const half: Light[] = [];
  let sheets = w.sheets, scale = 1, small = false;

  /* baked sprites by cell, nearest last, for the repair */
  const st = w.st;
  const cols = Math.ceil(w.bare.width / VCELL) + 1, rows = Math.ceil(w.bare.height / VCELL) + 1;
  const grid: number[][] = Array.from({ length: cols * rows }, () => []);
  const col = (x: number) => Math.min(cols - 1, Math.max(0, Math.floor((x - w.x0) / VCELL)));
  const row = (y: number) => Math.min(rows - 1, Math.max(0, Math.floor((y - w.y0) / VCELL)));
  for (let i = 0; i < st.n; i++) {
    for (let r = row(st.y[i]); r <= row(st.y[i] + st.h[i]); r++) {
      for (let c = col(st.x[i]); c <= col(st.x[i] + st.w[i]); c++) grid[r * cols + c].push(i);
    }
  }
  const nx0 = new Int32Array(st.n), ny0 = new Int32Array(st.n), nx1 = new Int32Array(st.n), ny1 = new Int32Array(st.n);
  const asked = new Uint8Array(st.n), owed = new Uint8Array(st.n);
  const need = new Int32Array(st.n), queue: number[] = [];
  let needN = 0;

  /** Ask for every baked sprite in front of `depth` that touches the box. */
  function cover(depth: number, x0: number, y0: number, x1: number, y1: number): void {
    const r1 = row(y1), c0 = col(x0), c1 = col(x1);
    for (let r = row(y0); r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const list = grid[r * cols + c];
        for (let k = list.length - 1; k >= 0; k--) {
          const i = list[k];
          if (st.depth[i] <= depth) break;
          if (st.x[i] >= x1 || st.x[i] + st.w[i] <= x0 || st.y[i] >= y1 || st.y[i] + st.h[i] <= y0) continue;
          if (!asked[i]) {
            asked[i] = 1;
            need[needN++] = i;
            nx0[i] = x0; ny0[i] = y0; nx1[i] = x1; ny1[i] = y1;
            continue;
          }
          if (x0 >= nx0[i] && y0 >= ny0[i] && x1 <= nx1[i] && y1 <= ny1[i]) continue;
          if (x0 < nx0[i]) nx0[i] = x0;
          if (y0 < ny0[i]) ny0[i] = y0;
          if (x1 > nx1[i]) nx1[i] = x1;
          if (y1 > ny1[i]) ny1[i] = y1;
          if (!owed[i]) { owed[i] = 1; queue.push(i); }
        }
      }
    }
  }

  function sprite(g: Ctx, id: number, x: number, y: number, flip: number): void {
    const f = sheets.f, ww = f.w[id], hh = f.h[id];
    if (flip) {
      g.setTransform(-1, 0, 0, 1, 2 * x + ww, 0);
      g.drawImage(sheets.pages[f.page[id]], f.x[id], f.y[id], ww, hh, x, y, ww, hh);
      g.setTransform(1, 0, 0, 1, 0, 0);
    } else g.drawImage(sheets.pages[f.page[id]], f.x[id], f.y[id], ww, hh, x, y, ww, hh);
  }

  function draw(s: Scene, cam: Cam, night: boolean): void {
    const g = small ? ctx : fctx;
    const { bw, bh } = cam, cx = cam.x, cy = cam.y;
    const f = sheets.f, ids = night ? st.night : st.day;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(night ? baked.night : baked.day, cx - w.x0, cy - w.y0, bw, bh, 0, 0, bw, bh);

    for (let i = 0; i < needN; i++) asked[need[i]] = 0;
    needN = 0;
    for (let e = 0; e < s.n; e++) {
      const id = s.id[e];
      cover(s.depth[e], s.bx[e], s.by[e], s.bx[e] + f.w[id], s.by[e] + f.h[id]);
    }
    while (queue.length) {
      const i = queue.pop()!;
      owed[i] = 0;
      const x0 = Math.max(nx0[i], st.x[i]), y0 = Math.max(ny0[i], st.y[i]);
      const x1 = Math.min(nx1[i], st.x[i] + st.w[i]), y1 = Math.min(ny1[i], st.y[i] + st.h[i]);
      if (x1 > x0 && y1 > y0) cover(st.depth[i], x0, y0, x1, y1);
    }
    // Baked sprites are numbered in depth order, so their numbers sort them.
    const fix = need.subarray(0, needN).sort();
    let q = 0;
    const repair = (i: number) => {
      const x0 = Math.max(nx0[i], st.x[i], cx), y0 = Math.max(ny0[i], st.y[i], cy);
      const x1 = Math.min(nx1[i], st.x[i] + st.w[i], cx + bw), y1 = Math.min(ny1[i], st.y[i] + st.h[i], cy + bh);
      if (x1 <= x0 || y1 <= y0) return;
      const id = ids[i];
      g.drawImage(sheets.pages[f.page[id]], f.x[id] + x0 - st.x[i], f.y[id] + y0 - st.y[i], x1 - x0, y1 - y0, x0 - cx, y0 - cy, x1 - x0, y1 - y0);
    };
    for (let k = 0; k < s.n; k++) {
      const e = s.order[k];
      while (q < needN && st.depth[fix[q]] <= s.depth[e]) repair(fix[q++]);
      sprite(g, s.id[e], s.bx[e] - cx, s.by[e] - cy, s.flip[e]);
    }
    while (q < needN) repair(fix[q++]);

    if (night) {
      half.length = 0;
      for (const l of s.lights) half.push({ x: l.x / 2, y: l.y / 2, r: l.r / 2, strength: l.strength, tint: l.tint });
      paintNight(g, layer, { x0: cx / 2, y0: cy / 2, scale: 2, dw: bw, dh: bh }, half, 1);
      for (let k = 0; k < s.sn; k++) sprite(g, s.sid[k], s.sx[k] - cx, s.sy[k] - cy, s.sflip[k]);
    }
    if (small) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(frame, 0, 0, bw, bh, 0, 0, bw * scale, bh * scale);
  }

  return {
    name: 'A',
    canvas,
    draw,
    size(dw, dh, sc, sm) {
      scale = sc;
      small = sm;
      const bw = Math.ceil(dw / sc), bh = Math.ceil(dh / sc);
      canvas.width = sm ? bw : dw;
      canvas.height = sm ? bh : dh;
      frame.width = sm ? 1 : bw;
      frame.height = sm ? 1 : bh;
    },
    crowd(sh) { sheets = sh; },
    finish() {
      // Reading the picture itself back would push it off the chip for good in
      // some browsers, so a throwaway copy of one corner is read. It is big
      // enough to live where the picture lives.
      const c = document.createElement('canvas');
      c.width = c.height = 300;
      const g = c.getContext('2d')!;
      g.drawImage(canvas, 0, 0, 1, 1, 0, 0, 1, 1);
      g.getImageData(0, 0, 1, 1);
    },
    lost: () => (ctx as unknown as { isContextLost?(): boolean }).isContextLost?.() ?? false,
    bytes(pages) {
      const px = (c: HTMLCanvasElement) => c.width * c.height * 4;
      return px(baked.day) + px(baked.night) + px(canvas) + px(frame) + px(layer.map) + px(layer.air) + pages * 2048 * 2048 * 4;
    },
  };
}

/**
 * What is in the picture: one shared recording of the movement, and from it the
 * same sorted list of sprites for every way of drawing. Frame `k` is the same
 * people in the same places whichever way draws it and however late it is.
 */
import type { Light } from '#engine/light.ts';
import * as sim from './sim.ts';
import { isLeader, isTorch, PER_PERSON, POSES, type Crowd, type Sheets } from './sheets.ts';
import { FIRE_FRAMES, lightsAt, type World } from './world.ts';

export const TICKS = 400;
export const WARM = 130;
export const SIM_SEED = 7;

export interface Recording { n: number; x: Int16Array; y: Int16Array; a: Uint8Array; tickMs: number[]; check: number }

/** Run the thinking once and keep what it said. Its times are the first
 * language's own result: only `run` is inside the clock. */
export function* record(w: World, n: number): Generator<number, Recording, void> {
  sim.setGround(w.blocked);
  sim.init(n, SIM_SEED, w.cx, w.cy);
  const r: Recording = {
    n, x: new Int16Array(n * TICKS), y: new Int16Array(n * TICKS), a: new Uint8Array(n * TICKS), tickMs: [], check: 0,
  };
  for (let k = 0; k < WARM; k++) { sim.run(1); if (k % 10 === 9) yield 0; }
  for (let k = 0; k < TICKS; k++) {
    const t0 = performance.now();
    sim.run(1);
    r.tickMs.push(performance.now() - t0);
    r.x.set(sim.outX.subarray(0, n), k * n);
    r.y.set(sim.outY.subarray(0, n), k * n);
    r.a.set(sim.outA.subarray(0, n), k * n);
    if (k % 10 === 9) yield k;
  }
  r.check = sim.check();
  return r;
}

export interface Cam { x: number; y: number; bw: number; bh: number }

/** Everything that moves in one frame, nearest last. */
export class Scene {
  readonly cap = sim.MAXN + 32;
  /** Sorted: `order[0..n)` are places in the arrays below. */
  n = 0;
  key = new Float64Array(this.cap);
  order = new Int32Array(this.cap);
  id = new Int32Array(this.cap);
  bx = new Int32Array(this.cap);
  by = new Int32Array(this.cap);
  depth = new Float64Array(this.cap);
  flip = new Uint8Array(this.cap);
  /** Drawn again over the dark. */
  sn = 0;
  sid = new Int32Array(1024);
  sx = new Int32Array(1024);
  sy = new Int32Array(1024);
  sflip = new Uint8Array(1024);
  lights: Light[] = [];
  people = 0;
  private torches: { x: number; y: number }[] = [];

  build(w: World, sheets: Sheets, crowd: Crowd, rec: Recording, k: number, cam: Cam, night: boolean): void {
    const f = sheets.f, n = rec.n;
    const t = ((k / 3) | 0) % (TICKS - 1), part = (k % 3) / 3;
    const p0 = t * n, p1 = p0 + n;
    const frames = night ? crowd.night : crowd.day;
    const x1 = cam.x + cam.bw, y1 = cam.y + cam.bh;
    let m = 0, sn = 0;
    this.torches.length = 0;
    const halfW = (sim.GW * 8) / 2, halfH = (sim.GH * 4) / 2;
    for (let i = 0; i < n; i++) {
      const ax = rec.x[p0 + i], ay = rec.y[p0 + i];
      const x = Math.round((ax + (rec.x[p1 + i] - ax) * part) / 8) - halfW;
      const y = Math.round((ay + (rec.y[p1 + i] - ay) * part) / 8) - halfH;
      const a = rec.a[p0 + i];
      const pose = a & 127, flip = a >> 7;
      if (night && isTorch(i) && pose !== sim.POSE.down) this.torches.push({ x, y });
      const at = i * PER_PERSON + pose;
      const id = frames[at];
      const wide = f.w[id];
      const bx = flip ? x - f.ox[id] - wide + 1 : x + f.ox[id];
      const by = y + f.oy[id];
      if (bx >= x1 || by >= y1 || bx + wide <= cam.x || by + f.h[id] <= cam.y) continue;
      this.id[m] = id; this.bx[m] = bx; this.by[m] = by; this.flip[m] = flip; this.depth[m] = y + 1;
      this.key[m] = (y + 1 + 4096) * 65536 + m;
      m++;
      if (night && (isTorch(i) || isLeader(i))) {
        const s = frames[at + POSES];
        if (s >= 0) {
          this.sid[sn] = s; this.sx[sn] = flip ? x - f.ox[s] - f.w[s] + 1 : x + f.ox[s]; this.sy[sn] = y + f.oy[s];
          this.sflip[sn++] = flip;
        }
      }
    }
    this.people = m;
    const fk = ((k / 6) | 0);
    for (let i = 0; i < w.fires.length; i++) {
      const o = w.fires[i];
      const step = (fk + i * 3) % FIRE_FRAMES;
      const id = o.all + step, bx = o.x + f.ox[id], by = o.y + f.oy[id];
      if (bx >= x1 || by >= y1 || bx + f.w[id] <= cam.x || by + f.h[id] <= cam.y) continue;
      this.id[m] = id; this.bx[m] = bx; this.by[m] = by; this.flip[m] = 0; this.depth[m] = o.y;
      this.key[m] = (o.y + 4096) * 65536 + m;
      m++;
      if (night) { this.sid[sn] = o.shine + step; this.sx[sn] = bx; this.sy[sn] = by; this.sflip[sn++] = 0; }
    }
    if (night) {
      for (const o of w.panes) {
        this.sid[sn] = o.id; this.sx[sn] = o.x; this.sy[sn] = o.y; this.sflip[sn++] = 0;
      }
      lightsAt(w, k / 60, this.torches, this.lights);
    }
    this.n = m;
    this.sn = sn;
    const keys = this.key.subarray(0, m).sort();
    for (let i = 0; i < m; i++) this.order[i] = keys[i] % 65536;
  }
}

export interface Way {
  readonly name: 'A' | 'B';
  readonly canvas: HTMLCanvasElement;
  /** `small` keeps the canvas at the art's own size and lets the page enlarge it. */
  size(dw: number, dh: number, scale: number, small: boolean): void;
  crowd(sheets: Sheets, pages: number): void;
  draw(s: Scene, cam: Cam, night: boolean): void;
  /** Wait until the last frame is truly painted, chip and all. */
  finish(): void;
  /** Bytes of pictures this way must hold for `pages` sheets. */
  bytes(pages: number): number;
}

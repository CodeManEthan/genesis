/**
 * Sprite sheets: everything that stands in the picture, painted once by the
 * real art functions into big canvases. Both ways of drawing copy from the same
 * sheets, one with `drawImage` and one from a texture made of them.
 */
import { drawPerson, drawPersonShine, type Look, type PersonState } from '#engine/art-people.ts';
import { townLooks } from '#engine/townsfolk.ts';
import type { Ctx, Sprite } from '#engine/art.ts';
import { PER } from './sim.ts';

export const PAGE = 2048;

/** One picture on a sheet. `ox`, `oy` is its corner from the anchor. */
export interface Frames {
  page: number[]; x: number[]; y: number[]; w: number[]; h: number[]; ox: number[]; oy: number[];
}

export class Sheets {
  pages: HTMLCanvasElement[] = [];
  ctxs: Ctx[] = [];
  f: Frames = { page: [], x: [], y: [], w: [], h: [], ox: [], oy: [] };
  private shelves = new Map<number, { page: number; x: number; y: number }>();
  private top = PAGE;

  newPage(): void {
    const c = document.createElement('canvas');
    c.width = c.height = PAGE;
    this.pages.push(c);
    this.ctxs.push(c.getContext('2d')!);
    this.top = 0;
    this.shelves.clear();
  }
  /** Room for a picture; pictures of about one height share a shelf. */
  room(w: number, h: number, ox: number, oy: number): number {
    const tall = Math.ceil((h + 1) / 4) * 4;
    let s = this.shelves.get(tall);
    if (!s || s.x + w + 1 > PAGE) {
      if (this.top + tall > PAGE) this.newPage();
      s = { page: this.pages.length - 1, x: 0, y: this.top };
      this.top += tall;
      this.shelves.set(tall, s);
    }
    const f = this.f;
    f.page.push(s.page); f.x.push(s.x); f.y.push(s.y); f.w.push(w); f.h.push(h); f.ox.push(ox); f.oy.push(oy);
    s.x += w + 1;
    return f.page.length - 1;
  }
  sprite(sp: Sprite): number {
    const id = this.room(sp.c.width, sp.c.height, -sp.ox, -sp.oy);
    this.ctxs[this.f.page[id]].drawImage(sp.c, this.f.x[id], this.f.y[id]);
    return id;
  }
  /** Something the art paints straight into a context, inside a box that holds it. */
  painted(w: number, h: number, ox: number, oy: number, draw: (c: Ctx) => void): number {
    const id = this.room(w, h, ox, oy);
    const c = this.ctxs[this.f.page[id]];
    c.save();
    c.beginPath();
    c.rect(this.f.x[id], this.f.y[id], w, h);
    c.clip();
    c.translate(this.f.x[id] - ox, this.f.y[id] - oy);
    draw(c);
    c.restore();
    return id;
  }
}

/* --------------------------------- people --------------------------------- */

/** People are painted with filled rectangles alone, so a context that only
 * writes them down gives the exact box, and can then be played back into it. */
class Notes {
  fillStyle = '#000';
  globalAlpha = 1;
  private kept: number[] = [];
  col: string[] = []; at: number[] = [];
  x0 = 1e9; y0 = 1e9; x1 = -1e9; y1 = -1e9;
  save(): void { this.kept.push(this.globalAlpha); }
  restore(): void { this.globalAlpha = this.kept.pop() ?? 1; }
  fillRect(x: number, y: number, w: number, h: number): void {
    this.col.push(this.fillStyle);
    this.at.push(x, y, w, h, this.globalAlpha);
    if (x < this.x0) this.x0 = x;
    if (y < this.y0) this.y0 = y;
    if (x + w > this.x1) this.x1 = x + w;
    if (y + h > this.y1) this.y1 = y + h;
  }
}

export const POSES = 13;
/** A person has this many frame numbers: the poses, then the same poses as
 * they shine at night (a torch's flame, a pennant). -1 is nothing to draw. */
export const PER_PERSON = POSES * 2;
export const isTorch = (i: number): boolean => i % PER === 1;
export const isLeader = (i: number): boolean => i % PER === 0;
export const SIDE_COLORS = ['#ffd24a', '#e4574f'] as const;

function stateOf(i: number, look: Look, pose: number, night: boolean): PersonState {
  const squad = Math.floor(i / PER);
  const s: PersonState = { look, faceRight: true, phase: 0 };
  if (isLeader(i)) s.leader = SIDE_COLORS[squad & 1];
  const torch = isTorch(i);
  if (torch) s.torch = night ? 1 : 0;
  const spear = !torch && (squad >> 1) % 2 === 0;
  if (pose < 8) {
    s.moving = true;
    s.phase = (pose + 0.5) / 8;
    if (spear) s.spear = 'up';
  } else if (pose === 8) {
    if (spear) s.spear = 'up';
  } else if (pose === 12) {
    s.act = 'down';
  } else if (torch) {
    // Both hands are taken in the other poses, so the torch only waves.
    s.moving = pose !== 9;
    s.phase = pose / 8;
  } else if (spear) {
    s.spear = 'level';
    s.moving = pose !== 9;
    s.phase = pose === 10 ? 0.25 : 0.6;
  } else {
    s.act = 'chop';
    s.phase = pose === 9 ? 0.3 : pose === 10 ? 0.66 : 0.85;
  }
  return s;
}

export interface Crowd {
  /** `frame[i * PER_PERSON + pose]` by day; add `POSES` for what shines. */
  day: Int32Array;
  night: Int32Array;
  looks: Look[];
  /** Rectangles filled, for the report. */
  rects: number;
}

/** Everybody, a few at a time: yields after each squad. */
export function* paintCrowd(sheets: Sheets, count: number, seed: number): Generator<number, Crowd, void> {
  const day = new Int32Array(count * PER_PERSON).fill(-1);
  const night = new Int32Array(count * PER_PERSON).fill(-1);
  const looks: Look[] = [];
  let rects = 0;
  const put = (draw: (c: Ctx) => void): number => {
    const n = new Notes();
    draw(n as unknown as Ctx);
    if (!n.col.length) return -1;
    rects += n.col.length;
    const id = sheets.room(n.x1 - n.x0, n.y1 - n.y0, n.x0, n.y0);
    const c = sheets.ctxs[sheets.f.page[id]];
    const dx = sheets.f.x[id] - n.x0, dy = sheets.f.y[id] - n.y0;
    for (let k = 0; k < n.col.length; k++) {
      c.fillStyle = n.col[k];
      c.globalAlpha = n.at[k * 5 + 4];
      c.fillRect(n.at[k * 5] + dx, n.at[k * 5 + 1] + dy, n.at[k * 5 + 2], n.at[k * 5 + 3]);
    }
    c.globalAlpha = 1;
    return id;
  };
  for (let i = 0; i < count; i++) {
    // Ten at a time, so that a squad is chosen to be told apart, all grown.
    if (i % PER === 0) looks.push(...townLooks(seed + i, PER, () => 'grown'));
    for (let p = 0; p < POSES; p++) {
      const at = i * PER_PERSON + p;
      const s = stateOf(i, looks[i], p, false);
      day[at] = put((c) => drawPerson(c, 0, 0, s));
      night[at] = day[at];
      if (isTorch(i)) {
        const lit = stateOf(i, looks[i], p, true);
        night[at] = put((c) => drawPerson(c, 0, 0, lit));
        night[at + POSES] = put((c) => drawPersonShine(c, 0, 0, lit));
      } else if (isLeader(i)) night[at + POSES] = put((c) => drawPersonShine(c, 0, 0, s));
    }
    if (i % PER === PER - 1) yield i + 1;
  }
  return { day, night, looks, rects };
}

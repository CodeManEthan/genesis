/* The canvas that draws a `Frame`: the valley by `renderGenesis`, the people and things among its trees, and `paintNight` over all of it.
 * The only file of the game that knows there is a canvas. A picture is drawn once and kept on a big sheet; from then on it is stamped. */
import { PAL, type Ctx } from '../../art.ts';
import { PLAIN_DAY, type Season } from '../../daytype.ts';
import { darkness, makeNightLayer, paintNight, type Light } from '../../light.ts';
import { addRect, buildGenesisSceneSteps, invalidateVeg, keptFrame, makeAmbient, makePools, renderGenesis, type GenesisScene, type KeptBox, type KeptRect, type SceneExtra } from '../../scene.ts';
import { emptySnapshot } from '../../timeline.ts';
import type { GenesisMap, WorldSnapshot } from '../../types.ts';
import type { LandId } from '../types.ts';
import { finishEdge } from './edge.ts';
import { HALF_FROM, STEPS, type Steps } from './settings.ts';
import type { Frame, Pic, Stage, Stamp } from './types.ts';

/* ---- pictures drawn once ---- */
interface Kept { c: HTMLCanvasElement; sx: number; sy: number; w: number; h: number; ox: number; oy: number } // ox, oy: from the foot to its top left corner
interface Page { c: HTMLCanvasElement; g: Ctx; x: number; y: number; row: number; keys: string[] }
const PAGE = 1024; const PAGES = 10;
const canvas = (w: number, h: number): HTMLCanvasElement => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function makePictures() {
  const kept = new Map<string, Kept>(); const pages: Page[] = []; let scratch: Ctx | null = null; let drawn = 0;
  const open = (): Page => {
    if (pages.length >= PAGES) for (const k of pages.shift()!.keys) kept.delete(k); // the oldest sheet goes, and what is still wanted from it is drawn again
    const c = canvas(PAGE, PAGE); const p: Page = { c, g: c.getContext('2d')!, x: 0, y: 0, row: 0, keys: [] }; pages.push(p); return p;
  };
  const place = (k: string, w: number, h: number): { c: HTMLCanvasElement; g: Ctx; sx: number; sy: number } => {
    if (w > PAGE / 2 || h > PAGE / 2) { const c = canvas(w, h); return { c, g: c.getContext('2d')!, sx: 0, sy: 0 }; }
    let p = pages[pages.length - 1] ?? open(); if (p.x + w > PAGE) { p.x = 0; p.y += p.row; p.row = 0; } if (p.y + h > PAGE) p = open();
    const at = { c: p.c, g: p.g, sx: p.x, sy: p.y }; p.x += w + 1; p.row = Math.max(p.row, h + 1); p.keys.push(k); return at;
  };
  /** The picture without its empty margins, looking the other way if `flip`. */
  function get(pic: Pic, flip?: 1): Kept {
    const k = flip ? pic.key + '<' : pic.key; const had = kept.get(k); if (had) return had; drawn++;
    if (!scratch || scratch.canvas.width < pic.w || scratch.canvas.height < pic.h) scratch = canvas(Math.max(256, pic.w), Math.max(256, pic.h)).getContext('2d', { willReadFrequently: true })!;
    const s = scratch; s.setTransform(1, 0, 0, 1, 0, 0); s.globalAlpha = 1; s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, s.canvas.width, s.canvas.height); s.imageSmoothingEnabled = false;
    if (flip) s.setTransform(-1, 0, 0, 1, pic.w, 0); pic.draw(s, pic.ax, pic.ay); s.setTransform(1, 0, 0, 1, 0, 0);
    const d = new Uint32Array(s.getImageData(0, 0, pic.w, pic.h).data.buffer); let x0 = pic.w, y0 = pic.h, x1 = -1, y1 = -1;
    for (let y = 0, i = 0; y < pic.h; y++) for (let x = 0; x < pic.w; x++, i++) if (d[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
    const w = Math.max(1, x1 - x0 + 1), h = Math.max(1, y1 - y0 + 1); if (x1 < 0) x0 = y0 = 0; const ax = flip ? pic.w - 1 - pic.ax : pic.ax;
    const at = place(k, w, h); at.g.drawImage(s.canvas, x0, y0, w, h, at.sx, at.sy, w, h); const r = { c: at.c, sx: at.sx, sy: at.sy, w, h, ox: x0 - ax, oy: y0 - pic.ay }; kept.set(k, r); return r;
  }
  const stamp = (c: Ctx, k: Kept, x: number, y: number, fade?: number): void => { if (fade !== undefined) c.globalAlpha = fade; c.drawImage(k.c, k.sx, k.sy, k.w, k.h, x + k.ox, y + k.oy, k.w, k.h); if (fade !== undefined) c.globalAlpha = 1; };
  return { get, stamp, count: () => ({ kept: kept.size, drawn, pages: pages.length }) };
}
export type Pictures = ReturnType<typeof makePictures>;

/* ---- seeing through what grows before somebody ---- */
const BODY = { w: 7, h: 30, foot: 3 } as const, FIGHT = { w: 26, h: 34, foot: 1 } as const; const HIDES = 36; const FADE_STEPS = 5, FADE_MS = 200, LEFT = 0.2; // the part of somebody that has to be seen, how many of its pixels may be covered, and how it fades: in few steps, or every frame would be another picture
const solid = new WeakMap<HTMLCanvasElement, Uint8Array>();
/** Which pixels of a sprite cover what is behind it: read once. */
function solidOf(c: HTMLCanvasElement): Uint8Array {
  let m = solid.get(c); if (!m) { const g = canvas(c.width, c.height).getContext('2d', { willReadFrequently: true })!; g.drawImage(c, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; m = new Uint8Array(c.width * c.height); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 140 ? 1 : 0; solid.set(c, m); } return m;
}
function seeing() {
  const how = new Map<number, number>(); const out = new Map<number, number>(); let last = -1;
  /** Slots of the layer that are part clear in this frame, and how much of each is left. */
  return (s: GenesisScene, f: Frame): ReadonlyMap<number, number> => {
    const dt = last < 0 ? 0 : Math.max(0, Math.min(0.1, f.clock - last)); last = f.clock; const before = new Set<number>(); const l = s.veg.items;
    for (const { x, y, more } of f.see ?? []) { const box = more ? FIGHT : BODY;
      let a = 0, z = l.length; while (a < z) { const m = (a + z) >> 1; if (l[m].depth <= y) a = m + 1; else z = m; } const x0 = x - box.w, x1 = x + box.w, y0 = y - box.h, y1 = y - box.foot;
      for (let i = a; i < l.length && l[i].depth < y + 110; i++) {
        const it = l[i]; const bx = Math.round(it.bx), by = Math.round(it.by); if (bx >= x1 || by >= y1 || bx + it.bw <= x0 || by + it.bh <= y0 || (!s.veg.on[i] && !s.faded?.has(i))) continue; const m = solidOf(it.sprite.c); let n = 0;
        for (let q = Math.max(y0, by); q < Math.min(y1, by + it.bh); q++) for (let p = Math.max(x0, bx); p < Math.min(x1, bx + it.bw); p++) n += m[(q - by) * it.bw + p - bx]; if (n >= HIDES) before.add(i);
      }
    }
    const go = (dt * 1000) / FADE_MS; for (const i of before) how.set(i, Math.min(1, (how.get(i) ?? 0) + go)); for (const [i, k] of how) if (!before.has(i)) { if (k <= go) how.delete(i); else how.set(i, k - go); }
    out.clear(); for (const [i, k] of how) { const n = Math.round(k * FADE_STEPS); if (n) out.set(i, 1 - ((1 - LEFT) * n) / FADE_STEPS); } return out;
  };
}

/* ---- the valley's own picture ---- */
interface Ground { clear: ReturnType<typeof seeing>; id: LandId; season: Season; map: GenesisMap; scene: GenesisScene; snap: WorldSnapshot; ids: Map<number, string>; felled: number }
/** Nobody lives in it but the people of the game: no passers-by, no smoke, no wild animals of the homepage. */
const quiet = (s: GenesisScene): GenesisScene => { s.pan = null; s.strike = null; s.fire = null; s.untamed = true; return s; };

/** The valley and then its edges, in slices short enough to be made between two frames. */
function* valley(map: GenesisMap, season: Season): Generator<void, GenesisScene, void> { const s = yield* buildGenesisSceneSteps(map, { ...PLAIN_DAY, season }); yield; yield* finishEdge(s, season, (w, h) => canvas(w, h).getContext('2d')!, s.layer.getContext('2d')!); return s; }

/** For the sheet: a stretch of the edge, from the last of the land on the left out into the mist. */
export const edgePic = (season: Season): Pic => ({ key: `edge|${season}`, w: 900, h: 200, ax: 450, ay: 100, draw: (c, x, y) => {
  const g = canvas(200, 200).getContext('2d')!; g.fillStyle = PAL.biome.forest; g.fillRect(0, 0, 200, 200); const s = { x0: -4000, x1: -470, y0: -4000, y1: 4000, lx: -8000, ly: -8000, layer: g.canvas, pools: makePools(season), map: { river: [], riverWidth: 1 }, rim: undefined, beyond: '' } as unknown as GenesisScene;
  for (const _ of finishEdge(s, season, (w, h) => canvas(w, h).getContext('2d')!, g, { x: 450, y: 100, k: 1 })) void _; c.drawImage(s.rim!.c, x - 450, y - 100);
} });

export interface CanvasStage extends Stage {
  ready(): boolean; // there is a valley to draw
  spent: { land: number; light: number; stretch: number }; // milliseconds of the last frame; people among the trees count with the land
  honest: boolean; // for measuring: reads one pixel back after each piece, so that a piece is really done when the clock is read
  oldNight: boolean; // for measuring: the homepage's own night and lamplight, instead of `paintNight`
  pictures: Pictures;
  clear(): number; // for checks: how many trees are part clear now
}
export function canvasStage(el: HTMLCanvasElement, steps: Steps = STEPS): CanvasStage {
  const ctx = el.getContext('2d', { alpha: false })!; const pictures = makePictures(); const night = makeNightLayer(); const kept = keptFrame(); let lit = new Map<string, KeptBox>(); let seenAs = ''; const amb = makeAmbient(1);
  let vw = 1, vh = 1, dpr = 1; let ground: Ground | null = null; let small: Ctx | null = null;
  let next: { id: LandId; season: Season; map: GenesisMap; steps: Generator<void, GenesisScene, void> } | null = null; let felled: readonly number[] = [];
  const spent = { land: 0, light: 0, stretch: 0 };
  const cut = (g: Ground): void => {
    if (g.felled === felled.length) return; kept.good = false; if (g.felled > felled.length) { g.snap = emptySnapshot(g.map); g.snap.t = 12; invalidateVeg(g.scene); }
    for (const n of felled) { const id = g.ids.get(n); if (id) g.snap.trees.set(id, 'stump'); } g.felled = felled.length;
  };
  /** A new valley or a new season is made a slice at a time, while the old one is still on the screen. */
  const build = (ms: number): void => {
    if (!next) return; const till = performance.now() + ms; let r = next.steps.next(); while (!r.done && performance.now() < till) r = next.steps.next(); if (!r.done) return;
    const { id, season, map } = next; const snap = emptySnapshot(map); snap.t = 12; ground = { clear: seeing(), id, season, map, scene: quiet(r.value), snap, ids: new Map(map.trees.map((t) => [Number(t.id.slice(2)), t.id])), felled: 0 }; next = null; kept.good = false; cut(ground);
  };
  const extra = (s: Stamp, twin = 0): SceneExtra => {
    const k = pictures.get(s.pic, s.flip); const x = Math.round(s.x), y = Math.round(s.y); const foot = Math.round(s.foot ?? s.y); const down = y - foot;
    return { gx: x / 32 + foot / 16, gy: foot / 16 - x / 32, box: [k.ox, down + k.oy, k.w, k.h], draw: (c, px, py) => pictures.stamp(c, k, px, py + down, s.fade), still: nameOf(s) + '+'.repeat(twin) };
  };
  const nameOf = (s: Stamp): string => `${s.pic.key}${s.flip ? '<' : ''}${s.fade === undefined ? '' : `~${s.fade}`}`;
  /** The nearer in front; two on one line always the same way round, or they would change places as people walk. */
  const order = (a: Stamp, b: Stamp): number => Math.round(a.foot ?? a.y) - Math.round(b.foot ?? b.y) || a.x - b.x || (a.pic.key < b.pic.key ? -1 : a.pic.key > b.pic.key ? 1 : 0);
  /** Two that look alike on one spot, such as two heaps, each count: their shadows lie over each other. In order they are neighbours. */
  const extras = (l: Stamp[]): SceneExtra[] => { let n = 0; return l.sort(order).map((s, i) => { const b = l[i - 1]; n = b && b.x === s.x && b.y === s.y && b.pic.key === s.pic.key ? n + 1 : 0; return extra(s, n); }); };
  const named = (s: Stamp): [string, KeptBox] => { const k = pictures.get(s.pic, s.flip); const x = Math.round(s.x) + k.ox, y = Math.round(s.y) + k.oy; return [`${nameOf(s)}|${x}|${y}`, [x, y, k.w, k.h]]; };
  /** What a light reaches, on the ground and in the air. */
  const pool = (l: Light): KeptBox => { const h = l.r * Math.max(l.squash ?? 1, 0.6) + 8; return [l.x - l.r - 4, l.y - h, l.r * 2 + 8, h * 2]; };
  /** Which parts of the finished picture are another than in the frame before: where the land was painted again, where a light or a flame changed. All of it when the view or the dark did. */
  function changed(f: Frame, as: string, o: { x0: number; y0: number; dw: number; dh: number }, k: number): KeptRect[] {
    const now = new Map<string, KeptBox>(f.shine.map(named)); if (f.dark > 0.002) for (const l of f.lights) now.set(`${l.x} ${l.y} ${l.r} ${l.squash} ${l.strength} ${l.tint}`, pool(l)); const was = lit; lit = now; const all: KeptRect[] = [[0, 0, o.dw, o.dh]]; const same = as === seenAs; seenAs = as; if (!same || !kept.parts || k % 1) return all;
    const l: KeptRect[] = []; const add = (x0: number, y0: number, x1: number, y1: number): void => { const r: KeptRect = [Math.max(0, x0) * k, Math.max(0, y0) * k, Math.min(o.dw, x1 * k), Math.min(o.dh, y1 * k)]; if (r[2] > r[0] && r[3] > r[1]) addRect(l, r); };
    for (const r of kept.parts) add(...r); const box = ([x, y, w, h]: KeptBox): void => add(Math.floor(x) - o.x0, Math.floor(y) - o.y0, Math.ceil(x + w) - o.x0, Math.ceil(y + h) - o.y0); for (const [n, b] of now) if (!was.has(n)) box(b); for (const [n, b] of was) if (!now.has(n)) box(b); return l;
  }
  const done = (c: Ctx): void => { if (stage.honest) c.getImageData(0, 0, 1, 1); };
  const stage: CanvasStage = {
    spent, pictures, clear: () => ground?.scene.faded?.size ?? 0, honest: false, oldNight: false, ready: () => !!ground,
    size(w, h, d) {
      vw = w; vh = h; dpr = d; const dw = Math.max(1, Math.round(vw * dpr)), dh = Math.max(1, Math.round(vh * dpr));
      if (el.width !== dw || el.height !== dh) { seenAs = ''; el.width = dw; el.height = dh; if (!ground) { ctx.fillStyle = PAL.biome.forest; ctx.fillRect(0, 0, dw, dh); } } // not black while the first picture is made
    },
    land(id, map, gone, season = 'summer') {
      felled = gone; if (ground?.map === map && ground.season === season) { cut(ground); return; }
      if (next?.map === map && next.season === season) return; if (ground && ground.map !== map) ground = null; // another land: nothing of the old one stays
      next = { id, season, map, steps: valley(map, season) };
    },
    show(f) {
      build(ground ? 4 : 24); if (!ground || ground.id !== f.land) return;
      const t0 = performance.now(); const dw = el.width, dh = el.height; const scale = f.cam.zoom * dpr;
      // Made at the size of the art and stretched once. Below one pixel to a pixel there is nothing to save, but the shrinking may then be a smooth one.
      const tiny = (steps.small && scale !== 1) || scale < 1; const z = tiny ? 1 : f.cam.zoom; const bw = tiny ? Math.ceil(dw / scale) : vw, bh = tiny ? Math.ceil(dh / scale) : vh; let g = ctx;
      if (tiny) { small ??= canvas(1, 1).getContext('2d', { alpha: false })!; if (small.canvas.width !== bw || small.canvas.height !== bh) { small.canvas.width = bw; small.canvas.height = bh; } g = small; }
      const cx = Math.round(f.cam.cx), cy = Math.round(f.cam.cy);
      const flat = (c: Ctx): void => { for (const s of f.flat) pictures.stamp(c, pictures.get(s.pic, s.flip), Math.round(s.x), Math.round(s.y), s.fade); };
      if (stage.oldNight) { seenAs = ''; ground.snap.t = f.hour; const b = f.cam; ctx.setTransform(1, 0, 0, 1, 0, 0); renderGenesis(ctx, ground.scene, amb, ground.snap, { cx, cy, zoom: b.zoom, vw, vh, dpr }, f.clock, null, [...f.standing.map((s) => extra(s)), ...f.lights.map((l): SceneExtra => ({ gx: l.x / 32 + l.y / 16, gy: l.y / 16 - l.x / 32, box: [0, 0, 1, 1], draw: () => {}, glow: l.r / 2 }))], flat); done(ctx); ground.snap.t = 12; spent.land = performance.now() - t0; spent.light = spent.stretch = 0; return; }
      const faint = ground.clear(ground.scene, f); const view = { cx, cy, zoom: z, vw: bw, vh: bh, dpr: tiny ? 1 : dpr }; const standing = extras(f.standing); const k = tiny ? 1 : scale;
      const over = { x0: cx, y0: cy, scale: k, dw: tiny ? bw : dw, dh: tiny ? bh : dh, cell: steps.half && (bw * bh) / (tiny ? 1 : (scale / dpr) ** 2) > HALF_FROM ? 2 : 1 }; const shine = (c: Ctx): void => { for (const s of f.shine) pictures.stamp(c, pictures.get(s.pic, s.flip), Math.round(s.x), Math.round(s.y), s.fade); };
      if (!steps.keep) { renderGenesis(g, ground.scene, amb, ground.snap, view, f.clock, null, standing, flat, null, faint); done(g); } else { kept.flat.clear(); for (const s of f.flat) { const [n, b] = named(s); kept.flat.set(n, b); } renderGenesis(g, ground.scene, amb, ground.snap, view, f.clock, null, standing, flat, kept, faint); done(ground.scene.frame.getContext('2d')!); }
      const t1 = performance.now();
      if (!steps.keep) paintNight(g, night, over, f.lights, f.dark, shine); else { const from = ground.scene.frame; paintNight(g, night, { ...over, parts: changed(f, `${cx} ${cy} ${over.dw} ${over.dh} ${k} ${darkness(f.dark)} ${Math.min(1, f.dark * 1.6)}`, over, k), under: (c, [x0, y0, x1, y1]) => { c.imageSmoothingEnabled = false; c.drawImage(from, x0 / k, y0 / k, (x1 - x0) / k, (y1 - y0) / k, x0, y0, x1 - x0, y1 - y0); } }, f.lights, f.dark, shine); } done(g);
      const t2 = performance.now();
      if (tiny) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = scale < 1; ctx.imageSmoothingQuality = 'medium'; ctx.drawImage(small!.canvas, 0, 0, bw, bh, 0, 0, bw * scale, bh * scale); done(ctx); }
      spent.land = t1 - t0; spent.light = t2 - t1; spent.stretch = performance.now() - t2;
    },
    close() { ground = null; next = null; small = null; el.width = el.height = 1; },
  };
  return stage;
}

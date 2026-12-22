/**
 * The page: one button that goes through everything by itself, one screen of
 * results at the end, and a free look. `?run=1` starts it without a finger and
 * leaves the results on `window.result`.
 *
 * Two clocks for every case, because one alone would mislead:
 *
 *   paced   as a game runs, one frame each time the screen asks. The time
 *           between frames, the frames missed, and the script's own share.
 *   full    frames drawn back to back, each waited for until it is really
 *           painted. This sees past the screen's own pace, and is the only one
 *           that counts the chip's work for canvas.
 */
import { makeCanvasWay } from './draw-canvas.ts';
import { makeWebglWay } from './draw-webgl.ts';
import { record, Scene, SIM_SEED, TICKS, WARM, type Cam, type Recording, type Way } from './frames.ts';
import { paintCrowd, PER_PERSON, type Crowd } from './sheets.ts';
import * as sim from './sim.ts';
import { buildWorld, FIELD, type World } from './world.ts';

declare const WASM: string;
declare const WORKER: string;

const NS = [100, 250, 500, 1000, 2000] as const;
const ZOOMS = ['close', 'middle', 'far'] as const;
type Zoom = (typeof ZOOMS)[number];
type WayName = 'A' | 'B';

interface CaseResult {
  way: WayName; n: number; night: boolean; zoom: Zoom; small: boolean;
  scale: number; shown: number; lights: number;
  frames: number; mid: number; worst: number; missed: number; longest: number; js: number; jsWorst: number;
  full: number; fullWorst: number; chip: number | null; heapMB: number | null; picturesMB: number;
  stopped: string;
}
interface Think {
  n: number; ts: number; tsWorst: number; wasm: number | null; wasmWorst: number | null; same: boolean | null;
  copy: number | null; worker: number | null; trip: number | null; take: number | null; check: number;
}
interface Heat { way: WayName; at: number; mid: number; worst: number; missed: number; js: number; think: number }
interface Result {
  done: boolean; stopped: boolean; device: Record<string, string | number | null>; setup: Record<string, number>;
  cases: CaseResult[]; think: Think[]; heat: Heat[]; heatFull: { way: WayName; cool: number | null; before: number; after: number }[]; notes: string[];
}

const $ = (id: string) => document.getElementById(id)!;
const Q = new URLSearchParams(location.search);
const sorted = (a: number[]) => [...a].sort((p, q) => p - q);
const at = (a: number[], k: number) => (a.length ? sorted(a)[Math.min(a.length - 1, Math.floor(a.length * k))] : 0);
const median = (a: number[]) => at(a, 0.5);
const worstTenth = (a: number[]) => at(a, 0.9);
const mean = (a: number[]) => (a.length ? a.reduce((p, q) => p + q, 0) / a.length : 0);
const round = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
const nextFrame = () => new Promise<number>((r) => requestAnimationFrame(r));
const breathe = () => new Promise<void>((r) => setTimeout(r, 0));
const heap = (): number | null => {
  const m = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
  return m ? round(m.usedJSHeapSize / 1048576, 1) : null;
};

let world: World;
let crowd: Crowd;
let ways: Partial<Record<WayName, Way>> = {};
let gl: ReturnType<typeof makeWebglWay> | null = null;
const recs = new Map<number, Recording>();
const pagesFor = new Map<number, number>();
const scene = new Scene();
let halt = false;
/** The page was out of sight: whatever was being timed is worth nothing. */
let hidden = false;
document.addEventListener('visibilitychange', () => { if (document.hidden) hidden = true; });
const seen = async () => { while (document.hidden && !halt) await new Promise((r) => setTimeout(r, 200)); };
const result: Result = { done: false, stopped: false, device: {}, setup: {}, cases: [], think: [], heat: [], heatFull: [], notes: [] };
const note = (s: string) => { if (!result.notes.includes(s)) result.notes.push(s); };

const say = (s: string, part?: number) => {
  $('say').textContent = s;
  if (part !== undefined) $('bar').style.width = `${Math.round(part * 100)}%`;
};

/** Drive a generator without ever holding the page for longer than a blink. */
async function slowly<T>(g: Generator<number, T, void>, tell?: (k: number) => void): Promise<T> {
  for (;;) {
    const t0 = performance.now();
    while (performance.now() - t0 < 24) {
      const r = g.next();
      if (r.done) return r.value;
      tell?.(r.value);
    }
    await breathe();
  }
}

/* ---------------------------------- setup --------------------------------- */

const screenSize = () => {
  const dpr = window.devicePixelRatio || 1;
  return { dpr, dw: Math.round(innerWidth * dpr), dh: Math.round(innerHeight * dpr) };
};
/** Whole dots to an art pixel: near enough the same piece of land on any screen. */
function scaleOf(z: Zoom): number {
  const { dw } = screenSize();
  const across = innerWidth < 600 ? { close: 195, middle: 300, far: 585 } : { close: 427, middle: 640, far: 1280 };
  return Math.max(1, Math.round(dw / across[z] - (z === 'far' ? 0.2 : 0)));
}

let ready: Promise<void> | null = null;
const prepare = () => (ready ??= (async () => {
  const mark = async (name: string, f: () => unknown) => {
    const t0 = performance.now();
    await f();
    result.setup[name] = round(performance.now() - t0, 0);
  };
  say('Building the valley', 0);
  await nextFrame();
  await mark('valleyMs', () => { world = buildWorld(); });
  await breathe();
  await mark('canvasBakeMs', () => { ways.A = makeCanvasWay(world); });
  await breathe();
  try {
    await mark('webglSetupMs', () => { gl = makeWebglWay(world); ways.B = gl; });
  } catch (e) { note(`B cannot run: ${(e as Error).message}`); }
  let max = Number(Q.get('max') ?? sim.MAXN);
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  if (mem && mem <= 3 && max > 1000) { max = 1000; note('Little memory here: 2,000 people were left out'); }
  await mark('peopleMs', async () => {
    crowd = await slowly(paintCrowd(world.sheets, max, 4001), (i) => { if (i % 50 === 0) say(`Painting person ${i} of ${max}`, (i / max) * 0.05); });
  });
  const f = world.sheets.f;
  let page = 0;
  for (let i = 0; i < max; i++) {
    for (let p = 0; p < PER_PERSON; p++) {
      for (const id of [crowd.day[i * PER_PERSON + p], crowd.night[i * PER_PERSON + p]]) if (id >= 0 && f.page[id] > page) page = f.page[id];
    }
    if (NS.includes((i + 1) as 100)) pagesFor.set(i + 1, page + 1);
  }
  result.setup.sheets = world.sheets.pages.length;
  result.setup.statics = world.counts.statics;
  result.setup.trees = world.counts.trees;
  result.setup.buildings = world.counts.buildings;
  result.setup.differentLooks = new Set(crowd.looks.map((l) => JSON.stringify(l))).size;
  await device();
  for (const w of Object.values(ways)) $('stage').append(w!.canvas);
  // What the waiting itself costs when nothing new was drawn.
  for (const name of ['A', 'B'] as const) {
    if (!ways[name]) continue;
    show(name, 'middle', false, NS.find((n) => pagesFor.has(n))!);
    ways[name]!.finish();
    const ms: number[] = [];
    for (let k = 0; k < 9; k++) { await nextFrame(); const t0 = performance.now(); ways[name]!.finish(); ms.push(performance.now() - t0); }
    result.setup[`waitCost${name}`] = round(median(ms));
  }
})());

/** After the browser has taken the picture away: a new canvas and a new start. */
function rebuild(way: WayName): boolean {
  const old = ways[way];
  try {
    old?.canvas.remove();
    if (way === 'A') ways.A = makeCanvasWay(world);
    else ways.B = gl = makeWebglWay(world);
    $('stage').append(ways[way]!.canvas);
    return !ways[way]!.lost();
  } catch { delete ways[way]; return false; }
}

async function device(): Promise<void> {
  const d = result.device;
  const { dpr, dw, dh } = screenSize();
  d.screen = `${dw}x${dh}`;
  d.css = `${innerWidth}x${innerHeight}`;
  d.dpr = round(dpr, 3);
  d.chip = gl?.gpu ?? 'unknown';
  d.browser = navigator.userAgent;
  d.version = /Chrome\/([\d.]+)/.exec(navigator.userAgent)?.[1] ?? 'unknown';
  try {
    const u = (navigator as unknown as { userAgentData?: { getHighEntropyValues(k: string[]): Promise<Record<string, unknown>> } }).userAgentData;
    const v = await u?.getHighEntropyValues(['model', 'platformVersion', 'fullVersionList']);
    if (v) {
      d.model = String(v.model || '');
      d.system = String(v.platformVersion || '');
      const list = v.fullVersionList as { brand: string; version: string }[] | undefined;
      d.version = list?.find((b) => /WebView|Chrome|Chromium/.test(b.brand))?.version ?? d.version;
    }
  } catch { /* the plain version is enough */ }
  d.inWebView = /; wv\)/.test(navigator.userAgent) ? 'yes' : 'no';
  d.cores = navigator.hardwareConcurrency ?? null;
  d.memoryGB = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? null;
  d.webgpu = 'gpu' in navigator ? 'offered' : 'not offered';
  try {
    if ('gpu' in navigator) {
      const a = await Promise.race([(navigator as unknown as { gpu: { requestAdapter(): Promise<unknown> } }).gpu.requestAdapter(), new Promise((r) => setTimeout(() => r(null), 1500))]);
      d.webgpu = a ? 'works' : 'offered, no adapter';
    }
  } catch { d.webgpu = 'offered, refused'; }
  // How often this screen asks for a frame when nothing is drawn.
  const gaps: number[] = [];
  let last = await nextFrame();
  for (let i = 0; i < 40; i++) { const t = await nextFrame(); gaps.push(t - last); last = t; }
  d.screenHz = Math.round(1000 / median(gaps));
}

async function recording(n: number): Promise<Recording> {
  let r = recs.get(n);
  if (!r) recs.set(n, (r = await slowly(record(world, n))));
  return r;
}

/* --------------------------------- thinking -------------------------------- */

interface Wasm {
  memory: WebAssembly.Memory; ground(): number; out_x(): number; out_y(): number; out_a(): number;
  init(n: number, seed: number, cx: number, cy: number): void; run(t: number): void; check(): number;
}
let wasm: Wasm | null = null;
async function loadWasm(): Promise<void> {
  if (wasm || !WASM) return;
  try {
    const bytes = Uint8Array.from(atob(WASM), (c) => c.charCodeAt(0));
    wasm = (await WebAssembly.instantiate(bytes)).instance.exports as unknown as Wasm;
  } catch (e) { note(`WebAssembly refused: ${(e as Error).message}`); }
}
let worker: Worker | null | undefined;
function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' })));
    worker.onerror = () => { note('The worker failed'); worker = null; };
  } catch { note('No worker from inside one file here'); worker = null; }
  return worker;
}
/** One message there and back, or null when it takes longer than `ms`. */
function ask<T>(w: Worker, m: unknown, move: Transferable[] = [], ms = 4000): Promise<{ data: T; at: number; work: number } | null> {
  return new Promise((done) => {
    const t = setTimeout(() => { w.onmessage = null; done(null); }, ms);
    w.onmessage = (e) => {
      const t0 = performance.now();
      clearTimeout(t);
      const d = e.data;
      if (d.buf) take(d.buf);
      done({ data: d, at: t0, work: performance.now() - t0 });
    };
    w.postMessage(m, move);
  });
}
const gotX = new Int16Array(sim.MAXN), gotY = new Int16Array(sim.MAXN), gotA = new Uint8Array(sim.MAXN);
let takeN = 0;
function take(buf: ArrayBuffer): void {
  gotX.set(new Int16Array(buf, 0, takeN));
  gotY.set(new Int16Array(buf, takeN * 2, takeN));
  gotA.set(new Uint8Array(buf, takeN * 4, takeN));
}
async function startWorker(w: Worker, n: number): Promise<boolean> {
  takeN = n;
  return !!(await ask(w, { ground: world.blocked, n, seed: SIM_SEED, cx: world.cx, cy: world.cy }));
}

async function think(n: number): Promise<Think> {
  // Timed afresh every time, over the same ticks as the other two.
  sim.setGround(world.blocked);
  sim.init(n, SIM_SEED, world.cx, world.cy);
  for (let k = 0; k < WARM; k++) { sim.run(1); if (k % 20 === 19) await breathe(); }
  const own: number[] = [];
  for (let k = 0; k < TICKS; k++) {
    const t0 = performance.now();
    sim.run(1);
    own.push(performance.now() - t0);
    if (k % 20 === 19) await breathe();
  }
  const check = sim.check();
  const t: Think = {
    n, ts: mean(own), tsWorst: worstTenth(own), wasm: null, wasmWorst: null, same: null,
    copy: null, worker: null, trip: null, take: null, check,
  };
  await loadWasm();
  if (wasm) {
    new Uint8Array(wasm.memory.buffer, wasm.ground(), sim.CELLS).set(world.blocked);
    wasm.init(n, SIM_SEED, world.cx, world.cy);
    for (let k = 0; k < WARM; k++) { wasm.run(1); if (k % 20 === 19) await breathe(); }
    const ms: number[] = [];
    for (let k = 0; k < TICKS; k++) {
      const t0 = performance.now();
      wasm.run(1);
      ms.push(performance.now() - t0);
      if (k % 20 === 19) await breathe();
    }
    t.wasm = mean(ms);
    t.wasmWorst = worstTenth(ms);
    t.same = wasm.check() >>> 0 === check;
    if (!t.same) note(`The two languages do not agree at ${n}`);
    const X = new Int16Array(wasm.memory.buffer, wasm.out_x(), n), Y = new Int16Array(wasm.memory.buffer, wasm.out_y(), n);
    const A = new Uint8Array(wasm.memory.buffer, wasm.out_a(), n);
    const t0 = performance.now();
    for (let k = 0; k < 2000; k++) { gotX.set(X); gotY.set(Y); gotA.set(A); }
    t.copy = (performance.now() - t0) / 2000;
  }
  const w = getWorker();
  if (w && (await startWorker(w, n))) {
    let buf = new ArrayBuffer(n * 5);
    // Up to the same moment of the fight as the others were timed from.
    const warm = await ask<{ buf: ArrayBuffer }>(w, { buf, ticks: WARM }, [buf], 8000);
    if (warm) {
      buf = warm.data.buf;
      const work: number[] = [], trip: number[] = [], got: number[] = [];
      for (let k = 0; k < TICKS; k++) {
        const t0 = performance.now();
        const r = await ask<{ buf: ArrayBuffer; ms: number; check: number }>(w, { buf, ticks: 1, check: k === TICKS - 1 }, [buf]);
        if (!r) break;
        buf = r.data.buf;
        work.push(r.data.ms);
        trip.push(r.at - t0 - r.data.ms);
        got.push(r.work);
        if (k === TICKS - 1 && r.data.check !== check) note(`The worker does not agree at ${n}`);
      }
      t.worker = mean(work);
      t.trip = median(trip);
      t.take = mean(got);
    }
  }
  for (const k of Object.keys(t) as (keyof Think)[]) if (typeof t[k] === 'number') (t[k] as number) = round(t[k] as number, 4);
  return t;
}

/* ---------------------------------- cases --------------------------------- */

function show(way: WayName, zoom: Zoom, small: boolean, n: number): number {
  const { dw, dh, dpr } = screenSize();
  const w = ways[way]!, scale = scaleOf(zoom);
  // The other one lets go of its picture, so that only one is ever held.
  for (const o of Object.values(ways)) if (o !== w) o!.canvas.style.display = 'none';
  w.crowd(world.sheets, pagesFor.get(n)!);
  w.size(dw, dh, scale, small);
  const c = w.canvas.style;
  c.display = 'block';
  c.width = `${small ? (w.canvas.width * scale) / dpr : dw / dpr}px`;
  c.height = `${small ? (w.canvas.height * scale) / dpr : dh / dpr}px`;
  c.imageRendering = small ? 'pixelated' : 'auto';
  return scale;
}
const pan = { x: 0, y: 0 };
function camera(scale: number, k: number): Cam {
  const { dw, dh } = screenSize();
  const bw = Math.ceil(dw / scale), bh = Math.ceil(dh / scale);
  // A slow drift, so that the ground is never the same picture twice.
  const x = Math.round(FIELD.x + pan.x + Math.sin(k / 90) * 24 - bw / 2), y = Math.round(FIELD.y + pan.y + Math.cos(k / 120) * 16 - bh / 2);
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  return {
    x: clamp(x, world.x0, world.x0 + world.bare.width - bw), y: clamp(y, world.y0, world.y0 + world.bare.height - bh), bw, bh,
  };
}
function drawFrame(way: WayName, rec: Recording, k: number, scale: number, night: boolean): void {
  const cam = camera(scale, k);
  scene.build(world, world.sheets, crowd, rec, k, cam, night);
  ways[way]!.draw(scene, cam, night);
}

const PACE = 1000 / 60;
/** Of the frames a game at 60 would have shown, how many never came. Each gap
 * counts by itself, so quick frames on a quick screen cannot pay for slow ones. */
const missedOf = (gaps: number[]): number => {
  const total = gaps.reduce((a, b) => a + b, 0);
  const lost = gaps.reduce((a, g) => a + Math.max(0, Math.round(g / PACE) - 1), 0);
  return total > 0 ? round((lost / Math.max(1, total / PACE)) * 100, 1) : 0;
};
const longest = (a: number[]) => a.reduce((p, q) => Math.max(p, q), 0);

interface CaseSpec { way: WayName; n: number; night: boolean; zoom: Zoom; small?: boolean; pacedMs?: number; fullMs?: number }
const LOST = 'the browser took the picture away';
async function runCase(c: CaseSpec): Promise<CaseResult> {
  const rec = await recording(c.n);
  const small = !!c.small;
  const scale = show(c.way, c.zoom, small, c.n);
  const w = ways[c.way]!;
  const out: CaseResult = {
    way: c.way, n: c.n, night: c.night, zoom: c.zoom, small, scale, shown: 0, lights: 0, frames: 0, mid: 0, worst: 0, missed: 0, longest: 0,
    js: 0, jsWorst: 0, full: 0, fullWorst: 0, chip: null, heapMB: null, picturesMB: 0, stopped: '',
  };
  // A few frames that do not count: sheets go to the chip, code gets warm.
  for (let k = 0; k < 6; k++) {
    await nextFrame();
    const t0 = performance.now();
    drawFrame(c.way, rec, k, scale, c.night);
    w.finish();
    if (k > 1 && performance.now() - t0 > 1500) { out.stopped = 'a single frame took over 1.5 s'; out.full = out.fullWorst = round(performance.now() - t0); return out; }
  }
  if (w.lost()) { out.stopped = LOST; return out; }
  out.shown = scene.people;
  out.lights = scene.lights.length;

  /* back to back, each one waited for */
  const full: number[] = [];
  const f0 = performance.now(), fullMs = c.fullMs ?? 300;
  for (let k = 0; (performance.now() - f0 < fullMs || full.length < 5) && full.length < 200; k++) {
    const t0 = performance.now();
    drawFrame(c.way, rec, k, scale, c.night);
    w.finish();
    full.push(performance.now() - t0);
    if (full.length % 12 === 11) await nextFrame();
    if (full.length >= 3 && performance.now() - f0 > 1500) break;
  }
  out.full = round(median(full));
  out.fullWorst = round(worstTenth(full));

  /* as a game runs */
  const gaps: number[] = [], js: number[] = [];
  await nextFrame();
  let last = await nextFrame();
  const p0 = performance.now(), pacedMs = c.pacedMs ?? 850;
  for (let k = 0; performance.now() - p0 < pacedMs || gaps.length < 8; k++) {
    const t0 = performance.now();
    drawFrame(c.way, rec, k, scale, c.night);
    js.push(performance.now() - t0);
    const t = await nextFrame();
    gaps.push(t - last);
    last = t;
    if (halt) break;
    if (gaps.length >= 5 && median(gaps) > 200) { out.stopped = 'under 5 frames a second'; break; }
  }
  out.frames = gaps.length;
  out.mid = round(median(gaps));
  out.worst = round(worstTenth(gaps));
  out.missed = missedOf(gaps);
  out.longest = round(longest(gaps));
  out.js = round(median(js));
  out.jsWorst = round(worstTenth(js));
  const chip = c.way === 'B' ? gl?.gpuMs() : null;
  out.chip = chip == null ? null : round(chip);
  out.heapMB = heap();
  out.picturesMB = round(w.bytes(pagesFor.get(c.n)!) / 1048576, 0);
  if (w.lost()) out.stopped = LOST;
  return out;
}

/** A few set frames of 1,000 people at night, painted to the end: the same
 * yardstick when the phone is cool and when it is warm. */
async function yardstick(way: WayName, n: number): Promise<number | null> {
  if (!ways[way]) return null;
  const rec = await recording(n), scale = show(way, 'middle', false, n), a: number[] = [];
  for (let k = 0; k < 24; k++) {
    if (k % 6 === 0) await nextFrame();
    const t0 = performance.now();
    drawFrame(way, rec, k * 10, scale, true);
    ways[way]!.finish();
    if (k >= 6) a.push(performance.now() - t0);
  }
  return ways[way]!.lost() ? null : round(median(a));
}

/** The whole of it as a game would be: drawing at 60 and thinking at 20. Every
 * five seconds draws the same 300 frames again, so that what changes from one
 * stretch to the next is the phone and not the fight. */
async function runHeat(way: WayName, n: number, seconds: number): Promise<void> {
  const rec = await recording(n);
  const cool = coolFull[way] ?? null, before = (await yardstick(way, n)) ?? 0;
  const scale = show(way, 'middle', false, n);
  const w = getWorker();
  const live = w ? await startWorker(w, n) : false;
  if (live && w) {
    const b = new ArrayBuffer(n * 5);
    await ask(w, { buf: b, ticks: WARM }, [b], 8000);
  } else { sim.setGround(world.blocked); sim.init(n, SIM_SEED, world.cx, world.cy); for (let k = 0; k < WARM; k++) { sim.run(1); if (k % 10 === 9) await breathe(); } }
  let busy = false, thinkMs: number[] = [];
  let buf = new ArrayBuffer(n * 5);
  const tickOnce = () => {
    if (busy) return;
    if (live && w) {
      busy = true;
      void ask<{ buf: ArrayBuffer; ms: number }>(w, { buf, ticks: 1 }, [buf]).then((r) => { busy = false; if (r) { buf = r.data.buf; thinkMs.push(r.data.ms); } else buf = new ArrayBuffer(n * 5); });
    } else { const t0 = performance.now(); sim.run(1); thinkMs.push(performance.now() - t0); }
  };
  let gaps: number[] = [], js: number[] = [], part = 0, k = 0, ticks = 0;
  await nextFrame();
  const start = await nextFrame();
  let last = start;
  hidden = false;
  while (!halt) {
    const t = await nextFrame();
    // A screen quicker than 60 is asked for every other frame, as a game would.
    if (t - last < PACE - 3) continue;
    gaps.push(t - last);
    last = t;
    const t0 = performance.now();
    k = Math.floor(((t - start) % 5000) / PACE);
    drawFrame(way, rec, k, scale, true);
    js.push(performance.now() - t0);
    if (Math.floor((t - start) / 50) > ticks) { ticks = Math.floor((t - start) / 50); tickOnce(); }
    if (hidden || ways[way]!.lost()) { note(`The long run was stopped: ${hidden ? 'the page was out of sight' : LOST}`); break; }
    if (t - start >= (part + 1) * 5000) {
      part++;
      result.heat.push({ way, at: part * 5, mid: round(median(gaps)), worst: round(worstTenth(gaps)), missed: missedOf(gaps), js: round(median(js)), think: round(mean(thinkMs), 3) });
      say(`${n} people at night, ${part * 5} of ${seconds} seconds`, 0.8 + 0.2 * (part * 5 / seconds));
      if (median(gaps) > 200) { note('The long run was stopped: under 5 frames a second'); break; }
      gaps = []; js = []; thinkMs = [];
      if (part * 5 >= seconds) break;
    }
  }
  while (busy) await nextFrame();
  result.heatFull.push({ way, cool, before, after: (await yardstick(way, n)) ?? 0 });
}
const coolFull: Partial<Record<WayName, number | null>> = {};

/* ---------------------------------- the run -------------------------------- */

const list = <T extends string>(name: string, all: readonly T[]): T[] => {
  const v = Q.get(name)?.split(',');
  return v ? all.filter((a) => v.includes(a)) : [...all];
};

async function runAll(): Promise<void> {
  const t0 = performance.now();
  halt = false;
  Object.assign(result, { done: false, stopped: false, cases: [], think: [], heat: [], heatFull: [], notes: [] });
  hidden = false;
  document.body.className = 'running';
  let lock: { release(): Promise<void> } | null = null;
  try { lock = await (navigator as unknown as { wakeLock?: { request(k: string): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen') ?? null; } catch { /* the screen may dim */ }
  try {
    await prepare();
    const ns = list('n', NS.map(String)).map(Number).filter((n) => pagesFor.has(n));
    const zooms = list('zooms', ZOOMS), lights = list('light', ['day', 'night'] as const);
    const names = list('ways', ['A', 'B'] as const).filter((w) => ways[w]);
    const heatFor = Number(Q.get('heat') ?? 30);
    if (heatFor > 0 && pagesFor.has(1000)) {
      say('A first look while everything is cool', 0.05);
      // The first rounds only teach the browser the code; the last one counts.
      for (let go = 0; go < 4; go++) for (const way of names) coolFull[way] = await yardstick(way, 1000);
    }
    if (Q.get('think') !== '0') {
      // Once round first, so that the smallest is not the one that pays for warming up.
      sim.setGround(world.blocked);
      sim.init(500, 3, world.cx, world.cy);
      for (let k = 0; k < 20; k++) { sim.run(10); await breathe(); }
      for (const n of ns) {
        if (halt) break;
        say(`Thinking for ${n} people, and 5,000 far away`, 0.05 + 0.1 * (ns.indexOf(n) / ns.length));
        result.think.push(await think(n));
      }
    }
    const todo: CaseSpec[] = [];
    for (const night of [false, true]) {
      if (!lights.includes(night ? 'night' : 'day')) continue;
      for (const zoom of zooms) {
        ns.forEach((n, i) => {
          // Turn about, so that neither always goes first or always runs hot.
          const pair = i % 2 ? [...names].reverse() : names;
          for (const way of pair) todo.push({ way, n, night, zoom });
        });
      }
    }
    if (Q.get('small') !== '0' && ns.includes(1000)) for (const way of names) todo.push({ way, n: 1000, night: true, zoom: 'middle', small: true });
    const slow = new Map<string, string>();
    for (let i = 0; i < todo.length && !halt; i++) {
      const c = todo[i];
      say(`${c.way === 'A' ? 'Canvas' : 'WebGL2'}: ${c.n} people, ${c.night ? 'night' : 'day'}, ${c.zoom}`, 0.15 + 0.65 * (i / todo.length));
      const key = `${c.way}${c.night}${c.zoom}`, name = `${c.way} ${c.night ? 'night' : 'day'} ${c.zoom}`;
      if (!ways[c.way]) { note(`${name} ${c.n}: not tried, this way of drawing is gone`); continue; }
      if (slow.has(key) && !c.small) { note(`${name}: ${c.n} not tried, after "${slow.get(key)}" with fewer`); continue; }
      let r: CaseResult | null = null;
      try {
        for (let go = 0; go < 3; go++) {
          await seen();
          hidden = false;
          r = await runCase(c);
          if (hidden) { note(`${name} ${c.n}: tried again, the page was out of sight`); r = null; continue; }
          if (r.stopped !== LOST) break;
          note(`${name} ${c.n}: ${LOST}${go ? ' twice' : ', tried again'}`);
          if (!rebuild(c.way) || go) break;
        }
      } catch (e) { note(`${name} ${c.n}: ${(e as Error).message}`); slow.set(key, 'an error'); }
      if (r) { result.cases.push(r); if (r.stopped) slow.set(key, r.stopped); }
      await breathe();
    }
    if (heatFor > 0 && !halt && pagesFor.has(1000)) {
      const cost = (w: WayName) => result.cases.find((r) => r.way === w && r.n === 1000 && r.night && r.zoom === 'middle' && !r.small && !r.stopped)?.full ?? 1e9;
      const asked = (Q.get('heatway') ?? '').split('').filter((w) => ways[w as WayName]) as WayName[];
      const able = (['A', 'B'] as const).filter((w) => ways[w] && names.includes(w));
      const picks = asked.length ? asked : able.sort((p, q) => cost(p) - cost(q)).slice(0, 1);
      for (const pick of picks) {
        say(`1000 people at night for ${heatFor} seconds, watching for heat`, 0.8);
        await seen();
        await runHeat(pick, 1000, heatFor);
      }
      // The one that did not run is held to its yardstick too, now it is warm.
      for (const w of able) if (!picks.includes(w)) { const v = await yardstick(w, 1000); if (v != null) result.heatFull.push({ way: w, cool: coolFull[w] ?? null, before: v, after: v }); }
    }
  } catch (e) { note(`Stopped by an error: ${(e as Error).message}`); console.error(e); }
  result.stopped = halt;
  result.setup.wholeTestSeconds = round((performance.now() - t0) / 1000, 0);
  result.done = true;
  (window as unknown as { result: Result }).result = result;
  try { await lock?.release(); } catch { /* gone already */ }
  finish();
}

/* ---------------------------------- telling -------------------------------- */

const num = (v: number | null | undefined, d = 1) => (v == null ? '-' : v.toFixed(d));
const find = (way: WayName, n: number, night: boolean, zoom: Zoom) =>
  result.cases.find((c) => c.way === way && c.n === n && c.night === night && c.zoom === zoom && !c.small);

function finish(): void {
  document.body.className = 'done';
  const d = result.device;
  const cell = (c: CaseResult | undefined) => {
    if (!c) return '<td class="no">–</td>';
    if (c.stopped) return `<td class="bad">stop<i>${num(c.full)}</i></td>`;
    const cls = c.worst <= 18 && c.missed <= 5 ? 'ok' : c.worst <= 35 ? 'so' : 'bad';
    return `<td class="${cls}">${num(c.worst, 0)}<i>${num(c.full)}</i></td>`;
  };
  let h = `<h1>Battle test</h1><p>${d.model || 'This device'} · ${d.screen} at ${d.dpr}x · ${d.screenHz} Hz · Chrome ${d.version}${d.inWebView === 'yes' ? ' WebView' : ''}<br>${d.chip}<br>WebGPU ${d.webgpu} · ${d.cores} cores · ${d.memoryGB ?? '?'} GB · ${result.setup.wholeTestSeconds} s${result.stopped ? ' · stopped by hand' : ''}</p>`;
  h += `<p>Worst tenth of the time between frames, ms. Green held 60 a second, yellow 30. Small: one frame painted to the end, with ${num(result.setup.waitCostA)} (A) and ${num(result.setup.waitCostB)} (B) for the waiting itself; use it to rank, not to promise.</p>`;
  h += '<table><tr><th></th><th>people</th><th>A day</th><th>B day</th><th>A night</th><th>B night</th></tr>';
  for (const z of ZOOMS) {
    for (const n of NS) {
      h += `<tr><th>${n === NS[0] ? z : ''}</th><th>${n}</th>${[false, true].map((k) => cell(find('A', n, k, z)) + cell(find('B', n, k, z))).join('')}</tr>`;
    }
  }
  h += '</table><table><tr><th>thinking, ms a tick</th><th>TS</th><th>worker</th><th>across</th><th>Rust</th><th>copy</th><th>same</th></tr>';
  for (const t of result.think) {
    h += `<tr><th>${t.n}</th><td>${num(t.ts, 2)}</td><td>${num(t.worker, 2)}</td><td>${num(t.trip, 2)}</td><td>${num(t.wasm, 2)}</td><td>${t.copy == null ? '-' : t.copy < 0.01 ? '&lt;0.01' : num(t.copy, 2)}</td><td>${t.same == null ? '-' : t.same ? 'yes' : 'NO'}</td></tr>`;
  }
  h += '</table>';
  for (const way of ['A', 'B'] as const) {
    const all = result.heat.filter((x) => x.way === way);
    if (!all.length) continue;
    const every = Math.ceil(all.length / 6), hs = all.filter((_, i) => i % every === every - 1);
    const row = (name: string, f: (x: Heat) => string) => `<tr><th>${name}</th>${hs.map((x) => `<td>${f(x)}</td>`).join('')}</tr>`;
    h += `<table><tr><th>${way}, 1000 at night</th>${hs.map((x) => `<th>${x.at} s</th>`).join('')}</tr>`;
    h += `${row('middle / worst tenth', (x) => `${num(x.mid, 0)}/${num(x.worst, 0)}`)}${row('missed %', (x) => num(x.missed, 0))}${row('script ms', (x) => num(x.js))}</table>`;
  }
  if (result.heatFull.length) {
    h += `<p>The same frames painted to the end, ms: ${result.heatFull.map((x) => `${x.way} cool ${num(x.cool)}, warm ${num(x.before)}${x.after !== x.before ? `, after the long run ${num(x.after)}` : ''}`).join(' · ')}</p>`;
  }
  const big = result.cases.filter((c) => c.n === 1000 && c.night && c.zoom === 'middle');
  const pic = (w: WayName) => big.find((c) => c.way === w && !c.small);
  h += `<p>Script's own time, 1000 at night: A ${num(pic('A')?.js)}, B ${num(pic('B')?.js)} ms<br>Pictures held for 1000: A ${num(pic('A')?.picturesMB, 0)} MB, B ${num(pic('B')?.picturesMB, 0)} MB · script memory ${num(pic('B')?.heapMB ?? pic('A')?.heapMB, 0)} MB`;
  const sm = (w: WayName) => big.find((c) => c.way === w && c.small);
  if (sm('A') || sm('B')) h += `<br>Small canvas, 1000 at night: A ${num(sm('A')?.full)}, B ${num(sm('B')?.full)} ms`;
  h += `</p>${result.notes.length ? `<p class="notes">${result.notes.slice(0, 6).map((s) => s.replace(/</g, '&lt;')).join('<br>')}</p>` : ''}`;
  $('out').innerHTML = h;
}

function asText(): string {
  const r = result, L: string[] = ['Genesis battle test'];
  for (const [k, v] of Object.entries(r.device)) L.push(`${k}: ${v}`);
  L.push(`setup: ${Object.entries(r.setup).map(([k, v]) => `${k} ${v}`).join(', ')}`, '');
  L.push('way people light zoom scale shown lights | frame mid worst10 missed% longest | script mid worst10 | to-the-end mid worst10 | chip | heapMB picturesMB');
  for (const c of r.cases) {
    L.push(`${c.way}${c.small ? ' small' : ''} ${c.n} ${c.night ? 'night' : 'day'} ${c.zoom} ${c.scale} ${c.shown} ${c.lights} | ${c.mid} ${c.worst} ${c.missed} ${c.longest} | ${c.js} ${c.jsWorst} | ${c.full} ${c.fullWorst} | ${c.chip ?? '-'} | ${c.heapMB ?? '-'} ${c.picturesMB}${c.stopped ? ` | STOPPED: ${c.stopped}` : ''}`);
  }
  L.push('', 'thinking, ms a tick: people | ts mean worst10 | rust mean worst10 | copy | worker mean, across, taking | same | check');
  for (const t of r.think) L.push(`${t.n} | ${t.ts} ${t.tsWorst} | ${t.wasm} ${t.wasmWorst} | ${t.copy} | ${t.worker} ${t.trip} ${t.take} | ${t.same} | ${t.check}`);
  L.push('', 'long run: way second | frame mid worst10 missed% | script | thinking');
  for (const x of r.heat) L.push(`${x.way} ${x.at} | ${x.mid} ${x.worst} ${x.missed} | ${x.js} | ${x.think}`);
  for (const x of r.heatFull) L.push(`the same frames to the end, ${x.way}: cool ${x.cool}, before the long run ${x.before}, after ${x.after}`);
  for (const s of r.notes) L.push(`note: ${s}`);
  return L.join('\n');
}

/** The old way first: it works at once, from a file and inside a WebView. The
 * new one may wait for a permission nobody sees, so it only gets a second. */
async function copyOut(): Promise<void> {
  const text = asText(), box = $('text') as HTMLTextAreaElement;
  box.value = text;
  box.style.display = 'block';
  box.focus();
  box.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* the other way, then */ }
  if (!ok) {
    const late = new Promise<boolean>((r) => setTimeout(() => r(false), 1000));
    ok = await Promise.race([navigator.clipboard?.writeText(text).then(() => true, () => false) ?? false, late]);
  }
  if (ok) { box.style.display = 'none'; box.blur(); }
  $('copy').textContent = ok ? 'Copied' : 'Hold the text below to copy';
}

/* -------------------------------- free look ------------------------------- */

const look = { n: 1000, way: 'B' as WayName, night: true, zoom: 'middle' as Zoom, on: 0 };
async function freeLook(): Promise<void> {
  document.body.className = 'running';
  await prepare();
  document.body.className = 'look';
  if (!ways[look.way]) look.way = 'A';
  const me = ++look.on;
  let k = 0, last = 0, gaps: number[] = [], shown = '';
  let rec = await recording(look.n), scale = 1;
  const step = async (t: number) => {
    if (me !== look.on) return;
    const now = `${look.n}${look.way}${look.zoom}${innerWidth}x${innerHeight}`;
    if (now !== shown) {
      if (rec.n !== look.n) { $('fps').textContent = 'thinking it through…'; rec = await recording(look.n); }
      scale = show(look.way, look.zoom, false, look.n);
      shown = now;
      gaps = [];
      last = 0;
    }
    drawFrame(look.way, rec, k++, scale, look.night);
    if (last) gaps.push(t - last);
    last = t;
    if (gaps.length >= 30) {
      $('fps').textContent = `${Math.round(1000 / mean(gaps))} frames a second, ${scene.people} people in sight`;
      if (median(gaps) > 200) { $('fps').textContent += ' — too slow, fewer people now'; look.n = NS[Math.max(0, NS.indexOf(look.n as 100) - 1)]; mark(); }
      gaps = [];
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function mark(): void {
  document.querySelectorAll<HTMLButtonElement>('#picks button[data-set]').forEach((b) => {
    const [k, v] = b.dataset.set!.split('=');
    b.classList.toggle('on', String(look[k as 'n']) === v);
  });
}

/* ---------------------------------- hands --------------------------------- */

$('run').onclick = () => void runAll();
$('again').onclick = () => void runAll();
$('halt').onclick = () => { halt = true; };
$('copy').onclick = () => void copyOut();
$('free').onclick = $('free2').onclick = () => void freeLook();
$('back').onclick = () => { look.on++; document.body.className = result.done ? 'done' : 'start'; };
$('picks').onclick = (e) => {
  const v = (e.target as HTMLElement).dataset.set?.split('=');
  if (!v) return;
  (look as Record<string, unknown>)[v[0]] = v[0] === 'n' ? Number(v[1]) : v[0] === 'night' ? v[1] === 'true' : v[1];
  mark();
};
let held: { x: number; y: number } | null = null;
$('stage').onpointerdown = (e) => { held = { x: e.clientX, y: e.clientY }; };
window.onpointermove = (e) => {
  if (!held || document.body.className !== 'look') return;
  const k = screenSize().dpr / scaleOf(look.zoom);
  pan.x = Math.max(-700, Math.min(700, pan.x - (e.clientX - held.x) * k));
  pan.y = Math.max(-500, Math.min(500, pan.y - (e.clientY - held.y) * k));
  held = { x: e.clientX, y: e.clientY };
};
window.onpointerup = window.onpointercancel = () => { held = null; };
mark();

/* a way in for a script: one frame, exactly, and one case at a time */
(window as unknown as { battle: unknown }).battle = {
  prepare, result, asText,
  /** For trying what happens when the picture is taken away. */
  lose: () => ways.B?.canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(),
  case: async (c: CaseSpec) => { await prepare(); return runCase(c); },
  frame: async (c: CaseSpec, k: number) => {
    await prepare();
    document.body.className = 'look';
    const rec = await recording(c.n);
    const scale = show(c.way, c.zoom, !!c.small, c.n);
    drawFrame(c.way, rec, k, scale, c.night);
    return ways[c.way]!.canvas.toDataURL('image/png');
  },
  blocked: async () => { await prepare(); return { b: [...world.blocked], w: sim.GW, h: sim.GH }; },
};
(window as unknown as { result: Result | null }).result = null;
if (Q.get('run') === '1') void runAll();

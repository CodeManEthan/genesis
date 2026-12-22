// Genesis camera A/B: the same hands on two builds, compared pixel by pixel.
//
// `ab.mjs` holds still and looks at worlds; this moves the camera. It zooms at
// a point, drags past every edge, fits, and walks one recorded walk with keys
// (on the phone: with the thumb pad), and reads the raw canvas after each.
//
// The page gets a clock that stands: the date, `performance.now` and the
// animation frames only move when this script says so. So a live page and one
// with somebody walking in it are as repeatable as a held one. Same code, same
// bytes; captured twice, a tree must be identical to itself.
//
//   npx astro build && npx astro preview --port 4411
//   node scripts/camera-ab.mjs capture --out /tmp/cam/before --url http://localhost:4411
//   node scripts/camera-ab.mjs capture --out /tmp/cam/after  --url http://localhost:4412
//   node scripts/camera-ab.mjs diff /tmp/cam/before /tmp/cam/after
//   node scripts/camera-ab.mjs prove /tmp/cam/before    # one pixel, one level: does diff see it?
//
// Flags: --only a,b    scenes whose name holds one of these
//
// A capture fails by itself when a page reports an error, when a picture is
// one flat colour, or when a drag, a zoom or a walk changed nothing.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import puppeteer from 'puppeteer-core';

const gdir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');
const { hashSeed } = await import(join(gdir, 'types.ts'));
const { decodePlayLog, encodePlayLog, headingOf } = await import(join(gdir, 'play.ts'));

const argv = process.argv.slice(2);
const cmd = argv[0];
const flag = (n, d) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : d);
const BASE = flag('url', 'http://localhost:4321').replace(/\/$/, '');
const ONLY = flag('only', '').split(',').filter(Boolean);

/* -------------------------------- the scenes ------------------------------ */

/** The day it always is in here, and three days /days would link to from it. */
const NOW = '2026-10-14T14:20:00Z';
const DAYS = ['2026-10-12', '2026-10-07', '2026-10-01'];
/** A walk by rules 2: eight held headings and two stops. */
const WALK = 'v2*w1B21K2bE2jApJ2mC2lF2iI2dG27A.j';
const MOMENTS = 10;

const SCREENS = [
  { id: 'phone', width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  { id: 'desk', width: 1280, height: 800, deviceScaleFactor: 1 },
];

const walk = decodePlayLog(WALK).walk2;
/** The walk's link as it was at one of its moments, 1 to MOMENTS. */
const cutLog = (m) => {
  const end = Math.round((walk.end * m) / MOMENTS);
  return encodePlayLog({ walk: { log: [], end: 0 }, walk2: { log: walk.log.filter((e) => e.tick <= end), end }, inputs: [] });
};

/** Zoom in and out at two points, over the edges both near and far, and the buttons. */
async function camera(s) {
  await s.shot('rest');
  for (let i = 1; i <= 6; i++) await s.wheel(0.31, 0.67, 1), await s.shot(`in${i}`);
  await edges(s, 'near');
  for (let i = 1; i <= 2; i++) await s.wheel(0.73, 0.22, -1), await s.shot(`out${i}`);
  await edges(s, 'mid');
  for (let i = 3; i <= 6; i++) await s.wheel(0.73, 0.22, -1), await s.shot(`out${i}`);
  await edges(s, 'far');
  await s.button('+'), await s.shot('plus');
  await s.drag(37.4, -21.7), await s.shot('nudge');
  await s.button('Fit'), await s.shot('fit');
}
async function edges(s, at) {
  for (const [way, dx, dy] of [['left', 9000, 0], ['top', 0, 9000], ['right', -9000, 0], ['bottom', 0, -9000]]) {
    await s.drag(dx, dy), await s.shot(`${at}-${way}`);
  }
}
/** The recorded walk, held in the hand, looked at ten times on the way. */
async function walked(s) {
  for (let m = 1; m <= MOMENTS; m++) {
    await s.walkTo((walk.end * m) / MOMENTS);
    await s.shot(`walk${m}`, true);
  }
}
/** Taking the view off somebody walking, and giving it back. */
async function hands(s) {
  await s.walkTo(40);
  await s.drag(-230.5, 90.25), await s.shot('dragged', true);
  await s.wheel(0.2, 0.3, -1), await s.shot('zoomed-away');
  await s.hold(8);
  for (let i = 1; i <= 4; i++) await s.frames(5), await s.shot(`back${i}`, true);
  await s.wheel(0.2, 0.3, 1), await s.frames(4), await s.shot('zoomed-on');
  await s.hold(0), await s.button('Fit'), await s.shot('fit', true);
  await s.hold(2);
  for (let i = 1; i <= 3; i++) await s.frames(7), await s.shot(`down${i}`, true);
}

const SCENES = [
  { id: 'home', path: '/', run: camera, moves: 1 },
  ...DAYS.map((d) => ({ id: d, path: `/?seed=${hashSeed(d)}&t=20.5`, run: camera, moves: 1 })),
  { id: 'play', path: '/play?t=11', run: camera, moves: 1 },
  { id: 'next', path: '/?t=9', run: async (s) => {
    await s.button('+');
    await s.seed(), await s.shot('fitted');
    await s.button('+'), await s.shot('plus', true);
  } },
  { id: 'query', path: '/?t=9&zoom=1.4&cx=120&cy=333', run: (s) => s.shot('rest') },
  { id: 'walk', path: '/play?t=11', run: walked },
  { id: 'hands', path: '/play?t=11', run: hands },
  { id: 'still', path: '/play?t=11', reduced: true, run: hands },
  { id: 'log', path: '/play?t=11', run: async (s) => {
    for (let m = 1; m <= MOMENTS; m++) await s.open(`/play?t=11&log=${cutLog(m)}`), await s.shot(`log${m}`, true);
  } },
  // The page itself, for the pad's own looks: a thumb on it, and none.
  { id: 'pad', path: '/play?t=11', only: 'phone', run: async (s) => {
    await s.shot('page-rest', false, true);
    await s.hold(9), await s.frames(3), await s.shot('page-held', true, true);
  } },
];

/* --------------------------------- the page ------------------------------- */

/** Runs in the page before anything of the page's own. */
function standStill(start) {
  let ms = 0;
  let queue = [];
  let id = 0;
  const RealDate = Date;
  window.Date = class extends RealDate {
    constructor(...a) {
      super(...(a.length ? a : [start + ms]));
    }
    static now() {
      return Math.floor(start + ms);
    }
  };
  performance.now = () => ms;
  window.requestAnimationFrame = (f) => (queue.push([++id, f]), id);
  window.cancelAnimationFrame = (n) => {
    queue = queue.filter(([k]) => k !== n);
  };
  // A pointer made up here cannot be captured; the page only needs to be let ask.
  Element.prototype.setPointerCapture = () => {};
  window.__still = {
    waiting: () => queue.length,
    frame(dt) {
      ms += dt;
      const q = queue;
      queue = [];
      for (const [, f] of q) f(ms);
    },
  };
}

const RAW = `async (c) => {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  const cs = new CompressionStream('gzip');
  const w = cs.writable.getWriter();
  w.write(d); w.close();
  const buf = new Uint8Array(await new Response(cs.readable).arrayBuffer());
  let s = '';
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return { w: c.width, h: c.height, gz: btoa(s) };
}`;
const READ = `(${RAW})(document.querySelector('canvas.gen-canvas'))`;
const readPng = (b64) => `(async () => {
  const img = await createImageBitmap(await (await fetch('data:image/png;base64,${b64}')).blob());
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  c.getContext('2d').drawImage(img, 0, 0);
  return (${RAW})(c);
})()`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (b) => createHash('sha256').update(b).digest('hex').slice(0, 16);
/** Frames are not all alike: a fast one, a slow one, two ordinary ones. */
const FRAMES = [1000 / 60, 1000 / 60, 31.7, 8.3];
const KEYS = [[1, 'KeyW'], [2, 'KeyS'], [4, 'KeyA'], [8, 'KeyD']];

async function hand(browser, scene, screen, keep) {
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/favicon|404/.test(m.text()) && errs.push(m.text()));
  await page.setViewport(screen);
  await page.emulateTimezone('UTC');
  if (scene.reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.evaluateOnNewDocument(standStill, Date.parse(NOW));

  let frame = 0;
  let ticks = 0; // sixtieths of a second gone by
  let held = 0;
  let last = null;
  const fire = (sel, kind, type, init) =>
    page.evaluate(
      (sel, kind, type, init) => {
        const el = sel ? document.querySelector(sel) : window;
        if (!el) throw new Error(`no ${sel}`);
        el.dispatchEvent(new window[kind](type, { bubbles: true, cancelable: true, ...init }));
      },
      sel, kind, type, init
    );
  const boxOf = (sel) =>
    page.evaluate((sel) => {
      const r = document.querySelector(sel).getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height };
    }, sel);

  const s = {
    async open(path) {
      await page.goto(BASE + path, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => window.__still.waiting() && document.querySelector('canvas.gen-canvas')?.width > 300, { polling: 50, timeout: 60000 });
      await sleep(300); // React's own effects, which run on real time
      frame = ticks = held = 0;
    },
    async frames(n) {
      for (let i = 0; i < n; i++) {
        const dt = FRAMES[frame++ % FRAMES.length];
        ticks += dt * 0.06;
        await page.evaluate((dt) => window.__still.frame(dt), dt);
      }
    },
    async wheel(fx, fy, dir) {
      const b = await boxOf('canvas.gen-canvas');
      await fire('canvas.gen-canvas', 'WheelEvent', 'wheel', { deltaY: -100 * dir, clientX: b.x + b.w * fx, clientY: b.y + b.h * fy });
    },
    async drag(dx, dy) {
      const sel = 'canvas.gen-canvas';
      const at = (k) => ({ pointerId: 7, pointerType: 'mouse', clientX: 200.5 + dx * k, clientY: 150.25 + dy * k });
      await fire(sel, 'PointerEvent', 'pointerdown', at(0));
      for (const k of [0.1, 0.45, 1]) await fire(sel, 'PointerEvent', 'pointermove', at(k));
      await fire(sel, 'PointerEvent', 'pointerup', at(1));
    },
    button: (label) =>
      page.evaluate((label) => {
        [...document.querySelectorAll('.gen-zoom button')].find((b) => b.textContent.trim() === label).click();
      }, label),
    async seed() {
      await page.evaluate(() => document.querySelector('[aria-label="Next seed"]').click());
    },
    /** Hold a heading: keys on the desk, a thumb on the pad on the phone. */
    async hold(mask) {
      if (mask === held) return;
      if (screen.hasTouch) {
        const b = await boxOf('.gen-pad');
        const [u, v] = headingOf(mask) ?? [0, 0];
        const at = { pointerId: 9, pointerType: 'touch', clientX: b.x + b.w / 2 + u * 50, clientY: b.y + b.h / 2 + v * 25 };
        await fire('.gen-pad', 'PointerEvent', !mask ? 'pointerup' : held ? 'pointermove' : 'pointerdown', at);
      } else {
        for (const [m, code] of KEYS) {
          if (held & m && !(mask & m)) await fire('', 'KeyboardEvent', 'keyup', { code });
          if (mask & m && !(held & m)) await fire('', 'KeyboardEvent', 'keydown', { code });
        }
      }
      held = mask;
    },
    async walkTo(end) {
      while (ticks < end) {
        const now = walk.log.findLast((e) => e.tick <= ticks + 1);
        await s.hold(now ? now.mask : 0);
        await s.frames(1);
      }
    },
    /** One frame, then the canvas (or the whole page). `moved`: it must differ from the one before. */
    async shot(name, moved = false, whole = false) {
      await s.frames(1);
      let got;
      if (whole) {
        await page.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
        await sleep(300);
        got = await page.evaluate(readPng(await page.screenshot({ encoding: 'base64' })));
      } else got = await page.evaluate(READ);
      const gz = Buffer.from(got.gz, 'base64');
      const raw = gunzipSync(gz);
      const hash = sha(raw);
      const px = new Uint32Array(raw.buffer, raw.byteOffset, raw.length >> 2);
      const fails = [];
      if (px.every((p) => p === px[0])) fails.push('one flat colour');
      if (moved && hash === last) fails.push('nothing changed');
      last = hash;
      keep(name, { w: got.w, h: got.h, hash }, gz, fails);
    },
  };
  await s.open(scene.path);
  await scene.run(s);
  await page.close();
  return errs;
}

async function capture(out) {
  mkdirSync(out, { recursive: true });
  const index = {};
  let bad = 0;
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    protocolTimeout: 120000,
    args: ['--disable-gpu', '--disable-accelerated-2d-canvas', '--no-first-run', '--hide-scrollbars'],
  });
  try {
    for (const screen of SCREENS) {
      for (const scene of SCENES) {
        const id = `${screen.id}-${scene.id}`;
        if ((scene.only && scene.only !== screen.id) || (ONLY.length && !ONLY.some((o) => id.includes(o)))) continue;
        const seen = new Set();
        let n = 0;
        const say = (m) => (bad++, console.log(`  ${id}: FAILED ${m}`));
        const errs = await hand(browser, scene, screen, (name, rec, gz, fails) => {
          index[`${id}-${name}`] = rec;
          writeFileSync(join(out, `${id}-${name}.raw.gz`), gz);
          seen.add(rec.hash);
          n++;
          for (const f of fails) say(`${name}: ${f}`);
        });
        for (const e of errs) say(e);
        // Steps past the end of the ladder repeat a picture; most must not.
        if (scene.moves && seen.size < n / 2) say(`only ${seen.size} of ${n} pictures differ from each other`);
        console.log(`  ${id}: ${n} pictures, ${seen.size} different`);
      }
    }
  } finally {
    await browser.close();
  }
  writeFileSync(join(out, 'index.json'), JSON.stringify(index, null, 1));
  console.log(`\n${Object.keys(index).length} pictures in ${out}${bad ? `, ${bad} FAILED` : ''}`);
  return bad || !Object.keys(index).length;
}

/* ---------------------------------- diff ---------------------------------- */

const indexOf = (dir) => JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));
const rawOf = (dir, id) => gunzipSync(readFileSync(join(dir, `${id}.raw.gz`)));

/** Null when they are the same, else what is not. */
function compare(a, b, w) {
  if (a.length !== b.length) return `sizes differ: ${a.length} and ${b.length} bytes`;
  if (a.equals(b)) return null;
  let n = 0;
  let max = 0;
  let first = -1;
  for (let i = 0; i < a.length; i += 4) {
    const d = Math.max(...[0, 1, 2, 3].map((k) => Math.abs(a[i + k] - b[i + k])));
    if (!d) continue;
    if (first < 0) first = i / 4;
    n++;
    max = Math.max(max, d);
  }
  return `${n} pixels differ, by up to ${max}, the first at ${first % w},${Math.floor(first / w)}`;
}

function diff(aDir, bDir) {
  const a = indexOf(aDir);
  const b = indexOf(bDir);
  const ids = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => !ONLY.length || ONLY.some((o) => k.includes(o)));
  let bad = 0;
  for (const id of ids) {
    const said = !a[id] || !b[id] ? `only in ${a[id] ? aDir : bDir}` : compare(rawOf(aDir, id), rawOf(bDir, id), a[id].w);
    if (said) bad++, console.log(`  ${id}: ${said}`);
  }
  console.log(`${ids.length - bad}/${ids.length} identical, ${bad} differing`);
  return bad || !ids.length;
}

/** Turn one level of one pixel in every picture: `compare` has to see each. */
function prove(dir) {
  const index = indexOf(dir);
  const ids = Object.keys(index);
  let blind = 0;
  ids.forEach((id, i) => {
    const a = rawOf(dir, id);
    const b = Buffer.from(a);
    b[(((i + 1) * 7919 * 4) % (a.length - 4)) + (i % 3)] ^= 1;
    if (compare(a, Buffer.from(a), index[id].w) || !compare(a, b, index[id].w)?.startsWith('1 pixels differ, by up to 1,')) blind++;
  });
  console.log(`${ids.length - blind}/${ids.length} one-pixel changes seen`);
  return blind || !ids.length;
}

if (cmd === 'capture' && flag('out')) process.exit((await capture(flag('out'))) ? 1 : 0);
else if (cmd === 'diff' && existsSync(argv[1] ?? '') && existsSync(argv[2] ?? '')) process.exit(diff(argv[1], argv[2]) ? 1 : 0);
else if (cmd === 'prove' && existsSync(argv[1] ?? '')) process.exit(prove(argv[1]) ? 1 : 0);
else {
  console.log('usage: camera-ab.mjs capture --out DIR [--url U] [--only a,b] | diff DIR DIR | prove DIR');
  process.exit(2);
}

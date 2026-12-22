// What paintNight costs, by screen and by number of lights.
//
//   npm run dev                       # in one shell
//   node scripts/light-perf.mjs       # in another, from site/
//
// Each frame is put back to a finished daylight picture, untimed, then the
// light is laid over it and one pixel is read back so that the drawing has
// really happened when the clock stops. The same readback with nothing drawn is
// taken off. Beside it, for scale: the homepage's own way of making night, one
// multiply fill and a halo a lamp, over the same picture.
//
// Flags: --url <base>, --frames <n> (default 40), --headed for a real GPU.

import { cpus } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2);
const flag = (n, d) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : d);
const BASE = flag('url', 'http://localhost:4321/');
const FRAMES = Number(flag('frames', '40'));
const HEADED = argv.includes('--headed');

const SCREENS = [
  { name: 'phone 390x844 at 3x', dw: 1170, dh: 2532, scale: 6 },
  { name: 'phone 390x844 at 2x', dw: 780, dh: 1688, scale: 4 },
  { name: 'desktop 1440x900 at 1x', dw: 1440, dh: 900, scale: 3 },
  { name: 'desktop 1440x900 at 2x', dw: 2880, dh: 1800, scale: 6 },
];

function measure(src, screen, frames) {
  return (async () => {
    const L = await import(/* @vite-ignore */ `/@fs${src}/light.ts`);
    const S = await import(/* @vite-ignore */ `/@fs${src}/first-scene.ts`);
    const { dw, dh, scale } = screen;
    const canvas = () => Object.assign(document.createElement('canvas'), { width: dw, height: dh });
    const day = canvas();
    S.paintFirstScene(day.getContext('2d'), { hour: 'dusk', scale, dw, dh });
    const c = canvas();
    const g = c.getContext('2d');
    const w = dw / scale;
    const h = dh / scale;
    const view = { x0: 0, y0: 0, scale, dw, dh };
    const lights = (n) => Array.from({ length: n }, (_, i) => {
      const x = ((i * 0.618034) % 1) * w;
      const y = ((i + 0.5) / n) * h;
      return i % 4 ? L.lampLight(x, y) : L.torchLight(x, y);
    });
    const halo = canvas();
    halo.width = halo.height = 96;
    const hg = halo.getContext('2d');
    const grad = hg.createRadialGradient(48, 48, 0, 48, 48, 48);
    grad.addColorStop(0, 'rgba(255,226,160,1)');
    grad.addColorStop(1, 'rgba(255,160,80,0)');
    hg.fillStyle = grad;
    hg.fillRect(0, 0, 96, 96);
    const old = (ls) => {
      g.globalCompositeOperation = 'multiply';
      g.globalAlpha = 0.66;
      g.fillStyle = 'rgb(58,63,134)';
      g.fillRect(0, 0, dw, dh);
      g.globalCompositeOperation = 'lighter';
      g.imageSmoothingEnabled = true;
      g.globalAlpha = 0.6;
      const r = 26 * scale;
      for (const l of ls) g.drawImage(halo, l.x * scale - r, l.y * scale - r, r * 2, r * 2);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    };
    const sync = () => g.getImageData(0, 0, 1, 1).data[0];
    const time = (work) => {
      const all = [];
      for (let i = 0; i < frames + 5; i++) {
        g.globalCompositeOperation = 'copy';
        g.drawImage(day, 0, 0);
        g.globalCompositeOperation = 'source-over';
        sync();
        const t0 = performance.now();
        work();
        sync();
        if (i >= 5) all.push(performance.now() - t0);
      }
      all.sort((a, b) => a - b);
      return { mid: all[all.length >> 1], p95: all[Math.floor(all.length * 0.95)] };
    };
    const idle = time(() => {});
    const layer = L.makeNightLayer();
    const rows = [];
    for (const n of [0, 1, 20, 100]) {
      const ls = lights(n);
      const a = time(() => L.paintNight(g, layer, view, ls, 1));
      const b = time(() => old(ls));
      rows.push({ n, mid: a.mid - idle.mid, p95: a.p95 - idle.mid, old: b.mid - idle.mid });
    }
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    return { rows, gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'none' };
  })();
}

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: HEADED ? false : 'new',
  args: [...(HEADED ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--no-first-run'],
  protocolTimeout: 240000,
});
console.log(`on ${cpus().length} x ${cpus()[0].model}, ${await browser.version()}`);
for (const [i, s] of SCREENS.entries()) {
  const page = await browser.newPage();
  // Any file the server has: nothing else may be drawing while the clock runs.
  await page.goto(`${BASE}@vite/client`, { waitUntil: 'domcontentloaded' });
  const r = await page.evaluate(measure, join(root, 'src'), s, FRAMES);
  await page.close();
  if (!i) console.log(`renderer: ${r.gpu}\n`);
  console.log(`${s.name}  (${s.dw}x${s.dh}, light map ${Math.ceil(s.dw / s.scale) + 1}x${Math.ceil(s.dh / s.scale) + 1})`);
  for (const q of r.rows) {
    console.log(`  ${String(q.n).padStart(3)} lights  ${q.mid.toFixed(1).padStart(6)} ms  p95 ${q.p95.toFixed(1).padStart(6)} ms   homepage's night ${q.old.toFixed(1).padStart(6)} ms`);
  }
}
await browser.close();

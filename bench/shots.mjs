/** Pairs of the same frame from both ways, and how far apart they are.
 *  node bench/shots.mjs <out dir> [people] [frame] [folder for the pairs] */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const page0 = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'preview', 'battle.html')).href;
const out = resolve(process.argv[2] ?? 'shots'), n = Number(process.argv[3] ?? 500), k = Number(process.argv[4] ?? 200);
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625 });
p.on('pageerror', (e) => console.log('page error', e.message));
p.on('console', (m) => { if (m.type() === 'error') console.log(m.text()); });
await p.goto(`${page0}?max=${n}`);
for (const night of [false, true]) {
  for (const zoom of ['close', 'middle', 'far']) {
    const r = await p.evaluate(async ({ n, night, zoom, k }) => {
      const at = { n, night, zoom };
      const a = await window.battle.frame({ ...at, way: 'A' }, k), b = await window.battle.frame({ ...at, way: 'B' }, k);
      const px = async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
      const [x, y] = [await px(a), await px(b)];
      let most = 0, over2 = 0, over8 = 0, sum = 0;
      for (let i = 0; i < x.length; i += 4) { const d = Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])); most = Math.max(most, d); sum += d; if (d > 2) over2++; if (d > 8) over8++; }
      return { a, b, most, mean: sum / (x.length / 4), over2: (over2 / (x.length / 4)) * 100, over8: (over8 / (x.length / 4)) * 100 };
    }, { n, night, zoom, k });
    const name = `${night ? 'night' : 'day'}-${zoom}`;
    for (const w of ['a', 'b']) writeFileSync(join(out, `${name}-${w}.png`), Buffer.from(r[w].split(',')[1], 'base64'));
    console.log(name, 'most', r.most, 'mean', r.mean.toFixed(3), 'over 2:', `${r.over2.toFixed(2)}%`, 'over 8:', `${r.over8.toFixed(2)}%`);
  }
}
// Side by side, A left and B right, the same piece of the same frame.
const pair = process.argv[5];
if (pair) {
  mkdirSync(pair, { recursive: true });
  const { readFileSync } = await import('node:fs');
  for (const [name, x, y, w, h] of [['day-middle', 200, 560, 720, 900], ['night-middle', 200, 560, 720, 900], ['day-far', 0, 500, 1080, 1350], ['night-far', 0, 500, 1080, 1350]]) {
    const url = await p.evaluate(async ({ srcs, x, y, w, h }) => {
      const c = document.createElement('canvas');
      c.width = w * 2 + 12;
      c.height = h;
      const g = c.getContext('2d');
      for (const [i, s] of srcs.entries()) { const im = new Image(); im.src = s; await im.decode(); g.drawImage(im, x, y, w, h, i * (w + 12), 0, w, h); }
      return c.toDataURL('image/png');
    }, { srcs: ['a', 'b'].map((v) => `data:image/png;base64,${readFileSync(join(out, `${name}-${v}.png`)).toString('base64')}`), x, y, w, h });
    writeFileSync(join(pair, `${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
}
await b.close();

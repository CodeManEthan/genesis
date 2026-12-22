/**
 * Where A's script time goes: the same case with the browser's own copying
 * switched off, and how many copies a frame asks for.
 *   node bench/split.mjs
 */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const file = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'preview', 'battle.html')).href;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 412, height: 923 }, deviceScaleFactor: 2.625 });
await page.goto(`${file}?max=2000`);
const rows = await page.evaluate(async () => {
  const P = CanvasRenderingContext2D.prototype, real = P.drawImage, out = [];
  for (const n of [500, 1000, 2000]) {
    for (const night of [false, true]) {
      const c = { way: 'A', n, night, zoom: 'far', pacedMs: 700, fullMs: 100 };
      const all = await window.battle.case(c);
      let calls = 0;
      P.drawImage = function (...a) { calls++; return real.apply(this, a); };
      await window.battle.frame(c, 100);
      const perFrame = calls;
      P.drawImage = () => {};
      const own = await window.battle.case(c);
      P.drawImage = real;
      const b = await window.battle.case({ ...c, way: 'B' });
      out.push({ n, night, shown: all.shown, copies: perFrame, scriptA: all.js, ownListsA: own.js, scriptB: b.js });
    }
  }
  return out;
});
console.table(rows);
await browser.close();

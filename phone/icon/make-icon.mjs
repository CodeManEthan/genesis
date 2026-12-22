// Draw the app's icon with the valley's own sprites, unchanged: a cottage and a
// fir on meadow green. Writes the front layer; the back layer is a plain colour.
//
// Usage: node phone/icon/make-icon.mjs   (needs Playwright and its Chromium on the machine;
// PLAYWRIGHT names the folder holding node_modules if it isn't this repository)

import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const { build } = createRequire(createRequire(join(root, 'package.json')).resolve('tsup'))('esbuild');
const { chromium } = createRequire(join(process.env.PLAYWRIGHT ?? root, 'x.js'))('playwright');

const art = await build({
  stdin: { contents: "export * from './src/art.ts'", resolveDir: root, loader: 'ts' },
  bundle: true, write: false, format: 'iife', globalName: 'art',
});
const browser = await chromium.launch();
const page = await browser.newPage();
await page.addScriptTag({ content: art.outputFiles[0].text });
const png = await page.evaluate(() => {
  // 108dp at four pixels each, six pixels to an art pixel: 72 art pixels square.
  const small = document.createElement('canvas');
  small.width = small.height = 72;
  const c = small.getContext('2d');
  const put = (s, x, y) => c.drawImage(s.c, x - s.ox, y - s.oy);
  put(art.buildTree(1, 5), 23, 47);
  put(art.buildStructure({
    role: 'house', accent: '#d9534f', w: 28, floors: 1, roof: 'gable',
    progress: 1, condition: 1, chimney: true, lit: true, seed: 3,
  }), 39, 48);
  const big = document.createElement('canvas');
  big.width = big.height = 432;
  const b = big.getContext('2d');
  b.imageSmoothingEnabled = false;
  b.drawImage(small, 0, 0, 432, 432);
  return big.toDataURL('image/png').split(',')[1];
});
await browser.close();
writeFileSync(join(root, 'phone/app/src/main/res/mipmap-xxxhdpi/icon_front.png'), Buffer.from(png, 'base64'));

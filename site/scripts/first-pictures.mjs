// The pictures in docs/first-pictures/, drawn by the functions they show.
//
//   npm run dev                          # in one shell
//   node scripts/first-pictures.mjs      # in another, from site/
//
// Flags:
//   --url <base>   default http://localhost:4321/
//   --out <dir>    default docs/first-pictures
//   --t <seconds>  the moment shown, default 0.75

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2);
const flag = (n, d) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : d);
const BASE = flag('url', 'http://localhost:4321/');
const OUT = flag('out', join(root, 'docs/first-pictures'));
const T = Number(flag('t', '0.75'));

/** Runs in the page: every group as one sheet, and the still at both hours. */
async function draw(src, t) {
  const cells = await import(/* @vite-ignore */ `/@fs${src}/first-cells.ts`);
  const scene = await import(/* @vite-ignore */ `/@fs${src}/first-scene.ts`);
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const out = {};
  const SCALE = 3;
  const WIDE = 1080;
  const PAD = 8;
  const TEXT = 30;
  for (const g of cells.FIRST_GROUPS()) {
    // Lay the cells out in rows that stand on one line.
    const rows = [[]];
    let x = PAD;
    for (const c of g.cells) {
      const w = Math.max(c.w * SCALE, 104);
      if (x + w + PAD > WIDE && rows.at(-1).length) {
        rows.push([]);
        x = PAD;
      }
      rows.at(-1).push({ c, x });
      x += w + PAD;
    }
    const high = rows.map((r) => Math.max(...r.map((i) => i.c.h * SCALE)) + TEXT + PAD);
    const sheet = canvas(WIDE, high.reduce((a, b) => a + b, PAD));
    const s = sheet.getContext('2d');
    s.fillStyle = '#fdf8ef';
    s.fillRect(0, 0, sheet.width, sheet.height);
    s.textBaseline = 'top';
    let y = PAD;
    rows.forEach((r, i) => {
      for (const { c, x: cx } of r) {
        const one = canvas(c.w * SCALE, c.h * SCALE);
        cells.paintCell(one.getContext('2d'), c, t, SCALE);
        s.drawImage(one, cx, y + high[i] - TEXT - PAD - one.height);
        const wide = Math.max(one.width, 104);
        s.fillStyle = '#413a55';
        s.font = '600 11px sans-serif';
        s.fillText(c.key, cx, y + high[i] - TEXT - 4, wide);
        s.fillStyle = 'rgba(65,58,85,.66)';
        s.font = '11px sans-serif';
        s.fillText(c.sub ?? '', cx, y + high[i] - TEXT + 9, wide);
      }
      y += high[i];
    });
    out[g.id.replace('first-', '')] = sheet.toDataURL();
  }
  for (const hour of ['dusk', 'night']) {
    for (const [shape, w, h, scale] of [['wide', 440, 270, 3], ['phone', 195, 422, 4]]) {
      const c = canvas(w * scale, h * scale);
      scene.paintFirstScene(c.getContext('2d'), { hour, scale, dw: c.width, dh: c.height, t });
      out[`scene-${hour}-${shape}`] = c.toDataURL();
    }
  }
  return out;
}

mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-first-run'],
});
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('page error:', e.message));
// Any file the server has: a page of its own origin with nothing running on it.
await page.goto(`${BASE}@vite/client`, { waitUntil: 'domcontentloaded' });
const shots = await page.evaluate(draw, join(root, 'src'), T);
await browser.close();
for (const [name, url] of Object.entries(shots)) {
  const buf = Buffer.from(url.split(',')[1], 'base64');
  writeFileSync(join(OUT, `${name}.png`), buf);
  console.log(`${name}.png ${(buf.length / 1024).toFixed(0)} KB`);
}

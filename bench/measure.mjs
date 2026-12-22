/**
 * Drives preview/battle.html in headless Chrome, which has no graphics chip.
 *
 *   node bench/measure.mjs <phone3|phone2|desktop> <slowdown> [query] [out.json]
 *
 * The query is the page's own: n=, zooms=, light=, ways=, think=0, heat=0, small=0.
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const [shape = 'phone3', slow = '1', query = '', out = '', shot = ''] = process.argv.slice(2);
const SHAPES = {
  phone3: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 },
  phone2: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
  desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
  pixel: { viewport: { width: 412, height: 923 }, deviceScaleFactor: 2.625 },
};
const file = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'preview', 'battle.html')).href;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const page = await browser.newPage(SHAPES[shape]);
const asked = [];
page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) asked.push(r.url()); });
page.on('pageerror', (e) => console.log('page error', e.message));
if (Number(slow) > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: Number(slow) });
await page.goto(`${file}?run=1${query ? `&${query}` : ''}`);
await page.waitForFunction(() => window.result?.done, null, { timeout: 580000, polling: 1000 });
const text = await page.evaluate(() => window.battle.asText());
const result = await page.evaluate(() => window.result);
console.log(`== ${shape} x${slow}`);
if (Number(slow) > 1) console.log('Only the page\'s own thread is slowed: the worker, and WebGL drawn without a chip, run on others at full speed.');
console.log(text);
console.log('asked the network for:', asked.length ? asked : 'nothing');
if (out) writeFileSync(out, JSON.stringify(result));
if (shot) await page.screenshot({ path: shot });
await browser.close();

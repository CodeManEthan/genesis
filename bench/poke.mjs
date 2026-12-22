/** The unhappy paths: the picture taken away, the free look, a second run.
 *  node bench/poke.mjs [folder for screenshots] */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const file = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'preview', 'battle.html')).href;
const dir = process.argv[2];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 412, height: 923 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('page error', e.message));

await page.goto(`${file}?n=100,1000&zooms=middle&heat=5&think=0&max=1000`);
if (dir) await page.screenshot({ path: join(dir, 'start.png') });
await page.tap('#run');
await page.waitForFunction(() => /WebGL2: 1000 people, night/.test(document.getElementById('say').textContent), null, { timeout: 60000 });
if (dir) await page.screenshot({ path: join(dir, 'running.png') });
await page.evaluate(() => window.battle.lose());
await page.waitForFunction(() => window.result?.done, null, { timeout: 60000 });
const r = await page.evaluate(() => window.result);
console.log('after losing it once:', r.notes, r.cases.filter((c) => c.way === 'B' && c.n === 1000).map((c) => [c.night, c.small, c.full, c.stopped]), 'long run', r.heat.map((h) => h.way + h.mid));

await page.tap('#copy');
await page.waitForTimeout(300);
console.log('copy says:', await page.textContent('#copy'), (await page.inputValue('#text')).length, 'letters');
await page.tap('#free2');
await page.waitForFunction(() => /frames a second/.test(document.getElementById('fps').textContent), null, { timeout: 30000 });
await page.mouse.move(200, 300); await page.mouse.down(); await page.mouse.move(80, 250, { steps: 5 }); await page.mouse.up();
await page.tap('[data-set="way=A"]'); await page.tap('[data-set="zoom=far"]'); await page.tap('[data-set="n=250"]');
await page.waitForTimeout(1500);
console.log('free look:', await page.textContent('#fps'));
if (dir) await page.screenshot({ path: join(dir, 'free.png') });
await page.tap('#back');
await page.tap('#again');
await page.waitForTimeout(1500);
await page.tap('#halt');
await page.waitForFunction(() => window.result?.done && document.body.className === 'done', null, { timeout: 30000 });
console.log('stopped by hand:', await page.evaluate(() => [window.result.stopped, window.result.cases.length]));
await browser.close();

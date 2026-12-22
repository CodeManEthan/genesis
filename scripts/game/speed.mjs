// How fast the page draws a crowd, measured so that two ways can be told apart: every scene many times, the ways in turn, and nothing measured while something else is at work.
//   node scripts/game/speed.mjs [--scenes squads-500-night-far,squads-500-night,work-100-night] [--runs 8] [--seconds 5] [--slow 1,4] [--ways "now;plain:join=0,half=0,keep=0"] [--size phone]
// A way is a name and what it switches of `Steps` in src/game/page/settings.ts; `now` is as the page has them. A scene is an id of `TRIALS` in src/game/page/Speed.tsx.
// A scene holds when in every run there are 30 frames a second on the average and 95 of 100 frames take under 40 ms. No run is left out and none is repeated.
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { cpus, loadavg, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { onePage } from './one-page.mjs';

export const LEAST = 30; export const SLOWEST = 40; // frames a second on the average; milliseconds that 95 of 100 frames stay under
export const REST = 0.4; // processors at work beside ours that do not matter
export const NIGHTS = ['squads-500-night-far', 'squads-500-night', 'work-100-night']; // the first: all 500 on the screen
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ticks = () => cpus().reduce(([b, a], { times: t }) => { const all = t.user + t.nice + t.sys + t.irq + t.idle; return [b + all - t.idle, a + all]; }, [0, 0]);
/** How many processors are at work now, ours resting. */
async function busy(ms = 300) { const [b, a] = ticks(); await sleep(ms); const [c, d] = ticks(); return ((c - b) / Math.max(1, d - a)) * cpus().length; }
/** Waits until the machine is at rest, `most` seconds at the longest, and gives how busy it still is. */
export async function quiet(most = 20) { const end = Date.now() + most * 1000; let n = await busy(); while (n > REST && Date.now() < end) n = await busy(); return n; }

/** One run in a page opened with ?check=1&speed=1. `slow`: how many times the processor is slowed; `wait`: seconds at the longest for the machine to come to rest. */
export async function once(page, id, seconds, { slow = 1, steps, honest = false, wait = 20 } = {}) {
  const cdp = page.cdp ??= await page.createCDPSession(); await cdp.send('HeapProfiler.collectGarbage'); const rest = await quiet(wait);
  if (slow > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
  try { return { ...(await page.evaluate((id, s, h, steps) => __genesis.trial(id, s, h, steps), id, seconds, honest, steps)), rest }; } finally { if (slow > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); }
}
export const holds = (r) => r.fps >= LEAST && r.bad < SLOWEST;
const mid = (l) => { const s = [...l].sort((a, b) => a - b); return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
/** Many runs of one scene as one line. */
export function sum(l) {
  const of = (k) => mid(l.map((r) => r[k])); const work = ['rules', 'people', 'land', 'light']; const good = l.filter(holds).length;
  return { fps: of('fps'), worst: Math.min(...l.map((r) => r.fps)), bad: Math.max(...l.map((r) => r.bad)), work: mid(l.map((r) => work.reduce((n, k) => n + r[k], 0))), ...Object.fromEntries(work.map((k) => [k, of(k)])), good, of: l.length, rest: Math.max(...l.map((r) => r.rest)) };
}
const n1 = (x) => x.toFixed(1);
export const line = (s) => `${n1(s.fps)} a second in the middle, ${n1(s.worst)} at worst; 95 of 100 frames under ${n1(s.bad)} ms; work ${n1(s.work)} ms: rules ${n1(s.rules)}, people ${n1(s.people)}, land ${n1(s.land)}, light ${n1(s.light)}; ${s.good} of ${s.of} hold`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const flag = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
  const chrome = process.env.CHROME ?? '/usr/bin/google-chrome'; if (!existsSync(chrome)) { console.log(`Not run: no Chromium at ${chrome}`); process.exit(1); }
  const puppeteer = (await import(pathToFileURL(createRequire(fileURLToPath(new URL('../../site/package.json', import.meta.url))).resolve('puppeteer-core')))).default;
  const scenes = flag('scenes', NIGHTS.join()).split(','); const runs = Number(flag('runs', 8)); const seconds = Number(flag('seconds', 5)); const slows = flag('slow', '1,4').split(',').map(Number); const extra = flag('chrome', '').split(' ').filter(Boolean);
  const ways = flag('ways', 'now').split(';').map((s) => { const [name, set] = s.split(':'); return { name, steps: set && Object.fromEntries(set.split(',').map((x) => { const [k, v] = x.split('='); return [k, v !== '0']; })) }; });
  const dir = mkdtempSync(join(tmpdir(), 'genesis-speed-')); const file = join(dir, 'game.html'); writeFileSync(file, await onePage({ big: true }));
  const size = flag('size', 'phone') === 'desk' ? { width: 1280, height: 800, deviceScaleFactor: 1 } : { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
  const b = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', ...extra] });
  try {
    const p = await b.newPage(); await p.setViewport(size); p.on('pageerror', (e) => { console.log(`the page complains: ${e.message}`); process.exitCode = 1; }); await p.goto(`${pathToFileURL(file).href}?check=1&speed=1`); await p.waitForFunction(() => !!window.__genesis?.trial);
    console.log(`${size.width} x ${size.height}, ${runs} runs of ${seconds} s each, the ways in turn; load before: ${loadavg().map(n1).join(' ')}`); for (const id of scenes) await once(p, id, 1); // the first of a page is slower: the pictures are drawn and the code is new
    for (const slow of slows) {
      const got = new Map(); for (let k = 0; k < runs; k++) for (const id of scenes) for (let i = 0; i < ways.length; i++) { const w = ways[(i + k) % ways.length]; const key = `${id}  ${w.name}`; if (!got.has(key)) got.set(key, []); got.get(key).push(await once(p, id, seconds, { slow, steps: w.steps })); }
      console.log(slow > 1 ? `The processor slowed ${slow} times` : 'As it is'); for (const id of scenes) for (const w of ways) { const s = sum(got.get(`${id}  ${w.name}`)); console.log(`  ${id}  ${w.name}: ${line(s)}${s.rest > REST ? `; SOMETHING ELSE WAS AT WORK (${n1(s.rest)} processors)` : ''}`); if (slow === 1 && w.name === ways[0].name && s.good < s.of) process.exitCode = 1; }
    }
  } finally { await b.close(); rmSync(dir, { recursive: true, force: true }); }
}

// The game's page in Chromium, as somebody with one thumb and as somebody with only a keyboard, at 390 x 844 and 1280 x 800; the frames; the saves; the one-page file.
//   node scripts/game/page.check.mjs [part of a row's name] [--pictures <folder>]
// It needs the puppeteer-core of site/ (npm install there) and Chromium: CHROME, or /usr/bin/google-chrome. No server, and nothing in dist/.
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { onePage } from './one-page.mjs';
import { NIGHTS, REST, line as sayRuns, once, sum } from './speed.mjs';

const site = createRequire(fileURLToPath(new URL('../../site/package.json', import.meta.url))); const chrome = process.env.CHROME ?? '/usr/bin/google-chrome';
let puppeteer; try { puppeteer = (await import(pathToFileURL(site.resolve('puppeteer-core')))).default; } catch { console.log('Not run: npm install in site/ first'); process.exit(1); }
if (!existsSync(chrome)) { console.log(`Not run: no Chromium at ${chrome}`); process.exit(1); }
const args = process.argv.slice(2); const at = args.indexOf('--pictures'); const pictures = at < 0 ? null : args.splice(at, 2)[1]; const word = args.find((a) => !a.startsWith('--')); if (pictures) mkdirSync(pictures, { recursive: true });
const dir = mkdtempSync(join(tmpdir(), 'genesis-page-')); const html = await onePage({ big: true }); writeFileSync(join(dir, 'game.html'), html); const url = pathToFileURL(join(dir, 'game.html')).href;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const must = (ok, why) => { if (!ok) throw new Error(why); };
const SIZES = { phone: { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, desk: { width: 1280, height: 800, deviceScaleFactor: 1 } };

/** One page of its own, with nothing saved. `said`: every word it has shown. */
async function fresh(size, query = '?check=1&seed=4', before) {
  const b = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox'] }); const p = await b.newPage(); await p.setViewport(SIZES[size]); const faults = []; const asked = []; const said = new Set(); let shots = 0;
  p.on('pageerror', (e) => faults.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') faults.push(m.text()); }); p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) asked.push(r.url()); }); if (before) await p.evaluateOnNewDocument(before);
  const z = { b, p, faults, asked, said, size,
    async text() { const t = await p.evaluate(() => document.querySelector('.gw')?.innerText ?? ''); for (const l of t.split('\n')) said.add(l.trim()); return t; },
    async until(f, what, seconds = 20, arg) { const end = Date.now() + seconds * 1000; while (Date.now() < end) { if (await p.evaluate(f, arg)) return; await sleep(80); } throw new Error(`${what} never came. On the screen: ${(await z.text()).replace(/\n+/g, ' | ')}`); },
    has: (t, seconds) => z.until((t) => document.querySelector('.gw')?.innerText.includes(t), `"${t}"`, seconds, t),
    /** Where a button is, if a thumb can get at it. */
    async place(t) { return p.evaluate((t) => { const l = [...document.querySelectorAll('.gw button')].filter((e) => `${e.innerText} ${e.getAttribute('aria-label') ?? ''}`.includes(t)); for (const e of l) { const r = e.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2; const top = document.elementFromPoint(x, y); if (e.contains(top)) return { x, y }; } return null; }, t); },
    async press(t) { let c = null; for (let i = 0; i < 60 && !c; i++) { c = await z.place(t); if (!c) await sleep(80); } must(c, `no button "${t}" to get at. On the screen: ${(await z.text()).replace(/\n+/g, ' | ')}`); await p.touchscreen.tap(c.x, c.y); await sleep(120); },
    now: () => p.evaluate(() => { const w = __genesis.world(), q = __genesis.steered(); return { t: w.t, id: q?.id, name: q?.name, at: q && [q.u / 4096, q.v / 4096], load: q?.load ?? {}, felled: w.lands.l0_0.felled.length, zoom: __genesis.engine.cam().zoom, wide: __genesis.engine.isWide(), others: Object.values(w.people).filter((x) => x !== q).map((x) => x.name) }; }),
    async shot(name) { if (pictures) { await p.screenshot({ path: join(pictures, `${size}-${String(++shots).padStart(2, '0')}-${name}.png`) }); } await z.laid(name); },
    /** Every button is 48 a side, whole on the screen, and none is under the pad. Words are not cut off. */
    async laid(where) {
      const bad = await p.evaluate(() => { const pad = document.querySelector('.gen-pad')?.getBoundingClientRect(); const out = []; for (const e of document.querySelectorAll('.gw button')) { if (e.closest('.gs') || !e.offsetParent) continue; const r = e.getBoundingClientRect(); const n = e.innerText.replace(/\n/g, ' ') || e.getAttribute('aria-label'); if (r.width < 47.5 || r.height < 47.5) out.push(`"${n}" is ${Math.round(r.width)} x ${Math.round(r.height)}`);
        if (r.left < 0 || r.right > innerWidth + 0.5 || ((r.top < 0 || r.bottom > innerHeight + 0.5) && !e.closest('.gw-first, .gw-over section, .gw-card'))) out.push(`"${n}" is off the screen`); if (pad && !e.closest('.gw-over, .gw-card, .gw-first, .gw-mid') && r.left < pad.right && r.right > pad.left && r.top < pad.bottom && r.bottom > pad.top) out.push(`"${n}" is under the pad`); if (e.scrollWidth > e.clientWidth + 1) out.push(`"${n}" is cut off`); }
        const card = document.querySelector('.gw-card')?.getBoundingClientRect(); if (card && pad && card.bottom > pad.top + 1 && card.left < pad.right && card.right > pad.left) out.push('the card is over the pad'); return out; }); must(!bad.length, `${where}: ${bad.join('; ')}`);
    },
    async done() { must(!faults.length, `the page complains: ${faults[0]}`); must(!asked.length, `it asks the network for ${asked[0]}`); } };
  await p.goto(url + query); await p.waitForSelector('.gw-first, .gw-head, .gw-mid', { timeout: 30_000 }); return z;
}
const key = (z, k) => z.p.keyboard.press(k);
const named = (z, k) => z.p.evaluate((k) => document.querySelectorAll('.gw-two button span')[k].innerText, k);
/** What can be seen of somebody or a mark: CSS pixels. */
const onScreen = (z, name) => z.p.evaluate((name) => { const e = __genesis.engine, w = __genesis.world(), c = e.cam(); const p = Object.values(w.people).find((q) => q.name === name); const a = e.framer.at(p); return [(a[0] - c.cx) * c.zoom, (a[1] - c.cy) * c.zoom]; }, name);

/** The whole of it with `hand`: how each thing is done. */
async function through(z, hand) {
  await z.p.waitForSelector('.gw-two button'); await sleep(900); await z.shot('first'); const [one, two] = [await named(z, 0), await named(z, 1)]; await hand.choose(one, 'Hardy'); await z.has('Day 1'); await z.until(() => __genesis.engine.cam().zoom >= 2, 'coming down', 15); await sleep(400); await z.shot('close');
  let s = await z.now(); must(s.name === one, `${s.name} is walked with and not ${one}`); must(s.others[0] === two, 'the other one is not there');
  // walking
  const from = s.at; await hand.walk(1200); s = await z.now(); must(Math.hypot(s.at[0] - from[0], s.at[1] - from[1]) > 1.5, 'holding a heading goes nowhere'); await sleep(400); const still = (await z.now()).at; await sleep(400); const after = (await z.now()).at; must(still.join() === after.join(), 'they walk on when it is let go');
  // to a tree, and fell it
  for (let i = 0; i < 14 && !(await z.text()).includes('Fell the tree'); i++) await hand.walk(600, i); await z.has('Fell the tree', 3); const { felled } = await z.now(); await hand.act('Fell the tree'); await z.has('Stop', 5); await sleep(700); await z.shot('felling'); await z.until((n) => __genesis.world().lands.l0_0.felled.length > n, 'a felled tree', 60, felled);
  // lift, and put down
  await hand.act('Pick up wood'); await z.until(() => __genesis.steered().load.wood > 0, 'wood in the arms', 10); await sleep(300); await z.shot('carrying'); const had = (await z.now()).load.wood; await hand.act('Put wood on the ground'); await z.until((n) => (__genesis.steered().load.wood ?? 0) < n, 'less wood in the arms', 10, had);
  // wide, to where the other one is, and on as them
  await hand.wide(); await z.until(() => __genesis.engine.isWide() && document.querySelectorAll('.gw-tag').length > 2, 'the whole valley', 5); await sleep(900); await z.shot('wide'); await hand.goTo(two); await z.until(() => !__genesis.engine.isWide(), 'coming down there', 5); await sleep(900); await hand.pick(two); await z.has(`Be ${two}`, 5); await sleep(250); await z.shot('card'); await hand.be(two); await z.until((n) => __genesis.steered()?.name === n, `being ${two}`, 5, two); await sleep(1000); await z.shot('the-other');
  // the menu, what has happened, and out again
  await hand.menu(); await z.has('A new valley', 4); await sleep(250); await z.shot('menu'); await hand.close(); await z.until(() => !document.querySelector('.gw-over'), 'the menu closing', 4); await hand.news(); await z.has('What has happened', 4); await hand.close(); await z.until(() => !document.querySelector('.gw-over'), 'the news closing', 4);
  // closed, and opened again
  await sleep(300); await z.p.evaluate(() => __genesis.session().store(true)); const before = await z.now(); await z.p.reload(); await z.has('Day 1', 20); await z.until(() => !!__genesis?.steered(), 'the world again', 10); const back = await z.now(); must(back.name === two && back.t >= before.t && back.t < before.t + 200 && back.felled === before.felled, `after opening again: ${JSON.stringify(back)}, before: ${JSON.stringify(before)}`);
  await z.p.evaluate(() => addEventListener('pagehide', () => localStorage.setItem('left-at', String(__genesis.world().t)))); await sleep(1500); await z.p.reload(); await z.has('Day 1', 20); await z.until(() => !!__genesis?.steered(), 'the world a third time', 10); const [left, there] = await z.p.evaluate(() => [Number(localStorage.getItem('left-at')), __genesis.world().t]); must(left > back.t && there >= left && there < left + 200, `closed in the middle at ${left}, opened at ${there}`); await z.text(); await z.done();
  return `one tree felled, wood lifted and put down, ${one} and then ${two}, closed at tick ${before.t} and opened at ${back.t}`;
}
const thumb = (z) => {
  const pad = async () => { const r = await (await z.p.$('.gen-pad')).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; }; const TO = [[1, 0.1], [0.4, -1], [-1, -0.4], [-1, 0.6], [0.2, 1]];
  return { choose: async (n, t) => { await z.press(n); await z.press(t); }, walk: async (ms, i = 0) => { const [x, y] = await pad(); const [dx, dy] = TO[Math.floor(i / 3) % 5]; const h = await z.p.touchscreen.touchStart(x, y); await h.move(x + dx * 34, y + dy * 34); await sleep(ms); await h.end(); },
    act: async (t) => { for (let i = 0; i < 50 && !(await z.place(t)) && !(i > 25 && await z.place('More')); i++) await sleep(100); if (!(await z.place(t))) await z.press('More'); await z.press(t); }, wide: () => z.press('The whole valley'), goTo: async (n) => { const [x, y] = await onScreen(z, n); await z.p.touchscreen.tap(x, y); }, pick: async (n) => { const [x, y] = await onScreen(z, n); await z.p.touchscreen.tap(x, y - 14); }, be: (n) => z.press(`Be ${n}`), menu: () => z.press('Valley menu'), news: () => z.press('Day 1'), close: () => z.press('Close') };
};
const keys = (z) => {
  const KEY = ['ArrowRight', 'ArrowUp', 'KeyA', 'KeyS']; const focus = async (t) => { for (let i = 0; i < 24; i++) { if (await z.p.evaluate((t) => document.activeElement?.closest('button')?.innerText.includes(t) ?? false, t)) return; await key(z, 'Tab'); } throw new Error(`Tab never gets to "${t}"`); };
  return { choose: async (n, t) => { await focus(n); await key(z, 'Space'); await focus(t); await key(z, 'Enter'); }, walk: async (ms, i = 0) => { const k = KEY[Math.floor(i / 3) % 4]; await z.p.keyboard.down(k); await sleep(ms); await z.p.keyboard.up(k); },
    act: async (t) => { await sleep(300); await z.has(t, 5).catch(() => {}); const own = await z.p.evaluate(() => [...document.querySelectorAll('.gw-acts button')].map((e) => e.innerText)); const i = own.findIndex((x) => x.includes(t)); if (i >= 0) { await key(z, i ? 'KeyQ' : 'KeyE'); return; } await key(z, 'KeyF'); await sleep(200); await focus(t); await key(z, 'Enter'); },
    wide: () => key(z, 'KeyV'), goTo: async (n) => { const [x, y] = await onScreen(z, n); for (let i = 0; i < 20; i++) { await key(z, 'Tab'); await sleep(40); const a = await z.p.evaluate(() => { const c = __genesis.engine.cam(), m = __genesis.engine.aim(); return m && [(m.x - c.cx) * c.zoom, (m.y - c.cy) * c.zoom]; }); if (a && Math.hypot(a[0] - x, a[1] - y) < 40) break; } await key(z, 'Enter'); },
    pick: async (n) => { for (let i = 0; i < 6; i++) { await key(z, 'Tab'); await sleep(250); if ((await z.text()).includes(`Be ${n}`)) return; } }, be: () => key(z, 'KeyB'), menu: () => key(z, 'Escape'), news: () => key(z, 'KeyN'), close: () => key(z, 'Escape') };
};
/** Frames in a second for so many seconds, and how long the work of one takes. */
const frames = (z, seconds) => z.p.evaluate((ms) => new Promise((done) => { const l = []; let last = performance.now(); const from = last; const f = (t) => { const n = performance.now(); l.push(n - last); last = n; if (n - from < ms) requestAnimationFrame(f); else { l.sort((a, b) => a - b); done({ fps: (l.length / (n - from)) * 1000, middle: l[l.length >> 1], worst: l[l.length - 1] }); } }; requestAnimationFrame(f); }), seconds * 1000);
const each = async (l) => { const out = []; for (const x of l) out.push(await x()); return out.join('; '); };

/** What the app answers with: the same messages, and the files kept in `localStorage` in place of a disk. */
const APP = `(() => { const out = []; const port = { onmessage: null, postMessage(text) { const m = JSON.parse(text); window.__asked = [...(window.__asked ?? []), m.ask]; let save;
  if (m.ask === 'save') { if (window.__full) { setTimeout(() => port.onmessage?.({ data: JSON.stringify({ v: 1, id: m.id, ok: false, why: 'the disk is full' }) }), 1); return; } localStorage.setItem('app-' + m.name, m.text); }
  if (m.ask === 'load') { const t = localStorage.getItem('app-' + m.name); save = t === null ? null : { text: t, gameVersion: 2, time: '2026-01-02T00:00:00Z', older: false, others: [] }; } if (m.ask === 'handover') window.__handed = m; if (m.ask === 'left') window.__left = true;
  setTimeout(() => port.onmessage?.({ data: JSON.stringify({ v: 1, id: m.id, ok: true, save }) }), 1); } }; window.genesisPhone = port; })();`;

const ROWS = {
  'one thumb, 390 x 844': async () => { const z = await fresh('phone'); try { return [await through(z, thumb(z)), z]; } finally { await z.b.close(); } },
  'keys alone, 1280 x 800': async () => { const z = await fresh('desk'); try { return [await through(z, keys(z)), z]; } finally { await z.b.close(); } },
  'frames, two people by day': async () => [await each([['desk', 50], ['phone', 30]].map(([size, least]) => async () => { const z = await fresh(size); try { await z.press('Hardy'); const n = await named(z, 0); await z.press(n); await z.until(() => __genesis.engine.cam().zoom >= 2, 'coming down', 15); await sleep(1500); if (size === 'phone') await (await z.p.createCDPSession()).send('Emulation.setCPUThrottlingRate', { rate: 4 }); const r = await z.p.evaluate(() => { __genesis.engine.heading.current = 3; }).then(() => frames(z, 5)); must(r.fps >= least, `${size}: ${r.fps.toFixed(1)} a second, ${least} is the least`); return `${size}${size === 'phone' ? ', slowed four times' : ''} ${r.fps.toFixed(0)} a second, worst ${r.worst.toFixed(0)} ms`; } finally { await z.b.close(); } }))],
  'crowds at 390 x 844': async () => { const z = await fresh('phone', '?check=1&speed=1'); try { // every run has to hold, and none is repeated: `speed.mjs` measures the same with more runs
    await z.until(() => !!window.__genesis?.trial, 'the speed page', 10); await once(z.p, NIGHTS[0], 1); const line = await each([...NIGHTS.map((id) => [id, 3]), ['squads-500-day', 1], ['work-100-day', 1]].map(([id, runs]) => async () => { const l = []; for (let i = 0; i < runs; i++) l.push(await once(z.p, id, 5, { wait: 3 })); const s = sum(l);
      must(s.good === s.of, `${id}: ${sayRuns(s)}${s.rest > REST ? '. Something else was at work on the machine' : ''}`); return `${id} ${s.fps.toFixed(0)}, at worst ${s.worst.toFixed(0)}, work ${s.work.toFixed(0)} ms`; })); must(await z.p.evaluate(() => __genesis.engine.stage.spent.land === 0), 'the valley is drawn behind the speed page and counts with it'); return [line]; } finally { await z.b.close(); } },
  'two new games': async () => { const z = await fresh('phone', '?check=1'); try { const seed = () => z.p.evaluate(() => __genesis.world().seed); const a = await seed(); await z.press('Charismatic'); await z.press(await named(z, 1)); await z.has('Day 1'); await z.press('Valley menu'); await z.press('A new valley'); await z.p.waitForSelector('.gw-first'); await sleep(300); const b = await seed(); must(a !== b, `both have the seed ${a}`); return [`seeds ${a} and ${b}`, z]; } finally { await z.b.close(); } },
  'a tap goes, or says why': async () => {
    const z = await fresh('phone', '?check=1&seed=11'); try {
      await z.press(await named(z, 1)); await z.press('Hardy'); await z.until(() => __genesis.engine.cam().zoom >= 2, 'coming down', 15); await sleep(400); let went = 0, said = 0;
      for (let i = 0; i < 24; i++) { const r = await z.p.evaluate(async (i) => { const g = __genesis, s = g.session(), w = g.world(), m = g.steered(), L = w.lands.l0_0.survey; m.load = i % 2 ? { wood: 2 } : {}; const at = (q) => Math.floor(q.v / 4096) * 80 + Math.floor(q.u / 4096); const c = i % 4 === 0 ? L.flow[(i * 37) % L.flow.length] : i % 4 === 3 ? (i * 977 + 311) % (80 * 92) : L.places.over + ((i * 7) % 9) - 80 * (i % 5);
        const wait = (ms) => new Promise((r) => setTimeout(r, ms)); const say = () => document.querySelector('.gw-line')?.innerText ?? ''; g.engine.walkTo(c); await wait(260); const a = say(); g.engine.walkTo(c); await wait(260); const b = say(); s.run(4000); await wait(260); return { c, to: at(m), said: a || b || say() }; }, i); if (r.to === r.c) went++; else { must(r.said, `a tap on cell ${r.c} ends at ${r.to} and nothing is said`); said++; } }
      await z.done(); return [`${went} went there, ${said} said why not`, z];
    } finally { await z.b.close(); } },
  'a button under the finger, and somebody out of the picture': async () => {
    const z = await fresh('phone'); try {
      await z.press(await named(z, 0)); await z.press('Hardy'); await z.until(() => __genesis.engine.cam().zoom >= 2, 'coming down', 15); await z.has('Pick up food', 5); await sleep(700); const first = () => z.p.evaluate(() => document.querySelector('.gw-acts button.main span')?.innerText ?? ''); const was = await first(); const { x, y } = await z.place(was);
      const h = await z.p.touchscreen.touchStart(x, y); await z.p.evaluate(() => { __genesis.steered().load = { food: 1, wood: 1 }; }); await sleep(1300); must(await first() === was, `the button says "${await first()}" under the finger, it said "${was}"`); await h.end(); await z.until((t) => document.querySelector('.gw-acts button.main span')?.innerText !== t, 'the new order once it is let go', 4, was); const next = await first();
      await z.press('The whole valley'); await sleep(900); const bare = await z.p.evaluate(() => { const l = [...document.querySelectorAll('.gw-tag')].map((e) => e.getBoundingClientRect()); for (const x of [330, 60, 345, 45]) for (const y of [560, 520, 600, 300, 250]) if (!l.some((r) => x > r.left - 50 && x < r.right + 50 && y > r.top - 50 && y < r.bottom + 50)) return [x, y]; return [330, 640]; }); await z.p.touchscreen.tap(...bare); await z.has('Back to', 5); must(await z.p.evaluate(() => document.querySelectorAll('.gw-acts button').length) === 1, 'something can be done for somebody who is not to be seen'); await z.press('Back to'); await z.until(() => !document.querySelector('.gw').innerText.includes('Back to'), 'being back', 4); await z.has(next, 4);
      await z.press('Get the two'); await sleep(900); const [gx, gy] = await onScreen(z, (await z.now()).others[0]); must(Math.abs(gx - 195) < 120 && Math.abs(gy - 422) < 200, 'the line at the top does not show its place'); await z.done(); return [`"${was}" held, then "${next}"; hidden while away, and back; the goal is looked at`, z];
    } finally { await z.b.close(); } },
  'a press does what is written on the button, however lately it changed': async () => {
    const z = await fresh('phone'); try {
      await z.press(await named(z, 0)); await z.press('Hardy'); await z.until(() => __genesis.engine.cam().zoom >= 2, 'coming down', 15); await z.has('Pick up food', 5); await sleep(500);
      const l = await z.p.evaluate(async () => { // the page itself presses, in the same moment as the words change: no hand could be quicker
        const e = __genesis.engine; const got = []; let did = null; const { act } = e; e.act = (o) => { did = o.say; }; const main = () => document.querySelector('.gw-acts button.main'); let was = main().innerText;
        const see = new MutationObserver(() => { const b = main(); const says = b?.innerText; if (!says || says === was) return; was = says; did = null; const at = { bubbles: true, pointerId: 5 }; b.dispatchEvent(new PointerEvent('pointerdown', at)); b.dispatchEvent(new PointerEvent('pointerup', at)); b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); got.push([says, did && `${did.key} ${did.with?.what ?? ''}`]); });
        see.observe(document.querySelector('.gw'), { subtree: true, childList: true, characterData: true }); for (let i = 0; i < 12; i++) { __genesis.steered().load = i % 2 ? { food: 1 } : { wood: 1 }; await new Promise((r) => setTimeout(r, 900)); } see.disconnect(); e.act = act; return got; });
      must(l.length >= 8, `the button changed only ${l.length} times`); const no = l.find(([says, did]) => { const what = /food|wood/.exec(says)?.[0]; return !did || !what || !did.endsWith(what); }); must(!no, `"${no?.[0]}" was pressed, and ${no?.[1]} came of it`); await z.done(); return [`${l.length} presses in the moment of the change`, z];
    } finally { await z.b.close(); } },
  'a sheet closed, and closed again, never leaves the game': async () => { // the way back of the browser stands for what lies on top; a blank page is what came before the game
    const z = await fresh('phone'); try {
      await z.press(await named(z, 0)); await z.press('Hardy'); await z.until(() => __genesis.engine.cam().zoom >= 2, 'coming down', 15); await z.has('More', 8); await sleep(400); let n = 0;
      const spot = (sel) => z.p.evaluate((sel) => { const r = [...document.querySelectorAll(sel)].at(-1)?.getBoundingClientRect(); return r ? [r.x + r.width / 2, r.y + r.height / 2] : null; }, sel); const menu = await spot('[aria-label="Menu"], .gw-head button:last-of-type');
      for (const wait of [0, 15, 40, 90, 200, 500, 0, 25]) { await z.press('More'); await sleep(250); await z.p.touchscreen.tap(...menu); await sleep(wait); const open = await z.p.evaluate(() => !!document.querySelector('.gw-over')); if (!open) await z.p.touchscreen.tap(...menu); await sleep(300); for (let i = 0; i < 3; i++) { const x = await spot('.gw-over .x'); if (!x) break; await z.p.touchscreen.tap(...x); await sleep(200); } await sleep(300); must(z.p.url().startsWith('file:') && await z.p.$('.gw-head'), `after ${n} times the game is gone: ${z.p.url()}`); n++; }
      await z.press('More'); await sleep(200); await z.p.evaluate(() => history.back()); await sleep(400); must(await z.p.$('.gw-head') && !(await z.p.$('.gw-over')), 'the way back does not close the sheet'); await z.done(); return [`${n} times, and the way back closes one`, z];
    } finally { await z.b.close(); } },
  'two taps, and a finger lifted from another button': async () => {
    const z = await fresh('phone'); try {
      await z.press(await named(z, 0)); await z.press('Hardy'); await z.until(() => __genesis.engine.cam().zoom >= 2, 'coming down', 15); await z.has('Plait a sack', 8); await sleep(900); const doing = () => z.p.evaluate(() => __genesis.steered().plan?.steps[0]);
      for (const gap of [60, 130, 220]) { const c = await z.place('Plait a sack'); must(c, 'no sack to plait'); await z.p.touchscreen.tap(c.x, c.y); await sleep(gap); await z.p.touchscreen.tap(c.x, c.y); await sleep(350); const s = await doing(); must(s?.do === 'act', `two taps ${gap} ms apart, and they are at ${s?.do ?? 'nothing'}`); await z.press('Stop'); await sleep(1300); }
      await z.press('Plait a sack'); await sleep(500); const stop = await z.place('Stop'); must(stop, 'no Stop'); const h = await z.p.touchscreen.touchStart(stop.x, stop.y); await z.p.evaluate(() => { for (let i = 0; i < 40 && __genesis.steered().plan; i++) __genesis.session().run(100); }); await z.until(() => !__genesis.steered().plan, 'the end of the work', 5); await sleep(700); await h.end(); await sleep(500);
      must(!(await z.p.$('.gw-over')), 'a finger that came down on Stop opened the list'); must(!(await doing()), 'a finger that came down on Stop began something'); await z.done(); return ['three double taps, and Stop let go when it was no longer there', z];
    } finally { await z.b.close(); } },
  'a tap on a name in the wide view goes to its place': async () => {
    const z = await fresh('phone'); const at = { 'The shallows': 'shallows', 'The bog': 'bog', 'The crag': 'crag', 'The far meadow': 'meadow' }; try {
      await z.press(await named(z, 0)); await z.press('Hardy'); await z.until(() => __genesis.engine.cam().zoom >= 2, 'coming down', 15); let n = 0;
      for (const [text, key] of Object.entries(at)) { await z.press('The whole valley'); await sleep(1100); const c = await z.p.evaluate((t) => { const e = [...document.querySelectorAll('.gw-tag.place')].find((q) => q.textContent === t && q.style.visibility !== 'hidden'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, text);
        if (!c) { await z.press('The whole valley').catch(() => z.press('close')); await sleep(900); continue; } await z.p.touchscreen.tap(...c); await sleep(1200);
        const far = await z.p.evaluate((key) => { const q = __genesis.world().lands.l0_0.survey.places[key]; if (q === undefined) return 0; const e = __genesis.engine, m = e.cam(); if (e.isWide()) return 999; return Math.hypot(((q % 80) - 40 + 0.5) * 16 - m.cx - 195 / m.zoom, (Math.floor(q / 80) - 46 + 0.5) * 8 - m.cy - 422 / m.zoom); }, key); must(far < 130, `"${text}" goes ${Math.round(far)} pixels past its place`); n++; if (await z.place('Back to')) await z.press('Back to'); await sleep(700); }
      must(n > 1, 'no names to tap'); await z.done(); return [`${n} names`, z];
    } finally { await z.b.close(); } },
  'one valley in two windows': async () => { // they used to write over each other's copies until none was the one the save spoke of
    const z = await fresh('phone'); try {
      await z.press(await named(z, 0)); await z.press('Hardy'); await z.has('Day 1'); await sleep(1500); await z.p.evaluate(() => __genesis.session().store(true)); const two = await z.b.newPage(); await two.setViewport(SIZES.phone); await two.goto(z.p.url()); await two.waitForSelector('.gw-head', { timeout: 20_000 }); await sleep(500);
      const live = (p) => p.evaluate(async () => { const s = __genesis.session(); s.run(200); const ok = await s.store(true); return { ok, t: s.w.t, other: s.elsewhere() }; }); for (let i = 0; i < 4; i++) { await live(two); await live(z.p); } const a = await live(z.p); const b = await live(two); must(a.other && !a.ok, 'the first window writes on'); must(b.ok && !b.other, 'the second window cannot write');
      await z.p.bringToFront(); await z.has('open in another window', 5); await z.shot('two-windows'); await z.press('open in another window'); await sleep(1500); const c = await live(z.p); must(c.ok && c.t >= b.t, 'it does not go on in the first one'); must((await live(two)).other, 'both write'); await two.close(); await z.p.reload(); await z.has('Day', 20); must(!(await z.text()).includes('cannot be opened'), 'the valley cannot be opened'); must((await z.now()).t >= c.t, 'it is older than it was'); await z.done(); return ['the later one goes on, the other says so and can take it back', z];
    } finally { await z.b.close(); } },
  'the one-page file in an app': async () => {
    const z = await fresh('phone', '?check=1', APP); try {
      await z.until(() => window.__asked.includes('started'), '"started"', 20); await z.press('Adventurous'); await z.press(await named(z, 0)); await z.has('Day 1'); await z.until(() => Object.keys(localStorage).some((k) => k === 'app-worlds'), 'the list of worlds', 10); await sleep(1500); await z.p.evaluate(() => __genesis.session().store(true)); const was = await z.now();
      await z.p.evaluate(() => genesisPhone.onmessage({ data: JSON.stringify({ v: 1, want: 'handover', number: 7 }) })); await z.until(() => window.__handed?.to === 7 && window.__handed.log.startsWith('{') && window.__handed.state.length > 1000, 'a report', 5);
      await z.p.evaluate(() => { window.__full = true; }); await z.p.evaluate(() => __genesis.session().store()); await z.has('could not be saved', 5); await z.shot('refused'); await z.p.evaluate(() => { window.__full = false; return __genesis.session().store(); });
      await z.p.evaluate(() => genesisPhone.onmessage({ data: JSON.stringify({ v: 1, want: 'leaving', number: 8 }) })); await z.until(() => window.__left, '"left"', 2); await z.p.reload(); await z.has('Day 1', 20); const back = await z.now(); must(back.name === was.name && back.t >= was.t, 'the save does not come back'); await z.done();
      // three days away, by the clock of the save
      await z.p.evaluate(() => { __genesis.engine.stop(); for (const k of Object.keys(localStorage)) if (/^app-[a-z0-9]+$/.test(k) && k !== 'app-worlds' && k !== 'app-page') { const s = JSON.parse(localStorage.getItem(k)); s.closedAt -= 3 * 86400e3; localStorage.setItem(k, JSON.stringify(s)); } window.__full = true; }); await z.p.reload(); await z.has('went by', 60); await sleep(300); await z.shot('away'); const later = await z.now(); must(later.t > back.t + 14400, `after three days away only ${later.t - back.t} ticks went by`);
      return [`started, a report, a refused save said, ${was.name} back at tick ${back.t}, and ${((later.t - back.t) / 14400).toFixed(1)} days later after three away`, z];
    } finally { await z.b.close(); } },
};
const said = new Set(); let bad = 0;
try {
  for (const [name, row] of Object.entries(ROWS)) { if (word && !name.includes(word)) continue; const t = performance.now(); try { const [line, z] = await row(); if (z) for (const l of z.said) said.add(l); console.log(`  ${name}: ${line} (${((performance.now() - t) / 1000).toFixed(0)} s)`); } catch (e) { bad++; console.log(`  FAILS ${name}: ${e.message}`); } }
  const wrong = [...said].filter((l) => /\b(you|your|yours|founder|hero|chosen one|lifespan|years? old)\b/i.test(l)); if (said.size) { if (wrong.length) { bad++; console.log(`  FAILS the words: "${wrong[0]}"`); } else console.log(`  the words: ${said.size} lines read, none of them speaks to anybody`); }
} finally { rmSync(dir, { recursive: true, force: true }); }
if (bad) process.exitCode = 1;

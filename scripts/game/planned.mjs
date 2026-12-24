// A small town planned on the page and built by the people: a camp by hand, then ten pieces with a road and a closed fence, watched until they stand, then one thing moved, one put first, and one taken down, in Chromium. By one thumb at 390 x 844, or by a mouse or by keys alone at 1280 x 800.
//   node scripts/game/planned.mjs touch 1 4 [--pictures <folder>]     the valleys 1 to 4, two at a time; with pictures of each step
//   node scripts/game/planned.mjs mouse 1 3                           with a mouse in the plan, and the keys outside it
//   node scripts/game/planned.mjs keys 4 6                            by keys alone
// Every press is one of `hand.mjs` or `plan-by-hand.mjs`: nothing in the world is set by hand, it is read to know where to go, and only the clock is helped on.
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { empty, fence, ringed, road, spots } from './drawn.mjs';
import { firstDays } from './first-days.mjs';
import { PLACES, WALKS, makeHand, sleep } from './hand.mjs';
import { onePage } from './one-page.mjs';
import { makePlanner } from './plan-by-hand.mjs';
import { G, L, middle } from './play.mjs';

const args = process.argv.slice(2); const k = args.indexOf('--pictures'); const pictures = k < 0 ? null : args.splice(k, 2)[1]; const how = args[0] ?? 'touch'; const touch = how === 'touch'; const [from = 1, to = touch ? 30 : 3] = args.slice(1).map(Number);
const site = createRequire(fileURLToPath(new URL('../../site/package.json', import.meta.url))); const chrome = process.env.CHROME ?? '/usr/bin/google-chrome';
let puppeteer; try { puppeteer = (await import(pathToFileURL(site.resolve('puppeteer-core')))).default; } catch { console.log('Not run: npm install in site/ first'); process.exit(1); }
if (!existsSync(chrome)) { console.log(`Not run: no Chromium at ${chrome}`); process.exit(1); }

function steps(h, q, seed) {
  const days = firstDays(h, seed); const { did, heart, toMorning, night, raise, meet, late } = days; const { see, stop, shot, things, run } = h; const marks = () => things('homes/site').filter((x) => x.town); const homes = G.offers.homes; let wanted = null;
  const open = async () => { h.presses++; await q.open(); const t = await h.p.evaluate(() => __genesis.world().t); await sleep(300); if (await h.p.evaluate(() => __genesis.world().t) !== t) await stop('the world goes on while the plan is open'); };
  /** A tap on it, and once more where several things are under the thumb: the page goes on to the next one, and its card says which it is. */
  const grab = async (at, id) => { for (let i = 0; i < 6; i++) { if ((await q.now()).picked === String(id)) return; if (i > 1) did.again = (did.again ?? 0) + 1; await q.pick(at, id); } const n = await q.now(); if (n.picked !== String(id)) { const at2 = await q.at(at); await stop(`six taps at ${at2.map(Math.round)} never pick ${id} but ${n.picked}`); } };
  const camp = async () => { await meet(); for (const x of seed % 2 ? ['basket', 'shelter'] : ['shelter', 'basket']) await raise(x); await shot('camp'); return 'a basket and a shelter'; };

  /** What to draw is thought out beforehand, as somebody would who looks at the picture: the page has to say the same of it. */
  const thought = () => {
    const w = h.w; const near = heart(); const d = empty(); const ways = road(w, d, near, 9) ?? road(w, d, near, 6); if (!ways) return null; const [r] = d.put.splice(0); const all = empty(); all.put.push(r);
    for (const [what, far, inside] of [['store', 5, true], ['barrel', 5, true], ['fire', 5, true], ['sign', 6, true], ['shelter', 6, true]]) spots(w, all, what, 1, near, { far });
    let shut = fence(w, all, near, null, [[5, 9], [6, 11], [8, 13]]); /* else a small yard beside the camp, where the trees leave room for one */ const { ground } = G.gridOf(w, L); for (const c of shut ? [] : ringed(near, 24).filter((c, i) => i % 3 === 0 && ground[c] === '.' && G.sideOf(w, L, c) === G.sideOf(w, L, near))) if ((shut = fence(w, all, c, null, [[2, 4], [2, 7]]))) break; if (!shut) return null; spots(w, all, 'house', seed % 2 + 1, near, { far: 18, least: 7 }); spots(w, all, 'shelter', 1, near, { far: 16, least: 6 }); return { d: all, shut: !!shut };
  };
  const plan = async () => {
    if ((await see()).hour > 15) { await toMorning(); await see(); } const t = thought(); if (!t) await stop('no ground for a road and a fence'); const { d } = t; did.shut = t.shut; await open(); await shot('plan-empty');
    for (const p of d.put) {
      const line = !!p.cells; const said = async () => { const n = await q.now(); const x = n.put.find((x) => x.held) ?? n.held; if (!x) await stop(`nothing in the hand while a ${p.what} is drawn`); if (!did.drag?.includes(p.what)) { (did.drag ??= []).push(p.what); await shot(`drag-${p.what}`); } };
      const got = line ? await q.draw(p.what, p.cells, said) : await q.place(p.what, p.at, said); h.presses++; if (!got) await stop(`the ${p.what} is not in the plan`); if (got.no) await stop(`the ${p.what} at ${p.at ?? p.cells[0]} is red: ${got.no}`); if (!line && got.at !== p.at) { did.slips = (did.slips ?? 0) + 1; }
    }
    if (touch) { /* one step to the side with the small arrows, and back */ const last = (await q.now()).put.filter((x) => !x.cells).at(-1); await grab(last.at, last.key); { await q.arrow('left'); await q.arrow('right'); const now = (await q.now()).put.find((x) => x.key === last.key); if (now?.at !== last.at) await stop('a step to the left and one to the right, and it is elsewhere'); did.arrows = 1; } }
    const n = await q.now(); if (n.put.some((x) => x.no)) await stop(`red in the end: ${n.put.filter((x) => x.no).map((x) => `${x.what} ${x.no}`)}`); if (t.shut && !n.put.some((x) => x.what === 'fence' && x.shut?.length)) await stop('the fence closes nothing on the page'); await shot('plan-full');
    const text = n.text; if (!/wood/i.test(text) || !/stick/i.test(text)) await stop(`the price reads "${text}"`); const before = marks().length; await q.done(); await run(2); await see(); did.marks = marks().length - before; wanted = n.put; if (did.marks < n.put.length) await stop(`${n.put.length} drawn and ${did.marks} marked`); await sleep(300); await shot('marked'); return `${n.put.length} pieces, ${did.marks} marks`;
  };
  /** Whoever is steered eats and sleeps by themselves once they are let alone, and works with the others. */
  const built = async (most = 30) => { const t0 = h.w.t; let half = false; const n = marks().length; for (let i = 0; i < most * 24 && marks().length; i++) { await run(600); await see(); if (!half && marks().length <= n / 2) { half = true; await shot('half-built'); } } if (marks().length) await stop(`${marks().length} marks left after ${most} days: ${JSON.stringify(marks().slice(0, 4).map((x) => [x.n, x.holds]))}, at work ${homes.atWork(h.w, Object.keys(h.w.towns)[0]).length}`); return +((h.w.t - t0) / G.DAY).toFixed(1); };
  const wait = async () => {
    did.days1 = await built(); const has = { fire: 'hands/fire', road: 'homes/road', fence: 'homes/fence', sign: 'homes/sign', barrel: 'homes/barrel', shelter: 'homes/shelter', house: 'homes/house', store: 'life/store' }; for (const x of wanted) if (x.what !== 'fire' && !things(has[x.what]).length) await stop(`no ${x.what} stands`); const cells = wanted.find((x) => x.what === 'road').cells; const on = new Set(things('homes/road').flatMap((x) => x.way?.cells ?? [])); if (cells.some((c) => !on.has(c))) await stop('the road has a hole'); if (did.shut && !things('homes/fence').some((x) => x.bars?.length)) await stop('a closed fence without a gate'); await sleep(400); if (await h.place('Not now')) { await shot('name'); await h.press('Not now'); } await shot('stands'); return `after ${did.days1} days`;
  };
  /** One more piece drawn and moved, one taken out again, one put first, and what stands marked and taken down. */
  const change = async () => {
    if (late(await see())) await toMorning(); await see(); const barrel = things('homes/barrel')[0]; const shelter = things('homes/shelter').at(-1); const d = empty(); for (const least of [5, 14]) if (d.put.length < 2) { spots(h.w, d, 'shelter', 16, heart(), { far: least + 20, least }); d.put = d.put.filter((x) => [barrel, shelter].every((y) => !y || G.apart2(x.at, y.at) > 36)); } const e = empty(); spots(h.w, e, 'sign', 1, heart(), { far: 14, least: 3 }); if (d.put.length < 2) await stop('no ground for two more shelters'); await open();
    const a = await q.place('shelter', d.put[0].at); if (a?.no) await stop(`the new shelter is red: ${a.no}`); if (touch || how === 'mouse') { const m = await q.move(a.at, d.put[1].at); if (m.at === a.at) await stop('a piece pulled elsewhere is where it was'); if (m.no) await stop(`red where it was moved to: ${m.no}`); }
    if (e.put[0]) { const s = await q.place('sign', e.put[0].at); if (!s.no) { const n = (await q.now()).put.length; await grab(s.at, s.key); await q.away(); if ((await q.now()).put.length !== n - 1) await stop('a piece that was erased is still in the plan'); did.erased = 1; } }
    for (const x of [barrel, shelter]) if (x) { await grab(x.at, x.id); await shot(`picked-${x.kind.split('/')[1]}`); await q.away(); } await shot('taking-down'); await q.done(); await run(2); await see(); const down = marks().filter((x) => x.n.down); if (down.length !== [barrel, shelter].filter(Boolean).length) await stop(`${down.length} marked to be taken down`);
    /* the second time: what was put last goes first */ await open(); const news = marks().find((x) => !x.n.down); if (news) { await grab(news.at, news.id); await q.first(); did.first = 1; } await q.done(); await run(2); await see(); if (did.first && homes.atWork(h.w, Object.keys(h.w.towns)[0])[0]?.id !== news.id) await stop('what was put first is not first');
    did.days2 = await built(12); if ([barrel, shelter].some((x) => x && h.w.things[x.id])) await stop('what was to be taken down stands'); await shot('changed'); return `after ${did.days2} days`;
  };
  return { did, camp, plan, wait, change, night };
}

async function play(b, url, seed) {
  const c = await b.createBrowserContext(); const p = await c.newPage(); const t0 = performance.now(); const deviceScaleFactor = pictures ? 2 : 1; await p.setViewport(touch ? { width: 390, height: 844, deviceScaleFactor, isMobile: true, hasTouch: true } : { width: 1280, height: 800, deviceScaleFactor });
  const h = makeHand(p, { keys: !touch, url, seed, pictures }); const s = steps(h, makePlanner(p, touch ? 'thumb' : how), seed); const walk = WALKS[seed % 3]; const where = PLACES[Math.floor(seed / 3) % 3]; const flip = Math.floor(seed / 9) % 2 === 1; const out = { how: touch ? `${walk} ${where}${flip ? ' left' : ''}` : where }; let now = 'begin';
  try {
    await h.begin(['Hardy', 'Charismatic', 'Adventurous'][seed % 3]); await h.ways(walk, where, flip); await h.see(); await h.run(20);
    for (now of ['camp', 'plan', 'wait', 'change']) { out[now] = await s[now](); await h.see(); if (h.faults.length) await h.stop(`the page complains: ${h.faults[0]}`); if (h.wrong.length) await h.stop(`a press did something else: ${h.wrong[0]}`); }
  } catch (e) { await h.shot('fault').catch(() => {}); out.bad = `${now}: ${e.message.slice(0, 700)}${h.faults.length ? `; ${h.faults[0]}` : ''}`; } finally { await c.close(); }
  return { ...out, ...s.did, presses: h.presses, all: Math.round((performance.now() - t0) / 1000) };
}
const dir = mkdtempSync(join(tmpdir(), 'genesis-planned-')); writeFileSync(join(dir, 'game.html'), await onePage({ big: true })); const url = pathToFileURL(join(dir, 'game.html')).href;
const b = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] }); const seeds = Array.from({ length: to - from + 1 }, (_, i) => from + i); const out = [];
try { await Promise.all([0, 1].map(async () => { for (let s = seeds.shift(); s !== undefined; s = seeds.shift()) { const r = await play(b, url, s); out.push({ s, ...r }); console.log(`  ${s}: ${JSON.stringify(r)}`); } })); } finally { await b.close(); rmSync(dir, { recursive: true, force: true }); }
const bad = out.filter((x) => x.bad); const good = out.filter((x) => !x.bad);
console.log(`${bad.length ? 'FAIL' : 'ok  '} a small town planned, built, changed and partly taken down, by ${how} alone: ${good.length} of ${out.length} valleys${good.length ? `; ${middle(good.map((x) => x.marks))} marks, all of it stands after ${middle(good.map((x) => x.days1))} days, the change after ${middle(good.map((x) => x.days2 ?? 0))}; the fence closed in ${good.filter((x) => x.shut).length}; ${middle(good.map((x) => x.all))} s` : ''}${bad.map((x) => `; ${x.s}: ${x.bad}`).join('')}`); if (bad.length) process.exitCode = 1;

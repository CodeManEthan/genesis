// Iron, the forge and the blacksmith on the page, by one thumb at 390 x 844 and by keys alone at 1280 x 800, after a build:
//   node scripts/game/iron-by-hand.mjs touch 10 [folder for pictures] [first seed] [steps, such as bc]
//   node scripts/game/iron-by-hand.mjs keys 3 [folder for pictures]
// (a) a new game, up to the first pickaxe and the first iron; (b) somebody a day before level 5 in toolmaking becomes a blacksmith; (c) a blacksmith, 12 stone and a rock: the forge is marked and built, iron and wood are brought, an axe is made and a tree cut with it; (d) the numbers for tools are set, and somebody takes the better one.
// Step e, only when asked for: all of it in one game, from an empty start.
// The worlds of b, c and d are laid open as saves. What is asked for is read off the screen, and held against the world.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { firstDays } from './first-days.mjs';
import { makeHand, sleep } from './hand.mjs';
import { onePage } from './one-page.mjs';
import { G, L } from './play.mjs';
import { meant } from './press.mjs';
import { openSaved } from './saved.mjs';
import { Settled, T, spotBy } from './settled.mjs';

const [how = 'touch', many = '2', pictures, from = '1', steps = 'abcd'] = process.argv.slice(2); const keys = how === 'keys';
const site = createRequire(fileURLToPath(new URL('../../site/package.json', import.meta.url))); const puppeteer = (await import(pathToFileURL(site.resolve('puppeteer-core')))).default;

/** A town of ten by its store at `hour`, everybody fed and with nothing in their hands. */
function world(seed, hour, holds, change) {
  const p = new Settled(seed).met(); const S = p.store(); S.holds = { ...holds }; S.tools = [];
  for (let i = 0; i < 8; i++) p.put(['life', { do: 'join', name: ['Reed', 'Moss', 'Fern', 'Sorrel', 'Heath', 'Hazel', 'Birch', 'Tansy'][i], born: -400, look: i + 3, trait: G.TRAITS[i % 3], land: L, at: S.at, town: T }]);
  p.to(hour); S.holds = { ...holds }; for (const q of G.peopleOf(p.w)) { p.put(['life', { do: 'move', who: q.id, land: L, at: G.stand(p.w, L, S.at) }]); p.set(q.id, { load: {}, hunger: 0, health: 10, worn: false, squad: q.squad, plan: null }); } change(p, S); p.be(p.a); return p;
}
const SMITH = { aim: 'smith', practice: { smith: 100 } };

async function play(b, url, seed) {
  let h = null; let step = ''; const told = {};
  const page = async (w) => {
    const c = await b.createBrowserContext(); const p = await c.newPage(); await p.setViewport(keys ? { width: 1280, height: 800 } : { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); h?.close(); h = makeHand(p, { keys, url, seed, pictures: pictures && join(pictures, `${how}-${step}`) }); h.close = () => c.close();
    if (w) { await meant(p); await openSaved(p, url, w); await h.hooks(); await sleep(300); }
  };
  const must = (ok, what) => { if (!ok) throw new Error(what); };
  const reads = async (t, q = '.gw-card') => { for (let i = 0; i < 60; i++) { if ((await h.text(q)).includes(t)) return; await sleep(100); } await h.shot('fault'); throw new Error(`"${t}" is not to be read in ${(await h.text(q)).slice(0, 500)}`); };
  const button = (t) => h.p.evaluate((t) => { const e = [...document.querySelectorAll('.gw button')].find((x) => __is(x, t)); return e && { text: e.innerText.replace(/\n+/g, ' | '), gray: e.getAttribute('aria-disabled') === 'true' }; }, t);
  /** One load at a time from a rock, by hand, into the forge. */
  const more = (d) => ({ iron: async () => {
    if (!d().holds((await h.see()).me, 'pickaxe')) await d().empty(); await d().tool('pickaxe'); await d().empty(); const s = await h.see(); const x = h.nearest(h.things('iron/rock').filter((y) => y.n.left > 0 && h.reaches(s.at, y.at) && d().side(y.at) === d().side(s.at)), s.at)[0]; if (!x) await h.stop('no rock to be got to');
    await d().mustGo(x.at, 1.6, 'the rock'); if (!told.rock) { told.rock = 1; await h.shot('rock'); } let ok = null; for (let i = 0; i < 40 && !(ok = await h.act('iron/break')); i++) await h.run(80); /* two of the town may be at it */ if (!ok) await h.stop(`nothing to break at the rock: ${h.why}`); if (told.rock === 1) { told.rock = 2; await h.run(60); await h.shot('breaking'); } await h.over(3000, true); } });
  const days = () => { let d = null; d = firstDays(h, seed, more(() => d), () => true); return d; };
  const bring = async (d, g, n) => { const F = () => h.things('homes/forge')[0]; for (let i = 0; i < 24 && ((await h.see()), (F().holds?.[g] ?? 0) < n); i++) { await d.fetch(g, g === 'iron' ? 1 : 2, (c) => c === F().at); await d.mustGo(F().at, 1.5, 'the forge'); if (!await h.act(`hands/put-forge ${g}`)) await h.stop(`${g} cannot be put in: ${h.why}`); await h.over(200); } await h.see(); must((F().holds?.[g] ?? 0) >= n, `${g} does not get into the forge: ${JSON.stringify([F().holds, h.pressed.slice(-14)])}`); };
  const axe = async (d) => {
    const F = () => h.things('homes/forge')[0]; await bring(d, 'iron', 2); await bring(d, 'wood', 2); await d.night(); await d.mustGo(F().at, 1.5, 'the forge'); await h.shot('ready'); const said = await button('iron/axe'); if (said) must(/2 iron/i.test(said.text) && /2 wood/i.test(said.text), `the price is not on the button: ${said.text}`);
    for (let i = 0; i < 4; i++) { await d.night(); const s = await h.see(); if (s.me.kit?.axe?.level > 1) break; await d.mustGo(F().at, 1.5, 'the forge'); if (!await h.act('iron/axe')) await h.stop(`no axe can be made: ${h.why}`); await h.run(120); if (!i) await h.shot('forging'); await h.over(4000); }
    const s = await h.see(); must(s.me.kit?.axe?.level > 1, 'no iron axe after four tries'); await h.card(s.me.id); await reads('Iron axe:'); await h.shot('axe'); await h.shut(); const was = s.me.kit.axe.left; await d.empty(); const t = d.trees().filter(([, at]) => d.side(at) === d.side(s.at) && h.reaches(s.at, at)).sort((x, y) => G.apart2(x[1], s.at) - G.apart2(y[1], s.at)).slice(0, 6); let cut = null; for (const [, at] of t) { await d.night(); await h.goTo(at, 1.6); if ((cut = await h.act('hands/fell'))) break; } must(cut, 'no tree can be cut'); await h.over(1500); const now = await h.see(); must((now.me.kit?.axe?.left ?? 0) === was - 1, 'the axe is no more worn after a tree');
  };
  try {
    if (steps.includes('a')) { step = 'a'; await page(null); await h.begin(['Adventurous', 'Hardy', 'Charismatic'][seed % 3]); const d = days(); await d.tool('pickaxe'); const s = await h.see(); must(d.holds(s.me, 'pickaxe'), 'no pickaxe'); await h.shot('pickaxe'); await d.fetch('iron', 1); const now = await h.see(); must(now.me.load.iron === 1, 'no iron in the hands'); await h.shot('iron'); told.a = `day ${G.dayOf(h.w.t) + 1}, ${h.presses} presses`; }

    if (steps.includes('b')) { step = 'b'; const q = world(seed, 5, { food: 60, wood: 20 }, (p) => { p.set(p.b, { aim: 'smith', practice: { smith: 40 } }); p.w.people[p.b].today = { smith: 7000 }; }); await page(q.w); await h.see(); await h.card(q.b); await reads('Learning to be a blacksmith. Toolmaking 4 of 5'); await h.shot('before'); await h.shut(); for (let i = 0; i < 40 && h.w.people[q.b].practice.smith < 48; i++) { await h.run(60); await h.see(); } must(h.w.people[q.b].practice.smith >= 48, 'never level 5'); await h.shot('told'); await h.card(q.b); await reads('Blacksmith, level 5'); await h.shot('blacksmith'); }

    if (steps.includes('c')) { step = 'c'; const q = world(seed, 7, { food: 60, wood: 20, stone: 14 }, /* the twelve, and two that somebody else may take first */ (p) => p.set(p.a, SMITH)); await page(q.w); await h.see(); const d = days(); await d.raise('forge'); await d.empty(); await axe(d); told.c = `day ${G.dayOf(h.w.t) + 1}`; }

    if (steps.includes('d')) {
      step = 'd'; let cutter = null; const q = world(seed, 7, { food: 60, wood: 30, stone: 6 }, (p, S) => { p.give('work/keep', { town: T, what: 'wood', n: 200 }, 'u1').run(1); /* or there would be wood enough, and nobody would need an axe */ p.set(p.b, SMITH); cutter = G.peopleOf(p.w).at(-1).id; for (const x of G.peopleOf(p.w)) if (x.id !== p.a && x.id !== p.b) p.set(x.id, { aim: 'builder', practice: { builder: 60 }, hand: null, belt: ['axe'], kit: { axe: { level: 1, left: 9 } } }); const at = spotBy(p, 'forge'); p.put(['homes', { do: 'thing', kind: 'homes/forge', land: L, at, more: { town: T, room: 12, holds: { iron: 5, wood: 6 } } }]); void S; });
      void cutter; await page(q.w); const S = (await h.see(), h.things('life/store')[0]); await h.goTo(S.at, 2.5); const open = async () => { if (keys) { /* the wide view, from mark to mark, and Enter on the town; K steps into its card */ for (let i = 1; i < 8; i++) { await h.key('KeyV'); await sleep(700); for (let k = 0; k < i; k++) { await h.key('Tab'); await sleep(80); } await h.key('Enter'); await sleep(900); if ((await h.text('.gw-card')).includes('Axes:')) { await h.key('KeyK'); await sleep(200); return; } await h.shut(); } } else for (let i = 0; i < 16; i++) { await h.shut(); await sleep(400); const [x, y] = await h.p.evaluate((c) => { const e = __genesis.engine, k = e.cam(); return [(((c % 80) - 39.5) * 16 - k.cx) * k.zoom, ((Math.floor(c / 80) - 45.5) * 8 - 6 - k.cy) * k.zoom]; }, S.at); await h.tap(x + [0, 8, -8, 0, 22, -22, 30, -30][i % 8], y - [0, 6, 12, 18, 4, 10, -6, 2][i % 8]); await sleep(350); if ((await h.text('.gw-card')).includes('Axes:')) return; } await h.shot('fault'); throw new Error('the card of the town does not open'); };
      await open(); await reads('Axes:'); await h.press('more-axe'); await sleep(200); await h.press('more-axe'); await sleep(400); await h.see(); const n = G.offers.iron.linesOf(h.w, T).find((l) => l.what === 'axe').n; must(n === 3, `the number for axes is ${n} and not 3`); await reads('Axes: 0 of 3'); await h.p.evaluate(() => document.querySelector('.ir')?.scrollIntoView({ block: 'center' })); await h.shot('numbers'); await h.shut();
      const has = () => G.peopleOf(h.w).find((x) => x.id !== q.a && x.id !== q.b && x.kit?.axe?.level > 1); for (let i = 0; i < 200 && !has(); i++) { await h.run(100); await h.see(); } const x = has(); must(x, 'nobody takes the better axe'); await h.card(x.id); await reads('Iron axe:'); await h.shot('better'); told.d = `day ${G.dayOf(h.w.t) + 1}`;
    }

    if (steps.includes('e')) {
      step = 'e'; await page(null); await h.begin(['Adventurous', 'Hardy', 'Charismatic'][seed % 3]); const d = days(); await h.see(); const { id } = (await h.see()).me; await h.card(id); await h.press('Choose profession'); await reads('Makes tools, works a forge'); await h.shot('choice'); await h.press('Blacksmith'); await h.shut(); const today = async () => ((await h.see()).me.today.smith ?? 0); const five = () => (h.w.people[id].practice.smith ?? 0) >= 48;
      const learn = async () => { for (let k = 0; k < 2 && await today() < 7200 && !five(); k++) { if (((await h.see()).me.load.stone ?? 0) > 2) await d.empty(); const s = await h.see(); const what = ['axe', 'pickaxe', 'mallet', 'spear'].find((t) => !d.holds(s.me, t)); if (what) { await d.tool(what); continue; } const S = h.nearest(h.things('life/store').filter((x) => h.reaches(s.at, x.at) && G.filled(x) + 1 <= x.room), s.at)[0]; if (!S) { /* full: another basket */ await d.raise('basket'); continue; } await d.mustGo(S.at, 1.5, 'the basket'); const away = async () => await h.act('Put away spear') || await h.act('Put away hammer'); let put = await away(); /* with much else to do right there the button is not among those that are shown: a step to the side */ for (const c of [2, -2, 160, -160].map((k) => S.at + k)) if (!put && await h.goTo(c, 1)) put = await away(); if (!put) await h.stop(`no tool can be put into ${JSON.stringify([S.n, S.room, S.holds, S.tools])}: ${h.why}`); const lost = ['mallet', 'spear'].find((t) => !d.holds(h.w.people[id], t)) ?? 'spear'; for (let i = 0; i < 6; i++) { await d.night(); const q = await h.see(); if (d.holds(q.me, lost)) break; if (!q.me.load.stone) { if ((q.me.load.withies ?? 0) > 6) await d.empty(); await d.fetch('stone', 1, undefined, ['withies']); continue; } if (!q.me.load.withies) { await d.fetch('withies', 1, undefined, ['stone']); continue; } await h.act(`hands/${lost}`); await h.over(400); } } };
      await learn(); await d.meet(); await d.raise('basket'); await d.raise('shelter'); await learn(); await d.raise('forge'); for (let i = 0; i < 12; i++) { await h.see(); if (five()) break; await learn(); await d.fill().catch((e) => { throw e; }); if (await today() >= 7200 || !five()) await d.toMorning(); } must(five(), `no level 5 after twelve days: ${JSON.stringify([h.w.people[id].practice, h.w.people[id].kit, h.things('life/store').map((x) => [x.n, x.holds, x.tools?.length]), h.pressed.slice(-30)])}`); await h.card(id); await reads('Blacksmith, level 5'); await h.shot('blacksmith'); await h.shut(); await axe(d); told.e = `day ${G.dayOf(h.w.t) + 1}, ${h.presses} presses`;
    }
    if (h.faults.length) throw new Error(`the page complains: ${h.faults[0]}`); if (h.wrong.length) throw new Error(`a button did something else: ${h.wrong[0]}`); await h.close(); return { ok: true, ...told };
  } catch (e) { const why = h?.trace ? ` ${JSON.stringify(h.trace.last?.slice(-3))}` : ''; await h?.close().catch(() => {}); return { bad: `${step}: ${e.message}${why}`.slice(0, 2600), ...told }; }
}

const dir = mkdtempSync(join(tmpdir(), 'genesis-iron-')); writeFileSync(join(dir, 'game.html'), await onePage({ big: true })); const url = pathToFileURL(join(dir, 'game.html')).href;
const b = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const seeds = Array.from({ length: Number(many) }, (_, i) => i + Number(from)); const all = seeds.length; let good = 0; const lane = async () => { while (seeds.length) { const s = seeds.shift(); const r = await play(b, url, s); if (r.ok) good++; else process.exitCode = 1; console.log(`  ${s}: ${JSON.stringify(r)}`); } };
await Promise.all([lane(), lane()]); await b.close(); rmSync(dir, { recursive: true, force: true }); console.log(`${good === all ? 'ok   ' : 'FAIL '}iron, a blacksmith, a forge and the numbers for tools, by ${keys ? 'keys' : 'touch'} alone: ${good} of ${all}`);

// A deer from the first look to the meat, and somebody found, asked, given what they want and led home, in Chromium. By one thumb at 390 x 844, or by keys alone at 1280 x 800.
//   node scripts/game/tribe.mjs touch 1 30 [--pictures <folder>]     the valleys 1 to 30, two at a time; with pictures of each step
//   node scripts/game/tribe.mjs keys 1 6 [--steps]                   and each press and each way as it goes, with the hour
// Every press is one of `hand.mjs`: nothing in the world is set by hand, it is read to know where to go, and only the clock is helped on.
// The number of the valley says how it is played: how to walk, where the buttons are, which of the two, near the deer by the button or a few steps at a time, and whose trade is looked for first.
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PLACES, WALKS, around, makeHand, sleep } from './hand.mjs';
import { onePage } from './one-page.mjs';
import { G, L, middle } from './play.mjs';

const args = process.argv.slice(2); const k = args.indexOf('--pictures'); const pictures = k < 0 ? null : args.splice(k, 2)[1];
const told = args.indexOf('--steps'); if (told >= 0) args.splice(told, 1); const keys = args[0] === 'keys'; const [from = 1, to = keys ? 6 : 30] = args.slice(1).map(Number); const { apart2, openAt, sideOf } = G; const dist = (a, b) => Math.sqrt(apart2(a, b));
const site = createRequire(fileURLToPath(new URL('../../site/package.json', import.meta.url))); const chrome = process.env.CHROME ?? '/usr/bin/google-chrome';
let puppeteer; try { puppeteer = (await import(pathToFileURL(site.resolve('puppeteer-core')))).default; } catch { console.log('Not run: npm install in site/ first'); process.exit(1); }
if (!existsSync(chrome)) { console.log(`Not run: no Chromium at ${chrome}`); process.exit(1); }

const WANTS = { builder: 'wood', hunter: 'meat', fisher: 'fish', forager: 'food' }; const TRADES = Object.keys(WANTS);

function steps(h, seed) {
  const { see, act, goTo, over, run, till, stop, shot, things, nearest, reaches } = h; const did = { nights: 0, throws: 0, ran: 0 };
  const side = (c) => sideOf(h.w, L, c); const his = (c) => !!G.offers.boar.minds(h.w, L, c); const load = (s, g) => s.me.load[g] ?? 0;
  const mustGo = async (c, near, what, until) => { if (!await goTo(c, near, until)) await stop(`no way to ${what} at ${c}; ${h.last?.slice(-4).join(', ')}`); };
  const late = (s) => s.hour >= 18.6 || s.hour < 6;
  /** Down for the night where the button says, in a bed or by a fire, and up in the morning. */
  const night = async () => {
    let s = await see(); if (!late(s)) return false; if (await h.place('stop')) await h.press('stop'); if (s.hour > 18 && s.hour < 19) await till(19); s = await see(); if (!s.me.plan && !await act('homes/lie|hands/rest')) await stop('nowhere to lie down');
    for (let i = 0; i < 12; i++) { const up = await h.p.evaluate(() => { for (let i = 0; i < 20; i++) { const w = __genesis.world(); const hour = (7 + w.t / 600) % 24; if (hour >= 6 && hour < 18 && !__genesis.steered()?.plan) return true; __genesis.session().run(40); } return false; }); await sleep(60); if (up) break; }
    s = await see(); if (late(s)) await stop(`not up in the morning, but at ${s.hour.toFixed(1)}`); did.nights++; return true;
  };
  const morning = async (hour) => { const s = await see(); if (late(s)) await night(); else if (s.hour > hour) { await till(19); await night(); } };
  const empty = async (but) => { for (let i = 0; i < 4; i++) { const { me } = await see(); const g = Object.keys(me.load).find((x) => x !== but && me.load[x]); if (!g) return; if (!await act(`hands/put ${g}`)) await stop(`the ${g} cannot be put down`); await over(200); } };
  /** So many loads into the arms, as anybody gets them alone: from what lies about, from a tree, out of the woods or out of the water. */
  const fetch = async (g, n) => {
    for (let i = 0; i < 12; i++) {
      await night(); if ((await see()).me.plan) await over(6000, true); /* the last of it may take longer */ await night(); let s = await see(); if (load(s, g) >= n) return; await empty(g); s = await see();
      const x = nearest([...things('life/store'), ...things('hands/heap')].filter((x) => (x.holds?.[g] ?? 0) > 0 && !his(x.at) && side(x.at) === side(s.at) && reaches(s.at, x.at)), s.at)[0]; if (x && dist(x.at, s.at) < 40) { await mustGo(x.at, 1.5, `the ${g}`); if (await act(`hands/lift ${g}`)) { await over(400); continue; } }
      if (g === 'food') { const q = around(s.at, 196).find((q) => openAt(h.w, L, q) && !his(q) && reaches(s.at, q) && G.gridOf(h.w, L).ground[q] === 'w') ?? h.w.lands[L].survey.trees.map((t) => t[1]).filter((q) => openAt(h.w, L, q) && !his(q) && G.gridOf(h.w, L).ground[q] === 'w' && reaches(s.at, q)).sort((a, b) => apart2(a, s.at) - apart2(b, s.at))[0]; if (q === undefined) await stop('no woods to pick in'); await mustGo(q, 0.5, 'the woods'); if (!await act('hands/forage')) await stop('no berries in the woods'); await over(2500, true); continue; }
      if (g === 'fish') { const r = nearest(things('jobs/reach').filter((x) => Number(x.n.left) > 0 && reaches(s.at, x.at) && side(x.at) === side(s.at)), s.at)[0]; if (!r) await stop('no place to fish'); await mustGo(r.at, 1.5, 'the water'); if (!await act('jobs/line')) await stop('no fishing here'); await over(3000, true); continue; }
      if (g === 'meat') { await hunt(); continue; }
      const { thicket, narrows } = h.w.lands[L].survey.places; const tree = h.w.lands[L].survey.trees.filter(([id, at, tall]) => tall && !h.w.lands[L].felled.includes(id) && side(at) === side(s.at) && reaches(s.at, at) && (thicket === undefined || apart2(at, thicket) > 60) && (narrows === undefined || apart2(at, narrows) > 64)).sort((a, b) => apart2(a[1], s.at) - apart2(b[1], s.at))[0]; if (!tree) await stop('no tree left');
      await mustGo(tree[1], 1.6, 'a tree'); if (!await act('hands/fell')) { await goTo(tree[1], 0.9); if (!await act('hands/fell')) await stop('a tree that cannot be felled'); } await over(1500);
    } await stop(`no ${n} ${g} after twelve tries`);
  };
  /** Deer on this bank and where each of them is, the nearest first. */
  const deer = (s) => things('deer/deer').filter((x) => !x.n.down && side(x.at) === side(s.at)).map((x) => ({ x, ...G.deer.whereAt(h.w, x) })).filter((q) => reaches(s.at, q.c)).sort((a, b) => apart2(a.c, s.at) - apart2(b.c, s.at));

  const armed = async () => { let s = await see(); if (s.me.hand === 'spear' || s.me.belt?.includes('spear')) return; await fetch('wood', 1); if (!await act('hands/spear')) await stop('no spear can be made'); await over(400); s = await see(); if (s.me.hand !== 'spear' && !s.me.belt?.includes('spear')) await stop('a spear was made, and nobody has it'); await empty(); };
  /** What stands on the buttons in the end: to throw, or to sneak closer. They follow the deer a moment later. */
  const which = async () => { for (let i = 0; i < 10; i++) { for (const t of ['deer/throw', 'deer/sneak']) if (await h.place(t, true)) return t; await sleep(80); } return null; };
  /** From where they are seen to the meat in the arms. Two loads are all that most can carry: then the hide lies at their feet. */
  const hunt = async () => {
    await armed(); await empty(); const byHand = Math.floor(seed / 2) % 2 === 1; const tries = did.throws;
    for (let i = 0; i < 90; i++) {
      await night(); let s = await see(); if (load(s, 'meat') >= 2) { const lies = things('hands/heap').some((x) => x.holds?.hide && dist(x.at, s.at) <= 3); if (did.throws > tries && !load(s, 'hide') && !lies) await stop('meat, and no hide in the arms or at their feet'); await shot('meat'); return byHand ? 'step by step' : 'by the button'; } if (did.throws - tries > 9) break; if (s.hour > 17.8) { await morning(17); s = await see(); }
      const l = deer(s); const q = l.find((x) => x.pose !== 'run'); if (!q) { if (!l.length && !things('deer/deer').length) await stop('no deer anywhere'); await run(100); continue; }
      const d = dist(q.c, s.at); if (d > 13.5) { const w0 = await see(); await mustGo(q.c, 13, 'the deer', async () => { const n = deer(await see()).find((x) => x.x.id === q.x.id); return !n || dist(n.c, G.placeOf(h.w, h.w.people[w0.me.id])) <= 13.5; }); if (!did.seen) { did.seen = 1; await shot('deer-seen'); } continue; }
      const on = await which(); if (on === 'deer/throw') { await shot('near'); if (!await act('deer/throw')) continue; did.throws++; const t = h.w.t; await over(100); await see(); const told = h.w.news.filter((n) => n.t >= t && /^deer\/(hit|hit-rest|miss)$/.test(n.say.key)).at(-1); if (told) { const line = told.say.key === 'deer/miss' ? 'Missed' : 'got a deer'; let on = false; for (let i = 0; i < 15 && !(on = (await h.text()).includes(line)); i++) await sleep(80); if (!on) await stop(`"${line}" is not to be read after a throw`); } await shot('thrown'); await run(20); continue; }
      if (byHand && d > 5.5) { /* a few steps, and still until it eats again */ const up = () => G.deer.alarm(h.w, L, String(q.x.n.g)); await see(); if (up() > 0) { await run(20); continue; } /* a tap further on would be a walk right up to them */ const at = s.at; const end = G.stand(h.w, L, q.c); let to = at; for (let g = 0; g < 60_000 && to !== end && dist(to, at) < 1.9; g += 200) to = G.along(h.w, L, at, end, g); await goTo(to, 0.5, async () => dist(G.placeOf(h.w, (await see()).me), at) >= 1.5 || up() >= 3); await run(30); await see(); if (deer({ at }).find((x) => x.x.id === q.x.id)?.pose === 'run') did.ran++; continue; }
      if (!await act('deer/sneak')) { await run(20); continue; } if (!did.sneaks) { did.sneaks = 1; await run(30); await shot('sneaking'); } await over(900);
    } await stop(`no deer after ${did.throws} throws`);
  };

  const find = async () => {
    let s = await see(); const all = () => things('family/loner').filter((x) => reaches(h.w ? G.placeOf(h.w, s.me) : 0, x.at)); const want = TRADES[seed % 4]; const l = nearest(all(), s.at); const x = l.find((x) => x.n.trade === want) ?? l[0]; if (!x) await stop('nobody can be reached'); const { name, trade, wants } = x.n; const good = WANTS[trade]; did.who = `${trade}${side(x.at) !== side(s.at) ? ' over the river' : ''}`;
    const now = () => h.w.things[x.id]; const to = async () => { /* on a day of high water nobody gets over the river: the next morning they do */ for (let i = 0; i < 3 && things('river/high').length && !reaches((await see()).at, now().at); i++) { if (!late(await see())) await till(19); await night(); } for (let i = 0; i < 6; i++) { await mustGo(now().at, 2.5, name, async () => { const { at } = await see(); return apart2(at, now().at) <= 7; }); if (apart2((await see()).at, now().at) <= 11) return; } await stop(`${name} is never reached`); };
    await empty(good); if (side(x.at) !== side(s.at)) await morning(9); else await morning(15); await to(); await run(6); await shot('found'); if (!await act('family/ask')) await stop(`nothing to ask ${name}`); await run(4); await see(); if (now().n.asked !== 1) await stop('asked, and nothing was said'); await sleep(300); await shot('asked');
    /* over the river it may be there or at home */ await fetch(good, wants); s = await see(); if (side(now().at) !== side(s.at) && s.hour > 12) { await morning(9); await fetch(good, wants); } await to(); await run(4); await shot('with-it'); const n = Object.keys(h.w.people).length; const said = await act('family/give'); if (!said) await stop(`nothing can be given to ${name}`); await over(200); await see(); await sleep(300); await shot('comes-along');
    if (Object.keys(h.w.people).length !== n + 1) await stop(`"${said}", and nobody came`); const q = Object.values(h.w.people).find((p) => p.name === name); if (q.town !== h.w.people[s.me.id].town || !q.squad || q.squad !== h.w.people[s.me.id].squad) await stop(`${name} does not follow`);
    /* home */ await night(); s = await see(); const { at } = h.w.things[h.w.towns[s.me.town].store]; await mustGo(at, 2.5, 'home'); for (let i = 0; i < 20 && (await see(), dist(G.placeOf(h.w, h.w.people[q.id]), at)) > 7; i++) await run(30); if (dist(G.placeOf(h.w, h.w.people[q.id]), at) > 7) await stop(`${name} is not home`); await shot('home'); return said;
  };
  return { did, hunt, find };
}

async function play(b, url, seed) {
  const c = await b.createBrowserContext(); const p = await c.newPage(); const t0 = performance.now(); const deviceScaleFactor = pictures ? 2 : 1; await p.setViewport(keys ? { width: 1280, height: 800, deviceScaleFactor } : { width: 390, height: 844, deviceScaleFactor, isMobile: true, hasTouch: true });
  const h = makeHand(p, { keys, url, seed, pictures });
  if (told >= 0) for (const k of ['act', 'goTo', 'shot']) { const f = h[k]; h[k] = async (...a) => { const t = performance.now(); const r = await f(...a); const me = h.w && Object.values(h.w.people).find((q) => q.by === 'u1'); console.log(`    ${seed} ${((t - t0) / 1000).toFixed(0)}s+${((performance.now() - t) / 1000).toFixed(1)} ${h.w ? `day ${(h.w.t / G.DAY).toFixed(2)} at ${me && G.placeOf(h.w, me)}` : ''} ${k} ${a.filter((x) => typeof x !== 'function').join(' ')}: ${r}${r === null ? ` | ${(await h.text('.gw-acts')).slice(0, 200)} | ${JSON.stringify([me.hand, me.belt, me.load, me.plan?.why])}` : ''}`); return r; }; }
  const s = steps(h, seed); const walk = WALKS[seed % 3]; const where = PLACES[Math.floor(seed / 3) % 3]; const flip = Math.floor(seed / 9) % 2 === 1; const out = { how: keys ? where : `${walk} ${where}${flip ? ' left' : ''}`, days: {} }; let now = 'begin';
  try {
    await h.begin(['Hardy', 'Charismatic', 'Adventurous'][seed % 3]); await h.ways(walk, where, flip); await h.see(); await h.run(20);
    for (now of ['hunt', 'find']) { out[now] = await s[now](); await h.see(); out.days[now] = +(h.w.t / G.DAY).toFixed(1); if (h.faults.length) await h.stop(`the page complains: ${h.faults[0]}`); if (h.wrong.length) await h.stop(`a press did something else: ${h.wrong[0]}`); }
  } catch (e) { await h.shot('fault').catch(() => {}); out.bad = `${now}: ${e.message.slice(0, 700)}${h.faults.length ? `; ${h.faults[0]}` : ''}`; } finally { await c.close(); }
  return { ...out, ...s.did, presses: h.presses, all: Math.round((performance.now() - t0) / 1000) };
}
const dir = mkdtempSync(join(tmpdir(), 'genesis-tribe-')); writeFileSync(join(dir, 'game.html'), await onePage({ big: true })); const url = pathToFileURL(join(dir, 'game.html')).href;
const b = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] }); const seeds = Array.from({ length: to - from + 1 }, (_, i) => from + i); const out = [];
try { await Promise.all([0, 1].map(async () => { for (let s = seeds.shift(); s !== undefined; s = seeds.shift()) { const r = await play(b, url, s); out.push({ s, ...r }); console.log(`  ${s}: ${JSON.stringify(r)}`); } })); } finally { await b.close(); rmSync(dir, { recursive: true, force: true }); }
const bad = out.filter((x) => x.bad); const good = out.filter((x) => !x.bad);
console.log(`${bad.length ? 'FAIL' : 'ok  '} a hunt, and somebody led home, by ${keys ? 'keys' : 'touch'} alone: ${good.length} of ${out.length} valleys${good.length ? `; the meat after ${middle(good.map((x) => x.days.hunt))} days and ${middle(good.map((x) => x.throws))} throws, home with somebody after ${middle(good.map((x) => x.days.find))}, ${middle(good.map((x) => x.presses))} presses, ${middle(good.map((x) => x.all))} s` : ''}${bad.map((x) => `; ${x.s}: ${x.bad}`).join('')}`); if (bad.length) process.exitCode = 1;

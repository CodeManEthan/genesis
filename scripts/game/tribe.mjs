// From the first screen with nothing made: the two together, a basket and a shelter, a deer from the first look to raw meat and the fire, somebody found, asked, given what they want and led home, and then houses and food until the first child is born, in Chromium. By one thumb at 390 x 844, or by keys alone at 1280 x 800.
//   node scripts/game/tribe.mjs touch 1 30 [--pictures <folder>]     the valleys 1 to 30, two at a time; with pictures of each step
//   node scripts/game/tribe.mjs keys 1 6 [--steps]                   and each press and each way as it goes, with the hour
// Every press is one of `hand.mjs`: nothing in the world is set by hand, it is read to know where to go, and only the clock is helped on.
// The number of the valley says how it is played: how to walk, where the buttons are, which of the two, near the deer by the button or a few steps at a time, and whose trade is looked for first.
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { firstDays } from './first-days.mjs';
import { PLACES, WALKS, makeHand, sleep } from './hand.mjs';
import { onePage } from './one-page.mjs';
import { G, L, middle } from './play.mjs';

const args = process.argv.slice(2); const k = args.indexOf('--pictures'); const pictures = k < 0 ? null : args.splice(k, 2)[1];
const told = args.indexOf('--steps'); if (told >= 0) args.splice(told, 1); const keys = args[0] === 'keys'; const [from = 1, to = keys ? 6 : 30] = args.slice(1).map(Number); const { apart2 } = G; const dist = (a, b) => Math.sqrt(apart2(a, b));
const site = createRequire(fileURLToPath(new URL('../../site/package.json', import.meta.url))); const chrome = process.env.CHROME ?? '/usr/bin/google-chrome';
let puppeteer; try { puppeteer = (await import(pathToFileURL(site.resolve('puppeteer-core')))).default; } catch { console.log('Not run: npm install in site/ first'); process.exit(1); }
if (!existsSync(chrome)) { console.log(`Not run: no Chromium at ${chrome}`); process.exit(1); }

const WANTS = { builder: 'wood', hunter: 'meat', fisher: 'fish', forager: 'food' }; const TRADES = Object.keys(WANTS);

function steps(h, seed) {
  const { see, act, goTo, over, run, till, stop, shot, things, nearest, reaches } = h;
  /** Out of the water, a fish at a time. */
  const fish = async () => { const s = await see(); const r = nearest(things('jobs/reach').filter((x) => Number(x.n.left) > 0 && reaches(s.at, x.at) && side(x.at) === side(s.at)), s.at)[0]; if (!r) await stop('no place to fish'); await mustGo(r.at, 1.5, 'the water'); if (!await act('jobs/line')) await stop('no fishing here'); await over(3000, true); };
  const days = firstDays(h, seed, { meat: () => hunt(), fish }); const { did, load, side, late, heart, night, toMorning, tool, fetch, meet, raise } = days; Object.assign(did, { throws: 0, ran: 0, fires: 0 });
  const mustGo = async (c, near, what, until) => { if (!await goTo(c, near, until)) await stop(`no way to ${what} at ${c}; ${h.last?.slice(-4).join(', ')}`); };
  /** Everything but this out of the arms. */
  const empty = async (but) => { for (let i = 0; i < 4; i++) { const { me } = await see(); const g = Object.keys(me.load).find((x) => x !== but && x !== 'seed' && me.load[x]); if (!g) return; if (!await act(`hands/put ${g}`)) await stop(`the ${g} cannot be put down`); await over(200); } };
  const burning = (s) => things('hands/fire').filter((x) => x.light && (x.light.to < 0 || x.light.to > h.w.t + 300) && side(x.at) === side(s.at) && reaches(s.at, x.at)); const roofs = (s) => things('homes/shelter').filter((x) => reaches(s.at, x.at) && dist(x.at, s.at) < 45);
  /** Nobody lies down in the open: whoever is late in the day far from a roof with room in it gets sticks for a fire, and some to lay beside it. True when something was done for it. */
  const camped = async () => {
    const s = await see(); if (s.hour < 15.5 || late(s) || (roofs(s).length && Object.keys(h.w.people).length <= 2) || burning(s).some((x) => dist(x.at, s.at) < 20 && x.light.to > h.w.t + 4000)) return false; await empty(); await fetch('withies', 8); if ((await see()).hour > 18.6) return true; if (!await act('hands/fire')) await stop(`no fire for the night: ${h.why}`); await over(400); await empty(); did.fires++; await till(19); await night(); return true;
  };
  const morning = async (hour) => { const s = await see(); if (late(s)) await night(); else if (s.hour > hour) { if (!await camped()) await toMorning(); } };

  /** From the first screen: the two are brought together, and there is a basket and a roof for two. */
  const camp = async () => { await meet(); for (const x of seed % 2 ? ['basket', 'shelter'] : ['shelter', 'basket']) await raise(x); await shot('camp'); return 'a basket and a shelter'; };

  /** Deer on this bank and where each of them is, the nearest first. */
  const deer = (s) => things('deer/deer').filter((x) => !x.n.down && side(x.at) === side(s.at)).map((x) => ({ x, ...G.deer.whereAt(h.w, x) })).filter((q) => reaches(s.at, q.c)).sort((a, b) => apart2(a.c, s.at) - apart2(b.c, s.at));
  /** What stands on the buttons in the end: to throw, or to sneak closer. They follow the deer a moment later. */
  const which = async () => { for (let i = 0; i < 10; i++) { for (const t of ['deer/throw', 'deer/sneak']) if (await h.place(t, true)) return t; await sleep(80); } return null; };
  /** From a stick and a stone to raw meat in the arms. Two pieces are all that two hands hold: then the leather lies at their feet. */
  const hunt = async () => {
    await tool('spear'); await empty(); const byHand = Math.floor(seed / 2) % 2 === 1; const tries = did.throws;
    for (let i = 0; i < 90; i++) {
      await night(); if (await camped()) continue; let s = await see(); if (load(s, 'meat') >= 2) { const lies = things('hands/heap').some((x) => x.holds?.hide && dist(x.at, s.at) <= 3); if (did.throws > tries && !load(s, 'hide') && !lies) await stop('raw meat, and no leather in the arms or at their feet'); await shot('meat'); return byHand ? 'step by step' : 'by the button'; } if (did.throws - tries > 12) break; if (!days.holds(s.me, 'spear')) { await tool('spear'); await empty(); continue; } if (s.hour > 17.8) { await morning(17); continue; }
      const l = deer(s); const q = l.find((x) => x.pose !== 'run'); if (!q) { if (!l.length && !things('deer/deer').length) await stop('no deer anywhere'); await run(100); continue; }
      const d = dist(q.c, s.at); if (d > 13.5) { const w0 = await see(); await mustGo(q.c, 13, 'the deer', async () => { const n = deer(await see()).find((x) => x.x.id === q.x.id); return !n || dist(n.c, G.placeOf(h.w, h.w.people[w0.me.id])) <= 13.5; }); if (!did.seen) { did.seen = 1; await shot('deer-seen'); } continue; }
      const on = await which(); if (on === 'deer/throw') { await shot('near'); if (!await act('deer/throw')) continue; did.throws++; const t = h.w.t; await over(100); await see(); const told = h.w.news.filter((n) => n.t >= t && /^deer\/(hit|hit-rest|miss)$/.test(n.say.key)).at(-1); if (told) { const line = told.say.key === 'deer/miss' ? 'Missed' : 'got a deer'; let on = false; for (let i = 0; i < 15 && !(on = (await h.text()).includes(line)); i++) await sleep(80); /* the page shows one line at a time, and one that warns stays a while */ const other = !on && h.w.news.filter((n) => n !== told).map((n) => G.words(n.say)); const text = on ? '' : await h.text(); on ||= text.includes(line); if (!on && other.some((x) => x && text.includes(x))) did.covered = (did.covered ?? 0) + 1; else if (!on) await stop(`"${line}" is not to be read after a throw`); } await shot('thrown'); await run(20); continue; }
      if (byHand && d > 5.5) { /* a few steps, and still until it eats again */ const up = () => G.deer.alarm(h.w, L, String(q.x.n.g)); await see(); if (up() > 0) { await run(20); continue; } /* a tap further on would be a walk right up to them */ const at = s.at; const end = G.stand(h.w, L, q.c); let to = at; for (let g = 0; g < 60_000 && to !== end && dist(to, at) < 1.9; g += 200) to = G.along(h.w, L, at, end, g); await goTo(to, 0.5, async () => dist(G.placeOf(h.w, (await see()).me), at) >= 1.5 || up() >= 3); await run(30); await see(); if (deer({ at }).find((x) => x.x.id === q.x.id)?.pose === 'run') did.ran++; continue; }
      if (!await act('deer/sneak')) { await run(20); continue; } if (!did.sneaks) { did.sneaks = 1; await run(30); await shot('sneaking'); } await over(900);
    } await stop(`no deer after ${did.throws} throws`);
  };
  /** Raw meat is no food before it was at a fire. */
  const cook = async () => {
    for (let i = 0; i < 12; i++) {
      await night(); let s = await see(); const f = nearest(burning(s), s.at)[0]; if (!f) { await empty(); await fetch('withies', 4); if (await act('hands/fire')) await over(400); continue; }
      if (!load(s, 'meat')) { await fetch('meat', 1); continue; } await mustGo(f.at, 1.8, 'the fire'); const n = load(await see(), 'meat'); if (!n) continue; if (!await act('hands/cook')) continue; await over(400); s = await see(); await shot('cooked'); if (load(s, 'meat') || (!load(s, 'roast') && s.me.ate < G.dayOf(h.w.t))) await stop(`${n} raw meat at a fire, and then ${JSON.stringify(s.me.load)}`); return `${n} cooked`;
    } await stop('nothing was cooked');
  };

  const find = async () => {
    let s = await see(); const all = () => things('family/loner').filter((x) => reaches(s.at, x.at)); const want = TRADES[seed % 4]; const l = nearest(all(), s.at); const x = l.find((x) => x.n.trade === want) ?? l[0]; if (!x) await stop('nobody can be reached'); const { name, trade, wants } = x.n; const good = WANTS[trade]; did.who = `${trade}${side(x.at) !== side(s.at) ? ' over the river' : ''}`;
    const now = () => h.w.things[x.id]; const to = async () => { /* on a day of high water nobody gets over the river: the next morning they do */ for (let i = 0; i < 3 && things('river/high').length && !reaches((await see()).at, now().at); i++) { if (!late(await see())) await till(19); await night(); } for (let i = 0; i < 6; i++) { await mustGo(now().at, 2.5, name, async () => { const { at } = await see(); return apart2(at, now().at) <= 7; }); if (apart2((await see()).at, now().at) <= 11) return; } await stop(`${name} is never reached`); };
    await empty(good); await morning(side(x.at) !== side(s.at) ? 9 : 14); await to(); await run(6); await shot('found'); if (!await act('family/ask')) await stop(`nothing to ask ${name}`); await run(4); await see(); if (now().n.asked !== 1) await stop('asked, and nothing was said'); await sleep(300); await shot('asked');
    /* over the river it may be there or at home */ for (let i = 0; ; i++) { await fetch(good, wants); s = await see(); if (side(now().at) !== side(s.at) && s.hour > 12) { await morning(9); continue; } if (s.hour > 16) { await morning(15); continue; } await to(); if (load(await see(), good) >= wants) break; if (i > 4) await stop(`${wants} ${good} never get to ${name}`); }
    await run(4); await shot('with-it'); let said = await act('family/give'); for (let i = 0; !said && i < 3; i++) { /* whoever has not eaten yet eats of it on the way, and the page says so */ if (load(await see(), good) < wants) { await fetch(good, wants); await to(); await run(4); } said = await act('family/give'); } if (!said) await stop(`nothing can be given to ${name}`); await over(200); await see(); await sleep(300); await shot('comes-along');
    const q = Object.values(h.w.people).find((p) => p.name === name); if (!q) await stop(`"${said}", and nobody came`); if (q.town !== h.w.people[s.me.id].town || !q.squad || q.squad !== h.w.people[s.me.id].squad) await stop(`${name} does not follow`);
    /* home, which is the middle of the camp */ await camped(); await night(); const at = heart(); await mustGo(at, 2.5, 'home'); for (let i = 0; i < 20 && (await see(), dist(G.placeOf(h.w, h.w.people[q.id]), at)) > 7; i++) await run(30); if (dist(G.placeOf(h.w, h.w.people[q.id]), at) > 7) await stop(`${name} is not home`); await shot('home'); return said;
  };
  /** A bed for everybody and one more, and food in the baskets every day, until there is a child. Nothing else is done for it: there is no button. */
  const child = async () => {
    const people = () => Object.keys(h.w.people).length; const born = () => Object.keys(h.w.slices.family?.of ?? {})[0]; const baskets = () => things('life/store'); const eats = (x) => ['food', 'roast', 'fish'].reduce((n, g) => n + (x.holds?.[g] ?? 0) * (G.FEEDS[g] ?? 1), 0); const before = did.houses = things('homes/house').length;
    for (let day = 0; day < 24 && !born(); day++) {
      await night(); let s = await see(); if (born()) break; const { town } = s.me; if (G.offers.homes.beds(h.w, town) <= people()) { await tool('axe'); await raise('house'); did.houses = things('homes/house').length; did.house ??= +(h.w.t / G.DAY).toFixed(1); await see(); }
      for (let i = 0; i < 8 && !born(); i++) {
        s = await see(); if (s.hour > 16.5 || s.hour < 6) break; if (baskets().reduce((n, x) => n + eats(x), 0) >= 3 * G.FEEDS.food * (people() + 1)) break; await fetch('food', 1, (c) => baskets().some((x) => x.at === c)); s = await see(); if (!load(s, 'food')) continue;
        const b = nearest(baskets().filter((x) => reaches(s.at, x.at) && G.fitsIn(x, 'food') >= 1), s.at)[0]; if (!b) { if (baskets().length > 3) break; await raise('basket'); continue; } await mustGo(b.at, 1.5, 'the basket'); if (!await act('hands/put food')) { if (load(await see(), 'food')) await run(40); continue; } await over(200);
      } if (!born()) await toMorning();
    } await see(); const id = born(); if (!id) await stop(`no child after ${did.houses - before} houses, ${JSON.stringify([people(), G.offers.homes.beds(h.w, Object.values(h.w.towns)[0].id), baskets().map((x) => x.holds), h.w.slices.family?.pairs])}`); await sleep(300); await shot('child'); const q = h.w.people[id]; if (!q) await stop('the child is gone'); if (Object.values(h.w.people).some((p) => p.health <= 0)) await stop('somebody died meanwhile'); return q.name;
  };
  return { did, camp, hunt, cook, find, child };
}

async function play(b, url, seed) {
  const c = await b.createBrowserContext(); const p = await c.newPage(); const t0 = performance.now(); const deviceScaleFactor = pictures ? 2 : 1; await p.setViewport(keys ? { width: 1280, height: 800, deviceScaleFactor } : { width: 390, height: 844, deviceScaleFactor, isMobile: true, hasTouch: true });
  const h = makeHand(p, { keys, url, seed, pictures });
  if (told >= 0) for (const k of ['act', 'goTo', 'shot']) { const f = h[k]; h[k] = async (...a) => { const t = performance.now(); const r = await f(...a); const me = h.w && Object.values(h.w.people).find((q) => q.by === 'u1'); console.log(`    ${seed} ${((t - t0) / 1000).toFixed(0)}s+${((performance.now() - t) / 1000).toFixed(1)} ${h.w ? `day ${(h.w.t / G.DAY).toFixed(2)} at ${me && G.placeOf(h.w, me)}` : ''} ${k} ${a.filter((x) => typeof x !== 'function').join(' ')}: ${r}${r === null ? ` | ${(await h.text('.gw-acts')).slice(0, 200)} | ${JSON.stringify([me.hand, me.belt, me.load, me.plan?.why])}` : ''}`); return r; }; }
  const s = steps(h, seed); const walk = WALKS[seed % 3]; const where = PLACES[Math.floor(seed / 3) % 3]; const flip = Math.floor(seed / 9) % 2 === 1; const out = { how: keys ? where : `${walk} ${where}${flip ? ' left' : ''}`, days: {} }; let now = 'begin';
  try {
    await h.begin(['Hardy', 'Charismatic', 'Adventurous'][seed % 3]); await h.ways(walk, where, flip); await h.see(); await h.run(20);
    for (now of ['camp', 'hunt', 'cook', 'find', 'child']) { out[now] = await s[now](); await h.see(); out.days[now] = +(h.w.t / G.DAY).toFixed(1); if (h.faults.length) await h.stop(`the page complains: ${h.faults[0]}`); if (h.wrong.length) await h.stop(`a press did something else: ${h.wrong[0]}`); }
  } catch (e) { await h.shot('fault').catch(() => {}); out.bad = `${now}: ${e.message.slice(0, 700)}${h.faults.length ? `; ${h.faults[0]}` : ''}`; } finally { await c.close(); }
  return { ...out, ...s.did, presses: h.presses, all: Math.round((performance.now() - t0) / 1000) };
}
const dir = mkdtempSync(join(tmpdir(), 'genesis-tribe-')); writeFileSync(join(dir, 'game.html'), await onePage({ big: true })); const url = pathToFileURL(join(dir, 'game.html')).href;
const b = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] }); const seeds = Array.from({ length: to - from + 1 }, (_, i) => from + i); const out = [];
try { await Promise.all([0, 1].map(async () => { for (let s = seeds.shift(); s !== undefined; s = seeds.shift()) { const r = await play(b, url, s); out.push({ s, ...r }); console.log(`  ${s}: ${JSON.stringify(r)}`); } })); } finally { await b.close(); rmSync(dir, { recursive: true, force: true }); }
const bad = out.filter((x) => x.bad); const good = out.filter((x) => !x.bad);
console.log(`${bad.length ? 'FAIL' : 'ok  '} a hunt, somebody led home and a first child, by ${keys ? 'keys' : 'touch'} alone: ${good.length} of ${out.length} valleys${good.length ? `; the meat after ${middle(good.map((x) => x.days.hunt))} days and ${middle(good.map((x) => x.throws))} throws, home with somebody after ${middle(good.map((x) => x.days.find))}, a first house after ${middle(good.map((x) => x.house))} and a child after ${middle(good.map((x) => x.days.child))}, ${middle(good.map((x) => x.presses))} presses, ${middle(good.map((x) => x.all))} s` : ''}${bad.map((x) => `; ${x.s}: ${x.bad}`).join('')}`); if (bad.length) process.exitCode = 1;

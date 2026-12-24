// The whole game as it is played, in Chromium: from the first screen with nothing to berries, sticks and a stone, to the other one, a fire, a shelter and a basket, a night, an axe, a house, a night in a bed, a sign with a name, a trade, a squad with an order, the boar's berries, over the river, a night over there, and home. By one thumb at 390 x 844, or by keys alone at 1280 x 800.
//   node scripts/game/whole.mjs touch 1 30 [--pictures <folder>]     the valleys 1 to 30, two at a time; with pictures of each step, and of a fault the world as well
//   node scripts/game/whole.mjs keys 1 6
// Nothing in the world is set by hand. The world is read to know where to go, as somebody sees it on the screen; only the clock is helped on. The number of the valley says how it is played: how to walk, where the buttons are, which of the two and which gift, what is gathered and built first, and which way past the boar.
// Whoever plays is careful: under a roof or by a fire at night, a light in the dark, a step behind a tree when the boar scrapes, and no press that names a price. So nobody may come to harm beyond what the boar does before he is looked at.
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PLACES, WALKS, around, makeHand, sleep } from './hand.mjs';
import { onePage } from './one-page.mjs';
import { G, L, WIDE, middle } from './play.mjs';

const args = process.argv.slice(2); const k = args.indexOf('--pictures'); const pictures = k < 0 ? null : args.splice(k, 2)[1];
const keys = args[0] === 'keys'; const [from = 1, to = keys ? 6 : 30] = args.slice(1).map(Number); const { apart2, openAt, sideOf } = G;
const site = createRequire(fileURLToPath(new URL('../../site/package.json', import.meta.url))); const chrome = process.env.CHROME ?? '/usr/bin/google-chrome'; let puppeteer; try { puppeteer = (await import(pathToFileURL(site.resolve('puppeteer-core')))).default; } catch { console.log('Not run: npm install in site/ first'); process.exit(1); } if (!existsSync(chrome)) { console.log(`Not run: no Chromium at ${chrome}`); process.exit(1); }

const BOAR = ['fence', 'spear', 'eats'], TRADES = ['forager', 'hunter', 'fisher', 'builder'], TRADE = { forager: 'Gatherer', hunter: 'Hunter', fisher: 'Fisher', builder: 'Builder' };
const WALK = { walk: (s) => WALKS[s % 3], where: (s) => PLACES[Math.floor(s / 3) % 3], flip: (s) => Math.floor(s / 9) % 2 === 1, boar: (s) => BOAR[Math.floor(s / 2) % 3] };

/** The names that signs get. */ const NAMES = ['Fern Hollow', 'Ashby', 'Long Meadow', 'Otterford'];
/** Everything somebody does who plays it through. `h` is the hand that presses. */
function steps(h, seed) {
  const { see, act, goTo, over, run, till, stop, shot, press, card, things, nearest, reaches } = h; const did = { nights: 0, beds: 0, roofs: 0, worn: 0, axes: 0 }; const places = () => h.w.lands[L].survey.places;
  const his = (c) => !!G.offers.boar.minds(h.w, L, c); const load = (s, g) => s.me.load[g] ?? 0; const trees = () => h.w.lands[L].survey.trees.filter(([id, , tall]) => tall && !h.w.lands[L].felled.includes(id)); const side = (c) => sideOf(h.w, L, c);
  const late = (s) => s.hour >= 18.6 || s.hour < 6; const mustGo = async (c, near, what) => { if (!await goTo(c, near)) await stop(`no way to ${what} at ${c}; ${h.last.slice(-4).join(', ')}`); };

  /** Until they are up in the morning. What the wolves were seen at meanwhile, how near they came, and what was said of them. */
  const asleep = async () => {
    const all = { is: new Set(), near: 99 }; for (let i = 0; i < 12; i++) {
      const r = await h.p.evaluate(() => { const is = {}; let near = 1e9; for (let i = 0; i < 20; i++) { const w = __genesis.world(), me = __genesis.steered(); const hour = (7 + w.t / 600) % 24; if (!me || (hour >= 6 && hour < 12 && !me.plan)) return { up: true, is: Object.keys(is), near }; __genesis.session().run(40); const at = Math.floor(me.v / 4096) * 80 + Math.floor(me.u / 4096); for (const x of Object.values(w.things)) if (x.kind === 'wolves/wolf') { is[x.n.is] = 1; near = Math.min(near, (x.at % 80 - at % 80) ** 2 + (Math.floor(x.at / 80) - Math.floor(at / 80)) ** 2); } } return { up: false, is: Object.keys(is), near }; });
      r.is.forEach((x) => all.is.add(x)); all.near = Math.min(all.near, Math.round(Math.sqrt(r.near))); await sleep(60); if (r.up) break;
    } await sleep(250); const s = await see(); if (s.hour < 6 || s.hour >= 12) await stop(`not up in the morning, but at ${s.hour.toFixed(1)}`); if (s.me.worn) did.worn++; did.nights++; return { ...all, s };
  };
  const lie = async (how = 'homes/lie|hands/rest') => { if (await h.place('stop')) await press('stop'); did.lay = await act(how); if (!did.lay) return null; if (/goes out|no rest|health/i.test(did.lay)) await stop(`"${did.lay}" is not what somebody careful presses`); await run(4); const { me } = await see(); const at = me.plan?.steps.find((x) => x.do === 'sleep')?.at; return me.plan ? h.w.things[at]?.kind ?? 'the open' : null; };
  const heart = () => { const { me } = { me: Object.values(h.w.people).find((q) => q.by === 'u1') }; return G.heartOf(h.w, h.w.towns[me.town]); };
  /** Once a day to the river, for as long as there is no barrel. */
  const drink = async (s, from = 13) => {
    if (s.hour < from || s.hour >= 17.9 || !G.offers.life.met(h.w) || things('homes/barrel').length) return; const drank = h.w.slices.homes?.drank; if (drank?.day === G.dayOf(h.w.t) && drank.who[s.me.id]) return; const { ground } = G.gridOf(h.w, L); const wet = (c) => around(c, 4).some((q) => '~:='.includes(ground[q] ?? ' '));
    const bank = h.w.lands[L].survey && [...ground].map((_, c) => c).filter((c) => (ground[c] === '.' || ground[c] === 'w') && openAt(h.w, L, c) && !his(c) && side(c) === side(s.at) && wet(c)).sort((a, b) => apart2(a, s.at) - apart2(b, s.at)).slice(0, 40).filter((c) => reaches(s.at, c)); let there = false; for (const c of bank.filter((q, i) => !i || apart2(q, bank[0]) >= 4).slice(0, 3)) if ((there = await goTo(c, 0.5, () => h.place('homes/drink')) || !!await h.place('homes/drink'))) break; if (!there) await stop(`no way to the river; ${h.last.slice(-4).join(', ')}`); if (await act('homes/drink')) { await over(200); did.drank = (did.drank ?? 0) + 1; }
  };
  /** When it is late: to a bed, else to a shelter, else by the fire, until morning. True when a night went by. */
  const night = async () => {
    let s = await see(); await drink(s); s = await see(); if (!late(s)) return false; if (await h.place('stop')) await press('stop'); if (!did.nights) await shot('dusk'); if (s.hour > 18 && s.hour < 19) await till(19); let where = null; s = await see();
    for (const x of nearest(things('homes/house').filter((x) => reaches(s.at, x.door ?? x.at)), s.at)) { if (await goTo(x.door ?? x.at, 1.6) && (where = await lie())) break; } if (!where) for (const x of nearest(things('homes/shelter').filter((x) => reaches(s.at, x.at)), s.at)) { if (await goTo(x.at, 1.6) && (where = await lie())) break; } where ??= await lie(); if (!where) await stop(`nowhere to lie down: ${h.why}; walked ${h.last.slice(-4).join(', ')}`);
    if (where === 'homes/house') did.beds++; else if (where === 'homes/shelter') did.roofs++; else if (where === 'the open') await stop('only the open to lie in'); await sleep(400); if (!did.nights) await shot('asleep'); const health = (await see()).me.health; const { s: up } = await asleep(); if (up.me.health < health) await stop(`up with health ${up.me.health}, and it was ${health}`); if (did.nights === 1) await shot('morning'); return true;
  };
  const toMorning = async () => { await drink(await see(), 7); if (!late(await see())) await till(19); await night(); };
  const empty = async () => { for (let i = 0; i < 4; i++) { const { me } = await see(); const g = Object.keys(me.load).find((x) => x !== 'seed' && me.load[x]); if (!g) return; if (!await act(`hands/put ${g}`)) await stop(`the ${g} cannot be put down`); await over(200); } };
  const holds = (me, t) => me.hand === t || !!me.belt?.includes(t);
  /** The nearest spot where this can be done with nothing in the way. */
  const spotFor = (s, k, i = 0) => around(s.at, 196).find((q) => (!i || apart2(q, s.at) > 9 * i) && q >= 0 && openAt(h.w, L, q) && !his(q) && reaches(s.at, q) && side(q) === side(s.at) && G.offersOf(h.w, { ...s.me, load: {}, u: G.uOf(q), v: G.vOf(q), plan: null, mask: 0 }, G.parts).some((o) => o.act.kind === k && !o.whyNot));
  /** A tool in the hand or on the belt: out of a basket or a store, else made of a stick and a stone. */
  const tool = async (what = 'axe') => {
    for (let i = 0; i < 6; i++) {
      await night(); const s = await see(); if (holds(s.me, what)) return; const x = nearest(things('life/store').filter((x) => x.tools?.some((m) => m.what === what) && reaches(s.at, x.at)), s.at)[0];
      if (x) { await mustGo(x.at, 1.5, `the ${what}`); await act(`hands/tool-take ${what}`); await over(200); continue; }
      if (!load(s, 'stone')) { if (load(s, 'withies') > 6) await empty(); await fetch('stone', 1, undefined, load(s, 'withies') > 6 ? [] : ['withies']); continue; } if (!load(s, 'withies')) { await fetch('withies', 1, undefined, ['stone']); continue; }
      if (await act(`hands/${what}`)) { await over(400); if (what === 'axe') did.axes++; }
    } await stop(`no ${what} after six tries`);
  };
  /** So much of something into the hands: from a basket, a store or a heap, or a tree is cut, or berries, sticks or a stone are found. `keep`: what may stay in the hands meanwhile. */
  const fetch = async (g = 'wood', n = 2, not = () => false, keep = []) => {
    const trail = []; for (let i = 0; i < 14; i++) {
      await night(); const s = await see(); if (load(s, g) >= n || (g === 'food' && load(s, g) && i > 5)) return; /* one load feeds him for hardly longer than a picking takes */ const other = Object.keys(s.me.load).find((x) => x !== g && x !== 'seed' && !keep.includes(x) && s.me.load[x]); if (other) { trail.push(`put ${other}`); await act(`hands/put ${other}`); await over(200); continue; }
      const x = nearest([...things('life/store'), ...things('hands/heap')].filter((x) => (x.holds?.[g] ?? 0) > 0 && !not(x.at) && !his(x.at) && side(x.at) === side(s.at) && reaches(s.at, x.at)), s.at)[0];
      if (x) { await mustGo(x.at, 1.5, `the ${g}`); const said = await act(`hands/lift ${g}`); trail.push(`${said ?? 'no button'} at ${x.at}`); if (said) { await over(400); const now = await see(); if (load(now, g) <= load(s, g) && h.w.things[x.id]?.holds?.[g]) /* else somebody was quicker */ await stop(`"${said}" gave none, ${JSON.stringify([now.me.plan?.why, now.me.load, x.kind, x.holds, h.w.things[x.id]?.holds, h.w.news.slice(-2).map((n) => n.say)])}`); } continue; }
      const wild = { food: 'hands/forage', withies: 'hands/break', stone: 'hands/stone' }[g]; if (wild) { const q = g === 'stone' ? G.offers.hands.stonesOf(h.w, L).filter((c) => !his(c) && side(c) === side(s.at) && reaches(s.at, c)).sort((a, b) => apart2(a, s.at) - apart2(b, s.at))[i % 3] : spotFor(s, wild, i % 4) /* a few steps on, where fewer things lie about, the button is there */; if (q === undefined || !await goTo(q, 0) || !await act(wild)) if (load(s, g)) return; else { if (i < 3) continue; await stop(`no ${g} to be found`); } await over(2500, true); continue; }
      if (!holds(s.me, 'axe')) { await tool('axe'); await empty(); continue; }
      const T = places().thicket; const N = places().narrows; const tree = trees().filter(([, at]) => side(at) === side(s.at) && reaches(s.at, at) && (T === undefined || apart2(at, T) > 60) && (N === undefined || side(at) === 'f' || apart2(at, N) > 64)).sort((a, b) => apart2(a[1], s.at) - apart2(b[1], s.at))[0]; if (!tree) await stop('no tree left');
      trail.push(`tree ${tree[0]} at ${tree[1]}`); await goTo(tree[1], 1.6); if (!await act('hands/fell')) { await goTo(tree[1], 0.9); if (!await act('hands/fell')) await stop('a tree that cannot be felled'); } await over(1500);
    } await stop(`no ${n} ${g} after so many tries: ${trail.join('; ')}`);
  };

  /* ---- the first day ---- */
  /** Berries, sticks and a stone, in an order that goes by the valley's number. Sticks last: they fill what room there is. */
  const gather = async () => {
    const l = [['food', 'stone', 'withies'], ['stone', 'food', 'withies']][seed % 2]; for (const g of l) await fetch(g, 1, undefined, l); const { me } = await see(); for (const g of l) if (!load({ me }, g) && !(g === 'food' && me.ate >= G.dayOf(h.w.t))) await stop(`${g} was picked up, and it is not in the hands: ${JSON.stringify(me.load)}`); await shot('gathered'); return l.join(', ');
  };
  /** Marked by its button, on the spot the page shows first, then brought and put in piece by piece until it stands. Whoever else is free may do some of it. */
  const raise = async (what) => {
    const { of, kind, basket } = G.BUILDS[what]; const stood = () => things(kind).filter((x) => !basket || x.n.basket); await see(); const had = stood().length; const begun = () => things('homes/site').find((x) => (x.n.what ?? 'house') === what && x.town)?.id ?? null; let id = begun(); /* the other one may have marked it meanwhile */
    for (let i = 0; i < 8 && !id; i++) { await night(); await mustGo(heart(), 6, 'the camp'); await see(); if ((id = begun()) || stood().length > had) break; if (await act(`homes/mark ${what}`)) await over(300); else await goTo(around(heart(), 196).filter((q) => openAt(h.w, L, q) && reaches(heart(), q))[(i * 37) % 150], 1); await see(); id = begun(); }
    if (!id && stood().length <= had) await stop(`no ${what} can be marked`); await shot(`${what}-marked`);
    for (let i = 0; i < 70; i++) {
      if (await night()) continue; const s = await see(); const x = h.w.things[id]; if (!x) { if (stood().length <= had) await stop(`the ${what} is gone`); await shot(what); return 'built'; } const front = x.door ?? x.at;
      if (x.holds?.[of]) { await mustGo(front, 2, `the ${what}`); if (!await act('homes/build')) { await run(100); continue; } if (i === 3) { await run(30); await shot(`${what}-building`); } await over(9600, true); continue; }
      if (!load(s, of)) { await fetch(of, of === 'wood' ? 2 : 4); continue; } await mustGo(front, 2, `the ${what}`); if (!await act('homes/stack')) { await see(); if (!h.w.things[id] || h.w.things[id].holds?.[of]) continue; /* the other one was quicker */ if (i < 60) { await run(40); continue; } await stop(`the ${of} cannot be put there`); } await over(300);
    } await stop(`the ${what} is not finished on day ${G.dayOf(h.w.t) + 1}`);
  };
  /** A fire on a spot of their own, from sticks or wood. */
  const fire = async () => { for (let i = 0; i < 6; i++) { await night(); await see(); const lit = () => things('hands/fire').filter((x) => !x.n.night && x.light && x.light.to > h.w.t); if (lit().length) { await shot('first-fire'); return 'burns'; } await fetch('withies', 4); await mustGo(heart(), 6, 'the camp'); if (await act('hands/fire')) await over(400); await see(); } await stop('no fire can be lit'); };
  /** What there is to eat goes where both can get at it. */
  const fill = async () => { await fetch('food', 1); const s = await see(); const b = nearest(things('life/store').filter((x) => reaches(s.at, x.at)), s.at)[0]; if (!b) await stop('no basket to put food in'); await mustGo(b.at, 1.5, 'the basket'); if (!await act('hands/put food')) await stop('the food cannot be put in the basket'); await over(200); };
  const camp = async () => { const l = [['shelter', 'fire', 'basket'], ['fire', 'basket', 'shelter'], ['basket', 'shelter', 'fire']][Math.floor(seed / 2) % 3]; for (const x of l) if (x === 'fire') await fire(); else await raise(x); await fill(); return l.join(', '); };
  const dark = async () => { if (!did.nights) await toMorning(); if (!did.nights || (await see()).me.worn) await stop('no good first night'); };
  const axe = async () => { await tool('axe'); await fetch('wood', 2); await shot('axe'); return `${did.axes} made`; };
  /** A sign beside the camp, and then a name, written on the page. */
  const sign = async () => {
    const name = h.town = NAMES[seed % NAMES.length]; await raise('sign'); let s = await see(); const x = things('homes/sign')[0]; const has = () => !!h.w.towns[x.town]?.name; if (!has()) { if (!await h.p.$('#gw-name')) await sleep(1200); if (!await h.p.$('#gw-name')) await stop('nobody asks for a name'); await h.named(); s = await see(); } h.town = null;
    if (h.w.towns[x.town]?.name !== name) await stop(`"${name}" was written, and the town is called "${h.w.towns[x.town]?.name}"`); await sleep(300); await shot('named'); return name;
  };

  const meet = async () => { for (let i = 0; i < 40; i++) { const s = await see(); if (G.offers.life.met(h.w)) { await sleep(200); await shot('met'); return; } await goTo(G.placeOf(h.w, s.other), 1.6); await run(20); } await stop('they never meet'); };

  const house = () => raise('house');

  /** To the other one, by day and near enough to talk. */
  const beside = async () => { for (let i = 0; i < 12; i++) { await night(); const s = await see(); const c = G.placeOf(h.w, s.other); if (apart2(c, s.at) <= 25 && side(c) === side(s.at) && s.other.plan?.steps[0]?.do !== 'sleep') return s.other; if (!await goTo(c, 4)) await run(200); } await stop('the other one is not to be got at'); };
  const trade = async () => {
    const other = await beside(); const want = TRADES[seed % 4]; await card(other.id); await press(`Give ${other.name} a job`); await shot('trades'); await press(TRADE[want]); await run(6); await see(); const { aim } = h.w.people[other.id]; if (aim !== want) await stop(`"${TRADE[want]}" was pressed, and ${other.name} takes up ${aim}`); await sleep(200); await shot('trade'); await h.shut(); return want;
  };

  /** The other one comes along to some trees and is told to go on felling; the player is the other one meanwhile, sees two trees go down, and sends them home. */
  const squad = async () => {
    await toMorningIf(16); let s = null; let other = null; for (let i = 0; ; i++) { other = await beside(); await empty(); await card(other.id); const b = await h.place('Come along'); if (b && !b.no) { await press('Come along'); await run(6); s = await see(); if (h.w.people[other.id].squad) break; } if (i > 5) await stop(`${other.name} does not come along`); await h.shut(); await run(300); if (i > 2) await toMorning(); } await shot('along'); await h.shut();
    const lead = s.me.id; const wood = trees().filter(([, at]) => side(at) === side(s.at) && !his(at) && reaches(s.at, at)); const near = (at, r) => wood.filter(([, q]) => apart2(q, at) <= r).length; const tree = wood.filter(([, at]) => near(at, 30) >= 4).sort((a, b) => apart2(a[1], s.at) - apart2(b[1], s.at))[0] ?? wood[0]; await mustGo(tree[1], 3, 'the trees');
    s = await see(); await card(lead); await press('Cut trees'); const at = await h.aim(around(s.at, 64).filter((q) => openAt(h.w, L, q) && side(q) === side(s.at) && reaches(s.at, q) && near(q, 20) >= 2 && Object.values(h.w.people).every((q2) => apart2(G.placeOf(h.w, q2), q) > 4))); await run(10); await see(); if (h.w.slices.lead?.stands[lead]?.do !== 'fell') await stop(`"Cut trees" at ${at} was told, and it is ${h.w.slices.lead?.stands[lead]?.do}`); await sleep(200); await shot('ordered');
    const felled = h.w.lands[L].felled.length; await card(other.id); await press(`Be ${other.name}`); await sleep(500); s = await see(); if (s.me.id !== other.id) await stop(`"Be ${other.name}" was pressed, and ${s.me.name} is steered`); for (let i = 0; i < 40 && h.w.lands[L].felled.length < felled + 2; i++) { await run(60); await see(); } if (h.w.lands[L].felled.length < felled + 2) await stop(`two trees were to be felled, and ${h.w.lands[L].felled.length - felled} are down; ${JSON.stringify(h.w.news.filter((n) => n.say.key.startsWith('lead/')).at(-1)?.say)}`); await shot('order-done');
    await beside(); await card(lead); await shot('squad'); await press('Send home'); await run(10); await see(); if (h.w.people[lead].squad) await stop('"Send home" was pressed, and they are a squad still'); await h.shut(); if (seed % 2) { await beside(); await card(lead); await press(`Be ${h.w.people[lead].name}`); await sleep(400); if ((await see()).me.id !== lead) await stop('not the one whose button it was'); } return 'felled';
  };
  const toMorningIf = async (hour) => { const s = await see(); if (s.hour >= hour || s.hour < 6) await toMorning(); };

  /* ---- the boar ---- */
  /** His line, and the side of it where home is: as `boar.check.mjs` works it out from the survey. */
  const lineOf = () => { const { thicket: T, home } = places(); const du = (home % WIDE) - (T % WIDE), dv = Math.floor(home / WIDE) - Math.floor(T / WIDE); const byU = Math.abs(du) >= Math.abs(dv); const d = byU ? Math.sign(du) : Math.sign(dv) * WIDE; const q = byU ? WIDE : 1; return { T, home, d, q, line: Array.from({ length: 9 }, (_, i) => T + (i - 4) * q), near: (c) => (byU ? (c % WIDE - T % WIDE) * d >= 0 : (Math.floor(c / WIDE) - Math.floor(T / WIDE)) * Math.sign(d) >= 0) }; };
  const boarNow = () => things('boar/boar')[0] ?? null; const state = () => h.w.slices.boar?.[L]?.state;
  /** Would his line from `a` come at `b` before a tree or shut ground stops it? */
  const clear = (a, b) => { const all = new Set(h.w.lands[L].survey.trees.filter(([id]) => !h.w.lands[L].felled.includes(id)).map(([, c]) => c)); const du = b % WIDE - a % WIDE, dv = Math.floor(b / WIDE) - Math.floor(a / WIDE); const m = Math.max(Math.abs(du), Math.abs(dv)); for (let i = 1; i < 12; i++) { const c = a + Math.trunc((i * du) / m) + Math.trunc((i * dv) / m) * WIDE; if (all.has(c) || !openAt(h.w, L, c, 'beast')) return false; if (apart2(c, b) <= 1) return true; } return false; };
  const boar = async () => {
    await toMorningIf(15); let s = await see(); const { T, home, d, q: across, line, near } = lineOf(); if (T === undefined) return 'none'; const lair = boarNow().at; const way = WALK.boar(seed); const grass = around(T, 196).find((q) => openAt(h.w, L, q) && !his(q) && reaches(s.at, q)); await empty(); await mustGo(grass, 1.5, 'the grass by the boar'); await run(40); await shot('boar');
    const quiet = async () => { for (let i = 0; i < 60; i++) { await see(); const x = boarNow(); if (!x || (x.n.is === 'stand' && x.at === lair)) return; await run(20); } }; const byBush = (ok) => things('boar/bush').filter((x) => x.n.left > 0).flatMap((x) => around(x.at, 2)).filter((q) => openAt(h.w, L, q) && q !== lair && ok(q) && reaches(s.at, q));
    const picked = async (line) => { const had = load(await see(), 'food'); if (!await act(line)) return false; await run(200); await shot('picking'); await over(1200); const now = load(await see(), 'food'); return now > had; };
    if (way === 'fence') { for (let i = 0; i < 40; i++) {
      await night(); s = await see(); if (state() !== 0) break; if (!load(s, 'wood')) { await fetch(); s = await see(); } let at = null;
      for (const t of [4, -4, 3, -3, 2, -2, 1, -1, 0]) { const cell = line[t + 4]; if (at !== null || !openAt(h.w, L, cell)) continue; const want = cell + (t < 0 ? -across : across) + d; at = around(cell, 5).filter((z) => openAt(h.w, L, z) && !line.includes(z) && near(z) && !his(z) && reaches(s.at, z)).sort((a, b) => apart2(a, want) - apart2(b, want))[0] ?? null; }
      if (at === null || !await goTo(at, 0.5)) { await run(60); continue; } if (i < 2) await shot('fence'); if (await act('boar/hurdle')) await over(900); } if (state() !== 1) await stop(`the fence is not closed: ${things('boar/hurdle').length} pieces`); await shot('fenced'); }
    if (way === 'spear') {
      const armed = async () => { await tool('spear'); await empty(); }; await armed(); let seen = 0;
      for (let i = 0; i < 30 && state() === 0; i++) {
        if (await night()) await armed(); s = await see(); if (s.me.health < 7) { await goTo(grass, 1.5); await toMorning(); await armed(); continue; } await quiet(); s = await see(); const hid = around(T, 20).filter((q) => q !== lair && openAt(h.w, L, q) && his(q) && apart2(q, lair) <= 9 && !clear(lair, q) && reaches(s.at, q)).sort((a, b) => apart2(b, lair) - apart2(a, lair)); if (!hid.length) await stop('no tree to stand behind'); await goTo(hid[i % hid.length], 0);
        for (let j = 0, stepped = false; j < 50; j++) { s = await see(); const x = boarNow(); if (!x || x.n.is === 'dazed') break; if (x.n.is === 'scrape' && !stepped) { stepped = true; const to = around(s.at, 8).find((q) => q !== x.at && openAt(h.w, L, q) && his(q) && !clear(x.at, q)); if (to !== undefined && to !== s.at) await goTo(to, 0); } else await run(8); } /* a step behind a tree while he scrapes */
        s = await see(); const x = boarNow(); if (x?.n.is !== 'dazed') continue; if (!seen++) await shot('dazed'); if (apart2(s.at, x.at) > 5) await goTo(around(x.at, 4).filter((q) => q !== x.at && openAt(h.w, L, q)).sort((a, b) => apart2(a, s.at) - apart2(b, s.at))[0], 0); if (await act('boar/strike')) await over(200); await goTo(grass, 1.5); await see();
      } if (state() !== 2) await stop(`he lives, ${boarNow()?.n.hits} hits, health ${(await see()).me.health}`); await shot('dead');
    }
    if (way === 'eats') {
      for (let i = 0; i < 6; i++) {
        if ((await see()).me.health < 7) await toMorning(); await toMorningIf(16); await fetch('food'); s = await see(); const loads = load(s, 'food'); const spots = byBush(his); let best = null; for (const q of around(T, 32)) { if (his(q) || !openAt(h.w, L, q) || !openAt(h.w, L, q, 'beast') || apart2(q, home) <= 72 || !G.reach(h.w, L, lair, q, 'beast') || !reaches(s.at, q)) continue; for (const x of spots) { const a = apart2(x, q); if (a > 25 && (!best || a > best[0])) best = [a, q, x]; } } if (!best) await stop('no spot to feed him from');
        await mustGo(best[1], 0.5, 'where he is fed'); if (i % 2) { if (!await act('boar/feed')) await stop('no food can be thrown to him'); await over(100); } await empty();
        /* round on the grass to where it is not far to the bush, and in from there once he eats: past his nose he would leave the food */ const walk = (a, b) => { const end = G.stand(h.w, L, b), l = [a]; for (let g = 0; g < 60_000 && l.at(-1) !== end; g += 100) { const q = G.along(h.w, L, a, end, g); if (q !== l.at(-1)) l.push(q); } return l; };
        const now = (await see()).at; const edge = around(best[2], 196).find((q) => openAt(h.w, L, q) && !his(q) && side(q) === side(now) && reaches(now, q) && apart2(q, best[1]) > 49 && walk(q, best[2]).every((c) => apart2(c, best[1]) > 16) && walk(now, q).every((c) => !his(c))); if (edge !== undefined) await goTo(edge, 0.5);
        for (let j = 0; j < 60; j++) { await see(); if (boarNow()?.n.is === 'eat') break; await run(20); } if (boarNow()?.n.is !== 'eat') await stop('he does not come to the food'); const eats = h.w.t; if (!i) await shot('eats');
        await goTo(best[2], 0, () => boarNow()?.n.is !== 'eat'); /* in only as long as he eats, and out again when he stops */ const { at, me: { health } } = await see(); (did.fed ??= []).push(`${loads} thrown, ${at === best[2] ? 'there' : 'not there'} after ${h.w.t - eats}, he ${boarNow()?.n.is}`); if (at === best[2] && boarNow()?.n.is === 'eat' && await picked('boar/pick-eats')) { if ((await see()).me.health < health) await stop('the button named no price, and it cost health'); return way; } await goTo(grass, 1.5); await quiet(); await empty();
      } await stop(`six times fed, and nothing picked: ${did.fed.join('; ')}`);
    }
    await toMorningIf(17); await empty(); s = await see(); for (const q of byBush((c) => !his(c)).slice(0, 12)) if (await goTo(q, 0.5) && await picked('boar/pick')) return way; await stop('no berries from his bushes');
  };

  /* ---- the river, and the night behind it ---- */
  /** Where the camp is, and the bank across from it: in some valleys they meet, and settle, on the far one. */
  const across = () => (side(heart()) === 'f' ? 'h' : 'f');
  const river = async () => {
    const { narrows } = places(); if (narrows === undefined) return 'no narrows'; await toMorningIf(11); let s = null; await tool('axe'); await empty();
    for (let i = 0; i < 12 && !things('river/trunk')[0]; i++) { await night(); s = await see();
      if (side(s.at) !== side(narrows)) { /* the big tree is over there: four wood are brought, and a log pulled over from here */ const { far } = G.PARTS.river.riverOf(h.w, L); const end = G.stand(h.w, L, far); if (things('hands/heap').filter((x) => apart2(x.at, far) <= 9 && side(x.at) === side(far)).reduce((n, x) => n + (x.holds?.wood ?? 0), 0) < 4) { await fetch('wood', 2, (c) => apart2(c, far) <= 9); await mustGo(end, 0.5, 'the narrow place'); await empty(); continue; } await mustGo(end, 0.5, 'the narrow place'); if (await act('river/drag')) await over(1200); await see(); continue; }
      const spot = around(narrows, 80).find((q) => openAt(h.w, L, q) && reaches(s.at, q) && G.offersOf(h.w, { ...s.me, load: {}, u: G.uOf(q), v: G.vOf(q), plan: null, mask: 0 }, G.parts).some((o) => o.act.kind === 'river/lay' && !o.whyNot)); if (spot === undefined) await stop('no tree can be dropped over the river'); if (!await goTo(spot, 0.5, () => h.place('Drop tree')) && !await h.place('Drop tree')) await stop(`no way to the tree by the river at ${spot}; ${h.last.slice(-4).join(', ')}`); /* it is said as soon as it can be done, and nobody walks on from there */ if (await act('river/lay')) await over(1200); await see(); } const way = things('river/trunk')[0]; if (!way) await stop('no log lies over the river'); await shot('trunk');
    await toMorningIf(13); const to = across(); s = await see(); if (side(s.at) === to) { await mustGo(heart(), 1.5, 'the camp'); } await fetch(); s = await see(); const end = around(way.at, 196).find((q) => apart2(q, way.at) >= 25 && G.gridOf(h.w, L).ground[q] === '.' && openAt(h.w, L, q) && side(q) === to && reaches(s.at, q)); if (end === undefined) await stop('nothing over there'); await mustGo(way.at, 1.5, 'the log'); /* first to the log: the shallows may be nearer, and take some of the wood */ await mustGo(end, 0.5, 'the other bank'); await run(40); s = await see(); if (side(s.at) !== to || (to === 'f' && !h.w.slices.river?.over)) await stop(`not over the river: ${side(s.at)}, ${JSON.stringify([s.at, end, way.at, h.w.slices.river])}`); if (load(s, 'wood') < 2) await stop(`${load(s, 'wood')} of two wood came over the log`); await shot('over'); return 'over';
  };
  /** Wood by day, a fire before dark, a walk with a torch while the wolves are out, and sleep by the fire. */
  const beyond = async () => {
    let s = await see(); const { narrows } = places(); const to = across(); const den = to === 'f' ? places().den : undefined; /* the wolves are on the far bank only */ const w = h.w; const fits = (q) => !G.parts.find((x) => x.name === 'hands').fits(w, s.me, 'hands/fire', q); const all = around(narrows, 196).filter((q) => openAt(w, L, q) && side(q) === to && apart2(q, narrows) >= 49 && !his(q) && fits(q) && reaches(s.at, q)); const camp = all.find((q) => (den === undefined || apart2(q, den) > 196) && trees().filter(([, t]) => side(t) === to && apart2(t, q) <= 64).length > 1) ?? all[0]; if (camp === undefined) await stop('nowhere for a fire over there');
    await mustGo(camp, 1.5, 'the camp'); await empty(); if (!holds((await see()).me, 'axe')) await tool('axe'); await empty(); const tree = trees().filter(([, t]) => side(t) === to && !his(t) && reaches(camp, t)).sort((a, b) => apart2(a[1], camp) - apart2(b[1], camp))[0]; await mustGo(tree[1], 1.5, 'a tree over there'); if (!await act('hands/fell')) await stop(`no tree can be felled over there: ${h.why}`); await over(1500);
    /* wood for the whole night, brought to one place before dark */ const by = (c) => apart2(c, camp) <= 16; const there = () => things('hands/heap').filter((x) => by(x.at)).reduce((n, x) => n + (x.holds?.wood ?? 0), 0);
    for (let i = 0; i < 4 && (await see(), there()) < 5; i++) { await fetch('wood', 2, by); await mustGo(camp, 1.5, 'the camp'); await empty(); } await fetch('wood', 1); await mustGo(camp, 1.5, 'the camp'); s = await see(); if (s.hour < 18 && s.hour >= 6) await till(18); if (!await act('hands/fire')) await stop('no fire can be made over there'); await over(400); await see(); const fire = nearest(things('hands/fire'), camp)[0]; if (!fire?.light || side(fire.at) !== to) await stop('no fire burns over there'); await mustGo(fire.at, 2, 'the fire'); await empty(); await shot('fire'); s = await see(); if (s.hour < 19.5 && s.hour > 6) await till(20); const health = (await see()).me.health;
    if (!await act('night/torch|night/sticks')) await stop('no torch can be made'); await over(400); if ((await see()).me.hand !== 'torch') await stop('a torch was made, and it is not in the hand'); const out = around(fire.at, 196).filter((q) => openAt(h.w, L, q) && side(q) === to && !his(q) && apart2(q, fire.at) >= 100 && (den === undefined || apart2(q, den) > 196) && reaches(fire.at, q)); if (out.length) { await goTo(out[seed % out.length], 1.5); await run(100); await shot('dark'); } await mustGo(fire.at, 2, 'the fire'); if (await h.place('night/feed|hands/relight')) { await act('night/feed|hands/relight'); await over(200); } /* it burns low by then */ await see(); if (h.w.people[s.me.id].health < health) await stop('hurt with a torch in the hand');
    const where = await lie('homes/lie-fire|homes/lie-low|homes/to-fire') ?? await lie(); /* a log makes the bed at home one to walk to: here it is the fire that is asked for */ if (where !== 'hands/fire') await stop(`they lie down by ${where} and not by the fire`); await sleep(300); await shot('over-there'); const t0 = h.w.t; const r = await asleep(); const bad = h.w.news.filter((n) => n.t >= t0 - 1200 && n.say.key === 'wolves/bitten')[0]; if (bad || r.s.me.health < health) await stop(`a night in the light cost health: ${health} and then ${r.s.me.health}`); if (den !== undefined && ![...r.is].some((x) => x !== 'sleep')) await stop('the wolves slept through the night'); did.wolves = r.near; await shot('morning-there');
  };
  const home = async () => { await empty(); const s = await see(); const at = heart(); await mustGo(at, 1.5, 'home'); /* where the river is narrow three cells reach over it */ if (side((await see()).at) !== side(at)) await stop('not home'); await shot('home'); };
  return { did, gather, meet, camp, dark, axe, house, sign, bed: async () => { if (!did.beds) await toMorning(); if (!did.beds) await stop('no night in a bed'); }, trade, squad, boar, river, beyond, home };
}

async function play(b, url, seed) {
  const c = await b.createBrowserContext(); const p = await c.newPage(); const t0 = performance.now(); await p.setViewport(keys ? { width: 1280, height: 800, deviceScaleFactor: pictures ? 2 : 1 } : { width: 390, height: 844, deviceScaleFactor: pictures ? 2 : 1, isMobile: true, hasTouch: true });
  const h = makeHand(p, { keys, url, seed, pictures }); const s = steps(h, seed); const out = { how: keys ? WALK.where(seed) : `${WALK.walk(seed)} ${WALK.where(seed)}${WALK.flip(seed) ? ' left' : ''}`, days: {}, secs: {} }; let now = 'begin';
  try {
    await h.begin(['Hardy', 'Charismatic', 'Adventurous'][seed % 3]); await h.ways(WALK.walk(seed), WALK.where(seed), WALK.flip(seed));
    for (now of ['gather', 'meet', 'camp', 'dark', 'axe', 'house', 'bed', 'sign', 'trade', 'squad', 'boar', 'river', 'beyond', 'home']) {
      const t = performance.now(); const r = await s[now](); if (r) out[now] = r; out.secs[now] = Math.round((performance.now() - t) / 1000); await h.see(); out.days[now] = +(h.w.t / G.DAY).toFixed(1); if (h.faults.length) await h.stop(`the page complains: ${h.faults[0]}`); if (h.wrong.length) await h.stop(`a press did something else: ${h.wrong[0]}`); if (r === 'no narrows') break;
    }
  } catch (e) { await h.shot('fault').catch(() => {}); if (pictures && h.trace) writeFileSync(join(pictures, `${seed}-trace.json`), JSON.stringify(h.trace)); if (pictures && h.w) writeFileSync(join(pictures, `${seed}-fault.json`), await p.evaluate(() => JSON.stringify(__genesis.world())).catch(() => '')); out.bad = `${now}: ${e.message.slice(0, 700)}${h.faults.length ? `; ${h.faults[0]}` : ''}`; } finally { await c.close(); }
  return { ...out, ...s.did, presses: h.presses, missed: h.missed, slipped: h.slipped, all: Math.round((performance.now() - t0) / 1000) };
}
const dir = mkdtempSync(join(tmpdir(), 'genesis-whole-')); writeFileSync(join(dir, 'game.html'), await onePage({ big: true })); const url = pathToFileURL(join(dir, 'game.html')).href;
const b = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] }); const seeds = Array.from({ length: to - from + 1 }, (_, i) => from + i); const out = [];
try { await Promise.all([0, 1].map(async () => { for (let s = seeds.shift(); s !== undefined; s = seeds.shift()) { const r = await play(b, url, s); out.push({ s, ...r }); console.log(`  ${s}: ${JSON.stringify(r)}`); } })); } finally { await b.close(); rmSync(dir, { recursive: true, force: true }); }
const bad = out.filter((x) => x.bad); const good = out.filter((x) => !x.bad);
console.log(`${bad.length ? 'FAIL' : 'ok  '} the whole game by ${keys ? 'keys' : 'touch'} alone: ${good.length} of ${out.length} valleys${good.length ? `; a house after ${middle(good.map((x) => x.days.house))} days, home from over the river after ${middle(good.map((x) => x.days.home ?? x.days.river))}, ${middle(good.map((x) => x.nights))} nights, ${middle(good.map((x) => x.presses))} presses, ${middle(good.map((x) => x.all))} seconds` : ''}${bad.length ? `. First: ${bad[0].s}: ${bad[0].bad}` : ''}`); if (bad.length) process.exitCode = 1;

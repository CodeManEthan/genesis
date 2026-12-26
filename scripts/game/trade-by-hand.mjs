// A second town, a road and the first trade on the page, by one thumb at 390 x 844 and by keys alone at 1280 x 800, after a build:
//   node scripts/game/trade-by-hand.mjs touch 10 [folder for pictures] [first seed] [steps, such as bc]
//   node scripts/game/trade-by-hand.mjs keys 3 [folder for pictures]
// (a) a sign far from the town, its name, and three people sent there from their cards; (b) two towns and a road that ends halfway: it is drawn on until it joins them, and is built; (c) two joined towns: a tax, something to buy, somebody who goes, and the first trade, out on the road and home again; (d) gold carried by hand to a town that has none.
// Step e, only when asked for: the same from the sign to the trade in one game without a break. The new town has no gold to pay with: some of the first one's is carried there by hand.
// Step f, only when asked for: the same with nothing but what the page asks for: a sign, three people, a basket, the road, a tax, something to buy, somebody who goes. Then they look every morning what it says. BUY=6 in the environment: so many taps of 5 fish and not two; STORE=1: a real store is marked in the new town as well.
// The worlds are laid open as saves. What is asked for is read off the screen, and held against the world. For each step it says how many touches, or keys, it took.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { empty } from './drawn.mjs';
import { firstDays } from './first-days.mjs';
import { around, makeHand, sleep } from './hand.mjs';
import { onePage } from './one-page.mjs';
import { makePlanner } from './plan-by-hand.mjs';
import { G, HOUR, L, WIDE } from './play.mjs';
import { meant } from './press.mjs';
import { openSaved } from './saved.mjs';
import { Settled, T } from './settled.mjs';
import { layRoad, lineBetween, town } from './trading.mjs';

const [how = 'touch', many = '2', pictures, from = '1', steps = 'abcd'] = process.argv.slice(2); const keys = how === 'keys'; const { trade, homes, boar } = G.offers;
const site = createRequire(fileURLToPath(new URL('../../site/package.json', import.meta.url))); const puppeteer = (await import(pathToFileURL(site.resolve('puppeteer-core')))).default;
const NAMES = ['Reed', 'Moss', 'Fern', 'Sorrel', 'Heath', 'Hazel', 'Birch', 'Tansy'];

/** Where a second town goes: open ground on the same bank, more than 22 cells off, with a way for a road to it that the plan takes. The nearest one, and the cells of the road. */
function farOff(p) {
  const S = p.store(); const { w } = p; const { ground } = G.gridOf(w, L); const l = []; for (let c = 8 * WIDE; c < (G.HIGH - 8) * WIDE; c++) { const d = G.apart2(c, S.at); if (d >= 676 && d < 1300 && c % WIDE > 7 && c % WIDE < WIDE - 8 && ground[c] === '.' && G.openAt(w, L, c) === 100 && G.sideOf(w, L, c) === G.sideOf(w, L, S.at) && !boar.minds(w, L, c)) l.push([d, c]); } l.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [, c] of l.filter((_, i) => i % 5 === 0)) {
    let open = 0; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) if (G.openAt(w, L, c + v * WIDE + u) === 100) open++; if (open < 60) continue; const line = lineBetween(p, S.at, c); if (!line || line.length > 46) continue; const cells = line.slice(3, -3); if (cells.some((q) => boar.minds(w, L, q))) continue;
    if (!homes.checkPlan(w, 'u1', { ...empty(), put: [{ what: 'road', cells }] }).fits[0].no) return { at: c, cells };
  } return null;
}
/** A town of ten by its store at seven in the morning, everybody fed and with nothing in their hands; `change` makes of it what a step needs. Null where the valley has no room for a second town. */
function world(seed, holds, change) {
  const p = new Settled(seed).met(); const S = p.store(); S.holds = { ...holds }; S.tools = [];
  for (let i = 0; i < 8; i++) p.put(['life', { do: 'join', name: NAMES[i], born: -400, look: i + 3, trait: G.TRAITS[i % 3], land: L, at: S.at, town: T }]); p.be(p.a); const far = farOff(p); if (!far) return null; p.give('world/be', null).run(1);
  p.to(6); change(p, S, far); p.to(7); for (const x of G.thingsOf(p.w, L, 'life/store')) if (x === S) S.holds = { ...holds }; for (const q of G.peopleOf(p.w)) { p.put(['life', { do: 'move', who: q.id, land: L, at: G.stand(p.w, L, p.w.things[p.w.towns[q.town].store].at) }]); p.set(q.id, { load: {}, hunger: 0, health: 10, worn: false, plan: null }); } p.be(p.a); return { w: p.w, a: p.a, p, far };
}
const cart = (p, id, at) => p.put(['hands', { do: 'thing', kind: 'hands/cart', land: L, at: G.stand(p.w, L, at + 2 * WIDE, 'cart'), more: { town: id, room: G.ROOM.cart, pull: 1, puller: null, holds: {} } }]);
/** Both towns, three people in the second one, and as much of the road as `part` says. */
const two = (p, far, part = 1, n = 3) => { const t = town(p, far.at, { n, food: 60 }); const cells = [...lineBetween(p, p.store().at, far.at)]; const half = Math.ceil(cells.length * part); if (half) layRoad(p, cells.slice(0, half)); return { t, rest: cells.slice(Math.max(0, half - 1), -3) }; };
const kit = (p) => { for (const q of G.peopleOf(p.w)) p.set(q.id, { belt: ['axe'], hand: null, kit: { axe: { level: 1, left: 30 } } }); };

async function play(b, url, seed) {
  let h = null; let step = ''; let touched = 0; const told = {}; const taps = {};
  const page = async (w) => {
    const c = await b.createBrowserContext(); const p = await c.newPage(); await p.setViewport(keys ? { width: 1280, height: 800 } : { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); h?.close(); h = makeHand(p, { keys, url, seed, pictures: pictures && join(pictures, `${how}-${step}`) }); h.close = () => c.close();
    /* everything that touches the glass or a key, the hand of the plan among them */ const { touchStart } = p.touchscreen; p.touchscreen.touchStart = (...a) => { touched++; return touchStart.apply(p.touchscreen, a); }; const { down } = p.keyboard; p.keyboard.down = (...a) => { touched++; return down.apply(p.keyboard, a); };
    await meant(p); await openSaved(p, url, w); await h.hooks(); await sleep(300); await h.see(); touched = 0;
  };
  const must = (ok, what) => { if (!ok) throw new Error(what); };
  const reads = async (t, q = '.gw-card') => { for (let i = 0; i < 60; i++) { if ((await h.text(q)).includes(t)) return; await sleep(100); } await h.shot('fault'); throw new Error(`"${t}" is not to be read in ${(await h.text(q)).slice(0, 500)}`); };
  const days = () => firstDays(h, seed, {}, () => true); const count = (k) => { taps[k] = touched; touched = 0; };
  const heartOf = (t) => G.heartOf(h.w, h.w.towns[t]); const nameOf = (t) => h.w.towns[t].name;
  /** How both towns stand, for whoever looks for a cause. */
  const state = () => JSON.stringify([h.w.slices.trade, G.dayOf(h.w.t) + 1, G.hourOf(h.w.t), ...Object.keys(h.w.towns).map((t) => [nameOf(t), G.stock(h.w, t), trade.pileOf(h.w, t)?.holds, trade.says(h.w, t)?.key, G.storesOf(h.w, t).map((x) => `${G.filled(x)} of ${x.room}`), G.peopleOf(h.w, t).map((x) => `${x.aim ?? '-'} ${x.plan?.why.key ?? '-'}`)])]);
  /** Until something is so, some ticks at a time. */
  const until = async (ok, what, days = 3) => { for (let t = 0; t < days * G.DAY; t += 60) { await h.see(); if (ok()) return; await h.run(60); } await h.shot('fault'); throw new Error(`${what} after ${days} days: ${state()}`); };
  /** The card of a town: a tap on the sign or the store that stands in it, with the hand beside it, or `far` from it on its name in the wide view; by keys in the wide view, from mark to mark, and Enter. */
  const open = async (t, far = false) => {
    /* the store says the same of the trade as the town, with its own name on top */ const is = () => h.p.evaluate((name) => { const e = document.querySelector('.gw-card'); const top = e?.querySelector('h2')?.innerText ?? ''; return top.startsWith(name) || (/^(Store|Basket)/.test(top) && e.innerText.includes(name)); }, nameOf(t)); await h.see();
    if (keys) { for (let i = 1; i < 20; i++) { await h.shut(); await h.key('KeyV'); await sleep(700); for (let k = 0; k < i; k++) { await h.key('Tab'); await sleep(80); } await h.key('Enter'); await sleep(900); if (await is()) { await h.key('Space'); await sleep(200); return; } } }
    else if (!far) { const near = G.thingsOf(h.w, L, 'homes/sign').filter((x) => x.town === t).concat(G.storesOf(h.w, t)); for (let i = 0; i < 12; i++) { const x = near[(i >> 1) % near.length]; /* people stand about by a small town, and a tap finds them first: with time they go */ if (i > 5) await h.run(80); await h.shut(); if (!(i % 8)) await h.goTo(x.at, 2.5); await sleep(400); const [a, c] = await h.p.evaluate((c) => { const e = __genesis.engine, k = e.cam(); return [(((c % 80) - 39.5) * 16 - k.cx) * k.zoom, ((Math.floor(c / 80) - 45.5) * 8 - 6 - k.cy) * k.zoom]; }, x.at); await h.tap(a + [0, 8, -8, 0, 22, -22, 30, -30][i % 8], c - [0, 6, 12, 18, 4, 10, -6, 2][i % 8]); await sleep(350); if (await is()) return; } }
    if (!keys) /* or by its name in the wide view, as somebody would who does not get at it among the people */ for (let i = 0; i < 4; i++) { await h.shut(); await h.press('The whole valley'); await sleep(900); const at = await h.p.evaluate((t) => { const r = document.querySelector(`.gw-tag[data-name="${t}"]`)?.getBoundingClientRect(); return r?.width ? [r.x + r.width / 2, r.y + r.height / 2] : null; }, t); if (at) await h.tap(...at); else await h.press('Back down'); await sleep(1100); if (await is()) { told.wide = (told.wide ?? 0) + 1; return; } }
    await h.shot('fault'); throw new Error(`the card of ${nameOf(t)} does not open`);
  };
  const says = () => h.p.evaluate(() => document.querySelector('.tp-says')?.innerText.replace(/\n+/g, ' ') ?? '');

  /* ---- what is done ---- */
  /** Marked on a spot far off, carried there and built by the one who is played. */
  const raise = async (d, what, at) => {
    const { of, n, kind } = G.BUILDS[what]; const near = () => h.things(kind).find((x) => G.apart2(x.at, at) < 260); for (let i = 0; i < 30; i++) {
      if (await d.night()) continue; const s = await h.see(); if (near()) return near(); const x = h.things('homes/site').find((y) => y.n.what === what && G.apart2(y.at, at) < 260); if (!x) { if (!s.me.load[of]) await d.fetch(of, Math.min(n, 2)); await d.mustGo(at, 1.5, `where the ${what} goes`); if (!await h.act(`homes/mark ${what}`)) await h.stop(`no ${what} can be marked at ${at}: ${h.why}`); await h.run(20); continue; }
      if (x.holds?.[of]) { await d.mustGo(x.at, 2, `the ${what}`); if (await h.act('homes/build')) await h.over(9600, true); else await h.run(60); continue; }
      if (!s.me.load[of]) { await d.fetch(of, Math.min(n, 2)); continue; } await d.mustGo(x.at, 2, `the ${what}`); if (await h.act('homes/stack')) await h.over(300); else await h.run(40);
    } await h.stop(`the ${what} never stands`);
  };
  const sign = async (d, at) => {
    const old = new Set(Object.keys(h.w.towns)); h.town = 'Farley'; await raise(d, 'sign', at); const t = Object.keys(h.w.towns).find((i) => !old.has(i)); must(t, 'a sign so far off begins no town'); if (!h.w.towns[t].name) { for (let i = 0; i < 20 && !await h.p.$('#gw-name'); i++) await sleep(150); await h.named(); await h.see(); } h.town = null; must(nameOf(t) === 'Farley', `the name was given, and the town is called "${nameOf(t)}"`); await h.shot('sign'); return t;
  };
  const send = async (d, t, l) => {
    await d.mustGo(heartOf(T), 3, 'the town'); for (const id of l) { await d.night(); await h.see(); await h.card(id); if (keys) { await h.key('Space'); await sleep(200); } if (!await h.place('Move to Farley')) await h.press('and-more'); await h.press('Move to Farley'); await reads('lives in Farley now'); await h.shot('sent'); await h.shut(); await h.run(10); await h.see(); must(h.w.people[id].town === t, `${h.w.people[id].name} was sent to Farley and belongs to ${h.w.people[id].town}`); }
    await until(() => l.every((i) => G.apart2(G.placeOf(h.w, h.w.people[i]), heartOf(t)) <= 144), 'not all three are there', 2); await h.shot('there');
  };
  const road = async (cells, t) => {
    /* up to what is marked or stands at its end, and not into it: where the button puts a store is not known before */ await h.see(); const taken = new Set(G.thingsOf(h.w, L).flatMap((x) => (x.kind === 'homes/site' || x.kind === 'life/store' ? [x.at, ...(x.shut ?? [])] : []))); while (cells.length > 2 && taken.has(cells.at(-1))) cells = cells.slice(0, -1);
    const q = makePlanner(h.p, keys ? 'keys' : 'thumb'); await h.shut(); await q.open(); /* so much with one stroke as is on the screen at once */ let held = null; let strokes = 0;
    for (let i = 0; i < cells.length - 1;) { let k = i + 1; const box = (l) => [Math.max(...l.map((c) => c % WIDE)) - Math.min(...l.map((c) => c % WIDE)), Math.max(...l.map((c) => Math.floor(c / WIDE))) - Math.min(...l.map((c) => Math.floor(c / WIDE)))]; while (k + 1 < cells.length) { const [u, v] = box(cells.slice(i, k + 2)); if (u > 7 || v > 14) break; k++; } const got = await q.draw('road', cells.slice(i, k + 1), async () => { held = await q.now(); if (k === cells.length - 1) await h.shot('drawn'); }); strokes++; must(!got?.no, `the road is red: "${held.says}"`); i = k; }
    must(/^Joins (Alderford and Farley|Farley and Alderford)$/.test(held.says), `at the last cell it says "${held.says}"`); await q.done(); await until(() => trade.joined(h.w, T).includes(t), 'the road does not join them', 6); await h.run(HOUR); const d = days(); await d.night(); await open(T); await h.press('trade/open'); await reads('Joined, open', '.tp'); await h.shot('joined'); await h.shut(); return strokes;
  };
  /** Something taxed in a town: its line is there if there is some of it, else it is added. */
  const tax = async (what, n) => { let k = 0; if (!await h.place(`trade/tax-more ${what}`)) { await h.press('trade/more-tax'); await h.press(`trade/add-tax ${what}`); k = 1; } for (; k < n; k++) await h.press(`trade/tax-more ${what}`); };
  const buy = async (what, n) => { await h.press('trade/more-buy'); await h.press(`trade/add-buy ${what}`); for (let i = 1; i < n; i++) await h.press(`trade/buy-more ${what}`); };
  const pick = async () => { await h.press('trade/to-who'); const l = await h.p.evaluate(() => [...document.querySelectorAll('[data-do="trade/who"]')].filter((e) => !/played|hungry|cannot/.test(e.innerText)).map((e) => [e.dataset.what, e.querySelector('b').innerText])); await h.press(l[0][1]); return l[0][0]; };
  const firstTrade = async (d, t, days) => {
    /* over is over once the page has the line of it: who sold or bought what, and for how much */ const t0 = h.w.t; const done = () => h.w.news.some((x) => x.t > t0 && x.say.key.startsWith('trade/back'));
    const trips = () => h.w.slices.trade?.trips ?? {}; const of = () => Object.keys(trips()).find((k) => trips()[k].from === T); const mine = () => trips()[of()]; const cart = () => { const x = h.w.things[of()]; const p = x?.puller && h.w.people[x.puller]; return p ? G.placeOf(h.w, p) : null; };
    /* in the middle of the road they wait until it comes by, on the way there or home: the cart itself has to be on the screen */ const a = heartOf(T), z = heartOf(t); const mid = h.things('homes/road').flatMap((x) => G.cellsOf(x)).sort((x, y) => Math.abs(G.apart2(x, a) - G.apart2(x, z)) - Math.abs(G.apart2(y, a) - G.apart2(y, z)))[0]; let seen = false; const end = h.w.t + days * G.DAY; const trail = [];
    while (!seen && h.w.t < end) {
      if (await d.night()) continue; const s = await h.see(); if (G.apart2(s.at, mid) > 9) { await d.mustGo(mid, 3, 'the middle of the road'); continue; } const c = mine() ? cart() : null; if (c === null || G.apart2(c, s.at) > 25) { if (mine() && trail.at(-1) !== mine().is) trail.push(mine().is); await h.run(mine() ? 8 : 20); continue; }
      await h.shut(); await sleep(400); const at = await h.p.evaluate((c) => { const k = __genesis.engine.cam(); return [(((c % 80) - 39.5) * 16 - k.cx) * k.zoom, ((Math.floor(c / 80) - 45.5) * 8 - k.cy) * k.zoom, innerWidth, innerHeight]; }, c); seen = at[0] > 20 && at[0] < at[2] - 20 && at[1] > 130 && at[1] < at[3] - 200; if (!seen) await h.run(8);
    } if (!seen) await h.shot('fault'); must(seen, `no cart is seen between the two towns in ${days} days: ${trail.join(', ')} ${state()}`); await h.shot('on-the-road');
    const is = mine().is; await open(T, true); await h.press('trade/open'); if (is === 'out') { await reads('On the way to Farley', '.tp-says'); told.line = 'read'; } else told.line = 'seen on the way home'; await h.shot('on-the-way'); await h.shut(); await until(done, 'no trade', 2); await until(() => !mine(), 'the cart is not home', 2); await h.shot('traded');
  };
  /** A real store marked by the new town, for its own people to build. */
  const store = async (d, far) => { for (let i = 0; i < 6; i++) { await d.mustGo(around(far.at, 60).filter((c) => G.openAt(h.w, L, c) && h.reaches(far.at, c) && far.cells.every((x) => G.apart2(x, c) > 4))[i * 9], 1, 'Farley'); /* beside where the road is to go, and until the mark is there: a road that is drawn over it meanwhile takes the place, and nobody is told */ if (await h.act('homes/mark store')) { await h.over(300); await h.see(); if (h.things('homes/site').some((x) => x.n.what === 'store')) break; } if (i === 5) await h.stop(`no store can be marked: ${h.why}`); } await h.shot('store-marked'); };

  const none = (q) => { if (!q) throw new Error('no room for a second town in this valley'); return q; };
  try {
    if (steps.includes('a')) { step = 'a'; const q = none(world(seed, { food: 90, wood: 20, withies: 10 }, () => {})); await page(q.w); const d = days(); const t = await sign(d, q.far.at); const l = G.peopleOf(h.w, T).filter((x) => x.id !== q.a).slice(1, 4).map((x) => x.id); await send(d, t, l); count('a'); told.a = `day ${G.dayOf(h.w.t) + 1}`; }

    if (steps.includes('b')) { step = 'b'; let s; const q = none(world(seed, { food: 90, wood: 20 }, (p, S, far) => { kit(p); s = two(p, far, 0.5); })); await page(q.w); must(!trade.joined(h.w, T).length, 'they are joined already'); told.strokes = await road(s.rest, s.t); count('b'); told.b = `day ${G.dayOf(h.w.t) + 1}`; }

    if (steps.includes('c')) {
      step = 'c'; let s; const q = none(world(seed, { food: 90, wood: 20, fish: 6 }, (p, S, far) => { s = two(p, far); cart(p, T, S.at); p.run(HOUR + 1); trade.pileOf(p.w, T).holds = { gold: 40 }; const X = trade.pileOf(p.w, s.t); X.tools = [{ what: 'axe', level: 2, left: 40 }, { what: 'axe', level: 2, left: 40 }]; })); await page(q.w); const d = days();
      await open(T); await h.press('trade/open'); await reads('Nobody to send', '.tp-says'); await h.press('trade/to-wares'); await tax('fish', 3); await buy('axe', 1); const who = await pick(); await h.shot('chosen'); told.after = await says(); await h.shut(); count('c'); await h.run(2); await h.see(); must(trade.taxOf(h.w, T, 'fish') === 3 && trade.buysOf(h.w, T, 'axe') === 1 && trade.crewOf(h.w, T).join() === who, `chosen on the page and not in the world: ${JSON.stringify(h.w.slices.trade)}`);
      const has = () => G.storesOf(h.w, T).flatMap((x) => x.tools ?? []).filter((x) => x.what === 'axe' && x.level > 1).length + G.peopleOf(h.w).filter((x) => x.town === T && x.kit?.axe?.level > 1).length; await firstTrade(d, s.t, 3); await until(() => has() >= 1, 'no iron axe comes home', 1); told.c = `day ${G.dayOf(h.w.t) + 1}`;
    }

    const gift = async (d, t) => {
      for (let i = 0; i < 8; i++) { await d.night(); const s = await h.see(); const P = trade.pileOf(h.w, T); if (s.me.load.gold) break; if (Object.values(s.me.load).some(Boolean)) await d.empty(); await d.mustGo(P.at, 1.2, 'the pile'); if (!await h.act('hands/lift gold')) await h.stop(`no gold can be taken from the pile: ${h.why}`); await h.over(300); } const n = (await h.see()).me.load.gold; must(n > 0, 'no gold in the hands'); await h.shot('gold');
      const was = trade.goldOf(h.w, t); for (let i = 0; i < 4 && (await h.see()).me.load.gold; i++) { await d.night(); await h.see(); await d.mustGo(trade.pileOf(h.w, t).at, 1.2, 'the other pile'); if (!await h.act('hands/put-pile gold')) await h.stop(`the gold cannot be given: ${h.why}`); await h.over(300); } await h.see(); const now = trade.goldOf(h.w, t); must(now === was + n, `${n} gold was carried, and Farley has ${now} after ${was}`); return now;
    };
    if (steps.includes('d')) { step = 'd'; let s; const q = none(world(seed, { food: 90, wood: 20 }, (p, S, far) => { s = two(p, far); p.run(HOUR + 1); trade.pileOf(p.w, T).holds = { gold: 30 }; })); await page(q.w); const n = await gift(days(), s.t); await open(s.t); const said = await h.p.evaluate(() => document.querySelector('.gw-card [data-gold]')?.dataset.gold); must(said === String(n), `the card says ${said} gold, and there are ${n}`); await h.shot('given'); await h.shut(); count('d'); told.d = `${n} gold`; }

    if (steps.includes('e')) {
      step = 'e'; const q = none(world(seed, { food: 30, wood: 30, withies: 10 }, (p, S) => { kit(p); cart(p, T, S.at); const l = G.peopleOf(p.w, T).filter((x) => x.id !== p.a).slice(0, 2); for (const x of l) p.set(x.id, { aim: 'fisher', practice: { fisher: 60 } }); })); await page(q.w); const d = days(); const t = await sign(d, q.far.at); await d.empty(); await raise(d, 'basket', q.far.at); await d.empty(); const l = G.peopleOf(h.w, T).filter((x) => x.id !== q.a && x.aim !== 'fisher').slice(-3).map((x) => x.id); await send(d, t, l); await d.night(); /* a basket holds ten and is soon full: what is bought needs a real store, which the three build themselves once it is marked */ await store(d, q.far); await road(q.far.cells, t); await until(() => G.storesOf(h.w, t).some((x) => x.room >= G.ROOM.store), 'the three build no store', 8);
      await d.night(); await d.mustGo(heartOf(t), 3, 'Farley'); await open(t); await h.press('trade/open'); await h.press('trade/to-wares'); await buy('fish', 6); /* 30: with 15 they fish some themselves, less than a full load is missing then, and no cart ever goes */ await h.shut(); await d.night(); await d.mustGo(heartOf(T), 3, 'Alderford'); await open(T); await h.press('trade/open'); await h.press('trade/to-wares'); await tax('fish', 8); await pick(); await h.shot('chosen'); told.after = await says(); await h.shut(); /* three people in a place of their own have no gold to pay with for a long time, and the page says so: it is carried there */ await until(() => trade.goldOf(h.w, T) >= 30, 'no gold in Alderford', 6); if (trade.goldOf(h.w, t) < 24) { await d.night(); await open(T); await h.press('trade/open'); told.gold = await says(); await h.shot('no-gold'); await h.shut(); told.gift = await gift(d, t); } count('e'); await firstTrade(d, t, 8); told.e = `day ${G.dayOf(h.w.t) + 1}`;
    }
    if (steps.includes('f')) {
      step = 'f'; const q = none(world(seed, { food: 30, wood: 30, withies: 10 }, (p, S) => { kit(p); cart(p, T, S.at); const l = G.peopleOf(p.w, T).filter((x) => x.id !== p.a).slice(0, 2); for (const x of l) p.set(x.id, { aim: 'fisher', practice: { fisher: 60 } }); })); await page(q.w); const d = days(); const t = await sign(d, q.far.at); await d.empty();
      const l = G.peopleOf(h.w, T).filter((x) => x.id !== q.a && x.aim !== 'fisher').slice(-3).map((x) => x.id); await send(d, t, l); await d.night(); await d.mustGo(heartOf(t), 3, 'Farley'); await open(t); told.card = (await h.text('.gw-card')).replace(/\n+/g, ' | ').slice(0, 300); await h.shot('no-basket'); await h.shut();
      /* without a store or a basket it is no town to trade with, and a road that is drawn to it says nothing: the least there can be is a basket */ await raise(d, 'basket', q.far.at); await d.empty(); await d.night(); if (process.env.STORE) await store(d, q.far); await road(q.far.cells, t); const look = async (id) => { await d.night(); await d.mustGo(heartOf(id), 3, nameOf(id)); await open(id); await h.press('trade/open'); };
      await look(t); await h.press('trade/to-wares'); await buy('fish', Number(process.env.BUY ?? 2)); await h.shot('bought'); await h.shut(); await look(T); await h.press('trade/to-wares'); await tax('fish', 3); await pick(); await h.shot('chosen'); told.after = await says(); await h.shut(); count('f');
      /* every morning they look what it says, and only when it says that the other town has no gold is some carried there */ told.said = []; const back = () => h.w.news.some((x) => x.say.key.startsWith('trade/back')); for (let i = 0; i < 12 && !back(); i++) {
        const day = G.dayOf(h.w.t); await until(() => back() || (G.dayOf(h.w.t) > day && G.hourOf(h.w.t) >= 9), 'no morning', 2); if (back()) break; await look(T); const it = await says(); told.said.push(`day ${G.dayOf(h.w.t) + 1}: ${it}`); await h.shot('says'); await h.shut(); if (process.env.DIARY) console.log(state()); if (/Farley has no gold/.test(it) && trade.goldOf(h.w, T) >= 10) { await gift(d, t); told.gifts = (told.gifts ?? 0) + 1; }
      } if (!back()) { await look(t); await h.shot('farley'); await h.shut(); throw new Error(`no trade in twelve days: ${told.said.join('; ')} ${state()}`); } told.f = `day ${G.dayOf(h.w.t) + 1}`; await h.shot('traded');
    }
    if (h.faults.length) throw new Error(`the page complains: ${h.faults[0]}`); if (h.wrong.length) throw new Error(`a button did something else: ${h.wrong[0]}`); await h.close(); return { ok: true, taps, ...told };
  } catch (e) { const why = h?.trace ? ` ${JSON.stringify(h.trace.last?.slice(-3))}` : ''; await h?.shot('fault').catch(() => {}); await h?.close().catch(() => {}); return { bad: `${step}: ${e.message}${why}`.slice(0, 2400), taps, ...told }; }
}

const dir = mkdtempSync(join(tmpdir(), 'genesis-trade-')); writeFileSync(join(dir, 'game.html'), await onePage({ big: true })); const url = pathToFileURL(join(dir, 'game.html')).href;
const b = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const seeds = Array.from({ length: Number(many) }, (_, i) => i + Number(from)); const all = seeds.length; let good = 0; const sums = {}; const lane = async () => { while (seeds.length) { const s = seeds.shift(); const r = await play(b, url, s); if (r.ok) good++; else process.exitCode = 1; for (const k in r.taps) (sums[k] ??= []).push(r.taps[k]); console.log(`  ${s}: ${JSON.stringify(r)}`); } };
await Promise.all([lane(), lane()]); await b.close(); rmSync(dir, { recursive: true, force: true }); for (const k in sums) { const l = sums[k].sort((x, y) => x - y); console.log(`  (${k}) ${keys ? 'keys' : 'touches'}, least / middle / most of ${l.length}: ${l[0]} / ${l[l.length >> 1]} / ${l.at(-1)}`); } console.log(`${good === all ? 'ok   ' : 'FAIL '}a second town, a road, a trade and a gift, by ${keys ? 'keys' : 'touch'} alone: ${good} of ${all}`);

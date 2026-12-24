// Somebody who plays the page: by one thumb at 390 x 844, or by keys alone at 1280 x 800. The world is read to know where to go, as somebody sees it on the screen, and is never written to; only the clock is helped on.
// Every press is held against what was written on the button. What the game answers is kept in `wrong`, and the steps of `whole.mjs` stop on it.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { bring, find, meant, settle } from './press.mjs';
import { G, L, WIDE } from './play.mjs';

const { apart2 } = G;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const WALKS = ['ring', 'thumb', 'finger'], PLACES = ['row', 'column', 'curve'];
export const around = (c, r2) => { const l = []; for (let v = -14; v <= 14; v++) for (let u = -14; u <= 14; u++) if (u * u + v * v <= r2) l.push(c + v * WIDE + u); return l.sort((a, b) => apart2(a, c) - apart2(b, c)); };

export function makeHand(p, { keys, url, seed, pictures }) {
  const h = { p, keys, seed, presses: 0, missed: 0, slipped: 0, faults: [], wrong: [], walk: 'ring', w: null }; let shots = 0; const kept = {};
  p.on('pageerror', (e) => h.faults.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') h.faults.push(m.text()); }); if (pictures) mkdirSync(pictures, { recursive: true });

  /* ---- what is on the screen ---- */
  const text = (q = '.gw') => p.evaluate((q) => document.querySelector(q)?.innerText.replace(/\n+/g, ' | ') ?? '', q);
  const shot = async (n) => { if (pictures) { await sleep(250); await p.screenshot({ path: join(pictures, `${seed}-${String(++shots).padStart(2, '0')}-${n}.png`) }); } };
  const stop = async (why) => { /* for whoever looks for the reason: where they went last, and what was sent */ h.trace = { why, last: h.last, pressed: h.pressed.slice(-25), ...await p.evaluate(() => ({ log: __genesis.session().texts().log.slice(-2500), news: __genesis.world().news.slice(-6), me: __genesis.steered() })).catch(() => ({})) }; throw new Error(`${why}${h.why ? ` (the last that could not be pressed: ${h.why})` : ""}. On the screen: ${(await text()).slice(0, 420)}`); };
  const place = (t, ready = false) => find(p, t, ready);
  /** The world as it is now, and whoever is steered. The land itself never changes and is fetched once. */
  const see = async () => {
    const w = JSON.parse(await p.evaluate((had) => JSON.stringify(__genesis.world(), (k, v) => (k === 'survey' && had ? undefined : v)), !!kept.l0_0)); for (const [l, x] of Object.entries(w.lands)) x.survey = kept[l] ??= x.survey; h.w = w;
    const ill = w.dead[0] ? `${w.dead[0].name ?? 'somebody'} is dead` : Object.values(w.people).filter((q) => q.down !== null).map((q) => `${q.name} cannot walk`)[0]; if (ill) await stop(`${ill}, day ${G.dayOf(w.t) + 1} at ${hourOf(w)}`);
    const me = Object.values(w.people).find((q) => q.by === 'u1'); if (!me) await stop('nobody is steered'); return { me, at: G.placeOf(w, me), hour: (7 + w.t / 600) % 24, other: Object.values(w.people).find((q) => q !== me) };
  };
  const hourOf = (w) => `${G.hourOf(w.t)}`;
  const things = (kind) => Object.values(h.w.things).filter((x) => x.kind === kind && x.land === L);
  const nearest = (l, c) => [...l].sort((a, b) => apart2(a.at, c) - apart2(b.at, c));
  const reaches = (from, to) => G.reach(h.w, L, from, G.stand(h.w, L, to));

  /* ---- the clock ---- */
  const run = async (n) => { await p.evaluate((n) => __genesis.session().run(n), n); await sleep(20); };
  /** On until nothing is left of what they are at, or until dusk if that is asked for, or `most` ticks. */
  const over = async (most = 2000, dusk = false) => { const done = await p.evaluate((most, dusk) => { const s = __genesis.session(); for (let i = 0; ; i += 10) { if (!s.waiting() && !__genesis.steered()?.plan) return true; const hour = (7 + __genesis.world().t / 600) % 24; if (i >= most || (dusk && (hour >= 18.7 || hour < 6))) return false; s.run(10); } }, most, dusk); await sleep(160); return done; };
  const till = async (hour) => { await p.evaluate((hour) => { for (let i = 0; i < 1500 && Math.floor((7 + __genesis.world().t / 600) % 24) !== hour; i++) __genesis.session().run(10); }, hour); await sleep(200); };

  /* ---- one press ---- */
  const key = async (k) => { h.presses++; await p.keyboard.press(k); };
  const tap = async (x, y) => { h.presses++; await p.touchscreen.tap(x, y); };
  const isOn = (t) => p.evaluate((t) => { const e = document.activeElement?.closest('button'); return __is(e, t) && e.getAttribute('aria-disabled') !== 'true'; }, t);
  /* on one that can be pressed: of two with the same meaning the gray one may come first */
  const focus = async (t) => { for (let i = 0; i < 60; i++) { if (await isOn(t)) return true; await key('Tab'); await sleep(15); } return false; };
  /** A button of the page itself, on a card or in the menu: by the key that is written on it, by Tab and Enter, or by the thumb once it stands still. */
  const press = async (t, seconds = 6) => {
    const end = Date.now() + seconds * 1000; let at = null; while (!(at = await place(t)) && Date.now() < end) await sleep(60); if (!at) await stop(`no button "${t}"`);
    for (let i = 0; i < 8; i++) { await sleep(120); const now = await place(t); if (now && now.x === at.x && now.y === at.y) break; at = now ?? at; } if (at.no) await stop(`"${t}" cannot be pressed`);
    if (!keys) await tap(at.x, at.y); else { const sign = await p.evaluate((t) => [...document.querySelectorAll('.gw button')].find((e) => e.offsetParent && __is(e, t))?.querySelector('kbd')?.innerText ?? null, t); if (sign?.length === 1) await key(sign.toLowerCase()); else if (await focus(t)) await key('Enter'); else await stop(`the keys never get to "${t}"`); } await sleep(220);
  };
  /** Something written into a line on the page, as somebody would: by a tap on it, or where the keys are already. */
  const write = async (sel, t) => { if (!keys) { const r = await (await p.$(sel)).boundingBox(); await tap(r.x + r.width / 2, r.y + r.height / 2); await sleep(150); } if (!await p.evaluate((sel) => document.activeElement === document.querySelector(sel), sel)) await stop(`${sel} does not take what is written`); h.presses += t.length; await p.keyboard.type(t, { delay: 15 }); if (await p.evaluate((sel) => document.querySelector(sel).value, sel) !== t) await stop(`"${t}" was written, and it reads otherwise`); };
  /** The page asks for a name as soon as a sign stands, whoever put in the last piece: it is given then, and not closed. */
  const named = async () => { if (!h.town || !await p.$('#gw-name')) return; await write('#gw-name', h.town); await shot('naming'); await press('name-it'); await run(10); };
  const shut = async () => { await named(); for (let i = 0; i < 4 && await p.$('.gw-over, .gw-card'); i++) { if (keys) await key('Escape'); else { const x = await place('Close') ?? await place('Back'); if (x) await tap(x.x, x.y); } await sleep(200); } };
  /** Whether somebody should lead is asked under the lines at the top, over much of the picture, until it is answered. */
  const answer = async () => { const at = await place('Not yet'); if (!at) return; const yes = seed % 2 === 0; await shot('question'); const who = (await p.evaluate(() => [...document.querySelectorAll('.gw button')].map((e) => /^Yes, (.*) leads/.exec(e.innerText)?.[1]).find(Boolean))); await press(yes ? `Yes, ${who} leads` : 'Not yet'); await run(6); await see(); const id = Object.values(h.w.people).find((q) => q.name === who)?.id; if (!!h.w.slices.lead?.leaders.includes(id) !== yes) await stop(`${yes ? 'yes' : 'not yet'} was said to ${who}, and it is not so`); };
  /** Until the buttons have stood still for as long as the page holds a change back. */
  const calm = () => p.evaluate(() => new Promise((ok) => { let was = null; let since = performance.now(); const t0 = since; const f = () => { const now = document.querySelector('.gw-acts')?.innerText ?? ''; const t = performance.now(); if (now !== was) { was = now; since = t; } if (t - since > 380 || t - t0 > 2500) ok(); else setTimeout(f, 40); }; f(); }));
  /** Where the button is and what lies over its middle, for the message. */
  h.pressed = []; const lies = (t) => p.evaluate((t) => { const name = (e) => (e ? `${e.tagName.toLowerCase()}.${e.className?.baseVal ?? e.className}` : 'nothing'); return JSON.stringify({ those: [...document.querySelectorAll('.gw button')].filter((e) => __is(e, t) || ['more', 'Close'].some((x) => __is(e, x))).map((e) => { const r = e.getBoundingClientRect(); const o = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return [e.dataset.do ?? e.innerText, e.className, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), 'young' in e.dataset, e.getAttribute('aria-disabled'), e.contains(o) ? 'free' : `under ${name(o)} in ${name(o?.parentElement)}`]; }), acts: document.querySelector('.gw-acts')?.className, over: !!document.querySelector('.gw-over') }); }, t);
  /** What can be done from here, by its button or from behind More or Make. Whether it was done. What the page did is held against what was written on the button. */
  const act = async (t) => {
    const why = []; await shut(); for (let tries = 0; tries < 3; tries++) {
      await calm(); await p.evaluate(() => { window.__did = window.__down = null; });
      if (!await p.evaluate((t) => [...document.querySelectorAll('.gw-acts button')].some((e) => __is(e, t) && e.getAttribute('aria-disabled') !== 'true'), t)) { if (!await bring(p, t, keys)) { why.push(`neither here nor behind More, ${await lies(t)}`); await run(4); continue; } h.presses++; await sleep(100); }
      const at = await find(p, t, true); if (!at) { why.push(`gone again, ${await lies(t)}`); await shut(); continue; }
      const said = await p.evaluate((t, x, y) => { const e = document.elementFromPoint(x, y)?.closest('button'); return e && __is(e, t) ? { do: e.dataset.do, line: e.dataset.line, what: e.dataset.what, text: e.innerText.replace(/\n+/g, ' | ') } : null; }, t, at.x, at.y); if (!said) { why.push(`something else lies over it: ${await p.evaluate((x, y) => document.elementFromPoint(x, y)?.outerHTML.slice(0, 120), at.x, at.y)}`); continue; }
      if (!keys) await tap(at.x, at.y); else if (at.key && !await p.$('.gw-over')) await key(at.key); else if (await focus(t)) await key('Enter'); else { await shut(); continue; }
      await sleep(120); if (await p.$('.gw-put')) { h.presses++; if (!await settle(p, keys)) { await run(4); continue; } }
      const { did, down } = await p.evaluate(() => ({ did: __did, down: __down })); if (!did) { why.push('pressed, and nothing came of it'); h.missed++; continue; }
      if (!keys && down && down.line !== said.line) { /* the button became another one as the thumb came down: it is held to what stood on it then */ h.slipped++; if (did.kind !== down.do || (down.what && did.what && down.what !== did.what)) h.wrong.push(`"${down.text}" (${down.line}) did ${did.kind} ${did.what ?? ''}`); await over(400); continue; }
      if (did.kind !== said.do || (said.what && did.what && said.what !== did.what)) h.wrong.push(`"${said.text}" (${said.line}) did ${did.kind} ${did.what ?? ''}`); h.pressed.push(`${h.w?.t ?? 0}: ${said.text}`); return said.text;
    } /* for the message, when whoever plays cannot go on without it */ const { me } = await see(); h.why = `${why.join('; ')}. By the rules: ${G.offersOf(h.w, me, G.parts).filter((o) => t.split('|').some((x) => { const [k, g] = x.split(' '); return (o.act.kind === k || o.say.key.startsWith(k)) && (!g || o.say.with?.what === g); })).map((o) => `${o.act.kind} ${o.rank ?? 5} ${o.whyNot?.key ?? 'can be done'}`).join(', ') || 'not offered'}, ${JSON.stringify({ at: G.placeOf(h.w, me), load: me.load, plan: me.plan?.why.key ?? null, woke: h.w.t - me.woke, hour: G.hourOf(h.w.t) })}`; return null;
  };

  /* ---- getting about ---- */
  const onScreen = (cells) => p.evaluate((l) => { const c = __genesis.engine.cam(), e = __genesis.engine; const a = e.framer.at(__genesis.steered()); return { spots: l.map((q) => [(((q % 80) - 39.5) * 16 - c.cx) * c.zoom, ((Math.floor(q / 80) - 45.5) * 8 - c.cy) * c.zoom]), me: [(a[0] - c.cx) * c.zoom, (a[1] - c.cy) * c.zoom] }; }, cells);
  /** The last of these places where a finger comes down on nothing but the ground. A button less than a finger's width away takes the touch. */
  const free = (l) => p.evaluate((l) => { for (let i = l.length - 1; i >= 0; i--) { const [x, y] = l[i]; if (x > 14 && x < innerWidth - 14 && y > 80 && y < innerHeight - 44 && [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]].every(([a, b]) => !document.elementFromPoint(x + a, y + b)?.closest('button, .gen-pad, .gw-card') && document.elementFromPoint(x, y)?.tagName === 'CANVAS')) return [x, y]; } return null; }, l);
  /** The heading held for so many ticks, in the way that was chosen: the arrows, the ring in its corner, a ring under the thumb, or a finger that rests on the ground. */
  const lean = async (dx, dy, ticks, me) => {
    const n = Math.hypot(dx, dy) || 1; const x = dx / n, y = dy / n; const going = async () => { await p.evaluate(async () => { for (let i = 0; i < 30 && !__genesis.steered()?.mask; i++) await new Promise((r) => setTimeout(r, 20)); }); await run(ticks); };
    if (keys) { const l = [...(Math.abs(x) > 0.38 ? [x > 0 ? 'ArrowRight' : 'ArrowLeft'] : []), ...(Math.abs(y) > 0.38 ? [y > 0 ? 'ArrowDown' : 'ArrowUp'] : [])]; h.presses += l.length; for (const k of l) await p.keyboard.down(k); await going(); for (const k of l) await p.keyboard.up(k); await sleep(40); return; }
    let from = null; let to = null;
    if (h.walk === 'ring') { const r = await (await p.$('.gen-pad')).boundingBox(); from = [r.x + r.width / 2, r.y + r.height / 2]; to = [from[0] + x * 36, from[1] + y * 36]; }
    else if (h.walk === 'thumb') { from = await free([[90, 480], [300, 480], [195, 440], [120, 560], [270, 560], [195, 620]]); if (from) to = [from[0] + x * 36, from[1] + y * 36]; }
    else for (const turn of [0, 0.4, -0.4, 0.8, -0.8]) /* a little to one side when a button lies that way */ { const a = Math.atan2(y, x) + turn; from = await free([32, 40, 48, 60, 75, 90, 120, 150, 180].map((k) => [me[0] + Math.cos(a) * k, me[1] + Math.sin(a) * k])); if (from) break; }
    if (!from) { await run(6); return; } h.presses++; const f = await p.touchscreen.touchStart(...from); if (to) await f.move(...to); else await sleep(560); /* shorter is a tap */ await going(); await f.end(); await sleep(60);
  };
  const strays = async () => { const did = await p.evaluate(() => { const d = window.__did; window.__did = null; return d; }); if (did) h.pressed.push(`${h.w.t}: no button was meant, and a touch on the way did ${did.kind} ${did.what ?? ''}`); }; // a button may come under the finger as it goes down
  /** Along the way there, a stretch at a time: a tap where the ground can be seen, and the heading held for the last steps. By keys all of it is held. True within `near` cells, or once `till` says so. */
  const goTo = async (cell, near = 1.5, till = null) => {
    let was = -1; let stuck = 0; const been = {}; h.last = []; await p.evaluate(() => { window.__did = null; }); for (let i = 0; i < (keys ? 260 : 80); i++) {
      await strays(); await answer(); await shut(); if (await place('Back to')) { await press('Back to'); await sleep(450); } const { at } = await see(); if (apart2(at, cell) <= near * near + 0.01 || (till && await till())) return true; const end = G.stand(h.w, L, cell); if (at === end) return near >= 1; if (!G.reach(h.w, L, at, end)) return false; stuck = at === was ? stuck + 1 : 0; was = at; if (stuck > 10) return false;
      if (!keys && (been[at] = (been[at] ?? 0) + 1) % 3 === 0 && !stuck) { /* past it and back again: some steps away, and then a tap on the very spot */ const away = around(cell, 100).filter((q) => apart2(q, cell) >= 49 && G.openAt(h.w, L, q) && !G.offers.boar.minds(h.w, L, q) && reaches(at, q) && G.sideOf(h.w, L, q) === G.sideOf(h.w, L, at)); const { spots } = await onScreen(away); const to = await free(spots); if (to) { await tap(...to); await sleep(90); await shut(); await over(400); await sleep(120); continue; } }
      const way = []; for (let g = 0; g < 60_000 && way.at(-1) !== end; g += 400) { const q = G.along(h.w, L, at, end, g); if (q !== way.at(-1)) way.push(q); }
      const { spots, me } = await onScreen(way); const ahead = spots[Math.min(stuck > 3 ? 1 + (stuck % 2) : 3, spots.length - 1)]; /* on a log they are drawn a little beside the cell they are on: after some tries it goes by the cell */ const by = stuck > 3 ? (await onScreen([at])).spots[0] : me; const dx = ahead[0] - by[0], dy = ahead[1] - by[1]; const held = Math.min(10, 1 + Math.floor(way.length / 2)) + (stuck % 4); if (keys) { await lean(dx, dy, held, me); continue; }
      const spot = await free(spots.slice(0, Math.max(1, spots.length - (stuck > 1 ? stuck : 0)))); if (!spot || stuck > 2 || Math.hypot(spot[0] - me[0], spot[1] - me[1]) < 44) { h.last.push(`${at} held ${Math.round(dx)} ${Math.round(dy)}`); await lean(dx, dy, Math.min(5, held), me); continue; }
      h.last.push(`${at} tapped ${spot.map(Math.round)}`); await tap(...spot); await sleep(90); if (await p.$('.gw-card')) { await shut(); stuck++; continue; } await over(400); await sleep(120);
    } return false;
  };

  /* ---- cards ---- */
  const title = () => p.evaluate(() => document.querySelector('.gw-card h2')?.innerText ?? null);
  /** Until the view has stopped: it glides back when a card is closed, and nobody taps on what still moves. */
  const still = () => p.evaluate(() => new Promise((ok) => { let was = ''; let same = 0; const t0 = performance.now(); const f = () => { const c = __genesis.engine.cam(); const now = `${Math.round(c.cx)},${Math.round(c.cy)}`; same = now === was ? same + 1 : 0; was = now; if (same >= 3 || performance.now() - t0 > 1500) ok(); else setTimeout(f, 40); }; f(); }));
  const spotOf = (id) => p.evaluate((id) => { const e = __genesis.engine, c = e.cam(); const a = e.framer.at(__genesis.world().people[id]); return a && [(a[0] - c.cx) * c.zoom, (a[1] - 11 - c.cy) * c.zoom]; }, id);
  /** The card of somebody: by a tap on them, or by keys with Tab, and C for whoever is steered. The view is drawn along until they are in the clear part of it. */
  const card = async (id) => {
    const { name } = h.w.people[id]; await shut(); if (keys && id === await p.evaluate(() => __genesis.steered()?.id)) { await key('KeyC'); await sleep(300); if (await title() === name) return; }
    h.last = []; for (let i = 0; i < 24; i++) {
      if (keys) await key('Tab'); else {
        await still(); const at = await spotOf(id); if (!at) { await run(20); continue; } const [x, y] = at; h.last.push(at.map(Math.round).join()); const top = Math.max(105, 20 + await p.evaluate(() => document.querySelector('.gw-lines')?.getBoundingClientRect().bottom ?? 0));
        const hidden = !await free([[x, y]]); if (x < 30 || x > 360 || y < top || y > 600 || hidden) { /* also from under a button; and a card that lies open takes the pull */ if (await title()) { await shut(); await still(); if (!hidden || await free([await spotOf(id)])) continue; } const cut = (d, most) => Math.max(-most, Math.min(most, d)); const mx = cut(195 - x, 150), my = cut((top + 600) / 2 - y, 90); h.presses++; /* one finger pulls the view only with the ring in its corner: in the other two ways it walks, and two fingers pull */ const f = []; for (const d of h.walk === 'ring' ? [0] : [-35, 35]) f.push([d, await p.touchscreen.touchStart(195 + d - mx / 2, 320 - my / 2)]); for (let k = 1; k <= 8; k++) for (const [d, one] of f) await one.move(195 + d - mx / 2 + (mx * k) / 8, 320 - my / 2 + (my * k) / 8); for (const [, one] of f) await one.end(); await sleep(100); continue; }
        const [a, b] = [[0, 0], [0, -5], [7, 0], [-7, 0], [0, 6]][i % 5]; if (await free([[x + a, y + b]])) await tap(x + a, y + b); else await shut();
      }
      await sleep(keys ? 120 : 260); const got = await title(); if (got === name) { await sleep(320); return; } if (!keys && h.last.length) h.last[h.last.length - 1] += got ? ` (${got})` : ' (no card)'; if (!keys && !(got && i % 3 !== 2)) await shut(); /* two on one spot: another tap there opens the next card */ if (i % 6 === 5) { /* whoever has work goes on with it, and is followed */ const { at } = await see(); const c = G.placeOf(h.w, h.w.people[id]); if (apart2(at, c) > 25 && reaches(at, c)) await goTo(c, 3); else await run(40); }
    } await stop(`the card of ${name} never opens; seen at ${h.last.join(' ')}`);
  };
  /** "Tap where": one of these cells, seen, with nobody on it; by keys the arrows from the middle of the picture. The cell it was. */
  const aim = async (cells) => {
    await sleep(420);
    if (keys) { const from = await p.evaluate(() => { const c = __genesis.engine.cam(); return [Math.floor((c.cx + innerWidth / c.zoom / 2) / 16 + 40), Math.floor((c.cy + innerHeight / c.zoom / 2) / 8 + 46)]; }); const to = cells.sort((a, b) => apart2(a, from[1] * WIDE + from[0]) - apart2(b, from[1] * WIDE + from[0]))[0]; await key('Enter'); const du = to % WIDE - from[0], dv = Math.floor(to / WIDE) - from[1]; for (let i = 0; i < Math.abs(du); i++) await key(du > 0 ? 'ArrowRight' : 'ArrowLeft'); for (let i = 0; i < Math.abs(dv); i++) await key(dv > 0 ? 'ArrowDown' : 'ArrowUp'); await sleep(200); await shot('aim'); await key('Enter'); await sleep(250); return to; }
    await shot('aim'); for (const q of cells) { const { spots: [[x, y]] } = await onScreen([q]); const clear = x > 20 && x < 370 && y > 90 && y < 780 && await p.evaluate((x, y) => [[0, 0], [0, -22], [0, 22], [-18, 0], [18, 0]].every(([a, b]) => document.elementFromPoint(x + a, y + b)?.tagName === 'CANVAS'), x, y); if (!clear) continue; await tap(x, y); await sleep(300); return q; } await stop('no such ground is on the screen');
  };

  /* ---- the first screen, and the menu ---- */
  /** One of the two, a gift, and down to them. */
  const begin = async (gift) => {
    await meant(p); await p.goto(`${url}?check=1&seed=${seed}`); await p.waitForSelector('.gw-two button', { timeout: 30_000 }); await sleep(500); await shot('begin'); const name = await p.evaluate((k) => document.querySelectorAll('.gw-two button span')[k].innerText, seed % 2);
    for (const t of [name, gift]) { if (keys) { if (!await focus(t)) await stop(`the keys never get to "${t}"`); await key('Enter'); } else { const at = await place(t); if (!at) await stop(`no button "${t}"`); await tap(at.x, at.y); } await sleep(200); }
    await p.evaluate(async () => { for (let i = 0; i < 150 && !(window.__genesis?.steered() && __genesis.engine.cam().zoom >= 2); i++) await new Promise((r) => setTimeout(r, 100)); }); await sleep(300);
    await p.evaluate(() => { window.addEventListener('pointerdown', (ev) => { const b = ev.target.closest?.('button[data-line]'); if (b) window.__down = { do: b.dataset.do, line: b.dataset.line, what: b.dataset.what, text: b.innerText.replace(/\n+/g, ' | ') }; }, true); const e = __genesis.engine; for (const k of ['act', 'place']) { const f = e[k]; e[k] = (o) => { if (!o.whyNot) window.__did = { kind: o.give?.k ?? o.act.kind, line: o.say.key, what: o.say.with?.what ?? null }; f(o); }; } }); const { me } = await see(); if (me.name !== name) await stop(`"${name}" was chosen, and ${me.name} is steered`); await shot('close');
  };
  /** How to walk and where the buttons are, in the menu. */
  const ways = async (walk, where, flip) => {
    if (keys) await key('Escape'); else await press('Valley menu'); await sleep(300); await shot('menu'); for (const t of [...(keys ? [] : [`walk-${walk}`]), `where-${where}`, ...(flip && !keys ? ['flip'] : [])]) await press(t);
    const is = await p.evaluate(() => { const e = document.querySelector('.gw'); return [e.dataset.walk, e.dataset.where, e.classList.contains('flip')]; }); if ((!keys && is[0] !== walk) || is[1] !== where || (!keys && is[2] !== !!flip)) await stop(`${walk}, ${where} and ${!!flip} were chosen, and it is ${is.join(', ')}`); await shut(); h.walk = walk;
  };
  return Object.assign(h, { text, shot, stop, place, see, things, nearest, reaches, run, over, till, key, tap, press, write, shut, named, act, goTo, card, aim, begin, ways });
}

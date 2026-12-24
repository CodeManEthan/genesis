// The laws of docs/game/foundation.md, section 9, but for the land, which has a check of its own.
//   node scripts/game/laws.mjs            all of them, one line each
//   node scripts/game/laws.mjs squads     those with this word in their name
import { fileURLToPath } from 'node:url';
import { G, N, begin, copyOf, court, dice, headTo, joined, mealsWatched, middle, most, partial, parts, play, replay, seedOf, strayed, surveyFor, tangled, unmet, withPart } from './lib.mjs';
import { homestead } from './homestead.mjs';
import { Play, worked } from './play.mjs';

const { HOUR, DAY, CELL } = G;
const sum = G.checksum; const nums = (all, k) => all.map((r) => r[k]).filter((n) => n !== undefined); const one = (n) => Number(n.toFixed(1));
const LOGS = 12; const LONG = 20_000;
/** One of the played logs: eight people, squads formed and sent about, absences, any offer. Two of three begin with nothing, and every third with a store, a house and a fire, laid out by entries of its log. */
async function played(i, to = LONG, extra = {}) {
  const seed = seedOf(i % 6); const survey = await surveyFor(seed); const list = G.ordered(extra.parts ?? parts); const s = begin(seed, survey, list);
  const laid = []; if (i % 3 === 2) homestead(copyOf(s.world), { parts: list, refused: [], flow: {} }, {}, (part, l) => laid.push([part, l]));
  s.early = [...laid.map(([, d]) => ({ t: 1, by: 'u0', k: 'lead/orders', d })), { t: 1, by: 'u0', k: 'lead/orders', d: Array.from({ length: 6 }, (_, k) => ({ do: 'join', name: `N${k}`, born: -400, look: k, trait: G.TRAITS[k % 3], land: 'l0_0', at: survey.places.home, town: Object.keys(s.world.towns)[0] })) }, s.log.at(-1)];
  G.live(s.world, s.early, 2, list, s.bag); const log = [...s.early, ...play(s, to, `log ${i}`, { orders: true, away: i % 2 === 1, ...extra })]; return { ...s, seed, survey, log, end: s.world.t };
}
const again = (s, to = s.end, bag) => replay(s.seed, s.survey, s.log, to, s.parts, bag);
const go = (w, log, to, list, bag) => { G.live(w, log, to, list, bag); return w; };

const laws = [
  ['same log, same world', LOGS, async (i) => {
    const s = await played(i); return { bad: sum(again(s)) === sum(s.world) ? '' : 'another world the second time', n: s.log.length, away: s.log.filter((e) => e.k === 'world/away').length, squads: s.log.filter((e) => e.d?.[0]?.do === 'muster').length };
  }, (all) => `${all.length} logs of ${LONG} ticks and more, ${middle(nums(all, 'n'))} entries each, ${nums(all, 'away').reduce((a, b) => a + b)} absences, ${nums(all, 'squads').reduce((a, b) => a + b)} squads formed`],

  ['the same in Chromium', 1, async () => {
    const logs = []; for (let i = 0; i < 4; i++) { const s = await played(i); logs.push({ seed: s.seed, survey: s.survey, log: s.log, end: s.end, sum: sum(s.world) }); }
    const got = await inChromium(logs); const wrong = logs.filter((l, i) => l.sum !== got[i]).length; return { bad: wrong ? `${wrong} of ${logs.length} differ` : '' };
  }, () => '4 logs, the same checksums as in Node'],

  ['a copy at any moment and the rest', LOGS, async (i) => {
    const s = await played(i); const r = dice(`copies ${i}`); for (let k = 0; k < 7; k++) { const at = 2 + r(LONG - 2); const w = copyOf(again(s, at)); if (sum(go(w, s.log, s.end, s.parts)) !== sum(s.world)) return { bad: `from tick ${at} on it differs` }; } return {};
  }, (all) => `${all.length * 7} copies, none differs`],

  ['a cut log is the start of the longer one', LOGS, async (i) => {
    const s = await played(i); const at = 2 + dice(`cut ${i}`)(LONG - 2); const w = again(s, at); const c = replay(s.seed, s.survey, s.log.filter((e) => e.t < at), at, s.parts); return { bad: sum(w) === sum(c) && sum(go(c, s.log, s.end, s.parts)) === sum(s.world) ? '' : `cut at ${at} it differs` };
  }],

  ['paths forgotten every 3,000 ticks', LOGS, async (i) => {
    const s = await played(i); const w = replay(s.seed, s.survey, s.log, 1, s.parts); while (w.t < s.end) { go(w, s.log, Math.min(s.end, w.t + 3000), s.parts); G.forget(w); } return { bad: sum(w) === sum(s.world) ? '' : 'it differs' };
  }],

  ['what is kept beside the world, after every tick', 6, async (i) => { // five played logs with orders and absences, and the world of 5,000 for an hour and more
    let wrong = ''; let n = 0; const look = (w) => { if (wrong) return; n++; const x = G.forgotten(w) ?? G.miscounted(w) ?? G.uncounted(w); if (x) wrong = `tick ${w.t}: ${x}`; };
    if (i < 5) { const s = await played(i, 9000 + 3000 * i, { each: look }); look(s.world); return { bad: wrong, n }; }
    const s = G.bigWorld(G.ordered(parts), 17 * HOUR); for (let k = 0; k < 900 && !wrong; k++) { G.live(s.world, s.log, s.world.t + 1, s.parts, s.bag); look(s.world); } return { bad: wrong, n };
  }, (all) => `the lists, the heads and the promises as worked out anew, ${nums(all, 'n').reduce((a, b) => a + b)} times`],

  ['every load and every head', LOGS, async (i) => {
    const m = mealsWatched(G.ordered(parts)); let wrong = ''; const s = await played(i, LONG, { parts: m.list, each: (w, bag) => { if (!wrong && w.t % 200 === 0) wrong = unmet(w, bag.flow) ?? partial(w) ?? tangled(w) ?? strayed(w) ?? ''; } });
    wrong ||= unmet(s.world, s.bag.flow) ?? ''; if (!wrong && m.sum.portions !== m.sum.meals * G.MEAL + m.sum.kept) wrong = `${m.sum.portions} portions taken for ${m.sum.meals} meals, ${m.sum.kept} kept`; return { bad: wrong, meals: m.sum.meals };
  }, (all) => `the sums meet in ${all.length} logs, ${nums(all, 'meals').reduce((a, b) => a + b)} meals of two portions; nobody on shut ground, no squad in a tangle`],

  ['whole pieces, whatever is in the arms', 12, async (i) => { // a deer, a small load of a child, fish: each with sticks, seeds or stones in the arms already, and then a day of putting them away
    const p = new Play(1 + (i % 6), { survey: await surveyFor(1 + (i % 6)) }).met(); const L = 'l0_0'; homestead(p.w, p.bag); p.run(1); const town = p.p(p.a).town; const c = p.store().at; const loads = [{ withies: 3, seed: 5 }, { withies: 7 }, { stone: 1, seed: 20 }, { withies: 5, seed: 15 }, { stone: 3, withies: 1 }, { seed: 16 }, {}]; let n = 0;
    p.put(['life', { do: 'join', name: 'Wren', born: G.dayOf(p.w.t) - 3 * G.YEAR, look: 4, trait: 'hardy', land: L, at: c, town }]); const child = `p${p.w.next - 1}`; const bush = p.near(c, (x) => G.gridOf(p.w, L).ground[x] === 'w' && G.openAt(p.w, L, x));
    const fish = G.thingsOf(p.w, L, 'jobs/reach').find((x) => G.sideOf(p.w, L, x.at) === G.sideOf(p.w, L, c)); const ends = (part, q, act) => { const mine = G.PARTS[part].part; if (!mine.ready || mine.ready(p.w, q, act)) { n++; G.apply(p.w, part, mine.done(p.w, q, act), p.bag); } };
    for (const load of loads) for (const [who, at, part, act] of [[p.b, null, 'hands', { kind: 'hands/hunt', need: 1 }], [child, bush, 'family', { kind: 'family/gather', on: bush, need: 1 }], [child, G.stand(p.w, L, c + 4), 'family', { kind: 'family/gather', on: c + 4, need: 1 }], [p.b, fish?.at, 'jobs', { kind: 'jobs/line', on: fish?.id, need: 1 }]]) {
      const x = at === null ? G.offers.deer.nearest(p.w, L, G.sideOf(p.w, L, c), c)[0] : null; const to = at ?? x?.at; if (to === undefined || to === null) continue; const q = p.p(who); p.put(['life', { do: 'move', who, land: L, at: G.stand(p.w, L, to) }]); for (const k in q.load) p.put(['hands', { do: 'goods', at: who, what: k, n: -q.load[k] }]); for (const k in load) p.put(['hands', { do: 'goods', at: who, what: k, n: load[k] }]); p.set(who, { hand: act.kind === 'hands/hunt' ? 'spear' : null, plan: null }); const had = G.borne(q.load); ends(part, q, x ? { ...act, on: x.id } : act);
      const bad = partial(p.w) ?? unmet(p.w, p.bag.flow) ?? (G.borne(q.load) > Math.max(had, G.bears(p.w, q)) ? `${JSON.stringify(q.load)} in the arms of ${who}` : null); if (bad) return { bad: `${act.kind} with ${JSON.stringify(load)}: ${bad}` };
    }
    for (let k = 0; k < 144; k++) { p.run(100); const bad = partial(p.w) ?? unmet(p.w, p.bag.flow); if (bad) return { bad }; } return { n, bad: n < 14 ? `only ${n} of them came to anything` : '' };
  }, (all) => `${nums(all, 'n').reduce((a, b) => a + b)} deer, small loads and fish, taken by arms with something in them`],
];

/** The same logs lived in a browser: `lib.mjs` and `dist/` from a small server that is gone afterwards. */
async function inChromium(logs) {
  const { createServer } = await import('node:http'); const { readFile } = await import('node:fs/promises'); const { createRequire } = await import('node:module'); const root = fileURLToPath(new URL('../../', import.meta.url));
  const { default: puppeteer } = await import(createRequire(`${root}site/package.json`).resolve('puppeteer-core')); const react = Object.keys(await import('react')).filter((k) => /^[a-z]\w*$/i.test(k) && k !== 'default'); const jsx = ['jsx', 'jsxs', 'Fragment'];
  const none = (names) => `data:text/javascript,${encodeURIComponent(`export default {}; ${names.map((k) => `export const ${k} = null;`).join('')}`)}`; // the sheets ask for React and nothing here draws one
  const map = JSON.stringify({ imports: { react: none(react), 'react/jsx-runtime': none(jsx), 'react-dom': none(['createPortal']) } });
  const server = createServer(async (q, a) => { const path = new URL(q.url, 'http://x').pathname; if (path === '/') { a.setHeader('content-type', 'text/html'); a.end(`<!doctype html><link rel="icon" href="data:,"><script type="importmap">${map}</script>`); return; }
    try { if (!/^\/(dist|scripts\/game)\/[\w./-]+\.m?js$/.test(path) || path.includes('..')) throw 0; const text = await readFile(root + path.slice(1)); a.setHeader('content-type', 'text/javascript'); a.end(text); } catch { a.statusCode = 404; a.end(); } });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); let browser;
  try {
    browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] }); const page = await browser.newPage(); await page.goto(`http://127.0.0.1:${server.address().port}/`);
    return await page.evaluate(async (l) => { const { G, parts, replay } = await import('/scripts/game/lib.mjs'); return l.map((s) => G.checksum(replay(s.seed, s.survey, s.log, s.end, G.ordered(parts)))); }, logs);
  } finally { await browser?.close(); server.closeAllConnections(); await new Promise((r) => server.close(r)); }
}

laws.push(
  ['an absence of 72 hours whole and in pieces', 16, async (i) => {
    const seed = seedOf(i % 8); const dawns = new Map(); const list = withPart('meadow', { dawn: (w, land) => { const k = `${G.dayOf(w.t)} ${land}`; dawns.set(k, (dawns.get(k) ?? 0) + 1); return []; } }); const s = begin(seed, await surveyFor(seed), list);
    const r = dice(`away ${i}`); play(s, 1500 + r(12_000), `before ${i}`); const a = copyOf(s.world); const b = copyOf(s.world); dawns.clear(); const from = G.dayOf(a.t); const t = a.t;
    go(a, [{ t, by: 'u0', k: 'world/away', d: 72 }], t + 1, list, s.bag); go(a, [], a.t + 700, list); const once = [...dawns.values()]; const days = G.dayOf(a.t) - from; const wrong = once.some((n) => n !== 1) || once.length !== days;
    const bag = { parts: list, refused: [], flow: {} }; G.awayBegin(b, bag); for (let left = 72; left > 0;) { const n = Math.min(left, 1 + r(20)); G.awayOn(b, n, bag); left -= n; } G.awayEnd(b); go(b, [], a.t, list);
    return { bad: wrong ? `${once.length} dawns seen in ${days} days, ${most(once)} at most in one` : sum(a) === sum(b) ? '' : 'in pieces it differs', days };
  }, (all) => `${all.length} times the same, and ${middle(nums(all, 'days'))} days with one dawn each`],

  ['tapping the same place every tick', 48, async (i) => {
    const seed = seedOf(i % 24); const survey = await surveyFor(seed); const s = begin(seed, survey, parts, i % 2); go(s.world, [s.log.at(-1)], 2, parts); const goal = G.stand(s.world, 'l0_0', survey.places[['landing', 'thicket', 'narrows', 'camp', 'home', 'water'][i % 6]]); const me = G.steered(s.world)[0].id;
    const when = (every) => { const w = copyOf(s.world); while (w.t < 4000) { const p = w.people[me]; if (G.placeOf(w, p) === goal) return w.t; go(w, w.t === 2 || (every && w.t % every === 0) ? [{ t: w.t, by: 'u1', k: 'world/go', d: goal }] : [], w.t + 1, parts); } return w.t; };
    const once = when(0); const all = when(1); const some = when(3 + (i % 20)); return { bad: Math.min(all, some) < once ? `there after ${Math.min(all, some)} ticks and not ${once}` : '', once };
  }, (all) => `never sooner, ${all.length} walks of ${middle(nums(all, 'once'))} ticks`],

  ['looking in and out every half hour', 16, async (i) => {
    const seed = seedOf(i); const survey = await surveyFor(seed); const list = withPart('meadow', { hour: (w, land) => G.thingsOf(w, land, 'life/store').map((x) => ({ do: 'goods', at: x.id, what: 'wood', n: -99 })) }); // so there is always a tree to fell
    const trees = (every) => { const s = begin(seed, survey, list); const w = s.world; homestead(w, s.bag); G.apply(w, 'life', G.thingsOf(w, 'l0_0', 'life/store').map((x) => ({ do: 'goods', at: x.id, what: 'food', n: 99 })), s.bag); while (w.t < 10 * HOUR) go(w, w.t === 1 || (every && w.t % 300 === 1) ? [{ t: w.t, by: 'u1', k: 'world/look', d: every && w.t % 600 > 300 ? null : 'l0_0' }] : [], every ? w.t + (w.t === 1 ? 300 : 300 - ((w.t - 1) % 300)) : 10 * HOUR, list); return w.lands.l0_0.felled.length; };
    const a = trees(0); const b = trees(300); return { bad: b > a + 4 ? `${b} trees and not ${a}` : a ? '' : 'nobody felled anything', more: b - a, a };
  }, (all) => `at most ${most(nums(all, 'more'))} more trees in 10 hours, of ${middle(nums(all, 'a'))}`],

  ['squads inside squads', 4, async (i) => {
    const seed = seedOf(i); const survey = await surveyFor(seed); const list = G.ordered(parts); const s = begin(seed, survey, list); const w = s.world; const bag = s.bag; homestead(w, bag); w.things[w.towns[Object.keys(w.towns)[0]].store].room = 5000; const other = G.surveyOf(G.generateMap(G.landSeed(seed, 'l1_0')), 'l1_0');
    go(w, [{ t: 1, by: 'u0', k: 'world/survey', d: other }, { t: 1, by: 'u1', k: 'world/look', d: 'l0_0' }], 2, list, bag); const store = Object.values(w.towns)[0].store; G.apply(w, 'life', [{ do: 'goods', at: store, what: 'food', n: 1500 }], bag);
    const who = joined(s, 200); const ids = []; const send = (...d) => G.apply(w, 'lead', d, bag); let wrong = ''; let ms = 0; let ticks = 0;
    for (let q = 0; q < 13; q++) { const l = who.filter((_, k) => k % 13 === q); ids.push(`s${w.next}`); send({ do: 'muster', leader: l[0], who: l.slice(1), order: { do: q ? 'follow' : 'hold' } }); } send(...ids.slice(1).map((id, k) => ({ do: 'squad', id, under: ids[k < 3 ? 0 : 1 + ((k - 3) % 3)] })));
    const here = (what) => { wrong ||= [tangled(w), strayed(w), unmet(w, bag.flow), Object.keys(w.people).length === heads ? null : `${Object.keys(w.people).length} people and not ${heads}`].filter(Boolean).map((x) => `${what}: ${x}`)[0] ?? ''; }; let heads = 202;
    const on = (n, what) => { const c = copyOf(w); for (let k = 0; k < 4; k++) { const t0 = performance.now(); go(w, [], w.t + n / 4, list, bag); ms += performance.now() - t0; ticks += n / 4; here(what); if (k === 1) { const m = copyOf(w); go(m, [], c.t + n, list); c.half = sum(m); } } if (c.half !== sum(w) || sum(go(c.half ? strip(c) : c, [], w.t, list)) !== sum(w)) wrong ||= `${what}: a copy goes on differently`; };
    const strip = (c) => { delete c.half; return c; }; const far = (land) => G.stand(w, land, w.lands[land].survey.places.thicket);
    const joinsUp = () => { const n = G.lineOf(w, w.squads[ids[0]].land).filter(([, f]) => f).length; return n; };
    here('forming'); if (joinsUp() !== 12) wrong ||= `${joinsUp()} squads walk behind another, and not 12`;
    send({ do: 'squad', id: ids[0], order: { do: 'go', to: far('l0_0') } }); on(1200, 'walking'); const lead = w.squads[ids[0]]; const last = G.lineOf(w, 'l0_0').at(-1)[0]; const behind = G.cost(w, 'l0_0', last.trail[0], lead.trail[0]) / 2000;
    send(...ids.map((id) => ({ do: 'squad', id, order: { do: 'camp' } }))); on(2 * HOUR, 'at camp'); go(w, [{ t: w.t, by: 'u0', k: 'world/away', d: 14 }, ], w.t + 1, list, bag); here('a night at camp'); go(w, [{ t: w.t, by: 'u1', k: 'world/look', d: 'l0_0' }], w.t + 1, list, bag);
    const rally = () => ids.filter((id) => w.squads[id]).map((id, k) => ({ do: 'squad', id, order: { do: k ? 'follow' : 'hold' } })); send(...rally()); on(1200, 'formed again');
    for (const land of ['l1_0', 'l0_0']) { send(...ids.filter((id) => w.squads[id]).map((id) => ({ do: 'cross', id, land, at: w.lands[land].survey.places.home }))); send(...rally(), { do: 'squad', id: ids[0], order: { do: 'go', to: far(land) } }); on(400, `over the edge to ${land}`); }
    send({ do: 'die', who: w.squads[ids[2]].who[0], how: { key: 'life/down' } }); heads--; on(400, 'one in the middle dead'); send({ do: 'dismiss', id: ids[1] }); on(400, 'one dismissed'); if (Object.values(w.squads).some((q) => q.under === ids[1])) wrong ||= 'somebody goes with a squad that is no more';
    go(w, [{ t: w.t, by: 'u0', k: 'world/away', d: 72 }], w.t + 1, list, bag); here('three days closed'); return { bad: wrong, ms: ms / ticks, behind };
  }, (all) => `200 people in 13, ${all.length} valleys, all of it; the last squad ${one(most(nums(all, 'behind')))} s behind, ${one(most(nums(all, 'ms')))} ms a tick`],

  ['on a trip through an absence', 16, async (i) => {
    const waits = i % 2; const seed = seedOf(i >> 1); const survey = await surveyFor(seed); const w8 = (w, p) => p.trip && w.trips[p.trip];
    const list = withPart('trips', { entry: (w, e) => (e.k === 'trips/test' && e.by === 'u0' ? e.d : []), next: (w, p) => (w8(w, p) ? { from: 'trips', why: { key: 'hands/idle' }, gone: 0, start: 0, steps: [{ do: 'go', to: G.stand(w, p.land, w.trips[p.trip].at + [2, -2, 160, -160, 162][G.pickOf(seed, 'step', p.id, w.t, 5)]) }, { do: 'wait', ticks: 400 }] } : null) });
    const s = begin(seed, survey, list); const w = s.world; homestead(w, s.bag, { holds: { food: 40 } }); const r = dice(`trip ${i}`); /* on this bank: over the river the wolves threaten whoever waits, open or closed */ const at = ['meadow', 'den', 'bog', 'thicket', 'crag'].map((k) => survey.places[k]).filter((c) => c !== undefined && G.sideOf(w, 'l0_0', c) === 'h' && [survey.places.home, survey.places.camp].every((x) => G.apart2(x, c) > 400)).map((c) => G.stand(w, 'l0_0', c))[0]; if (at === undefined) return { none: 1 };
    const send = (d) => go(w, [{ t: w.t, by: 'u0', k: 'trips/test', d }], w.t + 1, list, s.bag); const id = `j${w.next}`; const food = i % 4 > 1 ? 1 : 0; // some with a load in their arms and some with nothing
    send([{ do: 'trip', town: Object.keys(w.towns)[0], leader: s.first[0], land: 'l0_0', at, who: s.first }]); send([{ do: 'trip-set', id, set: { waits } }, ...s.first.flatMap((who) => [{ do: 'move', who, land: 'l0_0', at }, ...(food ? [{ do: 'goods', at: who, what: 'food', n: 1 }] : [])])]);
    go(w, [], 1000 + r(28_000), list, s.bag); const us = () => s.first.map((k) => w.people[k]); if (us().some((p) => p?.trip !== id)) return { bad: 'not on the trip' }; const stores = () => JSON.stringify(G.thingsOf(w, 'l0_0', 'life/store').map((x) => x.holds)); const had = stores(); const hunger = us().map((p) => p.hunger);
    G.awayBegin(w, s.bag); const portions = () => us().reduce((n, p) => n + G.feeds(p.load) + p.fed, 0); const n0 = portions(); let still = null; let moved = 0; let was = ''; for (let h = 0; h < 96; h++) { G.awayOn(w, 1, s.bag); const now = us().map((p) => G.placeOf(w, p)).join(); if (us().every((p) => G.still(w, p))) { still ??= now; if (still !== now) return { bad: 'they moved after the first dawn' }; } else if (was && now !== was) moved++; was = now; } G.awayEnd(w);
    if (stores() !== had) return { bad: 'they ate from afar' }; if (us().some((p) => p.down !== null || p.trip !== id)) return { bad: 'somebody is down, or off the trip' }; const worse = most(us().map((p, k) => p.hunger - hunger[k])); const eaten = n0 - portions();
    if (waits && (still === null || worse > 1)) return { bad: still === null ? 'they did not wait' : `${worse} days hungrier` }; if (!waits && (still !== null || moved < 4)) return { bad: 'they stood still' }; return { bad: eaten % G.MEAL ? 'a meal was not two portions' : '', waits, worse, unmet: unmet(w, s.bag.flow) ?? '' };
  }, (all) => ({ line: `${nums(all, 'waits').filter(Boolean).length} that wait: at most ${most(all.filter((r) => r.waits === 1).map((r) => r.worse))} day hungrier; ${nums(all, 'waits').filter((x) => !x).length} that go on: at most ${most(all.filter((r) => r.waits === 0).map((r) => r.worse))}`, bad: all.find((r) => r.unmet)?.unmet })],

  ['closed, a part that hurts, lets go, lets in and begins a trip', 8, async (i) => {
    const seed = seedOf(i); const how = { key: 'life/down' }; const did = new Set();
    const list = withPart('meadow', { hour: (w, land) => { if (w.away === null || land !== 'l0_0') return []; const h = Math.round((w.t - w.begun + w.begun) / HOUR); const l = G.peopleOf(w); const pick = (k) => l[G.pickOf(seed, 'who', String(k), h, l.length)]; const trip = Object.keys(w.trips)[0]; const town = Object.keys(w.towns)[0];
      const what = [() => [{ do: 'hurt', who: pick(0).id, n: 10, how }], () => [{ do: 'leave', who: pick(1).id, how }], () => [{ do: 'join', name: 'New', born: -400, look: h, trait: 'hardy', land, at: w.towns[town].at, town }], () => [{ do: 'die', who: pick(2).id, how }],
        () => { const a = pick(3).id; const b = l.find((p) => p.id !== a); return [{ do: 'trip', town, leader: a, land, at: w.towns[town].at, who: [a, b.id] }, { do: 'join', name: 'Late', born: -400, look: h, trait: 'charismatic', land, at: w.towns[town].at, town }]; }, () => (trip ? [{ do: 'trip-join', id: trip, who: pick(4).id }] : []), () => (trip ? [{ do: 'trip-end', id: trip }] : [])][(h + i) % 7]();
      what.forEach((e) => did.add(e.do)); return what; } });
    const s = begin(seed, await surveyFor(seed), list); joined(s, 10); play(s, 2000, `closed ${i}`); const w = s.world; const c = copyOf(w); const flow = { ...s.bag.flow }; const bag = { parts: list, refused: [], flow: { ...flow } }; go(w, [{ t: w.t, by: 'u0', k: 'world/away', d: 60 }], w.t + 1, list, bag);
    const no = bag.refused.filter((x) => x.part === 'meadow' || ['hurt', 'join', 'leave', 'die', 'trip', 'trip-join', 'trip-end'].includes(x.e.do)); if (no.length) return { bad: `refused: ${no[0].e.do}, ${no[0].why}` }; const off = unmet(w, bag.flow) ?? tangled(w) ?? strayed(w); if (off) return { bad: off };
    if (![...['hurt', 'leave', 'join', 'die', 'trip', 'trip-end', 'trip-join']].every((k) => did.has(k))) return { bad: `only ${[...did]} was tried` }; if (!w.dead.length || !Object.values(w.people).some((p) => p.down !== null && p.health === 0)) return { bad: 'nobody is down at 0, or nobody is gone' };
    const b2 = { parts: list, refused: [], flow: {} }; G.awayBegin(c, b2); G.awayOn(c, 23, b2); const d = copyOf(c); for (const x of [c, d]) { G.awayOn(x, 30, b2); G.awayOn(x, 7, b2); G.awayEnd(x); go(x, [], w.t, list); } if (sum(c) !== sum(w)) return { bad: 'in pieces it differs' }; if (sum(d) !== sum(w)) return { bad: 'a copy goes on differently' };
    for (const x of [w, d]) go(x, [], x.t + 1500, list); return { bad: sum(d) === sum(w) ? '' : 'a copy goes on differently afterwards' };
  }, (all) => `none of the seven refused, ${all.length} valleys; the sums meet, whole and in pieces and from a copy`],

  ['something seen gets worse one step at a time', 12, async (i) => {
    const seed = seedOf(i % 6); const at = new Map(); let bad = ''; let top = 0; const id = 'meadow/tracks'; const say = { key: id };
    const list = withPart('meadow', { hour: (w, land) => { if (land !== 'l0_0') return []; const s = w.sightings.find((x) => x.id === id); const h = Math.floor(w.t / HOUR); if (!s) return h % 5 === i % 5 ? [{ do: 'sight', id, land, at: 3000, town: null, say, step: 3 }, { do: 'worse', id }] : [];
      const l = at.get(s.since) ?? []; if (!l.length) { if (s.step !== 0) bad ||= `it began at step ${s.step}`; l.push([0, s.since]); at.set(s.since, l); } const [step, moved] = l.at(-1); if (s.step !== step) { if (s.step !== step + 1 || s.step > 3 || s.moved - moved < 12 * HOUR) bad ||= `step ${step} to ${s.step} after ${(s.moved - moved) / HOUR} hours`; l.push([s.step, s.moved]); top = Math.max(top, s.step); }
      return h % 90 === 89 ? [{ do: 'unsight', id }] : [{ do: 'worse', id }, { do: 'worse', id }, { do: 'worse', id }]; } });
    const s = begin(seed, await surveyFor(seed), list); const w = s.world; const r = dice(`worse ${i}`); for (let k = 0; k < 6; k++) { if (i % 3 !== 0) go(w, [{ t: w.t, by: 'u0', k: 'world/away', d: 6 + r(40) }], w.t + 1, list, s.bag); if (i % 3 !== 1) go(w, [{ t: w.t, by: 'u1', k: 'world/look', d: k % 2 ? null : 'l0_0' }], w.t + 4000 + r(9000), list, s.bag); if (i % 3 === 0) go(w, [], w.t + DAY, list, s.bag); }
    return { bad: bad || (top < 3 ? `it only came to step ${top}` : ''), seen: at.size };
  }, (all) => `${nums(all, 'seen').reduce((a, b) => a + b)} seen, open, closed and both; from 0, never two steps in 12 hours, never past 3`],

  ['near and far agree', 12, async (i) => {
    const seed = seedOf(i); const survey = await surveyFor(seed); const to = 10 * DAY;
    const lives = [1, 0, 2].map((how) => { const s = begin(seed, survey); homestead(s.world, s.bag); joined(s, 4); const w = s.world; if (how === 0) go(w, [], to, parts, s.bag); else if (how === 1) go(w, [{ t: 1, by: 'u1', k: 'world/look', d: 'l0_0' }], to, parts, s.bag); else for (let k = 0; w.t < to; k++) go(w, [{ t: w.t, by: 'u1', k: 'world/look', d: k % 2 ? null : 'l0_0' }], Math.min(to, w.t + 2700), parts, s.bag); go(w, [{ t: to, by: 'u1', k: 'world/look', d: 'l0_0' }], to + 2, parts, s.bag); return w; });
    const heads = (w) => JSON.stringify(G.peopleOf(w).map((p) => [w.slices.family?.of[p.id] ? 'born here' : p.id, p.health, p.town])); /* a child has whatever number is next, and that hangs on how many things were made before */ const has = (w, k) => { const of = (g) => (k === 'wood' ? g?.wood ?? 0 : G.feeds(g ?? {}) / G.MEAL); let n = 0; for (const p of G.peopleOf(w)) n += of(p.load); for (const x of G.thingsOf(w)) n += of(x.holds); return n / 6; }; const [a, ...rest] = lives; let food = 0; let wood = 0;
    for (const b of rest) { if (heads(a) !== heads(b)) return { bad: 'other people, or another health' }; food = Math.max(food, Math.abs(has(a, 'food') - has(b, 'food'))); wood = Math.max(wood, Math.abs(has(a, 'wood') - has(b, 'wood'))); } return { bad: food > 4 || wood > 4 ? `${one(food)} food and ${one(wood)} wood a person apart` : '', food, wood };
  }, (all) => `6 people, 10 days, ${all.length} valleys, watched, unwatched and changing: within ${one(most(nums(all, 'food')))} food and ${one(most(nums(all, 'wood')))} wood a person`],
);

const AHEAD = 5; // cells. With 5 nobody is caught in 100 valleys; without the sliding in `walk` 8 are, and without its step round corners 42
const JUNK = [null, undefined, 0, -1, 1.5, NaN, 1e12, '', 'x1', 'p1', 'constructor', '__proto__', 'l0_0x', true, [], [null], {}, { at: 'constructor', what: 'wood', n: 1 }, { at: null, what: '__proto__', n: 2 }, { at: null, what: 'wood', n: -4 }, { at: 'x1', what: 'food', n: 1.5 }, { kind: 'hands/fell', on: -5, need: 0 }, { kind: 'x', on: {}, need: 1 }, { land: 'l0_1', ground: '9999.', places: {} }, { town: 5, names: 7 }, { length: 9 }];
laws.push(
  ['nonsense in an entry', 6, async (i) => {
    const seed = seedOf(i); const survey = await surveyFor(seed); const s = begin(seed, survey); play(s, 700, `nonsense ${i}`); if (!G.steered(s.world).length) return { bad: 'nobody is steered' };
    const plain = copyOf(s.world); go(plain, [], plain.t + 40, parts); const want = sum(plain); const entries = []; const t = s.world.t; const kinds = parts.flatMap((p) => ['begin', 'lift', 'put', 'hitch', 'unhitch', 'rest', 'take-up', 'lay', 'orders', 'constructor', ''].map((k) => `${p.name}/${k}`));
    for (const k of ['world/be', 'world/walk', 'world/go', 'world/act', 'world/look', 'world/survey', 'world/away', 'world/nothing', 'constructor/x', 'nobody', '', ...kinds]) for (const d of JUNK) for (const by of ['u0', 'u1', 'u9']) {
      if ((k === 'world/walk' && d === 0) || (k === 'world/look' && d === null) || /\/unhitch$/.test(k) || (k === 'world/away' && by === 'u0' && d === 1e12) || (k === 'world/be' && Object.hasOwn(s.world.people, String(d))) || (k === 'world/go' && d === 0 && G.openAt(s.world, 'l0_0', 0))) continue; entries.push({ t, by, k, d }); }
    entries.push({ t, by: 'u0', k: 'world/survey', d: { ...survey, land: 'l1_0', trees: [[1, 2]] } }, { t, by: 'u0', k: 'world/survey', d: { ...survey, land: 'constructor' } }, { t, by: 'u0', k: 'world/survey', d: { ...survey, land: 'l1_0', ground: `${survey.ground}.` } }, { t, by: 'u1', k: 'world/survey', d: { ...survey, land: 'l1_0' } }, { t, by: 'u1', k: 'world/away', d: 5 });
    const w = copyOf(s.world); go(w, entries, t + 40, parts); if (sum(w) === want) return { n: entries.length }; const wrong = entries.find((e) => { const x = copyOf(s.world); go(x, [e], t + 40, parts); return sum(x) !== want; }); return { bad: `${wrong ? JSON.stringify(wrong).slice(0, 120) : 'all of them together'} changed something` };
  }, (all) => `${nums(all, 'n').reduce((a, b) => a + b)} entries, nothing thrown, nothing changed`],

  ['a save opens as it was closed', 26, async (i) => {
    const seed = seedOf(i % 8); const survey = await surveyFor(seed); const s = begin(seed, survey, parts); const { files, save, log } = await saved(s, i, 7000 + 300 * i, 3); const slots = [0, 1, 2].map((k) => files.get(`abc-${k}`) ?? null); const o = G.open(files.get('abc'), slots, parts); if (!o.ok || o.lost || sum(o.world) !== sum(s.world)) return { bad: o.ok ? `another world, ${o.lost} ticks lost` : o.why };
    if (sum(replay(seed, survey, log, s.world.t)) !== sum(s.world)) return { bad: 'the log gives another world' }; const read = G.decode(G.encode(log, 0), 0, s.world.t); if (JSON.stringify(read?.map((e) => [e.t, e.by, e.k, e.d])) !== JSON.stringify(log.map((e) => [e.t, e.by, e.k, e.d]))) return { bad: 'the log does not read back' };
    const last = save.copies.at(-1).slot; const broken = slots.map((x, k) => (k === last ? x.slice(0, -9) : x)); const older = G.open(files.get('abc'), broken, parts); if (save.copies.length > 1 && (!older.ok || older.lost <= 0)) return { bad: 'a broken newest copy does not fall back on the one before' };
    const newer = G.open(JSON.stringify({ ...save, rules: { ...save.rules, life: 99 } }), slots, parts); return { bad: newer.ok || newer.why !== 'newer' ? 'a save of newer rules opens' : G.open('{', slots, parts).ok || G.open(files.get('abc'), [null, null, null], parts).ok ? 'nothing opens as something' : '', kb: slots[last].length / 1024 };
  }, (all) => `${all.length} of ${all.length}, their logs read back, a broken copy falls back; a copy ${one(middle(nums(all, 'kb')))} KB`],

  ['200 random letters changed in a tail', 8, async (i) => {
    const seed = seedOf(i); const s = begin(seed, await surveyFor(seed), parts); const { files } = await saved(s, 100 + i, 6000, 0, 3000); const slots = [0, 1, 2].map((k) => files.get(`abc-${k}`) ?? null); const save = JSON.parse(files.get('abc')); if (save.tail.length < 40) return { bad: 'no tail to damage' }; const r = dice(`letters ${i}`); let slow = 0; let less = 0;
    for (let k = 0; k < 25; k++) { const l = [...save.tail]; for (let n = 1 + r(3); n > 0; n--) l[r(l.length)] = String.fromCharCode(32 + r(95)); const text = JSON.stringify({ ...save, tail: l.join('') }); const list = k % 4 ? slots : slots.map((x, q) => (q === save.copies.at(-1).slot ? '{' : x));
      let o; let ms = Infinity; for (let again = 0; again < 16 && ms > 50; again++) { /* others are at work on the machine: the quickest of a few counts */ if (again > 3) await new Promise((r) => setTimeout(r, 20 * again)); const t0 = worked(); o = G.open(text, list, parts); ms = Math.min(ms, worked() - t0); } slow = Math.max(slow, ms); if (ms > 50) return { bad: `${ms.toFixed(0)} ms to open` }; if (!o.ok) return { bad: `it says ${o.why}` }; if (o.lost) less++;
      const f = new Map(slots.map((x, q) => [`abc-${q}`, x])); f.set('abc', text); for (const [name, x] of o.texts) f.set(name, x); if (!o.texts.length) f.set('abc', JSON.stringify(o.save)); const b = G.open(f.get('abc'), [0, 1, 2].map((q) => f.get(`abc-${q}`)), parts); if (!b.ok || sum(b.world) !== sum(o.world)) return { bad: 'what it gave back does not open again' }; } return { slow, less };
  }, (all) => `${all.length * 25} damaged, all open and open again, ${one(most(nums(all, 'slow')))} ms at most; ${nums(all, 'less').reduce((a, b) => a + b)} lost their last minutes`],

  ['copies that another window has written over', 6, async (i) => {
    const seed = seedOf(i); const s = begin(seed, await surveyFor(seed), parts); const { files } = await saved(s, 400 + i, 6000, 0, 3000); const slots = [0, 1, 2].map((k) => files.get(`abc-${k}`) ?? null); const save = JSON.parse(files.get('abc')); const text = JSON.stringify({ ...save, copies: save.copies.map((c) => ({ ...c, sum: c.sum + 1 })) });
    if (G.open(text, slots, parts).ok) return { bad: 'a copy the save does not speak of is taken at once' }; const o = G.open(text, slots, parts, true); if (!o.ok) return { bad: 'three whole copies, and it does not open' }; const newest = slots.filter(Boolean).map((x) => G.worldFrom(x)).sort((a, b) => b.t - a.t)[0]; if (sum(o.world) !== sum(newest)) return { bad: 'not the newest' };
    const f = new Map(slots.map((x, q) => [`abc-${q}`, x])); for (const [name, x] of o.texts) f.set(name, x); const b = G.open(f.get('abc'), [0, 1, 2].map((q) => f.get(`abc-${q}`)), parts); if (!b.ok || sum(b.world) !== sum(o.world)) return { bad: 'what it gave back does not open again' };
    return { bad: G.open(text, slots.map((x) => x && x.slice(0, -40)), parts, true).ok ? 'a torn copy opens' : '' };
  }, (all) => `${all.length} of ${all.length} open at their newest copy, and again; torn ones do not`],

  ['how long an absence lasts', 1, async () => {
    const MIN = 60_000; const h = (min, t = 0) => G.awayHours(t, 0, min * MIN); if (h(19.9) || G.awayHours(0, null, 1e12) || h(-500) || G.awayHours(0, 0, NaN)) return { bad: 'something passes in under 20 minutes' };
    for (let t = 0; t < DAY; t += 137) for (const min of [20, 45, 480, 1440, 10_080, 87_600, 525_600, 1e9]) { const n = h(min, t); if (n < G.MOST_AWAY && G.hourOf(t + n * HOUR) !== 7) return { bad: `it ends at ${G.hourOf(t + n * HOUR)} o'clock` }; if (n > 480 * 24) return { bad: 'more than 480 days' }; }
    const days = [480, 10_080, 87_600, 525_600].map((m) => h(m, 14 * HOUR) / 24); return { bad: days[0] >= 1 && days[0] < 2.1 && Math.abs(days[1] - 21) < 1.5 && Math.abs(days[2] - 47) < 3 && Math.abs(days[3] - 200) < 5 ? '' : `${days.map(one)} days`, days };
  }, ([r]) => `a night, a week, two months, a year: ${r.days.map(one).join(', ')} days, always on to 7 in the morning`],

  ['walking at random for 9,000 ticks', 30, async (i) => {
    const seed = seedOf(i); const s = begin(seed, await surveyFor(seed), parts, i % 2); const w = s.world; const r = dice(`walk ${i}`); go(w, [s.log.at(-1)], 2, parts); let next = 2; let bad = ''; let far = new Set();
    while (w.t < 9000 && !bad) { const e = []; if (w.t === next) { next += 5 + r(80); e.push({ t: w.t, by: 'u1', k: 'world/walk', d: r(17) }); } go(w, e, w.t + 1, parts); const p = G.steered(w)[0]; if (!p) return { bad: 'nobody is steered any more' }; const c = G.cellOf(p.u, p.v); if (p.u < 0 || p.v < 0 || p.u >= 80 * CELL || p.v >= 92 * CELL || !G.openAt(w, p.land, c)) bad = `on shut ground at ${c}, tick ${w.t}`; far.add(c); }
    return { bad, cells: far.size };
  }, (all) => `${all.length} walks, never on shut ground, ${middle(nums(all, 'cells'))} cells each`],

  ['walking by hand', 100, async (i) => {
    const seed = seedOf(i); const survey = await surveyFor(seed); const s = begin(seed, survey, parts, i % 2); const w = s.world; go(w, [s.log.at(-1)], 2, parts); const me = G.steered(w)[0]; let caught = 0; let walks = 0; const where = [];
    for (const name of ['landing', 'thicket', 'shallows', 'over', 'meadow', 'home']) {
      const goal = G.stand(w, 'l0_0', survey.places[name]); if (!G.reach(w, 'l0_0', G.cellOf(me.u, me.v), goal)) continue; walks++; let still = 0; const end = w.t + 6000;
      while (w.t < end && G.apart2(G.cellOf(me.u, me.v), goal) > 2) { // a thumb pushes towards the bit of the way a few steps ahead, whether or not a corner lies between, and looks again four times a second
        const c = G.cellOf(me.u, me.v); let ahead = c; for (let k = AHEAD; ahead === c && k < 12; k++) ahead = G.along(w, 'l0_0', c, goal, k * G.STRAIGHT); const d = headTo(G.uOf(ahead) - me.u, G.vOf(ahead) - me.v); const u = me.u, v = me.v; go(w, d === me.mask ? [] : [{ t: w.t, by: 'u1', k: 'world/walk', d }], w.t + 5, parts);
        if (Math.abs(me.u - u) + Math.abs(me.v - v) < 200) still += 5; else still = 0; if (still > 40) { caught++; where.push(`${name} ${c}`); G.apply(w, 'hands', [{ do: 'move', who: me.id, land: 'l0_0', at: goal }], s.bag); break; } }
      if (w.t >= end) { caught++; where.push(`${name} never, at ${G.cellOf(me.u, me.v)}`); } }
    return { caught: caught ? 1 : 0, walks, where: where.join() };
  }, (all) => { const n = nums(all, 'caught').reduce((a, b) => a + b); return { line: `caught for over 2 seconds in ${n} of ${all.length} valleys, ${nums(all, 'walks').reduce((a, b) => a + b)} walks`, bad: n > 1 ? `more than 1; ${all.flatMap((r, i) => (r.caught ? [`case ${i}, ${r.where}`] : [])).slice(0, 4).join('; ')}` : '' }; }],
);

/** Is the straight line from somebody's feet to a cell open all along? */
function seen(w, p, c) { const du = G.uOf(c) - p.u, dv = G.vOf(c) - p.v; const n = Math.ceil((Math.abs(du) + Math.abs(dv)) / 1000) || 1; for (let k = 1; k <= n; k++) if (!G.openAt(w, p.land, G.cellOf(p.u + Math.trunc((du * k) / n), p.v + Math.trunc((dv * k) / n)))) return false; return true; }
/** A game played and stored as the page does it: a small text every 100 ticks, a copy now and then. `files` is what the machine holds. */
async function saved(s, i, to, packs, alone = 0) {
  const files = new Map(); const keep = (r) => { for (const [n, t] of r.texts) files.set(n, t); return r.save; }; const r = dice(`save ${i}`); const fresh = G.newWorld(s.world.seed, parts); let save = keep(G.newSave('abc', 'dev', fresh)); const log = [...s.log.slice(0, 2)];
  save = keep(G.put(save, s.world, log)); save = keep(G.pack(save, s.world)); let at = s.world.t; let n = 0;
  while (s.world.t < to) { const l = play(s, Math.min(to, at + 100 + r(300)), `saved ${i} ${n++}`); at = s.world.t; log.push(...l); save = keep(G.put(save, s.world, l)); if (at < to - alone - 400 && (r(12) < packs || (alone && n % 5 === 0) || s.world.t - save.copies.at(-1).t > 3600)) save = keep(G.pack(save, s.world)); }
  return { files, save, log };
}

if (!(await court(import.meta.url, laws, process.argv.slice(2)))) process.exitCode = 1;

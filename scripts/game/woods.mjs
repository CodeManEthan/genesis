// How long the woods last, and why a planted tree takes as many days as it does (`GROWS` in parts/hands/rules.ts).
//   node scripts/game/woods.mjs [valleys] [days]      after a build; about a minute
// 1. The smallest of many valleys: the one with the least wood on the bank where the first two begin, as far as anybody gets.
// 2. The wood ten people use: what they burn, by a run of the real rules, and what is built, from the table of prices: at first all that ten need, and then a house every ten days and as much again for everything else.
// 3. Reckoned day by day, the nearest tree first: a careful tribe plants every seed where the tree stood, a careless one none.
// 4. The same run of the real rules beside the reckoning for as many days.
import { G, L, Play, surveyFor } from './play.mjs';
import { homestead } from './homestead.mjs';

const VALLEYS = Number(process.argv[2]) || 80; const DAYS = Number(process.argv[3]) || 200; const RUN = 24; const PEOPLE = 10; const NEAR = 400; // squares of cells: ten tiles from home, a short walk
const { house, store, barrel, sign, cart } = Object.fromEntries(Object.entries(G.BUILDS).map(([k, x]) => [k, x.of === 'wood' ? x.n : 0])); const FIRST = Math.ceil(PEOPLE / 3) * house + store + 2 * barrel + sign + cart; const LATER = (2 * house) / 10; const TEN = 10;
const built = (day) => (day < TEN ? FIRST / TEN : LATER); // wood a day
const one = (n) => n.toFixed(1); const GROWS = G.GROWS; const wood = (tall) => (tall ? 4 : 2);

/** The trees somebody gets to from home, the nearest first: how far each is and what it gives. */
function trees(seed) {
  const s = surveyFor(seed); const w = G.newWorld(seed, G.parts); G.live(w, [{ t: 0, by: 'u0', k: 'world/survey', d: s }], 1, G.parts, { parts: G.parts, refused: [], flow: {} }); const { home } = s.places;
  return s.trees.filter(([, c]) => G.sideOf(w, L, c) === 'h' && G.reach(w, L, home, c)).map(([, c, tall]) => ({ far: G.apart2(c, home), gives: wood(tall) })).sort((a, b) => a.far - b.far);
}
/** `burnt`: wood a day for fires and torches. `grows`: days until a planted tree can be cut, null for whoever plants none. */
function reckon(all, burnt, grows, days) {
  const l = all.map((t) => ({ ...t, from: 0 })); const near = l.filter((t) => t.far <= NEAR).length; let left = 0; let fewest = near; let gone = null; let out = null; let cut = 0; let walk = 0;
  for (let day = 0; day < days; day++) {
    left -= burnt + built(day); for (const t of l) { if (left >= 0) break; if (t.from > day) continue; left += t.gives; cut++; walk = Math.max(walk, t.far); t.from = grows === null ? Infinity : day + grows; t.gives = wood(0); }
    const up = l.filter((t) => t.far <= NEAR && t.from <= day + 1).length; fewest = Math.min(fewest, up); if (!up) gone ??= day; if (left < 0) { out = day; break; }
  }
  return { near, fewest, gone, out, cut, walk: Math.sqrt(walk / 2), up: l.filter((t) => t.from <= days).length / l.length };
}
/** Ten people by the real rules. Food is laid in their store each morning and everybody has a new axe: this is about wood alone. What is built is taken out of the store. */
function live(seed, careful, days) {
  const p = new Play(seed); homestead(p.w, p.bag, { met: true, holds: { food: 40, wood: 12 } }); const { home } = surveyFor(seed).places; for (let i = 0; i < PEOPLE - 2; i++) p.put(['life', { do: 'join', name: `Reed ${i}`, born: -400, look: i, trait: 'hardy', land: L, at: p.at(p.a), town: p.p(p.a).town }]);
  const hands = G.parts.find((x) => x.name === 'hands'); const S = () => p.store(); let owed = 0; let taken = 0; let planted = 0; const stock = () => Object.values(p.w.things).reduce((n, x) => n + (x.holds?.wood ?? 0), 0) + G.peopleOf(p.w).reduce((n, q) => n + (q.load.wood ?? 0), 0); const had = stock(); let came = 0; let cut = 0; let broken = 0; const sticks = () => Object.values(p.w.things).reduce((n, x) => n + (x.holds?.withies ?? 0), 0) + G.peopleOf(p.w).reduce((n, q) => n + (q.load.withies ?? 0), 0);
  const real = hands.done; hands.done = (w, q, act) => { const l = real(w, q, act); if (act.kind === 'hands/break') for (const e of l) if (e.do === 'goods') broken += e.n; if (act.kind === 'hands/fell' && l.length) { cut++; for (const e of l) { if (e.do === 'goods' && e.what === 'wood') came += e.n; if (e.do === 'thing') came += e.more.holds.wood ?? 0; } } return l; };
  for (let d = 0; d < days; d++) {
    p.to(6); p.put(['life', { do: 'goods', at: S().id, what: 'food', n: Math.max(0, 30 - (S().holds.food ?? 0)) }]); for (const q of G.peopleOf(p.w)) p.set(q.id, { belt: ['axe'], kit: undefined });
    p.run(6 * G.HOUR); owed += built(d); const n = Math.min(Math.floor(owed), S().holds.wood ?? 0); if (n > 0) { p.put(['homes', { do: 'goods', at: S().id, what: 'wood', n: -n }]); owed -= n; taken += n; }
    for (const at of [S(), ...G.peopleOf(p.w)]) { const g = at.holds ?? at.load; const n = g.seed ?? 0; if (!n) continue; p.put(['hands', { do: 'goods', at: at.id, what: 'seed', n: -n }]); if (careful) for (let k = 0; k < n; k++) { const c = p.near(home, (i) => G.apart2(i, home) >= 36 && !hands.fits(p.w, p.p(p.a), 'hands/plant', i)); if (c === null) continue; p.put(['hands', { do: 'thing', kind: 'hands/sapling', land: L, at: c, more: { town: p.p(p.a).town, n: { day: G.dayOf(p.w.t) } } }]); planted++; } }
  }
  hands.done = real; return { burnt: (had + came - taken - stock()) / days, sticks: (broken - sticks()) / 4 / days, cut, came, planted, owed, saplings: G.thingsOf(p.w, L, 'hands/sapling').length };
}

const t0 = Date.now(); const all = Array.from({ length: VALLEYS }, (_, i) => { const l = trees(i + 1); return { seed: i + 1, l, wood: l.reduce((n, t) => n + t.gives, 0) }; }).sort((a, b) => a.wood - b.wood); const small = all[0];
console.log(`Of ${VALLEYS} valleys the smallest is ${small.seed}: ${small.l.length} trees with ${small.wood} wood on their bank, ${small.l.filter((t) => t.far <= NEAR).length} of them within ten tiles of home. The middle one has ${all[VALLEYS >> 1].wood} wood.`);
const real = [true, false].map((c) => live(small.seed, c, RUN)); const burnt = Math.max(...real.map((r) => r.burnt)); const all4 = burnt + Math.max(...real.map((r) => r.sticks)); // four sticks burn like one wood, and grow by themselves
console.log(`Ten people burn ${real.map((r) => one(r.burnt)).join(' and ')} wood a day and sticks worth ${real.map((r) => one(r.sticks)).join(' and ')} wood (${RUN} days of the real rules); built: ${FIRST} wood in the first ${TEN} days, then ${one(LATER)} a day.`);
const tell = (r) => `${r.out === null ? 'never without wood' : `without wood on day ${r.out}`}, within ten tiles ${r.gone === null ? `at the fewest ${r.fewest} of ${r.near} trees` : `none left on day ${r.gone}`}, the longest way ${one(r.walk)} tiles, ${Math.round(r.up * 100)} in 100 trees stand on day ${DAYS}`;
for (const [name, use] of [['as it is', burnt], ['every fire with wood instead of sticks', all4], ['twice as much as that', 2 * all4]]) {
  console.log(`\n${name}:`); console.log(`  careless          ${tell(reckon(small.l, use, null, DAYS))}`); for (const g of [4, 8, GROWS, 16, 24].filter((x, i, l) => l.indexOf(x) === i).sort((a, b) => a - b)) console.log(`  careful, ${String(g).padStart(2)} days  ${tell(reckon(small.l, use, g, DAYS))}`);
}
const said = [GROWS, null].map((g) => reckon(small.l, burnt, g, RUN).cut); console.log(`\nTrees cut in ${RUN} days, by the real rules and as reckoned: careful ${real[0].cut} and ${said[0]}, careless ${real[1].cut} and ${said[1]}; ${real[0].planted} planted, ${real[0].saplings} of them still there.`);
const a = reckon(small.l, 2 * all4, GROWS, DAYS), b = reckon(small.l, burnt, null, DAYS); const bad = [all4 < 0.5 && 'nobody burns anything', a.out !== null && 'a careful tribe runs out', a.fewest < a.near / 2 && 'a careful tribe loses half of the trees near home', b.up > 0.85 && 'a careless one sees nothing of it', real.some((r, i) => Math.abs(r.cut - said[i]) > 0.35 * said[i]) && 'the reckoning is not what the rules do'].filter(Boolean);
console.log(`${bad.length ? `FAIL ${bad.join('; ')}` : `ok   ${GROWS} days`}, ${((Date.now() - t0) / 1000).toFixed(0)} s`); if (bad.length) process.exitCode = 1;

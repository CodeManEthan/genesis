// River, night and homes in one valley: what each does to the others. The rules of each alone are in its own file.
// `node scripts/game/together.check.mjs [part of a row's name]`, after a build. The valleys are numbers 1 to n, and each row says what would have to go wrong for it to fail.
import { DAY, G, HOUR, L, Play, WIDE, heap, middle, rows, surveyFor } from './play.mjs';

const { apart2, isDark, openAt, reach, sideOf, thingsOf } = G; const T = 't2'; const letters = new Map();
const groundOf = (seed) => { let g = letters.get(seed); if (!g) letters.set(seed, g = G.unrun(surveyFor(seed).ground)); return g; };
const places = (p) => surveyFor(p.w.seed).places; const of = (p, kind) => thingsOf(p.w, L, kind); const side = (p, id) => sideOf(p.w, L, p.at(id));
const move = (p, id, at) => p.put(['life', { do: 'move', who: id, land: L, at }]); const grass = (p, c) => groundOf(p.w.seed)[c] === '.' && openAt(p.w, L, c) === 100;
/** They stay as they are and want nothing, so that a row is about one of them. */
const held = (p, id) => p.put(['hands', { do: 'plan', who: id, plan: { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'wait', ticks: 9e6 }], gone: 0, start: p.at(id) } }]);
const more = (p, n) => { const from = p.w.next; for (let i = 0; i < n; i++) p.put(['life', { do: 'join', name: `Reed ${i}`, born: -400, look: i, trait: G.TRAITS[i % 3], land: L, at: p.store().at, town: T }]); return Array.from({ length: n }, (_, i) => `p${from + i}`); };
const house = (p, at) => { const id = `x${p.w.next}`; p.put(['homes', { do: 'thing', kind: 'homes/house', land: L, at, more: { town: T, beds: 3, light: { r: 4, to: -1 }, n: { grade: 'sound' }, shut: [at, at + 1, at - 1, at + WIDE, at - WIDE], door: at + WIDE - 1 } }]); return id; };
const fire = (p, at, ticks) => { const id = `x${p.w.next}`; p.put(['hands', { do: 'thing', kind: 'hands/fire', land: L, at, more: { town: null, light: { r: 7, to: p.w.t + ticks }, n: { by: 1 } } }]); return id; };
const lineOf = (seed) => groundOf(seed).reduce?.((l, x, c) => (x === '=' ? [...l, c] : l), []) ?? [...groundOf(seed)].flatMap((x, c) => (x === '=' ? [c] : []));
const trunk = (p) => { const id = `x${p.w.next}`; p.put(['river', { do: 'thing', kind: 'river/trunk', land: L, at: places(p).narrows, more: { n: { from: places(p).narrows, made: p.w.t }, way: { cells: lineOf(p.w.seed), pace: 80, cart: 0, beast: 1 } } }]); return id; };
/** What the first button does, the nearer of two that read the same being the one that is shown. */
const first = (p) => p.offers().find((o) => !o.whyNot)?.say.key ?? 'nothing';
const cloneOf = (p) => G.worldFrom(G.worldText(p.w));
const chills = (p, id) => p.w.news.filter((n) => n.say.key === 'night/chilled' && n.who.includes(id)).length;

/** Over by the shallows at dusk, by a tap, then all evening in the open: the cold costs whoever is wet health, and costs whoever came dry, or has a fire, nothing. */
const wade = (seed) => {
  const p = new Play(seed).met(); p.be(p.a); held(p, p.b); const s = places(p); if (of(p, 'river/high').length) return { skip: 1 }; const far = p.near(s.over, (c) => grass(p, c) && apart2(c, s.over) <= 100); if (far === null) return { bad: 'no grass over there' };
  move(p, p.a, G.stand(p.w, L, s.home)); p.set(p.a, { health: 10, hunger: 0, ate: 1e6 }); p.to(18); p.run(HOUR / 2); for (const x of of(p, 'hands/fire')) p.put(['hands', { do: 'gone', id: x.id }]); const from = p.w; const out = {};
  for (const how of ['wet', 'dry', 'fire']) {
    p.w = G.worldFrom(G.worldText(from)); p.log = []; if (how === 'dry') move(p, p.a, far); else { let wet = false; p.give('world/go', far).run(1); for (let i = 0; i < 6000 && p.me?.plan; i++) { p.run(1); wet ||= p.p(p.a).wetTo > p.w.t; } if (!wet) return { bad: 'over the river and dry' }; if (p.at(p.a) !== far) return { bad: 'not over' }; }
    if (how === 'fire') fire(p, G.stand(p.w, L, far + 2), DAY); p.set(p.a, { hunger: 0 }); const was = p.p(p.a).health; for (let i = 0; i < 2 * HOUR; i++) { p.run(1); if (p.p(p.a).plan) return { bad: `${how}: somebody steered was given ${p.p(p.a).plan.why.key}` }; } out[how] = was - p.p(p.a).health; out[`${how}Said`] = chills(p, p.a);
  }
  return out.wet < 1 || !out.wetSaid || out.dry || out.fire ? { bad: JSON.stringify(out) } : { lost: out.wet };
};
/** Nobody has a bed over there. One who is steered makes a camp by the buttons, and one whom nobody steers by themselves; both wake rested or at least unhurt, on that bank, and nobody went through the river in the dark. */
const camp = (seed) => {
  const p = new Play(seed).met(); const s = places(p); const far = p.near(s.over, (c) => grass(p, c) && apart2(c, s.over) <= 400 && !of(p, 'life/store').some((x) => apart2(x.at, c) <= 200)); if (far === null) return { skip: 1 };
  p.be(p.a); p.to(19); for (const id of [p.a, p.b]) { move(p, id, far); p.set(id, { health: 8, hunger: 0, ate: p.w.t, hand: null, plan: null, wetTo: 0, load: {} }); } p.put(heap({ wood: 4 }, far)); p.run(1); const bank = side(p, p.a);
  const lift = p.offer('hands/lift', (o) => o.give.d.what === 'wood'); if (lift) p.press(lift); if (!p.offers().some((o) => o.act.kind === 'hands/fire' || o.act.kind === 'homes/lie')) return { bad: `nothing for the night: ${p.offers().map((o) => o.act.kind)}` };
  if (!of(p, 'hands/fire').some((x) => apart2(x.at, p.at(p.a)) <= 9)) { if (!p.press('hands/fire')) return { bad: 'no fire can be lit' }; } if (p.offer('night/feed')) p.press('night/feed'); if (p.offer('night/feed')) p.press('night/feed');
  const lie = p.press('homes/lie', undefined, 0); if (!lie || lie.act.on === null || lie.say.key === 'homes/lie-out') return { bad: `no bed by the fire: ${lie?.say.key}` };
  for (let i = 0; i < 12 * HOUR && G.hourOf(p.w.t) !== 7; i += 50) { p.run(50); if (isDark(p.w.t)) for (const id of [p.a, p.b]) if (side(p, id) !== bank) return { bad: `${id} went over in the dark` }; } const l = [p.p(p.a), p.p(p.b)];
  return l.some((q) => q.health < 8) ? { bad: `hurt in the night: ${l.map((q) => q.health)}` } : { rested: l.filter((q) => !q.worn).length };
};
/** A house, a fire and a torch within three cells at 19. One button leads: feed what is about to go out, else the bed, and the fire when every bed is taken. Asleep already, neither. */
const dusk = (seed) => {
  const p = new Play(seed).met(); p.be(p.a); held(p, p.b); const s = places(p); const c = p.near(s.home, (x) => grass(p, x) && [2, -2, 3, -3, 1, -1, 2 * WIDE, -2 * WIDE, 3 * WIDE, -3 * WIDE, WIDE - 4, 2 * WIDE - 4, 2 * WIDE - 3, 2 * WIDE - 2, WIDE - 1, WIDE - 2].every((d) => grass(p, x + d)) && !of(p, 'life/store').some((q) => apart2(q.at, x) <= 36)); if (c === null) return { bad: 'no open ground' };
  p.to(19); for (const x of thingsOf(p.w, L)) if (x.kind !== 'life/store' && !x.kind.startsWith('river/') && apart2(x.at, c) <= 100) p.put([x.kind.split('/')[0], { do: 'gone', id: x.id }]); const h = house(p, c - 3); const f = fire(p, c + 2, DAY); move(p, p.a, c); p.set(p.a, { load: {}, hand: null, plan: null, woke: 0 }); p.put(['hands', { do: 'thing', kind: 'hands/lying', land: L, at: c, more: { n: { what: 'torch' } } }]); p.run(1);
  const got = [first(p)]; const texts = p.offers().filter((o) => !o.whyNot).slice(0, 2).map((o) => o.say.key); if (new Set(texts).size < Math.min(2, texts.length)) return { bad: `two buttons read the same: ${texts}` };
  p.set(p.a, { hand: 'torch' }); p.run(1); got.push(first(p)); p.w.things[h].beds = 0; p.run(1); got.push(first(p)); p.w.things[h].beds = 3; p.w.things[f].light.to = p.w.t + 300; p.set(p.a, { load: { wood: 1 }, hand: null }); p.run(1); got.push(first(p));
  p.set(p.a, { load: {} }); if (!p.press('homes/lie', undefined, 0)) return { bad: 'no bed' }; for (let i = 0; i < 900 && p.p(p.a).plan?.steps[0]?.do !== 'sleep'; i++) p.run(1); if (p.p(p.a).plan?.steps[0]?.do !== 'sleep') return { bad: 'never in bed' }; if (p.offers().some((o) => o.act.kind === 'homes/lie')) return { bad: 'asleep, and asked to lie down' }; const want = 'homes/lie,homes/lie,homes/lie-fire,hands/relight'; return got.join() === want ? {} : { bad: `${got} and not ${want}` };
};
/** Water drawn at 18 and carried home in the dark: by the buttons it ends in the barrel, and so it does when whoever carries it is left alone halfway. A light tied on the way spills nothing without a word. */
const pail = (seed) => {
  const p = new Play(seed).met(); p.run(DAY); p.be(p.a); held(p, p.b); const barrel = of(p, 'homes/barrel')[0]; if (!barrel) return { bad: 'no barrel' }; const g = groundOf(seed); const bank = p.near(barrel.at, (c) => openAt(p.w, L, c) && [1, -1, WIDE, -WIDE].some((d) => g[c + d] === '~')); if (bank === null) return { skip: 1 };
  p.to(18); p.run(HOUR / 2); for (const x of of(p, 'homes/barrel')) x.holds = {}; move(p, p.a, bank); p.set(p.a, { load: {}, hand: null, plan: null, worn: false, hunger: 0, ate: p.w.t }); p.run(1); if (!p.press('homes/draw')) return { bad: 'no water to be drawn' }; const n = p.p(p.a).load.water; if (!n) return { bad: 'the arms are empty' }; const from = G.worldText(p.w);
  const in_ = () => of(p, 'homes/barrel').reduce((m, x) => m + (x.holds?.water ?? 0), 0); p.to(19); const tie = p.offer('night/sticks'); if (tie) { p.press(tie); if ((p.p(p.a).load.water ?? 0) < n && !tie.say.key.includes('lay')) return { bad: 'the light cost the water, and nothing said so' }; }
  if ((p.p(p.a).load.water ?? 0) === n) { if (p.go(barrel.at) < 0 && apart2(p.at(p.a), barrel.at) > 5) return { bad: 'not home' }; if (first(p) !== 'homes/pour') return { bad: `by the barrel the first button is ${first(p)}` }; p.press('homes/pour'); if (in_() < n) return { bad: `${in_()} of ${n} in the barrel` }; }
  p.w = G.worldFrom(from); p.log = []; p.set(p.a, { by: null }); p.watch(); for (const q of G.peopleOf(p.w)) if (q.id !== p.a) held(p, q.id); let most = 0; for (let i = 0; i < 3 * HOUR; i += 20) { p.run(20); most = Math.max(most, in_()); } return most < n ? { bad: `left alone, ${most} of ${n} came home, ${p.p(p.a).plan?.why.key}` } : {};
};
/** Thirty days with few people and nobody steering, every other valley in sight of somebody. Nobody dies, is down or hungry at the end, everybody has a bed, the fire burns at 21 on nearly every evening, there is water, and every load is accounted for. */
const month = (n) => (seed) => {
  const p = new Play(seed).met(); if (seed % 2) p.watch(); more(p, n - 2); const start = Object.keys(p.w.people).length; let lit = 0; let nights = 0; let dry = 0; let worst = 10;
  for (let d = 0; d < 30; d++) { p.to(21); nights++; const at = p.store().at; if (of(p, 'hands/fire').some((x) => apart2(x.at, at) <= 36 && (x.light.to < 0 || x.light.to > p.w.t))) lit++; if (d > 3 && !of(p, 'homes/barrel').some((x) => x.holds?.water) && G.peopleOf(p.w).some((q) => p.w.slices.homes.thirsty?.[q.id])) dry++; worst = Math.min(worst, ...G.peopleOf(p.w).map((q) => q.health)); p.to(7); }
  const l = G.peopleOf(p.w); if (Object.keys(p.w.people).length < start) return { bad: 'somebody is gone' }; const ill = l.find((q) => q.down !== null || q.hunger || q.health < 7); if (ill) return { bad: `${ill.id} health ${ill.health}, hunger ${ill.hunger}` }; const bedless = G.offers.homes.bedless(p.w, T); if (bedless) return { bad: `${bedless} without a bed` }; if (p.sums().length) return { bad: `loads lost: ${p.sums()}` }; const stray = l.find((q) => !openAt(p.w, L, p.at(q.id))); if (stray) return { bad: `${stray.id} on shut ground` };
  return worst < 5 ? { bad: `health ${worst} on the way` } : lit < 24 ? { bad: `the fire burnt in ${lit} of ${nights} nights` } : dry > 6 ? { bad: `${dry} dry nights` } : { lit, dry, houses: of(p, 'homes/house').length, worst };
};
/** Over there with a tap home on the way: with a trunk laid meanwhile they come over it dry, with it rolled away again they still come home, wet. */
const wayhome = (seed) => {
  const p = new Play(seed).met(); p.be(p.a); held(p, p.b); p.to(9); if (of(p, 'river/high').length) return { skip: 1 }; const s = places(p); const line = new Set(lineOf(seed)); const end = p.near(s.over, (c) => grass(p, c) && apart2(c, s.narrows) <= 64); if (end === null) return { skip: 1 }; const home = G.stand(p.w, L, s.narrows); if (sideOf(p.w, L, home) === sideOf(p.w, L, end)) return { skip: 1 };
  const go = (change) => { move(p, p.a, end); p.set(p.a, { wetTo: 0, load: {}, plan: null }); p.give('world/go', home).run(10); const id = change(); let over = false, wet = false; for (let i = 0; i < 9000 && p.me?.plan; i++) { p.run(1); over ||= line.has(p.at(p.a)); wet ||= p.p(p.a).wetTo > p.w.t; } return { id, over, wet, home: p.at(p.a) === home }; };
  const a = go(() => trunk(p)); if (!a.home || !a.over || a.wet) return { bad: `a trunk: ${JSON.stringify(a)}` }; const b = go(() => { p.put(['river', { do: 'gone', id: a.id }]); return null; }); return !b.home || b.over || !b.wet ? { bad: `rolled away: ${JSON.stringify(b)}` } : {};
};
/** Nobody lies down on the trunk or in the shallows: neither a button for it nor anybody by themselves. */
const onTrunk = (seed) => {
  const p = new Play(seed).met(); trunk(p); const g = groundOf(seed); const on = lineOf(seed).filter((c) => openAt(p.w, L, c)); const ford = [...g].flatMap((x, c) => (x === ':' && openAt(p.w, L, c) ? [c] : [])); p.be(p.a); held(p, p.b); p.to(20);
  for (const c of [on[on.length >> 1], ford[ford.length >> 1]]) { if (c === undefined) continue; move(p, p.a, c); p.set(p.a, { plan: null, woke: 0 }); if (p.offers().some((o) => o.act.kind === 'homes/lie' && !p.w.things[o.act.on]?.beds)) return { bad: 'a button to lie down over the water' }; }
  p.set(p.a, { by: null, plan: null }); p.watch(); move(p, p.a, on[on.length >> 1]); for (let i = 0; i < 6 * HOUR; i += 10) { p.run(10); for (const q of G.peopleOf(p.w)) if (q.plan?.steps[0]?.do === 'sleep' && '=:~'.includes(g[p.at(q.id)])) return { bad: `${q.id} sleeps over the water` }; } return {};
};
/** A ride stopped halfway: they are on their bank, and the next one starts from nothing. */
const ride = (seed) => {
  const p = new Play(seed).met(); const s = places(p); p.be(p.a); held(p, p.b); p.to(9); p.put(heap({ wood: 16, withies: 2 }, s.landing)); move(p, p.a, G.stand(p.w, L, s.landing)); p.run(1); if (!p.press('river/tie')) return { bad: 'no raft' }; const from = side(p, p.a); const id = of(p, 'river/raft')[0].id; const key = `${L}|river/ride|${id}`;
  for (const stop of [() => p.give('world/stop', 0), () => p.give('world/walk', 3), () => p.give('world/go', G.stand(p.w, L, s.landing))]) { p.press('river/ride', undefined, 0); p.run(40); if (!p.w.done[key]) return { bad: 'the ride does not begin' }; stop(); p.run(10); if (p.w.done[key]) return { bad: 'half a ride is kept' }; if (side(p, p.a) !== from) return { bad: 'on the other bank' }; p.give('world/walk', 0).run(1); move(p, p.a, G.stand(p.w, L, s.landing)); p.run(1); }
  if (!p.press('river/ride')) return { bad: 'it cannot be ridden again' }; return side(p, p.a) === from ? { bad: 'not over' } : {};
};
/** In the middle of everything: one on the raft, one wet on the far bank by a fire, a house half built, water in the arms. Saved, opened, closed for ten days: the opened world and the one that was never closed are the same to the letter, nobody is gone, hungry or on the water, no load is lost. */
const closed = (seed) => {
  const p = new Play(seed).met(); const s = places(p); const [c, d] = more(p, 3); p.run(2 * DAY); p.to(17); const load = (id, g) => { const had = p.p(id).load; for (const k in had) p.put(['hands', { do: 'goods', at: id, what: k, n: -had[k] }]); for (const k in g) p.put(['hands', { do: 'goods', at: id, what: k, n: g[k] }]); }; p.be(p.a);
  p.put(heap({ wood: 16, withies: 2 }, s.landing)); move(p, p.a, G.stand(p.w, L, s.landing)); p.run(1); if (!p.press('river/tie')) return { bad: 'no raft' }; const far = G.stand(p.w, L, s.over); move(p, c, far); p.set(c, { wetTo: p.w.t + 1600 }); fire(p, G.stand(p.w, L, far + 2), HOUR); if (!of(p, 'homes/barrel').length) return { bad: 'no barrel' }; load(d, { water: 1 }); trunk(p); p.press('river/ride', undefined, 0); p.run(30);
  const q = Object.assign(Object.create(Play.prototype), p, { w: cloneOf(p), log: [...p.log], bag: { ...p.bag, refused: [], flow: { ...p.bag.flow } } }); const people = Object.keys(p.w.people).length; for (const o of [p, q]) for (const h of [24, 72, 144]) o.away(h);
  if (G.worldText(p.w) !== G.worldText(q.w)) return { bad: 'the opened world went another way' }; if (Object.keys(p.w.people).length < people) return { bad: 'somebody is gone' }; const g = groundOf(seed); const ill = G.peopleOf(p.w).find((x) => x.down !== null || x.hunger > 1 || x.health < 5 || !openAt(p.w, L, p.at(x.id)) || g[p.at(x.id)] === '~'); if (ill) return { bad: `${ill.id}: health ${ill.health}, hunger ${ill.hunger}, ground ${g[p.at(ill.id)]}` }; if (p.sums().length) return { bad: `loads lost: ${p.sums()}` };
  if (p.w.done[`${L}|river/ride|${of(p, 'river/raft')[0]?.id}`] && !p.me?.plan) return { bad: 'half a ride was kept' }; p.watch(); p.run(HOUR); return { houses: of(p, 'homes/house').length };
};

const skipped = (l) => { const n = l.filter((x) => x.skip).length; return n ? `${n} have no such place or high water. ` : ''; }; const nums = (l, k) => l.map((x) => x[k]).filter((x) => x !== undefined);
await rows(import.meta.url, [
  ['wading at dusk, and the cold', 40, wade, (l) => `${skipped(l)}Lost by the wet in two hours: ${middle(nums(l, 'lost'))}`],
  ['a camp on the far bank, and no bed there', 60, camp, (l) => `${skipped(l)}Both rested in ${l.filter((x) => x.rested === 2).length}`],
  ['a house, a fire and a torch at dusk', 40, dusk, skipped], ['water carried home at dusk', 40, pail, skipped],
  ['two alone for thirty days', 20, month(2), (l) => `Lit in ${middle(nums(l, 'lit'))} nights of 30, ${Math.min(...nums(l, 'lit'))} at worst; houses ${middle(nums(l, 'houses'))}; lowest health ${Math.min(...nums(l, 'worst'))}`],
  ['six alone for thirty days', 20, month(6), (l) => `Lit in ${middle(nums(l, 'lit'))} nights of 30, ${Math.min(...nums(l, 'lit'))} at worst; houses ${middle(nums(l, 'houses'))}; lowest health ${Math.min(...nums(l, 'worst'))}`],
  ['a trunk that changes the way home', 60, wayhome, skipped], ['no bed over the water', 40, onTrunk], ['a ride that was stopped', 40, ride],
  ['saved in the middle of it, closed ten days, opened', 30, closed, (l) => `Houses ${middle(nums(l, 'houses'))}`],
]);

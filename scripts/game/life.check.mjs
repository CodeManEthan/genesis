// The rules of `life`: the start from either side, meals, hunger, being down. `node scripts/game/life.check.mjs [part of a row's name]`, after a build.
import { readFileSync } from 'node:fs';
import { DAY, G, HOUR, L, Play, WIDE, food, heap, middle, rows, surveyFor } from './play.mjs';
import { homestead } from './homestead.mjs';

/** A place that is lived in, for rows about something else than the beginning. */
const lived = (seed, how = {}, { ...more } = {}) => { const p = new Play(seed, more); homestead(p.w, p.bag, how); return p; }; const T = (p) => Object.keys(p.w.towns)[0];

const sec = (t) => (t / G.HZ).toFixed(1); const store = (p, of) => p.store(of).holds ?? {};
/** Take every bite there is out of the world. */
const bare = (p) => { for (const x of Object.values(p.w.things)) if (x.holds) for (const k of G.EDIBLE) delete x.holds[k]; for (const q of Object.values(p.w.people)) for (const k of G.EDIBLE) delete q.load[k]; };
/** Nobody with a second meal or a deeper hurt. */
const plain = (p) => { for (const q of G.peopleOf(p.w)) p.set(q.id, { trait: 'charismatic' }); };
const warm = (p, id) => { const c = p.at(id); return G.thingsOf(p.w, L).some((x) => (x.beds || (x.light && x.light.r >= 7 && (x.light.to < 0 || x.light.to > p.w.t))) && G.apart2(x.at, c) <= 11); };

const start = (seed) => {
  const s = surveyFor(seed); const gap = new Set(s.gap.cells); const out = { ticks: 0 }; const tiles = Math.sqrt(G.apart2(s.places.home, s.places.camp) / 2); if (tiles > 11) return { bad: `${tiles.toFixed(1)} tiles apart` }; if (!gap.size) return { bad: 'nothing between them' };
  for (const who of [0, 1]) {
    const p = new Play(seed, { who }); const me = who ? p.b : p.a; const you = who ? p.a : p.b; p.be(me); const g = G.goalOf(p.w, G.parts); const things = Object.keys(p.w.things).length;
    if (g?.say.key !== 'life/meet' || g.at !== p.at(you) || g.land !== L) return { bad: 'no line or no place before they met' };
    p.give('world/be', you, 'u2').run(1).give('world/go', p.at(you)); let over = false; let t = 0; for (; t < 400 && !G.offers.life.met(p.w); t++) { p.run(1); over ||= gap.has(p.at(me)); }
    if (t > 300) return { bad: `${sec(t)} s from ${who ? 'the camp' : 'home'}` }; if (!over) { while (p.me.plan) { p.run(1); over ||= gap.has(p.at(me)); } if (!over) return { bad: 'the way does not lead through it' }; }
    if (G.goalOf(p.w, G.parts)?.say.key === 'life/meet') return { bad: 'the line is still there' }; if (!p.w.news.some((n) => n.weight === 3 && n.say.key === 'life/met')) return { bad: 'nobody was told' }; if (Object.keys(p.w.things).length !== things) return { bad: 'something was built' };
    if (p.w.people[me].trait !== 'hardy' || p.w.people[you].trait === 'hardy') return { bad: 'the wrong trait' }; out.ticks = Math.max(out.ticks, t);
  }
  return out;
};
/** The line before they meet names the other one and the side they are on; the food at the top is only red when it is late; and at dawn it is said who found nothing left to eat. */
const told = (seed) => {
  const q = new Play(seed); q.be(q.a); const g = G.goalOf(q.w, G.parts); const du = q.at(q.b) % G.WIDE - q.at(q.a) % G.WIDE; const line = G.words(g.say); if (!line.includes(q.p(q.b).name) || !/to the (left|right)|further (up|down)/.test(line) || (/left/.test(line) && du >= 0) || (/right/.test(line) && du <= 0)) return { bad: `the line says "${line}"` };
  for (const [h, low] of [[8, false], [12, false], [15, true], [20, true]]) { q.to(h); q.set(q.a, { load: {}, fed: 0 }); const l = G.larderBy(q.w, q.a); if (!l.short || l.low !== low) return { bad: `at ${h}: short ${l.short}, red ${l.low}` }; }
  for (const [meals, key] of [[2, null], [1, 'life/without'], [0, 'life/without-two']]) {
    const p = lived(seed).met(); p.be(p.a); p.to(4); bare(p); for (const i of [p.a, p.b]) { p.put(['life', { do: 'move', who: i, land: L, at: p.store().at }]); p.set(i, { trait: 'charismatic', load: {}, fed: 0, hunger: 0, toil: 0, ate: G.dayOf(p.w.t), plan: { from: 'homes', why: { key: 'homes/sleep' }, steps: [{ do: 'sleep', at: null }], gone: 0, start: p.at(i) } }); } p.store().holds = { food: meals * G.MEAL / G.FEEDS.food }; p.to(6).run(20);
    const got = p.w.news.filter((n) => n.say.key.startsWith('life/without')); if ((got[0]?.say.key ?? null) !== key || got.length > 1) return { bad: `${meals} meals for two: ${got.map((n) => G.words(n.say)) || 'nothing is said'}` }; if (got[0] && got[0].who.some((i) => p.p(i).ate === G.dayOf(p.w.t))) return { bad: 'it names somebody who has eaten' };
  } return {};
};
const alone = (seed, near) => {
  const p = new Play(seed); if (near) p.watch(); const s = surveyFor(seed).places; const ids = [p.a, p.b];
  for (let h = 0; h < 240; h++) { p.run(HOUR); for (const [i, id] of ids.entries()) { const q = p.w.people[id]; if (!q) return { bad: `${id} is gone` }; const c = p.at(id); const [own, other] = i ? [s.camp, s.home] : [s.home, s.camp]; if (q.hunger || q.health < 10) return { bad: `day ${G.dayOf(p.w.t)}: hunger ${q.hunger}, health ${q.health}` }; if (G.apart2(c, own) > G.apart2(c, other)) return { bad: 'over the obstacle' }; } }
  if (G.offers.life.met(p.w)) return { bad: 'they have met' }; if (p.sums().length) return { bad: `loads lost: ${p.sums()}` }; return { food: Math.min(...ids.map((i) => G.feeds(p.p(i).load))) };
};
/** On a day's march from any food: only what the row lays out is there. */
const afar = (seed) => {
  const p = lived(seed).alone(); p.set(p.a, { ate: 0 }).set(p.b, { ate: 1e6 }); const c = p.at(p.a); bare(p); const s = surveyFor(seed).places; const ate = () => p.p(p.a).ate;
  const over = p.near(s.over, (i) => G.openAt(p.w, L, i) && G.apart2(i, s.landing) <= 100); p.put(['life', { do: 'move', who: p.a, land: L, at: s.landing }], heap({ food: 9 }, over), ['life', { do: 'thing', kind: 'life/store', land: L, at: over, more: { town: null, holds: { food: 9 } } }]); const all = food(p);
  p.to(12).run(DAY); if (food(p) !== all || ate() !== 0) return { bad: 'ate from over the river' };
  p.put(['hands', { do: 'goods', at: p.a, what: 'food', n: 2 }]); p.run(21); if (p.p(p.a).load.food !== 1 || food(p) !== all + 2 || ate() !== G.dayOf(p.w.t) || p.p(p.a).hunger) return { bad: `food in the arms: ate ${ate()}, ${JSON.stringify(p.p(p.a).load)}, hunger ${p.p(p.a).hunger}` };
  /* on a trip, with a cart of the trip's that somebody else pulls */
  const far = p.near(s.home, (i) => G.apart2(i, s.home) >= 300 && G.apart2(i, s.camp) >= 300 && G.openAt(p.w, L, i, 'cart') && G.reach(p.w, L, i, s.home)); if (far === null) return { bad: 'no such spot' };
  p.put(['life', { do: 'move', who: p.a, land: L, at: far }], ['life', { do: 'move', who: p.b, land: L, at: far }], ['trips', { do: 'trip', town: T(p), leader: p.a, land: L, at: far, who: [p.a, p.b] }]); const trip = p.p(p.a).trip; p.set(p.b, { ate: G.dayOf(p.w.t) - 1 }); const cart = `x${p.w.next}`;
  p.put(['hands', { do: 'thing', kind: 'hands/cart', land: L, at: far, more: { town: T(p), trip, room: 24, pull: 1, puller: null, holds: { food: 5 } } }], ['life', { do: 'thing', kind: 'life/store', land: L, at: s.home, more: { town: T(p), holds: { food: 9 } } }]); p.to(8).run(DAY);
  return p.w.things[cart].holds.food > 3 || p.p(p.a).ate !== G.dayOf(p.w.t) || p.p(p.b).ate !== G.dayOf(p.w.t) || p.p(p.a).hunger || c === far ? { bad: `on a trip: ${JSON.stringify(p.w.things[cart].holds)}, ${JSON.stringify([p.a, p.b].map((i) => [p.p(i).ate, p.p(i).hunger]))}` } : {};
};
const missed = (trait) => (seed) => {
  const p = lived(seed, {}, { trait }).alone(); p.set(p.a, { ate: 0 }).set(p.b, { ate: 1e6 }).put(['life', { do: 'move', who: p.b, land: L, at: p.store().at }]); bare(p); const pace = []; let down = 0; let dead = 0;
  for (let d = 1; d < 9 && !dead; d++) { p.to(6); p.run(1); const q = p.w.people[p.a]; if (!q) { dead = d; break; } if (q.down !== null && !down) down = d; if (d > 1 && d < 6) pace.push(G.paceOf(p.w, { ...q, down: null, health: 10, worn: false }, 'work', true)); }
  const want = trait === 'hardy' ? '95,85,70,55' : '85,70,55,40'; const soon = trait === 'adventurous' ? 1 : 0; // dawn 1 ends the day they begin on, with a meal behind them: the first without food is dawn 2
  if (pace.slice(0, 4).join() !== want) return { bad: `pace ${pace}` }; return down !== 6 - soon || dead !== 7 - soon ? { bad: `down at dawn ${down - 1} without food, dead at ${dead - 1}` } : { down: down - 1, dead: dead - 1 };
};
const plenty = (good) => (seed) => {
  const p = lived(seed).alone(); p.set(p.b, { ate: 1e6 }).put(['life', { do: 'move', who: p.b, land: L, at: p.store().at }]); plain(p); bare(p); p.childless(); for (let d = 0; d < 6; d++) { p.set(p.a, { health: 10 }); p.to(6); p.run(1); } p.set(p.a, { health: 10 }); if (p.p(p.a).hunger !== 4) return { bad: `hunger ${p.p(p.a).hunger}` };
  p.to(12).put(['life', { do: 'goods', at: p.store().id, what: good, n: 40 }]); const l = []; let had = food(p); for (let d = 0; d < 6; d++) { p.run(d ? DAY : 30); l.push(`${had - food(p)}:${p.p(p.a).hunger}`); had = food(p); }
  return l.join(' ') === '4:3 4:2 4:1 4:0 2:0 2:0' ? {} : { bad: `portions and hunger from day to day: ${l.join(' ')}` };
};
/** Ten hours at the shaft every day, between two spots by the door. What goes off the store and is not in anybody's arms was eaten. */
const puller = (near, good) => (seed) => {
  const p = lived(seed); plain(p); p.childless(); if (near) p.watch(); const { w } = p; const at = p.at(p.a); bare(p); const id = `x${w.next}`; const got = [];
  p.put(['life', { do: 'goods', at: p.store().id, what: good, n: 60 }], ['hands', { do: 'thing', kind: 'hands/cart', land: L, at, more: { town: T(p), room: 24, pull: 1, puller: null, holds: {} } }], ['life', { do: 'plan', who: p.a, plan: null }], ['life', { do: 'move', who: p.b, land: L, at }], ['life', { do: 'plan', who: p.b, plan: { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'wait', ticks: 40 * DAY }], gone: 0, start: at } }]); p.set(p.b, { ate: 1e6 }).set(p.a, { ate: G.dayOf(w.t), fed: 0, toil: 0 }); // the other one stands by and eats nothing: both have one store
  /* all that can be eaten: a meal takes away from it, berries gathered in the evening add to it at another time */
  const there = () => G.thingsOf(w, L).reduce((n, x) => n + G.feeds(x.holds ?? {}), 0) + G.peopleOf(w).reduce((n, q) => n + G.feeds(q.load) + q.fed, 0); let eaten = 0; const live = (hours) => { for (let h = 0; h < hours * 20; h++) { const had = there(); p.run(HOUR / 20); eaten += Math.max(0, had - there()); } };
  const to = p.near(at, (i) => G.apart2(i, at) >= 16 && G.openAt(w, L, i, 'cart') && G.reach(w, L, i, at, 'cart')); const leg = Math.ceil(G.cost(w, L, at, to, 'cart') / 100); live((DAY - w.t) / HOUR); // 7 in the morning of the first whole day
  for (let d = 1; d <= 11; d++) { p.set(p.b, { health: 10 });
    const steps = [{ do: 'go', to: w.things[id].at }, { do: 'hitch', at: id }]; for (let t = 0, i = 0; t < 6000; t += leg, i++) steps.push({ do: 'go', to: i % 2 ? at : to }); steps.push({ do: 'go', to: at }, { do: 'unhitch' });
    p.put(['life', { do: 'plan', who: p.a, plan: { from: 'hands', why: { key: 'hands/cart' }, steps, gone: 0, start: p.at(p.a) } }]); live(21); if (d > 9) got.push(eaten / G.MEAL); live(3);
  }
  return got.join() === '14,16' && !w.people[p.a].hunger ? {} : { bad: `${got.join(' and ')} meals, hunger ${w.people[p.a].hunger}` };
};
const lost = (hour) => (seed) => {
  const p = lived(seed).met(); if (seed % 2) p.watch(); p.to(hour); const s = surveyFor(seed).places; const c = p.near(s.home, (i) => G.apart2(i, s.home) >= 400 && G.apart2(i, s.camp) >= 200 && G.openAt(p.w, L, i)); if (c === null) return { bad: 'no such spot' };
  p.put(['life', { do: 'move', who: p.b, land: L, at: c }], ['life', { do: 'hurt', who: p.b, n: 9, how: { key: 'life/lay-out' } }]); const t = p.w.t; if (p.p(p.b).down === null) return { bad: 'still up' }; let home = 0;
  while (!home && p.w.t - t < DAY) { p.run(60); if (p.w.people[p.b] && warm(p, p.b)) home = p.w.t - t; if (G.hourOf(p.w.t) === 6 && p.w.t - t > 6 * HOUR) break; }
  if (!home) return { bad: 'not home by the dawn that decides' }; do p.to(6); while (p.w.t - t <= 6 * HOUR); p.run(HOUR); const q = p.w.people[p.b]; if (!q || q.down !== null || q.health < 3) return { bad: `${q ? `health ${q.health}` : 'dead'} after that dawn` };
  return p.p(p.a).rep < 1 ? { bad: 'nobody is thanked' } : { ticks: home };
};
const closed = (seed) => {
  const p = lived(seed).met(); p.be(p.a); bare(p); for (const x of Object.values(p.w.things)) if (x.holds) x.holds = {}; const far = p.near(p.at(p.a), (i) => G.apart2(i, p.at(p.a)) >= 400 && G.openAt(p.w, L, i));
  for (const i of [p.a, p.b]) p.put(['life', { do: 'hurt', who: i, n: 9, how: { key: 'life/lay-out' } }], ['life', { do: 'move', who: i, land: L, at: far }]); p.away(24 * 30 + 1);
  const l = [p.a, p.b].map((i) => p.w.people[i]); if (l.some((q) => !q || q.down === null || q.hunger !== 2 || q.health !== (q.trait === 'adventurous' ? 0 : 1)) || G.peopleOf(p.w).length !== 2) return { bad: JSON.stringify(l.map((q) => q && [q.down, q.hunger, q.health])) };
  p.run(DAY); return G.peopleOf(p.w).length ? { bad: 'open again, nothing was decided' } : {};
};
const left = (seed) => {
  const p = lived(seed).met(); p.put(['life', { do: 'die', who: p.b, how: { key: 'life/lay-out' } }]); p.run(HOUR); const day = p.w.slices.life.comes - G.dayOf(p.w.t); if (day !== 2 && day !== 3) return { bad: `comes in ${day} days` };
  if (seed % 2) { p.away(24 * 6); if (G.peopleOf(p.w).length !== 1) return { bad: 'somebody came while the game was closed' }; p.to(6).run(1); } else { p.to(6).run((day - 1) * DAY - 1); if (G.peopleOf(p.w).length !== 1) return { bad: 'too soon' }; p.run(2); }
  const q = G.peopleOf(p.w)[1]; if (!q) return { bad: 'nobody came' }; const years = (G.dayOf(p.w.t) - q.born) / G.YEAR; if (years < 5 || years > 10 || !G.isGrown(p.w, q) || q.name === p.p(p.a).name) return { bad: `${q.name}, ${years} years` }; p.run(5 * DAY); const l = G.peopleOf(p.w); /* a child of theirs may be there by now */ return l.filter((x) => G.isGrown(p.w, x)).length === 2 && l.length <= 3 && l.every((x) => !x.hunger) ? { day } : { bad: 'they do not get on' };
};
const again = (seed) => {
  const d = { town: 'Newholt', names: ['Finch', 'Moss'], who: 1, trait: 'charismatic' }; const p = lived(seed); p.give('life/begin', d, 'u0').give('life/begin-again', d, 'u0').run(1);
  if (G.peopleOf(p.w).length !== 2 || Object.keys(p.w.towns).length !== 1) return { bad: 'begun twice' }; p.run(3 * DAY); for (const i of [p.a, p.b]) p.put(['life', { do: 'die', who: i, how: { key: 'life/lay-out' } }]); p.run(DAY); const count = (k) => G.thingsOf(p.w, L, k).length; const [h, f] = ['homes/house', 'hands/fire'].map(count); const was = JSON.stringify(p.w.lands[L].felled);
  p.give('life/begin-again', d).run(1); if (G.peopleOf(p.w).length) return { bad: 'a player may begin again' }; p.give('life/begin-again', d, 'u0').run(1); const l = G.peopleOf(p.w); if (l.length !== 2 || l[1].trait !== 'charismatic' || Object.keys(p.w.towns).length !== 2 || count('homes/house') !== h || count('hands/fire') !== f) return { bad: `${l.length} people, ${count('homes/house')} houses, ${count('hands/fire')} fires` };
  if (l.some((q) => p.w.things[G.offers.life.storeOf(p.w, q.id)] || G.loads(q.load) || q.hand) || Object.values(p.w.towns)[1].name || JSON.stringify(p.w.lands[L].felled) !== was) return { bad: 'they begin with something' };
  p.run(5 * DAY); return G.peopleOf(p.w).length === 2 && G.peopleOf(p.w).every((q) => !q.hunger && q.health === 10) && !p.sums().length ? {} : { bad: 'they do not get on' };
};
/** What somebody had begun with their own hands goes with them, and what the other had begun stays. */
const begun = (seed) => {
  const p = new Play(seed).alone(); const act = (own) => ({ kind: 'hands/spear', on: p.at(own), need: 160, own: 1 }); const keys = [p.a, p.b].map((i) => G.doneKey(p.p(i), act(i))); for (const k of keys) p.w.done[k] = 500;
  p.put(['life', { do: seed % 2 ? 'die' : 'leave', who: p.b, how: { key: 'life/lay-out' } }]); return p.w.done[keys[0]] === 500 && !(keys[1] in p.w.done) ? {} : { bad: JSON.stringify(p.w.done) };
};
/** Somebody who lies by a fire far from any food is brought a bite; food laid beside them feeds them as well. */
const bite = (seed) => {
  const p = lived(seed).met(); p.run(DAY); const s = surveyFor(seed).places; const c = p.near(s.home, (i) => G.apart2(i, s.home) >= 400 && G.apart2(i, s.camp) >= 400 && G.openAt(p.w, L, i)); if (c === null) return { bad: 'no such spot' };
  p.put(['hands', { do: 'thing', kind: 'hands/fire', land: L, at: c, more: { light: { r: 7, to: -1 } } }], ['life', { do: 'move', who: p.b, land: L, at: c }], ['life', { do: 'hurt', who: p.b, n: 9, how: { key: 'life/lay-out' } }], ['life', { do: 'person', who: p.b, set: { ate: G.dayOf(p.w.t) - 1 } }]);
  if (seed % 2) { p.run(8 * HOUR); return p.p(p.b).ate === G.dayOf(p.w.t) || p.p(p.b).down === null ? {} : { bad: `nobody brought anything: ate ${p.p(p.b).ate} on day ${G.dayOf(p.w.t)}` }; }
  p.put(['life', { do: 'die', who: p.a, how: { key: 'life/lay-out' } }], heap({ roast: 1 }, c + 1)); p.run(HOUR + 1); return p.p(p.b).ate === G.dayOf(p.w.t) && p.p(p.b).fed === 1 ? {} : { bad: 'did not eat what lies beside them' };
};
/** The house: its walls, its door, what lies before it, and that it is in nobody's way. */
const houseOf = (p) => G.thingsOf(p.w, L, 'homes/house')[0]; const inside = (p) => { for (const x of G.thingsOf(p.w, L)) if (x.shut) for (const q of G.peopleOf(p.w)) if (x.shut.includes(p.at(q.id)) || x.shut.includes(G.cellOf(q.u, q.v))) return `${q.id} in the walls at tick ${p.w.t}`; return null; };
const walls = (p, x, plain) => {
  const { w } = p; const { places } = w.lands[L].survey; const g = G.gridOf(w, L).ground; const a = x.at; if (x.shut?.join() !== [a, a + 1, a - 1, a + WIDE, a - WIDE].join() || x.door !== a + WIDE - 1) return `walls ${x.shut}, door ${x.door}`;
  if (x.shut.some((c) => G.openAt(w, L, c))) return 'open walls'; for (const m of ['foot', 'cart']) if (!G.openAt(w, L, x.door, m) || x.shut.some((c) => G.stand(w, L, c, m) !== x.door)) return 'the door is not where whoever goes there stands';
  if (Object.values(places).some((c) => x.shut.includes(c) || c === x.door) || G.thingsOf(w, L).some((y) => y !== x && (x.shut.includes(y.at) || y.at === x.door))) return 'it stands on something';
  if (plain) for (let v = -1; v <= 3; v++) for (let u = -2; u <= 2; u++) if ('w~#:='.includes(g[a + v * WIDE + u])) return `'${g[a + v * WIDE + u]}' ${u} and ${v} cells from it`;
  const none = { ...w, lands: structuredClone(w.lands), things: Object.fromEntries(Object.entries(w.things).filter(([, y]) => y !== x)) }; // the same land without it
  for (const m of ['foot', 'cart', 'beast']) for (const from of new Set([places.home, places.landing, places.camp, places.over])) { const s = G.stand(none, L, from, m); const before = G.field(none, L, s, 0, m); const after = G.field(w, L, G.stand(w, L, from, m), 0, m); for (let c = 0; c < before.length; c++) if (before[c] < 1e9 && !x.shut.includes(c) && after[c] > 1e9) return `cell ${c} is cut off (${m})`; }
  return null;
};
const house = (seed) => {
  const p = lived(seed); const x = houseOf(p); const s = surveyFor(seed); const bad = walls(p, x, true); if (bad) return { bad }; if (x.at !== s.house) return { bad: 'not where the survey made room' }; if (G.apart2(x.at, p.store().at) > 11) return { bad: 'too far from the store' };
  /* by hand against it from all sides */
  p.alone(); for (let h = 1; h <= 16; h++) { const [u, v] = G.HEAD[h - 1]; const c = G.stand(p.w, L, x.at - Math.round((u * 3) / 1024) - WIDE * Math.round((v * 3) / 1024)); p.put(['life', { do: 'move', who: p.a, land: L, at: c }]); p.give('world/walk', h); for (let t = 0; t < 60; t++) { p.run(1); const b = inside(p); if (b) return { bad: `by hand: ${b}` }; } p.give('world/walk', 0).run(1); }
  if (p.go(x.at) < 0 || p.at(p.a) !== x.door) return { bad: 'a walk to the house does not end at the door' };
  /* a night in it, watched on even seeds: all three beds taken, up again before the door */
  const q = lived(seed).met(); q.put(['life', { do: 'join', name: 'Reed', born: -400, look: 9, trait: 'hardy', land: L, at: q.store().at, town: T(q) }]); q.w.things[q.store().id].holds.food = 9; if (seed % 2 === 0) q.watch(); let slept = 0;
  while (q.w.t < DAY + HOUR) { q.run(seed % 2 ? HOUR : 20); const b = inside(q) ?? (G.peopleOf(q.w).some((z) => !G.openAt(q.w, L, q.at(z.id))) ? 'on shut ground' : null); if (b) return { bad: b }; const l = G.peopleOf(q.w).filter((z) => z.plan?.steps[0]?.do === 'sleep' && z.plan.steps[0].at === x.id); slept = Math.max(slept, l.length); if (l.some((z) => q.at(z.id) !== x.door)) return { bad: 'somebody sleeps in it from elsewhere' }; }
  return slept === 3 ? { off: x.at - s.places.home + 3 * WIDE } : { bad: `${slept} slept in it` };
};
/** Nobody finds a house when it is begun, nor when it is begun again; a survey from before it named a place for one; walls set where people stand. */
const houses = (seed) => {
  const d = { town: 'Newholt', names: ['Finch', 'Moss'], who: 1, trait: 'charismatic' }; const p = new Play(seed); const { a, b } = p; const made = () => G.thingsOf(p.w, L).filter((x) => /^(life|homes|hands|night)\//.test(x.kind)).length + Object.values(p.w.people).filter((q) => G.loads(q.load) || q.hand || q.belt || q.back).length; if (made()) return { bad: 'something is made when it is begun' }; for (const i of [a, b]) p.put(['life', { do: 'die', who: i, how: { key: 'life/lay-out' } }]);
  p.give('life/begin-again', d, 'u0').run(1); if (made() || G.peopleOf(p.w).length !== 2) return { bad: 'begun again with something' };
  const { house: _, ...old } = surveyFor(seed); void _; const q = lived(seed, {}, { survey: old }); const y = houseOf(q); const wrong = y.shut ? walls(q, y, false) : null; if (wrong) return { bad: `an older survey: ${wrong}` };
  const r = lived(seed).met(); const c = r.near(r.at(r.a), (i) => G.apart2(i, r.at(r.a)) > 64 && [-2, -1, 0, 1, 2].every((u) => [-2, -1, 0, 1, 2].every((v) => G.gridOf(r.w, L).ground[i + u + v * WIDE] === '.' && G.openAt(r.w, L, i + u + v * WIDE)))); if (c === null) return { bad: 'no such spot' };
  const go = (to) => ({ do: 'plan', who: r.b, plan: { from: 'hands', why: { key: 'hands/tap' }, steps: [{ do: 'go', to }], gone: 0, start: c } }); r.put(['life', { do: 'move', who: r.a, land: L, at: c }], ['life', { do: 'move', who: r.b, land: L, at: c }], ['hands', go(r.store().at)], ['homes', { do: 'thing', kind: 'homes/house', land: L, at: c, more: { town: T(r), beds: 3, shut: [c, c + 1, c - 1, c + WIDE, c - WIDE], door: c + WIDE - 1 } }]);
  if (inside(r) || r.at(r.a) !== c + WIDE - 1) return { bad: 'walls set round somebody' }; for (let t = 0; t < 400; t++) { r.run(1); if (inside(r)) return { bad: inside(r) }; } return r.sums().length ? { bad: 'loads lost' } : { walls: y.shut ? 1 : 0 };
};
/** Written by the game before the house had walls: it opens, nothing is lost, and people live on in it. */
const older = () => {
  const { save, slot, copy } = JSON.parse(readFileSync(new URL('old/save-1.json', import.meta.url), 'utf8')); const slots = [null, null, null]; slots[slot] = copy; const o = G.open(JSON.stringify(save), slots, G.parts); if (!o.ok || o.lost || o.world.t !== save.t) return { bad: `does not open whole: ${JSON.stringify([o.ok, o.why, o.lost])}` };
  const w = o.world; const s = Object.fromEntries(o.texts.filter(([n]) => /-\d$/.test(n)).map(([n, t]) => [n.at(-1), t])); const again = G.open(JSON.stringify(o.save), [0, 1, 2].map((k) => s[k] ?? slots[k]), G.parts); if (!again.ok || G.worldText(again.world) !== G.worldText(w)) return { bad: 'opens differently the second time' };
  G.live(w, [{ t: w.t, by: 'u0', k: 'world/away', d: 5 * 24 }], w.t + DAY, G.parts); const l = G.peopleOf(w); return l.length === 2 && l.every((q) => !q.hunger && q.health === 10 && G.openAt(w, L, G.placeOf(w, q))) ? {} : { bad: 'they do not get on' };
};
/** Two looks out of four, and never the same two times: the first of a valley, and of those who come again. */
const looks = (seed) => { const p = new Play(seed); const l = [p.a, p.b].map((i) => p.p(i).look); return l[0] === l[1] || l.some((x) => !(x >= 0 && x < 4)) ? { bad: `looks ${l}` } : { pair: l.join('') }; };
const games = (seed) => { const a = new Play(seed).run(DAY); const b = new Play(seed).run(DAY); if (G.checksum(a.w) !== G.checksum(b.w)) return { bad: 'one seed, two worlds' }; const c = new Play(seed + 1); return G.run(surveyFor(seed).ground) === G.run(surveyFor(seed + 1).ground) || c.w.seed === a.w.seed ? { bad: 'two seeds, one valley' } : {}; };

/** A town of ten, a leader among them, somewhere to lie by the store, and a spot out of sight of any light. */
const town = (seed) => { const p = lived(seed).met(); p.watch(); const S = p.store(); for (let i = 0; i < 8; i++) p.put(['life', { do: 'join', name: `Reed ${i}`, born: -400, look: i, trait: 'hardy', land: L, at: S.at, town: T(p) }]); p.put(['life', { do: 'goods', at: S.id, what: 'food', n: 40 }], ['life', { do: 'goods', at: S.id, what: 'wood', n: 20 }]); const l = G.peopleOf(p.w).map((q) => q.id); p.give('lead/yes', { who: l[0] }, 'u0').run(1); const at = p.near(S.at, (c) => G.openAt(p.w, L, c) && G.sideOf(p.w, L, c) === G.sideOf(p.w, L, S.at) && G.apart2(c, S.at) >= 100 && G.apart2(c, S.at) <= 240); return { p, S, l, at }; };
const falls = (p, id, at) => p.put(['life', { do: 'move', who: id, land: L, at }], ['life', { do: 'hurt', who: id, n: 20, how: { key: 'life/starved' } }]);
/** Everybody but one stands in a squad and was told to hold, and that one falls at 20: somebody comes out of the ranks, carries them and goes back. By day whoever is steered and up keeps the others. */
const ranks = (seed) => {
  { const { p, S, l, at } = town(seed); const v = l.at(-1); const [, me] = l; p.be(me); p.to(9); const who = l.filter((i) => i !== v && i !== me && i !== l[0]); p.put(['lead', { do: 'muster', leader: l[0], who, order: { do: 'follow' } }]); const id = p.p(l[0]).squad; p.give('lead/order', { squad: id, do: 'hold', at: G.stand(p.w, L, S.at + 6), night: 1 }).run(1); p.to(20); const size = p.w.squads[id]?.who.length; if (size !== who.length + 1) return { bad: `${size} in the ranks at 20` };
    falls(p, v, at); let by = null; for (let i = 0; i < 6 * HOUR && p.p(v)?.down !== null && !warm(p, v); i += 20) { p.run(20); by ??= G.peopleOf(p.w).find((q) => q.plan?.slot === `life/carry-${v}`)?.id ?? null; } if (!by || !who.concat(l[0]).includes(by)) return { bad: `nobody of the ranks comes: ${by}` }; if (!warm(p, v)) return { bad: 'left lying' }; p.run(HOUR); if (p.w.squads[id] && (p.p(by).squad !== id || G.apart2(p.at(by), p.w.squads[id].trail[0]) > 100)) return { bad: 'whoever carried does not come back' }; if (!p.w.squads[id]) return { bad: 'the squad is gone' }; }
  { const { p, l, at } = town(seed); const [me, , v] = l; p.be(me); p.to(9); const who = l.filter((i) => i !== v && i !== me); p.put(['lead', { do: 'muster', leader: me, who, order: { do: 'follow' } }]); p.run(1); falls(p, v, at); for (let i = 0; i < 2 * HOUR; i += 20) { p.run(20); if (G.peopleOf(p.w).some((q) => q.plan?.slot === `life/carry-${v}`)) return { bad: 'taken from beside whoever leads them by hand, by day' }; } p.to(20); p.run(2 * HOUR); return p.p(v) && warm(p, v) ? {} : { bad: 'nor by night' }; }
};
/** What somebody carried as they fell is their town's, and comes home. */
const loads = (seed) => { const { p, l, at } = town(seed); p.to(8); p.be(l[0]); p.set(l[5], { load: {} }).put(['life', { do: 'goods', at: l[5], what: 'meat', n: 2 }]); falls(p, l[5], at); const h = G.thingsOf(p.w, L, 'hands/heap').find((x) => x.holds.meat); if (h?.town !== T(p)) return { bad: `it belongs to ${h?.town}` }; for (let i = 0; i < 48; i++) { p.run(HOUR); if (!p.w.things[h.id]?.holds?.meat) return p.sums().length ? { bad: `loads lost: ${p.sums()}` } : {}; } return { bad: 'it lies there after two days' }; };

/** Somebody down beside a house, a store and a fire that is out: to the bed, before its door. Without a house beside a fire, and the button says so. Nobody lies in it. */
const beds = (seed) => {
  for (const house of [true, false]) { const p = lived(seed).met(); p.alone(); p.to(9); const S = p.store(); if (!house) for (const x of G.thingsOf(p.w, L)) if (x.beds) p.put(['homes', { do: 'gone', id: x.id }]); const at = p.near(S.at, (c) => G.openAt(p.w, L, c) && G.apart2(c, S.at) >= 100 && G.apart2(c, S.at) <= 240); if (!house) { for (const x of G.thingsOf(p.w, L, 'hands/fire')) p.put(['hands', { do: 'gone', id: x.id }]); p.put(['hands', { do: 'thing', kind: 'hands/fire', land: L, at: p.near(S.at, (c) => G.openAt(p.w, L, c) && G.apart2(c, S.at) >= 8), more: { town: T(p), light: { r: 7, to: p.w.t + DAY } } }]); }
    falls(p, p.b, at); p.put(['life', { do: 'move', who: p.a, land: L, at }]); const o = p.offers().find((x) => x.act.kind === 'life/carry'); if (o?.say.key !== (house ? 'life/carry' : 'life/carry-fire') || o.whyNot) return { bad: `${house ? 'a bed' : 'a fire'}: ${o?.say.key} ${o?.whyNot?.key}` }; p.press(o); const c = p.at(p.b); const things = G.thingsOf(p.w, L); if (things.some((x) => (x.kind === 'hands/fire' || x.kind === 'life/store') && x.at === c)) return { bad: 'they lie in the fire or on the store' };
    if (house ? !things.some((x) => x.beds && G.stand(p.w, L, x.at) === c) : !warm(p, p.b)) return { bad: `not at ${house ? 'a bed' : 'a fire'}` }; }
  return {};
};
/** The meals that are said to be eaten at dawn are the ones that are: five mornings, a hardy one among them, near. */
const count = (seed) => {
  const p = lived(seed).met(); const S = p.store(); p.watch(); for (let d = 0; d < 5; d++) { p.to(5); p.run(HOUR - 5); S.holds; p.put(['life', { do: 'goods', at: p.store().id, what: 'food', n: 30 }]); if (d === 2) p.set(p.b, { hunger: 1 }); if (d === 3) p.set(p.b, { toil: 12_000 }); const said = G.larderOf(p.w, T(p)); const had = food(p); p.run(12); const gone = (had - food(p)) / 2; if (said.day !== gone) return { bad: `day ${d}: said ${said.day}, eaten ${gone}` }; } return {};
};

const t = (l) => `middle ${sec(middle(l.filter((x) => x.ticks).map((x) => x.ticks)))} s, worst ${sec(Math.max(...l.map((x) => x.ticks ?? 0)))} s`;
await rows(import.meta.url, [
  ['the start from either side', 200, start, (l) => `Beside each other: ${t(l)}`],
  ['the house: walls, door, what is before it, nobody cut off or walled in', 200, house, (l) => `Right above the store in ${l.filter((x) => x.off === 0).length}`],
  ['nothing at the start; a house by an older survey, round somebody', 40, houses, (l) => `By an older survey with walls in ${l.filter((x) => x.walls).length}`], ['a save from before the house had walls', 1, older],
  ['two people who look different', 200, looks, (l) => `${new Set(l.map((x) => x.pair)).size} pairs, the rarest in ${Math.min(...Object.values(Object.groupBy(l, (x) => x.pair)).map((x) => x.length))}`],
  ['the two left alone, 10 days, near', 100, (s) => alone(s, true), (l) => `Portions in the emptier hands on the last evening: ${Math.min(...l.map((x) => x.food ?? 9))}`],
  ['the two left alone, 10 days, far', 100, (s) => alone(s, false), (l) => `Portions in the emptier hands on the last evening: ${Math.min(...l.map((x) => x.food ?? 9))}`],
  ['the other one by name, red only when it is late, and who went without', 20, told], ['food over the river, in the arms, on a trip', 20, afar], ['whoever is gone leaves no work begun', 10, begun],
  ['one missed day after another, hardy', 10, missed('hardy'), (l) => `Down at dawn ${l[0].down}, dead at ${l[0].dead}`],
  ['one missed day after another, charismatic', 10, missed('charismatic'), (l) => `Down at dawn ${l[0].down}, dead at ${l[0].dead}`],
  ['one missed day after another, adventurous', 10, missed('adventurous'), (l) => `Down at dawn ${l[0].down}, dead at ${l[0].dead}`],
  ['five hungry days, then plenty of food', 10, plenty('food')], ['five hungry days, then plenty of cooked meat', 10, plenty('roast')],
  ...['food', 'roast'].flatMap((g) => [true, false].map((n) => [`ten hours at the shaft, ${g}, ${n ? 'near' : 'far'}`, 8, puller(n, g)])),
  ...[12, 20, 1, 4].map((h) => [`down 20 cells from home at ${h}`, 100, lost(h), (l) => `By a bed or a fire after: ${t(l)}`]),
  ['to a bed, or to a fire', 40, beds], ['meals said and meals eaten', 40, count], ['somebody falls beside a squad', 20, ranks], ['what was in their arms as they fell', 20, loads],
  ['closed for a month, nothing to eat, both down', 10, closed], ['one left', 20, left], ['nobody left, and two come again', 20, again], ['a bite for somebody who lies far off', 20, bite], ['two new games', 10, games],
]);

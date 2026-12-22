// The rules of `hands`: every offer sent as the button sends it, loads and spill, squads led by hand, crowding, and what a hunt is worth.
// `node scripts/game/hands.check.mjs [part of a row's name]`, after a build.
import { DAY, G, HOUR, L, Play, WIDE, food, heap, middle, rows, surveyFor } from './play.mjs';

const thing = (kind, at, more = {}) => ['hands', { do: 'thing', kind, land: L, at, more }]; const gear = (who, set) => ['hands', { do: 'person', who, set }]; const load = (at, what, n) => ['hands', { do: 'goods', at, what, n }];
const letter = (p, c) => G.gridOf(p.w, L).ground[c]; const count = (p, kind) => G.thingsOf(p.w, L, kind).length; const all = (p, good) => Object.values(p.w.things).reduce((n, x) => n + (x.holds?.[good] ?? 0), 0) + Object.values(p.w.people).reduce((n, q) => n + (q.load[good] ?? 0), 0);

/* ---- every button ---- */
/** Where somebody is put, and what is there. */
const SCENES = {
  wood: (p, s) => { const c = p.near(s.home, (i) => letter(p, i) === 'w' && G.apart2(i, s.home) > 100 && G.apart2(i, s.camp) > 100); p.put(['life', { do: 'move', who: p.a, land: L, at: c }], gear(p.a, { hand: 'spear' })); },
  store: (p) => { p.put(load(p.store().id, 'wood', 9), load(p.store().id, 'meat', 2), load(p.a, 'wood', 1), load(p.a, 'food', 1), gear(p.a, { hand: 'torch' })); },
  open: (p, s) => { const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }], heap({ wood: 20, hide: 3, food: 2 }, c + 1), load(p.a, 'wood', 1), thing('hands/lying', c, { n: { what: 'spear' } }), gear(p.a, { hand: 'sack' })); },
  bare: (p, s) => { const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }]); },
  cart: (p, s) => { const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }], thing('hands/cart', c, { town: 't2', room: 8, pull: 1, puller: null, holds: { wood: 3 } }), thing('hands/fire', c + 2, { town: 't2', light: { r: 7, to: p.w.t + 300 } }), load(p.a, 'wood', 2)); },
  shaft: (p, s) => { SCENES.cart(p, s); p.press('hands/hitch'); },
  dark: (p, s) => { p.to(20); const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }], thing('hands/fire', c + 1, { town: 't2', light: { r: 7, to: -1 } })); },
  'dark and far off': (p, s) => { p.to(20); p.put(['life', { do: 'move', who: p.a, land: L, at: clear(p, s) }], load(p.a, 'wood', 1)); },
  gap: (p, s) => { const { gap } = surveyFor(p.w.seed); p.put(['life', { do: 'move', who: p.a, land: L, at: G.stand(p.w, L, gap.cells[gap.cells.length >> 1]) }]); },
  fallen: (p, s) => { const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }], ['life', { do: 'move', who: p.b, land: L, at: c + 1 }], ['life', { do: 'hurt', who: p.b, n: 9, how: { key: 'life/lay-out' } }]); },
};
const clear = (p, s) => p.near(s.home, (i) => G.apart2(i, s.home) > 144 && G.apart2(i, s.camp) > 144 && [-2, -1, 0, 1, 2].every((d) => [0, WIDE, -WIDE].every((e) => letter(p, i + d + e) === '.' && G.openAt(p.w, L, i + d + e, 'cart'))));
/** What must have come of each. `o` is the offer, `was` the world before. */
const CAME = {
  'hands/fell': (p, o, was) => p.w.lands[L].felled.length === was.lands[L].felled.length + 1 && count(p, 'hands/heap') > 0,
  'hands/forage': (p) => p.p(p.a).load.food >= 1, 'hands/fire': (p, o, was) => G.thingsOf(p.w, L, 'hands/fire').some((x) => !was.things[x.id] && x.light.to > p.w.t && x.n.by === 7),
  'hands/relight': (p, o, was) => p.w.things[o.act.on].light.to === was.things[o.act.on].light.to + 2400, 'hands/clear': (p) => count(p, 'hands/path') === 1,
  'hands/spear': (p) => p.p(p.a).hand === 'spear', 'hands/hunt': (p) => all(p, 'meat') === 2 && all(p, 'hide') === 1 && p.p(p.a).load.meat === 2, 'hands/sack': (p) => p.p(p.a).hand === 'sack', 'hands/pack': (p, o, was) => p.p(p.a).back === 'pack' && all(p, 'hide') === 1 && !!was,
  'hands/build-cart': (p, o, was) => G.thingsOf(p.w, L, 'hands/cart').some((x) => !was.things[x.id] && x.town === 't2'), 'hands/hitch': (p, o) => p.p(p.a).pulls === o.act.on && p.at(p.a) === p.w.things[o.act.on].at, 'hands/unhitch': (p, o) => !p.p(p.a).pulls && !p.w.things[o.act.on].puller,
  'hands/lift': (p, o, was) => { const { at, what, n } = o.give.d; return (was.things[at].holds[what] ?? 0) - (p.w.things[at]?.holds?.[what] ?? 0) === n; },
  'hands/put': (p, o, was) => { const { at, what, n } = o.give.d; return at ? (p.w.things[at].holds[what] ?? 0) - (was.things[at].holds?.[what] ?? 0) === n : (p.p(p.a).load[what] ?? 0) === was.people[p.a].load[what] - n && G.thingsOf(p.w, L, 'hands/heap').some((x) => x.at === o.act.on && !x.town && (x.holds[what] ?? 0) >= n); },
  'hands/rest': (p, o) => p.p(p.a).plan?.steps[0].do === 'sleep' && p.p(p.a).plan.steps[0].at === o.give.d.at, 'hands/take-up': (p, o, was) => p.p(p.a).hand === was.things[o.act.on].n.what && !p.w.things[o.act.on],
  'life/carry': (p) => G.apart2(p.at(p.b), p.at(p.a)) === 0 && p.at(p.b) !== undefined && p.p(p.a).rep === 1 && G.thingsOf(p.w, L).some((x) => (x.beds || x.light) && G.apart2(x.at, p.at(p.b)) <= 11),
};
const buttons = (seed) => {
  const s = surveyFor(seed).places; const seen = new Set(); let n = 0;
  for (const [name, lay] of Object.entries(SCENES)) {
    const p = new Play(seed).alone(); if (name === 'gap' && surveyFor(seed).gap.kind === 'shallows') continue; lay(p, s); const list = p.offers(); const from = G.worldText(p.w);
    for (const [i, o] of list.entries()) {
      if (o.whyNot) { seen.add(o.whyNot.key); continue; } p.w = G.worldFrom(from); p.log = []; p.bag = { parts: G.parts, refused: [], flow: {} }; const was = structuredClone(p.w); const other = JSON.stringify([p.p(p.b).load, p.p(p.b).hand, p.p(p.b).plan]); const label = `${name}: ${o.act.kind} ${o.give ? JSON.stringify(o.give.d) : ''}`;
      if (o.give) p.give(o.give.k, o.give.d); else p.give('world/act', o.act); p.run(1); if (o.act.kind === 'hands/rest') p.run(1); else for (let k = 0; k < 14_400 && p.me?.plan; k++) p.run(1);
      if (!CAME[o.act.kind]) return { bad: `${label}: nobody has said what comes of it` }; if (!CAME[o.act.kind](p, o, was)) return { bad: `${label} does nothing, or something else` }; if (p.bag.refused.length) return { bad: `${label}: ${p.bag.refused[0].why}` };
      if (o.act.kind !== 'life/carry' && other !== JSON.stringify([p.p(p.b).load, p.p(p.b).hand, p.p(p.b).plan])) return { bad: `${label} changed the other` }; seen.add(o.act.kind); n++; void i;
    }
  }
  const missing = Object.keys(CAME).filter((k) => !seen.has(k) && !(k === 'hands/clear' && surveyFor(seed).gap.kind === 'shallows')); return missing.length ? { bad: `never offered: ${missing}` } : { n };
};
/** What does not make sense changes nothing: from afar, twice, for somebody else, or no words at all. */
const nonsense = (seed) => {
  const p = new Play(seed).alone(); const s = surveyFor(seed).places; SCENES.open(p, s); const far = p.store().id; const plain = G.worldText(p.w); const near = G.thingsOf(p.w, L, 'hands/heap')[0].id;
  const l = [['hands/lift', { at: far, what: 'food', n: 1 }], ['hands/lift', { at: near, what: 'iron', n: 1 }], ['hands/lift', { at: near, what: 'wood', n: -1 }], ['hands/lift', { at: near, what: 'wood', n: 0.5 }], ['hands/put', { at: far, what: 'wood', n: 1 }], ['hands/put', { at: null, what: 'wood', n: '1' }], ['hands/hitch', { at: near }], ['hands/hitch', { at: 'constructor' }], ['hands/unhitch', {}],
    ['hands/rest', { at: null }], ['hands/take-up', { at: far }], ['hands/lift', null], ['hands/put', 7], ['hands/lay', p.a], ['hands/lay', { a: 1 }], ['hands/nothing', {}], ['life/begin', null], ['life/begin-again', { town: 1 }], ['world/act', { kind: 'hands/cart', on: 1, need: 0 }], ['world/act', { kind: 'hands/build-cart', on: 5, need: 1 }]];
  for (const [k, d] of l) { p.w = G.worldFrom(plain); const q = G.worldFrom(plain); p.log = []; p.give(k, d).run(1); G.live(q, [], q.t + 1, G.parts); if (G.worldText(p.w) !== G.worldText(q)) return { bad: `${k} ${JSON.stringify(d)}` }; } return { n: l.length };
};

/* ---- carrying ---- */
const spill = (seed) => {
  const p = new Play(seed).alone(); const s = surveyFor(seed).places; const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }]); const me = p.a; const has = () => ({ ...p.p(me).load }); const got = [];
  const fill = (set, g) => { p.w.people[me].load = {}; p.w.people[me].pulls = null; p.put(gear(me, { hand: null, back: null }), gear(me, set)); for (const k in g) p.put(load(me, k, g[k])); return ['wood', 'food', 'meat', 'hide'].map((k) => all(p, k)).join(); }; const now = () => ['wood', 'food', 'meat', 'hide'].map((k) => all(p, k)).join();
  let was = fill({ hand: 'sack' }, { wood: 1, food: 1, meat: 1 }); p.put(['hands', { do: 'ask', k: 'hands/lay', d: me }], ['night', { do: 'person', who: me, set: { hand: 'torch' } }]); got.push(['a sack, then a torch', was === now() && !has().wood && has().food === 1 && has().meat === 1 && count(p, 'hands/lying') === 1]);
  was = fill({ back: 'pack' }, { wood: 2, food: 1, hide: 1 }); p.put(['night', { do: 'person', who: me, set: { hand: 'torch' } }]); got.push(['a backpack, then a torch', was === now() && G.loads(has()) === 4]);
  const cart = (holds) => { const id = `x${p.w.next}`; p.put(thing('hands/cart', c, { town: 't2', room: 8, pull: 1, puller: null, holds })); return id; };
  was = fill({ hand: 'sack' }, { wood: 2, food: 1 }); let id = cart({}); was = now(); p.press('hands/hitch', (o) => o.act.on === id); got.push(['a sack, then the shaft', was === now() && !G.loads(has()) && p.w.things[id].holds.food === 1 && p.w.things[id].holds.wood === 2]); p.press('hands/unhitch');
  fill({ hand: 'sack' }, { wood: 2, meat: 1 }); p.w.things[id].holds = { wood: 7 }; was = now(); p.press('hands/hitch', (o) => o.act.on === id); got.push(['a sack, then the shaft of a cart with room for one', was === now() && p.w.things[id].holds.meat === 1 && p.w.things[id].holds.wood === 7]); p.press('hands/unhitch');
  fill({ back: 'pack' }, { wood: 4 }); p.w.things[id].holds = { wood: 8 }; was = now(); p.press('hands/hitch', (o) => o.act.on === id); got.push(['a backpack and a full cart', was === now() && has().wood === 4 && p.w.things[id].holds.wood === 8]); p.put(['night', { do: 'person', who: me, set: { hand: 'torch' } }]); got.push(['and a torch on it', was === now() && has().wood === 4]);
  const bad = got.filter((x) => !x[1]); return bad.length ? { bad: bad.map((x) => x[0]).join(', ') } : { n: got.length };
};
/** A cart by one and by three, with the wood on the ground; and what is there without enough of it. */
const cart = (seed) => {
  const time = (many, wood) => { const p = new Play(seed); const c = clear(p, surveyFor(seed).places); p.alone(); for (let i = 1; i < many; i++) p.put(['life', { do: 'join', name: 'Reed', born: -400, look: i, trait: 'hardy', land: L, at: c, town: 't2' }]); const l = [p.a, ...G.peopleOf(p.w).slice(2).map((q) => q.id)]; const act = { kind: 'hands/build-cart', on: c, need: 3200, trade: 'builder' };
    p.put(['life', { do: 'move', who: p.a, land: L, at: c }], load(p.a, 'wood', 1), heap({ wood: wood - 1 }, c + 1)); p.press(p.offer('hands/build-cart') ?? { act }, undefined, 0); for (const i of l.slice(1)) p.put(['life', { do: 'plan', who: i, plan: { from: 'hands', why: { key: 'hands/build-cart' }, steps: [{ do: 'act', act }], gone: 0, start: c } }]);
    const from = p.w.t; while (!count(p, 'hands/cart') && p.w.t - from < 4000) p.run(1); return [p.w.t - from, count(p, 'hands/cart'), all(p, 'wood') - 4 + (count(p, 'hands/cart') ? 16 : 0) === wood, p.w.done[`${L}|hands/build-cart|${c}`]]; };
  const [one, , ok1] = time(1, 16); const [three, , ok3] = time(3, 16); const short = time(3, 15); if (!ok1 || !ok3 || !short[2]) return { bad: `the wood does not add up: ${ok1} ${ok3} ${short[2]}` }; if (Math.abs(one - 3200) > 32 || one / three < 2.9) return { bad: `${one} and ${three} ticks` }; return short[1] ? { bad: 'a cart from 15 wood' } : { one, three };
};

/* ---- led by hand ---- */
const squad = (seed) => {
  const p = new Play(seed).met(); p.be(p.a).put(['lead', { do: 'muster', leader: p.a, who: [p.b] }]); if (!p.p(p.b).squad) return { bad: 'no squad' }; p.run(200); // time to step into line: whoever joins while the leader walks off only catches up when they slow down
  let behind = 0; let worst = 0; let slow = 0; let head = 1;
  for (let t = 0; t < 6000; t++) {
    if (t % 40 === 0) { head = 1 + G.pickOf(seed, 'thumb', 'turn', t, 16); p.give('world/walk', head); } p.run(1); const c = p.at(p.b); if (!G.openAt(p.w, L, c)) return { bad: 'on shut ground' };
    behind = G.apart2(c, p.at(p.a)) > 9 ? behind + 1 : 0; worst = Math.max(worst, behind); slow = Math.max(slow, G.apart2(c, p.at(p.a)));
  }
  if (worst > 100) return { bad: `${worst / 20} s more than 3 cells behind` }; const b = p.b; p.be(b); if (p.me?.id !== b) return { bad: 'cannot be controlled' }; p.give('world/walk', head).run(60).give('world/walk', 0).run(1).be(p.a); p.run(300);
  return p.me?.id === p.a && p.p(b).squad && G.apart2(p.at(b), p.at(p.a)) <= 9 ? { worst } : { bad: 'does not come back to their place' };
};

/* ---- by themselves ---- */
/** Thirty people and one tree after another: how many stand at one, and whether the town gets on. */
const crowd = (seed) => {
  const p = new Play(seed).met(); const at = p.at(p.a); for (let i = 0; i < 28; i++) p.put(['life', { do: 'join', name: 'Reed', born: -400, look: i, trait: 'hardy', land: L, at, town: 't2' }]); p.put(load(p.store().id, 'food', seed % 4 < 2 ? 60 : 200)); if (seed % 2) p.watch(); let tree = 0; let bush = 0;
  for (let h = 0; h < 5 * 24 + 90; h++) { p.run(h < 90 ? 20 : HOUR); const m = new Map(); for (const q of G.peopleOf(p.w)) for (const s of q.plan?.steps ?? []) if (s.do === 'act') { const k = `${s.act.kind}${s.act.on}`; m.set(k, (m.get(k) ?? 0) + 1); break; } for (const [k, n] of m) if (k.startsWith('hands/fell')) tree = Math.max(tree, n); else if (k.startsWith('hands/forage')) bush = Math.max(bush, n); }
  const l = G.peopleOf(p.w); if (tree > 3 || bush > 3) return { bad: `${tree} at one tree, ${bush} at one bush` }; if (l.length !== 30 || l.some((q) => q.hunger || q.health < 10)) return { bad: 'somebody is hungry or hurt' }; return p.sums().length ? { bad: `loads lost: ${p.sums()}` } : { tree, bush, meals: Math.floor(food(p) / 2) };
};
/** Whoever is left over the river goes home by the shallows; a cart with something in it is fetched; the pile is emptied. */
const home = (seed) => {
  const s = surveyFor(seed); const p = new Play(seed).met(); p.put(['life', { do: 'move', who: p.b, land: L, at: s.places.over }], load(p.b, 'wood', 2)); p.watch().run(HOUR * 2); const side = (i) => G.sideOf(p.w, L, p.at(i)); if (side(p.b) !== 'h') return { bad: 'still over the river' }; if (all(p, 'wood') < 2) return { bad: 'the load is gone' };
  const at = p.near(s.places.home, (i) => G.apart2(i, s.places.home) > 49 && G.openAt(p.w, L, i, 'cart') && G.reach(p.w, L, i, s.places.home, 'cart')); const id = `x${p.w.next}`; p.put(thing('hands/cart', at, { town: 't2', room: 8, pull: 1, puller: null, holds: { stone: 5 } })); p.to(6).run(12 * HOUR);
  if (p.store().holds.stone !== 5 || p.w.things[id].puller) return { bad: `the cart stands where it was: ${JSON.stringify(p.w.things[id].holds)}` }; return G.sideOf(p.w, L, s.places.camp) === 'h' && G.thingsOf(p.w, L, 'life/store').length !== 1 ? { bad: 'the pile is still there' } : {};
};
const rest = (seed) => {
  const p = new Play(seed).alone(); const s = surveyFor(seed).places; const house = G.thingsOf(p.w, L, 'homes/house')[0]; const got = []; const c = clear(p, s);
  for (const [at, on, hunger, want] of [[house.at, house.id, 0, 7], [c, 'fire', 0, 6], [c, null, 0, 5], [house.at, house.id, 1, 5]]) { p.to(20); if (on === 'fire') p.put(thing('hands/fire', c + 1, { town: 't2', light: { r: 7, to: p.w.t + 11 * HOUR } })); p.set(p.a, { health: 5, hunger, ate: G.dayOf(p.w.t) }).put(['life', { do: 'move', who: p.a, land: L, at }]); if (!p.press('hands/rest', undefined, 0)) return { bad: 'nowhere to lie down' }; p.to(6).run(1); got.push([p.p(p.a).health, want]); p.w.people[p.a].ate = G.dayOf(p.w.t); for (const x of G.thingsOf(p.w, L, 'hands/fire')) if (on === 'fire' && x.at === c + 1) x.light.to = 0; }
  return got.every(([a, b]) => a === b) ? {} : { bad: `health and what it should be: ${got.join('; ')}` };
};
/** The way through the belt: a cart gets from the camp to the store, and three clear it three times as fast. */
const path = (seed) => { const s = surveyFor(seed); if (s.gap.kind === 'shallows') return { n: 0 }; const p = new Play(seed).alone(); SCENES.gap(p, s.places); const t = p.w.t; if (!p.press('hands/clear')) return { bad: 'not offered' }; if (!G.reach(p.w, L, s.places.camp, s.places.home, 'cart')) return { bad: 'a cart does not get home' }; return p.offer('hands/clear') ? { bad: 'offered again' } : { n: 1, ticks: p.w.t - t }; };

/* ---- what a hunt is worth ---- */
/** One person from 7 to 19 on twelve days, out and back with the arms full, half-done work going on the next day: meals in the store for each hour of it. */
const worth = (seed) => {
  const { home, camp } = surveyFor(seed).places; const HARE = ['food', 'meat', 'hide'];
  const days = (kind, back, was = false) => {
    const p = new Play(seed).alone(); const me = p.a; p.put(gear(me, { hand: 'spear', back })).set(me, { ate: 1e6 }).set(p.b, { ate: 1e6 }); for (const x of Object.values(p.w.things)) if (x.holds) x.holds = {}; const at = p.store().at; const wood = p.near(at, (i) => letter(p, i) === 'w' && G.apart2(i, home) < G.apart2(i, camp));
    const hands = G.parts.find((q) => q.name === 'hands'); const real = hands.done; const lies = () => G.thingsOf(p.w, L, 'hands/heap').some((x) => G.loads(x.holds ?? {})); const room = () => G.fills(p.p(me).load) < G.bears(p.w, p.p(me));
    if (was) hands.done = (w, q, act) => (act.kind !== 'hands/hunt' ? real(w, q, act) : [{ do: 'goods', at: q.id, what: 'food', n: Math.min(3, G.bears(w, q)) }, { do: 'thing', kind: 'hands/heap', land: L, at: G.placeOf(w, q), more: { town: q.town, holds: { hide: 1, ...(G.bears(w, q) < 3 ? { food: 1 } : {}) } } }]); // as it was: 3 food and a hide
    const bring = () => { do { p.go(at); for (const g of HARE) p.press('hands/put', (x) => x.give.d.at && x.give.d.what === g); if (!lies()) break; p.go(wood); for (const g of HARE) p.press('hands/lift', (x) => x.give.d.what === g); } while (G.loads(p.p(me).load)); };
    for (let d = 0; d < 12; d++) { p.to(7); const end = p.w.t + 12 * HOUR; while (p.w.t < end) { p.go(wood); while (room() && !lies() && p.w.t < end) { p.press(kind, undefined, end - p.w.t); if (p.w.t >= end && p.me.plan) p.give('world/stop', 0).run(1); } if (p.w.t < end) bring(); } }
    if (G.loads(p.p(me).load) || lies()) bring(); hands.done = real; return [G.feeds(p.store().holds) / G.MEAL / 144, (p.store().holds.hide ?? 0) / 12];
  };
  return { forage: days('hands/forage', null), hunt: days('hands/hunt', null), before: days('hands/hunt', null, true), packed: days('hands/hunt', 'pack'), gathered: days('hands/forage', 'pack') };
};
const mean = (l, f) => (l.reduce((n, x) => n + f(x), 0) / l.length).toFixed(2);
const numbers = () => { const l = Object.entries(G.PARTS).filter(([, x]) => x.part.version).flatMap(([n, x]) => Object.entries(x.part.text).map(([k, t]) => [`${n}/${k}`, t])); const bad = l.find(([, t]) => /\d|\byou\b|\byour\b|founder|hero|\bdays?\b/i.test(t)); return bad ? { bad: bad.join(': ') } : { n: l.length }; };

await rows(import.meta.url, [
  ['every offer, sent as the button sends it', 40, buttons, (l) => `${l.reduce((n, x) => n + (x.n ?? 0), 0)} pressed`], ['nonsense from a button', 10, nonsense],
  ['full loads, then a torch or the shaft', 20, spill], ['a cart, by one and by three', 10, cart, (l) => `${l[0].one} and ${l[0].three} ticks`],
  ['a squad of two led by hand for 5 minutes', 50, squad, (l) => `Longest over 3 cells behind: ${(Math.max(...l.map((x) => x.worst ?? 0)) / 20).toFixed(2)} s`],
  ['thirty people, room at a tree and a bush', 12, crowd, (l) => `At most ${Math.max(...l.map((x) => x.tree ?? 0))} at a tree and ${Math.max(...l.map((x) => x.bush ?? 0))} at a bush. Fewest meals left after 5 days: ${Math.min(...l.map((x) => x.meals ?? 1e9))}`],
  ['home over the river, a cart fetched, the pile emptied', 40, home], ['a night in a house, by a fire, in the open, hungry', 10, rest], ['the belt cleared', 40, path, (l) => `${l.filter((x) => x.n).length} belts, ${middle(l.filter((x) => x.ticks).map((x) => x.ticks))} ticks for one`],
  ['days of hunting against days of berries', 10, worth, (l) => `Meals an hour: berries ${mean(l, (x) => x.forage[0])}, a hunt ${mean(l, (x) => x.hunt[0])} (as it was ${mean(l, (x) => x.before[0])}); with a backpack ${mean(l, (x) => x.gathered[0])} and ${mean(l, (x) => x.packed[0])}, a hide a day: ${mean(l, (x) => x.hunt[1])} and ${mean(l, (x) => x.packed[1])}`],
  ['the words', 1, numbers, (l) => `${l[0].n} lines`],
]);

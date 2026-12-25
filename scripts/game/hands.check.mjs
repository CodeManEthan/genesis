// The rules of `hands`: every offer sent as the button sends it, loads and spill, squads led by hand, crowding, and what a hunt is worth.
// `node scripts/game/hands.check.mjs [part of a row's name]`, after a build.
import { readFileSync } from 'node:fs';
import { DAY, G, HOUR, L, Play, WIDE, food, heap, middle, rows, surveyFor } from './play.mjs';
import { homestead } from './homestead.mjs';

/** A place that is lived in, for rows about something else than the beginning. */
const lived = (seed, how = {}) => { const p = new Play(seed); homestead(p.w, p.bag, how); return p; }; const T = (p) => Object.keys(p.w.towns)[0];

const thing = (kind, at, more = {}) => ['hands', { do: 'thing', kind, land: L, at, more }]; const gear = (who, set) => ['hands', { do: 'person', who, set }]; const load = (at, what, n) => ['hands', { do: 'goods', at, what, n }];
const letter = (p, c) => G.gridOf(p.w, L).ground[c]; const count = (p, kind) => G.thingsOf(p.w, L, kind).length; const all = (p, good) => Object.values(p.w.things).reduce((n, x) => n + (x.holds?.[good] ?? 0), 0) + Object.values(p.w.people).reduce((n, q) => n + (q.load[good] ?? 0), 0);

/* ---- every button ---- */
/** Where somebody is put, and what is there. */
const SCENES = {
  wood: (p, s) => { const c = p.near(s.home, (i) => letter(p, i) === 'w' && G.apart2(i, s.home) > 100 && G.apart2(i, s.camp) > 100); p.put(['life', { do: 'move', who: p.a, land: L, at: c }], gear(p.a, { belt: ['axe', 'spear'] })); },
  tree: (p, s) => { p.put(['life', { do: 'move', who: p.a, land: L, at: treeAt(p, s) }], gear(p.a, { belt: ['axe'] })); },
  stone: (p, s) => { p.put(['life', { do: 'move', who: p.a, land: L, at: p.near(s.home, (i) => G.offers.hands.stonesOf(p.w, L).includes(i)) }]); },
  'a fire that burns': (p, s) => { const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }], thing('hands/fire', c + 1, { town: T(p), light: { r: 7, to: p.w.t + 2400 } }), load(p.a, 'meat', 2)); },
  'a fire that is out': (p, s) => { const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }], thing('hands/fire', c + 1, { town: T(p), light: { r: 7, to: p.w.t } }), load(p.a, 'withies', 5)); },
  store: (p) => { p.put(load(p.store().id, 'wood', 9), load(p.store().id, 'meat', 2), load(p.a, 'wood', 1), load(p.a, 'food', 1), gear(p.a, { hand: 'torch', belt: ['axe'], kit: { axe: { level: 1, left: 4 } } }), ['hands', { do: 'tool', at: p.store().id, put: { what: 'spear', level: 1, left: 2 } }]); },
  open: (p, s) => { const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }], heap({ wood: 20, hide: 3, food: 2 }, c + 1), load(p.a, 'wood', 1), load(p.a, 'withies', 1), load(p.a, 'stone', 1), load(p.a, 'seed', 1), thing('hands/lying', c, { n: { what: 'spear' } }), gear(p.a, { hand: 'sack' })); },
  bare: (p, s) => { const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }]); },
  cart: (p, s) => { const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }], thing('hands/cart', c, { town: T(p), room: 24, pull: 1, puller: null, holds: { wood: 3 } }), thing('hands/fire', c + 2, { town: T(p), light: { r: 7, to: p.w.t + 300 } }), load(p.a, 'wood', 2)); },
  shaft: (p, s) => { SCENES.cart(p, s); p.press('hands/hitch'); },
  dark: (p, s) => { p.to(20); const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }], thing('hands/fire', c + 1, { town: T(p), light: { r: 7, to: -1 } })); },
  'dark, in a world from before `homes`': (p, s) => { SCENES.dark(p, s); delete p.w.rules.homes; }, // the only place where `hands` itself offers a rest
  'dark and far off': (p, s) => { p.to(20); p.put(['life', { do: 'move', who: p.a, land: L, at: clear(p, s) }], load(p.a, 'wood', 1)); },
  gap: (p, s) => { const { gap } = surveyFor(p.w.seed); p.put(['life', { do: 'move', who: p.a, land: L, at: G.stand(p.w, L, gap.cells[gap.cells.length >> 1]) }]); },
  fallen: (p, s) => { const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }], ['life', { do: 'move', who: p.b, land: L, at: c + 1 }], ['life', { do: 'hurt', who: p.b, n: 9, how: { key: 'life/lay-out' } }]); },
};
const treeAt = (p, s) => p.w.lands[L].survey.trees.find((t) => G.openAt(p.w, L, t[1]) && G.apart2(t[1], s.home) > 200 && G.apart2(t[1], s.camp) > 200 && G.sideOf(p.w, L, t[1]) === 'h' && !dampBy(p, t[1]))[1];
/** Water within four cells: whoever stands there has other things to do as well. */
const dampBy = (p, c) => { for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) if ('~:='.includes(letter(p, c + u + v * WIDE))) return true; return false; };
const no = (id) => Number(id.slice(1));
const clear = (p, s) => p.near(s.home, (i) => G.apart2(i, s.home) > 144 && G.apart2(i, s.camp) > 144 && (s.narrows === undefined || G.apart2(i, s.narrows) > 36) && !p.w.lands[L].survey.trees.some((t) => t[1] === i) && [-2, -1, 0, 1, 2].every((d) => [0, WIDE, -WIDE].every((e) => letter(p, i + d + e) === '.' && G.openAt(p.w, L, i + d + e, 'cart'))));
/** What must have come of each. `o` is the offer, `was` the world before. */
const CAME = {
  'hands/fell': (p, o, was) => p.w.lands[L].felled.length === was.lands[L].felled.length + 1 && count(p, 'hands/heap') > 0 && p.p(p.a).load.seed === 1 && p.p(p.a).kit.axe.left === 9,
  'hands/break': (p, o, was) => p.p(p.a).load.withies === Math.min(8, (was.people[p.a].load.withies ?? 0) + 4), 'hands/stone': (p, o, was) => p.p(p.a).load.stone === (was.people[p.a].load.stone ?? 0) + 1, 'hands/pickaxe': (p, o, was) => G.has(p.p(p.a), 'pickaxe') && !G.has(was.people[p.a], 'pickaxe'), 'hands/mallet': (p, o, was) => G.has(p.p(p.a), 'mallet') && !G.has(was.people[p.a], 'mallet'), 'hands/axe': (p, o, was) => G.has(p.p(p.a), 'axe') && all(p, 'stone') === 0 && !G.has(was.people[p.a], 'axe'), 'hands/cook': (p, o, was) => p.p(p.a).load.roast === was.people[p.a].load.meat && !p.p(p.a).load.meat,
  'hands/plant': (p, o) => G.thingsOf(p.w, L, 'hands/sapling').some((x) => x.at === o.act.on && x.n.day === G.dayOf(p.w.t)) && !p.p(p.a).load.seed, 'hands/fire-away': (p, o) => !p.w.things[o.act.on],
  'hands/tool-put': (p, o) => !G.has(p.p(p.a), 'axe') && p.w.things[o.act.on].tools.some((m) => m.what === 'axe' && m.left === 4), 'hands/tool-take': (p, o) => G.has(p.p(p.a), 'spear') && p.p(p.a).kit.spear.left === 2 && !p.w.things[o.act.on].tools,
  'hands/forage': (p) => p.p(p.a).load.food >= 1, 'hands/fire': (p, o, was) => G.thingsOf(p.w, L, 'hands/fire').some((x) => !was.things[x.id] && x.at === o.act.on && x.light.to > p.w.t && x.n.by === no(p.a) && !x.n.night),
  'hands/relight': (p, o, was) => Math.abs(p.w.things[o.act.on].light.to - Math.max(was.things[o.act.on].light.to, p.w.t) - 2400) < 40, 'hands/clear': (p) => count(p, 'hands/path') === 1,
  'hands/spear': (p) => G.has(p.p(p.a), 'spear'), 'hands/sack': (p) => p.p(p.a).hand === 'sack', 'hands/pack': (p, o, was) => p.p(p.a).back === 'pack' && all(p, 'hide') === 1 && !!was,
  'hands/hitch': (p, o) => p.p(p.a).pulls === o.act.on && p.at(p.a) === p.w.things[o.act.on].at, 'hands/unhitch': (p, o) => !p.p(p.a).pulls && !p.w.things[o.act.on].puller,
  'hands/lift': (p, o, was) => { const { at, what, n } = o.give.d; return (was.things[at].holds[what] ?? 0) - (p.w.things[at]?.holds?.[what] ?? 0) === n; },
  'hands/put': (p, o, was) => { const { at, what, n } = o.give.d; return at ? (p.w.things[at].holds[what] ?? 0) - (was.things[at].holds?.[what] ?? 0) === n : (p.p(p.a).load[what] ?? 0) === was.people[p.a].load[what] - n && G.thingsOf(p.w, L, 'hands/heap').some((x) => x.at === o.act.on && !x.town && (x.holds[what] ?? 0) >= n); },
  'hands/rest': (p, o) => p.p(p.a).plan?.steps[0].do === 'sleep' && p.p(p.a).plan.steps[0].at === o.give.d.at, 'hands/take-up': (p, o, was) => (G.has(p.p(p.a), was.things[o.act.on].n.what) || p.p(p.a).hand === was.things[o.act.on].n.what) && !p.w.things[o.act.on],
  'life/carry': (p) => G.apart2(p.at(p.b), p.at(p.a)) === 0 && p.at(p.b) !== undefined && p.p(p.a).rep === 1 && G.thingsOf(p.w, L).some((x) => (x.beds || x.light) && G.apart2(x.at, p.at(p.b)) <= 11),
};
/** The buttons of these two parts have to do exactly what `CAME` says. What a button of any other part does is told by that part's own check; here it has to do something, and nothing that is refused. */
const OURS = /^(hands|life)\//;
const buttons = (seed) => {
  const s = surveyFor(seed).places; const seen = new Set(); let n = 0;
  for (const [name, lay] of Object.entries(SCENES)) {
    const p = lived(seed).alone(); if (name === 'gap' && surveyFor(seed).gap.kind === 'shallows') continue; lay(p, s); const list = p.offers(); const from = G.worldText(p.w);
    for (const [i, said] of list.entries()) {
      let o = said; if (o.make === 'spot' && !o.whyNot) { p.w = G.worldFrom(from); const on = p.spot(o); if (on === null) continue; o = { ...o, give: { ...o.give, d: { ...o.give.d, at: on } }, act: { ...o.act, on } }; }
      if (o.whyNot) { seen.add(o.whyNot.key); continue; } p.w = G.worldFrom(from); p.log = []; p.bag = { parts: G.parts, refused: [], flow: {} }; const was = structuredClone(p.w); const other = JSON.stringify([p.p(p.b).load, p.p(p.b).hand, p.p(p.b).plan]); const label = `${name}: ${o.act.kind} ${o.give ? JSON.stringify(o.give.d) : ''}`;
      if (o.give) p.give(o.give.k, o.give.d); else p.give('world/act', o.act); p.run(1); if (o.act.kind === 'hands/rest') p.run(1); else for (let k = 0; k < 14_400 && p.me?.plan; k++) p.run(1);
      if (!OURS.test(o.act.kind)) { if (p.bag.refused.length) return { bad: `${label}: ${p.bag.refused[0].why}` }; const idle = G.worldFrom(from); G.live(idle, [], p.w.t, G.parts); if (G.worldText(idle) === G.worldText(p.w)) return { bad: `${label} does nothing` }; n++; continue; }
      if (!CAME[o.act.kind]) return { bad: `${label}: nobody has said what comes of it` }; if (!CAME[o.act.kind](p, o, was)) return { bad: `${label} does nothing, or something else` }; if (p.bag.refused.length) return { bad: `${label}: ${p.bag.refused[0].why}` };
      if (o.act.kind !== 'life/carry' && other !== JSON.stringify([p.p(p.b).load, p.p(p.b).hand, p.p(p.b).plan])) return { bad: `${label} changed the other` }; seen.add(o.act.kind); n++; void i;
    }
  }
  const missing = Object.keys(CAME).filter((k) => !seen.has(k) && !(k === 'hands/clear' && surveyFor(seed).gap.kind === 'shallows')); return missing.length ? { bad: `never offered: ${missing}` } : { n };
};
/** What does not make sense changes nothing: from afar, twice, for somebody else, or no words at all. */
const nonsense = (seed) => {
  const p = lived(seed).alone(); const s = surveyFor(seed).places; SCENES.open(p, s); const far = p.store().id; const plain = G.worldText(p.w); const near = G.thingsOf(p.w, L, 'hands/heap')[0].id;
  const l = [['hands/lift', { at: far, what: 'food', n: 1 }], ['hands/lift', { at: near, what: 'iron', n: 1 }], ['hands/lift', { at: near, what: 'wood', n: -1 }], ['hands/lift', { at: near, what: 'wood', n: 0.5 }], ['hands/put', { at: far, what: 'wood', n: 1 }], ['hands/put', { at: null, what: 'wood', n: '1' }], ['hands/hitch', { at: near }], ['hands/hitch', { at: 'constructor' }], ['hands/unhitch', {}],
    ['hands/rest', { at: null }], ['hands/take-up', { at: far }], ['hands/lift', null], ['hands/put', 7], ['hands/lay', p.a], ['hands/lay', { a: 1 }], ['hands/nothing', {}], ['life/begin', null], ['life/begin-again', { town: 1 }], ['world/act', { kind: 'hands/cart', on: 1, need: 0 }], ['world/act', { kind: 'hands/build-cart', on: 5, need: 1 }]];
  for (const [k, d] of l) { p.w = G.worldFrom(plain); const q = G.worldFrom(plain); p.log = []; p.give(k, d).run(1); G.live(q, [], q.t + 1, G.parts); if (G.worldText(p.w) !== G.worldText(q)) return { bad: `${k} ${JSON.stringify(d)}` }; } return { n: l.length };
};

/** A new fire: before their feet, never under them, on nothing and nobody, near enough to feed, and where the offer says. With no room anywhere: where they stand. */
const lit = (seed) => {
  const s = surveyFor(seed).places; const p = lived(seed).met(); p.be(p.a); const from = G.worldText(p.w); let n = 0; let first = 0; const spots = []; for (let i = seed; spots.length < 25 && i < 80 * 92 * 9; i += 97) { const c = i % (80 * 92); if (G.openAt(p.w, L, c) && G.reach(p.w, L, c, s.home) && !':='.includes(letter(p, c)) && !G.thingsOf(p.w, L, 'hands/fire').some((x) => G.apart2(x.at, c) <= 9)) spots.push(c); } spots.push(G.thingsOf(p.w, L, 'homes/house')[0].door);
  for (const c of spots) {
    p.w = G.worldFrom(from); p.log = []; for (const x of G.thingsOf(p.w, L, 'hands/fire')) if (G.apart2(x.at, c) <= 9) p.put(['hands', { do: 'gone', id: x.id }]); p.put(['life', { do: 'move', who: p.a, land: L, at: c }], ['life', { do: 'move', who: p.b, land: L, at: G.stand(p.w, L, c + WIDE + 1) }], ['life', { do: 'plan', who: p.b, plan: { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'wait', ticks: 9000 }], gone: 0, start: c } }]); p.w.people[p.a].load = { wood: 1 }; if (n % 2) p.put(heap({ stone: 1 }, c + WIDE - 1));
    const o = p.offer('hands/fire'); if (!o) return { bad: `not offered at ${c}` }; const to = o.act.on; const things = G.thingsOf(p.w, L).filter((x) => x.at === to || x.door === to); const down = new Set(p.w.lands[L].felled);
    if (to === c) return { bad: `under their feet at ${c}` }; if (things.length || to === p.at(p.b) || !G.openAt(p.w, L, to) || ':='.includes(letter(p, to)) || G.apart2(to, c) > 4 || G.sideOf(p.w, L, to) !== G.sideOf(p.w, L, c) || p.w.lands[L].survey.trees.some((t) => t[1] === to && !down.has(t[0]))) return { bad: `a fire at ${to} from ${c}` };
    p.press(o); const x = G.thingsOf(p.w, L, 'hands/fire').find((y) => y.at === to); if (!x || p.p(p.a).load.wood) return { bad: `no fire at ${to}` }; p.w.people[p.a].load = { wood: 1 }; if (p.here('hands/fire')) return { bad: 'another beside it' }; x.light.to = p.w.t; p.w.people[p.a].load = { wood: 1 }; if (!p.press('hands/relight') || x.light.to <= p.w.t) return { bad: 'cannot be fed from where it was lit' }; n++; if (to >= c + WIDE - 2) first++;
  }
  p.w = G.worldFrom(from); p.log = []; const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }]); p.w.people[p.a].load = { wood: 1 }; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (u || v) p.put(heap({ stone: 1 }, c + v * WIDE + u)); const o = p.offer('hands/fire'); if (o?.act.on !== c || !p.give(o.give.k, o.give.d).run(80) || !G.thingsOf(p.w, L, 'hands/fire').some((x) => x.at === c)) return { bad: 'with no room there is no fire at all' }; return { n, first };
};
/** What a button says when it cannot be pressed, and which two come first with wood in the arms. */
const says = (seed) => {
  const s = surveyFor(seed).places; const p = lived(seed).alone(); const c = clear(p, s); const from = G.worldText(p.w); const at = (lay, cell = c) => { p.w = G.worldFrom(from); p.log = []; p.put(['life', { do: 'move', who: p.a, land: L, at: cell }]); lay?.(); return p.offers(); }; const why = (l, k) => { const y = l.find((o) => o.act.kind === k)?.whyNot; return y && [y.key, y.with?.what, y.with?.n].filter((x) => x !== undefined).join(' '); };
  const tree = treeAt(p, s); const axe = gear(p.a, { belt: ['axe'] });
  const want = [[why(at(), 'hands/spear'), 'hands/needs withies 1'], [why(at(() => p.put(load(p.a, 'withies', 1), heap({ stone: 1 }, c + 1))), 'hands/axe'), 'hands/in-arms stone'], [why(at(), 'hands/fire'), 'hands/needs withies 4'], [why(at(() => p.put(heap({ wood: 5 }, c + 1))), 'hands/fire'), 'hands/in-arms wood'], [why(at(() => p.put(heap({ withies: 5, wood: 5 }, c + 1))), 'hands/fire'), 'hands/in-arms withies'], [why(at(() => p.put(heap({ hide: 1 }, c + 1))), 'hands/pack'), 'hands/needs hide 2'], [why(at(), 'hands/plant'), 'hands/needs seed 1'],
    [why(at(() => p.put(thing('hands/fire', c + 1, { town: T(p), light: { r: 7, to: 0 } }))), 'hands/relight'), 'hands/needs withies 4'], [why(at(() => p.put(load(p.a, 'wood', 1)), tree), 'hands/fell'), 'hands/needs-axe'], [why(at(() => p.put(load(p.a, 'wood', 2), axe), tree), 'hands/fell'), 'hands/full'], [why(at(() => p.put(load(p.a, 'wood', 1), axe), tree), 'hands/fell'), undefined]]; const bad = want.find(([a, b]) => a !== b); if (bad) return { bad: `says ${bad[0]} and not ${bad[1]}` };
  const top = (l) => l.filter((o) => !o.whyNot).slice(0, 2).map((o) => o.act.kind + (o.give?.d.at ? ' in' : '')); const wood = () => p.put(load(p.a, 'wood', 2)); p.w = G.worldFrom(from); const store = p.store().at; const all = { store: top(at(wood, store)), tree: top(at(() => p.put(load(p.a, 'wood', 1), gear(p.a, { belt: ['axe'] })), tree)), open: top(at(wood)) }; p.w = G.worldFrom(from);
  if (all.store[0] !== 'hands/put in' || !all.tree.includes('hands/fell') || !all.open.includes('hands/fire') || Object.values(all).flat().includes('hands/put')) return { bad: JSON.stringify(all) }; return {};
};

/** A backpack takes the place of a yoke: the button says so to whoever has one, and to nobody else. */
const swap = (seed) => {
  const s = surveyFor(seed).places; const p = lived(seed).alone(); p.put(['life', { do: 'move', who: p.a, land: L, at: clear(p, s) }]); const got = [];
  for (const back of [null, 'yoke']) { p.put(gear(p.a, { back }), load(p.a, 'hide', 2)); const o = p.press('hands/pack'); got.push(`${o?.say.key} ${p.p(p.a).back}`); }
  return got.join() === 'hands/pack pack,hands/pack-yoke pack' ? {} : { bad: got.join() };
};

/* ---- carrying ---- */
const spill = (seed) => {
  const p = lived(seed).alone(); const s = surveyFor(seed).places; const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }]); const me = p.a; const has = () => ({ ...p.p(me).load }); const got = [];
  const fill = (set, g) => { p.w.people[me].load = {}; p.w.people[me].pulls = null; p.put(gear(me, { hand: null, back: null }), gear(me, set)); for (const k in g) p.put(load(me, k, g[k])); return ['wood', 'food', 'meat', 'hide'].map((k) => all(p, k)).join(); }; const now = () => ['wood', 'food', 'meat', 'hide'].map((k) => all(p, k)).join();
  let was = fill({ hand: 'sack' }, { wood: 1, food: 1, meat: 1 }); p.put(['hands', { do: 'ask', k: 'hands/lay', d: me }], ['night', { do: 'person', who: me, set: { hand: 'torch' } }]); got.push(['a sack, then a torch', was === now() && !has().wood && has().food === 1 && has().meat === 1 && count(p, 'hands/lying') === 1]);
  was = fill({ back: 'pack' }, { wood: 2, food: 1, hide: 1 }); p.put(['night', { do: 'person', who: me, set: { hand: 'torch' } }]); got.push(['a backpack, then a torch', was === now() && G.loads(has()) === 4]);
  const cart = (holds) => { const id = `x${p.w.next}`; p.put(thing('hands/cart', c, { town: T(p), room: 24, pull: 1, puller: null, holds })); return id; };
  was = fill({ hand: 'sack' }, { wood: 2, food: 1 }); let id = cart({}); was = now(); p.press('hands/hitch', (o) => o.act.on === id); got.push(['a sack, then the shaft', was === now() && !G.loads(has()) && p.w.things[id].holds.food === 1 && p.w.things[id].holds.wood === 2]); p.press('hands/unhitch');
  fill({ hand: 'sack' }, { wood: 2, meat: 1 }); p.w.things[id].holds = { wood: 23 }; was = now(); p.press('hands/hitch', (o) => o.act.on === id); got.push(['a sack, then the shaft of a cart with room for one', was === now() && p.w.things[id].holds.meat === 1 && p.w.things[id].holds.wood === 23]); p.press('hands/unhitch');
  fill({ back: 'pack' }, { wood: 4 }); p.w.things[id].holds = { wood: 24 }; was = now(); p.press('hands/hitch', (o) => o.act.on === id); got.push(['a backpack and a full cart', was === now() && has().wood === 4 && p.w.things[id].holds.wood === 24]); p.put(['night', { do: 'person', who: me, set: { hand: 'torch' } }]); got.push(['and a torch on it', was === now() && has().wood === 4]);
  const bad = got.filter((x) => !x[1]); return bad.length ? { bad: bad.map((x) => x[0]).join(', ') } : { n: got.length };
};
/* ---- led by hand ---- */
const squad = (seed) => {
  const p = lived(seed).met(); p.be(p.a).put(['lead', { do: 'muster', leader: p.a, who: [p.b] }]); if (!p.p(p.b).squad) return { bad: 'no squad' }; p.run(200); // time to step into line: whoever joins while the leader walks off only catches up when they slow down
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
  const p = lived(seed).met(); const at = p.at(p.a); for (let i = 0; i < 28; i++) p.put(['life', { do: 'join', name: 'Reed', born: -400, look: i, trait: 'hardy', land: L, at, town: T(p) }]); p.put(load(p.store().id, 'food', 60)); /* more than one store holds: in three more beside it */ if (seed % 4 > 1) for (let k = 0; k < 3; k++) p.put(thing('life/store', p.near(p.store().at, (i) => G.apart2(i, p.store().at) >= 9 && G.openAt(p.w, L, i) === 100 && G.sideOf(p.w, L, i) === 'h' && !G.thingsOf(p.w, L).some((x) => G.apart2(x.at, i) < 9)), { town: T(p), room: 80, holds: { food: 47 } })); if (seed % 2) p.watch(); let tree = 0; let bush = 0;
  for (let h = 0; h < 5 * 24 + 90; h++) { p.run(h < 90 ? 20 : HOUR); const m = new Map(); for (const q of G.peopleOf(p.w)) for (const s of q.plan?.steps ?? []) if (s.do === 'act') { const k = `${s.act.kind}${s.act.on}`; m.set(k, (m.get(k) ?? 0) + 1); break; } for (const [k, n] of m) if (k.startsWith('hands/fell')) tree = Math.max(tree, n); else if (k.startsWith('hands/forage')) bush = Math.max(bush, n); }
  const l = G.peopleOf(p.w); if (tree > 3 || bush > 3) return { bad: `${tree} at one tree, ${bush} at one bush` }; if (l.length !== 30 || l.some((q) => q.hunger || q.health < 10)) return { bad: `hungry or hurt: ${l.filter((q) => q.hunger || q.health < 10).map((q) => `${q.id} ${q.hunger} ${q.health}`)}` }; return p.sums().length ? { bad: `loads lost: ${p.sums()}` } : { tree, bush, meals: Math.floor(food(p) / 2) };
};
/** Whoever is left over the river goes home by the shallows; a cart with something in it is fetched; a second store stays where it is. */
const home = (seed) => {
  const s = surveyFor(seed); const both = G.sideOf(new Play(seed).w, L, s.places.camp) === 'h'; /* with a store of theirs over there nobody has to go home */ const p = lived(seed, { pile: both }).met(); p.put(['life', { do: 'move', who: p.b, land: L, at: s.places.over }], load(p.b, 'wood', 2)); p.watch().run(HOUR * 2); const side = (i) => G.sideOf(p.w, L, p.at(i)); if (side(p.b) !== 'h') return { bad: 'still over the river' }; if (all(p, 'wood') < 2) return { bad: 'the load is gone' };
  const at = p.near(s.places.home, (i) => G.apart2(i, s.places.home) > 49 && G.openAt(p.w, L, i, 'cart') && G.reach(p.w, L, i, s.places.home, 'cart')); const id = `x${p.w.next}`; p.put(thing('hands/cart', at, { town: T(p), room: 24, pull: 1, puller: null, holds: { stone: 5 } })); p.to(6).run(12 * HOUR);
  if (G.loads(p.w.things[id].holds) || p.w.things[id].puller) return { bad: `the cart stands where it was: ${JSON.stringify(p.w.things[id].holds)}` }; if (p.sums().length) return { bad: `loads lost: ${p.sums()}` }; return G.thingsOf(p.w, L, 'life/store').length !== (both ? 2 : 1) ? { bad: 'one of their stores is gone' } : { both };
};
const rest = (seed) => {
  const p = lived(seed).alone(); const s = surveyFor(seed).places; const house = G.thingsOf(p.w, L, 'homes/house')[0]; const got = []; const c = clear(p, s);
  for (const [at, on, hunger, want] of [[house.door, house.id, 0, 7], [c, 'fire', 0, 6], [c, null, 0, 4], [house.door, house.id, 1, 5]]) { p.to(20); if (on === 'fire') p.put(thing('hands/fire', c + 1, { town: T(p), light: { r: 7, to: p.w.t + 11 * HOUR } })); p.set(p.a, { health: 5, hunger, ate: G.dayOf(p.w.t) }).put(['life', { do: 'move', who: p.a, land: L, at }]); const to = on === 'fire' ? G.thingsOf(p.w, L, 'hands/fire').find((x) => x.at === c + 1).id : on; if (!p.press('homes/lie', (o) => o.give.d.at === to, 0)) return { bad: 'nowhere to lie down' }; p.to(6).run(1); got.push([p.p(p.a).health, want]); p.w.people[p.a].ate = G.dayOf(p.w.t); for (const x of G.thingsOf(p.w, L, 'hands/fire')) if (on === 'fire' && x.at === c + 1) x.light.to = 0; }
  return got.every(([a, b]) => a === b) ? {} : { bad: `health and what it should be: ${got.join('; ')}` };
};
/** The way through the belt: a cart gets from the camp to the store, and three clear it three times as fast. */
const path = (seed) => { const s = surveyFor(seed); if (s.gap.kind === 'shallows') return { n: 0 }; const p = lived(seed).alone(); SCENES.gap(p, s.places); const t = p.w.t; if (!p.press('hands/clear')) return { bad: 'not offered' }; if (!G.reach(p.w, L, s.places.camp, s.places.home, 'cart')) return { bad: 'a cart does not get home' }; return p.offer('hands/clear') ? { bad: 'offered again' } : { n: 1, ticks: p.w.t - t }; };

/* ---- the beginning: bare hands, sizes, tools, trees, fires, meat ---- */
/** Each of the three by its own work, down to the last use: so often as the table says, and quicker with a better one. */
const wearing = (seed) => {
  const E = G.tools.LEVELS; const p = lived(seed).alone(); const me = () => p.p(p.a); const at = clear(p, surveyFor(seed).places); const go = (c) => p.put(['life', { do: 'move', who: p.a, land: L, at: c }]);
  const use = { // one use of each, and the ticks it took
    pickaxe: () => { const x = G.thingsOf(p.w, L, 'iron/rock').find((y) => G.sideOf(p.w, L, y.at) === G.sideOf(p.w, L, at)); p.put(['iron', { do: 'set', id: x.id, set: { n: { left: 8 } } }]); p.set(p.a, { load: {} }); go(x.at - 1); const t = p.w.t; return p.press('iron/break') ? p.w.t - t : 0; },
    mallet: () => { let x = G.thingsOf(p.w, L, 'homes/site').find((y) => y.n.what === 'store'); if (!x || x.n.built > 8) { if (x) p.put(['homes', { do: 'gone', id: x.id }]); go(at); p.put(['homes', { do: 'thing', kind: 'homes/site', land: L, at: at + 1, more: { town: T(p), holds: { wood: 10 }, room: 10, n: { what: 'store', built: 0 } } }]); x = G.thingsOf(p.w, L, 'homes/site').find((y) => y.n.what === 'store'); } const n = x.n.built; const t = p.w.t; p.send(p.offer('homes/build')).run(1); while (p.w.things[x.id].n.built === n && p.w.t - t < 900) p.run(1); const k = p.w.t - t; p.give('world/stop', 0).run(1); return k; },
    rod: () => { const x = G.thingsOf(p.w, L, 'jobs/reach')[0]; p.put(['jobs', { do: 'set', id: x.id, set: { n: { left: 3, taken: 0 } } }]); p.set(p.a, { load: {} }); go(x.at); const t = p.w.t; return p.press('jobs/line') ? p.w.t - t : 0; },
  };
  for (const [what, levels] of [['pickaxe', [1, 2]], ['mallet', [1, 2]], ['rod', [2]]]) {
    let slow = 0; p.set(p.a, { hand: null, belt: [], kit: {}, health: 10, hunger: 0, worn: false }); p.to(8); slow = use[what](); if (what !== 'pickaxe' && !slow) return { bad: `${what}: nothing done without it` }; if (what === 'pickaxe' && slow) return { bad: 'iron with bare hands' };
    for (const level of levels) { const all = E[what][level].uses; p.set(p.a, { belt: [what], kit: { [what]: { level, left: all } } }); let n = 0; let first = 0; while (G.has(me(), what) && n < 200) { for (const q of G.peopleOf(p.w)) if (q.id !== p.a) Object.assign(q, { mask: 1, plan: null });  p.set(p.a, { health: 10, hunger: 0, ate: 1e6, worn: false }); if (G.hourOf(p.w.t) > 16) p.to(8); const k = use[what](); if (!k) return { bad: `${what} ${level}: it stopped after ${n}` }; n++; first ||= k; } if (n !== all) return { bad: `${what} of level ${level}: ${n} times and not ${all}` }; if (slow && !(first < slow)) return { bad: `${what} of level ${level}: ${first} ticks, ${slow} without it or with a worse one` }; slow = first; }
  } return {};
};
/** All seven of each go in by the button and come out as they were, and the best one comes first. */
const grades = (seed) => {
  const E = G.tools.LEVELS; const p = lived(seed).alone(); const S = p.store(); S.holds = {}; p.put(['life', { do: 'move', who: p.a, land: L, at: S.at }]); const me = () => p.p(p.a);
  for (const what of ['axe', 'spear', 'pickaxe', 'mallet', 'rod']) {
    for (let level = what === 'rod' ? 2 : 1; level <= 7; level++) { p.set(p.a, { hand: null, belt: [what], kit: { [what]: { level, left: E[what][level].uses - 1 } } }); if (!p.press('hands/tool-put', (o) => o.give.d.what === what) || G.has(me(), what)) return { bad: `${what} ${level} does not go in` }; }
    for (let level = 7; level >= (what === 'rod' ? 2 : 1); level--) { p.set(p.a, { hand: null, belt: [], kit: {} }); if (!p.press('hands/tool-take', (o) => o.say.with.what === what)) return { bad: `${what} ${level} does not come out` }; const k = me().kit?.[what]; if (k?.level !== level || k.left !== E[what][level].uses - 1) return { bad: `${what} ${level} came out as ${JSON.stringify(k)}` }; }
  } return S.tools ? { bad: 'something is left' } : {};
};
const FARE = { wood: 1, withies: 4, stone: 2, food: 1, meat: 1, roast: 1, hide: 1, peat: 1, oil: 1, iron: 1 / 2 }; // how many of each take the room of one wood
/** How much of every good goes into the hands, with a sack, with a backpack; into a cart, a basket and a store: by the steps the buttons send, and never one more. Mixed loads, and seeds in the pocket. */
const sizes = (seed) => {
  const p = lived(seed).alone(); const c = clear(p, surveyFor(seed).places); p.put(['life', { do: 'move', who: p.a, land: L, at: c }]); const pile = `x${p.w.next}`; p.put(heap(Object.fromEntries(Object.keys(FARE).map((g) => [g, 400])), c)); const me = p.p(p.a);
  const take = (what, n = 99) => { for (let i = 0; i < 9; i++) { const o = p.offer('hands/lift', (x) => x.give.d.at === pile && x.give.d.what === what); if (!o) break; p.give(o.give.k, { ...o.give.d, n: Math.min(o.give.d.n, n) }).run(1); for (let k = 0; k < 50 && p.me.plan; k++) p.run(1); if (n < 99) break; } };
  const bare = () => { for (const g of Object.keys(me.load)) p.put(load(p.a, g, -me.load[g])); }; const bad = [];
  for (const [on, room] of [[{ hand: null, back: null }, 2], [{ hand: 'sack', back: null }, 5], [{ hand: null, back: 'pack' }, 8]]) { bare(); p.put(gear(p.a, on)); for (const g of Object.keys(FARE)) { bare(); take(g); if (me.load[g] !== Math.floor(room * FARE[g])) bad.push(`${me.load[g]} ${g} with ${JSON.stringify(on)}`); } }
  bare(); p.put(gear(p.a, { hand: 'sack', back: null })); take('wood', 3); take('withies', 6); take('stone'); if (G.fills(me.load) !== 5 || me.load.stone !== 1) bad.push(`mixed: ${JSON.stringify(me.load)}`); if (p.offer('hands/lift')) bad.push('five in a sack and more is offered');
  for (const [room, name] of [[24, 'cart'], [16, 'rough cart'], [10, 'basket'], [80, 'store']]) for (const g of ['wood', 'withies', 'stone', 'iron']) { const id = `x${p.w.next}`; p.put(thing('hands/cart', c + 1, { town: T(p), room, pull: 1, puller: null, holds: {} })); const x = p.w.things[id]; if (G.fitsIn(x, g) !== room * FARE[g]) bad.push(`${G.fitsIn(x, g)} ${g} in a ${name}`); p.put(['hands', { do: 'gone', id }]); }
  bare(); p.put(gear(p.a, { hand: null })); p.put(load(p.a, 'seed', 16), load(p.a, 'wood', 2)); if (G.fills(p.p(p.a).load) !== 3 || p.p(p.a).load.wood !== 2 || !G.full(p.w, p.p(p.a))) bad.push('sixteen seeds in a pocket'); return bad.length ? { bad: bad.join(', ') } : { n: 33 };
};
/** Sticks off a bush and a stone from the ground with nothing in the hands: as many as fit, and no more. */
const barehand = (seed) => {
  const s = surveyFor(seed).places; const p = new Play(seed).alone(); const c = p.near(s.home, (i) => letter(p, i) === 'w'); p.put(['life', { do: 'move', who: p.a, land: L, at: c }]); const t = p.w.t; if (!p.press('hands/break')) return { bad: 'no sticks from a bush' }; if (p.p(p.a).load.withies !== 4 || Math.abs(p.w.t - t - 160) > 4) return { bad: `${p.p(p.a).load.withies} sticks in ${p.w.t - t} ticks` };
  p.put(load(p.a, 'wood', 1)); let o = p.offers().find((x) => x.act.kind === 'hands/break'); if (o.whyNot?.key !== 'hands/full') return { bad: 'full hands break sticks' }; const l = G.shown(p.w, p.p(p.a), p.offers(), null).near.map((x) => `${x.act.kind}${x.give?.d?.at === null ? ' down' : ''}`); const i = l.findIndex((x, k) => p.offers().length && k >= 0 && G.shown(p.w, p.p(p.a), p.offers(), null).near[k].whyNot?.key === 'hands/full'); if (i < 0 || Math.abs(l.indexOf('hands/put down') - i) !== 1) return { bad: `Put down is not beside it: ${l}` };
  p.put(load(p.a, 'wood', -1), load(p.a, 'withies', 3)); p.press('hands/break'); if (p.p(p.a).load.withies !== 8) return { bad: `room for one stick, and then ${p.p(p.a).load.withies}` };
  const w = G.offers.hands.stonesOf(p.w, L); for (const [k, from] of [['home', s.home], ['the camp', s.camp]]) { const near = w.filter((x) => G.apart2(x, from) <= 36); if (near.length < 2) return { bad: `${near.length} stones by ${k}` }; }
  p.put(load(p.a, 'withies', -8)); const at = p.near(s.home, (i) => w.includes(i)); p.put(['life', { do: 'move', who: p.a, land: L, at }]); for (let k = 0; k < 4; k++) if (!p.press('hands/stone')) return { bad: 'the stone is used up' }; return p.p(p.a).load.stone === 4 && !p.offer('hands/stone') ? {} : { bad: `${p.p(p.a).load.stone} stones in two hands` };
};
/** A deer for them, as it ends far off: one more is put there first, so that there is always one. */
const gets = (p, who) => { const [x] = G.offers.deer.nearest(p.w, L, G.sideOf(p.w, L, p.at(who)), p.at(who)); if (!x) return; const { g, from, to } = x.n; const id = `x${p.w.next}`; p.put(['deer', { do: 'thing', kind: 'deer/deer', land: L, at: x.at, more: { n: { g, from, to, t0: 0, t1: 0 } } }]); G.apply(p.w, 'hands', G.PARTS.hands.part.done(p.w, { ...p.p(who), by: null }, { kind: 'hands/hunt', on: id, need: 1 }), p.bag); };
/** No tree without an axe; a stick and a stone make one; it cuts ten and breaks. A spear is good for five hunts, and stays whole beside a bow. Iron lasts longer and is quicker. One from an older game counts as new. */
const tools = (seed) => {
  const p = lived(seed).alone(); const s = surveyFor(seed).places; const me = () => p.p(p.a); const wood = clear(p, s); const from = () => p.put(['life', { do: 'move', who: p.a, land: L, at: treeAt(p, s) }]); from(); if (p.offers().find((o) => o.act.kind === 'hands/fell')?.whyNot?.key !== 'hands/needs-axe') return { bad: 'a tree without an axe' };
  const stood = p.w.lands[L].felled.length; if (p.press({ act: { kind: 'hands/fell', on: treeAt(p, s), need: 120, data: p.w.lands[L].survey.trees.find((t) => t[1] === treeAt(p, s))[0] } }) && p.w.lands[L].felled.length !== stood) return { bad: 'cut without an axe all the same' };
  p.put(load(p.a, 'withies', 1), load(p.a, 'stone', 1)); if (!p.press('hands/axe') || !G.has(me(), 'axe') || G.loads(me().load)) return { bad: 'no axe from a stick and a stone' }; const cut = () => { const n = p.w.lands[L].felled.length; const t = p.w.lands[L].survey.trees.find(([id, c]) => !p.w.lands[L].felled.includes(id) && G.openAt(p.w, L, c) && G.sideOf(p.w, L, c) === 'h' && G.reach(p.w, L, s.home, c))[1]; for (const g in me().load) p.put(load(p.a, g, -me().load[g])); p.set(p.a, { ate: 1e6, hunger: 0, worn: false, health: 10 }); p.put(['life', { do: 'move', who: p.a, land: L, at: t }]); const at = p.w.t; p.press('hands/fell'); return p.w.lands[L].felled.length > n ? p.w.t - at : 0; };
  let n = 0; let slow = 0; p.to(8); while (n < 30) { const k = cut(); if (!k) break; slow ||= k; n++; } if (n !== 10 || G.has(me(), 'axe') || me().kit) return { bad: `${n} trees with a stone axe, then ${JSON.stringify([me().hand, me().belt, me().kit])}` }; if (!p.w.news.some((x) => x.say.key === 'hands/broke')) return { bad: 'nobody is told that it broke' };
  p.to(8); p.put(gear(p.a, { hand: 'axe', kit: { axe: { level: 2, left: 40 } } })); const quick = cut(); if (!(quick < slow * 0.75)) return { bad: `iron takes ${quick} ticks, stone ${slow}` }; if (me().kit.axe.left !== 39) return { bad: 'iron does not wear' }; p.put(gear(p.a, { hand: 'axe', kit: {} })); if (G.offers.hands.left(me(), 'axe').left !== 10) return { bad: 'an axe from an older game is not new' };
  const hunt = (gear0) => { p.put(gear(p.a, { hand: null, belt: [], kit: {}, ...gear0 })); let k = 0; const bush = p.near(s.home, (i) => letter(p, i) === 'w' && !G.offers.boar.minds(p.w, L, i)); while (k < 7) { for (const g in me().load) p.put(load(p.a, g, -me().load[g])); p.set(p.a, { health: 10, ate: 1e6, hunger: 0, worn: false }).put(['life', { do: 'move', who: p.a, land: L, at: bush }]); p.to(8); if (!G.has(me(), 'spear')) break; gets(p, p.a); if (!me().load.meat) break; k++; } return k; };
  const five = hunt({ belt: ['spear'] }); if (five !== 5 || G.has(me(), 'spear')) return { bad: `${five} hunts with a stone spear` }; hunt({ belt: ['bow', 'spear'] }); return G.offers.hands.left(me(), 'spear')?.left === 5 && wood ? { slow, quick } : { bad: 'the spear wears while the bow is used' };
};
/** The seed of a tree, planted: nothing to cut until its day, then a tree that gives wood and a seed. Never on what is shut, on a tree or beside another. */
const again = (seed) => {
  const p = lived(seed).alone(); const s = surveyFor(seed).places; const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }], load(p.a, 'seed', 2), gear(p.a, { belt: ['axe'] })); if (!p.press('hands/plant')) return { bad: 'cannot be planted' }; const [x] = G.thingsOf(p.w, L, 'hands/sapling'); if (!x || p.p(p.a).load.seed !== 1) return { bad: 'nothing grows' };
  const no0 = (i) => G.parts.find((q) => q.name === 'hands').fits(p.w, p.p(p.a), 'hands/plant', i); if (!no0(x.at) || !no0(x.at + 1) || [3, -3, 3 * WIDE, -3 * WIDE].every((d) => no0(x.at + d)) || !no0(p.near(s.home, (i) => p.w.lands[L].survey.trees.some((t) => t[1] === i)))) return { bad: 'planted where it cannot be' };
  p.set(p.a, { ate: 1e6 }).set(p.b, { ate: 1e6 }); p.w.people[p.a].by = null; x.n.day = G.dayOf(p.w.t) - G.GROWS + 1; if (G.offers.hands.trees(p.w, L).length) return { bad: 'a tree a day too soon' }; x.n.day--; p.w = G.worldFrom(G.worldText(p.w)); if (G.offers.hands.trees(p.w, L).length !== 1) return { bad: `no tree after ${G.GROWS} days` };
  p.be(p.a); p.put(['life', { do: 'move', who: p.a, land: L, at: x.at }]); const n = p.w.lands[L].felled.length; const o = p.press('hands/fell', (y) => y.act.on === x.at); if (!o || p.w.things[x.id] || p.w.lands[L].felled.length !== n) return { bad: 'cannot be cut' }; return p.p(p.a).load.seed === 2 && G.thingsOf(p.w, L, 'hands/heap').some((y) => y.holds.wood === 2) ? {} : { bad: 'gives no wood or no seed' };
};
/** Four sticks or one wood. What a player lights stays when it is out, can be lit again and taken away; what somebody lights for the night by themselves is gone when they get up. */
const fires = (seed) => {
  const p = lived(seed, { fire: false }).alone(); const s = surveyFor(seed).places; const c = clear(p, s); const all0 = () => G.thingsOf(p.w, L, 'hands/fire'); for (const [g, n, was] of [['withies', 4, 5], ['wood', 1, 1]]) {
    for (const x of all0()) p.put(['hands', { do: 'gone', id: x.id }]); p.put(['life', { do: 'move', who: p.a, land: L, at: c }]); for (const k in p.p(p.a).load) p.put(load(p.a, k, -p.p(p.a).load[k])); p.put(load(p.a, g, was)); if (!p.press('hands/fire')) return { bad: `no fire from ${n} ${g}` }; if ((p.p(p.a).load[g] ?? 0) !== was - n) return { bad: `${was - (p.p(p.a).load[g] ?? 0)} ${g} for a fire` }; }
  const [x] = all0(); p.put(load(p.a, 'withies', 3)); if (p.offer('hands/fire') || p.offer('hands/relight')) return { bad: 'a fire from three sticks' }; for (const id of [p.a, p.b]) p.set(id, { ate: 1e6 }); p.put(['life', { do: 'move', who: p.b, land: L, at: p.store().at }]); p.to(6).run(DAY); if (p.w.things[x.id] !== undefined ? p.w.things[x.id].light.to > p.w.t : true) return { bad: 'the player\'s fire is gone, or never goes out' };
  p.put(['life', { do: 'move', who: p.a, land: L, at: c }], load(p.a, 'withies', 1)); if (!p.press('hands/relight') || p.w.things[x.id].light.to <= p.w.t) return { bad: 'cannot be lit again' }; const mate = p.p(p.b); mate.by = null; p.put(['life', { do: 'move', who: p.b, land: L, at: c }]); if (p.offers(p.b).some((o) => o.act.kind === 'hands/fire-away')) return { bad: 'taken away by somebody nobody steers' }; if (!p.press('hands/fire-away') || p.w.things[x.id]) return { bad: 'cannot be taken away' };
  p.to(20); const far = p.near(s.home, (i) => G.apart2(i, c) > 100 && letter(p, i) === '.' && G.openAt(p.w, L, i)); p.put(['life', { do: 'move', who: p.b, land: L, at: far }], load(p.b, 'withies', 4), ['hands', { do: 'plan', who: p.b, plan: { from: 'hands', why: { key: 'hands/fire-lit' }, steps: [{ do: 'act', act: { kind: 'hands/fire', on: far + 1, need: 60, own: 1 } }], gone: 0, start: far } }]); p.run(400); const night = all0().find((y) => y.at === far + 1); if (!night?.n.night) return { bad: 'no fire for the night' };
  p.to(6).run(1); return p.w.things[night.id] ? { bad: 'what they lit for the night lies there in the morning' } : {};
};
/** Raw meat feeds nobody. One press at a burning fire makes all of it cooked; at one that is out there is none. */
const cooks = (seed) => {
  const p = lived(seed, { holds: {} }).alone(); const s = surveyFor(seed).places; const c = clear(p, s); p.put(['life', { do: 'move', who: p.a, land: L, at: c }], load(p.a, 'meat', 2)); p.set(p.b, { ate: 1e6 }).set(p.a, { ate: G.dayOf(p.w.t) - 1 }); p.run(2 * HOUR); if (p.p(p.a).ate >= G.dayOf(p.w.t) || p.p(p.a).load.meat !== 2) return { bad: 'raw meat was eaten' };
  const no0 = () => p.offers().find((o) => o.act.kind === 'hands/cook')?.whyNot?.key; if (no0() !== 'hands/needs-fire') return { bad: 'cooked without a fire' }; const id = `x${p.w.next}`; p.put(thing('hands/fire', c + 2, { town: T(p), light: { r: 7, to: p.w.t } })); if (no0() !== 'hands/needs-fire') return { bad: 'cooked at a fire that is out' }; p.w.things[id].light.to = p.w.t + 2400; const o = p.press('hands/cook'); p.run(21); const me = p.p(p.a);
  return o && !me.load.meat && me.load.roast === 1 && me.ate === G.dayOf(p.w.t) ? {} : { bad: `after cooking: ${JSON.stringify([me.load, me.ate])}` };
};
/** Tools in a store: what is left of them comes out as it went in, the most worn first, and a full one takes none. One on the ground is taken up as it lies there. */
const kept = (seed) => {
  const p = lived(seed, { holds: { wood: 79 } }).alone(); const S = p.store(); p.put(gear(p.a, { hand: 'spear', belt: ['axe'], kit: { axe: { level: 1, left: 3 } } })); p.put(['life', { do: 'move', who: p.a, land: L, at: S.at }]); p.press('hands/tool-put', (o) => o.give.d.what === 'axe'); p.press('hands/tool-put', (o) => o.give.d.what === 'spear'); if (S.tools?.length !== 2 || G.filled(S) !== 80 || p.p(p.a).kit || G.has(p.p(p.a), 'axe')) return { bad: `in the store: ${JSON.stringify(S.tools)}` };
  p.put(gear(p.a, { hand: 'bow' })); if (p.offer('hands/tool-put')) return { bad: 'a tool into a full store' }; p.put(gear(p.a, { hand: 'torch' }), ['hands', { do: 'tool', at: S.id, put: { what: 'axe', level: 1, left: 9 } }]); S.holds = { wood: 9 }; p.press('hands/tool-take', (o) => o.say.with.what === 'axe'); const me = p.p(p.a); if (me.hand !== 'torch' || me.kit?.axe?.left !== 3) return { bad: `out of it: ${JSON.stringify([me.hand, me.belt, me.kit])}` }; if (p.offer('hands/tool-take', (o) => o.say.with.what === 'axe')) return { bad: 'a second axe' };
  p.put(['life', { do: 'move', who: p.a, land: L, at: clear(p, surveyFor(seed).places) }]); p.put(gear(p.a, { hand: null, belt: [], kit: {} })); p.put(thing('hands/lying', p.at(p.a), { n: { what: 'spear', level: 1, left: 2 } })); p.press('hands/take-up'); return p.p(p.a).kit?.spear?.left === 2 ? {} : { bad: 'one from the ground is new again' };
};
/** Left to themselves with no store, before and after they have met, and with a basket that is full: they eat, light their fire, and nothing piles up on the ground for want of room. What lies there early in the afternoon is at most what a night's fires left over: sticks and wood, no more than one night of the two takes, on no day. */
const nowhere = (how) => (seed) => {
  const p = new Play(seed); if (how !== 'apart') p.met(); if (how === 'a full basket') p.put(['life', { do: 'thing', kind: 'life/store', land: L, at: p.at(p.a), more: { town: T(p), room: 10, n: { basket: 1 }, holds: { withies: 24, food: 4 } } }]); if (seed % 2) p.watch(); let fire = 0;
  for (let h = 0; h < 5 * 24; h++) { p.run(HOUR); const l = G.thingsOf(p.w, L); if (G.hourOf(p.w.t) === 14) { const g = l.filter((x) => x.kind === 'hands/heap').map((x) => x.holds); if (g.some((x) => G.EDIBLE.some((k) => x[k])) || g.reduce((n, x) => n + G.fills(x), 0) > 8) return { bad: `on the ground on day ${G.dayOf(p.w.t)}: ${JSON.stringify(g)}` }; } const b = l.find((x) => x.n.basket); if (b && G.filled(b) > 10) return { bad: 'more in the basket than fits' }; if (G.hourOf(p.w.t) === 23) fire += l.filter((x) => x.kind === 'hands/fire' && x.n.night && x.light.to > p.w.t).length; if (G.hourOf(p.w.t) === 7 && l.some((x) => x.kind === 'hands/fire')) return { bad: 'what is left of their fire' };
    for (const q of G.peopleOf(p.w)) { if (q.hunger) return { bad: `${q.name} is hungry on day ${G.dayOf(p.w.t)}` }; if (G.fills(q.load) > 2.5) return { bad: `${q.name} has ${JSON.stringify(q.load)}` }; } }
  if (G.peopleOf(p.w).length !== 2 || p.sums().length) return { bad: 'somebody or something is lost' }; if (how === 'apart' && G.offers.life.met(p.w)) return { bad: 'they have met' }; return fire ? { fire } : { bad: 'no fire in five nights' };
};
/** A basket stands before the two have met, empty or full of stone, looked at, far or closed, for a week. Sticks alone are for the fire of a night: laid down from 15 on, burnt or picked up by the evening after. Whatever else falls is brought in within a day and a half. */
const early = (what) => (seed) => {
  const p = new Play(seed); p.put(['life', { do: 'thing', kind: 'life/store', land: L, at: p.at(p.a), more: { town: T(p), room: 10, n: { basket: 1 }, holds: what } }]); const how = seed % 3; if (!how) p.watch(); if (how === 2) p.be(p.a).run(1); const since = new Map(); let sticks = 0; let other = 0;
  for (let h = 0; h < 7 * 24; h++) { if (how === 2) p.away(1); else p.run(HOUR); for (const x of G.thingsOf(p.w, L, 'hands/heap')) { if (!G.loads(x.holds)) continue; if (!since.has(x.id)) since.set(x.id, h); const n = h - since.get(x.id); if (Object.keys(x.holds).every((k) => k === 'withies')) sticks = Math.max(sticks, n); else other = Math.max(other, n); } }
  if (G.peopleOf(p.w).length !== 2 || p.sums().length) return { bad: 'somebody or something is lost' }; return sticks > 28 ? { bad: `sticks lie for ${sticks} hours` } : other > 36 ? { bad: `a heap lies for ${other} hours` } : { sticks, other };
};
/** Written by the game before the beginning: a house, a cart with a load, a spear, a fire. All that stands still stands, no load is lost, whoever has too much on them keeps it, the cart has its new room, and tools are as new. */
const older = () => {
  const { save, slot, copy } = JSON.parse(readFileSync(new URL('old/save-2.json', import.meta.url), 'utf8')); const slots = [null, null, null]; slots[slot] = copy; const raw = JSON.parse(copy); void raw; const o = G.open(JSON.stringify(save), slots, G.parts); if (!o.ok || o.lost || o.world.t !== save.t) return { bad: `does not open whole: ${JSON.stringify([o.ok, o.why, o.lost])}` };
  const w = o.world; const sums = () => { const n = {}; for (const g of [...Object.values(w.things).map((x) => x.holds), ...Object.values(w.people).map((q) => q.load)]) for (const k in g ?? {}) n[k === 'roast' ? 'meat' : k] = (n[k === 'roast' ? 'meat' : k] ?? 0) + g[k]; return n; }; /* what somebody cooked in the last ten seconds is still their meat */ const was = { wood: 70, food: 46, withies: 40, stone: 9, peat: 2, oil: 5, hide: 10, water: 15, meat: 16 }; const now = sums(); for (const k in was) if (now[k] !== was[k]) return { bad: `${now[k]} ${k} and not ${was[k]}` };
  const kinds = () => G.thingsOf(w, L).reduce((m, x) => ({ ...m, [x.kind]: (m[x.kind] ?? 0) + 1 }), {}); const k = kinds(); for (const [x, n] of Object.entries({ 'homes/house': 3, 'hands/cart': 1, 'hands/fire': 2, 'homes/barrel': 1, 'homes/site': 1, 'life/store': 1, 'night/post': 1, 'river/stack': 1, 'hands/lying': 1 })) if (k[x] !== n) return { bad: `${k[x]} ${x} and not ${n}` };
  const cart = G.thingsOf(w, L, 'hands/cart')[0]; if (cart.room !== 24 || G.loads(cart.holds) !== 8 || cart.puller !== 'p7') return { bad: `the cart: ${JSON.stringify(cart)}` }; for (const [id, what] of [['p45', 'spear'], ['p46', 'spear']]) if (G.offers.hands.left(w.people[id], what)?.left !== 5) return { bad: `the spear of ${id} is not new` }; if (!G.has(w.people.p55, 'bow')) return { bad: 'the bow is gone' };
  const bag = { parts: G.parts, refused: [], flow: {} }; for (const k0 in now) bag.flow[k0] = now[k0]; const stood = G.thingsOf(w, L).filter((x) => /^(homes\/house|homes\/barrel|life\/store|hands\/cart|night\/post)$/.test(x.kind)).map((x) => x.id); G.live(w, [], w.t + DAY, G.parts, bag); const then = sums(); for (const g of G.GOODS) if (g !== 'roast' && (then[g] ?? 0) !== (bag.flow[g] ?? 0) + (g === 'meat' ? bag.flow.roast ?? 0 : 0)) return { bad: `${g} lost in a day` }; const gone = stood.find((i) => !w.things[i]); return gone ? { bad: `${gone} is gone after a day` } : G.peopleOf(w).length === 9 ? {} : { bad: 'somebody is gone after a day' };
};

/* ---- what a hunt is worth ---- */
/** One person from 7 to 19 on twelve days, out and back with the arms full, half-done work going on the next day, with a new spear each morning: meals in the store for each hour of it, the meat counted as it is once cooked. */
const worth = (seed) => {
  const { home, camp } = surveyFor(seed).places; const HARE = ['food', 'meat', 'hide'];
  const days = (kind, back) => {
    const p = lived(seed).alone(); const me = p.a; p.put(gear(me, { hand: 'spear', back })).set(me, { ate: 1e6 }).set(p.b, { ate: 1e6 }); for (const x of Object.values(p.w.things)) if (x.holds) x.holds = {}; const at = p.store().at; const wood = p.near(at, (i) => letter(p, i) === 'w' && G.apart2(i, home) < G.apart2(i, camp));
    const lies = () => G.thingsOf(p.w, L, 'hands/heap').some((x) => G.loads(x.holds ?? {})); const room = () => G.fills(p.p(me).load) < G.bears(p.w, p.p(me));
    const bring = () => { do { p.go(at); for (const g of HARE) p.press('hands/put', (x) => x.give.d.at && x.give.d.what === g); if (!lies()) break; p.go(wood); for (const g of HARE) p.press('hands/lift', (x) => x.give.d.what === g); } while (G.loads(p.p(me).load)); };
    for (let d = 0; d < 12; d++) { p.to(7); p.put(gear(me, { hand: 'spear', kit: {} })); const end = p.w.t + 12 * HOUR; while (p.w.t < end) { p.go(wood); while (room() && !lies() && p.w.t < end) { if (kind === 'hunt') { p.run(Math.min(2400, end - p.w.t)); if (p.w.t < end) gets(p, me); } else p.press(kind, undefined, end - p.w.t); if (p.w.t >= end && p.me.plan) p.give('world/stop', 0).run(1); } if (p.w.t < end) bring(); } }
    if (G.loads(p.p(me).load) || lies()) bring(); return [(G.feeds(p.store().holds) + (p.store().holds.meat ?? 0) * G.FEEDS.roast) / G.MEAL / 144, (p.store().holds.hide ?? 0) / 12];
  };
  return { forage: days('hands/forage', null), hunt: days('hunt', null), packed: days('hunt', 'pack'), gathered: days('hands/forage', 'pack') };
};
const mean = (l, f) => (l.reduce((n, x) => n + f(x), 0) / l.length).toFixed(2);
const SAID = { 'trade/tax': '{n} of 10 to the city, {k} for the town', 'trade/missing-1': '{a} and {b}: 1 step missing' }; // the two lines that say a number of their own, word for word
const numbers = () => { const l = Object.entries(G.PARTS).filter(([, x]) => x.part.version).flatMap(([n, x]) => Object.entries(x.part.text).map(([k, t]) => [`${n}/${k}`, t])); const bad = l.find(([k, t]) => SAID[k] !== t && /\d|\byou\b|\byour\b|founder|hero|\bdays?\b/i.test(t.replace(/\blevel (5|10)\b/g, ''))); /* a level is said as a number, nothing else is */ return bad ? { bad: bad.join(': ') } : { n: l.length }; };

await rows(import.meta.url, [
  ['every offer, sent as the button sends it', 40, buttons, (l) => `${l.reduce((n, x) => n + (x.n ?? 0), 0)} pressed`], ['nonsense from a button', 10, nonsense],
  ['a new fire, 26 spots', 40, lit, (l) => `${l.reduce((n, x) => n + (x.first ?? 0), 0)} of ${l.reduce((n, x) => n + (x.n ?? 0), 0)} below or level with whoever lit it`], ['why not, and what comes first with wood in the arms', 40, says],
  ['a backpack in place of a yoke', 10, swap], ['full loads, then a torch or the shaft', 20, spill],
  ['a pickaxe, a hammer and a fishing pole wear', 6, wearing], ['every grade of a tool, into a store and out', 6, grades],
  ['bare hands: sticks and stones', 60, barehand], ['room: how much of what goes where', 6, sizes], ['tools: an axe for a tree, ten trees, five hunts, iron', 10, tools, (l) => `${l[0].slow} ticks for a tree with stone, ${l[0].quick} with iron`], ['a tree again from its seed', 20, again], ['fires: what they take, whose stay', 20, fires], ['raw meat and a fire', 10, cooks], ['tools in a store', 10, kept], ['a save from before the beginning', 1, older],
  ...['apart', 'together', 'a full basket'].map((k) => [`no room and no store: ${k}`, 24, nowhere(k), (l) => `${l.reduce((n, x) => n + (x.fire ?? 0), 0)} fires in ${l.length * 5} nights`]),
  ...[['an empty basket', {}], ['a basket full of stone', { stone: 20 }]].map(([k, g]) => [`${k} before they have met`, 24, early(g), (l) => `Sticks lie for ${Math.max(...l.map((x) => x.sticks ?? 0))} hours at most, anything else for ${Math.max(...l.map((x) => x.other ?? 0))}`]),
  ['a squad of two led by hand for 5 minutes', 50, squad, (l) => `Longest over 3 cells behind: ${(Math.max(...l.map((x) => x.worst ?? 0)) / 20).toFixed(2)} s`],
  ['thirty people, room at a tree and a bush', 12, crowd, (l) => `At most ${Math.max(...l.map((x) => x.tree ?? 0))} at a tree and ${Math.max(...l.map((x) => x.bush ?? 0))} at a bush. Fewest meals left after 5 days: ${Math.min(...l.map((x) => x.meals ?? 1e9))}`],
  ['home over the river, a cart fetched, two stores', 40, home, (l) => `Two stores in ${l.filter((x) => x.both).length}`], ['a night in a house, by a fire, in the open, hungry', 10, rest], ['the belt cleared', 40, path, (l) => `${l.filter((x) => x.n).length} belts, ${middle(l.filter((x) => x.ticks).map((x) => x.ticks))} ticks for one`],
  ['days of hunting against days of berries', 10, worth, (l) => `Meals an hour: berries ${mean(l, (x) => x.forage[0])}, a hunt ${mean(l, (x) => x.hunt[0])}; with a backpack ${mean(l, (x) => x.gathered[0])} and ${mean(l, (x) => x.packed[0])}, a hide a day: ${mean(l, (x) => x.hunt[1])} and ${mean(l, (x) => x.packed[1])}`],
  ['the words', 1, numbers, (l) => `${l[0].n} lines`],
]);

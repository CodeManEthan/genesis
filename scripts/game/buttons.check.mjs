// The buttons: which are shown, in which order, and that what is made anywhere is really made. The scenes put everything within reach at once.
// `node scripts/game/buttons.check.mjs [part of a row's name]`, after a build.
import { DAY, G, HOUR, L, Play as Plain, WIDE, heap, rows, surveyFor } from './play.mjs';
import { Settled as Play, T } from './settled.mjs'; // the rows are about a place with a store, a house and a fire

const thing = (part, kind, at, more = {}) => [part, { do: 'thing', kind: `${part}/${kind}`, land: L, at, more }]; const move = (who, at) => ['life', { do: 'move', who, land: L, at }];
const letter = (p, c) => G.gridOf(p.w, L).ground[c]; const open = (p, c, r = 2) => { for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (letter(p, c + v * WIDE + u) !== '.' || !G.openAt(p.w, L, c + v * WIDE + u, 'cart')) return false; return true; };
const HOURS = { day: 10, dusk: 18, night: 21 }; const at = (p, hour) => { p.w.t = DAY + ((hour + 17) % 24) * HOUR; p.w.begun = p.w.t; for (const q of G.peopleOf(p.w)) { q.lived = p.w.t; q.woke = p.w.t - 14 * HOUR; } return p; };
const treeBy = (p, c, d) => p.w.lands[L].survey.trees.some((t) => G.apart2(t[1], c) <= d && !p.w.lands[L].felled.includes(t[0]) && G.sideOf(p.w, L, t[1]) === G.sideOf(p.w, L, c));
const sortOf = (k) => (k === null ? null : ({ 'hands/lift': 'lift', 'hands/put': 'lay', 'homes/pour': 'put', 'homes/stack': 'put', 'hands/relight': 'light' })[k] ?? 'work'); const see = (p, last = null) => G.shown(p.w, p.p(p.a), p.offers(p.a), sortOf(last)); const name = (o) => (o ? o.act.kind + (o.give?.d.at === null ? ' down' : '') : 'nothing'); const target = (p, o) => (typeof o.act.on === 'string' ? p.w.things[o.act.on]?.kind : 'ground');
const list = (p, l) => l.map((o) => `${name(o)}${o.whyNot ? '*' : ''}`).join(', ');

/* ---- everything at once ---- */
const near = new Map(); // the two places of a valley
/** By a tree, and by the ring round the boar's ground, where a hurdle can be set. */
function placesOf(p) {
  const { seed } = p.w; let l = near.get(seed); if (l) return l; const { home, thicket, narrows } = surveyFor(seed).places; l = {};
  l.tree = p.near(home, (c) => G.apart2(c, home) > 36 && letter(p, c) === '.' && G.openAt(p.w, L, c) && (narrows === undefined || G.apart2(c, narrows) > 64) && treeBy(p, c, 5) && [1, -1, WIDE, -WIDE].every((d) => G.openAt(p.w, L, c + d))); const was = G.worldText(at(p, 10).w); p.set(p.a, { load: { wood: 1 } });
  if (thicket !== undefined) { const ring = []; for (let i = 0; i < WIDE * G.HIGH; i++) if (G.apart2(i, thicket) <= 64 && G.openAt(p.w, L, i)) ring.push(i); l.ring = ring.find((c) => { p.put(move(p.a, c)); return p.offer('boar/hurdle'); }) ?? null; }
  p.w = G.worldFrom(was); near.set(seed, l); return l;
}
/** A store, a house with a free bed, a fire, a cart, a barrel, a heap, a bush and a companion round one cell. */
function scene(seed, where, hour, burns) {
  const p = new Play(seed).met(); p.alone(); const c = placesOf(p)[where]; if (c === null || c === undefined) return null; at(p, HOURS[hour]); const { t } = p.w; for (const x of Object.values(p.w.things)) if (x.kind === 'hands/fire') x.light = { r: 7, to: 1 };
  p.store().at = c + 1; p.store().holds = { wood: 6, food: 4 }; p.put(thing('homes', 'house', c - 2, { town: T, beds: 3, light: { r: 3, to: t }, n: { grade: 'sound' }, door: c - 1 }), thing('hands', 'fire', c + WIDE, { town: T, light: { r: 7, to: burns ? t + 9 * HOUR : t } }), thing('hands', 'cart', c - WIDE, { town: T, room: 8, pull: 1, puller: null, holds: {} }),
    thing('homes', 'barrel', c + 2, { town: T, holds: { water: 1 }, room: 8 }), heap({ wood: 3 }, c + WIDE + 1), thing('boar', 'bush', c, { n: { left: 2 } }), move(p.a, c), move(p.b, c - WIDE - 1)); p.set(p.a, { load: {}, hand: null, health: 10, worn: false, wetTo: 0 }); G.forget(p.w); return p;
}
const STATES = { empty: {}, wood: { load: { wood: 2 } }, torch: { hand: 'torch' }, hurt: { health: 3 }, worn: { worn: true } };
/** What a sensible person does first. */
function first(where, hour, state) {
  if (hour === 'night') return ['homes/lie']; if (state === 'worn') return ['homes/lie']; if (state === 'wood') return ['hands/put', 'boar/hurdle']; return where === 'ring' ? ['hands/lift', 'boar/pick'] : ['hands/lift', 'boar/pick'];
}
const crowded = (seed) => {
  let n = 0; let most = 0; let ring = 0; const sizes = [];
  for (const where of ['tree', 'ring']) for (const hour of Object.keys(HOURS)) for (const [state, set] of Object.entries(STATES)) {
    const p = scene(seed, where, hour, true); if (!p) continue; p.set(p.a, structuredClone(set)); if (where === 'ring') ring = 1; const label = `${where}, ${hour}, ${state}`; const { near: l, make } = see(p); const got = `${label}: ${list(p, l)}`;
    if (!first(where, hour, state).includes(l[0]?.act.kind) || l[0].whyNot || (l[0].give?.d.at === null)) return { bad: `the first is wrong. ${got}` };
    if (l.filter((o) => (o.rank ?? 5) < 40).length > 6) return { bad: `${l.length} at once. ${got}` }; const read = l.map((o) => `${G.words(o.say)}|${target(p, o)}`); const twice = read.find((x, i) => read.indexOf(x) !== i); if (twice) return { bad: `twice "${twice}". ${got}` };
    if (l.some((o) => o.make) || make.some((o) => !o.make)) return { bad: `on the wrong side. ${got}` }; const gray = l.findIndex((o) => o.whyNot); if (gray >= 0 && l.slice(gray).some((o) => !o.whyNot) && l[gray].whyNot.key !== 'hands/full') return { bad: `a gray one before one that can be pressed. ${got}` };
    if (list(p, see(p).near) !== list(p, l)) return { bad: `not steady. ${got}` }; n++; most = Math.max(most, l.length); sizes.push(l.length);
    /* the order goes by what the parts say of an offer, and by no name of theirs */ const blind = p.offers(p.a).map((o, i) => ({ ...o, i, act: { ...o.act, kind: 'x/y', trade: undefined }, ...(o.give ? { give: { ...o.give, k: 'x/y' } } : {}) })); const all = p.offers(p.a); const s = G.shown(p.w, p.p(p.a), blind, null); if (list(p, [...s.near, ...s.make].map((o) => all[o.i])) !== list(p, [...l, ...make])) return { bad: `another order without the names. ${got}` };
  } return { n, most, ring };
};
/** Danger and need: before bed, and before everything else. */
const need = (seed) => {
  const p = scene(seed, 'tree', 'night', false); if (!p) return { bad: 'no place' }; if (see(p).near[0]?.act.kind !== 'homes/lie') return { bad: `in the dark by a bed: ${list(p, see(p).near)}` };
  p.w.slices.wolves[L].who = { [p.a]: 12 }; p.set(p.a, { load: { wood: 1 } }); const g = see(p); const l = g.near; if (!['hands/relight', 'night/feed'].includes(l[0]?.act.kind) || l[0].whyNot) return { bad: `a wolf growls: ${list(p, l)}` };
  if (!g.make[0]?.act.kind.startsWith('night/')) return { bad: `a wolf growls, and first to be made is ${name(g.make[0])}` }; p.w.slices.wolves[L].who = {};
  for (const hour of ['day', 'dusk', 'night']) { const q = scene(seed, 'tree', hour, true); const c = q.at(q.a); q.put(...[...G.thingsOf(q.w, L)].filter((x) => (x.beds || x.kind === 'hands/fire') && G.apart2(x.at, c) <= 25).map((x) => [x.kind.split('/')[0], { do: 'gone', id: x.id }])); for (const x of G.thingsOf(q.w, L, 'hands/fire')) x.light.to = -1; /* where they lie is no place to lie */ q.put(['life', { do: 'hurt', who: q.b, n: 9, how: { key: 'life/lay-out' } }]); if (see(q).near[0]?.act.kind !== 'life/carry') return { bad: `somebody is down, ${hour}: ${list(q, see(q).near)}` }; } return {};
};

/** Beside a full store with a cart in the hand: everything in it can be had, and the cart can be let go of. */
const plenty = (seed) => {
  const p = scene(seed, 'tree', 'day', true); if (!p) return { bad: 'no place' }; const all = ['wood', 'food', 'meat', 'stone', 'hide', 'withies', 'oil', 'iron']; p.store().holds = Object.fromEntries(all.map((g) => [g, 3])); p.press('hands/hitch'); if (!p.me.pulls) return { bad: 'no cart in the hand' }; p.set(p.a, { load: { wood: 1 } });
  const l = see(p).near; const no = all.filter((g) => !l.some((o) => o.act.kind === 'hands/lift' && o.give.d.what === g)); if (no.length) return { bad: `${no} cannot be had: ${list(p, l)}` }; for (const k of ['hands/unhitch', 'hands/put down']) if (!l.some((o) => name(o) === k)) return { bad: `no ${k}: ${list(p, l)}` };
  p.press('hands/unhitch'); if (p.me.pulls || G.full(p.w, p.me)) return { bad: 'still at the cart, or full' }; const h = see(p).near; return h.some((o) => name(o) === 'hands/put down') ? {} : { bad: `one wood in the arms and nowhere to put it down: ${list(p, h)}` };
};

/* ---- one act after another ---- */
/** Out in the open, with nothing about but what a row lays there. */
const bare = (p) => { const s = surveyFor(p.w.seed).places; return p.near(s.home, (i) => G.apart2(i, s.home) > 200 && G.apart2(i, s.camp) > 144 && !G.thingsOf(p.w, L, 'life/store').some((x) => G.apart2(x.at, i) <= 100) && (s.thicket === undefined || G.apart2(i, s.thicket) > 256) && open(p, i) && !treeBy(p, i, 9) && !G.offers.hands.stonesOf(p.w, L).some((x) => G.apart2(x, i) <= 5) && !G.offers.trade.rocks(p.w, L).some((r) => G.apart2(r.at, i) <= 9)); };
const after = (seed) => {
  const p = new Play(seed).alone(); p.to(9); const c = bare(p); if (c === null) return { skip: 1 }; const back = G.worldText(p.w); const from = (...e) => { p.w = G.worldFrom(back); p.log = []; p.put(...e); }; const then = (o) => see(p, o.give?.k ?? o.act.kind).near;
  from(move(p.a, c), heap({ wood: 4 }, c + 1)); let o = p.press('hands/lift'); let l = then(o); if (name(l[0]) !== 'hands/put down') return { bad: `after picking up: ${list(p, l)}` };
  o = p.press(l[0]); l = then(o); if (l[0]?.act.kind === 'hands/lift' && l.length > 1) return { bad: `after putting down: ${list(p, l)}` };
  from(move(p.a, c), heap({ wood: 4 }, c + 1), thing('homes', 'site', c + 2, { town: T, holds: {}, room: 12, n: { built: 0 } }), thing('hands', 'cart', c - 2, { town: T, room: 8, pull: 1, puller: null, holds: {} }), thing('hands', 'fire', c + 2 * WIDE, { town: T, light: { r: 7, to: 0 } })); o = p.press('hands/lift'); l = then(o); const goes = l.slice(0, 4).map(name).join(); if (goes !== 'homes/stack,hands/put,hands/relight,hands/put down') return { bad: `after picking up by a house, a cart and a fire: ${list(p, l)}` };
  l = see(p, null).near; if (!['homes/stack', 'hands/put'].includes(name(l[0]))) return { bad: `they come with wood to a house: ${list(p, l)}` };
  const tree = p.near(c, (i) => G.openAt(p.w, L, i) && treeBy(p, i, 2) && letter(p, i) === '.' && G.apart2(i, p.store().at) > 36); from(move(p.a, tree)); p.set(p.a, { hand: 'axe', load: {} }); o = p.press('hands/fell'); l = then(o); if (name(l[0]) !== 'hands/lift' || l[0].give.d.what !== 'wood') return { bad: `after a tree: ${list(p, l)}` };
  p.press(l[0]); if ((p.me.load.wood ?? 0) === 2 && p.offers().some((x) => x.act.kind === 'hands/fell')) { l = see(p, null).near; const i = l.findIndex((x) => name(x) === 'hands/put down'); if (i < 0 || l[i + 1]?.act.kind !== 'hands/fell' || l[i + 1].whyNot?.key !== 'hands/full' || !l.slice(0, i).every((x) => x.uses)) return { bad: `full arms at a tree: ${list(p, l)}` }; p.press(l[i]); l = see(p, 'hands/put').near; const f = l.findIndex((x) => x.act.kind === 'hands/fell' && !x.whyNot); if (f < 0 || l.slice(0, f).some((x) => x.whyNot || x.act.kind === 'hands/lift')) return { bad: `hands free at a tree: ${list(p, l)}` }; }
  const bank = p.near(c, (i) => G.openAt(p.w, L, i) && '.w'.includes(letter(p, i)) && [1, -1, WIDE, -WIDE].some((d) => '~='.includes(letter(p, i + d) ?? '#'))); from(move(p.a, bank), thing('homes', 'barrel', bank + 1, { town: T, holds: {}, room: 8 })); o = p.press('homes/draw'); if (!o) return { bad: 'no water to draw' }; l = then(o); if (name(l[0]) !== 'homes/pour') return { bad: `after water: ${list(p, l)}` };
  from(move(p.a, c), thing('hands', 'fire', c + 1, { town: T, light: { r: 7, to: 0 } })); p.set(p.a, { load: { wood: 1 } }); o = p.press('hands/relight'); l = then(o); if (l.some((x) => x.act.kind === 'hands/relight' || x.act.kind === 'night/feed')) return { bad: `it burns high: ${list(p, l)}` }; return {};
};

/* ---- what is made anywhere ---- */
const RICH = { wood: 40, hide: 6, stone: 8, withies: 12 }; const MADE = { 'hands/fire': 'hands/fire', 'hands/plant': 'hands/sapling', 'night/post': 'night/post', 'homes/mark': 'homes/site', 'jobs/well': 'jobs/well', 'jobs/longhouse': 'jobs/longhouse' }; const HOLDS = { 'hands/axe': (q) => G.has(q, 'axe'), 'hands/spear': (q) => G.has(q, 'spear'), 'hands/pickaxe': (q) => G.has(q, 'pickaxe'), 'hands/mallet': (q) => G.has(q, 'mallet'), 'jobs/bow': (q) => G.has(q, 'bow'), 'hands/sack': (q) => q.hand === 'sack', 'hands/pack': (q) => q.back === 'pack', 'work/yoke': (q) => q.back === 'yoke', 'night/torch': (q) => q.hand === 'torch', 'night/sticks': (q) => q.hand === 'torch' };
/** A mark is one kind for all that can be marked: which of them. */
const what = (o) => (o.act.kind === 'homes/mark' ? o.give.d.what : null); const isIt = ([kind, w]) => (o) => o.act.kind === kind && what(o) === w && !!o.make;
/** Somebody with everything beside them, who can do all of it that belongs to one trade. Nobody is a master in two. */
const rich = (p, c, job = 'builder') => p.put(move(p.a, c), heap(RICH, c + 2)).set(p.a, { load: { wood: 1, withies: 1, stone: 1, seed: 1 }, hand: null, back: null, aim: job, practice: { hunter: 48, builder: 48, [job]: 480 } });
/** Refused only because it belongs to another trade. */
const others = (o, job) => { const m = /^jobs\/(only|best|level)-(\w+)$/.exec(o?.whyNot?.key ?? ''); return !!m && m[2] !== job; };
/** Press it, and jump over most of the work. */
const make = (p, o, on) => { if (on === undefined) p.send(o); else p.give(o.give.k, { ...o.give.d, at: on }); p.run(1); if (!p.me.plan) return false; while (p.me?.plan?.steps[0].do === 'go') p.run(1); const s = p.me?.plan?.steps[0]; if (s?.do === 'act') { p.w.done[G.doneKey(p.me, s.act)] = Math.max(0, s.act.need * 100 - 1000); for (let i = 0; i < 200 && p.me.plan; i++) p.run(1); } return true; };
const fresh = (p, was, kind) => Object.values(p.w.things).filter((x) => !was.has(x.id) && x.kind === kind);
const made = (seed) => {
  const p = new Play(seed).alone(); const c = bare(p); if (c === null) return { skip: 1 }; let n = 0; let none = 0; const seen = new Set();
  for (const hour of [10, 21]) {
    p.to(hour); const back = G.worldText(p.w); rich(p, c); const all = p.offers().filter((o) => o.make); p.w = G.worldFrom(back); p.set(p.a, { load: {} }); p.put(move(p.a, c)); const poor = p.offers(); // with nothing at all they are there too, and say what is missing
    for (const o of all) { if (o.act.kind === 'hands/sack') continue; const q = poor.find(isIt([o.act.kind, what(o)])); if (o.act.kind === 'jobs/well' && !q) continue; if (!q) return { bad: `${o.act.kind} is not there without its goods` }; if (o.cost && o.act.kind !== 'homes/mark' && !q.whyNot) return { bad: `${o.act.kind} for nothing` }; if (o.act.kind === 'homes/mark' && (q.whyNot || JSON.stringify(q.cost) !== JSON.stringify({ [G.BUILDS[what(o)].of]: G.BUILDS[what(o)].n }))) return { bad: `a mark for a ${what(o)} with empty hands: ${q.whyNot?.key}, ${JSON.stringify(q.cost)}` }; }
    const left = []; const list = [...all.map((o) => [o.act.kind, what(o)]), ...(hour === 21 ? [['night/sticks', null]] : [])]; /* once with each trade: the second makes what the first could not */
    for (const job of ['builder', 'hunter']) for (const which of job === 'builder' ? list : left) { const [kind, w] = which;
      p.w = G.worldFrom(back); p.log = []; rich(p, c, job); if (kind === 'night/post') p.set(p.a, { load: { wood: 2 } }); if (kind === 'night/sticks') p.set(p.a, { load: {} }); const o = p.offers().find(isIt(which)); if (job === 'builder' && others(o, job)) { left.push(which); continue; } if (o?.whyNot) return { bad: `${kind} with everything at hand: ${o.whyNot.key}` }; if (o?.make === 'spot' && p.spot(o) === null) { if (w !== 'house' && kind !== 'jobs/longhouse') return { bad: `${kind} ${w ?? ''} fits nowhere near` }; seen.add(w ?? kind); none++; continue; } /* a house may be too far from home there */
      const was = new Set(Object.keys(p.w.things)); make(p, o); if (HOLDS[kind] ? !HOLDS[kind](p.me) : !fresh(p, was, MADE[kind]).length) return { bad: `${kind} ${w ?? ''} is not made` }; if (w && fresh(p, was, MADE[kind])[0].n.what !== w) return { bad: `a ${w} was marked, and it is another thing` }; seen.add(w ?? kind); n++;
    } p.w = G.worldFrom(back); p.log = [];
  } const no = [...Object.keys({ ...MADE, ...HOLDS }).filter((k) => k !== 'homes/mark'), ...Object.keys(G.BUILDS).filter((k) => !G.BUILDS[k].plan)].filter((k) => !seen.has(k)); const drawn = Object.keys(G.BUILDS).filter((k) => G.BUILDS[k].plan && seen.has(k)); if (drawn.length) return { bad: `a second button for what is drawn: ${drawn}` }; return no.length ? { bad: `never offered: ${no}` } : { n, none };
};
/** A spot that will do gets it, and one that will not says why and gets nothing. */
const spots = (seed) => {
  const p = new Play(seed).alone(); const c = bare(p); if (c === null) return { skip: 1 }; const back = G.worldText(p.w); let yes = 0; let no = 0;
  for (const [kind, w] of Object.keys(MADE).flatMap((k) => (k === 'homes/mark' ? Object.keys(G.BUILDS).filter((w) => !G.BUILDS[w].plan).map((w) => [k, w]) : [[k, null]]))) { const d = w ? { what: w } : undefined;
    p.w = G.worldFrom(back); rich(p, c); if (kind === 'night/post') p.set(p.a, { load: { wood: 2 } }); const part = G.PARTS[kind.split('/')[0]].part; const l = []; for (let i = seed; l.length < 60 && i < 9000; i += 53) { const u = (i % 23) - 11; const v = (Math.floor(i / 23) % 23) - 11; const x = c + v * WIDE + u; if (x >= 0 && x < WIDE * G.HIGH) l.push(x); } const good = l.filter((x) => !part.fits(p.w, p.me, kind, x, d)).slice(0, 3); const ill = l.filter((x) => part.fits(p.w, p.me, kind, x, d)).slice(0, 3); const mid = G.worldText(p.w);
    for (const [cells, fits] of [[good, true], [ill, false]]) for (const x of cells) {
      p.w = G.worldFrom(mid); p.log = []; const o = p.offers().find((q) => isIt([kind, w])(q) && !q.whyNot); if (!o) return { bad: `${kind} is not offered` }; const was = new Set(Object.keys(p.w.things)); const did = make(p, o, x); const got = fresh(p, was, MADE[kind]);
      if (fits && !got.some((y) => (kind === 'jobs/well' ? G.apart2(y.at, x) <= 2 : y.at === x))) return { bad: `${kind} fits at ${x} from ${c} and is not built there` }; if (!fits && (did || got.length)) return { bad: `${kind} does not fit at ${x} (${part.fits(p.w, p.me, kind, x, d)?.key}) and something is done` }; if (fits) yes++; else no++;
    }
  } return { yes, no };
};
/** What is made anywhere is there wherever they stand, and what is a button is gone somewhere else. */
const sides = (seed) => {
  for (const where of ['tree', 'ring']) {
    const p = scene(seed, where, 'day', true); if (!p) continue; p.set(p.a, { load: { wood: 1 } }); const { make: m } = see(p); const l = p.offers().filter((o) => !o.make); const c = bare(p); if (c === null) return { skip: 1 }; p.put(move(p.a, c)); const there = p.offers();
    for (const o of m) if (!there.some((x) => x.make && x.act.kind === o.act.kind)) return { bad: `${o.act.kind} hangs on the spot` }; for (const o of l) if (name(o) !== 'hands/put down' && there.some((x) => x.act.kind === o.act.kind && x.give?.d.at !== null)) return { bad: `${o.act.kind} is there anywhere` };
  } return {};
};

/* ---- a tool they have with them ---- */
const belt = (seed) => {
  const p = new Play(seed).alone(); p.to(9); const s = surveyFor(seed).places; const wood = p.near(s.home, (i) => letter(p, i) === 'w' && G.apart2(i, s.home) > 100 && G.openAt(p.w, L, i)); const [x] = G.offers.deer.nearest(p.w, L, 'h', s.home); if (!x) return { bad: 'no deer' }; const by = G.deer.whereAt(p.w, x).c; const c0 = p.near(by, (i) => G.apart2(i, by) >= 9 && G.openAt(p.w, L, i)); p.put(move(p.a, c0)); const hunt = () => p.offers().find((o) => o.act.kind === 'deer/throw'); if (hunt() && !hunt().whyNot) return { bad: 'a hunt with nothing' };
  if (JSON.stringify(p.me).includes('belt')) return { bad: 'a belt with nothing on it' };
  for (const tool of ['spear', 'bow']) { p.set(p.a, { hand: 'torch', belt: [tool], load: {} }); if (!hunt() || hunt().whyNot) return { bad: `a ${tool} on the belt: ${hunt()?.whyNot.key}` }; const q = G.worldFrom(G.worldText(p.w)); if (q.people[p.a].belt?.[0] !== tool) return { bad: 'the belt is not in the save' }; p.set(p.a, { load: { wood: 2 } }); if (hunt().whyNot?.key !== 'hands/full') return { bad: `with full arms: ${hunt().whyNot?.key}` }; const l = see(p).near; const i = l.findIndex((o) => name(o) === 'hands/put down'); if (i < 0 || l[i + 1]?.whyNot?.key !== 'hands/full') return { bad: `not beside each other: ${list(p, l)}` }; }
  p.put(move(p.a, wood)); p.set(p.a, { hand: 'spear', load: { wood: 1 } }); delete p.me.belt; p.press('night/torch'); if (p.me.hand !== 'torch' || !G.has(p.me, 'spear')) return { bad: 'a torch, and the spear is gone' };
  const t = p.w.lands[L].survey.trees.find((x) => G.openAt(p.w, L, x[1]) && G.sideOf(p.w, L, x[1]) === 'h' && G.apart2(x[1], p.at(p.a)) < 900); const act = { kind: 'hands/fell', on: t[1], need: 120, data: t[0], trade: 'builder' }; for (const n of [2, 1]) { p.put(move(p.b, t[1])); p.set(p.b, { by: null, ate: 1e9, load: { food: n }, belt: ['axe'], plan: { from: 'hands', why: { key: 'hands/wood' }, steps: [{ do: 'act', act }], gone: 0, start: t[1] } }); G.forget(p.w); const food = p.bag.flow.food ?? 0; for (let i = 0; i < 400 && p.p(p.b).plan?.steps[0]?.act?.on === t[1]; i++) p.run(1); if (p.w.lands[L].felled.includes(t[0]) !== (n === 1)) return { bad: n === 1 ? 'somebody with room for it never cuts it' : 'cut with full hands' }; if ((p.bag.flow.food ?? 0) !== food) return { bad: 'what they carried is gone' }; } return {};
};

/* ---- what costs health, what they have in the arms, what is for carts ---- */
/** On his ground by a bush: what may cost health is not the first while anything harmless can be pressed. On the grass with food or wood: what makes it safe. And sent to a bush from outside they stop on the grass before it. */
const dear = (seed) => {
  const p = new Play(seed).met(); p.alone(); at(p, 10); const bushes = G.thingsOf(p.w, L, 'boar/bush'); if (!bushes.length) return { skip: 1 }; const home = p.store().at; let his = 0;
  for (const x of bushes) {
    const c = G.offers.boar.before(p.w, L, home, x.at); if (!G.openAt(p.w, L, c) || G.offers.boar.minds(p.w, L, c)) return { bad: `sent to a bush they go onto his ground, to ${c}` }; if (G.apart2(c, x.at) > 36 && G.reach(p.w, L, home, x.at)) return { bad: `they stop ${G.apart2(c, x.at)} off` }; if (!G.offers.boar.minds(p.w, L, x.at) && c !== x.at) return { bad: 'they stop where there is no need' };
    p.put(move(p.a, x.at)); p.set(p.a, { load: {}, hand: null, health: 10 }); p.put(heap({ stone: 1 }, p.at(p.a) + 1)); const l = see(p).near; const pick = l.find((o) => o.act.kind === 'boar/pick'); if (!pick?.hurts) continue; his++; if (l[0].hurts && l.some((o) => !o.hurts && !o.whyNot)) return { bad: `first what costs health: ${list(p, l)}` }; if (!G.words(pick.say, true) && !pick.say.with?.n) return { bad: 'the price is not said' };
  }
  p.set(p.a, { load: { wood: 1 } }); let ring = null; for (let i = 0; i < WIDE * G.HIGH && ring === null; i++) if (G.apart2(i, bushes[0].at) <= 200 && G.openAt(p.w, L, i) && !G.offers.boar.minds(p.w, L, i)) { p.put(move(p.a, i)); if (p.offer('boar/hurdle')) ring = i; } if (ring !== null) { p.put(move(p.a, ring)); p.set(p.a, { load: { wood: 1 } }); const l = see(p).near; if (l.find((o) => o.act.kind !== 'river/lay')?.act.kind !== 'boar/hurdle') return { bad: `by the ring with wood: ${list(p, l)}` }; }
  return { his };
};
/** At dusk with wood in the arms, a house that is being built and a bed at hand: first the wood, then the bed. Deep in the night the bed. Without anything in the arms the bed. */
const laden = (seed) => {
  for (const [hour, load, want] of [[18, { wood: 2 }, 'homes/stack'], [19, { wood: 2 }, 'homes/stack'], [21, { wood: 2 }, 'homes/lie'], [19, {}, 'homes/lie']]) for (const worn of [true, false]) {
    const p = new Play(seed).met(); p.alone(); const c = placesOf(p).tree; at(p, hour); p.put(thing('homes', 'house', c - 2, { town: T, beds: 3, light: { r: 3, to: -1 }, n: { grade: 'sound' }, door: c - 1 }), thing('homes', 'site', c + 2, { town: T, holds: { wood: 1 }, room: 12, n: { built: 3 }, door: c + 1 }), move(p.a, c)); p.set(p.a, { load, hand: null, worn, health: 10 }); G.forget(p.w); const l = see(p).near;
    if (l[0]?.act.kind !== want) { if (want === 'homes/lie' && !worn && hour === 19 && l[0]?.act.kind === 'homes/build') continue; return { bad: `at ${hour} with ${JSON.stringify(load)}, worn ${worn}: ${list(p, l)}` }; } if (load.wood && hour < 20 && worn && l[1]?.act.kind !== 'homes/lie' && l[1]?.act.kind !== 'hands/put') return { bad: `the bed is not second at ${hour}: ${list(p, l)}` };
  } return {};
};
/** A way for carts is the last thing to do as long as there is no cart, and none of the last with one. */
const paths = (seed) => {
  const p = new Play(seed).met(); p.alone(); at(p, 10); const { gap } = surveyFor(seed); let c = null; for (const x of gap.cells) for (let d = -3; d <= 3 && c === null; d++) for (const i of [x + d, x + d * WIDE]) if (c === null && G.openAt(p.w, L, i)) { p.put(move(p.a, i)); if (p.offer('hands/clear')) c = i; } if (c === null) return { skip: 1 };
  p.put(heap({ stone: 1 }, c), thing('food', 'x', 0)); p.w.things = Object.fromEntries(Object.entries(p.w.things).filter(([, x]) => x.kind !== 'food/x')); const l = see(p).near.filter((o) => !o.whyNot); return l.at(-1).act.kind === 'hands/clear' || !l.some((o) => o.act.kind === 'hands/clear') ? {} : { bad: list(p, l) };
};
/** What they hold goes where it is needed before it goes on the ground, on the page as well, where a button keeps its place; late at night a bed comes before work; nobody makes a yard nicer with nothing to eat; and what is a step from a pile can reach it. */
const needed = (seed) => {
  const p = new Play(seed).met().alone(); p.to(9); const c = bare(p); if (c === null) return { skip: 1 }; /* nobody to be found stands there */ for (const x of G.thingsOf(p.w, L, 'family/loner')) delete p.w.things[x.id]; G.forget(p.w); const site = (holds) => thing('homes', 'site', c + 2, { town: T, holds, room: 12, n: { built: 0 } }); const back = G.worldText(p.w); const from = (...e) => { p.w = G.worldFrom(back); p.log = []; p.put(...e); }; const near = (last = null) => see(p, last).near;
  /* the page: what it showed first, and what it shows a second later with nobody having gone a step */
  { /* "more" has the last place to itself, whatever was pressed before */ const read = (o) => o.say.key; const o = (key, is, on = 1) => ({ act: { kind: `hands/${key}`, on }, say: { key, with: { what: key.slice(-1) } }, rank: 5, is }); const all = ['a', 'b', 'c', 'd'].flatMap((g) => [o(`lift-${g}`, 'lift'), o(`put-${g}`, 'put'), o(`lay-${g}`, 'lay')]); let twice = 0, more = 0, lost = 0;
    for (let k = 0; k < 400; k++) { const s = G.makeSteady(read, 5); let t = 0; let z = k * 7919 + 1; const next = (n) => { z = (z * 48271) % 2147483647; return z % n; }; for (let i = 0; i < 30; i++) { const l = all.filter(() => next(5) < 2); t += 1000; const b = s.show(l, { t, pressed: false, hidden: false, anew: true, went: next(3) === 0 }); if (b.rest.length) { more++; if (b.own[4]) twice++; } if (l.some((x) => !b.own.includes(x) && !b.rest.includes(x))) lost++; const p = b.own.filter(Boolean); if (p.length) s.did(p[next(p.length)]); } }
    if (twice || lost || more < 1000) return { bad: `"more" ${more} times, ${twice} times in one place with another button, ${lost} times something missing` }; }
  { /* one that goes and comes back within a short while has its place again, also after some steps */ const read = (o) => o.say.key; const o = (key) => ({ act: { kind: `hands/${key}`, on: 1 }, say: { key }, rank: 5 }); const s = G.makeSteady(read, 6); const l = ['a', 'b', 'c', 'd', 'e'].map(o); const show = (all, t, went = false) => s.show(all, { t, pressed: false, hidden: false, anew: went, went }).own.map((x) => (x ? read(x) : '-')).join(''); const was = show(l, 0, true); show(l.filter((x) => !'cd'.includes(x.say.key)), 1000, true); const now = show(l.filter((x) => x.say.key !== 'c'), 3000, true); if (was.indexOf('d') !== now.indexOf('d')) return { bad: `a button came back to another place: ${was}, then ${now}` }; }
  { /* what costs health does nothing for longer in a place where something else was a moment ago: a slow hand is still on its way there */ const read = (o) => o.say.key; const o = (key, hurts) => ({ act: { kind: `hands/${key}`, on: 1 }, say: { key }, rank: 5, ...(hurts ? { hurts } : {}) }); const s = G.makeSteady(read, 3); const show = (all, t) => s.show(all, { t, pressed: false, hidden: false, anew: false }); const a = o('a'), b = o('b'), c = o('c'), bad = o('bad', 1); show([a, b, c], 0); for (let t = 2000; t < 2700; t += 50) show([a, bad, c], t); const at = show([a, bad, c], 2700).own.findIndex((x) => x === bad); let turned = null; for (let t = 2000; t < 6000 && at > 0; t += 50) if (s.key(at, t) === bad) { turned = t; break; } if (at < 1 || turned === null || turned < 3500) return { bad: `a place turned into what costs health, and ${turned === null ? 'it can never be pressed' : `it does so after ${(turned - 2350) / 1000} s`} (place ${at})` }; }
  const page = (before, after) => { const s = G.makeSteady((o) => G.words(o.say), 6); s.show(before, { t: 0, pressed: false, hidden: false, anew: true }); for (let t = 100; t < 1500; t += 100) s.show(after, { t, pressed: false, hidden: false, anew: false }); return s.show(after, { t: 1500, pressed: false, hidden: false, anew: false }).own[0]; };
  from(move(p.a, c)); p.set(p.a, { load: { wood: 2 } }); const alone = near('lift'); if (name(alone[0]) !== 'hands/put down') return { bad: `wood in the arms and nothing near: ${list(p, alone)}` };
  from(move(p.a, c), site({}), heap({ wood: 6 }, c - 1)); p.press('hands/lift'); for (const last of ['lift', null]) { const l = near(last); if (l[0]?.act.kind !== 'homes/stack') return { bad: `wood beside a house, after ${last}: ${list(p, l)}` }; const o = page(alone, l); if (o?.act.kind !== 'homes/stack') return { bad: `on the page beside a house: ${name(o)}` }; }
  const S = p.store(); from(move(p.a, S.at)); for (const x of Object.values(p.w.things)) if (x.holds) delete x.holds.food; let l = near(); if (l[0]?.act.kind === 'work/yard' && !l[0].whyNot) return { bad: `nothing to eat: ${list(p, l)}` };
  from(thing('hands', 'heap', c, { town: T, holds: { wood: 10 } }), move(p.a, c + 2 * WIDE + 2)); p.set(p.a, { load: { food: 1 } }); if (G.openAt(p.w, L, c + 2 * WIDE + 2) && !near().some((o) => o.act.kind === 'hands/lift' && o.say.with.what === 'wood' && !o.whyNot)) return { bad: `a step from ten wood: ${list(p, near())}` };
  from(move(p.a, c), site({ wood: 4 }), thing('homes', 'house', c + 6, { town: T, beds: 3, n: { grade: 'sound' }, door: c + 6 })); const day = near(); if (day[0]?.act.kind !== 'homes/build') return { bad: `by day beside a house with wood in it: ${list(p, day)}` }; p.to(23); p.put(move(p.a, c)); p.set(p.a, { load: {}, worn: false }); l = near('work'); if (l[0]?.act.kind !== 'homes/lie') return { bad: `at night beside a house: ${list(p, l)}` }; const o = page(day, l); if (o?.act.kind !== 'homes/lie') return { bad: `at night on the page: ${name(o)}` };
  from(move(p.a, S.at)); { const x = p.store(); x.holds = { ...x.holds, food: 4 }; p.set(p.a, { load: {} }); const was = G.larderOf(p.w, T); const lift = p.offer('hands/lift', (q) => q.act.on === x.id && q.say.with.what === 'food'); const small = G.small(lift.say); p.press(lift); const took = p.me.load.food; if (small !== `${took} of 4`) return { bad: `it takes ${took} of 4 and says "${small}"` }; const now = G.larderOf(p.w, T); if (now.has !== was.has || now.day !== was.day) return { bad: `${was.has} meals, and with some of them in the arms ${now.has}` }; }
  const { thicket } = surveyFor(seed).places; if (thicket === undefined) return {}; from(); p.to(19); p.set(p.a, { load: { food: 1 } }); const at = []; for (let v = -8; v <= 8; v++) for (let u = -8; u <= 8; u++) { const i = thicket + v * WIDE + u; if (G.openAt(p.w, L, i) && !G.offers.boar.minds(p.w, L, i)) at.push(i); } for (const i of at) { p.put(move(p.a, i)); if (!p.offer('boar/feed')) continue; for (const last of ['lift', null]) { l = near(last); if (l.findIndex((x) => x.act.kind === 'boar/feed') > l.findIndex((x) => name(x) === 'hands/put down')) return { bad: `food beside the boar: ${list(p, l)}` }; if (name(page(alone, l)) === 'hands/put down') return { bad: `on the page beside the boar: ${list(p, l)}` }; } return { boar: 1 }; } return {};
};
/** Beside a house that is being built. What it lacks is said, and bringing to it and building come before the next tree. From one piece of work to the next no button that is still there leaves its place, and no other one comes where the one before was pressed. */
const beside = (seed) => {
  const p = new Play(seed).met(); p.alone(); const c = placesOf(p).tree; at(p, 10); p.put(thing('homes', 'site', c + 2, { town: T, holds: {}, room: 12, n: { built: 3 }, door: c + 1 }), move(p.a, c)); p.set(p.a, { load: {}, hand: 'axe', health: 10, worn: false }); const x = G.thingsOf(p.w, L, 'homes/site')[0]; G.forget(p.w);
  const read = (o) => G.words(o.say); const s = G.makeSteady(read, 5); let t = 0; let went = true; let was = null; let moved = null; let took = null; const page = () => { t += 1000; s.show([], { t, pressed: false, hidden: true, anew: false }); const l = see(p, 'homes/build').near; const now = s.show(l, { t: t + 100, pressed: false, hidden: false, anew: true, went }).own.map((o) => o && read(o)); went = false;
    if (was) { was.forEach((k, i) => { if (k && now.includes(k) && now[i] !== k) moved ??= `${k} went from place ${i} to ${now.indexOf(k)}`; }); /* one that matters least may go behind More for one that matters more */ if (was[0] === 'Add wood' && now[0] === 'Cut down tree') took = 'a tree is cut where wood was added'; } was = now; return l; };
  const place = (l, kind) => l.findIndex((o) => o.act.kind === kind); const before = (l, kind) => { const a = place(l, kind), b = place(l, 'hands/fell'); return a >= 0 && b >= 0 && a < b; };
  let l = page(); if (l[place(l, 'homes/build')]?.whyNot?.key !== 'homes/needs-first' || !before(l, 'homes/build')) return { bad: `no wood at it: ${list(p, l)}` }; if (!read(l[place(l, 'homes/build')])) return { bad: 'it says nothing' };
  p.set(p.a, { load: { wood: 1 } }); l = page(); if (l[0]?.act.kind !== 'homes/stack' || !before(l, 'homes/stack')) return { bad: `one wood in the hands: ${list(p, l)}` };
  p.set(p.a, { load: {} }); x.holds = { wood: 1 }; l = page(); if (l[0]?.act.kind !== 'homes/build' || l[0].whyNot || !before(l, 'homes/build')) return { bad: `wood at it: ${list(p, l)}` };
  const had = Number(x.n.built); p.press('homes/build', undefined, 0); for (let i = 0; i < 1200 && Number(x.n.built) === had; i++) p.run(1); if (Number(x.n.built) !== had + 1) return { bad: 'it is pressed, and nothing is built' };
  for (const wood of [0, 1, 0, 2, 0]) { x.holds = wood ? { wood } : {}; page(); } return moved || took ? { bad: moved ?? took } : {};
};
/** What takes something away again is never a button at once: only behind More. */
const away = (seed) => {
  const p = new Play(seed).met(); p.alone(); const c = bare(p); if (c === null) return { skip: 1 }; at(p, 10); const back = G.worldText(p.w); let n = 0;
  for (const [kind, more, k] of [['homes/shelter', { n: {} }, 'homes/take-away'], ['life/store', { holds: {}, room: 8, n: { basket: 1 } }, 'homes/take-away'], ['homes/barrel', { holds: {}, room: 40 }, 'homes/take-away'], ['homes/site', { holds: {}, room: 8, n: { what: 'shelter', built: 0 } }, 'homes/clear'], ['hands/fire', { light: { r: 7, to: -1 } }, 'hands/fire-away']]) {
    p.w = G.worldFrom(back); p.log = []; const [part, name0] = kind.split('/'); p.put(thing(part, name0, c + 1, { town: T, ...more }), move(p.a, c)); p.set(p.a, { load: {}, hand: null }); G.forget(p.w); const l = see(p).near; const b = G.makeSteady((o) => G.words(o.say), 5).show(l, { t: 0, pressed: false, hidden: false, anew: true });
    if (b.own.some((o) => o?.act.kind === k)) return { bad: `${k} is a button of its own beside ${kind}` }; if (!b.rest.some((o) => o.act.kind === k)) return { bad: `${k} is not behind More beside ${kind}: ${list(p, l)}` }; n++;
  } return { n };
};
/** Whatever they have in the arms can be laid down, each kind of it, however much else there is to do there. */
const letGo = (seed) => {
  const p = new Play(seed).alone(); at(p, HOURS.day); const s = surveyFor(seed).places; const c = p.near(s.home, (i) => open(p, i) && treeBy(p, i, 5)); if (c === null) return { skip: 1 }; let n = 0;
  p.put(move(p.a, c), thing('hands', 'fire', c + 1, { town: T, light: { r: 7, to: p.w.t + 600 } }), heap({ food: 1 }, c - 1), thing('homes', 'barrel', c + WIDE, { town: T, holds: { water: 4 }, room: 20 }), thing('homes', 'site', c - 2, { town: T, holds: { wood: 2 }, room: 10, n: { built: 0 } }), thing('life', 'store', c + 2 * WIDE, { town: T, holds: { food: 4, wood: 3, hide: 1 }, room: 60 }));
  for (const load of [{ stone: 1, wood: 1 }, { stone: 1, withies: 2, food: 1 }, { food: 1, wood: 1 }]) { p.set(p.a, { load, hand: 'axe', belt: undefined }); p.run(1); const l = see(p).near; for (const g of Object.keys(load)) if (!l.some((o) => name(o) === 'hands/put down' && o.give.d.what === g)) return { bad: `${JSON.stringify(load)}: the ${g} cannot be laid down: ${list(p, l)}` }; n++; } return { n };
};
/* ---- the first day out in the open, with all that both the beginning and the tribe have put there ---- */
const TRADES = ['builder', 'hunter', 'fisher', 'forager']; const GIFTS = { builder: 'wood', hunter: 'meat', fisher: 'fish', forager: 'food' };
/** At the edge of the woods: a bush, a stone, a basket, a fire, a shelter that is only marked, somebody to be found, and a deer three steps off. Nothing else is made yet. */
function wild(seed, hour, { trade = 'builder', asked = 0, wants = 2, far = false, holds = {} } = {}) {
  const p = new Bare(seed).met(); p.alone(); const s = surveyFor(seed).places; const stones = G.offers.hands.stonesOf(p.w, L); const by = (c, r) => stones.some((x) => G.apart2(x, c) <= r && G.sideOf(p.w, L, x) === G.sideOf(p.w, L, c));
  const c = p.near(s.home, (i) => letter(p, i) === 'w' && by(i, 5) && !G.offers.boar.minds(p.w, L, i) && [0, 1, -1, 2, -2, WIDE, -WIDE, WIDE + 1].every((d) => G.openAt(p.w, L, i + d)) && G.thingsOf(p.w, L).every((x) => G.apart2(x.at, i) > 100)); if (c === null) return null;
  at(p, HOURS[hour]); const town = p.p(p.a).town; const lone = G.thingsOf(p.w, L, 'family/loner')[0]; const x = G.thingsOf(p.w, L, 'deer/deer').find((q) => G.sideOf(p.w, L, q.at) === G.sideOf(p.w, L, c)); if (!lone || !x) return null;
  p.put(thing('life', 'store', c + 1, { town, holds: { food: 2, ...holds }, room: 10, n: { basket: 1 } }), thing('hands', 'fire', c + WIDE, { town, light: { r: 7, to: p.w.t + 11 * HOUR } }), thing('homes', 'site', c - 2, { town, holds: {}, room: 2, n: { what: 'shelter', built: 0 } }), move(p.a, c)); lone.at = c + WIDE + 1; Object.assign(lone.n, { trade, wants, asked }); delete lone.n.t0;
  Object.assign(x, { at: c }); x.n = { g: 9 }; G.touched(p.w); G.forget(p.w); const find = (far) => { const off = far ? [25, 100] : [4, 16]; for (let v = -9; v <= 9; v++) for (let u = -9; u <= 9; u++) { x.at = c + v * WIDE + u; if (!G.openAt(p.w, L, x.at)) continue; G.touched(p.w); const d = G.apart2(G.deer.whereAt(p.w, x).c, c); if (d >= off[0] && d <= off[1] && p.offersWith('spear').some((o) => o.act.kind === (far ? 'deer/sneak' : 'deer/throw'))) return x.at; } return null; }; const [close, off] = [find(false), find(true)]; if (close === null || off === null) return null; p.deer = (near) => { p.w.things[x.id].at = near ? close : off; G.touched(p.w); G.forget(p.w); }; p.deer(!far);
  p.set(p.a, { load: {}, hand: null, belt: undefined, health: 10, worn: false, wetTo: 0 }); return p;
}
class Bare extends Plain { offersWith(hand) { const q = this.p(this.a); const was = q.hand; q.hand = hand; const l = this.offers(this.a); q.hand = was; return l; } }
/** What somebody sensible does first there, by what they have. The deer is gone in a moment and whoever waits is not; what is in the arms goes where it is of use; at night they sleep. */
const WILD = [
  ['nothing', {}, 'family/ask'], ['a spear', { hand: 'spear' }, 'deer/throw'], ['a spear, and the deer further off', { hand: 'spear' }, 'family/ask', { far: true }], ['a spear on the belt and one wood', { belt: ['spear'], load: { wood: 1 } }, 'deer/throw'],
  ['sticks', { load: { withies: 8 } }, 'homes/stack'], ['raw meat', { load: { meat: 2 } }, 'hands/cook'], ['some raw meat', { load: { meat: 1 } }, 'hands/cook'], ['stones', { load: { stone: 4 } }, 'hands/put'], ['what was asked for', { load: { wood: 2 } }, 'family/give', { asked: 1 }],
  ['what was asked for, and a spear', { hand: 'spear', load: { wood: 1 } }, 'family/give' /* it is given at once, and is what they came for */, { asked: 1, wants: 1 }], ['nothing, and somebody asked already', {}, ['hands/lift', 'hands/forage', 'hands/break', 'hands/stone', 'homes/lie' /* offered from dusk on */], { asked: 1 }], ['nothing, and worn', { worn: true }, 'homes/lie'],
];
const page6 = () => G.makeSteady((o) => G.words(o.say), 5); // five squares, and the sixth is for Make
const outside = (seed) => {
  let n = 0; let most = 0;
  for (const hour of Object.keys(HOURS)) for (const [name0, set, want, o = {}] of WILD) {
    const p = wild(seed, hour, o); if (!p) return { skip: 1 }; p.set(p.a, structuredClone(set)); const { near: l, make } = see(p); const got = `${hour}, ${name0}: ${list(p, l)}`; 
        const b = page6().show(l, { t: 0, pressed: false, hidden: false, anew: true, went: true }); const own = b.own.filter(Boolean); if (own.length + Number(b.rest.length > 0) > 5 || !make.length) return { bad: `${own.length} squares, ${b.rest.length} behind More. ${got}` }; /* the page never puts first what cannot be pressed */ if (!own[0] || own[0].whyNot || ![hour === 'night' ? 'homes/lie' : want].flat().includes(own[0].act.kind)) return { bad: `the first is ${own[0] ? name(own[0]) : 'missing'}. ${got}` };
    const read = l.map((x) => G.words(x.say)); const twice = read.find((x, i) => read.indexOf(x) !== i); if (twice) return { bad: `twice "${twice}". ${got}` }; if (read.some((x) => !x)) return { bad: `one says nothing. ${got}` };
    for (const k of ['family/ask', 'deer/throw', 'deer/sneak']) if (hour !== 'night' && !G.full(p.w, p.me) /* full arms are emptied first, and there are three places for it */ && l.some((x) => x.act.kind === k && !x.whyNot) && !own.some((x) => x.act.kind === k)) return { bad: `${k} is behind More. ${got}` }; n++; most = Math.max(most, own.length + Number(b.rest.length > 0) + 1);
  } return { n, most };
};
/** Half a minute beside all of it, with nobody going a step: the deer comes near and goes, three times, the fire burns down, somebody is asked. A button that stays has its place, and under a finger nothing changes at all. */
const still = (seed) => {
  let turns = 0;
  for (const [hand, load] of [['spear', {}], ['spear', { wood: 1 }], [null, { withies: 2 }]]) {
    const p = wild(seed, 'day', { far: true }); if (!p) return { skip: 1 }; p.set(p.a, { hand, load }); const s = page6(); let was = null; let t = 0; const read = (o) => (o ? G.words(o.say) : ''); let had = '';
    for (let i = 0; i < 150; i++) { p.run(4); t += 400; if (i % 20 === 10) p.deer(i % 40 === 10); if (i === 120) { const ask = p.offer('family/ask'); if (ask) p.send(ask).run(1); } const l = see(p).near; const pressed = i % 9 > 5; const own = s.show(l, { t, pressed, hidden: false, anew: i === 0, went: i === 0 }).own.map(read); const now = own.join('|'); if (now !== had) turns++; had = now;
      if (was) { if (pressed && was.join('|') !== now) return { bad: `under a finger: ${was.join(', ')}; then ${own.join(', ')}` }; for (const [j, k] of was.entries()) if (k && own.includes(k) && own[j] !== k) return { bad: `${k} goes from place ${j} to ${own.indexOf(k)}: ${was.join(', ')}; then ${own.join(', ')}` }; } was = own; }
  } return { turns };
};
/** Whatever somebody wants: the button and the price below it name it alike, one of it and several. */
const alike = (seed) => {
  let n = 0; for (const trade of TRADES) for (const wants of [1, 2]) { const p = wild(seed, 'day', { trade, wants, asked: 1 }); if (!p) return { skip: 1 }; p.set(p.a, { load: { [GIFTS[trade]]: wants } }); const o = p.offer('family/give'); if (!o) return { bad: `nothing to give to a ${trade}` }; const said = G.words(o.say).replace(/^Give /, ''); const price = G.under(o); if (!price.startsWith(`${said} ·`)) return { bad: `"${G.words(o.say)}" and below it "${price}"` }; if (/\b1 \w+(ies|sticks)\b/.test(said) || /food/.test(said + price)) return { bad: `"${said}"` }; n++; } return { n };
};
await rows(import.meta.url, [
  ['the first day outside: a deer, a bush, a stone, a basket, a fire, a mark and somebody to be found', 30, outside, (l) => `${l.reduce((n, x) => n + (x.n ?? 0), 0)} scenes, ${l.filter((x) => x.skip).length} valleys without such a spot, ${Math.max(...l.map((x) => x.most ?? 0))} squares at most.`],
  ['all of that for half a minute, and no button moves', 30, still, (l) => `${l.filter((x) => x.skip).length} without such a spot, the squares changed ${l.reduce((n, x) => n + (x.turns ?? 0), 0)} times.`],
  ['a button and its price name a thing alike', 10, alike, (l) => `${l.reduce((n, x) => n + (x.n ?? 0), 0)} times.`],
  ['each thing in the arms can be laid down', 30, letGo],
  ['beside what is being built: wood, building, and then trees', 30, beside], ['what takes away is only behind More', 30, away, (l) => `${l.reduce((n, x) => n + (x.n ?? 0), 0)} times`],
  ['where it is needed before the ground', 30, needed, (l) => `${l.filter((x) => x.boar).length} times beside the boar.`],
  ['what may cost health is not the first', 40, dear, (l) => `${l.reduce((n, x) => n + (x.his ?? 0), 0)} times on his ground`], ['something in the arms at dusk, and a bed', 20, laden], ['a way for carts and no cart', 30, paths, (l) => `${l.filter((x) => x.skip).length} without one`],
  ['everything within reach at once, by day, at dusk, at night', 30, crowded, (l) => `${l.reduce((n, x) => n + (x.n ?? 0), 0)} scenes, ${l.reduce((n, x) => n + (x.ring ?? 0), 0)} valleys with a hurdle, ${Math.max(...l.map((x) => x.most ?? 0))} buttons at most.`],
  ['beside a full store with a cart in the hand', 30, plenty],
  ['danger, somebody down, the dark by a bed', 30, need], ['the first button after each act', 30, after],
  ['what can be made is made', 30, made, (l) => `${l.reduce((n, x) => n + (x.n ?? 0), 0)} things, ${l.reduce((n, x) => n + (x.none ?? 0), 0)} times no ground for a house.`], ['on a spot that was picked', 30, spots, (l) => `${l.reduce((n, x) => n + (x.yes ?? 0), 0)} built, ${l.reduce((n, x) => n + (x.no ?? 0), 0)} refused.`],
  ['made anywhere, or only here', 30, sides], ['a tool on the belt, and full hands', 30, belt],
]);

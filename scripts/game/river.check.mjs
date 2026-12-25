// The rules of `river`: three ways over and a bridge, wading, high water, and that nothing about it waits. `node scripts/game/river.check.mjs [part of a row's name]`, after a build.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { DAY, G, HOUR, L, Play as New, WIDE, heap, middle, rows, surveyFor as measured } from './play.mjs';
import { Settled, T } from './settled.mjs';
import { headTo } from './lib.mjs';
import { bring, find, meant, settle } from './press.mjs';

/** Measured once for all who ask, in the folder `run.mjs` names. */
const surveys = new Map(); const dir = process.env.GENESIS_SURVEYS;
const surveyFor = (seed) => { let s = surveys.get(seed); if (s) return s; const f = `${dir}/${seed}.json`; if (dir && existsSync(f)) s = JSON.parse(readFileSync(f, 'utf8')); else { s = measured(seed); if (dir) { const half = `${f}.${process.pid}.${seed}.${performance.now()}`; writeFileSync(half, JSON.stringify(s)); renameSync(half, f); } } surveys.set(seed, s); return s; };
class Play extends Settled { constructor(seed, more = {}) { super(seed, { survey: surveyFor(seed), ...more }); } }
class First extends New { constructor(seed, more = {}) { super(seed, { survey: surveyFor(seed), ...more }); } } // a world as it begins
const { apart2, sideOf, openAt, thingsOf } = G; const ground = new Map();
const lettersOf = (seed) => { let g = ground.get(seed); if (!g) ground.set(seed, g = G.unrun(surveyFor(seed).ground)); return g; };
const slice = (p) => p.w.slices.river ?? { over: 0, high: -1, on: {} }; const over = (p) => slice(p).over === 1;
const kinds = (p, k) => thingsOf(p.w, L, `river/${k}`); const side = (p, id) => sideOf(p.w, L, p.at(id)); const sec = (t) => (t / G.HZ).toFixed(0);
const move = (p, id, at) => p.put(['life', { do: 'move', who: id, land: L, at }]);
/** `n` people in all, at one spot on the home bank. */
function people(p, n, at) { const w = p.w; const t = Object.values(w.towns)[0]; const ids = [p.a, p.b]; while (ids.length < n) { ids.push(`p${w.next}`); p.put(['life', { do: 'join', name: `N${ids.length}`, born: -400, look: ids.length, trait: 'hardy', land: L, at, town: t.id }]); } for (const i of ids.slice(0, n)) { move(p, i, at); p.set(i, { load: {}, ate: 1e6, belt: ['axe'] }); } return ids.slice(0, n); }
/** Two who have met, one of them steered, and food that never runs out. */
function met(seed, more = {}) { const p = new Play(seed, more); p.be(p.a); p.met(); p.set(p.a, { belt: ['axe'] }); return p; }
/** The tall tree at the narrows is a tree like any other: not without an axe, not with full arms, one use off the axe, and a seed. */
const byAxe = (seed) => {
  const at = treeSpot(met(seed)); if (at === null) return { skip: 1 }; const tried = (set) => { const p = met(seed); move(p, p.a, at); p.set(p.a, { belt: [], load: {}, ...set }); p.run(1); return [p, p.offers().find((o) => o.act.kind === 'river/lay')]; };
  for (const [set, want] of [[{}, 'hands/needs-axe'], [{ belt: ['axe'], load: { stone: 9 } }, 'hands/full']]) { const [p, o] = tried(set); if (o?.whyNot?.key !== want) return { bad: `${want}: the button says ${o?.whyNot?.key ?? 'nothing against it'}` }; if (G.PARTS.river.part.done(p.w, p.me, o.act).length || G.PARTS.river.part.ready(p.w, p.me, o.act)) return { bad: `${want}: it falls all the same` }; }
  const [p, o] = tried({ belt: ['axe'], kit: { axe: { level: 1, left: 3 } } }); if (!o) return { bad: 'it does not fall' };
  /* nobody steers them and the pocket is full: the seed is in the arms or lies by it */ if (!G.PARTS.river.part.done(p.w, { ...p.me, by: null, load: { seed: 16, wood: 1, stone: 1, withies: 1 } }, o.act).some((e) => (e.do === 'goods' && e.what === 'seed' && e.n === 1) || e.more?.holds?.seed === 1)) return { bad: 'the seed is lost with a full pocket' };
  if (!p.press(o) || !kinds(p, 'trunk').length) return { bad: 'it does not fall' }; return p.me.kit?.axe?.left !== 2 ? { bad: `the axe has ${p.me.kit?.axe?.left} uses, and had 3` } : p.me.load.seed !== 1 ? { bad: 'no seed' } : {};
};
/** Where to stand for the tree to fall across: beside it, and no nearer to the water. */
function treeSpot(p) { const s = surveyFor(p.w.seed).places; let best = null; for (let c = 0; c < WIDE * G.HIGH; c++) { if (apart2(c, s.narrows) > 40 || !openAt(p.w, L, c)) continue; if (G.reach(p.w, L, c, s.narrows) && G.offersOf(p.w, { ...p.me, u: G.uOf(c), v: G.vOf(c), plan: null, squad: null }, G.parts).some((o) => o.act.kind === 'river/lay' && !o.whyNot) && (best === null || apart2(c, s.narrows) < apart2(best, s.narrows))) best = c; } return best; }
const farEnd = (p) => { const s = surveyFor(p.w.seed).places; const other = sideOf(p.w, L, s.narrows) === 'h' ? 'f' : 'h'; let best = null; const g = lettersOf(p.w.seed); for (let c = 0; c < g.length; c++) if ('.w'.includes(g[c]) && sideOf(p.w, L, c) === other && (best === null || apart2(c, s.narrows) < apart2(best, s.narrows))) best = c; return best; };
const forRaft = (p, k = 1) => { const s = surveyFor(p.w.seed).places; return p.put(heap({ wood: 16 * k, withies: 2 * k }, s.landing)); };
/** Everybody of a crowd at one act, each by a plan of their own. */
const all = (p, ids, act) => { for (const i of ids) if (!p.p(i).by) p.put(['hands', { do: 'plan', who: i, plan: { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'act', act }], gone: 0, start: p.at(i) } }]); };
const idle = (p, i) => p.put(['hands', { do: 'plan', who: i, plan: { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'wait', ticks: 9000 }], gone: 0, start: p.at(i) } }]);
/** All of one kind of goods there is, in heaps and arms and on the water. Not `sums`, which holds the world against the list of what was done to it. */
const there = (p) => { const n = {}; for (const x of [...Object.values(p.w.things).map((x) => x.holds), ...G.peopleOf(p.w).map((q) => q.load)]) for (const k in x ?? {}) if (x[k]) n[k] = (n[k] ?? 0) + x[k]; return JSON.stringify(Object.entries(n).filter(([k]) => !['food', 'meat'].includes(k)).sort()); };
const edible = (p) => [...Object.values(p.w.things).map((x) => x.holds), ...G.peopleOf(p.w).map((q) => q.load)].reduce((n, g) => n + (g?.food ?? 0) + (g?.meat ?? 0), 0);
const stray = (p) => { for (const q of G.peopleOf(p.w)) if (!openAt(p.w, L, p.at(q.id))) return `${q.id} on shut ground at ${p.at(q.id)}`; return null; };

/* ---- each way by itself ---- */
/** One step from the middle of the ring, any way that can be walked, the tree it is meant for can be felled across, as one of the first two buttons. */
const ringed = (seed) => {
  const p = met(seed); { const back = G.worldText(p.w); const line = () => G.PARTS.river.part.goal(p.w)?.say.key ?? null; const gone = (...kinds) => { for (const x of [...G.thingsOf(p.w, L)]) if (kinds.includes(x.kind)) p.put(['homes', { do: 'gone', id: x.id }]); }; gone('homes/house', 'homes/shelter'); if (line() !== null) return { bad: `before there is a house, or a shelter with a fire, it says ${line()}` }; p.put(['homes', { do: 'thing', kind: 'homes/shelter', land: L, at: surveyFor(seed).places.home, more: { town: null, n: {} } }]); if (G.thingsOf(p.w, L, 'hands/fire').length && !line()) return { bad: 'a shelter and a fire, and it says nothing' }; p.w = G.worldFrom(back); }
  const goal = G.goalOf(p.w, G.parts); if (!['river/way-over', 'river/way-raft'].includes(goal?.say.key)) return { bad: `the line is ${goal?.say.key}` }; if (goal.at === surveyFor(seed).places.landing) return { skip: 1 }; let n = 0; const trees = new Set();
  for (const dv of [-1, 0, 1]) for (const du of [-1, 0, 1]) { const c = goal.at + dv * WIDE + du; if (!openAt(p.w, L, c) || sideOf(p.w, L, c) !== sideOf(p.w, L, goal.at) || !G.reach(p.w, L, goal.at, c)) continue; move(p, p.a, c); const i = p.offers().findIndex((o) => o.act.kind === 'river/lay' && !o.whyNot); if (i < 0 || i > 1) return { bad: `${du}, ${dv} from the middle it is button ${i + 1}` }; trees.add(p.offers()[i].act.data); n++; }
  return trees.size > 1 ? { bad: 'another tree from another step' } : { n };
};
const byTree = (n) => (seed) => {
  const p = met(seed); const s = surveyFor(seed).places; const at = treeSpot(p); let ids; let t0;
  if (at === null) { ids = people(p, n, s.narrows); for (const [id] of surveyFor(seed).trees.filter(([, c, t]) => t && apart2(c, s.narrows) <= 11)) p.put(['hands', { do: 'fell', land: L, tree: id }]); p.put(heap({ wood: 4 }, s.narrows)); p.run(1); t0 = p.w.t; if (!p.press('river/drag')) return { bad: 'no trunk can be dragged' }; }
  else { ids = people(p, n, at); p.run(1); t0 = p.w.t; if (!p.press('river/lay')) return { bad: 'no tree can be felled across' }; }
  if (kinds(p, 'trunk').length !== 1) return { bad: 'no trunk' }; for (const i of ids) p.p(i).load = { wood: 2 }; const to = farEnd(p); if (!G.reach(p.w, L, s.narrows, to)) return { bad: 'it does not join the banks' };
  if (G.reach(p.w, L, s.narrows, to, 'cart')) return { bad: 'a cart gets over it' }; if (p.go(to) < 0 || side(p, p.me.id) !== sideOf(p.w, L, to)) return { bad: 'nobody is over' }; const ticks = p.w.t - t0;
  for (const i of ids.slice(1)) { p.p(i).load = { wood: 2 }; p.p(i).plan = null; /* who helped has brought some of it to the store */ const o = p.be(i); if (o.go(to) < 0) return { bad: `${i} is not over` }; if (G.loads(p.p(i).load) !== 2) return { bad: 'a load is gone' }; } p.run(6); if (!over(p)) return { bad: 'it is not behind them' }; return { ticks, felled: at === null ? 0 : 1 };
};
/** What the button says of one pair of hands, against how long it takes them. */
const hours = (seed) => {
  for (const [builder, key, said] of [[0, 'river/tie-rough', 10], [48, 'river/tie', 7]]) {
    const p = met(seed); const s = surveyFor(seed).places; p.alone(); p.to(7); move(p, p.a, s.landing); p.set(p.a, { aim: builder ? 'builder' : null, practice: { builder }, worn: false, hunger: 0, health: 10, woke: p.w.t }); forRaft(p); p.run(1);
    const o = p.offer('river/tie'); if (o?.say.key !== key) return { bad: `it says ${o?.say.key} to a builder of ${builder}` }; const t = p.w.t; if (!p.press(o) || !kinds(p, 'raft').length) return { bad: 'no raft' }; const n = Math.round((p.w.t - t) / G.HOUR); if (n !== said) return { bad: `${n} hours, and ${said} are said` };
  }
  return {};
};
const byRaft = (n) => (seed) => {
  const p = met(seed); const s = surveyFor(seed).places; const ids = people(p, n, s.landing); for (const i of ids) Object.assign(p.p(i), { aim: 'builder', practice: { builder: 480 } }); forRaft(p); p.run(1); const t0 = p.w.t; const o = p.offer('river/tie'); if (!o) return { bad: 'no raft can be tied' };
  all(p, ids, o.act); p.press(o); const raft = kinds(p, 'raft')[0]; if (!raft) return { bad: 'no raft' }; const ticks = p.w.t - t0; for (const i of ids) p.p(i).load = { food: 2 };
  for (const i of ids) if (!p.p(i).by) idle(p, i); let guard = 0; const far = () => ids.filter((i) => side(p, i) === 'f');
  while (far().length < ids.length && guard++ < 6) { // over, back for the rest, and over
    if (!p.press('river/ride')) return { bad: 'it cannot be ridden' }; if (guard === 1 && !over(p)) return { bad: 'it is not behind them' }; if (guard === 1 && far().length !== Math.min(n, 3)) return { bad: `${far().length} went over` };
    for (const i of ids) if (!p.p(i).by && side(p, i) === 'h') { move(p, i, s.landing); idle(p, i); }
  }
  if (far().length < ids.length) return { bad: 'not all are over' }; for (const i of ids) if (G.loads(p.p(i).load) !== 2) return { bad: 'a load is gone' }; return { ticks };
};
const byBridge = (n) => (seed) => {
  const p = met(seed); const s = surveyFor(seed).places; const ids = people(p, n, s.narrows); for (const i of ids) Object.assign(p.p(i), { aim: 'builder', practice: { builder: 480 } }); if (p.offers().some((o) => o.act.kind === 'river/bridge')) return { bad: 'offered where there is no stone' }; p.put(heap({ stone: 10 }, s.narrows)); p.run(1);
  if (p.offer('river/bridge') || !p.offers().some((o) => o.act.kind === 'river/bridge' && o.whyNot)) return { bad: 'what is missing is not said' }; p.put(heap({ stone: 8 }, s.narrows)); p.run(1); const o = p.offer('river/bridge'); if (!o) return { bad: 'not offered' };
  all(p, ids, o.act); for (const i of ids) p.set(i, { ate: 1e6 }); p.press(o); if (kinds(p, 'bridge').length !== 1) return { bad: 'no bridge' }; const to = farEnd(p); if (!kinds(p, 'bridge')[0].way.cells.some((c) => sideOf(p.w, L, c) === 'f' && lettersOf(seed)[c] === '.' && G.reach(p.w, L, s.narrows, c, 'cart'))) return { bad: 'a cart does not get over it' }; const on = G.reach(p.w, L, s.narrows, s.over, 'cart') ? 1 : 0; for (const i of ids) { p.be(i); p.p(i).load = { stone: 2 }; if (p.go(to) < 0 || G.loads(p.p(i).load) !== 2) return { bad: `${i} is not over` }; }
  p.run(6); return over(p) ? { on } : { bad: 'it is not behind them' };
};
const wade = (n) => (seed) => {
  const p = met(seed); const s = surveyFor(seed).places; const ids = people(p, n, s.landing); for (const i of ids) { p.be(i); p.p(i).load = { food: 1 }; const to = G.stand(p.w, L, s.over); p.give('world/go', to).run(1); let wet = false; for (let k = 0; k < 6000 && p.me?.plan; k++) { p.run(1); wet ||= p.p(i).wetTo > p.w.t; } if (p.at(i) !== to) return { bad: 'not over' }; if (p.p(i).load.food !== 1) return { bad: 'the one load is gone' }; if (!wet) return { bad: 'dry' }; } // at some moment on the way: by a camp fire over there they dry within seconds
  p.run(HOUR + 1); return over(p) ? { bad: 'wading ended it' } : {};
};
const shut = (seed) => { const p = met(seed); const s = surveyFor(seed).places; const g = lettersOf(seed); const cells = []; for (let c = 0; c < g.length; c++) if (g[c] === ':') cells.push(c); if (!G.reach(p.w, L, s.home, s.over)) return { bad: 'nobody can wade' }; p.put(['river', { do: 'thing', kind: 'river/high', land: L, at: s.shallows, more: { shut: cells } }]); if (G.reach(p.w, L, s.home, s.over)) return { bad: 'there is another way over' };
  const f = farEnd(p); people(p, 1, f); move(p, p.a, f); p.run(1); const o = p.offers().find((x) => x.act.kind === 'river/drag'); if (!o?.whyNot || !o.cost?.wood) return { bad: 'from the other bank there is no way with its price' }; p.put(heap({ wood: 4 }, f)); p.run(1); if (!p.press('river/drag')) return { bad: 'no trunk from the other bank' }; return p.go(s.narrows) < 0 || side(p, p.a) !== 'h' && side(p, p.a) === sideOf(p.w, L, f) ? { bad: 'not over it' } : {}; };
/** A trunk that nobody uses, a day in sight and a day closed: it stands, it moves nobody and ends nothing. */
const left = (seed) => { const p = met(seed); const s = surveyFor(seed).places; p.put(['river', { do: 'thing', kind: 'river/trunk', land: L, at: s.narrows, more: { n: { from: s.narrows, made: 0 }, way: { cells: lineOf(p), pace: 80, cart: 0, beast: 1 } } }]); for (const i in p.w.people) p.set(i, { by: null, stays: null, ate: 1e6, plan: { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'wait', ticks: 1e6 }], gone: 0, start: p.at(i) } }); const was = G.peopleOf(p.w).map((q) => p.at(q.id)).join(); p.watch(); p.run(3 * HOUR); if (over(p) || kinds(p, 'trunk').length !== 1 || G.peopleOf(p.w).map((q) => p.at(q.id)).join() !== was) return { bad: 'in sight something happened' }; p.away(24); return over(p) || kinds(p, 'trunk').length !== 1 ? { bad: 'closed something happened' } : {}; };

/** Late, with a log over the river and a roof on its other side: they are told of that roof, not of sticks for another fire. Without the log it is the sticks. */
const lateOver = (seed) => {
  const p = met(seed); const s = surveyFor(seed).places; const { far } = G.PARTS.river.riverOf(p.w, L); const cells = lineOf(p); p.to(21); for (const i of [p.a, p.b]) p.set(i, { load: {}, fed: 9, plan: null, woke: p.w.t - 12 * HOUR }); move(p, p.a, G.stand(p.w, L, far)); if (side(p, p.a) === sideOf(p.w, L, p.store().at)) return { skip: 1 }; const line = () => G.goalOf(p.w, G.parts)?.say.key; if (line() === 'river/rises') return { skip: 1 }; if (line() !== 'homes/late-sticks') return { bad: `without a log: ${line()}` };
  p.put(['river', { do: 'thing', kind: 'river/trunk', land: L, at: s.narrows, more: { n: { from: s.narrows, made: 0 }, way: { cells, pace: 80, cart: 0, beast: 1 } } }]); if (!G.offers.river.dry(p.w, L, p.at(p.a), p.store().at)) return { skip: 1 }; return line() === 'homes/late-bed' ? {} : { bad: `with a log: ${line()}` };
};

/* ---- a cart ---- */
const cart = (seed) => {
  const p = met(seed); const s = surveyFor(seed).places; p.alone(); people(p, 1, s.landing); const x = `x${p.w.next}`; p.put(['hands', { do: 'thing', kind: 'hands/cart', land: L, at: s.landing, more: { town: Object.keys(p.w.towns)[0], room: 8, pull: 1, puller: null, holds: { food: 5, meat: 2 } } }]);
  if (G.reach(p.w, L, s.home, s.over, 'cart')) return { bad: 'over by the shallows' }; if (!p.press('hands/hitch')) return { bad: 'nobody can pull it' }; forRaft(p); p.run(1); if (!p.press('river/tie') || !p.press('river/ride')) return { bad: 'no raft or no ride' };
  if (side(p, p.a) !== 'f' || sideOf(p.w, L, G.whereIs(p.w, p.w.things[x])) !== 'f' || p.p(p.a).pulls !== x || G.loads(p.w.things[x].holds) !== 7) return { bad: 'the cart is not over by the raft' };
  p.put(['river', { do: 'thing', kind: 'river/trunk', land: L, at: s.narrows, more: { n: { from: s.narrows, made: 0 }, way: { cells: lineOf(p), pace: 80, cart: 0, beast: 1 } } }]); return G.reach(p.w, L, s.over, s.home, 'cart') ? { bad: 'over by the trunk' } : {};
};
const wrongSide = (seed) => {
  const p = met(seed); const s = surveyFor(seed).places; const g = lettersOf(seed); const wet = []; for (let c = 0; c < g.length; c++) if (g[c] === '=') wet.push(c); const water = (c) => Math.min(...wet.map((x) => apart2(x, c))); let tried = 0;
  for (const [id, at, tall] of surveyFor(seed).trees) if (tall && apart2(at, s.narrows) <= 11 && sideOf(p.w, L, at) === sideOf(p.w, L, s.narrows)) for (let c = 0; c < g.length; c++) if (apart2(c, at) <= 5 && openAt(p.w, L, c) && water(c) < water(at)) {
    move(p, p.a, c); if (p.offers().some((o) => o.act.kind === 'river/lay' && !o.whyNot && o.act.data === id)) return { bad: `offered from ${c} for the tree at ${at}` }; tried++;
    if (G.PARTS.river.part.done(p.w, p.p(p.a), { kind: 'river/lay', on: s.narrows, need: 160, data: id }).some((e) => e.do === 'thing' && !p.offers().some((o) => o.act.kind === 'river/lay' && !o.whyNot))) return { bad: 'it bridges' };
  }
  const f = farEnd(p); move(p, p.a, f); if (p.offers().some((o) => o.act.kind === 'river/lay')) return { bad: 'offered from the other bank' }; return { tried };
};

/* ---- wading with too much ---- */
const swept = (seed) => {
  const p = met(seed); const s = surveyFor(seed).places; p.alone(); for (const x of thingsOf(p.w, L, 'boar/boar')) p.put(['boar', { do: 'gone', id: x.id }]); /* he eats what comes ashore beside him */ const before = p.sums(); if (before.length) return { bad: `lost before: ${before}` };
  for (const [load, stays] of [[{ wood: 1, food: 1 }, 'food'], [{ food: 1, meat: 1 }, 'meat'], [{ stone: 3 }, 'stone'], [{ withies: 6 }, 'withies'], [{ withies: 1, hide: 1 }, 'hide']]) {
    move(p, p.a, s.landing); const had = p.p(p.a).load; for (const k in had) p.put(['hands', { do: 'goods', at: p.a, what: k, n: -had[k] }]); for (const k in load) p.put(['hands', { do: 'goods', at: p.a, what: k, n: load[k] }]);
    for (const i in p.w.people) p.set(i, { ate: 1e6 }); const [was, fed] = [there(p), edible(p)]; if (p.go(s.over) < 0) return { bad: 'not over' }; const l = p.p(p.a).load; if ((G.fills(l) > 1 && G.loads(l) > 1) || !l[stays]) return { bad: `kept ${JSON.stringify(l)} of ${JSON.stringify(load)}` }; p.run(61); if (kinds(p, 'afloat').length) return { bad: 'still on the water' }; if (there(p) !== was || edible(p) !== fed) return { bad: `there was ${was} and ${fed} to eat, there is ${there(p)} and ${edible(p)}` }; if (p.sums().length) return { bad: `lost: ${p.sums()}` };
  }
  for (const load of [{ stone: 2 }, { withies: 4 }, { wood: 1 }, { water: 1 }]) { move(p, p.a, s.landing); for (const k in { ...p.p(p.a).load }) p.put(['hands', { do: 'goods', at: p.a, what: k, n: -p.p(p.a).load[k] }]); for (const k in load) p.put(['hands', { do: 'goods', at: p.a, what: k, n: load[k] }]); if (p.go(s.over) < 0) return { bad: 'not over' }; const l = p.p(p.a).load; if (Object.keys(load).some((k) => l[k] !== load[k])) return { bad: `${JSON.stringify(load)} is one load, and ${JSON.stringify(l)} is left` }; } // one load comes through whole
  const heaps = thingsOf(p.w, L, 'hands/heap').filter((x) => x.town); if (!heaps.length) return { bad: 'nothing came ashore' }; for (const x of heaps) if (!openAt(p.w, L, x.at) || ':='.includes(lettersOf(seed)[x.at])) return { bad: 'it lies in the water' }; return {};
};
/** `closed`: the same hours with the game closed, which is quicker to live. */
const highWater = (closed) => (seed) => {
  const to = (h) => { if (!closed) { p.to(h); return; } let n = 1; while (G.hourOf(p.w.begun + n * HOUR) !== h) n++; p.away(n); };
  const p = new Play(seed); p.met(); const s = surveyFor(seed).places; const g = lettersOf(seed); const ford = []; for (let c = 0; c < g.length; c++) if (g[c] === ':') ford.push(c); let days = 0; let last = -9; let rising = -9;
  for (let d = 1; d <= 100; d++) {
    to(5); for (const i of [p.a, p.b]) if (p.p(i)) { p.set(i, { ate: 1e6, plan: null }); move(p, i, ford[(d * 7 + (i === p.a ? 0 : 3)) % ford.length]); p.set(i, { plan: { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'wait', ticks: 900 }], gone: 0, start: p.at(i) } }); } to(6); p.run(2); const high = kinds(p, 'high').length; const day = G.dayOf(p.w.t);
    if (high > 1) return { bad: 'twice at once' }; if (high) { days++; if (last === day - 1) return { bad: `two days running, ${day}` }; if (day > 1 && rising !== day - 1) return { bad: `not seen coming, ${day}` }; last = day; for (const i of [p.a, p.b]) if (':=~'.includes(g[p.at(i)])) return { bad: `${i} is left in the river on day ${day}` }; if (G.reach(p.w, L, s.landing, s.over)) return { bad: 'it can be waded' }; } else if (!G.reach(p.w, L, s.landing, s.over)) return { bad: 'shut on a plain day' };
    to(18); p.run(2); if (p.w.news.some((n) => n.say.key === 'river/rising' && n.t > p.w.t - 10)) rising = day;
  }
  return { days };
};
/** What lay ready at the landing in older worlds is laid out as it was then. */
const nobody = (closed) => (seed) => { const p = met(seed); p.put(['river', { do: 'thing', kind: 'river/stack', land: L, at: surveyFor(seed).places.landing, more: { town: T, holds: { wood: 8, withies: 2 } } }]); p.put(['hands', { do: 'plan', who: p.a, plan: null }]); if (closed) p.away(30 * 24); else { p.watch(); p.p(p.a).by = null; G.forget(p.w); const w = G.worldFrom(G.worldText(p.w)); p.w = w; w.looks = {}; p.run(30 * DAY); } const x = kinds(p, 'stack')[0]; return over(p) ? { bad: 'it ended' } : !x || x.holds.wood !== 8 || x.holds.withies !== 2 ? { bad: 'the stack is touched' } : {}; };
/** A new world, before there is a town with anything: the old trunk is there from the first moment, and no timber lies ready. */
const early = (seed) => { const p = new First(seed); p.watch().run(20); if (kinds(p, 'stack').length) return { bad: 'timber lies ready' }; const n = kinds(p, 'old-trunk').length; return n !== (surveyFor(seed).places.narrows === undefined ? 0 : 1) ? { bad: `${n} old trunks` } : { trunk: n }; };

/* ---- from either start, by either of the two ---- */
const starts = (seed) => {
  const kind = surveyFor(seed).gap.kind === 'shallows' ? 1 : 0;
  for (const who of [0, 1]) for (const way of ['tree', 'raft', 'bridge']) {
    const p = new First(seed, { who }); const me = who ? p.b : p.a; p.be(me); p.set(me, { load: {}, ate: 1e6, belt: ['axe'], aim: 'builder', practice: { builder: 480 } }); const s = surveyFor(seed).places; const go = (c) => p.go(c) >= 0;
    if (!go(s.landing) || side(p, me) !== 'h') return { bad: `${who ? 'the camp' : 'home'} does not get to the landing` };
    if (way === 'raft') { if (kind && who) { const at = p.near(s.camp, (c) => openAt(p.w, L, c, 'cart') && apart2(c, s.camp) <= 9); if (at === null || !G.reach(p.w, L, at, s.over, 'cart')) return { bad: 'a cart from the camp does not get to the raft' }; } forRaft(p); p.run(1); if (!p.press('river/tie') || !p.press('river/ride')) return { bad: 'no raft' }; }
    else { if (way === 'tree') { const at = treeSpot(p); if (at !== null) { if (!go(at) || !p.press('river/lay')) return { bad: 'no tree' }; } else { p.put(...surveyFor(seed).trees.filter(([, c, t]) => t && apart2(c, s.narrows) <= 11).map(([tree]) => ['hands', { do: 'fell', land: L, tree }]), heap({ wood: 4 }, s.narrows)); if (!go(s.narrows) || !p.press('river/drag')) return { bad: 'no trunk' }; } } else { p.put(heap({ stone: 18 }, s.narrows)); if (!go(s.narrows) || !p.press('river/bridge')) return { bad: 'no bridge' }; } if (!go(farEnd(p))) return { bad: 'not over' }; }
    p.run(10); if (!over(p)) return { bad: `${who ? 'the second' : 'the first'}, by the ${way}: it does not end` };
  }
  return { kind };
};
/* ---- twelve under orders ---- */
const twelve = (trunk) => (seed) => {
  const p = met(seed); const s = surveyFor(seed).places; const ids = people(p, 13, trunk ? s.narrows : s.landing).slice(1); p.watch(); if (trunk) { p.put(['river', { do: 'thing', kind: 'river/trunk', land: L, at: s.narrows, more: { n: { from: s.narrows, made: 0 }, way: { cells: lineOf(p), pace: 80, cart: 0, beast: 1 } } }]); }
  for (const i of ids) { p.p(i).load = {}; p.put(['hands', { do: 'goods', at: i, what: 'wood', n: 2 }]); } const to = trunk ? farEnd(p) : s.over; p.put(['lead', { do: 'muster', leader: ids[0], who: ids.slice(1), order: { do: 'go', to }, wide: 3 }]); let t = 0; const come = () => ids.every((i) => side(p, i) === 'f' && !':='.includes(lettersOf(seed)[p.at(i)]));
  for (; t < 6000 && !come(); t += 20) { p.run(20); const e = stray(p); if (e) return { bad: e }; if (t === 2000) p.put(['lead', { do: 'squad', id: p.p(ids[0]).squad, order: { do: 'go', to: p.near(to, (c) => openAt(p.w, L, c) && apart2(c, to) >= 100 && [0, -5, 5, -5 * WIDE, 5 * WIDE].every((d) => !':='.includes(lettersOf(seed)[c + d]))) } }]); }
  if (!come()) return { bad: `${ids.filter((i) => side(p, i) !== 'f').length} left behind` }; const most = Math.max(...ids.map((i) => G.loads(p.p(i).load))); p.run(80); if (p.sums().length) return { bad: `lost: ${p.sums()}` }; return trunk ? (most === 2 && over(p) ? { t } : { bad: 'the trunk took something, or it is not over' }) : most <= 1 ? (over(p) ? { bad: 'wading ended it' } : { t }) : { bad: 'somebody carries more than one load' };
};
const lineOf = (p) => { const q = met(p.w.seed); const s = surveyFor(p.w.seed).places; const at = treeSpot(q); if (at !== null) { move(q, q.a, at); q.press('river/lay'); } else { for (const [tree, c, t] of surveyFor(p.w.seed).trees) if (t && apart2(c, s.narrows) <= 11) q.put(['hands', { do: 'fell', land: L, tree }]); q.put(heap({ wood: 4 }, s.narrows)); move(q, q.a, s.narrows); q.press('river/drag'); } return kinds(q, 'trunk')[0].way.cells; };
/** From the other bank the big tree cannot be got at: the line says what makes a way from here, and it does, in high water as well. */
const fromThere = (seed) => {
  const p = new Play(seed).met(); p.be(p.a); const { far } = G.PARTS.river.riverOf(p.w, L); if (far === null) return { skip: 1 }; const c = p.near(far, (i) => G.openAt(p.w, L, i) && G.sideOf(p.w, L, i) === G.sideOf(p.w, L, far) && G.apart2(i, far) > 80); if (c === null) return { skip: 1 }; move(p, p.a, c); p.w.slices.river = { over: 0, high: G.dayOf(p.w.t), on: {} };
  const g = G.goalOf(p.w, G.parts); if (g?.say.key !== 'river/way-log') return { bad: `over there it says ${g?.say.key}` }; if (G.sideOf(p.w, L, g.at) !== G.sideOf(p.w, L, far) || !G.reach(p.w, L, c, g.at)) return { bad: 'it leads to where nobody can go' }; move(p, p.a, g.at); p.put(['hands', { do: 'thing', kind: 'hands/heap', land: L, at: g.at, more: { town: 't1', holds: { wood: 4 } } }]).run(1);
  if (!p.press('river/drag')) return { bad: 'no log can be pulled over where it leads' }; for (let i = 0; i < 1500 && p.me.plan; i++) p.run(1); return G.thingsOf(p.w, L, 'river/trunk').length ? {} : { bad: 'no way over' };
};
const story = (seed) => { const p = new Play(seed); p.be(p.a); const key = () => G.goalOf(p.w, G.parts)?.say.key ?? ''; if (key().startsWith('river/')) return { bad: 'shown before they have met' }; p.met(); p.set(p.a, { belt: ['axe'] }); const g = G.goalOf(p.w, G.parts); const s = surveyFor(seed).places; if (!key().startsWith('river/')) return { bad: `then it says ${key()}` }; move(p, p.a, g.at); p.run(1); if (p.at(p.a) !== g.at || !(g.at === s.landing || p.offers()[0]?.act.kind === 'river/lay')) return { bad: 'at its place there is nothing to do' }; people(p, 1, s.landing); forRaft(p); p.run(1); p.press('river/tie'); p.press('river/ride'); return key().startsWith('river/') ? { bad: 'shown after it is over' } : {}; };
/** What was begun and left is a task, and nothing else is; three rafts are the most; four at one; a rough one takes two. */
const begun = (seed) => {
  const p = met(seed); const s = surveyFor(seed).places; const tasks = () => G.PARTS.river.part.tasks(p.w, Object.values(p.w.towns)[0]); const ids = people(p, 6, s.landing); forRaft(p, 4); p.run(1); if (tasks().length) return { bad: 'a task nobody began' };
  const o = p.offer('river/tie'); p.give('world/act', o.act).run(200).give('world/stop', 0).run(1); if (tasks()[0]?.id !== 'river/tie-l0_0') return { bad: 'no task for what was begun' }; all(p, ids.slice(1, 5), o.act); p.run(1); if (p.offer('river/tie') || !p.offers().some((x) => x.whyNot?.key === 'river/four-at-it')) return { bad: 'a fifth may join' };
  for (let k = 0; k < 3; k++) { for (const i of ids) p.set(i, { plan: null }); move(p, p.a, s.landing); if (!p.press('river/tie')) return { bad: `no raft ${k + 1}` }; } if (kinds(p, 'raft').length !== 3 || p.offers().some((x) => x.act.kind === 'river/tie')) return { bad: 'a fourth raft' };
  for (const x of kinds(p, 'raft')) x.n.grade = 'rough'; for (const i of ids) { move(p, i, s.landing); p.set(i, { plan: { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'wait', ticks: 9000 }], gone: 0, start: s.landing } }); } p.set(p.a, { plan: null }); p.press('river/ride'); const n = ids.filter((i) => side(p, i) === 'f').length; if (n !== 2) return { bad: `${n} on a rough raft` }; return {};
};
const rolled = (seed) => { const p = met(seed); const s = surveyFor(seed).places; people(p, 2, s.narrows); const cells = lineOf(p); p.put(['river', { do: 'thing', kind: 'river/trunk', land: L, at: s.narrows, more: { n: { from: s.narrows, made: 0 }, way: { cells, pace: 80, cart: 0, beast: 1 } } }]); move(p, p.b, cells[0]); p.set(p.b, { plan: { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'wait', ticks: 900 }], gone: 0, start: cells[0] } }); if (p.offer('river/roll')) return { bad: 'from under somebody' }; const o = p.offers().find((x) => x.act.kind === 'river/roll'); if (G.PARTS.river.part.ready(p.w, p.p(p.a), o.act)) return { bad: 'done under somebody' }; move(p, p.b, s.narrows); if (!p.press('river/roll') || kinds(p, 'trunk').length) return { bad: 'it does not roll' }; return {}; };

/* ---- somebody who holds a heading towards the place of the line and presses the first button of this part ---- */
const walker = (seed) => {
  const p = met(seed); const s = surveyFor(seed).places; let tries = 0; let onto = false; let still = 0; let last = null; const t0 = p.w.t;
  while (p.w.t - t0 < 12_000 && !over(p)) {
    const me = p.me; if (me.plan?.steps[0]?.do === 'act') { p.run(10); continue; } const g = G.goalOf(p.w, G.parts); if (!g) break; const o = p.offers().find((x) => x.act.kind.startsWith('river/') && !x.whyNot && !['river/withies', 'river/roll'].includes(x.act.kind)); if (o) { p.give('world/act', o.act).run(2); continue; }
    const way = [...kinds(p, 'trunk')][0]; const c = p.at(me.id); if (way && apart2(c, s.narrows) <= 2) onto = true; const aim = way ? (onto ? farEnd(p) : s.narrows) : g.at; const at = way ? aim : (apart2(c, aim) <= 3 && treeSpot(p)) || aim; const h = headTo(G.uOf(at) - me.u, G.vOf(at) - me.v); if (last !== null && apart2(last, c) < 1) still++; else still = Math.max(0, still - 1); last = c; if (still > 3) { still = 0; tries++; if (tries % 4 === 0) onto = false; const by = [4, -4, 6, -6, 8][tries % 5]; p.give('world/walk', ((h - 1 + by + 16) % 16) + 1).run(20 + 15 * (tries % 7)); } else p.give('world/walk', h).run(10);
  }
  return { ticks: over(p) ? p.w.t - t0 : -1 };
};

/** A row that is about all valleys together. */
const whole = (bad, line) => { if (bad) process.exitCode = 1; return `${bad ? 'FAIL: ' : ''}${line}`; };
const quick = (l) => `${l.length} valleys, middle ${sec(middle(l.map((x) => x.ticks)))} s, longest ${sec(Math.max(...l.map((x) => x.ticks)))} s`;
/* ---- by touch alone in Chromium at 390 x 844: `--touch`, then the numbers of the first and last valley; `--raft` ties one and rides it; `--keys` does it by keys alone at 1280 x 800; `--pictures <folder>` ----
 * The page is read to know where to tap, and only touched. Between two taps the clock is run on, or thirty valleys would take an hour. */
async function touch(args) {
  const { createRequire } = await import('node:module'); const { mkdirSync, mkdtempSync, rmSync } = await import('node:fs'); const { tmpdir } = await import('node:os'); const { join } = await import('node:path'); const { fileURLToPath, pathToFileURL } = await import('node:url'); const { onePage } = await import('./one-page.mjs'); const cellPx = (c) => [((c % WIDE) + 0.5 - WIDE / 2) * 16, (Math.floor(c / WIDE) + 0.5 - G.HIGH / 2) * 8];
  const site = createRequire(fileURLToPath(new URL('../../site/package.json', import.meta.url))); const puppeteer = (await import(pathToFileURL(site.resolve('puppeteer-core')))).default; const k = args.indexOf('--pictures'); const pictures = k < 0 ? null : args.splice(k, 2)[1]; if (pictures) mkdirSync(pictures, { recursive: true });
  const raft = args.includes('--raft'); const byKeys = args.includes('--keys'); const [from = 0, to = raft || byKeys ? 2 : 29] = args.filter((x) => /^\d+$/.test(x)).map(Number); const dir = mkdtempSync(join(tmpdir(), 'genesis-river-')); const file = join(dir, 'game.html'); writeFileSync(file, await onePage({ big: true })); const url = pathToFileURL(file).href;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const b = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] }); let bad = 0;
  const one = async (seed) => {
    const q = await b.createBrowserContext(); const p = await q.newPage(); const faults = []; let taps = 0; let shots = 0; const t0 = performance.now();
    p.on('pageerror', (e) => faults.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') faults.push(m.text()); }); await p.setViewport(byKeys ? { width: 1280, height: 800, deviceScaleFactor: 1 } : { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const key = (k) => { taps++; return p.keyboard.press(k); };
    const see = () => p.evaluate(() => { const w = __genesis.world(), me = __genesis.steered(); if (!w || !me) return null; const c = __genesis.engine.cam(); return { t: w.t, me: me.id, at: Math.floor(me.v / 4096) * 80 + Math.floor(me.u / 4096), load: me.load, plan: me.plan?.steps[0]?.do ?? null, act: me.plan?.steps[0]?.act?.kind ?? null, over: w.slices.river?.over ?? 0, cam: { cx: c.cx, cy: c.cy, zoom: c.zoom }, kinds: Object.values(w.things).map((x) => [x.kind, x.at, x.holds ?? null]), others: Object.values(w.people).filter((x) => x !== me).map((x) => Math.floor(x.v / 4096) * 80 + Math.floor(x.u / 4096)), sheet: !!document.querySelector('.gw-over, .gw-card'), felled: w.lands.l0_0.felled, line: document.querySelector('.gw-goal')?.innerText ?? '', said: document.querySelector('.gw')?.innerText ?? '', buttons: [...document.querySelectorAll('.gw button')].map((e) => e.innerText), does: [...document.querySelectorAll('.gw button')].map((e) => e.dataset.do) }; });
    const run = async (n) => { await p.evaluate((n) => __genesis.session().run(n), n); await sleep(110); }; const shot = async (n) => { if (pictures) await p.screenshot({ path: join(pictures, `${seed}-${String(++shots).padStart(2, '0')}-${n}.png`) }); };
    /** Where a button is, if a thumb gets at it. */
    const place = (t) => find(p, t);
    const focus = async (t) => { for (let i = 0; i < 24; i++) { if (await p.evaluate((t) => { const e = document.activeElement?.closest('button'); return __is(e, t); }, t)) return true; await key('Tab'); } return false; };
    const press = async (t, tries = 12) => { if (byKeys) { if (t === 'Close') await key('Escape'); else if (t === 'Back to') await key('KeyH'); else if (await focus(t)) await key('Enter'); else return false; await sleep(140); return true; } for (let i = 0; i < tries; i++) { const c = await place(t); if (c) { taps++; await p.touchscreen.tap(c.x, c.y); await sleep(140); return true; } await sleep(80); } return false; };
    /** The button, or the list behind the others. Not at once: a press means what stood there when the thumb set out. */
    const act = async (t) => { if ((await see()).sheet) await press('Close', 2); await sleep(700); if (byKeys) { const i = (await find(p, t, true))?.key; if (i) { await key(i); await sleep(140); return true; } return await bring(p, t, true) && await press(t) && settle(p, true); } return ((await press(t, 6)) || (await bring(p, t) && await press(t, 6))) && settle(p); };
    /** A tap on the ground at `c`, or as far towards it as the bare picture goes. */
    const tap = async (c) => { const s = await see(); if (byKeys) { const [ax, ay] = cellPx(s.at), [bx, by] = cellPx(c); const dx = bx - ax, dy = by - ay; const l = []; if (Math.abs(dx) > 7 && Math.abs(dx) * 3 > Math.abs(dy)) l.push(dx > 0 ? 'ArrowRight' : 'ArrowLeft'); if (Math.abs(dy) > 3 && Math.abs(dy) * 3 > Math.abs(dx)) l.push(dy > 0 ? 'ArrowDown' : 'ArrowUp'); taps += l.length; for (const k of l) await p.keyboard.down(k); await sleep(60); await run(Math.max(2, Math.min(24, Math.floor(Math.hypot(dx / 16, dy / 8) * 3)))); for (const k of l) await p.keyboard.up(k); await sleep(60); return; } const [x, y] = cellPx(c); let X = (x - s.cam.cx) * s.cam.zoom, Y = (y - s.cam.cy) * s.cam.zoom; const a = [195, 400]; const free = await p.evaluate((X, Y, a) => { for (let f = 1; f > 0.1; f -= 0.05) { const x = a[0] + (X - a[0]) * f, y = a[1] + (Y - a[1]) * f; if (x > 12 && x < 378 && y > 70 && y < 800 && document.elementFromPoint(x, y)?.tagName === 'CANVAS') return [x, y]; } return null; }, X, Y, a); if (!free) return; taps++; await p.touchscreen.tap(...free); await sleep(130); const n = await see(); if (n.buttons.some((x) => x.startsWith('Go there'))) await press('Go there', 2); };
    /** There by taps, one after the other as the picture follows. */
    const goTo = async (c, near, till = () => false) => { let last = -1; let stuck = 0; for (let i = 0; i < 70; i++) { const s = await see(); if (apart2(s.at, c) <= near || till(s)) return true; stuck = s.at === last ? stuck + 1 : 0; last = s.at; if (s.sheet) await press('Close', 2); if (s.said.includes('Back to')) await press('Back to', 2); await tap(stuck % 3 === 2 ? s.at + [12, -12, 1200, -1200][(i >> 1) % 4] : c); await run(byKeys ? 2 : 60); if (stuck > 14) return false; } return false; };
    try {
      await meant(p); await p.goto(`${url}?check=1&seed=${seed}`); await p.waitForSelector('.gw-two button', { timeout: 30_000 }); await sleep(600); const name = await p.evaluate(() => document.querySelector('.gw-two button span').innerText); await press(name); await press('Hardy'); for (let i = 0; i < 100 && !(await p.evaluate(() => !!__genesis.steered() && __genesis.engine.cam().zoom >= 2)); i++) await sleep(100); await sleep(300);
      let s = await see(); if (!s) return { bad: 'the game never began' }; const f = surveyFor(seed).places; await shot('first'); const river = (x) => /river|water/i.test(x.line);
      for (let i = 0; i < 40 && !river(s); i++) { await goTo(s.others[0], 4, river); await run(20); s = await see(); } if (!river(s)) return { bad: `the two never meet; the line says "${s.line}"` }; await sleep(300); await shot('met'); const t1 = s.t;
      if (raft) { // the wood is put into their arms by the check; everything else is touched
        if (!await goTo(f.landing, 5)) return { bad: 'not to the landing' }; await run(200); await shot('landing'); for (const g of [{ wood: 8 }, { wood: 8 }, { withies: 2 }]) { await p.evaluate((g) => { __genesis.steered().load = g; }, g); await run(4); if (!await act(`hands/put ${Object.keys(g)[0]}`)) return { bad: `nothing can be put down. It says ${(await see()).said.replace(/\n+/g, ' | ')}` }; await run(60); }
        for (let i = 0; i < 6 && Object.keys((await see()).load).length; i++) { await act('hands/put'); await run(60); } await shot('laid'); if (!await act('river/tie')) return { bad: `no raft to tie. It says ${(await see()).said.replace(/\n+/g, ' | ')}` }; await run(300); await shot('tying'); for (let i = 0; i < 60 && !(await see()).kinds.some(([x]) => x === 'river/raft'); i++) await run(200); await shot('raft');
        if (!await act('river/ride')) return { bad: `no raft to ride. It says ${(await see()).said.replace(/\n+/g, ' | ')}` }; for (let i = 0; i < 8; i++) { await run(28); await shot('ride'); } await run(60); for (let i = 0; i < 12 && !(await see()).over; i++) await run(20); // a beginner is slower at it
      } else {
        const p2 = met(seed); p2.run(1); const spot = G.goalOf(p2.w, G.parts).at; if (!await goTo(spot, 0, (x) => x.does.includes('river/lay'))) return { bad: `not to the tree: at ${(await see()).at}, not ${spot}. It says ${(await see()).said.replace(/\n+/g, ' | ')}` };
        await shot('tree'); if (!await act('river/lay')) return { bad: `no button to fell it. It says ${(await see()).said.replace(/\n+/g, ' | ')}` }; await run(60); await shot('chopping'); for (let i = 0; i < 20 && !(await see()).kinds.some(([x]) => x === 'river/trunk'); i++) await run(20); await shot('trunk'); const end = farEnd(p2); let far = end; for (let c = 0; c < WIDE * G.HIGH; c++) if (sideOf(p2.w, L, c) === sideOf(p2.w, L, end) && lettersOf(seed)[c] === '.' && apart2(c, end) >= 16 && apart2(c, s.at) > 60 && (far === end || apart2(c, end) < apart2(far, end))) far = c; /* past the end of it: a tap beside somebody means them */ await goTo(far, 2, (x) => x.over === 1);
      }
      s = await see(); await sleep(300); await shot('over'); if (!s.over) return { bad: `not over: at ${s.at}. It says ${s.said.replace(/\n+/g, ' | ')}` }; if (faults.length) return { bad: `the page complains: ${faults[0]}` };
      return { ticks: s.t, met: t1, taps, secs: (performance.now() - t0) / 1000 };
    } catch (e) { return { bad: e.message }; } finally { await q.close(); }
  };
  const seeds = Array.from({ length: to - from + 1 }, (_, i) => from + i + 1); const out = [];
  try { await Promise.all([0, 1, 2].map(async () => { for (let s = seeds.shift(); s !== undefined; s = seeds.shift()) { const r = await one(s); if (r.bad) { bad++; console.log(`  FAILS valley ${s}: ${r.bad}`); } else out.push(r); } })); } finally { await b.close(); rmSync(dir, { recursive: true, force: true }); }
  if (out.length) console.log(`  by ${byKeys ? 'keys' : 'touch'} alone: over in ${out.length} of ${out.length + bad} valleys, met after ${sec(middle(out.map((x) => x.met)))} s and over after ${sec(middle(out.map((x) => x.ticks)))} s in the middle, ${middle(out.map((x) => x.taps))} taps`); if (bad) process.exitCode = 1;
}
/** With a trunk across, there is a dry way from the store to the far bank: whoever goes by the cells that `by` names never stands in the shallows, and `dry` says so of the straight one. */
const dryWay = (seed) => {
  const s = surveyFor(seed).places; const p = new Play(seed).met(); const cells = [...G.unrun(surveyFor(seed).ground)].flatMap((x, c) => (x === '=' ? [c] : [])); if (s.narrows === undefined || s.den === undefined) return { skip: 1 }; const from = p.store().at; if (G.offers.river.by(p.w, L, from, s.den) !== null) return { bad: 'a dry way with nothing across' };
  p.put(['river', { do: 'thing', kind: 'river/trunk', land: L, at: s.narrows, more: { n: { from: s.narrows, made: p.w.t }, way: { cells, pace: 80, cart: 0, beast: 1 } } }]); let round = 0;
  for (const c of [s.over, s.den, s.meadow].filter((x) => x !== undefined && G.sideOf(p.w, L, x) !== G.sideOf(p.w, L, from) && G.reach(p.w, L, from, x))) { const via = G.offers.river.by(p.w, L, from, c); if (!via) return { bad: `no dry way to ${c}` }; if (via.length) round++; p.be(p.a); p.put(['life', { do: 'move', who: p.a, land: L, at: G.stand(p.w, L, from) }]).set(p.a, { wetTo: 0, down: null, health: 10 });
    for (const to of [...via, c]) { p.give('world/go', G.stand(p.w, L, to)); for (let i = 0; i < 1500 && p.me?.plan; i++) { p.run(1); if (p.me.wetTo > 0) return { bad: `wet on the way to ${c}` }; } } }
  return { round };
};
/** A tap on the other bank with full arms: over the log also when the shallows are nearer, and nothing gets wet; without a log it stops before the water, and with free arms it goes the short way. */
const tapped = (seed) => {
  const s = surveyFor(seed).places; const p = new Play(seed).met(); p.be(p.a); const from = p.store().at; if (s.narrows === undefined) return { skip: 1 }; const l = [s.over, s.den, s.meadow].filter((x) => x !== undefined && sideOf(p.w, L, x) !== sideOf(p.w, L, from) && G.reach(p.w, L, from, x)); const put = (load) => { move(p, p.a, from); p.set(p.a, { wetTo: 0, down: null, health: 10, plan: null, load }); }; let round = 0;
  put({ wood: 2 }); for (const c of l) if (G.tapGo(p.w, p.me, c).why !== 'shallows') return { bad: `with no log the tap on ${c} does not stop before the water` };
  p.put(['river', { do: 'thing', kind: 'river/trunk', land: L, at: s.narrows, more: { n: { from: s.narrows, made: p.w.t }, way: { cells: lineOf(p), pace: 80, cart: 0, beast: 1 } } }]);
  for (const c of l) { put({}); if (!G.offers.river.dry(p.w, L, from, c)) { round++; if (G.tapGo(p.w, p.me, c).by?.includes(G.stand(p.w, L, s.narrows))) return { bad: `with free arms to ${c} by the log` }; } put({ wood: 2 }); const go = G.tapGo(p.w, p.me, c); if (go.why === 'shallows') return { bad: `with a log the tap on ${c} stops before the water` };
    p.give('world/go', go.by ? [...go.by, go.to] : go.to); for (let i = 0; i < 3000 && (i < 2 || p.me?.plan); i++) { p.run(1); if (p.me.wetTo > 0) return { bad: `wet on the way to ${c}` }; } if (p.at(p.a) !== go.to || sideOf(p.w, L, go.to) !== sideOf(p.w, L, c)) return { bad: `to ${c}: they stop at ${p.at(p.a)}` }; if (p.me.load.wood !== 2) return { bad: `${p.me.load.wood ?? 0} of two wood came over to ${c}` }; }
  return { round };
};
/** With full arms no tap on the pale water or beside it, on either bank, leads in: they stop at its edge, or go over the log to the far side of it. */
const pale = (seed) => {
  const s = surveyFor(seed).places; const p = new Play(seed).met(); p.be(p.a); const from = G.stand(p.w, L, p.store().at); const g = lettersOf(seed); const ford = [...g].flatMap((x, c) => (x === ':' ? [c] : [])); if (s.narrows === undefined || !ford.length) return { skip: 1 }; const l = [...new Set(ford.flatMap((c) => [c, c + 1, c - 1, c + WIDE, c - WIDE]))].filter((c) => G.reach(p.w, L, from, G.stand(p.w, L, c))); let n = 0;
  for (const log of [false, true]) { if (log) p.put(['river', { do: 'thing', kind: 'river/trunk', land: L, at: s.narrows, more: { n: { from: s.narrows, made: p.w.t }, way: { cells: lineOf(p), pace: 80, cart: 0, beast: 1 } } }]);
    for (const c of l) { move(p, p.a, from); p.set(p.a, { wetTo: 0, down: null, health: 10, plan: null, load: { wood: 2 } }); const go = G.tapGo(p.w, p.me, c); let at = from; for (const to of [...(go.by ?? []), go.to]) { for (let q = at, k = 0; q !== to && k < 1e5; k += 40) { q = G.along(p.w, L, at, to, k); if (g[q] === ':') return { bad: `${log ? 'with a log' : 'without a log'} a tap on ${c} leads into the water at ${q}` }; } at = to; } n++; } }
  return { n };
};
/** While it is high, and the evening before, whoever stands by it is told so, also when a way over has long been found; and whoever stands far from it is not. A house that is begun goes before the way over. */
const told = (seed) => {
  const p = new Play(seed).met(); p.be(p.a); const s = surveyFor(seed).places; if (s.shallows === undefined) return { skip: 1 }; const key = () => G.goalOf(p.w, G.parts)?.say.key; const by = p.near(p.store().at, (c) => G.openAt(p.w, L, c) && G.apart2(c, s.shallows) <= 36); if (by === null) return { skip: 1 };
  p.w.slices.river = { over: 1, high: -1, on: {} }; move(p, p.a, by); if (key() === 'river/high') return { bad: 'high on a plain day' }; p.put(['river', { do: 'thing', kind: 'river/high', land: L, at: s.shallows, more: { shut: [] } }]); if (key() !== 'river/high') return { bad: `beside it: ${key()}` }; const far = p.near(p.store().at, (c) => G.openAt(p.w, L, c) && G.apart2(c, s.shallows) > 200 && G.PARTS.river.riverOf(p.w, L).ford.every((x) => G.apart2(x, c) > 64) && !G.PARTS.river.riverOf(p.w, L).banks.has(c)); if (far !== null) { move(p, p.a, far); if (key() === 'river/high') return { bad: 'also far off' }; }
  const q = new Play(seed).met(); q.be(q.a); if (!key.call || !G.goalOf(q.w, G.parts)?.say.key.startsWith('river/')) return { bad: 'not the river first' }; q.put(['homes', { do: 'thing', kind: 'homes/site', land: L, at: q.near(q.store().at, (c) => G.openAt(q.w, L, c) && G.apart2(c, q.store().at) > 50), more: { town: T, holds: { wood: 2 }, room: 12, n: { built: 1 } } }]); const g = G.goalOf(q.w, G.parts)?.say.key; return g === 'homes/go-on-short' ? {} : { bad: `a house is begun, and it says ${g}` };
};
if (process.argv.some((x) => x === '--touch' || x === '--keys')) await touch(process.argv.slice(2)); else await rows(import.meta.url, [
  ['a way from the other bank', 60, fromThere, (l) => `${l.filter((x) => x.skip).length} without one`],
  ['the tall tree at the narrows, and an axe', 40, byAxe, () => 'Not without one or with full arms; one use, and a seed.'],
  ['the ring by the tree', 200, ringed, (l) => `${l.filter((x) => x.skip).length} have no such tree`], ['a tree across, one', 200, byTree(1), (l) => `${quick(l)}; a tall tree in ${l.filter((x) => x.felled).length}`], ['a tree across, four', 200, byTree(4), quick], ['the raft, two', 200, byRaft(2), quick], ['the raft, four', 200, byRaft(4), quick], ['a bridge, one', 200, byBridge(1), (l) => `from ${l.filter((x) => x.on).length} a cart gets on to the landing over there without a road being cut`], ['a bridge, four', 200, byBridge(4)], ['wading, one, and it does not end', 200, wade(1)], ['wading, four, and it does not end', 200, wade(4)],
  ['nothing built and the shallows shut', 200, shut], ['a cart', 200, cart], ['the wrong side of the tree', 200, wrongSide, (l) => `${l.reduce((n, x) => n + x.tried, 0)} spots tried`], ['what is swept off', 200, swept],
  ['high water, 100 days, open', 30, highWater(false)], ['high water, 100 days, closed', 200, highWater(true), (l) => { const n = l.reduce((a, x) => a + x.days, 0); return whole(n * 10 > l.length * 100, `${n} of ${l.length * 100} days, the most in one valley ${Math.max(...l.map((x) => x.days))}`); }],
  ['high water and what is begun, in the one line', 40, told], ['late, with a log to the roof', 30, lateOver, (l) => `${l.filter((x) => x.skip).length} where it cannot be tried`], ['dry over the trunk', 60, dryWay, (l) => `${l.filter((x) => x.round).length} times by a detour`], ['a tap over the log with full arms', 60, tapped, (l) => `${l.reduce((n, x) => n + (x.round ?? 0), 0)} times the shallows were nearer`], ['a tap on the pale water with full arms', 60, pale, (l) => `${l.reduce((n, x) => n + (x.n ?? 0), 0)} taps, and nobody gets wet`],
  ['a trunk nobody uses, in sight and closed', 200, left], ['30 days and nobody touches it, open', 200, nobody(false)], ['30 days and nobody touches it, closed', 200, nobody(true)], ['the first moment', 200, early, (l) => `An old trunk in ${l.filter((x) => x.trunk).length}, and nothing lies ready.`], ['both starts, by either, by three ways', 200, starts, (l) => `${l.filter((x) => x.kind).length} begin on two banks`],
  ['twelve over the trunk', 200, twelve(true), (l) => `the longest ${sec(Math.max(...l.map((x) => x.t)))} s`], ['twelve through the shallows', 200, twelve(false), (l) => `the longest ${sec(Math.max(...l.map((x) => x.t)))} s`], ['the line of the story', 200, story], ['what was begun, how many at it, how many rafts', 200, begun], ['the hours a raft takes, by a beginner and by a good builder', 20, hours], ['rolling the trunk away', 200, rolled],
  ['a walker who follows the line, 10 minutes', 100, walker, (l) => { const on = l.filter((x) => x.ticks >= 0); return whole(on.length * 100 < l.length * 97, `${on.length} of ${l.length} over, middle ${sec(middle(on.map((x) => x.ticks)))} s, not in ${l.filter((x) => x.ticks < 0).map((x) => x.seed).join(', ') || 'none'}`); }],
]);

// The plan of a town without the page: the order of the marks, the entry, roads and fences, taking down.
// `node scripts/game/marks.check.mjs [part of a row's name]`, after a build. `far` for a town of about forty marks in 100 valleys lived far away, `watched` for ten of them near; `far 1-25` for some of them.
import { isMainThread } from 'node:worker_threads';
import { DAY, G, HOUR, L, Play, WIDE, middle, rows } from './play.mjs';
import { Settled, T, mark } from './settled.mjs';
import { cutter, empty, fence, marksOf, ringed, road, spots, townOf } from './drawn.mjs';

const { homes } = G.offers; const HANDS = 'hands'; const num = (id) => Number(id.slice(1));
const sites = (p) => G.thingsOf(p.w, L, 'homes/site'); const of = (p, kind) => G.thingsOf(p.w, L, kind); const heart = (p) => G.heartOf(p.w, p.w.towns[T]);
/** `n` grown people in a town with a store, a fire that burns and a day of food; nobody is born, and nobody waits to be found. */
function town(seed, n = 12, { food = 2 * n, holds = {} } = {}) {
  const p = new Settled(seed).met(); for (let i = 0; i < n - 2; i++) p.put(['life', { do: 'join', name: `Reed ${i}`, born: -400, look: i, trait: 'hardy', land: L, at: p.store().at, town: T }]);
  p.childless(); p.lone = () => { for (const x of of(p, 'family/loner')) p.put(['family', { do: 'gone', id: x.id }]); }; p.lone(); Object.assign(p.store().holds, { food, ...holds }); of(p, 'hands/fire')[0].light.to = -1; return p;
}
const full = (p) => { Object.assign(p.store().holds, { food: 400 }); for (const x of of(p, 'homes/barrel')) x.holds = { water: 20 }; };
const plan = (p, d) => p.give('homes/plan', { ...empty(), ...d }).run(1);
const put = (who, at) => ['life', { do: 'move', who, land: L, at }];
const goods = (p, g) => [...Object.values(p.w.things).map((x) => x.holds?.[g] ?? 0), ...Object.values(p.w.people).map((q) => q.load[g] ?? 0)].reduce((a, b) => a + b, 0);
/** Until it is so, looked at every `step` ticks: the ticks it took, or -1. */
const until = (p, so, most, step = 20) => { const t = p.w.t; while (!so()) { if (p.w.t - t >= most) return -1; p.run(step); } return p.w.t - t; };
/** An open piece of ground, so many cells wide and high, with nothing on it, near the middle: its first cell. */
function field(p, wide, high, trees = false) {
  const lot = homes.lotOf(p.w, L); const h = heart(p); const ok = (c) => !!homes.lineTo(p.w, L, trees ? 'road' : 'fence', [], c, lot) && G.reach(p.w, L, c, h);
  for (const c of ringed(h, 34, 3)) { if ((c % WIDE) + wide > WIDE - 3 || Math.floor(c / WIDE) + high > G.HIGH - 3 || G.sideOf(p.w, L, c) !== G.sideOf(p.w, L, h)) continue; let all = true; for (let v = 0; v < high && all; v++) for (let u = 0; u < wide && all; u++) all = ok(c + v * WIDE + u); if (all) return c; } return null;
}
/** The cells round a rectangle, from a corner, beside where they began at the end. */
const round = (c, wide, high) => { const l = []; for (let u = 0; u < wide; u++) l.push(c + u); for (let v = 1; v < high; v++) l.push(c + v * WIDE + wide - 1); for (let u = wide - 2; u >= 0; u--) l.push(c + (high - 1) * WIDE + u); for (let v = high - 2; v > 0; v--) l.push(c + v * WIDE); return l; };
const across = (c, n) => Array.from({ length: n }, (_, i) => c + i); const down = (c, n) => Array.from({ length: n }, (_, i) => c + i * WIDE);
/** A thing as it stands once it is built. */
const stand = (p, piece, more = {}) => { const from = p.w.next; plan(p, { put: [piece] }); for (const x of sites(p).filter((y) => num(y.id) >= from)) { const b = G.BUILDS[G.builtOf(x)]; if (G.perOf(b)) x.holds = { [b.of]: G.perOf(b) }; x.n = { ...x.n, built: G.piecesOf(x) - 1 }; Object.assign(x, more); } return from; };
/** Everything that is marked, finished by somebody who stands there with all of it. */
const finish = (p) => { const far = !Object.values(p.w.looks).includes(L); if (far) p.watch(); const ok = finish0(p); if (far) p.watch(false); return ok; };
const finish0 = (p) => { for (let k = 0; k < 200 && sites(p).length; k++) { const x = sites(p)[0]; const b = G.BUILDS[G.builtOf(x)]; const n = G.piecesOf(x) - 1; if (x.n.what === 'road') { const cut = p.w.lands[L].survey.trees.filter((t) => G.cellsOf(x).includes(t[1]) && !p.w.lands[L].felled.includes(t[0])).map((t) => ({ do: 'fell', land: L, tree: t[0] })); for (const e of cut) p.put(['hands', e]); } if (!G.isDown(x) && G.perOf(b)) x.holds = { [b.of]: G.perOf(b) }; x.n = { ...x.n, built: n }; works(p, x); for (let i = 0; i < 6 && p.w.things[x.id]; i++) p.run(1); if (p.w.things[x.id]) { if (process.env.TELL) console.log(JSON.stringify([x, p.p(p.b), G.placeOf(p.w, p.p(p.b)), beside(p, x)])); return false; } } return !sites(p).length; };
/** Whoever is not played stands beside it and has one more tick to do at it. */
const works = (p, x) => p.put(put(p.b, beside(p, x)), ['homes', { do: 'plan', who: p.b, plan: { from: 'homes', why: { key: 'homes/building' }, steps: [{ do: 'act', act: { kind: 'homes/build', on: x.id, need: 1, trade: 'builder' } }], gone: 0, start: 0 } }]);
const beside = (p, x) => { const own = new Set([...G.cellsOf(x), ...(x.shut ?? [])]); return ringed(x.at, 4).find((c) => !own.has(c) && G.openAt(p.w, L, c) && G.byHand(p.w, p.p(p.b), x.at, c) && G.reach(p.w, L, c, heart(p))) ?? G.stand(p.w, L, x.at); };

/* ---- the order ---- */
const order = (seed) => {
  const p = town(seed, 4 + 4 * (seed % 3), { holds: { withies: 0 } }); if (seed % 2) p.watch(); const d = empty(); const n = spots(p.w, d, 'shelter', 9, heart(p), { far: 18 }); if (n < 9) return { skip: 1 }; d.first = [7, 8]; plan(p, d); const l = sites(p).map((x) => x.id); const want = [l[8], l[7], ...l.slice(0, 7)]; const many = 3 + Math.floor(G.peopleOf(p.w).length / 4);
  const begun = new Set(); let most = 0; for (let k = 0; k < 9 * 480 && sites(p).length; k++) {
    p.run(30); const at = G.offers.homes.atWork(p.w, T); if (at.length > many) return { bad: `${at.length} at once` }; const left = want.filter((i) => p.w.things[i]); const now = l.slice(7).some((i) => left.includes(i)) ? left.slice(0, 1) : left.slice(0, many); if (at.map((x) => x.id).join() !== now.join()) return { bad: `at ${at.map((x) => x.id)}, not ${now}` };
    for (const x of sites(p)) if (Number(x.n.built) || G.loads(x.holds ?? {})) begun.add(x.id); most = Math.max(most, sites(p).filter((x) => x.holds?.withies).length); for (const i of l) if (!p.w.things[i]) begun.add(i);
    for (const i of begun) if (left.indexOf(i) >= many) return { bad: `${i} begun before its turn` }; for (const f of want.slice(0, 2)) if (p.w.things[f] && want.slice(want.indexOf(f) + 1).some((i) => begun.has(i))) return { bad: `${[...begun]} begun before ${f} stands` }; if (most > many) return { bad: `withies in ${most} marks` };
  } return sites(p).length ? { bad: `${sites(p).length} left` } : { most };
};
/** Numbers are compared as numbers, and a mark of the Make page has its place among the others. */
const numbers = (seed) => {
  const p = town(seed, 3); p.w.next = 97; const d = empty(); spots(p.w, d, 'sign', 3, heart(p)); plan(p, d); const at = G.ringed; void at; const e = empty(); spots(p.w, e, 'sign', 3, heart(p)); mark(p, 'sign', e.put[0].at); plan(p, { put: e.put.slice(1) }); G.touched(p.w); const l = homes.atWork(p.w, T).map((x) => num(x.id)); const all = sites(p).map((x) => num(x.id)).sort((a, b) => a - b); return all[0] < 100 && all.at(-1) > 99 && l.join() === all.slice(0, l.length).join() ? {} : { bad: `${l} of ${all}` };
};
/** Nobody can go on with it: no stone is to be had, or no dry way leads there any more. It waits, and those behind it are built. */
const passed = (seed) => {
  const p = town(seed, 4); const c = field(p, 7, 1); if (c === null) return { skip: 1 }; stand(p, { what: 'road', cells: across(c, 6) }); if (!finish(p)) return { bad: 'no road' }; const d = empty(); spots(p.w, d, 'sign', 2, heart(p)); const can = G.PARTS.work.part; void can; const { work } = G.offers; const had = work.can; work.can = (w, t, g) => g !== 'stone' && had(w, t, g);
  try { plan(p, { put: [{ what: 'road', cells: across(c, 6) }, ...d.put], first: [0] }); const x = sites(p).find((y) => y.n.what === 'stone'); if (!x) return { bad: 'no stones marked' }; if (homes.atWork(p.w, T).includes(x)) return { bad: 'at work without stones' }; if (homes.atWork(p.w, T).length !== 2) return { bad: 'the others wait' }; } finally { work.can = had; }
  G.touched(p.w); return homes.atWork(p.w, T)[0]?.n.what === 'stone' ? {} : { bad: 'still passed over with stones there' };
};
const otherBank = (seed) => {
  const p = town(seed, 6, { holds: { wood: 30, withies: 20 } }); const h = heart(p); const { narrows } = p.w.lands[L].survey.places; if (narrows === undefined) return { skip: 1 }; const g = G.gridOf(p.w, L).ground; 
  const far = ringed(narrows, 16).filter((c) => G.sideOf(p.w, L, c) !== G.sideOf(p.w, L, h) && g[c] === '.'); const fits = (c, what = 'sign') => homes.checkPlan(p.w, 'u1', { ...empty(), put: [{ what, at: c }] }).fits[0].no?.key ?? null; const why = new Set(far.slice(0, 60).map((c) => fits(c))); if (why.has(null)) return { bad: 'green without a dry way' }; if (!why.has('homes/no-dry')) return { skip: 1 };
  const { line } = G.PARTS.river.riverOf(p.w, L); if (!line) return { skip: 1 }; const id = `x${p.w.next}`; p.put(['river', { do: 'thing', kind: 'river/trunk', land: L, at: narrows, more: { n: { from: narrows, made: 0 }, way: { cells: line, pace: 80, cart: 0, beast: 1 } } }]); const d = empty(); for (const what of ['shelter', 'store', 'barrel']) { const c = far.find((x) => { d.put.push({ what, at: x }); const no = homes.checkPlan(p.w, 'u1', d).fits.at(-1).no; if (no) d.put.pop(); return !no; }); if (c === undefined) return { skip: 1 }; }
  if (seed % 2) p.watch(); plan(p, d); if (sites(p).length !== 3 || homes.atWork(p.w, T).length !== 3) return { bad: 'not marked, or not at work, with a log there' }; const text = G.worldText(p.w); let wet = 0; for (let k = 0; k < 24 * 40 && sites(p).length; k++) { p.run(150); for (const q of G.peopleOf(p.w)) if (G.fills(q.load) > 1 && g[G.placeOf(p.w, q)] === ':') wet++; } if (sites(p).length && !p.w.things[id]) return { skip: 1 }; /* high water took it */ if (sites(p).length) return { bad: `${sites(p).length} not built: ${JSON.stringify(sites(p).map((x) => [x.n.what, x.n.built, x.holds]))}` };
  const day = (p.w.t - G.worldFrom(text).t) / DAY; p.w = G.worldFrom(text); p.log = []; p.put(['river', { do: 'gone', id }]); if (homes.atWork(p.w, T).length) return { bad: 'at work without a dry way' }; p.run(HOUR * 3); return sites(p).length === 3 ? { day, wet } : { bad: 'the marks are gone' };
};

/* ---- the entry ---- */
const again = (seed) => {
  const p = new Play(seed); p.run(HOUR * 2); const h = G.heartOf(p.w, Object.values(p.w.towns)[0]); const d = empty(); spots(p.w, d, 'shelter', 1, h); spots(p.w, d, 'sign', 1, h); road(p.w, d, h, 12); d.first = [1]; if (seed % 2) p.watch(); p.give('homes/plan', d).run(HOUR * 5); p.away(9); const l = sites(p); if (l.length) p.give('homes/plan', { ...empty(), away: [l[0].id], first: [l.at(-1).id] }); p.run(DAY);
  const q = new Play(seed, { begin: false }); G.live(q.w, p.log, p.w.t, G.parts, q.bag); return G.worldText(q.w) === G.worldText(p.w) ? { n: d.put.length } : { bad: 'the same log, another world' };
};
/** Whoever plays, down, asleep or by night: the marks are there at once, nobody walks for it, and what does not fit is left out. */
const whoever = (seed) => {
  const p = town(seed, 4); const d = empty(); if (spots(p.w, d, 'sign', 1, heart(p)) < 1) return { skip: 1 }; const { at } = d.put[0]; if (seed % 3 === 0) p.to(23); p.be(p.a); if (seed % 3 === 1) p.set(p.a, { down: p.w.t, health: 1 }); if (seed % 3 === 2) p.put(['homes', { do: 'plan', who: p.a, plan: { from: 'homes', why: { key: 'homes/sleep' }, steps: [{ do: 'sleep', at: null }], gone: 0, start: 0 } }]);
  const was = JSON.stringify(p.p(p.a).plan); const spot = p.at(p.a); const two = { put: [{ what: 'sign', at }, { what: 'sign', at }, { what: 'barrel', at: at + 1 }] }; const no = homes.checkPlan(p.w, 'u1', { ...empty(), ...two }).fits.map((f) => !f.no); plan(p, two); if (no.join() !== 'true,false,false') return { bad: `fits ${no}` };
  if (sites(p).length !== 1 || sites(p)[0].at !== at || sites(p)[0].town !== T) return { bad: `${sites(p).length} marks` }; return p.at(p.a) === spot && (JSON.stringify(p.p(p.a).plan) === was || seed % 3 !== 2) ? {} : { bad: 'they walk' };
};
const nonsense = (seed) => {
  const p = town(seed, 2); const d0 = empty(); spots(p.w, d0, 'barrel', 1, heart(p)); const { at } = d0.put[0]; /* where it would fit, if it were none */ const bad = [null, 7, 'x', [], {}, { ...empty(), land: 'l9_9' }, { ...empty(), land: '__proto__' }, { ...empty(), put: 'house' }, { ...empty(), put: [null] }, { ...empty(), put: [{ what: 'castle', at }] }, { ...empty(), put: [{ what: 'toString', at }] }, { ...empty(), put: [{ what: 'house' }] }, { ...empty(), put: [{ what: 'house', at: 1.5 }] }, { ...empty(), put: [{ what: 'house', at: -4 }] }, { ...empty(), put: [{ what: 'house', at: 'x' }] }, { ...empty(), put: [{ what: 'road', at }] }, { ...empty(), put: [{ what: 'road', cells: [] }] }, { ...empty(), put: [{ what: 'road', cells: ['a'] }] }, { ...empty(), put: [{ what: 'fence', cells: [1e9] }] }, { ...empty(), put: [{ what: 'cart', at }] }, { ...empty(), put: [{ what: 'basket', at }] }, { ...empty(), put: [{ what: 'stone', cells: [at] }] }, { ...empty(), away: [7] }, { ...empty(), away: {} }, { ...empty(), keep: [null] }, { ...empty(), first: [-1] }, { ...empty(), first: [{}] }, { ...empty(), put: Array(1001).fill({ what: 'sign', at }) },
    { ...empty(), away: ['x99999', '__proto__', p.a, T], keep: ['x99999'], first: [99, 'x99999'] }, { ...empty(), put: [{ what: 'road', cells: [at, at + 1, at] }] }, { ...empty(), put: [{ what: 'road', cells: [at, at + 5] }] }];
  const text = G.worldText(p.w); const bare = G.worldFrom(text); G.live(bare, [], p.w.t + 1, G.parts, { parts: G.parts, refused: [], flow: {} }); const want = G.worldText(bare);
  for (const d of bad) { const w = G.worldFrom(text); const bag = { parts: G.parts, refused: [], flow: {} }; G.live(w, [{ t: w.t, by: 'u1', k: 'homes/plan', d }], w.t + 1, G.parts, bag); if (G.worldText(w) !== want || bag.refused.length) return { bad: `${JSON.stringify(d)?.slice(0, 80)} did something ${bag.refused[0]?.why ?? ''}` }; } return { n: bad.length };
};
const limits = (seed) => {
  const p = town(seed, 2); const d = empty(); spots(p.w, d, 'sign', 1, heart(p)); const l = ringed(heart(p), 20, 2); const all = [...Array(105).keys()].map((i) => ({ what: 'sign', at: l[i * 11] })); const { fits } = homes.checkPlan(p.w, 'u1', { ...empty(), put: all }); if (fits.slice(100).some((f) => f.no?.key !== 'homes/no-more') || fits.slice(0, 100).some((f) => f.no?.key === 'homes/no-more')) return { bad: 'not a hundred pieces' };
  const c = field(p, 12, 6); if (c === null) return { skip: 1 }; const snake = (n) => { const o = []; for (let v = 0; o.length < n; v++) for (let u = 0; u < 12 && o.length < n; u++) o.push(c + v * WIDE + (v % 2 ? 11 - u : u)); return o; }; const long = Array(6).fill({ what: 'road', cells: snake(72) }); const k = homes.checkPlan(p.w, 'u1', { ...empty(), put: long }).fits.map((f) => f.no?.key === 'homes/no-more'); return k.join() === 'false,false,false,false,false,true' ? {} : { bad: `of 72 cells: ${k}` };
};

/* ---- a road ---- */
/** Through trees: they are cut first, by somebody with an axe, the wood lies there, and it is a way once the whole stretch is done. */
const throughWoods = (seed) => {
  const p = town(seed, 8, { holds: { wood: 6, stone: 4 } }); const { trees } = p.w.lands[L].survey; const lot = homes.lotOf(p.w, L); const h = heart(p); const at = new Set(trees.map((t) => t[1])); let l = null; for (const c of ringed(h, 26, 3)) { const q = across(c, 6); if (q.filter((x) => at.has(x)).length >= 2 && homes.lineNo === undefined && q.every((x) => homes.lineTo(p.w, L, 'road', [], x, lot)) && G.reach(p.w, L, h, G.stand(p.w, L, c)) && G.sideOf(p.w, L, c) === G.sideOf(p.w, L, h)) { l = q; break; } } if (!l) return { skip: 1 };
  if (seed % 2) p.watch(); plan(p, { put: [{ what: 'road', cells: l }] }); const x = sites(p)[0]; if (!x) return { bad: 'not marked' }; const mine = trees.filter((t) => l.includes(t[1])).map((t) => t[0]); const axes = () => Object.values(p.w.people).reduce((n, q) => n + (q.kit?.axe ?? 0), 0); void axes; let early = 0;
  const t = until(p, () => { const y = p.w.things[x.id]; if (y && Number(y.n.built) && mine.some((i) => !p.w.lands[L].felled.includes(i))) early++; return !y; }, DAY * 4, 10); if (t < 0) return { bad: `not built: ${JSON.stringify([x.n, mine.map((i) => p.w.lands[L].felled.includes(i))])}` }; const r = of(p, 'homes/road')[0];
  if (early) return { bad: 'laid before the trees were cut' }; if (!r || r.way?.pace !== 125 || !r.way.cart || G.cellsOf(r).join() !== l.join()) return { bad: `no road ${JSON.stringify(r)}` }; const g = G.gridOf(p.w, L).pace; if (l.some((c) => g.foot[c] !== 125 || g.cart[c] !== 125)) return { bad: 'walked on as before' }; return mine.every((i) => p.w.lands[L].felled.includes(i)) ? { h: t / HOUR } : { bad: 'trees on it' };
};
/** Drawn again over earth that stands it is stones: one for each cell, and faster. Half a stretch is no way yet. */
const stones = (seed) => {
  const p = town(seed, 4, { holds: { stone: 9 } }); const c = field(p, 7, 2); if (c === null) return { skip: 1 }; const l = across(c, 6); stand(p, { what: 'road', cells: l }); const x = sites(p)[0]; x.n = { ...x.n, built: 3 }; p.run(1); if (G.gridOf(p.w, L).pace.foot[c] !== 100) return { bad: 'half of it is a way' }; if (!finish(p)) return { bad: 'no road' };
  if (homes.checkPlan(p.w, 'u1', { ...empty(), put: [{ what: 'road', cells: l }] }).cost.stone !== 6) return { bad: 'not six stones' }; plan(p, { put: [{ what: 'road', cells: l }] }); full(p); if (until(p, () => !sites(p).length, DAY * 3) < 0) return { bad: 'no stones laid' }; if (G.gridOf(p.w, L).pace.foot[c] !== 150) return { bad: `pace ${G.gridOf(p.w, L).pace.foot[c]}` };
  const no = homes.checkPlan(p.w, 'u1', { ...empty(), put: [{ what: 'road', cells: l }] }).fits[0].no?.key; return no === 'homes/no-same' ? {} : { bad: `a third time: ${no}` };
};
/** The same walk near and far, over a road that lies along it. */
const walked = (seed) => {
  const p = town(seed, seed % 2 ? 3 : 30); const c = field(p, 20, 1); if (c === null) return { skip: 1 }; stand(p, { what: 'road', cells: across(c, 20) }); if (!finish(p)) return { bad: 'no road' }; const text = G.worldText(p.w); const took = []; const legs = Array.from({ length: 60 }, (_, i) => ({ do: 'go', to: i % 2 ? c : c + 19 }));
  for (const near of [true, false]) { p.w = G.worldFrom(text); p.log = []; p.watch(near); p.put(put(p.b, c), [HANDS, { do: 'plan', who: p.b, plan: { from: 'hands', why: { key: 'hands/idle' }, steps: legs, gone: 0, start: c } }]); p.run(5 * HOUR); took.push(60 - (p.p(p.b).plan?.why.key === 'hands/idle' ? p.p(p.b).plan.steps.length : 60)); }
  return took[0] > 20 && Math.abs(took[0] - took[1]) <= 1 ? { took } : { bad: `near ${took[0]} times along it, far ${took[1]}` };
};

/* ---- a fence ---- */
/** Where a fence of 8 by 7 cells and a road through its right side may go, over ground that can be walked on. */
const box = (p) => {
  const lot = homes.lotOf(p.w, L); const h = heart(p); const g = G.gridOf(p.w, L).pace; const goes = (what, c) => !!homes.lineTo(p.w, L, what, [], c, lot);
  for (const c of ringed(h, 40, 9)) { if ((c % WIDE) + 13 > WIDE - 3 || Math.floor(c / WIDE) + 8 > G.HIGH - 3 || G.sideOf(p.w, L, c) !== G.sideOf(p.w, L, h) || !goes('fence', c)) continue; const inner = []; for (let v = 0; v < 7; v++) for (let u = 0; u < 8; u++) inner.push(c + v * WIDE + u); if (inner.every((x) => g.beast[x] > 0 && g.foot[x] > 0) && across(c + 3 * WIDE + 4, 7).every((x) => goes('road', x) && g.cart[x] > 0) && round(c, 8, 7).every((x) => goes('fence', x)) && G.reach(p.w, L, c, h)) return c; } return null;
};
/** A gate where a road crosses it, whichever was there first; none where it closes nothing; and one by itself where somebody would be cut off. */
const gates = (seed) => {
  const p = town(seed, 4); const c = box(p); if (c === null) return { skip: 1 }; const l = round(c, 8, 7); const r = across(c + 3 * WIDE + 4, 7); const cross = c + 3 * WIDE + 7; const F = { what: 'fence', cells: l }; const R = { what: 'road', cells: r }; const text = G.worldText(p.w);
  const alone = homes.checkPlan(p.w, 'u1', { ...empty(), put: [F] }).fits[0]; if (alone.gates.length !== 1 || alone.shut?.length !== 30) return { bad: `alone: gates ${alone.gates}, ${alone.shut?.length} cells inside` }; const sides = [...l].sort((a, b) => G.apart2(a, heart(p)) - G.apart2(b, heart(p)) || a - b).filter((x) => { const [u, v] = [(x - c) % WIDE, Math.floor((x - c) / WIDE)]; const d = u === 0 ? -1 : u === 7 ? 1 : v === 0 ? -WIDE : WIDE; return !((u === 0 || u === 7) && (v === 0 || v === 6)) && G.openAt(p.w, L, x + d) && G.openAt(p.w, L, x - d); }); const { cart } = G.gridOf(p.w, L).pace; /* the nearest that is wide enough for a cart, if there is one */ const wide = (x) => [1, WIDE].some((d) => [x - d, x, x + d].every((y) => cart[y] > 0) && [x - d, x + d].every((y) => !l.includes(y))); const near = sides.find(wide) ?? sides[0]; if (alone.gates[0] !== near) return { bad: `the gate at ${alone.gates[0]}, not ${near}` };
  const gap = homes.checkPlan(p.w, 'u1', { ...empty(), put: [{ what: 'fence', cells: l.slice(0, -2) }] }).fits[0]; if (gap.shut !== null || gap.gates.length || gap.ends?.join() !== `${l[0]},${l.at(-3)}`) return { bad: 'a gap is not seen' };
  for (const how of ['fence road', 'road fence', 'fence, road', 'road, fence', 'stands, road', 'stands, fence']) {
    p.w = G.worldFrom(text); p.log = []; const [a, b] = how.endsWith('road') ? [F, R] : [R, F]; if (how.includes(',')) { if (how.startsWith('stands')) { stand(p, a); if (!finish(p)) return { bad: `${how}: not built` }; } else plan(p, { put: [a] }); plan(p, { put: [b] }); } else plan(p, { put: [a, b] });
    const marked = sites(p).filter((x) => x.n.what === 'fence').concat(of(p, 'homes/fence')).flatMap((x) => String(x.n.gates ?? '').split(',').filter(Boolean).map(Number)); if (!marked.includes(cross)) return { bad: `${how}: no gate at the crossing, ${marked}` }; if (!finish(p)) return { bad: `${how}: not built` };
    const g = G.gridOf(p.w, L).pace; if (!(g.foot[cross] > 0) || !(g.cart[cross] > 0) || g.beast[cross] !== 0) return { bad: `${how}: ${g.foot[cross]}, ${g.cart[cross]}, ${g.beast[cross]} in the gate` }; const own = l.filter((x) => !marked.includes(x)); if (own.some((x) => g.foot[x] || g.beast[x] || g.cart[x])) return { bad: `${how}: open where it is shut` }; if (!G.reach(p.w, L, heart(p), c + WIDE * 2 + 2)) return { bad: `${how}: nobody gets in` };
  } return {};
};
/** Whoever stands in it, on its cells or beside while it is built gets out again, stretch by stretch; and a mark shuts nothing. */
const nobodyIn = (seed) => {
  const p = town(seed, 8, { holds: { withies: 60 } }); const c = box(p); if (c === null) return { skip: 1 }; const l = round(c, 8, 7); if (seed % 2) p.watch(); plan(p, { put: [{ what: 'fence', cells: l }] }); if (l.some((x) => !G.openAt(p.w, L, x))) return { bad: 'a mark shuts' }; full(p); const inside = c + 3 * WIDE + 3; let n = 0; const held = G.peopleOf(p.w).map((q) => q.id);
  for (let k = 0; k < 800 && sites(p).length; k++) { p.run(30); p.lone(); const i = held[k % held.length]; if (k % 5 === 0 && k < 200) p.put(put(i, G.stand(p.w, L, k % 10 ? inside : l[(k * 7) % l.length])), ['hands', { do: 'plan', who: i, plan: null }]); for (const q of G.peopleOf(p.w)) { const at = G.placeOf(p.w, q); if (!G.openAt(p.w, L, at)) return { bad: `${q.id} stands in the fence` }; if (!G.reach(p.w, L, at, p.store().at)) return { bad: `${q.id} is shut in, ${sites(p).length} marks left` }; } n++; }
  if (sites(p).length) return { bad: `${sites(p).length} marks left` }; const all = of(p, 'homes/fence').flatMap((x) => G.cellsOf(x)); return all.length === l.length ? { n } : { bad: `${all.length} cells of ${l.length}` };
};
/** On foot and with a cart through a gate, near, far and while the game is closed. */
const through = (seed) => {
  const p = town(seed, 3); const c = box(p); if (c === null) return { skip: 1 }; const l = round(c, 8, 7); const y = c + 3 * WIDE; stand(p, { what: 'fence', cells: l }); stand(p, { what: 'road', cells: across(y + 4, 6) }); if (!finish(p)) return { bad: 'not built' }; const inn = y + 4; const out = y + 9; const text = G.worldText(p.w);
  for (const cart of [false, true]) for (const how of ['near', 'far', 'closed']) {
    p.w = G.worldFrom(text); p.log = []; p.watch(how === 'near'); p.to(9); p.put(put(p.b, out)); if (cart) { const id = `x${p.w.next}`; p.put(['hands', { do: 'thing', kind: 'hands/cart', land: L, at: out, more: { town: T, room: 40, pull: 1, holds: {} } }], ['hands', { do: 'hitch', who: p.b, at: id }]); p.p(p.b).pulls ??= id; p.w.things[id].puller = p.b; }
    for (const to of [inn, out]) { p.put(['hands', { do: 'plan', who: p.b, plan: { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'go', to }, { do: 'wait', ticks: 9e6 }], gone: 0, start: p.at(p.b) } }]); if (how === 'closed') p.away(1); else p.run(HOUR + 20); if (p.at(p.b) !== to) return { bad: `${how}${cart ? ' with a cart' : ''}: at ${p.at(p.b)}, not ${to}` }; }
  } return {};
};

/* ---- taking away ---- */
const KINDS = ['shelter', 'store', 'barrel', 'sign', 'house', 'fire', 'road', 'fence', 'stone', 'basket'];
/** Taken down by whoever is told to, and by hand: the same comes back, in a quarter of the time it took. */
const half = (seed) => {
  const what = KINDS[seed % KINDS.length]; const p = town(seed, 3, { holds: { wood: 40, withies: 40, stone: 20 } }); const b = G.BUILDS[what]; let cells = null; let at = null; if (b.line) { const c = field(p, 8, 1); if (c === null) return { skip: 1 }; cells = across(c, 7); } else { const d = empty(); if (!spots(p.w, d, what === 'basket' ? 'store' : what, 1, heart(p), { far: 18 })) return { skip: 1 }; at = d.put[0].at; }
  if (what === 'basket') p.put(['homes', { do: 'thing', kind: 'life/store', land: L, at, more: { town: T, room: 60, holds: {}, n: { basket: 1 } } }]); else { stand(p, { what: what === 'stone' ? 'road' : what, ...(cells ? { cells } : { at }) }); if (!finish(p)) return { bad: `${what}: not built` }; if (what === 'stone') { stand(p, { what: 'road', cells }); if (!finish(p)) return { bad: 'no stones' }; } }
  const made = of(p, b.kind).filter((x) => (cells ? G.cellsOf(x).some((c) => cells.includes(c)) && (what === 'stone' ? x.n.stone : !x.n.stone) : x.at === at)); if (!made.length) return { bad: `${what} does not stand` }; const n = cells ? cells.length : b.n; const want = Math.floor((n * G.perOf(b)) / 2); if (what === 'store') made[0].holds = { stone: 3 }; if (made[0].light && what === 'fire') made[0].light.to = -1;
  const text = G.worldText(p.w); const lies = (from) => { let k = 0; for (const x of of(p, 'hands/heap')) if (num(x.id) >= from) k += x.holds?.[b.of] ?? 0; return k; }; const got = [];
  { p.watch(); plan(p, { away: [made[0].id] }); const l = sites(p).filter((x) => G.isDown(x) && (what !== 'stone' || G.builtOf(x) === 'stone')); /* the earth under the stones comes down with them */ if (l.length !== made.length) return { bad: `${what}: ${l.length} marks for ${made.length}` }; let toil = 0; for (const x of l) toil += Number(x.n.all) * Math.ceil(b.piece / 4); if (Math.abs(toil * 4 - n * b.piece) > 4 * n) return { bad: `${what}: ${toil} ticks to take down what took ${n * b.piece}` };
    if (made.some((x) => !p.w.things[x.id])) return { bad: 'gone at once' }; let back = 0; for (const x of [...l]) { const f2 = p.w.next; x.n = { ...x.n, built: G.piecesOf(x) - 1 }; works(p, x); if (!p.w.things[String(x.n.down)]) return { bad: 'gone before its last piece' }; p.run(1); let k = 0; while (p.w.things[x.id] && k++ < 5) p.run(1); back += lies(f2); } if (made.some((x) => p.w.things[x.id]) || sites(p).some((x) => l.some((y) => y.id === x.id))) return { bad: `${what} still stands` }; got.push(back); }
  if (['shelter', 'barrel', 'sign', 'basket', 'fire'].includes(what)) { p.w = G.worldFrom(text); p.log = []; p.be(p.a); const y = p.w.things[made[0].id]; if (what === 'fire') y.light.to = p.w.t - 1; const at2 = p.near(y.at, (c) => G.openAt(p.w, L, c) && G.apart2(c, cells ? cells[0] : y.at) <= 5 && G.apart2(c, y.at) > 0) ?? y.at; p.put(put(p.a, at2)); p.p(p.a).load = {}; G.forget(p.w); const f3 = p.w.next; const o = p.offers().find((q) => ['homes/take-away', 'hands/fire-away'].includes(q.act.kind) && !q.whyNot && (q.give?.d?.at ?? q.act.on) === y.id); if (o) { p.press(o); if (p.w.things[y.id]) return { bad: `${what}: by hand it stays` }; got.push(lies(f3)); } else return { bad: `${what}: not offered by hand: ${p.offers().map((q) => q.act.kind)}` }; }
  return got.every((k) => k === want) ? { what } : { bad: `${what}: ${got} back, not ${want}` };
};
/** A mark that nobody began is gone at once, and what was brought lies there; one that was begun is taken down piece by piece; and it can be let stand. */
const marked = (seed) => {
  const p = town(seed, 3); const d = empty(); if (spots(p.w, d, 'store', 2, heart(p), { far: 16 }) < 2) return { skip: 1 }; plan(p, d); const [a, b] = sites(p); a.holds = { wood: 5 }; b.holds = { wood: 3 }; b.n = { ...b.n, built: 5 }; const wood = goods(p, 'wood'); plan(p, { away: [a.id, b.id] }); if (p.w.things[a.id]) return { bad: 'the mark stands' }; if (!of(p, 'hands/heap').some((x) => x.at === a.at && x.holds.wood === 5) || goods(p, 'wood') !== wood) return { bad: 'what was brought is lost' };
  const x = sites(p).find((y) => y.n.down === b.id); if (!x || G.piecesOf(x) !== 5) return { bad: 'half of it is not taken down' }; plan(p, { keep: [b.id] }); if (sites(p).some(G.isDown) || !p.w.things[b.id]) return { bad: 'not let stand' }; plan(p, { away: [b.id] }); p.w.people[p.a].load = {}; const y = sites(p).find(G.isDown); full(p); if (until(p, () => !p.w.things[b.id] && !p.w.things[y.id], DAY * 2) < 0) return { bad: `nobody takes it down: ${JSON.stringify(y.n)}` }; return {};
};
/** The camp's first store comes down: another takes its place, and what it held is brought there. */
const firstStore = (seed) => {
  const p = town(seed, 6); const d = empty(); if (!spots(p.w, d, 'store', 1, heart(p), { far: 14 })) return { skip: 1 }; stand(p, d.put[0]); if (!finish(p)) return { bad: 'no second store' }; const old = p.store(); old.room = 60; const next = of(p, 'life/store').find((x) => x !== old && x.town === T && x.id !== old.id && !x.n.basket); if (p.w.towns[T].store !== old.id) return { skip: 1 }; old.holds = { food: 12, wood: 5 }; if (seed % 2) p.watch(); p.to(7).run(20); plan(p, { away: [old.id] });
  if (p.w.towns[T].store !== old.id) return { bad: `not used till the end: ${old.id} ${p.w.towns[T].store} ${p.w.things[old.id]?.kind}` }; if (until(p, () => !p.w.things[old.id], DAY * 2) < 0) return { bad: 'it stands' }; if (p.w.towns[T].store !== next.id) return { bad: `the first store is ${p.w.towns[T].store}, not ${next.id}` }; return until(p, () => !of(p, 'hands/heap').some((x) => x.at === old.at && x.holds?.food), DAY * 2) < 0 ? { bad: `it lies there still: ${JSON.stringify(of(p, 'hands/heap').filter((x) => x.at === old.at).map((x) => x.holds))}` } : {};
};
/** All of a line at once; and nothing that is no piece of a plan. */
const whole = (seed) => {
  const p = town(seed, 3); const c = field(p, 16, 1); if (c === null) return { skip: 1 }; stand(p, { what: 'fence', cells: across(c, 16) }); if (!finish(p)) return { bad: 'no fence' }; const l = of(p, 'homes/fence'); if (l.length !== 3) return { bad: `${l.length} stretches` }; plan(p, { away: [l[1].id] }); if (sites(p).filter(G.isDown).length !== 3) return { bad: 'not the whole line' }; plan(p, { keep: [l[2].id] }); if (sites(p).length) return { bad: 'not all of it let stand' };
  const others = [['night', { do: 'thing', kind: 'night/post', land: L, at: c + WIDE, more: { town: T } }], ['jobs', { do: 'thing', kind: 'jobs/well', land: L, at: c + WIDE + 3, more: { town: T } }], ['boar', { do: 'thing', kind: 'boar/fence', land: L, at: c + WIDE + 6, more: { town: T } }], ['work', { do: 'thing', kind: 'work/road', land: L, at: c + WIDE + 9, more: { town: T, way: { cells: [c + WIDE + 9], pace: 125 } } }]]; const from = p.w.next; for (const e of others) { try { p.put(e); } catch { /* there is no such thing */ } } const ids = Object.keys(p.w.things).filter((i) => num(i) >= from && p.w.things[i].kind !== 'homes/site'); plan(p, { away: ids }); return !sites(p).length && ids.every((i) => p.w.things[i]) ? { n: ids.length } : { bad: 'something is taken down that is none of theirs' };
};
/** A campfire of the plan burns when it is ready, as any other does, and the story goes on past a road, a fence and what comes down. */
const campfire = (seed) => {
  const p = town(seed, 3, { holds: { withies: 9 } }); const d = empty(); if (!spots(p.w, d, 'fire', 1, heart(p), { far: 14 })) return { skip: 1 }; full(p); if (homes.checkPlan(p.w, 'u1', d).cost.withies !== 4) return { bad: 'not four sticks' }; const n = of(p, 'hands/fire').length; plan(p, d); if (until(p, () => !sites(p).length, DAY * 2) < 0) return { bad: 'not built' }; const f = of(p, 'hands/fire').find((x) => x.at === d.put[0].at); return f && of(p, 'hands/fire').length === n + 1 && f.light.to > p.w.t && f.town === T ? {} : { bad: `no fire: ${JSON.stringify(f)}` };
};
const story = (seed) => {
  const p = town(seed, 3); const goal = () => JSON.stringify(G.parts.flatMap((q) => q.goals?.(p.w, p.p(p.a)) ?? q.goal?.(p.w, p.p(p.a)) ?? [])); const was = goal(); const c = field(p, 8, 1); if (c === null) return { skip: 1 }; plan(p, { put: [{ what: 'road', cells: across(c, 6) }] }); const now = goal(); const h = of(p, 'homes/house')[0]; plan(p, { away: [sites(p)[0].id, h.id] }); const then = goal(); return was === now && was === then ? {} : { bad: `the next step was ${was.slice(0, 90)}, is ${(was === now ? then : now).slice(0, 90)}` };
};

/* ---- a town of about forty marks ---- */
/** Lived with the plan, or without it. Everything stands within forty days, everybody gets to the store every day, no load is lost, and nobody goes without a meal who would not have without. */
function lived(seed, near, drawn) {
  const p = town(seed); const { d, n } = townOf(p.w, heart(p), { cut: cutter(p.w, L, p.bag) }); const marks = marksOf(p.w, d); if (near) p.watch(); const { part } = G.PARTS.family; const { hour } = part; part.hour = (...a) => hour(...a).filter((e) => e.do !== 'join' && e.say?.key !== 'family/born'); let lost = null; let cut = null; let day = null; let missed = 0;
  try {
    const flow = () => G.GOODS.map((g) => goods(p, g) - (p.bag.flow[g] ?? 0)); if (drawn) plan(p, d); const at = sites(p).length; const base = flow(); let far = 0; const want = drawn ? 40 : drawn === false ? 40 : 0;
    for (let k = 1; k <= want; k++) { p.run(DAY); const l = G.peopleOf(p.w); missed += l.filter((q) => q.hunger > 0).length; const s = p.w.things[p.w.towns[T].store]; for (const q of l) if (s && G.sideOf(p.w, L, G.placeOf(p.w, q)) === G.sideOf(p.w, L, s.at) && !G.reach(p.w, L, G.placeOf(p.w, q), s.at)) cut ??= `${q.id} does not get to the store on day ${k}`; const now = flow(); const i = now.findIndex((x, j) => x !== base[j]); if (i >= 0) lost ??= `${G.GOODS[i]}: ${now[i] - base[i]} on day ${k}`; if (day === null && !sites(p).length) { day = k; far = k + 3; } if (drawn && day !== null && k >= Math.max(far, 10)) break; if (!drawn && k >= drawn0) break; }
    return { p, n, marks, at, day, lost, cut, missed, days: Math.round(p.w.t / DAY), left: sites(p).map((x) => `${x.id} ${x.n.what} ${x.n.built}/${G.piecesOf(x)}`) };
  } finally { part.hour = hour; }
}
let drawn0 = 40;
const forty = (near) => (seed) => {
  const a = lived(seed, near, true); if (!a.n.fence) return { bad: 'no closed fence' }; if (a.n.house < 3) return { bad: `${a.n.house} houses` }; if (a.at !== a.marks) return { bad: `${a.at} marks of ${a.marks}` }; if (a.day === null) return { bad: `not built in 40 days: ${a.left.slice(0, 3)}` }; if (a.cut || a.lost) return { bad: a.cut ?? a.lost };
  drawn0 = Math.max(a.day + 3, 10); const b = lived(seed, near, false); return a.missed > b.missed ? { bad: `${a.missed} went hungry, ${b.missed} without a plan` } : { day: a.day, marks: a.marks, houses: a.n.house, hungry: a.missed, without: b.missed };
};
const LONG = { far: 'forty marks, lived far away', watched: 'forty marks, watched' }; if (isMainThread && process.argv[3]) process.env.VALLEYS = process.argv[3]; const only = process.env.VALLEYS?.split('-').map(Number); const some = (f) => (seed) => (only && (seed < only[0] || seed > only[1]) ? { out: 1 } : f(seed));

/* ---- what was found by reading ---- */
const checked = (p, d) => homes.checkPlan(p.w, 'u1', { ...empty(), ...d });
/** Half built and then to be taken down: nobody builds on at it, and it ends as nothing. */
const downOnly = (seed) => {
  const p = town(seed, 8, { holds: { wood: 60 } }); const d = empty(); if (!spots(p.w, d, 'store', 1, heart(p))) return { skip: 1 }; plan(p, d); const { id } = sites(p)[0]; p.to(8); if (seed % 2) p.watch(); full(p); if (until(p, () => (p.w.things[id]?.n.built ?? 9) >= 3, DAY * 2, 5) < 0 || !p.w.things[id]) return { skip: 1 }; const was = p.w.things[id].n.built; const stores = of(p, 'life/store').length; plan(p, { away: [id] }); let most = was; until(p, () => { most = Math.max(most, p.w.things[id]?.n.built ?? 0); return !p.w.things[id]; }, DAY, 5);
  return most > was ? { bad: `${was} pieces, and then ${most}` } : p.w.things[id] ? { bad: 'it is still there' } : of(p, 'life/store').length > stores ? { bad: 'a new store stands' } : {};
};
/** A marked house, erased and drawn again on the spot, a sign or a road there. */
const redrawn = (seed) => {
  const p = town(seed, 3); const fits = (d) => !checked(p, d).fits[0].no; const c = ringed(heart(p), 20, 4).find((q) => fits({ put: [{ what: 'house', at: q }] }) && fits({ put: [{ what: 'sign', at: q }] }) && fits({ put: [{ what: 'road', cells: across(q - 1, 3) }] })); if (c === undefined) return { skip: 1 }; const again = [{ what: 'house', at: c }, { what: 'sign', at: c }, { what: 'road', cells: across(c - 1, 3) }]; plan(p, { put: [again[0]] }); const [x] = sites(p); const no = again.filter((q) => !fits({ away: [x.id], put: [q] })); if (no.length) return { bad: `red where only an erased mark was: ${no.map((q) => q.what)}` };
  plan(p, { away: [x.id], put: [again[0]] }); const l = sites(p); return l.length === 1 && l[0].id !== x.id && !G.openAt(p.w, L, c) ? {} : { bad: `${l.length} marks` };
};
/** A fence that ends at the shallows has a gate as well: nobody has to wade out of it. */
const atShallows = (seed) => {
  const p = town([11, 43, 60, 7][seed - 1], 3); const { ground } = G.gridOf(p.w, L); const flood = (from) => { const { foot } = G.gridOf(p.w, L).pace; const l = new Set([from]); for (const c of l) for (const d of [1, -1, WIDE, -WIDE]) if (foot[c + d] > 0 && ground[c + d] !== ':') l.add(c + d); return l; }; const h = G.stand(p.w, L, heart(p)); const was = flood(h); const d = empty(); if (!fence(p.w, d, heart(p), cutter(p.w, L, p.bag))) return { skip: 1 }; plan(p, d); if (!finish(p)) return { bad: 'not built' };
  const walls = new Set(of(p, 'homes/fence').flatMap((x) => [...G.cellsOf(x)])); const now = flood(h); const cut = [...was].filter((c) => !now.has(c) && !walls.has(c)).length; return cut ? { bad: `${cut} cells that are only reached through the shallows` } : {};
};
/** Closed on all sides is closed, however small. */
const smallRing = (seed) => { const p = town(seed, 3); const c = field(p, 5, 5); if (c === null) return { skip: 1 }; for (const [a, b] of [[3, 3], [4, 4], [5, 4]]) { const f = checked(p, { put: [{ what: 'fence', cells: round(c, a, b) }] }).fits[0]; if (f.shut?.length !== (a - 2) * (b - 2) || f.gates.length !== 1) return { bad: `${a} by ${b}: ${f.shut?.length ?? 'a gap'}, ${f.gates.length} gates` }; } return {}; };
/** No fire, no lamp post, no well and no young tree on a road, marked or there. */
const offRoads = (seed) => {
  const p = town(seed, 3); const c = field(p, 6, 3); if (c === null) return { skip: 1 }; p.be(p.a); const kinds = [['hands', 'hands/fire'], ['hands', 'hands/plant'], ['night', 'night/post'], ['jobs', 'jobs/well']]; const fit = () => { p.put(put(p.a, c + WIDE)); return kinds.filter(([n, k]) => !G.PARTS[n].part.fits(p.w, p.p(p.a), k, c + 1)).map(([, k]) => k); }; const before = fit(); if (before.length < 2) return { skip: 1 };
  plan(p, { put: [{ what: 'road', cells: across(c, 6) }] }); const marked = fit().filter((k) => k !== 'jobs/well'); if (!finish(p)) return { bad: 'no road' }; const there = fit().filter((k) => k !== 'jobs/well'); /* a well goes beside the spot, so it is asked for its own */ const at = G.PARTS.jobs.wellSpot(p.w, L, c + 1); return marked.length || there.length || across(c, 6).includes(at) ? { bad: `fits: marked ${marked}, there ${there}, a well at ${at}` } : {};
};
/** The last of the wood stays for the fire, and what is put first does not hold up the rest for it. */
const lastWood = (seed) => { const p = town(seed, 6, { holds: { wood: 4, withies: 40 } }); const d = empty(); if (!spots(p.w, d, 'store', 1, heart(p)) || spots(p.w, d, 'shelter', 2, heart(p), { far: 18 }) < 2) return { skip: 1 }; p.w.lands[L].felled.push(...p.w.lands[L].survey.trees.map((t) => t[0])); p.w = G.worldFrom(G.worldText(p.w)); p.log = []; d.first = [0]; plan(p, d); for (let k = 0; k < 8; k++) { full(p); p.run(DAY / 4); } const l = sites(p).map((x) => x.n.what); return l.join() === 'store' ? {} : { bad: `left: ${l}` }; };
/** The only wood is over the river, where no dry way leads: nobody wades with it to a mark. */
const noWading = (seed) => {
  const p = town(seed, 6); const { ground } = G.gridOf(p.w, L); const h = heart(p); const far = ringed(h, 40, 4).find((c) => G.sideOf(p.w, L, c) !== G.sideOf(p.w, L, h) && ground[c] === '.' && G.reach(p.w, L, h, c)); if (far === undefined || homes.dryWay(p.w, L, h, far)) return { skip: 1 }; p.put(['homes', { do: 'thing', kind: 'life/store', land: L, at: far, more: { town: T, room: 200, holds: { wood: 60 } } }]); p.store().holds.wood = 0; const d = empty(); if (!spots(p.w, d, 'store', 1, h)) return { skip: 1 }; plan(p, d); p.watch(); full(p);
  for (let i = 0; i < 700; i++) { p.run(10); for (const q of G.peopleOf(p.w)) if (q.plan?.slot?.startsWith('homes/timber') && (q.load.wood ?? 0) > 0 && ground[G.placeOf(p.w, q)] === ':') return { bad: `${q.id} wades with it` }; } return {};
};
/** Whoever is on the way to a later mark stops when another is put first. */
const stopsFor = (seed) => {
  const p = town(seed, 8, { holds: { wood: 60 } }); const d = empty(); if (spots(p.w, d, 'barrel', 5, heart(p), { far: 18, least: 5 }) < 5) return { skip: 1 }; p.to(8); full(p); if (seed % 2) p.watch(); plan(p, d); const l = sites(p).map((x) => x.id); until(p, () => G.peopleOf(p.w).some((q) => q.plan?.slot?.startsWith('homes/timber')), 600, 1); const had = l.filter((i) => p.w.things[i]?.holds?.wood); plan(p, { first: [l[4]] }); let bad = null;
  until(p, () => { for (const i of l.slice(0, 4)) if (!had.includes(i) && p.w.things[l[4]] && (p.w.things[i]?.holds?.wood || p.w.things[i]?.n.built)) bad = i; return bad || !p.w.things[l[4]]; }, DAY, 5); return bad ? { bad: `${bad} is begun before the first` } : {};
};
/** The earth and the stones on it are one road. */
const oneRoad = (seed) => { const p = town(seed, 3); const c = field(p, 6, 1); if (c === null) return { skip: 1 }; const cells = across(c, 6); for (let k = 0; k < 2; k++) { plan(p, { put: [{ what: 'road', cells }] }); if (!finish(p)) return { bad: 'not built' }; } const r = of(p, 'homes/road'); if (r.length !== 2) return { bad: `${r.length} on top of each other` }; plan(p, { away: [r[seed % 2].id] }); if (!finish(p)) return { bad: 'not taken down' }; return of(p, 'homes/road').length || G.gridOf(p.w, L).pace.foot[c] !== 100 ? { bad: `${of(p, 'homes/road').length} left` } : of(p, 'hands/heap').reduce((n, x) => n + (x.holds?.stone ?? 0), 0) >= 3 ? {} : { bad: 'no stones back' }; };
const drawnRoad = (p, cells) => { plan(p, { put: [{ what: 'road', cells }] }); return finish(p); }; const lies = (p) => of(p, 'homes/road').map((x) => `${x.n.stone ? 'stone' : 'earth'}${G.cellsOf(x).length}`).join();
/** Stones that are only marked are erased and the earth stays; stones along two roads make them one, which goes and is put first as one; where roads only cross they stay two; and nothing is drawn over what comes down. */
const stonesOff = (seed) => {
  let p = town(seed, 3); const c = field(p, 18, 1); if (c === null) return { skip: 1 }; drawnRoad(p, across(c, 12)); plan(p, { put: [{ what: 'road', cells: across(c, 6) }] }); plan(p, { away: [sites(p)[0].id] }); if (sites(p).length || lies(p) !== 'earth6,earth6') return { bad: `erased stones leave ${sites(p).length} marks and ${lies(p)}` };
  drawnRoad(p, across(c + 12, 6)); drawnRoad(p, across(c + 6, 12)); plan(p, { away: [of(p, 'homes/road')[0].id], first: [of(p, 'homes/road')[0].id] }); const l = sites(p); if (l.length !== 5 || l.some((x) => !x.n.first)) return { bad: `${l.length} marks to take it up, ${l.filter((x) => x.n.first).length} of them first` }; const again = checked(p, { put: [{ what: 'road', cells: across(c, 6) }] }).fits[0].no?.key; if (again !== 'homes/no-near') return { bad: `over what comes down: ${again}` }; if (!finish(p) || lies(p)) return { bad: `left: ${lies(p)}` };
  p = town(seed, 3); const k = field(p, 5, 5); if (k === null) return {}; drawnRoad(p, across(k + 2 * WIDE, 5)); drawnRoad(p, down(k + 2, 5)); const n = of(p, 'homes/road').length; plan(p, { away: [of(p, 'homes/road')[0].id] }); finish(p); return n >= 3 && G.cellsOf && of(p, 'homes/road').flatMap((x) => [...G.cellsOf(x)]).length === 5 ? {} : { bad: `of two roads that cross ${lies(p)} is left` };
};
/** What a fence leaned on and comes down or is erased closes nothing any more. */
const cleared = (p) => { cutter(p.w, L, p.bag)(p.w.lands[L].survey.trees.filter((t) => G.apart2(t[1], heart(p)) <= 1300 && !p.w.lands[L].felled.includes(t[0])).map((t) => t[0])); G.touched(p.w); return p; };
const leans = (seed) => {
  const p = cleared(town(seed, 3)); const c = field(p, 9, 7); if (c === null) return { skip: 1 }; const l = round(c, 9, 7); plan(p, { put: [{ what: 'fence', cells: l.slice(0, 9) }] }); if (!finish(p)) return { bad: 'not built' }; const rest = { what: 'fence', cells: l.slice(9) }; const { id } = of(p, 'homes/fence')[0]; const shut = (d) => !!checked(p, { put: [rest], ...d }).fits[0].shut; if (!shut({})) return { bad: 'not closed with what stands' }; if (shut({ away: [id] })) return { bad: 'closed with what comes down' }; plan(p, { away: [id] }); if (shut({})) return { bad: 'closed with what has a mark to come down' }; if (!shut({ keep: [id] })) return { bad: 'not closed with what is to stand after all' };
  const q = cleared(town(seed, 3)); const at = ringed(heart(q), 26, 5).find((x) => { if (checked(q, { put: [{ what: 'house', at: x }] }).fits[0].no) return false; const lot = homes.lotOf(q.w, L); for (let v = -6; v <= 2; v++) for (let u = -4; u <= 4; u++) if (!homes.lineTo(q.w, L, 'fence', [], x + v * WIDE + u, lot)) return false; return true; }); if (at === undefined) return {}; plan(q, { put: [{ what: 'house', at }] }); const [x] = sites(q); const us = x.shut.map((y) => y % WIDE); const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...x.shut.map((y) => Math.floor(y / WIDE))); const m = []; for (let k = 0; k <= 3; k++) m.push((v0 - k) * WIDE + u0 - 1); for (let u = u0; u <= u1 + 1; u++) m.push((v0 - 3) * WIDE + u); for (let k = 2; k >= 0; k--) m.push((v0 - k) * WIDE + u1 + 1);
  const f = (away) => checked(q, { put: [{ what: 'fence', cells: m }], away }).fits[0]; if (f([]).no) return {}; return f([]).shut && f([x.id]).shut ? { bad: 'closed by the walls of a house that is erased' } : {};
};
/** Right above the ground the boar minds: somebody gets to it, and what is behind it does not wait for ever. */
const byBoar = (seed) => {
  const p = town([6, 10, 19, 20][seed - 1], 8, { food: 900, holds: { withies: 60, wood: 60 } }); p.store().room = 9000; const { minds } = G.offers.boar; const lot = homes.lotOf(p.w, L); const c = ringed(heart(p), 40).find((x) => x % WIDE < WIDE - 8 && across(x, 5).every((y) => !minds(p.w, L, y) && minds(p.w, L, y + WIDE) && G.openAt(p.w, L, y + WIDE) && homes.lineTo(p.w, L, 'fence', [], y, lot)) && !checked(p, { put: [{ what: 'fence', cells: across(x, 5) }] }).fits[0].no); if (c === undefined) return { skip: 1 };
  const d = empty(); spots(p.w, d, 'sign', 2, heart(p)); plan(p, { put: [{ what: 'fence', cells: across(c, 5) }, ...d.put], first: [0] }); if (seed % 2) p.watch(); until(p, () => !sites(p).length, DAY * 6, 200); return sites(p).length ? { bad: `after 6 days there wait ${sites(p).map((x) => x.n.what)}` } : {};
};
/** What names nothing stops nobody. */
const namesNothing = (seed) => { const p = town(seed, 8, { food: 400, holds: { withies: 40, wood: 60 } }); p.to(8); p.watch(); const d = empty(); if (spots(p.w, d, 'sign', 4, heart(p), { far: 14 }) < 4) return { skip: 1 }; plan(p, d); let on = 0; for (let i = 0; i < 300; i++) { p.run(1); on = Math.max(on, G.peopleOf(p.w).filter((q) => q.plan?.steps.some((x) => x.do === 'put')).length); for (const first of [['x99999'], [7]]) if (G.PARTS.homes.part.entry(p.w, { k: 'homes/plan', by: 'u1', d: { ...empty(), first } }).length) return { bad: `first: ${first} does something` }; } return on ? {} : { bad: 'nobody was on the way' }; };
/** The only axe is in the hand of whoever is played, and there is nothing to make another of: what is behind a road through trees does not wait for it. */
const onlyAxe = (seed) => {
  const p = town(seed, 8, { food: 900, holds: { withies: 0, wood: 60 } }); const lot = homes.lotOf(p.w, L); const has = new Set(p.w.lands[L].survey.trees.filter((t) => !p.w.lands[L].felled.includes(t[0])).map((t) => t[1])); const c = ringed(heart(p), 24, 4).find((x) => across(x, 4).every((q) => homes.lineTo(p.w, L, 'road', [], q, lot)) && across(x, 4).some((q) => has.has(q)) && !checked(p, { put: [{ what: 'road', cells: across(x, 4) }] }).fits[0].no); if (c === undefined) return { skip: 1 };
  for (const x of Object.values(p.w.things)) if (x.tools) x.tools = x.tools.filter((m) => m.what !== 'axe'); for (const q of G.peopleOf(p.w)) { if (q.hand === 'axe') q.hand = null; if (q.belt) q.belt = q.belt.filter((m) => m !== 'axe'); } const { work } = G.offers; const had = work.can; work.can = (w, t, g) => g !== 'stone' && had(w, t, g);
  try { p.be(p.a); p.p(p.a).hand = 'axe'; const d = empty(); spots(p.w, d, 'sign', 2, heart(p)); plan(p, { put: [{ what: 'road', cells: across(c, 4) }, ...d.put], first: [0] }); const l = homes.atWork(p.w, T).map((x) => x.n.what); return l.includes('sign') ? {} : { bad: `at work: ${l}` }; } finally { work.can = had; }
};

const skips = (l) => { const n = l.filter((x) => x.skip).length; return n ? `${n} without the ground for it.` : ''; }; const list = [
  ['the order: put first leads, then the number, so many at once', 12, order, (l) => `Withies in ${Math.max(...l.map((x) => x.most ?? 0))} marks at most. ${skips(l)}`],
  ['the order is by number, not by text, the marks of the Make page among them', 4, numbers, skips],
  ['a mark nobody can go on with is passed over', 6, passed, skips],
  ['the other bank: red without a dry way, built over a log, and it waits when that goes', 12, otherBank, (l) => `Built after ${middle(l.map((x) => x.day ?? 0)).toFixed(1)} days; loads in the shallows ${l.reduce((n, x) => n + (x.wet ?? 0), 0)} times. ${skips(l)}`],
  ['the same log is the same world, with plans in it', 10, again],
  ['a plan works whoever is played, down, asleep or by night, and two on one spot are one', 12, whoever, skips],
  ['nonsense gives nothing', 3, nonsense, (l) => `${l[0]?.n} sorts of it.`],
  ['a hundred pieces and four hundred cells in one entry', 4, limits, skips],
  ['a road through the woods: the trees first, then a way', 12, throughWoods, (l) => `${middle(l.map((x) => x.h ?? 0)).toFixed(1)} hours. ${skips(l)}`],
  ['stones over earth, six for six cells, and half a stretch is no way', 6, stones, skips],
  ['the same walk near and far along a road', 12, walked, skips],
  ['gates: where a road crosses, whichever was first, or the nearest to the camp', 10, gates, skips],
  ['nobody is shut in while a fence is built', 12, nobodyIn, skips],
  ['through a gate on foot and with a cart, near, far and closed', 8, through, skips],
  ['half comes back, by whoever is told to and by hand, in a quarter of the time', 30, half, (l) => `${new Set(l.map((x) => x.what).filter(Boolean)).size} kinds. ${skips(l)}`],
  ['a mark is gone at once, what was begun comes down, and it can be let stand', 8, marked, skips],
  ['the first store comes down: the next one is it, and its goods go there', 10, firstStore, skips],
  ['a line comes down as one, and nothing that is no piece of a plan', 6, whole, skips],
  ['a campfire of the plan burns when it is ready', 8, campfire, skips],
  ['no step of the story waits for a road, or for what comes down', 6, story, skips],
  ['half built and to come down: nobody builds on', 8, downOnly, skips], ['an erased mark is open ground in the same plan', 8, redrawn, skips], ['a fence at the shallows has a gate', 4, atShallows, skips], ['closed, however small', 6, smallRing, skips], ['no fire, post, well or young tree on a road', 8, offRoads, skips],
  ['the last wood is for the fire, and holds up nothing', 4, lastWood, skips], ['nobody wades with wood for a mark', 8, noWading, skips], ['on the way to a later mark, and another goes first', 12, stopsFor, skips], ['earth and stones are one road', 6, oneRoad, skips],
  ['stones that are marked, along two roads, and where roads cross', 6, stonesOff, skips], ['a fence that leans on what comes down is open', 8, leans, skips], ['along the ground of the boar', 4, byBoar, skips], ['what names nothing stops nobody', 6, namesNothing, skips], ['the only axe in the hand of whoever is played', 6, onlyAxe, skips],
];
const told = (l0) => { const l = l0.filter((x) => !x.out); return l.length ? `${l.length} valleys, ${Math.min(...l.map((x) => x.marks ?? 99))} to ${Math.max(...l.map((x) => x.marks ?? 0))} marks, all of it stands after ${middle(l.map((x) => x.day ?? 99))} days, the last after ${Math.max(...l.map((x) => x.day ?? 0))}.` : ''; };
const long = [['forty marks, lived far away', 100, some(forty(false)), told], ['forty marks, watched', 10, some(forty(true)), told]];
/* the workers know nothing of what was asked for: the list is the same for all, and the valleys are told by the environment */
if (isMainThread) { const word = process.argv[2]; if (!word) process.argv[2] = list.map((x) => x[0]).join('|'); else if (LONG[word]) process.argv[2] = LONG[word]; }
rows(import.meta.url, [...list, ...long]);

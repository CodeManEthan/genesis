// The rules of `boar`: the fence, the charge, spears, a tree, a bow, a torch, food, grass, and what he does while nobody looks. `node scripts/game/boar.check.mjs [part of a row's name]`, after a build.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { DAY, G, HOUR, L, Play as Plain, WIDE, heap, middle, rows, surveyFor as measured } from './play.mjs';

/** Measured once for all who ask, in the folder `run.mjs` names. */
const surveys = new Map(); const dir = process.env.GENESIS_SURVEYS;
const surveyFor = (seed) => { let s = surveys.get(seed); if (s) return s; const f = `${dir}/${seed}.json`; if (dir && existsSync(f)) s = JSON.parse(readFileSync(f, 'utf8')); else { s = measured(seed); if (dir) { const half = `${f}.${process.pid}.${seed}.${performance.now()}`; writeFileSync(half, JSON.stringify(s)); renameSync(half, f); } } surveys.set(seed, s); return s; };
const { apart2, openAt, sideOf, thingsOf } = G; const minds = (p, c) => G.offers.boar.minds(p.w, L, c);
class Play extends Plain { constructor(seed, more = {}) { super(seed, { survey: surveyFor(seed), ...more }); if (more.begin !== false) this.watch().run(1).watch(false); } }

/* Where things are meant to be, worked out here again from the survey and the brief. */
const plan = (seed) => { const { thicket: T, home } = surveyFor(seed).places; const du = (home % WIDE) - (T % WIDE); const dv = Math.floor(home / WIDE) - Math.floor(T / WIDE); const byU = Math.abs(du) >= Math.abs(dv); const d = byU ? Math.sign(du) : Math.sign(dv) * WIDE; const q = byU ? WIDE : 1; return { T, home, d, q, line: Array.from({ length: 9 }, (_, i) => T + (i - 4) * q) }; };
const around = (c, r2) => { const l = []; for (let v = -9; v <= 9; v++) for (let u = -9; u <= 9; u++) if (u * u + v * v <= r2) l.push(c + v * WIDE + u); return l; };
const boar = (p) => thingsOf(p.w, L, 'boar/boar')[0] ?? null; const state = (p) => p.w.slices.boar[L].state;
const move = (p, id, at) => p.put(['life', { do: 'move', who: id, land: L, at }]);
const rested = (p, ids) => { for (const i of ids) p.set(i, { load: {}, ate: 1e9, tired: 0 }); };
const lost = (p, ids) => ids.reduce((n, i) => n + p.was[i] - p.p(i).health, 0); const count = (p, ids) => { p.was = Object.fromEntries(ids.map((i) => [i, p.p(i).health])); };
/** `n` people, each steered by a player of their own, on the grass on the side of home. */
function band(p, n, { trait = 'hardy', hand = 'spear' } = {}) {
  const ids = [p.a, p.b]; const town = Object.keys(p.w.towns)[0]; const at = p.near(plan(p.w.seed).T, (c) => openAt(p.w, L, c) && !minds(p, c)); while (ids.length < n) { ids.push(`p${p.w.next}`); p.put(['life', { do: 'join', name: `N${ids.length}`, born: -400, look: ids.length, trait, land: L, at, town }]); }
  ids.length = n; ids.forEach((i, k) => { p.set(i, { trait, hand }); move(p, i, at); p.give('world/be', i, `u${k + 1}`); }); if (n === 1) p.give('world/go', p.at(p.b), 'u9'); p.run(1); rested(p, ids); count(p, ids); return ids;
}
const by = (ids, i) => `u${ids.indexOf(i) + 1}`; const say = (p, ids, i, k, d) => p.give(k, d, by(ids, i)); const offer = (p, i, kind) => p.offers(i).find((o) => o.act.kind === kind && !o.whyNot);
/** The next step to a thrust while he is dazed: to him, and in. */
function goIn(p, ids, i) { const x = boar(p); if (!x || x.n.is !== 'dazed' || p.p(i).down !== null || String(x.n.struck).split(',').includes(i) || p.p(i).plan) return; const o = offer(p, i, 'boar/strike'); if (o) return say(p, ids, i, 'world/act', o.act); const to = p.near(x.at, (c) => openAt(p.w, L, c) && apart2(c, x.at) <= 4 && G.reach(p.w, L, p.at(i), c)); if (to !== null) say(p, ids, i, 'world/go', to); }

/** Does his line from `a` come within a cell of `b` before a tree or shut ground stops it? */
function clear(p, a, b) { const trees = new Set(surveyFor(p.w.seed).trees.map(([, c]) => c)); const du = b % WIDE - a % WIDE; const dv = Math.floor(b / WIDE) - Math.floor(a / WIDE); const m = Math.max(Math.abs(du), Math.abs(dv)); for (let i = 1; i < 12; i++) { const c = a + Math.trunc((i * du) / m) + Math.trunc((i * dv) / m) * WIDE; if (trees.has(c) || !openAt(p.w, L, c, 'beast')) return false; if (apart2(c, b) <= 1) return true; } return false; }

/** On the line or on the side of it where home is. */
const nearSide = (seed, c) => { const { T, d } = plan(seed); return Math.abs(d) === 1 ? (c % WIDE - T % WIDE) * d >= 0 : (Math.floor(c / WIDE) - Math.floor(T / WIDE)) * Math.sign(d) >= 0; };

/* ---- the land ---- */
const walled = (seed) => {
  const p = new Play(seed); const { home, line, T } = plan(seed); const s = surveyFor(seed); const places = Object.entries(s.places).filter(([k, c]) => typeof c === 'number' && k !== 'thicket' && G.reach(p.w, L, home, G.stand(p.w, L, c)));
  const open = line.filter((c) => openAt(p.w, L, c)); if (open.length < 8) return { bad: `${open.length} of the line can be fenced` }; if (!boar(p) || thingsOf(p.w, L, 'boar/bush').length !== 6) return { bad: 'he or a bush is not there' };
  const bushes = thingsOf(p.w, L, 'boar/bush'); if (new Set(bushes.map((x) => x.at)).size !== 6 || bushes.some((x) => apart2(x.at, T) > 20 || !G.reach(p.w, L, home, G.stand(p.w, L, x.at)))) return { bad: 'a bush off his ground, on another, or out of reach' };
  for (const c of open) p.put(['boar', { do: 'thing', kind: 'boar/hurdle', land: L, at: c, more: { shut: [c], n: { flat: 0 } } }]); const cut = places.find(([, c]) => !G.reach(p.w, L, home, G.stand(p.w, L, c))); return cut ? { bad: `${cut[0]} is cut off` } : {};
};
const fence = (n) => (seed) => {
  const p = new Play(seed); const ids = band(p, n, { hand: null }); const t0 = p.w.t; let wood = 0; let work = 0; let steps = 0; const done = () => thingsOf(p.w, L, 'boar/hurdle').length;
  while (state(p) === 0 && steps++ < 12) {
    const was = done(); const { d, q, line } = plan(seed); let to = null; let cell = null;
    for (const t of [4, -4, 3, -3, 2, -2, 1, -1, 0]) { const at = line[t + 4]; if (to !== null || !openAt(p.w, L, at)) continue; const want = at + (t < 0 ? -q : q) + d; for (const c of around(at, 5)) if (openAt(p.w, L, c) && !line.includes(c) && nearSide(p.w.seed, c) && !minds(p, c) && G.reach(p.w, L, p.at(ids[0]), c) && (to === null || apart2(c, want) < apart2(to, want))) { to = c; cell = at; } } if (to === null) return { bad: `hurdle ${was + 1} has nowhere safe to be set from` };
    for (const i of ids) { p.set(i, { load: { wood: 1 } }); say(p, ids, i, 'world/go', to); } p.run(1); for (let k = 0; k < 3000 && ids.some((i) => p.p(i).plan); k++) p.run(1);
    const o = offer(p, ids[0], 'boar/hurdle'); if (o?.act.on !== cell) return { bad: `hurdle ${was + 1} is not offered` }; if (o.cost?.wood !== 1) return { bad: 'its price is not said' }; for (const i of ids) say(p, ids, i, 'world/act', o.act); const t = p.w.t; for (let k = 0; k < 900 && done() === was; k++) p.run(1); if (done() !== was + 1) return { bad: `hurdle ${was + 1} was not set` }; work += (p.w.t - t) * n; wood++;
  }
  if (state(p) !== 1) return { bad: 'it does not close' }; if (lost(p, ids)) return { bad: 'somebody was hurt' }; if (wood > 9 || work > 2450) return { bad: `${wood} wood, ${work} ticks` };
  const free = thingsOf(p.w, L, 'boar/bush').filter((x) => !minds(p, x.at)).length; if (free < 3) return { bad: `${free} bushes free` }; const kept = thingsOf(p.w, L, 'boar/bush').length - free; if (!kept) return { bad: 'nothing is left him' }; return { work, all: p.w.t - t0 };
};

/* ---- the charge ---- */
const fight = (n, most, { trait = 'hardy', hand = 'spear', jobs = 0 } = {}) => (seed) => {
  const p = new Play(seed); if (jobs) p.w.rules = { ...p.w.rules, jobs: 1 }; const ids = band(p, n, { trait, hand }); const lair = boar(p).at; const spots = around(lair, 9).filter((c) => openAt(p.w, L, c) && minds(p, c) && c !== lair).sort((a, b) => clear(p, lair, b) - clear(p, lair, a) || apart2(b, lair) - apart2(a, lair) || a - b); ids.forEach((i, k) => move(p, i, spots[k % spots.length])); const t0 = p.w.t; let dazes = 0; let was = 'stand';
  for (let k = 0; k < 6000 && state(p) === 0; k++) { for (const i of ids) goIn(p, ids, i); p.run(1); const x = boar(p); if (!x) break; if (x.n.is === 'dazed' && was !== 'dazed') dazes++; was = x.n.is; if (k % 20 === 0) for (const i of ids) if (!p.p(i).plan && p.p(i).down === null && x.n.is !== 'dazed' && !minds(p, p.at(i))) say(p, ids, i, 'world/go', spots[0]); }
  const cost = lost(p, ids); if (state(p) !== 2) return { bad: `alive after five minutes, ${boar(p)?.n.hits} hits, ${cost} lost`, cost }; if (cost > most) return { bad: `${cost} health`, cost }; if (n > 1 && dazes > Math.ceil(4 / n)) return { bad: 'a second thrust does not count', cost };
  const meat = thingsOf(p.w, L, 'hands/heap').reduce((m, x) => m + (x.holds?.meat ?? 0), 0); if (meat !== 4 || thingsOf(p.w, L, 'boar/hide').length !== 1) return { bad: `${meat} meat` }; return { cost, ticks: p.w.t - t0 };
};
/** Alone, a tree between: from where he lies, his line through them meets a tree before it comes within a cell of them. */
const byTree = (seed) => {
  const p = new Play(seed); const [me] = band(p, 1); const off = p.at(me); let tries = 0;
  const lair = boar(p).at; const good = around(plan(seed).T, 20).filter((c) => c !== lair && openAt(p.w, L, c) && minds(p, c) && !clear(p, lair, c) && G.reach(p.w, L, off, c)).sort((a, b) => apart2(a, lair) - apart2(b, lair)); if (!good.length) return { none: 1, cost: 4 };
  for (; tries < 12 && state(p) === 0; tries++) {
    p.set(me, { load: {} }); for (let k = 0; k < 900 && !(boar(p).at === lair && boar(p).n.is === 'stand'); k++) p.run(1); say(p, [me], me, 'world/go', good[0]); p.run(1); for (let k = 0; k < 900 && p.p(me).plan; k++) p.run(1);
    for (let k = 0; k < 400 && boar(p)?.n.is !== 'dazed'; k++) { if (!p.p(me).plan) { const o = offer(p, me, 'boar/withies'); if (o) say(p, [me], me, 'world/act', o.act); p.set(me, { load: {} }); } p.run(1); }
    for (let k = 0; k < 260 && boar(p)?.n.is === 'dazed' && state(p) === 0; k++) { goIn(p, [me], me); p.run(1); } if (state(p)) break; say(p, [me], me, 'world/go', off); p.run(1); for (let k = 0; k < 900 && p.p(me).plan; k++) p.run(1); if (p.p(me).down !== null) break;
  }
  return { cost: lost(p, [me]), dead: state(p) === 2 ? 1 : 0, ...(lost(p, [me]) > 2 ? { bad: `${lost(p, [me])} health` } : {}) };
};
/** What the button says is what it costs. */
const priced = (seed) => {
  const out = []; for (const [trait, worn] of [['hardy', false], ['hardy', true], ['adventurous', false]]) {
    const p = new Play(seed); const [me] = band(p, 1, { trait, hand: null }); const at = thingsOf(p.w, L, 'boar/bush').flatMap((b) => around(b.at, 2)).find((c) => openAt(p.w, L, c) && minds(p, c) && c !== boar(p).at && clear(p, boar(p).at, c)); if (at === undefined) return { skip: 1 }; move(p, me, at); p.set(me, { worn }); const o = offer(p, me, 'boar/pick'); if (o?.say.key !== 'boar/pick-his') return { bad: `the button says ${o?.say.key}` };
    say(p, [me], me, 'world/act', o.act); for (let k = 0; k < 400 && !lost(p, [me]); k++) { p.set(me, { worn }); p.run(1); } if (lost(p, [me]) !== o.say.with.n) return { bad: `${trait}${worn ? ', worn' : ''}: said ${o.say.with.n}, cost ${lost(p, [me])}` }; if (p.p(me).load.food) return { bad: 'and they picked all the same' }; out.push(o.say.with.n);
  }
  return { n: out.join('/') };
};
const bow = (seed) => { const p = new Play(seed); const [me] = band(p, 1, { hand: 'bow' }); const lair = boar(p).at; move(p, me, p.near(lair, (c) => openAt(p.w, L, c) && apart2(c, lair) > 9 && apart2(c, lair) <= 30)); let shots = 0; for (let k = 0; k < 3000 && state(p) === 0; k++) { if (!p.p(me).plan) { const o = offer(p, me, 'boar/shoot'); if (o) { say(p, [me], me, 'world/act', o.act); shots++; } } p.run(1); if (boar(p) && ['scrape', 'charge'].includes(boar(p).n.is)) return { bad: 'he goes for somebody with a bow' }; } return state(p) !== 2 || lost(p, [me]) ? { bad: `state ${state(p)}, ${lost(p, [me])} lost` } : { shots }; };
const torch = (seed) => { const p = new Play(seed); const [me] = band(p, 1, { hand: 'torch' }); const x = boar(p); move(p, me, p.near(x.at, (c) => openAt(p.w, L, c) && apart2(c, x.at) <= 9 && c !== x.at)); p.put(['boar', { do: 'set', id: x.id, set: { n: { hits: 1 } } }]); p.run(30); if (state(p) === 2) return { bad: 'with one wound' }; p.put(['boar', { do: 'set', id: x.id, set: { n: { hits: 2 } } }]); for (let k = 0; k < 900 && boar(p); k++) p.run(1); const left = thingsOf(p.w, L, 'hands/heap').some((h) => h.holds?.meat) || thingsOf(p.w, L, 'boar/hide').length; return boar(p) || state(p) !== 2 ? { bad: 'he stays' } : left ? { bad: 'something is left of him' } : {}; };
const squad = (seed) => {
  const p = new Play(seed); const ids = band(p, 3); const [me, ...rest] = ids; for (const i of rest) p.set(i, { by: null }); p.put(['lead', { do: 'muster', leader: me, who: rest }]); p.give('world/be', me).run(1); const lair = boar(p).at; const at = p.near(lair, (c) => openAt(p.w, L, c) && apart2(c, lair) >= 5 && apart2(c, lair) <= 9 && minds(p, c)); for (const i of ids) move(p, i, at); let theirs = 0; let was = 0;
  for (let k = 0; k < 6000 && state(p) === 0; k++) { p.run(1); const x = boar(p); if (x && x.n.hits > was) { theirs += x.n.hits - was; was = x.n.hits; } if (k % 200 === 199 && !p.p(me).plan && apart2(p.at(me), lair) > 9) say(p, ids, me, 'world/go', at); } return state(p) === 2 || theirs ? { theirs: state(p) === 2 ? 4 : theirs, cost: lost(p, ids) } : { bad: `nobody goes in, ${lost(p, ids)} lost` };
};

/* ---- without a fight ---- */
const grass = (seed) => { const p = new Play(seed); const [me] = band(p, 1, { hand: null }); const { T } = plan(seed); const ring = around(T, 45).filter((c) => openAt(p.w, L, c) && !minds(p, c) && G.reach(p.w, L, p.at(me), c)).sort((a, b) => Math.atan2(Math.floor(a / WIDE) - Math.floor(T / WIDE), a % WIDE - T % WIDE) - Math.atan2(Math.floor(b / WIDE) - Math.floor(T / WIDE), b % WIDE - T % WIDE)); let i = 0; let on = 0; for (let k = 0; k < 6000; k++) { if (!p.p(me).plan) say(p, [me], me, 'world/go', ring[(i += 3) % ring.length]); p.run(1); if (minds(p, p.at(me))) on++; if (['scrape', 'charge'].includes(boar(p).n.is)) return { bad: `he ${boar(p).n.is}s at ${k}` }; } return lost(p, [me]) ? { bad: 'hurt' } : { on }; };
const fed = (seed) => {
  const p = new Play(seed); const [me] = band(p, 1, { hand: null }); const { T, d, q } = plan(seed); const { at: lair } = boar(p); const bushes = thingsOf(p.w, L, 'boar/bush'); let best = null;
  for (const c of around(T, 20)) { if (!openAt(p.w, L, c, 'beast') || !minds(p, c) || !G.reach(p.w, L, lair, c, 'beast')) continue; for (const b of bushes) { const s = apart2(b.at, c); if (best === null || s > best[0]) best = [s, c, b]; } } const [, at, bush] = best; p.put(heap({ food: 2 }, at)); for (let k = 0; k < 600 && boar(p).n.is !== 'eat'; k++) p.run(1); if (boar(p).n.is !== 'eat') return { bad: 'he does not come to it' };
  const to = around(bush.at, 2).filter((c) => openAt(p.w, L, c)).sort((a, b) => apart2(b, at) - apart2(a, at))[0]; p.go(to); const o = offer(p, me, 'boar/pick'); if (!o) return { bad: 'nothing to pick' }; if (!['boar/pick-eats', 'boar/pick'].includes(o.say.key)) return { bad: `the button says ${o.say.key}` }; say(p, [me], me, 'world/act', o.act); p.run(700); if (lost(p, [me])) return { bad: 'hurt' }; if (p.p(me).load.food !== 2) return { bad: `${p.p(me).load.food ?? 0} picked` };
  p.run(1200); const left = thingsOf(p.w, L, 'hands/heap').filter((h) => h.at === at).reduce((n, h) => n + (h.holds?.food ?? 0), 0); return left ? { bad: `${left} of 2 uneaten` } : p.sums().length > 1 ? { bad: `the sums: ${p.sums()}` } : { apart: apart2(to, at), side: d + q };
};
const left = (days) => (seed) => { const p = new Play(seed); p.met(); p.watch(); let worst = null; for (let k = 0; k < days * 24 && !worst; k++) { p.run(HOUR); const x = boar(p); if (!x) worst = 'he is gone'; else if (['charge', 'scrape'].includes(x.n.is)) worst = 'he charges'; for (const n of p.w.news ?? []) if (['boar/ran-into', 'boar/turned'].includes(n.say?.key)) worst = n.say.key; } return worst ? { bad: worst } : { }; };
/** Whoever nobody steers, with the tasks as `work` would hand them out: they set the rest of the fence, then pick what is free. */
const handed = (seed) => {
  const p = new Play(seed); p.met(); const s = p.store(); const c = plan(seed).line.filter((x) => openAt(p.w, L, x)); p.put(['boar', { do: 'thing', kind: 'boar/hurdle', land: L, at: c[c.length - 1], more: { shut: [c[c.length - 1]], n: { flat: 0 } } }], ['hands', { do: 'goods', at: s.id, what: 'wood', n: 12 }]); p.watch(); const town = Object.values(p.w.towns)[0]; town.keeps = [...town.keeps.filter((q) => q.what !== 'food'), { what: 'food', n: 90 }]; const part = G.parts.find((x) => x.name === 'boar'); const all = [p.a, p.b]; count(p, all); const seen = new Set(); const bushes = thingsOf(p.w, L, 'boar/bush').reduce((n, x) => n + x.n.left, 0);
  for (let k = 0; k < 40 && !(state(p) === 1 && seen.has('pick')); k++) { rested(p, all); const l = part.tasks(p.w, town); if (!l.length) return { bad: `no task, state ${state(p)}` }; const x = l[0]; seen.add(x.id.split('/')[1].split('-')[0]); if (x.steps.some((q) => q.do === 'go' && minds(p, q.to))) return { bad: `${x.id} goes on his ground` }; for (const i of all.slice(0, x.hands)) p.put(['hands', { do: 'plan', who: i, plan: { from: 'hands', why: x.why, steps: structuredClone(x.steps), gone: 0, start: p.at(i) } }]); for (let j = 0; j < 4000 && all.slice(0, x.hands).every((i) => p.p(i).plan); j++) p.run(1); }
  const left = thingsOf(p.w, L, 'boar/bush').reduce((n, x) => n + x.n.left, 0); return state(p) !== 1 ? { bad: `not closed, ${thingsOf(p.w, L, 'boar/hurdle').length} up` } : lost(p, all) ? { bad: 'hurt' } : left >= bushes ? { bad: 'nothing picked' } : {};
};
/** A year closed, with a field in his reach. */
const year = (dug) => (seed) => {
  const real = G.offers.food.fields; const p = new Play(seed); p.met(); const { T } = plan(seed); const at = p.near(T, (c) => openAt(p.w, L, c) && !minds(p, c) && apart2(c, T) <= 100); if (at === null) return { skip: 1 }; p.put(heap({ stone: 1 }, at)); const f = thingsOf(p.w, L, 'hands/heap').find((x) => x.at === at && x.holds?.stone); const [town] = Object.keys(p.w.towns); G.offers.food.fields = (w, t) => (t === town && w.things[f.id] ? [w.things[f.id]] : []);
  try { p.put(['boar', { do: 'slice', value: { ...p.w.slices.boar, [L]: { state: 0, dug, seen: 0 } } }]); const all = G.peopleOf(p.w).map((q) => q.id); count(p, all); let holes = 0; for (let k = 0; k < 12; k++) { p.away(24 * 30); holes = Math.max(holes, thingsOf(p.w, L, 'boar/hole').length); } const hurt = (p.w.news ?? []).some((n) => n.say?.key === 'boar/ran-into'); return hurt ? { bad: 'hurt while closed' } : holes > dug ? { bad: `${holes} holes` } : { holes, days: Math.floor(p.w.t / DAY) }; } finally { G.offers.food.fields = real; }
};
/** Holes while it is open: one at a time, filled by hand. */
const hole = (seed) => { const real = G.offers.food.fields; const p = new Play(seed); const [me] = band(p, 1, { hand: null }); const { T } = plan(seed); const at = p.near(T, (c) => openAt(p.w, L, c) && !minds(p, c) && apart2(c, T) <= 100); p.put(heap({ stone: 1 }, at)); const f = thingsOf(p.w, L, 'hands/heap').find((x) => x.at === at && x.holds?.stone); G.offers.food.fields = () => [p.w.things[f.id] ?? f]; try { let d = 0; for (; d < 40 && !thingsOf(p.w, L, 'boar/hole').length; d++) p.to(6).run(2); const l = thingsOf(p.w, L, 'boar/hole'); if (l.length !== 1) return { bad: `${l.length} holes in 40 dawns` }; p.set(me, { down: null, health: 10, ate: 1e9 }); move(p, me, at); p.be(me); if (!p.press('boar/fill') || thingsOf(p.w, L, 'boar/hole').length) return { bad: 'it cannot be filled' }; return { d }; } finally { G.offers.food.fields = real; } };
const hide = (seed) => { const p = new Play(seed); const [me] = band(p, 1, { hand: null }); const at = p.at(me); p.put(['boar', { do: 'thing', kind: 'boar/hide', land: L, at, more: { n: { what: 'hide' } } }]); p.run(1); if (!p.press('boar/wear') || p.p(me).wear !== 'hide') return { bad: 'not worn' }; p.put(['boar', { do: 'thing', kind: 'boar/hide', land: L, at, more: { n: { what: 'pelt' } } }]); p.run(1); if (!p.press('boar/wear') || p.p(me).wear !== 'pelt') return { bad: 'not changed' }; const l = thingsOf(p.w, L, 'boar/hide'); return l.length === 1 && l[0].n.what === 'hide' ? {} : { bad: 'what was worn is not there' }; };
/** A copy taken in the middle of a charge goes on the same. */
const copied = (seed) => { const p = new Play(seed); const [me] = band(p, 1, { hand: 'spear' }); const lair = boar(p).at; move(p, me, p.near(lair, (c) => openAt(p.w, L, c) && apart2(c, lair) >= 5 && minds(p, c))); for (let k = 0; k < 400 && boar(p).n.is !== 'charge'; k++) p.run(1); const q = new Play(seed, { begin: false }); q.w = JSON.parse(JSON.stringify(p.w)); q.log = []; p.log = []; p.run(500); q.run(500); return boar(p) && JSON.stringify(p.w) === JSON.stringify(q.w) ? {} : { bad: 'they part' }; };
const sums = (seed) => { const p = new Play(seed); const [me] = band(p, 1, { hand: 'bow' }); p.put(['hands', { do: 'goods', at: me, what: 'wood', n: 1 }]); const at = plan(seed).line[8]; const s = p.near(at, (c) => openAt(p.w, L, c) && !minds(p, c) && c !== at); const was = p.sums().join(); move(p, me, s); p.press('boar/hurdle'); p.press('boar/withies'); for (const b of thingsOf(p.w, L, 'boar/bush').slice(0, 2)) { move(p, me, p.near(b.at, (c) => openAt(p.w, L, c) && apart2(c, b.at) <= 2)); p.press('boar/pick'); } const lair = boar(p).at; move(p, me, p.near(lair, (c) => openAt(p.w, L, c) && apart2(c, lair) > 9 && apart2(c, lair) < 30)); for (let k = 0; k < 4; k++) p.press('boar/shoot'); p.run(100); return state(p) !== 2 ? { bad: 'he lives' } : p.sums().join() !== was ? { bad: `the sums: ${p.sums()} for ${was}` } : {}; };

const cost = (l) => { const c = l.map((x) => x.cost ?? 0); return `health lost, half ${middle(c)}, most ${Math.max(...c)}.`; };
await rows(import.meta.url, [
  ['the line can be fenced, and cuts nothing off', 200, walled],
  ['the fence, by one', 200, fence(1), (l) => `Work, most ${Math.max(...l.map((x) => x.work ?? 0))} ticks; with the walking, half ${middle(l.map((x) => x.all ?? 0))}.`],
  ['the fence, by two', 200, fence(2), (l) => `Work, most ${Math.max(...l.map((x) => x.work ?? 0))} ticks.`],
  ['spears, one', 200, fight(1, 4), cost], ['spears, two', 200, fight(2, 3), cost], ['spears, three', 200, fight(3, 2), cost], ['spears, four', 200, fight(4, 2), cost],
  ['spears, one good hunter', 200, fight(1, 3, { jobs: 1 }), cost], ['spears, two and a good hunter', 200, fight(2, 2, { jobs: 1 }), cost],
  ['alone, with a tree between', 200, byTree, (l) => `${cost(l)} No such place in ${l.filter((x) => x.none).length}; he is dead in ${l.filter((x) => x.dead).length}.`],
  ['a price is what it costs', 200, priced, (l) => `As usual, worn, adventurous: ${[...new Set(l.map((x) => x.n).filter(Boolean))].join(' ')}. No open line in ${l.filter((x) => x.skip).length}.`],
  ['a bow', 200, bow], ['a torch', 200, torch], ['a squad that comes along', 100, squad, cost],
  ['on the grass, five minutes', 200, grass], ['food at one edge, picking at the other', 200, fed],
  ['two people nobody touches, 30 days near', 24, left(30)], ['the tasks, handed out', 100, handed],
  ['a year closed, he has not dug', 40, year(0)], ['a year closed, he has dug', 40, year(1), (l) => `A hole in ${l.filter((x) => x.holes).length}, ${l[0].days} days.`], ['a hole, open', 40, hole], ['the hide', 40, hide],
  ['a copy in the middle of a charge', 40, copied], ['the sums', 200, sums],
]);

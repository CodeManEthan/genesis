// The rules of `deer`: where they are, what scares them, the throw, the unwatched hunt, and how they come back. `node scripts/game/deer.check.mjs [part of a row's name]`, after a build.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { DAY, G, L, WIDE, Play as Plain, middle, rows, surveyFor as measured, worked } from './play.mjs';
import { homestead } from './homestead.mjs';
import { HOWS, doorsOf, put as fence, ringOf, within } from './fenced.mjs';

/** Measured once for all who ask, in the folder `run.mjs` names. */
const surveys = new Map(); const dir = process.env.GENESIS_SURVEYS;
const surveyFor = (seed) => { let s = surveys.get(seed); if (s) return s; const f = `${dir}/${seed}.json`; if (dir && existsSync(f)) s = JSON.parse(readFileSync(f, 'utf8')); else { s = measured(seed); if (dir) { const half = `${f}.${process.pid}.${seed}.${performance.now()}`; writeFileSync(half, JSON.stringify(s)); renameSync(half, f); } } surveys.set(seed, s); return s; };
const { apart2, openAt, sideOf, thingsOf } = G; const { whereAt, alarm, MOST } = G.deer;
class Play extends Plain { constructor(seed, more = {}) { super(seed, { survey: surveyFor(seed), ...more }); this.watch().run(1).watch(false); } }
const deer = (p) => thingsOf(p.w, L, 'deer/deer').filter((x) => !x.n.down); const bank = (p, side = 'h') => deer(p).filter((x) => sideOf(p.w, L, x.at) === side); 
const runs = (p, x) => x.n.t1 > p.w.t; const move = (id, at) => ['life', { do: 'move', who: id, land: L, at }];
const near = (p, x) => whereAt(p.w, x).c; const all = (p, g) => p.bag.flow[g] ?? 0;
/** Somebody with a spear, alone, on open ground `d` cells or a little more from the nearest of a group. */
function facing(p, d, hand = 'spear') { const me = p.a; p.alone(); const x = bank(p, sideOf(p.w, L, p.at(me)))[0]; if (!x) return null; const c0 = near(p, x); const herd = deer(p).filter((y) => y.n.g === x.n.g); const c = p.near(c0, (i) => openAt(p.w, L, i) && herd.every((y) => apart2(near(p, y), i) >= d * d) && !G.offers.boar.minds(p.w, L, i)); if (c === null) return null; p.put(move(me, c)).set(me, { hand, belt: undefined, load: {}, ate: 1e9 }); delete p.p(me).belt; p.run(1); return x; }

/* ---- where they are ---- */
const lie = (seed) => {
  const p = new Play(seed); const s = surveyFor(seed).places; const l = bank(p); const all = deer(p); if (l.length < 3) return { bad: `${l.length} on the bank of home` }; if (bank(p, 'h').length > MOST || bank(p, 'f').length > MOST) return { bad: 'too many' };
  for (const x of all) { const c = near(p, x); if (!openAt(p.w, L, c)) return { bad: `${x.id} on shut ground` }; if (G.offers.boar.minds(p.w, L, c)) return { bad: 'on the ground of the boar' }; if (![s.home, s.camp, s.over, s.landing, s.meadow].some((k) => k !== undefined && G.reach(p.w, L, G.stand(p.w, L, k), c))) return { bad: 'out of reach' }; }
  return { n: all.length, far: Math.sqrt(Math.min(...l.map((x) => apart2(x.at, s.home)))) };
};
/** For two days with people at work there is never one in the water, in a wall or off its bank. */
const strays = (seed) => { const p = new Play(seed).met(); p.watch(); p.set(p.b, { hand: 'spear', aim: 'hunter' }); const letters = G.unrun(surveyFor(seed).ground); let n = 0; for (let t = 0; t < 2 * DAY; t += 25) { p.run(25); for (const x of deer(p)) { const c = near(p, x); n++; if (!openAt(p.w, L, c)) return { bad: `${x.id} on shut ground at ${c}, tick ${p.w.t}` }; if ('~:='.includes(letters[c])) return { bad: `in the water at ${c}` }; } } return { n }; };

/* ---- what scares them ---- */
const straight = (seed) => { const p = new Play(seed); const x = facing(p, 12); if (!x) return { none: 1 }; p.give('world/go', G.stand(p.w, L, near(p, x))).run(1); let least = 1e9; for (let i = 0; i < 400 && p.me.plan; i++) { p.run(1); const y = p.w.things[x.id]; if (runs(p, y)) { return least <= 25 ? { bad: `they let somebody walk up to ${Math.sqrt(least).toFixed(1)} cells` } : { least: Math.sqrt(least) }; } least = Math.min(least, apart2(near(p, y), p.at(p.a))); } return { bad: 'nobody ran' }; };
/** By hand: a few steps, and still for as long as one of them looks up. */
const steps = (seed) => { const p = new Play(seed); const x = facing(p, 11); if (!x) return { none: 1 }; const from = p.w.t; for (let k = 0; k < 60; k++) { if (p.offer('deer/throw')) return { ticks: p.w.t - from }; const goal = near(p, x); const { cells } = G.pathOf(p.w, L, p.at(p.a), G.stand(p.w, L, goal), 'foot'); p.give('world/go', cells[Math.min(1, cells.length - 1)]).run(12); if (p.me.plan) p.give('world/stop', 0).run(1); while (alarm(p.w, L, String(x.n.g)) > 0 && !runs(p, p.w.things[x.id])) p.run(1); if (runs(p, p.w.things[x.id])) return { ran: 1, why: `ran at ${apart2(near(p, x), p.at(p.a))}, step ${k}` }; } return { ran: 1, why: "never there" }; };
const sneak = (hand) => (seed) => { const p = new Play(seed); const x = facing(p, 12, hand); if (!x) return { none: 1 }; const from = p.w.t; for (let k = 0; k < 4; k++) { if (p.offer('deer/throw')) return { ticks: p.w.t - from, k }; if (!p.press('deer/sneak')) break; } return p.offer('deer/throw') ? { ticks: p.w.t - from } : { ran: 1 }; };
const most = (part) => (l) => { const n = l.filter((x) => !x.none); const ran = n.filter((x) => x.ran).length; if (ran > n.length * part) process.exitCode = 1; return `${ran > n.length * part ? 'OVER A LIMIT: ' : ''}${n.length - ran} of ${n.length} got near enough${ran ? ` (${n.filter((x) => x.why).slice(0, 4).map((x) => `${x.seed}: ${x.why}`).join('; ')})` : ''}, ${middle(n.filter((x) => x.ticks !== undefined).map((x) => x.ticks))} ticks in the middle`; };
const calm = (seed) => { const p = new Play(seed); const x = facing(p, 12); if (!x) return { none: 1 }; const was = x.at; p.give('world/go', G.stand(p.w, L, near(p, x))).run(1); for (let i = 0; i < 300 && !runs(p, p.w.things[x.id]); i++) p.run(1); p.give('world/stop', 0).run(600); const y = p.w.things[x.id]; if (runs(p, y)) return { bad: 'still running after half a minute' }; if (y.at === was) return { bad: 'it is where it was' }; if (sideOf(p.w, L, y.at) !== sideOf(p.w, L, was)) return { bad: 'over the river' }; return alarm(p.w, L, String(y.n.g)) ? { bad: 'not calm' } : {}; };

/* ---- the throw ---- */
/** Until one is hit: meat and hide, the sums, and what a miss costs. */
const shot = (seed) => {
  const p = new Play(seed); let hits = 0; let misses = 0;
  for (let k = 0; k < 12 && !hits; k++) { const x = facing(p, 4); if (!x) break; const o = p.offer('deer/throw'); if (!o) continue; const was = JSON.stringify([p.me.health, p.me.hand, p.me.load, p.me.kit]); const n = deer(p).length; const m = [all(p, 'meat'), all(p, 'hide')]; const knew = p.me.today?.hunter ?? 0; const day = G.dayOf(p.w.t); if (!p.press(o)) return { bad: 'not taken' }; if (G.dayOf(p.w.t) === day && !((p.me.today?.hunter ?? 0) >= knew + 2400)) return { bad: `a throw counts for ${(p.me.today?.hunter ?? 0) - knew} ticks` };
    if (all(p, 'meat') === m[0]) { misses++; if (JSON.stringify([p.me.health, p.me.hand, p.me.load, p.me.kit]) !== was) return { bad: 'a miss cost something' }; if (deer(p).length !== n || all(p, 'hide') !== m[1]) return { bad: 'a miss, and one is gone' }; if (!runs(p, p.w.things[x.id])) return { bad: 'a miss, and they stay' }; }
    else { hits++; if (all(p, 'meat') !== m[0] + 2 || all(p, 'hide') !== m[1] + 1) return { bad: `${all(p, 'meat') - m[0]} meat, ${all(p, 'hide') - m[1]} hide` }; if (deer(p).length !== n - 1) return { bad: 'more or less than one is gone' }; if (p.me.load.meat !== 2) return { bad: 'the meat is not in the arms' }; } p.run(120); }
  if (thingsOf(p.w, L, 'deer/deer').some((x) => x.n.down)) return { bad: 'it lies there for good' }; const s = p.sums(); return s.length ? { bad: `the sum of ${s}` } : { hits, misses };
};
/** One use for each deer that is hit, thrown at, far off or with the game closed; five and the spear is gone. A miss costs none, and with a bow it stays as new. */
const more = (p, x) => { for (let i = 0; i < 6; i++) { const { g, from, to } = x.n; p.put(['deer', { do: 'thing', kind: 'deer/deer', land: L, at: x.at, more: { n: { g, from, to, t0: 0, t1: 0 } } }]); } };
const wear = (how, hand = 'spear') => (seed) => {
  const p = new Play(seed).met(); const left = (q) => G.offers.hands.left(q, 'spear')?.left ?? 0; const bow = hand === 'bow'; const set = { hand, belt: bow ? ['spear'] : [], kit: {}, load: {} }; let hits = 0; let misses = 0; const wants = () => (bow ? 5 : 5 - hits);
  if (how === 'near') { p.be(p.a); let q = null; for (let k = 0; k < 60 && hits < 5; k++) { for (const x of deer(p)) if (runs(p, x)) p.w.things[x.id].n.t1 = 0; const kit = q && { hand: q.hand, belt: q.belt, kit: q.kit }; const x = facing(p, 4, hand); if (!x) return { none: 1 }; more(p, x); p.set(p.a, q ? kit : set); q = p.me; const was = all(p, 'meat'); const o = p.offer('deer/throw'); if (!o) { p.run(200); continue; } p.press(o); if (all(p, 'meat') > was) hits++; else misses++; if (left(p.me) !== wants()) return { bad: `${left(p.me)} uses left after ${hits} hits and ${misses} misses` }; p.run(200); } }
  else { p.watch(false); const x = bank(p)[0]; if (!x) return { none: 1 }; more(p, x); p.set(p.b, { by: null, ...set }); if (how === 'closed') G.awayBegin(p.w, p.bag); for (; hits < 5; hits++) { if (left(p.p(p.b)) !== wants()) return { bad: `${left(p.p(p.b))} uses left after ${hits} deer` }; p.put(move(p.b, G.stand(p.w, L, x.at))); p.set(p.b, { load: {} }); const n = deer(p).length; G.apply(p.w, 'hands', G.PARTS.hands.part.done(p.w, p.p(p.b), { kind: 'hands/hunt', on: deer(p).at(-1).id, need: 1 }), p.bag); if (deer(p).length !== n - 1) return { bad: `no deer after ${hits}` }; } }
  const q = p.p(how === 'near' ? p.a : p.b); return hits < 5 ? { bad: `${hits} hits in 60 throws` } : bow ? (left(q) === 5 ? { misses } : { bad: 'it wears beside a bow' }) : G.has(q, 'spear') || left(q) ? { bad: 'it is not gone after five' } : { misses };
};
/** Somebody of that level in hunting. Above the fifth it takes the profession. */
const POINTS = [0, 6, 16, 30, 48, 100, 170, 260, 365, 480]; const hunter = (level) => ({ aim: level > 4 ? 'hunter' : null, practice: { hunter: POINTS[level - 1] } });
/** What is held, at which level, and how many of a hundred throws hit. */
const ARMS = [['1', 'spear', 1, 60], ['5', 'spear', 5, 80], ['10', 'spear', 10, 95], ['bow 1', 'bow', 1, 75], ['bow 5', 'bow', 5, 90], ['bow 10', 'bow', 10, 98]];
/** Two meat of one deer, three for a hunter, whose profession it is, four at the tenth level, and one hide: thrown at, and in a hunt nobody saw. What the arms do not hold lies there. */
const meat = (seed) => {
  for (const [level, want, aim] of [[1, 2, null], [4, 2, 'hunter'], [5, 2, null], [5, 3, 'hunter'], [9, 3, 'hunter'], [10, 4, 'hunter']]) for (const how of ['throw', 'hunt']) {
    const p = new Play(seed); let got = null; for (let k = 0; k < 30 && !got; k++) { const x = facing(p, 4); if (!x) return { none: 1 }; p.set(p.a, { ...hunter(level), aim }); const was = [all(p, 'meat'), all(p, 'hide')]; if (how === 'throw') { const o = p.offer('deer/throw'); if (!o) { p.run(200); continue; } p.press(o); } else { p.watch(false).set(p.a, { by: null, plan: null }); G.apply(p.w, 'hands', G.PARTS.hands.part.done(p.w, p.p(p.a), { kind: 'hands/hunt', on: x.id, need: 1 }), p.bag); } const n = [all(p, 'meat') - was[0], all(p, 'hide') - was[1]]; if (n[0]) got = n; else p.run(300); }
    if (!got) return { bad: `${how} at level ${level}: never a hit` }; if (got[0] !== want || got[1] !== 1) return { bad: `${how} at level ${level}: ${got[0]} meat and ${got[1]} hide` }; const s = p.sums(); if (s.length) return { bad: `the sum of ${s}` };
  } return {};
};
/** From how far off somebody who walks is heard, in squares of cells, at each level: just within it they look up, just beyond they do not. */
const HEARD = [132, 127, 122, 117, 112, 106, 100, 94, 88, 82];
const heard = (seed) => {
  const p = new Play(seed); const x = facing(p, 12); if (!x) return { none: 1 }; const from = G.worldText(p.w); const least = () => Math.min(...bank(p, sideOf(p.w, L, x.at)).map((y) => apart2(near(p, y), p.at(p.a)))); let within = 0; let beyond = 0;
  for (let level = 1; level <= 10; level++) for (const [lo, hi, want] of [[-5, 0, true], [0, 5, false]]) {
    p.w = G.worldFrom(from); const most = HEARD[level - 1]; const c = p.near(near(p, x), (i) => { if (!openAt(p.w, L, i) || sideOf(p.w, L, i) !== sideOf(p.w, L, near(p, x))) return false; const d = Math.min(...bank(p, sideOf(p.w, L, x.at)).map((y) => apart2(near(p, y), i))); return d > most + lo && d <= most + hi; }); if (c === null) continue;
    p.put(move(p.a, c)).set(p.a, { ...hunter(level), by: null, plan: { from: 'hands', why: { key: 'hands/tap' }, steps: [{ do: 'go', to: G.stand(p.w, L, near(p, x)) }], gone: 0, start: c } }); const all = [least()]; for (let k = 0; k < 10; k++) { p.w.t++; all.push(least()); G.apply(p.w, 'deer', G.PARTS.deer.part.tick(p.w, L), p.bag); } /* everybody is looked at once in ten ticks */ const b = all.at(-1); if (all.some((d) => (d <= most) !== want)) continue; /* one that grazes may step over the line meanwhile */ if (want) within++; else beyond++;
    const is = deer(p).some((y) => alarm(p.w, L, String(y.n.g)) > 0 || runs(p, y)); if (is !== want) return { bad: `level ${level}, ${b} off, heard within ${most}: ${is ? 'heard' : 'not heard'}` };
  } return { within, beyond };
};
const heards = (l) => { const [a, b] = ['within', 'beyond'].map((k) => l.reduce((n, x) => n + (x[k] ?? 0), 0)); const few = Math.min(a, b) < l.length * 5; if (few) process.exitCode = 1; return `${few ? 'OVER A LIMIT: ' : ''}${a} walks just within and ${b} just beyond`; };
const skill = (seed) => { const p = new Play(seed); const x = facing(p, 4); if (!x) return { none: 1 }; const act = { kind: 'deer/throw', on: x.id }; const out = {}; const part = G.PARTS.deer.part; const t = p.w.t; for (const [name, hand, level] of ARMS) { p.set(p.a, { hand, ...hunter(level) }); let n = 0; for (let k = 0; k < 100; k++) { p.w.t = t + k; if (part.done(p.w, p.p(p.a), act).some((e) => e.do === 'goods')) n++; } out[name] = n; } p.w.t = t; return out; };
const skills = (l) => { const n = l.filter((x) => !x.none); const m = Object.fromEntries(ARMS.map(([k]) => [k, n.reduce((a, x) => a + x[k], 0) / n.length])); const bad = !(m['1'] + 10 < m['5'] && m['5'] + 6 < m['10'] && m['1'] + 8 < m['bow 1']) || ARMS.some(([k, , , want]) => Math.abs(m[k] - want) > 4); if (bad) process.exitCode = 1; return `${bad ? 'OVER A LIMIT: ' : ''}Of 100: ${Object.entries(m).map(([k, x]) => `${k} ${x.toFixed(0)}`).join(', ')}`; };
const buttons = (seed) => { const p = new Play(seed); const x = facing(p, 4, null); if (!x) return { none: 1 }; if (p.offers().some((y) => y.act.kind.startsWith('deer/'))) return { bad: 'something to press without a spear' }; p.set(p.a, { hand: 'spear', load: { wood: 2 } }); if (p.offers().find((y) => y.act.kind === 'deer/throw')?.whyNot?.key !== 'hands/full') return { bad: 'with full arms' }; if (p.offers().some((y) => y.act.kind === 'hands/hunt')) return { bad: 'somebody can still stand in the woods and hunt' };
  p.set(p.a, { load: {} }); p.w.t += 0; const had = JSON.stringify(p.w.slices.deer); for (const d of [null, 5, {}, { on: 'x999999' }, { on: '__proto__' }, []]) p.give('deer/sneak', d); p.give('deer/gone', x.id); p.run(1); return p.w.things[x.id] && !p.w.things[x.id].n.down && !p.me.plan ? {} : { bad: 'nonsense did something', had }; };

/* ---- nobody watches ---- */
/** A place with a store: without one nobody is sent out for anything. */
const lived = (seed) => { const p = new Play(seed).met(); homestead(p.w, p.bag); for (const x of thingsOf(p.w, L, 'hands/fire')) x.light.to = -1; return p; }; // and a fire that burns all day, or they would only hunt for hides
/** Two hunters for ten days, by themselves: meat from deer, near or far. */
const alone = (watch) => (seed) => {
  const p = lived(seed); for (const i of [p.a, p.b]) p.set(i, { hand: 'spear', aim: 'hunter' }); p.put(['family', { do: 'join', name: 'Third', born: -400, look: 3, trait: 'hardy', land: L, at: p.at(p.a), town: p.p(p.a).town }]); p.set(p.a, { by: null }).watch(watch); G.touched(p.w); let hits = 0; let had = new Set(deer(p).map((x) => x.id)); let left = 1e9; const hunted = new Set();
  for (let t = 0; t < 10 * DAY; t += 100) { p.run(100); const now = new Set(deer(p).map((x) => x.id)); for (const i of had) if (!now.has(i)) hits++; had = now; left = Math.min(left, now.size); for (const q of G.peopleOf(p.w)) if (q.plan?.slot?.startsWith('hunt/')) hunted.add(q.plan.from); }
  const s = p.sums(); return s.length ? { bad: `the sum of ${s}` } : hits ? { hits, how: [...hunted] } : { bad: 'nobody got one in ten days' };
};
const share = {}; const got = (name) => (l) => { const n = l.reduce((a, x) => a + (x.hits ?? 0), 0) / l.length; share[name] = n; const o = share[name === 'near' ? 'far' : 'near']; const odd = o !== undefined && Math.max(n, o) > 1.5 * Math.min(n, o); if (odd) process.exitCode = 1; return `${odd ? 'OVER A LIMIT: ' : ''}${n.toFixed(1)} deer in ten days`; };
/** One who hunts as `hands/hunt` far off, step by step: exactly one of them is gone. */
const sum = (seed) => { const p = new Play(seed).met(); p.watch(false); const x = bank(p)[0]; const i = p.b; p.put(move(i, x.at)).set(i, { by: null, hand: 'spear', load: {}, plan: null }); const n = deer(p).length; G.apply(p.w, 'hands', G.PARTS.hands.part.done(p.w, p.p(i), { kind: 'hands/hunt', on: x.id, need: 1 }), p.bag); return deer(p).length !== n - 1 ? { bad: 'not one of them is gone' } : p.p(i).load.meat !== 2 || all(p, 'hide') !== 1 ? { bad: 'not two meat and a hide' } : G.PARTS.hands.part.done(p.w, { ...p.p(i), hand: null }, { kind: 'hands/hunt', on: x.id, need: 1 }).length ? { bad: 'with bare hands' } : {}; };

/* ---- how many ---- */
/** All of them shot on the first day, then a year. `how`: watched for the mornings, far, or closed. */
const years = (how) => (seed) => {
  const p = new Play(seed); if (how !== 'near') p.put(); for (const x of deer(p)) G.apply(p.w, 'deer', [{ do: 'gone', id: x.id }], p.bag); if (deer(p).length) return { bad: 'not gone' }; const part = G.PARTS.deer.part; let first = 0; let top = 0; let full = 0;
  if (how === 'closed') { G.awayBegin(p.w, p.bag); for (let d = 1; d <= 48; d++) { G.awayOn(p.w, 24, p.bag); const n = Math.max(bank(p).length, bank(p, 'f').length); if (!first && bank(p).length) first = d; if (!full && bank(p).length === MOST) full = d; top = Math.max(top, n); } G.awayEnd(p.w); }
  else for (let d = 1; d <= 48; d++) { p.w.t += DAY; G.apply(p.w, 'deer', part.dawn(p.w, L), p.bag); const n = Math.max(bank(p).length, bank(p, 'f').length); if (!first && bank(p).length) first = d; if (!full && bank(p).length === MOST) full = d; top = Math.max(top, n); }
  return top > MOST ? { bad: `${top} on one bank` } : !first || first > 21 ? { bad: `none for ${first || 48} days` } : bank(p).length < MOST - 1 ? { bad: `only ${bank(p).length} after a year` } : { first, full };
};
const back = (l) => `The first after ${middle(l.map((x) => x.first ?? 0))} days in the middle, all of them after ${middle(l.map((x) => x.full || 48))}`;

/* ---- the same every time, and quick ---- */
const same = (seed) => { const p = new Play(seed); const x = facing(p, 12); if (!x) return { none: 1 }; const w = G.worldFrom(G.worldText(p.w)); const from = p.w.t; const log = [{ t: from, by: 'u1', k: 'world/go', d: G.stand(p.w, L, near(p, x)) }]; for (const v of [p.w, w]) { G.touched(v); if (v === w) G.forget(v); G.live(v, log, from + 2000, G.parts); } if (G.checksum(p.w) !== G.checksum(w)) return { bad: 'a copy lives on as another world' }; const text = G.worldText(w); for (const y of thingsOf(w, L, 'deer/deer')) whereAt(w, y); return G.worldText(w) === text ? {} : { bad: 'looking at one changes it' }; };
const cost = (seed) => { const p = new Play(seed).met(); const at = p.at(p.a); for (let i = 0; i < 300; i++) p.put(['family', { do: 'join', name: `N${i}`, born: -400, look: i, trait: 'hardy', land: L, at, town: p.p(p.a).town }]); p.watch(); const part = G.PARTS.deer.part; const go = () => { const t = worked(); for (let k = 0; k < 4000; k++) { p.w.t++; part.tick(p.w, L); } return (worked() - t) / 4000; }; go(); return { ms: go() }; };
const quick = (l) => { const n = middle(l.map((x) => x.ms)); if (n > 0.1) process.exitCode = 1; return `${n > 0.1 ? 'OVER A LIMIT: ' : ''}${n.toFixed(3)} ms a tick with 300 people near, of 0.1`; };

/** Told to walk right through them, with nobody steering: heard like anybody. */
const march = (seed) => {
  const p = new Play(seed).met(); p.watch(); const x = bank(p)[0]; if (!x) return { none: 1 }; const to = near(p, x); const at = p.near(to, (c) => openAt(p.w, L, c) && apart2(c, to) >= 250 && apart2(c, to) <= 500); if (at === null) return { none: 1 }; const from = p.w.next; for (let i = 0; i < 4; i++) p.put(['life', { do: 'join', name: `M${i}`, born: -400, look: i, trait: 'hardy', land: L, at, town: p.p(p.a).town }]); const l = [0, 1, 2, 3].map((i) => `p${from + i}`);
  p.put(['lead', { do: 'muster', leader: l[0], who: l.slice(1), order: { do: 'go', to } }]); let least = 1e9; for (let t = 0; t < 900 && !p.w.things[x.id].n.t1; t++) { p.run(1); if (!p.w.things[x.id].n.t1) least = Math.min(least, ...l.map((i) => apart2(p.at(i), near(p, p.w.things[x.id])))); } return !p.w.things[x.id].n.t1 ? { bad: 'they never ran' } : least < 9 ? { bad: `within ${Math.sqrt(least).toFixed(1)} cells` } : { least: Math.sqrt(least) };
};
/** A tool on the belt, full arms, and whoever is let go of at a hunt when it gets dark. */
const tools = (seed) => {
  const p = new Play(seed); const x = facing(p, 4, null); if (!x) return { none: 1 }; const it = () => p.offers().find((o) => o.act.kind === 'deer/throw'); for (const tool of ['spear', 'bow']) { p.set(p.a, { hand: 'torch', belt: [tool], load: {} }); if (!it() || it().whyNot) return { bad: `a ${tool} on the belt is no use` }; p.set(p.a, { load: { wood: 2 } }); if (it().whyNot?.key !== 'hands/full') return { bad: 'full arms' }; }
  const q = new Play(seed).met(); q.watch().to(18).run(400); const y = bank(q)[0]; if (!y) return { none: 1 }; const i = q.b; const c = near(q, y); q.put(move(i, q.near(c, (k) => openAt(q.w, L, k) && apart2(k, c) >= 100) ?? c)).set(i, { hand: 'spear', load: {}, plan: { from: 'work', why: { key: 'work/hunt' }, steps: [{ do: 'act', act: { kind: 'hands/hunt', on: y.id, need: 2400, own: 1, trade: 'hunter' } }], gone: 0, start: 0, slot: `hunt/${y.id}`, trade: 'hunter' } });
  q.run(G.HOUR); for (let t = 0; t < 8 * G.HOUR; t += 50) { q.run(50); if (q.p(i).plan?.slot?.startsWith('hunt/') && G.isDark(q.w.t)) return { bad: `still hunting at ${G.hourOf(q.w.t)}` }; if (G.isDark(q.w.t) && !G.litAt(q.w, L, q.at(i))) return { bad: `in the dark at ${G.hourOf(q.w.t)}` }; } return {};
};
/** Several who hunt: one deer each, and one of the nearest. And nobody gets one by being steered where they stand. */
const shared = (seed) => {
  const p = lived(seed); const from = p.w.next; for (let i = 0; i < 5; i++) p.put(['life', { do: 'join', name: `H${i}`, born: -400, look: i, trait: 'hardy', land: L, at: p.store().at, town: p.p(p.a).town }]); for (let i = 0; i < 5; i++) p.set(`p${from + i}`, { hand: 'spear', aim: 'hunter' }); let most = 0; const home = p.store().at;
  for (let t = 0; t < 2 * DAY; t += 40) { p.run(40); const l = G.peopleOf(p.w).map((q) => q.plan?.slot).filter((k) => k?.startsWith('hunt/') && p.w.things[k.slice(5)]); most = Math.max(most, l.length); if (new Set(l).size !== l.length) return { bad: 'two after one deer' }; if (l.length === 1) { const d = bank(p).map((x) => apart2(x.at, home)).sort((a, b) => a - b); if (apart2(p.w.things[l[0].slice(5)].at, home) > (d[2] ?? 1e9) + 400) return { bad: 'after one far off, with others near' }; } }
  const [x] = bank(p); if (x) { const a = p.a; p.be(a).watch(false); const had = p.p(a).load.meat ?? 0; const act = { kind: 'hands/hunt', on: x.id, need: 100, own: 1, trade: 'hunter' }; p.set(a, { hand: 'spear', load: {}, plan: { from: 'work', why: { key: 'work/hunt' }, steps: [{ do: 'act', act }], gone: 0, start: 0, slot: `hunt/${x.id}` } }).run(160); if ((p.p(a).load.meat ?? 0) > had) return { bad: 'a deer for standing there' }; } return { most };
};

/** Taken over in the middle of a hunt that nobody saw: free to do something else at once. */
const taken = (seed) => { const p = new Play(seed).met(); p.watch(false); const x = bank(p)[0]; if (!x) return { none: 1 }; p.put(move(p.b, G.stand(p.w, L, x.at))).set(p.b, { by: null, hand: 'spear', load: {}, plan: { from: 'work', why: { key: 'work/hunt' }, steps: [{ do: 'act', act: { kind: 'hands/hunt', on: x.id, need: 2400, own: 1, trade: 'hunter' } }], gone: 0, start: 0, slot: `hunt/${x.id}` } }); p.be(p.b); p.watch(); p.run(20); return p.me?.id !== p.b ? { bad: 'not taken over' } : p.me.plan?.steps[0]?.act?.kind === 'hands/hunt' ? { bad: 'stands there, hunting nothing' } : {}; };

/* ---- fences ---- */
/** Somebody who goes from one side of a group to the other, again and again. */
const chased = (p, x, times, each) => { for (let k = 0; k < times; k++) { const c = near(p, p.w.things[x.id]); const at = [2, -2, 2 * WIDE, -2 * WIDE].map((d) => c + d).filter((i) => openAt(p.w, L, i))[k % 4] ?? c; p.put(move(p.a, at)); for (let t = 0; t < 120; t += 5) { p.run(5); const bad = each(); if (bad) return bad; } } return null; };
/** A fence closed round a group, with a gate in it or with a gap: who gets out, and who gets in. They stay as many as they were, stand on nothing that is shut, and move about. */
const pen = (seed) => {
  let out = 0; let into = 0; for (const how of HOWS) {
    const p = new Play(seed).met(); p.be(p.a); const x = bank(p)[0]; if (!x) return { none: 1 }; const c = x.at; const ring = ringOf(p, c, 7); const [door] = doorsOf(p, c, 7, c); if (door === undefined) return { none: 1 }; const n = deer(p).length; fence(p, ring, how, door); const inside = (q) => within(c, 7, near(p, q)); const pens = new Set(deer(p).filter(inside).map((q) => q.id)); const seen = new Map([...pens].map((i) => [i, new Set()])); let left = 0;
    const each = () => { for (const q of deer(p)) { const i = near(p, q); if (!openAt(p.w, L, i, 'beast')) return `${q.id} on shut ground`; seen.get(q.id)?.add(i); if (inside(q) !== pens.has(q.id)) { if (how !== 'gap') return `${q.id} got ${pens.has(q.id) ? 'out' : 'in'}`; if (pens.has(q.id)) left++; else into++; } } return deer(p).length < n ? 'one is gone' : null; };
    const lap = () => { for (let t = 0; t < 1600; t += 20) { p.run(20); const bad = each(); if (bad) return bad; } return null; }; p.put(move(p.a, p.at(p.b))); const bad = lap() ?? chased(p, x, 8, each) ?? (how === 'gap' ? null : (p.put(move(p.a, p.at(p.b))), lap())); if (bad) return { bad: `${how}: ${bad}` }; if (how !== 'gap' && [...seen.values()].some((l) => l.size < 2)) return { bad: `${how}: one never stirs` }; if (how === 'gap' && !left) return { bad: 'none finds the gap' }; out += left;
  } return { out, into };
};
/** A fence that runs right beside where one grazes, with its gate a step away: it keeps to its side and still goes about. */
const beside = (seed) => {
  for (const how of HOWS.slice(0, 2)) {
    const p = new Play(seed); let n = 0; for (const x of deer(p)) { const q = [3, -3, 3 * WIDE, -3 * WIDE].map((d) => x.at + d).map((c) => [c, doorsOf(p, c, 4, x.at)[0]]).find(([c, door]) => door !== undefined && apart2(door, x.at) === 1 && within(c, 4, x.at)); if (!q) continue; const v = new Play(seed); v.watch(); const [c, door] = q; fence(v, ringOf(v, c, 4), how, door); const spots = new Set(); let off = false; n++;
      for (let t = 0; t < 4800; t += 20) { v.run(20); const at = near(v, v.w.things[x.id]); if (runs(v, v.w.things[x.id])) { off = true; break; } if (!openAt(v.w, L, at, 'beast') || !within(c, 4, at)) return { bad: `${how}: ${x.id} on ${openAt(v.w, L, at, 'beast') ? 'the other side' : 'shut ground'}` }; spots.add(at); } if (!off && spots.size < 2) return { bad: `${how}: ${x.id} never stirs` }; if (n > 2) break; } if (!n) return { none: 1 };
  } return {};
};
/** Woods inside a fence with nobody in them, and a group beside it that is driven: none ends up in there but through a gap. */
const driven = (seed) => {
  let into = 0; for (const how of HOWS) {
    const p = new Play(seed).met(); p.be(p.a); const x = bank(p)[0]; if (!x) return { none: 1 }; const l = woodsBy(p, x.at); const c = l.find((i) => apart2(i, x.at) >= 324 && apart2(i, x.at) <= 700 && !deer(p).some((q) => within(i, 10, near(p, q)))); if (c === undefined) return { none: 1 }; const [door] = doorsOf(p, c, 6, x.at); if (door === undefined) return { none: 1 }; fence(p, ringOf(p, c, 6), how, door);
    const back = p.w.t; const from = G.worldText(p.w); for (let k = 0; k < 24; k++) { p.w = G.worldFrom(from); p.w.t = back + k; const c0 = near(p, p.w.things[x.id]); p.put(move(p.a, c0 + Math.sign((x.at % WIDE) - (c % WIDE)))); for (let t = 0; t < 160; t += 5) { p.run(5); if (deer(p).some((q) => within(c, 7, near(p, q)))) { if (how !== 'gap') return { bad: `${how}: one got in` }; into++; break; } } }
  } return { into };
};
const woodsBy = (p, c) => { const g = G.gridOf(p.w, L).ground; const l = []; for (let i = 0; i < g.length; i++) if (g[i] === 'w' && sideOf(p.w, L, i) === sideOf(p.w, L, c) && G.reach(p.w, L, c, i, 'beast')) l.push(i); return l.sort((a, b) => apart2(a, c) - apart2(b, c) || a - b); };
/** A fence closes while they run: each stays on the side it came from, and stops. */
const cutOff = (seed) => {
  const p = new Play(seed); const x = facing(p, 12); if (!x) return { none: 1 }; p.give('world/go', G.stand(p.w, L, near(p, x))).run(1); for (let i = 0; i < 400 && !runs(p, p.w.things[x.id]); i++) p.run(1); if (!runs(p, p.w.things[x.id])) return { none: 1 }; p.give('world/stop', 0).run(4); const c = p.w.things[x.id].n.from; fence(p, ringOf(p, c, 6)); const herd = deer(p).filter((q) => q.n.t1 > p.w.t && G.openAt(p.w, L, q.n.from, 'beast')); const side = new Map(herd.map((q) => [q.id, within(c, 6, q.n.from)])); let cut = 0; for (const q of herd) if (within(c, 6, q.at) !== side.get(q.id)) cut++;
  for (let t = 0; t < 900; t += 3) { p.run(3); for (const [i, was] of side) { const at = near(p, p.w.things[i]); if (within(c, 6, at) !== was || !openAt(p.w, L, at, 'beast')) return { bad: `${i} ran through it` }; } } return [...side.keys()].some((i) => runs(p, p.w.things[i])) ? { bad: 'one runs on' } : { cut };
};
/** The place where people live closed in, and all the deer shot: they come back to the woods outside, and to none that are closed in. */
const inTown = (seed) => {
  const p = new Play(seed); const { home } = surveyFor(seed).places; const r = 9; fence(p, ringOf(p, home, r), 'gate', doorsOf(p, home, r, home)[0]); const y = bank(p).at(-1); if (!y) return { none: 1 }; const gate = doorsOf(p, y.at, 6, home)[0]; const pen = within(home, 17, y.at) || gate === undefined ? null : y.at; if (pen) fence(p, ringOf(p, pen, 6), 'gate', gate); for (const x of deer(p)) if (x.id !== y.id || !pen) G.apply(p.w, 'deer', [{ do: 'gone', id: x.id }], p.bag); const part = G.PARTS.deer.part; const kept = pen ? 1 : 0;
  let first = 0; for (let d = 1; d <= 36; d++) { p.w.t += DAY; G.apply(p.w, 'deer', part.dawn(p.w, L), p.bag); const l = bank(p); if (l.some((x) => x.id !== y.id && (within(home, r + 1, x.at) || (pen && within(pen, 7, x.at))))) return { bad: 'one came to be inside a fence' }; if (l.length > MOST) return { bad: 'too many' }; if (!first && l.length > kept) first = d; } return !first || first > 21 ? { bad: `none for ${first || 36} days` } : { first, pen: kept };
};
/** The very woods to which the first would come back, inside a fence with a gate: it comes to others. */
const elsewhere = (seed) => {
  const days = (p, n, each) => { const part = G.PARTS.deer.part; for (const x of deer(p)) G.apply(p.w, 'deer', [{ do: 'gone', id: x.id }], p.bag); for (let d = 1; d <= n; d++) { p.w.t += DAY; G.apply(p.w, 'deer', part.dawn(p.w, L), p.bag); const out = each(d); if (out !== undefined) return out; } return null; };
  const p = new Play(seed); const c = days(p, 21, () => bank(p)[0]?.at); if (c === null) return { bad: 'none comes back' }; const q = new Play(seed); const door = doorsOf(q, c, 5, c)[0]; if (door === undefined) return { none: 1 }; fence(q, ringOf(q, c, 5), 'gate', door); let n = 0; const bad = days(q, 30, () => { n = Math.max(n, bank(q).length); return deer(q).some((x) => within(c, 6, x.at)) ? 'one came to be behind the gate' : undefined; }); return bad ? { bad } : n ? {} : { bad: 'none comes back to other woods' };
};
/** Marks all over the bank of home. For a house none comes back near one; for a road, a fence or something to be taken down they come as ever. */
const marked = (seed) => {
  for (const [name, n] of [['house', { what: 'house' }], ['road', { what: 'road' }], ['fence', { what: 'fence' }], ['down', { what: 'house', down: 'x1', all: 12 }]]) {
    const p = new Play(seed); for (const x of deer(p)) G.apply(p.w, 'deer', [{ do: 'gone', id: x.id }], p.bag); for (let v = 3; v < G.HIGH; v += 7) for (let u = 3; u < WIDE; u += 7) { const at = v * WIDE + u; p.put(['homes', { do: 'thing', kind: 'homes/site', land: L, at, more: { town: null, holds: {}, room: 0, n: { built: 0, ...n, ...(name === 'road' || name === 'fence' ? { cells: String(at), line: 1 } : {}) } } }]); }
    const part = G.PARTS.deer.part; let first = 0; for (let d = 1; d <= 36 && !first; d++) { p.w.t += DAY; G.apply(p.w, 'deer', part.dawn(p.w, L), p.bag); if (bank(p).length) first = d; } if (name === 'house' ? first : !first || first > 21) return { bad: `${name}: ${first ? `back after ${first} days` : 'none comes back'}` };
  } return {};
};
/** People who walk up and down by a fence with a group inside: they have nowhere to go, and that is asked again and again. */
const penCost = (seed) => { const p = new Play(seed).met(); const x = bank(p)[0]; if (!x) return { ms: 0 }; fence(p, ringOf(p, x.at, 4)); const by = p.near(x.at, (c) => openAt(p.w, L, c) && !within(x.at, 5, c)); for (let i = 0; i < 300; i++) p.put(['family', { do: 'join', name: `N${i}`, born: -400, look: i, trait: 'hardy', land: L, at: by, town: p.p(p.a).town }]); for (const q of G.peopleOf(p.w)) q.mask = 1; p.watch(); const part = G.PARTS.deer.part; const go = () => { const t = worked(); for (let k = 0; k < 4000; k++) { p.w.t++; G.apply(p.w, 'deer', part.tick(p.w, L), p.bag); } return (worked() - t) / 4000; }; go(); return { ms: go() }; };

await rows(import.meta.url, [
  ['the woods, before anybody comes', 100, lie, (l) => `${middle(l.map((x) => x.n ?? 0))} in a land, the nearest ${middle(l.map((x) => x.far ?? 0)).toFixed(0)} cells from home, ${Math.max(...l.map((x) => x.far ?? 0)).toFixed(0)} at most`],
  ['two days, no stray', 10, strays], ['straight at them', 60, straight, (l) => `They run at ${middle(l.filter((x) => x.least).map((x) => x.least)).toFixed(1)} cells`], ['a few steps at a time', 60, steps, most(0.1)], ['the button, with a spear', 60, sneak('spear'), most(0.05)], ['the button, with a bow', 40, sneak('bow'), most(0.05)], ['calm again', 40, calm],
  ['a throw', 60, shot, (l) => `${l.reduce((n, x) => n + (x.hits ?? 0), 0)} hits, ${l.reduce((n, x) => n + (x.misses ?? 0), 0)} misses`], ['how good they are', 10, skill, skills], ['how much meat, by level', 10, meat], ['from how far they hear, at each level', 20, heard, heards], ['what the buttons say, and nonsense', 20, buttons],
  ...['near', 'far', 'closed'].flatMap((k) => [[`five deer wear out a spear, ${k}`, 10, wear(k), (l) => (k === 'near' ? `${l.reduce((n, x) => n + (x.misses ?? 0), 0)} misses cost nothing` : '')], [`five deer with a bow, ${k}`, 6, wear(k, 'bow')]]),
  ['a hunt nobody saw', 30, sum], ['hunters by themselves, near', 16, alone(true), got('near')], ['hunters by themselves, far', 16, alone(false), got('far')],
  ['a year, open', 60, years('near'), back], ['a year, closed', 12, years('closed'), back], ['a squad that nobody steers', 40, march, (l) => `they run at ${middle(l.filter((x) => x.least).map((x) => x.least)).toFixed(1)} cells`], ['a tool on the belt, full arms, and dusk', 20, tools], ['taken over at a hunt', 20, taken], ['several who hunt', 16, shared, (l) => `${Math.max(...l.map((x) => x.most ?? 0))} at once at most`], ['the same twice', 30, same], ['what a tick costs', 4, cost, quick],
  ['a fence round a group: closed, a gate, a gap', 20, pen, (l) => `Only through the gap: seen outside in ${l.filter((x) => x.out).length}.`], ['woods inside a fence, and a group driven beside it', 20, driven, (l) => { const n = l.filter((x) => x.into).length; if (!n) process.exitCode = 1; return `${n ? '' : 'FAILS: '}in through the gap in ${n} of ${l.filter((x) => !x.none).length}, never else.`; }], ['a fence right beside one', 20, beside], ['a fence closes while they run', 40, cutOff, (l) => { const n = l.reduce((a, x) => a + (x.cut ?? 0), 0); if (!n) process.exitCode = 1; return `${n ? '' : 'FAILS: '}${n} were cut off, and stayed on their side.`; }],
  ['a fence round the place where people live', 40, inTown, (l) => `The first is back after ${middle(l.map((x) => x.first ?? 0))} days in the middle, with one shut in in ${l.filter((x) => x.pen).length}.`], ['woods with a fence and a gate round them', 40, elsewhere], ['marks all over the woods', 20, marked, () => 'Only those for a house keep them away.'], ['what a tick costs beside a closed fence', 4, penCost, quick],
]);

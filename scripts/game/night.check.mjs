// The rules of `night`: torches, posts, fires that are kept in, cold, and what people do in the dark by themselves. `node scripts/game/night.check.mjs [part of a row's name]`, after a build.
import { DAY, G, HOUR, L, Play, WIDE, heap, middle, rows, surveyFor } from './play.mjs';

const { apart2, isDark, litAt, thingsOf, openAt, reach, sideOf } = G; const DUSK = 12 * HOUR; const N = WIDE * G.HIGH;
const lit = (w, x) => !!x.light && (x.light.to < 0 || x.light.to > w.t); const fireBurns = (w, x) => lit(w, x) && x.light.r >= 7;
const thingLit = (w, c) => thingsOf(w, L).some((x) => lit(w, x) && apart2(x.at, c) <= x.light.r ** 2);
const fires = (p) => thingsOf(p.w, L, 'hands/fire'); const shot = (w) => structuredClone(w);
/** Every fire out and every store bare of what burns, so that only what a row lays out is there. */
const cold = (p) => { for (const x of thingsOf(p.w, L)) { if (x.kind === 'hands/fire') p.put(['hands', { do: 'burn', id: x.id, ticks: p.w.t - x.light.to }]); } return p; };
const out = (p, id) => { const q = p.w.people[id]; return !q ? 'gone' : q.down !== null ? 'down' : null; };
/** A load put into their arms, counted as one that came. */
const load = (p, id, l) => { const q = p.p(id); const n = p.bag.flow; for (const [g, k] of [...Object.entries(l), ...Object.entries(q.load).map(([g, k]) => [g, -k])]) n[g] = (n[g] ?? 0) + k; q.load = { ...l }; return p; };
/** The nearest cell that will do, on the same bank, with a way there. */
const close = (p, c, test) => { const l = []; for (let i = 0; i < N; i++) if (test(i) && sideOf(p.w, L, i) === sideOf(p.w, L, c)) l.push(i); return l.sort((x, y) => apart2(x, c) - apart2(y, c) || x - y).find((i) => reach(p.w, L, i, c)) ?? null; };
const both = (p) => { for (const id of [p.a, p.b]) { const o = out(p, id); if (o) return `${id} is ${o} on day ${G.dayOf(p.w.t)} at ${G.hourOf(p.w.t)}`; } return null; };
const move = (id, at) => ['life', { do: 'move', who: id, land: L, at }];
/** More people for a town, on open ground about a cell. */
const more = (p, n, at, traits = ['charismatic']) => { const l = []; for (let i = 0; i < n; i++) { l.push(`p${p.w.next}`); p.put(['life', { do: 'join', name: `N${i}`, born: -400, look: i, trait: traits[i % traits.length], land: L, at, town: p.p(p.a).town }]); } return l; };
const grounds = new Map(); const groundOf = (seed) => { let g = grounds.get(seed); if (!g) grounds.set(seed, g = G.unrun(surveyFor(seed).ground)); return g; };
const open = (p, c) => openAt(p.w, L, c) === 100 && groundOf(p.w.seed)[c] === '.';

/** Something on the far bank that hurts whoever stands there in the dark without a light: 560 ticks unseen, then 3 health, and again after each 560 more. */
class Biter { constructor() { this.n = new Map(); this.bites = 0; } look(p, every) { if (!isDark(p.w.t)) { this.n.clear(); return; } for (const id of [p.a, p.b]) { const q = p.p(id); if (!q || q.down !== null) continue; const c = p.at(id); const k = sideOf(p.w, L, c) === 'f' && !litAt(p.w, L, c) ? (this.n.get(id) ?? 0) + every : 0; this.n.set(id, k); if (k >= 560) { this.n.set(id, 0); this.bites++; p.put(['wolves', { do: 'hurt', who: id, n: 3, how: { key: 'night/cold' } }]); } } } }

const careful = (seed) => { // steers one of the two by the buttons alone: by day out and about on either bank, a light as it gets dark, to a fire, lies down. Every other evening they stay out until 22, on the far bank as often as not, and tie a new light when there is none
  const p = new Play(seed, { trait: G.TRAITS[seed % 3] }).met(); const s = surveyFor(seed).places; const b = new Biter(); p.be(seed % 2 ? p.a : p.b); const run = (n) => { for (let i = 0; i < n; i += 20) { p.run(20); b.look(p, 20); } }; const spots = [s.over, s.den, s.crag, s.meadow, s.water, s.thicket].filter((c) => c !== undefined); let torches = 0; let far = 0;
  for (let k = 0; p.w.t < 6 * DAY && k < 4000; k++) {
    const bad = both(p); if (bad) return { bad }; const me = p.me; if (!me) return { bad: 'nobody is steered' }; const h = G.hourOf(p.w.t); const c = p.at(me.id);
    if (me.plan?.steps[0]?.do === 'sleep' && isDark(p.w.t)) { run(200); continue; } const late = G.dayOf(p.w.t) % 2 === 1 && h >= 16 && h < 22;
    if (isDark(p.w.t)) {
      const tie = p.offers().find((o) => !o.whyNot && ['night/sticks', 'night/torch'].includes(o.act.kind)); if (tie && !litAt(p.w, L, c)) { p.press(tie, undefined, 0); for (let i = 0; i < 40 && p.me?.plan; i++) run(20); torches++; continue; }
      if (late) { if (sideOf(p.w, L, c) === 'f' && !thingLit(p.w, c)) far += 100; const to = G.stand(p.w, L, spots[(k >> 3) % spots.length]); if (openAt(p.w, L, to) && reach(p.w, L, c, to)) p.give('world/go', to); run(100); continue; }
      const f = G.offers.night.fireBy(p.w, L, c); if (f && apart2(f.at, c) > 9) { p.give('world/go', G.stand(p.w, L, f.at)); run(Math.min(400, 40 + Math.floor(G.cost(p.w, L, c, f.at) / 60))); continue; }
      const rest = p.offer('hands/rest'); if (f && rest) { p.give(rest.give.k, rest.give.d); run(200); } else { const fire = p.offer('hands/fire'); if (fire) { p.press(fire, undefined, 0); run(200); } else run(200); } continue;
    }
    const to = h < 16 || late ? G.stand(p.w, L, spots[(k >> 2) % spots.length]) : G.stand(p.w, L, s.home); if (openAt(p.w, L, to) && reach(p.w, L, c, to)) p.give('world/go', to); run(600);
  }
  return { torches, far, bites: b.bites, health: Math.min(p.p(p.a).health, p.p(p.b).health) };
};
const nobody = (seed) => { const p = new Play(seed).met(); p.watch(); const b = new Biter(); for (; p.w.t < 6 * DAY;) { p.run(20); b.look(p, 20); const bad = both(p); if (bad) return { bad }; } return { bites: b.bites }; };

/** Forty in a line, from a cell in the open to another, all night. */
const forty = (seed, by) => {
  const p = new Play(seed).met(); const s = surveyFor(seed).places; const at = G.stand(p.w, L, s.home); const l = more(p, 39, at); cold(p.to(18)); p.run(200); const lead = p.a; const id = `s${p.w.next}`; p.put(move(lead, at), ['lead', { do: 'muster', leader: lead, who: l, order: { do: 'follow' }, wide: 3 }]); if (by) p.be(lead); else p.watch();
  const far = [s.thicket, s.meadow, s.crag, s.camp, s.water].filter((c) => c !== undefined && sideOf(p.w, L, c) === sideOf(p.w, L, at) && reach(p.w, L, at, c)).sort((x, y) => apart2(y, at) - apart2(x, at)); const ends = [G.stand(p.w, L, far[0]), at]; let k = 0; let dark = 0; let run = 0; let most = 0; let steps = 0; let last = null; const t0 = p.w.t;
  for (; p.w.t < t0 + 5 * HOUR;) {
    const q = p.w.squads[id]; if (!q) return { bad: 'the squad is gone' }; if (by) { if (!p.me.plan) p.give('world/go', ends[k++ % 2]); } else if (q.order.do !== 'go') p.put(['lead', { do: 'squad', id, order: { do: 'go', to: ends[k++ % 2] } }]);
    p.run(1); if (!isDark(p.w.t)) continue; const n = q.who.filter((i) => p.w.people[i].hand === 'torch').length; if (n > 1) return { bad: `${n} torches` }; if (q.who.some((i) => i !== lead && p.w.people[i].plan?.from === 'night' && !G.ranked(p.w, p.w.people[i]))) return { bad: 'somebody fell out of the ranks for it' }; const c = q.trail[0]; if (c !== last) { steps++; last = c; }
    if (n) run = 0; else { run++; dark++; most = Math.max(most, run); }
  }
  return most > 1 ? { bad: `${most} ticks without a light, ${steps} cells walked` } : steps < 60 ? { bad: `only ${steps} cells walked` } : { steps };
};
/** Called up in the middle of the night: as long as it takes to tie one, and no longer. */
const calledUp = (seed) => { const p = new Play(seed).met(); const at = G.stand(p.w, L, surveyFor(seed).places.home); const l = more(p, 39, at); p.to(18).run(200); const id = `s${p.w.next}`; p.watch(); p.put(['lead', { do: 'muster', leader: l[0], who: l.slice(1), order: { do: 'hold' } }]).to(22).run(100); if (l.some((i) => p.w.people[i].hand === 'torch')) return { bad: 'a light for a squad that stands' };
  const c = G.stand(p.w, L, surveyFor(seed).places.camp); p.put(['lead', { do: 'squad', id, order: { do: 'go', to: c } }]); let n = 0; while (!l.some((i) => p.w.people[i].hand === 'torch') && n < 600) { p.run(1); n++; } return n > 290 ? { bad: `${n} ticks` } : { n }; };
const mixed = (seed) => { const p = new Play(seed).met(); const at = G.stand(p.w, L, surveyFor(seed).places.home); const l = more(p, 10, at); p.watch().to(20); for (const i of l) p.set(i, { hand: 'torch' }); const id = `s${p.w.next}`; p.put(['lead', { do: 'muster', leader: l[0], who: l.slice(1), order: { do: 'follow' } }]).run(400); const n = l.filter((i) => p.w.people[i].hand === 'torch').length; return n === 1 && p.w.squads[id] ? {} : { bad: `${n} lights in one squad` }; };

const together = (seed) => { // four on one cell and one alone, each steered by a player of their own
  const time = (n) => { const p = new Play(seed).met(); const c = close(p, surveyFor(seed).places.home, (x) => apart2(x, surveyFor(seed).places.home) > 200 && open(p, x)); const l = more(p, n, c); cold(p.to(20)).watch(); l.forEach((i) => { p.put(move(i, c)); p.set(i, { plan: null, hand: null }); }); l.forEach((i, k) => p.give('world/be', i, `u${k + 5}`)); p.run(1); l.forEach((i, k) => { const o = G.offersOf(p.w, p.p(i), G.parts).find((x) => x.act.kind === 'night/sticks'); if (o) p.give('world/act', o.act, `u${k + 5}`); }); const t = p.w.t; const at = l.map(() => 0); for (let k = 0; k < 600 && at.some((x) => !x); k++) { p.run(1); l.forEach((i, j) => { if (!at[j] && p.p(i).hand === 'torch') at[j] = p.w.t - t; }); } return at; };
  const [one] = time(1); const four = time(4); return !one || four.some((x) => x !== one) ? { bad: `alone ${one}, four ${four}` } : { one };
};
const setDown = (seed) => { // ten far places, one at a time and all at once
  const p = new Play(seed).met(); const s = surveyFor(seed).places; const l = more(p, 10, G.stand(p.w, L, s.home), G.TRAITS); p.watch().to(21); const spots = []; for (let k = 0; spots.length < 10 && k < 4000; k++) { const c = G.roll(seed, 'check/far', '', k) % N; if (open(p, c) && !litAt(p.w, L, c) && apart2(c, s.home) > 225 && reach(p.w, L, c, s.home)) spots.push(c); }
  l.forEach((i, k) => { if (spots[k] === undefined) return; p.put(move(i, spots[k])); p.set(i, { hand: null, plan: null, load: {} }); }); const last = new Map(l.map((i) => [i, p.at(i)])); let worst = 0; const there = new Set();
  for (let n = 0; n < 2 * HOUR; n++) { p.run(1); for (const i of l) { const c = p.at(i); if (c !== last.get(i)) { last.set(i, c); if (!litAt(p.w, L, c) && !(p.p(i).plan?.steps[0]?.do === 'go' && thingLit(p.w, p.p(i).plan.steps[0].to) && apart2(p.p(i).plan.steps[0].to, c) <= 100)) return { bad: `${i} walks at ${c} without a light, ${p.p(i).plan?.why.key}` }; } if (!there.has(i) && thingLit(p.w, c)) { there.add(i); worst = n; } } }
  const not = l.filter((i) => !there.has(i)); return not.length ? { bad: `${not.length} are lit by nothing: ${not.map((i) => p.p(i).plan?.why.key)}` } : { worst };
};
const atDusk = (seed) => { // at work far off when it is getting late
  const p = new Play(seed).met(); const s = surveyFor(seed).places; const l = more(p, 8, G.stand(p.w, L, s.home), ['charismatic', 'adventurous']); p.watch().to(15); const spots = []; for (let k = 0; spots.length < 8 && k < 4000; k++) { const c = G.roll(seed, 'check/work', '', k) % N; if (open(p, c) && apart2(c, s.home) > 225 && reach(p.w, L, c, s.home) && sideOf(p.w, L, c) === sideOf(p.w, L, s.home)) spots.push(c); }
  l.forEach((i, k) => { p.put(move(i, spots[k]), ['hands', { do: 'plan', who: i, plan: { from: k % 2 ? 'work' : 'hands', why: { key: 'hands/gather' }, steps: [{ do: 'act', act: { kind: 'hands/forage', on: spots[k], need: 9000, own: 1 } }], gone: 0, start: spots[k] } }]); }); p.to(19);
  const far = l.filter((i) => !thingsOf(p.w, L).some((x) => lit(p.w, x) && apart2(x.at, p.at(i)) <= 100)); return far.length ? { bad: `${far.length} are far from any light: ${far.map((i) => p.p(i).plan?.why.key)}` } : {};
};
const wetHome = (seed, near) => { const p = new Play(seed, { trait: 'charismatic' }).met(); const s = surveyFor(seed).places; const [i] = more(p, 1, G.stand(p.w, L, s.home)); p.watch().to(20); if (!near) p.watch(false); const f = fires(p).filter((x) => lit(p.w, x)).sort((x, y) => x.at - y.at)[0]; if (!f) return { bad: 'no fire burns at 20' };
  const c = close(p, f.at, (x) => apart2(x, f.at) >= 400 && open(p, x) && !thingsOf(p.w, L).some((y) => fireBurns(p.w, y) && apart2(y.at, x) < 400)); if (c === null) return { bad: 'no such spot' }; p.put(move(i, c)); p.set(i, { wetTo: p.w.t + 1600, hand: null, health: 10 }); if (near) p.run(4 * HOUR); else { p.run(4 * HOUR + 599); } return 10 - p.p(i).health > 1 ? { bad: `${10 - p.p(i).health} health lost` } : { lost: 10 - p.p(i).health, dry: p.p(i).wetTo <= p.w.t }; };
const wetOut = (seed) => { const all = []; const p = new Play(seed, { trait: 'charismatic' }).alone(); cold(p.to(20)); const c = close(p, surveyFor(seed).places.home, (x) => apart2(x, surveyFor(seed).places.home) > 250 && apart2(x, surveyFor(seed).places.camp) > 250 && open(p, x)); p.put(move(p.a, c)); p.set(p.a, { health: 10 }); const from = shot(p.w); for (const off of [20, 200, 290, 310, 420, 580]) { p.w = shot(from); p.run(off); p.set(p.a, { wetTo: p.w.t + 1600 }).run(1800); all.push(10 - p.p(p.a).health); } return all.some((n) => n < 2 || n > 3) ? { bad: `lost ${all}` } : { all }; };

const town = (seed, near, peat) => { // one bed too few, three wood each evening, thirty nights. A far land lives an hour at a time, so what begins at 19 is seen there two hours on
  const p = new Play(seed).met(); more(p, 4, G.stand(p.w, L, surveyFor(seed).places.home)); if (near) p.watch(); const home = () => p.w.towns[p.p(p.a).town]; const fire = () => fires(p).filter((x) => apart2(x.at, home().at) <= 30).sort((x, y) => apart2(x.at, home().at) - apart2(y.at, home().at))[0]; let last = null; const sat = new Set();
  for (let d = 0; d < (near ? 5 : 30); d++) {
    p.to(18).run(599); const st = p.store(p.a); for (const id of Object.keys(p.w.things)) { const x = p.w.things[id]; if (x.holds) { delete x.holds.wood; delete x.holds.peat; } } for (const q of Object.values(p.w.people)) { delete q.load.wood; q.hunger = 0; q.ate = G.dayOf(p.w.t); } st.holds.wood = peat ? 0 : 3; if (peat) st.holds.peat = 1; const f = fire(); if (f) f.light.to = Math.min(f.light.to, p.w.t + 1);
    let who = null; for (let h = 0; h < 22; h++) { p.run(300); const q = Object.values(p.w.people).find((x) => x.plan?.slot?.startsWith('night/watch')); if (q) who ??= q.id; const x = fire(); if (h >= (near ? 1 : 4) && (!x || !lit(p.w, x))) return { bad: `night ${d}: out at ${G.hourOf(p.w.t)}, ${JSON.stringify(st.holds)}, ${who}` }; }
    if (peat) { if (who) return { bad: `night ${d}: ${who} sat up beside peat` }; } else { if (!who) return { bad: `night ${d}: nobody sat up` }; if (who === last) return { bad: `night ${d}: ${who} again` }; last = who; sat.add(who); } if ((st.holds.wood ?? 0) < 0) return { bad: 'more than there was' };
  }
  return { sat: sat.size };
};
const same = (seed) => { const live = (near) => { const p = new Play(seed).met(); if (near) p.watch(); p.run(6 * DAY - p.w.t); return Object.values(p.w.people).map((q) => `${q.id} ${q.health} ${q.down}`).join(); }; const [a, b] = [live(true), live(false)]; return a === b ? {} : { bad: `near ${a}, far ${b}` }; };
const oil = (seed) => { // a post by the buttons, with oil and with wood
  const p = new Play(seed).alone(); const s = surveyFor(seed).places; const c = close(p, s.home, (x) => apart2(x, s.home) > 100 && open(p, x)); p.put(move(p.a, c)); p.set(p.a, { load: { wood: 1, oil: 1 }, hand: null }); const o = p.offer('night/post'); if (o?.cost.oil !== 1) return { bad: 'no post with oil to set' }; p.press('night/post'); const x = thingsOf(p.w, L, 'night/post')[0]; if (!x || p.p(p.a).load.wood || p.p(p.a).load.oil) return { bad: 'not set, or not paid for' }; const until = p.w.t + 3 * DAY; p.set(p.a, { load: { wood: 2 } }); if (p.offers().some((q) => q.act.kind === 'night/post')) return { bad: 'a second one beside it' };
  p.to(20); const o2 = p.offer('night/out'); if (!o2) return { bad: 'it cannot be put out' }; const to = x.light.to; const w = shot(p.w); p.press(o2); if (lit(p.w, x)) return { bad: 'it burns on' }; p.set(p.a, { load: { wood: 1 }, hand: null }); if (!p.press('night/fill') || !lit(p.w, x) || x.n.oil) return { bad: 'wood does not light it again' }; const y = w.things[x.id]; return to < until - 2 || y.light.to < until - 2 ? { bad: `out after ${to - until + 3 * DAY}` } : {};
};
const buttons = (seed) => { // every button there is, and what each costs
  const p = new Play(seed).alone(); const s = surveyFor(seed).places; const c = close(p, s.home, (x) => apart2(x, s.home) > 250 && apart2(x, s.camp) > 250 && open(p, x)); if (p.offer('night/sticks')) return { bad: 'sticks by day' }; cold(p.to(20)); p.put(move(p.a, c)); const me = () => p.p(p.a); p.set(p.a, { hand: 'sack' }); load(p, p.a, { food: 3 });
  const o = p.offers()[0]; if (o.act.kind !== 'night/sticks' || !/lay/.test(o.say.key)) return { bad: `first is ${o.act.kind} ${o.say.key}` }; const t0 = p.w.t; p.press(o); if (me().hand !== 'torch' || G.loads(me().load) !== 2 || !thingsOf(p.w, L, 'hands/lying').length) return { bad: `the sack: ${me().hand}, ${JSON.stringify(me().load)}` }; const t = p.w.t; const took = t - t0;
  while (me().hand === 'torch' && p.w.t < t + 3000) p.run(1); const burnt = p.w.t - t; if (burnt < 1780 || burnt > 1840) return { bad: `sticks burn ${burnt}` }; if (!p.w.news.some((n) => n.say.key === 'night/burnt-out')) return { bad: 'nobody is told' };
  load(p, p.a, { wood: 1 }); p.press('night/torch'); if (me().hand !== 'torch' || me().load.wood) return { bad: 'a torch for nothing' }; if (!litAt(p.w, L, p.at(p.a))) return { bad: 'it gives no light' }; p.press('night/douse'); if (me().hand) return { bad: 'it burns on' }; load(p, p.a, { wood: 1 }); p.press('night/torch'); p.to(5).run(590); if (me().hand !== 'torch') return { bad: 'out before six' }; p.run(20); if (me().hand) return { bad: 'it burns by day' };
  load(p, p.a, { wood: 1 }).set(p.a, { plan: null }).run(1); p.press('night/torch'); const d = p.w.t; while (me().hand === 'torch' && p.w.t < d + 9000) p.run(1); if (Math.abs(p.w.t - d - 2400) > 40) return { bad: `by day it burns ${p.w.t - d}` };
  /* a fire from what lies near */ load(p, p.a, { wood: 1 }); p.press('hands/fire'); const f = fires(p).sort((x, y) => apart2(x.at, p.at(p.a)) - apart2(y.at, p.at(p.a)))[0]; p.run(1900); p.put(heap({ wood: 2 }, p.at(p.a))); const was = f.light.to; if (!p.press('night/feed') || f.light.to !== was + 2400) return { bad: `the fire: ${was} ${f.light.to} ${p.w.t}` }; p.run(2300); p.put(heap({ peat: 1 }, p.at(p.a))); const w2 = f.light.to; if (!p.press('night/feed', (x) => x.act.data === 1) || f.light.to !== w2 + 7200) return { bad: 'peat' };
  return p.sums().length ? { bad: `loads lost: ${p.sums()}` } : { took };
};
const camper = (seed) => { // asleep by a fire of their own, with wood beside it, nobody else about
  const p = new Play(seed).alone(); const s = surveyFor(seed).places; const c = close(p, s.home, (x) => apart2(x, s.home) > 250 && apart2(x, s.camp) > 250 && open(p, x)); p.to(19); p.put(move(p.a, c)); p.set(p.a, { load: { wood: 1 }, hand: null }); p.press('hands/fire'); p.put(heap({ wood: 4 }, p.at(p.a))); const o = p.offer('hands/rest'); p.give(o.give.k, o.give.d); p.to(5).run(590); const f = fires(p).sort((x, y) => apart2(x.at, c) - apart2(y.at, c))[0]; const h = thingsOf(p.w, L, 'hands/heap').find((x) => apart2(x.at, c) <= 9); return !lit(p.w, f) ? { bad: 'it went out' } : 4 - (h?.holds.wood ?? 0) > 2 ? { bad: `${4 - h.holds.wood} wood` } : {}; };
const closed = (seed) => { const p = new Play(seed, { trait: 'charismatic' }).alone(); cold(p.to(19)); const c = close(p, surveyFor(seed).places.home, (x) => apart2(x, surveyFor(seed).places.home) > 250 && open(p, x)); p.put(move(p.a, c)); for (const i of [p.a, p.b]) p.set(i, { wetTo: p.w.t + 1e6, health: 10 }); p.away(30); const l = [p.a, p.b].map((i) => p.p(i).health); return l.some((h) => h < 10) ? { bad: `health ${l}` } : {}; };
const replay = (seed) => { const p = new Play(seed).met(); more(p, 6, p.at(p.a), G.TRAITS); const from = shot(p.w); const go = (cut) => { let w = structuredClone(from); const bag = { parts: G.parts, refused: [], flow: {} }; for (let t = w.t; t < from.t + 1.5 * DAY; t += 2700) { G.live(w, [], t + 2700, G.parts, bag); if (cut) { G.forget(w); w = JSON.parse(JSON.stringify(w)); } } return [G.checksum(w), bag]; }; const [[a, b], [c]] = [go(false), go(true)]; const no = b.refused.filter((r) => r.part === 'night'); return a !== c ? { bad: 'a copy in the middle goes on differently' } : no.length ? { bad: `refused: ${no[0].e.do} ${no[0].why}` } : {}; };

const top = (l, k) => Math.max(...l.map((x) => x[k] ?? 0)); const total = (l, k) => l.reduce((n, x) => n + (x[k] ?? 0), 0);
await rows(import.meta.url, [
  ['careful with light, a biter on the far bank, six days', 100, careful, (l) => `Bitten ${total(l, 'bites')} times in all, ${total(l, 'torches')} lights tied, ${Math.round(total(l, 'far') / HOUR)} hours in the dark on the far bank by torch, the lowest health at the end ${Math.min(...l.map((x) => x.health ?? 0))}.`],
  ['two people nobody touches, the same', 100, nobody, (l) => `Bitten ${total(l, 'bites')} times in all.`],
  ['a squad of forty in the dark, nobody steers', 10, (s) => forty(s, false), (l) => `One light all night, ${middle(l.map((x) => x.steps ?? 0))} cells walked.`],
  ['a squad of forty in the dark, the leader steered', 10, (s) => forty(s, true), (l) => `One light all night, ${middle(l.map((x) => x.steps ?? 0))} cells walked.`],
  ['a squad called up at 22', 10, calledUp, (l) => `A light after ${middle(l.map((x) => x.n ?? 0))} ticks, ${top(l, 'n')} at worst.`],
  ['ten with a torch each become a squad', 10, mixed, () => 'One goes on burning.'],
  ['four on one cell tie torches at once', 20, together, (l) => `All after ${middle(l.map((x) => x.one ?? 0))} ticks, as one alone.`],
  ['set down at 21 at ten far places', 100, setDown, (l) => `Lit by a thing after ${middle(l.map((x) => x.worst ?? 0))} ticks for the last of ten, ${top(l, 'worst')} at worst.`],
  ['work far off as it gets dark', 50, atDusk, () => 'All within 10 cells of a light at 19.'],
  ['wet at 20, a fire 20 cells off, near', 100, (s) => wetHome(s, true), (l) => `Lost ${total(l, 'lost')} health in all.`],
  ['wet at 20, a fire 20 cells off, far', 100, (s) => wetHome(s, false), (l) => `Lost ${total(l, 'lost')} health in all.`],
  ['wet all night with no fire', 20, wetOut, (l) => `${Math.min(...l.flatMap((x) => x.all ?? []))} to ${Math.max(...l.flatMap((x) => x.all ?? []))} health.`],
  ['a bed too few and 3 wood, 30 nights, far', 5, (s) => town(s, false, false), (l) => `${middle(l.map((x) => x.sat ?? 0))} people took turns.`],
  ['a bed too few and 3 wood, 5 nights, near', 5, (s) => town(s, true, false), (l) => `${middle(l.map((x) => x.sat ?? 0))} people took turns.`],
  ['the same with 1 peat, far', 5, (s) => town(s, false, true), () => 'Nobody sat up.'], ['the same with 1 peat, near', 5, (s) => town(s, true, true), () => 'Nobody sat up.'],
  ['six days near and far', 20, same, () => 'The same people and health.'],
  ['a post with oil', 20, oil, () => 'Three nights and three days, out and lit again with wood.'],
  ['every button and its price', 20, buttons, (l) => `Sticks take ${middle(l.map((x) => x.took ?? 0))} ticks in the dark.`],
  ['asleep by a fire of their own', 20, camper, () => 'It burns until six.'],
  ['wet, and the game is closed', 10, closed, () => 'No health lost, by this part\'s own choice.'],
  ['the same log again, paths forgotten, a copy in the middle', 10, replay, () => 'Same, and nothing refused.'],
]);

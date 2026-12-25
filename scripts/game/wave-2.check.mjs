// What no part could try alone: work, trades, traits, squads, wolves, the boar and homes in one valley.
// `node scripts/game/wave-2.check.mjs [part of a row's name]`, after a build. Each row says what would have to go wrong for it to fail.
import { DAY, G, HOUR, L, Play as Plain, WIDE, heap, middle, rows, surveyFor } from './play.mjs';
import { Settled as Play, T } from './settled.mjs';

const { apart2, isDark, openAt, reach, sideOf, thingsOf } = G; const { TRAITS, JOBS } = G; const J = G.offers.jobs;
const places = (p) => surveyFor(p.w.seed).places; const ground = (p, c) => G.gridOf(p.w, L).ground[c]; const move = (p, id, at) => p.put(['life', { do: 'move', who: id, land: L, at }]);
/** `n` more people in the town, each trait in its turn. */
const more = (p, n, at = p.store().at, set = {}) => Array.from({ length: n }, (_, i) => { const id = `p${p.w.next}`; p.put(['life', { do: 'join', name: `Reed ${i}`, born: -400, look: i, trait: TRAITS[i % 3], land: L, at, town: T }]); p.set(id, set); return id; });
const plan = (who, steps) => ['hands', { do: 'plan', who, plan: { from: 'hands', why: { key: 'hands/idle' }, steps, gone: 0, start: 0 } }];
const good = (q) => JOBS.some((j) => (q.practice[j] ?? 0) >= 48); const lost = (p) => p.sums().map((k) => `${k} does not add up`)[0];
/** Somebody who leads, steered, and the others with them, all at one spot at `hour`. */
function squad(seed, n, at, hour) {
  const p = new Play(seed).met(); const c = at(p); if (c === null) return { bad: 'no such spot' }; const l = [p.b, ...more(p, n - 2)]; p.to(hour); p.set(p.a, { trait: 'charismatic', aim: 'leader', practice: { ...p.p(p.a).practice, leader: 170 } }).run(1); p.be(p.a); for (const i of [p.a, ...l]) { move(p, i, c); p.set(i, { load: {}, hand: null, back: null, health: 10, hunger: 0, ate: 1e6, worn: false, plan: null }); }
  p.give('lead/come', { who: p.b }).run(1); if (n > 2) p.give('lead/raise', { leader: p.a, n: n - 2 }).run(1); const q = p.w.squads[p.p(p.a).squad]; return q?.who.length === n ? Object.assign(p, { l, q: q.id, c }) : { bad: `${q?.who.length ?? 0} of ${n} came` };
}
const of = (p) => p.w.squads[p.q];
/** Whoever leads is steered no more, somebody at home is: from here on the squad has its order and nobody beside it. */
const leave = (p) => { const [i] = more(p, 1, p.store().at, { ate: 1e6 }); p.be(i).run(1); p.out = i; return p; };

/* ---- a town that shares out its work by itself ---- */
/** Nothing in their arms any more, and it is counted as gone. */
const empty = (p, i) => { for (const k in { ...p.p(i).load }) p.put(['hands', { do: 'goods', at: i, what: k, n: -p.p(i).load[k] }]); };
const alone = (n) => (seed) => {
  const p = new Play(seed).met(); more(p, n - 2); if (n > 3) p.put(['homes', { do: 'thing', kind: 'homes/house', land: L, at: p.store().at, more: { town: T, beds: n, n: {} } }]); /* a house is begun only by whoever is steered */ if (n > 2) p.put(['life', { do: 'goods', at: p.store().id, what: 'food', n: 2 * n }]); const out = {};
  for (let d = 1; d <= 64; d++) {
    for (let h = 0; h < 4; h++) { p.run(6 * HOUR); const q = G.peopleOf(p.w).find((x) => x.hunger > 1); if (q) return { bad: `${q.id} is hungry past 1 on day ${d}` }; }
    if (d !== 30 && d !== 64) continue; const l = G.peopleOf(p.w); if (l.length < n) return { bad: `${l.length} of ${n} on day ${d}` }; const beds = G.offers.homes.beds(p.w, T); if (beds < l.length) return { bad: `${beds} beds for ${l.length} on day ${d}` };
    if (!l.some(good)) return { bad: `nobody is good at a trade on day ${d}` }; const s = lost(p) ?? (p.bag.refused.length ? `refused: ${JSON.stringify(p.bag.refused[0]).slice(0, 160)}` : null); if (s) return { bad: `${s} on day ${d}` }; out[d] = l.filter(good).length;
  }
  return out;
};

/* ---- how fast traits grow ---- */
/** Thirty who just live, and three more who each day do what their trait is about, for as many hours as it asks. */
const grows = (seed) => {
  const p = new Play(seed).met(); more(p, 28); p.set(p.a, { trait: 'adventurous' }); p.set(p.b, { trait: 'charismatic' }); p.put(['life', { do: 'goods', at: p.store().id, what: 'food', n: 90 }], ['life', { do: 'goods', at: p.store().id, what: 'wood', n: 30 }]); const S = p.store().at; const lives = G.peopleOf(p.w).map((q) => q.id); const go = more(p, 3); const day = {};
  const far = p.near(S, (c) => apart2(c, S) > 400 && openAt(p.w, L, c) === 100); const home = p.near(S, (c) => apart2(c, S) > 9 && openAt(p.w, L, c) === 100); if (far === null) return { bad: 'nowhere is far' }; const at = { adventurous: far, hardy: home, charismatic: home };
  for (let d = 1; d <= 64; d++) {
    if (Object.keys(day).length < 3) { p.to(8); for (const i of go) { const c = at[p.p(i).trait]; move(p, i, c); p.set(i, { worn: false, hunger: 0 }); p.put(plan(i, [{ do: 'act', act: { kind: 'hands/none', on: c, need: 5.5 * HOUR, own: 1 } }])); } }
    p.to(7); for (const i of go) if (p.p(i).traitPoints >= 24) day[p.p(i).trait] ??= d;
  }
  const grown = Object.fromEntries(TRAITS.map((t) => { const l = lives.map((i) => p.p(i)).filter((q) => q?.trait === t); return [t, [l.filter((q) => q.traitPoints >= 24).length, l.length]]; })); const late = TRAITS.filter((t) => !(day[t] <= 27)); return late.length ? { bad: `not at level 5 by day 27: ${late.map((t) => `${t} ${day[t] ?? 'never'}`)}`, grown } : { grown, day: Math.max(...Object.values(day)) };
};
/** Over all valleys: of each trait some and not nearly all, and of everybody about half. */
const pace = (l) => {
  const part = (ts) => { const s = l.flatMap((x) => ts.map((t) => x.grown?.[t] ?? [0, 0])); return (100 * s.reduce((n, x) => n + x[0], 0)) / Math.max(1, s.reduce((n, x) => n + x[1], 0)); }; const each = TRAITS.map((t) => part([t])); const all = part(TRAITS);
  const off = each.some((k) => k < 12 || k > 70) || all < 25 || all > 60; if (off) process.exitCode = 1; return `${off ? 'OVER A LIMIT: ' : ''}At level 5 by just living, in 100: ${TRAITS.map((t, i) => `${t} ${each[i].toFixed(0)}`).join(', ')}, all ${all.toFixed(0)}; whoever goes for it on day ${Math.max(...l.map((x) => x.day ?? 99))} at the latest.`;
};

/* ---- over the river at dusk ---- */
const trunk = (p) => { const at = places(p).narrows; const cells = [...G.unrun(surveyFor(p.w.seed).ground)].flatMap((x, c) => (x === '=' ? [c] : [])); p.put(['river', { do: 'thing', kind: 'river/trunk', land: L, at, more: { n: { from: at, made: p.w.t }, way: { cells, pace: 80, cart: 0, beast: 1 } } }]); };
const dusk = (seed) => {
  const out = {}; if (places({ w: { seed } }).narrows === undefined) return { none: 1 };
  for (const light of [true, false]) {
    const p = squad(seed, 3, (q) => G.stand(q.w, L, places(q).home), 17); if (p.bad) return p; trunk(p); const to = p.near(places(p).den, (c) => sideOf(p.w, L, c) === 'f' && ground(p, c) === '.' && openAt(p.w, L, c) === 100 && apart2(c, places(p).den) > 25); if (to === null) return { none: 1 };
    p.give('world/go', to).run(1); let bites = 0; let low = 10;
    while (p.w.t % DAY < 16 * HOUR) { /* until 23 */ const night = isDark(p.w.t); p.run(20); for (const i of p.w.squads[p.q]?.who ?? []) { const q = p.p(i); low = Math.min(low, q.health); if (q.health < 10) { bites++; p.set(i, { health: 10 }); } if (!night) continue; if (!light && q.hand === 'torch') p.set(i, { hand: null }); } if (night && light && p.p(p.a).hand !== 'torch') { const o = p.offer('night/sticks'); if (o && !p.me.plan) p.give('world/act', o.act); } if (light && !p.me?.plan && isDark(p.w.t)) p.give('world/go', p.w.t % 400 < 200 ? to : G.stand(p.w, L, places(p).den)); }
    const q = of(p); if (q?.who.length !== 3) return { bad: `${light ? 'with' : 'without'} a light ${q?.who.length ?? 0} of 3 are still a squad` }; const strays = q.who.filter((i) => sideOf(p.w, L, p.at(i)) !== 'f'); if (strays.length) return { bad: `${light ? 'with' : 'without'} a light ${strays.length} are not over the river` }; if (light && bites) return { bad: `bitten ${bites} times with a light` }; out[light ? 'lit' : 'dark'] = bites;
  }
  return out;
};
const bitten = (l) => { const x = l.filter((q) => !q.none); const n = x.filter((q) => q.dark).length; const off = n < x.length * 0.6; if (off) process.exitCode = 1; return `${off ? 'OVER A LIMIT: ' : ''}With a light nobody, without one somebody in ${n} of ${x.length}.`; };

/* ---- berries by the boar ---- */
const picks = (seed) => {
  const T0 = places({ w: { seed } }).thicket; if (T0 === undefined) return { none: 1 }; const minds = (p, c) => G.offers.boar.minds(p.w, L, c); const bush = (p, c) => ground(p, c) === 'w' && openAt(p.w, L, c); let edge = null;
  const p = squad(seed, 5, (q) => { q.watch(); edge = q.near(T0, (c) => bush(q, c) && !minds(q, c)); return edge; }, 9); if (p.bad) return p; const all = [p.a, ...p.l]; const health = () => all.reduce((n, i) => n + (p.p(i)?.health ?? 0), 0); const had = () => all.reduce((n, i) => n + (p.p(i).load.food ?? 0), 0) + Object.values(p.w.things).reduce((n, x) => n + (x.holds?.food ?? 0), 0); const was = had(); const from = health();
  /* by an order, for three hours: they pick, and not where a charge is what it costs */
  p.give('lead/order', { squad: p.q, do: 'forage', at: edge, night: 0 }).run(1); leave(p); let on = 0; for (let t = 0; t < 3 * HOUR; t += 20) { p.run(20); for (const i of all) { const a = p.p(i).plan?.steps[0]; if (!p.p(i).by && a?.do === 'act' && a.act.kind === 'hands/forage' && minds(p, p.at(i))) on++; } } if (on) return { bad: `sent to pick on his ground, ${on} times` }; if (health() < from) return { bad: `${from - health()} health lost with nothing said of it` }; if (had() <= was) return { bad: 'the squad is stuck: nothing picked' }; const got = had() - was;
  /* by the button, on his ground: the price stands on it, and no more than that is taken */
  const his = p.near(T0, (c) => bush(p, c) && minds(p, c) && G.offers.boar.price(p.w, p.a, c, 1800) > 0); if (his === null) return { got, none: 1 }; p.give('lead/order', { squad: p.q, do: 'hold', at: edge, night: 0 }).run(1); p.be(p.a); move(p, p.a, his); p.set(p.a, { load: {}, health: 10, plan: null }); p.run(1); const o = p.offers().find((x) => x.act.kind === 'hands/forage' && !x.whyNot); if (!o) return { bad: 'no berries offered on his ground' };
  const n = o.say.with?.n; if (o.say.key !== 'hands/forage-his' || !(n > 0)) return { bad: `the button does not say what a charge costs: ${JSON.stringify(o.say)}` }; const news = p.w.news.length; void news; p.give('world/act', o.act); for (let t = 0; t < 2400 && p.p(p.a).health === 10; t += 5) p.run(5); const took = 10 - p.p(p.a).health; return took > n ? { bad: `${took} health lost and ${n} was said` } : { got, took, n };
};

/* ---- a long house whose builder dies ---- */
const longHouse = (seed) => {
  const p = new Play(seed).met(); const S = p.store().at; const [m, b, c] = more(p, 3); p.set(m, { aim: 'builder', practice: { builder: 480 } }).run(1); p.to(8); const kind = 'jobs/longhouse'; const wood = () => Object.values(p.w.things).reduce((n, x) => n + (x.holds?.wood ?? 0), 0) + Object.values(p.w.people).reduce((n, q) => n + (q.load.wood ?? 0), 0);
  const pile2 = (at) => heap({ wood: 28 }, at - 2 * WIDE, { town: T }); const spots = Array.from({ length: WIDE * G.HIGH }, (_, i) => i).filter((i) => apart2(i, S) > 36 && apart2(i, S) < 900 && ground(p, i) === '.' && openAt(p.w, L, i) && sideOf(p.w, L, i) === sideOf(p.w, L, S) && reach(p.w, L, i, S)).sort((x, y) => apart2(x, S) - apart2(y, S));
  let act = null; for (const at of spots) { if (act) break; const id = `x${p.w.next}`; p.put(pile2(at)); move(p, m, at); p.be(m); empty(p, m); p.set(m, { health: 10, hunger: 0, plan: null }); const o = p.offer(kind); if (o && p.here(kind)) act = { o, at, heap: id }; else p.put(['hands', { do: 'gone', id }]); } if (!act) return { none: 1 };
  const { at, heap: pile } = act; const stands = () => p.offers().find((x) => x.act.kind === kind && !x.make); /* the one that is begun, and not a new one */ p.send(act.o).run(2 * HOUR); const key = Object.keys(p.w.done).find((k) => k.includes(kind)); if (!key) return { bad: 'not begun' }; p.put(['life', { do: 'die', who: m, how: { key: 'life/starved' } }]); const half = p.w.done[key]; const on = Number(key.split('|').at(-1)); p.be(b).run(1); if (p.p(m)) return { bad: 'still there' };
  move(p, b, at); p.set(b, { health: 10, hunger: 0, plan: null }); p.run(1); const no = stands(); if (no?.whyNot?.key !== 'jobs/best-builder') return { bad: `a beginner is not told who can: ${JSON.stringify(no?.whyNot ?? null)}` }; if (p.w.done[key] !== half) return { bad: 'what was done is gone' };
  p.run(3 * DAY); if (p.w.done[key] !== half) return { bad: `${half} and three days on ${p.w.done[key]}` }; /* another becomes a master, and ends it: the wood is gone once and no more */ p.set(c, { aim: 'builder', practice: { builder: 480 } }).run(1); p.to(8); p.be(c); move(p, c, at); empty(p, c); p.set(c, { health: 10, hunger: 0, plan: null }); if (!p.w.things[pile]?.holds?.wood || p.w.things[pile].holds.wood < 28) p.put(pile2(at)); p.run(1);
  const o = stands(); if (!o || o.whyNot) return { bad: `not offered to the next master: ${JSON.stringify(o?.whyNot ?? null)}` }; if (o.act.on !== on) return { bad: 'offered somewhere else' }; const from = p.w.t; p.give('world/act', o.act); for (let k = 0; k < 40 && !thingsOf(p.w, L, kind).length; k++) { p.run(HOUR); if (!p.me?.plan && !thingsOf(p.w, L, kind).length) { move(p, c, at); p.set(c, { health: 10, hunger: 0, worn: false, down: null }); const why = stands()?.whyNot?.key; if (why === 'hands/needs') /* the town has carried the wood home meanwhile, and the button says so: it is brought again */ p.put(pile2(at)).run(1); else if (why) return { bad: `it cannot be ended: ${why}` }; const again = stands(); if (again && !again.whyNot) p.give('world/act', again.act); } } const x = thingsOf(p.w, L, kind)[0]; if (!x || x.beds !== 8) return { bad: 'never up' };
  const s = lost(p); void wood; return s ? { bad: s } : { hours: (p.w.t - from) / HOUR };
};

/* ---- asked to take up a trade, in a squad ---- */
const asked = (seed) => {
  const p = squad(seed, 4, (q) => G.stand(q.w, L, places(q).home), 8); if (p.bad) return p; const who = p.l[1]; const job = ['fisher', 'hunter'][seed % 2]; p.give('jobs/aim', { who, job }).run(1); if (p.p(who).aim !== job) return { bad: 'not asked' };
  const to = p.near(places(p).home, (c) => ground(p, c) === 'w' && openAt(p.w, L, c) && !G.offers.boar.minds(p.w, L, c)); p.give('lead/order', { squad: p.q, do: 'forage', at: to, night: 0 }).run(1); leave(p); let told = 0; for (let t = 0; t < 2 * HOUR; t += 20) { p.run(20); const q = p.p(who); if (q.plan && !['lead', 'hands', 'night', 'life'].includes(q.plan.from)) return { bad: `${q.plan.from} sends them off out of the squad` }; if (q.plan?.steps.some((s) => s.do === 'act' && s.act.kind === 'hands/forage')) told++; } if (!told) return { bad: 'they do not do as they are told' }; if (p.p(who).squad !== p.q) return { bad: 'out of the squad' };
  p.give('lead/part', { who }).run(1); if (p.p(who).squad) return { bad: 'still in it' }; for (const q of G.steered(p.w)) q.by = null; p.w = G.worldFrom(G.worldText(p.w)); p.set(who, { ate: G.dayOf(p.w.t) }); if (J.jobOf(p.w, who) !== job) return { bad: `they are a ${J.jobOf(p.w, who)}` }; const was = p.p(who).practice[job] ?? 0; for (let d = 1; d <= 6; d++) { p.run(DAY); if ((p.p(who)?.practice[job] ?? 0) > was) return { d }; } return { bad: `six days and nothing done as a ${job}` };
};

/* ---- saved, closed for ten days, opened ---- */
const closed = (seed) => {
  const p = squad(seed, 5, (q) => G.stand(q.w, L, places(q).home), 9); if (p.bad) return p; more(p, 5); p.put(['life', { do: 'goods', at: p.store().id, what: 'food', n: 60 }], ['life', { do: 'goods', at: p.store().id, what: 'wood', n: 20 }]); for (const q of G.peopleOf(p.w)) p.set(q.id, { ate: G.dayOf(p.w.t) });
  const kind = ['go', 'fell', 'hold', 'forage'][seed % 4]; const c = p.near(places(p).home, (i) => openAt(p.w, L, i) === 100 && apart2(i, places(p).home) > 64 && (kind !== 'forage' || ground(p, i) === 'w')); p.give('lead/order', { squad: p.q, do: kind, at: c, night: 0 }).run(1); leave(p); p.give('jobs/aim', { who: G.peopleOf(p.w).at(-1).id, job: 'fisher' }).run(1); p.run((kind === 'fell' ? 0.5 : 1 + (seed % 3)) * HOUR + seed * 13); const n = G.peopleOf(p.w).length; const text = G.worldText(p.w); const before = p.w.slices.lead?.stands[p.a]?.do; if (before !== kind) return { bad: `the order is ${before} and not ${kind}` };
  const live = (w) => { G.live(w, [{ t: w.t, by: 'u0', k: 'world/away', d: 240 }], w.t + 1, G.parts, { parts: G.parts, refused: [], flow: {} }); return w; }; const here = live(p.w); const w = live(G.worldFrom(text)); if (G.worldText(here) !== G.worldText(w)) return { bad: 'opened, it is another world than without the save' };
  const dead = n - G.peopleOf(w).length; if (dead > 0) return { bad: `${dead} are gone: ${JSON.stringify(w.dead.at(-1)?.how)}` }; /* once more a day at a time, because a line is kept for eight days */ const said = new Set(); const slow = G.worldFrom(text); const bag = { parts: G.parts, refused: [], flow: {} }; G.awayBegin(slow, bag); for (let d = 0; d < 10; d++) { G.awayOn(slow, 24, bag); for (const x of slow.news) if (x.say.key === 'lead/finished' || x.say.key === 'lead/came-home') said.add(x.say.key); } G.awayEnd(slow);
  const st = w.slices.lead?.stands[p.a]; if (st?.do !== kind && !said.size) return { bad: `the ${kind} is ${st?.do ?? 'gone'} and nobody is told` }; return { kept: st?.do === kind ? 1 : 0 };
};

await rows(import.meta.url, [
  ['two by themselves, 30 and 64 days', 6, alone(2), (l) => `Never hungry past 1, all in beds, every load accounted for; ${middle(l.map((x) => x[64] ?? 0))} good at a trade in the end.`],
  ['four by themselves, 30 and 64 days', 6, alone(4), (l) => `The same; ${middle(l.map((x) => x[64] ?? 0))} good at a trade.`],
  ['twelve by themselves, 30 and 64 days', 6, alone(12), (l) => `The same; ${middle(l.map((x) => x[64] ?? 0))} good at a trade.`],
  ['how fast traits grow with real work', 6, grows, pace],
  ['a squad led over the river at dusk', 10, dusk, bitten],
  ['berries by the boar, by an order and by the button', 10, picks, (l) => `${middle(l.map((x) => x.got ?? 0))} loads picked and nobody hurt; by the button up to ${Math.max(...l.map((x) => x.took ?? 0))} health of the ${Math.max(...l.map((x) => x.n ?? 0))} it says.`],
  ['the master dies in the middle of a long house', 6, longHouse, (l) => `Told that it takes a master, and the next one ends it where it was; in ${l.filter((x) => x.none).length} there is no ground for one.`],
  ['asked to take up a trade while in a squad', 8, asked, (l) => `They do as they are told, and work at it by day ${Math.max(...l.map((x) => x.d ?? 0))} once they are out.`],
  ['saved, closed ten days, opened', 12, closed, (l) => `The same world as without the save, nobody gone; the order still stands in ${l.filter((x) => x.kept).length}, in the others its end is told.`],
]);

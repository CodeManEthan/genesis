// The three traits by their own rules: how they grow and shrink, what they do for others and what they cost.
//   node scripts/game/traits.check.mjs             every row
//   node scripts/game/traits.check.mjs "beside"    the rows with this in their name
//   node scripts/game/traits.check.mjs touch 1 30 [--pictures <folder>]     on the page, by one thumb; `keys 1 3` by the keys
import { readFileSync } from 'node:fs';
import { DAY, G, HOUR, L, middle, rows } from './play.mjs';
import { Settled as Play } from './settled.mjs';
import { find, meant } from './press.mjs';

const TRAITS = G.TRAITS; const part = G.PARTS.traits.part; const lvl = (p) => (p >= 60 ? 3 : p >= 24 ? 2 : 1);
/** The part's rows, as they stand in the slice: hours, hours after dark, lift, portions left over, the level that has been said. */
const rowsIn = (w) => Object.fromEntries(Object.values(w.slices.traits?.lands ?? {}).flatMap((t) => t.split(',').map((r) => { const [id, hours, dusk, lift, over, told] = r.split(' ').map(Number); return [`p${id}`, { hours, dusk, lift, over, told }]; })));
const giveRow = (w, id, { hours = 0, dusk = 0, told = 1 }) => { w.slices.traits = { lands: { [L]: `${id.slice(1)} ${hours} ${dusk} 100 0 ${told}` }, gone: {} }; };
const range = (l) => `${Math.min(...l)} to ${Math.max(...l)}`; const pct = (l) => `${Math.min(...l).toFixed(0)} to ${Math.max(...l).toFixed(0)}, ${middle(l).toFixed(0)} in the middle`;
/** `n` more people in the town, with these traits in turn. */
const more = (p, n, traits = TRAITS) => { const from = p.w.next; for (let i = 0; i < n; i++) p.put(['life', { do: 'join', name: `Reed ${i}`, born: -400, look: i, trait: traits[i % traits.length], land: L, at: p.store().at, town: p.p(p.a).town }]); return Array.from({ length: n }, (_, i) => `p${from + i}`); };
const stockUp = (p, holds) => { p.store().room = 1e6; /* or a full store is what the row is about */ for (const [what, n] of Object.entries(holds)) p.put(['life', { do: 'goods', at: p.store().id, what, n }]); };

/** The parts as they are, and `sum`: how much of what `work` gave them each has done, in ticks of an ordinary pair of hands. */
const counted = (sum, list = G.parts) => list.map((q) => (q.done ? { ...q, done: (w, p, act) => { if (p.plan?.from === 'work') sum[p.id] = (sum[p.id] ?? 0) + act.need; return q.done(w, p, act); } } : q));
const ENDLESS = { wood: 300, meat: 300, hide: 300, oil: 300 };
/** A town of `n` with enough to eat, lived with nobody looking, an hour at a time. `keeps`: what is asked of them over what a town asks for by itself. */
function town(seed, n, traits, days, { points = 0, watch, keeps = {} } = {}) {
  const p = new Play(seed).met(); const ids = [p.a, p.b, ...more(p, n - 2)]; ids.forEach((i, k) => p.set(i, { trait: traits[k % traits.length], traitPoints: points })); const home = p.p(p.a).town;
  const store = p.store(); p.put(['homes', { do: 'thing', kind: 'homes/house', land: L, at: store.at, more: { town: home, beds: n, n: {} } }]); stockUp(p, { food: 9000 }); for (const [what, k] of Object.entries(keeps)) p.give('work/keep', { town: home, what, n: k }).run(1);
  const sum = {}; const parts = counted(sum); const bag = { parts, refused: [], flow: {} }; const w = p.w; G.awayBegin(w, bag);
  for (let h = 0; h < days * 24; h++) { G.awayOn(w, 1, bag); watch?.(w, h); } G.awayEnd(w); return { p, w, ids, sum, bag };
}

/* ---- the rows ---- */
const POINTS = 200;
const points = (seed) => {
  const was = {}; const trait = {}; let changes = 0; let bad = null; let most = 0;
  const r = town(seed, 8, TRAITS, POINTS, { points: (seed * 7) % 100, watch: (w) => {
    if (bad) return; for (const q of G.peopleOf(w)) {
      const n = q.traitPoints; if (!Number.isInteger(n) || n < 0 || n > 100) bad = `${q.id} at ${n}`; if ((trait[q.id] ??= q.trait) !== q.trait) bad = `${q.id} is ${q.trait} and was ${trait[q.id]}`; const had = was[q.id] ?? (w.slices.family?.of[q.id] ? 0 : (seed * 7) % 100); /* whoever is born here begins with none */ was[q.id] = n; most = Math.max(most, n);
      if (n !== had) { changes++; if (G.hourOf(w.begun) !== 6) bad = `points changed at ${G.hourOf(w.begun)}`; if (n - had > 3 || n < had - 1) bad = `${had} to ${n} in a day`; }
    }
  } });
  const no = r.bag.refused.filter((x) => x.part === 'traits'); return bad ? { bad } : no.length ? { bad: `refused: ${no[0].e.do}, ${no[0].why}` } : { changes, most };
};
/** The same people, watched all the time and never. */
const both = (seed) => {
  const live = (near) => { const p = new Play(seed).met(); more(p, 28); p.put(['homes', { do: 'thing', kind: 'homes/house', land: L, at: p.store().at, more: { town: p.p(p.a).town, beds: 30, n: {} } }]); stockUp(p, { food: 400, wood: 20 }); for (const q of G.peopleOf(p.w)) p.set(q.id, { belt: ['axe', 'spear'] }); /* tools for all, or most of them wait for one */ for (const what of ['wood', 'stone', 'withies', 'meat', 'hide', 'oil']) p.give('work/keep', { town: p.p(p.a).town, what, n: 2000 }).run(1); /* nobody builds unasked now: without so much to bring most of them sit by the fire */ p.watch(near).run(10 * DAY); return Object.fromEntries(TRAITS.map((t) => { const l = G.peopleOf(p.w).filter((q) => q.trait === t).map((q) => q.traitPoints); return [t, l.reduce((x, y) => x + y, 0) / l.length]; })); }; /* who gets which piece of work hangs on who is home first, so it is each trait that is compared and not each person */
  const a = live(true), b = live(false); const off = Math.max(...Object.keys(a).map((i) => Math.abs(a[i] - (b[i] ?? 0)))); const most = Math.max(...Object.values(a)); return off > 4 ? { bad: `${off} points apart`, off, most } : most < 3 ? { bad: `nobody grew: ${most}` } : { off, most };
};
const total = (r) => Object.values(r.sum).reduce((a, b) => a + b, 0);
const one = (seed) => {
  /* the mixed town three times, each trait once in each third of the people: who comes first has the pick of the trades */ const days = 64; const turned = [0, 1, 2].map((r) => { const l = TRAITS.map((_, k) => TRAITS[(k + r) % 3]); return { l, ...town(seed, 30, l, days, { keeps: ENDLESS }) }; }); const all = turned.reduce((n, r) => n + total(r), 0) / 3; const out = { grown: {} }; if (!all) return { bad: 'nobody worked' };
  for (const t of TRAITS) {
    const n = (100 * total(town(seed, 30, [t], days, { keeps: ENDLESS }))) / all; const own = turned.flatMap((r) => r.ids.filter((_, i) => r.l[i % 3] === t).map((i) => ({ did: r.sum[i] ?? 0, points: r.w.people[i].traitPoints }))); const in1 = (100 * own.reduce((a, q) => a + q.did, 0)) / all; out[t] = n; out[`${t} in`] = in1; out.grown[t] = (100 * own.filter((q) => q.points >= 24).length) / own.length;
    if (n > 110 || n < 90) out.bad = `a town of the ${t} does ${n.toFixed(0)}`; if (in1 > 125 || in1 < 75) out.bad = `the ${t} do ${in1.toFixed(0)} of the mean`;
  }
  return out;
};
const home = (seed) => { const r = town(seed, 3, ['adventurous'], 60, { points: 60 }); const l = r.ids.map((i) => r.w.people[i].traitPoints); return Math.max(...l) >= 24 ? { bad: `at ${l} points` } : { l: Math.max(...l) }; };
/** Steered all day, from 7 to 19: to a place not far off and back again. */
const byHand = (seed) => {
  const p = new Play(seed, { trait: 'hardy' }).met(); stockUp(p, { food: 900 }); p.be(p.a); const at = p.store().at; const c = p.near(at, (i) => G.apart2(i, at) > 100 && G.openAt(p.w, L, i)); let two = 0, three = 0;
  for (let d = 1; d <= 62 && !three; d++) {
    while (G.hourOf(p.w.t) >= 7 && G.hourOf(p.w.t) < 19) { p.go(c); p.go(at); } p.set(p.a, { health: 10, worn: false }); p.to(7); const n = p.p(p.a).traitPoints; if (n >= 24) two ||= d; if (n >= 60) three ||= d;
  }
  return !two || two > 26 ? { bad: `level 2 on day ${two}` } : three && three < 36 ? { bad: `level 3 on day ${three}` } : { two, three };
};
/** And with work past dusk once that is open to them. */
const byWork = (seed) => { let two = 0, three = 0; town(seed, 3, ['hardy'], 62, { keeps: ENDLESS, watch: (w, h) => { const n = Math.min(...G.peopleOf(w).filter((q) => !w.slices.family?.of[q.id]).map((q) => q.traitPoints)); /* not those born since */ const d = Math.ceil((h + 1) / 24); if (n >= 24) two ||= d; if (n >= 60) three ||= d; } }); return !two || two > 26 ? { bad: `level 2 on day ${two}` } : three && three < 36 ? { bad: `level 3 on day ${three}` } : { two, three: three || 99 }; };

/** Somebody at a long piece of work, and others at theirs so many cells off. */
function atWork(seed, others) { const { part: work } = G.PARTS.work; const { next } = work; work.next = () => null; try { return sideBySide(seed, others); } finally { work.next = next; } } // the two of the town are given no work: one of them may be charismatic, and came by
function sideBySide(seed, others) {
  const p = new Play(seed).met(); const at = p.store().at; const [me, ...l] = more(p, 1 + others.length, ['hardy']); const act = (k) => ({ from: 'hands', why: { key: 'hands/gather' }, gone: 0, start: 0, steps: [{ do: 'act', act: { kind: 'hands/forage', on: at, need: 90_000, own: 1, data: k } }] });
  for (const q of G.peopleOf(p.w)) p.put(['life', { do: 'move', who: q.id, land: L, at: p.at(q.id) }]); p.watch(); const c = p.near(at, (i) => G.apart2(i, at) > 500 && [0, 4, 8, 9].every((d) => G.openAt(p.w, L, i + d))); // away from everybody else
  const place = (i, d, set) => { p.put(['life', { do: 'move', who: i, land: L, at: c + d }]); p.set(i, set); p.put(['hands', { do: 'plan', who: i, plan: act(d) }]); }; place(me, 0, {}); others.forEach(([d, trait, points], k) => place(l[k], d, { trait, traitPoints: points }));
  p.to((G.hourOf(p.w.t) + 1) % 24); p.run(1); const help = (i) => part.helps(p.w, p.p(i), 'hands/forage'); const key = G.doneKey(p.p(me), p.p(me).plan?.steps[0]?.act ?? act(0).steps[0].act); const was = p.w.done[key] ?? 0; p.run(100); return { me: help(me), them: l.map(help), did: (p.w.done[key] ?? 0) - was };
}
const pair = (seed) => {
  const want = [[[], 100], [[[8, 'charismatic', 0]], 110], [[[8, 'charismatic', 24]], 115], [[[8, 'charismatic', 60]], 120], [[[9, 'charismatic', 60]], 100], [[[4, 'charismatic', 0], [8, 'charismatic', 60]], 120], [[[4, 'charismatic', 60], [8, 'charismatic', 60]], 120], [[[4, 'adventurous', 60]], 100]]; let plain = 0;
  for (const [l, n] of want) { const r = atWork(seed, l); if (r.me !== n) return { bad: `${JSON.stringify(l)} gives ${r.me}, not ${n}` }; plain ||= r.did; if (Math.abs(r.did / plain - n / 100) > 0.02) return { bad: `${JSON.stringify(l)}: ${r.did} done against ${plain}` }; if (l.length === 1 && l[0][1] === 'charismatic' && r.them[0] !== (n > 100 ? 100 : 95)) return { bad: `the one with the sash works at ${r.them[0]}` }; if (l.length === 2 && r.them[0] !== 120) return { bad: `two of them: ${r.them}` }; }
  return { n: want.length };
};
/** What four of the hardy eat, by what is taken out of the stores and out of their arms. */
const fare = (good, feeds) => (seed) => {
  const p = new Play(seed, { trait: 'hardy' }).met(); const ids = [p.a, p.b, ...more(p, 2)]; for (const i of ids) p.set(i, { trait: 'hardy' }); for (const x of Object.values(p.w.things)) if (x.holds) x.holds = {}; stockUp(p, { [good]: 900, wood: 500 }); p.to(7);
  let portions = 0; const count = (q) => { const o = { ...q }; for (const k of ['hour', 'dawn', 'tick']) if (q[k]) o[k] = (w, ...a) => { const l = q[k](w, ...a); for (const e of l) if (e.do === 'goods' && e.n < 0 && G.FEEDS[e.what]) portions -= e.n * G.FEEDS[e.what]; return l; }; return o; };
  const kept = () => ids.reduce((n, i) => n + p.p(i).fed + (rowsIn(p.w)[i]?.over ?? 0), 0); const was = kept(); const parts = G.parts.map((q) => (q.name === 'life' || q.name === 'traits' ? count(q) : q)); const bag = { parts, refused: [], flow: {} }; G.awayBegin(p.w, bag); G.awayOn(p.w, 32 * 24, bag); G.awayEnd(p.w);
  const meals = (portions - (kept() - was)) / 2; return meals === 160 ? { meals } : { bad: `${meals} meals of ${good}, ${feeds} to a load` };
};
const bare = (seed) => { // with nothing to eat there is no second meal, and nothing is owed for it
  const p = new Play(seed, { trait: 'hardy' }).met(); for (const x of Object.values(p.w.things)) if (x.holds) x.holds = {}; const day = () => G.dayOf(p.w.t); while ((day() + 1 + Number(p.a.slice(1))) % 4) p.to(7).run(1); for (const x of Object.values(p.w.things)) if (x.holds) x.holds = {}; for (const q of G.peopleOf(p.w)) p.set(q.id, { load: {}, fed: 0 }); p.w.t = p.w.t; let due = 0; for (let d = 0; d < 4; d++) { p.to(6).run(1); for (const x of Object.values(p.w.things)) if (x.holds) x.holds = {}; for (const q of G.peopleOf(p.w)) p.set(q.id, { load: {}, health: 10 }); if ((day() + Number(p.a.slice(1))) % 4) continue; due++; const w = { ...p.w, t: p.w.begun }; for (const q of G.peopleOf(p.w)) q.lived = Math.min(q.lived, w.t); const at = part.hour(w, L, true); if (at.some((e) => e.do === 'goods')) return { bad: 'food out of nothing' }; const v = at.find((e) => e.do === 'slice')?.value; if (v && rowsIn({ slices: { traits: v } })[p.a]?.over) return { bad: 'something is owed for it' }; } return due === 1 ? {} : { bad: `due on ${due} mornings of four` };
};
/** With just enough in the store for the meals of the morning, everybody has theirs and there is no second one. */
const scarce = (seed) => {
  for (const near of [true, false]) { const p = new Play(seed, { trait: 'hardy' }).met(); p.set(p.b, { trait: 'adventurous' }); for (const i of [p.a, p.b]) p.put(['life', { do: 'move', who: i, land: L, at: p.store().at }]); p.watch(near); stockUp(p, { food: 90, wood: 50, water: 50 }); while ((G.dayOf(p.w.t) + 1 + Number(p.a.slice(1))) % 4) p.to(7).run(1); p.to(5);
    for (const x of Object.values(p.w.things)) if (x.holds) x.holds = {}; for (const i of [p.a, p.b]) p.set(i, { load: {}, fed: 0, hunger: 0 }); for (const i of [p.a, p.b]) p.put(['life', { do: 'move', who: i, land: L, at: p.store().at }]); stockUp(p, { food: 2 }); p.run(HOUR + 5); if (!near) p.run(HOUR);
    const late = [p.a, p.b].filter((i) => p.p(i).ate !== G.dayOf(p.w.t)); if (late.length) return { bad: `${late.length} of 2 without their meal, ${near ? 'near' : 'far'}` }; }
  return {};
};
/** Where the work of the adventurous counts, and at which hour that of the hardy does. */
const where = (seed) => {
  const p = new Play(seed).met(); const at = p.w.towns[p.p(p.a).town].at; const town = p.p(p.a).town; const plan = (c, act) => ({ from: 'hands', why: { key: 'hands/gather' }, gone: 0, start: c, steps: [act ? { do: 'act', act: { kind: 'hands/forage', on: c, need: 900, own: 1 } } : { do: 'go', to: at }] });
  const spot = (from, to) => { const l = Array.from({ length: G.WIDE * G.HIGH }, (_, c) => c).filter((c) => { const d = G.apart2(c, at); return d >= from * from && d <= to * to && G.openAt(p.w, L, c); }); return l[0]; };
  const count = (c, act, { hour = 12, near = true, w = p.w } = {}) => { p.put(['life', { do: 'move', who: p.a, land: L, at: c }]); w.people[p.a].plan = plan(c, act); Object.assign(w.people[p.a], { u: p.p(p.a).u, v: p.p(p.a).v }); delete w.slices.traits; const l = part.hour(Object.assign(w, { t: (Math.floor(w.t / DAY) + 2) * DAY + ((hour + 17) % 24) * HOUR }), L, near); const v = l.find((e) => e.do === 'slice')?.value; return rowsIn({ slices: { traits: v } })[p.a] ?? { hours: 0, dusk: 0 }; };
  p.set(p.a, { trait: 'adventurous' }); const a = spot(14, 16), b = spot(21.5, 23); if (a === undefined || b === undefined) return { bad: 'nowhere to stand' };
  const elsewhere = structuredClone(p.w); elsewhere.towns[town].land = 'l1_0'; const got = [count(a, true).hours, count(b, true).hours, count(b, false).hours, count(a, true, { w: elsewhere }).hours];
  p.put(['trips', { do: 'trip', town, leader: p.a, land: L, at: b, who: [p.a] }]); const id = p.p(p.a).trip; got.push(count(a, true).hours); p.put(['trips', { do: 'trip-set', id, set: { stage: 'walk' } }]); got.push(count(a, true).hours, count(a, false).hours); if (got.join() !== '0,1,0,1,0,1,1') return { bad: `15 cells, 22, walking there, another land, gathering for a trip, at work on it, walking on it: ${got}` };
  /* in the ranks: under way it counts, behind a leader who stands still it does not */
  { const q = new Play(seed).met(); q.be(q.a); const l = [q.a, ...more(q, 3, ['hardy'])]; q.put(['lead', { do: 'muster', leader: q.a, who: l.slice(1) }]); const sq = q.p(l[1]).squad; const ranks = (set, order) => { if (order) q.put(['lead', { do: 'squad', id: sq, order }]); Object.assign(q.p(q.a), set); for (const i of l.slice(1)) q.p(i).plan = null; delete q.w.slices.traits; const v = part.hour(q.w, L, true).find((e) => e.do === 'slice')?.value; return rowsIn({ slices: { traits: v } })[l[1]]?.hours ?? 0; };
    const got = [ranks({ mask: 0, plan: null }), ranks({ mask: 5 }), ranks({ mask: 0, by: null, plan: null }, { do: 'go', to: b }), ranks({}, { do: 'hold' }), ranks({}, { do: 'meet', squad: sq })]; if (!sq || got.join() !== '0,1,1,0,0') return { bad: `in the ranks, the leader standing, walking, ordered off, ordered to hold, to meet and there: ${got}, ${sq}` }; }
  p.set(p.a, { trait: 'hardy', traitPoints: 0 }); const dusk = [[19, true], [20, true], [5, true], [6, true], [20, false]].map(([hour, near]) => count(a, true, { hour, near }).dusk); p.set(p.a, { traitPoints: 30 }); dusk.push(...[19, 20, 21].map((hour) => count(a, true, { hour, near: false }).dusk)); if (dusk.join() !== '0,1,1,0,0,0,1,0') return { bad: `after dark: ${dusk}` };
  return {};
};
/** A day as the slice has it, and what the morning makes of it. */
const day = (seed) => {
  const p = new Play(seed).met(); p.be(p.a); const tries = [['adventurous', 0, 0, 10, 9], ['adventurous', 1, 0, 10, 11], ['adventurous', 14, 0, 10, 11], ['hardy', 4, 0, 10, 9], ['hardy', 5, 0, 10, 11], ['hardy', 5, 1, 10, 12], ['hardy', 14, 9, 10, 13], ['hardy', 2, 1, 10, 11], ['charismatic', 3, 0, 10, 9], ['charismatic', 4, 0, 10, 11], ['hardy', 0, 0, 0, 0], ['hardy', 14, 9, 99, 100], ['charismatic', 5, 0, 23, 24], ['charismatic', 0, 0, 24, 23]];
  for (const [trait, h, d, was, want] of tries) { p.set(p.a, { trait, traitPoints: was }); p.w.t += 1; giveRow(p.w, p.a, { hours: h, dusk: d, told: lvl(was) }); const said = p.w.news.length; p.put(...part.dawn(p.w, L).map((e) => ['traits', e])); const n = p.p(p.a).traitPoints; if (n !== want) return { bad: `${trait}, ${h} hours and ${d} after dark: ${was} to ${n}, not ${want}` }; const news = p.w.news.slice(said).filter((x) => x.say.key.startsWith('traits/') && x.who[0] === p.a); if (news.length !== (lvl(want) > lvl(was) ? 1 : 0)) return { bad: `${news.length} lines at ${want}` }; if (rowsIn(p.w)[p.a]?.hours) return { bad: 'the day before is still counted' }; }
  /* where somebody is steered it waits for a morning with nothing else to say, and only one is said a morning */
  { const q = new Play(seed).met(); q.be(q.a); const go = (more) => { for (const i of [q.a, q.b]) q.set(i, { trait: 'charismatic', traitPoints: 30 }); q.w.t += 1; if (more) q.put(['life', { do: 'news', weight: 2, who: [], at: null, land: L, say: { key: 'life/met' } }]); const n = q.w.news.length; q.put(...part.dawn(q.w, L).map((e) => ['traits', e])); return q.w.news.slice(n).filter((x) => x.say.key.startsWith('traits/')).map((x) => x.weight).join(); }; const got = [go(true), go(false), go(false), go(false)].join('|'); if (got !== '|2|2|') return { bad: `lines morning by morning: ${got}` }; }
  /* of a town where nobody is steered it is noted and not said, and while closed it waits */
  { const q = new Play(seed).met(); if (/\.away\b/.test(readFileSync(new URL('../../src/game/parts/traits/rules.ts', import.meta.url), 'utf8'))) return { bad: 'it chooses for itself what happens while closed, and does not ask closed.ts' }; const go = (gone) => { q.set(q.a, { trait: 'hardy', traitPoints: 30 }); delete q.w.slices.traits; q.w.away = gone ? q.w.t : null; const l = part.dawn(q.w, L); q.put(...l.map((e) => ['traits', e])); q.w.away = null; return `${l.filter((e) => e.do === 'news').length} ${rowsIn(q.w)[q.a]?.told ?? 1}`; }; const got = `${go(false)}|${go(true)}`; if (got !== '0 2|0 1') return { bad: `with nobody steered, open and closed: ${got}` }; }
  /* a level is said once, though it goes down and up again */
  p.set(p.a, { trait: 'charismatic', traitPoints: 23 }); delete p.w.slices.traits; let told = 1; const from = p.w.news.length; for (let k = 0; k < 6; k++) { told = rowsIn(p.w)[p.a]?.told ?? told; p.w.t += 1; giveRow(p.w, p.a, { hours: k % 2 ? 0 : 9, told }); p.put(...part.dawn(p.w, L).map((e) => ['traits', e])); } const n = p.w.news.slice(from).filter((x) => x.say.key === 'traits/charismatic-2' && x.who[0] === p.a).length; return n === 1 ? { n: tries.length } : { bad: `said ${n} times` };
};
/** On a trip that stands still while the game is closed nothing passes for them; one that goes on is lived. */
const trip = (seed) => {
  const out = []; for (const waits of [1, 0]) {
    const p = new Play(seed).met(); const ids = [p.a, p.b, ...more(p, 2)]; ids.forEach((i) => p.set(i, { trait: 'hardy', traitPoints: 50 })); stockUp(p, { food: 300 }); p.put(['trips', { do: 'trip', town: p.p(p.a).town, leader: p.a, land: L, at: p.store().at, who: [p.a] }]); const id = p.p(p.a).trip; if (!id) return { bad: 'no trip', out: [0, 0] }; p.put(['trips', { do: 'trip-set', id, set: { waits } }]); const was = p.p(p.a).traitPoints; p.away(20 * 24); out.push(Math.abs(p.p(p.a).traitPoints - was));
  }
  return out[0] > 3 ? { bad: `${out[0]} points while standing still`, out } : out[1] < 4 ? { bad: `${out[1]} points on a trip that goes on`, out } : { out };
};
/** What is kept of somebody goes with them to another land, nobody is kept who is gone, and a slice that is missing, half there or nonsense reads as empty. */
const kept = () => {
  const s = G.bigWorld(G.parts); const { world: w, bag } = s; const [here, there] = G.landsOf(w); const l = G.peopleIn(w, here); const [a, d] = [l[5], l[9]]; const row = (p, h) => `${p.id.slice(1)} ${h} 0 100 1 2`; const rows = () => rowsIn(w); const run = (what, land) => G.apply(w, 'traits', part[what](w, land, false), bag);
  w.slices.traits = { lands: { [here]: `${row(a, 5)},${row(d, 6)}` }, gone: {} }; const base = part.hour(w, here, false)[0].value; if (!base.lands[here].includes(`${a.id.slice(1)} `)) return { bad: 'a row is lost' };
  G.apply(w, 'life', [{ do: 'move', who: a.id, land: there, at: G.peopleIn(w, there)[0].plan?.start ?? G.placeOf(w, G.peopleIn(w, there)[0]) }, { do: 'die', who: d.id, how: { key: 'life/died' } }], bag); w.people[a.id].plan = null;
  run('hour', there); run('hour', here); if (w.slices.traits.lands[here]?.split(',').some((r) => r.startsWith(`${a.id.slice(1)} `) || r.startsWith(`${d.id.slice(1)} `))) return { bad: 'still kept where they were' }; if (!w.slices.traits.gone[a.id]) return { bad: 'not on the way' };
  const copy = G.worldFrom(G.worldText(w)); run('hour', there); const r = rows()[a.id]; if (!r || r.hours < 5 || r.over !== 1 || r.told !== 2) return { bad: `came with ${JSON.stringify(r)}` }; if (Object.keys(w.slices.traits.gone).length || rows()[d.id]) return { bad: 'somebody is kept who is gone' };
  G.apply(copy, 'traits', part.hour(copy, there, false), { parts: G.parts, refused: [], flow: {} }); if (JSON.stringify(copy.slices.traits) !== JSON.stringify(w.slices.traits)) return { bad: 'a copy goes on differently' };
  /* whoever crosses just before the morning: the day they had is judged once, wherever they are by then */
  { const b = l[12]; w.people[b.id].land === here || (() => { throw new Error('not here'); })(); w.t = Math.ceil(w.t / DAY) * DAY - HOUR; w.slices.traits = { lands: { [here]: `${b.id.slice(1)} 14 0 100 1 1` }, gone: {} }; G.apply(w, 'life', [{ do: 'person', who: b.id, set: { hunger: 0 } }, { do: 'move', who: b.id, land: there, at: G.placeOf(w, G.peopleIn(w, there)[0]) }], bag); w.people[b.id].plan = null; w.people[b.id].traitPoints = 10; w.people[b.id].lived = w.t;
    run('dawn', there); const n = w.people[b.id].traitPoints; run('dawn', here); run('hour', here); run('hour', there); const r = rows()[b.id]; if (n !== 11 || w.people[b.id].traitPoints !== 11 || (r?.hours ?? 0) > 1 || r?.over !== 1) return { bad: `crossed in the morning: 10 to ${n} to ${w.people[b.id].traitPoints}, ${JSON.stringify(r)}` };
    /* and from a land that owes its hour into one that has had it: the land they left sees to it */
    w.people[b.id].land = there; w.slices.traits = { lands: { [here]: `${b.id.slice(1)} 14 0 100 1 1` }, gone: {} }; w.people[b.id].traitPoints = 10; run('dawn', here); if (w.people[b.id].traitPoints !== 11) return { bad: 'nobody judged the day of whoever crossed' }; run('hour', there); if ((rows()[b.id]?.hours ?? 0) > 1) return { bad: 'a day is judged twice' }; w.people[b.id].traitPoints = 11;
    /* the other way about: the land they left closes first, and the one they are in after it; and a second meal missed on the way is had on arrival */
    for (const i of [1, 2, 3, 0]) if ((G.dayOf(w.t) + Number(b.id.slice(1))) % 4) w.t += DAY; w.people[b.id].trait = 'hardy'; w.people[b.id].lived = w.t; w.people[b.id].load = { food: 1 }; w.people[b.id].traitPoints = 10; w.slices.traits = { lands: { [here]: `${b.id.slice(1)} 14 0 100 0 1` }, gone: {} }; run('dawn', here); const mark = w.slices.traits.gone[b.id]; const copy2 = G.worldFrom(G.worldText(w)); run('dawn', there); if (w.people[b.id].traitPoints !== 11) return { bad: `the same morning in two lands: 10 to ${w.people[b.id].traitPoints}, ${mark}` };
    { copy2.t += HOUR; copy2.people[b.id].lived = copy2.t; const e = part.hour(copy2, there, false).filter((x) => x.do === 'goods'); if (!e.length) return { bad: 'a second meal is missed on the way' }; G.apply(copy2, 'traits', part.hour(copy2, there, false), { parts: G.parts, refused: [], flow: {} }); copy2.t += HOUR; if (part.hour(copy2, there, false).some((x) => x.do === 'goods')) return { bad: 'and then eaten twice' }; }
    w.people[b.id].traitPoints = 11; w.slices.traits = { lands: {}, gone: {} };
    w.people[b.id].lived = w.t + 5; run('dawn', there); if (w.people[b.id].traitPoints !== 11) return { bad: 'a morning they had elsewhere is had again' }; }
  for (const x of [undefined, {}, { lands: {} }, { gone: {} }, { lands: { [here]: 'x' }, gone: {} }, { lands: { [here]: '1 2,,3 a 4 5 6 7' }, gone: {} }, { lands: { [here]: 7 } }]) { w.slices.traits = x; part.helps(w, a, ''); for (const k of ['hour', 'dawn']) for (const e of part[k](w, here, true)) if (JSON.stringify(e).includes('NaN') || JSON.stringify(e).includes('null}')) return { bad: `${JSON.stringify(x)} gives nonsense` }; } return {};
};
const quick = (seed) => {
  const p = new Play(seed).met(); more(p, 118); stockUp(p, { food: 900 }); p.watch().to(11); const w = p.w; const l = []; for (const q of G.peopleOf(w)) q.plan ??= { from: 'hands', why: { key: 'hands/gather' }, gone: 0, start: 0, steps: [{ do: 'act', act: { kind: 'hands/forage', on: G.placeOf(w, q), need: 900, own: 1 } }] };
  const bag = { parts: G.parts, refused: [], flow: {} }; for (let k = 0; k < 300; k++) { const t = performance.now(); G.apply(w, 'traits', part.hour(w, L, true), bag); for (const q of G.peopleOf(w)) part.helps(w, q, ''); l.push(performance.now() - t); }
  const ms = middle(l.slice(100)); return ms > 0.5 ? { bad: `${ms.toFixed(2)} ms`, ms } : { ms };
};
/* ---- on the page: by touch at 390 x 844, and by keys. `touch 1 30`, `keys 1 3`, and `--pictures <folder>` ---- */
const args = process.argv.slice(2); const hand = args[0] === 'touch' || args[0] === 'keys' ? args[0] : null;
const NAMED = { adventurous: ['Adventurous', 'Walks faster', 'Gets hurt more', 'far from home'], hardy: ['Hardy', 'Hunger slows them less', 'second meal', 'full days'], charismatic: ['Charismatic', 'beside them work quicker', 'slower at work alone', 'work beside others'] };
const HIGHER = { adventurous: ['Very adventurous', 'known for going far'], hardy: ['Very hardy', 'known for not giving up'], charismatic: ['Very charismatic', 'like to work beside'] };
/** One valley: a trait is chosen, both of the first two are looked at, one of them comes to a new level at dawn and is looked at again, the other is taken over, and it is looked at from farther off. */
async function look(b, url, seed, keys, pictures) {
  const c = await b.createBrowserContext(); const p = await c.newPage(); const faults = []; let presses = 0; const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); p.on('pageerror', (e) => faults.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') faults.push(m.text()); });
  await p.setViewport(keys ? { width: 1280, height: 800, deviceScaleFactor: 1 } : { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const shot = async (n) => { if (pictures) await p.screenshot({ path: `${pictures}/${seed}-${n}.png` }); };
  const place = (t) => find(p, t);
  const until = async (f, what, s = 15, ...a) => { for (let i = 0; i < s * 20; i++) { if (await p.evaluate(f, ...a)) return; await sleep(50); } throw new Error(`no ${what}. ${(await p.evaluate(() => document.querySelector('.gw')?.innerText.replace(/\n+/g, ' | ') ?? '')).slice(0, 300)}`); };
  const press = async (t) => { for (let i = 0; i < 100; i++) { const at = await place(t); if (at) { presses++; if (!keys) { await p.touchscreen.tap(at.x, at.y); await sleep(150); return; } if (await p.evaluate(() => !!document.querySelector('.gw-card') && !document.activeElement?.closest('.gw-card') && !document.querySelector('.gw-over'))) await p.keyboard.press('Space'); /* to the buttons of the card: before that Tab picks the next person */ for (let k = 0; k < 40; k++) { if (await p.evaluate((t) => { const e = document.activeElement?.closest('button'); return __is(e, t); }, t)) { await p.keyboard.press('Enter'); await sleep(150); return; } await p.keyboard.press('Tab'); } } await sleep(60); } throw new Error(`"${t}" cannot be pressed`); };
  const who = () => p.evaluate(() => { const l = Object.values(__genesis.world().people); return { me: __genesis.steered()?.id, all: l.map((q) => ({ id: q.id, name: q.name, trait: q.trait })) }; });
  const card = () => p.evaluate(() => { const e = document.querySelector('.gw-card'); if (!e) return null; const r = e.getBoundingClientRect(); return { text: e.innerText.replace(/\n+/g, ' | '), in: r.x >= 0 && r.y >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, whole: e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1 }; });
  /** A finger on them in the valley, and what their card says. By keys Tab goes to the next one; whoever is steered has no key of their own, so there the page opens it. */
  const open = async (q) => {
    for (let i = 0; i < 12; i++) {
      if (await p.$('.gw-card')) await close(); const at = await p.evaluate((id) => { const e = __genesis.engine, c = e.cam(), a = e.framer.at(__genesis.world().people[id]); return a && [(a[0] - c.cx) * c.zoom, (a[1] - 9 - c.cy) * c.zoom]; }, q.id);
      if (keys && await p.evaluate((id) => __genesis.steered()?.id === id, q.id)) { presses++; await p.keyboard.press('KeyC'); } else if (keys) { presses++; await p.keyboard.press('Tab'); } else if (at) { presses++; await p.touchscreen.tap(...at); } await sleep(260); let s = await card(); if (s?.text.startsWith(q.name)) { if (await place('and-more')) { await press('and-more'); s = await card(); } return s; }
    } throw new Error(`the card of ${q.name} does not open`);
  };
  const close = async () => { if (keys) await p.keyboard.press('Escape'); else { const x = await place('Close'); if (!x) return; if (Math.min(x.h, x.w) < 44) throw new Error(`the button to close is ${x.w} x ${x.h}`); await p.touchscreen.tap(x.x, x.y); } await sleep(200); };
  const says = (s, words, q) => { for (const t of words) if (!s.text.includes(t)) throw new Error(`the card of ${q.name}, ${q.trait}, does not say "${t}": ${s.text.slice(0, 400)}`); if (!s.in) throw new Error(`the card of ${q.name} is cut off`); const own = s.text.slice(s.text.indexOf('Nature')); if (/\bpoints?\b/i.test(own)) throw new Error('the card counts it out'); };
  try {
    const pick = TRAITS[seed % 3]; await meant(p); await p.goto(`${url}?check=1&seed=${seed}`); await until(() => document.querySelectorAll('.gw-two button span').length === 2, 'first two', 25); await press(await p.evaluate(() => document.querySelector('.gw-two button span').innerText)); await press(NAMED[pick][0]); await until(() => !!window.__genesis?.steered() && __genesis.engine.cam().zoom >= 2, 'coming down', 20); await sleep(400);
    let l = await who(); const me = l.all.find((q) => q.id === l.me); if (me.trait !== pick) throw new Error(`${me.trait} came of ${pick}`); const other = l.all.find((q) => q.id !== l.me); await shot('begin');
    /* they have met on an earlier day: beside one another */ await p.evaluate(([a, o]) => { const w = __genesis.world(); const x = w.people[a], y = w.people[o]; w.slices.life.met = 1; y.plan = null; y.u = x.u + 3 * 4096; y.v = x.v; __genesis.session().run(2); }, [me.id, other.id]); await sleep(500);
    for (const q of [other, me]) { says(await open(q), NAMED[q.trait], q); await shot(`card-${q.trait}`); await close(); }
    /* one more day of the kind that counts, to bed by the button, and it is morning */
    await p.evaluate((id) => { const w = __genesis.world(); w.people[id].traitPoints = 23; for (const x of Object.values(w.things)) if (x.kind === 'life/store') x.holds = { ...x.holds, food: 30, wood: 20 }; const h = (7 + w.t / 600) % 24; __genesis.session().run(Math.ceil((19.3 - h) * 600)); w.slices.traits = { lands: { l0_0: `${id.slice(1)} 12 0 100 0 1` }, gone: {} }; /* by a fire until morning and with something to eat, or the cold night is the line that is shown */ const m = w.people[id]; m.load = { food: 4 }; __genesis.put('hands', [{ do: 'thing', kind: 'hands/fire', land: m.land, at: Math.floor(m.v / 4096) * 80 + Math.floor(m.u / 4096) + 2, more: { town: m.town, light: { r: 7, to: w.t + 8000 }, n: { by: 1 } } }]); }, me.id); await sleep(500);
    if (keys) { await until(() => __find('homes/lie|hands/rest', true)?.key, 'way to lie down', 8); await sleep(1300); presses++; /* a key pressed as the buttons change means the one that was there */ await p.keyboard.press((await find(p, 'homes/lie|hands/rest', true)).key); } else await press('homes/lie|hands/rest'); await until(() => { const h = (7 + __genesis.world().t / 600) % 24; return h >= 6 && h < 12; }, 'morning', 40); await sleep(300);
    const news = await p.evaluate((id) => __genesis.world().news.filter((n) => n.say.key.startsWith('traits/') && n.who[0] === id).length, me.id); if (news !== 1) throw new Error(`${news} lines about the new level`); await until((t) => document.querySelector('.gw')?.innerText.includes(t), `line that they are ${HIGHER[me.trait][1]}`, 6, HIGHER[me.trait][1]); await shot('line');
    if (await p.$('.gw-over')) await close(); says(await open(me), [HIGHER[me.trait][0]], me); await shot('level'); await close();
    says(await open(other), [], other); if (keys) { presses++; await p.keyboard.press('KeyB'); } else await press(`Be ${other.name}`); await until((id) => __genesis.steered()?.id === id, `being ${other.name}`, 6, other.id); if (await p.$('.gw-card')) await close();
    /* from farther off, and in the dark */ for (const h of [0, 1]) { if (h) await p.evaluate(() => { const w = __genesis.world(); const at = (7 + w.t / 600) % 24; __genesis.session().run(Math.ceil(((44.5 - at) % 24) * 600)); }); await p.evaluate(() => { const e = __genesis.engine; e.zoom?.(-1); }); await sleep(700); await shot(h ? 'night' : 'off'); }
    if (faults.length) throw new Error(`the page complains: ${faults[0]}`); return { presses, traits: [me.trait, other.trait] };
  } catch (e) { await shot('fault').catch(() => {}); return { bad: `${e.message}${faults.length ? `; ${faults[0]}` : ''}` }; } finally { await c.close(); }
}
async function onPage(keys, from, to, pictures) {
  const [{ createRequire }, { pathToFileURL }, fs, os, { join }, { onePage }] = await Promise.all([import('node:module'), import('node:url'), import('node:fs'), import('node:os'), import('node:path'), import('./one-page.mjs')]);
  const chrome = process.env.CHROME ?? '/usr/bin/google-chrome'; let puppeteer; try { puppeteer = (await import(pathToFileURL(createRequire(new URL('../../site/package.json', import.meta.url)).resolve('puppeteer-core')))).default; } catch { /* said below */ } if (!puppeteer || !fs.existsSync(chrome)) { console.log('FAIL the page: not run, it needs npm install in site/ and Chromium'); process.exitCode = 1; return; }
  if (pictures) fs.mkdirSync(pictures, { recursive: true }); const dir = fs.mkdtempSync(join(os.tmpdir(), 'genesis-traits-')); const file = join(dir, 'game.html'); fs.writeFileSync(file, await onePage({ big: true })); const url = pathToFileURL(file).href; const b = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const seeds = Array.from({ length: to - from + 1 }, (_, i) => from + i); const out = []; try { await Promise.all([0, 1, 2].map(async () => { for (let s = seeds.shift(); s !== undefined; s = seeds.shift()) out.push({ s, ...await look(b, url, s, keys, pictures) }); })); } finally { await b.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  if (!out.length) throw new Error('no valleys: the numbers are the first and the last'); const bad = out.filter((x) => x.bad); console.log(`${bad.length ? 'FAIL' : 'ok  '} chosen, read, grown and taken over by ${keys ? 'the keys, 1280 x 800' : 'touch alone, 390 x 844'}: ${out.length - bad.length} of ${out.length} valleys${bad.length ? `. First: ${bad.slice(0, 3).map((x) => `${x.s}: ${x.bad}`).join('; ')}` : ''}`); if (bad.length) process.exitCode = 1;
}

const each = (l, t) => pct(l.map((x) => x[t]));
const main = await import('node:worker_threads').then((m) => m.isMainThread); const cut = args.indexOf('--pictures'); const [from, to] = [1, 2].map((i) => Number(args[i]));
if (main && hand) await onPage(hand === 'keys', from || 1, to || (hand === 'keys' ? 3 : 30), cut < 0 ? null : args[cut + 1]);
else { await rows(import.meta.url, [
  [`points, ${POINTS} days, nobody steering`, 40, points, (l) => `From 0 to 100, whole, only at 6, 3 up or 1 down at most, and the trait stays; ${middle(l.map((x) => x.changes))} changes a town`],
  ['the same town near and far, 10 days', 40, both, (l) => `At most ${Math.max(...l.map((x) => x.off))} points apart, limit 4; ${range(l.map((x) => x.most))} points in the ten days`],
  ['thirty people, 64 days', 20, one, (l) => { const off = TRAITS.some((t) => Math.abs(middle(l.map((x) => x[`${t} in`])) - 100) > 5); if (off) process.exitCode = 1; return `${off ? 'OVER A LIMIT, 5 off the mean in the middle: ' : ''}A mixed town is 100. All of one trait: ${TRAITS.map((t) => `${t} ${each(l, t)}`).join('; ')}. One in a mixed town: ${TRAITS.map((t) => `${t} ${each(l, `${t} in`)}`).join('; ')}. Past level 1, in 100: ${TRAITS.map((t) => `${t} ${middle(l.map((x) => x.grown[t])).toFixed(0)}`).join(', ')}`; }],
  ['adventurous, 60 days in a town that asks for little', 40, home, (l) => `From 60 points to ${Math.max(...l.map((x) => x.l))} at most`],
  ['hardy, by hand all day', 4, byHand, (l) => `Level 2 on day ${range(l.map((x) => x.two))}, level 3 on day ${range(l.map((x) => x.three))}`],
  ['hardy, at work until dusk and past it', 40, byWork, (l) => `Level 2 on day ${range(l.map((x) => x.two))}, level 3 on day ${range(l.map((x) => x.three))}`],
  ['beside somebody charismatic', 40, pair, () => 'By level 110, 115, 120, up to 8 cells away; the best one counts and they do not add up; alone 95'],
  ['four of the hardy, 32 days, food', 40, fare('food', 2), () => '160 meals'],
  ['four of the hardy, 32 days, meat', 40, fare('meat', 3), () => '160 meals'],
  ['a second meal from an empty store', 40, bare, () => 'Nothing taken'],
  ['just enough for the morning, and a second meal due', 40, scarce, () => 'Everybody has the one of the morning first'],
  ['what counts as far, and as after dark', 40, where, () => '15 cells no, 22 yes, another land yes, a trip once it has set out; 20 yes, 19 no'],
  ['a day, and what the morning makes of it', 40, day, (l) => `${l[0].n} days, and a level is said once`],
  ['on a trip while closed', 40, trip, (l) => `Standing still ${Math.max(...l.map((x) => x.out[0]))} at most, going on ${Math.min(...l.map((x) => x.out[1]))} at least`],
  ['what is kept of somebody', 1, kept, () => 'It goes with them to another land, and ends with them'],
  ['an hour of 120 people near', 6, quick, (l) => `${middle(l.map((x) => x.ms)).toFixed(3)} ms, limit 0.5`],
]); if (main && !args[0]) { await onPage(false, 1, 3, null); await onPage(true, 1, 1, null); } }

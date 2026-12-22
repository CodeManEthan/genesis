// The three traits by their own rules: how they grow and shrink, what they do for others and what they cost.
//   node scripts/game/traits.check.mjs             every row
//   node scripts/game/traits.check.mjs "beside"    the rows with this in their name
import { DAY, G, HOUR, L, Play, middle, rows } from './play.mjs';

const TRAITS = G.TRAITS; const part = G.PARTS.traits.part; const lvl = (p) => (p >= 60 ? 3 : p >= 24 ? 2 : 1);
const slice = (w) => w.slices.traits ?? {}; const range = (l) => `${Math.min(...l)} to ${Math.max(...l)}`; const pct = (l) => `${Math.min(...l).toFixed(0)} to ${Math.max(...l).toFixed(0)}, ${middle(l).toFixed(0)} in the middle`;
/** `n` more people in the town, with these traits in turn. */
const more = (p, n, traits = TRAITS) => { const from = p.w.next; for (let i = 0; i < n; i++) p.put(['life', { do: 'join', name: `Reed ${i}`, born: -400, look: i, trait: traits[i % traits.length], land: L, at: p.store().at, town: p.p(p.a).town }]); return Array.from({ length: n }, (_, i) => `p${from + i}`); };
const stockUp = (p, holds) => { for (const [what, n] of Object.entries(holds)) p.put(['life', { do: 'goods', at: p.store().id, what, n }]); };

/* ---- work without an end, in place of the part that hands it out: a walk to a spot, an hour and a half of work, and home with it ---- */
const spots = new Map();
function spotsOf(w, r) { const t = Object.values(w.towns)[0]; const at = w.things[t.store].at; const k = `${w.seed}|${r}|${at}`; let l = spots.get(k); if (l) return l; l = []; for (let c = 0; c < G.WIDE * G.HIGH; c++) if (G.apart2(c, at) <= r * r && G.apart2(c, at) > 9 && G.openAt(w, L, c) === 100 && G.sideOf(w, L, c) === G.sideOf(w, L, at) && G.reach(w, L, c, at)) l.push(c); l = l.filter((c) => G.roll(w.seed, 'spot', '', c) % 100 < Math.max(4, 1200 / l.length)); spots.set(k, l); return l; }
const PAST = [500, 800, 1100];
/** When it would be done: past 19 there is no light at the spots, and work is two and a half times as slow. */
const inTime = (now, ticks) => { const day = Math.max(0, 19 * HOUR - now); return now + (ticks <= day ? ticks : day + Math.floor((ticks - day) * 2.5)); };
/** `reach`: how far off the spots are; `sum`: work done by each. The hardy go on past dusk, the way home in it. */
function toil(reach, sum) {
  return { name: 'work', version: 1, text: {}, things: {},
    next(w, p) {
      const l = spotsOf(w, reach); if (!l.length) return null; const n = G.pickOf(w.seed, 'spot', p.id, Math.floor(w.t / 1200), l.length); const store = w.things[w.towns[p.town].store]; const c = G.placeOf(w, p); const now = (w.t + 7 * HOUR) % DAY;
      const end = 19 * HOUR + (p.trait === 'hardy' ? PAST[lvl(p.traitPoints) - 1] : 0); const walk = (G.cost(w, L, c, l[n]) + G.cost(w, L, l[n], store.at)) / 100; if (now < 6 * HOUR || inTime(now, walk + 900) > end) return null;
      return { from: 'work', why: { key: 'work/toil' }, gone: 0, start: c, steps: [{ do: 'go', to: l[n] }, { do: 'act', act: { kind: 'work/toil', on: l[n], need: 900, own: 1 } }, { do: 'go', to: G.stand(w, L, store.at) }] };
    },
    done(w, p, act) { if (act.kind === 'work/toil') sum[p.id] = (sum[p.id] ?? 0) + act.need; return []; } };
}
const withToil = (reach, sum, list = G.parts) => list.map((q) => (q.name === 'work' ? toil(reach, sum) : q));
/** A town of `n` with work without an end and enough to eat, lived with nobody looking, an hour at a time. */
function town(seed, n, traits, days, { reach = 24, points = 0, list = G.parts, watch } = {}) {
  const p = new Play(seed).met(); const ids = [p.a, p.b, ...more(p, n - 2)]; ids.forEach((i, k) => p.set(i, { trait: traits[k % traits.length], traitPoints: points }));
  const store = p.store(); p.put(['homes', { do: 'thing', kind: 'homes/house', land: L, at: store.at, more: { town: p.p(p.a).town, beds: n, n: {} } }]); stockUp(p, { food: 9000, wood: 900, water: 900 });
  const sum = {}; const parts = withToil(reach, sum, list); const bag = { parts, refused: [], flow: {} }; const w = p.w; w.rules.work = 1; G.awayBegin(w, bag);
  for (let h = 0; h < days * 24; h++) { G.awayOn(w, 1, bag); watch?.(w, h); } G.awayEnd(w); return { p, w, ids, sum, bag };
}

/* ---- the rows ---- */
const POINTS = 200;
const points = (seed) => {
  const was = {}; const trait = {}; let changes = 0; let bad = null; let most = 0;
  const r = town(seed, 8, TRAITS, POINTS, { reach: seed % 2 ? 40 : 12, points: (seed * 7) % 100, watch: (w) => {
    if (bad) return; for (const q of G.peopleOf(w)) {
      const n = q.traitPoints; if (!Number.isInteger(n) || n < 0 || n > 100) bad = `${q.id} at ${n}`; if ((trait[q.id] ??= q.trait) !== q.trait) bad = `${q.id} is ${q.trait} and was ${trait[q.id]}`; const had = was[q.id] ?? (seed * 7) % 100; was[q.id] = n; most = Math.max(most, n);
      if (n !== had) { changes++; if (G.hourOf(w.begun) !== 6) bad = `points changed at ${G.hourOf(w.begun)}`; if (n - had > 3 || n < had - 1) bad = `${had} to ${n} in a day`; }
    }
  } });
  const no = r.bag.refused.filter((x) => x.part === 'traits'); return bad ? { bad } : no.length ? { bad: `refused: ${no[0].e.do}, ${no[0].why}` } : { changes, most };
};
/** The same people, watched all the time and never. */
const both = (seed) => {
  const live = (near) => { const p = new Play(seed).met(); more(p, 8); stockUp(p, { food: 900, wood: 200 }); p.watch(near); const parts = withToil(24, {}); p.w.rules.work = 1; G.live(p.w, [], p.w.t + 10 * DAY, parts, { parts, refused: [], flow: {} }); return Object.fromEntries(G.peopleOf(p.w).map((q) => [q.id, q.traitPoints])); };
  const a = live(true), b = live(false); const off = Math.max(...Object.keys(a).map((i) => Math.abs(a[i] - (b[i] ?? 0)))); const most = Math.max(...Object.values(a)); return off > 4 ? { bad: `${off} points apart`, off, most } : most < 5 ? { bad: 'nobody grew' } : { off, most };
};
const total = (r) => Object.values(r.sum).reduce((a, b) => a + b, 0);
const one = (seed) => {
  const days = 64; const mixed = town(seed, 30, TRAITS, days); const all = total(mixed); const out = { grown: {} }; if (!all) return { bad: 'nobody worked' };
  for (const [k, t] of TRAITS.entries()) {
    const n = (100 * total(town(seed, 30, [t], days))) / all; const own = mixed.ids.filter((_, i) => i % 3 === k); const in1 = (100 * own.reduce((a, i) => a + (mixed.sum[i] ?? 0), 0)) / (all / 3); out[t] = n; out[`${t} in`] = in1; out.grown[t] = own.filter((i) => mixed.w.people[i].traitPoints >= 24).length * 10;
    if (n > 110 || n < 90) out.bad = `a town of the ${t} does ${n.toFixed(0)}`; if (in1 > 110 || in1 < 90) out.bad = `the ${t} do ${in1.toFixed(0)} of the mean`;
  }
  return out;
};
const home = (seed) => { const r = town(seed, 3, ['adventurous'], 60, { reach: 10, points: 60 }); const l = r.ids.map((i) => r.w.people[i].traitPoints); return Math.max(...l) >= 24 ? { bad: `at ${l} points` } : { l: Math.max(...l) }; };
/** Steered all day, from 7 to 19: to a place not far off and back again. */
const byHand = (seed) => {
  const p = new Play(seed, { trait: 'hardy' }).met(); stockUp(p, { food: 900 }); p.be(p.a); const at = p.store().at; const c = p.near(at, (i) => G.apart2(i, at) > 100 && G.openAt(p.w, L, i)); let two = 0, three = 0;
  for (let d = 1; d <= 62 && !three; d++) {
    while (G.hourOf(p.w.t) >= 7 && G.hourOf(p.w.t) < 19) { p.go(c); p.go(at); } p.set(p.a, { health: 10, worn: false }); p.to(7); const n = p.p(p.a).traitPoints; if (n >= 24) two ||= d; if (n >= 60) three ||= d;
  }
  return !two || two > 26 ? { bad: `level 2 on day ${two}` } : three && three < 36 ? { bad: `level 3 on day ${three}` } : { two, three };
};
/** And with work past dusk once that is open to them. */
const byWork = (seed) => { let two = 0, three = 0; town(seed, 3, ['hardy'], 62, { watch: (w, h) => { const n = Math.min(...G.peopleOf(w).map((q) => q.traitPoints)); const d = Math.ceil((h + 1) / 24); if (n >= 24) two ||= d; if (n >= 60) three ||= d; } }); return !two || two > 26 ? { bad: `level 2 on day ${two}` } : three && three < 36 ? { bad: `level 3 on day ${three}` } : { two, three: three || 99 }; };

/** Somebody at a long piece of work, and others at theirs so many cells off. */
function atWork(seed, others) {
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
  const kept = () => ids.reduce((n, i) => n + p.p(i).fed + (slice(p.w).over?.[i] ?? 0), 0); const was = kept(); const parts = G.parts.map((q) => (q.name === 'life' || q.name === 'traits' ? count(q) : q)); const bag = { parts, refused: [], flow: {} }; G.awayBegin(p.w, bag); G.awayOn(p.w, 32 * 24, bag); G.awayEnd(p.w);
  const meals = (portions - (kept() - was)) / 2; return meals === 160 ? { meals } : { bad: `${meals} meals of ${good}, ${feeds} to a load` };
};
const bare = (seed) => { // with nothing to eat there is no second meal, and nothing is owed for it
  const p = new Play(seed, { trait: 'hardy' }).met(); for (const x of Object.values(p.w.things)) if (x.holds) x.holds = {}; const day = () => G.dayOf(p.w.t); while ((day() + 1 + Number(p.a.slice(1))) % 4) p.to(7).run(1); for (const x of Object.values(p.w.things)) if (x.holds) x.holds = {}; for (const q of G.peopleOf(p.w)) p.set(q.id, { load: {}, fed: 0 }); p.w.t = p.w.t; const l = part.dawn({ ...p.w, t: Math.ceil(p.w.t / DAY) * DAY - HOUR }, L); return l.some((e) => e.do === 'goods') ? { bad: 'food out of nothing' } : {};
};
/** A day as the slice has it, and what the morning makes of it. */
const day = (seed) => {
  const p = new Play(seed).met(); const tries = [['adventurous', 0, 0, 10, 9], ['adventurous', 1, 0, 10, 11], ['adventurous', 14, 0, 10, 11], ['hardy', 7, 0, 10, 9], ['hardy', 8, 0, 10, 11], ['hardy', 8, 1, 10, 12], ['hardy', 14, 9, 10, 13], ['hardy', 2, 1, 10, 11], ['charismatic', 2, 0, 10, 9], ['charismatic', 3, 0, 10, 11], ['hardy', 0, 0, 0, 0], ['hardy', 14, 9, 99, 100], ['charismatic', 5, 0, 23, 24], ['charismatic', 0, 0, 24, 23]];
  for (const [trait, h, d, was, want] of tries) { p.set(p.a, { trait, traitPoints: was }); p.w.slices.traits = { hours: { [p.a]: h }, dusk: { [p.a]: d }, lift: {} }; const said = p.w.news.length; p.put(...part.dawn(p.w, L).map((e) => ['traits', e])); const n = p.p(p.a).traitPoints; if (n !== want) return { bad: `${trait}, ${h} hours and ${d} after dark: ${was} to ${n}, not ${want}` }; const news = p.w.news.slice(said).filter((x) => x.say.key.startsWith('traits/') && x.who[0] === p.a); if (news.length !== (lvl(want) > lvl(was) ? 1 : 0)) return { bad: `${news.length} lines at ${want}` }; if (Object.keys(slice(p.w).hours).length) return { bad: 'the day before is still counted' }; }
  /* a level is said once, though it goes down and up again */
  p.set(p.a, { trait: 'charismatic', traitPoints: 23 }); p.w.slices.traits = {}; const from = p.w.news.length; for (let k = 0; k < 6; k++) { p.w.slices.traits = { ...slice(p.w), hours: { [p.a]: k % 2 ? 0 : 9 }, dusk: {}, lift: {} }; p.put(...part.dawn(p.w, L).map((e) => ['traits', e])); } const n = p.w.news.slice(from).filter((x) => x.say.key === 'traits/charismatic-2' && x.who[0] === p.a).length; return n === 1 ? { n: tries.length } : { bad: `said ${n} times` };
};
/** On a trip that stands still while the game is closed nothing passes for them; one that goes on is lived. */
const trip = (seed) => {
  const out = []; for (const waits of [1, 0]) {
    const p = new Play(seed).met(); const ids = [p.a, p.b, ...more(p, 2)]; ids.forEach((i) => p.set(i, { trait: 'hardy', traitPoints: 50 })); stockUp(p, { food: 300 }); p.put(['trips', { do: 'trip', town: p.p(p.a).town, leader: p.a, land: L, at: p.store().at, who: [p.a] }]); const id = p.p(p.a).trip; if (!id) return { bad: 'no trip' }; p.put(['trips', { do: 'trip-set', id, set: { waits } }]); const was = p.p(p.a).traitPoints; p.away(20 * 24); out.push(Math.abs(p.p(p.a).traitPoints - was));
  }
  return out[0] > 3 ? { bad: `${out[0]} points while standing still` } : out[1] < 4 ? { bad: `${out[1]} points on a trip that goes on` } : { out };
};
const quick = (seed) => {
  const p = new Play(seed).met(); more(p, 118); stockUp(p, { food: 900 }); p.watch().to(11); const w = p.w; const l = []; for (const q of G.peopleOf(w)) q.plan ??= { from: 'hands', why: { key: 'hands/gather' }, gone: 0, start: 0, steps: [{ do: 'act', act: { kind: 'hands/forage', on: G.placeOf(w, q), need: 900, own: 1 } }] };
  const bag = { parts: G.parts, refused: [], flow: {} }; for (let k = 0; k < 300; k++) { const t = performance.now(); G.apply(w, 'traits', part.hour(w, L, true), bag); for (const q of G.peopleOf(w)) part.helps(w, q, ''); l.push(performance.now() - t); }
  const ms = middle(l.slice(100)); return ms > 0.5 ? { bad: `${ms.toFixed(2)} ms`, ms } : { ms };
};
const each = (l, t) => pct(l.map((x) => x[t]));
await rows(import.meta.url, [
  [`points, ${POINTS} days, nobody steering`, 40, points, (l) => `From 0 to 100, whole, only at 6, 3 up or 1 down at most, and the trait stays; ${middle(l.map((x) => x.changes))} changes a town`],
  ['the same town near and far, 10 days', 40, both, (l) => `At most ${Math.max(...l.map((x) => x.off))} points apart, limit 4; ${range(l.map((x) => x.most))} points in the ten days`],
  ['thirty people, 64 days', 40, one, (l) => `A mixed town is 100. All of one trait: ${TRAITS.map((t) => `${t} ${each(l, t)}`).join('; ')}. One in a mixed town: ${TRAITS.map((t) => `${t} ${each(l, `${t} in`)}`).join('; ')}. Past level 1, in 100: ${TRAITS.map((t) => `${t} ${middle(l.map((x) => x.grown[t]))}`).join(', ')}`],
  ['adventurous, 60 days within 10 cells of home', 40, home, (l) => `From 60 points to ${Math.max(...l.map((x) => x.l))} at most`],
  ['hardy, by hand all day', 4, byHand, (l) => `Level 2 on day ${range(l.map((x) => x.two))}, level 3 on day ${range(l.map((x) => x.three))}`],
  ['hardy, at work until dusk and past it', 40, byWork, (l) => `Level 2 on day ${range(l.map((x) => x.two))}, level 3 on day ${range(l.map((x) => x.three))}`],
  ['beside somebody charismatic', 40, pair, () => 'By level 110, 115, 120, up to 8 cells away; the best one counts and they do not add up; alone 95'],
  ['four of the hardy, 32 days, food', 40, fare('food', 2), () => '160 meals'],
  ['four of the hardy, 32 days, meat', 40, fare('meat', 3), () => '160 meals'],
  ['a second meal from an empty store', 40, bare, () => 'Nothing taken'],
  ['a day, and what the morning makes of it', 40, day, (l) => `${l[0].n} days, and a level is said once`],
  ['on a trip while closed', 40, trip, (l) => `Standing still ${Math.max(...l.map((x) => x.out[0]))} at most, going on ${Math.min(...l.map((x) => x.out[1]))} at least`],
  ['an hour of 120 people near', 6, quick, (l) => `${middle(l.map((x) => x.ms)).toFixed(3)} ms, limit 0.5`],
]);

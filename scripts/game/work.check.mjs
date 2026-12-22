// The rules of `work`: the list everybody goes down, what a town keeps, hauling, the great way, and that nothing falls between this part and those that did its work before.
// `node scripts/game/work.check.mjs [part of a row's name]`, after a build.
import { DAY, G, HOUR, L, Play, WIDE, heap, middle, rows } from './play.mjs';

const T = 't2'; const W = G.PARTS.work.part; const TRAITS = ['hardy', 'adventurous', 'charismatic'];
/** `n` grown people in all, by the store. */
const grow = (p, n, town = T, at = p.store().at) => { const from = p.w.next; const have = G.peopleOf(p.w, town).length; for (let i = have; i < n; i++) p.put(['life', { do: 'join', name: `Reed ${i}`, born: -400, look: i, trait: TRAITS[i % 3], land: L, at, town }]); return Array.from({ length: Math.max(0, n - have) }, (_, i) => `p${from + i}`); };
const people = (p) => Object.values(p.w.people); const storeOf = (p, t = T) => p.w.things[p.w.towns[t].store]; 
const meals = (g) => Math.floor(G.feeds(g ?? {}) / 2); const keep = (p, what, n, town = T, by = 'u1') => p.give('work/keep', { town, what, n }, by).run(1);
const put = (who, at) => ['life', { do: 'move', who, land: L, at }];
/** A second town in the same land, as far off as can be walked to on dry ground, with people of its own. */
function second(p, n, bank = null) {
  const at = p.store().at; const side = G.sideOf(p.w, L, at); let to = null; let far = 0; for (let c = 0; c < WIDE * G.HIGH; c += 7) { if (!G.openAt(p.w, L, c) || G.gridOf(p.w, L).ground[c] !== '.' || (bank === 'over') === (G.sideOf(p.w, L, c) === side)) continue; const k = G.cost(p.w, L, c, at); if (k > far && k < 90_000) { far = k; to = c; } }
  if (to === null || far < 12_000) return null; p.put(['life', { do: 'thing', kind: 'life/store', land: L, at: to, more: { holds: {} } }]); const store = `x${p.w.next - 1}`; p.put(['life', { do: 'found', name: 'Farley', land: L, at: to, store }]); const t = `t${p.w.next - 1}`; grow(p, n, t, to); return { t, at: to, far };
}
/** Listen to every answer the part gives. */
const listen = (hear) => { const { next } = W; W.next = (w, q) => { const r = next(w, q); hear(w, q, r); return r; }; return () => { W.next = next; }; };
/** After a store was filled by hand: count from here. */
const recount = (p) => { const n = {}; for (const g of [...Object.values(p.w.things).map((x) => x.holds), ...people(p).map((q) => q.load)]) for (const k in g ?? {}) n[k] = (n[k] ?? 0) + g[k]; p.bag.flow = n; };
const day = (p) => !G.isDark(p.w.t); const lost = (p) => (p.sums().length ? `loads lost or made: ${p.sums()}` : p.bag.refused.length ? `refused ${p.bag.refused.length}: ${JSON.stringify(p.bag.refused[0]).slice(0, 160)}` : null);

/* ---- a number, and who sees to it ---- */
const told = (seed) => {
  const p = new Play(seed).met(); grow(p, 8); p.run(1); const what = ['food', 'meat', 'both'][seed % 3]; const S = storeOf(p); S.holds = what === 'food' ? { food: 8 } : what === 'meat' ? { meat: 6 } : { food: 4, meat: 3 }; keep(p, 'wood', 24); keep(p, 'food', 20);
  for (let h = 0; h < 61; h++) { p.run(HOUR); const g = storeOf(p).holds; if ((g.wood ?? 0) >= 24 && meals(g) >= 20) return { h }; } return { bad: `${storeOf(p).holds.wood ?? 0} wood and ${meals(storeOf(p).holds)} meals after three days` };
};
const defaults = (seed) => {
  const p = new Play(seed).met(); grow(p, 9); p.run(HOUR); const line = () => Object.fromEntries(p.w.towns[T].keeps.map((k) => [k.what, k.n])); const a = line(); if (JSON.stringify(a) !== JSON.stringify({ wood: 6, food: 27, oil: 2, hide: 2, water: 9 })) return { bad: `nine people: ${JSON.stringify(a)}` };
  keep(p, 'wood', 31); keep(p, 'stone', 5); keep(p, 'iron', 5); if (line().iron || line().stone !== 5) return { bad: 'a seventh line' }; keep(p, 'wood', 7, T, 'u0'); if (line().wood !== 31) return { bad: 'somebody else changed the line of the player' };
  for (const d of [null, {}, { town: 't99', what: 'wood', n: 1 }, { town: T, what: 'meat', n: 4 }, { town: T, what: 'wood', n: 1.5 }, { town: T, what: 'wood', n: -2 }, { town: T, what: 'wood', n: 2001 }, { town: T, what: 'gold', n: 1 }, { town: '__proto__', what: 'wood', n: 1 }]) p.give('work/keep', d).run(1); for (const d of [null, { town: T }, { town: T, place: 'den' }, { town: T, place: 'nowhere' }, { town: 't9', place: 'crag' }]) p.give('work/toward', d).run(1); if (line().wood !== 31 || p.w.slices.work.way[T]?.told) return { bad: 'nonsense did something' };
  for (let d = 0; d < 30; d++) { if (d === 9) grow(p, 21); if (d === 19) for (const q of people(p).slice(2, 12)) p.put(['life', { do: 'leave', who: q.id, how: { key: 'life/left' } }]); p.run(DAY); if (line().wood !== 31 || line().stone !== 5) return { bad: `the player's lines after ${d} days: ${JSON.stringify(line())}` }; const n = G.offers.life.eats(p.w, T); if (d % 10 > 1 && line().food !== 3 * n) return { bad: `${line().food} food for ${n} people` }; }
  keep(p, 'stone', 0); if ('stone' in line()) return { bad: 'the line is still there' }; keep(p, 'wood', -1); return line().wood === Math.ceil((2 * G.offers.life.eats(p.w, T)) / 3) && !p.w.slices.work.by[T].wood ? {} : { bad: `given back: ${line().wood}` };
};
const oneHeap = (seed) => {
  const p = new Play(seed).met(); const S = storeOf(p); S.holds = { food: 60, wood: 40 }; for (const x of G.thingsOf(p.w, L, 'homes/barrel')) x.holds = { water: 20 }; for (const x of G.thingsOf(p.w, L, 'hands/heap')) x.holds = {}; const c = p.near(S.at, (i) => G.apart2(i, S.at) > 150 && G.openAt(p.w, L, i)); keep(p, 'wood', 200); p.put(['hands', { do: 'thing', kind: 'hands/heap', land: L, at: c, more: { town: T, holds: { wood: 2 } } }]);
  const id = `x${p.w.next - 1}`; for (const q of people(p)) q.plan = null; p.watch(); for (let i = 0; i < 400; i++) { p.run(1); const l = people(p).filter((q) => q.plan?.steps.some((s) => s.do === 'take' && s.at === id)); if (l.length > 1) return { bad: 'both are out for it' }; } return {};
};
const landing = (seed) => {
  const p = new Play(seed).met(); const s = p.w.lands[L].survey.places; if (s.landing === undefined || G.sideOf(p.w, L, s.landing) !== G.sideOf(p.w, L, storeOf(p).at)) return { none: 1 }; grow(p, 6); p.put(heap({ wood: 16 }, G.stand(p.w, L, s.landing))); const id = `x${p.w.next - 1}`; p.run(6 * DAY); const n = p.w.things[id]?.holds?.wood; return n === 16 || G.offers.river.crossings(p.w, L).length ? {} : { bad: `${n} of 16 are left` };
};

/* ---- two towns ---- */
/** The same sum as the rule, worked out here on its own: how many loads of a line one may give another. Promises are not in it, so it is only asked where nobody else is on the way. */
const gives = (p, a, b, what) => { const A = p.w.towns[a]; const B = p.w.towns[b]; const kA = A.keeps.find((k) => k.what === what)?.n ?? 0; const kB = B.keeps.find((k) => k.what === what)?.n ?? 0; const g = p.w.things[A.store].holds ?? {}; const h = p.w.things[B.store].holds ?? {}; const eat = what === 'food'; const x = eat ? meals(g) : g[what] ?? 0; const y = eat ? meals(h) : h[what] ?? 0; let n = 0; while (n < 4 && y + n < kB && x - n - 1 >= Math.max(kA / 2, eat ? 2 * G.offers.life.eats(p.w, a) : 0) && (x - n - 1) * kB >= (y + n + 1) * kA) n++; return n; };
const towns = (watch) => (seed) => {
  const p = new Play(seed).met(); const o = second(p, 9); if (!o) return { none: 1 }; grow(p, 9); p.run(HOUR); const [A, B] = [T, o.t]; for (const t of [A, B]) for (const [g, n] of [['hide', 0], ['oil', 0], ['stone', 40], ['iron', 40]]) keep(p, g, n, t); storeOf(p, A).holds = { stone: 110, iron: 4, food: 24 }; storeOf(p, B).holds = { iron: 130, stone: 4, food: 24 }; recount(p); /* neither can get by hand what it lacks */
  let full = 0; let empty = 0; let half = 0; let bad = null; let hungry = 0; const on = new Map(); const stop = listen((w, q, r) => { if (!r?.slot || w !== p.w) return; const [what, from, to, , n] = r.slot.split('/'); if (what !== 'haul' && what !== 'back') return; const k = Number(n); if (k >= 2) full++; else if (k) half++; else { empty++; const others = people(p).some((x) => x !== q && /^(haul|back|tree|heap|forage)\//.test(x.plan?.slot ?? '')); /* what is on its way counts as there */ if (!others && ['wood', 'food', 'stone', 'iron'].some((g) => gives(p, from, to, g) >= (what === 'haul' ? 5 : 1))) bad ??= `${r.slot} on day ${G.dayOf(w.t)}: ${JSON.stringify(storeOf(p, from).holds)} and ${JSON.stringify(storeOf(p, to).holds)}`; } on.set(q.id, r.slot); });
  try { if (watch) p.watch(); for (let d = 0; d < (watch ? 5 : 12) * 24; d++) { p.run(HOUR); if (people(p).some((q) => q.hunger)) hungry++; } } finally { stop(); }
  const short = [A, B].flatMap((t) => ['stone', 'iron'].map((g) => [t, g, storeOf(p, t).holds[g] ?? 0])).filter(([, , n]) => n < 30); return { full, half, empty, far: o.far, bad: bad ?? lost(p) ?? (hungry ? `somebody hungry in ${hungry} hours` : short.length ? `under three quarters: ${JSON.stringify(short)}` : null) ?? undefined };
};
const legs = (l) => { const a = l.filter((x) => !x.none); const n = (k) => a.reduce((s, x) => s + (x[k] ?? 0), 0); const all = n('full') + n('half') + n('empty'); return `${a.length} valleys with room for two towns; of ${all} long walks ${Math.round((100 * n('full')) / all)}% with full arms, ${Math.round((100 * n('half')) / all)}% with all there was, ${Math.round((100 * n('empty')) / all)}% empty.`; };
const alike = (seed) => { const p = new Play(seed).met(); const o = second(p, 9); if (!o) return { none: 1 }; grow(p, 9); p.run(HOUR); for (const t of [T, o.t]) { for (const [g, n] of [['wood', 30], ['food', 30], ['hide', 0], ['oil', 0]]) keep(p, g, n, t); storeOf(p, t).holds = { wood: 22, food: 25 }; } let n = 0; const stop = listen((w, q, r) => { if (w === p.w && r?.slot?.startsWith('haul/')) n++; }); try { p.watch(); for (let i = 0; i < 6 * 720; i++) { p.run(20); for (const t of [T, o.t]) { storeOf(p, t).holds = { wood: 22, food: 25 }; } } } finally { stop(); } return n ? { bad: `${n} hauls` } : {}; };
const shallows = (seed) => { const p = new Play(seed).met(); const o = second(p, 6, 'over'); if (!o) return { none: 1 }; grow(p, 9); p.run(HOUR); storeOf(p).holds = { wood: 120, food: 130 }; for (const t of [T, o.t]) { keep(p, 'wood', 40, t); keep(p, 'food', 40, t); } recount(p); let walks = 0; let bad = null; const stop = listen((w, q, r) => { if (w !== p.w || !r?.slot || !/^(haul|back)/.test(r.slot)) return; walks++; for (const s of r.steps) if (s.do === 'take' && s.n > 1) bad = r.slot; }); try { p.watch().run(3 * DAY); } finally { stop(); } return bad ? { bad } : lost(p) ? { bad: lost(p) } : { walks }; };
/** What they carry a haul of four loads in. */
const gear = (seed) => {
  const all = {}; for (const how of ['hides', 'none', 'spear']) {
    const p = new Play(seed).met(); const o = second(p, 2); if (!o) return { none: 1 }; p.run(HOUR); for (const [g, n] of [['wood', 10], ['food', 10], ['hide', 0], ['oil', 0]]) keep(p, g, n); for (const [g, n] of [['wood', 200], ['food', 10], ['hide', 0], ['oil', 0]]) keep(p, g, n, o.t); storeOf(p).holds = { wood: 500, food: 200, ...(how === 'hides' ? { hide: 4 } : {}) }; storeOf(p, o.t).holds = { food: 90 }; for (const x of G.thingsOf(p.w, L, 'homes/barrel')) x.holds = { water: 20 };
    p.to(6); let got = 0; for (const q of people(p)) { q.plan = null; if (how === 'spear') q.hand = 'spear'; } let dark = null; const stop = listen((w, q, r) => { if (w === p.w && r?.slot?.startsWith(`haul/${T}`)) got = Math.max(got, ...r.steps.map((s) => (s.do === 'take' ? s.n : 0))); });
    try { p.watch(); for (let i = 0; i < 17 * 30; i++) { p.run(20); if (!day(p) && !dark) for (const q of people(p)) if (q.hand === 'sack' && !q.plan?.steps.some((s) => s.do === 'sleep') && !G.litAt(p.w, L, G.placeOf(p.w, q)) && G.hourOf(p.w.t) !== 19) dark = `${q.name} in the dark with a sack, ${q.plan?.why.key}`; } } finally { stop(); } all[how] = got; if (dark) return { bad: dark };
  } return all.hides === 4 && all.none === 3 && all.spear === 2 ? all : { bad: JSON.stringify(all) };
};

/* ---- one by one ---- */
const yoke = (seed) => { const p = new Play(seed).met(); p.alone(); p.set(p.a, { load: { wood: 1, withies: 1 } }); const o = p.press('work/yoke'); if (!o || p.p(p.a).back !== 'yoke' || p.p(p.a).load.wood || p.p(p.a).load.withies) return { bad: `${!!o}, ${p.p(p.a).back}, ${JSON.stringify(p.p(p.a).load)}` }; const bank = p.near(p.at(p.a), (c) => '.w'.includes(G.gridOf(p.w, L).ground[c]) && [1, -1, WIDE, -WIDE].some((d) => '~:='.includes(G.gridOf(p.w, L).ground[c + d] ?? ' ')) && G.openAt(p.w, L, c)); p.put(put(p.a, bank)); p.run(1); p.press('homes/draw'); return p.p(p.a).load.water === 2 ? {} : { bad: `${p.p(p.a).load.water} of water` }; };
const yokes = (seed) => { const p = new Play(seed).met(); grow(p, 17); storeOf(p).holds = { food: 60, wood: 30, withies: 9 }; p.run(4 * DAY); const n = people(p).filter((q) => q.back === 'yoke').length; return n === 2 ? {} : { bad: `${n} yokes for 17` }; };
/** Nobody stands about by day while something is short that could be fetched. */
const standing = (seed) => { const n = [2, 8, 14][seed % 3]; const p = new Play(seed).met(); grow(p, n); p.run(HOUR).watch(); const since = new Map(); let long = 0; let ticks = 0; for (let i = 0; i < 4 * 720; i++) { p.run(20); const h = G.hourOf(p.w.t); const k = Object.fromEntries(p.w.towns[T].keeps.map((x) => [x.what, x.n])); const S = storeOf(p).holds; const short = (S.wood ?? 0) < k.wood || meals(S) < k.food; for (const q of people(p)) { const rest = !q.plan || (q.plan.from === 'hands' && q.plan.steps[0]?.do === 'wait'); if (h < 7 || h >= 15 || !rest || !short) { since.delete(q.id); continue; } since.set(q.id, (since.get(q.id) ?? 0) + 20); ticks += 20; long = Math.max(long, since.get(q.id)); } } return long > 200 ? { bad: `${long} ticks` } : { long, ticks }; };
/** A copy at any moment goes on in the same way: nothing is remembered that the world doesn't hold. */
const copy = (near) => (seed) => { const p = new Play(seed).met(); second(p, 6); grow(p, 12); if (near) p.watch(); let k = 0; for (let i = 0; i < (near ? 60 : 160); i++) { const b = structuredClone(p.w); const n = 1 + G.roll(seed, 'copy', '', k++) % 420; p.run(n); const bag = { parts: G.parts, refused: [], flow: {} }; G.live(b, [], p.w.t, G.parts, bag); if (G.checksum(b) !== G.checksum(p.w)) return { bad: `another world after ${n} ticks, at ${p.w.t}` }; } return {}; };
const alike2 = (seed) => { const make = () => { const p = new Play(seed).met(); grow(p, 12); return p.run(HOUR); }; const [a, b] = [make(), make().watch()]; a.run(10 * DAY + 1); b.run(10 * DAY); const of = (p) => ({ wood: storeOf(p).holds.wood ?? 0, food: meals(storeOf(p).holds), houses: G.thingsOf(p.w, L, 'homes/house').length, road: G.thingsOf(p.w, L, 'work/road').reduce((n, x) => n + x.way.cells.length, 0) }); return { a: of(a), b: of(b) }; };

/* ---- the great way ---- */
const way = (seed) => {
  const p = new Play(seed).met(); grow(p, 16); p.run(HOUR); const y = () => p.w.slices.work.way[T]; if (!y()?.to) return { bad: 'nowhere to go' }; let laid = 0; let over = 0; for (let h = 0; h < 40 * 24; h++) { p.run(HOUR); const at = people(p).filter((q) => q.plan?.slot?.startsWith('way/')).length; over = Math.max(over, at); }
  const roads = G.thingsOf(p.w, L, 'work/road'); for (const x of roads) { laid += x.way.cells.length; if (x.way.cells.some((c) => '~:='.includes(G.gridOf(p.w, L).ground[c]))) return { bad: 'a way in the water' }; if (new Set(x.way.cells).size !== x.way.cells.length) return { bad: 'a cell twice' }; } if (over > 4) return { bad: `${over} of 16 at it at once` }; if (laid < 8) return { bad: `${laid} cells in 40 days` };
  const x = roads[0]; const S = storeOf(p).at; if (G.apart2(x.way.cells[0], S) > 8) return { bad: 'it does not begin at the store' }; for (let i = 1; i < x.way.cells.length && !y().wide; i++) if (G.apart2(x.way.cells[i], x.way.cells[i - 1]) > 2) return { bad: 'a gap in it' }; return lost(p) ? { bad: lost(p) } : { laid, roads: roads.length };
};
const small = (seed) => { const p = new Play(seed).met(); grow(p, 5); p.run(4 * DAY); if (G.thingsOf(p.w, L, 'work/road').length || p.w.slices.work?.way?.[T]?.to) return { bad: 'five people began it by themselves' }; const to = ['crag', 'bog', 'water', 'tower', 'meadow', 'camp'].find((n) => { p.give('work/toward', { town: T, place: n }).run(1); return p.w.slices.work.way[T]?.to === n; }); if (!to) return { none: 1 }; p.run(HOUR); p.be(p.a); const S = storeOf(p).at; p.put(put(p.a, S)); p.run(1); const o = p.offers().find((x) => x.act.kind === 'work/way'); if (!o) return { bad: 'nothing to do at the stretch' }; p.put(heap({ wood: 4 }, o.act.on, { town: T })); p.run(1); const q = p.press('work/way'); p.run(HOUR); return q && G.thingsOf(p.w, L, 'work/road').some((x) => x.way.cells.includes(o.act.on)) ? {} : { bad: `asked for, and no road: ${JSON.stringify(q?.whyNot ?? null)}` }; };

/* ---- a town for a long time ---- */
const long = (n, days) => (seed) => {
  const p = new Play(seed).met(); grow(p, n); p.run(HOUR); let light = 0; let spare = 0; let resting = 0; let idle = 0; let missed = 0; let dry = 0; let cold = 0; let nights = 0; let trips = 0; let none = 0; let most = 0; let wrong = null; const stop = listen((w, q, r) => { if (w === p.w && r) trips++; }); const took = (w, q) => { const s = q.plan?.steps[0]; return s?.do === 'take' && q.plan.from === 'work' ? [s.at, s.what] : null; };
  const { hour } = W; W.hour = (w, l, near) => { if (w === p.w) for (const q of G.peopleIn(w, l)) { const s = took(w, q); if (s && !(w.things[s[0]]?.holds?.[s[1]] > 0)) none++; } return hour(w, l, near); };
  try {
    for (let h = 0; h < days * 24; h++) {
      p.run(HOUR); const at = G.hourOf(p.w.t); const S = storeOf(p).holds; const k = p.w.towns[T].keeps; const short = k.some((x) => (x.what === 'wood' ? (S.wood ?? 0) : x.what === 'food' ? meals(S) : 1e9) < x.n);
      if (at > 7 && at <= 18) for (const q of people(p)) { light++; const why = q.plan?.why.key ?? 'hands/idle'; const rest = /^hands\/(by-fire|idle)/.test(why); const extra = rest || /^work\/(yard|way)/.test(why); if (extra) spare++; if (rest) resting++; if (rest && short && at < 16) idle++; }
      if (at === 7 && h > 26) for (const q of people(p)) { nights++; /* whoever came in the middle of the first day is not tired that evening */ if (q.hunger) missed++; if (p.w.slices.homes?.thirsty?.[q.id]) dry++; else if (q.worn) cold++; } most = Math.max(most, people(p).filter((q) => q.plan?.slot?.startsWith('way/')).length);
      if (at === 6) { const l = people(p).filter((q) => q.plan?.from === 'work' && q.plan.steps.length); if (l.length > n) wrong = 'promises without people'; }
    }
  } finally { stop(); W.hour = hour; }
  if (people(p).length < n) wrong ??= `${n - people(p).length} are gone`; if (Object.values(p.w.squads).length) wrong ??= 'a squad by itself'; if (most > Math.max(1, n / 4) || (n < 12 && most)) wrong ??= `${most} at the great way`; const l = lost(p); const out = { rest: (100 * resting) / light, spare: (100 * spare) / light, idle: (100 * idle) / light, missed, dry: (100 * dry) / nights, cold: (100 * cold) / nights, none: (100 * none) / trips };
  return { ...out, bad: wrong ?? l ?? (missed ? `${missed} meals missed` : out.idle > 1 ? `${out.idle.toFixed(1)}% at rest while something was short` : out.dry + out.cold > 1 ? `${out.dry.toFixed(1)}% dry and ${out.cold.toFixed(1)}% cold nights` : out.none > 1 ? `${out.none.toFixed(1)}% of trips find nothing` : n === 30 && out.rest > 70 ? `${out.rest.toFixed(0)}% at rest` : n > 4 && out.spare < 10 ? `${out.spare.toFixed(0)}% spare` : n === 2 && out.spare < 1 ? 'no spare hour' : null) ?? undefined };
};
const spoken = (l) => { const of = (k) => l.map((x) => x[k] ?? 0); const m = (k) => of(k).reduce((a, b) => a + b, 0) / l.length; return `at rest ${m('rest').toFixed(0)}% of the daylight, ${Math.max(...of('rest')).toFixed(0)}% at most; that and what waits, the yard and the great way, ${m('spare').toFixed(0)}%, ${Math.max(...of('spare')).toFixed(0)}% at most and ${Math.min(...of('spare')).toFixed(0)}% at least; at rest while something was short ${m('idle').toFixed(1)}%; nights without water ${m('dry').toFixed(1)}%, cold ${m('cold').toFixed(1)}%; ${of('missed').reduce((a, b) => a + b, 0)} meals missed; ${m('none').toFixed(1)}% of trips for nothing.`; };

/* ---- time ---- */
const speed = (n) => (seed) => { const p = new Play(seed).met(); grow(p, n); p.run(DAY); const t = performance.now(); p.away(7 * 24); const ms = performance.now() - t; return ms > (n > 200 ? 10_000 : 2500) ? { bad: `${Math.round(ms)} ms` } : { ms }; };
const nearTick = (seed) => { const p = new Play(seed).met(); grow(p, 120); p.run(DAY).watch(); p.to(9); const t = performance.now(); p.run(2 * HOUR); const ms = (performance.now() - t) / (2 * HOUR); return ms > 0.2 ? { bad: `${ms.toFixed(3)} ms` } : { ms }; };

const least = (l, k) => middle(l.filter((x) => x[k] !== undefined).map((x) => x[k]));
const LIST = [
  ['time: a week away with 120 people, under 2.5 s', 3, speed(120), (l) => `half of them ${Math.round(least(l, 'ms'))} ms.`],
  ['time: a week away with 400 people, under 10 s', 1, speed(400), (l) => `${Math.round(least(l, 'ms'))} ms.`],
  ['time: a tick near 120 people, under 0.2 ms', 3, nearTick, (l) => `half of them ${least(l, 'ms')?.toFixed(3)} ms.`],
  ['a town of 8 told 24 wood and 20 meals has them by the third evening', 100, told, (l) => `half of them after ${least(l, 'h')} hours.`],
  ['the numbers: by people, the player\'s own stay, nonsense does nothing', 6, defaults],
  ['two people and one heap of two loads', 24, oneHeap],
  ['16 wood by the landing stay there until something crosses', 24, landing],
  ['two towns that each have what the other lacks, far', 24, towns(false), legs], ['two towns that each have what the other lacks, near', 6, towns(true), legs],
  ['two towns alike haul nothing', 12, alike], ['through the shallows with one load at most', 24, shallows, (l) => `${l.reduce((n, x) => n + (x.walks ?? 0), 0)} walks.`],
  ['a haul of four loads: a backpack, a sack, two arms', 6, gear], ['a yoke by hand', 12, yoke], ['a yoke for one in eight', 8, yokes],
  ['nobody stands about while something is short', 9, standing, (l) => `${Math.max(...l.map((x) => x.long ?? 0))} ticks at most.`],
  ['a copy at any moment, near', 4, copy(true)], ['a copy at any moment, far', 6, copy(false)],
  ['the great way of 16 people, 40 days', 10, way, (l) => `${least(l, 'laid')} cells, half of them.`], ['a small town lays it only when told', 12, small],
  ['30 people for 64 days', 40, long(30, 64), spoken], ['two people for 16 days', 24, long(2, 16), spoken], ['four people for 16 days', 24, long(4, 16), spoken], ['twelve people for 24 days', 16, long(12, 24), spoken], ['40 people for 24 days', 8, long(40, 24), spoken],
  ['near and far, 10 days of twelve people', 4, alike2, (l) => l.map((x) => `${JSON.stringify(Object.values(x.a ?? {}))}/${JSON.stringify(Object.values(x.b ?? {}))}`).join(' ')],
];
await rows(import.meta.url, LIST);

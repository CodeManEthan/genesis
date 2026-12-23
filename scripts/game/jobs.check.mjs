// The rules of `jobs`: how somebody gets good, what a town of thirty comes to, rough and sound, what only a master makes.
// `node scripts/game/jobs.check.mjs [part of a row's name]`, after a build.
// `node scripts/game/jobs.check.mjs touch 30 [folder for pictures]`: the page alone, by one thumb at 390 x 844, in so many valleys.
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isMainThread } from 'node:worker_threads';
import { onePage } from './one-page.mjs';
import { DAY, G, HOUR, L, Play, WIDE, heap, middle, rows } from './play.mjs';

const T = 't2'; const JOBS = G.JOBS; const J = G.offers.jobs; const of = (p, kind) => G.thingsOf(p.w, L, kind); const pts = (q, j) => q.practice[j] ?? 0; const level = (q, j) => (pts(q, j) >= 288 ? 2 : pts(q, j) >= 48 ? 1 : 0);
const put = (who, at) => ['life', { do: 'move', who, land: L, at }]; const near = (a, b, d) => G.apart2(a, b) <= d;
const more = (p, n, at = p.store().at, town = T) => { const from = p.w.next; for (let i = 0; i < n; i++) p.put(['life', { do: 'join', name: `Reed ${i}`, born: -400, look: i, trait: G.TRAITS[i % 3], land: L, at, town }]); return Array.from({ length: n }, (_, i) => `p${from + i}`); };
const knows = (p, who, job, points) => p.give('jobs/knows', { who, job, points }, 'u0'); const wait = (who, ticks = 9e6) => ['hands', { do: 'plan', who, plan: { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'wait', ticks }], gone: 0, start: 0 } }];

/* ---- a stand-in for `work`, until it is there: everybody does their own job by day, and learns beside whoever is better if that is no detour ---- */
const need = { forager: 1800, fisher: 2200, hunter: 3000 };
/** How many the yard takes: two, as in the brief of `work`. The rows about the next master give every builder work, so that they measure learning and not who gets the place. */
let yard = 2;
const placesOf = new WeakMap();
function berries(w, S) { let l = placesOf.get(S); if (l) return l; const g = G.gridOf(w, S.land).ground; l = []; for (let c = 0; c < g.length; c++) if (g[c] === 'w' && G.apart2(c, S.at) <= 500 && G.sideOf(w, S.land, c) === G.sideOf(w, S.land, S.at) && G.reach(w, S.land, c, S.at)) l.push(c); l.sort((a, b) => G.apart2(a, S.at) - G.apart2(b, S.at) || a - b); placesOf.set(S, l = l.filter((_, i) => i % 5 === 0).slice(0, 24)); return l; }
function workNext(w, p) {
  const h = G.hourOf(w.t); const S = w.things[G.offers.life.storeOf(w, p.id)]; if (h < 6 || h >= 17 || G.loads(p.load) || p.pulls || p.by || !S || !G.isGrown(w, p) || G.sideOf(w, L, S.at) !== G.sideOf(w, L, G.placeOf(w, p))) return null;
  const n = G.peopleOf(w, p.town).length; const has = S.holds ?? {}; let job = J.jobOf(w, p.id); if (!job) return null; const plan = (key, steps, slot) => ({ from: 'hands', why: { key }, steps, gone: 0, start: G.placeOf(w, p), slot });
  if (G.feeds(has) < 4 * n && job === 'builder') job = 'forager';
  if (job === 'builder') {
    if (level(p, 'builder')) for (const x of G.thingsOf(w, L, 'homes/house')) if (x.n.grade === 'rough' && !G.peopleIn(w, L).some((q) => q.plan?.slot === `mend/${x.id}`)) return plan('jobs/mending', [{ do: 'go', to: x.at }, { do: 'act', act: { kind: 'jobs/mend', on: x.id, need: 3200, trade: 'builder' } }], `mend/${x.id}`);
    if ((has.wood ?? 0) < 12) return null; // `hands` fells, below twelve
    if (G.peopleIn(w, L).filter((q) => q !== p && q.plan?.slot === 'yard').length >= yard) return null;
    return plan('hands/idle', [...(near(G.placeOf(w, p), S.at, 9) ? [] : [{ do: 'go', to: S.at }]), { do: 'act', act: { kind: 'work/yard', on: S.at, need: 900, own: 1, trade: 'builder' } }], 'yard');
  }
  if (G.feeds(has) >= 32 * n) return null; const kind = { fisher: 'jobs/reach', hunter: 'jobs/run' }[job]; const spots = kind ? G.thingsOf(w, L, kind).map((x) => [x.at, x.id, kind === 'jobs/reach' ? x.n.left : Math.floor(x.n.left / 3)]) : berries(w, S).map((c) => [c, c, 9]);
  const others = G.peopleIn(w, L).filter((q) => q !== p && q.plan); let best = null; let bd = Infinity; const mine = level(p, job); const teachers = others.filter((q) => level(q, job) > mine).map((q) => { const s = q.plan.steps.find((x) => x.do === 'act'); return s && (typeof s.act.on === 'string' ? w.things[s.act.on]?.at : s.act.on); }).filter((c) => c !== undefined && c !== null && c !== false);
  for (const [c, on, left] of spots) { const slot = `${job}/${on}`; const taken = others.filter((q) => q.plan.slot === slot).length; if (left - taken * 2 < 1 || taken >= 3 || G.sideOf(w, L, c) !== G.sideOf(w, L, S.at)) continue; let d = 2 * G.cost(w, L, S.at, c) / 100 + 2 * need[job]; if (teachers.some((x) => near(x, c, 72))) d *= 0.75; if (d < bd) { bd = d; best = [c, on, slot, Math.min(2, left - taken * 2)]; } }
  if (!best) return null; const act = { kind: { forager: 'hands/forage', fisher: 'jobs/line', hunter: 'jobs/snare' }[job], on: best[1], need: need[job], own: 1, trade: job };
  return plan(job === 'forager' ? 'hands/gather' : job === 'fisher' ? 'jobs/fishing' : 'jobs/snaring', [{ do: 'go', to: best[0] }, ...Array.from({ length: best[3] }, () => ({ do: 'act', act })), { do: 'go', to: S.at }, ...['food', 'meat', 'oil', 'hide'].map((what) => ({ do: 'put', at: S.id, what, n: 9 }))], best[2]);
}
const withWork = (f) => { const { part } = G.PARTS.work; const had = part.next; part.next = workNext; try { return f(); } finally { part.next = had; } };
const thirty = (seed) => { const p = new Play(seed).met(); more(p, 28); p.store().holds.food = 60; p.bag.flow = {}; p.start = p.count = undefined; return p; };
const stock = (p) => { const n = {}; const add = (g) => { for (const k in g ?? {}) n[k] = (n[k] ?? 0) + g[k]; }; for (const x of Object.values(p.w.things)) add(x.holds); for (const q of Object.values(p.w.people)) add(q.load); return n; };

/* ---- a town of thirty, 64 days ---- */
const town = (seed) => withWork(() => {
  const p = thirty(seed); const was = stock(p); let bad = ''; let start = new Map(); let hunters = 0; let days = 0; let share = 0; const none = {}; let teach = 0;
  for (let h = 0; h < 64 * 24 && !bad; h++) {
    p.run(HOUR); const dawned = G.hourOf(p.w.t) === 7 || G.hourOf(p.w.t) === 6; // a far land closes its hour within half an hour
    for (const q of G.peopleOf(p.w)) { const now = JSON.stringify(q.practice); const old = start.get(q.id); if (old !== undefined && old !== now && !dawned) bad = `practice changed at ${G.hourOf(p.w.t)}`; start.set(q.id, now); for (const j of JOBS) if (!Number.isInteger(pts(q, j)) || pts(q, j) < 0 || pts(q, j) > 384) bad = `${j} ${pts(q, j)}`; }
    if (G.hourOf(p.w.t) === 12 && h > 24 * 8) { const l = G.peopleOf(p.w); const by = Object.fromEntries(JOBS.map((j) => [j, 0])); for (const q of l) { let best = null; for (const j of JOBS) if (pts(q, j) > (best ? pts(q, best) : 0)) best = j; if (best) by[best]++; } days++; hunters += by.hunter; share = Math.max(share, Math.max(...Object.values(by)) / l.length); for (const j of JOBS) if (!by[j]) none[j] = (none[j] ?? 0) + 1; }
  }
  const now = stock(p); for (const g of G.GOODS) if ((now[g] ?? 0) - (was[g] ?? 0) !== (p.bag.flow[g] ?? 0)) bad ||= `${g}: ${(now[g] ?? 0) - (was[g] ?? 0)} there, ${p.bag.flow[g] ?? 0} counted`;
  const l = G.peopleOf(p.w); const last = Object.fromEntries(JOBS.map((j) => [j, l.filter((q) => { let b = null; for (const k of JOBS) if (pts(q, k) > (b ? pts(q, b) : 0)) b = k; return b === j; }).length])); const houses = of(p, 'homes/house'); if (p.bag.refused.length) bad ||= `refused ${JSON.stringify(p.bag.refused[0]).slice(0, 160)}`;
  return { bad: bad || undefined, hunters: hunters / days, empty: JOBS.filter((j) => !last[j]), share, rough: houses.filter((x) => x.n.grade === 'rough').length, houses: houses.length, masters: l.filter((q) => JOBS.some((j) => level(q, j) === 2)).length, good: l.filter((q) => JOBS.some((j) => level(q, j))).length, people: l.length };
});

/* ---- one person at one job ---- */
const days = (seed) => { // full days by hand: ten hours of ticks at the trade, nothing else
  const p = new Play(seed).met(); const [a] = more(p, 1); let good = 0; let master = 0; let prev = 0; for (let d = 1; d <= 75; d++) { p.w.people[a].today = { fisher: 7200 }; const e = G.PARTS.jobs.part.dawn(p.w, L).find((x) => x.do === 'person' && x.who === a && x.set.practice); if (e) p.w.people[a].practice = e.set.practice; const n = pts(p.w.people[a], 'fisher'); if (n < prev) return { bad: 'lost at work' }; prev = n; if (!good && n >= 48) good = d; if (!master && n >= 288) master = d; }
  return !good || good > 5 || master < 50 || master > 70 ? { bad: `good after ${good}, master after ${master}`, good, master } : { good, master };
};
const beside = (seed) => { // the same beside somebody better, by the real hours: at a line, from morning to evening
  const p = new Play(seed).met(); const x = of(p, 'jobs/reach')[0] ?? (p.run(HOUR), of(p, 'jobs/reach')[0]); const [a, b, c] = more(p, 3, x.at); const y = of(p, 'jobs/reach').find((r) => !near(r.at, x.at, 72)) ?? x; knows(p, b, 'fisher', 300); p.watch(); p.to(7); const act = { kind: 'work/none', on: x.id, need: 9e6, own: 1, trade: 'fisher' };
  p.put(put(c, y.at)); for (const i of [a, b, c]) p.put(['hands', { do: 'plan', who: i, plan: { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'act', act }], gone: 0, start: 0 } }]); p.run(10 * HOUR - 5); for (const i of [a, b, c]) p.put(wait(i)); p.to(6); p.run(2);
  const [q, r] = [a, c].map((i) => pts(p.p(i), 'fisher')); return q >= 2 * r - 1 && q <= 2 * r + 1 && r > 0 ? { q, r } : { bad: `${q} beside, ${r} alone` };
};
const fading = (seed) => { const p = new Play(seed).met(); const [a, b, c] = more(p, 3); p.run(1); const set = (i, practice, today) => { p.w.people[i].practice = practice; p.w.people[i].today = today; }; set(a, { builder: 300, fisher: 49, hunter: 20 }, { forager: 5000 }); set(b, { builder: 300 }, {}); set(c, { builder: 300, fisher: 60 }, { builder: 5000, fisher: 100 }); G.apply(p.w, 'jobs', G.PARTS.jobs.part.dawn(p.w, L), p.bag);
  const got = JSON.stringify([a, b, c].map((i) => p.w.people[i].practice)); return got === JSON.stringify([{ builder: 297, fisher: 48, hunter: 20, forager: 8 }, { builder: 300 }, { builder: 303, fisher: 57 }]) ? {} : { bad: got }; };

/* ---- teaching ---- */
/** Builders only: how long until there is another master. */
const next = (alive) => (seed) => withWork(() => { yard = 99; try { return nextOf(alive, seed); } finally { yard = 2; } });
const nextOf = (alive, seed) => {
  const p = thirty(seed); const [b] = more(p, 1); p.run(1); knows(p, b, 'builder', 330); p.run(1); const others = new Set([b]); if (!alive) { p.run(4 * DAY); p.put(['life', { do: 'die', who: b, how: { key: 'jobs/drank' } }]); p.run(2 * HOUR); if (!p.w.news.some((n) => n.say.key === 'jobs/lost-builder')) return { bad: 'nobody was told' }; }
  for (let d = 0; d < 160; d++) { p.store().holds.wood = Math.max(p.store().holds.wood ?? 0, 60); p.run(DAY); if (G.peopleOf(p.w).some((q) => !others.has(q.id) && level(q, 'builder') === 2)) return { day: Math.floor(p.w.t / DAY) }; } return { bad: 'none within 160 days' };
};

/* ---- rough and sound ---- */
const site = (p, at, wood) => { const id = `x${p.w.next}`; p.put(['homes', { do: 'thing', kind: 'homes/site', land: L, at, more: { town: T, holds: { wood }, room: 12, n: { built: 12 - wood }, shut: [at, at + 1, at - 1, at + WIDE, at - WIDE], door: at + WIDE - 1 } }]); return id; };
const plot = (p) => { more(p, 3); for (let i = 0; i < 3 && !(p.w.slices.homes?.spots?.[T] >= 0); i++) p.run(HOUR - (p.w.t % HOUR) + 1); for (const x of of(p, 'homes/site')) p.put(['homes', { do: 'gone', id: x.id }]); return p.w.slices.homes?.spots?.[T] ?? -1; };
const grades = (seed) => {
  const p = new Play(seed).met(); const c = plot(p); if (c < 0) return { none: 1 }; const got = [];
  for (const [many, good] of [[1, 0], [4, 1], [5, 1], [1, 1]]) { // how many build, and how many of them are good at it
    p.watch(); const l = more(p, many, G.stand(p.w, L, c + 3 * WIDE)); for (const i of l.slice(0, good)) knows(p, i, 'builder', 60); p.to(8); p.run(5); for (const x of of(p, 'homes/site')) p.put(['homes', { do: 'gone', id: x.id }]); const id = site(p, c, 6); for (const q of G.peopleOf(p.w)) if (!l.includes(q.id)) p.put(wait(q.id));
    const stand = G.stand(p.w, L, c); const toil = l.map((i) => ['homes', { do: 'plan', who: i, plan: { from: 'homes', why: { key: 'homes/building' }, steps: Array.from({ length: 6 }, () => ({ do: 'act', act: { kind: 'homes/build', on: id, need: 800, trade: 'builder' } })), gone: 0, start: 0 } }]); for (const i of l) { p.put(put(i, stand)); p.set(i, { hunger: 0, worn: false, health: 10 }); } p.put(...toil);
    for (let t = 0; t < 9000 && p.w.things[id]; t++) p.run(1); const h = of(p, 'homes/house').find((x) => x.at === c); if (!h) return { bad: `${many}: never up` }; got.push(`${h.n.grade} ${h.beds}`);
    if (many === 1 && good === 0) { // and made sound: not by a beginner, and by somebody good in a third of the ticks
      p.be(l[0]); if (p.offer('jobs/mend')) return { bad: 'a beginner may mend' }; if (!p.offers().some((o) => o.act.kind === 'jobs/mend' && o.whyNot)) return { bad: 'nobody says why not' }; knows(p, l[0], 'builder', 60); p.run(1); const wood = stock(p).wood; const from = p.w.t; if (!p.press('jobs/mend')) return { bad: 'no button to mend' }; const x = p.w.things[h.id]; const ticks = p.w.t - from;
      if (x.n.grade !== 'sound' || x.beds !== 3) return { bad: `mended: ${x.n.grade} ${x.beds}` }; if (ticks > 3200 * 1.5) return { bad: `${ticks} ticks to mend` }; void wood; }
    p.put(['homes', { do: 'gone', id: h.id }]); for (const i of l) p.put(['life', { do: 'leave', who: i, how: { key: 'jobs/drank' } }]); if (!p.me) p.run(1); p.watch();
  }
  return got.join() === 'rough 2,sound 3,rough 2,sound 3' ? {} : { bad: got.join() };
};

/* ---- what only a master makes ---- */
const TOPS = { draught: ['forager', { food: 1 }], well: ['builder', { stone: 6 }], bow: ['hunter', { wood: 1, hide: 1 }], boat: ['fisher', { wood: 10, hide: 2 }], net: ['fisher', { withies: 6 }], longhouse: ['builder', { wood: 28 }] };
const tops = (seed) => {
  const p = new Play(seed).met(); p.run(HOUR); p.to(8); const S = p.store(); for (const who of [p.a, p.b]) p.put(['life', { do: 'leave', who, how: { key: 'jobs/drank' } }]); const seen = []; // nobody else is there to burn any of it
  for (const [what, [job, cost]] of Object.entries(TOPS)) {
    const kind = `jobs/${what}`; p.to(8); const [m, b] = more(p, 2, S.at); const reach = of(p, 'jobs/reach').filter((x) => G.sideOf(p.w, L, x.at) === G.sideOf(p.w, L, S.at))[0]; let spots = [S.at]; if (what === 'net') spots = [reach.at];
    if (what === 'boat') spots = of(p, 'jobs/reach').map((x) => x.at); if (what === 'longhouse' || what === 'well') { spots = []; for (let i = 0; i < WIDE * G.HIGH; i += 1) if (G.gridOf(p.w, L).ground[i] === '.' && G.openAt(p.w, L, i) && G.sideOf(p.w, L, i) === G.sideOf(p.w, L, S.at) && !near(i, S.at, 36) && near(i, S.at, 900)) spots.push(i); }
    let ok = false; let why = 'not offered'; const down = what === 'draught' ? more(p, 1, S.at)[0] : null;
    for (const at of spots) {
      p.put(put(b, at), put(m, at)); if (down) { p.put(put(down, at), ['life', { do: 'hurt', who: down, n: 9, how: { key: 'jobs/drank' } }]); } const id = `x${p.w.next}`; p.put(heap(cost, what === 'longhouse' ? at - 2 * WIDE : at)); p.be(b).give('world/be', m, 'u2').run(1); p.set(m, { practice: {} }); // a beginner: they see it, are told why not, and cannot begin it
      const o = p.offers().find((x) => x.act.kind === kind); if (!o || (o.whyNot && !o.whyNot.key.startsWith('jobs/only-'))) { p.put(['hands', { do: 'gone', id }]); why = o?.whyNot?.key ?? why; continue; } if (!o.whyNot) return { bad: `${what}: a beginner may` };
      p.give('world/act', o.act).run(200); if (Object.keys(p.w.done).some((k) => k.includes(kind))) return { bad: `${what}: a beginner began it` };
      p.set(m, { practice: { [job]: 300 } }).be(m); p.set(m, { by: 'u1' }); p.set(b, { by: null }); G.forget(p.w); p.run(1); p.be(b).be(m); for (const i of [m, b]) p.set(i, { hunger: 0, health: 10, down: null, worn: false }); p.put(wait(b)); const mine = p.offer(kind); if (!mine || (mine.make === 'spot' && p.spot(mine) === null)) { p.put(['hands', { do: 'gone', id }]); why = p.offers().find((x) => x.act.kind === kind)?.whyNot?.key ?? 'gone'; continue; }
      if (what !== 'bow' && what !== 'draught') { /* half of it, and the master is gone: it does not move, and another goes on */ p.send(mine).run(200); p.give('world/stop', 0).run(1); const k = Object.keys(p.w.done).find((x) => x.includes(kind)); const half = p.w.done[k]; p.run(300); if (!half || p.w.done[k] !== half) return { bad: `${what}: ${half} and then ${p.w.done[k]}` }; p.w.done[k] = mine.act.need * 100 - 6000; }
      const things = of(p, kind).length; const flow = { ...p.bag.flow }; p.press(kind, undefined, 20_000);
      if (what === 'draught') { if (p.p(down).down !== null || p.p(down).health !== 3) return { bad: `health ${p.p(down).health}` }; } else if (what === 'bow') { if (p.p(m).hand !== 'bow') return { bad: 'no bow' }; } else { if (of(p, kind).length !== things + 1 || of(p, kind).at(-1).n.grade !== 'fine') return { bad: `${what}: nothing there` }; }
      for (const [g, n] of Object.entries(cost)) if (g !== 'food' && (flow[g] ?? 0) - (p.bag.flow[g] ?? 0) !== n) return { bad: `${what}: ${(flow[g] ?? 0) - (p.bag.flow[g] ?? 0)} ${g}` };
      if (what === 'boat') { const side = G.sideOf(p.w, L, p.at(m)); if (!p.press('jobs/row')) return { bad: 'nobody can row it' }; if (G.sideOf(p.w, L, p.at(m)) === side) return { bad: 'rowed nowhere' }; if (!p.press('jobs/row') || G.sideOf(p.w, L, p.at(m)) !== side) return { bad: 'not back' }; }
      ok = true; break;
    }
    if (p.bag.refused.length) return { bad: `${what}: refused ${JSON.stringify(p.bag.refused[0]).slice(0, 200)}` }; if (!ok) { if (what === 'boat' && why === 'jobs/no-shore') { seen.push('no boat'); continue; } return { bad: `${what}: ${why}` }; } seen.push(what); for (const i of [m, b, down]) if (i) p.put(['life', { do: 'leave', who: i, how: { key: 'jobs/drank' } }]); p.watch();
  }
  return { seen };
};

/* ---- the rest ---- */
/** Everybody at a trade for the whole of ten days, near and far: practice hangs on the hours alone. */
const farNear = (seed) => withWork(() => { const run = (isNear) => { const p = thirty(seed); if (isNear) p.watch(); p.run(10 * DAY); return p.w.people; }; const [a, b] = [run(true), run(false)]; let most = 0; const sums = [0, 0]; for (const i in a) if (b[i]) for (const j of JOBS) { most = Math.max(most, Math.abs(pts(a[i], j) - pts(b[i], j))); sums[0] += pts(a[i], j); sums[1] += pts(b[i], j); } return { most, off: Math.abs(sums[0] - sums[1]) / Math.max(1, sums[0]) }; });
const steady = (seed) => { // the same work, hour for hour, in a near and a far land
  const run = (isNear) => { const p = new Play(seed).met(); p.run(HOUR); const x = of(p, 'jobs/reach')[0]; const l = more(p, 6, x.at); knows(p, l[0], 'fisher', 300); knows(p, l[1], 'fisher', 60); p.run(1); for (const i of l) p.put(wait(i)); if (isNear) p.watch(); for (let d = 0; d < 10; d++) { p.to(7); p.run(HOUR / 2 + 20); for (const i of l) { p.set(i, { hunger: 0, worn: false, health: 10, down: null }); p.put(put(i, x.at), ['hands', { do: 'plan', who: i, plan: { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'act', act: { kind: 'work/none', on: x.id, need: 9e6, own: 1, trade: 'fisher' } }], gone: 0, start: 0 } }]); } p.to(17); p.run(HOUR / 2 + 20); for (const i of l) p.put(wait(i)); } p.to(7); p.run(HOUR); return l.map((i) => JOBS.map((j) => pts(p.p(i), j))); };
  const [a, b] = [run(true), run(false)]; let most = 0; a.forEach((q, i) => { most = Math.max(most, Math.abs(q[2] - b[i][2])); }); // the trade they are kept at: what they turn to of an evening is their own choice return most > 6 ? { bad: `${most} points apart, ${JSON.stringify([a, b])}`, most } : { most };
};
const dawnTime = (seed) => { const p = new Play(seed).met(); const l = more(p, 398); p.run(1); l.forEach((i, k) => { p.w.people[i].practice = { [JOBS[k % 4]]: (k * 13) % 380 }; p.w.people[i].today = { [JOBS[k % 4]]: 6000, [JOBS[(k + 1) % 4]]: 900 }; }); const t = []; for (let k = 0; k < 7; k++) { const s = performance.now(); const e = G.PARTS.jobs.part.dawn(p.w, L); t.push(performance.now() - s); if (e.length < 300) return { bad: `${e.length} effects` }; } const ms = middle(t); return ms > 5 ? { bad: `${ms.toFixed(1)} ms`, ms } : { ms }; };
const asked = (seed) => {
  const p = new Play(seed).met(); p.run(1); p.be(p.a); const bads = [null, 7, 'x', {}, { who: 'p99999', job: 'fisher' }, { who: p.a, job: 'king' }, { who: p.a }, { who: p.a, job: 'fisher', points: 9 }]; const text = () => JSON.stringify([p.p(p.a).practice, p.p(p.b).practice, p.p(p.a).aim, p.p(p.b).aim]); const was = text();
  for (const d of bads.slice(0, 7)) { p.give('jobs/aim', d); p.give('jobs/stow', d); } for (const d of bads) p.give('jobs/knows', d); for (const n of [0, -4, 1.5, 'a']) p.give('jobs/knows', { who: p.a, job: 'fisher', points: n }, 'u0'); p.run(2); if (text() !== was || p.bag.refused.length) return { bad: 'nonsense did something' };
  p.give('jobs/aim', { who: p.b, job: 'hunter' }).run(1); if (p.p(p.b).aim !== 'hunter' || J.jobOf(p.w, p.b) !== 'hunter') return { bad: 'not taken up' }; knows(p, p.b, 'hunter', 500).run(1); if (pts(p.p(p.b), 'hunter') !== 384 || J.level(p.w, p.b, 'hunter') !== 2) return { bad: 'knows too much' }; p.run(3 * DAY); if (p.p(p.b).aim !== 'hunter') return { bad: 'it did not hold' };
  if (!p.p(p.a).aim) return { bad: 'nothing taken up by themselves' }; const own = p.p(p.a).aim; p.give('jobs/aim', { who: p.a, job: own }).run(1); knows(p, p.a, own, 60).run(DAY * 2); if (p.p(p.a).aim !== own) return { bad: 'what was asked for went again' }; p.give('jobs/aim', { who: p.a, job: null }).run(DAY + HOUR); return p.p(p.a).aim === null ? {} : { bad: 'taken up again though good' };
};
const spots = (seed) => { const p = new Play(seed).met(); p.run(HOUR); const s = p.w.lands[L].survey.places; const r = of(p, 'jobs/reach'); const m = of(p, 'jobs/run'); const close = (l, d) => l.some((x, i) => l.some((y, k) => k > i && near(x.at, y.at, d - 1))); if (close(r, 49) || close(m, 169)) return { bad: 'too near each other' }; if (m.some((x) => near(x.at, s.home, 129))) return { bad: 'game by the house' }; const side = r.filter((x) => G.sideOf(p.w, L, x.at) === 'h').length; return !side || !m.length ? { bad: `${side} by the water at home, ${m.length} with game` } : { r: r.length, m: m.length, near: Math.sqrt(G.apart2(r[0].at, s.home)) }; };
const fill = (seed) => { // by its button until nothing is left, and what the morning brings back
  const p = new Play(seed).met(); p.run(HOUR); p.to(7); for (const [kind, act, from, back, load, good] of [['jobs/reach', 'jobs/line', 6, 2, 1, 'food'], ['jobs/run', 'jobs/snare', 12, 4, 3, 'meat']]) { const x = of(p, kind)[0]; const [a] = more(p, 1, x.at); p.be(a); let n = 0; for (; n < 9; n++) { p.w.people[a].load = {}; p.set(a, { hunger: 0, worn: false, health: 10, down: null }); if (!p.press(act, undefined, 60)) break; for (const k in p.w.done) if (k.includes(act)) p.w.done[k] = 1e9; p.run(3); if (p.p(a).load[good] !== 1) return { bad: `${n}: ${JSON.stringify(p.p(a).load)}` }; }
    if (n !== from / load || p.w.things[x.id].n.left !== 0) return { bad: `${n} loads, ${p.w.things[x.id].n.left} left` }; const o = p.offers().find((q) => q.act.kind === act); p.w.people[a].load = {}; if (!o) return { bad: 'nothing says why not' }; p.to(6); p.run(2); if (p.w.things[x.id].n.left !== back) return { bad: `${p.w.things[x.id].n.left} came back` }; p.to(7); } return {};
};
/** What was found by reading: a death at dawn is told, begun work goes on a step beside it, nothing in the way throws it away, one town asks nobody of another, wood by the net is no fish, and nobody is rowed over dry land. */
const found = (seed) => {
  const p = new Play(seed).met(); p.run(HOUR); const kill = p.b; knows(p, kill, 'builder', 300).run(1); p.to(5); p.run(DAY); if (!Object.values(p.w.slices.jobs.top).some((m) => m.builder?.length)) return { bad: 'the master is not written down' }; p.to(5); for (const x of Object.values(p.w.things)) if (x.holds) x.holds = {}; const told = () => JSON.stringify(p.w.news ?? []).includes('jobs/lost-builder');
  p.w.people[kill].health = 1; p.w.people[kill].hunger = 9; p.run(2 * HOUR); if (p.w.people[kill]) { p.put(['life', { do: 'die', who: kill, how: { key: 'life/starved' } }]); p.to(6); p.run(HOUR + 1); } if (!told()) return { bad: 'nobody is told that the master is gone' };
  const q = new Play(seed).met(); q.run(HOUR); const g = G.gridOf(q.w, L).ground; knows(q, q.a, 'builder', 300).run(1); q.to(8); const c = q.near(q.store().at, (x) => [-2, -1, 0, 1, 2].every((d) => [-WIDE, 0, WIDE].every((e) => g[x + d + e] === '.' && G.openAt(q.w, L, x + d + e))) && G.apart2(x, q.store().at) > 40); if (c < 0 || c === undefined) return {};
  q.put(put(q.a, c), heap({ stone: 6 }, c + WIDE * 2)); q.be(q.a); const key = `${L}|jobs/well|${c}`; q.w.done[key] = 40000; q.put(put(q.a, c + 2)); q.run(1); q.w.people[q.a].u = ((c + 2) % WIDE) * 4096 + 2048; const o = q.offers().find((x) => x.act.kind === 'jobs/well'); if (!o || o.act.on !== c) return { bad: `the well goes on at ${o?.act.on} and not at ${c}` };
  q.w.done[key] = 479900; const wall = []; for (const [du, dv] of [[1, 1], [-1, 1], [1, 0], [-1, 0], [0, 1], [0, 0]]) wall.push(['hands', { do: 'thing', kind: 'hands/lying', land: L, at: c + dv * WIDE + du, more: { n: { what: 'spear' } } }]); const part = G.PARTS.jobs.part; q.put(...wall); if (part.ready(q.w, q.p(q.a), o.act)) return { bad: 'the well is ready with no ground for it' };
  const [far] = more(q, 1, c); q.w.towns.t999 = { ...structuredClone(q.w.towns[T]), id: 't999', name: 'Elsewhere' }; q.p(far).town = 't999'; q.give('jobs/aim', { who: far, job: 'hunter' }).run(1); if (q.p(far).aim === 'hunter') return { bad: 'somebody of another town did as they were asked' }; q.p(far).town = T; delete q.w.towns.t999; q.give('jobs/aim', { who: far, job: 'hunter' }).run(1); if (q.p(far).aim !== 'hunter') return { bad: 'somebody of the same town did not' };
  const r = of(q, 'jobs/reach')[0]; q.put(['jobs', { do: 'thing', kind: 'jobs/net', land: L, at: r.at, more: { town: T, n: { grade: 'fine' } } }], ['hands', { do: 'thing', kind: 'hands/heap', land: L, at: r.at, more: { town: T, holds: { wood: 8 } } }]); const e = part.dawn(q.w, L).find((x) => x.do === 'goods' && x.what === 'food'); return e?.n === 8 ? {} : { bad: `${e?.n} food at a net with wood by it` };
};
const avg = (l, f) => l.reduce((n, x) => n + (f(x) || 0), 0) / Math.max(1, l.length);
const word = process.argv[2];
if (word !== 'touch' && word !== 'by the keys') await rows(import.meta.url, [
  ['fish and game are laid out', 100, spots, (l) => `${Math.min(...l.map((x) => x.r ?? 0))} to ${Math.max(...l.map((x) => x.r ?? 0))} by the water, ${Math.min(...l.map((x) => x.m ?? 0))} to ${Math.max(...l.map((x) => x.m ?? 0))} with game, the nearest water ${middle(l.map((x) => x.near ?? 0)).toFixed(0)} cells from home`],
  ['fished and snared empty, and back by morning', 6, fill], ['one job all day, alone', 3, days, (l) => `good after ${l[0].good} days, master after ${l[0].master}`], ['a day beside somebody better', 6, beside, (l) => `${l[0].q} points, ${l[0].r} alone`], ['fading', 2, fading], ['asked to take something up, and nonsense', 6, asked],
  ['rough and sound, by one and by several, and made sound', 6, grades], ['what only a master makes', 8, tops, (l) => `${l.filter((x) => x.seen?.includes('no boat')).length} without a shore for a boat`], ['what was found by reading', 6, found], ['the same work near and far, ten days', 4, steady, (l) => `${Math.max(...l.map((x) => x.most ?? 0))} points apart at most`],
  ['thirty by themselves near and far, ten days', 2, farNear, (l) => `the town learns ${(100 * Math.max(...l.map((x) => x.off))).toFixed(0)} in 100 apart, one person ${Math.max(...l.map((x) => x.most))} points: they choose other work (only written down)`], ['a dawn with 400 people', 2, dawnTime, (l) => `${Math.max(...l.map((x) => x.ms ?? 0)).toFixed(1)} ms of 5`],
  ['thirty people, 64 days', 40, town, (l) => { const few = l.filter((x) => x.empty?.length).length; const h = avg(l, (x) => x.hunters); const r = l.reduce((n, x) => n + x.rough, 0); const all = l.reduce((n, x) => n + x.houses, 0); const over = Math.max(...l.map((x) => x.share)); if (h < 3 || few > l.length / 10 || over > 0.6 || r > all / 10) { process.exitCode = 1; } return `${h < 3 || few > l.length / 10 || over > 0.6 || r > all / 10 ? 'OVER A LIMIT: ' : ''}hunters ${h.toFixed(1)}, a trade with nobody in ${few}, one job at most ${(100 * over).toFixed(0)} in 100, rough houses ${r} of ${all}, good ${avg(l, (x) => x.good).toFixed(0)}, masters ${avg(l, (x) => x.masters).toFixed(0)} of ${avg(l, (x) => x.people).toFixed(0)}`; }],
  ['the next master builder beside the first', 8, next(true), (l) => { const d = middle(l.map((x) => x.day ?? 999)); if (d < 20 || d > 40) process.exitCode = 1; return `day ${d} in the middle, ${Math.min(...l.map((x) => x.day))} to ${Math.max(...l.map((x) => x.day))}${d < 20 || d > 40 ? ', OVER A LIMIT' : ''}`; }],
  ['the only master dies on day 4', 8, (s) => { const r = next(false)(s); return r.day && r.day < 24 ? { bad: `the next on day ${r.day}` } : r; }, (l) => `the next on day ${middle(l.map((x) => x.day ?? 999))} in the middle, ${Math.min(...l.map((x) => x.day))} to ${Math.max(...l.map((x) => x.day))}`],
]);

/* ---- the page, by one thumb, and once by the keys ---- */
async function hand(b, url, seed, shots, keys) {
  const c = await b.createBrowserContext(); const p = await c.newPage(); await p.setViewport(keys ? { width: 1280, height: 800 } : { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const faults = []; p.on('pageerror', (e) => faults.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') faults.push(m.text()); });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let n = 0; const shot = async (name) => { if (shots) await p.screenshot({ path: `${shots}/${keys ? 'keys-' : ''}${seed}-${String(++n).padStart(2, '0')}-${name}.png` }); }; const text = () => p.evaluate(() => document.querySelector('.gw')?.innerText.replace(/\n+/g, ' | ') ?? '');
  const run = (k) => p.evaluate((k) => { __genesis.session().run(k); }, k); const tap = (x, y) => (keys ? p.mouse.click(x, y) : p.touchscreen.tap(x, y)); const fail = async (what) => { throw new Error(`${what}. On the screen: ${(await text()).slice(0, 300)}`); };
  const place = (t) => p.evaluate((t) => { for (const e of [...document.querySelectorAll('.gw button')].filter((e) => `${e.innerText} ${e.getAttribute('aria-label') ?? ''}`.includes(t))) { const r = e.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2; if (r.width && e.contains(document.elementFromPoint(x, y))) return { x, y, h: r.height }; } return null; }, t);
  const shut = async () => { if (keys) { if (await p.$('.gw-over, .gw-card')) await p.keyboard.press('Escape'); } else { const x = await place('Close'); if (x) await tap(x.x, x.y); } await sleep(200); };
  /** A button that stands still, at least 48 high; by the keys, Tab until it is the one, then Enter. */
  const press = async (t, tries = 60) => {
    for (let i = 0; i < tries; i++) {
      const at = await place(t); if (!at) { if (i % 12 === 8 && !await p.$('.gw-card')) { if (keys) await p.keyboard.press('KeyF'); else { const m = await place('More'); if (m) await tap(m.x, m.y); } } await sleep(100); continue; }
      await sleep(380); const now = await place(t); if (!now || now.x !== at.x || now.y !== at.y) continue; if (now.h < 48) await fail(`"${t}" is only ${now.h} high`); if (!keys) { await tap(now.x, now.y); await sleep(260); return; }
      const sign = await p.evaluate((t) => [...document.querySelectorAll('.gw button')].find((e) => e.innerText.includes(t))?.querySelector('kbd')?.innerText, t); if (sign && !await p.$('.gw-over, .gw-two')) { await p.keyboard.press(sign.length === 1 ? sign.toLowerCase() : sign); await sleep(260); return; }
      for (let k = 0; k < 60; k++) { if (await p.evaluate((t) => document.activeElement?.closest('button')?.innerText.includes(t) ?? false, t)) { await p.keyboard.press('Enter'); await sleep(260); return; } await p.keyboard.press("Tab"); await sleep(15); } await fail(`the keys never get to "${t}"`);
    } await fail(`no button "${t}"`); };
  const wait = async (f, what, ticks, ...arg) => { for (let i = 0; i < ticks; i += 60) { if (await p.evaluate(f, ...arg)) return; await run(60); await sleep(20); } await fail(`${what} never came`); };
  /** Tap on somebody or something where it is on the screen, a little further up each time, until its card has `t`. */
  const pick = async (id, t) => { for (const up of [6, 14, 2, 24, 34, -2]) for (const side of [0, 6]) { const at = await p.evaluate((id, up, side) => { const w = __genesis.world(), e = __genesis.engine, c = e.cam(); const q = w.people[id], x = w.things[id]; const [px, py] = q ? e.framer.at(q) : [((x.at % 80) - 40 + 0.5) * 16, (Math.floor(x.at / 80) - 46 + 0.5) * 8]; return [(px + side - c.cx) * c.zoom, (py - up - c.cy) * c.zoom]; }, id, up, side); if (at[0] < 4 || at[1] < 60 || at[0] > (keys ? 1276 : 386) || at[1] > 780) continue; await tap(...at); await sleep(330); if (await p.evaluate((t) => document.querySelector('.gw-card')?.innerText.includes(t), t)) return; await shut(); await p.evaluate(() => { const q = __genesis.steered(); if (q.plan?.from === 'world') q.plan = null; }); } await fail(`no card with "${t}"`); };
  /** Set down by the script, not walked: getting about is checked by the parts before. Nobody else about but whoever is asked for. */
  const setDown = async (at) => { await p.evaluate((at) => { const w = __genesis.world(), me = __genesis.steered(); let k = 0; for (const q of Object.values(w.people)) { const c = q === me ? at : at + 3 + 80 * k++; q.u = (c % 80) * 4096 + 2048; q.v = Math.floor(c / 80) * 4096 + 2048; if (q !== me) q.plan = { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'wait', ticks: 9e6 }], gone: 0, start: 0 }; else q.plan = null; q.hunger = 0; q.worn = false; q.health = 10; } }, at); await run(2); await sleep(700); };
  const morning = () => p.evaluate(() => { const g = __genesis; const t = (g.world().t + 4200) % 14400; g.session().run((14400 - t + 5400) % 14400 || 1); });
  try {
    await p.goto(`${url}?check=1&seed=${seed}`); await p.waitForSelector('.gw-two button'); const who = await p.evaluate(() => document.querySelectorAll('.gw-two button span')[0].innerText); await press('Hardy'); await press(who); await sleep(2200); await p.evaluate(() => { const w = __genesis.world(); w.slices.life.met = 1; const me = __genesis.steered(); for (const q of Object.values(w.people)) q.town = me.town; w.things[w.towns[me.town].store].holds = { food: 60, wood: 30 }; }); await run(620);
    const w = await p.evaluate(() => JSON.parse(JSON.stringify(__genesis.world()))); const me = Object.values(w.people).find((q) => q.by === 'u1'); const other = Object.values(w.people).find((q) => q !== me && q.id !== me.id); const store = w.things[w.towns[me.town].store]; const at = (kind) => Object.values(w.things).filter((x) => x.kind === kind).sort((x, y) => G.apart2(x.at, store.at) - G.apart2(y.at, store.at));
    await morning(); const reach = at('jobs/reach')[0]; await setDown(G.stand(w, L, reach.at)); await shot('by-the-water'); await press('Fish with a line'); await run(200); await sleep(700); await shot('fishing'); await wait(() => __genesis.steered().load.food > 0, 'a fish', 9000); await sleep(400); await pick(reach.id, 'plenty'); await shot('fish-left'); await shut();
    const game = at('jobs/run')[0]; if (game) { await p.evaluate(() => { __genesis.steered().load = {}; }); await setDown(G.stand(w, L, game.at)); await press('Set snares'); await run(200); await sleep(600); await shot('snares'); await wait(() => __genesis.steered().load.meat > 0, 'meat', 9000); await p.evaluate(() => { __genesis.steered().load = {}; }); }
    // somebody is asked to take something up, and let go as they like
    await p.evaluate(() => { __genesis.world().rules.work ||= 1; }); /* the button is there once people choose their own work: until then asking would change nothing */ await setDown(G.stand(w, L, store.at)); await pick(other.id, 'beginner'); await shot('a-beginner'); await press(`Ask ${other.name}`); await shot('asked'); await press('Fisher'); await run(3); if (await p.evaluate((id) => __genesis.world().people[id].aim, other.id) !== 'fisher') await fail('the fisher was not taken up'); await sleep(300); await shot('learning'); await press(`Ask ${other.name}`); await press('As they like'); await run(3); if (await p.evaluate((id) => __genesis.world().people[id].aim, other.id) !== null) await fail('not let go'); await shut(); await p.evaluate(() => { __genesis.world().rules.work = 0; });
    // a master builder: before, the button says who can
    await p.evaluate((id) => { const g = __genesis, w = g.world(); w.people[id].practice = { fisher: 60 }; const q = g.steered(); q.practice = { builder: 300 }; w.things[w.towns[q.town].store].holds = { food: 60, stone: 8, wood: 40 }; }, other.id); await morning(); await setDown(G.stand(w, L, store.at)); await sleep(400); await shot('a-master'); await setDown(G.stand(w, L, store.at + 80 * 4 + 1)); await pick(store.id, 'Masters'); await shot('the-town'); await shut();
    const g = G.gridOf(w, L).ground; const spots = [2, -2, 160, -160, 3, -3, 240, -240, 162, -162, 158, -158].map((d) => store.at + d).filter((c) => g[c] === '.' && G.openAt(w, L, c) && G.reach(w, L, c, store.at)); if (!spots.length) return { none: 'no open ground by the store' };
    let dug = false; for (const spot of spots.slice(0, 4)) { await setDown(spot); try { await press('Dig a well', 24); } catch (e) { if (spot === spots.slice(0, 4).at(-1)) throw e; await shut(); continue; } await run(400); if (dug = await p.evaluate(() => Object.keys(__genesis.world().done).some((k) => k.includes('jobs/well')))) break; }
    if (!dug) await fail('the well is not begun'); await sleep(500); await shot('well-begun'); await wait(() => Object.values(__genesis.world().things).some((x) => x.kind === 'jobs/well'), 'the well', 9000); await sleep(600); await shot('well'); const id = await p.evaluate(() => Object.values(__genesis.world().things).find((x) => x.kind === 'jobs/well').id); await pick(id, 'as much as is wanted'); await shot('well-card'); await shut();
    if (faults.length) await fail(`the page complains: ${faults[0]}`); return { ok: true, snares: !!game };
  } catch (e) { await shot('fault').catch(() => {}); return { bad: e.message + (faults.length ? `; ${faults[0]}` : '') }; } finally { await c.close(); }
}
if (isMainThread && (!word || word === 'touch' || word === 'by the keys')) {
  const site = createRequire(fileURLToPath(new URL('../../site/package.json', import.meta.url))); const chrome = process.env.CHROME ?? '/usr/bin/google-chrome'; let puppeteer; try { puppeteer = (await import(pathToFileURL(site.resolve('puppeteer-core')))).default; } catch { /* said below */ }
  if (!puppeteer || !existsSync(chrome)) { console.log('FAIL the page: not run, it needs npm install in site/ and Chromium'); process.exitCode = 1; } else {
    const dir = mkdtempSync(join(tmpdir(), 'genesis-jobs-')); writeFileSync(join(dir, 'game.html'), await onePage({ big: true })); const url = pathToFileURL(join(dir, 'game.html')).href; const b = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
    try {
      if (word !== 'touch') { const k = await hand(b, url, 3, process.argv[3], true); if (!k.ok) process.exitCode = 1; console.log(`${k.ok ? 'ok   ' : 'FAIL '}a trade, a master and a well by the keys, 1280 x 800: ${JSON.stringify(k)}`); }
      const seeds = Array.from({ length: word === 'touch' ? Number(process.argv[3] ?? 2) : word ? 0 : 2 }, (_, i) => Number(process.argv[5] ?? 1) + i); const all = seeds.length; const out = []; const lane = async () => { while (seeds.length) { const s = seeds.shift(); out.push({ s, ...await hand(b, url, s, process.argv[4], false) }); if (word) console.log(`     ${s}: ${JSON.stringify(out.at(-1))}`); } }; await Promise.all([lane(), lane(), lane()]);
      if (all) { const good = out.filter((x) => x.ok); const bad = out.find((x) => x.bad); if (bad) process.exitCode = 1; console.log(`${bad ? 'FAIL ' : 'ok   '}fish, snares, a trade, a master and a well by touch alone: ${good.length} of ${all}, ${out.filter((x) => x.none).length} without ground, ${good.filter((x) => x.snares).length} with game${bad ? `. First: ${bad.s}: ${bad.bad}` : ''}`); }
    } finally { await b.close(); rmSync(dir, { recursive: true, force: true }); }
  }
}

/* ---- each thing has its own picture ---- */
if (isMainThread && (!word || 'each thing has its own picture'.includes(word))) {
  const { build } = await import('esbuild'); const dir = mkdtempSync(join(tmpdir(), 'genesis-jobs-')); const file = join(dir, 'paint.mjs');
  await build({ entryPoints: [fileURLToPath(new URL('../../src/game/parts/jobs/paint.ts', import.meta.url))], bundle: true, format: 'esm', platform: 'node', outfile: file, logLevel: 'silent' }); const { painters } = await import(pathToFileURL(file).href); rmSync(dir, { recursive: true, force: true });
  const p = new Play(3).met(); p.run(HOUR); const r = of(p, 'jobs/reach')[0]; for (const k of ['boat', 'net', 'well', 'longhouse']) p.put(['jobs', { do: 'thing', kind: `jobs/${k}`, land: L, at: r.at, more: { town: T, holds: k === 'boat' ? {} : undefined, n: { grade: 'fine' } } }]);
  const v = { w: p.w, land: L, things: G.thingsOf(p.w, L), reach: 'close', clock: 0, dark: 0 }; const wrong = painters[0].kinds.filter((k) => { const x = of(p, k)[0]; const s = x ? painters[0].things(v, x) : []; return s.length !== 1 || !s[0].pic.key.startsWith(`${k}|`); });
  if (wrong.length) process.exitCode = 1; console.log(`${wrong.length ? 'FAIL' : 'ok  '} each thing has its own picture: ${painters[0].kinds.length - wrong.length} of ${painters[0].kinds.length}${wrong.length ? `, not ${wrong.join(', ')}` : ''}`);
}

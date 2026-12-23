// The rules of `homes`: what is marked and built, a house by few and by many, whose bed is whose, what a night is worth, water, and ground to build on.
// `node scripts/game/homes.check.mjs [part of a row's name]`, after a build.
// `node scripts/game/homes.check.mjs touch 30 [folder for pictures]`: the page alone, by one thumb at 390 x 844, in so many valleys; without the number in two.
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { onePage } from './one-page.mjs';
import { bring, find, meant, settle } from './press.mjs';
import { DAY, G, HOUR, L, Play, WIDE, middle, rows, surveyFor } from './play.mjs';
import { around } from './hand.mjs';
import { homestead } from './homestead.mjs';
import { Settled, T, mark, spotBy } from './settled.mjs';

const load = (at, what, n) => ['hands', { do: 'goods', at, what, n }]; const of = (p, kind) => G.thingsOf(p.w, L, `homes/${kind}`);
const put = (who, at) => ['life', { do: 'move', who, land: L, at }]; const idle = (who, ticks = 9e6) => ['hands', { do: 'plan', who, plan: { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'wait', ticks }], gone: 0, start: 0 } }];
/** `n` more grown people for the town, by the store. */
const more = (p, n, trait = 'charismatic') => { const from = p.w.next; for (let i = 0; i < n; i++) p.put(['life', { do: 'join', name: `Reed ${i}`, born: -400, look: i, trait, land: L, at: p.store().at, town: T }]); return Array.from({ length: n }, (_, i) => `p${from + i}`); };
/** Nobody has a reason to go for food or water: for rows about something else. */
const full = (p) => { const s = p.store().holds; s.food = 400; for (const x of of(p, 'barrel')) x.holds = { water: 20 }; };
/** Everybody builds well: for rows about how long it takes. */
const able = (p) => { for (const q of G.peopleOf(p.w)) q.practice = { builder: 60 }; };
const noSites = (p) => { for (const x of of(p, 'site')) p.put(['homes', { do: 'gone', id: x.id }]); };
/** The nearest good place for a house, or -1. */
const spot = (p) => spotBy(p, 'house') ?? -1;
const site = (p, at, wood) => { for (const x of [...of(p, 'house'), ...of(p, 'site')]) if (G.apart2(x.at, at) <= 11) p.put(['homes', { do: 'gone', id: x.id }]); return mark(p, 'house', at, { holds: { wood } }); };
const act = (id) => ({ kind: 'homes/build', on: id, need: G.BUILDS.house.piece, trade: 'builder' }); const toil = (who, id, n) => ['homes', { do: 'plan', who, plan: { from: 'homes', why: { key: 'homes/building' }, steps: Array.from({ length: n }, () => ({ do: 'act', act: act(id) })), gone: 0, start: 0 } }];

/* ---- building ---- */
const time = (seed, many) => {
  const p = new Settled(seed).met(); const l = [p.a, p.b, ...more(p, 3)]; const c = spot(p); if (c < 0) return null; noSites(p); full(p); able(p); p.watch().to(7); const id = site(p, c, 6); p.w.things[id].n.built = 6; /* the second half of it, or one alone would be at it after dark */ for (const i of l) { p.set(i, { worn: false, hunger: 0, health: 10 }); p.put(put(i, G.stand(p.w, L, c)), idle(i)); }
  for (const i of l.slice(0, many)) p.put(toil(i, id, 6)); const t = p.w.t; const beds = G.offers.homes.beds(p.w, T); while (p.w.things[id] && p.w.t - t < 11_000) p.run(1);
  const h = of(p, 'house').find((x) => x.at === c); return { ticks: 2 * (p.w.t - t), ok: !!h && h.town === T && h.beds === 3 && G.offers.homes.beds(p.w, T) === beds + 3 && h.shut?.length === 5 };
};
const pace = (seed) => { const [a, b, c] = [1, 2, 4].map((n) => time(seed, n)); if (!a || !b || !c) return { bad: 'no spot' }; if (!a.ok || !b.ok || !c.ok) return { bad: 'no sound house at the end' }; return Math.abs(a.ticks - 3600) > 48 || Math.abs(b.ticks - 1800) > 24 || a.ticks / c.ticks < 3.5 ? { bad: `${a.ticks}, ${b.ticks}, ${c.ticks} ticks` } : { a: a.ticks, b: b.ticks, c: c.ticks }; };
const short = (seed) => {
  const p = new Settled(seed).met(); const l = [p.a, p.b, ...more(p, 2)]; const c = spot(p); noSites(p); full(p); able(p); p.watch().to(7); const id = site(p, c, 5); for (const i of l) p.put(put(i, G.stand(p.w, L, c)), toil(i, id, 6)); p.store().holds.wood = 0; const used = p.bag.flow.wood; p.bag.flow.wood = stock(p); void used; p.run(1100);
  const x = p.w.things[id]; return x?.n.built === 5 && !x.holds.wood && p.bag.flow.wood === stock(p) ? {} : { bad: `${x?.n.built} pieces, ${p.bag.flow.wood} loads counted and ${stock(p)} there` };
};
/** A far land closes its hour within half an hour: long enough for it to have done so. */
const settled = (p) => p.run(HOUR / 2 + 20);
const stock = (p) => [...Object.values(p.w.things).map((x) => x.holds?.wood ?? 0), ...Object.values(p.w.people).map((q) => q.load.wood ?? 0)].reduce((a, b) => a + b, 0);
/** By the button, piece after piece; away after each for ten days, the others held still: nothing falls down and nothing grows. */
const leave = (seed) => {
  const p = new Settled(seed).met(); more(p, 2); const c = spot(p); noSites(p); full(p); able(p); p.to(7); const { part: work } = G.PARTS.work; const { next: listed } = work; work.next = () => null; const id = site(p, c, 12); p.be(p.a); const others = G.peopleOf(p.w).map((q) => q.id).filter((i) => i !== p.a); const { part } = G.PARTS.homes; const { next } = part; part.next = () => null;
  try { for (let k = 1; k <= 4; k++) {
    p.put(put(p.a, G.stand(p.w, L, c))); for (const i of others) p.put(idle(i)); if (!p.offer('homes/build')) return { bad: 'not offered' }; p.press('homes/build', undefined, 0); for (let t = 0; t < 1700 && (p.w.things[id]?.n.built ?? 12) < k; t++) p.run(1); if (p.w.things[id]?.n.built !== k) return { bad: `${p.w.things[id]?.n.built} pieces and not ${k}` }; p.give('world/stop', 0).run(1);
    p.w.done = {}; const was = JSON.stringify(p.w.things[id]); if (k % 2) p.away(240); else p.run(DAY * 10); if (JSON.stringify(p.w.things[id]) !== was) return { bad: `${was} is ${JSON.stringify(p.w.things[id])}` }; full(p); p.to(7); if (p.me?.id !== p.a) { p.set(p.a, { health: 10, down: null, hunger: 0 }); p.be(p.a); }
  } } finally { part.next = next; work.next = listed; } return {};
};
/** Two, and two who join on the second day. Somebody marks a house for them then; bringing and building is theirs. */
const housed = (seed) => {
  const p = new Settled(seed).met(); if (seed % 10 === 0) p.watch(); p.run(DAY); more(p, 2); mark(p, 'house', spot(p)); let when = 0; for (let h = 0; h < 9 * 24 && !when; h++) { p.run(HOUR); if (!G.offers.homes.bedless(p.w, T)) when = p.w.t; } const l = G.peopleOf(p.w); if (l.length !== 4 || l.some((q) => q.hunger || q.health < 5)) return { bad: 'somebody is hungry or hurt' }; if (p.sums().length) return { bad: `loads lost: ${p.sums()}` };
  return when ? { day: when / DAY } : { none: 1, why: JSON.stringify([p.store().holds, of(p, 'site').map((x) => [x.n, x.holds])]) };
};
const grade = (seed) => {
  const p = new Settled(seed).met(); const [r] = more(p, 2); const c = spot(p); noSites(p); full(p); p.watch().to(7); const got = [];
  { for (const g of ['rough', 'sound']) { for (const q of G.peopleOf(p.w)) p.set(q.id, { practice: g === 'sound' ? { builder: 60 } : {} }); /* all of them good at it, or nobody: the town may lend a hand */ const id = site(p, c, 12); p.w.things[id].n.built = 11; p.w.things[id].holds = { wood: 1 }; p.put(put(r, G.stand(p.w, L, c)), toil(r, id, 1)).run(1500); const h = of(p, 'house').find((x) => x.at === c); if (!h) return { bad: 'no house' }; got.push(h.beds);
    const text = JSON.stringify(h); if (g === 'rough') { p.give('homes/sound', h.id).run(1); if (JSON.stringify(p.w.things[h.id]) !== text) return { bad: 'a player may make it sound' }; for (const d of [null, 7, 'x99999', p.store().id, {}]) p.give('homes/sound', d, 'u0'); p.run(1); if (p.bag.refused.length) return { bad: 'refused' }; p.give('homes/sound', h.id, 'u0').run(1); got.push(p.w.things[h.id].beds); } else { p.give('homes/sound', h.id, 'u0').run(1); if (JSON.stringify(p.w.things[h.id]) !== text) return { bad: `a sound house changed: ${text} ${JSON.stringify(p.w.things[h.id])}` }; } p.put(['homes', { do: 'gone', id: h.id }]); } }
  return got.join() === '2,3,3' ? {} : { bad: `beds ${got}` };
};

/* ---- water ---- */
/** Five loads for eight, evening after evening, with a good bed for everybody. */
const thirst = (seed) => {
  const p = new Settled(seed).met(); more(p, 6); for (const at of [2, 4, 6]) p.put(['homes', { do: 'thing', kind: 'homes/house', land: L, at: G.stand(p.w, L, p.store().at + at * WIDE), more: { town: T, beds: 3, light: { r: 3, to: -1 } } }]); if (seed % 2) p.watch(); p.to(6).run(1); let used = 0;
  for (let d = 0; d < 20; d++) {
    settled(p.to(18)); p.store().holds.food = 99; const b = of(p, 'barrel'); if (b.length !== 1) return { bad: `${b.length} barrels` }; b[0].holds = { water: 5 }; b[0].room = 10; p.w.slices.homes ??= {}; p.w.people[p.a].load = {}; for (const q of G.peopleOf(p.w)) q.health = 9; settled(p.to(19)); used += 5 - (b[0].holds.water ?? 0); if (Object.keys(p.w.slices.homes.dry).length !== 3) return { bad: `${Object.keys(p.w.slices.homes.dry).length} dry` };
    settled(p.to(6)); const l = G.peopleOf(p.w); if (l.filter((q) => q.worn).length !== 3 || l.some((q) => q.health < 9)) return { bad: `day ${d}: ${l.filter((q) => q.worn).length} worn, health ${l.map((q) => q.health)}` };
  } return used === 100 ? {} : { bad: `${used} loads drunk` };
};
/** By themselves they keep it full, and by hand: drawn at the river, poured in at the barrel. */
const carried = (seed) => {
  const p = new Settled(seed).met(); if (seed % 2) p.watch(); p.run(DAY); for (let d = 0; d < 4; d++) { p.to(6).run(1); if (G.peopleOf(p.w).some((q) => q.worn && q.id in (p.w.slices.homes.dry ?? {}))) return { bad: 'dry' }; p.to(19).run(1); if (Object.keys(p.w.slices.homes.dry).length) return { bad: `dry on day ${d + 1}` }; }
  p.to(8); p.be(p.a); const b = of(p, 'barrel')[0]; b.holds = {}; const g = G.gridOf(p.w, L).ground; const bank = p.near(p.store().at, (c) => g[c] === '.' && [1, -1, WIDE, -WIDE].some((d) => '~:='.includes(g[c + d]))); p.w.people[p.a].load = {}; p.go(bank); if (!p.press('homes/draw') || p.p(p.a).load.water !== 1) return { bad: 'nothing drawn' }; if (p.offer('homes/draw')) return { bad: 'offered with full arms' };
  p.go(b.at); return p.press('homes/pour') && b.holds.water >= 1 && !p.p(p.a).load.water ? {} : { bad: 'not poured in' };
};

/* ---- a night ---- */
const night = (seed) => {
  const p = new Settled(seed, { trait: 'charismatic' }).met(); const c = p.near(surveyFor(seed).places.home, (i) => G.apart2(i, p.store().at) > 900 && G.openAt(p.w, L, i)); const [r] = more(p, 1); const out = [];
  const cases = [['bed', 0, [1, 2]], ['bed', 1, [1, 0]], ['fire', 0, [1, 1]], ['late', 0, [1, 1]], ['gone', 0, [0, 0]], ['open', 0, [0, -1]], ['closed', 0, [0, 0]]];
  for (const near of [true, false]) for (const [how, hunger, want] of cases) {
    p.watch(near); p.to(21); full(p); const h = of(p, 'house')[0]; const till = p.w.t + 9 * HOUR; const lit = { fire: -1, late: till - HOUR / 2, gone: till - 2 * HOUR }[how]; let id = how === 'bed' ? h.id : null; if (lit !== undefined) { id = `x${p.w.next}`; p.put(['hands', { do: 'thing', kind: 'hands/fire', land: L, at: c, more: { light: { r: 7, to: lit } } }]); }
    p.w.things[h.id].beds = 9; p.set(r, { health: 5, hunger, ate: G.dayOf(p.w.t), worn: true, woke: p.w.t - 14 * HOUR, down: null }).put(put(r, id === h.id ? h.door : c), ['homes', { do: 'plan', who: r, plan: { from: 'homes', why: { key: 'homes/sleep' }, steps: [{ do: 'sleep', at: id }], gone: 0, start: 0 } }]);
    if (how === 'closed') p.away(9); else settled(p.to(6)); if (G.hourOf(p.w.t) < 6 || G.hourOf(p.w.t) > 7) return { bad: `it is ${G.hourOf(p.w.t)}` }; const q = p.p(r); const worn = !want[0]; const rose = q.woke; if (q.worn !== worn || q.health !== 5 + want[1] || G.hourOf(rose) !== 6 || p.w.t - rose > HOUR + 1) out.push(`${near ? 'near' : 'far'} ${how}: worn ${q.worn}, health ${q.health}, woke ${G.hourOf(rose)}`); if (id && id !== h.id) p.put(['hands', { do: 'gone', id }]);
  }
  /* three hours are no night; the hardy */
  p.watch(true); p.to(3); p.set(r, { worn: false, woke: p.w.t - 20 * HOUR, health: 5, hunger: 0 }).put(put(r, of(p, 'house')[0].door), ['homes', { do: 'plan', who: r, plan: { from: 'homes', why: { key: 'homes/sleep' }, steps: [{ do: 'sleep', at: of(p, 'house')[0].id }], gone: 0, start: 0 } }]); const was = p.p(r).woke; p.to(6).run(1); if (p.p(r).woke !== was || !p.p(r).worn || p.p(r).health !== 5) out.push('three hours counted as a night');
  const [h] = more(p, 1, 'hardy'); for (const [points, seen, loss] of [[0, 'true,true', 2], [30, 'false,true', 2], [70, 'false,true', 0]]) { const got = []; p.set(h, { traitPoints: points, health: 8, worn: false }); p.w.slices.homes.bad = {}; for (let k = 0; k < 2; k++) { p.to(21); p.set(h, { hunger: 0, ate: G.dayOf(p.w.t), woke: p.w.t - 12 * HOUR }).put(put(h, c), ['homes', { do: 'plan', who: h, plan: { from: 'homes', why: { key: 'homes/out' }, steps: [{ do: 'sleep', at: null }], gone: 0, start: 0 } }]); p.to(6).run(1); got.push(p.p(h).worn); } if (got.join() !== seen || p.p(h).health !== 8 - loss) out.push(`hardy with ${points}: ${got}, health ${p.p(h).health}`); }
  return out.length ? { bad: out.join('; ') } : {};
};
/** Three beds, five people, a fire that burns: twenty nights. Sites are taken away, or it would be about building. */
const crowded = (seed) => {
  const p = new Settled(seed).met(); more(p, 3); if (seed % 2) p.watch(); const f = G.thingsOf(p.w, L, 'hands/fire')[0]; f.light.to = -1; p.to(6).run(1); let most = 0; const hurt = [];
  for (let d = 0; d < 20; d++) { for (let h = 0; h < 24; h++) { noSites(p); full(p); p.run(HOUR); if (h === 23) most = Math.max(most, G.peopleOf(p.w).filter((q) => q.worn).length); if (G.hourOf(p.w.t) === 1) { const m = new Map(); for (const q of G.peopleOf(p.w)) { const s = q.plan?.steps[0]; if (s?.do !== 'sleep') hurt.push(`${q.id} is up`); else m.set(s.at, (m.get(s.at) ?? 0) + 1); } if (m.get(f.id) !== 2) hurt.push(`${m.get(f.id)} by the fire`); } } if (G.peopleOf(p.w).some((q) => q.health < 10)) hurt.push('health lost'); if (hurt.length) return { bad: hurt[0] }; }
  return most > 1 ? { bad: `${most} worn` } : {};
};
/** Somebody who sat up all night is worn at dawn, lies down by themselves, and is up by noon. */
const watcher = (seed) => {
  const p = new Settled(seed).met(); more(p, 3); if (seed % 2) p.watch(); G.thingsOf(p.w, L, 'hands/fire')[0].light.to = -1; p.to(18).run(1); noSites(p); const at = p.store().at; p.set(p.b, { woke: p.w.t - 12 * HOUR }).put(put(p.b, at), idle(p.b, 11 * HOUR + 60)); full(p); settled(p.to(6)); noSites(p); full(p); if (!p.p(p.b).worn) return { bad: 'not worn at dawn' }; p.run(HOUR * 2); full(p); if (!G.offers.homes.asleep(p.w, p.b)) return { bad: `not asleep at 8: ${p.p(p.b).plan?.why.key}` };
  settled(p.to(12)); return !p.p(p.b).worn && !G.offers.homes.asleep(p.w, p.b) ? {} : { bad: `at noon: worn ${p.p(p.b).worn}, ${p.p(p.b).plan?.why.key}` };
};
const steered = (seed) => {
  const p = new Settled(seed).met(); p.be(p.a); p.to(20); const h = of(p, 'house')[0]; p.set(p.a, { health: 5, ate: G.dayOf(p.w.t) }).put(put(p.a, h.door)); if (!p.press('homes/lie', undefined, 0)) return { bad: 'not offered' }; const lies = () => p.p(p.a).plan?.steps[0]?.do === 'sleep'; p.run(300); if (!lies()) return { bad: 'not asleep' }; p.be(p.b).run(300); if (!lies()) return { bad: 'up when left' }; p.be(p.a).run(300); if (!lies()) return { bad: 'up when taken again' };
  p.to(6).run(1); if (p.p(p.a).health !== 7 || p.p(p.a).worn || G.hourOf(p.p(p.a).woke) !== 6) return { bad: 'not paid at dawn' }; p.to(20); p.put(put(p.a, h.door)).press('homes/lie', undefined, 0); p.give('world/walk', 5).run(20); return lies() ? { bad: 'walks and is asleep' } : {};
};
/** Never more in a house than it has beds, and each sleeps for themselves. */
const many = (seed) => {
  const p = new Settled(seed).met(); more(p, 18); for (const at of [2, 4]) p.put(['homes', { do: 'thing', kind: 'homes/house', land: L, at: G.stand(p.w, L, p.store().at + at * WIDE + 4), more: { town: T, beds: 3, light: { r: 3, to: -1 } } }]); G.thingsOf(p.w, L, 'hands/fire')[0].light.to = -1; if (seed % 2) p.watch(); full(p); p.to(18).run(1); full(p); let most = 0; let beds = 0;
  for (let k = 0; k < 12; k++) { p.run(HOUR); noSites(p); const m = new Map(); for (const q of G.peopleOf(p.w)) for (const s of q.plan?.steps ?? []) if (s.do === 'sleep' && s.at) m.set(s.at, (m.get(s.at) ?? 0) + 1); let n = 0; for (const x of of(p, 'house')) { const l = m.get(x.id) ?? 0; n += l; if (l > x.beds) return { bad: `${l} in ${x.beds} beds` }; } beds = Math.max(beds, n); most = Math.max(most, G.peopleOf(p.w).filter((q) => q.plan?.steps[0]?.do === 'sleep').length); }
  settled(p); return most === 20 && beds === G.offers.homes.beds(p.w, T) && G.peopleOf(p.w).every((q) => G.hourOf(q.woke) === 6 && p.w.t - q.woke <= 2 * HOUR) ? {} : { bad: `${most} slept, ${beds} in beds` };
};
/** A bed given at 18 stays whose it is, and children come before the worn. */
const whose = (seed) => {
  const p = new Settled(seed).met(); const [c, d] = more(p, 2); p.w.people[d].born = 0; settled(p.to(18)); const first = { ...p.w.slices.homes.beds }; if (Object.keys(first).length !== 3 || first[c]) return { bad: `beds ${JSON.stringify(first)}` }; p.set(c, { worn: true, health: 3 }); noSites(p); p.run(DAY); return Object.keys(first).every((i) => p.w.slices.homes.beds[i] === first[i]) || of(p, 'house').length > 1 ? {} : { bad: 'beds changed hands' };
};

/* ---- a place that is left ---- */
const empty = (seed) => {
  const p = new Settled(seed).met(); more(p, 2); const c = spot(p); noSites(p); const id = site(p, c, 3); for (const q of [...G.peopleOf(p.w)]) p.put(['life', { do: 'die', who: q.id, how: { key: 'life/lay-out' } }]); p.run(HOUR * 30); const l = () => ['house', 'site', 'barrel'].flatMap((k) => of(p, k)); if (!p.w.things[id] || l().some((x) => x.town !== T)) return { bad: 'something changed hands with nobody there' };
  p.give('life/begin-again', { town: 'Newholt', names: ['Finch', 'Moss'], who: 0, trait: 'hardy' }, 'u0').run(2 * HOUR); const t = G.peopleOf(p.w)[0].town; return t !== T && l().every((x) => x.town === t) ? {} : { bad: `${l().filter((x) => x.town !== t).map((x) => x.kind)} not theirs` };
};

const HOUSE = (o) => o.give.d.what === 'house'; const AS_HOUSE = Object.keys(G.BUILDS).indexOf('house');
/* ---- ground ---- */
const ground = (seed) => {
  const p = new Settled(seed).met(); more(p, 30); const g = G.gridOf(p.w, L).ground; let n = 0;
  for (let k = 0; k < 4; k++) { const c = spot(p); if (c < 0) break; noSites(p); const cells = [c, c + 1, c - 1, c + WIDE, c - WIDE, c + WIDE - 1]; if (cells.some((x) => '~:='.includes(g[x]) || !G.openAt(p.w, L, x))) return { bad: 'on water, or shut' }; for (const x of G.thingsOf(p.w, L)) { if (x.way?.cells.some((y) => cells.includes(y))) return { bad: 'on a way' }; if (x.shut?.some((y) => cells.includes(y)) || (x.beds && G.apart2(x.at, c) <= 11)) return { bad: 'on a house' }; }
    p.put(['homes', { do: 'thing', kind: 'homes/house', land: L, at: c, more: { town: T, beds: 3, light: { r: 3, to: -1 }, shut: cells.slice(0, 5), door: cells[5] } }]); n++; const s = surveyFor(seed).places; for (const x of ['landing', 'narrows', 'camp']) if (!G.reach(p.w, L, s.home, G.stand(p.w, L, s[x]))) return { bad: `${x} is cut off` }; }
  return { n };
};
/** Marked by hand where it is offered, stacked, and taken away again: nothing is lost. */
const byHand = (seed) => {
  const p = new Settled(seed).met(); const s = p.store(); p.be(p.a); let c = -1; for (let i = 0; i < WIDE * G.HIGH && c < 0; i += 1) { const x = (i * 131) % (WIDE * G.HIGH); if (G.apart2(x, s.at) > 180 || !G.openAt(p.w, L, x) || !G.reach(p.w, L, x, s.at)) continue; p.put(put(p.a, x)); p.w.people[p.a].load = { wood: 2 }; if (!G.PARTS.homes.part.fits(p.w, p.me, 'homes/mark', x, { what: 'house' })) c = x; } if (c < 0) return { bad: 'never offered' }; const had = stock(p); full(p); p.w.done = {};
  p.press('homes/mark', HOUSE); const x = of(p, 'site')[0]; if (!x || x.at !== c || x.town !== T || !G.openAt(p.w, L, p.at(p.a))) return { bad: 'no site, or somebody in its walls' }; if (!p.press('homes/stack') || (x.holds.wood ?? 0) !== 2) return { bad: 'not stacked' }; if (!p.press('homes/clear') || of(p, 'site').length || stock(p) !== had || !G.openAt(p.w, L, c)) return { bad: `not cleared, or wood lost: ${stock(p)} of ${had}` }; return p.offers().some((o) => o.act.kind === 'homes/rested') ? { bad: 'rested is offered' } : {};
};

/* ---- several at once ---- */
/** Four stand to a site whoever sent them, and the button says so to a fifth without a number. */
const elbows = (seed) => {
  const p = new Settled(seed).met(); const l = [p.a, p.b, ...more(p, 8)]; const c = spot(p); noSites(p); full(p); p.watch().to(8); const id = site(p, c, 12); const at = G.stand(p.w, L, c);
  for (const i of l.slice(0, 2)) { p.be(i); p.put(put(i, at)); if (!p.press('homes/build', undefined, 0)) return { bad: 'not offered' }; } for (const i of l.slice(2)) p.w.people[i].plan = null; /* some were at the yard */ p.be(l[9]); let most = 0; const n = () => G.peopleOf(p.w).filter((q) => q.plan?.steps.some((s) => s.do === 'act' && s.act.on === id)).length;
  for (let k = 0; k < 30; k++) { p.run(20); most = Math.max(most, n()); } if (most !== 4) return { bad: `${most} at one site` }; p.put(put(l[9], at)); const o = p.offers().find((x) => x.act.kind === 'homes/build'); return o?.whyNot?.key === 'homes/elbows' && !o.whyNot.with ? {} : { bad: `a fifth is told ${JSON.stringify(o?.whyNot)}` };
};
/** Two mark a house at the same moment, and the stakes are taken out under somebody's hands. */
const quicker = (seed) => {
  const p = new Settled(seed).met(); more(p, 2); const c = spot(p); noSites(p); full(p); const mark = (who) => ['homes', { do: 'plan', who, plan: { from: 'homes', why: { key: 'homes/marking' }, steps: [{ do: 'act', act: { kind: 'homes/mark', on: c, need: 20, data: AS_HOUSE, own: 1 } }], gone: 0, start: 0 } }];
  const far = p.near(c, (i) => G.apart2(i, c) > 40 && G.openAt(p.w, L, i) && G.reach(p.w, L, i, c)); const other = mark(p.b); other[1].plan.steps[0].act.on = far; p.put(put(p.a, G.stand(p.w, L, c)), put(p.b, far)); p.put(mark(p.a), other); p.watch().run(30); if (of(p, 'site').length !== 1) return { bad: `${of(p, 'site').length} sites` };
  const x = of(p, 'site')[0]; x.holds = { wood: 6 }; p.put(put(p.a, G.stand(p.w, L, x.at)), put(p.b, G.stand(p.w, L, x.at)), toil(p.b, x.id, 6)); p.be(p.a); p.run(20); if (!p.press('homes/clear', undefined, 0)) return { bad: 'the stakes cannot be taken out' }; p.run(25); if (p.p(p.b).plan?.steps.some((s) => s.do === 'act' && s.act.on === x.id)) return { bad: 'somebody builds at nothing' };
  return {};
};
/** Of those who only stay in a town, no more go for water or timber than of its own; and the store keeps wood for its fire. */
const guests = (seed) => {
  const p = new Settled(seed).met(); const l = more(p, 8); const c = spot(p); noSites(p); full(p); p.watch().to(8); p.put(['homes', { do: 'thing', kind: 'life/store', land: L, at: p.near(p.store().at, (i) => G.apart2(i, p.store().at) > 60 && G.openAt(p.w, L, i)), more: { town: null, holds: {} } }]);
  p.w.towns.t99 = { ...p.w.towns[T], id: 't99', name: 'Elsewhere' }; for (const i of l) Object.assign(p.w.people[i], { town: 't99', stays: T, hand: 'sack' }); site(p, c, 0); for (const x of of(p, 'barrel')) x.holds = {}; p.store().holds.wood = 9; let water = 0; let least = 9; const by = (k) => G.peopleIn(p.w, L).filter((q) => q.plan?.slot?.startsWith(k)).length;
  for (let k = 0; k < 40; k++) { p.run(20); water = Math.max(water, by('homes/water')); least = Math.min(least, p.store().holds.wood ?? 0); } return water > 3 ? { bad: `${water} fetch water at once` } : least < 2 ? { bad: `the store is left ${least} wood` } : {};
};
/** A given bed waits for its owner until 21, and then for nobody. */
const kept = (seed) => {
  const p = new Settled(seed).met(); more(p, 2); p.watch(); while (G.hourOf(p.w.t) !== 18) { noSites(p); p.run(HOUR); } noSites(p); full(p); p.run(20); const { beds } = p.w.slices.homes; const own = Object.keys(beds); const none = G.peopleOf(p.w).map((q) => q.id).find((i) => !beds[i]); const house = p.w.things[beds[own[0]]]; if (own.length !== 3 || !none || !house) return { bad: 'not three beds given' };
  p.be(own[0]); p.put(put(own[0], p.near(house.at, (i) => G.apart2(i, house.at) > 100 && G.openAt(p.w, L, i) && G.reach(p.w, L, i, house.door)))); p.to(20); if (p.p(none).plan?.steps.some((s) => s.do === 'sleep' && s.at === house.id)) return { bad: 'somebody lies in a bed that is kept' }; p.to(22); p.put(['hands', { do: 'plan', who: none, plan: null }]); p.run(HOUR); return p.p(none).plan?.steps.some((s) => s.do === 'sleep' && s.at === house.id) ? {} : { bad: 'the bed stays empty' };
};
/** The fire by the store is fed at dusk before everybody lies down. */
const fed = (seed) => {
  const p = new Settled(seed).met(); more(p, 3); noSites(p); full(p); p.store().holds.wood = 30; if (seed % 2) p.watch(); p.to(18); noSites(p); for (const x of G.thingsOf(p.w, L, 'hands/fire')) x.light.to = p.w.t + HOUR + 200; settled(p.to(22)); const s = p.store().at; return G.thingsOf(p.w, L, 'hands/fire').some((x) => G.apart2(x.at, s) <= 36 && x.light.to > p.w.t) ? {} : { bad: 'it went out' };
};
/** Thirty people and nobody steering, for four days: whatever they do, nothing that stands is begun by them. */
const alone = (seed) => { const p = new Settled(seed).met(); if (seed % 2) p.watch(); more(p, 28); p.store().holds = { food: 400, wood: 60, stone: 40, withies: 40 }; const was = G.thingsOf(p.w, L).filter((x) => /^(homes|life)\//.test(x.kind)).map((x) => x.id).join(); p.run(4 * DAY); const now = G.thingsOf(p.w, L).filter((x) => /^(homes|life)\//.test(x.kind)).map((x) => x.id).join(); return now === was ? {} : { bad: `${was} is ${now}` }; };

/** One of four who build is steered in the middle of it, and no fifth comes; and whoever is left at it after dark goes to bed. */
const taken = (seed) => {
  const p = new Settled(seed).met(); more(p, 8); const c = spot(p); noSites(p); full(p); p.watch().to(8); noSites(p); for (const q of G.peopleOf(p.w)) p.put(idle(q.id, 5)); const id = site(p, c, 12); const at = () => G.peopleOf(p.w).filter((q) => q.plan?.steps.some((s) => s.do === 'act' && s.act.on === id)); const there = () => at().filter((q) => q.plan.steps[0].do === 'act').length; for (let k = 0; k < 600 && there() < 4; k++) p.run(2); if (there() !== 4) return { bad: `${there()} came` };
  const who = at()[seed % 4].id; p.be(who); if (!p.press('homes/build', undefined, 0)) return { bad: 'not offered' }; let most = 0; for (let k = 0; k < 30; k++) { p.run(20); most = Math.max(most, at().length); } if (most > 4) return { bad: `${most} at one site` };
  p.to(19).run(60); noSites(p); const late = site(p, c, 12); p.put(put(who, G.stand(p.w, L, c))); if (!p.press('homes/build', undefined, 0)) return { bad: 'not offered in the dark' }; p.run(100); p.be(p.w.people[p.a] && who !== p.a ? p.a : p.b); if (seed % 2) p.watch(false); p.run(3 * HOUR); settled(p); return p.p(who).plan?.steps.some((s) => s.do === 'act' && s.act.on === late) ? { bad: 'builds all night' } : {};
};
/** What a button says before it is pressed: how much a night outside takes, that too little of it is left, that a sleep by day is long; and the morning gives the right reason. */
const says = (seed) => {
  const out = []; for (const [trait, n] of [['charismatic', 1], ['adventurous', 2]]) {
    const p = new Settled(seed, { trait }).met(); p.be(p.a); const h = of(p, 'house')[0]; const wild = p.near(surveyFor(seed).places.home, (i) => G.apart2(i, p.store().at) > 900 && G.openAt(p.w, L, i)); const o = (f = () => true) => p.offers().find((q) => q.act.kind === 'homes/lie' && f(q)); const bare = (q) => q.give.d.at === null;
    p.to(20); p.set(p.a, { health: 8, hunger: 0, ate: G.dayOf(p.w.t), woke: p.w.t - 13 * HOUR }).put(put(p.a, wild)); if (o(bare)?.say.key !== 'homes/lie-out' || o(bare).say.with?.n !== n) out.push(`${trait}, outside: ${JSON.stringify(o(bare)?.say)}`); p.press('homes/lie', bare, 0); p.to(6).run(1); if (p.p(p.a).health !== 8 - n) out.push(`${trait}: health ${p.p(p.a).health} after ${n} was said`);
    p.put(put(p.a, h.door)).run(60); if (o()?.say.key !== 'homes/nap') out.push(`by day: ${o()?.say.key}`);
    p.to(3); p.set(p.a, { worn: false, woke: p.w.t - 20 * HOUR }).put(put(p.a, h.door)).run(1); if (o()?.say.key !== 'homes/lie-late') out.push(`at three: ${o()?.say.key}`); p.press('homes/lie', undefined, 0); const was = p.w.news.length; p.to(6).run(1); const l = p.w.news.filter((q) => q.say.key.startsWith('homes/woke')).at(-1); if (l?.say.key !== 'homes/woke-up') out.push(`the morning after: ${l?.say.key}, ${was}`);
  }
  /* most of a sleep by a fire is not one in a bed */
  const p = new Settled(seed).met(); p.be(p.a); const h = of(p, 'house')[0]; const id = `x${p.w.next}`; const c = p.near(h.at, (i) => G.apart2(i, h.at) > 60 && G.openAt(p.w, L, i) && G.reach(p.w, L, i, h.door)); p.put(['hands', { do: 'thing', kind: 'hands/fire', land: L, at: c, more: { light: { r: 7, to: -1 } } }]); p.to(7); p.set(p.a, { worn: true, woke: p.w.t - 23 * HOUR, health: 5, hunger: 0 }).put(put(p.a, c)); if (!p.press('homes/lie', (q) => q.give.d.at === id, 0)) out.push('no sleep by the fire by day'); p.run(3250); p.give('world/stop', null).run(1); p.put(put(p.a, h.door)); p.press('homes/lie', undefined, 0); p.run(100); if (!p.p(p.a).worn) out.push('a sleep by the fire is paid as one in a bed');
  return out.length ? { bad: out.join('; ') } : {};
};
/** The house a button was pressed at is the one that is slept in, also by whoever has their own bed in another. */
const thatHouse = (seed) => {
  const p = new Settled(seed).met(); p.be(p.a); const h = of(p, 'house')[0]; const at = p.near(h.at, (i) => G.apart2(i, h.at) > 100 && G.openAt(p.w, L, i)); const own = `x${p.w.next}`; p.put(['homes', { do: 'thing', kind: 'homes/house', land: L, at, more: { town: h.town, beds: h.beds, n: { ...h.n } } }]); const from = G.worldText(p.w); let n = 0;
  for (const hour of [14, 21]) for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) {
    const c = h.at + v * WIDE + u; p.w = G.worldFrom(from); p.log = []; if (!G.openAt(p.w, L, c)) continue; p.w.slices.homes = { ...p.w.slices.homes, beds: { [p.a]: own } }; p.w.t = p.w.begun = DAY + ((hour + 17) % 24) * HOUR + 5; for (const q of Object.values(p.w.people)) q.lived = p.w.t; p.set(p.a, { worn: true, woke: p.w.t - 10 * HOUR, plan: null, u: G.uOf(c), v: G.vOf(c) }); G.touched(p.w);
    const o = p.offer('homes/lie', (q) => q.give.d.at === h.id && !q.say.key.startsWith('homes/to-')); if (!o) continue; p.send(o).run(1); const to = p.p(p.a).plan?.steps.map((q) => (q.do === 'sleep' ? q.at : q.do === 'act' ? q.act.on : null)).find((q) => q); if (to !== h.id) return { bad: `at ${hour}, ${G.apart2(c, h.at)} off: ${o.say.key} leads to ${to}` }; n++;
  }
  return n > 40 ? { n } : { bad: `offered at ${n} spots only` };
};
/** From outside the door the bed is offered and gone to, and that comes before felling; and in the afternoon one line says that the water will not go round. */
const home = (seed) => {
  const p = new Settled(seed).met(); p.be(p.a); const h = of(p, 'house')[0]; const c = p.near(h.door, (i) => G.apart2(i, h.at) > 60 && G.apart2(i, h.at) < 150 && G.openAt(p.w, L, i) && !G.thingsOf(p.w, L, 'hands/fire').some((x) => G.apart2(x.at, i) <= 9)); if (c === null) return { bad: 'no such place' };
  p.watch().to(15); p.to(15); full(p); for (const q of G.peopleOf(p.w)) p.put(idle(q.id)); for (const x of of(p, 'barrel')) x.holds = { water: 1 }; p.to(16); const told = () => p.w.news.filter((q) => q.say.key.startsWith('homes/water-')).length; p.run(1); settled(p); if (told() !== 1) return { bad: `told ${told()} times that the water is short` };
  p.to(21); p.set(p.a, { woke: p.w.t - 14 * HOUR, health: 5, hunger: 0, ate: G.dayOf(p.w.t) }).put(put(p.a, c)); const o = p.offer('homes/lie'); if (o?.say.key !== 'homes/to-bed' || o.rank >= 5) return { bad: `outside the door: ${JSON.stringify(o?.say)}, rank ${o?.rank}` }; p.press(o, undefined, 0); p.run(600); return G.offers.homes.asleep(p.w, p.a) && p.p(p.a).plan.steps[0].at === h.id ? {} : { bad: 'not in bed' };
};
/** Who gets the only beds there are: children, then the worn, then the weakest, then by number. */
const first = (seed) => {
  const p = new Settled(seed).met(); const l = more(p, 4); p.to(17); noSites(p); full(p); for (const q of G.peopleOf(p.w)) p.set(q.id, { health: 10, worn: false }); p.w.people[l[3]].born = 0; p.set(l[2], { worn: true }).set(l[1], { health: 3 }); p.w.slices.homes = { ...p.w.slices.homes, beds: {} }; const h = of(p, 'house')[0]; const got = []; for (let n = 1; n <= 4; n++) { const w = structuredClone(p.w); const q = new Play(seed, { begin: false }); q.w = w; w.things[h.id].beds = n; q.to(18).run(1); while (w.lands[L].due >= 0 && !Object.keys(w.slices.homes.beds).length) q.run(1); got.push(Object.keys(w.slices.homes.beds).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1))).join()); }
  const sort = (x) => [...x].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1))).join(); const want = [1, 2, 3, 4].map((n) => sort([l[3], l[2], l[1], p.a].slice(0, n))); return got.join('|') === want.join('|') ? {} : { bad: `${got.join(' | ')}, not ${want.join(' | ')}` };
};
/** A row that may fail in a few valleys: how many must hold. */
const atLeast = (n, want, all) => { if (all >= 100 && n < want) process.exitCode = 1; return `${n} of ${all}${all >= 100 && n < want ? `, and it should be ${want}: FAIL` : ''}`; };
const day = (l) => l.filter((x) => x.day).map((x) => x.day);
/** Three days of eight people with fires and houses: nobody stops in a fire, and no house stands so near one that its builders would. */
const flames = (seed) => {
  const p = new Settled(seed).met(); p.watch(); const S = p.store(); for (let i = 0; i < 6; i++) p.put(['life', { do: 'join', name: `Reed ${i}`, born: -400, look: i, trait: 'hardy', land: L, at: S.at, town: T }]); p.put(['life', { do: 'goods', at: S.id, what: 'wood', n: 60 }], ['life', { do: 'goods', at: S.id, what: 'food', n: 60 }]); let sites = 0; const old = new Set(G.thingsOf(p.w, L).map((x) => x.id)); const next = () => { for (const what of ['house', 'shelter', 'barrel']) { const c = spotBy(p, what); if (c !== null) mark(p, what, c); } }; next();
  for (let i = 0; i < 3 * DAY; i += 10) { if (i && i % DAY === 0) next(); p.run(10); const f = G.thingsOf(p.w, L, 'hands/fire'); for (const q of G.peopleOf(p.w)) if (q.plan?.steps[0]?.do !== 'go' && f.some((x) => x.at === p.at(q.id))) return { bad: `${q.plan?.why.key} in a fire at ${p.w.t}` }; for (const x of G.thingsOf(p.w, L, 'homes/site')) if (!old.has(x.id)) { sites++; old.add(x.id); if (f.some((y) => G.apart2(y.at, x.at) <= (x.shut ? 16 : 4))) return { bad: 'a mark right beside a fire' }; } }
  const [x] = G.thingsOf(p.w, L, 'homes/site'); const at = p.near(S.at, (c) => G.openAt(p.w, L, c) && G.apart2(c, S.at) > 60 && G.apart2(c, S.at) < 200); p.put(['homes', { do: 'thing', kind: 'homes/site', land: L, at, more: { town: T, holds: { wood: 4 }, room: 11, n: { what: 'house', built: 1 } } }]); void x; const me = p.a; p.be(me); p.put(['life', { do: 'move', who: me, land: L, at: at + 2 }]); const no = G.PARTS.hands.part.fits(p.w, p.p(me), 'hands/fire', at + 3); return no?.key === 'hands/site-near' ? { sites } : { bad: `a fire beside a house that is being built: ${no?.key}` };
};
/* ---- the beginning, and what everything becomes ---- */
const MARKS = (what) => (o) => o.give.d.what === what; const kinds = (p, re) => G.thingsOf(p.w, L).filter((x) => re.test(x.kind));
/** By the buttons: marked, filled with what it takes, and built, all by whoever is steered. The thing it became, or why not. */
const make = (p, what) => {
  const { of: good, n, kind } = G.BUILDS[what]; const o = p.offer('homes/mark', MARKS(what)); if (!o) return `${what} is not on the Make page`; if (o.cost?.[good] !== n) return `${what}: the price is not said`; const had = new Set(kinds(p, /./).map((x) => x.id)); if (!p.press(o)) return `${what} cannot be marked`; const x = of(p, 'site').at(-1); if (!x || G.builtOf(x) !== what) return `no mark for ${what}`;
  p.put(put(p.a, G.stand(p.w, L, x.door ?? x.at))); for (let k = 0; k < 12 && G.fitsIn(x, good) > 0; k++) { p.set(p.a, { load: { [good]: Math.min(G.BUILDS[what].of === 'wood' ? 2 : 8, G.fitsIn(x, good)) } }); p.run(1); if (!p.press('homes/stack')) return `${what}: nothing can be put there`; } if (p.w.things[x.id].holds[good] !== n) return `${what}: ${p.w.things[x.id].holds[good]} of ${n} lie there`;
  if (!p.press('homes/build')) return `${what} cannot be built`; const l = kinds(p, /./).filter((y) => !had.has(y.id) && y.kind === kind); return l.length === 1 && !p.w.things[x.id] ? l[0] : `${what}: ${l.length} stand there`;
};
/** Alone, before the two have met: a shelter and a basket from nothing but sticks, with bare hands and in seconds. */
const firstDay = (seed) => {
  const p = new Play(seed); p.alone(p.a); p.watch(); p.set(p.a, { practice: {} }); if (kinds(p, /^(life|homes)\//).length || p.w.towns[T].store !== G.NO_STORE || p.w.towns[T].name) return { bad: 'something stands there already' }; const out = {};
  for (const what of ['shelter', 'basket']) { p.set(p.a, { load: {} }); p.run(1); if (!p.press('homes/mark', MARKS(what))) return { bad: `${what} cannot be marked with empty hands` }; const x = of(p, 'site')[0]; if (!x) return { bad: 'no mark' }; const no = p.offers().find((o) => o.act.kind === 'homes/build'); if (no?.whyNot?.key !== 'homes/needs-first') return { bad: `with nothing there the button says ${no?.whyNot?.key}` }; const n = G.BUILDS[what].n; p.set(p.a, { load: { withies: n } }); p.run(1); const t = p.w.t; if (!p.press('homes/stack') || !p.press('homes/build')) return { bad: `${what} cannot be built alone` }; out[what] = p.w.t - t; if (of(p, 'site').length || out[what] > 300) return { bad: `${what} took ${out[what]} ticks` }; }
  const b = p.store(); if (!b?.n.basket || b.room !== G.ROOM.basket || b.town !== T) return { bad: 'the basket is not the store of the camp' }; if (!p.offers().some((o) => o.say.key.startsWith('hands/put'))) { p.set(p.a, { load: { food: 1 } }); p.put(put(p.a, b.at)).run(1); if (!p.offers().some((o) => o.act.kind === 'hands/put')) return { bad: 'nothing can be put into it' }; } return p.bag.refused.length ? { bad: JSON.stringify(p.bag.refused[0]) } : out;
};
/** Everything there is to mark, one after the other in one camp: what it becomes, whose it is, and which store is the first. Then a basket is taken away with what is in it. */
const becomes = (seed) => {
  const p = new Play(seed).met(); p.be(p.a); p.watch(); p.to(8); for (const q of G.peopleOf(p.w)) if (q.id !== p.a) p.put(idle(q.id)); const town = () => p.w.towns[T]; const at = {}; const all = {}; p.set(p.a, { practice: { builder: 60 } });
  for (const what of ['shelter', 'basket', 'basket', 'barrel', 'house', 'cart', 'store']) { p.set(p.a, { hunger: 0, worn: false, load: {}, health: 10 }); if (G.isDark(p.w.t)) p.to(8); const c = spotBy(p, what, G.heartOf(p.w, town()), 9); if (c === null) return { bad: `no room for ${what}` }; p.put(put(p.a, G.stand(p.w, L, c))).run(1); const x = make(p, what); if (typeof x === 'string') return { bad: x }; if (x.town !== T) return { bad: `${what} is ${x.town}'s` }; at[what] ??= x; all[x.id] = what; if (what === 'basket' && town().store !== at.basket.id) return { bad: 'the first basket is not the store' }; }
  if (at.house.beds !== 3 || at.house.shut?.length !== 5 || at.shelter.beds || at.barrel.room !== 40 || at.cart.room !== G.ROOM.cart || !at.cart.pull || at.store.room !== G.ROOM.store || at.store.n.basket) return { bad: JSON.stringify(at) }; if (G.offers.homes.beds(p.w, T) !== 3) return { bad: 'a shelter counts as a bed' };
  if (town().store !== at.store.id || G.storesOf(p.w, T).length !== 3) return { bad: `the store is ${all[town().store]}, ${G.storesOf(p.w, T).length} in all` };
  const b = p.w.things[at.basket.id]; b.holds = { hide: 3 }; b.tools = [{ what: 'axe', level: 1, left: 4 }]; p.bag.flow.hide = (p.bag.flow.hide ?? 0) + 3; p.put(put(p.a, G.stand(p.w, L, at.store.at))).run(1); if (p.offers().some((o) => o.act.kind === 'homes/take-away' && o.act.on === at.store.id)) return { bad: 'the wooden store can be taken away' };
  p.set(p.a, { load: {} }); p.put(put(p.a, G.stand(p.w, L, b.at))).run(1); const o = p.offers().find((q) => q.act.kind === 'homes/take-away'); if (!o) return { bad: 'the basket cannot be taken away' }; for (const x of kinds(p, /./)) if (x.kind === 'life/store' && x !== b && x.n.basket && G.apart2(x.at, b.at) <= 5) return {}; p.give(o.give.k, { at: b.id }).run(80);
  if (p.w.things[b.id]) return { bad: 'the basket is still there' }; if (!G.thingsOf(p.w, L, 'hands/heap').some((x) => x.at === b.at && x.holds.hide === 3) || !G.thingsOf(p.w, L, 'hands/lying').some((x) => x.at === b.at && x.n.what === 'axe')) return { bad: `what was in it is gone: ${JSON.stringify(G.thingsOf(p.w, L).filter((x) => G.apart2(x.at, b.at) < 9 || /heap|lying/.test(x.kind)))}` }; return p.bag.refused.length ? { bad: JSON.stringify(p.bag.refused[0]) } : { all: 1 };
};
/** The only basket taken away: the camp has no store again and stays where it was. */
const lastBasket = (seed) => { const p = new Play(seed).met(); p.be(p.a); p.watch(); const c = spotBy(p, 'basket'); p.put(put(p.a, G.stand(p.w, L, c))).run(1); const x = make(p, 'basket'); if (typeof x === 'string') return { bad: x }; if (!p.press('homes/take-away')) return { bad: 'not offered' }; const t = p.w.towns[T]; return t.store === G.NO_STORE && G.heartOf(p.w, t) === x.at && !kinds(p, /^life\/store/).length ? {} : { bad: JSON.stringify(t) }; };
/** A sign by the camp names it, one far off begins another town; what is no name does nothing; and who lives there is said by whoever stands there. */
const signs = (seed) => {
  const p = new Play(seed).met(); p.be(p.a); p.watch(); p.to(8); held(p); const c = spotBy(p, 'sign'); p.put(put(p.a, G.stand(p.w, L, c))).run(1); const x = make(p, 'sign'); if (typeof x === 'string') return { bad: x }; if (x.town !== T || Object.keys(p.w.towns).length !== 1 || p.w.towns[T].name) return { bad: 'a sign by the camp is not the camp\'s' };
  for (const d of [null, {}, { town: T }, { town: T, name: '' }, { town: T, name: '   ' }, { town: T, name: 7 }, { town: T, name: 'x'.repeat(41) }, { town: 't77', name: 'Ford' }, { town: 'constructor', name: 'Ford' }]) p.give('homes/name', d).run(1); if (p.w.towns[T].name || p.bag.refused.length) return { bad: `it is called ${p.w.towns[T].name}` }; p.give('homes/name', { town: T, name: '  Three   Oaks ' }).run(1); if (p.w.towns[T].name !== 'Three Oaks') return { bad: `it is called ${p.w.towns[T].name}` };
  const heart = G.heartOf(p.w, p.w.towns[T]); const { part } = G.PARTS.homes; const far = p.near(heart, (i) => G.apart2(i, heart) > 520 && G.openAt(p.w, L, i) && !part.fits(p.w, p.me, 'homes/mark', i, { what: 'sign' })); if (far === null) return { skip: 1 }; p.set(p.a, { load: {}, hunger: 0 }).put(put(p.a, far)).run(1); const y = make(p, 'sign'); if (typeof y === 'string') return { bad: y };
  const t = p.w.towns[y.town]; if (y.town === T || !t || t.name || t.store !== G.NO_STORE || t.at !== y.at || t.land !== L) return { bad: `the far sign is ${JSON.stringify(t)}` }; if (p.p(p.a).town !== T) return { bad: 'somebody moved without being told to' }; if (!p.press('homes/live')) return { bad: 'nobody can live there' }; if (p.p(p.a).town !== y.town || p.p(p.b).town !== T || G.offers.life.eats(p.w, y.town) !== 1) return { bad: 'not moved, or somebody else too' };
  p.set(p.a, { load: {} }).run(1); const h = make(p, 'basket'); return typeof h === 'string' ? { bad: h } : h.town === y.town && t.store === h.id ? { two: 1 } : { bad: 'what is built there is not theirs' };
};
const held = (p) => { for (const q of G.peopleOf(p.w)) if (q.id !== p.a) p.put(idle(q.id)); };
/** Two in a little shelter: rested, and well by one, as by a fire that burns; there is no room for a third, and it is nobody's bed. A free bed goes before it. */
const sheltered = (seed) => {
  const p = new Play(seed).met(); const [c, d] = more0(p, 2); p.watch(seed % 2 === 0); p.to(20); held(p); const at = spotBy(p, 'shelter'); const id = `x${p.w.next}`; p.put(['homes', { do: 'thing', kind: 'homes/shelter', land: L, at, more: { town: T, n: {} } }]); if (G.offers.homes.beds(p.w, T) || G.offers.homes.bedless(p.w, T) !== 4) return { bad: 'it counts as a bed' }; const by = G.stand(p.w, L, at + WIDE); const lies = (i) => p.p(i).plan?.steps.find((q) => q.do === 'sleep')?.at;
  for (const i of [p.a, p.b]) { p.set(i, { health: 5, hunger: 0, ate: G.dayOf(p.w.t), woke: p.w.t - 13 * HOUR, worn: true, trait: 'charismatic' }); p.be(i); p.put(put(i, by)).run(1); if (G.offers.homes.shelterBy(p.w, i)?.id !== id) return { bad: 'no room for one of the two' }; const o = p.offer('homes/lie'); if (o?.say.key !== 'homes/lie-shelter') return { bad: `the button says ${o?.say.key}` }; p.press(o, undefined, 0); p.run(60); if (lies(i) !== id) return { bad: 'not in it' }; } if (p.at(p.a) === p.at(p.b)) return { bad: 'one lies on the other' };
  p.be(c); p.put(put(c, by)).run(1); if (G.offers.homes.shelterBy(p.w, c) || p.offers().some((o) => o.act.kind === 'homes/lie' && o.act.on === id)) return { bad: 'a third is let in' }; void d; p.be(null); p.to(6).run(HOUR + 1); for (const i of [p.a, p.b]) if (p.p(i).worn || p.p(i).health !== 6) return { bad: `worn ${p.p(i).worn}, health ${p.p(i).health}` };
  const q = new Settled(seed).met(); q.be(q.a); const s2 = spotBy(q, 'shelter'); q.put(['homes', { do: 'thing', kind: 'homes/shelter', land: L, at: s2, more: { town: T, n: {} } }]); q.to(21); q.set(q.a, { woke: q.w.t - 13 * HOUR }).put(put(q.a, of(q, 'house')[0].door)).run(1); return q.offer('homes/lie')?.say.key === 'homes/lie' ? {} : { bad: 'a bed does not go first' };
};
const more0 = (p, n) => { const from = p.w.next; for (let i = 0; i < n; i++) p.put(['life', { do: 'join', name: `Reed ${i}`, born: -400, look: i, trait: 'charismatic', land: L, at: p.at(p.a), town: T }]); return Array.from({ length: n }, (_, i) => `p${from + i}`); };
/** Where anything small may stand: what the button takes is done and what it does not take does nothing, for a plain reason; never on water, a way, a doorstep or another thing; and nobody is cut off by any of it. */
const small = (seed) => {
  const p = new Settled(seed).met(); p.be(p.a); p.watch(); p.to(8); held(p); const { part } = G.PARTS.homes; const heart = p.store().at; const g = G.gridOf(p.w, L).ground; const all = ['shelter', 'basket', 'store', 'barrel', 'sign', 'cart']; let yes = 0; let no = 0; const why = new Set(); const text = G.worldText(p.w);
  for (let k = 0; k < 90; k++) { const i = (seed * 37 + k * 53) % 529; const c = heart + (Math.floor(i / 23) - 11) * WIDE + (i % 23) - 11; if (c < 0 || c >= WIDE * G.HIGH) continue; const what = all[k % 6]; p.w = G.worldFrom(text); p.log = []; const n = part.fits(p.w, p.me, 'homes/mark', c, { what }); p.give('homes/mark', { what, at: c }).run(1); for (let j = 0; j < 4000 && p.me.plan; j++) p.run(1); const x = of(p, 'site')[0];
    if (n) { no++; why.add(n.key); if (x) return { bad: `${what} at ${c}: ${n.key}, and it is marked` }; continue; } yes++; if (!x || x.at !== c) return { bad: `${what} fits at ${c} and is not marked` }; if (x.shut || !'.w'.includes(g[c])) return { bad: `${what} on ${g[c]}` };
    for (const y of G.thingsOf(p.w, L)) if (y !== x && (y.at === c && !/heap|lying|yard/.test(y.kind) || y.door === c || y.shut?.includes(c) || y.way?.cells.includes(c))) return { bad: `${what} on ${y.kind}` }; }
  const odd = [...why].find((k) => !/^homes\/no-(open|trees|near|way)$/.test(k)); return odd ? { bad: odd } : yes && no ? { yes, no } : { bad: `${yes} and ${no}` };
};
/** Six without a barrel, for four days: each goes to the river once a day by themselves and nobody goes thirsty. Whoever is steered and does not drink is told so at 16 and tired the morning after; one press at the river is enough. */
const river = (seed) => {
  const p = new Settled(seed).met(); for (const x of of(p, 'barrel')) p.put(['homes', { do: 'gone', id: x.id }]); more(p, 4); if (seed % 2) p.watch(); p.to(6).run(1); let far = 0;
  for (let d = 0; d < 4; d++) { settled(p.to(18)); p.store().holds.food = 99; const { day, who } = p.w.slices.homes.drank; const l = G.peopleOf(p.w).filter((q) => !(day === G.dayOf(p.w.t) && who[q.id])); far = Math.max(far, l.length); settled(p.to(19)); if (Object.keys(p.w.slices.homes.dry).length) return { bad: `day ${d}: ${Object.keys(p.w.slices.homes.dry).length} went without water, ${l.map((q) => q.plan?.why.key)}` }; settled(p.to(7)); }
  if (far) return { bad: `${far} had not drunk by 18` }; p.watch(); p.be(p.a); p.to(16).run(HOUR / 2 + 20); if (!p.w.news.some((n) => n.say.key === 'homes/drink-yet' && n.who.includes(p.a))) return { bad: 'nobody is told' }; settled(p.to(19)); if (!p.w.slices.homes.dry[p.a]) return { bad: 'not thirsty' }; settled(p.to(6)); if (!p.p(p.a).worn) return { bad: 'not tired' };
  p.to(10); const g = G.gridOf(p.w, L).ground; const bank = p.near(p.store().at, (c) => g[c] === '.' && [1, -1, WIDE, -WIDE].some((k) => '~:='.includes(g[c + k]))); p.set(p.a, { load: {} }).put(put(p.a, bank)).run(1); if (!p.press('homes/drink')) return { bad: 'no drink at the river' }; if (p.offers().some((o) => o.act.kind === 'homes/drink')) return { bad: 'offered again' }; settled(p.to(19)); return p.w.slices.homes.dry[p.a] ? { bad: 'thirsty after a drink' } : {};
};
/** Four marks at once in one town with what they take in its store: by the third evening all of it stands, brought and built by whoever was free. */
const several = (seed) => {
  const p = new Settled(seed).met(); more(p, 4); if (seed % 2) p.watch(); p.store().holds = { food: 200, wood: 40, withies: 30 }; p.to(8); const l = ['shelter', 'sign', 'barrel', 'basket']; for (const what of l) { const c = spotBy(p, what); if (c === null) return { bad: 'no room' }; mark(p, what, c); } const from = p.w.t; let when = 0; for (let h = 0; h < 60 && !when; h++) { p.run(HOUR); if (!of(p, 'site').length) when = p.w.t; }
  return when ? { hours: (when - from) / HOUR } : { bad: `left: ${of(p, 'site').map((x) => `${G.builtOf(x)} ${x.n.built} with ${JSON.stringify(x.holds)}`)}` };
};
/** From before: a mark that says nothing is a house, a barrel holds as many loads as it did, and what the towns had in mind to build is forgotten. */
const older = (seed) => {
  const p = new Settled(seed).met(); const { part } = G.PARTS.homes; const c = spot(p); if (c < 0) return { bad: 'no room' }; const id = mark(p, 'house', c, { built: 11, holds: { wood: 1 } }); delete p.w.things[id].n.what; const b = of(p, 'barrel')[0]; b.room = 20; b.holds = { water: 15 }; const was = p.w.slices.homes; const got = part.upgrade({ beds: { p2: 'x3' }, dry: {}, thirsty: {}, bad: {}, spots: { [T]: 5 }, not: [[L, 5]] }, 1, p.w); p.w.slices.homes = was; if ('spots' in got || 'not' in got || got.beds.p2 !== 'x3' || !got.drank) return { bad: JSON.stringify(got) }; if (b.room !== 40 || b.holds.water !== 15 || G.fitsIn(b, 'water') !== 5) return { bad: `a barrel of ${b.room}` };
  p.be(p.a); p.to(8); p.set(p.a, { load: {}, worn: false }).put(put(p.a, G.stand(p.w, L, c))).run(1); p.press('homes/build'); return of(p, 'house').some((x) => x.at === c && x.beds) ? {} : { bad: 'no house of it' };
};
/** The story points at what is marked, and says nothing of homes when nothing is. */
const story = (seed) => { const p = new Settled(seed).met(); p.be(p.a); held(p); p.set(p.a, { load: {} }).run(1); const says = () => { const g = G.PARTS.homes.part.goal(p.w); return g ? `${g.say.key} ${g.say.with?.what ?? ''}`.trim() : ''; }; more(p, 3); if (says()) return { bad: `with nothing marked: ${says()}` }; const c = spotBy(p, 'shelter'); const id = mark(p, 'shelter', c); p.store().holds = { food: 2 }; const got = [says()]; p.store().holds.withies = 4; got.push(says()); p.w.things[id].holds.withies = 2; got.push(says()); return got.join() === 'homes/to-stack withies,homes/from-store withies,homes/go-on' ? {} : { bad: got.join() }; };

const word = process.argv[2]; const helper = word !== 'touch' && await rows(import.meta.url, [
  ['nobody stands in a fire', 16, flames, (l) => `${l.reduce((n, x) => n + (x.sites ?? 0), 0)} marks`],
  ['a house by one, two and four', 6, pace, (l) => `${l[0].a}, ${l[0].b} and ${l[0].c} ticks`], ['four with timber for five pieces', 20, short], ['left at every piece for ten days, open and closed', 4, leave],
  ['two, and two who join: a bed for each', 100, (s) => housed(s), (l) => `Housed: ${atLeast(l.filter((x) => x.day).length, 98, l.length)}; first all housed on day ${middle(day(l))?.toFixed(1)}, at worst ${Math.max(...day(l)).toFixed(1)}${l.some((x) => x.none) ? `; ${l.find((x) => x.none).why}` : ''}`],
  ['rough, sound, and made sound', 6, grade], ['water for five of eight, 20 evenings', 10, thirst], ['water by themselves and by hand', 20, carried], ['every way to sleep, near and far', 10, night], ['three beds and five people, 20 nights', 6, crowded], ['whoever sat up', 20, watcher],
  ['asleep, left and taken again', 20, steered], ['twenty asleep, nine beds', 10, many], ['whose bed', 20, whose], ['nobody left, and two come again', 20, empty], ['room for four houses', 200, ground, (l) => `Four in ${atLeast(l.filter((x) => x.n >= 4).length, 196, l.length)}`], ['a site by hand', 20, byHand],
  ['elbow room for four', 20, elbows], ['one of four is steered, and tools down after dark', 20, taken], ['what a button says of a sleep, and the morning', 10, says], ['the house of the button is the one slept in', 10, thatHouse], ['who gets a bed first', 20, first], ['to bed from outside, and a word about the water', 20, home], ['two are quicker than one, and nothing left to build', 20, quicker], ['guests, and wood for the fire', 10, guests], ['a bed is kept until 21', 20, kept], ['the fire is fed at dusk', 20, fed],
  ['the first day: a shelter and a basket alone', 40, firstDay, (l) => `${middle(l.map((x) => x.shelter))} and ${middle(l.map((x) => x.basket))} ticks`], ['everything that can be marked', 20, becomes, (l) => `${l.filter((x) => x.all).length} to the end`], ['the only basket taken away', 20, lastBasket], ['a sign, a second town, and who lives there', 20, signs, (l) => `${l.filter((x) => x.two).length} with a second town`], ['two in a little shelter', 20, sheltered], ['where small things may stand', 20, small, (l) => `${l.reduce((n, x) => n + (x.yes ?? 0), 0)} marked, ${l.reduce((n, x) => n + (x.no ?? 0), 0)} not`],
  ['a drink at the river once a day', 10, river], ['four marks at once', 20, several, (l) => `${middle(l.map((x) => x.hours ?? 99))} hours, at most ${Math.max(...l.map((x) => x.hours ?? 99))}`], ['nothing is begun by itself', 6, alone], ['from before', 10, older], ['what the story says', 10, story],
]);

/* ---- the page, by one thumb ---- */
const worldOf = (p) => p.evaluate(() => JSON.parse(JSON.stringify(__genesis.world())));
/** A store, a house and a barrel in the world on the page, as `Settled` has them. Only this check knows the entry. */
async function lay(p) {
  const w = await worldOf(p); const had = new Set(Object.keys(w.things)); const { town } = homestead(w, undefined, { fire: false }); const l = Object.values(w.things).filter((x) => !had.has(x.id)).map(({ id, kind, land, at, ...more }) => ({ do: 'thing', kind, land, at, more })); const st = l.find((x) => x.kind === 'life/store'); const taken = new Set(Object.values(w.things).flatMap((x) => [x.at, x.door, ...x.shut ?? []]));
  const c = around(st.at, 40).find((c) => G.apart2(c, st.at) >= 4 && G.openAt(w, L, c) && !taken.has(c)); l.push({ do: 'thing', kind: 'homes/barrel', land: L, at: c, more: { town, holds: {}, room: 40 } });
  await p.evaluate((l, town, k, at) => { const g = __genesis; const h = g.parts.find((x) => x.entry && x.name === 'homes'); const was = h.entry; h.entry = (w, e) => (e.k === 'homes/laid-by-a-check' ? [...l, { do: 'town', id: town, set: { name: 'Alderford', store: `x${w.next + k}`, at } }] : was(w, e)); g.session().give('homes/laid-by-a-check', null, 'u0'); g.session().run(1); h.entry = was; }, l, town, l.indexOf(st), st.at);
  if (!await p.evaluate(() => { const w = __genesis.world(); return w.things[w.towns[__genesis.steered().town].store]?.kind === 'life/store'; })) throw new Error('nothing was laid out');
}
/** Everything is touched where a thumb would touch it. Only the clock is helped on: a piece of a house is 40 seconds, and nobody learns more from the second ten of them. */
async function hand(b, url, seed, shots, keys = false) {
  const c = await b.createBrowserContext(); const p = await c.newPage(); await p.setViewport(keys ? { width: 1280, height: 800 } : { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const faults = []; p.on('pageerror', (e) => faults.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') faults.push(m.text()); });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const text = () => p.evaluate(() => document.querySelector('.gw')?.innerText.replace(/\n+/g, ' | ') ?? ''); let n = 0; const shot = async (name) => { if (shots) await p.screenshot({ path: join(shots, `${seed}-${String(++n).padStart(2, '0')}-${name}.png`) }); };
  const until = async (f, what, seconds, ...arg) => { const end = Date.now() + seconds * 1000; while (Date.now() < end) { const r = await p.evaluate(f, ...arg); if (r) return r; await sleep(60); } throw new Error(`${what} never came. On the screen: ${(await text()).slice(0, 400)}`); };
  const place = (t) => find(p, t);
  const own = (t) => p.evaluate((t) => { const e = [...document.querySelectorAll('.gw-acts button')].find((e) => __is(e, t) && e.getAttribute('aria-disabled') !== 'true'); return e ? e.dataset.key ?? 'touch' : null; }, t); const focused = (t) => p.evaluate((t) => __is(document.activeElement?.closest('button'), t), t);
  const byKeys = async (t, seconds) => { const end = Date.now() + seconds * 1000; let i = null; while (!(i = await own(t)) && Date.now() < end - seconds * 600) await sleep(80); await sleep(380); await find(p, t, true); /* one that has just changed does nothing yet, and says so */ i = await own(t); if (i && !await p.$('.gw-two')) { await p.keyboard.press(i); await sleep(260); return; } if (!await place(t) && !await p.$('.gw-over')) await bring(p, t, true); for (let k = 0; k < 40; k++) { if (await focused(t)) { await p.keyboard.press('Enter'); await sleep(260); await settle(p, true); return; } await p.keyboard.press('Tab'); await sleep(20); } throw new Error(`the keys never get to "${t}". On the screen: ${(await text()).slice(0, 400)}`); };
  /** What lies over the page goes away again. */
  const shut = async () => { if (keys) { if (await p.$('.gw-over, .gw-card')) await p.keyboard.press('Escape'); } else { const x = await place('Close'); if (x) await p.touchscreen.tap(x.x, x.y); } await sleep(200); };
  const press = async (t, seconds = 6) => { if (keys) return byKeys(t, seconds); const end = Date.now() + seconds * 1000; let at = null; while (Date.now() < end && !(at = await place(t))) { if (end - Date.now() < seconds * 600 && !await p.$('.gw-over')) await bring(p, t); else if (await own(t) && await place('Close')) await shut(); /* it is behind the open list */ await sleep(80); } if (!at) throw new Error(`no button "${t}". On the screen: ${(await text()).slice(0, 400)}`); for (let was = null, k = 0; k < 8 && at && (!was || was.x !== at.x || was.y !== at.y); k++) { was = at; await sleep(380); at = await place(t); } if (!at) { if (Date.now() < end) return press(t, Math.max(1, (end - Date.now()) / 1000)); throw new Error(`"${t}" went away`); } await p.touchscreen.tap(at.x, at.y); await sleep(260); await settle(p); }; // it has to have stood still in its place: just after a change a press still means what was there
  const run = (k) => p.evaluate((k) => { __genesis.session().run(k); }, k); const wait = async (f, what, ticks, ...arg) => { for (let i = 0; i < ticks; i += 40) { if (await p.evaluate(f, ...arg)) return; await run(40); await sleep(25); } throw new Error(`${what} never came. On the screen: ${(await text()).slice(0, 400)}`); };
  /** Tap along the way there, a stretch at a time, as somebody does who sees the way: until within `near` cells. */
  const goTo = async (cell, near = 1) => {
    let skip = 0, was = -1; for (let i = 0; i < (keys ? 150 : 30); i++) {
      const w = await p.evaluate(() => JSON.parse(JSON.stringify(__genesis.world()))); const q = Object.values(w.people).find((x) => x.by === 'u1'); const at = G.placeOf(w, q); if (Math.sqrt(G.apart2(at, cell)) <= near + 0.5) return true; const to = G.stand(w, L, cell); if (!G.reach(w, L, at, to)) return false;
      const way = []; for (let g = 0; g < 60_000 && way.at(-1) !== to; g += 400) { const c = G.along(w, L, at, to, g); if (c !== way.at(-1)) way.push(c); } if (at === was) skip++; else skip = 0; was = at; if (skip > 8) return false;
      const spots = await p.evaluate((way) => { const c = __genesis.engine.cam(); return way.map((q) => [(((q % 80) - 40 + 0.5) * 16 - c.cx) * c.zoom, ((Math.floor(q / 80) - 46 + 0.5) * 8 - c.cy) * c.zoom]); }, way); const seen = (await p.evaluate((l) => l.filter(([x, y]) => x > 16 && x < innerWidth - 16 && document.elementFromPoint(x, y)?.tagName === 'CANVAS'), spots)).slice(0, 14); const spot = seen[Math.max(0, seen.length - 1 - skip)]; if (!spot && !keys) return false;
      const me = await p.evaluate(() => { const e = __genesis.engine, c = e.cam(), a = e.framer.at(__genesis.steered()); return [(a[0] - c.cx) * c.zoom, (a[1] - c.cy) * c.zoom]; }); const ahead = spots[Math.min(2, spots.length - 1)]; const far = Math.hypot(ahead[0] - me[0], ahead[1] - me[1]);
      if (keys) { const dx = (ahead[0] - me[0]) / (far || 1), dy = (ahead[1] - me[1]) / (far || 1); const l = [...(Math.abs(dx) > 0.38 ? [dx > 0 ? 'ArrowRight' : 'ArrowLeft'] : []), ...(Math.abs(dy) > 0.38 ? [dy > 0 ? 'ArrowDown' : 'ArrowUp'] : [])]; for (const k of l) await p.keyboard.down(k); await sleep(Math.min(400, 60 + far * 2) + 40 * skip); for (const k of l) await p.keyboard.up(k); await sleep(100); continue; }
      if ((skip > 1 || Math.hypot(spot[0] - me[0], spot[1] - me[1]) < 44) && far > 2) { // too near to tap without tapping somebody: the thumb leans on the ring for a moment
        const r = await (await p.$('.gen-pad')).boundingBox(); const x = r.x + r.width / 2, y = r.y + r.height / 2; const h = await p.touchscreen.touchStart(x, y); await h.move(x + ((ahead[0] - me[0]) / far) * 36, y + ((ahead[1] - me[1]) / far) * 36); await sleep(180 + 60 * skip); await h.end(); await sleep(120); continue;
      }
      await p.touchscreen.tap(...spot); await sleep(120); if (await p.evaluate(() => !!document.querySelector('.gw-card'))) { const x = await place('Close'); if (x) await p.touchscreen.tap(x.x, x.y); await sleep(150); continue; }
      for (let k = 0; k < 40 && await p.evaluate(() => __genesis.session().waiting() || !!__genesis.steered().plan); k++) { await run(12); await sleep(25); } await sleep(350);
    } return false; };
  const load = (g) => p.evaluate((g) => __genesis.steered().load[g] ?? 0, g);
  try {
    await meant(p); await p.goto(`${url}?check=1&seed=${seed}`); await until(() => document.querySelectorAll('.gw-two button span').length === 2, 'the two', 20); const who = await p.evaluate(() => document.querySelectorAll('.gw-two button span')[0].innerText); await press('Hardy'); await press(who); await until(() => __genesis.engine.cam().zoom >= 2, 'coming down', 15); await sleep(300); await lay(p);
    // the two have met on an earlier day, and two more have come: that part of the game is others'
    await p.evaluate(() => { const w = __genesis.world(), s = w.slices.life; s.met = 1; const me = __genesis.steered(); for (const q of Object.values(w.people)) if (q !== me) { q.u = me.u + 4096; q.v = me.v; q.town = me.town; } const st = w.things[w.towns[me.town].store]; st.holds = { food: 60, wood: 30 }; }); await run(60); await sleep(500);
    const st = await p.evaluate(() => { const w = __genesis.world(); return w.things[w.towns[__genesis.steered().town].store].at; });
    // wood in the arms, to a good spot, and the stakes in
    await p.evaluate(() => { __genesis.steered().practice = { builder: 60 }; }); /* one who can do it, or the first house takes more than a day */ if (!await goTo(st, 1.5)) throw new Error('the store is not to be reached'); await press('hands/lift wood'); await wait(() => __genesis.steered().load.wood > 0, 'wood', 400); if (await load('wood') < 2) { await press('hands/lift wood'); await wait(() => __genesis.steered().load.wood > 1, 'more wood', 400); }
    // near the store, where there is ground for it: picked behind Make, and set down where it is shown
    const w0 = await worldOf(p); const spot = spotBy({ w: w0, a: 0, p: () => Object.values(w0.people).find((x) => x.by === 'u1') }, 'house', st, 9); if (spot === null) return { none: true };
    let marked = false, again = 0; for (const d of [0, 1, -1, 80, -80, 2, -2]) { if (!await goTo(spot + d, 1)) continue; await shot('lay-out'); await press('homes/mark house'); for (let k = 0; k < 20 && (!k || await p.evaluate(() => __genesis.session().waiting() || !!__genesis.steered().plan)); k++) { await run(20); await sleep(25); } await sleep(250); /* they walk there first */ if (await p.evaluate(() => Object.values(__genesis.world().things).some((x) => x.kind === 'homes/site'))) { marked = true; break; } again++; await shut(); }
    if (!marked) throw new Error('nowhere to lay out a house'); await wait(() => Object.values(__genesis.world().things).some((x) => x.kind === 'homes/site'), 'the stakes', 400); await sleep(400); await shot('stakes'); const at = await p.evaluate(() => Object.values(__genesis.world().things).find((x) => x.kind === 'homes/site').at);
    await press('homes/stack'); await wait(() => Object.values(__genesis.world().things).some((x) => x.kind === 'homes/site' && x.holds.wood), 'the stack', 400); await press('homes/build'); await sleep(600); await shot('building');
    // load after load, until it stands
    const work = async () => { for (let k = 0; k < 14; k++) {
      await wait(() => !__genesis.steered().plan, 'the end of the timber', 12_000); if (!await p.evaluate(() => Object.values(__genesis.world().things).some((x) => x.kind === 'homes/site'))) break; if (await p.evaluate(() => { const h = (7 + __genesis.world().t / 600) % 24; return h >= 18.5 || h < 6; })) break;
      await sleep(300); if (k % 2) await shot(`after-${k}`); if (await place('homes/build') && await p.evaluate(() => Object.values(__genesis.world().things).some((x) => x.kind === 'homes/site' && x.holds.wood > 0))) { await press('homes/build'); continue; }
      if (!await load('wood')) { if (!await goTo(st, 1.5)) throw new Error('back to the store: no way'); for (let j = 0; j < 4; j++) { await sleep(500); if (await load('wood') && !await place('hands/lift wood')) break; if (!await place('hands/lift wood')) await p.evaluate((st) => { const x = Object.values(__genesis.world().things).find((q) => q.at === st && q.kind === 'life/store'); x.holds.wood = 20; }, st); try { await press('hands/lift wood', 4); } catch (e) { await shut(); if (await load('wood')) break; if (j === 3) throw e; continue; } /* somebody else took the last of it */ await wait(() => !__genesis.steered().plan || __genesis.steered().plan.why.key === 'homes/building', 'the load', 400); if (await load('wood') > 1) break; } } await goTo(at + 80 * 2, 1); if (await place('homes/stack')) { await press('homes/stack'); await wait(() => !__genesis.steered().load.wood, 'the stack', 400); } if (await place('homes/build')) await press('homes/build');
    } }; await work();
    const stands = () => p.evaluate(() => { const l = Object.values(__genesis.world().things); return { houses: l.filter((x) => x.kind === 'homes/house').length, site: l.find((x) => x.kind === 'homes/site')?.n.built }; }); await sleep(300); await shot('built');
    // to bed by the button, and the night
    await p.evaluate(() => { const w = __genesis.world(); const h = (7 + w.t / 600) % 24; if (h >= 6 && h < 19.2) __genesis.session().run(Math.ceil((19.2 - h) * 600)); }); await sleep(300); const door = await p.evaluate(() => { const w = __genesis.world(), q = __genesis.steered(); const d = (x) => Math.hypot((x.at % 80) - q.u / 4096, Math.floor(x.at / 80) - q.v / 4096); const l = Object.values(w.things).filter((x) => x.kind === 'homes/house' && x.land === q.land).sort((a, b) => d(a) - d(b)); return l[0].door; });
    if (!await goTo(door, 1)) throw new Error('no way to the door'); await shot('dusk'); await press('homes/lie', 8); const from = Date.now(); await until(() => __genesis.steered().plan?.steps.some((s) => s.do === 'sleep'), 'lying down', 4); await sleep(900); await shot('asleep'); const seen = await text(); let morning = 0; let all = 0; const end = Date.now() + 60_000; while (Date.now() < end) { if (!all && await p.evaluate(() => Object.values(__genesis.world().people).every((q) => q.plan?.steps[0]?.do === 'sleep'))) all = Date.now(); if (await p.evaluate(() => (7 + __genesis.world().t / 600) % 24 >= 6 && (7 + __genesis.world().t / 600) % 24 < 12 && !__genesis.steered().plan)) { morning = Date.now(); break; } await sleep(60); }
    if (!morning) throw new Error(`the night does not end. ${seen.slice(0, 200)}`); const m = await p.evaluate(() => { const q = __genesis.steered(); return { worn: q.worn, health: q.health }; }); if (m.worn) throw new Error('slept in a house and worn'); if (!all || morning - all > 12_000) throw new Error(`a night of ${(morning - all) / 1000} s`); await sleep(300); await shot('morning');
    if ((await stands()).site !== undefined) { if (await load('wood') || await goTo(at + 80 * 2, 1)) await work(); await sleep(300); await shot('built-next-day'); } /* a house takes one person ten hours and three walks for wood: what is not done by dusk is done in the morning */ const built = await stands();
    // water: to the bank, draw, and pour
    const barrel = await p.evaluate(() => { const b = Object.values(__genesis.world().things).find((x) => x.kind === 'homes/barrel'); b.holds = {}; return b.at; }); const world = await p.evaluate(() => JSON.parse(JSON.stringify(__genesis.world()))); const g = G.gridOf(world, L).ground;
    const bank = Array.from(g, (x, c) => c).filter((c) => '.w'.includes(g[c]) && [1, -1, WIDE, -WIDE].some((d) => '~:='.includes(g[c + d] ?? ' ')) && G.openAt(world, L, c) && G.reach(world, L, barrel, c)).sort((a, b) => G.apart2(a, barrel) - G.apart2(b, barrel))[0];
    if (await load('wood')) { await goTo(st, 1.5); await press('hands/put wood'); await wait(() => !__genesis.steered().load.wood, 'empty arms', 400); }
    let water = 'no way to the water by taps'; if (await goTo(bank, 0.6) && (await sleep(1000), true) /* the buttons follow a moment after the steps */ && (await place('homes/draw') || await place('more'))) { await press('homes/draw'); await sleep(500); await shot('drawing'); await wait(() => __genesis.steered().load.water > 0, 'water', 600); if (await goTo(barrel, 1.5)) { await press('homes/pour'); await wait(() => !__genesis.steered().load.water, 'pouring', 400); await sleep(300); await shot('poured'); water = 'ok'; } }
    if (again) throw new Error(`${again} times a house was picked and not marked`); if (faults.length) throw new Error(`the page complains: ${faults[0]}`); return { ...built, night: (morning - all) / 1000, before: (all - from) / 1000, water };
  } catch (e) { await shot('fault').catch(() => {}); return { bad: `${e.message}${faults.length ? `; ${faults[0]}` : ''}` }; } finally { await c.close(); }
}
/** Everybody lies down, the night goes by quickly, and a thumb on the pad stops it. */
async function nightOf(b, url) {
  const c = await b.createBrowserContext(); const p = await c.newPage(); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const tap = async (t) => { for (let i = 0; i < 60; i++) { if (await find(p, t, true)) { await sleep(380); const at = await find(p, t, true); if (at) { await p.touchscreen.tap(at.x, at.y); await sleep(300); return; } } if (i % 10 === 9 && !await p.$('.gw-over')) await bring(p, t); await sleep(100); } throw new Error(`no button "${t}": ${await p.evaluate(() => document.querySelector('.gw').innerText.replace(/\\n+/g, ' | '))}`); };
  try {
    await meant(p); await p.goto(`${url}?check=1&seed=4`); await p.waitForSelector('.gw-two button'); const who = await p.evaluate(() => document.querySelectorAll('.gw-two button span')[0].innerText); await tap('Hardy'); await tap(who); await sleep(2500); await lay(p); const down = async () => { await p.evaluate(() => { const w = __genesis.world(); const h = (7 + w.t / 600) % 24; if (h >= 6 && h < 19.5) __genesis.session().run(Math.ceil((19.5 - h) * 600)); const q = __genesis.steered(); const x = Object.values(w.things).find((q) => q.kind === 'homes/house'); q.u = (x.door % 80) * 4096 + 2048; q.v = Math.floor(x.door / 80) * 4096 + 2048; __genesis.session().run(700); }); await sleep(400); await tap('homes/lie'); };
    await down(); const t0 = Date.now(); while (Date.now() - t0 < 30_000 && await p.evaluate(() => { const h = (7 + __genesis.world().t / 600) % 24; return h >= 12 || h < 6; })) await sleep(40); const night = (Date.now() - t0) / 1000; const well = await p.evaluate(() => !__genesis.steered().worn);
    await p.evaluate(() => { __genesis.session().run(600); const st = Object.values(__genesis.world().things).filter((x) => x.kind === 'life/store'); for (const s of st) s.holds.food = 60; }); await down(); await sleep(700); const pad = await (await p.$('.gen-pad')).boundingBox(); const a = await p.evaluate(() => __genesis.world().t); await sleep(400); const f = await p.evaluate(() => __genesis.world().t); const h = await p.touchscreen.touchStart(pad.x + pad.width / 2, pad.y + pad.height / 2); await h.move(pad.x + pad.width / 2 + 34, pad.y + pad.height / 2); await sleep(500); const g = await p.evaluate(() => __genesis.world().t); await sleep(1000); const i = await p.evaluate(() => ({ t: __genesis.world().t, up: __genesis.steered().plan?.steps[0]?.do !== 'sleep' })); await h.end();
    return { night, well, fast: (f - a) / 0.4, slow: i.t - g, up: i.up };
  } finally { await c.close(); }
}
if (!helper && (!word || 'touch the night on the page by the keys'.includes(word))) {
  const site = createRequire(fileURLToPath(new URL('../../site/package.json', import.meta.url))); const chrome = process.env.CHROME ?? '/usr/bin/google-chrome'; let puppeteer; try { puppeteer = (await import(pathToFileURL(site.resolve('puppeteer-core')))).default; } catch { /* said below */ }
  if (!puppeteer || !existsSync(chrome)) { console.log('FAIL the page: not run, it needs npm install in site/ and Chromium'); process.exitCode = 1; } else {
    const dir = mkdtempSync(join(tmpdir(), 'genesis-homes-')); writeFileSync(join(dir, 'game.html'), await onePage({ big: true })); const url = pathToFileURL(join(dir, 'game.html')).href; const b = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] }); const fail = (x) => { process.exitCode = 1; return `FAIL ${x}`; };
    try {
      if (word !== 'touch' && word !== 'by the keys') { const n = await nightOf(b, url); const ok = n.night < 12 && n.well && n.fast > 200 && n.slow < 40 && n.up; const line = `the night on the page, all asleep: it takes ${n.night.toFixed(1)} s of 12, ${n.fast.toFixed(0)} ticks a second; with a thumb on the pad ${n.slow}${n.up ? ', and up' : ''}${n.well ? '' : ', worn'}`; console.log(ok ? `ok   ${line}` : fail(line)); }
      if (word !== 'touch') { const k = await hand(b, url, 3, process.argv[3], true); const line = `a house, a bed and water by the keys alone, 1280 x 800: ${JSON.stringify(k)}`; console.log(k.bad || k.site !== undefined || k.water !== 'ok' ? fail(line) : `ok   ${line}`); }
      const many = word === 'touch' ? Number(process.argv[3] ?? 2) : word === 'by the keys' ? 0 : 2; const first = Number(process.argv[5] ?? 1); const seeds = Array.from({ length: many }, (_, i) => first + i); const out = []; const lane = async () => { while (seeds.length) { const s = seeds.shift(); const r = await hand(b, url, s, process.argv[4]); out.push({ s, ...r }); if (word === 'touch') console.log(`     ${s}: ${JSON.stringify(r)}`); } }; await Promise.all([lane(), lane(), lane()].slice(0, Math.min(3, many)));
      const good = out.filter((x) => !x.bad && !x.none); const l = `a house, a bed and water by touch alone: ${good.length} of ${out.filter((x) => !x.none).length} with ground for one; built whole ${good.filter((x) => x.site === undefined).length}, water ${good.filter((x) => x.water === 'ok').length}; a night ${good.length ? Math.max(...good.map((x) => x.night)).toFixed(1) : '-'} s at most once everybody lies, and ${good.length ? Math.max(...good.map((x) => x.before)).toFixed(1) : '-'} s at most until they do${out.find((x) => x.bad) ? `. First: ${out.find((x) => x.bad).s}: ${out.find((x) => x.bad).bad}` : ''}`; console.log(good.length === out.filter((x) => !x.none).length ? `ok   ${l}` : fail(l));
    } finally { await b.close(); rmSync(dir, { recursive: true, force: true }); }
  }
}

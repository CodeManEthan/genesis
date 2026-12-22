// The rules of `homes`: a house by few and by many, whose bed is whose, what a night is worth, water, and ground to build on.
// `node scripts/game/homes.check.mjs [part of a row's name]`, after a build.
import { DAY, G, HOUR, L, Play, WIDE, middle, rows, surveyFor } from './play.mjs';

const T = 't2'; const load = (at, what, n) => ['hands', { do: 'goods', at, what, n }]; const of = (p, kind) => G.thingsOf(p.w, L, `homes/${kind}`); const NO = '';
const put = (who, at) => ['life', { do: 'move', who, land: L, at }]; const idle = (who, ticks = 9e6) => ['hands', { do: 'plan', who, plan: { from: 'hands', why: { key: 'hands/idle' }, steps: [{ do: 'wait', ticks }], gone: 0, start: 0 } }];
/** `n` more grown people for the town, by the store. */
const more = (p, n, trait = 'charismatic') => { const from = p.w.next; for (let i = 0; i < n; i++) p.put(['life', { do: 'join', name: `Reed ${i}`, born: -400, look: i, trait, land: L, at: p.store().at, town: T }]); return Array.from({ length: n }, (_, i) => `p${from + i}`); };
/** Nobody has a reason to go for food or water: for rows about something else. */
const full = (p) => { const s = p.store().holds; s.food = 400; for (const x of of(p, 'barrel')) x.holds = { water: 20 }; };
const noFires = (p) => { for (const x of G.thingsOf(p.w, L, 'hands/fire')) if (x.light.to < 0 || x.light.to > p.w.t) x.light.to = p.w.t - 2 * HOUR; };
const noSites = (p) => { for (const x of of(p, 'site')) p.put(['homes', { do: 'gone', id: x.id }]); };
/** Where the town would build next: the hour writes it down once somebody has no bed. */
const spot = (p) => { for (let i = 0; i < 3 && !(p.w.slices.homes?.spots?.[T] >= 0); i++) p.run(HOUR - (p.w.t % HOUR) + 1); return p.w.slices.homes?.spots?.[T] ?? -1; };
const site = (p, at, wood) => { for (const x of [...of(p, 'house'), ...of(p, 'site')]) if (G.apart2(x.at, at) <= 11) p.put(['homes', { do: 'gone', id: x.id }]); const id = `x${p.w.next}`; p.put(['homes', { do: 'thing', kind: 'homes/site', land: L, at, more: { town: T, holds: { wood }, room: 12, n: { built: 0 }, shut: [at, at + 1, at - 1, at + WIDE, at - WIDE], door: at + WIDE - 1 } }]); return id; };
const act = (id) => ({ kind: 'homes/build', on: id, need: 800, trade: 'builder' }); const toil = (who, id, n) => ['homes', { do: 'plan', who, plan: { from: 'homes', why: { key: 'homes/building' }, steps: Array.from({ length: n }, () => ({ do: 'act', act: act(id) })), gone: 0, start: 0 } }];

/* ---- building ---- */
const time = (seed, many) => {
  const p = new Play(seed).met(); const l = [p.a, p.b, ...more(p, 3)]; const c = spot(p); if (c < 0) return null; noSites(p); full(p); p.watch().to(7); const id = site(p, c, 6); p.w.things[id].n.built = 6; /* the second half of it, or one alone would be at it after dark */ for (const i of l) p.put(put(i, G.stand(p.w, L, c)), idle(i));
  for (const i of l.slice(0, many)) p.put(toil(i, id, 6)); const t = p.w.t; const beds = G.offers.homes.beds(p.w, T); while (p.w.things[id] && p.w.t - t < 11_000) p.run(1);
  const h = of(p, 'house').find((x) => x.at === c); return { ticks: 2 * (p.w.t - t), ok: !!h && h.town === T && h.beds === 3 && G.offers.homes.beds(p.w, T) === beds + 3 && h.shut?.length === 5 };
};
const pace = (seed) => { const [a, b, c] = [1, 2, 4].map((n) => time(seed, n)); if (!a || !b || !c) return { bad: 'no spot' }; if (!a.ok || !b.ok || !c.ok) return { bad: 'no sound house at the end' }; return Math.abs(a.ticks - 9600) > 96 || Math.abs(b.ticks - 4800) > 48 || a.ticks / c.ticks < 3.5 ? { bad: `${a.ticks}, ${b.ticks}, ${c.ticks} ticks` } : { a: a.ticks, b: b.ticks, c: c.ticks }; };
const short = (seed) => {
  const p = new Play(seed).met(); const l = [p.a, p.b, ...more(p, 2)]; const c = spot(p); noSites(p); full(p); p.watch().to(7); const id = site(p, c, 5); for (const i of l) p.put(put(i, G.stand(p.w, L, c)), toil(i, id, 6)); p.store().holds.wood = 0; const used = p.bag.flow.wood; p.bag.flow.wood = stock(p); void used; p.run(1100);
  const x = p.w.things[id]; return x?.n.built === 5 && !x.holds.wood && p.bag.flow.wood === stock(p) ? {} : { bad: `${x?.n.built} pieces, ${p.bag.flow.wood} loads counted and ${stock(p)} there` };
};
/** A far land closes its hour within half an hour: long enough for it to have done so. */
const settled = (p) => p.run(HOUR / 2 + 20);
const stock = (p) => [...Object.values(p.w.things).map((x) => x.holds?.wood ?? 0), ...Object.values(p.w.people).map((q) => q.load.wood ?? 0)].reduce((a, b) => a + b, 0);
/** By the button, piece after piece; away after each for ten days, the others held still: nothing falls down and nothing grows. */
const leave = (seed) => {
  const p = new Play(seed).met(); more(p, 2); const c = spot(p); noSites(p); full(p); p.to(7); const id = site(p, c, 12); p.be(p.a); const others = G.peopleOf(p.w).map((q) => q.id).filter((i) => i !== p.a); const { part } = G.PARTS.homes; const { next } = part; part.next = () => null;
  try { for (let k = 1; k <= 4; k++) {
    p.put(put(p.a, G.stand(p.w, L, c))); for (const i of others) p.put(idle(i)); if (!p.offer('homes/build')) return { bad: 'not offered' }; p.press('homes/build', undefined, 0); for (let t = 0; t < 1700 && (p.w.things[id]?.n.built ?? 12) < k; t++) p.run(1); if (p.w.things[id]?.n.built !== k) return { bad: `${p.w.things[id]?.n.built} pieces and not ${k}` }; p.give('world/stop', 0).run(1);
    p.w.done = {}; const was = JSON.stringify(p.w.things[id]); if (k % 2) p.away(240); else p.run(DAY * 10); if (JSON.stringify(p.w.things[id]) !== was) return { bad: `${was} is ${JSON.stringify(p.w.things[id])}` }; full(p); p.to(7); if (p.me?.id !== p.a) { p.set(p.a, { health: 10, down: null, hunger: 0 }); p.be(p.a); }
  } } finally { part.next = next; } return {};
};
/** Two, and two who join on the second day. Nobody is steered. */
const housed = (seed) => {
  const p = new Play(seed).met(); if (seed % 10 === 0) p.watch(); p.run(DAY); more(p, 2); let when = 0; for (let h = 0; h < 9 * 24 && !when; h++) { p.run(HOUR); if (!G.offers.homes.bedless(p.w, T)) when = p.w.t; } const l = G.peopleOf(p.w); if (l.length !== 4 || l.some((q) => q.hunger || q.health < 5)) return { bad: 'somebody is hungry or hurt' }; if (p.sums().length) return { bad: `loads lost: ${p.sums()}` };
  return when ? { day: when / DAY } : { none: 1, why: JSON.stringify([p.w.slices.homes.spots, of(p, 'site').map((x) => [x.n, x.holds])]) };
};
const grade = (seed) => {
  const p = new Play(seed).met(); const [r] = more(p, 2); const c = spot(p); noSites(p); full(p); p.watch().to(7); const plain = G.PARTS.jobs; const got = [];
  try { for (const g of ['rough', 'sound']) { G.PARTS.jobs = { part: { ...plain.part, version: 1 }, offers: { makes: () => g } }; const id = site(p, c, 12); p.w.things[id].n.built = 11; p.w.things[id].holds = { wood: 1 }; p.put(put(r, G.stand(p.w, L, c)), toil(r, id, 1)).run(1200); const h = of(p, 'house').find((x) => x.at === c); if (!h) return { bad: 'no house' }; got.push(h.beds);
    const text = JSON.stringify(h); if (g === 'rough') { p.give('homes/sound', h.id).run(1); if (JSON.stringify(p.w.things[h.id]) !== text) return { bad: 'a player may make it sound' }; for (const d of [null, 7, 'x99999', p.store().id, {}]) p.give('homes/sound', d, 'u0'); p.run(1); if (p.bag.refused.length) return { bad: 'refused' }; p.give('homes/sound', h.id, 'u0').run(1); got.push(p.w.things[h.id].beds); } else { p.give('homes/sound', h.id, 'u0').run(1); if (JSON.stringify(p.w.things[h.id]) !== text) return { bad: `a sound house changed: ${text} ${JSON.stringify(p.w.things[h.id])}` }; } p.put(['homes', { do: 'gone', id: h.id }]); } }
  finally { G.PARTS.jobs = plain; } return got.join() === '2,3,3' ? {} : { bad: `beds ${got}` };
};

/* ---- water ---- */
/** Five loads for eight, evening after evening, with a good bed for everybody. */
const thirst = (seed) => {
  const p = new Play(seed).met(); more(p, 6); for (const at of [2, 4, 6]) p.put(['homes', { do: 'thing', kind: 'homes/house', land: L, at: G.stand(p.w, L, p.store().at + at * WIDE), more: { town: T, beds: 3, light: { r: 3, to: -1 } } }]); if (seed % 2) p.watch(); p.to(6).run(1); let used = 0;
  for (let d = 0; d < 20; d++) {
    settled(p.to(18)); p.store().holds.food = 99; const b = of(p, 'barrel'); if (b.length !== 1) return { bad: `${b.length} barrels` }; b[0].holds = { water: 5 }; b[0].room = 5; p.w.people[p.a].load = {}; for (const q of G.peopleOf(p.w)) q.health = 9; settled(p.to(19)); used += 5 - (b[0].holds.water ?? 0); if (Object.keys(p.w.slices.homes.dry).length !== 3) return { bad: `${Object.keys(p.w.slices.homes.dry).length} dry` };
    settled(p.to(6)); const l = G.peopleOf(p.w); if (l.filter((q) => q.worn).length !== 3 || l.some((q) => q.health < 9)) return { bad: `day ${d}: ${l.filter((q) => q.worn).length} worn, health ${l.map((q) => q.health)}` };
  } return used === 100 ? {} : { bad: `${used} loads drunk` };
};
/** By themselves they keep it full, and by hand: drawn at the river, poured in at the barrel. */
const carried = (seed) => {
  const p = new Play(seed).met(); if (seed % 2) p.watch(); p.run(DAY); for (let d = 0; d < 4; d++) { p.to(6).run(1); if (G.peopleOf(p.w).some((q) => q.worn && q.id in (p.w.slices.homes.dry ?? {}))) return { bad: 'dry' }; p.to(19).run(1); if (Object.keys(p.w.slices.homes.dry).length) return { bad: `dry on day ${d + 1}` }; }
  p.to(8); p.be(p.a); const b = of(p, 'barrel')[0]; b.holds = {}; const g = G.gridOf(p.w, L).ground; const bank = p.near(p.store().at, (c) => g[c] === '.' && [1, -1, WIDE, -WIDE].some((d) => '~:='.includes(g[c + d]))); p.w.people[p.a].load = {}; p.go(bank); if (!p.press('homes/draw') || p.p(p.a).load.water !== 1) return { bad: 'nothing drawn' }; if (p.offer('homes/draw')) return { bad: 'offered with full arms' };
  p.go(b.at); return p.press('homes/pour') && b.holds.water >= 1 && !p.p(p.a).load.water ? {} : { bad: 'not poured in' };
};

/* ---- a night ---- */
const night = (seed) => {
  const p = new Play(seed, { trait: 'charismatic' }).met(); const c = p.near(surveyFor(seed).places.home, (i) => G.apart2(i, p.store().at) > 900 && G.openAt(p.w, L, i)); const [r] = more(p, 1); const out = [];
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
  const p = new Play(seed).met(); more(p, 3); if (seed % 2) p.watch(); const f = G.thingsOf(p.w, L, 'hands/fire')[0]; f.light.to = -1; p.to(6).run(1); let most = 0; const hurt = [];
  for (let d = 0; d < 20; d++) { for (let h = 0; h < 24; h++) { noSites(p); full(p); p.run(HOUR); if (h === 23) most = Math.max(most, G.peopleOf(p.w).filter((q) => q.worn).length); if (G.hourOf(p.w.t) === 1) { const m = new Map(); for (const q of G.peopleOf(p.w)) { const s = q.plan?.steps[0]; if (s?.do !== 'sleep') hurt.push(`${q.id} is up`); else m.set(s.at, (m.get(s.at) ?? 0) + 1); } if (m.get(f.id) !== 2) hurt.push(`${m.get(f.id)} by the fire`); } } if (G.peopleOf(p.w).some((q) => q.health < 10)) hurt.push('health lost'); if (hurt.length) return { bad: hurt[0] }; }
  return most > 1 ? { bad: `${most} worn` } : {};
};
/** Somebody who sat up all night is worn at dawn, lies down by themselves, and is up by noon. */
const watcher = (seed) => {
  const p = new Play(seed).met(); more(p, 3); if (seed % 2) p.watch(); G.thingsOf(p.w, L, 'hands/fire')[0].light.to = -1; p.to(18).run(1); noSites(p); const at = p.store().at; p.set(p.b, { woke: p.w.t - 12 * HOUR }).put(put(p.b, at), idle(p.b, 11 * HOUR + 60)); full(p); settled(p.to(6)); noSites(p); full(p); if (!p.p(p.b).worn) return { bad: 'not worn at dawn' }; p.run(HOUR * 2); full(p); if (!G.offers.homes.asleep(p.w, p.b)) return { bad: `not asleep at 8: ${p.p(p.b).plan?.why.key}` };
  settled(p.to(12)); return !p.p(p.b).worn && !G.offers.homes.asleep(p.w, p.b) ? {} : { bad: `at noon: worn ${p.p(p.b).worn}, ${p.p(p.b).plan?.why.key}` };
};
const steered = (seed) => {
  const p = new Play(seed).met(); p.be(p.a); p.to(20); const h = of(p, 'house')[0]; p.set(p.a, { health: 5, ate: G.dayOf(p.w.t) }).put(put(p.a, h.door)); if (!p.press('homes/lie', undefined, 0)) return { bad: 'not offered' }; const lies = () => p.p(p.a).plan?.steps[0]?.do === 'sleep'; p.run(300); if (!lies()) return { bad: 'not asleep' }; p.be(p.b).run(300); if (!lies()) return { bad: 'up when left' }; p.be(p.a).run(300); if (!lies()) return { bad: 'up when taken again' };
  p.to(6).run(1); if (p.p(p.a).health !== 7 || p.p(p.a).worn || G.hourOf(p.p(p.a).woke) !== 6) return { bad: 'not paid at dawn' }; p.to(20); p.put(put(p.a, h.door)).press('homes/lie', undefined, 0); p.give('world/walk', 5).run(20); return lies() ? { bad: 'walks and is asleep' } : {};
};
/** Never more in a house than it has beds, and each sleeps for themselves. */
const many = (seed) => {
  const p = new Play(seed).met(); more(p, 18); for (const at of [2, 4]) p.put(['homes', { do: 'thing', kind: 'homes/house', land: L, at: G.stand(p.w, L, p.store().at + at * WIDE + 4), more: { town: T, beds: 3, light: { r: 3, to: -1 } } }]); G.thingsOf(p.w, L, 'hands/fire')[0].light.to = -1; if (seed % 2) p.watch(); full(p); p.to(18).run(1); full(p); let most = 0; let beds = 0;
  for (let k = 0; k < 12; k++) { p.run(HOUR); noSites(p); const m = new Map(); for (const q of G.peopleOf(p.w)) for (const s of q.plan?.steps ?? []) if (s.do === 'sleep' && s.at) m.set(s.at, (m.get(s.at) ?? 0) + 1); let n = 0; for (const x of of(p, 'house')) { const l = m.get(x.id) ?? 0; n += l; if (l > x.beds) return { bad: `${l} in ${x.beds} beds` }; } beds = Math.max(beds, n); most = Math.max(most, G.peopleOf(p.w).filter((q) => q.plan?.steps[0]?.do === 'sleep').length); }
  settled(p); return most === 20 && beds === G.offers.homes.beds(p.w, T) && G.peopleOf(p.w).every((q) => G.hourOf(q.woke) === 6 && p.w.t - q.woke <= 2 * HOUR) ? {} : { bad: `${most} slept, ${beds} in beds` };
};
/** A bed given at 18 stays whose it is, and children come before the worn. */
const whose = (seed) => {
  const p = new Play(seed).met(); const [c, d] = more(p, 2); p.w.people[d].born = 0; settled(p.to(18)); const first = { ...p.w.slices.homes.beds }; if (Object.keys(first).length !== 3 || first[c]) return { bad: `beds ${JSON.stringify(first)}` }; p.set(c, { worn: true, health: 3 }); noSites(p); p.run(DAY); return Object.keys(first).every((i) => p.w.slices.homes.beds[i] === first[i]) || of(p, 'house').length > 1 ? {} : { bad: 'beds changed hands' };
};

/* ---- a place that is left ---- */
const empty = (seed) => {
  const p = new Play(seed).met(); more(p, 2); const c = spot(p); noSites(p); const id = site(p, c, 3); for (const q of [...G.peopleOf(p.w)]) p.put(['life', { do: 'die', who: q.id, how: { key: 'life/lay-out' } }]); p.run(HOUR * 30); const l = () => ['house', 'site', 'barrel'].flatMap((k) => of(p, k)); if (!p.w.things[id] || l().some((x) => x.town !== T)) return { bad: 'something changed hands with nobody there' };
  p.give('life/begin-again', { town: 'Newholt', names: ['Finch', 'Moss'], who: 0, trait: 'hardy' }, 'u0').run(2 * HOUR); const t = G.peopleOf(p.w)[0].town; return t !== T && l().every((x) => x.town === t) ? {} : { bad: `${l().filter((x) => x.town !== t).map((x) => x.kind)} not theirs` };
};

/* ---- ground ---- */
const ground = (seed) => {
  const p = new Play(seed).met(); more(p, 30); const g = G.gridOf(p.w, L).ground; let n = 0;
  for (let k = 0; k < 4; k++) { const c = spot(p); if (c < 0) break; noSites(p); const cells = [c, c + 1, c - 1, c + WIDE, c - WIDE, c + WIDE - 1]; if (cells.some((x) => '~:='.includes(g[x]) || !G.openAt(p.w, L, x))) return { bad: 'on water, or shut' }; for (const x of G.thingsOf(p.w, L)) { if (x.way?.cells.some((y) => cells.includes(y))) return { bad: 'on a way' }; if (x.shut?.some((y) => cells.includes(y)) || (x.beds && G.apart2(x.at, c) <= 11)) return { bad: 'on a house' }; }
    p.put(['homes', { do: 'thing', kind: 'homes/house', land: L, at: c, more: { town: T, beds: 3, light: { r: 3, to: -1 }, shut: cells.slice(0, 5), door: cells[5] } }]); n++; delete p.w.slices.homes.spots[T]; const s = surveyFor(seed).places; for (const x of ['landing', 'narrows', 'camp']) if (!G.reach(p.w, L, s.home, G.stand(p.w, L, s[x]))) return { bad: `${x} is cut off` }; }
  return { n };
};
/** Laid out by hand where it is offered, stacked, and taken away again: nothing is lost, and the town leaves the spot alone. */
const byHand = (seed) => {
  const p = new Play(seed).met(); const s = p.store(); p.be(p.a); let c = -1; for (let i = 0; i < WIDE * G.HIGH && c < 0; i += 1) { const x = (i * 131) % (WIDE * G.HIGH); if (G.apart2(x, s.at) > 180 || !G.openAt(p.w, L, x) || !G.reach(p.w, L, x, s.at)) continue; p.put(put(p.a, x)); p.w.people[p.a].load = { wood: 2 }; if (p.offer('homes/mark')) c = x; } if (c < 0) return { bad: 'never offered' }; const had = stock(p); full(p); p.w.done = {};
  p.press('homes/mark'); const x = of(p, 'site')[0]; if (!x || x.at !== c || x.town !== T || !G.openAt(p.w, L, p.at(p.a))) return { bad: 'no site, or somebody in its walls' }; if (!p.press('homes/stack') || (x.holds.wood ?? 0) !== 2) return { bad: 'not stacked' }; if (!p.press('homes/clear') || of(p, 'site').length || stock(p) !== had || !G.openAt(p.w, L, c)) return { bad: `not cleared, or wood lost: ${stock(p)} of ${had}` }; return p.offers().some((o) => o.act.kind === 'homes/rested') ? { bad: 'rested is offered' } : {};
};

/** A row that may fail in a few valleys: how many must hold. */
const atLeast = (n, want, all) => { if (all >= 100 && n < want) process.exitCode = 1; return `${n} of ${all}${all >= 100 && n < want ? `, and it should be ${want}: FAIL` : ''}`; };
const day = (l) => l.filter((x) => x.day).map((x) => x.day);
await rows(import.meta.url, [
  ['a house by one, two and four', 6, pace, (l) => `${l[0].a}, ${l[0].b} and ${l[0].c} ticks`], ['four with timber for five pieces', 20, short], ['left at every piece for ten days, open and closed', 4, leave],
  ['two, and two who join: a bed for each', 100, (s) => housed(s), (l) => `Housed: ${atLeast(l.filter((x) => x.day).length, 98, l.length)}; first all housed on day ${middle(day(l))?.toFixed(1)}, at worst ${Math.max(...day(l)).toFixed(1)}${l.some((x) => x.none) ? `; ${l.find((x) => x.none).why}` : NO}`],
  ['rough, sound, and made sound', 6, grade], ['water for five of eight, 20 evenings', 10, thirst], ['water by themselves and by hand', 20, carried], ['every way to sleep, near and far', 10, night], ['three beds and five people, 20 nights', 6, crowded], ['whoever sat up', 20, watcher],
  ['asleep, left and taken again', 20, steered], ['twenty asleep, nine beds', 10, many], ['whose bed', 20, whose], ['nobody left, and two come again', 20, empty], ['room for four houses', 200, ground, (l) => `Four in ${atLeast(l.filter((x) => x.n >= 4).length, 196, l.length)}`], ['a site by hand', 20, byHand],
]);

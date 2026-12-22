// The rules of `lead`: who comes along, what they do beside whoever leads, and what becomes of an order when nobody steers. `node scripts/game/lead.check.mjs [part of a row's name]`, after a build.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { DAY, G, HOUR, L, Play as Plain, WIDE, heap, middle, rows, surveyFor as measured } from './play.mjs';

/** Measured once for all who ask, in the folder `run.mjs` names. */
const surveys = new Map(); const dir = process.env.GENESIS_SURVEYS;
const surveyFor = (seed) => { let s = surveys.get(seed); if (s) return s; const f = `${dir}/${seed}.json`; if (dir && existsSync(f)) s = JSON.parse(readFileSync(f, 'utf8')); else { s = measured(seed); if (dir) { const half = `${f}.${process.pid}.${seed}.${performance.now()}`; writeFileSync(half, JSON.stringify(s)); renameSync(half, f); } } surveys.set(seed, s); return s; };
const { apart2, sideOf, openAt, thingsOf, placeOf } = G;
const slice = (w) => w.slices.lead ?? { leaders: [], asked: {}, stands: {} }; const offers = G.offers.lead;
const text = (w) => G.worldText(w); const copy = (w) => G.worldFrom(G.worldText(w));
class Play extends Plain {
  constructor(seed, more = {}) { super(seed, { survey: surveyFor(seed), ...more }); this.s = surveyFor(seed).places; }
  move(id, at) { return this.put(['life', { do: 'move', who: id, land: L, at }]); }
  st(id = this.a) { return slice(this.w).stands[id]; }
  squad(id = this.a) { const s = this.p(id)?.squad; return s ? this.w.squads[s] : null; }
  /** Nobody is steered and nobody looks: the land is lived by the hour. */
  nobody() { for (const q of G.steered(this.w)) q.by = null; return this.watch(false); }
  yes(id = this.a) { return this.give('lead/yes', { who: id }, 'u0').run(1); }
  /** More people of the town, at a spot, who never grow hungry. */
  more(n, at, set = {}) { const l = []; for (let i = 0; i < n; i++) { l.push(`p${this.w.next}`); this.put(['life', { do: 'join', name: `N${'abcdefgh'[i % 8]}`, born: -400, look: i, trait: 'hardy', land: L, at, town: this.p(this.a).town }]); this.set(l.at(-1), { ate: 1e6, ...set }); } return l; }
}
/** Two who have met and `n - 1` more, one of whom may lead, all at one spot, the leader steered. By ten in the morning. */
function crowd(seed, n, at = null, more = {}) {
  const p = new Play(seed, more); p.met(); const c = at === null ? G.stand(p.w, L, p.s.home) : at(p); const l = [p.b, ...p.more(n - 1, c)]; for (const i of [p.a, p.b]) { p.move(i, c); p.set(i, { ate: 1e6, health: 10, plan: null, load: {}, hand: null, back: null }); } p.to(9); p.yes(); p.set(p.b, { ate: 1e6 }); p.be(p.a); for (const i of [p.a, ...l]) { p.move(i, c); p.set(i, { load: {} }); } return Object.assign(p, { l });
}
/** They come along, all of them. */
function along(p, n = p.l.length) { if (n === 1) p.give('lead/come', { who: p.l[0] }).run(1); else { for (const i of p.l.slice(0, 1)) p.give('lead/come', { who: i }).run(1); p.give('lead/raise', { leader: p.a, n: n - 1 }).run(1); } [p.out] = p.more(1, G.stand(p.w, L, p.s.camp)); return p.squad()?.who.length === n + 1; }
const doing = (p, i) => { const s = p.p(i).plan?.steps.find((x) => x.do === 'act' && x.act.kind !== 'hands/down'); return s ? s.act.kind : p.p(i).plan?.steps.find((x) => x.do === 'take' || x.do === 'put')?.do ?? null; };
const stray = (p) => { for (const q of G.peopleOf(p.w)) if (!openAt(p.w, L, p.at(q.id))) return `${q.id} on shut ground at ${p.at(q.id)}`; return null; };
const goods = (p, k) => Object.values(p.w.things).reduce((n, x) => n + (x.holds?.[k] ?? 0), 0) + G.peopleOf(p.w).reduce((n, q) => n + (q.load[k] ?? 0), 0);
const clear = (p) => p.near(p.s.home, (i) => apart2(i, p.s.home) > 144 && apart2(i, p.s.camp) > 100 && apart2(i, p.s.narrows) > 150 && [-2, -1, 0, 1, 2].every((d) => [0, WIDE, -WIDE, 2 * WIDE, -2 * WIDE].every((e) => G.gridOf(p.w, L).ground[i + d + e] === '.' && openAt(p.w, L, i + d + e))));
const site = (at, wood) => ['homes', { do: 'thing', kind: 'homes/site', land: L, at, more: { town: 't2', holds: { wood }, room: 40, n: { built: 0 } } }];
const LONG = { fell: 3 * DAY, forage: 3 * DAY, carry: 3 * DAY, act: 3 * DAY, go: HOUR };

/* ---- each order, begun by the leader ---- */
/** Each begun by hand, as a player does. What must be so with every follower, and when it is finished. */
const ORDERS = {
  fell: { begin: (p) => { const c = p.near(p.s.home, (i) => p.w.lands[L].survey.trees.some(([, t]) => apart2(t, i) <= 1) && p.w.lands[L].survey.trees.filter(([, t]) => apart2(t, i) <= 64 && sideOf(p.w, L, t) === sideOf(p.w, L, i)).length >= 4); p.move(p.a, c); for (const i of p.l) p.move(i, c); p.run(1); p.give('world/act', p.offers().find((o) => o.act.kind === 'hands/fell' && !o.whyNot)?.act).run(20); return p.me.plan ? null : 'no tree to fell'; }, does: ['hands/fell'],
    done: (p, st) => { const gone = new Set(p.w.lands[L].felled); return !p.w.lands[L].survey.trees.some(([id, t, tall]) => !gone.has(id) && apart2(t, st.at) <= 100 && sideOf(p.w, L, t) === sideOf(p.w, L, st.at) && !(tall && apart2(t, p.s.narrows) <= 11) && G.reach(p.w, L, t, st.at)); } },
  forage: { begin: (p) => { const c = p.near(p.s.thicket ?? p.s.home, (i) => G.gridOf(p.w, L).ground[i] === 'w'); for (const i of [p.a, ...p.l]) p.move(i, c); p.run(1); p.give('world/act', p.offers().find((o) => o.act.kind === 'hands/forage' && !o.whyNot)?.act).run(20); return p.me.plan ? null : 'no berries'; }, does: ['hands/forage', 'put'], done: null },
  carry: { begin: (p) => { const c = clear(p); const n = 6 * (p.l.length + 1); p.put(heap({ stone: n }, c)); p.k0 = goods(p, 'stone'); const h = Object.values(p.w.things).find((x) => x.kind === 'hands/heap' && x.at === c && x.holds.stone); p.h = h.id; for (const i of [p.a, ...p.l]) p.move(i, c); p.run(1); p.give('hands/lift', { at: h.id, what: 'stone', n: 2 }).run(60); const to = p.near(c, (i) => apart2(i, c) > 100 && apart2(i, c) < 260 && G.gridOf(p.w, L).ground[i] === '.'); if (p.go(to) < 0) return 'no way there'; p.give('hands/put', { at: null, what: 'stone', n: 2 }).run(60); return p.st()?.do === 'carry' ? null : `the order is ${p.st()?.do}`; }, does: ['take', 'put'], done: (p, st) => !p.w.things[p.h]?.holds?.stone && goods(p, 'stone') === p.k0 && p.w.things[st.to]?.holds.stone >= p.k0 - p.l.length },
  act: { begin: (p) => { const c = clear(p); p.put(site(c, 6)); const x = thingsOf(p.w, L, 'homes/site').at(-1); p.x = x.id; const by = G.stand(p.w, L, c); for (const i of [p.a, ...p.l]) p.move(i, by); p.run(1); const o = p.offers().find((y) => y.act.kind === 'homes/build' && !y.whyNot); if (!o) return 'nothing to build'; p.give(o.give.k, o.give.d).run(20); return p.st()?.do === 'act' ? null : `the order is ${p.st()?.do}`; }, does: ['homes/build'], some: 3, done: (p) => !p.w.things[p.x]?.holds?.wood || p.w.things[p.x].kind !== 'homes/site' },
  go: { begin: (p) => { const c = p.near(p.s.home, (i) => apart2(i, p.s.home) > 400 && G.gridOf(p.w, L).ground[i] === '.'); p.to2 = c; p.give('lead/order', { squad: p.squad().id, do: 'go', at: c, night: 0 }).run(20); return p.st()?.do === 'go' ? null : `the order is ${p.st()?.do}`; }, does: [null], done: (p) => apart2(p.squad()?.trail[0] ?? 0, p.to2) <= 8 },
};
const NAMES = Object.keys(ORDERS);
/** Begun, left, and what each of them does within ten seconds; then until it is over. */
const order = (n) => (seed) => {
  const k = NAMES[(seed + n) % 5]; const o = ORDERS[k]; const p = crowd(seed, n); if (!along(p, n)) return { bad: `only ${p.squad()?.who.length} came` }; const why = o.begin(p); if (why) return { bad: `${k}: ${why}` }; const st = structuredClone(p.st()); if (st?.do !== k) return { bad: `${k}: the order is ${st?.do}` };
  p.be(n > 1 && seed % 2 ? p.l.at(-1) : p.out); const t0 = p.w.t; const at = new Set(); const all = [p.a, ...p.l].filter((i) => !p.p(i).by); let most = 0;
  for (let t = 0; t < 200; t += 5) { p.run(5); for (const i of all) if (o.does.includes(doing(p, i))) at.add(i); else if (p.p(i).plan && !['lead/back', 'lead/wait', 'lead/lay-down'].includes(p.p(i).plan.why.key) && p.p(i).plan.from !== 'lead') return { bad: `${k}: ${i} does ${p.p(i).plan.why.key}` }; most = Math.max(most, all.filter((i) => o.does.includes(doing(p, i))).length); }
  const want = o.some ? Math.min(o.some, n) : k === 'fell' || k === 'forage' ? Math.min(3, all.length) : all.length; if (at.size < want) return { bad: `${k}: ${at.size} of ${all.length} do it, ${all.filter((i) => !at.has(i)).slice(0, 3).map((i) => p.p(i).plan?.why.key ?? 'nothing')}` };
  p.nobody(); if (!o.done) { const f0 = goods(p, 'food'); p.run(DAY); return p.st()?.do === k || slice(p.w).stands[p.a] === undefined ? { k, food: goods(p, 'food') - f0 } : { bad: `${k}: it is ${p.st()?.do}` }; }
  while (!o.done(p, st) && p.w.t - t0 < LONG[k]) p.run(100); return o.done(p, st) ? { k, ticks: p.w.t - t0 } : { bad: `${k}: not finished, it is ${JSON.stringify(p.st()?.do)}, ${JSON.stringify(p.w.news?.at(-1)?.say)}` };
};


/* ---- left alone ---- */
/** A heap to carry and a spot to carry it to, all of it begun, and the leader left. `n` along, `k` loads a head. */
function hauling(seed, n, k = 30) { const p = crowd(seed, n); if (!along(p, n)) return { bad: 'they did not come' }; const o = ORDERS.carry; const why = o.begin(p); if (why) return { bad: why }; p.put(['hands', { do: 'goods', at: p.h, what: 'stone', n: k * (n + 1) }]); p.k0 = goods(p, 'stone'); return p; }
const near = (p) => { for (const q of G.steered(p.w)) q.by = null; return p.watch(true); };
const lives = (w, to) => { G.live(w, [], to, G.parts, { parts: G.parts, refused: [], flow: {} }); return w; };
/** Five days watched and five unwatched: the same end, and about the same moved. */
const fiveDays = (seed) => {
  const p = hauling(seed, 5, 60); if (p.bad) return p; const st = structuredClone(p.st()); p.nobody(); const far = copy(p.w); near(p); const w = p.w; lives(w, w.t + 5 * DAY); lives(far, w.t);
  const of = (x) => [slice(x).stands[p.a]?.do ?? 'none', x.things[st.to]?.holds?.stone ?? 0]; const [d1, n1] = of(w); const [d2, n2] = of(far); return d1 !== d2 || Math.abs(n1 - n2) > 24 ? { bad: `watched ${d1} ${n1}, unwatched ${d2} ${n2} of ${p.k0}` } : { n1, n2 };
};
/** A copy of the world, taken the tick after the leader is left, lives on as the world does. */
const copied = (seed) => { const p = hauling(seed, 1 + (seed % 7), 9); if (p.bad) return p; p.be(p.out).run(1); const w = copy(p.w); for (const n of [1, 19, 200, 3000]) { lives(p.w, p.w.t + n); lives(w, w.t + n); if (text(w) !== text(p.w)) return { bad: `another world ${n} ticks on` }; } return {}; };
/** What is refused, and how the card says so. */
const limits = (seed) => {
  const p = crowd(seed, 62); const w = p.w; const come = (who) => p.give('lead/come', { who }).run(1); p.give('lead/no-more', { who: p.a }, 'u0').run(1); p.set(p.a, { rep: 2, trait: 'hardy' }); for (const i of p.l.slice(0, 3)) come(i); if (p.squad()?.who.length !== 2) return { bad: `${p.squad()?.who.length} with somebody of reputation 2` };
  p.give('lead/raise', { leader: p.a, n: 5 }).run(1); if (p.squad().who.length !== 2) return { bad: 'raised by somebody who may not lead' };
  p.set(p.a, { trait: 'charismatic' }); const can = 1 + G.offers.traits.level(w, p.a); for (const i of p.l.slice(1, 7)) come(i); if (p.squad().who.length !== 1 + can) return { bad: `${p.squad().who.length - 1} along with the charismatic, and not ${can}` };
  p.yes(); p.give('lead/raise', { leader: p.a, n: 59 }).run(1); come(p.l.find((i) => !p.p(i).squad)); if (p.squad().who.length !== 60) return { bad: `${p.squad().who.length} with a leader` };
  p.give('lead/no-more', { who: p.a }, 'u0').run(1); return p.squad().who.length === 1 + can ? {} : { bad: `${p.squad().who.length} are left with one who leads no more` };
};
const refused = (seed) => { // each need of `lead/come`, one at a time
  const p = crowd(seed, 2); const [b] = p.l; const c = p.at(p.a); const far = p.near(c, (i) => apart2(i, c) > 80); const was = copy(p.w); const why = (set) => { p.w = copy(was); p.log = []; set(); const n = p.w.people[b]; const say = G.offers.lead.why(p.w, p.p(p.a), n); p.give('lead/come', { who: b }).run(1); return p.p(b).squad || p.p(p.a).squad ? 'came' : say?.key; };
  const want = { 'lead/too-far': () => p.move(b, far), 'lead/is-down': () => p.set(b, { down: p.w.t }), 'lead/young': () => p.set(b, { born: 0 }), 'lead/hungry': () => p.set(b, { hunger: 2 }), 'lead/weak': () => p.set(b, { health: 6 }), 'lead/steered': () => p.give('world/be', b, 'u2').run(1) }; for (const k in want) { const got = why(want[k]); if (got !== k) return { bad: `${k}: ${got}` }; } return why(() => {}) === 'came' ? {} : { bad: 'nobody comes at all' };
};
/** Nobody has said yes: a month, and the question is put once for each reputation. */
const unasked = (seed) => {
  const p = crowd(seed, 2); p.set(p.a, { rep: 3 }); p.give('lead/no-more', { who: p.a }, 'u0').run(1); const ask = () => G.offers.lead.question(p.w, L)?.id; if (ask()) return { bad: 'asked again at once' }; p.set(p.b, { rep: 3 }); if (ask() !== p.b) return { bad: 'not asked at 3' }; p.give('lead/not-yet', { who: p.b }).run(1); if (ask()) return { bad: 'asked again' };
  p.nobody(); lives(p.w, p.w.t + 30 * DAY); if (slice(p.w).leaders.length || ask()) return { bad: 'leads, or is asked about' }; if (p.p(p.b)) { p.set(p.b, { rep: 4 }); if (ask() !== p.b) return { bad: 'not asked after another deed' }; } return {};
};

/* ---- the dark ---- */
const fireAt = (at) => ['hands', { do: 'thing', kind: 'hands/fire', land: L, at, more: { town: 't2', light: { r: 7, to: -1 }, n: { by: 7 } } }];
const byLight = (p, i) => G.lampsOf(p.w, L).some((x) => (x.beds || (x.light && (x.light.to < 0 || x.light.to > p.w.t))) && apart2(x.at, p.at(i)) <= 100);
const dusk = (watched) => (seed) => {
  const p = hauling(seed, 5, 200); if (p.bad) return p; const all = [p.a, ...p.l]; const from = p.st().from; if (watched) near(p); else p.nobody(); p.to(19).run(300); const out2 = all.filter((i) => p.p(i).down === null && p.p(i).plan?.from !== 'homes' && !byLight(p, i)); /* once they are home `homes` may have work for them, as for anybody */ if (out2.length) return { bad: `${out2.length} by no light at 19, ${out2.map((i) => p.p(i).plan?.why.key)}` };
  p.to(7); const q = p.squad(); const up = all.filter((i) => p.p(i).down === null); const st = p.st(); return q?.who.length === up.length && st?.do === 'carry' && st.from === from && !st.rests ? {} : { bad: `at 7 ${q?.who.length ?? 0} of ${up.length} are together, the order is ${st?.do}` };
};
const night = (seed) => {
  const p = hauling(seed, 5, 400); if (p.bad) return p; p.give('lead/order', { squad: p.squad().id, do: 'on', at: null, night: 1 }).run(1); if (p.st().do !== 'carry' || !p.st().night) return { bad: 'it was not taken' }; near(p); p.to(18).run(HOUR + 300); let dark = 0; let n = 0;
  for (; G.hourOf(p.w.t) !== 5; n++) { p.run(20); const q = p.squad(); if (!q) return { bad: `apart at ${G.hourOf(p.w.t)}` }; if (!G.litAt(p.w, L, p.at(p.a))) dark++; } if (dark > n / 10) return { bad: `the leader is unlit ${dark} times of ${n}` };
  p.to(7); if (p.st()?.night) return { bad: 'it still holds' }; p.to(20); return p.squad() ? { bad: 'at it the next night too' } : { dark };
};

/* ---- what ends it ---- */
const hurt = (seed) => {
  const p = hauling(seed, 5, 200); if (p.bad) return p; if (seed % 2) near(p); else p.nobody(); p.run(HOUR + 50); if (!p.squad()) return { bad: `apart too early: ${JSON.stringify(p.w.news.at(-1)?.why)}` }; const i = p.squad().who[2]; if (seed % 3) p.put(['life', { do: 'hurt', who: i, n: 1, how: { key: 'life/down' } }]); else p.put(['life', { do: 'hurt', who: i, n: 9, how: { key: 'life/down' } }]); p.run(HOUR);
  const n = p.w.news.find((x) => x.say.key === 'lead/came-home'); return p.squad() || p.st()?.do !== 'none' ? { bad: `the order is ${p.st()?.do}` } : !n?.why ? { bad: 'no reason is given' } : {};
};
/** What is done to an animal is nobody's order: the one before stands. */
const fights = (seed) => { const p = hauling(seed, 5, 30); if (p.bad) return p; const c = p.at(p.a); for (const kind of ['boar/drive', 'wolves/drive']) { p.p(p.a).plan = { from: 'hands', why: { key: 'hands/tap' }, steps: [{ do: 'act', act: { kind, on: c, need: 900 } }], gone: 0, start: c }; p.run(45); if (p.st().do !== 'carry') return { bad: `${kind}: the order is ${p.st().do}` }; p.p(p.a).plan = null; } p.be(p.out); for (let t = 0; t < 600; t += 20) { p.run(20); for (const i of [p.a, ...p.l]) if (/^(boar|wolves)/.test(doing(p, i) ?? '')) return { bad: `${i} goes on with it` }; } return {}; };
/** The leader is gone: the next one leads, or it is over and they go home. */
const passes = (seed) => { const p = hauling(seed, 5, 200); if (p.bad) return p; const heir = p.squad().who[1]; if (seed % 2) p.yes(heir); if (seed % 4 < 2) near(p); else p.nobody(); p.run(50); p.put(['life', { do: 'die', who: p.a, how: { key: 'life/down' } }]).run(HOUR); const st = p.st(heir); return seed % 2 ? (st?.do === 'carry' && p.squad(heir)?.who[0] === heir && p.squad(heir).who.length === 5 ? {} : { bad: `the heir has ${st?.do}, ${p.squad(heir)?.who.length} go with them` }) : p.l.some((i) => p.p(i).squad) || Object.keys(slice(p.w).stands).length ? { bad: 'they are still a squad' } : {}; };

/* ---- many, one order ---- */
const five = (seed) => {
  const p = crowd(seed, 4); const c = G.stand(p.w, L, p.s.home); const heads = [p.a, ...p.l.slice(0, 4)]; for (const i of heads) p.yes(i); const own = heads.map((i, k) => p.more(k ? 39 : 0, c)); heads.slice(1).forEach((h, k) => p.give('lead/muster', { leader: h, who: own[k + 1] }, 'u0')); p.run(1); for (const h of heads.slice(1)) p.be(h).give('lead/with', { leader: p.a }).run(1); p.be(p.a).run(1);
  const all = [...heads, ...own.flat()]; const whole = (when) => { for (const i of all) if (p.p(i) && Object.values(p.w.squads).filter((q) => q.who.includes(i)).length !== 1) return `${i} is in no squad or two, ${when}`; const under = Object.values(p.w.squads).filter((q) => q.under === p.squad(p.a)?.id).length; return under === 4 ? '' : `${under} go with the first, ${when}`; }; let bad = whole('formed'); if (bad) return { bad };
  const to = p.near(c, (i) => apart2(i, c) > 1500 && G.gridOf(p.w, L).ground[i] === '.') ?? c; const was = heads.map((h) => p.squad(h).trail[0]); p.go(to); p.run(300); bad = whole('walked'); if (bad) return { bad }; const still = heads.findIndex((h, k) => p.squad(h).trail[0] === was[k]); if (still >= 0) return { bad: `${still} stood still` };
  p.give('lead/order', { squad: p.squad().id, do: 'forage', at: p.near(to, (i) => G.gridOf(p.w, L).ground[i] === 'w'), night: 0 }).run(1).be(p.out ?? p.more(1, c)[0]); p.run(300); const at = all.filter((i) => p.p(i).plan?.from === 'lead').length; if (at < 5) return { bad: `${at} work by the order` }; bad = whole('at work'); if (bad) return { bad };
  p.put(['life', { do: 'die', who: heads[3], how: { key: 'life/down' } }]).run(HOUR + 40); bad = whole('the third dead'); if (bad) return { bad }; p.to(21); if (Object.keys(p.w.squads).length) return { bad: `${Object.keys(p.w.squads).length} squads in the night` }; p.to(7); p.run(100); bad = whole('the next morning'); return bad ? { bad } : { at };
};
const HEADINGS = 100;
/** Behind somebody who walks by hand, a hundred ways. The rows swing with the head until it has walked as far as the squad is long: that is the foundation's, and it is measured apart. */
const headings = (n) => (seed) => {
  const p = crowd(seed, n); if (!along(p, n)) return { bad: 'they did not come' }; const all = [p.a, ...p.l]; const has = (i) => [p.at(i), G.ranked(p.w, p.p(i))]; let last = new Map(all.map((i) => [i, has(i)])); let ms = 0; let ticks = 0; let swing = 0; let jump = 0; const long = Math.floor(n / p.squad().wide) + 2;
  for (let k = 0; k < HEADINGS; k++) { p.give('world/walk', 1 + (G.roll(seed, 'ways', '', k) % 16)); for (let s = 0; s < 20; s++) { const full = p.squad().trail.length >= long; const t = performance.now(); p.run(1); ms += performance.now() - t; ticks++; for (const i of all) { const now = has(i); const o = last.get(i); if (!openAt(p.w, L, now[0])) return { bad: `${i} on shut ground` }; const d = Math.sqrt(apart2(now[0], o[0])); last.set(i, now); if (d < 1.5) continue; if (!full) swing = Math.max(swing, d); else jump = Math.max(jump, d); } } }
  return jump > 2 * p.squad().wide ? { bad: `${jump.toFixed(1)} cells at once` } : { ms: (ms / ticks) * 20, swing, jump };
};
const oneSite = (seed) => { const p = crowd(seed, 5); if (!along(p, 5)) return { bad: 'they did not come' }; const why = ORDERS.act.begin(p); if (why) return { bad: why }; let most = 0; for (let t = 0; t < 400; t += 10) { p.run(10); most = Math.max(most, [p.a, ...p.l].filter((i) => doing(p, i) === 'homes/build').length); } return most < 4 ? { bad: `${most} work on it` } : { most }; };

/* ---- far off, by the wide view ---- */
const others = new Map();
const farLand = (seed) => { const id = 'l1_0'; let s = others.get(seed); if (!s) others.set(seed, s = G.surveyOf(G.generateMap(G.landSeed(seed, id)), id)); return s; };
const wide = (seed) => {
  const p = crowd(seed, 2); const s = farLand(seed); p.give('world/survey', s, 'u0').run(1); const F = 'l1_0'; const c = G.stand(p.w, F, s.places.home); const w = p.w; p.put(['life', { do: 'thing', kind: 'life/store', land: F, at: c, more: { holds: { food: 400, wood: 40 } } }]); const store = `x${w.next - 1}`; const town = `t${w.next}`; p.put(['life', { do: 'found', name: 'Farstead', land: F, at: c, store }]); if (!w.towns[town]) return { bad: `no town ${town}: ${Object.keys(w.towns)}` };
  const l = []; for (let i = 0; i < 30; i++) { l.push(`p${w.next}`); p.put(['life', { do: 'join', name: 'F', born: -400, look: i, trait: 'hardy', land: F, at: c, town }]); p.set(l[i], { ate: 1e6 }); } const send = { town, n: 10, do: 'go', at: null, night: 0 }; const g = G.gridOf(w, F).ground; const far = (d, ch) => { let b = null; for (let i = 0; i < g.length; i++) if (g[i] === ch && openAt(w, F, i) && sideOf(w, F, i) === sideOf(w, F, c) && G.reach(w, F, c, i) && apart2(i, c) > d && (b === null || apart2(i, c) < apart2(b, c))) b = i; return b; }; const a = far(300, '.'); send.at = a;
  p.give('lead/send', send).run(2); if (Object.keys(w.squads).length) return { bad: 'sent by nobody who may lead' }; p.yes(l[4]); p.give('lead/send', send).run(1); const q = Object.values(w.squads)[0]; if (q?.who[0] !== l[4] || q.who.length !== 11) return { bad: `${q?.who.length ?? 0} were sent` }; p.run(2 * HOUR); if (apart2(q.trail[0], a) > 4) return { bad: `it is ${Math.sqrt(apart2(q.trail[0], a)).toFixed(0)} cells from where it was sent` };
  const b = far(100, 'w'); p.give('lead/order', { squad: q.id, do: 'forage', at: b, night: 0 }).run(HOUR + 40); const at = l.filter((i) => p.p(i).plan?.why.key === 'lead/forage').length; if (at < 3) return { bad: `${at} forage` }; p.give('lead/order', { squad: q.id, do: 'none', at: null, night: 0 }).run(HOUR); return Object.keys(w.squads).length ? { bad: 'they are still a squad' } : { at };
};
/** Whoever led only walked: they are on their own as soon as they are left. */
const walked = (seed) => {
  const p = crowd(seed, 6); for (const x of thingsOf(p.w, L, 'life/store')) x.holds = { food: 40 }; if (!along(p, 5)) return { bad: 'they did not come' }; p.go(p.near(p.at(p.a), (i) => apart2(i, p.at(p.a)) > 60 && G.gridOf(p.w, L).ground[i] === '.')); p.be(p.out); const idle = new Map(); let most = 0;
  for (let t = 0; t < 2 * HOUR; t += 10) { p.run(10); for (const i of [p.a, ...p.l]) { const n = !p.p(i).plan || p.p(i).plan.from === 'lead' ? (idle.get(i) ?? 0) + 10 : 0; idle.set(i, n); most = Math.max(most, n); } } return most > 200 ? { bad: `somebody stands for ${most} ticks` } : { most };
};
/** Anything at all in an entry: nothing breaks, and nobody is on shut ground or in two squads. */
const nonsense = (seed) => {
  const p = crowd(seed, 12); let k = 0; const d = (n) => G.roll(seed, 'odd', '', k++) % n; const ids = [...Object.keys(p.w.people), 'p999', '__proto__', null, 7]; const pick = (l) => l[d(l.length)]; const cell = () => pick([d(WIDE * G.HIGH), -1, 1e9, 1.5, null, 'x', p.s.home]);
  for (let n = 0; n < 160; n++) { const squads = [...Object.keys(p.w.squads), 's999', 'constructor', undefined]; const f = pick(['come', 'raise', 'part', 'order', 'order', 'order', 'send', 'with', 'yes', 'not-yet', 'no-more', 'over', 'muster']); p.give(`lead/${f}`, pick([{ who: f === 'muster' ? [pick(ids), pick(ids), pick(ids)] : pick(ids), leader: pick(ids), n: pick([1, 5, 59, 60, -1, 0.5, 'a']), squad: pick(squads), do: pick(['go', 'hold', 'fell', 'forage', 'on', 'none', 'work']), at: cell(), night: pick([0, 1, 2]), town: pick(['t2', 't9', null]), land: pick([L, 'l9_9']) }, null, 3, []]), pick(['u1', 'u0'])); if (!d(12)) p.give('world/be', pick(ids)); if (!d(9)) p.give('world/go', G.stand(p.w, L, d(WIDE * G.HIGH))); p.run(1 + d(90)); const s = stray(p); if (s) return { bad: s }; for (const q of G.peopleOf(p.w)) if (Object.values(p.w.squads).filter((x) => x.who.includes(q.id)).length > 1) return { bad: `${q.id} in two squads` }; }
  const w = copy(p.w); lives(p.w, p.w.t + 500); lives(w, w.t + 500); return text(w) === text(p.w) ? {} : { bad: 'a copy lives on otherwise' };
};
/** While the game is closed the order goes on and nobody begins another. */
const closed = (seed) => { const p = hauling(seed, 5, 14); if (p.bad) return p; const st = structuredClone(p.st()); p.nobody().away(30); const n = p.w.things[st.to]?.holds?.stone ?? 0; return n >= p.k0 - 6 && slice(p.w).stands[p.a]?.do === 'none' && Object.keys(p.w.squads).length === 0 && p.sums().filter((k) => k !== 'food').length === 0 ? {} : { bad: `${n} of ${p.k0} carried, ${p.st()?.do}, sums ${p.sums()}` }; };

const none = () => ''; const tell = (l) => NAMES.map((k) => { const x = l.filter((y) => y.k === k); return x.length ? `${k} ${x[0].ticks === undefined ? `${middle(x.map((y) => y.food))} food in a day` : `${(middle(x.map((y) => y.ticks)) / HOUR).toFixed(1)} h`}` : ''; }).filter(Boolean).join(', '); const ms = (l) => `${middle(l.map((x) => x.ms ?? 0)).toFixed(2)} ms a second, at most ${Math.max(...l.map((x) => x.ms ?? 0)).toFixed(2)}; at a turn of the head a row moves ${Math.max(...l.map((x) => x.jump ?? 0)).toFixed(1)} cells at most, and ${Math.max(...l.map((x) => x.swing ?? 0)).toFixed(1)} before the squad has stretched out`;
await rows(import.meta.url, [
  ['one along, each of the orders', 100, order(1), tell], ['five along, each of the orders', 100, order(5), tell], ['fifty-nine along, each of the orders', 100, order(59), tell],
  ['five days watched and unwatched', 12, fiveDays, (l) => `${middle(l.map((x) => x.n1 ?? 0))} and ${middle(l.map((x) => x.n2 ?? 0))} loads`], ['a copy lives on as the world does', 14, copied, none], ['how many come', 10, limits, none], ['who does not come, and why', 10, refused, none], ['nobody leads who was not asked for', 6, unasked, none],
  ['by a light at 19 and together at 7, watched', 20, dusk(true), none], ['by a light at 19 and together at 7, unwatched', 20, dusk(false), none], ['through the night, once', 10, night, none],
  ['somebody hurt', 18, hurt, none], ['nobody goes on with a fight', 6, fights, none], ['the leader is gone', 12, passes, none], ['four with forty go with a fifth', 6, five, none],
  ['five along a hundred headings', 100, headings(5), ms], ['fifty-nine along a hundred headings', 100, headings(59), ms], ['one site, a leader and five', 20, oneSite, none], ['orders from the wide view to another land', 8, wide, none], ['left after a walk', 20, walked, none], ['anything in an entry', 20, nonsense, none], ['closed for thirty hours', 12, closed, none],
]);

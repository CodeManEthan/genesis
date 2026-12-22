// The rules of `lead`: who comes along, what they do beside whoever leads, and what becomes of an order when nobody steers. `node scripts/game/lead.check.mjs [part of a row's name]`, after a build.
// `node scripts/game/lead.check.mjs touch 30 [folder for pictures] [the first valley]`: the page alone, by one thumb at 390 x 844, in so many valleys. `keys` for the same at 1280 x 800 without a mouse. Without a word both, in two valleys and one.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { onePage } from './one-page.mjs';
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

/** The tree across the river is begun by a leader at the place the river's line shows, and left at once: the squad finishes it, wherever that place lies. */
const across = (seed) => {
  const p = crowd(seed, 3); if (!along(p, 3)) return { bad: 'they did not come' }; const goal = G.goalOf(p.w, G.parts); if (goal?.say.key !== 'river/way-over' || !p.w.lands[L].survey.trees.length) return { skip: 1 }; if (sideOf(p.w, L, goal.at) !== sideOf(p.w, L, p.at(p.a))) return { skip: 1 }; for (const i of [p.a, ...p.l]) p.move(i, goal.at); p.run(1);
  const o = p.offers().find((x) => x.act.kind === 'river/lay' && !x.whyNot); if (!o) return { skip: 1 }; p.give('world/act', o.act).run(20); if (p.st()?.act?.kind !== 'river/lay') return { bad: `the order is ${p.st()?.do}` }; if (seed % 2) { p.be(p.out); p.watch(); } else p.nobody(); p.run(2 * HOUR + 40); return thingsOf(p.w, L, 'river/trunk').length ? { off: Math.sqrt(apart2(goal.at, p.s.narrows)) } : { bad: `no trunk, it is ${p.st()?.do}, ${JSON.stringify(p.w.news.at(-1)?.why)}` };
};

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
const word = process.argv[2]; const pageOnly = word === 'touch' || word === 'keys'; const helper = !pageOnly && await rows(import.meta.url, [
  ['one along, each of the orders', 100, order(1), tell], ['five along, each of the orders', 100, order(5), tell], ['fifty-nine along, each of the orders', 100, order(59), tell],
  ['five days watched and unwatched', 12, fiveDays, (l) => `${middle(l.map((x) => x.n1 ?? 0))} and ${middle(l.map((x) => x.n2 ?? 0))} loads`], ['a copy lives on as the world does', 14, copied, none], ['how many come', 10, limits, none], ['who does not come, and why', 10, refused, none], ['nobody leads who was not asked for', 6, unasked, none],
  ['by a light at 19 and together at 7, watched', 20, dusk(true), none], ['by a light at 19 and together at 7, unwatched', 20, dusk(false), none], ['through the night, once', 10, night, none],
  ['somebody hurt', 18, hurt, none], ['nobody goes on with a fight', 6, fights, none], ['the leader is gone', 12, passes, none], ['four with forty go with a fifth', 6, five, none],
  ['five along a hundred headings', 100, headings(5), ms], ['fifty-nine along a hundred headings', 100, headings(59), ms], ['one site, a leader and five', 20, oneSite, none], ['the tree across, begun and left', 40, across, (l) => `${l.filter((x) => !x.skip).length} had one to lay, as far as ${Math.max(0, ...l.map((x) => x.off ?? 0)).toFixed(0)} cells from the narrows.`], ['orders from the wide view to another land', 8, wide, none], ['left after a walk', 20, walked, none], ['anything in an entry', 20, nonsense, none], ['closed for thirty hours', 12, closed, none],
]);

/* ---- the page ---- */
/** A town of twelve in the morning, one of whom has done enough to be asked about, as a save. The page is not where people join or do deeds: that belongs to others. */
function morning(seed) {
  const p = new Play(seed); p.met(); const home = G.stand(p.w, L, p.s.home); p.move(p.a, home); p.move(p.b, home); p.more(10, home).forEach((i, k) => p.set(i, { name: ['Robin', 'Tansy', 'Moss', 'Hazel', 'Linden', 'Sorrel', 'Birch', 'Clover', 'Rowan', 'Fern'][k] })); for (const x of thingsOf(p.w, L, 'life/store')) x.holds = { food: 90, wood: 6 }; p.to(8); p.be(p.a); const crossed = { key: 'river/crossed', with: { name: p.p(p.b).name } }; const carried = { key: 'life/carried', with: { name: p.p(p.a).name } }; p.set(p.b, { rep: 3, health: 10, hunger: 0, worn: false, deeds: [carried, carried, crossed].map((say) => ({ t: 1, say })) });
  for (const q of G.peopleOf(p.w)) p.set(q.id, { ate: G.dayOf(p.w.t), hunger: 0 }); const { save, texts } = G.newSave('checked', 'check', p.w); const head = JSON.stringify({ ...save, closedAt: Date.now() }); return { texts: [['worlds', JSON.stringify([{ id: 'checked', name: 'Alderford', when: Date.now() }])], ...texts.map(([k, t]) => [k, k === 'checked' ? head : t])], a: p.a, b: p.b };
}
/** Everything a player does with several people, by presses alone; the world is read to know where they are, and only the clock is helped on. */
async function hand(b, url, seed, shots, keys = false) {
  const m = morning(seed); const c = await b.createBrowserContext(); const p = await c.newPage(); await p.setViewport(keys ? { width: 1280, height: 800 } : { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const faults = []; p.on('pageerror', (e) => faults.push(e.message)); p.on('console', (x) => { if (x.type() === 'error') faults.push(x.text()); }); let presses = 0; let n = 0;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const text = () => p.evaluate(() => document.querySelector('.gw')?.innerText.replace(/\n+/g, ' | ') ?? ''); const stop = async (why) => { throw new Error(`${why}. On the screen: ${(await text()).slice(0, 420)}`); };
  const shot = async (name) => { if (shots) await p.screenshot({ path: join(shots, `${seed}-${String(++n).padStart(2, '0')}-${name}.png`) }); };
  const until = async (f, what, seconds, ...arg) => { const end = Date.now() + seconds * 1000; while (Date.now() < end) { const r = await p.evaluate(f, ...arg); if (r) return r; await sleep(60); } return stop(`${what} never came`); };
  const run = (k) => p.evaluate((k) => { __genesis.session().run(k); }, k); const wait = async (f, what, ticks, ...arg) => { for (let i = 0; i < ticks; i += 20) { const r = await p.evaluate(f, ...arg); if (r) return r; await run(20); await sleep(20); } return stop(`${what} never came`); };
  const world = () => p.evaluate(() => JSON.parse(JSON.stringify(__genesis.world()))); const tap = async (x, y) => { presses++; await p.touchscreen.tap(x, y); }; const key = async (k) => { presses++; await p.keyboard.press(k); };
  /** Where a button is that can be got at, in the middle of the screen if it had to be scrolled to. */
  const place = (t) => p.evaluate((t) => { for (const e of document.querySelectorAll('.gw button')) { if (!e.innerText.startsWith(t) && !e.getAttribute('aria-label')?.startsWith(t)) continue; let r = e.getBoundingClientRect(); const got = () => e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); if (r.width && !got()) { e.scrollIntoView({ block: 'center' }); r = e.getBoundingClientRect(); } if (r.width && got()) return { x: r.x + r.width / 2, y: r.y + r.height / 2, no: e.getAttribute('aria-disabled') === 'true' }; } return null; }, t);
  const press = async (t, seconds = 6) => {
    const end = Date.now() + seconds * 1000; let at = null; while (!(at = await place(t)) && Date.now() < end) await sleep(80); if (!at) await stop(`no button "${t}"`); for (let k = 0; k < 6; k++) { await sleep(180); const now = await place(t); if (now && now.x === at.x && now.y === at.y) break; at = now ?? at; } if (at.no) await stop(`"${t}" cannot be pressed`);
    if (!keys) await tap(at.x, at.y); else { const sign = await p.evaluate((t) => [...document.querySelectorAll('.gw button')].find((e) => e.offsetParent && e.innerText.startsWith(t))?.querySelector('kbd')?.innerText ?? null, t); if (!sign) await stop(`no key is written on "${t}"`); await key(sign.toLowerCase()); } await sleep(260);
  };
  /** Nothing is cut off, too small for a thumb, or off the screen. */
  const laid = async (where) => { const bad = await p.evaluate(() => [...document.querySelectorAll('.ld button')].filter((e) => e.offsetParent).flatMap((e) => { const r = e.getBoundingClientRect(); const t = e.innerText.replace(/\n/g, ' '); return [...(r.height < 47.5 || r.width < 47.5 ? [`"${t}" is ${Math.round(r.width)} x ${Math.round(r.height)}`] : []), ...(r.left < 0 || r.right > innerWidth + 0.5 ? [`"${t}" is off the screen`] : []), ...(e.scrollWidth > e.clientWidth + 1 ? [`"${t}" is cut off`] : [])]; })); if (bad.length) await stop(`${where}: ${bad.join('; ')}`); };
  const spot = (id) => p.evaluate((id) => { const e = __genesis.engine, w = __genesis.world(), c = e.cam(); const a = e.framer.at(w.people[id]); return [(a[0] - c.cx) * c.zoom, (a[1] - 11 - c.cy) * c.zoom]; }, id); const cellAt = (q) => p.evaluate((q) => { const c = __genesis.engine.cam(); return [(((q % 80) - 40 + 0.5) * 16 - c.cx) * c.zoom, ((Math.floor(q / 80) - 46 + 0.5) * 8 - c.cy) * c.zoom]; }, q);
  const title = () => p.evaluate(() => document.querySelector('.gw-card h2')?.innerText ?? null); const shut = async () => { for (let k = 0; k < 3 && await p.$('.gw-card, .gw-over'); k++) { if (keys) await key('Escape'); else await press('Close'); await sleep(450); } };
  /** The view drawn along by a thumb until somebody is in the clear part of it. */
  const seek = async (id) => { for (let k = 0; k < 12; k++) { const [x, y] = await spot(id); if (x > 40 && x < 350 && y > 200 && y < 560) return; const cut = (d, most) => Math.max(-most, Math.min(most, d)); const dx = cut(195 - x, 150), dy = cut(380 - y, 170); const h = await p.touchscreen.touchStart(195 - dx / 2, 400 - dy / 2); for (let i = 1; i <= 6; i++) await h.move(195 - dx / 2 + (dx * i) / 6, 400 - dy / 2 + (dy * i) / 6); await h.end(); await sleep(120); } };
  /** The card of somebody: by a tap on them, and on whoever stands nearer first if they stand in a crowd; by keys with Tab. */
  const card = async (id, name) => {
    await shut(); await sleep(200); if (keys && id === await p.evaluate(() => __genesis.steered()?.id)) { /* there is no key for oneself: a click it is */ await p.evaluate((id) => __genesis.engine.pick(id), id); await sleep(350); return; }
    for (let k = 0; k < 24; k++) { if (keys) await key('Tab'); else { if (!await title()) await seek(id); const [x, y] = await spot(id); if (k % 6 === 5) { await shut(); await run(40); } const d = [[0, 0], [0, -5], [7, 0], [-7, 0], [0, 6]][k % 5]; if (await p.evaluate((x, y) => document.elementFromPoint(x, y)?.tagName === 'CANVAS', x + d[0], y + d[1])) await tap(x + d[0], y + d[1]); else await shut(); } await sleep(keys ? 120 : 350); if (await title() === name && await p.evaluate((id) => __genesis.world().people[id].name, id) === name) { await sleep(400); return; } } await stop(`the card of ${name} never opens`);
  };
  /** A tap on ground that is seen, is not under the card and has nobody on it. */
  const aim = async (cells) => { if (keys) { await key('Enter'); for (const k of ['ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown']) await key(k); await sleep(200); await shot('aim'); await key('Enter'); await sleep(300); return; } await sleep(420); await shot('aim'); for (const q of cells) { const [x, y] = await cellAt(q); if (x < 20 || x > 370 || y < 90 || y > 780 || !await p.evaluate((x, y) => document.elementFromPoint(x, y)?.tagName === 'CANVAS', x, y)) continue; await tap(x, y); await sleep(350); return; } await stop('no such ground is on the screen'); };
  const stand = (id) => p.evaluate((id) => __genesis.world().slices.lead?.stands[id] ?? null, id); const size = (id) => p.evaluate((id) => { const w = __genesis.world(); const s = w.people[id].squad; return s ? w.squads[s].who.length : 0; }, id);
  try {
    await p.goto(url); await p.evaluate((texts) => new Promise((done, no) => { const open = indexedDB.open('genesis', 1); open.onupgradeneeded = () => open.result.createObjectStore('saves'); open.onerror = no; open.onsuccess = () => { const t = open.result.transaction('saves', 'readwrite'); for (const [k, v] of texts) t.objectStore('saves').put({ text: v, gameVersion: 0, time: new Date().toISOString(), older: false, others: [] }, k); t.oncomplete = () => { open.result.close(); done(); }; }; }), m.texts);
    await p.goto(`${url}?check=1`); await until(() => !!window.__genesis?.steered?.() && __genesis.engine.cam().zoom >= 2, 'the valley', 20); await sleep(900); let w = await world(); const name = (i) => w.people[i].name; const others = Object.keys(w.people).filter((i) => i !== m.a && i !== m.b); await shot('begin');
    // one can be asked along by anybody, a second one cannot; before the question is answered nobody leads more
    await card(others[0], name(others[0])); await laid('the card of somebody'); await shot('somebody'); await press('Come along'); await until((i) => __genesis.world().people[i].squad, 'coming along', 5, others[0]); await sleep(500); await shot('along'); const second = Object.keys(w.people).find((i) => i !== m.a && i !== m.b && i !== others[0]); await card(second, name(second)); await sleep(200); if (!(await place('Come along'))?.no) await stop('a second one would come along with anybody'); await shot('full'); await card(others[0], name(others[0])); await press('Go home'); await until((i) => !__genesis.world().people[i].squad, 'going home', 5, others[0]);
    // the question, and the answer
    await card(m.b, name(m.b)); await laid('the question'); if (!(await text()).includes(`Should ${name(m.b)} lead?`)) await stop('nothing is asked'); await shot('question'); await press(`Yes, ${name(m.b)} leads`); await until((i) => __genesis.world().slices.lead?.leaders.includes(i), 'the answer', 5, m.b); await sleep(300); await shot('leads'); await press(`Be ${name(m.b)}`); await until((i) => __genesis.steered()?.id === i, 'being them', 5, m.b); await sleep(700);
    // five come, and do as the leader does
    await card(m.b, name(m.b)); await press('Call people together'); await laid('how many'); await shot('how-many'); await press('5'); await wait((i) => { const x = __genesis.world(); const s = x.people[i].squad; return s && x.squads[s].who.length === 6; }, 'five who come', 200, m.b); await sleep(400); await laid('the card of a leader'); await shot('leader'); await shut();
    // told what to do when left alone, by a tap on the ground
    await card(m.b, name(m.b)); w = await world(); const at = G.placeOf(w, w.people[m.b]); const g = G.gridOf(w, L).ground; const by = Array.from({ length: g.length }, (_, q) => q).filter((q) => openAt(w, L, q) && g[q] === '.' && G.reach(w, L, at, q) && apart2(q, at) > 8).sort((x, y) => apart2(x, at) - apart2(y, at)); await press('Fell there'); await laid('waiting for a tap'); await aim(by); await wait((i) => __genesis.world().slices.lead.stands[i]?.do === 'fell', 'the order', 60, m.b); await sleep(300); await shot('ordered');
    // somebody else is steered, and the squad goes on with it
    await card(m.a, name(m.a)); await press(`Be ${name(m.a)}`); await until((i) => __genesis.steered()?.id === i, 'being the other', 5, m.a); const felled = (await world()).lands[L].felled.length; await wait((k) => __genesis.world().lands.l0_0.felled.length > k + 1, 'trees felled by the squad', 1500, felled); await sleep(500); await shot('left-alone'); if ((await stand(m.b))?.do !== 'fell') await stop('the order is gone');
    // from the leader's card: stay, go on, through the night, enough
    await card(m.b, name(m.b)); await laid('the card of a squad'); await shot('squad'); await press('Stay here'); await wait((i) => __genesis.world().slices.lead.stands[i]?.do === 'hold', 'staying', 60, m.b); await sleep(350); await press('Go on'); await wait((i) => __genesis.world().slices.lead.stands[i]?.do === 'fell', 'going on', 60, m.b); await sleep(350); await press('By night too'); await wait((i) => __genesis.world().slices.lead.stands[i]?.night === 1, 'the night', 60, m.b); await sleep(300); await shot('night'); await press('Enough'); await wait((i) => !__genesis.world().people[i].squad, 'going home', 60, m.b); await sleep(300); await shot('enough'); await shut();
    // a town sends a squad
    await p.evaluate(() => { const x = __genesis.world(); const t = Object.values(x.towns).find((q) => q.id === __genesis.steered().town); __genesis.engine.pick(t.id); __genesis.engine.look; }); await sleep(500); await shot('town'); await press('Send a squad'); await press('5'); await laid('what they are to do'); await shot('send'); await press('Send there'); w = await world(); const t = w.towns[w.people[m.a].town].at; const seen = await p.evaluate(() => { const c = __genesis.engine.cam(); return [c.cx, c.cy, c.zoom]; }); const mid = Math.floor((seen[1] + innerMid(keys)[1] / seen[2]) / 8 + 46) * WIDE + Math.floor((seen[0] + innerMid(keys)[0] / seen[2]) / 16 + 40);
    await aim(Array.from({ length: g.length }, (_, q) => q).filter((q) => openAt(w, L, q) && g[q] === '.' && G.reach(w, L, t, q)).sort((x, y) => apart2(x, mid) - apart2(y, mid)).filter((q) => G.peopleOf(w).every((q2) => apart2(G.placeOf(w, q2), q) > 4))); await wait(() => Object.values(__genesis.world().squads).some((q) => q.order.do === 'go' || q.order.do === 'hold'), 'a squad on its way', 60); await sleep(600); await shot('sent');
    if (await size(m.b) !== 6) await stop(`${await size(m.b)} were sent`); if (faults.length) await stop(`the page complains: ${faults[0]}`); return { presses };
  } catch (e) { await shot('fault').catch(() => {}); return { bad: `${e.message.slice(0, 700)}${faults.length ? `; ${faults[0]}` : ''}` }; } finally { await c.close(); }
}
const innerMid = (keys) => (keys ? [500, 400] : [195, 300]);
if (!helper && (!word || pageOnly)) {
  const site = createRequire(fileURLToPath(new URL('../../site/package.json', import.meta.url))); const chrome = process.env.CHROME ?? '/usr/bin/google-chrome'; let puppeteer; try { puppeteer = (await import(pathToFileURL(site.resolve('puppeteer-core')))).default; } catch { /* said below */ }
  if (!puppeteer || !existsSync(chrome)) { console.log('FAIL the page: not run, it needs npm install in site/ and Chromium'); process.exitCode = 1; } else {
    const folder = mkdtempSync(join(tmpdir(), 'genesis-lead-')); writeFileSync(join(folder, 'game.html'), await onePage({ big: true })); const url = pathToFileURL(join(folder, 'game.html')).href; const shots = pageOnly ? process.argv[4] : undefined; if (shots) mkdirSync(shots, { recursive: true }); const b = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
    try { for (const keys of [false, true]) {
      if (pageOnly && keys !== (word === 'keys')) continue; const many = pageOnly ? Number(process.argv[3] ?? 2) : keys ? 1 : 2; const first = Number((pageOnly && process.argv[5]) || 1); const seeds = Array.from({ length: many }, (_, i) => first + i); const out = []; await Promise.all([0, 1, 2].map(async () => { while (seeds.length) { const s = seeds.shift(); const r = await hand(b, url, s, shots, keys); out.push({ s, ...r }); if (pageOnly) console.log(`     ${s}: ${JSON.stringify(r)}`); } }));
      const bad = out.filter((x) => x.bad); console.log(`${bad.length ? 'FAIL' : 'ok  '} the page by ${keys ? 'the keys, 1280 x 800' : 'touch alone, 390 x 844'}: ${out.length - bad.length} of ${out.length} valleys, ${middle(out.map((x) => x.presses ?? 0))} presses${bad.length ? `. First: ${bad[0].s}: ${bad[0].bad}` : ''}`); if (bad.length) process.exitCode = 1;
    } } finally { await b.close(); rmSync(folder, { recursive: true, force: true }); }
  }
}

// What life.check.mjs and hands.check.mjs share: a world in a real valley, hands to steer somebody with, and rows shared out over two workers.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import * as G from '../../dist/game/checks.js';

export { G };
export const { HOUR, DAY, WIDE } = G; export const L = 'l0_0';
const surveys = new Map();
export const surveyFor = (seed) => { let s = surveys.get(seed); if (!s) surveys.set(seed, s = G.homeSurvey(seed)); return s; };
/** A world, who writes in its log, and how long it has been lived. */
export class Play {
  constructor(seed, { trait = 'hardy', who = 0, begin = true, survey = surveyFor(seed), trade = true } = {}) { // `trade: false`: a world without that part, where people haul between towns by themselves
    this.w = G.newWorld(seed, G.parts); if (!trade) delete this.w.rules.trade; this.bag = { parts: G.parts, refused: [], flow: {} }; this.log = []; this.trait = trait;
    if (!begin) return; this.give('world/survey', survey, 'u0'); this.give('life/begin', { town: 'Alderford', names: ['Wren', 'Ash'], who, trait }, 'u0'); this.run(1);
    [this.a, this.b] = G.peopleOf(this.w).map((p) => p.id);
  }
  give(k, d, by = 'u1') { this.log.push({ t: this.w.t, by, k, d: structuredClone(d) }); return this; }
  run(ticks = 1) { G.touched(this.w); G.live(this.w, this.log.filter((e) => e.t >= this.w.t), this.w.t + ticks, G.parts, this.bag); return this; }
  /** On to the next time the clock says `hour`. */
  to(hour) { let n = 1; while (G.hourOf(this.w.t + n) !== hour || (this.w.t + n) % HOUR) n++; return this.run(n); }
  away(hours) { return this.give('world/away', hours, 'u0').run(1); }
  watch(on = true) { return this.give('world/look', on ? L : null).run(1); }
  be(id) { return this.give('world/be', id).run(1); }
  p(id = this.me?.id) { return this.w.people[id]; }
  get me() { return G.steered(this.w)[0] ?? null; }
  at(id) { return G.placeOf(this.w, this.p(id)); }
  offers(id = this.me.id) { return G.offersOf(this.w, this.p(id), G.parts); }
  offer(kind, f = () => true) { return this.offers().find((o) => o.act.kind === kind && !o.whyNot && f(o)) ?? null; }
  /** Where something goes that is made on a spot: where they stand, or whatever the offer names, else the nearest cell that will do. Null when there is none within 9 cells. */
  spot(o) {
    const c = this.at(this.me.id); const part = G.parts.find((q) => q.name === o.give.k.split('/')[0]); const ok = (i) => !part.fits(this.w, this.me, o.give.k, i, o.give.d); if (ok(o.act.on)) return o.act.on;
    const l = []; for (let v = -9; v <= 9; v++) for (let u = -9; u <= 9; u++) { const i = c + v * WIDE + u; if (i >= 0 && i < WIDE * G.HIGH && G.apart2(i, c) <= 81) l.push(i); } return l.sort((a, b) => G.apart2(a, c) - G.apart2(b, c) || a - b).find(ok) ?? null;
  }
  /** May it be made on the very cell they stand on? */
  here(kind) { const o = this.offer(kind, (x) => !!x.make); return !!o && !G.parts.find((q) => q.name === kind.split('/')[0]).fits(this.w, this.me, kind, this.at(this.me.id), o.give?.d); }
  /** What the button sends. */
  send(o) { if (o.make === 'spot') { const at = this.spot(o); return this.give(o.give.k, at === null ? o.give.d : { ...o.give.d, at }); } return o.give ? this.give(o.give.k, o.give.d) : this.give('world/act', o.act); }
  /** The button, pressed: the offer's own entry, or its act. Then until it is done, or `most` ticks have gone. */
  press(kind, f, most = 40_000) {
    const o = typeof kind === 'string' ? this.offer(kind, f) : kind; if (!o) return null; this.send(o).run(1);
    for (let i = 0; i < most && this.me?.plan; i++) this.run(1); return o;
  }
  /** A tap on a cell, and the walk there. Ticks it took, or -1. */
  go(c, most = 6000) { const to = G.stand(this.w, L, c, this.me.pulls ? 'cart' : 'foot'); const from = this.w.t; this.give('world/go', to).run(1); while (this.me?.plan && this.w.t - from < most) this.run(1); return this.at(this.me.id) === to ? this.w.t - from : -1; }
  /** Things as a check needs them: by the effects a part would send. */
  put(...effects) { for (const [part, e] of effects) G.apply(this.w, part, [e], this.bag); return this; }
  set(id, set) { Object.assign(this.w.people[id], set); return this; }
  met() { const [a, b] = [this.a, this.b]; this.put(['life', { do: 'move', who: b, land: L, at: this.at(a) }]); this.watch(); this.run(6); return this.watch(false); }
  /** Nobody is born for as long as these are the ones who live here: all of them have the same two parents, whom nobody knows. For rows that count people, or what they eat. */
  childless() { const s = this.w.slices.family; const of = Object.fromEntries(G.peopleOf(this.w).map((p) => [p.id, ['p9998', 'p9999']])); return this.put(['family', { do: 'slice', value: { pairs: [], with: {}, close: {}, laid: {}, ...s, of: { ...s?.of, ...of } } }]); }
  /** Nobody waits to be found, and no fire burns: for rows that want it dark. */
  dark() { for (const x of G.thingsOf(this.w, L)) if (x.kind === 'family/loner' || x.kind === 'hands/fire') this.put([x.kind.split('/')[0], { do: 'gone', id: x.id }]); return this; }
  store(of = this.a) { return this.w.things[G.offers.life.storeOf(this.w, of)]; }
  /** Nobody but one: the other stands where they are, held by a second player. */
  alone(id = this.a) { return this.be(id).give('world/be', id === this.a ? this.b : this.a, 'u2').run(1); }
  near(c, test) { let best = null; for (let i = 0; i < WIDE * G.HIGH; i++) if (test(i) && G.sideOf(this.w, L, i) === G.sideOf(this.w, L, c) && G.reach(this.w, L, i, c) && (best === null || G.apart2(i, c) < G.apart2(best, c))) best = i; return best; }
  /** Every load that came or went by `flow`, against what lies there. */
  sums() { const n = {}; const add = (g) => { for (const k in g ?? {}) n[k] = (n[k] ?? 0) + g[k]; }; for (const x of Object.values(this.w.things)) add(x.holds); for (const p of Object.values(this.w.people)) add(p.load); return G.GOODS.filter((k) => (n[k] ?? 0) !== (this.bag.flow[k] ?? 0)); }
}
export const heap = (holds, at, more = {}) => ['hands', { do: 'thing', kind: 'hands/heap', land: L, at, more: { town: null, holds, ...more } }];
export const food = (p) => Object.values(p.w.things).reduce((n, x) => n + G.feeds(x.holds ?? {}), 0) + Object.values(p.w.people).reduce((n, q) => n + G.feeds(q.load) + q.fed, 0);
/** A row about so many grown people: nobody is born while it is lived. */
export const unborn = (one) => (seed) => { const { part } = G.PARTS.family; const { hour } = part; part.hour = (...a) => hour(...a).filter((e) => e.do !== 'join' && e.say?.key !== 'family/born'); try { return one(seed); } finally { part.hour = hour; } };
/** Milliseconds this thread has worked: a limit is on the work, and not on what else the machine has to do. */
export const worked = () => { const c = process.threadCpuUsage(); return (c.user + c.system) / 1000; };
export const middle = (l, share = 0.5) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * share))];

/** Rows are `[name, seeds, one(seed) => { bad?: string, ...numbers }, tell(all) => string]`. Two workers live the seeds; one line comes out for each row. */
export async function rows(url, list) {
  if (!isMainThread) { parentPort.on('message', ([r, seed]) => { let out; const t = Date.now(); try { out = list[r][2](seed); } catch (e) { out = { bad: `threw: ${e.stack.split('\n').slice(0, 3).join(' ')}` }; } parentPort.postMessage([r, seed, out, Date.now() - t]); }); return true; }
  const only = process.argv[2]; const jobs = []; list.forEach(([name, n], r) => { if (!only || only.split('|').some((x) => name.includes(x))) for (let s = 1; s <= n; s++) jobs.push([r, s]); });
  jobs.sort((a, b) => a[1] - b[1]); const got = list.map(() => []); const spent = list.map(() => 0);
  const turn = [0, 1].map((k) => jobs.filter((x) => x[1] % 2 === k)); // a valley is measured once if one worker lives all of its rows
  await Promise.all([0, 1].map((k) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(url), { workerData }); const more = () => { const j = turn[k].shift() ?? turn[1 - k].pop(); if (j) w.postMessage(j); else w.terminate().then(ok); }; w.on('message', ([r, seed, out, ms]) => { got[r].push({ seed, ...out }); spent[r] += ms; more(); }); w.on('error', no); more(); })));
  let failed = 0;
  list.forEach(([name, , , tell], r) => { if (!got[r].length) return; got[r].sort((a, b) => a.seed - b.seed); const bad = got[r].filter((x) => x.bad); failed += bad.length ? 1 : 0; console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name}: ${got[r].length - bad.length} of ${got[r].length}. ${tell?.(got[r]) ?? ''}${bad.length ? ` First: ${bad.slice(0, 3).map((x) => `${x.seed}: ${x.bad}`).join('; ')}` : ''} [${(spent[r] / 1000).toFixed(1)} s]`); });
  if (failed) process.exitCode = 1; return false;
}

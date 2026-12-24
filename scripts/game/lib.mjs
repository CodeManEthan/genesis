// What the checks share: the parts, small stand-ins for `life` and `hands`, a player made of dice, and the counting.
// Runs in Node and in a browser alike: whatever only Node has is imported inside the function that needs it.
import * as G from '../../dist/game/checks.js';

const { WIDE, HIGH, FEEDS, MEAL, EDIBLE, GOODS } = G;
export { G };
export const N = WIDE * HIGH;
export const seedOf = (i) => 1000 + i * 7919;
/** Dice for the checks: the same row of numbers for the same name. */
export const dice = (name) => { let k = 0; return (n) => G.roll(77, name, '', k++) % n; };

/* ---- stand-ins, until the real ones are there ---- */
const isBurning = (w, x) => x.light && (x.light.to < 0 || x.light.to > w.t);
/** Who eats what where they are: a meal a day, the rest of a load kept for the next one. */
function meals(w, people) {
  const out = []; const gone = new Map(); const holders = new Map(); const today = G.dayOf(w.t);
  const nameOf = (land, g) => { let m = holders.get(land); if (!m) { m = new Map(); for (const x of G.thingsOf(w, land)) if (x.holds) m.set(x.holds, x.id); for (const p of G.peopleIn(w, land)) m.set(p.load, p.id); holders.set(land, m); } return m.get(g); };
  const cells = new Map(); // who stands on one cell, stays in one town and carries nothing sees the same tables
  for (const p of people) {
    if (p.ate >= today || G.still(w, p)) continue;
    const plain = !p.trip && !G.loads(p.load); const key = plain ? `${G.placeOf(w, p)} ${p.stays ?? p.town} ${p.town}` : ''; let tables = cells.get(key); if (!tables) { tables = G.tables(w, p); if (plain) cells.set(key, tables); }
    let fed = p.fed; const bite = () => {
      while (fed < MEAL) {
        let had = null; for (const g of tables) { const k = EDIBLE.find((e) => (g[e] ?? 0) > (gone.get(g)?.[e] ?? 0)); if (k) { had = [g, k]; break; } } if (!had) return false;
        const [g, k] = had; const t = gone.get(g) ?? {}; t[k] = (t[k] ?? 0) + 1; gone.set(g, t); fed += FEEDS[k];
      } fed -= MEAL; return true;
    };
    if (!bite()) { if (fed !== p.fed) out.push({ do: 'person', who: p.id, set: { fed } }); continue; }
    const set = { ate: today, fed }; if (p.toil >= 12_000) { set.toil = p.toil - 12_000; if (!bite()) set.hunger = Math.min(4, p.hunger + 1); } if (p.hunger > 0 && set.hunger === undefined && bite()) set.hunger = p.hunger - 1;
    set.fed = fed; out.push({ do: 'person', who: p.id, set });
  }
  for (const [g, t] of gone) for (const k of EDIBLE) if (t[k]) out.push({ do: 'goods', at: nameOf(people[0].land, g), what: k, n: -t[k] });
  return out;
}
const life = {
  name: 'life', version: 1, text: { begin: '', down: '{name} cannot walk.', starved: '' }, things: { 'life/store': { label: 'store' } },
  hour: (w, land) => meals(w, G.peopleIn(w, land)),
  tick: (w, land) => (w.t % 20 ? [] : meals(w, G.steered(w).filter((p) => p.land === land))),
  dawn: (w, land) => { const over = G.dayOf(w.t) - 1; const out = []; // whoever did not eat on the day that ended
    for (const p of G.peopleIn(w, land)) { if (p.ate >= over || G.still(w, p)) continue; const top = w.away === null ? 4 : Math.max(2, p.hunger); const hunger = Math.min(top, p.hunger + 1); if (hunger !== p.hunger) out.push({ do: 'person', who: p.id, set: { hunger } }); if (hunger >= 3 && w.away === null) out.push({ do: 'hurt', who: p.id, n: hunger > p.hunger && hunger === 3 ? 3 : 4, how: { key: 'life/starved' } }); }
    return out; },
  entry: (w, e) => {
    if (e.k !== 'life/begin' || e.by !== 'u0' || Object.keys(w.towns).length || !w.lands.l0_0 || typeof e.d?.town !== 'string') return [];
    const land = 'l0_0'; const { home, camp } = w.lands[land].survey.places; const town = `t${w.next + 1}`; const at = (c, d) => G.stand(w, land, c + d);
    const join = (n, c) => ({ do: 'join', name: String(e.d.names?.[n]), born: -400, look: n, trait: G.TRAITS[(G.TRAITS.indexOf(e.d.trait) + Math.abs(n - e.d.who) + 3) % 3], land, at: c, town });
    return [{ do: 'thing', kind: 'life/store', land, at: home, more: { holds: { food: 2 } } }, { do: 'found', name: e.d.town, land, at: home, store: `x${w.next}` },
      { do: 'thing', kind: 'homes/house', land, at: at(home, -3 * WIDE), more: { town, beds: 3, light: { r: 3, to: -1 } } }, { do: 'thing', kind: 'hands/fire', land, at: at(home, 2), more: { town, light: { r: 7, to: 7200 } } },
      { do: 'thing', kind: 'life/store', land, at: camp, more: { town, holds: { food: 4, wood: 4 } } }, { do: 'thing', kind: 'hands/fire', land, at: at(camp, 2), more: { town, light: { r: 7, to: 7200 } } },
      join(0, home), join(1, camp)];
  },
};
/** Woods and trees in order of distance from a store, worked out once for each. */
const about = new WeakMap();
function aboutOf(w, land, store) {
  const s = w.lands[land].survey; let m = about.get(s); if (!m) { const g = G.unrun(s.ground); const woods = []; for (let c = 0; c < N; c++) if (g[c] === 'w') woods.push(c); m = { woods, at: new Map() }; about.set(s, m); }
  let a = m.at.get(store); if (a) return a; const side = G.sideOf(w, land, store); const near = (x, y) => G.apart2(x, store) - G.apart2(y, store) || x - y;
  a = { woods: m.woods.filter((c) => G.sideOf(w, land, c) === side).sort(near).slice(0, 400), trees: s.trees.filter((t) => G.sideOf(w, land, t[1]) === side).sort((x, y) => near(x[1], y[1]) || x[0] - y[0]).slice(0, 900) };
  m.at.set(store, a); return a;
}
const plan = (key, steps, trade) => ({ from: 'hands', why: { key }, steps, gone: 0, start: 0, ...(trade ? { trade } : {}) });
const townOf = (p) => p.stays ?? p.town;
/** Where somebody carries to: the nearest store of their town on the bank they stand on. */
function storeBy(w, p, c) { let best = null; for (const x of G.thingsOf(w, p.land, 'life/store')) if (x.town === townOf(p) && G.sideOf(w, p.land, x.at) === G.sideOf(w, p.land, c) && (!best || G.apart2(x.at, c) < G.apart2(best.at, c))) best = x; return best; }
const TALL_WOOD = 4;
const hands = {
  name: 'hands', version: 1, text: { idle: '', tap: '', fell: '', forage: '', fire: '', lift: '', put: '', haul: '', sleep: '', hitch: '', unhitch: '', 'build-cart': '', 'needs-wood': '' }, things: { 'hands/heap': { label: 'heap' }, 'hands/fire': { label: 'fire' }, 'hands/cart': { label: 'cart' } },
  helps: () => 100,
  next: (w, p) => {
    const c = G.cellOf(p.u, p.v); if (p.pulls) return plan('hands/unhitch', [{ do: 'unhitch' }]);
    if (G.isDark(w.t)) { let bed = null; for (const x of G.thingsOf(w, p.land)) if (isBurning(w, x) && G.apart2(x.at, c) <= 900 && G.sideOf(w, p.land, x.at) === G.sideOf(w, p.land, c) && (!bed || G.apart2(x.at, c) < G.apart2(bed.at, c))) bed = x; return plan('hands/sleep', [...(bed ? [{ do: 'go', to: bed.at }] : []), { do: 'sleep', at: bed?.id ?? null }]); }
    const store = storeBy(w, p, c); if (!store || p.trip) return null; const has = store.holds ?? {}; const heads = G.peopleOf(w, p.town).length;
    if (G.loads(p.load)) return plan('hands/haul', [{ do: 'go', to: store.at }, ...GOODS.filter((g) => p.load[g]).map((what) => ({ do: 'put', at: store.id, what, n: 99 }))]);
    const { woods, trees } = aboutOf(w, p.land, store.at); const no = Number(p.id.slice(1));
    if (G.feeds(has) < 4 * MEAL * heads && G.hourOf(w.t) < 17 && woods.length) { const to = woods[no % Math.min(woods.length, 8 + (heads >> 2))]; return plan('hands/forage', [{ do: 'go', to }, { do: 'act', act: { kind: 'hands/forage', on: to, need: 1800, own: 1, trade: 'forager' } }], 'forager'); }
    if ((has.wood ?? 0) < 12 && G.isGrown(w, p)) {
      const heap = G.thingsOf(w, p.land, 'hands/heap').find((x) => x.town === townOf(p) && x.holds?.wood && G.sideOf(w, p.land, x.at) === G.sideOf(w, p.land, c)); if (heap) return plan('hands/haul', [{ do: 'go', to: heap.at }, { do: 'take', at: heap.id, what: 'wood', n: 2 }]);
      const down = new Set(w.lands[p.land].felled); const up = trees.filter((t) => !down.has(t[0])).slice(0, 8); if (up.length) { const [id, at] = up[no % up.length]; return plan('hands/fell', [{ do: 'go', to: at }, { do: 'act', act: { kind: 'hands/fell', on: at, need: 120, data: id, trade: 'builder' } }], 'builder'); }
    }
    return plan('hands/idle', [{ do: 'wait', ticks: 100 }]);
  },
  offers: (w, p) => {
    const c = G.cellOf(p.u, p.v); const l = w.lands[p.land]; const room = G.carries(w, p) - G.fills(p.load) - (p.pulls ? G.loads(w.things[p.pulls].holds ?? {}) : 0); const out = []; const by = (x) => G.apart2(x, c) <= 5 && G.byHand(w, p, x, c);
    const offer = (kind, on, need, more = {}, rest = {}) => out.push({ act: { kind, on, need, ...more }, say: { key: kind }, ...rest });
    const t = l.survey.trees.find((q) => by(q[1]) && !l.felled.includes(q[0])); if (t && G.isGrown(w, p)) offer('hands/fell', t[1], 120, { data: t[0], trade: 'builder' });
    if (G.gridOf(w, p.land).ground[c] === 'w' && room > 0) offer('hands/forage', c, 1800, { own: 1, trade: 'forager' }, { rank: 6 });
    if (p.load.wood && !G.thingsOf(w, p.land, 'hands/fire').some((x) => G.apart2(x.at, c) <= 9)) offer('hands/fire', c, 60, { own: 1 }, { rank: 8 });
    if (G.openAt(w, p.land, c, 'cart') && !p.pulls && (p.load.wood ?? 0) > 1) offer('hands/build-cart', c, 200, { own: 1 }, { rank: 8 });
    for (const x of G.thingsOf(w, p.land)) if (by(G.whereIs(w, x))) {
      if (x.holds && x.id !== p.pulls && room > 0) for (const what of GOODS) if (x.holds[what]) offer('hands/lift', x.id, 0, {}, { rank: 3, give: { k: 'hands/lift', d: { at: x.id, what, n: Math.min(room, x.holds[what]) } } });
      if ((x.kind === 'life/store' || x.pull) && x.id !== p.pulls) for (const what of GOODS) if (p.load[what]) offer('hands/put', x.id, 0, {}, { rank: 2, give: { k: 'hands/put', d: { at: x.id, what, n: p.load[what] } } });
      if (x.pull && !x.puller && !p.pulls && G.isGrown(w, p)) offer('hands/hitch', x.id, 0, {}, { rank: 4, give: { k: 'hands/hitch', d: { at: x.id } } });
    }
    for (const what of GOODS) if (p.load[what]) offer('hands/put', c, 0, {}, { rank: 8, give: { k: 'hands/put', d: { at: null, what, n: p.load[what] } } });
    if (p.pulls) offer('hands/unhitch', c, 0, {}, { rank: 4, give: { k: 'hands/unhitch', d: {} } });
    return out;
  },
  done: (w, p, act) => {
    const c = G.placeOf(w, p); const heap = (holds, town) => ({ do: 'thing', kind: 'hands/heap', land: p.land, at: c, more: { town, holds } });
    if (act.kind === 'hands/fell') { const t = w.lands[p.land].survey.trees.find((q) => q[0] === act.data); return !t || w.lands[p.land].felled.includes(act.data) ? [] : [{ do: 'fell', land: p.land, tree: act.data }, heap({ wood: t[2] ? TALL_WOOD : 2 }, townOf(p))]; }
    if (act.kind === 'hands/forage') return G.fills(p.load) < G.carries(w, p) ? [{ do: 'goods', at: p.id, what: 'food', n: 1 }] : [];
    if (act.kind === 'hands/fire') return [{ do: 'pay', at: p.id, cost: { wood: 1 }, then: [{ do: 'thing', kind: 'hands/fire', land: p.land, at: c, more: { town: townOf(p), light: { r: 7, to: w.t + 2400 } } }] }];
    if (act.kind === 'hands/build-cart') return [{ do: 'pay', at: p.id, cost: { wood: 2 }, then: [{ do: 'thing', kind: 'hands/cart', land: p.land, at: c, more: { town: townOf(p), room: 8, pull: 1, holds: {} } }] }];
    return [];
  },
  hour: (w, land) => G.thingsOf(w, land, 'hands/heap').filter((x) => !G.loads(x.holds ?? {})).map((x) => ({ do: 'gone', id: x.id })),
  entry: (w, e) => {
    const p = G.steered(w).find((q) => q.by === e.by); if (!p || p.down !== null || !e.d || typeof e.d !== 'object') return []; const { at, what, n } = e.d; const c = G.placeOf(w, p);
    const x = typeof at === 'string' && Object.hasOwn(w.things, at) ? w.things[at] : null; const near = x && x.land === p.land && G.byHand(w, p, G.whereIs(w, x), c); const sane = GOODS.includes(what) && Number.isInteger(n) && n > 0 && n < 1000;
    const step = (s) => [{ do: 'plan', who: p.id, plan: plan(e.k, [s]) }];
    if (e.k === 'hands/lift') return near && sane && x.holds ? step({ do: 'take', at, what, n }) : [];
    if (e.k === 'hands/put' && at === null) { const k = sane ? Math.min(n, p.load[what] ?? 0) : 0; return k ? [{ do: 'goods', at: p.id, what, n: -k }, { do: 'thing', kind: 'hands/heap', land: p.land, at: c, more: { town: null, holds: { [what]: k } } }] : []; }
    if (e.k === 'hands/put') return near && sane && (x.kind === 'life/store' || x.pull) ? step({ do: 'put', at, what, n }) : [];
    if (e.k === 'hands/hitch') return near && x.pull ? step({ do: 'hitch', at }) : [];
    if (e.k === 'hands/unhitch') return p.pulls ? step({ do: 'unhitch' }) : []; return [];
  },
};
/** True once both are written: then everything below runs with the game's own parts. */
export const real = G.PARTS.life.part.version > 0 && G.PARTS.hands.part.version > 0;
export const parts = real ? G.parts : G.parts.map((q) => (q.name === 'life' ? life : q.name === 'hands' ? hands : q));
/** The parts with one of them answering more: for the test parts of a law. */
export const withPart = (name, more, list = parts) => list.map((q) => (q.name === name ? { ...q, ...more } : q));

/* ---- a world that has begun ---- */
const kept = new Map();
/** The survey of home in a valley. `run.mjs` names a folder where the checks of one run share them; it is gone when the run is over. */
export async function surveyFor(seed) {
  let s = kept.get(seed); if (s) return s; const dir = globalThis.process?.env.GENESIS_SURVEYS; const fs = dir && (await import('node:fs')); const f = `${dir}/${seed}.json`;
  if (dir && fs.existsSync(f)) s = JSON.parse(fs.readFileSync(f, 'utf8'));
  else { s = G.homeSurvey(seed); if (dir) { const half = `${f}.${Math.random()}`; fs.writeFileSync(half, JSON.stringify(s)); fs.renameSync(half, f); } } // whole or not there
  if (kept.size > 40) kept.delete(kept.keys().next().value); kept.set(seed, s); return s;
}
export const opening = (survey, who = 0) => [
  { t: 0, by: 'u0', k: 'world/survey', d: survey },
  { t: 0, by: 'u0', k: 'life/begin', d: { town: 'Holt', names: ['Ada', 'Bern'], who, trait: 'hardy' } },
];
/** The world lived to tick 1, and who the first two are. */
export function begin(seed, survey, list = parts, who = 0) {
  const world = G.newWorld(seed, list); const bag = { parts: list, refused: [], flow: {} }; const log = opening(survey, who);
  G.live(world, log, 1, list, bag); const [a, b] = G.peopleOf(world); const log2 = [...log, { t: 1, by: 'u1', k: 'world/be', d: (who ? b : a).id }];
  return { world, bag, log: log2, first: [a.id, b.id], land: 'l0_0', parts: list };
}
/** `n` more people for the town: a crowd for the laws about many. */
export function joined(s, n, more = {}) {
  const w = s.world; const t = Object.values(w.towns)[0]; const at = G.stand(w, s.land, t.at); const from = w.next;
  G.apply(w, 'life', Array.from({ length: n }, (_, i) => ({ do: 'join', name: `N${i}`, born: -400, look: i, trait: G.TRAITS[i % 3], land: s.land, at, town: t.id, ...more })), s.bag); return Array.from({ length: n }, (_, i) => `p${from + i}`);
}
export const copyOf = (w) => G.worldFrom(G.worldText(w));

/* ---- a player made of dice ---- */
const HEADS16 = G.HEAD;
/** The nearest of the 16 headings from one place in grains to another. */
export function headTo(du, dv) { let best = 0; let most = -Infinity; for (let i = 0; i < 16; i++) { const d = HEADS16[i][0] * du + HEADS16[i][1] * dv; if (d > most) { most = d; best = i + 1; } } return best; }
/** Plays from where the world is up to `to`, and gives back the log. Any offer, any heading, any tap, any person; `orders` as well for squads, `away` for absences. */
export function play(s, to, name, { orders = false, away = false, each } = {}) {
  const r = dice(name); const w = s.world; const log = []; const say = (k, d, by = 'u1') => log.push({ t: w.t, by, k, d }); let next = w.t <= 1 ? 2 : w.t;
  while (w.t < to) {
    const now = log.length; const me = G.steered(w)[0]; if (w.t === 1) log.push(s.log.at(-1));
    if (w.t >= next && w.t > 1) {
      next = w.t + 10 + r(140); const k = r(100); const grown = G.peopleOf(w).filter((p) => p.down === null); const land = me?.land ?? s.land;
      if (!me || k < 6) say('world/be', (grown[r(grown.length || 1)] ?? { id: 'p0' }).id);
      else if (k < 34) say('world/walk', r(17)); else if (k < 52) say('world/go', G.stand(w, land, r(N)));
      else if (k < 90) { const l = G.offersOf(w, me, s.parts).filter((o) => !o.whyNot); const o = l[Math.min(r(l.length || 1), r(l.length || 1))]; if (o?.give) say(o.give.k, o.give.d); else if (o) { say('world/act', o.act); if (o.act.need <= 1800 && r(3)) next = w.t + o.act.need + 40; } }
      else if (k < 93) say('world/look', r(2) ? land : null); else if (k < 95) say('world/stop', 0);
      else if (orders) say('lead/orders', order(w, r, land, grown), 'u0');
      if (away && r(260) === 0) { say('world/away', 5 + r(60), 'u0'); next = w.t; }
    }
    const t = w.t; const end = Math.min(to, away || each ? t + 1 : Math.max(t + 1, next)); G.live(w, log.slice(now), end, s.parts, s.bag); each?.(w, s.bag);
  }
  return log;
}
function order(w, r, land, grown) {
  const l = Object.values(w.squads); const q = l[r(l.length || 1)]; const some = grown.filter((p) => p.land === land && !p.by).slice(0, 12); const go = { do: 'go', to: G.stand(w, land, r(N)) };
  if (!q || (l.length < 5 && r(3) === 0)) return some.length > 1 ? [{ do: 'muster', leader: some[r(some.length)].id, who: some.filter(() => r(2)).map((p) => p.id), order: go, wide: 1 + r(4), ...(q && r(2) ? { over: [q.id] } : {}) }] : [];
  const k = r(8); if (k === 0) return [{ do: 'dismiss', id: q.id }]; if (k === 1) return [{ do: 'squad', id: q.id, drop: [q.who[r(q.who.length)]] }]; if (k === 2) return [{ do: 'squad', id: q.id, leader: q.who[r(q.who.length)] }];
  if (k === 3) return [{ do: 'squad', id: q.id, under: l[r(l.length)].id }]; if (k === 4) return [{ do: 'squad', id: q.id, add: some.slice(0, 2).map((p) => p.id) }];
  return [{ do: 'squad', id: q.id, order: [go, { do: 'follow' }, { do: 'hold' }, { do: 'camp' }, { do: 'meet', squad: l[r(l.length)].id }][r(5)] }];
}
/** The survey and the beginning, then the log: the same world from nothing. */
export function replay(seed, survey, log, to, list = parts, bag) { const w = G.newWorld(seed, list); G.live(w, [...opening(survey), ...log], to, list, bag); return w; }

/* ---- counting ---- */
/** Every load there is, and every head. */
export function stock(w) { const out = { people: Object.keys(w.people).length }; for (const g of GOODS) out[g] = 0; const add = (h) => { for (const g of GOODS) out[g] += h?.[g] ?? 0; }; for (const p of Object.values(w.people)) add(p.load); for (const x of Object.values(w.things)) add(x.holds); return out; }
/** What is wrong with the sums, or null. `before`: what was there when `flow` began to count. */
export function unmet(w, flow, before = {}) { const s = stock(w); for (const k of Object.keys(s)) { const want = (before[k] ?? 0) + (flow[k] ?? 0); if (s[k] !== want) return `${k}: ${s[k]} there, ${want} counted`; } return null; }
/** Whoever or whatever holds a part of a piece, or less than nothing, or null. */
export function partial(w) { for (const x of [...Object.values(w.people), ...Object.values(w.things)]) for (const g of [x.load, x.holds]) for (const k in g ?? {}) if (!Number.isInteger(g[k]) || g[k] < 0) return `${x.id} holds ${g[k]} ${k}, tick ${w.t}`; return null; }
/** Whoever stands on shut ground or off the land, or null. */
export function strayed(w) { for (const p of G.peopleOf(w)) { const c = G.placeOf(w, p); if (!(c >= 0 && c < N) || !G.openAt(w, p.land, c)) return `${p.id} on shut ground at ${c}, tick ${w.t}`; } return null; }
/** What is wrong with the squads, or null: somebody in two, in none that they say, or a squad behind itself. */
export function tangled(w) {
  const seen = new Set(); for (const q of Object.values(w.squads)) { if (!q.who.length || q.who.length > G.MOST_SQUAD) return `${q.id} has ${q.who.length} in it`;
    for (const i of q.who) { if (seen.has(i)) return `${i} is in two squads`; seen.add(i); if (w.people[i]?.squad !== q.id) return `${i} does not know of ${q.id}`; if (q.order.do !== 'camp' && w.people[i].land !== q.land) return `${i} of ${q.id} is in another land`; }
    const met = new Set([q.id]); for (let u = q.under; u; u = w.squads[u]?.under ?? null) { if (!w.squads[u]) return `${q.id} goes with nobody`; if (met.has(u)) return `${q.id} goes behind itself`; met.add(u); } }
  for (const p of G.peopleOf(w)) if (p.squad && !seen.has(p.id)) return `${p.id} is in no squad`; return null;
}
/** Portions taken from the stores against meals eaten: wraps `life` and keeps the count in what it gives back. */
export function mealsWatched(list = parts) {
  const sum = { portions: 0, meals: 0, kept: 0 };
  const read = (w, l) => { const who = new Map(); const look = (e) => { if ((e.do === 'goods') && e.n < 0 && FEEDS[e.what]) sum.portions += Math.min(-e.n, G.holder(w, e.at)?.[e.what] ?? 0) * FEEDS[e.what]; if (e.do === 'person') who.set(e.who, { ...who.get(e.who), ...e.set }); if (e.do === 'pay') e.then.forEach(look); };
    l.forEach(look); for (const [i, s] of who) { const p = w.people[i]; if (!p) continue; /* of the same answer: they are only just there */ if (s.ate !== undefined && s.ate !== p.ate) sum.meals++; if (s.toil !== undefined && s.toil < p.toil && !(s.hunger > p.hunger)) sum.meals++; if (s.hunger < p.hunger) sum.meals++; if (s.fed !== undefined) sum.kept += s.fed - p.fed; } return l; };
  const q = list.find((x) => x.name === 'life'); const more = {}; for (const k of ['hour', 'tick', 'dawn', 'entry']) if (q[k]) more[k] = (w, ...a) => read(w, q[k](w, ...a)); return { list: withPart('life', more, list), sum };
}

/* ---- running laws: each is asked for a number of cases, shared out among workers ---- */
/** `laws`: [name, how many cases, async (i) => ({ bad?, ...numbers })], and a last function that says the line from all answers. Prints one line each; true when all hold. */
export async function court(file, laws, want = []) {
  const { Worker, isMainThread, parentPort, workerData } = await import('node:worker_threads'); const os = await import('node:os');
  if (!isMainThread) { if (workerData !== file) return true; parentPort.on('message', async ([l, i]) => { const t = performance.now(); let r; try { r = await laws[l][2](i); } catch (e) { r = { bad: `threw: ${e.stack?.split('\n').slice(0, 3).join(' ') ?? e}` }; } parentPort.postMessage([l, i, r ?? {}, performance.now() - t]); }); return true; }
  const fs = await import('node:fs'); let own = null; if (!process.env.GENESIS_SURVEYS) process.env.GENESIS_SURVEYS = own = fs.mkdtempSync(`${os.tmpdir()}/genesis-surveys-`);
  const picked = laws.map((_, l) => l).filter((l) => !want.length || want.some((x) => laws[l][0].toLowerCase().includes(x.toLowerCase())));
  const todo = picked.flatMap((l) => Array.from({ length: laws[l][1] }, (_, i) => [l, i])); const got = laws.map(() => []); const took = laws.map(() => 0); let ok = true;
  const said = (l) => { const all = got[l]; const bad = all.map((r, i) => (r.bad ? `case ${i}: ${r.bad}` : null)).filter(Boolean); let line = ''; let fault = ''; try { const r = laws[l][3]?.(all) ?? `${all.length} of ${all.length}`; if (typeof r === 'string') line = r; else { line = r.line; fault = r.bad ?? ''; } } catch (e) { fault = String(e); }
    if (bad.length || fault) ok = false; console.log(`${bad.length || fault ? 'FAILS' : 'ok   '} ${laws[l][0]}: ${bad.length ? `${bad.length} of ${all.length} wrong; ${bad.slice(0, 3).join('; ')}` : `${line}${fault ? `; ${fault}` : ''}`}  (${(took[l] / 1000).toFixed(1)} s)`); };
  const many = Math.max(1, Math.min(Number(process.env.JOBS) || os.availableParallelism(), todo.length)); let at = 0; const left = laws.map((l) => l[1]);
  await Promise.all(Array.from({ length: many }, () => new Promise((done) => {
    const wk = new Worker(new URL(file), { workerData: file }); const give = () => { if (at < todo.length) wk.postMessage(todo[at++]); else { void wk.terminate(); done(); } };
    wk.on('message', ([l, i, r, ms]) => { got[l][i] = r; took[l] += ms; if (--left[l] === 0) said(l); give(); });
    wk.on('error', (e) => { ok = false; console.log(`FAILS a worker stopped: ${e.message}`); done(); }); give();
  })));
  if (own) fs.rmSync(own, { recursive: true, force: true }); return ok;
}
export const middle = (l) => { const s = [...l].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
export const most = (l) => l.reduce((a, b) => Math.max(a, b), -Infinity);
export const least = (l) => l.reduce((a, b) => Math.min(a, b), Infinity);
export const share = (l, k) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * k))]; };

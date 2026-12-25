// The rules of `iron`: where the rocks stand, how a load is broken off and carried home, and how a rock comes back. `node scripts/game/iron.check.mjs [part of a row's name]`, after a build.
import { DAY, G, L, Play, WIDE, middle, rows } from './play.mjs';

import { Settled, T, spotBy } from './settled.mjs';

const { apart2, openAt, reach, sideOf, thingsOf } = G; const { ROCKS } = G.iron;
const rocks = (p) => thingsOf(p.w, L, 'iron/rock'); const cells = (d) => Math.sqrt(d);
const move = (id, at) => ['life', { do: 'move', who: id, land: L, at }];
/** Somebody alone at the nearest rock with a pickaxe, and what else a row wants. */
function atRock(seed, more = {}) { const p = new Play(seed).alone(); p.run(2); const x = rocks(p).sort((a, b) => apart2(a.at, p.w.lands[L].survey.places.home) - apart2(b.at, p.w.lands[L].survey.places.home))[0]; p.set(p.a, { belt: ['pickaxe'], ...more }); p.put(move(p.a, x.at - 1)).run(1); return { p, x: () => p.w.things[x.id], id: x.id }; }

/* ---- where they stand ---- */
const lie = (seed) => {
  const p = new Play(seed).alone(); p.run(2); const s = p.w.lands[L].survey; const { home, camp } = s.places; const l = rocks(p); if (l.length < 1 || l.length > ROCKS.many) return { bad: `${l.length} rocks` };
  const side = sideOf(p.w, L, home); const own = l.filter((x) => sideOf(p.w, L, x.at) === side); if (!own.length) return { bad: 'none on the bank of home' }; const trees = new Set(s.trees.map((t) => t[1])); const kept = [...G.offers.wolves.keeps(p.w, L), ...Object.values(p.w.things).filter((x) => x.kind.startsWith('family/') && x.n.b !== undefined).flatMap((x) => [x.n.a, x.n.b, x.n.c])]; if (kept.length < 3) return { bad: 'nothing to keep off' };
  for (const x of l) {
    if (openAt(p.w, L, x.at)) return { bad: 'people walk through it' }; if (G.offers.boar.minds(p.w, L, x.at)) return { bad: 'on the ground of the boar' }; if (trees.has(x.at)) return { bad: 'in a tree' }; if (kept.some((c) => apart2(c, x.at) <= 4)) return { bad: 'where somebody camps, or where a light goes against the wolves' };
    for (const d of [1, -1, WIDE, -WIDE, WIDE + 1, WIDE - 1, 1 - WIDE, -WIDE - 1]) if (!openAt(p.w, L, x.at + d)) return { bad: `it closes a way at ${x.at + d}` };
    for (const y of thingsOf(p.w, L)) if (y !== x && y.kind !== 'deer/deer' && y.kind !== 'hands/heap' && apart2(y.at, x.at) <= 4) return { bad: `${y.kind} is ${cells(apart2(y.at, x.at)).toFixed(1)} cells off` };
    for (const y of l) if (y !== x && apart2(x.at, y.at) < ROCKS.apart ** 2) return { bad: 'two rocks side by side' };
  }
  for (const x of own) if (!reach(p.w, L, home, x.at) || !G.offers.river.dry(p.w, L, home, G.stand(p.w, L, x.at))) return { bad: 'no feet get to it' };
  const far = own.map((x) => Math.min(...[home, camp].filter((c) => c !== undefined).map((c) => apart2(c, x.at)))); if (Math.min(...far) < ROCKS.far ** 2 && own.length > 1) return { bad: `${cells(Math.min(...far)).toFixed(1)} cells from where somebody begins` };
  return { n: l.length, own: own.length, far: cells(Math.min(...own.map((x) => apart2(x.at, home)))) };
};
const lies = (l) => `The nearest is ${middle(l.map((x) => x.far ?? 0)).toFixed(0)} cells from home in the middle, ${Math.min(...l.map((x) => x.far ?? 99)).toFixed(0)} to ${Math.max(...l.map((x) => x.far ?? 0)).toFixed(0)}; two on the home bank in ${l.filter((x) => x.own > 1).length}, three rocks in ${l.filter((x) => x.n === 3).length}.`;

/* ---- one load at a time ---- */
const breaks = (seed) => {
  const { p, x } = atRock(seed); const me = () => p.p(p.a); if (!p.offer('iron/break')) return { bad: `not offered: ${JSON.stringify(p.offers().find((o) => o.act.kind === 'iron/break')?.whyNot)}` }; const t = p.w.t; p.press('iron/break');
  if (me().load.iron !== 1 || x().n.left !== ROCKS.loads - 1) return { bad: `${me().load.iron} iron, ${x().n.left} left` }; if (p.w.t - t !== ROCKS.need && p.w.t - t !== ROCKS.need + 1) return { bad: `${p.w.t - t} ticks` }; if (me().kit?.pickaxe?.left !== 7) return { bad: 'the pickaxe is as new' }; if (Object.keys(me().today).length) return { bad: 'it is practice at something' };
  const why = () => p.offers().find((o) => o.act.kind === 'iron/break')?.whyNot?.key; if (why() !== 'hands/full') return { bad: `with one piece in the arms: ${why()}` }; p.set(p.a, { load: {}, belt: undefined, hand: null }); if (why() !== 'hands/needs-pickaxe') return { bad: `without a pickaxe: ${why()}` };
  p.set(p.a, { back: 'pack', belt: ['pickaxe'], kit: undefined }); for (let i = 0; i < 4; i++) if (!p.press('iron/break')) return { bad: `a backpack holds ${i}` }; if (p.offer('iron/break')) return { bad: 'more than four in a backpack' }; if (p.bag.refused.length) return { bad: p.bag.refused[0].why }; return {};
};
/** With a cart on the way back it is one walk. */
const byCart = (seed) => {
  const { p, x } = atRock(seed); const at = x().at + 1; const id = `x${p.w.next}`; p.put(['homes', { do: 'thing', kind: 'hands/cart', land: L, at, more: { town: p.p(p.a).town, room: G.ROOM.cart, pull: 1, puller: null, holds: {} } }]); p.put(move(p.a, at)).run(1); if (!p.press('hands/hitch')) return { bad: 'nobody can pull the cart there' };
  for (let i = 0; i < ROCKS.loads; i++) if (!p.press('iron/break')) return { bad: `load ${i + 1}: ${JSON.stringify(p.offers().find((o) => o.act.kind === 'iron/break')?.whyNot)}` }; if (p.w.things[id].holds.iron !== ROCKS.loads) return { bad: `${p.w.things[id].holds.iron} in the cart` }; if (openAt(p.w, L, x().at) < 1) return { bad: 'still shut' }; return {};
};
const crowd = (seed) => {
  const { p, x, id } = atRock(seed); const far = x().at + 6; for (const n of ['B', 'C']) p.put(['family', { do: 'join', name: n, born: -400, look: 1, trait: 'hardy', land: L, at: far, town: p.p(p.a).town }]); const [b, c] = G.peopleOf(p.w).slice(-2);
  const at = (q) => Object.assign(q, { belt: ['pickaxe'], plan: { from: 'work', why: { key: 'iron/break' }, steps: [{ do: 'act', act: { kind: 'iron/break', on: id, need: ROCKS.need, own: 1 } }], gone: 0, start: G.placeOf(p.w, q) } }); at(b); if (!p.offer('iron/break')) return { bad: 'one is there, and a second may not' }; at(c); return p.offers().find((o) => o.act.kind === 'iron/break')?.whyNot?.key === 'iron/crowded' ? {} : { bad: 'a third may' };
};

/* ---- gone, and back ---- */
const again = (seed, built) => {
  const { p, x } = atRock(seed); const from = x().at; p.set(p.a, { kit: { pickaxe: { level: 7, left: 99 } } }); for (let i = 0; i < ROCKS.loads; i++) { p.set(p.a, { load: {} }); if (!p.press('iron/break')) return { bad: 'it stopped' }; }
  const t = p.w.t; if (x().n.left || !openAt(p.w, L, from) || x().shut?.length) return { bad: 'it stands there still' }; if (p.offers().some((o) => o.act.kind === 'iron/break')) return { bad: 'there is something left to break' }; if (built) p.put(['homes', { do: 'thing', kind: 'homes/barrel', land: L, at: from, more: { town: null, room: 40, holds: {} } }]);
  p.be(p.b).put(move(p.a, p.w.lands[L].survey.places.home)); p.away(8 * 24 - 12); if (x().n.left) return { bad: 'back before the day' }; p.away(14); if (x().n.left !== ROCKS.loads) return { bad: `${x().n.left} loads after ${((p.w.t - t) / DAY).toFixed(1)} days` };
  if (openAt(p.w, L, x().at)) return { bad: 'back, and people walk through it' }; if (built ? x().at === from || apart2(x().at, from) > 400 : x().at !== from) return { bad: `it came back ${cells(apart2(x().at, from)).toFixed(1)} cells off` }; if (!p.w.log && p.bag.refused.length) return { bad: p.bag.refused[0].why }; return { off: cells(apart2(x().at, from)) };
};

/* ---- by themselves ---- */
/** A town of eight that keeps some iron: how much of it is there after three days, and who went. */
const fetched = (seed, cart, near = true) => {
  const p = new Settled(seed).met(); const S = p.store(); for (let i = 0; i < 6; i++) p.put(['family', { do: 'join', name: `N${i}`, born: -400, look: i, trait: 'hardy', land: L, at: p.at(p.a), town: T }]); S.holds = { food: 200, wood: 60, withies: 40, stone: 20 };
  if (cart) { const at = spotBy(p, 'barrel'); p.put(['homes', { do: 'thing', kind: 'hands/cart', land: L, at, more: { town: T, room: G.ROOM.cart, pull: 1, puller: null, holds: {} } }]); }
  p.watch(near).run(2); p.give('work/keep', { town: T, what: 'iron', n: 6 }).run(1); let most = 0; let pulled = 0; let days = 0; const t = p.w.t; for (let i = 0; i < 3 * 720 && !days; i++) { p.run(20); const out = G.peopleOf(p.w).filter((q) => q.plan?.steps.some((s) => s.do === 'act' && s.act.kind === 'iron/break')); most = Math.max(most, out.length); if (out.some((q) => q.pulls)) pulled = 1; if (G.isDark(p.w.t) && out.some((q) => q.plan.steps[0].do === 'act' && q.plan.steps[0].act.kind === 'iron/break') && G.hourOf(p.w.t) > 20) return { bad: 'by night' }; if ((S.holds.iron ?? 0) >= 6) days = (p.w.t - t) / DAY; }
  if (p.sums().includes('iron')) return { bad: 'iron is lost' }; if (p.bag.refused.length) return { bad: p.bag.refused[0].why }; if (most > 2) return { bad: `${most} at it at once` }; if (!days) return { bad: `${S.holds.iron ?? 0} iron in three days` }; if (cart && !pulled) return { days, none: 1 }; return { days };
};
const took = (l) => `${middle(l.map((x) => x.days ?? 9)).toFixed(1)} days in the middle, ${Math.max(...l.map((x) => x.days ?? 0)).toFixed(1)} at most${l.some((x) => x.none) ? `; the cart stayed at home in ${l.filter((x) => x.none).length}` : ''}`;

/** What thirty people bring home from all the rocks in thirty days when the town keeps as much as it can: worth the walk, and never the whole of what a town lives on. */
const thirty = (seed) => {
  const p = new Settled(seed).met(); const S = p.store(); for (let i = 0; i < 28; i++) p.put(['family', { do: 'join', name: `N${i}`, born: -400, look: i, trait: 'hardy', land: L, at: p.at(p.a), town: T }]); S.holds = { food: 300, wood: 60, withies: 40, stone: 40 };
  p.give('work/keep', { town: T, what: 'iron', n: 400 }).give('world/be', null).watch(false).run(1); for (let d = 0; d < 30; d++) { p.run(DAY); if (G.peopleOf(p.w).some((q) => q.hunger > 1)) return { bad: `somebody is hungry on day ${d}` }; } const n = p.bag.flow.iron ?? 0; return n < 24 || n > 24 * 4 ? { n, bad: `${n} iron in thirty days` } : { n };
};

await rows(import.meta.url, [
  ['thirty people and all the rocks for thirty days', 10, thirty, (l) => `${middle(l.map((x) => x.n ?? 0))} iron in the middle, ${Math.min(...l.map((x) => x.n ?? 0))} to ${Math.max(...l.map((x) => x.n ?? 0))}`],
  ['six iron for the store, by hand', 10, (s) => fetched(s, false), took], ['six iron for the store, with a cart', 10, (s) => fetched(s, true), took], ['six iron for the store, far', 10, (s) => fetched(s, false, false), took],
  ['where the rocks stand', 200, lie, lies], ['a load', 20, breaks], ['a whole rock into a cart', 20, byCart], ['two at one rock', 10, crowd],
  ['a rock is gone, and back after eight days', 10, (s) => again(s, false)], ['something was built where it stood', 10, (s) => again(s, true), (l) => `${Math.max(...l.map((x) => x.off ?? 0)).toFixed(1)} cells off at most`],
]);

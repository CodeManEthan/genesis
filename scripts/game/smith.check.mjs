// Toolmaking, the blacksmith, the forge, and the numbers for tools. `node scripts/game/smith.check.mjs [part of a row's name]`, after a build.
import { DAY, G, HOUR, L, Play, WIDE, middle, rows } from './play.mjs';
import { Settled, T, spotBy } from './settled.mjs';
import { firstAxe } from './first-iron.mjs';
import { NAMED, everything, inside, opened } from './old-towns.mjs';
import { partial, stock, strayed, tangled, unmet } from './lib.mjs';
import { readFileSync } from 'node:fs';

const { MAKES, KEPT, FORGING } = G.iron; const { LEVELS } = G.tools; const { thingsOf, peopleOf } = G;
const move = (id, at) => ['life', { do: 'move', who: id, land: L, at }];
const join = (p, n) => { const old = new Set(Object.keys(p.w.people)); for (let i = 0; i < n; i++) p.put(['family', { do: 'join', name: `N${i}`, born: -400, look: i, trait: 'hardy', land: L, at: p.at(p.a), town: T }]); return Object.keys(p.w.people).filter((i) => !old.has(i)); };
/** Points at toolmaking: 48 is level 5, 480 level 10. */
const POINTS = { 5: 48, 6: 100, 7: 170, 8: 260, 9: 365, 10: 480 };
const smith = (level) => ({ aim: 'smith', practice: { smith: POINTS[level] } });
/** A forge that stands two cells or more from the store. */
const forge = (p, holds = {}, near) => { const at = spotBy(p, 'forge', near); if (at === null) throw new Error('no room for a forge'); const id = `x${p.w.next}`; p.put(['homes', { do: 'thing', kind: 'homes/forge', land: L, at, more: { town: T, room: 12, holds: { ...holds } } }]); return id; };
const settled = (seed, holds, room = 400) => { const p = new Settled(seed).met(); const S = p.store(); S.room = room; S.holds = { ...holds }; delete S.tools; return p; };
/** What was laid there by hand counts from here on. */
const counted = (p) => { p.bag.flow = {}; for (const g of [...Object.values(p.w.things).map((x) => x.holds), ...peopleOf(p.w).map((q) => q.load)]) for (const k in g ?? {}) p.bag.flow[k] = (p.bag.flow[k] ?? 0) + g[k]; };
const why = (p, kind) => p.offers().find((o) => o.act.kind === kind)?.whyNot?.key;

/* ---- learning ---- */
/** Somebody set to it on the first day, in a camp of four with a wooden store: when they are at level 5, what lies in the store, and what they took out of it. */
const learns = (seed, near) => {
  const p = settled(seed, { food: 24, wood: 10, withies: 8, stone: 8 }); join(p, 2); const S = p.store(); p.watch(near).run(1); const who = p.a; p.give('world/be', null).run(1); p.give('jobs/aim', { who, job: 'smith' }, 'u0').run(1); if (p.p(who).aim !== 'smith') return { bad: 'nobody can be set to it' };
  const from = p.w.t; let day = 0; let made = 0; let most = 0; let took = null; let old = 0; let two = 0; const stop = G.listen?.((w, q, r) => { if (w === p.w && q.id === who && r?.why.key === 'work/tool' && r.steps.some((s) => s.do === 'take')) took = 'something out of a store for it'; });
  for (let h = 0; h < 8 * 24; h++) { p.run(HOUR); const q = p.p(who); const n = (q.today.smith ?? 0) / G.WORTH.tool; if (n > old) made += n - old; old = n; two = Math.max(two, n); most = Math.max(most, (S.tools ?? []).length); if (!day && G.offers.jobs.is(p.w, who, 'smith')) day = Math.ceil((p.w.t - from) / DAY); if (q.hunger > 1) return { bad: 'they go hungry' }; }
  stop?.(); if (took) return { bad: took }; if (two > 2) return { bad: `${two} in one day` }; if (most > 8) return { bad: `${most} tools in the store` }; if (!day || day < 4 || day > 6) return { bad: `level 5 on day ${day}, with ${made} made, ${p.p(who).practice.smith} points; ${JSON.stringify(S.tools)}` }; return { day, made };
};
const learned = (l) => `level 5 on day ${middle(l.map((x) => x.day ?? 9))} in the middle, ${Math.min(...l.map((x) => x.day ?? 9))} to ${Math.max(...l.map((x) => x.day ?? 0))}`;
/** Eight tools in one day, by whoever is played, are worth what two are. And nothing but a finished tool teaches it. */
const eight = (seed) => {
  const p = settled(seed, { food: 60 }); p.alone(); p.to(7); const at = p.at(p.a); let n = 0; for (const what of ['axe', 'spear', 'pickaxe', 'mallet', 'axe', 'spear', 'pickaxe', 'mallet']) { p.set(p.a, { belt: [], hand: null, kit: {}, load: { withies: 1, stone: 1 }, hunger: 0, ate: 1e6, health: 10, worn: false }); if (!p.press(`hands/${what}`)) return { bad: `no ${what}: ${why(p, `hands/${what}`)}` }; n++; }
  if (p.p(p.a).today.smith !== n * G.WORTH.tool) return { bad: `${p.p(p.a).today.smith} ticks for ${n} tools` }; p.run(DAY); const k = p.p(p.a).practice.smith; if (k !== 12) return { bad: `${k} points` }; for (const g of ['hands/break', 'hands/stone']) if (p.press(g) && p.p(p.a).today.smith) return { bad: `${g} teaches toolmaking` }; void at; return {};
};
const speed = () => { const days = (n) => { let sum = 0; for (let d = 1; d < 400; d++) { sum += G.gained(2 * G.WORTH.tool, 0, n); if (sum >= 48) return d; } return 0; }; const [a, b] = [days(100), days(200)]; if (a !== 4 || b !== 2) return { bad: `${a} days, and ${b} at twice the speed` }; let sum = 48; let d = 0; while (sum < 480) { sum += G.gained(G.WORTH.iron, 0); d++; } return d >= 35 && d <= 45 ? { d } : { bad: `a master after ${d} days` }; };

/* ---- at the forge ---- */
const works = (seed) => {
  const p = settled(seed, { food: 60 }); p.alone(); p.to(8); const f = forge(p); const F = () => p.w.things[f]; const me = () => p.p(p.a); p.put(move(p.a, G.stand(p.w, L, F().at))).run(1); if (!p.offers().some((o) => o.act.kind === 'iron/axe')) return { bad: 'nothing is offered at a forge' };
  if (KEPT.some((k) => why(p, `iron/${k}`) !== 'jobs/only-smith')) return { bad: `anybody: ${why(p, 'iron/axe')}` }; p.set(p.a, { aim: 'smith', practice: { smith: 47 } }); if (why(p, 'iron/axe') !== 'jobs/level-smith') return { bad: `at 4: ${why(p, 'iron/axe')}` }; p.set(p.a, { aim: 'builder', practice: { smith: 48, builder: 480 } }); if (why(p, 'iron/axe') !== 'jobs/only-smith') return { bad: 'a builder at level 5 in it works at it' };
  for (const [level, points] of Object.entries(POINTS)) for (const what of KEPT) {
    const { cost } = MAKES[what]; if (G.hourOf(p.w.t) > 13) p.to(8); p.set(p.a, { aim: 'smith', practice: { smith: points }, load: {}, belt: [], hand: null, kit: {}, health: 10, hunger: 0, ate: 1e6, worn: false }); F().holds = {}; delete F().tools; if (why(p, `iron/${what}`) !== 'iron/needs') return { bad: `with nothing in it: ${why(p, `iron/${what}`)}` };
    for (let i = 0; i < 3; i++) { const g = i < 2 ? 'iron' : 'wood'; if (g === 'iron' && (F().holds.iron ?? 0) >= cost.iron) continue; p.set(p.a, { load: { [g]: g === 'iron' ? 1 : 2 } }); if (!p.press('hands/put', (o) => o.act.on === f && o.give.d.what === g)) return { bad: `${g} does not go in` }; }
    const o = p.offer(`iron/${what}`); if (!o || JSON.stringify(o.cost) !== JSON.stringify(cost)) return { bad: `${what}: ${why(p, `iron/${what}`)}, ${JSON.stringify([F().holds, o?.cost])}` }; const t = p.w.t; const before = me().today.smith ?? 0; const sum = JSON.stringify(F().holds); p.send(o).run(600); if (JSON.stringify(F().holds) !== sum) return { bad: 'it is paid before it is done' }; for (let i = 0; i < 4000 && me().plan; i++) p.run(1);
    const k = me().kit?.[what] ?? null; const rank = Number(level) - 3; if (!G.has(me(), what) || k?.level !== rank || k.left !== LEVELS[what][rank].uses) return { bad: `${what} at ${level}: ${JSON.stringify(k)}` }; if ((F().holds.iron ?? 0) + (F().holds.wood ?? 0)) return { bad: `left in it: ${JSON.stringify(F().holds)}` }; const ticks = p.w.t - t; if (ticks > FORGING + 5 || ticks < FORGING / 1.45) return { bad: `${ticks} ticks` }; if ((me().today.smith ?? 0) - before !== G.WORTH.iron) return { bad: `${(me().today.smith ?? 0) - before} ticks of practice` };
  }
  /* one more of a kind they have: the better one is theirs */ F().holds = { iron: 4, wood: 4 }; p.to(8); p.set(p.a, { ...smith(8), belt: ['axe'], hand: null, kit: { axe: { level: 1, left: 3 } } }); p.press('iron/axe'); if (me().kit.axe.level !== 5 || F().tools?.[0]?.level !== 1) return { bad: `a stone axe on the belt: ${JSON.stringify([me().kit, F().tools])}` }; p.set(p.a, smith(5)); p.press('iron/axe'); if (me().kit.axe.level !== 5 || F().tools?.length !== 2 || F().tools[1].level !== 2) return { bad: `a worse one: ${JSON.stringify([me().kit, F().tools])}` };
  if (p.bag.refused.length) return { bad: p.bag.refused[0].why }; return {};
};
/** Nothing of iron is made anywhere else; two do not work at one forge; what lies in it can be taken out, and lies there when it is taken away. */
const alone = (seed) => {
  const p = settled(seed, { food: 60, iron: 4, wood: 8 }); const [c] = join(p, 1); p.alone(); p.to(8); p.set(p.a, { ...smith(10), load: { iron: 1, wood: 1 } }); p.put(move(p.a, p.store().at)).run(1); if (p.offers().some((o) => KEPT.some((k) => o.act.kind === `iron/${k}`))) return { bad: 'iron is worked beside the store' };
  p.press('hands/fire'); if (p.offers().some((o) => KEPT.some((k) => o.act.kind === `iron/${k}`))) return { bad: 'iron is worked at a campfire' }; p.set(p.a, { load: {} }); const f = forge(p, { iron: 4, wood: 4 }); const F = p.w.things[f]; const at = G.stand(p.w, L, F.at); p.put(move(p.a, at), move(c, at));
  const q = p.p(c); Object.assign(q, { ...smith(5), plan: { from: 'work', why: { key: 'work/tool', with: { what: 'axe' } }, steps: [{ do: 'act', act: G.offers.iron.makes(F, 'axe') }], gone: 0, start: at } }); if (why(p, 'iron/spear') !== 'iron/busy') return { bad: `somebody is at it: ${why(p, 'iron/spear')}` };
  q.plan = null; q.mask = 0; p.send(p.offer('iron/spear')).run(5); q.plan = { from: 'work', why: { key: 'work/tool', with: { what: 'axe' } }, steps: [{ do: 'act', act: G.offers.iron.makes(F, 'axe') }], gone: 0, start: at }; p.run(2); if (q.plan?.steps[0]?.act?.kind === 'iron/axe' || !p.me.plan) return { bad: 'two at one forge' }; p.give('world/stop', 0).run(1);
  if (!p.press('hands/lift', (o) => o.act.on === f && o.give.d.what === 'iron') || !p.me.load.iron) return { bad: 'iron cannot be taken out again' }; F.tools = [{ what: 'axe', level: 4, left: 5 }]; p.press('homes/take-away', (o) => o.act.on === f); const lie = thingsOf(p.w, L, 'hands/heap').filter((x) => G.apart2(x.at, F.at) <= 2); const n = (g) => lie.reduce((k, x) => k + (x.holds[g] ?? 0), 0); if (p.w.things[f]) return { bad: 'it cannot be taken away' };
  if (n('iron') !== 3 || n('wood') !== 4 || n('stone') !== 6 || !thingsOf(p.w, L, 'hands/lying').some((x) => x.n.what === 'axe' && (x.tools?.[0] ?? x.n).level === 4)) return { bad: `on the ground: ${JSON.stringify(lie.map((x) => x.holds))}` }; return p.bag.refused.length ? { bad: p.bag.refused[0].why } : {};
};
/** Iron does not take the room wood needs, and the other way round. */
const roomy = (seed) => { const p = settled(seed, { food: 60 }); p.alone(); p.to(8); const f = forge(p); const F = p.w.things[f]; p.put(move(p.a, G.stand(p.w, L, F.at))); const put = (g) => { for (let i = 0; i < 20; i++) { p.set(p.a, { load: { [g]: 1 } }); if (!p.press('hands/put', (o) => o.act.on === f)) return; } }; put('iron'); if (F.holds.iron !== 5) return { bad: `${F.holds.iron} iron` }; put('wood'); if (F.holds.wood !== 2) return { bad: `${F.holds.wood} wood` }; F.holds = {}; put('wood'); put('iron'); if (F.holds.wood !== 8 || F.holds.iron !== 2) return { bad: JSON.stringify(F.holds) }; for (const g of ['stone', 'food', 'withies', 'water']) { p.set(p.a, { load: { [g]: 1 } }); if (p.offer('hands/put', (o) => o.act.on === f)) return { bad: `${g} goes into a forge` }; } return {}; };
/** Marked by the button, built by whoever is there with twelve stones, bare hands or a hammer. */
const builds = (seed) => {
  const p = settled(seed, { food: 60 }); p.alone(); p.to(7); const at = spotBy(p, 'forge'); p.put(move(p.a, G.stand(p.w, L, at))).run(1); const o = p.offer('homes/mark', (x) => x.give.d.what === 'forge'); if (!o || o.cost.stone !== 12) return { bad: 'not on the Make page' }; p.give('homes/mark', { what: 'forge', at }).run(1); for (let i = 0; i < 200 && p.me.plan; i++) p.run(1); const x = thingsOf(p.w, L, 'homes/site').find((y) => y.n.what === 'forge'); if (!x) return { bad: 'nothing is marked' }; x.holds = { stone: 12 };
  p.press('homes/build'); for (let i = 0; i < 40 && p.w.things[x.id]; i++) { if (G.hourOf(p.w.t) > 15) p.to(7); p.set(p.a, { health: 10, hunger: 0, ate: 1e6, worn: false }); p.press('homes/build'); } const f = thingsOf(p.w, L, 'homes/forge')[0]; if (!f || f.town !== T || f.room !== 12) return { bad: `it is not built: ${JSON.stringify(p.w.things[x.id]?.n)}` }; return p.sums().includes('stone') && p.bag.refused.length ? { bad: p.bag.refused[0].why } : {};
};

/* ---- by themselves ---- */
/** A town of eight with a blacksmith, a forge, and `iron` pieces in the store. */
const town = (seed, { iron = 12, level = 5, near = true, holds = {} } = {}) => { const p = settled(seed, { food: 60, wood: 30, withies: 10, stone: 10, iron, ...holds }); join(p, 6); const f = forge(p); p.set(p.b, smith(level)); p.give('world/be', null).watch(near).run(1); counted(p); return { p, f, S: p.store(), who: p.b }; };
const text = (p, id) => { const q = p.p(id); return G.offers.iron.idle(p.w, q, false); };
const forges = (seed, near) => {
  const { p, S, who, f } = town(seed, { near }); let done = 0; const seen = new Set(); let most = 0;
  for (let h = 0; h < 8 * 24 && !done; h++) { p.run(HOUR); for (const m of S.tools ?? []) if (m.level > 1) seen.add(m.what); const at = peopleOf(p.w).filter((q) => q.plan?.steps[0]?.act?.kind?.startsWith('iron/') && q.plan.steps[0].act.kind !== 'iron/break'); most = Math.max(most, at.length); if (at.some((q) => q.id !== who)) return { bad: `somebody else is at the forge` }; if (seen.size === 5) done = (p.w.t / DAY) | 0; }
  if (p.sums().includes('iron')) return { bad: `iron is lost` }; if (p.bag.refused.length) return { bad: p.bag.refused[0].why }; if (!done) return { bad: `made in eight days: ${[...seen]}; ${JSON.stringify([S.holds, p.w.things[f].holds, S.tools, text(p, who)])}` }; return { done };
};
/** Does somebody stand about: nothing to do, or by the fire with nothing else to do? */
const STANDS = new Set(['hands/by-fire', 'hands/idle']); const stands = (q) => !q.plan || STANDS.has(q.plan.why.key);
/** No iron anywhere: nobody goes hungry for it, the blacksmith stands about no more than the others do, and the card says why. */
const none = (seed) => {
  const { p, who } = town(seed, { iron: 0 }); p.run(HOUR); for (const x of thingsOf(p.w, L, 'iron/rock')) p.put(['iron', { do: 'set', id: x.id, set: { n: { left: 0, back: 1e9 }, shut: [] } }]); let still = 0; let others = 0; let day = 0; const said = new Set();
  for (let h = 0; h < 240; h++) { p.run(HOUR); for (const q of peopleOf(p.w)) if (q.hunger > 1) return { bad: `somebody is hungry on day ${(h / 24) | 0}` }; const hour = G.hourOf(p.w.t); if (hour < 9 || hour > 16) continue; day++; const q = p.p(who); if (stands(q)) still++; const l = peopleOf(p.w).filter((x) => x.id !== who); others += l.filter(stands).length / l.length; said.add(text(p, who)); }
  if (!said.has('iron') || said.size !== 1) return { bad: `the card says ${[...said]}` }; return still > others + day / 5 ? { bad: `stands about in ${still} of ${day} hours, the others in ${others.toFixed(0)}` } : { still: still / day, others: others / day };
};
/** A store of the usual size that is nearly full, as they are: whenever there is something to make and all it takes, the blacksmith is at it or at something else that is needed, or the card says why. */
const crammed = (near) => (seed) => {
  const p = new Settled(seed).met(); const S = p.store(); S.holds = { food: 40, wood: 17, stone: 10, withies: 8, iron: 6 }; delete S.tools; join(p, 8); forge(p); p.set(p.b, smith(5)); p.give('world/be', null).watch(near).run(1); let idle = 0; let made = 0;
  for (let h = 0; h < 6 * 24; h++) { p.run(HOUR); const hour = G.hourOf(p.w.t); if (hour < 8 || hour > 13) continue; const q = p.p(p.b); if (stands(q) && !text(p, p.b) && G.feeds(S.holds) > 14) idle++; made = Math.max(made, thingsOf(p.w, L, 'life/store').reduce((n, x) => n + (x.tools ?? []).filter((m) => m.level > 1).length, 0)); }
  return idle > 3 ? { bad: `stands about for ${idle} hours and nobody knows why` } : !made ? { bad: 'no tool of iron in six days' } : { idle, made };
};
/** Two forges, and what the next tool takes lies in the one farther off: it is made there. */
const twoForges = (seed) => {
  const p = settled(seed, { food: 60, wood: 12 }); join(p, 4); const S = p.store(); S.tools = KEPT.filter((x) => x !== 'axe').map((what) => ({ what, level: 2, left: 20 })); forge(p); const f = forge(p, { iron: 2, wood: 2 }); p.set(p.b, smith(5)); for (const x of thingsOf(p.w, L, 'iron/rock')) p.put(['iron', { do: 'set', id: x.id, set: { n: { left: 0, back: 1e9 }, shut: [] } }]);
  p.give('world/be', null).watch(seed % 2 > 0).run(1); for (let h = 0; h < 72; h++) { p.run(HOUR); if (S.tools.some((m) => m.what === 'axe' && m.level > 1) || peopleOf(p.w).some((q) => q.kit?.axe?.level > 1)) /* it lies there, or somebody has it with them already */ return p.w.things[f].holds?.iron ? { bad: 'not from what lay in it' } : {}; } return { bad: `no axe in three days: ${JSON.stringify([p.w.things[f].holds, text(p, p.b)])}` };
};
/** The only forge is over the river: for the town by itself there is none, and nobody brings iron for it. */
const beyond = (seed) => {
  const p = settled(seed, { food: 60, wood: 12 }); join(p, 4); const S = p.store(); const g = G.gridOf(p.w, L).ground; const side = G.sideOf(p.w, L, S.at); const at = [...g].map((_, c) => c).find((c) => G.openAt(p.w, L, c) && G.sideOf(p.w, L, c) !== side && G.openAt(p.w, L, c + 1) && G.openAt(p.w, L, c + WIDE)); if (at === undefined) return { none: 1 };
  p.put(['homes', { do: 'thing', kind: 'homes/forge', land: L, at, more: { town: T, room: 12, holds: {} } }]); p.set(p.b, smith(5)); p.give('world/be', null).watch(false).run(1); if (text(p, p.b) !== 'forge') return { bad: `the card says ${text(p, p.b)}` }; p.run(4 * DAY); return S.holds.iron ? { bad: `${S.holds.iron} iron was brought for nothing` } : {};
};
/** The reasons on the card, the first that fits. */
const reasons = (seed) => {
  const p = settled(seed, { food: 60, wood: 30, iron: 8 }); p.set(p.b, { aim: 'smith', practice: { smith: 20 } }); const S = p.store(); const say = (food = false) => G.offers.iron.idle(p.w, p.p(p.b), food); if (say(true) !== 'food') return { bad: 'food first' }; if (say() !== 'enough') return { bad: `learning: ${say()}` }; p.set(p.b, smith(5)); if (say() !== 'forge') return { bad: `no forge: ${say()}` }; const f = forge(p); if (say() !== null) return { bad: `all is there: ${say()}` };
  S.holds.iron = 1; if (say() !== 'iron') return { bad: `no iron: ${say()}` }; S.holds.iron = 8; S.holds.wood = 5; if (say() !== 'wood') return { bad: `no wood: ${say()}` }; p.w.things[f].holds = { wood: 2 }; if (say() !== null) return { bad: `wood in the forge: ${say()}` }; S.tools = KEPT.map((what) => ({ what, level: 2, left: 5 })); if (say() !== 'enough') return { bad: `one of each: ${say()}` }; S.tools = KEPT.map((what) => ({ what, level: 1, left: 5 })); return say() === null ? {} : { bad: 'tools of stone count' };
};
/** What the panel sends, and what a town keeps while nothing is sent. */
const numbers = (seed) => {
  const p = settled(seed, { food: 60, wood: 30, iron: 8 }); const ns = () => G.offers.iron.linesOf(p.w, T).map((l) => l.n).join(); if (ns() !== '0,0,0,0,0') return { bad: `nobody set: ${ns()}` }; p.set(p.b, { aim: 'smith', practice: { smith: 0 } }); if (ns() !== '2,2,2,2,0') return { bad: `learning: ${ns()}` }; p.store().n.basket = 1; if (ns() !== '1,1,1,1,0') return { bad: `baskets: ${ns()}` }; p.store().n.basket = 0; p.set(p.b, smith(5)); if (ns() !== '0,0,0,0,0') return { bad: `no forge: ${ns()}` }; forge(p); if (ns() !== '1,1,1,1,1') return { bad: `a forge: ${ns()}` };
  p.give('iron/keep', { town: T, what: 'axe', n: 3 }).run(1); if (ns() !== '3,1,1,1,1') return { bad: `three axes: ${ns()}` }; for (const d of [null, 7, {}, { town: T }, { town: T, what: 'axe', n: 21 }, { town: T, what: 'axe', n: -1 }, { town: T, what: 'axe', n: 1.5 }, { town: T, what: 'bow', n: 1 }, { town: T, what: 'constructor', n: 1 }, { town: 'constructor', what: 'axe', n: 1 }, { town: T, what: 'wood', n: 1 }]) { p.give('iron/keep', d).run(1); if (ns() !== '3,1,1,1,1') return { bad: `nonsense: ${JSON.stringify(d)}` }; } p.give('iron/keep', { town: T, what: 'axe', n: 5 }, 'u0').run(1); if (ns() !== '3,1,1,1,1') return { bad: 'somebody else changed it' };
  p.store().tools = [{ what: 'axe', level: 1, left: 3 }, { what: 'axe', level: 3, left: 3 }]; const a = G.offers.iron.linesOf(p.w, T)[0]; if (a.has !== 1 || a.stone !== 1) return { bad: JSON.stringify(a) }; const o = G.offers.iron.short(p.w, T, true).map((l) => l.what).join(); return o === 'axe,pickaxe,mallet,spear,rod' ? {} : { bad: `the order: ${o}` };
};
/** Whoever sets out to a piece of work takes the better tool that lies in the store, and leaves theirs. */
const swaps = (seed) => {
  const p = settled(seed, { food: 200, stone: 20, withies: 20 }); join(p, 4); const S = p.store(); S.tools = [{ what: 'axe', level: 2, left: 40 }]; for (const q of peopleOf(p.w)) Object.assign(q, { belt: ['axe'], kit: { axe: { level: 1, left: 9 } }, aim: null }); p.give('world/be', null).watch(true).run(1); p.give('work/keep', { town: T, what: 'wood', n: 30 }).run(1);
  for (let h = 0; h < 48; h++) { p.run(HOUR); if (peopleOf(p.w).some((q) => q.kit?.axe?.level === 2)) { const l = (S.tools ?? []).filter((m) => m.what === 'axe'); return l.length === 1 && l[0].level === 1 ? { h } : { bad: `theirs is not there: ${JSON.stringify(S.tools)}` }; } } return { bad: 'nobody takes it in two days' };
};
/** Whoever is played takes it by the button: theirs stays there. */
const byHand = (seed) => { const p = settled(seed, { food: 60 }); p.alone(); const S = p.store(); S.tools = [{ what: 'axe', level: 4, left: 50 }]; p.put(move(p.a, S.at)); p.set(p.a, { hand: 'axe', belt: [], kit: { axe: { level: 1, left: 3 } } }); const o = p.offer('hands/tool-take'); if (!o || o.say.key !== 'hands/tool-swap') return { bad: 'it is not offered' }; p.press(o); const k = p.me.kit?.axe; if (k?.level !== 4 || k.left !== 50 || p.me.hand !== 'axe' || S.tools?.length !== 1 || S.tools[0].left !== 3) return { bad: JSON.stringify([p.me.hand, p.me.belt, k, S.tools]) }; return p.offer('hands/tool-take') ? { bad: 'a worse one is offered as better' } : {}; };
/** In a town of thirty the blacksmith gets their work, and somebody with a pickaxe goes for iron, also after others have found nothing to do. */
const thirty = (seed) => {
  const p = settled(seed, { food: 400, wood: 60, withies: 40, stone: 40 }, 5000); const l = join(p, 28); forge(p); const who = l[20]; const pick = l[25]; p.set(who, smith(5)); p.set(pick, { belt: ['pickaxe'] }); for (const k of ['wood', 'withies', 'stone', 'food', 'hide']) p.give('work/keep', { town: T, what: k, n: 0 }); p.give('world/be', null).watch(false).run(1); let went = 0; let made = 0; let broke = 0;
  for (let h = 0; h < 6 * 24; h++) { p.run(HOUR); const q = p.p(who); if (/^work\/(tool|stoke)$/.test(q.plan?.why.key ?? '')) went++; made = Math.max(made, (q.today.smith ?? 0) / G.WORTH.iron); if (peopleOf(p.w).some((x) => x.plan?.why.key === 'work/iron')) broke++; } return !broke ? { bad: 'nobody goes for iron' } : !went || !made ? { bad: `the blacksmith: ${went} hours at it, ${made} made` } : { went, broke };
};
/** Nobody is a blacksmith whom the player has not made one, and none waits to be found. */
const never = (seed) => { const p = new Settled(seed).met(); join(p, 6); p.give('world/be', null).run(1); for (let d = 0; d < 6; d++) { p.run(DAY); for (const q of peopleOf(p.w)) if (q.aim === 'smith' || G.offers.jobs.jobOf(p.w, q.id) === 'smith') return { bad: `one on day ${d}` }; for (const x of thingsOf(p.w, L, 'family/loner')) if (JSON.stringify(x.n).includes('smith')) return { bad: 'one waits to be found' }; } return {}; };

/** Who was who in the town that was written down before there was iron: set to, points, tools with what is left of each, and the squad. */
const WERE = {
  Wren: 'null {} axe 4 null', Ash: 'null {}  null', Rowan: 'hunter {"hunter":60} bow null', Linnet: 'leader {"leader":110}  s76', Birch: 'builder {"builder":190} axe 7 null', Fern: 'null {}  null',
  Heath: 'null {"forager":30}  null', Hazel: 'null {}  null', Sorrel: 'null {}  s76', Tansy: 'fisher {"fisher":20}  null', Reed: 'null {}  s76', Moss: 'null {} axe 3, spear 2 null',
};
/** That town, opened: the same people, tools of stone, marks and goods, no toolmaking, no number for a tool, and the rocks laid away from all that stands. Then the same after a day. */
const older = () => {
  const { save, slot, copy } = JSON.parse(readFileSync(new URL('old/save-4.json', import.meta.url), 'utf8')); const slots = [null, null, null]; slots[slot] = copy; const o = G.open(JSON.stringify(save), slots, G.parts); if (!o.ok || o.lost || o.world.t !== save.t) return { bad: `does not open whole: ${JSON.stringify([o.ok, o.why, o.lost])}` }; const w = o.world;
  const s = Object.fromEntries(o.texts.filter(([n]) => /-\d$/.test(n)).map(([n, t]) => [n.at(-1), t])); const again = G.open(JSON.stringify(o.save), [0, 1, 2].map((k) => s[k] ?? slots[k]), G.parts); if (!again.ok || G.worldText(again.world) !== G.worldText(w)) return { bad: 'opens differently the second time' };
  const tools = (q) => [q.hand, ...(q.belt ?? [])].filter((x) => x && x !== 'torch').sort().map((x) => (q.kit?.[x] ? `${x} ${q.kit[x].left}` : x)).join(', '); const by = Object.fromEntries(peopleOf(w).map((q) => [q.name, q])); if (Object.keys(by).length !== 12) return { bad: `${Object.keys(by).length} people` };
  for (const [n, is] of Object.entries(WERE)) { const q = by[n]; const now = `${q.aim} ${JSON.stringify(q.practice)} ${tools(q)} ${q.squad}`; if (now !== is) return { bad: `${n} is ${now} and not ${is}` }; }
  if (peopleOf(w).some((q) => Object.values(q.kit ?? {}).some((m) => m && m.level !== 1))) return { bad: 'a tool is not of stone any more' };
  const S = w.things.x4; const store = JSON.stringify([S.holds, S.tools]); if (store !== '[{"food":32,"wood":9,"stone":6,"withies":7},[{"what":"spear","level":1,"left":3},{"what":"axe","level":1,"left":8}]]') return { bad: `in the store: ${store}` };
  const marks = ['x72', 'x74', 'x75'].map((i) => `${w.things[i]?.n.what} ${w.things[i]?.n.built} ${JSON.stringify(w.things[i]?.holds)}`).join('; '); if (marks !== 'house 6 {"wood":2}; stone 3 {"stone":1}; barrel 1 {"wood":1}') return { bad: `marked: ${marks}` };
  if (Object.values(w.slices.iron.keep).some((k) => Object.keys(k).length) || G.offers.iron.linesOf(w, T).some((k) => k.n)) return { bad: 'a number for tools that nobody set' }; const stones = thingsOf(w, L, 'iron/rock'); if (!stones.length) return { bad: 'no rocks' };
  for (const x of stones) for (const y of thingsOf(w, L)) if (y !== x && !/^(deer|hands\/heap)/.test(y.kind) && y.at !== null) for (const c of [y.at, ...(y.n?.cells ? y.n.cells.split(',').map(Number) : [])]) if (G.apart2(c, x.at) <= 4) return { bad: `a rock beside ${y.kind}` };
  const was = Object.fromEntries(peopleOf(w).map((q) => [q.name, { ...q.practice }])); const left = stones.map((x) => `${x.id} ${x.at} ${x.n.left}`).join(); G.live(w, [], w.t + DAY, G.parts); const l = peopleOf(w);
  if (l.length !== 12) return { bad: 'somebody is gone after a day' }; for (const q of l) { for (const [j, n] of Object.entries(was[q.name])) if ((q.practice[j] ?? 0) < n) return { bad: `${q.name} has lost some ${j}` }; if (q.practice.smith || q.aim === 'smith') return { bad: `${q.name} makes tools, and nobody set them to it` }; if (q.squad !== (/s76/.test(WERE[q.name]) ? 's76' : null)) return { bad: `${q.name} is not in the squad they were in` }; }
  for (const i of ['x72', 'x74', 'x75']) if (w.things[i] && w.things[i].n.built < { x72: 6, x74: 3, x75: 1 }[i]) return { bad: 'what was built is less' }; if (l.some((q) => ['pickaxe', 'mallet', 'rod'].some((x) => G.has(q, x))) || thingsOf(w, L, 'life/store').some((x) => x.tools?.some((m) => m.level > 1))) return { bad: 'a new tool that nobody made' };
  return thingsOf(w, L, 'iron/rock').map((x) => `${x.id} ${x.at} ${x.n.left}`).join() === left ? {} : { bad: 'the rocks have changed in a day' };
};
/** Three towns with loads on the way between two of them, opened: everybody, all goods and all tools are there, and each thing the save was made for. Then a day of it: nobody is gone, every load is accounted for, and nothing that stood is less. */
const threeTowns = () => {
  const bare = opened(true); const { save, slots, copy, o } = opened(); for (const [k, s] of [[bare.o, bare.save], [o, save]]) if (!k.ok || k.lost || k.world.t !== s.t) return { bad: `does not open whole: ${JSON.stringify([k.ok, k.why, k.lost])}` }; const was = everything(G.worldFrom(copy)); const is = everything(bare.o.world); for (const k in was) if (JSON.stringify(was[k]) !== JSON.stringify(is[k])) return { bad: `other ${k}: ${JSON.stringify(is[k])}` };
  const w = o.world; const s = Object.fromEntries(o.texts.filter(([n]) => /-\d$/.test(n)).map(([n, t]) => [n.at(-1), t])); const again = G.open(JSON.stringify(o.save), [0, 1, 2].map((k) => s[k] ?? slots[k]), G.parts); if (!again.ok || G.worldText(again.world) !== G.worldText(w)) return { bad: 'opens differently the second time' };
  if (JSON.stringify(everything(w).people) !== JSON.stringify(was.people)) return { bad: 'somebody else after the last few seconds' }; for (const k of [bare.o.world, w]) { const no = inside(k).find(([, how]) => !how); if (no) return { bad: `not there at ${k.t}: ${no[0]}` }; }
  const { over, forge, house } = NAMED; const left = JSON.stringify([w.things[over].at, w.things[over].holds]); const roads = thingsOf(w, L, 'homes/road').length; const { built } = w.things[house].n; const before = stock(w); const bag = { parts: G.parts, refused: [], flow: {} }; G.live(w, [], w.t + DAY, G.parts, bag);
  const gone = was.people.find((x) => { const q = w.people[x.split(' ')[0]]; return !q || q.name !== x.split(' ')[1] || q.town !== x.split(' ')[2]; }); if (gone || w.dead.length) return { bad: `${gone ?? w.dead[0].name} is gone, or lives elsewhere` }; const wrong = unmet(w, bag.flow, before) ?? partial(w) ?? strayed(w) ?? tangled(w) ?? bag.refused[0]?.why; if (wrong) return { bad: `after a day: ${wrong}` };
  if (JSON.stringify([w.things[over]?.at, w.things[over]?.holds]) !== left) return { bad: 'the cart over the river was touched' }; if (!w.things[forge] || thingsOf(w, L, 'homes/road').length < roads || (w.things[house] && w.things[house].n.built < built)) return { bad: 'what was built is less' }; return { people: was.people.length, now: peopleOf(w).length, hungry: peopleOf(w).filter((q) => q.hunger > 1).length };
};
/** From nothing to an axe of iron, alone, on the bank of home. */
const first = (seed) => { const r = firstAxe(seed); return r.bad ? r : r.day > 9 ? { ...r, bad: `on day ${r.day}` } : { day: r.day, awake: r.awake }; };

await rows(import.meta.url, [
  ['from nothing to the first axe of iron', 30, first, (l) => `Day ${Math.min(...l.map((x) => x.day ?? 99))} to ${Math.max(...l.map((x) => x.day ?? 0))}, in the middle ${middle(l.map((x) => x.day ?? 0))}; ${(middle(l.map((x) => x.awake ?? 0)) / G.HZ / 60).toFixed(0)} minutes awake in the middle, ${(Math.max(...l.map((x) => x.awake ?? 0)) / G.HZ / 60).toFixed(0)} at most`],
  ['a town from before there was iron', 1, older],
  ['three towns from before there was trade', 1, threeTowns, (l) => `${l[0].people} people, ${l[0].now} a day later, ${l[0].hungry} of them hungry; loads on the way, a cart on the road and one over the river`],
  ['a blacksmith makes one of each, near', 10, (s) => forges(s, true), (l) => `on day ${middle(l.map((x) => x.done ?? 9))} in the middle, ${Math.max(...l.map((x) => x.done ?? 0))} at most`], ['a blacksmith makes one of each, far', 10, (s) => forges(s, false), (l) => `on day ${middle(l.map((x) => x.done ?? 9))} in the middle`],
  ['set to it on the first day, near', 10, (s) => learns(s, true), learned], ['set to it on the first day, far', 10, (s) => learns(s, false), learned], ['no iron at all for ten days', 6, none, (l) => `The blacksmith stands about in ${(100 * Math.max(...l.map((x) => x.still ?? 1))).toFixed(0)} of 100 hours by day at most, the others in ${(100 * Math.max(...l.map((x) => x.others ?? 1))).toFixed(0)}`],
  ['a store that is nearly full, near', 4, crammed(true), (l) => `${Math.max(...l.map((x) => x.idle ?? 99))} hours at most without a reason, ${Math.min(...l.map((x) => x.made ?? 0))} tools at least`], ['a store that is nearly full, far', 4, crammed(false), (l) => `${Math.max(...l.map((x) => x.idle ?? 99))} hours at most without a reason, ${Math.min(...l.map((x) => x.made ?? 0))} tools at least`],
  ['two forges', 10, twoForges], ['the only forge over the river', 10, beyond], ['thirty, a blacksmith and a pickaxe', 4, thirty],
  ['eight tools in a day', 10, eight], ['twice the speed, and a master', 1, speed, (l) => `${l[0].d} days from 5 to 10`], ['every tool at every level at a forge', 6, works], ['iron is worked at a forge alone, by one', 10, alone], ['what a forge holds', 10, roomy], ['a forge is marked and built', 10, builds],
  ['why a blacksmith does something else', 10, reasons], ['how many of each tool a town keeps', 10, numbers], ['they take the better one', 10, swaps, (l) => `after ${middle(l.map((x) => x.h ?? 48))} hours in the middle`], ['the better one by the button', 10, byHand], ['a town makes nobody a blacksmith', 40, never],
]);

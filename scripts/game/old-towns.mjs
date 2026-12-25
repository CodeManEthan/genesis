// What is in old/save-5.json: three towns written down before anything was traded between towns, on the second morning. `node scripts/game/old-towns.mjs`, after a build, lists it and says what is missing.
// Lived by the rules of that day: the road, the people with a haul, the squad, the house half built, the cart that was loaded and left on the road. Laid by hand, as the checks do: the two other towns, who lives there and what they know, the signs, the second stores, the forge, the empty cart and the one over the river, the first goods and tools, and the stones, peat, wood and berries of that morning. Whoever is played was fed and sent by hand.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { DAY, G, HOUR, L, WIDE } from './play.mjs';

const { apart2, cellsOf, heartOf, loads, peopleOf, piecesOf, placeOf, sideOf, thingsOf } = G;
export const NAMED = { A: 't1', B: 't60', C: 't64', cart: 'x130', over: 'x131', forge: 'x94', house: 'x135', smith: 'p73', head: 'p72', squad: 's134' };
/** The save as it was written, `bare` without the few seconds after its copy. */
export function opened(bare = false) {
  const { save, slot, copy } = JSON.parse(readFileSync(new URL('old/save-5.json', import.meta.url), 'utf8')); const slots = [null, null, null]; slots[slot] = copy; const s = bare ? { ...save, t: save.copies[0].t, last: save.copies[0].t, tail: '' } : save;
  return { save: s, slots, copy, o: G.open(JSON.stringify(s), slots, G.parts) };
}
/** Cells of the roads that stand, side by side from within 6 cells of one middle to within 6 of the other: how many are walked at least, 0 when no road leads there. */
export function roadFrom(w, a, b) {
  const all = new Set(thingsOf(w, L, 'homes/road').flatMap(cellsOf)); const to = heartOf(w, w.towns[b]); const near = heartOf(w, w.towns[a]); let l = [...all].filter((c) => apart2(c, near) <= 36); const seen = new Set(l);
  for (let n = 1; l.length; n++) { if (l.some((c) => apart2(c, to) <= 36)) return n; const next = []; for (const c of l) for (const d of [1, -1, WIDE, -WIDE]) if (all.has(c + d) && !seen.has(c + d) && Math.abs(((c + d) % WIDE) - (c % WIDE)) <= 1) { seen.add(c + d); next.push(c + d); } l = next; } return 0;
}
const goods = (h) => Object.entries(h ?? {}).filter(([g, n]) => n && g !== 'seed').map(([g, n]) => `${n} ${g}`).join(', ');
/** Everything it was made for, one line each: `[what, how it is there, or null when it is not]`. */
export function inside(w) {
  const { A, B, C, cart, over, forge, house, smith, head, squad } = NAMED; const t = w.towns; const away = (i, k) => Math.round(Math.sqrt(apart2(heartOf(w, t[i]), heartOf(w, t[k])))); const lives = (i) => peopleOf(w, i).length; const roads = thingsOf(w, L, 'homes/road').flatMap(cellsOf);
  const hauls = (slot) => peopleOf(w).filter((q) => q.plan?.slot?.startsWith(slot) && q.plan.steps.some((s) => s.do === 'put' && q.load[s.what] > 0)); const tell = (l) => l.map((q) => `${q.id} ${q.name} of ${q.town}: ${q.plan.slot}, ${goods(q.load)}`).join('; ') || null;
  const wagon = (x, ok) => (x?.kind === 'hands/cart' && !x.puller && loads(x.holds) > 0 && ok ? `${x.id} of ${x.town} at ${x.at}: ${goods(x.holds)}` : null); const [X, Y, F, H] = [cart, over, forge, house].map((i) => w.things[i]); const s = w.people[smith]; const q = w.squads[squad]; const st = w.slices.lead.stands[head]; const home = sideOf(w, L, heartOf(w, t[A]));
  const tools = (i) => Object.entries(w.slices.iron.keep[i] ?? {}).map(([k, n]) => `${n} ${k}`).join(', '); const set = (i) => t[i].keeps.filter((k) => w.slices.work.by[i]?.[k.what] === 1).map((k) => `${k.n} ${k.what}`).join(', '); const ab = roadFrom(w, A, B);
  return [
    ['three towns', [A, B, C].every((i) => t[i]?.name && t[i].land === L && lives(i) && G.storesOf(w, i).length && thingsOf(w, L, 'homes/sign').some((x) => x.town === i)) && [[A, B], [A, C], [B, C]].every(([a, b]) => away(a, b) > 22) ? [A, B, C].map((i) => `${i} ${t[i].name}, ${lives(i)} people`).join('; ') + `; ${away(A, B)}, ${away(A, C)} and ${away(B, C)} cells apart` : null],
    ['a road between two of them', ab ? `${A} and ${B}, ${ab} cells` : null], ['and none to the third', !roadFrom(w, A, C) && !roadFrom(w, B, C) ? `${C} has none` : null],
    ['a load on the way out', tell(hauls('haul/'))], ['a load on the way home', tell(hauls('back/'))],
    ['a loaded cart on the road', wagon(X, roads.includes(X?.at))], ['a loaded cart over the river', wagon(Y, Y && sideOf(w, L, Y.at) !== home && sideOf(w, L, Y.at) !== '-')],
    ['a blacksmith and a forge', F?.kind === 'homes/forge' && F.town === A && s?.town === A && G.offers.jobs.is(w, smith, 'smith') ? `${smith} ${s.name}, level ${G.offers.jobs.level(w, smith, 'smith')}; ${F.id} of ${F.town} with ${goods(F.holds)}` : null],
    ['numbers for tools', tools(A) && tools(B) ? `${A}: ${tools(A)}; ${B}: ${tools(B)}` : null], ['numbers for goods', [A, B, C].every(set) ? [A, B, C].map((i) => `${i}: ${set(i)}`).join('; ') : null],
    ['a squad out', q?.who[0] === head && q.who.length > 2 && st?.do === 'fell' && apart2(q.trail[0], heartOf(w, t[A])) > 100 ? `${squad}: ${q.who.join(', ')}, ${st.do} at ${st.at}, ${Math.round(Math.sqrt(apart2(q.trail[0], heartOf(w, t[A]))))} cells from ${A}` : null],
    ['a plan half built', H?.kind === 'homes/site' && H.n.built > 0 && H.n.built < piecesOf(H) && thingsOf(w, L, 'homes/site').some((x) => x !== H && !x.n.built) ? thingsOf(w, L, 'homes/site').map((x) => `${x.id} ${x.n.what}, ${x.n.built} of ${piecesOf(x)}`).join('; ') : null],
  ];
}
/** Who is there, and all goods and tools wherever they are: the same list twice is the same world for this. */
export const everything = (w) => { const n = {}; const add = (h) => { for (const g in h ?? {}) if (h[g]) n[g] = (n[g] ?? 0) + h[g]; }; const tools = []; for (const x of Object.values(w.things)) { add(x.holds); for (const m of x.tools ?? []) tools.push(`${m.what} ${m.level} ${m.left} ${x.id}`); } for (const q of Object.values(w.people)) { add(q.load); for (const k of [q.hand, ...(q.belt ?? [])]) if (k) tools.push(`${k} ${q.kit?.[k]?.level ?? 1} ${q.kit?.[k]?.left ?? ''} ${q.id}`); }
  return { people: Object.values(w.people).map((q) => `${q.id} ${q.name} ${q.town}`).sort(), goods: Object.fromEntries(Object.entries(n).sort()), tools: tools.sort() }; };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { o } = opened(); if (!o.ok || o.lost) { console.log('It does not open whole', o.why ?? o.lost); process.exit(1); } const w = o.world; const l = inside(w); console.log(`day ${G.dayOf(w.t)}, ${G.hourOf(w.t)}:${String(Math.floor(((w.t % HOUR) * 60) / HOUR)).padStart(2, '0')}, tick ${w.t}, ${((w.t / DAY)).toFixed(2)} days lived`);
  for (const [what, how] of l) console.log(`${how ? 'ok  ' : 'FAIL'} ${what}: ${how ?? 'not there'}`); const c = everything(w); console.log(`${c.people.length} people; ${Object.entries(c.goods).map(([g, n]) => `${n} ${g}`).join(', ')}; ${c.tools.length} tools and other things in hands, belts and stores`); if (l.some(([, how]) => !how)) process.exitCode = 1;
}

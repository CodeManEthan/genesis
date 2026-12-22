// The land and the start, in 200 valleys: what docs/game/survey.md says of them, and the rows "The land", "A cart" and "The start" of the floor and the foundation.
import { G, N, begin, court, least, middle, most, parts, seedOf, surveyFor } from './lib.mjs';

const { WIDE: W, HIGH: H } = G; const VALLEYS = 200; const L = 'l0_0'; const tiles = (a, b) => Math.sqrt(G.apart2(a, b) / 2); const one = (n) => n.toFixed(1);
const col = (all, k) => all.map((r) => r[k]).filter((n) => n !== undefined);
/** The bare land of a survey, with whatever is laid on it. */
const bare = (survey, ...things) => { const w = G.newWorld(1); const bag = { parts: [], refused: [], flow: {} }; G.live(w, [{ t: 0, by: 'u0', k: 'world/survey', d: survey }], 1, [], bag); G.apply(w, 'hands', things.map((more) => ({ do: 'thing', kind: 'hands/path', land: L, at: 0, more })), bag); return w; };
const ways = (survey, c) => { const g = G.unrun(survey.ground); const l = []; for (let i = 0; i < N; i++) if (c.includes(g[i])) l.push(i); return l; };

const laws = [
  ['the land', VALLEYS, async (i) => {
    const s = await surveyFor(seedOf(i)); const p = s.places; if (!G.goodSurvey(s)) return { bad: 'its own survey is refused' }; const w = bare(s); const kb = JSON.stringify(s).length / 1024; if (kb > 32) return { bad: `${one(kb)} KB` };
    for (const k of G.PLACES) { if (p[k] === undefined) { if (k === 'tower') continue; return { bad: `no ${k}` }; } if (!G.reach(w, L, p.home, p[k])) return { bad: `${k} cannot be reached` }; if (G.openAt(w, L, G.stand(w, L, p[k])) === 0) return { bad: `nowhere to stand at ${k}` }; }
    if (G.sideOf(w, L, p.over) !== 'f' || G.sideOf(w, L, p.landing) !== 'h') return { bad: 'the landing and over are not on two banks' };
    const water = [...ways(s, ':='), ...(s.gap.kind === 'shallows' ? s.gap.cells : [])]; const shut = bare(s, { shut: water }); for (const k of ['over', 'den', 'meadow', 'bog']) if (G.sideOf(w, L, p[k]) === 'f' && G.reach(shut, L, p.home, p[k])) return { bad: `${k} can be reached with the shallows and the narrows shut` };
    if (!G.reach(bare(s, { shut: ways(s, ':') }, { way: { cells: ways(s, '='), pace: 80, cart: 0, beast: 0 } }), L, p.home, p.over)) return { bad: 'the narrows do not join the banks' };
    for (const k of ['landing', 'narrows']) if (!G.reach(w, L, p.home, p[k], 'cart') || !G.openAt(w, L, G.stand(w, L, p[k], 'cart'), 'cart')) return { bad: `a cart cannot get from home to the ${k}` };
    if (!s.trees.some(([, c, tall]) => tall && G.apart2(c, p.narrows) <= 11 && G.sideOf(w, L, c) === 'h')) return { bad: 'no tall tree by the narrows' };
    const map = G.generateMap(seedOf(i)); const down = (c) => { const [x, y] = G.toTile(c); let d = 1e9, at = 0, len = 0; for (let k = 1; k < map.river.length; k++) { const [a, b] = map.river[k - 1], [e, f] = map.river[k]; const l = Math.hypot(e - a, f - b) || 1e-9; const t = Math.max(0, Math.min(1, ((x - a) * (e - a) + (y - b) * (f - b)) / (l * l))); const h = Math.hypot(x - a - (e - a) * t, y - b - (f - b) * t); if (h < d) { d = h; at = len + l * t; } len += l; } return at; };
    const along = Math.abs(down(p.narrows) - down(p.shallows)); if (along < 5) return { bad: `the narrows are ${along.toFixed(2)} tiles down the river from the shallows` };
    const m = G.wildMap(map, s); if (m.trees.length !== s.trees.length || m.roads.length || m.bridges.length) return { bad: 'the drawn land has other trees, or roads' }; return { tower: p.tower === undefined ? 1 : 0, kb, along };
  }, (all) => ({ line: `${all.length} valleys, every place there and reached, the tower in ${all.length - col(all, 'tower').reduce((a, b) => a + b, 0)}; the far bank only by the river's two ways; carts to the landing and the narrows, those ${one(least(col(all, 'along')))} tiles from the shallows at least; ${one(middle(col(all, 'kb')))} KB`, bad: col(all, 'tower').reduce((a, b) => a + b, 0) > all.length * 0.45 ? 'the tower is missing too often' : '' })],

  ['the start', VALLEYS, async (i) => {
    const s = await surveyFor(seedOf(i)); const { home, camp, over } = s.places; const { kind, cells } = s.gap; const w = bare(s); const far = tiles(home, camp); const g = G.unrun(s.ground); const row = { kind, far };
    if (far < 5 || far > 11.05) return { bad: `home and camp are ${one(far)} tiles apart` }; if (!cells.length || cells.some((c) => g[c] !== (kind === 'shallows' ? ':' : ';'))) return { bad: 'nothing lies between them' }; for (const k of G.PLACES) if (k !== 'shallows' && cells.includes(s.places[k])) return { bad: `${k} stands in what lies between` };
    const walk = G.cost(w, L, home, camp); row.walk = walk / 2000; const without = bare(s, { shut: cells }); const direct = G.cost(without, L, home, camp) / walk; if (kind === 'shallows') { if (G.reach(without, L, home, camp)) return { bad: 'there is a dry way round the river' }; if (!G.reach(w, L, camp, over, 'cart')) return { bad: 'a cart cannot get from the camp to the raft' }; }
    else { row.round = direct; if (direct < 1.2) return { bad: `walking round takes ${direct.toFixed(2)} times as long` }; if (G.sideOf(w, L, camp) !== 'h') return { bad: 'the camp is over the river and the belt is not' }; if (!G.reach(bare(s, { way: { cells, pace: 100, cart: 1, beast: 1 } }), L, camp, home, 'cart')) return { bad: 'a cleared belt lets no cart through' }; row.cart = G.reach(w, L, camp, home, 'cart') ? 1 : 0; }
    if (G.reach(w, L, home, camp, 'cart') && kind === 'shallows') return { bad: 'a cart crosses the river' };
    for (const who of [0, 1]) { const b = begin(seedOf(i), s, parts, who); const v = b.world; G.live(v, [b.log.at(-1)], 2, parts); const me = v.people[b.first[who]]; const them = v.people[b.first[1 - who]]; const from = v.t;
      while (G.apart2(G.placeOf(v, me), G.placeOf(v, them)) > 4 && v.t < from + 300) G.live(v, [{ t: v.t, by: 'u1', k: 'world/go', d: G.stand(v, L, G.placeOf(v, them)) }], v.t + 20, parts); // a tap on the other one, again every second, since they do not stand still
      if (v.t >= from + 300) return { bad: `from ${who ? 'the camp' : 'home'} it takes over 15 seconds to stand beside the other` }; row.tap = Math.max(row.tap ?? 0, (v.t - from) / 20); }
    return row;
  }, (all) => { const many = {}; for (const k of col(all, 'kind')) many[k] = (many[k] ?? 0) + 1; return `${Object.entries(many).map(([k, n]) => `${k} ${n}`).join(', ')}; ${one(least(col(all, 'far')))} to ${one(most(col(all, 'far')))} tiles apart, ${one(middle(col(all, 'walk')))} s on foot, ${one(most(col(all, 'walk')))} at most; round a belt ${least(col(all, 'round')).toFixed(2)} times as long at least; beside the other in ${one(most(col(all, 'tap')))} s at most; a cart can go round in ${col(all, 'cart').reduce((a, b) => a + b, 0)}`; }],

  ['the edge', 40, async (i) => {
    const s = await surveyFor(seedOf(i)); const b = begin(seedOf(i), s, parts, 0); const w = b.world; const me = b.first[0]; const ring = (c, k) => { const u = c % W, v = (c - u) / W; return u < k || v < k || u >= W - k || v >= H - k; }; const g = G.unrun(s.ground); for (let c = 0; c < N; c++) if ((g[c] === '#') !== ring(c, 2)) return { bad: `'${g[c]}' at ${c}` };
    const { bounds } = G.generateMap(seedOf(i)); if (bounds.u1 - bounds.u0 !== W || bounds.v1 - bounds.v0 !== H) return { bad: 'the drawn land has another size' }; G.live(w, [b.log.at(-1)], 2, parts); let walks = 0; let far = 0;
    const open = []; for (let c = 0; c < N; c++) if (ring(c, 3) && G.openAt(w, L, c) && G.reach(w, L, s.places.home, c)) open.push(c);
    for (let k = i % 7; k < open.length; k += 7) for (let h = 1 + (k % 2); h <= 16; h += 2) { // from the last open cell with every heading, half of them at a time
      G.apply(w, 'life', [{ do: 'move', who: me, land: L, at: open[k] }], b.bag); G.live(w, [{ t: w.t, by: 'u1', k: 'world/walk', d: h }], w.t + 30, parts); const p = w.people[me]; if (ring(G.placeOf(w, p), 2) || !G.openAt(w, L, G.placeOf(w, p))) return { bad: `off the land at ${G.placeOf(w, p)} with heading ${h} from ${open[k]}` }; walks++; }
    for (const to of [0, W - 1, N - W, N - 1, W * 40, W * 41 - 1, 40, N - 40]) { // a tap beyond it: nothing by itself, and the page's nearest cell is inside
      const at = G.placeOf(w, w.people[me]); G.live(w, [{ t: w.t, by: 'u1', k: 'world/walk', d: 0 }], w.t + 1, parts); G.live(w, [{ t: w.t, by: 'u1', k: 'world/go', d: to }], w.t + 1, parts); if (w.people[me].plan || G.apart2(G.placeOf(w, w.people[me]), at) > 2) return { bad: `a tap on ${to} sends somebody over the edge` }; const c = G.stand(w, L, to); if (ring(c, 2)) return { bad: `stand gives ${c}` };
      if (!G.reach(w, L, at, c)) continue; G.live(w, [{ t: w.t, by: 'u1', k: 'world/go', d: c }], w.t + 1, parts); for (let t = 0; t < 4000 && w.people[me].plan; t += 40) { G.live(w, [], w.t + 40, parts); if (ring(G.placeOf(w, w.people[me]), 2)) return { bad: 'a walk goes over the edge' }; } if (G.placeOf(w, w.people[me]) === c) far++; }
    return { walks, far };
  }, (all) => `${col(all, 'walks').reduce((a, b) => a + b, 0)} walks by hand against it and ${col(all, 'far').reduce((a, b) => a + b, 0)} taps into its corners and sides, nobody past it; two cells of drawn land lie beyond the last one that is open`],
];
if (!(await court(import.meta.url, laws, process.argv.slice(2)))) process.exitCode = 1;

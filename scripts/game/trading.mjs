// What the rows about trade share: another town, a road between two of them, and the sums that must hold.
import { G, L, WIDE } from './play.mjs';

const { HIGH } = G; const T = 't1';
export const grown = (p, n, town, at) => { for (let i = 0; i < n; i++) p.put(['family', { do: 'join', name: `Reed ${p.w.next}`, born: -400, look: i, trait: ['hardy', 'adventurous', 'charismatic'][i % 3], land: L, at, town }]); return G.peopleOf(p.w, town).map((q) => q.id); };
/** Another town with a sign, a store and its own two people, at a cell. */
export function town(p, at, { n = 2, food = 40, name = 'Farley' } = {}) {
  p.put(['life', { do: 'thing', kind: 'life/store', land: L, at, more: { holds: { food }, room: 5000 } }]); const store = `x${p.w.next - 1}`; p.put(['life', { do: 'found', name, land: L, at, store }]); const t = `t${p.w.next - 1}`; p.w.things[store].town = t;
  p.put(['homes', { do: 'thing', kind: 'homes/sign', land: L, at: G.stand(p.w, L, at + 2), more: { town: t } }], ['homes', { do: 'thing', kind: 'homes/barrel', land: L, at: G.stand(p.w, L, at + 3), more: { town: t, holds: { water: 40 }, room: 40 } }]); if (n) grown(p, n, t, at); return t;
}
/** The farthest open cell from the first town that can be walked to, on its bank or over the river. */
export function spot(p, bank = 'here') { const at = p.store().at; const side = G.sideOf(p.w, L, at); let to = null; let most = 0; const { ground } = G.gridOf(p.w, L); for (let c = 0; c < WIDE * HIGH; c += 7) { if (!G.openAt(p.w, L, c) || ground[c] !== '.' || (bank === 'over') === (G.sideOf(p.w, L, c) === side) || G.apart2(c, at) < 700) continue; const k = G.cost(p.w, L, c, at); if (k > most && k < 90_000) { most = k; to = c; } } return to; }

/** Cells side by side, never slanting, from one cell to another over open ground and through wood, round what stands there: a road as somebody would draw it. */
export function lineBetween(p, a, b) {
  const { ground } = G.gridOf(p.w, L); const ok = (c) => c >= 0 && c < WIDE * HIGH && '.w'.includes(ground[c]) && G.openAt(p.w, L, c) > 0; const from = G.stand(p.w, L, a); const to = G.stand(p.w, L, b); const via = new Map([[from, from]]); const q = [from];
  for (const c of q) { if (c === to) break; for (const d of [1, -1, WIDE, -WIDE]) { const n = c + d; if (ok(n) && !via.has(n) && Math.abs((n % WIDE) - (c % WIDE)) <= 1) { via.set(n, c); q.push(n); } } } if (!via.has(to)) return null; const l = [to]; while (l[0] !== from) l.unshift(via.get(l[0])); return l;
}
/** A road that stands. */
export function layRoad(p, cells, stone = 0) { p.put(['homes', { do: 'thing', kind: 'homes/road', land: L, at: cells[0], more: { n: { cells: cells.join(), ...(stone ? { stone } : {}) }, way: { cells: [...cells], pace: stone ? 150 : 125, cart: 1, beast: 1 } } }]); return `x${p.w.next - 1}`; }
/** Two towns with names and a road between them, whoever lives in the first besides the two who began it, and an hour later both piles. Null where the valley has no room for it. */
export function twoTowns(p, { n = 2, more = 0, food = 40, line = true } = {}) {
  const to = spot(p); if (to === null) return null; const S = p.store(); const t = town(p, to, { n, food }); const X = p.w.things[p.w.towns[t].store]; p.w.towns[T].name = 'Alderford'; if (more) grown(p, more, T, S.at); const cells = lineBetween(p, S.at, X.at); if (!cells) return null; const road = line ? layRoad(p, cells) : null;
  p.put(['homes', { do: 'thing', kind: 'homes/sign', land: L, at: G.stand(p.w, L, S.at + 2), more: { town: T } }]); return { t, S, X, cells, road };
}
/** What lies in a world at this moment, set as what it began with: `Play.sums` is right from here on. */
export function counted(p) { const n = {}; for (const g of [...Object.values(p.w.things).map((x) => x.holds), ...Object.values(p.w.people).map((q) => q.load)]) for (const k in g ?? {}) n[k] = (n[k] ?? 0) + g[k]; p.bag.flow = n; return n; }

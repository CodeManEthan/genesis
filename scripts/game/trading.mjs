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
/** Both towns with water, wood, what they work with, and a cart by the store: nothing keeps anybody at home. The cart of the first. */
export function stocked(p, { t, S, X }) {
  const l = [T, t].map((id, i) => { const Y = [S, X][i]; Y.holds = { food: 200, wood: 40 }; Y.tools = [{ what: 'pickaxe', level: 1, left: 60 }]; const at = G.stand(p.w, L, Y.at + 2 * WIDE, 'cart'); p.put(['hands', { do: 'thing', kind: 'hands/cart', land: L, at, more: { town: id, room: G.ROOM.cart, pull: 1, puller: null, holds: {} } }]); return p.w.things[`x${p.w.next - 1}`]; }); return l[0];
}
/** What lies in a world at this moment, set as what it began with: `Play.sums` is right from here on. */
export function counted(p) { const n = {}; for (const g of [...Object.values(p.w.things).map((x) => x.holds), ...Object.values(p.w.people).map((q) => q.load)]) for (const k in g ?? {}) n[k] = (n[k] ?? 0) + g[k]; p.bag.flow = n; return n; }
/* ---- the sum that must always hold ---- */
const { part: PART } = G.trade;
/** All goods and tools there are, wherever they lie or are carried. A tool by what it is and how good: `axe 2`. */
export function all(w) {
  const n = {}; const add = (k, m) => { if (m) n[k] = (n[k] ?? 0) + m; }; for (const g of [...Object.values(w.things).map((x) => x.holds), ...Object.values(w.people).map((q) => q.load)]) for (const k in g ?? {}) add(k, g[k]);
  for (const x of Object.values(w.things)) for (const m of x.tools ?? []) add(`${m.what} ${m.level}`, 1); for (const q of Object.values(w.people)) for (const k in q.kit ?? {}) add(`${k} ${q.kit[k].level}`, 1); return n;
}
/** What a list of effects makes out of nothing or lets vanish: `{}` when everything in it is only moved. */
export function made(w, list) {
  const n = {}; const add = (k, m) => { n[k] = (n[k] ?? 0) + m; if (!n[k]) delete n[k]; }; const tools = new Map(); const at = (id) => { if (!tools.has(id)) tools.set(id, [...w.things[id]?.tools ?? []]); return tools.get(id); };
  const see = (l) => { for (const e of l) { if (e.do === 'goods') { const h = e.at[0] === 'p' ? w.people[e.at]?.load : w.things[e.at]?.holds; if (e.n < 0 && (h?.[e.what] ?? 0) < -e.n) add(`more ${e.what} than there is`, 1); add(e.what, e.n); } else if (e.do === 'pay') { for (const k in e.cost) add(k, -e.cost[k]); see(e.then); } else if (e.do === 'thing') { for (const k in e.more?.holds ?? {}) add(k, e.more.holds[k]); for (const m of e.more?.tools ?? []) add(`${m.what} ${m.level}`, 1); } else if (e.do === 'tool') { const l0 = at(e.at); if (e.take !== undefined) { const [m] = l0.splice(e.take, 1); if (m) add(`${m.what} ${m.level}`, -1); else add('a tool that is not there', 1); } if (e.put) { l0.push(e.put); add(`${e.put.what} ${e.put.level}`, 1); } } } }; see(list); return n;
}
/** The books of a world: begun now, and asked every hour. Every load that any part made or used up is known by `bag.flow`; of what trade does nothing may come or go but the gold it breaks from a rock; and iron tools are as many as there were but for those that were forged or wore out. `bad()` says what does not hold. */
export class Books {
  constructor(p) {
    this.p = p; this.wrong = null; this.gold = 0; counted(p); this.was = all(p.w); this.refused = p.bag.refused.length; const seen = (l, broke = 0) => { const n = made(this.p.w, l ?? []); if (broke) { this.gold += n.gold ?? 0; delete n.gold; } if (Object.keys(n).length) this.wrong ??= `trade makes ${JSON.stringify(n)}`; return l; };
    this.old = { done: PART.done, moved: PART.moved, over: PART.over, hour: PART.hour, next: PART.next, entry: PART.entry }; const { old } = this; PART.done = (W, q, act) => seen(old.done(W, q, act), act.kind === 'trade/break' ? 1 : 0); for (const k of ['moved', 'over', 'hour', 'entry']) if (old[k]) PART[k] = (...a) => seen(old[k](...a));
  }
  bad() {
    if (this.wrong) return this.wrong; const { p } = this; const lost = p.sums(); if (lost.length) return `the sums of ${lost.join()} do not hold`; const now = all(p.w); const gold = (now.gold ?? 0) - (this.was.gold ?? 0); if (gold !== this.gold) return `${gold} gold more, and ${this.gold} broken from rocks`;
    if (p.bag.refused.length > this.refused) return `refused: ${JSON.stringify(p.bag.refused.at(-1))}`; for (const x of Object.values(p.w.things)) { for (const k in x.holds ?? {}) if (!(x.holds[k] > 0) || !Number.isInteger(x.holds[k])) return `${x.id} holds ${x.holds[k]} ${k}`; if (x.kind === 'trade/pile') { const { gold: g = 0, ...rest } = x.holds ?? {}; if (g * G.SIZE.gold > x.room / 2 || G.fills(rest) + (x.tools?.length ?? 0) * G.ROOM.tool > x.room / 2) return `a pile too full: ${JSON.stringify(x.holds)}`; } }
    for (const k of new Set([...Object.keys(now), ...Object.keys(this.was)])) if (/ [23456]$/.test(k) && !this.free && (now[k] ?? 0) > (this.was[k] ?? 0)) return `${now[k]} ${k}, and there were ${this.was[k] ?? 0}`; return null;
  }
  close() { Object.assign(PART, this.old); for (const k in this.old) if (this.old[k] === undefined) delete PART[k]; }
}

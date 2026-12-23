// A world that is lived in already, for the rows of homes.check.mjs and together.check.mjs that are about something else than the beginning.
import { G, L, Play, WIDE } from './play.mjs';
import { homestead } from './homestead.mjs';

/** The town of a new world: the first number after the two banks are measured, the same in every valley. */
export const T = 't1';
/** What stands where, by the effects a part would send. A mark is as `homes/mark` leaves it. */
export const mark = (p, what, at, { town = T, holds = {}, built = 0 } = {}) => {
  const b = G.BUILDS[what]; const id = `x${p.w.next}`; p.put(['homes', { do: 'thing', kind: 'homes/site', land: L, at, more: { town, holds: { ...holds }, room: (b.n - built) * G.SIZE[b.of], n: { what, built }, ...(b.walls ? { shut: G.wallsOf(at), door: G.doorOf(at) } : {}) } }]); return id;
};
export const barrel = (p, town = T) => { const at = p.store().at; const c = [-2, 2, WIDE - 2, WIDE + 2, -3, 3, 2 * WIDE - 1, 2 * WIDE + 1].map((d) => at + d).find((x) => G.openAt(p.w, L, x) && !G.thingsOf(p.w, L).some((y) => y.at === x || y.door === x)) ?? at; const id = `x${p.w.next}`; p.put(['homes', { do: 'thing', kind: 'homes/barrel', land: L, at: c, more: { town, holds: {}, room: 40 } }]); return id; };
/** The nearest spot to a cell, from two cells off, where the button would let something be marked. Null: none within 22 cells. */
export function spotBy(p, what, near = p.store()?.at ?? p.at(p.a), least = 4) {
  const l = []; for (let v = -22; v <= 22; v++) for (let u = -22; u <= 22; u++) { const d = u * u + v * v; const x = (near % WIDE) + u; const y = Math.floor(near / WIDE) + v; if (d >= least && d <= 484 && x >= 0 && x < WIDE && y >= 0 && y < G.HIGH) l.push([d, y * WIDE + x]); } l.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const { part } = G.PARTS.homes; const me = p.p(p.a); return l.find(([, c]) => G.sideOf(p.w, L, c) === G.sideOf(p.w, L, near) && !part.fits(p.w, me, 'homes/mark', c, { what }))?.[1] ?? null;
}
/** A store with food, a house with three beds, a fire until dusk and a barrel: what a world used to begin with, and what most rows stand on. The store has room for whatever a row lays into it, so that no row is about a full one by accident. */
export class Settled extends Play {
  constructor(seed, o = {}) { super(seed, o); if (o.begin === false) return; const made = homestead(this.w, this.bag, { holds: { food: 2 }, ...o }); if (made.town !== T) throw new Error(`the town is ${made.town}`); this.w.things[made.store].room = 5000; barrel(this); this.homestead = made; }
}

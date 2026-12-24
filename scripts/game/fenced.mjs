// Fences as they stand once people have built them, put there at once: for the rows about animals.
import { G, L, WIDE } from './play.mjs';

/** The cells of a square ring `r` cells off a middle on which a fence can stand: water closes the rest of it as well. */
export const ringOf = (p, c, r) => { const { ground } = G.gridOf(p.w, L); const l = []; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { if (Math.max(Math.abs(u), Math.abs(v)) !== r) continue; const x = (c % WIDE) + u; const y = Math.floor(c / WIDE) + v; if (x >= 0 && y >= 0 && x < WIDE && y < G.HIGH && '.w;'.includes(ground[y * WIDE + x])) l.push(y * WIDE + x); } return l; };
export const within = (c, r, x) => Math.max(Math.abs((x % WIDE) - (c % WIDE)), Math.abs(Math.floor(x / WIDE) - Math.floor(c / WIDE))) < r;
/** The middles of the four sides, the nearest to `by` first, where there is open ground before and behind. */
export const doorsOf = (p, c, r, by) => [1, -1, WIDE, -WIDE].map((d) => ({ at: c + d * r, d })).filter(({ at, d }) => [at - d, at, at + d].every((x) => G.openAt(p.w, L, x, 'beast') > 0)).sort((a, b) => G.apart2(a.at, by) - G.apart2(b.at, by) || a.at - b.at).map((x) => x.at);
/** A fence over these cells. `how`: 'closed', 'gate' or 'gap', and `door` is where that is. */
export function put(p, cells, how = 'closed', door = null) {
  const l = how === 'gap' ? cells.filter((c) => c !== door) : cells; const gates = how === 'gate' ? [door] : [];
  p.put(['homes', { do: 'thing', kind: 'homes/fence', land: L, at: l[0], more: { shut: l.filter((c) => !gates.includes(c)), ...(gates.length ? { bars: gates } : {}), n: { cells: l.join(), line: p.w.next, ...(gates.length ? { gates: gates.join() } : {}) } } }]); return `x${p.w.next - 1}`;
}
export const HOWS = ['closed', 'gate', 'gap'];

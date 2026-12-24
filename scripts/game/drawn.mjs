// A town drawn on the plan, for the checks: houses, small things, two roads and a fence round all of it, as somebody would draw them, each piece asked for by the same rule as the page asks.
import * as G from '../../dist/game/checks.js';

const { WIDE, HIGH } = G; const { homes } = G.offers;
export const empty = (land = 'l0_0') => ({ land, put: [], away: [], keep: [], first: [] });
/** Cells by how far they are from one of them. */
export const ringed = (c, far, least = 0) => { const l = []; for (let v = -far; v <= far; v++) for (let u = -far; u <= far; u++) { const d = u * u + v * v; const x = (c % WIDE) + u; const y = Math.floor(c / WIDE) + v; if (d >= least * least && d <= far * far && x >= 0 && y >= 0 && x < WIDE && y < HIGH) l.push([d, y * WIDE + x]); } return l.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[1]); };
const asked = (w, d) => homes.checkPlan(w, 'u1', d);
/** One more piece, if the last of the plan fits. */
const adds = (w, d, piece) => { d.put.push(piece); if (!asked(w, d).fits.at(-1).no) return true; d.put.pop(); return false; };
/** So many of something that has a spot, the nearest places first; `inside`: only on those cells. */
export function spots(w, d, what, n, near, { far = 12, least = 2, inside = null } = {}) { let got = 0; for (const c of ringed(near, far, least)) { if (got >= n) break; if ((!inside || inside.has(c)) && adds(w, d, { what, at: c })) got++; } return got; }
/** A road from by the middle outwards, of about so many cells. */
export function road(w, d, near, long, dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
  const { lot } = asked(w, d); for (const [du, dv] of dirs) { const k = du && dv ? long / 2 : long; const u = (near % WIDE) + Math.round(du * k); const v = Math.floor(near / WIDE) + Math.round(dv * k); if (u < 3 || v < 3 || u > WIDE - 4 || v > HIGH - 4) continue;
    for (const from of ringed(near + du * 2 + dv * 2 * WIDE, 2)) { const first = homes.lineTo(w, d.land, 'road', [], from, lot); if (!first) continue; for (const to of ringed(v * WIDE + u, 3).slice(0, 8)) { const l = homes.lineTo(w, d.land, 'road', first, to, lot); if (l && l.length >= long - 6 && l.length <= long + 8 && adds(w, d, { what: 'road', cells: l })) return [du, dv]; } break; } }
  return null;
}
/** A fence round the middle that closes, or null: the shortest way round it over ground that a fence may stand on, with water and rock for the rest of it. A fence goes round trees, and in every fourth valley the woods leave no way for it: `cut` fells those that somebody would cut first. */
export function fence(w, d, near, cut = null, bands = [[12, 18], [12, 26], [8, 30]]) {
  const most = 400 - d.put.reduce((n, p) => n + (p.cells?.length ?? 0), 0); const { lot } = asked(w, d); const mu = near % WIDE; const mv = Math.floor(near / WIDE); const beast = G.gridOf(w, d.land).pace.beast;
  const trees = new Map(); const land = w.lands[d.land]; for (const [id, c] of [...land.survey.trees, ...G.offers.hands.trees(w, d.land)]) if (!land.felled.includes(id)) trees.set(c, [...(trees.get(c) ?? []), id]);
  const side = G.sideOf(w, d.land, near); const known = new Map(); const price = (c) => { let k = known.get(c); if (k === undefined && beast[c] > 0 && G.sideOf(w, d.land, c) !== side) known.set(c, k = -1); if (k === undefined) { const l = homes.lineTo(w, d.land, 'fence', [], c, lot); known.set(c, k = beast[c] === 0 && !l ? 0 : l && !lot.things.some((x) => G.isLine(x) && G.cellsOf(x).includes(c)) ? 1 : cut && trees.has(c) && beast[c] > 0 && !G.offers.boar.minds(w, d.land, c) ? 12 : -1); } return k; };
  for (const [least, far] of bands) {
    const inside = (c) => { const u = Math.abs((c % WIDE) - mu); const v = Math.abs(Math.floor(c / WIDE) - mv); const k = Math.max(u, v); return k <= far && (k >= least || (k > 3 && beast[c] === 0 && !price(c))); } /* a river may run closer by */; let best = null;
    for (let u = mu + least; u <= Math.min(WIDE - 3, mu + far); u++) { // round once: over the line that runs from the middle to the right an odd number of times
      const s = mv * WIDE + u; if (price(s) < 0) continue; const cost = new Map([[s * 2, 0]]); const by = new Map(); const q = [[s * 2], []]; const goal = s * 2 + 1;
      for (let k = 0; k < q.length && k < (best?.n ?? most); k++) for (let i = 0; i < (q[k]?.length ?? 0); i++) { const x = q[k][i]; if (cost.get(x) !== k) continue; if (x === goal) break; const c = x >> 1; for (const t of [1, -1, WIDE, -WIDE]) { const y = c + t; if ((t === 1 && c % WIDE === WIDE - 1) || (t === -1 && c % WIDE === 0) || y < 0 || y >= WIDE * HIGH || !inside(y)) continue; const n = price(y); if (n < 0) continue;
        const over = y % WIDE > mu && ((t === WIDE && Math.floor(c / WIDE) === mv) || (t === -WIDE && Math.floor(y / WIDE) === mv)); const z = y * 2 + ((x & 1) ^ Number(over)); if ((cost.get(z) ?? Infinity) <= k + n) continue; cost.set(z, k + n); by.set(z, x); (q[k + n] ??= []).push(z); } }
      if (!cost.has(goal) || cost.get(goal) >= (best?.n ?? most)) continue; const l = []; for (let x = goal; x !== s * 2; x = by.get(x)) l.push(x >> 1); best = { n: cost.get(goal), l };
    }
    if (!best) { globalThis.TELL?.(least, 'no way'); continue; } const { l } = best; const fell = [...new Set(l)].filter((c) => price(c) === 12).flatMap((c) => trees.get(c)); if (fell.length) { cut(fell); for (const c of l) if (price(c) === 12) known.set(c, 1); } const at = l.findIndex((c) => !price(c)); const turned = at < 0 ? l : [...l.slice(at), ...l.slice(0, at)]; const lines = []; let run = []; for (const c of [...turned, null]) if (c !== null && price(c) === 1) run.push(c); else { if (run.length) lines.push(run); run = []; }
    const had = d.put.length; d.put.push(...lines.map((cells) => ({ what: 'fence', cells }))); const l2 = asked(w, d).fits.slice(had); if (l2.every((f) => !f.no) && l2.some((f) => f.shut?.includes(near))) return { lines: lines.length, cells: lines.flat().length, inside: l2.find((f) => f.shut?.includes(near)).shut, fell: fell.length }; if (globalThis.TELL) globalThis.TELL(least, best.n, lines, l2); d.put.length = had;
  }
  return null;
}
/** The town of the long rows: up to six houses, a store, a barrel, a sign, two shelters, a campfire, two roads that lead out of it, and a closed fence round all of it. */
export function townOf(w, near, { land = 'l0_0', cut = null, houses = 6 } = {}) {
  for (let far = 9; far <= 21; far += 3) { // as small a town as there are three places for a house in
    const d = empty(land); const n = {}; const at = (what, k, least = 2) => spots(w, d, what, k, near, { far, least }); n.house = at('house', houses, 3); if (n.house < Math.min(3, houses) && far < 21) continue;
    for (const [what, k] of [['store', 1], ['barrel', 1], ['sign', 1], ['shelter', 2], ['fire', 1]]) n[what] = at(what, k); const all = d.put.map((p) => p.at); const wide = Math.max(...all.map((c) => Math.max(Math.abs((c % WIDE) - (near % WIDE)), Math.abs(Math.floor(c / WIDE) - Math.floor(near / WIDE))))) + 2;
    const f = fence(w, d, near, cut, [[wide, wide + 6], [wide, wide + 12], [wide, wide + 20], [5, 34]]); n.fence = f && { lines: f.lines, cells: f.cells, inside: f.inside.length, fell: f.fell, all: d.put.every((p) => !p.at || f.inside.includes(p.what === 'house' ? G.doorOf(p.at) : p.at)) }; if (!f?.inside && far < 21) continue;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]; const one = road(w, d, near, 20, dirs); const two = one && road(w, d, near, 20, dirs.filter((x) => x !== one)); n.road = Number(!!one) + Number(!!two); return { d, n };
  }
}
/** Fells trees in a world before anything is drawn, as a part would. */
export const cutter = (w, land = 'l0_0', bag) => (ids) => G.apply(w, 'hands', ids.map((tree) => ({ do: 'fell', land, tree })), bag);
export const marksOf = (w, d) => asked(w, d).fits.reduce((k, f) => k + f.marks.length, 0);

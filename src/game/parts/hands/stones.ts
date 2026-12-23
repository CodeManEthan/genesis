/* Where a stone lies that somebody can pick up. It follows from the survey alone and is never saved; there is always another. */
import { HIGH, WIDE, type Cell, type LandId, type Survey, type World } from '../../types.ts';
import { apart2, gridOf, hash } from '../../core.ts';
import { doorOf, wallsOf } from '../../land/house.ts';

const found = new WeakMap<Survey, readonly Cell[]>();
const NB = [1, -1, WIDE, -WIDE] as const; const NEAR = 36; // squares of cells: no farther from where somebody begins
/** One cell in ninety of open ground, and three close to where each of the first two begins, on ground they get to without going through what lies between them. By number. */
export function stonesOf(w: World, land: LandId): readonly Cell[] {
  const s = w.lands[land].survey; const had = found.get(s); if (had) return had; const { ground } = gridOf(w, land); const by = (c: Cell): number => hash(`${land}|stone|${c}`);
  const not = new Set<Cell>([...s.trees.map((t) => t[1]), ...Object.values(s.places), ...(s.house === undefined ? [] : [...wallsOf(s.house), doorOf(s.house)])]); const good = (c: Cell): boolean => ground[c] === '.' && !not.has(c);
  const out = new Set<Cell>(); for (let c = 0; c < WIDE * HIGH; c++) if (good(c) && by(c) % 90 === 0) out.add(c);
  for (const from of [s.places.home, s.places.camp]) {
    if (from === undefined) continue; const seen = new Set([from]); const q = [from]; for (let i = 0; i < q.length; i++) for (const d of NB) { const n = q[i] + d; if (!seen.has(n) && apart2(n, from) <= NEAR && '.w'.includes(ground[n] ?? '#')) { seen.add(n); q.push(n); } }
    const three: Cell[] = []; for (const c of q.filter((c) => good(c) && apart2(c, from) >= 5).sort((a, b) => by(a) - by(b) || a - b)) if (three.length < 3 && three.every((o) => apart2(o, c) >= 9)) three.push(c); for (const c of three) out.add(c);
  }
  const l = [...out].sort((a, b) => a - b); found.set(s, l); return l;
}

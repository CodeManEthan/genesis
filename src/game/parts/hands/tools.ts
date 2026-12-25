/* Tools of stone and of iron: how often one can be used, and how quick the work goes with it. */
import type { Effect, Made, Person, Rank, Thing, Tool, World } from '../../types.ts';
import { has, loses } from '../../having.ts';
import { placeOf } from '../../core.ts';

/** The tools that wear out. A bow has no uses to count for now. */
export type Worn = Exclude<Tool, 'bow'>;
type Row = Record<Rank, { uses: number; speed: number }>;
const row = (uses: readonly number[], speed: readonly number[]): Row => Object.fromEntries(uses.map((n, i) => [i + 1, { uses: n, speed: speed[i] }])) as Row;
/* stone, made by hand; then iron, by a blacksmith at level       5    6    7    8    9    10 */
const CUTS /*  axe, spear and pickaxe, in hundredths */ = [100, 150, 154, 158, 162, 166, 170];
const EASES /* hammer and fishing pole               */ = [110, 130, 134, 138, 142, 146, 150];
/** The one table. How often: trees, hunts, loads of iron, pieces built in, loads of fish. There is no fishing pole of stone. */
export const LEVELS: Record<Worn, Row> = {
  axe: row([10, 40, 48, 56, 64, 72, 200], CUTS),
  spear: row([5, 20, 24, 28, 32, 36, 100], CUTS),
  pickaxe: row([8, 32, 38, 45, 51, 58, 160], CUTS),
  mallet: row([24, 96, 115, 134, 154, 173, 480], EASES),
  rod: row([0, 60, 72, 84, 96, 108, 300], EASES),
};
/** By number, for acts that name a tool in their `data`. Add at the end only. */
export const TOOLS: readonly Tool[] = ['axe', 'spear', 'bow', 'pickaxe', 'mallet', 'rod'];
/** What a rank may be: nonsense is stone. */
export const rankOf = (n: unknown): Rank => (Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 7 ? n as Rank : 1);
export const isTool = (x: unknown): x is Tool => TOOLS.includes(x as Tool);
const wearsOut = (x: Tool): x is Worn => x in LEVELS;

/** What is left of a tool they have with them. Null: they have none, or it does not wear. */
export function left(p: Person, tool: Tool): { left: number; of: number; level: Rank } | null {
  if (!has(p, tool) || !wearsOut(tool)) return null; const k = p.kit?.[tool]; const level = k?.level ?? 1; const of = LEVELS[tool][level].uses; return { left: k?.left ?? of, of, level };
}
/** The tool as it goes into a store. */
export const madeOf = (p: Person, what: Tool): Made => { const k = left(p, what); return { what, level: k?.level ?? 1, left: k?.left ?? 1 }; };
/** One use of a tool they have with them. After the last it is gone, and whoever watches is told. */
export function wears(w: World, p: Person, tool: Tool): Effect[] {
  const k = left(p, tool); if (!k) return []; if (k.left > 1) return [{ do: 'person', who: p.id, set: { kit: { ...p.kit, [tool]: { level: k.level, left: k.left - 1 } } } }];
  return [loses(p, tool), { do: 'news', weight: p.by ? 2 : 1, who: [p.id], at: placeOf(w, p), land: p.land, say: { key: 'hands/broke', with: { name: p.name, what: tool } } }];
}
/** How quick somebody is with what they have: the better the tool, the quicker. */
export const quick = (p: Person, tool: Worn): number => (has(p, tool) ? LEVELS[tool][p.kit?.[tool]?.level ?? 1].speed : 100);
/** Which one of a kind is taken out of a store: the best, and of these the one that is most worn, so that they are used up one after another. -1: there is none. */
export function bestIn(x: Thing, what: Tool): number { let b = -1; x.tools?.forEach((m, i) => { const o = x.tools![b]; if (m.what === what && (!o || m.level > o.level || (m.level === o.level && m.left < o.left))) b = i; }); return b; }

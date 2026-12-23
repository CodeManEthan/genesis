/* Tools of stone and of iron: how often one can be used, and how quick the work goes with it. */
import type { Effect, Made, Person, Thing, Tool, World } from '../../types.ts';
import { has, loses } from '../../having.ts';
import { placeOf } from '../../core.ts';

/** The tools that wear out. A bow has no uses to count for now. */
export type Worn = 'axe' | 'spear';
/** Level 1 is stone and made by hand, level 2 iron, which nobody makes yet. `uses`: trees or hunts; `speed` in hundredths. */
export const LEVELS: Record<Worn, Record<1 | 2, { uses: number; speed: number }>> = {
  axe: { 1: { uses: 10, speed: 100 }, 2: { uses: 40, speed: 150 } },
  spear: { 1: { uses: 5, speed: 100 }, 2: { uses: 20, speed: 150 } },
};
/** By number, for acts that name a tool in their `data`. Add at the end only. */
export const TOOLS: readonly Tool[] = ['axe', 'spear', 'bow'];
export const isTool = (x: unknown): x is Tool => TOOLS.includes(x as Tool);
const wearsOut = (x: Tool): x is Worn => x in LEVELS;

/** What is left of a tool they have with them. Null: they have none, or it does not wear. */
export function left(p: Person, tool: Tool): { left: number; of: number; level: 1 | 2 } | null {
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

import type { GenesisMap } from '../../types.ts';
import { apart2 } from '../core.ts';
import type { Survey } from '../types.ts';
import { toCell } from './survey.ts';

/** Scenery that says somebody lives here already. */
const TAME = new Set(['rowboat', 'jetty', 'crop', 'sheep', 'fenceL', 'fenceR', 'drystoneL', 'drystoneR', 'stump']);
/** The land as it is drawn: the map the survey measured, with nobody on it. Houses, stores and fires are things, drawn by their parts. */
export function wildMap(m: GenesisMap, s: Survey): GenesisMap {
  const kept = new Set(s.trees.map(([id]) => id)); const rooms = [s.places.home, s.places.landing, s.places.over, s.places.camp, s.house].filter((c) => c !== undefined);
  return {
    ...m, sites: [{ ...m.sites[0], buildings: [], props: [] }], roads: [], bridges: [], fords: [], ferry: null, chests: [],
    trees: m.trees.filter((t) => kept.has(Number(t.id.slice(2)))),
    scatter: m.scatter.filter((p) => !TAME.has(p.kind) && rooms.every((c) => apart2(toCell(p.gx, p.gy), c) > 5)),
  };
}

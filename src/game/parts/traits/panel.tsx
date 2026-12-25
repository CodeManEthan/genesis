import { offers } from '../../offers.ts';
import type { Panel, PanelProps } from '../../page/types.ts';
import type { PersonId } from '../../types.ts';
import { TRAIT } from '../../page/words.ts';
import { ABOUT, goodAt } from './words.ts';

/** Of somebody: what they are like, what comes of it, what it costs and how it grows. The level is a number; the points are never shown. */
function Nature({ v, picked }: PanelProps) {
  const p = v.w.people[picked as PersonId]; if (!p) return null; const level = offers.traits.level(v.w, p.id); const a = ABOUT[p.trait];
  return (
    <dl className="gl gw-rest">
      <div><dt>Nature</dt><dd>{[`${TRAIT[p.trait].name}, level ${level}`, ...goodAt(p.trait, level, v.w.rules, offers.jobs.level(v.w, p.id, 'leader'))].join('. ')}</dd></div>
      <div><dt>But</dt><dd>{a.price}</dd></div>
      <div><dt>Level goes up</dt><dd>{a.grows}</dd></div>
    </dl>
  );
}
export const panels: Panel[] = [{ slot: 'card', Show: Nature, css: '' }];

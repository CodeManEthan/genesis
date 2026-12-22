import { offers } from '../../offers.ts';
import type { Panel, PanelProps } from '../../page/types.ts';
import type { PersonId } from '../../types.ts';
import { ABOUT, LIKE, goodAt } from './words.ts';

/** Of somebody: what they are like, what comes of it, what it costs and how it grows. How far along they are is seen on them and never counted out. */
function Nature({ v, picked }: PanelProps) {
  const p = v.w.people[picked as PersonId]; if (!p) return null; const level = offers.traits.level(v.w, p.id); const a = ABOUT[p.trait];
  return (
    <dl className="gl">
      <div><dt>Nature</dt><dd>{LIKE[p.trait][level - 1]}, with {a.sign}. Grows {a.grows}</dd></div>
      <div><dt>Good at</dt><dd>{goodAt(p.trait, level, v.w.rules).join('. ')}</dd></div>
      <div><dt>Price</dt><dd>{a.price}</dd></div>
    </dl>
  );
}
export const panels: Panel[] = [{ slot: 'card', Show: Nature, css: '' }];

import { isGrown, thingsOf } from '../../core.ts';
import { GOODS, type Good, type Person, type ThingId, type Town } from '../../types.ts';
import type { Panel, PanelProps } from '../../page/types.ts';
import { goodName, single } from '../../page/words.ts';
import { fare, larderOf, pileOf } from './larder.ts';

const BEHIND = ['has eaten', 'one meal behind', '2 meals behind', '3 meals behind', '4 meals behind'] as const;
/** Health and hunger of whoever is picked. */
function Body({ v, picked }: PanelProps) {
  const p = v.w.people[picked as Person['id']]; if (!p) return null; const h = Math.max(0, Math.min(10, p.health));
  return (
    <dl className="gl">
      <div><dt>Health</dt><dd><span className="gl-bar" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < h ? (h <= 2 ? 'on low' : h <= 6 ? 'on mid' : 'on') : ''} />)}</span><span>{h} of 10{p.down !== null ? ', cannot walk' : h <= 6 ? ', slow' : ''}</span></dd></div>
      <div><dt>Food</dt><dd>{BEHIND[p.hunger]}{p.hunger ? ', so slower' : ''}</dd></div>
{p.rep > 0 && <div><dt>Known for</dt><dd>{p.rep} good {p.rep === 1 ? 'deed' : 'deeds'}</dd></div>}
      {!isGrown(v.w, p) && <div><dt>Still</dt><dd>a child</dd></div>}
    </dl>
  );
}
/** What a town, or the pile at the camp, has to eat, and what goes in a day. Never how long it would last. */
function Food({ v, picked }: PanelProps) {
  const x = v.w.things[picked as `x${number}`]; const t: Town | undefined = v.w.towns[picked as Town['id']] ?? Object.values(v.w.towns).find((q) => q.store === x?.id) ?? (x?.id === pileOf(v.w) && x.town ? v.w.towns[x.town] : undefined); if (!t) return null; const st = v.w.things[x?.id ?? t.store]; const own = !x || x.id === t.store; const l0 = larderOf(v.w, (st?.id ?? t.store) as ThingId); const l = GOODS.filter((g) => st?.holds?.[g]);
  const heaps = thingsOf(v.w, t.land).filter((h) => h.town === t.id && h.kind === 'hands/heap').length;
  return (
    <dl className="gl">
      <div><dt>To eat</dt><dd>{l0 && fare(l0)}</dd></div>
      <div><dt>In store</dt><dd>{l.length ? single(l.map((g: Good) => `${st!.holds![g]} ${goodName(g)}`).join(', ')) : 'nothing yet'}</dd></div>
      {own && heaps > 0 && <div><dt>Outside</dt><dd>{heaps} {heaps === 1 ? 'pile' : 'piles'}</dd></div>}
    </dl>
  );
}
const css = `
.gl { margin: 0; display: grid; gap: 4px; } .gl > div { display: flex; gap: 10px; align-items: baseline; } .gl dt { flex: 0 0 84px; color: #5f5872; } .gl dd { margin: 0; flex: 1; display: flex; flex-wrap: wrap; gap: 0 8px; align-items: center; }
.gl-bar { display: inline-flex; gap: 2px; } .gl-bar i { width: 7px; height: 12px; border-radius: 2px; background: #d8cfc0; } .gl-bar i.on { background: #2f7f68; } .gl-bar i.mid { background: #c9862a; } .gl-bar i.low { background: #b3372f; }
`;
export const panels: Panel[] = [{ slot: 'card', Show: Body, css }, { slot: 'town', Show: Food, css: '' }];

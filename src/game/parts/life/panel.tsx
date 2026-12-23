import { isGrown, stock, storesOf, thingsOf } from '../../core.ts';
import type { Person, ThingId, World } from '../../types.ts';
import { INSIDE_CSS, Inside, Row } from '../../page/Inside.tsx';
import { townAt } from '../../page/towns.ts';
import type { Panel, PanelProps } from '../../page/types.ts';
import { holdings } from '../../page/words.ts';
import { TIMES, eatersOf, eats, fare, larderOf, twice } from './larder.ts';

const BEHIND = ['has eaten', 'one meal behind', '2 meals behind', '3 meals behind', '4 meals behind'] as const;
/** Health and hunger of whoever is picked. */
function Body({ v, picked }: PanelProps) {
  const p = v.w.people[picked as Person['id']]; if (!p) return null; const h = Math.max(0, Math.min(10, p.health));
  return (
    <dl className="gl">
      <div><dt>Health</dt><dd><span className="gl-bar" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < h ? (h <= 2 ? 'on low' : h <= 6 ? 'on mid' : 'on') : ''} />)}</span><span>{h} of 10{p.down !== null ? ', cannot walk' : h <= 6 ? ', slow' : ''}</span></dd></div>
      <div><dt>Food</dt><dd>{BEHIND[p.hunger]}{p.hunger ? ', so slower' : twice(v.w as World, p) ? `, ${TIMES[eats(v.w as World, p)]} at dawn` : ''}</dd></div>
      {twice(v.w as World, p) && <div className="gw-rest"><dt>At dawn</dt><dd>eats {TIMES[eats(v.w as World, p)]}, {twice(v.w as World, p)}</dd></div>}
{p.rep > 0 && <div><dt>Known for</dt><dd>{p.rep} good {p.rep === 1 ? 'deed' : 'deeds'}</dd></div>}
      {!isGrown(v.w, p) && <div><dt>Still</dt><dd>a child</dd></div>}
    </dl>
  );
}
/** What a camp or a town has to eat, and what goes in a day: never how long it would last. Of a basket or a store first what is in that one, for there may be several, and then all of them together. */
function Food(o: PanelProps) {
  const w = o.v.w as World; const t = townAt(w, o.picked); if (!t) return null; const x = w.things[o.picked as ThingId]; const l = larderOf(w, t.id); const n = storesOf(w, t.id).length;
  const heaps = thingsOf(w, t.land).filter((h) => h.town === t.id && h.kind === 'hands/heap').length; const all = holdings(stock(w, t.id)); const more = eatersOf(w, t.id).filter((p) => eats(w, p) > 1);
  return (
    <>{x && <Inside x={x} {...o} />}
      <dl className="gl">
        <Row is="To eat">{l && fare(l)}</Row>
        {more.length > 0 && <Row is="At dawn">{more.slice(0, 3).map((p) => `${p.name} eats ${TIMES[eats(w, p)]}, ${twice(w, p)}`).join('. ')}{more.length > 3 ? `. ${more.length - 3} others eat more than one too` : ''}</Row>}
        {(!x || n > 1) && <Row is={x ? 'In all' : 'Kept'}>{all || 'nothing yet'}{n > 1 ? `, in ${n} places` : ''}</Row>}
        {!x && !n && <Row is="Basket">none yet. Everybody keeps what is in their hands</Row>}
        {heaps > 0 && <Row is="Outside">{heaps} {heaps === 1 ? 'pile' : 'piles'}</Row>}
      </dl></>
  );
}
const css = `
.gl { margin: 0; display: grid; gap: 4px; } .gl > div { display: flex; gap: 10px; align-items: baseline; } .gl dt { flex: 0 0 84px; color: #5f5872; } .gl dd { margin: 0; flex: 1; display: flex; flex-wrap: wrap; gap: 0 8px; align-items: center; }
.gl-bar { display: inline-flex; gap: 2px; } .gl-bar i { width: 7px; height: 12px; border-radius: 2px; background: #d8cfc0; } .gl-bar i.on { background: #2f7f68; } .gl-bar i.mid { background: #c9862a; } .gl-bar i.low { background: #b3372f; }
`;
export const panels: Panel[] = [{ slot: 'card', Show: Body, css: css + INSIDE_CSS }, { slot: 'town', Show: Food, css: '' }];

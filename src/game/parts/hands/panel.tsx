import { carries, fills, loads } from '../../core.ts';
import { GOODS, type Goods, type Person } from '../../types.ts';
import type { Panel, PanelProps } from '../../page/types.ts';
import { goodName, single } from '../../page/words.ts';

const HAND: Record<NonNullable<Person['hand']>, string> = { axe: 'an axe', spear: 'a spear', torch: 'a torch', basket: 'a basket', line: 'a fishing line', mallet: 'a hammer', bow: 'a bow', sack: 'a sack' };
const WEAR: Record<NonNullable<Person['wear']>, string> = { hide: 'leather', pelt: 'a fur', coat: 'a coat' }; const BACK: Record<NonNullable<Person['back']>, string> = { pack: 'a backpack', yoke: 'a water pole' };
const has = (g: Goods | undefined): string => single(GOODS.filter((k) => g?.[k]).map((k) => `${g![k]} ${goodName(k)}`).join(', '));
/** What somebody has on them, and what is in their arms. */
function Gear({ v, picked }: PanelProps) {
  const p = v.w.people[picked as Person['id']]; if (!p) return null; const gear = [p.hand && HAND[p.hand], ...(p.belt ?? []).map((t) => `${HAND[t]} on the belt`), p.back && BACK[p.back], p.wear && WEAR[p.wear], p.pulls && 'a cart'].filter(Boolean).join(', ');
  return (
    <dl className="gl">
      <div><dt>Carrying</dt><dd>{has(p.load) || 'nothing'} · {fills(p.load)} of {carries(v.w, p)}</dd></div>
      {gear && <div><dt>Has</dt><dd>{gear}</dd></div>}
    </dl>
  );
}
/** What a heap, a cart or a fire has to say for itself. */
function Holds({ v, picked }: PanelProps) {
  const x = v.w.things[picked as `x${number}`]; if (!x || (!x.kind.startsWith('hands/') && x.kind !== 'life/store')) return null; const left = x.light ? (x.light.to < 0 ? 1 : x.light.to - v.w.t) : 0;
  return (
    <dl className="gl">
      {x.kind === 'hands/fire' && <div><dt>Burning</dt><dd>{left > 600 ? 'high' : left > 0 ? 'low, it needs wood' : 'out, it can be lit again'}</dd></div>}
      {x.kind === 'hands/path' && <div><dt>Ground</dt><dd>a cart can go through here</dd></div>}
      {(x.holds || x.room) && <div><dt>Holds</dt><dd>{has(x.holds) || 'nothing'}{x.room ? ` · ${loads(x.holds ?? {})} of ${x.room}` : ''}</dd></div>}
      {x.puller && <div><dt>Pulled by</dt><dd>{v.w.people[x.puller]?.name}</dd></div>}
    </dl>
  );
}
export const panels: Panel[] = [{ slot: 'card', Show: Gear, css: '' }, { slot: 'card', Show: Holds, css: '' }];

import { bears } from '../../core.ts';
import { offers as ask } from '../../offers.ts';
import type { Person, Tool, World } from '../../types.ts';
import { Holding, Inside, Row, toolLine } from '../../page/Inside.tsx';
import type { Panel, PanelProps } from '../../page/types.ts';

const HAND: Record<NonNullable<Person['hand']>, string> = { axe: 'an axe', spear: 'a spear', torch: 'a torch', basket: 'a basket', line: 'a fishing line', mallet: 'a hammer', bow: 'a bow', sack: 'a sack' };
const WEAR: Record<NonNullable<Person['wear']>, string> = { hide: 'leather', pelt: 'a fur', coat: 'a coat' }; const BACK: Record<NonNullable<Person['back']>, string> = { pack: 'a backpack', yoke: 'a water pole' };
const TOOLS: readonly Tool[] = ['axe', 'spear', 'bow']; const isTool = (t: string | null): t is Tool => TOOLS.includes(t as Tool);
/** What somebody has on them, and what is in their arms. */
function Gear({ v, picked }: PanelProps) {
  const p = v.w.people[picked as Person['id']]; if (!p) return null; const tools = TOOLS.filter((t) => p.hand === t || p.belt?.includes(t)); const gear = [p.hand && !isTool(p.hand) && HAND[p.hand], p.back && BACK[p.back], p.wear && WEAR[p.wear], p.pulls && 'a cart'].filter(Boolean).join(', ');
  return (
    <dl className="gl">
      <Holding is={p.back === 'pack' ? 'Backpack' : p.hand === 'sack' ? 'Sack' : 'Hands'} of={p.load} room={bears(v.w as World, p)} />
      {tools.length > 0 && <Row is="Tools">{tools.map((t) => <span key={t} className="gl-line">{toolLine(t, ask.hands.left(p, t))}</span>)}</Row>}
      {gear && <Row is="Has">{gear}</Row>}
    </dl>
  );
}
/** What a heap, a cart or a fire has to say for itself. */
function Holds(o: PanelProps) {
  const { v, picked } = o;
  const x = v.w.things[picked as `x${number}`]; if (!x || !x.kind.startsWith('hands/')) return null; const left = x.light ? (x.light.to < 0 ? 1 : x.light.to - v.w.t) : 0;
  return (
    <>{(x.holds || x.room) && <Inside x={x} {...o} />}<dl className="gl">
      {x.kind === 'hands/fire' && <div><dt>Burning</dt><dd>{left > 600 ? 'high' : left > 0 ? 'low, it needs wood or sticks' : 'out, it can be lit again'}</dd></div>}
      {x.kind === 'hands/path' && <div><dt>Ground</dt><dd>a cart can go through here</dd></div>}
            {x.puller && <div><dt>Pulled by</dt><dd>{v.w.people[x.puller]?.name}</dd></div>}
    </dl></>
  );
}
export const panels: Panel[] = [{ slot: 'card', Show: Gear, css: '.gl-line { display: block; flex: 1 1 100%; }' }, { slot: 'card', Show: Holds, css: '' }];

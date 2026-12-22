import type { Panel, PanelProps } from '../../page/types.ts';
import { peopleIn, steered } from '../../core.ts';
import type { ThingId, World } from '../../types.ts';
import { HITS, costs, fieldsBy, lieOf, openLine, plotOf } from './rules.ts';

const Row = ({ is, children }: { is: string; children: React.ReactNode }) => <div><dt>{is}</dt><dd>{children}</dd></div>;
/** Of the boar: what he is at, and every way of dealing with him beside what it costs. Leaving him be is the first. */
function Card({ v, picked, words }: PanelProps) {
  const w = v.w as World; const x = w.things[picked as ThingId]; if (x?.kind === 'boar/bush') return <dl className="gl"><Row is="Berries">{Number(x.n.left) ? `${x.n.left} ${Number(x.n.left) === 1 ? 'picking' : 'pickings'} on it, two loads each` : 'picked bare. They grow back a little at a time'}</Row></dl>;
  if (x?.kind !== 'boar/boar' || x.n.is === 'down' || x.n.is === 'run') return null; const say = (key: string, more?: Record<string, number>): string => words({ key: `boar/${key}`, ...(more ? { with: more } : {}) }); const { state } = plotOf(w, x.land); const me = steered(w)[0] ?? v.me; const hits = Number(x.n.hits); const is = x.n.is === 'walk' ? 'eat' : String(x.n.is);
  const k = lieOf(w, x.land); const h = me ? costs(me) : 1; const ways: [string, string][] = [['leave', say(state === 0 && k && fieldsBy(w, x.land, k).length ? 'cost-leave-field' : 'cost-leave')], ['feed', say('cost-feed')]]; if (state === 0) ways.push(['fence', say('cost-fence', { n: openLine(w, x.land).length })]); ways.push(['spear', say('cost-spear', { n: HITS - hits, h })], ['torch', hits >= 2 ? say('cost-torch-now') : say('cost-torch', { n: 2 - hits, h })]); if (peopleIn(w, x.land).some((p) => p.hand === 'bow')) ways.push(['bow', say('cost-bow')]);
  return <><p>{say(is === 'stand' && state === 1 ? 'card-fenced' : `card-${is}`)}</p><dl className="gl boar-ways">{ways.map(([k, cost]) => <Row key={k} is={say(`way-${k}`)}>{cost}</Row>)}</dl></>;
}
export const panels: Panel[] = [{ slot: 'card', Show: Card, css: '.boar-ways dt { font-weight: 700; } .boar-ways > div { display: block; padding: 1px 0; } .boar-ways dd { margin: 0; }' }];

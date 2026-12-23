import type { Panel, PanelProps } from '../../page/types.ts';
import { peopleIn, placeOf, steered } from '../../core.ts';
import type { ThingId, World } from '../../types.ts';
import { HITS, costs, edgeFor, fieldsBy, lieOf, openLine, plotOf } from './rules.ts';
import { text } from './words.ts';

const Row = ({ is, as, children }: { is: string; as?: string; children: React.ReactNode }) => <div className={as}><dt>{is}</dt><dd>{children}</dd></div>;
/** Of the boar: what he is at, and every way of dealing with him beside what it costs. Leaving him be is the first. */
function Card({ v, picked, words }: PanelProps) {
  const w = v.w as World; const x = w.things[picked as ThingId]; if (x?.kind === 'boar/bush') return <dl className="gl"><Row is="Berries">{Number(x.n.left) ? `${x.n.left} ${Number(x.n.left) === 1 ? 'time' : 'times'} to pick, two loads each` : 'none left. They grow back bit by bit'}</Row></dl>;
  if (x?.kind !== 'boar/boar' || x.n.is === 'down' || x.n.is === 'run') return null; const say = (key: string, more?: Record<string, number>): string => words({ key: `boar/${key}`, ...(more ? { with: more } : {}) }); const { state } = plotOf(w, x.land); const me = steered(w)[0] ?? v.me; const hits = Number(x.n.hits); const is = x.n.is === 'walk' ? 'eat' : String(x.n.is);
  const k = lieOf(w, x.land); const h = me ? costs(me) : 1; const ways: [string, string][] = [['leave', say(state === 0 && k && fieldsBy(w, x.land, k).length ? 'cost-leave-field' : 'cost-leave')], ['feed', say('cost-feed')]]; if (state === 0) ways.push(['fence', say('cost-fence', { n: openLine(w, x.land).length })]); ways.push(['spear', say('cost-spear', { n: HITS - hits, h })], ['torch', hits >= 2 ? say('cost-torch-now') : say('cost-torch', { n: 2 - hits, h })]); if (peopleIn(w, x.land).some((p) => p.hand === 'bow')) ways.push(['bow', say('cost-bow')]);
  return <><p>{say(is === 'stand' && state === 1 ? 'card-fenced' : `card-${is}`)}</p><dl className="gl boar-ways">{ways.map(([k]) => <Row key={k} as="gw-brief" is={say(`way-${k}`)}>{say(k === 'torch' && hits >= 2 ? 'brief-torch-now' : `brief-${k}`, { n: k === 'fence' ? openLine(w, x.land).length : k === 'torch' ? 2 - hits : HITS - hits, h })}</Row>)}{ways.map(([k, cost]) => <Row key={`${k}+`} as="gw-rest" is={say(`way-${k}`)}>{cost}</Row>)}</dl></>;
}
/** Never right up to him, only to the edge of his ground. */
const go: Panel['go'] = (v, picked) => {
  const w = v.w as World; const x = w.things[picked as ThingId]; if (x?.kind !== 'boar/boar' || x.n.is === 'down' || x.n.is === 'run') return undefined; const me = steered(w)[0]; const at = me && me.down === null && me.land === x.land ? edgeFor(w, me) : null; return at === null || at === placeOf(w, me) ? null : { to: at, say: text['to-the-edge'] };
};
export const panels: Panel[] = [{ slot: 'card', Show: Card, go, css: '.boar-ways { gap: 5px; margin-top: 6px; } .gw-card:not(.all) .boar-ways > .gw-rest, .gw-card.all .boar-ways > .gw-brief { display: none; } .boar-ways > div { display: block; line-height: 1.3; } .boar-ways dt { display: inline; font-weight: 700; margin-right: 6px; } .boar-ways dd { display: inline; margin: 0; font-size: 15px; }' }];

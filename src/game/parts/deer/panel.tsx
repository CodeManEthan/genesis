import { apart2, isDark, isGrown, litAt, pathOf, placeOf, reach, sideOf, stand, steered } from '../../core.ts';
import { armed } from '../../having.ts';
import type { Panel, PanelProps } from '../../page/types.ts';
import type { Thing, ThingId, World } from '../../types.ts';
import { whereAt } from './rules.ts';
import { text } from './words.ts';

const deerOf = (w: World, picked: PanelProps['picked']): Thing | null => { const x = w.things[picked as ThingId]; return x?.kind === 'deer/deer' && !x.n.down ? x : null; };
const Row = ({ is, children }: { is: string; children: React.ReactNode }) => <div><dt>{is}</dt><dd>{children}</dd></div>;
/** What it does now, and how to get near it. */
function Card({ v, picked, words }: PanelProps) {
  const w = v.w as World; const x = deerOf(w, picked); if (!x) return null; const say = (key: string): string => words({ key: `deer/${key}` }); const { pose, c } = whereAt(w, x); const me = steered(w)[0]; if (isDark(w.t) && !litAt(w, x.land, c)) return <p>{say('card-dark')}</p>;
  const over = me && me.land === x.land && sideOf(w, x.land, placeOf(w, me)) !== sideOf(w, x.land, c); return <><p>{say(over ? 'card-over' : `card-${pose}`)}</p><dl className="gl deer-ways"><Row is={say('way-near')}>{say('near-does')}{me && armed(me) ? ` ${say('near-sneak')}` : ''}</Row><Row is={say('way-fast')}>{say('fast-does')}</Row><Row is={say('way-get')}>{say('get-does')}</Row></dl>{me && !armed(me) && <p>{say('needs-spear')}</p>}</>;
}
/** As far as they do not hear anybody, and no further. */
const go: Panel['go'] = (v, picked) => {
  const w = v.w as World; const x = deerOf(w, picked); if (!x) return undefined; const me = steered(w)[0]; if (!me || me.down !== null || me.land !== x.land || !isGrown(w, me)) return null; const at = placeOf(w, me); const { c: spot, pose } = whereAt(w, x); const c = stand(w, x.land, spot);
  if (pose === 'run' || apart2(at, c) <= 196 || sideOf(w, x.land, at) !== sideOf(w, x.land, c) || !reach(w, x.land, at, c)) return null; const to = pathOf(w, x.land, at, c, 'foot').cells.find((q) => apart2(q, c) <= 182); return to === undefined || to === at ? null : { to, say: text['go-near'] };
};
export const panels: Panel[] = [{ slot: 'card', Show: Card, go, css: '.deer-ways { gap: 5px; margin-top: 6px; } .deer-ways > div { display: block; line-height: 1.3; } .deer-ways dt { display: inline; font-weight: 700; margin-right: 6px; } .deer-ways dd { display: inline; margin: 0; font-size: 15px; }' }];

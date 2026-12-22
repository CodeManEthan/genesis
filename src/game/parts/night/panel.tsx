import { isDark, litAt, placeOf } from '../../core.ts';
import type { Panel, PanelProps } from '../../page/types.ts';
import { isCold, torchLeft } from './rules.ts';

/** What a post has to say about its light, and somebody about theirs, about the dark and about being wet. */
function Glow({ v, picked }: PanelProps) {
  const x = v.w.things[picked as `x${number}`]; const p = v.w.people[picked as `p${number}`]; const post = x?.kind === 'night/post' ? x : null; const rows: [string, string][] = [];
  if (post) { const left = (post.light?.to ?? 0) - v.w.t; rows.push(['Light', left > 0 ? `${left > 600 ? 'high' : 'low'}, with ${post.n.oil ? 'oil' : 'wood'}` : 'out, it can be lit again']); }
  if (p && p.down === null) {
    const left = torchLeft(v.w, p); const dark = isDark(v.w.t);
    if (p.hand === 'torch') rows.push(['Torch', left > 600 ? 'high' : 'low']);
    else if (dark && p.plan?.steps[0]?.do !== 'sleep' && !litAt(v.w, p.land, placeOf(v.w, p))) rows.push(['Light', 'none, so walking and work are slower']);
    if (p.wetTo > v.w.t) rows.push(['Wet', isCold(v.w, p) ? 'and cold, a fire dries and warms' : 'a fire dries']);
  }
  return rows.length ? <dl className="gl">{rows.map(([k, t]) => <div key={k}><dt>{k}</dt><dd>{t}</dd></div>)}</dl> : null;
}
export const panels: Panel[] = [{ slot: 'card', Show: Glow, css: '' }];

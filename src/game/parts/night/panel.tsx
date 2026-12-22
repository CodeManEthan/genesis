import type { Panel, PanelProps } from '../../page/types.ts';
import { torchLeft } from './rules.ts';

/** What a post, or somebody with a torch, has to say about their light. */
function Glow({ v, picked }: PanelProps) {
  const x = v.w.things[picked as `x${number}`]; const p = v.w.people[picked as `p${number}`]; const post = x?.kind === 'night/post' ? x : null; if (!post && p?.hand !== 'torch') return null;
  const left = post ? (post.light?.to ?? 0) - v.w.t : torchLeft(v.w, p);
  return (
    <dl className="gl">
      <div><dt>{post ? 'Burning' : 'Torch'}</dt><dd>{left > 600 ? 'high' : left > 0 ? 'low' : 'out, it can be lit again'}{post && left > 0 ? (post.n.oil ? ', with oil' : ', with wood') : ''}</dd></div>
    </dl>
  );
}
export const panels: Panel[] = [{ slot: 'card', Show: Glow, css: '' }];

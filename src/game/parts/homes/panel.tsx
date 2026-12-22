import { peopleIn } from '../../core.ts';
import type { Panel, PanelProps } from '../../page/types.ts';

/** Until the homes part takes this over: the beds of a house, and who is asleep in it. */
function House({ v, picked }: PanelProps) {
  const x = v.w.things[picked as `x${number}`]; if (x?.kind !== 'homes/house') return null; const in_ = peopleIn(v.w, x.land).filter((p) => { const s = p.plan?.steps[0]; return s?.do === 'sleep' && s.at === x.id; });
  return <dl className="gl"><div><dt>Beds</dt><dd>{x.beds ?? 0}</dd></div>{in_.length > 0 && <div><dt>Asleep here</dt><dd>{in_.map((p) => p.name).join(', ')}</dd></div>}</dl>;
}
export const panels: Panel[] = [{ slot: 'card', Show: House, css: '' }];

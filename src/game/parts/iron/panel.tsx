import type { Panel, PanelProps } from '../../page/types.ts';
import type { ThingId } from '../../types.ts';
import { ROCKS, loadsIn } from './rocks.ts';

/** How much is left in a rock, and what it takes. */
function Rock({ v, picked, words }: PanelProps) {
  const x = v.w.things[picked as ThingId]; if (x?.kind !== 'iron/rock' || !loadsIn(x)) return null;
  return <><dl className="gl"><div><dt>Iron in it</dt><dd>{words({ key: 'iron/left', with: { n: loadsIn(x), all: ROCKS.loads } })}</dd></div></dl><p>{words({ key: 'iron/what' })}</p><p>{words({ key: 'iron/heavy' })}</p></>;
}
export const panels: Panel[] = [{ slot: 'card', Show: Rock, css: '' }];

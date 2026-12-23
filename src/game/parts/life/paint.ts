import { feeds } from '../../core.ts';
import type { Painter, Stamp } from '../../page/types.ts';
import { pxOfTile } from '../../page/ground.ts';
import { crammed } from '../../page/towns.ts';
import { basketPic, storePic } from './art.ts';

export const painters: Painter[] = [{
  kinds: ['life/store'],
  things: (v, x): Stamp[] => { const { gx, gy } = v.at(x.at); const [px, py] = pxOfTile(gx, gy); return [{ pic: x.n.basket ? basketPic(x.holds ?? {}, crammed(x), x.tools?.length) : storePic(x.holds ?? {}, crammed(x)), x: px, y: py }]; },
  person: (v, p) => {
    if (p.down !== null) return { act: 'down', moving: false, load: undefined, torch: undefined, spear: undefined };
    const s = p.plan?.steps[0]; if (s?.do === 'act' && s.act.kind === 'life/carry') return { load: 'sack' };
    if (!p.plan && p.ate < 0 && feeds(p.load) === 0) return {}; if (p.hunger >= 3 && !p.plan && !p.mask) return { act: 'tired' }; return {};
  },
}];

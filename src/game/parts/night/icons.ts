import { FLAME, LOGS, POST, TORCH, icon } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';
import { postPic } from './art.ts';

const STICKS = ['..R', '.RuR.R', '.RyuRR', '..RyR', '..kpk', '...kwk.kk', '....kwkpk', '..kk.kwkk', '..kwkkpwk', '...kwkkkkk', '....kypyyk', '.....kyyyk', '....kwkkwkk', '...kwk..kwwk', '..kwk....kkwk', '..kk.......kk'];
const OUT = ['....s....s', '...s....s', '....s....s', '.....s..s', '......s..s', '.....s..s', '......s', '..........a', '....x...aA.a', '...xSxx.aa.aA', '..xSxjSx...aa', '.kk.xjjxx..kk', '.kpkkkkkkkkpk', '..kwwwwwwwwk', '.kpkkddddkkpk', '.kk........kk'];
const SNUFF = ['.....s', '......s', '.....s', '......s', '.....s', '....zzzz', '....zNNz', '....zNNz', '....kddk', '.....kwk', '.....kwk', '.....kwk', '.....kwk', '.....kwk', '.....kwk', '......k'];
const LOG = ['', '', '', '', '', '', '........zz', '.......zyyz', '......zyyyyz', '......zzyyzz', '.......zzzz', '.......kkkkkk', '......kpkwwwwk', '......kpkllllk', '......kpkwwwwk', '.......kkkkkk'];

export const icons: Icons = {
  'night/torch': icon('torch', TORCH), 'night/sticks': icon('sticks', STICKS), 'night/douse': icon('douse', SNUFF), 'night/out': icon('out', OUT), 'night/feed': icon('feed', FLAME, LOGS),
  'night/post': icon('post', POST.map((r) => (r ? `....${r}` : r))), 'night/fill': icon('fill', POST, LOG), 'night/post here': postPic('high', 0, false),
};

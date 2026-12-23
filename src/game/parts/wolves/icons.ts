import { AXE, SPEAR, icon } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';

const BASKET = ['......R', '.....RR..R', '..R.RuuRRR', '..RRuyyuRR', '...RuyYyuR', '.kkkkkkkkkkk', '.kjikjikjijk', '..kjikjikjk', '..kkkkkkkkk', '....kkkkk', '.....kjk', '.....kjk', '....kjkjk', '...kjk.kjk', '..kjk...kjk', '..kk.....kk'];
const LOG = ['', '', '', '', '', '', '', '', '', '', '', '.......kkkkkkk', '......kpkwwwwwk', '......kpklllllk', '......kpkwwwwwk', '.......kkkkkkk'];
const DEN = ['', '', '', '.....xxxxxx', '...xxLLssssxx', '..xLssssssSSSx', '.xLssxnnnnxSSSx', '.xssxnnnnnnxSSx', 'xLsxnnnnnnnnxSSx', 'xssxnnnnnnnnxSSx', 'xssxnnnnnnnnxSSx', 'xsSxnnnnnnnnxSSx', 'xxxxnnnnnnnnxxxx', '.geggeggegggegg'];
const SMOKE = ['..L....L', '.LsL..LsL.L', '..LsLLsLsLsL', '....LsLLLsL', '.....LsLsL', '......LsLsL', '......RLsL', '.....RRuR', '.....RuyuR', '....RuyYyR', '.....kkkkkk'];
const STONES = ['', '', '', '', '', '', '....LLLLLLL', '...LsSLssSx', '...LSSxLSSx', '..LLLLxLLLLx', '..LssSxLssSSx', '..LsSSxLsSSSx', '..xxxxxxxxxxx'];
const WOLF = ['', '', '..j.j', '.jMjMj', '.jMMMMj', 'jMzMMMj....jj', 'jWWMMMMjjjjMMj', '.jjMMMMMMMMMj', '..jMMMMMMMMj', '..jVMMMMMVMj', '..jVjjjjjVMj', '..jV.jV..jVj', '..jV.jV..jVj', '..jj.jj..jjj'];
const GREAT = ['....HHHHH', '..HHGGGGGHH', '.HGGGHGGGGgH', 'HGGGGGGGGgGgH', 'HGHGGGGHGGggH', 'HGGGGGGGGggHH', '.HgGgHGGgggH', '..HHgggggHH', '....kwwdk', '....kwwdk', '....kwwdk', '....kwwdk', '...kkwwddk', '..kwwkwdkddk', '..kk.kkk.kk'];

export const icons: Icons = {
  'wolves/post': icon('basket', BASKET), 'wolves/fill': icon('basket-fill', BASKET, LOG), 'wolves/lay': icon('basket-wood', LOG), 'wolves/smoke': icon('smoke', DEN, SMOKE), 'wolves/hunt': icon('wolf-hunt', WOLF, SPEAR.map((r) => (r ? `.${r}` : r))), 'wolves/block': icon('block', DEN, STONES), 'wolves/fell': icon('great', GREAT, AXE.map((r, i) => (i > 3 ? `....${r}` : '').slice(0, 16))),
  'wolves/wear': icon('pelt', ['', '....jj...jj', '...jMMj.jMMj', '..jMMVMjMVMMj', '..jMVMMyMMVMVj', '.jMMVMMjMMMVVj', '.jMVMMMjMVMMMj', '.jMMMMVjMMVMMj', '.jMVMMMjMMMMVj', '.jMMMVMjMVMMMj', '.jVMMMMjMMMVMj', '..jMVMMjMMMMj', '..jVMMVjVMMVj', '...jV.jjj.Vj', '....j.....j']),
};

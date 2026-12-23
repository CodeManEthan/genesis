import { icon } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';
import { housePic } from './art.ts';

const HOUSE = ['.......kk', '......kppk', '.....kpyypk', '....kpyyyypk', '...kpyyyyyypk', '..kpyyyyyyyypk', '.kpyyyyyyyyyypk', 'kkkkkkkkkkkkkkkk', '..klllllllllk', '..klkkkllkzklk', '..klkdkllkYklk', '..klkdkllkkklk', '..klkdklllllk', '..klkdklllllk', '..kkkkkkkkkkk'];
const FRAME = ['.......kk', '......kwwk', '.....kwkkwk', '....kwk..kwk', '...kwk....kwk', '..kwk......kwk', '.kwkkkkkkkkkkwk', 'kkkwwwwwwwwwwkkk', '..kwkkkkkkkkwk', '..kwk......kwk', '..kwk......kwk', '..kwk......kwk', '..kwk......kwk', '..kwk......kwk', '..kkk......kkk'];
const HAMMER = ['', '', '', '', '', '', '.......kkkkk', '......kIIiiik', '......kIiiijk', '.......kkwkk', '........kwk', '........kwk', '........kwk', '........kwk', '........kdk', '.........k'];
const PULLED = ['', '.........zz', '........zyyz', '.......zyyyyz', '.......zzyyzz', '..kk....zyyz', '..kpk...zzzz', '..kwk', '..kwk....kk', '..kwk...kpk', '..kwk..kwk', '..kwk.kwk', '...k.kwk', '....kwk', '.e..kk..e', '.gegggggeg'];
const PAIL = ['....kkkkkk', '...k......k', '..k........k', '..k........k', '.kkkkkkkkkkkk', '.kAAAAWWAAAAk', '.kaAaaaaaAaak', '.kkkkkkkkkkkk', '.klwwdlwwdlwk', '..kwwdlwwdwk', '..kkkkkkkkkk', '..klwdlwwdwk', '..klwdlwwdwk', '...kwdlwwdk', '...kkkkkkkk'];
const POUR = ['..........kkk', '.......kkklwk', '......klwwdwk', '......kkwwkk', '.....AAkkkk', '....Aa', '....aA', '.kkkkkkkkkk', '.kDaaaaaaDk', '.kkkkkkkkkk', '.klwdlwwdwk', '.kkkkkkkkkk', '.klwdlwwdwk', '.klwdlwwdwk', '..kkkkkkkk'];
const BED = ['', '..........zzz', '............z', '.......zz..z', '........z..zzz', '.......zz', 'kk', 'kwk', 'kwPPk........kk', 'kwPPkrhrrrhrrkwk', 'kwpppprrrhrrrkwk', 'kwkkkkkkkkkkkkwk', 'kwwwwwwwwwwwwwwk', 'kkkkkkkkkkkkkkkk', 'kwk..........kwk', 'kkk..........kkk'];
const STACK = ['', '', '....zzzz', '....zyyz', '..zzzyyzzz', '..zyyyyyyz', '...zyyyyz', '....zyyz', '.....zz.....', '....kkkkkk', '...kpkwwwwk', '..kkkkkkkkkkk', '.kpkwwkpkwwwwk', '.kpkllkpkllllk', '.kpkddkpkddddk', '..kkkkkkkkkkk'];

export const icons: Icons = {
  'homes/mark': icon('house', HOUSE), 'homes/build': icon('build', FRAME, HAMMER), 'homes/clear': icon('stakes', PULLED), 'homes/draw': icon('pail', PAIL), 'homes/pour': icon('pour', POUR), 'homes/lie': icon('bed', BED), 'homes/stack': icon('stack', STACK),
  'homes/mark here': housePic({ seed: 1, lit: false, asleep: 0, smoke: 0 }),
};

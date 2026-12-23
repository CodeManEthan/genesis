import { GOODS } from '../../types.ts';
import { icon, moved } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';
import { boatPic, longPic, wellPic } from './art.ts';

const ROD = ['............kk', '..........kkwk', '.........kwkkW', '........kwk..W', '.......kwk...W', '......kwk....W', '.....kwk.....W', '....kwk......W', '...kwk.......W', '..kwk........W', '.kwk....DDD.kW', '.kk...DDaaaDDk', '..DDDDaAWaazaD', '......DDaaaDDD', 'DaAa..aDDD..aA', '.aaAaaaaAaaaa'];
const SNARE = ['', '....kk', '...k..kkkkk', '...k.......k', '..kk........k', '.kwk........k', '.kwk....yyyy.k', '.kwk...y....yk', '.kwk..y......y', '.kwk..y......y', '.kwk..y......y', '.kwk...y....y', '.kwk....yyyy', 'gkwkg..e...e', '.egeggegegegge'];
const MALLET = ['', '..kkkkkkk', '.kllwwwwdk', '.klwwwwwdk', '.klwwwwwdk', '..kkkwkkk..yy', '....kwk...yWy', '....kwk..yWy', '....kwkyyWy', '....kwkyWyy', '....kwk.yy', '....kwk', '....kwk', '....kdk', '.....k'];
const BOWL = ['.....s...s', '....s...s', '.....s...s', '....s...s', '', '.kkkkkkkkkkkk', '.kEeGeEeGeeEk', '.kkkkkkkkkkkk', '.klwwwwwwwdk', '..klwwwwwdk', '...kkwwwkk', '.....kkk', '....kwwdk', '....kkkkk'];
const BOW = ['....kkk', '....zkllk', '....z.kwwk', '....z..kwwk', '....z...kwk', '....z....kwk', '....z....kwk', '....z....kddk', '....z....kddk', '....z....kwk', '....z....kwk', '....z...kwk', '....z..kwwk', '....z.kwwk', '....zkllk', '....kkk'];
const BOAT = ['', '.......k', '.......kWk', '.......kWWk', '.......kWWWk', '.......kWWWWk', '.......kWWWWWk', '.......kkkkkkk', '.......k', 'kkkkkkkkkkkkkkkk', 'klwwwwwwwwwwwwdk', '.klllllllllllk', '..kwwwwwwwwdk', '.a.kkkkkkkkk.a', 'aAaaaAaaaaAaaaAa', '.aaaaaaAaaaaaaa'];
const ROW = ['', '.............kk', '............kwk', '...........kwk', '..........kwk', '.........kwk', '........kwk', 'kkkkkkkkwkkkkkkk', 'klwwwwwkwwwwwwdk', '.kllllkwlllllk', '..kwwkwkwwwdk', '...kkwkkkkkk', '.a.kddk....a.a', 'aAkddkaaAaaaaAaa', '.akkkaaaaaaAaaa'];
const NET = ['.kk........kk', '.kwkkkkkkkkwk', '.kwkpkpkpkpkk', '..kkpkpkpkpk', '..kpkpkpkpkp', '..pkpkDDkpkp', '..kpkDaaDkpD', '..pkpaazaaDD', '..kpkDaaDkpD', '..pkpkDDkpkp', '...kpkpkpkp', '...pkpkpkpk', '....kpkpkp', '.....pkpk', '......kk'];
const WELL = ['......kk', '....kkyykk', '..kkyyyyyykk', '.kyyyyyyyyyyk', 'kkkkkkkkkkkkkk', '..kwk.k..kwk', '..kwk.k..kwk', '..kwkkkkkkwk', '..kwkkwdk.kwk', '.xxxxkkkxxxxx', '.xLsSxxxLsSsx', '.xxxxxxxxxxxx', '.xSsLsxSsLsSx', '.xxxxxxxxxxxx', '.xLsSsxLsSsSx', '..xxxxxxxxxx'];
const LONG = ['', '', '..kkkkkkkkkkkk', '.kpyyyyyyyyyypk', '.kyyyyyyyyyyyyk', 'kpyyyyyyyyyyyypk', 'kyyyyyyyyyyyyyyk', 'kkkkkkkkkkkkkkkk', '.klllllllllllk', '.klkkklkklkklk', '.klkdklkYlkYlk', '.klkdklkklkklk', '.klkdkllllllk', '.kkkkkkkkkkkk', '.gegeggegeggeg'];
const HULL = ['', '', '', '', '', '', '', '', '', '', '', 'kkkkkkkkkkkkkkkk', 'klwwwwwwwwwwwwdk', '.kkllllllllllkk', 'aAakkkkkkkkkkaAa', '.aaaaaAaaaaAaaa'];

export const icons: Icons = {
  ...Object.fromEntries(GOODS.filter((g) => g !== 'water').map((g) => [`jobs/stow ${g}`, moved(g, 'down', HULL)])), 'jobs/stow': icon('stow', HULL),
  'jobs/line': icon('rod', ROD), 'jobs/snare': icon('snare', SNARE), 'jobs/mend': icon('mend', MALLET), 'jobs/draught': icon('draught', BOWL), 'jobs/bow': icon('bow', BOW), 'jobs/boat': icon('boat', BOAT), 'jobs/row': icon('row', ROW), 'jobs/net': icon('net', NET), 'jobs/well': icon('well', WELL), 'jobs/longhouse': icon('long', LONG),
  'jobs/boat here': boatPic(0), 'jobs/well here': wellPic(), 'jobs/longhouse here': longPic(false, 0, 0),
};

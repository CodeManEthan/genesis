import { GOODS } from '../../types.ts';
import { AXE, FLAME, FLOOR, HAMMER, LOGS, PICK, SPEAR, STONED, icon, moved } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';
import { saplingPic } from './art.ts';
import { firePic } from './paint.ts';

const CART = ['', '', '', '...kkkkkkkkkk', '...kwlwwlwwlk', '...kwlwwlwwlk', 'kk.kkkkkkkkkk', '.kkkwwwwwwwwk', '...kkkkkkkkkk', '....kddk.kddk', '...kd..kkd..dk', '...kd.k.kd.k.dk', '...kd..kkd..dk', '....kddk.kddk', '.....kk...kk'];
const PIT = ['', '', '', '', '', '', '', '', '', '', '', '', 'SxS......SxS', 'xSSSxSxSxSSx', '.xxxxxxxxxx'];
const SACK = ['', '......kk', '.....kppk', '....kkddkk', '.....kppk', '....kppppk', '...kppppppk', '..kpppppvvpk', '..kppppvvvvk', '..kpvpppvvvk', '..kvpvpppvvk', '..kpvpppppvk', '..kppppppvvk', '...kpppvvvk', '....kkkkkk'];
const PACK = ['', '.....kkkk', '....k....k', '...kkkkkkkk', '..kTTTTTTTTk', '..kTttttttTk', '..kTttttttmk', '..kkkkyykkkk', '.kTtttyytttmk', '.kTttttttttmk', '.kTkkkkkkkkmk', '.kTktttttmkmk', '.kTktttttmkmk', '.kmkmmmmmkmk', '..kkkkkkkkk'];
const ROAD = ['', '.....pp', '.....pT', '....ppT', '....pTT.....g', '...ppTTp...gGg', '...pTTTTp..gGg', '..e..pTTTp..k', '.eEe..pTTTp', '..k....pTTTp', '......pTTTTp', '....ppTTTTTp', '...ppTTTTTpp', '..ppTTTTTTp', '..pTTTTTTpp'];
const GO = ['........zz', '........zyz', '...zzzzzzyyz', '...zyyyyyyyyz', '...zzzzzzyyz', '........zyz', '........zz'];
const LOW = ['', '', '', '', '', ...CART.slice(3, 5), ...CART.slice(6, 8), ...CART.slice(9)];
const HALT = ['....zzzzz', '...zrrrrrz', '...zrrrrrz', '...zrrrrrz', '....zzzzz'];
const DEER = ['.k.k......k.k', '.kkk......kkk', '...kk....kk', '....kk..kk', '.....kttk', '...kkttttkk', '..kTkttttkTk', '...kkzttzkk', '.....tttt', '.....kttk', '.....kTTk', '.....kzzk', '......kk'];
const BUSH = ['', '', '......HHH', '....HHGGGHH', '...HGGrrGGgH', '..HGGGrhGGggH', '..HGrrGGGrrgH', '.HGGrhGGGrhggH', '.HGGGGrrGGGggH', '.HGrrGrhGGrrgH', '..HrhGGGGgrhH', '..HHggggggHH', '....HkkHkkH', '.....kk.kk'];
const BED = ['.........Y', '......z..YY', '....zzz..YYY', '.....zz...YYY', '....zzz', '', 'k', 'kk', 'kkPPk', 'kwPPkrrrrrrrrk', 'kwpppprhrhrhrrk', 'kwwwwwwwwwwwwwk', 'kkkkkkkkkkkkkkk', 'kk...........kk', 'kk...........kk'];
const STONE = ['', '', '', '', '', '.....LLLLL', '....LWWLssS', '...LWLssssSS', '..LLsssssssSS', '..LsssssssSSS', '..LssssssSSSx', '...SssssSSSx', '....xxxxxxx']; const EARTH = ['', '', '', '', '', '', '', '', '', '', '', '....BBBBBB', '..BBbbbbbbBB', '.BbbbbbbbbbbB', '..nnnnnnnnnn'];
const SHOOT = ['', '', '', '.....HH', '....HGGH..HH', '....HGGGHHGGH', '.....HGGgGGGH', '......HHgGHH', '........g', '.......gg', '.......g', '.......g'];
const ROASTED = ['', '........vv', '.......vfv', '....nnnnf', '...nBBbbbn', '..nBBbbbbbn', '..nBbbbbbnn', '..nbbbbbnn', '...nnnnnn'], EMBERS = ['', '', '', '', '', '', '', '', '', '.R..R...R.R', '.RuRuR.RuR', '..RyuyRuyR', '..RuyyuyuR', '.kkkkkkkkkkk', '.kwwkwwwkwwk', '.kkkkkkkkkkk'];
const RISE = ['', '', '..zz', '.zyyz', 'zyyyyz', 'zzyyzz', '.zyyz', '.zyyz', '.zzzz'], SINK = ['', '', '.zzzz', '.zyyz', '.zyyz', 'zzyyzz', 'zyyyyz', '.zyyz', '..zz']; const STORED = ['', '', '', '', '', '', '', '', '', '', 'kkkkkkkkkkkkkk', 'klllllllllllwk', 'kwwwwwwwwwwwdk', 'kwdwwdwwdwwddk', 'kkkkkkkkkkkkkk'];
const HAND = ['', '....zz.zz', '..zzPzPPz', '..zPzPzPPzz', '..zPPPPPPPz', '..zPPPPPPz', '...zPPPPz'];
const LAY = ['', '', '', '', '', '', '', '', '.kk....kk', 'kpwk..kpwk', 'kwdk..kwdk', '.kk.kkkk.', '...kpwwdk'];

const SNAP = ['', '..G.......gG', '..kk.....kkG', '...kwk..kwk', '....kwk.kk', '.....kwk', '......kk', '', '......kk', '.....kwk.kk', '.....kk.kwwk', '....k...kkwwk', '..........kwwk', '...........kwk', '............kk'];
/** By the kind of what a button does, and the good it is about where there is one. */
export const icons: Icons = {
  ...Object.fromEntries(GOODS.flatMap((g) => [[`hands/lift ${g}`, moved(g, 'up')], [`hands/put ${g}`, moved(g, 'down', FLOOR)]])),
  'hands/lift': icon('lift', ['', '', '', '', '', '', '', '', '', '', '', ...HAND.slice(1)]), 'hands/put': icon('put', HAND, FLOOR), 'hands/down': icon('down', FLOOR, LAY, ['.....zz', '.....zyyz'.slice(0, 9), '....zyyz', '..zzzyyzzz', '..zyyyyyyz', '...zyyyyz', '....zyyz', '.....zz']),
  'hands/forage': icon('forage', BUSH), 'hands/fell': icon('fell', AXE), 'hands/fire': icon('fire', FLAME, PIT), 'hands/relight': icon('relight', FLAME, LOGS), 'hands/clear': icon('clear', ROAD),
  'hands/spear': icon('spear', SPEAR), 'hands/hunt': icon('hunt', DEER), 'hands/sack': icon('sack', SACK), 'hands/pack': icon('pack', PACK), 'hands/axe': icon('axe', AXE, STONED), 'hands/pickaxe': icon('pickaxe', PICK, STONED), 'hands/mallet': icon('mallet', HAMMER, STONED), 'hands/break': icon('break', SNAP), 'hands/stone': icon('stone', STONE), 'hands/plant': icon('plant', SHOOT, EARTH), 'hands/cook': icon('cook', EMBERS, ROASTED), 'hands/fire-away': icon('fire-away', PIT, ['', '', '', '..rr......rr', '..rrr....rrr', '...rrr..rrr', '....rrrrrr', '.....rrrr', '....rrrrrr', '...rrr..rrr', '..rrr....rrr', '..rr......rr']),
  'hands/tool-put': icon('tool-put', AXE.slice(0, 10), STORED, SINK), 'hands/tool-take': icon('tool-take', AXE.slice(0, 10), STORED, RISE),
  'hands/hitch': icon('hitch', LOW, GO), 'hands/unhitch': icon('unhitch', LOW, HALT), 'hands/rest': icon('rest', BED), 'hands/take-up': icon('take-up', HAND, ['', '', '', '', '', '', '', '', '', '...........LL', '..........LsS', '.kkkkkkkkkpS', 'kwwwwwwwwwk', '.kkkkkkkkk']),
  'hands/fire here': firePic('large', 0, false), 'hands/plant here': saplingPic(0, 0),
};

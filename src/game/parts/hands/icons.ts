import { GOODS } from '../../types.ts';
import { AXE, FLAME, FLOOR, LOGS, SPEAR, icon, moved } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';
import { cartPic, firePic } from './paint.ts';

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
const HAND = ['', '....zz.zz', '..zzPzPPz', '..zPzPzPPzz', '..zPPPPPPPz', '..zPPPPPPz', '...zPPPPz'];
const LAY = ['', '', '', '', '', '', '', '', '.kk....kk', 'kpwk..kpwk', 'kwdk..kwdk', '.kk.kkkk.', '...kpwwdk'];

/** By the kind of what a button does, and the good it is about where there is one. */
export const icons: Icons = {
  ...Object.fromEntries(GOODS.flatMap((g) => [[`hands/lift ${g}`, moved(g, 'up')], [`hands/put ${g}`, moved(g, 'down', FLOOR)]])),
  'hands/lift': icon('lift', ['', '', '', '', '', '', '', '', '', '', '', ...HAND.slice(1)]), 'hands/put': icon('put', HAND, FLOOR), 'hands/down': icon('down', FLOOR, LAY, ['.....zz', '.....zyyz'.slice(0, 9), '....zyyz', '..zzzyyzzz', '..zyyyyyyz', '...zyyyyz', '....zyyz', '.....zz']),
  'hands/forage': icon('forage', BUSH), 'hands/fell': icon('fell', AXE), 'hands/fire': icon('fire', FLAME, PIT), 'hands/relight': icon('relight', FLAME, LOGS), 'hands/clear': icon('clear', ROAD),
  'hands/spear': icon('spear', SPEAR), 'hands/hunt': icon('hunt', DEER), 'hands/sack': icon('sack', SACK), 'hands/pack': icon('pack', PACK), 'hands/build-cart': icon('cart', CART),
  'hands/hitch': icon('hitch', LOW, GO), 'hands/unhitch': icon('unhitch', LOW, HALT), 'hands/rest': icon('rest', BED), 'hands/take-up': icon('take-up', HAND, ['', '', '', '', '', '', '', '', '', '...........LL', '..........LsS', '.kkkkkkkkkpS', 'kwwwwwwwwwk', '.kkkkkkkkk']),
  'hands/build-cart here': cartPic(0, 'logs'), 'hands/fire here': firePic('large', 0, false),
};

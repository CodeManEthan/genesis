import { icon } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';
import { BUILDS, type Built } from '../../building.ts';
import { housePic, shelterPic, signPic, smallSitePic } from './art.ts';

const HOUSE = ['.......kk', '......kppk', '.....kpyypk', '....kpyyyypk', '...kpyyyyyypk', '..kpyyyyyyyypk', '.kpyyyyyyyyyypk', 'kkkkkkkkkkkkkkkk', '..klllllllllk', '..klkkkllkzklk', '..klkdkllkYklk', '..klkdkllkkklk', '..klkdklllllk', '..klkdklllllk', '..kkkkkkkkkkk'];
const FRAME = ['.......kk', '......kwwk', '.....kwkkwk', '....kwk..kwk', '...kwk....kwk', '..kwk......kwk', '.kwkkkkkkkkkkwk', 'kkkwwwwwwwwwwkkk', '..kwkkkkkkkkwk', '..kwk......kwk', '..kwk......kwk', '..kwk......kwk', '..kwk......kwk', '..kwk......kwk', '..kkk......kkk'];
const HAMMER = ['', '', '', '', '', '', '.......kkkkk', '......kIIiiik', '......kIiiijk', '.......kkwkk', '........kwk', '........kwk', '........kwk', '........kwk', '........kdk', '.........k'];
const PULLED = ['', '.........zz', '........zyyz', '.......zyyyyz', '.......zzyyzz', '..kk....zyyz', '..kpk...zzzz', '..kwk', '..kwk....kk', '..kwk...kpk', '..kwk..kwk', '..kwk.kwk', '...k.kwk', '....kwk', '.e..kk..e', '.gegggggeg'];
const PAIL = ['....kkkkkk', '...k......k', '..k........k', '..k........k', '.kkkkkkkkkkkk', '.kAAAAWWAAAAk', '.kaAaaaaaAaak', '.kkkkkkkkkkkk', '.klwwdlwwdlwk', '..kwwdlwwdwk', '..kkkkkkkkkk', '..klwdlwwdwk', '..klwdlwwdwk', '...kwdlwwdk', '...kkkkkkkk'];
const POUR = ['..........kkk', '.......kkklwk', '......klwwdwk', '......kkwwkk', '.....AAkkkk', '....Aa', '....aA', '.kkkkkkkkkk', '.kDaaaaaaDk', '.kkkkkkkkkk', '.klwdlwwdwk', '.kkkkkkkkkk', '.klwdlwwdwk', '.klwdlwwdwk', '..kkkkkkkk'];
const BED = ['', '..........zzz', '............z', '.......zz..z', '........z..zzz', '.......zz', 'kk', 'kwk', 'kwPPk........kk', 'kwPPkrhrrrhrrkwk', 'kwpppprrrhrrrkwk', 'kwkkkkkkkkkkkkwk', 'kwwwwwwwwwwwwwwk', 'kkkkkkkkkkkkkkkk', 'kwk..........kwk', 'kkk..........kkk'];
const STACK = ['', '', '....zzzz', '....zyyz', '..zzzyyzzz', '..zyyyyyyz', '...zyyyyz', '....zyyz', '.....zz.....', '....kkkkkk', '...kpkwwwwk', '..kkkkkkkkkkk', '.kpkwwkpkwwwwk', '.kpkllkpkllllk', '.kpkddkpkddddk', '..kkkkkkkkkkk'];
const SHELTER = ['', '', '', '..k..........k', '.kwkkkkkkkkkkwk', '.kwwwwwwwwwwwwk', '.kgegegegegegek', '..kegegegegegegk', '..kgegegegegegek', '...kegegegegegegk', '...kwk......kwk', '...kwk......kwk', '...kwkyyyyyykwk', '...kwkyyyyyykwk', '...kkkkkkkkkkkk'];
const BASKET = ['', '', '.....kkkkkk', '....kwwwwwwk', '...kwkkkkkkwk', '...kwk....kwk', '..kkkkkkkkkkkk', '.kyzyzyzyzyzyzk', '.kkkkkkkkkkkkkk', '..kyzyzyzyzyzk', '..kzyzyzyzyzyk', '..kyzyzyzyzyzk', '...kzyzyzyzyk', '...kyzyzyzyzk', '....kkkkkkkk'];
const STORE = ['', '', '..kk........kk', '..kwk......kwk', '..kwkkkkkkkkwk', '..kwkppkrrkkwk', '..kwkppkrrkkwk', '.kkkkkkkkkkkkkk', '.kllllllllllllk', '.kwwwwwwwwwwwwk', '.kkkkkkkkkkkkkk', '.kllllllllllllk', '.kwwwwwwwwwwwwk', '.kkkkkkkkkkkkkk', '..kdk......kdk', '..kkk......kkk'];
const CASK = ['', '....kkkkkkkk', '...kllwwwwddk', '..kkkkkkkkkkkk', '..klwwwwwwwwdk', '.klwwwwwwwwwwdk', '.kiiiiiiiiiiiik', '.klwwdwwwdwwwdk', '.klwwdwwwdwwwdk', '.klwwdwwwdwwwdk', '.kiiiiiiiiiiiik', '.klwwwwwwwwwwdk', '..klwwwwwwwwdk', '..kkkkkkkkkkkk'];
const SIGN = ['', '..kk........kk', '..kwk......kwk', 'kkkkkkkkkkkkkkkk', 'kllllllllllllllk', 'klddlddddldddllk', 'kllllllllllllllk', 'klldddlddldddllk', 'kwwwwwwwwwwwwwwk', 'kkkkkkkkkkkkkkkk', '..kwk......kwk', '..kwk......kwk', '..kwk......kwk', '..kdk......kdk', '..kkk......kkk'];
const CART = ['', '', '', '.kk..........kk', '.klkkkkkkkkkklk', '.klwwwwwwwwwwlk', '.klwwwwwwwwwwlkk', '.kkkkkkkkkkkkkkwk', '.klllllllllllllkwk', '.kkkkkkkkkkkkkkk', '...kwwwk..kwwwk', '..kwkkkwkkwkkkwk', '..kwkdkwkkwkdkwk', '..kwkkkwkkwkkkwk', '...kwwwk..kwwwk', '....kkk....kkk'];
const DRINK = ['', '.......A', '......AaA', '......aaa', '.......a', '', 'nPPk......kPPn', 'nPPPkkkkkkPPPn', '.nPPaAAAaaPPn', '..nPPaaaaPPn', '...nPPPPPPn', '....nPPPPn', '.....nnnn', '', '.aaAAaaaaAAaa', '...aaaa..aaaa'];
const AWAY = ['', '...kkkkkkkk', '...kwwwwwwk', '...kllllllk', '...kwwwwwwk', '...kkkkkkkk', '', '......kk', '.....kzzk', '....kzzzzk', '...kzzzzzzk', '...kkkzzkkk', '.....kzzk', '.....kzzk', '.....kkkk'];
const MOVE = ['.......kk', '......kppk', '.....kpyypk', '....kpyyyypk', '...kpyyyyyypk', '..kkkkkkkkkkkk', '...klllllllk', '...klkkkllllk', '...klkdkllllk', '...kkkdkkkkkk', '', '..zz..zz..zz', '..zzz.zzz.zzz', '..zzzzzzzzzzzz', '..zzz.zzz.zzz', '..zz..zz..zz'];

const MARKS: Record<Built, readonly string[]> = { shelter: SHELTER, basket: BASKET, store: STORE, barrel: CASK, sign: SIGN, house: HOUSE, cart: CART, fire: STACK, road: STACK, stone: STACK, fence: STACK };
const marks: Icons = Object.fromEntries((Object.keys(MARKS) as Built[]).flatMap((k) => { const pic = icon(`mark-${k}`, [...MARKS[k]]); const here = k === 'house' ? housePic({ seed: 1, lit: false, asleep: 0, smoke: 0 }) : k === 'shelter' ? shelterPic() : k === 'sign' ? signPic(true) : smallSitePic(k, BUILDS[k].n - 1, BUILDS[k].n); return [[`homes/mark-${k}`, pic], [`homes/mark-${k} here`, here], ...(k === 'house' || k === 'cart' ? [[`homes/mark-${k}-rough`, pic], [`homes/mark-${k}-rough here`, here]] : [])]; }));

export const icons: Icons = {
  'homes/mark': icon('house', HOUSE), 'homes/build': icon('build', FRAME, HAMMER), 'homes/clear': icon('stakes', PULLED), 'homes/draw': icon('pail', PAIL), 'homes/pour': icon('pour', POUR), 'homes/lie': icon('bed', BED), 'homes/stack': icon('stack', STACK),
  ...marks, 'homes/drink': icon('drink', DRINK), 'homes/take-away': icon('away', AWAY), 'homes/live': icon('live', MOVE), 'homes/mark here': housePic({ seed: 1, lit: false, asleep: 0, smoke: 0 }),
};

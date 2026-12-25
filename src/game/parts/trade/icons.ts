import { AXE, HAMMER, PICK, ROAD, SPEAR, icon } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';
import { goldPic, pilePic } from './art.ts';

const CHIP = ['', '', '', '', '', '', '', '', '', '', '.........yyY', '........yyYyo', '.......yYyyyo', '........ooooo'];
/** Something goes one way and something comes the other: over a road, or from hand to hand. */
const THERE = ['', '.........H', '.........HH', '..HHHHHHHHHH', '..HHHHHHHHHHH', '..HHHHHHHHHH', '.........HH', '.........H'], BACK = ['', '', '', '', '', '', '', '', '....r', '...rr', '..rrrrrrrrrrr', '.rrrrrrrrrrrr', '..rrrrrrrrrrr', '...cc', '....c'];
const COIN = ['', '', '', '', '', '...kkk', '..kyyyk', '.kyYYyok', '.kyYyyok', '.kyyyyok', '..kyook', '...kkk'];
const POLE = ['...........lll', '..........lw.L', '.........lw..L', '........lw...L', '.......lw....L', '......lw.....L', '.....lw......L', '....lw.......L', '...lw........L', '..lw........iI', '.lw........iIIi', '.kw.........iIi', '.k'];
const BAR = ['', '', '', '', '', '', '.rrrrrrrrrrrrr', '.rWWrrWWrrWWrr', '.rrrrrrrrrrrrr', '..k.........k', '..k.........k', '..k.........k'];
export const icons: Icons = {
  'trade/break': icon('break-gold', PICK, CHIP), 'trade/rock here': goldPic(4, false), 'trade/pile here': pilePic({ wood: 2, fish: 1, gold: 30 }),
  'trade/open': icon('trade', THERE, BACK), 'trade/deal': icon('deal', THERE, BACK, COIN), 'trade/road': icon('trade-road', ROAD), 'trade/road closed': icon('trade-shut', ROAD, BAR),
};
/** The tools of iron that are traded. */
export const TOOL_PICS = { axe: icon('ware-axe', AXE), pickaxe: icon('ware-pickaxe', PICK), mallet: icon('ware-mallet', HAMMER), spear: icon('ware-spear', SPEAR), rod: icon('ware-rod', POLE) } as const;

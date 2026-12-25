import { AXE, HAMMER, PICK, SPEAR, icon } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';
import { rockPic } from './art.ts';

const CHIP = ['', '', '', '', '', '', '', '', '', '', '........LLLL', '......LLssRRS', '.....LsRRssSSS', '....LssssRRSSx', '....xxxxxxxxx'];
/** Fresh from the forge: a glow at the foot of the picture. */
const HOT = ['', '', '', '', '', '', '', '', '', '', '', '...........R', '..........RuR', '.........RuYuR', '.........RYYYR', '..........RRR'];
const ROD = ['...........kk', '..........kwk.b', '.........kwk...b', '........kwk....b', '.......kwk.....b', '......kwk......b', '.....kwk.......b', '....kwk........j', '...kwk.........j', '..kwk........jj', '.kdk', 'kdk', 'kk'];
export const icons: Icons = {
  'iron/axe': icon('iron-axe', AXE, HOT), 'iron/pickaxe': icon('iron-pickaxe', PICK, HOT), 'iron/mallet': icon('iron-hammer', HAMMER, HOT), 'iron/spear': icon('iron-spear', SPEAR, HOT), 'iron/rod': icon('iron-rod', ROD, HOT),
  'iron/break': icon('break-iron', PICK, CHIP), 'iron/rock here': rockPic(4) };

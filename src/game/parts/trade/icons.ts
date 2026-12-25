import { PICK, icon } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';
import { goldPic } from './art.ts';

const CHIP = ['', '', '', '', '', '', '', '', '', '', '.........yyY', '........yyYyo', '.......yYyyyo', '........ooooo'];
export const icons: Icons = { 'trade/break': icon('break-gold', PICK, CHIP), 'trade/rock here': goldPic(4, false) };

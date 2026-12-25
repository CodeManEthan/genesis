import { PICK, icon } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';
import { rockPic } from './art.ts';

const CHIP = ['', '', '', '', '', '', '', '', '', '', '........LLLL', '......LLssRRS', '.....LsRRssSSS', '....LssssRRSSx', '....xxxxxxxxx'];
export const icons: Icons = { 'iron/break': icon('break-iron', PICK, CHIP), 'iron/rock here': rockPic(4) };

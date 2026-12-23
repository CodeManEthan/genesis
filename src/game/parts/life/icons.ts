import { icon } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';

const CARRY = ['.......zz', '......zyyz', '.....zyyyyz', '....zyyyyyyz', '....zzzyyzzz', '......zyyz', '......zzzz', '', '.nnn', 'nnPPkkkkkkkkkk', 'nPzPkrrrrrDDDDnk', 'nPPPkrrrrrDDDDnk', 'kkkkkkkkkkkkkkkk', 'kwwwwwwwwwwwwwwk', 'kkkkkkkkkkkkkkkk'];

export const icons: Icons = { 'life/carry': icon('carry', CARRY) };

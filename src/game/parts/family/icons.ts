import { icon } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';

const TALK = ['..zzzzzzzzz', '.zWWWWWWWWWz', 'zWWWWWWWWWWWz', 'zWWkkWkkWkkWz', 'zWWkkWkkWkkWz', 'zWWWWWWWWWWWz', '.zWWWWWWWWWz', '..zzzzWWzzz', '......zWz', '.......zz', '..kkk', '.kPPPk', '.kPPPk', '..kkk', '.kGGGk', 'kGGGGGk'];
const GIVE = ['....rr..rr', '...rhr.rrr', '...rrrrrrr', '....rrrrr', '.....rrr', '......r', '', '...kkkkkkkk', '..kpppppppPk', '.kwwwwwwwwwk', '.kddddddddk', '..kkkkkkkk', '', 'PPPPPP..PPPP', 'kPPPPPPPPPPP', '.kkkkkkkkkk'];
export const icons: Icons = { 'family/ask': icon('talk', TALK), 'family/give': icon('give', GIVE), 'family/gather': icon('give', GIVE) };

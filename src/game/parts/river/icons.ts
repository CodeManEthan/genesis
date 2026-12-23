import { AXE, icon } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';

const RODS = ['..........E', '........eEeE', '.......eEeE.E', '......eEeEeEe', '.....eEeEeEe', '....kkeEeEe', '....ekkkEe', '...eEekkk', '..eEeEeE', '.eEeEeE', 'eEeEeE', '.eEeE', '..e', '', 'aAaaaAaaaaAaaaAa', '.aaaaaaAaaaaaaa'];
const WATER = ['', '', '', '', '', '', '', '', '', '', '', '.aaaaaaaaaaaaa', 'aAaaaaAaaaaaaAaa', 'aaaaAaaaaaAaaaaa', 'aAaaaaaaaAaaaAaa', '.aaaaAaaaaaaaaa'];
const RAFT = ['', '', '', '', '', '.kkkkkkkkkkkkk', 'kpkwwyywwwyywwwk', 'kkkkkyykkkyykkkk', 'kpkllyylllyylllk', 'kkkkkyykkkyykkkk', 'kpkwwyywwwyywwwk', '.kkkkkkkkkkkkkk'];
const POLE = ['............kk', '...........kwk', '...kkk.....kwk', '..knnnk...kwk', '..kPPPk...kwk', '.kGGGGkkkkwk', '.kGGGGPPPkwk', '.kGGGGkkkwk', '.kHHHHk.kwk', 'kkkkkkkkkwkkkkkk', 'kpwwwyywkwwyywwk', '.kkkkkkkkkkkkkk'];
const TRUNK = ['', '', '', '', '.......g..gG', '......gGgGGGg', 'kkkkkkkkkkgGGGg', 'pkllllllllkkGGGg', 'pkwwwwwwwwwwkGg', 'pkddddddddkkGGGg', 'kkkkkkkkkkgGGGg', '......gGgGGg.g'];
const PULL = ['.....zz', '....zyzzzz', '...zyyyyyyz', '....zyzzzz', '.....zz'];
const ROLL = ['....zzzzz', '..zzyyyyyz', '.zyyzzzzyyz', '.zyz...zzyz.z', '.zz......zyzyz', '..........zyz', '...........z', '....kkkkkkkkkk', '...kpkwwwwwwwdk', '..kplpkllllllldk', '..kpkpkwwwwwwwdk', '..kplpkwwwwwwwdk', '...kpkddddddddk', '....kkkkkkkkkk'];
const BRIDGE = ['', '', '.....xxxxxx', '...xxLLLLLLxx', '..xLLssssssLLx', '.xLssxxxxxxssLx', 'xLssxaaaaaaxssLx', 'xsssxaAaaaaxsssx', 'xLsxaaaaaaaaxsLx', 'xssxaaaaAaaaxssx', 'xxxxaaaaaaaaxxxx', 'aAaaaaAaaaaaaAaa', 'aaaaAaaaaaAaaaaa', '.aAaaaaaaAaaaAa'];
const LAID = ['', '.....zzzz', '.....zyyz', '...zzzyyzzz', '...zyyyyyyz', '....zyyyyz', '.....zyyz', '......zz', '', '.kk.......kkk', 'kpwk.....kppwk', 'kwdk....kpwwdk', '.kk.kkkkkkkkk', '....kpkwwwk', '.aAakkkkkkAaaA', 'aaaaaAaaaaaaaaa'];

export const icons: Icons = {
  'river/withies': icon('river-rods', RODS), 'river/tie': icon('raft', WATER, RAFT), 'river/ride': icon('ride', WATER, POLE), 'river/lay': icon('lay', WATER, TRUNK, AXE.slice(0, 11).map((r) => r.slice(4))), 'river/drag': icon('drag', WATER, TRUNK, PULL), 'river/roll': icon('roll', ROLL), 'river/bridge': icon('bridge', BRIDGE), 'river/lay-down': icon('lay-down', LAID),
};

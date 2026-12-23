import { icon } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';

const YOKE = ['', '.kkkkkkkkkkkkkk', 'kllwwwwddwwwwllk', '.kkkkkk..kkkkkk', '..z..........z', '..z..........z', '.z.z........z.z', 'z...z......z...z', 'kkkkk......kkkkk', 'kAaAk......kAaAk', 'klwdk......klwdk', 'kkkkk......kkkkk', '.kwk........kwk', '.kkk........kkk'];
const WAY = ['', '.......xxxx', '......xLsSLx', '.....xsSLssx', '....xLssxSLsx', '....xsSLsSsx', '...xLsxsLsSx', '..xsSLssSxLsx', '..xLsSxLssSx', '.xsSxLssSLsx', '.xLssSLsxsSLx', 'xsSLsxsSLssx', 'xLsxsLssSxLsx', 'xxxxxxxxxxxxx'];
const YARD = ['', '', '......zz', '......zz', '...zzzzzzzz', '...zzzzzzzz', '......zz', '......zz', '.kk..kk...kk..kk', '.kwkkkwkkkkwkkkw', '.kwllkwllllkwllk', '.kwkkkwkkkkwkkkw', '.kwk.kwk..kwk.kw', '.kwkkkwkkkkwkkkw', '.kwllkwllllkwllk', '.kwkkkwkkkkwkkkw'];

export const icons: Icons = { 'work/yoke': icon('yoke', YOKE), 'work/way': icon('way', WAY), 'work/yard': icon('yard', YARD) };

import { SPEAR, icon } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';

const DEER = ['..........k.k', '.........k.k.k', '..........kkk', '.........kwwwk', '.........kwwwwk', '.kkkkkkkkwwkkk', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', 'kwwwwwwwwwk', '.kwkkkkkwwk', '.kwk...kwk', '.kwk...kwk', '.kwk...kwk', '.kkk...kkk'];
const FEET = ['', '..kk', '.kddk', '.kddk', '.kddk', '..kdk....kk', '..kk....kddk', '.kddk...kddk', '..kk....kddk', '........kdk', '.........kk', '........kddk', '.........kk'];
const BOW = ['.......kkk', '......kllkz', '.....kwk..z', '....kwk...z', '...kwk.....z', '...kwk.....z', '..kwk.......z', 'Lsskkkkkkkkkzkk', 'Lssllllllllllkk', '..kwk.......z', '...kwk.....z', '...kwk.....z', '....kwk...z', '.....kwk..z', '......kllkz', '.......kkk'];
export const icons: Icons = { 'deer/sneak': icon('sneak', FEET), 'deer/throw': icon('throw', DEER, SPEAR), 'deer/shoot': icon('shoot-deer', DEER, BOW) };

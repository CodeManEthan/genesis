import { icon } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';

const YOKE = ['', '.kkkkkkkkkkkkkk', 'kllwwwwddwwwwllk', '.kkkkkk..kkkkkk', '..z..........z', '..z..........z', '.z.z........z.z', 'z...z......z...z', 'kkkkk......kkkkk', 'kAaAk......kAaAk', 'klwdk......klwdk', 'kkkkk......kkkkk', '.kwk........kwk', '.kkk........kkk'];
const YARD = ['', '', '......zz', '......zz', '...zzzzzzzz', '...zzzzzzzz', '......zz', '......zz', '.kk..kk...kk..kk', '.kwkkkwkkkkwkkkw', '.kwllkwllllkwllk', '.kwkkkwkkkkwkkkw', '.kwk.kwk..kwk.kw', '.kwkkkwkkkkwkkkw', '.kwllkwllllkwllk', '.kwkkkwkkkkwkkkw'];

export const icons: Icons = { 'work/yoke': icon('yoke', YOKE), 'work/yard': icon('yard', YARD) };

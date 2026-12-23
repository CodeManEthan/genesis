import { SPEAR, icon } from '../../page/icon.ts';
import type { Icons } from '../../page/types.ts';

const BERRIES = ['.......g', '......gG.g', '.....gGGgGg', '......kggk', '...rr..k..rr', '..rhrr.k.rhrr', '..rrrrrkrrrrr', '...rrrhrr.rr', '.....rrrrr', '....rhrrrrr', '....rrrrhrr', '.....rrrrr', '......rrr'];
const RODS = ['..........E', '........eEeE', '.......eEeE.E', '......eEeEeEe', '.....eEeEeEe', '....kkeEeEe', '....ekkkEe', '...eEekkk', '..eEeEeE', '.eEeEeE', 'eEeEeE', '.eEeE', '..e'];
const HURDLE = ['', '..kk...kk...kk', '..kwk..kwk..kwk', '.kkwkkkkwkkkkwkk', '.klwlllkwklllwlk', '.kkwkkkkwkkkkwkk', '..kwk..kwk..kwk', '.kkwkkkkwkkkkwkk', '.klkwkllwllkwklk', '.kkwkkkkwkkkkwkk', '..kwk..kwk..kwk', '..kwk..kwk..kwk', '.ekwkeekwkeekwke', '..gkggggkggggkg'];
const BOAR = ['', '', '', '', '....nnnnnn', '...nmbmbmbnnn', '..nmbbbbbbbmnn', 'n.nbbbbbbbbbnbn', '.nnbbbbbbbbnzbbn', '..nbbbbbbbbbbbnh', '..nbbbbbbbbbLWnh', '..nnbbbbbbbnnn', '...nbnnnnbnn', '...nb...nb', '...nn...nn'];
const HOLE = ['', '........kk', '.......kwk', '......kwk', '.....kwk', '..kkkwk', '.kIIkk', '.kiiIk', '.kiijk', '..kkk..BBB', '....BBbbbbBB', '..BBbbnnnnbbBB', '.BbbnnnnnnnnbbB', '.BbbbnnnnnnbbbB', '..BBbbbbbbbbBB', '....BBBBBBB'];
const MANTLE = ['', '....kk...kk', '...kTTk.kTTk', '..kTtttkttttk', '..kttttyttttmk', '.kttmttktttmmk', '.ktttttktttttk', '.kttttmktmtttk', '.ktmtttkttttmk', '.kttttmktttmtk', '.kttttmktttttk', '..kttttkttmtk', '..kmttmkmttmk', '...km.kkk.mk', '....k.....k'];
const BOW = ['.......kkk', '......kllkz', '.....kwk..z', '....kwk...z', '...kwk.....z', '...kwk.....z', '..kwk.......z', 'Lsskkkkkkkkkzkk', 'Lssllllllllllkk', '..kwk.......z', '...kwk.....z', '...kwk.....z', '....kwk...z', '.....kwk..z', '......kllkz', '.......kkk'];
const FEED = ['', '', '.rr', '.rhrr.', '.rrrhr', '..rrrr', '', '........nnnnn', '......nnbmbmbnn', '.....nbnbbbbbbmn', '....nbbznbbbbbbn', '...nhbbbbbbbbbbn', '...nhWLbbbbbbbn', '....nnnnnbbnnbn', '.........nb.nb', '.........nn.nn'];

export const icons: Icons = {
  'boar/pick': icon('berries', BERRIES), 'boar/go-pick': icon('berries', BERRIES), 'boar/withies': icon('rods', RODS), 'boar/hurdle': icon('hurdle', HURDLE), 'boar/feed': icon('boar-feed', FEED), 'boar/fill': icon('hole', HOLE), 'boar/wear': icon('mantle', MANTLE), 'boar/shoot': icon('shoot', BOW),
  'boar/strike': icon('strike', BOAR, SPEAR),
};

/* The little pictures on the buttons: 16 by 16 pixels of the valley's own art, written out a letter to a pixel. A part keeps its own in `parts/<name>/icons.ts`, by the kind of what the button does; what several of them need is here. */
import { PAL, rect, type Ctx } from '../../art.ts';
import type { Good } from '../types.ts';
import type { Pic } from './types.ts';

const INK: Record<string, string> = {
  w: PAL.wood, d: PAL.woodDark, l: PAL.woodLight, p: '#f0dcae', k: '#5a3d2a', r: '#c4304a', h: '#f08aa0', g: PAL.leafDark, e: '#7d9a50', E: '#b4cc7c', s: '#b3aca0', S: '#8b857b', x: '#6f6a66', L: '#d9d3c8', b: '#5f463b', B: '#7d5f50', n: '#3f2d27',
  o: '#a9604a', O: '#cf8868', q: '#7f4236', y: '#f0c75e', i: '#7d8290', I: '#a9aebc', j: '#565a68', u: '#c9743f', t: '#a8754e', T: '#c99f74', m: '#7a5236', a: PAL.water, A: '#a9dced', D: '#3f86a8', c: '#8c2f3b', C: '#d8686a', f: '#f3d9cf', v: '#c9b8a8',
  z: PAL.ink, W: '#fdf8ef', G: PAL.leaf[0], H: '#2c7358', R: '#e0563a', Y: '#ffe9a0', N: '#28233a', V: '#6d6686', P: '#f1d0ae',
};
const put = (c: Ctx, x: number, y: number, rows: readonly string[]): void => rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') rect(c, x + i, y + j, 1, 1, INK[row[i]]); });
export const SIDE = 16;
/** A picture out of rows of letters; several of them lie over each other, the later on top. */
export const icon = (key: string, ...layers: readonly (readonly string[])[]): Pic => ({ key: `icon|${key}`, w: SIDE, h: SIDE, ax: 0, ay: 0, draw: (c, x, y) => { for (const l of layers) put(c, x, y, l); } });

/* ---- one load of each good, 12 by 12 ---- */
const SMALL: Record<Good, readonly string[]> = {
  wood: ['............', '....kkkkkk..', '...kpkwwwwk.', '..kplpklllk.', '..kpppkwwwk.', '.kkkkkkkkkk.', 'kpkwwwkpkwwk', 'plpklkplpklk', 'pppkwkpppkwk', 'kpkdddkpkddk', '.kkkkk.kkkk.', '............'],
  food: ['............', '......g.....', '...rr.grr...', '..rhrrrhrr..', '.rrrrhrrrrr.', '.dddddddddd.', '.llwwllwwld.', '.dwwddwwddd.', '..wllwwllw..', '..dwwddwwd..', '...dddddd...', '............'],
  withies: ['..........E.', '........eEeE', '.......eEeE.', '......eEeEe.', '.....kkeEe..', '....ekkkE...', '...eEekk....', '..eEeEe.....', '.eEeEe......', 'eEeEe.......', '.EeE........', '..e.........'],
  stone: ['............', '.....LLL....', '....LLssS...', '....LsssS...', '...xLsssSx..', '..LLxSSSLLL.', '.LLssxxLsssS', '.LssssxLsssS', '.LsssSxsssSS', '.sssSSxSSSSx', '..xxxx.xxxx.', '............'],
  peat: ['............', '............', '...BBBBBB...', '..BbbbbbBn..', '..bbbnbbbn..', '..bbbbbbnn..', '.nnnnnnnnnn.', 'BBBBBnBBBBBn', 'BbbbbnBbnbbn', 'bbnbbnbbbbbn', 'nnnnnnnnnnnn', '............'],
  oil: ['.....yy.....', '....yyyy....', '....qooq.q..', '.....oo.q.q.', '....qooqq.q.', '...Oooooqq..', '..OOooooooq.', '..Ooooooooq.', '..Oyyyyyyyq.', '..ooooooooq.', '...ooooooq..', '....qqqqq...'],
  iron: ['............', '............', '...IIIIII...', '..IiiuiiiI..', '..iiiiiiij..', '.jjjjjjjjjj.', '............', '.IIIIIIIII..', 'IiiiiiiuiiI.', 'iiuiiiiiiij.', 'jjjjjjjjjjj.', '............'],
  hide: ['T..........T', 'TT..TTTT..TT', '.TTTttttTTT.', '..TttttttT..', '..Ttttmttt..', '..TtttmtTt..', '..Ttttmttt..', '..TttttttT..', '.TTttttttTT.', 'TTmmttttmmTT', 'm...mttm...m', '.....mm.....'],
  water: ['.....DD.....', '.....aD.....', '....aaaD....', '....AaaD....', '...AAaaaD...', '..aAaaaaaD..', '..AAaaaaaD..', '..AaaaaaaD..', '..aaaaaaDD..', '...aaaaDD...', '....DDDD....', '............'],
  seed: ['......b.....', '.....b......', '...bbbbbb...', '..bBbBbBbb..', '..bbbbbbbb..', '..nnnnnnnn..', '...lwwwwd...', '...lwwwwd...', '...lwwwwd...', '....lwwd....', '.....dd.....', '............'],
  roast: ['.........vv.', '........vfvv', '........ffv.', '....nnnnf...', '..nBBbbbn...', '.nBBbbbbbn..', '.nBbbbbbbn..', 'nBbbbbbbbn..', 'nBbbbbbbn...', 'nbbbbbbnn...', '.nbbbbnn....', '..nnnnn.....'],
  fish: ['............', '....iiii..i.', '..iIIIIIiii.', '.iIkIIIIIii.', '..iIIIIIi.i.', '....iiii....', '.......iiii.', '.i..iiIIIIIi', '.iiiIIIIIkIi', '.i.iiIIIIIi.', '.......iii..', '............'],
  gold: ['............', '............', '............', '......yy....', '.....yYYo...', '....yYyyyo..', '....yyyyoo..', '..yy.oooyyo.', '.yYYo.yYYyo.', 'yYyyyoyYyyyo', 'yyyyoo.yyyoo', '.oooo...oo..'],
  meat: ['.........vv.', '........vfvv', '........ffv.', '....ccccf...', '..cCCrrrc...', '.cCCrrrrrc..', '.cCrrrrrrc..', 'cfCrrrrrrc..', 'cfrrrrrrc...', 'cffrrrrcc...', '.cffrrcc....', '..ccccc.....'],
};
export const goodPic = (what: Good): Pic => ({ key: `good|${what}`, w: 12, h: 12, ax: 0, ay: 0, draw: (c, x, y) => put(c, x, y, SMALL[what]) });

/* ---- what several buttons are put together from ---- */
const UP = ['....zz....', '...zyyz...', '..zyyyyz..', '.zyyyyyyz.', '.zzzyyzzz.', '...zyyz...', '...zzzz...'], DOWN = [...UP].reverse();
export { UP, DOWN };
/** A load on its way up into the arms, down to the ground, or in among others. */
export const moved = (what: Good, way: 'up' | 'down', into?: readonly string[]): Pic => ({ key: `icon|${way}|${what}|${into ? into.join('') : ''}`, w: SIDE, h: SIDE, ax: 0, ay: 0, draw: (c, x, y) => { if (into) put(c, x, y, into); put(c, x, y + (way === 'up' ? 4 : into ? 1 : 0), SMALL[what]); if (way === 'up') put(c, x + 7, y, UP); else put(c, x + 7, y + 9, DOWN); } });
export const FLOOR = ['', '', '', '', '', '', '', '', '', '', '', '', '', 'eeeeeeeeeeeee', '.ggggggggggg.'];
export const AXE = ['........kkkk', '.......kIIIIk', '......kIiiiijk', '......kIiiijkk', '......kIiijkwlk', '......kjjkkwlk', '.......kkwwlk', '........kwlk', '.......kwlk', '......kwlk', '.....kwlk', '....kwlk', '...kwlk', '..kwlk', '..kdk', '...k'];
export const PICK = ['....kkkkkk', '..kkIIIIiikk', '.kIiikkkkiijk', 'kIikk.kwk.kijk', 'kik..kwlk..kjk', 'kk...kwlk...kk', '.....kwlk', '.....kwlk', '.....kwlk', '.....kwlk', '.....kwlk', '.....kwlk', '.....kwlk', '.....kwdk', '.....kddk', '......kk'];
export const HAMMER = ['...kkkkkkkk', '..kIIIIIIIik', '..kIiiiiiijk', '..kIiiiiiijk', '..kjjjjjjjjk', '...kkkkkkkk', '.....kwlk', '.....kwlk', '.....kwlk', '.....kwlk', '.....kwlk', '.....kwlk', '.....kwlk', '.....kwdk', '......kk'];
/** A stone beside it: made of that, by hand. */
export const STONED = ['', '', '', '', '', '', '', '', '', '', '.........LLL', '........LssSS', '........LsSSx', '.........xxx'];
export const FLAME = ['', '......R', '......RR', '.....RRR..R', '....RRuR.RR', '...RRuuRRRR', '...RuuyuuRR', '..RRuyyyuuR', '..RuuyYyyuR', '..RuyYYYyuR', '...RuyYyuR', '....RRRRR'];
export const LOGS = ['', '', '', '', '', '', '', '', '', '', '', '.kk........kk', '.kpkkkkkkkkpk', '..kwwwwwwwwk', '.kpkkddddkkpk', '.kk........kk'];
export const SPEAR = ['.............LL', '............LsS', '...........LssS', '...........psS', '..........kpk', '.........kwk', '........kwk', '.......kwk', '......kwk', '.....kwk', '....kwk', '...kwk', '..kwk', '.kwk', '.kk'];
export const TORCH = ['.......R', '......RR..R', '.....RuR.R', '.....RuuRR', '....RuyyuR', '....RuYyuR', '.....RyyR', '.....kkkk', '.....kddk', '......kwk', '......kwk', '......kwk', '......kwk', '......kwk', '......kwk', '.......k'];
export const PINE = ['.......H', '......HGH', '......HGH', '.....HGGgH', '....HGGggH', '.....HGgH', '....HGGggH', '...HGGGgggH', '....HGGggH', '...HGGGgggH', '..HGGGGggggH', '...HHHHHHHH', '......kwk', '......kwk', '.....kwwdk'];
export const POST = ['...R', '..RuR', '..RyR', '.kkkkk', '.kdwdk', '..kkk', '...k', '..kwk', '..kwk', '..kwk', '..kwk', '..kwk', '..kwk', '..kwk', '.kkwkk', '.eeeee'];

/** For a kind that has no picture of its own yet: a hand held open. */
/** A piece of road, as it lies on the ground. */
export const ROAD = ['', '.........kkkk', '.gg.....kpTTk', '......kkpTTk..g', '....kkpTTTk', '...kpTTTkk', '..kpTTTk....gg', '..kpTTTk', '..kpTTTTkk', '...kpTTTTTkk', 'g...kkpTTTTTk', '......kkpTTTTk', '........kpTTTTk', '.gg.....kpTTTTk', '.......kpTTTTTk', '......kkkkkkkk'] as const;
export const PLAIN = icon('plain', ['', '......zz.zz', '...zzzPzzPz', '...zPzPzPPz', '...zPzPzPPzzz', '...zPzPzPPzPz', '...zPPPPPPzPz', '.zzzPPPPPPPPz', '.zPzPPPPPPPPz', '.zPPPPPPPPPPz', '..zPPPPPPPPz', '...zPPPPPPPz', '....zPPPPPz', '.....zvvvz', '.....zzzzz']);
export const isGood = (g: unknown): g is Good => typeof g === 'string' && g in SMALL;
/** The two buttons of the page itself. */
export const MAKE = icon('make', ['..kkkkkk', '.kIIiiiik', '.kIiiiijkk', '.kIiiiijk', '..kkwwkk', '....kwwk...yy', '....kwwk..yWWy', '....kwwk...yy', '....kwwk', '....kwwk', '....kwwk', 'kkkkkkkkkkkkkkk', 'klllllllllllllk', 'kwwwwwwwwwwwwdk', 'kkkkkkkkkkkkkkk', '.kdk.......kdk']);
export const MORE = icon('more', ['', '', '', '', '', '.kkk..kkk..kkk', 'kyyykkyyykkyyyk', 'kyyykkyyykkyyyk', 'kyyykkyyykkyyyk', '.kkk..kkk..kkk']);

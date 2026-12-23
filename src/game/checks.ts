/* For the checks only: `scripts/game/` imports this from dist/ and nothing from src/. */
export * from './index.ts';
export * from './land/survey.ts';
export { wildMap } from './land/wild.ts';
export { generateMap } from '../gen.ts';
export * from './big.ts';
export { SHEETS } from './parts/sheets.ts';
export { makeSteady } from './page/steady.ts';
export { tapGo } from './page/ground.ts';
export { LINE, linesOf, plain, small, under, words } from './page/words.ts';
export { ICONS } from './parts/icons.ts';
export { armed, full, has } from './having.ts';
export { miscounted } from './parts/work/claims.ts';
export { uncounted } from './parts/hands/carried.ts';
export { larderOf } from './parts/life/larder.ts';
export * as deer from './parts/deer/rules.ts';

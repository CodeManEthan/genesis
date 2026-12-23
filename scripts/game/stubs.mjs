// Writes a stub for every part of PART_NAMES that has no folder yet, and the five lists that name them all.
// Safe to run again: a file that is there is never written over, but for the lists.   node scripts/game/stubs.mjs
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PART_NAMES } from '../../src/game/types.ts';

const dir = fileURLToPath(new URL('../../src/game/parts/', import.meta.url));
const once = (f, text) => { if (!existsSync(dir + f)) writeFileSync(dir + f, text); };
for (const n of PART_NAMES) {
  mkdirSync(dir + n, { recursive: true });
  once(`${n}/words.ts`, `/** The lines the \`Say\`s of this part point at. */\nexport const text: Record<string, string> = {};\n`);
  once(`${n}/rules.ts`, `import type { Part } from '../../types.ts';\nimport { text } from './words.ts';\n\n/** Not built yet: version 0 is what keeps a part out. */\nexport const part: Part = { name: '${n}', version: 0, things: {}, text };\nexport const offers = {};\n`);
  once(`${n}/paint.ts`, `import type { Painter } from '../../page/types.ts';\n\nexport const painters: Painter[] = [];\n`);
  once(`${n}/icons.ts`, `import type { Icons } from '../../page/types.ts';\n\nexport const icons: Icons = {};\n`);
  once(`${n}/panel.tsx`, `import type { Panel } from '../../page/types.ts';\n\nexport const panels: Panel[] = [];\n`);
  once(`${n}/sheet.tsx`, `import type { Sheet } from '../../page/types.ts';\n\nexport const sheets: Sheet[] = [];\n`);
}
const head = '/* Written by scripts/game/stubs.mjs: every part, by name, in the order its effects are applied. */\n';
const all = (file, what) => PART_NAMES.map((n) => `import { ${what} as ${n} } from './${n}/${file}';\n`).join('');
const names = PART_NAMES.join(', ');
writeFileSync(dir + 'all.ts', `${head}import type { Offers } from '../offers.ts';\nimport type { Part, PartName } from '../types.ts';\n${PART_NAMES.map((n) => `import * as ${n} from './${n}/rules.ts';\n`).join('')}
/** Every part with what it answers to the others. A version above 0 is what turns one on. */
export const PARTS: Record<PartName, { part: Part; offers: Partial<Offers[keyof Offers]> }> = { ${names} };
/** For \`live\`, \`open\` and \`offersOf\`. */
export const parts: readonly Part[] = [${PART_NAMES.map((n) => `${n}.part`).join(', ')}];
`);
writeFileSync(dir + 'painters.ts', `${head}import type { Painter } from '../page/types.ts';\n${all('paint.ts', 'painters')}\nexport const PAINTERS: readonly Painter[] = [${names}].flat();\n`);
writeFileSync(dir + 'icons.ts', `${head}import type { Icons } from '../page/types.ts';\n${all('icons.ts', 'icons')}\nexport const ICONS: Readonly<Icons> = Object.assign({}, ${names});\n`);
writeFileSync(dir + 'panels.ts', `${head}import type { Panel } from '../page/types.ts';\n${all('panel.tsx', 'panels')}\nexport const PANELS: readonly Panel[] = [${names}].flat();\n`);
writeFileSync(dir + 'sheets.ts', `${head}import type { Sheet } from '../page/types.ts';\n${all('sheet.tsx', 'sheets')}\nexport const SHEETS: readonly Sheet[] = [${names}].flat();\n`);

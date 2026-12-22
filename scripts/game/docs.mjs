// The code in docs/game/{foundation,core,survey}.md is the code in src/game: `node scripts/game/docs.mjs` writes it there again,
// and `tidy` fails when the two differ.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (f) => fileURLToPath(new URL(`../../${f}`, import.meta.url));
/** Which code block of which page is which file. */
const PLACES = [
  ['docs/game/foundation.md', 0, 'src/game/types.ts'],
  ['docs/game/core.md', 0, 'src/game/core.ts'], ['docs/game/core.md', 1, 'src/game/save.ts'],
  ['docs/game/survey.md', 0, 'src/game/land/survey.ts'], ['docs/game/survey.md', 1, 'src/game/land/wild.ts'], ['docs/game/survey.md', 2, 'src/game/land/house.ts'],
];
export function docs(write = false) {
  const wrong = [];
  for (const [page, n, file] of PLACES) {
    const old = readFileSync(at(page), 'utf8'); const code = readFileSync(at(file), 'utf8').trimEnd() + '\n'; let i = -1;
    const now = old.replace(/```ts\n([\s\S]*?)```/g, (all) => (++i === n ? '```ts\n' + code + '```' : all));
    if (now !== old) { wrong.push(`${page} does not show ${file} as it is`); if (write) writeFileSync(at(page), now); }
  }
  return wrong;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const l of docs(true)) console.log('written again:', l);

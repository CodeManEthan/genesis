/**
 * Builds preview/battle.html: one file that asks the network for nothing.
 *
 *   node bench/build.mjs
 *
 * The people and the light are not on main yet, so the engine's source is read
 * from the one commit named below, into bench/.cache, and bundled from there.
 * Nothing in src/ is used or changed. Needs `npm install` in the root (for
 * esbuild) and rustc with the wasm32-unknown-unknown target; without rustc the
 * page still builds and says that the second language is missing.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

export const ART = 'f82d71feaae8b332a73f94bd9e5b39c244aaf784';
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const cache = join(here, '.cache');
const art = join(cache, ART.slice(0, 8));

if (!existsSync(join(art, 'src'))) {
  mkdirSync(art, { recursive: true });
  const git = (args, more = {}) => execFileSync('git', args, { cwd: root, maxBuffer: 1 << 28, ...more });
  try { git(['cat-file', '-e', ART], { stdio: 'ignore' }); } catch { git(['fetch', 'origin', 'claude/genesis-second-pictures']); }
  execFileSync('tar', ['x', '-C', art], { input: git(['archive', ART, 'src']) });
}

let wasm = '';
try {
  const out = join(cache, 'sim.wasm');
  execFileSync('rustc', [
    '--edition', '2021', '--crate-type', 'cdylib', '--target', 'wasm32-unknown-unknown',
    '-C', 'opt-level=3', '-C', 'panic=abort', '-C', 'strip=symbols', '-C', 'lto=fat', join(here, 'sim.rs'), '-o', out,
  ], { stdio: 'inherit' });
  wasm = readFileSync(out).toString('base64');
} catch { console.warn('no rustc for wasm32: the page is built without the second language'); }

const common = {
  bundle: true, write: false, format: 'iife', target: 'chrome110', minify: true, legalComments: 'none',
  alias: { '#engine': join(art, 'src') }, logLevel: 'warning',
};
const worker = (await build({ ...common, entryPoints: [join(here, 'sim-worker.ts')] })).outputFiles[0].text;
const js = (await build({
  ...common, entryPoints: [join(here, 'page.ts')],
  define: { WASM: JSON.stringify(wasm), WORKER: JSON.stringify(worker) },
})).outputFiles[0].text;

const html = readFileSync(join(here, 'page.html'), 'utf8').replace('/*SCRIPT*/', () => js.replaceAll('</script', '<\\/script'));
mkdirSync(join(root, 'preview'), { recursive: true });
writeFileSync(join(root, 'preview', 'battle.html'), html);
console.log(`preview/battle.html ${(html.length / 1024).toFixed(0)} KB, wasm ${(wasm.length * 0.75 / 1024).toFixed(0)} KB`);

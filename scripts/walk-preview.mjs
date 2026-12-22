// Write preview/walk.html: the /play page as one file that asks the network
// for nothing, to open from disk or send to a phone. The markup and styles are
// read out of play.astro, so the two cannot drift.
//
// Usage: node scripts/walk-preview.mjs

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// esbuild comes with tsup; react from the package's own peers.
const require = createRequire(createRequire(join(root, 'package.json')).resolve('tsup'));
const { build } = require('esbuild');

const page = readFileSync(join(root, 'site/src/pages/play.astro'), 'utf8');
const styles = [...page.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
const html = page
  .slice(page.indexOf('<!doctype html>'), page.indexOf('</html>') + 7)
  .replace(/<TheGenesis[^>]*\/>/, '<div id="play" style="height:100%"></div>')
  .replaceAll("{' '}", ' ');
if (!html.includes('id="play"')) throw new Error('play.astro no longer mounts <TheGenesis />');

const out = await build({
  stdin: {
    contents: `
      import { createElement } from 'react';
      import { createRoot } from 'react-dom/client';
      import TheGenesis from './src/TheGenesis.tsx';
      createRoot(document.getElementById('play')).render(createElement(TheGenesis, { avatar: true }));`,
    resolveDir: root,
    loader: 'js',
  },
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  target: 'es2020',
  jsx: 'automatic',
  legalComments: 'none',
  define: { 'process.env.NODE_ENV': '"production"' },
});
const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
const file = html
  .replace('</head>', () => `  <style>${styles}</style>\n  </head>`)
  .replace('</body>', () => `  <script>${js}</script>\n  </body>`);
mkdirSync(join(root, 'preview'), { recursive: true });
writeFileSync(join(root, 'preview/walk.html'), file);
console.log(`preview/walk.html ${(file.length / 1024).toFixed(0)} KB`);

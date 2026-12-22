/**
 * Genesis — the playable valley as one file.
 *
 *   npm run preview:valley     # writes preview/valley.html
 *
 * React, the engine and the page, bundled into a single HTML file that asks
 * the network for nothing, so it can be opened straight off a phone.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = await build({
  stdin: {
    contents: `import { createRoot } from 'react-dom/client';
import { createElement } from 'react';
import TheValley from './src/TheValley.tsx';
createRoot(document.getElementById('valley')).render(createElement(TheValley));`,
    resolveDir: root,
    loader: 'tsx',
  },
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2020',
  jsx: 'automatic',
  charset: 'utf8',
  define: { 'process.env.NODE_ENV': '"production"' },
});
// A closing tag inside a string would end the script early.
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>Genesis — the valley</title>
<link rel="icon" href="data:,">
<style>html,body{height:100%;margin:0;background:#3f7f66}#valley{position:fixed;inset:0}</style>
</head>
<body>
<div id="valley"></div>
<script>${js}</script>
</body>
</html>
`;
mkdirSync(join(root, 'preview'), { recursive: true });
writeFileSync(join(root, 'preview/valley.html'), html);
console.log(`preview/valley.html ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);

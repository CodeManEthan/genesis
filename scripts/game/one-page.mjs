// The game as one HTML file that asks the network for nothing: for the phone app, for a check, or to open from a folder.
//   node scripts/game/one-page.mjs [out.html] [--big]     --big: leave the names in, for looking for a fault
// Then: node scripts/phone-build.mjs out.html --version 2 --news "One plain line." --out <folder>
// `/speed` is in it: the button on its first screen, or `?speed` behind its address.
import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const ENTRY = `
import { createRoot } from 'react-dom/client';
import { createElement } from 'react';
import TheGame from './src/game/page/TheGame.tsx';
createRoot(document.getElementById('game')).render(createElement(TheGame, { whole: true }));`;

/** The page as text. */
export async function onePage({ big = false } = {}) {
  const r = await build({
    stdin: { contents: ENTRY, resolveDir: root, loader: 'tsx', sourcefile: 'one-page.tsx' }, bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2022', jsx: 'automatic',
    minify: !big, legalComments: 'none', define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
  });
  const js = r.outputFiles[0].text.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:">
<link rel="icon" href="data:,">
<title>Genesis</title>
<style>html,body{height:100%;margin:0;background:#3f7f66;overscroll-behavior:none}main{position:fixed;inset:0}</style>
</head>
<body>
<main id="game"></main>
<script>${js}</script>
</body>
</html>
`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = resolve(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'game.html'); const html = await onePage({ big: process.argv.includes('--big') });
  mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, html); console.log(`${out}: ${Math.round(html.length / 1024)} KB`);
}

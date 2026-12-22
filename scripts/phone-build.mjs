// Take a finished game page, one HTML file that asks the network for nothing,
// and write what the phone app fetches: the page under its version's name, and
// latest.json, which says what it is.
//
// Usage: node scripts/phone-build.mjs <page.html> --version 2 --news "One plain line." --out <folder>
//   --date 2026-01-31   the day it was made (today unless given)
//   --needs-app 1       the lowest app version it runs in
//   --stand-in          the page knows nothing of the app: add a few lines that report it started
//
// Needs Node 22.18 or newer and nothing else.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const LARGEST = 40 * 1024 * 1024;

function stop(why) {
  console.error(`phone-build: ${why}`);
  process.exit(1);
}

/** src/phone-bridge.ts as a plain script that leaves `connectPhone` in scope. */
export function bridgeScript() {
  const ts = readFileSync(join(root, 'src/phone-bridge.ts'), 'utf8');
  return stripTypeScriptTypes(ts).replace(/^export /gm, '').replace(/^\s*\n/gm, '');
}

/** For a page that doesn't call the bridge: started once a canvas has been painted, and the address as its log. */
const STAND_IN = `(() => {
${bridgeScript()}
const phone = connectPhone();
phone.onHandover(() => ({ log: location.search, state: document.title }));
const look = () => {
  const c = document.querySelector('canvas');
  if (c && c.width > 1 && c.clientHeight > 1) requestAnimationFrame(() => requestAnimationFrame(() => phone.started()));
  else setTimeout(look, 100);
};
look();
})();`;

export function buildPhone({ page, version, news, out, date, needsApp = 1, standIn = false }) {
  let html = readFileSync(page, 'utf8');
  if (!/^\s*<!doctype html>/i.test(html)) stop(`${page} is not a whole HTML page`);
  if (standIn) {
    const end = html.lastIndexOf('</body>');
    if (end < 0) stop(`${page} has no </body>`);
    html = `${html.slice(0, end)}<script>${STAND_IN}</script>\n${html.slice(end)}`;
  }
  const bytes = Buffer.from(html);
  if (bytes.length > LARGEST) stop(`the page is ${bytes.length} bytes and the app takes at most ${LARGEST}`);
  const whole = (n, what) => (Number.isInteger(n) && n >= 1 && n <= 999_999 ? n : stop(`${what} must be a whole number from 1`));
  whole(version, '--version');
  whole(needsApp, '--needs-app');
  if (!news || news.length > 200 || /[\p{Cc}\p{Cf}]/u.test(news)) stop('--news must be one plain line of at most 200 characters');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) stop('--date must look like 2026-01-31');

  const file = `genesis-${version}.html`;
  const latest = join(out, 'latest.json');
  if (existsSync(latest)) {
    const old = JSON.parse(readFileSync(latest, 'utf8')).version;
    // A phone never fetches a number it already knows, so a number is used once.
    if (version <= old) stop(`${latest} is already at version ${old}: the new one must be higher`);
  }
  mkdirSync(out, { recursive: true });
  const entry = {
    version,
    date,
    news,
    file,
    size: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    needsApp,
  };
  writeFileSync(join(out, file), bytes);
  writeFileSync(latest, `${JSON.stringify(entry, null, 2)}\n`);
  return entry;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values: v, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      version: { type: 'string' },
      news: { type: 'string' },
      out: { type: 'string' },
      date: { type: 'string' },
      'needs-app': { type: 'string', default: '1' },
      'stand-in': { type: 'boolean', default: false },
    },
  });
  if (positionals.length !== 1 || !v.version || !v.out) stop('say which page, --version, --news and --out');
  const e = buildPhone({
    page: positionals[0],
    version: Number(v.version),
    news: v.news,
    out: v.out,
    date: v.date ?? new Date().toISOString().slice(0, 10),
    needsApp: Number(v['needs-app']),
    standIn: v['stand-in'],
  });
  console.log(`${join(v.out, e.file)}  ${e.size} bytes  sha256 ${e.sha256}`);
  console.log(`${join(v.out, 'latest.json')}  version ${e.version}, needs app ${e.needsApp}`);
}

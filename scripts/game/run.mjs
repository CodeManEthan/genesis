// npm run check:game, after npm run build. Every check of the game, one line each with its number; fails when one of them does.
//   node scripts/game/run.mjs                 all: the laws and every *.check.mjs and tidy side by side, then the page and big.mjs, each alone, because they measure time
//   node scripts/game/run.mjs tidy land       only these files
//   node scripts/game/run.mjs laws:squads     only the laws, or the lines of another file, with this word in their name
//   JOBS=2                                    how many processors to use at most
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('.', import.meta.url)); const began = performance.now();
if (!existsSync(`${dir}../../dist/game/checks.js`)) { console.log('There is no dist/game/checks.js: npm run build first.'); process.exit(1); }
const files = Object.fromEntries([['laws', 'laws.mjs'], ...readdirSync(dir).filter((f) => f.endsWith('.check.mjs')).sort().map((f) => [f.slice(0, -10), f]), ['tidy', 'tidy.mjs'], ['big', 'big.mjs']]);
const asked = process.argv.slice(2).map((a) => a.split(':')); const strange = asked.filter(([n]) => !files[n]);
if (strange.length) { console.log(`There is no ${strange.map(([n]) => n).join(', ')}. There are: ${Object.keys(files).join(', ')}`); process.exit(1); }
const names = Object.keys(files).filter((n) => !asked.length || asked.some(([a]) => a === n)); const cores = Number(process.env.JOBS) || availableParallelism();
const shared = mkdtempSync(`${tmpdir()}/genesis-surveys-`); const bad = []; const running = new Set(); // the surveys of one run, measured once
const run = (name, jobs) => new Promise((done) => {
  const words = asked.filter(([a, w]) => a === name && w).map(([, w]) => w); const t = performance.now(); let out = '';
  const p = spawn(process.execPath, [dir + files[name], ...words], { env: { ...process.env, JOBS: String(jobs), GENESIS_SURVEYS: shared }, stdio: ['ignore', 'pipe', 'pipe'], timeout: 600_000 }); running.add(p);
  for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { out += d; });
  p.on('close', (code) => { running.delete(p); if (code !== 0) bad.push(name); console.log(`${files[name]}  ${((performance.now() - t) / 1000).toFixed(0)} s${code !== 0 ? `  FAILS${code === null ? ', stopped before it was done' : ''}` : ''}\n${out.trimEnd().replace(/^/gm, '  ')}`); done(); });
});
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { for (const p of running) p.kill(); rmSync(shared, { recursive: true, force: true }); process.exit(1); });
const wide = names.filter((n) => n === 'land' || n === 'laws').reverse(); const rest = names.filter((n) => !wide.includes(n) && n !== 'page' && n !== 'big'); // these two share themselves out among workers
const lane = async (l, jobs) => { for (const n of l) await run(n, jobs); };
await Promise.all([lane(wide, rest.length ? Math.max(1, cores - 1) : cores), lane(rest, Math.max(1, Math.min(2, cores - 1)))]);
if (names.includes('page')) await run('page', cores); // these two measure time, so each has the machine to itself
if (names.includes('big')) await run('big', cores);
rmSync(shared, { recursive: true, force: true });
console.log(`${bad.length ? `FAILS: ${bad.join(', ')}` : 'All hold'}, ${((performance.now() - began) / 1000).toFixed(0)} s`); if (bad.length) process.exitCode = 1;

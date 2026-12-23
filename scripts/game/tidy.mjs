// Reads the text of the game's files, and what the parts say of themselves, and tells what is out of place. Fails when a list below is not empty.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { docs } from './docs.mjs';
import { G } from './lib.mjs';
import { plainWords } from './words.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url)); const read = (f) => readFileSync(root + f, 'utf8');
const under = (dir) => (existsSync(root + dir) ? readdirSync(root + dir, { recursive: true, withFileTypes: true }).filter((d) => d.isFile() && /\.(tsx?|mjs)$/.test(d.name)).map((d) => `${d.parentPath}/${d.name}`.replaceAll('//', '/').slice(root.length)).sort() : []);
const trees = new Map(); const tree = (f) => { if (!trees.has(f)) trees.set(f, ts.createSourceFile(f, read(f), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)); return trees.get(f); };
const each = (f, look) => { const go = (n) => { look(n); ts.forEachChild(n, go); }; go(tree(f)); };
const where = (f, n) => `${f}:${tree(f).getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
const isText = (n) => ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n) || ts.isJsxText(n);
const imports = (f) => { const l = []; each(f, (n) => { if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier) l.push([n.moduleSpecifier.text, n, ts.isImportDeclaration(n) && !!n.importClause?.isTypeOnly]); }); return l; };
/** Where an import leads, from the root of the project. */
const leads = (f, to) => (to.startsWith('.') ? new URL(to, `file:///${f}`).pathname.slice(1) : to);

const game = under('src/game'); const parts = game.filter((f) => f.startsWith('src/game/parts/') && f.split('/').length > 4); const partOf = (f) => f.split('/')[3]; const lists = ['all', 'painters', 'panels', 'sheets'].map((n) => `src/game/parts/${n}.ts`);
const rules = [...['types', 'core', 'save', 'offers', 'index', 'big'].map((n) => `src/game/${n}.ts`), ...parts.filter((f) => /\/(rules|words)\.ts$/.test(f)), ...parts.filter((f) => /\.ts$/.test(f) && !/\/(paint|art)\.ts$/.test(f) && !/\/(rules|words)\.ts$/.test(f))];
const strict = rules.filter((f) => !/\/(index|big)\.ts$/.test(f)); const pages = game.filter((f) => f.startsWith('src/game/page/') || /\/(panel|sheet)\.tsx$/.test(f) || /\/(words|paint)\.ts$/.test(f));
const on = (n) => (G.PARTS[n]?.part.version ?? 0) > 0; const checks = [];
const check = (name, find) => checks.push([name, find]);

check('rules know no page, picture or light', () => { const bad = []; for (const f of rules) for (const [to, n] of imports(f)) { const t = leads(f, to); if (/^src\/game\/page\/|^src\/(art[\w-]*|scene|light|camera|marker|townsfolk|living|WalkPad)\.tsx?$|\/(paint|art|panel|sheet)\.tsx?$|\.css$/.test(t) || /^react/.test(t) || !/^src\//.test(t)) bad.push(`${where(f, n)} imports ${t}`); } return [bad, `${rules.length} files`]; });
check('no part reads another part\'s folder', () => { const bad = []; for (const f of parts) for (const [to, n] of imports(f)) { const t = leads(f, to); if (t.startsWith('src/game/parts/') && (t.split('/').length < 5 || partOf(t) !== partOf(f)) && !(partOf(f) === 'work' && t === lists[0])) bad.push(`${where(f, n)} imports ${t}`); } return [bad, `${parts.length} files`]; });
const MATH = new Set(['floor', 'trunc', 'ceil', 'min', 'max', 'abs', 'imul', 'sign']);
check('no clock, no chance but roll, whole numbers', () => { const bad = []; const say = (f, n, w) => bad.push(`${where(f, n)} ${w}`);
  for (const f of strict) each(f, (n) => {
    if (ts.isPropertyAccessExpression(n)) { const o = n.expression.getText(); if (o === 'Math' && !MATH.has(n.name.text)) say(f, n, `uses Math.${n.name.text}`); if (/^(Date|performance|crypto|Intl)$/.test(o)) say(f, n, `reads ${o}`); if (/^(localeCompare|toFixed|toLocaleString)$/.test(n.name.text)) say(f, n, `uses ${n.name.text}`); }
    if (ts.isNewExpression(n) && n.expression.getText() === 'Date') say(f, n, 'reads the clock'); if (ts.isNumericLiteral(n) && !Number.isInteger(Number(n.text.replaceAll('_', '')))) say(f, n, `has ${n.text}`);
    if (ts.isElementAccessExpression(n) && n.expression.getText() === 'Math') say(f, n, 'asks Math by name'); if (ts.isBinaryExpression(n) && [ts.SyntaxKind.AsteriskAsteriskToken].includes(n.operatorToken.kind)) say(f, n, 'uses **');
    if (ts.isCallExpression(n) && /^(setTimeout|setInterval|requestAnimationFrame|fetch)$/.test(n.expression.getText()) && !new RegExp(`function ${n.expression.getText()}\\b`).test(read(f))) say(f, n, `calls ${n.expression.getText()}`);
    if (parts.includes(f) && ts.isPropertyAccessExpression(n) && n.name.text === 'filter' && /^(G\.)?peopleOf\(w\)$/.test(n.expression.getText())) say(f, n, 'goes through everybody: ask for a town or a land');
  }); return [bad, `${strict.length} files`]; });
check('no page while loading', () => { const bad = []; const names = /^(document|window|navigator|localStorage|sessionStorage|matchMedia|HTMLCanvasElement|OffscreenCanvas)$/;
  for (const f of [...game, 'src/camera.ts'].filter((x) => existsSync(root + x))) { const go = (n) => { if (ts.isFunctionLike(n) || ts.isTypeNode(n) || ts.isInterfaceDeclaration(n)) return; if (ts.isIdentifier(n) && names.test(n.text) && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n) && !ts.isPropertyAssignment(n.parent) && !ts.isTypeOfExpression(n.parent)) bad.push(`${where(f, n)} reads ${n.text} while loading`); ts.forEachChild(n, go); }; go(tree(f)); } return [bad, `${game.length} files`]; });
/** Who may hold a canvas: the stage; the page and the sheets, to show one `Pic` inside a panel or on /catalog; the speed page, which times the homepage's light. */
const CANVAS = { 'src/game/page/stage-canvas.ts': 'the stage', 'src/game/page/Picture.tsx': 'one Pic in a panel or on a sheet', 'src/game/page/Speed.tsx': 'times the old light beside the new' };
check('only the stage draws on a canvas', () => { const bad = []; for (const f of game) { if (CANVAS[f]) continue; each(f, (n) => { if (ts.isCallExpression(n) && /(^|\.)(getContext|renderGenesis|paintNight|transferControlToOffscreen)$/.test(n.expression.getText())) bad.push(`${where(f, n)} calls ${n.expression.getText()}`); if (ts.isNewExpression(n) && n.expression.getText() === 'OffscreenCanvas') bad.push(`${where(f, n)} makes a canvas`); }); } return [bad, `${game.length} files`]; });
check('the camera\'s sums are in one file', () => { const bad = []; const all = ['TheGenesis.tsx', 'TheValley.tsx', 'camera.ts', 'WalkPad.tsx', 'PastDays.tsx'].map((f) => `src/${f}`).filter((f) => existsSync(root + f)).concat(game); let found = 0;
  for (const name of ['snapZoom', 'fitCam', 'clampCam', 'followCam', 'walkZoom', 'stepZoom', 'LEAD_X', 'LEAD_Y']) { const at = []; for (const f of all) each(f, (n) => { if ((ts.isFunctionDeclaration(n) || ts.isVariableDeclaration(n)) && n.name?.getText() === name) at.push(where(f, n)); }); const files = new Set(at.map((x) => x.split(':')[0])); if (files.size > 1) bad.push(`${name} in ${at.join(' and ')}`); if (files.size) found++; } return [bad, `${found} of them found${existsSync(`${root}src/camera.ts`) ? '' : ', and no src/camera.ts yet'}`]; });

/* ---- kinds and lines ---- */
const KIND = new RegExp(`^(${G.PART_NAMES.join('|')})/[a-z][a-z-]*$`); const inside = (n, name) => ts.isPropertyAssignment(n.parent) && n.parent.name.getText() === name;
const texts = (e) => (!e ? [] : isText(e) ? [e] : ts.isConditionalExpression(e) ? [...texts(e.whenTrue), ...texts(e.whenFalse)] : ts.isAsExpression(e) || ts.isParenthesizedExpression(e) ? texts(e.expression) : []);
check('every kind that is made is named and is on a sheet', () => { const bad = []; const shown = new Set((G.SHEETS ?? []).flatMap((s) => s.kinds)); const seen = new Set();
  for (const f of ['src/game/core.ts', ...parts]) { if (parts.includes(f) && !on(partOf(f))) continue; each(f, (n) => { if (!ts.isObjectLiteralExpression(n)) return; const get = (k) => n.properties.find((p) => ts.isPropertyAssignment(p) && p.name.getText() === k)?.initializer; const kind = get('kind'); if (!kind || !(get('do')?.getText() === "'thing'" || (get('land') && get('id')))) return; for (const t of texts(kind)) if (![...seen].some((x) => x.startsWith(`${t.text} `))) seen.add(`${t.text} ${where(f, t)}`); }); }
  for (const [n, p] of Object.entries(G.PARTS)) if (on(n)) for (const k of Object.keys(p.part.things ?? {})) if (![...seen].some((x) => x.startsWith(`${n}/${k} `))) seen.add(`${n}/${k} the things of ${n}`); let counted = 0;
  for (const s of seen) { const [k, at] = [s.slice(0, s.indexOf(' ')), s.slice(s.indexOf(' ') + 1)]; const owner = k.split('/')[0]; if (!KIND.test(k)) { bad.push(`${k} at ${at} belongs to no part`); continue; } if (!on(owner) && !shown.has(k) && !Object.keys(G.PARTS[owner].part.things ?? {}).length && !(on('hands') && on('life'))) continue; counted++; if (!Object.hasOwn(G.PARTS[owner].part.things ?? {}, k.slice(owner.length + 1))) bad.push(`${k} at ${at} is not in the things of ${owner}`); if (!shown.has(k)) bad.push(`${k} at ${at} is on no sheet`); }
  return [[...new Set(bad)], `${counted} kinds, ${shown.size} on ${(G.SHEETS ?? []).length} sheets${G.SHEETS ? '' : ' (checks.ts gives no SHEETS)'}`]; });
check('every line has its words', () => { const bad = []; let n0 = 0; const look = (f, k, at) => { const [owner, name] = [k.slice(0, k.indexOf('/')), k.slice(k.indexOf('/') + 1)]; if (!on(owner)) return; n0++; if (!(name in (G.PARTS[owner].part.text ?? {}))) bad.push(`${k} at ${at} has no words`); };
  for (const f of game) if (f !== 'src/game/big.ts') each(f, (n) => { if (isText(n) && KIND.test(n.text) && (inside(n, 'key') || (ts.isConditionalExpression(n.parent) && inside(n.parent, 'key')) || (ts.isCallExpression(n.parent) && /^(say|line|why)$/.test(n.parent.expression.getText())))) look(f, n.text, where(f, n)); }); return [bad, `${n0} lines`]; });

/* ---- words ---- */
const WORDS = [[/\b(you|your|yours|yourself|yourselves|you're|you've)\b/i, 'says "you"'], [/\b(founders?|hero(es|ine|ines)?|protagonist|main (one|character|person|hero)|chosen one)\b/i, 'calls somebody the main one'], [/\b(lasts?|lasting|enough|left|worth|supply)\b[^.]{0,24}\bdays?\b|\bdays?\b[^.]{0,16}\b(of food|of meals|left|worth|supply)\b|\b(food|meals) (left )?for (\{|\d|\w+ days)|\bruns? out\b/i, 'says how long something lasts'], [/\b(life ?span|years to live|dies of age|old age|years left)\b/i, 'counts how long people live']];
check('the words on the page', () => { const bad = []; let n0 = 0; for (const f of pages) each(f, (n) => { if (!isText(n) || ts.isImportDeclaration(n.parent) || ts.isExportDeclaration(n.parent) || ts.isLiteralTypeNode(n.parent)) return; const t = n.text.trim(); if (!t) return; n0++; if (/^[\w-]+$/.test(t) && !/^(you|hero|founder)$/i.test(t)) return; for (const [re, what] of WORDS) if (re.test(t)) bad.push(`${where(f, n)} ${what}: ${JSON.stringify(t.slice(0, 60))}`); }); return [bad, `${n0} texts in ${pages.length} files`]; });
check('plain words, as docs/game/words.md has them', plainWords);
/** Where `food` may be asked for by name. Everywhere else it is `feeds` and `EDIBLE`, or meat would be forgotten. */
const FOOD = [
  ['src/game/types.ts', /./, 'the table itself, the list of goods, the part of that name'], ['src/game/offers.ts', /./, 'the part of that name; a keep of `food` means meals of anything'],
  [/^src\/game\/parts\/(food\/|all\.ts|painters\.ts|panels\.ts|sheets\.ts|icons\.ts)/, /./, 'the part of that name'], ['src/game/big.ts', /holds:/, 'the stores of the made-up world begin with it'],
  ['src/game/parts/life/rules.ts', /holds:|store|pile|needs\(|life\/feed/i, 'the store and the pile begin with it'], ['src/game/parts/hands/rules.ts', /forage|holds:|keep|berr|roomy\(/i, 'what foraging gives, and what a store is asked to keep'],
  [/\/(art|paint|sheet|panel)\.tsx?$|^src\/game\/page\//, /food:|case 'food'|'food'\]?:/, 'a picture or a word for each good'], [/\/words\.ts$/, /food:/, 'a word for each good'],
  ['src/game/parts/jobs/rules.ts', /HAUL|jobs\/(line|reach)/, 'what the line and the net give'], ['src/game/parts/jobs/table.ts', /draught:/, 'the berries in the draught'],
];
check('food by name only where berries, a store or a keep are meant', () => { const bad = []; let n0 = 0; for (const f of game) { const lines = read(f).split('\n'); each(f, (n) => { const up = n.parent; const named = (ts.isStringLiteral(n) && n.text === 'food' && (ts.isElementAccessExpression(up) || ts.isCallExpression(up) || ts.isArrayLiteralExpression(up) || ts.isCaseClause(up) || (ts.isBinaryExpression(up) && /[=!]==/.test(up.operatorToken.getText())) || inside(n, 'what') || inside(n, 'name')))
      || (ts.isPropertyAccessExpression(n) && n.name.text === 'food' && /(load|holds|goods|has|holder\(.*\)|\bg)[!?]*$/.test(n.expression.getText())) || (ts.isPropertyAssignment(n) && n.name.getText() === 'food' && ts.isPropertyAssignment(up.parent) && /^(holds|cost|then)$/.test(up.parent.name.getText())); if (!named) return; n0++; const line = lines[tree(f).getLineAndCharacterOfPosition(n.getStart()).line]; if (!FOOD.some(([file, re]) => (typeof file === 'string' ? file === f : file.test(f)) && re.test(line))) bad.push(`${where(f, n)}: ${line.trim().slice(0, 90)}`); }); } return [[...new Set(bad)], `${n0} places`]; });

/* ---- files ---- */
check('the documents show the code as it is', () => [docs(), '5 pieces of code']);
check('the checks read the build and not the source', () => { const bad = []; const own = under('scripts/game'); for (const f of own) { if (f.endsWith('stubs.mjs')) continue; each(f, (n) => { const to = (ts.isImportDeclaration(n) && n.moduleSpecifier.text) || (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword && n.arguments[0] && ts.isStringLiteral(n.arguments[0]) && n.arguments[0].text); if (to && /(^|\/)src\//.test(to)) bad.push(`${where(f, n)} imports ${to}`); }); } return [bad, `${own.length} scripts`]; });
check('every part is in every list, under its own name', () => { const bad = []; for (const n of G.PART_NAMES) { if (G.PARTS[n]?.part.name !== n) bad.push(`${n} is missing or calls itself ${G.PARTS[n]?.part.name}`); for (const f of ['rules.ts', 'words.ts', 'paint.ts', 'panel.tsx', 'sheet.tsx']) if (!existsSync(`${root}src/game/parts/${n}/${f}`)) bad.push(`${n} has no ${f}`); for (const l of lists) if (!new RegExp(`from '\\./${n}/`).test(read(l))) bad.push(`${n} is not in ${l}`); } if (G.parts.map((p) => p.name).join() !== G.PART_NAMES.join()) bad.push('the parts are in another order'); return [bad, `${G.PART_NAMES.length} parts, ${G.PART_NAMES.filter(on).length} of them real`]; });

const want = process.argv.slice(2);
for (const [name, find] of checks) { if (want.length && !want.some((x) => name.includes(x))) continue; const [bad, what] = find(); if (bad.length) process.exitCode = 1; console.log(`${bad.length ? 'FAILS' : 'ok   '} tidy, ${name}: ${bad.length ? `${bad.length} wrong; ${bad.slice(0, 6).join('; ')}` : what}`); }

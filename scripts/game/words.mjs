// The words on the screen: short on a button, plain everywhere, and the same in docs/game/words.md as in the code. `tidy` runs it; it reads the build.
//   node scripts/game/words.mjs            what is wrong
//   node scripts/game/words.mjs --write    the last column of docs/game/words.md written again, with a row for every new line
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { G, L, Play, WIDE, heap, surveyFor } from './play.mjs';
import { LINE, linesOf, plain, small, under, words } from '../../dist/game/checks.js';

const root = fileURLToPath(new URL('../../', import.meta.url)); const PAGE = 'docs/game/words.md';
const MOST = { words: 4, letters: 22 }; // on a button, spaces counted, with the longest thing or name that can stand in it
/** Old words and words of a craft. A line that needs one of these is said another way. */
const NEVER = /\b(withy|withies|hurdles?|plait\w*|thrusts?|sounder|draughts?|great net|knotted|elbows?|elbow room|lay out|laid out|shafts?|fell|fells|felled|felling|timbers?|thatch\w*|daub\w*|yokes?|sinews?|snares?|pelts?|hides?|crag|bog|narrows|thicket|forager|foraging|dazed|worn|sound|brew\w*|stretch(es)?|hearth|hew\w*|stok\w*|twigs?)\b/i;
const isOld = (t) => NEVER.test(t.replace(/\{\w+\}/g, '')); // what stands in a line for a value is not shown
/** Buttons with the same words, of which only one can be there at a time: by day or by night. Those with the same first word in their key take turns as well ('torch', 'torch-lay'). */
const TURNS = [['night/feed', 'hands/relight'], ['homes/lie', 'homes/nap'], ['homes/lie-fire', 'homes/nap-fire'], ['homes/lie-low', 'homes/nap-fire'], ['homes/lie-low-wolves', 'homes/nap-fire']];
const takeTurns = (a, b) => a.split('-')[0] === b.split('-')[0] || TURNS.some((l) => l.includes(a) && l.includes(b));

const real = () => Object.entries(G.PARTS).filter(([, x]) => x.part.version);
const lines = () => Object.fromEntries(real().flatMap(([n, x]) => Object.entries(x.part.text ?? {}).map(([k, t]) => [`${n}/${k}`, t])));

/* ---- what is said in worlds ---- */
const thing = (kind, at, more = {}) => [kind.split('/')[0], { do: 'thing', kind, land: L, at, more }];
/** Who is asked: all ten levels, each profession at the fifth and at the tenth, where what can be made changes, and nobody with any. The levels between hold less, since only a number differs there. */
const FROM = [0, 6, 16, 30, 48, 100, 170, 260, 365, 480]; const JOBS = ['forager', 'hunter', 'fisher', 'builder', 'leader', 'smith'];
const WHO = [...FROM.map((_, k) => ({ level: k + 1, aim: k < 4 ? null : JOBS[k % 6], few: ![0, 4, 9].includes(k) })), { level: 5, aim: null }, ...[5, 10].flatMap((level) => JOBS.map((aim) => ({ level, aim })))].filter((x, i, l) => l.findIndex((y) => y.level === x.level && y.aim === x.aim) === i);
const skilled = ({ level, aim }) => ({ aim, trait: aim === 'leader' ? 'charismatic' : 'hardy', practice: Object.fromEntries(JOBS.map((j) => [j, j === aim ? FROM[level - 1] : Math.min(48, FROM[level - 1])])) });
/** Somebody put down at many spots with different things in their arms, by day and by night. Nothing is lived: only what could be done is asked. */
function scan(seeds = [1, 2, 3]) {
  const buttons = new Set(); const nos = new Set(); const makes = new Set(); const bad = new Set(); let n = 0;
  const hold = [{ load: {}, hand: null }, { load: { wood: 2 }, hand: 'spear' }, { load: { withies: 1, wood: 1 }, hand: 'torch' }, { load: { food: 1, hide: 1 }, hand: 'bow', back: 'pack', wear: 'hide' }, { load: { peat: 1, oil: 1, wood: 1 }, hand: 'sack' }, { load: { water: 1 }, hand: null, health: 7 }];
  for (const seed of seeds) {
    const s = surveyFor(seed).places; const p = new Play(seed).met(); p.be(p.a); const town = p.p(p.a).town; const at = (c) => G.stand(p.w, L, c);
    const open = p.near(s.home, (c) => G.openAt(p.w, L, c, 'cart') && G.gridOf(p.w, L).ground[c] === '.' && G.apart2(c, s.home) > 150 && G.apart2(c, s.camp ?? 0) > 100);
    p.put(['life', { do: 'join', name: 'Kestrel', born: -400, look: 1, trait: 'hardy', land: L, at: at(open - 6), town }]); const low = `p${p.w.next - 1}`; p.put(['life', { do: 'hurt', who: low, n: 9, how: { key: 'life/lay-out' } }]);
    p.put(heap({ wood: 9, stone: 9, food: 2, hide: 3, withies: 6 }, open), thing('hands/cart', open + 3, { town, room: 8, pull: 1, puller: null, holds: { wood: 2, food: 1 } }), thing('hands/lying', open, { n: { what: 'axe' } }), thing('hands/fire', open + 5, { town, light: { r: 7, to: p.w.t + 300 } }), thing('night/post', open - 3 * WIDE, { town, light: { r: 5, to: p.w.t }, n: {} }));
    const spots = new Set([open, open + 3, open + 5, open - 6, open - 3 * WIDE, ...Object.values(s).map(at)]); for (const x of G.thingsOf(p.w, L)) { spots.add(at(x.at)); if (!/^(boar|jobs|wolves|river)\//.test(x.kind)) continue; for (const d of [2, -2, 2 * WIDE, -2 * WIDE]) spots.add(at(x.at + d)); }
    for (const pulls of [false, true]) for (const hour of [9, 21]) for (const who of WHO) {
      if (G.hourOf(p.w.t) !== hour) { for (const q of G.peopleOf(p.w)) Object.assign(q, { ate: 1e9, hunger: 0 }); p.to(hour); }
      const from = G.worldText(p.w); const now = G.worldFrom(from); const me = now.people[p.a]; if (!me) continue; Object.assign(me, { plan: null, down: null, health: 10, worn: hour === 9, woke: -1e9, ...skilled(who) });
      if (pulls) { const cart = G.thingsOf(now, L, 'hands/cart')[0]; if (!cart) continue; cart.puller = me.id; me.pulls = cart.id; }
      for (const c of spots) for (const h of pulls || who.few ? hold.slice(0, 2) : hold) {
        Object.assign(me, { back: null, wear: null, health: 10 }, structuredClone(h)); me.u = (c % WIDE) * G.CELL + G.CELL / 2; me.v = Math.floor(c / WIDE) * G.CELL + G.CELL / 2;
        const l = G.offersOf(now, me, G.parts); const by = new Map(); n++;
        for (const o of l) { const t = words(o.say); buttons.add(o.say.key); if (o.make) makes.add(o.say.key); if (o.whyNot) nos.add(o.whyNot.key); long(o.say.key, t).forEach((x) => bad.add(x)); const same = by.get(t); if (same && same.say.key !== o.say.key && !(o.is === 'light' && same.act.on === o.act.on && !!o.whyNot !== !!same.whyNot)) /* the gray one of the two is not shown then: see order.ts */ bad.add(`"${t}" is said by ${same.say.key} and by ${o.say.key} at once`); by.set(t, o); tall(o).forEach((x) => bad.add(x)); if (NEVER.test(small(o.say))) bad.add(`below ${o.say.key}: ${small(o.say)}`); }
      }
    }
  }
  return { buttons, nos, makes, bad: [...bad], n };
}
const long = (key, t) => [...(t.split(' ').length > MOST.words ? [`${key} has ${t.split(' ').length} words: "${t}"`] : []), ...(t.length > MOST.letters ? [`${key} has ${t.length} letters: "${t}"`] : [])];
/** Below a square there is room for two short lines, with the price in goods before it; on the page behind Make the price is pictures, and the lines are a little longer. */
const tall = (o) => { const t = o.make ? (o.whyNot ? words(o.whyNot) : small(o.say)) : under(o); const most = o.make ? LINE.page : LINE.square; return linesOf(t, most) > LINE.most ? [`below ${o.say.key} there are ${linesOf(t, most)} lines: "${t}"`] : []; };
/** The longest that can stand in a button. */
const FULL = (key) => ({ what: /take-up/.test(key) ? 'line' : 'hide', name: 'Juniper', n: 9, old: 'hide' });

/* ---- what is written ---- */
const files = () => ['src/game/page/tips.ts', 'src/game/page/words.ts', 'src/game/page/engine.ts', 'src/game/page/TheGame.tsx', ...['Inside.tsx', 'Naming.tsx', 'making.ts', 'towns.ts', 'account.ts'].map((f) => `src/game/page/${f}`), ...readdirSync(`${root}src/game/parts`, { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap((d) => ['words.ts', 'panel.tsx', 'larder.ts'].map((f) => `src/game/parts/${d.name}/${f}`))].filter((f) => existsSync(root + f));
/** Every text in those files that is shown, not a key or a piece of style. */
function texts() {
  const out = []; for (const f of files()) {
    const tree = ts.createSourceFile(f, readFileSync(root + f, 'utf8'), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const go = (n) => {
      if (ts.isPropertyAssignment(n)) return go(n.initializer);
      if (ts.isImportDeclaration(n) || ts.isTypeNode(n) || (ts.isJsxAttribute(n) && /^(className|style|d|css)$/.test(n.name.getText()))) return;
      if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n) || ts.isJsxText(n)) { const t = n.text.trim(); const shown = ts.isPropertyAssignment(n.parent) && n.parent.initializer === n; if (t && !/[;{]\s*[\w-]+:/.test(t) && (ts.isJsxText(n) || shown || !/^[a-z0-9/_-]+$/.test(t))) out.push([`${f}:${tree.getLineAndCharacterOfPosition(n.getStart()).line + 1}`, t]); }
      ts.forEachChild(n, go);
    }; go(tree);
  } return out;
}
/** The rows of the page: key, what it is, the old line, the new one. */
const ROW = /^\| `([a-z]+\/[\w+-]+)` \| ([^|]*) \| ([^|]*) \| ([^|]*) \|$/;
const rowsOf = (t) => t.split('\n').map((l) => ROW.exec(l)).filter(Boolean).map(([, key, what, old, now]) => ({ key, what: what.trim(), old: old.trim(), now: now.trim() }));

export function plainWords() {
  const bad = []; const say = lines(); const page = readFileSync(root + PAGE, 'utf8'); const rows = rowsOf(page); const { buttons, nos, makes, bad: said, n } = scan(); for (const r of rows) if (r.what === 'why not') nos.add(r.key); bad.push(...said);
  const all = [...new Set([...rows.filter((r) => r.what === 'button').map((r) => r.key), ...buttons])].filter((k) => k in say); const by = new Map();
  for (const k of all) { const t = words({ key: k, with: FULL(k) }); bad.push(...long(k, t)); if (/[.,:]/.test(t)) bad.push(`${k} is more than a button says: "${t}"`); for (const o of by.get(say[k]) ?? []) if (!takeTurns(k, o)) bad.push(`${k} and ${o} both say "${say[k]}"`); by.set(say[k], [...(by.get(say[k]) ?? []), k]); }
  for (const k of Object.keys(say)) if (/[^+]\+$/.test(k) || (nos.has(k) && !k.startsWith('lead/'))) { const made = makes.has(k.replace('+', '')); const t = words({ key: k, with: { n: 9, h: 9, who: 'three', need: k.startsWith('wolves/') ? 3 : 12, has: 9, wood: 9, ...FULL(k), ...(k.endsWith('+') ? { what: 'line', old: 'line' } : {}) } }); if (linesOf(t, made ? LINE.page : LINE.square) > LINE.most) bad.push(`${k} takes more than two small lines: "${t}"`); }
  for (const [k, t] of Object.entries(say)) if (isOld(t)) bad.push(`${k}: "${t}"`);
  for (const [, x] of real()) for (const [k, { label }] of Object.entries(x.part.things ?? {})) if (isOld(label)) bad.push(`the name of ${x.part.name}/${k}: "${label}"`);
  for (const [at, t] of texts()) if (!/\/parts\/\w+\/words\.ts/.test(at) || !Object.values(say).includes(t)) if (isOld(t)) bad.push(`${at}: "${t.slice(0, 70)}"`);
  for (const g of G.GOODS) if (NEVER.test(plain(g))) bad.push(`a good is called ${plain(g)}`);
  /* the names of the goods on the page are those on the screen, and no line stands there twice */ const named = new Map([...page.matchAll(/^\| `(\w+)` \| ([a-z ]+) \|/gm)].map(([, g, n]) => [g, n.trim()])); for (const g of G.GOODS) if (named.get(g) !== plain(g)) bad.push(`${PAGE} calls ${g} ${named.get(g) ?? 'nothing'}, and on the screen it is ${plain(g)}`); const once = new Set(); for (const r of rows) { if (once.has(r.key)) bad.push(`${PAGE} has two lines for ${r.key}`); once.add(r.key); }
  for (const r of rows) if (!(r.key in say)) bad.push(`${PAGE} has ${r.key}, which is gone`); else if (say[r.key] !== r.now) bad.push(`${PAGE} has another line for ${r.key}`);
  const seen = all.filter((k) => buttons.has(k)).length; const without = Object.keys(say).filter((k) => !rows.some((r) => r.key === k)).length;
  return [[...new Set(bad)], `${all.length} buttons, ${seen} of them met at ${n} spots, ${Object.keys(say).length} lines${without ? `, ${without} not on the page yet (words.mjs --write)` : ''}`];
}
/** The tables again, in the order of the code. What a row was and what it is stay; a new row says of itself what it is, as far as that can be seen. */
export function write(old = {}, what = {}) {
  const say = lines(); const page = readFileSync(root + PAGE, 'utf8'); const had = new Map(rowsOf(page).map((r) => [r.key, r])); const { buttons, nos } = scan();
  const kind = (k) => what[k] ?? (k.endsWith('++') ? 'longer why not' : k.endsWith('+') ? 'below' : had.get(k)?.what ?? (buttons.has(k) || `${k}+` in say ? 'button' : nos.has(k) ? 'why not' : 'line'));
  const tables = real().filter(([, x]) => Object.keys(x.part.text ?? {}).length).map(([n]) => `### ${n}\n\n| Key | What it is | Before | Now |\n| --- | --- | --- | --- |\n${Object.keys(say).filter((k) => k.startsWith(`${n}/`)).map((k) => `| \`${k}\` | ${kind(k)} | ${old[k] ?? had.get(k)?.old ?? ''} | ${say[k]} |`).join('\n')}\n`).join('\n');
  const mark = '## The lines\n'; writeFileSync(root + PAGE, `${page.slice(0, page.indexOf(mark) + mark.length)}\n${tables}`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { if (process.argv.includes('--write')) write(); const [bad, what] = plainWords(); if (bad.length) process.exitCode = 1; console.log(bad.length ? `FAILS words: ${bad.length} wrong\n${bad.map((x) => `  ${x}`).join('\n')}` : `ok    words: ${what}`); }

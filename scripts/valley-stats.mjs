/**
 * Genesis — the balance harness for the playable valley.
 *
 *   npm run check:valley            # 300 valleys a style
 *   node scripts/valley-stats.mjs 1000
 *
 * Plays src/seasons.ts with several styles over many seeds and prints what
 * happened. The first half are RULES, which must hold or the script fails: the
 * same seed and choices give the same valley, the log survives a round trip,
 * nothing goes negative. The second half is BALANCE, printed as it is; four
 * targets decide the exit code, so a change that flattens the game shows up.
 *
 * Pure Node, deterministic: same arguments, same output.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const S = await import(join(root, 'src/seasons.ts'));
const { mulberry32 } = await import(join(root, 'src/types.ts'));
const {
  CHOICES, SEASONS, beds, blocked, decodeLog, encodeLog, landOf, liveSeason, playLog,
  seasonOfTurn, startValley, strangerAt, turnName, wayThrough, wentWrong, wholeFields,
  winterNeed, adultsOf, appetite,
} = S;

const N = Math.max(20, Number(process.argv[2] || 300));
const seedAt = (i) => 1000 + i * 7919;
let bad = 0;
const rule = (ok, name, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) bad++;
};
const pct = (a, b) => `${Math.round((100 * a) / Math.max(1, b))}%`;

/* -------------------------------- styles --------------------------------- */

const ok = (v, c) => !blocked(v, c);
/** First allowed choice in the list. */
const first = (v, ...cs) => cs.find((c) => c && ok(v, c)) ?? 'hold';
const crowded = (v) => v.people.length + (v.carrying ? 1 : 0) >= beds(v);
/** Is there enough put by to live through the next `k` seasons on forage? */
const spare = (v, land) => v.food - appetite(v, land);
/** A field stands ready and the big job would leave nobody to cut it. */
const harvestDue = (v) =>
  seasonOfTurn(v.n) === 2 && wholeFields(v) > 0 &&
  v.people.reduce((a, p) => a + S.handsOf(p), 0) - 2 < 0.5 * wholeFields(v);
const unfinished = (v) => v.houses.some((h) => h.built < 1);

/** Everything a careful player does whatever they are aiming at. */
const careful = (v, land) => {
  const s = seasonOfTurn(v.n);
  if (harvestDue(v)) return v.food >= 4 ? first(v, 'child') : 'hold';
  if (s >= 1 && s < 3 && !v.houses.length) return 'house';
  if (s === 2 && v.food < winterNeed(v, land) - 1) return 'gather';
  if (spare(v, land) < -1) return v.thinned === 0 || s === 2 ? 'gather' : 'hold';
  if (unfinished(v)) return 'house';
  return null;
};
/** Room and food for one more, by the look of it. */
const canGrow = (v, land) => !crowded(v) && spare(v, land) >= 0;

const SENSIBLE = {
  /** Fields first, three of them, and people once the sacks are in. */
  farmer: (v, land) =>
    careful(v, land) ??
    (wholeFields(v) < (v.people.length > 3 ? 3 : 2) && seasonOfTurn(v.n) < 2 && v.n < 9
      ? first(v, 'field')
      : crowded(v) ? first(v, 'house') : canGrow(v, land) ? first(v, 'child', 'field', 'hold') : 'gather'),
  /** One field, then children as early as the stores allow. */
  family: (v, land) =>
    careful(v, land) ??
    (wholeFields(v) < 1 ? first(v, 'field', 'child')
      : canGrow(v, land) && !v.carrying ? first(v, 'child')
        : crowded(v) ? first(v, 'house') : wholeFields(v) < 2 ? first(v, 'field', 'gather') : 'gather'),
  /** One field, and a spare bed always, because the road looks for one. */
  roofs: (v, land) =>
    careful(v, land) ??
    (wholeFields(v) < 1 ? first(v, 'field', 'house')
      : beds(v) < v.people.length + 2 && v.houses.length < 2 ? first(v, 'house')
        : wholeFields(v) < 2 && v.people.length > 2 ? first(v, 'field', 'child')
          : canGrow(v, land) ? first(v, 'child', 'gather') : 'gather'),
  /** No field at all: live off the woods, and let them rest between pushes. */
  woods: (v, land) =>
    (v.n === 0 ? 'gather' : null) ?? careful(v, land) ??
    (canGrow(v, land) ? first(v, 'child', 'gather') : crowded(v) && v.food >= 6 ? first(v, 'house') : v.thinned === 0 ? 'gather' : 'hold'),
};
const rand = (seed) => {
  const r = mulberry32(seed ^ 0x51ab);
  return (v) => {
    const can = CHOICES.filter((c) => ok(v, c));
    return can[Math.floor(r() * can.length)];
  };
};
const CARELESS = {
  random: null,
  'only children': (v) => first(v, 'child', 'gather'),
  'only houses': (v) => first(v, 'house', 'child'),
  'only fields': (v) => first(v, 'field', 'house'),
  'only gather': () => 'gather',
  'never choose': () => 'hold',
};
/** Sensible people take a stranger they can feed. Careless ones take anybody. */
const takeIf = (v, land) => v.food >= appetite(v, land) - 1 || adultsOf(v).length < 2;

function play(seed, style, welcome, from, forced) {
  const land = landOf(seed);
  let v = from ?? startValley(seed);
  const log = [];
  while (v.outcome === 'playing') {
    const st = strangerAt(v, land);
    const w = !!st && welcome(v, land);
    const c = forced && forced.n === v.n ? forced.c : style(v, land);
    if (w) log.push({ n: v.n, act: 'welcome', by: 'p1' });
    log.push({ n: v.n, act: c, by: 'p1' });
    v = liveSeason(v, land, c, w).v;
  }
  return { v, log };
}

/* --------------------------------- rules --------------------------------- */

console.log(`\n== the rules (${N} valleys) ==`);
{
  let same = true, round = true, sane = true, keyed = true, prefix = true;
  let worst = '';
  for (let i = 0; i < N; i++) {
    const seed = seedAt(i);
    const { v, log } = play(seed, rand(seed), () => i % 2 === 0);
    const a = playLog(seed, log);
    const b = playLog(seed, decodeLog(encodeLog(log)));
    if (JSON.stringify(a.v) !== JSON.stringify(v)) same = false;
    if (JSON.stringify(a) !== JSON.stringify(b)) round = false;
    // A shorter log is the start of a longer one.
    const cut = playLog(seed, log.filter((e) => e.n < 5));
    if (JSON.stringify(cut.before) !== JSON.stringify(a.before.slice(0, cut.before.length))) prefix = false;
    if (JSON.stringify(landOf(seed)) !== JSON.stringify(landOf(seed))) keyed = false;
    for (const q of a.before.concat([a.v])) {
      const names = new Set(q.people.map((p) => p.name));
      if (q.food < 0 || !Number.isFinite(q.food) || names.size !== q.people.length || q.mercy > 2) {
        sane = false;
        worst = `seed ${seed} season ${q.n}`;
      }
    }
  }
  rule(same, 'the same seed and choices give the same valley');
  rule(round, 'a log survives being written down and read back');
  rule(prefix, 'a shorter log is the start of a longer one');
  rule(keyed, 'the land is a pure function of the seed');
  rule(sane, 'no negative stores, no shared names, no third mercy', worst);
  let threw = false;
  for (const s of ['', '0f.1', 'zz', '0f.0f', '5f', '0f.1h.99c', '0s.0f.1h-ann', null, '0f..1h']) {
    try { playLog(7, decodeLog(s)); } catch { threw = true; }
  }
  rule(!threw && decodeLog('0s.0f.1h-ann').length === 3 && decodeLog('5f').length === 0,
    'a damaged log reads as whatever start of it makes sense');
}

/* -------------------------------- balance -------------------------------- */

const tally = {};
function run(name, style, welcome) {
  const t = { rooted: 0, thin: 0, dead: 0, people: 0, wins: [] };
  for (let i = 0; i < N; i++) {
    const seed = seedAt(i);
    const { v } = play(seed, style ?? rand(seed), welcome);
    t[v.outcome]++;
    t.people += v.people.length;
    t.wins.push(v.outcome === 'rooted');
  }
  tally[name] = t;
  console.log(
    `${name.padEnd(16)} took root ${pct(t.rooted, N).padStart(4)}   held on, too few ${pct(t.thin, N).padStart(4)}   died out ${pct(t.dead, N).padStart(4)}   people ${(t.people / N).toFixed(1)}`
  );
}
console.log(`\n== careless play, taking in every stranger ==`);
for (const [k, f] of Object.entries(CARELESS)) run(k, f, () => k !== 'never choose');
console.log(`\n== sensible play ==`);
for (const [k, f] of Object.entries(SENSIBLE)) run(k, f, takeIf);

console.log(`\n== which sensible style is best, valley by valley ==`);
const names = Object.keys(SENSIBLE);
{
  const only = Object.fromEntries(names.map((k) => [k, 0]));
  let none = 0, all = 0, split = 0;
  for (let i = 0; i < N; i++) {
    const w = names.filter((k) => tally[k].wins[i]);
    if (!w.length) none++;
    else if (w.length === names.length) all++;
    else split++;
    if (w.length === 1) only[w[0]]++;
  }
  console.log(`all four take root ${pct(all, N)}, some do and some do not ${pct(split, N)}, none do ${pct(none, N)}`);
  console.log(`only one style works: ${names.map((k) => `${k} ${only[k]}`).join(', ')}`);
}

console.log(`\n== does the ground change what works? (share that takes root) ==`);
{
  const cell = {};
  for (let i = 0; i < N; i++) {
    const l = landOf(seedAt(i));
    const key = `${['thin', 'fair', 'rich'][l.soil]} soil, ${['sparse', 'fair', 'full'][l.woods]} woods`;
    const q = (cell[key] ??= { n: 0, w: names.map(() => 0) });
    q.n++;
    names.forEach((k, j) => { if (tally[k].wins[i]) q.w[j]++; });
  }
  for (const k of Object.keys(cell).sort())
    console.log(`  ${k.padEnd(24)} ${String(cell[k].n).padStart(3)} valleys   ${names.map((nm, j) => `${nm} ${pct(cell[k].w[j], cell[k].n).padStart(4)}`).join('   ')}`);
}

console.log(`\n== can every valley be won? ==`);
{
  const M = Math.min(N, 150);
  let won = 0;
  const hard = [];
  for (let i = 0; i < M; i++) {
    const seed = seedAt(i);
    const w = wayThrough(startValley(seed), landOf(seed));
    if (w && playLog(seed, w).v.outcome === 'rooted') won++;
    else hard.push(seed);
  }
  // And is the first morning a choice, or one right answer?
  const open = CHOICES.map((c) => {
    let k = 0;
    for (let i = 0; i < M; i++) {
      const seed = seedAt(i);
      if (wayThrough(liveSeason(startValley(seed), landOf(seed), c, false).v, landOf(seed))) k++;
    }
    return `${c} ${pct(k, M)}`;
  });
  console.log(`still winnable after a first spring spent on: ${open.join(', ')}`);
  tally.winnable = won / M;
  console.log(`a way through was found in ${won} of ${M}${hard.length ? `; not in ${hard.slice(0, 8).join(', ')}` : ''}`);
}

console.log(`\n== how much one choice matters ==`);
{
  // Follow a sensible style, change ONE season's choice, then carry on with the
  // same style. "Worth" is how often the valley takes root from there.
  const M = Math.min(N, 120);
  let seasons = 0, nearly = 0, options = 0, flips = 0;
  let lossSum = 0, base = 0, baseAll = 0, pplBase = 0, pplWorst = 0, pplAny = 0, anyN = 0;
  const bySeason = Array.from({ length: SEASONS }, () => ({ n: 0, flip: 0 }));
  for (const k of names) {
    for (let i = 0; i < M; i++) {
      const seed = seedAt(i);
      const main = play(seed, SENSIBLE[k], takeIf);
      const p = playLog(seed, main.log);
      const win = main.v.outcome === 'rooted';
      baseAll++;
      if (win) base++;
      p.before.forEach((v, n) => {
        const did = p.reports[n].choice;
        const res = CHOICES.filter((c) => ok(v, c)).map((c) => ({
          c, v: play(seed, SENSIBLE[k], takeIf, v, { n, c }).v,
        }));
        const mine = res.find((r) => r.c === did).v;
        const others = res.filter((r) => r.c !== did);
        seasons++;
        for (const o of others) {
          options++;
          anyN++;
          pplAny += o.v.people.length;
          if (o.v.outcome === mine.outcome && o.v.people.length === mine.people.length) nearly++;
        }
        pplBase += mine.people.length;
        pplWorst += Math.min(...others.map((o) => o.v.people.length), mine.people.length);
        if (win) {
          bySeason[n].n++;
          const lost = others.some((o) => o.v.outcome !== 'rooted');
          if (lost) { flips++; bySeason[n].flip++; }
          lossSum += others.filter((o) => o.v.outcome !== 'rooted').length / others.length;
        }
      });
    }
  }
  const winSeasons = bySeason.reduce((a, b) => a + b.n, 0);
  tally.worst = 1 - pplWorst / pplBase;
  tally.flip = lossSum / winSeasons;
  console.log(`people living at the end, against the same play with one season changed:`);
  console.log(`  the worst change costs ${pct(pplBase - pplWorst, pplBase)} of them; an average change costs ${pct(pplBase / seasons - pplAny / anyN, pplBase / seasons)}`);
  console.log(`in a valley that would have taken root (${base} of ${baseAll} plays):`);
  console.log(`  a changed season loses it ${pct(lossSum, winSeasons)} of the time; ${pct(flips, winSeasons)} of seasons hold at least one losing choice`);
  console.log(`  by season: ${bySeason.map((b, n) => `${'SsAW'[n % 4]}${Math.floor(n / 4) + 1} ${pct(b.flip, b.n)}`).join('  ')}`);
  console.log(`choices that end up exactly equal (same ending, same number living): ${pct(nearly, options)}`);
}

console.log(`\n== what a loss says ==`);
{
  const M = Math.min(N, 80);
  const at = Array(SEASONS).fill(0);
  let losses = 0, dated = 0, honest = 0, missed = 0, narrowNo = 0;
  const shown = [];
  for (let i = 0; i < M; i++) {
    const seed = seedAt(i);
    const { log } = play(seed, rand(seed), () => true);
    const p = playLog(seed, log);
    const w = wentWrong(p);
    if (!w) continue;
    losses++;
    if (w.n < 0) continue;
    dated++;
    at[w.n]++;
    // The line claims there was a way through. Play it and see.
    // Make exactly the change it names, and nothing else, and carry on from there.
    const took = !!p.reports[w.n].welcomed;
    const step = liveSeason(p.before[w.n], p.land, w.instead, w.road ? !took : took);
    const way = wayThrough(step.v, p.land) ?? [];
    const full = log.filter((e) => e.n < w.n)
      .concat((w.road ? !took : took) ? [{ n: w.n, act: 'welcome', by: 'p1' }] : [], [{ n: w.n, act: w.instead, by: 'p1' }], way);
    if (playLog(seed, full).v.outcome === 'rooted') honest++;
    // And claims there was none after. Look harder, on a few.
    if (i < 25) {
      const after = p.before[w.n + 1];
      if (after) {
        narrowNo++;
        if (wayThrough(after, p.land, 500)) missed++;
      }
    }
    if (shown.length < 3) shown.push(`  seed ${seed}: ${w.line}`);
  }
  console.log(`${losses} losses in ${M} random plays; ${dated} name a season; ${honest} of those are cured by exactly the change the line names`);
  console.log(`a search eight times wider found a later way out in ${missed} of ${narrowNo}`);
  console.log(`  named: ${at.map((c, n) => (c ? `${turnName(n)} ${c}` : '')).filter(Boolean).join(', ')}`);
  console.log(shown.join('\n'));
  rule(honest === dated, 'every loss line names a change that really works');
}

/* -------------------------------- targets -------------------------------- */

console.log(`\n== targets ==`);
{
  const share = (k) => tally[k].rooted / N;
  const worstCareless = Math.max(...Object.keys(CARELESS).map(share));
  const good = names.filter((k) => share(k) >= 0.6);
  rule(worstCareless <= 0.3, 'careless play usually fails', `the best of it takes root ${Math.round(worstCareless * 100)}%`);
  rule(good.length >= 2, 'more than one sensible style does well', `${good.join(', ') || 'none'} at 60% or better`);
  rule(tally.winnable >= 0.97, 'nearly every valley can be won', `${Math.round(tally.winnable * 100)}%`);
  rule(tally.worst > 0.14, 'one bad choice costs more than 14% of the people', `${Math.round(tally.worst * 100)}%`);
}
console.log(bad ? `\n${bad} FAILED` : '\nall PASS');
process.exit(bad ? 1 : 0);

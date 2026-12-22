// Genesis walk harness: walking rules 2, and the version a link carries.
//
// `play-stats.mjs` pins rules 1, which are frozen. This pins what sits beside
// them: that a link with no version still replays by the old rules to the last
// bit, that a new link replays by the new ones, that the two can share a link,
// and that rules 2 do what they are for — nobody stuck, nobody in the water.
//
// Output is deterministic. Usage: node scripts/walk-stats.mjs

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const gdir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const { hashSeed, mulberry32 } = await import(join(gdir, 'types.ts'));
const { generateMap } = await import(join(gdir, 'gen.ts'));
const { buildTimeline, snapshotAt } = await import(join(gdir, 'timeline.ts'));
const P = await import(join(gdir, 'play.ts'));

let failed = 0;
let total = 0;
function check(label, fails) {
  total++;
  if (fails.length) failed++;
  console.log(`${fails.length ? 'FAIL' : 'ok  '} ${label}`);
  for (const m of fails) console.log(`  - ${m}`);
}
const at = (a) => `(${a.gx.toFixed(4)}, ${a.gy.toFixed(4)})`;
const same = (a, b) => a.gx === b.gx && a.gy === b.gy && a.tick === b.tick;
const world = (seed, t) => {
  const map = generateMap(seed);
  return { map, snap: snapshotAt(map, buildTimeline(map), t) };
};
const none = { log: [], end: 0 };

/** Drive rules 2 the way the island does, from wherever `av` stands. */
function drive(map, snap, av, script) {
  const log = [];
  let wet = 0;
  for (const [ticks, mask] of script) {
    for (let k = 0; k < ticks; k++) {
      P.recordMask(log, av.tick + 1, mask);
      P.stepWalker(map, snap, av, mask);
      if (!av.footing.walkable) wet++;
    }
  }
  return { log, end: av.tick, wet };
}

/* ---- old links ----------------------------------------------------------- */
// Links exactly as the page wrote them before links had versions, and the tile
// each one ended on, as that version of the page computed it.
const OLD = [
  ['2026-09-04', hashSeed('2026-09-04'), -0.0584, 6.634],
  ['42', 42, 6.7929, 8.6573],
  ['20260802', 20260802, 6.6535, 2.3487],
];
const OLD_LINK = 'w1I2iK1oAuE46B5kC19J28GpA14C.3b';
console.log('walk — old links');
for (const [label, seed, x, y] of OLD) {
  const { map, snap } = world(seed, 11);
  const fails = [];
  const log = P.decodePlayLog(OLD_LINK);
  if (log.walk2 || log.newer) fails.push('an old link decoded as a new one');
  const av = P.replayPlay(map, snap, log);
  if (Math.abs(av.gx - x) > 5e-5 || Math.abs(av.gy - y) > 5e-5) fails.push(`ends at ${at(av)}, not (${x}, ${y})`);
  const bare = P.replayWalk(map, snap, log.walk.log, log.walk.end);
  if (av.gx !== bare.gx || av.gy !== bare.gy) fails.push('not the old rules to the last bit');
  if (P.encodePlayLog(log) !== OLD_LINK) fails.push('an untouched old link was rewritten');

  // Walked on from: the old part stays, the new part goes beside it.
  const { log: more, end } = drive(map, snap, av, [[60, 8], [20, 0], [50, 17], [30, 0]]);
  const url = P.encodePlayLog({ ...log, walk2: { log: more, end } });
  if (!url.startsWith(`${OLD_LINK}*v2*w`)) fails.push(`joined link is ${url}`);
  const again = P.replayPlay(map, snap, P.decodePlayLog(url));
  if (!same(again, av)) fails.push(`the joined walk replays to ${at(again)}, not ${at(av)}`);
  console.log(`  seed ${label}: ${at(bare)} then ${at(av)} · ${url}`);
  check(`seed ${label}: an old link ends where it did, and can be walked on from`, fails);
}

/* ---- new links ----------------------------------------------------------- */
console.log('walk — new links');
const SEEDS = [1, 4, 7, 42, 99, 20260802];
let ticks = 0;
let dead = 0;
for (const seed of SEEDS) {
  const fails = [];
  const ends = [];
  for (const t of [3, 11, 20]) {
    const { map, snap } = world(seed, t);
    const av = P.createWalker(map, snap);
    const start = at(av);
    if (!av.footing.walkable) fails.push(`${t}:00 starts on bad ground`);
    if (ends.length && ends[0].start !== start) fails.push('the start moved with the hour');
    const rng = mulberry32(seed + t);
    const script = [];
    for (let k = 0; k < 50; k++) {
      script.push([90, P.maskOfHeading(Math.floor(rng() * 16))]);
      if (rng() < 0.3) script.push([20, 0]);
    }
    const walk = drive(map, snap, av, script);
    if (walk.wet) fails.push(`${t}:00: ${walk.wet} ticks on bad ground`);
    const url = P.encodePlayLog({ walk: none, inputs: [], walk2: walk });
    if (!/^v2\*w[0-9A-Za-z.]+$/.test(url)) fails.push(`not address-bar safe: ${url}`);
    const again = P.replayPlay(map, snap, P.decodePlayLog(url));
    if (!same(again, av)) fails.push(`${t}:00 replays to ${at(again)}, not ${at(av)}`);
    ends.push({ start, end: at(av) });

    // How often a held heading goes nowhere.
    const w = P.createWalker(map, snap);
    for (const [n, m] of script) for (let k = 0; k < n; k++) {
      const [x, y] = [w.gx, w.gy];
      P.stepWalker(map, snap, w, m);
      if (!m) continue;
      ticks++;
      if (Math.hypot(w.gx - x, w.gy - y) < 0.002) dead++;
    }
  }
  console.log(`  seed ${seed}: from ${ends[0].start} to ${ends.map((e) => e.end).join(' ')}`);
  check(`seed ${seed}: a new link replays to the last bit`, fails);
}
console.log(`  a held heading goes nowhere on ${((100 * dead) / ticks).toFixed(1)}% of ticks`);
check('nobody is stuck for long', dead / ticks > 0.05 ? ['more than 5%'] : []);

/* ---- the feel, in numbers ------------------------------------------------ */
{
  const { map, snap } = world(42, 11);
  const fails = [];
  const av = P.createWalker(map, snap);
  let n = 0;
  while (n < 60 && Math.hypot(av.vx ?? 0, av.vy ?? 0) < P.WALK2_SPEED * 0.9) {
    P.stepWalker(map, snap, av, 8);
    n++;
  }
  let s = 0;
  while (s < 60 && (av.vx || av.vy)) {
    P.stepWalker(map, snap, av, 0);
    s++;
  }
  console.log(`  ${n} ticks to a walking pace, ${s} to a stop`);
  if (n > 12 || s > 15) fails.push('slow off the mark or slow to stop');
  const phase = av.phase;
  P.stepWalker(map, snap, av, 0);
  if (av.phase !== phase || av.moving) fails.push('the legs go on after the founder has stopped');
  check('starts and stops in a fraction of a second', fails);
}
{
  // A house raised on the spot the founder is standing on lets them out.
  const { map, snap } = world(42, 20);
  const b = map.sites[0].buildings.find((x) => snap.buildings.get(x.id)?.status === 'done');
  const av = P.createWalker(map, snap);
  av.gx = b.gx;
  av.gy = b.gy;
  av.footing = P.footingAt(map, snap, b.gx, b.gy);
  let n = 0;
  while (n < 200 && !av.footing.walkable) {
    P.stepWalker(map, snap, av, 0);
    n++;
  }
  console.log(`  out of a finished house in ${n} ticks`);
  check('a wall raised on the founder does not keep them', n >= 200 ? ['still inside'] : []);
}

/* ---- the codec ----------------------------------------------------------- */
{
  const fails = [];
  const eq = (a, b, m) => JSON.stringify(a) === JSON.stringify(b) || fails.push(`${m}: ${JSON.stringify(a)}`);
  eq(P.decodePlayLog('v2*w1Q2kA').walk2, { log: [{ tick: 1, mask: 16 }, { tick: 93, mask: 0 }], end: 93 }, 'a heading between the keys');
  eq(P.decodePlayLog('w1Q2kA').walk, none, 'which rules 1 does not have');
  eq(P.decodePlayLog('v2*w1I2kA').walk, none, 'a new walk is not an old one');
  const far = P.decodePlayLog('v9*w1I2kA*f9.50-tr4');
  eq([far.walk, far.walk2 ?? null, far.newer, far.inputs.length], [none, null, true, 1], 'a later version is flagged, not guessed at, and keeps its verbs');
  eq(P.decodePlayLog('v2').walk2 ?? null, null, 'a version alone is nothing');
  eq(P.decodePlayLog('v2*w1I2k').walk2.log.length, 1, 'cut short, the prefix that parses');
  eq(P.encodePlayLog({ walk: none, inputs: [], walk2: none }), '', 'no walk, no version');
  for (let h = 0; h < 16; h++) {
    const [u, v] = P.headingOf(P.maskOfHeading(h));
    if (Math.abs(Math.hypot(u, v) - 1) > 1e-12) fails.push(`heading ${h} is not one long`);
    eq(P.maskToward(u, v / 2), P.maskOfHeading(h), `heading ${h} on the screen`);
  }
  check('the version and the sixteen headings', fails);
}

console.log(`\n${failed ? `${failed}/${total} WALK CASES FAILED` : `all ${total} walk cases PASS`}`);
process.exit(failed ? 1 : 0);

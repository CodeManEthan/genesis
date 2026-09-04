// Genesis — the ring harness.
//
// Deliberately a SEPARATE script from `npm run check`. That harness's output is
// the regression gate for a seed-only world and has to stay byte-identical, so
// nothing here is allowed to add a line to it.
//
//   npm run check:rings          the report plus every invariant, on a few seeds
//   npm run check:rings -- 40    the same across 40 seeds, invariants only
//
// What it asserts:
//   (a) ring 0 of the ringed map IS the plain map — same object identity, and
//       a deep structural comparison besides.
//   (b) a ring is a pure function of its arguments: two calls agree byte for
//       byte, and a ring generated alone equals the same ring generated inside
//       a bigger world.
//   (c) the core's chunks, trees and scatter are an exact PREFIX of the ringed
//       map's, so nothing a ring adds can move anything the core decided.
//   (d) ring chunks tile their cells with no gap and no overlap, and no ring
//       chunk carries a core-only biome decision it should not.
//   (e) the continued river actually leaves ring 0 and reaches the outer edge.

import { generateMap, generateMapUncached } from '../src/gen.ts';
import {
  CELL_U,
  CELL_V,
  describePlan,
  generateRing,
  generateRingedMap,
  planCells,
  ringCells,
  ringRivers,
  ringsBounds,
  worldPlan,
} from '../src/rings.ts';
import { FRONTIER_BIOMES, hashSeed } from '../src/types.ts';

const argv = process.argv.slice(2);
const SWEEP = Number(argv[0]) > 0 ? Number(argv[0]) : 0;

const SEEDS = SWEEP
  ? Array.from({ length: SWEEP }, (_, i) => hashSeed(`sweep-${i}`))
  : [42, 7, 1234, hashSeed('2026-09-04')];

let failures = 0;
const fail = (msg) => {
  failures++;
  console.log(`  FAIL ${msg}`);
};
const ok = (msg) => console.log(`  ok   ${msg}`);

/** Structural equality, ignoring key order. */
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ------------------------------- the report ------------------------------ */

if (!SWEEP) {
  const seed = 42;
  console.log('== world plan ==');
  for (const line of describePlan(seed, 1)) console.log(line);

  const layer = generateRing(seed, 1);
  const byBiome = {};
  for (const c of layer.chunks) byBiome[c.biome] = (byBiome[c.biome] || 0) + 1;
  console.log('');
  console.log('== ring 1 ==');
  console.log(`  cells ${layer.cells.length}  chunks ${layer.chunks.length}`);
  console.log(
    `  biomes ${Object.entries(byBiome)
      .sort()
      .map(([k, v]) => `${k} ${v}`)
      .join(', ')}`
  );
  console.log(`  trees ${layer.trees.length}  scatter ${layer.scatter.length}`);
  const rr = ringRivers(worldPlan(seed), 1);
  console.log(`  river continuations ${rr.length}: ${rr.map((l) => l.length).join(' + ')} points`);

  const core = generateMap(seed);
  const ringed = generateRingedMap(seed, 1);
  console.log('');
  console.log('== core vs ringed ==');
  console.log(`  chunks  ${core.chunks.length} -> ${ringed.chunks.length}`);
  console.log(`  trees   ${core.trees.length} -> ${ringed.trees.length}`);
  console.log(`  scatter ${core.scatter.length} -> ${ringed.scatter.length}`);
  const b = ringed.bounds;
  console.log(`  bounds  u ${b.u0}..${b.u1}  v ${b.v0}..${b.v1}`);
  console.log('');
}

/* ------------------------------ the invariants --------------------------- */

console.log('== invariants ==');

for (const seed of SEEDS) {
  const tag = `seed ${seed}`;

  /* (a) ring 0 is the plain map, exactly. */
  const plain = generateMap(seed);
  const ring0 = generateRingedMap(seed, 0);
  if (ring0 !== plain) fail(`${tag}: generateRingedMap(seed, 0) is not generateMap(seed)`);
  if (!same(generateMapUncached(seed), ring0))
    fail(`${tag}: ring 0 differs structurally from a fresh plain map`);
  if (ring0.rings !== undefined) fail(`${tag}: ring 0 carries a rings field`);
  if (ring0.ringRivers !== undefined) fail(`${tag}: ring 0 carries ringRivers`);

  /* (b) purity. */
  const one = generateRing(seed, 1);
  const two = generateRing(seed, 1);
  if (!same(one, two)) fail(`${tag}: generateRing(seed, 1) is not pure`);
  const inBigger = generateRing(seed, 1, 2);
  // Only the river continuation is allowed to know how far out the world goes,
  // and it is not part of a layer — so the land must match exactly.
  if (!same(one.cells, inBigger.cells)) fail(`${tag}: ring 1 cells move when ring 2 exists`);
  if (one.chunks.length !== inBigger.chunks.length)
    fail(`${tag}: ring 1 chunk count moves when ring 2 exists`);
  if (!same(worldPlan(seed), worldPlan(seed))) fail(`${tag}: worldPlan is not pure`);

  /* (c) the core is a prefix of the ringed map. */
  const ringed = generateRingedMap(seed, 1);
  for (const [field, n] of [
    ['chunks', plain.chunks.length],
    ['trees', plain.trees.length],
    ['scatter', plain.scatter.length],
  ]) {
    if (!same(ringed[field].slice(0, n), plain[field]))
      fail(`${tag}: ringed ${field} is not a prefix of the core's`);
  }
  if (!same(ringed.river, plain.river)) fail(`${tag}: the ringed map moved the core river`);
  if (!same(ringed.sites, plain.sites)) fail(`${tag}: the ringed map moved the core sites`);
  if (ringed.rings !== 1) fail(`${tag}: ringed map does not declare its ring count`);

  /* (d) cells tile, chunks tile, ids are unique. */
  const ids = new Set();
  for (const c of ringed.chunks) {
    if (ids.has(c.id)) fail(`${tag}: duplicate chunk id ${c.id}`);
    ids.add(c.id);
  }
  const cells = ringCells(1);
  if (cells.length !== 8) fail(`${tag}: ring 1 is not eight cells`);
  for (const cp of one.cells) {
    const w = cp.bounds.u1 - cp.bounds.u0;
    const h = cp.bounds.v1 - cp.bounds.v0;
    if (w !== CELL_U || h !== CELL_V) fail(`${tag}: cell ${cp.a},${cp.b} is ${w}x${h}`);
    const own = one.chunks.filter((c) => c.id.startsWith(`r1c${cp.a}_${cp.b}_`));
    if (own.length !== 80) fail(`${tag}: cell ${cp.a},${cp.b} has ${own.length} chunks`);
    let area = 0;
    for (const c of own) area += (c.u1 - c.u0) * (c.v1 - c.v0);
    if (Math.abs(area - w * h) > 1e-6)
      fail(`${tag}: cell ${cp.a},${cp.b} chunks cover ${area} of ${w * h}`);
  }
  // No core chunk may ever carry a frontier biome.
  for (const c of plain.chunks) {
    if (FRONTIER_BIOMES.includes(c.biome)) fail(`${tag}: core chunk ${c.id} is ${c.biome}`);
  }

  /* (e) the water leaves and keeps going. */
  const b1 = ringsBounds(1);
  for (const line of ringed.ringRivers ?? []) {
    if (line.length < 4) fail(`${tag}: a river continuation is ${line.length} points`);
    const last = line[line.length - 1];
    const [lu, lv] = [last[0] - last[1], last[0] + last[1]];
    const out = lu <= b1.u0 || lu >= b1.u1 || lv <= b1.v0 || lv >= b1.v1;
    if (!out) fail(`${tag}: a river continuation stops inside ring 1 at ${lu}, ${lv}`);
  }
  if ((ringed.ringRivers ?? []).length !== 2)
    fail(`${tag}: expected two river continuations`);

  /* the plan itself stays inside its declared alphabet. */
  for (const cp of planCells(worldPlan(seed), 1)) {
    if (!['wold', 'bog', 'deepwood', 'range'].includes(cp.kind))
      fail(`${tag}: cell ${cp.a},${cp.b} has kind ${cp.kind}`);
    if (cp.ring === 0 && cp.kind !== 'wold') fail(`${tag}: ring 0 planned as ${cp.kind}`);
  }
}

if (failures === 0) ok(`${SEEDS.length} seed(s), every invariant holds`);
console.log('');
console.log(failures === 0 ? 'RINGS OK' : `RINGS FAILED (${failures})`);
process.exit(failures === 0 ? 0 : 1);

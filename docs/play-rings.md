# The world beyond the valley

Today's Genesis map is one fixed rectangle. `gen.ts` writes `bounds` at ±40/±46
in screen-aligned u/v, `content` at ±34/±40, and outside that there is nothing —
no chunks, no ground, no water. The valley is planned whole at t=0 and it never
gets any bigger.

This is the first step past that: a coarse plan of a much larger world, and one
ring of it generated.

Nothing here changes ring 0. `generateRingedMap(seed, 0)` returns the very
object `generateMap(seed)` returns, `npm run check` is byte-identical to its
baseline, and the paused `?seed=42&t=12` frame is pixel-identical. The frontier
lives behind a prop the homepage never sets.

## The lattice

The world is a grid of **cells**, each exactly the size of ring 0's bounds:
80 wide in u, 92 tall in v. Cell `(0,0)` is today's valley.

**Ring `r`** is the square annulus of cells with `max(|a|,|b|) === r`. Ring 1 is
the eight cells around the middle; ring 2 is the sixteen around those. Cells tile
without a seam, and each is cut into the same 8x10 chunk grid the core uses, so
a frontier chunk is exactly the size of a home chunk and every chunk in the
world sits on one global lattice. That last fact is doing real work — see the
renderer note at the bottom.

```
        a=-1      a=0      a=+1
      +--------+--------+--------+
 b=+1 |  ring1 |  ring1 |  ring1 |
      +--------+--------+--------+
 b= 0 |  ring1 | RING 0 |  ring1 |    ring 0 = today's valley, untouched
      +--------+--------+--------+
 b=-1 |  ring1 |  ring1 |  ring1 |
      +--------+--------+--------+
```

## The plan above the chunks

`worldPlan(seed)` is a pure function of the seed and it is deliberately tiny —
three facts and one roll per cell. Small enough to read out loud, which is the
point: "what is out there?" should have a written answer, not an emergent one.

1. **The river already has two mouths, and the core chose them.** `makeRiver`
   pins `river[0]` and `river[n-1]` onto the bounds edge. The plan calls the
   first the SOURCE and the last the OUTFLOW and invents nothing where `gen.ts`
   has already decided.

2. **Water comes down out of hills and ends up in a swamp.** So the source's
   outward bearing points at the **range** — a straight ridge axis about a ring
   out, lying across the water's line — and the outflow's bearing points at the
   **bog**, a disc about a ring out the other way. One sentence, and it fixes
   the whole geography: high stone upstream, sour flat country downstream, and a
   continued river that means something instead of drifting off at random.

3. **Everything the range and the bog do not claim** is either country that
   would grow exactly as today (`wold`) or old forest nobody ever cleared
   (`deepwood`), decided by a single roll off the cell's own seed.

Ring 0 is never planned. It is `wold` by definition, because it is the valley.

Each cell also carries two numbers the chunk pass reads: `relief` (how far up the
range) and `wet` (how deep into the bog).

```
$ npm run check:rings
plan seed 42
  source  (-40.0, -7.4) bearing 167°
  outflow (40.0, -11.6) bearing -7°
  range   through (-122.0, 14.9) bearing 268° half 34.4
  bog     at (116.2, -22.0) r 62.7
  cell -1,-1 ring 1 range    relief 0.57 wet 0.00
  cell  0,-1 ring 1 deepwood relief 0.00 wet 0.00
  cell  1,-1 ring 1 wold     relief 0.00 wet 0.18
  cell -1, 0 ring 1 range    relief 0.63 wet 0.00
  cell  1, 0 ring 1 bog      relief 0.00 wet 0.68
  cell -1, 1 ring 1 range    relief 0.69 wet 0.00
  cell  0, 1 ring 1 deepwood relief 0.01 wet 0.00
  cell  1, 1 ring 1 deepwood relief 0.00 wet 0.00
```

A cell never looks at its neighbours. That is what makes a ring — eventually a
single chunk — generable on its own, on demand, when the frontier reaches it.

## The river, onward

`ringRivers(plan, n)` walks each mouth outward from the point the core left it
at. The water keeps the bearing it left on, wanders on two seeded sines, and
leans gently toward what its mouth is heading for — the range for the source,
the bog for the outflow. The lean is deliberately weak against the wander: a
river that goes straight at what the plan told it to go at reads as a ruled line
at the fitted overview, which is the one thing the core river never does.

The steering **latches off** the moment the water arrives. Without the latch it
steers back the instant it overshoots and orbits its own destination forever
instead of leaving the world; that was a real bug, and the harness now asserts
every continuation reaches the outer edge.

The continuations live in `map.ringRivers`, NOT spliced into `map.river`.
`map.river` is the reach the roads were routed against, the bridges were sited on
and the boats run along; lengthening it would move every arclength fraction in
the renderer. `scene.ts` bakes the continuations with the same brush right after
the core river, and because each one starts on the core river's own mouth the
join needs no seam work.

## The frontier biomes

Four rows appended to `Biome`. Every table keyed on it (`BASE_TREE_KINDS`,
`TREE_DENSITY`, `SCATTER_KINDS`, `PAL.biome`) gained rows at the end and not one
existing row moved, so a core world is byte-identical.

| biome | what it is | trees/u² |
| --- | --- | --- |
| `bog` | peat, sour olive, black pools standing in it | 0.045 |
| `deepwood` | old wood nobody cleared; the darkest ground there is | 0.30 |
| `scree` | loose stone off the ridge, no green in it at all | 0.01 |
| `highland` | thin tawny turf over rock, above the treeline's best efforts | 0.04 |

Which one a chunk gets is the cell's `kind`, then relief, wetness and the
distance to the nearest water, then the same two integer lattices the core uses
for its forest and moor patches. A `wold` cell deliberately runs the core's own
rule: the frontier is not all teeth, and a player pushing out should find
ordinary country most of the way.

The frontier also gets ground texture of its own in the bake — pools in the peat,
loose stone on scree, flint on the high turf — because four shades of green is
not a plan anyone can read at the fitted overview. That branch is guarded on
`map.rings`, so a core map never enters it and spends its ground rng exactly
where it always did.

## What is NOT here

Terrain only. No sites, roads, bridges, crews, obstacles or timeline past ring 0.
A ring's trees are planted with no reference to plots or roads because there are
none out there to keep clear of — which is also what lets a chunk be generated
alone later.

## API

```ts
worldPlan(seed)                       // the coarse plan
planCells(plan, n)                    // every cell out to ring n
generateRing(seed, ring, outerRings?) // one ring's cells, chunks, wood, dressing
generateRingedMap(seed, rings, pace?) // core + rings, as one GenesisMap
describePlan(seed, n)                 // the table above, as lines
```

`npm run check:rings` is the harness. It is deliberately a separate script from
`npm run check`, whose output is the regression gate for a seed-only world and
must stay byte-identical. It asserts:

- ring 0 of the ringed map **is** the plain map (object identity and structure);
- a ring is a pure function of its arguments, and ring 1 does not move when
  ring 2 exists;
- the core's chunks, trees and scatter are an exact **prefix** of the ringed
  map's, so nothing a ring adds can move anything the core decided;
- cells and chunks tile with no gap and no overlap, and ids are unique;
- no core chunk ever carries a frontier biome;
- both river continuations leave the outermost ring.

`npm run check:rings -- 60` sweeps sixty seeds.

## Where to see it

```
/play                  the valley plus ring 1
/play?rings=0          the valley alone, for an A/B against the homepage
/play?seed=42&t=12     a paused, reproducible frontier
/play?perf=1           generation and frame stopwatches on the console
```

`?rings=` only has a say on a page that already set the prop, so no URL can turn
the frontier on over a page that did not ask for it.

## What the bigger extent costs the renderer

Measured on the play route at 1280x800, `?seed=42&t=12&perf=1`, Chrome, dpr 1.

| | ring 0 | ring 0 + ring 1 |
| --- | --- | --- |
| chunks | 80 | 720 |
| trees | 1,756 | 9,419 |
| scatter | 158 | 3,214 |
| bounds (u × v) | 80 × 92 | 240 × 276 |
| ground canvas | ~1.8M px | ~11.7M px |
| zoom that fits | 1.0 | 0.351 |
| map + timeline (browser) | 79 ms | 65 ms |
| scene bake | 179 ms | 372 ms |
| frame, autoplay ×600 | 3.2–4.8 ms | 12.4–13.0 ms |

The browser generation numbers are noisy — that machine was under load 16 and
the first navigation pays for module init — so generation was also timed
straight in Node, twenty runs after three warm-ups:

```
core map        15.9 ms
timeline         8.1 ms
ring 1          25.4 ms
core + ring 1   49.5 ms
```

**Generation is not the problem.** A whole extra ring — eight cells, 640 chunks,
7,663 trees — costs 25 ms, and it is linear in the number of chunks. The bake is
the problem.

`scene.ts` bakes the ground and the vegetation for the **whole canvas**, once, at
map load. Two things scale badly with the extent.

**The ground bake is area × chunks.** The tile loop walks every tile in `bounds`
(plus a generous overscan) and, for each one, blends the biome tint as an
inverse-distance mean over **every chunk centre in the map**. At 80 chunks that
is the right answer and cheap. At 720 it costs nine times more per tile over nine
times the tiles — and it goes *wrong* as well as slow, because a mean over the
whole world washes every band of the plan into one green and a bog reads as a
slightly damp meadow.

So a ringed map blends over a **5×5 neighbourhood of chunks** instead, found
through one integer division, because every chunk in the world is the same size
and on the same lattice. Twenty-five terms rather than seven hundred. A core map
takes neither the grid nor the branch: `rings` is absent, the loop runs the exact
arithmetic it always ran over every centre in the same order, and the paused
frame is pixel-identical.

**The vegetation layer is one canvas, sized to bounds.** Ring 1 is roughly 11.7M
pixels of backing store for the ground and as much again for the scenery, and
9,411 sprites get rasterised into it whether or not anyone ever looks at that
corner.

### What the next round needs

1. **Bake per chunk, not per map.** The tint neighbourhood above is already
   exactly the input a per-chunk ground bake needs and nothing more. Bake a
   chunk's ground and scenery into its own small canvas the first time the
   camera can see it, cache by chunk id, and the load cost stops being a
   function of how big the world is.
2. **Cull the draw by camera rect.** The per-frame passes walk the whole item
   list; with rings they should walk only the chunks the view rect touches.
3. **Generate a ring lazily.** `generateRing` is already pure in `(seed, ring)`
   and a cell never reads its neighbours, so a chunk could be generated on
   demand. Only the river continuation knows how far out the world goes, and it
   is cheap.
4. **Cap the canvas.** Two rings out is roughly 27M pixels of ground layer.
   Per-chunk canvases make the cap moot; without them there is a hard ceiling at
   about ring 2, which is why `?rings=` clamps at 3.

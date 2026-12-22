# The crag

Wave 3. A grey face with square blocks lying along its top. That stone is what a bridge, a hearth and a wall are made of. The trouble is getting it down.

## What a player can do afterwards

Scramble up and see where everything is. Then make a way for stone: cut a path and carry it down one at a time, lean on a pole and let it fall, or
build a hoist with somebody above and somebody below. The path, the heap of rubble or the hoist stays, and works for everybody.

## Files

Owns `src/game/parts/crag/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `sheet.tsx`) and `scripts/game/crag.check.mjs`.
**Reads:** the world, core, the survey's `crag`, its letters, `trees` and other places; `offers.work.lacks`, `offers.jobs.makes`. **Offers:** none.
**Slice:** `{ [land]: { foot: Cell; loose: number; falls: number; way: 0 | 1 | 2 } }`. `loose`: blocks lying at the edge, 12 at first. `falls`: how often some were prised off. `way`: 0 none, 1 the cut path, 2 the ramp of rubble. A missing slice reads as `{}`. The part's `land` finds the place, writes the record and makes the face. No `crag`: nothing is made.

## Where it stands

The survey does not mark rock, so this part shuts it. Cells are written `(u, v)` from the **foot** `F`, `v` down the screen.

- **The rock** is `u` from -4 to 4 and `v` from -11 to -1, all `shut` but for **the top**, `u` from -3 to 3 and `v` from -10 to -8, which is ordinary ground that nothing leads to.
- **The way** is thirteen cells: (0,-1) (1,-1) (1,-2) (2,-2) (2,-3) (1,-3) (1,-4) (0,-4) (0,-5) (-1,-5) (-1,-6) (-1,-7) (0,-7). They are where `cliffWay` draws its ledges. When there is a way they are taken out of `shut`.

**Finding `F`:** the cell `crag`, then rings outward to 10, in the order of `stand`. The first that is open and on the same bank, where every cell with `u` -5 to 5, `v` -11 to -1 has the letter `.` or `w` and is open and at least 3 cells from the edge of the land; no other place of the survey lies within `u` -6 to 6, `v` -13 to 2; no thing but a heap lies in it; and every other place that could be walked to from `home` still can be, with `:` counted as open. Trees standing in the rock are taken with `fell`. If there is none, no crag is made in this land.

## Things and acts

| Kind | Where | What it is |
| --- | --- | --- |
| `crag/face` | `F` | `shut`: the rock, less the way when there is one; then also `way` over the way and the top, `pace: 100, cart: 1, beast: 1` |
| `crag/falling` | Rule 3 | `n: { at, town }`: the tick it lands, and whose it is |
| `crag/hoist` | `F + (3, 1)`, through `stand` | `n: { left, grade }`: `left` 24 when it is sound, 16 when it is rough |

Those marked own are `own: 1`. All have `rank` 2 but the path and the hoist, which have 3. All but the scramble are `trade: 'builder'`: stone is builders' work.

| Act | Offered when | `on` | Ticks | Cost | Result |
| --- | --- | --- | --- | --- | --- |
| `crag/scramble`, own | `way` 0, no cart, 1 load at most; within 2.4 cells of `F`, or on the top | `F`, or (0,-8) | 160 | | `move` to the other end |
| `crag/path` | `way` 0, within 2.4 cells of `F` | `F` | 4,800 | None | `way` 1 |
| `crag/prise` | On the top, `loose` 3 or more, 1 wood in the arms as a pole. The pole is kept | (0,-9) | 500 | | Rule 3 |
| `crag/lift`, own | On the top, no stone in the arms, room for 1 | (0,-10) | 20 while `loose` is over 0, else 400 with `data` 1 | | 1 stone in the arms, `loose` one less if there is any |
| `crag/hoist` | Within 5 cells of `F`, 15 wood in heaps, stores or carts within 5 cells of `F` | (0,-1) | 5,600, up to 4 people | 15 wood | The hoist |
| `crag/lower` | Within 2.4 cells of the hoist, a second grown person who is not down within 12 cells | The hoist | 240 while `left` is over 0, else 800 | | 2 stone (rule 5) |

Where something is missing the offer is there with a `whyNot` that names it. For the hoist `ready` adds up the wood lying there (`whereIs` for a cart) and is false while any is short: the work is kept. `done` takes it with one `goods` for each holder, the nearest first, then by number. For `crag/lower`, `ready` is false without the second person. Every `done` looks again.

**The grade** of the hoist is `offers.jobs.makes(w, who, 'crag/hoist')` of whoever finishes it. The entry `crag/sound`, `d` the thing, from `u0` only: a rough hoist becomes sound, and `left` is 8 more.

## Rules

1. **The path**, 240 hand-seconds, no price but time. Afterwards the top is walked to like any other ground, by everybody. One stone each, every trip. A cart can be pulled up as the ground is now, but each stone is still lifted by hand.
2. **Alone** somebody can do the path, or scramble and prise. The hoist can be built alone and needs two to work.
3. **Prising.** The falls land at `F + (-3, 1)`, `(3, 1)`, `(-2, 1)`, `(2, 1)`, by `falls`; twelve blocks make four. `done`: `loose` 3 less, `falls` one more, a `crag/falling` with `at: w.t + 80`. For 40 ticks dust trickles, for 40 a shadow grows on the cells within 1 of the landing cell. Then a `hands/heap` with 3 stone lies there, through `stand`, with the town of whoever prised (`n.town` of the falling block). Near, whoever is on one of those cells at that tick loses 3 health. Nobody outside the shadow is ever touched. Far or closed, the next `hour` makes the heap and hurts nobody.
   After the second fall and the last, whoever did it loses 1 health: strained backs and scrapes, the same each time.
4. **The ramp.** When a fall leaves `loose` under 3, that was the last, and `way` is 2, if it was 0: rubble to the top, by the same cells. The loose edge is used up. What is left up there has to be broken out: `crag/lift` at 400 ticks, or the hoist.
5. **The hoist** puts its 2 stone into a standing cart within 3 cells if it has room, else into a `hands/heap` of the worker's town at `F + (3, 2)`. While `left` is over 0 it goes down by 2. After that it goes on for ever at 800 ticks.
6. **It is over** when `way` is over 0 or the hoist stands: `deed` 2 for whoever finished it, news of weight 3, `crag/stone`. Only the first time in a land.
7. **From the top** somebody who is being controlled sees every place of this land marked for as long as they stand there (see Art). Nothing is remembered.
8. **Unsteered people.** Tasks, for `work`, all `trade: 'builder'`: `crag/path-<land>`, 2 hands, rank 5, once somebody has begun it (there is work in `World.done`). `crag/stone-<land>`, 3 hands, rank 5, when `lacks` names stone and `way` is over 0: go to (0,-10), `crag/lift`, go to the store, put. `crag/lower-<land>`, 2 hands, rank 5, when `lacks` names stone and the hoist stands. Stone lying in heaps is fetched by `work` like any heap. Nobody unsteered prises.
9. **Nobody is left up there.** While `way` is 0, near every 100 ticks and far on each `hour`: anybody unsteered on the top gets the plan `crag/scramble`, and anybody down on the top is moved to `F`.
10. **Closed:** begun work goes on by rule 8. Nothing falls by itself and nothing gets worse. That a fall then hurts nobody (rule 3) is this part's own rule.
11. **The story's step.** In `l0_0`, until rule 6 has come, `goal` answers `crag/stone-up-there` and the foot `F`; after that, or where there is no crag, null. Nothing waits for it.

## Art

**Used, `src/art-first.ts`:** `drawCliff` with `w` 150, `h` 62, its anchor the middle of the upper edge of `F`; `way` 0 before, the share of the work while the path is cut, 1 after; `stone` is `loose / 12`. It is one `Pic` for each of those values, given in `ground`, so that people on the way and on the top stand over it. `src/art.ts`: `buildQuarryBlocks` for heaps, `buildCrane` and `drawCraneLoad` for the hoist, `buildRock` along the foot, `drawOfferMark` over the places of rule 7. `src/art-people.ts`: `drawPerson` with `act` `'gather'` on the path, `'pull'` at the pole and the line, `'hammer'` at the hoist.
**Taken over into `crag/art.ts`** from the branch `origin/sketch/frontier`, with the colours `FRONT` they use (`src/art.ts:4433`): `buildScreeBlock` (`src/art.ts:4614`) for a block fallen or falling, `buildSpoil` (`src/art.ts:4634`) beside the path while it is cut, `bakeScree` (`src/scene.ts:7934`) for the ramp, a fan narrow at the top and wide at the foot, without the scarp across its head. The helpers these use, `blob`, `qL`, `qR` and `lens`, are not exported: copy them too.
**New, `crag/art.ts`:** a loose block tipping, dust, the shadow; a pale scar for each fall; a stone carried in the arms; the hoist half built.
Everything is given as a `Stamp` of a `Pic`, for `close` and `middle`, the marks of rule 7 too; `wide` shows none of it.
On the sheet: the face with each `way`, each `loose` by threes, a fall in six moments, the hoist in three stages.

## Checks (`crag.check.mjs`)

| Check, 200 valleys unless it says | Fails when |
| --- | --- |
| The rock is made | It is missing in more than 1 valley, or a place that could be reached cannot be |
| Before any way | The top can be walked to |
| After the path, after the ramp | The top cannot be walked to, on foot, both by a plan and by a heading held (100 valleys, 30 seconds) |
| Each way alone, by one person (path, prise) and by two (hoist) | Less than 12 stone comes down for the first two, 16 for a rough hoist or 24 for a sound one, or the work is not 4,800, 2,000 and 5,600 ticks |
| A rough hoist mended to sound, before and after it has run out | Other than 24 easy stone in all |
| Prising with a walker who keeps out of the shadow | They lose other than 2 health |
| A person standing in the shadow | They lose other than 3 |
| Leaving the land in the 80 ticks of a fall | The stone is lost, or somebody is hurt |
| Somebody unsteered left on the top, near and far | They are still there two hours later |
| Stone, counted | One load does not meet |
| Untouched for 30 days, open and closed | Anything has changed |
| In a browser, phone size | Somebody shown the face cannot say that there is stone on it and that it cannot be walked up |

## Must not touch

The foundation, `src/art*.ts`, `src/scene.ts`, the bridge (`river`), walls and hearths. There is no height in the rules: the top is flat ground behind a line. No iron here.

# The bog

Wave 3. Black pools, bright tussocks, and in the middle a cut bank of dry peat with an old spade in it. One load of peat keeps a fire in all night with nobody awake.

## What a player can do afterwards

Hop out over the bright tussocks and back with a load. Take a short cut over the dull ones, if they are quick. Go in to the waist and be pulled out. Bring two boards and a second pair
of hands and carry more. Or lay a dry road that everybody, and the cart, can use for good.

## Files

Owns `src/game/parts/bog/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `sheet.tsx`) and `scripts/game/bog.check.mjs`.
**Reads:** the world, core, the survey's `bog`, `over`, its letters and other places; `offers.work.lacks`. **Offers:** none.
**Slice:** `{ [land]: { edge: Cell; dir: 0 | 1 | 2 | 3; laid: number; known: 0 | 1; in: Record<PersonId, Tick>; on: Record<PersonId, Tick> } }`. `dir`: the way in, 0 right, 1 down, 2 left, 3 up. `laid`: how many pieces of the road. `known`: somebody has brought peat out. `in`: who is in to the waist, since when. `on`: who stands on a dull tussock, since when. A missing slice reads as `{}`. The part's `land` finds the place, writes the record and makes the mire and the bank. No `bog`: nothing is made.

## Where it lies

The survey does not mark bog, so this part shuts it. Cells are written `(a, b)` from the **edge** `E`: `a` steps in along `dir`, `b` steps to the side.

| | Cells |
| --- | --- |
| The mire | `a` 1 to 9, `b` -5 to 5, `shut` but for the next three |
| The peat bank | `a` 6 to 8, `b` -1 to 1: dry ground |
| Bright tussocks | (2,2) (3,4) (5,3) |
| A dull one | (3,0) |

Each tussock is one open cell with shut cells all round it, so nobody walks onto one and no path leads over them. They are reached only by a hop.

**Finding `E`:** the cell `bog`, then rings outward to 10, in the order of `stand`; for each, first the direction that leads best away from `over`, then the other axis, then their opposites. The first where `E` can be walked to; every cell of the mire has the letter `.` or `w`, is open, is at least 3 cells from the edge of the land and more than 1.4 cells from any other place; no thing but a heap lies in it; and every other place that could be walked to from `home` still can be, with `:` counted as open. The cell (10, 0) must be open and walked to from the far side, and `E` reached by a cart where one can get to `home` or `over`. Trees in it are taken with `fell`. None: no bog in this land.

## Things and acts

| Kind | Where | What it is |
| --- | --- | --- |
| `bog/mire` | `E` | `shut`: the mire, less what is laid; `way` over the nine cells of the bank, `pace: 100, cart: 1, beast: 0` |
| `bog/bank` | (7,0) | The peat and the old spade. `n: { cut }`. It does not run out |
| `bog/boards` | `E` | Two boards kept by the edge |
| `bog/road` | A cell of the road | `way: { that cell, pace: 90, cart: 1, beast: 1 }` |

Those marked own are `own: 1`. Digging, the trip and going over the boards are `trade: 'forager'`, the boards and the road `'builder'`, the rest nobody's. `bog/pull` has `rank` 1, the boards and the road 3, the rest 2.

| Act | Offered when | `on` | Ticks | Cost | Result |
| --- | --- | --- | --- | --- | --- |
| `bog/hop`, own | From `E`, a tussock or the bank, no cart, to a tussock, the bank or `E` within 3 cells (9 squared) | That cell | 12 | | `move` there. Rules 1 and 2 |
| `bog/dig`, own | On the bank, room for 1 | The bank | 60 | | 1 peat in the arms, `cut` one more |
| `bog/trip`, own | Never offered. Only in tasks (rule 6) | `E` | 160 | | 1 peat in the arms |
| `bog/pull`, own | Within 3 cells of somebody who is in | Own cell; `data` their number | 40 | | They are out (rule 3) |
| `bog/boards` | Within 2.4 cells of `E`, no boards yet, 6 wood in heaps, stores or carts within 5 cells | `E` | 1,200 | 6 wood | The boards |
| `bog/over-boards` | Within 2.4 cells of the boards, a second grown person, not down, with empty arms within 3 cells, own arms empty | The boards | 400 | | Rule 4 |
| `bog/lay` | Within 2.4 cells of the next piece, standing on dry ground | That cell | 1,467, up to 4 people | None: the brushwood is cut as part of the work | One piece of the road |

Where something is missing the offer is there with a `whyNot` that names it. Two hops at most are offered at once: the nearest bright way on and the dull one, each by its name; with peat in the arms, those that lead back to `E`. For the boards `ready` adds up the wood lying there (`whereIs` for a cart) and is false while any is short: the work is kept. `done` takes it with one `goods` for each holder, the nearest first, then by number. For `bog/over-boards`, `ready` is false without the second person. Every `done` looks again.

## Rules

1. **Bright tussocks** hold one person with 1 load for as long as they like. Out by the bright ones is four hops, by the dull one two. With 2 loads or more on any tussock they go in at once, and all but 1 load is lost.
2. **The dull one** holds for 20 ticks. Near, whoever is on it is written in `on`; if 20 ticks later they have not begun the next hop, they go in and lose everything in their arms. In the far step nobody hops.
3. **In to the waist:** `in`, no offers of this part, but `bog/pull` for others; the cells round them are shut, so they cannot step off. `wetTo: w.t + 1,600`. Pulled out, or after 200 ticks by themselves, they are moved to `E`. It never costs health, and nobody drowns. The load is lost by `goods` below zero.
4. **Boards.** Two people go out and back, one act for both. Each comes back with as much peat as they can carry: 2, 3 with a sack or 4 with a backpack. Only what fits in the arms, not in a cart. The boards go back to the edge by themselves.
5. **The road** has six pieces in this order: (1,0) (2,0) (3,0) (4,0) (5,0), then (9,0) from the bank, which joins the ground behind. Each `done` takes the cell out of the mire's `shut`, since a `shut` beats a `way`, and makes the `bog/road` on it. After five the bank is ordinary ground: `bog/dig` for anybody, and the cart comes along. After six it is also a dry way through. Half laid, it stays half laid.
6. **Unsteered people** do not hop about. A whole trip, out, one load and back, is one act done at the edge, `bog/trip`; it takes what the hops and the digging take and gives the same. Task `bog/peat-<land>`, 2 hands, rank 5, `trade: 'forager'`, when `lacks` names peat and `known` is 1: without a road, go to `E`, `bog/trip`, store, put; with one, go to (6,0), `bog/dig` twice, store, put. Task `bog/road-<land>`, 2 hands, rank 6, `trade: 'builder'`, once `laid` is over 0. Nobody unsteered begins a road or boards. Somebody unsteered with empty arms is good enough as the second one for the boards.
7. **It is over** when the first peat is brought out: near or far, somebody within 2 cells of `E` with peat in their arms, asked near every 20 ticks and on each `hour`. `known` 1, small sticks mark the bright tussocks, `deed` 1 for them, news of weight 3, `bog/peat`.
8. **Nobody is left out there.** Near every 100 ticks and far on each `hour`, while there is no road: anybody unsteered, or down, on a tussock or the bank is moved to `E`.
9. **What peat does** is not here. `night/feed` with `data` 1 keeps a fire in for 7,200 ticks. The smoke is another colour, and this part's painter draws it, over any fire that was fed with peat, if `night` says which.
10. **Alone:** the hops and the road. The boards say that they need a second.
11. **Closed**, by this part's own rule: tasks that were running go on. Nothing sinks and nothing gets worse.
12. **The story's step.** While `known` is 0 in `l0_0`, `goal` answers `bog/peat-in-there` and `E`; after that, or where there is no bog, null. Nothing waits for it.

## Art

**Used, `src/art.ts`:** `buildReeds`, `drawRipple`, `buildLumberLow` for the boards at the edge. `src/art-people.ts`: `drawPerson` with `wade: 'waist'` for somebody in, `act: 'gather'` for digging and laying, `load: 'sack'` for peat. For `bog/trip` and `bog/over-boards` the painter draws them out on the tussocks or boards, by the share of the work done.
**Taken over into `bog/art.ts`** from the branch `origin/sketch/frontier`, with the colours `FRONT` they use (`src/art.ts:4433`): `bakeBog` (`src/scene.ts:7847`) for the mire: its `u`, `v`, `hu`, `hv` are in cells from the middle of the land, so `u` is the cell's less 39.5 and `v` less 45.5; keep its pools off the tussocks and the bank. `buildFaggots` (`src/art.ts:4597`) for brushwood waiting at the head of the road. `buildHazardStake` (`src/art.ts:4656`) at `E` until `known` is 1. For the road, the colours of `bakeWorks` (`src/scene.ts:7972`, bog case), drawn cell by cell, because the road runs any of four ways and that one only to the right. The helpers these use, `blob`, `qL`, `qR` and `lens`, are not exported: copy them too. New as well: a bird standing where nobody can.
**New, `bog/art.ts`:** mist on some mornings; a bright tussock and a dull one that can be told apart at phone size by shape and not by colour alone; a tussock going under; marker sticks; a board lying and one carried; the bank, uncut and cut in four steps by `cut`, with the spade; a stack of peat; brown smoke.
Everything is given as a `Stamp` of a `Pic`, for `close` and `middle`; `wide` shows none of it. Everything is on `sheet.tsx`, the two tussocks side by side by day and by night.

## Checks (`bog.check.mjs`)

| Check, 200 valleys unless it says | Fails when |
| --- | --- |
| The mire is made | It is missing in more than 1 valley, or a place that could be reached cannot be |
| Before a road | The bank or a tussock can be walked to, on foot or with a cart |
| After five pieces, after six | The cart cannot reach the bank; a foot cannot get through to the ground behind |
| Out and back by the bright ones with 1 load, 100 times | Anybody goes in |
| The dull one: on again within 15 ticks, and after 25 | They go in; they do not |
| Two loads on a bright one | Other than one load is left |
| Going in, alone and with somebody by | Health is lost, or they are still in after 210 ticks |
| `bog/trip` against a steered walker who makes no mistake | More than a quarter apart in ticks for one load |
| Each of the three ways, by the fewest who can | No peat comes home |
| Unsteered or down on the bank, near and far | Still there an hour later |
| Loads, counted, with those that sank | The sum does not meet |
| Untouched for 30 days, open and closed | Anything has changed |

## Must not touch

The foundation, `src/scene.ts`, `src/art*.ts`. No fire is fed here (`night`). No reeds for roofs beyond `river/withies`. No sickness and no creature in the water.

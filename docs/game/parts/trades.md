# Trades

Wave 5. People get good at what they do, and better beside somebody who is. What nobody learned is gone when its owner is.

## What a player can do afterwards

See on somebody's card that they are good with wood, and who taught them. Have a young one go along with the old mason. Dig red earth by the bog, build a
smithy, and choose whose hands the first iron goes into.

## Files

Owns `src/game/parts/trades/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/trades.check.mjs`.
**Reads:** the world, core, the survey's `bog` and `crag`, `Person.follows`, `Plan.job`, `offers.work.lacks`. **Offers:** `skill(w, who, kind)`, 0 to 3. `kind` is an act's kind or the name of a trade.
**Slice:** `{ at: Record<PersonId, number[]>; by: Record<PersonId, Record<number, string>>; tool: Record<PersonId, { trade: number; made: 1 | 2; town: TownId }>; shown: Record<PersonId, number>; first: 0 | 1; iron: 0 | 1 }`: points in each trade; the name of who taught them, by trade; the tool somebody has; the day they were last shown something; whether rule 6 has been done; whether iron was ever worked. Begins as `{ at: {}, by: {}, tool: {}, shown: {}, first: 0, iron: 0 }`, given on the first `hour`, also to an older world.

## The six trades

| No. | Trade | Acts it helps |
| --- | --- | --- |
| 0 | `wood` | `hands/fell`, `wolves/fell`, `river/lay`, `river/drag`, `river/tie` |
| 1 | `build` | `homes/build`, `homes/clear`, `night/post`, `river/bridge`, `tower/shift`, `tower/roll`, `tower/roof`, `away/fence`, every act of `carts`, `hands/build-cart`, `trips/branches`, `trips/tent`, `food/granary`, `trades/smithy` |
| 2 | `field` | Every other act of `food`, and `hands/forage` |
| 3 | `stone` | Every act of `crag`, `bog/dig`, `bog/trip`, `bog/over-boards`, `bog/boards`, `bog/lay`, `trades/dig` |
| 4 | `water` | Every act of `water`, `river/withies`, `river/ride` |
| 5 | `iron` | `trades/make`, `trades/stone-tool` |

Any other act belongs to no trade and gets 100. `skill` with any other kind answers 0.

## Things and acts

| Kind | Where | What it is |
| --- | --- | --- |
| `trades/red-earth` | Near `bog`, or `crag` if there is no bog | `n: { left: 8, seen: 0 }`. Laid by `land`, in `l0_0` only: from the `stand` of that place outward in the order of `stand`, up to 14 cells, the first open cell on the same bank that can be reached on foot and has no thing within 3 cells. The mire is already laid, because `bog` comes earlier in `PART_NAMES`. No such cell, or neither place: none, and iron comes from other lands |
| `trades/smithy` | Its cell | Of the town that built it. `light: { r: 3, to: 0 }`; each `trades/make` that ends sets `to` 2,400 ticks on |
| `trades/tool` | Where it was made or left | `n: { trade, made }`. 1 is stone, 2 is iron |

| Act | Offered | `on` | Ticks | Cost | Result |
| --- | --- | --- | --- | --- | --- |
| `trades/dig` | Within 3 cells of red earth, with room in the arms | The earth | 1,200 | None | 1 iron in the arms, `left` one less. At 0 the thing is `gone` |
| `trades/smithy` | An open cell 4 to 14 cells from the store, no other thing within 3 cells | That cell | 4,800, up to 3 | 12 wood and 6 stone from the store | The smithy |
| `trades/make` | Within 3 cells of the smithy | The smithy | 2,400 | From the store: 2 iron, 1 wood, and 1 peat, or 2 more wood if there is no peat | An iron tool lying there. Six offers, `data` the trade; work is shared, and whoever finishes decides which |
| `trades/stone-tool` | Within 3 cells of a store | The cell stood on | 600 | From the store: 1 wood, 1 stone | A stone tool lying there. Six offers in the same way |
| `trades/take-tool` | Within 2 cells of a tool | The tool | 10 | None | It is theirs. The one they had lies there instead |
| `trades/show` | Somebody follows them who is worse at their best trade, that trade being 1 or more, both within 4 cells | The cell stood on, own | 1,200 | None | 12 points for the follower. `data` is the follower's number times 10, plus the trade |

Ranks: `take-tool` 3, `make` 4, `dig` 5, `show` 6, a smithy begun 4, a new one 9, `stone-tool` 9.
Short of something, the act is offered with `whyNot` naming the one thing most lacking, and `ready` is false, so that the work done is kept until the goods are there. `done` looks again at everything and takes the goods.
The stone tool is the easy way and the iron one the hard way. Neither ever wears out.

## Rules

1. **Learning by doing.** At every `hour`, near or far, for the people in that land: whoever is not down and has an act of a trade anywhere in their plan gets 1 point in it. With somebody of their own town within 6 cells (`placeOf`) who has the same trade in their plan and is a step or more better: 3 points. This holds for whoever is being controlled too.
2. **Steps.** 30 points is 1, 120 is 2, 480 is 3. Alone the third takes some 80 days of half days' work. Beside a master, 27.
3. **Children** learn from whom they go along with. Somebody not yet grown whose plan's `job` is `family/with/<person>` gets 1 point an hour in the trade that person has in their plan, up to 30. Until `family` lands there are none.
4. **Being shown.** `trades/show` once a day for each learner. Ask them along first; that is `lead`'s. Beside the ordinary way it is quicker and costs two people a minute.
5. **What it does.** `helps` gives 100, 115, 130 or 150 by the step, times 110 for a stone tool of that trade or 130 for an iron one, over 100, rounded down. A master with iron does the work of nearly two. Walking and carrying are never changed. The foundation stops everything together at 250.
6. **The first ones.** At the first `hour` at which anybody lives, while `first` is 0, each person there gets 30 points in one trade: the first by `pickOf(seed, 'trades', 'first', 0, 6)`, the next in number the trade after it, and so on; `first` is then 1. Somebody who joins later has none, unless `trades/knows` says so.
7. **`trades/knows`** `{ who, trade, points }` is an entry only `u0` may give; `family` sends it for newcomers, and `river` and `tower` may. Points only go up by it, to 480 at most.
8. **When somebody is gone.** At `dawn`, for everybody in the slice who is not in `people`: their tool lies at the `at` of `tool.town`, and their points go. `tool.town` is set anew each dawn. If they had step 2 or 3 in a trade and nobody left has step 2, news of weight 2, `trades/lost`, with their name and the trade. It can be learned again from nothing. Nothing is shut for good.
9. **Whoever taught.** When somebody reaches step 2 with 3 points at that hour, or by being shown, the better one gets `deed` 1, `trades/taught`. The learner's card says from whom.
10. **Unsteered people.** Jobs, through `work`: `trades/dig` (go, dig, go to the store, put 1 iron; 1 hand, rank 6) only while `lacks` names iron, the red earth has been `seen` and can be reached; it is seen once somebody steered was within 6 cells (looked at every 20 ticks). It may lie over the water: one load can be waded with, and `work` sends nobody who could not be back by 18. `trades/make` (go, make; 1 hand, rank 7) when there is a smithy, the cost is in the store, and somebody grown with step 1 or more has no iron tool in their best trade; `data` is the trade of the best such person. A smithy that a player began is a job (2 hands, rank 5); nobody begins one unasked. Stone tools are not made unasked.
    A tool lying about: at each `hour` from 7 to 18, the best in its trade in that town who has none as good, is within 20 cells, is not steered, follows nobody and has no plan with a `job`, gets a plan to go and take it.
11. **Near, far, closed.** Points are looked at on the hour in both, so they may differ by a few between near and far, but not by a step within a month in more than one of twenty people. Closed, people learn and work as always; a tool is made if there is iron.
12. **More iron** than the 8 at home comes from [other lands](lands.md). Four tools is what one valley gives.

**On the card** (`panel.tsx`, slot `card`): the best two trades in words ("Good with stone", "Better than anybody here"), who taught them, and the tool. A tap on the smithy lists the six trades and gives `world/act` with that `data`. No numbers and no bars.

## Art

**Used, `src/art.ts`:** `buildStructure` with role `'smithy'`, `w` 32, 1 floor, roof `'gable'`, `chimney` true, `progress` from the work done, `lit` while its light burns. `src/art-people.ts`: `drawPerson` with `'hammer'` at the smithy and `'gather'` for digging. `src/light.ts`: `windowLight` for that same light.
**New, `trades/art.ts`:** red earth with rust on the water, less of it at each quarter of `left`; six tools, lying and on a back, stone grey and iron blue; sparks. A person with an iron tool has it on their back when their hands are empty.
All of it on `sheet.tsx`.

## Checks (`trades.check.mjs`)

| Check | Fails when |
| --- | --- |
| 8 people, one town, 100 days, 50 valleys | Nobody has step 2, or more than half have step 3 in anything |
| One learner beside a master against one alone, 60 days | The first is not at least twice as far |
| The only mason of step 3 dies | No `trades/lost`, or stonework cannot be done afterwards |
| A tool's owner dies, leaves, moves town; 200 random orders of taking and leaving tools | A tool is lost, or two people have one |
| 50 valleys, everybody given an iron tool in their trade against nobody | The work of 30 days goes up by less than 10% or more than 60% |
| The same 30 days near and far | More than 1 of 20 people differ by a step in any trade |
| Red earth, 200 valleys | It is missing, or cannot be reached on foot by the shallows |
| The two first people, a new world and one from before this part | Either has no trade, or both have the same |
| A smithy or a tool worked on with goods short, then the goods brought | The work done is lost, or goods go twice |
| `lead`, `family` or `work` at version 0 | Anything throws |

## Must not touch

`Person.hand`: axe, spear and torch belong to `hands` and `night`. No arms and no armour of iron. No list of discoveries, no recipe beyond the two here, no wear. Who goes along with whom is `lead`'s and `family`'s.

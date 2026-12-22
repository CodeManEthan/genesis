# Other lands

Wave 5. At the edge of the valley a way goes on. Behind it lies another land as large as home, made and measured in the same way. Each is good at one thing. One of the four next to home always has iron.

## What a player can do afterwards

Walk out along a marked way and look over the edge: "Red earth in the banks. Somebody has burnt posts there." Go on, with whoever follows and the cart. Found a town there as anywhere. Then see people come over
the ridge with iron and go back with food, without being told each time.

## Files

Owns `src/game/parts/lands/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/lands.check.mjs`.
**Reads:** the world, core, the survey; `offers.lead.group`, `offers.life.eats`, `offers.work.lacks` and `spare`. The panel also uses `generateMap` and `surveyOf`. **Offers:** none.
**Slice:** `{ ways: Record<LandId, [Cell, Cell, Cell, Cell]>; known: LandId[]; wanted: LandId | null; back: 0 | 1 }`. `ways`: the cell of the way on each side, 0 right, 1 down, 2 left, 3 up, -1 for none. `known`: lands somebody has looked into. `wanted`: one that the page is to measure. `back`: has anybody come home from another. Begins as `{ ways: {}, known: ['l0_0'], wanted: null, back: 0 }`; the first `land` gives it.

## Which lands there are

Nine: `l<x>_<y>` with x and y from -1 to 1, home in the middle. Side 0 leads to x + 1, 1 to y + 1, 2 to x - 1, 3 to y - 1. No way leads out of the nine.

- **Its seed:** `landSeed(seed, land)` is `seed` for `l0_0`, else `roll(seed, 'land', land, 0)`.
- **What it is good at.** The four next to home, in the order `l1_0`, `l0_1`, `l-1_0`, `l0_-1`, have `iron`, `stone`, `soil`, `timber`, begun at `pickOf(seed, 'lands', 'next', 0, 4)` and going round. The four at the corners, `l1_1`, `l-1_1`, `l-1_-1`, `l1_-1`, have `fish`, `peat`, `iron`, `soil`, begun at `pickOf(seed, 'lands', 'corner', 0, 4)`.
- **The survey** is `surveyOf(generateMap(landSeed(seed, land)), land)`, both from `src/game/land/survey.ts`, and only these places left in: `home`, `landing`, `over`, `narrows`, `shallows`, `tower` if there is one, and:

| Good at | Places | `helps` in that land, 150 for |
| --- | --- | --- |
| `iron` | `crag`, `den` | `trades/dig` |
| `stone` | `crag`, `thicket` | Everything of `crag` |
| `soil` | `meadow`, `den` | Everything of `food`, and `hands/forage` |
| `timber` | `den`, `thicket` | `hands/fell`, `wolves/fell` |
| `fish` | `water`, `thicket` | Everything of `water` |
| `peat` | `bog` | Everything of `bog` |

The other parts lay out what belongs to a place that is there, so these lands have boar, wolves, crag and the rest without a line here. A place the survey did not find is simply missing. In `l0_0` this part helps with nothing.

## Things and acts

| Kind | Where | What it is |
| --- | --- | --- |
| `lands/way` | Rule 1 | A leaning stone with a mark, and a track that goes on. `n: { side }` |
| `trades/red-earth` | `stand` of `crag`, in a land good at `iron` | The kind belongs to `trades`; made here with `n: { left: 40, seen: 0 }`. There is one already, so `trades` makes none |

| Act | Offered when | `on` | Ticks | Result |
| --- | --- | --- | --- | --- |
| `lands/look` | Within 2.4 cells of a way to a land not in `known`. Rank 3 | The way | 200 | Rule 2 |
| `lands/go` | Within 2.4 cells of a way to a land in `known`. Rank 4. `whyNot` until that land is measured | The way, `data` the side, `own: 1` | 40 | Rule 3 |

## Rules

1. **The ways** are laid by this part's `land`, once for each land, for every side that leads to one of the nine. Of the cells in the first two rows inside the edge on that side that are open and can be walked to from `home`: those a cart can reach from `home` first, then the least `cost`, then the lowest number. None on that side: the same among all sides, at least 6 cells from every other way. None at all: `home` itself.
   On each `hour`, a way that can no longer be walked to is laid again.
2. **Looking.** `done`: the land goes into `known`, and `wanted` is its name. News of weight 2, `lands/seen`: what it is good at, and how rough it is, by the sum in rule 5 of [away](away.md): "Quiet", "Smoke at night" or "Burnt posts". So it is told before anybody settles there. `deed` 1 for whoever looked.
   **Measuring is the page's.** The panel sees that `wanted` is a land the world does not have, makes the map and the survey between two frames, and gives `world/survey`. The land is there and every part lays out its places. The next `tick` sees it and `wanted` is null. If the game was closed in between, it is done on opening. The page packs after it.
3. **Going over.** `done`: `move` for whoever did it to `stand` of the cell 2 cells in from the way on the opposite side of the next land; the same for each of `lead.group` within 5 cells of them, on cells beside it. What they carry and pull comes along. If the one who went has steps left in their plan, `plan` with those steps follows the `move`, because `move` ends a plan. Going back is the same act.
   Night, hunger, wolves and light are there as at home. There is no safe ring but what is built.
4. **Living there.** `meadow/found` works in any land, and `meadow/live` for whoever came along. There is no other way to begin a town. A steered person can be there without one for as long as they like.
5. **Somebody in the wrong land.** Unsteered, grown, following nobody, with no plan of this part, no `haul/` and no `night`, in a land that is not their town's: from 7 to 15, near every 100 ticks and on each `hour`, a plan named `lands/home`: go to the way, `lands/go`, and so on through each land between, then go to their store, and put down what they carry. The lands between are found by the fewest crossings over lands that are measured, sides tried in the order 0 to 3. The walk through all of them is added up, `cost / 75`; if it does not end by 19 they go only as far as the first land whose nearest burning fire or house of theirs can be reached. In the dark `night` and `homes` have them.
   Whoever is sent to a town in another land by `meadow/move` gets there by this rule.
6. **Trade by road.** On each `hour` from 7 to 12, near, far and closed, for each town, in order, and each town of a land beside its own that is measured: what may go out and what may come back is found by the three conditions of rule 6 in [work](work.md), but iron goes wherever a store has less of it. Loads on their way are read off `Plan.job`.
   - Out and back together make a full load for each way, or 5 loads with a cart. Then one unsteered grown person, health over 6, with no `job`, following nobody, gets the plan. At most one in four of a town are out at once, and at least one.
   - Named `haul/<from>/<to>/<good>/<n>/<good>/<n>/road`, so that `work` counts it. Steps: go to the store, take, go to the way, `lands/go`, go to the other store, put, take, go to the way, `lands/go`, go to the store, put.
   - With a cart: one of the town's stands empty within 14 cells of the store, and store to way and way to store can be done in mode `cart` in both lands. `hitch` comes before the first `take` and `unhitch` is last.
   - The whole of it must end by 18, by `cost / 75`.
   This needs nobody's leave and no king. Towns two lands apart trade through the one between.
7. **It is over** when somebody of the player's is back in `l0_0` from another land with something in their arms or cart: `back` 1, `deed` 2 for them, news of weight 3, `lands/back`.
8. **More iron.** Home has 8. Two lands are good at iron, one next to home and one at a corner, and have 40 each. The lands good at stone and at peat have the 8 that `trades` puts beside any crag or bog.
9. **Those nobody is steering** never look into a land, never go into one where no town of theirs is, and never settle. They dig, build and live by the other parts once there is a town.
10. **Somebody alone** can go anywhere. The marker goes with them.
11. **Far and closed.** Every land lives by the hour. Trade and rule 5 go on. No land is measured while the game is closed, because nobody looks into one.

**The page.** A tap on a way that is known shows its card: what it is good at, how rough, which towns, and "Look there" (`world/look`) if a town of the player's is in it. Changing to somebody in another land goes there in one step. No map of the nine beyond a card with nine small squares.

## Art

**Used:** the whole of the land's own picture, by `wildMap` of its map. `src/art.ts`: `buildStones` for the way-stone, `buildSignpost` beside it once a town is on the other side, `drawOfferMark` over a way when somebody is within 8 cells. `src/scene.ts`: `paintRoad`, `width` 0.5, from 8 cells inside the edge outward. `drawPerson` with `load: 'pack'` for somebody on the road.
**New, in `lands/art.ts`:** the edge at a way open to the sky, not wooded; six small pictures for what a land is good at, the same as `meadow`'s where they are the same thing; the card of nine squares; a fade of a third of a second when the view changes land.
All of it goes on `sheet.tsx` with a line of coverage.

## Checks (`lands.check.mjs`)

| Check, 100 seeds unless it says | Fails when |
| --- | --- |
| All nine lands measured and entered | One is refused, a place it is good at is missing in more than 2 of 100 lands, or a way cannot be walked to |
| A way in `l0_0` that a cart can reach from the store | There is none in more than 2 |
| Next to home | There is no iron, or two are good at the same thing |
| Over and back by every way, alone, with five who follow, with a full cart | Anybody or any load is left or lost, or they come out more than 4 cells from the way |
| Closed between looking and measuring | The land is not there after opening |
| Two towns in neighbouring lands that each lack what the other has, 12 days, near, far and changing | Either is under three quarters of a number it could have; over 30 of 100 crossings are empty |
| Unsteered people left in another land at 8, at 14 and at 20 | Not home by the second evening, anybody walks unlit in the dark, or somebody goes to a cell number of the wrong land |
| A town of three with a neighbour that wants everything | It falls under 2 days of food, or more than one is out |
| Nine lands with 40 people, a week away | Over 3 seconds here |
| A copy with nine lands | Over 350 KB |
| Mining out iron in every land of a seed, with `trades` | Red earth cannot be walked to, or the sum is not 104 loads where every place was found |
| The same log in Node and Chromium with four lands | Any difference |
| `trades`, `meadow`, `carts` at version 0 | It throws |

## Must not touch

The foundation, `gen.ts`, `survey.ts`, `wild.ts`. No towns of others, no prices and no money, no foreign people but what `family` and `away` bring. No tenth land, no journey that takes days, no land that opens when something else is done.

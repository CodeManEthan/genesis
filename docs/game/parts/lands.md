# Other lands

**Goods from one town to another are in [trade](trade.md), and that goes first.** What stands here about people who haul between towns by themselves was written before it, and only holds in a world without the part `trade`.

Wave 5. At the edge of the valley a way goes on, through open country, half a day of it. Behind it lies another land as large as home, made and measured in the same way. Each is good at one thing, and no two of the four next to home at the same.

## What a player can do afterwards

Walk out along a marked way and look over the edge: "Good stone in the banks. Somebody has burnt posts there." Go on, with the whole squad and the cart. Found a town there as anywhere. Then see people come over
the ridge with stone and go back with food, without being told each time. Go out one step further than the whole valley, and see the lands lie side by side.

## Files

Owns `src/game/parts/lands/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/lands.check.mjs`.
**Reads:** the world, core, the survey; `World.squads`, `offers.life.eats`, `offers.work.lacks` and `spare`. The panel also uses `generateMap` and `surveyOf`. **Offers:** none.
**Slice:** `{ ways: Record<LandId, [Cell, Cell, Cell, Cell]>; known: LandId[]; wanted: LandId | null; back: 0 | 1 }`. `ways`: the cell of the way on each side, 0 right, 1 down, 2 left, 3 up, -1 for none. `known`: lands somebody has looked into. `wanted`: one that the page is to measure. `back`: has anybody come home from another. `{ ways: {}, known: ['l0_0'], wanted: null, back: 0 }` when it is missing.

## Which lands there are

Nine valleys that have something of their own: `l<x>_<y>` with x and y of -4, 0 and 4, home in the middle. **Between two neighbours lie three stretches of open country**, `l1_0`, `l2_0`, `l3_0` and so on, on the straight lines between them only: 36 of them. They are lands like any other, with a river, woods and weather, and nothing that a part lays out. Side 0 leads to x + 1, 1 to y + 1, 2 to x - 1, 3 to y - 1, where there is a land.
A loaded walk across one is a little over an hour, so the next valley is half a day off and a corner more than a day, before water, carts and nights (**measured**, see [trips](trips.md)). Country is measured when somebody first steps to its edge, and kept small: `places` are `home`, `landing`, `over`, `narrows`, `shallows` and `camp`, and `trees` the 60 nearest to the line from way to way. That is about 5 KB and not 27. A town can be founded there. Below, "next to" means the neighbouring valley, with the country between passed through.

- **Its seed:** `landSeed(seed, land)` is `seed` for `l0_0`, else `roll(seed, 'land', land, 0)`.
- **What it is good at.** The four next to home, in the order `l4_0`, `l0_4`, `l-4_0`, `l0_-4`, have `fish`, `stone`, `soil`, `timber`, begun at `pickOf(seed, 'lands', 'next', 0, 4)` and going round. The four at the corners, `l4_4`, `l-4_4`, `l-4_-4`, `l4_-4`, have `fish`, `peat`, `stone`, `soil`, begun at `pickOf(seed, 'lands', 'corner', 0, 4)`.
- **The survey** is `surveyOf(generateMap(landSeed(seed, land)), land)`, both from `src/game/land/survey.ts`, and only these places left in: `home`, `landing`, `over`, `narrows`, `shallows`, `camp`, `tower` if there is one, and:

| Good at | Places | `helps` in that land, 150 for |
| --- | --- | --- |
| `stone` | `crag`, `thicket` | Everything of `crag` |
| `soil` | `meadow`, `den` | Everything of `food`, and `hands/forage` |
| `timber` | `den`, `thicket` | `hands/fell`, `wolves/fell` |
| `fish` | `water`, `thicket` | Everything of `water`, and `jobs/line` |
| `peat` | `bog` | Everything of `bog` |

The other parts lay out what belongs to a place that is there, so these lands have boar, wolves, crag and the rest without a line here. A place the survey did not find is simply missing. In `l0_0` this part helps with nothing. Iron comes later, with one more job that can use it, and is then one more row here.

## Things and acts

| Kind | Where | What it is |
| --- | --- | --- |
| `lands/way` | Rule 1 | A leaning stone with a mark, and a track that goes on. `n: { side }` |

| Act | Offered when | `on` | Ticks | Result |
| --- | --- | --- | --- | --- |
| `lands/look` | Within 2.4 cells of a way to a land not in `known`. Rank 3 | The way | 200 | Rule 2 |
| `lands/go` | Within 2.4 cells of a way to a land in `known`. Rank 4. `whyNot` until that land is measured | The way, `data` the side, `own: 1` | 40 | Rule 3 |

## Rules

1. **The ways** are laid by this part's `land`, once for each land, for every side that leads to another land. Of the cells in the first two rows inside the edge on that side that are open and can be walked to from `home`: those a cart can reach from `home` first, then the least `cost`, then the lowest number. None on that side: the same among all sides, at least 6 cells from every other way. None at all: `home` itself.
   On each `hour`, a way that can no longer be walked to is laid again.
2. **Looking.** `done`: the land goes into `known`, and `wanted` is its name. News of weight 2, `lands/seen`: what it is good at, and how rough it is, by the sum in rule 5 of [away](away.md): "Quiet", "Smoke at night" or "Burnt posts". So it is told before anybody settles there. `deed` 1 for whoever looked.
   Country is known from both its ends as soon as one of the valleys beside it is; looking into it gives no news and no `deed`.
   **Measuring is the page's.** The panel sees that `wanted` is a land the world does not have, makes the map and the survey between two frames, and gives `world/survey`. The land is there and every part lays out its places. The next `tick` sees it and `wanted` is null. If the game was closed in between, it is done on opening. The page packs after it.
3. **Going over.** `done`: `move` for whoever did it to `stand` of the cell 2 cells in from the way on the opposite side of the next land; if they lead a squad, `ask` `lead/over` `{ squad, land, at }`: `lead` gives `cross` for it and for every squad under it whose leader is within 14 cells; the others come when their own leader reaches the way. What they carry comes along, and the carts they pull. Somebody on a [trip](trips.md) that nobody steers takes nobody along: each of the crew goes over as they reach the way, children too, and the squads stay whole. If the one who went has steps left in their plan, `plan` with those steps follows the `move`, because `move` ends a plan. Going back is the same act.
   Night, hunger, wolves and light are there as at home. There is no safe ring but what is built.
4. **Living there.** `meadow/found` works in any land, and `meadow/live` for whoever came along. There is no other way to begin a town. A steered person can be there without one for as long as they like.
5. **Somebody in the wrong land.** Unsteered, grown, in no squad, with `trip` null, with no plan of this part or of `night` and no `haul/` slot, in a land that is neither their town's nor that of the town they stay in: from 7 to 15, near every 100 ticks and on each `hour`, for the people of that land, a plan with the slot `lands/home`: go to the way, `lands/go`, and so on through each land between, then go to their store, and put down what they carry. The lands between are found by the fewest crossings over lands that are measured, sides tried in the order 0 to 3. The walk through all of them is added up, `cost / 75`; if it does not end by 18 they go only as far as the first land whose nearest burning fire or house of theirs can be reached. In the dark `night` and `homes` have them.
   Whoever is sent to a town in another land by `meadow/move` gets there by this rule.
6. **Trade by road.** On each `hour` from 7 to 12, near, far and closed, for each town, in order, and each town of a land beside its own that is measured: what may go out and what may come back is found by the three conditions of rule 7 in [work](work.md). Loads on their way are read off `Plan.slot`, over `peopleOf` the two towns.
   - Out and back together make a full load for each way, or 5 loads with a cart. Then one unsteered grown person, health over 6, with no `slot`, no `trip`, in no squad, gets the plan. At most one in four of a town are out at once, and at least one.
   - Its slot is `haul/<from>/<to>/<good>/<n>/<good>/<n>/road`, so that `work` counts it. Steps: go to the store, take, go to the way, `lands/go`, go to the other store, put, take, go to the way, `lands/go`, go to the store, put.
   - With a cart: one of the town's stands empty within 14 cells of the store, and store to way and way to store can be done in mode `cart` in both lands. `hitch` comes before the first `take` and `unhitch` is last.
   - It takes a day or more there and back. Whoever goes takes two meals first, or three if they pull, food or meat by `feeds`, and the goods in the room that is left, and sleeps by the nearest burning fire or roof on the way; with none in reach by 17 they light a `hands/fire` where they are and sleep by it, by the table of [homes](homes.md). They are on their own, no trip is made for it.
   This needs nobody's leave and no king. Towns two valleys apart trade through the one between. At most one in four of a town are away for it.
7. **It is over** when somebody is back in `l0_0` from another land with something in their arms or cart: `back` 1, `deed` 2 for them, news of weight 3, `lands/back`.
8. **Those nobody is steering** never look into a land, never go into one where no town of theirs is, and never settle. They dig, build and live by the other parts once there is a town.
9. **Somebody alone** can go anywhere. The marker goes with them.
10. **Far and closed.** Every land lives by the hour, each by its own `hour` and `dawn`. Trade and rule 5 go on. No land is measured while the game is closed, because nobody looks into one. That people walk over the edge then is this part's own rule; the core neither asks for it nor stops it.

**The page.** A tap on a way that is known shows its card: what it is good at, how rough, which towns, and "Look there" (`world/look`) if somebody lives in it. Changing to somebody in another land goes there in one step.

**The lands side by side.** One rung further out than the widest view of one land, as soon as two are measured: a panel in slot `whole`, opened by "All lands" in slot `line`, which is there while `View.reach` is `wide`. The lands lie as they lie in the world, at their true distance and size: that is how far something is. Each measured one is a single small picture of its `wildMap`, a `Pic` drawn once and kept by land and by how many trees are down; the others are plain ground, with what is known of them in a word. Over them what the wide view shows of one land and nothing else: towns by size and name, one light for each at night, roads, the ways from land to land, a banner for each squad on the move, trips and their stops, the marker. No people. A tap on a land, a town or a banner goes there: `world/look`, and down to the wide view of that land. It is the same ladder and no screen of its own, so the way back in is the same as the way out.

## Art

**Used:** the whole of the land's own picture, by `wildMap` of its map. `src/art.ts`: `buildStones` for the way-stone, `buildSignpost` beside it once a town is on the other side, `drawOfferMark` over a way when somebody is within 8 cells. `src/scene.ts`: `paintRoad`, `width` 0.5, from 8 cells inside the edge outward. `drawPerson` with `load: 'pack'` for somebody on the road. Each is a `Pic`, given as a `Stamp`.
**New, in `lands/art.ts`:** the edge at a way open to the sky, not wooded; six small pictures for what a land is good at, the same as `meadow`'s where they are the same thing; plain ground for a land nobody has looked into; a fade of a third of a second when the view changes land.
All of it goes on `sheet.tsx` with a line of coverage.

## Checks (`lands.check.mjs`)

| Check, 100 seeds unless it says | Fails when |
| --- | --- |
| All 45 lands measured and entered | One is refused, a place it is good at is missing in more than 2 of 100 lands, or a way cannot be walked to |
| A way in `l0_0` that a cart can reach from the store | There is none in more than 2 |
| Next to home | Two are good at the same thing |
| Over and back by every way, alone, with a squad of 6 and of 60, with a full cart | Anybody in the ranks or any load is left or lost, they are not one squad over there, or the leader comes out more than 4 cells from the way |
| Closed between looking and measuring | The land is not there after opening |
| Two towns in neighbouring lands that each lack what the other has, 12 days, near, far and changing | Either is under three quarters of a number it could have; over 30 of 100 crossings are empty |
| Unsteered people left in another land at 8, at 14 and at 20 | Not home by the second evening, anybody walks unlit in the dark, or somebody goes to a cell number of the wrong land |
| A town of three with a neighbour that wants everything | It falls under two meals for each person, or more than one is out |
| All 45 lands with 40 people, a week away | Over 5 seconds here |
| A copy with all 45 lands | Over 550 KB |
| The lands side by side, 45 lands and 50 towns, phone size | A town, a banner or a light is missing or in the wrong land; a tap goes elsewhere; after the first drawing a frame takes over 33 ms |
| The same log in Node and Chromium with four lands | Any difference |
| `lead`, `jobs`, `meadow`, `carts` at version 0 | It throws |

## Must not touch

The foundation, `gen.ts`, `survey.ts`, `wild.ts`. No towns of others, no prices and no money, no foreign people but what `family` and `away` bring. No tenth valley, no land that opens when something else is done.

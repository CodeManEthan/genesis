# Carts

Wave 4. Two hands carry two loads, a sack three, a backpack four. A sledge carries five, a cart eight and a well-made big one fourteen, but only where the ground lets them, and whoever pulls has their hands full and eats more. The rest of this part is about the ground.

## What a player can do afterwards

Knock a sledge together out of four loads of timber, anywhere. Build a big cart beside the store, a better one if a good builder does it. Stand at the foot of the crag, say "a cart road to here", and cut it
a cell at a time. See somebody nobody is steering set out with a full cart, and come home with it full of something else. See grass turn into a path where people walk most, and walk faster on it.

## Files

Owns `src/game/parts/carts/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `sheet.tsx`) and `scripts/game/carts.check.mjs`.
**Reads:** the world, core, the survey's `ground`, `trees`, `landing`, `over`, `narrows`; `offers.work.lacks` and `spare`, `offers.river.crossings`, `offers.life.eats`, `offers.jobs.makes`. **Offers:** none.
**Slice:** `{ wear: Record<LandId, Record<string, number>>; lanes: Record<ThingId, Cell[]> }`: passes counted on each cell, and the cells still to cut of each marked lane, in order. Begins as `{ wear: {}, lanes: {} }`, given on the first `hour`, also to an older world.

## Things

| Kind | Where | What it is |
| --- | --- | --- |
| `carts/cart` | Beside the store | `pull: 1`, `room: 14`, or 10 when it is rough, `n: { grade }`, the maker's town. The `hands/cart` that anybody can build anywhere has 8, and is the floor's |
| `carts/sledge` | Where it was made | `room: 5`, `pull: 1`, `n: {}`, the maker's town |
| `carts/lane` | The first cell of the lane | `way: { cells: those cut, pace: 100, cart: 1, beast: 1 }`, `n: { goal }`. The cells are empty at first |
| `carts/worn` | One or two in a land, at their first cell | `way: { cells, pace: 115, cart, beast: 1 }`, `n: { wood }`. `wood` 0: cells with the letter `.`, `cart: 1`. `wood` 1: cells with the letter `w`, `cart: 0` |

Hitching, unhitching, filling and emptying are the floor's, and hold for the sledge and this cart as for the other. Whoever pulls carries the `room`, and a backpack's 4 if they have one on. Their arms hold nothing. What they pull makes them hungrier: `toil`, which is `life`'s. A sledge counts like a cart.

## Acts

**To hand** means in the arms, else in heaps, stores and standing carts within 5 cells, by number. Costs are taken when the work is done, one `goods` for each holder; `ready` adds them up first. Making a sledge or a cart, and cutting, are `trade: 'builder'`; the rest is nobody's.

| Act | Offered when | `on` | Ticks | Cost | Result |
| --- | --- | --- | --- | --- | --- |
| `carts/sledge` | On a cell open to carts, no thing with `room` within 2 cells; 4 wood to hand, or 1 in the arms. Rank 7 | Own cell | 600, up to 2 people | 4 wood | The sledge |
| `carts/cart` | Within 5 cells of a store of theirs, on a cell open to carts, 1 wood or withies in the arms. Rank 7 | Own cell | 4,800, up to 3 | 24 wood and 2 withies | A `carts/cart` |
| `carts/apart` | Within 2 cells of an empty sledge that nobody pulls. Rank 8 | The sledge | 200 | | `gone`, and a heap of 4 wood |
| `carts/mark` | Rule 1. Rank 8 | Own cell | 60 | | A `carts/lane` with nothing cut |
| `carts/cut` | Within 2.4 cells of the next cell of a marked lane. Rank 5 | That cell | 200, and 120 for each standing tree on it. Up to 3 | | Rule 2 |
| `carts/unmark` | Within 3 cells of the next cell. Rank 8 | The lane | 20 | | What is cut stays, the rest is forgotten. With nothing cut: `gone` |

What is short is named in `whyNot`. Every `done` looks again.
**The grade** of a cart is `offers.jobs.makes(w, who, 'carts/cart')` of whoever finishes it. The entry `carts/sound`, `d` the thing, from `u0` only: a rough cart becomes sound, and `room` is 14.

**The choice.** A sledge costs half a minute and a quarter of the timber and can be made on the spot. A cart costs five to eight times the work and carries two or three times as much for the same pair of hands. Many hands and little time: sledges. Few hands and a long way: the cart. Water, woods and a hurry: neither, but backpacks.

## Rules

1. **Marking a lane.** Woods are shut to carts, and felling the trees does not open them: roots and stumps stay. `carts/mark` is offered where somebody stands on open ground of the foot and `reach(start, here, 'cart')` is no. `start` is the store of their own town if it is on this bank of this land; else `over` on the far bank; else `home`. The line is the cheapest way from `start` to here in steps along u or v only, over cells of this bank with the letter `.` or `w` that are open on foot: 1 for a cell open to carts, 6 for one that is not; of equal ones the lower cell number. Its cells that are not open to carts go into `lanes`, from `start` outward. No such line: no offer. One unfinished lane for each town.
   The offer says how many cells there are to cut.
2. **Cutting.** `done`: `fell` for each standing tree on the cell, one heap of the worker's town with their wood (4 a tall one, 2 another), the cell goes from `lanes` into the lane's `way`. Cells that have come open to carts in another way are passed over. After the last one: news of weight 2, `carts/lane-done`, and `deed` 1 for whoever cut it.
3. **Paths wear in.** On each `hour`, near and far and closed, for everybody whose first step is a `go`: 1 pass on every cell of the walk, from `Plan.start` to its goal, found as `along` finds it. Near, every 10 ticks, whoever is walked by a held heading gives 1 pass to the cell they are on, if it is not the one they were on before.
   At `dawn`, for each land: cells with 12 passes or more, the letter `.` or `w`, open on foot, in no `shut` and in no other part's `way`, join `carts/worn`. Then every count that is left becomes three quarters, rounded down, and noughts are taken out. What is worn stays worn. The thing is changed once a day at most, because each change makes all paths of that land be worked out anew.
   A route that two people walk all day shows after one or two days. One walk a day never does.
4. **Carts in the hauling.** This part gives `work` tasks of rank 3, one for each cart or sledge that is empty, that nobody pulls, that belongs to the town or to none and stands within 14 cells of its store:
   - Named `haul/<from>/<to>/<good>/<n>/<good>/<n>/<cart>`. The first seven pieces are as `work` writes them, so it counts these loads as on their way. Food and meat go by their own names and are weighed in meals, as there.
   - Steps: go to the cart, `hitch`, go to the store, take the good out, go to the other store, put it, take the good for home, go home, put it, `unhitch`.
   - The two goods and how many are found by the three conditions of rule 7 in [work](work.md), up to what `carries` will say with that cart. Loads already claimed are read off `Plan.slot`, over `peopleOf` the two towns, once for each call.
   - Only when out and back together are 5 loads or more; both stores `reach` each other in mode `cart`; the whole way, `cost / 75` for each walk, ends by 18; and fewer than one in three of the town are out on a `haul/`.
   The river stands in the way of this until there is a bridge. By raft a cart goes only with somebody who is steered.
5. **A cart left with something in it**, over 6 cells from its town's store: task `carts/bring-<cart>`, 1 hand, rank 5: go, `hitch`, go to the store, put each good, `unhitch`. Not within 5 cells of `landing` or `narrows` while no crossing stands, not within 6 cells of a `homes/site`, and not within 8 cells of somebody who is steered: it was put there on purpose.
6. **Nobody drags a cart into a wood.** Near every 20 ticks, and on each `hour` in a far land, the carts and sledges with a `puller` are looked through, not the people: if the puller is unsteered and the `slot` of their plan is not `haul/…` or `carts/…`, they get the same plan with `unhitch` put before it. Whoever has a `trip` is left alone, and so are plans from `lead` as long as every `go` in them can be reached with a cart, and so is whoever is in the ranks of a squad: a squad whose leader pulls a cart goes only where a cart can. What is in the cart stays in it, and rule 5 fetches it.
7. **Unsteered people also** cut on at a lane that has one cell cut (`carts/cut-<lane>`, 2 hands, rank 6: go beside the next cell, cut), and make one sledge (`carts/sledge-<town>`, 1 hand, rank 6: go to the nearest cell 3 or more from the store where the act is allowed, `carts/sledge`; the wood in the store is to hand) when their town has nothing to pull, another town's store can be reached with a cart, and there are 8 wood over what is kept. They never mark a lane and never build a cart unasked. A cart or sledge with `trip` set is not the town's until the trip is over: no task here touches it.
8. **Somebody alone** can do all of it. **Closed:** hauls, cutting and wearing go on by the hour. Nothing breaks and nothing is stolen from a cart.

## Art

**Used:** `drawHandcart` in `src/art-people.ts`, its `load` the share of `room` that is full, `goods` `'logs'` for wood and `'sacks'` for the rest, `look` only when somebody pulls it; then that person is hidden by `person`. `paintRoad` in `src/scene.ts`, kind as for a plain road, `width` 0.5 for worn ways and 0.9 for a lane, on the tile points of the cells in order of nearness. `buildStump` along a lane, `buildStake` at the cells still to cut, `drawPerson` with `act` `'chop'`, `'hammer'` and `'pull'`.
**New, in `carts/art.ts`:** a sledge, empty, half and full, standing and pulled in the three views; it half built; the bigger handcart in two stages, and finished, rough with a lashed wheel and sound; grass worn in two steps: pressed flat from 6 passes, bare earth when it is a way.
Everything is given as a `Stamp` of a `Pic`, for `close` and `middle`. In `wide` the page draws every `way` as a road, so this part adds nothing there.
All of it goes on `sheet.tsx` with a line of coverage.

## Checks (`carts.check.mjs`)

| Check, 100 valleys unless it says | Fails when |
| --- | --- |
| Every tree of a wood cell felled, nothing cut | A cart can go there |
| A lane marked from the store to `thicket`, and from `over` to `crag`, `den` and `meadow`, those on that bank | A cart cannot reach within 3 cells of it when the last cell is cut, or the lane touches water or a shut cell |
| Loads for one walk between two stores with a bridge, one person | Not 2 by hand, 3 with a sack, 4 with a backpack, 5 with a sledge, 8 with a cart, 10 with a rough big one, 14 with a sound one; a backpack's 4 more for any that is pulled |
| Two towns with a bridge and one cart, 12 days, each short of what the other has | Fewer loads arrive than without the cart; or over 30 in 100 of the cart's long walks are empty |
| Two carts and one load of 8 | Both set out |
| Somebody is steered with a cart, then somebody else is steered, in a wood, at dusk, on the raft | The first is caught for over 40 ticks near or an hour far, or a load is lost |
| A cart left at `landing` before a crossing | It is brought home |
| Two people walking one way all day, 3 days; one walk a day, 30 days | It has not worn in; it has |
| The same 10 days near and far | Worn cells differ by more than 1 in 5 |
| Worn ways, 30 days, 40 people | Over 0.3 ms a tick on average near, or a land's `stamp` goes up by more than one a day for them |
| Loads counted, through 200 random orders of hitching, leaving, taking apart | A sum does not meet |

## Must not touch

The foundation, `river/raft` and `river/bridge`, the plans of `work`. No animals that pull, no wheel that breaks, no third kind of cart, no stone roads.

# Carts

**Goods from one town to another are in [trade](trade.md), and that goes first.** What stands here about people who haul between towns by themselves was written before it, and only holds in a world without the part `trade`.

Wave 4. Two hands carry two loads, a sack three, a backpack four. A sledge carries five, a cart eight and a well-made big one fourteen, but only where the ground lets them, and whoever pulls has their hands full and eats more.

**Roads are none of this part.** The player draws them on the plan of a town, and they belong to [homes](homes.md), rule 16. Woods are shut to carts, and felling the trees alone does not open them: a dirt road lets a cart through, and a stone one is the fastest. No road comes by itself, however often somebody walks there.

## What a player can do afterwards

Knock a sledge together out of four loads of timber, anywhere. Build a big cart beside the store, a better one if a builder does it. Draw a road
to the foot of the crag, and take the cart there. See somebody nobody is steering set out with a full cart, and come home with it full of something else.

## Files

Owns `src/game/parts/carts/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `sheet.tsx`) and `scripts/game/carts.check.mjs`.
**Reads:** the world, core, the survey's `ground`, `landing`, `narrows`; `offers.work.lacks` and `spare`, `offers.river.crossings`, `offers.life.eats`, `offers.jobs.makes`. **Offers:** none.
**Slice:** none. All there is to know stands on the things.

## Things

| Kind | Where | What it is |
| --- | --- | --- |
| `carts/cart` | Beside the store | `pull: 1`, `room: 14`, or 10 when it is rough, `n: { grade }`, the maker's town. The `hands/cart` that anybody can build anywhere has 8, and is the floor's |
| `carts/sledge` | Where it was made | `room: 5`, `pull: 1`, `n: {}`, the maker's town |

Hitching, unhitching, filling and emptying are the floor's, and hold for the sledge and this cart as for the other. Whoever pulls carries the `room`, and a backpack's 4 if they have one on. Their arms hold nothing. What they pull makes them hungrier: `toil`, which is `life`'s. A sledge counts like a cart.

## Acts

**To hand** means in the arms, else in heaps, stores and standing carts within 5 cells, by number. Costs are taken when the work is done, one `goods` for each holder; `ready` adds them up first. Making a sledge or a cart is `trade: 'builder'`; taking one apart is nobody's.

| Act | Offered when | `on` | Ticks | Cost | Result |
| --- | --- | --- | --- | --- | --- |
| `carts/sledge` | On a cell open to carts, no thing with `room` within 2 cells; 4 wood to hand, or 1 in the arms. Rank 7 | Own cell | 600, up to 2 people | 4 wood | The sledge |
| `carts/cart` | Within 5 cells of a store of theirs, on a cell open to carts, 1 wood or withies in the arms. Rank 7 | Own cell | 4,800, up to 3 | 24 wood and 2 withies | A `carts/cart` |
| `carts/apart` | Within 2 cells of an empty sledge that nobody pulls. Rank 8 | The sledge | 200 | | `gone`, and a heap of 4 wood |

What is short is named in `whyNot`. Every `done` looks again.
**The grade** of a cart is `offers.jobs.makes(w, who, 'carts/cart')` of whoever finishes it. The entry `carts/sound`, `d` the thing, from `u0` only: a rough cart becomes sound, and `room` is 14.

**The choice.** A sledge costs half a minute and a quarter of the timber and can be made on the spot. A cart costs five to eight times the work and carries two or three times as much for the same pair of hands. Many hands and little time: sledges. Few hands and a long way: the cart. Water, woods without a road, and a hurry: neither, but backpacks.

## Rules

1. **Carts in the hauling.** This part gives `work` tasks of rank 3, one for each cart or sledge that is empty, that nobody pulls, that belongs to the town or to none and stands within 14 cells of its store:
   - Named `haul/<from>/<to>/<good>/<n>/<good>/<n>/<cart>`. The first seven pieces are as `work` writes them, so it counts these loads as on their way. Food and meat go by their own names and are weighed in meals, as there.
   - Steps: go to the cart, `hitch`, go to the store, take the good out, go to the other store, put it, take the good for home, go home, put it, `unhitch`.
   - The two goods and how many are found by the three conditions of rule 7 in [work](work.md), up to what `carries` will say with that cart. Loads already claimed are read off `Plan.slot`, over `peopleOf` the two towns, once for each call.
   - Only when out and back together are 5 loads or more; both stores `reach` each other in mode `cart`; the whole way, `cost / 75` for each walk, ends by 18; and fewer than one in three of the town are out on a `haul/`.
   The river stands in the way of this until there is a bridge. By raft a cart goes only with somebody who is steered.
2. **A cart left with something in it**, over 6 cells from its town's store: task `carts/bring-<cart>`, 1 hand, rank 5: go, `hitch`, go to the store, put each good, `unhitch`. Not within 5 cells of `landing` or `narrows` while no crossing stands, not within 6 cells of a `homes/site`, and not within 8 cells of somebody who is steered: it was put there on purpose.
3. **Nobody drags a cart into a wood.** Near every 20 ticks, and on each `hour` in a far land, the carts and sledges with a `puller` are looked through, not the people: if the puller is unsteered and the `slot` of their plan is not `haul/…` or `carts/…`, they get the same plan with `unhitch` put before it. Whoever has a `trip` is left alone, and so are plans from `lead` as long as every `go` in them can be reached with a cart, and so is whoever is in the ranks of a squad: a squad whose leader pulls a cart goes only where a cart can. What is in the cart stays in it, and rule 2 fetches it.
4. **Unsteered people also** make one sledge (`carts/sledge-<town>`, 1 hand, rank 6: go to the nearest cell 3 or more from the store where the act is allowed, `carts/sledge`; the wood in the store is to hand) when their town has nothing to pull, another town's store can be reached with a cart, and there are 8 wood over what is kept. They never build a cart unasked. A cart or sledge with `trip` set is not the town's until the trip is over: no task here touches it.
5. **Somebody alone** can do all of it. **Closed:** hauls go on by the hour. Nothing breaks and nothing is stolen from a cart.

## Art

**Used:** `drawHandcart` in `src/art-people.ts`, its `load` the share of `room` that is full, `goods` `'logs'` for wood and `'sacks'` for the rest, `look` only when somebody pulls it; then that person is hidden by `person`. `drawPerson` with `act` `'hammer'` and `'pull'`.
**New, in `carts/art.ts`:** a sledge, empty, half and full, standing and pulled in the three views; it half built; the bigger handcart in two stages, and finished, rough with a lashed wheel and sound.
Everything is given as a `Stamp` of a `Pic`, for `close` and `middle`. In `wide` it adds nothing.
All of it goes on `sheet.tsx` with a line of coverage.

## Checks (`carts.check.mjs`)

| Check, 100 valleys unless it says | Fails when |
| --- | --- |
| Loads for one walk between two stores with a bridge, one person | Not 2 by hand, 3 with a sack, 4 with a backpack, 5 with a sledge, 8 with a cart, 10 with a rough big one, 14 with a sound one; a backpack's 4 more for any that is pulled |
| Two towns with a bridge and one cart, 12 days, each short of what the other has | Fewer loads arrive than without the cart; or over 30 in 100 of the cart's long walks are empty |
| Two carts and one load of 8 | Both set out |
| Somebody is steered with a cart, then somebody else is steered, in a wood, at dusk, on the raft | The first is caught for over 40 ticks near or an hour far, or a load is lost |
| A cart left at `landing` before a crossing | It is brought home |
| Loads counted, through 200 random orders of hitching, leaving, taking apart | A sum does not meet |

## Must not touch

The foundation, `river/raft` and `river/bridge`, the plans of `work`. No animals that pull, no wheel that breaks, no third kind of cart, no roads: `homes`.

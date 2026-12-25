# Trade

What is common to all parts, and goes first where the two differ, is in [the beginning](../beginning.md).

Gold, dry country, which towns a road joins, what a city takes, sells and buys, who goes, and the trip. In progress: gold, dry country and the numbers that a player sets are there.

## Files

Owns `src/game/parts/trade/` (`rules.ts`, `slice.ts`, `gold.ts`, `price.ts`, `joined.ts`, `pile.ts`, `words.ts`, `art.ts`, `icons.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`), `scripts/game/trade.check.mjs` and `trading.mjs`, and this file. Moving to a town is in [homes](homes.md), what people do next in [work](work.md), carts and carrying in `hands`.
**Slice:** `{}` at first, and in an old game too: every tax is 0, nobody buys, nobody is picked, no gold has been taken. It stays empty while nobody uses any of it.

## Gold

`gold` is a good; sixteen pieces take the room of one wood. It is no good to keep: `work/keep` for it does nothing. It is broken from low rocks that people walk over. **Where they lie follows from the survey and the two beginnings alone** (`layOf` in `gold.ts`), so nothing is made, no number is used and no cell is shut. Only what was broken off is kept, by cell. The numbers are in `GOLD_ROCKS`: two small rocks of 4 loads, 18 cells or more from both beginnings and 13 from each other, on the home bank, and a large one of 12 in the middle of dry country. A load is 10 pieces and takes 600 ticks with a pickaxe, two people at one at most, and only with room for all of it. Eight days after its last load a rock is whole again. What is built over one covers it; a mark, a heap and a cart do not. It is nobody's trade and teaches nothing.

## Dry country

One round stretch in each valley, 8 cells about a cell on the home bank that can be walked to with dry feet, 26 or more from both beginnings, with open ground round it, and of those the one with the fewest cells of wood, trees and water about it. Cells past the edge of the land count as such, so that a stretch cut off by the edge has no advantage. Nobody finds berries there, seeds do not grow, and work goes at 80 of 100, but not for the hardy at level 5 or more. Resting is no work. It hurts nobody.

## Which towns a road joins

Two towns of one land, each with a name or a sign, a store or a basket and somebody grown, between whom cells of road stand side by side, from within 6 cells of the middle of one to within 6 of the other, on its own bank. `joined.ts` works it out once for each `stamp` of the land and keeps it beside the world; sign, store and people do not change the stamp and are asked for each time. A dirt road and a stone one count alike, and the big roads of older games too, which also run slanting. No cell of water counts. **A bridge belongs to the road** when road cells lie within 2 cells of it on both banks; a trunk, a raft and the shallows do not. A third town on the way is no hindrance.
While a road is drawn, `joins` tells which two towns it would join, or, of those it brings nearer to each other, the two that lack the fewest cells, and how many. Closing is for a pair of towns that are joined: `open` is joined and not closed.

## The city's pile

One thing for each city, `trade/pile`, on the nearest open cell of ground two to ten cells off its store, where a cart gets to if there is one. The part lays it out at the end of the first hour after a road has joined the town (`over` of `Part`: one more piece of work at an hour's end that does not count for the pace of a far land). It costs nothing and shuts no cell. It has the room of a wooden store, half of it for goods and tools and half for gold (`n.halves`, which `fitsIn` and `toolFits` go by). Gold that lies in a store of the town goes over in that hour, as much as finds room. When something stands on its cell, or the town has no store left and lies more than ten cells away, it moves to such a cell again with all that is in it. It stays when the road is gone.
Whoever is played takes out of it and puts into it. Nobody else does.

**Who looks for things with something in them, and leaves the pile out.** Each of these goes by kinds, `life/store`, `hands/heap` and what is pulled, and the pile is none of them, unless it says otherwise. The word in brackets is what else is left out: a cart that is on a trip, by `offers.trade.onTrip`.

| Where | What for |
| --- | --- |
| `core.ts`, `storesOf` and all that goes by it: `stock`, `shelvesOf`, `storeBy` | what a town has, eats, keeps, builds and makes tools from. Stores and baskets only |
| `core.ts`, `tables` | what somebody eats from beside them. Took anything with food in it: the pile is named there now (cart: `not`, from `life` and `traits`) |
| `having.ts`, `lack`; `hands/rules.ts` and `jobs/rules.ts`, `toHand` | what something is made out of (cart) |
| `hands/rules.ts`, the way home with a loaded cart, and what lies about | who brings what in and tidies up (cart) |
| `hands/rules.ts`, offers of whoever is played | the one place where the pile is meant |
| `night/rules.ts`, `burnable` and `mayBurn` | what is burnt (cart) |
| `river/rules.ts`, `lying`; `wolves/rules.ts`, `toHand` | what a raft, a bridge and a post are made of (cart) |
| `work/rules.ts`, carts for iron, iron out of a cart for the forge, a loaded cart to bring in, a cart to mend | (cart) |
| `lead/rules.ts`, what a squad lifts and puts down where its leader does | anything with room: the pile is named there (cart) |
| `homes/place.ts` | what stands in the way of a building: the pile does not, and moves |
| `boar`, `iron/forge.ts`, `homes/move.ts`, `life/larder.ts`, `page/plan.ts` | heaps, or stores by `storesOf` |

## The entries

All of them name a town or a person and may come from anywhere. Nonsense does nothing.

| Entry | With | Does |
| --- | --- | --- |
| `trade/tax` | `{ town, what, n }` | of ten that come in, `n` go to the city, 0 to 10. Over 0 it takes the thing off what is bought |
| `trade/buy` | `{ town, what, n }` | the stores are to have so many, 0 to 200. Nothing while there is a tax on it |
| `trade/who` | `{ town, who, on }` | does the runs or does not, up to three, grown and living there |
| `trade/road` | `{ a, b, open }` | the way between two towns that are joined is open for trade or closed |
| `trade/gold` | `{ town, n }` | so much gold a city goes for by itself, 0 to 400, 40 while nothing is said |

What a thing costs is in `PRICE` in `price.ts`, and nowhere else.

## Checks

`trade.check.mjs`, `homes/move` with them. Each fails when

| Row | Fails when |
| --- | --- |
| One town as before | After twelve days people, goods, things or news are others than before there was this part, and not only because somebody worked on dry ground |
| Rocks and dry country | A valley of 100 has no dry country, no sign fits there, it is 22 cells or less from home, a rock cannot be walked to, or berries are more than 30 cells off |
| Gold from a rock | A load is not 10 pieces and 600 ticks, a pickaxe does not wear, it teaches something, a third can join, it is whole before eight days or not after, a store does not cover it, gold is kept |
| Dry ground | Berries can be picked, a seed grows, work goes at another pace than 80 of 100, or the hardy at level 5 are slowed |
| A town on dry ground | Somebody there goes to pick on dry ground, or nobody picks |
| Ten sent at noon | One is not there by the next evening, is hungry, walks in the dark, takes no meals along, a load is lost, or those who stay have less than two days |
| Moving | Another player moves whom somebody plays, a child is left behind, the last one cannot go or is not told, somebody goes where no dry way leads |
| Which towns a road joins | One cell may be missing or 7 cells to a middle are near enough, a big road of an older game does not count, a town without a store, a sign or anybody grown is joined, what is said of a road that is drawn is off by a cell, or closing does nothing |
| A road over the river | A trunk or the shallows join, a bridge does not, or it does with a road that ends 3 cells from it |
| The city's pile | There is none within the hour, it is not beside the store or not to be got to, gold does not go over or more than half its room does, goods and gold share a half, anything goes out of it in 30 hours in which the town has no food, no wood and a house to build, whoever is played cannot use it, it does not move when it is built over, moves for nothing, loses something or goes with the road |
| Nonsense in an entry | It changes anything, or a number set back leaves something in the slice |

## Open

- Planted on dry ground a seed is used up all the same, and stays small. A tree that was grown there before stays (`n.old`).
- Whoever is moved while their own work has them near the new town already takes no meals along.
- Somebody on the way with a load that is not food puts it into the store they leave when there is room, and takes it along when there is none.
- Whoever leads a group, or is in one, cannot be moved.

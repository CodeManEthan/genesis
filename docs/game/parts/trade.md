# Trade

What is common to all parts, and goes first where the two differ, is in [the beginning](../beginning.md).

Gold, dry country, which towns a road joins, what a city takes, sells and buys, who goes, and the trip. In progress: gold, dry country and the numbers that a player sets are there.

## Files

Owns `src/game/parts/trade/` (`rules.ts`, `slice.ts`, `gold.ts`, `price.ts`, `joined.ts`, `pile.ts`, `tax.ts`, `words.ts`, `art.ts`, `icons.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`), `scripts/game/trade.check.mjs` and `trading.mjs`, and this file. Moving to a town is in [homes](homes.md), what people do next in [work](work.md), carts and carrying in `hands`.
**Slice:** `{}` at first, and in an old game too: every tax is 0, nobody buys, nobody is picked, no gold has been taken. It stays empty while nobody uses any of it.

## Gold

`gold` is a good; sixteen pieces take the room of one wood. It is no good to keep: `work/keep` for it does nothing. It is broken from low rocks that people walk over. **Where they lie follows from the survey and the two beginnings alone** (`layOf` in `gold.ts`), so nothing is made, no number is used and no cell is shut. Only what was broken off is kept, by cell. The numbers are in `GOLD_ROCKS`: two small rocks of 4 loads, 18 cells or more from both beginnings and 13 from each other, on the home bank, and a large one of 12 in the middle of dry country. A load is 10 pieces and takes 600 ticks with a pickaxe, two people at one at most, and only with room for all of it. Eight days after its last load a rock is whole again. What is built over one covers it; a mark, a heap and a cart do not. It is nobody's trade and teaches nothing.

**A joined town goes for gold by itself,** as for iron and in the same place of `work`'s list: by day, once the next morning's food is there, on the store's bank, one of a town at a time, with a pickaxe, and with as many loads as the arms hold and are still wanted. Only while the city's pile has less than its number, 40 while nobody has said another, and never without a road. What somebody has dropped of it is brought in first. It is carried to a store and goes on to the pile at once.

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

## The tax

Of ten pieces that are new in the stores of a town so many go to its city's pile. **What is new** is told by the core: whenever goods or tools have changed hands, by a step of somebody or by the effects of a part, it gives the part one list of who had them and who has them now (`moved` of `Part`), so that no way in is forgotten. For each store or basket in it:

- What came out of a store, a pile or something that is built is not new. While it is in somebody's arms, on a cart or in a heap the slice remembers how much of what lies there is not (`old`), it goes along with the goods, and goes in first when they are put down. Once an hour whoever is gone is forgotten.
- What a trade brought, what a building gave back and what somebody of another town puts in is not new either. Whoever stays in a town counts as of that town.
- All else is: what was gathered, caught, cooked or made, whichever part put it there.
- Tools count when they are of iron and nothing has worn them yet, the first time they lie in a store or a forge (`had` is for them what `old` is for goods).

Each new piece adds the tax to a remainder in tenths, kept by town and thing (`rest`); at ten a piece goes over. **Nothing to eat goes, and nothing is noted,** while the stores would then hold less than two days of meals for all who live there; `little` says so. What finds no room in the pile stays in the store, and is forgotten. No tax is taken while no road that is open joins the town to another. Gold has none: whatever comes into a store of a town with a pile goes on to it.
It is all done with the load that goes in. In a land without a pile the whole of it ends with its first line.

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

**The sums** are kept by `Books` in `trading.mjs`, for every row in which trade does anything, and asked at every hour: every good there is is as many as all parts together made and used up; the effects of this part add nothing to that and take nothing from it, but for the gold it breaks; gold is what was there and what was broken; no iron tool is more than there was; and no pile is too full.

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
| The tax | Of 100 at 2 in loads of any size not exactly 20 go, anything is taxed twice after it was taken out, laid down, carried by somebody else or mixed with new ones, a gift, what a building gives back, a used tool or one of stone is taxed, food goes while there are less than two days of it, more goes than there is room for, gold stays in the store, or a tax is taken with the road closed or gone |
| Two towns that are taxed for four days | At any hour a sum does not hold, or next to nothing goes to the piles |
| Gold is fetched | Anybody goes before a road is there or after it is gone, two of a town go at once, less than the number is there after 60 hours or a load more, somebody goes with the number at 0, or breaks it at night |
| Nonsense in an entry | It changes anything, or a number set back leaves something in the slice |

## Open

- What somebody holds in the hour in which the first pile of a land is laid out counts as new, even if they had just taken it out of a store.

- Planted on dry ground a seed is used up all the same, and stays small. A tree that was grown there before stays (`n.old`).
- Whoever is moved while their own work has them near the new town already takes no meals along.
- Somebody on the way with a load that is not food puts it into the store they leave when there is room, and takes it along when there is none.
- Whoever leads a group, or is in one, cannot be moved.

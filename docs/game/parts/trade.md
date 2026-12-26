# Trade

What is common to all parts, and goes first where the two differ, is in [the beginning](../beginning.md).

Gold, dry country, which towns a road joins, what a city takes, sells and buys, who goes, and the trip.

As it looks on a phone, 390 x 844:

![A gold rock, tapped](../pictures/trade/1-rock.png)
![Dry ground, and what a tap on it says](../pictures/trade/2-dry-ground.png)
![A road that is being drawn, and the two towns it joins](../pictures/trade/3-joins.png)
![The line that two towns are joined](../pictures/trade/4-joined.png)
![The page of a town's trade: the roads, and what the other town sells and wants](../pictures/trade/5-roads.png)
![The same page: what is taxed and what is bought](../pictures/trade/6-sell-and-buy.png)
![The same page: who goes](../pictures/trade/7-who-goes.png)
![A cart on the road between two towns](../pictures/trade/8-on-the-road.png)

## Files

Owns `src/game/parts/trade/` (`rules.ts`, `slice.ts`, `gold.ts`, `price.ts`, `joined.ts`, `pile.ts`, `tax.ts`, `trip.ts`, `words.ts`, `art.ts`, `icons.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`), `scripts/game/trade.check.mjs` and `trading.mjs`, and this file. Moving to a town is in [homes](homes.md), what people do next in [work](work.md), carts and carrying in `hands`.
**Slice:** `{}` at first, and in an old game too, but for `known`: every tax is 0, nobody buys, nobody is picked, no gold has been taken. It stays empty while nobody uses any of it, but for `low`: since when a town has had less food than its number, and `known`: the pairs of towns that are known to be joined. `short` says so after three days, for a town alone too.

## Gold

`gold` is a good; sixteen pieces take the room of one wood. It is no good to keep: `work/keep` for it does nothing. It is broken from low rocks that people walk over. **Where they lie follows from the survey and the two beginnings alone** (`layOf` in `gold.ts`), so nothing is made, no number is used and no cell is shut. Only what was broken off is kept, by cell. The numbers are in `GOLD_ROCKS`: two small rocks of 4 loads, 18 cells or more from both beginnings and 13 from each other, on the home bank, and a large one of 12 in the middle of dry country. A load is 10 pieces and takes 600 ticks with a pickaxe, two people at one at most, and only with room for all of it. Eight days after its last load a rock is whole again. What is built over one covers it; a mark, a heap and a cart do not. It is nobody's trade and teaches nothing.

**A joined town goes for gold by itself,** as for iron and in the same place of `work`'s list: by day, once the next morning's food is there, on the store's bank, one of a town at a time, with a pickaxe, and with as many loads as the arms hold and are still wanted. Only while the city's pile has less than its number, 40 while nobody has said another, and never without a road. What somebody has dropped of it is brought in first. It is carried to a store and goes on to the pile at once.

## Dry country

One round stretch in each valley, 8 cells about a cell on the home bank that can be walked to with dry feet, 26 or more from both beginnings and 16 from the thicket of the boar where there is room for that, with open ground round it, and of those the one with the fewest cells of wood, trees and water about it. Cells past the edge of the land count as such, so that a stretch cut off by the edge has no advantage. Nobody finds berries there, seeds do not grow, and work goes at 80 of 100, but not for the hardy at level 5 or more. Resting is no work. It hurts nobody.

## Which towns a road joins

Two towns of one land, each with a name or a sign, a store or a basket and somebody grown, between whom cells of road stand side by side, from near one to near the other. **Near** is within 6 cells of the middle of a town or of any store or basket it has, on the bank of that one: the middle moves when the first store takes the place of the basket, and a road that was laid to the basket still counts. `joined.ts` works it out once and keeps it beside the world, never in it, until something it goes by may be another: the `stamp` of the land, its signs and stores, the people, the day (somebody may have grown up), or a name or a middle (`moves.towns` of the core). Everybody who has nothing to do asks, so asking costs next to nothing. A dirt road and a stone one count alike, and the big roads of older games too, which also run slanting. No cell of water counts. **A bridge belongs to the road** when road cells lie within 2 cells of it on both banks; a trunk, a raft and the shallows do not. A third town on the way is no hindrance.
While a road is drawn, `joins` tells which two towns it would join, or, of those it brings nearer to each other, the two that lack the fewest cells, and how many. A road that brings none nearer, one beside the road that is half there for example, still says what the town lacks that it begins by. Closing is for a pair of towns that are joined: `open` is joined and not closed.

## The city's pile

One thing for each city, `trade/pile`, on the nearest open cell of ground two to ten cells off its store, where a cart gets to if there is one, and never on a gold rock or right beside one: it would cover it for good. The part lays it out at the end of the first hour after a road has joined the town (`over` of `Part`: one more piece of work at an hour's end that does not count for the pace of a far land). It costs nothing and shuts no cell. It has the room of a wooden store, half of it for goods and tools and half for gold (`n.halves`, which `fitsIn` and `toolFits` go by). Gold that lies in a store of the town goes over in that hour, as much as finds room. When something stands on its cell, or that is a gold rock, or the town has no store left and lies more than ten cells away, it moves to such a cell again with all that is in it. It stays when the road is gone.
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
It is all done with the load that goes in, and costs the same however many carry something: only what is another is written down (`path` of the effect `slice`), and what is empty by then goes at the end of the hour. In a land without a pile the whole of it ends with its first line. Where there is one, most loads need no more than a look (`isPlain`): something was eaten, or was gathered into the arms. What is noted with every load is marked `quiet`, so that nobody works anything out anew for it.

## The trip

`trip.ts`. A trip is kept in the slice (`trips`) under its cart: from where to where, who, what is to be sold and bought, and how far it is: `set` (told to go), `out` (loaded, on the way there), `home`. A city with nobody picked is not looked at, and has no `trips`.

**Whether it is worth it** is asked at the end of an hour (`hourly`), once for each city with somebody to send, from 7 until 10, if they can be back by 17. The first of these that holds for a joined, open city:

- a full load: its pile holds what that city buys and has room for, worth 24 gold or more than the cart holds, and that city could pay half of it. It is full as well when it is all that city still wants, and worth 10 gold or more;
- short: the stores have less than half of what they are to have of something, that city's pile has some, and there is gold for eight or for all that is missing. What the load brings counts as gold.

What others are on the way with counts as sold, bought and paid, also when two cities are asked in the same hour. What comes of it is worked out by the same function as the deal itself (`deal`), room for gold in the other pile included. Of several the one where most changes hands, then the nearest. Who goes is grown, lives there, is not down, not hungry for two days, not played, not in a group, not in bed and not moving; work of their own is put aside, what is in their arms is brought home first. The cart is the town's, empty and free on the store's bank.

**What they do** is `next`, asked after `homes` in `NEXT`: whoever is on no trip is done with one look at the slice. The steps are acts of this part, each done at once and whole or not at all: `load` (what lies there now; no longer worth it: the trip is off), `deal` (200 ticks at the other pile: sold first, the dearest first; then bought, first what is furthest under its number), `unload` (what was bought into the stores, all else and the gold to the pile, what has no room there into the stores). One line of news at home. The deal goes by what lies there at that moment, but for what somebody set out for earlier (`since`): that is left to them, for as long as they are on their way.

| Between | What becomes of it |
| --- | --- |
| Whoever pulls is hurt, dies, is played, if only for a moment (`played` of `Part`), goes with a group or is moved to another town | The cart stands there with all that is in it. From 7 to 11 of the next mornings whoever is picked fetches it; what was bought goes to the stores, all else to the pile |
| No way for a cart to the other city, or nobody or no store there | They come home with everything |
| No way for a cart home either | They leave the cart, and it is fetched when there is a way |
| It would be dark | They stay at the nearer of the two towns, eat and sleep there (`stay`), and go on in the morning |
| Whoever is played empties the cart | The trip is over, and it is a cart like any other |
| Any of this in a night they spend in the other town | They belong at home again. Whoever is a guest there and on no trip that rests there is sent home at the next hour, in an older game too |
| The road is closed or taken up before anything is loaded | They do not go |

In the hour after two towns were joined there is one line of news, "Alderford and Farley are joined. They can trade now." A tap on it opens the page of the trade. Each pair is told of once (`known`), a town that is joined to several at once in one line. Towns that were joined in a game from before there was trade are filled in when it is opened (`upgrade`), and nothing is said of them.

A road that is taken up or closed changes nothing for whoever is loaded and under way: a cart goes over open ground too, and the deal is still made.

Far from anybody who looks people live by the hour, and know the time no better: there somebody may come home an hour after dark where near they would have stayed. What is sold, bought and paid is the same.

**What the card says** above a town's trade is the first of these that fits (`says`):

| Line | When |
| --- | --- |
| A cart stands on the road | One of its carts was left and nobody has set out for it |
| Nobody to send | Nobody is picked who is on their feet, not played, in no group and not hungry for two days |
| No cart free | No empty cart of the town on the store's bank |
| Nothing is for sale | The pile has nothing that a city with an open road buys, and nothing that one buys is taxed |
| Farley has no gold | It could not pay half of any load; or this town itself has none for what it would buy |
| Farley has no room | Its stores do not take a full load of what is for sale here |
| Farley has enough | It has all it is to have of it |
| Waiting for a full load | None of the above, and nobody goes yet |
| On the way to Farley | Somebody has set out. This one goes before "Nobody to send" and all that follow it |

`little`, "Little is left for the town", and `short`, "Food is short here", are lines of their own.

## Gifts

Whoever is played puts what they carry or pull into the stores and the pile of any town, with a road or without; a tool too, but takes none out of another town's. A group puts into another town's store, or a pile, what its leader puts there, and goes on with it alone; it takes out of its own pile when the leader has. A gift is not taxed and not paid for.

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
| Which towns a road joins | One cell may be missing or 7 cells to a middle are near enough, two towns come apart when a store takes the place of a basket as the middle, or the words for a road that is drawn then go by another middle, a big road of an older game does not count, a town without a store, a sign or anybody grown is joined, what is said of a road that is drawn is off by a cell, nothing is said of one that brings no two towns nearer, or closing does nothing |
| Joined towns are told of | It is said before a road is there, not within the hour, twice of the same two, not of a third town, or of towns that were joined in a game from before |
| A road over the river | A trunk or the shallows join, a bridge does not, or it does with a road that ends 3 cells from it |
| The city's pile | There is none within the hour, it is not beside the store or not to be got to, gold does not go over or more than half its room does, goods and gold share a half, anything goes out of it in 30 hours in which the town has no food, no wood and a house to build, whoever is played cannot use it, it does not move when it is built over, moves for nothing, loses something or goes with the road |
| The tax | Of 100 at 2 in loads of any size not exactly 20 go, anything is taxed twice after it was taken out, laid down, carried by somebody else or mixed with new ones, a gift, what a building gives back, a used tool or one of stone is taxed, food goes while there are less than two days of it, more goes than there is room for, gold stays in the store, or a tax is taken with the road closed or gone |
| Two towns that are taxed for four days | At any hour a sum does not hold, or next to nothing goes to the piles |
| Gold is fetched | Anybody goes before a road is there or after it is gone, two of a town go at once, less than the number is there after 60 hours or a load more, somebody goes with the number at 0, or breaks it at night |
| A trip | Near or far, one load of peat does not bring just the axes it pays for, a piece or a coin is off, somebody goes and nobody was picked, it begins before 7 or ends after 17, or there is not one line of news |
| Who goes and when | One of 40 things changed at a time gives another answer or another load: worth 22 or 24, room, gold for half, short, hungry, down, in bed, no cart, a cart in use or over the river, closed, what others are on the way with, the hour; or anybody touches a cart that stands on the road in 40 hours in which the town lacks what is in it; or it is not fetched |
| The line of a town with two others | It says that one of them has no room or has enough while a load for the other can still grow, or names the one that is further from a trade |
| A gift | It cannot be given, is taxed or paid for, a tool can be taken from another town, or a group of five does not carry on with it |
| A trip and what comes between | Night, a city without people or a store, no way for the cart to there or back, near and far: something is lost, is not brought home, or they do not stay at the nearer town |
| Two hundred trips broken off | At any hour a sum does not hold; three mornings later the trip is not over or something is left in the cart. Broken off by a wound, a death, being played, being sent elsewhere, a road taken up, a road closed, hours away, the game saved and opened, the cart emptied, nobody picked any more, being played for a moment, or being moved; by day and in the night away; with iron axes, each followed by itself |
| A night away | Played, played for a moment, sent off with a group or with the cart emptied in the night, near and far, and so in a game that was written down like that: they still live in the other town, or the cart is not home after two days |
| Played for a moment, or moved | The cart does not stand on the road until the next morning, with all that is in it, or whoever was moved does not walk to their new town |
| Two carts for the same | Whoever set out later gets it, or nobody does when the first never comes, or two cities send for it in the same hour |
| Who lives an hour first | Anybody does for a tax on tools or wood, or fishers do not for a tax on fish |
| Fishers who come last, twenty days, twelve valleys near and far | Trips, pieces and gold more than a fifth apart |
| A closed road | Somebody loads and goes over a road that was closed or taken up before, or a loaded cart does not finish |
| The pile and gold rocks | It is laid out on a rock or beside it, or one that lies on a rock stays there |
| What a load costs | More is written down for a load of a town that does not trade when 300 people of others carry something |
| Food is short | It is said before three days under the number or not after them, or still when there is enough |
| Nonsense in an entry | It changes anything, or a number set back leaves something in the slice |

## Open

- **All that is wanted is a full load** when it is worth 10 gold: one tool of any kind. Without it a city that has half of its number or more, and lacks less than 24 gold's worth, would never be sent the last axe of three.
- A town whose stores have no room for a full load only gets the small ones that go when it is short.
- **Who lives an hour first.** Far from anybody who looks one after the other lives a whole hour, in the order of their numbers, and a town wants so much to eat and no more, whatever it is. So fishers who came last found it all filled up with berries and hardly fished, and their city had nothing to sell. Now those whose profession, set by the player, brings in food their town taxes, or what comes with it, come before the others (`first` of `Part`): farmers for berries, fishers for fish and oil, hunters for hide and cooked meat. Wood, tools, stone, iron and peat give nobody that place: there is no such end to what a town wants of them, and a blacksmith who came first did the cooking hour after hour and forged nothing. Where every tax is 0, and near, everybody comes in the same order as before; so without a tax fishers who come last still hardly fish.
- Somebody who brings in what is taxed without having been given a profession has no such place.
- Stores fill with hides and oil until no food fits any more, with a tax or without: nothing uses them up as fast as they come in. It was so before there was trade.
- When a store fills while the cart is out, a part of the load finds no room at home: 2 trips of some 1,600.
- A city whose town has nearly all it wants waits for a full load, and that can take weeks: more than ten days in two or three of 24 valleys, with 24 fish or more of 30 in the stores all the while where it was looked into.
- "Nothing is for sale" is said when the pile holds nothing that a city with an open road buys and nothing it buys is taxed: also when every road is closed, and also while another city has something this one would buy. With a tax on what one of them buys it is one of the next lines, however empty the pile.
- Two lines are not in the plan this part was made from: "Farley has no room", when its stores do not take a full load of what is for sale here, and "Farley has enough", when they have all they are to have of it. They come after "Farley has no gold" and before "Waiting for a full load", which is left for a load that can still grow. With several towns it is "Waiting" as long as that is so for one of them, else the one with the most room is named.
- "On the way to" names the town they are walking to: their own on the way home.
- A road counts for a town when it comes near any of its stores or baskets, and not only its middle. Before, the first real store moved the middle and two towns came apart without a word.
- Dry country keeps 16 cells from the thicket of the boar where there is room, since his bushes bear and a fence there takes as long as it always has. The number was chosen here.
- A small gold rock lies on one of the cells that are at most some 6 cells farther from home than the nearest one that will do, so that nobody has to walk across the valley for it. That number was chosen here too.
- What somebody has on their belt when they die is gone, tools of iron included, as before there was trade.
- While somebody is on a trip the card says so, and none of "Nobody to send", "No cart free", "Nothing is for sale" and those after it: the one who goes, the cart and what was for sale are on the road. In the order of the lines it comes last.
- `short` counts from the hour food was first under its number to now; one hour with enough begins it anew.
- A road that is closed while a cart is under way is not told to whoever pulls it.
- What somebody holds in the hour in which the first pile of a land is laid out counts as new, even if they had just taken it out of a store.

- Planted on dry ground a seed is used up all the same, and stays small. A tree that was grown there before stays (`n.old`).
- Whoever is moved while their own work has them near the new town already takes no meals along.
- Somebody on the way with a load that is not food puts it into the store they leave when there is room, and takes it along when there is none.
- Who cannot be moved: children, whoever is down, on a trip, played by somebody else, or leads a group or is in one; and nobody to where no dry way leads.

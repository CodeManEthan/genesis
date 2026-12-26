# The beginning

Two people, a short walk apart, with the little obstacle between them and nothing made. The first of everything is made by hand. This page holds what is common to all parts; where an older page says something else, this one goes first.

## The first day

Berries, sticks off a bush, a stone from the ground. The two are brought together. Sticks make a fire, a little shelter and a basket. A stick and a stone make an axe. Then come trees, and the first house.

## Room

`SIZE` in `types.ts` is the room one piece of a good takes, against a piece of wood; `ROOM` is what there is room for. Only halves and quarters, so sums are exact.

| Good | Room | | Place | Room |
| --- | --- | --- | --- | --- |
| wood, food, hide, raw meat, cooked meat, peat, oil | 1 | | child | 1 |
| sticks (`withies`) | 1/4 | | hands | 2 |
| stone | 1/2 | | sack, hands and all | 5 |
| water, iron | 2 | | backpack, hands and all | 8 |
| tree seed (sixteen fit in a pocket and take no room on a person) | 1/16 | | cart, rough or sound | 16 or 24 |
| a tool in a store | 1/2 | | basket, wooden store | 10 or 80 |

**A cart is worth its sixteen wood.** Sixteen wood are eight walks by hand. A cart then brings 24 at once: twelve walks by hand, five with a sack, three with a backpack. The second load has paid for it. A backpack costs two hides and holds a third of a cart, so both stay useful: one goes where wheels cannot.

**A basket holds ten meals.** A piece of berries is two portions, and a meal is two. Of cooked meat, three portions a piece, it is up to fifteen.

`loads(g)` counts pieces and only says whether there is anything. `fills(g)` is the room they take. `bears` is the room somebody has, `holdsYet(w, p, good)` how many pieces of it still fit on them, `fitsIn(thing, good)` how many still go into a store, a cart or a barrel, `filled(thing)` how full it is with the tools in it.

## The camp

- The two belong to one town in the code from the first tick. Its name is `''`: a camp. Its `store` is `NO_STORE` (no thing has that number) and `heartOf(w, town)` is its middle: the store, or `Town.at`. They act as one only from the moment they have met (`offers.life.met`); then `Town.at` is where they met.
- A basket is a `life/store` with `n.basket = 1` and `room` 10. A wooden store is a `life/store` with `room` 80. The first basket becomes `Town.store`; a wooden store takes that place when it stands. Baskets stay until somebody steered takes them away.
- All of a camp's stores are one: `storesOf(w, town)`, `stock(w, town)` for what is in all of them, `roomFor(w, town, good)`, and `storeBy(w, town, cell, good, 'has' | 'room')` for the nearest one that has it or has room. No rule asks `w.things[town.store].holds` for what a town has.
- By themselves people put in what they do not need today, and take out only what they need right then. When nothing more goes in, nobody gathers beyond their own need, and nothing is laid on the ground for want of room.
- Without a basket each keeps what is in the hands. Somebody whose hands are full gathers nothing.

## What stands somewhere

Whatever stands somewhere is marked by somebody steered: picked on the Make page, then a tap on the ground. The mark is a `homes/site` with `n.what`. It costs nothing to mark. Anybody of the camp who is near and free brings what it takes and builds; builders come first, are quicker, and build better. Nobody marks anything unsteered. Many at once, and all that is drawn over the ground, are laid out on the plan of a town while the world stands ([homes](parts/homes.md), rule 15).

`src/game/building.ts` holds one table: what it takes, how long a piece takes, and what stands there in the end.

| `n.what` | Takes | Becomes |
| --- | --- | --- |
| shelter | 8 sticks | `homes/shelter`, room for two to sleep as by a burning fire; no bed |
| basket | 6 sticks | `life/store`, `n.basket` 1 |
| store | 10 wood | `life/store` |
| barrel | 4 wood | `homes/barrel` |
| sign | 2 wood | `homes/sign` |
| house | 12 wood | `homes/house` |
| cart | 16 wood | `hands/cart` |
| fire, on the plan only | 4 sticks | `hands/fire` |
| road, on the plan only | nothing but work | `homes/road`, dirt |
| stone, a road drawn over a dirt one | 1 stone for each cell | `homes/road`, `n.stone` 1 |
| fence, on the plan only | 2 sticks for each cell | `homes/fence` |

Whatever is taken away, by hand or by those who were told to, gives back half of what was built in, rounded down, and what it held lies there.

A house is 9,600 ticks of work for one rested pair of hands, a wooden store and a cart much less.

A fire is made at once by whoever steers, from what is in the hands, or built from a mark on the plan. Lamp posts, the well, the fences against the boar and round a second town, and the ways over the river keep their own acts, each only ever begun by somebody steered.

## Sticks, stones, axes, trees

- **Sticks** come off any bush, that is any cell of wood ground: `hands/break`, bare hands, 4 sticks in 160 ticks. **A stone** lies on `stonesOf(w, land)`, cells worked out from the survey alone, some of them close to where each of the two begins; `hands/stone`, 60 ticks, and there is always another.
- **An axe** (`hands/axe`) , a **spear** (`hands/spear`), a **pickaxe** (`hands/pickaxe`) and a **hammer** (`hands/mallet`) take a stick and a stone each, with bare hands, in 160 ticks. No tree is felled without an axe and no iron broken without a pickaxe. A hammer only makes building quicker.
- **Wear.** `Person.kit` holds what is left of each tool; one that is missing there is of stone and new. `LEVELS` in `hands` is one table: stone axe 10 trees, stone spear 5 hunts, stone pickaxe 8 loads of iron, stone hammer 24 pieces, and six rows for iron, one for each level of a blacksmith from 5 to 10. A fishing pole is only of iron; without one everybody fishes with a line. `wears(w, p, tool)` gives the effects of one use, and the tool is gone after the last.
- **With them** besides the load: one thing in the hand, axe, spear, bow, pickaxe, hammer and fishing pole at the belt, one thing on the back. A tool at the belt is enough for its work. Full hands can use none.
- **Trees again.** A felled tree gives a seed. Planted on open ground it is a `hands/sapling`, and after twelve days a tree that can be cut like any other.
- **By themselves** people make the axe, the spear or the pickaxe they need when they have none and no store has one. Nobody makes a hammer by themselves but whoever is becoming a blacksmith. Whoever passes a store with a better tool than theirs, on the way to the work it is for, leaves the old one there and takes it.
- **Iron** comes from rocks and goes to a forge, where only a blacksmith makes tools of it: [iron](parts/iron.md).

## Fire, food, water

- A fire takes four sticks or one wood, to light it or to feed it.
- Raw meat (`meat`) feeds nobody. At a burning fire one press makes all of it in the hands cooked (`roast`).
- People use and feed a fire of the player's that they can get to. Without one they light their own for the night, `n.night = 1`, and it is gone in the morning. A fire of the player's stays when it is out, can be lit again, and can be taken away: two sticks come back.
- Without a barrel everybody drinks at the river once a day.

## The town sign

Until a sign stands there is only the camp, and it lacks nothing. A sign by a camp without a name names it. A sign further than 22 cells from every camp and town begins another town there. Whatever is built nearer to one of them than to any other belongs to it. Somebody steered who stands by the sign of another town can live there from then on (`homes/live`), and a squad with its leader.

## Between towns

Nobody carries goods to another town by themselves, and no part has them do so. A road of cells side by side from one middle to the other joins two towns with a name or a sign, a store and somebody grown. Joined towns trade by [trade](parts/trade.md): only what lies in the city's pile is sold, for gold, by a cart and somebody who was picked. `storesOf` and `stock` never count the pile. Whoever is played, and a squad with its leader, can carry anything to any town. Somebody moves to another town when they are told to on their card, and never by themselves.

## While the game is closed

Near home people look after themselves and nothing threatens them; nobody dies there. An area can be threatening: `threatens(w, land, cell)` in `src/game/closed.ts` is the one place that says so. The far bank is, while wolves roam there. Whoever is left in one without a burning fire, a roof or food can be hurt and die, closed as well as open. In some valleys the second one begins on the far bank: there the ground within 12 cells of that place is quiet, open and closed. The first time anybody enters one, the game says so once.

## Open

Small rules that were taken because something had to be, and may change, are listed at the end of [what was tried](tried.md) under "The beginning".

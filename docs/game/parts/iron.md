# Iron

What is common to all parts, and goes first where the two differ, is in [the beginning](../beginning.md).

Rocks with iron in them, a forge, the tools that are made at it, and how many of each tool a town keeps. Tools and how they wear are in `hands`, the skill and the profession in [jobs](jobs.md), what is built in [homes](homes.md), and who does what next in [work](work.md).

## What a player can do afterwards

Make a pickaxe from a stick and a stone, walk to a gray rock with rust in it, and carry one piece of iron home, or bring a cart and take all eight. Set somebody to become a blacksmith and find stone tools in the store that they made. Say where a forge stands, and see an iron axe come out of it that
cuts forty trees where the stone one cut ten. Say how many of each tool lie ready, and see a builder put the old axe down and take the new one.

## Files

Owns `src/game/parts/iron/` (`rules.ts`, `rocks.ts`, `forge.ts`, `words.ts`, `art.ts`, `icons.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`), `scripts/game/iron.check.mjs`, `scripts/game/smith.check.mjs`, `scripts/game/first-iron.mjs` and `scripts/game/iron-by-hand.mjs`.
**Reads:** the world, core, the survey, `offers.hands` (`LEVELS`, `wears`, `has`), `offers.homes.downOf`, `offers.jobs`, `offers.life`, `offers.boar.minds`. **Offers:** `rocks`, `places`, `breaks`, `pace` and `room` for whoever goes for iron; `forgesOf`, `MAKES`, `makes`, `worksAt`, `short`, `ironFor`, `woodFor`, `idle` and `linesOf` for whoever plans a blacksmith's day.
**Slice:** `{ laid, keep }`: the lands whose rocks are laid out, and the numbers for tools that the player has set. Missing, it reads as empty.

## Things, acts and the entry

| Kind | What it is |
| --- | --- |
| `iron/rock` | A rock. `n.left` loads are in it; when none are, `n.back` is the tick it comes back, and it is open ground and not drawn |
| `homes/forge` | Belongs to `homes`. `holds` iron and wood, `tools` that lie in it |

| Act | Needs | Gives |
| --- | --- | --- |
| `iron/break` | A pickaxe in the hand or on the belt, room for a piece in the arms or on the cart that is pulled, fewer than two at it. 600 ticks | One iron, one use of the pickaxe |
| `iron/axe`, `iron/pickaxe`, `iron/mallet`, `iron/spear`, `iron/rod` | A blacksmith by profession at level 5 or more, a forge with what it costs in it, nobody else at it. 2,400 ticks | The tool, on the belt |

`iron/keep` `{ town, what, n }`, `n` from 0 to 20: so many of that tool the town keeps. Sent by whoever plays, and never by the game itself.

## Rules

1. **Where the rocks are.** `ROCKS` in `rocks.ts` is the one table: three in a land, 8 loads in each, 600 ticks a load, two people at one, 8 days until one is back; none within 14 cells of where either of the first two begins, 13 cells between them, none within 2 cells of anything that stands or is marked, none on the boar's
   ground. A rock has open ground all round, so it never closes a way. Two are on the bank people begin on, the third over the river where there is room. Where no cell will do, it is the farthest from home that can be reached.
   They are laid on the first tick or hour that is lived in a land, a new one or an old one. The survey has nothing of them.
2. **Gone and back.** The rock is drawn in four steps. After the last load it is open ground. On its day it is whole again on its own cell, or on the nearest free one if something was built there or somebody stands on it.
3. **Heavy.** Iron takes the room of two wood: one piece in the hands, two in a sack, four in a backpack, 8 or 12 in a cart. One good, for what comes out of the rock and for what goes into the forge.
4. **Nobody's trade.** Anybody grown with a pickaxe breaks iron, and it teaches nothing.
5. **The forge** is built from 12 stone, 400 ticks a piece, on one cell. There is room for 12 wood in it: up to 5 iron and up to 8 wood, so that neither ever takes the room the other needs for a tool. Anybody puts in and takes out.
6. **What a tool costs**, `MAKES` in `forge.ts`: axe, pickaxe and hammer 2 iron and 2 wood, spear and fishing pole 1 iron and 2 wood. It is taken out of the forge when the tool is finished, and stands on the button before.
7. **Only a blacksmith**, and one at a time. Anybody else sees the button gray and reads why. With a tool of its kind at hand the better one stays on the belt, and the other lies in the forge until somebody takes it. When two begin at the same moment, whoever is played stays, else the first.
8. **How good.** `level` is 1 for stone and 2 to 7 for iron from a blacksmith at level 5 to 10. The table `LEVELS` in `hands` says how often each is used and how quick it is.
9. **How many a town keeps.** While the player has set nothing: with somebody set to become a blacksmith 2 of each stone tool, or 1 in a camp with baskets alone; with a blacksmith and a forge 1 of each of iron, and stone ones do not count; with neither, 0. A number the player set stays. From the day a blacksmith has a forge it means iron.
   Only what lies in stores counts. The kind furthest under its number comes first, then the order axe, pickaxe, hammer, spear, fishing pole.
10. **What people do by themselves** is in [work](work.md): who goes for iron, what a blacksmith does all day, and who takes the better tool.
11. **While the game is closed** all of it goes on by the hour.

## How it shows

A rock is gray with rust in it, and unlike any other. On its card: how much is left, and what it takes. The forge is a stone hearth with an anvil; iron and wood that lie in it are seen, and it glows while somebody works at it. "Tools" is on the card of a town, below what it keeps: a line for each, "Axes: 1 of 2", with one less and one more, and below them why nothing is being made when something is missing. The card of a forge says what each tool takes. By night a forge that is worked at lights what is before it, for the eye only: it keeps nobody safe.

## Checks

`iron.check.mjs`: where the rocks stand in 100 valleys, a load, a whole rock into a cart, two at one, gone and back, built where it stood, six iron by hand and with a cart, over the river only when sent, and what thirty people get out of all three in thirty days.
`smith.check.mjs`: every tool at every level, one at a forge at a time, what a forge holds, learning near and far, eight tools in a day, twice the speed, one of each, no iron for ten days, every reason on the card, the numbers, the better tool, a store that is nearly full, two forges, the only forge over the river, an old town, and from nothing to the first axe of iron.
`iron-by-hand.mjs` plays it on the page by touch and by keys.

## As it was built

- The nearest rock is 14 to 19 cells from home in 100 valleys, 16 in the middle. Six iron by hand take a third of a day. A town of thirty gets 64 iron out of all the rocks it can reach in thirty days, which is 32 axes: worth the walk, and never without end.
- Alone, by rule, from nothing to the first axe of iron: day 5 or 6 in 30 valleys, about half an hour awake.
- Set to it on the first day, somebody is at level 5 on day 4 in a camp of four. Eight stone tools do it, two a day at most.

## Open

- A blacksmith at level 5 or more without a forge makes no more tools of stone. They do what is needed until there is one.
- Large places to dig, and mines, are for later. Nothing of them is there.

## Must not touch

The survey, other parts' things but the forge's tools and what it holds.

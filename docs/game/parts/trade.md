# Trade

What is common to all parts, and goes first where the two differ, is in [the beginning](../beginning.md).

Gold, dry country, which towns a road joins, what a city takes, sells and buys, who goes, and the trip. In progress: gold, dry country and the numbers that a player sets are there.

## Files

Owns `src/game/parts/trade/` (`rules.ts`, `slice.ts`, `gold.ts`, `price.ts`, `words.ts`, `art.ts`, `icons.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`), `scripts/game/trade.check.mjs`, and this file. Moving to a town is in [homes](homes.md), what people do next in [work](work.md), carts and carrying in `hands`.
**Slice:** `{}` at first, and in an old game too: every tax is 0, nobody buys, nobody is picked, no gold has been taken. It stays empty while nobody uses any of it.

## Gold

`gold` is a good; sixteen pieces take the room of one wood. It is no good to keep: `work/keep` for it does nothing. It is broken from low rocks that people walk over. **Where they lie follows from the survey and the two beginnings alone** (`layOf` in `gold.ts`), so nothing is made, no number is used and no cell is shut. Only what was broken off is kept, by cell. The numbers are in `GOLD_ROCKS`: two small rocks of 4 loads, 18 cells or more from both beginnings and 13 from each other, on the home bank, and a large one of 12 in the middle of dry country. A load is 10 pieces and takes 600 ticks with a pickaxe, two people at one at most, and only with room for all of it. Eight days after its last load a rock is whole again. What is built over one covers it; a mark, a heap and a cart do not. It is nobody's trade and teaches nothing.

## Dry country

One round stretch in each valley, 8 cells about a cell on the home bank that can be walked to with dry feet, 26 or more from both beginnings, with open ground round it, and of those the one with the fewest cells of wood, trees and water about it. Cells past the edge of the land count as such, or it would always lie in a corner. Nobody finds berries there, seeds do not grow, and work goes at 80 of 100, but not for the hardy at level 5 or more. Resting is no work. It hurts nobody.

## The entries

All of them name a town or a person and may come from anywhere. Nonsense does nothing.

| Entry | With | Does |
| --- | --- | --- |
| `trade/tax` | `{ town, what, n }` | of ten that come in, `n` go to the city, 0 to 10. Over 0 it takes the thing off what is bought |
| `trade/buy` | `{ town, what, n }` | the stores are to have so many, 0 to 200. Nothing while there is a tax on it |
| `trade/who` | `{ town, who, on }` | does the runs or does not, up to three, grown and living there |
| `trade/road` | `{ a, b, open }` | the way between two towns is open for trade or closed |
| `trade/gold` | `{ town, n }` | so much gold a city goes for by itself, 0 to 400, 40 while nothing is said |

What a thing costs is in `PRICE` in `price.ts`, and nowhere else.

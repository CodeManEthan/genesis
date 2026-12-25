# Trade

What is common to all parts, and goes first where the two differ, is in [the beginning](../beginning.md).

Gold, dry country, which towns a road joins, what a city takes, sells and buys, who goes, and the trip. In progress: gold, dry country and the numbers that a player sets are there.

## Files

Owns `src/game/parts/trade/` (`rules.ts`, `slice.ts`, `gold.ts`, `price.ts`, `words.ts`, `art.ts`, `icons.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`), `scripts/game/trade.check.mjs`, and this file. Moving to a town is in [homes](homes.md), what people do next in [work](work.md), carts and carrying in `hands`.
**Slice:** `{}` at first, and in an old game too: every tax is 0, nobody buys, nobody is picked, no gold has been taken. It stays empty while nobody uses any of it.

## Gold

`gold` is a good; sixteen pieces take the room of one wood. It is no good to keep: `work/keep` for it does nothing. It is broken from low rocks that people walk over. **Where they lie follows from the survey and the two beginnings alone** (`layOf` in `gold.ts`), so nothing is made, no number is used and no cell is shut. Only what was broken off is kept, by cell. The numbers are in `GOLD_ROCKS`: two small rocks of 4 loads, 18 cells or more from both beginnings and 13 from each other, on the home bank, and a large one of 12 in the middle of dry country. A load is 10 pieces and takes 600 ticks with a pickaxe, two people at one at most, and only with room for all of it. Eight days after its last load a rock is whole again. What is built over one covers it; a mark, a heap and a cart do not. It is nobody's trade and teaches nothing.

## Dry country

One round stretch in each valley, 8 cells about a cell on the home bank that can be walked to with dry feet, 26 or more from both beginnings, with open ground round it, and of those the one with the fewest cells of wood, trees and water about it. Cells past the edge of the land count as such, so that a stretch cut off by the edge has no advantage. Nobody finds berries there, seeds do not grow, and work goes at 80 of 100, but not for the hardy at level 5 or more. Resting is no work. It hurts nobody.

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
| Nonsense in an entry | It changes anything, or a number set back leaves something in the slice |

## Open

- Planted on dry ground a seed is used up all the same, and stays small. A tree that was grown there before stays (`n.old`).
- Whoever is moved while their own work has them near the new town already takes no meals along.
- Somebody on the way with a load that is not food puts it into the store they leave when there is room, and takes it along when there is none.
- Whoever leads a group, or is in one, cannot be moved.

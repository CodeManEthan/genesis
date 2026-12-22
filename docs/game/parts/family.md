# Family

Wave 5. Children, growing old, and people who come and want to stay. A town goes on when the ones who began it are gone.

## What a player can do afterwards

See two people sit down together, and later a small one by the fire. Send that child along with the mason. Find somebody waiting at the edge of the grass with a
bundle, and say yes or no. See an old friend's hair go white, and have them show somebody what they know before it is too late.

## Files

Owns `src/game/parts/family/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/family.check.mjs`.
**Reads:** the world, core, `founderNames` from `src/names.ts`, `offers.homes.beds` and `bedless`, `offers.life.eats`, `offers.trades.skill`, `offers.boar.minds`. **Offers:** none. `trades` reads `Plan.job` `family/with/<person>`, and `work` leaves such plans alone.
**Slice:** `{ pairs: [PersonId, PersonId][]; last: Record<string, number>; of: Record<PersonId, [PersonId, PersonId]>; with: Record<PersonId, PersonId>; frail: Record<PersonId, number>; told: Record<PersonId, 1>; dead: number }`. In order: who is a pair; the day a pair (`p1+p4`, lower first) last had a child, or became one; parents; whom a child goes along with; open dawns since somebody was seen to be frail; who was told of as grown; how many of `World.dead` were looked at. Begins with everything empty and `dead` as long as the list is. An older world gets the same.

## A life

| Age, in years of 48 days | What |
| --- | --- |
| 0 to 2 | Small. Stays by the house. Works at nothing |
| 2 to 5 | Goes along with somebody by day and carries one small load home |
| 5 | Grown. Can be controlled, and does everything |
| 24 | Slower at work: `helps` gives 85 for every kind of act. Walks as before |
| 26 to 36 | Dies of age. The day is `26 * 48 + pickOf(seed, 'family', <person>, 0, 481)` days after birth |

## Things and acts

| Kind | Where | What it is |
| --- | --- | --- |
| `family/newcomer` | Rule 6 | Somebody sitting with a bundle by a small fire, `light: { r: 3, to: -1 }`. `n: { look, born, name, trade, points }`. Not a person yet |
| `family/cairn` | Rule 5 | A few stones. `n: { name }`. Nobody is stopped by it |

| Act or entry | Offered | `on` | Ticks | Result |
| --- | --- | --- | --- | --- |
| `family/pair` | A grown person of the same town within 2 cells, neither in a pair, not kin | The cell stood on, own, `data` the other's number | 100 | They are a pair |
| `family/welcome` | Within 3 cells of a newcomer | The newcomer | 40 | `join` to the town of whoever asked, `gone`, then `ask` `trades/knows` with `who` the new number, their trade and points; `deed` 1 for whoever asked; news of weight 2 |
| `family/turn-away` | The same | The newcomer | 40 | `gone`. Nothing bad comes of it |
| `family/gather` | Nobody. Only in a child's plan | A cell, own | 400 | 1 food in the arms if the cell is `w`, else 1 wood |
| `family/with` `{ child, who }`, an entry | From the child's card | | At once | The child goes along with that person from the next hour |

Ranks: `welcome` 2, `turn-away` 3, `pair` 8. The offer to welcome says how many beds are free. With none it still stands, and says that somebody will sleep by the fire.
`join` stands first in its list, so the new person is `` `p${w.next}` ``. An entry about somebody who is grown, gone or of another town gives [].

## Rules

1. **Pairs.** At `dawn`, open only, for each town: if `bedless` is 0, the two lowest-numbered grown people under 24 who are in no pair, are not kin (parent and child, or a parent in common) and are not being controlled become one, when `pickOf(seed, 'family', <town>, day, 4)` is 0. Any two people can be a pair. News of weight 1. Whoever is being controlled is never paired by themselves; `family/pair` is there for that. When one dies or leaves the pair ends, and the other may find somebody else.
2. **A child.** At `dawn`, open only, for each pair of one town, both under 24, neither down: a free bed (`beds` more than the people of the town), 3 food in the store for each person and the child, `last` at least 24 days ago, and `pickOf(seed, 'family', <pair>, day, 6)` is 0. Then `join` at the town's `at`: `born` today, the look of one parent by `roll`, the first name of one word from `founderNames(roll(seed, 'family', <pair>, day), 8)` that nobody living there has. One child a town each dawn. The `join`s stand first in the list of a dawn, town by town, so their numbers are known for `of`. News of weight 2. No other limit: beds are the limit.
3. **The small ones.** At every `hour` from 6 to 18 each child under 2 gets a new plan: go to the store, wait 700 ticks. `work` gives nobody under 2 a job. A child of 2 to 5 gets one if its arms are empty and its plan has no `job`: `job` `family/with/<person>`, the person being `with`, else a living parent, else the lowest-numbered grown person of the town.
   - That person has an act in their plan, on a cell of the same land within 20 cells of the town's `at`, on the town's own bank: go there, wait 200, `family/gather` on the nearest `w` cell within 6 cells or else where they stand, go to the store, put.
   - Otherwise: go to the store, wait 600.

   In the dark they are at home; from 19 on `homes` puts them to bed. Between two such plans `work` may give a child of 2 or more a small errand of its own, and it is finished first. They never cross water, never go to a place with a sighting within 14 cells or where `offers.boar.minds` is true, and never carry more than one. Children eat like anybody.
4. **Moved apart.** At dawn, a child under 5 with no parent in its town and one in another town of the same land: `live` there, and a plan to go, by day.
5. **Growing old.** At the first `dawn` with the game open when somebody is within 24 days of their last day, or past it, they are **frail**: `frail` begins to count open dawns, news of weight 2, `family/frail`, with the trade they are best at if nobody else has it as well. They die (`die`, how `family/age`) at an open dawn when their day has come and the count is 6 or more; one a dawn in each town, the lowest number first. So nobody who was well when the game was closed is dead of age before six more days have been played.
   At dawn each new entry of `World.dead`, except those whose `how` is `life/hungry`, gets a cairn: the first open cell from 8 cells left of the first town's `at` outward, no other thing within 2 cells. Past 12 cairns in a land the oldest goes.
   If the last people of all die, `life` takes over. The cairns stay.
6. **Newcomers.** At `dawn`, with a house standing in the town and fewer than three newcomers in the land:
   - **Open:** one comes when `pickOf(seed, 'family', 'road', day, 10)` is 0, or 0 or 1 if a light of 7 cells or more burns within 10 cells of the town at that moment. Not while another waits, nor on the first 3 days.
   - **Closed:** one at every seventh dawn since the game was closed.

   The town is the one with the lowest number that has a free bed, else the lowest of all. The cell is by `pickOf` one of those 10 to 13 cells from its `at`, open, on the town's own bank by `sideOf`, reachable, no thing within 2 cells. Age 5 to 11, look and name by `roll`. One in two knows a trade: 30 to 150 points in one of six.
   They wait for as long as it takes, take nothing and do no harm. Only the player says yes. One exception, and it is `chiefs`' to use: a town leader whom the player has put in charge may say yes on their own while a bed is free, by a plan with `family/welcome`. Nobody but the player turns anybody away.
7. **Two ways to be more.** A child needs a bed, some food and years, and learns from whom you choose. A newcomer needs a bed tonight, works tomorrow, and knows what they know. Brothers and sisters never pair, so a town of one family needs somebody from outside in the end.
8. **Grown.** At the dawn somebody born here turns 5: news of weight 2, `family/grown`, with whom they learned from.
9. **Closed:** nobody is born, paired, frail, dead or welcomed. Children grow. Newcomers gather, three at most. Far lands with the game open follow every rule above.

**On the card** (slot `card`): parents, children, whom they are with; for a child, the people of its town to go along with. Tapping one gives `family/with`.

## Art

**Used:** children through `Painter.person`, which answers `small: 1` under 2 years and `small: 2` from 2 to 5; the page then draws `drawChild`. `drawCairn` (`src/art.ts`). `src/art-people.ts`: `drawPerson` with `act: 'sit'` for a newcomer and for frail people by day when they have nothing to do. `src/art-first.ts`: `drawFire` `'low'`, `drawBedroll`.
**New, `family/art.ts`:** white hair and beard, as a `Look` handed on through `Painter.person` from 24 years; a stick for the frail; a bundle; an arm raised by the newcomer when somebody comes within 14 cells; two people side by side on a log.
All of it, each size and look, on `sheet.tsx`.

## Checks (`family.check.mjs`)

| Check, 50 valleys unless it says | Fails when |
| --- | --- |
| Four people who are not kin, houses built ahead of need, nobody welcomed, 40 years open and far | More than 2 of 100 towns die out, or one has more people than beds by its own births |
| Two houses and nobody builds, 20 years | More than 6 people without a newcomer welcomed |
| Away for a night, a week, two months, a year | Anybody is born, dead of age, gone or paired; more than three newcomers wait |
| Coming back after a year with five people past their day | Two die on one dawn in a town, or anybody without 6 played days as frail |
| Every death of age | Not told of 6 dawns before |
| A child, 1,000 days, wolves on the far bank | It crosses water, is out in the dark, is bitten, or carries more than one load |
| Children under 2 | One takes a job of `work` |
| `family/with` a mason for 60 days | The child has no step in stone at 5 (with `trades`); it throws (without) |
| Somebody being controlled dies of age, alone and among others | The marker is on nobody while somebody grown is left |
| Newcomers, 200 valleys | One sits in water, on the wrong bank, or cannot be reached |

## Must not touch

`Person.follows` and groups (`lead`), beds and sleep (`homes`), hunger (`life`), the stranger over the river and the traveller in the tower. No happiness, no courting to be played, no sickness. Nobody takes offence at being turned away.

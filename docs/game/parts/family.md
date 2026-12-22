# Family

Wave 5. Children, and people who come and want to stay. A town grows by both, as far as its beds and its food go.

## What a player can do afterwards

See two people sit down together, and later a small one by the fire. Send that child along with the best builder, and see it carry its first load. Be that child, once it is grown. Find
somebody waiting at the edge of the grass with a bundle, see what they are like and what they know, and say yes or no.

## Files

Owns `src/game/parts/family/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/family.check.mjs`.
**Reads:** the world, core, `founderNames` from `src/names.ts`, `offers.homes.beds` and `bedless`, `offers.life.eats`, `offers.jobs.jobOf` and `level`, `offers.boar.minds`. **Offers:** none. `work` leaves a plan alone whose `slot` is `family/with-<person>`.
**Slice:** `{ pairs: [PersonId, PersonId][]; of: Record<PersonId, [PersonId, PersonId]>; with: Record<PersonId, PersonId>; told: Record<PersonId, 1>; dead: number }`. In order: who is a pair; parents; whom a child goes along with; who was told of as grown; how many of `World.dead` were looked at. Everything is empty and `dead` 0 when it is missing.

## Growing up

| Years of 48 days | What |
| --- | --- |
| 0 to 2 | Small. Stays by the house. Works at nothing |
| 2 to 5 | Goes along with somebody by day and carries one small load home |
| 5 | Grown. Can be controlled, and does everything |

How long people live is not settled. No rule here asks how old a grown person is, and nobody changes with the years.

## Things and acts

| Kind | Where | What it is |
| --- | --- | --- |
| `family/newcomer` | Rule 6 | Somebody sitting with a bundle by a small fire, `light: { r: 3, to: -1 }`. `n: { look, born, name, trait, job, points }`, `job` empty for none. Not a person yet |
| `family/cairn` | Rule 5 | A few stones for somebody who died. `n: { name }`. Nobody is stopped by it |

| Act or entry | Offered | `on` | Ticks | Result |
| --- | --- | --- | --- | --- |
| `family/pair` | A grown person of the same town within 2 cells, neither in a pair, not kin | The cell stood on, own, `data` the other's number | 100 | They are a pair |
| `family/welcome` | Within 3 cells of a newcomer | The newcomer | 40 | `join` to the town of whoever asked, `gone`, then, if they know a job, `ask` `jobs/knows` `{ who, job, points }` with `who` the new number; `deed` 1 for whoever asked; news of weight 2 |
| `family/turn-away` | The same | The newcomer | 40 | `gone`. Nothing bad comes of it |
| `family/gather` | Nobody. Only in a child's plan | A cell, own | 1,800 on a `w` cell, else 400 | 1 food in the arms if the cell is `w`, else 1 wood |
| `family/with` `{ child, who }`, an entry | From the child's card | | At once | The child goes along with that person from the next hour |

Ranks: `welcome` 2, `turn-away` 3, `pair` 8. The offer to welcome says how many beds are free, and what they are like and know. With none it still stands, and says that somebody will sleep by the fire.
`join` stands first in its list, so the new person is `` `p${w.next}` ``. An entry about somebody who is grown, gone or of another town gives [].

## Rules

1. **Pairs.** At `dawn`, open only, for each town of that land: if `bedless` is 0, the two lowest-numbered grown people who are in no pair, are not kin (parent and child, or a parent in common) and are not being controlled become one, when `pickOf(seed, 'family', <town>, day, 4)` is 0. Any two people can be a pair. News of weight 1. Whoever is being controlled is never paired by themselves; `family/pair` is there for that. When one dies or leaves the pair ends, and the other may find somebody else.
2. **A child.** At `dawn`, open only, for each pair of one town (`<pair>` is `p1+p4`, the lower first), neither down: a free bed (`beds` more than the people of the town), 3 meals in the store, food and meat by `feeds`, for each person and the child, and `pickOf(seed, 'family', <pair>, day, 24)` is 0. Then `join` at the town's `at`: `born` today, the look of one parent by `roll`, the trait by `pickOf(seed, 'family/trait', <pair>, day, 8)`: 0 to 2 the first one's, 3 to 5 the other's, 6 and 7 any of the three by another `pickOf`; the first name of one word from `founderNames(roll(seed, 'family', <pair>, day), 8)` that nobody living there has. One child a town each dawn. The `join`s stand first in the list of a dawn, town by town, so their numbers are known for `of`. News of weight 2. No other limit: beds and food are the limit.
3. **The small ones.** At every `hour` from 6 to 18 each child of that land under 2 gets a new plan: go to the store, wait 700 ticks. `work` gives nobody under 2 a task. A child of 2 to 5 gets one if its arms are empty and its plan has no `slot`: `slot` `family/with-<person>`, the person being `with`, else a living parent, else the lowest-numbered grown person of the town.
   - That person has an act in their plan, on a cell of the same land within 20 cells of the town's `at`, on the town's own bank: go there, wait 200, `family/gather` on the nearest `w` cell within 6 cells or else where they stand, go to the store, put. If that act has a `trade`, the plan has the same `trade` for as long as the child has under 48 points in it: so it learns from whom it goes with, and by the time it is grown it can be good at a job, never a master.
   - Otherwise: go to the store, wait 600.

   In the dark they are at home; from 19 on `homes` puts them to bed. Between two such plans `work` may give a child of 2 or more a small errand of its own, and it is finished first. They never cross water, never go to a place with a sighting within 14 cells or where `offers.boar.minds` is true, and never carry more than one. Children eat like anybody.
4. **Moved apart.** At dawn, a child under 5 with no parent in its town and one in another town of the same land: `live` there, and a plan to go, by day.
5. **Cairns.** At the `dawn` of `l0_0` each new entry of `World.dead`, except those whose `how` is `life/starved`, gets a cairn: the first open cell from 8 cells left of `home` outward, no other thing within 2 cells. Past 12 cairns the oldest goes.
   If the last people of all die, `life` takes over. The cairns stay.
6. **Newcomers.** At `dawn`, for each land with a house in one of its towns and fewer than three newcomers:
   - **Open:** one comes when `pickOf(seed, 'family/road', <land>, day, 10)` is 0, or 0 or 1 if a light of 7 cells or more burns within 10 cells of the town at that moment. Not while another waits.
   - **Closed:** by the same chance at each dawn.

   The town is the one of that land with the lowest number that has a free bed, else the lowest of all. The cell is by `pickOf` one of those 10 to 13 cells from its `at`, open, on the town's own bank by `sideOf`, reachable, no thing within 2 cells. 5 to 11 years old, look, name and trait by `roll`. One in two knows one of `JOBS`, by `pickOf`, with 48 to 150 points, which is good and not yet a master.
   They wait for as long as it takes, take nothing and do no harm. Only the player says yes. One exception, and it is `chiefs`' to use: a town leader whom the player has put in charge may say yes on their own while a bed is free, by a plan with `family/welcome`. Nobody but the player turns anybody away.
7. **Two ways to be more.** A child needs a bed, some food and years, and learns from whom the player chooses. A newcomer needs a bed tonight, works tomorrow, and knows what they know. Brothers and sisters never pair, so a town of one family needs somebody from outside in the end.
8. **Grown.** At the dawn somebody born here turns 5: news of weight 2, `family/grown`, with whom they learned from.
9. **Closed**, by this part's own rule for now, since the core refuses nothing: nobody is born, paired or welcomed. Children grow. Newcomers gather, three at most. Far lands with the game open follow every rule above.

**On the card** (slot `card`): parents, children, whom they are with; for a child, the people of its town to go along with. Tapping one gives `family/with`.

## Art

**Used:** children through `Painter.person`, which answers `small: 1` under 2 years and `small: 2` from 2 to 5; the page then draws `drawChild` (`src/art.ts:4708`), which has neither load nor torch: `family/art.ts` adds a small load and a small torch over it, and the mark of its trait. `drawCairn` (`src/art.ts`). `src/art-people.ts`: `drawPerson` with `act: 'sit'` for a newcomer. `src/art-first.ts`: `drawFire` `'low'`, `drawBedroll`.
**New, `family/art.ts`:** a bundle; an arm raised by the newcomer when somebody comes within 14 cells; two people side by side on a log. Each is a `Pic`, given as a `Stamp`.
All of it, each size and look, on `sheet.tsx`.

## Checks (`family.check.mjs`)

| Check, 50 valleys unless it says | Fails when |
| --- | --- |
| Four people who are not kin, houses built and food brought ahead of need, nobody welcomed, 12 years open and far | More than 2 of 100 towns have nobody born and grown, or one has more people than beds by its own births |
| Two houses and nobody builds, 20 years | More than 6 people without a newcomer welcomed |
| Away for a night, a week, two months, a year | Anybody is born, dead, gone or paired; more than three newcomers wait in a land |
| Somebody grown for 20 years | They work, walk or look other than on the day they were grown |
| Traits of 1,000 children whose parents differ | One parent's is under 35 or over 55 of 100; a third one never comes |
| A child, 1,000 days, wolves on the far bank | It crosses water, is out in the dark, is bitten, or carries more than one load |
| Children under 2 | One takes a task of `work` |
| `family/with` a builder for 60 days | The child is not good at it when grown, or is a master (with `jobs`); it throws (without) |
| A dawn with 100 people in each of 5 towns | Over 5 ms |
| Newcomers, 200 valleys | One sits in water, on the wrong bank, or cannot be reached |

## Must not touch

Squads (`lead`), beds and sleep (`homes`), hunger and death (`life`), practice (`jobs`), the one who lives by the black water and the traveller in the tower. No happiness, no courting to be played, no sickness. Nobody takes offence at being turned away.

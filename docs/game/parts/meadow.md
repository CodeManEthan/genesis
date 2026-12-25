# The far meadow

**Goods from one town to another are in [trade](trade.md), and that goes first.** What stands here about people who haul between towns by themselves was written before it, and only holds in a world without the part `trade`.

Wave 4. Open grass and black soil, and everything a house needs is on the wrong side of a river. It can be brought little by little, or all in one haul. The first time there are two places called home.

![A second hearth with its three marks](../pictures/5-second-hearth.png)

## What a player can do afterwards

Light a fire on any clear ground far enough from home, put down a floor for goods beside it, and call it something. Carry the first loads there, or tell it "keep 24 wood here" and see
people bring them. Go there as a [trip](trips.md), with as many as leaders can lead, and live there, or tell home to send four more. Wake up there in a bed. Then find that the two places need different things.

## Files

Owns `src/game/parts/meadow/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/meadow.check.mjs`.
**Reads:** the world, core, the survey's places; `World.squads`, `offers.homes.asleep`, `beds` and `bedless`, `offers.river.crossings`. **Offers:** none.
**Slice:** `{ made: Record<TownId, { by: PersonId | null; good: Good5; home: 0 | 1 }>; moving: Record<PersonId, TownId> }`, with `type Good5 = 'soil' | 'stone' | 'peat' | 'fish' | 'wood'`. `by`: who began it. `home`: has somebody woken there in a bed. `moving`: who was sent and is not there yet. Begins as `{ made: {}, moving: {} }`. On each `hour` a town without a record gets one, `by: null`, `home: 1`: that is the first town, and any that an older world has.

## Things, acts and entries

| Kind | Where | What it is |
| --- | --- | --- |
| `life/store` | Where somebody stood | The floor's own kind: `holds: {}` |
| `meadow/board` | `stand` of 2 cells left of the store | A board with the town's name |

| Act or entry | Offered when | `on` | Ticks | Cost | Result |
| --- | --- | --- | --- | --- | --- |
| `meadow/found` | Rule 1 | Own cell | 200 | 2 wood | A town. Rule 2 |
| `meadow/live` `{ town }`, an entry | Within 5 cells of the store of a town that is not theirs. Rank 6 | | At once | | `live` for whoever is steered, and, if they lead a squad, for everybody in it within 8 cells. On a trip it is offered once for the whole crew as well |
| `meadow/send` `{ from, town, n }`, an entry | On the town's panel | | At once | | `live` for `n` people of `from`, and into `moving`. Rule 4 |
| `meadow/move` `{ who, town }`, an entry | On the card of anybody grown who is not steered and not down | | At once | | The same for them, and for everybody in the squad they lead |
| `meadow/name` `{ town, name }`, an entry | On the town's panel | | At once | | `town` with the new name: 1 to 16 letters, spaces, `'` and `-`, beginning with a letter. Anything else gives [] |

## Rules

1. **Where.** `meadow/found` is offered on an open `.` cell, within 3 cells of a burning `hands/fire`, more than 20 cells (400 squared) from the `at` of every town of this land, no thing with `holds` within 2 cells but heaps and carts; 2 wood in the arms. Rank 4. With less wood it is there with `whyNot`. The survey's `meadow` is a suggestion and nothing more: any such ground takes a town, on either bank and in any land. If a land has no `meadow`, nothing else changes.
   How many towns there are is not limited. Twenty cells between them is.
2. **Founding.** `done` looks again, takes the 2 wood from the arms, and gives in this order: `thing` `life/store` at the cell; `found` on it, which is `` `t${w.next + 1}` ``, at the same cell; `thing` `meadow/board` for that town; `slice`. The name is the first of this part's list in `words.ts` that no town has, begun at `pickOf(seed, 'meadow', 'name', <the town's number>, <length of the list>)`. News of weight 2, `meadow/begun`. The name can be changed at any time, home's too.
   If a trip stands within 14 cells its people get `stay` here and still belong to the towns they came from. What the trip put down stays the trip's; a `trips/store` within 14 cells is emptied into the new store by whoever is idle. They belong here from the moment they say so, one by one or the whole crew at once, and can go home as easily.
   Nobody else lives there yet. It is a town all the same, so `work` hauls to it and a house marked there belongs to it. A house or site of nobody's within 14 cells joins it by `homes`.
3. **What it is good at** is settled then, from its `at`: the nearest, by `apart2`, of the survey's `meadow` (`soil`), `crag` (`stone`), `bog` (`peat`) and `water` (`fish`), within 14 cells; none: `wood`. The town's panel says it in a line. `helps` gives 125 to everybody within 14 cells of that town's `at` for:

   | Good at | Acts |
   | --- | --- |
   | `soil` | `hands/forage` and everything of `food`. That fields give more on black soil is in [food](food.md) |
   | `stone` | Everything of `crag` |
   | `peat` | Everything of `bog` |
   | `fish` | Everything of `water`, and `jobs/line` |
   | `wood` | `hands/fell`, `wolves/fell` |

   Each place is good at one thing and lacks another, so hauling both ways has a reason.
4. **Sending people.** The player says how many, and from which town. Who goes: grown, unsteered, not down, with no `trip`, in no squad, those who came last first (the highest number). Fewer than `n` of them: as many as there are. A leader's card sends their whole squad. The panel and the card show each town with its free beds. Too few beds: it can still be done, and it says that they will sleep by the fire. `live` is at once. On the `hour`, from 7 to 14, near and far, whoever is in `moving`, unsteered, not down, with no `trip` and in no squad whose leader is being controlled: a plan, `slot` `meadow/go`: go to the old store, take food or meat, go to the new store, put it. It is what they can carry, never more than leaves the old town two meals for each person, and eaten on the way like any other; 1 if the way is over water and no trunk or bridge stands. If the walk, `cost / 75`, does not end by 18, not today. A child under 5 goes when `family` sends it after its parents.
   Within 5 cells of the new store, or steered, or down, they are taken out of `moving`. A town in another land: `live` and nothing more here; [lands](lands.md) brings them.
   No way there: the panel or the card says so and nothing happens. The last grown person of a town may be sent too; it says then that the place will stand empty. Houses, stores and fires there stay.
5. **It is over** when somebody of the town wakes there in a bed: at `dawn` with the game open, somebody whose first step is `sleep`, or for whom `homes.asleep` says yes, within 3 cells of a thing with `beds` of that town. `home` 1; `deed` 2 for `by`, if they are alive, and 1 for everybody else who slept there; news of weight 3, `meadow/home`, and the page asks for a name once.
6. **Two ways.** Little by little on foot can begin this minute and costs trips and nights with half a house. One haul with the cart needs a raft or a bridge first. In the early trial raft and cart together beat the tree and feet by 5 minutes in 41 for two people and by 2 in 28 for three; for four or six, feet were quicker by about a minute (**measured** there).
7. **Those nobody is steering** never found a town and never move by themselves. Once it stands, `work` hauls, `homes` builds for whoever lives there, `night` keeps its fire. **Somebody alone** can do all of it.
8. **Far and closed:** whoever is on the way arrives. Nobody sets out who was not sent, and rule 5 waits. For closed that is this part's own rule. Half a house stays half a house. Whether anything else can happen to it is in [away](away.md).

9. **The story's step** is this part's last one, and the last of the places. In `l0_0`, until a town with a `by` has `home` 1, `goal` answers `meadow/second-home` and the place `meadow`; after that, or in a land without one, null. Any other ground counts as well, and nothing waits for it.

**The panel**, slot `town`: name, what it is good at, people and beds, and "Send people": the other towns, nearest first, each with one less, one more and a button. Slot `card`: "Live in …" with one button for each town. Every button 48 pixels or more.

## Art

**Used, `src/art.ts`:** `buildNameBoard` for the board, `buildStake` round a store on its first day, `buildFlowerPatch` and `drawTilled` (valley branch) for black soil thrown up at `meadow`. `src/art-first.ts`: `drawSackPile`, `drawBedroll` rolled up beside the new fire. `src/art-people.ts`: `drawPerson` with `load: 'pack'` for somebody in `moving`.
The name itself is page text over the board and never painted into the picture.
**New, in `meadow/art.ts`:** black molehills; a small picture for each of the five things a place is good at, 12 pixels, the same on the board and on the panel.
Everything is given as a `Stamp` of a `Pic`, for `close` and `middle`. In `wide` the page writes a town's name itself.
All of it goes on `sheet.tsx` with a line of coverage.

## Checks (`meadow.check.mjs`)

| Check, 200 valleys unless it says | Fails when |
| --- | --- |
| Founding at `meadow` by one steered walker who has crossed | It cannot be done within 4 cells of it in more than 2 |
| Founding 20 cells or less from a town, without a fire, without wood | It works |
| Ids: town, store and board after founding, with other parts making things in the same tick | One points at the wrong thing |
| What a town is good at, for home and for `meadow` | Both say the same in more than 1 of 3 |
| 30 loads and a house there, by one to six people, on foot and with raft and cart | Any of them cannot end it; one way is quicker for every number of people |
| Four people sent at noon and four at 17, by number and as a squad with its leader, 50 valleys | Anybody walks in the dark because of it, is not there by the second evening, or a town is left under two meals for each person |
| Somebody sent who is then steered, goes down, or whose way is taken away | They set out again against the player, or stand still for over an hour |
| A town where everybody sleeps by the fire; then one bed | Rule 5 comes with the first; it does not with the second |
| Two towns, 12 days, nobody steered, "keep" lines the other way round | Either is under three quarters of a number it could have |
| Names: 200 odd ones, among them empty, long, and with a tag in it | One is taken that the entry's line forbids, or it throws |
| Closed for a week with three on the way | They are not there, or anybody else moved |
| More sent than there are; everybody sent away from home | It throws, or home's house or goods are gone |

## Must not touch

The foundation, `Town.keeps` (`work`), beds and houses (`homes`), fires (`night`), fields and what black soil gives (`food`), fences (`away`). No size at which a place turns into something else, no charter to fill in, no least number of people for founding, no most for living there: beds and food see to that.

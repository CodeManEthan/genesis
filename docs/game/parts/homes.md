# Homes

Wave 1. A bed for everybody is the real limit on how many can live somewhere. Nothing forbids one more: they sleep by the fire, and it costs a little every night. Beside the store stands a barrel, and somebody has to fill it.

## What a player can do afterwards

Lie down in a house or by a fire and wake rested, or lie down in the open and wake sore. See at dusk who goes in and who sits down outside. Choose the spot for a
house, stack timber there and build it a piece at a time, alone or with whoever comes. Leave it half done for as long as they like. See a beginner's house sleep two and a good builder's three. Carry water up from the river in both arms.

## Files

Owns `src/game/parts/homes/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `sheet.tsx`) and `scripts/game/homes.check.mjs`.
**Reads:** the world, core, `offers.night.fireBy`, `offers.lead.keepsUp`, `offers.food.fields`, `offers.life.met`, `offers.traits.level`, `offers.jobs.makes`. **Offers:** `asleep(w, who)`: their first step is `sleep`, or the `wait` of a morning's sleep. `beds(w, town)`: the sum of `beds` of the town's things in its own land. `bedless(w, town)`: its people less its beds, never under 0. A newborn counts.
**Slice:** `{ beds: Record<PersonId, ThingId>; dry: Record<PersonId, 1>; bad: Record<PersonId, 1> }`: whose bed is whose; who went without water last evening; which of the hardy had a bad night last. All empty when it is missing. Who is asleep is read off their plan.

## Things and acts

| Kind | Where | What it is |
| --- | --- | --- |
| `homes/house` | A plot | `beds: 3` when it is sound, 2 when it is rough, `n: { grade }`, `light: { r: 3, to: -1 }`. The first one is made by `life/begin`, has no `grade` and is sound |
| `homes/site` | A plot | `holds` its timber, `room: 12`, `n: { built: 0 to 12 }` |
| `homes/barrel` | `stand` of a cell beside the store | `holds` the town's water. One for each town, and one more for every twenty people |

**A plot** is an open `.` cell, no water and no shut cell within 2 cells, more than 3.4 cells from every thing with beds and every site, more than 2 from any store or fire, and on no cell of a `food/field`.

| Act | Offered when | `on` | Ticks | Result, rank |
| --- | --- | --- | --- | --- |
| `homes/mark` | On a plot; within 14 cells of a town's `at`, or within 6 of a burning fire if no town is that near; no site there yet; somebody is bedless, or 2 wood in the arms | Own cell | 20 | A `homes/site` for the nearest such town, or `town: null`. Rank 8 |
| `homes/build` | A site within 3.4 cells | The site | 800, `trade: 'builder'` | `n.built` and 1. Rank 2 |
| `homes/draw` | Within 2 cells of water by the ground's letters, or of a `jobs/well`, with both arms empty | Own cell, `own` | 60 | 1 water in the arms, 2 with a yoke. Rank 6 |
| `homes/clear` | A site with `built` 0 | The site | 20 | `gone`. What it held lies there as a heap. Rank 9 |
| `homes/rested` | Never; the last step of a morning's sleep | Own cell, `own` | 1 | As rule 2 says. `data` is the number of the bed or fire |

| Entry, through `Offer.give` | Offered | Answer |
| --- | --- | --- |
| `homes/stack` `{ at }` | Wood in the arms, a site within 2.4 cells with room. Rank 2 | A plan with one `put` |
| `homes/lie` `{ at }` | Dark, awake for 7 hours or more: a thing with a free bed, or a burning fire of 7 cells, within 3 cells, rank 4; else `at: null`, rank 8. `worn` by day: the same, a bed or a fire only | By night a plan with one `sleep`. By day `wait` 3,300, `homes/rested` |

`ready` for `homes/build` is false unless the site holds more timber than is built, so a piece waits for its load; the offer then has `whyNot: homes/needs-timber`.
A free bed is `beds` less everybody with a `sleep` or `rested` step for that thing in their plan. A thing with beds and `town: null` is anybody's.
A house is **12 loads and 12 pieces of 800 ticks**, 480 hand-seconds. With the twelfth piece `done` gives `pay` 12 wood at the site, then `gone` for the site and `thing` for the house, same place, same town. Its `grade` is what `offers.jobs.makes(w, who, 'homes/build')` says of whoever ends it, and the beds go by it. Up to four people work on one site; whoever finishes a piece begins the next.
An easy way to house somebody is a fire: 3 loads and one tired person, every night. The hard way is a house, once. A long house for eight is a master's work and belongs to [jobs](jobs.md).
**Making a rough house sound** is `jobs/mend`. When it is done `jobs` sends the entry `homes/sound`, `d` the thing, from `u0` only: `grade` `'sound'`, `beds: 3`. For anything but a rough house it gives `[]`.

## Rules

1. **Asleep** is a `sleep` step with `at` the house, the fire or null. The foundation ends it at 6, for everybody. A steered sleeper who walks is up, and nothing is gained. If the player leaves a sleeper, they sleep on.
2. **Rest is paid at `dawn`**, near and far alike, to whoever is at a `sleep` step that has lasted 4 hours or more (`plan.gone` 240,000 or more). `homes/rested` pays the row of its bed or fire by day.

   | Slept | Then |
   | --- | --- |
   | In a bed | `woke`, not worn, 2 health |
   | By a fire that still burns, or went out within the hour | `woke`, not worn, 1 health |
   | By a fire that went out before that | `woke`, worn |
   | In the open | `woke`, worn, 1 health lost (`homes/cold-night`) |

   Whoever has a `trip` and is under no `beds` gets what `offers.trips.slept` says in place of the last three rows.
   The hardy are not worn after one bad night from level 2 on, only after the second in a row (`bad`), and from level 3 on a night in the open takes no health from them.
   `woke` is `w.t`. Whoever has `hunger` 1 or more mends nothing. Slept for less: nothing changes.
3. **Worn.** At `dawn`, after rule 2: whoever has been awake for 22 hours or more, and whoever is in `dry`: `worn`. Then `dry` is emptied. `paceOf` has the price, work at 70 of 100. Somebody worn is drawn stooped.
4. **Whose bed.** At the `hour` that is 18 each town of the land gives out its beds and writes `beds`: first those who had one last night and are still there; then children; then the worn; then by health, lowest first; then by number. Whoever is left has none, and goes to the fire.
5. **Those nobody is steering.** `next`, in this order:
   - They have a `trip`: null. Where they lie down is the trip's to say.
   - `offers.lead.keepsUp` says yes: null, until awake for 22 hours. Whoever is in the ranks of a squad is not asked at all; `lead` breaks it up at dusk.
   - The hardy, not worn, up to 500, 800 or 1,100 ticks past 19 by `offers.traits.level`: null, so that `work` may still give them something.
   - Dark and awake for 7 hours or more, or worn and awake for 22 hours or more at any time: to bed. By night `go`, `sleep`; by day `go`, `wait` 3,300, `homes/rested`.
   - Else null, but see rule 10.
   The bed is their own if `cost` to it is 60,000 or less, else another free one that near, of any town or none, else the fire of `fireBy`, else the nearest light. At a fire they `go` to a cell of the ring 2 cells round it: the eight neighbours at distance 2, by `number % 8`, through `stand`. With no light anywhere, `night` has already made a camp.
   Whoever sat up for the fire is worn by then and lies down in the morning in any empty bed. They are up by noon.
6. **Which spot a town takes** when nobody has marked one. From the store, distances 4, 6, 8, 10, 13 cells, and at each the directions (1,-1) (-1,-1) (1,1) (-1,1) (0,-1) (1,0) (-1,0): the first that is a plot with a `cost` from the store under 100,000. None: again with `w` cells whose trees are down. Still none: it builds nothing, and says `homes/no-room` once.
7. **Tasks**, for `work` to hand out. All rank 3, `trade: 'builder'` for the last, none in the dark.

   | Task | When | Steps | Hands |
   | --- | --- | --- | --- |
   | `homes/mark-<town>` | Bedless, no site | Go, `homes/mark` | 1 |
   | `homes/timber-<site>` | The site has under 12, the store over 4 wood | Go to the store, take what they can carry, go to the site, put | Half of what is missing, 3 at most |
   | `homes/build-<site>` | More timber than is built | Go, `homes/build` three times | 4 |

   A marked site is built whether or not somebody is bedless. A town marks no second site while it has one. The store keeps 4 wood for the fire.
8. **Whose house.** At each `hour` a house, site or barrel with `town: null`, or of a town with nobody left in it, joins the nearest town where somebody lives whose `at` is within 14 cells and no farther than that of its own. So whoever comes to an empty place finds its houses theirs. A thing of nobody's also joins a town that was just founded there.
9. **Water.** At the `hour` that is 19 everybody who lives in a town of that land and is in the land takes 1 water out of its barrels, by number: one `goods` for each barrel. Whoever gets none is in `dry` and wakes worn. Not before `offers.life.met`, and not on a town's first evening. There is no other price and no bar for it. How much is kept is `Town.keeps`, and carrying it is a task of `work`. Barrels are set at the `hour`, when there are too few. A load fills both arms, and is poured in by a plan with one `put`: the entry `homes/pour` `{ at }`, offered with water in the arms within 2.4 cells of a barrel. Rank 2.
10. **Until `work` lands** (`w.rules.work` is 0) `next` gives the tasks of rule 7 itself, and one trip for water while a barrel holds less than 1 for each person: by day, own town, at most two people at once, counted by `Plan.slot` over `peopleOf(w, town)`, before `hands` is asked.
11. **Closed:** all of it goes on by the hour, but a night in the open takes no health: this part's own rule. Half a house stays half a house, and nothing falls down.
12. **Somebody alone** can build a house: 480 seconds of work, over as many days as they like. If everybody has died, houses and sites stay as they are, until somebody lives there again.
13. **The story's step.** In `l0_0`, once `offers.life.met` and while a town there has somebody bedless, `goal` answers `homes/roof` and that town's `at`; else null. Nothing waits for it.

One person too many costs about 230 seconds each night, in a lost morning and wood. A house pays that back in roughly two and a half nights (worked out from the numbers, not measured).

## Art

**Used:** `buildStructure` in `src/art.ts` with role `cottage` for the first house and `house` for later ones, `w` 36 and 40, 1 floor, `material: 'timber'`, `lit` in the dark, `seed` from the thing's number; `buildLumber`, `buildLumberLow`, `buildLumberHigh` for the stack; `buildStake`. `drawBedroll` in `src/art-first.ts`, `drawPerson` with `act: 'sleep'`, `'sit'`, `'tired'`, `'hammer'` in `src/art-people.ts`. `litPanes` and `windowLight` in `src/light.ts`.
**Stages:** four stakes at `built` 0; from then `progress` is `built / 12`, baked once for each step. The stack shows what is held less what is built.
Whoever sleeps in a house has `hide` from `person`. The first house's painter and sheet come from the floor and are this part's from here on. A house shows smoke when somebody is in it, and one shoe by the door for each bed taken.
**New, in `homes/art.ts`:** gaps in the thatch and one prop for a rough house; the barrel full, half and dry; somebody dipping two pails, and the load of water in both arms; the shoes; a bedroll put away by day against the wall; a stooped walk is `act: 'tired'` standing still and a slower stride moving.
Each is a `Pic`, given as a `Stamp`. In the wide view a town's houses are only its size and its one light, and the page draws those.
Every stage, both grades and every way of sleeping goes on `sheet.tsx` with a line of coverage.

## Checks (`homes.check.mjs`)

| Check | Fails when |
| --- | --- |
| A house by 1, 2 and 4 people, timber at hand | Not 9,600 ticks of work, give or take 1 in 100; four are under 3.5 times as fast as one |
| Four on a site with timber for 5 pieces | More than 5 are built, or a load is lost from the sum |
| Walk away at every piece and come back 10 days later, open and closed | `built` or the timber differs |
| Two people and two who join, nobody steers, 100 valleys, 10 days | Fewer than 98 have a bed for each of them |
| A house ended by a beginner, by a good builder, and a rough one after `homes/sound`; the entry from a player, or for something else | Not 2, 3 and 3 beds; anything changes |
| Water for five of eight, 20 evenings, near and far | Other than three wake worn, somebody loses health by it, or a load is missing from the sum |
| A town whose last person goes, and one that is begun again in its place | Its houses are not theirs an hour later |
| 3 beds and 5 people, 20 nights, wood in the store | With `night` at 0 the check lays a fire with `to: -1`, and the watcher is looked at when both are in. Anybody loses health, more than one person a day is worn, or the watcher is not up by noon |
| Everybody by the table of rule 2, near and far | `woke`, `worn` or health differs |
| Steered, asleep, then somebody else is steered, then back | They got up, or are not paid at dawn |
| Two asleep in one house, twenty asleep at once | Either changes how long the other sleeps; more are in a house than it has beds |
| A plot in 200 valleys, for the first four houses | Fewer than 196 have one each, or one is on water, on a way, or on another house |
| All asleep, page | The night takes over 12 seconds, or a hand on the screen does not stop it |

## Must not touch

The foundation, `src/art.ts`, any other art file. No fires fed and no torches: `night`. No number that people may not go over, no thirst, no upkeep, no rent, no house that must be bigger before something else may happen. Nobody arrives because a bed is free: that is `family`. Stone houses are a later matter.

**Every new house sets `shut` and `door`** (`src/game/land/house.ts`): its walls, and the cell where whoever sleeps in it lies down and wakes. `stand` answers with the door for any cell of the walls.

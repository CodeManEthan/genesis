# Homes

What is common to all parts, and goes first where the two differ, is in [the beginning](../beginning.md).

Wave 1. Whatever stands somewhere is marked by whoever plays and put up piece by piece by whoever is near. A bed for everybody is the real limit on how many can live somewhere. Nothing forbids one more: they sleep by the fire, and it costs a little every night.

## What a player can do afterwards

Lie down in a house or by a fire and wake rested, or lie down in the open and wake sore. See at dusk who goes in and who sits down outside. Choose the spot for a
shelter, a basket, a store, a barrel, a sign, a house or a cart, bring what it takes and build it a piece at a time, alone or with whoever comes. Leave it half done for as long as they like. See a beginner's house sleep two and a good builder's three. Drink at the river, or carry water up to a barrel in both arms.

## Files

Owns `src/game/parts/homes/` (`rules.ts`, `words.ts`, `art.ts`, `art-lines.ts` (roads and fences, a line of cells as one net), `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/homes.check.mjs`.
**Reads:** the world, core, `src/game/building.ts`, `canHurt`, `offers.river.dry`, `offers.night.fireBy`, `offers.lead.keepsUp`, `offers.life.met`, `offers.traits.level`, `offers.jobs.makes`. **Offers:** `asleep(w, who)`: their first step is `sleep`, or the `homes/rested` of a morning's sleep. `beds(w, town)`: the sum of `beds` of the town's things in its own land. `bedless(w, town)`: its people less its beds, never under 0. A newborn counts. A house that is only reached through the shallows is no bed of the town's. `bedBy(w, who)`: the house with a free bed they would go to from where they are, or null. `shelterBy(w, who)`: the little shelter with room they would go to, or null.
**Slice:** `{ beds: Record<PersonId, ThingId>; dry: Record<PersonId, 1>; thirsty: Record<PersonId, 1>; bad: Record<PersonId, 1>; drank: { day, who } }`: whose bed is whose, and nobody's who is gone (with the next tick, in a far land the next hour); who went without water last evening; who woke worn because of it, for the page only, until the next evening, 19; which of the hardy had a bad night last; who has drunk at the river today. All empty when it is missing. Who is asleep is read off their plan.

## Things and acts

| Kind | Where | What it is |
| --- | --- | --- |
| `homes/house` | A plot | `beds: 3` when it is sound, 2 when it is rough, `n: { grade }`, `light: { r: 3, to: -1 }` |
| `homes/site` | Where it was marked | A mark: `n: { what, built }` (without `what`, from before, a house), `holds` what was brought, `room` the room of the pieces that are not in yet: `fitsIn(x, of)` says how many are still to bring. For a house `shut` and `door` from the moment it is marked, so nobody is ever built in |
| `homes/shelter` | As marked | Two sleep in it as by a burning fire. No `beds` |
| `homes/sign` | As marked | Its town is `x.town` |
| `homes/barrel` | As marked | `holds` the town's water, `room` 40: twenty loads |

**What it takes**, how long a piece is and what stands there in the end is one table, `BUILDS` in `src/game/building.ts`. **For a house** it takes a plot: a cell whose walls and door are all `.`, with no water and no shut cell within 2 cells, no standing tree within 1, more than 5 cells from every thing with beds, every other mark of a house and every `food/field`, more than 2 from any store or barrel, more than 4 from a fire, since whoever builds stands 2 cells from it, and where `fitsHouse` says that whoever could get by still can. Ground where trees have been felled will do as well.
**Anything smaller** takes one dry cell that is open and has no standing tree, a step from whatever else stands there, 3 cells from a fire, and off every way, doorstep and place. People walk round it, so it shuts nobody in.

| Act | Offered when | `on` | Ticks | Result, rank |
| --- | --- | --- | --- | --- |
| `homes/mark` | Always, for somebody grown: one offer for each of `BUILDS`, `make: 'spot'`, `give.d` `{ what }`, its price in `cost`. It costs nothing to mark, and what is missing is no reason against it | The cell that was picked, sent as `at`; `data` is the number in `BUILDS` | 20 | A `homes/site`. Rank 8. `Part.fits(…, d)` says what is wrong with the ground: `homes/no-open`, `no-trees`, `no-near` or `no-way`. Asked again when it is done |
| `homes/build` | A site within 3.4 cells, a house within 5.6 with the last steps first, for somebody grown. Sent through `give`: a plan of piece after piece while there is something to build with, ended by any other order | The site | `piece` in `BUILDS` for each piece, `trade: 'builder'` | `n.built` and 1, and the piece is paid. Rank 2 |
| `homes/draw` | Within 2 cells of water by the ground's letters, or of a `jobs/well`, with both arms empty and a barrel at home | Own cell, `own` | 60 | 1 water in the arms, 2 with a yoke. Rank 6 |
| `homes/drink` | The same places, once a day, for whoever has no barrel at home | Own cell, `own` | 40 | Not thirsty today. Rank 4 |
| `homes/take-away` | A basket, shelter, sign or barrel within 2.4 cells | It, `own` | 40 | `gone`. What a basket held lies there as a heap, its tools beside it, and nothing comes back. When it was `Town.store` the next one is, a wooden one first, or none. Rank 9 |
| `homes/clear` | A site with `built` 0 | The site | 20 | `gone`. What it held lies there as a heap. Rank 9 |
| `homes/rested` | Never; it is a morning's sleep | The bed or fire, `own` | 3,300 at anybody's pace | As rule 2 says. `data` is the day and the place, so that what was begun yesterday, or somewhere else, is not gone on with |

| Entry, through `Offer.give` (`homes/build` and `homes/pour` as well) | Offered | Answer |
| --- | --- | --- |
| `homes/stack` `{ at }` | What it takes in the arms or on the cart, a site within reach (as for building) with room. What was put in is never offered as something to pick up. Rank 2 | A plan with one `put`, after the last steps where there are any |
| `homes/lie` `{ at }` | Dark, awake for 7 hours or more: a thing with a free bed within 4 cells, else a little shelter with room or a burning fire of 7 cells within 3, rank 4; else `at: null`, rank 8. From 20 to 6 the first is rank 1. Further away their own or the nearest free bed, else a shelter, else the fire, is offered as well, rank 6, or 3 from 20 on: they walk there and lie down. `worn` by day: the same, but never in the open | By night a plan with one `sleep`. By day one `homes/rested`. Not offered to whoever is asleep already, nor on a trunk over the river. The line says before it is chosen what a night in the open takes from this one, that a sleep by day is long, that a fire will go out, on the far bank that wolves are near as long as there are any, and that less than 4 hours of the night are left |
| `homes/name` `{ town, name }` | By the page, for a town with a sign: any player, from anywhere | `Town.name`, 1 to 40 letters |
| `homes/live` `{ at }` | By the sign of another town, or its store when it has none. Rank 9 | They live there from now on, and whoever they lead |

`ready` for `homes/build` is false while nothing lies there to build with, so a piece waits for its load; the offer then has `whyNot: homes/needs-first`. With four at it or on their way the offer has `whyNot: homes/elbows`, which says no number, and whoever nobody steers does something else.
A free bed is `beds` less everybody with a `sleep` or `rested` step for that thing in their plan. A thing with beds and `town: null` is anybody's.
A house is **12 wood and 12 pieces of 800 ticks**, 480 hand-seconds. Each piece pays its own load, so the stack shows what is left. With the last piece of anything `done` gives `pay`, `gone` for the mark and `thing` for what stands there. The first basket or store becomes `Town.store`; a wooden one takes that place from a basket. Its `grade` is what `offers.jobs.makes(w, who, 'homes/build')` says of whoever ends it, and the beds go by it. Up to four people work on one site; whoever finishes a piece begins the next.
An easy way to house somebody is a fire: a little wood and one tired person, every night. The hard way is a house, once. A long house for eight is a master's work and belongs to [jobs](jobs.md).
**Making a rough house sound** is `jobs/mend`. When it is done `jobs` sends the entry `homes/sound`, `d` the thing, from `u0` only: `grade` `'sound'`, `beds: 3`. For anything but a rough house it gives `[]`.

## Rules

1. **Asleep** is a `sleep` step with `at` the house, the fire or null. The foundation ends it at 6, for everybody. A steered sleeper who walks is up, and nothing is gained. If the player leaves a sleeper, they sleep on. Whoever sleeps by day is at `homes/rested`, so the page shows how far it is and a way to stop.
2. **Rest is paid at `dawn`**, near and far alike, to whoever is at a `sleep` step that has lasted 4 hours or more (`plan.gone` 240,000 or more). `homes/rested` pays the row of its bed or fire by day.

   | Slept | Then |
   | --- | --- |
   | In a bed | `woke`, not worn, 2 health |
   | In a little shelter, or by a fire that still burns or went out within the hour | `woke`, not worn, 1 health |
   | By a fire that went out before that | `woke`, worn |
   | In the open | `woke`, worn, 1 health lost where `canHurt` says so (`homes/cold-night`); the adventurous lose 2, as with every hurt |

   Whoever has a `trip` and is under no `beds` gets what `offers.trips.slept` says in place of the last three rows.
   The hardy are not worn after one bad night from level 2 on, only after the second in a row (`bad`), and from level 3 on a night in the open takes no health from them.
   `woke` is `w.t`. Whoever has `hunger` 1 or more mends nothing. Slept for less: nothing changes.
3. **Worn.** At `dawn`, after rule 2: whoever has been awake for 22 hours or more, and whoever is in `dry`: `worn`. Then `dry` is emptied. `paceOf` has the price, work at 70 of 100. Somebody worn is drawn stooped.
4. **Whose bed.** At the `hour` that is 18 each town of the land gives out its beds and writes `beds`: first those who had one last night and are still there; then children; then the worn; then by health, lowest first; then by number. Whoever is left has none, and goes to the fire. From 18 to 21 a given bed is kept for its owner; after that whoever comes first may have it. Whoever is on a trip is given none.
5. **Those nobody is steering.** `next`, in this order:
   - They have a `trip`: null. Where they lie down is the trip's to say.
   - `offers.lead.keepsUp` says yes: null, until awake for 22 hours. Whoever is in the ranks of a squad is not asked at all; `lead` breaks it up at dusk.
   - The hardy, not worn, up to 500, 800 or 1,100 ticks past 19 by `offers.traits.level`: null, so that `work` may still give them something.
   - Dark and awake for 7 hours or more, or worn and awake for 22 hours or more at any time: to bed. By night `go`, `sleep`; by day `go`, `homes/rested`.
   - Else null, but see rule 10.
   Until the first two have met neither goes to lie where the other is nearer. Unless `night` has somebody sitting up by it, somebody grown first leaves the feeding of a fire with less than an hour in it to `hands`, or it would go out over everybody's sleep.
   The bed is their own if `cost` to it is 60,000 or less and, in the dark, the way there is dry, else another free one that near, of any town or none, else a little shelter with room, else the fire of `fireBy`, else the nearest light. At a fire they `go` to a cell of the ring 2 cells round it: eight places at distance 2 or 3, by `number % 8`, through `stand`. With no light anywhere, `night` has already made a camp.
   Whoever sat up for the fire is worn by then and lies down in the morning in any empty bed. They are up by noon.
6. **Whose it is.** What stands within 22 cells of `heartOf` a camp or a town belongs to the nearest of them; further off, to the camp of whoever ended it. A mark is worked on by the same, or by the camp of whoever marked it where nobody lives yet. **A sign** belongs to the nearest within 22 cells, and names it when it has no name; further off it begins another town there (`found`, no store, no name). Nobody lives in that one until somebody steered presses `homes/live`.
7. **Tasks**, for `work` to hand out. For each mark of the town, however many there are; `of` is what it takes. All rank 3, `trade: 'builder'` for the last, none in the dark.

   | Task | When | Steps | Hands |
   | --- | --- | --- | --- |
   | `homes/timber-<site>` | It is short of `of`, and the stores have some, of wood more than 4 | Go to the nearest store that has it, take two arms full, go to the site, put | What is missing or can be spared by the armful, 3 at most |
   | `homes/build-<site>-<k>`, `k` 0 to 3 | Something to build with lies there | Go to a place of their own about the site, `homes/build` for 2,400 ticks at most, a third of that after 15:00 | 1 each |

   A mark is built whether or not somebody is bedless. A mark that is only reached through the shallows gets no tasks. The stores keep 4 wood for the fire.
8. **Whose house.** At each `hour` anything of this part but a sign with `town: null`, or of a town with nobody left in it, joins the nearest town where somebody lives whose middle is within 22 cells and no farther than that of its own. So whoever comes to an empty place finds its houses theirs. A thing of nobody's also joins a town that was just founded there.
9. **Water.** Without a barrel everybody unsteered goes to the nearest bank once a day, from 8 to 12 on by their number, and drinks. Whoever is steered has the button, and is told at 16 (`homes/drink-yet`) if they have not. With a barrel at home, at the `hour` that is 19 everybody of the town who is in the land and has not drunk takes 1 water out of its barrels, each evening beginning with somebody else. Whoever has drunk nothing by then is in `dry` and wakes worn; not before `offers.life.met`, not on a town's first evening, and without a barrel not whoever is on a trip, in a squad on its way, down, or more than 1,500 ticks from water. How much is kept is `Town.keeps`, and carrying it is a task of `work`. No barrel comes by itself. The entry `homes/pour` `{ at }` is a plan with one `put`, offered with water in the arms or the cart within 2.4 cells of a barrel with room. Rank 1, before the `put` of `hands`.
10. **Nothing is begun by itself.** Marks are only ever made by whoever is steered.
11. **Closed:** all of it goes on by the hour. A night in the open takes health only where `canHurt` in `src/game/closed.ts` says so. Half a house stays half a house, and nothing falls down.
12. **Somebody alone** can build a house: 480 seconds of work, over as many days as they like. If everybody has died, houses and sites stay as they are, until somebody lives there again.
13. **The story's step.** From 18 to 6, for whoever is steered, awake, and up for seven hours, it is about the night and not about building: berries as long as there are too few meals for the morning (until 22), then a free bed, a shelter or a fire within reach, or sticks and a fire where there is none. Else, in `l0_0`, once `offers.life.met`, `goal` points to the first mark: `homes/go-on` when all that it still takes lies there, `homes/go-on-short` when only some of it does, else `homes/from-store` at a store that has it, else for sticks that nobody has `homes/to-bush` at the nearest bush, else `homes/to-stack` before the mark. All but the first say how much of what is missing. While somebody builds, `offers.homes.slow` says why it takes long: in the dark, tired, alone. Whoever is controlled and has water in the arms is shown the barrel first, `homes/to-barrel`. Nothing marked: null. Nothing waits for it.
14. **The morning says why.** Whoever is controlled and wakes worn has one line of news: no water, no sleep, the fire went out, or the bare ground. At 16, where somebody is controlled, one line says so if the barrel does not hold enough for the evening.


## Art

**Used:** `drawHouse` in `src/art-homes.ts` for the house and most of the building, `drawPerson` with `act: 'sleep'`, `'tired'`, `'dig'`, `'hammer'` and `drawBeam` in `src/art-people.ts`, `drawGood` for pails.
**Stages:** twelve pictures, one for each piece: stakes and a cord, two posts, four, the frame, battens, thatch in three rows, the roof, walls woven low and high, wet daub. The timber lies beside it, a beam for each load. When a piece drops in, the whole gives a little and dust comes out at its foot, more for the last; chips fly while somebody is at work. The page remembers when a piece came, not the rules.
Whoever sleeps in a house has `hide` from `person`. Smoke comes only while somebody is lying in it, and a pair of boots stands by the door for each of them. A rough house has holes in its thatch, a board over one and a prop against its wall. The door has one of four colours by the house's number.
**How somebody is known** before anything is opened: worn is bent over, `act: 'tired'`, standing and walking, with their load on the bent back; without a bed they carry it rolled up on their back; without water they hold an empty pail out, its dark mouth turned to be seen, or have it at their belt while their arms are full. With a backpack the roll is on top of it. Not to be seen yet: any of it on whoever pulls a cart, who is one picture with it, or sews a backpack. By a fire they lie on a mat, in the open on the ground, and shiver.
The barrel is dry with split staves, low, half or full. Each is a `Pic`, given as a `Stamp`. In the wide view a town's houses are only its size and its one light, and the page draws those.
**Small things** go up in as many steps as they have pieces, with the sticks or the wood for them beside. The shelter is a slope of leaves open to the front; whoever lies there is seen. The sign's board hangs crooked until there is a name. A basket is empty, part full with what is in it over the rim, or heaped and tied down when nothing more goes in; `life/store` is painted by `life`.
**Cards:** a house has its beds, whose they are and who is asleep; a site the pieces and the stack; a barrel its water and what goes at dusk; somebody worn or without a bed has it said; a town has its beds against its people.
Every state is on `sheet.tsx`, by day and by night, with its line of coverage.

## Checks (`homes.check.mjs`)

| Check | Fails when |
| --- | --- |
| A house by 1, 2 and 4 people, timber at hand | Not 9,600 ticks of work, give or take 1 in 100; four are under 3.5 times as fast as one |
| Four on a site with timber for 5 pieces | More than 5 are built, or a load is lost from the sum |
| Walk away at every piece and come back 10 days later, open and closed | `built` or the timber differs |
| Two people and two who join, a house marked for them and nobody steering, 100 valleys, 10 days | Fewer than 98 have a bed for each of them |
| A house ended by a beginner, by a good builder, and a rough one after `homes/sound`; the entry from a player, or for something else | Not 2, 3 and 3 beds; anything changes |
| Water for five of eight, 20 evenings, near and far | Other than three wake worn, somebody loses health by it, or a load is missing from the sum |
| A town whose last person goes, and one that is begun again in its place | Its houses are not theirs an hour later |
| 3 beds and 5 people, 20 nights, wood in the store | With `night` at 0 the check lays a fire with `to: -1`, and the watcher is looked at when both are in. Anybody loses health, more than one person a day is worn, or the watcher is not up by noon |
| Everybody by the table of rule 2, near and far | `woke`, `worn` or health differs |
| Steered, asleep, then somebody else is steered, then back | They got up, or are not paid at dawn |
| Two asleep in one house, twenty asleep at once | Either changes how long the other sleeps; more are in a house than it has beds |
| A plot in 200 valleys, for the first four houses | Fewer than 196 have one each, or one is on water, on a way, or on another house |
| The night on the page, all asleep | It takes over 12 seconds, or a thumb on the pad does not stop it |
| One of four builders is steered, and then left at it after dark | A fifth comes; or they build all night |
| What the button says of a sleep, and the morning's reason | The health said is not what is lost; a late or a long sleep is not called one; the wrong reason; part of a sleep by a fire is paid as one in a bed |
| Lying down from outside the door at night; the water at 16 | The bed is not offered before felling, or not reached; nothing is said of the water, or twice |
| Who gets a bed when there are 1 to 4 for six | Other than children, the worn, the weakest, by number |
| Four at a site whoever sent them; two who mark one spot at once; stakes taken out under somebody's hands | More than four, two sites, or somebody builds at nothing |
| The first day: one alone before the two have met, a shelter and a basket, 40 valleys | Either takes over 300 ticks to put together, cannot be marked with empty hands, or the basket is not the camp's store |
| Everything in `BUILDS` marked, filled and built by the buttons; a basket taken away with things and a tool in it | It becomes something else or somebody else's; the first basket is not `Town.store`, or the wooden store does not take its place; something that was in it is gone |
| A sign by the camp, one far off, names that are none, `homes/live` | It names or founds the wrong thing; nonsense changes a name; somebody else moves too |
| Two in a little shelter, and a third | They wake other than rested and one health better, the third is let in, it counts as a bed, or goes before a free one |
| 90 spots for small things in each of 20 valleys | `fits` and what is done differ, one stands on water, a way, a doorstep or another thing |
| A camp of two with a fire and no house or barrel, six days | Anybody goes without water on an evening |
| Six without a barrel, four days; one steered who does not drink, and then does | Somebody unsteered goes without; the steered one is not told, not tired, or tired after drinking |
| Four marks at once; thirty people for four days with nothing marked | Not all stand after 60 hours; anything of `homes` or a store is there that was not |
| A slice, a barrel and a mark from before | A house of theirs, twenty loads or a bed is lost |
| Eight who only stay in a town | More than three fetch water at once, or the store is left under 4 wood |
| A given bed; the fire by the store at dusk | Somebody else lies in it before 21; it goes out |
| By touch alone at 390 x 844, and by the keys alone at 1280 x 800: lay out, stack, build, lie down, draw and pour; two valleys and one, or `touch 30` | Any step has no button, the page complains, or whoever slept in the house wakes worn |

## Must not touch

The foundation, `src/art.ts`, any other art file. No fires fed and no torches: `night`. No number that people may not go over, no thirst, no upkeep, no rent, no house that must be bigger before something else may happen. Nobody arrives because a bed is free: that is `family`. Stone houses are a later matter.

**Every new house sets `shut` and `door`** (`src/game/land/house.ts`): its walls, and the cell where whoever sleeps in it lies down and wakes. `stand` answers with the door for any cell of the walls.

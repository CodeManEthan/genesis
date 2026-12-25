# Homes

What is common to all parts, and goes first where the two differ, is in [the beginning](../beginning.md).

Wave 1. Whatever stands somewhere is marked by whoever plays and put up piece by piece by whoever is near. A bed for everybody is the real limit on how many can live somewhere. Nothing forbids one more: they sleep by the fire, and it costs a little every night.

## What a player can do afterwards

Lie down in a house or by a fire and wake rested, or lie down in the open and wake sore. See at dusk who goes in and who sits down outside. Choose the spot for a
shelter, a basket, a store, a barrel, a sign, a house or a cart, bring what it takes and build it a piece at a time, alone or with whoever comes. Leave it half done for as long as they like. Open the plan while the world stands, draw a whole town with its roads and its fence, say what goes first, and see everybody build it. Have something taken down again. See a house sleep two, and one that a builder ends three. Drink at the river, or carry water up to a barrel in both arms.

## Files

Owns `src/game/parts/homes/` (`rules.ts`, `place.ts` for where something may stand and how a line runs, `plan.ts` for the plan, the order and the taking down, `words.ts`, `art.ts`, `art-lines.ts` (roads and fences, a line of cells as one net), `paint.ts`, `panel.tsx`, `sheet.tsx`), `scripts/game/homes.check.mjs` and `scripts/game/marks.check.mjs`.
**Reads:** the world, core, `src/game/building.ts`, `canHurt`, `offers.river.dry`, `offers.boar.minds`, `offers.work.can`, `offers.hands.fire` and `trees`, `offers.night.fireBy`, `offers.lead.keepsUp`, `offers.life.met`, `offers.traits.level`, `offers.jobs.makes`. **Offers:** `asleep(w, who)`: their first step is `sleep`, or the `homes/rested` of a morning's sleep. `beds(w, town)`: the sum of `beds` of the town's things in its own land. `bedless(w, town)`: its people less its beds, never under 0. A newborn counts. A house that is only reached through the shallows is no bed of the town's. `bedBy(w, who)`: the house with a free bed they would go to from where they are, or null. `shelterBy(w, who)`: the little shelter with room they would go to, or null. `atWork(w, town)`: the marks people work at now, in their order (rule 7), and the only list of them. `comesDown(w, x)`: what taking it away does (rule 19). For the page and its plan: `checkPlan`, `lineTo`, `lotOf`, `downOf`, `lineOf`, `canGo`, `closedBy`.
**Slice:** `{ beds: Record<PersonId, ThingId>; dry: Record<PersonId, 1>; thirsty: Record<PersonId, 1>; bad: Record<PersonId, 1>; drank: { day, who }; moving? }`: whose bed is whose, and nobody's who is gone (with the next tick, in a far land the next hour); who went without water last evening; who woke worn because of it, for the page only, until the next evening, 19; which of the hardy had a bad night last; who has drunk at the river today. All empty when it is missing. Who is asleep is read off their plan. Marks, roads and fences are things and nothing of them is in the slice.
**Version** 3. A save from before opens as it is: marks without an order go by their number, and no road or fence is there yet.

## Things and acts

| Kind | Where | What it is |
| --- | --- | --- |
| `homes/house` | A plot | `beds: 3` when it is sound, 2 when it is rough, `n: { grade }`, `light: { r: 3, to: -1 }` |
| `homes/site` | Where it was marked | A mark: `n: { what, built }` (without `what`, from before, a house), `holds` what was brought, `room` the room of the pieces that are not in yet: `fitsIn(x, of)` says how many are still to bring. For a house `shut` and `door` from the moment it is marked, so nobody is ever built in |
| | The same, for what is drawn or comes down | `n.first`: put first, the higher the earlier. A stretch of a road or a fence has `n.cells`, `n.line`, the same for all stretches of one drawn line, and for a fence `n.gates`. A mark to take something down has `n.down`, the thing, and `n.all`, the pieces to take out; `n.what` is then what it is |
| `homes/road` | A stretch of up to six cells | `way: { cells, pace, cart: 1, beast: 0 }`, `n: { cells, line }`, and `n.stone` 1 for the stones, which lie over the dirt road as a thing of their own |
| `homes/fence` | A stretch of up to six cells | `shut`: its cells but the gates; `bars`: the gates, which only animals cannot pass; `n: { cells, line, gates }` |
| `homes/shelter` | As marked | Two sleep in it as by a burning fire. No `beds` |
| `homes/sign` | As marked | Its town is `x.town` |
| `homes/barrel` | As marked | `holds` the town's water, `room` 40: twenty loads |
| `homes/forge` | One cell, as marked | 12 stone, 400 ticks a piece, neither rough nor good. `room` 12, `holds` iron and wood, `tools` that lie in it. When it is taken down, all of that lies on the ground there. What is done at it is in [iron](iron.md) |

**What it takes**, how long a piece is and what stands there in the end is one table, `BUILDS` in `src/game/building.ts`; [the beginning](../beginning.md) shows it. `per` is how much goes into one piece: two sticks for a fence, nothing for a dirt road, which is work alone. A road and a fence have one piece for each cell. **For a house** it takes a plot: a cell whose walls and door are all `.`, with no water and no shut cell within 2 cells, no standing tree within 1, more than 5 cells from every thing with beds, every other mark of a house and every `food/field`, more than 2 from any store or barrel, more than 4 from a fire, since whoever builds stands 2 cells from it, and where `fitsHouse` says that whoever could get by still can. Ground where trees have been felled will do as well.
**Anything smaller** takes one dry cell that is open and has no standing tree, a step from whatever else stands there, 3 cells from a fire, and off every way, doorstep and place, also of what is only marked or drawn. People walk round it, so it shuts nobody in.

| Act | Offered when | `on` | Ticks | Result, rank |
| --- | --- | --- | --- | --- |
| `homes/mark` | Always, for somebody grown: one offer for each of `BUILDS` that is not only for the plan (`plan`), `make: 'spot'`, `give.d` `{ what }`, its price in `cost`. It costs nothing to mark, and what is missing is no reason against it | The cell that was picked, sent as `at`; `data` is the number in `BUILDS` | 20 | A `homes/site`. Rank 8. `Part.fits(…, d)` says what is wrong with the ground: `homes/no-open`, `no-trees`, `no-near` or `no-way`. Asked again when it is done |
| `homes/build` | A site within 3.4 cells, a house within 5.6 with the last steps first, for somebody grown. Sent through `give`: a plan of piece after piece while there is something to build with, ended by any other order | The site | `piece` in `BUILDS` for each piece, a quarter of that to take one out, `trade: 'builder'` | `n.built` and 1, and the piece is paid. Rank 2 |
| `homes/draw` | Within 2 cells of water by the ground's letters, or of a `jobs/well`, with both arms empty and a barrel at home | Own cell, `own` | 60 | 1 water in the arms, 2 with a yoke. Rank 6 |
| `homes/drink` | The same places, once a day, for whoever has no barrel at home | Own cell, `own` | 40 | Not thirsty today. Rank 4 |
| `homes/take-away` | A basket, shelter, sign or barrel within 2.4 cells | It, `own` | 40 | `gone`. Half comes back, and the rest as rule 19 says. Only behind "More" |
| `homes/clear` | A site with `built` 0 | The site | 20 | `gone`, with all of its line that nobody has begun. What it held lies there as a heap. At a mark to take something down it means that the thing stays. Only behind "More" |
| `homes/rested` | Never; it is a morning's sleep | The bed or fire, `own` | 3,300 at anybody's pace | As rule 2 says. `data` is the day and the place, so that what was begun yesterday, or somewhere else, is not gone on with |

| Entry, through `Offer.give` (`homes/build` and `homes/pour` as well) | Offered | Answer |
| --- | --- | --- |
| `homes/plan` `{ land, put, away, keep, first }` | By the page, for any player: from anywhere, asleep or down as well | Everything at once, rule 15 |
| `homes/stack` `{ at }` | What it takes in the arms or on the cart, a site within reach (as for building) with room. What was put in is never offered as something to pick up. Rank 2 | A plan with one `put`, after the last steps where there are any |
| `homes/lie` `{ at }` | Dark, awake for 7 hours or more: a thing with a free bed within 4 cells, else a little shelter with room or a burning fire of 7 cells within 3, rank 4; else `at: null`, rank 8. From 20 to 6 the first is rank 1. Further away their own or the nearest free bed, else a shelter, else the fire, is offered as well, rank 6, or 3 from 20 on: they walk there and lie down. `worn` by day: the same, but never in the open | By night a plan with one `sleep`. By day one `homes/rested`. Not offered to whoever is asleep already, nor on a trunk over the river. The line says before it is chosen what a night in the open takes from this one, that a sleep by day is long, that a fire will go out, on the far bank that wolves are near as long as there are any, and that less than 4 hours of the night are left |
| `homes/name` `{ town, name }` | By the page, for a town with a sign: any player, from anywhere | `Town.name`, 1 to 40 letters |
| `homes/live` `{ at }` | By the sign of another town, or its store when it has none. Rank 9 | They live there from now on, and whoever they lead |
| `homes/move` `{ who, town }`, an entry | From the card of anybody grown, wherever whoever plays is | They belong to that town from now on: see 6a |

`ready` for `homes/build` is false while less than one piece takes lies there, so a piece waits for its load; the offer then has `whyNot: homes/needs-first`, and `homes/trees-first` at a road with trees on it. With four at it or on their way the offer has `whyNot: homes/elbows`, which says no number, and whoever nobody steers does something else.
A free bed is `beds` less everybody with a `sleep` or `rested` step for that thing in their plan. A thing with beds and `town: null` is anybody's.
A house is **12 wood and 12 pieces of 800 ticks**, 480 hand-seconds. Each piece pays its own load, so the stack shows what is left. With the last piece of anything `done` gives `pay`, `gone` for the mark and `thing` for what stands there. The first basket or store becomes `Town.store`; a wooden one takes that place from a basket. Its `grade` is what `offers.jobs.makes(w, who, 'homes/build')` says of whoever ends it, and the beds go by it. Up to four people work on one site; whoever finishes a piece begins the next.
An easy way to house somebody is a fire: a little wood and one tired person, every night. The hard way is a house, once. A long house for eight is a master builder's work and belongs to [jobs](jobs.md).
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
   The hardy are not worn after one bad night from level 5 on, only after the second in a row (`bad`), and at level 10 a night in the open takes no health from them.
   `woke` is `w.t`. Whoever has `hunger` 1 or more mends nothing. Slept for less: nothing changes.
3. **Worn.** At `dawn`, after rule 2: whoever has been awake for 22 hours or more, and whoever is in `dry`: `worn`. Then `dry` is emptied. `paceOf` has the price, work at 70 of 100. Somebody worn is drawn stooped.
4. **Whose bed.** At the `hour` that is 18 each town of the land gives out its beds and writes `beds`: first those who had one last night and are still there; then children; then the worn; then by health, lowest first; then by number. Whoever is left has none, and goes to the fire. From 18 to 21 a given bed is kept for its owner; after that whoever comes first may have it. Whoever is on a trip is given none.
5. **Those nobody is steering.** `next`, in this order:
   - They have a `trip`: null. Where they lie down is the trip's to say.
   - `offers.lead.keepsUp` says yes: null, until awake for 22 hours. Whoever is in the ranks of a squad is not asked at all; `lead` breaks it up at dusk.
   - The hardy, not worn, up to 500 to 1,100 ticks past 19 by `offers.traits.level`: null, so that `work` may still give them something.
   - Dark and awake for 7 hours or more, or worn and awake for 22 hours or more at any time: to bed. By night `go`, `sleep`; by day `go`, `homes/rested`.
   - Else null, but see rule 10.
   Until the first two have met neither goes to lie where the other is nearer. Unless `night` has somebody sitting up by it, somebody grown first leaves the feeding of a fire with less than an hour in it to `hands`, or it would go out over everybody's sleep.
   The bed is their own if `cost` to it is 60,000 or less and, in the dark, the way there is dry, else another free one that near, of any town or none, else a little shelter with room, else the fire of `fireBy`, else the nearest light. At a fire they `go` to a cell of the ring 2 cells round it: eight places at distance 2 or 3, by `number % 8`, through `stand`. With no light anywhere, `night` has already made a camp.
   Whoever sat up for the fire is worn by then and lies down in the morning in any empty bed. They are up by noon.
6. **Whose it is.** What stands within 22 cells of `heartOf` a camp or a town belongs to the nearest of them; further off, to the camp of whoever ended it. A mark is worked on by the same, or by the camp of whoever marked it where nobody lives yet. **A sign** belongs to the nearest within 22 cells, and names it when it has no name; further off it begins another town there (`found`, no store, no name). Nobody lives in that one until somebody steered presses `homes/live`.
   **6a. Moving to another town.** `movesOf(w, who)` gives every other town of the land that has a sign, with the words of the button and why it is gray: down, out with a group, or no way there with dry feet. The last one of a town can go, and the button says so. `homes/move` is refused for the same reasons, for a child, and for whoever another player steers. They belong there at once, and the bed they had is free. `moving` in the slice says who is on the way and from where, and is left out while nobody is.
   By day they go by the nearest store of the town they leave, put down what is not food, and take as many meals as they can hold of what is over two days of meals for those who stay, less what others on their way out are about to take. Then they walk, and only when they are there before dark; else they wait for the morning. A cart is left standing. Tools, skills and what they are becoming stay theirs. Children follow at the next dawn as `family` has it. Told to walk elsewhere, whoever is played goes on being on the way until they are within 6 cells of the middle of the town, and goes there when nobody plays them.
7. **The order, and the tasks.** A town may have any number of marks. People work only at those that `atWork` gives, and what is brought, gathered and built, and what the story speaks of, follows from it.
   - **The order:** what was put first, the last one put first leading; then by number, which is the order they were marked in.
   - **So many at once:** three, and one more for every four grown people.
   - **Put first means first.** While something that was put first is in the list, nothing behind it is begun until it stands. A road or a fence is put first as a whole, and its stretches go together.
   - **Passed over**, and the next one takes its place: a mark whose good is not there for one piece and cannot be had (`offers.work.can`: no store, no heap of theirs and no place by the town has any), one on the other bank with no dry way there, and one where the boar minds. It has its turn as soon as that is over.

   Tasks for each of these marks, for `work` to hand out; `of` is what it takes. All rank 3, `trade: 'builder'` but for the carrying, none in the dark.

   | Task | When | Steps | Hands |
   | --- | --- | --- | --- |
   | `homes/fell-<site>-<tree>` | A dirt road with trees on it; nothing else is done at it until they are cut | Go to the tree, `hands/fell`, with an axe. The wood lies there as from any tree | 1 each, four trees at once |
   | `homes/timber-<site>` | It is short of `of`, and the stores have some, of wood more than 4 | Go to the nearest store that has it, take two arms full, go to the site, put | What is missing or can be spared by the armful, 3 at most |
   | `homes/build-<site>-<k>`, `k` 0 to 3 | Something to build with lies there, or it takes nothing but work, as a dirt road and all taking down | Go to a place of their own about the site, along a line one at every second cell, `homes/build` for 2,400 ticks at most, a third of that after 15:00 | 1 each |

   A mark is built whether or not somebody is bedless. The stores keep 4 wood for the fire.
8. **Whose house.** At each `hour` anything of this part but a sign with `town: null`, or of a town with nobody left in it, joins the nearest town where somebody lives whose middle is within 22 cells and no farther than that of its own. So whoever comes to an empty place finds its houses theirs. A thing of nobody's also joins a town that was just founded there.
9. **Water.** Without a barrel everybody unsteered goes to the nearest bank once a day, from 8 to 12 on by their number, and drinks. Whoever is steered has the button, and is told at 16 (`homes/drink-yet`) if they have not. With a barrel at home, at the `hour` that is 19 everybody of the town who is in the land and has not drunk takes 1 water out of its barrels, each evening beginning with somebody else. Whoever has drunk nothing by then is in `dry` and wakes worn; not before `offers.life.met`, not on a town's first evening, and without a barrel not whoever is on a trip, in a squad on its way, down, or more than 1,500 ticks from water. How much is kept is `Town.keeps`, and carrying it is a task of `work`. No barrel comes by itself. The entry `homes/pour` `{ at }` is a plan with one `put`, offered with water in the arms or the cart within 2.4 cells of a barrel with room. Rank 1, before the `put` of `hands`.
10. **Nothing is begun by itself.** Marks are only ever made by whoever plays: by the person they steer, or on the plan. No road forms by itself where people walk.
11. **Closed:** all of it goes on by the hour. A night in the open takes health only where `canHurt` in `src/game/closed.ts` says so. Half a house stays half a house, and nothing falls down.
12. **Somebody alone** can build a house: 480 seconds of work, over as many days as they like. If everybody has died, houses and sites stay as they are, until somebody lives there again.
13. **The story's step.** From 18 to 6, for whoever is steered, awake, and up for seven hours, it is about the night and not about building: berries as long as there are too few meals for the morning (until 22), then a free bed, a shelter or a fire within reach, or sticks and a fire where there is none. Else, in `l0_0`, once `offers.life.met`, `goal` points to the first mark at work that is neither a road, a fence nor something that comes down: `homes/go-on` when all that it still takes lies there, `homes/go-on-short` when only some of it does, else `homes/from-store` at a store that has it, else for sticks that nobody has `homes/to-bush` at the nearest bush, else `homes/to-stack` before the mark. All but the first say how much of what is missing. While somebody builds, `offers.homes.slow` says why it takes long: in the dark, tired, alone. Whoever is controlled and has water in the arms is shown the barrel first, `homes/to-barrel`. Nothing marked: null. Nothing waits for it.
14. **The morning says why.** Whoever is controlled and wakes worn has one line of news: no water, no sleep, the fire went out, or the bare ground. At 16, where somebody is controlled, one line says so if the barrel does not hold enough for the evening.
15. **The plan.** It is drawn while the world stands, and sent as one entry, `homes/plan`; nobody walks there for it. What can be drawn: a shelter, a house, a store, a barrel, a campfire, a sign, a road and a fence. A basket and a cart stay on the Make page.
   - `put` is what is new, each with its spot or its cells. `away` is what is not wanted: a mark nobody has begun is gone at once and what was brought lies there; what stands or is half built gets a mark to be taken down. `keep` calls that off again, and what was taken out of it by then is in it as before. `first` is what goes before everything else, the last one leading: a mark, something that comes down, or a piece of this plan by its place in `put`.
   - **`checkPlan` is the one rule for what fits**, for the page while it is drawn and for the entry when it is sent: each piece against the land, against what stands and is marked, and against the pieces before it. A piece that does not fit is left out, with a reason, and the rest stands. A thing is measured as if all that is marked stood already, so nobody is built in by a house and a fence that are drawn one after the other.
   - One entry takes 100 pieces and 400 cells of roads and fences at most. What comes after that is left out.
   - Each piece belongs to the nearest town where people live, within 22 cells, else to that of whoever plays, else to the first of the land. Nonsense gives `[]`.
16. **Roads.** A road goes from cell to cell along `u` or `v`, over open ground, woods, marsh and the little obstacle; not over water, not over whatever stands or is marked, not over a place, and not on the boar's ground. `lineTo` draws it on to a cell round what is in the way, at most 16 cells out of its way. It is cut into stretches of six cells, each a mark of its own, and a stretch is a way only when all of it is done.
   - **Dirt first**: work and nothing else, and before it the trees on its cells, by somebody with an axe. People and carts go over it at 125 of 100, also where the ground was shut to carts.
   - **Stones** are the same road drawn once more over a dirt one that stands: one stone for each cell, at 150. Drawn over a road that is only marked, or over stones, it gives nothing (`homes/no-same`). Taken away, earth and the stones that lie along it go together; stones that are only marked are erased and leave the earth. Where two roads only cross they stay two.
17. **Fences.** A fence runs as a road does, but goes round trees and never through one. It crosses a road and does not run along it. Its cells are `shut` to everybody from the moment the stretch stands; the mark shuts nothing. Whoever stands on one of them then is put a step beside it.
   - **Gates** (`bars`) let people and carts through and no animal. There is one wherever a road crosses, whichever of the two was there first, also in a fence that stands. Where the fence would cut somebody off from ground they could walk to before, and no road goes through, one cell that opens it again is a gate: of those the nearest to the middle of the camp that lets a cart through to the most ground, else the nearest for feet. Shallows are no way out; at a corner that may be two or three cells in a row. A fence with a gap gets none for that. A gate stays one when its road is taken up.
   - **Closed** is a fence when there is ground that no animal gets to, of six cells or more, or smaller with the fence on all its sides, from the rest of the land. Water and rock close it as well as sticks do, and so does another fence that touches it, corner to corner too. `checkPlan` gives the cells inside (`shut`), or null and the two ends when there is a gap.
18. **The other bank.** Something can be drawn there only while a dry way leads to it, a trunk or a bridge (`homes/no-dry`). When that way is gone the mark stays and waits. A road or a fence lies on one bank and does not cross the river.
19. **Taking down.** Whoever is told to takes out piece after piece, each in a quarter of the time it took to put in, and until the last one is out it is what it was: people sleep in the house and use the store. Then it is gone, and **half of what was built in** lies there, rounded down, once for all the stretches of a line that go together. A half-built mark gives half of the pieces that are in, and what lay beside it whole. What a store held lies there as a heap with its tools beside it. By hand, where that is offered (a basket, a shelter, a sign, a barrel, a campfire), the same comes back. A road or a fence goes as a whole, a road with its stones. Until it is gone no line of its own sort is drawn over it (`homes/no-near`), and a fence that comes down closes nothing on the plan. When it was `Town.store` the next one is, a wooden one before a basket, then the nearest, or none.
20. **A campfire on the plan** is built from four sticks like anything else, and burns when it stands: a `hands/fire` like one that is lit by hand, and it goes out like one.

## Art

**Used:** `drawHouse` in `src/art-homes.ts` for the house and most of the building, `drawPerson` with `act: 'sleep'`, `'tired'`, `'dig'`, `'hammer'` and `drawBeam` in `src/art-people.ts`, `drawGood` for pails.
**Stages:** twelve pictures, one for each piece: stakes and a cord, two posts, four, the frame, battens, thatch in three rows, the roof, walls woven low and high, wet daub. The timber lies beside it, a beam for each load. When a piece drops in, the whole gives a little and dust comes out at its foot, more for the last; chips fly while somebody is at work. The page remembers when a piece came, not the rules.
Whoever sleeps in a house has `hide` from `person`. Smoke comes only while somebody is lying in it, and a pair of boots stands by the door for each of them. A rough house has holes in its thatch, a board over one and a prop against its wall. The door has one of four colours by the house's number.
**How somebody is known** before anything is opened: worn is bent over, `act: 'tired'`, standing and walking, with their load on the bent back; without a bed they carry it rolled up on their back; without water they hold an empty pail out, its dark mouth turned to be seen, or have it at their belt while their arms are full. With a backpack the roll is on top of it. Not to be seen yet: any of it on whoever pulls a cart, who is one picture with it, or sews a backpack. By a fire they lie on a mat, in the open on the ground, and shiver.
The barrel is dry with split staves, low, half or full. Each is a `Pic`, given as a `Stamp`. In the wide view a town's houses are only its size and its one light, and the page draws those.
**Small things** go up in as many steps as they have pieces, with the sticks or the wood for them beside. The shelter is a slope of leaves open to the front; whoever lies there is seen. The sign's board hangs crooked until there is a name. A basket is empty, part full with what is in it over the rim, or heaped and tied down when nothing more goes in; `life/store` is painted by `life`.
The forge is a hearth of rough stones with an anvil before it: iron and wood that lie in it are seen, and it is lit while somebody works at it.
**Cards:** a house has its beds, whose they are and who is asleep; a site the pieces and the stack; a barrel its water and what goes at dusk; somebody worn or without a bed has it said; a town has its beds against its people.
Every state is on `sheet.tsx`, by day and by night, with its line of coverage.

## Checks (`homes.check.mjs`)

| Check | Fails when |
| --- | --- |
| A house by 1, 2 and 4 people, timber at hand | Not 9,600 ticks of work, give or take 1 in 100; four are under 3.5 times as fast as one |
| Four on a site with timber for 5 pieces | More than 5 are built, or a load is lost from the sum |
| Walk away at every piece and come back 10 days later, open and closed | `built` or the timber differs |
| Two people and two who join, a house marked for them and nobody steering, 100 valleys, 10 days | Fewer than 98 have a bed for each of them |
| A house ended by somebody else, by a builder by profession, and a rough one after `homes/sound`; the entry from a player, or for something else | Not 2, 3 and 3 beds; anything changes |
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

**The plan** has a file of its own, `marks.check.mjs`; [testing](../testing.md) says how to run its long rows.

| Check | Fails when |
| --- | --- |
| Nine marks and two of them put first, by 4, 8 and 12 people | More are begun than rule 7 allows, or anything before what was put first stands; the order is not first, then number |
| Half built and to come down; an erased house drawn again; the last wood; wood only over the river; put first while others are on the way | Somebody builds on, the spot stays red, the wood for the fire counts, somebody wades with it, or a later mark is begun |
| A fence at the shallows, a very small one; a road with stones taken away; fire, post, well and young tree on a road | No gate, a gap that is none, stones that stay, or something that stands on a road |
| No stones to be had; a log that goes | The mark holds up the others, or is not taken up again once it can be |
| A plan from a player who is down, asleep, or up at night; the same log again; nonsense | It waits for somebody, two things stand on one spot, the world differs, or nonsense does anything |
| Over 100 pieces, over 400 cells | One more is taken, or one that is allowed is not |
| A road through the woods, near and far; stones over it | It is laid before the trees are cut, is no way of 125 and then 150 for people and carts, or is one when half is done; six cells take other than six stones |
| The same walk near and far along a road | One of them gets more than one length further in five hours |
| A fence and a road, drawn in every order and one of them standing | No gate at the crossing, an animal gets through it, or a person or a cart does not; a gap is taken for closed |
| People in and about a fence while it is built | Somebody is shut in, or stands in it |
| Ten kinds taken down by order, and by hand where that is offered | Other than half comes back, or the work is not a quarter; it is gone before the last piece |
| A mark that is erased, one half built, one let stand; the first store; all of a line | A load is lost, the store is gone before its last piece, or part of a line stays |
| A campfire; the story beside a road and something that comes down | It does not burn; the line at the top sends somebody to the road |
| `forty`, `watched`: a town of about forty marks | It does not stand in forty days, somebody cannot get to the store, a load is lost, or more go hungry than without it |

## Must not touch

The foundation, `src/art.ts`, any other art file. No fires fed and no torches: `night`. No number that people may not go over, no thirst, no upkeep, no rent, no house that must be bigger before something else may happen. Nobody arrives because a bed is free: that is `family`. Stone houses are a later matter.

**Every new house sets `shut` and `door`** (`src/game/land/house.ts`): its walls, and the cell where whoever sleeps in it lies down and wakes. `stand` answers with the door for any cell of the walls.

# Homes

Wave 1. A bed for everybody is the real limit on how many can live somewhere. Nothing forbids one more: they sleep by the fire, and it costs a little every night. Beside the store stands a barrel, and somebody has to fill it.

## What a player can do afterwards

Lie down in a house or by a fire and wake rested, or lie down in the open and wake sore. See at dusk who goes in and who sits down outside. Choose the spot for a
house, stack timber there and build it a piece at a time, alone or with whoever comes. Leave it half done for as long as they like. See a beginner's house sleep two and a good builder's three. Carry water up from the river in both arms.

## Files

Owns `src/game/parts/homes/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/homes.check.mjs`.
**Reads:** the world, core, `offers.river.dry`, `offers.night.fireBy`, `offers.lead.keepsUp`, `offers.food.fields`, `offers.life.met`, `offers.traits.level`, `offers.jobs.makes`. **Offers:** `asleep(w, who)`: their first step is `sleep`, or the `homes/rested` of a morning's sleep. `beds(w, town)`: the sum of `beds` of the town's things in its own land. `bedless(w, town)`: its people less its beds, never under 0. A newborn counts. A house that is only reached through the shallows is no bed of the town's. `bedBy(w, who)`: the house with a free bed they would go to from where they are, or null.
**Slice:** `{ beds: Record<PersonId, ThingId>; dry: Record<PersonId, 1>; thirsty: Record<PersonId, 1>; bad: Record<PersonId, 1>; spots: Record<TownId, Cell>; not: [LandId, Cell][] }`: whose bed is whose, and nobody's who is gone (with the next tick, in a far land the next hour); who went without water last evening; who woke worn because of it, for the page only, until the next evening, 19; which of the hardy had a bad night last; where each town's next house would go, -1 when there is no room; the last twelve places where stakes were taken out, which a town does not choose again by itself. All empty when it is missing. Who is asleep is read off their plan.

## Things and acts

| Kind | Where | What it is |
| --- | --- | --- |
| `homes/house` | A plot | `beds: 3` when it is sound, 2 when it is rough, `n: { grade }`, `light: { r: 3, to: -1 }`. The first one is made by `life/begin`, has no `grade` and is sound |
| `homes/site` | A plot | `holds` its timber, `n: { built: 0 to 11 }`, `room`: 12 less what is built. `shut` and `door` from the moment it is laid out, so nobody is ever built in |
| `homes/barrel` | `stand` of a cell beside the store | `holds` the town's water, `room: 20`. One for each town, and one more for every twenty people |

**A plot** is a cell whose walls and door are all `.`, with no water and no shut cell within 2 cells, no standing tree within 1, more than 5 cells from every thing with beds, every site and every `food/field`, more than 2 from any store or barrel, more than 4 from a fire, since whoever builds stands 2 cells from it, and where `fitsHouse` says that whoever could get by still can. By hand, ground where trees have been felled will do as well.

| Act | Offered when | `on` | Ticks | Result, rank |
| --- | --- | --- | --- | --- |
| `homes/mark` | Always, for somebody grown, `make: 'spot'`; `homes/laid` while a house of that town is begun already; not on a road, and not within 5 cells of a long house that is begun | The cell that was picked, sent as `at`; own cell without it. It has to be on a plot, within 14 cells of the `at` of a town whose store is a dry walk away (`offers.river.dry`), or within 6 of a burning fire if no town is that near, else `homes/no-fire` | 20 | A `homes/site` for the nearest such town, or `town: null`. Rank 8, or 3 where beds are short. `Part.fits` says what is wrong with the ground: `homes/no-open`, `no-trees`, `no-near` or `no-way`. Whether there is a site already is asked again when it is done |
| `homes/build` | A site within 3.4 cells, for somebody grown. Sent through `give`: a plan of piece after piece while there is timber, ended by any other order | The site | 800 a piece, `trade: 'builder'` | `n.built` and 1, and the piece's wood is paid. Rank 2 |
| `homes/draw` | Within 2 cells of water by the ground's letters, or of a `jobs/well`, with both arms empty | Own cell, `own` | 60 | 1 water in the arms, 2 with a yoke. Rank 6 |
| `homes/clear` | A site with `built` 0 | The site | 20 | `gone`. What it held lies there as a heap. Rank 9 |
| `homes/rested` | Never; it is a morning's sleep | The bed or fire, `own` | 3,300 at anybody's pace | As rule 2 says. `data` is the day and the place, so that what was begun yesterday, or somewhere else, is not gone on with |

| Entry, through `Offer.give` (`homes/build` and `homes/pour` as well) | Offered | Answer |
| --- | --- | --- |
| `homes/stack` `{ at }` | Wood in the arms, a site within reach (3.4 cells, as for building) with room. Rank 2 | A plan with one `put` |
| `homes/lie` `{ at }` | Dark, awake for 7 hours or more: a thing with a free bed within 4 cells, or a burning fire of 7 cells within 3, rank 4; else `at: null`, rank 8. From 20 to 6 the first is rank 1. Further away their own or the nearest free bed, else the fire, is offered as well, rank 6, or 3 from 20 on: they walk there and lie down. `worn` by day: the same, a bed or a fire only | By night a plan with one `sleep`. By day one `homes/rested`. Not offered to whoever is asleep already, nor on a trunk over the river. The line says before it is chosen what a night in the open takes from this one, that a sleep by day is long, that a fire will go out, on the far bank that wolves are near as long as there are any, and that less than 4 hours of the night are left |

`ready` for `homes/build` is false while there is no timber on the stack, so a piece waits for its load; the offer then has `whyNot: homes/needs-timber`. With four at it or on their way the offer has `whyNot: homes/elbows`, which says no number, and whoever nobody steers does something else.
A free bed is `beds` less everybody with a `sleep` or `rested` step for that thing in their plan. A thing with beds and `town: null` is anybody's.
A house is **12 loads and 12 pieces of 800 ticks**, 480 hand-seconds. Each piece pays its own load, so the stack shows what is left. With the twelfth `done` gives `pay`, then `gone` for the site and `thing` for the house, same place, same town. Its `grade` is what `offers.jobs.makes(w, who, 'homes/build')` says of whoever ends it, and the beds go by it. Up to four people work on one site; whoever finishes a piece begins the next.
An easy way to house somebody is a fire: 3 loads and one tired person, every night. The hard way is a house, once. A long house for eight is a master's work and belongs to [jobs](jobs.md).
**Making a rough house sound** is `jobs/mend`. When it is done `jobs` sends the entry `homes/sound`, `d` the thing, from `u0` only: `grade` `'sound'`, `beds: 3`. For anything but a rough house it gives `[]`.

## Rules

1. **Asleep** is a `sleep` step with `at` the house, the fire or null. The foundation ends it at 6, for everybody. A steered sleeper who walks is up, and nothing is gained. If the player leaves a sleeper, they sleep on. Whoever sleeps by day is at `homes/rested`, so the page shows how far it is and a way to stop.
2. **Rest is paid at `dawn`**, near and far alike, to whoever is at a `sleep` step that has lasted 4 hours or more (`plan.gone` 240,000 or more). `homes/rested` pays the row of its bed or fire by day.

   | Slept | Then |
   | --- | --- |
   | In a bed | `woke`, not worn, 2 health |
   | By a fire that still burns, or went out within the hour | `woke`, not worn, 1 health |
   | By a fire that went out before that | `woke`, worn |
   | In the open | `woke`, worn, 1 health lost (`homes/cold-night`); the adventurous lose 2, as with every hurt |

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
   Until the first two have met neither lies down on the other's side. Unless `night` has somebody sitting up by it, somebody grown first leaves the feeding of a fire with less than an hour in it to `hands`, or it would go out over everybody's sleep.
   The bed is their own if `cost` to it is 60,000 or less and, in the dark, the way there is dry, else another free one that near, of any town or none, else the fire of `fireBy`, else the nearest light. At a fire they `go` to a cell of the ring 2 cells round it: eight places at distance 2 or 3, by `number % 8`, through `stand`. With no light anywhere, `night` has already made a camp.
   Whoever sat up for the fire is worn by then and lies down in the morning in any empty bed. They are up by noon.
6. **Which spot a town takes** when nobody has marked one: the nearest cell to the store, 4 to 14 cells away, that is a plot with a `cost` under 100,000, not right below the store, where the house would hide it, and not where stakes were taken out; first of all one with no tree before it that would hide the house. None: again with ground whose trees are down, and then up to 22 cells away. Still none: it builds nothing, says `homes/no-room` once, and looks again each morning. `hour` looks and writes it in `spots`.
7. **Tasks**, for `work` to hand out. All rank 3, `trade: 'builder'` for the last, none in the dark.

   | Task | When | Steps | Hands |
   | --- | --- | --- | --- |
   | `homes/mark-<town>` | Bedless, no site | Go, `homes/mark` | 1 |
   | `homes/timber-<site>` | The site has under 12, the store over 4 wood | Go to the store, take 2, go to the site, put | Half of what is missing or can be spared, 3 at most |
   | `homes/build-<site>-<k>`, `k` 0 to 3 | Timber on the stack | Go to a place of their own about the site, `homes/build` up to three times, once after 15:00 | 1 each |

   A marked site is built whether or not somebody is bedless. A town marks no second site while it has one. The store keeps 4 wood for the fire.
8. **Whose house.** At each `hour` a house, site or barrel with `town: null`, or of a town with nobody left in it, joins the nearest town where somebody lives whose `at` is within 14 cells and no farther than that of its own. So whoever comes to an empty place finds its houses theirs. A thing of nobody's also joins a town that was just founded there.
9. **Water.** At the `hour` that is 19 everybody who lives in a town of that land and is in the land takes 1 water out of its barrels, each evening beginning with somebody else, so that it is not always the same who find it empty: one `goods` for each barrel. Whoever gets none is in `dry` and wakes worn. Not before `offers.life.met`, and not on a town's first evening. There is no other price and no bar for it. How much is kept is `Town.keeps`, and carrying it is a task of `work`. Barrels are set at the `hour`, when there are too few. A load fills both arms, and is poured in by a plan with one `put`: the entry `homes/pour` `{ at }`, offered with water in the arms or the cart within 2.4 cells of a barrel. Rank 1, before the `put` of `hands`.
10. **Until `work` lands** (`w.rules.work` is 0) `next` gives the tasks of rule 7 itself, and one trip for water while a barrel holds less than 1 for each person: by day, own town, at most two people at once, counted by `Plan.slot` over `peopleOf(w, town)`, before `hands` is asked. Until 15:00, while the store has fewer than two meals a head, food comes first.
11. **Closed:** all of it goes on by the hour, but a night in the open takes no health: this part's own choice, `OPEN_NIGHT` in `rules.ts`, and it may change. Half a house stays half a house, and nothing falls down.
12. **Somebody alone** can build a house: 480 seconds of work, over as many days as they like. If everybody has died, houses and sites stay as they are, until somebody lives there again.
13. **The story's step.** In `l0_0`, once `offers.life.met` and while a town there has somebody bedless, `goal` answers `homes/roof` at the spot the town would take, or before its site; for a house at which wood lies or is built already `homes/go-on`, whether or not a bed is short, and it goes before the next place of the story (`Goal.now`); without timber on the stack `homes/from-store` at the store, or `homes/to-stack` before the site. Whoever is controlled and has water in the arms is shown the barrel first, `homes/to-barrel`. Else null. Nothing waits for it.
14. **The morning says why.** Whoever is controlled and wakes worn has one line of news: no water, no sleep, the fire went out, or the bare ground. At 16, where somebody is controlled, one line says so if the barrel does not hold enough for the evening.

One person too many costs about 230 seconds each night, in a lost morning and wood. A house pays that back in roughly two and a half nights (worked out from the numbers, not measured).

## Art

**Used:** `drawHouse` in `src/art-homes.ts` for the house and most of the building, `drawPerson` with `act: 'sleep'`, `'tired'`, `'dig'`, `'hammer'` and `drawBeam` in `src/art-people.ts`, `drawGood` for pails.
**Stages:** twelve pictures, one for each piece: stakes and a cord, two posts, four, the frame, battens, thatch in three rows, the roof, walls woven low and high, wet daub. The timber lies beside it, a beam for each load. When a piece drops in, the whole gives a little and dust comes out at its foot, more for the last; chips fly while somebody is at work. The page remembers when a piece came, not the rules.
Whoever sleeps in a house has `hide` from `person`. Smoke comes only while somebody is lying in it, and a pair of boots stands by the door for each of them. A rough house has holes in its thatch, a board over one and a prop against its wall. The door has one of four colours by the house's number.
**How somebody is known** before anything is opened: worn is bent over, `act: 'tired'`, standing and walking, with their load on the bent back; without a bed they carry it rolled up on their back; without water they hold an empty pail out, its dark mouth turned to be seen, or have it at their belt while their arms are full. With a backpack the roll is on top of it. Not to be seen yet: any of it on whoever pulls a cart, who is one picture with it, or sews a backpack. By a fire they lie on a mat, in the open on the ground, and shiver.
The barrel is dry with split staves, low, half or full. Each is a `Pic`, given as a `Stamp`. In the wide view a town's houses are only its size and its one light, and the page draws those.
**Cards:** a house has its beds, whose they are and who is asleep; a site the pieces and the stack; a barrel its water and what goes at dusk; somebody worn or without a bed has it said; a town has its beds against its people.
Every state is on `sheet.tsx`, by day and by night, with its line of coverage.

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
| The night on the page, all asleep | It takes over 12 seconds, or a thumb on the pad does not stop it |
| One of four builders is steered, and then left at it after dark | A fifth comes; or they build all night |
| What the button says of a sleep, and the morning's reason | The health said is not what is lost; a late or a long sleep is not called one; the wrong reason; part of a sleep by a fire is paid as one in a bed |
| Lying down from outside the door at night; the water at 16 | The bed is not offered before felling, or not reached; nothing is said of the water, or twice |
| Who gets a bed when there are 1 to 4 for six | Other than children, the worn, the weakest, by number |
| Four at a site whoever sent them; two who lay out at once; stakes taken out under somebody's hands | More than four, two sites, or somebody builds at nothing |
| Eight who only stay in a town | More than three fetch water at once, or the store is left under 4 wood |
| A given bed; the fire by the store at dusk; 222 people | Somebody else lies in it before 21; it goes out; fewer than 12 barrels |
| By touch alone at 390 x 844, and by the keys alone at 1280 x 800: lay out, stack, build, lie down, draw and pour; two valleys and one, or `touch 30` | Any step has no button, the page complains, or whoever slept in the house wakes worn |

## Must not touch

The foundation, `src/art.ts`, any other art file. No fires fed and no torches: `night`. No number that people may not go over, no thirst, no upkeep, no rent, no house that must be bigger before something else may happen. Nobody arrives because a bed is free: that is `family`. Stone houses are a later matter.

**Every new house sets `shut` and `door`** (`src/game/land/house.ts`): its walls, and the cell where whoever sleeps in it lies down and wakes. `stand` answers with the door for any cell of the walls.

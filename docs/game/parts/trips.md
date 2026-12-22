# Trips

Wave 5. A new town, a mountain, a visit, a gathering for a fight: people go somewhere together, and have to eat and sleep on the way. All of these are one thing here, a **trip**: who goes, who leads, and where. Everything else is a choice made on the road.

## What a player can do afterwards

Tap a leader, zoom out until the place is on the screen, and say "there". See who would go and what they do at home now, what they carry, and how much food they eat in a day. Then go, or be somebody else and let them walk.
At dusk look at the sky and choose: a fire, a shelter of branches, the tents, or nothing. Run low, and stop to hunt. Leave a store and a few roofs behind, and find them again on the way back. Have three towns meet in one valley, and walk out with two hundred.

## Files

Owns `src/game/parts/trips/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/trips.check.mjs`.
**Reads:** the world, core (`tables`, `bears`, `still`), the survey; `offers.lead.group` and `mayLead`, `offers.night.fireBy`, `offers.homes.asleep`, `offers.river.crossings`, `offers.trades.skill`.
**Offers:** `crew(w, trip)`: everybody with that `trip`, by number. `food(w, trip)`: `has`, the food in their arms and in things of the trip; `day`, one for each of them and one more for every two who pull. `weather(w, land, t)`: rule 7. `slept(w, who)`: rule 8, null for whoever has no trip.
**Slice:** `{ been: Record<PersonId, Record<LandId, number>>; last: Record<TripId, Night> }`, begins as `{ been: {}, last: {} }`. `been`: how many days somebody took to a land, the last time. `type Night = 'fire' | 'branches' | 'branches+fire' | 'tents' | 'tents+fire' | 'nothing'`.
**On `Trip.n`:** `days`, `low` (the day the leader spoke of food, else -1), `camp` (the cell of tonight's stop, or -1), `night` (tonight's choice or `''`), `asked` (the day the choice was asked for), `next` (who takes over, a person or `''`).

## Things

| Kind | Where | What it is |
| --- | --- | --- |
| `trips/tent` | An open `.` cell of the camp | Two loads of hide, put up. `n: { sleeps: 4 }`, the trip's |
| `trips/branches` | Within 3 cells of a `w` cell | A roof of what grows there. `n: { sleeps: 4, day }`, nobody's. Gone at the dawn 12 days after |
| `trips/store` | A camp or a stop | `holds`, no `room`. The trip's while it is there, nobody's afterwards |

A fire is `hands/fire`, with `trip` set by `own`.

## Entries and acts

"Me" is whoever the entry's player steers. Every one of them can be taken back by another.

| Entry | Needs | Result |
| --- | --- | --- |
| `trips/begin` `{ who, land, at }` | I am not on a trip. `who` are people of mine: me, and anybody in the line of `lead.group` below me, however deep. An open cell of a known land, or the way at the edge of what is known: going to see is a trip too. Children under 5 go with a parent who goes | `trip`, me the leader, `stage` `meet` if somebody is more than 14 cells off, else `walk` |
| `trips/join` `{ trip }` | I lead people or am alone, no trip, in the land where that one is at `meet` or stops, `follows` null | I follow its leader (`lead/under`, by `ask`), and I and mine are in it |
| `trips/part` `{ who }` | Me or somebody below me | Out of the trip, with whoever follows them. They walk home, with their arms' food |
| `trips/to` `{ land, at }` | I lead it, or steer anybody in it while it has no leader | Another place. Home is one like any other |
| `trips/stop`, `trips/on` | As above | A camp here, now; or on again |
| `trips/night` `{ how }` | As above, from 12 on | Tonight's choice, `last` as well |
| `trips/lead` `{ who }` | In the trip; it has no leader, or the leader agrees by being me | Rule 10 |
| `trips/give` `{ at }` | A cart, heap or tent of my town or my trip within 5 cells | `own`: into the trip, or back |
| `trips/end` | At the place, or at home | `trip-end`. Whoever stays is `stay` in the nearest town of that land, if there is one |

| Act | Offered when | `on` | Ticks | Cost | Result |
| --- | --- | --- | --- | --- | --- |
| `trips/tent` | On a trip, 2 hide to hand. Rank 4 at dusk, else 8 | Own cell | 200, up to 4 | 2 hide | The tent |
| `trips/strike` | Within 2 cells of a tent of the trip. Rank 4 by day | It | 100, up to 4 | | `gone`, and 2 hide in a heap |
| `trips/branches` | On a trip, within 3 cells of a `w` cell. Rank 4 at dusk, else 8 | Own cell | 4,800, up to 4 | | The shelter |
| `trips/store` | On a trip, anything in the arms, no store within 14 cells. Rank 8 | Own cell | 60 | | The store, with what was in the arms |

A steered person makes the fire with `hands/fire`. Only `trips/night` asks the others to do it.

## Rules

1. **Setting out.** The land is zoomed out until the place is in view, at its true distance ([lands](lands.md)). The panel shows four things: everybody who goes, with the job each does at home now; what is carried, by hands, sacks, backpacks and carts; food carried, and food eaten in a day, one load each and half a load more for each who pulls; and room left. It says nothing about how long it will take, and nothing about home beyond who leaves. Food is taken at the store by the same `take` as ever: the panel has a button for "fill up here", which gives everybody a plan with one `take`, food first, and stops at nothing. A store can be emptied that way. That is seen, and it is the player's to decide.
   Whoever has been to that land before answers when tapped: "I was four days on that road." It is `been`, and they say no more.
2. **Any number.** Somebody alone can make a trip. More need leaders, as many levels as there are: [lead](lead.md) says how many follow each. Nothing else limits it.
   **Several towns:** each leader brings their own people as a trip of their own to one meeting place, and there gives `trips/join`. Their carts and stores go over with them. At `meet` people live by the meeting place: they gather, train, build and sleep there, with `stays` set if it is a town.
3. **On the way, steered.** Everybody whose leader is steered goes to the cell where the leader of the **trip** is, so that two hundred share one worked-out way. The page draws them spread, each on their own place in the crowd by number, and never two on one spot.
4. **On the way, nobody steering.** The trip is walked as one body. On each `hour` from 6 to 12, at `walk`, with everybody within 14 cells of the leader, today's march is worked out once: the ways from land to land, by `cost`, at the pace of the slowest, until the hour of stopping. That is 17; 15 for a night under branches, 16 with a good builder; and 3 hours earlier while they are asked to look for food (rule 9). A new choice for the night makes it be worked out again. Everybody gets the same plan as far as that spot, which is on the way and need not be the edge of a land. Whoever arrives waits there. At 18 whoever is still marching stops where they are, and goes on the next day, unless the leader was told `trips/on` after 12: then they go on with torches until midnight and are worn.
   A plan that ends beyond the edge of a land is written as [lands](lands.md) writes it.
5. **Narrow places.** A trunk or a bridge takes one after another: each of the trip sets out over it 7 ticks after the one before, carts 20. Once strung out they are not held up again that day. Without either, whoever is first fells a trunk. A raft takes a cart there and back in 480 ticks, and there may be three. The shallows take one load each, so a loaded trip does not use them.
   Carts need open ground. The road between two edges is the cheapest line over `.` cells, with a wood cell counted as twenty, and those on it are cut as in [carts](carts.md). When a trip with carts stands before water with nothing over it, the line says so with three buttons: tie rafts, build a bridge, leave the carts. A cart left there stays the trip's, with what is in it.
   **A road that is made stays made.** That is worth more than any cart.
6. **Every evening is asked.** At 12, once a day, the leader looks at the sky and the line shows it with what can be done here: how much wood grows near, how many tents there are. If nobody answers they do what they did last, `last`; the first time, a fire.
   `night` and `homes` leave people on a trip alone, so what is chosen is what happens. Then, at the camp, everybody unsteered with nothing in hand: first food (rule 9), then tonight's work, then sleep. Fours put up tents or branches. One in twelve lights a fire, feeds it and stays awake; it burns 3 wood a night, felled there.
7. **The weather** of a day and its night in a land: `pickOf(seed, 'trips/weather', land, dayOf(t), 10)`: 0 to 4 fair, 5 and 6 rain, 7 and 8 wind, 9 cold. It can be seen in the sky from 12 on. It counts for nothing by day, and for nobody who is at home.
8. **What a night does.** `homes` asks `slept` at `dawn`. Two numbers: worn or not, and health. Whoever is hungry never gains.

   | | Fair | Rain | Wind | Cold | What it costs |
   | --- | --- | --- | --- | --- | --- |
   | Nothing | worn, -1 | worn, -2 | worn, -1 | worn, -2 | Nothing, and nobody sees them |
   | A fire | 1 | worn, -1 | worn, 0 | 0 | Half an hour, 3 wood for twelve, one of them awake and worn. Lit, and seen from far off |
   | Branches | 0 | 0 | 0 | worn, -1 | Two hours of the march, or one with builders. Only where wood grows. Dark. They stay for whoever comes next |
   | Tents | 1 | 1 | worn, 0 | worn, 0 | A few minutes, and half a load of room for each person, that could be food. Dark |
   | Branches and a fire | 1 | 1 | 0 | 1 | Both |
   | Tents and a fire | 1 | 1 | worn, 0 | 1 | Both |

   Wolves come where there is a den, to fewer than four together in the dark ([wolves](wolves.md)). For a large group being dark costs nothing in wolves, and keeps raiders away.
   Whoever finds no room under a roof has the row above it that they do have. A standing shelter or a house on the way is used before anything is built.
9. **Food.** People eat what is with them (`life`), all of a trip from one table. **The leader speaks once**, at the first hour that there is less than two days' food: "The food is getting low", `low`, and not again until there was more. Two buttons: look for food on the way, which stops them 3 hours earlier each day, or go on. Unanswered, they look for food. The panel always has the two numbers.
   At every stop, by day, whoever has room and nothing to do gathers or, with a spear, hunts, while the food is under two days. While somebody is 2 days behind and there is less than a day's food, an unsteered trip stays where it is and looks for food until there is, unless the answer was to go on: that holds until they have eaten.
10. **When the leader cannot go on.** Down, dead, or gone: the trip makes camp there and the line asks who leads. `next` is shown first: whoever may lead and has the most reputation. Whoever followed somebody in the middle follows the one above them (the core does it). Nobody answers by the next 7: `next` takes it on. The old leader's people and the old leader follow the new one (`lead/under`). If nobody may lead, the line offers to stay in camp, to go on, or to go home; the last two by twos, each pair on its own feet and all eating from what the trip has. Unanswered, they stay until whoever is down can stand, and if the leader is dead they go home.
    Somebody else down stops the trip as well, until they are up, carried in a cart (3 loads of its room), or left with somebody.
11. **Stops.** What is put into a `trips/store` stays when the trip goes on. The next trip's `tables` do not know it; whoever comes by takes from it as from a heap, and roofs stand 12 days. At each dawn, for a store with food, nobody within 14 cells and no light over it: by `pickOf(seed, 'trips/animals', <thing>, day, 6)`, 0 is half the food gone, rounded up. With a roof within 3 cells, 12 and not 6. A lamp keeps animals off and shows other people where it is: in a land where raiders can be ([away](away.md), rule 5), `'trips/thieves'` of 8 is the same for a lit one.
    A camp with a light, two nights in one place in such a land: a sighting the first morning, half of what stands in carts and stores the second. What is on people's backs is never taken.
12. **There.** `stage` `there` when half of them are within 14 cells of `at`. A trip does nothing by itself on arriving. It can found a town ([meadow](meadow.md)), stay in one, work, turn round, or wait. Its people go on living from what they brought until there is a store with food.
    **A gathering for a fight** is a trip that waits at a town with `stays` set. Fighters practise as they would at home: it takes their days and food, and hurts nobody. This part knows nothing of fights. It only sees that everybody is there, fed and rested.
13. **Home.** Whoever is on a trip does no work at home, and `work` and `homes` do not count on them; their bed is free for others and theirs again when they are back.
14. **Many hands on one work.** A small build has room for few: its offer says how many. A great one is a row of pieces, each an act of its own, and `ready` for a piece wants so many skilled builders (`trades.skill`, 2 or more) at it at that moment, within 3.4 cells. They may be from several towns. This is a rule for whoever adds such a build; the first is not in this part. A climb that wants so many skilled people at once is the same: `ready`, and a place to stand.
    Any builder of skill 2 or more counts as two at `trips/branches` (`helps` 200).
15. **Closed, a trip waits.** They make camp at the first dusk as they did last, sleep, eat in the morning, and stand there until somebody is back, always at 7. Nothing passes for them, however long it is. If they walked on, the quickest and safest way to travel would be to close the game, and every evening's choice would be made by nobody. If they waited and ate, being away would cost more than any mistake. So being away neither helps nor hurts. At home the world goes on as always, and may have changed a good deal when they arrive.
16. **Those nobody is steering** never begin a trip, never change where it goes and never leave it but by rule 10.

## Art

**Used, `src/art-people.ts`:** `drawPerson` with `load` `'sack'` and `'pack'`, `drawHandcart`, `drawPennant` for leaders, `act: 'sit'`, `'sleep'`, `'tired'`. `src/art-first.ts`: `drawShelter` for branches, in four steps, `drawBedroll`, `drawFire`, `drawSackPile` for the store, by how full it is.
**New, in `trips/art.ts`:** a tent rolled, half up, up, and lit from within; a sky for each of the four weathers, by day and at night: a band of cloud, slanting rain, leaves blown flat, white breath; a small mark over a stop on the zoomed-out land; people seen from so far that each is two pixels, and a trip a line of them.
**The panel**, slot `whole` for setting out, slot `line` for the evening, the food and the question of who leads. At most four buttons, 48 pixels each. All of it goes on `sheet.tsx`, each shelter in each weather.

## What was tried

On the changed core, with stand-ins for the other parts, over rows of valleys out of 200 real ones. The road went from edge to edge. People stopped for the night, ate, gathered and slept as above. All **measured** there, and none of it on people playing.

- **One valley is an hour.** 0.8 of an hour across and 0.9 down, unloaded, so a trip among nine lands side by side would never see a night. That is why [lands](lands.md) puts three stretches of country between two valleys that have something of their own.
- **Water.** 81 of 200 roads can be driven by a cart with nothing done; 85 need a raft or a bridge; in the rest a few cells of wood have to be cut, 6 at most.

| Eight valleys, middle days | Hands | Backpacks | A cart for four | A cart for four, road made |
| --- | --- | --- | --- | --- |
| 2 people | 3.1 | 2.1 | 3.4 | 1.1 |
| 10 | 3.1 | 2.1 | 3.2 | 1.1 |
| 40 | 3.1 | 2.1 | 8.1 | 1.1 |
| 200 | 3.2 | 2.2 | **17.4**, and 9 in 100 died | 1.3 |

- **Carts jam, and badly**, at a single raft: every cart waits for the one before it. With three rafts, 200 people did four valleys in 3.2 days and not in 7.2, and nobody died. Over a bridge there is no jam. A cart was **never the quickest**. It brings the most: on a made road over 24 valleys, with a backpack on whoever pulls, 1.5 loads a head were left on arriving, against 1.0 with backpacks alone. Without backpacks carts brought less food than backpacks did.
- **Hands and sacks.** On a made road over 8 valleys all of hands, sacks and backpacks took 0.4 days: for a short way hands are as good as anything. Over 24, a sack was 0.2 days quicker than hands and 0.8 slower than a backpack.

| 40 people, 16 valleys: days, lowest health in the middle | Fair | Rain | Wind | Cold |
| --- | --- | --- | --- | --- |
| Nothing | 4.4, 5 | none arrived | 4.4, 5 | none arrived |
| A fire | 4.3, 10 | 4.4, 5 | 4.4, 10, worn | 4.3, 10 |
| Branches | 5.2, 10 | 5.2, 10 | 5.2, 10 | 6.2, 2 |
| Tents | 4.1, 9 | 4.1, 8 | 4.2, 10, worn | 4.2, 10, worn |

- So a fire is best on a fair or a cold night, tents in the rain, and branches in the wind or when there are no hides; with one builder in four, branches in the rain took 4.3 days. **Nothing at all was never best** by days or health. It is meant for one night when not being seen matters. Raiders were not in the trial, so that is unproven. Four nights of nothing in rain or cold is the end of a trip.
- **A bad guess.** 240 trips of 20 people over 16 valleys: with no food at all 5.3 days, with 4 days' food 5.1, nobody died and nobody missed a meal, because they stop to gather. Both had to gather there. Between having enough for the whole way and not, the price is clear: over 8 valleys 2.1 days with 4 loads each, 3.1 with 2. Never allowed to gather, with one day's food, 56 of 60 arrived, 4 days behind at worst; in the other 4 everybody was lying down on the way, and would have died next.
- **Watched or not:** arrival within 0.08 of a day, the same food. **Cost:** 0.12 ms a tick for 200 people watched, 0.1 to 0.2 s for a whole trip unwatched.

## Checks (`trips.check.mjs`)

| Check, 60 rows of valleys unless it says | Fails when |
| --- | --- |
| Hands, sacks, backpacks, carts, over 1, 8 and 24 valleys, road made and not, 2 to 200 people | One is best by days and by loads brought in more than 7 of 10 kinds of trip, or one is best in none |
| A small group with a full cart, two nights in one place in a land with raiders, lit and dark | Being dark is not the better in goods |
| Every shelter in every weather, wood near and none | One is best everywhere, or a fire, branches or tents nowhere |
| Food for half the way, nobody steering | Anybody dies, or it is not at least a third slower than with enough |
| The same, sent on every day with `trips/on` | Anybody dies before the sixth day without food |
| 200 people and 10 carts at a trunk, a bridge, one raft and three | Two are on the bridge's first cell within 7 ticks, or a cart gets over by the trunk |
| The leader goes down, dies, or leaves, on the road, in camp, on a raft | Somebody has no leader and stands still past the next 8, or walks home alone past a fire with the trip at it |
| Three trips from three towns join, go on, and end | A person, a cart or a load is in none of them and not back with its town |
| Closed for a night, a week, two months, at every hour of a trip | Anybody is more than a day hungrier, hurt, or has moved after the first dawn |
| Watched and not watched | They arrive more than a quarter of a day apart, or food differs by more than half a load a head |
| 500 on one trip, steered, day and night | More ways are worked out than one for each time the leader's cell changes, or a tick takes over 1 ms here |
| What is on the screen before setting out | A number of days, or a word about whether the food is enough |

## Must not touch

The foundation, `life`'s meals and hunger, `follows` and who may lead (`lead`), beds (`homes`), founding (`meadow`). No battle, no strength of numbers, no forecast, no penalty for being away, no animals that carry, no supply line that has to be drawn.

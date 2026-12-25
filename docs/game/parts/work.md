# Work

What is common to all parts, and goes first where the two differ, is in [the beginning](../beginning.md).

Wave 2. A town is told what to keep, and its people see to it. Nobody is told off for a piece of work by name: everybody goes down the same list on their own.

## What a player can do afterwards

Tap a town and say "keep 24 wood here", and then go and do something else. Come back to 24 wood. See two people meet on the way between two towns, one with
wood and one with food, both with full arms. See them take a sack for a walk by day, or a backpack where there are hides for one. Read in one line what the town did yesterday and why.

## Files

Owns `src/game/parts/work/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/work.check.mjs`.
**Reads:** the world, core, the survey, `offers.life.eats`, `offers.homes.atWork`, `offers.river.crossings`, `offers.night.fireBy`, `offers.boar.minds`, `offers.traits.level`, `offers.jobs.jobOf`, `is`, `asked`, `makes` and `level`, and the `tasks` of every part, through `src/game/parts/all.ts`, looked at only inside functions.
**Offers:** `lacks(w, town)`: for each good, what is kept less what all of its stores hold together, where that is over 0. `spare(w, town)`: what they hold above what is kept. What can be eaten counts under `food`, in meals by `feeds`, and never as spare under twice `eats`; raw meat is no food. For water the store is the town's `homes/barrel`s. `can(w, town, good)`: is there any of it to be had for what is being built: in a store, in a heap of theirs, or out on the land.
**Slice**, `{ did: {}, line: {}, by: {} }` when it is missing:

```ts
interface Work {
  did: Record<TownId, Record<string, number>>; line: Record<TownId, Say>; // hours of hands by reason since the last dawn; the last line
  by: Record<TownId, Partial<Record<Good, 1 | 2>>>; // who set a line of the keeps: 1 the player, 2 the town's leader. Left out: the part itself
}
```

## Entries, acts and things

| Entry or act | From | Needs | Result |
| --- | --- | --- | --- |
| `work/keep` `{ town, what, n }` | The town's panel; `chiefs`, by `ask` | A town, a good, a whole number from -1 to 2,000 | `town` with the new `keeps`. 0 takes the line out, -1 leaves it to the town again. A seventh line gives `[]`, a line for `meat` too, which is no food until it is cooked, and so does an entry of `u0` for a line the player has set |
| `work/yoke` | `make: 'hands'`, for whoever has nothing on the back; 1 wood and 1 withies in the arms | 400 ticks, `own` | They go, `back: 'yoke'`: 2 loads of water, not 1 |
| `work/yard` | Within 8 cells of the store, by whoever is steered. Rank 9 | 900 ticks, `on` own cell, `own`, `trade: 'builder'` | One piece more on the thing `work/yard` |

| Thing | Where | What it is |
| --- | --- | --- |
| `work/yard` | The store of a town, one each | `n: { pieces }`: fences, a rack, the step at a door. Up to 24 are drawn, and after that the first ones are done over |
| `work/road` | Only in games from before the beginning | `way: { cells, pace: 115, cart: 1, beast: 1 }`, `n: { place }`. It stays and is walked on. `upgrade` puts what was laid and not joined yet into it |

**The panel**, slot `town`: up to six lines of picture, held, kept, and two buttons of 48 pixels, 6 less and 6 more. The line of food shows what is there in meals, and what is eaten in a day, never how long it lasts. The peg stops at 16 food and 2 water for each person and 16 wood for every three, all reckoned for twelve people where fewer live. Below them the town's line. A line the player has set has a small knot on it; a tap on the knot gives it back to the town.

## The keeps

A keep is a standing order, `Town.keeps`: a peg on the pile itself. A camp has none until it has its first basket; then it goes by how many live there and by the room of all its stores together:

- **Baskets alone** (under 40 of room): food up to 3 meals for each and at most half of the room, sticks up to a fifth of it, stone up to a tenth. What is left over is for tools and for what is on its way out again.
- **A wooden store**: `food` 3 for each person, `wood` 2 for every three, `hide` and `oil` 1 for every eight, each rounded up. Where that would take more than 17 of 20 of the room, each is made smaller by the same share.
- `water` 1 for each, once there is a barrel.

The lines are set again at each `dawn`, and for baskets at each `hour`, but for those somebody has set.

## Iron, and a blacksmith's day

- **Going for iron.** Only while it is wanted: for the tools a town still has to make, as long as it has a blacksmith and a forge, or up to a number for iron that the player keeps. By day, on the bank the store is on, once the next morning's food is there, two at a time at most. A blacksmith with nothing to forge goes first, then whoever is free. Without a pickaxe they take one from a store or make one, one person at a time.
  Where a cart stands free and a way for wheels leads there, it comes along and brings home as much as is wanted. Over the river iron is broken only by somebody the player sends.
- **Whoever is set to toolmaking** has a branch of their own before the list, `smithing`. Below level 5 they break off a stick, pick up a stone and make the tool of stone the stores are shortest of, two a day at most and only with room in a store for one more; nothing for it is taken out of a store. A blacksmith with a forge brings iron and wood to it and makes the tool of iron that is furthest under its number.
  Wood goes to the forge only while the stores have more than the 4 for the fire and no house or shelter waits for some. With nothing of this to do they do what is needed, and the card says why.
- **The better tool.** Whoever sets out to cut trees, build, break iron, hunt or fish and passes a store with a better tool for it than theirs puts the old one in and takes the better one (`equip`). Nobody takes a hammer or a fishing pole out of nothing: without one they work with bare hands or a line.
- In what a person was tried for (`tops`) there are eight bits: six for the trades and what they can carry, one for whoever is set to toolmaking, and one for whoever has a pickaxe.

## The list

What somebody nobody is steering does next. Whoever has finished something goes down it from the top and does the first thing that fits: **needs first, then what they were asked, then what the town is short of, then their job, then anything left.** Whoever has a profession, or is to become something (`offers.jobs.asked`), does tasks of that trade before all of it, as long as the store has the next morning's food; a builder with a house begun also carries timber to it and fetches wood for it, and when food is short gets only what is missing for the morning, and lets that be at the next hour if somebody else brought it (their card says what they wait for); what they were at is dropped if their arms are empty. `NEXT` gives the order of the lines above; lines 3 to 5 are this part's.

| | If | Then | Who answers |
| --- | --- | --- | --- |
| **0** | Something is about to hurt them | Out of it, to the nearest light or roof | `night` |
| **1** | Needs: cold, somebody down whom nobody fetches, tired | Fire, the way to them, bed | `night`, `life`, `homes` |
| **2** | Asked: their squad has an order | Do it, until it is done, somebody is hurt, or dusk | `lead` |
| **3** | **The town is short:** something is under its keep, or a light or a roof is wanted | Tasks of rank 0 to 4, rule 3. Under half a keep, anybody. Above, those whose job it is. Water, wood and withies are everybody's | `work` |
| **4** | **Their job**, `offers.jobs.jobOf`: their profession or what they are to become, else what the town has them do for now | The rows below, up to twice the keep | `work` |
| **5** | **Anything left** | The work in hand, then timber up to 24, then heaps that have room somewhere, then whatever is under twice its keep, by anybody | `work` |
| **6** | Nothing | Sit by the fire, near others | `hands` |

| Job | In this order |
| --- | --- |
| Builder | **Make the oldest rough thing sound**, the work in hand, timber |
| Hunter | A spear, if there is none in the hand, hides while they are under their keep, then meat |
| Fisher | Oil while it is under its keep, then food |
| Forager | Food, then wood |

**Which sites there are** is said by `offers.homes.atWork(w, town)` and by nothing else: the marks people work at now, in their order ([homes](homes.md), rule 7). Nobody gathers, fetches or carries for a mark that is not in it, and for one that takes something down nothing is fetched at all.
**Builders come first at a site.** As many places at it are left to them as there are builders with their hands free; everybody else takes what is over.
Somebody with no job skips line 4 and counts as a forager in line 3. **The work in hand** is every task of rank 5 or more that a part brings: a raft or a bridge that was begun (`river/tie-<land>`, `river/bridge-<land>`), a fence, a field.
**Rough things** stand in one row, by `Thing.id`, the lowest first: `jobs/mend`, one builder at a time on each, only by somebody whose profession it is.
They never do these by themselves: mark anything, plant, put up a yard, start a fight, start one of the places, cross water where nobody has crossed, move a keep. What somebody has marked or drawn they build, a road and a fence like a house, and take down what is to come down.

## Rules

1. **Asked.** `next` gives a plan to somebody unsteered with nothing to do, in their own town's land. Their town is `stays` if that is set, and `town` if not. Whoever has a `trip` gets null, unless it is at `meet` or `there` and they have `stays` set: then they work for that town like anybody who lives in it. At `hunger` 3 or in another land: null. In the dark: null, but for the hardy, who go on past 19 for 500 to 1,100 ticks by `traits.level` (`lateOf`), the way home in it. It never breaks a plan off.
2. **The index.** The first `next` goes over the people of that land once and writes down:
   - `claims`: how many have each `Plan.slot`, and every tree, heap and cell in anybody's steps. So two people never take one place;
   - `coming` and `taking`: loads on their way to and from each store and source, by good. **A plan is a promise:** what is coming counts as in the store and what will be taken as gone, for everybody after them. When the plan ends, is dropped, or its owner is steered, so does the promise;
   - for each town, once, the sorted list of its tasks.
   Each plan then given adds itself and takes out what the same person had before. The index holds only while both `w.begun` and `w.t` are what they were, and this part's `tick` and `hour` throw it away as well: far people live their hour with `w.t` set back, so the tick alone is not enough. A `WeakMap` by world, never saved. In a near land it is made only on ticks that divide by 20: asked on any other, `next` answers with one `wait` up to the next such tick.
3. **The order within a line.** Lowest `rank` first; equal ones by which good is furthest from its keep, then by rule 5, then by `id`, compared with `<`. The first that has a hand free, that can be reached, that does not end where `boar.minds` is true (the boar's own tasks may), and that fits rule 4 is taken. Ranks of line 3: 0, arms full on the home ground, go to the store and put it all down; 1, food, water or wood under half its keep; 2, lights, from `night`; 3, roofs, from `homes`; 4, whatever else is under its keep: haul, fetch, fell, forage. Another part's task with a `trade` and rank 5 or more is line 4 for those whose job it is and line 5 for the rest.
4. **Time and strength.** A task is only begun if the walk there, the work and the walk back to the town's light end by 19: `cost / 75`, `need`, `cost / 75`, in ticks. For work that stays half done, an act that is not `own`, `need` counts as 600 at most here, and `night` calls them home. Health 6 or less: only what is within 14 cells of the store. Children from 2 years: only that, only fetching and foraging, one load. Nobody under 2 gets a task, and a plan whose slot begins `family/with-` is left alone.
   Work on the other bank from the store is only for hauls and for tasks of other parts that name it. Unsteered people never fell or forage over the water.
5. **Where to fetch it.** For each source, in whole ticks: **the walk there, the work and the walk back, divided by the loads they would bring**, for what is eaten by the meals: a load of meat is one and a half. Twice that if it is not their job. Three quarters of it if somebody better at the same trade is at work within 8.5 cells of it and they are no master: so people learn with nobody arranging it. Seven tenths of it for the adventurous beyond 17 cells, and for the charismatic within 8.5 cells of somebody working. The least wins, then the lower number. Walks are looked up from the store, by `cost`, for everybody: one table for each store, and one look at each source.
   **Never turn back half full** while there is more of the same within 8.5 cells of the way home.
6. **What each does**, with the name of its slot:

   | Slot | Steps |
   | --- | --- |
   | `heap/<thing>` | Go to the heap, take, go to the nearest store with room, put. As many at once as it has full loads |
   | `tree/<id>` | Go to the nearest standing tree on this bank, `hands/fell`, with an axe. Only when all of its wood has room somewhere, or a site at work wants any of it. The trees where a road is to go are tasks of `homes`, and an axe is made or fetched for them. The next one asked fetches the heap |
   | `forage/<town>/<cell>` | Go to a `w` cell, `hands/forage` once for each load, go to the store, put. The cells: the 24 nearest by `cost` that are at least 4 apart, one person on each |
   | `line/<thing>`, `snare/<thing>` | Go to a `jobs/reach` or `jobs/run` with something `left`, `jobs/line` or `jobs/snare` once for each load, go to the store, put all of it. Oil and hides come home with these |
   | `water/<town>` | Go to the nearest place to draw, `homes/draw`, go to the barrel, put |
   | `withies/<town>` | Go to the nearest bush, `hands/break`, go to a store or to a site at work that lacks them, put |
   | `hands/arm-<town>` | An axe for wood, a spear for a hunter: out of a store, or made of a stick and a stone. One of them at a time, and none is made once one in four has one |
   | `cook/<town>` | Raw meat out of a store to a fire that burns, while meals are wanted; `hands` cooks it. Whoever is too hungry to work, or up in the dark, does so in `hands` as long as the stores hold no meal for each |
   | `pack/<town>`, `sack/<town>` | A backpack before a haul, for somebody without one, while the store has 2 hide: go to the store, take them, `hands/pack`. Else a sack, `hands/sack` where grass is nearest, before a haul that ends by 18, for somebody with nothing in the hand and no yoke |
   | `yoke/<town>` | Go to the store, take what it needs, make it: before drawing water, for one in eight of a town, never somebody with a backpack |
   | `mend/<thing>` | Go there, `jobs/mend` |
   | `haul/<from>/<to>/<good>/<n>/<good>/<n>` | Rule 7 |
   | `back/<from>/<to>/<good>/<n>` | Rule 7 |

   Only the first seven pieces of a `haul/` name are read: `carts`, `chiefs` and `lands` add one. Those that end in `/king` do not count for the one in three.
   Only heaps with `town` this town are fetched. One put down by hand has none, and lies where it was put. While no crossing stands, heaps of wood, stone or withies within 5 cells of `landing` or `narrows` are left alone as well, since a way over is made of those.
   Peat comes by hauling and by other parts' tasks. If nobody can bring one, the panel says so beside the number.
7. **Hauling, full both ways, in a world without the part `trade` alone.** With it nobody carries goods to another town by themselves, nor brings any along from there, and no line says that another town could bring something: goods go by a deal, [trade](trade.md), or with whoever the player has carry them. A haul under way in a game that was saved before is carried to its end, the way home with it (`upgrade`, version 4).
   Between two towns of one land, for somebody grown, one in three of a town at once and at least one. Water is never hauled.
   - **What may go.** From A to B, good by good: B wants up to what it keeps, less what it holds and what is coming. A gives down to half of what it keeps, never what is eaten under twice `eats`, less what is being taken. Food and meat are weighed as one, in meals; the slot names the one that is carried and its loads, meat first where there is some. And A never ends up with a smaller share of its own number than B then has of its: `(a - n) * keepB >= (b + n) * keepA`. So nothing is ever carried round in a circle.
   - **Setting out.** The best good out and the best good back are looked up together. They go when at least one of the two is a full load for them. The plan has the way out only: go to the store, take, go to the other store, put. The good for the way back is claimed in the slot's name.
   - **At the other store**, arms empty, they are asked again and it is worked out afresh, their own claim taken out first. Whatever home wants and this town may give is taken, even one load. Only if there is nothing do they walk home empty: `back` with 0.
   - With nothing to bring home and night too near, they stay by that town's fire, and carry home in the morning.
8. **The way over the water.** A path is followed cell by cell, always to the neighbour with the least `cost` to go, and remembered by ends and `stamp`. If it crosses a `:` cell: with a trunk or a bridge standing, the walk is made in two steps, by way of its `at`; without one, one load in the arms and no more. A raft is no way for `cost`.
9. **Room.** What a town has is in all of its stores together. Everybody puts down in the nearest that has room and takes from the nearest that has it. What everybody else already carries there counts as in it. Nobody gathers what goes in nowhere, so nothing piles up on the ground. A camp without a store gathers here only for a site; what each needs for the day `hands` sees to.
10. **What a town did.** On each `hour`, near and far, everybody of the town whose plan is from `work` adds 1 to `did` under `plan.why.key`. At dawn: the largest, and the good that lacks most, make one line, `news` of weight 1, kept in `line`: "Mostly hauled wood from the meadow, 10 short of 24." Then `did` begins again. If nothing lacked it says so.
11. **Closed**, as [closed.ts](../../../src/game/closed.ts) has it: all of it goes on by the hour. **Somebody alone and steered** gets nothing done by this part. The numbers stand and wait.

In the early trial, 24 valleys of two towns that each lacked what the other had: both had what they needed in all 24, 76% of 556 long walks were with full arms and 24% empty, all of them walks home when the other town had nothing their own lacked (**measured** there). Shares were not compared then, so this has to be measured again.

## Art

**Used:** `drawPerson` with `load: 'log'`, `'sack'`, `'sticks'`, `'pack'` in `src/art-people.ts`; `drawSackPile` in `src/art-first.ts`; `buildLumber`, `buildCrates`, `buildBarrels`, `buildFence` and `buildStones` in `src/art.ts`, for how full a store is, in four steps by share of what is kept, and for the yard; `paintRoad` in `src/scene.ts` for the big road of an older game.
What is in the arms is what is drawn: wood a log, withies sticks, all else a sack.
**New, in `work/art.ts`:** the yoke, empty and with two pails; somebody plaiting; the peg on a pile; a big road in stone, for older games; a small picture for each of the ten goods, 12 pixels. Each is a `Pic` with a key for every stage.
All of it goes on `sheet.tsx` with a line of coverage.

## Checks (`work.check.mjs`)

| Check | Fails when |
| --- | --- |
| A week away with 120 people; with 400. Looking at everybody took 24.4 seconds (**measured**) | Over 2.5 seconds here; over 10 |
| One tick, near, 120 people | Over 0.2 ms on average |
| Two towns in 24 valleys, 12 days, near and far: legs over 80 ticks | Over 30% empty |
| The same: legs begun empty while the other store had something wanted that rule 7 allows | Any |
| The same | A town is under three quarters of a number it could have, or anybody is hungry |
| Both towns keep the same and hold the same | Anything is hauled at all, in 12 days |
| One town of 8 told 24 wood, 20 food, met with food, with meat or with both, 100 valleys | Not there by the third evening in 98 |
| Two people for one heap of 2 loads | Both go |
| Copy at any tick, index thrown away at any tick | Any difference |
| Shallows only, 24 valleys | Anybody unsteered sets out over them with more than 1 load |
| 16 wood put at the landing by hand | Any of it is carried off before something crosses the river |
| Anybody in no squad, by day, while a number is not met and work can be reached | Stands still for more than 200 ticks |
| A haul of 4 loads with hides in the store, with none, and with somebody holding a spear | It is not carried by a backpack at 4, a sack at 3, hands at 2; or somebody out after dark has a sack and no light by them |
| Yoke | It does not carry 2 of water, or what it is made of does not go |
| A line set by the player, 30 days, people coming and leaving | It changes, or a line nobody set does not follow the number of people |

Thirty people, 40 valleys, 64 days, nobody steering, unless it says. The third column is the town trial, where a load of food took 90 to 110 seconds (**measured**).

| Check | Fails when | The trial had |
| --- | --- | --- |
| Spare daylight, on average | Over 35%, or over 40% in any valley | 31%, 34% at most |
| Twelve to forty people | Under 10% spare | 17% at twelve |
| Two people, and four | A meal missed, or under 1% spare for two | 0. 4% and 21% |
| Meals missed up to forty people; dry or cold nights | One; over 1 in 100 | 0; 0 |
| Resting while something is under its keep | Over 1% of the daylight | 0.0% |
| Rough things standing with a builder by profession in town for 8 days | One | |
| A trip that finds nothing on arriving | Over 1 in 100 | Cannot happen there |
| Promises | One without a living owner, or one left at dawn | |
| A full basket, a week | More than 8 of room lies on the ground, or a heap lies for over 72 hours, or anything is lost |
| A camp without a store, six days | Anything lies on the ground but by the fire, or anybody goes hungry |
| An axe | More than one is being made, or more than one in four has one |
| Thirty days of twelve people | Anything is marked, begun or laid that nobody asked for |
| A house marked in a camp of three without a store, for a week | More than 24 sticks on the ground, or sticks that lie for more than 28 hours |
| Two stores | Somebody puts down or takes in the farther one |
| A site marked with bare hands | It does not stand after a day and a half |
| Raw meat | It counts as a meal, or stays raw by a fire while meals are wanted |
| Everybody hungry, nothing to be had but a full store of raw meat, 20 valleys, near and far | Somebody dies, or is still hungry after three days |
| Fish in a basket | It is no meal, does not go in before wood, or is not eaten as it is |
| Hunters with nothing | A spear in the store stays there, or nobody makes one; two are at it at once; anything but a stick and a stone goes into it |
| An old game with a big road and a yard | A cell of it is gone or cannot be walked |
| Somebody starts a fight, a place or a new crossing | Once | |
| The same town near and far, 10 days | More apart than the foundation allows | Not run |

## Must not touch

The foundation, other parts' folders. No carts or sledges: `carts` adds them to these hauls. No settings for one person, no priorities, no more than six lines. What makes somebody good at a job is in [jobs](jobs.md). No raft trips.

## As it was built

Where this says something else than the text above, this holds.

- **The order of "anything left"**: wood for the fires first of all; tasks of rank 5 and more; timber up to 24; heaps lying about; up to twice each keep, or as much as there is room for; then sticks for a yoke.
- **The index of promises** (`claims.ts`) is brought up to date before each answer by looking at whose plan is a new one. It follows from the world alone, so a copy gives the same, and it needs no limit in ticks and nobody waits for a tick that can be divided by 20.
- **Hauling one way only** happens where the other town has under half of its number, or for a good nobody there can fetch by hand. Wood, food and withies are not carried a long way to come back with nothing.
- **A yoke** is not offered to somebody with a backpack. It would take its place.
- **Rest.** Thirty people rest for 76% of the daylight, more than before: nobody lays a road that was not drawn, and nothing is built that is not marked. The check guards 80%.
- **At night** whoever is on the wrong bank of the river with nothing dry to cross on stays there: `work/stay`.
- **The panel** also shows a line the player has taken to nothing, so that the next tap does not land on another one, and can add a line.
- **The tasks of other parts** are asked for by each person who gets that far down the list, not once for a town.
- **A town nobody lives in** keeps nothing back: whoever lacks it fetches it.
- **Whoever is within ten cells of the store** is reckoned to stand at it, so that people alike get the same answer.
- **Water** is fetched in up to two walks in one plan.
- **Speed**: with 5,000 people a second with 500 near is over its limit, and the closed game and the two crowds by day are on the edge of theirs. The numbers are in `tried.md`.

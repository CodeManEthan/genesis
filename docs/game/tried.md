# What was tried, and what failed

The rules in [the foundation](foundation.md) were written as a small program with rough stand-ins for seven parts (life, hands, river, night, homes, work, wolves) and run on real valleys. Simulated players had hands: they walked with the same 16 headings and pressed the same acts. Everything here is **measured** on that program, not on the game and not on people.

Game counted as food in all of it: 3 loads from a hunt, where there are now 2 of meat, which are as many meals.

## The land

| 200 valleys | |
| --- | --- |
| Every place but the tower found and reachable | 200 |
| The tower missing | 67 |
| The far bank reachable with shallows and narrows shut | 0 |
| A cart can get from home to the landing and to the narrows | 200, after a fix: trees stood in the way in 64 of 100 |
| A tree at the narrows joins the two banks | 200, after a fix: at first the cut was too short in one valley |
| Time to measure one valley, size of the result | About 0.1 s, 26.7 KB |

## The clock

| Asked | Found |
| --- | --- |
| The same log twice | Same world, 28 of 28 |
| A saved copy and the rest of the log | Same world, 84 of 84 |
| A log cut short | Is the start of the longer one, 28 of 28 |
| Remembered paths thrown away halfway | Same world, 10 of 10. **Failed at first**: a path's cost depended on what had been asked before |
| Loads counted | Every load accounted for, 28 of 28 |
| An absence whole, and in pieces | Same world, 112 of 112. **Failed at first**: an hour was lived twice, and with it a second dawn |
| Tapping the same spot again and again | No faster than one tap, 48 of 48. **Failed at first**: a walk of 116 ticks took 14 |
| Looking in and out of a land | No extra work done, 16 of 16. **Failed at first**: it nearly doubled |
| Anybody off the land or standing in water | Nobody |
| Nonsense entries, broken surveys | Change nothing. **Failed at first**: a heading of 1.5 and a land called `constructor` stopped the game |
| Chromium and Node | Same checksum |

**Near against far.** The same towns were lived in ticks and in hours: 16 towns for 10 days and 8 for 30, with 3 to 10 people.

| | Difference |
| --- | --- |
| Who is there, and their health | None |
| Houses | None in 24 towns. An earlier version differed in 2 of 32, by a day |
| Food | Within 1 load a person |
| Wood | Between 3.3 fewer and 0 more loads a person when far. No larger at 30 days than at 10 |
| Changing between the two every 2 minutes 15 | Within 2.7 loads a person |

So the two ways do not give the same world to the last stick. They are not meant to: which way was used is in the log, so one log still gives one world.

## A night, with hands

100 valleys, a little over an hour each, about six days. The wolves were a stand-in that bit anybody alone and unlit on the far bank after 28 seconds.

| The player | Somebody down | Somebody dead |
| --- | --- | --- |
| Careful with light | 0 | 0 |
| Only taps places | 0 | 0 |
| Forgets a light one time in four | 34 of 100 | 15 |
| Never carries one | 80 | 63 |
| Never touches anything | 0 | 0 |

**Too harsh.** Forgetting a light one time in four should cost a scare, not somebody in every fifth valley. The [wolves](parts/wolves.md) brief starts from gentler numbers and has a check with limits. Tried on the same program, 100 valleys each, the gentler bite (1 health at 28 seconds, 1 more every 20) killed somebody in 35 with never a light, in 2 when forgetting one time in four, and in none when careful. A torch there lasted all night; the [night](parts/night.md) brief gives one from sticks 90 seconds, so this must be tried again.

**What failed on the way:** unsteered people set out in the dark without a light and were bitten, so now they take one first. Everybody who went down died, so now somebody goes to fetch them. A steered walker caught on corners one time in twelve; stepping round corners brought it to 1 or 2 in 100. Those are still there: one careful player in a hundred took over an hour to cross.

A player who knows the way crossed by a tree and lit the far fire in 0.5 minutes, in the middle valley. That is a program that wastes nothing.

## Hauling

Two towns, 24 valleys, 12 days, each town with "keep this much" numbers. Both had what they needed in all 24. Nobody was hungry and nobody left. Of 556 long walks 76% were with full arms, none with half a load, 24% empty. The empty ones were walks home when the other town had nothing its own town lacked.

## Closing the game

| Away | World time that passes |
| --- | --- |
| Under 20 minutes | None |
| A night, 8 hours | 36 hours |
| A day | 3.5 days |
| A week | 21.5 days |
| Two months | 47.5 days |
| A year | About 200 days |
| A clock that lies | Never more than 480 days |

Eight valleys each for a night, a week and two months: the same people were there on return, nobody down, nobody hungry. Beside a town with no light, new tracks stayed the first step however long it was. Where tracks were already close on leaving, half the food went and somebody was hurt, once, 8 of 8. A lit town lost nothing.

## Speed and size

| People | One tick | A week away | A copy |
| --- | --- | --- | --- |
| 12 | 0.005 ms | 0.1 s | 34 KB |
| 40 | 0.015 ms | 0.4 s | 46 KB |
| 120 | 0.057 ms | 2.5 s | 81 KB |
| 400 | 0.827 ms | **24.4 s** | 202 KB |

**400 people failed.** The stand-in for handing out work looked at everybody for every job. The [work](parts/work.md) brief asks for an index and has the check.

**A ten-hour game**, played by three simulated thumbs:

| Thumb | Entries | Whole log | Zipped |
| --- | --- | --- | --- |
| Mostly taps | 4,520 | 76 KB | 10 KB |
| Usual | 49,807 | 128 KB | 28 KB |
| Never still | 228,580 | 472 KB | 45 KB |

A copy is 33 to 35 KB. Opening the ten-hour game took 13 to 21 ms in Node, 50 ms in Chromium from cold, 87 ms with the processor slowed four times and 229 ms slowed six times, one run each. **An ordinary phone is guessed to lie between the last two.** No real phone was tried. The map, its survey and its picture come on top and are the larger part.

**Saves:** 200 of 200 opened equal to the world that was closed, after a fix: at first none did, because a new world did not write down its rule versions. 1,600 damaged ones all opened without an error, the slowest in 30 ms, some with the last minute missing.

## A town that looks after itself

A second throwaway program, of a town and nothing else. Every person goes down [the list](parts/work.md) on their own, trip by trip. **It is not the game.** Everything here is **measured**
on that program.

- Valleys from the real generator through [the survey](survey.md). Walks along real paths at 2.2 tiles a second, loaded at 75 of 100. 80 valleys for the main run, 40 for the others, 20 where
  it says so.
- Thirty people, 22 at home and 8 at a second fire 32 tiles off over a crossing that stands. 64 days of 390 seconds of light. Traits by chance, everybody a beginner. Beds for 18.
- Food by hand at 90 to 110 seconds a load, slower in the twelve winter days of a year of 48.
- **Left out:** danger, asking along, carts, tools, births, the eight places, leaders, and a player who steps in. Berries, fish and game keep to their places. Nobody can be late to a source,
  because a promise takes the load at once.
- **Taken as given:** two people at each fire always have some small building work. Without it the first number is 65% and not 52%.

### Three things that were wrong, each with one change

| Thirty people, 64 days, 80 valleys | The earlier trial had | Here, before | That one change alone | All three |
| --- | --- | --- | --- | --- |
| Daylight spent resting. Limit 35% | 49% | 51.6% (50 to 54) | 30.7% | **31.2%** (30 to 34) |
| Rough houses at the end, of 6 | 6 | 6.0 | 0.0 | **0.0** |
| Hunters, of thirty. Wished for: 6 | 1 | 0.5 | 3.1 | **5.0** |

1. **A great way to lay**, with up to one in four people at it, in towns of twelve or more. It took 2,540 seconds of the town's day.
2. **A good builder makes a rough thing sound first.** One line in the list.
3. **A place with game holds 6 and gets 2 back a day**, like a place with fish. It had held 4 and got 1 back in three days.

120 other valleys, not used for choosing anything, gave 51.7% to 31.4%, 6.0 to 0.0, and 0.4 to 5.0.

### Did anything else break?

| Thirty people | Before | After |
| --- | --- | --- |
| Meals missed; dry nights; cold nights | 0; 0; 0 | 0; 0; 0 |
| Resting while something was short | 0.0% | 0.0% |
| Largest share in one job, any valley. Limit 60% | 73%, over the limit in 75 of 80 | 40%, over in none |
| Valleys with no hunter at all. Limit one in ten | 55% | 0 |
| Foragers, hunters, fishers, builders | 20.4, 0.5, 5.1, 4.0 | 10.2, 5.0, 5.8, 9.0 |
| Nights short of hides | 8.9% | 0 |
| Walking, of the daylight | 6.6% | 11.8% |

| A whole town of one trait, against a mixed one | Before | After |
| --- | --- | --- |
| Adventurous, hardy, charismatic | 92, 110, 95 | 92, 106, 94 |
| Past level 1 after 64 days, in a mixed town | 5%, 15%, 49% | 33%, 41%, 90% |

| People | 2 | 4 | 10 | 12 | 20 | 30 | 40 | 60 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Resting before | 4% | 19% | 28% | 34% | 45% | 52% | 54% | 58% |
| Resting after | 4% | 21% | 29% | 17% | 25% | 31% | 32% | 38% |
| Meals missed after | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.05 |

The earlier trial had 5, 14, 42 and 49% for 2, 4, 10 and 30 people. So this program is close at 2 and 30 and too busy at 10.

### What was tried and dropped

| | Found |
| --- | --- |
| Wishing for fewer hunters, 1 in ten | 0.7 hunters, and none in 31% of valleys |
| Game that comes back one a day, or two in three days | 2.8 and 2.6 hunters |
| Laying the way counted as a builder's practice | Ten masters in 64 days and not three, and 17 of thirty good at building |
| The great way from ten people up | Of ten people one in three valleys had no fisher, and 12% was left to rest |
| One lap of the way and no widening | Done in every valley before day 64, and 39% spare |
| Wood in place of stone for the way | The same, 31.2% |

### Masters

| | Days |
| --- | --- |
| The first master of anything, with nobody to learn from, in a town of thirty | 57 |
| A second master builder, while the first one lives | 29 (26 to 32) |
| The same with learning beside somebody switched off | 59 (51 to 64) |
| Another master builder, when the only one dies on day 4 | 52 (48 to 58) |

### The bad numbers

- **Everything hangs on how long food takes.** At 90 seconds a load the numbers above hold, and that is what `hands/forage` takes. At 45 a town of thirty rests through 44%, at 12 through 54%.
- Berries, fish and game kept to their places here and ran out. In [the floor](parts/floor.md) berries never do. That was not tried with a town.
- **The great way ends.** Thirty people had laid all of it by day 114 on average (92 to 141, 20 valleys). From day 128 on 53% and more of the daylight was spare again. Other parts have to
  bring great works before that.
- **With no winter in the food,** which is nearer to how seasons are meant now, it is 34.1% spare, and over the limit in 5 of 40 valleys.
- **Sixty people** still rest through 38%, and in 18 of 40 valleys more than 60% have one job.
- **With no small building work** at each fire, spare time is 43% after all three changes and every house stays rough, because nobody learns to build.
- **Many masters.** After 240 days 21 or 22 of thirty were masters of something.
- **At ten people** four towns in ten had nobody whose best job was fishing, though two were good at it.
- The charismatic grow by themselves in nine cases of ten in a full town.

### Not proven

- That laying a way is any pleasure to watch or to order. It was chosen because it needs little, is long, can be seen, and lets a cart into the woods.
- Living the same days an hour at a time. This program only had the near way of living.
- What a player who steps in does to it, and what danger does.
- That the quicker walk on the finished way helps. It was not counted.

## Thousands of people, squads and the new start

The core as it is now, with working `life` and `hands` and nothing else, here in Node. A second program, written after the first; the tables above are from the first.

| Asked | Found |
| --- | --- |
| The same log twice; a cut log; a copy and the rest; paths forgotten; loads and heads counted | Same, 12 logs of 20,000 ticks each, with squads formed and sent about |
| Saves opened equal | 156 of 156 |
| 200 damaged saves, a quarter of them with a broken newest copy | All open, some with the last minutes missing |
| An absence whole and in pieces; one dawn a day; tapping again and again | 16 of 16 each |
| Near against far, 6 people, 10 days, 12 valleys | Same people and health, food within 1 load a head, wood within 2 |
| Tapping on the other of the first two, 100 valleys | Together after 5 seconds in half of them, 8 at worst |
| The two left alone for 10 days, 30 valleys | Well, and not met. **Failed at first**: one went to pick berries on the other's side, and near lands went hungry |
| One person clears the belt | The cart gets home in 44 of 44. In 22 it could go round already |
| A squad of two behind somebody steered for 5 minutes, 30 valleys | Never over 3 cells behind, never on shut ground |
| A leader of twelve rides a raft, 30 valleys | Nobody is over with them who did not ride or wade. **Failed at first**: the whole line was carried over with its head |
| A tree across at the narrows with the shallows shut, 200 valleys | It joins the banks in all, with the 4 cells along the log. **At first** all 8 cells of water there opened |
| The cart from the camp to the raft where the camp is over the river, 50 of 200 valleys | It gets there in all. **Failed at first** in one, where trees stood in the way |

**5,000 people in 50 towns.** At first a second of play had moments of 145 ms and a night away took 2.5 seconds, because paths were worked out over the whole land each time. Now they are worked out only as far as asked: a second is 1.4 ms and a night 1.2 s.
Far lands used to live their hour all in one tick; now a few people a tick. An absence of a week is still slow, about 1.1 s for each day of it here.

**1,000 people in one spot**, 40 squads: 1 ms a second for the rules, because only the squads are moved. The one second in which every squad met cost 260 ms.

## Away from home, and a crowd

The core was changed for meals where people are, hunger in days, carrying, trips, squads under squads and large crowds, and the start for a pile and no cart. The laws were run again with a new `life` and a rough `hands`. All **measured** there. Where the tables above say otherwise, this one holds.

| Asked | Found |
| --- | --- |
| Same log, copies, forgotten paths, a page that looks in between, loads counted, nobody on shut ground | 204 of 204 |
| Absences whole and in pieces, with nobody and with somebody on a trip | 72 of 72 |
| The first two left alone for ten days, 2 food in the store and 4 in the pile | Never hungry, 110 of 110, and not met. 3 food left in each |
| Saves, damaged tails, nonsense | 300 of 300 |
| Watched, unwatched and changing | 32 of 32 within the limits |
| 200 people in thirteen squads, three deep: a walk, a night, an edge both ways, a death and a dismissal in the middle, a week closed; 4 valleys | 72 of 72 each. The last one is 5 to 6 seconds behind. 0.7 to 2.0 ms a tick while they walk |
| One person without food | Pace 100, 85, 70, 55, 34 from day to day; down on the sixth day, dead on the seventh dawn |
| 5,000 people, 500 in one spot | A tick 0.1 to 0.4 ms by day, 0.3 to 0.4 at night, two runs. **Failed at first:** the beginning of an hour held everything for 430 to 600 ms, because everybody who finished a piece of work looked at everybody else. Now 5 to 8 at worst |
| 1,000 in one spot | 0.4 to 0.7 ms a tick by day, 0.6 to 0.8 at night, 12 at worst; 39 to 53 when they all form squads at once |
| A copy of 5,000 people | 1.65 MB and 22 to 31 ms, once a minute |

No browser was used and nothing was drawn. How trips went is in [trips](parts/trips.md).

## The floor's own `life` and `hands`

The real parts, by `scripts/game/life.check.mjs` and `hands.check.mjs`. **Measured** here in Node.

| Asked | Found |
| --- | --- |
| From either of the first two, one tap on the other, 200 valleys | Beside each other after 4.2 seconds in the middle, 5.7 at worst |
| The two left alone for ten days, 100 valleys, near and far | Never hungry or hurt, not met, never less than 4 food and 12 wood in either store. **Failed at first**: near, in 6 valleys of 20, both worked at the edge of their halves and met by accident |
| Ten hours at the shaft each day | 14 meals by the end of the tenth day, 16 by the end of the eleventh, near and far, of food and of meat |
| Without food | Cannot stand at the 5th dawn without, dead at the 6th; the adventurous a dawn sooner each |
| Down 20 cells from home at noon, 20, 1 and 4, nobody steers, 100 valleys each | By a bed or a fire after 25 to 50 seconds near, up to 63 far, all of them |
| 5,000 people in 50 towns: a day of absence; a tick | 0.4 to 0.5 s; 0.05 to 0.3 ms on average, 0.1 to 4 in 99 of 100, 11 to 22 at worst from run to run. **Failed at first** at 1.7 s a day: whoever waits asked six times an hour what to do and got the same answer. In far lands they now wait an hour |
| 500 near people who all wake on one tick | 14 to 60 ms. Now they get up one after another within eight seconds, and that tick is 3 to 4 |
| 500 near people waking at once, one at each berry cell | 13 to 39 ms a tick for three seconds, because more than the 150 paths that are kept were walked at once. With room for three at a cell it is gone |

**What a hunt is worth**, 10 valleys, twelve days from 7 to 19, out and back with the arms full, for one person:

| Meals for each hour | Hands | Backpack |
| --- | --- | --- |
| Berries | 0.33 | 0.33 |
| A hunt when it gave 3 food | 0.35 | |
| A hunt now, 2 meat | 0.35 | 0.35 |

So meat changes nothing in the balance: a hunt feeds as well as berries, and gives 1.4 hides a day besides. The two left alone never hunt, so nothing changed for them either: 8 meals between them after ten days, and by day they stand by the fire 7 hours of 10.

## Bringing the branches together

Valley, second pictures, first pictures and the phone app, in that order: types and build pass, `npm run check` and `npm run sweep` print the same as `main`, line for line. How each conflict is settled is in [the floor](parts/floor.md).

### The page, as it was first built

- **Many lights on one spot** added up to white: 60 houses at night burnt out. Now what falls on one spot from more than about two lights is shared among them (`shared` in `frame.ts`). The rules know nothing of it.
- **Window panes painted over the dark** showed through the houses in front. They are left out, and a flame behind a house is too.
- **The picture is made at the size of the art and stretched once**, which the floor did not ask for. It is a switch, `small` in `settings.ts`, beside `join`, `half` and `keep`, the first three steps for the night. All are on. Where a pixel of the art is a pixel of the screen, nothing is stretched and one copy of the whole picture is saved.
- **The speed page measured itself and the valley behind it.** Opened with `?speed`, the page still drew the whole valley under the made-up scene, 10 ms a frame. In turn with and without it, 4 runs each: 500 in squads at night 35 and 52 frames a second, 100 at their own work 39 and 54. So the numbers written here before, 25 to 32 and 23 to 35, were too low, and "does not hold" was wrong.
- **Torches joined by whoever came first** made the light jump: the first was the one nearest the middle of the screen, and that changes as people walk. Now one of them keeps the light and everything about it fades.
- **The night at half size, seen close,** showed its cells as a faint pattern on bare ground. It is used only where much is on the screen.
- **Two people on one line** changed places in the picture as they walked, by who was nearer the middle. They are sorted the same way each time now.
- **Speed at 390 x 844 in Chromium**, no graphics chip, two pixels to a point, five seconds a run, nothing behind it, the first three steps for the night taken: the middle of 8 runs for those in bold and of 3 for the others. The machine itself is a fifth faster or slower from one hour to the next. Frames a second, the worst run, and milliseconds of one frame's own work: rules, people, land, light.

| Scene | Frames | Worst run | Rules | People | Land | Light |
| --- | --- | --- | --- | --- | --- | --- |
| 500 in squads, day | 58 | 57 | 0.3 | 1.6 | 4.9 | 3.1 |
| **The same, deep night** | **48** | **44** | 0.7 | 1.6 | 5.2 | 9.7 |
| **The same night, all 500 on the screen** | **49** | **44** | 0.6 | 1.4 | 2.3 | 11 |
| 100 at their own work, day | 59 | 59 | 0.4 | 1.2 | 3.4 | 2.1 |
| **The same, deep night** | **52** | **38** | 0.6 | 1.4 | 4.1 | 9.7 |
| 500 at their own work, day | 57 | 57 | 0.6 | 1.7 | 5.7 | 3.3 |
| The same, deep night | 34 | 33 | 2.7 | 2.2 | 7.4 | 13 |
| 1,000 in squads that meet, day | 45 | 38 | 3.8 | 2.0 | 7.6 | 3.8 |
| The same, deep night | 29 | 27 | 7.9 | 2.5 | 9.5 | 11 |

The nights that have to hold do; without the steps all 500 on the screen were at 20. By day the last copy of the picture now counts with the light. With the processor slowed four times the three nights are at 6 to 7. New pictures of people are drawn in the first seconds only, and lists and sorting are a few tenths of a millisecond.

## Not proven

- That laying a way is any pleasure to watch or to order. It was chosen because it needs little, is long, can be seen, and lets a cart into the woods.
- Living the same days an hour at a time. This program only had the near way of living.
- What a player who steps in does to it, and what danger does.
- That the quicker walk on the finished way helps. It was not counted.

## Thousands of people, squads and the new start

The core as it is now, with working `life` and `hands` and nothing else, here in Node. A second program, written after the first; the tables above are from the first.

| Asked | Found |
| --- | --- |
| The same log twice; a cut log; a copy and the rest; paths forgotten; loads and heads counted | Same, 12 logs of 20,000 ticks each, with squads formed and sent about |
| Saves opened equal | 156 of 156 |
| 200 damaged saves, a quarter of them with a broken newest copy | All open, some with the last minutes missing |
| An absence whole and in pieces; one dawn a day; tapping again and again | 16 of 16 each |
| Near against far, 6 people, 10 days, 12 valleys | Same people and health, food within 1 load a head, wood within 2 |
| Tapping on the other of the first two, 100 valleys | Together after 5 seconds in half of them, 8 at worst |
| The two left alone for 10 days, 30 valleys | Well, and not met. **Failed at first**: one went to pick berries on the other's side, and near lands went hungry |
| One person clears the belt | The cart gets home in 44 of 44. In 22 it could go round already |
| A squad of two behind somebody steered for 5 minutes, 30 valleys | Never over 3 cells behind, never on shut ground |
| A leader of twelve rides a raft, 30 valleys | Nobody is over with them who did not ride or wade. **Failed at first**: the whole line was carried over with its head |
| A tree across at the narrows with the shallows shut, 200 valleys | It joins the banks in all, with the 4 cells along the log. **At first** all 8 cells of water there opened |
| The cart from the camp to the raft where the camp is over the river, 50 of 200 valleys | It gets there in all. **Failed at first** in one, where trees stood in the way |

**5,000 people in 50 towns.** At first a second of play had moments of 145 ms and a night away took 2.5 seconds, because paths were worked out over the whole land each time. Now they are worked out only as far as asked: a second is 1.4 ms and a night 1.2 s.
Far lands used to live their hour all in one tick; now a few people a tick. An absence of a week is still slow, about 1.1 s for each day of it here.

**1,000 people in one spot**, 40 squads: 1 ms a second for the rules, because only the squads are moved. The one second in which every squad met cost 260 ms.

## Away from home, and a crowd

The core was changed for meals where people are, hunger in days, carrying, trips, squads under squads and large crowds, and the start for a pile and no cart. The laws were run again with a new `life` and a rough `hands`. All **measured** there. Where the tables above say otherwise, this one holds.

| Asked | Found |
| --- | --- |
| Same log, copies, forgotten paths, a page that looks in between, loads counted, nobody on shut ground | 204 of 204 |
| Absences whole and in pieces, with nobody and with somebody on a trip | 72 of 72 |
| The first two left alone for ten days, 2 food in the store and 4 in the pile | Never hungry, 110 of 110, and not met. 3 food left in each |
| Saves, damaged tails, nonsense | 300 of 300 |
| Watched, unwatched and changing | 32 of 32 within the limits |
| 200 people in thirteen squads, three deep: a walk, a night, an edge both ways, a death and a dismissal in the middle, a week closed; 4 valleys | 72 of 72 each. The last one is 5 to 6 seconds behind. 0.7 to 2.0 ms a tick while they walk |
| One person without food | Pace 100, 85, 70, 55, 34 from day to day; down on the sixth day, dead on the seventh dawn |
| 5,000 people, 500 in one spot | A tick 0.1 to 0.4 ms by day, 0.3 to 0.4 at night, two runs. **Failed at first:** the beginning of an hour held everything for 430 to 600 ms, because everybody who finished a piece of work looked at everybody else. Now 5 to 8 at worst |
| 1,000 in one spot | 0.4 to 0.7 ms a tick by day, 0.6 to 0.8 at night, 12 at worst; 39 to 53 when they all form squads at once |
| A copy of 5,000 people | 1.65 MB and 22 to 31 ms, once a minute |

No browser was used and nothing was drawn. How trips went is in [trips](parts/trips.md).

## The floor's own `life` and `hands`

The real parts, by `scripts/game/life.check.mjs` and `hands.check.mjs`. **Measured** here in Node.

| Asked | Found |
| --- | --- |
| From either of the first two, one tap on the other, 200 valleys | Beside each other after 4.2 seconds in the middle, 5.7 at worst |
| The two left alone for ten days, 100 valleys, near and far | Never hungry or hurt, not met, never less than 4 food and 12 wood in either store. **Failed at first**: near, in 6 valleys of 20, both worked at the edge of their halves and met by accident |
| Ten hours at the shaft each day | 14 meals by the end of the tenth day, 16 by the end of the eleventh, near and far, of food and of meat |
| Without food | Cannot stand at the 5th dawn without, dead at the 6th; the adventurous a dawn sooner each |
| Down 20 cells from home at noon, 20, 1 and 4, nobody steers, 100 valleys each | By a bed or a fire after 25 to 50 seconds near, up to 63 far, all of them |
| 5,000 people in 50 towns: a day of absence; a tick | 0.4 to 0.5 s; 0.05 to 0.3 ms on average, 0.1 to 4 in 99 of 100, 11 to 22 at worst from run to run. **Failed at first** at 1.7 s a day: whoever waits asked six times an hour what to do and got the same answer. In far lands they now wait an hour |
| 500 near people who all wake on one tick | 14 to 60 ms. Now they get up one after another within eight seconds, and that tick is 3 to 4 |
| 500 near people waking at once, one at each berry cell | 13 to 39 ms a tick for three seconds, because more than the 150 paths that are kept were walked at once. With room for three at a cell it is gone |

**What a hunt is worth**, 10 valleys, twelve days from 7 to 19, out and back with the arms full, for one person:

| Meals for each hour | Hands | Backpack |
| --- | --- | --- |
| Berries | 0.33 | 0.33 |
| A hunt when it gave 3 food | 0.35 | |
| A hunt now, 2 meat | 0.35 | 0.35 |

So meat changes nothing in the balance: a hunt feeds as well as berries, and gives 1.4 hides a day besides. The two left alone never hunt, so nothing changed for them either: 8 meals between them after ten days, and by day they stand by the fire 7 hours of 10.

## Bringing the branches together

Valley, second pictures, first pictures and the phone app, in that order: types and build pass, `npm run check` and `npm run sweep` print the same as `main`, line for line. How each conflict is settled is in [the floor](parts/floor.md).

### The page, as it was first built

- **Many lights on one spot** added up to white: 60 houses at night burnt out. Now what falls on one spot from more than about two lights is shared among them (`shared` in `frame.ts`). The rules know nothing of it.
- **Window panes painted over the dark** showed through the houses in front. They are left out, and a flame behind a house is too.
- **The picture is made at the size of the art and stretched once**, which the floor did not ask for. It is a switch, `small` in `settings.ts`, beside `join`, `half` and `keep`, the first three steps for the night. All are on. Where a pixel of the art is a pixel of the screen, nothing is stretched and one copy of the whole picture is saved.
- **The speed page measured itself and the valley behind it.** Opened with `?speed`, the page still drew the whole valley under the made-up scene, 10 ms a frame. In turn with and without it, 4 runs each: 500 in squads at night 35 and 52 frames a second, 100 at their own work 39 and 54. So the numbers written here before, 25 to 32 and 23 to 35, were too low, and "does not hold" was wrong.
- **Speed at 390 x 844 in Chromium**, no graphics chip, two pixels to a point, five seconds a run, nothing behind it: the middle of 8 runs for the two in bold and of 3 for the others. None of the night's four steps is taken. Frames a second, the worst run, and milliseconds of one frame's own work: rules, people, land, light.

| Scene | Frames | Worst run | Rules | People | Land | Light |
| --- | --- | --- | --- | --- | --- | --- |
| 500 in squads, day | 59 | 59 | 0.2 | 1.2 | 6.4 | 0 |
| **The same, deep night** | **55** | **48** | 0.6 | 1.1 | 5.7 | 6.8 |
| The same night, all 500 on the screen | 22 | 14 | 1.3 | 1.3 | 16 | 24 |
| 100 at their own work, day | 59 | 59 | 0.3 | 0.9 | 4.3 | 0 |
| **The same, deep night** | **55** | **46** | 0.5 | 1.0 | 5.0 | 8.6 |
| 500 at their own work, day | 59 | 59 | 0.5 | 1.3 | 6.8 | 0 |
| The same, deep night | 26 | 25 | 2.7 | 2.4 | 10 | 20 |
| 1,000 in squads that meet, day | 51 | 47 | 2.5 | 1.3 | 6.9 | 0 |
| The same, deep night | 42 | 31 | 4.0 | 1.5 | 8.1 | 6.9 |

Both nights that have to hold do. With the processor slowed four times they are at 8 and 7. Torches joined take about 1 ms off the light. Nothing in the work of a frame was plain waste: new pictures of people are drawn in the first seconds only, and lists and sorting are a few tenths of a millisecond.

## Not proven

- That laying a way is any pleasure to watch or to order. It was chosen because it needs little, is long, can be seen, and lets a cart into the woods.
- Living the same days an hour at a time. This program only had the near way of living.
- What a player who steps in does to it, and what danger does.
- That the quicker walk on the finished way helps. It was not counted.

## Thousands of people, squads and the new start

The core as it is now, with working `life` and `hands` and nothing else, here in Node. A second program, written after the first; the tables above are from the first.

| Asked | Found |
| --- | --- |
| The same log twice; a cut log; a copy and the rest; paths forgotten; loads and heads counted | Same, 12 logs of 20,000 ticks each, with squads formed and sent about |
| Saves opened equal | 156 of 156 |
| 200 damaged saves, a quarter of them with a broken newest copy | All open, some with the last minutes missing |
| An absence whole and in pieces; one dawn a day; tapping again and again | 16 of 16 each |
| Near against far, 6 people, 10 days, 12 valleys | Same people and health, food within 1 load a head, wood within 2 |
| Tapping on the other of the first two, 100 valleys | Together after 5 seconds in half of them, 8 at worst |
| The two left alone for 10 days, 30 valleys | Well, and not met. **Failed at first**: one went to pick berries on the other's side, and near lands went hungry |
| One person clears the belt | The cart gets home in 44 of 44. In 22 it could go round already |
| A squad of two behind somebody steered for 5 minutes, 30 valleys | Never over 3 cells behind, never on shut ground |
| A leader of twelve rides a raft, 30 valleys | Nobody is over with them who did not ride or wade. **Failed at first**: the whole line was carried over with its head |
| A tree across at the narrows with the shallows shut, 200 valleys | It joins the banks in all, with the 4 cells along the log. **At first** all 8 cells of water there opened |
| The cart from the camp to the raft where the camp is over the river, 50 of 200 valleys | It gets there in all. **Failed at first** in one, where trees stood in the way |

**5,000 people in 50 towns.** At first a second of play had moments of 145 ms and a night away took 2.5 seconds, because paths were worked out over the whole land each time. Now they are worked out only as far as asked: a second is 1.4 ms and a night 1.2 s.
Far lands used to live their hour all in one tick; now a few people a tick. An absence of a week is still slow, about 1.1 s for each day of it here.

**1,000 people in one spot**, 40 squads: 1 ms a second for the rules, because only the squads are moved. The one second in which every squad met cost 260 ms.

## Away from home, and a crowd

The core was changed for meals where people are, hunger in days, carrying, trips, squads under squads and large crowds, and the start for a pile and no cart. The laws were run again with a new `life` and a rough `hands`. All **measured** there. Where the tables above say otherwise, this one holds.

| Asked | Found |
| --- | --- |
| Same log, copies, forgotten paths, a page that looks in between, loads counted, nobody on shut ground | 204 of 204 |
| Absences whole and in pieces, with nobody and with somebody on a trip | 72 of 72 |
| The first two left alone for ten days, 2 food in the store and 4 in the pile | Never hungry, 110 of 110, and not met. 3 food left in each |
| Saves, damaged tails, nonsense | 300 of 300 |
| Watched, unwatched and changing | 32 of 32 within the limits |
| 200 people in thirteen squads, three deep: a walk, a night, an edge both ways, a death and a dismissal in the middle, a week closed; 4 valleys | 72 of 72 each. The last one is 5 to 6 seconds behind. 0.7 to 2.0 ms a tick while they walk |
| One person without food | Pace 100, 85, 70, 55, 34 from day to day; down on the sixth day, dead on the seventh dawn |
| 5,000 people, 500 in one spot | A tick 0.1 to 0.4 ms by day, 0.3 to 0.4 at night, two runs. **Failed at first:** the beginning of an hour held everything for 430 to 600 ms, because everybody who finished a piece of work looked at everybody else. Now 5 to 8 at worst |
| 1,000 in one spot | 0.4 to 0.7 ms a tick by day, 0.6 to 0.8 at night, 12 at worst; 39 to 53 when they all form squads at once |
| A copy of 5,000 people | 1.65 MB and 22 to 31 ms, once a minute |

No browser was used and nothing was drawn. How trips went is in [trips](parts/trips.md).

## The floor's own `life` and `hands`

The real parts, by `scripts/game/life.check.mjs` and `hands.check.mjs`. **Measured** here in Node.

| Asked | Found |
| --- | --- |
| From either of the first two, one tap on the other, 200 valleys | Beside each other after 4.2 seconds in the middle, 5.7 at worst |
| The two left alone for ten days, 100 valleys, near and far | Never hungry or hurt, not met, never less than 4 food and 12 wood in either store. **Failed at first**: near, in 6 valleys of 20, both worked at the edge of their halves and met by accident |
| Ten hours at the shaft each day | 14 meals by the end of the tenth day, 16 by the end of the eleventh, near and far, of food and of meat |
| Without food | Cannot stand at the 5th dawn without, dead at the 6th; the adventurous a dawn sooner each |
| Down 20 cells from home at noon, 20, 1 and 4, nobody steers, 100 valleys each | By a bed or a fire after 25 to 50 seconds near, up to 63 far, all of them |
| 5,000 people in 50 towns: a day of absence; a tick | 0.4 to 0.5 s; 0.05 to 0.3 ms on average, 0.1 to 4 in 99 of 100, 11 to 22 at worst from run to run. **Failed at first** at 1.7 s a day: whoever waits asked six times an hour what to do and got the same answer. In far lands they now wait an hour |
| 500 near people who all wake on one tick | 14 to 60 ms. Now they get up one after another within eight seconds, and that tick is 3 to 4 |
| 500 near people waking at once, one at each berry cell | 13 to 39 ms a tick for three seconds, because more than the 150 paths that are kept were walked at once. With room for three at a cell it is gone |

**What a hunt is worth**, 10 valleys, twelve days from 7 to 19, out and back with the arms full, for one person:

| Meals for each hour | Hands | Backpack |
| --- | --- | --- |
| Berries | 0.33 | 0.33 |
| A hunt when it gave 3 food | 0.35 | |
| A hunt now, 2 meat | 0.35 | 0.35 |

So meat changes nothing in the balance: a hunt feeds as well as berries, and gives 1.4 hides a day besides. The two left alone never hunt, so nothing changed for them either: 8 meals between them after ten days, and by day they stand by the fire 7 hours of 10.

## Bringing the branches together

Valley, second pictures, first pictures and the phone app, in that order: types and build pass, `npm run check` and `npm run sweep` print the same as `main`, line for line. How each conflict is settled is in [the floor](parts/floor.md).

### The page, as it was first built

- **Many lights on one spot** added up to white: 60 houses at night burnt out. Now what falls on one spot from more than about two lights is shared among them (`shared` in `frame.ts`). The rules know nothing of it.
- **Window panes painted over the dark** showed through the houses in front. They are left out, and a flame behind a house is too.
- **The picture is made at the size of the art and stretched once**, which the floor did not ask for. It is a switch, `small` in `settings.ts`, beside `join`, `half` and `keep`, the first three steps for the night. All are on. Where a pixel of the art is a pixel of the screen, nothing is stretched and one copy of the whole picture is saved.
- **The speed page measured itself and the valley behind it.** Opened with `?speed`, the page still drew the whole valley under the made-up scene, 10 ms a frame. In turn with and without it, 4 runs each: 500 in squads at night 35 and 52 frames a second, 100 at their own work 39 and 54. So the numbers written here before, 25 to 32 and 23 to 35, were too low, and "does not hold" was wrong.
- **Speed at 390 x 844 in Chromium**, no graphics chip, two pixels to a point, five seconds a run; the same scene comes out a third faster or slower from one run to the next. None of the night's four steps is taken. Frames a second, and milliseconds of one frame's own work: rules, people, land, light.

| Scene | Frames | Rules | People | Land | Light |
| --- | --- | --- | --- | --- | --- |
| 500 in squads, day | 50 | 0.3 | 1 | 6 | 0 |
| **The same, deep night** | **25 to 32** | 1 | 1 | 6 to 8 | 6 to 7 |
| The same night, all 500 on the screen | 16 | 1.5 | 1 | 15 | 22 |
| 100 at their own work, day | 53 | 0.3 | 1 | 4 | 0 |
| **The same, deep night** | **23 to 35** | 1 | 1 | 5 to 8 | 6 to 9 |
| 500 at their own work, day and night | 34 and 14 | 1 and 6 | 2 and 3 | 8 and 15 | 0 and 23 |
| 1,000 in squads that meet, day and night | 34 and 21 | 3 and 8 | 1 and 2 | 8 and 12 | 0 and 9 |

So both nights stand on the edge of 30 and do not hold it: row "crowds" of `page.check.mjs` fails now and then until the steps are taken. With the processor slowed four times both were at 2 to 3 (**measured** with an earlier core). Without the picture made small they fell by about a quarter; torches joined gained little.

### The page, after it had been played by somebody who had not seen it

All **measured**, in Chromium without a graphics chip.

| What | Result |
| --- | --- |
| Two people by day | 60 frames a second at the desk size, 59 at the phone size slowed four times; the worst single frame 91 ms |
| 500 in squads at 390 x 844; 100 each at their own work, at night | 49 to 58 a second, none under 49; 54, at worst 46 |
| Painting only what changed against painting everything | 900 frames in 10 scenes, the same to the pixel |
| 144 taps in 9 valleys, a third of them on water | Every one goes, or says why |
| Held against the edge on all four sides, and tapping at it, 4 valleys | Nobody on the two outermost rings |
| A page closed in the middle of play | Up to 106 ticks were missing. The database does not answer a page that is closing; a small text in `localStorage` does, and none are missing in 6 of 6 |

Not tried: a real phone, the page after somebody has died, and two fingers.

## Not proven

- What the parts let happen while the game is closed is their choice for now, and still being decided. The numbers above are from a trial in which nobody could die or leave then.
- Meat beside food was not in any trial.
- The camera moved into a shared file: only its shape was compiled. The move itself, and that no pixel changes, was not tried.
- The made-up worlds ran in Node on one machine. **No phone was tried**, and later parts will make every number larger.
- Nothing was tried on a real phone, or by a person. Whether it is any fun is unknown.
- **A crowd in deep night does not hold 30 frames a second here** with the processor slowed four times; without that it does. There is no graphics chip in this machine, so a phone may do better or worse. The numbers are in [the floor](parts/floor.md), section 6.
- How fast one thousand people *think* with the later parts, each with needs of their own in the middle of a meeting.
- Seven parts were rough stand-ins. Boar, crag, bog, water, tower, carts, food, jobs with grades, children, leaders and other lands have only numbers on paper. Pictures and pages of the joined game do not exist.
- Asleep nights that pass faster were never seen to matter in the trial.
- Raiders were never run. Only wolves' tracks stood for danger while closed.
- Several players in one world: the log has room for who did what. Nothing was tried over a network.

## Homes

The real part, by `scripts/game/homes.check.mjs`; the page by one thumb in Chromium.

| What | Measured |
| --- | --- |
| A house by one, two and four | 9,600, 4,800 and 2,400 ticks |
| Two, and two who join | All with a bed on day 1.5 in the middle, day 2.1 at the latest, 100 valleys |
| Ground for four houses | 200 of 200 valleys |
| A night on the page, all asleep | 6.4 s |
| Lay out, build, sleep, draw and pour by touch alone, 390 x 844 | 30 of 30 valleys; a night 7.6 s at most from when everybody lies down, and up to 9.8 s until they do; by the keys alone in one |

**The night begins when the last one lies down.** Where the fire by the store needs wood at dusk, whoever feeds it first goes there and then to bed, and until then the time goes by at its usual speed. From the button to the morning that made up to 18 s in a few valleys.

**The made-up world of 5,000** is over its limits. A second of it, nine runs of each in turn on a quiet machine: half 2.2 to 2.6 ms without this part and 3.5 to 4.2 with it, against a limit of 4; 95 in 100 were 5 to 7 ms without and 10 to 13 with it, against 15. In `big.mjs` itself, on a slower moment of the same machine, it was 7.7 of 4 and 20 of 15, where 3.5 and 8.8 were measured before: it fails there. People who stood by a fire all day now walk for water, and that is most of it. The other scenes hold; a night of 36 hours closed takes 1.7 s of 2.5 where it took 0.7. A day closed was once 4.9 s of 2, and 1.2 to 1.6 in every later run.

### What other files would have to change

**`scripts/game/life.check.mjs`, the three rows of missed days.** They measure how far the pace drops with hunger, and hold somebody awake for days to do it. Whoever is held awake is worn now, and slower for that. In `missed`:

```js
G.paceOf(p.w, { ...q, down: null, health: 10, worn: false }, 'work', true)
```

**`scripts/game/hands.check.mjs`, two rows.** `hands/rest` stands back where `homes/lie` is offered, so the check has to press that one, and a night in the open costs 1 health. In `CAME` in place of the line `'hands/rest'`, and beside it:

```js
'homes/lie': (p, o) => !!p.p(p.a).plan?.steps.some((s) => s.do === 'sleep' && s.at === o.give.d.at),
'homes/draw': (p) => p.p(p.a).load.water > 0,
```

In `buttons`: `if (o.act.kind === 'homes/lie') p.run(1);`, and since water is not offered in every valley's scenes, `missing` has to leave out `homes/draw`: `k !== 'homes/draw' &&`. In `rest`: the third case is `[c, null, 0, 4]`, and the button is `p.press('homes/lie', (o) => !!on || o.give.d.at === null, 0)`.

**`src/game/page/frame.ts`, `people`.** Of what several painters lay over somebody only the last is drawn, so the roll of whoever has no bed takes the place of the feather or the sash. They should add up:

```ts
const lay = (a: Shift['over'], b: Shift['over']): Shift['over'] => (a && b ? { key: `${a.key}+${b.key}`, draw: (c, x, y, s) => { a.draw(c, x, y, s); b.draw(c, x, y, s); } } : b ?? a);
// and in the loop over PEOPLE, for `over: over ?? sh.over`:
over: lay(sh.over, over)
```

**`src/game/page/frame.ts`, `people`, the cart.** Whoever pulls one is drawn inside the cart's picture and hidden as a person, so worn, dry or without a bed cannot be told there. What is laid over them could still be drawn. Not tried yet. After `if (!sh.hide) standing.push(…)`:

```ts
else if (p.pulls && sh.over) { const o = sh.over; const st = s; standing.push({ pic: { key: `over|${o.key}|${st.faceRight}`, w: 64, h: 48, ax: 32, ay: 38, draw: (c, px, py) => o.draw(c, px, py, st) }, x, y, foot: at[1] + 1 }); }
```

`drawnAs` in `homes/paint.ts` would then give the roll and the pail there too, in place of `if (p.pulls) return {};`. A bent back at the shaft is a matter for `drawPerson`.

**`src/game/parts/hands/rules.ts`, `next`.** Once `work` is there, the hardy and whoever a squad keeps up stay up a little after dark: `homes` has nothing for them then, and `hands`, asked last, puts them to bed by its own rule, which knows nothing of given beds. With `rules.work` set by hand they stay up with this in place of `if (dark) return lie();`:

```ts
if (dark) return w.rules.homes ? idle() : lie();
```

**`src/game/core.ts`, `stay`.** It changes who belongs to a town without building the lists by town again; `homes` counts whoever is at a task over the whole land for that reason.

**`src/game/page/frame.ts`, `people`, somebody asleep in a house by day.** They are hidden, but their outline and the bar are still drawn over the door. Not tried yet. In place of `if (p === me) mark(v, p, s, [x, y], shine, dd, sh.over);`:

```ts
if (p === me) { const inside = !!sh.hide && !p.pulls; mark(v, p, s, inside ? [x, y - HOUSE.up] : [x, y], shine, dd, sh.over, inside); }
```

**`src/game/page/`, what a new pair of eyes stumbled over and this part cannot reach.** A tap on a town's name in the wide view comes down there and opens no card (`engine.ts`), so beds against people are read from the store's card. The blue drops of `tired` (`art-people.ts`) are taken for thirst. "It is getting dark" is still there at first light when the night went by quickly (`TheGame.tsx`). While somebody builds, the percentage is that of the piece and begins again with each. A worn person stands upright in the picture on their card. A tap on two who stand behind each other opens the card of the one behind. A sleep by day goes by at the usual speed, nearly three minutes. After water is poured in, `hands` offers to pick it up again as the first thing (`hands/rules.ts`).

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

## The river

All **measured** on the rules in Node or in Chromium without a graphics chip.

| What | Result |
| --- | --- |
| A tree across, one or four people | Over in 200 of 200 valleys, 10 s in the middle one, 12 at most; a tall tree stands ready in all |
| A raft with its goods ready, two and four | 200 of 200, 100 and 50 s |
| A bridge with its stone ready | 200 of 200. In 156 a cart gets on to the landing over there without a road being cut |
| Somebody steered towards the marker who presses the first button | 100 of 100 over, 14 s in the middle. With the marker on `narrows` itself 99, and by touch one of 30 stood there with no button |
| By touch alone at 390 x 844, from the first screen | 30 of 30 over, 45 s in the middle and about 15 taps; two rafts tied and ridden, their wood put into the arms by the check |
| By keys alone at 1280 x 800 | 5 of 6 by the tree, one raft. The sixth was the script, which walks straight at the river |
| High water, 100 days closed | 1,578 of 20,000 days, 16 at most in one valley, never two running |
| The made-up world of 5,000, before and after | Half of all seconds 3.4 and 3.6 ms of 4; the longest tick 3.8 and 2.8 ms of 16; opened in 32 and 40 ms of 60 |
| The river's own part of a tick, 500 near | 0.02 ms, 0.09 at most |
| What is drawn for it | Up to 32 pictures, 0.11 ms a frame |
| The crowds on the page | The row failed once in the whole run (33 frames a second at worst, 2 of 3 runs hold). By itself it held in 2 of 2 runs with the river and in 1 of 2 before it |

**A press does what is written there.** For a time the page took a press within a third of a second after a change as meant for the button before it. Whoever pressed a button as it appeared then got something else than it said: "Pick up wood" ended with food in the arms. Now it is what the button said as the finger came down, always, and buttons still wait 0.35 seconds before they change and never change under a finger.

Not tried: a real phone, a cart over the river in the page, more than one player, and any night of wading in the page. Whether it is fun is unknown.

## Night

- The adventurous lose one more on every hurt, by the core. A night wet through costs them twice what it costs others.
- A squad's light tied by a `plan` left the bearer behind, and the squad walked on in the dark. Tied while walking there is one light all night, in 10 of 10.
- Speed, **measured** in Node and in Chromium without a graphics chip, the floor and this part in turn. 500 in squads in deep night: half of the ticks 0.02 to 0.03 ms and 0.02 to 0.03, 99 in 100 under 2.0 to 2.9 ms and 1.7 to 2.3, the beginning of an hour 2.6 to 4.0 ms and 3.5 to 4.3. Drawn at 390 x 844: 46 to 51 frames a second and 47 to 53.
- **Does not hold:** the world of 5,000 by day has a limit of 4 ms for half of its seconds. `big.mjs` whole, in turn: 4.0 and 4.9 ms on the floor, 5.9, 5.0 and 5.1 with this part. Twelve fresh starts each: 4.8 ms in the middle on the floor and 5.1 with it, 5.6 and 8.9 at worst. The functions of this part take 2 to 3 in 100 of that time; where the rest comes from is not known. Everybody far went over its 50 ms once on each side (73 on the floor, 51 here). A crowd of 100 at work in deep night takes 0.92 to 0.99 ms of 1, and 0.43 to 0.71 on the floor: that one has little room left.
- Each torch written into the slice by itself held a tick up for 30 ms, when hundreds are tied at once. Now they are counted together.
- A camp fire alone on the far bank was left again, through the dark river, in 50 of 50 valleys: `hands` sends everybody home whose store is over the water. Now they lie down by it, and see to wood enough until morning first.
- A squad that counted the torch of somebody steered who came by put its own out, and was dark once they had parted. It keeps its own.
- A far land lives an hour at a time, so a fire that goes out at 19 is lit again by 21 there.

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
| Two, and two who join | All with a bed on day 1.5 in the middle, day 2.2 at the latest, 100 valleys |
| Ground for four houses | 200 of 200 valleys |
| A night on the page, all asleep | 6.4 s |
| Lay out, build, sleep, draw and pour by touch alone, 390 x 844 | 30 of 30 valleys, a night 8.5 s at most; by the keys alone in one |

**The made-up world of 5,000** costs more, because people who stood by a fire all day now walk for water. A second of it, six runs of each in turn: half 4.5 ms at best and 5.5 in the middle without this part, 5.2 and 7.9 with it, against a limit of 4; 95 in 100 were 11 and 15 ms without, 16 and 23 with it, against 15. About a seventh of the time is this part's own; the rest is the walking. Two things of its own were much dearer at first: sorting every bank for each trip, and counting everybody once for each task. Asking for light only after dark in `advance` made no difference that could be told from the noise.

## River, night and homes in one valley

The three were made apart, each on the floor alone. `scripts/game/together.check.mjs` holds what they do to each other.

### What was wrong only once they were together

| What | What it is now |
| --- | --- |
| Timber laid ready for a raft was counted on as wood for the camp fire, and nobody fetched any | Only a store, a heap and a cart hold firewood |
| Whoever sat up by the fire of a town out of sight stood 13 cells from it, and what they put on went nowhere | They walk to the fire first |
| A watch at one store kept the fire of the other from being fed | A watch counts for the fire it is at |
| The hardy lay in the open beside a camp that had no fire yet | They stay up longer only once there is work for them |
| A plan without a single step stopped the game | It is passed over |
| At dusk by the narrows the first button was to fell the tree across, before the light and the bed | In the dark the river's own work comes after them |

Then the joined rules were read, and the page was played, by two who had not seen how either came about:

| What they found | What it is now |
| --- | --- |
| A raft at the landing counted as a dry way home at night, and people waded in the dark | `offers.river.dry` answers for a walk from one cell to another; a raft is none, nor is a trunk where the shallows are the shorter way |
| A house laid out over the river became the town's: its timber was swept off, and its beds given to people of the other bank | It is the town's only where a trunk or a bridge leads there |
| Somebody lay by a fire on the far bank beside a house with a free bed | The bed comes first: `offers.homes.bedBy` |
| Sent home before dark with two loads, one was lost in the river | One is laid down first |
| The fires of the night still burnt wood that lay by the landing | A heap within 5 cells of the landing or the narrows is left alone |
| After a cart had come over the river, things stood in another order than in the same world opened from its save | A list of things is in the order of their numbers, whatever has happened |
| A look at the world before or during an absence changed what the hours brought | What is looked up about torches is forgotten at every hour |
| Two windows on one valley wrote over each other's copies, until the valley could not be opened | The window that opened it last goes on, the other stands still, says so and can take it back. A save that is already so opens at its newest whole copy |
| A sheet closed and another opened within a moment, and the next closing left the game | Whether there is something to go back from is read from the browser, not remembered |
| Two quick taps on a button: the first began the work, the second sent them walking | For a third of a second a second tap on the same spot does nothing |
| A finger put down on "Stop" as the work ended opened "More" | A button takes only a press that began on it |
| To bed in a house after two in the night, and in the morning "The fire went out" | The button says that too little of the night is left, and the morning says the same |
| "Pour the water in" beside "Put water in" | They name the barrel, the store and the cart |
| The names of places in the wide view are moved to make room, and a tap on one went to the ground under it | It goes to the place |
| The ring stood at the very edge of the ground from which the tree falls across, and one step on the button was "Fell the tree" | It stands where all of the ground around will do, never between the tree and the water, the button is there wherever the ring lies, and from the wrong side the button is there with the reason |
| With a trunk over the river the line still asked for a way over | It says that the trunk lies there and can be walked |
| Water, the river and the keys were explained nowhere | In "How to", which is there for the keys as well; the first hints are given for keys too |

Seen and left: after the river the line at the top is empty until later parts have something to ask; a file that was kept cannot be opened again from the page; a cart counts the wood in the arms and a raft only what lies by the landing.

### What the parts had asked for

| Asked | What came of it |
| --- | --- |
| A cart on a raft | Drawn once, on the raft, for the whole ride |
| A cart on the bridge | On the boards, as high as they are where it stands; on a slope the shaft bends |
| A ride that was stopped | Given up: the effect `undone`, by which a part drops work of its own kinds that was begun. The river looks for it five times a second, so it does not matter how somebody stopped, and no part has to be told |
| The camera stays on the bank until a ride is over | It goes along, and so does the tap on whoever is aboard |
| Sleeping on the trunk | Not offered there, nor in the shallows, and whoever has no fire walks off it before they lie down: `bedded` in the core |
| A line for wading before the two have met | **Not done.** Until then the one line is the way to the other fire; who carries two loads is stopped before the water and told why |
| A squad ordered to lay the tree | **Not done**, it belongs to `lead` |
| What several painters lay over somebody | All of it is drawn, in the order of the parts |
| Torches in the wide view | They light the ground, one light for a squad; the small flame stays as the mark |
| The list of all that gives light | `lampsOf` in the core |
| The tip at dusk | Names a fire, a torch and a lamp post, and is said only in the second half of the day, never at first light |
| A spear, a sack or something taken up puts the torch out | The button says so |
| Somebody sent to a fire stands in it | They stop two cells short, on the side they come from |
| A lamp post answers only on its foot | As tall as it is drawn, and before a heap on the same cell |
| `trips`: a choice to stay dark | **Not done**, it belongs to `trips` |
| Whoever `homes` leaves up is put to bed by `hands` | They stay up |
| `stay` and the lists by town | Who lives in a town as a guest is a list of its own, `guestsIn` |
| A tap on a town's name in the wide view | Comes down there and opens its card |
| The blue drops of somebody tired look like thirst | **Not done**: that figure is shared with the valley of the site, which stays as it is |

### Checks that were changed, and what each still catches

| Check | Change | It still fails when |
| --- | --- | --- |
| `hands`, every offer | A button of `hands` or `life` must do exactly what the list says it does. A button of any other part must change something and be refused nothing, so a new part needs no line here | A button of `hands` or `life` does nothing, or something else, or is missing from the list |
| `hands`, a cart | The wood is counted before and after, not against a fixed number | A load is lost or made |
| `hands`, a way for a cart | The spot is not beside the narrows, where a tree could be felled over the river | The way is not cleared, or gets nobody through |
| `hands`, in the dark | One scene lives in a world from before `homes`, so that the button that `homes` replaced is still pressed | Old games lose their button for lying down |
| `hands`, a night | It presses the button of `homes`; a night in the open costs one health | The night costs nothing, or more, or heals without a bed |
| `life`, the start | It asks that the line to the other fire is gone, not that there is none | They have met and are still sent to meet |
| `life`, missed days | Whoever is held awake for it counts as rested | Hunger slows by another amount |
| `river`, wading | They are wet at some moment on the way; by a fire they may be dry again on arrival | Somebody comes over dry |
| `night`, all | Players keep to their bank in the dark, lie down by the button of `homes`, and one bed is taken away each evening where a row is about somebody with none | As before: somebody hurt, a fire out, a light missing |
| `night`, light at 19 | Builders at a house may be as far as 14 cells from a light | Anybody else is out in the dark, or builders farther off |
| `river`, the wrong side of the tree | The button may be there with its reason, and whoever looks for a place to fell from passes it over | It can be pressed there, or bridges |
| The laws, 200 letters | The quickest of up to 16 openings counts and not of 4, because others are at work on the machine; the limit is the same 50 ms | An opening takes longer than that on its own |

### The first days, from the first screen

`whole.mjs`, by presses alone, only the clock hurried: 30 of 30 valleys by touch at 390 x 844 and 6 of 6 by keys come to a finished house, through the first night and over the river. The middle one has a house after 1.2 days and is over the river soon after, with 111 presses by touch and 239 by keys. All of them went over by a tree felled across; the raft and the bridge are gone over in `river.check.mjs`, and by hand for the pictures. Earlier rounds had 28 and 29 of 30, and each of the misses was the ring by the tree or the script itself.

### Speed

Measured in Node, each version in turn on one machine with nothing else running, three runs of each: the middle, and the lowest and highest in brackets. Milliseconds. The machine was itself up to half as fast again from one minute to the next, so only versions measured in the same turn can be compared.

| | Floor | River alone | Night alone | Homes alone | All three |
| --- | --- | --- | --- | --- | --- |
| 5,000 by day, half of all seconds, limit 4 | 4.0 (3.0 to 4.8) | 4.2 (3.6 to 4.4) | 5.0 (4.0 to 6.0) | 7.0 (5.4 to 8.7) | **3.8 (3.1 to 4.5)** |
| 95 in 100, limit 15 | 11.8 (8.2 to 12.0) | 12.5 (9.4 to 13.5) | 10.6 (9.6 to 16.1) | 21.7 (19.8 to 22.1) | **14.2 (12.3 to 17.5)** |
| 100 at work in deep night, half of all ticks, limit 1 | 0.52 (0.37 to 0.56) | 0.43 (0.37 to 0.69) | 0.63 (0.51 to 0.82) | 0.51 (0.48 to 0.52) | **0.27 (0.27 to 0.32)** |

Merged and before any change it was 7.8 (7.6 to 7.9), 95 in 100 at 23.4, and 0.62 by night; the floor in that turn 5.2, 16.2 and 0.42. `big.mjs` three times after it, whole: 2.4, 2.1 and 2.9 ms of 4; 7.4, 7.9 and 10 of 15; 0.26, 0.29 and 0.33 of 1.

What was changed, nobody doing less for it: a walk is asked after many times a tick and is now counted on from the last answer; the search for a way leaves out cells that are nearer already; the parts, the names of work and the lists of who is where are looked up once and not for every person; who is at work on which cell is a short list and not a map of the whole land; a town counts what is on its way only until it has enough.

**On the edge:** with everybody far, the worst single second was 25, 68 and 49 ms of 50 in those three runs. It is the first hour ever lived in a process, before the code is warm. The floor does the same in turn: 35 to 45 ms, and 38 to 45 with all three. It was left as it is, and so was its limit. Taken by themselves, the three runs in turn above also have one of all three over 4 ms, on a machine on which the floor had one at 4.8.

No rule set changed its number: none of the three had been played outside these branches, so there is no old game to keep.

## Boar

### What was tried, and what stands

| Tried | What stands now |
| --- | --- |
| The boar and the bushes made with the survey, in `land` | Made on the first tick or hour that is lived there: the first town and the first two people keep the numbers other checks name |
| He went for whoever stood on his ground, again and again: one press and a minute without a hand on it, and somebody was down in 13 of 60 valleys | Whoever he has run into and who stays there and does nothing he lets be, until somebody thrusts at him or they move. One press costs one charge |
| Everybody on his ground counted | Only whoever is being controlled, whoever follows them, and whoever does work of this part: `hands` sends people into that wood for berries and does not ask where his ground is |
| Food had to lie on his ground, so feeding him began with a charge | It is laid from the grass beside it |
| "While he eats", with a quarter of a load left | The button counts what is before him against the work at that person's pace, and names the price when it will not do |
| The fence always from the same end | Where water lies beside that end there is no grass to set it from, in 3 of 200 valleys: then the next cell with a safe place comes first |
| A hurdle set while standing on its cell: the work went by and nothing came of it | The button says that somebody stands where it goes |
| Dazed for 60 ticks, a thrust taking 40 | 80, and a thrust that has begun is let finish: with a tree between, the walk to him alone takes half of it |
| He charged from where he lay. The thicket is full of trees, so 1,454 of 1,660 pickings beside him went through untouched while the button named a price | He goes round to where nothing stands between. The price is true at 1,844 places tried, 30 of which he cannot get at, and there the button names none. The tree is still the careful way: a step behind one while he scrapes |
| Going round to any cell with a clear line, chosen again each second | Within three cells of them, or he forgets them on arriving; and he stays with whom he set out for, or he walks to and fro between two people for ever |
| He ran into whoever stood in his line, also whom he meant to let be: aiming at one, he hit another again and again, up to 8 health for one press | Whom he lets be he runs past, unless it is them he is after |
| The price while he walks to food, from where he is | From every cell he still comes by |
| Food thrown from his own ground, with no price: he came to their feet and charged | Only from the grass, and the button says so |
| Food for him only through `hands/down`, last in "More" | A button of this part, `boar/feed` |
| The card with "Go there", the only button on it, which walked them onto him | To the edge of his ground |
| The next hurdle shown only within reach | The whole line, and a ring where to stand |
| The line he will run along, drawn to where a walk had begun | To where they are now |
| The prices only on buttons, one at a time as one comes near | All of them on his card as well, leaving him be first |

He does not stop for a bow yet in play, because nobody makes one before `jobs`; the rules for it are lived in `boar.check.mjs`. The same goes for a good hunter, and for holes, which wait for the fields of `food`.

### Lines for other parts

| Where | Line | Why |
| --- | --- | --- |
| `hands/rules.ts`, where people who are not being controlled are sent for berries or to a tree | leave a cell out when `others.boar.minds(w, land, cell)` | So that nobody is seen picking beside him. Until then he lets them be |
| `hands/rules.ts`, the offers `hands/forage` and `hands/fell` | not offered, or with what a charge costs, where `others.boar.minds(w, land, cell)` | On his ground they stand beside this part's buttons without a price, and a charge there costs the same |
| `work` | hands out `boar/fence-`, `boar/pick-` and `boar/fill-` | No part asks for `tasks` yet, so until then only whoever is being controlled sets hurdles |
| `river.check.mjs`, `swept`, after `p.alone();` | `for (const x of thingsOf(p.w, L, 'boar/boar')) p.put(['boar', { do: 'gone', id: x.id }]);` | In valleys 105 and 147 a load of food comes ashore beside his ground, and he eats it. With the line 200 of 200 |
| `night.check.mjs`, `trip` | `(p.p(i).hand !== 'torch' && !litAt(p.w, L, p.at(i)))` for `p.p(i).hand !== 'torch'` | In valley 8 they walk in the light of the squad beside them and need none of their own. Without this part the same happens in valley 47. With the line 10 of 10 |
| The page | health where it can be seen whenever it is not full; the general tips held back while a boar is within 12 cells | Prices are named in health, and it shows only on somebody's card. Somebody who played it in a browser missed it, and had a tip come up during a charge |
| `src/Catalog.tsx`, "The wolf is a picture of a wolf" | for "he is no more alive than the wolf is": "on the homepage he is no more alive than the wolf is, and in the game he stands, goes round, charges, eats and runs (`parts/boar`)" | The note was written before he was |
| `src/Catalog.tsx`, "The early places are drawn in every state…" | after its first sentence: "In the game the boar's thicket is lived in: six bushes, his ground, the hurdles (`parts/boar`)." | The same |
| `page/frame.ts`, `see` | the feet of `boar/boar`, when he is within 12 cells of whoever is being controlled | So that the trees before him turn part clear, as they do before people. Until then his own picture is laid over them, faintly |

### Measured

`big` before and after, in turn on the same machine, with nothing else running. Three runs before and three after, milliseconds; the third after is the one within `check:game`.

| Row | Limit | Before | After |
| --- | --- | --- | --- |
| 5,000 people, a second, half | 4 | 2.8, 2.0, 3.3 | 2.3, 3.8, 3.4 |
| The same, 95 in 100 | 15 | 13, 8.4, 13 | 9.0, 15, 13 |
| The same, the longest tick | 16 | 15, 11, 10 | 10, 7.8, 12 |
| Everybody far, the worst second | 50 | 29, 27, 48 | 61, 40, 62 |
| A night closed | 2,500 | 1,357, 1,645, 1,534 | 1,428, 1,148, 1,674 |
| 500 in squads by day, 99 in 100 | 4 | 3.1, 1.7, 3.0 | 2.3, 2.4, 2.8 |
| The same, the beginning of an hour | 16 | 14, 7.2, 9.7 | 7.5, 14, 8.8 |
| 100 at work in deep night, 99 in 100 | 4 | 2.5, 2.4, 2.7 | 2.0, 3.3, 3.2 |

This part's own share, by a clock around each of its functions: in the world of 5,000 a second costs it 0.06 ms at half and 1.2 ms at worst; with everybody far it is 0.4 ms or less of the worst second.

"Everybody far" is at its limit with or without him. The same build with his rules switched off and on, ten runs each in turn: off 23 to 61 ms, 43 on average, over 50 in 3; on 26 to 58 ms, 46 on average, over 50 in 4. What makes it is the hour's work of all parts, which falls into the seconds 39 to 42 of that row. The last run of all, on the rules as they are now: 44 ms. Whoever owns `core` could spread it over more ticks.

By touch alone at 390 x 844, 30 valleys: 30 played through, 15 by the fence and 15 by the spear, all with the person on their feet at the end, health 6 to 10. In 10 of them the script came to the bush when he had already eaten too much for a whole picking, the button said so, and it did not press. On an earlier turn somebody worn out went down in valley 22: they fought in the open at 2 health a charge, as the button said.

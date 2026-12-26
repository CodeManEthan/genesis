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
| Two, and two who join | All with a bed on day 1.5 in the middle, day 2.1 at the latest, 100 valleys |
| Ground for four houses | 200 of 200 valleys |
| A night on the page, all asleep | 6.4 s |
| Lay out, build, sleep, draw and pour by touch alone, 390 x 844 | 30 of 30 valleys; a night 7.6 s at most from when everybody lies down, and up to 9.8 s until they do; by the keys alone in one |

**The night begins when the last one lies down.** Where the fire by the store needs wood at dusk, whoever feeds it first goes there and then to bed, and until then the time goes by at its usual speed. From the button to the morning that made up to 18 s in a few valleys.

**The made-up world of 5,000** is over its limits. A second of it, nine runs of each in turn on a quiet machine: half 2.2 to 2.6 ms without this part and 3.5 to 4.2 with it, against a limit of 4; 95 in 100 were 5 to 7 ms without and 10 to 13 with it, against 15. In `big.mjs` itself, on a slower moment of the same machine, it was 7.7 of 4 and 20 of 15, where 3.5 and 8.8 were measured before: it fails there. People who stood by a fire all day now walk for water, and that is most of it. The other scenes hold; a night of 36 hours closed takes 1.7 s of 2.5 where it took 0.7. A day closed was once 4.9 s of 2, and 1.2 to 1.6 in every later run.

### What homes still asks of the page

**`src/game/page/frame.ts`, `people`, the cart.** Whoever pulls one is drawn inside the cart's picture and hidden as a person, so worn, dry or without a bed cannot be told there. What is laid over them could still be drawn. Not tried yet. After `if (!sh.hide) standing.push(…)`:

```ts
else if (p.pulls && sh.over) { const o = sh.over; const st = s; standing.push({ pic: { key: `over|${o.key}|${st.faceRight}`, w: 64, h: 48, ax: 32, ay: 38, draw: (c, px, py) => o.draw(c, px, py, st) }, x, y, foot: at[1] + 1 }); }
```

`drawnAs` in `homes/paint.ts` would then give the roll and the pail there too, in place of `if (p.pulls) return {};`. A bent back at the shaft is a matter for `drawPerson`.

**`src/game/page/frame.ts`, `people`, somebody asleep in a house by day.** They are hidden, but their outline and the bar are still drawn over the door. Not tried yet. In place of `if (p === me) mark(v, p, s, [x, y], shine, dd, sh.over);`:

```ts
if (p === me) { const inside = !!sh.hide && !p.pulls; mark(v, p, s, inside ? [x, y - HOUSE.up] : [x, y], shine, dd, sh.over, inside); }
```

**`src/game/page/`, what a new pair of eyes stumbled over and this part cannot reach.** A tap on a town's name in the wide view comes down there and opens no card (`engine.ts`), so beds against people are read from the store's card. The blue drops of `tired` (`art-people.ts`) are taken for thirst. "It is getting dark" is still there at first light when the night went by quickly (`TheGame.tsx`). While somebody builds, the percentage is that of the piece and begins again with each. A worn person stands upright in the picture on their card. A tap on two who stand behind each other opens the card of the one behind. A sleep by day goes by at the usual speed, nearly three minutes. After water is poured in, `hands` offers to pick it up again as the first thing (`hands/rules.ts`).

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

## Work

**Other parts' checks with this part there.** All of `life` and `hands` hold as they are, and so does `laws` but for "random letters changed in a tail", which measures milliseconds and was run beside other work. Seven rows took for granted that nobody does a hand's turn by themselves. Each line below was tried on a copy: every row holds with it. None of these files was changed.

| Where | Why it fails | As it is | As it has to be |
| --- | --- | --- | --- |
| `night.check.mjs`, `calledUp` | The number of the squad is read before the land catches up, and a tree felled in that hour takes it | ``const id = `s${p.w.next}`; p.watch(); p.put(`` | ``p.watch(); const id = `s${p.w.next}`; p.put(`` |
| `night.check.mjs`, `town` | The hardy one works on for a while after dark and brings wood while it is counted | `if (near) p.watch(); const home =` | `if (near) p.watch(); for (const q of Object.values(p.w.people)) if (q.trait === 'hardy') q.trait = 'adventurous'; const home =` |
| `homes.check.mjs`, `leave` | The others build at the site in the hour in which it is put there | `p.to(7); const id = site(p, c, 12);` and `finally { part.next = next; } return {};` | `p.to(7); const { part: work } = G.PARTS.work; const { next: listed } = work; work.next = () => null; const id = site(p, c, 12);` and `finally { part.next = next; work.next = listed; } return {};` |
| `river.check.mjs`, `byTree` | Those who helped carry their wood to the store while the first one crosses | `{ const o = p.be(i); if (o.go(to) < 0) return { bad: ` before `is not over` | `{ p.p(i).load = { wood: 2 }; p.p(i).plan = null; const o = p.be(i); if (o.go(to) < 0) return { bad: ` |
| `river.check.mjs`, `twelve` | People who are not in the squad fell trees meanwhile, so there is more wood and not less | ``const was = there(p); const come`` and ``if (there(p) !== was) return { bad: `there was ${was}, there is ${there(p)}` }; return trunk`` | ``const come`` and ``if (p.sums().length) return { bad: `lost: ${p.sums()}` }; return trunk`` |

**A fire that goes out over two who sleep, in `night/rules.ts`.** In one valley of 100 (29) two on the far bank lie down by a fire that burns until 23. `lastsAll` counts the wood within 8 cells of the fire, but it is `nearBy` that feeds it, within 8 cells of whoever sleeps two cells away: a pile between the two is counted and never burnt. In `lastsAll`, `apart2(x.at, f.at) <= 64` has to be `<= 32`. Tried: 100 of 100. With `<= 4` it was 62 of 100.

**Wrong here, and put right.** Each of these was found by the checks of another part:

- Somebody with a full load was given an errand by hand and laid the load down: water drawn at dusk did not come home. Whoever carries something brings it home first.
- A far land lives an hour in one go, by the clock of its beginning. What was begun at 18 ended there in the dark. The hour in hand counts as gone.
- `homes` leaves up whoever is not tired, and `hands` then sent them home through the river in the dark. They stay on their bank now, in a bed or by a fire.
- The pile at the camp was left full when nothing was short. It is brought home once the timber is in.

**Hauling comes first**, the table of `testing.md`, as far as one part can fill it: 100 valleys, 12 days, one town of 4 to 12 people, one valley in four watched. 94,843 hours of people by day.

| | Measured |
| --- | --- |
| Heaps fetched from over 20 cells away, with full arms or all there was | 8 of 8. Few lie that far: they fell and gather near the store |
| Long walks with nothing in the arms on the way home | 0 of 181 |
| Idle by day while the town lacks wood or meals | 7 hours of 94,843 |
| From the first lack to somebody on the way | 4 times nobody was, for two hours at most, seen hour by hour. The three looked at were on the first day: meals at two thirds of their number, and everybody building the house they had no beds without. A bed goes before a number that is over half full. The table asks for one hour: this line does not hold everywhere |
| Went for a load that was not there when they set out | 0 of 4,792 |
| Set out by day for a walk that ends in the dark, reckoned by the length of the way | 3 |
| Wood under half its number at 18, after day 6 | 0. Over twice its number and 5 more: 2 evenings of 600 |

Walks between two towns are in `work.check.mjs`: 762 long ones, 95 in 100 with full arms, 4 with all there was, 2 empty. A week with 5,000 people was not measured by itself; `big` has days with nobody looking. Watching a town for ten minutes and guessing what five people do was not done by a person.

**Found by playing it on the page, and put right.** A town told to keep 14 wood had 12 after 36 hours. The tree felled for the store fell beside the great way, its wood counted as the way's, and they laid road all day. Wood at their feet goes to the store while it is short, and trees within 4 cells of a stretch are left for the way. It takes one or two hours now. The way began under the store, where nobody could see who was at it: it begins two cells out. The page takes Tab for the next person, so no button in a card can be reached by keys: K steps into this panel.

**Found by a reader who had not seen it made, each shown by a script, and put right.**

- In a second town near the rim people felled trees nobody can stand beside, over and over: 660 times of 682 in one valley. Only trees within an arm's reach of open ground count now.
- One stone lying by a stretch stopped the great way for good: it waited for three more that never came. With no more to come it is laid in wood.
- A number set in a town's first hour took the other lines away until the next morning.
- A place over the river had the price of both banks, and only one was laid. The way goes as far as the crossing, and the price is for that.
- What lay in a town nobody lives in any more was never fetched.
- Water put in the store while the barrels were full stayed there.
- Seven rows of the check could not fail. Three were tried on builds broken on purpose: with nobody bringing anything home the two towns fail 12 of 24, with no promises of loads twelve people fail 16 of 16.

**Not put right:** a store emptied by hand while somebody is on the way to it, to haul from it: they set out with nothing in their arms and turn round at the next full hour. The list of tasks of all parts is made again for each person who gets that far down the list, and not once for a town: kept for a tick it could be an old one after a tap, and a copy would go on differently. See the speeds.

**Found by somebody who played it, 2 to 30 people in five valleys, one to six days, and put right.**

- At dusk the barrels are drunk down, and seven people went out for water in the dark. It waits for daylight now.
- The rows of the panel moved under the thumb when a number was set by hand. The knot has a place of its own beside the good.
- "Nothing is short" stood above red lines: it was about yesterday and did not say so. It does now.
- "One person most of a day" for a stretch: it is 16 hours of work, and the panel says 16.
- The panel says when the two have not met yet, that they bring in more than the number when nothing is short, and what becomes of a way that was begun.

**Seen, and left as it is.**

- From about three in the afternoon more and more people sit by the fire, with the great way unfinished: only a quarter of a town goes to it, and nobody begins what would end in the dark.
- A stretch goes in at the end of its hours, not little by little in the way's length. A piece of the yard goes up without a word.
- A yoke is offered to whoever has withies in their arms; with wood alone nothing says that there is one to make.

**For others, from the same playing. None of it was changed or tried.**

- `homes`: a house may be built on the great way. In `barred`, `homes/rules.ts`, a plot whose walls or door touch a cell of a `work/road` would have to answer `'way'`.
- `life/panel.tsx`: the line "Lying about" comes and goes and moves everything below it by a row. "Go there" stands under the places of the great way and reads as if it were about them.
- The page: Tab in the wide view begins its round again whenever somebody walks; Tab with a panel open closes it unless K was pressed first, and the list of keys does not name K; Escape in the wide view opens the menu on "A new valley"; a long name of a town breaks the card at the top; the camp has no name on the map; "takes 1 withies".

**The art.** `hands/paint.ts` still draws the water in the arms of somebody with a yoke, and `yokeOn` paints over it; a charismatic carrier may lose part of the sash. In `drawnAs` it would have to leave the armful out when `p.back === 'yoke'` and the load is water. The last two stages of a stretch use the hammer even where it is stone. The painter takes 0.02 to 0.04 ms a frame.

**Speed: about twice as fast as first built, and still over four limits.** `big.mjs`. "As first built" is three runs from an earlier day. "Without it" and "now" are three runs each, made in turn on one machine:

| | limit | as first built | without it | now |
| --- | --- | --- | --- | --- |
| a second near, half | 4 ms | 8.3, 12, 10 | 2.4, 2.4, 2.4 | **5.1, 6.5, 6.2** |
| 95 in 100 | 15 ms | 43, 52, 47 | 8.8, 9.2, 9.3 | **26, 33, 33** |
| the longest tick | 16 ms | 29, 17, 27 | 8.4, 8.8, 10 | 12, **19**, 14 |
| a minute to live again | 1000 ms | 1285, 1004, 1314 | 258, 270, 276 | 695, 996, 707 |
| everybody far, the worst second | 50 ms | 111, 130, 241 | 48, 33, 37 | 39, 40, **56** |
| closed, 36 hours | 2500 ms | 6591, 6108, 5576 | 1106, 1990, 1262 | **2504, 2503, 2806** |
| closed, a day more | 2000 ms | 4492, 5847, 4702 | 963, 798, 778 | **2507, 2787, 2414** |
| 500 in squads by day, 99 in 100 | 4 ms | 9.8, 13, 9.5 | 2.3, 2.0, 2.0 | **4.4, 4.5, 8.4** |
| 100 at their own work by day, 99 in 100 | 4 ms | 16, 9.3, 8.2 | 2.7, 2.6, 3.6 | **6.0, 5.5, 5.1** |
| 200 walking in a line, the worst second | 4 ms | 9.3, 10, 8.1 | 3.0, 1.7, 2.8 | 3.9, 3.4, 3.9 |

The same code a few hours earlier, two runs: closed 1839 and 1979, a day more 1520 and 1555, squads 3.9 and 3.7, own work 3.6 and 3.9, everybody far 20 and 22, and only the second near over its limit (4.6 and 4.8, 95 in 100 26 and 26). So all but the second near hold when the machine is quick and not when it is slow. Compare only runs made in turn. The size of a copy, 2.49 MB of 2.5, has next to nothing to spare: the next part that is joined may put it over.

*Where the time went, as first built.* Closed, half of 231,000 askings were by people for whom there was nothing to do. Choosing was about 45%, maps of walks about 13%, the core bringing people up to date 12%.

*Where it goes now, near.* In 14 of 30 seconds the far lands live their hour as well. In such a second about 60% is far people, 36% the choosing of this part (near and far), 9% the index of promises in it, 6% single walks, 3% maps of walks. No single line is as much as a tenth. In the other seconds most of it is the plain tick of 500 people.

*What does not hold, and why.* In the full hours of the morning and the afternoon the far lands alone take 15 to 35 ms a second. For 95 in 100 to be under 15 ms, a far person's hour would have to cost less than half of what it does. Spreading the far hour over more seconds lowers 95 in 100 and raises the half, which is over its limit too; fewer seconds do the opposite. 16 people a tick and not 18 gave 6.6 and 26 in one run, so it was put back.

*What was done, in the order of what it gained:* who finds nothing answers for the next like them until something changes; promises are undone one by one and not counted again; nobody looks at a task that can no longer be the best; a walk keeps its own path, and a map is only made for a place asked for six times; lists of people and things by land and kind; two walks for water in one go; with nobody near the far hour takes the whole hour.

*What was tried and left out:* four walks for water in one go, which made a copy 2.6 MB.

*Not explained:* 5 to 10% is booked at the one line in `advance` that calls `lives`. It is not `stir`, not memory and not the names of the work.

*Not tried:* one answer for several people of a far town at once. That is the likeliest way to halve a far hour.

**What was changed in `core.ts`,** for whoever joins the parts. Every rule comes out the same but for the three marked *other*, which make another world of the same seed:

- `listsOf`: things by land and kind (`thingsOf`), how many live in a town (`headsOf`), and whose plan, steps, hands or home changed (`stir`, `stirredIn`; `shuffled` when it may be anybody). **Code that changes one of these on a person outside `apply` has to call `stir`.**
- `moves`: `all` goes up with every effect and every good that changes hands, `sets` with what is neither somebody's own nor in a town's store. Whoever keeps an answer compares them.
- `gridOf`: a new grid takes over the maps that the change does not touch (`spared`).
- `cost`: a single search until a place was asked for six times, then a map; a walk once found is kept in `walks`. `field` works out the same numbers faster.
- `pathOf`, `trekOf`: a walk keeps its cells. *Other*: of several ways of the same length it may be another one.
- `share`: *other*: with nobody near the far lands take the whole hour and not half of it.
- `advance`: `goesOn` is the plain tick, `lives` is all the rest, as it was.
- `take`: whoever is steered gets a new plan object, so that what the old one promised is let go.
- Shared work that is done is compared by kind and place and no longer by a text.
- Of this part and not of the core: *other*: two walks for water in one plan.

**What is kept never changes the world.** `work.check.mjs`, "what is kept beside a world changes nothing": one world keeps everything, another by the same log is a new copy or an opened save every few ticks, 12 valleys near and 12 far. It was tried with one kept thing at a time left out of date (whose plan changed, the felled trees, the maps taken over, the heads of a town) and failed each time. With `moves` not going up when goods change hands it still held, so that one case is not proven by it.

A reader who had not seen it made found three more, each shown by a script and put right: somebody steered and let go before the next choice kept a promise that a copy did not have (62 of 126 went another way; the check has that case now); a trip's heap that becomes the town's; goods put on a heap in the middle of a far hour. No part does the last two yet.

**Two more rows of others.**

- `homes.check.mjs`, `elbows`: 16 of 20. Two are at the yard when the site appears, since every other site was taken away before. With `for (const i of l.slice(2)) p.w.people[i].plan = null;` before `p.be(l[9]); let most = 0;` it is 20 of 20.
- `night.check.mjs`, `town` near: 4 of 5 with the line above. Two people come free at 19 on the dot, `hands/tend` and `night/watch` each put a load on the same fire, and the three loads are gone at 3. No line was found that puts it right; the two rules would have to know of each other.

## Jobs

Lines that somebody else has to change. Each was tried on a copy of the repository, and is not changed here.

### Work that is lost when the wrong one of several finishes it (`core.ts`)

Three beginners build a cart, 15 loads of wood on the ground and one in the arms of the first. If one of the others finishes it, the work is gone, the wood lies there and there is no cart. `advance` clears the plans of whoever helped before it asks the part's
`done`, and `hands` counts the arms only of those who are at the same work. It was there before `jobs`; at 100 in 100 the sum happened to come out with the right one last, at 67 it does not. On the copy the cart stands after this change, in the branch of `advance` for `act`:

```ts
delete w.done[key]; step(); const made = q?.done ? q.done(w, p, act) : null; if (!act.own) for ( /* as it is */ ) /* whoever helped is done too */
if (made) apply(w, q!.name, made, bag); }
```

### Checks whose builders have to be good at it

A beginner builds at 67 in 100 and a house alone comes out rough. Rows about how long something takes, or that ask for three beds, need people who can build; and a stone bridge is only for a master. On the copy all of these rows hold with these lines.

`hands.check.mjs`, *a cart, by one and by three*, before `const act = { kind: 'hands/build-cart', …`: 10 of 10, 3199 and 1067 ticks.

```js
for (const i of l) p.p(i).practice = { builder: 60 };
```

`homes.check.mjs`, *a house by one, two and four* (6 of 6), *four with timber for five pieces* (20 of 20), *left at every piece* (4 of 4): this before `noSites`, and `able(p);` after `full(p);` in `time`, `short` and `leave`.

```js
/** Everybody builds well: for rows about how long it takes. */
const able = (p) => { for (const q of G.peopleOf(p.w)) q.practice = { builder: 60 }; };
```

And in `hand`, for *a house, a bed and water by the keys alone* (alone a beginner has 10 of 12 pieces by dusk, by touch as well, where the row does not ask for the whole), after `const me = __genesis.steered();` where the two have met:

```js
me.practice = { builder: 60 };
```

With that line in *by the keys*, and in `hand` for *by touch alone* too, a night in valley 2 takes 12.8 to 14.5 s of real time, where it took 8.0 to 8.5 before. No tick costs more: the other one feeds the fire until half past eight, and the page only goes faster once everybody sleeps. Without the line it stays under twelve (10.0 to 11.2 s). The limit would then be:

```js
if (morning - from > 16_000) throw new Error(`a night of ${(morning - from) / 1000} s`);
```

`river.check.mjs`, *the raft, four*, *a bridge, one*, *a bridge, four* and *both starts, by either, by three ways*, 200 of 200 each: a rough raft takes two and not three, and `river` itself says that a bridge needs a master. In `byRaft` and in `byBridge` after
`const ids = people(…);` the first line, in `starts` the second in place of the `p.set` that is there:

```js
for (const i of ids) p.p(i).practice = { builder: 300 };
p.set(me, { load: {}, ate: 1e6, practice: { builder: 300 } });
```

`night.check.mjs`, *a trip in the dark, alone and in a squad*, after `more(p, 7, at);` in `trip`. Over 60 valleys, and not 10, the row fails in 1 without `jobs`, in 4 with it and in 1 with this line:

```js
for (const k of G.peopleOf(p.w)) k.practice = { builder: 60 };
```

What is behind it belongs to `night`: slower builders are still at it at dusk, one of them has a torch in the hand, lies down with it, and is then the head of a squad. The torch of somebody asleep counts as the squad's light, so nobody else lights one, and the squad walks in the
dark for 375 to 450 of 600 ticks.

*A bed too few and 3 wood, 5 nights, near* fails in 1 of its 5 valleys now, and that is chance: over 40 valleys it fails in 3 without `jobs` and in 4 with it. The fire goes out at 3 at night in the hands of whoever sits up. It needs no line but a cure, or more valleys and a number that may fail.

`tidy.mjs`, *food by name only*: fish is food as berries are, and the draught is brewed from them. Two rows for `FOOD`:

```js
['src/game/parts/jobs/rules.ts', /HAUL|jobs\/(line|reach)/, 'what the line and the net give'], ['src/game/parts/jobs/table.ts', /draught:/, 'the berries in the draught'],
```

### What the others could ask or say

| Who | What |
| --- | --- |
| `hands` | A hunt takes only a spear in the hand. A bow should do as well: `p.hand === 'spear'` in the offer, in `ready` and in `done` of `hands/hunt`. Until then a bow is only quicker at snares. `hands/build-cart` never asks `makes`, so a cart is never rough |
| `homes` | It could say on the button, and not only on the card of the site, that a house comes out rough; and draw water at a `jobs/well` as at a barrel |
| `river` | There is no `river/sound`, so a rough raft stays rough |
| `lead` | An order to work hands out a master's act to anybody in the ranks: they get practice and it moves on, though only a master can end it. Only those for whom `makes` is not null should get it |
| `river` | With a boat that takes four loads the goal still asks for a way over that carries more than one load. A flood turns the river brown for a day, and nothing on the screen says so once the note is gone |
| `life`, `lead` | Whoever is carried stays on the ground until they are suddenly there |
| `work` | Nobody goes fishing, sets snares, mends or does a master's work by themselves until its list has them. The choice of a trade on somebody's card is there from the day `work` is on, because until then it would change nothing |
| The page | Tab goes to the next person, so a part's button in a card cannot be reached by it: `jobs` has keys of its own (J, then a number). The outline round whoever is steered is cut from the body alone, so an apron and a hat lie under it, and at night the lit copy of them is drawn without either (`markPic` gets `over`). The picture on a card is drawn without what the parts put on somebody. Fish in the arms looks like a crate of berries, because both are `food`. A panel in the slot `line` is drawn nowhere. A card stays while the speed test is open, and with it the keys of `jobs` |

### What was tried

| | What came out |
| --- | --- |
| Game that fills up as fast as fish | 5.9 hunters among thirty after 64 days. No trade is empty in any of 40 towns |
| Thirty people, 64 days, two of them at the yard | 0 of 556 houses are rough at the end, 27 or 28 are good at something, nobody is a master yet |
| The next master builder beside the first, when all builders have work | Day 24. When the only master dies on day 4, the next one on day 62 (61 to 64) |
| The same with two places at the yard, whoever asks first | Day 104 (99 to 105): the master hardly ever gets a place. With one of the two kept for somebody better it is day 58 (45 to 59). `work` should put the best builder there, and the same learner day after day |
| No yard while there is less than 60 wood | 112 of 585 houses stay rough: in some towns nobody ever gets good at building |
| Somebody at the same trade for ten days, near and far | 0 points apart when they are kept at it. Left to choose, a town learns 1 in 100 apart, and one person up to 78 points: they choose other work |
| Learning in a yard far from the teacher | The next master on day 65. The yard has to be by the store |
| A long house only on bare ground | Hardly any place in a valley. Trees may stand in the ring now, not under the walls |

### Speed

`big.mjs` in turn on one machine with nothing else running, milliseconds, lowest, the two in the middle, highest. First four whole rounds, the version without `jobs` always first; then four of the world of 5,000 alone, taking turns at being first, after `helps` was made a little cheaper.

| | Limit | Without, first | With, first | Without, second | With, second |
| --- | --- | --- | --- | --- | --- |
| 5,000 by day, half of all seconds | 4 | 1.9, 2.8, 3.1, 3.4 | 3.4, 3.4, 4.5, 5.2 | 2.7, 3.0, 3.5, 3.7 | 2.4, 3.5, 4.0, 4.8 |
| 95 in 100 | 15 | 8.6, 11, 11, 13 | 8.8, 13, 15, 16 | 9.9, 11, 12, 14 | 7.9, 9.2, 12, 17 |
| 6 in the morning, the longest tick | | 14, 17, 17, 20 | 17, 22, 23, 48 | 17, 18, 18, 18 | 13, 17, 17, 35 |
| Everybody far, the worst second | 50 | 37, 42, 43, 53 | 29, 37, 38, 43 | 28, 44, 57, 60 | 38, 42, 59, 67 |
| Closed, 36 hours | 2500 | 968, 1155, 1583, 1610 | 1337, 1505, 1589, 1870 | 1165, 1587, 1682, 1688 | 1195, 1231, 1803, 1960 |

These clocks cannot tell a tenth of a limit from the machine's own ups and downs: the middle of the second turn is half a millisecond higher with `jobs`, where a tenth is 0.4. Counted by a profile of the same 26 seconds of work, both versions take the same, and what `jobs` does itself is about 0.2 s of
it, under 1 in 100. The crowds in one spot did not differ. Everybody far is on the edge with and without.

### The page, after it had been played by somebody who had not seen it

What was changed: a master's hat sits on the head and has a golden feather, because some people wear a white one of their own; a fisher sits right by the water with the line in it, and the net hangs in the river; the boat goes over the water with whoever is in it; the walls of a long house go
up; what a place is for is the first button there; a master's work says what it takes to whoever cannot do it, too; a well keeps away from the store; a bow and the first catch of a net are told; the choice of a trade fits on a phone and is answered, and is not offered for somebody who is down.
Left as it was: bent over their work nobody wears the apron, and a hat only sits on whoever stands or sits.

## Traits

### What was tried and dropped

- **Records of people in the slice.** A slice is copied whole each time it is given back, and this one is given back every hour for every land. Hours, dusk and lift as three records of 5,000 names took 31.9% of all the time of the big world. One short text for each land takes 3%.
- **Counting work after dark in far lands as in near ones.** A far land lives an hour at once, so work begun at 19 was still there at 20, and the hardy were up to 6 points ahead where nobody looked. Now a far land counts only the hour of 20, and only from level 2: at most 4 apart in ten days.
- **Three sizes of each sign.** Level 2 could not be told from 3 on somebody 14 pixels tall. Two are left.
- **The line for a new level with weight 1.** The page never shows it. With weight 2 and no more to it, it covered whatever else had happened that morning.
- **The second meal at the dawn itself.** `dawn` comes before the meals of the morning, so a hardy person ate the last load as the extra one and went without the real one, or somebody beside them did.
- **A small sign for everybody one step out.** It is painted over everything, so a sash hung on the pile of the store with nobody in it. Leaving it out in every wood took it away nearly everywhere. Now each tree, bush and thing is asked whether it stands before them.
- **A small sign for each of 500 by night, and every sign looking at what lies under it.** Each of the first that moves has a patch of the night painted anew, and the second reads the picture back. Together 2 to 4 ms of a frame of 18, and the crowd check failed three times out of three. Now the small ones are for those nearest the middle, and of more than 100 on the screen only whoever carries something or is at work is looked at first.

### Measured

| What | Number |
| --- | --- |
| Thirty people of one trait, 64 days, a mixed town being 100, 40 valleys | Adventurous 91 to 94, hardy 93 to 101, charismatic 97 to 99 |
| One of them in a mixed town, the mean being 100 | 99, 105, 96 |
| Past level 1 after 64 days with work that never ends | 50, 100 and 100 in 100. The hardy and the charismatic get there by themselves; when `work` is in, measure it again, and ask for 5 hours of the charismatic and not 3 if it stays so |
| Adventurous, kept within 10 cells of home, from 60 points | 2 at most after 60 days |
| Hardy, at work until dusk and past it | Level 2 on day 24, level 3 on day 57 to 60 |
| Chosen on the first screen, read on the card, grown and taken over | 30 of 30 valleys by touch at 390 x 844, 3 of 3 by keys |
| Crossing between two lands at random for 24 days, whichever is watched | Each of 528 days judged once |
| Three people in a picture: who walks fastest, who stands the cold, whom would people follow | 29 of 30 by somebody who had not seen the part, 12 of the pictures by night |

Time, three runs of each in turn on one machine with nothing else running, milliseconds:

| | Before | After |
| --- | --- | --- |
| 5,000 by day, half of all seconds, limit 4 | 3.6, 3.8, 4.4 | 3.3, 3.8, 3.3 |
| 95 in 100, limit 15 | 12, 15, 15 | 12, 12, 10 |
| 100 at work in deep night, half of all ticks, limit 1 | 0.27, 0.42, 0.32 | 0.28, 0.22, 0.38 |
| Work for a frame, 500 in squads by night, close by, five runs, the middle one | 21.8 with nothing of this part drawn | 21.7 |
| The same with all of them on the screen | 17.6 with nothing of this part drawn | 18.0 |

This part by itself: 3.3% of the time of the 5,000, 27 ms of 1,326 for 100 at work by night, 0.06 ms for an hour of 120 people. **On the edge:** on this machine the crowd by night on the page fails in one run of three, before as after, and so did the big world once before (4.4) and once after (4.3 of 4).

`work` was not there, so the numbers of points and work are with a stand-in inside the check: a walk, an hour and a half of work, and the way home.

### Lines that others would have to change

Each was tried in a copy; none is in the code.

**`scripts/game/life.check.mjs`, six rows.** Their people are hardy and now eat a second meal every fourth day, so the counts of food are off by it. With these lines all six hold, 10 of 10 and 8 of 8:

```js
const plain = (p) => { for (const q of G.peopleOf(p.w)) p.set(q.id, { trait: 'charismatic' }); }; // nobody with a second meal or a deeper hurt
// in `plenty`, before `bare(p)`:       plain(p); bare(p);
// in `puller`, after the world:        const p = new Play(seed); plain(p); if (near) p.watch();
```

**`scripts/game/river.check.mjs:125`, twelve over the trunk, 199 of 200.** In valley 23 the squad sets off a little later, because its charismatic leader works alone at 95, and the second target lies beside the shallows, where they may wade back. The target has to be clear of them:

```js
p.near(to, (c) => openAt(p.w, L, c) && apart2(c, to) >= 100 && [0, -5, 5, -5 * WIDE, 5 * WIDE].every((d) => !':='.includes(lettersOf(seed)[c + d])))
```

**`src/game/page/crowd.ts`, `markPic`.** By night whoever is steered is painted once more at half strength, without what lies over them, and the sash and the bare arms all but go. In place of its `draw`:

```ts
draw: (c, x, y) => { drawMarker(c, x, y, s, up ? 0.3 : 1.1, lift); if (over && lift) { c.save(); c.globalAlpha *= lift; over.draw(c, x, y, s); c.restore(); } }
```

**`src/game/page/crowd.ts`, `figureOf`,** so that the simple figures wear the sign themselves and it need not be painted over everything (`import { signedFigure } from '../parts/traits/art.ts';`):

```ts
export const figureOf = (w: World, p: Person, frame: 0 | 1): Pic => { const small = ageOf(w, p) !== 'grown'; const pic = simplePic(p.look, frame, small); return w.rules.traits ? signedFigure(pic, p.trait, small) : pic; };
```

**`src/game/parts/hands/paint.ts:87`.** The tunic of the hardy is only worn while this part is off. Without `&& !v.w.rules.traits` whoever pulls a cart has bare arms in the cart's own picture; until then this part paints them over the sleeves. The carts on a raft, in `src/game/parts/river/paint.ts:77` and `:150`, draw their crew with no sign at all.

**`src/game/types.ts`, `OWNERS`.** With `fed: ['life', 'traits']` what is over from a second meal could stay with the rest of what somebody has eaten, and this part would not have to keep it.

**The start screen and the card's head** draw the signs of the first art, a red feather and a pink sash. `SIGNS` and `hardyLook` in `src/game/parts/traits/art.ts` have the ones of the valley. `GIFT` in `src/game/page/TheGame.tsx` says what each trait gives and not what it costs; `ABOUT[trait].price` in `words.ts` is that line. *"People like to come along"* is true once `lead` is there, and the card says it from then on.

**For `work`:** a far land asks `next` with the time at which the hour began. Whoever stops at dusk has to be sent home by that, or they work an hour longer where nobody looks.


## Leading

### Lines that belong to somebody else

`lead` works without them. With them the question and what a squad goes on with are on the first screen, and a banner opens a card. They were tried on a copy, by touch in one valley: the question is answered on the line, the line opens its three answers, and the order changes. Tapping a banner was tried in one valley by somebody who had never seen it, and did not open the card: the marker of the leader lay over the banner and took the tap.

`src/game/page/TheGame.tsx`, `Fragment` among what comes from `react`, and after the button `gw-goal` of `ui.goal`:

```tsx
{ui.v && !passed && !picked && !over && PANELS.filter((q) => q.slot === 'line').map((q, i) => <Fragment key={i}><style>{q.css}</style><q.Show v={ui.v!} offers={ui.offers} goal={ui.goal} picked={null} give={engine.current!.give} pick={engine.current!.pick} words={words} Picture={Picture} /></Fragment>)}
```

`src/game/page/engine.ts`, at the end of the branch for the wide view in `tap`, and in `enter`:

```ts
} else { showAt(best?.x ?? x, best?.y ?? y); if (typeof best?.id === 'string' && best.id in w.squads) pick(w.squads[best.id as SquadId].who[0]); } return; }
else { showAt(a.x, a.y); if (typeof a.id === 'string' && a.id in w!.squads) pick(w!.squads[a.id as SquadId].who[0]); } return true;
```

For that to be reached, a squad's banner has to win over the marker of whoever leads it.

`src/Catalog.tsx`, in the note on the game's own sheets: "Life, hands, river, night, homes and lead have sheets so far".

### What the page would need besides

Found by somebody who played it without having read anything:

| Found | Where |
| --- | --- |
| There is no key for the card of whoever is steered: Tab goes round everybody else. By touch, a tap on oneself in a crowd often opens somebody else | `engine.ts` |
| The question bubble over somebody cannot be tapped | `engine.ts` |
| A press on a squad in the card of a town opens the leader's card, and the view stays where it is | `engine.ts`, `pick` |
| At 1280 x 800 the card covers the news | `TheGame.tsx` |
| "Ash is over the river" is said of a deed when Ash is home again | the words of `river` |

### What was wrong, and is not any more

| Found | By | Now |
| --- | --- | --- |
| With 22 squads at work, half of all seconds cost 1.2 ms | measuring | What is spoken for is looked up once a tick, goods only when asked for, and a squad nobody steers every two seconds |
| Sharing that in a far land gave a copy another world | a reader of the code | Shared only near. A row lives six squads far off beside a copy |
| Squads broke up when the first of several leaders died, or the order was lost in the night | a reader of the code | The first of the others has it |
| Harm in a squad behind was not noticed, and harm was told of where somebody had only left | a reader of the code | Every squad of a line counts, by who belongs to it |
| A night with a steered leader lasted for ever | a reader of the code | Over at 6 |
| An order went on in another land, by the same number of a cell | a reader of the code | The order knows its land |
| A leader who went with another stood alone at work | a player | Their own people do as they do |
| A squad picked all night without a light | a player | The head leaves off to tie a torch |
| The card was so tall that "Be Ash" was out of sight | a player | What is seldom wanted is under "And more" |
| An order given while the leader was still building was gone two seconds later | the page check, in one valley of 30 | Going on with older work is no new order |

### In the core

`slotOf` in `src/game/core.ts` lays the rows of a squad along the way its head is facing for as long as the squad has not stretched out. When the head turns, a row's place moves at once: 8.6 cells at most with fifty-nine along, 19.8 before the squad has stretched out, 3.2 and 3.0 with five. Nobody is on shut ground by it. A row that took its place from where the head has been would not swing; no such change was tried.

### Not done

- What is felled by an order is left lying unless the leader has carried some of it somewhere first. The line says so before anybody is left alone.
- An order to a squad whose leader is steered begins when nobody steers them. The line says so.
- The charismatic were only tried at the one level `traits` gives today.
- People of a squad stand on each other where the ground is narrow: that is how the foundation places them.

### Numbers of leading

Each version in turn on one machine with nothing else running, in milliseconds.

| | Before | After |
| --- | --- | --- |
| 5,000 by day, eight runs each: half of all seconds, limit 4 | 2.1 (1.8 to 3.5) | 2.3 (2.0 to 3.5) |
| 95 in 100, limit 15 | 9.6 (8.6 to 14) | 9.7 (8.6 to 12) |
| 100 at work in deep night, three runs: half of all ticks, limit 1 | 0.31 (0.27 to 0.31) | 0.26 (0.23 to 0.28) |
| 200 in thirteen squads, walking, three runs: the worst second, limit 4 | 2.3 (2.1 to 2.5) | 2.3 (1.9 to 2.5) |

In an earlier turn of three runs each, slower on both sides, one run before was over its limits (5.3 and 18, everybody far 60 of 50) and one after (4.3 of 4).

What the part takes by itself, timed from inside, the least of four runs of the same two minutes: 0.02 a second with no squads out; with 22 squads of 13 at work by orders 0.33 for half of all seconds and 0.82 for 95 in 100, where a tenth of the limits is 0.4 and 1.5. **Over a tenth:** the one tick in which all 22 orders are given at once takes 3.2, and a tenth is 1.6. A player gives one at a time.

Once more on another day, two runs each in turn: half of all seconds 3.0 and 2.2 before, 2.9 and 3.1 after; 95 in 100 9.9 and 9.4 before, 12 and 11 after. Every run was within its limits.

The page by touch alone at 390 x 844: 30 of 30 valleys, 34 presses in the middle one. By the keys at 1280 x 800: 6 of 6, 45 presses. Every one of the five orders in each of 100 valleys, with one, five and fifty-nine along: 1,500 of 1,500, with `GENESIS_EACH=1`; without it each valley tries one of the five.

## Wolves

The real part, by `scripts/game/wolves.check.mjs`; the page by touch in Chromium. The table of checks with its limits is in [the part's page](parts/wolves.md).

| What | Measured |
| --- | --- |
| Six days on both banks, a light whenever it is dark | Nobody died in 200 valleys, no bite |
| The same, never a light | Somebody died in 45 of 100 |
| The same, the light forgotten one time in four | Somebody died in 6 of 100, bitten in 84 |
| Two people nobody touches, a trunk across, 30 days | Never bitten, 20 of 20 |
| Alone in the dark over there | Eyes within 1 s, a growl by 11, bitten after 28 s; in a hide, a pelt or a coat after 48. 40 of 40 |
| All night by a fire, a torch, a post, or four together | No bite and no wolf on a lit cell, 40 of 40 |
| Smoke, hunt, block and lights, by the fewest each needs | 40 of 40 |
| From the first screen to three lit baskets, a great tree and a night over there, by touch alone, 390 x 844 | 30 of 30 valleys, about 120 presses; by the keys alone in 3 of 3 |
| The page's own checks | All hold; 47 frames a second or more in the crowds |

In the runs by touch, valleys 1 to 24 were played before the last change of a rule (the store on the far bank, below) and 25 to 30 after it. Valley 30 failed at first: the script put the same wood down twice.

**Speed, measured** with `big.mjs` whole, without this part and with it in turn, five times each on a quiet machine: the middle and, in brackets, the least and the most, in ms.

| | Limit | Without | With |
| --- | --- | --- | --- |
| 5,000 by day, half of all seconds | 4 | 3.3 (2.1 to 4.1) | 3.1 (2.8 to 4.1) |
| the same, 95 in 100 | 15 | 14 (8 to 15) | 11 (9 to 14) |
| Everybody far, the worst second | 50 | 35 (23 to 45) | 38 (24 to 55) |
| 500 in squads by day, 99 in 100 ticks | 4 | 2.9 (1.8 to 3.4) | 2.9 (2.2 to 4.5) |
| the same in deep night | 4 | 2.3 (1.6 to 3.0) | 2.1 (2.0 to 3.0) |
| 100 at work in deep night, half of all ticks | 1 | 0.24 (0.20 to 0.35) | 0.33 (0.27 to 0.48) |
| the same, 99 in 100 | 4 | 2.1 (2.0 to 2.7) | 3.1 (2.4 to 3.5) |
| that scene alone, ten times each, half | 1 | 0.28 (0.22 to 0.32) | 0.29 (0.21 to 0.39) |
| that scene alone, 99 in 100 | 4 | 3.0 (2.5 to 3.8) | 3.3 (2.6 to 3.5) |

A profile of that scene gives the part 0.01 ms of a tick's 0.39, once warm. Some lines were over their limit once, on either side: half of the seconds of the 5,000 at 4.1 without the part and with it, everybody far at 55 and the squads by day at 4.5 with it.

### What was wrong only once it was played

- A growl from the side was off the edge of a phone. The wolves now stand at most 3 cells to the left or right.
- Whoever got a fire lit saw nothing happen: in the same second the wolves were off to the other person, across the valley. Now they step back to where a phone shows them, below rather than above, and look for 4 seconds before they turn to anybody.
- One of the two may begin on the far bank, with a store and a fire and no town yet. They were bitten asleep on the first night when the fire went out. Nobody is hunted within 8.5 cells of a town now, on either bank, nor of a store until the two have met. Counting that store for good was wrong too: it is nobody's afterwards, and the ground by the landing was safe in every fourth valley.
- A lamp at the store counted as lit when somebody walked by with a torch. Now it is asked at 21 whether a light there lasts until morning.
- A hunt or a smoke that waits for a second person said nothing. It says what it waits for, once an hour.

### What others would have to change

- **`scripts/game/together.check.mjs`, `wade`:** somebody dry stands alone in the dark on the far bank for two hours and must lose nothing; now they are bitten. The row is about the cold, so the wolves should be dead in it. The first line of `wade` becomes the one below; tried in a copy, 40 of 40. As it stands the row fails in every valley.

  ```js
  const p = new Play(seed).met(); if (p.w.slices.wolves?.[L]) p.w.slices.wolves[L].state = 3; p.be(p.a); held(p, p.b); const s = places(p); if (of(p, 'river/high').length) return { skip: 1 }; const far = p.near(s.over, (c) => grass(p, c) && apart2(c, s.over) <= 100); if (far === null) return { bad: 'no grass over there' };
  ```
- **The page:** the wide view has no name for the far wood and none for the lit baskets; the card of the den says only its name; the reason of a refused button stays after it has stopped being true; on a wide screen a card covers the news.
- **`hands` and `homes`:** "Fell the tree" is the main button beside sleeping wolves, and "Lie down" is offered while they growl.
- **`src/art-first.ts`:** the prints of `drawTracks` read as squares at this size.
- **The foundation, section 4:** laying things out on the first lived tick needs an exception from "not by looking whether a slice is empty". The river does it as well.
- **`rows` in `scripts/game/play.mjs`** prints "ok" for a row whose total is over its limit. The exit code and the text behind it are right.

### Not proven

- No real phone and no person. How much a bite frightens and whether a hunt is worth it to somebody is unknown.
- The other parts made at the same time were not there: `offers` gave its plain answers.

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

## Nine parts in one game

Every part offers what can be done by its own rules, and nine of them in one place offered up to thirty things. What is shown is said once, in `src/game/order.ts`.

- **What can be made anywhere is not a button.** Each offer says so itself: `make: 'hands'`, or `'spot'` where a place has to be picked, which the part judges in `Part.fits`. No list of names sorts them. They are there also when something is missing, with the reason.
- **A rank in each part cannot say what comes first.** Two parts do not know each other. The order goes by what is the case: a wolf that growls, somebody down, the dark without a light, and then by what the last act did. After picking something up the arms hold it, so putting it down is first and then what takes it. After felling, what lies at their feet is first.
- **The same thing from two places is one button.** Wood from the pile, the store and the cart made three. What lies loose goes first; the others are there once it is gone.
- **Past the sixth** only some stay: goods that can be picked up, or something in a store could not be reached; what has a high rank; putting down, and letting go of the cart. The rest shows after a step to the side. In the scenes of the check it is six at most.
- **A belt.** A torch in the hand and a spear for the hunt ruled each other out, and each change of the hand left something lying about. Now a spear and a bow stay with whoever has them. The field is left out when it is empty, so that a copy of many people does not grow.
- **Tried and dropped:** cutting off everything past the sixth. It hid what a store held, and one load in the arms could not be laid down beside a full store.

### Checks that were changed, and what each still catches

| Check | What changed | What it still catches |
| --- | --- | --- |
| `hands`, every offer | A thing that goes on a spot is pressed on the nearest one that fits, and not on their own cell. Whether they have a spear is asked of hand and belt | An offer that is refused, does nothing, or leads nowhere |
| `hands`, why not | The keys `hands/needs`, `hands/in-arms`, `hands/full` instead of one for each good; full arms at a tree are new | A button that works although something is missing, and a reason that is not the true one |
| `hands`, a new fire | Sent without a spot where the ground has none | A fire on something else, in the water, or too near another |
| `hands`, a cart by one and by three | Sent as the button sends it, with the cell, on ground without a tree | Wood that does not add up, three who are no faster than one |
| `homes`, `together` | "May a house go here" is asked of `Part.fits` on their own cell | A house where there is no room, and one that is refused where there is |
| `together`, a house, a fire and a torch at dusk | "First" is the first of `shown`, as the page has it, and not the first of all offers | A bed that is not first at dusk, or one that hides a fire about to go out |
| `jobs`, what only a master makes | Pressed on a spot that fits; a valley with none tries the next place | Somebody who is no master making it, and a master who cannot |
| `night`, every button | A spear no longer puts the torch out; a sack does | A light that goes out without a word |

`buttons` is new: seven rows in thirty valleys, with a store, a bed, a fire, a cart, a barrel, a heap, a bush, a tree and a companion within reach.

### What the parts had asked of the page

| Asked | What came of it |
| --- | --- |
| The slot `line`: whether somebody may lead, without opening a card | Under the goal at the top. Its own row asked for 420 pixels to the side; in a column that was 420 pixels of height |
| A squad's banner opens the card of its leader | In the wide view, by a tap and by Enter. The banner is asked before the marker of whoever leads |
| A key for one's own card | C |
| Tab in the wide view | Goes from mark to mark, Enter goes there |
| A panel's own buttons by keys | Space goes into the card, Tab round in it, Escape out of it. The keys of the parts (J, the digits) stay |
| A refused button keeps an old reason | The reason is gone as soon as the offer has none, or another |
| The wide view names the far wood | It does, and the camp |
| Signs and price of a trait on the start screen and on cards | `cardPic` and `figureOf` draw them as in the valley, the price stands below as "But" |
| Signs, aprons and hats vanish at night on whoever is steered | The lit copy has them |
| The outline round whoever is steered | **In part.** What a part lays over somebody is lit with them. The outline itself is still cut from the body, since what lies over it has no picture of its own to cut from |
| Health when it is not full | Beside the day at the top, in red at 4 and under |
| General tips wait | While the boar is within 12 cells or wolves are about |
| Trees before the boar turn part clear | Within 12 cells |
| What is laid over whoever pulls a cart | Drawn, one pixel before the cart |
| Somebody asleep in a house by day | The marker is over the roof, no outline and no bar over the door |
| "It is getting dark" at first light | Taken back as soon as it is light |
| A card covers the news at 1280 x 800 | The news stands on the left, the card on the right |
| A long name of a town breaks the card | It breaks inside the name |
| The card of a den says only its name | One line: whose it is, and that they stay by it in the day |
| Fish in the arms looks like a crate of berries | **Not done.** `load` knows only `food`; a fish would have to be a good of its own, for all parts |

### What was tried on the page

- Long words and a price of three lines ran out of the squares at 390 pixels. A square with much to say has a smaller picture and closer lines, and a gray one shows its reason and no price.
- A button pressed on the way somewhere, sent as it was: they had gone out of reach by the time it counted, or walked on, and nothing was said. They stand still first now.
- Names pushed further and further out until there was room: a town stood over another wood, and each look had them elsewhere.
- The thing being placed drawn among the others: at night it was not to be seen. After dark it is drawn with what gives light.

### How the checks find a button

`scripts/game/press.mjs`, for all of them: by what it does (`data-do`, or the key of its line in `data-line`), and with what (`data-what`), never by its words. It opens More or Make when the button is behind one of them, and puts what was picked for a spot where it is shown first. `data-key` is the key a square listens to.

More of them, once every part was there. Nobody sits still any more: whoever has nothing asked of them works, builds, mends and sleeps in a bed. Most of these rows had counted on an empty valley.

| Check | What changed | It still fails when |
| --- | --- | --- |
| `night`, six days, a biter on the far bank | Somebody who is up by an order is not counted as lying in the dark | Somebody lies in the open without a light with a bed or a fire in reach |
| `night`, a bed too few, near and far | One trait for all; sites are taken away at dusk and the houses are sound. A house ended by night, or a rough one mended, gave the bed that was to be missing | Nobody keeps the fire, or the night goes otherwise far away than near |
| `night`, a light before setting out | They are good builders, so that the post they put up is one that lasts | A squad sets out in the dark without a light |
| `night`, careful with light, six days | A new torch is tied before the old one is out, which its button allows from 600 ticks before; it waited for the dark, and the wolves were nearer than the 200 ticks it sat there. Whoever is steered is fed, for nobody presses for a meal in it | One of the two is down or bitten though they carry a light. It held in 97 of 100 before, and in all now |
| `night`, let go of at dusk, at a hunt | The spear goes on the belt and a torch into the hand, so the hunt goes on. Every 50 ticks for nine hours and not once at 21 | They are in the dark without a light, or hunt without a spear |
| `boar`, a good hunter alone | One of them is good at it; before, a stand-in said so of everybody | A good hunter pays as much as any other |
| `boar`, the tasks and the sums | The list of what a town keeps is set again before each task, `work` writes it every hour; the arms are emptied before the bow is used | A task leads onto his ground, the line is not closed, nothing is picked; goods are lost |
| `wolves`, six days without a light, and with one now and then | The other of the two gets out of bed to fetch whoever lies out there; it waited, because sleeping is a plan too. Without beds nobody had slept: 71 of 100 died without a light and 15 with one now and then, and 40 and 5 now, with the limits as they were | Whoever is careful is hurt, or it does not matter whether they have a light |
| `wolves`, the home bank and a store over there | The other one stays where they are, or comes and lights a fire; the torch is put down | Nobody is hunted there, or somebody on the first night |
| `lead`, each of the orders | Trees that still stand, and spots off the boar's ground, where no order is carried out | An order is not begun, not done by those along, or never ends |
| `homes`, a house by the keys | What is not done by dusk is done in the morning, as a player does it: a house takes one person ten hours and three walks for wood. A button that has just changed is waited for, there and in `work`: the page says that it does nothing yet | The house does not stand the next day, no way leads to the bed, the water or the barrel by keys, or a button does nothing |
| `lead`, by touch | Two are put on one spot, and both cards have to open | A tap there gives the same one every time, as it did |
| `lead`, `jobs`, `work` and `laws`, rows with a time | They count what the thread has worked, and not the clock on the wall, which counts what else the machine does as well: the same valley took 1.2 and 9.9 ms a second. In `lead` one valley is walked before any is timed. The limits are as they were | The rules themselves become slower than their limit: 4 ms for a second behind a leader who walks, 0.2 for a tick near 120 people, and so on |
| `traits`, by the keys | It waits until the buttons have come to rest before it lies down: a key pressed as they change means the button that was there. Space goes to the buttons of a card, as the page's own help says, and then Tab | The card or a button on it cannot be reached by keys |
| `traits`, beside somebody charismatic | The two of the town are given no work: one of them came by and lifted the others | The lift is not 10, 15 or 20, reaches further than 8 cells, or adds up |
| `lead`, closed for thirty hours | What the setting up took out of their arms is not counted | Loads are lost while the game is closed |
| `work`, a town for a long time | Whoever sat up with the fire is tired and does not count as cold | Over 1 in 100 nights is cold or dry, a meal is missed, people rest while something is short |
| `homes`, the time of a house, a bed short, moving out | Those who build are good at it, rested and fed; for moving out nobody is given other work | A house takes longer or shorter than the page says, somebody sleeps outside with a bed free |
| `homes`, rough and sound | Those who build are good at it or not, instead of a made-up answer about it that nobody asks any more | A house has other beds than its builders make, or a player's own word makes it sound |
| `homes`, elbows and a cell that is taken | Plans of others are cleared, sites of the town are taken away | A house shuts somebody in, or stands on something |
| `river`, the raft, the bridge, the walk to the goal | Builders are masters where the row is about the river and not about who may build | The raft or the bridge cannot be begun, ended or used with everything there |
| `river`, twelve over, and swept away | Loads are counted by the sums of the game; the place to go to is no shallow; the boar is not there | A load is lost at a crossing, somebody swept away does not come out where the page said |
| `hands`, a cart by one and by three | Good builders | The cart is rough for somebody good, three are no faster |
| `hands`, a night in a house and by a fire | It lies down by the fire that was asked for | Rest is not what the button said |
| `hands`, a cart by three, whoever ends it. New | | The cart ends without wood being paid, or not at all, when somebody else than the one with the last load ends it. It fails on the core as it was |
| `life`, hungry days | Everybody has the same trait and no job | Hunger comes earlier or later than its rule |
| `together`, over the river | The wolves that are met have met people before | Somebody is bitten beside a light, or nobody without |
| `tidy`, food by its name | Two rows for the files of `jobs`: fish and game are its own | A part other than these names a food instead of asking what can be eaten |
| `jobs`, thirty people and a master who dies | The made-up work inside the check is gone, `work` shares it out. "One job" goes by what somebody is, as the page shows it, and not by what they did most: everybody digs and hauls a little | Under 3 hunters, a trade with nobody, more than 60 in 100 at one, rough houses, no next master in time |
| `jobs`, fished empty, a day beside somebody better, rough and sound | The others sit still; points are counted from the morning on; five turns at a house and not six, because the last fell into the night; a house the town built there meanwhile is taken away | A spot gives more than it has, nothing is learned beside somebody better, a grade that is not its builders' |
| `jobs`, the same work near and far | It compares now, which it did not. `work` gives nothing else out in it: of an evening they went fishing once more, near on other days than far, up to 15 points | Practice is counted otherwise far away than near. With half of it counted far, it fails |
| `traits`, all rows with work | The made-up work is gone. `counted` listens to what the parts do. Goods that come to an end in 64 days are kept at 300, so that a town does not run out of things to do | See the row below |
| `traits`, thirty people, 64 days | Three runs with the traits passed round, and the middle of them, instead of one: who gets which job is chance | One trait does over 5 in 100 more or less than the others in the middle of 20 valleys, over 25 in one of them, or 10 for a whole town |
| `traits`, near and far | The mean of ten people for each trait and not each person: near and far do not give the same person the same work | Growing goes on otherwise when nobody looks, or not at all |

### How fast a trait grows

Work was made up inside the check before, and all of the hardy and the charismatic were past level 1 within 64 days. With the work of the game it was still nearly all of them. Now the hardy need 5 hours of a day and the charismatic 4, company counts within 17 cells and not the whole valley, and a night asleep no longer goes faster for company.

| 64 days, nobody steering | Adventurous | Hardy | Charismatic |
| --- | --- | --- | --- |
| Past level 1 in a town of thirty | 35 in 100 | 31 in 100 | 50 in 100 |
| In a town of twelve | 8 | 83 | 81 |
| Whoever goes for it | day 24 | day 24 | day 24 |

In a small town there is more to do for each, and everybody works beside somebody, so more get there. The adventurous do not: the way to the wood is short.

### What nine parts did to each other

- **A house over a long house.** A town short of beds laid out a house on the ring of a long house that was begun, and it could never be ended. `homes` leaves five cells round it.
- **Shared work without pay.** Whoever ended a cart was asked for the last load, also when somebody else held it. The core asks before the helpers' own steps move on.
- **Two loads on one fire.** `hands` and the watch of the night both brought wood at 19. The watch takes the task over and brings what is missing until morning.
- **Berries on the boar's ground.** Nobody goes there by themselves or by an order any more. By the button it can be done, and the button says what a charge costs.
- **The yard.** The best builder and the best who is no master yet work at it day after day. In a town of 8 with a master builder it comes before the ways. The next master is there on day 27 in the middle.
- **Eight trees of the boar.** `work` looks at the eight trees nearest to the store. When all of them stood on his ground, nobody felled at all: in one valley of 40 a town of thirty sat by the fire for 40 days with too little wood, 29 in 100 of the daylight. His trees and bushes are left out before the eight are counted.
- **A way across the boar's ground.** The great way was begun to a place behind it. Nobody works on his ground, so it was never ended and no other was begun: a town of thirty rested 71 in 100 of the daylight. Such places are left out until he is gone.
- **A second meal nobody got.** One of four of the hardy had their bed 14.1 cells from the store, and a table reaches 14. Whoever wakes by a house of their town has it from the store of the town.
- **No meal for whoever came home late.** Houses may stand up to 22 cells from the store and a meal reaches 14. Whoever laid a way until dark and went straight to bed there missed it, 3 times in 40 valleys. They go by the store first now.
- **Mending** goes for rafts and carts as for houses, and a rough raft can be made sound.

### `wave-2`, and that each row can fail

Each was run once more on a copy with one line broken.

| Row | The line that was broken | What it said |
| --- | --- | --- |
| Two, four and twelve by themselves | No house is laid out; nothing to do is given out; wood is counted twice | 3 beds for 4 on day 30; 3 beds for 12; wood does not add up |
| How fast traits grow | Nothing is lost on a day off; the hardy need 13 hours | 78 of 100 hardy; none of them |
| A squad over the river at dusk | Wolves are never there; no light keeps a wolf off | Without a light nobody is bitten either; bitten 5 times with one |
| Berries by the boar | An order does not ask for his ground; the button has no price | Sent to pick there; the button does not say it |
| The master dies | Houses are laid out over a long house | Not offered to the next master |
| Asked to take up a trade in a squad | What was asked for is forgotten | They are nothing |
| Saved, closed ten days | A save leaves out who leads | Another world than without the save |

A long house that lost its builder is ended by the next master, on the same spot, with what was brought. Until there is one the button says it takes a master. In 2 valleys of 6 there is no open ground for one at all.

### The first days, from the first screen

`whole.mjs`, by presses alone, only the clock hurried, from the first screen to home again after a night over the river. 30 of 30 valleys by touch at 390 x 844 in one run, and 6 of 6 by keys at 1280 x 800, on the same game. The runs before it gave 26, then 29 of 30: four times the script walked past the boar's nose while he ate, and once two people stood on one spot, where a second tap opens the other card and the script closed the first one instead. One run by keys gave 5 of 6: in valley 2 they lay down in the open and not by the fire. The two runs after it were good, and the cause was not found.

| | By touch, 30 valleys: lowest, middle, highest | By keys, 6 valleys |
| --- | --- | --- |
| The house stands, days | 1.3, 1.75, 2.1 | 1.2 to 2 |
| Home from over the river, days | 3, 4, 4 | 3 to 4 |
| Presses | 246, 327, 649 | 413 to 1148 |
| Seconds, two at a time | 128, 161.5, 254 | 83 to 146 |

What was wrong in the game, and is not any more:

- Wood by a fire at the narrows was kept for a bridge even when a log lay there already. The fire went out over whoever slept by it, and the wolves bit them down to 2 health.
- The button to sleep by a fire did not count the wood that lies near and is put on it in the night, so it warned of a fire that would last. It says now when wolves are near as well.
- When two stood in line, a tap on the one in front opened the card of the other, every time.
- When two stood on exactly one spot, a tap always opened the card of whoever is controlled. The other one comes first now, and another tap opens the next card.
- The price below "Pick berries" was cut off at the edge of the button, and "And more" stood below the line that asks where to cut trees.
- The question about leading lay over whoever is being controlled, and an opened list of jobs came up below the edge of the card.

What was wrong in the script: a house laid out over the river and cut off by high water; a finger that came down on the edge of a button; one finger to pull the view in the two ways to walk where one finger walks; standing still while the other one walked off with their work; walking on to the bushes when the boar had stopped eating; and a button that changed as the thumb came down.

Seen once and not explained: in valley 5 somebody stood on the far bank, and the river was not counted as crossed. 240 crossings in six valleys without the page were all counted, and it has not come again.

### Asked for, and not done

- **`fed` for `traits` in `OWNERS`.** What is over from a meal is kept by `traits` itself and holds. The line would change the core and what is saved, for nothing that can be seen.
- **A bow and a hot drink in the list of `work`.** Tasks do not know who has a bow, nor whether there was a drink today, so a town would make them without end.
- **A net, a boat and a long house in it.** Their loads have to be brought to a spot in several trips, and `work` has no step for that. A long house also needs open ground that is rare. By the button all three can be made.
- **The sign of a trait on those who pull a cart on a raft.** The picture belongs to `traits`, and a part does not take pictures from another.
- **Wood that was brought to a long house that was begun** is carried home by the town when it lies there for long. The button says what is missing, and it is brought again. It could be kept there by a claim.

### Speed

The nine parts together took three to four times as long as the game before them. The limits stayed as they are, and not all of them are held.

On a quiet machine, before this work, against `scripts/game/big.mjs`:

| | Before the join | Joined | Limit |
|---|---|---|---|
| 5,000 people, a second: half / 95 in 100, ms | 2.4 / 9.9 | 9.7 / 52 | 4 / 15 |
| Longest tick, ms | 11 | 17 | 16 |
| A copy, MB | 1.9 | 2.6 | 2.5 |
| A minute to live again, ms | 306 | 1221 | 1000 |
| Everybody far, worst second, ms | 41 | 56 | 50 |
| Closed for 36 hours / a day more, ms | 1261 / 852 | 4423 / 3192 | 2500 / 2000 |
| 500 in squads by day, 99 in 100, ms | 2.1 | 8.1 | 4 |
| 100 at their own work by day, 99 in 100, ms | 2.9 | 8.5 | 4 |
| 200 in a line, worst second, ms | 1.5 | 5.2 | 4 |

Afterwards there was no quiet machine to measure on. Both games ran in turn on a busy one, each scene three to five times, and of each second or tick the shortest run counts. So only how many times as long the joined game takes can be compared, and not the milliseconds. "May" is the limit through the quiet time before the join. Where there are several runs, all are given:

| Times as long as before the join | At the start | Now | May |
|---|---|---|---|
| A second, half | 4.0 | 1.4 to 1.9 | 1.7 |
| A second, 95 in 100 | 5.3 | 1.7 to 3.1 | 1.5 |
| Everybody far, worst second | 1.4 | 0.9 to 1.9 | 1.2 |
| Closed for 36 hours | 3.5 | 1.7 to 2.5 | 2.0 |
| A day more | 3.7 | 1.6 to 1.9 | 2.3 |
| 500 in squads, 99 in 100 | 3.9 | 2.6 to 5.5 | 1.9 |
| 100 at their own work, 99 in 100 | 2.9 | 2.1 to 2.8 | 1.4 |
| 200 in a line, worst second | 3.5 | 1.5 to 1.8 | 2.7 |

The copy is 1.8 MB, and that hangs on no machine. The longest tick was 1.4 times as long where 1.45 is allowed. `big.mjs` itself has to be run on a quiet machine before any of the times is called held.

**What made it quicker**

- **What nobody finds is not looked for by everybody.** In a far town of a hundred, dozens went down the whole list of `work` in one hour for nothing. The first one leaves a number in `Land.none`, and those like them read it. It is in the world, so a copy knows it too.
- **Plans are counted once.** Who lies in which bed, builds where, is out for which tree or brings what home was counted anew for each who asked. Now only those are looked at whose plan changed: `stir`, `stirredIn`, `tally`.
- **Between two runs of the world nothing is thrown away.** The page runs it every frame, and each time everybody was looked at again.
- **Near, whoever only goes on is moved on first,** by a few numbers kept for their plan.
- **Far off no path is looked up for a walk,** and the ground about a store is put in order as plain numbers, once for a bank and not once for a town.
- **Whether a house cuts somebody off** is seen from the cells round it. Only when those do not hang together is the whole land walked through, as it always was before.
- **A copy names nothing twice.** The same world of 5,000 went from 2.8 to 1.8 MB, and it is written and opened as fast. Copies with all names still open.

**A forgotten `stir` is found.** The law `what is kept beside the world, after every tick` compares every list, count and promise with the same worked out anew, over 73,000 ticks. To see that it can fail, one call after the other was taken out of the core and put back. Six of eleven made it fail, some after 150 ticks and some only after a night: a new plan, a step done, a plan given up, a helper who leaves off, an effect on one person. The other five changed nothing that is kept: there everybody is looked at again anyway, as after somebody moved house or went down.

**Tried or weighed, and left out**

- **The first towns without that number.** With it in every town, houses in towns of twelve went up late and nights were colder: whoever had just finished made work for the next one, who did not look any more. Towns under 24 look each time, and so does a town that is building.
- **Paths in place of `walkFar` for everybody.** Exact, but every tree and heap somebody weighs then wants a path or a map of its own.
- **The far lands spread over the whole hour.** Each second would be the same, and all of them over the limit for half of the seconds. They live in the first thirteen seconds of the thirty, as before. Counting how often somebody asks, and spreading by that, was measured as well: 95 in 100 of a second stayed (46 and 48 ms), squads got slower, only the hundred at their own work got quicker.
- **One answer handed to several people.** The next one takes the next patch of berries and the next heap, so the answers are not the same. A list of them would have to be saved with the world.
- **A `Proxy` for what parts tell each other.** It is asked thousands of times a second, and a getter for each part is quicker.

**What does not hold**

- **95 seconds in 100 in the world of 5,000**, in every run.
- **99 ticks in 100 of 500 in squads and of 100 at their own work, by day**, in every run.
- **Near the limit, on one side of it in one run and on the other in the next:** half of the seconds, everybody far, closed for 36 hours.

The first two are the seconds in which the far lands live their hour. Some 280 people a second are asked then, and each takes two to three times as long as before: they fetch water, lay ways, make things and haul all day, where they used to sit by the fire. No single sum stands out any more. By the numbers above it would take about half of what is left. Far towns that live by the town and not by the person might do it; that was not tried.

**A second round**

`big.mjs`, the game before the join and the joined one in turn, on a machine with little else to do. The first two columns were measured before this round, the third and fourth after all of it but the last step; there each number is the worse of two runs. In milliseconds:

| | Before the join | Joined | Before the join | Joined, after | Limit |
|---|---|---|---|---|---|
| A second, half | 3.4 | 4.3 | 4.9 | 6.2 | 4 |
| A second, 95 in 100 | 14 | 27 | 19 | 29 | 15 |
| Everybody far, worst second | 49 | 40 | 77 | 78 | 50 |
| Closed for 36 hours | 1545 | 2960 | 1696 | 2906 | 2500 |
| A day more | 1482 | 2966 | 1189 | 1853 | 2000 |
| 500 in squads by day, 99 in 100 | 3.1 | 4.3 | 3.1 | 4.8 | 4 |
| 100 at their own work by day, 99 in 100 | 3.2 | 4.9 | 3.6 | 6.5 | 4 |
| 100 at their own work at night, 99 in 100 | 3.1 | 3.9 | 3.6 | 3.5 | 4 |
| 200 in a line, worst second | 2.5 | 3.6 | 3.0 | 3.6 | 4 |

The last step, the end of an hour piece by piece, was measured tick by tick against the code without it, the least of three runs: 100 at their own work by day went from 5.7 to 3.5 (2.4 before the join), everybody far from 58 to 44 (40 before the join). `big.mjs` was not run on it on a quiet machine.

- **Who took up a job by themselves** was looked for in a list of thousands, once for every answer of `work`: a fifth of the closed game.
- **Whoever works or sleeps on past an hour** is lived in one sum.
- **The far lands go by cost.** Counting only heads, a busy hour made seconds twice as full as a quiet one.
- **The end of an hour, piece by piece.** All parts one after the other in one tick were three to five milliseconds, and in a crowd more than one tick in a hundred was such a one.
- **Far off, one plan does more:** wood is carried home by whoever felled it, and water is fetched up to six times in one go. What is nearest goes as the crow flies there, and is weighed by the walk as before.
- **Left out:** letting whoever finds nothing rest for two hours. When the player comes back they would stand about for a minute.
- **Not done:** the list of what `homes` asks for is made anew for everybody who asks, 9 in 100 of a week closed with 120 people. It hangs on what is being built, on the store and on the hour, and could be kept for a town.

**Far off, more rounds in one plan**

Whoever fells, gathers or fetches from a heap far off goes up to four times in one plan, while the town lacks it and the light lasts (`again`). In nine hours of the big scene the answers of `work` fell from 17,900 to 13,500, those to fell a tree from 2,111 to 635. What the towns have after a week stays as it was.

- **It saved little time.** The answers cost as much in all as before: most of an answer is what has to be looked up anew because somebody did something, and whoever asks next pays for it. Fewer askers each pay more. With and without it a second took the same; the closed game was once 8 in 100 quicker with it and once 5 in 100 slower than before it, which is what the machine makes of the same code.
- **Two stretches of the great way in one plan** were left out: a tenth less was laid in a week.
- **The hour is spread evenly over 13 seconds** and ends there. Fitted by the clock, somebody who is asked nothing costs 14 thousandths of a millisecond, an answer of `work` 83 more, any other 31 more, a piece of an hour's end 0.8 for each person: near enough to the numbers in `share`.

**Where it stands**

`big.mjs` three times in turn, before the join and now, with nothing else running but one page in the first of them. In milliseconds:

| | Before the join | Now | Limit | |
|---|---|---|---|---|
| A second, half | 2.6 / 2.5 / 3.4 | 6.0 / 5.4 / 4.5 | 4 | does not hold |
| A second, 95 in 100 | 9.9 / 9.9 / 10 | 26 / 26 / 19 | 15 | does not hold |
| Everybody far, worst second | 51 / 38 / 65 | 21 / 34 / 29 | 50 | holds |
| Closed for 36 hours | 1356 / 1201 / 1300 | 2764 / 2577 / 2254 | 2500 | once of three |
| A day more | 1273 / 905 / 953 | 1873 / 1738 / 1770 | 2000 | holds |
| 500 in squads by day, 99 in 100 | 3.2 / 3.0 / 2.5 | 4.0 / 3.7 / 3.6 | 4 | twice of three |
| 100 at their own work by day, 99 in 100 | 3.0 / 2.9 / 3.0 | 4.9 / 4.5 / 3.4 | 4 | once of three |
| 100 at their own work at night, 99 in 100 | 2.7 / 2.4 / 3.4 | 3.3 / 3.5 / 3.7 | 4 | holds |
| 200 in a line, worst second | 2.9 / 2.1 / 2.0 | 2.7 / 2.4 / 2.0 | 4 | holds |
| A minute lived again | 385 / 310 / 330 | 677 / 594 / 613 | 1000 | holds |
| The copy, in MB | 1.9 | 1.8 | 2.5 | holds |

- **Tried and dropped:** a most that the far lands may take in one tick, so that a busy hour runs on longer. At 34, 42 and 50 pieces a tick the 95 in 100 stayed at 18 and more than half of the seconds were full, so the other limit broke further.
- **What is left** is the busy hours of the morning, in which everybody far off asks for work anew. Making single answers cheaper has given what it can. The next step is that a town nobody looks at lives as a town, and its people are given their places when somebody comes near.

**Fails:** besides the limits above, in `traits` one valley of twenty in `thirty people, 64 days`: a charismatic person did 126 in 100 of the mean, where 125 is the most. The middle of all twenty is within one of the mean.

**A check that ran out of time used to count as held.** `run.mjs` stops one after 600 seconds, and took that for no fault. `work` takes longer than that on a busy machine, and `All hold` stood under it with not one line printed. It says `stopped before it was done` now, and fails.

## The beginning

Two people begin with nothing: see [the beginning](beginning.md). Below is which lines of the checks changed and why, which small rules were taken because something had to be, and what was measured. All of these may change.

### The whole of it

#### Checks that are new

| Line | What would have to go wrong |
| --- | --- |
| evening: sticks and a fire; sticks and a shelter; left alone, looked at and far; closed on the first morning | Anybody of the two is down or dead within two days, in 100 valleys each |
| night: no bed for the third, far, near and closed | Three people, a house with two beds and no store. The third slept outside by the lit house without a fire, lost a health each night and could die at home. 0 of 40 before, 40 of 40 now |
| evening: who does nothing is cold and hungry, and alive | Somebody who stands still for a day is well fed and rested, or dead, on the first morning |

#### Checks changed

| Line | What | Reason |
| --- | --- | --- |
| big: the big world | Each of the fifty towns has one house marked when it begins. For a while it was three | Nobody marks a house unsteered now. In the world from before, all fifty towns together had none marked at the start and three after 3,600 ticks |
| homes: a house by one, two and four | A piece takes what the table of buildings says, was written into the check | It could not fail when the table changed |
| whole: the tree by the river | Stops walking when the button for it is there | It wanted one exact cell, and stood beside it with the button on the screen |
| homes: from dusk on | A roof or a fire comes before food, and nobody is sent for berries from 20 on | Whoever did word for word what the line said still picked berries at midnight |

#### Small rules taken

- **Nobody has eaten yet when a game begins.** The first berries are a meal, and whoever finds none is hungry the next morning.
- **The ground within 12 cells of where the second one begins is quiet** when that is on the far bank: no wolves there, open or closed. In those valleys somebody who stood still was bitten down on the first evening. At 14 cells a den lay on it in 5 of 77 valleys.
- **The two are in one camp in the code from the first moment** and act as one only from when they have met. No card says so before.
- **Until the two have met, whoever nobody steers stays in their own half,** also to lie down by a fire: beside it they take a place clear of the line between, where there is one. Before, one walked over to the fire of the other in 21 of 200 runs of ten days.
- **A fire to sleep by that would be out before morning** is said in the evening, with what to do: sticks laid beside it are burnt by night. **Open:** before the two have met, the other one can burn the same pile; then whoever sleeps there is tired for a day and nothing worse.
- **A tool at the belt is with somebody besides the load,** and one thing in the hand and one on the back. Nothing else.

#### Measured

`big.mjs`, three runs each in turn on one machine with nothing else running, the middle one in ms, before and now:

| | Before | Now | Limit |
| --- | --- | --- | --- |
| the world of 5,000: half of the seconds | 3.8 | 4.0 | 4 |
| the same, 95 in 100 | 17 | 18 | 15 |
| 36 hours closed | 2060 | 2016 | 2500 |
| 500 in squads by day, 99 in 100 | 3.2 | 3.4 | 4 |
| 100 at their own work by day, half | 0.22 | 0.29 | 1 |
| 100 at their own work by day, 99 in 100 | 3.4 | 3.9 | 4 |
| 500 at their own work by day, half | 0.19 | 0.28 | none |
| 500 at their own work in deep night, half | 1.3 | 0.99 | none |

What cost most was not a rule: deleting an empty belt from somebody made whoever it was slow to look up from then on, and after a few minutes that was half of the people near by.

**Measured once more at the end.** The table above is from before the last rules went in. `big.mjs`, the game before the beginning and the finished one in turn, three runs each with nothing else running, the middle one in ms:

| | Before | Now | | Limit |
| --- | --- | --- | --- | --- |
| the world of 5,000: half of the seconds | 3.8 (3.7 to 5.6) | 5.1 (3.9 to 6.2) | +34 in 100 | 4, does not hold |
| the same, 95 in 100 | 19 | 22 | +16 | 15, does not hold before either |
| the same, the longest tick | 11 | 7.3 | less | 16 |
| a copy, MB / written / opened | 1.8 / 28 / 40 | 2.0 / 31 / 37 | +11 / +11 / less | 2.5 / 50 / 60 |
| a minute lived again | 525 | 498 | less | 1000 |
| everybody far, worst second | 18 | 24 | +33 | 50 |
| 36 hours closed | 2059 | 2084 | +1 | 2500 |
| the longest of three days more | 1423 | 1526 | +7 | 2000 |
| 500 in squads by day, 99 in 100 | 3.2 | 3.8 | +19 | 4 |
| 500 in squads at night, 99 in 100 | 2.2 | 2.2 | 0 | 4 |
| 100 at their own work by day, 99 in 100 | 3.5 | 3.8 | +9 | 4 |
| 100 at their own work at night, 99 in 100 | 3.2 | 3.1 | less | 4 |
| 500 at their own work by day, 99 in 100 | 3.8 | 4.4 | +16 | none |
| 500 at their own work at night, 99 in 100 | 3.6 | 3.5 | less | none |
| 200 in a line, worst second | 2.0 | 2.4 | +20 | 4 |

- **The world of 5,000 by itself, fifteen runs each in turn:** half of the seconds 4.70 and 4.95, 95 in 100 22.4 and 22.4, all 240 seconds together 2085 and 1926. So the first line of the table is mostly the machine: the same code gives 3.7 in one run and 5.6 in the next. What is left of it, 5 in 100, has no single cause.
- **The longest day had one cause, and it is not in the game.** In the made-up world of 5,000 fires burn for good (`light.to` is -1). `work/cook` takes such a fire, `next` in `hands` asks for one that burns 100 ticks more and finds -1 too early, so the meat is carried from the store to the fire and back again, some 21,000 times in the third day, and is never cooked. A fire that somebody makes always has an end. **Open:** taking -1 as "for good" there as well is one line. With it the longest day took 1549 and 1508 where the code without it took 1852 and 1949 and the game before the beginning 1610 and 1833. It was left out because it changes what happens in that made-up world.
- **100 at their own work** has no single cause either: each answer of `work` costs a little more.
- **What was changed:** what is on its way to and from the stores of a town is added up once, until something moves, and not once for everybody who asks (`trafficOf`); heaps of sticks and wood are passed over sooner. 280 checksums of worlds are the same before and after.

**Two heaps on one spot.** `keep.mjs` had not been run since a world begins with nothing. It found that of two things which look alike on one cell, such as two heaps put down one after the other, the second was not noticed when only what changed is painted, and its shadow was missing. Each counts now. All of its scenes but the whole valley and the crowd stand on `homestead.mjs`, because "the house" had none any more.

Two buttons in one place: when five things could be done and one of them was not allowed into the only free place, because it would have undone what was just done, "More" came to the last place on top of the button that was there. Neither the finger nor the script got at the lower one. Now "More" has the last place to itself; the buttons check plays 400 rows of presses and finds the old state 654 times.

The whole game was changed in three places, none of them a limit: a trunk counts as a bridge from either bank, over the river the bed asked for is the one by the fire, and a stop says what could not be pressed and what lay over it.

A high card on a phone pushed whose card it was up under the line of what comes next, so nobody there could be seen or tapped. While a card is open that line now steps aside; the page check opens the highest card there is and looks from head to foot, and the old page fails it.

Three more changes to the whole game: it goes to the log before it goes over, since the shallows may be nearer and take some of the wood; it drinks as soon as the button is there; and it answers a question on a card before it closes the card.

### Hands and life

#### Checks changed

| Line | What | Reason |
| --- | --- | --- |
| hands: every offer | Lays out a lived-in place (`homestead`); new spots: a tree with an axe, a stone, a fire that burns, one that is out, a store with a tool. `build-cart` is out, eight new buttons are in | The start has nothing, a cart is a site now |
| hands: every offer, a line fed | 2,400 ticks from now when it was out | A fire that is out can be lit again |
| hands: why not | Spear asks for sticks and a stone, fire for sticks first, a tree for an axe | New prices |
| hands: why not, both hands full of wood | The tree is not beside water | By the river one can fish and drink too, and those came first |
| hands: full loads | Cart of 24 with 23 or 24 wood in it, was 8 with 7 or 8 | New room |
| hands: a cart by one and by three; by three whoever ends it | Gone | `homes` builds the cart and checks it |
| hands: home over the river | Two stores stay two, was: the pile is emptied and gone. Where the camp is over the river (11 of 40) there is one store only | All stores of a camp are one, none goes by itself; with a store over there nobody has to go home |
| hands: home over the river, the cart | The cart is empty and nothing is lost, was: five more stones in the store | Stones are used for tools by then, or lie in the other store |
| hands: thirty people | 200 food is spread over four stores | 200 in a store for 80 kept every stick and every wood out, and somebody was cold |
| life: ten hours at the shaft | The other one stands by without eating; meals are counted as they are eaten | One store for both, and berries of the evening go into it |
| life: what was in their arms as they fell | 20 wood in the store, was 40 | The store was full to the brim, so nothing could be brought in |
| hands: no room and no store | New. Early in the afternoon at most eight wood's worth of sticks may lie there, and no food | Sticks for the night are laid down beside the fire |
| land | New: two stones and a bush close to each beginning, on their own side of what lies between | Bare hands need them |
| hands: hunting against berries | A new spear each morning, raw meat counted as the cooked meat it becomes | Wear, cooking |
| life: the start | Nothing but the two; the rows of the house lay one out | The start has nothing |
| life: alone, 10 days | Asks for food in the arms, not for wood in a store | There is no store |
| life: hunger, a bite, the shaft | Cooked meat where it was raw | Raw meat feeds nobody |
| life: missed days, food over the river | Whoever is looked at has eaten on the day it begins | Nobody has eaten yet when a game begins now, and the row counts from a day with a meal |
| life: missed days, plenty | The other one stands at the store and not at the camp | With the camp over the river they died there on the second day and somebody new came with food |
| life: a house begun again | Nothing is there when it is begun or begun again | The start has nothing |
| life: nobody left | The two who come begin with nothing | The same |

| hands: an empty basket, a basket full of stone, before they have met | New, 24 valleys each, looked at, far and closed. Sticks alone lie 28 hours at most, anything else 36 | With an empty basket 15 of 24 fail on the code before. The one with stone held there too: it only keeps it so |
| work: a full basket for a week | In every second valley stones take all the room. Sticks alone have a limit of their own, 28 hours; anything else 36, was 48 | 13 of 24 fail on the code before |
| work: a full basket for a week, what is in it | Looked at at 19 on the last evening, was at 7. The limit of 5 is the same | At 7 breakfast and the fires of the night are out of it: valley 16 has 9.9 of 10 all day and 4.9 at 7 |
| river: the tall tree; wolves: the four ways | The seed is not lost with a full pocket when nobody steers them | It could not be lost before either, see below |

No other limit was loosened.

#### Small rules taken

- **Up to sixteen tree seeds are in a pocket** and take no room on a person. Whoever cuts a tree could else not lift all of its wood.
- **Too much on somebody from an older game stays on them.** A load only spills when their room gets less, and never on opening.
- **A planted tree gives two wood**, never four, and a seed. None beside another planted one, none on a way or where a house is marked.
- **Four sticks before one wood** when somebody has both.
- **A store keeps to shares:** by themselves people fill it to half with food, a fifth with sticks, a fifth with wood, a tenth with stone.
- **A tool out of a store** is the best there is, and of equal ones the most worn.
- **Somebody not steered who has the pocket full of seeds** leaves the one of the tree they cut.
- **Who has to fight with full arms** and is not steered still lays the load down, as before. That is danger and not want of room.
- **Sticks beside a fire for the night** lie on the ground (`night`): they are laid there to be burnt.
- **Food and meat are fetched from the landing and the narrows too.** Only what a raft or a bridge is made of is left lying there.
- **Stoke the fire** is what a player does with sticks from the arms to a fire that burns, **Light it again** to one that is out. "Feed the fire" is said by `night` for what lies beside it.
- **Sticks a night left over are picked up from 6 to 15:** into a store, and where none has room into the arms, up to the four a fire takes. Those at the landing stay, a raft is tied with them; so sticks for a night are not broken off within five cells of it.
- **Fewer than four sticks stay in the arms** when somebody goes for the fire of the night. They were laid down first, and lay there for a week.
- **Who has both arms full of food** goes for the sticks of the night only when nobody else near can: the food would lie on the ground.
- **The seed of a tall or a great tree** always finds a place: whoever has their arms full cannot fell, and with a free arm a seed fits. `felled()` lays it down for everybody now if that should ever change.
- **Whatever else of the town's lies about** (meat, hides) is brought in by day when there is room; sticks and wood lying by a fire are left for it.

#### Measured

- **Days until a planted tree can be cut: 12.** `node scripts/game/woods.mjs`: of 80 valleys the smallest has 784 trees in reach, 2,418 wood, 199 trees within ten tiles of home. By the real rules ten people burn no wood at all but sticks, worth 3.0 wood a day, and those grow by themselves. What is built takes 84 wood in the first ten days and 2.4 a day after that. So it is reckoned three times: as it is, with every fire burning wood, and with twice as much as that.

| 200 days | Trees near home, fewest of 199, as it is | Every fire with wood | Twice that |
| --- | --- | --- | --- |
| plants nothing | 15 left, 77 in 100 of all stand at the end | none on day 96, 52 in 100 | none on day 61, 27 in 100 |
| 4 days | 187 | 182 | 178 |
| 8 days | 177 | 168 | 159 |
| **12 days** | **169** | **157** | **145** |
| 16 days | 165 | 150 | 132 |
| 24 days | 158 | 133 | 101 |

  Nobody is ever wholly without wood in 200 days, but whoever plants nothing walks 13 to 26 tiles for a tree. With twelve days seven of ten near trees still stand at the heaviest use. The real rules cut 46 trees in 24 days; reckoned were 44 and 42.
- **Before fires were fed with sticks first** the same run burnt 2.8 wood a day.
- **Iron** makes a tree in 81 ticks where stone takes 121. Nothing makes it yet.

### Homes

#### Checks changed, and why

All rows of `homes` and `together` that are about something else than the beginning stand on `scripts/game/settled.mjs`: `homestead.mjs`, a barrel, and room for 5,000 in the store, so that no row is about a full store by accident. A new world has none of these any more.

| Row | Changed | Reason |
| --- | --- | --- |
| nobody stands in a fire | The check marks a house, a shelter and a barrel each day; small marks need 3 cells to a fire (builders stand 2 off), houses still 4 | Nobody marks anything unsteered |
| four with timber for five pieces | The four are stopped once the fifth piece is done | They now fetch more wood by themselves and would build on |
| two, and two who join | A house is marked for them at the start; 98 of 100 as before | Nobody marks a house unsteered |
| water for five of eight | The barrel is given room for five loads | A barrel holds 20 loads, was 10 |
| a site by hand, two are quicker than one | Marked with `{ what: 'house' }`; "the same spot is not chosen again by the town" is gone | No town chooses a spot |
| the hours a house takes a beginner | Gone | The button says pieces and what it needs, no hours. The price of every mark is looked at in "everything that can be marked" |
| barrels for a great town | Gone; in its place "nothing is begun by itself", 30 people, four days | No barrel comes by itself |
| together: a house, a fire and a torch at dusk | The last button is `hands/stoke`, was `hands/relight` | The same act: a fire that still burns low now has a line of its own |
| page: a house, a bed and water | Homestead laid out; the house is picked behind Make and set down | New way of marking |
| page: the night | Homestead laid out | No house at the start |
| together: two and six alone for thirty days | A house is marked in the morning whenever somebody has no bed and none is marked | Nobody marks unsteered |
| together: a house over the river | "Could be laid out for the town within 14 cells" is gone; instead nobody is sent through the shallows with timber, and somebody is over a trunk where that is the shorter way (31 of 40 valleys) | Belonging goes by 22 cells now |

Not changed, though they were for a while: a house is 12 pieces of 800 ticks (9,600 for one), and a store is left no less than 4 wood.

New rows: the first day; everything that can be marked; the only basket taken away; a sign, a second town, and who lives there; two in a little shelter; where small things may stand; a drink at the river once a day; a camp of two with only a fire (fails in 16 of 16 valleys when the tired are not asked whether they are thirsty); four marks at once; nothing is begun by itself; from before; what the story says.

#### Small rules taken

- A piece of the shelter and the basket takes 20 ticks, was 60 in the table: one beginner alone needs 252 and 192 ticks for stacking and building (12.6 and 9.6 s), middle of 40 valleys.
- A mark in a town where nobody lives yet is worked on by the camp of whoever marked it, until something stands there.
- "Live here" at the sign of another town, or at its store when it has none, moves whoever is steered and whoever they lead. **Open:** there is no other way to send people to a second town.
- A town whose sign is taken away keeps its name and its people.
- What is taken away gives nothing back. A wooden store, a house and a cart cannot be taken away.
- Without a barrel nobody goes thirsty who is on a trip, on the way with a squad, down, or lives more than 1,500 ticks from water.
- A mark reached only through the shallows gets no tasks; whoever is steered can still bring what it takes.

#### Five faults a second player found around building

| Row (new) | What it looks at; all five fail on the code before |
| --- | --- |
| homes: what is put into a house stays there | "Pick up wood" takes nothing out of a mark; a pile beside it can still be picked up |
| homes: how much of what is missing | With 11 of 12 it says "1 wood still missing"; for sticks that nobody has it leads to a bush where they come off; "Needs sticks" says, when pressed, that they come off any bush |
| homes: one at a house, and why it takes long | The bar runs once for each piece; tired, in the dark and "Two are quicker than one" are said, and only when they are so |
| homes: wood from every side of a house | "Add wood" from every open cell within two cells and a half of a wall or the door (810 cells) |
| homes: sticks off any bush | "Break off sticks" in and beside every lone bush, not only in the woods |

| Row (changed) | Changed | Reason |
| --- | --- | --- |
| homes: what the story says; river: the line of the story | The keys are `to-bush` and `go-on-short` | The lines are new |
| page: a house is counted by its pieces (was: as a whole) | The bar may start again with the next piece, never within one; and why it takes long has to be there | The bar runs for each piece |
| hands: every offer | Sticks broken off are four more than before, up to eight, were four in all | It is offered beside a bush by a fire now, with five in the arms already |

Small rules taken: whoever stands up to 5.6 cells from the middle of a house takes the last steps by themselves, to add wood and to build. What was put into a mark cannot be taken out again; "Take the mark away", as long as nothing is built, still lays it down there. Beside a lone bush with full hands there is no gray button. Berries are still only picked in the woods.

#### The whole game by one thumb, valleys 4, 5, 8 and 14

In 9 of 30 valleys the two begin on two banks, with the shallows between them. Where they meet, and so where the camp is, goes by who gets to whom first: in valleys 4, 8 and 14 it was the far bank in some runs and not in others.

| Row (new) | What it looks at; both fail on the code before |
| --- | --- |
| buttons: each thing in the arms can be laid down | Past the sixth button only the first thing in the arms could be laid down: with a wood and a stone by a busy fire there was no way to let go of the stone, not behind More either |
| river: a way from the other bank | The line said "Drop the big tree over it" to whoever stood across from the tree, also in high water, when nobody gets there. It says now what makes a way from there, four wood and a log pulled over, and that works in high water |

| Script (changed) | Changed | Reason |
| --- | --- | --- |
| whole: river | Across from the big tree it brings four wood and pulls a log over | The tree cannot be got at from there while the water is high |
| whole: beyond, home | "Over there" is the bank across from the camp, was always the far one; the wolves are only looked for on the far one | With the camp on the far bank the house stood beside the fire, and its bed came first, as it should |
| whole: home | Within a cell and a half of the basket, was three | Three cells reach over the river where it is narrow |

### Night, river, wolves, boar, traits

#### Lines of the checks that changed, and why

All rows of night, river, wolves, boar, traits and wave-2 that are about something else than the beginning stand on a place that is lived in (`Settled` in settled.mjs, out of homestead.mjs): a world has no store, house or fire of its own any more.

| Check | Line | Changed to | Reason |
| --- | --- | --- | --- |
| river | what is swept off | 3 stones and 6 sticks lose what is over one load; 2 stones, 4 sticks, 1 wood, 1 water come through whole | One load is said in room now: what a hand holds |
| river | nobody touches it, open and closed | The row lays the timber itself | It is not laid in new worlds; one of an older world must stay |
| river | both starts, by either | Begins in a new world | It is about the beginning |
| river | the first moment (new) | | The old trunk is there without a town, and no timber |
| boar | a year closed, he has dug | No hole at all, where it was one at most | Near home nothing threatens while closed |
| wolves | open ground on the far bank, for all rows | Never on the quiet ground | Nobody is hunted there now |
| wolves | the four ways | The word about the bank is not counted as the news of the settling | It weighs 3 too |
| wolves | a town over there, closed for 200 days | As when open: step 3, one raid | Harm goes on there while closed |
| wolves | closed in the middle of a hunt and of the smoke | It ends, for no more than the button said | The same |
| wolves | left over there: with nothing, with a fire, with a shelter, by themselves; a week at home without food; the word; the quiet ground (new) | | One for each new rule |
| night | a bed too few and 3 wood | Sticks are taken away with the wood each evening, and whoever is out for some stops | Sticks burn first, so no wood was burnt; the row counts wood |
| night | every button and its price | A stick and a stone for the spear | That is its price now |
| night | the first nights with sticks (far, near, closed); a fire somebody made; four near each other; wet under a shelter (new) | | One for each new rule |
| traits | every town with much food | Its store has room for all of it | A store of 80 was full from the start, nobody worked, and "thirty people" held for nothing |
| traits | the level on the page | A fire until morning and food | A cold night is the line of that morning, and the level waits a day |
| wave-2 | four and twelve by themselves | A house with a bed for each is laid out | A house is begun only by whoever is steered |
| wave-2 | the long house | Arms are emptied so that it is counted | They carry water now, which the row threw away uncounted |
| river, lead | who fells the tall tree | They have an axe with them | No tree without one |
| wolves | a great tree falls | With an axe, and gray without one or with full arms | The same |
| wolves | the quiet ground | 12 cells, not 14; by day whoever stands there is kept on it, and the word counts as wrong only when it is said on that ground | At 14 the den lies on it in 5 of 77 valleys (nearest 12.04 cells); by day they walk off it by themselves |
| wolves | held there with nothing to burn; down there; great trees by themselves (new) | | Closed, somebody has to be able to die there; an axe |
| night | fed from a pile; what lies about at 7 (new) | | A line for each rule |
| traits | the near and far town | 30 beds, a tool for each, little in store and much to bring (2000 of six goods) | Nobody builds unasked now: most sat by the fire, nobody grew, and there was nothing to compare. The limit of 4 points is as it was |
| laws | every load and every head | Somebody who joins in the same answer is passed over | They start with a meal one day back, set before they are there |
| laws | on a trip through an absence | The wolves are gone | The far bank threatens while closed |
#### Small rules taken

- Quiet ground: 12 cells round `camp` when it is on the far bank. At 14 the den lay on it in 5 of 77 valleys; the nearest den is 12.04 cells off, which the row checks.
- Closed, on the far bank, an hour of the dark is counted as the seconds the hunt has when open; one person is taken per hour, and whoever goes down is let be.
- One load through the shallows is the room of one wood; a single piece of any size stays; tree seeds don't count.
- Whoever sleeps by a fire lights it again when it went out, but never for somebody steered, who may have put it out.
- A town keeps the wolves off (8.5 cells) only once it has a store or a house. A basket or a fire alone doesn't.
- From 15 to 18 one of those near each other gathers what the night needs.
- Raw meat is bait and wolves' food, and feeds nobody.

### Work, jobs, lead

#### Checks changed, and why

All rows of `work`, `jobs` and `lead` that are about something else than the beginning stand on `scripts/game/settled.mjs`: a store, a house with three beds, a fire until dusk, a barrel. A new world has none of these any more. Page parts open a world made in the check as a save of its own (`scripts/game/saved.mjs`), for the same reason.

| Row | Changed | Reason |
| --- | --- | --- |
| work: every row of the great way | Gone. In its place "an old road and an old yard stand" | Nobody lays one any more; what an old save has stays and is walked on |
| work: thirty people, 64 days | A barrel for every twenty people is put there; the most rest is 80% of the daylight, was 70% | Nobody puts up a barrel unasked. The great way took up to a quarter of a town and houses came by themselves; both are gone. Measured: 76% |
| work: the yard | Counted only as what somebody steered puts up | Nothing that stands somewhere is begun unasked |
| work: a haul of four loads | A sack is made with a spear at the belt too; loads are counted in room | The belt holds tools; sizes differ by good |
| work: a haul with empty arms home | `back` is counted only after a `haul` | Whoever slept in the other town walked home and was counted as a haul |
| work: raw meat | It is no meal in any row; a keep, a haul and "hungry" go by what can be eaten | Meat has to be cooked first |
| work: the page by the keys | The yard is pressed some steps from the store | Beside the store more than six things lie to hand and the last one is shown a step to the side |
| work: new | A full basket for a week; a camp without a store; one axe at a time; thirty days of twelve people with nothing begun; the nearest store with room and that has it; marked with bare hands; raw meat; what a camp keeps fits; a seed that fits no pocket; supper from the nearest store that has it | One for each rule |
| jobs: thirty people, 64 days | A house is marked in the morning while beds are missing, and a fire is kept burning. Limits as before | Nobody marks a house, and without a fire nobody hunts for meals |
| jobs: asked to build, the house grows by dusk | The builder has an axe; one piece on and more wood there than in the morning, was two pieces | No tree falls without an axe; a piece of a house takes a beginner two hours, and the morning goes to food |
| work: two towns alike haul nothing | Counted while the two hold the same | At 6 one of them has eaten before the other |
| jobs: the next master beside the first, and when the only master dies | Two build from 7 to 17 by the real hours, no whole town; limits as before | A town builds a house in an hour and no more than is marked: nobody gets there by the way |
| jobs: a day beside somebody better | Both are set by the water on one bank | Where they stood before was laid out by the old start |
| jobs: new | Nobody digs a well unasked; on the hour, with the last step just taken | The well is only made by a steered master; the second was a fault that stopped the game |
| lead: each of the orders | Everybody has an axe; twelve stones a head to carry; a tree that is down at once is no failure, the next one is told | Felling needs an axe; a stone is half a load; with fifty-nine at it the first tree is gone before anybody is told |
| lead: told to pick | They eat while they pick, and stop when the basket is full | A basket has room for ten |
| lead: the page by the keys | Whoever is too far off to be on the screen is set down beside the player; buttons of the card go before those of the page | They fish and gather further off than they did, and both have a "More" now |
| laws: every third played log | Begins with a store, a house and a fire, laid out by entries of its log | The laws held on camps with nothing alone |
| laws: looking in and out, squads inside squads, near and far | Stand on the homestead | They count wood and food in a store |
| laws: on a trip through an absence | On this bank only, with cooked food | Over the river wolves threaten whoever waits, closed or open; raw meat is no meal |
| lib: meals against portions | Somebody who joins in the same answer is passed over | It threw at the beginning, where the two only just come |
| tidy: new | No part has its own choice of what closed hours change | It is said in `closed.ts` alone |
| work: a shelter and a store, marked with bare hands | Limit from 120 to 36 hours | It passed while the last piece of the store waited three days beside wood. On the code before the change 5 of 16 valleys pass, now 16 |
| work: a house and no store, three people for a week: new | At most 24 sticks on the ground, none for more than 28 hours, 12 valleys | Sticks laid down to have free arms were left there, up to 72. It also needs somebody without a bed in a house to light a fire (`night`): without that 2 of 12 pass, with it 12, and with that alone 5 |

#### Small rules taken

- **Sticks are laid down for free arms only while fewer than 8 lie about the camp.** With 16 a heap lay for up to 66 hours, with 12 for up to 38, with 8 for 23; the house stood as soon.
- **In a camp without a store sticks that lie about are taken up**, before 15, by whoever has none and has eaten, before new ones are broken: the smallest heap first, then the oldest.
- **Full arms and a site that lacks wood**, in a camp without a store: all but the food is laid by the fire, where it is burnt at night, and the wood is fetched. It is only done when there is wood to be had.
- **What is in the arms takes room in a store, not at a site.** Whoever had one food in the arms was reckoned to have no use for the one piece of wood a site still lacked, even with an arm free. That was most of the waiting.
- **One in four has an axe**, at most, by themselves, one being made at a time; more when somebody makes them by hand.
- **A store is full for keeps at 17 of 20** of its room; a basket keeps a fifth free. The rest is for tools and for what is on its way out.
- **Up to eight seeds in a pocket** are no reason to walk to a store.
- **A tree is felled** only where all of its wood has room, or when a site lacks its last pieces; then what is over lies by the tree.
- **Builders come first at a site:** as many places are left to them as there are builders with their hands free.
- **Hunting for meals** only where a fire burns. For hides at any time.
- **The big world:** 5,000 people and 50 towns as before, ten stores of 80 and four barrels for each town, a house marked, an axe for everybody with 1 to 10 trees left.

#### Measured

- A full basket for a week, 24 valleys, camps of 2, 5 and 9 people: 4 of room on the ground at most, for 24 hours at most, in all 24.
- An axe: 3 in a camp after two days. A shelter and a store marked with bare hands stand after 9 hours, half of them, and after 25 at the latest, in 16 valleys; before, the latest took 96.
- Rough houses in a town of thirty on day 64: 7 of 481 in 40 valleys. A few hours earlier, before the last joining and before looking for work at a site was put in order: 530 of 584; which of the two did it was not looked into. The hunters among them, with a fire kept: 6.5; without one 2.7.

#### Left open

- `homes/drink` copies the whole record of who drank each time somebody drinks: slow for thousands without barrels.

### The page

| Line | Now | Why |
| --- | --- | --- |
| page: every row that calls `begin` | the page's own world gets a store, a house, a fire and a name from `homestead.mjs`, and whoever is played stands by the store | a new world has none of these; the rows are about buttons, cards and walking |
| page: one thumb, keys alone (cutting a tree) | whoever cuts has an axe on the belt | a tree needs an axe now; how they come by one is played in whole.mjs |
| page: a tap goes, or says why | starts by a store with 60 food | it runs through six days with nobody getting food; whoever was played did not live through them |
| page: a button keeps its place; a key means what was there | the store stands where no stone or tree is in reach | stones never run out now, and one by the store holds the first place or is one button too many |
| page: going to somebody | the other one stands and walks on ground that can be reached; the distance is asked of the rules | it measured from where somebody had set out, not from where they were; the limit of 5 cells is the same |
| page: the fight with the boar | hitting him is a button that can be pressed, and what costs health is not the first | was: "is the first button". A stone or a berry bush in reach is now offered there, and by the rule what may cost health never comes first. This is a weaker line than before |
| page: a house is counted as a whole | the cell is looked for with `homes.fits`, and the mark says `what` and `at` | a town no longer has a spot kept for its next house |
| page: Make | the first four are fire, shelter, basket, spear (an axe is on the belt there; all five are looked at in the row of the first day); the spear is made of a stick and a stone | new order and new prices |
| page: the one-page file, three days away | a lived-in place with a barrel begun, and 1 to 5 things told | the line only looked for "went by"; two who have not met have nothing to tell |
| buttons: all rows | a settled world from `settled.mjs`, town `t1` | there was no store and no second town at the start |
| buttons: the first button after each act | an axe in the hand before a tree; sapling instead of plant | names and tools changed |
| buttons: what can be made is made | goes through all that is built, each by its own mark; a mark is bright with empty hands | one mark for a house became one for each build |
| buttons: made anywhere, or only here | the open ground has no stone in reach either | picking up a stone is an offer now |
| buttons: a tool on the belt, and full hands | with 2 food in the arms the tree is not cut, with 1 it is | was: with full arms it is cut and the load laid down. With full hands no tool can be used now |
| words: what is read one after the other | feeding a fire and lighting it again count as one pair | two lines for one fire, never both on the screen |
| whole: the first days | gather, meet, camp, dark, axe, house, bed, sign, and then what it did before | the beginning is another one |

No limit was loosened but the one of the boar's row, which is named above.
"500 people far off at night" was not repaired.
Rows on frames were run while other work held the machine (load about 21 on 4 cores): their numbers say nothing.

#### After the first two days were played by touch

| Row | Now | Why |
| --- | --- | --- |
| buttons: everything within reach at once | the count leaves out what takes away (rank 40 and more) | it is only behind More or on a card now |
| homes: the touch run | building stops in the evening | it built until deep night, and then nobody was rested |
| page: the first day | the button a tip names has to be offered at its mark | was: only that there is a mark |
| page: one thumb | "Put down" is chosen by what is put down | tree seeds have a "Put down" too |
| river: the ring by the tree | silent before there is a house, or a shelter and a fire with nothing being built | the first day's lines come first |
| together: a house, a fire and a torch at dusk | every house is full in the third step, not only the one beside them | a free bed in another house near by comes before the fire now |
| night: asleep by a fire of their own | the button by the fire is pressed, not the first one that lies down | in 4 of 20 worlds a house with a free bed is 13 to 14 cells away and is offered first |

New rows, each failing on the code before: "beside what is being built: wood, building, and then trees" (0 of 30), "what takes away is only behind More" (1 of 30), "a bed in a house, then a shelter, then a fire" (0 of 20), "nothing is hidden behind a house" (0 of 20).
New rows on the page, not run on the code before: "the evening, from a card and in words", "berries that are eaten as they are picked are said".

#### After a second person had played the first two days

| Row | Now | Why |
| --- | --- | --- |
| page: the first day | the two have met before the berries are spoken of; before that no line may speak of a mark | the ring is on the other one until then |
| page: the wording of the food | "0 meals, next dawn takes 2" | was "2 needed at dawn", which read like a loss |
| page: keys alone | the key for putting down is chosen by what is put down | tree seeds have a "Put down" of their own, and it can stand first |
| wolves: the four ways | no line about the far woods before a house stands | it came on the first day |

New rows: life "the other one by name, red only when it is late, and who went without"; homes "from dusk on: food, a roof or a fire, sleep, and no building"; page "a ring belongs to the line that is read, and what they get is said"; and in buttons, inside "where it is needed before the ground": a button that goes and comes back within twenty seconds has its old place.

#### After the whole game in thirty valleys

| Script | Now | Why |
| --- | --- | --- |
| hand.mjs, `card` | the view is pulled along when a button lies over somebody, and an open card is closed before the pull | the script never tapped somebody under a button, and pulled on the card instead of the picture |
| hand.mjs, `shut`; whole.mjs, `sign` | a sheet that asks for a name is answered whenever it comes | somebody else may put in the last piece, and the script closed the sheet unread and waited for a second one |
| press.mjs, `find` | of two buttons that do the same, the one that costs no health; waits up to 1.8 s for a place that has just changed | beside "Go to shelter" it pressed "Sleep outside"; what costs health now does nothing for 1.5 s in a place that has just changed |

New: page "of two who stand close the nearer one is tapped"; in buttons, inside "where it is needed before the ground": what costs health answers later in a place that has just changed.

## Deer

### What was tried, and what stands

| Tried | What stands now |
| --- | --- |
| Where every deer is, worked out every tick for a list of the land | Only for whoever is near its place, and only in a tick in which somebody is looked at. A second of a quiet land had cost four times what it did; now it is within a tenth, and a save opens in 50 ms again |
| Woods 12 cells from home, heard from 10 cells | 14 cells, heard from 11.5. From 10 cells one could walk up to 4 before they ran |
| They run at 9 on the scale of alarm | At 7, which is at six cells for whoever keeps walking |
| Shoulders as high as somebody's head | As high as their chest |
| A gray button for whoever has no spear | None. The card of a deer says that a spear or a bow is needed |
| Practice from the ticks of the throw | It takes one second, so nobody would ever have become a hunter. A throw gives 4 points to a beginner and 1 to anybody better |
| People nobody steers hunt with what they have in their hand | Nothing gives them a spear, so whoever is a hunter makes one first, of one wood from the store, by `hands/spear` at its price |

Two hunters by themselves bring home 8.9 deer in ten days with somebody watching and 9.1 with nobody, in 16 valleys. A deer takes 2,400 ticks where nobody sees it; it was 4,800 for standing in the woods.

Seven rules were broken on purpose, and the check noticed each: they hear nothing, they run at a whisper, no most, none comes back, three meat for a hit, a bow no better than a spear, a hunt with bare hands.

### What was touched outside the part

| File | What |
| --- | --- |
| `types.ts` | `deer` at the end of `PART_NAMES` |
| `parts/all.ts`, `painters.ts`, `panels.ts`, `sheets.ts`, `icons.ts` | One line each |
| `offers.ts` | `deer: { nearest, hunt }` in `Offers` and in `PLAIN` |
| `checks.ts` | The rules of `deer`, for its check |
| `core.ts` | `take`: a hunt that nobody saw ends when somebody is taken over. It went on for two minutes and brought nothing |
| `parts/hands/rules.ts` | The offer of `hands/hunt` is gone from `offersFor`; in `done` its case is one call, `others.deer.hunt` |
| `parts/work/rules.ts` | `armed` imported; one line in `source` after the snares, with the deer as a source; `HUNT`; `hunt` in `TOLD` |
| `parts/work/words.ts` | `hunt` in `DAYS` and in `text` |
| `parts/jobs/table.ts` | The row `deer/throw` |
| `page/ground.ts`, `page/engine.ts`, `page/frame.ts` | `standsAt`: a tap, a card and what is on the screen go by where a deer is seen; the height of one under a finger |
| `src/Catalog.tsx` | A line in the notes on animals |

### Checks of other parts that this breaks

They look for the button `hands/hunt`, which nobody has any more: whoever is steered goes after a deer.

| Check | Line | Why |
| --- | --- | --- |
| `hands`, every offer | 29 | Waits for an offer `hands/hunt` |
| `hands`, days of hunting against days of berries | 160, 164 | Presses `hands/hunt` until the arms are full. It is never offered, so the row never ends, and `run.mjs` stops the whole file after ten minutes. Every other row holds when it is run by its name |
| `buttons`, a tool on the belt | 112, 113 | Reads the reason on `hands/hunt`, and there is none |
| `night`, let go of at dusk, at a hunt | 88 | Begins by pressing `hands/hunt` |
| `wolves`, a town over there, closed for 200 days | 145 | Allows three food less in a day than there were, meat not counted. One of the three there hunts now: a day may leave four food less and four meat more, and nothing was raided |

Two rows lose one valley each, because the deer take twelve numbers and whoever comes later has others: `night`, a trip in the dark (75 to 79), valley 9, where the squad is longer without a light than the row allows; `jobs`, a day beside somebody better (43 to 45), valley 3, where the two who fish together stand near the one who should be alone.

### Open, with the rule taken

- **How many:** six on a bank at most, two groups of three to begin with, one back on one morning in three.
- **Closed** they come back too: one switch, `CLOSED` in `rules.ts`.
- **The far bank** has its own, and whoever hunts only does so on the bank they are on.
- **No young ones,** and none asleep at night: they go on as by day, unseen beyond the light.

## Family

### What was tried, and what stands

| Tried | What stands now |
| --- | --- |
| Who is near whom, looked at four times a day at work and at home | At 6 and at 21, when everybody is home. Far off nobody knows where exactly somebody works, so the same town had its couples on the first day unwatched and on the fifth watched |
| A chance of one morning in four, by couple, then by town | No chance: a bed, enough to eat, and four days since the couple's last one. Near and far have the same number of people again |
| Two meals each in the store | It stopped at four people: a town of four holds eight and a half meals before breakfast |
| One meal each | Nine and ten people, and somebody starved in three valleys of nine |
| One and a half | 7 or 8 people. One starved in twelve valleys, by the ninth mouth, so there are three children at most for each grown person |
| "Talk to" first with wood in the arms | Laying it down first, then talking |
| A child born at dawn, before the meals | The hardy ones among them ate a second meal that morning, which the store card had not said. Now they are born after the meals |
| The fire of whoever waits as big as any other, to sleep beside | People went to bed by it who should have gone home, and it was warm where nobody had lit anything. It is small, warms nobody, and `night` does not take it for one to lie down by |
| Two fish for a fisher | One. It takes two minutes to catch one, and the others were done in half of that |
| "There are deer here" as soon as one is seen | The page shows the last line only, so it pushed off what had just been said, at waking most of all. It waits until nothing has been said for ten seconds |
| Children alone after both parents died | Nobody could be steered for up to 240 days, and nobody came, because `life` counted heads. It counts grown people now: with one or none left somebody comes, as before to one alone |

How a tribe of two grows is measured in [family](parts/family.md).

### What was touched outside the part

| File | What |
| --- | --- |
| `types.ts` | `fish` at the end of `GOODS` and in `FEEDS`; `family` may set `hand`, for the spear of a hunter who is found |
| `page/goods.ts`, `page/icon.ts`, `page/words.ts`, `parts/work/panel.tsx` | One line each for `fish`; a thing with a name of its own is called by it; what can be eaten is one line in the keeps, so fish is none of its own |
| `page/words.ts`, `parts/jobs/words.ts`, `parts/jobs/panel.tsx` | Farmer in place of gatherer. The code says `forager` still |
| `parts/jobs/rules.ts` | The line and the great net give `fish`: four lines |
| `parts/work/rules.ts` | What a line brings is `fish`; the nearest deer first; a land with deer has leather |
| `parts/lead/rules.ts` | `lead/come` from the page takes `with`: whoever was found goes with whoever found them |
| `parts/lead/sheet.tsx` | Fish laid down at the water |
| `offers.ts`, `parts/lead/rules.ts` | `lead.room`: can one more go with somebody, for the small line on the button |
| `core.ts`, `shuffled` | Lists that are not made yet are not made only to be emptied: a birth had everybody listed anew |
| `offers.ts`, `parts/work/rules.ts` | `deer.nearest`: the deer of a bank, the nearest to a store first, kept until one of them is elsewhere |
| `parts/work/rules.ts`, `OVER` | A piece of a yard may stand where a deer does: a deer goes by itself |
| `parts/homes/paint.ts` | No pail and no roll of bedding on a child: they are as big as it is |
| `parts/jobs/paint.ts` | A good farmer on the card, where it said forager |
| `parts/life/rules.ts` | `few`, and three places that ask it |
| `parts/night/rules.ts` | `next`: the fire of somebody who waits to be found is nothing to lie down by. Somebody beside it had slept on the ground and been cold |
| `scripts/game/laws.mjs` | Near and far: a child is compared by health and town, and not by its number, which hangs on how many things were made before it |

### Checks of other parts that this breaks

| Check | Line | Why |
| --- | --- | --- |
| `whole.mjs` | 19 | It looks for the word `Gatherer` on the card of jobs, which says `Farmer` now. That is every fourth valley, where the job is this one |
| `homes`, water for five of eight | 66 | Eight people in three houses of three beds: a ninth is born in the free one, and four go without water where the row counts three |
| `life`, five hungry days; ten hours at the shaft; one left; nobody left | 47, 53, 76, 81 | They count two people and what two eat, days after there is a bed for a third. With no births in the rules all eight rows hold |
| `traits`, points in 200 days; four of the hardy; hardy, at work until dusk | 203 to 210 | The same: a child is born, has points of its own and eats |
| `traits`, the same town near and far | 203 | One valley of forty is 4.7 points apart where 4 are allowed, by a child that is with other people near and far. With no births 3.5 at most |
| `night`, six days near and far | 123 | It compares the numbers of the people. A child has the number that is next, and how many things were made before it is not the same near and far. `laws.mjs` compared so too |
| `jobs`, fished and snared empty; what was found by reading; both hands on the page | 116, 127, 178 | They wait for `food` out of the water, where `fish` comes now |
| `work`, the numbers; the great way of 16; two, twelve, 30 and 40 people | 39, 96, 112, 113 | They count nine, sixteen or two people from the first day to the last. Whoever is born is in the number of the next morning, a quarter of all is more people at the great way, and small ones who work at nothing count as at rest. With no births all six hold; no meal is missed and nobody lacks water with them either |
| `big.mjs`, closed | 33 | It asks for 5,000 people to the head and says that somebody is gone. Nobody is: 48 are born on the third closed day. A scene with such a word is not measured a second time, as a slow one is, so its times are those of a cold machine. To compare them, `!== 5000` is `< 5000` on a copy |
| `night`, every button and its price; `wolves`, a day of theirs | 130, 155 | One valley each, 8 of 20 and 50 of 60: the small fire of somebody alone stands where the row wants it dark, and where the wolves walk by night |

### Open, with the rule taken

- **Closed** couples and children go on, and nobody who was found joins: `CLOSED` in `rules.ts`.
- **Three children for each grown person,** four days between two of one couple: `MOUTHS`, `APART`.
- **Whoever is found over the river** wants one load, since the shallows let no more through.
- **A gift** in the arms may be eaten at dawn, when whoever has it slept away from their store.
- **Nothing on the wide view** says that there are people to be found: their fire and smoke do, for whoever comes by.
- **Their fire is gone at once** when they come along.
- **One thing, two names:** the button says "Give 1 berry", and the price below it "1 food", as everywhere else.
- **A cooked good** has its place in `WISHES` beside the raw one. There is none yet.
- **A stranger comes to somebody left alone,** as `life` had it before. Whoever is to be found never does.

## Speed with deer and families

`big.mjs`, three runs each in turn with nothing else running, the lowest, the middle and the highest. "Closed" is measured on a copy that allows more than 5,000 people, on both sides.

| Limit | Before | Now | In the middle |
| --- | --- | --- | --- |
| Half of the seconds near, 4 ms | 3.6, 3.8, 3.9 | 4.5, 4.8, 5.0 | 26% more |
| 95 in 100 of them, 15 ms | 16, 16, 17 | 16, 19, 20 | 19% more |
| Closed for 36 hours, 2,500 ms | 2051, 2068, 2069 | 2184, 2193, 2219 | 6% more |
| The longest of three closed days, 2,000 ms | 1394, 1432, 1520 | 1452, 1521, 1602 | 6% more |
| 500 in squads by day, 99 in 100 ticks, 4 ms | 3.2, 3.3, 3.5 | 3.5, 3.6, 3.7 | 9% more |
| 100 at their own work by day, 99 in 100 ticks, 4 ms | 3.3, 3.3, 3.5 | 3.7, 4.0, 5.0 | 21% more |
| The longest tick in 240 seconds, 16 ms | 8.9, 8.9, 9.2 | 9.6, 15, 17 | 69% more |

**Not put right:** the first two, the crowd of 100 and the longest tick are more than a tenth slower. About 1 ms in a second goes to deer that live among 500 people and run about once a second. The same machine gave 5 to 7 ms for the old code in other hours, so a single run says little.

On the page at 390 x 844 the crowds hold in two runs of two on both sides: 500 far off at night 52 and 57 pictures a second before, 42 and 51 now.

**What made it faster:** the cells near houses are kept as one list; whoever is quiet is only looked at by deer close by; a land gets its deer without asking about every cell of its woods; those to be found are laid out for a third of the time; the deer nearest to a store are sorted once. The deer and the people laid out in 40 valleys were the same to the byte before and after.

**A second round on the same code**, on that copy, five runs each in turn, the middle one: half 3.8 before and 4.9 now, 95 in 100 16 and 18, the longest tick in 240 seconds 9.2 and 9.7 (highest 16 and 11), closed for 36 hours 2073 and 2125, the longest of three days more 1377 and 1466. From `big.mjs` itself, three runs each: squads by day 3.6 and 4.1, own work by day 4.0 and 4.5. So half of the seconds near, squads by day and own work by day are more than a tenth slower. On the page all lines held in three runs of three on both sides; 500 far off at night had 51 to 57 pictures a second before and 44 to 47 now.

## The beginning, the deer and the families together

Two builds on one game, joined: people who begin with nothing, and deer, people to be found, couples and children. Where the two sections above name a rule that is another one below, the one below holds.

### One rule for each place where they meet

| What | The rule, and where it stands |
| --- | --- |
| Sizes | Whole pieces only. `hit` in `deer` and everything a child or somebody who fishes takes up asks `holdsYet`. A deer had given 1.75 meat to whoever had a stick in the arms |
| The spear | One use for each deer that is hit, in `hit`, near, far and closed. None for a miss, none with a bow. Whoever hunts and has no spear gets one by `arming` in `work`: out of a store, else of a stick and a stone, one at a time |
| Meat | Raw until it was at a fire. For meals people hunt only where a fire burns, for hides at any time. While the stores hold less than two days of meals, raw meat out of them is cooked, also before going to bed |
| A hunter to be found | Takes two pieces, raw or cooked or one of each (`WISHES`), and the line and the card say so. The button names what goes |
| Fish | Has the size, the share of a store and the place in a basket that berries have, and is eaten as it is |
| Food for a child | `stock`: what is in all baskets and stores; before there is any, what is in the arms. When a bed is free and only food is missing the card of the camp says "Needs more food stored for a child" |
| Beds | Houses only |
| Found before there is anything | They come along, or walk to the middle of the camp, with or without a basket |
| The fire of somebody who waits | `lampsOf` in `core.ts` leaves it out: nobody lies down by it, cooks at it, feeds it or puts it out. It still gives light |
| Closed | `pairing`, `bearing`, `deerBack` and `joining` in `closed.ts`, and nothing of it anywhere else |
| A child | Takes up only what `isLight` in `having.ts` names: berries, sticks, raw meat, seeds. Brings berries, or four sticks off a bush, and never wood. Makes no tool, wears none out, is no builder |
| The first button | What is being built, a bed at night, somebody who gets what they asked for; then a throw; then talking and cooking |
| The wide view | Writes names of people and towns, and "The camp". A place has its mark only, and a tap there still goes to it |
| Words | One list, [words](words.md): 1 berry, sticks, raw meat, cooked meat, fish. The check of the words fails when the page and the list call a good by two names |

### Rows that are new, and what they catch

| Row | Fails when |
| --- | --- |
| laws: whole pieces, whatever is in the arms | Anybody or anything holds a part of a piece: a deer, a catch, a child, with sticks and seeds in the arms, 168 cases |
| deer: five deer wear out a spear; five deer with a bow | The spear is not gone after five hits, near, far or closed, or the bow is worn at all |
| work: hungry beside a store of raw meat | Anybody starves there, or it is not cooked (0 of 20 without the rule) |
| work: fish is kept and eaten like berries; a spear for a hunter | Fish stays outside the share, or is not eaten; a hunter gets a spear in any other way |
| family: who hunts takes meat raw or cooked | The price is not what goes |
| family: one basket is enough for a first child and not for a second; food in the arms counts; only houses count | As they say |
| family: found on the first morning; the fire of somebody who waits; whoever waits is not hurt | They do not reach the camp or do not belong to it; anybody uses their fire; anything happens to them in ten days, near, far or closed. The last one was not seen to fail |
| family: a birth told on coming back; a child goes nowhere that threatens; what a child does; berries or four sticks | As they say. Eight of these ten rows of `family` fail on the code before |
| buttons: the first day outside, 36 scenes a valley | The first button is not the sensible one, more than six are shown, two read the same |
| buttons: the deer comes and goes, and no button moves; a button and its price name a thing alike | As they say |
| page: the map without names of places | One is written, or a tap beside a mark does not go there. It fails on the page before |
| page: whatever a thing is called fits on its button | A button is cut off on a narrow phone. "Get berries from store" was: it is "Take out berries" |

### Rows that were changed

"Nobody born" is `childless` in `play.mjs`: the row counts so many people and has births switched off. "Dark" switches off the fires and those who wait.

| Row | Now | Why |
| --- | --- | --- |
| homes: water for five of eight; life: five hungry days, ten hours at the shaft; work: 30 people for 64 days, two people for 16 days | Nobody born | A ninth drinks, a third eats, a small one counts as at rest. What they catch is as before |
| life: one left | Two grown people, at most one child | Births are allowed |
| traits: points in 200 days; hardy, at work until dusk | Whoever is born starts at 0; only who was there from the start | Births are allowed |
| wolves: a day of theirs; night: every button and its price | Dark | Somebody waited with a fire where the row wants none |
| night: forty in the dark | The plan of the leader ends with each order, as with an order that is given on the page | The leader sat by a fire and fell behind |
| wolves: who begins over there | A second store beside the camp, and hunted only past the quiet ground | It had tested nobody in 40 valleys, now 11 |
| hands: five hunts, hunting against berries; buttons: a tool on the belt; night: let go of at dusk, at a hunt | A real deer | There is no button for a hunt without one. Berries bring 0.24 meals an hour, a hunt 0.50 |
| jobs: fished and snared empty, a net, both hands on the page | `fish` | It is what comes out of the water |
| deer: hunters by themselves, several who hunt | A store and a burning fire | For meals nobody hunts without a fire |
| family: the older rows | On a place that is lived in, and people have eaten before they give | The beginning has nothing |
| buttons: where it is needed before the ground | Nobody waits near by | "Nothing near" was not true |
| page: a tap on a name in the wide view | The name of a town | Places have none |
| page: names on the map keep apart | Exactly three names, was more than three | The same |
| big: closed | Everybody who was there before is there still | Children are born, so a number alone would hide somebody who is gone |
| whole | Looks for `Farmer` | The word changed |
| jobs: thirty people, 64 days | Nobody born. A trade is empty when nobody has done most of it on day 64, and for builders when that is so at any noon while a house is being built, or when nobody is one at the end | Nobody marks a house by themselves, so nothing is built after day 16, and builders come to have done more of something else. That was so in the beginning too (1.8 of them left on day 64, now 0.8), in 2 of 40 towns with none and now in 15. The limits are the old ones, and it fails when no builders are wanted |

No number of a limit was changed. The row of the jobs is the one whose way of counting is another.

### Speed of the two together

Measured with nothing else running, each version in a process of its own and in turn. "Before" is the game without a beginning from nothing, deer or families.

| Limit | Before | Joined | After the repairs |
| --- | --- | --- | --- |
| Half of the seconds near, 4 ms | 4.2 | 6.2 | 5.5, beside 5.0 before in the same nine turns |
| 95 in 100 of them, 15 ms | 20 | 21 | 21.7, beside 23.4 |
| Closed for 36 hours, 2,500 ms | 2065 | 2597 | 1802, beside 2222 |
| The longest of three closed days, 2,000 ms | 1426 | 1275 | 1140, beside 1477 |
| 500 in squads by day, 99 in 100 ticks, 4 ms | 3.3 | 4.4 | 3.4, beside 3.5 |
| 100 at their own work by day, 99 in 100 ticks, 4 ms | 3.7 | 4.4 | 4.0 (3.7 to 4.9), beside 3.6 |
| The longest tick in 240 seconds, 16 ms | 8.4 | 7.2 | 7.5, beside 8.4 |
| 6 in the morning, the longest tick | 8.4 | 18 | 13, beside 10 |

**Not put right:** the first two are over on this machine, before and after. The seconds near alone, in turn with the old code, the one in the middle of so many rounds:

| Rounds | Half, before | Half, now | 95 in 100, before | 95 in 100, now | All 240, before | All 240, now |
| --- | --- | --- | --- | --- | --- | --- |
| 9 | 5.0 | 5.5 | 23.4 | 21.7 | 2197 | 1965 |
| 9 | 5.0 | 6.0 | 22.6 | 22.6 | 2164 | 2006 |
| 11 | 4.9 | 5.8 | 23.5 | 21.9 | 2202 | 1965 |

So half of the seconds is a tenth to a fifth slower than before, 95 in 100 is not, and all of them together take a tenth less. One round and the next differ by as much as a half. The deer's own tick is a third of what is left and would be the next place to look.

**What was slow, and what was done.**

| What | Done |
| --- | --- |
| A fire that burns for good, `light.to` -1, was taken for one that went out long ago, so that somebody was sent to it again and again (`next` in `hands`) | It is asked whether it is below 0. Only made-up worlds have such a fire at work, and only their checksums are others now |
| The first time in a land, trees, berries and banks were put in order by comparing, thousands of them in one tick | `nearFirst` in `core.ts` counts by distance. Both banks in one pass, marked from the water |
| What is laid out in a land, and the wood near a town, looked over every cell | In rings from the middle, and only what is asked for |

33 worlds, near, far and closed, had the same checksum before and after the last two.

An ordinary tick with 500 people takes what it took before, about 0.15 ms. The deer add 0.015 ms to it, a third of it for looking whether somebody comes near.

### Small rules that were taken

| Rule | Why |
| --- | --- |
| The first two are no couple before they have met | They have not seen each other |
| A child brings sticks only with a builder, and while there are fewer than eight | Else sticks lie everywhere |
| A birth has weight 3 in the news | The account on coming back names it |
| Whoever is hungry with their arms full of raw meat and no fire lays it down | They starved with it |
| Food goes into a store before anything else that is carried | A full basket kept berries out |
| One raw and one cooked together are the price of a hunter | Both are meat to them |
| A few seeds in a pocket are no load | They kept people from hunting |

### Played for the first time, and read by somebody who did not write it

Three days and nights by somebody who had never seen the game, by touch, with time standing still between two presses: a roof, a fire, a log over the river, a deer cooked, a house with two beds. Nobody was found in that time.

| Found | Now |
| --- | --- |
| Who is played changed without a word | "Playing Lark now." |
| A mark is placed, and it is not said of what | "House: it can go here." |
| "More below" looks like a button and did nothing | It moves the page on |
| On the far end of a log, at night: sticks for a fire, with the shelter in sight | They are told of the roof on the other side when a log leads there. Beds are given out as before |
| Tree seeds on the ground took the first place | They come after everything that is of use |
| "Make has a basket too" read as if Make was a person | "Press Make for a basket." |
| In a town of 24 and more, somebody without a spear found nothing to hunt, and then whoever had one did not look either: 0 deer in six days | What is noted says whether they had a spear or a bow |
| What was being built went over to another town, and the new town saw it only after the world was opened again: another world in 2 of 12 valleys | Whose it is is asked every time |
| The result of a throw was never said while a weightier line stood | The last of what came meanwhile is said after it |
| "Tap a spot on the ground" was cut off by "There are deer here" after a moment, counted as read, and never came again. The page's row about it failed | A tip counts once it could be read |
| `big`, closed: somebody who is gone could be hidden by a birth | Everybody is asked for by their number |

Rows for them: river "late, with a log to the roof", work "one of thirty has a spear, and hunts" and "what is built goes over to another town". The two of `work` fail on the code before.

**Left as it is:** the buttons that take another place when something new is near (they are kept still for a moment, and time did not run while the player looked), the list behind Make that closes up when something is made once, the long carrying of wood for a house alone, one deer being one meal, and cooked meat on the ground that no store counts.

**A second time, somebody else, after these repairs:** three people found and led home, two deer, a house on the third day built by four, a log over the river, wolves held off with a fire basket, a couple on the morning of day 4. Not once was it unclear who is played or what is being placed. What they did not understand, and what is left as it is:

- One person with no bed sits up with the fire, and the night does not go by quickly for as long as they do. The line says who, and not why.
- Why the next dawn takes four meals for three people: some eat a second one.
- The food is short and the line still says "Go on building" until dusk.
- The map writes only some of the names, and there is no list of the people.
- Of a fire basket it is said that it takes three wood, and two are all that the arms hold: it takes what lies on the ground as well, and that is not said.
- "This button has just changed. Press it again." is taken for a rebuke.

### On the page

At 390 x 844, 500 people far off at night: 54 pictures a second. With the processor slowed four times `speed.mjs` holds neither before nor now: 500 far off 9.0 a second before and 7.6 now, 500 near 6.5 and 4.8, 100 at work 11.4 and 7.7. Those were three runs before and eight now, not in turn.

In two whole runs of `page` one row each stopped with "Attempted to use detached Frame", another one each time. The browser loses the page there. The one of the second run passes by itself, and the one of the first had a fault of its own beside it: the tip above.

### The played valleys

`tribe.mjs` by touch, valleys 1 to 30: 27 in one go. In 1 and 21 the result of a throw was not said, which is repaired on the page. In 27 the berries for a gift were eaten on the way by whoever carried them, and the script now picks more, as a player would. In valley 1 a tree among many things that lie about had no button, since only six are shown: the script goes on to the next tree. All three then passed. The meat after 0.2 days, somebody home after 1.1, a first house after 2.2, a first child after 5. By keys 6 of 6.

`whole.mjs` by touch: 29 of 30 in one go. In valley 14 one of two wood came over the log; played again it passed, and why is not known. By keys 6 of 6.

### Open

- A first house by two beginners is rough and has two beds. One house gives no child until it is made sound or a second stands.
- One basket that also holds sticks, stones and wood often has room for four berries only: in 5 of 12 valleys tried without a second basket there was no first child.
- Berries or fish that were meant for somebody may be eaten on the first day by whoever has not eaten.
- Nobody lights a fire by day only to cook.
- The line about a throw can wait behind one that warns.
- "Forty in the dark", past the ten valleys of the row: in valley 42 one of them walks 21 ticks without a light.

## Build mode

### The three small things first

**The night with somebody sitting up.** The page let the night go by quickly only when everybody's first step was sleep, and whoever keeps the fire waits and feeds it. Whoever has the place at the fire (`night/watch-…`) counts as asleep there now, and the line about who is still up does not name them. It is only the page's clock: no rule changed. Row: page "somebody sits up with the fire, and the night goes by"; on the page before, it stops at "is still up".

**The meals.** The line at the top says how many there are and no more: "The camp: 8 meals". It turns red when it did. What goes at dawn is on the card of the camp or town: "At dawn 3 people eat 4 meals. Wren eats two, after hard work." Of more than three who eat a second one, the rest are counted. Row: page "at the start there is a camp and no town", which now also reads the card with a second meal to come.

Old rows that were changed, each only in the words it looks for:

| Row | Before | Now | It still catches |
| --- | --- | --- | --- |
| page: nothing is cut off, and Esc goes one step back | "meals, next dawn takes" and a number | a name, a number and "meals", and nothing after it | a line at the top without its number |
| page: at the start there is a camp and no town | "0 meals, ", "2 meals, ", "3 meals" | the whole line, "Wren: 0 meals", "2 meals" at its end, "The camp: 3 meals" | the wrong count before they have met, in the hands, and in two baskets |

**Over the log.** A tap on the other bank with full arms stopped before the shallows when they were nearer than the log. It asks for the dry way now, the one people take by themselves, and goes by both ends of the log. A tap on somebody over there does the same; there the places to go by were dropped before, also those round the boar. With free arms the shorter way is still taken, and with a cart nothing changed. Row: river "a tap over the log with full arms".

**Valley 14 again, and what the river took.** Played by touch four times with the three things in it: three went through, and in the fourth one of two wood came over. The kept world says why. The load was picked up at 50,46, and from there the way to the far end of the log is shorter through the shallows, by 44,44. Half of the pale water counts as the bank somebody stands on, and a tap on that half led in without a word, and the river took a wood. It was so in 60 of 60 valleys. With full arms they now stop at the edge and it is said why, or go over the log. Row: river "a tap on the pale water with full arms". Of 3,577 taps from dry ground to dry ground on the same bank near the shallows, none is stopped by it. The script goes first to the end of the log on its own bank, and not to the far one.

Played six times more: five went through, and nothing was lost in the river. In one of them both wood lay on the ground by the house, at 41,48, before the log was reached, with the river high. No button had been meant. Why is not known: a button that comes up under the finger as it goes down is a guess, and what was sent by then was not kept. The script now writes down whatever a touch on the way does, for the next time.

Holding a direction still leads into the shallows with full arms, as before: only taps are stopped.
### The plan, and what builds it

Kinds `homes/road` and `homes/fence` are new, and a mark (`homes/site`) may have cells. Version of `homes`: 3. The rules are in `parts/homes.md`; here is what was tried and what was decided where nothing was written.

- **A mark that is put first stands alone.** While it can be gone on with, nothing behind it is begun, even when there are places left for three. The first try let the others go on beside it, and then "first" said nothing in a small camp.
- **Taken down is a mark of its own**, with the name of the thing in `n.down`. The thing stays what it was until the last piece is out, so nothing else had to learn a half way.
- **Stones lie over the earth as a second road.** Both stand; the faster counts.
- **A road and a fence may cross and not run along each other.** Where they cross there is a gate.
- **A line makes a detour of 16 cells at most.** Without a limit a finger behind a wood drew a road round the whole wood.
- **A fence goes round trees.** In every fourth valley the woods leave no closed way round a camp; the long rows fell a few trees first, as somebody would.
- **A closed ground of fewer than 6 cells** does not count as closed: that is two posts and a stone.
- **When a stretch of fence shuts, whoever stands on it steps off.** Before, one person in 12 valleys stood in a post.
- **On ground the boar minds** nothing drawn fits. A house marked there from the Make page is as before, and is passed over in the order.
- **Full arms go over the log** to a mark on the other bank also where the shallows are shorter: before, the mark was listed, nobody brought anything, and it held a place in the order for good.
- **At a bend of the river** the place beside a mark could be the other bank by the way banks are told apart: nobody took the work. They stand at the mark itself then.
- **A road is for feet and carts.** Animals are no faster on it.
- **By hand** only a shelter, a sign, a barrel, a basket and a fire are taken away, as before. The rest is marked in the plan.

Forty marks, `marks.check.mjs far 1-100` and `watched 1-10`: in 100 valleys 23 to 41 marks (what finds room), all of it stands after 2 days in the middle and 3 at most, no load is lost, nobody goes without a meal who has one without the plan, and every day there is a way from inside and outside to the store. Watched in 10 valleys: 25 to 34 marks, the same days.

### Read by somebody who did not write it

One reader went through the rules with nothing but their text and wrote a small script for each doubt. Eleven faults were shown that way. All are repaired, and each that is about a rule has a row in `marks.check.mjs` that fails on the state before:

| What was wrong | Now |
| --- | --- |
| A half-built mark that was to come down was built on meanwhile, and a new store stood in the end | whatever comes down is worked at from one side only |
| A marked house could not be moved by a cell: its own walls, erased in the same plan, were in the way, and the house was lost | what a plan erases is open ground for the rest of it |
| A fence that ends at the shallows had no gate: people could wade out, and at high water not even that | shallows are no way out of a fence; a log or a bridge over them is |
| The gate was the nearest cell for feet, often in a wood, and carts were shut in | of the cells for a gate the nearest that lets a cart through to the most ground |
| A small ring, 3 by 3, was said to have a gap | with a fence on all sides it is closed, however small |
| Wood in the store that is kept for the fire counted as wood for a mark, and one that was put first held up all others | four wood stay out of the count |
| Fire, lamp post and well could be put on a road or in a gate | none of them can |
| Taking away a road with stones on it left the stones | earth and stones are one road |
| The only wood over the river was carried through the shallows | nobody wades with it |
| Somebody on the way to a later mark began it after another was put first | they stop and look again |
| "Take away" for a piece in the hand of whoever plays by keys did nothing | it is let go |

Two more that were only suspected are repaired too: a road through trees is passed over while nobody can come by an axe, and a piece that was being pulled over bad ground when the page is hidden goes back to where it was.

### Played by somebody who did not make it

One player who had seen nothing before played four valleys by touch, one of them from the empty start, by day and by night, and looked at two smaller screens and one with a mouse. What came of it:

| What they met | Now |
| --- | --- |
| Two fingers that part slowly did not bring the plan nearer: every small move broke off the step that had begun | the step is finished; the row of the page parts the fingers in 32 small moves |
| Red pieces were gone after "Done" without a word | while anything is red it says "Red will not be built" |
| A ring drawn some cells too far was cut back to a stub | it stays closed; back along its end it opens again |
| A piece brought back to the row was dropped just above it | over the row it is let go |
| The right arrow stuck out of the card on a small screen | narrower buttons |
| Green pieces were lost among green trees; what was marked before was four twigs | a pale line round each; marks are shown as they will look, as long as the plan is open; a gate is yellow underneath |
| "0 there" and "Only work" were not understood | "0 at camp", "Costs nothing"; a road of stones is called one |
| A road half done was said to stand, and could not be put first | "half built", with "First" |
| Beside something half built that comes down stood "Take down" and "Build" | only the one that is so |

Eight pictures of it are in `pictures/build-mode/`. While they were taken one more thing came to light: a piece that came up from the row drew the view along with it and landed a row too low; `plan.check.mjs` looks for that now.

Left as it was, and open: there is no way back after "Take away" for something that is only drawn; a mark cannot be pulled to another place, it is taken away and drawn again; the pen stays in the hand after a road, so that the next one can be drawn; a fence goes round trees by up to 16 cells and may look crooked; a red house says "Trees in the way" and does not show which; what waits, and for what, is not said on the plan.

### Read a second time, after the repairs

Another reader tried what had been repaired on up to 160 valleys, with random plans too. Nobody was shut in, near and far and saved and opened again gave the same world, and nothing was lost. Nine faults more came out; each has its row now, and the rows fail on the state before:

| What was wrong | Now |
| --- | --- |
| Stones that were only marked, taken away, brought the dirt road down with them | they are erased, the earth stays |
| Stones along two dirt roads came up only in part, and "First" reached only the earth | along each other they are one road; where two only cross they stay two |
| A stretch right above the ground of the boar was never begun, and held up the rest | whoever builds stands on the stretch itself |
| A fence closed by a house that is erased, or by a fence that comes down, was shown closed | it has a gap; a line of the same sort over what comes down is red |
| No second fence could begin where a closed one did, and the arrows did not open it | both work |
| A plan that puts first what does not exist stopped people on their way | it does nothing |
| The axe in the hand of whoever is played counted for a road through trees | only that of somebody who works by themselves, or in a store |

### Pictures a second while the plan is drawn

With forty pieces on the plan and twelve people at 390 x 844, the processor slowed four times, a fence under the finger came to 33 pictures a second. What is seen is now made anew once for each picture and not each time the finger is heard of; where the gates are and what is closed is asked every eighth picture and as soon as the finger rests; a road or a fence in the hand shows its cells and gets its look when it is let go. Middle of six counts: a piece 54, a road 55, a fence 52. The same view with the game going on: 54 with the same finger on it, 59 with none.

### Plays that stumble now and then

A play in the browser is not the same twice, and three valleys of the long ones stumbled once or more while four or more ran at a time; each of them also went through.

| Play | Where | Before the plan | With it |
| --- | --- | --- | --- |
| tribe, touch, 16 | no button for berries where the bushes of the boar take the places | 3 of 20 | 3 of 17 |
| whole, touch, 23 | on the wrong side of the big tree, or no way to the log | 3 of 16 | 4 of 13 |
| whole, touch, 10 | nobody asked for the name of the town | 0 of 5 | 1 of 6 |

What is offered on 7204 cells around the boar is the same before and after. Why the name was not asked for once is not known.

### Rows that were changed for the plan

| Row | Before | Now | It still catches |
| --- | --- | --- | --- |
| buttons: what can be made is made; on a spot that was picked | every kind in the table has a button | those of the plan (campfire, road, stones, fence) have none, and it is a fault if one is offered | a kind of the Make page without its button |
| together: a house over the river is not the town's | timber goes over a trunk only where that is shorter than wading | it goes over the trunk wherever a dry way leads, and never through the shallows | wood that wades, and a trunk nobody uses |
| tidy: files of a part | `art.ts` | `art.ts` and `art-*.ts` | a picture that is on no sheet |

## Skills, professions, personalities

Versions of `jobs`, `traits` and `lead`: 3. The rules are in `parts/jobs.md`, `parts/traits.md` and `parts/lead.md`; here is what was decided where nothing was written.

### The small rules

- **Whoever finishes a shared piece of work gets its worth.** A tree that two have cut at counts once, for the one who fells it, and not for each of them. Work without a `worth` counts by the ticks, for everybody at it, as before.
- **Every throw counts, hit or miss.** The practice is in the throwing. Whoever misses often learns as fast as whoever hits.
- **Squads directly behind count as people along.** Whoever leads other leaders learns by it even with nobody in their own squad. The squads behind those count for the ones they walk behind.
- **A group's way is looked at every hour.** It is far once whoever leads is more than 17 cells from home, and it is brought home when all who were along are within 17 cells of home in that land, up and alive. One who is down or dead ends it, and the way counts for nothing. Once a day at most.
- **The work for now stays until the player sets something.** It is not dealt out anew each morning: people would learn a little of everything. Somebody at level 5 in a trade is given that trade; the others get what the town is most short of.
- **`SPEED` is multiplied before rounding.** So half the speed is half the points over a day and not half of a number that was rounded already, and with 100 nothing changes.
- **Mending a rough house takes a builder by profession.** Level 5 alone does not do it, as it does not make a sound house either.
- **Nobody small has a profession.** A child in an older save who was good at something keeps level 5 in it, and is set to nothing. That they could have one is not told before they are grown.
- **What is lost below level 6 is said too.** Whoever is at level 5 and on the way to 6 reads that some of it is lost, as no level drops.
- **The reason why somebody is not at their work is looked up when the card is open and never kept.** It cannot be out of date, and it takes no room in the save.

### What playing and reading brought to light

Two players who had never seen it went four ways through it by touch: a profession for whoever is played, somebody who reaches level 5 in the night, a hunter at 8 who becomes a builder, and a leader who takes six along. Both got through all four and could say what a change costs and who may lead. What the first did not understand was changed before the second played: how a skill is learned and what level 5 means are said over the choice, *No profession* says where it ends, *How to* has a piece about it. Left as it is: a change is made at the first press, since its price stands on the button; the line in the morning is there for some seconds and then behind the day; whoever sleeps in a house or in a heap is hard to tap.

A reader of the code found that somebody on their way through the night was called off it at 15 and at 19, that a squad could stand all night where the river had come up, that a throw at a deer that was gone taught as much as any, that a group counted as whole an hour after somebody fell, and that a child in an older save became a farmer. Each has a row now.

Eight pictures are in `pictures/skills/`. `node scripts/game/skills-by-hand.mjs touch 10` and `keys 3` play the four ways.

### Rows that changed

| Row | Before | Now | It still catches |
| --- | --- | --- | --- |
| `jobs`, one job all day, alone | Good after at most 5 days, master after 50 to 70 | Level 5 after at most 5 days, 10 after 35 to 45 | Points that come too fast or too slowly |
| `jobs`, fading, now switching | What is not done fades slowly | The old skill is at 48 at once and nothing else changes; a day of other work takes nothing | A switch without its price, and anything lost without a switch |
| `jobs`, what only a master makes, now what takes a profession | All of it from a master | Bow and boat at 5 with the profession, not without it and not at 4; net, long house and well at 10, not at 9; no draught | A thing made by somebody who cannot |
| `jobs`, rough and sound | Whoever had practice | Builders by profession | A good house without a builder |
| `jobs`, thirty people, 64 days | One row, everybody by themselves | Two rows: professions set by the player, and nobody ever set. Food, wood and water at every noon are asked in both. How many hunt in a week is an average over the weeks in the first, as before, and the lowest week of all in the second | A kind of work left undone, one job for more than 60 in 100, hunger, a good house where nobody is set, more than 1 rough house in 10 where they are |
| `jobs`, asked to take something up, and nonsense | The four jobs | Also a profession without level 5 in it, a leader who is not charismatic, somebody of another town | Any of these going through |
| `work`, through the shallows with one load at most | Seeds counted as a load of their own beside water | Seeds are left out, as in `sweeps`: they are in a pocket, and the river takes none | Two loads of anything the river takes |
| `wolves`, what a hunt costs | Somebody good at it takes one off | Level 4 takes nothing off, 5 takes one, 10 takes two | A price that does not follow the level |
| `hands`, the words | No number typed into a line | None but the levels 5 and 10 | Any other number, a day, and somebody called the wrong thing |
| `traits`, by hand, by work, a day and what the morning makes of it, kept, the page | Levels 2 and 3 | Levels 5 and 10, on the same days | Points, days or food that change |
| `traits`, the ten levels, one by one | New | All ten thresholds, the pace, those beside, the ticks after dusk, a line at 5 and 10 only | Any one wrong number of a level |
| `traits`, the adventurous after dark | New | On to the end from level 5, not at 4, and a squad with them; no bed at 15 and the fire at 19; worn after a night; no longer work | Being taken off the way, or working on late |
| `traits`, a group brought home, and somebody found | New | 3 points, at most 3 a day | Counting twice |
| `lead`, how many come | By reputation, few levels | 41 kinds of people at the ten levels, one more asked each time | One too many |
| `lead`, nobody leads who was not set to | Reputation 3, and a yes | The old entries do nothing | Leading without being set |
| `lead`, whom a town sends | New | The highest level, then the lowest number | Another order |
| `lead`, an hour of leading, and a group brought home | New | Hours on the way or at work; 2,400 ticks once a day beyond 17 cells; none if somebody fell | Standing, or a second time, counted |
| `lead`, made to stand by a fence, at dusk | New | On an open way, left 130, 40 and 10 ticks before 18, they go on; on a shut one they are sent in | A squad that stands all night, or is sent in on its way |
| `lead`, orders with 5 and 59 along, copies, nonsense, four with forty | Leaders by a yes | Leaders at level 7 and 10 | The same |
| `lead`, nobody who is gone is kept | All at once | Beds after a tick, squads within an hour: the list is cleared every hour | The dead kept in a list |
| `homes`, `night`, `boar`, `river` | 60 or 300 points | The profession too; 480 points in `river` | The same |
| `buttons`, what can be made, and on a spot | One person with both trades | Made once with each trade | A thing nobody can make |
| `deer`, how good they are | Three levels, 10 and 8 in 100 apart | 1, 5 and 10, 10 and 6 apart, since a bow gains 8 in the table from 5 to 10, and each within 4 of its number there | Wrong hits |
| `deer`, a throw; how much meat; from how far they hear | Points at once; the rest new | 2,400 ticks that day; 2, 3 and 4, and two without the profession; just within and just beyond at all ten levels | A throw that teaches nothing, meat by the level alone, one wrong distance |
| `family`, whoever is found | 48 to 150 points | Exactly 48, no profession, and never a leader | Other points |
| `family`, a child learns | Under 288 points | 48 at most | Going past 5 with no profession |
| `wave-2`, `words`, `tidy`, `hand`, `whole` | The question who leads, two levels, the draught | None of these; ten levels and each profession | The same |
| `page`, the numbers belong to the list that is open | 1 alone | J and 1 to 6; 5 and 7 do nothing on somebody hardy | A wrong or covered button |
| `jobs`, by touch and by keys | A trade and a master | The new card, with one choice more | A button that does not do what it says |

### How fast it is with them

Before and after, in turn on the same machine, the middle of three runs, 5,000 people in 50 towns:

| | Before | After | Limit |
| --- | --- | --- | --- |
| A second near, half and 95 in 100 | 5.8 and 24 ms | 5.4 and 24 ms | 4 and 15 |
| A night closed, 36 hours | 2,012 ms | 2,131 ms | 2,500 |
| 500 in one spot by day, 99 in 100 (nine runs) | 3.5 ms | 3.5 ms | 4 |
| A crowd of 100 by day, 99 in 100 (nine runs) | 3.8 ms | 3.7 ms | 4 |
| Pictures a second with 500 at night, 390 x 844 | 45.5 | 46.6 | 30 |

- The two crowds by day lie so near their limit that one run in three or four is over it, before and after. Three runs once gave 4.0 before and 4.5 after for the 500, and 4.1 and 4.6 for the 100, so those rows were measured nine times.
- **The hours beside somebody better were one list for all lands.** It was copied for every land at every hour, and a closed night took 2,578 ms. They are kept by land now.
- With the processor slowed four times no crowd by night reaches 30 pictures a second, before (5 to 8) or after (6 to 9).

### Open

- Among thirty people set by the player, 9 of 29 come to level 5 within 24 days when the town is reckoned from far, and 15 of 29 near by. Whoever does what is needed changes trades and learns each more slowly.
- In a town of thirty with everybody set, 4.8 hunt in a week on the average, and in the lowest week 2.
- When a leader dies and the next in line has no practice, only as many as that level allows come along the next morning. It follows from the rules, and no line says why.

## Iron, the forge and the blacksmith

`hands`, `homes` and `jobs` are at version 4, `work` at 3, and `iron` is new at 1. The rules are in `parts/iron.md`; here is what was decided where nothing was written, and which older rows had to change.

### The small rules

- A forge has room for 12 wood, but takes no more than 5 iron and 8 wood. With 6 iron in it no wood would go in, and nothing could be made.
- Whoever makes a tool of a kind they have keeps the better of the two on the belt. The other lies in the forge, and anybody can take it out.
- A number for tools that the player has set means tools of any kind until a blacksmith has a forge, and only those of iron from then on.
- A blacksmith at level 5 or more who has no forge makes no more tools of stone.
- When two start at one forge in the same moment, whoever is played stays, else the first of them.
- In build mode the forge is the ninth kind, on the key 9.
- A town counts only on a forge that stands on the bank of one of its stores, since nobody goes over the river for it by themselves. Whoever is played can work at any.
- Of two forges the blacksmith takes the one that has the most of what the next tool costs, then the nearest.
- A tool goes into a store as long as it fits there now. What others are on the way with is not counted, or a blacksmith would stand about beside a store that is nearly full.
- No rock lies within 2 cells of the three spots for lights by the wolves' den, or of where somebody who can be found camps on other days. Two of 200 valleys had one at such a spot, one of 200 at such a camp.
- A cart that was left where a rock comes back counts as something that stands there: the rock comes back on the nearest free cell.
- Taking something down goes quicker with a hammer too, and wears none.
- Beside a better blacksmith somebody learns twice as fast, as in every other skill; the most that counts of one day is taken before that.
- The best way over long distances was not changed for iron: with a cart people go only where a way for wheels leads and a cart stands free.
- By the keys, K steps into what a town keeps, and Tab now goes on from there to the numbers for tools. Before, it went round and round in the first list.

### Rows that changed

| Where | Was | Is | It still catches |
| --- | --- | --- | --- |
| `page`, the numbers belong to the list that is open | Five professions, none with 6; 5 and 7 do nothing on somebody hardy | Six and none with 7; 5 and 8 do nothing | A wrong or covered button |
| `words`, the list of jobs | Five | The sixth at its end, and its lines at each level | A line without its word |
| `buttons`, what can be made is made, and on a spot that was picked | Axe and spear | The pickaxe and the hammer too; the forge is one of the kinds of the Make page | A thing that is offered and never made |
| `hands`, sizes | One iron takes as much as one wood | Twice as much: 1 in the hands, 2 in a sack, 4 in a backpack, 12 in a cart, 40 in a store | A wrong size |
| `hands`, every offer, sent as the button sends it | The outcomes there were | Those of the pickaxe and the hammer besides | An offer that does something else |
| `work`, two towns that each have what the other lacks | Stone and iron | Stone and peat, since iron can be had by hand now; every fire there needs no feeding, or one of the towns would burn some of its peat each night and send for it. All numbers and limits as before; on the code from before iron the row passes with peat as well | An empty walk, a load that is lost, somebody hungry |
| `work`, one axe in the making at a time | Axe and spear | The pickaxe too; what a blacksmith makes for the store is not counted | Everybody making tools |
| `jobs`, rows over all jobs | Five | Six; the rows over the four trades are at four | As before |
| `jobs`, asked to take something up, and nonsense | Four trades and a leader | Also a blacksmith without level 5, for somebody who is something else | A profession that nobody learned |
| `jobs`, what takes a profession | Hunter, builder | Also the forge: at 5 with the profession, not without it, not at 4 | Iron worked by just anybody |

New rows are in `iron.check.mjs` and `smith.check.mjs`, in `hands` (how the new tools wear; every grade into a store and out) and in `jobs` (thirty people with a blacksmith, 64 days).

### Played

`node scripts/game/iron-by-hand.mjs touch 10` plays it by touch at 390 x 844 from saved worlds laid open, `keys 3` by the keys, and `touch 1 <folder> 1 e` plays all of it from an empty start.

- By touch 10 of 10 valleys, by keys 3 of 3: the first pickaxe and the first iron; somebody becomes a blacksmith; the forge is marked, filled and worked at, and the axe cuts a tree; the numbers are set and somebody takes the better tool. All of it from an empty start in valley 1: the axe on day 6, after 265 presses.
- Two people who had never seen the game got through all four. After what they said the forge has its own title and says what each tool takes, a blacksmith always sees "Make iron axe" with what is lacking, the forge is worked at from where it is filled, the card says why a number is not reached, a forge that is worked at gives light at night, and an iron axe that somebody has made is news.
- Left as it is: an iron tool takes 2,400 ticks to make, and the numbers for tools stand low on the town's card.
- Eight pictures of it are in `pictures/iron/`.

### Speed

Every tick with a new road or house sorted the trees by the walk to them and looked the walk up at every comparison, and whether a way goes through the shallows was asked cell by cell. Both look a walk up once now. In 8 valleys, two towns each, 12 days, the world is the same to the byte.

`big`, three runs each in turn on one machine, the middle one, in ms:

| Scene | Before | With iron | Limit |
| --- | --- | --- | --- |
| The world of 5,000, a second, half | 7.3 | 6.9 | 4 |
| The same, 95 in 100 | 26 | 28 | 15 |
| Closed for 36 hours | 2,598 | 2,418 | 2,500 |
| 500 in squads by day, 99 in 100 | 4.5 | 5.0 | 4 |
| A crowd of 100 at work by day, 99 in 100 | 5.1 | 5.7 | 4 |
| The same in deep night | 3.9 | 3.8 | 4 |
| 100 in a town with forty marks, 99 in 100 | 4.1 | 4.8 | 4 |

- The town with forty marks is the one that got slower by more than a tenth. At a quiet hour it was 3.5 before and 4.0 with iron, so it went over its limit; after the change above 3.75 and 3.9, and 4.1 and 4.8 in the table. Without the rocks the same code takes 3.2 against 3.3: it is what three more things in the way do to that town, and with the rocks on other cells it is 3.9 to 4.1.
- During the runs in the table a browser left over from an earlier check took a fifth of one processor, from both alike. With it closed, eight runs each of forty marks: 3.65 before, 4.0 with iron, from 3.3 to 4.6.
- `speed`, crowds at night on a phone's screen: 36 to 44 frames a second before and 36 to 42 now with 500 people, 52 and 50 with 100. With the processor slowed four times no scene holds, before or now.

### Open

- `work`, a house and no store, three people for a week, valley 12: sticks laid by for one evening lie for 38 hours, and the limit is 28. Three rocks take three numbers, so whoever comes later has another number and another day. The fault is older: over 60 valleys 54 pass on the code from before and 55 on this one, and the longest is 137 hours there and 39 here. Looking for laid sticks from twice as far away did not help and was taken out again.

## Trade: gold, dry country, moving, and no hauling by themselves

`trade` is new at 1, `hands` and `homes` are at 5, `work`, `lead` and `life` at 4 and `night` at 3. The rules are in `parts/trade.md`, `parts/homes.md` 6a and `parts/work.md` 7.

- **Dry country at the edge.** What is past the edge of the land counts as if something grew there. Without that its middle lies nearer than 8 cells to the edge in 4 of 60 valleys, with it in none.
- **One town as before.** Over 20 valleys and twelve days with the same log the people, goods, things and news have the same sum as in the version before in 17; in the other three somebody works on dry ground, where work is slower. With the dry ground taken away these are the same too.
- **Where it lies, 100 valleys:** 28 cells from home in the middle, 26 to 43; from its middle to the nearest berries a walk of 8 cells, 10 at most; a sign fits on 136 of its cells at least. No small rock had to lie nearer than 18.
- **Dry country over the boar's thicket** in three of 200 valleys: two bushes bore nothing and a fence took 66 ticks too long. It now lies 16 cells from the thicket where there is room.
- **Ten who move at once** all planned to take the same two fish, and most left with nothing. Each now leaves out what the others on their way are about to take.
- Rows in `work.check.mjs` about hauling between two towns run without the part `trade`, since nobody does so with it. New there: two towns without a road, twelve days, and a haul from a saved game that is carried to its end.

### The trip

- **Somebody told to go went on with a job of four hours** and missed the morning. Whoever has nothing in their arms now puts their own work aside; whoever carries something brings it home first. Nobody is called from their bed: another one of the three goes.
- **A night in the other town** did not work with `stay` alone: they walked home to their own bed and back. On a trip only beds within 20 cells of where the cart stands count (`isGuest`).
- **Whoever was played and let go of a cart on a trip** still had it in their hands, and nobody could fetch it. They let go of it, and it is fetched the next morning.
- **A line of weight 1** is never seen while somebody plays, so the line of a trade has weight 2.
- **Tab did not get round to everybody.** The card of somebody at the edge moves the view, and only those in the moved view were chosen from: it went to and fro between two people, 14 presses long. Those in the picture as it is without the card count too, and whoever is chosen is brought into it. In the wide view it began again at the first mark whenever the one chosen had walked on; now it goes on from where they stood. The row "Tab gets round to everybody, and to every place" fails without either.
- **230 trips broken off at random** in 24 valleys, 88 on the way there, 49 on the way home, 75 in the night they spend away and 18 before the load, in twelve ways, with 147 iron axes bought and each followed by itself: every sum held at every hour, and every trip was over by the third morning.
- **Fishers who come last in their town** hardly fished in a land lived by the hour: 307 trips near and 123 far in 24 valleys and twenty days. With those first whose profession brings in what is taxed: 307 and 331. With no tax set nothing is another. But a town that taxed axes had its blacksmith first, who then cooked every hour and forged nothing: no trade for up to 33 days in four of 24 valleys. Now only those who bring in food, or what comes with it, come first: 307 and 357, and in those four valleys no gap over 4 days.
- **Near against far now,** two towns, twenty days, 24 valleys, trips: 348 and 333 with the fishers first in their town, 4 in 100 apart, and 307 and 357 with them last, 14 apart. The row with them last, over twelve valleys, has 154 and 186, 17 apart, and may have 20: little is left there. **Far for 64 days,** 24 valleys: a gap of more than ten days between two trades in valleys 2 and 21 with the fishers first, and in 2, 17 and 21 with them last. In 17, 21.9 days, the other town had 26 to 31 of the 30 fish it wanted all that time. 2 was looked into earlier and was the same; in 21 it had 25 to 30, and with them last 29 nearly all the time. With three towns, twelve valleys, two gaps of eleven days: in 1 the other town went from 22 to 32 fish of its own, in 7 it wanted twelve and the pile grew by one a day. Near, the first six valleys of every scene are the same to the byte as before the two mends of who goes first and of where a road counts.
- **Two joined towns came apart without a word** when the first real store took the place of the basket as the middle of its town: the road ended by the basket, more than 6 cells from there. A road counts now when it comes near the middle or any store or basket.
- **A night away lasted for good** when whoever slept in the other town was played, hurt or put in a group, or their cart was emptied: only the morning of the trip sent them home, and the trip was over. Now whoever begins to be played breaks it off, and at each hour a guest without a trip is sent home, so games written down like that mend themselves.
- **The pile lay on a gold rock** beside a store in dry country, and covered it for good.
- **Every load of a town that did not trade** wrote down the whole of what is known of everybody who carries something: 1,244 millionths of a second with 1,000 people of others about. Now one entry is written, and it takes 5.
- **Two cities sent for the same goods in the same hour,** and one of them was called off at the load: 56 times in 64 days with three towns. The second one now sees the first.
- **A cart took what another had set out for,** and the other came for nothing. What somebody set out for earlier is left to them.
- **Carts sent for nothing** while the other pile had no room for gold: what was asked before they went was not all that the deal asks. Both are one function now.
- **The 5,000 with every two towns of a land trading.** What was done too often, found by sampling: which towns are joined was worked out anew whenever an animal took a step; everybody who thought of gold went over all people of the land; and all trips were listed again for each thing on offer. By sampling, three worlds in turn, the world in which all trade takes 9 to 13 hundredths longer than the one without, and trade with all it calls is 9 of its 100. The scene said 113 of 110 then. After that a load that is neither to be taxed nor remembered is done with one look, where gold lies is worked out when a land is measured, and what is left of a tax makes nothing be worked out anew: now 108 of 110, and 107 in a later run, with 103 when nothing is set.
- **What a building gives back** was taxed for a while after that, as wood that somebody had just brought, and every row passed. There is one for it now: it takes down a barrel, a house and a store, and fails on the code from then.
- **Two people who had never seen it** set up a first trade by touch: the first in about 120 touches, the second in 89, both on day 3. Between them the line above a trade came to say what is so (no room, enough, waiting), joined towns were told of, a road said how much of it was missing, and the page of a trade showed what each town sells and wants. The second saw 0 gold on the card of a town that had 80 in its store: it lay there until the end of the hour. The number counts it now.
- **The last times,** the old rules and these in turn, three runs each: the 5,000 all trading 109 of 110 in each; the 5,000 without trade half 6.1 and 6.2 ms, 95 in 100 21 and 24 ms, and in ten runs more 5.3 and 5.3, 21 and 21; everybody far, the worst second, 34 and 26 ms, but 77 once; 36 hours closed 2189 and 2265 ms; 500 in squads by day, ten runs, 99 in 100 3.9 and 3.7 ms. Drawing 500 in squads at night takes some 17 ms before and after, and the row on crowds at 390 x 844 held in 4 of 8 runs before and in 5 of 8 after.
- **A tax of 9 of 10 on fish** left less than two days of meals at some noon in 6 of 24 valleys far off and 7 of 12 near with two stores, 0.8 days at the least, though nothing to eat was ever taken for the city below two days: the stores were full of other things. With three stores there were always more than three days. Nobody was hungry.
- **Taking an axe out of a basket with five kinds of goods** has no button, not even behind More: `shown` in `order.ts` leaves out most of what comes after the sixth. It was so before trade, and it is the likely reason why `tribe.mjs` fails now and then in valley 5, with these rules and with the old ones. Not mended here.
- Far from anybody who looks a person decides by the time their hour began. A trip that near would wait for the morning may end there an hour after dark.

| Old row | Was | Is | Still catches |
| --- | --- | --- | --- |
| `hands`, the words | No number in a line but a level | Two lines more, each by its key and word for word: the tax (so many of 10) and one step missing | Any other number, also in these two, and `of 10` in any other line |
| `buttons`, what can be made, and on a spot | A spot away from stores, stones and trees | Also away from gold rocks, where breaking gold is offered as well | As before |
| `wolves`, what they take | Berries and raw meat are counted each | All there is to eat together, since what people cook or eat first is not about wolves | Anything gone that no wolf took |
| `wolves`, great trees, felled by themselves | With all parts | In a world without `trade`. A great tree was chosen in 4 hours of 20 valleys; with nobody hauling between the two towns the moments fall otherwise and it is chosen in none | Whoever goes without an axe, and nobody going at all |
| `work`, hauling between two towns: six rows | With all parts | In a world without `trade` | As before; two rows more say that with it nobody hauls |
| `trade`, the books | As many iron tools as there were | Each tool by what it is, how good and how often it can still be used | One that is lost, doubled or changed |
| `trade`, what others are on the way with | A trip of a cart that is not there | One of a cart that is | As before |
| The page of a trade | "1 to city" on the button | The whole sentence, "1 of 10 to the city, 9 for the town" | A button that does not say what it does |
| `trade`, one town as before | The slice is empty | Empty but for `low` | Anything else in it, and any change outside it |
| `trade`, who goes and when | 11 peat, all that is wanted, stays | It goes, being worth 22 gold; four stay | Loads worth less than 24 that are not all of it, or less than 10 |
| `trade`, who goes and when | "Waiting for a full load" with nothing in the pile and something to buy | "Nothing is for sale" | Any other line |
| `trade`, the city's pile | Gold nobody goes for by themselves | The same, with the number set to 0 | Whoever takes or puts in anything |

## How many a place feeds

Ten valleys, 20 days, lived by the hour, on the rules before there was trade: how berries, fish, game and trees come back is the same since. One wooden store for ten people, a bed for each, stone tools in proportion, three berries a head to begin with, no professions. Meals are what was brought home; the hours are whole errands for food, walks and all.

| People in one town | Meals for an hour of gathering, middle (least to most) | Days with somebody hungry |
| --- | --- | --- |
| 12 | 0.367 (0.357 to 0.373) | 0 of 200 |
| 30 | 0.357 (0.350 to 0.361) | 0 of 200 |
| 60 | 0.355 (0.352 to 0.361) | 0 of 200 |
| 90 | 0.354 (0.351 to 0.357) | 0 of 200 |

- **60 people in two towns of 30:** 0.354 against 0.355 for one of 60, and nobody hungry in either. In single valleys the two towns had 0.98 to 1.02 of what the one had. Lived near, in two valleys, 0.351 against 0.348.
- **What it says:** a big town does nearly as well as a small one. It gets 3 in 100 less for an hour, and two towns are no better than one. The walks do get longer, but they are only 8 to 11 of 100 hours.
- **What it doesn't say:** how many a place could feed at most. People stop gathering at about twice the number for food, and the bushes never ran out. There were no children, no building and no wolves, and beds and fires for all.
- **Open:** a second town isn't worth it for its food alone. Nothing was changed for that.

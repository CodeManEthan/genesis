# What was tried, and what failed

The rules in [the foundation](foundation.md) were written as a small program with rough stand-ins for seven parts (life, hands, river, night, homes, work, wolves) and run on real valleys. Simulated players had hands: they walked with the same 16 headings and pressed the same acts. Everything here is **measured** on that program, not on the game and not on people.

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

**5,000 people in 50 towns.** At first a second of play had moments of 145 ms and a night away took 2.5 seconds, because paths were worked out over the whole land each time. Now they are worked out only as far as asked: a second is 1.4 ms and a night 1.2 s.
Far lands used to live their hour all in one tick; now a few people a tick. An absence of a week is still slow, about 1.1 s for each day of it here.

**1,000 people in one spot**, 40 squads: 1 ms a second for the rules, because only the squads are moved. The one second in which every squad met cost 260 ms.

## Bringing the branches together

Valley, second pictures, first pictures and the phone app, in that order: types and build pass, `npm run check` and `npm run sweep` print the same as `main`, line for line. How each conflict is settled is in [the floor](parts/floor.md).

## Not proven

- The camera moved into a shared file: only its shape was compiled. The move itself, and that no pixel changes, was not tried.
- The made-up worlds ran in Node on one machine. **No phone was tried**, and later parts will make every number larger.
- Nothing was tried on a real phone, or by a person. Whether it is any fun is unknown.
- Seven parts were rough stand-ins. Boar, crag, bog, water, tower, carts, food, trades, children, leaders and other lands have only numbers on paper. Pictures and pages of the joined game do not exist.
- Asleep nights that pass faster were never seen to matter in the trial.
- Raiders were never run. Only wolves' tracks stood for danger while closed.
- Several players in one world: the log has room for who did what. Nothing was tried over a network.

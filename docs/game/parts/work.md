# Work

Wave 2. A town is told what to keep, and its people see to it. Nobody is given a job by name.

## What a player can do afterwards

Tap a town and say "keep 24 wood here", and then go and do something else. Come back to 24 wood. See two people meet on the way between two towns, one with
wood and one with food, both with full arms. See them take a sack for a walk by day, or a backpack where there are hides for one. Read in one line what the town did yesterday and why.

## Files

Owns `src/game/parts/work/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/work.check.mjs`.
**Reads:** the world, core, the survey, `offers.life.eats`, `offers.river.crossings`, `offers.night.fireBy`, `offers.boar.minds`, and the `jobs` of every part, through `src/game/parts/all.ts`, looked at only inside functions.
**Offers:** `lacks(w, town)`: for each good, what is kept less what the store holds, where that is over 0. `spare(w, town)`: what the store holds above what is kept. Food never counts as spare under two days of `eats`.
**Slice:** `{ did: Record<TownId, Record<string, number>>; line: Record<TownId, Say> }`: hours of hands by reason since the last dawn, and the last line. `land` gives `{ did: {}, line: {} }` if there is none yet.

## Entries, acts and things

| Entry or act | From | Needs | Result |
| --- | --- | --- | --- |
| `work/keep` `{ town, what, n }` | The town's panel | A town, a good, a whole number 0 to 500 | `town` with the new `keeps`. 0 takes the line out. A seventh line gives `[]` |

No things. A town with no line for food or for wood behaves as if it had one: food for 3 days of `eats`, 12 wood. These are shown in grey and are not written down.
**The panel**, slot `town`: up to six lines of picture, held, kept, and two buttons of 48 pixels, 6 less and 6 more. Below them the town's line.

## Rules

1. **Asked.** `next` of this part gives a plan to somebody unsteered with nothing to do, in their own town's land. In the dark, at `hunger` 3, or in another land: null. It never breaks a plan off. Their town is `stays` if that is set, and `town` if not. Whoever has a `trip` gets null, unless it is at `meet` or `there` and they have `stays` set: then they work for that town like anybody who lives in it.
2. **The index.** Nobody is ever looked for by going through everybody. The first `next` goes over the people once and writes down:
   - `claims`: how many have each `Plan.job`;
   - `coming` and `taking`: loads on their way to and from each store, by good, read out of the job names of rule 5;
   - for each town, once, the sorted list of its jobs.
   Each plan then given adds itself to the index and takes out what the same person had before. The index holds only while both `w.begun` and `w.t` are what they were, and this part's `tick` and `hour` throw it away as well: far people live their hour with `w.t` set back, so the tick alone is not enough. A `WeakMap` by world, never saved.
3. **The order.** Lowest `rank` first; equal ones by who is furthest from what they keep, then by `id`, compared with `<`. The first that has a hand free, that can be reached, that does not end where `boar.minds` is true (the boar's own jobs may), and that fits rule 4 is taken.

   | Rank | What |
   | --- | --- |
   | 0 | Arms full, on the home ground: go to the store and put it all down |
   | 1 | Food under 2 days, coming included: forage, up to half the people |
   | 2 | Lights: `night` |
   | 3 | Roofs: `homes` |
   | 4 | What is kept: haul, fetch, fell, forage, withies |
   | 5 to 7 | Other parts' work, by their own rank |
   | 8 | Nothing lacks: the same as rank 4 up to half as much again of wood, food and withies, by one person in two |

   After that null, and `hands` lets them sit by the fire.
4. **Time and strength.** A job is only begun if the walk there, the work and the walk back to the town's light end by 18: `cost / 75`, `need`, `cost / 75`, in ticks. For work that stays half done, an act that is not `own`, `need` counts as 600 at most here. Health 6 or less: only what is within 14 cells of the store. Children from 2 years: only that, only fetching and foraging, one load. Nobody under 2 gets a job, and a plan whose job begins `family/with/` is left alone.
   Work on the other bank from the store is only for hauls and for jobs of other parts that name it. Unsteered people never fell or forage over the water.
5. **What each does**, with the name of its job:

   | Job | Steps |
   | --- | --- |
   | `heap/<thing>` | Go to the heap, take, go to the store, put. As many at once as it has full loads |
   | `tree/<id>` | Go to the nearest standing tree on this bank, `hands/fell`. The next one asked fetches the heap |
   | `forage/<town>/<cell>` | Go to a `w` cell, `hands/forage`, go to the store, put. The cells: the 24 nearest by `cost` that are at least 4 apart, one person on each |
   | `withies/<town>` | Go to the nearest bank cell, `river/withies` twice, go to the store, put. 2 people at most |
   | `pack/<town>` | Go to the store, take 2 hide, `hands/pack`. Before a haul, for somebody without one, while the store has 2 |
   | `sack/<town>` | `hands/sack` where grass is nearest. Before a haul that ends by 18, for somebody without a backpack and with nothing in the hand |
   | `haul/<from>/<to>/<good>/<n>/<good>/<n>` | Rule 6 |
   | `back/<from>/<to>/<good>/<n>` | Rule 6 |

   Only the first seven pieces of a `haul/` name are read: `carts`, `chiefs` and `lands` add one. Those that end in `/king` do not count for the one in three.
   Only heaps with `town` this town are fetched. One put down by hand has none, and lies where it was put. While no crossing stands, felled heaps within 5 cells of `landing` or `narrows` are left alone as well.
   Stone, peat, oil and iron come by hauling and by other parts' jobs. If nobody can bring one, the panel says so beside the number.
6. **Hauling, full both ways.** Between two towns of one land, for somebody grown, one in three of a town at once and at least one.
   - **What may go.** From A to B, good by good: B wants up to what it keeps, less what it holds and what is coming. A gives down to half of what it keeps, never food under 2 days, less what is being taken. And A never ends up with a smaller share of its own number than B then has of its: `(a - n) * keepB >= (b + n) * keepA`. So nothing is ever carried round in a circle.
   - **Setting out.** The best good out and the best good back are looked up together. They go when at least one of the two is a full load for them. The plan has the way out only: go to the store, take, go to the other store, put. The good for the way back is claimed in the job's name.
   - **At the other store**, arms empty, they are asked again and it is worked out afresh, their own claim taken out first. Whatever home wants and this town may give is taken, even one load. Only if there is nothing do they walk home empty: `back` with 0.
   - With nothing to bring home and night too near, they stay by that town's fire, and carry home in the morning.
7. **The way over the water.** A path is followed cell by cell, always to the neighbour with the least `cost` to go, and remembered by ends and `stamp`. If it crosses a `:` cell: with a trunk or a bridge standing, the walk is made in two steps, by way of its `at`; without one, one load in the arms and no more. A raft is no way for `cost`.
8. **What a town did.** On each `hour`, near and far, everybody of the town whose plan is from `work` adds 1 to `did` under `plan.why.key`. At dawn: the largest, and the good that lacks most, make one line, `news` of weight 1, kept in `line`: "Mostly hauled wood from the meadow, 10 short of 24." Then `did` begins again. If nothing lacked it says so.
9. **Closed:** all of it goes on by the hour.
10. **Somebody alone and steered** gets nothing done by this part. The numbers stand and wait.

In the trial, 24 valleys of two towns that each lacked what the other had: both had what they needed in all 24, 76% of 556 long walks were with full arms and 24% empty, all of them walks home when the other town had nothing their own lacked (**measured**). There shares were not compared, so this has to be measured again.

## Art

**Used:** `drawPerson` with `load: 'log'`, `'sack'`, `'sticks'`, `'pack'` in `src/art-people.ts`; `drawSackPile` in `src/art-first.ts`; `buildLumber`, `buildCrates`, `buildBarrels` in `src/art.ts` for how full a store is, in four steps by share of what is kept.
What is in the arms is what is drawn: wood a log, withies sticks, all else a sack.
**New, in `work/art.ts`:** a small picture for each of the eight goods, 12 pixels.
All of it goes on `sheet.tsx` with a line of coverage.

## Checks (`work.check.mjs`)

| Check | Fails when |
| --- | --- |
| A week away with 120 people | Over 2.5 seconds here |
| A week away with 400 people. Looking at everybody took 24.4 seconds (**measured**) | Over 10 seconds here |
| One tick, near, 120 people | Over 0.2 ms on average |
| Two towns in 24 valleys, 12 days, near and far: legs over 80 ticks | Over 30% empty |
| The same: legs begun empty while the other store had something wanted that rule 6 allows | Any |
| The same | A town is under three quarters of a number it could have, or anybody is hungry |
| Both towns keep the same and hold the same | Anything is hauled at all, in 12 days |
| One town of 8 told 24 wood, 20 food, 100 valleys | Not there by the third evening in 98 |
| Two people for one heap of 2 loads | Both go |
| Copy at any tick, index thrown away at any tick | Any difference |
| Shallows only, 24 valleys | Anybody unsteered sets out over them with more than 1 load |
| 16 wood put at the landing by hand | Any of it is carried off before something crosses the river |
| Anybody with `follows` null, by day, while a number is not met and work can be reached | Stands still for more than 200 ticks |
| A haul of 4 loads with hides in the store, with none, and with somebody holding a spear | It is not carried by a backpack at 4, a sack at 3, hands at 2; or somebody out after dark has a sack and no light by them |

## Must not touch

The foundation, other parts' folders. No carts or sledges: `carts` adds them to these hauls. No settings for one person, no priorities, no more than six lines. No trades. No raft trips.

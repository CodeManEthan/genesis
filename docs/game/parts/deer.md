# Deer

Wave 5. What there is to hunt: small groups in the woods on both banks. They hear, look up and run. Hunting is coming near them slowly.

## What a player can do afterwards

See deer among the trees, eating. Walk straight at them and see them go. Come a few steps, stand still while they look up, come on, and throw. Bring home raw meat and a hide, more of it the better the hunter, and cook the meat at a fire. Leave it to a hunter, near or far.

## Files

Owns `src/game/parts/deer/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `icons.ts`, `panel.tsx`, `sheet.tsx`) and `scripts/game/deer.check.mjs`, and what `hands/hunt` does.
**Reads:** the world, core, `offers.jobs.level`. **Offers:**

| | Answer | Plain answer |
| --- | --- | --- |
| `nearest(w, land, side, at)` | Every deer of one bank that is alive, the nearest to a cell first, for whoever hands out the work | None |
| `hunt(w, who, act)` | What comes of a hunt that nobody saw: the end of `hands/hunt` | Nothing |

**Thing:** `deer/deer`, `n: { g, from, to, t0, t1, down }`: its group; while it runs, from where to where and when; since when it lies there. From the first step of a run its place is the end of it, and nothing is written when it gets there.
**Slice:** `{ [land]: { h: { [group]: [alarm, tick] }, seen } }`. A land that is not in it has none yet: its deer are made with the first tick, hour or dawn lived there, and not by `land`, so who and what a game begins with keep their numbers.

## Rules

1. **Where.** Cells of wood with dry ground all round and no tree close before them, at least 14 cells from `home` and `camp`, 12 from `meadow`, 9 from the thicket (so never on the boar's ground), 10 from the den, 10 from any store, house or site, that can be walked to on their bank. Two groups of three on each bank, the first the nearest to home, the second at least 15 cells from it.
2. **By themselves.** Each keeps to thirteen cells about its own. Every 400 ticks it walks to another, 14 ticks a cell, and there it eats, or looks about one time in four. All of it follows from its number, the seed and the tick, and is written down nowhere, so it costs nothing.
3. **What they hear**, near lands only. Everybody is looked at twice a second. Somebody walking on that bank adds 3 to the alarm of the group, once in 10 ticks however many they are; 1 goes off every 10 ticks. How near they have to be goes by their level in hunting: from 11.5 cells at level 1 over 10.6 at 5 to 9 at 10 (`HEARS`, in squares of cells). From 3 on it looks up, with a mark over it; at 7 the whole group runs. So whoever keeps walking has them run at about six cells, and whoever takes a few steps and waits until they eat again comes near. Within 2 cells of somebody who stands, or 2.4 of somebody who walks, they run at once. Whoever sneaks is not heard, and of a squad only the leader is, whether steered or on the march by an order.
4. **Running.** The group runs 3 ticks a cell to woods 9 to 20 cells off on the same bank, further from whoever scared them, and not onto another group. There they are still shy for a few seconds.
5. **`deer/sneak`,** an entry, `{ on }`: offered to somebody grown with a spear or a bow, arms free, no cart, to the nearest deer within 14 cells. A plan of two cells and half a second's stop, by turns, to the first cell from which one of the group is in reach where it will be by then: 4 cells for a spear, 7 for a bow. Within 10 cells it comes before gathering and cutting, after building and after talking to somebody; further off behind the others. Where the way there is already done it is a short wait, since the deer comes nearer by itself.
6. **`deer/throw`,** `own`, trade hunter, 20 ticks, on the deer: offered within 5 cells with a spear, 8 with a bow. Whether it hits is `pickOf` by the thrower, the deer and the tick: 60 in 100 at level 1 in hunting, 80 at 5 and 95 at 10, with a bow 75, 90 and 98 (`HITS`). The button says that it may miss. It comes before all other work, since the deer is gone in a moment, but not before a bed deep in the night, and no button gives up its place for it while nobody goes a step. Without a spear or a bow there is no button; the card of a deer says what is needed. Then the rest of the group runs. A hit, a miss, and that a deer heard them and ran are said to whoever is steered, and after a hit whether some of it lies on the ground because the arms are full. A miss costs nothing else, and no use of the spear. Hit or miss, a throw counts as 2,400 ticks of practice (`worth`, 4 points): it is over in a second, and practice is otherwise counted in ticks.
7. **A hit** is `hit` in `rules.ts`, the one place where any hunt ends with an animal: raw meat, two for anybody, three for a hunter by profession and four for one at level 10, and one hide, in the arms, in whole pieces, and at their feet what does not fit. A spear wears by one use for each deer that is hit, and is gone after five; whoever has a bow with them uses that, and the spear stays as it is. It is the same near, far and closed. Near, the deer lies there for 60 ticks.
8. **Whoever nobody steers.** `work` gives a deer as a source of hides at any time, and of food only while a fire burns near the store to cook it at, `hands/hunt` on it, the nearest to the store first, 2,400 ticks, to anybody grown with a spear or a bow, by day, one person to a deer; a hunter without either first gets a spear: out of a store, else made of a stick and a stone, one of them at a time (`arming` in `work`). Far off that act is the whole hunt, and one deer is gone. Near, this part takes over as soon as they are out: up to 13 cells, then slowly, and a throw, and again if it missed.
9. **They come back.** At each dawn, near, far and closed (`deerBack` in `closed.ts`), for each bank with fewer than six: one more when `pickOf(seed, 'deer/back', <land and bank>, day, 3)` is 0. It joins a group of fewer than three, else begins one. Never more than six on a bank, and never none for good.
10. **In the dark** a deer can only be hunted where there is light.
11. **Fences** (`homes/fence`). They graze, run and come back only where an animal can walk (`beast`): not over a fence or through a gate, but through a gap. One that is inside when a fence closes stays inside, goes about on its side of it, and runs as far as it can in there; with nowhere further to go it stands. One that a fence cuts off on its way stays on the side it came from. Those that come back come to the widest woods of the bank that hang together, and join no group that is shut in. A mark for a road, a fence or something to be taken down keeps none away; one for a house, a store or anything else to be built does.

## Checks (`deer.check.mjs`)

| Check | Fails when |
| --- | --- |
| The woods, 100 valleys | Fewer than three on the bank of home, more than six on one, one on shut or the boar's ground or out of reach |
| Two days with people about, 10 | One is ever in the water or on shut ground |
| Straight at them, 60 | They let somebody come within 5 cells, or stay |
| A few steps at a time, 60; the button with a spear and with a bow, 60 and 40 | More than 10 in 100, more than 5 in 100 do not get near enough |
| Calm again, 40 | Half a minute later they still run, are where they were, over the river, or alarmed |
| A throw, 60 | A hit gives other than the meat of their level, or more than two to somebody who is no hunter, or no hide, or leaves the deer; a throw counts as other than 2,400 ticks; a miss costs anything or they stay; a sum does not meet |
| Five deer wear out a spear, near, far and closed, 10 each; with a bow, 6 each | It has other than one use less after each hit, or less after a miss; it is not gone after the fifth; it wears beside a bow |
| How good they are | Levels 1, 5 and 10 do not differ by 10 and 8 in 100, or a bow is no better |
| What the buttons say | Something to press without a spear, or no reason with full arms; standing in the woods is still a hunt; nonsense does something |
| A hunt nobody saw | Other than one deer is gone, or it can be done with bare hands |
| Hunters by themselves for ten days, near and far | Nobody gets one, or one way brings over half as much again as the other |
| A year after the last was shot, open and closed | Over six on a bank, none for three weeks, or fewer than five in the end |
| A squad that nobody steers, 40; tools, full arms and dusk, 20; several who hunt, 16 | They let the squad come within 3 cells; a spear or a bow on the belt is no use; somebody hunts on in the dark or is without a light; two go for one deer, or one far off with others near; somebody steered gets one for standing there |
| A fence: closed, a gate, a gap, 20; right beside one, 20; closing while they run, 40; round home, 40; round the woods they come back to, 40; marks, 20 | One goes over it or through the gate, none through the gap; one never stirs; none comes back for three weeks, or one inside; a mark for a house keeps none away, or another does |
| The same twice; a tick with 300 people | Another world; over 0.1 ms |

## Must not touch

What a spear costs and how many uses it has: `hands`. The boar and the wolves. No young ones, no fleeing over the river, no driving them with others.

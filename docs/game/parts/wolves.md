# The wolves' wood

A world begins with nothing: [beginning.md](../beginning.md). What is said there goes before what is said here.

Wave 2. The tallest timber, on the far bank, with two wolves asleep under it. At night they walk that bank. Light stops everything they do.

## What a player can do afterwards

Find two shapes asleep in a hole. See eyes in the dark, hear a growl, and step into light.
Then light the edge of the wood, smoke them out, hunt them, or shut the den while they are out. Bring home the big timber.

## Files

Owns `src/game/parts/wolves/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `sheet.tsx`) and `scripts/game/wolves.check.mjs`.
**Reads:** the world, core, the survey's `den`, `over`, `narrows`, `trees`; `World.squads`, `offers.away.marks`, `offers.work.lacks`, `offers.jobs.level`. **Offers:** `roam(w, land)`: this land has a record with `state` below 3.
**Slice:** `{ [land]: { state: 0 | 1 | 2 | 3; who: Record<PersonId, number>; rest: Tick; prints: 0 | 1; warned?: 1 } }`. `state`: 0 they have the bank, 1 kept behind light, 2 shut out of the den, 3 gone. `who`: seconds each person has been in reach. A missing slice reads as `{}`. A record begins as `{ state: 0, who: {}, rest: 0, prints: 0 }`. The den, the wolves and the great trees are laid in the first second or hour a land is lived, not in the part's `land`: there they would take the first numbers of things and every later id would shift. The river lays its own things in the same way. The ordinary trees from 1 row above the den to 6 below it and 3 cells to each side are felled with it, so that it can be seen who lies there. No `den`: nothing is made.

## Things

| Kind | Where | What it is |
| --- | --- | --- |
| `wolves/den` | `den` | `n: { shut: 0 or 1, used: 1 or 0 }`, `with: 'stone'` or `'wood'` once it is shut, `smoke`: the tick it was smoked |
| `wolves/wolf`, two | By day `den` and the cell to its right; at night by rule 5 | `n: { is: 'sleep', 'walk', 'stand', 'watch', 'growl', 'bite' or 'run', from, t0, who, leg }`. `at` is set once a second; the page draws the way from `from` to `at` over 20 ticks from `t0`. In `state` 2 they lie by day in the open, 6 cells off the den |
| `wolves/great`, six | At the six tall trees nearest `den`, more than 2 cells from it | `n: { tree }`. A great tree. The survey's tree there is taken with `fell` |
| `wolves/post` | Rule 7 | A fire basket on a post, `light: { r: 5, to }`, `n: { by }`: who set it |
| `wolves/prints` | The home bank's cell nearest `narrows` | Muddy prints, for one day. `n: { t0 }` |
| `wolves/pelt` | By the den | `n: { what }`: a pelt, or the hide or coat that was taken off for one. To be put on |

## Acts

| Act, `rank` | Offered when | `on` | Ticks | Needs | Result |
| --- | --- | --- | --- | --- | --- |
| `wolves/post`, 2 | `state` 0, within 2.4 cells of a spot | The spot | 933 | 3 wood | The post, burning 6,600 ticks: a deep basket packed close, one wood a night, slower than an open fire |
| `wolves/fill`, 2 | Within 2.4 cells of a post with under 600 ticks left | The post | 20 | 1 wood | `burn` 6,600 |
| `wolves/smoke`, 3 | `state` 0 or 1, at any hour, within 3 cells of the den | The den | 3,200 | 9 wood, rule 8 | Rule 8 |
| `wolves/hunt`, 3 | The same | The den | 1,200 | Rule 9 | Rule 9 |
| `wolves/block`, 2 | `state` 0 or 1, hour 20 to 4, within 3 cells, a torch in the hand | The den | 1,200 | 3 stone, or else 3 wood | Rule 10 |
| `wolves/fell`, 4 | `state` over 0, within 2.4 cells of a great tree, an axe with them and the arms free | The tree | 360 | | `gone`, a `hands/heap` of 10 wood of the feller's town, a seed, and one use off the axe. By themselves only those go who have an axe (`tool` of the task) |
| `wolves/wear`, 3, `own` | Within 2.4 cells of a pelt | The pelt | 40 | | `wear: 'pelt'`; what was worn before is left there |

Goods lie in the arms of anybody at the act, or in heaps and carts within 4 cells (`whereIs`). `ready` adds them up and asks again for the people, and for the hour at the block; false keeps the work. Hunting and smoking are `trade: 'hunter'`, the post, the block and felling `'builder'`; the rest is nobody's. `done` takes one `goods` from each holder, nearest first, then by number. A spear or a bow on the belt counts like one in the hand, and full arms can use neither: `hands/full`. `whyNot` names what is missing, `hands/needs`; for `wolves/fell` in `state` 0, `wolves/asleep-under-it`.

## Rules

### At night

1. **Whom they can reach.** Near lands, every 20 ticks, in the dark. Somebody is in reach when all of this holds: not down; not lit by `litAt`; not within 3 cells of a thing with `beds`; fewer than three others within 4 cells, wherever those stand; their cell is in range and can be reached from `den` by `beast`; and rule 5 finds a dark cell beside them.
2. **The range.** Never within 8.5 cells (72 squared) of a town's `at`, on either bank, nor of a store until the two have met: one of the two may begin over there, asleep by a fire that goes out. What happens to a town is rule 16. `state` 0 and 2: the far bank by `sideOf`. `state` 1: only within 14 cells of `den`. `state` 2: only on nights when `pickOf(seed, 'wolves', land, day, 3)` is not 0.
   **Over a dry crossing.** While a thing with `way.beast` 1 stands, also the home bank within 11.3 cells (128 squared) of `narrows`, never within 8.5 cells (72 squared) of a town's `at`, on nights when `pickOf(seed, 'wolves/over', land, day, 3)` is 0, while `narrows` is not lit. The next dawn has `wolves/prints`. The first such night gives only those: `prints` becomes 1, and from the next one on they bite there too. A raft or the shallows never lets them over. Only prints that somebody could see count as the warning, with a line of words: the land near, the game open.
   **Fences** (`homes/fence`). They go through a gap and through no gate: whoever cannot be reached from the den by `beast` is not hunted. They are over the river only when at least a quarter of the ground of that bank can be reached so: with a fence round the end of the trunk there are no prints and nobody is hunted there. A town that they cannot get to has no tracks, and a store that they cannot get to keeps its food.
3. **The count.** Whoever is in reach has `who` one more each second. Whoever is not is taken out: one step into light ends it.
4. **What comes.** The wolves stay with whoever they are after, as long as that one is in reach. When that one gets into light they step back and look for 4 seconds, and nobody is hunted meanwhile. Else they turn to the person with the highest count; of equal ones the healthiest, then the lowest number. Only that one is hurt.

   | Seconds | What happens |
   | --- | --- |
   | 0 | Two pairs of eyes, up to 8 cells off |
   | 10 | A growl, up to 5 cells off, and one line of words. It wakes whoever sleeps, and so does every bite |
   | 28 | A bite: 1 health |
   | Every 20 after that | A bite: 1 health |

   Nobody is bitten without a growl first: whoever they turn to anew begins again at 10 at the most. Whoever is more than 8 cells from the one they are after goes back to 0. In a hide the first bite comes at 48. In a pelt or a coat, the first at 48 and the others every 40. When somebody goes down, all counts are emptied and `rest` is `w.t + 600`; until then nobody is in reach.
5. **Where they stand.** Each second they are set round the person of rule 4, at 8, 5 or 1 cells by the table: of the sixteen of `HEAD`, begun at `pickOf(seed, 'wolves/side', person, day, 16)`, the first whose cell is open to `beast` and not lit; the second wolf takes the next. To the left and the right never more than 3 cells: a phone shows four, and a warning nobody can see is none. None at 1 cell: not in reach. On every tick of the dark a wolf that a light has reached steps out of it, and they watch the edge of the light for 160 ticks before they walk on. With nobody in reach they walk between `den`, `over` and `narrows`, a cell every 8 ticks, never into light.
6. **Gentler than the early trial**, which bit at 28 seconds and then took 2 every 8. There somebody died in 63 of 100 valleys when nobody carried a light, in 15 when it was forgotten one time in four, and in none for the careful (**measured**). Start from the table above; the checks say what is wanted. Too many die: 20 becomes 30, then 28 becomes 40. Too few: 20 becomes 15. The eyes and the growl stay.

### Settling it

7. **Light the edge**, anybody, by day. Of the four straight directions take the one that leads best from `den` to `over`: the larger difference, u if equal. The three spots are 10 cells that way and -7, 0 and 7 to the side, through `stand`. When all three posts stand and burn at once, `state` 1. It stays 1, fuel or not. Fuel then only buys lit ground to fell in.
8. **Smoke**, two people: a second grown one within 8 cells of the den holds a torch. Both lose 1 health, whoever is adventurous 2, and the button says the sum. `state` 3, and the wolves run for the nearest edge.
9. **Hunt**, three or more grown people with spears and health over 4 within 8 cells of the den. A bow counts as a spear, and with one there two people are enough. The button says the price before it is pressed, 1 more for each of them who takes one more hurt than others do. The price is 6 health for two or three, 5 for four, 4 for five or more, less 2 if somebody there holds a torch, and less 1 if one of them is a good hunter (`offers.jobs.level` 1 or more, nobody while `w.rules.jobs` is 0). It is shared out 1 at a time, always to the healthiest, and then given as one `hurt` for each person with their share. `state` 3, two pelts. A master hunter can make a coat of them, which is in [jobs](jobs.md).
   Unsteered people with a spear or a bow in the squad that whoever is being controlled leads (`World.squads`), within 12 cells: every 20 ticks while that person is at it, a plan to go and do it too.
10. **Block**, anybody, at night, while they are out. The torch keeps them off. `state` 2, `shut` 1: the wood is won and the night is not.
11. **Over** when `state` changes: news of weight 3; `deed` 3 for whoever finished it, 1 for the others who took part: whoever set the other baskets, the hunters, the second at the smoke, those within 3 cells at the block. From 1 it can still become 2 or 3. In 2 only light helps. When it is settled, whoever was still on the way to hunt with them stops.
12. **Afterwards.** `state` 1: the howl says that they stay behind the fires. `state` 3: no howl, and four deer about the den at dusk.

    **At any hour.** From 8 to 16 they sleep in the den. Outside of that the smoke and the hunt cost 2 health more in all, and the button says that they are awake (`-late`). The price is the one of the moment it was pressed (`data` 1), however late the work ends. When somebody would be left with 2 health or less, the button says that somebody falls (`-falls`).

### Those nobody is steering

13. They begin none of this. Tasks, both `trade: 'builder'`: once one post stands, `wolves/post-<land>`, 1 hand, rank 5: what is missing of the 3 wood goes there first, two at a time (`wolves/lay`, a heap of nobody's, so that it is not carried home again), and the last walk brings the rest and builds. The same work fills a basket that burnt out while the edge isn't lit yet. They go only over dry ways, round by the trunk or the bridge when the shortest way leads through the shallows (`offers.river.by`), and home the same way; `wolves/fell-<tree>`, 2 hands, rank 6, when `lacks` names wood, `state` is over 0 and the town's store is on that bank within 40 cells.
14. **Alone:** the lights and the block.

    **The story's step.** While `state` is 0 in `l0_0`, and a house stands there or one of the three burns, `goal` answers `wolves/far-wood` with how many burn, and the first of the three spots of rule 7 without a fire, the middle one before the others; once one burns it goes before the next place of the story; after that null. Nothing waits for it.

### Far and closed

15. A far land has no steps and no bites: its `hour` empties `who` and puts the wolves back in the den.
16. **A town that sleeps unprotected.** On the `hour` that is 21, near or far, each town in the range of rule 2 on the far bank. If `away.marks` gives `roof` and `nights` 1 or more: `unsight`. Else the sighting `wolves/at-<town>`: none yet, `sight`, tracks round the store; there is one and `mayWorsen` is true, `worse`, but not while a light at the store burns until five or `nights` is 1 or more: light holds them there too. On reaching 2, half the food and half the meat in the store, each rounded up, are gone. On reaching 3 the healthiest of those not in light loses 2, if they have more than 4. Nothing more until it was unsighted.
    **Closed**, the same as open: this bank threatens whoever is left on it (`threatens` in `src/game/closed.ts`), and the home bank nobody. Where nobody looks they hunt by the hour: of those in reach by rule 1 one is taken, and what the seconds of that hour come to is lost at once, down and dead by the rules of `life`. A hunt and the smoke end as when open.
17. **The word.** The first time anybody of the player's is where the bank threatens, `wolves/warned`, weight 3, once for a land, open or closed: whoever is left here without a fire or a roof can die, also while the game is closed. `warned` in the slice.
18. **Quiet ground.** Within 12 cells of `camp`, when that place is on the far bank, nothing threatens: no growl and no bite, open or closed, for good, whoever stands there (at 14 the den lies on it in 5 of 77 valleys that begin there). It hangs on the place (`quiet` in `src/game/closed.ts`).

## Art

**Used, `src/art-first.ts`:** `drawWolf`, `WOLF_EYES`, `drawEyes` in `shine`, `drawDen` with `used`, `drawTracks` with `kind: 'wolf'`, `drawFire` in the baskets. `src/art.ts`: `buildDeer`, `buildQuarryBlocks` and `buildLumber` against the shut den.
**Taken over into `wolves/art.ts`** from the branch `origin/sketch/frontier`, with the colours `FRONT` they use (`src/art.ts:4433`): `buildDeepwoodTree` (`src/art.ts:4474`) for a great tree, `buildDeepwoodFell` (`src/art.ts:4517`) where one was felled, `bakeDeepwoodFloor` (`src/scene.ts:7903`) for the dark ground. The helpers these use, `blob`, `qL`, `qR` and `lens`, are not exported: copy them too. Its `u`, `v`, `hu`, `hv` are in cells from the middle of the land: the cell's u less 39.5, v less 45.5.
**New:** a wolf asleep, curled in the hole; a bite; the basket on its post, burning and out; smoke from the den; a pelt lying, and worn in three views.
Eyes are never drawn on lit ground. Everything is given as a `Stamp` of a `Pic`, for `close` and `middle`; `wide` shows none of it. Everything is on `sheet.tsx`.

## Checks (`wolves.check.mjs`)

The first three: 200 valleys, two people, six days, a simulated player who wanders on both banks day and night, `night` and `homes` real. Run them again when `night` changes how long a torch lasts.

| Check | Fails when |
| --- | --- |
| Careful: takes a light whenever it is dark | Somebody dies in 0.5% of valleys or more |
| Never carries a light | Somebody dies in under 5%, or in 60% or more |
| Forgets the light one time in four | Somebody dies in 10% or more |
| Two people nobody touches, a trunk across, 30 days, near | Anybody is bitten |
| In any light, or four together in the dark, all night | One bite, or a wolf on a lit cell |
| Alone in the dark near `over` | No eyes in the first second, no growl by 11, or a bite before 28 |
| Home bank: no trunk; a trunk with `narrows` lit; the first night over | A bite |
| Each of the four ways, by the fewest it needs | It does not settle it, or costs other than the rules say |
| The hunt by three beginners, with a good hunter among them, and by two with a bow | The price is not 6, 5 and 6; one person bears two `hurt`s |
| The same, something missing as the work ends | The work is lost, or goods are taken |
| Spots and great trees, 200 valleys | One cannot be reached |
| A far town, unlit, closed for a year; the same with tracks seen first | With marks the check puts in itself, and again when `away` lands. Food or meat is lost in the first; more than half, or twice, in the second; anybody is hurt |
| Somebody who begins on the far bank, a night by their own store | Hunted before the two have met; or not hunted at the same spot after it |
| Two together in the dark, two minutes | The bites go from one to the other, or there is more than one growl |
| Somebody who lies down again after every bite; a hunter who walks off | A bite that doesn't wake; nothing said, or said twice |
| A town over there with a light at its store and no roof | More than tracks |
| The game closed in the middle of a hunt or of the smoke; the smoke by two adventurous ones | Somebody is hurt, it is settled, or the button says another sum than it takes |
| Closed for 12 days with a way over | A night nobody saw counts as the warning, or the first prints come without a word |
| A fence: round somebody in the dark, round a town over there, round the end of the trunk; closed, with a gate, with a gap | They get in where there is no gap, or do not where there is one |

## Must not touch

The foundation, `src/art*.ts`, who follows whom (`lead`), the bow and the coat (`jobs`), the trunk (`river`), torches, fires and lamp posts (`night`), the marks (`away`). Wolves do not come back or grow in number.

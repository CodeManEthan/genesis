# The river

A world begins with nothing: [beginning.md](../beginning.md). What is said there goes before what is said here.

Wave 1. The first real challenge, once the two have met, and the first thing to be proud of. It runs from one edge of the land to the other, so there is no walking round it.
In a valley where the river is the little obstacle, its shallows lie between the first two, close to both. Anybody can wade there from the first minute. The challenge is then the same: a way over that carries more than one load.

![Three ways over the same river](../pictures/2-three-ways-over.png)

## What a player can do afterwards

Walk down to the water. Wade over at the shallows with one load. Fell a tall tree at the narrows
so that it falls across, and carry two. Tie a raft at the landing, which takes a cart too once somebody has built one.
Any of the three is enough, none is a step towards another, and nothing about it waits.

## Files

Owns `src/game/parts/river/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `sheet.tsx`) and `scripts/game/river.check.mjs`.
**Reads:** the world, core, `offers.life.met`, `offers.jobs.makes`, and the survey's places `landing`, `over`, `narrows`, `shallows` and its letters `:` and `=`. **Offers:** `crossings(w, land)`, every `river/trunk`, `river/raft` and `river/bridge` that stands. `dry(w, land, from, to)`: the walk stays out of the water, on one bank or over a trunk or bridge that lies on the shortest way, there and back, by the cells they would walk; `by(w, land, from, to)`: the cells to go by so that nobody wades, none when the shortest way is dry, both ends of the trunk or bridge when it leads through the shallows, `null` when there is no dry way; a raft is no way to walk.
**Slice:** `{ over: 0 | 1; high: number; on: Record<PersonId, 'h' | 'f'> }`: is the challenge behind them; the day the river last ran high, -1 for never; who is on the water at the narrows or within two cells of the way over it, and the bank they came from. A missing slice reads as `{ over: 0, high: -1, on: {} }`, and says that the timber has not been laid yet.
**Wading and `river/withies` hold in every land.** Everything else of this part is only in `l0_0`.

## Things

| Kind | Where | What it is |
| --- | --- | --- |
| `river/stack` | `over` | Only in older worlds. What was left there: `holds: { wood: 8, withies: 2 }`, no town. Anybody lifts from it. It goes when it is empty, at the `hour` |
| `river/old-trunk` | `narrows` | The broken one. Only a picture |
| `river/trunk` | `narrows` | `n: { from }`, the cell the tree stood on, or `narrows` when it was dragged. `way: { cells: the line, pace: 80, cart: 0, beast: 1 }` |
| `river/raft` | `landing` or `over` | `n: { side: 'h' or 'f', grade }`, the grade from `offers.jobs.makes` of whoever finished it. No `way`: it is ridden, not walked on |
| `river/bridge` | `narrows` | `way: { cells: the line, and the wood it runs into, pace: 100, cart: 1, beast: 1 }`: at its ends a cart gets through to the nearest open ground. It takes the trunk's place |
| `river/afloat` | where it comes ashore | What was just swept off, on its way down: `holds`, `n: { from, t }`, the cell it was lost at and the tick. After 60 ticks it is `gone`, which leaves a `hands/heap` there |
| `river/high` | `shallows` | `shut: every ':' cell` while the river runs high |

**The line** is the `=` cells within one cell of the straight line from `narrows` to the nearest open cell of the other bank: with d from one to the other and p from `narrows` to the cell, `(p.u * d.v - p.v * d.u) ** 2 <= d.u ** 2 + d.v ** 2`. The water at the narrows is about 8 cells and the line 4, and it joins the banks in 200 of 200 valleys (**measured**). What is drawn lies along the same line.

The old trunk is laid on the first tick or hour that is lived, with or without a town, and not by `land`: so whoever and whatever the game begins with keep their numbers. The stack is no longer laid; worlds that have one keep it, and it works there as before.

**The first two begin on two banks** when `Survey.gap.kind` is `'shallows'`: `camp` is then on the far bank, with the pile. In every other valley both are on the home bank. No rule here asks which.

**Where each act is done:** `river/lay`, `river/drag` and `river/bridge` on the cell `narrows`; `river/tie` on `landing`; `river/ride` and `river/roll` on the thing; `river/withies` on the cell somebody stands on. None but the withies is `own`. "Their own bank" is `sideOf` of the cell they stand on.

## Rules

1. **Wading.** The shallows are already open at 70 of 100. In a near land, every fifth tick for each, look at whoever is steered, is in the ranks of a squad, or has a `go` as their first step, and stands on a `:` cell: they are **wet** (`person`, `wetTo: w.t + 800` by day, `+ 1600` in the dark). One load comes through: the room of one wood, so 1 wood, 2 stones, 4 sticks, or a single piece of anything; tree seeds are in a pocket and don't count. What is over that is swept off: `goods` out of the arms and a `river/afloat` on the nearest dry cell to the seventh cell on in `Survey.flow`, which is a `hands/heap` 60 ticks later, counted from the one nearest to them, or the last cell if there are fewer. Take first wood, then stone, withies, food, meat, others. In a far land the `hour` does the wetting, for whoever's first step is a `go` that ends on the other bank while no trunk or bridge stands, and nothing is swept off. Who is wet, and what was swept off, may so differ between near and far.
   A cart cannot wade: the ground says so.
2. **A tree across.** It takes an axe, as every tree does: `noAxe` and `felled` in `src/game/having.ts` (gray without one or with full arms, one use off the axe, a seed). `river/lay` is offered to somebody within 2.4 cells of a tall, standing tree of the survey that is itself within 3.4 cells of `narrows` on their own bank, when the tree is no farther from the nearest `=` cell than they are. From the other side of the tree it is there with `whyNot`: `river/wrong-side`. Rank 2, before felling; with full arms `hands/full`. One offer, for the nearest tree, then the lowest number. It is not offered from the other bank, nor is it or `river/drag` while a trunk or a bridge stands, and `done` gives `[]` then. `on` is `narrows`, `data` the tree, 160 ticks. `done`: `fell`, and the thing `river/trunk`. Standing between the tree and the water, only `hands/fell` is offered, and it falls along the bank as timber. If no tall tree of that bank is left within 3.4 cells, 4 wood within 3 cells of `narrows` and on its bank will do instead: `river/drag`, 400 ticks, rank 2, offered within 3.4 cells of `narrows` on the same bank, and it makes the same thing. From the other bank `river/drag` is always offered, within 3.4 cells of the open cell over against `narrows` and with the wood lying within 3 cells of that: in high water there would be no way at all from there otherwise.
   Rolling it away: `river/roll`, within 3.4 cells of `narrows`, 200 ticks, rank 9, `gone`. `ready` answers false while anybody is on it.
3. **A raft.** `river/withies` on any bank cell within 2 cells of water: 100 ticks, `own`, 1 withies in the arms, rank 7, offered while they bear less than `bears` says; `done` looks again. `river/tie` is not offered once three rafts are there: one is enough for a town, three let many carts over side by side; withies always are. `river/tie` within 4 cells of `landing`, rank 2: 16 wood and 2 withies must lie in heaps, stores or carts within 5 cells of `landing` and on its bank, by `sideOf`: in 55 of 200 valleys the stack over the water is as near. `ready` adds up what those hold and answers false while anything is short, so the work done stays done. `done` takes it with one `goods` for each holder, nearest first, then by number. For a cart use `whereIs`. The offer has `whyNot` while anything is short, with what is missing. 4,000 ticks (200 hand-seconds), up to 4 people: `whyNot` when four others are at it. A squad sent to it may be more.
4. **Riding it.** `river/ride` within 3 cells of the raft, on its side: 240 ticks, rank 2. `done` moves whoever did it, and up to two others within 3 cells of their squad (`Person.squad`), or who stand idle: no plan or an empty one, or a first step that is a `wait`, and nobody steers them; never anybody in the ranks of another squad. `move` brings along the cart somebody pulls. A passenger who is in no squad and whom nobody steers gets a `plan` with one `wait` of 1,200 ticks after the `move`, or they would wade straight home. **Who goes:** the rider, then whoever pulls a cart, then the nearest, then the lowest number; three people, or two and one cart; on a rough raft two, or one and the cart. One function says it, for `done` and for the painter. Nobody else is taken along, and whoever was just brought over (`river/landed`) stays there when the raft goes back for the rest. The rest of a larger squad comes after on foot where a way is open, or waits for the raft to come back. They go to the other side's cell, and the raft's `at` and `n.side` are set. It works in high water. A raft is no way for `cost`: people nobody steers cross it only with somebody who rides it.
5. **A bridge.** `river/bridge` within 5 cells of `narrows`, rank 3: 18 stone in heaps, stores or carts within 5 cells of it and on its bank, 12,000 ticks, with `ready` as for the raft. `done` lists the new `river/bridge` first and then `gone` for the trunk, so that nobody on it is moved. Not offered once it stands. Nobody can do it before there is stone, and only somebody for whom `offers.jobs.makes(w, who, 'river/bridge')` is not null, a master builder once `jobs` is there. The offer says which in `whyNot`, `ready` asks it again, and it is a task only where somebody of the town can do it, so the work is never lost. While there is no stone by the narrows and `crag` is not there, it is left out: a button nobody can use yet would only promise something.
6. **High water.** At dawn, one day in 12 by `roll(seed, 'river', land, day) % 12 === 0`, never two days running and never before `offers.life.met`, `river/high` is made, and it goes at the next dawn. Before it is made, whoever stands on a `:` cell is moved to the nearest open cell that is neither `:` nor `=`, on the bank they are nearest to, by looking outwards ring by ring: the `move`s come first in the list. Whoever is in the ranks of a squad, on it or within 6 cells of it, stops for half a minute as well, or they would be back at once in a place that is over the river. The water is seen brown the evening before: at the `hour` that is 18, if tomorrow's roll says so and today is not high, `river/rising`, news of weight 1.
7. **It is over** when somebody has crossed by a way that carries more than one load. By the raft: at `river/ride`'s `done`. By a trunk or a bridge: every 5 ticks, whoever is steered or in the ranks of a squad and stands on an `=` cell or within two cells of the way over is noted in `on` with the bank they came from; when they next stand off the water on the other bank it is over, and when they go away from it on the same one they are struck out. The bank is noted before they step on the water, because the way over is sometimes a single cell long. In a far land the `hour` looks for a trunk or a bridge that stands. Never while the game is closed.
   Then `over` is 1, `deed` 1 for them and for everybody within 6 cells of them on the bank they came to, and news of weight 3, `river/crossed`. Wading alone does not end it, and is never stopped.
8. **The story's step.** Once `life` has no step left and `over` is 0, `goal` answers `river/way-over` and, while a tall tree stands by the narrows, the place beside the nearest one from which it falls across, with as much ground around it as can be from which it does too, where the button for it is the first in 200 of 200 valleys (**measured**); else `landing`. For whoever stands on the other bank the tree is out of reach: `river/way-log` at the place over against the narrows, where four wood make a log to pull over. Once a trunk, a bridge or a raft is there, it is the place of that. Close to the shallows the line is another: with more than one load in the arms `river/one-load`, what wading would take, Where no tall tree is left it says `river/way-raft`. While it runs high, whoever stands within 8 cells of the shallows or on a bank reads `river/high`, that it goes down the next morning, and on the evening before `river/rises`: before any other line, and also once `over` is 1. Else it answers null then. Nothing waits for it.
9. **Nobody unsteered begins anything here.** A raft or a bridge that has been begun, so that `World.done` holds something for it, is a task for `work`: `river/tie-<land>`, `river/bridge-<land>`, 2 hands, rank 5, `trade: 'builder'`, for people on the home bank, while what it needs lies there. Somebody sent along, or home, walks over whatever is open. Checks that need four at work set their plans themselves.
10. **Closed:** a raft or a bridge that has been begun goes on by rule 9, and high water comes and goes. It is over only when somebody sees it (`seen` in `src/game/closed.ts`).

## How long it takes (two people who know how, from the early trial, **measured** there)

Wading 60 seconds, the tree 85, the raft 194. A steered walker in the new trial stood on the far bank 0.5 minutes after beginning, by the tree, in the middle valley.

## Art

**Used:** `bakeRiver` is already in the land's picture. From `src/art-first.ts` and `src/art-river.ts`: `drawFallenTree` with `FALLEN_TREE_TOP` 9, `drawRaft` by stages through `built`, `drawRaftCrossing`, `drawFootbridge` for the bridge, `drawNarrows`, `drawBrokenTrunk`, `drawLanding`, `drawWithies`, `drawWithyCoil`, `drawFloatingLoad` and `drawFallingTree` from `src/art-river.ts`, `drawSackPile`. From `src/art-people.ts`: `drawPerson` with `wade: 'knee'` on the outer `:` cells and `'waist'` in the middle, `load`, `act: 'pole'`. `buildDeer`, `buildReeds`, `buildRock` and `buildStump` from `src/art.ts`.
**New, in `river/art.ts`:** the stack of cut timber in four fillings; brown water. Everything is wrapped in a `Pic` and given as a `Stamp`; a raft being tied is one key for each stage.
**Feet on the trunk:** `lift: FALLEN_TREE_TOP` over `=` cells while `river/trunk` stands, and `dx`, `dy` that bring them onto the middle of the log.
The shallows are drawn by `hands`. `drawNarrows` and `drawLanding` want the middle of the river: `midRiver` from `page/ground.ts` gives it, and the side `drawLanding` asks for. `drawRaftCrossing` draws its own crew, so it is not used: the raft is drawn by itself, and `person` answers `dx` and `dy` that take the page's own figures along with it, so that marks, loads and lights stay right.
**A cart on a raft** is drawn on it all the way over, and is not drawn beside whoever pulls it meanwhile.
The way over is drawn once more, faintly, over whatever grows before it, while it is light and nobody is on it.
Everything new, and every stage of the raft, goes on `sheet.tsx` with a line of coverage.

## Checks (`river.check.mjs`)

| Check, 200 valleys unless it says | Fails when |
| --- | --- |
| Each way alone brings somebody over, for 1 and for 4 people (the raft for 2 and 4) | One does not |
| Wherever the ring by the tree is drawn, and one step from its middle, the tree it is meant for can be felled across by one of the first two buttons | It cannot, or another tree is meant |
| Before anything is built, with `:` shut | The far bank can be reached, or from the far bank no trunk can be dragged over |
| The cart crosses | By the raft or the bridge it does not; by the trunk or the shallows it does |
| `river/lay` from the wrong side of the tree | It bridges |
| Loads swept off | One load less is in heaps, in arms and on the water than before |
| A trunk nobody uses, 3 hours in sight and a day closed | It is gone, somebody is moved, or it ends |
| High water, 100 days: 200 valleys closed, which is quicker to live, and 30 open | Over all valleys together more than one day in 10; in any valley two in a row, or somebody left standing in the river |
| Nobody touches the river for 30 days, open and closed | It ends, or a load is gone from a stack of an older world |
| Both kinds of start, by each of the three ways, by either of the first two; one on the far bank may wade over first, since a tall tree stands there in only 1 valley of 200 | It does not end, or a cart built at the camp cannot be on the home bank by the raft within one ride |
| Over by wading alone | It ends |
| A squad of twelve ordered over the trunk, and over the shallows | Somebody is left, is on shut ground, or carries over what the shallows would take |
| The story's step | It is shown before the two have met, or after the river is over |
| A walker who heads for the goal's place, presses the first `river/` offer that has no `whyNot`, and goes on, steered by headings, 100 valleys. Wading does not count | Fewer than 97 are across in 10 minutes |
| `--touch`: by touch alone at 390 x 844 in 30 valleys, the two meet, the tree is felled across and somebody walks over; with `--raft`, one is tied and ridden; with `--keys`, by keys alone at 1280 x 800. Run by hand | Somebody is not over, or the page complains |
| In a browser, phone size, ten valleys, by eye | Somebody shown the first screen cannot say what is in the way, or the way over is under trees |

**What the buttons say:** `lay` and `drag` that no cart gets over, `tie` and `bridge` how many hours they take one pair of hands, `ride` how many it carries, `roll` that nobody gets over by it afterwards. The page shows what goods they take and what is missing. So the price of each way is there before it is paid.

## Must not touch

The foundation, `src/scene.ts`, any `src/art*.ts`. No wolves on the trunk: it is marked `beast: 1` and the wolves' part does the rest. No drying rules or cold: wet is a number here, and the `night` part gives it its price. No limit on days.

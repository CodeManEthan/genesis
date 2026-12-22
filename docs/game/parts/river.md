# The river

Wave 1. The first thing in the way, and the first thing to be proud of. It runs from one edge of the land to the other, so there is no walking round it.

![Three ways over the same river](../pictures/2-three-ways-over.png)

## What a player can do afterwards

Walk down to the water and see somebody by a fire on the other side, waving. Wade over at the shallows with one load. Fell a tall tree at the narrows
so that it falls across. Tie a raft at the landing, which takes a cart too once somebody has built one. Light a fire on the far bank, and have the person there come home with them.
Any of the three is enough, none is a step towards another, and nothing about it waits.

## Files

Owns `src/game/parts/river/` (`rules.ts`, `words.ts`, `art.ts`, `paint.ts`, `sheet.tsx`) and `scripts/game/river.check.mjs`.
**Reads:** the world, core, and the survey's places `landing`, `over`, `narrows`, `shallows` and its letters `:` and `=`. **Offers:** `crossings(w, land)`, every `river/trunk`, `river/raft` and `river/bridge` that stands.
**Slice:** `{ met: 0 | 1; high: number }`: has the stranger come along; the day the river last ran high, -1 for never. A missing slice reads as `{ met: 0, high: -1 }`.
**Wading and `river/withies` hold in every land.** Everything else of this part is only in `l0_0`.

## Things

| Kind | Where | What it is |
| --- | --- | --- |
| `river/stranger` | `over` | Somebody by their own fire. Not a person yet. `n: { look: 2, from, since, alone }`: the cell they last stood in, the tick they left it, and how many ticks nobody has been on the bank. The painter walks them from `from` to `at` |
| `river/smoke` | `over` | Their fire: `light: { r: 5, to: -1 }`, until they leave |
| `river/old-trunk` | `narrows` | The broken one. Only a picture |
| `river/trunk` | `narrows` | `n: { from }`, the cell the tree stood on, or `narrows` when it was dragged. `way: { cells: every '=' cell, pace: 80, cart: 0, beast: 1 }` |
| `river/raft` | `landing` or `over` | `n: { side: 'h' or 'f' }`, no `way`: it is ridden, not walked on |
| `river/bridge` | `narrows` | `way: { the same cells, pace: 100, cart: 1, beast: 1 }`. It takes the trunk's place |
| `river/high` | `shallows` | `shut: every ':' cell` while the river runs high |

The stranger, the smoke and the old trunk are made by this part's `land`, one cell apart from each other, `stand`.

**Where each act is done:** `river/lay`, `river/drag` and `river/bridge` on the cell `narrows`; `river/tie` on `landing`; `river/ride` and `river/roll` on the thing; `river/withies` on the cell somebody stands on. None but the withies is `own`. "Their own bank" is `sideOf` of the cell they stand on.

## Rules

1. **Wading.** The shallows are already open at 70 of 100. In a near land, look every 20 ticks at whoever stands on a `:` cell: they are **wet** (`person`, `wetTo: w.t + 800` by day, `+ 1600` in the dark). With more than 1 load in the arms, all but 1 is swept off: `goods` out of the arms and a `hands/heap` by `stand` at the seventh cell on in `Survey.flow`, counted from the one nearest to them, or the last cell if there are fewer. Take first wood, then stone, withies, food, others. In a far land the `hour` does the wetting, for whoever's first step is a `go` that ends on the other bank while no trunk or bridge stands, and nothing is swept off. Who is wet, and what was swept off, may so differ between near and far.
   A cart cannot wade: the ground says so.
2. **A tree across.** `river/lay` is offered to somebody within 2.4 cells of a tall, standing tree of the survey that is itself within 3.4 cells of `narrows` on their own bank, when the tree is no farther from the nearest `=` cell than they are. Rank 2, before felling. One offer, for the nearest tree, then the lowest number. Neither this nor `river/drag` is offered while a trunk or a bridge stands, and `done` gives `[]` then. `on` is `narrows`, `data` the tree, 160 ticks. `done`: `fell`, and the thing `river/trunk`. Standing between the tree and the water, only `hands/fell` is offered, and it falls along the bank as timber. If no tall tree of that bank is left within 3.4 cells, 4 wood within 3 cells of `narrows` will do instead: `river/drag`, 400 ticks, the same thing.
   Rolling it away: `river/roll`, 200 ticks, `gone`. Not while anybody is on it.
3. **A raft.** `river/withies` on any bank cell within 2 cells of water: 100 ticks, `own`, 1 withies in the arms, rank 7, offered while they bear less than `bears` says; `done` looks again. `river/tie` is not offered once three rafts are there: one is enough for a town, three let many carts over side by side; withies always are. `river/tie` within 4 cells of `landing`: 16 wood and 2 withies must lie in heaps, stores or carts within 5 cells. `ready` adds up what those hold and answers false while anything is short, so the work done stays done. `done` takes it with one `goods` for each holder, nearest first, then by number. For a cart use `whereIs`. The offer has `whyNot` while anything is short, with what is missing. 4,000 ticks (200 hand-seconds), up to 4 people: `whyNot` when four others are at it.
4. **Riding it.** `river/ride` within 3 cells of the raft, on its side: 240 ticks, rank 2. `done` moves whoever did it, and up to two others within 3 cells who follow them (`Person.follows`) or stand idle: no plan or an empty one, or a first step that is a `wait`, and nobody steers them. `move` brings along the cart somebody pulls. A passenger nobody steers gets a `plan` with one `wait` of 1,200 ticks after the `move`, or they would wade straight home. They go to the other side's cell, and the raft's `at` and `n.side` are set. Three people or the cart with two. It works in high water. A raft is no way for `cost`: people nobody steers cross it only with somebody who rides it.
5. **A bridge.** `river/bridge` within 5 cells of `narrows`: 18 stone in heaps, stores or carts within 5 cells, 12,000 ticks, with `ready` as for the raft. `done` lists the new `river/bridge` first and then `gone` for the trunk, so that nobody on it is moved. Not offered once it stands. Nobody can do it before there is stone, and the offer says so in `whyNot`. No other condition.
6. **High water.** At dawn, one day in 12 by `roll(seed, 'river', land, day) % 12 === 0`, never two days running, `river/high` is made, and it goes at the next dawn. Before it is made, whoever stands on a `:` cell is moved to the nearest open cell of their town's side: the `move`s come first in the list. The water is seen brown the evening before: at the `hour` that is 18, if tomorrow's roll says so and today is not high, `river/rising`, news of weight 1.
7. **The stranger** walks along with whoever is being controlled: every 40 ticks, if that person is on the home bank within 14 cells of the water, they go to the open far-bank cell nearest to them, at most 6 cells at a time; within 5 cells of `shallows` or `narrows` they stand at its far side and point. After 2,400 ticks with nobody on the bank they go back to their fire. In a far land they stand at their fire.
8. **It is over** when a `hands/fire` made by anybody of the player's burns on the far bank within 20 cells of the stranger's own. At the next `tick` with somebody of the player's within 6 cells of the stranger: `join` with a name from this part's `words.ts` by `roll`, born 350 days ago, look 2, to the town of whoever is there; `trades/knows` by `ask`, `{ who, trade: 0, points: 120 }`, `who` being `` `p${w.next}` `` before the `join`, which comes first; `river/stranger` and `river/smoke` go; `deed` 1 for everybody of the player's on that bank and 1 more for whoever lit it, which is `n.by` of the fire; news of weight 3, `river/met`. It does not ask about beds: somebody can always sleep by a fire.
9. **Nobody unsteered begins anything here.** A raft or a bridge that has been begun, so that `World.done` holds something for it, is a job for `work`: `river/tie-<land>`, `river/bridge-<land>`, 2 hands, rank 5, for people on the home bank, while what it needs lies there. The floor keeps their errands on the bank they stand on, so nobody wanders over and lights the fire for the player. Somebody asked along, or sent home, walks over whatever is open. Checks that need four at work set their plans themselves.
10. **Closed:** a raft or a bridge that has been begun goes on by rule 9, and high water comes and goes. Nothing else here changes. The stranger waits.

## How long it takes (two people who know how, from the early trial, **measured** there)

Wading 60 seconds, the tree 85, the raft 194. A steered walker in the new trial stood on the far bank with a fire 0.5 minutes after beginning, by the tree, in the middle valley.

## Art

**Used:** `bakeRiver` is already in the land's picture. From `src/art-first.ts`: `drawShallows` (`src/art-first.ts:93`), `drawFallenTree` with `FALLEN_TREE_TOP` 9, `drawRaft` by stages through `built`, `drawRaftCrossing`, `drawFootbridge` for the bridge, `drawFire`, `drawSackPile`. From `src/art-people.ts`: `drawPerson` with `wade: 'knee'` on the outer `:` cells and `'waist'` in the middle, `load`, `act: 'pole'`. `buildDeer`, `buildReeds`, `buildRock` and `buildStump` from `src/art.ts`.
**New, in `river/art.ts`:** rock pinching the water at the narrows, on both banks, so that what is open to the feet looks open; the broken trunk; a bundle of withies; a wet person's drips; a load floating off; brown water.
**Feet on the trunk:** `lift: FALLEN_TREE_TOP` over `=` cells while `river/trunk` stands, and `dx`, `dy` that bring them onto the line of the log: the open cells are wider than it is.
`drawShallows` takes the river's line and half its width: `View.map.river` and `riverWidth`. `drawRaftCrossing` draws its own crew, so `person` answers `hide` for whoever is at `river/ride` and for those they will take, whose looks go in as `crew`, and `lift` for whoever is on the trunk.
Everything new, and every stage of the raft, goes on `sheet.tsx` with a line of coverage.

## Checks (`river.check.mjs`)

| Check, 200 valleys unless it says | Fails when |
| --- | --- |
| Each way alone brings somebody over, for 1 and for 4 people (the raft for 2 and 4) | One does not |
| Before anything is built, with `:` shut | The far bank can be reached |
| The cart crosses | By the raft or the bridge it does not; by the trunk or the shallows it does |
| `river/lay` from the wrong side of the tree | It bridges |
| Loads swept off | One load is lost from the sum |
| High water, 100 days | Over all valleys together more than one day in 10; in any valley two in a row, or somebody left standing in the river |
| Nobody touches the river for 30 days, open and closed | It ends, or the stranger is gone |
| A walker told only to look for a way over, steered by headings, 100 valleys | Fewer than 97 are across in 10 minutes |
| The far fire lit in the dark, on a day of high water, and with everybody else asleep | The stranger does not join |
| In a browser, phone size, ten valleys | An agent shown the first screen cannot say what is in the way, or the way over is under trees |

## Must not touch

The foundation, `src/scene.ts`, any `src/art*.ts`. No wolves on the trunk: it is marked `beast: 1` and the wolves' session does the rest. No drying rules or cold: wet is a number here, and the `night` part gives it its price. No limit on days.
